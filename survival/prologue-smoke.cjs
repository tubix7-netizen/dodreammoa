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
function play(still=false){
  const root=Object.assign(element(),{clientWidth:844,clientHeight:390});
  const done=[],cues=[];
  let previews=0;
  const movie=film.open({root,site:'감람나무 숲',still,sound:(name)=>cues.push(name),
    preview:()=>previews++,done:quiet=>done.push(quiet)});
  const el=root.child,p=el.querySelector('p');
  return {root,el,cues,done,movie,previews:()=>previews,
    visible:()=>p.words.map(w=>Number(w.style.opacity)),card:()=>Number(el.dataset.card),
    key:(code,repeat=false)=>movie.key({code,repeat,preventDefault:nop},true)}
}
{
  const r=play();assert.deepEqual(r.visible(),[1,0,0]);
  for(let t=10;t<=1010;t+=100){
    r.movie.tick(t);
    if(t===510)assert(r.visible()[1]>.5&&r.visible()[2]===0)
  }
  assert.deepEqual(r.visible(),[1,1,1]);assert.equal(r.card(),0);
  document.hidden=true;r.movie.tick(8000);document.hidden=false;r.movie.tick(13000);
  assert.equal(r.card(),0);r.key('Space',true);assert.equal(r.card(),0);
  r.key('Space');assert.equal(r.card(),1);r.el.querySelector('.next-phrase').click();
  assert.deepEqual(r.visible(),[1,1]);assert.equal(r.card(),1);
  r.key('ArrowRight');assert.equal(r.card(),2);r.key('Escape');
  r.movie.close();assert.deepEqual(r.done,[false]);assert(r.el.removed)
}
{
  const r=play();let seq=[];
  for(let ms=0;ms<20000;ms+=40){
    r.movie.tick(ms+1);
    if(seq.at(-1)!==r.card())seq.push(r.card());
    if(r.done.length)break
  }
  assert.deepEqual(seq,[0,1,2,3,4,5]);assert.equal(r.previews(),1);
  assert.match(r.el.querySelector('small').textContent,/감람나무 숲/);
  assert.deepEqual(r.done,[false]);assert.equal(r.cues.length,21);
  assert.equal(new Set(r.cues).size,film.cues.length);
  assert(r.cues.indexOf('foley/rap')<r.cues.indexOf('sfx/bang'))
}
{
  const r=play(true);assert.deepEqual(r.visible(),[1,1,1]);
  r.key('Enter');assert.equal(r.card(),1);assert.deepEqual(r.visible(),[1,1]);
  r.movie.close();r.movie.tick(99000);assert.deepEqual(r.done,[true]);
  const short=play();short.el.querySelector('.pass-night').click();assert.deepEqual(short.done,[false])
}
console.log("Opening scenes, phrase cadence, hidden tab, captions, cue order, skip and teardown passed.");
