// node survival/lamplight-smoke.cjs
// Ordinary patrols use the same walls, evidence and saves as the night watch.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
function checks(){
  OPT.snd=0;OPT.tipDone=1;OPT.dread=1;Math.random=mulberry(438);
  showIntro=toast=say=openMap=()=>{};
  let body='';
  layer=(panel,html)=>{PANEL=panel;body=html};
  closePanel=()=>{PANEL=null};
  function start(view='first',seed=420,risk='normal'){
    setup={job:'scout',risk,trait:'plain',death:'legacy',view,playMode:view==='quarter'?'adventure':'survival'};
    newGame('d40',seed);PANEL=null;STATE="play";EN=[];NZ=[];FX=[];
    G.T=21*60;G.lh=21;G.wx=null;P.eq.off=give('torch',1);P.lampOn=true;
    P.x=7.5;P.y=67.25;P.sneak=true;P.mv=0;P.fa=0;
    hordeGlow=false;computeVis()
  }
  function guard(t='legion'){
    const e=spawnE(t,4.5,66.5,'wander');e.fa=0;return e
  }
  function tick(e,n=1){
    for(let i=0;i<n;i++){
      G.T+=.05*GMS;updE(e,.05,hyp(P.x-e.x,P.y-e.y))
    }
  }
  function reload(){
    saveGame();assert(!window.__svSaveErr,window.__svSaveErr);loadGame(hasSave());
    NZ=[];FX=[];computeVis()
  }
  // The same corner used for the curtain test in night-watch-smoke.
  const width=LAND;LAND=1;start();
  const k=I(6,66);assert.equal(st[k],WIN);
  let e=guard();assert(!sightOpen(e,3.1));
  e.post=1;e.postX=e.x;e.postY=e.y;
  tick(e);assert(e.watch?.passing);assert.equal(e.watch.clue,'light');
  assert(!e.seen&&e.s==='go');assert.equal(e.watch.stop,I(5,66));
  assert.notEqual(e.tx,P.x);assert(!watchTorch.on(e));
  P.lampOn=false;assert.equal(nightWatchLight(e),-1);
  reload();e=EN.find(v=>v.watch?.passing);
  assert(e&&e.post===1&&e.postX===4.5&&e.postY===66.5);assert.equal(e.watch.face,k);
  P.x=9.5;P.y=69.5;
  let near=10;
  for(let i=0;i<180&&e.watch;i++){tick(e);near=Math.min(near,watchDist(e,I(5,66)));assert(!e.watch?.gate)}
  assert(near<.25&&!e.watch&&!e.dead&&e.s!=='chase');
  start();
  for(const type of ['legion','rider']){
    e=guard(type);assert.equal(e.t,type);
    const check=()=>{e.fireCheck=0;watchPassing(e,.05);return !!e.watch};
    e.fa=Math.PI;assert(!check());e.fa=0;
    bhp[k]=100;assert(!check());bhp[k]=0;
    st[k]=DOOR;assert(!check());st[k]=WIN;
    G.T=13*60;assert(!check());G.T=21*60;
    P.lampOn=false;assert(!check());P.lampOn=true;
    e.lured=true;e.hear=1;assert(!check());e.lured=false;e.hear=0;
    P.eq.off=give('lamp',1);assert(check());
    for(let i=0;i<70;i++)watchCheck(e,.05);
    assert.equal(!!e.watch.gate,type==='legion');assert(!e.seen);
    if(type==='rider'){reload();assert(EN.some(v=>v.t==='rider'&&v.watch?.passing))}
    EN=[]
  }
  start();
  const normal=guard();P.y=66.5;
  let pd=hyp(P.x-normal.x,P.y-normal.y);
  assert(sightOpen(normal,pd));P.lampOn=false;
  for(let i=0;i<60;i++)assert(!noticePlayer(normal,pd,.05));
  assert.equal(normal.aw,0);
  P.lampOn=true;let i=0;while(i++<40&&!noticePlayer(normal,pd,.05)){}
  assert(i>=8&&i<24,'time to identify an exposed torch '+i);
  start();
  e=guard();P.lampOn=false;
  const stove=OB.find(o=>o.b===G.home&&o.t==='oven');assert(stove&&!fireShines(stove));
  const pit=mkObj('campfire',7,66,{fuel:120,bankedAt:G.T});P.x=7.5;P.y=67.5;
  tick(e);assert.equal(e.watch?.face,k);
  provisionOpen(pit);assert(body.includes('불빛 가리기'));
  provisionAct('provDo',0,'bank');assert(P.act);cancelAct();assert(fireShines(pit));
  function finish(){const a=P.act;assert(a);P.act=null;a.fn()}
  const fuel=provisionFuel(pit);
  bankFire(pit);finish();assert.equal(provisionFuel(pit),fuel);
  assert(!fireShines(pit)&&nightWatchLight(e)<0);reload();
  const fire=OB[oid[I(7,66)]];assert(fire.covered&&!fireShines(fire));
  bankFire(fire);finish();assert(fireShines(fire));
  bankFire(fire);finish();assert(provisionBurn(30,fire)&&fireShines(fire));
  console.log('Direct sight, lit windows, riders, post, memory and banked fires passed.');

  LAND=width;
  // On the full-size map, light escaping from a tended oven takes the
  // guard to a door. A save mid-listen must not repeat the first rattle.
  start();
  const house=BL[G.home],oven=OB.find(o=>o.b===G.home&&o.t==='oven');
  ignitionSet(oven,240);P.lampOn=false;
  const win=watchPortals(house).find(p=>!p.door&&p.k%MW===house.x0);
  let soldier=guard();
  soldier.x=win.out%MW-.5;soldier.y=(win.out/MW|0)+.5;
  P.x=house.x0+5.5;P.y=house.y0+4.5;
  const heard=[],playCue=foleyPlay;
  foleyPlay=(name,x,y,gain,pitch,group)=>{
    if(group==='latch'||group==='door')heard.push([name,I(x|0,y|0)])
  };
  let gate,saved=false,entered=false;
  for(let n=0;n<420;n++){
    tick(soldier);
    const w=soldier.watch;
    if(n===0)assert.equal(w?.face,win.k);
    if(!w)break;
    assert(!soldier.seen&&soldier.s!=='chase');
    if(!gate&&w.gate){
      assert(n>=47&&n<56);
      gate=w.gate.k;oven.covered=true;fireChanged()
    }
    if(!saved&&heard.length===1){
      assert.equal(st[gate],DOOR);
      reload();soldier=EN.find(v=>v.watch?.passing);
      assert(soldier&&soldier.watch.hold>.28);saved=true
    }
    if(w.inside)entered=true
  }
  assert(entered&&saved&&!soldier.watch&&!soldier.dead);
  assert.equal(st[gate],DOORO);
  assert.deepEqual(heard,['brace','creak','open'].map(n=>[n,gate]));
  foleyPlay=playCue;
  console.log('Full map, hearth light, one entrance and mid-listen save passed.');

  function track(view='first',mode='walk',hz=60){
    resetControls();kineticsReset();P.x=P.y=62.5;P.fa=0;P.walkPh=.6*Math.PI;
    P.eq.feet=null;P.sneak=mode==='quiet';P.run=mode==='run';P.sta=P.hp=P.ene=100;P.hun=P.thi=75;
    profile().view=view;profile().playMode=view==='quarter'?'adventure':'survival';NZ=[];
    for(let x=58;x<91;x++)for(let y=59;y<67;y++){let k=I(x,y);bid[k]=oid[k]=-1;st[k]=0;fl[k]=ROAD}
    if(view==='quarter'){IN.kx=.894427;IN.ky=.447214}else IN.ky=-1;
    const contacts=[];let n=0;
    for(let j=1;j<=hz*4;j++){
      footwork(1/hz,0);
      assert(Math.abs(gaitFor(P).phase-P.walkPh/Math.PI)<1e-8);
      if(NZ.length>n){
        assert(NZ[n].foot&&P.walkPh%Math.PI<Math.PI*.27);
        contacts.push(j/hz);n++
      }
    }
    const d=P.x-62.5;
    if(mode==='walk'){
      assert(Math.abs(d-(view==='quarter'?9.12:7.6))<.05);
      assert(contacts[0]>.12&&contacts[0]<.28);
      for(let j=1;j<n;j++)assert(Math.abs(contacts[j]-contacts[j-1]-(view==='quarter'?.43:.479))<1/hz+.004)
    }
    IN.kx=IN.ky=0;for(let j=0;j<hz;j++)footwork(1/hz,0);
    assert(gaitFor(P).walk<.001);
    P.run=P.sneak=false;
    return [n,Math.round(d*10)]
  }
  start();
  for(const v of ['first','third','quarter']){
    const steps=track(v);
    for(const hz of [20,120])assert.deepEqual(track(v,'walk',hz),steps);
    const quiet=track(v,'quiet'),run=track(v,'run');
    assert(quiet[0]<steps[0]&&quiet[1]<steps[1]);assert(run[1]>steps[1]*2);
    if(v==='quarter')continue;
    levelLook();const yaw=P.fa;
    fpLook(0,1e6);assert.equal(fpPitch,v==='first'?-.76:-.61);assert.equal(P.fa,yaw);
    tiltLook(-1e6);tiltLook(NaN);assert.equal(fpPitch,v==='first'?-.76:-.61);
    fpLook(0,-1e6);assert.equal(fpPitch,.25);assert.equal(P.fa,yaw);
    levelLook();assert.equal(fpPitch,0);
    PANEL='menu';fpLook(0,500);assert.equal(fpPitch,0);PANEL=null
  }
  console.log('Measured steps at 20, 60 and 120 Hz, stops, runs and vertical camera limits passed.');

  function echo(view,seed,turn,still,unprotected=false){
    setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view,playMode:'survival'};
    newGame('d40',seed,'flight');PANEL=null;
    assert.equal(inCave(),seed===5555);assert(!EN.some(v=>hyp(P.x-v.x,P.y-v.y)<FLIGHT_BUFFER));
    if(unprotected)P.eq.off=give("lamp",1);
    const before=[P.x,P.y,P.fa,P.hp,EN.length,NZ.length],take=[];
    const play=foleyPlay,random=Math.random;
    foleyPlay=(...a)=>take.push(a);foleyRand=mulberry(849);stillView={matches:still};
    Math.random=()=>assert.fail('Atmosphere changed a gameplay roll');
    dreadReset(0);dreadCueStart(0);
    const c=dread.cue;assert.equal(c.k,'crossing');
    for(let t=0;t<4200&&!c.fx;t+=100)dreadCueTick(t,false);
    assert(c.fx&&c.fx.e.omen&&G.ev.sawEcho);
    assert(take.length>=3&&take[1][0]==='drag');
    assert(hyp(c.fx.x-P.x,c.fx.y-P.y)<nightReach(lightR()));
    assert(stealthTrace(P.x,P.y,c.fx.x,c.fx.y,false));assert(c.side>0);
    for(let t=0;t<=4400;t+=20){
      if(t===920&&turn)P.fa+=Math.PI;
      shadeFrame(c,c.show+t);
      assert(!hitsSolid(c.fx.x,c.fx.y,.16));assert(c.fx.e.al>=0&&c.fx.e.al<=1);
      if(t===640)assert(c.fx.e.al>.9);
      if(!unprotected&&c.fx.e.al>0)assert(hyp(c.fx.x-P.x,c.fx.y-P.y)>=FIRE_GAP);
      if(c.done)break
    }
    assert(c.done);assert.equal(!!c.passed,unprotected&&!turn&&!still);
    assert.equal(!!c.flinch,!unprotected&&!turn&&!still);
    if(c.flinch)assert(take.some(a=>a[0]==='recoil')&&take.some(a=>a[0]==='inhale'));
    assert.deepEqual([P.x,P.y,P.fa,P.hp,EN.length,NZ.length],before.map((v,i)=>i===2&&turn?v+Math.PI:v));
    dreadCueEnd();assert(!echoTension()&&!c.fx.e.al);
    if(inCave()){
      P.lampOn=false;assert(caveDark());assert(!shadeAhead(c,4900));
      const data=new Uint32Array(48),r={w:8,h:6,main:{data}};
      fpAir={cave:true,gloom:1,lamp:0,hearth:null};fpDust(r,1,0,6,3);assert(data.every(x=>x===0))
    }
    foleyPlay=play;Math.random=random
  }
  echo('first',7,false,false,true);echo('first',7,false,false);echo('third',7,true,false);
  echo('third',5555,false,false);echo('first',5555,false,true);
  start('quarter');for(let i=0;i<45;i++){dreadCueStart(0);assert.notEqual(dread.cue.k,'crossing');dreadCueEnd()}
  console.log('Seeded surface and cave echoes, free look, turn-away, solitude, motion reduction and darkness passed.');
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map(),shell={window:{},console,document:{getElementById(){return null}},performance,assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=',()=> '\n('+checks.toString()+')();\nwindow.__sv='),shell);
