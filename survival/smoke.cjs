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
    assert.equal(P.eq.main.id,'stick');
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
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
