// node somang/thread-smoke.cjs
'use strict';
const assert=require('node:assert/strict');
for(const mod of ['engine','cloud-sea','campaign',...Array.from({length:6},(_,i)=>'volume-'+(i+1)),
  'island-letters','island-levels','star-thread','keepsakes-1','keepsakes-2','keepsakes-3','island-post']){
  require('./'+mod+'.js');
}
const T=StarThread,tiles=Puzzle.prime(Puzzle.create(6),36);
const stage=IslandPost.current({cleared:0,tries:0});
const start=T.board(stage,tiles);
const opener=Puzzle.resolve(tiles,16,17,6,new Set(stage.rockets));
assert(T.turn(start,opener.steps,true).bonus);
assert(start.done);
assert.equal(T.turn(start,opener.steps,true),undefined);
const wave=(...removed)=>({removed,made:[]});
for(let order=0;order<=1;order++){
  let p=T.board(null,tiles);
  const [a,b]=order?[...p.cells].reverse():p.cells;
  assert.deepEqual(T.turn(p,[wave(a),wave(b)],true),{from:a,to:b,bonus:true,wave:1});
  p=T.board(null,tiles);
  assert.equal(T.turn(p,[wave(a),wave(a)],true).bonus,false);
  assert.equal(p.left,2);
  T.turn(p,[wave(a),wave()],false);
  assert.equal(p.left,2);
  T.turn(p,[wave(a),wave()],true);
  assert.equal(p.left,1);
  assert(T.turn(p,[wave(),{made:[b],removed:[]}],true).bonus);
  p=T.board(null,tiles);
  T.turn(p,[wave(a)],false);
  T.turn(p,[wave()],true);
  T.turn(p,[wave()],true);
  assert.equal(p.first,-1);
  assert.equal(p.left,0);
  assert(!T.turn(p,[wave(b)],true).bonus);
  assert(T.turn(p,[wave(a)],false).bonus);
}
// Two legal, well-separated cells on every campaign path and the first 200 endless levels.
let boards=0;
for(let n=0;n<1280;n++)for(let branch=0;branch<=(n%5>=2?1:0);branch++){
  const s=IslandPost.current({cleared:n,branch,tries:0,ending:true});
  const grid=Puzzle.prime(tiles.map(t=>({...t,p:''})),s.id);
  const task={ice:[],letters:new Set((s.mail||[]).map(i=>grid[i].id)),rockets:new Set(s.rockets||[]),sky:{clouds:new Set(s.clouds||[])}};
  for(const i of s.ice||[])task.ice[i]=1;
  const p=T.board(s,grid,task),[a,b]=p.cells;
  assert.equal(p.branch,n%5<2?-1:branch);
  assert(a>=0&&a<49&&b>=0&&b<49);
  assert(Math.abs(a%7-b%7)+Math.abs((a/7|0)-(b/7|0))>=5);
  boards++;
}
const S={res:{wood:1},market:{coins:2},stats:{gathered:3},post:{cleared:0}};
IslandPost.init(S);
let e=T.init(S);
assert.equal(T.collect(S,{thread:true,won:false},'wood'), '');
assert.equal(e.thread,0);
T.collect(S,{thread:true,harvested:true},'wood');
assert.equal(e.thread,1);
assert.equal(T.stitch(S,0),false);
const all=new Set();
for(let i=0;i<216;i++){
  const record={chapter:i,branch:i%2,marks:[1,2,3,2,1]},id=i*2+record.branch;
  S.post.archive.push(record);
  const [title,a,b]=SomangKeepsakes[1+(i/36|0)][i%36];
  const l=Campaign.read(i,4,record.branch);
  assert.equal(title,l.island);
  assert(a&&b&&a!==b);
  for(const text of [a,b]){
    assert(!/[<>|{}~]/.test(text)&&text.length>=22);
    all.add(text);
  }
  if(i===0){
    assert.equal(T.stitch(S,1),false);
    assert.equal(T.stitch(S,432),false);
    assert.equal(T.pin(S,0),false);
    assert(T.stitch(S,0));assert.equal(e.thread,0);
    assert.equal(e.pinned,0);
    assert(!T.stitch(S,1));
    T.collect(S,{won:true,thread:true},'wood');
    assert.equal(S.market.coins,4);
    assert.equal(e.thread,1);
    T.collect(S,{won:false,thread:true},'wood');
    assert.equal(S.market.coins,4);
    assert.equal(e.thread,1);
    e.thread=3;
  }else{
    assert(!T.stitch(S,id^1));
    e.thread=6;
    assert(T.stitch(S,id));
  }
  assert.equal(e.thread,3);
  assert(!T.stitch(S,id));
  assert.equal(e.thread,3);
  assert(T.stitch(S,id^1));
  assert.equal(e.thread,0);
  assert(T.panel(S,i,l).includes(a)&&T.panel(S,i,l).includes(b));
  assert.deepEqual(record,{chapter:i,branch:i%2,marks:[1,2,3,2,1]});
}
assert.equal(all.size,432);
assert(T.pin(S,1));
T.collect(S,{harvested:true},'wood',()=> '나무');
assert.equal(S.res.wood,6);assert.equal(S.stats.gathered,8);assert.equal(S.market.coins,4);
assert.equal(T.collect(S,{won:false},'wood'),'');
assert.equal(S.res.wood,6);
assert.deepEqual(T.init(JSON.parse(JSON.stringify(S))),e);
assert(T.pin(S,1));assert.equal(e.pinned,-1);
assert(!T.stitch(S,432));
S.embroidery={thread:-4,stitched:[1,2,3,3,'bad',500],pinned:500};
assert.deepEqual(T.init(S),{thread:0,stitched:[2,3],pinned:-1});
console.log(boards+' star pairs, move deadlines, tool links, 432 distinct epilogues, rewards, pinning and reload passed.');
for(const branch of [-1,0,1]){
  for(const meter of [4,7,8])for(const charge of [0,1,2]){
    const pair={branch},kit={charge},link={bonus:true};
    assert.equal(T.charge(pair,null,kit,meter,8),meter);
    const final=T.charge(pair,link,kit,meter,8);
    assert.equal(final,branch===0?Math.min(8,meter+2):meter);
    assert.equal(T.charge(pair,link,kit,final,8),final);
    assert.equal(kit.charge,branch===1?Math.min(2,charge+1):charge);
  }
}
console.log('Reply-specific charges, caps and single-use bonuses passed.');
