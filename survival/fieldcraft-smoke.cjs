// node survival/fieldcraft-smoke.cjs [seeds]
// Exercise the public journey, real save format and real contact timing.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(__dirname+"/game.js","utf8"),disk=new Map();
const shell={window:{},document:{hidden:false,getElementById(){return null}},console,assert,performance,
  worlds:Math.max(3,Number(process.argv[2])||7),setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
function exercise(){
  const sounds=[],messages=[];
  hideScr=hud=say=showIntro=()=>{};toast=t=>messages.push(t);sfx=sfxAt=()=>{};
  const realFoley=foleyPlay;
  foleyPlay=function(n,x,y){sounds.push([n,x,y]);return realFoley.apply(this,arguments)};
  const tick=(n,dt=.04)=>{for(let i=0;i<n;i++){G.T+=GMS*dt;updPlayer(dt,GMS*dt);knotTick(dt)}};
  const arrive=(p,dx=0,dy=0)=>{
    P.x=p.x+dx;P.y=p.y+dy;P.fa=dx||dy?Math.atan2(-dy,-dx):0;
    P.sneak=P.running=false;P.kvx=P.kvy=P.mv=0;P.atkT=P.swing=P.shoveT=P.shoveCd=P.hurtT=0;
    P.act=P.strike=P.queueStrike=null;P.sta=P.ene=100;
    PANEL=SHOT=walkTarget=null;ATKH=false;computeVis();findCtx()
  };
  const reload=()=>{saveGame();assert(!window.__svSaveErr);loadGame(hasSave());sessionStart(false);PANEL=null;STATE="play"};
  function fresh(seed,view="first",risk="normal"){
    Math.random=mulberry(4710);stillView={matches:false};OPT.tipDone=1;OPT.snd=0;OPT.dread=1;
    setup={job:"scout",risk,trait:"plain",death:"legacy",view,playMode:view==="quarter"?"adventure":"survival"};
    beginJourney("d40",seed);PANEL=null;assert(!window.__svSaveErr);assert(!G.ev.courier&&!courierBag());
  }
  for(let j=0;j<worlds;j++){
    const seed=[7,5555,14,9,420,0,4294967295][j]??(Math.imul(j,0x9e3779b1)>>>0);
    fresh(seed,["first","third","quarter"][j%3],["normal","story","hard"][j%3]);
    assert.deepEqual(P.inv.map(it=>it.id),["torch","bread"]);
    if(inCave()){assert.equal(EN.length,0);caveLeave()}
    const at=G.ev.flight,home=countryCell(at.home),w=G.ev.ward;
    for(const p of [P,caveMouth()]){
      assert(lonelyGround(p.x,p.y),"poor start "+seed);
      assert(!EN.some(e=>hyp(e.x-p.x,e.y-p.y)<40),"patrol by start "+seed)
    }
    const path=journeyRoute(countryCell(P),home,false);
    assert(path&&path.length>=65);
    assert(!path.some(p=>wallDistance(p.x,p.y)<30||EN.some(e=>hyp(e.x-p.x,e.y-p.y)<24)));
    assert.equal(w.knots.filter(Boolean).length,5);assert.equal(w.camps.filter(Boolean).length,3);
    for(const c of w.camps)assert(!townAt(c.x,c.y)&&journeyRoute(home,countryCell(c),false));
    assert.equal(w.jars.filter(Boolean).length,4,"alarm missing "+seed);
    for(const p of w.jars)assert(journeyRoute(home,countryCell(p),false));
    assert.equal(new Set([...w.camps,...w.knots,...w.jars].map(countryCell)).size,12);
    assert(w.knots.every((p,i)=>journeyRoute(home,countryCell(p),i>=3)));
    for(const p of w.knots.slice(0,2))assert(path.some(q=>countryCell(q)===countryCell(p)));
    for(const t of walledTowns)for(let d=0;d<4;d++)for(const k of wardCells(t,d)){
      assert(wardGate(k));assert.equal(ecost(k),-1);assert(!journeyPass(k,false))
    }
    // The first simulation frame can add a night patrol or a treasure
    // guard even if the initial population was clear on both maps.
    for(let frame=0;frame<20;frame++)update(.05);
    assert(!EN.some(e=>e.watch||e.s==="chase"||hyp(e.x-P.x,e.y-P.y)<40),"early encounter "+seed);
    if(j===0)reload();
    assert(!G.ev.courier);G.T=2*DAYMIN+539;courierTick();assert(!G.ev.courier);
    G.T++;courierTick();assert(courierBag());const p=G.ev.courier;courierTick();assert.equal(p,G.ev.courier)
  }
  console.log("Remote starts, paths, three outside camps and day-three dispatch passed in",worlds,"seeds");
  // A lone house next to this cave used to put a soldier 16 m from
  // the stairs, and automatic guards could ambush the homeward path.
  fresh(5555);assert(inCave());G.T+=45;caveLeave();
  const nearHouse=watchDistrict(),flee=G.ev.flight;
  assert(nearHouse&&nearHouse.id!==G.home);
  const treasure=Object.values(keyState().at)[0];
  treasure[0]=P.x+16;treasure[1]=P.y;treasure[4]=0;
  for(let i=0;i<45;i++)update(.05);
  assert.equal(treasure[4],0);assert(!EN.some(e=>e.watch||hyp(e.x-P.x,e.y-P.y)<40));
  G.ev.pin={x:P.x,y:P.y};arrive(flee.home);nightWatchTick();
  assert(flee.arrived&&EN.some(e=>e.watch&&e.watch.b===G.home),"home patrol missing with map pin");
  treasure[0]=P.x+16;treasure[1]=P.y;keyTick(1);
  assert.equal(treasure[4],0);
  G.T=DAYMIN+360;keyTick(1);assert.equal(treasure[4],1);
  console.log("Quiet emergence, pinned arrival, home patrol and dawn treasure guards passed");
  // Close the app in a catacomb. A new JS session has no surface story
  // index until the player comes up. Also exercise the older, shorter
  // rural exit and a suspended watch carried over from that build.
  fresh(5555);assert(inCave()&&flightBreathingRoom());
  const old=hasSave(),xy=[P.x,P.y],rest=G.ev.flight.rest.length;
  delete old.g.ev.ward;
  old.g.ev.cave.mouth={x:85.5,y:242.5};
  old.g.ev.cave.rural=1;
  taleEye.owner=null;delete taleEye.leads;
  loadGame(old);sessionStart(false);PANEL=null;
  assert(inCave()&&flightBreathingRoom());assert.deepEqual([P.x,P.y],xy);
  assert(lonelyGround(caveMouth().x,caveMouth().y));caveLeave();
  assert(taleEye.owner===G&&taleEye.leads&&flightBreathingRoom());
  assert(!EN.some(e=>hyp(e.x-P.x,e.y-P.y)<40));
  assert(G.ev.flight.rest.length>=rest&&G.ev.ward.knots.length===5);
  const firstExit=countryCell(P);reload();assert.equal(firstExit,countryCell(P));
  console.log("Cold underground resume, previous rural exit, suspended patrols and surface clues passed");
  fresh(7);
  const camp=i=>G.ev.ward.camps[i],knot=i=>G.ev.ward.knots[i];
  EN=[];NZ=[];
  arrive(knot(0));assert(CTX[0].wardProp);pressNearby(0);tick(1);cancelAct();tick(18);assert(!cnt("sling"));
  const rewards=[],prevSfx=sfx;sfx=function(k){rewards.push(k)};
  G.ev.joy={};P.fear=35;pressNearby(0);tick(21);
  const beforeKit=P.fear;joyTick();sfx=prevSfx;
  assert(G.ev.joy.sling&&P.fear===Math.max(0,beforeKit-8));
  assert(!rewards.includes("lvl")&&!rewards.includes("holy"));
  assert.equal(P.eq.main.id,"sling");assert.equal(cnt("stone"),5);assert.equal(cnt("stick"),1);assert(torchBurns());
  assert(knotKnown(knot(1))&&!knotKnown(knot(2)));reload();assert.equal(cnt("stone"),5);assert(knot(0).open);
  arrive(knot(0));wardVisit(knot(0));assert(!P.act);
  function outer(n){
    const p=knot(n);arrive(p);wardVisit(p);tick(26);
    assert(p.taken&&!p.open&&!P.act,JSON.stringify([n,p,invW(),capW(),messages.slice(-3),P.act?.lb,window.__svErr]));assert(!window.__svErr)
  }
  function inner(n){
    const p=knot(n);arrive(p);wardVisit(p);assert(P.act.pry===p);
    tick(122);assert(knotSkill(n));assert(!window.__svErr)
  }
  outer(1);const before=shotPace(),held=cnt("stone");
  assert(knotKnown(knot(2)));wardVisit(knot(1));NZ=[];sounds.length=0;
  tick(42);assert(sounds.some(s=>s[0]==="hollow"));assert(NZ.some(n=>n.rummage));
  IN.kx=1;tick(1);IN.kx=0;assert(!P.act);assert.equal(cnt("stone"),held);
  reload();assert(knot(1).taken&&!knotSkill(1));inner(1);
  assert.equal(cnt("stone"),held);assert(Math.abs(shotPace()/before-.8)<1e-6);
  for(let j=2;j<=4;j++){outer(j);inner(j)}
  reload();assert([1,2,3,4].every(knotSkill));assert(cnt("axe"));
  console.log("Five finds, interruption, retained supplies, all four techniques and save passed");
  EN=[];NZ=[];arrive(camp(0));P.sneak=true;wardVisit(camp(0));assert(P.act.quiet);
  tick(2);assert(NZ[0][2]<3);cancelAct();assert(!G.ev.ward.keys[0]);
  wardVisit(camp(0));tick(99);assert(G.ev.ward.keys[0]&&!window.__svErr);
  function door(i,d){
    const t=walledTowns[i],k=wardCells(t,d)[0],x=k%MW+.5,y=(k/MW|0)+.5;
    const dir=siegeGates(t)[d];arrive({x,y},dir[2],dir[3]);
    return wardGate(k)
  }
  let g=door(0,2);assert(wardClose(g));findCtx(g.k);assert(CTX[0].ward);pressNearby(0);
  assert(g.pair.every(k=>!lck[k]&&st[k]===GATEO));
  doorF(g.k)();assert(g.pair.every(k=>st[k]===GATE));doorF(g.k)();
  assert(g.pair.every(k=>st[k]===GATEO));reload();assert(G.ev.ward.keys[0]&&wardAvailable(0));
  g=door(1,2);assert(!wardAvailable(1));hitStruct(g.k,1e4);assert(wardGate(g.k));
  P.eq.main=P.inv.find(it=>it.id==="stick");assert(!wardTool());wardStrike(g);assert(!P.strike);
  var soldier=spawnE("legion",P.x,P.y+1.04,"chase");
  P.fa=Math.PI/2;computeVis();shove(null,null,true);
  let dropped=G.ev.ward.drops[1];
  assert(soldier.fall>0&&dropped&&!G.ev.ward.keys[1]);
  wardDrop(soldier);assert.equal(G.ev.ward.drops[1],dropped);
  tick(38);reload();dropped=G.ev.ward.drops[1];assert(dropped);
  EN=[];arrive(dropped);findCtx();assert(CTX[0].lb.includes("열쇠"));pressNearby(0);tick(9);
  assert(!G.ev.ward.drops[1]&&G.ev.ward.keys[1]&&!G.ev.ward.keys[2]);g=door(1,1);wardUse(g.k);
  assert(g.pair.every(k=>st[k]===GATEO));
  for(const [i,id,hits] of [[0,"hammer",4],[1,"axe",3],[2,"mattock",2],[3,"ironaxe",2]]){
    g=door(2,i);P.eq.main=give(id,1);const tool=P.eq.main,c=tool.c;
    wardStrike(g);assert(P.strike&&P.strike.gate===g);
    P.eq.main=null;tick(35);assert.equal(shp[g.k],320);P.eq.main=tool;
    for(let n=0;n<hits;n++){
      if(n===0)combatPress(true,"mouse");else wardUse(g.k);
      assert(P.strike&&P.strike.gate);tick(5);assert.equal(tool.c,c-n);
      tick(33);assert.equal(tool.c,c-1-n);assert.equal(shp[g.pair[0]],shp[g.pair[1]]);
      if(n<hits-1)assert(g.pair.every(k=>wardGate(k)))
    }
    assert(g.pair.every(k=>!lck[k]&&st[k]===GATEB))
  }
  reload();assert.equal(G.ev.ward.broken.length,4);
  assert(G.ev.ward.broken.every(p=>!wardCan(p)&&!solid(p.k)));
  assert(g.pair.every(k=>st[k]===GATEB));assert(!window.__svErr);
  console.log("Quiet camp, dropped key, paired leaves, nonlethal trip, tool swap, wear and all four tools passed");
  fresh(7);const post=camp(0),duty=-200-post.side;
  const guard=EN.find(e=>e.post===duty);assert(guard);
  const total=EN.length;
  arrive(post);campCheck(post);assert(!post.next&&!guard.campWalk);
  G.T=DAYMIN+361;campCheck(post);assert(post.next>G.T&&!guard.campWalk);
  G.T=post.next+1;campCheck(post);
  assert(guard.campWalk&&guard.campWalk.path.every(watchOutside));assert.equal(EN.length,total);
  // A posted soldier walks out and back without seeing the player. A stone
  // on the return trip must be able to pull him off that route.
  P.x=post.x+21;P.y=post.y+21;
  for(let pass=0;pass<2;pass++){
    let visited=false;
    for(let t=0;t<1200&&guard.campWalk;t++){
      G.T+=GMS*.05;updE(guard,.05,44);
      assert(!hitsSolid(guard.x,guard.y,ET.legion.r));
      visited||=hyp(guard.x-post.x,guard.y-post.y)<2.7;
      if(pass&&guard.campWalk?.dir===-1){
        const end=guard.campWalk.path[guard.campWalk.at];
        NZ=[];noise(end%MW+.5,(end/MW|0)+.5,8);NZ[0].stone=true;hearNoise();
        assert.equal(guard.s,"go");updE(guard,.05,44);break
      }
    }
    assert(visited&&!guard.campWalk);
    if(!pass){
      assert(hyp(guard.x-guard.postX,guard.y-guard.postY)<2);
      G.T=post.next+1;P.x=post.x;P.y=post.y;campCheck(post);
      assert(guard.campWalk);P.x=post.x+21;P.y=post.y+21
    }
  }
  assert(guard.lured);assert.equal(EN.length,total);
  console.log("First-night respite, real sentry rotation, unobstructed return and stone diversion passed");
  // Use the real input path, time step, attack delay, visibility and
  // projectile collision. Disable patrol movement to isolate contact.
  for(const view of ["first","third","quarter"]){
    fresh(7,view);
    assert.equal(playingView(),view);
    G.T=DAYMIN*3+720;G.lh=G.T/60|0;
    const loc={x:142.5,y:98.5},mid=countryCell(loc);
    for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
      const k=mid+y*MW+x;
      fl[k]=GRASS;st[k]=bhp[k]=shp[k]=lck[k]=0;oid[k]=bid[k]=-1
    }
    const sling=P.eq.main=give("sling",1),rod=give("stick",1),light=P.eq.off;
    give("stone",12);
    const enemy=(x,y=0)=>{
      const e=spawnE("runner",loc.x+x,loc.y+y,"idle");e.hp=140;e.poise=0;return e
    };
    function range(x){
      st[mid+1]=st[mid+2]=st[mid+3]=0;
      EN=[];GI=[];FX=[];NZ=[];P.eq.main=sling;rattle=slingGap=slingStroke=null;
      fightReset();FOCUS.angle=P.fa=fpPitch=0;arrive(loc);
      return enemy(x)
    }
    function draw(e,n){
      combatPress(true,"mouse");tick(n);
      assert(SHOT&&SHOT.foe===e,"no lock in "+view)
    }
    let e=range(6.25),stones=cnt("stone");
    draw(e,3);assert(!shotUp("mouse"));assert.equal(cnt("stone"),stones);
    draw(e,24);assert(SHOT.p===1&&SHOT.over<=shotWindow(SHOT));
    assert(shotUp("mouse"));assert.equal(cnt("stone"),stones-1);tick(3);
    assert.equal(e.hp,140);tick(6);const precise=140-e.hp;
    assert(precise>40&&slingGap?.perfect);assert(!rodOpening());
    e=range(4);stones=cnt("stone");draw(e,2);
    if(view!=="quarter"){
      P.fa=Math.PI;assert(!shotUp("mouse"));P.fa=0;draw(e,2);
      fpPitch=-.62;assert(!shotUp("mouse"));fpPitch=0;draw(e,2)
    }
    st[mid+2]=WALL;assert(!shotUp("mouse"));assert.equal(cnt("stone"),stones);
    e=range(4);draw(e,3);assert(shotUp("mouse"));st[mid+2]=WALL;tick(8);
    assert.equal(e.hp,140);assert(!rodGap());
    e=range(4);draw(e,2);const other=enemy(2.1);
    assert(shotUp("mouse"));tick(6);assert(slingGap?.foe===other&&slingGap.quick);
    const quick=140-other.hp;
    assert(quick>=12&&quick<precise*.5&&e.hp===140);
    const left=rod.c,stamina=P.sta;
    P.x=other.x-1.55;computeVis();
    const side=enemy(1.81,.83),far=enemy(2.15,-.95),back=enemy(-.76,-.2);
    assert(rodOpening()===other&&P.atkT>0);
    combatPress(true,"mouse");
    assert(P.strike?.rod===rod&&rodMain()==="stick"&&P.eq.main===sling&&P.sta<stamina);
    assert(!SHOT&&!rodGap());tick(6);assert.equal(rod.c,left);assert.equal(other.hp,140-quick);
    tick(5);assert.equal(rod.c,left-1);
    assert(other.hp<=140-quick-20&&side.hp<140&&far.hp===140&&back.hp===140);
    tick(24);assert.equal(rodMain(),"sling");assert.equal(P.eq.off,light);
    for(const block of ["door","drop","hurt"]){
      e=range(1.89);draw(e,1);assert(shotUp("mouse"));tick(4);
      assert(rodOpening());combatPress(true,"mouse");assert(P.strike?.rod===rod);
      const before=e.hp,c=rod.c;
      if(block==="door")st[mid+1]=DOOR;
      if(block==="drop")P.inv.splice(P.inv.indexOf(rod),1);
      if(block==="hurt")P.hurtT=.5;
      tick(13);assert.equal(e.hp,before,block);assert.equal(rod.c,c);
      if(block==="drop")P.inv.push(rod)
    }
    e=range(3);e.poise=2;draw(e,2);assert(shotUp("mouse"));tick(5);assert(!rodGap());
    e=range(3);G.ev.ward.knots[4].open=1;draw(e,24);
    assert(shotUp("mouse"));tick(6);assert.equal(GI.filter(q=>q.it.id==="stone").length,1);
    tick(77);assert(!rodGap()&&!slingGap);
    if(view==="first"){
      e=range(7.2);sounds.length=0;
      const task={pry:{...loc,id:3},d:4.15,t:1.45};pryTick(task);hearNoise();
      assert(rattleState()?.foe===e&&e.hear>0);
      rattleTick(.46);assert(sounds.some(s=>s[0]==="drag"&&s[1]===e.x));
      e.x=P.x+4;rattleTick(.46);assert(sounds.some(s=>s[0]==="gasp"&&s[1]===e.x));
      e.dead=true;rattleTick(.05);assert(!rattleState());
      e=range(7.2);st[mid+1]=WALL;
      pryTick({pry:{...loc,id:1},d:4.15,t:1.45});hearNoise();assert(!rattleState());
      e=range(5);OPT.dread=0;
      pryTick({pry:{...loc,id:1},d:4.15,t:1.45});hearNoise();
      assert(e.hear>0&&!rattleState());assert.equal(rattleTension(),0);OPT.dread=1
    }
    // A real target on the first road, then an alarm at a picket.
    // Stepping between the sling and pot should save the crock, while
    // hitting an unguarded pot leaves stones and calls a nearby sentry.
    give("stone",5);
    function crock(n){
      range(18);EN=[];
      return G.ev.ward.jars[n]={x:loc.x+4,y:loc.y,id:n,a:0,kind:"clay"}
    }
    let pot=crock(0);
    draw(pot,2);assert(shotUp("mouse"));st[mid+2]=DOOR;tick(9);
    assert(!pot.broken&&!rodGap());
    pot=crock(0);draw(pot,3);assert(shotUp("mouse"));
    const guard=spawnE("legion",loc.x+2.16,loc.y,"wander"),hp=guard.hp;
    tick(7);assert(guard.hp<hp&&!pot.broken);
    pot=crock(0);draw(pot,24);assert(shotUp("mouse"));tick(7);
    assert(pot.broken&&!rodGap()&&!shotSees(pot,0));
    assert.equal(GI.find(q=>q.it.id==="stone").it.n,3);jarBreak(pot);assert.equal(GI.length,1);
    pot=crock(1);draw(pot,3);assert(shotUp("mouse"));
    const lookout=spawnE("legion",loc.x+4,loc.y+6.9,"wander");
    tick(8);assert(pot.broken&&GI[0].it.n===2);hearNoise();
    assert(lookout.lured&&lookout.s==="go"&&hyp(lookout.tx-pot.x,lookout.ty-pot.y)<1.2);
    reload();assert(G.ev.ward.jars[1].broken&&G.ev.ward.jars[0].broken);
    assert(GI.some(o=>o.it.id==="stone"&&o.it.n===2));
    jarEach(p=>assert(p.id>=2));
    console.log(view,"clay alarm, line of fire, physical stones, lure and save passed");
    assert(!window.__svErr);
    console.log(view,"shot, early release, cover, interception, timed follow-up, interrupts, sweep, recovery passed")
  }

}
vm.createContext(shell);
vm.runInContext(source.replace('\nwindow.__sv=','\n('+exercise.toString()+')();\nwindow.__sv='),shell);
