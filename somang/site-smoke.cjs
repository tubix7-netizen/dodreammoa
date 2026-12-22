// node somang/site-smoke.cjs
// Building in person: a site is laid, Dream walks up, hammers, and only the
// last stroke turns it into a building. Taking a site away returns everything.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
let now=1000,timers=[];
const node=()=>({style:{setProperty(){},},classList:{s:new Set(),toggle(c,on){on?this.s.add(c):this.s.delete(c)},add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}},setAttribute(){},querySelector:()=>null,append(){},hidden:false});
const nodes={};
const box={performance:{now:()=>now},Math,Object,Number,Array,JSON,setTimeout:f=>{timers.push(f)},setInterval:f=>{box.held=f;return 1},clearInterval:()=>{box.held=null},addEventListener(){},
  document:{hidden:false,getElementById:id=>nodes[id]??=node()}};
box.globalThis=box;vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname,'site.js'),'utf8'),box);
const PLACES=[{x:20,y:30,big:true},{x:60,y:50,big:false},{x:80,y:80,big:true}];
const BUILD={well:{name:'우물',cost:[{},{}],art:['a','b']},tree:{name:'나무',cost:[{}],art:['a']},deco:{name:'꽃밭',cost:[{}],art:['deco0']}},FOLK=[{name:'토실',home:'h'}];
const S={res:{wood:0,stone:1},places:[null,null,{b:'well',lv:1}],sites:[{at:9,town:0,b:'well',cost:{}},{at:1,town:0,b:'gone',cost:{}},{at:0,town:0,b:'well',n:-4,need:900,cost:{}},null]};
const done=[],led=[];let town=0;
const hero={x:50,y:50,say(){},hop(){},hammer(d){this.dir=d},guide(x,y){led.push([x,y])}};
const M=box.HavenSite.create({S,PLACES,BUILD,FOLK,img:()=>'',art:()=>'',sheet(){},closeSheet(){},save(){},render(){},toast(){},sound(){},calm:()=>true,hero:()=>hero,town:()=>town,done:q=>done.push(q),label:()=>''});
// Broken entries of an old save are dropped or brought back into range.
assert.equal(S.sites.length,1);assert.equal(S.sites[0].n,0);assert.equal(S.sites[0].need,20);S.sites.length=0;
M.lay({at:0,b:'well',cost:{wood:5,stone:2}});
assert.deepEqual(led.at(-1),[20,31.6],'the way there is shown');
assert(M.planned('well')&&M.at(0)&&!M.at(1));
M.tick(50,50);assert(!M.near&&!M.press(),'nothing can be hammered from afar');
town=1;assert(!M.at(0)&&!M.planned('well'),'a site belongs to one village');town=0;
hero.x=22;hero.y=33;M.tick(22,33);assert(M.near);
const run=()=>{const t=timers;timers=[];t.forEach(f=>f())};
assert(M.press());run();assert.equal(S.sites[0].n,1);assert.equal(hero.dir,-1);
M.press();run();assert.equal(S.sites[0].n,1,'strokes keep a rhythm');
for(let i=0;i<8;i++){now+=300;box.held();run()}
assert.equal(done.length,0);assert.equal(S.sites[0].n,9);
now+=300;box.held();run();
assert.equal(done.length,1);assert.equal(done[0].b,'well');assert.equal(S.sites.length,0);assert(!M.near&&!box.held,'the mallet is put away');
// Small things are quick, the last tree takes the longest, upgrades lie between.
const N=box.HavenSite.need;assert(N({b:'deco'},false)<N({up:true},true)&&N({up:true},true)<N({b:'well'},true)&&N({b:'well'},true)<N({b:'tree'},true));
M.lay({at:0,home:0,cost:{wood:5,stone:2}});assert(M.welcoming(0));
M.clear(0);assert.deepEqual({...S.res},{wood:5,stone:3});assert.equal(S.sites.length,0);
console.log('site smoke: ok');
