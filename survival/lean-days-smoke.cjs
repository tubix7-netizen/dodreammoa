/* node survival/lean-days-smoke.cjs — supplies, use checks, storage and well closures. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=showCard=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(428);
  function start(risk){
    setup={job:'medic',risk,trait:'plain',death:'legacy'};
    newGame('d40',420);EN=[];PANEL=null;P.eq.back=give('wrap')
  }
  function finish(){const a=P.act;assert(a);P.act=null;a.fn()}
  function restore(){
    saveGame();assert(!window.__svSaveErr);
    loadGame(hasSave());sessionStart(false);PANEL=null;EN=[]
  }
  function near(o){
    const d=D8.slice(0,4).find(([x,y])=>!solid(I(o.x+x,o.y+y)));assert(d);
    P.x=o.x+d[0]+.5;P.y=o.y+d[1]+.5
  }
  const dry=RC.find(r=>r.lean&&r.id==='matzo');
  assert(dry);
  const bread=o=>o.inv?.find(it=>it.id==='bread');
  const home=()=>OB.find(o=>o.b===G.home&&o.t==='chest');
  const wells=()=>OB.filter(o=>o.t==='well'&&!o.dry);
  const dawn=d=>(d-1)*DAYMIN+360;
  start('normal');assert(leanDays());
  const beginning=bread(P),stored=bread(home());
  const bakery=OB.find(o=>BL[o.b]?.type==='bakery'&&bread(o));
  assert(bakery);assert.equal(bread(bakery).sp,T0+36*60);
  assert.equal(beginning.sp,T0+2*DAYMIN);assert.equal(stored.sp,beginning.sp);
  assert.equal(leanHunger(beginning),26);
  G.T=beginning.sp-720;assert.equal(leanHunger(beginning),16);
  assert.match(itName(stored),/굳은/);assert.match(itSub(stored),/12시간/);
  assert(spoiled(bread(bakery)));
  P.hun=10;eatIt(beginning);assert.equal(P.hun,26);assert.equal(G.stats.eat,1);
  G.T=stored.sp-23;assert.match(itSub(stored),/23분/);
  G.T=stored.sp;assert(spoiled(stored));assert.match(itName(stored),/상한/);
  restore();assert(leanDays()&&spoiled(bread(home())));
  near(home());home().srch=1;lootMove(home(),[bread(home())],true,false,false);
  if(P.act)finish();assert(!bread(home()));assert(spoiled(bread(P)));
  const old=bread(P),at=G.T,before=P.hun,faith=P.xp.faith,person={};
  // Eating it is a choice with a warning first; nobody else is offered it.
  assert(itActs(old).some(a=>a[0]==='eat'));
  {const shown=layer;layer=k=>{PANEL=k};eatIt(old);assert.equal(PANEL,'provisionWarning');PANEL=null;layer=shown}widowF(person)();
  assert.equal(G.T,at);assert.equal(P.hun,before);assert.equal(G.stats.eat,1);
  assert.equal(P.xp.faith,faith);assert(!person.done);assert(P.inv.includes(old));
  assert(!beltStack('bread').amount);assert(!have('bread'));
  assert(!journeyBread());assert(!settlersMeal(false));
  const due=dawn(day()+1),almost=give('bread',1,{sp:due});
  assert.equal(settlersMeal(false),almost);assert(!settlersMeal(true));
  G.T=due;assert(!settlersMeal(false));
  const next=give('bread',1);widowF(person)();
  assert(person.done);assert(P.inv.includes(old)&&!P.inv.includes(next));
  assert(!have('bread'));
  console.log('Opening food, stale portions, exact expiry, looting and donations passed.');

  start('normal');P.inv=P.eq.back?[P.eq.back]:[];
  const bag=[],sp=G.T+13.22;
  const a=addTo(bag,'bread',3,{sp}),b=addTo(bag,'bread',1,{sp:sp+.05});
  transferItem(P.inv,lootSplit(a,2));transferItem(P.inv,b);
  assert.equal(a.n,1);assert.equal(P.inv.filter(it=>it.id==='bread').length,2);
  dropIt(P.inv.find(it=>it.sp===sp+.05));G.T=sp;restore();
  assert.equal(cnt('bread'),2);assert.equal(bread(P).sp,sp);assert(spoiled(bread(P)));
  const floor=GI.find(g=>g.it.id==='bread');assert(floor&&!spoiled(floor.it));
  assert.equal(floor.it.sp,sp+.05);
  G.T=T0+4*DAYMIN;
  const missing={id:'bread',n:1};transferItem(P.inv,missing);
  assert(spoiled(missing));assert(!have('bread'));
  const meal=addTo(bag,'stew',1);assert.equal(meal.sp,G.T+IT.stew.sp);
  const giftTime=G.T;trailGift([['bread',1]]);assert.equal(craftStock('bread')[0].sp,giftTime+2*DAYMIN);
  G.T=meal.sp;assert(spoiled(meal));assert(!have('bread'));
  console.log('Separate expiry through splitting, drops, reload, undated stock and fresh gifts passed.');

  start('hard');assert(leanDays());assert(!bread(home()));
  const oven=OB.find(o=>o.t==='oven'&&o.b===G.home);near(oven);
  const fuel=provisionFuel(oven);assert(fuel>=60);
  assert(craft(dry,1));finish();assert.equal(cnt('matzo'),1);assert.equal(cnt('bread'),0);
  assert.equal(provisionFuel(oven),fuel-30);
  assert(!P.inv.find(it=>it.id==='matzo').sp);
  const last=give('bread',1,{sp:G.T+1});assert(craft(dry,1));
  G.T++;const coals=provisionFuel(oven);finish();
  assert.equal(cnt('matzo'),1);assert.equal(provisionFuel(oven),coals);
  assert(P.inv.includes(last)&&spoiled(last));assert(!canCraft(dry));
  assert(!benchPlan(dry,1));assert(!benchPlan(dry,1,home()));
  restore();assert.equal(cnt('matzo'),1);assert(!have('bread'));
  const soup=RC.find(r=>r.id==='stew');
  give('lentil',2);give('skin',1,{c:2});assert(craft(soup,1));finish();
  const cooked=craftStock('stew')[0];assert.equal(cooked.sp,G.T+IT.stew.sp);
  G.T=cooked.sp;const count=G.stats.eat;{const shown=layer;layer=()=>{};eatIt(cooked);PANEL=null;layer=shown}
  assert.equal(G.stats.eat,count);assert.equal(settlersMeal(false).id,'matzo');
  console.log('Drying consumes a loaf and one fuel charge, interrupted expiry cannot be used.');

  start('normal');G.T=dawn(6);onHour(6,6);
  assert.equal(wells().length,2);assert(wells().some(o=>o.sealDay===10)&&wells().some(o=>o.sealDay===14));
  G.T=dawn(9)-1;assert.equal(wellStage(),0);
  G.T++;wellTick();assert.equal(G.ev.sealNotice,1);assert.match(wellMessage(),/10일째/);
  const first=wells().find(o=>o.sealDay===10);near(first);
  const clean=give('skin',1,{c:3});const bottle=give('skin',1);G.T=dawn(10)-1;
  assert.equal(provisionSource(first).bad,2);provisionFill(first,'fill');
  G.T++;wellTick();finish();assert(!provisionSource(first));assert.equal(bottle.c,0);
  assert.equal(clean.c,3);assert(!clean.bad);assert.match(wellLabel(first),/봉쇄/);
  restore();assert.equal(wells().filter(o=>wellClosed(o)).length,1);
  const final=wells().find(o=>!wellClosed(o));near(final);
  G.T=dawn(13);wellTick();assert.match(wellMessage(),/14일째/);
  G.T=dawn(14)-1;assert.equal(provisionSource(final).bad,2);
  G.T++;wellTick();assert.equal(G.ev.sealNotice,4);
  assert(!provisionSource(final)&&wells().every(wellClosed));assert.match(wellMessage(),/강물/);
  const barrel=OB.find(o=>o.t==='barrel');near(barrel);barrel.w=2;
  assert.equal(provisionSource(barrel).left,2);
  const river=fl.findIndex((f,k)=>f===WATER&&!solid(k-1)&&fl[k-1]!==WATER);assert(river>0);
  P.x=river%MW-.5;P.y=(river/MW|0)+.5;
  assert.equal(provisionSource(river).bad,1);assert(nearWater());
  console.log('Well warnings, day 10 and 14 closures, mid-fill check, rain, river and stored water passed.');

  start('story');assert(!leanDays());assert(!canCraft(dry));assert(!benchPlan(dry,1));
  assert.equal(bread(P).sp,T0+IT.bread.sp);assert(!wells().some(o=>o.sealDay));
  const stale=bread(P);G.T=stale.sp+1;P.hun=7;eatIt(stale,true);assert(P.hun>7);
  start('normal');const legacy=hasSave();delete legacy.g.ev.leanDays;
  loadGame(legacy);sessionStart(false);assert(!leanDays());G.T=dawn(15);
  assert(!wells().some(wellClosed));assert(!benchPlan(dry,1));
  console.log('Story and old saves retain the previous rules.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
