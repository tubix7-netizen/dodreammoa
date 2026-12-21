// node somang/beat-smoke.cjs
'use strict';
const assert=require('node:assert/strict');
require('./engine.js');
const P=Puzzle, cells=Array.from({length:49},(_,i)=>i);
const row=i=>Math.floor(i/7), col=i=>i%7;
const near=(a,b)=>Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b))<=1;
const titles={line:'번개길',cross:'별똥별',wing:'나비날개',free:'세 박자'};
const counts={line:0,cross:0,wing:0,free:0};
let seed=20261221;
Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const plain=P.create(6);
for(const invalid of [null,0,[],[1,2],[1,2,3,4],[1,2,1],[1,2,49],[-1,2,3],[1,2,.5],['1',2,3],[1,,3]]){
  assert.equal(P.scoreBeat(invalid),null);
  assert.equal(P.previewBeat(plain,invalid),null);
  assert.equal(P.drum(plain,invalid),null);
}

// Independent geometry from a bounding box and collinearity of the three points.
for(let a=0;a<47;a++)for(let b=a+1;b<48;b++)for(let c=b+1;c<49;c++){
  const marks=[a,b,c], xs=marks.map(col), ys=marks.map(row);
  const w=Math.max(...xs)-Math.min(...xs),h=ys[2]-ys[0];
  const diagonal=w===h&&(col(c)-col(a))*(row(b)-row(a))===(col(b)-col(a))*h;
  const corners=cells.filter(i=>[Math.min(...xs),Math.max(...xs)].includes(col(i))&&[ys[0],ys[2]].includes(row(i)));
  const kind=!w||!h?'line':diagonal?'cross':marks.every(i=>corners.includes(i))?'wing':'free';
  counts[kind]++;
  const fourth=corners.find(i=>!marks.includes(i));
  const base=cells.filter(i=>marks.some(j=>near(i,j)));
  const extra=cells.filter(i=>{
    if(base.includes(i))return false;
    if(kind==='line')return w?row(i)===row(a):col(i)===col(a);
    if(kind==='cross')return Math.abs(row(i)-row(b))===Math.abs(col(i)-col(b));
    return kind==='wing'&&near(i,fourth);
  });
  const s=P.scoreBeat(marks);
  assert.equal(s.kind,kind);
  assert.equal(s.title,titles[kind]);
  assert.equal(s.cells.length,base.length+extra.length);
  assert.deepEqual(new Set(s.cells),new Set([...base,...extra]));
  assert.deepEqual(new Set(s.extra),new Set(extra));
  assert.deepEqual(P.previewBeat(plain,marks,6).hit,new Set(s.cells));
  for(const tap of [marks,[b,c,a],[c,a,b],[a,c,b],[b,a,c],[c,b,a]]){
    const t=P.scoreBeat(Object.freeze(tap));
    assert.equal(t.kind,kind);
    assert.equal(t.focus,kind==='free'?tap[1]:kind==='wing'?fourth:b);
    assert.deepEqual(t.cells,s.cells);
  }
}
assert.deepEqual(counts,{line:490,cross:210,wing:1764,free:15960});
assert.deepEqual(P.scoreBeat([1,3,5]).extra,[]); // no second hit on a covered cell

// Each shape can ignite a rocket just beyond the initial footprint.
// Preview includes that chain, powers and seeker targets but no hidden drops.
let cascades=0;
for(const marks of [[14,15,16],[0,24,48],[0,6,42],[2,31,33]]){
  const s=P.scoreBeat(marks);
  const target=s.kind==='free'?s.cells[0]:s.extra[0];
  assert(Number.isInteger(target));
  for(let k=0;k<48;k++){
    const powers=['row','col','bomb','butterfly','prism','rainbow'];
    const grid=Object.freeze(P.create(6).map((tile,i)=>Object.freeze({
      ...tile,p:i===target?powers[k%6]:i%11===0?'butterfly':''
    })));
    const fuses=[...new Set([target,...P.beatCells(target),7,23])],rockets=new Set(fuses);
    const aim=()=>[48,0,23,6,2,16,42];
    const start=seed;
    const p=P.previewBeat(grid,marks,6,rockets,aim);
    assert.equal(start,seed);
    assert.equal(p.swapped,grid);
    const run=P.drum(grid,marks,6,rockets,aim);
    const first=run.steps[0];
    cascades+=Number(run.steps.length>1);
    assert.deepEqual([...p.hit],first.removed);
    assert.deepEqual(p.fired,first.fired);
    assert.deepEqual(p.rockets,first.rockets);
    assert.deepEqual([...p.upgrades.keys()],first.made);
    assert.equal(p.duet,null);
    assert(p.rockets.includes(target));
    assert(p.fired.some(f=>f.i===target));
    const launched=run.steps.flatMap(t=>t.rockets);
    assert.equal(launched.length,new Set(launched).size);
    assert.deepEqual([...rockets],fuses);
    for(const step of run.steps){
      assert.equal(new Set(step.removed).size,step.removed.length);
      assert.equal(new Set(step.fired.map(f=>f.i)).size,step.fired.length);
      assert.equal(new Set(step.after.map(t=>t.id)).size,49);
    }
  }
}
assert(cascades>0);
console.log('18,424 drum triples, all tap orders, 192 live previews, rockets and '+cascades+' cascades passed.');
