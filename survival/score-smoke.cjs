// The score under play follows the sky and the horde without touching the game.
// A fake AudioContext and a virtual clock drive ambUpd: the day and night pads
// crossfade, dread and chase start on one beat and rise with an approaching
// or pursuing enemy, a lone phrase plays only in a quiet stretch and stops
// when danger comes, and far-off sounds of the empty town keep their distance.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const LEN={"music/day":53,"music/night":53,"music/cave":42.4,"music/dread":62.18,"music/chase":61.18,"music/pursuit":25.2};
const clock={now:0},starts=[],timers=new Map();let nextId=1;
const param=v=>({value:v,setTargetAtTime(x){this.value=x},setValueAtTime(x){this.value=x},
  linearRampToValueAtTime(x){this.value=x},cancelScheduledValues(){}});
const node=extra=>Object.assign({connect(){},disconnect(){}},extra);
class FakeContext{
  constructor(){this.state="running";this.destination=node()}
  get currentTime(){return clock.now}
  resume(){}
  createGain(){return node({gain:param(1)})}
  createBiquadFilter(){return node({type:"",frequency:param(0),Q:param(0)})}
  createStereoPanner(){return node({pan:param(0)})}
  createDelay(){return node({delayTime:param(0)})}
  createBufferSource(){
    return node({playbackRate:param(1),start(at,off){starts.push({name:this.buffer.name,at:at||clock.now,off})},stop(){}});
  }
  decodeAudioData(data,ok){
    const seconds=LEN[data.name]||(data.name.indexOf("music/lone")===0?20:.6);
    ok({name:data.name,sampleRate:44100,duration:seconds,getChannelData:()=>new Float32Array(2646)})
  }
}
const fetch=url=>{
  const name=url.replace(/^survival\/audio\//,"").replace(/\.mp3(\?.*)?$/,"");
  return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve({name})})
};
const els={svstl:{dataset:{}},svStill:{textContent:""},svtoast:{childElementCount:0}};
const env={window:{AudioContext:FakeContext,fetch,Promise},fetch,document:{hidden:false,getElementById:id=>els[id]},
  setTimeout(fn,ms){const id=nextId++;timers.set(id,{fn,due:clock.now+(ms||0)/1000,every:0});return id},
  setInterval(fn,ms){const id=nextId++;timers.set(id,{fn,due:clock.now+ms/1000,every:ms/1000});return id},
  clearTimeout:id=>timers.delete(id),clearInterval:id=>timers.delete(id),
  setImmediate,clock,starts,timers,assert,console,performance,Promise};
async function tests(){
  const flush=async()=>{for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r))};
  async function run(seconds){
    const end=clock.now+seconds;
    while(clock.now<end-1e-9){
      clock.now=Math.min(end,clock.now+.1);
      for(const [id,t] of [...timers])if(t.due<=clock.now){if(t.every)t.due+=t.every;else timers.delete(id);t.fn()}
      if(Math.round(clock.now*10)%10===0)ambUpd();   // once a second, as in play
      await flush()
    }
  }
  STATE="play";PANEL=null;G=newG(420,"d40");P=newPlayer(49.5,50.5);
  G.ev.survivor={job:"scout",risk:"normal",view:"quarter"};G.home=0;
  BL=[{id:0,type:"home"}];bid.fill(-1);EN=[];OB=[];GI=[];NZ=[];
  ROOT={classList:{add(){},remove(){}}};OPT.snd=1;
  let night=0;nightK=()=>night;
  const before=JSON.stringify([G,P]);
  au();assert(AC);
  await run(3);
  // Day: the day pad plays, no night pad yet, both threat layers wait at zero.
  assert(DRONE.bed&&DRONE.bed.g.gain.value>0);
  assert(!DRONE.night);
  assert(DRONE.dread&&DRONE.chase,"threat layers start once both files decode");
  const d0=starts.find(s=>s.name==="music/dread"),c0=starts.find(s=>s.name==="music/chase");
  assert(d0&&c0&&Math.abs(d0.at-c0.at)<1e-9,"dread and chase share a downbeat");
  assert.equal(DRONE.dread.g.gain.value,0);assert.equal(DRONE.chase.g.gain.value,0);
  // Night: the darker pad takes over.
  night=1;await run(2);
  assert(DRONE.night&&DRONE.night.g.gain.value>0);
  assert.equal(DRONE.bed.g.gain.value,0);
  night=0;await run(2);
  // A quiet stretch brings a lone phrase within two minutes.
  await run(120);
  const lone=starts.filter(s=>/^music\/lone\d$/.test(s.name));
  assert(lone.length>=1,"a lone phrase in a quiet stretch");
  assert(LONE.next>clock.now,"the next phrase waits");
  // Something wandering close: dread rises, chase stays down, the phrase stops.
  LONE.node=AC.createGain();LONE.node.gain.value=.6;
  EN=[{x:53,y:50.5,s:"wander",hp:10}];await run(2);
  const wander=DRONE.dread.g.gain.value;
  assert(wander>.05&&wander<.7,"wandering nearby "+wander);
  assert.equal(DRONE.chase.g.gain.value,0);
  assert.equal(LONE.node,null,"the phrase fades out when danger comes");
  // A pursuer on the player's heels: both layers up, the pads duck.
  const pad=DRONE.bed.g.gain.value;
  EN=[{x:51.5,y:50.5,s:"chase",hp:10}];await run(2);
  assert(DRONE.dread.g.gain.value>wander,"dread rises with a chase");
  assert(DRONE.chase.g.gain.value>.6,"chase layer joins "+DRONE.chase.g.gain.value);
  assert(DRONE.bed.g.gain.value<pad,"the day pad ducks under the threat");
  const phrases=starts.filter(s=>/^music\/lone/.test(s.name)).length;
  await run(200);
  assert.equal(starts.filter(s=>/^music\/lone/.test(s.name)).length,phrases,"no phrase during a chase");
  // Gone: both layers settle back to silence.
  EN=[];await run(20);
  assert(DRONE.dread.g.gain.value<.01&&DRONE.chase.g.gain.value<.01);
  // An extinguished torch should not finish crackling at the player's ear.
  // Tunnel drops, the air layer and their mix must stay cosmetic.
  const oldOff=P.eq.off,oldLamp=P.lampOn,oldView=G.ev.survivor.view;
  G.ev.survivor.view="first";night=1;
  P.eq.off={id:"torch",c:60};P.lampOn=true;
  await run(3);
  const room=foleyScene(),wick=room.wick;
  assert(wick&&room.stone&&room.stoneSource.buffer.name==="amb/deepstone");
  P.lampOn=false;foleyMix();
  assert(!room.wick&&wick.gain.value===0);
  dread.hush=1;foleyMix();
  assert(room.tune.gain.value<.1&&room.air.gain.value<.1);
  assert.equal(room.dry.gain.value,1);
  dread.hush=0;foleyMix();assert.equal(room.air.gain.value,1);
  caveTop=caveSurface();G.ev.survivor.view="third";foleyMix();
  assert(room.wet.gain.value>.2);
  for(let n=0;n<3;n++){
    foleyPlay("drip",P.x+1,P.y,.7,1,"seep",0);
    assert(/^foley\/seep[1-4]$/.test(starts.at(-1).name));
    assert.notEqual(starts.at(-2).name,starts.at(-1).name);
  }
  caveTop=null;G.ev.survivor.view=oldView;P.eq.off=oldOff;P.lampOn=oldLamp;night=0;
  foleyMix();assert.equal(room.wet.gain.value,0);
  foleyPlay("drip",P.x+1,P.y,.7,1,"seep",0);
  assert(/^foley\/drip[1-3]$/.test(starts.at(-1).name));
  // At night the two close views share a single, overlapping texture.
  // The grounded body and the shove duck the score, never the dry bus.
  night=1;G.ev.survivor.view="first";
  EN=[{x:51.5,y:50.5,s:"chase",hp:10}];ambUpd();
  assert(DRONE.pursuit&&DRONE.pursuit.g.gain.value>.6);
  assert.equal(DRONE.chase.g.gain.value,0);
  const layer=DRONE.pursuit;
  for(const view of ["first","third"]){
    G.ev.survivor.view=view;ambUpd();assert.equal(DRONE.pursuit,layer);
    foleyPlay("grunt",P.x+1,P.y,1,.93,"winded",.25);foleyMix();
    assert(/^foley\/grunt[12]$/.test(starts.at(-1).name));
    assert(room.song.gain.value<.3&&room.dry.gain.value===1);
    await run(.7);foleyMix();assert.equal(room.song.gain.value,1)
  }
  EN[0].fall=2.4;ambUpd();assert(layer.g.gain.value<.3);
  EN[0].fall=0;OPT.dread=0;ambUpd();
  assert(layer.g.gain.value===0&&DRONE.chase.g.gain.value>.6);
  OPT.dread=1;G.ev.survivor.view=oldView;night=0;EN=[];ambUpd();
  assert.equal(layer.g.gain.value,0);
  // Far-off sounds stay far away and never play with danger near.
  const far=[];foleyPlay=(name,x,y)=>far.push({name,d:hyp(x-P.x,y-P.y)});
  for(let i=0;i<60;i++){clock.now+=5;foleyDistant()}
  assert(far.length>=4,"far sounds "+far.length);
  far.forEach(f=>{assert(["crow","creak","toll"].includes(f.name),f.name);assert(f.d>=8)});
  night=1;far.length=0;for(let i=0;i<60;i++){clock.now+=5;foleyDistant()}
  assert(far.every(f=>["owl","creak"].includes(f.name)),far.map(f=>f.name).join());
  EN=[{x:52,y:50.5,s:"chase",hp:10}];far.length=0;for(let i=0;i<30;i++){clock.now+=5;foleyDistant()}
  assert.equal(far.length,0);
  // Leaving play stops everything and changes nothing in the world.
  ambOff();assert.equal(DRONE,null);assert(layer.dead);
  EN=[];assert.equal(JSON.stringify([G,P]),before);
  console.log("Day and night pads, beat-locked dread and chase, quiet-stretch phrases and far-off town sounds passed.")
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')().catch(e=>{console.error(e);process.exitCode=1});\n})();'),Object.assign(env,{process}));
