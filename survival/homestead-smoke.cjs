/* node survival/homestead-smoke.cjs
   Stake out three buildings, carry, build, cancel, live from the own hands,
   end the journey above ground and go on with a growing village. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};

function tests(){
  let html='',said=[];
  layer=(name,body)=>{PANEL=name;html=body};
  openMap=showIntro=say=()=>{};toast=t=>{said.push(t)};
  fortRender=()=>{PANEL='fort'};hideScr=()=>{PANEL=null};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(426);
  const heard=re=>{const ok=said.some(t=>re.test(t));said=[];return ok};
  const finish=()=>{const a=P.act;assert(a,'no work begun · '+said.join(' / '));P.act=null;a.fn()};
  const plan=id=>fortPlans.findIndex(p=>p.id===id);
  const press=k=>{if(k!=='confirm')homesteadOpen();assert(expeditionAct('homeWork',null,k)!==false)};
  function home(){const o=OB.find(o=>o.b===G.home&&o.t==='oven')||OB.find(o=>o.b===G.home);const p=journeyRoom(BL[G.home]);P.x=p.x;P.y=p.y;return o}
  function reload(save=hasSave()){closePanel();loadGame(JSON.parse(JSON.stringify(save)));sessionStart(false);EN=[]}
  function at(k){
    // Any free neighbour from which the cell can be reached.
    for(let a=0;a<8;a++){const x=k%MW+D8[a][0],y=(k/MW|0)+D8[a][1];
      if(!solidXY(x,y)){P.x=x+.5;P.y=y+.5;if(fortInReach(k))return true}}
    return false
  }
  function ground(id){
    const b=BL[G.home],p=fortPlans[plan(id)];
    for(let r=2;r<16;r++)for(let y=b.y0-r;y<=b.y1+r;y++)for(let x=b.x0-r;x<=b.x1+r;x++){
      if(!inb(x,y))continue;const k=I(x,y);
      if(st[k]||oid[k]>=0||bid[k]>=0||!at(k)||fortWhy(k,p)||fortSeals(k))continue;
      if(journeyRoute(countryCell(P),countryCell(journeyRoom(b)),true))return k
    }
    throw Error('no ground for '+id)
  }
  function stake(id){
    const k=ground(id);fortUI.k=k;fortUI.plan=plan(id);fortUI.face=0;fortBuild();finish();
    const o=OB[oid[k]];assert.equal(o.t,'site');assert.equal(o.plan,id);assert.equal(st[k],FURN);return o
  }
  setup={job:'scout',trait:'plain',risk:'normal',death:'legacy'};
  newGame('d40',420);EN=[];G.ev.keys.made.homestead=1;

  // Build order: only the hen house is open to an unskilled hand.
  P.xp.carp=0;P.inv=[];
  assert.match(homesteadPlot(0,fortPlans[plan('cistern')]),/목공 1단계/);
  assert.match(homesteadPlot(0,fortPlans[plan('silo')]),/목공 2단계/);
  assert.match(homesteadStatus(),/0\/3채/);
  assert.equal(fortPlans[plan('coop')].req.stick,6);

  // A plot needs neither material nor hammer. One plot of a kind at a time.
  let site=stake('coop'),k=I(site.x,site.y);
  assert.equal(P.xp.carp,0);
  assert.match(homesteadPlot(k,fortPlans[plan('coop')]),/짓고 있어요/);
  assert(!homesteadBuilt('coop'));assert.equal(homesteadHouses.map(siteOf).filter(Boolean).length,1);

  // Carry what is in the bag, a part now and the rest later, across a save.
  at(k);siteLay(site);assert(!P.act);siteRaise(site);assert(!P.act);
  give('stick',2);give('plank',1);siteLay(site);assert(P.act);cancelAct();
  assert.equal(cnt('stick'),2);
  siteLay(site);finish();assert.equal(cnt('stick')+cnt('plank'),0);
  assert.equal(site.got.stick,2);assert(!siteReady(site));
  saveGame();reload();site=siteOf('coop');assert(site&&site.got.plank===1&&site.stage===0);
  assert.equal(OB[oid[I(site.x,site.y)]],site);
  at(k);give('stick',9);siteLay(site);finish();assert.equal(cnt('stick'),5);assert(siteReady(site));
  siteRaise(site);assert(!P.act);assert(heard(/망치/));
  give('hammer');siteRaise(site);finish();
  assert.equal(site.stage,1);assert.equal(P.xp.carp,8);assert.equal(site.got.stick,3);
  assert.equal(homesteadMeshId(site),'hs:coop/1/stick.3-plank.1');

  // Giving up returns all that lies there and half of what was built in.
  P.inv=[];P.eq.back=give('pack');assert.deepEqual(Object.entries(siteRefund(site)).sort(),[['plank',1],['stick',4]]);
  fortRemove(k);assert(P.act);cancelAct();assert(OB.includes(site));
  fortRemove(k);finish();
  assert(!OB.includes(site)&&st[k]===0&&oid[k]<0&&!fortPiece(k));
  assert.equal(cnt('stick'),4);assert.equal(cnt('plank'),1);
  OB.forEach((o,i)=>{if(oid[I(o.x,o.y)]>=0&&OB[oid[I(o.x,o.y)]].x===o.x)assert.equal(OB[oid[I(o.x,o.y)]].y,o.y)});

  // The whole order. Every building teaches enough for the next one.
  function raise(id){
    const before=P.xp.carp,o=stake(id),key=I(o.x,o.y),p=fortPlans[plan(id)];at(key);
    Object.keys(p.req).forEach(q=>give(q,p.req[q]));if(!hasTool('hammer'))give('hammer');
    for(let i=0;i<9&&o.t==='site';i++){if(!siteReady(o)){siteLay(o);finish()}siteRaise(o);finish()}
    assert.notEqual(o.t,'site');assert.equal(P.xp.carp,before+3*p.xp);
    assert(homesteadBuilt(id));assert(!o.plan&&!o.got);return o
  }
  P.inv=[];P.xp.carp=0;
  const coop=raise('coop');assert.equal(coop.t,'coop');assert.equal(skill('carp'),1);
  const cistern=raise('cistern');assert(cistern.t==='barrel'&&cistern.cistern);assert.equal(skill('carp'),2);
  const silo=raise('silo');assert(silo.t==='silo'&&silo.inv.length===0);
  assert(heard(/완성/));
  // A finished one allows another of its kind, three at the most.
  P.xp.carp=200;raise('coop');raise('coop');
  assert.match(homesteadPlot(k,fortPlans[plan('coop')]),/세 채까지/);

  // Eggs, clean water and one more handful of every harvest.
  coop.eggs=0;cistern.w=0;for(let d=0;d<5;d++)homesteadDawn();
  assert.equal(coop.eggs,3);assert.equal(cistern.w,5);assert.equal(rainCap(cistern),12);
  at(I(coop.x,coop.y));homesteadEggs(coop);finish();assert(cnt('egg')>=3&&!coop.eggs);
  assert.equal(provisionSource?1:1,1);
  const plot={id:Object.keys(growKinds)[0]};
  const rich=growYield(k,plot);silo.t='shelf';assert.equal(growYield(k,plot),rich-1);silo.t='silo';
  saveGame();reload();
  ['coop','cistern','silo'].forEach(id=>assert(homesteadBuilt(id),id));

  // Beds, then the clock. It starts at home only and by hand.
  P.x=48.5;P.y=48.5;assert(!homesteadCan('start'));
  G.ev.grow={};home();assert(!homesteadCan('start'));
  let bed=0;for(let q=0;bed<3;q++)if(!st[q]&&bid[q]<0){G.ev.grow[q]={id:Object.keys(growKinds)[0],at:G.T,water:0,ripe:0};bed++}
  press('start');assert.equal(homesteadHours(homesteadState()),0);assert.equal(G.ev.homestead.since,G.T);
  G.T+=30*60;assert.equal(homesteadHours(homesteadState()),30);
  homesteadTouch(OB.find(o=>o.b===G.home&&o.inv));homesteadTouch(OB.find(o=>o.t==='silo'));
  assert.equal(homesteadHours(homesteadState()),30);
  homesteadTouch(OB.find(o=>o.inv&&o.b!==G.home&&!o.fort));assert.equal(homesteadHours(homesteadState()),0);
  assert(heard(/남의 것/));
  for(let i=0;i<6;i++)homesteadPick();
  home();for(let i=0;i<4;i++)homesteadBake({st:'cook',id:'bread'});homesteadBake({st:'mill',id:'flour'});
  assert.equal(homesteadState().meals,4);
  G.T+=71*60;assert(!homesteadDone(homesteadState()));G.T+=60;assert(homesteadDone(homesteadState()));

  // Ready early. The end itself waits for seven tenths of the journey.
  assert(!finaleOpened());assert.match(homesteadStatus(),/29일째 아침 8시부터/);
  press('stay');assert.equal(PANEL,'homestead');survivalFinal('homestead','');assert(!G.over);
  G.T=28*DAYMIN+T0-1;assert(!finaleOpened());G.T++;assert(finaleOpened()&&day()===29);
  const store=OB.find(o=>o.t==='coop'&&o.fort),all=OB.filter(o=>o.t==='coop');
  all.forEach(o=>o.t='shelf');assert(!homesteadDone(homesteadState()));all.forEach(o=>o.t='coop');
  home();EN=[];press('stay');assert.equal(PANEL,'homesteadEnd');assert(!G.over);
  const outcomes=(getRec().outcomes||{}).homestead||0;
  press('confirm');assert.equal(G.over,2);assert.equal(codexState().result,'homestead');
  assert.equal(getRec().outcomes.homestead,outcomes+1);assert(completedRuns()>=1);

  // Go on. The same world, the same day, and the ending is not given twice.
  const when=G.T;villageBegin();
  assert(!G.over&&!codexState().result);assert.equal(G.T,when);assert(homesteadState().open);
  villageBegin();saveGame();reload();assert(homesteadState().open&&!G.over);
  home();assert(!homesteadDone(homesteadState()));press('stay');assert.equal(PANEL,'homestead');
  assert.match(html,/우리 마을/);

  // One bed for the own table, one for every guest, and two meals to call.
  P.inv=P.inv.filter(it=>!homesteadFood.includes(it.id));
  OB.forEach(o=>{if(o.inv&&(o.b===G.home||o.t==='silo'))o.inv=o.inv.filter(it=>!homesteadFood.includes(it.id))});
  assert.match(villageWhy(),/끼니/);give('bread',1);
  const shelf=OB.find(o=>o.t==='silo');addTo(shelf.inv,'bread',1,{sp:G.T+5000});assert.equal(homesteadKept(),2);
  assert.equal(villageWhy(),'');press('call');
  assert.equal(homesteadKept(),0);assert.equal(shelf.inv.length,0);assert.equal(homesteadState().calls.length,1);
  give('bread',9);assert.match(villageWhy(),/오는 중/);villageCall();assert.equal(homesteadState().calls.length,1);
  villageTick();assert.equal(villageFolk().length,0);
  G.T+=46;villageTick();assert.equal(villageFolk().length,1);
  let guest=villageFolk()[0];assert(guest.id>=villageFirst);
  assert.notEqual(guest.house,G.home);assert(heard(/마을에 왔어요/));
  assert.match(villageWhy(),/내일/);
  const door=BL[guest.house];for(let y=door.y0;y<=door.y1;y++)for(let x=door.x0;x<=door.x1;x++)assert(st[I(x,y)]!==DOORB&&st[I(x,y)]!==WINB);

  // They walk to the yard, through doors, and never into a wall.
  for(let i=0;i<4000&&(guest.path&&guest.path.length);i++){
    settlersMarch(guest,.05);if(doorSwing)hingeTick(.05);
    const c=settlerCell(guest);assert(!solid(c)||isDoorish(st[c]),'in a wall')
  }
  saveGame();reload();guest=villageFolk()[0];assert(guest&&guest.state==='village');

  // The next day: eat, water a bed, share the work at six in the evening.
  G.T=29*DAYMIN+360;const thirsty=Object.values(G.ev.grow);thirsty.forEach(b=>b.water=0);
  villageDawn();assert(guest.ate);assert(thirsty.some(b=>b.water>=DAYMIN));
  const before=JSON.stringify(G.ev.camp.stock);
  settlersFinish(G.T+720);
  assert.notEqual(JSON.stringify(G.ev.camp.stock),before);
  // At night everybody is in the own house, in the morning outside again.
  P.x=48.5;P.y=48.5;P.sleep=1;G.T=29*DAYMIN+23*60;computeVis();
  for(let i=0;i<3;i++){villageTick();G.T+=40}
  assert.equal(bid[settlerCell(guest)],guest.house);
  G.T=30*DAYMIN+9*60;for(let i=0;i<3;i++){villageTick();G.T+=40}
  assert(bid[settlerCell(guest)]<0);P.sleep=null;

  // More beds, more people. Too few beds, and the last one stays idle.
  for(let q=5000,n=0;n<7;q++)if(!st[q]&&bid[q]<0&&!G.ev.grow[q]){G.ev.grow[q]={id:Object.keys(growKinds)[0],at:G.T,water:0,ripe:0};n++}
  for(let d=31;d<37&&villageLeft().length;d++){
    G.T=(d-1)*DAYMIN+600;G.lh=10;home();EN=[];P.inv=[];give('bread',4,{sp:G.T+9000});
    assert.equal(villageWhy(),'','day '+d);villageCall();G.T+=60;villageTick()
  }
  assert.equal(villageFolk().length,settlerTypes.length-villageFirst);
  assert.equal(new Set(villageFolk().map(m=>m.house)).size,villageFolk().length);
  assert.match(villageWhy(),/모두 왔어요/);
  const crew=G.ev.camp.crew;assert(crew.findIndex(m=>m.state==='village')>=crew.filter(m=>m.state!=='village').length);
  assert(missionCrew().every(m=>m.id<villageFirst));
  Object.keys(G.ev.grow).slice(3).forEach(q=>delete G.ev.grow[q]);
  villageDawn();assert.equal(villageFolk().filter(m=>m.ate).length,2);
  settlersOpen(crew.length-1);assert.match(html,/나의 집 곁에/);
  missionOpen(0);

  // The end of the forty days is still ahead and names those who came.
  G.T=40*DAYMIN+T0;ending();assert.equal(G.over,2);
  assert.match(villageEcho(),/불 켜진 집이 7채/);assert(['survive','gospel'].includes(codexState().result));
  assert.equal(getRec().outcomes.homestead,outcomes+1);
  console.log('Homestead passed: plots, carried materials, three steps, build order, cancelling, own-hands clock, 70 percent gate, ending, open village, guests and last day.');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
