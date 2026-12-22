/* What keeps the picture smooth: the resolution finds the level a device can
   carry and remembers it, cut sprites stay within their memory, and the ground
   ahead is painted a little at a time without throwing away what is on screen. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const saves=new Map();
const context=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:k==='getTransform'?()=>({a:1,b:0,c:0,d:1}):
  k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(t,k,v)=>{t[k]=v;return true}});
const made=[];
const canvas=()=>{const c={width:300,height:150,ctx:null,getContext(){return c.ctx||(c.ctx=context())}};made.push(c);return c};
const shell={window:{devicePixelRatio:3},document:{getElementById(){return null},createElement:canvas},assert,console,performance,setTimeout(){},clearTimeout(){},made,saves,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;foleyMaster=()=>{};Math.random=mulberry(425);

  // ---- resolution
  let sizes=[];resize=()=>{DPR=Math.min(DPRC,2);sizes.push(DPR)};
  const run=(seconds,cost)=>{for(let t=0;t<seconds;){const raw=cost();sharpTick(raw);t+=raw}};
  DPRC=2;resize();sizes=[];
  run(20,()=>.0167);assert.equal(sizes.length,0,'a smooth game is left as sharp as it is');
  // Painting is the cost: 33 ms at full size, less with fewer pixels.
  run(20,()=>.004+.030*(DPR/2)**2);
  assert(sizes.length>=1&&sizes.length<=3,'a slow device settles in a few steps, not many');
  assert(.004+.030*(DPR/2)**2<.0246,'where it runs smoothly');assert(DPR>=.79);
  const kept=DPR;assert.equal(OPT.res,Math.round(kept*100)/100);
  assert.equal(JSON.parse(saves.get(OKEY)).res,OPT.res,'and that is where the next visit starts');
  // One careful step up after a long smooth stretch, no yo-yo.
  sizes=[];run(140,()=>.0167);assert(sizes.length<=1);
  // Frames held at 30 a second (a power saver) are not the picture's fault.
  Object.assign(sharp,{test:0,hold:0,wait:45,fast:0,climbed:true});DPRC=2;resize();sizes=[];FEMA=.016;FSLOW=0;
  run(300,()=>.0333);assert.equal(DPR,2,'the picture goes back to full sharpness');
  assert(sizes.length<=6,'and tries ever more rarely: '+sizes.length);

  // ---- cut sprites
  const page=canvasLike(),big={naturalWidth:1920,width:1920,height:1680};
  function canvasLike(){let last=null;return {getTransform:()=>({a:2,b:0}),drawImage(...a){last=a},get last(){return last}}}
  drawCell(page,big,0,0,240,240,5,6,50,50);const one=page.last[0];
  assert(one!==big&&one.width<=125&&one.width>=100,'cut near the size it is shown at');
  assert.deepEqual(page.last.slice(1),[5,6,50,50]);
  drawCell(page,big,0,0,240,240,9,6,50,50);assert.equal(page.last[0],one,'and only once');
  drawCell(page,big,0,0,240,240,9,6,200,200);assert.equal(page.last[0],big,'an enlarged picture keeps its source');
  for(let i=0;i<900;i++)drawCell(page,big,i,0,240,240,0,0,100,100);
  let bytes=0;cellStore.forEach(c=>bytes+=c.width*c.height*4);
  assert.equal(bytes,cellBytes);assert(bytes<=18e6+240*240*4);

  // ---- ground
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame('d40',420);EN.length=0;
  CW=844;CH=390;DPR=1.5;cx=document.createElement('canvas').getContext('2d');setZoom();
  TM=1;frameTime=1/60;
  let painted=0;const old=streetPatina;streetPatina=function(){painted++;return old.apply(this,arguments)};
  const look=()=>{OX=CW/2-(P.x-P.y)*HW;OY=CH/2-(P.x+P.y)*HH;const a=s2w(0,0),b=s2w(CW,0),c=s2w(0,CH),d=s2w(CW,CH);
    painted=0;drawFloor(Math.max(0,Math.floor(a[0])-1),Math.max(0,Math.floor(b[1])-1),Math.min(MW-1,Math.ceil(d[0])+1),Math.min(MH-1,Math.ceil(c[1])+1));return painted};
  const first=look();for(let i=0;i<30;i++)look();
  assert(first>200);assert.equal(look(),0,'standing still paints no ground');
  let worst=0,total=0;
  for(let i=0;i<900;i++){P.x+=.04;P.y+=.012;VST++;const n=look();worst=Math.max(worst,n);total+=n}
  assert(total>first,'new ground came in');assert(worst<first/4,'a little at a time: '+worst+' of '+first);
  // Pacing up and down does not paint the same ground again and again.
  total=0;for(let i=0;i<1200;i++){P.x+=(i/120|0)%2?.04:-.04;const n=look();if(i>480)total+=n}
  assert.equal(total,0,'pacing repaints nothing');
  console.log('smooth: resolution settles, sprites are cut once, ground comes in small pieces');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
