/* node survival/siege-smoke.cjs
   The morning that opens the fort: everything it asks for, neighbours who come
   only when asked in person, the way round the walls, the horn, three waves,
   the commander, a retreat that loses nobody, a save in the middle of it all,
   and the seventh ending. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8'),disk=new Map(),REPORT=process.argv.includes('--report'),ONLY=process.argv[3]||'';
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,REPORT,ONLY,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};
function tests(){
  let html='',said=[];
  layer=(name,body)=>{PANEL=name;html=body;assert(!/undefined|NaN|\[object/.test(body),'broken words: '+body.slice(0,400))};hideScr=()=>{PANEL=null};scrHtml=(c,h)=>{html=h;assert(!/undefined|NaN/.test(h))};
  openMap=showIntro=say=sfx=()=>{};taleSay=toast=t=>{said.push(t);assert(!/undefined|NaN/.test(t),t)};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(5);
  const at=(d,h)=>{G.T=(d-1)*DAYMIN+h*60;if(G.ev.camp)G.ev.camp.last=G.T};
  const finish=()=>{const a=P.act;assert(a,'nothing is being done');P.act=null;a.fn()};
  const home=()=>{const r=journeyRoom(BL[G.home]);P.x=r.x;P.y=r.y;EN.length=0;P.act=null;PANEL=null;computeVis()};
  const arrive=()=>{const r=journeyRoom(BL[G.home]);P.x=r.x;P.y=r.y;for(let i=0;i<60&&G.ev.camp.arrivals.length;i++){const c=G.ev.camp,was=c.arrivals.length;at(Math.max(day(),c.dates[0]),11);EN.length=0;settlersArrival(c);if(c.arrivals.length===was)at(day()+1,11)}};
  const pick=re=>{const i=hostNode.opts.findIndex(o=>re.test(o.t));assert(i>=0,'no choice like '+re+' in '+hostNode.opts.map(o=>o.t).join(' / '));hostAct(i)};
  const start=(seed,mode='d40',risk='normal')=>{G=null;setup={job:'scout',risk,trait:'plain',death:'legacy',view:'quarter'};newGame(mode,seed);said=[];html=''};
  const acts=()=>{const C=[];siegeContext(C);return C.map(c=>c.a[0])};
  const act=re=>{const a=acts().find(a=>re.test(a.lb));assert(a,'no '+re+' among '+acts().map(a=>a.lb).join(' / '));a.fn()};
  function ready(){
    arrive();P.xp={fight:300,carp:300,fora:300,faith:500};MARKS.slice(0,18).forEach(m=>G.ev.marks.got[m[0]]=1);
    G.ev.keys.made.army=1;G.ev.camp.crew.forEach(m=>{m.tie=m.tie||{};m.tie.step=2;m.trust=80;m.hp=90;m.bond={s:6};if(m.id<3){m.state='home';m.first=true;m.room=G.home}});
  }

  // A week has no room for a siege, and the card is not even there.
  start(420,'d7');finaleOpen();assert(!html.includes('성을 여는 아침'));PANEL=null;

  start(420);const S=siegeState();home();finaleOpen();
  assert(html.includes('성을 여는 아침')&&html.includes('방패와 투구')&&/data-k="go" disabled/.test(html)&&html.includes('준비가 더 필요해요'));
  siegeAct('go');assert(!S.on,'nobody marches unprepared');
  assert.equal(siegeNeeds().length,7);

  // Faith, traces, trades and the banner do not bring a single person along.
  ready();home();at(29,8);assert.equal(siegeMen().length,0);
  const host=G.ev.camp.crew.find(m=>m.id>2),mate=G.ev.camp.crew.find(m=>m.id<3);
  const talk=m=>{EN.length=0;P.act=null;PANEL=null;P.x=m.x;P.y=m.y;hostNode=null;m.tie.greet=day();hostTalk(m)};
  host.bond.s=2;talk(host);assert(!hostNode.opts.some(o=>/성을 열러/.test(o.t)),'the favour comes first');
  host.bond.s=6;host.trust=50;talk(host);assert(!hostNode.opts.some(o=>/성을 열러/.test(o.t)),'and so does trust');
  host.trust=80;talk(host);pick(/성을 열러/);assert(html.includes(escH(SIEGE_ASK[host.id][0]))&&S.men.includes(host.id));
  talk(host);assert(!hostNode.opts.some(o=>/성을 열러/.test(o.t)),'asked once');
  home();mate.x=P.x+.5;mate.y=P.y;settlersOpen(G.ev.camp.crew.indexOf(mate));assert(html.includes('data-k="march"'));
  settlersAct('camp',G.ev.camp.crew.indexOf(mate),'march');assert(S.men.includes(mate.id));
  G.ev.camp.crew.forEach(m=>{if(!S.men.includes(m.id)){PANEL=null;siegeAsk(m)}});assert(siegeMen().length>=siegeHands(),'enough people can come: '+siegeMen().length);

  // Shield after shield, and bread for the road.
  home();P.inv=[];siegeAct('gear');assert(!P.act);give('hammer',1);
  for(let i=0;i<siegeHands();i++){SIEGE_KIT.forEach(c=>give(c[0],c[1]));siegeAct('gear');finish();PANEL=null}
  assert.equal(S.gear,siegeHands());SIEGE_KIT.forEach(c=>assert.equal(cnt(c[0]),0));give('bronze',2);siegeAct('gear');assert(!P.act,'no more than needed');
  give('matzo',siegeHands()*2+3);siegeAct('food');assert.equal(S.food,siegeHands()*2);assert.equal(cnt('matzo'),3);PANEL=null;
  at(20,8);siegeAct('go');assert(!S.on,'not before seven tenths of the journey');at(29,15);siegeAct('go');assert(!S.on,'not in the afternoon');
  at(29,8);assert(siegeSet());finaleOpen();assert(!/data-k="go" disabled/.test(html));PANEL=null;siegeAct('go');
  const on=()=>S.on;assert(on()&&on().s==='gather'&&G.ev.pin.siege&&on().men.length>=siegeHands());
  assert(journeyRoute(I(P.x|0,P.y|0),I(on().at[0]|0,on().at[1]|0),true),'a road leads there');
  on().men.forEach(m=>{assert(!hitsSolid(m.x,m.y,.18));assert(hyp(m.x-on().at[0],m.y-on().at[1])<7)});
  assert(G.ev.camp.crew.filter(m=>m.march).length===on().men.length&&!civilianList().some(m=>m.march));
  // Whoever does not come in time finds nobody there, and nothing is lost.
  const kept=JSON.stringify([S.gear,S.food]);at(29,17.2);siegeTick(.05);assert(!S.on&&!G.ev.pin&&JSON.stringify([S.gear,S.food])===kept);
  assert(!G.ev.camp.crew.some(m=>m.march));

  // One whole day, step by step, with a player who fights only a little.
  function drive(dt,goal,pace=3){
    G.T+=dt*GMS;NZ.length=0;hordeBudget-=dt;
    if(goal&&!P.act){const d=hyp(goal[0]-P.x,goal[1]-P.y);if(d>.2){let g=goal;if(!clearStrike(P.x,P.y,goal[0],goal[1])||stuck>.2){const s=hordeRoute({x:P.x,y:P.y,tx:goal[0],ty:goal[1],stk:1,gt:0});if(s)g=[s[0]+.5,s[1]+.5]}
      const l=hyp(g[0]-P.x,g[1]-P.y)||1,v=Math.min(l,pace*dt),ox=P.x,oy=P.y;moveC(P,(g[0]-P.x)/l*v,(g[1]-P.y)/l*v,.2);P.fa=Math.atan2(g[1]-P.y,g[0]-P.x);stuck=hyp(P.x-ox,P.y-oy)<v*.3?stuck+dt:Math.max(0,stuck-dt*.3)}}
    if(tick++%4===0)computeVis();siegeTick(dt);updEnemies(dt);
    assert(siegeCrew().every(m=>Number.isFinite(m.x+m.y+m.hp+m.fa)&&!hitsSolid(m.x,m.y,.1)),'somebody is inside a wall');
    if(P.act){P.act.t+=dt;if(P.act.t>=P.act.d){const a=P.act;P.act=null;a.fn()}}
  }
  let stuck=0,tick=0;
  function battle(o){
    const log={hurt:0,downs:0,time:0,max:0,raised:0};let hit=0,lastHp=100;P.hp=100;P.bleed=0;tick=0;
    for(;log.time<900&&S.on&&!G.over;log.time+=.05){
      const n=S.on,foes=siegeFoes(),near=foes.filter(e=>!(e.fall>0)).sort((a,b)=>hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y))[0],down=n.men.find(m=>m.down);
      log.max=Math.max(log.max,foes.length);
      let goal=n.s==='walk'?n.stops[n.turn]:n.s==='horn'?n.front:n.s==='gather'?n.at:n.mid;
      if(near&&hyp(near.x-P.x,near.y-P.y)<14)goal=o.fight?[near.x,near.y]:[P.x,P.y];
      if(o.aid&&down&&(!near||hyp(near.x-P.x,near.y-P.y)>5)&&cnt('bandage')&&hyp(down.x-P.x,down.y-P.y)<18){goal=[down.x,down.y];if(hyp(down.x-P.x,down.y-P.y)<1.6&&!P.act){act(/일으켜/);log.raised++}}
      // Somebody well prepared: the strength of the sword of the Spirit at the fifth step.
      hit-=.05;if(o.fight&&near&&hit<=0&&hyp(near.x-P.x,near.y-P.y)<1.5){hit=.75;hitE(near,58,.5,false,'sword',Math.atan2(near.y-P.y,near.x-P.x),'cut','sword')}
      if(!P.act&&!foes.length&&n.s==='horn'&&hyp(P.x-n.front[0],P.y-n.front[1])<2.4)act(/뿔나팔/);
      if(!P.act&&n.s==='flag'&&hyp(P.x-n.mid[0],P.y-n.mid[1])<2.4)act(/깃발 세우기/);
      drive(.05,goal);if(P.hp<lastHp)log.hurt+=lastHp-P.hp;P.hp=Math.max(o.heal?80:1,P.hp);lastHp=P.hp;P.bleed=0;P.fear=0;P.hurtT=0;P.guardT=0;
      log.downs=Math.max(log.downs,n.men.filter(m=>m.down).length);
      if(o.stop&&o.stop(n,log))break
    }
    log.time=Math.round(log.time);log.hurt=Math.round(log.hurt);return log
  }
  const march=()=>{home();S.rest=0;S.food=99;S.gear=99;at(29,8);siegeAct('go');assert(S.on);P.x=S.on.at[0];P.y=S.on.at[1];computeVis();siegeTick(.05);assert(S.on.met);act(/깃발을 들고/)};
  const wall=[...st];
  march();assert.equal(on().s,'walk');assert.equal(on().stops.length,7);
  on().stops.concat([on().front,on().mid]).forEach(p=>assert(!solidXY(p[0]|0,p[1]|0)&&TF[I(p[0]|0,p[1]|0)]<1e8));
  let log=battle({fight:false,stop:(n)=>n.turn===1});assert.equal(on().turn,1);assert(said.includes(SIEGE_WALK[0]));
  // Out of reach, out of the day: nobody is lost, but the road bread is.
  P.x=TOWNS[0].cx;P.y=TOWNS[0].cy;siegeTick(.05);assert(!S.on&&S.food===0&&S.gear===97&&S.rest===day()+2&&!EN.some(e=>e.siege));
  home();at(30,8);S.food=99;siegeAct('go');assert(!S.on,'two days of rest');

  march();give('bandage',12);Math.random=mulberry(11);
  log=battle({fight:true,aid:true,heal:true,stop:n=>n.s==='horn'&&n.blow===1});
  assert.equal(on().s,'horn');SIEGE_WALK.forEach(l=>assert(said.includes(l)));assert(log.max>=2,'soldiers came out of the gates');
  const gate=siegeGates(siegeTown())[S.gate];assert(isDoorish(st[I(Math.floor(gate[0]-(gate[2]?0:.5)),Math.floor(gate[1]-(gate[3]?0:.5)))])||st[I(gate[0]|0,gate[1]|0)],'the gate still stands');
  log=battle({fight:true,aid:true,heal:true,stop:n=>n.s==='breach'&&n.wave===1});
  assert(S.open&&S.rub.length>2);let gap=0;for(const [k,v] of wall.entries())if(v!==st[k]&&!st[k])gap++;assert(gap>=6,'a wide breach '+gap);
  assert(journeyRoute(I(on().front[0]|0,on().front[1]|0),I(on().mid[0]|0,on().mid[1]|0),false),'and the way in is open');
  // A save in the middle of the yard brings back as many soldiers as there were.
  assert(on().left>0);saveGame();const left=on().left,wave=on().wave;
  G=null;loadGame(hasSave());sessionStart(false);PANEL=null;computeVis();
  const S2=G.ev.siege;assert(S2.on&&S2.on.wave===wave);siegeTick(.05);assert.equal(siegeFoes().length,left);
  return {S:S2,battle,march,start,ready,home,at,drive,act,said:()=>said,html:()=>html,log}
}
function rest(t){
  const {battle}=t;
  // Even a well prepared player loses some of these days, so each may be tried again.
  for(const [risk,seed] of [['normal',33],['story',420],['hard',83]]){
    if(ONLY&&ONLY!=='win'+risk)continue;
    let boss,kneel,log,s,tries=0;
    do{
      t.start(seed,'d40',risk);t.ready();s=siegeState();s.men=G.ev.camp.crew.map(m=>m.id);t.use(s);
      t.march();give('bandage',14);Math.random=mulberry(seed+1+tries*7);boss=kneel=0;
      log=battle({fight:true,aid:true,heal:true,stop:()=>{const b=EN.find(e=>e.boss);if(b)boss=1;if(b&&b.out)kneel=1;return G.over===2}});
      if(REPORT)console.log(risk,seed,tries,JSON.stringify(log),codexState().result||'LOST')
    }while(codexState().result!=='army'&&++tries<5);
    assert(boss&&kneel,'the commander came and knelt');assert.equal(codexState().result,'army');assert.equal(G.over,2);assert(s.won>=siegeTune().men);
    assert(!s.on&&!EN.some(e=>e.siege&&!e.out));assert.equal(G.stats.kills,0,'nobody was killed');
    assert.equal(getRec().outcomes.army>0,true);
    const keep=G.over;showEnding();assert(t.html().includes('성을 여는 아침')&&t.html().includes(s.won+'명과 함께'));G.over=keep
  }
  // Without a hand to help and nobody to raise them, the neighbours cannot do it alone.
  let lost=0;if(!ONLY||ONLY==='alone')for(const seed of [3,4]){t.start(420,'d40','normal');t.ready();const s=siegeState();s.men=G.ev.camp.crew.map(m=>m.id).filter(i=>i!==2);t.use(s);t.march();Math.random=mulberry(seed);const log=battle({fight:false,heal:true});if(REPORT)console.log('alone',JSON.stringify(log),codexState().result||'-');if(!codexState().result)lost++}
  if(!REPORT&&(!ONLY||ONLY==='alone'))assert.equal(lost,2,'it takes the player too');
  console.log('Siege OK: seven needs, people asked in person, seven corners, three blasts, a breach, three waves, a kneeling commander, retreat, save and the seventh ending')
}
let body=tests.toString().replace('const S=siegeState()','let S=siegeState()').replace('return {S:S2,','return {use:x=>{S=x},S:S2,');
vm.runInNewContext(source.replace('\nwindow.__sv=','\n('+rest+')(('+body+')());\nwindow.__sv='),shell);
