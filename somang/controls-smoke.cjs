// node somang/controls-smoke.cjs
// Real input math and reward rules without a display, real-time clock or saves.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dom={addEventListener(){},getElementById(){return this}};
const ctx=vm.createContext({document:dom,window:dom,matchMedia:()=>({matches:false}),console});
const read=f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8');
for(const name of ['play-art','playground','play-snow','bloom','engine','haven-data','fire-path','cloud-sea','star-thread','item-show','haven-work']){
 let src=read(name);
 if(name==='haven-work')src=src.replace('globalThis.HavenWork={start,challenges,prepareStage}', 'globalThis.HavenWork={start,challenges,prepareStage,neighbor,direction}');
 vm.runInContext(src,ctx,{filename:name+'.js'})
}
const {HavenPlay:P,PlaySnow:Snow,HavenWork:W,SomangBloom:B}=ctx;
const finger=()=>({x:0,y:0,x0:0,y0:0}),test=(n,gain=1)=>P.dragStick(finger(),n,0,gain).x;
assert.equal(test(4),0);
assert(test(12,.74)<test(12)&&test(12)<test(12,1.34));
assert.equal(test(35,.74),1);
for(let angle=0;angle<360;angle+=10){
 const a=angle*Math.PI/180,x=Math.cos(a),y=Math.sin(a);
 const f=finger(),p=P.dragStick(f,x*90,y*90);
 assert(Math.abs(Math.hypot(p.x,p.y)-1)<1e-7);
 const back=P.dragStick(f,x*80,y*80);
 assert(back.x*x+back.y*y<0,'a short reversal after a long drag should turn immediately')
}
for(const size of [34,47,60,88]){
 const move=(i,x,y,up=false)=>W.direction(i,x*size,y*size,size,up);
 assert.equal(move(24,.08,.03),null,'finger shake should be a tap');
 assert.equal(move(24,.35,.33,true),null,'ambiguous diagonal should not spend a move');
 assert.equal(move(24,.35,.315),null);
 assert.equal(move(24,.35,.315,true),25,'final sample may clarify the axis');
 assert.equal(move(24,.03,-.27),17);
 assert.equal(move(24,-.27,.04),23);
 assert.equal(move(24,0,1.44),31);
 assert.equal(move(6,.7,.1),-1,'right edge must not wrap');
 assert.equal(move(7,-.4,0),-1,'left edge must not wrap');
 assert.equal(move(0,0,-1),-1);
 assert.equal(move(48,0,1),-1)
}
const forest={me:{x:-184,y:0},trees:[{x:128,y:0}],rocks:[{x:-88,y:0},{x:56,y:-32}],pals:[],pads:[]};
const goal={x:128,y:0,stop:48},route=Snow.trail(forest,goal);
assert(route.length>1&&route.length<20);
assert(Math.hypot(route.at(-1).x-goal.x,route.at(-1).y-goal.y)<=goal.stop+6);
for(const [i,end] of route.entries()){
 const a=route[i-1]||forest.me;
 for(let step=0;step<=100;step++){
   const x=a.x+(end.x-a.x)*step/100,y=a.y+(end.y-a.y)*step/100;
   for(const q of [...forest.rocks.map(q=>({...q,r:30})),{x:0,y:0,r:44}]){
     assert(Math.hypot(x-q.x,(y-q.y)*1.3)>=q.r,'path crosses an obstacle')
   }
 }
}
assert.equal(Snow.trail({...forest,me:goal},goal).length,0);
// New games open from the stars already earned. Marks on the same stage
// are a union, so playing the same easy task twice never awards extra stars.
ctx.Seven={where:n=>({town:0,chapter:n>=35?1:0})};
const s={post:{cleared:2,stars:4},play:{}},size=()=>P.KINDS.filter(k=>P.opened(s,k)).length;
assert.equal(size(),2);
assert.equal(P.gate(s).left,3);
P.record(s,'snow',1,3);P.record(s,'snow',1,3);
assert.equal(P.total(s),2);assert.equal(size(),2);
P.record(s,'snow',1,5);assert.equal(size(),4);
assert.equal(P.gate(s).left,5);
for(const [level,num] of [[2,4],[3,6],[4,6],[5,8],[6,8],[7,8],[8,10]]){
 P.record(s,'snow',level,7);assert.equal(size(),num)
}
assert.equal(P.gate(s),null);
const chapter={post:{cleared:35}};
assert(P.opened(chapter,'tower')&&P.opened(chapter,'stairs'));
const old={post:{cleared:1,stars:1},play:{stars:{train:[1]}}};
assert(P.opened(old,'train'));assert(!P.opened(old,'sky'));
assert.equal(P.gate(old).left,3);
// One slot's garden is independent and only the best scores count.
B.init(old);
assert.equal(B.score(old),2);assert.equal(B.opened(B.score(old)),1);
assert(!B.change(old,1,6));assert(!B.change(old,0,3));assert(B.change(old,0,2));
assert.equal(B.score(old),2);assert.equal(B.notice(old,2),'');
B.free(old,1,3);B.free(old,1,1);assert.equal(B.score(old),5);assert(!B.change(old,1,6));
P.record(old,'road',1,1);assert.equal(B.score(old),6);assert(B.notice(old,5).includes('쉼터'));
assert(B.change(old,1,6));assert(B.change(old,0,0));
const save=JSON.parse(JSON.stringify(old));B.init(save);
assert.deepEqual(Array.from(save.bloom.chosen),[0,6,null]);
assert.equal(B.score(save),6);
B.init(s);assert.equal(B.opened(B.score(s)),3);assert(B.change(s,2,7));
assert(B.change(s,0,5));assert(B.change(s,1,8));
const art=B.plantings(s,{x:50,y:55},v=>v);
assert.equal((art.match(/<img/g)||[]).length,4);
assert(B.change(s,0,null));assert.equal(old.bloom.chosen[0],0);
const malformed={bloom:{best:[null,1.8,-1,Infinity,'2',333,333],chosen:['0',1,1],seen:-3}};
B.init(malformed);
assert.deepEqual(Array.from(malformed.bloom.chosen),[null,1,null]);
assert.equal(B.score(malformed),3);assert.equal(malformed.bloom.seen,0);
assert(!B.change(malformed,2,7));
assert(!B.plantings(malformed,{x:50,y:55},v=>v));
console.log('Passed board directions, drag response, obstacle route, star gates and saved gardens.');
