// node survival/torch-reach-smoke.cjs
// Carry light forward without changing stealth, detection range, saved state or aim.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
function checks(){
  OPT.snd=0;OPT.tipDone=1;OPT.dread=1;Math.random=mulberry(438);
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
  const event=(key="KeyL",extra={})=>({code:key,preventDefault(){},...extra});
  for(const view of ["first","third","quarter"]){
    start(view);
    const before=[P.x,P.y,P.hp,P.fa,P.eq.off.c,lightR(),nightReach(lightR()),FIRE_GAP];
    const look=()=>[P.x,P.y,P.hp,P.fa,P.eq.off.c,lightR(),nightReach(lightR()),FIRE_GAP];
    const pad=(P.y|0)*MW+(P.x|0);
    st[pad]=st[pad+1]=st[pad+2]=0;
    assert(!lightKey("l",event("KeyL",{metaKey:true}),true));
    assert(lightKey("l",event(),true));
    lightTick(.03);assert.equal(lightPose(),0);
    clock+=239;lightTick(.19);assert(lightPose()>.25&&lightPose()<.8);
    lightTick(.24);assert.equal(lightPose(),1);assert.equal(lightLead(),1);
    st[pad+1]=WALL;
    assert(lightLead()>.1&&lightLead()<.75);
    st[pad+1]=0;assert.equal(lightLead(),1);
    assert(lightKey("l",event(),false));assert(pLit());
    lightTick(.13);assert(lightPose()>0&&lightPose()<1);
    lightTick(.18);assert.equal(lightPose(),0);assert.deepEqual(look(),before);
    assert(lightKey("l",event(),true));clock+=57;
    assert(lightKey("l",event(),false));assert(!pLit(),"tap must turn the flame off");
    assert(!lightDown("test",true));assert(!lightLock(true));
    // A physical tap can be delivered over two slow animation frames.
    lampToggle();assert(pLit());
    assert(lightDown(12,false,71));clock+=405;lightTick(.32);
    assert(lightUp(12,false,146));assert(!pLit());
    // Conversely an entire hold can arrive between two frames.
    lampToggle();assert(lightDown(12,false,611));assert(lightUp(12,false,991));assert(pLit());
    // The quick-reach keyboard shortcut is always momentary.
    assert(lightDown("wick",true,992));lightUp("wick",false,1008);assert(pLit());
    P.lampOn=true;
    assert(lightKey("₩",event("Backquote"),true));lightTick(.43);assert.equal(lightPose(),1);
    assert(lightKey("₩",event("Backquote"),false));lightTick(.33);assert.equal(lightPose(),0);
    assert(lightLock(true));lightTick(.44);assert.equal(lightPose(),1);
    assert.deepEqual(look(),before);assert(lightLock(false));lightTick(.4);assert(pLit());
    for(const abort of ["hurt","attack","cancel","screen","swap","depleted","panel"]){
      P.hurtT=P.swing=0;PANEL=null;P.lampOn=true;P.eq.off.c=100;
      assert(lightDown(8,false));clock+=220;lightTick(.41);
      assert.equal(lightPose(),1);assert(!lightUp(7,false));
      if(abort==="hurt")P.hurtT=.29;
      if(abort==="attack")P.swing=.03;
      if(abort==="cancel")lightUp(8,true);
      if(abort==="screen")lightDrop();
      if(abort==="swap")P.eq.off={...P.eq.off};
      if(abort==="depleted")P.eq.off.c=0;
      if(abort==="panel")PANEL="map";
      lightTick(.42);
      assert(!lightHand.press&&!lightHand.latched&&!lightPose());
      assert(P.lampOn,abort+" cannot toggle the wick");
    }
    P.hurtT=-.02;PANEL=null;P.lampOn=true;
    assert(lightLock(true));P.eq.off.c=0;lightTick(.14);
    assert(!lightHand.latched&&!lightPose());
  }
  // Dousing frees the off hand immediately; the rendered grip follows.
  // Relighting during the arc must reverse it without picking a fresher spare.
  for(const view of ["first","third","quarter"]){
    start(view);
    const item=P.eq.off,spare=give("torch",1);
    item.c=37;spare.c=92;
    const main=P.eq.main=give("stick",1),ix=P.inv.indexOf(item);
    const count=P.inv.length,ground=GI.length;
    P.hot[2]="torch";
    const cell=countryCell(P);st[cell]=st[cell+1]=st[cell+2]=0;
    assert(lightLock(true));lightTick(.4);
    assert.equal(lightLead(),1);
    lampToggle();
    assert(!P.eq.off&&!pLit()&&!torchBurns()&&!lightHand.latched&&!lightHand.press);
    assert.equal(readyLight(),item);assert.equal(heldOff(),"torch");
    assert.equal(P.torchMove.lead,1);assert.equal(lightLead(),0);
    lightTick(.18);
    const dip=P.torchMove.dip;assert(dip>0&&dip<1);
    assert(P.torchMove.lead<1&&P.torchMove.lead>0);
    lampToggle();assert.equal(P.torchMove.dip,dip);
    assert(pLit()&&torchBurns());assert.equal(P.eq.off,item);assert.equal(P.eq.main,main);
    lightTick(.064);assert(P.torchMove.dip<dip);lightTick(.4);
    assert(!P.torchMove&&heldOff()==="torch");
    lampToggle();lightTick(.51);
    assert(!heldOff()&&!P.torchMove);assert.equal(readyLight(),item);
    assert.equal(P.inv[ix],item);assert.equal(P.inv.length,count);assert.equal(GI.length,ground);
    assert.equal(item.c,37);assert.equal(spare.c,92);
    G.T=12*60;
    assert.equal(beltStack("torch").it,item);
    useHot(2);assert(pLit()&&P.eq.off===item&&P.eq.main===main);
    useHot(2);assert(!pLit()&&!P.eq.off);assert.equal(readyLight(),item);
    equipIt(give("bow",1));assert(!P.torchMove&&!heldOff()&&!P.eq.off&&!pLit());
    lampToggle();assert(!P.eq.main&&pLit()&&P.eq.off===item);
    lampToggle();equipIt(give("shield",1));
    assert(!P.torchMove&&heldOff()==="shield"&&!readyLight());
    switchGrip("off",item,true);lightTick(.5);lampToggle();lightTick(.14);
    saveGame();const saved=hasSave();
    assert.equal(saved.p.tuckedLight,ix);assert(!saved.p.lampOn&&!saved.p.torchMove&&saved.p.eq.off==null);
    loadGame(saved);
    assert(!heldOff()&&!P.torchMove&&!pLit());assert.equal(readyLight(),P.inv[ix]);
    assert.equal(readyLight().c,37);
    // Saving a final sliver of fuel used to round it to zero, which
    // would remove the only relight shortcut on the next load.
    readyLight().c=.04;
    saveGame();loadGame(hasSave());
    assert.equal(readyLight()?.c,.04);
    const old=stillView;stillView={matches:true};
    lampToggle();assert(pLit()&&!P.torchMove&&P.eq.off===P.inv[ix]);
    lampToggle();assert(!heldOff()&&!pLit()&&!P.torchMove);
    stillView=old;
    rmInst(P.inv[ix]);assert(!packedFlame()&&!readyLight());
  }
  // On the first-night path in seed 7 two trees are within arm's reach.
  // A duplicate button covered the turn area. Both cells must stay usable.
  for(const view of ["first","third","quarter"]){
    start(view,7);
    P.x=149;P.y=116.33;P.fa=0;computeVis();findCtx();
    const trees=nearActions.filter(o=>o.lb==="둥지 · 가지 살피기");
    assert.equal(trees.length,2);
    assert.notEqual(trees[0].cell,trees[1].cell);
    assert(trees.every(o=>typeof o.fn==="function"));
    assert.notEqual(CTX[0]?.lb,CTX[1]?.lb);
    if(view!=="quarter"){
      assert.equal(CTX[0].cell,trees[0].cell);
      assert(!CTX[1],"do not advertise a stone outside the field of view");
      findCtx(trees[1].cell);
      assert.equal(CTX[0].cell,trees[1].cell);
    }else{
      assert(CTX.some(o=>o?.lb==="바위 틈 살펴보기"));
      assert(CTX.some(o=>o?.lb==="둥지 · 가지 살피기"))
    }
  }
  // Reproduce one coalesced move, a stationary thumb and its release.
  // Test both look schemes, both swipe directions and a rotated viewport.
  const button={setPointerCapture(){},isConnected:true};
  for(const view of ["first","third"]){
    start(view);
    cv={getBoundingClientRect:()=>({left:0,top:0})};
    JS.on=true;JS.id=2;CW=844;CH=390;window.innerWidth=390;
    for(const rot of [false,true])for(const drag of [false,true])for(const sign of [-1,1]){
      ROT=rot;OPT.lookDrag=OPT.shoulderDrag=+drag;P.fa=0;fpPitch=0;
      const touch=(type,dx=0)=>({type,target:button,pointerId:17,pointerType:"touch",preventDefault(){},
        clientX:rot?153:753+dx,clientY:rot?753+dx:237});
      let e=touch('pointerdown');
      hudSlideStart(e,'beam');hudTapStart(e,button,'beam');
      e=touch('pointermove',sign*8);hudTapEvent(e);hudSlideMove(e);
      assert(!fpDrag&&!lightHand.latched);
      e=touch('pointermove',sign*48);hudTapEvent(e);hudSlideMove(e);
      assert(fpDrag?.moved&&fpDrag.wick&&lightHand.latched);
      for(let f=0;f<12;f++)fpDrainLook(fpDrag,1/60,false);
      assert(P.fa*sign>.035&&P.fa*sign<.52);
      assert(Math.abs(fpPitch)<.001);
      e=touch('pointerup',sign*48);hudTapEvent(e);endStickPointer(e);
      assert(lightHand.latched&&!fpDrag&&JS.on&&!hudTaps.size&&!hudSlides.size);
      lightLock(false);
      e=touch('pointerdown');hudSlideStart(e,'beam');hudTapStart(e,button,'beam');
      e=touch('pointermove',sign*40);hudTapEvent(e);hudSlideMove(e);
      e=touch('pointercancel');hudTapEvent(e);endStickPointer(e);
      assert(!fpDrag&&!lightHand.latched&&pLit()&&JS.on)
    }
    JS.on=false;ROT=false;cv=null
  }
  console.log("Torch hold, tap, quick reach, mobile latch, interruption, wall and visibility invariants passed in three views.");
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map(),shell={clock:500,window:{},console,document:{getElementById(){return null}},performance:{now:()=>shell.clock},assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=',()=> '\n('+checks.toString()+')();\nwindow.__sv='),shell);
