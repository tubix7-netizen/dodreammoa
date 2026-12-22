/* node survival/order-smoke.cjs
   Neighbours who stay, live on their own or do as the player does, and
   pursuers who see further, hear neighbours and think as a pack. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};
function tests(){
  let html='';const said=[];
  layer=(name,body)=>{PANEL=name;html=body};hideScr=()=>{PANEL=null};
  openMap=showIntro=say=sfx=()=>{};toast=t=>{said.push(t)};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(91);
  function person(id,x,y,state='follow'){
    return {id,x,y,state,hp:100,trust:70,hurt:0,ate:true,miss:0,step:0,fa:0,since:G.T,arrived:day(),walk:false,path:state==='follow'?[]:undefined,life:profile().deaths||0,job:'rest'}
  }
  function open(risk='normal'){
    st.fill(0);fl.fill(0);bid.fill(-1);bhp.fill(0);oid.fill(-1);BL=[];OB=[];G=newG(4,'d40');G.ev.survivor={risk};G.T=12*60;G.home=-1;
    P=newPlayer(50.5,50.5);EN=[];NZ=[];FX=[];GI=[];P.fa=0;IN.kx=IN.ky=IN.jx=IN.jy=0;PANEL=null;hordeInvalidate();computeVis();PFT=0;
    G.ev.camp={crew:[],log:[],meals:0,expiry:[],stock:{},last:G.T}
  }
  const camp=(...list)=>{G.ev.camp.crew=list;return list};
  const live=(t,f,dt=.05)=>{for(let i=0;i<Math.round(t/dt);i++){G.T+=dt*GMS;f&&f(i);hingeTick(dt);civilianTick(dt,dt*GMS);settlersTick(dt,dt*GMS)}};
  const walk=(n,t,pace,mode)=>{
    P.sneak=mode==='sneak';P.running=mode==='run';let top=0,steps=0;
    live(t,()=>{P.x+=pace*.05;P.kvx=pace;P.mv=pace;top=Math.max(top,n.mv||0);if(n.walk)steps++});
    P.kvx=P.mv=0;return {top,steps,crouch:n.brain.crouch}
  };

  // Following: creep, run and hide exactly when the player does.
  open();let n=camp(person(3,49,50.5))[0];n.house=5;n.first=true;n.order='follow';
  let q=walk(n,4,1.4,'sneak');assert(q.crouch>.9&&n.brain.copy===1,'creeps along');assert(hyp(n.x-P.x,n.y-P.y)<2.2);assert(hunterFoot(Object.assign(n,{walk:true}))<1.3);
  q=walk(n,4,5,'run');assert(q.crouch<.1&&n.brain.copy===2,'runs along');assert(hyp(n.x-P.x,n.y-P.y)<2.4,'keeps up '+hyp(n.x-P.x,n.y-P.y));assert(hunterFoot(Object.assign(n,{walk:true}))>6);
  const calm=hiding;hiding=()=>true;live(1.5);assert(n.brain.copy===3&&n.brain.crouch>.9&&!n.walk&&civilianCover(n)>.8,'keeps still');hiding=calm;
  // Three at a time, in a loose file rather than on one spot.
  open();const file=camp(person(3,49,50.5),person(4,49,50.5),person(5,49,50.5));file.forEach(m=>{m.house=5;m.first=true;m.order='follow'});
  walk(file[0],5,3,'walk');live(1);const gaps=file.map(m=>hyp(m.x-P.x,m.y-P.y));assert(gaps[1]>gaps[0]+.3&&gaps[2]>gaps[1]+.3,'file '+gaps);
  camp(...file,person(6,P.x+1,P.y,'stay'));G.ev.camp.crew[3].house=5;assert(!orderGive(3,'follow')&&G.ev.camp.crew[3].state==='stay');

  // Stay here: the trail ends, nobody comes after the player.
  open();n=camp(person(3,49.6,50.5))[0];n.house=5;n.first=true;n.order='follow';
  settlersContext({push:c=>{assert(/부탁하기/.test(c.a[0].lb));c.a[0].fn()}});assert(PANEL==='order'&&/자유롭게 지내기/.test(html)&&/여기서 기다리기/.test(html)&&/따라오기/.test(html));
  assert.equal((html.match(/data-a="order"/g)||[]).length,3);assert(!/undefined|NaN/.test(html));
  assert(settlersAct('order',0,'stay')&&n.state==='stay'&&!n.path&&PANEL===null);
  const spot=[n.x,n.y];walk(n,5,4,'walk');assert(hyp(n.x-spot[0],n.y-spot[1])<.01&&P.x>65,'stays put');
  // Too far away to be asked again.
  assert(!orderGive(0,'follow'));P.x=n.x+1;P.y=n.y;assert(orderGive(0,'follow')&&n.state==='follow'&&n.brain.line===orderReply.follow);
  // A new life of the player does not turn an old friend into a stranger.
  n.life=-1;settlersMarch(n,.05);assert.equal(n.state,'stay');
  // The page of the community carries the same three.
  P.x=n.x+1;settlersOpen(0);assert.equal((html.match(/data-a="order"/g)||[]).length,3);assert(/기다리는 중/.test(html)&&!/undefined|NaN/.test(html));

  // Any house the player has gone into: that is where they stay from now on,
  // also when they were still standing at the door as it was said.
  const hut=(id,x0,y0)=>{for(let x=x0;x<=x0+6;x++)for(let y=y0;y<=y0+6;y++){bid[I(x,y)]=id;st[I(x,y)]=x===x0||x===x0+6||y===y0||y===y0+6?WALL:0}
    st[I(x0,y0+3)]=DOOR;BL[id]={id,type:'house',x0,y0,x1:x0+6,y1:y0+6}};
  open();hut(0,54,47);hut(1,70,47);G.home=1;hordeInvalidate();
  n=camp(person(3,53.4,50.5))[0];n.house=5;n.first=true;n.order='follow';P.x=55.4;P.y=50.5;const near=orderNear;orderNear=()=>true;
  orderOpen(0);assert(/이 집에 머물기/.test(html)&&/지금 들어와 있는 이 집/.test(html)&&!/여기서 기다리기/.test(html));
  assert(orderGive(0,'stay')&&n.state==='stay'&&n.nest===0&&n.path&&n.brain.line===orderReply.house);
  assert(!orderGive(0,'stay'),'already asked');P.x=90;P.y=80;live(12);assert.equal(bid[settlerCell(n)],0,'walked in '+[n.x,n.y]);assert(!n.path&&!isDoorish(st[settlerCell(n)]));
  live(30);assert.equal(bid[settlerCell(n)],0,'lives there');P.x=n.x+1;P.y=n.y;settlersOpen(0);assert(/어느 집에서 지내요/.test(html)&&/집에서 지냄/.test(html)&&!/undefined|NaN/.test(html));
  assert.equal(settlersMap().length,1);
  // Chased out into the street, back again afterwards.
  n.x=52.5;n.y=50.5;live(14);assert.equal(bid[settlerCell(n)],0,'comes back in');
  // The other house now, and the own one makes them part of the household.
  P.x=72.5;P.y=50.5;orderOpen(0);assert(/우리 집에서 함께/.test(html));n.house=null;
  assert(orderGive(0,'stay')&&n.state==='home'&&n.room===1&&n.nest===undefined);live(25);assert.equal(bid[settlerCell(n)],1,'home '+[n.x,n.y]);
  // A bolted door is waited for, and answered so.
  P.x=55.4;P.y=50.5;n.x=52.5;n.y=50.5;delete n.path;lck[I(54,50)]=PLAYER_BOLT;assert(orderGive(0,'stay')&&n.nest===0&&!n.path&&n.brain.line===orderReply.shut);
  P.x=90;live(5);assert.equal(bid[settlerCell(n)],-1);lck[I(54,50)]=0;live(12);assert.equal(bid[settlerCell(n)],0,'once it opens');
  // Out of doors it is the spot itself.
  P.x=64.5;P.y=50.5;n.x=65.5;n.y=50.5;delete n.path;assert(orderGive(0,'follow'));orderOpen(0);assert(/여기서 기다리기/.test(html));assert(orderGive(0,'stay')&&n.nest===undefined&&!n.path);
  live(9);assert(hyp(n.x-65.5,n.y-50.5)<.01);
  // Talia as well.
  const lady=G.ev.journey={phase:'escort',b:1,npc:{x:53.4,y:50.5,hp:100,fa:0},trail:[],stride:0,base:{x:73,y:50},runs:0};P.x=55.4;P.y=50.5;
  assert(orderGive('t','stay')&&lady.hold===1&&lady.npc.nest===0);P.x=90;for(let i=0;i<200;i++){G.T+=.05*GMS;hingeTick(.05);journeyFollow(lady,.05)}assert.equal(bid[settlerCell(lady.npc)],0,'Talia inside');
  P.x=lady.npc.x+.5;P.y=lady.npc.y;assert(orderGive('t','follow')&&!lady.hold&&lady.npc.nest===undefined);orderNear=near;

  // Real town: inside the own house staying means living there, free means
  // finding a house of their own, out by day and in by night.
  newGame('d40',420);PANEL=null;
  const room=journeyRoom(BL[G.home]);P.x=room.x;P.y=room.y;EN=[];G.T=T0+DAYMIN*3;
  G.ev.camp={crew:[],log:[],meals:9,expiry:[],stock:{},last:G.T};
  n=camp(person(0,P.x,P.y))[0];n.order='follow';PANEL=null;
  assert(orderGive(0,'stay')&&n.state==='home'&&n.first,'lives in the house');
  delete n.path;n.x=P.x;n.y=P.y;assert(orderGive(0,'follow')&&n.state==='follow');settlersMarch(n,.05);assert.equal(n.state,'follow');
  assert(orderGive(0,'free')&&n.state==='free'&&n.den>=0&&n.den!==G.home);
  const den=BL[n.den];let out=0;
  live(200,()=>{G.T+=.1;P.x=n.x+9;if(n.path)out++},.1);assert(out>5,'goes about '+out);assert(hyp(n.x-(den.x0+den.x1)/2,n.y-(den.y0+den.y1)/2)<16,'near the house '+JSON.stringify([n.x,n.y,den.x0,den.y0,den.x1,den.y1,n.brain.mode]));
  G.T=Math.floor(G.T/DAYMIN)*DAYMIN+23*60;live(150,null,.1);assert.equal(bid[settlerCell(n)],n.den,'sleeps at home');
  // Eats by itself and leaves something now and then.
  n.ate=false;n.trust=90;let gifts=0;for(let d=0;d<12;d++){G.T+=DAYMIN;orderDawn(G.ev.camp);assert(n.ate);gifts=Object.values(G.ev.camp.stock).reduce((a,b)=>a+b,0)}assert(gifts>0&&gifts<12);
  const save=JSON.parse(JSON.stringify(G.ev.camp.crew[0]));assert(save.state==='free'&&save.den===n.den&&save.order==='free');

  // Talia on her way home can be left behind and picked up again.
  open();const j=G.ev.journey={phase:'escort',npc:{x:49.6,y:50.5,hp:100,fa:0},trail:[],stride:0,base:{x:40,y:40},runs:0};
  orderContext({push:c=>c.a[0].fn()});assert.equal((html.match(/data-a="order"/g)||[]).length,2);
  assert(orderGive('t','stay')&&j.hold);P.x+=4;for(let i=0;i<60;i++)journeyFollow(j,.05);assert(hyp(j.npc.x-49.6,j.npc.y-50.5)<.01);
  P.x=j.npc.x+1;assert(orderGive('t','follow')&&!j.hold);P.x+=4;for(let i=0;i<60;i++)journeyFollow(j,.05);assert(j.npc.x>51);

  // Eyes: further and wider than before, gentler in the story.
  open();P.mv=2;const far=r=>{G.ev.survivor={risk:r};const e=spawnE('shade',P.x+3,P.y,'wander');const v=sightR(e);EN=[];return v};
  assert(far('normal')>10&&far('hard')>far('normal')&&far('story')<8.5);assert(FOVA.shade>1);
  // The steps of a neighbour running along behind a wall bring somebody to look.
  open();for(let y=40;y<=60;y++)st[I(56,y)]=y===45?0:WALL;hordeInvalidate();
  n=camp(person(3,55.3,50.5,'village'))[0];n.house=5;let e=spawnE('shade',57.4,50.5,'wander');e.fa=0;e.wt=99;
  const listen=mode=>{e.s='wander';e.earT=0;e.x=57.4;e.y=50.5;e.quarry=null;for(let i=0;i<40&&e.s==='wander';i++){civilianBrain(n).copy=2;n.walk=mode;n.mv=mode?2:0;e.watchDelay=0;hunterScan(e,.21,0)}return e.s};
  assert.equal(listen(false),'wander');assert.equal(listen(true),'go');assert(hyp(e.tx-n.x,e.ty-n.y)<.1);
  // Seen in the open, up to three go after one person and call the rest.
  open();n=camp(person(3,54.5,50.5,'village'))[0];n.house=5;const pack=[0,1,2,3].map(i=>{const o=spawnE('shade',58.5,48.8+i,'wander');o.fa=Math.PI;o.wt=99;return o});P.x=44;
  let seen=0;for(let i=0;i<60;i++){G.T+=.05*GMS;pack.forEach(o=>updE(o,.05,hyp(o.x-P.x,o.y-P.y)));seen=Math.max(seen,pack.filter(o=>o.quarry).length)}assert.equal(seen,3);

  // A pack: one straight on, one ahead of the way, one round the side.
  open();P.kvx=4;const team=[4,5,6].map(d=>{const o=spawnE('shade',P.x-d,P.y,'chase');o.seen=1;return o});huntAt=-1;
  assert.deepEqual(team.map(huntRole),[0,1,2]);const ahead=pursuitAim(team[1],5,3),side=pursuitAim(team[2],6,3);assert(ahead[0]>P.x+1);assert(Math.abs(side[1]-P.y)>1);
  // Into a house with two doors: the second one waits at the other door.
  open();for(let x=48;x<=54;x++)for(let y=46;y<=52;y++){bid[I(x,y)]=0;st[I(x,y)]=x===48||x===54||y===46||y===52?WALL:0}
  st[I(51,52)]=DOORO;st[I(51,46)]=DOOR;BL=[{id:0,type:'home',x0:48,y0:46,x1:54,y1:52}];hordeInvalidate();P.x=51.5;P.y=49.5;
  const two=[54.5,55.5].map(y=>{const o=spawnE('shade',51.5,y,'chase');o.tx=51.5;o.ty=52.5;return o});huntAt=-1;
  two.forEach(huntSplit);assert(!two[0].guard&&two[1].guard>0&&two[1].ty<46,'other door');
  // The third stone in a row only tells where it came from.
  open();e=spawnE('shade',58.5,50.5,'wander');const lies=[0,1,2].map(()=>stealthWise(e,[1,1]));assert(!lies[0]&&!lies[1]&&hyp(lies[2][0]-P.x,lies[2][1]-P.y)<4);
  G.T+=200;assert(!stealthWise(e,[1,1]));
  console.log('requests to neighbours, wider eyes, heard steps and pack hunting passed')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
