/* node survival/night-watch-smoke.cjs [worlds]
   Run the surface simulation with only the browser shell and disk replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const worlds=Number(process.argv[2]??12);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(424);
  let passes=0,reloads=0,legacy=0;
  const dt=.05;
  const active=()=>EN.filter(e=>e.watch&&!e.dead);
  const cellPos=k=>[k%MW+.5,(k/MW|0)+.5];
  const distance=(e,k)=>hyp(e.x-k%MW-.5,e.y-(k/MW|0)-.5);
  function save(){
    saveGame();assert(!window.__svSaveErr,window.__svSaveErr);
    return hasSave()
  }
  function restore(snapshot){
    loadGame(snapshot);NZ=[];FX=[];computeVis();sessionStart(false);reloads++
  }
  function frame(){
    G.T+=dt*GMS;nightWatchTick();updEnemies(dt);
    if(hiding())hideTick()
  }
  function start(seed,i){
    setup={job:'scout',risk:['normal','hard','story'][i%3],trait:'plain',
      death:'legacy',view:i%2?'quarter':'first'};
    newGame('d40',seed);EN=[];NZ=[];PANEL=null;
    nightWatchTick();assert(!active().length,'daytime patrol');
    G.T=21*60;G.lh=21;computeVis()
  }
  function hide(kind){
    const o=OB.find(o=>o.b===G.home&&o.t===kind);
    assert(o&&hidePlace(o),kind);
    const k=countryCell(o);
    const floor=[-MW,1,-1,MW].map(d=>k+d).find(k=>!solid(k)&&bid[k]===G.home);
    assert(floor!=null);
    [P.x,P.y]=cellPos(floor);
    P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);computeVis();
    enterHide(o);assert(P.act);
    const a=P.act;P.act=null;a.fn();
    assert(hiding()&&hideObject()===o&&P.sneak&&!pLit())
  }
  function dispatch(){
    nightWatchTick();
    for(let i=0;!active().length&&i<200;i++)frame();
    const [e]=active();
    assert(e,'no night patrol');assert.equal(e.t,'legion');
    assert.equal(e.watch.b,G.home);assert(!visE(e),'patrol appeared in view');
    assert(bid[countryCell(e)]<0&&!hitsSolid(e.x,e.y,ET[e.t].r));
    return e
  }
  function hiddenPass(i){
    hide(i%2?'bed':'shelf');
    const original=save(),stock=packI(P.inv);
    let e=dispatch();
    const next=G.ev.nightWatch.next;
    assert(next>G.T);
    const first=e.watch.points[0];
    assert.equal(bid[first],-1);
    let nearest=Infinity,moved=0;
    for(let j=0;j<1000&&e.watch&&!e.dead;j++){
      const x=e.x,y=e.y;
      frame();const d=hyp(e.x-x,e.y-y);
      assert(d<.21,'patrol skipped across a wall');
      assert(bid[countryCell(e)]<0&&!hitsSolid(e.x,e.y,ET[e.t].r),'patrol entered a quiet house or hit a wall');
      assert(hiding()&&!e.seen&&e.s!=='chase'&&!e.watch?.clue);
      nearest=Math.min(nearest,distance(e,first));moved+=d;
      if(j===35){
        const point=e.watch.at;
        const where=[e.x,e.y];
        restore(save());assert.equal(active().length,1);
        e=active()[0];assert(hiding());
        assert(hyp(e.x-where[0],e.y-where[1])<.12);
        assert.equal(e.watch.at,point);assert.equal(e.watch.points[0],first);
        assert.equal(G.ev.nightWatch.next,next)
      }
      if(nearest<.45&&distance(e,first)>5)break
    }
    assert(nearest<.45&&moved>5,'patrol missed its post');
    assert.equal(P.hp,100);assert.deepEqual(packI(P.inv),stock);
    const after=save();
    assert.equal(after.st,original.st,'quiet pass changed doors or windows');
    assert.deepEqual(after.lk,original.lk);assert.deepEqual(after.bh,original.bh);passes++;
    if(i===0){
      let another=false;
      // Dispatch follows the game clock. Allow one 18-minute retry after
      // the scheduled return, independently of the real-time day length.
      assert(next>DAYMIN&&next<DAYMIN+120,'unexpected return time');
      const frames=Math.ceil((next+18-G.T)/(dt*GMS))+1;
      for(let j=0;j<frames&&!another;j++){
        frame();another=active().some(other=>other!==e)
      }
      assert(another&&G.T>=next,'the patrol never returned after midnight')
    }
  }
  // Seed 420 has a west-facing window. One step down the inside wall
  // hides the survivor, while a lamp still shines onto the sill.
  function clues(){
    start(420,0);
    const k=I(6,66),e=dispatch();
    assert.equal(st[k],WIN);
    e.x=4.5;e.y=66.5;e.fa=0;
    P.x=7.5;P.y=67.25;P.sneak=true;
    assert(!hitsSolid(e.x,e.y,ET[e.t].r)&&!hitsSolid(P.x,P.y,.25));
    assert(!sightOpen(e,hyp(P.x-e.x,P.y-e.y)));
    P.eq.off=give('lamp',1);P.lampOn=false;
    assert.equal(nightWatchLight(e),-1);
    const floor=I(7,66);
    computeVis();
    assert(!visE(e)&&visionLight[floor]>0,'light should reach the floor without revealing the soldier');
    lampToggle();assert.equal(nightWatchLight(e),k);
    e.fa=Math.PI;assert.equal(nightWatchLight(e),-1);e.fa=0;
    bhp[k]=100;assert.equal(nightWatchLight(e),-1);bhp[k]=0;
    give('cloth',1);
    fortWindowJob(k,'hang');assert(P.act);
    const a=P.act;P.act=null;a.fn();
    assert(opaque(k));assert.equal(nightWatchLight(e),-1,'light leaked through a curtain');
    lampToggle();computeVis();
    assert.equal(visionLight[floor],0,'outside lamp lit a covered room');
    fortWindowJob(k,'toggle');
    lampToggle();
    assert.equal(nightWatchLight(e),k);
    for(let j=0;j<15&&!e.watch.clue;j++)frame();
    assert.equal(e.watch.clue,'light');
    assert(!e.seen&&e.s!=='chase','seeing a lit window gave away an unseen player');
    lampToggle();assert.equal(nightWatchLight(e),-1);
    const stop=e.watch.stop;
    assert(stop!=null&&bid[stop]<0);
    restore(save());
    const guard=active()[0];
    assert.equal(guard.watch.clue,'light');
    assert.equal(guard.watch.stop,stop);
    stealthStone(3.5,69.5);hearNoise();
    assert.equal(guard.watch.clue,'stone');
    assert.equal(guard.watch.stop,I(3,69));
    assert(!guard.seen&&guard.s!=='chase');
    for(let j=0;j<100&&distance(guard,I(3,69))>.8;j++)frame();
    assert(distance(guard,I(3,69))<.8,'ignored the decoy');

    // A stone landing behind a closed door still makes a sound. It must
    // not give the patrol the survivor's coordinates or a free entry.
    start(420,0);
    const other=dispatch();
    other.x=5.5;other.y=71.5;other.fa=0;
    stealthStone(7.5,71.5);hearNoise();
    assert.equal(other.watch.clue,'stone');
    assert.equal(other.watch.stop,I(5,71));
    assert(!other.watch.gate&&!other.seen);
    for(let j=0;j<100;j++)frame();
    assert.equal(st[I(6,71)],DOOR);
    assert(!other.watch.clue&&bid[countryCell(other)]<0);

    start(420,0);
    const listener=dispatch();
    listener.x=4.5;listener.y=66.5;listener.fa=0;
    P.x=7.5;P.y=67.5;
    noise(P.x,P.y,1.25);hearNoise();assert(!listener.watch.clue);
    noise(P.x,P.y,16);hearNoise();
    assert.equal(listener.watch.clue,'noise');
    const marked=listener.watch.stop;
    assert(marked!=null&&bid[marked]<0);
    P.x=9.5;P.y=65.5;frame();
    assert(!listener.seen&&listener.s!=='chase');
    assert.equal(listener.watch.stop,marked,'tracked a silent survivor through a wall')
  }
  // The same footsteps should turn into a short door inspection only
  // after corroborating evidence. This is a real door on seed 420.
  function thresholds(){
    for(const mode of ['once','twice','locked','boarded','cord','story','lamp','seen']){
      start(420,mode==='story'?2:0);
      const e=dispatch(),door=I(6,71);
      assert.equal(st[door],DOOR);
      e.x=5.5;e.y=66.5;e.fa=0;
      P.sneak=true;P.x=7.5;P.y=mode==='seen'?66.5:67.5;
      lck[door]=mode==='locked'?1:0;bhp[door]=mode==='boarded'?110:0;
      if(mode==='cord')BL[G.home].prot=1;
      const lamp=mode==='lamp'||mode==='seen';
      if(lamp){P.eq.off=give('lamp',1);lampToggle()}
      const strength=shp[door];
      let entered=false,from=0,broke=0;
      for(let j=0;j<(mode==='locked'?520:320);j++){
        if(!lamp&&(j===0||mode!=='once'&&j===12))noise(P.x,P.y,11);
        frame();
        if(!j)assert.equal(e.watch.clue,lamp?'light':'noise');
        if(mode==='seen'&&e.s==='chase')break;
        assert(!e.seen&&e.s!=='chase','automatic detection '+mode);
        if(!from&&shp[door]<strength)from=G.T;
        if(!broke&&st[door]===DOORB)broke=(G.T-from)/GMS+1.3;
        if(countryCell(e)===I(7,71))entered=true
      }
      if(mode==='seen'){
        assert(e.seen&&e.s==='chase','ignored a survivor in plain sight');
        continue
      }
      // A lock holds for a while, then the door gives way.
      if(mode==='locked')assert(broke>8&&broke<20,'broken after '+broke);
      assert.equal(entered,mode==='twice'||mode==='lamp'||mode==='locked',mode);
      assert.equal(st[door],mode==='locked'?DOORB:entered?DOORO:DOOR,mode);
      assert.equal(shp[door],mode==='locked'?0:strength);assert.equal(lck[door],0);
      assert.equal(bhp[door],mode==='boarded'?110:0);
      assert(bid[countryCell(e)]<0,'guard never returned to the street')
    }
  }
  function shift(){
    start(420,0);
    trySleep();assert(P.sleep);
    const e=dispatch();
    assert(P.sleep,'sleep interrupted at dispatch');
    e.x=4.5;e.y=66.5;e.fa=0;P.x=7.5;P.y=67.5;
    P.eq.off=give('lamp',1);lampToggle();
    frame();assert(!P.sleep,'a lit window should wake a sleeping survivor when investigated');
    assert(watchNearby()&&e.watch.clue==='light');
    G.T=DAYMIN+6*60;nightWatchTick();
    assert(!active().length&&!watchNearby(),'patrol persisted through dawn');
    G.T=DAYMIN+21*60;lesson={};nightWatchTick();
    assert(!active().length,'patrol dispatched into tutorial');lesson=null
  }
  function occupiedWorld(){
    // Use the production update loop, a different house, and a full
    // population. The newly assigned patrol cannot remove a sentry.
    start(420,0);initialEnemies(MAXE);
    const sentries=EN.filter(e=>e.post);
    assert.equal(EN.length,MAXE);assert(sentries.length);
    const house=BL.find(b=>b.type==='house');
    const k=raidRoom(raidSurface(),house);
    [P.x,P.y]=cellPos(k);computeVis();
    update(dt);
    assert.equal(EN.length,MAXE);
    assert(sentries.every(e=>EN.includes(e)));
    assert.equal(active().length,1);assert.equal(active()[0].watch.b,house.id)
  }
  function underground(){
    start(420,0);dispatch();
    caveEnter(false);assert(inCave());nightWatchTick();
    assert.equal(active().length,0,'underground patrol');
    restore(save());assert(inCave());nightWatchTick();
    assert.equal(active().length,0,'surface patrol copied into a cave');
    caveLeave();assert(!inCave());nightWatchTick();
    assert.equal(active().length,1,'duplicate or lost patrol after a cave save')
  }
  function oldMaps(){
    for(const flags of [{},{openCountry:true},{openCountry:true,outskirts:1},{openCountry:true,outskirts:1,halls:1}]){
      const a=genMap(420,{g:{ev:flags}});
      G=newG(420,'d40');G.home=a.home;Object.assign(G.ev,flags);
      P=newPlayer(a.sx,a.sy);EN=[];GI=[];FX=[];NZ=[];computeVis();sessionStart(false);
      const before=save();
      restore(before);G.T=21*60;G.lh=21;computeVis();dispatch();
      assert.equal(save().st,before.st);legacy++
    }
  }
  const seeds=[0,1,2,420,4294967295,4260046087,535203442];
  for(let i=0;i<worlds;i++){
    const seed=seeds[i]??(Math.imul(i,0x9e3779b1)>>>0);
    try{start(seed,i);hiddenPass(i)}
    catch(err){console.error('World',i,'seed',seed);throw err}
  }
  // These street corners belong to the older map, which old saves still use.
  const land=LAND;LAND=1;clues();shift();thresholds();LAND=land;
  occupiedWorld();underground();oldMaps();
  console.log({worlds,passes,reloads,legacy})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
