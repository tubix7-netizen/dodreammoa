/* Pursuers who do not fall at the first blow, call each other and follow steps. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById:()=>null},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=say=openMap=sfx=()=>{};OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(77);const told=[];toast=m=>told.push(m);
  function reset(risk='normal',weapon='axe'){
    st.fill(0);fl.fill(0);bid.fill(-1);bhp.fill(0);oid.fill(-1);BL=[];OB=[];G=newG(4,'d7');G.ev.survivor={risk};G.T=12*60;
    P=newPlayer(50.5,50.5);EN=[];NZ=[];FX=[];GI=[];P.fa=0;P.eq.main=give(weapon,1);IN.kx=IN.ky=IN.jx=IN.jy=0;ATKH=false;hordeInvalidate();computeVis();PFT=0
  }
  const ticks=(t,f,dt=1/60)=>{for(let i=0;i<Math.round(t/dt);i++){update(dt);f&&f(i*dt)}};
  const foe=(d,s='chase',t='shade',y=0)=>{const e=spawnE(t,P.x+d,P.y+y,s);e.fa=Math.PI;computeVis();return e};
  const hard=e=>{P.stumbleT=0;hitE(e,40,1,true,'finish')};

  // Beaten once they faint, and there is time to run. They stand up again
  // with half of their strength and have lost the player.
  for(const [risk,sleep,rises] of [['story',16,1],['normal',12,1],['hard',9,2]]){
    reset(risk);let e=foe(1.2);
    for(let turn=1;turn<=rises;turn++){
      e.hp=10;hitE(e,40,1,false,'axe');
      assert(!e.dead&&e.fall===sleep&&e.faint===sleep&&e.up===turn&&e.hp>=ET.shade.hp*.34,risk);assert.equal(G.stats.kills,0);
      P.x-=30;P.guardT=999;for(let i=0;i<Math.round((sleep-.2)/.05);i++)updE(e,.05,30);
      assert(e.fall>0&&!e.dead);for(let i=0;i<8;i++)updE(e,.05,30);
      assert(!(e.fall>0)&&!e.faint&&e.s==='go'&&!e.seen&&e.hunt>0,risk+' wakes and searches');P.x+=30
    }
    e.hp=10;hitE(e,40,1,false,'axe');assert(e.dead&&G.stats.kills===1,risk+' is beaten for good')
  }
  assert(told.some(m=>/기절/.test(m)));
  // A mob at the gate does not get up, a mark from an older save keeps its share.
  reset();let e=spawnE('shade',52,50.5,'horde');e.hp=5;hitE(e,9,1,false);assert(e.dead);
  reset();e=spawnE('brute',52,50.5,'wander');e.hp=65;delete G.ev.grit;G.ev.cave={foes:[['shade',1,1,15,'wander',1,1,0]]};gritSave();
  assert.equal(e.hp,ET.brute.hp/2);assert.equal(G.ev.cave.foes[0][3],ET.shade.hp/2);gritSave();assert.equal(e.hp,ET.brute.hp/2);

  // Swinging an axe without a pause for ten seconds is not a cheap win,
  // while every push and heavy blow gives a head start.
  reset();e=foe(1.1);let first=0,downs=0,was=0;P.hp=1e4;
  ATKH=true;ticks(10,t=>{P.sta=100;P.hp=1e4;if(e.fall>0&&!was)downs++;was=e.fall>0;if(e.dead&&!first)first=t});ATKH=false;
  assert(!first||first>5,'too cheap: '+first);assert(downs>=1);

  // Nobody can be held on the ground: after standing up they only reel.
  reset('normal','stick');unEq(P.eq.main);e=foe(.8);P.hp=1e4;let low=0,longest=0,run=0;
  ticks(20,()=>{P.sta=100;P.hp=1e4;P.guardT=1;if(P.shoveCd<=0)shove(e.x,e.y);if(e.fall>0){low++;run++;longest=Math.max(longest,run)}else run=0});
  assert(!e.dead&&low/1200>.15&&low/1200<.62,'share on the ground '+low/1200);assert(longest/60<5.2,'longest '+longest/60);
  // The first push already buys more than two seconds.
  reset();e=foe(.8);shove(e.x,e.y);assert(e.fall>2.5);

  // One who notices calls the others within earshot. A wall muffles the cry.
  const near=risk=>{reset(risk);const a=foe(4);const all=[6,7,8,9,10,11].map((d,i)=>{const o=foe(d,'wander','shade',(i%3)-1);o.wt=50;return o});
    a.tx=P.x;a.ty=P.y;hordeAlert(a);return all.filter(o=>o.s==='go'&&o.tx===a.tx&&o.hunt>0).length};
  assert.deepEqual(['story','normal','hard'].map(near),[2,4,6]);
  reset();e=foe(4);const behind=foe(12,'wander'),open=foe(12,'wander');open.x=50.5;open.y=58.5;for(let y=30;y<70;y++)st[I(56,y)]=WALL;hordeInvalidate();e.tx=P.x;e.ty=P.y;hordeAlert(e);assert.equal(behind.s,'wander');assert.equal(open.s,'go');
  // The cry is repeated during the chase, and those who come see for themselves.
  reset();P.hp=1e4;e=foe(5);const friend=foe(16,'wander');friend.wt=99;let calls=0;const alarm=hordeAlert;hordeAlert=x=>{calls++;return alarm(x)};
  ticks(14,()=>{P.hp=1e4;P.guardT=1;P.x=50.5;P.y=50.5});hordeAlert=alarm;assert(calls>=2,'calls '+calls);

  // Out of sight, steps lead them on. Without a sound they stay behind.
  const follow=(pace,sneak,seed,silent=false)=>{
    // Search turns are randomized. Replay the same turns in silence so
    // a coincidental sweep along the wall is not mistaken for tracking.
    Math.random=mulberry(seed);
    reset();for(let y=40;y<=60;y++)st[I(48,y)]=WALL;hordeInvalidate();
    const h=foe(-1.2);h.x=47;h.y=50.5;h.seen=0;h.lost=.2;h.tx=47;h.ty=50.5;P.x=50.5;P.y=50.5;P.sneak=sneak;
    let from=stealthMemory(),kept=0,heard=false,route=[];
    for(let i=0;i<Math.round(9/.05);i++){
      P.y+=pace*.05;
      if(!silent&&i%6===0){const z=[P.x,P.y,sneak?.42:7,1];z.foot=true;NZ.push(z)}
      updE(h,.05,hyp(h.x-P.x,h.y-P.y));hearNoise();
      if(h.s==='chase')kept+=.05;
      if(h.trail>0)heard=true;
      route.push([h.x,h.y,h.tx,h.ty,h.s])
    }
    return {kept,y:h.y,heard,from,route}
  };
  const beforeHearing=Math.random;
  for(const seed of [0,1,2,3,77]){
    const loud=follow(.8,false,seed),quiet=follow(.8,true,seed),silent=follow(.8,true,seed,true);
    assert(loud.heard&&loud.kept>8.5&&loud.y>52.5,'follows the steps, seed '+seed);
    assert(!quiet.heard&&quiet.kept<quiet.from+.3,'loses a quiet one, seed '+seed);
    assert.deepEqual(quiet.route,silent.route,'no step through masonry, seed '+seed)
  }
  Math.random=beforeHearing;
  // An idle one goes to the place where it heard somebody run.
  reset();e=foe(6,'wander');e.fa=0;e.wt=20;const z=[P.x,P.y,7,1];z.foot=true;NZ.push(z);hearNoise();
  assert(e.s==='go'&&Math.abs(e.tx-P.x)<.01&&e.gt>4&&e.probes===1);
  // A thrown stone still draws a hunter away who cannot see the player.
  reset();e=foe(6);e.seen=0;e.lost=1;stealthStone(P.x+6,P.y+5);hearNoise();assert(e.s==='go'&&e.lured);

  // A house is no way out. Whoever sees the player run inside breaks the door,
  // comes in and searches as long as the player stays there.
  const house=(risk,locked)=>{
    reset(risk);const b={id:0,x0:44,y0:46,x1:54,y1:54,type:'house',prot:0,sty:0};BL=[b];
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){const k=I(x,y),edge=x===b.x0||x===b.x1||y===b.y0||y===b.y1;bid[k]=0;st[k]=edge?WALL:0}
    for(const [x,y] of [[54,50],[44,50]]){const k=I(x,y);st[k]=DOOR;lck[k]=locked===null?0:1;shp[k]=locked?400:30}
    hordeInvalidate();P.x=46.5;P.y=52.5;P.guardT=1e4;P.hp=1e4;const h=foe(0);h.x=58.5;h.y=50.5;h.tx=54.9;h.ty=50.5;h.seen=1;h.lost=0;return h
  };
  const live=(h,t,f)=>{for(let i=0;i<Math.round(t/.05);i++){G.T+=0;updE(h,.05,hyp(h.x-P.x,h.y-P.y));hingeTick(.05);hordeBudget=0;NZ.length=0;P.hp=1e4;P.guardT=1e4;f&&f(i*.05)}};
  for(const risk of ['story','normal','hard']){let h=house(risk,true);live(h,30);assert(h.s==='chase'&&h.den===0,risk+' waits at a locked door '+h.s);}
  let h=house('normal',false),inside=0;live(h,30,()=>{if(bid[I(h.x|0,h.y|0)]===0&&st[I(h.x|0,h.y|0)]===0)inside++});assert(h.s==='chase'&&inside>100&&!(shp[I(54,50)]>0),'breaks in '+inside);
  // The same door without a lock: every kind just opens it, and it stays whole.
  for(const kind of ['shade','brute','legion']){let first=99,down=99;
    h=house('normal',null);h.t=kind;live(h,14,t=>{if(first>90&&bid[I(h.x|0,h.y|0)]===0&&h.x<53.8)first=t});assert(first<7,kind+' walks in after '+first);assert.equal(shp[I(54,50)],30);assert.notEqual(st[I(54,50)],DOORB);
    h=house('normal',false);h.t=kind;shp[I(54,50)]=70;live(h,70,t=>{if(down>90&&st[I(54,50)]===DOORB)down=t});assert(down>7&&down<70,kind+' needs '+down+' for a locked door')}
  // In a cupboard they pass by in the end, and outside a quiet one gets away.
  h=house('normal',true);live(h,3);P.haven={cell:I(46,52),kind:'shelf',entered:G.T};live(h,8);assert.equal(h.s,'chase','searches the rooms first');live(h,14);assert.notEqual(h.s,'chase','gives up on a cupboard');P.haven=null;
  h=house('normal',true);live(h,3);P.x=30.5;P.y=70.5;P.sneak=true;live(h,stealthMemory()+3);assert.notEqual(h.s,'chase','the back door is a way out');
  // Nobody who did not see or hear the door knows about it.
  h=house('normal',true);h.x=80.5;h.y=50.5;h.tx=80;h.ty=50.5;h.seen=0;h.lost=3;live(h,stealthMemory()+2);assert.notEqual(h.s,'chase');

  // The sign at the top: how long they stay down, and that steps are heard.
  let html='';setHtml=(id,h)=>{html=h};$s=()=>({dataset:{}});
  reset();e=foe(2);e.fall=e.faint=9;pursuitHud();assert(/쓰러졌어요/.test(html)&&/달아나세요 · 9초/.test(html));
  e.fall=0;e.seen=0;e.trail=1;pursuitHud();assert(/발소리를 따라와요/.test(html));
  e.den=0;pursuitHud();assert(/집을 에워쌌어요/.test(html));e.den=-1;
  console.log('knock-outs, cries, footsteps, searches and houses passed')
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'('+tests.toString()+')();\n})();'),shell);
