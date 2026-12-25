/* The thing in the survivor's own footsteps, and the tools on the picture. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();let clock=1000;
const shell={window:{},document:{getElementById:()=>null},assert,console,performance:{now:()=>clock},pass:ms=>{clock+=ms},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=openMap=sfx=sfxAt=foleyPlay=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(7);let said='',told='';say=t=>said=t;toast=t=>told=t;
  const D=.05;
  const start=(risk='normal',d=3,h=23)=>{
    setup={job:'scout',risk,trait:'plain',death:'legacy',view:'quarter'};newGame('d40',420);STATE='play';closePanel();
    for(let y=90;y<=150;y++)for(let x=90;x<=150;x++){const k=I(x,y);st[k]=0;bid[k]=-1;oid[k]=-1;fl[k]=GRASS;bhp[k]=0}
    EN=[];FX=[];OB=OB.filter(o=>o.t!=='campfire');G.T=(d-1)*DAYMIN+h*60;P.x=100.5;P.y=120.5;P.fa=0;P.hp=100;P.fear=10;P.lampOn=false;computeVis();said=told=''
  };
  const step=(vx=0,vy=0)=>{if(vx||vy){P.x+=vx*D;P.y+=vy*D;P.fa=Math.atan2(vy,vx)}computeVis();updFX(D);stalkTick(D);pass(50)};
  const lure=()=>{let v=1.7;for(let i=0;i<4000&&!stalk.on;i++){if(P.x>144)v=-1.7;if(P.x<96)v=1.7;step(v,0)}return stalk.on};

  start();assert(lure(),'somebody comes at night');
  let gap=hyp(stalk.x-P.x,stalk.y-P.y);assert(gap>6&&gap<13.5);assert(!EN.length,'it is no foe on the map');
  // Looked at, it stands. With the back turned it comes nearer.
  const face=on=>{P.fa=Math.atan2(stalk.y-P.y,stalk.x-P.x)+(on?0:Math.PI)};
  face(false);for(let i=0;i<40;i++)step();let near=hyp(stalk.x-P.x,stalk.y-P.y);assert(near<gap-2);
  for(let i=0;i<200&&!stalkSees();i++){face(true);step()}assert(stalkSees(),'it can be seen in the dark');
  near=hyp(stalk.x-P.x,stalk.y-P.y);for(let i=0;i<100;i++){face(true);step()}assert.equal(hyp(stalk.x-P.x,stalk.y-P.y),near);assert(near>1.5);
  assert(/따라온다/.test(said)&&/기도하면/.test(told),'explained once');
  // One prayer sends it off, and prayer still does all it did.
  P.fear=70;P.prayT=-9999;prayAct();assert(P.act&&P.act.d===2);const amen=P.act.fn;P.act=null;amen();
  assert(!stalk.on);assert(P.fear<40);assert(/물러갔다/.test(said));
  // Once a night, and again on the next one.
  assert(!lure());G.T+=DAYMIN;assert(lure());
  // Never looked at: it reaches out, hurts and is gone, but does not kill.
  P.hp=6;P.fear=0;face(false);for(let i=0;i<400&&stalk.on;i++){face(false);step()}
  assert(!stalk.on);assert.equal(P.hp,1);assert(P.fear>=30);
  // Running leaves it behind; a held lamp scatters it.
  start();lure();gap=hyp(stalk.x-P.x,stalk.y-P.y);const way=P.x>120?-1:1;for(let i=0;i<120;i++)step(way*3.2,.01);
  if(stalk.on)assert(hyp(stalk.x-P.x,stalk.y-P.y)>0);
  start();lure();P.eq.off=give('lamp');P.eq.off.c=100;P.lampOn=true;face(false);
  for(let i=0;i<900&&stalk.on&&hyp(stalk.x-P.x,stalk.y-P.y)>3.5;i++){face(false);step()}assert(stalk.on);
  for(let i=0;i<90&&stalk.on;i++){face(true);step()}assert(!stalk.on);assert(/빛 앞에서/.test(said));assert.equal(P.hp,100);
  // By day, on the first night, beside a real chase or switched off: never.
  start('normal',3,13);assert(!lure());start('normal',1);assert(!lure());start('story',2);assert(!lure());
  start();OPT.dread=0;assert(!lure());OPT.dread=1;
  start();lure();EN=[{x:P.x+3,y:P.y,s:'chase',t:'shade',hp:9}];step();assert(!stalk.on&&P.hp===100);
  // Saved nights stay counted.
  start();lure();EN=[];saveGame();assert(!window.__svSaveErr,window.__svSaveErr);loadGame(hasSave());assert.equal(G.ev.stalk.n,1);stalkTick(D);assert(!stalk.on);
  console.log('What walks behind the survivor passed.');

  // Four tools on the picture; every other window has a tab in the pack.
  assert.deepEqual([...toolRow().matchAll(/data-a="(\w+)"/g)].map(m=>m[1]).join(),'map,pray,prayNow,menu');
  {const root=ROOT;ROOT=null;start();ROOT=root;
   const h=packStripTabs('char','<div class="win C inv-window"><b>몸</b></div>');
   assert(/^<div class="win tabbed C inv-window"><nav/.test(h)&&h.endsWith('<b>몸</b></div>'));assert.equal((h.match(/class="on"/g)||[]).length,1);
   for(const k of ['bag','craft','skills','chronicle','nightBook','finales'])assert(h.includes('data-k="'+k+'"'),k);
   assert.equal(packStripTabs('map','<div class="win C">'),'<div class="win C">');assert.equal(packStripTabs('bag','<div id="svBeltPicker">'),'<div id="svBeltPicker">')}
  // A fall is a whole movement: hands out, down, palms, knee, up again.
  for(const n of ['pilgrim-4','pilgrim-5','legion-fall'])actorImages[n]={complete:true,naturalWidth:1008};
  assert.equal(actorSockets.length,160);assert(actorSockets.every(r=>r.length===18));
  const root=ROOT;ROOT=null;start();ROOT=root;P.stumbleT=P.tumbleT=0;heartFall(true);const rows=[];
  for(;P.tumbleT>0;P.tumbleT-=D)rows.push(playerPose());
  assert.equal(rows[0],80);assert(rows.at(-1)>=92);assert(new Set(rows).size>=12);assert(rows.every((r,i)=>!i||r>=rows[i-1]));
  P.tumbleT=P.stumbleT=0;P.hurtT=.4;assert.equal(playerPose(),94);P.hurtT=0;assert.equal(playerPose(),0);
  P.act={lb:'기도 중',t:1,d:2};assert.equal(playerPose(),111);P.act.t=1.99;assert.equal(playerPose(),107);P.act=null;
  const row=playerBreath();assert(row>=112&&row<120);
  const foe={x:1,y:1,fall:3};TM=10;assert.equal(fallRow(foe),0);let was=0;
  for(;foe.fall>0;foe.fall-=D,TM+=D){const r=fallRow(foe);assert(r>=was&&r<18);was=r}assert.equal(was,17);
  G.over=1;P.dropAt=performance.now();assert.equal(playerPose(),100);pass(2000);assert.equal(playerPose(),106);assert.equal(heartDown(),1);G.over=0;P.dropAt=0;
  console.log('Whole-body motion passed.');

  console.log('Four tools and the pack\'s tabs passed.')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
