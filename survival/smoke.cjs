/* Run with node survival/smoke.cjs. Only the simulation is exercised here.
   Inject the tests inside the closure so no extra runtime API is needed. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const saves = new Map();
const source = fs.readFileSync(path.join(__dirname, "game.js"), "utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
// A second function of the same name silently replaces the first one.
const named = [...source.matchAll(/^(?:function|var) (\w+)[(=]/gm)].map(m => m[1]);
assert.deepEqual(named.filter((n, i) => named.indexOf(n) !== i), []);
const dom = {window: {}, document: {getElementById(){return null}}, performance, assert, console,
  localStorage: {getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
  setTimeout(){},clearTimeout(){}};
function tests(){
  function testFreshStart(){
    const old=["dm-surv-v1","dm-surv-v1-previous","dm-surv-rec","dm-surv-opt"];
    const keep=["other-game","offline-surv-v1","dm-surv-v1-extra"];
    function seedOld(){
      const save=JSON.stringify({v:1,g:{},p:{},mode:"d40"});
      [save,save,'{"outcomes":{"escape":2}}','{"tipDone":1}'].forEach((data,i)=>localStorage.setItem(old[i],data));
    }
    keep.forEach(k=>localStorage.setItem(k,"keep"));seedOld();
    assert(!hasSave()&&!slotRead(2)&&!endlessOpen());
    removeLegacySaves();
    old.forEach(k=>assert.equal(localStorage.getItem(k),null));
    const current=[slotKey(1),slotKey(2),slotKey(3),SLOT_ROOT,SLOT_ROOT+"-previous",RKEY,OKEY];
    current.forEach((k,i)=>localStorage.setItem(k,"new"+i));
    seedOld(); // A stale browser tab writes the old keys again.
    removeLegacySaves();removeLegacySaves();
    old.forEach(k=>assert.equal(localStorage.getItem(k),null));
    current.forEach((k,i)=>assert.equal(localStorage.getItem(k),"new"+i));
    keep.forEach(k=>assert.equal(localStorage.getItem(k),"keep"));
    current.concat(keep).forEach(k=>localStorage.removeItem(k));
    console.log("Legacy reset, stale tabs, new slots and unrelated game data passed");
  }
  testFreshStart();
  // The start of earlier versions: everybody waits from the first morning on.
  // Older saves still look like this.
  function oldNeighbours(){
    G.ev.journeyDay=0;delete G.ev.guestDay;journeyStart(true);if(!G.ev.journey){G.ev.journeyDay=0;journeyStart(false)}
    G.ev.camp=null;settlersStart(false);G.ev.camp.crew.unshift(G.ev.camp.crew.splice(G.seed%3,1)[0]);G.ev.camp.arrivals=G.ev.camp.crew.splice(1);G.ev.camp.nextArrival=11;saveGame()
  }
  showIntro=toast=say=()=>{};
  newGame("d40");assert(!G.ev.journey&&!G.ev.camp.crew.length&&G.ev.journeyDay>1,"nobody is met on the first day");
  const begin=newGame;newGame=(mode,seed)=>{begin(mode,seed);if(G)oldNeighbours()};
  Math.random=mulberry(1219);
  OPT.snd=0;OPT.tipDone=1;
  for(let n=0;n<30;n++){
    if(!turn(n))continue;
    const mode=['d7','d40','inf'][n%3];
    newGame(mode);
    const sv=hasSave();
    assert.equal(sv.mode,mode);
    assert.equal(sv.g.ev.journey.phase,'call');
    assert(journeyPath().length);
    // A save written before the quest existed should attach the new optional quest.
    delete sv.g.ev.journey;
    loadGame(sv);
    sessionStart(false);
    assert.equal(P.eq.main,null);assert.equal(weapon().dmg,0);
    assert.equal(G.ev.journey.phase,'call');
    assert.equal(P.x,sv.p.x);
    assert.equal(EN.length,sv.en.length);
    give('pack',1);give('belt',1);
    assert.equal(waterCont().length,1);
    const j=G.ev.journey;
    P.x=j.npc.x;P.y=j.npc.y;
    journeyRescue(j,!!(n%2));
    assert.equal(j.phase,'escort');
    P.x=j.npc.x=j.base.x;P.y=j.npc.y=j.base.y;
    journeyTick(.04);assert.equal(j.phase,'seek');
    assert(cnt('hammer')&&cnt('staff'));
    for(let i=0;i<7;i++){
      assert(journeyPath().length);
      const last=journeyPath().at(-1);
      P.x=last.x;P.y=last.y;
      assert(journeyNear(j.target));
      journeyCollectCache(j,!!(i%2));assert(P.act);
      const act=P.act;P.act=null;act.fn();
      assert.equal(j.load,i%2+1);
      assert.equal(j.phase,'bring');
      P.x=j.base.x;P.y=j.base.y;journeyTick(.04);
      assert.equal(j.phase,'hold');
      assert.equal(j.runs,i+1);
      G.T=j.next;journeyTick(.04);
    }
    saveGame();loadGame(hasSave());sessionStart(false);
    assert.equal(G.ev.journey.runs,7);
    assert.equal(G.ev.journey.phase,'seek');
  }
function reset(mode,weapon="stick"){
  st.fill(0);fl.fill(0);bid.fill(-1);bhp.fill(0);oid.fill(-1);BL=[];OB=[];G=newG(4,mode||'d7');P=newPlayer(50.5,50.5);EN=[];NZ=[];FX=[];GI=[];P.fa=0;P.eq.main=give(weapon,1);IN.kx=IN.ky=IN.jx=IN.jy=0;ATKH=false;computeVis();PFT=0;
}
function ticks(t,dt=1/60){
  let n=Math.round(t/dt);for(let i=0;i<n;i++)update(dt);
}
function duel(dist=1.3,dt=1/60){
  // The last of their strength: a full chain ends it for good.
  reset();let e=spawnE("shade",P.x+dist,P.y,"chase");e.fa=Math.PI;e.hp=30;e.up=1;computeVis();
  ATKH=true;attack();ticks(1.25,dt);ATKH=false;ticks(.67,dt);
  if(e.hp>0)console.log(e,P,G.stats);
  assert(e.dead);assert.equal(G.stats.kills,1);assert.equal(P.hp,100);assert.equal(P.combo,3);assert.equal(FX.length,0)
}
for(let dt of [.05,1/60,1/120])for(let d of [.8,1.3,1.6,1.83])duel(d,dt);
reset();let enemy=spawnE('shade',P.x+1.3,P.y,'wander');enemy.fa=0;enemy.hp=30;enemy.up=1;P.sneak=true;attack();ticks(.25);assert(enemy.dead);assert.equal(enemy.hitKind,"sneak");
reset();enemy=spawnE("shade",P.x+.8,P.y,'chase');enemy.wind=.35;enemy.windMax=.4;enemy.aim=Math.PI;shove();ticks(.25);assert(enemy.fall>0);assert.equal(P.hp,100);
reset('d7','bow');give("arrow",3);enemy=spawnE("shade",P.x+4.8,P.y,"chase");enemy.fa=Math.PI;enemy.stun=9;attack();assert(!SHOT&&cnt('arrow')===3);ATKH=true;attack();assert(SHOT&&SHOT.foe===enemy&&cnt('arrow')===3);for(let i=0;i<200&&SHOT.p<1;i++)fightTick(.05);ATKH=false;assert(shotUp("key"));ticks(.7,.05);assert(enemy.hp<ET.shade.hp);assert.equal(cnt('arrow'),2);ticks(.7);assert.equal(FX.length,0);
reset("d7","bow");give("arrow",3);enemy=spawnE("shade",P.x+4.8,P.y,"chase");enemy.fa=Math.PI;st[I(52,50)]=WALL;ATKH=true;attack();ticks(.7,.05);assert(SHOT&&!SHOT.foe);ATKH=false;assert(!shotUp("key"));assert.equal(enemy.hp,ET.shade.hp);assert.equal(cnt('arrow'),3);
reset();st[I(51,50)]=WIN;enemy=spawnE('shade',52.3,50.5,'chase');P.x=50.7;attack();ticks(.22);assert.equal(enemy.hp,ET.shade.hp);
reset();IN.kx=1;ticks(1);assert(Math.abs(hyp(P.x-50.5,P.y-50.5)-2.28)<1e-3);P.run=true;ticks(1);assert(P.running);assert(P.sta<90);P.sneak=true;P.run=false;ticks(.5);assert(!P.running);
reset();st[I(51,50)]=WALL;P.x=50.71;P.y=50.87;IN.kx=.8944;IN.ky=.4472;ticks(.65);assert(P.x>51.5);
reset();P.sneak=true;enemy=spawnE('shade',P.x+4,P.y,'wander');enemy.fa=0;noise(P.x,P.y,5);hearNoise();assert.equal(enemy.s,'go');
reset();P.sneak=true;st[I(52,50)]=WALL;enemy=spawnE('shade',P.x+4,P.y,'wander');enemy.fa=0;noise(P.x,P.y,5);hearNoise();assert.equal(enemy.s,'wander');
reset();enemy=spawnE('shade',P.x+2,P.y,'chase');enemy.fa=Math.PI;enemy.lk=0;ticks(.5);assert(enemy.seen);st[I(51,50)]=WALL;IN.kx=-1;ticks(2);assert.equal(enemy.seen,0);
reset();enemy=spawnE('shade',P.x+.8,P.y,'chase');enemy.fa=Math.PI;enemy.lk=enemy.cd=0;ticks(.8);assert(P.hp<100);
console.log('all combat checks passed');
  reset();
  st[I(51,50)]=DOOR;st[I(51,49)]=WALL;st[I(51,51)]=WALL;
  walkTo(53.5,50.5);ticks(.5);assert(P.x<51);
  st[I(51,50)]=DOORO;doorChanged();walkTo(53.5,50.5);ticks(1.8);
  assert(Math.abs(P.x-53.5)<.16);
  assert.equal(ATKH,false);
  // A glancing blow on the jamb must not open the door.
  reset();P.y=49.92;IN.kx=.8944;IN.ky=.4472;
  st[I(51,49)]=st[I(51,51)]=WALL;st[I(51,50)]=DOOR;
  ticks(.5);assert(P.x<51);assert.equal(st[I(51,50)],DOOR);
  st[I(51,50)]=DOORO;doorChanged();ticks(.84);assert(P.x>52);assert(!hitsSolid(P.x,P.y,.238));
  console.log("Save, rescue, resupply and walking checks passed");
  // Profiles, controls and district state must survive a round trip in all modes.
  Math.random=mulberry(2004);
  for(const job of Object.keys(origins)){
    setup={job,risk:"normal",trait:"strong",death:"legacy"};
    newGame("inf");
    assert.equal(P.hot.filter(Boolean).length,new Set(P.hot.filter(Boolean)).size);
    assert.equal(G.ev.districts.sites.length,6);
    assert.equal(cnt("stone"),0);
    assert.equal(P.eq.main,null);assert.equal(P.eq.off,null);
    assert(!P.inv.some(it=>IT[it.id].c==="w"));
    assert(!P.hot.some(id=>id&&IT[id].c==="w"));
    assert.equal(G.ev.camp.crew.length,1);assert.equal(G.ev.camp.arrivals.length,2);
    assert(!armedForStrike());
    if(job==="medic")assert.equal(cnt("bandage"),3);
    assert(Object.entries(P.eq).every(([slot,it])=>it===null));
    assert(OB.some(o=>o.b===G.home&&o.inv&&o.inv.some(it=>it.id==="tunic")));
    if(job==="scout")assert.equal(cnt("fig"),3);
    if(job==="carpenter")assert.equal(skill("carp"),2);
    const start=I(P.x|0,P.y|0);
    for(const site of G.ev.districts.sites)assert(journeyRoute(start,districtCell(site),true));
    G.ev.districts.sites[0].read=true;
    G.ev.pin={x:15.5,y:16.5,label:"나의 표식"};
    saveGame();loadGame(hasSave());sessionStart(false);
    assert(profession(job));assert(trait("strong"));assert.equal(districtCount(),1);
    assert.equal(selectGoal().title,"나의 표식");
    EN=[];PANEL="bag";const time=G.T;
    tickWorld(.05);assert(Math.abs(G.T-time-.01*GMS)<.0001);
    profile().risk="story";const stopped=G.T;tickWorld(.05);assert.equal(G.T,stopped);
    profile().risk="hard";tickWorld(.05);assert(Math.abs(G.T-stopped-.05*GMS)<.0001);
    closePanel();
  }
  // Simulate reloading the title after death. The fallen survivor's pack
  // exists once, retains item condition and stays in the existing settlement.
  const originalSeed=G.seed,oldPack=packI(P.inv);
  die("검은 무리");assert(hasSave().g.ev.fallen);
  hideScr=()=>{};contGame();assert.equal(G.seed,originalSeed);
  assert.equal(G.ev.packs.length,1);assert.deepEqual(G.ev.packs[0].items,oldPack);
  assert.equal(P.hp,100);assert.deepEqual(P.inv,[]);assert.equal(P.eq.back,null);assert(!armedForStrike());assert.equal(medCount(),0);
  saveGame();loadGame(hasSave());sessionStart(false);
  assert.equal(G.ev.packs.length,1);assert.equal(profile().deaths,1);
  profile().death="last";die("상처");assert.equal(hasSave(),null);
  reset();
  // A report sends nearby enemies to the reported location, never a moving target.
  const scout=spawnE("shade",53,50,"chase"),other=spawnE("shade",54,50,"wander");
  scout.tx=50;scout.ty=50;hordeAlert(scout);P.x=47;
  assert.equal(other.s,"go");assert.equal(other.tx,50);
  EN=[];waitToggle();assert.equal(waitSpeed,4);
  spawnE("shade",48,50,"chase");tickWorld(.018);assert.equal(waitSpeed,1);
  reset();
  function complete(){
    const a=P.act;assert(a);P.act=null;a.fn();
  }
  P.bleed=2;assert.equal(medCount(),2);
  give("bandage",1);medCare(2,"bandage");cancelAct();assert.equal(cnt("bandage"),1);
  medCare(2,"bandage");complete();assert.equal(P.bleed,1);medCure();assert.equal(medCount(),0);
  G.wx={k:"rain"};climateTick(1,220);assert(climateState().wet>60);
  growCell=I(51,50);give("barley",1);growJob("barley");cancelAct();assert.equal(cnt("barley"),1);
  growJob("barley");complete();assert(growReserved(growCell));assert.equal(cnt("barley"),0);
  assert(fortWhy(growCell,fortPlans[0]));
  G.T+=1250;growTick(1,1250);assert(G.ev.grow[growCell].ripe);
  growJob("pick");complete();assert.equal(cnt("barley"),6);assert(!growReserved(growCell));
  const stack={id:"plank",n:100},plan=lootPlan([stack],false);
  assert(plan.left>0&&plan.n+plan.left===100);assert.equal(stack.n,100);
  assert.equal(window.__svErr,undefined);assert.equal(window.__svSaveErr,undefined);
  console.log("Profiles, districts, legacy, AI, time, wounds, weather, crops and carry limits passed");
  // Carrying a weapon is not enough. Primary and secondary inputs are
  // non-lethal without a weapon in the main hand, even on a downed foe.
  for(const offhand of [null,"lamp","shield"]){
    reset();const stick=P.eq.main;unEq(stick);
    if(offhand)P.eq.off=give(offhand);
    let e=spawnE("shade",P.x+.85,P.y,"chase");e.wind=.25;computeVis();
    attack(e.x,e.y);assert(P.shoveT>0&&e.fall>0);
    ATKH=true;ticks(1.1);ATKH=false;
    e.fall=1.3;P.shoveCd=0;shove();ticks(.32);attack(e.x,e.y,e);ticks(.27);
    assert.equal(e.hp,ET.shade.hp);assert.equal(G.stats.kills,0);assert(!P.strike);
    P.eq.main=stick;assert(armedForStrike());
  }
  reset();enemy=spawnE("shade",P.x+.85,P.y,"chase");computeVis();
  attack();unEq(P.eq.main);ticks(.2);assert.equal(enemy.hp,ET.shade.hp);
  // Each testimony must be reachable. The surface and cave are persistent
  // across a single save, even if that save was made deep underground.
  function moveToTile(p){
    P.x=p.x;P.y=p.y;P.act=null;P.grabT=0;P.hurtT=0;computeVis();findCtx()
  }
  function finishTask(){
    const action=P.act;assert(action);P.act=null;action.fn()
  }
  setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
  for(let n=0;n<6;n++){
    newGame("d7");
    const c=codexState(),from=I(P.x|0,P.y|0);
    assert.equal(c.sites.length,3);assert.equal(c.found,0);assert(!c.placed);
    assert.equal(new Set(c.sites.map(p=>I(p.x|0,p.y|0))).size,3);
    for(const p of c.sites.concat([caveMouth(),harbourSpot()])){
      assert(!solidXY(p.x|0,p.y|0));assert(journeyRoute(from,I(p.x|0,p.y|0),false))
    }
    const shirt=give("tunic");equipIt(shirt);assert.equal(defK(),.05);
    assert(!fullArmor());equipIt(shirt);assert.equal(P.eq.body,null);
    for(let i=0;i<3;i++){
      moveToTile(c.sites[i]);assert(CTX[0].lb.startsWith("증언 줍기"));
      CTX[0].fn();finishTask();assert.equal(codexCount(c),i+1);
    }
    moveToTile(c.home);codexLeave();assert(!P.act);
    const surface=st.slice();
    caveEnter(false);assert(inCave());assert(!EN.some(e=>e.t==="legion"));
    const target=caveRelic(),stairs=caveStairs();
    assert(journeyRoute(I(stairs.x|0,stairs.y|0),I(target.x|0,target.y|0),false));
    moveToTile(target);assert(codexHere(3));CTX[0].fn();finishTask();
    assert.equal(c.found,15);
    loadGame(hasSave());sessionStart(false);assert(inCave());
    assert.equal(codexCount(codexState()),4);assert.equal(P.x,target.x);
    caveLeave();assert(!inCave());assert.deepEqual(st,surface);
    moveToTile(c.home);assert(!keyPerk('gospel'));codexLeave();
    assert(P.act,'four testimonies are sufficient at home');finishTask();
    assert(codexState().placed);saveGame();loadGame(hasSave());sessionStart(false);
    assert(codexState().placed);
  }
  function deadline(){
    assert(!keyPerk("survive"),"deadline needs no crafted lamp");
    EN=EN.filter(e=>e.post<0);G.T=MODES[G.mode].days*DAYMIN+T0-.01;
    G.lh=G.T/60|0;update(1/60);assert.equal(G.over,2);
  }
  assert.equal(completedRuns({clear:{d7:1},outcomes:{gospel:1}}),1);
  assert.equal(completedRuns({clear:{d40:1},outcomes:{survive:1,escape:1}}),2);
  assert.equal(completedRuns({outcomes:{escape:2}}),2);
  assert.equal(completedRuns(),0);assert(!modeAllowed("inf")&&modeAllowed("d40")&&!modeAllowed("d7"));
  deadline();assert.equal(codexState().result,"gospel");
  assert.equal(completedRuns(),1);goEndless();assert.equal(G.mode,"d7");
  ending();assert.equal(completedRuns(),1);assert(!endlessOpen());
  newGame("d40");codexState().found=5;deadline();assert.equal(codexState().result,"survive");
  assert.equal(completedRuns(),2);assert(modeAllowed("inf"));
  const watch=EN.filter(e=>e.post<0&&!e.dead);
  goEndless();assert.equal(G.mode,"inf");assert(!G.over);
  assert(watch.length&&watch.every(e=>EN.includes(e)));
  beginJourney("inf",123);assert.equal(G.mode,"inf");moveToTile(harbourSpot());
  // The wharf is empty until seven tenths of the journey have been lived through.
  assert(!shipIn()&&sailDay()===29);codexBoard();assert.notEqual(PANEL,"embark");
  PANEL="embark";codexCastOff();assert(!P.act&&!codexState().result&&!G.over);
  G.T=(sailDay()-1)*DAYMIN+8*60;assert(shipIn()&&day()===29);
  PANEL="embark";codexCastOff();assert(!P.act&&!G.over);
  G.ev.voyage.sites.forEach((p,i)=>{moveToTile(p);voyageFind(i);finishTask()});
  give("matzo",2);give("bottle",1,{c:2});moveToTile(harbourSpot());
  assert(!keyPerk("escape")&&voyageLoad().ready,"the stamped document only increases capacity");
  PANEL="embark";codexCastOff();finishTask();assert.equal(codexState().result,"escape");
  assert.equal(hasSave().g.ev.testimony.result,"escape");
  for(const key of ["gospel","survive","escape"])assert.equal(getRec().outcomes[key],1);
  assert.equal(completedRuns(),3);
  console.log("Cave, clothing, testimony, deadlines, ship and three ending records passed");

  newGame("d7");EN=[];
  assert.deepEqual([MW,MH],LAND===2?[LANDW,LANDH]:[200,196]);assert(countryActive());
  const town=BL.filter(b=>b.x0>TX0&&b.x1<TX1&&b.y0>TY0&&b.y1<TY1);
  assert(!town.includes(BL[G.home]));
  for(const a of town)for(const b of town)if(a.id<b.id){
    const gap=Math.max(a.x0-b.x1,b.x0-a.x1,a.y0-b.y1,b.y0-a.y1)-1;
    assert(gap>=3,"narrow street between "+a.id+" and "+b.id);
  }
  const stops=WAYPOINTS.map(p=>{
    const path=journeyRoute(countryCell(P),countryCell(p),false);
    assert(path?.length,p.n);assert(!solid(countryCell(path.at(-1))));
    return path.at(-1);
  });
  moveToTile(stops[1]);trailAction(1);
  const lamb=G.ev.trails.lamb;
  assert.equal(countryCell(G.ev.pin),countryCell(lamb));
  moveToTile(lamb);trailAction(3);finishTask();assert(lamb.follow);
  // Round-trip an escort after switching to the previous generation's map size.
  saveGame();sizeWorld({g:{ev:{}}});assert.deepEqual([MW,MH],[100,100]);
  loadGame(hasSave());sessionStart(false);
  const tr=G.ev.trails;
  assert(countryActive()&&tr.lamb.follow);assert.equal(countryCell(P),countryCell(tr.lamb));
  const homeward=journeyRoute(countryCell(tr.lamb),countryCell(WAYPOINTS[1]),false);
  assert(homeward?.length);
  for(const step of homeward){
    moveToTile(step);
    for(let j=0;j<10;j++){G.T+=GMS*.05;trailTick(.05)}
  }
  assert.equal(tr.done,2);assert(!tr.lamb.follow);
  moveToTile(stops[2]);trailAction(2);assert(!P.act&&!tr.lit);
  moveToTile(stops[0]);trailFinish(0); // The grape press itself uses the DOM.
  moveToTile(stops[2]);trailAction(2);finishTask();assert(tr.lit>0);
  moveToTile(stops[0]);trailTick(.05);assert(!tr.lit&&!trailDone(tr,2));
  moveToTile(stops[2]);trailAction(2);finishTask();
  for(let j=0;j<481;j++)trailTick(.05);
  assert.equal(tr.done,7);assert(!tr.lit);
  loadGame(hasSave());sessionStart(false);assert.equal(G.ev.trails.done,7);
  const chest=OB.find(o=>o.b===G.home&&o.t==="chest");
  const supplies=()=>chest.inv.reduce((n,it)=>n+(it.n||1),0);
  const before=supplies();G.T+=DAYMIN;trailTick(.05);
  const after=supplies();assert(after>before);trailTick(.05);assert.equal(supplies(),after);
  console.log("Wide streets, countryside routes, lamb escort, beacon and daily gifts passed");

  // Reusing a seed replays the map and opening conditions, not later decisions.
  function startLayout(seed){
    newGame("d7",seed);
    assert.equal(G.seed,seed);
    const plan=countryPlan(seed),cart=OB[oid[countryCell(plan)]];
    assert(cart&&cart.inv.some(i=>i.id===plan.gear[0][0]));
    assert(journeyRoute(countryCell(P),countryCell(plan),false));
    return JSON.stringify([BL,OB,G.ev.waterDay,G.ev.rainHour,G.ev.watchGate,
      G.ev.trails.lamb,EN.map(e=>[e.t,e.x,e.y])]);
  }
  const firstLayout=startLayout(0);
  assert.notEqual(startLayout(4294967295),firstLayout);
  assert(startLayout(0)===firstLayout);
  const basket=OB.find(o=>o.basket);
  assert(basket&&bid[countryCell(basket)]<0&&!basket.w);
  G.T=G.ev.rainHour*60;onHour(G.ev.rainHour,1);
  assert.equal(wxK(),"rain");
  rainCatch(18);assert.equal(basket.w,1);
  rainCatch(180);assert.equal(basket.w,5);
  saveGame();loadGame(hasSave());sessionStart(false);
  assert.equal(OB.find(o=>o.basket).w,5);

  // All wells change together at 06:00. Legacy saves have no contamination date.
  newGame("d40",1234);assert.equal(G.seed,1234);
  const waterDay=G.ev.waterDay,wells=OB.filter(o=>o.t==="well"&&!o.dry);
  assert(Number.isInteger(waterDay)&&waterDay>=5&&waterDay<=8);assert(wells.length>0);
  const onset=(waterDay-1)*DAYMIN+360;
  G.T=onset+DAYMIN;delete G.ev.waterDay;assert(!wellPoisoned());
  G.ev.waterDay=waterDay;
  for(const w of wells){
    const [dx,dy]=D8.slice(0,4).find(([x,y])=>!solidXY(w.x+x,w.y+y));
    moveToTile({x:w.x+dx+.5,y:w.y+dy+.5});
    G.T=onset-1;assert(!wellPoisoned());assert.equal(provisionSource(w).bad,0);
    G.T=onset;assert(wellPoisoned());assert.equal(provisionSource(w).bad,2);
  }
  const well=wells.at(-1),clean=waterCont()[0],murky=give("skin",1,{c:1,bad:1});
  clean.c=1;give("skin",2);P.thi=10;
  for(const mode of ["drink","both"]){
    provisionFill(well,mode);assert(!P.act);assert.equal(P.thi,10);
  }
  provisionFill(well,"fill");finishTask();
  assert.equal(clean.c,1);assert(!clean.bad);assert.equal(murky.c,1);assert.equal(murky.bad,1);
  rmInst(clean);rmInst(murky);
  const skins=waterCont();
  assert.equal(skins.length,2);
  assert(skins.every(it=>it.bad===2&&it.c===IT.skin.cap));
  assert.deepEqual(unpackI(packI(skins)),skins);
  drinkIt(skins[0],true);
  PANEL="provisionWarning";provisionWarningItem=skins[1];provisionAct("provRisk");
  provisionState().auto=true;provisionTick(.05,.2);
  assert.equal(P.thi,10);assert(skins.every(it=>it.c===IT.skin.cap));
  // Supply only the DOM mount, so the real menu sets the source and action state.
  const getNode=document.getElementById,panel={};
  document.getElementById=id=>id==="svpan"?panel:null;
  try{
    const filters=cnt("purifier");
    give("purifier",1);provisionOpen(well);
    assert(panel.innerHTML.includes('data-k="filter"'));
    assert(provisionAct("provDo",null,"filter"));finishTask();
    assert.equal(cnt("purifier"),filters);
    assert.equal(skins.filter(it=>!it.bad&&it.c===IT.skin.cap).length,1);
    assert.equal(skins.filter(it=>it.bad===2&&it.c===IT.skin.cap).length,1);
  }finally{document.getElementById=getNode;closePanel()}
  console.log("Well contamination, separate water supplies, drink safety and filtering passed");

  function testChronicle(){
    // Check the draw order separately for the two decks. Searches use fixed windows.
    const primary=[...townList,...skyList].filter(x=>x.id!=="search");
    const calendars=new Set(),seenIds=new Set();
    for(let seed=0;seed<100;seed++){
      const searches=[],events=[],jobs=[];
      for(let d=1;d<=40;d++){
        const {active,errand}=chroniclePlan(seed,d);
        if(d===1){assert.equal(active.id,"rest");assert(errand)}
        for(const e of [active,errand]){
          if(!e)continue;
          assert.equal(Math.floor(e.start/DAYMIN)+1,d);
          assert(e.end>e.start&&Number.isInteger(e.seed));
          assert.equal(e.rank,Math.floor((d-1)/8));
          if(e.id==="search"){
            assert(e===active&&d>=(searches.at(-1)||0)+4);searches.push(d);continue
          }
          const [pool,draws]=e===active?[primary,events]:[errandList,jobs];
          const unlocked=pool.filter(def=>def.min<=d);
          assert(unlocked.some(def=>def.id===e.id),e.id+" locked on day "+d);
          const gap=Math.min(6,unlocked.length-1);
          if(gap)assert(!draws.slice(-gap).includes(e.id),"early repeat of "+e.id);
          draws.push(e.id);seenIds.add(e.id);
        }
      }
      assert.equal(searches.length,7);assert.equal(searches.at(-1),40);
      calendars.add(JSON.stringify([events,jobs,searches]));
    }
    assert(calendars.size>=90);
    for(const def of [...primary,...errandList])assert(seenIds.has(def.id),def.id);

    newGame("d40",421);
    function at(time){
      G.T=time;G.lh=Math.floor(time/60);chronicleTick(.05,.05*GMS);
      return G.ev.chronicle;
    }
    const firstDay=chroniclePlan(G.seed,1);
    const ruins=G.ev.ruins;
    assert(ruins&&!chronicleHour(1).errand&&!chronicleHour(2).errand);
    const helpDays=[];
    for(let d=1;d<=40;d++){
      const p=chronicleHour(d),base=chroniclePlan(G.seed,d);
      assert.deepEqual(p.active,base.active);
      if(p.errand){
        assert.equal(p.errand,base.errand);
        assert.notEqual(p.active.id,"search");
        assert(d>=(helpDays.at(-1)||0)+3);
        helpDays.push(d)
      }
    }
    assert(helpDays.length>=1&&helpDays.length<=4);
    // Old editions keep the promised first-day encounter.
    delete G.ev.ruins;delete G.ev.quietFrom;
    assert(!at(firstDay.active.start-1).active);
    assert.equal(at(firstDay.active.start).active.id,"rest");
    assert.equal(at(firstDay.errand.start).errand.id,firstDay.errand.id);
    assert(!at(firstDay.errand.end).errand);
    G.ev.ruins=ruins;G.ev.quietFrom=1;
    const third=chronicleHour(3).errand;
    assert.equal(at(third.start).errand.id,third.id);
    assert(!at(third.end).errand);
    const raid=[4,5,6].map(d=>chroniclePlan(G.seed,d).active).find(e=>e.id==="search");
    assert(!at(raid.start-1).active);
    assert.equal(at(raid.start).active.id,"search");
    const squads=()=>raidSurface().EN.filter(e=>e.raid).map(e=>e.raid).sort();
    const original=squads();assert(original.length);
    // A reload must neither lose nor double the teams, including from underground.
    for(const below of [false,true]){
      if(below)caveEnter(false);
      saveGame();loadGame(hasSave());sessionStart(false);
      assert.equal(inCave(),below);assert.equal(at(G.T).active.end,raid.end);
      assert.deepEqual(squads(),original);
      if(below)assert(!EN.some(e=>e.raid));
    }
    assert(!at(raid.end).active);assert.equal(squads().length,0);
    caveLeave();assert.equal(at(raid.end+1).escaped,1);
    assert.equal(squads().length,0);
    const later=chroniclePlan(G.seed,120).active;
    assert.equal(later.id,"search");assert.equal(later.rank,4);
    assert(later.start>=119*DAYMIN);assert(!at(later.start).active);
    G.mode="inf";assert.equal(at(later.start).active.start,later.start);
    assert.deepEqual(chroniclePlan(G.seed,1),firstDay);
    assert.notEqual(chroniclePlan(G.seed,41).active.seed,firstDay.active.seed);
    console.log("Calendar variety, search patrols, cave reload and endless events passed");
  }
  testChronicle();


  function testSkies(){
    newGame("d40",68);
    EN=[];G.ev.chronicle={};G.T=14*DAYMIN+12*60;G.lh=G.T/60|0;
    function start(id){
      const e={id,seed:7,rank:4,start:G.T,end:G.T+300};
      G.ev.chronicle.active=e;skyStart(e,4);return e;
    }
    P.x=P.y=48.5;
    const k=I(48,48),t=I(49,48),tree=OB.find(o=>o.t==="ftree");
    tree.rp=G.T+240;
    const base=growYield(k,{id:"barley"});start("sBloom");
    assert.equal(tree.rp,G.T);assert.equal(growYield(k,{id:"barley"}),base+2);
    const heat=start("sHeat"),water=P.thi;
    skyTick(heat,1,5);assert(P.thi<water);
    st[t]=TREE;const shaded=P.thi;skyTick(heat,1,5);assert.equal(P.thi,shaded);st[t]=0;
    start("sMist");assert.equal(wxK(),"fog");P.sneak=true;assert(skyEnemySight()<1);P.sneak=false;
    start("sFrost");assert(skyStepNoise()>1);climateTick(1,180);assert(climateState().warm<36);
    start("sWind");assert(skyStepWind(1,-1)>1);assert(skyStepWind(-1,1)<1);
    const dust=start("sDust"),stamina=P.sta;
    P.running=true;skyTick(dust,1,5);assert(P.sta<stamina);P.running=false;
    start("sRain");const basket=OB.find(o=>o.basket);
    rainCatch(9);assert.equal(basket.w,1);
    caveEnter(false);assert.equal(wxK(),"");rainCatch(9);caveLeave();assert.equal(basket.w,2);
    const shoal=start("sShoal");P.x=P.y=48.5;fl[t]=WATER;
    for(let i=0;i<3;i++){skyHandFish(t)();finishTask()}
    assert.equal(shoal.hand,0);assert.equal(cnt("fish"),3);
    give("net");fishF(t)();finishTask();assert.equal(cnt("fish"),6);
    skyEnd(shoal);G.T=shoal.end;assert.equal(skyId(),"");
  }
  testSkies();

  function testTown(){
    newGame("d40",99);
    EN=[];P.x=P.y=48.5;
    function start(id){
      const e=chronicleReady().active={id,seed:7,rank:4,start:G.T,end:G.T+300};
      townStart(e);
      if(e.room){P.x=e.point.x;P.y=e.point.y;assert.equal(bid[countryCell(P)],e.building)}
      return e
    }
    const toll=start("toll");townTick(toll,.05,.2);
    const guards=()=>EN.filter(a=>a.post===toll.start&&!a.dead);
    const posts=()=>new Set(guards().map(a=>[a.postX,a.postY].join(',')));
    assert.equal(posts().size,2);
    saveGame();loadGame(hasSave());sessionStart(false);assert.equal(posts().size,2);
    G.T+=40;const current=chronicleEvent();assert.equal(current.id,"toll");
    const post=townGate(current.second);EN=EN.filter(a=>a.postX!==post.x||a.postY!==post.y);
    assert.equal(posts().size,1);townTick(current,.05,.2);assert.equal(posts().size,2);
    townEnd(current);assert(!guards().length);EN=[];
    const harvest=start("harvest"),before=cnt("barley");
    townTick(harvest,.05,14);assert(!harvest.collected);
    townTick(harvest,.05,1);townTick(harvest,.05,30);assert.equal(cnt("barley"),before+3);
    const forge=start("forge");give("stick",1);
    const item=P.inv.find(it=>it.id==="stick");item.c=1;
    townTick(forge,.05,20);assert.equal(item.c,IT.stick.dur);
    const care=start("care");P.hp=50;P.bleed=0;provisionState().ill=50;
    townTick(care,.05,10);assert(P.hp>50);assert.equal(provisionState().ill,0);
    start("watch");assert.equal(townVolume(48,48),2);assert.equal(townVolume(48,48,1),1);
    start("pulse");townPrayer();assert(townVolume(P.x,P.y)<1);
    const whisper=start("whisper");townPrayer();assert.equal(whisper.peace,G.T+120);
    const spoil=start("spoil");give("fish",1);
    const food=P.inv.find(it=>it.id==="fish"),sp=food.sp;
    townTick(spoil,.05,10);assert.equal(food.sp,sp-20);
    const first=provisionPressure();
    G.T=39*DAYMIN+8*60;assert(provisionPressure()>first);
    assert(nightWaveSize(40,MODES.d40)>nightWaveSize(8,MODES.d40));
    G.T=39*DAYMIN+14*60;delete G.ev.chronicle;chronicleWelcome(false);
    assert.equal(chronicleHour(40).active.id,"rest");assert.equal(chroniclePlan(G.seed,40).active.id,"search");
    console.log("Both checkpoints, trades, repairs, healing, noise, food, difficulty and old-save warning passed");
  }
  testTown();

  function testErrands(){
    newGame("d40",341);EN=[];
    const e=chronicleReady().errand={id:"ebread",start:G.T,end:G.T+470,seed:84};
    errandStart(e,0);moveToTile(e.point);
    let a=[];errandContext(a);assert(a.length);
    const first=countryCell(e.point),rations=cnt("ration");
    PANEL="errand";errandChoose(1);finishTask();
    assert.equal(e.stage,1);assert(!e.done);assert.notEqual(countryCell(e.point),first);
    assert.equal(cnt("ration"),rations);assert.equal(G.ev.pin.news,e.start);
    saveGame();loadGame(hasSave());sessionStart(false);
    const restored=errandCurrent();assert(restored.stage);
    moveToTile(restored.point);PANEL="errand";errandChoose(1);finishTask();
    assert(!errandCurrent());assert.equal(cnt("ration"),rations+1);
    PANEL="errand";errandChoose(1);assert(!P.act);closePanel();

    const oil=chronicleReady().errand={id:"elamp",start:G.T,end:G.T+240,seed:18};
    give("oil",1);const last=cnt("oil");
    errandStart(oil,0);moveToTile(oil.point);
    PANEL="errand";errandChoose(1);assert(P.act);
    G.T=oil.end;errandEnd(oil);assert(!P.act);assert.equal(cnt("oil"),last);
    assert(!errandCurrent());
    console.log("Errand handoff, save and delivery, expiry and payment checks passed");
  }
  testErrands();

  function testGoods(){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
    newGame("d40",420);EN=[];GI=[];
    let box=OB.find(o=>o.b===G.home&&o.t==="chest");
    let k=I(box.x,box.y);
    const spot=[1,-1,MW,-MW].map(u=>k+u).find(t=>!solid(t)&&bid[t]===box.b);
    moveToTile({x:spot%MW+.5,y:(spot/MW|0)+.5});
    function action(o=box){
      findCtx(I(o.x,o.y));return nearActions.find(c=>c.box===o)
    }
    box.inv=[];addTo(box.inv,"cloth",2);addTo(box.inv,"nails",4);delete box.srch;
    const before=G.stats.loot;
    const first=action();assert(first&&first.lb.includes("수색"));
    first.fn();assert(P.act);cancelAct();
    assert(!goods&&!box.srch&&G.stats.loot===before);
    P.sneak=true;first.fn();assert.equal(P.act.nz,1.4);finishTask();
    assert(goodsLive());assert(!PANEL);assert.equal(G.stats.loot,before+1);
    const count=cnt("cloth");goodsTake(box.inv[0],true);
    assert.equal(cnt("cloth"),count+1);assert.equal(box.inv[0].n,1);
    const piece=P.inv.find(it=>it.id==="cloth");
    goodsPut(piece,true);assert.equal(cnt("cloth"),count);assert.equal(box.inv[0].n,2);
    goodsPut({id:"cloth",n:10});assert.equal(box.inv[0].n,2);
    goodsTake(box.inv[0],true);assert.equal(cnt("cloth"),count+1);
    const worn=P.eq.back=give("pack");
    goodsPut(worn);assert(P.inv.includes(worn)&&!box.inv.includes(worn));
    goodsClear();action().fn();assert(!P.act&&goodsLive());
    goodsTake();assert(P.act);cancelAct();goodsClear();
    assert.equal(box.inv.length,2);
    action().fn();goodsTake();finishTask();
    assert(!PANEL&&!goods&&!action());assert(!box.inv.length);
    // Stale keyboard, context menu and direct search actions must all be inert.
    first.fn();lootSearch(box,false);openLoot(box);
    assert(!P.act&&!goods&&!PANEL&&G.stats.loot===before+1);
    saveGame();loadGame(hasSave());sessionStart(false);
    box=OB[oid[k]];assert(box.srch&&!action());
    addTo(box.inv,"bandage",1);assert(action().lb.includes("꺼내기"));
    action().fn();assert(!P.act&&goodsLive());goodsTake();
    assert(!action()&&!PANEL&&!goods&&G.stats.loot===before+1);
    // A naturally empty box can still be selected from the bag as storage.
    delete box.srch;assert(!action());assert(box.srch);assert(nearConts().includes(box));
    const cell=I(P.x|0,P.y|0);
    for(const [s,key] of [[TREE,"n"],[BUSH,"s"],[ROCK,"r"]]){
      const w=cell-1;
      st[w]=s;oid[w]=-1;FG[w+key]=G.T+1;findCtx(w);
      assert(!nearActions.some(c=>c.cell===w&&/살피기|살펴보기|꺾기/.test(c.lb)));
      FG[w+key]=G.T;findCtx(w);
      assert(nearActions.some(c=>c.cell===w&&/살피기|살펴보기|꺾기/.test(c.lb)))
    }
    newGame("d40",24);EN=[];caveEnter(false);EN=[];
    const locker=OB.find(o=>o.refuge===1);
    assert(locker.srch&&!locker.inv.length);
    assert(journeyRoute(countryCell(P),I(locker.x,locker.y),false).length);
    addTo(locker.inv,"cloth",3);
    const chest=OB.find(o=>o.refuge===2);
    assert(journeyRoute(countryCell(P),I(chest.x,chest.y),false).length);
    const target=I(chest.x,chest.y);
    const open=[1,-1,MW,-MW].map(d=>target+d).find(t=>!solid(t));
    moveToTile({x:open%MW+.5,y:(open/MW|0)+.5});
    const notes=discoveryState().count;action(chest).fn();finishTask();
    assert(goodsLive()&&chest.srch);assert.equal(discoveryState().count,notes);
    goodsClear();saveGame();loadGame(hasSave());sessionStart(false);
    assert(inCave()&&OB[oid[target]].srch);action(OB[oid[target]]).fn();
    assert(!P.act&&goodsLive());goodsTake();if(P.act)finishTask();
    assert.equal(OB[oid[target]].inv.length,0);caveLeave();saveGame();loadGame(hasSave());sessionStart(false);
    caveEnter(false);assert.equal(OB[oid[target]].inv.length,0);
    assert.equal(OB.find(o=>o.refuge===1).inv[0].n,3);caveLeave();
    console.log("One-pass searches, partial pickup, interruption, storage, regrowth and cave persistence passed");
  }
  testGoods();
  function testStickOnly(){
    reset();PANEL=null;resetControls();
    const x=CW*.32,y=CH*.39;
    canvasTouch({pointerId:7},[CW*.73,y]);moveStick(hand.touch,[x,y]);
    assert(!JS.on&&!IN.jx&&!IN.jy);
    canvasTouch({pointerId:8,clientX:0,clientY:0},[x,y]);moveStick(hand.touch,[x+5,y-3]);
    assert(!JS.on&&!hand.touch.moved&&!IN.jx&&!IN.jy);
    moveStick(hand.touch,[x,y-58]);
    assert(JS.on&&JS.ox===x&&JS.oy===y&&JS.id===8&&IN.jy===-1);
    endStickPointer({pointerId:91});
    trackStickTouch({changedTouches:[{target:cv,clientX:0,clientY:0,identifier:23}]});
    endNativeTouch({type:"touchend",touches:[{identifier:23}]});
    assert(JS.on&&IN.jy===-1);
    P.kvy=-6;P.sprinting=true;
    moveStick(hand.touch,[x,y+9]);assert(!JS.on&&!IN.jx&&!IN.jy&&hand.touch.moved);
    const start=[P.x,P.y];
    moveStick(hand.touch,[x+13,y]);footwork(.06,0);
    assert.deepEqual([P.x,P.y],start);assert(!P.kvy&&!P.sprinting);
    moveStick(hand.touch,[x+42,y]);assert(JS.on&&Math.abs(IN.jx-1)<1e-8);
    fieldTouchUp({type:"pointerup",pointerId:8});
    assert(!JS.on&&!hand.touch&&!walkTarget);
    canvasTouch({pointerId:9},[x,y]);moveStick(hand.touch,[x+50,y]);
    fieldTouchUp({type:"lostpointercapture",pointerId:9});
    assert(!JS.on&&!hand.touch&&!IN.jx&&!IN.jy);
    canvasTouch({pointerId:10,clientX:44,clientY:56},[x,y]);
    moveStick(hand.touch,[x+10,y]);assert(!JS.on);
    trackStickTouch({changedTouches:[{target:cv,clientX:44,clientY:56,identifier:31}]});
    assert.equal(hand.touch.nativeId,31);
    moveStick(hand.touch,[x+45,y]);
    endNativeTouch({type:"touchend",touches:[{identifier:31}]});assert(JS.on);
    endNativeTouch({type:"touchend",touches:[{identifier:10}]});assert(!JS.on&&!hand.touch&&!IN.jx);
    canvasTouch({pointerId:11},[x,y]);moveStick(hand.touch,[x+45,y]);
    endStickPointer({pointerId:11,target:{}});assert(!JS.on&&!hand.touch&&!IN.jx);
    canvasTouch({pointerId:12},[x,y]);moveStick(hand.touch,[x,y-45]);
    hand.touch=null;footwork(.05,0);assert(!JS.on&&!IN.jy);
    assert.deepEqual([P.x,P.y],start);
    const ground=[sx(53.5,50.5),sy(53.5,50.5)-2*Z];
    worldTap(...ground);assert(!walkTarget);
    worldTap(...ground,walkTo);assert(walkTarget);
    cancelPointerWalk();
    const chest=mkObj("chest",53,50,{inv:[{id:"bread",n:1}]});
    seen[I(53,50)]=1;
    const lid=[sx(53.5,50.5),sy(53.5,50.5)-9*Z];
    assert.equal(targetAt(...lid).o,chest);
    worldTap(...lid);assert(!walkTarget&&!P.act);
    worldTap(...lid,walkTo);assert.equal(walkTarget.order.o,chest);
    cancelPointerWalk();
    const stairs=caveStairs(),point=[sx(stairs.x,stairs.y),sy(stairs.x,stairs.y)];
    seen[countryCell(stairs)]=1;
    assert(caveTap(...point));assert(!walkTarget);
    let routed=false;assert(caveTap(...point,()=>{routed=true}));assert(routed);
    // A search consumes the previous drag and its pending release, but
    // holding the search button is still a deliberate quick transfer.
    moveToTile({x:52.5,y:50.5});
    JS.on=true;IN.jx=1;P.kvx=2;hand.touch={id:4};hand.arrived={};
    goodsPress({box:chest,fn:lootF(chest)},5);
    assert(P.act&&!JS.on&&!hand.touch&&!hand.arrived&&!P.kvx&&!IN.jx);
    assert.equal(goodsHeld,5);
    worldTap(...ground);assert(P.act);
    footwork(.05,0);assert.equal(P.x,52.5);assert.equal(P.y,50.5);
    finishTask();assert(goodsLive());goodsClear();
    worldTap(...lid);assert(goodsLive()&&!walkTarget);
    resetControls();
    console.log("Floating stick, re-centering, missed releases, nearby search, held inputs and desktop walking passed")
  }
  testStickOnly();
  function testHunters(){
    let e,n;
    function fixture(type,d=4){
      reset("d40");PANEL=null;
      n={x:63.5+d,y:50.5,id:0,state:"wait",hp:100,hurt:0,fa:0,walk:false};
      G.ev.camp={crew:[n],log:[],meals:0,expiry:[],stock:{},last:G.T};
      e=spawnE(type,63.5,50.5);e.fa=e.cd=0;e.wt=100;
    }
    function advance(count,until){
      for(let i=0;i<count;i++){
        G.T+=.05*GMS;updE(e,.05,hyp(e.x-P.x,e.y-P.y));updFX(.05);
        if(until&&until())return
      }
    }
    fixture("shade",.7);
    advance(30,()=>e.contact);assert(e.contact&&e.quarry.who===n);
    n.y+=1.8;advance(13);assert.equal(n.hp,100);
    fixture("brute",.9);advance(45);
    assert(n.hp<100);assert.equal(P.hp,100);assert.notEqual(e.s,"chase");
    fixture("runner",3);st[I(65,50)]=WALL;advance(45);
    assert(!e.quarry&&n.hp===100);
    st[I(65,50)]=0;e.fa=0;advance(35,()=>e.quarry);assert(e.quarry);
    const observed=e.quarry.x;
    for(let y=43;y<=57;y++)st[I(65,y)]=WALL;
    n.x+=2;advance(2);assert.equal(e.quarry.x,observed);
    advance(90);assert(!e.quarry&&n.hp===100);
    // Roman soldiers have to come within reach of the blade.
    fixture("legion");advance(90,()=>e.contact);
    assert(e.contact&&hyp(e.x-n.x,e.y-n.y)<contactReach(e)+.3&&!FX.some(f=>f.k==="pj"));n.y+=2;
    advance(14);assert.equal(n.hp,100);
    fixture("legion");advance(90,()=>e.contact);advance(24,()=>n.hp<100);
    assert(n.hp<100);assert.equal(P.hp,100);
    fixture("legion");advance(90,()=>e.contact);assert(e.contact);
    n.hp=0;advance(4);assert(!e.contact&&!e.quarry);
    fixture("shade",.8);advance(40,()=>e.contact);assert(e.contact);
    hitE(e,1,0,false,"light");advance(1);
    assert(!e.contact&&!e.quarry&&e.s==="chase");
    fixture("shade",3);advance(45,()=>e.quarry);assert(e.quarry);
    noise(62.5,50.5,6);hearNoise();assert(e.quarry&&!e.aw);
    stealthStone(62.5,50.5);hearNoise();
    assert(!e.quarry&&e.s==="go"&&e.lured&&!e.aw);
    fixture("shade",.03);separate();assert(hyp(n.x-e.x,n.y-e.y)>.51);
    console.log("Civilian perception, pursuit, lost sight, evasion, Roman blades, interruption and separation passed")
  }
  testHunters();
  function testNeighbours(){
    let m,e;
    function meeting(id){
      reset("d40");PANEL=null;
      m={x:69.5,y:50.5,id,state:"wait",hp:100,trust:30,step:0,fa:Math.PI};
      G.ev.camp={crew:[m],last:G.T,log:[],meals:0,expiry:[],stock:{}};
      e=spawnE("legion",63.5,50.5);e.fa=e.cd=0;e.wt=100;
      for(let y=51;y<54;y++)st[I(66,y)]=WALL;
      G.ev.pin={x:m.x,y:m.y,label:settlerTypes[id].name}
    }
    function go(seconds){
      for(let i=0;i<seconds*20;i++){
        G.T+=.05*GMS;civilianTick(.05,.05*GMS);updEnemies(.05);updFX(.05);
        assert(!hitsSolid(m.x,m.y,.17))
      }
    }
    // Identical ambush, different experience. A warning carries only a memory.
    meeting(1);go(2);
    assert.equal(m.hp,100);assert.equal(m.brain.mode,"hide");
    // Out of sight from the post the soldier was seen at.
    assert(!e.quarry);e.x=63.5;e.y=50.5;assert(!sightOpen(e,hyp(e.x-m.x,e.y-m.y),m));
    assert.equal(G.ev.pin.y,m.y);assert(m.brain.crouch>.8);
    meeting(1);
    let neighbour={...m,id:0,y:m.y-1};
    G.ev.camp.crew.push(neighbour);
    go(.15);assert(neighbour.brain.calm>G.T&&!civilianAware(neighbour,e));
    assert.notEqual(neighbour.brain.danger,e);
    meeting(0);go(1.4);assert.equal(m.y,50.5);assert(!civilianAware(m,e));
    let cut=0;while(m.hp===100&&cut++<30)go(.25);
    assert(m.hp<100&&m.hp>60,"cut "+m.hp);const worn=m.hp;assert(civilianAware(m,e));
    assert(!civilianAware(m,{t:"shade"}));assert.equal(P.hp,100);
    const copy=JSON.parse(JSON.stringify(G.ev));
    assert(civilianAware(copy.camp.crew[0],e));
    EN=[];P.x=m.x+1;P.y=m.y;give("bandage",1);
    const count=cnt("bandage");
    civilianAid(m);assert.equal(P.act.aid,m);
    P.x+=4;let done=P.act.fn;P.act=null;done();
    assert.equal(cnt("bandage"),count);assert.equal(m.hp,worn);
    P.x=m.x+1;civilianAid(m);done=P.act.fn;P.act=null;done();
    assert.equal(m.hp,100);assert.equal(cnt("bandage"),count-1);
    // No passive damage for standing near an enemy. Surface NPCs stay on
    // the surface, and a serious wound never deletes a story contact.
    meeting(2);m.state="home";m.job="work";e.x=m.x-1;
    settlersWatch(G.ev.camp,m);assert.equal(m.hp,100);
    m.hp=26;civilianHit(m,e,true);assert.equal(m.hp,5);assert(!civilianTarget(m));
    caveTop={};assert(!civilianList().length);civilianHit(m,e,true);assert.equal(m.hp,5);
    caveTop=null;EN=[];go(49/GMS);assert(!civilianTarget(m));
    go(2/GMS);assert(civilianTarget(m));
    // A detour does not replace a companion's trail. Continue collecting
    // player footsteps and rejoin after losing the threat.
    meeting(1);m.state="follow";m.path=[];m.life=profile().deaths||0;
    P.x=m.x;P.y=m.y-1;G.home=0;BL=[{x0:9,y0:9,x1:17,y1:17}];
    for(let i=0;i<240;i++){
      if(i<36)P.y-=.1;
      if(i===21){assert(civilianBusy(m)&&m.path.length>4);EN=[]}
      G.T+=.05*GMS;civilianTick(.05,.05*GMS);settlersMarch(m,.05)
    }
    assert(!civilianBusy(m)&&hyp(m.x-P.x,m.y-P.y)<1.4);
    console.log("Resident experience, warnings, shelter, pins, recovery, first aid, cave isolation and escort passed")
  }
  testNeighbours();



  function testControls(){
    reset();resetControls();resetView();P.eq.main=null;
    const mv={a:[-1,0],d:[1,0],left:[-1,0],w:[0,-1]};
    for(const k of ['a','left','w'])directionKey(mv,k,true);
    assert(IN.kx<0&&IN.kx===IN.ky);
    directionKey(mv,'w',false);footwork(1/60,0);
    const x=P.x;
    directionKey(mv,'d',true);directionKey(mv,'a',true);
    footwork(1/120,0);assert(P.x>x);
    directionKey(mv,'d',false);assert.equal(IN.kx,-1);
    resetControls();resetView();
    // Impact shake is cosmetic. A buffered shove keeps the requested bearing.
    FOCUS.right=true;FOCUS.pointer=[CW*.5+HW,cameraHorizon()-.86*VPM*Z+HH];
    const angle=fightDirection();
    SHK=1;cameraStep(1/60);assert(Math.abs(angD(angle,fightDirection()))<1e-8);
    SHK=0;P.shoveCd=.09;hand.aim={};combatPress(false);
    assert(hand.aim.used&&hand.push);assert.equal(P.sta,100);
    FOCUS.right=false;P.fa=Math.PI;
    updPlayer(.05,0);assert.equal(P.sta,100);
    updPlayer(.05,0);assert(P.sta<100&&P.shoveCd>.7&&Math.abs(angD(P.fa,angle))<.01);
    const sta=P.sta;
    combatPress(false);assert(!hand.push);
    P.shoveCd=.08;combatPress(true);assert(hand.push);
    resetControls();updPlayer(.1,0);assert(!hand.push&&P.sta===sta);
    // A diagonal key press brushes the far jamb before entering the door tile.
    for(const door of [DOORO,DOOR])for(const fps of [20,60,120]){
      reset();
      for(let y=45;y<=55;y++)st[I(50,y)]=WALL;
      st[I(50,50)]=door;P.x=49.15;P.y=50.11;
      const step=3.12/fps;
      for(let i=0;i<fps;i++){
        assert(guidedStride(step*Math.SQRT1_2,step*Math.SQRT1_2)<=step+1e-8);
        assert(!hitsSolid(P.x,P.y,.238))
      }
      assert(door===DOORO?P.x>51.25:P.x<49.77);assert.equal(st[I(50,50)],door)
    }
    resetControls();
    console.log("Key handoffs, shake-independent aim, shove buffering and diagonal door clearance passed")
  }
  testControls();


  function testStealth(){
    reset();
    const wall=I(51,50),otherWall=I(50,51);
    // A diagonal seam must close in both directions, including a glance that
    // lasts less than the normal sight polling interval.
    st[wall]=st[otherWall]=WALL;
    assert(!stealthTrace(50.5,50.5,51.5,51.5,false));
    assert(!stealthTrace(51.5,51.5,50.5,50.5,false));
    st[otherWall]=0;
    assert(stealthTrace(50.5,50.5,51.5,51.5,false));
    const across=()=>stealthTrace(50.5,50.5,54.5,50.5,true);
    const stone=across();st[wall]=DOOR;const door=across();
    st[wall]=WIN;const pane=across();
    assert(stone<door&&door<pane&&pane<1);
    assert(stealthTrace(50.5,50.5,54.5,50.5,false));
    G.ev.fort={pieces:{},cloth:{[wall]:1}};
    assert(!stealthTrace(50.5,50.5,54.5,50.5,false));
    st[wall]=DOOR;st[I(52,50)]=DOOR;assert(across()<door);
    st[wall]=st[I(52,50)]=0;
    const e=spawnE("shade",54.5,50.5,"chase");
    e.fa=Math.PI;e.lk=0;updE(e,.01,4);assert(e.seen);
    const last=e.tx;
    st[wall]=DOOR;P.x-=.2;e.lk=.25;
    updE(e,.01,4.2);assert(!e.seen);assert.equal(e.tx,last);
    e.lost=stealthMemory();updE(e,.02,4.2);assert.equal(e.s,"go");
    assert.equal(e.tx,last);assert(!e.seen);

    // A glimpse leads to the observed position, not the player's new hidden one.
    reset();const watcher=spawnE("legion",54.5,50.5,"wander");
    watcher.fa=Math.PI;watcher.lk=0;for(let n=0;n<10;n++)updE(watcher,.05,4);
    assert(watcher.peek&&!watcher.seen);
    st[wall]=WALL;P.y+=.3;watcher.lk=0;updE(watcher,.01,4);
    assert.equal(watcher.s,"go");assert.equal(watcher.ty,50.5);

    // Quiet steps do not break a decoy. Direct sight or a louder report can.
    reset();const listener=spawnE("shade",52.5,50.5,"wander");
    stealthStone(57.5,50.5);hearNoise();
    assert(listener.lured&&listener.listen>0);assert.equal(listener.tx,57.5);
    noise(P.x,P.y,4);hearNoise();assert.equal(listener.tx,57.5);
    noise(P.x,P.y,20);hearNoise();assert(!listener.lured);
    assert.equal(listener.tx,P.x);assert(!listener.seen);
    listener.s="chase";listener.seen=1;
    stealthStone(57.5,50.5);hearNoise();assert.equal(listener.s,"chase");
    // A hit should not reveal a different position occupied after release.
    reset();const target=spawnE("shade",54.5,50.5,"wander");
    FX.push({k:"pj",originX:P.x,originY:P.y,x:54,y:50.5,vx:13,vy:0,t:.3,max:1,dmg:1,am:"arrow"});
    P.y=51.6;updFX(.05);assert(target.stun>0&&!target.seen);
    assert.equal(target.ty,50.5);
    console.log("Occlusion, partial glimpses, layered sound and decoys passed");
  }
  testStealth();


  {
    newGame("d40",341);EN=[];
    G.ev.pin={x:P.x+4,y:P.y+4,label:"원래 표식"};
    assert.equal(keepsakeFind({t:"jar",inv:[]}),"");
    for(const o of OB.filter(b=>b.inv&&b.inv.length)){
      o.srch=1;discoverySearch(o);
      const had=!!discoveryState().pending;
      const note=keepsakeFind(o);
      assert(!had||!note);
      assert.equal(keepsakeFind(o),"");
      delete discoveryState().pending;
      if(keepsakeRows().length===2)break
    }
    assert.equal(keepsakeRows().length,2);
    assert(keepsakeList().includes("letterPin"));
    assert.equal(G.ev.pin.label,"원래 표식");
    const pair=JSON.stringify(keepsakeRows());
    saveGame();loadGame(hasSave());sessionStart(false);
    assert.equal(JSON.stringify(keepsakeRows()),pair);
    const [first,second]=keepsakeRows();
    assert.notEqual(first.id,second.id);
    assert(!solid(countryCell(first))&&keepsakeReserved(countryCell(first)));
    moveToTile(first);
    keepsakeOpen(second);assert(!P.act);
    keepsakeOpen(first);assert(P.act);cancelAct();assert(!first.done);
    keepsakeOpen(first);finishTask();assert(first.done);
    keepsakeOpen(first);assert(!P.act);
    assert(!keepsakeReserved(countryCell(first)));
    for(const s of Object.values(keepsakeStories))for(const [id,num] of s.goods())assert(IT[id]&&num>0,id);
  }

  function testWorkbench(){
    function ready(){
      reset();resetControls();P.eq.main=null;P.inv=[];PANEL=null;
      return mkObj("chest",51,50,{srch:1})
    }
    function next(){
      const a=P.act;assert(a);P.act=null;a.fn()
    }
    const band=RC.find(r=>r.id==="bandage"&&r.n===1);
    const arrows=RC.find(r=>r.id==="arrow");
    const food=RC.find(r=>r.id==="bread");
    const tea=RC.find(r=>r.id==="tea");
    const kit=RC.find(r=>r.id==="pack");
    let box=ready();
    addTo(box.inv,"cloth",4);
    assert(!benchPlan(band,1));assert(!have("cloth"));assert(!canCraft(band));
    box.srch=0;assert(!benchPlan(band,1,box));box.srch=1;
    give("cloth",1);
    assert(craft(band,3,box));next();assert.equal(cnt("bandage"),1);
    assert.equal(box.inv[0].n,4);next();assert.equal(box.inv[0].n,3);
    cancelAct();assert.equal(cnt("bandage"),2);assert(!P.act);
    assert(craft(band,3,box));box.srch=0;next();assert.equal(box.inv[0].n,3);assert(!P.act);
    box.srch=1;assert(craft(band,3,box));P.x-=2;next();assert(!P.act);assert.equal(box.inv[0].n,3);
    box=ready();give("stick",30);assert(!benchPlan(arrows,13));
    assert(craft(arrows,3));assert.equal(P.act.d,2);next();next();next();
    assert.equal(cnt("arrow"),9);assert.equal(cnt("stick"),27);assert(!P.act);
    box=ready();const oven=mkObj("oven",50,51,{fuel:90});
    give("skin",1).c=3;addTo(box.inv,"flour",3);
    assert(craft(food,3,box));
    next();assert.equal(oven.fuel,60);assert.equal(cnt("bread"),1);assert.equal(have("water"),2);
    box.inv[0].sp=G.T-1;next();assert.equal(cnt("bread"),1);
    assert.equal(have("water"),2);assert.equal(oven.fuel,60);assert(!P.act);
    box=ready();give("flour",5);give("skin",1).c=5;
    const fire=mkObj("campfire",50,51,{fuel:100});
    assert(!benchPlan(food,3));assert(craft(food,2));
    next();fire.fuel=2;next();assert.equal(have("water"),4);assert.equal(cnt("bread"),1);
    box=ready();give("cloth",10);addTo(box.inv,"skin",1).c=4;
    assert(!benchPlan(kit,1,box));
    addTo(box.inv,"oil",2);give("bandage",2);
    assert(!benchPlan(RC.find(r=>r.id==="obandage"),1,box));
    box=ready();const stove=mkObj("oven",50,51,{fuel:60});
    give("skin",1).c=5;give("hyssop",2);addTo(box.inv,"honey",2);
    assert(craft(tea,2,box));next();next();assert.equal(stove.fuel,0);
    assert.equal(have("water"),1);assert.equal(cnt("tea"),4);assert.equal(box.inv.length,0);
    box=ready();const fireKit=RC.find(r=>r.id==="campfire");P.fa=-Math.PI/2;
    give("log",4);assert(!benchPlan(fireKit,2));assert(craft(fireKit));next();
    assert.equal(cnt("log"),2);assert(OB.some(o=>o.t==="campfire"&&o.fuel===480));
    reset();resetControls();
    console.log("Batch crafting, heat, water, storage isolation and interrupted orders passed");
  }
  testWorkbench();

  function testContact(){
    function attacker(type="shade",nextGrab=false){
      reset("d40");fightReset();
      let e=spawnE(type,P.x+.81,P.y,"chase");
      Object.assign(e,{lk:0,cd:0,fa:Math.PI,swipes:nextGrab?1:0,al:1});
      updEnemies(1/60);assert.ok(e.wind>0&&e.contact,type);
      assert.equal(e.wind,e.windMax);
      return e
    }
    for(const dt of [1/20,1/60,1/120]){
      for(const type of Object.keys(closeAttacks).filter(t=>t!=="host")){
        for(const exit of ["stand","step","turn","stun","knock"]){
          let e=attacker(type);
          const c=e.contact;
          assert.ok(contactHits(c,e));
          if(exit==="step")P.x=e.x-c.r-.08;
          if(exit==="turn"){
            P.x=c.x+Math.cos(c.a+c.half+.08)*.86;
            P.y=c.y+Math.sin(c.a+c.half+.08)*.86
          }
          if(exit==="stun")e.stun=.55;
          if(exit==="knock")e.x+=.14;
          let n=Math.ceil(e.wind/dt);
          for(let i=1;i<n;i++)updEnemies(dt);
          assert.equal(P.hp,100);
          updEnemies(dt);assert.equal(P.hp<100,exit==="stand",type+" "+exit+" "+dt);
          assert(!P.grabT);
          if(exit==="stand"){
            assert.ok(FX.some(f=>f.kind==="hurt"&&f.from===0));
            const hp=P.hp;updEnemies(.1);assert.equal(P.hp,hp)
          }
        }
      }
    }
    let e=attacker("shade",true);
    assert(e.contact.grab);
    ticks(.76);assert(P.grabT>0);assert.equal(P.hp,100);
    shove();ticks(.2);assert.equal(P.grabT,0);assert.equal(P.hp,100);
    e=attacker("shade",true);ticks(.76);P.x--;ticks(.16);
    assert(!e.grab&&!P.grabT);assert.equal(P.hp,100);
    e=attacker("shade",true);ticks(1.8);assert(!P.grabT&&P.hp<100);
    e=attacker("brute");st[I(51,50)]=DOOR;
    assert(!contactHits(e.contact,e));ticks(.81);assert.equal(P.hp,100);
    e=attacker();P.eq.off=give("shield",1);FOCUS.toggle=true;
    updEnemies(.54);assert.equal(P.hp,100);assert.equal(P.sta,93);
    assert(FX.some(f=>f.amount==="방어"));
    e=attacker();P.eq.off=give("shield",1);updEnemies(.54);
    let soft=P.hp;assert(soft<100);
    e=attacker();P.eq.off=give("shield",1);P.fa=Math.PI;FOCUS.toggle=true;
    updEnemies(.54);assert(P.hp<soft);
    fightReset();reset();
    console.log("Fixed enemy attack cones, dodges, grabs, shields and interruptions passed")
  }
  testContact();
  {
    reset();
    const corner=spawnE("shade",51.5,51.5,"wander");
    corner.fa=-Math.PI*.75;
    st[I(51,50)]=WALL;
    assert.equal(canSee(corner,Math.SQRT2,5),false);
    st[I(51,50)]=0;
    assert.equal(canSee(corner,Math.SQRT2,5),true);
    reset();const pursuer=spawnE("shade",P.x+.8,P.y,"chase");
    pursuer.fa=Math.PI;pursuer.cd=0;ticks(.06);shove();
    assert(pursuer.fall>2);
    P.x-=9;ticks(1.8);assert(pursuer.s==="chase"&&!pursuer.seen); // Down, but not forgetful.
    P.sneak=true;P.y=2.5;ticks(14);assert(pursuer.s!=="chase"&&!pursuer.seen);
    reset()
  }

  function testResolution(){
    reset();resetControls();PANEL=null;
    const corner=I(51,50);
    st[corner]=WALL;
    const diagonal=spawnE('shade',51.5,51.5,'chase');
    computeVis();
    assert(!meleeClear(50.5,50.5,51.5,51.5));
    assert(!meleeClear(51.5,51.5,50.5,50.5));
    assert(meleeClear(50.5,50.5,51.5,51.92));
    assert(Math.abs(meleeFraction(50.5,50.5,51.5,51.5)-.42)<.001);
    attack(diagonal.x,diagonal.y);
    const swing=P.strike;P.strike=null;resolveStrike(swing);
    assert.equal(diagonal.hp,ET.shade.hp);
    assert(handRadius(FX.find(f=>f.k==="arc"),0)<.45);
    shove(diagonal.x,diagonal.y);
    assert(!diagonal.fall&&!diagonal.kx&&!diagonal.ky);

    // A door closing during windup stops a committed attack.
    reset();P.x=50.65;
    const visible=spawnE('shade',52.32,50.5,'chase');
    st[corner]=DOORO;computeVis();
    attack();assert.equal(P.strike.target,visible);
    st[corner]=DOOR;resolveStrike(P.strike);P.strike=null;
    assert.equal(visible.hp,ET.shade.hp);
    st[corner]=WIN;computeVis();assert.equal(handHint(0,1,1.8,false),"가로막힘");
    st[corner]=DOORO;assert.equal(handHint(0,1,1.8,false),"");
    visible.x+=1;assert.equal(handHint(0,1,1.8,false),"거리 부족");

    // A precise tap reliably knocks down that body, even in a crowd.
    reset();P.eq.main=null;
    const near=spawnE('shade',P.x+.72,P.y+.5,'chase');
    const selected=spawnE('shade',P.x+1.52,P.y,'chase');computeVis();
    attack(selected.x,selected.y);assert(selected.fall>0&&!near.fall);
    assert.equal(selected.hp,ET.shade.hp);assert.equal(near.hp,ET.shade.hp);
    reset();P.atkT=.09;attack(P.x+.4,P.y);
    assert.equal(P.queueStrike.angle,0);

    // A finisher checks the same reach and bearing at preview and impact.
    reset();const down=spawnE('shade',P.x+1.6,P.y,'chase');
    down.fall=2;computeVis();
    assert.equal(groundedFoe(0,true),down);
    attack(down.x,down.y);assert(P.strike.down);
    down.x=P.x+1.70;resolveStrike(P.strike);P.strike=null;
    assert.equal(down.hp,ET.shade.hp);
    down.x=P.x-.5;computeVis();
    assert(!groundedFoe(0,false));assert(!fightTarget(weapon(),0,null,null,false,false));
    reset();resetControls();
    console.log("Melee clearance, aimed shove, contact cues and finisher reach passed");
  }
  testResolution();

  function testVolley(){
    reset('d40','bow');
    const d=Math.SQRT1_2;
    st[I(51,50)]=WALL;
    assert.ok(volleyLength(50.5,50.5,d,d,5)<.71);
    st[I(51,50)]=0;
    const far=spawnE('shade',56.6,50.5),near=spawnE('shade',55.95,50.5);
    assert.equal(volleyFirst(P.x,P.y,1,0,7,false).foe,near);
    let f={x:P.x,y:P.y,vx:22,vy:0,am:'arrow',dmg:5,precision:true};
    assert.ok(volleyStep(f,.32));
    assert.equal(far.hp,ET.shade.hp);assert.ok(near.hp<far.hp);
    for(const id of ['bow','sling']){
      reset('d40',id);fightReset();
      const w=weapon();give(w.ammo,3);
      const last=spawnE('shade',P.x+w.rng-.04,P.y);
      combatPress(true);assert.ok(SHOT&&SHOT.foe===last);
      // Letting go early puts it back.
      fightTick(.1);assert.ok(!shotUp('mouse')&&!FX.length&&cnt(w.ammo)===3);
      combatPress(true);let left=0;while(SHOT.p<1&&left<4){fightTick(1/60);left+=1/60}
      assert.ok(left>.5&&left<1.4,id+' ring '+left);
      assert.ok(shotUp('mouse'));assert.equal(cnt(w.ammo),2);
      const shot=FX.find(f=>f.k==='pj');
      assert.ok(shot.precision);assert.ok(Math.abs(shot.vy)<1e-9);
      updFX(1);assert.ok(last.hp<ET.shade.hp);
      fightReset()
    }
    console.log('Corner clearance and first arrow impact passed')
  }
  testVolley();


  function testSight(){
    function watch(distance,type="shade"){
      reset();G.T=12*60;P.mv=2;
      const e=spawnE(type,P.x+distance,P.y,"wander");
      e.fa=Math.PI;e.wt=20;
      return e
    }
    function advance(e,dt){updE(e,dt,hyp(e.x-P.x,e.y-P.y))}
    // A single glance cannot credit a future polling interval.
    let e=watch(4),door=I(52,50);
    advance(e,.01);assert(e.peek&&e.aw>0&&e.aw<.02);
    st[door]=DOOR;P.y+=.2;advance(e,.05);
    assert(!e.peek&&!e.aw&&e.s==="wander");
    e=watch(1);e.fa=0;
    assert(!canSee(e,1,sightR(e)));
    for(let i=0;i<8;i++)advance(e,.05);
    assert(!e.peek&&!e.aw);
    e.fa=Math.PI;advance(e,.05);assert(e.peek&&e.s==="wander");
    // A comfortable window for a crossing, sustained close exposure still
    // alerts. Check the same exposure at different update rates.
    for(const dt of [1/20,1/60,1/120]){
      e=watch(4);
      let elapsed=0;
      while(e.s!=="chase"&&elapsed<2){advance(e,dt);elapsed+=dt}
      assert(e.seen&&elapsed>=1.05&&elapsed<1.3,"seen after "+elapsed);
      const last=e.tx;
      for(let y=20;y<=80;y++)st[I(52,y)]=WALL;st[door]=DOOR;shp[door]=80;hordeInvalidate();P.x-=.35;
      for(let i=0;i<Math.round(1.45/dt);i++)advance(e,dt);
      assert(e.s==="chase"&&!e.seen&&e.tx===last);
      for(let i=0;i<Math.round((stealthMemory()-1.55)/dt);i++)advance(e,dt);
      assert(e.s==="chase"&&!e.seen);
      for(let i=0;i<Math.round(.25/dt);i++)advance(e,dt);
      assert(e.s==="go"&&!e.seen&&e.probes===2&&e.hunt>0);
      st[door]=0;advance(e,dt);assert(!e.seen&&e.aw<.3);
      e=watch(3);P.sneak=true;
      for(let i=0;i<Math.round(2/dt);i++)advance(e,dt);
      assert(e.peek&&e.aw>0&&e.aw<.8&&!e.seen)
    }
    // Running beyond sight works even in an open street. A search ends
    // for good if no one sees or hears the player again.
    for(const risk of ["story","normal","hard"]){
      e=watch(2);G.ev.survivor={risk};e.s="chase";advance(e,.03);
      P.x-=24;let left=0,calm=0;
      for(let i=0;i<700;i++){advance(e,.05);if(e.s==="chase")left+=.05;if(e.s==="wander"&&!calm)calm=i*.05}
      assert(Math.abs(left-{story:3.4,normal:6,hard:9}[risk])<.2,risk+" "+left);
      assert(calm>left+3&&!e.seen&&!e.aw,risk+" "+calm)
    }
    reset();
    console.log("Consistent exposure, stealth, line-of-sight breaks and pursuit expiry passed")
  }
  testSight();

  function testGrassCover(){
    const random=Math.random,oldFG=FG;
    Math.random=mulberry(471);FG={};
    for(const dt of [1/20,1/60,1/120]){
      reset();P.sneak=true;P.mv=0;hordeGlow=false;
      const patch=I(50,50),next=I(52,50);
      st[patch]=BUSH;fl[next]=FIELD;
      const scout=spawnE("legion",52.5,50.5,"wander");
      scout.fa=Math.PI;
      function wait(t){for(let i=0;i<Math.round(t/dt);i++)grassTick(dt)}
      assert(canSee(scout,2,sightR(scout)));
      wait(.7);P.mv=1;wait(.1);P.mv=0;wait(.95);
      assert(!(P.grassLeft>0));
      wait(.05);assert.equal(P.grassLeft,2);
      assert(!canSee(scout,2,sightR(scout)));
      scout.x=51.7;assert(canSee(scout,1.2,sightR(scout)));
      scout.x=53.5;
      noise(P.x,P.y,6);hearNoise();assert.equal(scout.s,"go");
      // Crossing unprotected ground spends the reserve. Standing barley
      // pauses that clock, stopping in the patch recharges it.
      P.x++;P.mv=1;wait(1.5);assert(Math.abs(P.grassLeft-.5)<1e-6);
      P.x++;wait(.5);assert(Math.abs(P.grassLeft-.5)<1e-6);
      P.mv=0;wait(1);assert.equal(P.grassLeft,2);
      P.x--;P.mv=1;wait(2);assert.equal(P.grassLeft,0);
      P.x++;P.mv=0;wait(1);assert.equal(P.grassLeft,2);
      const beside=I(52,51),old=fl[beside];fl[beside]=FIELD;
      findCtx(next);
      assert(nearActions.filter(a=>a.lb==="보리 거두기").length>=2);
      assert.equal(CTX[0].lb,"보리 거두기");
      assert.notEqual(CTX[1]?.lb,CTX[0].lb);
      fl[beside]=old;
      P.act={};wait(.05);P.act=null;assert.equal(P.grassLeft,0);
      FG[next+"b"]=G.T+150;wait(1.2);assert.equal(P.grassLeft,0);
      G.ev.grow={[next]:{id:"barley",ripe:true}};wait(1);
      assert.equal(P.grassLeft,2);
      P.swing=.2;wait(.05);assert.equal(P.grassLeft,0);P.swing=0;
      G.ev.grow[next].dead=true;wait(1.2);assert.equal(P.grassLeft,0);
      delete FG[next+"b"];P.x-=2;wait(1);assert.equal(P.grassLeft,2);
      P.sneak=false;wait(.05);assert.equal(P.grassLeft,0);
      P.sneak=true;G.T=22*60;P.lampOn=true;P.eq.off={id:"lamp",c:10};
      wait(1.2);assert.equal(P.grassLeft,0);
      P.lampOn=false;wait(1);assert.equal(P.grassLeft,2)
    }
    reset();Math.random=random;FG=oldFG;
    console.log("Outdoor concealment, crossings, hearing, close detection, harvest and lighting passed")
  }
  testGrassCover();

  function testHearing(){
    reset();
    const scout=spawnE("shade",53.5,50.5,"chase");
    const far=spawnE("shade",59.5,50.5,"wander"),gone=spawnE("shade",66.5,50.5,"wander");
    const near=spawnE("shade",54.5,50.5,"wander");
    scout.tx=P.x;scout.ty=P.y;
    hordeAlert(scout);
    assert.equal(near.s,"go");assert(!near.seen);
    assert.equal(far.s,"go");assert.equal(gone.s,"wander");
    near.s="chase";near.tx=58;hordeAlert(near);
    assert.equal(gone.s,"wander"); // no relay in the same breath
    reset();
    IN.kx=1;
    // A footfall is emitted on contact after the first short stride.
    for(let i=0;i<10&&!NZ.some(z=>z.foot);i++)footwork(.05,0);
    const sound=NZ.find(z=>z.foot);
    assert(sound&&sound[2]<2.6);
    const walker=spawnE("shade",P.x+2.8,P.y,"wander");
    hearNoise();assert.equal(walker.s,"wander");
    IN.kx=0;
    reset();
    const e=spawnE("shade",54.5,50.5,"chase");
    e.aw=1;e.seen=0;e.fa=0;
    const step=[50.5,50.5,5.5,1];step.foot=true;
    NZ.push(step);hearNoise();
    // Hunting by ear: every step moves the place they run to.
    assert(e.s==="chase"&&!e.seen&&e.tx===50.5&&e.trail>0);
    const again=[51.5,50.5,5.5,1];again.foot=true;
    NZ.push(again);hearNoise();assert.equal(e.tx,51.5);
    P.x=28.5;
    for(let j=0;j<440;j++)updE(e,.05,hyp(e.x-P.x,e.y-P.y));
    assert.equal(e.s,"wander");assert(!e.aw&&!e.hear&&!e.seen&&!e.soundMark);
    reset();
    const buddy=spawnE("legion",52.5,50.5,"wander");
    buddy.raid=1;
    noise(51.5,50.5,6,12);hearNoise();
    assert.equal(buddy.s,"wander");
    stealthStone(55.5,50.5);hearNoise();assert(buddy.lured&&buddy.tx===55.5);
    console.log("Quiet steps, pursuit by ear, called allies and raid distractions passed");
  }
  testHearing();

  function testHiding(){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
    newGame("d40",420);EN=[];GI=[];NZ=[];PANEL=null;
    const house=G.home;
    function beside(kind){
      const o=OB.find(item=>item.b===house&&item.t===kind);
      assert(o&&hidePlace(o),kind);
      const k=I(o.x,o.y);
      const floor=[-MW,1,-1,MW].map(i=>k+i).find(i=>!solid(i)&&bid[i]===house);
      assert(floor);moveToTile({x:floor%MW+.5,y:(floor/MW|0)+.5});
      P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);
      findCtx(k);return o
    }
    function restore(){
      saveGame();const sv=hasSave();
      assert(sv.p.haven&&sv.p.haven.cell===P.haven.cell);
      loadGame(sv);sessionStart(false);assert(hiding()&&hideObject())
    }
    // An interrupted or witnessed entry never teleports the survivor into cover.
    const bed=beside("bed");
    assert(CTX[0].lb==="잠자기"&&CTX[1].hide);
    CTX[1].fn();assert(P.act);cancelAct();assert(!hiding());
    enterHide(bed);assert(P.act);
    // The bed can face any wall, so choose an unobstructed witness tile.
    const sight=[-MW,1,-1,MW].map(d=>countryCell(P)+d).find(k=>!solid(k)&&bid[k]===house);
    assert(sight);
    const watcher=spawnE("legion",sight%MW+.5,(sight/MW|0)+.5,"chase");
    watcher.fa=Math.atan2(P.y-watcher.y,P.x-watcher.x);
    assert(hideWitness());finishTask();assert(!hiding());
    enterHide(bed);assert(!P.act&&!hiding());
    EN=[];enterHide(bed);P.x+=3;finishTask();assert(!hiding());
    // Crouching gives priority to cover. No light, movement, attack or noise leaks out.
    P.sneak=true;P.lampOn=true;beside("bed");
    assert(CTX[0].hide);CTX[0].fn();
    assert(P.act&&!P.act.nz);finishTask();
    assert(hiding()&&hideObject()===bed&&!P.lampOn&&!nearActions.length);
    const at=[P.x,P.y],hp=P.hp;
    IN.kx=1;footwork(.1,0);IN.kx=0;attack();shove();
    assert.deepEqual([P.x,P.y],at);assert(!NZ.length&&!P.strike&&!P.shoveT);
    assert(!canSee(watcher,1,10));hurtP(watcher);assert.equal(P.hp,hp);
    restore();assert.equal(hideObject().t,"bed");
    const key={preventDefault(){}};
    hideInput("e",{...key,repeat:true},true);assert(hiding());
    hideInput("e",key,true);assert(!hiding()&&P.sneak);
    assert(canSee(watcher,1,10));
    // The same home storage stays searchable. Hiding neither rolls nor takes its loot.
    P.sneak=false;
    const shelf=beside("shelf"),k=I(shelf.x,shelf.y);
    assert(closet(shelf)&&CTX[0].box===shelf&&CTX[1].hide);
    const stock=JSON.stringify(packI(shelf.inv)),searched=!!shelf.srch;
    const entry=[4,5,6].map(d=>chroniclePlan(G.seed,d).active).find(e=>e.id==="search");
    G.T=entry.start;G.lh=G.T/60|0;chronicleTick(.05,.05*GMS);
    findCtx(k);assert(CTX[0].hide);CTX[0].fn();finishTask();
    assert(hiding()&&hideObject()===shelf);
    // Follow a scheduled squad from its actual gate through the door and back
    // outside. Save mid-search and resume with the patrol still in the room.
    let ev=chronicleEvent();
    const team=ev.raid.teams.findIndex(t=>t&&t.route.some(s=>s.building===house));
    assert(team>=0);
    let entered=false;
    for(let n=0;n<1400&&!ev.passedHide&&G.T<entry.end;n++){
      const dt=.05;G.T+=dt*GMS;chronicleTick(dt,dt*GMS);updEnemies(dt);hideTick();
      const soldier=EN.find(e=>e.raid===team+1);
      assert(soldier&&soldier.s!=="chase"&&!soldier.seen);
      if(!entered&&P.haven.inside){
        entered=true;assert.equal(bid[I(soldier.x|0,soldier.y|0)],house);
        assert(P.haven.level>=3);
        restore();assert(P.haven.inside&&P.haven.cell===k);
        ev=chronicleEvent()
      }
    }
    assert(entered&&hiding()&&!P.haven.inside);
    assert.equal(ev.passedHide,"shelf");assert.equal(P.hp,hp);
    assert.equal(JSON.stringify(packI(hideObject().inv)),stock);
    assert.equal(!!hideObject().srch,searched);
    G.T=entry.end;chronicleTick(.05,.05*GMS);
    assert.equal(G.ev.chronicle.concealed,1);
    assert(!EN.some(e=>e.raid));leaveHide();assert(!hiding());
    // An empty, previously searched wardrobe still works. A lost shelter must
    // release the player, even if its old cell survives in a saved game.
    const empty=OB[oid[k]];empty.inv=[];empty.srch=1;
    findCtx(k);assert(CTX[0].hide);CTX[0].fn();finishTask();
    assert(hiding());saveGame();const stale=hasSave();stale.p.haven.kind="bed";
    loadGame(stale);sessionStart(false);assert(!hiding());
    const restored=OB[oid[k]];enterHide(restored);finishTask();assert(hiding());
    st[k]=0;hideTick();assert(!hiding());st[k]=FURN;
    console.log("Beds, wardrobes, interrupted entry, real patrol passage, cover save and release passed")
  }
  testHiding();
  function testShelterGuide(){
    const oldOpen=openMap;
    openMap=()=>{};
    try{
      for(const seed of [1,37,420,1921,4410,50000]){
        setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:seed%2?"first":"quarter"};
        newGame("d40",seed);EN=[];GI=[];NZ=[];PANEL=null;seen.fill(0);
        // The player knows home. Unseen neighbouring houses cannot be selected.
        const b=BL[G.home],door=[];
        for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){
          const k=I(x,y);
          if((x===b.x0||x===b.x1||y===b.y0||y===b.y1)&&(st[k]===DOOR||st[k]===DOORO))door.push(k)
        }
        assert(door.length);
        const k=door[0],outside=[k+1,k-1,k+MW,k-MW].find(j=>bid[j]<0&&!solid(j));
        assert(outside);
        P.x=outside%MW+.5;P.y=(outside/MW|0)+.5;
        door.forEach(k=>{st[k]=DOOR;lck[k]=1});
        assert.equal(coverRoute(),null,"locked door");
        door.forEach(k=>{lck[k]=0;bhp[k]=100});
        assert.equal(coverRoute(),null,"barricade");
        door.forEach(k=>bhp[k]=0);
        G.fires=[{b:G.home}];assert.equal(coverRoute(),null,"fire");G.fires=[];
        markCover();
        assert(coverTarget()&&coverTarget().b===b.id);
        const way=journeyPath();
        assert(way.length&&way.some(p=>countryCell(p)===k));
        const pin=G.ev.pin.coverCell;
        saveGame();loadGame(hasSave());sessionStart(false);
        assert.equal(G.ev.pin.coverCell,pin);
        const target=coverTarget();
        for(const p of way){
          const v=countryCell(p);
          if(st[v]===DOOR)st[v]=DOORO;
          assert(!solid(v));P.x=p.x;P.y=p.y;visitPin();
          assert(G.ev.pin,"walking close must not dismiss the shelter")
        }
        assert(hideReach(target));
        P.fa=Math.atan2(target.y+.5-P.y,target.x+.5-P.x);
        findCtx();assert(CTX[0]?.hide&&CTX[0].cell===pin);
        pressNearby(0);cancelAct();assert(coverTarget()===target);
        enterHide(target);finishTask();assert(hiding()&&!G.ev.pin);
        hideTick();assert.equal(P.haven.cue,"still");
        const pos=countryCell(P);
        const approach=[1,-1,MW,-MW].map(n=>pos+n).find(v=>!solid(v)&&bid[v]===b.id);
        assert(approach);
        const guard=spawnE("legion",approach%MW+.5,(approach/MW|0)+.5,"go");
        guard.fa=Math.atan2(P.y-guard.y,P.x-guard.x);
        assert(watchesPosition(guard,1,10)&&!canSee(guard,1,10));
        waitSpeed=4;hideTick();assert.equal(waitSpeed,1);assert.equal(P.haven.cue,"danger");
        guard.fa+=Math.PI;hideTick();assert.notEqual(P.haven.cue,"clear");
        EN=[];hideTick();G.T+=GMS*.8;hideTick();assert.equal(P.haven.cue,"wait");
        // A second guard enters while we are listening. Require another full lull.
        EN=[guard];hideTick();G.T+=GMS;EN=[];hideTick();assert.equal(P.haven.cue,"wait");
        G.T+=GMS*1.3;hideTick();assert.equal(P.haven.cue,"clear");
        saveGame();loadGame(hasSave());sessionStart(false);assert.equal(P.haven.cue,"clear");
        const first=fpActive();P.fa=.91;
        if(first)assert(Math.abs(Math.cos(coverBearing(Math.cos(P.fa),Math.sin(P.fa))))<1e-6);
        leaveHide();assert(P.sneak&&(!first||P.fa===.91));
        G.ev.pin={coverCell:pin,x:pin%MW+.5,y:(pin/MW|0)+.5};
        G.fires=[{b:G.home}];visitPin();assert(!G.ev.pin)
      }
    }finally{openMap=oldOpen}
    console.log("Known shelters, locked doors, fire, arrival, interrupted entry, two guards and saved exit cues passed")
  }
  testShelterGuide();



  function testRoads(){
    const draw=(seed)=>{
      G.seed=seed;
      const s={count:0,deck:[]};
      return Array.from({length:roadStories.length+1},(_,i)=>roadDeal(s,roadRandom(i)))
    };
    reset("inf");fightReset();closePanel();
    assert.equal(roadStories.length,18);
    const a=draw(20);
    assert.equal(new Set(a.slice(0,-1)).size,roadStories.length);
    assert.notEqual(a.at(-2),a.at(-1));
    assert.deepEqual(a,draw(20));assert.notDeepEqual(a,draw(21));
    for(const t of roadStories){
      assert(IT[t.art]);assert.equal(t.choices.length,2);
      assert(t.choices.some(c=>!c.cost));
      assert.notEqual(t.choices[0].later,t.choices[1].later);
      for(const c of t.choices){
        assert(c.text&&c.reply&&c.later&&c.time>0&&c.gift.length);
        for(const pair of [...c.gift,...(c.goods||[]),...(c.cost?[c.cost]:[])])assert(IT[pair[0]]&&pair[1]>0)
      }
    }
    newGame("d40",420);EN=[];P.x=P.y=48.5;P.fa=0;G.T=600;
    computeVis();delete G.ev.roads;
    for(let i=0;i<300;i++)roadTick(.05);
    assert(!roadCurrent());
    let s=roadState();
    assert.equal(s.next,2);
    s.walk=120;roadTick(.05);assert(!roadCurrent(),"no traveller on the first day");
    G.T=DAYMIN+600;
    s.walk=200;roadTick(.05);assert(!roadCurrent(),"the shared calendar leaves the second day quiet");
    G.T=3*DAYMIN+600;
    s.walk=10;roadTick(.05);assert(!roadCurrent(),"a short walk should be quiet");
    for(let i=0;i<300;i++)roadTick(.05);
    assert.equal(s.walk,10);
    s.walk=200;
    G.ev.chronicle.active={id:"search",end:G.T+150};
    roadTick(.05);assert(!roadCurrent());
    G.ev.chronicle.active=null;
    roadTick(.05);
    let v=roadCurrent();assert(v&&v.id);
    assert.equal(bid[countryCell(v)],-1);
    assert.equal(bid[countryCell(v.goal)],-1);
    assert(s.next>=day()+4&&s.next<=day()+6&&roadOccupied());
    assert(roadReserved(countryCell(v)));
    assert(!PANEL&&!P.act);
    saveGame();loadGame(hasSave());sessionStart(false);
    assert.equal(roadCurrent().key,v.key);
    v=roadCurrent();P.x=v.x;P.y=v.y;PANEL="road";
    const story=roadStory(v),index=story.choices.findIndex(c=>!c.cost),c=story.choices[index];
    roadChoose(index,v.key);assert(P.act);cancelAct();
    assert(!roadState().back&&roadCurrent()===v);
    const commit=(i)=>{
      PANEL="road";roadChoose(i,v.key);
      let act=P.act;P.act=null;act.fn();act.fn()
    };
    commit(index);
    s=roadState();assert.equal(s.back.choice,index);
    assert(s.next>day()&&s.next<=day()+3&&v.leaving>0);
    assert.equal(G.ev.chronicle.history.filter(h=>h[1].includes(c.reply)).length,1);
    saveGame();loadGame(hasSave());sessionStart(false);
    s=roadState();assert(s.back.id===v.id);
    G.T=(s.next-1)*DAYMIN+600;EN=[];P.x=P.y=48.5;P.fa=0;
    computeVis();roadTick(.05);s.walk=8;roadTick(.05);
    v=roadCurrent();assert(v&&v.id===story.id&&v.choice===index);
    P.x=v.x;P.y=v.y;
    const before=cnt(c.gift[0][0]);
    commit(0);
    assert(!s.back&&v.leaving>0);
    assert.equal(cnt(c.gift[0][0]),before+c.gift[0][1]);
    assert.equal(G.ev.chronicle.history.filter(h=>h[1].includes(c.later)).length,1);
    assert(s.next>=day()+4&&s.next<=day()+6);
    console.log("Seeded rare travellers, raid exclusion, interrupted choices, reunion and save continuity passed")
  }
  testRoads();

  function testStreetScenes(){
    newGame("d40",132);
    const oldDay=day(),c=chronicleReady(),ruins=G.ev.ruins;
    delete G.ev.ruins;delete G.ev.quietFrom;
    delete c.streetEdition;chronicleWelcome(false);
    assert.equal(c.legacyDay,oldDay);
    assert.deepEqual(chronicleHour(oldDay),chroniclePlan(G.seed,oldDay,true));
    assert.deepEqual(chronicleHour(oldDay+1),chroniclePlan(G.seed,oldDay+1));
    G.ev.ruins=ruins;G.ev.quietFrom=1;
    G.T=15*DAYMIN+18*60;
    EN=[];NZ=[];P.running=false;
    function begin(id){
      let e={id,seed:441,start:G.T,end:G.T+240,rank:1};
      c.active=e;townStart(e);assert(e.point,id);
      P.x=e.point.x;P.y=e.point.y;P.act=null;
      assert.equal(streetActive(),e);assert(districtReserved(countryCell(e.point)));
      assert(dispatchStory(e,e,false).includes("현장 위치 표시"));
      return e
    }
    function collect(e,n=0){
      const ctx=[];streetContext(ctx);assert(ctx[0],e.id);
      ctx[0].a[n].fn();assert(P.act,e.id);
      let job=P.act;P.act=null;job.fn();
      assert(e.collected,e.id);
      let count=c.history.length;job.fn();assert.equal(c.history.length,count);
      assert(!streetAvailable(e))
    }
    for(const a of streetScenes){
      let e=begin(a.id);
      if(a.id==="loom")assert.equal(townVolume(P.x,P.y),.45);
      if(a.id==="flock"){streetUse(e,false);assert(!P.act);P.sneak=true}
      if(a.id==="pitchers"){waterCont()[0].bad=2;P.thi=30}
      if(a.id==="wick"){streetUse(e,false);assert(!P.act);P.eq.off=give("lamp",1);P.lampOn=true}
      if(a.id==="embers")assert(climateSite().fire);
      if(a.id==="clapper"){NZ=[];townTick(e,.05,.23);assert(NZ.length)}
      collect(e);
      if(a.id==="pitchers"){assert.equal(P.thi,100);assert(!waterCont()[0].bad)}
      if(a.id==="wick")assert(streetLit(e));
      if(a.id==="clapper"){NZ=[];e.next=0;townTick(e,.05,.23);assert(!NZ.length)}
      if(a.other){
        e=begin(a.id);collect(e,1);
        if(a.id==="embers")assert(!climateSite().fire)
      }
    }
    let birds=begin("pigeons");P.running=true;P.sneak=false;NZ=[];
    townTick(birds,.05,.23);assert(birds.collected&&NZ.length);P.running=false;
    const net=begin("cast");streetUse(net,false);let pending=P.act;P.act=null;
    G.T=net.end;pending.fn();assert(!net.collected&&!streetActive());
    const well=begin("pitchers");collect(well);
    saveGame();loadGame(hasSave());sessionStart(false);
    assert(streetActive().collected&&!streetAvailable(streetActive()));
    console.log("Ten street scenes, legacy calendar, event choices, expiry and save passed")
  }
  testStreetScenes();



  function testFirstPerson(){
    reset();PANEL=null;
    assert(!fpActive());
    G.ev.survivor={view:"first",risk:"normal"};
    P.fa=0;IN.ky=-1;ticks(.33);
    assert(P.x>51&&Math.abs(P.y-50.5)<.001&&P.fa===0);
    IN.ky=0;IN.kx=1;kineticsReset();
    const x=P.x;ticks(.33);
    assert(P.y>51&&Math.abs(P.x-x)<.001&&P.fa===0);
    reset();G.ev.survivor={view:"first",risk:"normal"};
    const door=I(51,50);
    st[door]=DOOR;lck[door]=0;
    findCtx();assert.equal(fpFocus(),door);
    assert.equal(CTX[0].lb,"문 잠그기");
    assert(foleyPath(P.x,P.y+2).pan>.5);
    assert(foleyPath(P.x-2,P.y).rear);
    P.fa=Math.PI;findCtx();
    assert(foleyPath(P.x,P.y+2).pan<-.5);
    assert(!foleyPath(P.x-2,P.y).rear);
    assert(!CTX[0]||CTX[0].cell!==door);
    assert(nearActions.some(a=>a.cell===door));
    assert.equal(fpSide(1,0),4);
    fpAngle=P.fa;fpX=P.x;fpY=P.y;fpFocal=200;
    assert(!fpProject(P.x+1,P.y,1));
    assert(Math.abs(fpProject(P.x-1,P.y,1).x-CW/2)<1e-8);
    P.fa=Math.PI/2;IN.ky=-1;ticks(.33);
    assert(P.y>51&&Math.abs(P.x-50.5)<.001);
    IN.ky=0;
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:"first"};
    newGame("d40",420);assert(fpActive()&&!P.eq.main);
    P.fa=1.1;saveGame();const sv=hasSave();
    loadGame(sv);sessionStart(false);
    assert(fpActive()&&Math.abs(P.fa-1.1)<.001);
    // Simulate a save from before either play modes or camera selection.
    delete G.ev.survivor.playMode;delete G.ev.survivor.view;saveGame();loadGame(hasSave());sessionStart(false);
    assert(!fpActive()&&G.seed===420);
    setup=null;
    console.log("First-person steering, focus, projection, positional audio, save and old default passed")
  }
  testFirstPerson();
  function testDualLook(){
    const gain=OPT.turnTouch;
    OPT.turnTouch=1;OPT.lookDrag=1;
    for(const hz of [30,60,120]){
      reset("d40");PANEL=null;STATE="play";resetControls();
      G.ev.survivor={view:"first",risk:"normal"};
      const d=fpDrag={id:14,nativeId:3,x:0,y:0,dx:0,dy:0,mouse:false};
      fpPitch=0;
      const left=hand.touch={id:11,nativeId:8,left:true,x:60,y:150};
      moveStick(left,[60,95]);
      fpSampleLook(d,[2,1]);fpStep(1/hz);
      assert(!d.moved&&P.fa===0&&fpPitch===0);
      for(let i=1;i<=hz;i++){
        fpSampleLook(d,[CW*.2*i/hz,-CH*.1*i/hz]);
        updPlayer(1/hz,GMS/hz);
      }
      assert(P.x>51&&P.y>50.5&&P.fa>0&&P.fa<.74);
      endNativeTouch({type:"touchend",touches:[{identifier:8}]});
      assert.equal(hand.touch,left);assert.equal(fpDrag,null);
      assert(Math.abs(P.fa-.74)<1e-6&&Math.abs(fpPitch-.089)<1e-6);
      assert(!d.dx&&!d.dy);
      endNativeTouch({type:"touchcancel",touches:[]});
      assert(!hand.touch&&!IN.jy);
      fpDrag={id:15,moved:true,x:0,y:0,dx:28,dy:0,mouse:false};
      resetControls();fpStep(1/hz);
      assert(!fpDrag&&Math.abs(P.fa-.74)<1e-6)
    }
    OPT.lookDrag=0;
    // The stick under the right thumb: the same turn at every frame rate,
    // on for as long as it is held, back at once, still when it is let go.
    const turns=[30,60,120].map(hz=>{
      reset("d40");PANEL=null;STATE="play";resetControls();G.ev.survivor={view:"first",risk:"normal"};
      const d=fpDrag={id:14,x:200,y:100,dx:0,dy:0,mouse:false};P.fa=0;fpPitch=0;
      fpSampleLook(d,[203,102]);fpStep(1/hz);assert(!d.moved&&P.fa===0);
      fpSampleLook(d,[320,100]);assert(d.x===276&&d.px===44);
      let sum=0,was=P.fa;for(let i=0;i<hz/2;i++){fpStep(1/hz);sum+=angD(P.fa,was);was=P.fa}
      assert(sum>2&&sum<3.3&&fpPitch===0,"half a second turns to look back: "+sum);
      fpSampleLook(d,[260,100]);fpStep(1/hz);assert(angD(P.fa,was)<0,"turning back answers at once");
      fpDrag=null;was=P.fa;fpStep(1/hz);assert.equal(P.fa,was);
      const left=hand.touch={id:11,left:true,x:60,y:150};moveStick(left,[60,141]);assert(IN.jy<0,"nine pixels walk");
      moveStick(left,[60,110]);assert(IN.jy<-.99);moveStick(left,[60,60]);assert(left.y<110);moveStick(left,[60,115]);assert(IN.jy>0,"and turn round");
      resetControls();return sum
    });
    assert(Math.max(...turns)-Math.min(...turns)<.15);
    OPT.turnTouch=gain;fpPitch=0
  }
  testDualLook();
  function testHudTaps(){
    reset();resetControls();PANEL=null;STATE="play";
    const oldRoot=ROOT,hit=document.elementFromPoint;
    const button={setPointerCapture(){},closest(){return this}};
    const tap={pointerId:12,clientX:230,clientY:104,preventDefault(){}};
    const release={...tap,type:"pointerup"};
    const door=I(51,50);
    st[door]=DOOR;lck[door]=0;P.sneak=true;findCtx();
    ROOT={};document.elementFromPoint=()=>button;
    try{
      hudTapStart(tap,button,"ctx1");
      hudTapEvent({...tap,type:"pointermove",clientX:260});
      hudTapEvent(release);assert(!P.act);
      hudTapStart(tap,button,"ctx1");
      hudTapEvent({...tap,type:"pointercancel"});hudTapEvent(release);
      assert(!P.act&&!hudTaps.size);
      hudTapStart(tap,button,"ctx1");
      st[door]=DOORO;hudTapEvent(release);
      assert.equal(st[door],DOORO);
      st[door]=DOOR;lck[door]=1;findCtx();hudTapStart(tap,button,"ctx1");
      canvasTouch({pointerId:7},[CW*.25,130]);
      assert(hand.touch.moved);
      moveStick(hand.touch,[CW*.25,80]);assert(JS.on);
      hudTapEvent({...release,pointerId:7});assert(JS.on&&!P.act);
      hudTapEvent(release);
      // The stick rests under the thumb: a tremor keeps the action, a push walks again.
      assert(P.act&&!JS.on&&hand.touch&&hand.touch.rest&&!hudTaps.size);
      assert.equal(P.act.lb,"자물쇠 두드리는 중");
      moveStick(hand.touch,[CW*.25+6,86]);assert(!JS.on&&P.act&&hand.touch.rest);
      moveStick(hand.touch,[CW*.25,58]);assert(JS.on&&!hand.touch.rest);
      footwork(.05,0);assert(!P.act);
      stopStick();hand.touch=null;st[door]=DOOR;lck[door]=0;
      hudTapStart(tap,button,"survey");
      FOCUS.touch={auto:true};ATKH=true;interruptGestures();
      assert(!FOCUS.touch&&!ATKH&&!hudTaps.size)
    }finally{
      ROOT=oldRoot;document.elementFromPoint=hit;resetControls()
    }
    console.log("Independent touch controls, changed targets, lock interruption and rotation cancellation passed")
  }
  testHudTaps();
  function testHarbourLesson(){
    const keys=[slotKey(1),slotKey(2),slotKey(3),RKEY,SLOT_LAST],snapshot=()=>keys.map(k=>localStorage.getItem(k));
    const original=snapshot();
    keys.forEach((k,i)=>localStorage.setItem(k,"campaign"+i));
    const before=snapshot();
    for(const view of ["first","quarter"]){
      STATE="title";startLesson(view);
      const m=lesson.map;
      assert.equal(fpActive(),view==="first");
      assert(!EN.length&&!P.eq.main&&!P.inv.length&&lesson.stage===1);
      P.x=42.35;P.y=53.84;findCtx();lessonGuide();
      assert.equal(lesson.stage,2);assert.equal(CTX[0].box,m.box);
      lootSearch(m.box,false);ticks(1);
      assert(goods&&goods.source===m.box);goodsTake();ticks(5);
      assert(!goods&&lesson.stage===3&&cnt("skin")===1);
      drinkIt(P.inv.find(it=>it.id===P.hot[0]));ticks(.25);
      assert(lesson.drank&&P.thi>75&&lesson.stage===4);
      P.x=46.15;P.y=54.5;ticks(.16);
      assert(lesson.stage===7&&EN.length===1);
      startListening();P.sneak=true;ticks(.2);
      assert(lesson.listened&&lesson.sneaked);
      P.x=59.5;P.y=46.57;ticks(.2);
      assert(codexAtDock()&&lesson.stage===8);
      assert.equal(CTX[0].lb,"배에 오르기");
      P.hp=0;die("test");saveGame();delSave();setRec({});
      assert(!G.over&&P.hp>=30);
      startLesson(view);assert(!EN.length&&lesson.stage===1);
      exitLesson();
      assert(!lesson&&!P&&!G&&STATE==="title");
      assert.deepEqual(snapshot(),before)
    }
    keys.forEach((k,i)=>original[i]==null?localStorage.removeItem(k):localStorage.setItem(k,original[i]));
    STATE="play";reset();resetControls()
  }
  testHarbourLesson();
  function testHideLesson(){
    const save=localStorage.getItem(SKEY),prev=localStorage.getItem(slotKey(2));
    for(const [view,kind,early] of [["first","bed",false],["quarter","shelf",false],["first","shelf",true],["quarter","bed",true]]){
      STATE="title";startLesson(view,true);
      const l=lesson,s=l.sweep,k=countryCell(l.map.exit),e=s.man;
      assert(l.quick&&l.stage===4&&EN.length===1);
      ticks(8,.05);assert(s.phase==="knock"&&e.x>45&&st[k]===DOOR);
      P.x=38.5;P.y=kind==="bed"?52.5:54.5;P.fa=Math.PI;
      findCtx();assert(CTX[0].hide);pressNearby(0);ticks(.8,.04);
      assert(hiding()&&hideObject().t===kind&&l.stage===5);
      const x=e.x;PANEL="menu";ticks(.5,.05);PANEL=null;assert.equal(e.x,x);
      ticks(1.8,.04);
      assert(st[k]===DOORO&&P.haven.inside&&!s.safe&&e.x<44);
      if(early){
        leaveHide();ticks(.3,.05);assert(!hiding()&&s.retry&&!s.passed&&l.stage===4);
        P.fa=Math.PI;findCtx();pressNearby(0);ticks(.8,.04);
        assert(hiding()&&l.stage===5)
      }
      let closest=99;
      for(let i=0;i<630&&!s.safe;i++){
        update(.04);
        closest=Math.min(closest,e.x);
        assert(P.hp===100&&!G.over&&hiding())
      }
      assert(closest<39.6&&s.safe&&s.passed===kind&&!P.haven.inside&&st[k]===DOOR);
      leaveHide();ticks(.32,.04);assert(l.stage===6&&P.sneak);
      ticks(4,.04);assert.equal(l.guard,e);assert.equal(EN.length,1);
      P.x=43.45;P.y=54.5;P.fa=0;findCtx();pressNearby(0);
      ticks(.4,.04);assert(lck[k]===PLAYER_BOLT&&st[k]===DOOR);
      pressNearby(0);assert(!lck[k]&&st[k]===DOOR);
      if(view==="first")IN.ky=-1;else{IN.kx=.8944;IN.ky=.4472}
      ticks(2.24,.04);assert.equal(st[k],DOORO);assert(P.x>45);
      exitLesson();assert(!lesson&&!G&&!P);
      assert.equal(localStorage.getItem(SKEY),save);assert.equal(localStorage.getItem(slotKey(2)),prev)
    }
    STATE="play";reset();resetControls();
    console.log("Wardrobe, under-bed practice, early exits, pause, quiet door and sentry return passed")
  }
  function testDamagedTown(){
    const land=LAND;LAND=1; // streets of the older map, which old saves still use
    newGame("d40",2);
    caveEnter(false);assert.equal(journeyHome(G.ev.journey),false);caveLeave();
    spawnWave(MAXE-EN.length);
    assert.equal(EN.length,MAXE);
    G.T=DAYMIN+8*60;
    for(let n=0;n<8;n++)rollEvents(8,2);
    assert(!G.ev.migT);assert(EN.length<=MAXE);
    newGame("d40",2);G.ev.survivor.risk="hard";
    const a=chroniclePlan(G.seed,40).active,ev={...a};raidStart(ev,ev.rank);
    const team=ev.raid.teams.find(t=>t&&t.route.length>1&&!t.route.some(s=>s.building===G.home));
    raidEnd(ev);
    const preserve=team.route[0].building;
    for(const b of BL)if(b.id!==preserve&&b.id!==G.home&&b.type!=="tower")burnOut(b);
    const next={...a};raidStart(next,next.rank);
    const troops=EN.filter(e=>e.raid);
    assert(troops.length>0);
    assert.equal(troops.length,new Set(troops.map(e=>e.raid)).size);
    assert(troops.every(e=>next.raid.teams[e.raid-1].route.length));
    raidEnd(next);
    console.log("Underground journey, migration cap and post-fire raids passed")
    LAND=land;
  }
  function testEvening(){
    reset();
    const prevAir=fpAir,quality=OPT.low;
    OPT.low=0;G.T=23*60;P.lampOn=true;P.eq.off=give("lamp",1,{c:55});
    fpAir={still:true,day:0,cave:false,mist:.08,r:8,g:15,b:29,cloud:0,lamp:lightR()};
    fpSeason(fpAir,"",false);assert(fpAir.night===1);
    const bar=I(51,50),target=I(52,50);
    st[bar]=WALL;
    visionSources(1);visionLight.fill(0);visionEmit(P.x,P.y,6.5,1);
    assert.equal(visionLight[target],0);
    assert.equal(fpFire(target,.5,.5),0);
    assert(eveningTrack);
    st[bar]=WIN;visionEmit(P.x,P.y,6.5,1);
    assert(visionLight[target]>.5);
    assert.equal(eveningPoint[target*2],P.x);
    assert.equal(eveningPoint[target*2+1],P.y);
    const prior=visionLight.slice();
    const r={w:80,h:64,wallQ:new Float32Array(80),main:{data:new Uint32Array(80*64)},fDepth:new Float32Array(80*64)};
    const flame={x:CW/2,y:CH/2,d:3,scale:70};
    const paint=()=>{r.main.data.fill(0);eveningGlow(r,{id:"campfire"},flame,CW*.22);return r.main.data.some(v=>v&255)};
    assert(paint());
    r.wallQ.fill(1,40);assert(paint());
    assert(r.main.data.every((v,i)=>i%80<40||v===0));
    r.fDepth.fill(1);assert(!paint());
    r.fDepth.fill(0);r.wallQ.fill(1);assert(!paint());
    assert.deepEqual(prior,visionLight);
    OPT.low=1;visionSources(1);assert(!eveningTrack);
    assert(!paint());
    OPT.low=quality;fpAir=prevAir;reset();
    console.log("Night lamp occlusion, window light, fire depth clipping and low mode passed")
  }
  testEvening();

// Directional help only follows the active pin, and the route cue cannot
// cut through a wall, or send the player past a door before opening it.
{
  const priorPath=OPT.path;
  reset("d40");
  const goal={x:58.5,y:50.5};
  assert.equal(!!navPin(goal),false);
  G.ev.pin=goal;OPT.path=1;
  assert.equal(!!navPin(goal),true);
  assert.equal(!!navPin({x:55.5,y:58.5}),false);
  OPT.path=0;
  assert.equal(!!navPin(goal),false);
  assert.equal(navHop([]),null);
  const path=journeyRoute(I(50,50),I(58,50),false);
  assert.equal(navHop(path).x,57.5);
  st[I(53,50)]=DOOR;
  assert.equal(navHop(path).x,53.5);
  st[I(53,50)]=WALL;
  assert.equal(navHop(path).x,52.5);
  const detour=journeyRoute(I(50,50),I(58,50),false);
  const turn=navHop(detour);
  assert.ok(turn.x<=53.5&&turn.y!==P.y);
  if(priorPath===undefined)delete OPT.path;else OPT.path=priorPath;
}

  function testStrikeFeedback(){
    function scene(view,type,weapon,x){
      reset("d40");PANEL=null;STATE="play";resetControls();
      G.ev.survivor={view:view,risk:"normal"};
      P.eq.main=weapon?give(weapon):null;P.xp.faith=2000;P.fa=0;
      const e=spawnE(type,P.x+x,P.y+.01,"chase");e.fa=Math.PI;e.hp=200;e.cd=5;e.coverCd=9;
      computeVis();return e
    }
    const motion=stillView;
    for(const view of ["quarter","first","third"]){
      let e=scene(view,"legion","sword",1.52);
      attack();assert(!strikeNow(e));ticks(P.strike.delay+.035);
      let f=strikeNow(e);assert(f&&e.hp<200);assert.equal(f.contact.style,"blade");
      assert(f.contact.metal&&strikeForce(f)>0);assert(Math.abs(f.contact.angle-Math.atan2(e.ky,e.kx))<.001);
      stillView={matches:true};assert.equal(strikeForce(f),0);stillView=motion;
      updFX(.65);assert(!strikeNow(e));
      e=scene(view,"shade",null,1.15);
      shove();f=strikeNow(e);assert(f&&f.contact.shadow&&f.contact.style==="push");
      assert(e.fall>0&&e.hp===200);
      e=scene(view,"brute",null,1.18);
      P.eq.off=give("shield");e.wind=.12;shove();
      f=strikeNow(e);assert(f&&f.contact.style==="shield"&&f.kind==="parry");assert(P.riposteT>0);
      e=scene(view,"shade",null,1.15);P.eq.off=give("shield");
      FOCUS.toggle=true;const hp=P.hp,sta=P.sta;
      hurtP(e);assert.equal(P.hp,hp);assert.equal(P.sta,sta-7);
      assert.equal(strikeNow(P).contact.style,"guard");FOCUS.toggle=false;
      e=scene(view,"shade",null,pushReach+ET.shade.r+.36);
      shove();assert(!strikeNow(e));assert.equal(P.missCue.text,"0.4m 더 가까이");
      VIS[I(e.x|0,e.y|0)]=0;
      assert.equal(strikeHint(0,.9,pushReach,false),"");
      e=scene(view,"shade","goad",1.25);attack();
      // Contact is later in the shoulder and first-person cross-body cut.
      const contact=P.strike.delay;
      assert(Math.abs(P.swDur*P.contactFrame-contact)<1e-6);
      assert(contact<=.27);ticks(contact-.044);
      assert(!strikeNow(e)&&e.hp===200);ticks(.084);
      f=strikeNow(e);assert(f&&f.contact.style==="point"&&f.contact.shadow);
      FX=[];assert(!strikeNow(e));
    }
    resetControls();
    console.log("Three views: strike recoil, shields, shoves, range and hidden misses passed");
  }
  testStrikeFeedback();

  function testFishHatches(){
    var saved=setup,random=Math.random;
    setup={job:"carpenter",risk:"normal",trait:"plain",death:"legacy",view:"first"};
    Math.random=mulberry(439);newGame("d40",420);PANEL=null;
    const sites=passageSites(),entry=caveMouth(),base=G.ev.cellars;
    assert.equal(sites.length,3);assert.equal(sites,base.above);
    assert.equal(base.below.length,3);
    const loc=sites.map(s=>countryCell(s));
    for(const s of sites){
      assert(!s.open);assert(passageReserved(countryCell(s)));
      assert(!solid(countryCell(s))&&oid[countryCell(s)]<0);
      assert(journeyRoute(countryCell(entry),countryCell(s),true));
    }
    function stand(s){P.x=s.x;P.y=s.y;PANEL=null;P.act=null;P.swing=0;P.strike=null;P.grabT=0}
    const s=sites[0];stand(s);const ops=[];passageContext(ops);assert.equal(ops.length,1);
    assert.equal(ops[0].a[0].cell,countryCell(s));
    give("plank",1);give("nails",2);const wood=cnt("plank"),nails=cnt("nails");
    PANEL="cellar";passageRepair(0,0);assert(P.act.cellar);cancelAct();assert(!s.open);
    assert.equal(cnt("plank"),wood);assert.equal(cnt("nails"),nails);
    PANEL="cellar";passageRepair(0,0);finishTask();assert(s.open&&base.below[0].open);
    assert.equal(cnt("plank"),wood-1);assert.equal(cnt("nails"),nails-2);
    PANEL="cellar";passageRepair(0,0);assert(!P.act);PANEL=null;
    const bow=spawnE("legion",P.x,P.y-1.5,"chase");
    bow.contact={x:bow.x,y:bow.y};bow.wind=.01;bow.seen=1;bow.second=true;
    const hand=spawnE("runner",P.x,P.y-1,"chase");
    hand.contact={x:hand.x,y:hand.y};hand.wind=.02;hand.grab=.1;hand.lunge=.2;
    G.ev.pin={x:s.x,y:s.y,label:"통로"};passageUse(s);finishTask();
    // Both come after the survivor, without the blow they had begun.
    assert.equal(G.ev.cave.tail.length,2);assert(G.ev.cave.tail.every(q=>q.below&&q.left>1&&!q.wind&&!q.grab&&!q.contact));
    delete G.ev.cave.tail;caveTop.EN.push(bow,hand);
    assert(passageWarning(passageHere(0)).includes("발소리"));
    assert(inCave());assert.equal(countryCell(P),countryCell(passageHere(0)));
    assert(!caveTop.pin);assert(!passageNear(s));
    for(const p of passageSites())assert(journeyRoute(countryCell(caveStairs()),countryCell(p),false));
    saveGame();loadGame(hasSave());sessionStart(false);
    assert(inCave()&&passageHere(0).open);assert.equal(countryCell(P),countryCell(passageHere(0)));
    const second=passageHere(2);
    stand(second);give("oil",1);give("cloth",2);const oil=cnt("oil"),cloth=cnt("cloth");
    PANEL="cellar";passageRepair(2,1);assert(P.act.nz<3);finishTask();
    assert.equal(cnt("oil"),oil-1);assert.equal(cnt("cloth"),cloth-2);
    assert(second.open);passageUse(second);finishTask();assert(!inCave());
    assert.equal(countryCell(P),loc[2]);assert(passageHere(2).open);
    assert(!passageHere(1).open&&passageHere(0).open);
    saveGame();loadGame(hasSave());sessionStart(false);
    assert.deepEqual(passageSites().map(s=>countryCell(s)),loc);
    assert(passageHere(2).open&&passageHere(0).open);
    delete G.ev.cellars;caveEnter(false);saveGame();loadGame(hasSave());sessionStart(false);
    assert(inCave());assert.equal(passageSites().length,3);
    caveLeave();assert.equal(countryCell(P),countryCell(caveMouth()));
    assert(passageSites().every(s=>!s.open));
    for(const seed of [975610903,2711798968,987634380,5]){
      newGame("d40",seed);
      const top=passageSites();assert.equal(top.length,3);
      for(const s of top){
        assert(journeyRoute(countryCell(P),countryCell(s),true));
        stand(s);computeVis();
        for(let i=0;i<8;i++){
          P.fa=i*Math.PI/4;findCtx();
          assert(CTX.some(a=>a&&a.hatch),"lost hatch behind a focused window")
        }
      }
      G.ev.trails.lit=5;
      G.ev.pin={x:top[0].x,y:top[0].y,label:"고른 곳"};
      assert.equal(selectGoal().title,"고른 곳");
      assert(selectGoal().detail.includes("봉화"));
    }
    setup=saved;Math.random=random;
    console.log("Fish-marked cellars: footprints, cancelled repairs, materials, both maps, two-sided travel and cave migration passed")
  }
  function testMapInk(){
    newGame("d40",420);PANEL="map";
    const oldPin=G.ev.pin,px=P.x,py=P.y;
    assert.equal(inkMarks().length,0);
    assert(!inkWrite(-3,0,1));assert(!inkWrite(px,py,22));
    assert(inkWrite(px,py,1).notice);assert(inkWrite(px,py,0).notice);
    assert.equal(inkMarks().length,1);assert.equal(inkMarks()[0].type,0);
    assert.equal(G.ev.pin,oldPin);assert.equal(P.x,px);assert.equal(P.y,py);
    for(let i=0;i<18;i++){seen[I(31+i,32)]=1;inkWrite(31+i,32,i%4)}
    assert.equal(inkMarks().length,16);
    caveEnter(false);PANEL="map";assert.equal(inkMarks().length,0);
    const stairs=caveStairs();seen[countryCell(stairs)]=1;
    assert(inkWrite(stairs.x,stairs.y,3).notice);assert.equal(inkMarks().length,1);
    PANEL=null;loadGame(hasSave());sessionStart(false);
    assert(inCave()&&inkMarks().length===1&&inkMarks()[0].type===3);
    caveLeave();PANEL="map";assert.equal(inkMarks().length,16);assert(inkWrite(px,py,4).notice);
    assert.equal(inkMarks().length,15);
    const a={k:1,dx:0,dy:0,max:12,w:510,h:365},p={x:192,y:204},t={x:241,y:267};
    inkZoom(a,2,p,t);assert.equal(a.dx+255+(p.x-255)*2,t.x);assert.equal(a.dy+182.5+(p.y-182.5)*2,t.y);
    inkZoom(a,.15,t,p);assert(a.k===1&&a.dx===0&&a.dy===0);PANEL=null;
    console.log("Map pan, zoom anchor, mark cap, erasure and underground isolation passed")
  }
  function testTrip(){
    const prev=localStorage.getItem(RKEY),random=Math.random,saved=setup;
    newGame("d40",420);
    const stairs=caveMouth();P.x=stairs.x;P.y=stairs.y;
    G.ev.pin={...stairs,page:3,label:"지하 동굴"};
    visitPin();G.T+=61;visitPin();assert(G.ev.pin.atStairs);
    saveGame();loadGame(hasSave());sessionStart(false);caveEnter(false);
    assert.equal(countryCell(G.ev.pin),countryCell(caveRelic()));caveLeave();
    Math.random=mulberry(4901);
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:"first"};
    newGame("d40",420);
    let h=G.ev.trip;
    assert(h&&h.rows.length===1&&h.rows[0][2]===1);
    G.T+=6;routeRemember(0);
    assert.equal(h.rows.length,1);
    G.T+=6;P.x+=3.1;routeRemember(0);routeRemember(15);routeRemember(15);
    assert.equal(h.rows.length,2);assert.equal(h.rows[1][2],15);
    caveEnter(false);
    assert.equal(h.rows.at(-1)[2],2);assert(h.rows.at(-1)[1]<0);
    saveGame();loadGame(hasSave());sessionStart(false);
    assert(inCave());assert.equal(G.ev.trip.rows.length,3);
    caveLeave();
    assert.equal(G.ev.trip.rows.at(-1)[2],3);assert(G.ev.trip.rows.at(-1)[1]>0);
    delete G.ev.trip;saveGame();loadGame(hasSave());sessionStart(false);
    assert.equal(G.ev.trip.rows.length,1);assert.equal(G.ev.trip.rows[0][2],22);
    for(let i=0;i<4100;i++){
      G.T+=6;P.x=49.5+(i%2)*4;routeRemember(i%600===0?8:0)
    }
    h=G.ev.trip;
    assert(h.rows.length<=1800&&h.rows.length>700);
    assert.equal(h.rows.filter(x=>x[2]===8).length,7);
    const pre=h.rows.length;G.T++;
    let snap=routeSnapshot("live");assert(routeValid(snap));
    assert.equal(h.rows.length,pre);assert.equal(snap.rows.at(-1)[2],25);
    for(let j=0;j<2000;j++){G.T++;routeRemember(7)}
    assert(h.trimmed&&h.rows.length<=1800);
    G.T=Math.max(G.T,(sailDay()-1)*DAYMIN+T0);
    moveToTile(harbourSpot());G.ev.voyage.found=3;give("ration",2);give("skin",1,{c:3});
    setRec({});G.ev.voyage.found=0;ending("escape");assert(!G.over,"no boarding token");
    G.ev.voyage.found=3;assert(!keyPerk('escape'));ending("escape");ending("escape");
    let r=getRec();assert(routeValid(r.trip));assert.equal(r.trip.end,"escape");
    assert.equal(r.trip.rows.at(-1)[2],20);assert.equal(r.outcomes.escape,1);
    let old=r.trip.rows.length;G.T++;routeRemember(21);
    assert.equal(getRec().trip.rows.length,old);
    let set=localStorage.setItem;
    localStorage.setItem=(k,v)=>{if(k===RKEY&&v.length>500)throw new Error("quota");set(k,v)};
    try{setRec(r);assert.equal(getRec().outcomes.escape,1);assert(!getRec().trip)}
    finally{localStorage.setItem=set}
    if(prev===null)localStorage.removeItem(RKEY);else localStorage.setItem(RKEY,prev);
    setup=saved;Math.random=random;
    console.log("Journey playback: samples, events, layers, reload, older saves, compaction, endings and quota fallback passed")
  }
  testTrip();

  testMapInk();

  function testDelayedLure(){
    const fp=[fpHorizon,fpFocal,fpEye],random=Math.random;
    Math.random=mulberry(311);
    PANEL=null;STATE="play";resetControls();
    for(const view of ["quarter","first"]){
      reset("d40");G.ev.survivor={view:view,risk:"normal"};
      P.fa=0;fpHorizon=100;fpFocal=250;fpEye=1;
      const pos=fpActive()?[CW*.5,150]:[sx(55.5,50.5),sy(55.5,50.5)];
      const door=I(52,50);
      function tick(n){for(let i=0;i<n;i++)hordeTick(.05,.05*GMS)}
      function resume(){
        G.ev.stoneBag=JSON.parse(JSON.stringify(G.ev.stoneBag));
        hordeWorld=null;hordeReady()
      }
      give("stone",5);hordeDistract();pouchSwitch();
      assert(!lureDelayed);give("cloth",1);pouchSwitch();assert(lureDelayed);
      lurePoint=pos;st[door]=DOOR;lureThrow();
      assert(hordeAiming()&&!hordeRock&&cnt("stone")===5&&cnt("cloth")===1);
      st[door]=DOORO;take("cloth",1);lureThrow();
      assert(!G.ev.stoneBag&&!hordeRock&&cnt("stone")===5);
      give("cloth",2);resetControls();
      assert(!lureDelayed&&!hordeAiming()&&cnt("cloth")===2);
      hordeDistract();pouchSwitch();lurePoint=pos;lureThrow();lureThrow();
      assert.equal(hordeRock,G.ev.stoneBag);assert(!lureDelayed);
      assert(cnt("stone")===3&&cnt("cloth")===1);
      tick(2);resume();assert(hordeRock&&hordeRock.t>0);
      tick(9);assert(!hordeRock&&G.ev.stoneBag.left>3.8);
      hordeDistract();pouchSwitch();assert(!lureDelayed);resetControls();
      P.x=46.5;
      const listener=spawnE("legion",56.5,50.5,"wander");
      const chaser=spawnE("shade",56.25,50.5,"chase");chaser.seen=1;
      const distant=spawnE("shade",64.5,50.5,"wander");
      st[I(61,50)]=WALL;computeVis();
      tick(20);resume();tick(58);
      assert(!lurePulse&&!NZ.length&&G.ev.stoneBag.left>0);
      tick(1);assert(!G.ev.stoneBag&&lurePulse.delayed);
      assert(NZ.length===1&&NZ[0].stone&&Math.abs(NZ[0][0]-55.5)<.001);
      hearNoise();assert(listener.lured&&!listener.seen&&Math.abs(listener.tx-55.5)<.001);
      assert(!chaser.lured&&!distant.lured);
      tick(85);assert(!NZ.length&&cnt("stone")===3&&cnt("cloth")===1&&!GI.length);
      P.x=50.5;hordeDistract();pouchSwitch();lurePoint=pos;lureThrow();
      tick(1);st[door]=DOOR;tick(10);
      assert(G.ev.stoneBag.x<52&&G.ev.stoneBag.x>51.8&&!NZ.length);
      G.ev.stoneBag.cave=!inCave();resume();tick(85);
      assert(!G.ev.stoneBag&&!NZ.length&&cnt("stone")===1&&cnt("cloth")===0);
      st[door]=DOORO;hordeDistract();hordeTap(...pos);tick(10);
      assert(!lurePulse.delayed&&NZ.length===1&&!cnt("stone"))
    }
    [fpHorizon,fpFocal,fpEye]=fp;Math.random=random;
    reset();resetControls();hordeReady();
    console.log("Delayed throws, gate closure, save continuity, wall damping and one-shot noise passed")
  }
  testDelayedLure();

  testFishHatches();

  function testUndergroundClock(){
    const prior=setup;setup={job:"carpenter",risk:"normal",trait:"plain",death:"legacy"};
    newGame("d40",422);PANEL=null;
    const c=G.ev.camp,j=G.ev.journey,h=passageHere(0),f=passageHere(2);
    c.crew.push(c.arrivals.shift());
    const m=c.crew[0],n=c.crew[1];
    m.state="follow";m.path=[];m.life=profile().deaths||0;m.x=h.x;m.y=h.y;
    j.phase="escort";j.trail=[];j.npc.x=h.x;j.npc.y=h.y;
    n.state="home";n.job="work";n.since=G.T;n.ate=true;n.hp=90;n.trust=60;
    c.meals=3;c.expiry=[G.T+5000,G.T+5000,G.T+5000];
    G.ev.pin={x:caveMouth().x,y:caveMouth().y,page:3,label:"지하 동굴"};
    caveEnter(false,passageTarget(0));assert.equal(countryCell(G.ev.pin),countryCell(caveRelic()));
    assert.equal(G.ev.pin.page,3);
    for(let z=0;z<48;z++){G.T+=60;settlersTick(.05,60)}
    assert.equal(c.meals,1);assert(Object.values(c.stock).some(x=>x>0));
    caveLeave(f);assert(!G.ev.cave.active);
    assert(m.cellarStop&&j.npc.cellarStop);assert(passageCrewTabs().includes("합류"));
    settlersMarch(m,.04);journeyFollow(j,.04);
    assert(!m.path.length&&!j.trail.length);
    assert.equal(countryCell(m),countryCell(h));assert.equal(countryCell(j.npc),countryCell(h));
    P.x=h.x;P.y=h.y;
    assert(!passageWaiting(m)&&!passageWaiting(j.npc));assert.equal(passageCrewTabs(),"");
    setup=prior;
    console.log("Household schedule, underground testimony pin and escort reunion after a tunnel detour passed")
  }
  testUndergroundClock();

  testDamagedTown();
  testHideLesson();
  function testLessonDetours(){
    for(const view of ["first","quarter"]){
      STATE="title";startLesson(view);
      P.x=38.5;P.y=52.5;P.fa=Math.PI;
      enterHide(OB[oid[countryCell(lesson.map.bed)]]);
      ticks(.8,.04);
      assert(hiding()&&!lesson.sweep&&!lesson.target&&lesson.key.includes("emerge"));
      leaveHide();ticks(.16,.04);
      assert.equal(lesson.target,lesson.chest);
      exitLesson();
      for(const [x,y,dx,dy] of [[38,51,0,1],[42,51,0,1],[40,57,0,-1],[44,52,-1,0],[44,56,-1,0]]){
        startLesson(view);
        P.x=x+.5+dx;P.y=y+.5+dy;P.fa=Math.atan2(-dy,-dx);
        assert(!hitsSolid(P.x,P.y,.238)&&fortClimbEnd(I(x,y)));
        fortWindowJob(I(x,y),"cross");ticks(1.92,.04);
        assert(lesson.out&&lesson.stage===7&&EN.length===1&&cnt("stone")===3);
        startListening();P.sneak=true;
        // Follow the displayed marker, including turns around the house.
        for(let i=0;i<600&&!codexAtDock();i++){
          const t=lesson.target,angle=Math.atan2(t.y-P.y,t.x-P.x);
          P.fa=angle;guidedStride(.1*Math.cos(angle),.1*Math.sin(angle));
          if(i%4===0)findCtx();
          lessonTick(.06);
        }
        assert(codexAtDock()&&lesson.stage===8&&CTX[0].fn===codexBoard);
        assert.equal(EN.length,1);assert.equal(cnt("stone"),3);
        exitLesson()
      }
    }
    STATE="play";reset();resetControls();
    console.log("Early hiding, five window exits, marker-guided routes and immediate boarding passed")
  }
  testLessonDetours();
  function testDoorSlit(){
    for(const view of ["first","quarter"]){
      STATE="title";startLesson(view);
      const k=countryCell(lesson.map.exit);
      lesson.map.box.inv=[];P.sneak=true;
      P.x=43.48;P.y=54.5;P.fa=0;
      findCtx();assert.equal(CTX[0].lb,"문 잠그기");
      assert.equal(CTX[1].lb,"문틈 엿보기");lessonGuide();
      assert.equal(lesson.key,"#svctx2");pressNearby(1);
      assert(doorPeeking()&&doorPeeking().axis===0&&listenState.left>4);
      ticks(.24,.04);assert.equal(st[k],DOOR);assert.equal(P.x,43.48);
      assert(!los(P.x,P.y,45.5,54.5));assert.equal(P.fa,0);
      assert(lesson.peeked&&!lesson.key&&lesson.text.includes("걸어"));
      st[k]=DOORO;ticks(.12,.04);assert(!P.act);
      st[k]=DOOR;P.x=45.5;P.fa=Math.PI;
      peekOn(k);assert(Math.abs(doorPeeking().axis)===Math.PI);
      ticks(5.1,.05);assert(!P.act&&P.x===45.5&&st[k]===DOOR);
      bhp[k]=20;peekOn(k);assert(!P.act);bhp[k]=0;
      lck[k]=1;peekOn(k);assert(!P.act);lck[k]=0;
      peekOn(k);resetControls();assert(!P.act&&st[k]===DOOR);
      exitLesson()
    }
    STATE="play";reset();resetControls();
    console.log("Door slit, locked and boarded doors, interruption and timeout passed")
  }
  testDoorSlit();


  function testStoneAim(){
    PANEL=null;STATE="play";resetControls();
    for(const view of ["first","quarter"]){
      reset("d40");G.ev.survivor={view:view,job:"scout",risk:"normal"};
      give("stone",4);P.fa=0;
      const fp=[fpHorizon,fpFocal,fpEye];fpHorizon=100;fpFocal=250;fpEye=1;
      const pos=fpActive()?[CW*.5,150]:[sx(55.5,50.5),sy(55.5,50.5)];
      const k=I(52,50);st[k]=DOOR;
      hordeDistract();assert(hordeAiming());
      assert(hordeLanding(...pos).blocked);
      hordeTap(...pos);assert.equal(cnt("stone"),4);assert(!hordeRock&&hordeAiming());
      lurePoint=pos;lureFinger=66;lureThrow();assert(!hordeRock);
      resetControls();assert(!hordeAiming()&&!lurePoint&&!lureFinger);
      st[k]=DOORO;
      hordeDistract();lurePoint=pos;
      const dest=hordeLanding(...pos);
      assert(Math.abs(dest.x-55.5)<.001&&!dest.blocked);
      lureThrow();assert(hordeRock&&!hordeAiming()&&cnt("stone")===3);
      hordeTick(.05,.225);st[k]=DOOR;
      for(let i=0;i<10;i++)hordeTick(.05,.225);
      assert(!hordeRock&&lurePulse.x<52&&lurePulse.x>51.8);
      assert.equal(cnt("stone"),3);assert(NZ.some(z=>z.stone&&z[0]<52));
      NZ=[];st[k]=DOORO;
      const e=spawnE("legion",56.5,50.5);e.fa=0;
      computeVis();hordeDistract();hordeTap(...pos);
      for(let i=0;i<10;i++)hordeTick(.05,.225);
      hearNoise();assert(e.lured&&e.s==="go"&&!e.seen&&Math.abs(e.tx-55.5)<.001);
      assert.equal(cnt("stone"),2);
      [fpHorizon,fpFocal,fpEye]=fp
    }
    reset();resetControls();hordeReady();
    console.log("Two-view stone targeting, cancel, closed gate and decoy impact passed")
  }
  testStoneAim();

  function testCourierChoice(){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:"first"};
    newGame("d40",420);PANEL=null;resetControls();
    assert(!courierBag()&&!G.ev.courier);
    G.T=DAYMIN*2+539;courierTick();assert(!courierBag());
    G.T++;G.lh=G.T/60|0;courierTick();
    let p=courierBag();
    assert(p&&p.key===0&&journeyRoute(countryCell(P),countryCell(p),false));
    saveGame();const opening=hasSave();
    const settle=()=>{for(let j=0;j<64;j++)update(.04)};
    function open(a){
      P.x=p.x;P.y=p.y;computeVis();findCtx();assert(nearActions.some(c=>c.fn===courierTake));
      PANEL="courier";courierPick(a,p.key)
    }
    open(1);cancelAct();settle();assert(courierBag()&&!courierIntel());
    open(1);settle();assert(!courierBag()&&courierIntel()&&G.ev.orders.posts.length);
    const end=G.ev.orders.end;
    loadGame(hasSave());sessionStart(false);
    assert(!courierBag()&&courierIntel());
    G.T=end;courierTick();assert(!courierIntel());
    loadGame(opening);sessionStart(false);
    p=courierBag();const gift=courierStores[p.kind].gift,before=cnt(gift[0][0]);
    open(0);settle();assert.equal(cnt(gift[0][0]),before+gift[0][1]);
    assert(!courierBag()&&!courierIntel());saveGame();
    loadGame(hasSave());sessionStart(false);assert(!courierBag());
    caveEnter(false);courierPlace({start:777});
    assert(!courierBag());saveGame();loadGame(hasSave());sessionStart(false);
    assert(!courierBag());caveLeave();p=courierBag();
    assert(p&&p.key===777&&hyp(P.x-p.x,P.y-p.y)<9);
    G.ev.pin={x:p.x,y:p.y,courier:p.key};G.T=p.end+.1;courierTick();
    assert(!courierBag()&&!G.ev.pin);
    STATE="play";reset();resetControls();
    console.log("Courier routes, interruption, single reward, cave isolation, expiry and reload passed")
  }
  testCourierChoice();


  function testPatrolSweep(){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
    newGame("d40",420);EN=[];NZ=[];
    const entry=[4,5,6].map(d=>chroniclePlan(G.seed,d).active).find(e=>e.id==="search");
    G.T=entry.start;G.lh=G.T/60|0;chronicleTick(.05,.05*GMS);
    P.x=43.5;P.y=43.5;let ev=chronicleEvent(),r=ev.raid;
    const team=r.teams.findIndex(t=>t&&t.route[0].building===G.home);
    assert(team>=0);
    let t=r.teams[team],e=EN.find(o=>o.raid===team+1);
    function march(count,stop){
      for(let i=0;i<count;i++){
        G.T+=.05*GMS;raidTick(ev,.05,.05*GMS);updE(e,.05,hyp(P.x-e.x,P.y-e.y));
        if(stop())return
      }
    }
    march(520,()=>t.wait>0);
    assert(t.wait&&t.at===0&&t.corner==null);
    const spot=t.route[0],home=spot.building;
    const bait=[1,MW,-1,-MW].map(i=>spot.cell+i).find(k=>bid[k]===home&&raidOpen(raidSurface(),k)&&st[k]!==DOORO);
    assert(bait!=null);
    NZ=[];stealthStone(bait%MW+.5,(bait/MW|0)+.5);hearNoise();
    assert(t.echo&&t.echo.k===bait&&!e.seen);
    march(Math.ceil(6/(.05*GMS)),()=>t.corner!=null);
    assert.equal(t.corner,bait);
    saveGame();loadGame(hasSave());sessionStart(false);
    ev=chronicleEvent();r=ev.raid;t=r.teams[team];e=EN.find(o=>o.raid===team+1);
    assert.equal(t.corner,bait);
    march(70,()=>t.wait>0);
    assert(t.wait&&bid[countryCell(e)]===home);
    assert(hyp(bait%MW+.5-e.x,(bait/MW|0)+.5-e.y)<.64);
    march(Math.ceil(8/(.05*GMS)),()=>t.at>0);
    assert.equal(t.at,1);assert(!t.wait&&t.corner==null&&!t.echo);
    G.T=ev.end-GMS*8.9;delete t.entry;
    march(160,()=>bid[countryCell(e)]!==home);
    assert(r.recall&&t.out&&t.entry!=null&&bid[countryCell(e)]!==home);
    assert(!raidCurrent(ev));assert(!e.seen);
    const door=I(40,40);st[door]=DOOR;shp[door]=100;
    e.s="go";e.hear=1;e.bt=0;bash(e,door);assert.equal(shp[door],100);
    st[door]=DOORO;r.opened.push(door);G.ev.camp={crew:[{x:40.5,y:40.5}]};
    raidEnd(ev);assert(!EN.some(o=>o.raid));assert.equal(st[door],DOORO);
    console.log("Room sweep, remembered decoy, resumed second stop, recall and old patrol fallback passed")
  }
  // Seed 2 has two squads trying to exchange south gate cells.
  // Their routes must work with the normal crowd collision pass enabled.
  function testRaidLanes(){
    const land=LAND;LAND=1; // streets of the older map, which old saves still use
    const original=setup,rng=Math.random;
    setup={job:"scout",risk:"hard",trait:"plain",death:"legacy"};
    Math.random=mulberry(2);newGame("d40",2);EN=[];NZ=[];
    const ev=G.ev.chronicle.active={...chroniclePlan(G.seed,6).active};
    assert.equal(ev.id,"search");G.T=ev.start;G.lh=G.T/60|0;
    raidStart(ev,ev.rank);
    const r=ev.raid,home=r.teams[2],south=EN.filter(e=>(e.y|0)===78);
    assert.equal(south.length,2);assert.equal(home.route[0].building,G.home);
    assert.equal(new Set(EN.map(e=>e.raid)).size,EN.length);
    for(const e of EN)assert.equal(r.teams[e.raid-1].entry,countryCell(e));
    for(let n=0;n<500&&!home.wait;n++){
      G.T+=.05*GMS;raidTick(ev,.05,.05*GMS);
      for(const e of EN)raidMarch(e,.05);
      separate()
    }
    assert(home.wait&&home.at===0,"home squad blocked at the gate");
    assert(south.every(e=>hyp(e.x-48,e.y-78)>2));
    raidEnd(ev);Math.random=rng;setup=original;
    console.log("Two-lane gate crossing, muster cells and cottage arrival passed")
    LAND=land;
  }
  testRaidLanes();
  testPatrolSweep();

  console.log("Two-thumb look, release order, practice harbour and campaign isolation passed");

  function testFurnishings(){
    reset();PANEL=null;G.ev.survivor={view:"first",risk:"normal"};
    fpPitch=0;fpLook(0,-CH*.1);assert(fpPitch>0);
    fpLook(0,CH*.2);assert(fpPitch<0);fpPitch=0;
    fpX=P.x;fpY=P.y;fpEye=1.12;
    const r={w:122,h:90,wallQ:new Float32Array(122),main:{data:new Uint32Array(122*90)}};
    const k=I(53,50);
    const oldLight=fpAir;
    fpAir={day:1,lamp:0,flicker:1,mist:.05,r:200,g:195,b:184};
    st[k+1]=WALL;
    const furniture=mkObj("shelf",53,50);
    bid[k]=0;BL=[{type:"home"}];
    function render(angle=0){
      let u=Math.cos(angle),v=Math.sin(angle);
      fpFurniture.prepare(r,u,v,61);fpFurniture.draw(r,u,v,61,36);
      return r.items.find(item=>item.k===k)
    }
    const front=render();
    assert.equal(front.id,"wardrobe");
    assert.equal(front.pose.fx,-1);assert.equal(front.pose.fy,0);
    assert(front.pose.x-front.mesh.back<54&&front.pose.x-front.mesh.back>53.94);
    assert(r.fDepth.some(q=>q>.3));
    fpY-=.75;
    const side=render(.26);
    assert.deepEqual(side.pose,front.pose);
    assert(r.fDepth.some(q=>q>.3));
    r.wallQ.fill(.9);render(.26);
    assert(!r.fDepth.some(q=>q>0)); // solid wall closer than the cabinet
    r.wallQ.fill(0);
    bid[k]=-1;BL=[];fpY=P.y;
    const types=Object.keys(OT).filter(t=>!["ftree","npcT","npcW"].includes(t));
    for(const t of types){
      furniture.t=t;furniture.inv=[{}];furniture.rev=true;furniture.fuel=1;
      const it=render();
      assert(it,t);
      assert(it.mesh.v.every(p=>Number.isFinite(p.x+p.y+p.z)),t);
      assert(Math.abs(Math.min(...it.mesh.v.map(p=>p.z)))<.002,t);
      assert(r.fDepth.some(q=>q>0),t)
    }
    furniture.t="chest";furniture.inv=[];assert.equal(render().id,"open");
    furniture.t="barrel";furniture.w=0;assert.equal(render().id,"dry");
    furniture.w=1;assert.equal(render().id,"barrel");
    furniture.basket=true;assert.equal(render().id,"basket");
    fpAir=oldLight;
    console.log("Vertical look, wall alignment, world depth, ground contact and furniture states passed")
  }
  testFurnishings();
  function testPatrol(){
    reset();PANEL=null;G.ev.survivor={view:"first",risk:"normal"};
    const e=spawnE("legion",P.x+3,P.y,"go",EN);
    e.fa=Math.PI;
    const g=gaitFor(e),waves=listenState.waves;
    listenReset();footSignal(e,g,1);assert.equal(waves.length,0);
    startListening();assert.equal(listenState.left,5);
    for(let i=0;i<15;i++)walkCycle(e,g,e.t,0,0,.05,true);
    assert.equal(waves.length,0);
    g.walk=1;g.phase=.95;g.travel=Math.PI;e.x-=.07;
    walkCycle(e,g,e.t,-.07,0,.05,true);
    assert.equal(waves.length,1);
    const mark=waves[0];
    assert(mark.x<e.x&&mark.y<P.y&&!mark.blocked);
    const contact=mark.x;
    e.x+=.2;listenTick(.15);assert.equal(mark.x,contact);
    assert.equal(NZ.length,0);
    st[I(52,50)]=WALL;footSignal(e,g,1);assert(waves[1].blocked);
    e.x+=18;footSignal(e,g,1);e.x-=18;assert.equal(waves.length,2);
    e.fall=1;footSignal(e,g,1);e.fall=0;assert.equal(waves.length,2);
    listenTick(5);assert.equal(waves.length,0);assert.equal(listenState.left,0);
    st[I(52,50)]=0;startListening();footSignal(e,g,1);assert.equal(waves.length,1);
    P.sleep=1;listenTick(.01);P.sleep=0;assert.equal(waves.length,0);
    const oldAir=fpAir;
    fpX=P.x;fpY=P.y;fpEye=1.12;
    fpAir={day:1,lamp:0,flicker:1,mist:.05,r:200,g:195,b:184};
    const r={w:132,h:92,wallQ:new Float32Array(132),main:{data:new Uint32Array(132*92)}};
    function render(){
      fpFurniture.prepare(r,1,0,66);fpFurniture.draw(r,1,0,66,36);
      return r.people[0]
    }
    for(const kind of Object.keys(ET).filter(k=>k!=="host")){
      e.t=kind;g.phase=.05;
      const obj=render();assert.equal(obj.kind,kind);assert(!obj.lying);
      assert(obj.mesh.v.every(p=>p.inactive||Number.isFinite(p.x+p.y+p.z)),kind);
      assert(r.fDepth.some(q=>q>.28),kind);
      // A mounted man keeps his feet still, the horse moves its own.
      const feet=kind==="rider"?["hfoot0","hfoot1","hfoot2","hfoot3"]:["foot1"],ankles=feet.map(q=>obj.bones[q][7]);g.phase=.91;
      const moved=render().bones;assert(feet.some((q,i)=>Math.abs(ankles[i]-moved[q][7])>.2),kind);
      g.angle=0;render();assert(r.fDepth.some(q=>q>.28),kind);
      g.angle=Math.PI;
    }
    // The blade is high over the shoulder before it comes down.
    e.t="legion";const tip=()=>{const m=render().bones.sword;return m[10]*.6+m[11]},rest=tip();e.wind=.45;e.windMax=1;
    assert(tip()>rest+.4);e.wind=0;assert(!render().bones.arrow);
    r.wallQ.fill(.95);render();assert(!r.fDepth.some(q=>q>0));
    r.wallQ.fill(0);EN=[];G.ev.camp={crew:[{x:P.x+2.9,y:P.y,id:2}]};
    assert.equal(render().kind,"healer");
    assert(r.fDepth.some(q=>q>.29));
    fpAir=oldAir;listenReset();
    console.log("3D patrol, bow release, NPC, gait, occlusion and directional footfall lifetimes passed")
  }
  testPatrol();
  function testContactAndSilhouettes(){
    function begin(){
      reset();PANEL=null;G.ev.survivor={view:"first",risk:"normal"};
      P.eq.main=null;P.fa=0;
    }
    begin();shove();assert(!fpThump());
    begin();let e=spawnE("shade",P.x+1,P.y,"chase");
    const hp=e.hp;e.fa=Math.PI;shove();
    assert(fpThump().push);assert(e.fall>0);assert.equal(e.hp,hp);
    begin();assert(!fpThump());
    P.eq.main=give("axe");e=spawnE("brute",P.x+1.2,P.y,"chase");
    e.fa=Math.PI;const before=e.hp;attack();assert(!fpThump());
    ticks(.25);assert.equal(fpThump().kind,"axe");assert(e.hp<before);
    ticks(.33);assert(!fpThump());
    begin();P.eq.main=give("sword");st[I(51,50)]=WALL;
    e=spawnE("shade",P.x+1.8,P.y,"chase");attack();ticks(.22);
    assert(!fpThump());assert.equal(e.hp,hp);
    begin();e=spawnE("shade",P.x+2.1,P.y,"chase");
    const g=gaitFor(e),oldAir=fpAir,room=fpRoom,ctx=cx,create=document.createElement;
    fpX=P.x;fpY=P.y;fpEye=1.12;
    fpAir={day:1,lamp:0,flicker:1,mist:.05,r:200,g:195,b:184,still:true};
    const r={w:244,h:152,wallQ:new Float32Array(244),main:{data:new Uint32Array(244*152)}};
    function glowing(angle){
      g.angle=angle;r.main.data.fill(0);
      fpFurniture.prepare(r,1,0,122);fpFurniture.draw(r,1,0,122,59);
      return r.main.data.some(p=>(p&255)>188&&((p>>>8)&255)<87)
    }
    for(const kind of ["shade","runner","whisper","brute"]){
      e.t=kind;r.wallQ.fill(0);assert(glowing(Math.PI),kind);
      const eyes=r.people[0].mesh.faces.filter(f=>f.tex===5);
      assert(eyes.length>=16&&eyes.every(f=>f.p.every(p=>p.bone==="head")));
      assert(!glowing(0),kind);
      r.wallQ.fill(1);assert(!glowing(Math.PI),kind);
    }
    let pixels;
    document.createElement=()=>({getContext:()=>({
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:im=>{pixels=Array.from(new Uint32Array(im.data.buffer))}
    })});
    cx={save(){},restore(){},drawImage(){}};fpRoom=r;
    function hands(){
      pixels=null;fpFurniture.hands();
      assert(pixels&&pixels.some(p=>p)&&pixels.some(p=>!p));
      return pixels
    }
    const bare=hands();P.shoveT=.28;assert.notDeepEqual(hands(),bare);
    P.shoveT=0;give("arrow",3);give("stone",3);
    for(const id of ["axe","stick","sword","jaw","goad","ehud","hammer","staff","bow","sling"]){
      P.eq.main=give(id);const armed=hands();assert.notDeepEqual(armed,bare);
      if(IT[id].rngd){
        assert(shotDown("mouse",e)&&SHOT,id);
        SHOT.spin=.61;SHOT.p=.74;
        const drawn=hands();assert.notDeepEqual(drawn,armed,id+" drawing");
        SHOT=null;shotLoose(e,true,false,.61);
        P.swA=.10;P.swing=P.swDur-P.swA;
        if(id==="sling")slingCast.age=P.swA;
        const released=hands();
        assert.notDeepEqual(released,drawn,id+" releasing");
        assert.notDeepEqual(released,armed,id+" follow-through");
        slingCast=null;P.swing=P.atkT=0
      }else{
        P.swDur=.5;P.combo=1;P.contactFrame=.38;P.swA=P.contactFrame*P.swDur;
        P.swing=P.swDur-P.swA;
        assert.notDeepEqual(hands(),armed,id+" contact");P.swing=0
      }
    }
    P.eq.main=null;
    for(const id of ["shield","lamp","torch"]){P.eq.off=give(id);assert.notDeepEqual(hands(),bare)}
    fpRoom=room;cx=ctx;document.createElement=create;fpAir=oldAir;
    console.log("Hand and weapon poses, contact feedback and red eye occlusion passed")
  }
  testContactAndSilhouettes();
  function testLandAndLight(){
    reset();PANEL=null;G.ev.survivor={view:"first",risk:"normal"};
    const air=fpAir,priorRoom=fpRoom,t0=TM;
    fpX=P.x;fpY=P.y;fpEye=1.12;G.T=735;
    const r=fpRoom={w:220,h:148,wallQ:new Float32Array(220),sun:new Int32Array(NT),
      main:{data:new Uint32Array(220*148)}};
    fpAir={day:1,lamp:0,flicker:1,mist:.04,cloud:0,r:201,g:195,b:182,cave:false,still:false};
    const tr=I(54,50),rock=I(53,51),herb=I(53,49),field=I(55,50),vine=I(54,49);
    fl.fill(DIRT);st[tr]=TREE;st[rock]=ROCK;fl[herb]=GRASS;fl[field]=FIELD;
    st[vine]=FURN;oid[vine]=0;OB=[{t:"ftree",x:54,y:49,k:"vine",rp:0}];
    const at=k=>r.land.find(o=>o.k===k);
    function frame(time,condition=""){
      TM=time;fpSeason(fpAir,condition,false);r.main.data.fill(0);
      fpFurniture.prepare(r,1,0,110);
      fpFurniture.prepareLand(r,1,0,110,61);fpFurniture.castLand(r);
      fpFurniture.draw(r,1,0,110,61);
      return r.land.flatMap(o=>o.mesh.v.map(p=>[p.x,p.y,p.z,p.flex]))
    }
    const first=frame(1),gust=frame(1.52);
    assert(at(tr).tree&&at(rock).stone&&at(herb).id==="grass");
    assert.equal(at(vine).id,"vine");assert.equal(at(field).id,"field");
    assert(first.every(p=>p.every(Number.isFinite)));
    let moved=0;
    first.forEach(([x,y,z,flex],i)=>{
      if(flex===0)assert(x===gust[i][0]&&y===gust[i][1]&&z===gust[i][2]);
      else if(x!==gust[i][0])moved++
    });
    assert(moved>10);assert(r.fDepth.some(q=>q>.27));
    assert(r.cast.data.some(value=>value>.5));
    const mild=fpAir.wind;frame(4,"rain");assert(fpAir.wind>mild);
    fpAir.still=true;assert.deepEqual(frame(0),frame(5));
    st[tr]=STUMP;OB[0].rp=G.T+50;FG[field+"b"]=G.T+120;frame(8);
    assert.equal(at(tr).id,"stump");assert.equal(at(vine).id,"vineBare");
    assert.equal(at(field).id,"stubble");delete FG[field+"b"];
    r.wallQ.fill(.98);frame(9);assert(!r.fDepth.some(q=>q));
    r.wallQ.fill(0);fpAir.cave=true;frame(10);
    assert.equal(fpAir.wind,0);assert.equal(fpAir.direct,0);
    assert(r.land.length===1&&at(rock));
    fpAir.cave=false;G.T=420;frame(11);assert(fpAir.sunX>0);
    G.T=1080;frame(12);assert(fpAir.sunX<0);
    fpAir.inside=true;fpAir.sunX=1;fpAir.sunY=0;fpAir.elevation=.86;fpAir.direct=1;
    BL=[{id:0,x0:48,x1:53,y0:48,y1:53}];bid[I(50,50)]=0;
    const opening=I(53,50);st[opening]=WIN;fpDaylight(r);
    assert(fpBeam(r,51.5,50.38,0)>.7);assert.equal(fpBeam(r,51.5,50.5,0),0);
    const oldQuality=OPT.low,oldBudget=fpBudget.level;
    OPT.low=0;fpBudget.level=0;
    function haze(){
      r.main.data.fill(0);
      fpSunlight(r,1,0,110,61);
      return r.main.data.some(p=>p&255)
    }
    assert(haze());
    r.fDepth.fill(8);assert(!haze());
    r.fDepth.fill(0);r.wallQ.fill(8);assert(!haze());
    r.wallQ.fill(0);OPT.low=1;assert(!haze());
    OPT.low=0;
    bhp[opening]=85;fpDaylight(r);assert.equal(fpBeam(r,51.5,50.38,0),0);
    assert(!haze());
    OPT.low=oldQuality;fpBudget.level=oldBudget;
    fpRoom=priorRoom;fpAir=air;TM=t0;
    console.log("Outdoor meshes, fixed roots, crop and tree states, wind, cast shadows, window light and cave passed")
  }
  testLandAndLight();
  function testOutskirts(){
    const land=LAND;LAND=1; // streets of the older map, which old saves still use
    const previous=setup,sides=new Set();
    for(const [seed,risk,minimum,guards] of [[0,"story",19,2],[420,"normal",17,4],
        [1,"hard",15,5],[2,"normal",17,4],[3,"story",19,2],[4294967295,"hard",15,5]]){
      setup={job:"scout",trait:"plain",risk,death:"legacy"};
      newGame("d40",seed);
      const home=BL[G.home],gate=cottageGate(home),cell=countryCell(P);
      sides.add(gate);
      assert(!st[cell]&&bid[cell]===home.id);
      assert(home.x1<TX0||home.y1<TY0||home.y0>TY1);
      assert.notEqual(G.ev.watchGate,gate);
      assert(journeyPath()?.length&&OB.some(o=>o.basket));
      for(const type of ["bed","shelf","chest"]){
        const o=OB.find(item=>item.b===home.id&&item.t===type);
        assert(o&&[1,-1,MW,-MW].some(n=>!solid(countryCell(o)+n)&&bid[countryCell(o)+n]===home.id));
        if(type==="shelf")assert(closet(o))
      }
      assert.equal(EN.length,Math.round(MODES.d40.init*pressure()));
      assert(EN.every(e=>hyp(e.x-P.x,e.y-P.y)>=minimum&&!hitsSolid(e.x,e.y,ET[e.t].r)));
      assert.equal(new Set(EN.map(countryCell)).size,EN.length);
      const onDuty=()=>EN.filter(e=>!e.dead&&e.post<0).map(e=>[e.post,e.postX,e.postY]);
      for(const b of BL.filter(b=>["tower","smithy","synagogue","shep"].includes(b.type))){
        const local=EN.filter(e=>e.post===-1-b.id);
        assert.equal(local.length,guards);
        assert(local.some(e=>e.t==="legion"));
        assert(local.every(e=>hyp(e.x-(b.x0+b.x1+1)/2,e.y-(b.y0+b.y1+1)/2)<=6.5))
      }
      assert.equal(EN.filter(e=>e.post===-101).length,guards);
      const assigned=onDuty();
      dawnFade();assert.deepEqual(onDuty(),assigned);
      EN.find(e=>e.post===-101).dead=1;
      saveGame();loadGame(hasSave());sessionStart(false);
      assert.equal(countryCell(P),cell);
      assert.equal(onDuty().length,assigned.length-1);
      assert.equal(EN.filter(e=>e.post===-101).length,guards-1);
      const event={seed,rank:0};raidStart(event,0);
      const team=event.raid.teams[gate],soldier=EN.find(e=>e.raid===gate+1);
      assert.equal(team.route[0].building,G.home);
      assert(raidRoute(raidSurface(),countryCell(soldier),team.route[0].cell)?.length)
    }
    assert.equal(sides.size,3);
    setup=previous;
    console.log("Outskirts, guard budgets, persistent losses, home supplies and search routes passed")
    LAND=land;
  }
  testOutskirts();

  function testChestsAndFinds(){
    reset();PANEL=null;G.ev.survivor={view:"first",risk:"normal"};
    const room=fpRoom,air=fpAir,sites=districtSprites;
    const r=fpRoom={w:180,h:120,wallQ:new Float32Array(180),main:{data:new Uint32Array(180*120)}};
    fpAir={day:1,lamp:0,flicker:1,mist:.04,r:201,g:195,b:182,cave:false,still:false};
    districtSprites=[];fl.fill(DIRT);fpEye=1.12;
    function frame(){
      fpX=P.x;fpY=P.y;r.main.data.fill(0);
      fpFurniture.prepare(r,1,0,90);fpFurniture.prepareProps(r,1,0,90);
      fpFurniture.prepareLand(r,1,0,90,48);
      fpFurniture.draw(r,1,0,90,48)
    }
    const c=mkObj("chest",53,50,{inv:[{id:"bread",n:1}]}),looks=new Set();
    for(const id of ["holy","cavebox","wchest","chest"]){
      c.t=id;frame();assert.equal(r.items[0].id,id);
      looks.add(r.main.data.join())
    }
    assert.equal(looks.size,4);
    const lid=()=>Math.max(...r.items[0].mesh.v.filter(p=>p.bone==="lid").map(p=>p.z));
    const closed=lid();
    P.act={container:c,t:.45,d:1};frame();const lifting=lid();
    P.act=null;c.inv=[];frame();assert(closed<lifting&&lifting<lid());
    c.inv=[{id:"bread",n:1}];frame();assert.equal(lid(),closed);
    st[I(53,50)]=0;oid[I(53,50)]=-1;OB=[];
    function extra(id){
      frame();
      const item=r.extras.find(it=>it.id===id);
      assert(item&&r.fDepth.some(q=>q>0),id);
      const v=item.mesh.v;
      assert(v.every(p=>Number.isFinite(p.x+p.y+p.z)),id);
      for(const axis of ["x","y","z"])assert(Math.max(...v.map(p=>p[axis]))-Math.min(...v.map(p=>p[axis]))>.03,id)
    }
    const spot={x:53.5,y:50.5};
    for(const id of ["axe","bread","lamp","shield"]){
      GI=[{...spot,it:{id,n:1}}];extra("drop:"+id)
    }
    r.wallQ.fill(.98);frame();assert(!r.fDepth.some(q=>q));
    r.wallQ.fill(0);GI=[];frame();assert(!r.extras.some(it=>it.id.startsWith("drop:")));
    districtSprites=[{...spot,k:I(53,50),t:8,s:1}];extra("site8");districtSprites=[];
    G.ev.testimony={found:6,sites:[spot]};extra("codex");G.ev.testimony.found=7;
    G.ev.chronicle={active:{id:"flock",point:spot,start:0,end:G.T+5}};
    extra("lamb");G.ev.chronicle.active.collected=true;
    G.ev.cave={mouth:spot};extra("stairsDown");
    const dock=harbourSpot();P.x=dock.x-5;P.y=dock.y-3;
    const clock=G.T;frame();assert(!shipIn()&&!r.extras.some(it=>it.id==="ship"));
    G.T=(sailDay()-1)*DAYMIN+8*60;extra("ship");G.T=clock;
    fpRoom=room;fpAir=air;districtSprites=sites;
    console.log("Distinct chests, animated lids, loose finds, wall occlusion, landmarks, lamb, stairs and ship passed")
  }
  testChestsAndFinds();

  function testBagShortcuts(){
    const prior={P,G,INVFILTER,panMarks};
    P={};G={T:960};INVFILTER="all";panMarks=[];
    P.hun=30;P.thi=25;P.bleed=2;
    const clean={id:"bottle",c:2}, fig={id:"fig",sp:G.T+20};
    P.inv=[{id:"skin",c:5,bad:2},{id:"skin",c:3,bad:1},clean,
      {id:"bandage"},{id:"obandage"},{id:"fish",sp:G.T+5},
      {id:"bread",sp:G.T-1},fig,{id:"milk",sp:G.T+60},{id:"ration"}];
    assert.equal(packNeeds().map(q=>q.it.id).join(","),"obandage,bottle,fig");
    assert.equal(clean.c,2);assert.equal(P.thi,25);assert.equal(P.hun,30);
    clean.bad=1;fig.sp=G.T-1;
    assert.equal(packNeeds().map(q=>q.it?q.it.id:q.action).join(","),"obandage,manage,milk");
    P.hun=P.thi=80;P.bleed=0;assert.equal(packNeeds().length,0);
    ({P,G,INVFILTER,panMarks}=prior);
  }
  testBagShortcuts();

  function testWayposts(){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
    newGame("d40",420);
    const old=hasSave();
    delete old.g.ev.wayposts;
    loadGame(old);sessionStart(false);take("cloth",9);EN=[];GI=[];PANEL=null;
    const rooms=[G.home,...BL.filter(b=>b.type==="house").slice(0,3).map(b=>b.id)];
    function beside(room,type="chest"){
      const o=OB.find(o=>o.t===type&&o.b===room),k=countryCell(o);
      const t=[1,-1,MW,-MW].map(d=>k+d).find(t=>!solid(t)&&bid[t]===room);
      assert(t!=null);moveToTile({x:t%MW+.5,y:(t/MW|0)+.5});return k
    }
    function complete(k,cmd){waypostJob(k,cmd);assert(P.act,cmd);finishTask()}
    function blocked(k,cmd){waypostJob(k,cmd);assert(!P.act,cmd)}
    const [home,well,trap,spare]=rooms,base=beside(home),o=OB[oid[base]];
    const before=JSON.stringify(packI(o.inv));
    blocked(base,"soft");o.srch=1;
    waypostJob(base,"soft");assert(P.act);cancelAct();assert(!o.salvaged);
    waypostJob(base,"hard");P.x+=4;finishTask();assert(!o.salvaged);beside(home);
    complete(base,"soft");blocked(base,"hard");
    assert.equal(cnt("cloth"),2);assert.equal(cnt("nails"),2);
    waypostJob(base,"mat");assert(P.act);cancelAct();assert.equal(cnt("cloth"),2);
    complete(base,"mat");assert.equal(waypostAt(home).kind,"mat");
    assert.equal(cnt("cloth")+cnt("nails"),0);assert.equal(JSON.stringify(packI(o.inv)),before);
    const cabinet=beside(home,"shelf");OB[oid[cabinet]].srch=1;
    enterHide(OB[oid[cabinet]]);assert.equal(P.act.d,.21);cancelAct();
    complete(cabinet,"hard");blocked(cabinet,"dew");
    const water=beside(well);OB[oid[water]].srch=1;complete(water,"dew");
    const stock=()=>waypostWater(waypostAt(well));
    P.thi=25;G.T=DAYMIN+359;assert.equal(stock(),0);blocked(water,"drink");
    G.T++;assert.equal(stock(),1);G.T+=DAYMIN*3;assert.equal(stock(),2);
    complete(water,"drink");assert.equal(P.thi,53);assert.equal(stock(),1);
    caveEnter(false);blocked(water,"drink");saveGame();loadGame(hasSave());sessionStart(false);
    assert(inCave());caveLeave();assert.equal(stock(),1);assert(OB[oid[base]].salvaged);
    beside(well);const skin=waterCont()[0];skin.bad=2;blocked(water,"fill");assert.equal(stock(),1);
    delete skin.bad;complete(water,"fill");assert.equal(skin.c,4);assert.equal(stock(),0);
    beside(home);blocked(base,"soft");assert.equal(waypostAt(home).k,base);
    const line=beside(trap);OB[oid[line]].srch=1;complete(line,"hard");complete(line,"snare");
    const enemy=spawnE("legion",P.x,P.y);updE(enemy,.05,0);
    assert(enemy.stun>2.9&&!waypostAt(trap).armed);enemy.stun=0;waypostTrap(enemy);
    assert(!enemy.stun);blocked(line,"reset");EN=[];complete(line,"reset");
    assert(waypostAt(trap).armed);assert.equal(cnt("cloth"),0);
    const fourth=beside(spare);OB[oid[fourth]].srch=1;complete(fourth,"soft");
    blocked(fourth,"mat");beside(trap);complete(line,"remove");assert(!waypostAt(trap));
    beside(spare);complete(fourth,"mat");assert.equal(waypostAt(spare).k,fourth);
    const kit=waypostKit({srch:1,inv:[
      {id:"bread",sp:G.T-1},{id:"fish",sp:G.T+1},{id:"fig"},{id:"ration"},{id:"cheese",n:2,sp:G.T+2},
      {id:"skin",c:4,bad:1},{id:"skin",c:5,bad:2},{id:"bottle",c:0},{id:"bottle",c:1},{id:"skin",c:3},
      {id:"bandage",n:3},{id:"balm"},{id:"obandage"}
    ]});
    assert.deepEqual([kit.food,kit.sips,kit.wraps],[3,4,4]);
    assert.deepEqual(kit.items.map(it=>it.id),["obandage","skin","cheese"]);
    console.log("Waypost salvage, cancellation, limits, cave persistence, dawn water, snares and emergency kit passed")
  }
  testWayposts();










  // Switching numbered slots never exchanges a character's inventory or skills.
  setup={job:"shepherd",risk:"story",trait:"plain",death:"legacy"};
  slotActivate(1);newGame("d40");P.eq.main=give("staff");const first=G.seed;
  trainState().picks.fight=1;saveGame();
  slotActivate(2);newGame("d7");const second=G.seed;
  assert.equal(slotRead(1).seed,first);assert.notEqual(first,second);
  assert(!armedForStrike());assert(!talent("fight",0));
  slotActivate(1);contGame();
  assert.equal(G.seed,first);assert.equal(P.eq.main.id,"staff");
  assert.equal(slotRead(2).seed,second);assert(talent("fight",0));
  slotActivate(2);contGame();assert.equal(G.seed,second);assert(!armedForStrike());
  const held=localStorage.setItem;
  localStorage.setItem=()=>{throw Error("No space")};
  newGame("inf");assert(window.__svSaveErr);assert.equal(hasSave().seed,second);assert.equal(slotRead(1).seed,first);
  localStorage.setItem=held;
  console.log("Unarmed shove, equipment, talents, independent slots and quota protection passed");

}
// Without PART everything runs in turn. PART=2/4 leaves out the sections of
// the other three parts, so that four runs side by side cover all of it.
const [mine,parts]=(process.env.PART||"1/1").split("/").map(Number);
let count=0;const clock=process.env.TIMES&&performance;
dom.turn=n=>n%parts===mine-1;
dom.section=(name,run)=>{
  if(count++%parts!==mine-1)return;
  const t=clock&&clock.now();run();if(clock)console.log("::"+name+" "+Math.round(clock.now()-t))
};
const body=tests.toString().replace(/^  (test[A-Z]\w*)\(\);$/gm,'  section("$1",$1);');
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, ()=>'('+body+')();\n})();'),dom);
