// node somang/sound-smoke.cjs
// Run sound.js against a fake AudioContext and a virtual clock. Checks that
// each scene's tunes take turns on the loop grid, that the village air runs
// only in the town with effects on, and that the walking steps alternate.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');

const LEN={'amb/air':38.5};
const LISTS=vm.runInThisContext('('+fs.readFileSync(path.join(__dirname,'sound.js'),'utf8').match(/const LISTS = (\{[\s\S]*?\n  \});/)[1]+')');
const SONGS=Object.fromEntries(Object.entries(LISTS).map(([k,l])=>[k,l.map(([n])=>'music/'+n)]));
let now=0,offline=false;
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
  if(offline&&name.startsWith('music/'))return Promise.reject(new Error('offline'));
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
  // One song at a time: the next is fetched only shortly before it starts.
  await advance(60);
  assert.deepEqual(fetched.filter(n=>n.startsWith('music/')),[SONGS.town[0]],'the next song waits');
  await advance(Math.ceil(LISTS.town.reduce((a,[,p])=>a+p,0))-40);
  // Town: every song once, then the first again, each one period after the last.
  const town=music().map(s=>s.name),n=SONGS.town.length;
  assert(n>=4);
  assert.deepEqual(town.slice(0,n+1),[...SONGS.town,SONGS.town[0]]);
  const t=music().map(s=>s.at);
  LISTS.town.forEach(([,p],i)=>assert(Math.abs(t[i+1]-t[i]-p)<.01,'grid '+i+': '+(t[i+1]-t[i])));
  // The air loop runs under the town every 36 seconds.
  const a=airs().map(s=>s.at);
  assert(a.length>=6,'air passes '+a.length);
  for(let i=1;i<a.length;i++)assert(Math.abs(a[i]-a[i-1]-36)<.01);

  // A puzzle stops the air and starts the puzzle songs, which take turns.
  const airBefore=airs().length,stopsBefore=stops.length;
  Sounds.scene('puzzle');
  await advance(1);
  assert(stops.slice(stopsBefore).some(s=>s.name==='amb/air'),'air stops for the puzzle');
  await advance(240);
  assert.equal(airs().length,airBefore,'no air during the puzzle');
  const pz=music().filter(s=>SONGS.puzzle.includes(s.name)).map(s=>s.name);
  assert.deepEqual(pz.slice(0,3),SONGS.puzzle.slice(0,3));

  // Back in the village the rotation carries on where it stopped.
  const lastTown=town.at(-1);
  const count=music().length;
  Sounds.scene('town',0);
  await advance(2);
  assert.equal(music()[count].name,SONGS.town[(SONGS.town.indexOf(lastTown)+1)%n]);
  assert(airs().length>airBefore,'air resumes in the town');

  // Effects off silences the air but keeps the music.
  const airOn=airs().length,songs=music().length;
  Sounds.settings(false,true);
  await advance(170);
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

  // Each playground game has songs of its own; an unknown view keeps the town's.
  for(const k of ['snow','road','tower','fair','sky','stairs','nest','jump','train']){
    assert(SONGS[k].length>=2,k);
    Sounds.scene(k);await advance(2);
    assert.equal(music().at(-1).name,SONGS[k][0],k+' song');
    const same=music().length;Sounds.scene(k);await advance(2);
    assert.equal(music().length,same,k+' does not start over between its map and its game');
  }
  const all=Object.values(SONGS).flat();
  assert.equal(new Set(all).size,all.length,'no song is shared between scenes');
  // Offline, the song that is there plays again after a short wait.
  offline=true;
  const alone=music().at(-1);await advance(LISTS.train[0][1]+12);
  assert.equal(music().at(-1).name,alone.name);
  assert(music().at(-1).at>alone.at+LISTS.train[0][1]+7,'waits a little first');
  offline=false;
  Sounds.scene('hall');await advance(2);
  assert(SONGS.town.includes(music().at(-1).name));

  // Every sound the village asks for exists, plays, and has its file.
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'wild.js'),'utf8'));
  const asked=new Set(Object.values(HavenWild.KINDS).map(k=>k.sound));
  for(const f of ['haven.js','haven-work.js','haven-hero.js','wild.js','playground.js','play-snow.js','play-guard.js','play-tower.js','play-fair.js','play-sky.js','play-stairs.js','play-jump.js','play-nest.js','play-train.js','treasure.js']){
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

  for(const name of all)assert(fs.existsSync(path.join(__dirname,'audio',name+'.mp3')),name+' has no file');
  // The playground asks for its games' scenes.
  const play=fs.readFileSync(path.join(__dirname,'playground.js'),'utf8');
  assert.equal(play.match(/Sounds\.scene\(k(===.hymn.\?.quiet.:k)?\)/g).length,2);
  console.log('Songs in turn for the town, the puzzle and each game, one fetched at a time, village air, effects switch, changing steps and every asked-for sound passed.');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
