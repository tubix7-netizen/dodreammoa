// node somang/village-walk-smoke.cjs
// Exercise the game's actual navigation, input and camera without a save slot.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const frames=[],timers=[];
// Every element keeps its own listeners: the map and the stick hear apart.
const hears=o=>{const all={};o.addEventListener=(type,fn)=>(all[type]||(all[type]=[])).push(fn);o.fire=(type,e={})=>(all[type]||[]).forEach(f=>f({type,preventDefault(){},stopPropagation(){},...e}));return o};
function node(){
  const children={},own=new Set();
  return hears({
    style:{setProperty(){}},dataset:{},hidden:false,
    classList:{add:k=>own.add(k),remove:k=>own.delete(k),contains:k=>own.has(k),toggle(k,on){on?own.add(k):own.delete(k)}},
    append(){},setAttribute(){},setPointerCapture(){},remove(){},removeEventListener(){},
    querySelector:k=>children[k]||(children[k]=node()),closest:()=>null,
    get firstChild(){return this.querySelector('i')}
  })
}
const page=hears({});
let now=1,level=1,blocked=null;
const ctx={
  document:hears({body:node(),createElement:node}),Image:class{},
  performance:{now:()=>now},setTimeout:f=>timers.push(f),clearTimeout(){},
  requestAnimationFrame:f=>frames.push(f),matchMedia:()=>({matches:false}),
  addEventListener:page.addEventListener
};
for(const file of ['town-plan.js','cast.js','haven-hero.js']){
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
const map=node(),stick=node(),wrap={clientWidth:360,clientHeight:590},slid=()=>(map.style.translate||'0px 0px').split(' ').map(v=>-parseFloat(v));
stick.getBoundingClientRect=()=>({left:20,top:440,width:100,height:100});
const mapLots=[];
map.querySelectorAll=()=>mapLots;
map.clientWidth=2000;map.clientHeight=1000;map.contains=()=>true;
map.getBoundingClientRect=()=>({width:map.clientWidth,height:map.clientHeight,left:-slid()[0],top:-slid()[1]});
T.occupy(full.map(()=>null));
let skin=null,strokes=[],tricks=[];
const hero=H.create({map,stick,wrap,level:()=>level,blocked:k=>{blocked=k},visible:()=>true,frozen:()=>false,
  skin:()=>skin,beat:(n,own)=>strokes.push([n,own]),acted:own=>tricks.push(own)});
function step(n,ms=1000/60){
  for(let i=0;i<n;i++){now+=ms;assert.equal(frames.length,1);frames.shift()(now)}
}
function checkCamera(anchor=.56){
  const left=Math.max(0,Math.min(map.clientWidth-wrap.clientWidth,hero.x*map.clientWidth/100-wrap.clientWidth*.5));
  const top=Math.max(0,Math.min(map.clientHeight-wrap.clientHeight,hero.y*map.clientHeight/100-wrap.clientHeight*anchor));
  const [sx,sy]=slid();assert(Math.abs(sx-left)<1.2&&Math.abs(sy-top)<1.2,'camera lost Dream')
}
const still=(n=20)=>{const a={x:hero.x,y:hero.y};step(n);near(hero,a)};
step(1);near(hero,T.start);checkCamera();
const bankDoors=['w','e'].map(side=>T.places.find(p=>side==='w'?p.x<15:p.x>85));
// The map points the way; it never walks for the player.
let arrived=0;
for(let i=0;i<2;i++){
  assert(!hero.guide(bankDoors[i].x,bankDoors[i].y,()=>arrived++));assert.equal(blocked,i?'e':'w');still(30)
}
level=10;T.occupy(full);hero.refresh();
for(const p of bankDoors){
  const at={x:p.x,y:p.y+2.6};
  assert(hero.guide(at.x,at.y,()=>arrived++));still();
  const was=arrived;hero.placeAt(at.x,at.y);assert.equal(arrived,was,'jumping there is not a walk');
  assert(hero.guide(at.x,at.y,()=>arrived++));step(2);assert.equal(arrived,was+1);step(90);checkCamera()
}
// Building is an errand: Dream trots to the site by itself, along dry ground,
// and stands near enough for the mallet; the stick can call the walk off.
{
  const stands=pl=>Math.hypot((pl.x-hero.x)*2,pl.y+2-hero.y)<=(pl.big?7:5);
  let longest=0;
  hero.placeAt(T.start.x,T.start.y);
  for(const pl of [...T.places,...T.places.slice(0,12).reverse()]){
    let there=0,n=0;assert(hero.guide(pl.x,pl.y+1.6,()=>there++,true));
    while(!there&&n<1500){step(1);n++;if(n%4===0)checkPoint({x:hero.x,y:hero.y},T.blocks(),level)}
    longest=Math.max(longest,n);
    assert(there===1&&stands(pl),'the errand to '+JSON.stringify(pl)+' ended at '+hero.x+','+hero.y+' after '+n);still(10)
  }
  assert(longest<1200,'the longest errand took '+longest+' frames');
  const far=T.places.reduce((a,b)=>d(hero,a)>d(hero,b)?a:b);let there=0;
  hero.guide(far.x,far.y+1.6,()=>there++,true);step(20);
  const k={key:'ArrowLeft',target:map};page.fire('keydown',k);step(6);page.fire('keyup',k);still(60);assert(!there,'the stick takes over');
}
// Approach each crossing from the village, then hold a direction across it.
for(const bridge of T.bridges){
  const [left,right]=T.bank(bridge.y)[bridge.side],west=bridge.side==='w';
  const k={key:west?'ArrowLeft':'ArrowRight',target:map};
  hero.placeAt(west?right+.6:left-.6,bridge.y);page.fire('keydown',k);
  for(let i=0;i<70&&(west?hero.x>=left:hero.x<=right);i++){
    step(1);checkPoint(hero,T.blocks(),level);
  }
  page.fire('keyup',k);
  assert(west?hero.x<left:hero.x>right);
}
hero.placeAt(T.start.x,T.start.y);checkCamera();
// Short village windows leave headroom for the roof and the letter marker.
// Check screen-space targets separately from the camera interpolation code.
for(const [w,h,anchor] of [[568,227,.645],[360,590,.56],[800,320,.638]]){
  wrap.clientWidth=w;wrap.clientHeight=h;page.fire('resize');checkCamera(anchor)
}
const home=()=>hero.placeAt(T.start.x,T.start.y);
// A tap, anywhere on the ground, leaves everybody where they are.
for(const [cx,cy] of [[70,100],[400,40],[720,260]]){
  const tap={pointerId:1,clientX:cx,clientY:cy,target:map};
  map.fire('pointerdown',tap);page.fire('pointerup',tap);still(40)
}
// Pushing the ground brings the stick there; the first finger keeps it.
for(const sx of [70,720]){
  const touch={pointerId:1,clientX:sx,clientY:100,target:map};
  map.fire('pointerdown',touch);
  map.fire('pointermove',{...touch,pointerId:2,clientY:140});step(2);near(hero,T.start);
  map.fire('pointermove',{...touch,clientY:135});step(4);assert(hero.y>T.start.y);
  page.fire('pointercancel',touch);still(12);home()
}
// The stick itself, and a drum stroke from another finger meanwhile: Dream
// stands still to drum, and walks on once the last stroke has rung out.
const hold={pointerId:4,clientX:70,clientY:490,target:stick};
stick.fire('pointerdown',hold);stick.fire('pointermove',{...hold,clientX:104});
step(6);const on=hero.x;assert(on>T.start.x);
hero.stroke();const spot={x:hero.x,y:hero.y};step(12);near(hero,spot);assert(hero.drumming);
hero.stroke();step(24);near(hero,spot);assert(hero.drumming);
step(30);assert(hero.x>spot.x,'the walk did not go on');assert(!hero.drumming);
// A steady beat with the stick held never lurches, however slow; a new push leaves at once.
for(const gap of [12,20,28,45]){
  home();stick.fire('pointerdown',hold);stick.fire('pointermove',{...hold,clientX:104});step(12);
  hero.stroke();step(gap);hero.stroke();const at={x:hero.x,y:hero.y};
  for(let i=0;i<5;i++){step(gap);near(hero,at);hero.stroke()}
  step(90);assert(hero.x!==at.x||hero.y!==at.y,'the walk did not go on')
}
home();stick.fire('pointerdown',hold);stick.fire('pointermove',{...hold,clientX:104});step(12);
hero.stroke();{const at=hero.x;step(6);stick.fire('pointermove',{...hold,clientX:36});step(12);assert(hero.x<at,'a new push must be obeyed')}
stick.fire('pointermove',{...hold,clientX:104});
page.fire('pointerup',hold);still(12);step(400);
strokes=[];
for(let i=0;i<3;i++){step(8);hero.stroke()}
assert.deepEqual(strokes.map(q=>q[0]),[1,2,3]);assert(strokes.every(q=>q[1]));
step(300);assert(!hero.drumming,'the drum was not put away');
// Happy: Dream drums unasked, and it is not counted as the player's.
strokes=[];assert(hero.rejoice());step(400);
assert(strokes.length>6&&strokes.every(q=>q[0]===0&&!q[1]));assert(!hero.drumming);
// Unasked drumming never keeps the player waiting.
assert(hero.rejoice());step(10);assert(hero.drumming);
{const k={key:'ArrowRight',target:map},x=hero.x;page.fire('keydown',k);step(6);assert(hero.x>x&&!hero.drumming);page.fire('keyup',k);home();still(12)}
// Anybody else has their own trick and never touches the drum.
const C=ctx.HavenCast;
for(const c of C.LIST.slice(1)){
  strokes=[];tricks=[];hero.wear(C.skin(c));assert.equal(hero.who,c.id);
  hero.stroke();step(2);assert(!hero.drumming&&!strokes.length,c.id+' drummed');
  assert(hero.act(),c.id+' has no trick');assert(!hero.act(),'a trick cut itself short');
  // Their feet stay put for as long as the trick lasts, then the walk goes on.
  const k={key:'ArrowRight',target:map},at={x:hero.x,y:hero.y};
  page.fire('keydown',k);step(20);near(hero,at);assert(hero.acting);
  step(Math.ceil((C.ACTS[c.icon].ms-330)/16)+25);assert(!hero.acting&&hero.x>at.x,c.id+' stays stuck');page.fire('keyup',k);home();
  assert.deepEqual(tricks,[true]);step(400);
  assert(hero.rejoice());assert.deepEqual(tricks,[true,false]);step(400)
}
hero.wear();assert.equal(hero.who,'dream');assert(!hero.act());home();
const key={target:map,key:'ArrowDown'};
page.fire('keydown',key);step(5);assert(hero.y>T.start.y);page.fire('blur');still(15);
// A house placed while Dream stands on its plot should not trap her.
const lot=T.places[0];T.occupy(full.map(()=>null));hero.placeAt(lot.x,lot.y);
T.occupy(full);hero.refresh();step(40);assert(H.walkable(hero.x,hero.y,level));
// The roof fades only behind the player, also after a complete render.
let shade=false;
mapLots.push({dataset:{i:'0'},classList:{contains:name=>name==='behindDream'&&shade,
  toggle(name,value){assert.equal(name,'behindDream');shade=value}}});
hero.placeAt(lot.x,lot.y-5.5);assert(shade);shade=false;hero.refresh();assert(shade);
hero.placeAt(lot.x,lot.y+2.6);assert(!shade);
console.log('Village walking passed. Empty and full lots, curved rivers, gates, guidance, stick only, drumming, sixteen tricks, two-axis camera and touch controls.');
