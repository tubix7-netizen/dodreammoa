// node somang/journey-save-smoke.cjs
// Exercise save / reload and return trips through the real slot and town APIs.
'use strict';
const assert=require('node:assert/strict');
for(const name of ['haven-data','campaign',...Array.from({length:6},(_,k)=>'volume-'+(k+1)),
    'island-letters','town-plan','town-journey','save-slots'])require('./'+name+'.js');
const J=TownJourney,db=new Map();
const store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const slots=HavenSlots.create(J.valid,()=>store);
const seed=()=>({v:1,post:{cleared:4,ending:false},places:TownPlan.places.map(()=>null),
  folk:HavenData.FOLK.map(()=>({st:'away'})),guides:{},level:1,heaven:false,res:{wood:95},market:{coins:82}});
let s=seed();
s.places[3]={b:'orchard',t:1700000000000,lv:1};
s.places[0]={home:0,t:1699900000000};s.folk[0]={st:'home',at:0};
s.level=2;
db.set('somang.haven.v1',JSON.stringify(s));
let slot=slots.read(1);
assert(slot.legacy);
s=slot.state;
J.init(s);
assert.equal(J.current(s),0);
assert.equal(J.latest(s),0);
for(const n of [-1,1,'0',null,1.5,0,NaN,Infinity])assert(!J.move(s,n));
s.post.cleared=5;
assert.equal(J.latest(s),1);
const first=structuredClone(s.places);
assert(J.move(s,1));
assert(J.valid(s));
assert.equal(J.info(s,0).built,2);
assert.equal(J.info(s,1).name,'오목돌길');
assert.equal(s.places.filter(Boolean).length,1);
const host=s.folk.findIndex(f=>f.st==='home');
assert.equal(s.places[s.folk[host].at].home,host);
s.res.wood-=4;s.market.coins+=10;
s.places[2]={b:'well',t:1711000000000,lv:1};
s.guides[1]='met';
const second=structuredClone(s.places);
slot=slots.save(slot,s).item;
s=slots.read(1).state;
J.init(s);
assert.equal(TownPlan.page,1);
assert(J.move(s,0));
assert.deepEqual(s.places,first);
assert.deepEqual(s.guides,{});
assert.equal(s.res.wood,91);assert.equal(s.market.coins,92);
assert.equal(s.post.cleared,5);
s.places[3].t=1722000000000;
assert(J.move(s,1));
assert.deepEqual(s.places,second);
assert.deepEqual(s.guides,{1:'met'});
assert.equal(s.post.cleared,5);
assert(!J.move(s,2));
s.post.cleared=1080;
assert.equal(J.latest(s),215);
assert(!J.move(s,216));
s.post.ending=true;
assert.equal(J.latest(s),216);
s.post.cleared+=45;
for(let p=2;p<=225;p++){
  assert(J.move(s,p));
  assert(J.valid(s));
  assert.equal(TownPlan.page,p);
  assert.equal(J.info(s,p).name,Campaign.read(p,0,0).island);
  s.places[3]={b:'well',t:1710000000000+p,lv:1};
}
slot=slots.save(slot,s).item;
const raw=slot.raw;
assert(raw.length<300000);
s=slots.read(1).state;
J.init(s);
for(let p=224;p>=2;p--){
  assert(J.move(s,p));
  assert.equal(s.places[3].t,1710000000000+p)
}
assert(J.move(s,0));
assert.equal(s.places[3].t,1722000000000);
assert.equal(s.post.cleared,1125);
for(const id of [2,3]){
  const other=seed();J.init(other);
  assert(slots.save(slots.read(id),other).item);
  assert.equal(slots.read(id).state.post.cleared,4);
  assert.deepEqual(slots.read(id).state.journey.towns,{})
}
assert.equal(slots.read(1).raw,raw);
s.journey.towns[2].places[2]={b:'unknown'};
assert.equal(slots.save(slot,s).error,'protected');
assert.equal(slots.read(1).raw,raw);
console.log('Village persistence passed. Legacy slot, 226 settlements, calendars, hosts, budgets, ending, revisits, bad data and three slots.');
