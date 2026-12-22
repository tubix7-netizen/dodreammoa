// node somang/toolbox-smoke.cjs
// 도구 상자: story tools arrive one by one, a draw never repeats a tool or
// gives one the bag cannot use, two tools go along at first and never more
// than three, and the tool a letter teaches is always packed.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({HavenWork:{toolInfo:{names:{},tips:{},prices:{hammer:1,pin:1,cross:2,magnet:2,bomb:2,shuffle:1,brush:2,clock:3,wand:3}}}});
for(const f of ['pace.js','upgrades.js','luck.js','toolbox.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),env,{filename:f});
const {HavenToolbox:T}=env,list=a=>Array.from(a);
const S={post:{cleared:0},market:{coins:0},trail:[]};T.init(S);
const stage=n=>({post:{n}});
assert.deepEqual(list(T.owned(S)),[]);assert(!T.asks(S,stage(0)));
for(const [n,k,count] of [[2,'hammer',1],[4,'pin',2],[6,'cross',3],[8,'magnet',4]]){
  S.post.cleared=n;
  assert.equal(T.owned(S).length,count);assert(T.asks(S,stage(n)),'the new tool is shown');
  assert(T.packed(S,stage(n)).includes(k),'a letter teaches with its own tool');
  assert(T.packed(S,stage(n)).length===Math.min(2,count));
  T.see(S);
  if(count>2){assert(T.asks(S,stage(n)));for(const other of T.owned(S))T.toggle(S,other,stage(n));assert(T.packed(S,stage(n)).includes(k),'and it cannot be left behind')}
}
S.post.cleared=9;assert.equal(T.slots(S),2);
assert(T.toggle(S,'hammer'));assert(T.toggle(S,'magnet'));assert.deepEqual(list(T.packed(S)).sort(),['hammer','magnet']);
assert(T.toggle(S,'pin'));assert.deepEqual(list(T.packed(S)).sort(),['magnet','pin'],'the oldest pick gives way');
assert(!T.toggle(S,'wand'),'cannot pack what is not owned');
// Draws: paid, sometimes empty, never repeated, never too big for the bag.
assert.equal(T.draw(S,.5,0),null,'no coins, no draw');assert.equal(S.market.coins,0);
S.res={wood:0};S.market.coins=120;assert.equal(T.chance(S),T.BASE);const dud=T.draw(S,0,.999);
assert.equal(dud.miss.res,'wood');assert.equal(S.res.wood,dud.miss.n);assert.equal(S.market.coins,0,'an empty capsule costs as much');assert.equal(T.box(S).own.length,0);assert(T.chance(S)>T.BASE,'the next one is likelier');
{let n=0;const s2=JSON.parse(JSON.stringify(S));s2.market.coins=9e5;s2.toolbox.miss=0;while(T.draw(s2,0,.9999).miss)n++;assert(n>=2&&n<=5,'an end to bad luck '+n);assert.equal(T.chance(s2),T.BASE,'and it starts over')}
S.market.coins=120;const first=T.draw(S,.99,0);assert(['bomb','shuffle','brush'].includes(first));assert.equal(S.market.coins,0);
assert.equal(T.ticket(S,1),1);T.draw(S,0,0);assert.equal(T.box(S).tickets,0,'a ticket pays');
S.market.coins=5000;T.draw(S,.3,0);
assert.equal(T.ready(S).length,0);assert.equal(T.draw(S,.3,0),null,'three-charge tools wait for the bag');assert.equal(S.market.coins,5000-400);
// Past the magnet nothing comes from the story, however many letters are read.
{const far={post:{cleared:500},market:{coins:0},trail:[]};T.init(far);assert.deepEqual(list(T.owned(far)),['hammer','pin','cross','magnet'])}
S.upgrades={tools:1};assert.equal(T.slots(S),3);
T.draw(S,.9,0);T.draw(S,.1,0);assert.equal(T.left(S).length,0);assert.equal(new Set(T.owned(S)).size,9);
assert.equal(T.ticket(S,1),0,'no tickets once everything is found');assert.equal(T.draw(S),null);
S.upgrades={tools:6};assert.equal(T.slots(S),3,'never more than three');assert.equal(T.packed(S).length,3);
// Saved nonsense is cleaned up; an old village is not greeted with old tools.
const old={post:{cleared:60},market:{coins:0},trail:[],toolbox:{own:['bomb','bomb','hammer','x'],set:['x','magnet'],tickets:-4}};
T.init(old);assert.deepEqual(list(T.box(old).own),['bomb']);assert.equal(T.box(old).tickets,0);assert.equal(T.fresh(old).length,0);assert.equal(T.packed(old)[0],'magnet');
console.log('toolbox smoke: ok');
