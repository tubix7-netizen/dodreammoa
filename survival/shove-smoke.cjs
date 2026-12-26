// node survival/shove-smoke.cjs
// The attack is stopped on input. The body moves only under the hands.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
function checks(){
  setup={job:'scout',trait:'plain',risk:'normal',death:'legacy',view:'first',playMode:'survival'};
  LAND=1;OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(17);
  showIntro=toast=say=hud=()=>{};closePanel=()=>{PANEL=null};
  newGame('d40',7,'flight');PANEL=null;STATE='play';G.wx=null;
  const sounds=[],effects=[];
  let clock=0;
  foleyPlay=(id,x,y,vol,pitch,group)=>sounds.push({id,clock,x,y,group});
  sfx=id=>effects.push(id);
  const cues=()=>sounds.map(s=>s.id);
  function field(view='first',type='runner',range=.93){
    profile().view=view;profile().playMode=view==='quarter'?'adventure':'survival';
    EN=[];FX=[];NZ=[];fpBeat=null;eyeScar=null;
    for(let y=46;y<55;y++)for(let x=46;x<57;x++){
      let k=I(x,y);st[k]=bhp[k]=0;fl[k]=DIRT;bid[k]=oid[k]=-1
    }
    P.x=50.5;P.y=50.5;P.fa=0;P.hp=P.sta=100;P.eq.main=P.eq.off=null;
    P.sneak=P.sleep=false;P.shoveT=P.shoveCd=P.grabT=P.atkT=P.guardT=P.hurtT=0;
    G.T=21*60;clock=0;computeVis();
    const e=spawnE(type,P.x+range,P.y,'chase');
    e.fa=Math.PI;e.aw=e.seen=e.al=1;e.cd=0;e.wind=e.windMax=.12;
    e.contact={a:e.fa,x:e.x,y:e.y,r:1.45,half:.68};
    effects.length=sounds.length=0;
    return e
  }
  function tick(e,dt){
    clock+=dt;G.T+=dt*GMS;
    updPlayer(dt,dt*GMS);
    updE(e,dt,hyp(e.x-P.x,e.y-P.y));
    walkCycle(e,gaitFor(e),e.t,e.x-e._x,e.y-e._y,dt,true)
  }
  for(const view of ['first','third','quarter'])for(const hz of [15,20,30,60,120]){
    const e=field(view),x=e.x,dt=1/hz;
    shove();const stamina=P.sta;
    assert(e.fall>0&&!e.contact&&!e.wind&&P.hp===100);
    assert.deepEqual(cues(),['heave']);
    assert(shovePose()<.02);
    let last=x,peak=0;
    for(let i=0;i<hz;i++){
      tick(e,dt);
      assert(e.x>=last&&e.x-last<.16);last=e.x;
      if(clock<.18)assert.equal(e.x,x,'no displacement before contact');
      if(clock>.19&&clock<.37)assert(shovePose()>.46&&shovePose()<.86);
      if(clock<.285)assert.equal(gaitFor(e).down,0);
      if(clock>.44&&clock<.57)assert(gaitFor(e).down>0&&gaitFor(e).down<.7);
      if(clock>.77)assert(gaitFor(e).down>.99);
      if(i<3){shove();assert.equal(P.sta,stamina)}
      peak=Math.max(peak,shovePose())
    }
    assert(Math.abs(e.x-x-.53)<1e-7&&peak>.99&&!shovePose()&&P.hp===100);
    assert.deepEqual(cues(),['heave','grunt','collapse']);
    assert(sounds[1].clock>=.18&&sounds[1].clock<=.18+dt+.0001);
    assert(sounds[2].clock>=.59&&sounds[2].clock<=.59+dt+.0001);
    assert(!effects.some(n=>['shove','block','poof','hit','lvl'].includes(n)));
    assert(!fpThump()&&!strikeNow(e))
  }
  console.log('Interrupt, pressure, contact, grunt and fall agree in all three views at 15–120 Hz.');
  let e=field();st[I(52,50)]=WALL;
  shove();for(let i=0;i<35;i++)tick(e,.025);
  assert(e.x<=52-ET.runner.r&&e.x>51.43&&!hitsSolid(e.x,e.y,ET.runner.r));
  e=field('first','shade',1.58);st[I(51,50)]=DOOR;
  shove();updFX(1.1);assert.deepEqual(cues(),['cloth']);assert(!e.fall);
  e=field('first','brute');e.grab=P.grabT=1;shove();
  assert(!P.grabT&&!e.grab&&!e.fall&&e.stun>0);
  for(let i=0;i<20;i++)tick(e,.05);
  assert.deepEqual(cues(),['heave','grunt']);
  e=field('third','legion');P.eq.off=give('shield');FOCUS.toggle=true;
  hurtP(e);FOCUS.toggle=false;
  assert(P.hp===100&&!effects.includes('block')&&cues().includes('heave'));
  e=field('first','legion');e.hp=3;hitE(e,20,.2,false,'club');
  assert(e.faint>0&&e.fall>0&&!effects.some(id=>['crit','hit','poof','block','lvl'].includes(id)));
  updFX(.5);assert.deepEqual(cues(),['thud','grunt','collapse']);
  e=field('first','shade');hitE(e,2,.2,true,'finish');fpStrikeBeat(e,'club',1,false);
  assert.deepEqual(cues(),['thud','grunt']);assert(!effects.includes('crit'));
  e=field('third','shade');e.fall=.69;e.wind=0;e.contact=null;
  for(let i=0;i<12;i++)tick(e,.05);
  assert.deepEqual(cues(),['rasp']);assert(e.fall>0);
  console.log('Walls, miss, grab release, heavy foe, shield, knockout and breath before rising passed.')
  // The UI, sprite and sound must agree even if the victim comes into view late.
  let html='';
  $s=()=>({dataset:{}});setHtml=(id,h)=>{if(id==='svstl')html=h};
  OPT.low=1;
  for(const view of ['first','third','quarter']){
    e=field(view,'legion');shove();
    for(let i=0;i<22;i++){
      TM+=.05;tick(e,.05);pursuitHud();
      if(clock<.59)assert(html.includes('추격 중')&&!html.includes('달아나세요'),html);
      else assert(html.includes('쓰러졌어요')&&html.includes('달아나세요'),html);
      if(view==='quarter'&&i>=4){
        const row=fallRow(e);
        if(i===4)assert.equal(row,0);
        if(i===9)assert(row>1&&row<8);
        if(i>=14)assert.equal(row,9);
      }
    }
    assert.deepEqual(cues(),['heave','grunt','collapse']);
    const other=spawnE('shade',P.x+3,P.y,'chase');other.seen=1;
    pursuitHud();assert(html.includes('추격 중')&&!html.includes('달아나세요'),html)
  }
  console.log('Landing cue, late sprite, single thud and a second active pursuer passed.')
  // Picking up a weapon while fending off a pursuer must not ring over the fall.
  const later=[];setTimeout=fn=>later.push(fn);
  const flush=()=>{while(later.length)later.shift()()};
  e=field();G.ev.joy={};P.inv=[];P.fear=50;P.hun=P.thi=100;
  give('axe',1);shove();joyTick();flush();
  assert(G.ev.joy.axe&&P.fear===42&&bondEye.say===JOYS.axe);
  assert(!effects.some(id=>['holy','lvl'].includes(id))&&!FX.some(f=>f.k==='ring'));
  EN=[];FX=[];P.shoveT=P.swing=P.hurtT=P.grabT=0;PANEL='bag';
  give('honey',1);joyTick();assert(effects.includes('lvl')&&FX.some(f=>f.k==='ring'));
  EN=[e];flush();assert(!effects.includes('holy'),'a new pursuit cancels a pending reward sound');
  EN=[];give('saw',1);joyTick();flush();assert(effects.includes('holy'));
  console.log('First pickup stays quiet in combat, keeps the reward and plays normally in safety.')
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const shell={window:{},console,document:{getElementById(){return null}},performance,assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:()=>null,setItem(){},removeItem(){}}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=',()=> '\n('+checks.toString()+')();\nwindow.__sv='),shell);
