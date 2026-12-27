// node survival/prologue-smoke.cjs
// Test the real six scenes with a manual clock and no external assets.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const nop=()=>{};
const pen=new Proxy({}, {get(o,k){return o[k]||(()=>({addColorStop:nop}))}});
const element=()=>({
  dataset:{},style:{},parentElement:{style:{}},nodes:{},classList:{add:nop,remove:nop},
  querySelector(s){return this.nodes[s]??=element()},
  addEventListener(s,f){this[s]=f},getContext(){return pen},
  setAttribute:nop,append:nop,appendChild(e){this.child=e},remove(){this.removed=true},
  replaceChildren(e){this.words=e.words}
});
const document={hidden:false,createElement:element,
  createDocumentFragment:()=>({words:[],append:nop,appendChild(e){this.words.push(e)}})};
const window={devicePixelRatio:2};
class Image{constructor(){this.complete=false;this.naturalWidth=0}}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'prologue.js'),'utf8'),{window,document,Image});
const film=window.SVPrologue;
film.warm(['unavailable-a','unavailable-b']);
function play(still=false,below=false,replay=false){
  const root=Object.assign(element(),{clientWidth:844,clientHeight:390});
  const done=[],cues=[],cuts=[];
  let previews=0;
  const movie=film.open({root,site:below?'카타콤':'감람나무 숲',still,below,replay,cut:()=>cuts.push(1),sound:(name)=>cues.push(name),
    preview:()=>previews++,done:quiet=>done.push(quiet)});
  const el=root.child,p=el.querySelector('p');
  return {root,el,cues,done,movie,cuts,words:()=>p.words.map(w=>w.textContent).join(" "),previews:()=>previews,
    visible:()=>p.words.map(w=>Number(w.style.opacity)),card:()=>Number(el.dataset.card),
    click:cls=>el.querySelector('.'+cls+'-night').click(),
    key:(code,repeat=false)=>movie.key({code,repeat,preventDefault:nop},true)}
}
function wait(r,ms){
  const start=r.clock||1;
  for(let t=start;t<start+ms;t+=40)r.movie.tick(t);
  r.clock=start+ms
}
{
  const r=play();assert.deepEqual(r.visible(),[1,0]);
  assert.match(r.words(),/예수님.*로마병/);
  wait(r,960);assert(r.visible()[1]>.1&&r.visible()[1]<1);
  wait(r,68000);assert.equal(r.card(),0);assert.deepEqual(r.visible(),[1,1]);
  assert.equal(r.cues.length,2);assert(!r.done.length);
  r.key('Space',true);assert.equal(r.card(),0);
  r.key('Space');assert.equal(r.card(),1);
  r.el.querySelector('.next-phrase').click();assert.deepEqual(r.visible(),[1,1]);assert.equal(r.card(),1);
  assert.match(r.words(),/세 번.*신호/);
  r.key('ArrowRight');assert.equal(r.card(),2);assert.match(r.words(),/네 번째.*로마병/);
  r.key('ArrowLeft');assert.equal(r.card(),1);assert.deepEqual(r.visible(),[1,1]);
  r.click('back');r.key('ArrowLeft');assert.equal(r.card(),0);
  r.key('Escape');r.movie.close();assert.deepEqual(r.done,[false]);assert(r.el.removed)
}
{
  const r=play();let seq=[];
  r.click('auto');wait(r,1000);r.click('auto');wait(r,12000);
  assert.equal(r.card(),0);r.click('auto');
  document.hidden=true;wait(r,22000);document.hidden=false;r.movie.reset();
  wait(r,5200);assert.equal(r.card(),0);
  for(let ms=0;ms<68000;ms+=40){
    wait(r,40);
    if(seq.at(-1)!==r.card())seq.push(r.card())
  }
  assert.deepEqual(seq,[0,1,2,3,4,5]);assert.equal(r.previews(),1);
  assert.match(r.el.querySelector('small').textContent,/감람나무 숲/);
  assert.match(r.words(),/돌탑/);assert.deepEqual(r.done,[]);
  assert.equal(r.cues.length,21);assert.equal(r.cuts.length,5);
  assert.equal(new Set(r.cues).size,film.cues.length);
  assert(r.cues.indexOf('foley/rap')<r.cues.indexOf('sfx/bang'));
  r.key('ArrowRight');r.el.querySelector('.next-phrase').click();assert.deepEqual(r.done,[]);
  r.click('back');assert.equal(r.card(),4);assert.equal(r.el.querySelector("canvas").style.opacity,"1");
  assert.match(r.words(),/횃불.*보리떡.*뒷문/);r.click('turn');wait(r,200);
  assert.equal(r.el.querySelector('.turn-night').textContent,'첫밤 시작');
  r.click('turn');assert.deepEqual(r.done,[false])
}
{
  const r=play(true,true);assert.deepEqual(r.visible(),[1,1]);
  r.key('Enter');assert.equal(r.card(),1);assert.deepEqual(r.visible(),[1,1]);
  for(let i=0;i<4;i++)r.click("turn");
  assert.match(r.words(),/물고기.*횃불/);assert(!r.words().includes('돌탑'));
  r.movie.close();r.movie.tick(99000);assert.deepEqual(r.done,[true]);
  const short=play();short.click('pass');assert.deepEqual(short.done,[false]);
  const replay=play(false,false,true);
  for(let i=0;i<5;i++)replay.click("turn");
  assert.equal(replay.previews(),0);
  assert.equal(replay.el.querySelector('.turn-night').textContent,'설정으로');
  replay.key("Enter");assert.deepEqual(replay.done,[false])
}
console.log("Opening, reading pace, backtracking, explicit start, site-specific goals, replay and hidden tab passed.");
