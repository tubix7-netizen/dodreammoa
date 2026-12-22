// node survival/ignition-smoke.cjs [worlds]
// Exercise real inventories, fuel accounting, cooking, cave transitions and saves.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),worlds=Number(process.argv[2]||4);
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,String(v)),removeItem:k=>saves.delete(k)}};
function tests(){
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(431);
  showIntro=toast=say=openMap=()=>{};
  let html='';
  layer=(panel,markup)=>{PANEL=panel;html=markup};
  const fireKit=RC.find(r=>r.id==='campfire'),bread=RC.find(r=>r.id==='bread');
  function start(risk,seed=431){
    setup={job:'medic',risk,trait:'plain',death:'legacy'};
    newGame('d40',seed);PANEL=null
  }
  const home=()=>OB.find(o=>o.b===G.home&&o.t==='oven');
  const has=(o,key)=>o.inv?.some(i=>i.id===key);
  const cost=()=>fireKit.req.some(q=>q[0]==='flint'&&q[1]===1);
  function emptyBag(){
    const back=P.eq.back;P.inv=back?[back]:[];P.eq={back}
  }
  function complete(){
    const a=P.act;assert(a);P.act=null;G.T+=a.d*GMS;a.fn()
  }
  function restore(){
    saveGame();assert(!window.__svSaveErr);loadGame(hasSave());sessionStart(false);PANEL=null
  }
  function adjacent(o){
    for(const [dx,dy] of D8){
      const x=o.x+dx,y=o.y+dy;
      if(solidXY(x,y))continue;
      P.x=x+.5;P.y=y+.5;
      if(provisionBy(o))return;
    }
    assert.fail('Cannot reach stove')
  }
  function tend(o,key){
    provisionOpen(o);assert.equal(PANEL,'provision');
    assert(provisionAct('provDo',null,key));
  }
  for(let i=0;i<worlds;i++){
    for(const risk of ['normal','hard']){
      start(risk,431+i*7919);
      assert(ignitionLean()&&cost());
      assert.equal(provisionFuel(home()),risk==='normal'?240:180);
      assert(OB.filter(o=>o.t==='oven'&&o!==home()).every(o=>!provisionFuel(o)));
      assert(OB.some(o=>o.b===G.home&&has(o,'flint')&&has(o,'stick')));
      assert(OB.some(o=>BL[o.b]?.type==='smithy'&&has(o,'flint')));
      assert(OB.some(o=>BL[o.b]?.type==='house'&&has(o,'flint')));
    }
  }
  start('story');assert(!ignitionLean()&&!cost()&&!ignitionNote());
  G.T+=DAYMIN;assert.equal(provisionFuel(home()),120);
  start('normal');
  const legacy=hasSave();delete legacy.g.ev.leanDays;
  loadGame(legacy);sessionStart(false);assert(!cost()&&!ignitionNote());
  assert.equal(provisionFuel({t:'oven'}),120);
  console.log('Starter hearth, scarce flint supplies and legacy/story isolation passed.');
  start('normal');emptyBag();
  const h=home();adjacent(h);
  assert(ignitionNote().includes('16시간'));G.T+=60;assert.equal(provisionFuel(h),225);
  give('stick');tend(h,'stick');assert(P.act);cancelAct();
  assert.equal(cnt('stick'),1);assert.equal(provisionFuel(h),225);
  tend(h,'stick');complete();assert(!cnt('stick'));assert(provisionFuel(h)>314);
  G.T+=DAYMIN;assert(!provisionFuel(h)&&!provisionHeat(30));
  const stick=give('stick');tend(h,'stick');assert(!P.act);assert(html.includes('부싯돌'));
  give('flint',2);P.eq.main=stick;tend(h,'stick');assert(!P.act);P.eq.main=null;
  tend(h,'stick');assert.equal(P.act.d,4);cancelAct();
  assert.equal(cnt('flint'),2);assert.equal(cnt('stick'),1);
  tend(h,'stick');complete();
  assert.equal(cnt('flint'),1);assert(!cnt('stick'));assert.equal(provisionFuel(h),90);
  give('stick');ignitionSet(h,.01);tend(h,'stick');complete();
  assert.equal(cnt('flint'),1);assert.equal(cnt('stick'),1);assert.equal(provisionFuel(h),0);
  const drink=give('skin');drink.c=3;drink.bad=2;
  tend(h,'boil');assert(!P.act&&drink.bad);
  tend(h,'stick');complete();assert(!cnt('flint'));
  tend(h,'boil');complete();assert(!drink.bad&&provisionFuel(h)<60&&provisionFuel(h)>59);
  assert(!provisionBurn(0,h)&&!provisionBurn(-1,h));
  give('flour',4);assert(!benchPlan(bread,2));assert(craft(bread));complete();
  assert.equal(cnt('bread'),1);assert(!benchPlan(bread,1));
  give('log',1);tend(h,'log');complete();assert.equal(cnt('log'),0);
  assert(craft(bread));const stock=cnt('flour');G.T+=2*DAYMIN;complete();
  assert(!provisionFuel(h));assert.equal(cnt('flour'),stock);
  console.log('Wood banking, relighting, interruption, expiry, boiling and cooking passed.');
  start('normal');emptyBag();
  const rocks=[];
  for(let k=0;k<NT&&rocks.length<8;k++){
    if(st[k]!==ROCK||solidXY(k%MW+1,k/MW|0))continue;
    P.x=k%MW+1.5;P.y=(k/MW|0)+.5;rocks.push(k);
    rockF(k)();complete();
    assert(!cdOk(k+'r'));rockF(k)();assert(!P.act);
    if(cnt('flint'))break
  }
  assert(cnt('flint')>0,'Recovery flint not found after eight completed searches');
  emptyBag();give('log',2);P.fa=0;
  for(let k=MW*4;k<NT-MW*4;k++){
    if(st[k]||bid[k]>=0||solid(k)||k%MW>MW-4)continue;
    P.x=k%MW+.5;P.y=(k/MW|0)+.5;
    if(placeSpot())break
  }
  assert(placeSpot());assert(!benchPlan(fireKit,1));
  give('flint');assert(craft(fireKit));complete();
  assert(!cnt('log')&&!cnt('flint'));
  const fire=OB[OB.length-1];assert.equal(fire.t,'campfire');assert.equal(provisionFuel(fire),480);
  G.T+=360;assert(Math.abs(provisionFuel(fire)-120)<1e-6);
  console.log('Rock search cooldown, guaranteed recovery and paid campfire crafting passed.');
  start('normal');emptyBag();
  give('stick');give('flint');const surface=home();caveEnter(false);
  const pit=G.ev.cave.hearth;adjacent(pit);assert(!provisionFuel(pit));
  tend(pit,'stick');complete();assert.equal(provisionFuel(pit),90);
  G.T+=15;restore();assert(inCave()&&provisionBy(G.ev.cave.hearth));
  assert(Math.abs(provisionFuel(G.ev.cave.hearth)-75)<1e-6);
  caveLeave();assert(provisionFuel(home())<240&&provisionFuel(home())>230);
  G.T+=100;caveEnter(false);assert(!provisionFuel(G.ev.cave.hearth));
  assert(!cnt('flint')&&!cnt('stick'));caveLeave();
  console.log('Above-ground and underground embers age independently across transitions and reloads.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
