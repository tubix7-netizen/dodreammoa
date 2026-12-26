// node survival/torch-smoke.cjs
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+"/game.js","utf8");
const disk=new Map(),shell={window:{},document:{getElementById(){return null}},assert,console,performance,
 setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
function run(){
  OPT.snd=0;OPT.tipDone=1;OPT.dread=1;showIntro=toast=say=hideScr=hud=()=>{};
  closePanel=()=>{PANEL=null};
  function start(seed,risk="normal",view="first",mode="d40"){
    Math.random=mulberry(seed^56);
    setup={job:'scout',trait:'plain',risk,death:'legacy',view,playMode:view==='quarter'?'adventure':'survival'};
    beginJourney(mode,seed);PANEL=null;STATE='play'
  }
  const dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
  const count=(a,at,r)=>a.filter(e=>dist(e,at)<r).length;

  function saved(){
    saveGame();assert(!window.__svSaveErr);const o=hasSave();assert(o);
    loadGame(o);sessionStart(false);PANEL=null;STATE="play"
  }
  start(5555);
  const home=G.ev.flight.home,mouth={...caveMouth()},a=caveStairs();
  const away=EN.length,rest=G.ev.flight.rest.length;
  assert(flightSealed()&&away<=3&&rest>0);
  assert.equal(selectGoal(true).title,"물고기 표식 찾기");
  const hut=passageHere(1);
  if(hut){
    P.x=hut.x;P.y=hut.y;passageUse(hut);
    assert(!P.act&&!PANEL&&inCave()&&flightSealed());
  }
  P.x=a.x;P.y=a.y;
  caveUse();assert(!P.act&&inCave()&&flightSealed());
  assert.equal(countryCell(G.ev.pin),countryCell(FISH_STONE));
  saved();assert(flightSealed()&&EN.length===away&&G.ev.flight.rest.length===rest);
  assert.deepEqual(caveMouth(),mouth);
  P.x=FISH_STONE.x;P.y=FISH_STONE.y;
  lampToggle();flightFindRing();
  assert(caveDark()&&flightSealed());
  const mark=countryCell(FISH_STONE);
  P.x-=2;
  st[mark-1]=TWALL;lampToggle();flightFindRing();assert(flightSealed());
  st[mark-1]=0;flightFindRing();assert(!flightSealed()&&G.ev.flight.ring&&!G.ev.pin);
  assert.equal(P.inv.filter(i=>i.id==="torch").length,2);
  assert.equal(countryCell(flightGoal()),countryCell(a));
  saved();flightFindRing();
  assert(!flightSealed()&&G.ev.flight.ring&&P.inv.filter(i=>i.id==="torch").length===2);
  P.x=a.x;P.y=a.y;
  for(let i=0;i<12;i++){findCtx();flightFindRing()}
  assert(inCave()&&!P.act);
  caveUse();assert(P.act&&P.act.unseal);
  cancelAct();assert(inCave()&&G.ev.flight.ring);
  caveUse();assert(P.act);
  for(let i=0;i<42&&inCave();i++)updPlayer(.05,GMS*.05);
  assert(!inCave()&&G.ev.flight.left);
  assert.equal(countryCell(P),countryCell(mouth));
  assert(!townAt(P.x,P.y)&&!hamletAt(P.x,P.y)&&count(EN,P,FLIGHT_BUFFER)===0);
  assert(journeyRoute(countryCell(P),countryCell(home),false));
  const before=EN.length;
  for(const h of [0,3]){G.T=DAYMIN+60*h;onHour(h,2);assert.equal(EN.length,before)}
  saved();assert.equal(EN.length,before);assert.equal(G.ev.flight.rest.length,rest);
  G.T=DAYMIN+60*21;flightWake();
  assert(!G.ev.flight.rest&&EN.length>before&&count(EN,P,FLIGHT_BUFFER)===0);
  const awake=EN.length;flightWake();assert.equal(EN.length,awake);
  caveEnter(false);assert(!flightGallery()&&EN.length>away);
  const deep=EN.length;saved();assert.equal(EN.length,deep);
  console.log("Locked side route, dark and occluded marks, one-time find, manual ascent, quiet landing and later return passed.");

  start(3,"story","quarter");assert(inCave()&&flightSealed());
  const torch=P.eq.off;rmInst(torch);P.lampOn=false;
  assert(!handLight()&&flightEmber());
  caveLightAction();assert(torchBurns()&&P.eq.off.c===35&&!flightEmber());
  saved();assert(!flightEmber()&&torchBurns()&&P.eq.off.c===35);
  G.T=DAYMIN+370;assert(!firstSolitude()&&flightGoal().title==="물고기 표식 찾기");
  // A pre-update save in the cave is still at its old spot. Do not send
  // it back into the depths for a key that had never existed in that game.
  start(5555);P.x=32.5;P.y=71.5;
  let f=G.ev.flight;delete f.rest;delete f.gallery;delete G.ev.cave.rural;
  G.ev.cave.mouth={x:47.5,y:24.5};saved();
  assert(inCave()&&P.x===32.5&&P.y===71.5&&!flightSealed()&&G.ev.cave.rural);
  assert(!townAt(caveMouth().x,caveMouth().y));
  // A later save retains its explored entrance.
  G.T=DAYMIN*2+730;delete G.ev.cave.rural;G.ev.cave.mouth={x:47.5,y:24.5};saved();
  assert.equal(caveMouth().x,47.5);assert.equal(caveMouth().y,24.5);
  console.log("Last ember, guide after dawn and legacy slot migration passed.");

  start(7);
  // Occupy part of each 9x9 clearing without blocking the paths.
  const oldLots=bid.slice();
  for(let y=4;y<MH;y+=7)for(let x=4;x<MW;x+=7)bid[I(x,y)]=G.home;
  const path=flightSpot(countryCell(G.ev.flight.home),false,true);
  assert(path&&path.site==="성 밖 샛길"&&!townAt(path.x,path.y)&&!hamletAt(path.x,path.y));
  assert(journeyRoute(countryCell(G.ev.flight.home),countryCell(path),false));
  bid.set(oldLots);
  const fire=P.eq.off,oil=give("lamp",1);
  for(let j=35;j<57;j++)for(let i=41;i<74;i++){
    const k=I(i,j);st[k]=bhp[k]=0;fl[k]=DIRT;bid[k]=oid[k]=-1
  }
  const heard=[];
  foleyPlay=(name,...args)=>heard.push(name);
  function arena(t,range=6){
    EN=[];FX=[];NZ=[];P.x=49.5;P.y=47.5;P.fa=0;P.hp=P.sta=100;P.bleed=P.guardT=P.hurtT=P.grabT=0;
    P.lampOn=true;P.eq.off=fire;fire.c=100;G.T=21*60;
    const e=spawnE(t,P.x+range,P.y,'chase');
    e.fa=Math.PI;e.aw=e.seen=e.al=1;e.cd=0;e.tx=P.x;e.ty=P.y;
    heard.length=0;
    return e
  }
  function step(e,dt){
    G.T+=dt*GMS;updE(e,dt,dist(e,P));walkCycle(e,gaitFor(e),e.t,e.x-e._x,e.y-e._y,dt,true);
    assert(!hitsSolid(e.x,e.y,ET[e.t].r));
  }
  let gap=99,n=0;
  for(const view of ['first','third','quarter'])for(const hz of [15,20,30,60,120])for(const type of ["runner","shade","whisper","brute"]){
    profile().view=view;profile().playMode=view==="quarter"?"adventure":"survival";
    const e=arena(type),dt=1/hz;
    for(let i=0;i<4*hz;i++){
      step(e,dt);gap=Math.min(gap,dist(e,P));
      assert(dist(e,P)>=FIRE_GAP-.001&&!e.contact&&!e.grab&&P.hp===100,'torch breached '+[view,hz,type]);
    }
    assert(e.fireWait>0&&!e.bolt&&heard.filter(id=>id==="recoil").length===1);
    assert.equal(stairFollows(e),0);
    lampToggle();assert(!torchBurns());
    for(let i=0;i<hz*.5;i++)step(e,dt);
    assert(P.hp===100&&e.douse>0&&heard.includes("rasp"));
    for(let i=0;i<hz*3&&P.hp===100;i++)step(e,dt);
    assert(P.hp<100,"no pursuit after dousing "+[view,hz,type]);
    n++;
  }
  console.log(n,"camera/rate/enemy combinations, closest approach",gap.toFixed(2));

  profile().view="first";profile().playMode="survival";
  let e=arena("runner",4.5);
  P.lampOn=false;
  for(let i=0;i<30&&!e.bolt?.speed;i++)step(e,.025);
  assert(e.bolt?.speed);lampToggle();
  for(let i=0;i<50;i++)step(e,.025);
  assert(!e.bolt&&e.fireWait&&dist(e,P)>=FIRE_GAP&&P.hp===100);
  e=arena('shade',.84);P.lampOn=false;
  e.grab=P.grabT=1;e.wind=.02;e.contact={x:e.x,y:e.y,a:e.fa,r:1.1,half:.38};
  lampToggle();assert(!e.grab&&!P.grabT&&!e.contact&&!e.wind);
  for(let i=0;i<30;i++)step(e,.05);
  assert(dist(e,P)>FIRE_GAP&&P.hp===100);
  e=arena('shade',2);st[I(50,47)]=WALL;
  step(e,.04);assert(!e.fireWait);st[I(50,47)]=0;
  e=arena('brute',1);st[I(51,47)]=WALL;
  for(let i=0;i<50;i++)step(e,.04);
  assert(P.hp===100&&dist(e,P)>2.2);st[I(51,47)]=0;
  for(const t of ['legion','rider']){
    e=arena(t,2.36);assert(!blackHorde(e));
    for(let i=0;i<130&&P.hp===100;i++)step(e,.03);
    assert(P.hp<100&&!e.fireWait,"Roman stopped "+t)
  }
  for(const mode of ["lamp","off","burned","unequipped"]){
    e=arena("shade",2.53);
    if(mode==="lamp")P.eq.off=oil;
    if(mode==="off")P.lampOn=false;
    if(mode==="burned")fire.c=0;
    if(mode==="unequipped")P.eq.off=null;
    assert(!torchBurns());
    for(let i=0;i<130&&P.hp===100;i++)step(e,.03);
    assert(P.hp<100&&!e.fireWait,"protected by "+mode)
  }
  e=arena("shade",3.46);
  for(let i=0;i<160;i++)step(e,.05);
  assert(e.fireWait>7&&dist(e,P)>nightReach(lightR())&&threatLevel().chase<.2);
  lampToggle();step(e,.05);assert(e.douse>0);
  lampToggle();for(let i=0;i<80;i++)step(e,.05);
  assert(P.hp===100&&dist(e,P)>FIRE_GAP);
  e=arena("runner",1.55);OPT.dread=0;for(let i=0;i<80;i++)step(e,.03);
  assert(!heard.includes("recoil")&&P.hp===100&&dist(e,P)>FIRE_GAP);
  let html='';$s=()=>({dataset:{}});setHtml=(id,h)=>{if(id==='svstl')html=h};
  pursuitHud();assert(html.includes('횃불로 저지')&&html.includes('100%'));
  const l=spawnE('legion',P.x-3,P.y,'chase');l.seen=1;
  pursuitHud();assert(html.includes('추격 중')&&html.includes('1명에게 발각')&&!html.includes('횃불로 저지'));
  console.log("Mid-rush relight, grab release, walls, corners, legion, rider, lantern, fuel, off-hand and reduced scare mode passed.");
}
vm.createContext(shell);vm.runInContext(code.replace('\nwindow.__sv=',()=> '\n('+run.toString()+')();\nwindow.__sv='),shell);
