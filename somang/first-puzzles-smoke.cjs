// node somang/first-puzzles-smoke.cjs
// Check the live lessons on top of the seeded generator tested by island-levels-smoke.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const id of ['engine','haven-data','fire-path','cloud-sea','island-levels','campaign','volume-1']){
  require('./'+id+'.js');
}
const source=fs.readFileSync(path.join(__dirname,'haven-work.js'),'utf8');
const stub={addEventListener(){}};
new Function('document','matchMedia',source.replace('globalThis.HavenWork={start,challenges,prepareStage}',
  'globalThis.HavenWork={prepareStage,kitFor,newTask,applyWave,taskWon,finishAction,recommend,priority,deliver}'))(
    {getElementById:()=>stub,addEventListener(){}},()=>({matches:true}));
const W=HavenWork;
function make(n,branch=0,help=0){
  const chapter=Math.floor(n/5),step=n%5,letter=Campaign.read(chapter,step,branch);
  const raw=IslandLevels.make(chapter,step,branch,letter.theme,letter.res);
  return {...raw,name:letter.title,id:36+n,moves:raw.moves+help,post:{letter,n,step,branch,help}};
}
for(let n=0;n<15;n++)for(let branch=0;branch<=(n%5<2?0:1);branch++){
  const raw=make(n,branch),s=W.storyStage(raw);
  assert.equal(s.moves+3,W.storyStage(make(n,branch,3)).moves);
  assert.equal(s.post.branch,branch);
  if(n<10)assert.equal(s.goals.length,n<3?1:2);
  else assert.deepEqual(s,W.prepareStage(raw,raw.id));
  const fields=['ice','thick','rockets','clouds','mail'].flatMap(k=>s[k]||[]);
  assert.equal(new Set(fields).size,fields.length);
  if(n%5>=2)assert.equal(!!s.rockets,!branch);
  for(const kit of [W.kitFor(s),W.kitFor(null,{post:{cleared:n}})]){
    assert.deepEqual(kit.tools,['hammer','pin','cross','magnet'].slice(0,Math.floor(n/2)).concat(n>=10?['bomb']:[],n>=12?['shuffle']:[],n>=14?['brush']:[],n>=17?['clock']:[],n>=20?['wand']:[]));
    assert.equal(kit.drum,n>=3);
    assert.equal(kit.thread,n>=5);
  }
}
globalThis.SomangPace={veteran:s=>s.veteran};
const intro=W.storyStage(make(0));
assert.equal(W.kitFor(intro,{veteran:true}).tools.length,9);
assert.equal(W.kitFor(null,{veteran:true}).thread,true);
assert.equal(intro.rockets.length,16);
let seed=613;
Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
for(let i=0;i<100;i++){
  const board=Puzzle.prime(Puzzle.create(6),intro.id),task=W.newTask(intro,board);
  const res=Puzzle.resolve(board,16,17,6,task.rockets);
  assert.equal(res.steps[0].rockets.length,16);
  assert(res.steps[0].removed.length>=35);
  const {RES}=HavenData;
  for(const wave of res.steps)W.applyWave(task,wave,RES,true);
  assert(!W.taskWon(task),'An opening cascade cannot end the story');
  assert.equal(W.finishAction(task,res.board,res,RES),4);
  assert.equal(task.path.cleared,0);
  let grid=res.board;
  // A pin rearranges targets without striking one. A hammer can untie one
  // group, even if it starts a chain reaction. Neither gives extra moves.
  if(i===0){
    const test=structuredClone(task),cell=test.path.cells[0];
    assert.equal(W.finishAction(test,grid,null,RES),0);
    assert.equal(test.path.cleared,0);
    assert.equal(test.path.fresh,false);
    assert.equal(test.path.cells[0],cell);
    // A distant pin must seek an unclaimed ribbon ahead of a plain power-up.
    const other=cell<24?48:0,near=other===48?47:1;
    const pinned=grid.map((tile,i)=>({...tile,p:i===other?'butterfly':i===24&&i!==cell?'bomb':''}));
    const seek=Puzzle.preview(pinned,other,near,6,test.rockets,W.priority(test,RES));
    assert(seek.fired.find(v=>v.p==='butterfly').targets.includes(cell));
    const hit=Puzzle.use(grid,cell,'hammer',6,test.rockets,W.priority(test,RES));
    for(const wave of hit.steps)W.applyWave(test,wave,RES,false);
    assert.equal(W.finishAction(test,hit.board,hit,RES),0);
    assert.equal(test.path.cleared,1);
    assert(!W.taskWon(test));
  }
  for(let j=1;j<=4;j++){
    assert(!W.taskWon(task));
    const {a,b}=W.recommend(task,grid,RES);
    const move=Puzzle.resolve(grid,a,b,6,task.rockets,W.priority(task,RES));
    for(const wave of move.steps)W.applyWave(task,wave,RES,true);
    grid=move.board;W.deliver(task,grid);
    assert.equal(W.finishAction(task,grid,move,RES),0);
    assert.equal(task.path.cleared,j);
  }
  assert(W.taskWon(task));
}
console.log('Two tutorial chapters, both branches, tool unlocks, returning saves and 100 five-swap openings and pin and hammer ribbons passed.');

// A cross-shaped bell cannot be rung diagonally or by wrapping over a row.
// A blossom can be watered anywhere in its column. One cascade still only
// releases the current group, and a pin without an explosion cannot score.
const grid=Puzzle.create(6);
for(const [n,kind,cell,hit,miss] of [[2,'bell',24,23,16],[2,'bell',20,27,21],
  [3,'ribbon',24,24,17],[4,'bloom',45,3,44]]){
  const task=W.newTask(W.storyStage(make(n)),grid);
  for(const k in task.left)task.left[k]=0;
  const p=task.path;assert.equal(p.kind,kind);
  p.active=true;p.row=1;p.cells=[cell];p.rows[0]=1;p.total=p.rows.reduce((a,b)=>a+b);
  const wrong=structuredClone(task);
  W.finishAction(wrong,grid,{steps:[{removed:[miss],made:[]}]},HavenData.RES);
  assert.equal(wrong.path.cleared,0);
  const hitStep={removed:[],made:[hit]};
  W.finishAction(task,grid,{steps:[hitStep,hitStep]},HavenData.RES);
  assert.equal(p.cleared,1);assert.equal(p.row,2);
  assert(!W.taskWon(task));
}
console.log('Ribbons, bell neighbours, flower columns and cascade boundaries passed.');
