// On-screen stillness changes no resources, actions, hearing or game time.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const els={svstl:{dataset:{}},svStill:{textContent:""},svtoast:{childElementCount:0}};
const env={window:{},document:{getElementById:id=>els[id]},setTimeout(){},clearTimeout(){},assert,console,performance};
function tests(){
  const classes=new Set();
  STATE="play";PANEL=null;G=newG(420,"d40");P=newPlayer(49.5,50.5);
  G.ev.survivor={job:"scout",risk:"normal",view:"quarter"};G.home=0;
  BL=[{id:0,type:"home"}];bid.fill(-1);bid[countryCell(P)]=0;EN=[];OB=[];GI=[];NZ=[];
  ROOT={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
  const before=JSON.stringify([G,P,EN,NZ]);
  let clips=0;foleyPlay=()=>{clips++};OPT.snd=1;
  const visible=()=>classes.has("still-field"),text=()=>$s("svStill").textContent;
  let now=0;
  function tick(ms){now+=ms;stillFrame(now)}
  tick(0);tick(4999);assert(!visible());
  tick(1);assert(visible()&&!text());tick(1500);
  assert(stillScenes.home.includes(text()));assert.equal(clips,1);
  const first=text();tick(120000);assert.equal(clips,1);
  assert.equal(JSON.stringify([G,P,EN,NZ]),before);
  stillWake();assert(!visible()&&!text());
  G.ev.survivor.view="first";OPT.snd=0;tick(0);tick(6200);
  assert(visible()&&text()&&text()!==first);assert.equal(clips,1);
  IN.kx=1;tick(1);assert(!visible()&&!text());IN.kx=0;
  const guard=(set,reset)=>{
    tick(1);tick(6300);assert(visible());
    set();tick(1);assert(!visible()&&!text());
    tick(6200);assert(!visible());reset()
  };
  guard(()=>P.thi=14,()=>P.thi=90);
  guard(()=>P.bleed=1,()=>P.bleed=0);
  guard(()=>goods={},()=>goods=null);
  guard(()=>PANEL="bag",()=>PANEL=null);
  guard(()=>P.act={t:0},()=>P.act=null);
  guard(()=>EN=[{x:51,y:51,s:"chase"}],()=>EN=[]);
  guard(()=>lesson={},()=>lesson=null);
  guard(()=>OPT.linger=0,()=>OPT.linger=1);
  guard(()=>$s("svstl").dataset.tracking="1",()=>$s("svstl").dataset.tracking="");
  guard(()=>listenState.left=1,()=>listenState.left=0);
  assert.equal(clips,1);
  wxK=()=>"rain";assert.equal(stillScene(),"roof");bid.fill(-1);
  assert.equal(stillScene(),"rain");wxK=()=>"fog";assert.equal(stillScene(),"fog");
  caveTop={};assert.equal(stillScene(),"cave");
  console.log("Quiet scenes, idle timing, safety interrupts, muted audio, opt-out and unchanged simulation passed.");
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),env);
