/* Pursuers take the stairs too, and one press begins a prayer. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById:()=>null},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=say=openMap=sfx=sfxAt=foleyPlay=()=>{};OPT.snd=0;OPT.tipDone=1;const told=[];toast=m=>told.push(m);
  Math.random=mulberry(19);
  const start=(risk='normal')=>{
    setup={job:'scout',risk,trait:'plain',death:'legacy',view:'quarter'};newGame('d40',420);STATE='play';closePanel();
    EN.length=0;const m=caveMouth();P.x=m.x;P.y=m.y;P.hp=100;computeVis();told.length=0
  };
  // A free cell about d steps away with a clear line to the survivor.
  const cell=d=>{let best=null,gap=9;for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){const u=(P.x|0)+x+.5,v=(P.y|0)+y+.5;
    if(!inb(u|0,v|0)||solid(I(u|0,v|0))||fl[I(u|0,v|0)]===WATER||EN.some(e=>hyp(e.x-u,e.y-v)<.7))continue;const g=Math.abs(hyp(u-P.x,v-P.y)-d);if(g<gap){gap=g;best=[u,v]}}return best};
  const foe=(t,d,s='chase')=>{const p=cell(d),e=spawnE(t,p[0],p[1],s);e.tx=P.x;e.ty=P.y;return e};
  const use=()=>{caveUse();assert(P.act,'the stairs answer');const f=P.act.fn;P.act=null;f()};
  const pass=t=>{for(let i=0;i<t*20;i++)stairTick(.05)};
  const tail=()=>G.ev.cave.tail||[];

  // Down: soldiers and spirits on the survivor's heels, not the others.
  start();const s=foe('legion',3),d=foe('shade',6),far=foe('shade',14);far.x+=20;foe('legion',4,'wander');foe('rider',5);foe('informer',5);
  const down=foe('legion',2);down.fall=down.faint=9;s.hp=41;
  let count=EN.length;use();
  assert(inCave());assert.equal(tail().length,2);assert.equal(caveTop.EN.length,count-2);assert(told.some(m=>/뒤따라와요/.test(m)));
  assert(!EN.some(roman),'nobody is there at once');assert(tail()[0].left>1.5);
  let before=EN.length;pass(8);assert.equal(tail().length,0);assert.equal(EN.length,before+2);
  const under=EN.find(roman);assert.equal(under.t,'legion');assert.equal(under.hp,41);assert(under.hunt>0&&under.cd>=1.2);
  EN.slice(before).forEach(e=>assert(hyp(e.x-P.x,e.y-P.y)>1.2&&!solid(I(e.x|0,e.y|0)),'not on top of the survivor'));
  // A save under the ground keeps the soldier a soldier.
  saveGame();loadGame(hasSave());assert(inCave());assert.equal(EN.filter(roman).length,1);assert.equal(EN.find(roman).hp,41);

  // Up again with both still hunting: they come along.
  EN=EN.filter(roman);P.x=caveStairs().x;P.y=caveStairs().y;Object.assign(EN[0],{s:'chase',x:P.x,y:P.y-3,fall:0});
  use();assert(!inCave());assert.equal(tail().length,1);count=EN.length;
  // Saved on the steps, and turning round before they arrive.
  saveGame();loadGame(hasSave());assert(!inCave());assert.equal(tail().length,1);
  P.x=caveMouth().x;P.y=caveMouth().y;EN.length=0;use();assert(inCave());assert.equal(tail().length,1);assert(tail()[0].below&&tail()[0].left>=1.8);
  pass(6);assert.equal(EN.filter(roman).length,1);

  // Having lost the trail, a soldier climbs back to the surface.
  const lost=EN.find(roman),top=caveTop.EN.length;EN=[lost];Object.assign(lost,{s:'wander',x:40.5,y:51.5,hunt:0,fall:0,scare:0,stun:0});
  pass(9);assert.equal(lost.s,'go');assert.equal(lost.tx,caveStairs().x);
  Object.assign(lost,{s:'wander',x:caveStairs().x,y:caveStairs().y-1});pass(.1);assert(!EN.length);assert.equal(caveTop.EN.length,top+1);
  assert.equal(caveTop.EN[top].t,'legion');assert.equal(caveTop.EN[top].s,'wander');

  // How many keep up depends on the difficulty. Nobody chasing, nobody follows.
  const crowd=risk=>{start(risk);for(let i=0;i<9;i++)foe('shade',3+i*.6);use();return tail().length};
  assert.deepEqual(['story','normal','hard'].map(crowd),[2,4,6]);
  assert(caveTop.EN.some(e=>e.s==='go')&&caveTop.EN.every(e=>e.s!=='chase'&&!e.wind&&!e.grab),'the rest lose the survivor');
  start();foe('legion',4,'wander');use();assert(!tail().length&&told.some(m=>/지하 동굴/.test(m)));
  // A forced return (an ending, a new life) brings nobody.
  EN.forEach(e=>e.s='chase');caveLeave();assert(!tail().length);

  // The hatches behave the same.
  start();G.ev.cellars.above.forEach(p=>p.open=true);G.ev.cellars.below.forEach(p=>p.open=true);
  const hatch=G.ev.cellars.above[0];P.x=hatch.x;P.y=hatch.y;computeVis();foe('shade',2);
  passageUse(hatch);assert(P.act);const go=P.act.fn;P.act=null;go();assert(inCave());assert.equal(tail().length,1);
  assert(hyp(tail()[0].x-P.x,tail()[0].y-P.y)<1.6);pass(5);assert(!tail().length);
  console.log('Pursuers on the stairs, saves, turning round, giving up and hatches passed.');

  // One press prays, a shifted one opens the notes.
  start();
  P.fear=60;P.act=null;act('prayNow',{dataset:{}},{});assert(P.act&&P.act.d===2);const amen=P.act.fn;P.act=null;amen();assert(P.fear<60);
  assert(/data-a="prayNow"[^>]*바로 기도하기/.test(toolRow())&&/data-a="pray"[^>]*말씀 노트/.test(toolRow()));
  console.log('Prayer in one press passed.')
}
const script=source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();');
vm.runInNewContext(script,shell,{timeout:200000});
