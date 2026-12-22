// node somang/upgrades-smoke.cjs
// 마을 키우기: buying levels, prices and batches of the shops, the shop
// till that Dream collects by walking past, and the puzzle helpers.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
let click;
const stub = {addEventListener(type,fn){if(type==='click')click=fn},querySelector(){return null},querySelectorAll(){return []},append(){},classList:{toggle(){}},textContent:''};
const env = vm.createContext({
  setInterval(){},setTimeout(){},matchMedia(){return {matches:true}},
  document:{getElementById(){return stub},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}}
});
const load=file=>vm.runInContext(read(file),env,{filename:file});
load('haven-data.js');load('upgrades.js');load('garden.js');load('market.js');
const {HavenUpgrades:U,HavenData:{RES}}=env;

// Levels: bought in order, capped, never below zero, coins spent once.
const S={places:[{b:'bakery',lv:1},{home:0},{b:'juice',lv:2}],res:Object.fromEntries(RES.map(r=>[r.id,80])),
  folk:[{st:'home',at:1}],market:{coins:210}};
assert.equal(U.level(S,'sign'),0);
assert.equal(U.next(S,'sign'),150);
assert(U.buy(S,'sign'));assert.equal(S.market.coins,60);assert.equal(U.level(S,'sign'),1);
assert(!U.buy(S,'sign'),'600 coins needed for the second sign');assert.equal(S.market.coins,60);
S.upgrades.tools=9;assert.equal(U.level(S,'tools'),6,'levels clamp to the list');assert.equal(U.next(S,'tools'),null);
S.upgrades.moves=-3;assert.equal(U.level(S,'moves'),0);
S.upgrades={};S.market.coins=60000;
for(const u of U.LIST)while(U.buy(S,u.key));
for(const u of U.LIST)assert.equal(U.level(S,u.key),u.costs.length);
assert.equal(S.market.coins,60000-U.LIST.reduce((n,u)=>n+u.costs.reduce((a,b)=>a+b,0),0));
const html=U.sheet(S,()=>'');
assert(U.LIST.every(u=>html.includes(u.name))&&html.includes('최고 ✓')&&!/undefined|NaN/.test(html));

// Shops: recipe raises prices, the shelf raises each batch, the till waits for Dream.
function shopWith(levels){
  const T={places:[{b:'bakery',lv:1},{home:0}],res:Object.fromEntries(RES.map(r=>[r.id,80])),folk:[{st:'home',at:1}],upgrades:levels};
  const PLACES=[{x:40,y:40,big:true},{x:60,y:40,big:true}];
  const garden=env.HavenGarden.create({S:T,PLACES,isDecor:()=>false});
  const got=[];
  const market=env.HavenMarket.create({S:T,PLACES,garden,img:()=>'',save(){},render(){},sheet(){},stars:()=>0,costChips:()=>'',lacking:()=>null,
    placeOf:id=>T.places.findIndex(p=>p.b===id),resName:id=>id,resGem:id=>id,
    canPay:cost=>Object.keys(cost).every(k=>T.res[k]>=cost[k]),pay(cost){for(const [k,n] of Object.entries(cost))T.res[k]-=n},
    collected:(id,i,n)=>got.push([id,i,n])});
  const press=click;
  return {T,market,got,make:()=>press({target:{closest(){return {isConnected:true,dataset:{mk:'make'}}}}})};
}
const plain=shopWith({}),rich=shopWith({recipe:2,shelf:3});
plain.market.open();plain.make();
rich.market.open();rich.make();
assert.equal(plain.T.market.stock.bakery,2);
assert.equal(rich.T.market.stock.bakery,5,'three more per batch with the widest shelf');
plain.market.newDay();rich.market.newDay();
const a=plain.T.market.coins,b=rich.T.market.coins;
assert(a>0&&Math.abs(b/a-1.4)<.15,'two recipe levels sell for 40% more: '+a+' vs '+b);
// A shop that has grown sells for a quarter more with every storey.
const tall=shopWith({});tall.T.places[0].lv=3;tall.market.open();tall.make();tall.market.newDay();
assert(Math.abs(tall.T.market.coins/a-1.5)<.12,'a third storey sells for half more: '+tall.T.market.coins);
// Each next level costs far more than the one before.
for(const u of U.LIST)u.costs.forEach((c,i)=>assert(!i||c>=u.costs[i-1]*1.7,u.key));
// A live sale waits in the till; walking past the counter empties it once.
const {T,market,got}=plain;
T.market.till={bakery:17};
const before=T.market.coins;
assert.equal(market.near(10,10),0,'too far away');
assert.equal(market.near(40,42),17);
assert.equal(T.market.coins,before+17);assert.equal(T.market.till.bakery,0);
assert.deepEqual(got,[['bakery',0,17]]);
assert.equal(market.near(40,42),0,'already collected');
console.log('Upgrade levels, costs and caps, recipe prices, shelf batches, tills and collection passed.');
