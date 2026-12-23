/* node survival/voyage-smoke.cjs [worlds]
   Exercise the actual campaign and practice departure paths in an isolated slot. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const worlds=Math.max(24,Number(process.argv[2]??24));
assert(Number.isSafeInteger(worlds));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};

function tests(){
  let html='';
  showIntro=toast=say=openMap=()=>{};
  layer=(panel,markup)=>{PANEL=panel;html=markup};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(426);
  function fresh(seed,mode='d40',risk='normal'){
    closePanel();setup={job:'scout',risk,trait:'plain',death:'legacy',view:'quarter'};
    newGame(mode,seed);assert.equal(G.seed,seed);G.ev.keys.made.escape=1;
    EN=[];GI=[];P.inv=[];P.eq={};P.act=null
  }
  function resume(sv=hasSave()){
    closePanel();loadGame(sv);sessionStart(false);EN=[];assert(!P.act)
  }
  function at(pos){P.x=pos.x;P.y=pos.y}
  // Independent four-way flood fill. Do not rely on the quest route finder:
  // it can accept a cell adjacent to a blocked goal. Require actual floor
  // access through unbarred, unlocked doors, without cutting corners.
  function accessible(){
    const q=[countryCell(P)],seen=new Uint8Array(NT);
    seen[q[0]]=1;
    for(let i=0;i<q.length;i++){
      const k=q[i],x=k%MW,y=k/MW|0;
      for(const d of [-1,1,-MW,MW]){
        const n=k+d;
        if(n<0||n>=NT||seen[n]||Math.abs(n%MW-x)+Math.abs((n/MW|0)-y)!==1)continue;
        if(solid(n)&&!((st[n]===DOOR||st[n]===GATE)&&!bhp[n]&&!lck[n]&&fl[n]!==WATER))continue;
        seen[n]=1;q.push(n)
      }
    }
    return seen
  }
  function tick(frames){
    for(let i=0;i<frames&&!G.over;i++){
      G.T+=GMS/20;updPlayer(.05,GMS/20);
      assert(!window.__svErr,window.__svErr)
    }
  }
  function interrupt(){
    assert(P.act);IN.kx=1;tick(1);IN.kx=0;
    assert(!P.act);assert(!G.over)
  }
  function search(i){
    const p=G.ev.voyage.sites[i];
    codexPin('seal'+i);assert.equal(countryCell(G.ev.pin),countryCell(p));
    at(p);findCtx();
    const action=nearActions.find(a=>a.lb.includes('승선패'));
    assert(action);action.fn();assert.equal(P.act.d,3.6)
  }
  function castOff(){
    codexBoard();assert.equal(PANEL,'embark');assert.match(html,/data-a="embark"/);
    codexCastOff();assert.equal(P.act.d,3);assert(!PANEL)
  }
  // Legacy saves, both on the surface and in the cave, must gain two valid
  // objectives without refilling an already searched cupboard.
  fresh(420);
  const existing=OB.find(o=>o.inv&&o.inv.length&&!o.fort);
  existing.inv=[];existing.srch=1;saveGame();
  const legacy=hasSave(),original=legacy.g.ev.voyage;
  delete legacy.g.ev.voyage;resume(legacy);
  assert.deepEqual(G.ev.voyage,original);assert.equal(G.ev.voyage.found,0);
  const cupboard=OB.find(o=>o.x===existing.x&&o.y===existing.y);
  assert(cupboard.srch);assert.equal(cupboard.inv.length,0);
  caveEnter(false);saveGame();
  const oldCave=hasSave();delete oldCave.g.ev.voyage;resume(oldCave);
  assert(inCave());assert.deepEqual(G.ev.voyage,original);
  assert(!codexDestination('seal0'));voyageFind(0);assert(!P.act);caveLeave();

  for(const [mode,arrival] of [['d7',6],['inf',29],['d40',29]]){
    fresh(511,mode);assert.equal(sailDay(),arrival);
    at(harbourSpot());G.T=(arrival-1)*DAYMIN+T0-1;
    assert(!shipIn());codexBoard();assert(!PANEL);
    PANEL='embark';codexCastOff();assert(!P.act&&!PANEL);
    G.T++;assert(shipIn());codexBoard();assert.equal(PANEL,'embark');
    assert.doesNotMatch(html,/data-a="embark"/);codexCastOff();assert(!P.act);
    ending('escape');assert(!G.over);closePanel()
  }
  assert.equal(completedRuns(),0);
  assert.equal(completedRuns({clear:{d7:1,d40:1},outcomes:{survive:1,gospel:1}}),2);
  assert.equal(completedRuns({clear:{d40:1},outcomes:{survive:1,catacomb:1,mission:1,escape:1}}),4);

  // The first fragment only becomes permanent after all 3.6 seconds.
  const arrival=G.T;
  voyageFind(0);assert(!P.act);
  search(0);tick(71);assert.equal(G.ev.voyage.found,0);
  interrupt();assert.equal(hasSave().g.ev.voyage.found,0);
  search(0);at(harbourSpot());tick(74);assert.equal(G.ev.voyage.found,0);
  search(0);tick(74);assert.equal(G.ev.voyage.found,1);
  assert(!G.ev.pin);assert(!codexDestination('seal0'));
  resume();assert.equal(G.ev.voyage.found,1);assert(voyageHere(0)===false);
  voyageFind(0);assert(!P.act);
  give('skin',1,{c:3});give('ration',2);
  at(harbourSpot());assert(!voyageLoad().ready);
  codexBoard();assert.doesNotMatch(html,/data-a="embark"/);
  codexCastOff();ending('escape');assert(!P.act&&!G.over);closePanel();
  assert.equal(cnt('ration'),2);assert.equal(provisionWater().good,3);
  search(1);tick(74);assert.equal(G.ev.voyage.found,3);
  resume();assert.equal(voyageLoad().token,2);assert(voyageLoad().ready);
  assert.doesNotMatch(voyageList(),/data-k="seal/);
  ending('escape');assert(!G.over);assert.equal(cnt('ration'),2);
  at(harbourSpot());
  G.T=arrival-1;ending('escape');assert(!G.over);assert.equal(cnt('ration'),2);
  G.T=arrival;closePanel();

  // Count only unspoiled preserved food, and never mix unsafe water into
  // the two sips. Expiry is rechecked after the player starts untying.
  P.inv=[];give('bread',4);give('fig',1);give('ration',2,{sp:G.T-1});
  const dirty=give('skin',1,{bad:1,c:2}),poison=give('bottle',1,{bad:2,c:3});
  assert.equal(voyageLoad().food.length,0);assert.equal(voyageLoad().water,0);
  const first=give('bottle',1,{c:1});
  give('fishs',1);const expiring=give('cake',1,{sp:G.T+1});
  assert(!voyageLoad().ready);assert(!voyagePack());assert.equal(first.c,1);
  const second=give('skin',1,{c:2});
  castOff();tick(61);assert(!P.act&&!G.over&&!voyageLoad().ready);
  assert(spoiled(expiring));assert.equal(provisionWater().good,3);
  assert.equal(voyageLoad().food.length,1);assert(!voyagePack());
  give('smoked',1);assert(voyageLoad().ready);

  const pack=JSON.stringify(P.inv);
  castOff();tick(59);assert(!G.over);interrupt();
  assert.equal(JSON.stringify(P.inv),pack);
  at(harbourSpot());castOff();at(G.ev.voyage.sites[0]);tick(61);
  assert(!G.over);assert.equal(JSON.stringify(P.inv),pack);
  at(harbourSpot());castOff();tick(61);
  assert.equal(G.over,2);assert.equal(codexState().result,'escape');
  assert(!cnt('fishs')&&!cnt('smoked'));assert.equal(cnt('ration'),2);
  assert.equal(cnt('bread'),4);assert.equal(cnt('cake'),1);
  assert.equal(first.c,0);assert.equal(second.c,1);
  assert.equal(dirty.c,2);assert.equal(poison.c,3);
  assert.equal(hasSave().g.ev.testimony.result,'escape');
  assert.equal(completedRuns(),1);assert(!endlessOpen());
  assert.equal(getRec().outcomes.escape,1);assert(!getRec().clear.d40);
  resume();ending('escape');assert.equal(completedRuns(),1);

  // A second independent journey unlocks endless mode. Test the reverse
  // pickup order, a food stack and a clean flask with exactly two sips.
  fresh(512);search(1);tick(74);assert.equal(G.ev.voyage.found,2);
  search(0);tick(74);G.T=arrival;at(harbourSpot());
  give('matzo',3);give('skin',1,{c:2});
  castOff();tick(61);assert.equal(G.over,2);assert.equal(cnt('matzo'),1);
  assert.equal(provisionWater().good,0);assert.equal(getRec().outcomes.escape,2);
  assert(endlessOpen()&&modeAllowed('inf'));goEndless();assert.equal(G.over,2);

  // Training has a ship on day one. It must leave both save and record intact.
  const saved=localStorage.getItem(SKEY),record=JSON.stringify(getRec());
  STATE='title';startLesson('quarter');assert(lesson&&shipIn()&&!G.ev.voyage);
  assert(!voyageLoad().ready);at(harbourSpot());castOff();tick(61);
  assert(lesson.done);assert.equal(PANEL,'lessonDone');assert(!G.over);
  assert.equal(localStorage.getItem(SKEY),saved);assert.equal(JSON.stringify(getRec()),record);
  discardLesson();
  console.log('Verified search time, cancellations, migration, arrival, packing, practice and two escape endings.');

  const layouts=new Set();
  for(let i=0;i<worlds;i++){
    const seed=420+i*7919;
    fresh(seed,['d40','d7','inf'][i%3],['normal','story','hard'][Math.floor(i/3)%3]);
    const sites=G.ev.voyage.sites,walk=accessible();
    assert.equal(sites.length,2,seed);assert.notEqual(sites[0].b,sites[1].b,seed);
    assert.equal(G.ev.voyage.found,0);
    sites.forEach((p,j)=>{
      const k=countryCell(p);
      assert.notEqual(p.b,G.home);assert.equal(BL[p.b].type,'house',seed);
      assert.equal(bid[k],p.b,seed);assert(!solid(k)&&!isDoorish(st[k]));
      assert(walk[k],'unreachable seal '+j+' seed '+seed);
      assert(codexReserved(k));assert.equal(codexDestination('seal'+j).p,p);
      assert(!codexState().sites.some(s=>countryCell(s)===k));
    });
    assert(walk[countryCell(harbourSpot())],'unreachable wharf seed '+seed);
    layouts.add(sites.map(countryCell).join(','))
  }
  assert(layouts.size>1);
  console.log('Verified both houses and the wharf in '+worlds+' worlds.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
