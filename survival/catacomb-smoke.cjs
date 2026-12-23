/* node survival/catacomb-smoke.cjs
   Follow one crop at a time, with real cave floors, saves and survival costs. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};

function tests(){
  let html='';
  layer=(name,body)=>{PANEL=name;html=body};
  openMap=showIntro=toast=say=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(426);
  function visit(id){
    closePanel();
    const o=catacombSite(id);
    const route=journeyRoute(countryCell(P),I(o.x,o.y),true);assert(route);
    if(route.length)Object.assign(P,route.at(-1));
    findCtx();assert(nearActions.some(a=>a.fn===catacombOpen));
    assert(catacombNear(id));
  }
  function press(k){
    const before=PANEL;
    if(k!=='confirm')catacombOpen();
    assert(expeditionAct('catWork',null,k));
    if(k==='confirm'&&before!=='catacombEnd')assert(!G.over)
  }
  function done(k){
    press(k);const a=P.act;
    assert(a,'expected '+k+' at hour '+catacombHours(catacombState()));P.act=null;a.fn()
  }
  function reload(save=hasSave()){
    closePanel();loadGame(JSON.parse(JSON.stringify(save)));sessionStart(false);
    assert(inCave())
  }
  function pass(minutes){
    closePanel();
    for(let r=minutes;r>0;r-=5){
      let gm=Math.min(5,r);
      G.T+=gm;provisionTick(gm/GMS,gm);needs(gm/GMS,gm);sleepCheck();assert(!G.over)
    }
  }
  for(const risk of ['hard','normal']){
    setup={job:'scout',trait:'plain',risk,death:'legacy'};
    newGame('d40',420);G.ev.keys.made.catacomb=1;
    for(const id of Object.keys(catacombCost)){
      const qty=OB.flatMap(o=>o.inv||[]).reduce((n,it)=>n+(it.id===id?(it.n||1):0),0);
      assert(qty>=catacombCost[id],risk+' missing '+id)
    }
  }
  assert(!G.ev.catacomb);assert.match(catacombStatus(),/피신함/);
  press('seed');assert(!P.act);press('pin');assert.equal(G.ev.pin.x,caveMouth().x);
  closePanel();caveEnter(false);EN=[];
  saveGame();reload();assert(!G.ev.catacomb);
  visit(1);press('seed');assert(!P.act);press('build');assert(!P.act);
  press('pin');assert.equal(G.ev.pin.x,catacombSite(2).x+.5);
  visit(2);done('seed');press('seed');assert(!P.act);
  visit(1);P.inv=P.eq.back?[P.eq.back]:[];give('plank');give('cloth',2);give('skin',1,{c:1});
  press('build');assert(!P.act);give('ejar');
  press('build');assert(P.act);cancelAct();assert.equal(cnt('ejar'),1);
  done('build');assert(!cnt('ejar')&&!cnt('plank')&&!cnt('cloth'));
  press('build');assert(!P.act);
  assert.equal(catacombState().water,0);
  press("wait");assert.equal(waitSpeed,4);waitToggle();assert.equal(waitSpeed,1);
  const base=hasSave();
  // Outside days refill a finite jar, never the residence clock.
  done('water');assert.equal(provisionWater().good,0);
  press('water');assert(!P.act);
  pass(359);assert.equal(catacombState().water,0);
  pass(1);assert.equal(catacombState().water,1);
  done('fill');assert.equal(provisionWater().good,1);
  press('fill');assert(!P.act);
  pass(600);saveGame();reload();
  assert.equal(catacombHours(catacombState()),16);
  caveLeave();G.T+=8*DAYMIN;
  press('pick');assert(!P.act);
  closePanel();caveEnter(false);visit(1);assert.equal(catacombHours(catacombState()),0);
  assert.equal(catacombState().water,4);done('pick');assert.equal(catacombState().meals,2);
  press('pick');assert(!P.act);
  for(let i=0;i<4;i++)done('fill');
  assert.equal(catacombState().water,0);press('fill');assert(!P.act);
  // A partial job can't transfer stock across floors, nor can dirty water irrigate.
  reload(base);waterCont()[0].bad=1;press('water');assert(!P.act);
  delete waterCont()[0].bad;press('water');const stale=P.act.fn;
  caveLeave();stale();assert.equal(provisionWater().good,1);
  reload(base);assert.equal(catacombState().due,0);
  // Three complete days. Start each crop by hand, sleep, drink and eat from
  // the shelter. Neither a save nor opening the panel can choose the ending.
  for(let d=0;d<3;d++){
    done('water');pass(12*60);
    press('pick');assert(!P.act);
    done('drink');press('sleep');assert(P.sleep);
    pass(8*60);assert(!P.sleep);
    done('pick');done('eat');done('drink');
    if(d===1){saveGame();reload();assert.equal(catacombHours(catacombState()),44)}
    pass(239);press('stay');assert.equal(PANEL,'catacomb');
    pass(1);
  }
  assert.equal(catacombState().picked,3);
  assert(catacombReady(catacombState()));assert(!G.over);
  press('confirm');assert(!G.over);
  visit(2);press('stay');assert.equal(PANEL,'catacomb');
  visit(1);P.bleed=1;press('stay');assert.equal(PANEL,'catacomb');P.bleed=0;
  saveGame();const enough=hasSave();
  while(catacombState().water>0)done('fill');
  assert(!catacombReady(catacombState()));reload(enough);
  // Even a full cellar has to last until seven tenths of the journey.
  visit(1);press('stay');assert.equal(PANEL,'catacomb');assert.match(catacombStatus(),/29일째 아침 8시부터/);
  survivalFinal('catacomb','');assert(!G.over);
  G.T=28*DAYMIN+T0;saveGame();reload();
  visit(1);press('stay');assert.equal(PANEL,'catacombEnd');assert.match(html,/결말/);
  closePanel();assert(!G.over);saveGame();reload();
  press('stay');press('confirm');
  assert.equal(G.over,2);assert.equal(codexState().result,'catacomb');
  assert.equal(hasSave().g.ev.testimony.result,'catacomb');
  console.log('Catacomb passed: shelter, finite water, irrigation, meals, sleep, save and resume, 72 hours and explicit ending.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
