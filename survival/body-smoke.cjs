'use strict';
// Bruises, sprains, burns and frostbite; a body that breaks for long;
// illness that comes by chance and leaves only with rest. And no bag at first.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2)),saves=new Map();
const shell={window:{},document:{getElementById(){return null}},console,performance:{now:()=>1000},setTimeout(){},clearTimeout(){},assert,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  const toasts=[],cards=[];let panel='';Math.random=mulberry(5);
  showIntro=say=openMap=()=>{};toast=t=>toasts.push(t);OPT.snd=0;OPT.tipDone=1;OPT.navLearned=1;sfx=()=>{};foleyPlay=()=>{};
  chapterCard=(a,b)=>cards.push(b);layer=(kind,h)=>{PANEL=kind;panel=h};closePanel=()=>{PANEL=null};
  const fresh=(seed,risk='normal',job='medic')=>{setup={job,risk,trait:'plain',death:'legacy',view:'quarter'};newGame('d40',seed);STATE='play';EN.length=0;PANEL=null;P.act=null;toasts.length=cards.length=0;
    G.ev.climate={wet:0,warm:82,life:0}};
  // Hours of game time with the needs held where the test wants them.
  const live=(hours,o={})=>{for(let i=0;i<hours*30&&!G.over;i++){
    P.hun=o.hun??80;P.thi=o.thi??80;P.ene=60;P.awake=300;climateState().warm=o.warm??82;P.sleep=!!o.sleep;P.sleepO=o.sleep?{x:1,y:1}:null;P.mv=o.sleep?0:2;
    G.T+=2;medTick(2/4.5,2)||bodyTick(2);const top=bodyTop();if(!P.bleed&&P.hp<top)P.hp=Math.min(top,P.hp+2*bodyMend()*(P.sleep?.2:.045))}P.sleep=false};

  // A sound body: nothing changes, nothing is shown.
  fresh(3);live(48);assert.equal(bodyTop(),100);assert.equal(sickness(),0);assert.equal(bodyInfo(true),'');assert.equal(bodyMend(),1);
  // Heavy blows while already failing break it; a healthy one shrugs them off.
  P.hp=80;bodyBlow(30);assert.equal(bodyState().harm,0);
  P.hp=12;bodyBlow(30);assert(bodyState().harm>=14);assert.equal(harmName(),'골병');P.hp=9;bodyBlow(28);assert.equal(harmName(),'중상');assert(cards.includes('중상'));
  const top=bodyTop();assert(top<75);
  // Medicine cannot lift it over what is left, walking about does not mend it.
  P.hp=60;give('balm',3);for(let i=0;i<3;i++)healIt(P.inv.find(i=>i.id==='balm'));assert.equal(P.hp,top);
  P.hp=30;live(16);assert(Math.abs(P.hp-30)<.01,'no healing on foot '+P.hp);assert.equal(bodyTop(),top);
  // Long sleep does, a little each night; not when hungry, cold or bleeding.
  let h=bodyState().harm;live(8,{sleep:1});const night=h-bodyState().harm;assert(night>4&&night<11,'a night gives '+night);
  h=bodyState().harm;live(8,{sleep:1,hun:20});live(8,{sleep:1,warm:30});assert.equal(bodyState().harm,h);
  let nights=1;while(bodyState().harm>0&&nights<20){live(8,{sleep:1});nights++}assert(nights>=4&&nights<=8,'nights '+nights);
  live(24);assert.equal(Math.round(P.hp),100);

  // Chance: untended blood, a long chill, bad food. Never certain, never absent.
  const share=(n,fn)=>{let k=0;for(let i=0;i<n;i++){G.ev.body=null;medState().fill(null);P.bleed=0;P.hp=100;if(fn())k++}return k/n};
  fresh(4);const wound=wrap=>()=>{const w=medState();w[2]=medWound('깊은 상처');w[2].blood=165;if(wrap)medWrap(w[2],265);medSync(w);live(2.75);return !!bodyState().ill.fever};
  const open=share(120,wound(false)),bound=share(60,wound(true));assert(open>.25&&open<.7,'open '+open);assert.equal(bound,0);
  const cold=share(80,()=>{live(6,{warm:18});return !!bodyState().ill.cold}),brief=share(40,()=>{live(.5,{warm:30});return !!bodyState().ill.cold});
  assert(cold>.35&&cold<.95,'cold '+cold);assert.equal(brief,0);
  const food=share(200,()=>{give('fig',1,{sp:G.T-10});const it=P.inv.find(i=>i.id==='fig');assert(spoiled(it));eatIt(it,true);provisionState().ill=0;return !!bodyState().ill.gut});
  assert(food>.3&&food<.55,'food '+food);
  const it=give('fig',1,{sp:G.T-10});eatIt(it);assert.equal(PANEL,'provisionWarning');assert(P.inv.includes(it),'asks first');PANEL=null;

  // Illness: worse on foot, better in bed, slower healing, less strength.
  const ill=(id,s)=>{G.ev.body=null;medState().fill(null);P.bleed=0;P.hp=100;sickCatch(id,s)};
  ill('cold',50);live(12);const worse=bodyState().ill.cold.s;assert(worse>60);
  ill('cold',50);live(12,{sleep:1});assert(bodyState().ill.cold.s<30);
  ill('fever',75);assert.equal(sickName('fever'),'패혈증');assert(bodyMend()<.5);assert(medMove()<.87);assert(medSwing()>1.1);
  P.hp=60;live(6);assert(P.hp<56,'worn down '+P.hp);assert(bodyState().ill.fever.s>75);
  while(!G.over&&G.T<1e6)live(6);assert(G.over,'left alone it kills');
  // A bad illness can still be beaten in some days of bed, food and medicine.
  fresh(6);ill('gut',80);P.hp=50;let days=0;while(bodyState().ill.gut&&days<12){live(3);give('coalpowder');const med=P.inv.find(i=>i.id==='coalpowder');if(bodyHelps('coalpowder'))healIt(med);live(9,{sleep:1});live(3);live(9,{sleep:1});days++}
  assert(!G.over&&days>=2&&days<=6,'days '+days);assert(toasts.some(t=>/설사병이 다 나았어요/.test(t)));
  // One dose works, a second right after it hardly.
  ill('cold',60);bodyDose('gingertea');const one=60-bodyState().ill.cold.s;bodyDose('gingertea');assert(one===12&&60-one-bodyState().ill.cold.s<3);
  // The ill may lie down by day, a well body may not.
  fresh(7);G.T=DAYMIN+12*60;P.ene=95;P.awake=300;P.fear=0;trySleep(null);assert(!P.sleep);sickCatch('cold',40);trySleep(null);assert(P.sleep);P.awake=0;P.ene=100;P.sleepStart=G.T;sleepCheck();assert(P.sleep);P.sleep=false;P.awake=60;trySleep(null);assert(!P.sleep);
  // Coughs are heard.
  NZ.length=0;for(let i=0;i<2400;i++)bodyCough(.05);assert(NZ.length>=2&&NZ.length<8,'coughs '+NZ.length);

  // New wounds: closed ones neither bleed nor fester, open ones do.
  fresh(8);const w=medState();w[4]=medWound('삠');w[2]=medWound('타박상');w[3]=medWound('화상');medSync(w);assert.equal(P.bleed,0);
  const slow=medMove();assert(slow<.9);live(5);assert.equal(w[4].dirt,0);assert(w[3].dirt>50);assert.equal(medStatus(w[4]),'삠');
  give('cloth',3);give('bandage',2);assert(medOptions(w[4]).some(o=>o.k==='bandage'&&o.ok));assert(!medOptions(w[4]).some(o=>/지혈/.test(o.hint)));
  medCare(4,'bandage');P.act.fn();P.act=null;assert(w[4].wrap>0&&medMove()>slow);assert.equal(medStatus(w[4]),'회복 중');
  bodyFrost(w);assert(w.some(b=>b&&b.kind==='동상'));for(let i=0;i<40;i++)bodyBurn(.1);
  sickCatch('fever',50);bodyWound(30);medOpen();assert.match(panel,/심한 상처열/);assert.match(panel,/까지만 차요/);assert.match(panel,/타박상/);
  give('willow');medOpen();assert.match(panel,/버들껍질 쓰기/);const s0=bodyState().ill.fever.s;bodyCure('willow');P.act.fn();P.act=null;assert(bodyState().ill.fever.s<s0-12);
  assert(moodles().some(m=>m[1]==='심한 상처열')&&moodles().some(m=>m[1]==='중상'));
  let sprains=0;for(let i=0;i<200;i++){w.fill(null);P.hp=80;heartFall(true);if(w.some(b=>b&&b.kind==='삠'))sprains++}assert(sprains>20&&sprains<90,'sprains '+sprains);
  // Kept in a save, gone with a new life, gentler on the easy setting.
  const kept=JSON.stringify(G.ev.body);saveGame();loadGame(hasSave());assert.equal(JSON.stringify(G.ev.body),kept);
  fresh(9,'story');P.hp=12;bodyBlow(30);const easy=bodyState().harm;fresh(9,'hard');P.hp=12;bodyBlow(30);assert(bodyState().harm>easy*2);

  // The road begins with empty hands. A bag is near, or tied from cloth.
  for(const job of Object.keys(origins))for(const risk of ['story','normal','hard'])for(const seed of [11,420]){
    fresh(seed,risk,job);assert.equal(P.eq.back,null);assert(!P.inv.some(isCarryBag));const bare=capW();assert(bare>=4&&bare<=7);assert(invW()<=bare,job+' '+invW());
    const has=id=>OB.filter(o=>o.b!==G.home&&o.inv&&o.inv.some(i=>i.id===id));assert(has('wrap').length&&has('pack').length);
    assert(has('wrap').some(o=>journeyRoute(countryCell(P),I(o.x,o.y),true)),'the cloth can be reached');
    P.inv=[];give('cloth',2);const rc=RC.find(r=>r.id==='wrap');assert(rc&&canCraft(rc));
    give('wrap');bagTick();assert.equal(P.eq.back.id,'wrap');assert(capW()>bare*1.5);
    give('pack');equipIt(P.inv.find(i=>i.id==='pack'));assert(capW()>=18);saveGame();loadGame(hasSave());assert.equal(P.eq.back.id,'pack')
  }
  console.log('Body OK: bruises to frostbite, lasting harm, three illnesses by chance, rest and medicine, coughs, no bag at first')
}
vm.createContext(shell);vm.runInContext(source.replace(/\nwindow\.__sv=/,'\n('+tests+')();\nwindow.__sv='),shell);
