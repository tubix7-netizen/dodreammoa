// node survival/rush-smoke.cjs
// A fixed direction, a readable windup, and time to get out of reach.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
function checks(){
  OPT.snd=0;OPT.tipDone=1;OPT.dread=1;Math.random=mulberry(27);
  showIntro=toast=say=hud=()=>{};
  closePanel=()=>{PANEL=null};
  function start(view='first',risk='normal',seed=7){
    setup={job:'scout',trait:'plain',risk,death:'legacy',view,playMode:view==='quarter'?'adventure':'survival'};
    newGame('d40',seed,'flight');PANEL=null;STATE='play';G.wx=null;
    return EN.find(e=>e.t==='runner')
  }
  const opening=start(),pos=[P.x,P.y],population=EN.length;
  assert(!opening&&firstSolitude()&&G.ev.camp.crew.length===0);
  assert(EN.every(e=>hyp(P.x-e.x,P.y-e.y)>=15));
  for(const risk of ['normal','hard']){
    assert(!start('first',risk));const first=EN.map(e=>[e.t,e.x,e.y]);
    assert(!start('third',risk));assert.deepEqual(EN.map(e=>[e.t,e.x,e.y]),first);
    // A later straggler still persists. It is no longer placed on the opening route.
    const third=spawnE('runner',196.5,126.5,'wander');
    assert(hyp(P.x-third.x,P.y-third.y)>=22&&!hitsSolid(third.x,third.y,ET.runner.r));
    saveGame();assert(!window.__svSaveErr);loadGame(hasSave());
    assert(EN.some(e=>e.t==='runner'&&e.x===third.x&&e.y===third.y&&!e.bolt));
    assert.deepEqual(pos,[P.x,P.y]);
  }
  assert(!start('quarter'));assert.equal(EN.length,population);
  assert(!start('first','story'));assert.deepEqual(pos,[P.x,P.y]);
  const cave=start('first','normal',5555);
  assert(inCave()&&!cave&&EN.length<=3&&EN.every(e=>hyp(P.x-e.x,P.y-e.y)>=15));
  P.lampOn=false;eyeScar=null;strikeGlass(19,0);assert(caveDark()&&!eyeScar);

  // Replay the same stretch of road on the second night. Keep normal
  // sight and hearing, and compare a lantern, a flame and a quiet approach.
  function road(quiet,view,ward=false){
    start(view);G.T+=DAYMIN;
    const r=spawnE('runner',196.5,126.5,'wander');
    r.fa=-Math.PI/4;r.wx=r.wy=0;r.wt=28;
    if(!ward)P.eq.off=give('lamp',1);
    P.x=r.x+4.56;P.y=r.y-4.56;
    P.fa=Math.atan2(r.y-P.y,r.x-P.x);P.mv=0;P.sneak=quiet;P.lampOn=!quiet;
    computeVis();
    const steps=[];
    for(let i=0;i<240;i++){
      G.T+=GMS/60;updEnemies(1/60);
      if(r.bolt)steps.push(!!r.bolt.speed);
      if(P.hp<100)break;
    }
    if(ward)assert(P.hp===100&&r.fireWait>0&&!r.bolt);
    else if(quiet)assert(!steps.length&&P.hp===100&&!r.seen);
    else{
      assert(steps.includes(false)&&steps.includes(true)&&P.hp<100&&P.hp>80);
      assert.equal(!!eyeScar,view==='first')
    }
  }
  road(false,'first');road(false,'third');road(true,'first');road(false,'first',true);road(false,'third',true);
  console.log('Quiet spawn, second-night rush, torch stand-off, cave, save/load and light passed.');

  LAND=1;start();
  const sx=48.5,sy=48.5,dt=.025;
  for(let j=42;j<55;j++)for(let i=42;i<60;i++){
    const k=I(i,j);st[k]=bhp[k]=0;fl[k]=DIRT;bid[k]=oid[k]=-1
  }
  function field(){
    P.x=sx+4.5;P.y=sy;P.fa=Math.PI;P.hp=100;P.sta=100;P.sneak=false;P.guardT=P.hurtT=P.shoveCd=0;
    P.eq.off=P.inv.find(o=>o.id==='lamp')||give('lamp',1);P.lampOn=true;P.mv=0;
    EN=[];FX=[];NZ=[];eyeScar=null;G.T=21*60;computeVis();
    const r=spawnE('runner',sx,sy,'chase');
    r.cd=r.fa=0;r.aw=r.seen=r.al=1;r.tx=P.x;r.ty=P.y;return r
  }
  function advance(r,secs=dt){
    G.T+=GMS*secs;
    updE(r,secs,hyp(r.x-P.x,r.y-P.y));
    const g=gaitFor(r);walkCycle(r,g,r.t,r.x-r._x,r.y-r._y,secs,true);
    for(const sign of [1,-1]){
      const a=legTarget(g,sign);assert(Number.isFinite(a.x+a.y+a.z+a.toe));
      assert(a.z>=.0849&&a.z<.48)
    }
  }
  let timing=[];
  for(const hz of [15,20,30,60,120]){
    const r=field(),g=gaitFor(r),t=1/hz;
    let fast=0,low=0,clock=0,warning=0;
    for(let i=0;i<hz*2&&P.hp===100;i++){
      advance(r,t);clock+=t;
      if(r.bolt){
        assert.equal(P.hp,100);
        if(!r.bolt.speed){assert.equal(r.x,sx);low=Math.max(low,g.gather)}
        else fast=Math.max(fast,(r.x-r._x)/t)
      }
      if(r.wind>0){assert(!r.bolt);warning+=t}
    }
    assert(low>.94&&fast>6.3&&fast<6.5);
    assert(P.hp<100&&P.hp>80&&r.surgeCd>2&&warning>=.4);
    assert(eyeScar&&eyeScar.owner===P&&eyeScar.high&&eyeScar.dir===1);
    assert(clock>1.32&&clock<1.5);timing.push(clock)
  }
  assert(Math.max(...timing)-Math.min(...timing)<.11);
  console.log('First damage at 15/20/30/60/120 Hz',timing.map(t=>t.toFixed(3)));
  function launched(){
    const e=field();
    for(let j=0;j<20;j++)advance(e);
    assert(e.bolt?.speed&&e.x>sx);return e
  }
  for(const side of [-1,1]){
    const r=launched();let n=0;
    while(r.bolt&&n++<45){P.y+=side*dt*3.6;advance(r)}
    assert.equal(r.y,sy);assert(r.x>P.x);assert(r.coast>0&&r.cd>.5);
    const end=r.x;
    for(let j=0;j<14;j++)advance(r);
    assert.equal(r.x,end);assert(P.hp===100&&!eyeScar&&!r.contact)
  }
  const door=I(51,48);
  for(const type of [DOOR,WIN,WALL]){
    const r=launched();st[door]=type;
    for(let j=0;j<36;j++)advance(r);
    assert(r.x<=51-ET.runner.r&&!r.bolt&&!r.wind);assert.equal(P.hp,100);
    assert.equal(!!r.seen,type===WIN); // light crosses glass, claws cannot
    st[door]=0
  }
  let r=field();advance(r);assert(r.bolt);st[door]=WALL;advance(r);
  assert(!r.bolt&&r.x===sx&&P.hp===100);st[door]=0;
  r=launched();hordeGo(r,r.tx,r.ty,4,0);assert(!r.bolt);
  r=launched();r.stun=.6;advance(r);assert(!r.bolt);
  r=launched();hitE(r,3,.2,false,'club');assert(!r.bolt);
  r=launched();for(let i=0;i<24&&P.x-r.x>1.15;i++)advance(r);
  assert(r.bolt);shove();advance(r);assert(!r.bolt&&(r.fall>0||r.stun>0)&&!r.contact);
  r=launched();const other=spawnE('runner',sx,sy+.6,'chase');other.fa=other.cd=0;other.seen=1;
  advance(other);assert(!other.bolt);
  r=field();G.T=720;advance(r);assert(!r.bolt);
  r=field();lesson=true;advance(r);assert(!r.bolt);lesson=false;
  r=field();profile().risk='story';advance(r);assert(!r.bolt);profile().risk='normal';
  r=field();profile().view='quarter';profile().playMode='adventure';advance(r);assert(!r.bolt);
  profile().view='first';profile().playMode='survival';
  r=field();OPT.dread=0;advance(r);assert(r.bolt);strikeGlass(10,P.fa);assert(!eyeScar);OPT.dread=1;
  r=field();P.eq.off=give('shield',1);FOCUS.right=true;hurtP(r);FOCUS.right=false;
  assert(P.hp===100&&!eyeScar&&P.sta<100);
  P.fa=0;
  for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI]){
    strikeGlass(16,a);
    assert.equal(eyeScar.high,Math.abs(Math.sin(a))<.41);
    assert.equal(eyeScar.dir,a===0||a===Math.PI/2?1:-1);
    assert(eyeScar.rays.length>12&&eyeScar.duration<2.7)
  }
  assert(HELP.includes('질주하는 악귀'));
  const duration=eyeScar.duration;
  for(let j=0;j<Math.ceil(duration/dt);j++)updPlayer(dt,dt*GMS);
  assert(!eyeScar);profile().view='third';strikeGlass(20,P.fa);assert(!eyeScar);
  console.log('Committed rush, sidestep, cover, interrupts, cooldown, shield and first-person impacts passed.');
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map(),shell={window:{},console,document:{getElementById(){return null}},performance,assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=',()=> '\n('+checks.toString()+')();\nwindow.__sv='),shell);
