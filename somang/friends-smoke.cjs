// node somang/friends-smoke.cjs — choice branches, gifts and saved relationships
'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
let click,html,work;
const context=vm.createContext({matchMedia:()=>({matches:true}),document:{
  addEventListener(type,fn){if(type==='click')click=fn},querySelector(){return null},getElementById(){return null}
}});
for(const name of ['haven-data.js','friends.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,name),'utf8'),context,{filename:name});
const S={folk:Array.from({length:8},()=>({st:'away'})),res:{}};
const counts={heart:0,story:0};
function start(){
  return context.HavenFriends.create({S,img:k=>k,art:k=>k,save(){},render(){},sheet:s=>{html=s},celebrate(){},back(){},
    notify:(k,v)=>{counts[k]+=v},costChips:JSON.stringify,goWork:k=>{work=k},
    canPay:price=>Object.keys(price).every(k=>S.res[k]>=price[k]),
    pay:price=>Object.keys(price).forEach(k=>{S.res[k]-=price[k]})});
}
function tap(fr,i,j,a){click({target:{closest:()=>({dataset:{fr,i,j,a}})}})}
let f=start();
assert.equal(f.total(),0);assert.equal(f.partner(),null);
tap('walk',4);tap('pick',4,0,1);assert.equal(f.total(),0);assert.equal(f.partner(),null);
tap('walk',8);assert.equal(f.partner().name,'몽실');
f.onRound({wood:23});assert.equal(f.total(),0);
f.onRound({}, {won:true});assert.equal(f.total(),1);
tap('give',8);assert.equal(f.total(),1);
tap('gather',8);assert.equal(work,'flower');
tap('walk',8);assert.equal(f.partner(),null);
S.folk.forEach(s=>s.st='home');
for(const {id} of context.HavenData.RES)S.res[id]=300;
for(let i=0;i<9;i++){
  f.open(i);
  assert.match(html,/이야기 듣기/);
  tap('read',i);const a=i%2,b=1-a;
  assert.match(html,/data-fr="pick"/);
  tap('pick',i,0,a);
  tap('pick',i,0,b);tap('pick',i,1,b);
  assert.deepEqual([...S.friends.entries[i].path],[a]);
  tap('walk',i);assert(f.partner().face);
  const gains={wheat:24};f.onRound(gains);
  assert.equal(Object.values(gains).reduce((x,y)=>x+y),f.partner().boost==='gift'?28:24);
  tap('give',i);tap('give',i);
  tap('read',i);assert.match(html,/2화/);
  tap('pick',i,1,b);tap('give',i);
  const before=JSON.stringify(S.res);
  tap('give',i);assert.equal(JSON.stringify(S.res),before);
  assert.equal(S.friends.entries[i].hearts,8);
  const more={wheat:27};f.onRound(more,{won:false});
  assert.equal(Object.values(more).reduce((x,y)=>x+y),f.partner().boost==='gift'?34:30);
  assert.deepEqual([...S.friends.entries[i].path],[a,b]);
}
tap('album');assert.equal((html.match(/data-fr="memory"/g)||[]).length,18);
tap('memory',1,1);assert.match(html,/2화/);assert(!html.includes('data-fr="pick"'));
assert.equal(f.total(),72);assert.deepEqual(counts,{heart:72,story:18});
S.friends=JSON.parse(JSON.stringify(S.friends));f=start();
assert.equal(f.total(),72);assert.equal(f.partner().name,'몽실');
assert(Object.values(S.res).every(n=>n>=0));
// drumming: twelve strokes make one heart, then nothing more for an hour
const HOUR=3600e3,t0=1e12;
S.friends=null;S.folk[0].st='home';S.folk[1].st='away';f=start();
for(let i=1;i<12;i++)assert(f.hear(0,t0).part>0);
assert.equal(f.hear(0,t0).heart,1);assert(f.tune(0,t0+1)>0);
for(let i=0;i<60;i++)assert(f.hear(0,t0+i*1000).happy);
assert.equal(S.friends.entries[0].hearts,1);assert.equal(f.hear(1,t0),null,'an empty house listened');
S.friends=JSON.parse(JSON.stringify(S.friends));f=start();
assert(f.hear(0,t0+HOUR-1).happy,'a reload ended the rest');
for(let i=0;i<12;i++)f.hear(0,t0+HOUR);
assert.equal(S.friends.entries[0].hearts,2);assert.equal(f.tune(0,t0-5),0,'a clock turned back locked the drum');
console.log('Friends passed: 9 partners, 18 memories, heart cap, stock, gifts, the hourly drum heart and reload.');
