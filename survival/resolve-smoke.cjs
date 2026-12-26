// node survival/resolve-smoke.cjs
// Discovery is gated by recognition, independent of the render/update rate.
// None of the reflex should steer, immobilise or reveal the player.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/game.js','utf8'),disk=new Map();
let now=1000;
const shell={window:{},document:{hidden:false,getElementById(){return null}},console,assert,
  performance:{now:()=>now},pass:ms=>{now+=ms},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
function run(){
  const sounds=[],cues=[],messages=[];
  showIntro=say=hideScr=hud=()=>{};
  toast=m=>messages.push(m);sfx=n=>cues.push(n);sfxAt=()=>{};
  foleyPlay=(name,x,y,gain)=>{if(name==='flinch')sounds.push({x,y,gain})};
  function fresh(xp=0,view='first'){
    Math.random=mulberry(31);
    st.fill(0);fl.fill(0);oid.fill(-1);bid.fill(-1);bhp.fill(0);TF.fill(20);seen.fill(1);BL=[];OB=[];
    G=newG(4,'d40');G.home=-1;G.T=4*DAYMIN+12*60;
    G.ev.survivor={risk:'normal',job:'scout',view,playMode:view==='quarter'?'adventure':'survival'};
    G.ev.spies={day:day(),n:9,next:1e9};G.ev.camp={crew:[],log:[],meals:0,expiry:[],stock:{},last:G.T};
    P=newPlayer(60.5,60.5);P.fa=0;P.xp.faith=xp;P.fear=0;
    EN=[];NZ=[];FX=[];GI=[];PFT=0;PANEL=null;STATE='play';OPT.snd=OPT.dread=1;
    OPT.tipDone=1;OPT.navLearned=1;stillView={matches:false};document.hidden=false;
    IN.kx=IN.ky=IN.jx=IN.jy=0;ATKH=false;hordeInvalidate();computeVis();
    discovery=flinch=null;dreadReset(performance.now());sounds.length=cues.length=messages.length=0;
    assert.equal(playingView(),view)
  }
  const foe=(kind='legion',d=4)=>Object.assign(spawnE(kind,P.x+d,P.y,'wander'),{fa:Math.PI,wt:60,wx:0,wy:0});
  const step=(e,dt=.05)=>{pass(dt*1000);updE(e,dt,hyp(e.x-P.x,e.y-P.y))};
  const see=e=>{e.aw=.999;step(e);assert.equal(e.s,'chase');assert.equal(e.seen,1)};
  const sample=t=>startleFrame(performance.now()+t);
  const player=()=>[P.x,P.y,P.fa,fpPitch,P.hp,P.sta,P.ene,P.act,P.shoveT,P.grabT,P.swing,P.hurtT,SHK,IN.kx,IN.ky,NZ.length];

  // At the exact faith thresholds, both the body and sound settle in steps.
  for(const view of ['first','third','quarter']){
    let prior=2,gain=2;
    for(const [xp,level] of [[0,0],[20,1],[60,2],[140,3],[260,4],[450,5]]){
      fresh(xp,view);
      const e=foe(),before=player();step(e);
      assert(e.aw>0&&e.aw<1);assert(!discovery&&!sample(60),'only suspicious');
      see(e);assert.deepEqual(player(),before);
      assert.equal(skill('faith'),level);
      assert(Math.abs(P.fear-5*Math.max(0,1-level/3))<1e-8);
      assert.equal(sounds.length,+(level<3));
      if(level<3){
        assert.equal(sounds[0].x,null);assert.equal(sounds[0].y,null);
        assert(sounds[0].gain>0&&sounds[0].gain<gain);gain=sounds[0].gain;
        const k=sample(123).jolt;assert(k>0&&k<prior);prior=k;
        assert(sample(70).blink>sample(145).blink&&sample(180).brace>sample(70).brace);
        for(const fps of [15,30,60,120]){
          let max=0;
          for(let t=0;t<1240;t+=1000/fps){
            const pose=sample(t);assert(pose&&Object.values(pose).every(Number.isFinite));
            max=Math.max(max,pose.jolt)
          }
          assert(Math.abs(max-k)<.01)
        }
        assert.equal(sample(1240),null);assert.deepEqual(player(),before)
      }else assert(!sample(113)&&!discovery);
      for(let i=0;i<4;i++)step(e);
      vigilTick(performance.now());
      assert(!cues.includes('sting')&&!cues.includes('heart'),'no second jolt on entering chase');
      assert.equal(sounds.length,+(level<3))
    }
  }

  // A passing noise and a shadow held at the fireline are not discoveries.
  fresh();{
    const e=foe('shade');e.fa=0;e.hear=2;e.s='go';step(e);
    assert(!discovery&&!sounds.length&&P.fear===0);
    e.fa=Math.PI;e.x=P.x+3.2;P.eq.off=give('torch',1);P.lampOn=true;
    step(e);assert(e.fireWait>0&&e.s==='chase');vigilTick(performance.now());
    assert(!discovery&&!sounds.length&&P.fear===0&&!cues.includes('sting'))
  }
  // Further observers join the same hunt. Only a new encounter re-arms.
  fresh();{
    const e=foe('shade');see(e);
    const first=discovery.at;spotted(foe(),4);assert.equal(sounds.length,1);
    pass(8700);vigilTick(performance.now());spotted(e,4);
    assert.equal(discovery.at,first);assert.equal(sounds.length,1);assert.equal(P.fear,5);
    EN=[];pass(3000);vigilTick(performance.now());see(foe());
    assert.equal(sounds.length,2);assert(discovery.at>first);assert.equal(P.fear,5)
  }
  for(const xp of [0,140]){
    fresh(xp);const spy=foe('informer');spy.aw=.999;step(spy);
    assert.equal(spy.job,'point');assert.equal(sounds.length,xp?0:1);
    assert.equal(P.fear,xp?0:4);assert(!cues.includes('sting'));
    fresh(xp);const guard=foe('legion',1.5);
    const c=I(60,61);oid[c]=0;OB=[{x:60,y:61,t:'closet'}];
    P.haven={cell:c,hold:0};guard.scent={ear:{t:0,len:2,sus:.999},hot:1};
    spoorEar(guard,.12);assert(!hiding()&&guard.s==='chase');
    assert.equal(sounds.length,xp?0:1);assert.equal(P.fear,xp?0:14);
    assert.equal(SHK,0);assert.equal(!!sample(111),xp===0)
  }
  // Even an overloaded renderer that drops the second frame gets the blink.
  fresh();frameTime=.0667;see(foe());
  assert(sample(0).blink>.75&&sample(0).jolt>.42);
  assert(sample(310).brace>.74);assert(!sample(1241));frameTime=1/60;
  fresh();OPT.snd=0;see(foe());assert(!sounds.length&&sample(100));
  fresh();OPT.dread=0;see(foe());assert(!sounds.length&&!sample(100)&&P.fear===5);
  fresh();stillView.matches=true;see(foe());assert(sounds.length===1&&!sample(100));
  fresh();document.hidden=true;see(foe());assert(!sounds.length&&!sample(100));
  fresh();see(foe());PANEL='menu';vigilFrame(performance.now());PANEL=null;assert(!sample(180));
  fresh();see(foe());resetView();assert(!sample(90));
  fresh();see(foe());caveRefresh();assert(!sample(90)&&!discovery);
  fresh(139);see(foe());assert(sample(50));faithGain(1);
  assert.equal(skill('faith'),3);assert(!sample(142));assert(messages.some(m=>m.includes('놀라지 않아요')));
  fresh();{
    const e=foe('shade');e.y+=2;spotted(e,4.5);
    assert(sample(80).side>0);e.y-=4;P.fa=Math.PI;
    assert(sample(200).side>0,'reflex must not track the attacker')
  }
  // Experience changes a real, player-initiated counter, never grants a hit.
  for(const view of ['first','third','quarter']){
    let last=0,drag=99,steady=-1;
    for(const [lv,xp] of [0,20,60,140,260,450].entries()){
      fresh(xp,view);pressurePose=readyPose=0;
      const e=foe('brute',3.4);see(e);computeVis();
      P.fear=100;P.ene=P.sta=90;
      const before=player();
      for(let i=0;i<60;i++)faceDanger(1/60);
      assert(pressurePose>.95);
      if(lv>=3){assert(readyPose>last);last=readyPose}else assert(!readyPose);
      assert.deepEqual(player(),before);assert(!P.strike&&!P.riposteT);
      assert(strikeDrag()<drag);drag=strikeDrag();assert(fightSteady()>steady);steady=fightSteady();
      if(lv===5){
        assert.equal(drag,1);assert.equal(strikeWild(),0);
        const a={lb:'문 열기',d:2};heartHands(a);assert.equal(a.d,2);assert(!a.slip);
        for(let i=0;i<240;i++)assert(!heartTrip(.1,true,true));
        P.ene=0;assert(strikeDrag()>2);P.ene=90;
        P.fa=Math.PI;for(let i=0;i<90;i++)faceDanger(.025);assert.equal(readyPose,0);
        P.fa=0;VIS[countryCell(e)]=0;faceDanger(.15);assert.equal(readyPose,0);
        computeVis();faceDanger(.15);assert(readyPose>0);
        stillView.matches=true;faceDanger(.15);assert.equal(readyPose,0);stillView.matches=false
      }
      P.eq.main=give('staff',1);e.x=P.x+1.12;e.wind=.2;P.sta=100;
      shove(e.x,e.y);faceDanger(.02);assert.equal(readyPose,0);assert(!P.strike);
      assert.equal(P.shoveT,.98);assert(Math.abs(P.riposteT-[1.18,1.18,1.18,1.36,1.54,1.72][lv])<1e-6);
      if(lv===5){
        P.riposteT-=1.48;P.atkT=P.shoveT=0;attack(e.x,e.y);
        assert(P.strike&&P.strike.counter);assert.equal(P.riposteT,0)
      }
    }
    fresh(450,view);const foeLate=foe('brute',1.12);shove(foeLate.x,foeLate.y);
    assert(!P.riposteT,'an unopposed shove grants no counter')
  }
  // Low graphics can recover from sustained software rendering stalls.
  OPT.low=1;fpBudget.stalls=0;fpBudgetTick(.16);fpBudgetTick(.03);
  assert.equal(fpBudget.stalls,0);document.hidden=true;
  for(let i=0;i<10;i++)fpBudgetTick(.21);
  assert.equal(fpBudget.stalls,0);document.hidden=false;
  for(let i=0;i<8;i++)fpBudgetTick(.18);
  assert.equal(fpBudget.stalls,8);fpBudgetTick(.014);assert.equal(fpBudget.stalls,8);OPT.low=0;

  // A mid-flinch save carries faith, never the movement or the audio gate.
  OPT.snd=0;
  for(let n=1;n<=3;n++){
    assert(slotActivate(n));const view=['quarter','first','third'][n-1];
    setup={job:'scout',trait:'plain',risk:'normal',death:'legacy',view,
      playMode:n===1?'adventure':'survival'};
    beginJourney('d40',5555);PANEL=null;STATE='play';P.xp.faith=[0,60,140][n-1];
    spotted({x:P.x+3,y:P.y},3);assert.equal(!!sample(110),n!==3);saveGame();
    assert(!window.__svSaveErr);assert(hasSave());
    loadGame(hasSave());sessionStart(false);
    assert(!discovery&&!flinch&&!sample(102));assert.equal(fpBudget.stalls,0);assert.equal(playingView(),view);
    assert.equal(skill('faith'),[0,2,3][n-1])
  }
  console.log('Resolve OK: 3 cameras, faith 0–5, recognition, torch, cover, encounter gate, motion and save slots')
}
vm.createContext(shell);
vm.runInContext(source.replace('\nwindow.__sv=',()=>'\n('+run.toString()+')();\nwindow.__sv='),shell);
