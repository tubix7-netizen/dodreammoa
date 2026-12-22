/* node survival/scripture-smoke.cjs
   Use the original inventory, actions, clock and persistence inside the game closure. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
function tests(){
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(431);
  showIntro=toast=say=()=>{};
  let html='';
  layer=(panel,markup)=>{PANEL=panel;html=markup};
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy'};
  function fresh(seed){
    newGame('d40',seed);EN=[];GI=[];P.inv=P.eq.back?[P.eq.back]:[];P.act=null;PANEL=null;
    assert.deepEqual(scriptureKnown(),[]);
  }
  function resume(s){
    if(!s){saveGame();assert(!window.__svSaveErr);s=hasSave()}
    loadGame(s);sessionStart(false);PANEL=null
  }
  function near(actual,expected,eps=1e-7){
    assert(Math.abs(actual-expected)<=eps,'got '+actual+', expected '+expected)
  }
  function complete(){
    const action=P.act;assert(action);P.act=null;action.fn()
  }
  function snapshot(){
    return {mask:G.ev.wordMask,known:scriptureKnown().slice(),totals:scriptureTotals().slice()}
  }
  fresh(431);assert.equal(VS.length,24);
  // A scroll in a container is only a find. The durable effect begins when
  // it enters the player's inventory. Neither ownership nor reading is required later.
  const all=VS.map((_,i)=>i);
  for(const b of all){
    const stored=[],item={id:'scroll',n:1,b},before=snapshot();
    transferItem(stored,item);assert.deepEqual(snapshot(),before);
    if(b%2===0)transferItem(P.inv,stored.pop());
    else give('scroll',1,{b});
    const first=P.inv.find(it=>it.id==='scroll'&&it.b===b);
    assert(first);assert(scriptureLabel(b).trim());
    assert.deepEqual(scriptureKnown().slice().sort((a,b)=>a-b),all.slice(0,b+1));
    assert.equal(G.ev.wordMask,(1<<(b+1))-1);
    assert(!G.stats.read.includes(b));assert.notDeepEqual(scriptureTotals(),before.totals,'scroll '+b);
    const earned=snapshot();
    dropIt(first);assert(!P.inv.includes(first));assert.deepEqual(snapshot(),earned);
    lootMove('floor',[first],false,false);assert(P.inv.includes(first));assert.deepEqual(snapshot(),earned);
    if(b%2===0)give('scroll',1,{b});
    else transferItem(P.inv,{id:'scroll',n:1,b});
    assert.deepEqual(snapshot(),earned);
    for(let i=0;i<2;i++){
      readIt(first);complete();assert.equal(PANEL,'verse');
      assert(html.includes(scriptureLabel(b)));closePanel();
      assert.deepEqual(snapshot(),earned);assert.equal(G.stats.read.filter(x=>x===b).length,1)
    }
    for(const it of P.inv.slice())if(it.id==='scroll')dropIt(it)
  }
  assert.equal(cnt('scroll'),0);assert.equal(G.stats.read.length,24);
  const collected=snapshot();resume();assert.deepEqual(snapshot(),collected);
  openPray();assert(html.includes(VS[0][0])&&html.includes(VS[23][0]));closePanel();
  console.log('All 24 first acquisitions, duplicate gifts, drops, pickup, rereading and reload passed.');

  fresh(435);
  const blank=give('scroll',1);assert(Number.isInteger(blank.b)&&VS[blank.b]);
  readIt(blank);assert.equal(P.act.d,5);cancelAct();dropIt(blank);
  assert.deepEqual(G.stats.read,[]);resume();
  assert.deepEqual(scriptureKnown(),[blank.b]);assert.equal(cnt('scroll'),0);
  openPray();assert(html.includes(scriptureLabel(blank.b))&&!html.includes(VS[blank.b][1]));
  closePanel();

  fresh(432);
  // Recreate a pre-feature save containing both remembered passages and
  // unopened scrolls. A repeated passage across both sources counts once.
  saveGame();const old=hasSave();delete old.g.ev.wordMask;
  old.g.stats.read=[0,12,15];old.p.inv=packI([15,19,23,23].map(b=>({id:'scroll',n:1,b})));
  resume(old);
  assert.deepEqual(scriptureKnown().slice().sort((a,b)=>a-b),[0,12,15,19,23]);
  for(const [key,n] of Object.entries({calm:7,food:6,run:8,water:6,prayer:20}))
    assert.equal(scriptureBonus(key),n,key);
  const migrated=snapshot();assert.deepEqual(G.stats.read,[0,12,15]);
  P.inv.slice().forEach(dropIt);resume();assert.deepEqual(snapshot(),migrated);
  resume();assert.deepEqual(snapshot(),migrated);assert.deepEqual(G.stats.read,[0,12,15]);
  console.log('Old diary and unopened inventory migration, exact bonuses and stable second reload passed.');

  // Measured changes in the simulation, independent of the inventory text.
  fresh(436);
  function rate(sleep){
    Object.assign(P,{hp:50,hun:82,thi:83,ene:55,awake:200,sleep,running:false});
    needs(1,30);
    return {food:82-P.hun,water:83-P.thi,energy:Math.abs(P.ene-55),health:P.hp-50}
  }
  const normal=rate(false),rest=rate(true);
  for(const b of [3,9,12,17,19])give('scroll',1,{b});
  const learned=rate(false),asleep=rate(true);
  near(learned.food,normal.food*.94);near(learned.water,normal.water*.94);
  near(learned.energy,normal.energy*.94);near(learned.health,normal.health*1.12);
  near(asleep.energy,rest.energy*1.12);P.sleep=false;
  function run(){
    const x=P.x,y=P.y;
    P.run=true;P.sta=90;IN.ky=1;footwork(.05,0);assert(P.running);
    IN.ky=0;P.run=false;P.x=x;P.y=y;kineticsReset();
    return 90-P.sta
  }
  const beforeRun=run();give('scroll',1,{b:15});near(run(),beforeRun*.92);
  function lamp(){
    P.eq.off.c=100;P.lampOn=true;updPlayer(.05,10);return 100-P.eq.off.c
  }
  P.eq.off=give('lamp');const cost=lamp();
  give('scroll',1,{b:6});give('scroll',1,{b:7});near(lamp(),cost*.78);
  console.log('Measured hunger, thirst, health, energy, sleep, running and lamp costs passed.');

  fresh(433);
  function weary(){
    Object.assign(P,{hp:20,ene:15,sta:12,fear:85,hun:51,thi:42,awake:1075,bleed:0})
  }
  function state(){
    return [P.hp,P.ene,P.sta,P.fear,P.hun,P.thi,P.awake,P.prayT,P.prayN,P.bleed,P.xp.faith]
  }
  // Drive the real action timer up to the instant before completion. Ordinary
  // idle stamina and fear changes during that interval are separate from prayer.
  function elapsed(n){
    for(let i=0;i<n;i++){G.T+=.25*GMS;updPlayer(.25,.25*GMS)}
  }
  weary();const t0=P.prayT,initial=state();
  prayAct();assert.equal(P.act.d,4.5);cancelAct();assert.deepEqual(state(),initial);
  prayAct();elapsed(17);
  assert(P.act);assert.equal(P.prayT,t0);assert.equal(P.prayN,0);assert.equal(P.hp,20);
  cancelAct();elapsed(1);assert.equal(P.prayT,t0);assert.equal(P.prayN,0);
  prayAct();const started=P.act;prayAct();assert.equal(P.act,started);elapsed(18);
  assert(!P.act);assert(!window.__svErr);assert.equal(P.prayT,G.T);assert.equal(P.prayN,1);
  assert(P.hp>20&&P.ene>15);
  console.log('Prayer interruption and completion at 4.5 seconds passed.');

  fresh(434);weary();
  function apply(){
    const before=state(),p=prayerForecast();assert.deepEqual(state(),before);
    prayAct();assert.equal(P.act.d,4.5);complete();
    near(P.hp,Math.min(100,before[0]+p.hp));near(P.ene,Math.min(100,before[1]+p.ene));
    near(P.sta,Math.min(100,before[2]+p.sta));near(P.fear,Math.max(0,before[3]-p.peace));
    assert.deepEqual([P.hun,P.thi,P.awake],before.slice(4,7));
    assert.equal(P.bleed,before[9]);assert.equal(P.prayN,before[8]+1);assert.equal(P.prayT,G.T);
    return p
  }
  const base=apply(),last=G.T;
  assert.equal(base.wait,0);
  for(const k of ['hp','ene','sta','peace'])assert(base[k]>0,k);
  const prayed=state();resume(hasSave());assert.deepEqual(state(),prayed);
  weary();const immediate=prayerForecast();assert.equal(immediate.wait,90);
  G.T=last+45;const half=prayerForecast();assert.equal(half.wait,45);
  G.T=last+90;const full=prayerForecast();assert.equal(full.wait,0);
  for(const k of ['hp','ene','sta','peace','xp']){
    assert.equal(immediate[k],0);near(half[k],full[k]/2);near(full[k],base[k])
  }
  G.T=last+180;assert.deepEqual(prayerForecast(),full);
  apply();weary();G.T+=45;
  const partial=apply();near(partial.hp,base.hp/2);near(partial.peace,base.peace/2);
  assert.equal(prayerForecast().wait,90);
  weary();G.T+=90;P.bleed=1;openPray();assert.match(html,/출혈/);closePanel();
  const bleeding=apply();assert.equal(bleeding.hp,0);assert.equal(P.hp,20);
  assert(P.ene>15&&P.sta>12&&P.fear<85);
  weary();G.T+=90;const plain=prayerForecast();
  give('scroll',1,{b:23});assert.equal(scriptureBonus('prayer'),20);
  const blessed=apply();
  for(const k of ['hp','ene','sta','peace'])near(blessed[k],plain[k]*1.2);
  const saved=state(),remaining=prayerForecast();resume(hasSave());
  assert.deepEqual(state(),saved);assert.deepEqual(prayerForecast(),remaining);
  G.T+=90;Object.assign(P,{hp:99,ene:99,sta:99,fear:1});apply();
  assert.deepEqual([P.hp,P.ene,P.sta,P.fear],[100,100,100,0]);
  // A callback retained by the old world must not affect a reloaded run.
  prayAct();const stale=P.act.fn;resume(hasSave());const restored=state();
  stale();assert.deepEqual(state(),restored);
  console.log('Prayer recovery, 90-minute recharge, bleeding, permanent boost, caps and save continuity passed.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
