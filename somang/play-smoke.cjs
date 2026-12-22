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
for(const f of ['playground.js','play-snow.js','play-guard.js','play-tower.js','play-fair.js','treasure.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx,{filename:f});
const {HavenPlay:P,PlaySnow:Snow,PlayGuard:Guard,PlayTower:Tower,PlayFair:Fair,HavenTreasure:T}=ctx;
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

// 성문을 지켜라: a game of luck. Every battle is dealt anew, so what is asked is
// how often it is held, how often the attack changes and how rare ×99 is.
function guard(level,seed,steer=Guard.pilot,pace=.35,dt=1/30){
  const m=Guard.model(level,seed);let to=0,think=0,lv=0;const seen={arms:[],waves:[],ones:0,boxes:0,luck:0,great:0};
  while(!m.done&&m.t<130){
    if((think-=dt)<=0){think=pace;to=steer(m)}
    m.step(dt,to);assert(Number.isSafeInteger(m.n)&&m.n>=1&&Math.abs(m.x)<=1&&m.gate>=0&&m.gate<=Guard.GATE,'guard '+level+' '+seed);
    assert(m.shots.length<400&&m.foes.length<260,'nothing piles up');
    for(const e of m.events){
      if(e.k==='arm'){assert(Guard.ARMS[e.arm]);seen.arms.push(e.arm)}if(e.k==='wave')seen.waves.push(e.kind);if(e.k==='one')seen.ones++;if(e.k==='crate')seen.boxes++;
      if(e.k==='evolve')assert.equal(e.lv,++lv,'the attack grows one step at a time');if(e.k==='sign')seen.great=e.m;if((e.k==='gate'||e.k==='crate')&&e.o.was)seen.luck++
    }
    m.events.length=0
  }
  assert(m.done,'guard '+level+' '+seed+' comes to an end');return {m,won:m.done.won,...seen}
}
{
  const runs=[];for(let l=1;l<=P.GAMES.road.last;l++)for(const s of[l,l+500])runs.push({l,...guard(l,s)});
  const part=(list,f)=>list.filter(f).length/list.length,mean=f=>runs.reduce((a,r)=>a+f(r),0)/runs.length;
  assert(part(runs.filter(r=>r.l<9),r=>r.won)>=.9,'the first stages are kind');assert(part(runs,r=>r.won)>=.78,'most battles can be held: '+part(runs,r=>r.won));
  assert(part(runs.filter(r=>r.l>28),r=>r.won)>=.5,'and so can the late ones');assert(runs.every(r=>r.m.t>18&&r.m.t<100));
  assert(mean(r=>r.arms.length)>=5,'the attack changes often: '+mean(r=>r.arms.length));assert.equal(new Set(runs.flatMap(r=>r.arms)).size,Object.keys(Guard.ARMS).length-1,'every attack is found in some box');
  const great=part(runs,r=>r.great);assert(great>.05&&great<.42,'the great door is rare: '+great);assert(mean(r=>r.luck)>1,'something is left to luck in every battle');
  assert(new Set(runs.flatMap(r=>r.waves)).size>=16,'many kinds of waves');assert(new Set(runs.filter(r=>r.l>6).map(r=>r.waves.join())).size>60,'no two battles alike');
  let idle=0;for(let l=2;l<=40;l+=2)if(guard(l,l,()=>[-.5,0,.5][l/2%3]).won)idle++;assert(idle<=7,'standing still seldom holds the gate: '+idle);
  // The same deal is the same battle; another deal is another one.
  assert.deepEqual(guard(9,3).waves,guard(9,3).waves);assert.notDeepEqual(guard(9,3).waves,guard(9,4).waves);
}
// Every toy of the gate game lies inside its sheet, and every attack has its box and its badge.
{
  const size=n=>{const b=fs.readFileSync(path.join(__dirname,'art','gate-'+n+'.webp'));assert.equal(b.toString('latin1',8,12),'WEBP');const k=b.toString('latin1',12,16);assert.equal(k,'VP8X');return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]},seen={};
  for(const [n,[s,x,y,w,h,f]] of Object.entries(Guard.ART)){const [W,H]=seen[s]??=size(s);assert(f>=1&&x>=0&&y>=0&&x+w*f<=W&&y+h<=H,'toy '+n)}
  for(const a of Object.keys(Guard.ARMS))assert(Guard.ART['box-'+a]&&Guard.ART['icon-'+a],'box and badge of '+a);
  for(let k=0;k<8;k++)assert.equal(Guard.ART['pal'+k][5],4);for(const k of ['foe0','foe1','foe2','foe3','foe4','run','bomb','gold','shield','giant','king'])assert.equal(Guard.ART[k][5],4,k)
}
assert.equal(Guard.after(7,'×',99),693);assert.equal(Guard.after(3,'+',-9),1);assert.equal(Guard.after(9,'÷',2),5);
// A wheel door slows down on its way and shows one of its own faces.
{const o={list:[{v:1},{v:2},{v:3}],ph:1.4,z:9};let last=null,near=0,far=0;for(;o.z>0;o.z-=.02){const f=Guard.face(o);assert(o.list.includes(f));if(last&&f!==last)o.z>5?far++:near++;last=f}assert(far>near*1.5);assert.equal(Guard.face({...o,z:0}).v,2)}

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
assert(P.prize(S,'fair',30,3,99999).coins<=270,'the market day cannot flood the purse');
// Shop work pays in coins, every other game mostly in materials.
for(const k of ['snow','road','tower'])for(const l of [1,12,30]){
  const w=P.prize({market:{coins:0},res:{}},k,l,3),got=Object.values(w.res).reduce((x,y)=>x+y);assert(w.coins<=10&&got>=24,k+' '+l+' '+w.coins+' '+got)
}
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
  assert(list.filter(b=>b.kind==='coin').every(b=>b.n<=4),'a puzzle gives few coins');
  for(const b of list){assert(b.n>0&&Number.isSafeInteger(b.n));assert(T.take(W,b))}
}
assert(Object.values(W.res).every(Number.isSafeInteger)&&Number.isSafeInteger(W.market.coins)&&W.tickets<=2);
console.log('playground: '+P.KINDS.reduce((n,k)=>n+P.GAMES[k].last,0)+' stages, prizes, runs and boxes passed')
