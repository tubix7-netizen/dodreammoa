// node somang/tools-smoke.cjs
// The newer tools on the puzzle engine: the firecracker box clears nine
// cells, the brush always paints a match, and the pinwheel keeps every piece.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({});
vm.runInContext('let seed=77;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)',env);
vm.runInContext(fs.readFileSync(path.join(__dirname,'engine.js'),'utf8'),env);
const {Puzzle}=env,N=7;
for(let game=0;game<60;game++){
  const board=Puzzle.create(6),ids=Array.from(board,t=>t.id).sort((a,b)=>a-b);
  for(const i of [0,6,24,42,48,3,21]){
    const x=i%N,y=Math.floor(i/N);
    const boom=Puzzle.use(board,i,'bomb',6);
    const near=board.map((_,j)=>j).filter(j=>Math.abs(j%N-x)<=1&&Math.abs(Math.floor(j/N)-y)<=1);
    for(const j of near)assert(boom.steps[0].removed.includes(j),'the box reaches cell '+j);
    const cells=Puzzle.brushCells(i);
    assert(cells.length===5&&cells.includes(i)&&cells.every(j=>j>=0&&j<49));
    const paint=Puzzle.brush(board,i,6);
    assert(paint&&paint.steps.length,'the paint makes a match in every corner');
    const touched=[...paint.steps[0].removed,...paint.steps[0].made];
    assert(cells.every(j=>touched.includes(j)));
    assert.equal(paint.board.length,49);
  }
  const mixed=Puzzle.use(board,0,'shuffle',6);
  assert.deepEqual([...mixed.board].map(t=>t.id).sort((a,b)=>a-b),ids);
  assert.equal(mixed.steps.length,0);
}
const rainbow=Puzzle.create(6);rainbow[24]={...rainbow[24],p:'rainbow'};
assert.equal(Puzzle.brush(rainbow,24,6),null);
console.log('tools smoke: ok');
