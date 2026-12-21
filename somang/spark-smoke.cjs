// Run with node somang/spark-smoke.cjs. All boards and drops are deterministic.
'use strict';
const assert=require('node:assert/strict');
require('./engine.js');
const P=globalThis.Puzzle;
let seed=7357;
Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);

const cells=Array.from({length:49},(_,i)=>i);
const x=i=>i%7,y=i=>Math.floor(i/7);
const fixture=(color5=[],powers={})=>cells.map(i=>({id:i+1,c:color5.includes(i)?5:(x(i)+y(i))%5,p:powers[i]||''}));
const powersMade=s=>s.made.map(i=>s.after.find(t=>t.id===s.before[i].id).p);
function stable(board,colors){
  assert.equal(new Set(board.map(t=>t.id)).size,49);
  const same=(...ids)=>ids.every(i=>board[i].p!=='rainbow'&&board[i].c===board[ids[0]].c);
  for(const i of cells){
    assert(board[i].c>=0&&board[i].c<colors);
    if(x(i)<5)assert(!same(i,i+1,i+2));
    if(y(i)<5)assert(!same(i,i+7,i+14));
    if(x(i)<6&&y(i)<6)assert(!same(i,i+1,i+7,i+8));
  }
  assert(P.moves(board).length>0);
}
function checked(board,a,b,targets,rockets){
  const original=JSON.stringify(board),start=seed;
  const preview=P.preview(board,a,b,6,rockets,targets);
  assert.equal(seed,start);
  const result=P.resolve(board,a,b,6,rockets,targets);
  const first=result.steps[0];
  assert.equal(JSON.stringify(board),original);
  assert.deepEqual(first.removed,[...preview.hit]);
  assert.deepEqual(first.made,[...preview.upgrades.keys()]);
  assert.deepEqual(first.fired,preview.fired);
  assert.deepEqual(first.rockets,preview.rockets);
  assert.deepEqual(first.duet,preview.duet||undefined);
  assert.equal(new Set(first.fired.map(f=>f.i)).size,first.fired.length);
  return first;
}

// A square alone is a legal swap and upgrades the moved piece exactly once.
// Existing four-, five- and T-shaped line rewards take precedence.
const box=fixture([0,1,7,9]);
assert(P.moves(box).some(m=>m.a===8&&m.b===9&&m.score>3));
const square=checked(box,9,8);
assert.deepEqual(square.made,[8]);
assert.deepEqual(powersMade(square),['butterfly']);
assert.deepEqual(new Set(square.removed),new Set([0,1,7]));
assert.deepEqual(square.fired,[]);
for(const [indices,a,b,kind] of [
  [[14,16,17,22,23,8],8,15,'row'],
  [[14,15,17,18,23,24,9],9,16,'rainbow'],
  [[14,16,21,22,29,8],8,15,'bomb']
]){
  assert.deepEqual(powersMade(checked(fixture(indices),a,b)),[kind]);
}
const protectedBox=checked(fixture([0,1,7,9],{0:'row'}),9,8);
assert.deepEqual(powersMade(protectedBox),['butterfly']);
assert(!protectedBox.removed.includes(8));

// Steer a butterfly beside normal tiles. Skip occupied, duplicate, invalid,
// and already-cleared cells. The second flight waits for the first rocket.
const wing=fixture([],{23:'butterfly'}),fuse=new Set([0]);
const flight=checked(wing,23,24,[24,-1,99,0,0,1,7,48],fuse);
assert.deepEqual(flight.fired,[{i:24,p:'butterfly',targets:[0,48]}]);
assert.deepEqual(flight.rockets,[0]);
assert.deepEqual([...fuse],[0]);
assert.deepEqual(new Set(flight.removed),new Set([...P.beatCells(24),0,1,7,48]));
let calls=0;
const target=(board,earlier)=>{
  assert.equal(board[24].p,'butterfly');
  assert.equal(earlier.length,0);
  calls++;
  return [8,10];
};
assert.deepEqual(P.preview(wing,24,23,6,null,target).fired[0].targets,[8,10]);
assert.equal(calls,1);
P.preview(box,9,8,6,null,target);
assert.equal(calls,1);
const prism=fixture([],{23:'prism'});
assert.deepEqual(new Set(checked(prism,23,24).removed),new Set(cells.filter(i=>Math.abs(x(i)-3)===Math.abs(y(i)-3))));
for(const kind of ['row','col','bomb','prism']){
  const step=checked(fixture([],{23:'butterfly',24:kind}),23,24,[0,48,1,47]);
  assert.equal(step.duet.transforms.length,2);
  for(const {i,p} of step.duet.transforms){
    assert.equal(p,kind);
    assert(step.fired.some(f=>f.i===i&&f.p===kind));
  }
}
const twins=checked(fixture([],{23:'butterfly',24:'butterfly'}),23,24);
assert.equal(new Set(twins.fired.flatMap(f=>f.targets)).size,6);
for(const kind of ['row','col','bomb','prism']){
  const step=checked(fixture([],{23:'prism',24:kind}),23,24);
  assert(step.duet.title);
  for(const i of cells){
    const dx=Math.abs(x(i)-3),dy=Math.abs(y(i)-3);
    if(kind==='bomb'?Math.abs(dx-dy)<=1:dx===dy||!dx||!dy)assert(step.removed.includes(i));
  }
}
for(const kind of ['prism','butterfly']){
  const step=checked(fixture([],{23:kind,24:'rainbow'}),23,24);
  assert(step.duet.rainbow&&step.duet.transforms.length>0);
  assert.equal(step.fired.filter(f=>f.p===kind).length,step.duet.transforms.length+1);
}
const magnets=fixture([0,3,5,11],{3:'rainbow',5:'row'});
assert.equal(P.use(magnets,3,'magnet',6),null);
// Rainbow is excluded by color but may still activate via another power.
const pull=P.use(magnets,0,'magnet',6).steps[0];
assert(pull.fired.some(f=>f.p==='row')&&pull.fired.some(f=>f.p==='rainbow'));
const pure=P.use(fixture([0,3,5,11],{3:'rainbow'}),0,'magnet',6).steps[0];
assert.deepEqual(pure.removed,[0,5,11]);

// A prism may appear only on wave three of a swap, at most once. Tools
// and drum cascades can still produce ordinary matched special pieces.
let prisms=0,toolChains=0,laterFlights=0;
for(let n=3;n<=7;n++){
  let board=P.create(n);
  for(let k=0;k<100;k++){
    stable(board,n);
    const m=P.moves(board)[0],swap=k%4!==0;
    const aim=(_board,earlier)=>{if(earlier.length)laterFlights++;return [0,48]};
    const result=swap?P.resolve(board,m.a,m.b,n,null,aim)
      :k%8?P.drum(board,[9,24,39],n,null,aim):P.use(board,24,'cross',n,null,aim);
    if(!swap&&result.steps.length>=3)toolChains++;
    for(const [depth,step] of result.steps.entries()){
      const count=powersMade(step).filter(p=>p==='prism').length;
      if(count){assert(swap);assert.equal(depth,2);assert.equal(count,1);prisms++}
      assert.equal(step.removed.length,new Set(step.removed).size);
      assert(step.made.every(i=>!step.removed.includes(i)&&!step.before[i].p));
    }
    board=k%10===0?P.use(result.board,0,'shuffle',n).board:result.board;
  }
}
assert(prisms&&toolChains&&laterFlights);
console.log('Square matches, butterfly targets, prism cascades, duets, color magnet and 500 seeded turns passed.');
