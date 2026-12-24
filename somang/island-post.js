// 끝없는 소망길. Progress lives separately from the three classic star maps.
// The 216 campaign postcards and latest 12 endless routes are stored as tiny choices.
(() => {
 'use strict';
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const stars=n=>Math.min(3,count(n));
 const marks=(a,len)=>Array.from({length:len},(_,j)=>stars(a?.[j]));
 const route=b=>b===1?1:0;
 function init(S){
   const old=S.post||{}, cleared=count(old.cleared),chapter=Math.floor(cleared/5);
   const recent=Array.isArray(old.recent)?old.recent.slice(0,Math.min(12,Math.max(0,chapter-216))).map((p,i)=>
     ({chapter:chapter-i-1,branch:route(p?.branch),marks:marks(p?.marks,5)})):[];
   const archive=Array.from({length:Math.min(216,chapter)},(_,j)=>{
     const item=old.archive?.[j];
     return {chapter:j,branch:route(item?.branch),marks:marks(item?.marks,5)};
   });
   return S.post={archive,ending:cleared>1080||cleared===1080&&old.ending===true,dust:cleared>1080?count(old.dust):0,cleared,stars:Math.min(3*cleared,count(old.stars)),branch:route(old.branch),
     tries:Math.min(6,count(old.tries)),marks:marks(old.marks,cleared%5),recent};
 }
 function current(post){
   if(post.cleared>=1080&&!Campaign.endless(post))return null;
   const n=post.cleared,chapter=Math.floor(n/5),step=n%5,branch=step<2?0:post.branch;
   const letter=Campaign.read(chapter,step,branch);
   const raw=IslandLevels.make(chapter,step,branch,letter.theme,letter.res);
   const help=Math.floor(post.tries/2);
   // Coins are earned in the shops. A letter brings a few, and a basket of materials.
   const reward=n>=1080?step===4?60:20:(n+1)%180===0?60:step===4?8:2+(step>>1),pack=step===4?30:12;
   return {...raw,id:36+n,name:letter.title,moves:raw.moves+help,
     post:{n,chapter,step,branch,letter,help,reward,pack,tries:post.tries}};
 }
 function record(S,stage,result){
   const p=S.post,s=stage.post;
   if(!s||s.n>=1080&&!Campaign.endless(p)||s.n!==p.cleared||s.branch!==(s.step>=2?p.branch:0))return;
   if(!result.won){
     if(result.remaining===0)p.tries=Math.min(6,p.tries+1);
     return;
   }
   const score=stars(result.stars);
   if(s.n>=1080)p.dust+=score+(s.step===4?3:0);
   p.tries=0;p.cleared++;p.stars+=score;p.marks.push(score);
   S.market.coins+=s.reward;
   if(S.res)S.res[s.letter.res]=(S.res[s.letter.res]||0)+s.pack;
   if(s.step===4){
     const entry={chapter:s.chapter,branch:p.branch,marks:p.marks};
     if(s.chapter<216)p.archive.push(entry);
     else p.recent.unshift(entry);
     p.recent.length=Math.min(p.recent.length,12);
     p.marks=[];p.branch=0;
   }
 }
 function create({S,img,sheet,save,goWork,resName,classicStars,concertLink,story,onTask}){
   const p=init(S);
   const read=(c,j,b)=>story?story.letter(c,j,b):Campaign.read(c,j,b);
   const moment=(n,b)=>story?story.scene(n,b):StoryMoments.at(n,b);
   const home=()=>story?story.home(p):StoryMoments.home(p);
   const scenes=story?.ending||Campaign.ending;
   const gate=()=>story?.pending(S);
   function make(){
     const raw=current(p);
     if(!raw)return null;
     // Story text can change without changing the board seed or saved route.
     if(story){
       const info=raw.post;
       info.letter=read(info.chapter,info.step,info.branch);
       info.scene=moment(info.n,info.branch);
       raw.name=info.letter.title;
     }
     return HavenWork.storyStage(raw);
   }
   // Only recap a saved journey. A player who just saw this reply on the
   // previous board can go straight to the next scene.
   const resumed=p.cleared;
   function previousLine(n){
     if(!n||n!==resumed||n===Campaign.length)return '';
     const chapter=Math.floor((n-1)/5),step=(n-1)%5;
     const past=chapter<216?p.archive[chapter]:p.recent[0];
     if(step===4&&past?.chapter!==chapter)return '';
     const last=read(chapter,step,step===4?past.branch:p.branch);
     return '<div class="storyRecall"><b>지난 이야기</b> '+last.reply+'</div>';
   }
   const needsEnd=()=>p.cleared===1080&&!p.ending;
   function ending(i=0){
     if(gate())return onTask();
     if(p.cleared<1080)return open();
     if(i===scenes.length){
       p.ending=true;save();return open();
     }
     const [t,body]=scenes[i],last=i===scenes.length-1;
     sheet('<section class="postEnd" data-scene="'+i+'"><div></div><small>소망을 잇는 편지 · 우리 집 식탁</small>'+
       '<h2 id="sheetTitle">'+t+'</h2><p>'+body+'</p>'+
       (last?'<b>무한 여정 · 전설과 초월 건물 뽑기 해금</b>':'')+
       '<button class="big amber" data-act="ending" data-i="'+(i+1)+'">'+(last?'무한 여정 열기':'다음 장')+' ›</button></section>');
   }
   function chapterHeader(n){
     if(!story||n>=Campaign.length)return '';
     const w=story.where(n);
     return '<section class="letterChapter"><div><b>'+(w.town+1)+'장 '+story.names[w.town]+' · '+(w.chapter+1)+'챕터 '+w.chapterName+'</b>'+
       '<span>EP '+(w.episode+1)+' · '+w.episodeName+' · '+(n%5+1)+'/5</span></div>'+
       '<button data-act="journal" data-i="'+w.town+'">마을 수첩</button></section>';
   }
   function artHeader(chapter,l,scene){
     const item=scene?.art||(l.stamp==='festival1'?'festival0':'festival1');
     const partner=scene?(item==='drum'?'grove1':'hero'):l.stamp;
     const w=chapter<216&&story?.where(5*chapter);
     const place=w?story.names[w.town]:chapter>=216?'무한 여정':Campaign.books[Math.floor(chapter/36)];
     const label=!scene?place:w?(w.main?'마을 이야기':'이웃 편지'):l.island;
     return '<header class="parcelSky" data-tint="'+l.theme+'"><div class="postStars"></div>'+
       '<span class="postBalloon">'+img(item)+'</span>'+
       '<b>'+label+'</b><h2 id="sheetTitle">'+(scene?scene.title:l.island)+'</h2>'+
       '<div class="postIsle">'+img(partner)+'</div></header>';
   }
   function link(){
     const task=gate();
     if(task)return '<button class="trailLink postLink" data-act="post">'+img(task.pic)+
       '<span><b>'+task.title+'</b><small>'+story.names[task.town]+' · 마을 미션</small></span> ›</button>';
     const end=needsEnd(),scene=!end&&moment(p.cleared,p.branch);
     return '<button class="trailLink postLink" data-act="post">'+img(end?'festival2':scene.art)+
       '<span><b>'+home()+'</b><small>'+(end?'우리 집 식탁':scene.island+' · '+scene.name)+'</small></span> ›</button>';
   }
   const can=key=>globalThis.SomangPace?.can(S,key)??true;
   function extras(stage){
     const {chapter,n,reward,pack,letter:l,step}=stage.post;
     const links=[
       can('album')&&'<button data-act="postbook">'+img('goods2')+'우표첩 '+chapter+(S.embroidery?.thread&&chapter?' ✦':'')+'</button>',
       can('plans')&&'<button data-act="blueprints">건물 뽑기</button>',
       can('classic')&&'<button data-act="journey" data-path="'+S.puzzlePath+'">별길 산책 ★ '+classicStars()+'</button>'
     ].filter(Boolean);
     const music=can('concert')&&concertLink?.()||'';
     if(!links.length&&!music)return '';
     const progress=n>=1080?'무한 여정 · 별가루 '+p.dust:stage.post.scene?.island||Campaign.books[Math.floor(chapter/36)]+' · '+l.island;
     const bonus=n>=1080?' · 별당 별가루 1개'+(step===4?'에 3개 더':''):step===4?' · 기념우표':'';
     const label=!can('album')?'더보기':links.length===1&&!music?'우표첩과 보상':'우표첩과 더보기';
     return '<details class="parcelExtras"><summary>'+label+'</summary>'+
       '<p>'+progress+'<br>'+resName(l.res)+' 두 배 수확 · 성공하면 '+pack+'개 더, 금화 '+reward+'개'+bonus+'</p>'+
       '<nav class="parcelNav">'+links.join('')+'</nav>'+music+'</details>';
   }
   function mission(stage){
     if(stage.goals.length!==1)return stage.goal;
     const [key]=stage.goals[0];
     const icon={rockets:'<i class="sparkBadge"></i>',clouds:'<i class="skyPuff"></i>',mail:'<i class="letterStamp"></i>',ice:'<img src="art/ice.svg" alt="">'}[key]||'';
     const verb={rockets:' 터뜨리기',ice:' 녹이기',mail:' 배달하기',powers:' 만들기',need:' 모으기',whale:' 모으기'}[key]||'';
     const second=['두레박 올리기','날개 펼치기','목소리 따라가기'][stage.post.n];
     return icon+stage.goal+verb+(second?' → '+second:'');
   }
   function advice(l){
     const a=l.advisor;
     return a?'<aside class="sideVoice">'+img(a.face)+'<span><b>'+a.name+'</b> '+a.line+'</span></aside>':''
   }
   function open(){
     if(gate())return onTask();
     if(needsEnd())return ending();
     const stage=make(),{letter:l,chapter,step,branch,n,help}=stage.post;
     const scene=stage.post.scene||moment(n,branch);
     const perks=can('thread');
     const fork=step===2?'<section class="letterFork">'+advice(l)+'<b>드림이는 어떻게 할까요?</b><div>'+
       l.choices.map((str,i)=>'<button data-act="route" data-i="'+i+'" aria-pressed="'+(i===branch)+'">'+
         '<strong>'+str+'</strong>'+(perks?'<small>별 잇기 · '+(i?'도구 +1':'불꽃북 +2')+'</small>':'')+'</button>').join('')+'</div></section>':'';
     const landscape=stage.clouds?.length||stage.whale?'sky':stage.rockets?.length?'night':'field';
     sheet('<div class="postBook parcelLetter" data-landscape="'+landscape+'">'+artHeader(chapter,l,scene)+'<div class="parcelPage">'+chapterHeader(n)+previousLine(n)+
       '<div class="postMessage">'+img(l.face)+'<div><b>'+l.name+'</b><p>'+scene.request+'</p></div></div>'+fork+
       '<div class="postMission"><strong>'+mission(stage)+'</strong></div>'+
       (help?'<b class="postGift">이웃의 응원으로 손길 +'+help+'!</b>':'')+
       '<button class="big green postGo" data-act="island" data-i="'+n+'">'+scene.action+' <span aria-hidden="true">›</span></button>'+
       extras(stage)+'</div></div>');
   }
   function album(page=Math.floor((p.archive.length-1)/12)){
     if(!Number.isInteger(page))page=Math.max(0,Math.ceil(p.archive.length/12)-1);
     const last=Math.max(0,Math.ceil(p.archive.length/12)-1);
     page=Math.max(0,Math.min(last,page));
     const list=p.archive.slice(page*12,page*12+12);
     const stamp=(c,i)=>{const l=read(c.chapter,4,c.branch);
       return '<button'+StarThread.ribbon(S,i)+' data-act="postcard" data-i="'+i+'">'+img(l.stamp)+'<b>'+l.island+'</b><small>'+
         '★ '+c.marks.reduce((a,b)=>a+b,0)+'</small></button>';
     };
     const pages=list.map(c=>stamp(c,c.chapter)).join('');
     sheet('<div class="albumPage"><h2 id="sheetTitle">드림이의 우표첩</h2>'+
       '<p class="postCount">우표 '+Math.floor(p.cleared/5)+'장 · ★ '+p.stars+'</p>'+
       StarThread.wallet(S)+
       '<div class="sixLights">'+Campaign.subjects.map((s,i)=>'<span class="'+(p.cleared>=(i+1)*180?'lit':'')+'">★<small>'+s+'</small></span>').join('')+'</div>'+
       (p.ending?'<button class="mini" data-act="ending" data-i="0">엔딩 다시 보기</button>':'')+
       (pages?'<p class="sub">우표를 눌러 편지를 다시 읽어요.</p><div class="stampGrid">'+pages+'</div>':
       '<div class="firstStamp">'+img('goods2')+'<p>아기 구름에게 자리를 내어 주면<br>첫 우표를 붙여 줄게!</p></div>')+
       (last>0?'<div class="paging"><button class="mini" data-act="postbook" data-i="'+(page-1)+'" '+(!page?'disabled':'')+'>‹ 이전</button> '+(page+1)+' / '+(last+1)+' <button class="mini" data-act="postbook" data-i="'+(page+1)+'" '+(page===last?'disabled':'')+'>다음 ›</button></div>':'')+
       (p.recent.length?'<h3>무한 여정 · 최근 열두 섬</h3><div class="stampGrid">'+p.recent.map((c,j)=>stamp(c,216+j)).join('')+'</div>':'')+
       '<button class="big blue" data-act="post">'+(gate()?.title||home())+' ›</button></div>');
   }
   function card(i){
     const c=i>=216?p.recent[i-216]:p.archive[i];if(!c)return album();
     const lines=classic=>c.marks.map((_,j)=>{
       const letter=classic?Campaign.read(c.chapter,j,c.branch):read(c.chapter,j,c.branch);
       const n=5*c.chapter+j;
       const {title,request}=classic?StoryMoments.at(n,c.branch):moment(n,c.branch);
       return {...letter,title,request};
     });
     const render=list=>list.map((v,j)=>'<article><b>'+v.title+' <em>'+'★'.repeat(c.marks[j])+'</em></b>'+
       '<p><strong>'+v.name+'</strong> '+v.request+'</p><small><strong>'+(v.replyName||v.name)+'</strong> '+v.reply+'</small>'+advice(v)+'</article>').join('');
     const ls=lines(false);
     const l=ls[0];
     const w=i<216&&story?.where(5*i);
     const old=w?.main&&(i+1)*5<=S.seven?.old?lines(true):null;
     sheet('<div class="postBook stampRead">'+artHeader(c.chapter,ls[4])+'<div class="parcelPage">'+
       '<b>'+ls[2].name+'에게 보낸 답장 · '+ls[2].choices[c.branch]+'</b>'+
       (i<216&&globalThis.Cutscene?'<button class="big amber" data-act="cutscene" data-i="'+5*i+'">장면 다시 보기 ›</button>':'')+
       StarThread.panel(S,i,l)+
       render(ls)+
       (old?'<details class="oldLetters"><summary>예전 편지 · '+old[0].island+'</summary><b>그때의 답장 · '+old[2].choices[c.branch]+'</b>'+render(old)+'</details>':'')+
       (w?'<button class="mini" data-act="journal" data-i="'+w.town+'">'+story.names[w.town]+' 수첩</button>':'')+
       '<button class="big blue" data-act="postbook" data-i="'+Math.floor(i/12)+'">우표첩으로</button></div></div>');
   }
   function choose(i){
     if(gate())return onTask();
     if(p.cleared%5!==2||![0,1].includes(i))return;
     p.branch=i;save();open();
   }
   function start(n){
     if(gate())return onTask();
     if(n!==p.cleared)return;
     const stage=make();if(!stage)return ending();
     goWork(stage.res,stage.id,stage);
   }
   // Preview the saved cursor, never the last branch of the previous island.
   // A choice and the book ending always open their full page first.
   function preview(n){
     if(n!==p.cleared)return null;
     const task=gate();
     if(task)return {gate:task};
     if(needsEnd())return null;
     const stage=make(),scene=stage.post.scene||moment(n,stage.post.branch);
     if(n%5===2)return {face:scene.face,name:scene.name,choice:true};
     return {face:scene.face,name:scene.name,island:scene.island,art:scene.art,
       request:scene.request,goal:mission(stage),arrival:n%5===0};
   }
   function proceed(n){
     if(n!==p.cleared||gate()||needsEnd()||n%5===2)return false;
     start(n);return true;
   }
   return {link,open,album,card,start,choose,ending,preview,proceed};
 }
 globalThis.IslandPost=Object.freeze({init,current,record,create});
})();
