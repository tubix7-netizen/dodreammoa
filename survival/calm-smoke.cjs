/* Quick meals, the calm view and the street side of a door. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map(),classes=new Set();
const el={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},textContent:'',offsetWidth:0,querySelector:()=>null};
const shell={window:{},document:{getElementById:id=>id==='svArrive'?el:null},assert,console,performance,classes,el,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=sfx=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(425);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame('d40',420);
  ROOT=el;STATE='play';PANEL=null;
  const home=[P.x,P.y];
  // A clear field with nothing in reach.
  for(let y=48;y<=58;y++)for(let x=48;x<=58;x++){const k=I(x,y);st[k]=0;bid[k]=-1;oid[k]=-1;fl[k]=GRASS;bhp[k]=0}
  P.x=P.y=53.5;EN=[];GI=[];P.fear=0;P.hp=100;P.hun=P.thi=P.ene=80;
  const labels=()=>{findCtx();return nearActions.map(a=>a.lb)};
  assert(!labels().some(l=>/^(먹기|마시기)/.test(l)),'not while well fed');
  P.thi=40;P.hun=40;let l=labels();
  assert(l.some(x=>x.startsWith('마시기'))&&l.some(x=>x.startsWith('먹기')));
  assert(nearActions.filter(a=>/^(먹기|마시기)/.test(a.lb)).every(a=>typeof a.fn==='function'));
  const skin=P.inv.find(it=>IT[it.id].c==='d'),was=skin.c;
  skin.bad=1;assert(!labels().some(x=>x.startsWith('마시기')),'never offers dirty water');skin.bad=0;
  P.inv.filter(it=>IT[it.id].c==='f').forEach(it=>it.sp=G.T-9999);
  if(P.inv.filter(it=>IT[it.id].c==='f').every(it=>spoiled(it)))assert(!labels().some(x=>x.startsWith('먹기')),'never offers spoiled food');
  EN=[{x:55,y:54,s:'chase',t:'shade',hp:9}];assert(!labels().some(x=>/^(먹기|마시기)/.test(x)),'hands stay free in danger');
  // The calm view waits, then yields at once to danger, hunger and hurt.
  EN=[];P.hun=P.thi=80;calmView.at=0;calmFrame(3000);assert(!classes.has('calm-field'));
  calmFrame(9000);assert(classes.has('calm-field'));
  for(const [set,undo] of [[()=>P.hp=30,()=>P.hp=100],[()=>P.thi=10,()=>P.thi=80],[()=>EN=[{x:55,y:54,s:'chase'}],()=>EN=[]],[()=>PANEL='bag',()=>PANEL=null],[()=>OPT.calm=0,()=>OPT.calm=1]]){
    set();calmFrame(performance.now()+9e6);assert(!classes.has('calm-field'));undo();calmView.at=0;calmFrame(performance.now()+9e6);assert(classes.has('calm-field'))
  }
  // A place is announced once.
  placeCard.owner=null;classes.clear();placeFrame(1000);placeFrame(1001);placeFrame(1900);assert.equal(el.textContent,placeHere());assert(classes.has('on'));
  classes.clear();placeFrame(4000);assert(!classes.has('on'));
  // Outside a house nothing useless is offered for its door; inside, the bolt is.
  BL=[{id:0,type:'home',x0:50,y0:50,x1:54,y1:54}];for(let y=50;y<=54;y++)for(let x=50;x<=54;x++)bid[I(x,y)]=0;
  const d=I(52,54);st[d]=DOOR;lck[d]=0;P.x=52.5;P.y=55.5;P.fa=-Math.PI/2;
  assert(!labels().some(x=>/안에서만/.test(x)));assert(nearActions.every(a=>a.lb!=='문 잠그기'));
  P.y=53.4;P.fa=Math.PI/2;assert(labels().includes('문 잠그기'));
  console.log('quick meals, calm view, arrivals and doors passed');
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
