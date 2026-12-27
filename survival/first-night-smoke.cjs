// node survival/first-night-smoke.cjs
// Regression checks for training, input, hand occupancy, swing timing and light position.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
function checks(){
  OPT.snd=0;OPT.tipDone=1;OPT.dread=1;Math.random=mulberry(438);
  // A cover saved by an older release must never change the title or its lighting.
  for(const low of [0,1]){
    OPT.low=low;
    const art=titleArt();
    assert.match(art,/class="sv-sanctuary/);
    assert.equal(art.includes("sv-shaft"),!low);
    for(const cover of [undefined,0,1,2,3]){
      OPT.cover=cover;OPT.gateArt=true;
      assert.equal(titleArt(),art);
    }
    delete OPT.cover;delete OPT.gateArt;
  }
  OPT.low=0;
  hud=showIntro=toast=say=openMap=()=>{};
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
  function step(sec){for(let i=0;i<Math.ceil(60*sec);i++){clock+=1000/60;update(1/60)}}
  let firstRate;
  for(const view of ["first","third","quarter"]){
    start(view);
    const f=P.eq.off;f.c=53;
    const torch=P.inv.indexOf(f);
    for(const id of ["bow","mattock","fork","flail","oar","shovel"]){
      const gear=give(id,1);P.hot[3]=id;
      assert(lightLock(true));lightTick(.45);
      useHot(3);
      assert.equal(P.eq.main,gear,id);assert(!lightR()&&!lightHand.latched&&!P.lampOn&&!P.eq.off);
      assert.equal(P.inv.indexOf(f),torch);assert.equal(readyLight(),f);
      lampToggle();assert(!P.eq.main);assert.equal(P.eq.off,f);assert(pLit());assert.equal(f.c,53)
    }
    const bow=P.inv.find(i=>i.id==="bow"),sling=give("sling",1);
    give("arrow",3);give("stone",5);
    equipIt(sling);assert(pLit()&&P.eq.main===sling);
    assert(shotDown("touch")&&SHOT);equipIt(bow);
    assert(!SHOT&&!shotUp("touch"));assert.equal(cnt("stone"),5);
    assert(!P.eq.off&&readyLight()===f);
    switchGrip("main",sling);lampToggle();assert.equal(P.eq.main,sling);assert.equal(P.eq.off,f);
    const shield=give("shield",1);equipIt(shield);equipIt(bow);assert(!P.eq.off);
    equipIt(shield);assert(!P.eq.main&&!P.lampOn&&P.eq.off===shield);
    equipIt(f);equipIt(bow);saveGame();
    assert(!window.__svSaveErr);let file=hasSave();assert.equal(file.p.tuckedLight,torch);
    loadGame(file);assert.equal(P.eq.main.id,"bow");assert(!P.eq.off);assert.equal(readyLight().c,53);
    // An older build could save both. A lit torch wins in the dark.
    file=hasSave();file.p.eq.off=torch;file.p.lampOn=true;loadGame(file);
    assert(pLit()&&!P.eq.main&&P.inv.some(it=>it.id==="bow"));
    P.x=42.5;P.y=42.5;P.fa=0;P.sneak=false;fpPitch=0;
    for(let y=36;y<49;y++)for(let x=36;x<49;x++)st[I(x,y)]=0;
    const rest=torchPool();assert.equal(rest.x,P.x);assert.equal(rest.y,P.y);
    assert(lightLock(true));lightTick(.44);
    for(let i=0;i<16;i++){
      P.fa=i*Math.PI/8;
      let a=torchPool(),fwd=Math.cos(P.fa)*a.dx+Math.sin(P.fa)*a.dy;
      assert(Math.abs(fwd-.926)<.001);assert(Math.abs(hyp(a.dx,a.dy)-.953)<.003)
    }
    P.fa=0;computeVis();
    assert(visionLight[I(43,42)]>visionLight[I(41,42)]);
    st[I(43,42)]=WALL;assert(torchPool().x<43);
    st[I(43,42)]=0;lightDrop();
    if(view==="quarter")continue;
    // A lit torch only draws a flinch when extended toward a real foe.
    const enemy=spawnE("shade",46.16,42.5,"chase");
    enemy.fireWait=2.24;enemy.fireSide=1;enemy.fa=Math.PI;enemy.s="chase";
    const gait=gaitFor(enemy);
    function approach(n){for(let i=0;i<n;i++)walkCycle(enemy,gait,"shade",0,0,.04,true)}
    approach(15);
    assert(gait.testFlame>.88&&gait.shy===0&&threatLevel().watch>.83);
    P.fa=Math.PI;assert(lightLock(true));lightTick(.48);
    approach(4);assert.equal(gait.shy,0);
    P.fa=0;approach(11);
    assert(gait.shy>.8&&gait.testFlame<.1&&gait.flinched);
    assert.equal(P.hp,100);assert.equal(enemy.x,46.16);
    const other=spawnE("legion",43,42.5,"chase");other.s="chase";
    assert.equal(threatLevel().watch,0);
    enemy.dead=other.dead=true;assert.equal(threatLevel().watch,0);
    EN=[];lightDrop();
    CW=852;CH=393;OPT.lookDrag=OPT.shoulderDrag=0;
    const pan=(fps,sx,sy,lit=false)=>{
      P.fa=fpPitch=0;
      const d={moved:false,x:0,y:0,px:0,py:0,wick:lit};
      fpSampleLook(d,[sx,sy]);
      for(let i=0;i<fps*.4;i++)fpDrainLook(d,1/fps,false);
      const angle=P.fa;fpDrainLook(d,1/fps,true);assert.equal(angle,P.fa);
      return angle
    };
    if(view==="first"){firstRate=pan(60,18,1);continue}
    assert(pan(60,18,1)>firstRate*1.6);assert.equal(fpPitch,0);
    assert.equal(pan(60,2,1),0);
    const fast=pan(120,38,1);
    assert(fast>1.47&&fast<2.7);
    for(const hz of [20,30,60])assert(Math.abs(pan(hz,38,1)-fast)<.045);
    assert(pan(60,38,0,true)<fast*.7);
    FOCUS.toggle=true;assert(pan(60,38,0)<fast*.61);fightReset();
    const d={moved:false,x:0,y:0,px:0,py:0};P.fa=0;fpSampleLook(d,[21,1]);
    fpDrainLook(d,.016,true);assert(P.fa>.04);
    const old=P.fa;fpDrainLook(d,.016,true);assert.equal(old,P.fa);
    tiltLook(-100);assert.equal(fpPitch,-.61);tiltLook(100);assert.equal(fpPitch,.25)
  }
  {
    start('third');P.fa=Math.PI-.002;P.sneak=false;
    const cache={},dt=1/60,turn=(aim=0,still=false)=>carryFlow(cache,dt,still,aim);
    turn();P.fa=-Math.PI+.002;assert(Math.abs(turn().turn)<.01,"wrap at pi");
    for(let i=0;i<40;i++)turn(1);
    for(let i=0;i<10;i++)turn();
    const m=cache.carry;
    assert(m.grip>m.focus+.17&&m.grip<.69,"the hand holds its guard as the lens opens");
    P.sneak=true;turn();assert(m.duck>0&&m.duck<.16,"the camera eases down");
    P.sneak=false;P.kvx=P.mv=1.94;P.kvy=0;P.fa=0;
    const g=gaitFor(P);Object.assign(g,{phase:0,angle:0,travel:0,stepLength:.91,walk:1,run:0});
    const sole=()=>{turn();return shoulderFeet(cache,g,dt)[1]};
    const y0=sole().y+P.x;
    for(let i=1;i<18;i++){
      P.x+=P.mv*dt;g.phase+=P.mv*dt/g.stepLength;
      const f=sole();assert(f.pin);assert(Math.abs(f.y+P.x-y0)<1e-6);assert.equal(f.z,.085)
    }
    g.phase=1.18;
    const free=sole();assert(!free.pin&&free.z>.119,"swing clears the ground");
    P.kvx=P.mv=0;g.run=g.walk=0;turn();assert(m.brake>.25);
    P.sneak=true;const still=turn(1,true);assert(still.duck===1&&still.grip===1);
    assert.equal(Math.abs(still.turn)+Math.abs(still.brake)+Math.abs(still.bank)+Math.abs(still.heel),0);
    P.x+=7;assert.equal(turn().brake,0,"a warp clears momentum")
  }
  {
    start();equipIt(give("bow",1));give("arrow",2);
    const cache={},m=()=>carryFlow(cache,1/60,false,1).archery;
    assert(m().arrow);assert.equal(m().pull,0,"raising the bow is distinct from drawing it");
    const target={kind:"clay",x:P.x+2.5,y:P.y};
    for(const last of [false,true]){
      assert(shotDown("mouse",target));SHOT.p=.55;SHOT.spin=.6;const mid=m();assert(mid.pull>.5&&mid.pull<.65);
      SHOT.p=1;assert.equal(m().pull,1);
      SHOT=null;shotLoose(target,true,false,1);
      const pose=t=>{P.swA=P.swDur*t;P.swing=P.swDur*(1-t);return m()};
      let a=pose(0);assert(!a.arrow&&a.string===1&&a.pull===1&&a.drop===0);
      a=pose(.15);assert(!a.arrow&&a.string===0&&a.back>.7&&a.drop===0);
      assert(pose(.5).drop>.93);
      a=pose(.9);assert.equal(a.arrow,!last);assert(last?a.drop===1:a.drop<.2);
      a=pose(1);assert.equal(a.arrow,!last);assert.equal(a.string,last?0:1);assert.equal(a.pull,0);
      P.atkT=0
    }
  }
  for(const view of ["first","third"]){
    start(view);equipIt(give("stick",1));P.sneak=false;
    // The hand starts the backhand where a clean hit left it. A miss,
    // a long pause or putting the stick down must never keep that pose.
    for(const combo of [1,2]){
      P.chainT=.46;P.chainId="stick";P.combo=combo;P.swing=P.atkT=0;
      P.downBlow=false;P.shoveT=0;P.strike=null;
      let hold=playerSweep("stick",0);assert(hold.w>.8);
      assert(combo===1?hold.x<0:hold.x>0);
      attack();assert.equal(P.combo,combo+1);
      const start=playerSweep("stick",0);
      for(const k of ["x","y","z","yaw","elevation","w","twist"])assert(Math.abs(start[k]-hold[k])<1e-6,k);
      let p=P.contactFrame;P.swA=P.swDur*p;P.swing=P.swDur-P.swA;
      const hit=playerSweep("stick",p);
      assert(Math.abs(hit.x+.46*Math.cos(hit.elevation)*Math.sin(hit.yaw))<.14);
      P.swing=P.atkT=P.chainT=0;P.strike=null;
      assert.equal(playerSweep("stick",0),null)
    }
    P.combo=1;P.chainT=.04;assert.equal(playerSweep("stick",0),null);
    P.chainT=.44;P.eq.main=null;assert.equal(playerSweep("stick",0),null)
  }
  {
    start("first");
    // At an open door only the near sleeve should move. The probes use
    // player coordinates, so switching shoulders cannot invert the grip.
    P.x=50.25;P.y=50.5;P.fa=Math.PI/2;P.sneak=false;
    for(let y=48;y<=53;y++)for(let x=48;x<=53;x++)st[I(x,y)]=0;
    equipIt(give("stick",1));
    st[I(49,51)]=st[I(51,51)]=WALL;st[I(50,51)]=DOORO;
    const sample=()=>carryFlow({},1/60,false,0);
    let m=sample();assert(m.foldR>.7&&m.foldL===0);
    P.x=50.75;m=sample();assert(m.foldL>.7&&m.foldR===0);
    P.x=50.5;m=sample();assert(m.foldL===0&&m.foldR===0);
    P.x=50.25;equipIt(give("bow",1));m=sample();assert(m.foldL===0&&m.foldR===0);
    start("third")
  }
  OPT.low=OPT.crisp=0;DPRC=.79;
  for(let i=0;i<4;i++){fpBudget.level=i;assert(survivalDensity()>=1)}
  OPT.crisp=1;assert.equal(survivalDensity(),2);
  for(const id of Object.keys(IT).filter(k=>IT[k].c==="w"&&!IT[k].rngd)){
    for(const combo of [1,2,3])for(const block of [false,true]){
      let sign=combo===2?-1:1,tip=p=>{
        const q=sweepPath(id,p,.38,combo,false,block);
        return q.x+.46*Math.cos(q.elevation)*Math.sin(q.yaw)
      };
      assert(tip(.17)*sign>.24,id+" wind");
      assert(Math.abs(tip(.38))<.14,id+" centre");
      assert(tip(.62)*sign<-.15,id+" finish");
      for(const t of [0,1])assert.equal(sweepPath(id,t,.38,combo,false,block).w,0)
    }
  }
  {
    start();const b=BL[G.home],r={sun:new Int32Array(NT)};
    fpX=b.x0+1.5;fpY=b.y0+1.5;
    fpAir={inside:true,cave:false,sunX:1,sunY:.2,day:.9};
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){
      if(x===b.x0||x===b.x1||y===b.y0||y===b.y1){st[I(x,y)]=WALL;bhp[I(x,y)]=0}
    }
    const east=I(b.x1,b.y0+1),west=I(b.x0,b.y0+1);
    st[west]=DOORO;st[east]=WINB;fpDaylight(r);
    assert(fpAir.skyPorts[3]===1&&fpAir.skyPorts[7]>.8);
    assert.equal(r.sun[west],0);assert.equal(r.sun[east],2);
    st[west]=DOOR;bhp[east]=55;fpDaylight(r);
    assert(!fpAir.skyPorts.some(Boolean));assert(!r.sun[east]);
    fpAir.cave=true;fpDaylight(r);assert(!fpAir.skyPorts&&!r.aperture)
  }
  // Tips wait for a quiet gap and check what actually happened.
  {
    start();P.bub=null;CTX=[null,null];P.sneak=false;
    assert(!roadHint(8,true,false)); // another message is still visible
    assert.match(roadHint(.1,true,true),/왼쪽/);
    assert(!roadHint(8,true,true));
    assert.match(roadHint(5,true,true),/비추기/);
    assert(!roadHint(50,true,true)); // no spurious daylight/door advice in the field
    delete G.ev.roadHelp;P.mv=.64;
    assert(lightLock(true));lightTick(.46);
    assert(!roadHint(11,true,true)); // moved and lit the way unassisted
    lightDrop();P.mv=0;P.eq.main=give("sling",1);give("stone",2);
    P.hurtT=.3;assert(!roadHint(3,false,true));P.hurtT=0;
    assert.match(roadHint(.1,false,true),/조준/);
    equipIt(give("bow",1));assert.match(roadHint(15,true,true),/불 들기/);
    assert(!roadHint(45,true,true))
  }
  const saved=[1,2,3].map(slotRaw);
  for(const view of ["quarter","first","third"]){
    for(const mode of ["night","sling"]){
      STATE="title";startLesson(view,mode);
      const l=lesson;assert.equal(playingView(),view);assert.equal(hourF(),21);
      assert(!EN.length&&pLit()&&l.shore&&fl[countryCell(l.jar)]!==WATER&&!st[countryCell(l.jar)]);
      if(mode==="night"){
        assert.equal(l.stage,1);P.x+=1;step(.12);assert.equal(l.stage,2);
        assert(lightLock(true));step(.53);assert(l.seenFire&&l.stage===3);
        P.x=l.knot.x-1;P.y=l.knot.y;findCtx();assert(CTX[0].wardProp);
        pressNearby(0);step(1.2);assert(l.knot.open&&l.stage===4)
      }
      assert.equal(P.eq.main.id,"sling");assert(pLit());
      P.fa=Math.atan2(l.jar.y-P.y,l.jar.x-P.x);computeVis();
      assert(shotDown("mouse"));step(.98);assert.equal(SHOT.foe,l.jar);assert(SHOT.p===1);
      assert(shotUp("mouse"));step(1.5);
      assert(l.jar.broken&&!EN.length);
      if(mode==="night"){
        assert.equal(l.stage,5);lampToggle();step(.12);assert.equal(l.stage,6);
        P.sneak=true;directionKey({w:[0,-1]},"w",true);step(1.25);directionKey({w:[0,-1]},"w",false)
      }
      assert(l.done,view+" "+mode+" "+l.stage+" "+l.quiet);saveGame();assert.deepEqual([1,2,3].map(slotRaw),saved);
      exitLesson()
    }
  }
  console.log("All views passed shoreline training, untouched slots, torch, two-hand swaps, mobile orbit, foot placement, bow release and melee sweeps.")
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map(),shell={clock:500,window:{},console,document:{getElementById(){return null}},performance:{now:()=>shell.clock},assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=',()=> '\n('+checks.toString()+')();\nwindow.__sv='),shell);
