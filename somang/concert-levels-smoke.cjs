// Run with node somang/concert-levels-smoke.cjs. Check every legal set of three pads.
'use strict';
const assert=require('node:assert/strict');
require('./engine.js');
require('./concert-levels.js');
const program=['lwc','llw','wcc','cwl','lcw','wlc','cwl','lcw','wlc'];
assert.equal(ConcertLevels.length,27);
const layouts=new Set();
let attempts=0,chicks=0;
for(const [n,level] of ConcertLevels.entries()){
  const {kind,pads,goals,sleep}=level, label='Board '+(n+1);
  assert.equal(kind,({l:'line',w:'wing',c:'cross'})[program[Math.floor(n/3)][n%3]],label);
  assert(pads.length>=6&&pads.length<=16,label);
  assert(goals.length>=3&&goals.length<=8,label);
  assert(n<4?sleep.length===0:sleep.length>=1&&sleep.length<=4,label);
  const cells=[...pads,...goals,...sleep];
  assert(cells.every(i=>Number.isInteger(i)&&i>=0&&i<49),label);
  assert.equal(new Set(cells).size,cells.length,label);
  const key=[...pads].sort((a,b)=>a-b).join();
  assert(!layouts.has(key),label);
  layouts.add(key);
  const meaningful=new Set();
  let wins=0;
  for(let a=0;a<pads.length;a++)for(let b=a+1;b<pads.length;b++)for(let c=b+1;c<pads.length;c++){
    attempts++;
    const hit=Puzzle.scoreBeat([pads[a],pads[b],pads[c]]);
    if(!goals.every(i=>hit.cells.includes(i)))continue;
    const waking=sleep.filter(i=>hit.cells.includes(i));
    if(waking.length){
      if(hit.kind===kind&&waking.length===1)meaningful.add(waking[0]);
      continue;
    }
    assert.equal(hit.kind,kind,label+' can be completed using a different pattern');
    assert(goals.some(i=>hit.extra.includes(i)),label+' needs a goal in the bonus area');
    assert(goals.some(i=>!hit.extra.includes(i)),label+' needs a goal on a basic beat');
    wins++;
  }
  assert.equal(wins,1,label+' needs exactly one winning triple');
  // Every sleeping chick guards a false solution that would otherwise pass.
  assert.equal(meaningful.size,sleep.length,label+' has an unnecessary blocker');
  chicks+=sleep.length;
}
console.log(ConcertLevels.length+' concert boards, '+attempts+' triples checked, one solution per board and '+chicks+' essential sleeping chicks.');
