/* Projection, occlusion and near-plane crossing of a turning door. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const worlds=Number(process.argv[2]??8);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(425);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'first'};
  newGame('d40',420);
  var k=I(51,50),leaf;
  st.fill(0);bid.fill(-1);shp.fill(0);bhp.fill(0);lck.fill(0);oid.fill(-1);fl.fill(GRASS);
  BL=[];OB=[];GI=[];EN=[];FX=[];NZ=[];
  var w=201,h=101,r={w,h,main:{data:new Uint32Array(w*h)},wallQ:new Float32Array(w),top:new Int32Array(w),bottom:new Int32Array(w),frames:[],fDepth:new Float32Array(w*h),leaves:[k]};
  var tex=new Uint32Array(160*400).fill(0xff6a4829);
  fpAir={day:1,night:0,lamp:0,flicker:1,mist:.04,cloud:0,r:201,g:195,b:182,cave:false,still:false,sunX:1,sunY:0,direct:.5};
  fpAtlas={door:tex,arch:tex,house0:tex,house5:tex};fpEye=1.12;fpDepth=new Float32Array(w);CW=w;
  doorSwing=k=>leaf;
  let N=0;
  for(let side of [false,true])for(let sign of [-1,1]){
    let co=side?sign:0,si=side?0:sign;
    let step=side?MW:1;
    st.fill(0);
    for(let i=-4;i<=4;i++)st[k+step*i]=WALL;
    for(let i=-4;i<=4;i++)st[k+step*i+(side?1:MW)*sign*4]=WALL;
    fpX=P.x=51.5-co*1.25;fpY=P.y=50.5-si*1.25;
    let at=Math.floor(w*h/2),opened=false,first=0;
    for(let i=-1;i<=100;i++){
      let fraction=i/100;
      leaf=i<0?null:{side,sign,fraction};
      st[k]=fraction>=.65?DOORO:DOOR;
      r.main.data.fill(0);r.fDepth.fill(0);
      fpCast(r,co,si,100,50);
      if(!leaf){assert(Math.abs(1/r.wallQ[100]-1.25)<.001);continue}
      fpDoorLeaves(r,co,si,100,50);
      let d=1/r.fDepth[at];
      if(!Number.isFinite(d))opened=true;
      else {assert(!opened);assert(d+0.0001>=first);first=d}
      if(i<60)assert(!opened);
      if(i>75)assert(opened);
      assert(1/r.wallQ[100]>3);
      let foreground=0xffabcdef;
      r.main.data.fill(foreground);r.fDepth.fill(2);
      fpDoorLeaves(r,co,si,100,50);
      assert(r.main.data.every(u=>u===foreground));
      N++;
    }
  }
  console.log(N,'hinge states checked');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
