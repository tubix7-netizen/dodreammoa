// 별빛 연주회. Each piece is a three-note puzzle with no timer or entry fee.
// The songs use exactly the same drum footprints as the 7×7 harvest board.
(() => {
 'use strict';
 const patterns={
   line:['번개길','가로나 세로 한 줄','줄 끝까지 번개가 달려요.','━'],
   wing:['나비날개','네모의 세 꼭짓점','빈 모서리에도 십자가 퍼져요.','◩'],
   cross:['별똥별','대각선 한 줄','가운데 북에서 X자로 퍼져요.','✧'],
   free:['세 박자','자유롭게 세 곳','각 북의 상하좌우가 터져요.','✚']
 };
 // Friend ID, title, three rehearsal beats, performance, encore line.
 const songs=[
   [8,'구름 한 장의 초대장',
     '우물가에서 종이 한 장을 주웠어. 구름처럼 보송보송해. 드림아, 북으로 펼쳐 볼까?',
     '초대장이었어! 그런데 받는 사람 자리가 비었네. 나비한테 물어보자.',
     '나비가 내 코에 앉았어. 나도 무대에 오르라고? 다리가 달달 떨리는데…',
     '첫 박을 놓쳤어. 그런데 다들 두 번째 박도 치지 않고 날 기다려 줬어. 그래서 우리, 같이 시작했어!',
     '나도 딱 맞춰서 폴짝!'],
   [0,'빵 한 조각의 박자',
     '몽실이 초대장에 빵 부스러기가 묻었어요. 쪼르르 따라가 볼까요?',
     '오븐에서 빵이 한 줄로 춤춰요! 맨 끝에 조그만 빵 하나만 가만히 앉아 있어요.',
     '동생 줄 몫이래요. 발끝으로 살금살금, 잠든 아이들 옆을 지나가요.',
     '작은 빵을 두 쪽으로 나눴더니 단면이 하트예요. 빵을 나눠 먹는 소리도 제법 좋은 반주네요. 바삭, 바삭!',
     '반죽이 천장까지 뛰었어요!'],
   [1,'빈 잔의 노래',
     '과일주스를 다 나눠 주니 내 앞엔 빈 잔뿐이네요. 어라, 똑똑 소리가 나요.',
     '잔마다 물을 조금씩 채워 볼까요? 얕은 잔은 새처럼, 깊은 잔은 곰처럼 울려요.',
     '첫 손님이 건넨 잔에는 별이 하나 떠 있어요. 깨지지 않게 살살 두드려요.',
     '컵을 내려놓고 보니 내 잔에도 주스가 찼어요. 친구들이 자기 몫을 한 모금씩 남겨 온 거예요.',
     '잔 속에 별이 퐁당!'],
   [2,'씨앗에게 들려준 왈츠',
     '오늘 무대 맨 앞자리는 이 씨앗 거예요. 너무 작아서 아무도 못 보겠죠?',
     '새싹이 보고 싶대요. 나비가 공연장 창문을 살짝 열어 줄 수 있을까요?',
     '햇살이 바닥에 누웠어요. 저 끝까지 노란 길을 놓아 주세요.',
     '공연이 끝나고 의자를 치우다 초록 싹을 발견했어요. 내일도 같은 자리를 비워 둬야지!',
     '새싹도 고개를 까딱!'],
   [3,'반송된 박수',
     '주소 없는 편지야. 열어 보니까 손뼉 소리만 났어. 이걸 누구한테 전하지?',
     '봉투 안에 작은 별이 있네. 발자국처럼 이어진 빛을 쫓아가 보자.',
     '도착한 곳이… 내 우체국이야! 창가에 나비 한 마리가 기다려.',
     '늘 뒷문으로 편지만 두고 가던 나를 위해 다들 뒷문 쪽으로 의자를 돌렸어. 오늘은 맨 앞줄이다냥!',
     '박수가 우체국까지 들려!'],
   [4,'바람을 쉬게 해 줘',
     '풍차가 하품해요. 종일 마을 일을 하느라 축제 구경도 못 했대요.',
     '바람아, 오늘만 내 옆에 앉아. 드림이가 구름 사이로 길을 내 줄 거야.',
     '그런데 바람이 멎으니 풍차가 쓸쓸하대요. 내가 커다란 북이 돼 볼까요?',
     '배를 살짝 두드렸더니 꼬르륵! 바람이 웃음을 터뜨려 풍차가 저절로 빙글 돌았어요.',
     '배꼽까지 둥둥 울려요!'],
   [5,'제자리로 돌아오는 말',
     '회전목마가 속삭였어요. 아무리 달려도 늘 같은 곳이라 심심하대요.',
     '나비야, 저 말의 갈기에 여행 중에 만난 꽃향기를 묻혀 줘.',
     '출발선에 친구들을 세워 볼까요? 이번 바퀴엔 내가 제일 먼저 손 흔들래요!',
     '말이 한 바퀴 돌아왔을 때 다 같이 외쳤어요. “잘 다녀왔어?” 이제 매번 돌아올 곳이 있어서 좋대요.',
     '한 바퀴만 더, 딱 한 바퀴!'],
   [7,'아주 작은 코 고는 소리',
     '쉿, 해먹 밑에 아기 새들이 자요. 큰 소리 없이도 북을 칠 수 있을까요?',
     '북 위에 꽃잎을 깔았어요. 눈을 감으면 나비가 이불을 덮어 주는 것 같아요.',
     '달빛이 눈꺼풀을 간질여요. 저 위에 별빛 커튼을 조금 쳐 주세요.',
     '잠든 줄 알았던 아기 새들이 발끝으로 박자를 맞추고 있었어요. 나도 같이 누워서 발가락으로 인사했어요.',
     '눈 감고도 박자가 보여요.'],
   [6,'아홉 번째 별은 어디에',
     '천문대에서 아홉 자리를 준비했어요. 여덟 개만 빛나고 하나는 캄캄하네요.',
     '첫날 주운 초대장이 망원경에 걸렸어요. 뒷장에 금빛 실이 한 줄 이어져 있네요.',
     '실 끝이 무대 한가운데 닿았어요. 드림아, 이번에는 우리 쪽을 바라봐 줄래요?',
     '맨날 우리 뒤에서 북을 쳐 주던 드림이가 앞을 봤어요. 여덟 친구가 서로의 손을 잡자 드림이 발밑에서 아홉 번째 별이 환하게 켜졌어요.',
     '아홉 별이 모두 반짝여요!']
 ];
 const valid=(v,end)=>Number.isInteger(v)&&v>=0&&v<end;
 const name=i=>i===8?'몽실':HavenData.FOLK[i].name;
 const face=i=>i===8?'guide0':'buddy'+i;
 const unlocked=s=>Math.floor(s.cleared/3);
 const kindAt=i=>ConcertLevels[i*3+2].kind;
 function init(S){
   const prev=S.concert||{},cleared=valid(prev.cleared,28)?prev.cleared:0,n=Math.floor(cleared/3);
   return S.concert={cleared,guest:valid(prev.guest,n)?prev.guest:n-1,
     encores:valid(prev.encores,512)?prev.encores&((1<<n)-1):0};
 }
 function judge(level,marks){
   if(!level||!Array.isArray(marks)||!marks.every(i=>level.pads.includes(i)))return null;
   const beat=Puzzle.scoreBeat(marks);
   if(!beat)return null;
   const missing=level.goals.filter(i=>!beat.cells.includes(i));
   const woke=level.sleep.filter(i=>beat.cells.includes(i));
   return {beat,missing,woke,ok:level.kind===beat.kind&&!missing.length&&!woke.length};
 }
 function solution(level){
   const p=level.pads;
   for(let a=0;a<p.length-2;a++)for(let b=a+1;b<p.length-1;b++)for(let c=b+1;c<p.length;c++){
     const picks=[p[a],p[b],p[c]];
     if(judge(level,picks).ok)return picks;
   }
 }
 function complete(S,index,marks){
   const s=S.concert;
   if(!valid(index,27)||s.cleared!==index||!judge(ConcertLevels[index],marks)?.ok)return false;
   s.cleared++;
   if(s.cleared%3===0){
     s.guest=unlocked(s)-1;
     S.market.coins+=20;
     S.embroidery.thread++;
   }
   return true;
 }
 function invite(s,i){
   if(!valid(i,unlocked(s)))return false;
   s.guest=i;
   return true;
 }
 function guest(s){
   const i=s.guest;
   if(!valid(i,unlocked(s)))return null;
   const id=songs[i][0],cheer=songs[i][6],kind=kindAt(i);
   return {i,kind,face:face(id),name:name(id),cheer,title:patterns[kind][0]};
 }
 function encore(S,r){
   const s=S.concert,g=guest(s);
   if(!g||!r||(!r.won&&!r.harvested)||r.encore!==g.i)return null;
   const first=!(s.encores&(1<<g.i));
   s.encores|=1<<g.i;
   S.market.coins+=2;
   if(first)S.embroidery.thread++;
   return {...g,first,final:first&&golden(s)};
 }
 // Only build the 2,464 shaped trios when assistance is requested.
 let footprints;
 function options(){
   if(footprints)return footprints;
   const all=[];
   const add=marks=>{
     const {kind,cells}=Puzzle.scoreBeat(marks);
     all.push({marks,cells,kind});
   };
   for(let a=0;a<49;a++){
     const x=a%7,y=Math.floor(a/7);
     // Enumerate each corner only once and each line in its forward direction.
     for(let i=0;i<7;i++)if(i!==x)for(let j=0;j<7;j++)if(j!==y)add([a,y*7+i,j*7+x]);
     for(const [step,span] of [[1,6-x],[7,6-y],[6,Math.min(x,6-y)],[8,Math.min(6-x,6-y)]]){
       for(let i=1;i<span;i++)for(let j=i+1;j<=span;j++)add([a,a+step*i,a+step*j]);
     }
   }
   return footprints=all;
 }
 function suggest(marks,values,wish){
   let best=-1,score=-1;
   for(const variant of options()){
     if(!marks.every(i=>variant.marks.includes(i)))continue;
     const n=variant.cells.reduce((total,i)=>total+values[i],0)+(variant.kind===wish?5000:0);
     if(n>score){score=n;best=variant.marks.find(i=>!marks.includes(i))}
   }
   return best;
 }
 function golden(state){return state.encores===511}
 function diagram(kind){
   const trio={line:[3,4,5],wing:[0,2,6],cross:[0,4,8]}[kind];
   return '<span class="beatDiagram" aria-hidden="true">'+Array.from({length:9},(_,i)=>'<i'+(trio.includes(i)?' class="on"':'')+'></i>').join('')+'</span>';
 }
 function create({S,sheet,img,art,save,render}){
   const state=init(S);
   let group=0,index=-1,marks=[],solved=false;
   const button=(action,label,className='',id='',attrs='')=>'<button class="'+className+'" data-act="concert" data-part="'+action+'" data-i="'+id+'" '+attrs+'>'+label+'</button>';
   function link(){
     const n=state.cleared,desc=n===27?'아홉 무대 다시 보기':'악보 퍼즐 '+n+'/27';
     return button('book',img('drum')+'<b>별빛 연주회</b><span>'+desc+' ›</span>','concertLink');
   }
   function book(i,show=false,prize=false){
     group=valid(i,9)?Math.min(i,unlocked(state)):Math.min(8,unlocked(state));
     index=-1;
     const [friend,title]=songs[group],base=3*group,finished=group<unlocked(state);
     const selected=group===state.guest,played=!!(state.encores&(1<<group)),kind=kindAt(group);
     const intro=show&&finished?songs[group][5]:songs[group][2+Math.min(2,state.cleared-base)];
     const faces=songs.map(([f,t],j)=>button('group',img(face(f))+(j<unlocked(state)?'<i>'+(state.encores&(1<<j)?'♥':'★')+'</i>':''),
       '',j,'aria-label="'+name(f)+' · '+t+'" aria-pressed="'+(j===group)+'" '+(j>unlocked(state)?'disabled':''))).join('');
     const pieces=ConcertLevels.slice(base,base+3).map((l,j)=>button('play',
       '<i>'+patterns[l.kind][3]+'</i><span>'+(base+j<state.cleared?'✓ ':j+1+'악장 · ')+patterns[l.kind][0]+'</span>',
       'part'+(base+j===state.cleared?' current':''),base+j,base+j>state.cleared?'disabled':'')).join('');
     const perf=ConcertStage.scene({friend,kind,img,art,playing:show&&finished});
     const gifts=prize?'<div class="concertGift">첫 공연 선물 · 금화 +20 · 금빛 실 +1</div>':'';
     const extra=finished?'<div class="encoreBox"><b>'+(played?'♥':'♡')+' '+name(friend)+'의 앙코르 · '+patterns[kind][0]+'</b><small>초대한 이웃은 불꽃북 피버타임 끝에 이 모양으로 함께 쳐요. 완주하면 금화 +2'+(played?'':' · 첫 성공은 금빛 실도 +1')+'</small>'+
       (selected?'<strong>✓ 응원하러 갈게요!</strong>':button('invite','응원하러 와 줘!','invitation',group))+'</div>':'';
     const next=group<8?button('group','다음 무대로 ›','big green',group+1):button('post','편지로 돌아가기 ›','big green');
     const main=finished?(show?next:button('watch','공연 다시 보기 ›','big berry',group)):button('play',state.cleared%3?'다음 악장 연주하기 ›':'첫 악장 연주하기 ›','big green',state.cleared);
     sheet('<section class="concertBook"><header><span>별빛 연주회 '+(group+1)+' / 9</span><h2 id="sheetTitle">'+title+'</h2></header>'+
       perf+'<div class="concertBody"><div class="cSpeech">'+img(face(friend))+'<div><b>'+name(friend)+'</b>'+intro+'</div></div>'+gifts+
       '<nav class="cParts">'+pieces+'</nav>'+main+extra+
       '</div><div class="cChooser"><nav class="cSeats">'+faces+'</nav><div class="concertBack">'+button('post','‹ 편지로 돌아가기')+'<b>악보 '+state.cleared+'/27 ♥ '+state.encores.toString(2).replaceAll('0','').length+'/9</b></div>'+
       (unlocked(state)?'<div class="cGolden">'+(golden(state)?'★ 황금 불꽃북 · 자유 퍼즐 시작 충전 +1':'아홉 친구의 앙코르를 모으면 황금 불꽃북이 열려요.')+'</div>':'')+
       '</div></section>');
   }
   function play(i){
     if(!valid(i,27)||i>state.cleared)return;
     index=i;group=Math.floor(i/3);marks=[];solved=false;
     const l=ConcertLevels[i],kind=l.kind,pattern=patterns[kind],friend=songs[group][0];
     const grid=Array.from({length:49},(_,j)=>{
       if(l.pads.includes(j))return button('pad','<span></span>','cTile pad',j,'aria-label="'+(1+Math.floor(j/7))+'행 '+(1+j%7)+'열 북" aria-pressed="false"');
       if(l.goals.includes(j))return '<div class="cTile note" aria-label="음표"><b>♪</b></div>';
       if(l.sleep.includes(j))return '<div class="cTile chick" aria-label="잠든 병아리"><i></i><b>z</b></div>';
       return '<div class="cTile rest"></div>';
     }).join('');
     const talk=songs[group][2+i%3];
     sheet('<section class="scorePage" data-kind="'+kind+'"><div class="scoreTop"><header>'+button('group','‹ 무대','backToStage',group)+'<span>악보 '+(i+1)+' / 27</span></header>'+
       '<div class="cSpeech">'+img(face(friend))+'<div><b>'+name(friend)+'</b>'+talk+'</div></div>'+
       '<h2 id="sheetTitle">'+diagram(kind)+pattern[0]+' · '+pattern[1]+'</h2>'+
       '<div class="cInstructions">북 세 개로 모든 음표를 켜요. '+pattern[2]+'</div></div>'+
       '<div class="scoreGrid">'+grid+'</div><div class="scoreFoot">'+
       '<div class="scoreLine"><b></b>'+button('hint','힌트','showPad')+button('reset','다시','resetPads')+'</div>'+
       '<div class="cStatus" role="status"></div>'+button('strike','세 곳을 골라요','big amber strike')+'</div></section>');
     paint();
   }
   const $=q=>document.querySelector('#sheet .scorePage '+q);
   function paint(hint=-1,feedback=''){
     const l=ConcertLevels[index],grid=$('.scoreGrid');
     if(!grid||!l)return;
     const result=judge(l,marks);
     const cells=new Set(result?result.beat.cells:marks.flatMap(Puzzle.beatCells));
     const bad=result?.woke.length||l.sleep.some(i=>cells.has(i));
     const count=l.goals.filter(i=>cells.has(i)).length;
     for(let i=0;i<49;i++){
       const el=grid.children[i],pos=marks.indexOf(i);
       el.classList.toggle('lit',cells.has(i));
       el.classList.toggle('newBeat',!!result?.beat.extra.includes(i));
       el.classList.toggle('cHint',hint===i);
       if(l.pads.includes(i)){
         el.setAttribute('aria-pressed',String(pos!==-1));
         el.firstChild.textContent=pos<0?'':pos+1;
       }
     }
     const status=$('.cStatus');
     status.textContent=feedback||(bad?'쉿! 졸린 병아리에게 빛이 닿아요.':result?result.ok?'모든 음표가 반짝여요!':result.beat.kind!==l.kind?'북을 '+patterns[l.kind][1]+' 모양으로 놓아 봐요.':'불이 꺼진 음표가 있어요. 북을 다시 골라요.':
       l.sleep.length?'잠든 병아리는 깨우지 않도록 조심해요.':'보라색 북을 누르면 상하좌우가 켜져요.');
     status.classList.toggle('warn',!!bad);
     $('.scoreLine b').textContent='♪ '+count+' / '+l.goals.length+' · 북 '+marks.length+' / 3';
     const btn=$('.strike');
     btn.disabled=!result;
     btn.textContent=result?(result.ok?patterns[l.kind][0]+' 연주하기!':'마지막 북 바꾸기'):'세 곳을 골라요';
     btn.classList.toggle('green',!!result?.ok);
     btn.classList.toggle('amber',!result?.ok);
   }
   function strike(){
     const l=ConcertLevels[index],result=judge(l,marks);
     if(!result)return;
     if(!result.ok){marks.pop();paint();return}
     solved=true;
     const fresh=complete(S,index,marks);
     if(fresh){save();render()}
     const grid=$('.scoreGrid');
     grid.classList.add('playing');
     for(const el of grid.querySelectorAll('button')){
       el.classList.remove('cHint');
       el.setAttribute('aria-disabled','true');
       el.tabIndex=-1;
     }
     for(const i of result.beat.cells){
       const d=Math.min(...marks.map(j=>Math.hypot((i%7)-(j%7),Math.floor(i/7)-Math.floor(j/7))));
       grid.children[i].style.setProperty('--delay',Math.round(d*55)+'ms');
     }
     $('.cStatus').textContent=index%3===2?'마지막 음표까지 켜졌어요!':'한 소절 완성! 다음 악장이 기다려요.';
     $('.scoreLine').innerHTML='<b>★ '+songs[group][1]+' · '+(index%3+1)+'악장</b>';
     const b=$('.strike');
     b.dataset.part=index%3===2?'finish':'continue';
     b.textContent=index%3===2?'무대 열기 ›':'다음 악장 ›';
     b.dataset.fresh=fresh?'yes':'no';
   }
   function act(b,i,post){
     if(!b.isConnected)return;
     const part=b.dataset.part;
     if(part==='post')return post.open();
     if(part==='book')return book();
     if(part==='group')return book(i);
     if(part==='watch')return book(i,true);
     if(part==='play')return play(i);
     if(part==='invite'&&invite(state,i)){save();book(i,true);return}
     if(index===-1)return;
     if(solved){
       if(part==='finish')book(group,true,b.dataset.fresh==='yes');
       if(part==='continue')play(index+1);
       return;
     }
     if(part==='strike')return strike();
     if(part==='pad'){
       const n=marks.indexOf(i);
       if(n>=0)marks.splice(n,1);
       else if(ConcertLevels[index].pads.includes(i)){
         if(marks.length===3)marks.pop();
         marks.push(i);
       }
       paint();
     }
     if(part==='hint'){
       const key=solution(ConcertLevels[index]);
       const wrong=marks.find(j=>!key.includes(j));
       paint(wrong??key.find(j=>!marks.includes(j)),wrong!=null?'반짝이는 북을 한 번 더 눌러 빼요.':marks.length===3?'완벽해요. 연주해 볼까요?':'반짝이는 북을 눌러 보세요.');
     }
     if(part==='reset'){marks=[];paint()}
   }
   return {link,act,book,golden:()=>golden(state),guest:()=>guest(state),encore:r=>encore(S,r)};
 }
 globalThis.HavenConcert=Object.freeze({init,complete,invite,guest,encore,judge,solution,suggest,patterns,golden,diagram,create});
})();
