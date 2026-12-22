/* node survival/latch-smoke.cjs [worlds]
   Run the actual survival simulation. Only the browser and storage are replaced. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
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
    const from=countryCell(P);
    assert(!("pup" in G.ev),"companion in new game");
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
    stand(from,P.x,P.y);
    return cells
  }
  function oldTown(v){
    // A 4.21 town has no latch data, but a chest can already be empty.
    delete v.g.ev.emptyStreet;
    for(const o of v.ob)delete o.latch;
    const home=v.ob.find(o=>o.t==="chest"&&o.b===v.g.home);
    home.srch=1;home.inv=[];
    return v
  }
  function upgrade(){
    const expected=mapCheck(),v=oldTown(save());
    const contents=v.ob.map(o=>o.inv);
    sizeWorld({g:{ev:{}}});
    reload(v);
    assert.deepEqual(mapCheck(),expected,"seed changed on upgrade");
    assert(chest().srch&&!chest().inv.length,"restocked old chest");
    assert.deepEqual(save().ob.map(o=>o.inv),contents,"moved existing supplies")
  }
  function upgradeCave(){
    // A 4.21 underground save must gain latches on the first ascent,
    // even if the survivor never reloads again.
    caveEnter(false);
    reload(oldTown(save()));
    assert(inCave()&&!catchBoxes().length);
    caveLeave();
    assert(catchBoxes().includes(chest()),"uninitialized surface");
    assert(chest().srch&&!chest().inv.length,"old chest changed on ascent")
  }
  function upgrade422(under,label,keep){
    // Model a former companion save containing opened and padded latches.
    const unfinished=catchBoxes().find(o=>!o.latch.open);
    unfinished.latch={done:1,miss:1,open:0,padded:1};
    const before=catchBoxes().map(o=>[countryCell(o),{...o.latch},packI(o.inv)]);
    const inventory=packI(P.inv);
    const place={x:P.x,y:P.y,label};
    const keptLine="창고에서 보리 이삭을 챙겼다.";
    const intro="마당에서 만난 개에게 보리라는 이름을 지어 줬다.";
    const story="보리의 발자국 1/3 · 작은 발도장이 찍힌 쪽지다.";
    G.ev.pin=place;
    chronicleNote(keptLine);chronicleNote(intro);chronicleNote(story);
    if(under)caveEnter(false);
    const v=save();
    delete v.g.ev.emptyStreet;
    v.g.ev.pup={x:place.x,y:place.y,bond:2,mode:"seek",target:countryCell(unfinished),stories:1};
    reload(v);
    assert(!("pup" in G.ev),"old companion still present");
    if(under){
      assert(inCave()&&!catchBoxes().length);
      reload(save());caveLeave()
    }
    if(keep)assert.deepEqual(G.ev.pin,place,"unrelated map pin lost");
    else assert(!G.ev.pin,"stale companion marker");
    for(const journal of [G.ev.chronicle.history,G.ev.training.days]){
      const lines=journal.map(row=>row[1]);
      assert(lines.includes(keptLine),"erased an unrelated barley entry");
      assert(!lines.includes(intro)&&!lines.includes(story),"stale companion journal")
    }
    streetSetup();
    stand(countryCell(place),place.x,place.y);
    findCtx(countryCell(place));
    assert(!nearActions.some(a=>/떠돌이 개 살피기|보리 · 함께하기/.test(a.lb)),"orphaned interaction");
    assert.deepEqual(packI(P.inv),inventory,"changed survivor items");
    assert.deepEqual(catchBoxes().map(o=>[countryCell(o),o.latch,packI(o.inv)]),before,"reset a latch");
    assert(!("pup" in save().g.ev),"old companion returned on save");
    noRepeat(chest())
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
    expeditionAct("catchPress"); // A duplicate click during feedback is inert.
    assert.equal(o.latch.done,1);assert(!o.latch.open);
    assert.equal(o.latch.miss,0);
    catchQuit();assert(!catchGame);
    assert.equal(count(o),n);
    const stale=o;
    reload(save());o=chest();
    assert.equal(o.latch.done,1,"partial progress lost");
    catchOpen(stale);catchBegin(stale);
    assert(!PANEL&&!catchGame,"accepted an obsolete chest after loading");
    start(o);
    for(let i=1;i<need;i++)press(true);
    settle();
    assert(count(o)===n+2&&o.inv.every(it=>IT[it.id]&&it.n>0),"missing reward");
    const radius=Math.max(0,...NZ.map(z=>z[2]));
    noRepeat(o);
    const prior=packI(o.inv);
    reload(save());o=chest();assert.deepEqual(packI(o.inv),prior);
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
    catchForce(o);
    const tool=P.inv.find(it=>it.id===(i%2?"axe":"hammer"));
    rmInst(tool);finish();
    assert(!o.latch.open,"forced after losing tool");
    P.inv.push(tool);
    catchForce(o);stand(far,0,0);finish();
    assert(!o.latch.open);assert.deepEqual(packI(o.inv),prior);
    approach(o);NZ=[];
    const guard=spawnE("shade",P.x,P.y,"wander");
    const distant=spawnE("shade",far%MW+.5,(far/MW|0)+.5,"wander");
    catchForce(o);assert.equal(P.act.nz,11);
    // An ordinary first blow is audible before the job finishes. Only the
    // final crack extends the search of a guard that actually heard it.
    for(let tick=0;tick<12;tick++)updPlayer(.05,.05*GMS);
    assert(P.act&&!o.latch.open&&NZ.some(z=>z[2]>quietRadius&&!z.forced),"silent first strike");
    hearNoise();assert(guard.hear>0&&guard.probes<=1);
    const delayed=P.act.fn;
    finish();
    assert(NZ.some(z=>z[2]>quietRadius&&z.forced),"forced entry too quiet");
    const ordinary=NZ.find(z=>z.forced)[2]>=9?1:0;
    hearNoise();
    assert.equal(guard.probes,challenge()==="hard"?3:challenge()==="normal"?2:ordinary);
    assert(!distant.probes&&!distant.hear,"unheard noise changed a distant guard");
    const granted=packI(o.inv);
    delayed();assert.deepEqual(packI(o.inv),granted,"late duplicate callback");
    assert(!NZ.length,"duplicate final strike");
    goodsClear();closePanel();
    assert.equal(count(o),n+1,"forced reward should be smaller");
    noRepeat(o)
  }
  function underground(){
    const loot=packI(chest().inv);
    caveEnter(false);
    assert(inCave()&&!catchBoxes().length);
    reload(save());assert(inCave()&&!catchBoxes().length);
    caveLeave();
    assert.deepEqual(packI(chest().inv),loot);
    noRepeat(chest());caves++
  }
  function legacy(){
    for(const ev of [{},{openCountry:true},{openCountry:true,outskirts:1},{openCountry:true,outskirts:1,halls:1}]){
      const a=genMap(420,{g:{ev}});
      G=newG(420,"d40");G.home=a.home;Object.assign(G.ev,ev);
      P=newPlayer(a.sx,a.sy);EN=[];GI=[];FX=[];NZ=[];computeVis();sessionStart(false);
      reload(save());streetSetup();
      assert.deepEqual([MW,MH],ev.openCountry?[148,144]:[100,100]);
      assert(!("pup" in G.ev)&&!catchBoxes().length,"new content in old town")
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
      const quietRadius=quiet();
      noisy(i,quietRadius);
      if(i%3===0)underground();
      if(i===0){
        upgrade422(false,"보리를 본 자리",false);
        upgrade422(true,"떠돌이 개를 본 자리",false);
        upgrade422(true,"보리 창고",true)
      }
    }catch(err){console.error("World",i,"seed",seed);throw err}
  }
  legacy();
  console.log({worlds,boxes,clicks,caves})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
