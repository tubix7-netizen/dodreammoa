/* node survival/flight-smoke.cjs [number of seeds]
 * Use the public campaign entry, the actual saved format and both maps. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/game.js','utf8');
const disk=new Map(),shell={window:{},document:{getElementById(){return null}},assert,console,performance,
  setTimeout(){},clearTimeout(){},worlds:Number(process.argv[2]||18),
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
function exercise(){
  OPT.snd=0;OPT.tipDone=1;toast=say=hideScr=hud=()=>{};
  const places=new Set(),values=[],jobs=['scout','carpenter','medic','shepherd'];
  const snap=()=>[G.seed,P.x,P.y,P.eq.off?.id,P.eq.off?.c,!!P.lampOn,profile().job,profile().view,profile().playMode,inCave(),G.T];
  const stored=[];
  function fresh(seed,j){
    Math.random=mulberry((j+1)*41);
    const view=['quarter','first','third'][j%3];
    setup={job:jobs[j%4],trait:'plain',risk:['normal','story','hard'][j%3],death:'legacy',view,
      playMode:view==='quarter'?'adventure':'survival'};
    beginJourney('d40',seed);
    assert.equal(window.__svSaveErr,undefined);
    assert.equal(G.T,21*60);assert.equal(day(),1);assert.equal(clock24(),'21:00');
    assert(firstSolitude()&&!G.ev.journey&&G.ev.camp.crew.length===0);
    assert.equal(profile().view,view);
    assert.deepEqual(P.inv.map(i=>[i.id,i.n]),[['torch',1],['bread',1]]);
    assert.equal(P.eq.off,P.inv[0]);assert.equal(P.eq.off.c,100);assert(P.lampOn&&lightR()===8);
    const b=G.ev.flight,below=inCave(),home=b.home,surface=caveTop||{OB};
    assert.equal(!!b.below,below);
    assert.equal(bid[countryCell(P)],-1);assert(!hitsSolid(P.x,P.y,.32));assert.equal(st[countryCell(P)],0);
    const distance=below?hyp(caveMouth().x-home.x,caveMouth().y-home.y):hyp(home.x-P.x,home.y-P.y);
    assert(distance>=43,'too near home '+[seed,distance]);
    const closest=Math.min(...EN.map(e=>hyp(P.x-e.x,P.y-e.y)));
    assert(closest>=15,'spawn occupied '+[seed,closest]);
    assert(surface.OB.some(o=>o.b===G.home&&o.t==='chest'&&o.inv.some(it=>it.id==='skin')));
    const dest=below?FISH_STONE:home;
    const top=caveTop||{EN},mouth=caveMouth();
    assert(G.ev.cave.rural&&mouth.site&&!hamletAt(mouth.x,mouth.y)&&!townAt(mouth.x,mouth.y));
    assert(!walledTowns.some(t=>mouth.x>=t.x0-14&&mouth.x<=t.x1+14&&mouth.y>=t.y0-14&&mouth.y<=t.y1+14));
    const active=top.EN.filter(blackHorde).length;
    assert(active<=Math.ceil((active+b.rest.length)/4)&&!top.EN.some(e=>e.t==='runner'));
    if(below){
      assert(flightSealed()&&EN.length<=3&&EN.every(e=>e.t==='shade'));
      assert(top.EN.every(e=>hyp(mouth.x-e.x,mouth.y-e.y)>=FLIGHT_BUFFER));
      assert(journeyRoute(countryCell(P),countryCell(caveStairs()),false).length>=33,'short exit '+seed);
      assert(journeyRoute(countryCell(dest),countryCell(caveStairs()),false).length>=18)
    }
    const route=journeyRoute(countryCell(P),countryCell(dest),false);
    assert(route&&route.length>=(below?19:6),'unreachable '+[seed,b.site]);
    const loc=selectGoal(true);assert.equal(loc.x,dest.x);assert.equal(loc.y,dest.y);
    assert.equal(G.ev.trip.rows[0][1],(countryCell(P)+1)*(below?-1:1));
    trySleep();assert(!P.sleep);
    return [b.site,b.x,b.y,below,Math.round(distance),Math.floor(closest),route.length]
  }
  for(let i=0;i<worlds;i++){
    const seed=[420,7,5555,0,4294967295,1,2,3,4,5,6,8,9,10,11,12,13,14][i]??(Math.imul(i,0x9e3779b1)>>>0);
    const v=fresh(seed,i);places.add(v[0]);values.push(v);
    if(i<12)console.log(seed,v.join(' '));
    if(i<3)assert.deepEqual(fresh(seed,i+7).slice(0,4),v.slice(0,4));
    if(i<3||v[3]&&i<18){
      P.eq.off.c=27+i;lampToggle();const a=snap();saveGame();
      const sv=hasSave();assert(sv);
      loadGame(sv);sessionStart(false);assert.deepEqual(snap(),a);
      assert(!P.eq.off&&!heldOff());assert.equal(readyLight()?.c,27+i);
      if(inCave()){
        assert(caveDark());computeVis();
        assert(!visionLight.some(Boolean));assert(!VIS.includes(VST));
        const memory=seen.reduce((n,x)=>n+x,0);
        P.x+=.12;computeVis();assert.equal(seen.reduce((n,x)=>n+x,0),memory);
        const storedFire=readyLight();
        caveLightAction();assert(!caveDark());assert(visionLight[countryCell(P)]>.76);
        assert.equal(P.eq.off,storedFire);assert.equal(P.eq.off.c,27+i);
        P.eq.off.c=0;assert(caveDark());P.eq.off=null;assert(caveDark());
        const lamp=give('lamp',1);caveLightAction();assert.equal(P.eq.off,lamp);assert.equal(lightR(),6.5);
        const mouth=caveMouth();
        P.lampOn=false;caveLeave();assert(!caveDark());assert(!inCave());
        assert.equal(countryCell(P),countryCell(mouth));assert(EN.every(e=>hyp(e.x-P.x,e.y-P.y)>=15));
        assert(journeyRoute(countryCell(P),countryCell(G.ev.flight.home),false))
      }
    }
  }
  if(worlds>=18)assert(places.size>=4&&values.some(v=>v[3]));
  for(let n=1;n<=3;n++){
    slotActivate(n);fresh([420,7,5555][n-1],n-1);
    P.eq.off.c=31+8*n;P.lampOn=n!==2;stored[n]=snap();saveGame()
  }
  for(const n of [3,1,2,3]){
    slotActivate(n);loadGame(hasSave());sessionStart(false);assert.deepEqual(snap(),stored[n])
  }
  console.log('Flight OK',worlds,'seeds',places.size,'sites',values.filter(v=>v[3]).length,'underground. Darkness, supplies, routes and all three save slots passed.')
}
vm.createContext(shell);
vm.runInContext(source.replace('\nwindow.__sv=','\n('+exercise.toString()+')();\nwindow.__sv='),shell);
