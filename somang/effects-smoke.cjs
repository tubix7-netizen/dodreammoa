// node somang/effects-smoke.cjs
// Drive the actual painter with a virtual clock. Check the source tiles and
// frame lifecycle without relying on browser-specific screenshot hashes.
'use strict';
const assert=require('node:assert/strict');
let seed=41,now=0,tick=null,draws=0,peak=0;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const icons=new Set(),rings=new Set(),events={};
const listen=(event,fn)=>{events[event]=fn};
const motion={matches:false,addEventListener:listen};
const context=new Proxy({
  createLinearGradient(){return {addColorStop(){}}},
  createRadialGradient(){return this.createLinearGradient()},
  setTransform(...v){assert(v.every(Number.isFinite))},
  drawImage(atlas,sx,sy,w,h,x,y,dw,dh){
    ++draws;
    assert([sx,sy,w,h,x,y,dw,dh].every(Number.isFinite));
    assert(dw>0&&dh>0&&sx>=0&&sy>=0&&sx+w<=atlas.width&&sy+h<=atlas.height);
    assert(this.globalAlpha>=0&&this.globalAlpha<=1);
    // The final atlas strip packs eight portraits and four large garlands.
    const d=atlas.height/8;
    if(sx===atlas.width-3*d+1)icons.add((sy-1)/d);
    if(sx===atlas.width-2*d+1)rings.add((sy-1)/(2*d));
  }
},{get:(obj,key)=>obj[key]??(()=>{})});
const game={appendChild(){},getBoundingClientRect:()=>({left:0,top:0,width:390,height:844})};
global.window=global;
global.devicePixelRatio=3;
global.document={hidden:false,addEventListener:listen,getElementById:()=>game,
  createElement:()=>({style:{},setAttribute(){},getContext:()=>context})};
global.performance={now:()=>now};
global.matchMedia=()=>motion;
global.addEventListener=listen;
global.requestAnimationFrame=f=>{assert.equal(tick,null,'A second RAF loop started');tick=f;return 1};
global.cancelAnimationFrame=()=>{tick=null};
require('./effects.js');

function advance(frames){
  for(let i=0;i<frames;i++){
    now+=1000/60;
    const update=tick;
    tick=null;draws=0;
    update?.(now);
    peak=Math.max(draws,peak);
  }
}
const rect={left:20,top:194,width:350,height:350},size=50;
const cell=(i,c)=>({i,c,x:rect.left+(i%7+.5)*size,y:rect.top+(Math.floor(i/7)+.5)*size});
function match(combo,color){
  icons.clear();rings.clear();
  Juice.hit({rect,size,combo,origin:24,cells:[23,24,25].map(i=>cell(i,color))});
  advance(70);
  assert.equal(tick,null);
}
for(const [color,icon] of [[0,0],[1,1],[5,1],[3,2],[6,2],[7,3]]){
  match(1,color);
  assert.deepEqual([...icons],[icon]);
  assert.equal(rings.size,1);
  match(2,color);
  assert.deepEqual([...icons],[icon]);
  assert.equal(rings.size,1);
}
// The flower stays a plain one until a chain is long: the pieces come first.
match(3,0);assert.equal(rings.size,1);
for(const combo of [4,5,8,15]){
  match(combo,0);
  for(const id of [4,5,6])assert(icons.has(id));
  assert(rings.has(3));
  assert.equal(icons.has(7),combo>=5);
}
const cells=Array.from({length:49},(_,i)=>Object.freeze(cell(i,i%8)));
const marks=cells.map(c=>c.i);
const hit={rect,size,cells,combo:10,power:true,rockets:marks};
for(let i=0;i<80;i++){
  Juice.hit(hit);
  Juice.salvo({rect,marks:[0,24,48]});
  Juice.duet({rect,marks,a:16,b:17,rainbow:true});
  Juice.link({rect,from:8,to:40,bonus:true});
  advance(7);
}
advance(95);
assert.equal(tick,null);
assert(peak<850,'Full-board bursts exceeded the draw budget');
for(const gesture of ['resize','visibilitychange','change']){
  Juice.hit(hit);advance(6);assert(tick);
  document.hidden=gesture==='visibilitychange';
  motion.matches=gesture==='change';
  events[gesture]();
  assert.equal(tick,null);
  if(document.hidden||motion.matches){Juice.hit(hit);assert.equal(tick,null)}
  motion.matches=document.hidden=false;
}
Juice.hit({...hit,reduced:true});
assert.equal(tick,null);
console.log('All resource faces, combo expressions, 80 overlapping clears, motion and cleanup passed. Peak draws',peak);
