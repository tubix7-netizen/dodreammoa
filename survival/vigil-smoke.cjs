/* node survival/vigil-smoke.cjs
   The long night: lamps across the river, the quiet director and the dawn. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map(),els=new Map();
function element(id){
  if(!els.has(id)){
    const c=new Set();
    els.set(id,{id,innerHTML:'',textContent:'',offsetWidth:0,children:[],dataset:{},style:{setProperty(){}},setAttribute(){},querySelector:()=>null,
      set className(v){c.clear();String(v).split(/\s+/).filter(Boolean).forEach(x=>c.add(x))},get className(){return [...c].join(' ')},
      classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x),toggle:(x,on)=>on?c.add(x):c.delete(x)}})
  }
  return els.get(id)
}
let clock=1000;
const only=new Set(['svMood','svFar','svChapter','svArrive','svpan']);
const shell={window:{},document:{getElementById:id=>only.has(id)?element(id):null},assert,console,element,
  performance:{now:()=>clock},tickClock:ms=>{clock+=ms;return clock},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

function tests(){
  showIntro=toast=openMap=sfx=resetControls=()=>{};let said='';say=t=>{said=t};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(77);
  const start=(mode='d40',seed=420)=>{
    setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame(mode,seed);
    STATE='play';PANEL=null;EN=[];NZ=[];FX=[];P.hun=P.thi=P.ene=80;P.fear=0
  };
  const run=(ms,each)=>{for(let t=0;t<ms;t+=50){const now=tickClock(50);if(each)each();vigilFrame(now);updFX(.05)}};
  start();

  // The lamps go out, stay out for some nights, and come back.
  for(const mode of ['d40','d7','inf']){
    G.mode=mode;const days=MODES[mode].days||40,n=[];for(let d=1;d<=days;d++)n.push(farLamps(d));
    const low=n.indexOf(0),back=n.findIndex((v,i)=>i>low&&v);
    assert(n[0]>=4&&low>0&&back>low&&n.at(-1)===FAR_LAMPS,mode+' '+n);
    for(let i=1;i<=low;i++)assert(n[i]<=n[i-1]);for(let i=back;i<n.length;i++)assert(n[i]>=n[i-1]);
    for(let d=1;d<=days;d++){const line=farLine(d);assert(line&&!/undefined|NaN/.test(line),line)}
  }
  G.mode='d40';assert(farLamps(1)===7&&farLamps(16)===0);
  assert.equal(new Set([14,24,39].map(farLine)).size,3);

  // A night keeps its own account and leaves one strength behind.
  start();G.T=21*60;vigilHour(21,1);assert.equal(G.ev.vigil.d,1);
  G.stats.kills+=4;P.hp=41;vigilHurt();P.hp=66;vigilHurt();
  saveGame();assert(!window.__svSaveErr,window.__svSaveErr);
  loadGame(hasSave());assert.deepEqual([G.ev.vigil.hurt,G.ev.vigil.low],[2,41],'the night survives a reload');P.sleep=false;EN=[];P.fear=0;
  P.hun=P.thi=P.ene=80;G.T=DAYMIN+360;vigilHour(6,2);
  const o=G.ev.dawn.owe;assert.equal(G.ev.dawn.n,1);assert.deepEqual([o.d,o.k,o.hurt,o.low,o.pick],[1,4,2,41,1]);
  assert.equal(G.ev.vigil,null);vigilHour(6,2);assert.equal(G.ev.dawn.n,1,'a night counts once');
  const first=dawnChoices().map(g=>g[0]);assert.equal(new Set(first).size,3);
  saveGame();assert(!window.__svSaveErr);loadGame(hasSave());EN=[];P.sleep=false;P.fear=0;
  assert.deepEqual(dawnChoices().map(g=>g[0]),first,'the same three after a reload');

  // It waits for a safe, waking, idle moment.
  dread.owner=null;run(200);
  EN=[{x:P.x+3,y:P.y,s:'chase',t:'shade',hp:9}];assert(!dawnReady());EN=[];assert(dawnReady());
  P.sleep=true;assert(!dawnReady());P.sleep=false;PANEL='bag';assert(!dawnReady());PANEL=null;P.act={t:0,d:9};assert(!dawnReady());P.act=null;
  run(1000);assert.match(element('svChapter').innerHTML,/1번째 밤을 이겨냈다/);assert(element('svMood').classList.contains('rise'));
  assert.equal(PANEL,null);for(let i=0;i<90&&!PANEL;i++)run(50);assert.equal(PANEL,'dawn');
  const card=element('svpan').innerHTML;assert.equal((card.match(/data-a="dawnPick"/g)||[]).length,3);assert(!/undefined|NaN/.test(card));
  dawnPick(first[0]);assert.equal(PANEL,'dawn','a stray tap does not choose');
  tickClock(600);dawnPick('nothing');assert.equal(PANEL,'dawn');
  const before=scriptureBonus(first[0]),step=DAWN_GIFTS.find(g=>g[0]===first[0])[3];
  dawnPick(first[0]);assert.equal(PANEL,null);assert.equal(G.ev.dawn.owe,null);assert.equal(scriptureBonus(first[0]),before+step);
  // Setting it aside brings it back later instead of losing it.
  G.ev.vigil={d:2,k:0,hurt:0,low:90,esc:0,blood:1};vigilHour(6,3);assert.equal(G.ev.dawn.owe.pick,2,'a blood moon pays twice');
  dread.sun=0;run(5000);assert.equal(PANEL,'dawn');dawnLater();run(9000);assert.equal(PANEL,null);run(66000);assert.equal(PANEL,'dawn');
  tickClock(600);dawnKey('1');assert.equal(PANEL,'dawn');assert.equal(G.ev.dawn.owe.pick,1);tickClock(600);dawnKey('3');assert.equal(PANEL,null);
  assert.equal(Object.values(G.ev.dawn.up).reduce((a,b)=>a+b),3);

  // Forty nights never run past the cap, and no bonus grows out of hand.
  for(let d=3;d<60;d++){
    G.ev.vigil={d,k:0,hurt:0,low:90,esc:0,blood:d%5===3?1:0};vigilHour(6,d+1);
    while(G.ev.dawn.owe){dawnCard();if(!G.ev.dawn.owe)break;tickClock(600);dawnPick(dawnChoices()[0][0])}
  }
  for(const g of DAWN_GIFTS){assert.equal(G.ev.dawn.up[g[0]],DAWN_MAX,g[0]);assert(dawnBonus(g[0])<=32);assert(WORD_TRAITS[g[0]],g[0]+' does something')}
  closePanel();

  // Somebody knocked. Left alone until morning, they leave bread.
  for(const opened of [false,true]){
    start();P.sleep=false;const house=dreadHouse();assert(house&&house.door!=null);
    G.T=22*60;vigilHour(21,1);G.ev.vigil.knock={c:house.door};GI=[];
    if(opened){st[house.door]=DOORO;dread.owner=null;run(400);assert(G.ev.vigil.knock.open);st[house.door]=DOOR}
    vigilHour(6,2);const bread=GI.filter(g=>g.it.id==='bread');
    assert.equal(bread.length,opened?0:1);assert.equal(!!G.ev.dawn.owe.gift,!opened);
    if(bread[0]){assert(bid[I(bread[0].x|0,bread[0].y|0)]<0);assert(hyp(bread[0].x-house.door%MW-.5,bread[0].y-(house.door/MW|0)-.5)<1.2)}
  }

  // The director is a mood. It moves no foe, opens no door, takes no time.
  start();G.T=23*60;G.lh=23;vigilHour(21,1);
  for(const t of [23*60,DAYMIN+90]){
    G.T=t;
    for(let i=0;i<80;i++){dreadCueStart(i);assert.notEqual(dread.cue.k,'knock','the whole first night is solitary');dreadCueEnd()}
  }
  start();G.T=DAYMIN+23*60;G.lh=23;vigilHour(21,2);const seenCues=new Set();dread.owner=null;run(100);
  const far=spawnE('shade',P.x+20,P.y+20,'wander');
  const frozen=()=>JSON.stringify([EN.map(e=>[e.x,e.y,e.s,e.hp]),G.T,Array.from(st).reduce((a,b,i)=>(a*31+b*i)|0,7),P.hp,P.hun,P.inv.length]);
  const was=frozen();let hush=0;
  run(900000,()=>{if(dread.cue)seenCues.add(dread.cue.k);if(dread.hush)hush++});
  assert(seenCues.has('knock')&&seenCues.has('roof'),[...seenCues].join());assert(hush>0&&hush<900000/50*.2,'mostly left alone '+hush);
  assert.equal(frozen(),was);assert(!FX.some(f=>f.k==='wraith'));
  // Out of doors: a figure, gone when approached, and one step too many.
  for(let y=100;y<=130;y++)for(let x=100;x<=130;x++){const k=I(x,y);st[k]=0;bid[k]=-1;oid[k]=-1;fl[k]=GRASS;bhp[k]=0}
  P.x=P.y=115.5;EN=[];computeVis();seenCues.clear();let figure=0;
  run(900000,()=>{
    if(dread.cue)seenCues.add(dread.cue.k);
    const f=FX.find(f=>f.k==='wraith');if(f){figure++;assert(hyp(f.x-P.x,f.y-P.y)>2.5);assert(f.e.al<=.86);assert(!EN.includes(f.e))}
    P.mv=1.6;P.x=115.5+Math.sin(clock/9000)*5;P.y=115.5+Math.cos(clock/9000)*5;computeVis()
  });
  assert(figure&&seenCues.has('steps')&&seenCues.has('figure'),[...seenCues].join());
  // Real danger ends a cue at once; daylight and the option keep it away.
  dread.cue=null;dreadCueStart(tickClock(50));EN=[{x:P.x+3,y:P.y,s:'chase',t:'shade',hp:9}];run(200);assert(!dread.cue&&!dread.hush);
  EN=[];OPT.dread=0;dread.next=0;run(30000);assert(!dread.cue);assert(dread.v<.05);OPT.dread=1;
  G.T=12*60;dread.next=0;run(30000);assert(!dread.cue&&dread.v<.05,'noon is calm '+dread.v);

  // Shaking off a long chase is felt once, not after every scuffle.
  G.T=23*60;dread.owner=null;run(100);const foe={x:P.x+4,y:P.y,s:'chase',t:'shade',hp:9};
  EN=[foe];run(3000);EN=[];P.fear=60;run(4000);assert(P.fear>45,'a brief scare is not an escape');
  EN=[foe];run(11000);EN=[];P.fear=60;P.sta=20;element('svChapter').innerHTML='';run(4000);
  assert.match(element('svChapter').innerHTML,/따돌렸다/);assert.equal(P.sta,100);assert(P.fear<=40);
  element('svChapter').innerHTML='';EN=[foe];run(11000);EN=[];run(4000);assert.equal(element('svChapter').innerHTML,'','not again so soon');
  assert.equal(vigilPace(tickClock(5000)),1);dread.slow=tickClock(0)+700;assert(vigilPace(clock)<.4);assert.equal(vigilPace(clock+800),1);

  // Journeys saved before this one simply begin counting at the next dusk.
  start();delete G.ev.vigil;delete G.ev.dawn;vigilHour(6,2);assert(!G.ev.dawn);assert.equal(dawnBonus('guard'),0);assert(!dawnReady());
  console.log('lamps, dread, knocks, escapes and '+DAWN_GIFTS.length+' dawn strengths passed')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString().replace(/\bclock\b/g,'performance.now()')+')();\n})();'),shell);
