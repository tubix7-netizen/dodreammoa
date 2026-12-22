/* node survival/captive-smoke.cjs
   Roman soldiers with swords and on horses who can only be knocked out,
   informers who bring a search party, carrying, and the gaol with its meals. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};
function tests(){
  const said=[];let html='';
  layer=(name,body)=>{PANEL=name;html=body};hideScr=()=>{PANEL=null};
  openMap=showIntro=say=sfx=()=>{};toast=t=>{said.push(t)};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(17);
  const heard=re=>said.some(t=>re.test(t));
  function open(risk='normal',d=5){
    st.fill(0);fl.fill(0);bid.fill(-1);bhp.fill(0);oid.fill(-1);TF.fill(20);seen.fill(1);BL=[];OB=[];G=newG(4,'d40');G.ev.survivor={risk};G.T=(d-1)*DAYMIN+12*60;G.home=-1;
    P=newPlayer(60.5,60.5);EN=[];NZ=[];FX=[];GI=[];P.fa=0;IN.kx=IN.ky=IN.jx=IN.jy=0;PANEL=null;hordeInvalidate();computeVis();PFT=0;said.length=0;
    G.ev.camp={crew:[],log:[],meals:0,expiry:[],stock:{},last:G.T};G.ev.spies={day:day(),n:9,next:1e9};G.ev.faintTold=1
  }
  const crew=(id,x,y,state='follow')=>({id,x,y,state,hp:100,trust:70,ate:true,miss:0,step:0,fa:0,since:G.T,arrived:1,walk:false,path:state==='follow'?[]:undefined,life:profile().deaths||0,job:'rest',house:5,first:true,order:state});
  const run=(t,f,dt=.05)=>{for(let i=0;i<Math.round(t/dt);i++){G.T+=dt*GMS;hordeBudget=0;hingeTick(dt);updEnemies(dt);carryTick(dt);boltTick(dt);if(f&&f(i))return i*dt}return Infinity};
  const face=(e,x=P.x,y=P.y)=>{e.fa=Math.atan2(y-e.y,x-e.x);return e};
  const finish=()=>{const a=P.act;assert(a,'an action runs');P.act=null;a.fn()};
  const ctx=()=>{const C=[];carryContext(C);return C.flatMap(c=>c.a)};
  const near=(a,b,d)=>assert(Math.abs(a-b)<=d,a+' is not '+b);

  /* ---- Swords. They come close, warn, and a quick second cut follows. ---- */
  open();let e=face(spawnE('legion',65.5,60.5,'chase'));e.seen=1;P.hp=1e4;
  let cuts=[],t0=0;run(9,()=>{P.guardT=0;t0+=.05;if(e.at>=.29&&!(cuts.at(-1)>t0-.2))cuts.push(t0)});
  assert(cuts.length>3&&!FX.some(f=>f.k==='pj'),'cuts '+cuts);assert(cuts.some((c,i)=>i&&c-cuts[i-1]<.95)&&cuts.some((c,i)=>i&&c-cuts[i-1]>1.3),'pairs '+cuts);
  open('story');e=face(spawnE('legion',62,60.5,'chase'));e.seen=1;P.hp=1e4;cuts=[];t0=0;run(9,()=>{P.guardT=0;t0+=.05;if(e.at>=.29&&!(cuts.at(-1)>t0-.2))cuts.push(t0)});
  assert(cuts.length&&cuts.every((c,i)=>!i||c-cuts[i-1]>1.2),'no second cut in the story');
  // Older saves know them as somebody else.
  open();EN=[spawnE('legion',70.5,60.5)];

  /* ---- Nobody of them dies. ---- */
  for(const risk of ['story','normal','hard'])for(const type of ['legion','rider','informer']){
    open(risk);e=spawnE(type,61.6,60.5,'wander');const kills=G.stats.kills;
    for(let i=0;i<9;i++){
      e.fall=e.faint=0;hitE(e,999,.2,false,'light',null,null,e.t==='rider'?'arrow':undefined);
      assert(!e.dead&&e.hp>0&&e.faint>5&&EN.includes(e),type+' passes out '+i)
    }
    assert.equal(G.stats.kills,kills);if(type==='rider')assert(e.t==='legion'&&FX.some(f=>f.k==='bolt'));
    // Nobody strikes someone who is out cold.
    assert(!canFinish(e,0,3));assert.equal(GI.length,type==='informer'?0:1,'searched only once');
    const woke=run(60,()=>!(e.fall>0));assert(woke<60&&!e.dead,'gets up '+woke)
  }
  open();e=spawnE('shade',61.6,60.5);hitE(e,999,.2,false,'light');assert(e.faint);e.fall=e.faint=0;hitE(e,999,.2,false,'light');assert(e.dead,'the black horde still falls');

  /* ---- Riders. ---- */
  open('normal',9);assert(riderDay());e=face(spawnE('rider',72.5,60.5,'chase'));e.seen=1;P.hp=1e4;
  const start=e.x;run(1.2,()=>{P.guardT=9});assert(start-e.x>4.4,'gallops '+(start-e.x));
  // The open street belongs to them, a room does not.
  open('normal',9);for(let y=57;y<=64;y++)for(let x=57;x<=64;x++){const k=I(x,y),edge=x===57||x===64||y===57||y===64;bid[k]=0;st[k]=edge?WALL:0}
  BL=[{id:0,x0:57,x1:64,y0:57,y1:64,type:'house'}];st[I(64,60)]=DOORO;e=face(spawnE('rider',70.5,60.5,'chase'));e.seen=1;P.hp=1e4;
  const mate=spawnE('legion',72.5,63.5,'wander');mate.wt=99;let inside=0,called=0;
  run(9,()=>{P.guardT=9;if(bid[I(e.x|0,e.y|0)]>=0)inside++;if(mate.s!=='wander')called++});
  assert(!inside&&hyp(e.x-65.5,e.y-60.5)<2.6,'waits at the door '+e.x+' '+e.y);assert(called,'calls somebody who can walk in');
  assert.equal(spawnE('rider',60.5,60.5).t,'legion');
  // No blade and no shove reaches the saddle, however well timed.
  open('normal',9);e=face(spawnE('rider',61.7,60.5,'chase'));e.seen=1;e.wind=.2;e.windMax=.62;P.sta=100;P.eq.main=null;shove(e.x,e.y);
  assert(!(e.fall>0)&&e.t==='rider'&&!(e.wind>0),'a shove only breaks the blow');
  for(const w of ['sword','axe','staff',null]){const hp=e.hp;e.poise=0;hitE(e,999,1,true,'light',0,'cut',w||undefined);run(.05);assert(e.t==='rider'&&e.hp===hp&&!(e.fall>0)&&!e.faint)}
  // Neither can the horse be held in place by hacking at it.
  e.poise=2;e.stun=0;e.wind=.3;hitE(e,9,1,false,'light',0,'cut','sword');assert(e.wind>0&&!e.stun);
  // A sling stone and an arrow do reach.
  for(const kind of ['bow','sling']){
    open('normal',9);e=face(spawnE('rider',P.x+5,P.y,'chase'));e.stun=9;P.eq.main=give(kind,1);give(weapon().ammo,2);combatPress(true);
    assert(SHOT&&SHOT.foe===e);for(let i=0;i<200&&SHOT.p<1;i++)fightTick(.02);assert(shotUp('mouse'));updFX(1);
    assert(e.t==='legion'&&e.fall>2&&FX.some(f=>f.k==='bolt'),kind+' unseats')
  }
  open('normal',9);e=face(spawnE('rider',61.7,60.5,'chase'));hitE(e,5,.2,false,'light',null,null,'stone');
  assert(e.fall>0);run(.1);assert(e.t==='legion'&&e.fall>2);const horse=FX.find(f=>f.k==='bolt');assert(horse);const hx=horse.e.x;run(1);assert(hyp(horse.e.x-hx,horse.e.y-60.5)>3,'the horse is gone');
  // A plain push does not.
  open('normal',9);e=spawnE('rider',61.7,60.5,'chase');P.sta=100;shove(e.x,e.y);assert(!(e.fall>0)&&e.stun>0&&e.t==='rider');
  // The early days have none.
  open('normal',1);let kinds=new Set();for(let i=0;i<900;i++)kinds.add(randType(false));assert(!kinds.has('rider'));
  open('normal',9);for(let i=0;i<900;i++)kinds.add(randType(false));assert(kinds.has('rider')&&kinds.has('legion'));

  /* ---- Informers. ---- */
  open();G.ev.spies={day:0,n:0,next:0};informerClock();assert(!EN.length&&G.ev.spies.day===day());
  G.ev.spies.next=0;informerClock();assert(EN.length===1&&informer(EN[0])&&!visE(EN[0])&&hyp(EN[0].x-P.x,EN[0].y-P.y)>=13,'comes from out of sight');
  G.ev.spies.next=0;informerClock();assert.equal(EN.length,1,'one at a time');
  open('normal',1);G.ev.spies={day:1,n:0,next:0};informerClock();assert(!EN.length,'not on the first day');
  open();G.T+=10*60;G.ev.spies={day:day(),n:0,next:0};informerClock();assert(!EN.length,'not at night');
  // Sees, points, runs to a soldier, and the search comes to that very spot.
  open();const guard=spawnE('legion',74.5,72.5,'wander');guard.wt=999;guard.fa=0;
  e=face(spawnE('informer',64.5,60.5,'wander'));e.rest=99;
  const saw=run(8,()=>e.job==='point');assert(saw>.4&&saw<5,'notices '+saw);assert.equal(e.brain.line.length>3,true);assert(heard(/앞잡이가 나를 봤어요/));
  const where={x:P.x,y:P.y};P.x-=9;P.y-=9;computeVis();let hurt=P.hp;
  const told=run(40,()=>G.ev.hunted);assert(told<20,'tells '+told);assert.deepEqual([G.ev.hunted.x,G.ev.hunted.y],[where.x,where.y]);assert(heard(/수색대가 그곳으로/));assert.equal(P.hp,hurt);
  let party=EN.filter(o=>o.party);assert(party.length>=3&&party.includes(guard),'party '+party.length);assert(party.some(o=>o.t==='rider'));
  assert(party.every(o=>o===guard||!visE(o)),'no one appears out of thin air');
  P.x=20.5;P.y=20.5;computeVis();let close=0;const spots=new Set();run(45,()=>{party.forEach(o=>{if(hyp(o.x-where.x,o.y-where.y)<9){close++;spots.add((o.x/3|0)+','+(o.y/3|0))}})});
  assert(close>party.length*200&&spots.size>8,'combs the area '+close+' '+spots.size);
  assert(e.job==='leave'||!EN.includes(e));
  // Afterwards the hired men go home.
  G.T=G.ev.hunted.until+1;run(24);assert(!EN.some(o=>o.party)&&!EN.some(o=>o.hired&&hyp(o.x-P.x,o.y-P.y)>25&&o.s==='wander'));
  // Stopped in time nothing happens. Two shoves are enough.
  open();spawnE('legion',90.5,60.5,'wander').wt=999;e=face(spawnE('informer',61.5,60.5,'wander'));e.rest=99;run(8,()=>e.job==='run');
  P.x=e.x-1;P.y=e.y;P.sta=100;P.shoveCd=0;shove(e.x,e.y);assert(e.fall>0&&!e.faint);P.x=e.x-1;P.y=e.y;e.fall=0;e.poise=0;P.shoveCd=0;P.sta=100;shove(e.x,e.y);assert(e.faint>20&&heard(/옥에 가둘 수 있어요/));
  run(6);assert(!G.ev.hunted);
  // Left lying there they come round and run.
  run(60,()=>e.job==='run'&&!(e.fall>0));assert.equal(e.job,'run');
  // Hidden, asleep or out of sight nobody is seen.
  open();const cover=hiding;e=face(spawnE('informer',63.5,60.5,'wander'));e.rest=99;hiding=()=>true;for(let i=0;i<100;i++)informerTick(e,.05,3);assert(!e.job);hiding=cover;
  // They never strike.
  open();e=face(spawnE('informer',60.9,60.5,'chase'));P.hp=50;run(6);assert(P.hp>=50&&!e.contact);

  /* ---- Carrying. ---- */
  open();e=spawnE('informer',61.4,60.5);faint(e);let acts=ctx();assert(acts.some(a=>a.lb==='앞잡이 업기')&&!acts.some(a=>/업어 달라기/.test(a.lb)));
  acts[0].fn();finish();assert(!EN.length&&burden('me')&&!carryFriend(P.x,P.y));
  attack();shove();assert(!P.strike&&!(P.shoveT>0)&&heard(/먼저 내려놓으세요/));P.sta=100;
  const walk=(t=2)=>{const x=P.x;IN.kx=1;IN.ky=-0;P.fa=0;fpActive=()=>false;for(let i=0;i<t/.05;i++){G.T+=.06;updPlayer(.05,.06);carryTick(.05)}IN.kx=0;return hyp(P.x-x,P.y-60.5)};
  P.run=true;const slow=walk();assert(!P.running);near(burden('me').x,P.x,.01);const c=burden('me');carryDrop(c);P.x=60.5;P.y=60.5;P.kvx=P.kvy=0;P.sta=100;const quick=walk();assert(quick>slow*1.4,'slower with a load '+slow+' '+quick);P.run=false;
  // Tied on the ground they come round and run off to tell.
  assert(c.wake>G.T);G.T=c.wake+1;carryTick(.05);assert(!G.ev.bound.length&&EN.length===1&&EN[0].job==='run'&&heard(/깨어나 달아나요/));
  // A blow makes the player let go.
  open();e=spawnE('informer',61.4,60.5);faint(e);carryTake(e,P);P.guardT=0;hurtP(spawnE('shade',61.2,60.5,'chase'));assert(!burden('me')&&G.ev.bound.length===1);
  // One neighbour who follows can be asked, others not.
  open();const [a,b]=G.ev.camp.crew=[crew(3,59.6,60.5),crew(4,60.5,61.6,'stay')];e=spawnE('informer',61.4,60.5);faint(e);
  acts=ctx();const ask=acts.filter(q=>/업어 달라기/.test(q.lb));assert.equal(ask.length,1);assert(ask[0].lb.startsWith(settlerTypes[3].name));ask[0].fn();
  assert(burden(3)&&!burden('me')&&!EN.length);P.x=70.5;for(let i=0;i<300;i++){G.T+=.06;settlersMarch(a,.05);carryTick(.05)}near(hyp(a.x-P.x,a.y-P.y),1.2,1.4);near(burden(3).x,a.x,.01);
  // Handing over, and putting down when told to stay behind.
  P.x=a.x+1;P.y=a.y;ctx().find(q=>q.lb==='내가 업기').fn();assert(burden('me')&&!burden(3));ctx().find(q=>/업어 달라기/.test(q.lb)).fn();assert(burden(3)&&!burden('me'));
  assert(orderGive(0,'stay')&&!burden(3)&&G.ev.bound.length===1);
  // Frightened neighbours let go.
  a.state='follow';a.path=[];G.ev.bound[0].by=3;a.brain.mode='flee';carryTick(.05);assert(G.ev.bound[0].by==null);
  // Talia is asked in the same way.
  G.ev.camp.crew=[];G.ev.journey={phase:'escort',npc:{x:P.x+1,y:P.y,hp:100,fa:0},trail:[],stride:0,base:{x:40,y:40},runs:0};G.ev.bound=[];e=spawnE('informer',P.x-1,P.y);faint(e);
  ctx().find(q=>/탈리아에게 업어/.test(q.lb)).fn();assert(burden('t'));delete G.ev.journey;carryTick(.05);assert(G.ev.bound[0].by==null);

  /* ---- The gaol. ---- */
  const plan=fortPlans.find(p=>p.id==='gaol');assert(plan&&plan.yard&&plan.steps.length===3&&!homesteadHouses.includes('gaol'));
  function yard(){
    newGame('d40',420);PANEL=null;G.T=DAYMIN*4+12*60;EN=[];Math.random=mulberry(5);said.length=0;G.ev.spies={day:day(),n:9,next:1e9};
    const h=BL[G.home];let cell=-1;
    for(let r=2;r<14&&cell<0;r++)for(let y=h.y0-r;y<=h.y1+r&&cell<0;y++)for(let x=h.x0-r;x<=h.x1+r;x++){
      if(!inb(x,y)||!inb(x+1,y)||homesteadPlot(I(x,y),{lv:0,id:'gaol'})||st[I(x,y)]||oid[I(x,y)]>=0||growReserved(I(x,y)))continue;
      const by=[1,-1,MW,-MW].find(d=>!solid(I(x,y)+d)&&bid[I(x,y)+d]<0&&oid[I(x,y)+d]<0);if(!by)continue;
      cell=I(x,y);P.x=(cell+by)%MW+.5;P.y=((cell+by)/MW|0)+.5;break
    }
    assert(cell>=0);return cell
  }
  const cell=yard();P.xp.carp=0;assert(/목공 1단계/.test(fortWhy(cell,plan)));P.xp.carp=1e4;assert.equal(fortWhy(cell,plan),'');
  give('hammer');give('stone',4);give('stick',4);give('plank',3);give('nails',3);WCACHE=0;
  fortUI.k=cell;fortUI.plan=fortPlans.indexOf(plan);PANEL='fort';fortBuild();if(P.act)finish();
  let o=OB[oid[cell]];assert(o&&o.t==='site'&&o.plan==='gaol');
  for(let i=0;i<3;i++){let n=0;while(!siteReady(o)&&n++<9){siteLay(o);if(P.act)finish()}siteRaise(o);finish()}
  assert(o.t==='gaol'&&Array.isArray(o.men)&&homesteadMeshId(o)==='hs:gaol/3/0/1');
  const offer=()=>{const A=[];gaolOffer(o,A);return A},say2=re=>offer().find(a=>re.test(a.lb));
  assert.equal(offer()[0].lb,'옥 · 비어 있어요');
  const lock=()=>{const e=spawnE('informer',P.x,P.y);faint(e);carryTake(e,P);say2(/가두기/).fn();finish();assert(!burden('me'))};
  lock();assert.equal(o.men.length,1);assert(fortFull(cell),'an occupied gaol is not pulled down');lock();assert.equal(o.men.length,2);
  const third=spawnE('informer',P.x,P.y);faint(third);carryTake(third,P);assert(!say2(/가득/).fn);carryDrop(burden('me'));G.ev.bound=[];
  // One meal a day each, the plainest food first. Nothing spoiled.
  P.inv=P.inv.filter(it=>IT[it.id].c!=='f');assert(!say2(/먹을 것이 없어요/).fn);give('bread',2);give('dates',2);
  const plain=gaolMeal();assert(IT[plain.id].h<=IT.bread.h);const had=cnt(plain.id);say2(/밥 주기/).fn();finish();assert.equal(cnt(plain.id),had-1);assert.equal(gaolHungry(o).length,1);
  say2(/밥 주기/).fn();finish();assert(!gaolHungry(o).length&&say2(/다 줬어요/));assert.equal(homesteadMeshId(o),'hs:gaol/3/2/1');
  const dawn=()=>{G.T=(Math.floor((G.T-360)/DAYMIN)+1)*DAYMIN+361;gaolDawn(o)};
  // One is fed, the other is not.
  const [kept,left]=o.men;dawn();assert(kept.days===1&&left.days===1);
  for(let d=0;d<2;d++){kept.fed=gaolDay();dawn()}
  assert.equal(kept.days,3);assert(heard(/마음을 열었어요/));assert.equal(left.miss,2);assert(heard(/어제 굶었어요/)&&heard(/이틀째/));assert(o.men.includes(left),'still alive');
  EN=[];kept.fed=gaolDay();dawn();assert(!o.men.includes(left)&&o.men.includes(kept));assert(EN.length===1&&EN[0].job==='run'&&hyp(EN[0].saw.x-o.x-.5,EN[0].saw.y-o.y-.5)<.1&&heard(/달아났어요/));
  // The fed one points out the guard posts and later sends a search astray.
  EN=EN.filter(e=>false);const post=spawnE('legion',30.5,30.5);post.post=-3;post.postX=30.5;post.postY=30.5;
  say2(/마음이 열렸어요/).fn();finish();assert(!o.men.length&&courierIntel()&&G.ev.orders.posts.length===1&&G.ev.spies.friend===1);
  const friend=EN.find(informer);assert(friend.friend);for(let i=0;i<80;i++)informerTick(friend,.05,3);assert(friend.job==='leave'||friend.dead);
  EN=[post];const spy=spawnE('informer',P.x+3,P.y);spy.saw={x:P.x,y:P.y};spy.job='run';informerTell(spy);
  assert(hyp(G.ev.hunted.x-P.x,G.ev.hunted.y-P.y)>20&&heard(/다른 길로 보냈어요/)&&G.ev.spies.friend===0);
  spy.saw={x:P.x,y:P.y};informerTell(spy);assert(hyp(G.ev.hunted.x-P.x,G.ev.hunted.y-P.y)<4);
  // Set free too early they run straight back.
  EN=[];lock();said.length=0;say2(/다시 알리러/).fn();finish();assert(EN[0].job==='run'&&heard(/마음이 굳어/));

  /* ---- Everything survives a save. ---- */
  EN=[];lock();o.men[0].fed=gaolDay();const hired=spawnE('rider',P.x+20,P.y,'go');if(hired.t==='rider'){hired.party={x:P.x,y:P.y,until:G.T+50};hired.hired=1}
  const runner=spawnE('informer',P.x+2,P.y);runner.saw={x:9,y:9};runner.job='run';const out=spawnE('informer',P.x-1,P.y);faint(out);
  G.ev.bound=[{x:P.x,y:P.y,fa:0,by:'me'}];saveGame();loadGame(hasSave());
  assert(burden('me'));o=OB[oid[cell]];assert(o.t==='gaol'&&o.men.length===1&&!gaolHungry(o).length);
  const r2=EN.find(e=>informer(e)&&e.job==='run'),z=EN.find(e=>e.faint>0);assert(r2&&r2.saw.x===9&&z&&informer(z));const q=EN.find(e=>e.hired);assert(!hired.hired||q&&q.party.until>G.T);
  console.log('Swords, riders, no deaths, informers, search parties, carrying and the gaol passed')
}
const cut=source.lastIndexOf('})();');
vm.runInNewContext(source.slice(0,cut)+'('+tests+')();\n})();',shell);
