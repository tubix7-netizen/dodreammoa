// node somang/cutscene-smoke.cjs — every episode has a play at both ends, every
// name and thing in it exists, no line is too long, and each is shown once.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),vm=require('node:vm');
const here=f=>path.join(__dirname,f),html=fs.readFileSync(here('index.html'),'utf8');
const box={console,setTimeout,clearTimeout,Math,addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}})};box.globalThis=box;vm.createContext(box);
const files=[...html.matchAll(/<script src="([\w-]+\.js)/g)].map(m=>m[1]).filter(f=>/^(haven-data|island-levels|campaign|volume-\d|side-\d|story-moments|seven|episodes-\d|scenes|cutscene)\.js$/.test(f));
for(const f of files)vm.runInContext(fs.readFileSync(here(f),'utf8'),box,{filename:f});
const {Cutscene,Seven,TownScenes}=box;
// the shapes that the stage can really draw
const raw=zlib.gunzipSync(fs.readFileSync(here('art/story3d.bin'))),head=JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)).toString());
const src=fs.readFileSync(here('cutscene.js'),'utf8');
for(const [n,c] of Object.entries(Cutscene.CAST))assert(head.m[c[0]],'no shape for '+n);
for(const p of Object.keys(Cutscene.PROP))assert(head.m[p],'no shape for '+p);
for(const m of src.matchAll(/F\.add\('(\w+)'/g))assert(head.m[m[1]],'no shape '+m[1]);
let lines=0,shown=0;
function check(list,what){
  assert(list?.length,what);
  for(const q of list){
    assert(q.lines.length>=2,what+' is too short');
    for(const p of q.props||[])assert(Cutscene.PROP[p],what+': '+p);
    const on=new Set(['드림']);
    for(let s of q.lines){
      lines++;for(let m;(m=/^\[([+\->&<])([^\]]+)\]/.exec(s));s=s.slice(m[0].length))assert(m[1]==='+'||m[1]==='-'?Cutscene.PROP[m[2]]:Cutscene.CAST[m[2]],what+': '+m[0]);
      const m=/^([가-힣]+)([!^~.?,*])/.exec(s);
      if(s[0]!=='-'){assert(m&&Cutscene.CAST[m[1]],what+': '+s);on.add(m[1])}
      const text=s[0]==='-'?s.slice(1):s.slice(m[0].length);
      assert(text.length>0&&text.length<=78,what+' ('+text.length+'): '+text);
      assert(!/[{}~]\S*\}|\[|\]|undefined/.test(text),what+': '+text);
    }
    assert(on.size<=5,what+' has too many friends');
  }
}
for(let n=0;n<1080;n+=5)for(const b of[0,1]){check(Cutscene.plays(n,'start',b),'start '+n);check(Cutscene.plays(n+4,'end',b),'end '+n)}
for(let t=0;t<7;t++){assert.equal(TownScenes[t].eps.length,8);assert.equal(TownScenes[t].told.length,7);check(Cutscene.farewell(t),'feast '+t);assert.equal(Cutscene.plays(Seven.bounds[t],'start')[0].kind,'town')}
// A new village sees all of it, in order, and each only once.
const S={post:{cleared:0,recent:[],archive:[],branch:0},seven:{done:[0,0,0,0,0,0,0]}};
for(let n=0;n<1080;n++){
  const a=Cutscene.due(S,n,'start');assert.equal(!!a,n%5===0,'start of '+n);if(a)shown++;assert(!Cutscene.due(S,n,'start'));
  const z=Cutscene.due(S,n,'end');assert.equal(!!z,n%5===4,'end of '+n);if(z)shown++;assert(!Cutscene.due(S,n,'end'));S.post.cleared=n+1
}
for(let t=0;t<7;t++){assert(Cutscene.feast(S,t));assert(!Cutscene.feast(S,t));shown++}
// An old village starts with the episode it is in, not with a hundred plays.
const old={post:{cleared:62,recent:[],archive:[],branch:0},seven:{done:[3,0,0,0,0,0,0]}};
assert(Cutscene.due(old,62,'start'));assert(!Cutscene.due(old,63,'start'));assert(!Cutscene.due(old,59,'end'));assert(Cutscene.due(old,64,'end'));
const haven=fs.readFileSync(here('haven.js'),'utf8');
for(const part of["c.due(S,stage.post.n,'start')","c.due(S,stage.post.n,'end')",'c.feast(S,t.town)'])assert(haven.includes(part),part);
console.log(lines+' lines checked, '+shown+' plays shown once each.');
