// node survival/sfx-smoke.cjs
// Every sound the game can ask for is on the preload list and has a file,
// and no file is left that nothing plays.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const from=code.indexOf("var SV_SFX="),to=code.indexOf("function svURL(");
const {SV_SFX,SV_FOLEY,list}=vm.runInNewContext(code.slice(from,to)+";({SV_SFX:SV_SFX,SV_FOLEY:SV_FOLEY,list:svList()})");
const known=new Set(list),root=path.join(__dirname,"audio");
assert.equal(known.size,list.length,"listed twice");
for(const p of list)assert(fs.existsSync(path.join(root,p+".mp3")),p+" has no file");
for(const kind of ["sfx","foley"])for(const f of fs.readdirSync(path.join(root,kind)))
  assert(known.has(kind+"/"+f.replace(/\.mp3$/,"")),kind+"/"+f+" is never loaded");

const has=(kind,name,takes)=>known.has(kind+"/"+name+(takes[name]?"1":""));
const alias=vm.runInNewContext("("+/var SFX_ALIAS=(\{[^}]*\})/.exec(code)[1]+")");
// sfxAt() sends a foe's moan to foleyFoeVoice().
const special=new Set(["distantCall","moan"]),asked=new Set();
for(const m of code.matchAll(/\bsfx(?:At)?\(((?:[^()]|\([^()]*\))*)/g)){
  const first=m[1].split(/,(?![^(]*\))/)[0].replace(/[=!]==?"[^"]*"/g,"");
  for(const [,n] of first.matchAll(/"([a-z]+)"/gi))asked.add(n);
}
for(const m of code.matchAll(/\bsnd:"([a-z]+)"/g))if(m[1]!=="search")asked.add(m[1]);
for(const n of asked)assert(special.has(n)||has("sfx",alias[n]||n,SV_SFX),"sfx "+n+" is missing");
let foley=0;
for(const m of code.matchAll(/\bfoleyPlay\("([a-z]+)"/g)){foley++;assert(has("foley",m[1],SV_FOLEY),"foley "+m[1]+" is missing")}
for(const n of ["moan","breath"])assert(has("foley",n,SV_FOLEY),n+" is missing");
for(const m of code.matchAll(/svPlay\("((?:sfx|foley)\/[a-zA-Z0-9]+)"/g))assert(known.has(m[1]),m[1]+" is missing");
assert(asked.size>=40&&foley>=10);
console.log(`Sounds passed: ${list.length} files, ${asked.size} effects and ${foley} foley cues all present.`);
