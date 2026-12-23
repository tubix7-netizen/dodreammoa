// 캐릭터 — who walks the village. Dream is there from the start. A neighbour
// who has grown fond of Dream will swap places for a while, and eleven more
// friends come out of the capsule draw (coins or tickets, sometimes nobody at
// all, never the same one twice; 이룸이 within the first four). A drawn friend may also move into
// a neighbour's place. Everyone has one thing only they can do: the round
// button at the lower right. Only Dream drums.
// Saved in S.cast = {now, own:[drawn], tickets, miss, swap:{neighbour: id}}.
globalThis.HavenCast=(()=>{
 'use strict';
 const LIKE=5,PRICE=[150,250,400,650,1000,1500,2200,3000,4000,5200,6600],SURE=4,BASE=.4,TICKETS=9;
 const folk=(i,id,name,kind,icon,does,say,hue)=>({id,name,kind,icon,does,say,hue,i,sheet:i<4?'pals':'guests',row:i%4});
 const drawn=(j,id,name,kind,icon,does,say,hue)=>({id,name,kind,icon,does,say,hue,j,drawn:true,sheet:j<4?'cast0':j<8?'cast1':'cast2',row:j<8?j%4:j-7});
 const LIST=[
   {id:'dream',name:'드림이',kind:'북 치는 친구',icon:'drum',does:'둥둥 북 치기',say:'준비완료!',hue:'#ffd9b0',sheet:'cast2',row:0},
   folk(0,'bunny','토실','토끼','hop','깡충깡충','폴짝!','#ffd6e2'),
   folk(1,'bear','포근','곰','hug','꼭 안아 주기','꼬옥!','#f3d9b8'),
   folk(2,'chick','삐약','병아리','flap','파닥파닥','삐약!','#fff0a6'),
   folk(3,'cat','냥냥','고양이','mail','편지 휙','편지 왔다냥!','#ffe0b8'),
   folk(4,'panda','뚠뚠','판다','roll','데굴데굴','데구루루!','#dfe6f4'),
   folk(5,'puppy','보리','강아지','tail','꼬리 뱅글','멍멍!','#ffdcae'),
   folk(6,'fox','별님','여우','flip','별 재주넘기','반짝!','#ffd0b0'),
   folk(7,'koala','말랑','코알라','nap','쿨쿨 낮잠','음냐…','#dbe2ee'),
   drawn(0,'irum','이룸이','별 친구','spin','별빛 바람개비','이루어져라!','#bfe4ff'),
   drawn(1,'lion','어흥','사자','roar','우렁찬 어흥','어흥!','#ffdf9e'),
   drawn(2,'penguin','펭펭','펭귄','slide','배로 쭈르륵','슈웅!','#cfe8ff'),
   drawn(3,'elephant','뿌우','코끼리','spray','무지개 물줄기','뿌우!','#d5e0f5'),
   drawn(4,'frog','개굴','개구리','leap','높이 폴짝','개굴!','#d2f2b8'),
   drawn(5,'pig','꿀꿀','돼지','puff','빵빵 둥실','두둥실!','#ffd3df'),
   drawn(6,'turtle','꼬북','거북이','shell','등껍질 뱅글','빙그르르!','#cdeec0'),
   drawn(7,'unicorn','유니','유니콘','bow','무지개 발구르기','히히힝!','#e7d6ff'),
   drawn(8,'haebom','해봄이','해녀','dive','풍덩 물질','호오이!','#ffd3c9'),
   drawn(9,'horse','홀스','파란 말','trot','신나는 말춤','다그닥 다그닥!','#c4e6ff'),
   drawn(10,'haenaem','해냄이','아기 천사','fly','포르르 날기','해냈다!','#cfe0ff')
 ];
 const POOL=LIST.filter(c=>c.drawn),FOLKS=LIST.filter(c=>c.i>=0),DREAM=LIST[0];
 const get=id=>LIST.find(c=>c.id===id)||null;
 // Tidy the saved part in place, so every caller holds the same object.
 function box(S){
   const b=S.cast&&typeof S.cast==='object'?S.cast:S.cast={};
   b.own=Array.isArray(b.own)?[...new Set(b.own)].filter(id=>get(id)?.drawn):[];
   b.tickets=Number.isSafeInteger(b.tickets)&&b.tickets>0?Math.min(TICKETS,b.tickets):0;
   b.miss=Number.isSafeInteger(b.miss)&&b.miss>0?Math.min(9,b.miss):0;
   const swap={},used=new Set();
   for(const [i,id] of Object.entries(b.swap&&typeof b.swap==='object'?b.swap:{}))
     if(FOLKS[i]&&b.own.includes(id)&&!used.has(id)){swap[i]=id;used.add(id)}
   b.swap=swap;
   if(!get(b.now)||!playable(S,b.now,b))b.now='dream';
   return b;
 }
 // A village that is already grown gets a few tickets to begin with.
 function init(S){
   const first=!S.cast;box(S);
   if(first)S.cast.tickets=1+Math.min(3,Math.floor((S.level||1)/3));
 }
 const hearts=(S,i)=>S.friends?.entries?.[i]?.hearts||0;
 const home=(S,i)=>S.folk?.[i]?.st==='home';
 const fond=(S,i)=>home(S,i)&&hearts(S,i)>=LIKE;
 function playable(S,id,b=box(S)){
   const c=get(id);
   return !!c&&(c===DREAM||(c.drawn?b.own.includes(id):fond(S,c.i)));
 }
 const who=S=>get(box(S).now);
 function choose(S,id){
   if(!playable(S,id))return false;
   S.cast.now=id;return true;
 }
 const left=S=>{const own=box(S).own;return POOL.filter(c=>!own.includes(c.id))};
 const price=S=>left(S).length?PRICE[box(S).own.length]:null;
 const waiting=S=>left(S).length?box(S).tickets:0;
 const canDraw=S=>!!left(S).length&&(box(S).tickets>0||(S.market?.coins||0)>=price(S));
 const chance=S=>HavenLuck.chance(BASE,box(S).miss);
 // A friend's id, or {miss: what was in the capsule instead}, or null unpaid.
 function draw(S,luck=Math.random(),fate=Math.random()){
   const from=left(S),b=box(S),cost=price(S);
   if(!from.length)return null;
   if(b.tickets>0)b.tickets--;
   else if((S.market?.coins||0)>=cost)S.market.coins-=cost;
   else return null;
   if(fate>=chance(S)){b.miss++;return {miss:HavenLuck.empty(S,8,luck)}}
   b.miss=0;const star=from.find(c=>c.id==='irum');
   const c=star&&b.own.length>=SURE-1?star:from[Math.min(from.length-1,Math.floor(luck*from.length))];
   b.own.push(c.id);return c.id;
 }
 function ticket(S,n=1){
   const b=box(S),got=left(S).length?Math.max(0,Math.min(n,TICKETS-b.tickets)):0;
   b.tickets+=got;return got;
 }
 // A drawn friend moves into the place of a neighbour, or gives it back.
 const lives=(S,id)=>{const e=Object.entries(box(S).swap).find(([,v])=>v===id);return e?+e[0]:-1};
 function settle(S,id,i){
   const b=box(S);
   if(!get(id)?.drawn||!b.own.includes(id))return false;
   const was=lives(S,id);
   if(i==null){if(was<0)return false;delete b.swap[was];return true}
   if(!FOLKS[i]||!fond(S,i))return false;
   if(was>=0)delete b.swap[was];
   if(was!==i)b.swap[i]=id;
   return true;
 }
 // Who is seen in neighbour i's place: themselves, the friend who moved in,
 // or Dream while the player walks about as that very one.
 function look(S,i){
   if(!S||!FOLKS[i])return null;
   const b=box(S),c=get(b.swap[i])||FOLKS[i];
   return c.id===b.now?DREAM:c;
 }
 // Drawn friends without a place stroll through the village, and so does
 // Dream when somebody else is being played.
 function roamers(S){
   const b=box(S),out=POOL.filter(c=>b.own.includes(c.id)&&c.id!==b.now&&lives(S,c.id)<0);
   if(b.now!=='dream'&&!(get(b.now).i>=0)&&lives(S,b.now)<0)out.unshift(DREAM);
   return out;
 }
 const art=n=>'art/'+n+'.webp?v=4';
 const file=n=>n.includes('cast')?art(n):'art/'+n+'.webp';
 const css=c=>'--sheet:url('+file(c.sheet)+');--rest:url('+file('rest'+c.sheet)+');--row:'+c.row;
 const sprite=(c,cls='')=>'<i aria-hidden="true" class="sprite'+(cls?' '+cls:'')+'" style="'+css(c)+'"></i>';
 // A still picture for buttons and lists.
 const face=c=>c.drawn?'<img class="ctFace" src="'+art('face-'+c.id)+'" alt="">':c===DREAM?'<img class="ctFace" src="art/hero.webp" alt="">':sprite(c,'ctFace');
 const button=c=>c===DREAM?'art/ui-drum.svg':'art/act-'+c.icon+'.svg';
 const to=n=>{const k=(n.charCodeAt(n.length-1)-44032)%28;return n+(k&&k!==8?'으로':'로')};
 const with_=n=>n+((n.charCodeAt(n.length-1)-44032)%28?'이랑':'랑');

 // ------------------------------------------------------------ the sheet
 function sheet(S,{img,ui,focus=null,won=false,can=()=>true}={}){
   const b=box(S),c=get(focus)||get(b.now),rich=canDraw(S),cost=price(S);
   const known=c=>c===DREAM||(c.drawn?b.own.includes(c.id):home(S,c.i));
   const stage=c=>c.drawn?'<i class="ctMove" style="background-image:url('+art('cast-'+c.id)+')"></i>':c===DREAM?'<i class="ctMove ctDrum"></i>':sprite(c,'ctMove');
   const yes=playable(S,c.id,b),now=b.now===c.id,there=c.drawn?lives(S,c.id):-1;
   const n=c.i>=0?Math.min(LIKE,hearts(S,c.i)):0;
   const buttons=now?'<span class="ctNow">함께 걷는 중이에요</span>':
     yes?'<button class="big green" data-act="castGo" data-key="'+c.id+'">'+to(c.name)+' 걷기</button>':
     known(c)?'<span class="ctNow">'+img0('ui-heart-full.svg')+n+' / '+LIKE+'</span><button class="big berry" data-act="friends" data-i="'+c.i+'">친해지기</button>':
     '<span class="ctNow">'+(c.drawn?'뽑기에서 만나요':'아직 이사 오지 않았어요')+'</span>';
   const move=c.drawn&&yes&&can('folk')?'<button class="mini" data-act="castSwap" data-key="'+c.id+'">'+(there>=0?FOLKS[there].name+'네 집에 살아요':'이웃과 자리 바꾸기')+'</button>':'';
   const card='<div class="ctCard'+(won?' won':'')+(known(c)?'':' far')+'" style="--hue:'+c.hue+'">'+(won?'<i class="ctRays"></i><i class="ctBall"><i></i><i></i></i>':'')+
     '<div class="ctStage">'+stage(c)+'</div><div class="ctText"><small>'+(known(c)?c.kind:'누구일까요?')+'</small><h2 id="sheetTitle">'+(known(c)?c.name:'?')+'</h2>'+
     (known(c)?'<p>'+img0(button(c).slice(4))+c.does+'</p>':'')+'<div class="ctGo">'+buttons+'</div>'+move+'</div></div>';
   const cell=c=>{
     const k=known(c),on=c.id===b.now,ok=playable(S,c.id,b),h=c.i>=0?hearts(S,c.i):0;
     return '<button class="ctCell'+(k?'':' far')+(c.id===(get(focus)||get(b.now)).id?' on':'')+'" data-act="cast" data-key="'+c.id+'" style="--hue:'+c.hue+'" aria-label="'+(k?c.name:'아직 만나지 못한 친구')+(on?' · 함께 걷는 중':'')+'">'+
       '<span>'+face(c)+(on?'<em class="ctFlag">'+img0('ui-star.svg')+'</em>':k&&!ok?'<em>'+img0('ui-heart-full.svg')+Math.min(h,LIKE)+'/'+LIKE+'</em>':'')+'</span><b>'+(k?c.name:'?')+'</b></button>';
   };
   const machine=left(S).length?'<button class="ctDraw'+(rich?' ready':'')+'" data-act="castDraw"'+(rich?'':' disabled')+'>'+img0('capsule.svg')+'<span><b>친구 뽑기</b><small>'+b.own.length+' / '+POOL.length+HavenLuck.odds(chance(S))+'</small></span><strong>'+
       (b.tickets?ui('ticket')+b.tickets:img('coin')+cost.toLocaleString('en-US'))+'</strong></button>':
     '<div class="ctDraw all">'+img0('capsule.svg')+'<span><b>모두 모였어요!</b><small>'+POOL.length+' / '+POOL.length+'</small></span></div>';
   return '<section class="cast">'+card+'<div class="ctGrid">'+cell(DREAM)+machine+FOLKS.map(cell).join('')+POOL.map(cell).join('')+'</div></section>';
 }
 // An empty capsule. A friend who comes out has the card above.
 function missed(S,got,{img,ui,gem}){
   const b=box(S),rich=canDraw(S);
   return HavenLuck.sheet({toy:got.miss,gem:gem(got.miss.res),next:chance(S),
     again:'<button class="big amber" data-act="castDraw"'+(rich?'':' disabled')+'>'+(b.tickets?ui('ticket')+'한 번 더':img('coin')+price(S).toLocaleString('en-US'))+'</button>',back:'<button class="mini" data-act="cast">친구들</button>'})
 }
 const img0=f=>'<img src="art/'+f.replace(/^art\//,'')+'" alt="">';
 // Whose place should the drawn friend take?
 function places(S,id){
   const c=get(id),b=box(S),there=lives(S,id);
   return '<section class="cast"><h2 id="sheetTitle">'+with_(c.name)+' 자리를 바꿀 이웃</h2><p class="sub">'+img0('ui-heart-full.svg')+LIKE+'개를 모은 이웃이 자리를 내어 줘요</p><div class="ctGrid">'+
     FOLKS.map(f=>{
       const ok=fond(S,f.i),in_=get(b.swap[f.i]),h=home(S,f.i);
       return '<button class="ctCell'+(h?'':' far')+(there===f.i?' on':'')+'" data-act="castSettle" data-key="'+id+'" data-i="'+f.i+'" style="--hue:'+(in_||f).hue+'"'+(ok?'':' disabled')+'><span>'+face(in_||f)+
         (h&&!ok?'<em>'+img0('ui-heart-full.svg')+Math.min(hearts(S,f.i),LIKE)+'/'+LIKE+'</em>':'')+'</span><b>'+(h?f.name+'네':'?')+'</b></button>';
     }).join('')+'</div>'+
     '<nav class="ctFoot">'+(there>=0?'<button class="big blue" data-act="castSettle" data-key="'+id+'">'+FOLKS[there].name+' 다시 부르기</button>':'')+'<button class="big green" data-act="cast" data-key="'+id+'">돌아가기</button></nav></section>';
 }

 // ------------------------------------------------------------ on the map
 // How the walker is drawn (haven-hero.js). `box` is the cell's size in the
 // hero's own box, `foot` where the feet stand in the cell.
 const EIGHT={cols:8,rows:7,row:{s:0,se:1,e:2,ne:3,n:4,rest:5,act:6}};
 function skin(c){
   if(c===DREAM)return {id:c.id,sheet:'art/trot.webp?v=2',cols:10,rows:7,box:1,foot:.928,row:{s:0,se:1,e:2,ne:3,n:4,rest:5,hello:6}};
   if(c.drawn)return {id:c.id,...EIGHT,sheet:art('cast-'+c.id),box:1.04,foot:.899,act:ACTS[c.icon]};
   // The neighbours were painted walking to the right only.
   const r=c.row;
   return {id:c.id,cols:8,rows:4,sheet:'art/'+c.sheet+'.webp',still:'art/rest'+c.sheet+'.webp',box:.98,foot:.909,row:{s:r,se:r,e:r,ne:r,n:r,rest:r},act:ACTS[c.icon]};
 }
 // ms, sound [name, depth, after ms], order of the drawn frames, keyframes
 // for the whole figure (`quiet`: no words over a high jump), and what flies about: [shape, count, at (0–1), way].
 const up=(...a)=>a.map(([offset,translate,scale='1 1',rotate='0deg'])=>({offset,translate,scale,rotate}));
 const ACTS={
   hop:{ms:1150,quiet:true,sound:[['boing'],['boing',null,480]],keys:up([0,'0 0','1.12 .84'],[.08,'0 0','1.12 .84'],[.24,'0 -52%','.94 1.08'],[.42,'0 0','1.14 .82'],[.5,'0 0','1.12 .84'],[.7,'0 -78%','.92 1.1'],[.92,'0 0','1.14 .82'],[1,'0 0']),fx:[['petal',5,.42,'low'],['star',7,.7,'out']]},
   hug:{ms:1400,sound:[['buddy']],keys:up([0,'0 0'],[.2,'0 -6%','1.16 1.1','-7deg'],[.4,'0 0','1.08 1.12','7deg'],[.6,'0 -6%','1.16 1.1','-7deg'],[.8,'0 0','1.08 1.12','7deg'],[1,'0 0']),fx:[['heart',5,.12,'up'],['heart',6,.5,'out']]},
   flap:{ms:1500,quiet:true,sound:[['glide'],['chirp',null,240]],keys:up([0,'0 0','1.1 .86'],[.15,'-3% -30%','1 1','-12deg'],[.3,'3% -44%','1 1','12deg'],[.45,'-3% -50%','1 1','-12deg'],[.6,'3% -46%','1 1','12deg'],[.75,'-2% -28%','1 1','-8deg'],[.92,'0 0','1.1 .86'],[1,'0 0']),fx:[['feather',7,.2,'fall'],['petal',6,.5,'fall']]},
   mail:{ms:1200,sound:[['meow'],['mail',null,360]],keys:up([0,'0 0','1.1 .88'],[.2,'0 -18%','.96 1.06','-14deg'],[.42,'0 0','1.06 .94','16deg'],[.7,'0 -8%','1 1','-4deg'],[1,'0 0']),fx:[['letter',3,.3,'throw'],['heart',5,.55,'out']]},
   roll:{ms:1500,sound:[['roll']],origin:'50% 56%',keys:up([0,'0 0','1 1','0deg'],[.12,'0 4%','1.1 .9','-14deg'],[.8,'0 -4%','1 1','720deg'],[.9,'0 -10%','1 1','720deg'],[1,'0 0','1 1','720deg']),fx:[['puff',5,.15,'low'],['leaf',6,.45,'out']]},
   tail:{ms:1400,sound:[['woof'],['swish',null,520]],keys:[0,.125,.25,.375,.5,.625,.75,.875,1].map((offset,k)=>({offset,scale:k%2?'-1 1':'1 1',translate:k===0||k===8?'0 0':'0 -'+(6+k%3*3)+'%',easing:'steps(1)'})),fx:[['star',6,.2,'ring'],['note',5,.55,'up']]},
   flip:{ms:1250,quiet:true,sound:[['jump'],['star',null,360]],origin:'50% 52%',keys:up([0,'0 0','1.12 .84','0deg'],[.12,'0 0','1.12 .84','0deg'],[.45,'0 -72%','1 1','-190deg'],[.8,'0 0','1 1','-360deg'],[.88,'0 0','1.14 .84','-360deg'],[1,'0 0','1 1','-360deg']),fx:[['star',10,.4,'out'],['spark',6,.75,'ring']]},
   nap:{ms:3000,sound:[['settle'],['snore',null,700],['snore',null,1700]],origin:'50% 88%',still:true,keys:up([0,'0 0'],[.12,'-32% 3%','1 1','74deg'],[.3,'-32% 3%','1.05 .97','74deg'],[.48,'-32% 3%','.98 1.03','74deg'],[.66,'-32% 3%','1.05 .97','74deg'],[.84,'-32% 3%','.98 1.03','74deg'],[.92,'0 -12%','1 1','0deg'],[1,'0 0']),fx:[['zzz',1,.14,'up'],['zzz',1,.34,'up'],['zzz',1,.54,'up'],['spark',6,.92,'out']]},
   spin:{ms:1500,seq:[0,1,2,3,4,5,6,1,2,3,4,5,6,7],sound:[['star'],['twinkle',null,300]],fx:[['petalY',4,.1,'ring'],['petalG',4,.25,'ring'],['petalB',4,.4,'ring'],['petalR',4,.55,'ring'],['star',10,.75,'out']]},
   roar:{ms:1400,seq:[0,1,2,3,4,5,2,3,4,5,6,7],sound:[['roar',null,180]],ring:3,fx:[['star',8,.24,'out'],['leaf',6,.3,'low'],['star',8,.55,'out']]},
   slide:{ms:1700,seq:[0,1,2,3,4,5,6,3,4,5,6,3,4,5,6,7],sound:[['squeak'],['glide',null,240]],fx:[['snow',7,.2,'low'],['snow',7,.5,'low'],['spark',5,.8,'out']]},
   spray:{ms:1800,quiet:true,seq:[0,1,2,3,4,5,6,2,3,4,5,6,7],sound:[['trumpet',null,160],['splash',null,420]],arc:true,fx:[['drop',9,.22,'fountain'],['drop',9,.4,'fountain'],['drop',9,.58,'fountain']]},
   leap:{ms:1300,quiet:true,sound:[['croak'],['jump',null,300],['splash',null,960]],keys:up([0,'0 0'],[.24,'0 0'],[.5,'0 -92%'],[.75,'0 0'],[1,'0 0']),fx:[['leaf',5,.12,'low'],['drop',9,.75,'low']]},
   puff:{ms:2200,quiet:true,seq:[0,1,2,3,4,5,3,4,5,3,4,5,6,7],sound:[['oink'],['whistle',null,300],['pop',null,1900]],keys:up([0,'0 0'],[.3,'0 -20%','1 1','-4deg'],[.5,'0 -46%','1 1','5deg'],[.7,'0 -38%','1 1','-4deg'],[.9,'0 0'],[1,'0 0']),fx:[['bubble',5,.3,'up'],['bubble',5,.55,'up'],['heart',5,.75,'out']]},
   shell:{ms:1700,seq:[0,1,2,3,4,5,6,1,2,3,4,5,6,1,2,3,4,5,6,7],sound:[['boing'],['roll',null,220]],fx:[['leaf',6,.2,'ring'],['puff',5,.4,'low'],['star',6,.8,'out']]},
   bow:{ms:1700,quiet:true,seq:[0,1,2,3,4,5,6,3,4,5,6,7],sound:[['neigh'],['twinkle',null,300]],arc:true,fx:[['star',8,.3,'out'],['heart',6,.55,'up'],['spark',8,.7,'ring']]},
   dive:{ms:2600,quiet:true,seq:[0,1,1,2,2,3,4,3,4,3,4,2,5,6,5,6,7],sound:[['jump'],['splash',null,440],['glide',null,900],['glide',null,1300],['whistle',null,1880]],keys:up([0,'0 0','1.05 .94'],[.06,'0 0'],[.09,'0 -30%'],[.145,'0 0'],[.30,'0 0'],[.38,'2% 1%'],[.50,'-2% 0'],[.62,'0 0'],[.71,'0 0','.98 1.03'],[.80,'0 0'],[.94,'0 0'],[1,'0 0']),fx:[['sea',10,.18,'fountain'],['foam',5,.34,'up'],['foam',5,.5,'up'],['sea',8,.70,'fountain'],['star',7,.76,'out']]},
   trot:{ms:1900,seq:[0,1,2,3,4,5,6,1,2,3,4,5,6,7],sound:[['neigh'],...[320,460,600,740,1000,1140,1280,1420].map((at,k)=>['knock',null,at])],fx:[['puff',4,.2,'low'],['note',4,.35,'up'],['puff',4,.55,'low'],['note',4,.7,'up'],['star',7,.85,'out']]},
   fly:{ms:2600,quiet:true,seq:[0,1,2,1,2,1,2,3,4,3,4,5,6,5,6,1,2,7],sound:[['jump'],['swish',null,260],['swish',null,620],['glide',null,900],['twinkle',null,1250],['settle',null,2420]],keys:up([0,'0 0','1.04 .95'],[.07,'0 0','1.05 .92'],[.22,'-4% -40%','.98 1.03','-4deg'],[.38,'5% -66%','1 1','5deg'],[.54,'-5% -74%','1 1','-5deg'],[.70,'4% -58%','1 1','4deg'],[.90,'0 0'],[.94,'0 0','1.06 .93'],[1,'0 0']),fx:[['plume',6,.12,'fall'],['plume',6,.38,'fall'],['star',8,.5,'ring'],['plume',5,.62,'fall'],['star',8,.9,'out']]}
 };
 const STAR='M12 1.800l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.500l-6.300 3.600 1.500-7.100L1.800 9.200 9 8.400z';
 const PETAL='M12 22C4 16 4 7 12 2c8 5 8 14 0 20z',HEART='M12 21C5 16 2 12.500 2 8.500 2 5 4.500 3 7.200 3 9.200 3 11 4.200 12 6c1-1.800 2.800-3 4.800-3C19.500 3 22 5 22 8.500 22 12.500 19 16 12 21z';
 const SHAPE={
   star:[STAR,['#ffd23f','#ffb020','#fff1a0']],spark:[STAR,['#fff6c8','#ffe27a','#ffffff']],heart:[HEART,['#ff4f86','#ff86ab','#ff6b5c']],
   petal:[PETAL,['#ff9ec2','#ffd0df','#ffc24d']],petalY:[PETAL,['#ffd02e']],petalG:[PETAL,['#57c04a']],petalB:[PETAL,['#3b8cf0']],petalR:[PETAL,['#f2503f']],
   sea:['M12 2c5 7 8 10.500 8 14a8 8 0 0 1-16 0c0-3.500 3-7 8-14z',['#4fb7ff','#8fd8ff','#c9f1ff']],foam:['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',['#d6f5ff','#8fd8ff']],
   plume:[PETAL,['#ffffff','#eaf3ff','#fff1c4']],feather:[PETAL,['#ffe27a','#fff3b8']],leaf:[PETAL,['#7cc94c','#a6dc6a']],drop:['M12 2c5 7 8 10.500 8 14a8 8 0 0 1-16 0c0-3.500 3-7 8-14z',['#ff7d8f','#ffc24d','#7ed56a','#4fb7ff','#b58cff']],
   puff:['M7 19a5 5 0 1 1 1-9.900A5 5 0 0 1 17.500 9 5 5 0 0 1 17 19z',['#fff8e6','#ffeccb']],snow:['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',['#ffffff','#dff3ff','#bfe6ff']],bubble:['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',['#ffc2d5','#ffe0ea','#ffa9c6']],
   note:['M9 3l10-2v13.500a3.500 3 0 1 1-2.500-2.900V6L11.500 7v9.500A3.500 3 0 1 1 9 13.600z',['#ff8a1f','#3cb4ff','#9a6bff']],zzz:['M3 2h18v5L11 17h10v5H3v-5L13 7H3z',['#5f86ea']]
 };
 // One handful of little shapes around the walker.
 function toss(host,[shape,n,,way],calm){
   if(calm||!host.animate)return;
   for(let k=0;k<n;k++){
     const el=document.createElement('i');el.className='castFx';el.setAttribute('aria-hidden','true');
     const a=(k+Math.random()*.5)/n*Math.PI*2,R=70+Math.random()*50,z=.7+Math.random()*.6;
     if(shape==='letter')el.innerHTML='<img src="art/act-mail.svg" alt="">';
     else{const [d,colours]=SHAPE[shape];el.innerHTML='<svg viewBox="-2 -2 28 28"><path d="'+d+'" fill="'+colours[k%colours.length]+'" stroke="#fff" stroke-width="'+(shape==='puff'||shape==='snow'?0:2.4)+'" stroke-linejoin="round" paint-order="stroke"/></svg>'}
     host.append(el);
     const T=(x,y,s,r=0)=>'translate(-50%,-50%) translate('+x.toFixed(0)+'%,'+y.toFixed(0)+'%) scale('+s+') rotate('+r+'deg)';
     let f,ms=900+Math.random()*300;const side=k%2?1:-1;
     if(way==='ring'){f=[0,1,2,3,4,5].map(j=>({transform:T(Math.cos(a+j*.9)*R*2.4*(.5+j*.1),Math.sin(a+j*.9)*R*1.1*(.5+j*.1)-j*14,j===5?.2:z,j*60),opacity:j===0||j===5?0:1}));ms=1100}
     else if(way==='up'){const x=(Math.random()-.5)*320;f=[{transform:T(x*.4,-40,.2),opacity:0},{transform:T(x*.8,-190,z*1.3),opacity:1,offset:.3},{transform:T(x+side*50,-430,z*.8,side*24),opacity:0}];ms=1500}
     else if(way==='low'){const x=side*(120+Math.random()*260);f=[{transform:T(x*.2,170,.3),opacity:0},{transform:T(x*.7,90-Math.random()*90,z*1.1,side*60),opacity:1,offset:.4},{transform:T(x,190,z*.6,side*140),opacity:0}];ms=800}
     else if(way==='fall'){const x=(Math.random()-.5)*520;f=[{transform:T(x*.6,-260,.4),opacity:0},{transform:T(x,-120,z,side*50),opacity:1,offset:.25},{transform:T(x+side*70,190,z*.8,side*220),opacity:0}];ms=1500}
     else if(way==='throw'){const x=(k-1)*330||40;f=[{transform:T(40,-20,.3),opacity:0},{transform:T(x*.6,-330,1.6,side*14),opacity:1,offset:.45},{transform:T(x*1.15,90,1.5,side*-10),opacity:1,offset:.9},{transform:T(x*1.15,100,1.2),opacity:0}];ms=1100}
     else if(way==='fountain'){const x=(k-(n-1)/2)*105+Math.random()*40;f=[{transform:T(60,-190,.3),opacity:0},{transform:T(60+x*.5,-470-Math.random()*70,z*1.1),opacity:1,offset:.38},{transform:T(60+x*1.25,170,z*.7),opacity:0}];ms=1050}
     else f=[{transform:T(0,-40,.2),opacity:0},{transform:T(Math.cos(a)*R*2.6,Math.sin(a)*R*2-60,z*1.3,60),opacity:1,offset:.4},{transform:T(Math.cos(a)*R*3.6,Math.sin(a)*R*2.7-40,.2,160),opacity:0}];
     el.animate(f,{duration:ms,easing:'cubic-bezier(.25,.7,.4,1)',fill:'both'}).onfinish=()=>el.remove();
   }
 }
 return Object.freeze({BASE,chance,missed,LIST,POOL,FOLKS,DREAM,LIKE,PRICE,SURE,ACTS,get,box,init,who,playable,choose,left,price,waiting,canDraw,draw,ticket,lives,settle,look,roamers,css,sprite,face,button,sheet,places,skin,toss});
})();
