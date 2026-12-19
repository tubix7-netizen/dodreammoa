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
  // Swapping the two journeys must be reversible, with older armed saves preserved.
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
  deadline();assert.equal(codexState().result,"gospel");
  newGame("d40");codexState().found=5;deadline();assert.equal(codexState().result,"survive");
  newGame("inf");moveToTile(harbourSpot());PANEL="embark";
  codexCastOff();finishTask();assert.equal(codexState().result,"escape");
  assert.equal(hasSave().g.ev.testimony.result,"escape");
  for(const key of Object.keys(CONCLUSIONS))assert.equal(getRec().outcomes[key],1);
  console.log("Cave, clothing, testimony, deadlines, ship and three ending records passed");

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
