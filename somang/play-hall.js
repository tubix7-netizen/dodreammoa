// The way into the playground: the plaza with its five games, the maps of
// their five lands (nine stages and a boss each) and of the endless road
// behind them, the card of a stage with its three tasks, the workshop where
// treasures are forged and skills raised, the capsule machine, and the book
// of stickers.
// It draws on the playground's own canvas and keeps its buttons in #playHall.
globalThis.PlayHall=(()=>{
 'use strict';
 // Every land: sky, two grounds, the road, what stands beside it, what falls.
 const L=(sky,ground,road,props,fall,far='')=>({sky,ground,road,props,fall,far});
 const LOOK={
   snow:[L(['#8fd0ff','#e4f5ff'],['#ffffff','#d5e9fb'],['#ffe9b8','#f3b95c'],['fir0','fir1','fir0','stump','rock'],'snow'),
     L(['#a9d7ff','#ffe6f2'],['#f4fbff','#bfe2fa'],['#d8f3ff','#74bdec'],['birch','birch','fir1','sled','fish'],'snow'),
     L(['#2b3b86','#8f8fe0'],['#c9d4ff','#8f9fe4'],['#fff0b0','#e2a23c'],['starfir','starfir','lamp','fir1','lamp'],'spark'),
     L(['#7a63c9','#e0c8ff'],['#efe6ff','#bfaef0'],['#ffe1f5','#d57cc4'],['crystal','crystal','rock','starfir','rock'],'spark'),
     L(['#3a4aa8','#a9c4ff'],['#eaf3ff','#a9c1f2'],['#ffd6e6','#dd6f9e'],['pillar','candyfir','pillar','crystal','lamp'],'snow')],
   road:[L(['#7cc8ff','#e3f7ff'],['#a8e6ff','#5fbdec'],['#fff2d2','#dba85e'],['g-box-fire','lamp','g-pal0','g-box-snow','g-pal3'],'bubble'),
     L(['#8ed6ff','#fff6d8'],['#b6e88a','#7cc95c'],['#fff2d2','#dba85e'],['flower0','flower1','g-pal1','flower2','birch'],'petal'),
     L(['#ff9a6a','#ffe0a0'],['#ffcf8a','#eea35a'],['#fff0d0','#c9813c'],['g-box-ball','tent','g-pal6','g-box-gold','cactus'],'petal'),
     L(['#28306e','#7a78c8'],['#8f9ae0','#6470bc'],['#ffeeb8','#d99a34'],['starfir','lamp','g-pal5','lamp','g-box-star'],'spark'),
     L(['#6a2350','#ff9a5a'],['#b5608a','#7a3a6a'],['#ffd98a','#e0662e'],['crystal','g-box-bolt','g-pal7','g-bomb','rock'],'ember')],
   tower:[L(['#8ed6ff','#ffeef6'],['#bdea94','#84cf66'],['#fff2d2','#dba85e'],['flower0','birch','flower1','slime','flower2'],'petal'),
     L(['#4fb6e8','#c9f4ff'],['#fbe7b8','#efcb86'],['#ffffff','#7ac6e0'],['crab','jelly','fish','rock','crab'],'bubble'),
     L(['#ffb56a','#fff0c0'],['#ffdc9a','#f2b566'],['#fff4da','#cf8a42'],['cactus','tent','cactus','rock','potion1'],'sand'),
     L(['#8fa8ff','#fff0fb'],['#ffffff','#d6dcff'],['#ffe9a6','#e8b13c'],['cloud','ghost','star','cloud','potion2'],'spark'),
     L(['#33265e','#a06ac0'],['#8a74c4','#5e4a98'],['#ffd6a0','#d2562e'],['drake','crystal','lamp','chest','crystal'],'ember')],
   fair:[L(['#ffc98a','#fff3dc'],['#ffe6bd','#f7c987'],['#ffffff','#e08a4a'],['k-salad','k-bur0','k-bur2','flower1','mushroom'],'petal','pl-shop0'),
     L(['#b9a6ff','#f6f0ff'],['#e9e0ff','#c5b4fa'],['#ffffff','#8f7bf4'],['k-fish','k-soupt','k-soupf','rock','i-carrotq'],'bubble','pl-shop1'),
     L(['#a6e6b4','#f4fff0'],['#d3f3c4','#a3dc94'],['#ffffff','#54b86a'],['k-pizza0','k-pizza1','k-soupm','i-cheese','i-tomato'],'sand','pl-shop2'),
     L(['#9cc8ff','#f0f8ff'],['#d7e9ff','#a5caf7'],['#ffffff','#4f86e0'],['k-sweet','k-cake0','k-cake1','i-egg','i-berryq'],'spark','pl-shop3'),
     L(['#ffd873','#fffbe8'],['#fff0bd','#f8d376'],['#ffffff','#f0a02e'],['k-bur2','k-pizza2','k-cake2','crystal','lamp'],'ember','pl-shop4')],
   sky:[L(['#6cc0ff','#e8f8ff'],['#ffffff','#d2ecff'],['#ffffff','#7cc4f6'],['cloud','birch','flower0','cloud','flower1'],'petal'),
     L(['#3aa4dc','#c4f6ff'],['#e8fbff','#9fe2ee'],['#ffffff','#46b4d4'],['cloud','jelly','cloud','fish','rock'],'bubble'),
     L(['#8a5ad0','#ffc09a'],['#ffe2cc','#f2b08e'],['#fff4da','#d87a4a'],['cloud','cactus','rock','cloud','cactus'],'sand'),
     L(['#1c2468','#7a80e0'],['#b8beff','#7c84de'],['#fff0b0','#e2a23c'],['cloud','starfir','star','crystal','cloud'],'spark'),
     L(['#3a1020','#d2543e'],['#c07a78','#7a3a4a'],['#ffd6a0','#e0562e'],['drake','crystal','rock','lamp','crystal'],'ember')],
   stairs:[L(['#5ab0f4','#e6f7ff'],['#c4ec86','#86c45c'],['#fff2d2','#dba85e'],['flower0','birch','flower1','slime','flower2'],'petal'),
     L(['#2aa4dc','#ccfaf4'],['#fff4dc','#e6cf9e'],['#ffffff','#5abce0'],['crab','rock','fish','lamp','crab'],'bubble'),
     L(['#7a6ad0','#ffc49a'],['#ffdca2','#dba062'],['#fff4da','#d8603c'],['cactus','tent','cactus','rock','lamp'],'sand'),
     L(['#2c2c86','#c89ae0'],['#f0e8ff','#b0a4e8'],['#fff0b0','#e2a23c'],['starfir','crystal','star','cloud','pillar'],'spark'),
     L(['#241448','#e05a4a'],['#8a7cb4','#4e4270'],['#ffd6a0','#d2304e'],['drake','crystal','lamp','rock','crystal'],'ember')],
   jump:[L(['#4aa6f0','#dcf6dc'],['#b8e07a','#6fae48'],['#fff2d2','#b07a48'],['birch','flower0','slime','flower1','birch'],'petal'),
     L(['#1a90dc','#c8f8f8'],['#ffe8c4','#e0b078'],['#ffffff','#f05058'],['crab','rock','lamp','fish','crab'],'bubble'),
     L(['#5a78d8','#ffdca8'],['#ffdca2','#d49a58'],['#fff4da','#1f8f9c'],['cactus','tent','lamp','cactus','rock'],'sand'),
     L(['#26247c','#c0a0ec'],['#f4eeff','#b4a4ec'],['#fff0b0','#e2a23c'],['star','crystal','starfir','cloud','pillar'],'spark'),
     L(['#2a1448','#e8584a'],['#7a6ea0','#3c3456'],['#ffd6a0','#d2304e'],['lamp','crystal','drake','rock','crystal'],'ember')],
   nest:[L(['#5ab4f4','#eafaff'],['#c4ec86','#7fc452'],['#fff2d2','#dba85e'],['flower0','birch','flower1','slime','flower2'],'petal'),
     L(['#2aa8dc','#ccfaf4'],['#ffe8c4','#e0b078'],['#ffffff','#5abce0'],['crab','rock','fish','lamp','crab'],'bubble'),
     L(['#7a78d8','#ffd0a0'],['#ffdca2','#dba062'],['#fff4da','#d8603c'],['cactus','tent','cactus','rock','lamp'],'sand'),
     L(['#2f2f90','#d0a8e8'],['#f0e8ff','#b0a4e8'],['#fff0b0','#e2a23c'],['starfir','crystal','star','cloud','pillar'],'spark'),
     L(['#2a1650','#ee7050'],['#8a7cb4','#4e4270'],['#ffd6a0','#d2304e'],['drake','crystal','lamp','rock','crystal'],'ember')],
   train:[L(['#62bdf4','#e4f8ff'],['#b8ea78','#74c04e'],['#ffe9b8','#e8705a'],['birch','flower0','tent','flower1','flower2'],'petal'),
     L(['#28acdc','#c8faf6'],['#fff0cc','#ecc890'],['#ffffff','#ff7a8a'],['crab','rock','lamp','fish','crab'],'bubble'),
     L(['#6a80dc','#ffd4a4'],['#ffd894','#e09a58'],['#fff4da','#d8603c'],['cactus','tent','cactus','rock','lamp'],'sand'),
     L(['#2c3094','#cdb0ee'],['#ece4ff','#ab9cea'],['#fff0b0','#e2a23c'],['starfir','crystal','star','cloud','pillar'],'spark'),
     L(['#221a56','#d8709a'],['#8f88c0','#544a80'],['#ffd6a0','#d2304e'],['drake','crystal','lamp','rock','crystal'],'ember')],
   hymn:[L(['#7fd0ff','#fff3d6'],['#cdf0a2','#92d870'],['#fff6e0','#f0b35e'],['flower0','drum','flower1','birch','flower2'],'petal'),
     L(['#ffb46b','#fff0c2'],['#ffe3a0','#f5bd68'],['#fffaf0','#ef8a4a'],['lamp','drum','tent','flower1','g-box-drum'],'petal'),
     L(['#e5405e','#ffc27a'],['#ff9f7e','#d9594e'],['#fff0d0','#ffb52e'],['g-box-fire','lamp','drum','tent','g-box-drum'],'ember'),
     L(['#2a1a52','#d2543e'],['#8c3f52','#5a2444'],['#ffd98a','#f0702e'],['g-box-fire','crystal','drum','lamp','g-box-drum'],'ember'),
     L(['#15123c','#6a4fc0'],['#5b55b0','#332c78'],['#e4f4ff','#7aa8f0'],['crystal','g-box-bolt','drum','starfir','crystal'],'spark')]
 };
 // The endless road, high above every land.
 const STARS=L(['#171452','#8a5fd8'],['#a99bf2','#6d62cc'],['#fff3c4','#ffb93c'],['cloud','starfir','star','cloud','crystal','lamp'],'spark');
 const BIG=/^(fir|birch|starfir|crystal|pillar|candyfir|tent)/,SMALL=/^(fish|star|potion|fruit|mushroom|stump|gift|flower|g-box|bread|cup|parcel|toy)/;
 const TAU=Math.PI*2;

 function create({S,P,el,ui,img,sound,start,leave,save,celebrate,games,open,openChest,calm,goals,warm,taste,title}){
   const pen=P.pen,{chip}=pen,$=q=>el.querySelector(q),Gear=HavenGear,IC=Gear.ICON;
   let mode='',kind='snow',page=0,t=0,back=null,backKey='',walk=1,aim=1,bits=[],pick=0,panel='',tab='snow',side='gear',mark=0,busy=0,W=1,H=1,cheer=0;
   const disc=globalThis.PlayHymn&&globalThis.PlayDisc?PlayDisc.create({S,P,el,sound,save,calm,head:()=>bar()}):null,songs=()=>kind==='hymn'&&mode==='map'&&disc;
   const box=()=>P.box(S),wide=()=>W>H*1.05,grows=k=>Gear.GAMES.includes(k),deep=()=>page>=P.LANDS;
   // The first stage of the page, less one; the endless road shows its newest ten.
   const low=()=>deep()?P.LAST+Math.floor(Gear.far(S,kind)/P.LAND)*P.LAND:page*P.LAND;
   const chiefOf=()=>P.GAMES[kind].boss[deep()?((low()-P.LAST)/P.LAND)%P.LANDS:page];
   const shut=()=>deep()?!Gear.farOpen(S,kind):page>openTo();
   const num=n=>n>=1e6?(n/1e4).toFixed(0)+'만':n.toLocaleString('ko'),flame=k=>'<span class="phPill power">'+IC.power()+'<b>'+Gear.power(S,k)+'</b></span>';

   // ------------------------------------------------------------- the frame
   const bar=()=>{const b=box(),n=mode==='map'?b.stars[kind].reduce((a,c)=>a+c,0):P.total(S);return '<div class="phTop"><button class="iconBtn" data-play="back" aria-label="뒤로">↩</button><h2 id="playTitle">'+(mode==='map'?P.GAMES[kind].name:'놀이터')+'</h2>'+(mode==='map'&&globalThis.FirstSteps?.GAMES[kind]?'<button class="phHow" data-play="how" aria-label="놀이 방법">?</button>':'')+'<span class="phPill">'+chip('star',1.5)+'<b>'+n+'</b></span>'+(mode!=='map'?'<span class="phPill candy">'+chip('candy',1.7)+'<b>'+b.candy+'</b></span>':grows(kind)?flame(kind):'<span class="phPill">'+chip('crown',1.6)+'<b>'+num(P.scores(S))+'</b></span>')+'</div>'};
   const can=k=>P.SKILLS[k].some((_,i)=>P.price(S,k,i)&&box().candy>=P.price(S,k,i));
   const pics={chip,ui,img},way=()=>'<button class="phWay" data-play="way" aria-label="선물길과 부탁">'+PlayTrail.road(S,pics)+(PlayTrail.gold(S)?'<b>황금 판!</b>':'')+'</button>';
   const feet=()=>{
     const wait=P.chests(S),part=wait?P.STEP:P.total(S)%P.STEP,ball=Gear.box(S).ball,k=mode==='map'?kind:'',list=k&&grows(k)?[k]:games().filter(grows),up=list.some(k=>can(k)||Gear.ready(S,k));
     return way()+'<div class="phFoot">'+(mode==='map'&&!grows(kind)?'':
       '<button class="phTool'+(up?' new':'')+'" data-play="grow">'+chip('sword',2.4)+'<b>키우기</b></button>'+
       '<button class="phTool'+(ball?' new':'')+'" data-play="draw">'+IC.ball()+'<b>뽑기</b>'+(ball?'<em>'+ball+'</em>':'')+'</button>')+
       '<button class="phTool'+(P.KINDS.some(k=>P.pageDone(S,k)&&!box().page.includes(k))?' new':'')+'" data-play="book">'+chip('rabbit-cheer',2.5,{frame:3})+'<b>스티커</b></button>'+
       '<button class="phTool chest'+(wait?' new':'')+'" data-play="chest"'+(wait?'':' disabled')+'>'+chip(wait?'chest1':'chest',2.3)+'<b>'+(wait?'열기!':part+'/'+P.STEP)+'</b><u style="width:'+100*part/P.STEP+'%"></u></button></div>'
   };
   const art=k=>({snow:chip('dream-chop',7.4,{run:.95,cls:'a'})+chip('fir0',5.6,{cls:'b'})+chip('camp1',3.4,{cls:'c'}),road:chip('g-king',8.4,{run:.7,cls:'a'})+chip('g-box-luck',3.3,{cls:'b'})+chip('g-foe1',3.6,{run:.5,cls:'c'}),
         tower:chip('dream-smash',7.8,{run:1,cls:'a'})+chip('drake',5.2,{run:.6,cls:'b'})+chip('chest1',3.2,{cls:'c'}),fair:chip('dream-cook',7,{run:.9,cls:'a'})+chip('k-bur2',4.4,{cls:'b'})+chip('k-pizza0',4.2,{cls:'c'}),sky:chip('dream-cheer',6.6,{run:.7,cls:'a'})+chip('drake',5.2,{run:.6,cls:'b'})+chip('cloud',4.2,{cls:'c'}),stairs:['sta00','sta01','sta00','sta01','sta00'].map((n,i)=>chip(n,3.5,{cls:'st s'+i})).join('')+chip('dream-ne',4.8,{run:.7,cls:'a on'}),jump:chip('led0b',8,{cls:'lg l0'})+chip('towbell',5.4,{cls:'lg l2'})+chip('led0b',8,{cls:'lg l1'})+chip('dream-cheer',5.8,{run:.7,cls:'a up'}),nest:chip('nestq',10.4,{cls:'a'})+chip('ball5',3.9,{cls:'hop h0'})+chip('ball4',3.2,{cls:'hop h1'}),train:chip('arkq',9.2,{cls:'ark'})+chip('traina',6.4,{cls:'loco'})+chip('pairq',5.0,{cls:'cars'}),hymn:'<i class="toy a beats"></i>'+chip('bear-cheer',4.8,{run:.9,cls:'b'})+chip('rabbit-cheer',4.6,{run:.9,cls:'c'})})[k]||'';
   // How far the list of games was pushed: it stands there again on the way back.
   let roll=[0,0];
   function plaza(note=''){
     mode='plaza';panel='';back=null;
     const b=box(),gate=P.gate(S);
     el.className='plaza';
     el.innerHTML=bar()+'<div class="phGames">'+games().map(k=>{
       const g=P.GAMES[k],got=b.stars[k].reduce((a,n)=>a+n,0),q=P.land(P.next(S,k));
       return '<button class="phGame '+k+'" data-play="map" data-key="'+k+'"><span class="art">'+art(k)+'</span><b>'+g.name+'</b><small>'+(k==='hymn'?chip('crown',1.3)+' '+num(P.scores(S)):Gear.far(S,k)?'별길 '+Gear.far(S,k)+'층':g.lands[q])+'</small><i class="phBar"><u style="width:'+Math.round(100*got/(g.last*3))+'%"></u></i>'+(!b.stars[k].some(Boolean)&&k!=='snow'&&k!=='road'?'<em>새 놀이</em>':b.got.includes(k)?'':'<em>오늘 ×'+(k==='fair'?'1.5':'2')+'</em>')+'</button>'
     }).join('')+(gate?'<div class="phGame lock '+gate.coming[0]+'"><span class="art">'+art(gate.coming[0])+'<i class="key">'+chip('lock',3.2)+'</i></span><b>다음 놀이 '+gate.coming.length+'개</b><small><strong>'+chip('star',1.35)+'별 '+gate.left+'개 더</strong><span>또는 편지 '+P.until(S)+'통</span></small><i class="phBar"><u style="width:'+Math.round(100*gate.have/gate.need)+'%"></u></i></div>':'')+'</div><i class="phMore" aria-hidden="true"></i>'+feet()+(note?'<div class="phNote" role="status">'+note+'</div>':'');
     const l=$('.phGames');l.scrollTop=roll[0];l.scrollLeft=roll[1];const more=()=>l.classList.toggle('more',l.scrollTop+l.clientHeight<l.scrollHeight-24);l.onscroll=()=>{roll=[l.scrollTop,l.scrollLeft];more()};more();
     l.onwheel=e=>{if(l.scrollWidth>l.clientWidth+1&&!e.deltaX)l.scrollLeft+=e.deltaY};
     warm(['pl-dream','pl-snow','pl-kit','pl-cook','pl-mobs','gate-big','gate-folk','gate-toys'])
   }
   function map(k,p=P.land(P.next(S,k)),from=0){
     if(from)p=from>P.LAST?P.LANDS:P.land(from);
     mode='map';kind=tab=k;panel='';pick=0;if(songs()){warm(['pl-kit','gate-toys']);disc.size(W,H);disc.open(from);return}page=p;aim=P.nextIn(S,k,page);walk=from||aim;if(from)cheer=.01;
     warm(['pl-dream','pl-snow','pl-kit','pl-mobs','pl-pals','pl-cook','pl-bossa','pl-bossb','gate-folk','gate-big','gate-toys',k==='tower'?'pl-isle':P.GAMES[k].run?'pl-toys':'pl-shop'+page%5].filter((n,i)=>i<8||k!=='snow'||n==='pl-bossa'));
     frame()
   }
   const openTo=()=>P.openTo(S,kind);
   function frame(){
     const g=P.GAMES[kind],end=P.LANDS-(grows(kind)?0:1),name=i=>i<P.LANDS?g.lands[i]:'끝없는 별길';
     el.className='map '+kind;
     el.innerHTML=bar()+'<div class="phLand'+(deep()?' deep':'')+'"><button class="phArrow" data-play="land" data-to="'+(page-1)+'" aria-label="앞 나라"'+(page?'':' disabled')+'>‹</button><b>'+name(page)+'</b><button class="phArrow" data-play="land" data-to="'+(page+1)+'" aria-label="다음 나라"'+(page<end?'':' disabled')+'>›</button>'+(grows(kind)&&!deep()&&Gear.farOpen(S,kind)?'<button class="phFar" data-play="land" data-to="'+P.LANDS+'" aria-label="끝없는 별길">'+chip('star',1.9)+'</button>':'')+'</div>'+
       '<div class="phSpots"></div>'+(shut()?'<div class="phLock">'+chip('lock',4.4)+'<b>'+g.lands[deep()?0:page-1]+' 대장을 이기면 열려요</b></div>':'')+feet();
     place()
   }
   // Where the ten stages lie: a road that winds up the picture, or across it.
   // It keeps to the room between the name of the land and the road of gifts.
   let room=[0,0],gap=84,own=null;
   // A game with a picture of its own (play-pick.js) lays its stages out itself.
   const pick4=()=>deep()?null:globalThis.PlayPick?.[kind];
   function measure(){
     const top=el.getBoundingClientRect().top,land=$('.phLand')?.getBoundingClientRect().bottom,way=$('.phWay')?.getBoundingClientRect().top,k=wide()?.8:1;gap=Math.max(84,Math.min(146,H*.155));
     room=[(land?land-top:H*.15)+(wide()?67:gap),(way?way-top:H*.8)-46*k];
     if(room[1]<room[0]+40)room=[H*.4,H*.7];
     const p=pick4();own=p?p.lay({W,H,wide:wide(),page,top:(land?land-top:H*.15)+(wide()?6:10),bot:(way?way-top:H*.8)-(wide()?10:14)}):null;
     back=null
   }
   function spots(){
     const out=[],[hi,lo]=room;
     for(let i=0;i<P.LAND;i++){
       const k=i/(P.LAND-1);
       if(wide())out.push([W*.07+k*W*.83,(hi+lo)/2+Math.sin(k*Math.PI*2.7+.5)*Math.min(H*.145,(lo-hi)/2)]);
       else out.push([W/2+Math.sin(k*Math.PI*3.05+.55)*Math.min(W*.31,210)*(i===9?.0:1),lo-k*(lo-hi)])
     }
     return out
   }
   function place(){
     const q=$('.phSpots');if(!q)return;measure();const at=spots();
     q.classList.toggle('own',!!own);
     q.innerHTML=(own?own.map(p=>[p.x,p.y,p.w,p.h]):at).map(([x,y,bw,bh],i)=>{const lv=low()+i+1,on=P.may(S,kind,lv);return '<button data-play="stage" data-lv="'+lv+'" style="left:'+x+'px;top:'+y+'px'+(bw?';width:'+bw+'px;height:'+bh+'px':'')+'" aria-label="'+(deep()?lv-P.LAST+'층':lv+'단계')+'"'+(on?'':' disabled')+(i===9?' class="boss"':'')+'></button>'}).join('')+(P.GAMES[kind].run&&own?.run?'<button class="phRun" data-play="run" style="left:'+own.run.x+'px;top:'+own.run.y+'px">'+chip(P.GAMES[kind].pic,2)+'<span><b>'+P.GAMES[kind].run+'</b>'+(box().run[kind]?'<small>최고 '+box().run[kind].toLocaleString('ko')+'</small>':'')+'</span></button>':'')
   }
   function stage(lv){
     pick=lv;panel='stage';const b=box(),mark=b.marks[kind][lv-1]||0,king=P.boss(lv),fresh=!P.did(S,kind,lv),st=Gear.plan(S,kind,lv),tw=st.twist&&Gear.TWIST[kind][st.twist],mine=grows(kind)?Gear.power(S,kind):0,top=kind==='hymn'?b.top[lv-1]:0;taste(kind,lv);
     card('<div class="phStage'+(king?' king':'')+'"><div class="phFace">'+(king?chip(chiefOf(),8.2,{run:1.1}):'<b>'+(st.far||lv)+'</b>')+'</div><h3>'+(title(kind,lv)||(king?'대장이 나타났어요!':st.far?'별길 '+st.far+'층':P.GAMES[kind].lands[page]))+'</h3>'+
       (tw?'<div class="phTwist">'+chip(tw[1],2.6)+'<span><b>'+tw[0]+'</b><small>'+tw[2]+'</small></span></div>':'')+
       (top?'<div class="phTop1">'+chip('crown',2)+'<b>'+top.toLocaleString('ko')+'</b></div>':'')+
       (st.rec?'<button class="phNeed '+(mine>=st.rec?'ok':mine>=st.rec*.7?'mid':'low')+'" data-play="grow">'+IC.power()+'<b>'+mine+'</b><i>권장 '+st.rec+'</i></button>':'')+'<ul>'+
       goals(kind,lv).map((g,i)=>'<li class="'+(mark>>i&1?'on':'')+'">'+chip(g.pic,2.2)+'<span>'+g.t+'</span>'+(st.far?'':chip('star',1.9,{cls:'st'}))+'</li>').join('')+'</ul>'+
       '<button class="big green" data-play="go" data-lv="'+lv+'">'+(fresh?'시작!':'다시 놀기')+'</button></div>')
   }
   function card(html){let q=$('.phCard');if(!q){q=document.createElement('div');q.className='phCard';el.append(q)}q.innerHTML='<div class="phBox" role="dialog" aria-modal="true"><button class="phX" data-play="shut" aria-label="닫기">×</button>'+html+'</div>';const tab=q.querySelector('.phTab.on');if(tab){const r=tab.parentNode;r.scrollLeft=tab.offsetLeft-r.offsetLeft-(r.clientWidth-tab.offsetWidth)/2}q.querySelector('.big,.phTab.on')?.focus({preventScroll:true})}
   const tabs=(act,all=false)=>'<div class="phTabs">'+games().filter(k=>all||grows(k)).map(k=>'<button class="phTab '+k+(k===tab?' on':'')+'" data-play="'+act+'" data-key="'+k+'" aria-label="'+P.GAMES[k].name+'">'+chip({snow:'camp1',road:'g-box-fire',tower:'sword',fair:'i-cookhat',sky:'drake',stairs:'boots',jump:'skygate',nest:'nestq',train:'traina',hymn:'drum'}[k],2.2)+'</button>').join('')+'</div>';
   // The workshop: treasures on one side, skills on the other.
   const swapSide=()=>'<div class="phSide">'+[['gear','보물'],['skill','재주']].map(([id,name])=>'<button class="'+(id===side?'on':'')+'" data-play="side" data-key="'+id+'">'+name+'</button>').join('')+'</div>';
   const coins=()=>{const b=box(),g=Gear.box(S);return '<div class="phCoins">'+flame(tab)+(side==='gear'?'<span class="phPill dust">'+IC.dust()+'<b>'+g.dust+'</b></span>':'<span class="phPill candy">'+chip('candy',1.7)+'<b>'+b.candy+'</b></span>')+'</div>'};
   const grow=up=>side==='gear'?gear():skills(up);
   // How a treasure looks: its colour tells how rare it is, its glow how strong.
   const tile=(k,i,cls='',act='')=>{const g=Gear.GEAR[k][i],b=Gear.box(S),v=b.lv[k][i],on=b.on[k].includes(g.id);return '<'+(act?'button data-play="'+act+'" data-i="'+i+'"':'i')+' class="pgTile r'+g.rare+(v?'':' none')+(on?' worn':'')+(v>10?' w2':v>5?' w1':'')+(cls?' '+cls:'')+'" aria-label="'+(v?g.name+' +'+(v-1):'아직 없는 보물')+'"><span>'+chip(g.pic,3.1)+'</span>'+(v?'<b>+'+(v-1)+'</b>':'<b>?</b>')+(on?'<u></u>':'')+'</'+(act?'button':'i')+'>'};
   function gear(note=''){
     panel='grow';const b=Gear.box(S),list=Gear.GEAR[tab];if(!b.lv[tab][mark]){const i=b.lv[tab].findIndex(v=>v);if(i>=0&&!note)mark=i}
     const g=list[mark],v=b.lv[tab][mark],lv=v-1,on=b.on[tab].includes(g.id),price=Gear.cost(lv),top=lv>=Gear.TOP,room=Gear.slots(S,tab);
     card('<h3>키우기</h3>'+tabs('grow')+swapSide()+coins()+'<div class="pgSlots">'+Array.from({length:4},(_,i)=>{const id=b.on[tab][i],j=list.findIndex(q=>q.id===id);return i>=room?'<i class="pgSlot shut">'+chip('lock',1.7)+'</i>':j>=0?'<button class="pgSlot r'+list[j].rare+'" data-play="look" data-i="'+j+'" aria-label="'+list[j].name+'">'+chip(list[j].pic,2)+'</button>':'<i class="pgSlot"></i>'}).join('')+'</div>'+
       '<div class="pgGrid">'+list.map((_,i)=>tile(tab,i,i===mark?'on':'','look')).join('')+'</div>'+
       (v?'<div class="pgInfo r'+g.rare+'"><div class="pgStage"><i class="pgDream"></i><i class="pgAnvil"></i><span class="pgPiece">'+chip(g.pic,3.4)+'</span></div><div class="pgText"><h4><small>'+Gear.RARE[g.rare].name+'</small>'+g.name+' <b>+'+lv+'</b></h4><p>'+g.line(Gear.value(g,lv))+(top?'':'<em>'+arrow(g,lv)+'</em>')+'</p>'+
         g.wake.map((w,i)=>'<p class="pgWake'+(lv>=(i+1)*5?' on':'')+'"><i>+'+(i+1)*5+'</i>'+w+'</p>').join('')+'</div></div>'+
         '<div class="pgGo"><button class="mini'+(on?' off':'')+'" data-play="wear" data-i="'+mark+'">'+(on?'빼기':'차기')+'</button>'+(top?'<button class="big green" disabled>끝까지!</button>':'<button class="big amber" data-play="forge"'+(b.dust<price?' disabled':'')+'>두드리기 '+IC.dust()+price+HavenLuck.odds(Gear.odds(S,tab,mark))+'</button>')+'</div>'
        :'<div class="pgInfo none"><p>뽑기에서 나와요</p></div><div class="pgGo"><button class="big amber" data-play="draw">뽑으러 가기</button></div>'))
   }
   // What the next step brings, as a number after an arrow.
   const arrow=(g,lv)=>{const now=g.line(Gear.value(g,lv)),next=g.line(Gear.value(g,lv+1)),n=next.match(/[\d.]+%?/)?.[0];return next===now?'':' › '+n};
   function forge(){
     if(busy)return;const r=Gear.forge(S,tab,mark);if(!r){sound('invalid');return}
     const wish=PlayTrail.tell(S,'forge');save();setTimeout(()=>glad(wish),calm()?60:900);busy=1;const q=$('.pgInfo'),go=$('.pgGo'),quick=calm();go.querySelectorAll('button').forEach(b=>b.disabled=true);q.classList.add('hit');
     if(!quick)[60,300,540].forEach((ms,i)=>setTimeout(()=>sound(i<2?'beat':'mallet',i),ms));
     setTimeout(()=>{
       busy=0;if(panel!=='grow'||!q.isConnected)return;gear();const z=$('.pgInfo'),a=$('.pgPiece'),box=a.getBoundingClientRect();
       if(r.ok){z.classList.add(r.woke?'woke':'good');sound(r.woke?'title':'power');sound('twinkle');celebrate(box.left+box.width/2,box.top+box.height/2,r.woke?170:70);say(z,r.woke?'깨어났어요!':'+'+r.lv+'!','good')}
       else{z.classList.add('bad');sound('invalid');say(z,'미끌! 다음엔 더 잘 돼요','bad')}
     },quick?60:760)
   }
   function say(at,text,cls){const q=document.createElement('div');q.className='pgSay '+cls;q.textContent=text;q.addEventListener('animationend',()=>q.remove());at.append(q)}
   // The capsule machine: pull the lever, a ball rolls out, and it may be empty.
   function draw(got=null){
     panel='draw';const b=Gear.box(S),odds=HavenLuck.odds(Gear.chance(S)),list=Gear.GEAR[tab],wait=P.chests(S);
     const again='<button class="big amber" data-play="pull"'+(b.ball?'':' disabled')+'>'+(got?'한 번 더 ':'뽑기 ')+IC.ball()+'1'+(got?'':odds)+'</button>';
     let body;
     if(got){
       const g=got.won?list[got.i]:null;
       body='<div class="pgShow '+(got.won?'won r'+g.rare:'miss')+'"><div class="pgOut">'+(got.won?'<i class="ctRays"></i>':'<i class="lkPuff"></i>')+'<i class="ctBall"><i></i><i></i></i><div class="lkToy">'+(got.won?chip(g.pic,6):'<img src="art/miss-'+got.toy.id+'.svg" alt="">')+'</div></div>'+
         '<h4>'+(got.won?'<small>'+Gear.RARE[g.rare].name+'</small>'+g.name+(got.fresh?' <em>새 보물!</em>':' <b>+'+got.lv+'</b>'):'꽝!')+'</h4><p>'+(got.won?got.dust?IC.dust()+' +'+got.dust:got.woke?g.wake[got.lv>=10?1:0]:g.line(Gear.value(g,got.lv)):got.toy.name+' · 다음엔 '+odds)+'</p></div>'
     }else body='<div class="pgMachine '+tab+'"><div class="pgGlass">'+Array.from({length:13},(_,i)=>'<i style="--x:'+(9+(i*37%79))+'%;--y:'+(i<5?6:i<10?26:45)+'%;--c:'+['#ff8fc4','#8fd0ff','#ffd84a','#a9ec6a','#c9a6ff'][i%5]+';--d:'+(i*.13).toFixed(2)+'s"></i>').join('')+'</div><div class="pgSlotHole"></div><div class="pgKnob"></div></div>'+
       '<div class="pgGrid mini">'+list.map((_,i)=>tile(tab,i)).join('')+'</div>';
     card('<h3>보물 뽑기</h3>'+tabs('draw')+'<div class="phCoins"><span class="phPill ball">'+IC.ball()+'<b>'+b.ball+'</b></span><span class="phPill dust">'+IC.dust()+'<b>'+b.dust+'</b></span></div>'+body+
       '<div class="pgGo">'+again+(got?'<button class="mini" data-play="grow">키우기</button>':'<button class="mini swap" data-play="swap"'+(b.dust<Gear.SWAP?' disabled':'')+'>'+IC.dust()+Gear.SWAP+' › '+IC.ball()+'1</button>')+'</div>')
   }
   function pull(){
     if(busy)return;const got=Gear.draw(S,tab);if(!got){sound('invalid');return}
     const wish=PlayTrail.tell(S,'pull');save();setTimeout(()=>glad(wish),calm()?60:1500);busy=1;if(got.won)mark=got.i;$('.pgMachine')?.classList.add('go');$('.pgShow')?.classList.add('gone');sound('clock');if(!calm())setTimeout(()=>sound('pop'),420);
     setTimeout(()=>{busy=0;if(panel!=='draw')return;draw(got);setTimeout(()=>{
       if(panel!=='draw')return;if(!got.won){sound('invalid');return}
       const r=Gear.GEAR[tab][got.i].rare;sound(r>1?'title':'gift');sound('twinkle');const q=$('.pgOut')?.getBoundingClientRect();if(q)celebrate(q.left+q.width/2,q.top+q.height/2,[70,100,150,220][r])},calm()?0:520)},calm()?40:$('.pgMachine')?700:260)
   }
   function skills(up=-1){
     panel='grow';const b=box();
     card('<h3>키우기</h3>'+tabs('grow')+swapSide()+coins()+'<div class="phSkills">'+P.SKILLS[tab].map(([name,pic,line],i)=>{
       const lv=b.skill[tab][i],c=P.price(S,tab,i);
       return '<div class="phSkill'+(i===up?' up':'')+'">'+chip(pic,2.8)+'<span><b>'+name+'</b><small>'+line+'</small><i>'+P.COST.map((_,j)=>'<u class="'+(j<lv?'on':'')+'"></u>').join('')+'</i></span>'+(c?'<button class="mini green" data-play="raise" data-i="'+i+'"'+(b.candy<c?' disabled':'')+'>'+chip('candy',1.4)+c+'</button>':'<em>끝까지!</em>')+'</div>'
     }).join('')+'</div>')
   }
   function book(){
     panel='book';const b=box(),list=P.BOOK[tab],have=list.filter(id=>b.book.includes(id)).length,ready=P.pageDone(S,tab)&&!b.page.includes(tab);
     card('<h3>스티커북</h3>'+tabs('book',true)+'<div class="phStick">'+list.map((id,i)=>{const on=b.book.includes(id);return '<i class="'+(on?'on':'')+'" style="--r:'+((i*37%11)-5)+'deg">'+chip(id,3.3,{frame:/cheer/.test(id)?3:0})+'</i>'}).join('')+'</div>'+
       (ready?'<button class="big green" data-play="page">'+chip('candy',1.6)+' 10개 받기</button>':'<p class="phSum">'+have+' / '+list.length+'</p>'))
   }
   // The road of gifts and the three wishes beside it.
   function trail(){panel='way';card('<h3>선물길</h3><div class="plWay">'+PlayTrail.road(S,pics)+'</div><p class="pwSay">한 판 놀면 한 칸! 별 셋이나 다른 놀이면 한 칸 더</p>'+PlayTrail.wishes(S,pics))}
   // A wish came true at the workshop or the machine.
   function glad(list){
     for(const q of list){const n=document.createElement('div');n.className='phNote';n.innerHTML=chip(q.pic,1.6)+' '+q.line+' '+PlayTrail.bag(q.pay,pics);el.append(n);setTimeout(()=>n.remove(),2600);sound('gift')}
     if(list.length)save()
   }
   function press(a,b){
     if(busy&&a!=='shut'&&a!=='back')return true;
     if(/^(back|shut|land|grow|draw|book)$/.test(a))taste(kind,0);
     if(a==='back'){if(mode==='map')plaza();else leave();return true}
     if(a==='shut'){$('.phCard')?.remove();panel='';if(songs())disc.open();else if(mode==='map')frame();else plaza();return true}
     if(songs()&&disc.press(a,b))return true;
     if(a==='map'){sound('page');map(b.dataset.key);return true}
     if(a==='land'){sound('page');page=Math.max(0,Math.min(P.LANDS-(grows(kind)?0:1),+b.dataset.to));aim=P.nextIn(S,kind,page);walk=aim;back=null;frame();return true}
     if(a==='stage'){sound('pop');stage(+b.dataset.lv);return true}
     if(a==='go'){start(kind,+b.dataset.lv);return true}
     if(a==='grow'||a==='draw'){
       if(b.dataset.key){tab=b.dataset.key;mark=0}else if(mode==='map'&&!panel.match(/grow|draw/)){if(tab!==kind)mark=0;tab=kind}else if(!grows(tab))tab=games().find(grows);
       a==='grow'?grow():draw();return true
     }
     if(a==='side'){side=b.dataset.key;grow();return true}
     if(a==='look'){mark=+b.dataset.i;gear();return true}
     if(a==='wear'){if(Gear.wear(S,tab,+b.dataset.i)){save();sound('swap');gear()}return true}
     if(a==='way'){sound('page');trail();return true}
     if(a==='forge'){forge();return true}
     if(a==='pull'){pull();return true}
     if(a==='swap'){if(Gear.swap(S)){save();sound('collect');draw()}else sound('invalid');return true}
     if(a==='book'){if(b.dataset.key)tab=b.dataset.key;else if(mode==='map')tab=kind;book();return true}
     if(a==='raise'){const i=+b.dataset.i;if(P.raise(S,tab,i)){save();sound('power');const r=b.getBoundingClientRect();celebrate(r.left+r.width/2,r.top,70);skills(i)}else sound('invalid');return true}
     if(a==='page'){const n=P.pagePrize(S,tab);if(n){save();sound('gift');celebrate(innerWidth/2,innerHeight*.4,150)}book();return true}
     if(a==='chest'){const got=openChest();if(got){sound('gift');celebrate(innerWidth/2,innerHeight*.6,170);const note=img('coin')+' +'+got.coins+' · '+chip('candy',1.3)+' +'+got.candy+(got.ticket?' · '+ui('ticket')+' +1':'');if(mode==='map'){frame();const n=document.createElement('div');n.className='phNote';n.innerHTML=note;el.append(n)}else plaza(note)}return true}
     return false
   }

   // ------------------------------------------------------------- the picture
   function line(c,at){c.beginPath();c.moveTo(...at[0]);for(let i=1;i<at.length;i++){const [a,b]=at[i-1],[x,y]=at[i];if(wide()){const m=(a+x)/2;c.bezierCurveTo(m,b,m,y,x,y)}else{const m=(b+y)/2;c.bezierCurveTo(a,m,x,m,x,y)}}}
   function paint(look){
     const cv=document.createElement('canvas'),q=Math.min(2,devicePixelRatio||1);cv.width=W*q;cv.height=H*q;const c=cv.getContext('2d');c.scale(q,q);
     const D=P.dice(P.KINDS.indexOf(kind)*50+page*7+3+(deep()?low():0)),g=c.createLinearGradient(0,0,0,H*.5);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     const top=H*(wide()?.34:.24);
     pen.lit(c,()=>{pen.light(c,W*.78,top*.55,Math.max(W,H)*.34,'255,240,190',.55)});
     if(look.far){const im=pen.picture('art/'+look.far+'.webp');if(im){const h=Math.max(top*1.25,W*im.height/im.width),w=h*im.width/im.height;c.drawImage(im,W/2-w/2,top*1.16-h,w,h)}}
     else for(let i=0;i<7;i++){const x=D()*W,y=top*(.15+D()*.5),r=16+D()*26;c.fillStyle='rgba(255,255,255,'+(.35+D()*.35)+')';for(const [a,b,k] of[[-1,.1,.7],[0,-.25,1],[1,.1,.75]]){c.beginPath();c.arc(x+a*r,y+b*r,r*k,0,TAU);c.fill()}}
     // soft hills, one behind another
     for(let i=0;i<4;i++){
       const y=top+i*H*.17,g2=c.createLinearGradient(0,y-30,0,y+H*.3);g2.addColorStop(0,look.ground[0]);g2.addColorStop(1,look.ground[1]);c.fillStyle=g2;c.beginPath();c.moveTo(0,H);c.lineTo(0,y);
       for(let x=0;x<W+12;x+=12)c.lineTo(x,y+Math.sin(x/W*(3+i)+i*2.1+page)*14+Math.sin(x/47+i)*3);c.lineTo(W,H);c.closePath();c.fill()
     }
     const at=spots(),road=[];
     c.lineCap=c.lineJoin='round';line(c,at);c.lineWidth=36;c.strokeStyle='rgba(60,40,90,.16)';c.save();c.translate(0,7);c.stroke();c.restore();
     c.lineWidth=34;c.strokeStyle=look.road[1];c.stroke();c.lineWidth=25;c.strokeStyle=look.road[0];c.stroke();c.setLineDash([2,17]);c.lineWidth=5;c.strokeStyle='rgba(255,255,255,.9)';c.stroke();c.setLineDash([]);
     for(let i=1;i<at.length;i++)for(let k=0;k<1;k+=.25)road.push([at[i-1][0]+(at[i][0]-at[i-1][0])*k,at[i-1][1]+(at[i][1]-at[i-1][1])*k]);road.push(at[9]);
     const put=[];
     for(let n=0;n<260&&put.length<(wide()?26:22);n++){
       const x=D()*W,y=top+16+D()*(H-top-(wide()?70:110)),name=look.props[Math.floor(D()*look.props.length)],s=(BIG.test(name)?104:SMALL.test(name)?56:74)*(.8+D()*.3)*(.74+.4*y/H);
       if(road.some(([a,b])=>Math.abs(a-x)<s*.33+34&&y-b>-26&&y-s*.8-b<18)||put.some(p=>Math.hypot(p.x-x,(p.y-y)*1.5)<(s+p.s)*.36))continue;
       put.push({x,y,s,name,flip:D()<.5})
     }
     put.sort((a,b)=>a.y-b.y);let ok=true;
     for(const p of put){pen.shade(c,p.x,p.y,p.s*.3,p.s*.09,.16);if(!pen.toy(c,p.name,0,p.x,p.y,p.s,{flip:p.flip}))ok=false}
     if(look.far&&!pen.picture('art/'+look.far+'.webp'))ok=false;
     return ok?cv:(cv.half=true,cv)
   }
   function node(c,x,y,lv,b){
     const king=P.boss(lv),done=P.did(S,kind,lv),now=!done&&P.may(S,kind,lv),r=king?31:23,beat=now?1+Math.sin(t*4)*.05:1,on=done||now;
     const col=king?(on?['#ffd75a','#f08a1e','#a8480e']:['#c9c4dc','#9a94b8','#6f6890']):done?['#ff9cc4','#ee5b94','#a52f66']:now?['#a9ec6a','#53b63a','#2c7a1f']:['#d8dcec','#a9b0cc','#7d84a6'];
     if(now)pen.lit(c,()=>pen.light(c,x,y,58+Math.sin(t*4)*6,'255,236,120',.8));
     c.save();c.translate(x,y);c.scale(beat,beat);
     c.fillStyle='rgba(40,20,70,.2)';c.beginPath();c.ellipse(0,r*.42,r*1.18,r*.72,0,0,TAU);c.fill();
     c.fillStyle='#fff';c.beginPath();c.ellipse(0,6,r+5,r*.86+5,0,0,TAU);c.fill();c.fillStyle=col[2];c.beginPath();c.ellipse(0,6,r,r*.86,0,0,TAU);c.fill();
     const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.beginPath();c.ellipse(0,0,r,r*.86,0,0,TAU);c.fill();
     c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-r*.3,-r*.42,r*.42,r*.18,-.35,0,TAU);c.fill();
     if(!on)pen.toy(c,'lock',0,0,r*.55,r*1.75);else if(!king)pen.text(c,String(lv>P.LAST?lv-P.LAST:lv),0,1,lv>P.LAST+99?17:22,'#fff',col[2],.22);
     c.restore();
     const tw=Gear.stage(kind,lv).twist;if(tw&&on&&!king){const X=x+r*.95,Y=y-r*.72;c.fillStyle='#fff';c.beginPath();c.arc(X,Y,15,0,TAU);c.fill();c.fillStyle='#d9ccff';c.beginPath();c.arc(X,Y,13,0,TAU);c.fill();const n=Gear.TWIST[kind][tw][1],a=pen.at(n);if(a){const s=21*a[8]/Math.max(a[3],a[4]);pen.toy(c,n,0,X,Y+10.5,s)}}
     if(on&&lv<=P.LAST){const n=b.stars[kind][lv-1]||0;if(done)for(let i=0;i<3;i++)pen.star(c,x+(i-1)*17,y+r*.86+(i===1?15:11),8,i<n?'#ffd84a':'#fff3',i<n?'#e08a12':'#6b5a8a55')}
   }
   // What a picture needs to know of its ten stages, and of the one who walks.
   function facts(c){
     const b=box(),first=low(),at=own,q=Array.from({length:P.LAND},(_,i)=>{const lv=first+i+1,done=P.did(S,kind,lv),on=done||P.may(S,kind,lv),tw=on&&!P.boss(lv)&&Gear.stage(kind,lv).twist;return {label:lv,done,on,now:!done&&on,stars:b.stars[kind][lv-1]||0,twist:tw?Gear.TWIST[kind][tw][1]:''}});
     return {pen,W,H,at,page,wide:wide(),look:LOOK[kind][page],chief:chiefOf(),info:i=>q[i]}
   }
   let mine=null;
   function drawOwn(c,art){
     const key='own'+kind+page+W+'x'+H;
     if(!back||backKey!==key||back.half&&t-(back.at||0)>.4){
       mine=facts();const q=Math.min(2,devicePixelRatio||1),cv=document.createElement('canvas');cv.width=W*q;cv.height=H*q;const g=cv.getContext('2d');g.scale(q,q);Object.assign(mine,{t:0,walk,aim,cheer:0,open:!shut()});
       cv.half=!art.paint(g,mine);back=cv;back.at=t;backKey=key
     }
     c.drawImage(back,0,0,W,H);Object.assign(mine,{t,walk:walk-low(),aim:aim-low(),cheer,open:!shut()});art.live(c,mine);
     if(shut()){c.fillStyle='rgba(50,40,90,.40)';c.fillRect(0,0,W,H)}
     if(kind!=='fair')weather(c,LOOK[kind][page].fall)
   }
   function drawMap(c){
     const art=pick4();if(art&&own){drawOwn(c,art);return}
     const look=deep()?STARS:LOOK[kind][page],first=low(),key=kind+page+first+W+'x'+H;
     if(!back||backKey!==key||back.half&&t-(back.at||0)>.4){back=paint(look);back.at=t;backKey=key}
     c.drawImage(back,0,0,W,H);
     const at=spots(),b=box(),open=!shut();
     for(let i=P.LAND-1;i>=0;i--)node(c,at[i][0],at[i][1],first+i+1,b);
     const chief=chiefOf(),[bx,by]=at[9],beaten=P.did(S,kind,first+P.LAND),far=!P.may(S,kind,first+P.LAND),s=wide()?118:Math.min(132,gap-24);
     const top=by-(wide()?20:22);
     pen.shade(c,bx,top+3,s*.27,s*.07,.2);
     if(beaten||/cheer/.test(chief))pen.toy(c,chief,/cheer/.test(chief)?t*8:P.pen.frames(chief)-1,bx,top,s);else pen.toy(c,chief,t*5,bx,top-Math.abs(Math.sin(t*2.5))*4,s,{wash:far?'rgba(66,60,120,.5)':''});
     // Dream waits at the newest stage, or runs on to it after a win.
     if(open){
       const w=Math.max(first+1,Math.min(first+P.LAND,walk)),i=Math.floor(w)-first-1,k=w%1,A=at[i],B=at[Math.min(P.LAND-1,i+1)],x=A[0]+(B[0]-A[0])*k,y=A[1]+(B[1]-A[1])*k,go=walk<aim;
       if(P.boss(Math.round(w))&&!go){pen.shade(c,x-56,y+4,17,5,.2);pen.hero(c,x-56,y+4,88,{act:beaten?'cheer':'idle',t:t*.8%1})}
       else{pen.shade(c,x,y-18,18,5,.24);pen.hero(c,x,y-17-(go?Math.abs(Math.sin(k*Math.PI*2))*7:0),86,go?{dx:B[0]-A[0],dy:B[1]-A[1],t:t*1.7}:{act:cheer>0&&cheer<1.3?'cheer':'idle',t:cheer>0&&cheer<1.3?cheer/1.3:t*.5%1})}
     }
     if(!open){c.fillStyle='rgba(50,40,90,.34)';c.fillRect(0,0,W,H)}
     weather(c,look.fall)
   }
   function weather(c,f){
     if(calm())return;
     for(let i=0;i<30;i++){
       const a=(i*.618)%1,b=(i*.377)%1,v=.03+.05*((i*.27)%1),up=f==='bubble'||f==='ember'||f==='spark',k=((t*v+b)%1),y=(up?1-k:k)*H,x=((a+Math.sin(t*.4+i)*.03+(f==='sand'?t*.09:0))%1)*W,r=2+3*((i*.71)%1);
       if(f==='snow'){c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
       else if(f==='petal'){c.save();c.translate(x,y);c.rotate(t+i);c.fillStyle=['#ff9cc4','#fff0a0','#ffffff'][i%3];c.beginPath();c.ellipse(0,0,r*1.5,r*.8,0,0,TAU);c.fill();c.restore()}
       else if(f==='bubble'){c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.5;c.beginPath();c.arc(x,y,r*1.7,0,TAU);c.stroke();c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(x-r*.5,y-r*.6,r*.4,0,TAU);c.fill()}
       else if(f==='sand'){c.fillStyle='rgba(255,236,180,.7)';c.beginPath();c.ellipse(x,y,r*1.4,r*.5,0,0,TAU);c.fill()}
       else pen.lit(c,()=>pen.light(c,x,y,r*3.4,f==='ember'?'255,130,50':'255,240,170',.45+.45*Math.sin(t*3+i)))
     }
   }
   function drawPlaza(c){
     const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#6cc4ff');g.addColorStop(.6,'#d6f2ff');g.addColorStop(1,'#fff3cf');c.fillStyle=g;c.fillRect(0,0,W,H);
     c.save();c.translate(W/2,H*.42);c.rotate(t*.03);c.fillStyle='rgba(255,255,255,.20)';for(let i=0;i<14;i++){c.beginPath();c.moveTo(0,0);c.arc(0,0,Math.hypot(W,H),i/14*TAU,(i+.5)/14*TAU);c.fill()}c.restore();
     for(let i=0;i<6;i++){const x=((i*.21+t*.006*(1+i%3))%1.3-.15)*W,y=H*(.06+.12*((i*.37)%1)*5%.6),r=20+i%3*10;c.fillStyle='rgba(255,255,255,.75)';for(const [a,b,k] of[[-1,.1,.7],[0,-.25,1],[1,.1,.75]]){c.beginPath();c.arc(x+a*r,y+b*r,r*k,0,TAU);c.fill()}}
     for(const [y,a,b] of[[.80,'#a7e07f','#7cc95c'],[.90,'#8fd46a','#5fb648']]){const q=c.createLinearGradient(0,H*y,0,H);q.addColorStop(0,a);q.addColorStop(1,b);c.fillStyle=q;c.beginPath();c.moveTo(0,H);for(let x=0;x<W+14;x+=14)c.lineTo(x,H*y+Math.sin(x/W*5+y*9)*12);c.lineTo(W,H);c.fill()}
     for(let i=0;i<7;i++){const k=(t*.018+i*.143)%1,x=W*((i*.29+.08)%1)+Math.sin(t*.7+i)*12,y=H*(1.08-k*1.25),r=17+i%3*5,col=['#ff7fae','#ffd23c','#7ad07a','#7ab8ff','#c08cff'][i%5];c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.4;c.beginPath();c.moveTo(x,y+r*1.2);c.quadraticCurveTo(x+6,y+r*2,x,y+r*3);c.stroke();c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*1.2,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(x-r*.35,y-r*.45,r*.2,r*.34,.5,0,TAU);c.fill()}
     weather(c,'petal')
   }
   return {
     plaza,map,press,disc,get mode(){return mode},get kind(){return kind},get page(){return page},
     tick(dt,w,h){t+=dt;if(songs()){if(w!==W||h!==H){W=w;H=h;disc.size(w,h)}disc.tick(dt);return}if(w!==W||h!==H){W=w;H=h;back=null;if(mode==='map')place()}if(walk<aim)walk=Math.min(aim,walk+dt*1.1);else if(cheer>0)cheer+=dt},
     draw(c){songs()?disc.draw(c):mode==='map'?drawMap(c):drawPlaza(c)},
     back(){return panel?(press('shut'),true):mode==='map'?(plaza(),true):false},
     size(w,h){W=w;H=h;disc?.size(w,h)},
     hide(){mode='';panel='';el.innerHTML='';back=null}
   }
 }
 return Object.freeze({create,LOOK})
})();
