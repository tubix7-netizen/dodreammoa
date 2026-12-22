// node somang/play-smoke.cjs
// The playground without a screen: every stage of the four quick games can be
// won by a plain player, their prizes and saves hold, and the puzzle's winning
// run and gift boxes count what they should.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let day='2026-1-1';
class Clock extends Date{constructor(...a){a.length?super(...a):super(day)}}
const ctx=vm.createContext({document:{},console,Math,Date:Clock});ctx.globalThis=ctx;
ctx.HavenToolbox={TICKETS:[],ticket(S){if((S.tickets||0)>=2)return false;S.tickets=(S.tickets||0)+1;return true},left:S=>S.left||['a','b','c'],box:S=>({tickets:S.tickets||0})};
for(const f of ['playground.js','play-snow.js','play-road.js','play-tower.js','play-fair.js','treasure.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx,{filename:f});
const {HavenPlay:P,PlaySnow:Snow,PlayRoad:Road,PlayTower:Tower,PlayFair:Fair,HavenTreasure:T}=ctx;
const plain=o=>JSON.parse(JSON.stringify(o));

// 눈나라 모닥불: fetch wood, feed the fire, shoo the imps, keep warm.
function snow(level){
  const m=Snow.model(level,P.dice(level*97+5));let t=0;
  while(!m.done&&t<400){
    const me=m.me,far=q=>Math.hypot(q.x-me.x,q.y-me.y);let tx=0,ty=60;
    const imp=m.imps.slice().sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0];
    if(imp&&Math.hypot(imp.x,imp.y)<m.warm()*.8){tx=imp.x;ty=imp.y}
    else if(me.cold<40||me.logs>=me.cap||m.fuel<30&&me.logs>=3||me.back&&me.logs){me.back=me.logs>0;ty=50}
    else{const w=m.trees.filter(q=>q.wood).sort((a,b)=>far(a)-far(b))[0];if(w){tx=w.x;ty=w.y;if(far(w)<44){tx=me.x;ty=me.y}}}
    const dx=tx-me.x,dy=ty-me.y,d=Math.hypot(dx,dy);
    m.step(1/30,d<6?{x:0,y:0}:{x:dx/d,y:dy/d});m.events.length=0;t+=1/30;
    assert(Number.isFinite(m.fuel+me.x+me.y+me.cold),'snow '+level)
  }
  return {won:!!m.done?.won,stars:m.done?.stars,t}
}
const nights=[];
for(let l=1;l<=P.GAMES.snow.last;l++){const r=snow(l);assert(r.won,'snow '+l+' can be won');assert(r.stars>=1&&r.stars<=3&&r.t<220,'snow '+l+' '+Math.round(r.t)+'s');nights.push(r.t)}
assert(nights[9]>nights[0]);
// Standing still is not a way to win.
{const m=Snow.model(8,P.dice(781));for(let t=0;t<400&&!m.done;t+=1/30){m.step(1/30,{x:0,y:0});m.events.length=0}assert(m.done&&!m.done.won,'an unfed fire goes out')}

// 와글와글 행진: a sensible walker reaches the king and wins; standing on one
// side of the road mostly does not, and the great door is worth the walk.
function road(level,steer,pace=.35){
  const m=Road.model(level,P.dice(level*173+29));let to=0,think=0,big=0,ones=0;
  while(!m.done&&m.t<120){
    if((think-=1/30)<=0){think=pace;to=steer(m)}
    const n=m.n;m.step(1/30,to);assert(Number.isSafeInteger(m.n)&&m.n>=0&&Math.abs(m.x)<=1,'road '+level);
    for(const e of m.events){if(e.k==='gate'&&e.o.big&&e.o.op==='×')big=e.o.v;if(e.k==='one')ones++;if(e.k==='log')assert(m.n>=1,'a log never ends the parade')}
    m.events.length=0;if(!m.fight&&m.done?.won===false)assert.equal(m.n,0)
  }
  return {m,big,ones}
}
let idle=0;const doors=new Set();
for(let l=1;l<=P.GAMES.road.last;l++){
  const {m,big,ones}=road(l,Road.pilot);assert(m.done?.won,'road '+l+' can be won');assert.equal(m.done.stars,3,'road '+l);
  assert(m.t>15&&m.t<60,'road '+l+' '+Math.round(m.t)+'s');assert.equal(big,Road.top(l),'road '+l+' goes through the great door');assert(ones>=5);doors.add(big);
  assert(m.list.filter(o=>o.t==='one').length>=20,'plenty of +1s');
  for(const x of[-.5,.5])if(road(l,()=>x).m.done?.won)idle++;
  // The same stage is the same road, and nothing of the test walk is left on it.
  if(l%9===1){const a=Road.model(l,P.dice(l*173+29));assert.deepEqual(plain(a.list),plain(Road.model(l,P.dice(l*173+29)).list));assert(a.list.every(o=>!o.done&&!o.past)&&a.n===5)}
}
assert(doors.has(99)&&idle<=12,'standing still wins '+idle+' of '+2*P.GAMES.road.last);
assert.equal(Road.after(7,'×',99),693);assert.equal(Road.after(3,'+',-9),1);assert.equal(Road.after(9,'÷',2),5);

// 용기 숫자탑: solvable every time, but not by any order at all.
let stuck=0;
for(let l=1;l<=P.GAMES.tower.last;l++){
  const fresh=()=>Tower.model(l,P.dice(l*131+11)),m=fresh();
  assert(Tower.hopeful(m.towers,0,m.n),'tower '+l+' has a way up');
  const play=order=>{const q=fresh();let g=0;while(!q.done&&g++<150){
    const rooms=q.tower().rooms.map((r,i)=>[r,i]).filter(([r])=>!r.done&&Tower.meet(q.n,r,q.keys())!=null);
    if(!rooms.length)return null;q.enter(rooms.sort(order)[0][1]);assert(Number.isSafeInteger(q.n)&&q.n>0,'tower '+l)}
    return q.done};
  const rank=late=>([a],[b])=>(a.t==='sub')*9+(a.t==='mul')*late-(b.t==='sub')*9-(b.t==='mul')*late||a.v-b.v;
  const best=play(rank(5));assert(best?.won,'tower '+l+' small numbers first, doubling last');assert.equal(best.stars,3);
  if(!play(rank(-5))?.won)stuck++;
  // A step back gives the same tower again.
  const u=fresh(),n=u.n,i=u.tower().rooms.findIndex(r=>Tower.meet(u.n,r,u.keys())!=null);u.enter(i);
  if(!u.done){u.undo();assert.equal(u.n,n);assert(!u.tower().rooms[i].done)}
}
assert(stuck>=8,'the order matters on '+stuck+' stages');

// 시끌벅적 장날: a quick hand earns the stars, idle hands do not.
const shops=[{id:'bakery',art:'goods0',price:7},{id:'juice',art:'goods3',price:8},{id:'florist',art:'goods1',price:9}];
function fair(level,gap){
  const m=Fair.model(level,P.dice(level*61+17),shops);let t=0,next=0;
  while(!m.done&&t<140){
    m.step(1/30);t+=1/30;m.events.length=0;if(t<=next)continue;
    for(const q of m.seats.filter(q=>q&&!q.gone&&q.age>.4).sort((a,b)=>a.wait-b.wait)){
      const k=q.wants.find(i=>m.crates[i].stock||m.party);if(k!=null){m.give(k);next=t+gap;break}}
  }
  return m
}
for(let l=1;l<=P.GAMES.fair.last;l++){
  const m=fair(l,.45);assert(m.done?.won,'fair '+l);assert(m.done.stars>=2,'fair '+l+' stars '+m.done.stars);assert(m.coins>0&&Number.isSafeInteger(m.coins));
  if(l%6===1)assert(!fair(l,99).done?.won,'nobody is served by waiting')
}

// Prizes: a first win pays best, the first of the day pays double, and a
// broken or edited save is tidied instead of trusted.
const S={market:{coins:0},res:{}};
const a=P.prize(S,'snow',1,3);assert(a.fresh&&a.daily&&a.coins>0&&a.res.wood>0);
P.record(S,'snow',1,3);assert.equal(P.next(S,'snow'),2);
const again=P.prize(S,'snow',1,3);assert(!again.fresh&&!again.daily&&again.coins<a.coins/2);
day='2026-1-2';assert(P.prize(S,'snow',1,3).daily,'a new day pays double again');
assert(P.prize(S,'fair',30,3,99999).coins<=105,'the market day cannot flood the purse');
assert.equal(P.prize(S,'tower',5,3).ticket,true);
P.record(S,'snow',1,1);assert.equal(P.total(S),3,'stars never go down');
P.record(S,'snow',2,3);P.record(S,'snow',3,3);P.record(S,'tower',1,3);assert.equal(P.total(S),P.STEP);
assert.equal(P.chests(S),1);const chest=P.openChest(S);assert(chest.coins>=30&&S.market.coins===chest.coins);assert.equal(P.openChest(S),null);
const bad={play:{best:{snow:999,road:2.5,tower:'x',fair:-3},stars:{snow:[9,'a',2],tower:7},chest:'many',got:['snow','nope','snow'],day}};
P.box(bad);assert.deepEqual(plain(bad.play.best),{snow:3,road:0,tower:0,fair:0});assert.deepEqual(plain(bad.play.stars.snow),[3,0,2]);assert.deepEqual(plain(bad.play.got),['snow']);assert.equal(bad.play.chest,0);

// Winning puzzles in a row: one more special piece each time, three at most.
const W={market:{coins:0},res:{}};
assert.equal(T.gift(W),0);for(let i=1;i<=5;i++){assert(T.after(W,{won:true},60,true));assert.equal(T.gift(W),Math.min(3,i))}
T.after(W,{won:false},20,false);assert.equal(T.run(W),5,'gathering freely does not break a run');
T.after(W,{won:false},0,true);assert.equal(T.run(W),0);assert.equal(T.box(W).best,5);
W.run={n:'lots',best:-1};assert.equal(T.run(W),0);
for(let i=0;i<300;i++){
  const list=T.boxes(W,{});assert.equal(list.length,3);
  for(const b of list){assert(b.n>0&&Number.isSafeInteger(b.n));assert(T.take(W,b))}
}
assert(Object.values(W.res).every(Number.isSafeInteger)&&Number.isSafeInteger(W.market.coins)&&W.tickets<=2);
console.log('playground: '+P.KINDS.reduce((n,k)=>n+P.GAMES[k].last,0)+' stages, prizes, runs and boxes passed')
