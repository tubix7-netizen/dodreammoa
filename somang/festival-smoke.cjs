// node somang/festival-smoke.cjs — festival settlement, old saves, reusable lamps and flight routes.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const env=vm.createContext({document:{getElementById:()=>({addEventListener(){}})}});
for(const f of ['haven-data.js','festival.js'])vm.runInContext(read(f),env,{filename:f});
const empty=()=>Object.fromEntries(env.HavenData.RES.map(r=>[r.id,0]));
let S={folk:[],res:empty(),market:{coins:5,orders:0,sales:0},trail:Array(36).fill(0)};
let hearts=0,html,saved;
const load=()=>env.HavenFestival.create({
 S,img:n=>n,render(){},save:()=>{saved=JSON.stringify(S)},sheet:s=>{html=s},
 stars:()=>S.trail.reduce((a,b)=>a+b,0),friends:()=>({total:()=>hearts}),
 moon:()=>({summary:()=>''}),flight:()=>({summary:()=>''}),toast(){},closeSheet(){}
});
let f=load();
assert.equal(f.ready(),false);
assert.equal(f.light(0),false);
f.round({});
f.round({water:23},{burst:17});
assert.equal(f.view().turn,0);
assert.equal(f.ready(),false);
f.notify('story',1);
assert(f.ready());
function claim(i){
 assert.equal(f.light(i),true);
 assert.equal(f.light(i),false);
 S=JSON.parse(saved);f=load();
 assert.equal(S.festival.tier,i+1);
 assert.equal(S.festival.lamp,i+1);
}
claim(0);
const g={wood:30},r={won:true,id:24,combo:5,fired:12,rockets:4,burst:30};
assert.match(f.bonus(g,r),/민들레/);assert.deepEqual(g,{wood:30});
f.round(g,r);assert.deepEqual(g,{wood:30,water:3,flower:3});
assert.equal(S.festival.cloud,1);assert.equal(S.festival.gather,53);
assert.equal(S.festival.turn,1);
f.notify('shift',4);assert.equal(S.market.coins,5);claim(1);
assert.match(f.notify('shift',7),/금화/);
assert.equal(S.market.coins,12);
f.notify('flight',3);claim(2);
assert.match(f.notify('flight',3),/구름빵/);
assert.equal(S.res.fruit,9);assert.equal(S.res.wheat,9);
assert.equal(S.festival.turn,5);
hearts=6;claim(3);claim(4);
const combo={stone:8};
f.round(combo,{combo:3,burst:8});assert.deepEqual(combo,{stone:14,wood:6});
assert.equal(f.light(5),false);
hearts=14;S.market.orders=3;claim(5);
f.round({wood:70},{burst:64,rockets:39});claim(6);
f.round({wood:40},{burst:34});assert.equal(S.market.coins,15);
f.round({wood:40},{burst:29});assert.equal(S.market.coins,15);
f.handle('wear',7);assert.equal(S.festival.lamp,7);
S.trail.fill(2);hearts=26;S.folk=Array.from({length:6},()=>({st:'home'}));
claim(7);
assert.equal(f.ready(),false);
const all=empty();all.wood=5;f.round(all,{won:true,id:17});
assert.equal(all.wood,9);assert.equal(all.water,4);
f.handle('wear',0);assert.equal(S.festival.lamp,1);
f.handle('season',3);assert.equal(f.view().season,3);
f.hub();assert.match(html,/여덟 등불이 모두/);assert.doesNotMatch(html,/undefined|NaN/);
// Deterministic simulations. The same control rule follows the next visible
// star on each course. An idle balloon cannot earn the next course.
vm.runInContext('let seed=891; Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)',env);
vm.runInContext(read('starflight.js').replace('globalThis.HavenFlight=Object.freeze({create});',
  'globalThis.sim={newRun,step,stars};'),env);
for(let i=0;i<3;i++){
 for(const steer of [false,true]){
  const s=env.sim.newRun(i);
  for(let frame=0;s.t<s.end;frame++){
   if(steer&&frame%4===0){
    const next=s.items.find(o=>o.type==='star'&&!o.done&&o.t-s.t<=s.c.travel);
    if(next)s.target=next.x;
   }
   env.sim.step(s,1/60,{left:false,right:false});
   assert(s.x>=0&&s.x<=1&&Number.isFinite(s.score));
  }
  assert.equal(env.sim.stars(s.c,s.score),steer?3:0);
 }
}
console.log('All eight chapters, save/resume, active lamps, seasons and three flights passed.');
