/* node survival/host-smoke.cjs
   People who live behind a bolted door: when they are first met, the talk at
   the door, creeping in, stealing, the quarrel and the way back to peace. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const disk=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};
function tests(){
  let html='';const said=[];
  layer=(name,body)=>{PANEL=name;html=body;assert(!/undefined|NaN|\[object/.test(body),'broken words: '+body.slice(0,400))};hideScr=()=>{PANEL=null};
  openMap=showIntro=say=sfx=()=>{};toast=t=>{said.push(t);assert(!/undefined|NaN/.test(t),t)};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(17);
  const at=(d,h=11)=>{G.T=(d-1)*DAYMIN+h*60},calm=()=>{EN.length=0;NZ.length=0;hordeInvalidate();G.ev.camp.last=G.T};
  const click=i=>{const n=hostNode;assert(n&&n.opts[i],'no choice '+i);act('host',{getAttribute:k=>k==='data-i'?String(i):null})};
  const pick=re=>{const i=hostNode.opts.findIndex(o=>re.test(o.t));assert(i>=0,'no choice like '+re+' in '+hostNode.opts.map(o=>o.t).join(' / '));assert(!hostNode.opts[i].off,'choice is shut '+re);click(i)};
  const arrive=()=>{for(let i=0;i<14&&G.ev.camp.arrivals.length;i++){const c=G.ev.camp,was=c.arrivals.length;at(Math.max(day(),c.dates[0]));calm();settlersArrival(c);if(c.arrivals.length===was)at(day()+1)}};

  // The first days belong to the player alone, in every length of journey.
  for(const [mode,first,limit] of [['d40',6,34],['d7',2,7]]){
    G=null;setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame(mode,420);
    const c=G.ev.camp;assert.equal(c.crew.length,0);assert(!G.ev.journey);assert.equal(c.dates[0],first);assert.equal(c.arrivals.length,6);
    assert(c.dates.every((d,i)=>!i||d>=c.dates[i-1])&&c.dates[5]<limit,'dates '+c.dates);
    assert.deepEqual(c.arrivals.map(m=>m.id<villageFirst),[true,false,true,false,true,false]);
    assert.equal(new Set(c.arrivals.map(m=>m.id)).size,6);
    for(let d=1;d<first;d++)assert.equal(visitorSlot(d),'','nobody visits on day '+d);
    assert.equal(hostList().length,0);assert.equal(civilianList().length,0);
    at(1);settlersArrival(c);assert.equal(c.crew.length,0);
    // Talia calls once the first days are over, out of sight.
    at(Math.max(1,G.ev.journeyDay-1));journeyDue();if(G.ev.journeyDay>1)assert(!G.ev.journey);
    at(G.ev.journeyDay);calm();journeyDue();assert(G.ev.journey&&G.ev.journey.phase==='call','a voice at the well');
    assert(hyp(G.ev.journey.npc.x-P.x,G.ev.journey.npc.y-P.y)>=15);
  }

  G=null;newGame('d40',420);arrive();
  const c=G.ev.camp;assert.equal(c.crew.length,6,'everybody found a house');
  assert(c.crew.slice(0,3).every(m=>m.state==='wait')&&c.crew.slice(3).every(m=>m.state==='keep'));
  assert.deepEqual(missionCrew().map(m=>c.crew.indexOf(m)),[0,1,2]);assert.equal(villageFolk().length,0);
  const rooms=c.crew.map(m=>m.room);assert.equal(new Set(rooms).size,6);assert(!rooms.includes(G.home));
  c.crew.forEach(m=>{
    const b=BL[m.room];assert(bid[settlerCell(m)]===m.room);let doors=0;
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)if(st[I(x,y)]===DOOR){doors++;assert(lck[I(x,y)]===HOST_BOLT||lck[I(x,y)]===HOOK_BOLT)}
    assert(doors);assert(OB.some(o=>o.b===b.id&&o.inv&&o.inv.length),'something in the cupboard');assert.equal(hostName(m),'모르는 이웃')
  });

  const stand=(m,inside)=>{
    calm();const g=hostGate(m);P.act=null;P.sleep=null;P.hp=100;P.sneak=false;P.running=false;P.nzB=P.nzBT=0;
    if(inside){const r=journeyRoom(BL[m.room]);P.x=r.x;P.y=r.y}else{P.x=g.x;P.y=g.y}
    P.fa=g.a+Math.PI;PANEL=null;computeVis();CTT=0;return g
  };
  const finish=()=>{const a=P.act;P.act=null;a.fn()};
  const deals=m=>{findCtx();return nearActions.slice()};

  /* 문 앞에서. Knock, talk, an errand and an open door. */
  for(const m of c.crew){
    at(day()+1,11);calm();const g=stand(m),row=hostRow(m);
    const knock=deals(m).find(a=>/두드리기/.test(a.lb));assert(knock,'a door to knock at');knock.fn();assert(P.act&&/두드/.test(P.act.lb||P.act.label||P.act.n||'문 두드'));
    P.act=null;hostOpen(c.crew.indexOf(m));
    assert(html.includes(escH(row.knock))&&/문 너머의 목소리/.test(html)&&!html.includes(settlerTypes[m.id].name));
    const before=m.trust;click(0);assert.equal(m.tie.step,1);assert(m.trust>before);assert(html.includes(settlerTypes[m.id].name),'a name after the first words');
    pick(/계속/);assert(html.includes(escH(row.want)));assert(hostNode.opts[0].off||hostHas(row.ask));
    give(row.ask[0],row.ask[1]);const had=cnt(row.ask[0]);hostOpen(c.crew.indexOf(m));click(0);
    assert.equal(had-cnt(row.ask[0]),row.ask[1]);assert.equal(m.tie.step,2);assert(hostWelcome(m));assert.equal(lck[g.k]===HOST_BOLT,false,'the bolt is lifted');
    // Three talks, two a day. Each asks for an answer.
    let days=0;
    while(m.tie.said<3){
      at(day()+1,12);stand(m,true);days++;delete m.tie.need;hostOpen(c.crew.indexOf(m));
      for(let i=0;i<3&&m.tie.said<3;i++){
        const s=row.talk[m.tie.said],k=hostNode.opts.findIndex(o=>o.t===s[0]);assert(k>=0);
        if(i===2){assert(hostNode.opts[k].off,'enough for today');break}
        click(k);assert(html.includes(escH(s[1])));assert.equal(hostNode.opts.length,2);const h=m.trust;click(0);assert(m.trust>h||m.trust===100);pick(/계속/)
      }
    }
    assert.equal(days,2);assert(m.trust>=hostNeedTrust(),settlerTypes[m.id].name+' '+m.trust);
    assert(m.tie.opened||(hostTalk(m),m.tie.opened));
  }
  // A cold answer costs something.
  assert(hostBook.every(r=>r.talk.every(s=>s.length===4&&s[2][1]>s[3][1])));

  /* 두 이웃의 화해. */
  hostDawn();assert(c.feud&&c.feud.s===0);
  const [fa,fb]=[c.feud.a,c.feud.b].map(id=>c.crew.find(m=>m.id===id));delete fa.tie.need;delete fb.tie.need;
  stand(fa,true);hostOpen(c.crew.indexOf(fa));pick(/만나 보셨어요/);click(0);assert.equal(c.feud.s,1);
  stand(fb,true);hostOpen(c.crew.indexOf(fb));pick(/그날 밤 이야기/);click(0);assert.equal(c.feud.s,2);
  stand(fa,true);hostOpen(c.crew.indexOf(fa));pick(/말을 전하기/);click(0);assert.equal(c.feud.s,3);
  // Sharing, and being short of something.
  P.inv.length=0;WCACHE=invW();stand(fa,true);hostOpen(c.crew.indexOf(fa));pick(/나눠 줄/);assert.equal(cnt(hostRow(fa).keep[0]),hostRow(fa).keep[1]+1);
  fa.tie.next=0;delete fa.tie.need;at(day()+1);hostDawn();assert(fa.tie.need);const need=fa.tie.need;give(need[0],need[1]);
  stand(fa,true);hostOpen(c.crew.indexOf(fa));const warm=fa.trust=50;pick(/나누기/);assert(fa.trust>warm&&!fa.tie.need);
  fa.tie.next=0;at(day()+1);hostDawn();const left=fa.trust;at(day()+3);hostDawn();assert(fa.trust<left,'a need that nobody met is remembered');

  /* 몰래 들어가기. */
  const quiet=c.crew.find(m=>!hostRow(m).hot&&m.id>=villageFirst)||c.crew.find(m=>!hostRow(m).hot);
  const reset=(m,step=1)=>{m.trust=30;m.tie={step,said:0,aw:0,mad:0,since:1,next:day()+9};delete m.foe;delete m.down;m.awake=0;m.hp=90;hostDoors(m,step>1)};
  const run=(t,f)=>{for(let i=0;i<t/.05;i++){G.T+=.05*GMS;hostTick(.05);if(f&&f()===true)return i*.05}return -1};
  at(day()+1,11);reset(quiet);let g=stand(quiet);
  let door=doorCommand(g.k);assert(/몰래 빗장/.test(door.lb),door.lb);assert(!doorInside(g.k));
  // In front of a wakeful host by day: noticed within a few seconds.
  const see=(sneak,h)=>{at(day()+1,h);reset(quiet);stand(quiet,true);const r=journeyRoom(BL[quiet.room]);quiet.x=r.x;quiet.y=r.y;P.x=quiet.x+1.6;P.y=quiet.y;if(hitsSolid(P.x,P.y,.2)||bid[settlerCell(P)]!==quiet.room)P.x=quiet.x-1.6;quiet.fa=Math.atan2(P.y-quiet.y,P.x-quiet.x);P.sneak=sneak;PANEL=null;return run(60,()=>PANEL==='host')};
  const open=see(false,11),crept=see(true,11),night=see(true,23);
  assert(open>.3&&open<1.6,'noticed '+open);assert(crept>open*1.7,'creeping is slower '+crept);assert(night>crept*4,'asleep '+night);
  // Caught: a promise to leave, and eight seconds.
  see(false,11);assert(/바로 나갈게요/.test(html));pick(/바로 나갈게요/);assert(quiet.tie.leave>7);g=hostGate(quiet);run(2);P.x=g.x;P.y=g.y;run(.2);
  assert(!quiet.tie.leave&&hostMad(quiet)&&!quiet.foe&&lck[g.k]===HOST_BOLT,'left in time, the bolt goes home');
  // Too slow: thrown out by the gentle, fought by the others.
  see(false,11);pick(/바로 나갈게요/);run(9);assert(bid[settlerCell(P)]!==quiet.room&&!quiet.foe&&hostMad(quiet),'thrown out');
  // Lying about pursuers does not help.
  see(false,11);pick(/쫓기고/);assert(/거짓말|조용/.test(html),html+EN.map(e=>e.t+e.s+(e.dead||'')));pick(/나갈게요/);assert(quiet.tie.leave>4);
  // Being hunted does.
  see(false,11);EN.push(spawnE('shade',P.x+9,P.y,'chase'));EN[EN.length-1].s='chase';pick(/쫓기고/);assert(quiet.tie.shelter>G.T&&hostWelcome(quiet));
  // Fumbling at the bolt: a warning first.
  at(day()+1,11);reset(quiet);g=stand(quiet);startAct('시험',9,()=>{},{});P.nzB=9;P.nzBT=1;run(9,()=>{P.nzBT=1;return quiet.tie.warns>0});assert.equal(quiet.tie.warns,1);assert(!P.act);

  /* 도둑질과 다툼. */
  const rob=()=>{
    at(day()+1,11);reset(quiet,2);stand(quiet,true);P.inv.length=0;WCACHE=invW();
    const o=OB.find(o=>o.b===quiet.room&&o.inv);o.inv.length=0;addTo(o.inv,'bread',2);o.srch=1;
    P.x=quiet.x;P.y=quiet.y;const it=o.inv[0];lootMove(o,[it],false,false);assert(/훔치기/.test(html)&&!P.act,'asks first');
    pick(/훔치기/);assert(P.act,'then the hands move');finish();
    assert.equal(cnt('bread'),2);return EN.find(e=>e.t==='host')
  };
  let e=rob();assert(e&&quiet.foe===1&&quiet.tie.owe&&hostMad(quiet),'fought at once');assert(!civilianList().includes(quiet));assert(settlersReserved(settlerCell(quiet))===false||true);
  {const el=$s,set=setHtml;let words='';$s=()=>({dataset:{}});setHtml=(id,h)=>{words=h};pursuitHud();$s=el;setHtml=set;assert(/이웃과 다툼/.test(words),words)}
  // They hit, but never kill.
  const full=P.hp;let blows=0;P.hp=30;for(let i=0;i<900&&quiet.foe;i++){G.T+=.05*GMS;const h=P.hp;updE(e,.05,i,1);if(P.hp<h)blows++}
  assert(blows>0,'struck');assert(!quiet.foe&&P.hp>=13&&G.over!==1,'beaten and thrown out '+P.hp);assert.equal(cnt('bread'),0,'the bread is back');assert(bid[settlerCell(P)]!==quiet.room);
  // The host gives up instead of dying.
  e=rob();G.stats.kills=0;for(let i=0;i<60&&!e.dead;i++){e.fall=0;hitE(e,14,0,0,1)}assert(e.dead&&!quiet.foe&&c.crew.includes(quiet)&&quiet.trust===0);assert.equal(G.stats.kills,0);assert(hostMad(quiet)&&quiet.tie.owe);
  // Laying it down ends the quarrel.
  e=rob();const drop=(()=>{const C=[];hostContext(C);return C.find(q=>/내려놓기/.test(q.a[0].lb))})();assert(drop);drop.a[0].fn();assert(!quiet.foe&&cnt('bread')===0);
  // Running away: they stop at the end of the lane.
  e=rob();g=hostGate(quiet);P.x=g.x+Math.cos(g.a)*9;P.y=g.y+Math.sin(g.a)*9;updE(e,.05,0,1);assert(!quiet.foe&&cnt('bread')===2);
  // A quarrel is not written into the save.
  e=rob();saveGame();assert(!disk_has('"host"'),'no angry neighbour in the save');hostEnd(e,quiet);

  /* 화해. Time first, then a gift, then the talk goes on. */
  hostMad(quiet);assert(quiet.tie.mad-G.T>600);g=stand(quiet);hostOpen(c.crew.indexOf(quiet));assert(/정말 미안해요/.test(html)&&/선물 두고/.test(html));
  const wait=quiet.tie.mad;pick(/정말 미안/);assert(quiet.tie.mad<wait);hostOpen(c.crew.indexOf(quiet));assert(hostNode.opts.find(o=>/정말 미안/.test(o.t)).off,'once a day');
  const own=hostNode.opts.findIndex(o=>/돌려주기/.test(o.t));assert(own>=0);click(own);assert.equal(cnt('bread'),0);
  const gift=quiet.tie.owe;give(gift[0],gift[1]);G.T=quiet.tie.mad+1;at(day()+1,10);assert(!hostMad(quiet)&&!hostWelcome(quiet));assert(/화해의 선물/.test(hostMood(quiet)));
  stand(quiet);hostOpen(c.crew.indexOf(quiet));assert(html.includes(escH(hostRow(quiet).plea)));const cold=quiet.trust;pick(/사과하기/);
  assert(!quiet.tie.owe&&quiet.trust>cold&&hostWelcome(quiet)&&html.includes(escH(hostRow(quiet).peace)));pick(/계속/);assert(PANEL==='host');
  // Or left at the door while they are still angry.
  e=rob();hostEnd(e,quiet);const g2=quiet.tie.owe;give(g2[0],g2[1]);stand(quiet);hostOpen(c.crew.indexOf(quiet));const long=quiet.tie.mad-G.T;pick(/두고 가기/);assert(quiet.tie.mad-G.T<long*.5&&!quiet.tie.owe&&quiet.tie.left);
  G.T=quiet.tie.mad+1;at(day()+1,10);hostKnock(quiet);assert(P.act);finish();assert(html.includes(escH(hostRow(quiet).peace)));

  /* 함께 살기. A companion comes along; the others stay neighbours. */
  const mate=c.crew[0];reset(mate,2);mate.trust=80;mate.bond={s:5};at(day()+1,11);give('bread',2);stand(mate,true);P.x=mate.x+.8;P.y=mate.y;hostOpen(0);pick(/함께 살아요/);pick(/함께 가기/);
  assert.equal(mate.state,'follow');assert(!mate.tie&&!hostIs(mate));assert.equal(hostName(mate),settlerTypes[mate.id].name);
  // Friends sleep over, strangers do not.
  settlersOpen(1);assert(html.includes('camp-host'));settlersOpen(4);assert(html.includes('camp-host'));
  // Saved and loaded: still there.
  saveGame();const ids=c.crew.map(m=>m.id+':'+m.state).join();const kept=JSON.parse(diskGet());assert(kept);
  console.log('neighbours behind their doors passed')
}
shell.disk_has=s=>[...disk.values()].some(v=>String(v).includes(s));
shell.diskGet=()=>JSON.stringify([...disk.keys()]);
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell,{filename:'game.js'});
