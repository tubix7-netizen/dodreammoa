/* node survival/scarcity-smoke.cjs [worlds]
   Run the surface simulation with only the browser shell and disk replaced. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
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
          const stockAt=(site,type,id)=>OB.some(o=>BL[o.b]?.type===site&&o.t===type&&contains(o,id));
          assert(stockAt('fisher','jar','fishs')&&stockAt('fisher','chest','net'),'fishing supplies '+seed);
          assert(stockAt('granary','jar','lentil')&&stockAt('granary','jar',risk==='hard'?'barley':'flour'),'granary '+seed);
          const jars=OB.filter(o=>o.t==='jar'&&BL[o.b]?.type==='house'&&!BL[o.b].safe);
          const flour=jars.filter(o=>contains(o,'flour')).sort((a,b)=>hyp(a.x+.5-P.x,a.y+.5-P.y)-hyp(b.x+.5-P.x,b.y+.5-P.y))[0];
          assert(flour&&jars.some(o=>o.b!==flour.b&&contains(o,'lentil')),'separate kitchens '+seed);
          if(jars.some(o=>!BL[o.b].lk)){
            const b=BL[flour.b];let entry=false;
            for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){
              const k=I(x,y);
              if((x===b.x0||x===b.x1||y===b.y0||y===b.y1)&&
                (st[k]===DOOR||st[k]===DOORO)&&!lck[k]&&!bhp[k])entry=true;
            }
            assert(entry,'no free kitchen door '+seed)
          }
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
            const pantry=OB.find(o=>o.x===flour.x&&o.y===flour.y);
            pantry.inv.length=0;pantry.srch=1;
            saveGame();loadGame(hasSave());sessionStart(false);
            assert.equal(OB.find(o=>o.b===G.home&&o.t==='chest').inv.length,0);
            assert.equal(OB.find(o=>o.x===flour.x&&o.y===flour.y).inv.length,0);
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
  function finish(){
    assert(P.act);const task=P.act;P.act=null;G.T+=18;task.fn()
  }
  for(const risk of ['normal','hard','story','legacy']){
    start(421,risk==='legacy'?'normal':risk);
    if(risk==='legacy')delete G.ev.ransacked;
    EN=[];GI=[];P.inv=P.eq.back?[P.eq.back]:[];PANEL=null;
    const sparse=risk==='normal'||risk==='hard';
    // Camp in a real building outside the old map. Local forage must be
    // reachable on clear land without increasing the original daily budget.
    const camp=OB.find(o=>o.x>140&&o.y>140&&o.t==='bed'&&hyp(o.x-landHub().x,o.y-landHub().y)>50);
    assert(camp);P.x=camp.x+.5;P.y=camp.y+.5;spawnForage();
    const local=GI.filter(g=>g.fg&&Math.abs(g.x-P.x)<19&&Math.abs(g.y-P.y)<19);
    assert.equal(!!local.length,sparse||landWide());
    assert(GI.length<=(sparse?(risk==='normal'?9:6):16));
    for(const g of local){
      const k=I(g.x|0,g.y|0);
      assert(!solid(k)&&bid[k]<0&&oid[k]<0)
    }
    const [soon,later]=OB.filter(o=>o.t==='ftree');
    soon.rp=G.T+240;later.rp=G.T+5*DAYMIN;
    skyStart({id:'sBloom'},1);
    assert.equal(soon.rp,G.T);assert.equal(later.rp,sparse?G.T+5*DAYMIN:G.T);
    // Find a natural bank with space to fish on two neighbouring cells.
    const k=fl.findIndex((f,k)=>f===WATER&&!st[k]&&!solid(k-1)&&
      !solid(k+MW-1)&&fl[k+MW]===WATER&&!st[k+MW]);
    assert(k>=0);P.x=k%MW-.5;P.y=(k/MW|0)+.5;
    const shoal={id:'sShoal',seed:7,rank:1,start:G.T,end:G.T+300};
    chronicleReady().active=shoal;skyStart(shoal,1);give('net');
    // The incoming shoal wakes up a patch fished before the event.
    if(sparse)FG[k+'fish']=G.T+90;
    fishF(k)();P.act=null;assert.equal(cnt('fish'),0);
    fishF(k)();finish();assert.equal(cnt('fish'),3);
    saveGame();loadGame(hasSave());sessionStart(false);
    assert.equal(skyId(),'sShoal');assert.equal(netReady(k+MW),!sparse);
    fishF(k)();
    if(sparse){
      assert(!P.act);assert.equal(cnt('fish'),3);
      G.T+=NET_REST;fishF(k)()
    }
    finish();assert.equal(cnt('fish'),6);
  }
  console.log('Expanded-map forage, fruit ripening, shoal recovery, cancelled casts and saves passed.');
  for(const row of Object.values(totals))for(const k of Object.keys(row))row[k]=+(row[k]/worlds).toFixed(2);
  console.log(worlds+' worlds per difficulty',totals)
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
