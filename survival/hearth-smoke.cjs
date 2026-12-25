/* Inventory containers, six recoveries and unattended craft jobs. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(428);
  let panel='';
  layer=(k,html)=>{PANEL=k;panel=html};
  function start(seed,job='medic',risk='normal'){
    setup={job,risk,trait:'plain',death:'legacy'};
    newGame('d40',seed);EN=[];P.act=null;PANEL=null;
    // The road starts with empty hands; these errands start once a bag is found.
    assert.equal(P.eq.back,null);P.eq.back=give(job==='scout'?'pack':'wrap')
  }
  function finish(){
    const a=P.act;assert(a);P.act=null;a.fn();return a.fn
  }
  function restore(){
    saveGame();assert(!window.__svSaveErr);
    loadGame(hasSave());sessionStart(false);PANEL=null;EN=[]
  }
  function work(i,k){hearthOpen(i);assert.equal(PANEL,'hearth');hearthChoose(i,k)}
  function near(p){
    const k=I(p.x,p.y),spot=[1,-1,MW,-MW].map(d=>k+d).find(t=>!solid(t)&&bid[t]===p.b);
    assert(spot!=null);Object.assign(P,{x:spot%MW+.5,y:(spot/MW|0)+.5});assert(hearthNear(p));
    return OB[oid[k]]
  }
  for(let seed=419;seed<=430;seed++){
    start(seed,seed%2?'scout':'medic',seed%3?'normal':'hard');
    const b=G.ev.hearthBook;
    assert(b,'seed '+seed);assert.equal(new Set(b.sites.map(p=>p.b)).size,6);
    assert.equal(P.eq.back.id,seed%2?'pack':'wrap');
    assert.equal(capW(),(seed%3?10:8)+(seed%2?10:0));
    for(const p of b.sites){
      assert.equal(p.name,furnishingName(OB[oid[I(p.x,p.y)]]));assert.notEqual(p.b,G.home);assert.equal(BL[p.b].type,'house');
      assert(journeyRoute(countryCell(P),I(p.x,p.y),true));assert(hearthPart(OB[oid[I(p.x,p.y)]])>=0)
    }
  }
  start(420);
  const syrup=give('fig',2,{sp:G.T+240}),grapes=give('grapes',2,{sp:G.T+22});
  assert.equal(pantryRows()[0],grapes);assert.equal(pantryRows()[1],syrup);
  assert.match(pantryPanel(),/22분 남음/);G.T+=22;assert.equal(pantryRows()[0],syrup);
  assert.match(pantryPanel(),/상한 음식 2개/);
  const cloth=P.eq.back;
  assert(usesBag());assert.equal(carryName(),'보자기');assert.equal(capW(),10);
  assert(!lootStore(cloth,'floor'));dropIt(cloth);lootWork(cloth,'salvage');assert(!P.act);
  equipIt(cloth);assert(P.inv.includes(cloth)&&P.eq.back===cloth);
  P.eq.back=null;assert.equal(capW(),5);give('log',2);assert.equal(lootPlan([{id:'oil',n:1}],false).n,0);
  take('log',2);retieBag(cloth);
  const pack=give('pack');equipIt(pack);assert.equal(capW(),20);
  give('log',6);equipIt(cloth);assert.equal(P.eq.back,pack);
  take('log',6);equipIt(cloth);assert.equal(capW(),10);
  const sites=JSON.stringify(G.ev.hearthBook.sites);restore();
  assert.equal(P.eq.back.id,'wrap');assert(P.inv.includes(P.eq.back));
  assert.equal(JSON.stringify(G.ev.hearthBook.sites),sites);
  nightBook();assert.match(panel,/여섯 집/);assert.match(panel,/집 화덕/);assert.match(panel,/나귀/);
  work(0,'part0');assert(G.ev.pin);assert(!P.act);assert.match(G.ev.pin.label,/버들 테/);
  const base=journeyRoom(BL[G.home]);
  for(const [j,p] of G.ev.hearthBook.sites.entries()){
    const i=j>>1,k='part'+(j%2),o=near(p);
    const opts=[];hearthOffer(o,opts);assert.equal(opts.length,1);opts[0].fn();
    assert.match(panel,/살피기/);hearthChoose(i,k);assert(P.act);cancelAct();assert(!p.got);
    work(i,k);Object.assign(P,base);finish();assert(!p.got);near(p);
    work(i,k);finish();assert(p.got);assert.equal(hearthPart(o),-1);
    work(i,k);assert(!P.act);
  }
  work(0,'fix');assert(!P.act);
  Object.assign(P,base);assert(hearthHome());
  P.inv=[P.eq.back];give('cloth',1);give('plank',1);give('nails',2);
  for(let i=0;i<3;i++){
    work(i,'fix');cancelAct();assert(!G.ev.hearthBook.shops[i].built);
    work(i,'fix');finish();assert(G.ev.hearthBook.shops[i].built)
  }
  assert.equal(cnt('cloth')+cnt('nails')+cnt('plank'),0);
  give('grapes',3,{sp:G.T+1});work(0,'put0');G.T+=2;finish();
  assert.equal(cnt('grapes'),3);assert(!G.ev.hearthBook.shops[0].due);
  for(let i=0;i<3;i++){
    for(const [id,n] of HEARTH[i].recipes[0][3])give(id,n);
    work(i,'put0');finish();work(i,'put0');assert(!P.act);
    work(i,'take');assert(!P.act);
  }
  assert.equal(cnt('grapes'),3);
  closePanel();const due=G.ev.hearthBook.shops[0].due;caveEnter(false);EN=[];G.T=due;restore();
  assert(inCave());work(0,'take');assert(!P.act);
  closePanel();caveLeave();Object.assign(P,base);restore();
  assert.equal(hearthPhase(G.ev.hearthBook.shops[0]),'ready');
  give('log',20);work(0,'take');assert(!P.act);assert.equal(cnt('raisins'),0);take('log',20);
  for(let i=0;i<3;i++){
    const [id,n]=HEARTH[i].recipes[0],before=cnt(id);
    work(i,'take');const repeat=finish();repeat();assert.equal(cnt(id),before+n);
    work(i,'take');assert(!P.act);
    const [id2,n2,h,req]=HEARTH[i].recipes[1];
    for(const [key,m] of req)give(key,m);
    work(i,'put1');finish();G.T+=h*60;const prev=cnt(id2);work(i,'take');finish();assert.equal(cnt(id2),prev+n2);
  }
  restore();assert(G.ev.hearthBook.shops.every(q=>q.done&&hearthPhase(q)==='built'));
  start(420,'scout','story');assert(usesBag());assert.equal(capW(),24);
  start(420,'medic');delete G.ev.leanDays;delete G.ev.bare;delete G.ev.hearthBook;P.eq.back=null;P.inv=[];
  restore();assert(!usesBag());assert.equal(capW(),10);assert.equal(cnt('wrap'),0);assert(G.ev.hearthBook);
  console.log('Equipped containers, all six sites, routes, job interruptions, timing, full bag, cave and legacy saves passed.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
