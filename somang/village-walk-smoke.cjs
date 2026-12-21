// node somang/village-walk-smoke.cjs
// Exercise the game's actual navigation, input and camera without a save slot.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const listeners={},frames=[],timers=[];
const event=(type,fn)=>{listeners[type]=fn};
function node(){
  const children={};
  return {
    style:{setProperty(){}},dataset:{},classList:{add(){},remove(){}},
    append(){},setAttribute(){},setPointerCapture(){},remove(){},removeEventListener(){},
    addEventListener:event,querySelector:k=>children[k]||(children[k]=node()),closest:()=>null,
    get firstChild(){return this.querySelector('i')}
  }
}
let now=1,level=1,blocked=null;
const ctx={
  document:{body:node(),createElement:node,addEventListener:event},
  performance:{now:()=>now},setTimeout:f=>timers.push(f),clearTimeout(){},
  requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:false}),
  addEventListener:event
};
for(const file of ['town-plan.js','haven-hero.js']){
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx,{filename:file});
}
const {TownPlan:T,HavenHero:H}=ctx;
const d=(a,b)=>Math.hypot(2*(a.x-b.x),a.y-b.y);
const full=T.places.map(()=>({b:'well',lv:1}));
const near=(a,b,tolerance=.001)=>assert(d(a,b)<=tolerance,'too far from '+JSON.stringify(b)+' at '+a.x+','+a.y);
function checkPoint(p,blocks,lv){
  assert(p.x>=2&&p.x<=98&&p.y>=9&&p.y<=94);
  const {w,e}=T.bank(p.y);
  if(lv<4)assert(p.x>=w[1]);if(lv<6)assert(p.x<=e[0]);
  for(const [side,pair] of [['w',w],['e',e]]){
    if(p.x>pair[0]&&p.x<pair[1]){
      assert(T.bridges.some(b=>b.side===side&&Math.abs(b.y-p.y)<=b.h),'off bridge at '+JSON.stringify(p))
    }
  }
  for(const r of blocks){
    assert(((p.x-r.x)/r.rx)**2+((p.y-r.y)/r.ry)**2>=1-1e-10,'inside house at '+p.x+','+p.y)
  }
}
function trace(from,to,lv){
  const blocks=T.blocks(),path=H.route(from,to,lv);
  assert(path.length>1,'no route from '+JSON.stringify(from)+' to '+JSON.stringify(to));
  near(path[0],from);near(path.at(-1),to,1.75);
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(d(a,b)*8));
    for(let j=0;j<=n;j++){
      checkPoint({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n},blocks,lv)
    }
  }
  return path.at(-1)
}
for(const occupied of [false,true]){
  for(const lv of [1,3,4,6,10]){
    T.occupy(full.map((p,i)=>occupied&&T.places[i].lv<=lv?p:null));
    const doors=T.places.filter(p=>p.lv<=lv).map(p=>({x:p.x,y:p.y+2.6}));
    let start=T.start;
    for(const target of doors)start=trace(start,target,lv);
    trace(start,T.start,lv);
    for(const stop of T.stops)if(stop.lv<=lv)near(trace(T.start,stop,lv),stop)
  }
}
const map=node(),wrap={clientWidth:360,clientHeight:590,scrollLeft:0,scrollTop:0};
const mapLots=[];
map.querySelectorAll=()=>mapLots;
map.clientWidth=2000;map.clientHeight=1000;map.contains=()=>true;
map.getBoundingClientRect=()=>({width:map.clientWidth,height:map.clientHeight,left:-wrap.scrollLeft,top:-wrap.scrollTop});
T.occupy(full.map(()=>null));
const hero=H.create({map,wrap,level:()=>level,blocked:k=>{blocked=k},visible:()=>true,frozen:()=>false});
function step(n,ms=1000/60){
  for(let i=0;i<n;i++){now+=ms;assert.equal(frames.length,1);frames.shift()(now)}
}
function checkCamera(){
  const left=Math.max(0,Math.min(map.clientWidth-wrap.clientWidth,hero.x*map.clientWidth/100-wrap.clientWidth*.5));
  const top=Math.max(0,Math.min(map.clientHeight-wrap.clientHeight,hero.y*map.clientHeight/100-wrap.clientHeight*.56));
  assert(Math.abs(wrap.scrollLeft-left)<1.2&&Math.abs(wrap.scrollTop-top)<1.2,'camera lost Dream')
}
step(1);near(hero,T.start);checkCamera();
const bankDoors=['w','e'].map(side=>T.places.find(p=>side==='w'?p.x<15:p.x>85));
let visits=0;
for(let i=0;i<2;i++){
  const p=bankDoors[i];
  assert(!hero.visit(p.x,p.y,()=>visits++));assert.equal(blocked,i?'e':'w');
  step(30);near(hero,T.start);assert.equal(visits,0)
}
level=10;T.occupy(full);hero.refresh();
for(const p of bankDoors){
  assert(hero.visit(p.x,p.y,()=>visits++));
  const prev=visits,blocks=T.blocks();
  for(let i=0;i<300&&prev===visits;i++){
    const last={x:hero.x,y:hero.y};step(1,50);
    assert(d(last,hero)<2.36,'jump');checkPoint(hero,blocks,level)
  }
  assert.equal(visits,prev+1);near(hero,hero.stand(p.x,p.y));step(90);checkCamera()
}
assert.equal(visits,2);
// Approach each crossing from the village, then hold a direction across it.
for(const bridge of T.bridges){
  const [left,right]=T.bank(bridge.y)[bridge.side],west=bridge.side==='w';
  const k={key:west?'ArrowLeft':'ArrowRight',target:map,preventDefault(){}};
  hero.placeAt(west?right+.6:left-.6,bridge.y);listeners.keydown(k);
  for(let i=0;i<70&&(west?hero.x>=left:hero.x<=right);i++){
    step(1);checkPoint(hero,T.blocks(),level);
  }
  listeners.keyup(k);
  assert(west?hero.x<left:hero.x>right);
}
hero.placeAt(T.start.x,T.start.y);checkCamera();
wrap.clientWidth=800;wrap.clientHeight=320;listeners.resize();checkCamera();
// Touch sticks on both sides use the first pointer and stop on cancellation.
for(const sx of [70,720]){
  const touch={pointerId:1,clientX:sx,clientY:100,target:map};
  listeners.pointerdown(touch);
  listeners.pointermove({...touch,pointerId:2,clientY:140});step(2);near(hero,T.start);
  listeners.pointermove({...touch,clientY:135});step(4);assert(hero.y>T.start.y);
  listeners.pointercancel({...touch,type:'pointercancel'});
  const off={x:hero.x,y:hero.y};step(12);near(hero,off);hero.placeAt(T.start.x,T.start.y)
}
const key={target:map,key:'ArrowDown',preventDefault(){}};
listeners.keydown(key);step(5);assert(hero.y>T.start.y);listeners.blur();
const pos={x:hero.x,y:hero.y};step(15);near(hero,pos);
assert(hero.walkTo(bankDoors[0].x,bankDoors[0].y,()=>visits++));
step(5);hero.cancelInput();step(150);assert.equal(visits,2);
// A house placed while Dream stands on its plot should not trap her.
const lot=T.places[0];T.occupy(full.map(()=>null));hero.placeAt(lot.x,lot.y);
T.occupy(full);hero.refresh();step(40);assert(H.walkable(hero.x,hero.y,level));
// The roof fades only behind the player, also after a complete render.
let shade=false;
mapLots.push({dataset:{i:'0'},classList:{contains:name=>name==='behindDream'&&shade,
  toggle(name,value){assert.equal(name,'behindDream');shade=value}}});
hero.placeAt(lot.x,lot.y-5.5);assert(shade);shade=false;hero.refresh();assert(shade);
hero.placeAt(lot.x,lot.y+2.6);assert(!shade);
assert(hero.walkTo(T.start.x,T.start.y));step(300,40);near(hero,T.start);
console.log('Village walking passed. Empty and full lots, curved rivers, gates, visits, interruption, two-axis camera and touch controls.');
