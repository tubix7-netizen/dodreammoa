/* node survival/travellers-smoke.cjs
   Run the surface simulation with only the browser shell and disk replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

// Use an isolated save slot to exercise the full journey, including the shared ending.
function tests(){
  let html='';
  showIntro=toast=say=openMap=()=>{};
  layer=(panel,markup)=>{PANEL=panel;html=markup};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(452);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy'};
  function fresh(seed,mode='d40'){
    newGame(mode,seed);G.ev.keys.made.mission=1;
    // The first companion of the earlier versions, waiting from the start.
    delete G.ev.guestDay;G.ev.camp=null;settlersStart(false);G.ev.camp.crew.unshift(G.ev.camp.crew.splice(G.seed%3,1)[0]);G.ev.camp.arrivals=G.ev.camp.crew.splice(1);G.ev.camp.nextArrival=11;
    EN=[];GI=[];P.inv=[];P.eq={};P.act=null;PANEL=null;
    html='';
  }
  function resume(){
    saveGame();loadGame(hasSave());sessionStart(false);PANEL=null;
    return missionCrew()[0]
  }
  function press(action,key){
    settlersAct(action,0,key)
  }
  function move(p){P.x=p.x;P.y=p.y}
  const names=new Set();
  for(const [seed,mode] of [[420,'d7'],[421,'d40'],[422,'inf']]){
    fresh(seed,mode);
    assert.equal(missionCrew().length,1);
    let m=missionMember();
    const name=settlerTypes[m.id].name,previous=(getRec().outcomes||{}).mission||0;
    names.add(name);missionOpen();assert(html.includes(name));
    assert.match(missionStatus(),/한 끼/);
    press('pilgrim','leave');assert(!G.over);
    press('pilgrim','pin');assert.equal(countryCell(G.ev.pin),countryCell(m));
    move(m);missionOpen();press('pilgrim','camp');
    give('bread',1,{sp:G.T-1});press('camp','join');
    assert.equal(m.state,'wait');
    P.inv=[];give('bread',2);
    press('camp','join');assert.equal(m.state,'follow');assert.equal(cnt('bread'),1);
    m=resume();assert.equal(m.state,'follow');assert.equal(cnt('bread'),1);
    const home=journeyRoom(BL[G.home]);
    const route=journeyRoute(countryCell(m),countryCell(home),true);
    assert(route&&route.length);
    for(const p of route){move(p);settlersMarch(m,.42)}
    for(let n=0;n<50&&m.path;n++)settlersMarch(m,.25);
    assert.equal(m.state,'home');assert.equal(m.arrived,day());
    move(m);settlersOpen(0);press('camp','talk');press('camp','talk');
    assert.equal(m.trust,58);press('camp','food');assert.equal(cnt('bread'),0);
    press('pilgrim','read');press('pilgrim','leave');assert(!G.over);
    m=resume();assert.equal(G.ev.camp.meals,1);assert.equal(m.trust,58);
    G.T=DAYMIN+361;settlersTick(.05,DAYMIN);
    assert(m.ate);assert.equal(m.trust,67);
    m=resume();assert.equal(m.trust,67);assert.equal(G.ev.camp.meals,0);
    // A ready pair still waits for the last third of the journey.
    move(m);missionOpen();assert.match(missionStatus(),/아침 8시부터/);
    press('pilgrim','leave');assert(!G.over);G.T=(sailDay()-1)*DAYMIN+T0;
    missionOpen();assert.match(html,/둘이 떠나기/);
    // A delayed tap after combat or after leaving the house cannot end a run.
    P.bleed=1;press('pilgrim','leave');P.bleed=0;assert(!G.over);
    move({x:48.5,y:48.5});press('pilgrim','leave');assert(!G.over);
    move(m);missionOpen();assert.match(missionStatus(),/떠날 수/);
    press('pilgrim','leave');press('pilgrim','leave');
    assert.equal(G.over,2);assert.equal(codexState().result,'mission');
    assert.equal(getRec().outcomes.mission,previous+1);
    const saved=hasSave();assert.equal(saved.g.ev.testimony.companion,name);
    loadGame(saved);sessionStart(false);survivalFinal('mission',name);
    assert.equal(getRec().outcomes.mission,previous+1);
  }
  assert.equal(names.size,3);
  fresh(420);let c=G.ev.camp;
  assert.equal(c.arrivals.length,2);assert.equal(civilianList().filter(m=>m.state).length,1);
  for(let d=1;d<=40;d++){
    G.T=(d-1)*DAYMIN+600;settlersArrival(c);settlersArrival(c);
    if(d<11)assert.equal(c.crew.length,1);
    if(d<26)assert(c.crew.length<=2);
    assert.equal(new Set(c.crew.concat(c.arrivals).map(m=>m.id)).size,3)
  }
  assert.equal(c.crew.length,3);
  const old=hasSave();delete old.g.ev.camp.arrivals;delete old.g.ev.quietFrom;
  loadGame(old);sessionStart(false);assert.equal(missionCrew().length,3);
  fresh(420);
  const kinds=new Set();
  for(let seed=410;seed<460;seed++){
    G.seed=seed;
    let last=0,count=0;
    for(let d=1;d<=40;d++){
      G.T=(d-1)*DAYMIN+600;
      const slot=visitorSlot(d),p=chronicleHour(d);
      assert(!slot||d>=3);if(slot){kinds.add(slot);count++;if(last)assert(d-last>=4);last=d}
      if(p.errand){assert.equal(slot,'errand');assert.notEqual(p.active.id,'search')}
      if(streetCall(d,'hurt',1))assert.equal(slot,'hurt');
      if(streetCall(d,'widow',1))assert.equal(slot,'widow');
    }
    assert.equal(count,8)
  }
  assert.equal(kinds.size,4);
  assert.equal(roadStories.length,18);
  for(const t of roadStories){
    assert(IT[t.art]);assert.equal(t.choices.length,2);
    for(const c of t.choices){
      for(const [id,n] of [...c.gift,...(c.goods||[]),...(c.cost?[c.cost]:[])])assert(IT[id]&&n>0)
    }
  }
  console.log('Three companions, saved escort and trust, safe departure, old camp and 50 shared calendars passed.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
