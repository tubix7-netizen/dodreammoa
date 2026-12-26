/* node survival/table-smoke.cjs
 * Use real terrain, inventories, watch paths and the regular save format. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(424);
  const dt=.05;
  const patrol=()=>EN.filter(e=>e.watch?.table&&!e.dead);
  const loc=k=>[k%MW+.5,(k/MW|0)+.5];
  function reload(){
    saveGame();assert(!window.__svSaveErr,window.__svSaveErr);
    loadGame(hasSave());NZ=[];FX=[];computeVis();sessionStart(false)
  }
  function at(t){
    G.T=t;G.lh=hourF()|0;tableTick(dt);computeVis();findCtx()
  }
  function start(seed,risk,view='quarter'){
    setup={job:'scout',risk,trait:'plain',death:'legacy',view};
    newGame('d40',seed);EN=[];NZ=[];PANEL=null;
    for(const h of [480,780,1160,1439,1440,1799.99]){
      at(h);
      if(h===780)reload();
      assert(!G.ev.tableBook&&!tableToday()&&!tableHere()&&!tableGoal());
      assert(!nearActions.some(a=>a.table));assert.equal(patrol().length,0);
      assert.equal(civilianList().length,0,'alone until dawn');
      assert(firstSolitude()&&!stalkMay());
      assert(dispatchStory(null,null,true).includes('홀로 맞는 첫밤'))
    }
    at(1800);assert(tableHere(),'at home table');
    assert(!dispatchStory(null,null,true).includes('홀로 맞는 첫밤'));
    assert.equal(tableToday().phase,'letter');
    assert.equal(tableGoal().table,'letter');
    assert(nearActions.some(a=>a.fn===tableLetter));assert(!patrol().length);
  }
  function go(choice){
    PANEL='table';tableBegin(choice);
    assert.equal(tableToday().phase,'door');assert.equal(tableGoal().table,'door');
    assert(!PANEL);
    return tableToday()
  }
  function door(open=false){
    const g=tablePorts()[0];assert(g);
    if(open)st[g.k]=DOORO;
    [P.x,P.y]=loc(g.inside);
    P.fa=Math.atan2((g.k/MW|0)+.5-P.y,g.k%MW+.5-P.x);
    computeVis();findCtx(g.k);assert(tableDoor(g.k));assert(nearActions.some(a=>a.table&&a.cell===g.k),'delivery by door');
    return g.k
  }
  function deliver(k){
    const offer=nearActions.find(a=>a.cell===k&&a.table);assert(offer);
    offer.fn();
    const act=P.act;assert(act);P.act=null;act.fn();
    assert.equal(tableToday().phase,'quiet');
    return act;
  }
  function tick(s){
    for(let j=0;j<Math.round(s/dt);j++){G.T+=dt*GMS;tableTick(dt)}
  }
  function share(seed,risk,view){
    start(seed,risk,view);
    const home=[P.x,P.y],before=cnt('bread');
    const initial=go('share');
    assert.equal(initial.item,'bread');assert.equal(before,cnt('bread'));
    tick(3);
    assert.equal(patrol().length,risk==='story'?0:1);
    if(patrol().length)assert(!visE(patrol()[0]),'never spawn in view');
    reload();assert.equal(tableToday().phase,'door');
    assert.equal(patrol().length,risk==='story'?0:1);
    const k=door(view==='first');
    tableDeliver(tableToday(),k);assert(P.act);cancelAct();
    assert(!P.act);assert.equal(before,cnt('bread'));assert.equal(tableToday().phase,'door');
    const act=deliver(k);act.fn();
    assert.equal(before-1,cnt('bread'));assert.equal(tableGoal().table,'quiet');
    P.sneak=true;P.running=false;tick(1);
    assert(tableToday().still>.5);
    EN.push({s:'chase',seen:true,x:P.x+1,y:P.y});tick(.1);EN.pop();
    assert.equal(tableToday().still,0);
    reload();P.sneak=true;tick(18);
    assert.equal(tableToday().phase,'safe');assert.equal(cnt('bread'),before-1);
    assert(patrol().length<=1);
    const chest=OB.find(o=>o.b===G.home&&o.t==='chest'&&o.inv);
    assert(chest);const gift=JSON.stringify(chest.inv);tick(10);
    assert.equal(JSON.stringify(chest.inv),gift);
    reload();assert.equal(tableToday().phase,'safe');
    [P.x,P.y]=home;at(2*DAYMIN+420);assert.equal(tableToday().i,1);
    assert.equal(tableToday().phase,'letter');
    give('cloth',1);const second=go('share'),due=second.until;
    go('call');assert.equal(tableToday().until,due,'changing plans cannot reset timer');
    at(due+.01);assert.equal(tableToday().phase,'late');
    at(3*DAYMIN+420);assert.equal(tableToday().i,2);
    const third=go('call');assert.equal(third.item,'');
    const count=cnt('oil');deliver(door());assert.equal(cnt('oil'),count);
    assert(NZ.some(z=>z[2]>=15),'knocking must create real noise');
    at(4*DAYMIN+420);assert(!tableToday());assert(!tableGoal());
    lesson={};assert(!tableHere());lesson=null
  }
  // The same threat is useful before any of the letters arrive.
  function solo(){
    setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};
    newGame('d40',1484);EN=[];NZ=[];PANEL=null;
    const g=tablePorts()[0],k=g.k;
    [P.x,P.y]=loc(g.inside);computeVis();lck[k]=0;
    const observed=firstNightStock(),before=JSON.stringify(P.inv);
    assert(!observed.closed&&observed.doors>=2&&observed.food>=1&&observed.water>0);
    assert(dispatchStory(null,null,true).includes('홀로 맞는 첫밤'));
    assert.equal(JSON.stringify(P.inv),before,'viewing supplies must not spend them');
    const kit=P.inv;P.inv=[{id:'bottle',bad:1,c:2},{id:'fish',n:3}];
    assert.equal(firstNightStock().food+firstNightStock().water,0,'exclude raw food and dirty water');
    P.inv=kit;
    let health=shp[k];assert(health>0);
    assert(!braceReady(k));doorCommand(k).fn();assert(braceReady(k));
    assert.equal(firstNightStock().shut,observed.shut+1);
    findCtx(k);const push=nearActions.find(a=>a.cell===k&&a.lb==='문 받치기');assert(push);
    P.sta=38;push.fn();assert.equal(P.act.brace,k);
    hitStruct(k,10);assert.equal(P.sta,24);assert.equal(shp[k],health-3);
    hitStruct(k,10);assert(!P.act);assert.equal(P.sta,10);
    hitStruct(k,10);assert.equal(shp[k],health-16);
    P.sta=60;push.fn();assert(P.act);cancelAct();hitStruct(k,10);
    assert.equal(P.sta,60);assert.equal(shp[k],health-26);
    [P.x,P.y]=loc(g.out);assert(!braceReady(k));push.fn();assert(!P.act);
    [P.x,P.y]=loc(g.inside);push.fn();reload();
    assert(!P.act);assert.equal(shp[k],health-26);
    assert.equal(lck[k],PLAYER_BOLT);
    for(let h=8;h<24;h++){
      at(h*60+1);chronicleTick(.05,.06);journeyDue();settlersTick(.05,.06);roadTick(.05);
      assert.equal(civilianList().length,0,'visitors at '+h);assert(!G.ev.tableBook)
    }
    OPT.sense=1;OPT.dread=1;listenReset();
    const boot={x:P.x+.7,y:P.y+.1,t:'legion',s:'chase',seen:1};
    hearPassingStep(boot,1,.9);assert.equal(shortSteps.length,1);
    const trace=JSON.stringify(shortSteps[0]);boot.x+=5;
    assert.equal(JSON.stringify(shortSteps[0]),trace);
    listenTick(1);assert.equal(shortSteps.length,0);
    hearPassingStep(boot,12,.9);assert.equal(shortSteps.length,0);
    OPT.sense=0;hearPassingStep(boot,3,.9);assert.equal(shortSteps.length,0);
    OPT.sense=1;startListening();hearPassingStep(boot,3,.9);assert.equal(shortSteps.length,0);
    listenReset()
  }
  function buttons(){
    const f=compatibilityTap(),button={getAttribute:()=>'tableGo'};
    const mouse={button:0,target:{closest:()=>button},timeStamp:100};
    const click={pointerType:'touch',timeStamp:120};
    const bad={...button};
    f.down(mouse);assert(f.consume(click,button));assert(!f.consume(click,button));
    f.down(mouse);assert(!f.consume(click,bad),'a redraw changed the target');
    f.down(mouse);assert(!f.consume({...click,timeStamp:800},button));
    for(const type of ['pointerdown','pointerup','pointercancel']){
      f.pointer({type,pointerType:'touch',timeStamp:90});f.down(mouse);
      assert(!f.consume(click,button),'a real touch owns its compatibility click')
    }
    f.down({...mouse,timeStamp:1500});
    assert(f.consume({...click,timeStamp:1510},button));
    f.down({...mouse,timeStamp:2100});f.pointer({pointerType:'mouse',timeStamp:2101});
    assert(!f.consume({...click,timeStamp:2110},button))
  }
  buttons();
  solo();
  share(83,'normal','quarter');share(105,'hard','first');share(94,'story','quarter');
  console.log('Day one alone, letters, doors, watches, inventory, deadlines and persistence OK')
}
vm.runInNewContext(src.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
