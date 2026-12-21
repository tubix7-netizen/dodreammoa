// node somang/concert-smoke.cjs
'use strict';
const assert=require('node:assert/strict');
for(const file of ['engine','haven-data','concert-levels','concert-stage','concert'])require('./'+file+'.js');
const C=HavenConcert,copy=o=>JSON.parse(JSON.stringify(o));
const S={market:{coins:11},embroidery:{thread:2},post:{cleared:177,branch:1}};
const post=copy(S.post);
let s=C.init(S);
assert.deepEqual(s,{cleared:0,guest:-1,encores:0});
assert.equal(C.guest(s),null);
assert(!C.invite(s,0));
assert(!C.complete(S,0,[0,1,2]));
assert(!C.complete(S,1,C.solution(ConcertLevels[1])));
assert(!C.encore(S,{won:true,encore:0}));
const names=new Set();
for(let i=0;i<27;i++){
  const l=ConcertLevels[i],answer=C.solution(l);
  assert.equal(answer.length,3);
  assert(C.judge(l,answer).ok);
  assert(!C.complete(S,i,[answer[1],answer[1],answer[2]]));
  if(i===4){
    const wrong=[7,8,12],r=C.judge(l,wrong);
    assert.equal(r.missing.length,0);assert.equal(r.woke.length,1);
    assert(!r.ok&&!C.complete(S,i,wrong));
  }
  assert(C.complete(S,i,answer));
  assert(!C.complete(S,i,answer));
  assert.equal(s.cleared,i+1);
  assert.equal(S.market.coins,11+75*Math.floor((i+1)/3));
  assert.equal(S.embroidery.thread,2+Math.floor((i+1)/3));
  if(i%3===2){
    const g=C.guest(s);
    assert(g.name&&g.face&&g.title&&g.cheer&&g.kind===l.kind);
    names.add(g.name);
    assert(!C.invite(s,g.i+1));
    assert.equal(g.i,Math.floor(i/3));
  }
  const old=copy(s);
  s=C.init(S);assert.deepEqual(s,old);
}
assert.equal(names.size,9);
const base=copy(S);
for(let i=0;i<9;i++){
  assert(C.invite(s,i));
  assert(!C.encore(S,{won:false,encore:i}));
  assert(!C.encore(S,{won:true,encore:i+1}));
  assert(!C.encore(S,{won:true}));
  const first=C.encore(S,{won:true,encore:i});
  assert(first.first);assert.equal(first.final,i===8);assert.equal(C.golden(s),i===8);
  assert(!C.encore(S,{harvested:true,encore:i}).first);
}
assert.equal(s.encores,511);
assert.equal(S.market.coins,base.market.coins+90);
assert.equal(S.embroidery.thread,base.embroidery.thread+9);
assert.deepEqual(S.post,post);
assert.deepEqual(C.init(copy(S)),s);
for(const bad of [-1,28,Infinity,1.5,'9',false,null]){
  assert.deepEqual(C.init({concert:{cleared:bad,guest:1,encores:288}}),{cleared:0,guest:-1,encores:0});
}
assert.deepEqual(C.init({concert:{cleared:5,guest:2,encores:511}}),{cleared:5,guest:0,encores:1});
const weights=Array.from({length:49},(_,i)=>1+i%9);
for(const kind of ['wing','cross','line']){
  const marks=[];
  while(marks.length<3){
    const choice=C.suggest(marks,weights,kind);
    assert(choice>=0&&!marks.includes(choice));
    marks.push(choice);
  }
  assert.equal(Puzzle.scoreBeat(marks).kind,kind);
}
console.log('All 9 concerts, encore rewards, locked stages, invalid save data, replay and requested shape hints passed.');
