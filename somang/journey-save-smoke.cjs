// node somang/journey-save-smoke.cjs
// Save, reload and revisit settlements through the real slot and travel APIs.
'use strict';
const assert=require('node:assert/strict');
for(const name of ['haven-data','campaign',...Array.from({length:6},(_,k)=>'volume-'+(k+1)),
    'island-letters','story-moments','episodes-1','episodes-2','episodes-3','seven',
    'town-plan','town-journey','save-slots'])require('./'+name+'.js');
const J=TownJourney,db=new Map();
const store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const slots=HavenSlots.create(J.valid,()=>store);
const seed=()=>({v:1,post:{cleared:4,ending:false},places:TownPlan.places.map(()=>null),
  folk:HavenData.FOLK.map(()=>({st:'away'})),guides:{},level:1,heaven:false,res:{wood:95},market:{coins:82}});
function load(id){
  const item=slots.read(id);
  assert.equal(item.status,'ok');
  Seven.init(item.state,true);
  J.init(item.state);
  return item.state
}
// Migrate a single settlement. Five puzzles no longer create a second town.
let s=seed();
s.places[3]={b:'orchard',t:1700000000000,lv:1};
s.places[0]={home:0,t:1699900000000};s.folk[0]={st:'home',at:0};
s.level=2;
db.set('somang.haven.v1',JSON.stringify(s));
let slot=slots.read(1);
assert(slot.legacy);
s=load(1);
assert.equal(J.current(s),0);
assert.equal(J.latest(s),0);
assert.equal(s.seven.done.length,7);
assert.equal(s.seven.old,4);
for(const n of [-1,1,'0',null,1.5,0,NaN,Infinity])assert(!J.move(s,n));
s.post.cleared=5;
assert(!J.move(s,1));
assert.equal(Seven.pending(s).task,0);
assert.deepEqual(J.legacy(s),[]);
const first=structuredClone(s.places);
const names=['마른샘터','오목돌길','물비늘굴','가랑비마루','수염골목','냄비언덕','별마중나루'];
const hosts=[0,3,7,2,1,0,6];
assert.deepEqual(Seven.names,names);
assert.deepEqual(Seven.bounds,[0,150,300,450,600,760,920,1080]);
function unlock(page){
  s.post.cleared=Seven.bounds[page]-1;
  s.seven.done[page-1]=7;
  assert.equal(J.latest(s),page-1);
  s.post.cleared++;
  assert(!J.move(s,page),'finishing the puzzles alone must not unlock a settlement');
  s.seven.done[page-1]=8;
  assert.equal(J.latest(s),page);
  assert(J.move(s,page));
  assert(J.valid(s));
  assert.equal(TownPlan.page,page);
  assert.equal(J.info(s,page).name,names[page]);
  assert.equal(s.places.filter(Boolean).length,1);
  const host=s.folk.findIndex(f=>f.st==='home');
  assert.equal(host,hosts[page]);
  assert.equal(s.places[s.folk[host].at].home,host)
}
unlock(1);
assert.equal(J.info(s,0).built,2);
s.res.wood-=4;s.market.coins+=10;
s.places[2]={b:'well',t:1711000000000,lv:1};
s.guides[1]='met';
const second=structuredClone(s.places);
slot=slots.save(slot,s).item;
s=load(1);
assert.equal(TownPlan.page,1);
assert(J.move(s,0));
assert.deepEqual(s.places,first);
assert.deepEqual(s.guides,{});
assert.equal(s.res.wood,91);assert.equal(s.market.coins,92);
assert.equal(s.post.cleared,150);
s.places[3].t=1722000000000;
assert(J.move(s,1));
assert.deepEqual(s.places,second);
assert.deepEqual(s.guides,{1:'met'});
assert.equal(s.post.cleared,150);
assert(!J.move(s,2));
for(let p=2;p<7;p++){
  unlock(p);
  s.places[3]={b:'well',t:1710000000000+p,lv:1};
}
assert.match(TownPlan.stops[0].name,/등대/);
assert.deepEqual(J.summary(6),{name:'별마중나루',stamp:'landmark3',region:'별빛 바다',
  theme:2,icon:'beacon',north:'tower',page:6});
s.post.cleared=1080;
s.seven.done[6]=8;
assert.equal(J.latest(s),6);
s.post.ending=true;
s.post.cleared+=45;
assert.equal(J.latest(s),6);
assert(!J.move(s,7));
assert(!J.move(s,225));
slot=slots.save(slot,s).item;
const raw=slot.raw;
s=load(1);
assert.deepEqual(J.legacy(s),[]);
for(let p=5;p>=2;p--){
  assert(J.move(s,p));
  assert.equal(s.places[3].t,1710000000000+p)
}
assert(J.move(s,0));
assert.equal(TownPlan.stops[0].name,'두레박 광장');
assert.deepEqual(s.seven.done,[8,8,8,8,8,8,8]);
assert.equal(s.places[3].t,1722000000000);
assert.equal(s.post.cleared,1125);
s.journey.towns[2].places[2]={b:'unknown'};
assert.equal(slots.save(slot,s).error,'protected');
assert.equal(slots.read(1).raw,raw);

// Before the seven-town story, players could have traveled to any address
// from 0 to floor(wins/5), leaving gaps. Only actual visits are accessible.
function oldSave(id,wins,here,pages){
  const old=seed();
  old.post={cleared:wins,ending:wins>=1080};
  old.journey={v:1,here,towns:{}};
  for(const p of pages){
    const {places,folk,heaven,level,guides}=seed();
    places[2]={b:'well',lv:1,t:1723000000000+p};
    const town={places,folk,heaven,level,guides};
    if(p===here)Object.assign(old,town);
    else old.journey.towns[p]=town
  }
  assert(slots.save(slots.read(id),old).item);
  return load(id)
}
s=oldSave(2,70,12,[0,2,6,7,9,12,14]);
assert.equal(J.latest(s),0);
assert.equal(s.seven.old,70);
assert.equal(Seven.pending(s),null);
assert.deepEqual(J.legacy(s),[2,6,7,9,12,14]);
for(const p of [1,3,4,5,8,10,11,13,15])assert(!J.move(s,p));
s.places[3]={b:'orchard',lv:1,t:1724000000000};
for(const p of [2,0,6,14,9,7,12]){
  assert(J.move(s,p));assert(J.valid(s));
  assert.equal(s.places[2].t,1723000000000+p);
  assert.deepEqual(J.legacy(s),[2,6,7,9,12,14]);
}
assert.equal(s.places[3].t,1724000000000);
assert(J.move(s,0));
assert(slots.save(slots.read(2),s).item);
s=load(2);
assert(J.move(s,12));
assert.equal(s.places[3].t,1724000000000);
const bad=structuredClone(s);
bad.journey.towns[15]=bad.journey.towns[0];
assert(!J.valid(bad));
delete bad.journey.towns[15];bad.journey.here=15;
assert(!J.valid(bad));
s.post.cleared=300;
s.seven.done[0]=s.seven.done[1]=8;
assert.deepEqual(J.legacy(s),[6,7,9,12,14]);
assert(J.move(s,2));
assert.equal(s.places[2].t,1723000000002);
// Large pre-update archives, including endless post-story visits, survive
// the migration, a save and a complete round trip.
s=oldSave(3,1125,225,Array.from({length:226},(_,i)=>i));
assert.equal(J.latest(s),6);
assert.equal(J.legacy(s).length,219);
assert(!J.move(s,226));
const migrated=slots.save(slots.read(3),s).item;
assert(migrated.raw.length<300000);
s=load(3);
for(let p=224;p>=0;p--){
  assert(J.move(s,p));
  assert.equal(s.places[2].t,1723000000000+p);
}
assert.equal(J.latest(s),6);
assert(J.move(s,225));
assert(J.valid(s));
assert.equal(slots.read(1).raw,raw);
assert.equal(slots.read(2).state.post.cleared,70);
console.log('Village persistence passed. Seven towns, mission gates, hosts, budgets, three slots, sparse and 226-town legacy saves.');
