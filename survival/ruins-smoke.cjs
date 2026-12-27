/* node survival/ruins-smoke.cjs [worlds]
   Run the real map generator, controls, inventory and save code in memory. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const saves = new Map();
const worlds = Number(process.argv[2]??12);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const dom = {window:{},document:{getElementById(){return null}},
  assert, console, performance, worlds, setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(4201);
  const ids=["bakery","herbalist","weaver","potter","archive","scribe","bath",
    "oils","stable","caravan","fishery","rope"];
  assert.deepEqual(RUIN_SITES.map(s=>s.id).sort(),ids.slice().sort());
  for(const key of ["n","story","object"])assert.equal(new Set(RUIN_SITES.map(s=>s[key])).size,12,key);
  let opened,reads=0,searches=0,entrances=0,digs=0,routeSteps=0;
  const journal=ruinJournal;
  ruinJournal=id=>{opened=id};

  // Render the actual markup while replacing only the DOM. Entering a door
  // must not expose a note or district cache before its evidence is read.
  function book(key,guide){
    const old={layer,$s,PANEL,ruinJournal};
    const rail={scrollTop:0,querySelector(){return null}};
    let panel,html;
    try{
      ruinJournal=journal;
      $s=id=>id==="svruins"?panel:null;
      layer=(type,h)=>{PANEL=type;html=h;panel={querySelector(){return rail}}};
      expeditionAct("ruinBook",null,key);
      assert.equal(PANEL,"ruinBook");
      if(guide)expeditionAct("ruinGuide",null,guide);
      return html
    }finally{
      ({layer,$s,PANEL,ruinJournal}=old)
    }
  }

  function move(k){
    P.x=k%MW+.5;P.y=(k/MW|0)+.5;
    assert(!solid(k)&&!hitsSolid(P.x,P.y,.238),"bad standing tile "+k)
  }
  function finish(){
    const act=P.act;
    assert(act&&act.d>0,"missing timed action");P.act=null;act.fn()
  }
  function approach(o,foot){
    const k=countryCell(o);
    assert.equal(OB[oid[k]],o);assert.equal(st[k],FURN);
    const landing=[k-1,k+1,k-MW,k+MW].find(j=>foot[j]&&bid[j]===o.b&&!st[j]);
    assert(landing!==undefined,"no approach to "+o.t+" at "+o.x+","+o.y);
    move(landing);
    P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);
    assert(lootReach(o.x+.5,o.y+.5,1.75));
    return k
  }
  // Check streets and the interior independently. Do not use keys, break
  // barricades, jump fences or walk through a neighbouring building.
  function flood(from,outside){
    const reached=new Uint8Array(NT),q=[from],dirs=[-1,1,-MW,MW];
    reached[from]=1;
    for(let i=0;i<q.length;i++)for(const d of dirs){
      const k=q[i]+d;
      if(!reached[k]&&(!outside||bid[k]<0)&&journeyPass(k,false)){
        reached[k]=1;q.push(k)
      }
    }
    return reached
  }
  function pinDistricts(from,outside){
    assert.equal(ruinDistricts().length,3);
    for(const [d,p] of ruinDistricts().entries()){
      const k=countryCell(p);
      assert(p.n&&p.desc&&outside[k]&&!solid(k),"isolated trailhead "+p.n);
      const key=String(d);
      const hidden=book(key,"cache");
      assert(!G.ev.pin&&!hidden.includes('data-k="cache"'));
      for(const s of RUIN_SITES)assert(!hidden.includes('data-k="'+s.id+'"'));
      book(key,key);
      assert.equal(countryCell(G.ev.pin),k);
      const route=journeyPath();
      assert(route.length&&countryCell(route.at(-1))===k,"bad map pin "+p.n);
      let prev=from;
      for(const step of route){
        const next=countryCell(step);
        assert(journeyPass(next,false));
        assert.equal(Math.max(Math.abs(next%MW-prev%MW),Math.abs((next/MW|0)-(prev/MW|0))),1);
        prev=next
      }
      routeSteps+=route.length;
      delete G.ev.pin;journeyNav=null
    }
  }
  function inspect(s,b,foot,outside,from){
    const objs=OB.filter(o=>o.b===b.id);
    const tables=objs.filter(o=>o.remnant===s.id);
    assert.equal(tables.length,1,s.id+" evidence table");
    assert(!objs.some(o=>/^npc/.test(o.t)),s.id+" has a resident vendor");
    const doors=[];
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){
      const k=I(x,y),d=x===b.x0?-1:x===b.x1?1:y===b.y0?-MW:y===b.y1?MW:0;
      if(!d||!isDoorish(st[k]))continue;
      assert(outside[k+d]&&!solid(k+d)&&foot[k-d],s.id+" blocked entrance "+x+","+y);
      if(st[k]===DOOR||st[k]===DOORO)doors.push(k)
    }
    assert.equal(doors.length,2,s.id+" entrances");
    assert(doors.some(k=>journeyPass(k,false)),s.id+" requires a key");
    entrances+=doors.length;
    const o=tables[0],r=G.ev.ruins;
    assert.equal(o.t,"table");
    move(from);opened=null;
    assert(!r.seen[s.id]&&!r.read[s.id],"premature discovery");
    ruinInspect(o);assert(!P.act&&!opened,"remote reading");
    const tile=approach(o,foot);
    ruinVisit();
    assert(r.seen[s.id]&&!r.read[s.id],s.id+" entry should reveal only the building");
    const preview=book(s.id);
    assert(preview.includes(escH(s.n))&&!preview.includes(escH(s.story)));
    assert(!preview.includes('data-k="cache"'));
    findCtx(tile);
    const action=nearActions.find(a=>a.cell===tile&&a.fn);
    assert(action&&CTX[0]===action,s.id+" missing interaction");
    action.fn();assert(P.act);cancelAct();
    assert(!opened&&!r.read[s.id],"cancelled reading");
    ruinInspect(o);move(from);finish();
    assert(!opened&&!r.read[s.id],"reading after leaving the shop");
    approach(o,foot);ruinInspect(o);finish();
    assert.equal(opened,s.id);
    assert(r.read[s.id]);reads++;
    const note=book(s.id);
    assert(note.includes(escH(s.story))&&note.includes(escH(s.lead)));
    const all=RUIN_SITES.every(t=>t.d!==s.d||r.read[t.id]);
    assert.equal(note.includes('data-k="cache"'),all);
    const cache=OB.find(o=>o.ruinCache===s.d+1);
    assert(cache&&!!cache.rev===all,"district cache gate");
    if(!all){
      // Re-reading a clue cannot stand in for the next unique location.
      ruinInspect(o);if(P.act)finish();
      assert(!cache.rev)
    }
    const boxes=objs.filter(o=>o.inv?.length);
    const supplies=s.stock.split(" "),extra=Object.values(GOODS).flat().map(e=>e[0]);
    // A shop in ruins may also hold a find of its own trade.
    assert(boxes.some(o=>o.inv.some(it=>it.id===supplies[0])),s.id+" missing specialty");
    for(const box of boxes){
      for(const item of box.inv)assert(IT[item.id]&&(supplies.includes(item.id)||extra.includes(item.id))&&(item.n||1)>0,s.id+" invalid find "+item.id);
      approach(box,foot)
    }
    return boxes[0]
  }
  function take(box,foot){
    const k=approach(box,foot);
    findCtx(k);
    const action=nearActions.find(a=>a.box===box);
    assert(action?.fn&&!box.srch,"unsearchable container");
    const old=G.stats.loot;
    action.fn();cancelAct();
    assert(!goods&&!box.srch&&G.stats.loot===old);
    action.fn();finish();assert(goodsLive());
    assert.equal(G.stats.loot,old+1);
    const it=box.inv[0],n=cnt(it.id);
    goodsTake(it,true);
    if(P.act)finish();
    assert.equal(cnt(it.id),n+1,"item transfer");
    goodsClear();searches++;
    return k
  }
  function dig(d,from,outside){
    const o=OB.find(o=>o.ruinCache===d+1),k=countryCell(o);
    assert(o.rev&&!o.dug&&o.inv?.length&&outside[k]);
    assert.equal(countryCell(ruinCache(d)),k);
    move(from);book(String(d),"cache");
    assert.equal(countryCell(G.ev.pin),k);
    delete G.ev.pin;journeyNav=null;
    ruinUncover(o);assert(!P.act,"remote excavation");
    const edge=[1,-1,MW,-MW].find(j=>outside[k+j]&&!solid(k+j));
    assert(edge);move(k+edge);
    P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);
    findCtx(k);
    const action=nearActions.find(a=>a.cell===k&&a.fn);
    assert(action,"no dig affordance");
    action.fn();assert(P.act);cancelAct();
    assert(!o.dug);
    ruinUncover(o);finish();
    assert(o.dug&&ruinCache(d).dug);digs++;
    goodsClear();
    const supplies=packI(o.inv);
    ruinUncover(o);
    assert(!P.act&&o.dug);
    assert.deepEqual(packI(o.inv),supplies);
    goodsClear()
  }
  function state(){
    return JSON.stringify([G.ev.ruins,G.ev.pin,BL.filter(b=>b.ruin),
      OB.filter(o=>o.ruinCache).map(o=>[o.ruinCache,countryCell(o),o.rev,o.dug,packI(o.inv)]),
      OB.filter(o=>BL[o.b]?.ruin).map(o=>[countryCell(o),o.t,o.remnant,o.srch,packI(o.inv||[])])])
  }
  function restore(v,expected,k,underground){
    loadGame(v);sessionStart(false);
    assert.equal(inCave(),underground);
    if(underground){
      assert(!ruinActive());caveLeave()
    }
    assert(ruinActive());
    assert.equal(state(),expected,"lost discoveries, shifted furniture or replaced loot");
    assert(OB[oid[k]].srch)
  }
  function checkWorld(i){
    assert.deepEqual([MW,MH,NT],landWide()?[LANDW,LANDH,LANDW*LANDH]:[200,196,39200]);
    assert(ruinActive()&&openCountry()&&countryActive());
    assert(!inCave()&&!roadCurrent());
    // The ruined districts have to be accessible *before* city entry.
    const from=countryCell(P),foot=flood(from,false),trailhead=countryCell(ruinDistricts()[0]);
    assert(foot[trailhead]);assert.equal(!!foot[I(47,47)],!G.ev.ward);
    pinDistricts(from,flood(trailhead,true));
    // The pieces of evidence are in the original walled market.
    if(G.ev.ward){
      const camp=G.ev.ward.camps[0],t=walledTowns[0],g=siegeGates(t)[camp.side];
      const k=wardCells(t,camp.side)[0],edge=k+g[2]+g[3]*MW;
      assert(foot[countryCell(camp)]&&foot[edge]);
      move(countryCell(camp));wardTake(camp);finish();
      move(edge);wardUse(k);assert(flood(from,false)[I(47,47)]);
      move(from)
    }
    const outside=flood(I(47,47),true);
    const scraps=OB.filter(o=>o.trace);
    assert.equal(scraps.length,3);
    for(const o of scraps){
      const k=countryCell(o),d=o.trace-1;
      assert.equal(o.t,"stall");
      const beside=[k+1,k-1,k+MW,k-MW].find(j=>outside[j]&&!st[j]);
      assert(beside);move(beside);findCtx(k);
      const a=nearActions.find(a=>a.cell===k&&a.lb.includes(RUIN_TRACES[d][0]));
      assert(a&&a.fn);a.fn();cancelAct();assert(!(G.ev.ruins.traces&1<<d));
      a.fn();finish();
      assert.equal(opened,String(d));
      assert(book(String(d)).includes(escH(RUIN_TRACES[d][1])));
      assert(!ruinCache(d))
    }
    assert.equal(G.ev.ruins.traces,7);move(from);

    const shops=BL.filter(b=>b.ruin);
    // Seed 535203442 used to leave the fruit tree hidden underneath a
    // cave chest as a second inventory object at the same coordinate.
    for(const [i,o] of OB.entries())assert.equal(oid[countryCell(o)],i,"stale object "+o.t+" at "+o.x+","+o.y);
    assert.equal(shops.length,12);assert.equal(BL.length,landWide()?61:32);
    assert.equal(new Set(shops.map(b=>b.type)).size,12);
    const caches=OB.filter(o=>o.ruinCache);
    assert.equal(caches.length,3);
    assert(caches.every(o=>!o.rev&&!o.dug));
    // Normal treasure notes must never bypass a district investigation.
    const ordinary=OB.filter(o=>o.t==="stash"&&!o.rev&&!o.ruinCache).length;
    for(let j=0;j<ordinary;j++)assert(revealStash("test"));
    assert(!revealStash("test")&&caches.every(o=>!o.rev));
    const boxes=[];
    // Vary the order to catch assumptions about the first or last clue.
    const order=RUIN_SITES.slice(i%12).concat(RUIN_SITES.slice(0,i%12));
    if((i/12|0)%2)order.reverse();
    for(const s of order){
      const b=shops.find(b=>b.type===s.id);
      assert(b&&b.plan&&BNAME[s.id]&&ruinDistricts()[s.d],s.id);
      boxes.push(inspect(s,b,foot,outside,from))
    }
    // A shop pin should stop at its doorstep, without pointing to the table.
    const b=shops[i%shops.length];
    move(from);book(b.type,b.type);
    const step=countryCell(G.ev.pin);
    assert(outside[step]&&[-1,1,-MW,MW].some(d=>bid[step+d]===b.id&&st[step+d]===DOOR));
    delete G.ev.pin;journeyNav=null;
    const k=take(boxes[0],foot);
    dig(i%3,from,outside);
    const p=ruinDistricts()[(i+1)%3];
    pinTo(p.x,p.y,p.n);
    const expected=state();
    saveGame();
    const v=hasSave();
    assert(!window.__svSaveErr&&v.g.ev.ruins&&v.st.length===NT);
    // Switch row strides before loading, as when selecting an older journey.
    sizeWorld({g:{ev:i%2?{}:{openCountry:true,halls:1,outskirts:1}}});
    assert.equal(MW,i%2?100:148);
    restore(v,expected,k,false);
    if(i%3===0){
      caveEnter(false);assert(inCave()&&!ruinActive());
      saveGame();restore(hasSave(),expected,k,true)
    }
  }
  const seeds=[0,1,2,420,4294967295,4260046087,535203442];
  for(let i=0;i<worlds;i++){
    const seed=seeds[i]??(Math.imul(i,0x9e3779b1)>>>0);
    setup={job:"scout",risk:["normal","hard","story"][i%3],trait:"plain",
      death:"legacy",view:i%2?"first":"quarter"};
    try{
      newGame(["d7","d40","inf"][i%3],seed);checkWorld(i)
    }catch(err){console.error("World",i,"seed",seed);throw err}
  }
  for(const ev of [{},{openCountry:true},{openCountry:true,outskirts:1},{openCountry:true,outskirts:1,halls:1}]){
    const start=genMap(420,{g:{ev}});
    assert.deepEqual([MW,MH],ev.openCountry?[148,144]:[100,100]);
    assert(BL.every(b=>!b.ruin));
    assert.equal(!!BL[start.home].plan,!!ev.halls)
  }
  console.log({worlds,routeSteps,entrances,reads,searches,digs})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
