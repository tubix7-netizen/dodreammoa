/* node survival/companion-smoke.cjs [worlds]
   Run the actual survival simulation. Only the browser and storage are replaced. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname,"game.js"),"utf8");
const worlds = Number(process.argv[2]??8);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const saves = new Map();
const dom = {window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(4201);
  let html,boxes=0,clicks=0,caves=0;
  layer=(kind,markup)=>{PANEL=kind;html=markup};

  function save(){
    saveGame();
    assert(!window.__svSaveErr,window.__svSaveErr);
    const v=hasSave();assert(v&&v.st.length===NT);
    return v
  }
  function reload(v){
    goodsClear();closePanel();
    loadGame(v);NZ=[];FX=[];computeVis();sessionStart(false)
  }
  function stand(k,x,y){
    P.x=k%MW+.5;P.y=(k/MW|0)+.5;
    assert(!hitsSolid(P.x,P.y,.238),"blocked tile "+k);
    P.fa=Math.atan2(y-P.y,x-P.x);computeVis()
  }
  function approach(o){
    const k=countryCell(o);
    assert.equal(OB[oid[k]],o);assert.equal(st[k],FURN);
    const landings=[k-1,k+1,k-MW,k+MW].filter(j=>!solid(j)&&bid[j]===o.b);
    assert(landings.length,"unreachable box "+k);
    stand(landings[0],o.x+.5,o.y+.5);
    assert(lootReach(o.x+.5,o.y+.5,1.75));
    findCtx(k);return k
  }
  function finish(){
    const act=P.act;assert(act&&act.d>0,"missing timed action");
    P.act=null;act.fn()
  }
  function chest(){
    return OB.find(o=>o.t==="chest"&&o.b===G.home)
  }
  function mapCheck(){
    const p=G.ev.pup,from=countryCell(P);
    assert(p&&p.bond===0&&p.mode==="wait"&&p.pose==="sit","initial companion");
    assert(!solid(countryCell(p))&&hyp(P.x-p.x,P.y-p.y)<20,"unsafe spawn");
    assert(journeyRoute(from,countryCell(p),false),"dog needs an unlocked route");
    const list=catchBoxes(),cells=list.map(countryCell);
    assert.equal(new Set(cells).size,list.length,"duplicate bottom");
    assert(list.includes(chest()),"home chest missing");
    const shops=BL.filter(b=>b.ruin);
    assert.equal(shops.length,12);
    for(const b of shops)assert(list.some(o=>o.b===b.id),b.type+" missing bottom");
    for(const o of list){
      assert(o.inv&&!o.latch?.open);
      const k=approach(o);
      if(o.b===G.home||BL[o.b]?.ruin){
        assert(journeyRoute(from,k,false),"unreachable box at "+k)
      }
    }
    stand(from,p.x,p.y);
    return [p.x,p.y,cells]
  }
  function upgrade(){
    const expected=mapCheck(),v=save();
    // A 4.21 player can already have searched and emptied the chest.
    delete v.g.ev.pup;
    for(const o of v.ob)delete o.latch;
    const home=v.ob.find(o=>o.t==="chest"&&o.b===v.g.home);
    home.srch=1;home.inv=[];
    sizeWorld({g:{ev:{}}});
    reload(v);
    assert.deepEqual(mapCheck(),expected,"seed changed on upgrade");
    assert(chest().srch&&!chest().inv.length,"restocked old chest")
  }
  function upgradeCave(){
    // A 4.21 cave save has no surface companion yet. It must be added on
    // the first climb upstairs even without a second save and reload.
    caveEnter(false);
    const v=save();
    delete v.g.ev.pup;
    for(const o of v.ob)delete o.latch;
    reload(v);assert(inCave()&&!pupVisible()&&!catchBoxes().length);
    caveLeave();
    assert(G.ev.pup&&catchBoxes().includes(chest()),"uninitialized town after cave migration")
  }
  function command(k){
    const p=G.ev.pup,cell=countryCell(p);
    stand(cell,p.x,p.y);findCtx(cell);
    assert(pupVisible(),"dog invisible up close");
    const a=nearActions.find(a=>a.lb.includes(p.bond?"보리":"떠돌이 개"));
    assert(a?.fn,"dog missing from interaction list");
    a.fn();assert.equal(PANEL,"pup");
    assert(html.includes('data-k="'+k+'"'),"missing command "+k);
    expeditionAct("pupDo",null,k);
    if(P.act)finish();
    closePanel()
  }
  function companion(){
    const p=G.ev.pup,k=countryCell(p);
    const o=chest(),route=journeyRoute(k,countryCell(o),false);
    assert(route);
    // Offer only spoiled food first. A disabled UI action must also be
    // guarded when a stale command reaches the simulation.
    const old=P.inv;
    P.inv=[];give("bread",1,{sp:G.T-5});
    command("feed");assert(!p.bond&&cnt("bread")===1);
    P.inv=old;
    const n=cnt("bread");
    command("feed");
    assert.equal(cnt("bread"),n-1);assert.equal(p.bond,1);assert.equal(p.mode,"follow");
    give("bread",1);command("feed");
    assert.equal(cnt("bread"),n,"second meal on same day");
    const fear=P.fear;
    command("pet");assert(P.fear<fear);
    const after=P.fear;command("pet");assert.equal(P.fear,after,"ignored cooldown");
    command("wait");
    assert.equal(p.mode,"wait");
    const where=[p.x,p.y];
    approach(o);
    for(let j=0;j<60;j++)pupTick(.05);
    assert.deepEqual([p.x,p.y],where,"ignored wait");
    command("follow");assert.equal(p.mode,"follow");
    for(const step of route){
      const j=countryCell(step);
      if(st[j]===DOOR||st[j]===GATE)doorF(j)();
      stand(j,o.x+.5,o.y+.5);
      for(let j=0;j<10;j++){
        pupTick(.05);assert(!solid(countryCell(p)),"walked through wall")
      }
    }
    for(let j=0;j<100;j++)pupTick(.05);
    assert(hyp(P.x-p.x,P.y-p.y)<3,"failed to follow into house");
    const enemy=spawnE("shade",P.x,P.y,"wander");
    pupTick(.5);assert.equal(p.pose,"alert");
    enemy.dead=true;EN=[];pupTick(.5);
    command("sniff");
    assert.equal(pupTarget(p),o);
    assert(!o.latch.open,"dog bypassed latch");
    for(let j=0;j<100;j++)pupTick(.05);
    assert(p.found&&!o.latch.open);
    reload(save());
    assert.equal(G.ev.pup.bond,p.bond,"lost bond")
  }
  function count(o){return o.inv.reduce((n,it)=>n+(it.n||1),0)}
  function start(o,pad=false){
    const k=approach(o);
    const a=nearActions.find(a=>a.cell===k&&a.lb.includes("이중 바닥"));
    assert(a?.fn,"hidden bottom missing from interaction list");
    a.fn();assert.equal(PANEL,"catchChoice");
    if(pad){
      give("cloth",2);
      const n=cnt("cloth");
      expeditionAct("catchPad");expeditionAct("catchPad");
      assert(o.latch.padded&&cnt("cloth")===n-1,"cloth must be spent only once")
    }
    expeditionAct("catchBegin");
    assert(catchGame&&PANEL==="catch"&&html.includes('data-a="catchPress"'));
    assert.equal(catchGame.done,o.latch.done);
    assert.equal(catchGame.miss,o.latch.miss)
  }
  // Let the pointer actually cross the active window rather than writing
  // its position. Sample at 60 Hz, including any delay after a press.
  function press(hit){
    const g=catchGame;
    for(let i=0;i<600;i++){
      assert.equal(catchGame,g,"timing challenge ended early");
      if(g.wait<=0&&(Math.abs(g.pos-g.target)<=g.width/2)===hit){
        expeditionAct("catchPress");clicks++;return
      }
      catchTick(1/60)
    }
    assert.fail("pointer cannot reach "+(hit?"target":"miss"))
  }
  function settle(){
    for(let i=0;i<120&&catchGame;i++)catchTick(1/60);
    assert(!catchGame);
    closePanel();goodsClear()
  }
  function noRepeat(o){
    const prior=packI(o.inv);
    assert(o.srch&&o.latch.open);
    approach(o);catchOpen(o);catchBegin(o);catchPress();catchForce(o);
    assert(!catchGame&&!P.act,"already opened");
    assert.deepEqual(packI(o.inv),prior);
    goodsClear();closePanel()
  }
  function quiet(){
    let o=chest();
    const n=count(o);
    start(o,true);NZ=[];
    press(false);
    assert(!o.latch.padded&&!o.latch.miss&&!NZ.length,"padding did not protect against first miss");
    const need=catchGame.need;
    assert(need>=2);
    press(true);
    assert.equal(o.latch.done,1);assert(!o.latch.open);
    catchQuit();assert(!catchGame);
    assert.equal(count(o),n);
    reload(save());o=chest();
    assert.equal(o.latch.done,1,"partial progress lost");
    start(o);
    for(let i=1;i<need;i++)press(true);
    settle();
    assert(count(o)===n+2&&o.inv.every(it=>IT[it.id]&&it.n>0),"missing reward");
    pupTick(.05);assert.equal(G.ev.pup.stories,1);assert.equal(G.ev.pup.mode,"follow");
    const radius=Math.max(0,...NZ.map(z=>z[2]));
    noRepeat(o);
    const prior=packI(o.inv);
    reload(save());o=chest();assert.deepEqual(packI(o.inv),prior);
    assert.equal(G.ev.pup.stories,1,"repeated letter");
    noRepeat(o);
    const action=nearActions.find(a=>a.box===o);
    assert(action?.fn,"reward must be searchable");
    action.fn();assert(goodsLive());
    const item=o.inv[0],before=cnt(item.id);
    goodsTake(item,true);if(P.act)finish();
    assert.equal(cnt(item.id),before+1);goodsClear();
    noRepeat(o);
    return radius
  }
  function noisy(i,quietRadius){
    let o=catchBoxes().filter(o=>BL[o.b]?.ruin)[i%12];
    const k=countryCell(o),prior=packI(o.inv),n=count(o),far=countryCell(P);
    catchOpen(o);catchBegin(o);
    assert(!catchGame&&!PANEL,"remote lock");
    start(o);stand(far,0,0);catchTick(.05);
    assert(!catchGame&&!PANEL,"lock continued after walking away");
    start(o);NZ=[];
    const e=spawnE("shade",P.x,P.y,"wander");
    for(let j=1;j<=3;j++){
      press(false);
      assert.equal(o.latch.miss,j);
      assert(NZ.some(z=>z[2]>quietRadius),"mistake did not make noise");
      hearNoise();assert(e.hear>0,"miss did not attract enemy");
      if(j===1){
        catchQuit();start(o);assert.equal(catchGame.miss,1)
      }
    }
    settle();EN=[];
    reload(save());o=OB[oid[k]];
    assert.equal(o.latch.miss,3);assert(!o.latch.open);
    approach(o);catchBegin(o);assert(!catchGame,"manual retry after jam");
    closePanel();catchForce(o);assert(!P.act,"forced without tool");
    give(i%2?"axe":"hammer",1);
    catchForce(o);assert(P.act);cancelAct();
    assert(!o.latch.open);
    catchForce(o);stand(far,0,0);finish();
    assert(!o.latch.open);assert.deepEqual(packI(o.inv),prior);
    approach(o);NZ=[];catchForce(o);finish();
    goodsClear();closePanel();
    assert.equal(count(o),n+1,"forced reward should be smaller");
    assert(NZ.some(z=>z[2]>quietRadius),"forced entry too quiet");
    noRepeat(o)
  }
  function underground(){
    const p=G.ev.pup,where=[p.x,p.y,p.bond,p.mode],loot=packI(chest().inv);
    caveEnter(false);
    assert(inCave());pupTick(1);
    assert(!pupVisible()&&!catchBoxes().length);
    reload(save());assert(inCave());pupTick(1);
    assert(!pupVisible()&&!catchBoxes().length);
    caveLeave();
    const dog=G.ev.pup;
    assert.deepEqual([dog.x,dog.y,dog.bond,dog.mode],where);
    assert.deepEqual(packI(chest().inv),loot);
    noRepeat(chest());caves++
  }
  function legacy(){
    for(const ev of [{},{openCountry:true},{openCountry:true,outskirts:1},{openCountry:true,outskirts:1,halls:1}]){
      const a=genMap(420,{g:{ev}});
      G=newG(420,"d40");G.home=a.home;Object.assign(G.ev,ev);
      P=newPlayer(a.sx,a.sy);EN=[];GI=[];FX=[];NZ=[];computeVis();sessionStart(false);
      reload(save());pupSetup();pupTick(.1);
      assert.deepEqual([MW,MH],ev.openCountry?[148,144]:[100,100]);
      assert(!G.ev.pup&&!pupVisible()&&!catchBoxes().length,"new content in old town")
    }
  }
  const seeds=[0,1,2,420,4294967295,4260046087,535203442];
  for(let i=0;i<worlds;i++){
    const seed=seeds[i]??(Math.imul(i,0x9e3779b1)>>>0);
    setup={job:"scout",risk:["normal","hard","story"][i%3],trait:"plain",
      death:"legacy",view:i%2?"first":"quarter"};
    try{
      newGame(["d7","d40","inf"][i%3],seed);
      if(i===0){
        const fresh=save();
        upgradeCave();reload(fresh)
      }
      if(i%2)upgrade();else mapCheck();
      boxes+=catchBoxes().length;
      EN=[];NZ=[];
      companion();
      const quietRadius=quiet();
      noisy(i,quietRadius);
      if(i%3===0)underground()
    }catch(err){console.error("World",i,"seed",seed);throw err}
  }
  legacy();
  console.log({worlds,boxes,clicks,caves})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
