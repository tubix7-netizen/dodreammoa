/* node survival/scarcity-smoke.cjs [worlds]
   Run the surface simulation with only the browser shell and disk replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const worlds=Number(process.argv[2]??12);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(424);
  const totals={};
  const contains=(o,id)=>o.inv?.some(it=>it.id===id);
  const edible=it=>IT[it.id].c==='f'&&!IT[it.id].raw&&it.id!=='barley';
  function count(boxes){
    return boxes.reduce((n,o)=>n+(o.inv||[]).reduce((sum,it)=>sum+(edible(it)?it.n||1:0),0),0)
  }
  function start(seed,risk){
    setup={job:'medic',trait:'plain',risk,death:'legacy',view:'quarter'};
    newGame('d40',seed);
  }
  for(let i=0;i<worlds;i++){
    const seed=420+i*7919;
    let plan;
    for(const risk of ['story','normal','hard']){
      start(seed,risk);
      const map=JSON.stringify(OB.map(o=>[o.x,o.y,o.t,o.b]));
      if(!plan)plan=map;
      assert.equal(map===plan,true,'terrain changed '+seed);
      const home=OB.filter(o=>o.b===G.home);
      const town=OB.filter(o=>o.t!=='stash'&&!o.hid);
      const closets=OB.filter(o=>closet(o));
      const trees=OB.filter(o=>o.t==='ftree'&&o.rp<=G.T);
      const row=totals[risk]??={home:0,visible:0,closets:0,market:0,all:0,trees:0,manna:0};
      row.home+=count(home);row.visible+=count(town);row.closets+=count(closets);
      row.market+=count(OB.filter(o=>o.t==='stall'));row.all+=count(OB);row.trees+=trees.length;
      {
        assert.equal(scarcity(),{story:0,normal:1,hard:2}[risk]);
        if(risk!=='story'){
          assert.equal(count(home),risk==='hard'?0:1);
          assert.equal(count(closets),0);
          for(const id of ['tunic','purifier','lamp','oil','bandage'])assert(home.some(o=>contains(o,id)),id);
          for(const id of ['sword','helm','shield','breast','belt','shoes','net','pack','loaves','bow','harp','saw','axe','diary','shofar']){
            assert(OB.some(o=>contains(o,id)),id+' missing '+seed)
          }
          for(const o of town)for(const it of o.inv||[])if(IT[it.id].sp)assert(it.sp>T0,'expiry '+it.id);
          if(i===0){
            const snapshot=JSON.stringify(OB.map(o=>o.inv));
            start(seed,risk);
            assert(JSON.stringify(OB.map(o=>o.inv))===snapshot,'reroll');
            const chest=OB.find(o=>o.b===G.home&&o.t==='chest');
            chest.inv.length=0;
            saveGame();loadGame(hasSave());sessionStart(false);
            assert.equal(OB.find(o=>o.b===G.home&&o.t==='chest').inv.length,0);
            assert.equal(scarcity(),risk==='hard'?2:1);
            const k=fl.findIndex((t,k)=>t===FIELD&&fl[k+1]===FIELD);
            assert(k>=0);restPatch(k,FIELD,'b',3*DAYMIN);
            assert(!cdOk((k+1)+'b'));assert(cdOk((k+1)+'fish'));
          }
        }else if(!i){
          const legacy=hasSave();
          legacy.g.ev.survivor.risk='hard';
          loadGame(legacy);sessionStart(false);
          assert(!scarcity());assert.equal(count(OB.filter(o=>o.b===G.home)),count(home))
        }
      }
      G.T=DAYMIN+360;onHour(6,2);
      const manna=GI.filter(g=>g.it.id==='manna').reduce((n,g)=>n+g.it.n,0);
      row.manna+=manna;
      if(scarcity())assert(manna>0&&manna<=(scarcity()===2?2:4));
    }
  }
  {
    assert(totals.normal.visible<totals.story.visible*.5);
    assert(totals.hard.visible<=totals.normal.visible);
    assert(totals.normal.trees<totals.story.trees*.5)
  }
  for(const row of Object.values(totals))for(const k of Object.keys(row))row[k]=+(row[k]/worlds).toFixed(2);
  console.log(worlds+' worlds per difficulty',totals)
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
