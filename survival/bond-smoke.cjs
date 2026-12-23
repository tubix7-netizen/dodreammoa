/* node survival/bond-smoke.cjs
   Winning a companion: meals on separate days, the thing they lost, a night at
   their side, the question only a New Testament word answers. The keepers'
   own small stories, rumours from friends, and the joy of a good find. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8'),disk=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}};
function tests(){
  let html='',said=[];
  layer=(name,body)=>{PANEL=name;html=body;assert(!/undefined|NaN|\[object/.test(body),'broken words: '+body.slice(0,400))};hideScr=()=>{PANEL=null};
  openMap=showIntro=say=sfx=()=>{};taleSay=toast=t=>{said.push(t);assert(!/undefined|NaN/.test(t),t)};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(17);
  const at=(d,h=11)=>{G.T=(d-1)*DAYMIN+h*60;G.ev.camp.last=G.T},calm=()=>{EN.length=0;NZ.length=0;hordeInvalidate();G.ev.camp.last=G.T};
  const arrive=()=>{for(let i=0;i<14&&G.ev.camp.arrivals.length;i++){const c=G.ev.camp,was=c.arrivals.length;at(Math.max(day(),c.dates[0]));calm();settlersArrival(c);if(c.arrivals.length===was)at(day()+1)}};
  const pick=re=>{const i=hostNode.opts.findIndex(o=>re.test(o.t));assert(i>=0,'no choice like '+re+' in '+hostNode.opts.map(o=>o.t).join(' / '));assert(!hostNode.opts[i].off,'shut '+re+' '+hostNode.opts[i].s);hostAct(i)};
  const shut=re=>{const o=hostNode.opts.find(o=>re.test(o.t));return !o||!!o.off};
  const finish=()=>{const a=P.act;assert(a);P.act=null;a.fn()};
  const inside=m=>{calm();const r=journeyRoom(BL[m.room]);m.x=r.x;m.y=r.y;P.x=r.x;P.y=r.y;P.act=null;P.sleep=null;P.hp=100;P.fear=5;PANEL=null;computeVis()};
  const talk=m=>{inside(m);hostOpen(G.ev.camp.crew.indexOf(m));assert.equal(PANEL,'host')};
  const find=m=>{const q=m.bond.at;calm();let best=null;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=(q[0]|0)+dx,y=(q[1]|0)+dy,k=I(x,y);if(bid[k]===q[3]&&!solid(k)&&(!best||hyp(dx,dy)<best[2]))best=[x+.5,y+.5,hyp(dx,dy)]}
    P.x=best[0];P.y=best[1];PANEL=null;assert.equal(bondHere(),m);const C=[];keyContext(C);C[0].a[0].fn();finish();assert(m.bond.has&&html.includes(bondRow(m).lost)&&html.includes('treasure'));assert(!bondHere())};
  const start=(seed,mode='d40')=>{G=null;setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame(mode,seed);said=[];arrive();G.ev.camp.crew.forEach(m=>{m.tie.step=2;m.tie.next=999;m.tie.said=hostRow(m).talk.length;m.tie.opened=1;m.trust=50})};

  assert.equal(BONDS.length,settlerTypes.length);
  BONDS.forEach((b,i)=>{assert(b.lost&&b.want&&b.found.length>30&&b.back&&IT[b.gift[0]]);if(i<3){assert.equal(b.meals.length,3);assert.equal(b.watch.length,4);b.word.forEach(w=>assert(wordNew(w),'a New Testament word'))}});

  start(420);let c=G.ev.camp;
  const mates=c.crew.filter(m=>m.id<3),keepers=c.crew.filter(m=>m.id>2);assert.equal(mates.length,3);
  for(const m of mates){
    const row=bondRow(m),d0=day()+1;at(d0,11);P.inv=[];G.stats.read=[];
    // An open heart is not enough, and one loaf is not either.
    m.trust=54;talk(m);assert(shut(/함께 살아요/));m.trust=56;give('bread',1);talk(m);pick(/함께 살아요/);
    assert(html.includes(escH(row.no))&&m.state==='wait'&&cnt('bread')===1);assert.equal(settlersJoin(c.crew.indexOf(m)),false,'no loaf buys a companion');
    assert.equal(m.state,'wait');
    pick(/밥이라도/);
    for(let n=0;n<3;n++){
      at(d0+n,12);P.inv=[];talk(m);assert(shut(/나눠 먹기|함께 밥/));give('bread',1);talk(m);pick(/나눠 먹기/);
      assert(html.includes(escH(row.meals[n][0]))&&cnt('bread')===0);give('bread',1);
      pick(/./);assert(html.includes(escH(row.meals[n][2])));pick(/./);
      if(n<2){assert.equal(m.bond.s,1);talk(m);assert(shut(/나눠 먹기/),'one meal a day')}
    }
    assert.equal(m.bond.s,2);assert(html.includes(escH(row.want))&&m.bond.at);assert(/찾기/.test(hostMood(m)));
    const q=m.bond.at,b=BL[q[3]];assert(b.id!==G.home&&b.id!==m.room&&!Object.values(keyState().at).some(p=>p[3]===b.id));
    // Someone stands guard before the player comes near.
    calm();P.x=q[0]+20;P.y=q[1];bondEye.t=0;bondTick(1);assert.equal(q[4],1);
    find(m);talk(m);pick(/건네기/);assert(html.includes(escH(row.back)));assert.equal(m.bond.s,3);

    // The night. Not by day, not from afar, not asleep.
    at(day(),12);talk(m);assert(shut(/오늘 밤/));at(day(),20.5);talk(m);pick(/오늘 밤/);assert(bondNightNow()===m);
    P.x=BL[G.home].x0+2;P.y=BL[G.home].y0+2;bondTick(.05);assert(!m.bond.v&&m.bond.s===3,'left alone');
    at(day()+1,21);talk(m);pick(/오늘 밤/);inside(m);P.sleep=true;bondTick(.05);assert(!m.bond.v&&!P.sleep&&m.bond.s===3,'asleep');
    at(day()+1,21);talk(m);pick(/오늘 밤/);inside(m);
    let waves=0,came=0,most=0;const end=m.bond.v.end;
    for(let i=0;i<5000&&m.bond.v;i++){G.T+=.6;const w=m.bond.v.w;bondTick(.5);if(m.bond.v&&m.bond.v.w>w){waves++;const n=EN.filter(e=>e.vigil===m.id).length;came+=n;most=Math.max(most,n);assert(EN.every(e=>e.s==='go'));EN.length=0}}
    assert(waves>=3&&came>=6&&most<=4,'waves '+waves+' foes '+came);assert.equal(m.bond.s,4);assert(G.T>=end&&G.T<end+3);assert.equal(P.fear,0);

    // The question. Faith first, then the right word.
    at(day(),6.5);assert(G.T<m.bond.rest);talk(m);assert(shut(/무슨 생각/));at(day(),12);P.xp.faith=0;talk(m);pick(/무슨 생각/);assert(html.includes('믿음 2단계'));
    P.xp.faith=200;G.stats.read=[0,12,18];G.ev.wordMask=0;talk(m);pick(/무슨 생각/);assert(html.includes('떠오르지 않는다'));assert.equal(G.ev.wordWant,row.word[0]);
    const it={id:'scroll',b:3};receiveWord(it,true);assert.equal(it.b,row.word[0],'the next scroll holds it');const other={id:'scroll',b:3};receiveWord(other,true);assert.equal(other.b,3);
    G.stats.read.push(row.word[0]);talk(m);pick(/무슨 생각/);const was=m.trust;pick(new RegExp(VS[12][0]));assert(m.trust<was&&m.bond.s===4);talk(m);assert(shut(/무슨 생각/),'tomorrow');
    at(day()+1,12);talk(m);pick(/무슨 생각/);assert.equal(hostNode.opts.length,4);pick(new RegExp(VS[row.word[0]][0]));assert(html.includes(escH(row.right)));assert.equal(m.bond.s,5);
    saveGame();
    // And now they come, with something nobody else can do.
    assert(!bondWith(m.id));const field=growYield(0,{id:'barley'});pick(/우리 집/);P.inv=[];pick(/함께 가기/);
    assert.equal(m.state,'follow');assert(!m.tie&&m.bond.s===6&&bondWith(m.id));assert(html.includes(row.can[0])&&html.includes(escH(row.join)));assert.equal(cnt(row.gift[0]),row.gift[1]);
    if(m.id===0)assert.equal(growYield(0,{id:'barley'}),field+1);
    m.state='home';settlersOpen(c.crew.indexOf(m));assert(html.includes(row.can[1]));PANEL=null
  }
  // Abiya's last bandage, once a day and only close by.
  const nurse=mates.find(m=>m.id===2);inside(nurse);nurse.state='follow';nurse.hp=90;at(day()+1,12);P.hp=20;P.bleed=3;bondTick(.05);assert.equal(P.hp,58);assert.equal(P.bleed,0);P.hp=20;bondTick(.05);assert.equal(P.hp,20);
  at(day()+1,12);nurse.x+=30;bondTick(.05);assert.equal(P.hp,20);P.hp=100;

  // Keepers: one lost thing each, and a good gift.
  for(const m of keepers){
    const row=bondRow(m);at(day()+1,11);P.inv=[];talk(m);pick(/도울 일/);assert(html.includes(escH(row.want)));assert.equal(m.bond.s,2);find(m);talk(m);pick(/건네기/);
    assert(html.includes(escH(row.back)));assert.equal(cnt(row.gift[0]),row.gift[1]);assert.equal(m.bond.s,6);assert.equal(m.state,'keep');
    // A friend passes on what they heard, every other day.
    const K=keyState(),n=Object.keys(K.tip).length;talk(m);const o=hostNode.opts.find(o=>/소문/.test(o.t));
    if(o){pick(/소문/);assert.equal(Object.keys(K.tip).length,n+1);assert(KEYS.some(k=>html.includes(escH(k[6]))));talk(m);assert(!hostNode.opts.some(o=>/소문/.test(o.t)))}
  }
  // The first face behind a door, and the first good find.
  G=null;newGame('d40',433);arrive();c=G.ev.camp;const m=c.crew[0];at(day()+1,11);inside(m);P.fear=60;m.tie.mad=0;hostOpen(0);hostAct(0);assert(c.met&&P.fear<=45);
  PANEL=null;P.inv=[];calm();bondEye.t=0;bondTick(1);const J=G.ev.joy;assert(J);said=[];give('honey',1);bondEye.t=0;bondTick(1);assert(J.honey&&said.some(t=>/석청/.test(t)));said=[];give('honey',1);bondEye.t=0;bondTick(1);assert.equal(said.length,0);
  // A week: one meal, one search near home, no night watch.
  start(420,'d7');c=G.ev.camp;const w=c.crew.find(m=>m.id<3),row=bondRow(w);at(day(),11);P.inv=[];give('bread',1);talk(w);pick(/함께 살아요/);pick(/밥이라도/);pick(/나눠 먹기/);pick(/./);pick(/./);assert.equal(w.bond.s,2);
  find(w);talk(w);pick(/건네기/);assert.equal(w.bond.s,4);G.stats.read=[row.word[0],0,1,2];talk(w);pick(/무슨 생각/);pick(new RegExp(VS[row.word[0]][0]));assert.equal(w.bond.s,5);
  // Kept over a save.
  saveGame();loadGame(hasSave());sessionStart(false);const back=G.ev.camp.crew.find(n=>n.id===w.id);assert.equal(back.bond.s,5);talk(back);pick(/함께 살아요/);pick(/함께 가기/);assert.equal(back.state,'follow');
  console.log('Bonds OK: three hard-won companions, six small stories, a night watch, the right word, rumours and joy')
}
vm.runInNewContext(source.replace('\nwindow.__sv=','\n('+tests+')();\nwindow.__sv='),shell);
