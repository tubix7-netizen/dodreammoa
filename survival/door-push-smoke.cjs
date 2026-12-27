/* node survival/door-push-smoke.cjs — run against the same controls and
   collision code as the game, without exporting simulation internals. */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict"),saves=new Map();
const source=fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const dom={window:{},document:{getElementById(){return null}},assert,console,performance,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
  setTimeout(){},clearTimeout(){}};
function tests(){
  showIntro=toast=()=>{};OPT.tipDone=1;OPT.snd=0;Math.random=mulberry(302);
  STATE="play";PANEL=null;
  const k=I(51,50);
  function reset(axis=1,sign=1,first=false){
    st.fill(0);bid.fill(-1);shp.fill(0);bhp.fill(0);lck.fill(0);oid.fill(-1);fl.fill(GRASS);
    BL=[];OB=[];GI=[];EN=[];FX=[];NZ=[];G=newG(4,"d7");
    G.ev.survivor={view:first?"first":"quarter",risk:"normal"};
    P=newPlayer(51.5-(axis===1?sign:0),50.5-(axis===1?0:sign));
    resetControls();P.fa=Math.atan2(axis===1?0:sign,axis===1?sign:0);
    const wall=axis===1?MW:1;
    for(let i=-5;i<=5;i++)st[k+i*wall]=WALL;
    st[k]=DOOR;shp[k]=90;
    computeVis()
  }
  function move(fps,seconds,touch=false){
    const dx=Math.cos(P.fa),dy=Math.sin(P.fa),x=dx-dy,y=(dx+dy)/2,len=hyp(x,y);
    IN[touch?"jx":"kx"]=fpActive()?0:x/len;IN[touch?"jy":"ky"]=fpActive()?-1:y/len;
    for(let frame=0;frame<fps*seconds;frame++)footwork(1/fps,0);
    IN.kx=IN.ky=IN.jx=IN.jy=0
  }
  function context(){
    findCtx(k);
    const actions=nearActions.filter(a=>a.cell===k);
    assert(!actions.some(a=>/문 열기|문 닫기|살며시 열기/.test(a.lb)));
    assert(actions[0].door);return actions[0]
  }
  function idle(fps,seconds){
    for(let i=0;i<fps*seconds;i++)footwork(1/fps,0)
  }
  function unlatched(){
    findCtx(k);
    assert(!nearActions.some(a=>a.cell===k&&a.door));
    doorCommand(k).fn();assert.equal(lck[k],0)
  }
  for(const axis of [1,MW])for(const sign of [-1,1])for(const fps of [20,60,120]){
    for(const first of [true,false])for(const touch of [true,false]){
      reset(axis,sign,first);
      const along=()=>(axis===1?P.x-51.5:P.y-50.5)*sign;
      assert(opaque(k)&&solid(k));const stale=context();assert.equal(stale.lb,"문 잠그기");
      move(fps,.15,touch);
      const early=doorSwing(k);assert(early&&early.fraction>0&&early.fraction<.28);
      assert.equal(early.sign,sign);assert.equal(early.side,+(axis===1));
      assert(solid(k)&&opaque(k));const at=along(),angle=early.fraction;
      stale.fn();unlatched();
      move(fps,.15,touch);
      assert(doorSwing(k).fraction>angle&&along()>at&&along()<-.73);
      assert(!hitsSolid(P.x,P.y,.238));
      // The hinge takes the same time at either walking pace. Allow a
      // further 1.3 metres of travel once the panel clears the shoulder.
      const pace=first?1.9:2.28;
      move(fps,.17+1.3/pace,touch);
      assert.equal(st[k],DOORO);assert(!opaque(k)&&!solid(k));
      assert(along()>.45);assert(!hitsSolid(P.x,P.y,.238));
      unlatched();
      if(along()<.85)move(fps,.3/pace,touch);
      assert(along()>.8);idle(fps,.63);
      const closing=doorSwing(k);assert(closing&&closing.fraction>0&&closing.fraction<1);unlatched();
      idle(fps,.7);assert.equal(st[k],DOOR);assert(!doorSwing(k));assert.equal(lck[k],0);
      const bolt=context();bolt.fn();assert.equal(lck[k],PLAYER_BOLT);assert(opaque(k));
      bolt.fn();assert.equal(lck[k],PLAYER_BOLT);
      P.fa+=Math.PI;move(fps,.45,touch);assert.equal(st[k],DOOR);
      assert.equal(context().lb,"잠금 해제");context().fn();
      assert(!lck[k]&&solid(k)&&opaque(k));
      move(fps,.87,touch);assert.equal(st[k],DOORO)
    }
  }
  reset();P.x=50.71;P.y=50.72;
  G.ev.fort={pieces:{[k]:{i:1,face:1}},cloth:{}};
  move(60,.25);assert(doorSwing(k).fraction>0&&doorSwing(k).fraction<.65);
  move(60,1);assert(P.x>52&&st[k]===DOORO);
  idle(60,2);assert.equal(st[k],DOOR);
  reset();move(60,.22);idle(60,1);
  assert.equal(st[k],DOOR);assert(!doorSwing(k)&&!hitsSolid(P.x,P.y,.238));
  reset();move(60,.7);idle(60,3);assert.equal(st[k],DOORO);assert(doorSwing(k).fraction===1);
  P.x=52.5;idle(60,.6);assert(doorSwing(k).fraction<1);
  P.fa=Math.PI;move(60,.33);assert.equal(st[k],DOORO);idle(60,1);assert.equal(doorSwing(k).fraction,1);
  hitStruct(k,110);idle(60,2);assert(!doorSwing(k)&&st[k]===DOORB);
  const loud=[];
  for(const mode of ["sneak","walk","run"]){
    reset();P.sneak=mode==="sneak";P.run=mode==="run";
    let latch=0;
    const prior=foleyLatch;
    foleyLatch=(...args)=>{latch++;prior(...args)};
    for(let i=0;i<70&&st[k]===DOOR;i++)move(60,1/60);
    assert.equal(st[k],DOORO);assert.equal(latch,1);loud.push(NZ.find(n=>!n.foot)[2]);foleyLatch=prior
  }
  assert(loud[0]<loud[1]&&loud[1]<loud[2]);
  reset();bhp[k]=55;move(60,1);assert.equal(st[k],DOOR);
  reset();st[k]=GATE;move(60,1);assert.equal(st[k],GATE);
  reset();P.x=50.71;P.y=49.88;move(60,.6);assert.equal(st[k],DOOR);
  reset();P.x=50.71;P.kvx=6.2;P.running=true;footwork(.05,0);assert.equal(st[k],DOOR);
  reset();walkTo(53.5,50.5);for(let i=0;i<60;i++)footwork(1/60,0);assert.equal(st[k],DOOR);
  reset();const hidden=context();P.y=49.5;st[I(50,50)]=WALL;
  hidden.fn();assert.equal(lck[k],0);
  reset();st[k]=DOORO;P.x=51.5;idle(60,2);unlatched();assert.equal(st[k],DOORO);
  P.x=50.5;EN=[{x:51.5,y:50.5}];idle(60,2);unlatched();assert.equal(st[k],DOORO);
  EN=[];G.ev.camp={crew:[{x:51.5,y:50.5}]};idle(60,2);doorCommand(k).fn();assert.equal(st[k],DOORO);
  G.ev.camp=null;idle(60,1.6);assert.equal(st[k],DOOR);
  hitStruct(k,110);assert(!lck[k]&&st[k]===DOORB);
  for(const lock of [1,2])for(const tool of [false,true]){
    reset();lck[k]=lock;if(tool)give("hammer",1);
    move(60,.5);assert.equal(st[k],DOOR);assert.equal(lck[k],lock);
    const act=context();assert(act.lb.includes("잠금 해제"));act.fn();
    assert.equal(P.act.d,tool?5:8);assert.equal(P.act.nz,tool?8:15);
    const finish=P.act.fn;P.act=null;bhp[k]=55;finish();assert.equal(lck[k],lock);
    bhp[k]=0;act.fn();const done=P.act.fn;P.act=null;done();
    assert.equal(lck[k],0);assert.equal(st[k],DOOR);assert.equal(!!G.alarm,lock===2);
    move(60,.83);assert.equal(st[k],DOORO)
  }
  newGame("d7",501);
  const orig=st.findIndex((s,i)=>s===DOOR&&!bhp[i]&&!lck[i]);
  assert(orig>=0);
  const legacy=hasSave();lck[orig]=PLAYER_BOLT;
  saveGame();loadGame(hasSave());assert.equal(lck[orig],PLAYER_BOLT);assert.equal(st[orig],DOOR);
  loadGame(legacy);assert.equal(lck[orig],0);assert.equal(st[orig],DOOR);
  function finish(){
    const action=P.act;assert(action);P.act=null;action.fn()
  }
  function approachRoute(from,to){
    const path=journeyRoute(from,to,false);assert(path?.length);
    P.x=path.at(-1).x;P.y=path.at(-1).y
  }
  // Follow a generated route to the smith's shelf. Check the hook is
  // actually transferable, then use the real lock, movement and chest.
  for(const seed of [1,420,457944,535203442]){
    newGame("d7",seed);
    const box=OB.find(o=>o.hookStore),door=box.hookStore,start=countryCell(P);
    const rack=OB.find(o=>o.inv?.some(it=>it.id==="bronzeHook"));
    assert(rack&&rack.t==="smith"&&!rack.latch&&BL[rack.b].type==="smithy");
    assert.equal(lck[door],HOOK_BOLT);assert.equal(ecost(door),-1);
    assert.equal(journeyRoute(start,countryCell(box),true),null);
    assert(journeyRoute(start,door+MW,false));
    const x=door%MW+.5,y=(door/MW|0)+1.5;
    P.x=x;P.y=y;P.fa=-Math.PI/2;
    give("hammer",1);give("axe",1);doorCommand(door).fn();assert(!P.act);
    const random=Math.random;
    Math.random=()=>0;quake();Math.random=random;
    const team={out:true},event={raid:{opened:[]}};
    for(let i=0;i<4;i++){raidKnock(raidSurface(),event,{id:77},team,door);G.T+=5}
    assert(!event.raid.opened.length&&team.hold);
    burnOut(BL[rack.b]);assert(rack.inv.some(it=>it.id==="bronzeHook"));
    hitStruct(door,999);doorF(door)();move(60,.35);
    assert.equal(st[door],DOOR);assert.equal(lck[door],HOOK_BOLT);
    assert(!nearConts().includes(box));
    const city=walledTowns.indexOf(townAt(rack.x,rack.y));
    if(city>=0&&G.ev.ward){
      assert.equal(journeyRoute(countryCell(P),countryCell(rack),false),null);
      const camp=G.ev.ward.camps[city],t=walledTowns[city],side=camp.side;
      approachRoute(countryCell(P),countryCell(camp));
      wardTake(camp);finish();assert(G.ev.ward.keys[city]);
      const g=siegeGates(t)[side],gate=wardCells(t,side)[0];
      approachRoute(countryCell(P),gate+g[2]+g[3]*MW);
      wardUse(gate);assert.equal(st[gate],GATEO)
    }
    approachRoute(countryCell(P),countryCell(rack));
    lootSearch(rack,false);finish();assert(rack.srch);goodsClear();
    const hook=rack.inv.find(it=>it.id==="bronzeHook");
    lootMove(rack,[hook],false,false);if(P.act)finish();
    assert(hasTool("bronzeHook"));assert(itActs(hook).some(a=>a[0]==="hookStore"));
    const map=openMap;openMap=()=>{};markHookStore();openMap=map;
    assert.equal(countryCell(G.ev.pin),door);
    saveGame();loadGame(hasSave());
    assert(hasTool("bronzeHook")&&lck[door]===HOOK_BOLT);
    P.x=x;P.y=y;P.fa=-Math.PI/2;kineticsReset();
    doorCommand(door).fn();cancelAct();assert.equal(lck[door],HOOK_BOLT);
    doorCommand(door).fn();take("bronzeHook",1);finish();assert.equal(lck[door],HOOK_BOLT);
    give("bronzeHook",1);
    doorCommand(door).fn();finish();
    assert(!lck[door]&&st[door]===DOOR);
    move(60,.24);assert.equal(st[door],DOOR);
    const angle=doorSwing(door).fraction;assert(angle>0&&angle<.65);
    saveGame();loadGame(hasSave());assert.equal(doorSwing(door).fraction,angle);
    move(60,1.11);assert.equal(st[door],DOORO);
    const reward=OB.find(o=>o.hookStore===door);
    assert(nearConts().includes(reward));assert(reward.inv.some(it=>it.id==="balm"));
    lootSearch(reward,true);finish();goodsClear();reward.inv.length=0;
    saveGame();loadGame(hasSave());assert.equal(st[door],DOORO);
    assert.equal(OB.find(o=>o.hookStore===door).inv.length,0);
    assert(doorSwing(door));idle(60,2);
    assert.equal(st[door],DOOR);assert(!doorSwing(door)&&!lck[door]);
  }
  console.log("Bronze hook passed. Guaranteed search, locked perimeter, interruption, map marker, walking, loot and saved empty store.");
  console.log("Door push passed. Camera modes, sticks, keyboard, four faces, 20/60/120 FPS, locks, obstructions, bells, save reload. Noise radii",loud)
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
