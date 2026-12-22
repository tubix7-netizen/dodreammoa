/* In quarter view a door, a gate and a boarded door keep their full height
   wherever the player stands: only their glassiness may change. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(425);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};
  newGame('d40',420);
  const alphas=[],stack=[];let top=0,alpha=1;
  cx=new Proxy({},{get:(t,k)=>k==='globalAlpha'?alpha:k==='save'?()=>stack.push(alpha):k==='restore'?()=>{alpha=stack.pop()}:()=>{},
    set:(t,k,v)=>{if(k==='globalAlpha')alpha=v;return true}});
  // Record how high each piece of timber is drawn.
  const boxHeight=[];
  // A door at rest is kept as a picture. Paint it afresh each time here, and
  // hold every piece of it against the edges of that picture.
  let frame=null,plates=0;
  const inside=(x,y)=>{if(frame)assert(x>=frame[0]&&x<=frame[1]&&y>=frame[2]&&y<=frame[3],'the picture of the door is wide and tall enough')};
  plate=(id,x,y,l,t,r,b,paint)=>{plates++;frame=[x-l,x+r,y-t,y+b];paint();frame=null};
  quad=(...p)=>{for(let i=0;i<8;i+=2){top=Math.min(top,p[i+1]);inside(p[i],p[i+1])}alphas.push(alpha)};
  box=(x0,y0,x1,y1,z0,z1)=>{boxHeight.push(z1);alphas.push(alpha);for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]])for(const z of [z0,z1])inside(sx(x,y),sy(x,y)-z)};
  circ=paintedSeal=()=>{};
  const walls=[];wallStanding=(...a)=>walls.push(a[7]);
  frameTime=1/60;
  const x=50,y=50,k=I(x,y);bid.fill(-1);bhp.fill(0);lck.fill(0);
  const base=()=>sy(x+.5,y+.5);
  let glass=new Set(),heights=new Set();
  for(const [state,open] of [[DOOR,0],[DOORO,1],[DOOR,.3],[DOOR,.6],[DOORO,.8]])for(let step=-40;step<=40;step++){
    st[k]=state;
    doorSwing=()=>open%1?{side:false,sign:1,fraction:open}:null;
    P.x=x+.5;P.y=y+.5+step/10;FRM+=100;
    const cut=isCut(k,x,y,-1);
    top=Infinity;boxHeight.length=alphas.length=0;top=1e9;alpha=1;
    drawStruct(k,x,y,-1);
    heights.add(Math.round(Math.max(...boxHeight)/Z));
    assert(base()-top>30*Z,'the leaf stands tall at step '+step+(cut?' (cut)':''));
    assert(Math.min(...alphas)>=.35,'and can still be seen');
    glass.add(cut);assert.equal(alpha,1);
  }
  assert(plates>100);
  assert.deepEqual([...heights],[40]);assert.equal(glass.size,2,'both sides of the wall were tried');
  // Gates never fall either; plain walls ease through both heights.
  st[k]=GATE;P.y=y-1.5;P.x=x+.5;FRM+=100;walls.length=0;drawStruct(k,x,y,-1);assert.deepEqual(walls,[false]);
  st[k]=WALL;P.y=y+4;FRM+=100;drawStruct(k,x,y,-1);assert(!isCut(k,x,y,-1));
  P.y=y-1.5;assert(isCut(k,x,y,-1));const seen=[];
  for(let i=0;i<30;i++){FRM++;walls.length=0;drawStruct(k,x,y,-1);seen.push(walls.length)}
  assert(seen[0]===2&&seen.at(-1)===1&&walls[0]===true,'a wall fades down over several frames');
  console.log('doors stand at every step');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
