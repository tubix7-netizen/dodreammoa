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
load('fire-path.js');
load('cloud-sea.js');
load('market.js');
load('garden.js');
load('haven-work.js',s=>s.replace('globalThis.HavenWork={start,challenges,prepareStage}',
  'globalThis.HavenWork={challenges,newTask,deliver,applyWave,taskWon,rating,recommend,drumGain,DRUM_MAX}'));
vm.runInContext('let seed=1942; Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)',env);
const {HavenWork:W, Puzzle, CloudSea, HavenData:{RES}}=env;
assert.equal(W.challenges.length,36);
assert.equal(W.DRUM_MAX,8);
const cells=Array.from({length:49},(_,i)=>i);
const beats=cells.map(i=>Puzzle.beatCells(i));
const crosses=cells.map(i=>cells.filter(j=>i%7===j%7||Math.floor(i/7)===Math.floor(j/7)));
const plain=Puzzle.create(6);
assert.deepEqual([...beats[0]].sort(),[0,1,7]);
for(const marks of [[0,1],[0,1,1],[0,1,49]])assert.equal(Puzzle.drum(plain,marks,6),null);
// Three overlapping strikes ignite the shared fuse only once before gravity.
const fuse=new Set([16,17,18,25,32]);
const salvo=Puzzle.drum(plain,[9,16,17],6,fuse);
assert.deepEqual([...salvo.steps[0].rockets].sort(),[16,17,18,25,32]);
assert.equal(salvo.steps.flatMap(s=>s.rockets).length,5);
assert.equal(fuse.size,5);
assert(salvo.steps[0].removed.includes(39));
assert.equal(W.drumGain(salvo),1+Number(salvo.steps.length>1)+Number(salvo.steps.some(s=>s.made.length)));

// Greedily choose visible targets, omitting cells already hit by another beat.
function aim(grid,t,shape,n=1){
  const scores=grid.map((tile,i)=>1+CloudSea.weight(t.sky,i)+6*!!t.ice[i]+6*t.rockets.has(i)+
    5*t.letters.has(tile.id)+5*!!tile.p+3*!!(t.left.need&&RES[tile.c].id===t.stage.res));
  const marks=[];
  while(marks.length<n){
    const values=shape.map((group,i)=>marks.includes(i)?-1:group.reduce((a,j)=>a+scores[j],0));
    const i=values.indexOf(Math.max(...values));
    marks.push(i);
    for(const j of shape[i])scores[j]=0;
  }
  return marks;
}
// When no cloud was cleared, a valid swap grows exactly one on the
// advertised square. A tool must never tick the weather or move the whale.
const skyStage=W.challenges[35];
const cloudTest=W.newTask(skyStage,plain,{boost:'tool'});
assert.equal(cloudTest.charge,2,'one charge to start, one more from a tool partner');
const startClouds=cloudTest.left.clouds, startWhale=cloudTest.sky.whale;
const forecast=cloudTest.sky.forecast;
assert(forecast>=0&&!cloudTest.sky.clouds.has(forecast));
assert.equal(CloudSea.settle(cloudTest,false),false);
assert.equal(cloudTest.sky.whale,startWhale);
assert.equal(cloudTest.left.clouds,startClouds);
assert.equal(CloudSea.settle(cloudTest,true),true);
assert.equal(cloudTest.left.clouds,startClouds+1);
assert(cloudTest.sky.clouds.has(forecast));
assert.notEqual(cloudTest.sky.whale,startWhale);
const wave={removed:[forecast,cloudTest.sky.whale],made:[],fired:[{p:'row'}]};
CloudSea.hit(cloudTest,wave);
assert.equal(cloudTest.left.whale,skyStage.whale-2);
assert.equal(CloudSea.settle(cloudTest,true),false);
assert.equal(cloudTest.left.clouds,startClouds);
CloudSea.hit(cloudTest,{removed:[...cloudTest.sky.clouds],made:[],fired:[]});
assert.equal(CloudSea.settle(cloudTest,true),false);
assert.equal(cloudTest.sky.forecast,-1);
assert.equal(cloudTest.left.clouds,0);
let drumUses=0,toolUses=0;
for(const stage of W.challenges){
  if(stage.id<24)assert.equal(!!stage.rockets,stage.id>=12);
  assert.equal(!!stage.clouds,stage.id>=24);
  if(stage.clouds){
    const all=[...stage.clouds,...stage.rockets||[],...stage.mail||[],
      ...stage.ice||[],...stage.thick||[],...new Set(stage.route||[])];
    assert(all.every(i=>cells.includes(i)));
    assert.equal(all.length,new Set(all).size);
  }
  assert(stage.goals.length<=3);
  if(stage.rockets){
    assert(stage.rockets.length>=6);
    assert.equal(new Set(stage.rockets).size,stage.rockets.length);
    assert(stage.rockets.every(i=>cells.includes(i)));
  }
  const primed=Puzzle.prime(plain,stage.id);
  const [a,b]=cells.filter(i=>primed[i].p);
  assert(plain.every((t,i)=>!t.p&&t.id===primed[i].id&&t.c===primed[i].c));
  const preview=Puzzle.preview(primed,a,b,6,new Set(stage.rockets));
  assert(preview.duet&&preview.fired.length===2);
  assert.equal(Puzzle.resolve(primed,a,b,6,new Set(stage.rockets)).steps[0].removed.length,preview.hit.size);
  let wins=0;
  for(let game=0;game<20;game++){
    let grid=Puzzle.prime(Puzzle.create(6),stage.id),left=stage.moves,meter=2,fever=0;
    const task=W.newTask(stage,grid);
    assert.equal(W.rating(task,left),0);
    while(left>0&&!W.taskWon(task)){
      let result,swap=false;
      if(meter===W.DRUM_MAX){
        // A fever: single strokes at the best cells; the closing three below.
        fever=fever||5;const [hit]=aim(grid,task,beats);
        result=--fever?Puzzle.beat(grid,hit,6,task.rockets):Puzzle.drum(grid,aim(grid,task,beats,3),6,task.rockets);
        if(!fever){meter=0;drumUses++}
      }else if(task.charge>=2||task.charge===1&&left<=2){
        const cross=task.charge>=2;
        const [target]=aim(grid,task,cross?crosses:cells.map(i=>[i]));
        result=Puzzle.use(grid,target,cross?'cross':'hammer',6,task.rockets);
        task.charge=0;toolUses++;
      }else{
        const move=W.recommend(task,grid,RES);
        assert(move);
        result=Puzzle.resolve(grid,move.a,move.b,6,task.rockets);
        const gain=W.drumGain(result);
        assert(gain>=1&&gain<=3);
        meter=Math.min(W.DRUM_MAX,meter+gain);
        swap=true;left--;
      }
      assert(result);
      const charge=task.charge;
      for(const step of result.steps){
        const boom=task.left.boom||0;
        assert.equal(new Set(step.rockets).size,step.rockets.length);
        assert(step.rockets.every(i=>task.rockets.has(i)&&step.removed.includes(i)));
        W.applyWave(task,step,RES,swap&&step===result.steps[0]);
        assert.equal(task.left.boom||0,Math.max(0,boom-step.fired.length));
        assert.equal(task.rockets.size,task.left.rockets||0);
      }
      if(task.sky){
        const {whale,forecast,cleared,turn}=task.sky;
        const size=task.left.clouds;
        const spread=CloudSea.settle(task,swap);
        assert.equal(spread,swap&&size>0&&!cleared&&forecast>=0);
        assert.equal(task.left.clouds,size+Number(spread));
        assert.equal(task.sky.turn,turn+Number(swap));
        if(!swap)assert.equal(task.sky.whale,whale);
        if(task.sky.forecast>=0)assert(!task.sky.clouds.has(task.sky.forecast));
      }
      grid=result.board;W.deliver(task,grid);
      assert.equal(task.ice.reduce((n,m)=>n+m,0),task.left.ice||0);
      assert.equal(task.letters.size,task.left.mail||0);
      assert(task.charge<=2,'two charges at most until the bag is bought');
      if(!swap)assert.equal(task.charge,charge);
    }
    if(W.taskWon(task)){
      assert.equal(W.rating(task,left),left>=4?3:left>=2?2:1);
      wins++;
    }
  }
  assert(wins>0,'Unsolved stage '+stage.name);
}
assert(drumUses>0&&toolUses>0);
console.log('36 stages, cloud forecasts, whale encounters, starter duets, fireworks, drums, ice, delivery, hints, charge and stars passed');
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
m.coins=65;for(let i=0;i<3;i++)press('buy','wood');
assert.deepEqual([m.coins,m.bought,S.res.wood],[5,2,92]);
market.newDay();
assert.equal(m.bought,0);
m.coins=2500;
press('plan',null,2);press('plan',null,2);press('plan',null,3);
assert.equal(m.coins,1500);
const water=S.res.water;
press('make');
assert.equal(S.res.water,water);
S.res.wheat=0;
press('make');
assert.equal(m.stock.bakery,2);
console.log('Old towns, layout pricing, inventory, deliveries, sales, restocking and plans passed');
