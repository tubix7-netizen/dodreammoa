// node survival/viewpoints-smoke.cjs
// The two locked modes and three cameras. Check the simulation and the actual
// software rasterizer, including occlusion in a tight corner.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/game.js','utf8'),disk=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,
  setTimeout(){},clearTimeout(){},localStorage:{
    getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)
  }};
function exercise(){
  showIntro=toast=say=hud=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(719);
  STATE='play';CW=844;CH=390;frameTime=.033;
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};
  const body=()=>[G.seed,P.x,P.y,P.hp,G.T,P.fa,P.inv.map(i=>i.id)];
  function blocked(view){
    const before=body(),camera=playingView(),mode=profile().playMode;
    PANEL='menu';selectView(view);
    assert.equal(playingView(),camera);assert.equal(profile().playMode,mode);
    assert.equal(PANEL,'menu');assert.deepEqual(body(),before);closePanel()
  }
  const reload=()=>{loadGame(hasSave());sessionStart(false)};
  newGame('d40',420);EN=[];PANEL=null;
  assert.equal(playingView(),'quarter');assert(!fpActive());
  assert.equal(profile().playMode,'adventure');
  assert(!viewButtons().includes('changeViewpoint'));assert.match(viewButtons(),/쿼터뷰 고정/);
  assert.match(slotDescription(hasSave()),/어드밴처 · 쿼터뷰/);
  for(const v of ['first','third','missing'])blocked(v);
  saveGame();reload();blocked('first');
  // An incompatible camera in a saved profile cannot change a recorded mode.
  const stale=hasSave();stale.g.ev.survivor.view='third';loadGame(stale);sessionStart(false);
  assert.equal(playingView(),'quarter');assert.equal(profile().view,'quarter');
  for(const view of [undefined,'quarter','first','third','bogus']){
    const old=hasSave(),f=old.g.ev.survivor;
    delete f.playMode;f.view=view;
    const survival=['first','third'].includes(view);
    assert(slotDescription(old).includes(survival?'서바이벌':'어드밴처'));
    loadGame(old);sessionStart(false);
    assert.equal(profile().playMode,survival?'survival':'adventure');
    assert.equal(playingView(),survival?view:'quarter');
    blocked(survival?'quarter':'third');saveGame();reload();
    assert.equal(playingView(),survival?view:'quarter')
  }
  for(const [length,start] of [['d40','first'],['inf','third']]){
    setup={...setup,playMode:'survival',view:start,startAt:'dusk'};
    newGame(length,420);EN=[];PANEL=null;assert.equal(playingView(),start);
    assert.match(slotDescription(hasSave()),/서바이벌/);
    assert(!viewButtons().includes('data-k="quarter"'));
    assert.match(viewButtons(),/3인칭 숄더뷰/);
    const point=body();
    for(const view of ['third','first','third']){
      blocked('quarter');blocked('missing');
      PANEL='menu';selectView(view);
      assert.equal(playingView(),view);assert.equal(PANEL,null);
      assert.equal(viewButtons().split('aria-pressed="true"').length,2);
      assert(fpActive());assert.equal(shoulderView(),view==='third');
      selectView(view==='third'?'first':'third');assert.equal(playingView(),view);
      reload();assert.equal(playingView(),view);
      assert.equal(profile().playMode,'survival');assert.equal(G.mode,length);assert.deepEqual(body(),point)
    }
    const broken=hasSave();broken.g.ev.survivor.view='quarter';loadGame(broken);sessionStart(false);
    assert.equal(playingView(),'first');assert.equal(profile().playMode,'survival');blocked('quarter');
    PANEL='menu';selectView('third');
    caveEnter(false);assert(shoulderView());blocked('quarter');saveGame();reload();assert(shoulderView());
    caveLeave();assert(shoulderView());blocked('quarter')
  }
  assert(!lookWithDrag(),"shoulder uses its own short stick by default");
  OPT.shoulderDrag=1;assert(lookWithDrag(),"keep an explicit drag preference");
  OPT.shoulderSpeed=2;OPT.turnTouch=0;assert.equal(lookPace(),2);
  PANEL='menu';selectView('first');assert(!lookWithDrag());assert.equal(lookPace(),0);
  function field(view){
    STATE='play';PANEL=null;st.fill(0);bid.fill(-1);shp.fill(0);bhp.fill(0);lck.fill(0);oid.fill(-1);fl.fill(GRASS);
    BL=[];OB=[];GI=[];EN=[];FX=[];NZ=[];G=newG(4,'d7');
    G.ev.survivor={view,job:'scout',risk:'normal'};P=newPlayer(50.5,50.5);
    resetControls();P.fa=0;OPT.leftCamera=0;resetView();computeVis()
  }
  for(const view of ['first','third','quarter']){
    field(view);P.fa=2.91;const before=P.fa;
    for(const hz of [20,30,60,120]){
      const event={preventDefault(){}};P.fa=before;
      if(view==='quarter'){reverseBearing();assert(!fpPivot);assert.equal(P.fa,before);continue}
      assert(fpKey("end",event,true));const began=fpPivot;assert(began);
      fpKey("end",{...event,repeat:true},true);assert.equal(fpPivot,began);
      for(let i=0;i<hz/2;i++)fpStep(1/hz);
      assert(!fpPivot);assert(Math.abs(angD(P.fa,before+Math.PI))<1e-6);assert.equal(playingView(),view)
    }
    if(view==='quarter')continue;
    P.fa=before;reverseBearing();fpStep(.05);assert(fpPivot);
    fpLook(8,0);const safe=P.fa;assert(!fpPivot);fpStep(.2);assert.equal(P.fa,safe);
    reverseBearing();resetControls();assert(!fpPivot);
    P.act={};reverseBearing();assert(!fpPivot);P.act=null;
    stillView={matches:true};reverseBearing();assert(!fpPivot);assert(Math.abs(angD(P.fa,safe+Math.PI))<1e-6);
    stillView=false;PANEL="menu";reverseBearing();assert(!fpPivot);PANEL=null
  }
  field('third');
  function pose(){
    aimCamera();const c=shoulderFrame();assert(c);
    shoulderLens(c,false,0);
    assert(Number.isFinite(fpX+fpY+fpEye+fpFocal+fpHorizon+fpAngle));
    assert(cameraClear(fpX,fpY));assert.equal(cameraReach(fpX-P.x,fpY-P.y),1);
    return c
  }
  for(const hz of [20,30,60,120]){
    frameTime=1/hz;P.fa=0;resetView();
    const c=pose(),d=c.dist;assert(d>2);
    let p=fpProject(P.x,P.y,1.17);assert(p.x<CW*.41);
    const at=fpProject(P.x+2.7,P.y+.27,0),land=fpLanding(at.x,at.y);
    assert(hyp(land[0]-P.x-2.7,land[1]-P.y-.27)<.00001,'correct landing after parallax');
    for(const distance of [9.65,13,60]){
      const target=fpProject(P.x+distance,P.y,0);
      const end=hordeLanding(target.x,target.y);
      assert(!end.blocked&&Math.abs(end.r-Math.min(distance,hordeRange()))<1e-5,'reach from the character, not the camera');
      assert(Math.abs(end.y-P.y)<1e-5)
    }
    const start=[P.x,P.y,P.fa];swapShoulder();
    for(let i=0;i<hz/2;i++)pose();
    p=fpProject(P.x,P.y,1.17);assert(p.x>CW*.59);assert.deepEqual([P.x,P.y,P.fa],start);
    FOCUS.right=true;for(let i=0;i<hz/2;i++)pose();
    assert(c.dist<d-.55);FOCUS.right=false;swapShoulder();
    for(let i=0;i<hz;i++)pose();assert(Math.abs(c.dist-d)<.003);
    st[I(49,50)]=WALL;assert(pose().dist<.5,'camera pulls in on the impact frame');
    st[I(49,50)]=0;assert(pose().dist<1.2,'smooth release');
    for(let i=0;i<hz;i++)pose();
    assert(c.dist>2.1)
  }
  // A long sightline straight ahead can put the camera inside the wall
  // behind the actor. Frame the open aisle along that wall on either side.
  for(const shoulder of [0,1]){
    field('third');G.home=0;BL=[{type:'home'}];OPT.leftCamera=shoulder;
    for(let j=44;j<=56;j++)st[I(49,j)]=WALL;
    assert(cameraReach(-2.17,shoulderSide()*.864)<.3);
    fpStartBearing();assert(pose().dist>2,'leave room at spawn');
    assert(!solid(I((P.x+Math.cos(P.fa)*2)|0,(P.y+Math.sin(P.fa)*2)|0)));
    assert.deepEqual([P.x,P.y,OPT.leftCamera],[50.5,50.5,shoulder])
  }
  for(const t of [WALL,TWALL,DOOR,WIN,WINB,THICK,FURN,TREE,ROCK,FENCE]){
    field('third');for(let j=46;j<=54;j++){st[I(49,j)]=t;st[I(j,49)]=t}
    for(let n=0;n<144;n++){
      P.fa=n*Math.PI/36;pose();assert(fpX>50&&fpY>50,'corner clip');
      assert.equal(playingView(),'third')
    }
  }
  for(const view of ['first','third','quarter']){
    field(view);const left=hand.touch={id:4,x:90,y:200,left:true};
    moveStick(left,[92,197]);assert(!JS.on);
    moveStick(left,[90,58]);assert(JS.on&&IN.jy===-1);
    moveStick(left,[90,142]);assert(IN.jy>0,'reverse after a long drag');
    stopStick();assert(!IN.jy&&!IN.jx);hand.touch=null;
    if(view==='quarter')continue;
    P.fa=Math.PI/2;IN.ky=-1;
    for(let i=0;i<15;i++)footwork(1/30,0);
    assert(P.y>51&&Math.abs(P.x-50.5)<.002);
    assert.equal(playingView(),view);assert.equal(P.fa,Math.PI/2);
    fpLook(100,-20);assert(P.fa>Math.PI/2&&fpPitch>0);resetControls();
    field(view);st[I(51,50)]=DOOR;computeVis();assert.equal(fpFocus(),I(51,50));
    const enemy=spawnE('legion',52.5,50.5,'chase');P.eq.main=give('spear');
    computeVis();assert(!fightTarget(weapon(),0,null,null,true,false));
    if(view==='third'){swapShoulder();pose();assert(!fightTarget(weapon(),0,null,null,true,false))}
    assert.equal(playingView(),view)
  }
  field('third');P.eq.main=give('sword');P.eq.off=give('torch');P.eq.back=give('pack');P.lampOn=true;
  G.T=660;G.lh=11;TM=5;frameTime=.05;
  const w=320,h=164,r=fpRoom={w,h,wallQ:new Float32Array(w),main:{data:new Uint32Array(w*h)}};
  fpAir={day:1,night:0,still:true,lamp:0,flicker:1,mist:.05,r:200,g:195,b:184};
  fpSeason(fpAir,{rain:0,fog:0},false);
  for(const job of Object.keys(origins))for(const low of [0,1]){
    profile().job=job;OPT.low=low;P.sneak=!!low;resetView();pose();
    const co=Math.cos(fpAngle),si=Math.sin(fpAngle),f=fpFocal*w/CW;
    r.main.data.fill(0);fpFurniture.prepare(r,co,si,f);fpFurniture.draw(r,co,si,f,fpHorizon*h/CH);
    assert(r.pilgrim&&r.pilgrim.bones.bundle&&r.pilgrim.kind==='walker-'+job);
    assert.equal(r.profiles,!low);
    if(!low)assert(r.aaRight>r.aaLeft&&r.aaBottom>r.aaTop);
    assert(r.pilgrim.mesh.faces.some(f=>f.tex===13),'leather pack');
    if(job!=='medic')assert(r.pilgrim.mesh.faces.some(f=>f.tex===12),'hair');
    assert(r.fDepth.filter(d=>d>0).length>w*h*.02,'avatar missing from depth buffer');
    assert(r.pilgrim.mesh.v.every(p=>p.inactive||Number.isFinite(p.x+p.y+p.z)),'invalid joint')
  }
  // A rear footfall moves the head, never the camera or the aim ray.
  OPT.low=0;OPT.sense=1;OPT.dread=1;fpAir.still=false;
  P.sneak=false;P.fa=0;resetView();pose();
  const direction=[P.fa,P.x,P.y,fpAngle],guard={x:P.x-2,y:P.y+1.7,t:'legion',s:'chase',seen:1};
  function render(){
    const co=Math.cos(fpAngle),si=Math.sin(fpAngle),f=fpFocal*w/CW;
    fpFurniture.prepare(r,co,si,f);fpFurniture.draw(r,co,si,f,fpHorizon*h/CH);
    return r.pilgrim.gait.head
  }
  listenReset();hearPassingStep(guard,2.6,1);assert(shortSteps.length);
  guard.y=P.y-3;assert(render()>.1);assert.deepEqual([P.fa,P.x,P.y,fpAngle],direction);
  FOCUS.right=true;assert.equal(render(),0);FOCUS.right=false;
  fpAir.still=true;assert.equal(render(),0);fpAir.still=false;
  listenTick(.8);assert.equal(render(),0);
  // A browser may dispatch movement after capture but before it notifies
  // pointerlockchange. Never capture automatically or steal another canvas.
  field('third');
  const was=document.getElementById,bound={},listeners={},empty={classList:{contains(){return false}}};
  document.getElementById=k=>k==='svscr'?empty:null;ROOT=empty;
  document.addEventListener=(n,f)=>{listeners[n]=f};
  document.removeEventListener=(n,f)=>{if(listeners[n]===f)delete listeners[n]};
  let captures=0,exits=0;
  cv={style:{},requestPointerLock(){captures++;document.pointerLockElement=this},
    addEventListener(n,f){bound[n]=f}};
  document.exitPointerLock=()=>{exits++;document.pointerLockElement=null};
  const evt={type:'mousemove',movementX:31,movementY:0,preventDefault(){},stopImmediatePropagation(){}};
  bindMouseLook();assert.equal(captures,0);bound.mousemove(evt);assert.equal(P.fa,0);
  const foreign=document.pointerLockElement={};
  startMouseLook();listeners.pointerlockchange();assert.equal(document.pointerLockElement,foreign);assert.equal(exits,0);
  document.pointerLockElement=null;startMouseLook();assert.equal(captures,1);
  bound.mousemove(evt);assert(P.fa>0&&mouseLook.active,'first move after lock');
  listeners.pointerlockchange();assert(capturedLook());FOCUS.right=true;
  fpKey('escape',evt,true);assert(!capturedLook()&&!FOCUS.right);assert.equal(exits,1);
  profile().view='first';startMouseLook();listeners.pointerlockchange();assert(capturedLook());
  PANEL='map';fpStep(.03);assert(!capturedLook());PANEL=null;fpStep(.03);assert(!capturedLook());
  profile().view='quarter';startMouseLook();assert.equal(captures,2);
  profile().view='first';cv.requestPointerLock=()=>{throw Error('permission denied')};
  startMouseLook();assert(!mouseLook.asking&&!mouseLook.active);fpLook(15,0);assert(P.fa>0);
  unbindMouseLook();assert.equal(Object.keys(listeners).length,0);
  ROOT=cv=null;document.getElementById=was;
  STATE='title';startLesson('third');assert(lesson&&shoulderView());assert.equal(lesson.view,'third');
  blocked('quarter');PANEL='menu';selectView('first');assert.equal(lesson.view,'first');
  STATE='title';startLesson('quarter');assert(!fpActive());blocked('first');blocked('third');
  console.log('Passed locked play modes, legacy saves, reload, cave, lesson, shoulder swaps, occlusion, touch, mouse lock, turning, steering, aim and 8 avatar renders.')
}
vm.runInNewContext(source.replace(/\nwindow\.__sv=/,'\n('+exercise.toString()+')();\nwindow.__sv='),shell);
