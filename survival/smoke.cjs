/* Run with node survival/smoke.cjs. Only the simulation is exercised here.
   Inject the tests inside the closure so no extra runtime API is needed. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const saves = new Map();
const source = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");
const dom = {window: {}, document: {getElementById(){return null}}, performance, assert, console,
  localStorage: {getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
  setTimeout(){},clearTimeout(){}};
function tests(){
  showIntro=toast=say=()=>{};
  Math.random=mulberry(1219);
  OPT.snd=0;OPT.tipDone=1;
  for(let n=0;n<30;n++){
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
  reset();let e=spawnE("shade",P.x+dist,P.y,"chase");e.fa=Math.PI;computeVis();
  ATKH=true;attack();ticks(1.25,dt);ATKH=false;ticks(.67,dt);
  if(e.hp>0)console.log(e,P,G.stats);
  assert(e.dead);assert.equal(G.stats.kills,1);assert.equal(P.hp,100);assert.equal(P.combo,3);assert.equal(FX.length,0)
}
for(let dt of [.05,1/60,1/120])for(let d of [.8,1.3,1.6,1.83])duel(d,dt);
reset();let enemy=spawnE('shade',P.x+1.3,P.y,'wander');enemy.fa=0;P.sneak=true;attack();ticks(.25);assert(enemy.dead);assert.equal(enemy.hitKind,"sneak");
reset();enemy=spawnE("shade",P.x+.8,P.y,'chase');enemy.wind=.35;enemy.windMax=.4;enemy.aim=Math.PI;shove();ticks(.25);assert(enemy.fall>0);assert.equal(P.hp,100);
reset('d7','bow');give("arrow",3);enemy=spawnE("shade",P.x+4.8,P.y,"chase");enemy.fa=Math.PI;attack();ticks(.7,.05);assert(enemy.hp<30);assert.equal(cnt('arrow'),2);ticks(.7);assert.equal(FX.length,0);
reset("d7","bow");give("arrow",3);enemy=spawnE("shade",P.x+4.8,P.y,"chase");enemy.fa=Math.PI;st[I(52,50)]=WALL;attack();ticks(.7,.05);assert.equal(enemy.hp,30);assert.equal(cnt('arrow'),2);
reset();st[I(51,50)]=WIN;enemy=spawnE('shade',52.3,50.5,'chase');P.x=50.7;attack();ticks(.22);assert.equal(enemy.hp,30);
reset();IN.kx=1;ticks(1);assert(Math.abs(hyp(P.x-50.5,P.y-50.5)-3.12)<1e-3);P.run=true;ticks(1);assert(P.running);assert(P.sta<90);P.sneak=true;P.run=false;ticks(.5);assert(!P.running);
reset();st[I(51,50)]=WALL;P.x=50.71;P.y=50.87;IN.kx=.8944;IN.ky=.4472;ticks(.65);assert(P.x>51.5);
reset();P.sneak=true;enemy=spawnE('shade',P.x+4,P.y,'wander');enemy.fa=0;noise(P.x,P.y,5);hearNoise();assert.equal(enemy.s,'go');
reset();P.sneak=true;st[I(52,50)]=WALL;enemy=spawnE('shade',P.x+4,P.y,'wander');enemy.fa=0;noise(P.x,P.y,5);hearNoise();assert.equal(enemy.s,'wander');
reset();enemy=spawnE('shade',P.x+2,P.y,'chase');enemy.fa=Math.PI;enemy.lk=0;ticks(.5);assert(enemy.seen);st[I(51,50)]=WALL;IN.kx=-1;ticks(2);assert.equal(enemy.seen,0);
reset();enemy=spawnE('shade',P.x+.8,P.y,'chase');enemy.fa=Math.PI;enemy.lk=enemy.cd=0;ticks(.8);assert(P.hp<100);
console.log('all combat checks passed');
  reset();
  st[I(51,50)]=DOOR;st[I(51,49)]=WALL;st[I(51,51)]=WALL;
  walkTo(53.5,50.5);ticks(.5);assert(P.x<51);
  doorF(I(51,50))();walkTo(53.5,50.5);ticks(1.8);
  assert(Math.abs(P.x-53.5)<.16);
  assert.equal(ATKH,false);
  // Manual steering can clear a jamb but must not open or bypass a shut door.
  reset();P.y=49.92;IN.kx=.8944;IN.ky=.4472;
  st[I(51,49)]=st[I(51,51)]=WALL;st[I(51,50)]=DOOR;
  ticks(.5);assert(P.x<51);assert.equal(st[I(51,50)],DOOR);
  doorF(I(51,50))();ticks(.6);assert(P.x>52);assert(!hitsSolid(P.x,P.y,.238));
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
    assert.equal(G.ev.camp.crew.length,3);
    assert(!armedForStrike());
    if(job==="medic")assert.equal(cnt("bandage"),3);
    assert(Object.values(P.eq).every(it=>it===null));
    assert(OB.some(o=>o.b===G.home&&o.inv&&o.inv.some(it=>it.id==="tunic")));
    if(job==="scout")assert(hasTool("pack"));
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
  assert.equal(P.hp,100);assert.equal(P.inv.length,0);assert(!armedForStrike());assert.equal(medCount(),0);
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
    assert.equal(e.hp,30);assert.equal(G.stats.kills,0);assert(!P.strike);
    P.eq.main=stick;assert(armedForStrike());
  }
  reset();enemy=spawnE("shade",P.x+.85,P.y,"chase");computeVis();
  attack();unEq(P.eq.main);ticks(.2);assert.equal(enemy.hp,30);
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
    caveEnter(false);assert(inCave());assert(!EN.some(e=>e.t==="archer"));
    const target=caveRelic(),stairs=caveStairs();
    assert(journeyRoute(I(stairs.x|0,stairs.y|0),I(target.x|0,target.y|0),false));
    moveToTile(target);assert(codexHere(3));CTX[0].fn();finishTask();
    assert.equal(c.found,15);
    loadGame(hasSave());sessionStart(false);assert(inCave());
    assert.equal(codexCount(codexState()),4);assert.equal(P.x,target.x);
    caveLeave();assert(!inCave());assert.deepEqual(st,surface);
    moveToTile(c.home);codexLeave();finishTask();
    assert(codexState().placed);saveGame();loadGame(hasSave());sessionStart(false);
    assert(codexState().placed);
  }
  function deadline(){
    EN=[];G.T=MODES[G.mode].days*DAYMIN+T0-.01;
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
  goEndless();assert.equal(G.mode,"inf");assert(!G.over);
  beginJourney("inf",123);assert.equal(G.mode,"inf");moveToTile(harbourSpot());PANEL="embark";
  codexCastOff();finishTask();assert.equal(codexState().result,"escape");
  assert.equal(hasSave().g.ev.testimony.result,"escape");
  for(const key of Object.keys(CONCLUSIONS))assert.equal(getRec().outcomes[key],1);
  console.log("Cave, clothing, testimony, deadlines, ship and three ending records passed");

  newGame("d7");EN=[];
  assert.deepEqual([MW,MH],[148,144]);assert(countryActive());
  const town=BL.filter(b=>b.x0>TX0&&b.x1<TX1&&b.y0>TY0&&b.y1<TY1);
  assert(town.includes(BL[G.home]));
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

    newGame("d40",418);
    function at(time){
      G.T=time;G.lh=Math.floor(time/60);chronicleTick(.05,.05*GMS);
      return G.ev.chronicle;
    }
    const firstDay=chroniclePlan(G.seed,1);
    assert(!at(firstDay.active.start-1).active);
    assert.equal(at(firstDay.active.start).active.id,"rest");
    assert.equal(at(firstDay.errand.start).errand.id,firstDay.errand.id);
    assert(!at(firstDay.errand.end).errand);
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

  // Swapping the two journeys must be reversible, with older armed saves preserved.
  setup={job:"shepherd",risk:"story",trait:"plain",death:"legacy"};
  newGame("d40");P.eq.main=give("staff");const first=G.seed;
  trainState().picks.fight=1;saveGame();
  newGame("d7");const second=G.seed;
  assert.equal(previousJourney().seed,first);assert.notEqual(first,second);
  assert(!armedForStrike());assert(!talent("fight",0));
  showTitle=()=>{STATE="title"};showTitle();swapJourney();
  assert.equal(G.seed,first);assert.equal(P.eq.main.id,"staff");
  assert.equal(previousJourney().seed,second);assert(talent("fight",0));
  showTitle();swapJourney();assert.equal(G.seed,second);assert(!armedForStrike());
  const held=localStorage.setItem;
  localStorage.setItem=()=>{throw Error("No space")};
  newGame("inf");assert.equal(hasSave().seed,second);assert.equal(previousJourney().seed,first);
  localStorage.setItem=held;
  console.log("Unarmed shove, equipment, talents and previous journey passed");

}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
