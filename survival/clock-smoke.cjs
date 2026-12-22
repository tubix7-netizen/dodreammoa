/* node survival/clock-smoke.cjs
   Test the campaign's real clock, sleep, weather and save format inside the closure. */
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
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(426);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy'};
  function fresh(){
    newGame('d40',423);
    EN=[];PANEL=null;waitSpeed=1;
    assert.equal(P.awake,0);
    assert.equal(G.T,480);
    assert.equal(clock24(),'08:00')
  }
  function near(a,b,tol=1e-6){assert(Math.abs(a-b)<tol,String(a)+' != '+b)}
  function ticks(n){for(let i=0;i<n;i++)tickWorld(.05)}
  function resume(save){
    loadGame(save);sessionStart(false);PANEL=null;EN=[];
    assert.equal(window.__svSaveErr,undefined)
  }
  function minutes(m){
    for(let j=0;j<m;j++){G.T++;needs(1/GMS,1)}
  }
  fresh();
  near(DAYMIN/GMS,1200);
  const h=P.hun,w=P.thi;
  ticks(20);near(G.T,481.2);near(h-P.hun,1.2/36);
  waitToggle();assert.equal(waitSpeed,4);ticks(20);
  near(G.T,486);near(P.awake,6);near(w-P.thi,6/24);
  IN.kx=1;ticks(1);IN.kx=0;assert.equal(waitSpeed,1);near(G.T,486.06);
  P.hun=9;waitToggle();assert.equal(waitSpeed,1);P.hun=h;
  const workStart=G.T;let finished=false;
  startAct('검사',1,()=>{finished=true});ticks(19);assert(!finished);
  ticks(2);assert(finished);near(G.T-workStart,1.26);
  console.log('20-minute day, 4x wait, automatic stop and independent action duration passed.');

  fresh();
  minutes(959);near(P.awake,959);assert.equal(sleepStrain(),0);
  assert.equal(day(),1);minutes(1);assert.equal(day(),2);
  assert(moodles().some(m=>m[1]==='수면 부족'));
  near(h-P.hun,960/36);near(w-P.thi,960/24);
  const midnight=P.ene;
  minutes(180);near(sleepStrain(),.5);
  assert(midnight-P.ene>180/19*1.2);
  saveGame();
  const atNight=hasSave();resume(atNight);
  near(P.awake,1140);near(sleepStrain(),.5);assert.match(restInfo(),/6시간 20분/);
  P.fear=0;G.lh=Math.floor(G.T/60);
  trySleep(null);assert(P.sleep);
  const before=G.T,beforeMeal=P.hun;
  ticks(20);near(G.T-before,33.6);near(P.awake,1140-33.6*3);
  near(beforeMeal-P.hun,33.6/72);
  wake();assert(!P.sleep&&P.awake>960);
  saveGame();resume(hasSave());near(P.awake,1140-33.6*3);
  trySleep(null);assert(P.sleep);
  // Remove patrols to measure uninterrupted sleep across dawn.
  for(let j=0;j<335&&P.sleep;j++){EN=[];tickWorld(.05)}
  assert(!P.sleep);assert.equal(sleepStrain(),0);near(P.awake,0);
  assert(P.ene>=99);assert(!moodles().some(m=>m[1]==='수면 부족'));
  assert(!G.over);assert(!window.__svErr,window.__svErr);
  const old=hasSave();delete old.p.awake;old.g.wx={k:'rain',e:old.T+100};
  resume(old);near(P.awake,0);near(weatherAir().rain,1);
  console.log('Midnight, needs, sleep deprivation, partial recovery, sleep through dawn and legacy save passed.');

  fresh();
  const from=G.ev.rainHour*60,until=G.wplan.until;
  G.T=from-36;near(weatherAir().shade,0);
  G.T+=18;near(weatherAir().shade,.24);
  G.T=from;G.lh=from/60-1;events();
  near(weatherAir().shade,.48);near(weatherAir().rain,0);
  assert.equal(wxK(),'rain');
  G.T+=21;near(weatherAir().rain,.5);near(weatherAir().shade,.74);
  saveGame();resume(hasSave());near(weatherAir().rain,.5);
  G.T+=21;near(weatherAir().rain,1);
  G.T=until-24;near(weatherAir().rain,.5);
  G.T=until;near(weatherAir().rain,0);
  G.wx={k:'rain',s:G.T-60,e:G.T+500};
  const mist={id:'sMist',start:G.T,end:G.T+180};
  G.ev.chronicle.active=mist;
  near(weatherAir().rain,1);near(weatherAir().fog,0);
  G.T+=21;near(weatherAir().rain,.5);near(weatherAir().fog,.5);
  G.T+=21;near(weatherAir().rain,0);near(weatherAir().fog,1);
  caveEnter(false);assert.equal(wxK(),'');near(weatherAir().fog,0);
  caveLeave();near(weatherAir().fog,1);
  G.T=mist.end-24;near(weatherAir().fog,.5);
  G.T=mist.end;near(weatherAir().fog,0);near(weatherAir().rain,1);
  console.log('Forecast, rain, fog, overlapping fronts, cave, time skips and mid-front restore passed.');

  const prior=localStorage.getItem(SKEY);
  STATE='title';startLesson('first');ticks(30);
  assert.equal(hourF(),9);near(P.awake,0);near(P.hun,75);
  waitToggle();assert.equal(waitSpeed,1);trySleep(null);assert(!P.sleep);
  saveGame();assert.equal(localStorage.getItem(SKEY),prior);
  console.log('Lesson clock and campaign save isolation passed.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
