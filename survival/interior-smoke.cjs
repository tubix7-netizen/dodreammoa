/* node survival/interior-smoke.cjs [world count]
   Exercise the real generator, navigation and save format in memory. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const saves = new Map();
const source = fs.readFileSync(path.join(__dirname, "game.js"), "utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const dom = {window: {}, document: {getElementById(){return null}}, performance, assert, console,
  localStorage: {getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
  setTimeout(){},clearTimeout(){}};
function tests(){
  showIntro=toast=say=()=>{};
  Math.random=mulberry(1219);
  OPT.snd=0;OPT.tipDone=1;
  setup={job:"scout",risk:"normal",trait:"plain",death:"legacy"};
  const stats={},town=b=>b.x0>TX0&&b.x1<TX1&&b.y0>TY0&&b.y1<TY1;
  let dirs;
  const pos=k=>"("+k%MW+","+(k/MW|0)+")";
  let buildings=0,rooms=0,items=0,hides=0,entrances=0;

  // Ignore diagonal shortcuts and never break windows or barricades.
  function flood(start,canVisit){
    const reached=new Uint8Array(NT),q=[start];
    reached[start]=1;
    for(let i=0;i<q.length;i++)for(const d of dirs){
      const k=q[i]+d;
      if(!reached[k]&&canVisit(k)){reached[k]=1;q.push(k)}
    }
    return reached
  }
  function inspectBuilding(b,outside,foot){
    const label=b.type+" #"+b.id+" ",floor=new Set(),objects=[],exits=[];
    const plan=b.plan;
    assert(plan?.name&&plan.rooms.length>=2,label+"missing floor plan");
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){
      const k=I(x,y),s=st[k];
      assert.equal(bid[k],b.id,label+"overlap at "+pos(k));
      assert.notEqual(fl[k],WATER,label+"river overlap at "+pos(k));
      const outward=x===b.x0?-1:x===b.x1?1:y===b.y0?-MW:y===b.y1?MW:0;
      if(!outward){
        if(s===DOORO)assert([1,MW].some(d=>!st[k-d]&&!st[k+d]),label+"blocked doorway "+pos(k));
        if(s===FURN)objects.push(k);
        else if(journeyPass(k,false))floor.add(k);
        else assert.equal(s,WALL,label+"obstruction "+pos(k));
        continue
      }
      if(s===WALL)continue;
      assert(isDoorish(s),label+"broken perimeter "+pos(k));
      assert(outside[k+outward],label+"no street access "+pos(k));
      assert.equal(st[k-outward],0,label+"blocked inside "+pos(k));
      if(s===DOOR||s===DOORO)exits.push(k)
    }
    assert(exits.length>=2,label+"missing second entrance");
    entrances+=exits.length;
    const start=floor.values().next().value;
    assert(start!==undefined,label+"no floor");
    // The routes between rooms must remain inside, even if the building
    // has several doors opening onto different streets.
    const inside=flood(start,k=>floor.has(k));
    for(const k of floor)assert(inside[k],label+"isolated floor "+pos(k));
    if(b.safe||exits.some(k=>journeyPass(k,false)))
      assert(foot[start],label+"inaccessible from spawn");
    else assert(exits.some(k=>journeyPass(k,true)),label+"sealed even with a key");

    const occupied=new Set();
    for(const room of plan.rooms){
      const {n,kind,x0,y0,x1,y1}=room;
      assert(n&&kind&&[x0,y0,x1,y1].every(Number.isInteger),label+"bad room");
      assert(x0>b.x0&&x1<b.x1&&y0>b.y0&&y1<b.y1,label+n+" outside building");
      let free=0;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const k=I(x,y);
        assert(!occupied.has(k),label+n+" overlaps another room at "+pos(k));
        occupied.add(k);
        assert.equal(houseRoomAt(b,x,y),room,label+n+" lookup "+pos(k));
        if(inside[k]&&!isDoorish(st[k]))free++
      }
      assert(free,label+n+" has no standing room");
      rooms++
    }
    for(const k of objects){
      const o=OB[oid[k]];
      assert(o&&o.b===b.id&&countryCell(o)===k,label+"bad object at "+pos(k));
      assert(occupied.has(k),label+"furniture outside named rooms "+pos(k));
      const stand=dirs.map(d=>k+d).find(j=>inside[j]&&!isDoorish(st[j]));
      assert(stand!==undefined,label+o.t+" cannot be reached at "+pos(k));
      const {x,y}=P;
      P.x=stand%MW+.5;P.y=(stand/MW|0)+.5;
      assert(lootReach(o.x+.5,o.y+.5,1.75),label+"blocked interaction "+pos(k));
      const hide=o.t==="bed"||closet(o);
      if(hide){assert(hideReach(o),label+"cannot hide at "+pos(k));hides++}
      P.x=x;P.y=y;
      if(hide&&b.id===G.home)assert(coverRoute(o),label+"no hiding route "+pos(k));
      items++
    }
    buildings++;
    const a=stats[b.type]??={plans:new Set(),n:0,area:0,min:Infinity,max:0};
    a.plans.add(plan.name);a.n++;a.area+=floor.size;
    a.min=Math.min(a.min,floor.size);a.max=Math.max(a.max,floor.size)
  }
  function checkPlan(){
    const get=$s,show=layer,map=openMap,prior=PANEL;
    const notes={svdwnote:{},svdwname:{}},known=seen.slice(),pin=G.ev.pin;
    let panel,markup;
    try{
      $s=id=>id==="svdw"?panel:notes[id];
      layer=(type,html)=>{
        PANEL=type;markup=html;
        panel={querySelectorAll(){return []},querySelector(){return {}}}
      };
      openMap=()=>{PANEL="map"};
      seen.fill(0);
      const home=BL[G.home];
      assert(dwellingLink().includes("dwPlan"));
      expeditionAct("dwPlan",String(G.home));
      assert.equal(PANEL,"dwPlan");
      assert.equal(panel.dw.known.size,12*11);
      const tiles=Array.from(panel.dw.known.values());
      const hide=tiles.find(t=>t.hide&&Math.abs((P.x|0)-t.x)+Math.abs((P.y|0)-t.y)>1);
      assert(hide&&tiles.filter(t=>t.exit).length===2);
      expeditionAct("dwPick",String(hide.k));
      expeditionAct("dwPin");
      const dest=countryCell(G.ev.pin);
      assert(dirs.includes(dest-hide.k)&&bid[dest]===G.home&&!solid(dest));
      for(const b of BL.filter(b=>b.type==="house")){
        assert(!dwellingKnown(b));
        seen[I(b.x0,b.y0)]=1;
        assert(!dwellingKnown(b),"one exterior corner should not reveal a home");
        const floor=bid.findIndex((id,k)=>id===b.id&&!st[k]);
        seen[floor]=1;
        expeditionAct("dwPlan",String(b.id));
        assert.equal(panel.dw.known.size,2);
        assert(markup.includes("dw-fog")&&!markup.includes('data-i="'+(floor+1)+'"'));
        expeditionAct("dwPick",String(floor+1));
        assert.equal(panel.dw.choice.k,floor,"unexplored room was selectable")
      }
      assert(atlasList().includes('data-a="dwPlan"'))
    }finally{
      $s=get;layer=show;openMap=map;PANEL=prior;seen.set(known);G.ev.pin=pin
    }
  }
  function inspectWorld(){
    dirs=[1,-1,MW,-MW];
    const spawn=countryCell(P),home=BL[G.home];
    assert.equal(G.ev.halls,1);
    assert(!st[spawn]&&!hitsSolid(P.x,P.y,.238)&&bid[spawn]===home.id&&!town(home));
    assert(EN.every(e=>!hitsSolid(e.x,e.y,ET[e.t].r)),"enemy inside an obstacle");
    // Establish exterior reachability first, then take a real key for
    // each city. Keep the original street & interior checks behind the gates.
    if(G.ev.ward){
      const early=flood(spawn,k=>journeyPass(k,false)),{x,y}=P;
      for(const camp of G.ev.ward.camps){
        const t=walledTowns[camp.town],g=siegeGates(t)[camp.side];
        const k=wardCells(t,camp.side)[0],edge=k+g[2]+g[3]*MW;
        assert(!early[I(t.cx,t.cy)]&&early[countryCell(camp)]&&early[edge]);
        P.x=camp.x;P.y=camp.y;wardTake(camp);
        const act=P.act;assert(act);P.act=null;act.fn();
        P.x=edge%MW+.5;P.y=(edge/MW|0)+.5;
        wardUse(k);assert.equal(st[k],GATEO)
      }
      P.x=x;P.y=y
    }
    const foot=flood(spawn,k=>journeyPass(k,false));
    assert(!G.ev.journey);const due=G.ev.journeyDay;G.ev.journeyDay=0;journeyStart(false);
    assert(foot[I(47,47)]&&journeyPath().length,"no path from spawn to town or first quest");G.ev.journeyDay=due;
    const outside=flood(I(47,47),k=>bid[k]<0&&journeyPass(k,false));
    const blocks=BL.filter(town);
    assert.equal(blocks.length,14);
    const houses=blocks.filter(b=>b.type==="house");
    assert.equal(new Set(houses.map(b=>b.plan.name)).size,7,"missing house layout in town");
    assert.equal(new Set(BL.filter(b=>b.type==="farm").map(b=>b.plan.name)).size,3);
    assert.equal(home.plan.rooms.length,5);
    for(const a of blocks)for(const b of blocks)if(a.id<b.id){
      const gap=Math.max(a.x0-b.x1,b.x0-a.x1,a.y0-b.y1,b.y0-a.y1)-1;
      assert(gap>=3,"narrow street between "+a.id+" and "+b.id)
    }
    for(let i=TX0+1;i<TX1;i++)for(const j of [22,46,47,48,49,74])
      assert(outside[I(i,j)]&&outside[I(j,i)],"blocked main avenue or ring "+i+","+j);
    for(const b of BL)inspectBuilding(b,outside,foot);
    for(const [i,o] of OB.entries())if(o.b!=null){
      const k=countryCell(o);
      assert(st[k]===FURN&&bid[k]===o.b&&oid[k]===i,"misplaced "+o.t+" "+pos(k))
    }
    for(const type of ["bed","shelf","chest","oven","jar","mill"])
      assert(OB.some(o=>o.b===home.id&&o.t===type),"missing home "+type);
    for(const [tag,id] of Object.entries({towerA:"helm",towerB:"shield",smithy:"breast",
        synagogue:"sword",inn:"belt",shep:"shoes",fisher:"net",carpenter:"saw"}))
      assert(OB.some(o=>BL[o.b]?.tag===tag&&o.inv?.some(item=>item.id===id)),"missing "+tag+" "+id);
    const basket=OB.find(o=>o.basket);
    assert(basket&&dirs.some(d=>outside[countryCell(basket)+d]),"unreachable rain basket");
    const c=codexState(),j=G.ev.journey,hatches=passageSites();
    assert.equal(new Set([c.home,...c.sites].map(p=>bid[countryCell(p)])).size,4);
    assert.equal(hatches.length,3);
    for(const p of [c.home,...c.sites,j.base,j.npc,caveMouth(),harbourSpot(),...hatches]){
      const k=countryCell(p);
      assert(foot[k]&&!solid(k),"unreachable objective "+pos(k))
    }
    assert.equal(bid[countryCell(j.base)],home.id);
    for(const [id,p] of hatches.entries()){
      const k=countryCell(p),b=BL[bid[k]];
      assert(p.id===id&&!st[k]&&oid[k]<0&&passageReserved(k),"bad hatch "+pos(k));
      assert(id===0?b===home:id===1?town(b)&&b.type!=="tower":b.type==="fisher")
    }
  }
  function saveRoundTrip(underground){
    if(!underground){
      // A fresh regeneration alone should not pass this check. Close and
      // damage an interior door, then verify its saved state on both maps.
      const door=st.findIndex((s,k)=>s===DOORO&&bid[k]===G.home&&k!==countryCell(P));
      assert(door>=0,"no closable door inside the home");
      st[door]=DOOR;shp[door]--
    }
    const arrays=()=>({fl,st,bid,oid,lck,shp,bhp});
    const geometry=()=>JSON.stringify([BL,OB.map(o=>[o.t,o.b,o.x,o.y]),G.home,G.ev.cellars]);
    const before=geometry(),copy=Object.entries(arrays()).map(([key,a])=>[key,a.slice()]);
    if(underground)caveEnter(false,passageTarget(0));
    const at=countryCell(P);
    saveGame();const sv=hasSave();
    assert.equal(sv.g.ev.halls,1);loadGame(sv);sessionStart(false);
    assert.equal(countryCell(P),at);
    if(underground){
      assert(inCave());
      const reachable=flood(at,k=>journeyPass(k,false));
      for(const p of passageSites())assert(reachable[countryCell(p)],"isolated cave hatch");
      caveLeave(passageTarget(2));
      assert.equal(countryCell(P),countryCell(passageHere(2)))
    }
    assert(before===geometry(),"building, furniture or hatch changed on reload");
    const now=arrays();
    for(const [key,a] of copy){
      const diff=a.findIndex((v,k)=>v!==now[key][k]);
      assert.equal(diff,-1,key+" changed on reload at "+pos(diff))
    }
  }
  // Include the old, narrow shepherd's path between the river and the trees.
  const seeds=new Set([0,1,2,420,4294967295,4260046087]);
  for(let i=5;seeds.size<worlds;i++)seeds.add(Math.imul(i,0x9e3779b1)>>>0);
  for(const [i,seed] of Array.from(seeds).slice(0,worlds).entries()){
    try{
      newGame(["d7","d40","inf"][i%3],seed);
      assert.equal(G.seed,seed);inspectWorld();checkPlan();saveRoundTrip(false);
      if(i%8===0)saveRoundTrip(true)
    }catch(e){console.error("World",i,"seed",seed);throw e}
  }
  // Old worlds omit the floor-plan version. They must not grow new walls
  // under saved furniture or change their original map stride.
  for(const ev of [{},{openCountry:true},{openCountry:true,outskirts:1}]){
    const start=genMap(420,{g:{ev}});
    assert.equal(MW,ev.openCountry?148:100);
    assert(BL.every(b=>!b.plan));
    const home=BL[start.home];
    assert.equal(town(home),!ev.outskirts);
    if(ev.openCountry)assert(home.x1-home.x0===6&&home.y1-home.y0===6)
  }
  const rows=Object.entries(stats).map(([type,a])=>({type,plans:a.plans.size,count:a.n,
    min:a.min,mean:+(a.area/a.n).toFixed(1),max:a.max}));
  console.table(rows);
  // Minimum clear areas after furniture, measured inside the outer walls.
  // Previously the home had 19 tiles, houses averaged 18 and farms had 13–14.
  for(const [type,min] of Object.entries({home:50,house:28,farm:26,fisher:20,shep:20,
      inn:24,tower:26,smithy:30,carpenter:30,granary:28,synagogue:32}))
    assert(stats[type]?.min>=min,type+" has less than "+min+" tiles of usable floor");
  assert(stats.house.area/stats.house.n>=36,"average house floor should at least double");
  if(worlds>=24)assert(stats.home.plans.size>=3,"missing home layout");
  console.log({worlds,buildings,rooms,entrances,items,hides})
}
dom.worlds=Number(process.argv[2]??24);
assert(Number.isSafeInteger(dom.worlds)&&dom.worlds>0,"provide a positive world count");
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
