/* node survival/ending-paths-smoke.cjs
 * Exercise the actual letters, floor search and prayer callbacks. No browser
 * save, network, real time or generated test state is needed. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),disk=new Map();
const source=fs.readFileSync(__dirname+'/game.js','utf8');
function tests(){
  let html='';
  layer=(name,markup)=>{PANEL=name;html=markup};
  closePanel=()=>{PANEL=null};showIntro=say=toast=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(853);
  const at=p=>{P.x=p.x;P.y=p.y};
  const now=t=>{G.T=t;G.lh=t/60|0;EN=[];P.fear=10;P.hp=P.hun=P.thi=100;P.nzBT=0;tableTick(.05)};
  const finish=()=>{const a=P.act;assert(a);P.act=null;a.fn()};
  const reload=(sv=hasSave())=>{closePanel();loadGame(sv);EN=[];sessionStart(false)};
  function fresh(job){
    closePanel();setup={job:job,risk:'story',trait:'plain',death:'legacy',view:'quarter'};
    newGame('d40',420);EN=[];FX=[];NZ=[];P.bub=null;P.act=null;
    finaleOpen();assert.equal(PANEL,'finales');assert(html.includes(origins[job].n+' 추천'));
    assert(html.includes(KEY_ENDS[JOB_PATHS[job].end]));assert(html.includes('선택 제작'));
    assert(html.includes('data-k="seal0"')&&html.includes('data-k="0"'));
    assert.equal(html.includes('이름 없는 편지'),afterJourney());
    const id=keyIds('army')[0];assert(id&&html.includes('pin:'+id));
    keyAct('pin:'+id);assert.equal(G.ev.pin.x,keyState().at[id][0]);assert(keyState().tip[id]);
    delete G.ev.pin;closePanel()
  }
  function confirm(k){
    const prev=completedRuns(),s=afterStep(k);assert(s.ready,k+': '+s.step);
    const offers=[];codexContext(offers);const action=offers.find(a=>a.a[0].lb===AFTER_LETTERS[k][2]);
    assert(action,'in-world action');action.a[0].fn();assert.equal(PANEL,'afterAsk');assert(html.includes('이 결말 보기'));
    ending(k);assert(!G.over,'must explicitly confirm');
    closePanel();ending(k,true);assert(!G.over,'cannot confirm from a closed dialog');
    afterAsk(k);P.fear=90;ending(k,true);assert(!G.over,'danger blocks a pending choice');P.fear=10;
    ending(k,true);assert.equal(G.over,2);assert.equal(codexState().result,k);
    assert.equal(getRec().outcomes[k],1);assert.equal(completedRuns(),prev+1);
    assert.equal(hasSave().g.ev.testimony.result,k);
    reload();assert.equal(codexState().result,k);ending(k,true);
    assert.equal(getRec().outcomes[k],1,'no duplicate on reload')
  }
  assert.equal(completedRuns({clear:{d40:1},outcomes:{survive:1,army:1}}),2);
  fresh('scout');assert(!afterJourney());assert(!codexRecords(getRec()).includes('숨은 결말'));
  assert.match(missionNeed(null),new RegExp(G.ev.camp.nextArrival+'일째부터'));
  saveGame();const first=hasSave();
  now(2*DAYMIN+270);G.ev.voyage.found=1;at(harbourSpot());
  assert(!afterStep('tide'));PANEL='afterAsk';ending('tide',true);assert(!G.over);closePanel();
  assert.equal(keyExtra('escape')[3],1);assert.match(keyExtra('escape')[4],/한 채/);
  give('matzo',2);assert.equal(voyagePieces(),1);assert(voyageLoad().ready);assert(!keyPerk('escape'));
  ending('escape');assert(!G.over);now(28*DAYMIN+T0);ending('escape');
  assert.equal(codexState().result,'escape');assert.equal(completedRuns(),1);
  reload(first);assert(!afterJourney(),'a clear in another slot cannot change a first journey');
  delete G.ev.returning;saveGame();reload();assert(!afterJourney(),'legacy saves remain in their original run');
  fresh('shepherd');assert(afterJourney());assert.equal(missionTrust(),50);
  assert.equal(keyExtra('escape')[3],2);
  assert.equal(voyagePieces(),2);G.ev.voyage.found=1;give('matzo',2);assert(!voyageLoad().ready);G.ev.voyage.found=0;
  const m={state:'home',ate:true,hp:50,trust:49,arrived:1};assert.match(missionNeed(m),/49 \/ 50/);m.trust=50;
  assert.doesNotMatch(missionNeed(m),/신뢰/);
  at(G.ev.voyage.sites[0]);voyageFind(0);finish();at(harbourSpot());
  for(const t of [720,DAYMIN+260,2*DAYMIN+239,2*DAYMIN+360]){
    now(t);assert(!afterStep('tide').ready);afterAsk('tide');assert.notEqual(PANEL,'afterAsk')
  }
  now(2*DAYMIN+240);saveGame();reload();confirm('tide');
  fresh('carpenter');assert.equal(missionTrust(),65);assert.equal(caveGoal(),72);
  assert.deepEqual(Object.values(homesteadNeeds()),[2,48,4,2]);
  const start={x:P.x,y:P.y};now(DAYMIN+360);assert(tableHere());
  for(const d of [1,2]){
    now(d*DAYMIN+360);assert(!afterStep('supper').ready);
    PANEL='table';tableBegin('call');assert.equal(tableToday().phase,'door');
    const p=tablePorts()[0];assert(p);P.x=p.inside%MW+.5;P.y=(p.inside/MW|0)+.5;
    tableDeliver(tableToday(),p.k);finish();assert.equal(tableToday().phase,'quiet');
    P.sneak=true;P.running=false;P.nzBT=0;
    for(let i=0;i<420;i++){G.T+=.05*GMS;tableTick(.05)}
    assert.equal(tableToday().phase,'safe');at(start);
  }
  now(7*DAYMIN);saveGame();reload();confirm('supper');
  fresh('medic');assert.deepEqual(Object.values(homesteadNeeds()),[3,72,6,4]);
  assert.equal(caveHarvests(),2);assert.equal(caveGoal(),48);
  now(5*DAYMIN);assert.match(afterStep('supper').step,/다음 여정/);
  caveEnter(false);EN=[];closePanel();assert(inCave());
  assert(catacombReady({built:1,meals:1,water:1,since:G.T-48*60,picked:2}));
  assert(!catacombReady({built:1,meals:1,water:1,since:G.T-48*60+1,picked:2}));
  assert(!afterStep('echo').ready);at(codexPage(3));codexTake(3);finish();
  assert(codexState().found&8);assert(!afterStep('echo').ready);
  const o=catacombSite(2),route=journeyRoute(countryCell(P),I(o.x,o.y),true);assert(route);
  if(route.length)at(route.at(-1));assert(catacombNear(2));assert.equal(codexDestination('refuge2').p.x,o.x+.5);
  prayAct();cancelAct();assert(!G.ev.answered);prayAct();finish();assert(G.ev.answered);
  saveGame();reload();confirm('echo');assert(inCave());assert.equal(completedRuns(),4);
  console.log('Passed four professions, route markers, day one, all three return letters, confirmations and saved endings.')
}
vm.runInNewContext(source.replace(/\nwindow\.__sv=/,'\n('+tests.toString()+')();\nwindow.__sv='),{
 window:{},document:{getElementById(){return null}},performance,console,assert,setTimeout(){},clearTimeout(){},
 localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}
});
