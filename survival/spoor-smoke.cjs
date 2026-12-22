/* node survival/spoor-smoke.cjs
   A soldier who loses the player reads the ground: footprints, blood, doors and
   emptied chests. Water, grass and rain hide them. In front of a cupboard he
   stops and listens. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById:()=>null},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(77);
  const told=[],heard=[];toast=m=>told.push(m);sfx=k=>heard.push(k);
  function reset(risk='normal'){
    st.fill(0);fl.fill(DIRT);bid.fill(-1);bhp.fill(0);shp.fill(0);oid.fill(-1);BL=[];OB=[];G=newG(4,'d7');G.ev.survivor={risk};G.T=12*60;G.wx=null;G.wplan=null;
    P=newPlayer(50.5,50.5);EN=[];NZ=[];FX=[];GI=[];P.fa=0;P.eq.main=give('axe',1);IN.kx=IN.ky=IN.jx=IN.jy=0;ATKH=false;
    told.length=heard.length=0;hordeInvalidate();computeVis();PFT=0;spoorBook={}
  }
  // Put the player at each of these points in turn, one step at a time.
  const walk=(points,mode)=>{
    P.sneak=mode==='sneak';P.running=mode==='run';
    for(const [x,y] of points){
      const n=Math.max(1,Math.ceil(hyp(x-P.x,y-P.y)/.2)),ax=P.x,ay=P.y;
      for(let i=1;i<=n;i++){P.x=ax+(x-ax)*i/n;P.y=ay+(y-ay)*i/n;G.T+=.06;spoorTick(.05)}
    }
    P.running=false
  };
  const feet=()=>spoorList().filter(s=>s.k==='foot').length;
  const soldier=(x,y,t='legion')=>{const e=spawnE(t,x,y,'chase');e.tx=x;e.ty=y;e.seen=0;e.lost=99;e.fa=0;return e};
  const live=(t,f)=>{for(let i=0;i<Math.round(t/.05);i++){G.T+=.05*GMS;spoorTick(.05);EN.forEach(e=>updE(e,.05,hyp(e.x-P.x,e.y-P.y)));NZ.length=0;if(f&&f(i*.05)===false)return i*.05}return t};

  // Running leaves more than walking, creeping the least. A brook or a bush, none.
  const count=mode=>{reset();walk([[70.5,50.5]],mode);return feet()};
  const ran=count('run'),walked=count(),crept=count('sneak');
  assert(ran>walked&&walked>crept&&crept>0,'marks '+[ran,walked,crept]);
  reset();for(let x=52;x<70;x++)fl[I(x,50)]=WATER;walk([[70.5,50.5]],'run');assert(feet()<=2,'water keeps none');
  reset();for(let x=52;x<70;x++)st[I(x,50)]=BUSH;walk([[70.5,50.5]],'run');assert(feet()<=2,'bushes keep none');
  reset();P.bleed=1;walk([[70.5,50.5]]);assert(spoorList().some(s=>s.k==='blood'));
  reset();st[I(55,50)]=DOORO;walk([[60.5,50.5]]);assert.equal(spoorList().filter(s=>s.k==='door').length,1);
  // Never more than a handful in memory, and a new journey starts clean.
  for(let i=0;i<40;i++)walk([[52.5+i%2*20,50.5]],'run');assert(spoorList().length<=70);
  G=newG(5,'d7');assert.equal(spoorList().length,0);

  // He finds the marks where he lost the player and follows them round a corner.
  const chase=(risk,mode,rider)=>{
    reset(risk);walk([[62.5,50.5],[62.5,64.5],[76.5,64.5]],mode);
    P.x=95.5;P.y=80.5;const e=soldier(53.5,50.5,rider?'rider':'legion');loseSight(e,.05);let far=0,lines=new Set();
    const begun=!!e.scent,t=live(150,()=>{far=Math.max(far,e.x);if(e.brain&&e.brain.line)lines.add(e.brain.line);return !!e.scent});
    return {e,begun,far,t,lines}
  };
  const sure=chase('hard','run');
  assert(sure.begun&&sure.far>72,'follows to the end '+sure.far);assert(sure.lines.size>=3,[...sure.lines].join());
  assert(sure.t<140&&!sure.e.scent&&sure.e.s!=='chase','goes home in the end '+sure.t);
  assert(SPOOR_SAY.quit.concat(SPOOR_SAY.lost).some(l=>sure.lines.has(l)));
  // Nobody else can read the ground: the others only comb the place as before.
  for(const t of ['shade','brute','informer']){reset();walk([[62.5,50.5]],'run');const e=soldier(53.5,50.5,t);loseSight(e,.05);assert(!e.scent,t)}
  // Nothing on the ground, nothing to follow.
  reset();P.x=70.5;let e=soldier(40.5,40.5);loseSight(e,.05);assert(!e.scent&&e.s==='go');
  // Old marks are gone, and rain washes them away sooner.
  reset();walk([[62.5,50.5]],'run');G.T+=400;e=soldier(53.5,50.5);loseSight(e,.05);assert(!e.scent,'stale');
  // How long they stay at it depends on the risk.
  const span=['story','normal','hard'].map(r=>{reset(r);walk([[60.5,50.5]],'run');P.x=90;const e=soldier(53.5,50.5);loseSight(e,.05);return e.scent.until-G.T});
  assert(span[0]<span[1]&&span[1]<span[2],span.join());
  // Two of them: one reads, the other looks into the corners, not the same ones.
  reset('hard');walk([[62.5,50.5],[62.5,60.5]],'run');P.x=95.5;P.y=80.5;
  const a=soldier(53.5,50.5),b=soldier(54.5,51.5);loseSight(a,.05);loseSight(b,.05);assert(a.scent.lead&&!b.scent.lead);
  const corners=new Set();live(60,()=>{for(const q of [a,b])if(q.scent&&q.scent.at&&q.scent.at.cell!=null)corners.add(q.scent.at.cell)});assert(corners.size>=3,'corners '+corners.size);
  // The player seen again: the search is over, the chase is on.
  reset('hard');walk([[62.5,50.5]],'run');e=soldier(53.5,50.5);P.x=95.5;loseSight(e,.05);assert(e.scent);e.s='chase';e.seen=1;spoorTick(.05);assert(!e.scent);

  // The nearer they are, the louder the heart. And relief when they give up.
  reset();walk([[62.5,50.5]],'run');e=soldier(56.5,50.5);loseSight(e,.05);assert(told.some(m=>/발자국을 따라와요/.test(m)));spoorTick(.05);const near=spoorDread();
  e.x=80.5;spoorTick(.05);assert(near>spoorDread()&&spoorDread()>=0&&near>.5,'dread '+near);
  let html='';const old$=$s;setHtml=(id,h)=>{html=h};$s=()=>({dataset:{},classList:{toggle(){}},style:{setProperty(){}}});
  e.x=56.5;spoorTick(.05);spoorBook.told='foot';spoorBook.toldAt=G.T;pursuitHud();assert(/흔적을 쫓아와요/.test(html)&&/발자국을 찾았어요/.test(html),html);
  $s=old$;

  // In the cupboard. The marks end at its doors, and he stops in front of it.
  const cupboard=(risk,hold)=>{
    reset(risk);const h={id:0,x0:44,y0:46,x1:56,y1:54,type:'house',prot:0,sty:0};BL=[h];
    for(let y=h.y0;y<=h.y1;y++)for(let x=h.x0;x<=h.x1;x++){const k=I(x,y),edge=x===h.x0||x===h.x1||y===h.y0||y===h.y1;bid[k]=0;st[k]=edge?WALL:0}
    st[I(56,50)]=DOORO;const o={t:'shelf',x:47,y:47,b:0,inv:[]};OB=[o];oid[I(47,47)]=0;st[I(47,47)]=FURN;hordeInvalidate();
    P.x=62.5;P.y=50.5;walk([[54.5,50.5],[47.5,50.5],[47.5,48.5]],'run');
    P.haven={cell:I(47,47),kind:'shelf',entered:G.T};P.sneak=true;
    const e=soldier(57.5,50.5);e.tx=55.5;e.ty=50.5;spoorBegin(e);assert(e.scent,'finds the marks');let stood=0,caught=false;
    live(130,()=>{if(e.scent&&e.scent.ear)stood+=.05;if(P.haven)P.haven.press=hold(e)?1:0;if(!hiding()){caught=true;return false}return !!e.scent});
    return {stood,caught,e,air:P.haven&&P.haven.air}
  };
  const listening=e=>e.scent&&e.scent.ear;
  let r=cupboard('normal',()=>false);assert(r.caught&&r.stood>1.5&&r.e.s==='chase','breathing is heard '+JSON.stringify([r.stood,r.caught]));
  assert(told.some(m=>/숨소리를 들켰어요/.test(m)));
  for(const risk of ['story','normal','hard']){r=cupboard(risk,e=>listening(e)&&e.scent.ear.t>.6);assert(!r.caught&&r.stood>3&&!r.e.scent,risk+' holds out '+JSON.stringify([r.stood,r.caught,r.air]))}
  r=cupboard('story',()=>false);assert(!r.caught&&r.stood>3,'the story forgives');
  // Out of air: a gasp, a moment without the button, then it comes back.
  reset();P.haven={cell:0,kind:'shelf',entered:G.T,press:1};for(let i=0;i<150;i++)breathTick(.05);
  assert(P.haven.choke>0||P.haven.air<1);P.haven.press=0;for(let i=0;i<140;i++)breathTick(.05);assert(P.haven.air===1&&!(P.haven.choke>0));
  // A search never outlives the journey's save, and the lesson has none of it.
  reset();walk([[60.5,50.5]],'run');lesson={};const n=spoorList().length;walk([[70.5,50.5]],'run');assert.equal(spoorList().length,n);e=soldier(60.5,50.5);assert(!spoorBegin(e));lesson=null;
  console.log('footprints, doors, combing, breath and relief passed')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
