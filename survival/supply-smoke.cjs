/* node survival/supply-smoke.cjs
   Run the surface simulation with only the browser shell and disk replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(425);
  function fresh(risk='normal',trait='plain'){
    setup={job:'scout',risk,trait,death:'legacy'};
    newGame('d40',420);
    EN=[];GI=[];P.inv=[];P.eq={};P.act=null;
    // Exercise the original 4.25 portage rules. New equipped containers are tested in hearth-smoke.cjs.
    delete G.ev.leanDays;delete G.ev.bare;PANEL=null
  }
  function complete(){const a=P.act;assert(a);P.act=null;a.fn()}
  function scatter(...stacks){
    GI.length=0;
    for(const it of stacks)GI.push({x:P.x,y:P.y,it});
    return floorItems().map(g=>g.it)
  }
  fresh('story');assert.equal(capW(),14);
  fresh('hard');assert.equal(capW(),8);
  fresh('normal','strong');assert.equal(capW(),15);
  fresh();assert.equal(capW(),10);
  P.eq.back=give('pack');assert.equal(capW(),20);
  P.eq.belt=give('belt');assert.equal(capW(),28);
  P.eq={};P.inv=[];
  assert.match(loadAdvice(8.01,10),/둔화/);
  assert.match(loadAdvice(10.01,10),/질주/);
  const scraps=[{id:'stick',n:1,c:19},{id:'egg',n:3},{id:'bread',sp:G.T-2,n:2},
    {id:'skin',bad:1,c:2},{id:'bottle',c:1,bad:2},{id:'log',n:5}];
  assert.equal(supplyPlan(scraps).n,0);
  let offered=scatter(...scraps,{id:'balm',n:1},{id:'skin',c:3},{id:'bandage',n:7},{id:'bread',n:2,sp:G.T+600});
  P.bleed=1;
  const plan=supplyPlan(offered);
  assert.equal(plan.moves[0].it.id,'bandage');
  assert.equal(plan.n,8);
  // Starting, cancelling and retrying must not duplicate food or lose a partial stack.
  lootMove('floor',offered,false,false,true);assert(P.act);P.act=null;
  assert.equal(P.inv.length,0);assert.equal(GI.length,offered.length);
  lootMove('floor',offered,false,false,true);complete();
  assert.equal(cnt('bandage'),4);assert.equal(cnt('balm'),1);assert.equal(cnt('bread'),2);
  assert.equal(cnt('skin'),1);assert.equal(GI.find(g=>g.it.id==='bandage').it.n,3);
  assert.equal(supplyPlan(floorItems().map(g=>g.it)).n,0);
  // A preference cannot turn spoiled food or unsafe water into a recommendation.
  G.ev.pickList={log:1,skin:1,egg:1,bottle:1,balm:-1,bread:1};
  const next=supplyPlan(scraps.concat({id:'balm',n:1}));
  assert.equal(next.moves.length,1);assert.equal(next.moves[0].it.id,'log');
  assert(next.w+invW()<=capW());
  saveGame();loadGame(hasSave());sessionStart(false);
  assert.equal(lootPref('log'),1);assert.equal(lootPref('balm'),-1);assert.equal(capW(),10);
  const old=hasSave();delete old.g.ev.portage;delete old.g.ev.pickList;
  loadGame(old);sessionStart(false);
  assert.equal(lootPref('log'),0);assert.equal(capW(),14);
  fresh();
  offered=scatter({id:'bread',sp:G.T+1,n:3});
  lootMove('floor',offered,false,false,true);G.T+=2;complete();
  assert.equal(cnt('bread'),0);assert.equal(GI.length,1);
  // Selection stays below the limit. Only an explicit transfer may overload.
  G.ev.pickList={log:1};
  offered=scatter({id:'log',n:8});
  lootMove('floor',offered,false,false,true);complete();
  assert.equal(invW(),10);assert.equal(GI[0].it.n,4);
  assert.equal(supplyPlan(offered).n,0);assert.equal(lootPlan(offered,false).n,1);
  lootMove('floor',offered,false,false);complete();
  assert.equal(invW(),12.5);assert.equal(GI[0].it.n,3);
  assert.equal(lootPlan(offered,false).n,0);
  fieldGain('fish',2);assert.equal(cnt('fish'),0);
  assert.equal(GI.at(-1).it.n,2);assert.equal(GI.at(-1).it.sp,G.T+IT.fish.sp);
  P.inv=[];GI=[];give('log',3);fieldGain('log',2);
  assert.equal(invW(),10);assert.equal(GI[0].it.n,1);
  take('log',1);give('nails',1);assert.equal(invW(),7.52);
  fresh();
  give('bread',1,{sp:G.T-5});
  offered=scatter({id:'bread',n:1,sp:G.T+100});
  lootMove('floor',offered,false,false,true);
  assert.equal(beltStack('bread').amount,1);
  assert.equal(beltStack('bread').it.sp,G.T+100);
  transferItem(P.inv,{id:'bread',n:1,sp:G.T+100});
  assert.equal(P.inv.length,2);assert.equal(beltStack('bread').amount,2);
  // A sword that cannot be wielded is no substitute for a usable staff.
  P.inv=[];
  const sword={id:'sword',n:1},staff={id:'staff',n:1,c:60};
  assert.equal(supplyPlan([sword,staff]).n,2);
  P.inv=[sword];assert.equal(supplyPlan([staff]).n,1);
  P.xp.faith=140;assert.equal(supplyPlan([staff]).n,0);
  fresh('hard');
  const well=OB.find(o=>o.t==='well'&&!o.dry);
  P.x=well.x-.5;P.y=well.y+.5;P.thi=30;
  give('log',3);give('skin',4);
  assert.equal(invW(),8.7);assert.equal(provisionCarry(),8);
  provisionFill(well,'fill');complete();
  assert.equal(invW(),10.3);assert.equal(provisionCarry(),0);
  provisionFill(well,'drink');complete();assert.equal(P.thi,100);
  assert.equal(invW(),10.3);
  console.log('Supply selection, risk, quotas, cancellation, freshness, capacity, field overflow, preferences and legacy saves passed.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
