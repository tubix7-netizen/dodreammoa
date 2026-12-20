// node somang/moon-smoke.cjs — game inputs and saves, no real player data.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const ctx=vm.createContext({});
vm.runInContext('let seed=6778; Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)',ctx);
vm.runInContext(raw('haven-data.js'),ctx);
vm.runInContext(raw('moon-market.js'),ctx);
function create(s){
  const S=s||{market:{coins:6,stock:{juice:9},day:4},shops:[],res:{fruit:18,water:20,wheat:0}};
  const panel={innerHTML:''};
  let click,saved,lastWork;
  ctx.document={getElementById:()=>({addEventListener(n,f){click=f}}),querySelector:q=>q.endsWith('.moonShop')?panel:null};
  const game=ctx.HavenMoon.create({S,img:n=>n,art:n=>n,save:()=>{saved=JSON.stringify(S)},
    sheet:html=>{panel.innerHTML=html},render(){},celebrate(){},goWork:id=>{lastWork=id},
    canPay:c=>Object.keys(c).every(k=>S.res[k]>=c[k]),pay:c=>{for(const k in c)S.res[k]-=c[k]},
    back(){},notify:(a,n)=>{assert.equal(a,'shift');S.count=(S.count||0)+n;return '통합 보상'},
    placeOf:k=>S.shops.indexOf(k)});
  const tap=(moon,k='',isConnected=true)=>click({target:{closest:()=>({dataset:{moon,k:String(k)},isConnected})}});
  game.open();
  return {S,tap,game,panel,work:()=>lastWork,resume:()=>create(JSON.parse(saved))};
}
const g=create();
assert.match(g.game.summary(),/무료/);
g.tap('sign',2);g.tap('start');g.tap('start');
assert.equal(g.S.moon.shift.sign,0);
const q=g.S.moon.shift;
g.tap('serve',0);assert.equal(q.served,0);
g.tap('cook',1);g.tap('cook',0);g.tap('undo');
assert.deepEqual([...q.stock],[0,2,0]);assert.equal(q.fire,2);
g.tap('more');g.tap('gather',0);assert.equal(g.work(),'wheat');
g.game.open();g.tap('more');g.tap('buy',0);assert.equal(q.extra,0);
g.tap('buy',1);g.tap('buy',1);assert.equal(q.extra,1);assert.equal(g.S.res.fruit,14);
const v=g.resume();
assert.equal(JSON.stringify(v.S),JSON.stringify(g.S));
v.tap('more');v.tap('buy',1);v.tap('more');v.tap('buy',1);
assert.equal(v.S.res.fruit,10);assert.equal(v.S.moon.shift.extra,2);
v.tap('next');v.tap('resume');assert.equal(v.S.moon.shift.wave,0);
for(let i=0;i<3;i++){v.tap('next');v.tap('confirm')}
assert.equal(v.S.market.coins,6);assert.equal(v.S.count,0);
assert.equal(v.S.market.day,4);assert.equal(v.S.market.stock.juice,9);
v.tap('confirm');v.tap('next');assert.equal(v.S.moon.night,1);

// Every first night can be completed without village materials. With all
// three shops, every later menu can be filled with up to two restocks.
let active=create();
for(let n=0;n<72;n++){
  const {S,tap}=active;
  if(n)tap('again');
  if(n>0){S.shops=['bakery','juice','observatory'];S.res.water=12}
  const before=S.market.coins;
  tap('sign',n%3);tap('start');
  const r=S.moon.shift;
  assert.equal(r.sign,n%3);
  if(n>0)assert.deepEqual([...r.stock],[1,1,1]);
  let served=0,linked=0,stars=0,prev=[];
  for(let i=0;i<3;i++){
    const team=r.waves[i],first=Math.max(0,team.findIndex(o=>o.star));
    for(const k of [first,(first+1)%3,(first+2)%3]){
      const o=team[k];
      for(const j of o.list)if(r.stock[j]<o.list.filter(v=>v===j).length){
        if(!r.fire){assert(n>0);tap('more');tap('buy',2)}
        tap('cook',j);
      }
      if(o.list.some(x=>prev.includes(x)))linked++;
      if(o.star&&k===first)stars++;
      prev=o.list;
      tap('serve',k,false);assert.equal(r.served,served);
      tap('serve',k);tap('serve',k);assert.equal(r.served,++served);
      assert(r.stock.every(j=>j>=0));assert(r.fire>=0);
    }
    tap('next');
  }
  const expected=9+linked*(n%3===1?2:1)+3*(n%3===2?3:1)+stars;
  assert.equal(S.market.coins,before+expected);assert.equal(S.moon.guests,(n+1)*9);
  assert.equal(S.moon.receipt.gold,expected);assert.equal(S.count,S.moon.guests);
  assert.equal(S.moon.receipt.stars,n?3:0);
  assert.match(active.panel.innerHTML,/통합 보상/);
  active=active.resume();active.tap('next');
  assert.equal(active.S.market.coins,before+expected);
  assert.equal(active.S.count,S.count);
}
console.log('Moon market passed 72 shifts, signs, links, restocks, saved orders, skips, reconnection and payout checks.');
