// node survival/workshop-smoke.cjs [seeds]
// Exercise town-exclusive supplies, gate routes, sound and equipment.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(__dirname+"/game.js","utf8"),disk=new Map();
const shell={window:{},document:{hidden:false,getElementById(){return null}},console,assert,performance,
  worlds:Math.max(3,Number(process.argv[2])||7),setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
function exercise(){
  const sounds=[],messages=[];
  let html="";
  layer=(kind,body)=>{PANEL=kind;html=body};
  openMap=()=>{PANEL="map";html=""};
  const hide=()=>{PANEL=null;html=""};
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

  const boxes=()=>G.ev.ward.chests, ids=Object.keys(CITY_GOODS);
  const item=id=>P.inv.find(it=>it.id===id);
  const locations=()=>boxes().map(p=>[p.id,p.place,countryCell(p)]);
  const mapId=()=>JSON.stringify(locations());
  const table=JSON.stringify([LT,GOODS,RC]);
  assert.equal(ids.length,9);
  for(const id of ids){
    assert(itemArt(id).includes("svg")&&IT[id].tip&&!MORE[id]);
    assert(!table.includes('"'+id+'"'),id+" leaked out of a workshop")
  }
  for(let i=0;i<worlds;i++){
    const seed=[7,420,5555,11,14,4294967295][i]??Math.imul(i,0x9e3779b1)>>>0;
    fresh(seed,["first","third","quarter"][i%3],["normal","hard","story"][i%3]);
    if(inCave())caveLeave();
    assert(!G.ev.courier&&EN.every(e=>hyp(e.x-P.x,e.y-P.y)>=48));
    const w=G.ev.ward,all=[...boxes(),...w.postings,...w.knots,...w.jars,...w.camps,...w.drops].filter(Boolean);
    assert.equal(new Set(all.map(countryCell)).size,all.length);
    assert.equal(new Set(boxes().map(craftChestItem)).size,6);
    const seen=new Set();
    for(const p of boxes()){
      const k=countryCell(p),town=walledTowns[p.id>>1],id=craftChestItem(p);
      assert.equal(townAt(p.x,p.y),town);assert.equal(st[k],0);assert.equal(oid[k],-1);
      assert(!p.taken&&wardReserved(k)&&!p.place.includes("undefined")&&wardCan(p));
      assert.equal(craftChestKnown(w,p),false);
      assert(IT[id]&&!seen.has(id));seen.add(id);
      for(let j=0;j<4;j++){
        const gate=wardCells(town,j)[0],path=journeyRoute(gate,k,false);
        assert(path&&countryCell(path.at(-1))===k,"blocked gate "+j+" seed "+seed)
      }
    }
    assert.equal(w.postings.length,3);
    assert.equal(workshopMarks().length,0);
    for(const note of w.postings){
      const t=walledTowns[note.town],k=countryCell(note);
      assert.equal(townAt(note.x,note.y),t);
      assert(wardReserved(k)&&wardCan(note)&&!st[k]&&bid[k]<0&&oid[k]<0);
      for(let j=0;j<4;j++)assert(journeyRoute(wardCells(t,j)[0],k,false))
    }
    assert(!OB.some(o=>o.inv?.some(it=>CITY_GOODS[it.id])));
    assert(!GI.some(g=>CITY_GOODS[g.it?.id]));
    const first=mapId();
    if(i===0){delete w.chests;delete w.postings;reload();assert.equal(mapId(),first)}
    if(i===1){reload();assert.equal(mapId(),first)}
  }
  console.log(worlds,"worlds, six distinct sites, gate routes, existing save and exclusive rewards passed");

  for(const view of ["quarter","third","first"]){
    fresh(7,view);EN=[];NZ=[];sounds.length=0;
    const w=G.ev.ward,[a,b,c,d,e,f]=boxes();
    arrive(a);findCtx(countryCell(a));assert(CTX[0].wardProp);
    const dirt=give("stone",100);
    pressNearby(0);assert(!P.act&&!a.taken&&!cnt("softwraps"));rmInst(dirt);
    const position=mapId();
    wardVisit(a);tick(18);cancelAct();tick(88);assert(!a.taken&&!cnt("softwraps"));
    wardVisit(a);const fast=P.act.d;tick(10);P.x+=4;tick(95);assert(!a.taken&&!cnt("softwraps"));
    arrive(a);P.sneak=true;wardVisit(a);assert(P.act.quiet&&P.act.d>fast);tick(149);
    assert.equal(P.eq.feet.id,"softwraps");assert(!wardCan(a)&&!craftChestKnown(w,b));
    assert(!window.__svErr&&mapId()===position);assert(!craftChestNote(w,a).includes(b.place));
    assert(foldedLetter(a));workshopBook(0);
    assert(html.includes("접힌 쪽지")&&!html.includes(b.place)&&!html.includes(IT[craftChestItem(b)].n));
    workshopRead(b.id);
    assert(craftChestKnown(w,b)&&html.includes(b.place)&&!html.includes(IT[craftChestItem(b)].n));hide();
    // A note is a hint, not an extra lock. Test taking one pair in reverse.
    for(const p of [b,d,c,e,f]){
      arrive(p);findCtx(countryCell(p));assert(CTX[0].wardProp);
      walledTowns.forEach((t,i)=>assert.equal(i===p.town,townAt(P.x,P.y)===t));
      P.sneak=true;NZ=[];wardVisit(p);assert(P.act.vault===p);tick(165);
      assert(!window.__svErr&&p.taken&&!wardCan(p)&&wardReserved(countryCell(p)));
      assert(craftChestModel(p).endsWith("Open"));
      wardVisit(p);assert(!P.act);assert.equal(cnt(craftChestItem(p)),1);hide()
    }
    assert.equal(workshopTotal(w),6);assert.equal(P.eq.belt.id,"slingbelt");
    assert.equal(P.eq.back.id,"sailbag");assert.equal(capW(),bagLimit()+22);
    reload();EN=[];assert.equal(mapId(),position);assert.equal(workshopTotal(G.ev.ward),6);
    for(const id of ids)assert.equal(cnt(id),1);
    for(const p of boxes().filter(p=>p.id%2)){
      const ration=WORKSHOPS[p.town].ration;
      G.T=p.next-.01;assert(!craftChestReady(p));G.T+=.01;
      assert(craftChestReady(p));arrive(p);
      wardVisit(p);tick(56);
      assert.equal(cnt(ration),2);assert.equal(cnt(craftChestItem(p)),1);
      assert(!wardCan(p)&&p.next-G.T>DAYMIN*3-10)
    }
    assert(boxes().filter(p=>!(p.id%2)).every(p=>!wardCan(p)));
    assert.equal(pryReach(16),8);assert.equal(torchRate(),.5);
    const bread=item("bread");bread.sp=G.T+90;goodsKeep(50);assert.equal(bread.sp,G.T+115);
    give("sandjar",1);goodsKeep(50);assert.equal(bread.sp,G.T+155);

    const wounds=medState();wounds[0]=medWound("긁힘");wounds[1]=medWound("깊은 상처");medSync(wounds);
    P.hp=40;P.fear=35;P.ene=30;climateState().warm=40;
    assert(medOptions(wounds[0]).find(o=>o.k==="nardpress"&&o.ok));
    healIt(item("nardpress"));assert.equal(P.hp,68);assert.equal(P.fear,17);assert.equal(P.bleed,0);
    healIt(item("guardbrew"));assert.equal(P.hp,76);assert.equal(P.ene,75);assert.equal(climateState().warm,54);
    P.hun=P.thi=40;eatIt(item("shorecake"));assert.equal(P.hun,78);assert.equal(P.thi,52);assert.equal(P.ene,91);
    assert(!messages.some(t=>String(t).includes("undefined")));
    console.log(view,"cancel, capacity, collection, equipment, notes, resupply and medicine passed")
  }

  // Do not pass a hidden address or reward to a template, pin, log or
  // preview. A glance, cancelling, a full pack and a trip back to the map
  // must all leave the same empty page.
  const privateLoot=()=>ids.filter(id=>!cnt(id)).flatMap(id=>[IT[id].n,IT[id].tip,itemArt(id)]);
  const noPreview=()=>{
    for(const value of privateLoot())assert(!html.includes(value),"premature loot "+value.slice(0,20));
    for(const p of boxes())if(!craftChestKnown(G.ev.ward,p))assert(!html.includes(p.place),"address leak "+p.place)
  };
  const entries=()=>trainState().days.map(row=>row[1]).join(" ");
  for(const view of ["first","third","quarter"]){
    fresh(7,view);EN=[];NZ=[];delete G.ev.pin;
    let w=G.ev.ward,post=w.postings[0],[p,q]=w.chests;
    assert(!p.read&&!q.read);
    workshopBook(2);noPreview();assert(!html.includes("wardPin")&&!html.includes("길 안내"));hide();
    wardVisit(post);assert(!p.read); // Across the map
    for(const a of [p,q]){
      arrive(a);knotTick(.3);a.seen=1;workshopTick(w);workshopBook(0);noPreview();
      assert(!entries().includes(a.place));assert(!craftChestKnown(w,a));
      wardPin("vault",a.id);assert(!G.ev.pin);hide();
      wardVisit(a);tick(15);cancelAct();assert(!a.taken&&!a.read);
      workshopBook(0);noPreview();hide()
    }
    arrive(post);findCtx(countryCell(post));assert.equal(CTX[0].lb,"봉인된 문서 읽기");
    assert(!craftChestKnown(w,p)&&!workshopMarks().length);
    G.ev.pin={x:11,y:9,label:"내 표식"};
    pressNearby(0);assert(p.read&&!q.read&&!p.taken);assert(html.includes(p.place));noPreview();
    assert.equal(G.ev.pin.label,"내 표식");assert.equal(workshopMarks()[0],p);
    workshopRead(1);assert(!q.read);
    workshopBook(0);noPreview();assert(html.includes(p.place)&&html.includes("길 안내"));
    wardPin("vault",1);assert.equal(G.ev.pin.label,"내 표식");
    wardPin("vault",0);assert.equal(G.ev.pin.label,p.place+" · 봉인된 궤");hide();
    reload();EN=[];w=G.ev.ward;[p,q]=w.chests;assert(p.read&&!p.taken&&!q.read);
    assert.equal(G.ev.pin.label,craftPinLabel(p));assert.equal(wardCan(w.postings[0]),false);
    arrive(p);const dirt=give("stone",100);wardVisit(p);assert(!P.act&&!p.taken);
    workshopBook(0);noPreview();hide();rmInst(dirt);
    wardVisit(p);tick(160);assert(p.taken&&!q.read&&!G.ev.pin);
    assert(!entries().includes(q.place));assert(!workshopMarks().includes(q));
    reload();EN=[];w=G.ev.ward;[p,q]=w.chests;
    workshopBook(0);assert(html.includes(IT[craftChestItem(p)].n)&&html.includes("펼쳐 읽기"));noPreview();
    assert(!q.read);wardPin("vault",1);assert(!G.ev.pin);
    workshopRead(1);assert(q.read&&!q.taken);assert(html.includes(q.place));noPreview();
    assert.equal(workshopMarks()[0],q);workshopBook(0);noPreview();assert(!html.includes("보급"));
    wardPin("vault",1);assert.equal(G.ev.pin.label,craftPinLabel(q));hide();
    arrive(q);wardVisit(q);tick(162);assert(q.taken);workshopBook(0);
    assert(html.includes(IT[craftChestItem(q)].n)&&html.includes(IT[WORKSHOPS[0].ration].n));
    assert(!workshopMarks().length);G.T=q.next;assert.equal(workshopMarks()[0],q);
    noPreview();hide();
    assert(!window.__svErr&&!window.__svSaveErr)
  }
  // The two chests are independent. Stumbling on the deeper one first
  // does not unlock a route to the other, or invalidate the posted note.
  fresh(420,"third");if(inCave())caveLeave();EN=[];
  {
    const w=G.ev.ward,[p,q]=boxes().slice(4);
    assert.equal(p.slot,1);assert.equal(q.slot,0);
    arrive(q);wardVisit(q);tick(154);assert(q.taken&&!p.read&&!p.taken&&cnt("slingbelt"));
    workshopBook(2);noPreview();assert(!html.includes("wardPin"));hide();
    arrive(w.postings[2]);wardVisit(w.postings[2]);assert(p.read&&html.includes(p.place));noPreview();hide();
    arrive(p);wardVisit(p);tick(161);assert(cnt("ironstaff")&&cnt("slingbelt")&&!foldedLetter(p));
  }
  console.log("Sealed pages, private rewards, explicit directions, unmarked finds and shuffled pairs passed");

  // A real idle guard in the lane is outside a slow search's range.
  // Reset it between attempts to avoid borrowing a previous pursuit.
  fresh(7);G.T=3*DAYMIN+720;G.lh=G.T/60|0;
  const a=boxes()[0],v=countryCell(a);
  const dx=Math.round(Math.cos(a.a)),dy=Math.round(Math.sin(a.a));
  function lane(range,quiet){
    if(P.act)cancelAct();
    EN=[];GI=[];FX=[];NZ=[];rattle=null;P.fear=0;P.bub=null;
    for(let s=1;s<=12;s++){
      const k=v+(dx+dy*MW)*s;
      st[k]=bhp[k]=shp[k]=lck[k]=0;oid[k]=bid[k]=-1
    }
    arrive(a,dx,dy);P.sneak=quiet;P.fear=0;
    const guard=spawnE("legion",a.x+dx*range,a.y+dy*range,"idle");
    sounds.length=0;wardVisit(a);assert.equal(P.act.vault,a);
    P.act.t=P.act.d*.87;craftChestSound(P.act);
    const wave=NZ.findLast(z=>z.vault);
    hearNoise();rattleTick(.49);
    return {guard,wave}
  }
  const slow=lane(6,true);
  assert(!rattleState()&&!(slow.guard.hear>0)&&slow.wave[2]<5);
  const loud=lane(6,false);
  assert(loud.guard.hear>0&&rattleState()?.foe===loud.guard);
  assert.equal(EN.length,1);assert(loud.wave[2]>slow.wave[2]*6);
  assert(sounds.some(v=>v[0]==="boot")&&sounds.some(v=>v[0]==="wardhush"));
  OPT.dread=0;
  assert(lane(6,false).guard.hear>0&&!rattleState());assert(!sounds.some(v=>v[0]==="wardhush"));
  OPT.dread=1;give("bronzeawl",1);
  const tool=lane(11,false);
  assert.equal(tool.wave[2],loud.wave[2]/2);assert(!(tool.guard.hear>0));
  cancelAct();EN=[];NZ=[];sounds.length=0;
  arrive(a,dx*4,dy*4);workshopTick(G.ev.ward);workshopTick(G.ev.ward);
  assert.equal(sounds.filter(v=>v[0]==="latch").length,1);
  assert.equal(EN.length,0);
  console.log("Real hearing, distance, direction, restraint, silence option and tool passed");

  const sling=P.eq.main=give("sling"),rod=give("stick"),enemy=spawnE("runner",P.x+4,P.y,"idle");
  give("stone",12);
  assert.equal(rodItem(),rod);const staff=give("ironstaff");assert.equal(rodItem(),staff);
  const belt=give("slingbelt"),pace=shotPace();
  function fire(aimed){
    P.sta=100;shotLoose(enemy,aimed,false);
    return FX.findLast(f=>f.k==="pj").dmg
  }
  const plain=fire(false),aimed=fire(true);P.eq.belt=belt;
  assert(Math.abs(shotPace()-.8*pace)<.0001);
  assert.equal(fire(false),plain);assert(Math.abs(fire(true)-1.3*aimed)<.0001);
  staff.c=0;assert.equal(rodItem(),rod);
  assert(!window.__svErr);console.log("Sling timing, precision bonus and backup staff priority passed")

}
vm.createContext(shell);
vm.runInContext(source.replace('\nwindow.__sv=','\n('+exercise.toString()+')();\nwindow.__sv='),shell);
