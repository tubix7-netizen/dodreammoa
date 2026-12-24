// node somang/campaign-smoke.cjs
// Exercise actual campaign state transitions with scripted puzzle results.
// island-levels-smoke.cjs separately plays the generated puzzle boards.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const stub={addEventListener(){}};
let click;
globalThis.document={
  getElementById:()=>stub,
  addEventListener(type,fn){if(type==='click')click=fn}
};
globalThis.matchMedia=()=>({matches:true});
for(const script of ['haven-data','luck','engine','fire-path','cloud-sea','campaign',
  ...Array.from({length:6},(_,i)=>'volume-'+(i+1)),
  'island-letters','island-levels','star-thread','keepsakes-1','keepsakes-2','keepsakes-3','story-moments','island-post','sky-art','blueprints','haven-work']){
  require('./'+script+'.js');
}
const C=Campaign,P=IslandPost,B=Blueprints;
const copy=o=>JSON.parse(JSON.stringify(o));
const materials=HavenData.RES.map(r=>r.id);
assert.equal(C.length,1080);
assert.equal(C.books.length,6);
assert.equal(C.subjects.length,6);
const names=new Set(),addresses=new Set();
for(const pages of SomangVolumes.slice(1))assert.equal(pages.length,36);
for(let j=0;j<216;j++){
  let variants=0;
  for(let k=0;k<5;k++){
    const a=C.read(j,k,0),b=C.read(j,k,1);
    names.add(a.island);
    addresses.add(a.island+'|'+a.title);
    for(const p of [a,b]){
      assert(materials.includes(p.res));
      for(const key of ['title','name','island','request','reply','stamp','face']){
        assert(p[key]&&!/[{}|~<>]/.test(p[key]),'Invalid '+key+' in chapter '+(j+1));
      }
      for(const pic of [p.face,p.stamp])assert(fs.existsSync(path.join(__dirname,'art',pic+'.webp')));
      assert.equal(new Set(p.choices).size,2);
      assert(p.choices.every(s=>s&&s.length<=10));
      assert(p.title.length<=11&&p.request.length<=52&&p.reply.length<=46);
    }
    if(k<2)assert.deepEqual(a,b);
    else if(a.request!==b.request||a.reply!==b.reply)variants++;
  }
  assert(variants>=1,'Missing branch text in chapter '+(j+1));
}
assert.equal(names.size,216);
assert.equal(addresses.size,1080);

let view='',started=null;
const params=S=>({S,sheet:s=>{view=s},img:id=>id,save(){},render(){},celebrate(){},resName:k=>k,
  classicStars:()=>42,goWork:(res,id,stage)=>{assert.equal(res,stage.res);assert.equal(id,stage.id);started=stage}});
const oldTrail=Array.from({length:36},(_,i)=>i%4);
function campaign(branch){
  let S={market:{coins:6},res:{},trail:oldTrail.slice()},post=P.create(params(S));
  let cash=S.market.coins,total=0,dust=0;const held={};
  const resume=()=>{
    const snapshot=copy(S);
    S=copy(S);post=P.create(params(S));
    assert.deepEqual(S,snapshot);
  };
  post.choose(1);
  assert.equal(S.post.branch,0);
  const start=P.current(S.post);
  P.record(S,start,{won:false,remaining:2});
  assert.equal(S.post.tries,0); // Voluntary early departure.
  for(let i=1;i<=8;i++){
    P.record(S,P.current(S.post),{won:false,remaining:0});
    const help=Math.min(3,Math.floor(i/2));
    assert.equal(P.current(S.post).moves,start.moves+help);
    assert.equal(P.current(S.post).post.help,help);
    assert.equal(S.post.cleared,0);assert.equal(S.market.coins,cash);
    resume();
  }
  const win=n=>{
    const step=n%5,chapter=Math.floor(n/5),chosen=chapter<216?branch:chapter%2;
    if(step===2){
      post.choose(1-chosen);
      const stale=P.current(S.post);
      post.choose(chosen);
      P.record(S,stale,{won:true,stars:3});
      assert.equal(S.post.cleared,n);
      assert.equal(S.market.coins,cash);
      if(chapter%11===0)resume();
    }
    const route=step<2?0:chosen;
    started=null;
    post.start(n+1);assert.equal(started,null);
    post.start(n);
    assert.equal(started.id,36+n);
    assert(started.goal&&started.goals.length>0&&started.moves>0);
    const info=started.post;
    assert.equal(info.n,n);assert.equal(info.branch,route);
    assert.equal(info.chapter,chapter);assert.equal(info.step,step);
    assert.deepEqual(info.letter,C.read(chapter,step,route));
    if(step>=2)assert.equal(!!started.rockets,!chosen);
    const stars=1+n%3;
    const result={won:true,stars,remaining:(stars-1)*2};
    P.record(S,started,result);
    P.record(S,started,result); // Replaying a result cannot pay twice.
    total+=stars;
    if(n>=1080)dust+=stars+(step===4?3:0);
    // A few coins and a basket of the letter's own material: coins are shop work.
    const pay=n>=1080?(step===4?60:20):(n+1)%180===0?60:step===4?8:2+(step>>1),kind=info.letter.res;
    cash+=pay;held[kind]=(held[kind]||0)+(step===4?30:12);assert.equal(S.res[kind],held[kind]);
    assert.equal(S.market.coins,cash);
    assert.equal(S.post.dust,dust);assert.equal(S.post.stars,total);
    assert.equal(S.post.tries,0);assert.equal(S.post.cleared,n+1);
    assert.equal(S.post.marks.length,(n+1)%5);
    assert.deepEqual(S.trail,oldTrail);
    if(step===4){
      const stamp=chapter<216?S.post.archive[chapter]:S.post.recent[0];
      assert.deepEqual(stamp,{branch:chosen,chapter,marks:Array.from({length:5},(_,i)=>1+(n-4+i)%3)});
      assert.equal(S.post.branch,0);
    }
    if((n+1)%180===0)resume();
  };
  for(let n=0;n<1080;n++){
    assert(!C.endless(S.post));
    win(n);
  }
  assert.equal(S.post.archive.length,216);
  assert.equal(S.post.stars,2160);
  assert.equal(P.current(S.post),null);
  started=null;post.start(1080);
  assert(!started&&view.includes(C.ending[0][0]));
  post.album();
  for(const label of C.subjects)assert(view.includes(label));
  post.card(215);
  assert(view.includes(C.read(215,4,branch).reply));
  for(let i=0;i<C.ending.length;i++){
    post.ending(i);
    assert(view.includes(C.ending[i][1]));
    assert(!C.endless(S.post));
  }
  post.ending(C.ending.length);
  assert(C.endless(S.post));resume();
  const saved=copy(S.post.archive);
  for(let n=1080;n<1151;n++)win(n);
  resume();
  assert.deepEqual(S.post.archive,saved);
  assert.equal(S.post.recent.length,12);
  assert.deepEqual(S.post.recent.map(s=>s.chapter),Array.from({length:12},(_,i)=>229-i));
  post.card(216);
  assert(view.includes(C.read(229,4,1).reply));
  post.ending(C.ending.length);
  assert.equal(S.post.cleared,1151);assert.equal(S.post.dust,dust);
  return S;
}
const complete=campaign(0);
campaign(1);

// Count one deterministic sample per percentile, trying both buildings
// in that tier. Probe guaranteed draws independently of the normal table.
function state(cleared=1081,ending=true,coins=2000000,dust=5000){
  const S={market:{coins},post:{cleared,ending,dust}};
  B.init(S);return S;
}
function draw(s,kind,percent,alt=0){
  const rolls=[percent/100,alt?.75:.25];
  return B.draw(s,kind,()=>rolls.shift());
}
function reject(s,k){
  const before=copy(s);
  assert.equal(B.draw(s,k,()=>assert.fail('Blocked draw rolled')),null);
  assert.deepEqual(s,before);
}
for(const [n,end] of [[0,false],[1079,true],[1080,false]])reject(state(n,end),1);
reject(state(1081,true,2999),0);
reject(state(1081,true,24999),1);
reject(state(1081,true,25000,79),1);
reject(state(),2);
for(const [k,pity,weights] of [
  [0,{},[36,22,12,5,0,0,25]],
  [0,{ordinary:9},[0,0,0,100,0,0,0]],
  [1,{},[0,0,36,29,13,2,20]],
  [1,{rare:7},[0,0,0,0,98,2,0]],
  [1,{rare:7,ultimate:39},[0,0,0,0,0,100,0]]
]){
  const counts=Array(12).fill(0);let none=0;
  for(let i=0;i<100;i++)for(const alt of [0,1]){
    const s=state(1081,true,k?25000:6000,k?80:0);
    Object.assign(s.skyTown,pity);
    assert.deepEqual(B.odds(s.skyTown,k),weights);
    const was=copy(s.skyTown),item=draw(s,k,i+.5,alt);
    if(item.miss){
      // Nothing on the plan: paid for, no building, one step nearer to the sure one.
      none++;assert.deepEqual(s.skyTown.levels,was.levels);assert.equal(s.skyTown[k?'ultimate':'ordinary'],was[k?'ultimate':'ordinary']+1);
    }else{counts[item.id]++;assert.equal(item.id,2*item.tier+alt)}
    assert.equal(s.market.coins,0);assert.equal(s.post.dust,0);
  }
  assert.deepEqual(counts,weights.slice(0,6).flatMap(w=>[w,w]));assert.equal(none,weights[6]*2);
}
const s=state();
for(let i=1;i<=10;i++)assert.equal(draw(s,0,0).tier,i===10?3:0);
assert.equal(s.skyTown.ordinary,0);
for(let i=1;i<=40;i++)assert.equal(draw(s,1,0).tier,i===40?5:i%8===0?4:2);
assert.equal(s.skyTown.ultimate,0);assert.equal(s.skyTown.rare,0);
assert.equal(s.skyTown.levels[0],9);
assert.deepEqual(s.skyTown.plots,[0,6,4]);
const q=copy(s.skyTown);B.init(s);assert.deepEqual(s.skyTown,q);
const forged=state(1079,false);
forged.skyTown={levels:Array(12).fill(1),plots:[1,1,11]};
B.init(forged);
assert.deepEqual(forged.skyTown.plots,[1,null,null]);
assert.deepEqual(forged.skyTown.levels.slice(8),[0,0,0,0]);

// Only placed buildings contribute. The tally previews the exact amounts
// without granting them. Dust from the cathedral is exclusive to endless wins.
const town=copy(complete);
town.market.coins=300000;town.post.dust=800;
B.create(params(town));
const pick=(id,slot)=>click({target:{closest:()=>({isConnected:true,dataset:{bp:'pick',i:id,slot}})}});
for(const id of [0,0,1,6,8,10,11]){
  const rolled=draw(town,id>=8?1:0,({0:2,1:2,6:72,8:70,10:79,11:79})[id],id%2);
  assert.equal(rolled.id,id);
}
assert.deepEqual(town.skyTown.plots,[0,1,6]);
const payout=(id,won,expected,coins,dust)=>{
  const result={id,won},before=copy(town),g={};
  const label=B.reward(town,g,result);
  assert.deepEqual(town,before);assert.deepEqual(g,{});
  assert.equal(B.reward(town,g,result,true),label);
  assert.deepEqual(g,expected);
  assert.equal(town.market.coins-before.market.coins,coins);
  assert.equal(town.post.dust-before.post.dust,dust);
};
payout(1116,false,{},0,0);
payout(1116,true,{wood:9,stone:9,wheat:9,fruit:12,water:11,flower:9},0,0);
pick(1,0);assert.deepEqual(town.skyTown.plots,[1,0,6]);
pick(9,1);assert.deepEqual(town.skyTown.plots,[1,0,6]);
pick(8,0);pick(10,1);pick(11,2);
assert.deepEqual(town.skyTown.plots,[8,10,11]);
const all=Object.fromEntries(materials.map(k=>[k,35]));
payout(1115,true,all,57,0);
payout(1116,true,all,57,1);
const restored=copy(town);
P.init(restored);B.init(restored);
assert.deepEqual(restored,town);
console.log('Two 1,080-win campaigns, ending lock, assistance, archives, endless rewards, blueprint odds, pity, upgrades, placement and reload passed.');
