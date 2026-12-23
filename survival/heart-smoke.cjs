'use strict';
// Fear in the feet and hands, the mark it leaves, faith from three sources
// only, and pursuers that hit hard and think.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2)),saves=new Map();
let now=1000;
const shell={window:{},document:{getElementById(){return null}},console,performance:{now:()=>now},setTimeout(){},clearTimeout(){},assert,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},pass:ms=>{now+=ms}};
function tests(){
  const cards=[],toasts=[];Math.random=mulberry(77);
  showIntro=say=openMap=()=>{};toast=t=>toasts.push(t);OPT.snd=0;OPT.tipDone=1;OPT.navLearned=1;sfx=()=>{};foleyPlay=()=>{};
  chapterCard=(a,b)=>cards.push(a+' '+b);layer=(kind)=>{PANEL=kind};closePanel=()=>{PANEL=null};
  const fresh=(seed,risk='normal')=>{setup={job:'scout',risk,trait:'plain',death:'legacy',view:'quarter'};newGame('d40',seed);STATE='play';EN.length=0;PANEL=null;cards.length=toasts.length=0;P.act=null};

  // Panic fills the gauge, a warning comes first, then the mark stays.
  fresh(5);{
    P.fear=100;let t=0,warned=0;
    while(!heart().lv&&t<240){P.fear=100;heartTick(.1);t+=.1;if(!warned&&toasts.some(x=>/새겨지기 전에/.test(x)))warned=t}
    assert.ok(warned>12&&t-warned>12,'there is time to act: '+warned+' of '+t);assert.equal(heart().lv,1);assert.equal(heart().need,3);
    assert.ok(cards.some(c=>/트라우마 1단계/.test(c)));
    P.fear=0;for(let i=0;i<200;i++)heartTick(.1);assert.equal(P.fear,HEART_FLOOR[1]);
    // Rest, prayer and kindness do not take it away.
    addXP('faith',5000);assert.equal(P.xp.faith,0);assert.equal(heart().lv,1);
    // Faith does, once it reaches what the mark needs.
    faithGain(139);assert.equal(heart().lv,1);faithGain(1);assert.equal(skill('faith'),3);assert.equal(heart().lv,0);
    assert.ok(cards.some(c=>/나았어요/.test(c)));P.fear=0;heartTick(.1);assert.equal(P.fear,0)
  }
  // Calm in time and nothing is left behind.
  fresh(6);{
    for(let i=0;i<300;i++){P.fear=95;heartTick(.1)}const g=heart().g;assert.ok(g>20&&g<100);
    P.fear=20;for(let i=0;i<200;i++)heartTick(.1);assert.ok(heart().g<g-7);
    heart().g=99;P.xp.faith=450;P.fear=100;for(let i=0;i<40;i++)heartTick(.1);assert.equal(heart().lv,0,'full faith holds')
  }
  // Feet: none fall when calm, many when terrified.
  const falls=(fear,sprint)=>{fresh(7);let n=0;for(let i=0;i<6000;i++){P.fear=fear;P.stumbleT=P.stumbleSafe=0;if(heartTrip(1/60,sprint,true))n++}return n};
  assert.equal(falls(40,true),0);const some=falls(75,true),many=falls(100,true);assert.ok(some>=2&&many>some*2,'trips '+some+' '+many);assert.ok(falls(100,false)<many);
  fresh(8);{
    P.fear=90;P.sta=80;const hp=P.hp;heartFall(true);assert.ok(P.tumbleT>1&&P.stumbleT>1&&P.sta<80&&P.hp>=hp-2);
    give('staff',1);P.eq.main=P.inv.find(i=>i.id==='staff');P.atkT=0;attack();assert.ok(!P.strike,'nobody strikes from the ground');
    P.tumbleT=.8;assert.ok(heartDown()>.95);P.tumbleT=0;assert.equal(heartDown(),0)
  }
  // Hands: slower and clumsier, prayer is not.
  fresh(9);{
    P.fear=0;startAct('문 여는 중',2,()=>{});assert.equal(P.act.d,2);P.act=null;
    P.fear=100;startAct('문 여는 중',2,()=>{});assert.ok(P.act.d>2.9);P.act=null;startAct('기도하는 중',2,()=>{});assert.equal(P.act.d,2);P.act=null
  }
  // Arms: a spent body swings slowly.
  fresh(10);{
    const at=(ene,sta)=>{P.ene=ene;P.sta=sta;P.fear=0;return strikeDrag()};
    assert.equal(at(80,100),1);assert.ok(at(20,100)>1.6);assert.ok(at(0,100)>=2.2);assert.ok(at(80,0)>1.4)
  }
  // Blows are far heavier than before, gentler on the easy setting.
  const hits=(t,risk)=>{fresh(11,risk);P.hp=100;P.guardT=0;const e=spawnE(t,P.x+.8,P.y,'chase');hurtP(e);return 100-P.hp};
  assert.ok(hits('shade','normal')>=13);assert.ok(hits('legion','normal')>=22);assert.ok(hits('brute','normal')>=32);assert.ok(hits('legion','story')<hits('legion','normal')*.75);
  // A badly hurt pursuer fetches another one.
  fresh(12);{
    const c=taleCells(BL[G.home])[0];let ok=0;
    for(let tries=0;tries<30&&!ok;tries++){
      const x=20+Math.random()*(MW-40)|0,y=20+Math.random()*(MH-40)|0;
      const open=(a,b)=>{for(let u=-2;u<=2;u++)for(let v=-1;v<=1;v++)if(!freeTile(a+u,b+v)||bid[I(a+u,b+v)]>=0)return false;return true};
      if(![0,2,4,6,8,10,12].every(d=>open(x+d,y)))continue;ok=1;
      EN.length=0;P.x=x+.5;P.y=y+.5;const e=spawnE('shade',x+3.5,y+.5,'chase'),f=spawnE('shade',x+12.5,y+.5,'wander');
      e.hp=ET.shade.hp*.2;e.seen=1;assert.ok(foeRally(e,.1,3,1.2));assert.ok(e.rally);
      for(let i=0;i<120&&e.rally;i++)foeRally(e,.1,hyp(e.x-P.x,e.y-P.y),1.2);
      assert.ok(!e.rally);assert.equal(f.s,'go','the other one comes along');assert.ok(hyp(f.tx-P.x,f.ty-P.y)<4);assert.ok(!foeRally(e,.1,3,1.2),'only once')
    }
    assert.ok(ok)
  }
  // Traces lie all over the land, on open ground that can be walked to.
  for(const seed of [3,420,9001]){
    fresh(seed);const M=G.ev.marks,ids=Object.keys(M.at),home=taleCells(BL[G.home])[0];
    assert.ok(ids.length>=(LAND===2?22:8),seed+' '+ids.length);
    const d=ids.map(i=>hyp(M.at[i][0]-home.x,M.at[i][1]-home.y)).sort((a,b)=>a-b);
    assert.ok(d[0]<30,'the first is near '+d[0]);assert.ok(LAND!==2||d[d.length-1]>110);
    for(const id of ids){const k=I(M.at[id][0]|0,M.at[id][1]|0);assert.ok(!st[k]&&bid[k]<0&&fl[k]!==WATER&&oid[k]<0);if(LAND===2)assert.ok(journeyRoute(I(home.x,home.y),k,true),id+' reached')}
    const s=JSON.stringify(M);saveGame();loadGame(hasSave());assert.equal(JSON.stringify(G.ev.marks),s)
  }
  fresh(420);{
    const M=G.ev.marks,id=M.next,p=M.at[id];P.x=p[0];P.y=p[1];computeVis();
    const C=[];taleContext(C);const a=C.flatMap(c=>c.a).find(a=>/흔적/.test(a.lb));assert.ok(a);P.fear=70;a.fn();const act=P.act;P.act=null;act.fn();
    assert.ok(M.got[id]);assert.ok(P.xp.faith>=18);assert.ok(P.fear<=45);assert.notEqual(M.next,id);assert.equal(markPins().length,1);assert.match(markBook(),/다음 흔적/);
    Object.keys(M.at).forEach(i=>{if(!M.got[i])markKeep(i)});assert.equal(markPins().length,0);assert.ok(LAND!==2||skill('faith')>=5,'all traces carry faith to the end');assert.ok(markCalm()<.7||LAND!==2)
  }
  // Every trace has its own words; faith comes from New Testament words alone.
  assert.equal(MARKS.length,24);assert.equal(MARKS.filter(m=>m[1]==='j').length,12);assert.equal(new Set(MARKS.map(m=>m[5])).size,24);
  for(const m of MARKS){assert.ok(m[5].length<=90,m[0]+m[5].length);assert.ok(fpFurniture&&m[6].length<=48,m[0]+m[6].length)}
  fresh(13);VS.forEach((v,i)=>{const x=P.xp.faith;readVerse(i);assert.equal(P.xp.faith-x,wordNew(i)?15:0,v[0])});
  assert.equal(VS.filter((v,i)=>wordNew(i)).length,15);let n=0;for(let i=0;i<3000;i++)if(wordNew(wordRoll(Math.random())))n++;assert.ok(n>1850&&n<2150,'share '+n);
  console.log('Heart OK: panic, trauma, falls, shaking hands, tired arms, heavy blows, rallying foes, 24 traces, faith from three sources')
}
vm.createContext(shell);vm.runInContext(source.replace(/\nwindow\.__sv=/,'\n('+tests+')();\nwindow.__sv='),shell);
