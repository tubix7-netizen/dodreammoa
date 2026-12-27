// node survival/thumbs-smoke.cjs
// No browser dependencies. Exercise the field's touch/pointer reconciliation,
// not a second implementation of the stick movement or camera.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const shell={assert,console,window:{},document:{getElementById(){return null}},setTimeout(){},clearTimeout(){},
  PointerEvent:class{constructor(type,opts){Object.assign(this,opts,{type})}preventDefault(){}stopImmediatePropagation(){this.blocked=true}},
  performance:{now:()=>420},localStorage:{getItem:()=>null,setItem(){},removeItem(){}}};
function checks(){
  showIntro=hud=say=toast=()=>{};
  OPT.snd=0;Math.random=mulberry(766);
  setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:"first",playMode:"survival",startAt:"flight"};
  newGame("d40",7);PANEL=null;STATE="play";EN=[];
  const w=G.ev.ward.knots[0],f=G.ev.flight;
  assert.equal(countryCell(flightGoal()),countryCell(w));
  assert.equal(countryCell(selectGoal(true)),countryCell(f.home));
  assert(journeyPath().some(q=>countryCell(q)===countryCell(w)));
  G.ev.pin={x:30,y:28,label:"길목"};assert(!flightGoal());delete G.ev.pin;
  const spawn=[P.x,P.y],h=Math.hypot(f.home.x-w.x,f.home.y-w.y);
  P.x=w.x+7*(f.home.x-w.x)/h;P.y=w.y+7*(f.home.y-w.y)/h;
  assert.equal(countryCell(flightGoal()),countryCell(f.home));
  [P.x,P.y]=spawn;w.taken=1;
  assert.equal(countryCell(flightGoal()),countryCell(f.home));w.taken=0;
  const flashes=new Set(),calls=[];
  const control={
    isConnected:true,contains(){return false},classList:{add:k=>flashes.add(k),remove:k=>flashes.delete(k)},
    closest:s=>s===".svscroll"?null:control,dispatchEvent:e=>calls.push(e)
  };
  ROOT={contains:()=>true,classList:{contains:()=>false}};
  cv={...control,hasPointerCapture:()=>false,getBoundingClientRect:()=>({left:0,top:0})};
  const point=(target,id,x,y)=>({target,identifier:id,clientX:x,clientY:y});
  const ptr=(type,id,q)=>({type:"pointer"+type,pointerId:id,pointerType:"touch",...q,stopImmediatePropagation(){this.blocked=true}});
  const send=(type,changedTouches,touches)=>nativeThumbs({type:"touch"+type,changedTouches,touches});
  const left=point(cv,22,65,252),right=point(control,13,670,191);
  const mid=point(control,13,709,188);
  // Numeric identifiers overlap in opposite order. Never confuse them.
  observeThumb(ptr("down",13,left));send("start",[left],[left]);
  observeThumb(ptr("down",22,right));send("start",[right],[left,right]);
  assert.equal(thumbs.size,2);assert.equal(thumbs.get(22).nativeId,13);assert.equal(calls.length,0);
  assert(flashes.has("held-thumb"));
  observeThumb(ptr("move",22,mid));send("move",[mid],[left,mid]);
  assert.equal(calls.length,0,"do not double a delivered pointermove");
  // Lose capture, move over the canvas and lift. Only the right side ends.
  const changed=ptr("move",22,{...right,target:cv});observeThumb(changed);
  assert(changed.blocked);send("move",[right],[left,right]);send("end",[right],[left]);
  assert.deepEqual(calls.map(e=>[e.type,e.pointerId]),[["pointermove",22],["pointerup",22]]);
  assert(!flashes.size&&thumbs.size===1&&thumbs.has(13));
  // A phone that supplies only TouchEvents for the second finger.
  calls.length=0;
  send("start",[right],[left,right]);const id=calls[0].pointerId;
  const late=ptr("down",28,right);observeThumb(late);assert(late.blocked);
  send("move",[mid],[left,mid]);send("cancel",[mid],[left]);
  assert.deepEqual(calls.map(e=>e.type),["pointerdown","pointermove","pointercancel"]);
  assert(calls.every(e=>e.pointerId===id&&e.pointerType==="touch"));
  assert(thumbs.size===1&&thumbs.has(13)&&!flashes.size);
  send("start",[right],[left,right]);send("cancel",[left],[]);
  assert.equal(calls.at(-1).type,"pointercancel");assert(!thumbs.size&&!flashes.size);
  PANEL="menu";send("start",[right],[right]);assert.equal(thumbs.size,0);PANEL=null;
  CW=844;CH=390;window.innerWidth=390;
  for(const view of ["first","third"])for(const rot of [true,false])for(const drag of [0,1]){
    profile().view=view;ROT=rot;OPT.lookDrag=OPT.shoulderDrag=drag;
    for(const a of ["atk","run","sneak","shove","beam","ctx1"]){
      P.fa=fpPitch=0;fpDrag=null;
      const e=ptr("down",48,point(control,99,rot?140:680,rot?680:250));
      hudSlideStart(e,a);hudSlideMove({...e,clientX:e.clientX+2});assert(!fpDrag);
      hudSlideMove({...e,type:"pointermove",clientX:e.clientX+(rot?0:41),clientY:e.clientY+(rot?41:0)});
      assert(fpDrag?.moved);const d=fpDrag;
      endStickPointer({...e,type:"pointerup",clientX:e.clientX+(rot?0:41),clientY:e.clientY+(rot?41:0)});
      const yaw=P.fa;assert(!fpDrag&&yaw>.01&&fpPitch===0,a+" "+view+" rotation "+rot);
      fpDrainLook(d,0,true);assert.equal(yaw,P.fa,"release must settle exactly once")
    }
  }
  console.log('Both thumbs, missing pointers, interrupted holds, short camera strokes and first-night wayfinding passed.');
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
vm.runInNewContext(src.replace('\nwindow.__sv=',()=>'\n('+checks.toString()+')();\nwindow.__sv='),shell);
