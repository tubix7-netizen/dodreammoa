'use strict';
// The far country: a home in an outlying hamlet, three walled towns with a
// garrison at every gate, goods worth the danger, daily scenes near home,
// house searches that find the hamlet, and older journeys kept as they were.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8'),saves=new Map();
let now=1000;
const shell={window:{},document:{getElementById(){return null}},console,performance:{now:()=>now},setTimeout(){},clearTimeout(){},assert,
  worlds:Number(process.argv[2]??9),
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;
  const start=(seed,risk)=>{setup={job:'scout',risk:risk||'normal',trait:'plain',death:'legacy',view:'quarter'};newGame('d40',seed);STATE='play'};
  const mid=b=>[(b.x0+b.x1+1)/2,(b.y0+b.y1+1)/2];
  const fill=(from,open)=>{
    const got=new Uint8Array(NT),q=[from];got[from]=1;
    while(q.length){const k=q.pop(),x=k%MW,y=k/MW|0;for(let j=0;j<4;j++){const u=x+D8[j][0],v=y+D8[j][1],n=I(u,v);if(!inb(u,v)||got[n]||!open(n))continue;got[n]=1;q.push(n)}}
    return got
  };
  const homes=new Set(),count={sites:0,men:0};
  for(let i=0;i<worlds;i++){
    const seed=[420,7,5555,0,4294967295][i]??(Math.imul(i,0x9e3779b1)>>>0),label='seed '+seed+' ';
    start(seed,['normal','hard','story'][i%3]);
    assert.deepEqual([MW,MH,G.ev.land],[LANDW,LANDH,2]);assert(landWide()&&openCountry());
    assert.equal(walledTowns.length,3);
    const home=BL[G.home],hub=landHub(),[hx,hy]=mid(home);homes.add(hub.id);
    assert.equal(hamletAt(hx,hy),hub,label+'home is in its hamlet');assert(!townAt(hx,hy));
    // Far from every wall, and from the old square most of all.
    for(const t of walledTowns)assert(hyp(t.cx-hx,t.cy-hy)>85,label+t.id+' is far');
    assert(hyp(47-hx,47-hy)>170);
    // Nothing of value is shut away: every building and gate can be walked to.
    const got=fill(countryCell(P),k=>journeyPass(k,true));
    for(const b of BL){const r=journeyRoom(b);assert(r&&got[I(r.x|0,r.y|0)],label+b.type+' '+b.id+' cannot be reached')}
    for(const t of walledTowns){
      let wall=0,gap=0,gates=0;
      for(let x=t.x0;x<=t.x1;x++)for(let y=t.y0;y<=t.y1;y++){
        if(x!==t.x0&&x!==t.x1&&y!==t.y0&&y!==t.y1)continue;
        const s=st[I(x,y)];if(s===TWALL)wall++;else if(s===GATE||s===GATEO)gates++;else gap++
      }
      assert.equal(gates,8,label+t.id+' gates');assert.equal(gap,0,label+t.id+' sealed perimeter');assert(wall>120);
      for(let side=0;side<4;side++)for(const k of wardCells(t,side))assert(st[k]===GATE&&lck[k]===CITY_LOCK);
      for(let side=0;side<4;side++){
        const g=townGate(side,{town:walledTowns.indexOf(t)});
        assert(isDoorish(st[I(g.x|0,g.y|0)])||[1,-1,MW,-MW].some(d=>isDoorish(st[I(g.x|0,g.y|0)+d])),label+t.id+' gate '+side)
      }
      assert(EN.some(e=>e.post&&roman(e)&&hyp(e.x-t.cx-.5,e.y-t.cy-.5)<9),label+t.id+' square is watched')
    }
    // Garrisons stand at the walls. The hamlets have none.
    const tier=['story','normal','hard'].indexOf(challenge()),inside=EN.filter(e=>townAt(e.x,e.y)).length;
    const guards=EN.filter(e=>e.post<=-200&&e.post>-212);
    assert(guards.length>=[9,12,18][tier],label+'gate guards '+guards.length);
    assert(guards.every(roman));count.men+=guards.length;
    assert(inside>EN.length*.4,label+'the towns are full '+inside);
    assert(!EN.some(e=>e.post&&hamletAt(e.x,e.y)));
    assert(!EN.some(e=>hyp(e.x-P.x,e.y-P.y)<24),label+'a quiet first morning');
    // Bronze and linen come out of the towns only.
    const rich={bronze:0,linen:0};
    for(const o of OB)for(const it of o.inv||[])if(rich[it.id]!=null){
      rich[it.id]+=it.n;const at=BL[o.b]?mid(BL[o.b]):[o.x,o.y];
      assert(townAt(at[0],at[1]),label+it.id+' outside the walls in '+(BL[o.b]||o).type)
    }
    assert(rich.bronze>=4&&rich.linen>=4,label+JSON.stringify(rich));
    const load=type=>{const bs=BL.filter(type),n=OB.filter(o=>bs.some(b=>b.id===o.b)).reduce((s,o)=>s+(o.inv||[]).reduce((a,it)=>a+it.n,0),0);return n/bs.length};
    assert(load(b=>b.type==='warehouse'||b.type==='armory')>3*load(b=>b.type==='house'&&hamletAt(b.x0,b.y0)),label+'a town store is worth the walk');
    // Water, a fire ring and a beast are close to home.
    assert(OB.some(o=>o.t==='well'&&hyp(o.x-hx,o.y-hy)<30));
    assert(hyp(mountAnimal().x-hx,mountAnimal().y-hy)<60,label+'the donkey is a neighbour');
    // Every caller and small scene waits within a short walk.
    EN.length=0;
    for(const a of streetScenes.concat(errandList)){
      const e={id:a.id,seed:seed+i,start:G.T,end:G.T+500,stage:0,rank:1},p=errandFind(e,a.at);
      assert(p,label+a.id+' has no place');
      assert(hyp(p.x-hub.x,p.y-hub.y)<72,label+a.id+' is too far');count.sites++;
      const d=chronicleDef(a.id);
      if(/마을/.test(p.at))assert(!/광장|[동서남북]문|망대/.test(d.hint+d.name),a.id+' '+d.name+d.hint)
    }
    for(const id of ['forge','care','harvest','pulse']){
      const e={id,seed,start:G.T,end:G.T+300};townStart(e);
      assert(e.point&&hyp(e.point.x-hub.x,e.point.y-hub.y)<72,label+id);assert(chronicleDef(id).hint)
    }
    // Saved and loaded without moving a stone.
    const before=[Array.from(st),Array.from(fl),BL.length,OB.length].join();
    saveGame();assert(!window.__svSaveErr);loadGame(hasSave());sessionStart(false);
    assert.equal([Array.from(st),Array.from(fl),BL.length,OB.length].join(),before,label+'round trip');
    assert.equal(landHub(),hub)
  }
  assert(homes.size>=2,'homes in different hamlets');

  // A house search musters outside the hamlet and reaches the front rooms.
  start(420,'hard');EN=[];NZ=[];
  const plan=chroniclePlan(G.seed,40).active,ev=G.ev.chronicle.active={...plan};
  assert.equal(ev.id,'search');G.T=ev.start;G.lh=G.T/60|0;raidStart(ev,ev.rank);
  const men=EN.filter(e=>e.raid),hub=landHub();
  assert(men.length>=4,'a search party of '+men.length);
  assert(men.every(e=>hyp(e.x-hub.x,e.y-hub.y)<45));
  const teams=ev.raid.teams.filter(t=>t&&t.route.length);
  assert(teams.some(t=>t.route.some(s=>s.building===G.home)));
  assert(teams.every(t=>t.route.every(s=>hamletAt(BL[s.building].x0+1,BL[s.building].y0+1)===hub)));
  let reached=0;
  for(let n=0;n<1400&&!reached;n++){G.T+=.05*GMS;raidTick(ev,.05,.05*GMS);for(const e of EN)raidMarch(e,.05);separate();reached=teams.filter(t=>t.wait||t.at>0).length}
  assert(reached,'the party never arrived');raidEnd(ev);

  // Town incidents belong to the nearest town.
  start(7);P.x=250.5;P.y=70.5;
  const horn={id:'horn',seed:3,start:G.T,end:G.T+100};townStart(horn);assert.equal(eventTown(horn).id,'sea');assert(townAt(horn.point.x,horn.point.y));
  P.x=100.5;P.y=224.5;const toll={id:'toll',seed:3,start:G.T,end:G.T+100};townStart(toll);assert.equal(eventTown(toll).id,'fort');assert.match(townQuiet(toll),/산성 요새/);

  // The sea opens to the edge of the world. It holds fish, not drinking water.
  start(420);
  for(let y=6;y<MH-6;y++){const k=I(MW-1,y);assert(fl[k]===WATER&&!st[k]&&seaAt(k)&&solid(k),'open horizon at '+y)}
  const shore=(()=>{for(let y=140;y<170;y++)for(let x=256;x<MW-1;x++)if(fl[I(x+1,y)]===WATER&&freeTile(x,y)&&!oid[I(x,y)]>=0)return [x,y]})();
  P.x=shore[0]+.5;P.y=shore[1]+.5;P.inv=[];give('skin',1,{c:0});
  assert(!provisionSource(I(shore[0]+1,shore[1])));assert(!nearWater());
  // Bronze and linen are worked by hand, after the plain ways.
  for(const [name,item] of [['청동 못','nails'],['청동 촉 화살','arrow'],['청동 도끼','axe'],['세마포 붕대','obandage'],['세마포 배낭','pack']]){
    const r=RC.find(r=>r.lb===name);assert(r&&r.id===item);assert(RC.findIndex(q=>q.id===item)<=RC.indexOf(r))
  }
  start(420);P.inv=[];P.eq={};EN=[];give('hammer',1);give('bronze',1);
  craft(RC.find(r=>r.lb==='청동 못'));assert(P.act);const job=P.act;P.act=null;job.fn();
  assert.equal(cnt('nails'),12);assert.equal(cnt('bronze'),0);

  // An older journey keeps its own country, home and gates.
  LAND=1;start(420);saveGame();const old=hasSave(),at=[P.x,P.y,G.home,BL.length].join();
  assert.equal(old.g.ev.land,undefined);LAND=2;start(7);assert.equal(MW,LANDW);
  loadGame(old);sessionStart(false);
  assert.deepEqual([MW,MH],[200,196]);assert(!landWide());assert.equal(walledTowns.length,1);
  assert.equal([P.x,P.y,G.home,BL.length].join(),at);
  assert.equal(chronicleDef('ebread').hint.slice(0,2),'광장');
  assert.deepEqual(townGate(0),{x:47.5,y:20.5});assert.deepEqual(townGate(2),{x:48.5,y:76.5});
  console.log('Far country passed.',{worlds,homes:[...homes].join(' '),sites:count.sites,guards:count.men})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
