// node survival/night-art-smoke.cjs
// Check the packed meshes without a graphics driver. Exercise the weather
// and brightness code in the same closure used by the playable campaign.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const dir=path.join(__dirname,'art/night');
const shadows=['shade','runner','whisper','brute'];
const actors=['guard','medic','scout','shepherd','carpenter',...shadows];
const ids=[...actors,'table','bed','oven','well','jar','shelf','wardrobe','olive'];
let triangles=0;
for(const name of ids){
  const b=fs.readFileSync(path.join(dir,name+'.svm'));
  assert.equal(b.toString('ascii',0,4),'SVM1');
  const [count,indices,albedo,normal,actor,unlit,stride]=Array.from({length:7},(_,i)=>b.readUInt32LE(4+i*4));
  assert.equal(actor,+actors.includes(name));assert.equal(unlit,+shadows.includes(name));
  assert(count>0&&count<=65535);assert.equal(stride,24);assert(indices&&indices%3===0);
  const start=32+count*stride,images=start+indices*2;
  assert.equal(images+albedo+normal,b.length);
  for(let k=32;k<start;k+=stride){
    let total=0;
    for(let i=0;i<4;i++){assert(b[k+14+i]<15);total+=b[k+18+i]}
    assert.equal(total,255);
  }
  for(let i=start;i<images;i+=2)assert(b.readUInt16LE(i)<count);
  if(unlit)assert.equal(albedo+normal,0);
  else for(const [offset,size] of [[images,albedo],[images+albedo,normal]]){
    assert.equal(b.toString('ascii',offset,offset+4),'RIFF');
    assert.equal(b.toString('ascii',offset+8,offset+12),'WEBP');
    assert.equal(b.readUInt32LE(offset+4)+8,size)
  }
  triangles+=indices/3;
}
console.log(ids.length,'models,',triangles,'triangles. Indices, bindings, texture sizes and unlit silhouettes passed.');
function test(){
  OPT.snd=0;OPT.tipDone=1;toast=say=hideScr=hud=()=>{};
  Math.random=mulberry(81);
  setup={job:'scout',trait:'plain',risk:'normal',death:'legacy',view:'first',playMode:'survival'};
  beginJourney('d40',5555);
  assert(inCave());assert.equal(lightR(),8);
  const take=[],sound=foleyPlay;
  foleyPlay=(id,x,y,g,p,k)=>{assert.equal(id,'drip');assert.equal(k,'seep');take.push([x,y,g,p])};
  const advance=t=>{for(let i=0;i<t*40;i++)caveSeep.step(.025)};
  G.wx=null;G.wplan=null;
  advance(5);assert.equal(take.length,0);
  G.wplan={h:11,k:'rain'};G.T=35*60;
  onHour(11,2);assert.equal(G.wx.k,'rain');
  G.T+=50;assert.equal(surfaceAir().rain,1);assert.equal(weatherAir().rain,0);assert.equal(wxK(),'');
  const oldNoise=NZ.length,oldRand=Math.random;
  Math.random=()=>assert.fail('Seepage consumed gameplay RNG');
  advance(15);
  assert(take.length>=3);
  for(const [x,y] of take)assert(!st[I(x|0,y|0)]&&hyp(x-P.x,y-P.y)<5.1);
  const hits=take.length;
  P.lampOn=false;assert(caveDark());
  advance(8);assert(take.length>hits);
  document.hidden=true;const n=take.length;advance(8);assert.equal(take.length,n);
  document.hidden=false;G.T=G.wx.e;advance(5);const dry=take.length;
  advance(9);assert.equal(take.length,dry);assert.equal(NZ.length,oldNoise);
  Math.random=oldRand;foleyPlay=sound;
  P.lampOn=true;
  // A row of equal grey samples, at increasing true distances from the hand.
  fpX=P.x;fpY=P.y;fpEye=.94;fpAir={gloom:1,reach:lightR()*.43,lamp:lightR(),cave:true,inside:true,hearth:null};
  const r={w:4,h:1,main:{data:new Uint32Array(4)},wallQ:[1,.5,1/3,.25],fDepth:[0,0,0,0]};
  function row(){
    r.main.data.fill(0xffcccccc);fpNightFalloff(r,1,0,5000,.5);
    return Array.from(r.main.data,p=>p&255)
  }
  let values=row();assert(values[0]>values[1]&&values[1]>values[2]&&values[2]>values[3]);
  assert.equal(values[3],0);assert(values[0]<98);
  fpX=P.x-2;r.wallQ=[1/3,1/4,1/5,1/6];assert.deepEqual(row(),values);
  fpAir.cave=false;assert(row()[3]<8);
  console.log('Surface weather, positional seepage in darkness, pause, dry-out and camera-independent torch attenuation passed.');
}
const src=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const store=new Map(),shell={window:{},console,document:{getElementById(){return null}},performance,assert,
  setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
assert(src.includes('\nwindow.__sv='));
vm.runInNewContext(src.replace('\nwindow.__sv=','\n('+test.toString()+')();\nwindow.__sv='),shell);
