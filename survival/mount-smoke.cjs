/* node survival/mount-smoke.cjs. The actual saved journey, inventory, controls
   and hearing model; only the browser window and storage are replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  let panel='';
  showIntro=toast=say=openMap=()=>{};
  layer=(p,h)=>{PANEL=p;panel=h};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(284);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};
  function fresh(seed){
    newGame('d40',seed);EN=[];GI=[];P.inv=[];P.eq={};P.act=null;PANEL=null;
    const a=mountAnimal();
    assert(a&&!a.tame&&!a.riding&&a.hp<55&&a.food===0);
    assert(mountOpen(a.x,a.y));assert(journeyRoute(countryCell(P),countryCell(a),true));
    assert.ok(landWide()?['farm','shep','stable'].includes(a.site):a.site==='stable');
    mountPin();assert.equal(countryCell(G.ev.pin),countryCell(a));
    assert.match(mountNote(),/붕대/);assert.match(mountNote(),/보리 이삭/);
    return a
  }
  function resume(){
    saveGame();assert(!window.__svSaveErr);
    loadGame(hasSave());sessionStart(false);PANEL=null;EN=[];
    return mountAnimal()
  }
  function finish(){
    const job=P.act;assert(job);P.act=null;job.fn()
  }
  function move(fps,seconds){
    IN.kx=fpActive()?0:.8944271909999159;IN.ky=fpActive()?-1:.4472135954999579;
    for(let n=0;n<fps*seconds;n++)footwork(1/fps,0);
    IN.kx=IN.ky=0
  }
  function clearStreet(){
    st.fill(0);bid.fill(-1);oid.fill(-1);fl.fill(GRASS);shp.fill(0);bhp.fill(0);lck.fill(0);
    BL=[];OB=[];GI=[];EN=[];FX=[];NZ=[];resetControls();kineticsReset();
    Object.assign(P,{x:52.5,y:50.5,fa:0,run:false,sneak:false,sta:100,inv:[],eq:{},act:null});
    WCACHE=0;
    Object.assign(mountAnimal(),{x:P.x,y:P.y,fa:P.fa,food:80,hp:85,riding:true,phase:0,hoof:0,t:G.T})
  }
  for(const seed of [1,121,128,3000,98535,12414575,420])fresh(seed);
  const lost=hasSave();delete lost.g.ev.donkey;
  loadGame(lost);sessionStart(false);EN=[];P.inv=[];P.eq={};
  let a=mountAnimal();assert(a&&a.site);mountPin();
  P.x=a.x;P.y=a.y;
  findCtx();assert(nearActions.some(c=>c.fn===mountPanel));
  VIS[countryCell(a)]=VST;
  const target=targetAt(sx(a.x,a.y),sy(a.x,a.y)-16*Z);
  assert(target.beast===a&&target.near);serveTarget(target);assert.equal(PANEL,'donkey');
  assert.match(panel,/먹이/);assert.match(panel,/다리/);
  mountCare('ride');assert(!P.act);assert(!a.riding);
  give('fig',1,{sp:G.T-1});mountCare('fig');assert(!P.act);assert.equal(a.food,0);
  give('barley',1);give('bandage',1);
  act('donkey',{getAttribute:q=>q==='data-k'?'barley':null});assert(P.act);
  cancelAct();assert.equal(cnt('barley'),1);assert.equal(a.food,0);
  mountCare('barley');P.x+=3;finish();P.x-=3;assert.equal(a.food,0);assert.equal(cnt('barley'),1);
  mountCare('barley');finish();assert.equal(a.food,62);assert.equal(cnt('barley'),0);
  mountCare('ride');assert(!P.act);
  mountCare('bandage');take('bandage',1);finish();assert.equal(a.hp,29);
  give('bandage',1);mountCare('bandage');finish();assert.equal(a.hp,69);assert.equal(cnt('bandage'),0);
  assert(a.tame&&mountReady(a));mountCare('ride');finish();assert(mounted());assert(!G.ev.pin?.donkey);
  a=resume();assert(a.riding&&a.tame&&a.treated&&a.hp===69&&a.food===62);
  mountOff();let origin=countryCell(a);assert(!mounted());
  a=resume();assert.equal(countryCell(a),origin);
  G.T+=DAYMIN;mountClock();assert.equal(a.food,54);
  give('fig',2,{sp:G.T+20});mountCare('fig');G.T+=22;finish();assert.equal(a.food,54);
  give('dates',2);mountCare('dates');const once=P.act.fn;finish();once();assert.equal(cnt('dates'),1);assert.equal(a.food,96);
  a.food=11.9;assert(!mountReady(a));assert.match(mountVitals(a),/포만감 11/);
  // The same controls retain walking speed and produce stronger, audible
  // hoofbeats when mounted. Standing still never generates a hoofbeat.
  for(let first of [false,true])for(let fps of [20,60,120]){
    profile().playMode=first?'survival':'adventure';
    profile().view=first?'first':'quarter';
    clearStreet();a.riding=false;move(fps,1);assert(Math.abs(P.x-52.5-3.12*(first?1.12:1))<1e-4);
    clearStreet();footwork(1/fps,0);assert(!NZ.length);
    move(fps,1);assert(Math.abs(P.x-52.5-4.92)<1e-4);
    assert(NZ.some(n=>n.hoof&&n[2]>6));assert(a.food<80);assert.equal(a.x,P.x);
    clearStreet();P.run=true;move(fps,1);
    assert(P.x-52.5>6.9&&NZ.some(n=>n.hoof&&n[2]>10));
    clearStreet();const door=I(54,50);st[door]=DOOR;st[door-MW]=st[door+MW]=WALL;
    move(fps,.3);assert(!mounted()&&st[door]===DOOR);assert(P.x<54&&a.x<54);
    clearStreet();bid[I(54,50)]=7;move(fps,.32);assert(!mounted());assert(a.x<54&&P.x<54.5);
    clearStreet();st[door]=GATE;P.x=53;a.x=P.x;findCtx();
    assert.equal(CTX[1].lb,'성문 열기');doNearby(1);assert.equal(st[door],GATEO);
    move(fps,.65);assert(mounted()&&P.x>55);
    clearStreet();a.food=.01;move(fps,.1);assert(!mounted()&&a.food===0);
  }
  clearStreet();let e=spawnE('shade',58.5,50.5,'wander');e.fa=0;
  move(60,.2);hearNoise();assert.equal(e.s,'go');
  e.x=P.x+.6;P.guardT=0;a.hp=56;hurtP(e,false,false,false);
  assert(!a.riding&&a.hp<55&&!a.treated);
  clearStreet();P.sneak=true;footwork(1/60,0);assert(!mounted());
  a=fresh(827);P.x=a.x;P.y=a.y;Object.assign(a,{tame:true,riding:true,hp:100,food:74});
  caveEnter(false);assert(!mountAnimal()&&!a.riding);const at=[a.x,a.y];
  mountPin();assert.equal(countryCell(G.ev.pin),countryCell(caveStairs()));
  G.T+=DAYMIN;mountClock();assert.equal(a.food,66);
  caveLeave();assert.equal(mountAnimal(),a);assert.deepEqual([a.x,a.y],at);
  console.log('Donkey placement, old saves, feeding, treatment, cancellation, riding, hoof noise, pursuit, attacks, indoor gates and cave return passed.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
