// node survival/sweep-smoke.cjs
// Use the same generated building, door, hidden furniture and perception
// code that run in all three views. Only the display and storage are stand-ins.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const disk=new Map();
const shell={window:{},document:{getElementById:()=>null},assert,console,performance,
  setTimeout(){},clearTimeout(){},localStorage:{
    getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)
  }};
function exercise(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(424);
  const step=.05;
  function reload(){
    saveGame();assert(!window.__svSaveErr);
    loadGame(hasSave());NZ=[];FX=[];computeVis();sessionStart(false)
  }
  function begin(mode,view,risk='normal'){
    setup={job:'scout',risk,trait:'plain',death:'legacy',view};
    newGame(mode,420);EN=[];PANEL=null;NZ=[];
    G.T=1260;G.lh=21;computeVis()
  }
  function advance(e,t){
    for(let j=0;j<Math.round(t/step);j++){
      G.T+=step*GMS;
      if(e.watch)watchMarch(e,step);
      breathTick(step);sweepPulse(step);
    }
  }
  function byWindow(){
    const port=watchPortals(BL[G.home]).find(p=>st[p.k]===WIN&&!opaque(p.k)&&watchOutside(p.out)&&!solid(p.inside));
    assert(port,'clear window');
    const k=port.k;
    const e=watchOrder(BL[G.home],{round:1});
    e.x=port.out%MW+.5;e.y=(port.out/MW|0)+.5;
    const w=e.watch;w.look[0]=k;w.points[0]=port.out;
    P.x=port.inside%MW+.5;P.y=(port.inside/MW|0)+.5;
    e.fa=Math.atan2(P.y-e.y,P.x-e.x);
    P.lampOn=false;P.sneak=true;P.running=false;P.mv=0;
    computeVis();return e
  }
  for(const view of ['first','quarter','third']){
    setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',startAt:'dusk',view};
    newGame('d40',420);PANEL=null;
    assert.equal(G.T,1170);assert.equal(G.lh,19);assert.equal(survStr(),'0분');
    assert.equal(P.thi,52);assert.equal(P.hun,61);assert.equal(P.awake,690);
    assert.equal(civilianList().length,0);assert(!G.ev.journey);
    assert(!G.wplan,'the first rain is already accounted for');
    assert.equal(profile().view,view);assert(!G.ev.nightWatch?.active);
    G.T+=13;reload();assert.equal(survStr(),'13분');
    assert(!G.ev.nightWatch?.active&&!G.ev.tableBook);
    G.T=1199.98;P.sneak=true;P.lampOn=false;
    let scanned=false;
    for(let i=0;i<800;i++){
      G.T+=GMS*step;nightWatchTick();updEnemies(step);sweepPulse(step);
      if(EN.some(e=>e.watch?.scan&&e.watch.hold>.8)){scanned=true;break}
    }
    assert(scanned,'a physical guard reached a window from the dusk start');
  }
  for(const mode of ['d7','d40','inf']){
    begin(mode,'quarter');
    for(const t of [1260,1439.99,1440,1520,1799.9]){
      G.T=t;G.lh=Math.floor(t/60);
      reload();settlersArrival(G.ev.camp);journeyDue();tableTick(step);
      assert(!tableToday()&&!G.ev.journey,'quiet through dawn '+mode);
      assert.equal(civilianList().length,0,'no midnight arrival '+mode)
    }
    G.T=1800;tableTick(step);assert(tableToday(),'the first letter can arrive')
  }
  for(const view of ['quarter','first','third']){
    begin('d40',view);
    let e=byWindow();
    assert(belowSill(e),'sheltered even while the patrol is approaching');
    for(let i=0;i<40;i++)assert(!noticePlayer(e,2,step));assert.equal(e.aw||0,0);
    const pane=e.watch.look[0];st[pane]=WINB;assert(!belowSill(e),'a breach leaves the player exposed');st[pane]=WIN;
    advance(e,1);
    let q=sweepRay(e.watch);assert(q&&q.a>.9);const left=q.slope;
    reload();e=EN.find(n=>n.watch);assert(e?.watch.scan);
    assert(Math.abs(sweepRay(e.watch).slope-left)<.0001,'same light after loading');
    advance(e,1.15);q=sweepRay(e.watch);
    assert(sweepHit(q,P.x,P.y));assert.equal(sweepHit(q,e.x,e.y),false);
    assert(sweepDread()>.5);OPT.dread=0;assert.equal(sweepDread(),0);OPT.dread=1;
    computeVis();assert(watchTorch.panes(BL[G.home]));
    assert(watchTorch.floor(P.x,P.y)>.1);
    let d=hyp(e.x-P.x,e.y-P.y);
    for(let n=0;n<25;n++)assert(!noticePlayer(e,d,step),'below the sill');
    assert.equal(e.aw,0);P.sneak=false;noticePlayer(e,d,step);assert(e.aw>0);
    const k=q.k;bhp[k]=55;assert(!sweepRay(e.watch));bhp[k]=0;
    give('cloth',1);fortWindowJob(k,'hang');
    assert(P.act);let act=P.act;P.act=null;act.fn();
    assert(!sweepRay(e.watch),'curtains cut out the whole search light');
    advance(e,.15);assert(!e.watch.scan);
    assert(!sweepFeel.scan);
  }
  for(const action of ['hold','gasp','nothing','leave','hard']){
    begin('d40','first',action==='hard'?'hard':'normal');
    const b=BL[G.home],k=watchPortals(b).find(p=>st[p.k]===DOOR&&watchOutside(p.out)&&!solid(p.inside)).k,o=OB.find(o=>o.b===G.home&&o.t==='bed');
    const spot=[-MW,1,-1,MW].map(d=>countryCell(o)+d).find(c=>!solid(c)&&bid[c]===G.home);
    P.x=spot%MW+.5;P.y=(spot/MW|0)+.5;computeVis();
    enterHide(o);assert(P.act);const a=P.act;P.act=null;a.fn();assert(hiding());
    let e=watchOrder(b,{round:1});
    const g=watchPortals(b).find(p=>p.k===k);
    e.x=g.out%MW+.5;e.y=(g.out/MW|0)+.5;
    lck[k]=0;watchSignal(e,'noise',g.out,k);e.watch.gate=g;
    advance(e,.4);assert(sweepEar()&&breathNeeded());assert.equal(st[k],DOOR);
    if(action==='hold'||action==='hard'){
      reload();e=EN.find(n=>n.watch);assert(sweepEar()&&hiding());
      breathHold(true);advance(e,3.35);
      assert(!P.haven.press&&!P.haven.hold,'no invisible breath hold after the button vanishes');
      breathHold(false);
      assert.equal(st[k],DOOR);assert(!e.watch.gate&&!sweepEar());
      assert(G.ev.lastBreath&&e.watch.at===e.watch.points.length-1)
    }else{
      if(action==='leave')leaveHide();
      if(action==='gasp'){P.haven.air=.03;breathHold(true)}
      advance(e,5.3);
      assert(!sweepEar());assert.equal(st[k],DOORO,action+' proceeds to a physical door check')
    }
  }
  console.log('Solo dawn in all modes, lantern geometry, curtains, saves, cover and breathing passed.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+exercise.toString()+')();\n})();'),shell);
