// node somang/finale-smoke.cjs. No player data. Use the real cascade, goal
// counters and result callbacks with reduced-motion timing and a minimal DOM.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const nodes=new Map();
const noop=()=>{};
function element(){
  return {
    style:{setProperty:noop},classList:{toggle:noop,add:noop,remove:noop},dataset:{},children:[],
    get firstChild(){return this},get firstElementChild(){return this},
    addEventListener:noop,append:noop,remove:noop,insertAdjacentHTML:noop,removeAttribute:noop,setAttribute:noop,
    replaceChildren:noop,querySelector(){return this},querySelectorAll(){return []},
    getBoundingClientRect(){return {left:0,top:0,width:350,height:350}}
  };
}
const document={...element(),createElement:element,getElementById(id){
  if(id==='skyWhale')return null;
  if(!nodes.has(id))nodes.set(id,element());
  return nodes.get(id);
}};
document.getElementById('cells').children=Array.from({length:49},element);
document.querySelector=q=>q==='.workDone'?null:element();
const env=vm.createContext({
  document,window:element(),innerWidth:390,innerHeight:844,matchMedia:()=>({matches:true}),
  // Only run the 0–1 ms reduced-motion waits. Ignore idle hints and twinkles.
  setTimeout(fn,ms){if(ms<=1)return setImmediate(fn)},clearTimeout:clearImmediate,
  StoryMoments:{at:()=>({title:'편지',island:'마을',action:'두레박 올리기'})},Campaign:{length:1080}
});
vm.runInContext('let seed=32;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)',env);
for(const name of ['engine','haven-data','fire-path','cloud-sea','star-thread','item-show','haven-work']){
  let src=fs.readFileSync(path.join(__dirname,name+'.js'),'utf8');
  if(name==='haven-work')src=src.replace('globalThis.HavenWork={start,challenges,prepareStage}',`
    globalThis.HavenWork={start,challenges,prepareStage,play,fireTool,armTool,quit,
      status:()=>({board,task,busy,moves,settled}),lastMove:()=>{moves=1}}`);
  vm.runInContext(src,env,{filename:name+'.js'});
}
const {HavenWork:W,Puzzle:P}=env;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function engine(){
  const kinds=['row','col','bomb','prism','rainbow','butterfly'];
  const plain=P.create(6);
  assert.equal(P.finale(plain,6,new Set([3])).steps.length,0,'Untouched rocket is an objective');
  let created=0;
  for(let n=0;n<50;n++){
    const board=P.create(6).map((t,i)=>({...t,p:i%3===0||n===0?kinds[(n+i*5+Math.floor(i/3))%6]:''}));
    const original=JSON.stringify(board),fuses=new Set([0,1,8,18,19,39]);
    const result=P.finale(board,6,fuses);
    assert.equal(JSON.stringify(board),original);
    assert.equal(fuses.size,6);
    const pending=new Set(board.flatMap(t=>t.p?[t.id]:[])),launched=new Set();
    for(const s of result.steps){
      assert.equal(new Set(s.removed).size,s.removed.length);
      for(const {i,p} of s.fired){
        assert.equal(s.before[i].p,p);
        assert(pending.delete(s.before[i].id),'Power fired twice');
        assert(s.removed.includes(i));
      }
      for(const i of s.made){
        pending.add(s.before[i].id);created++;
      }
      for(const i of s.rockets){
        assert(fuses.has(i)&&!launched.has(i)&&s.removed.includes(i));
        launched.add(i);
      }
    }
    assert.equal(pending.size,0);
    assert(!result.board.some(t=>t.p));
    assert.equal(new Set(result.board.map(t=>t.id)).size,49);
  }
  assert(created>0,'Expected refill powers to exercise the follow-up chain');
  // Force endless same-colour refills to exercise the terminal volley.
  const packed=plain.map((t,i)=>({...t,p:i===0?'row':i===48?'col':''}));
  vm.runInContext('const rng=Math.random;Math.random=()=>0',env);
  const forced=P.finale(packed,6);
  vm.runInContext('Math.random=rng',env);
  assert(forced.steps.length<40&&!forced.board.some(t=>t.p));
  assert(forced.steps.some(s=>s.fired.some(f=>s.before[f.i].id===packed[48].id)));
}

function start(stage,plain=false){
  // Swap 2 and 9 to match only the three top-left pieces. Two powers remain
  // well clear of the match, including a row lighting the fuse on cell 43.
  const tiles=Array.from({length:49},(_,i)=>({id:1000+i,c:(i%7+2*Math.floor(i/7))%6,p:''}));
  tiles[1].c=tiles[9].c=0;
  if(!plain){tiles[42].p='row';tiles[48].p='prism'}
  const events=[];
  env.Puzzle={...P,prime:()=>tiles,finale(...args){
    const res=P.finale(...args);
    events.finale=res.steps.reduce((sum,step)=>sum+step.removed.length,0);
    return res;
  }};
  W.start({
    site:{name:'우물',res:'water'},res:env.HavenData.RES,img:()=>'',celebrate:noop,sound:noop,
    stage:stage&&W.prepareStage({res:'water',moves:6,name:'샘',...stage},1),
    collect(gains,info){events.push({gains,info,left:W.status().board.filter(t=>t.p).length})}
  });
  return events;
}
async function finish(events){
  for(let n=0;n<500&&!events.length;n++)await tick();
  await tick();
  assert.equal(events.length,1,'Missing or duplicated tally');
  assert.equal(events[0].left,0,'Tally covered the board before the last power fired');
  if(events.finale)assert(Object.values(events[0].gains).reduce((x,y)=>x+y,0)>events.finale,
    'Collection omitted rewards from the finale');
  assert(W.status().settled);
  return events[0].info;
}
async function play(){
  const early=start({ice:[0]});
  const turn=W.play(2,9);
  assert(W.status().busy);
  W.quit(); // Escape while swapping must not commit an early result.
  await turn;
  const win=await finish(early);
  assert(win.won&&win.remaining===5&&win.stars===3);
  assert(win.fired>=2+5,'Five spare moves should bring five more powers');
  assert.equal(W.status().moves,0);
  assert(early[0].gains.water>=5*2,'Spare moves pay material');
  const hammer=start({ice:[0]});
  W.armTool('hammer');await W.fireTool(0);
  const tool=await finish(hammer);
  assert(tool.won&&tool.fired>=2+6&&tool.remaining===6);
  const last=start({moves:1,boom:2,rockets:[43]});
  await W.play(2,9);
  const rescue=await finish(last);
  assert(rescue.won&&rescue.fired>=2&&rescue.rockets===1&&rescue.remaining===0);
  const failure=start({moves:1,clouds:[20],need:9999});
  await W.play(2,9);
  const lose=await finish(failure);
  assert(!lose.won&&lose.fired>=2&&lose.remaining===0);
  assert.equal(W.status().task.sky.turn,1,'Finale ticked the weather');
  const free=start(null);
  W.lastMove();await W.play(2,9);
  const harvest=await finish(free);
  assert(harvest.harvested&&harvest.fired>=4);
  const manual=start({ice:[0]});
  W.quit();await tick();
  assert.equal(manual.length,1);
  assert.equal(manual[0].info.fired,0,'Manual quit gave a free harvest');
  const plain=start({ice:[0]},true);
  W.armTool('hammer');await W.fireTool(0);
  const spare=await finish(plain);
  assert(spare.fired>=6&&spare.remaining===6&&spare.stars===3,'Spare moves alone make the party');
  // More of them than one wave can carry.
  const rich=start({ice:[0],moves:27},true);
  W.armTool('hammer');await W.fireTool(0);
  const lots=await finish(rich);
  assert(lots.remaining===27&&lots.fired>=27&&W.status().moves===0);
  // A mission done with the very last move, and nothing left to burst.
  const bare=start({ice:[1],moves:1},true);
  await W.play(2,9);
  const none=await finish(bare);
  assert(none.won&&none.remaining===0&&none.stars===1);
  if(!none.fired)assert.equal(bare.finale,undefined,'Nothing to burst: skip the bonus');
  const abandoned=start({ice:[0]});
  const old=W.play(2,9);
  for(let n=0;n<500&&!abandoned.finale;n++)await tick();
  assert(abandoned.finale&&W.status().busy&&!abandoned.length);
  const fresh=start({ice:[0]});
  const original=W.status().board;
  await old;await tick();
  assert.equal(W.status().board,original,'Old animation overwrote the new board');
  assert(!W.status().busy&&!fresh.length&&!abandoned.length);
  const story=start({moves:1,post:{n:0,letter:{}},boom:2});
  await W.play(2,9);
  for(let n=0;n<500&&W.status().busy&&!story.length;n++)await tick();
  const {task,busy,moves}=W.status();
  assert(!busy&&task.path.active&&moves>0&&!story.length,'Finale skipped the ribbon phase');
  for(let n=0;n<10&&!W.status().busy;n++){
    const {a,b}=task.path.hint;
    await W.play(a,b);
  }
  assert((await finish(story)).won,'Ribbon completion missed its result');
}
engine();
play().then(()=>console.log('Finale waves, wins, tools, last-move saves, misses, free play, quit and ribbon continuation passed'));
