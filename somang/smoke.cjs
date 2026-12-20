// Run with node somang/smoke.cjs. No player data or network requests.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
let click;
const stub = {addEventListener(type,fn){if(type==='click')click=fn},querySelector(){return null}};
const env = vm.createContext({
  setInterval(){},setTimeout(){},matchMedia(){return {matches:true}},
  document:{getElementById(){return stub},addEventListener(){}}
});
function load(file, transform = s=>s){
  vm.runInContext(transform(read(file)),env,{filename:file});
}
load('haven-data.js');
load('engine.js');
load('market.js');
load('garden.js');
load('haven-work.js',s=>s.replace('globalThis.HavenWork={start,challenges}',
  'globalThis.HavenWork={challenges,newTask,deliver,applyWave,taskWon,rating,recommend}'));
vm.runInContext('let seed=1942; Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)',env);
const {HavenWork:W, Puzzle, HavenData:{RES}}=env;
assert.equal(W.challenges.length,12);
for(const stage of W.challenges){
  let wins=0;
  for(let game=0;game<20;game++){
    let grid=Puzzle.create(6),left=stage.moves;
    const task=W.newTask(stage,grid);
    assert.equal(W.rating(task,left),0);
    while(left>0&&!W.taskWon(task)){
      const move=W.recommend(task,grid,RES);
      const result=Puzzle.resolve(grid,move.a,move.b,6);
      assert(result);
      for(const step of result.steps)W.applyWave(task,step,RES,true);
      grid=result.board;W.deliver(task,grid);left--;
      assert.equal(task.ice.reduce((n,m)=>n+m,0),task.left.ice||0);
      assert.equal(task.letters.size,task.left.mail||0);
      assert(task.charge<=2);
    }
    if(W.taskWon(task)){
      assert.equal(W.rating(task,left),left>=4?3:left>=2?2:1);
      wins++;
    }
  }
  assert(wins>0,'Unsolved stage '+stage.name);
}
console.log('12 stages, ice, delivery, hints, charge and stars passed');
const S={places:[{b:'orchard',lv:1},{home:0},{b:'bakery',lv:1}],res:Object.fromEntries(RES.map(r=>[r.id,80]))};
const PLACES=[{x:34,y:30},{x:42,y:30},{x:50,y:30}];
const garden=env.HavenGarden.create({S,PLACES,isDecor:()=>false});
const market=env.HavenMarket.create({
  S,garden,img:()=>'',save(){},render(){},sheet(){},stars:()=>12,costChips:()=>'',lacking:()=>null,
  placeOf:id=>S.places.findIndex(p=>p.b===id),resName:id=>id,resGem:id=>id,
  canPay:cost=>Object.keys(cost).every(k=>S.res[k]>=cost[k]),
  pay(cost){for(const [k,n] of Object.entries(cost))S.res[k]-=n}
});
function press(mk,key,i){
  click({target:{closest(){return {isConnected:true,dataset:{mk,key,i}}}}});
}
const m=S.market;
assert.equal(garden.bonus(2),10);
[S.places[1],S.places[2]]=[S.places[2],S.places[1]];
assert.equal(garden.bonus(1),20);
market.open();
press('make');
assert.deepEqual([S.res.water,S.res.wheat,S.res.fruit,m.stock.bakery],[78,75,79,2]);
press('mode','hold');
market.newDay();
assert.equal(m.sales,0);
assert.equal(m.stock.bakery,2);
press('deliver');press('deliver');
assert.deepEqual([m.coins,m.stock.bakery,m.orders],[26,0,1]);
press('make');press('mode','bulk');
market.newDay();
assert.deepEqual([m.coins,m.stock.bakery,m.sales],[44,0,2]);
for(let i=0;i<3;i++)press('buy','wood');
assert.deepEqual([m.coins,m.bought,S.res.wood],[12,2,92]);
market.newDay();
assert.equal(m.bought,0);
m.coins=250;
press('plan',null,2);press('plan',null,2);press('plan',null,3);
assert.equal(m.coins,160);
const water=S.res.water;
press('make');
assert.equal(S.res.water,water);
S.res.wheat=0;
press('make');
assert.equal(m.stock.bakery,2);
console.log('Old towns, layout pricing, inventory, deliveries, sales, restocking and plans passed');
