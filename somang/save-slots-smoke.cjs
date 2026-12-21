// node somang/save-slots-smoke.cjs
'use strict';
const assert=require('node:assert/strict');
require('./save-slots.js');
const root='somang.haven.v1',db=new Map();
let reject=false;
const storage={
 getItem:k=>db.get(k)??null,
 setItem:(k,v)=>{if(reject)throw Error('quota');db.set(k,v)}
};
const create=()=>HavenSlots.create(s=>s?.v===1&&s?.places?.length===41,()=>storage);
const state=n=>({v:1,created:1700000000000,places:Array(41).fill(null),post:{cleared:n,archive:[{chapter:1,branch:1}]},
 market:{coins:n*100},sound:n%2===0,stats:{works:n+1}});
let slots=create();
assert.equal(slots.selected(),1);
assert.deepEqual(slots.list().map(i=>i.status),['empty','empty','empty']);
db.set(root,JSON.stringify(state(17)));
const old=slots.read(1);
assert.equal(old.legacy,true);
assert.equal(old.time,1700000000000);
assert.equal(slots.select(old),'');
const imported=slots.save(old,old.state);
assert.equal(slots.check(imported.item),'');
assert.deepEqual(slots.read(1).state,state(17));
assert.equal(db.get(root),JSON.stringify(state(17)));
db.set(root,JSON.stringify(state(13))); // old code can still write here
assert.deepEqual(slots.read(1).state,state(17));
for(const id of [2,3]){
 const item=slots.read(id);
 assert.equal(slots.select(item),'');
 assert.equal(create().selected(),id);
 const wrote=slots.save(item,state(id));
 assert(wrote.item.time>=1700000000000);
 assert.equal(slots.save(item,state(11)).error,'changed');
 assert.equal(slots.reset(item).error,'changed');
 assert.deepEqual(create().read(id).state,state(id));
}
slots=create();
assert.deepEqual(slots.list().map(i=>i.state.post.cleared),[17,2,3]);
const tab=slots.read(1),other=slots.read(1);
const later=slots.save(tab,state(18)).item;
assert(later.time>tab.time);
assert.equal(slots.save(other,state(16)).error,'changed');
assert.equal(slots.reset(other).error,'changed');
assert.equal(slots.select(other),'changed');
assert.equal(slots.selected(),3);
assert.deepEqual(slots.read(1).state,state(18));
assert.equal(slots.reset(later).item.status,'empty');
assert.equal(slots.save(later,state(18)).error,'changed');
db.set(root,JSON.stringify(state(91)));
assert.equal(create().read(1).status,'empty','A cleared slot must never re-import an old tab');
assert.deepEqual(slots.list().map(i=>i.state?.post.cleared),[undefined,2,3]);
assert(slots.save(slots.read(1),state(0)).item);
assert(slots.reset(slots.read(2)).item);
assert.deepEqual(create().list().map(i=>i.state?.post.cleared),[0,undefined,3]);
const third=slots.read(3);
reject=true;
assert.equal(slots.save(third,state(42)).error,'blocked');
assert.equal(slots.reset(third).error,'blocked');
assert.equal(slots.select(slots.read(2)),'blocked');
assert.deepEqual(create().read(3).state,state(3));
reject=false;
assert(slots.save(third,state(5)).item);
assert(slots.reset(slots.read(3)).item);
assert.equal(slots.read(3).status,'empty');
db.set(root+'.slot2','{"broken":');
const locked=slots.read(2);
assert.equal(locked.status,'protected');
assert.equal(slots.select(locked),'protected');
assert.equal(slots.save(locked,state(7)).error,'protected');
assert.equal(db.get(root+'.slot2'),'{"broken":');
assert.equal(slots.reset(locked).item.status,'empty');
for(const invalid of [0,4,'1',NaN,null])assert.equal(slots.read(invalid).status,'blocked');
db.set(root+'.current','46');
assert.equal(slots.selected(),1);
const blocked=HavenSlots.create(()=>true,()=>{throw Error('denied')});
assert.equal(blocked.selected(),1);
assert(blocked.list().every(row=>row.status==='blocked'));
console.log('3 independent villages, legacy import, selection, timestamps, stale tabs, reset, damaged saves and unavailable storage passed.');
