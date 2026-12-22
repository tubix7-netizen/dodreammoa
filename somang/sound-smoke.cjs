// node somang/sound-smoke.cjs
// Run sound.js against a fake AudioContext and a virtual clock. Checks that
// each scene's tunes take turns on the loop grid, that the village air runs
// only in the town with effects on, and that the walking steps alternate.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');

const LEN={'music/town-hope':58.385,'music/town-day':60.8,'music/town-waltz':46.636,'music/town-dusk':60.8,
  'music/puzzle':52.25,'music/puzzle-sparkle':50.4,'amb/air':38.5};
let now=0;
const starts=[],stops=[],fetched=[];
const param=v=>({value:v,setTargetAtTime(x){this.value=x},setValueAtTime(x){this.value=x},
  linearRampToValueAtTime(x){this.value=x},cancelScheduledValues(){}});
const node=()=>({connect(){},disconnect(){}});
class FakeContext{
  constructor(){this.state='running';this.destination=node()}
  get currentTime(){return now}
  resume(){return Promise.resolve()}
  createGain(){return Object.assign(node(),{gain:param(1)})}
  createDynamicsCompressor(){return Object.assign(node(),{threshold:param(0),knee:param(0),ratio:param(0),attack:param(0),release:param(0)})}
  createBufferSource(){
    return Object.assign(node(),{playbackRate:param(1),
      start(at,offset){starts.push({name:this.buffer.name,at,offset,rate:this.playbackRate.value})},
      stop(at){stops.push({name:this.buffer.name,at})}});
  }
  decodeAudioData(data,ok){
    const seconds=LEN[data.name]||.4;
    ok({name:data.name,sampleRate:44100,duration:seconds,getChannelData:()=>new Float32Array(2646)});
  }
}
const timers=new Map();let nextId=1;
global.setInterval=(fn,ms)=>{const id=nextId++;timers.set(id,{fn,ms,due:now*1000+ms,repeat:true});return id};
global.setTimeout=(fn,ms)=>{const id=nextId++;timers.set(id,{fn,ms,due:now*1000+(ms||0),repeat:false});return id};
global.clearInterval=global.clearTimeout=id=>timers.delete(id);
global.AudioContext=FakeContext;
global.document={hidden:false,addEventListener(){}};
global.fetch=url=>{
  const name=url.replace(/^audio\//,'').replace(/\.mp3(\?.*)?$/,'');
  fetched.push(name);
  return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve({name})});
};
const flush=async()=>{for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r))};
async function advance(seconds){
  const end=now+seconds;
  while(now<end-1e-9){
    now=Math.min(end,now+.1);
    for(const [id,t] of [...timers]){
      if(t.due<=now*1000){
        if(t.repeat)t.due+=t.ms;else timers.delete(id);
        t.fn();
      }
    }
    await flush();
  }
}
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'sound.js'),'utf8'));
const music=()=>starts.filter(s=>s.name.startsWith('music/'));
const airs=()=>starts.filter(s=>s.name==='amb/air');

(async()=>{
  Sounds.scene('town',0);
  Sounds.unlock();
  Sounds.settings(true,true);
  await flush();
  await advance(240);
  // Town: hope, day, waltz, dusk, then hope again, each one period after the last.
  const town=music().map(s=>s.name);
  assert.deepEqual(town.slice(0,5),['music/town-hope','music/town-day','music/town-waltz','music/town-dusk','music/town-hope']);
  const t=music().map(s=>s.at);
  [55.38463,57.6,43.63637,57.6].forEach((p,i)=>assert(Math.abs(t[i+1]-t[i]-p)<.01,'grid '+i+': '+(t[i+1]-t[i])));
  // The air loop runs under the town every 36 seconds.
  const a=airs().map(s=>s.at);
  assert(a.length>=6,'air passes '+a.length);
  for(let i=1;i<a.length;i++)assert(Math.abs(a[i]-a[i-1]-36)<.01);

  // A puzzle stops the air and starts the puzzle tunes, which alternate.
  const airBefore=airs().length,stopsBefore=stops.length;
  Sounds.scene('puzzle');
  await advance(1);
  assert(stops.slice(stopsBefore).some(s=>s.name==='amb/air'),'air stops for the puzzle');
  await advance(110);
  assert.equal(airs().length,airBefore,'no air during the puzzle');
  const pz=music().filter(s=>s.name.includes('puzzle')).map(s=>s.name);
  assert.deepEqual(pz.slice(0,3),['music/puzzle','music/puzzle-sparkle','music/puzzle']);

  // Back in the village the rotation carries on where it stopped.
  const lastTown=town.at(-1),order=['music/town-hope','music/town-day','music/town-waltz','music/town-dusk'];
  const count=music().length;
  Sounds.scene('town',0);
  await advance(2);
  assert.equal(music()[count].name,order[(order.indexOf(lastTown)+1)%4]);
  assert(airs().length>airBefore,'air resumes in the town');

  // Effects off silences the air but keeps the music.
  const airOn=airs().length,songs=music().length;
  Sounds.settings(false,true);
  await advance(80);
  assert.equal(airs().length,airOn);
  assert(music().length>songs);

  // Village steps change take every time.
  Sounds.settings(true,true);
  await advance(1);
  const before=starts.length;
  Sounds.play('stride');Sounds.play('stride');Sounds.play('stride');
  const steps=starts.slice(before).map(s=>s.name);
  assert.equal(steps.length,3);
  steps.forEach((s,i)=>assert(/^sfx\/grass[1-4]$/.test(s)&&s!==steps[i-1]));

  // Every sound the village asks for exists, plays, and has its file.
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'wild.js'),'utf8'));
  const asked=new Set(Object.values(HavenWild.KINDS).map(k=>k.sound));
  for(const f of ['haven.js','haven-work.js','haven-hero.js','wild.js','playground.js','play-snow.js','play-guard.js','play-tower.js','play-fair.js','treasure.js']){
    const code=fs.readFileSync(path.join(__dirname,f),'utf8');
    // Take each call's first argument; a compared value is not a sound.
    for(const call of code.matchAll(/\bsound(?:\?\.)?\(((?:[^(),]|\([^()]*\))*)[,)]/g))
      for(const [,name] of call[1].replace(/[=!]==?'[^']*'/g,'').matchAll(/'([a-z]+)'/g))asked.add(name);
    const tools=code.match(/TOOL_SOUND=\{([^}]+)\}/);
    if(tools)for(const [,name] of tools[1].matchAll(/:'([a-z]+)'/g))asked.add(name);
  }
  assert(asked.size>=30,[...asked].join(' '));
  for(const name of asked){
    await advance(.3);
    const at=starts.length;Sounds.play(name,1);
    assert(starts.length>at,name+' is silent');
  }
  for(const name of fetched)assert(fs.existsSync(path.join(__dirname,'audio',name+'.mp3')),name+' has no file');

  // Only the playing tune and the next one are fetched ahead.
  assert(!fetched.includes('music/town-night'));
  console.log('Town and puzzle playlists on the loop grid, village air, effects switch, changing steps and every asked-for sound passed.');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
