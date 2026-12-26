/* node survival/slots-smoke.cjs
   Each VM is a fresh browser tab. Only the simulated Web Storage is shared. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const root='dm-surv-v2',key=n=>root+'-slot'+n,selected=root+'-selected';
const disk=new Map(),storage={
  getItem(k){return disk.get(k)??null},
  setItem(k,v){if(storage.full&&k.startsWith(root+'-slot'))throw Error('QuotaExceededError');disk.set(k,String(v))},
  removeItem(k){disk.delete(k)}
};
function browser(){
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(125);
  ROOT={classList:{add(){},remove(){},contains(){return false}},querySelectorAll(){return []}};
  const screen={innerHTML:'',classList:{contains(){return true}},querySelector(){return {addEventListener(){}}}};
  const input={value:'',addEventListener(){},setCustomValidity(){}};
  const panel={innerHTML:''};
  document.getElementById=id=>({
    svscr:screen,svpan:panel,'sv-seed':input,'sv-prep':{scrollTop:0},svtoast:{replaceChildren(){}}
  })[id]||null;
  showIntro=toast=say=hideScr=showEnding=()=>{};
  removeLegacySaves();showTitle();
  function press(a,i,k){
    act(a,{getAttribute(name){return name==='data-i'?String(i):name==='data-k'?k:null}})
  }
  return {
    press,
    start(n,seed,life='last',view='quarter'){
      press('slotStart',n);assert.equal(activeSlot,n);
      assert.equal(setup.playMode,'adventure');assert.equal(setup.view,'quarter');
      assert(screen.innerHTML.includes('시작 후 모드 고정'));
      if(view!=='quarter'){
        press('setup','playMode','survival');assert.equal(setup.view,'first');
        press('setup','view',view);assert.equal(setup.view,view);
        press('setup','view','quarter');assert.equal(setup.view,view);
        press('setup','playMode','adventure');assert.equal(setup.view,'quarter');
        press('setup','playMode','survival');assert.equal(setup.view,view)
      }else{
        press('setup','view','first');assert.equal(setup.view,'quarter')
      }
      setup.death=life;input.value=String(seed);press('new',null,'d40')
    },
    resume(n){press('saveSlots');press('slotLoad',n);assert.equal(activeSlot,n);assert.equal(STATE,'play')},
    get html(){return screen.innerHTML},
    get panel(){return panel.innerHTML},
    get active(){return activeSlot},
    get state(){return STATE},
    get error(){return window.__svSaveErr},
    get seed(){return G&&G.seed},
    get pending(){return slotPending},
    get player(){return P},
    get world(){return G},
    get read(){return hasSave()},
    get underground(){return inCave()},
    get equipped(){return P.eq.main?.id},
    save:saveGame,die,slotRead,
    equip(){P.eq.main=give('staff');P.awake=147;P.hun=54;G.ev.camp.arrivals[0].trust=68;G.T+=45},
    descend(){caveEnter(false);assert(inCave());saveGame()},
    finish(){survivalFinal('mission','아비야');assert(!codexState().result);G.T=(sailDay()-1)*DAYMIN+T0;survivalFinal('mission','아비야')}
  }
}
const script=new vm.Script(source.replace(/\}\)\(\);\s*$/,'window.tab=('+browser.toString()+')();\n})();'));
function tab(){
  const ctx={window:{},document:{getElementById(){return null}},assert,console,performance,
    localStorage:storage,setTimeout(){},clearTimeout(){}};
  script.runInNewContext(ctx);return ctx.window.tab
}
function snapshot(){return [1,2,3].map(n=>disk.get(key(n)))}
function full(n){
  const s=JSON.parse(disk.get(key(n)));
  assert(s.v===1&&s.seed&&s.g.ev.camp.arrivals.length&&Array.isArray(s.p.inv));
  assert((s.st.length===200*196||s.g.ev.land===2&&s.st.length===276*256)&&s.ob.length&&s.en.length&&s.seen.length);
  return s
}
let a=tab();assert.equal(a.active,1);a.press('saveSlots');
assert.equal((a.html.match(/빈 저장 칸/g)||[]).length,3);
for(const n of [1,2,3]){
  const before=snapshot();a.start(n,810+n);
  assert.equal(a.state,'play');assert.equal(full(n).seed,810+n);
  a.equip();a.press('savequit');assert.equal(a.state,'title');
  assert.equal(disk.get(selected),String(n));
  for(const i of [1,2,3])if(i!==n)assert.equal(disk.get(key(i)),before[i-1]);
  a=tab();assert.equal(a.active,n);assert.equal(a.read.seed,810+n)
}
const original=snapshot();
a.press('saveSlots');assert.equal((a.html.match(/data-a="slotLoad"/g)||[]).length,3);
for(const n of [1,2,3]){
  a.resume(n);assert.equal(a.seed,810+n);assert.equal(a.equipped,'staff');
  assert.equal(a.player.awake,147);assert.equal(a.player.hun,54);
  assert.equal(a.world.ev.camp.arrivals[0].trust,68);assert.equal(a.world.T,21*60+45);
  assert.equal(a.error,undefined);a=tab()
}
assert.deepEqual(snapshot(),original);
console.log('Three independent worlds, numbered selectors, active slot, inventory and time passed.');

// Versions preceding the numbered saves used these two keys. Do not write
// back to them or rotate them, even after a player loses their last life.
disk.clear();disk.set(root,original[0]);disk.set(root+'-previous',original[1]);
disk.set(key(3),original[2]);disk.set('church-points-v2','untouched');
for(const n of [1,2]){
  a=tab();assert.equal(a.slotRead(n).seed,810+n);a.resume(n);
  assert.equal(a.seed,810+n);assert.equal(a.equipped,'staff');
  const before=snapshot();a.die('test');
  assert.equal(a.read,null);assert.equal(disk.get(key(n)),'0');
  assert.equal(disk.get(root),original[0]);assert.equal(disk.get(root+'-previous'),original[1]);
  for(const i of [1,2,3])if(i!==n)assert.equal(disk.get(key(i)),before[i-1]);
  assert.equal(tab().slotRead(n),null)
}
disk.set(root,original[1]);disk.set(root+'-previous',original[0]);
a=tab();assert.equal(a.slotRead(1),null);assert.equal(a.slotRead(2),null);assert.equal(a.slotRead(3).seed,813);
assert.equal(disk.get('church-points-v2'),'untouched');
console.log('Both legacy slots, permadeath tombstones, stale version writes and portal isolation passed.');

// Continue a legacy game, promote it on save and preserve the other worlds.
disk.delete(key(1));disk.delete(key(2));a=tab();a.resume(1);a.player.hun=31;a.save();
const promoted=full(1);assert.equal(promoted.p.hun,31);assert.equal(disk.get(root),original[1]);
disk.set(root,original[0]);assert.equal(tab().slotRead(1).p.hun,31);
a=tab();const before=snapshot();a.press('newsel');assert.match(a.html,/새 여정을 저장할 칸/);
a.start(1,905);assert.equal(a.state,'title');assert.match(a.html,/덮어쓸까요/);
assert(a.pending);a.press('slotBack');assert(!a.pending);assert.deepEqual(snapshot(),before);
a.press('slotConfirm');assert.deepEqual(snapshot(),before);
a.start(1,906);a.press('slotConfirm');assert.equal(a.seed,906);assert.equal(full(1).seed,906);
assert.deepEqual(snapshot().slice(1),before.slice(1));a.descend();
a=tab();a.resume(1);assert(a.underground);assert.equal(a.seed,906);
console.log('Legacy promotion, overwrite cancel/confirm and underground reload passed.');

// Race a confirmation against a different tab and repeat during active play.
const stale=tab(),writer=tab();
stale.start(3,910);assert(stale.pending);writer.resume(3);
writer.player.hun=19;writer.save();const written=snapshot();
stale.press('slotConfirm');assert.match(stale.html,/다른 탭/);assert(!stale.pending);
assert.deepEqual(snapshot(),written);
const second=tab();second.resume(3);writer.player.hun=18;writer.save();
const latest=snapshot();second.player.hun=17;second.save();
assert.match(second.error,/slot-changed/);second.press('savequit');
assert.match(second.panel,/다른 탭/);assert.deepEqual(snapshot(),latest);
second.die('test');assert.deepEqual(snapshot(),latest);
console.log('Another tab changing a pending replacement, autosave, quit and death passed.');

a=tab();a.resume(3);storage.full=true;a.player.hun=14;a.press('savequit');
assert.equal(a.state,'play');assert.match(a.panel,/저장 공간/);assert.deepEqual(snapshot(),latest);
storage.full=false;a.press('savequit');assert.equal(a.error,undefined);assert.equal(full(3).p.hun,14);
a=tab();a.resume(3);a.finish();assert.equal(full(3).g.ev.testimony.result,'mission');
a=tab();a.press('saveSlots');assert.match(a.html,/결말 보기/);a.resume(3);
assert.equal(a.world.over,2);assert.equal(a.world.ev.testimony.companion,'아비야');
assert.deepEqual(snapshot().slice(0,2),latest.slice(0,2));
console.log('Quota failure, retry and restored ending passed.');

// A continuing-life character should stay on the same save, even when a
// second tab has selected another one in the meantime.
a=tab();a.start(2,920,'legacy','third');a.press('slotConfirm');
assert.equal(full(2).g.ev.survivor.playMode,'survival');
const protectedWorlds=snapshot();
const other=tab();other.resume(1);assert.equal(disk.get(selected),'1');
a.die('test');assert.equal(full(2).g.ev.fallen,'test');
a=tab();assert.equal(a.active,2);a.press('saveSlots');assert.match(a.html,/다음 생존자/);
a.resume(2);assert.equal(a.seed,920);assert.equal(a.world.ev.survivor.deaths,1);
assert(!full(2).g.ev.fallen);
assert.equal(a.world.ev.survivor.playMode,'survival');
assert.equal(a.world.ev.survivor.view,'third');
for(const n of [1,3])assert.equal(disk.get(key(n)),protectedWorlds[n-1]);
console.log('Independent live slot selection, fallen character and successor passed.');
