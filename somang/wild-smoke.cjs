// node somang/wild-smoke.cjs
// 황무지 가꾸기 and 마을 장부: spots Dream can reach in every village, land
// that only ever gets greener, tending that costs water and pays once, and
// daily jobs that can be done, counted and claimed exactly once.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const button={classList:{add(){},remove(){}},offsetWidth:1,remove(){},getBoundingClientRect:()=>({left:0,top:0,width:9,height:9})};
const box={innerHTML:'',querySelector:()=>button},ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
const timers=[],env=vm.createContext({setTimeout:f=>{timers.push(f)},clearTimeout(){},matchMedia:()=>({matches:false}),requestAnimationFrame(){},addEventListener(){},performance:{now:()=>1},
  document:{body:{},addEventListener(){},getElementById:id=>id==='wilds'?box:null,createElement:()=>({getContext:()=>ctx,toDataURL:()=>'data:,'})}});
for(const f of ['town-plan.js','haven-hero.js','haven-data.js','town-crowd.js','wild.js','ledger.js'])vm.runInContext(read(f),env,{filename:f});
const {TownPlan:T,HavenHero:H,HavenWild:W,HavenLedger:L,HavenData:{RES}}=env;
const run=()=>{while(timers.length)timers.shift()()};

for(let page=0;page<14;page++){
  T.select(page);T.occupy(T.places.map(()=>({b:'well',lv:1})));
  const spots=W.spots();
  assert(spots.length>=18&&spots.length<=W.TOTAL,'village '+page+' has '+spots.length+' spots');
  assert(spots.filter(p=>p.side===1).length>=8,'enough before the bridges open');
  assert.equal(new Set(spots.map(p=>p.kind)).size,5);
  for(const p of spots){
    const to=H.route?.(T.start,{x:p.x,y:p.y+2.6},9);
    if(H.route)assert(to&&to.length,'Dream can walk to spot '+p.i+' in village '+page);
  }
  // Green never goes back, level by level and spot by spot.
  const probes=Array.from({length:240},(_,i)=>[(i*37)%100,(i*53)%100]);let last=probes.map(()=>0);
  for(let level=1;level<=9;level++){
    const S={level,places:T.places.map(()=>null),wild:{[page]:[...Array(level).keys()]}},land=W.land(S);
    const now=probes.map(([x,y])=>land?land.at(x,y):1);
    now.forEach((g,i)=>assert(g>=last[i]-1e-9,'land stays awake'));last=now;
  }
  assert(last.every(g=>g===1),'level nine is green everywhere');
  assert.equal(W.arrivals().filter(l=>l>9).length,0,'every neighbour comes home');
}

T.select(0);
const S={level:1,places:T.places.map(()=>null),folk:[{st:'away'}],market:{coins:0},res:Object.fromEntries(RES.map(r=>[r.id,0]))};
let ready=true,said=[],drawn=0,done=0;
const w=W.create({S,save(){},toast:t=>said.push(t),flyGains(){},render(){drawn++},celebrate(){},count:()=>done++,sound(){},hero:()=>({say(){},hop(){}}),calm:()=>false,ready:()=>ready});
w.paint();assert.equal((box.innerHTML.match(/data-act="wild"/g)||[]).length,W.spots().length);
w.work(0);run();assert.equal(W.cleared(S).length,0,'no water, no garden');assert(said[0].includes('물'));
S.res.water=100;w.work(0);w.work(1);run();
assert.deepEqual([...W.cleared(S)],[0],'one spot at a time');assert.equal(S.res.water,98);assert.equal(done,1);assert.equal(drawn,1);
w.work(0);run();assert.equal(S.res.water,98,'a garden is tended once');
const before=S.market.coins;for(let i=1;i<W.spots().length;i++){w.work(i);run()}
assert.equal(W.cleared(S).length,W.spots().length);
assert(S.market.coins-before>=Object.values(W.PRIZES).reduce((a,b)=>a+b));
w.paint();assert.equal(box.innerHTML,'');
T.select(1);assert.equal(W.cleared(S).length,0,'each village has its own land');T.select(0);

const can=()=>true,D={places:[{b:'bakery',lv:1},{b:'well',lv:1}],folk:[{st:'home'}],market:{coins:0},level:2};
for(let day=1;day<40;day++){
  const d=L.today(D,can,'2027-1-'+day);assert.equal(d.jobs.length,3);assert.equal(new Set(d.jobs).size,3);
}
const bare={places:[],folk:[{st:'away'}],market:{coins:0},level:1};
for(let day=1;day<40;day++)for(const k of L.today(bare,k=>k!=='build',''+day).jobs)assert(['wild','puzzle','play'].includes(k),'no shop jobs without a shop: '+k);
const d=L.today(D,can);let coins=0;
for(const k of d.jobs){
  assert.equal(L.claim(D,can,k),0,'not before it is done');
  for(let i=1;i<L.JOBS[k].n;i++)assert.equal(L.count(D,can,k),false);
  assert.equal(L.count(D,can,k),true);assert.equal(L.count(D,can,k),false);
  coins+=L.JOBS[k].coins;assert(L.claim(D,can,k)>0);assert.equal(L.claim(D,can,k),0,'claimed once');
}
assert.equal(D.market.coins,coins+L.BONUS);
console.log('wild smoke: ok');
