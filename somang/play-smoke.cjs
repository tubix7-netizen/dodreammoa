// node somang/play-smoke.cjs            everything, its parts side by side
// node somang/play-smoke.cjs tower      one part: frame gear snow road tower fair sky stairs jump nest train hymn
// The playground without a screen: every stage of its games can be won,
// its three tasks can be done, prizes, skills, stickers and saves hold, and
// the puzzle's winning run and gift boxes count what they should.
'use strict';
const PARTS=['frame','gear','snow','road','tower','tower1','tower2','fair','sky','skywide','stairs','jump','nest','train','hymn'],ONLY=process.argv[2];
if(!ONLY){
  const {spawn}=require('node:child_process');let left=PARTS.length,bad=0;
  for(const p of PARTS){const c=spawn(process.execPath,[__filename,p],{stdio:'inherit'});c.on('exit',code=>{bad+=!!code;if(!--left){console.log(bad?'playground: '+bad+' parts failed':'playground: all parts passed');process.exit(bad?1:0)}})}
}else{
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
let day='2026-1-1';
class Clock extends Date{constructor(...a){a.length?super(...a):super(day)}}
const ctx=vm.createContext({document:{},console,Math,Date:Clock});ctx.globalThis=ctx;
ctx.HavenToolbox={TICKETS:[],ticket(S){if((S.tickets||0)>=2)return false;S.tickets=(S.tickets||0)+1;return true},left:S=>S.left||['a','b','c'],box:S=>({tickets:S.tickets||0})};
for(const f of ['play-art.js','playground.js','luck.js','play-gear.js','play-trail.js','play-luck.js','play-snow.js','play-guard.js','play-tower.js','play-fair.js','play-sky.js','play-stairs.js','play-jump.js','play-nest.js','play-train.js','hymn-songs.js','play-hymn.js','play-disc.js','treasure.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx,{filename:f});
const {HavenPlay:P,HavenArt:A,PlaySnow:Snow,PlayGuard:Guard,PlayTower:Tower,PlayFair:Fair,PlaySky:Sky,PlayStairs:Stairs,PlayJump:Jump,PlayNest:Nest,PlayTrain:Train,PlayHymn:Hymn,HavenTreasure:T,HavenGear:G,PlayTrail:W}=ctx;
const plain=o=>JSON.parse(JSON.stringify(o)),LAST=P.GAMES.snow.last,each=f=>{for(let l=1;l<=LAST;l++)f(l)};
const bits=m=>assert(m.length===3&&m[0]===1&&m.every(v=>v===0||v===1),'three tasks');
const parts={
frame(){
  // Two games stand open; every finished chapter opens two more, and nobody loses a game already played.
  {const seven={where:n=>({town:Math.floor(n/150),chapter:[0,35,75,115].filter(b=>n%150>=b).length-1})};ctx.Seven=seven;const S={post:{cleared:0},play:{}},open=()=>P.KINDS.filter(k=>P.opened(S,k)).sort().join();
    assert.equal(open(),'road,snow');assert.equal(P.later(S),'tower');assert.equal(P.until(S),35);S.post.cleared=35;assert.equal(open(),'road,snow,stairs,tower');S.post.cleared=75;assert.equal(P.KINDS.filter(k=>P.opened(S,k)).length,Math.min(6,P.KINDS.length));S.post.cleared=1080;assert.equal(open(),[...P.KINDS].sort().join());assert.equal(P.later(S),'');
    const old={post:{cleared:3},play:{best:{fair:4},stars:{fair:[1,2,3,1]},marks:{fair:[1,3,7,1]}}};assert(P.opened(old,'fair')&&!P.opened(old,'tower'));
    for(let i=0;i<40;i++){const w=ctx.PlayTrail.box(old);for(const q of w.ask){assert(!q.k||P.opened(old,q.k));assert.notEqual(q.id,'song')}w.ask.length=0}delete ctx.Seven}
  // Lucky cards: one stage in five, once; every game that deals them asks the same rule.
  assert.equal(Array.from({length:50},(_,i)=>ctx.PlayLuck.holds(i+1)).filter(Boolean).length,10);
  for(const f of ['snow','guard','tower','fair','sky','stairs','jump','nest','train'])assert.match(fs.readFileSync(path.join(__dirname,'play-'+f+'.js'),'utf8'),/PlayLuck\.holds\(level\)/,f+' deals seldom');
  assert.equal(LAST,50);for(const k of P.KINDS){assert.equal(P.GAMES[k].last,k==='hymn'?175:50);assert.equal(P.GAMES[k].lands.length,5);assert.equal(P.SKILLS[k].length,k==='hymn'?0:4)}
  // Every strip lies inside its sheet, and every picture that is asked for is there.
  const sizes={},size=n=>sizes[n]??=(()=>{const b=fs.readFileSync(path.join(__dirname,'art',n+'.webp'));assert.equal(b.toString('latin1',8,12),'WEBP');const k=b.toString('latin1',12,16);if(k==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(k==='VP8L'){const v=b.readUInt32LE(21);return [1+(v&16383),1+(v>>>14&16383)]}return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]})();
  for(const [n,[s,x,y,w,h,f,ax,ay,full,pitch]] of Object.entries(A.at)){const [W,H]=size(s);assert(f>=1&&x>=0&&y>=0&&x+(pitch||w+2)*(f-1)+w<=W&&y+h<=H,'strip '+n);assert(full>0&&Number.isFinite(ax+ay),n)}
  for(const k of P.KINDS){for(const id of [...P.BOOK[k],P.GAMES[k].pic,...P.GAMES[k].boss])assert(A.at[id],k+' needs '+id);for(const q of P.SKILLS[k])assert(A.at[q[1]],'skill picture '+q[1])}
  for(const q of Object.values(Guard.CARDS))assert(A.at[q[2]],'card '+q[2]);
  const games={snow:Snow,road:Guard,tower:Tower,fair:Fair,sky:Sky,stairs:Stairs,jump:Jump,nest:Nest,train:Train,hymn:Hymn};
  for(const k of P.KINDS)each(l=>{const g=games[k].goals(l);assert.equal(g.length,3);for(const q of g)assert(A.at[q.pic]&&q.t.length<=14,k+' '+l+' '+q.pic+' '+q.t);const list=games[k].sheets(l);assert(list.length&&list.every(n=>fs.existsSync(path.join(__dirname,'art',n+'.webp'))),k+' '+l+' '+list)});
  // Prizes: a first win pays best, the first of the day pays double, and a
  // broken or edited save is tidied instead of trusted.
  const S={market:{coins:0},res:{}},a=P.prize(S,'snow',1,3);assert(a.fresh&&a.daily&&a.coins>0&&a.res.wood>0);
  let got=P.record(S,'snow',1,1,['imp','nobody','imp']);assert.equal(got.candy,1);assert.deepEqual(plain(got.stickers),['imp']);assert.equal(P.next(S,'snow'),2);
  got=P.record(S,'snow',1,6);assert.equal(got.now,7);assert.equal(got.candy,2,'only new tasks give candy');assert.equal(P.record(S,'snow',1,7).candy,0);assert.equal(P.total(S),3);
  const again=P.prize(S,'snow',1,3);assert(!again.fresh&&!again.daily&&again.coins<a.coins/2);
  day='2026-1-2';assert(P.prize(S,'snow',1,3).daily,'a new day pays double again');
  assert(P.prize(S,'fair',50,3,99999).coins<=400,'the market day cannot flood the purse');
  for(const k of ['snow','road','tower','hymn'])for(const l of [1,12,30,50]){const w=P.prize({market:{coins:0},res:{}},k,l,3),n=Object.values(w.res).reduce((x,y)=>x+y);assert(w.coins<=12&&n>=20,k+' '+l+' '+w.coins+' '+n)}
  // Candy buys skills, each step dearer, five steps in all.
  assert.equal(P.raise(S,'road',0),true);assert.equal(P.box(S).candy,1);assert.equal(P.raise(S,'road',0),false);P.box(S).candy=999;let steps=1;while(P.raise(S,'road',0))steps++;assert.equal(steps,5);assert.equal(P.skill(S,'road')[0],5);assert.equal(P.price(S,'road',0),0);
  // A full page of the sticker book is paid once.
  for(const k of P.KINDS){assert.equal(P.pagePrize(S,k),0);P.stick(S,k,P.BOOK[k])}
  const all=P.pageDone(S,'tower');assert(all);assert.equal(P.pagePrize(S,'tower'),10);assert.equal(P.pagePrize(S,'tower'),0);
  for(let l=2;l<=5;l++)P.record(S,'snow',l,7);assert.equal(P.chests(S),1);const chest=P.openChest(S);assert(chest.coins>=30&&S.market.coins===chest.coins);assert.equal(P.openChest(S),null);
  P.record(S,'road',10,1);assert.equal(P.box(S).marks.road.length,10);assert.equal(P.box(S).best.road,10);
  // The hymn drum is free: every song is open in every flavour from the first day.
  const F={market:{coins:0},res:{}};for(let q=0;q<5;q++){assert(P.may(F,'hymn',q*10+1));assert(P.may(F,'hymn',q*10+2))}assert(!P.may(F,'snow',11));assert.equal(P.next(F,'hymn'),1);
  assert(P.prize(F,'hymn',41,1).fresh);P.record(F,'hymn',41,1);assert(P.may(F,'hymn',175)&&!P.may(F,'hymn',176)&&!P.may(F,'hymn',1.5)&&!P.did(F,'hymn',40)&&P.did(F,'hymn',41));assert(!P.prize(F,'hymn',41,1).fresh&&P.prize(F,'hymn',1,1).fresh);
  P.box(F).song=130;assert.equal(P.next(F,'hymn'),130);P.record(F,'hymn',130,7);P.score(F,130,777);assert(P.did(F,'hymn',130)&&P.box(F).marks.hymn[129]===7&&P.box(JSON.parse(JSON.stringify(F))).top[129]===777,'songs past the fiftieth are kept');assert.equal(P.openTo(F,'hymn'),4);assert.equal(P.openTo(F,'snow'),0);assert(!P.may(F,'hymn',0));
  // Saves of the old playground keep their stars, and get candy for them.
  const old={play:{best:{snow:3,road:0,tower:2,fair:0},stars:{snow:[3,2,1],road:[],tower:[1,3],fair:[]},chest:1,got:['snow'],day}};
  assert.deepEqual(plain(P.box(old).marks.snow),[7,3,1]);assert.equal(P.box(old).candy,10);assert.equal(P.total(old),10);assert.equal(P.box(old).best.tower,2);
  // Candy once spent on the drum's skills comes back.
  const spent={play:{marks:{},skill:{hymn:[2,1,0,0]},candy:1,day}},back=1+P.COST[0]*2+P.COST[1];assert.equal(P.box(spent).candy,back);assert.equal(P.box(spent).candy,back);
  const bad={play:{best:{snow:999,road:2.5,tower:'x',fair:-3},stars:{snow:[9,'a',2],tower:7},marks:{snow:[99,'a',2]},skill:{snow:[99,-1,'x']},candy:-5,book:['imp','x',7],page:'no',chest:'many',got:['snow','nope','snow'],day}};
  const b=plain(P.box(bad));for(const k of P.KINDS){assert(b.best[k]>=0&&b.best[k]<=P.GAMES[k].last&&Number.isInteger(b.best[k]));assert(b.marks[k].every(v=>v>=0&&v<=7));assert(b.skill[k].length===(k==='hymn'?0:4)&&b.skill[k].every(v=>v>=0&&v<=5))}assert(b.candy>=0&&b.chest>=0);assert.deepEqual(b.book,['imp']);assert.deepEqual(b.got,['snow']);

  // Winning puzzles in a row: one more special piece each time, three at most.
  const W={market:{coins:0},res:{}};
  assert.equal(T.gift(W),0);for(let i=1;i<=5;i++){assert(T.after(W,{won:true},60,true));assert.equal(T.gift(W),Math.min(3,i))}
  T.after(W,{won:false},20,false);assert.equal(T.run(W),5,'gathering freely does not break a run');
  T.after(W,{won:false},0,true);assert.equal(T.run(W),0);assert.equal(T.box(W).best,5);
  W.run={n:'lots',best:-1};assert.equal(T.run(W),0);
  for(let i=0;i<300;i++){
    const list=T.boxes(W,{});assert.equal(list.length,3);
    assert(list.filter(b=>b.kind==='coin').every(b=>b.n<=4),'a puzzle gives few coins');
    for(const b of list){assert(b.n>0&&Number.isSafeInteger(b.n));assert(T.take(W,b))}
  }
  assert(Object.values(W.res).every(Number.isSafeInteger)&&Number.isSafeInteger(W.market.coins)&&W.tickets<=2);
},
gear(){
  // 보물과 별길: what is pulled out of the machine, struck stronger and carried along.
  const fresh=()=>({market:{coins:0},res:{}}),seq=(...l)=>{let i=0;return ()=>l[i++%l.length]};
  for(const k of G.GAMES){assert.equal(G.GEAR[k].length,6);for(const g of G.GEAR[k]){assert(A.at[g.pic],'treasure picture '+g.pic);assert(g.name.length<=9&&g.wake.length===2&&g.line(g.base).length<=20,g.name)}for(const q of Object.values(G.TWIST[k]))assert(A.at[q[1]]&&q[2].length<=20,q[0])}
  assert(!G.GAMES.includes('hymn'),'the drum is only about its score');
  const S=fresh(),b=G.box(S);assert.equal(b.ball,3);b.ball=400;let won=0,row=0,worst=0;const lucky=P.dice(5);
  for(let i=0;i<400;i++){const g=G.draw(S,'snow',lucky);if(g.won){won++;row=0;assert(g.i>=0&&g.i<6)}else worst=Math.max(worst,++row)}
  assert(won>200&&won<340,'a capsule may be empty: '+won);assert(worst>=2&&worst<8,'but not for ever: '+worst);assert.equal(G.draw(S,'snow'),null);
  assert(b.lv.snow.every(v=>v>=1&&v<=G.TOP+1),b.lv.snow.join());assert(b.lv.snow.every(v=>v<=7),'the machine alone does not make it all: '+b.lv.snow);assert(b.dust>100);assert.equal(b.on.snow.length,G.slots(S,'snow'));
  assert.equal(G.wear(S,'snow',b.lv.snow.findIndex((_,i)=>!b.on.snow.includes(G.GEAR.snow[i].id))),true);
  // The forge: sure at first, a gamble later, never weaker, every slip warms it.
  const i=G.GEAR.snow.findIndex(g=>g.id===b.on.snow[0]);b.lv.snow[i]=1;b.dust=1e5;assert.equal(G.odds(S,'snow',i),1);assert(G.forge(S,'snow',i,()=>.99).ok);b.lv.snow[i]=13;const p=G.odds(S,'snow',i);assert(p<.3);
  const paid=b.dust;assert.equal(G.forge(S,'snow',i,()=>.999).ok,false);assert.equal(b.lv.snow[i],13);assert(b.dust<paid&&G.odds(S,'snow',i)>p);while(b.lv.snow[i]<=G.TOP)G.forge(S,'snow',i,()=>0);assert.equal(G.forge(S,'snow',i),null);b.dust=0;b.lv.snow[i]=3;assert.equal(G.forge(S,'snow',i),null);
  for(let l=1;l<G.TOP;l++)assert(G.cost(l)>G.cost(l-1));
  // Stages ask for more and more, and the endless road never ends.
  for(const k of G.GAMES){let last=-1;each(l=>{const st=G.stage(k,l);assert.equal(st.base,l);assert(st.rec>=last);last=st.rec});let rise=-1;for(let f=1;f<=200;f++){const st=G.stage(k,LAST+f);assert(st.base>=1&&st.base<=50&&st.rise>rise&&st.far===f&&(f%10===0)===(st.base%10===0));assert(!st.twist||G.TWIST[k][st.twist]);rise=st.rise}}
  const F=fresh();assert(!P.may(F,'snow',51));for(let l=1;l<=10;l++)P.record(F,'snow',l,7);assert(P.may(F,'snow',51)&&!P.may(F,'snow',52)&&!P.may(F,'hymn',176));P.record(F,'snow',51,1);assert(P.did(F,'snow',51)&&P.may(F,'snow',52));assert.equal(P.total(F),30,'floors give no stars');
  // A finished stage comes back with a twist, a new one does not.
  let twists=0;for(let q=0;q<12;q++){W.box(F).n=q;twists+=!!G.plan(F,'snow',7).twist}assert(twists>=6);assert.equal(G.plan(F,'snow',11).twist,'');assert.equal(G.plan(F,'snow',10).twist,'');
  // Lost games leave something too, golden ones twice as much.
  const lost=G.gain(F,'road',{won:false,level:5,part:.5}),win=G.gain(F,'road',{won:true,level:5,fresh:true}),gold=G.gain(F,'road',{won:true,level:5,fresh:true,gold:true});assert(lost.dust>0&&!lost.ball&&win.dust>lost.dust&&win.ball===1&&gold.dust===win.dust*2&&gold.ball===2);assert.equal(G.gain(F,'hymn',{won:true,level:3}).dust,0);
  // 선물길: a step for every game, a gift on every second stone, a box at the end.
  const R=fresh(),o=W.box(R);assert.equal(W.at(R),0);const seen=new Set();let gifts=0;for(let q=0;q<10;q++){const w=W.walk(R,'snow');assert.equal(w.steps,1);gifts+=w.got.length;for(const g of w.got){seen.add(g.kind);assert(Object.keys(g.pay).length>0&&Object.values(g.pay).every(n=>n>0))}}
  assert.equal(gifts,5);assert.equal(seen.size,5);assert.equal(W.at(R),0);assert.equal(W.lap(R),1);assert(R.market.coins>0&&P.box(R).candy>0);
  const w=W.walk(R,'road',{won:true,three:true});assert.equal(w.steps,3);assert(w.turn&&w.got.some(g=>g.at===2));
  let shine=0;for(let q=3;q<603;q++){o.n=q;shine+=W.gold(R)}assert(shine>50&&shine<150,'golden games are a surprise: '+shine);
  // Three wishes at a time, all different; each comes true and makes room for another.
  const Q=fresh(),all=new Set();for(let q=0;q<40;q++){const ask=W.box(Q).ask;assert.equal(ask.length,3);assert.equal(new Set(ask.map(a=>a.id)).size,3);const a=ask[q%3],kind=W.ASK[a.id];all.add(a.id);assert(A.at[kind.pic(a.k)],'wish picture '+a.id);assert(kind.line(a.k).length<=16);let done=[];for(let n=0;n<kind.need;n++){assert(!done.length);done=W.tell(Q,a.id,a.k)}assert.equal(done.length,1);assert(Object.keys(done[0].pay).length)}
  assert.equal(all.size,Object.keys(W.ASK).length,'every wish comes up');assert.equal(W.tell(Q,'nothing').length,0);
  // Broken saves are tidied.
  const bad={market:{coins:0},res:{},play:{gear:{ball:-3,dust:'x',given:true,lv:{snow:[99,-1,'a']},on:{snow:['axe','nope','axe']}},way:{n:-4,last:'zzz',ask:[{id:'none'},{id:'win',k:'hymn'},{id:'forge',have:99}]}}},g=G.box(bad),y=W.box(bad);
  assert.equal(g.ball,0);assert.equal(g.dust,0);assert.equal(g.lv.snow[0],G.TOP+1);assert.equal(g.on.snow.length,0);assert.equal(y.n,0);assert.equal(y.last,'');assert.equal(y.ask.length,3);assert.equal(y.ask[0].id,'forge');assert(y.ask[0].have<3);
  assert.equal((W.road(bad,{chip:()=>'',ui:()=>'',img:()=>''}).match(/<s /g)||[]).length,10);
  // Strength is felt: the same late stages, bare and with treasures.
  const kit=(k,v)=>{const T={play:{best:{[k]:50}}},c=G.box(T);c.lv[k]=[v,v,v,v,v,v];c.on[k]=G.GEAR[k].slice(1,5).map(g=>g.id);return G.stats(T,k)};
  const snow=(l,gear,sk)=>{const st=G.stage('snow',l),m=Snow.model(st.base,P.dice(l*31+7),[sk,sk,sk,sk],{gear,rise:st.rise,twist:st.twist});let t=0;while(!m.done&&t<420){m.step(1/30,Snow.pilot(m));if(m.offer)m.choose(0);m.events.length=0;t+=1/30}return !!m.done?.won};
  let poor=0,rich=0;for(let l=41;l<=50;l+=3){poor+=snow(l,{},0);rich+=snow(l,kit('snow',9),3)}assert(rich>=3&&rich>=poor+2,'treasures open the way: '+poor+' / '+rich)
},
snow(){
  // 눈나라 모닥불: a plain helper keeps every fire alive once its skills have grown.
  const run=(l,sk,steer=Snow.pilot,other=0)=>{const m=Snow.model(l,P.dice(l*31+7+other),sk);let t=0;while(!m.done&&t<420){m.step(1/30,steer(m));if(m.offer){assert(m.offer.length>0&&new Set(m.offer).size===m.offer.length);m.choose(0)}m.events.length=0;t+=1/30;assert(Number.isFinite(m.fuel+m.me.x+m.me.y),'snow '+l)}return {m,t}};
  let bare=0;const met=new Set();
  each(l=>{const g=Math.min(5,Math.floor(l/11)),sk=[g,g,g,g];let {m,t}=run(l,sk);if(!m.done?.won)({m,t}=run(l,sk,undefined,101));assert(m.done?.won,'snow '+l+' can be won');assert(t>20&&t<260,'snow '+l+' '+Math.round(t)+'s');bits(plain(m.marks()));for(const id of m.met)met.add(id)});
  for(let l=1;l<=LAST;l+=3)bare+=!!run(l,[0,0,0,0]).m.done?.won;assert(bare>=12,'most nights need no skills: '+bare);
  assert(!run(8,[0,0,0,0],()=>({x:0,y:0})).m.done?.won,'an unfed fire goes out');
  assert(P.BOOK.snow.filter(id=>met.has(id)).length>=P.BOOK.snow.length*.8,'nearly every sticker can be met: '+P.BOOK.snow.filter(id=>!met.has(id)));
},
road(){
  // 성문을 지켜라: a game of luck. Every battle is dealt anew, so what is asked
  // is how often it is held, how often the attack changes and how rare ×99 is.
  function guard(level,seed,steer=Guard.pilot,skill=[0,0,0,0],pace=.12,dt=1/30){
    const m=Guard.model(level,seed,skill);let to=0,think=0,lv=0;const seen={arms:[],waves:[],luck:0,great:0,cards:[],zones:0,hits:0,rage:0,moves:new Set(),swaps:0,asked:0};
    while(!m.done&&m.t<160){
      if(m.offer){const l=m.offer.slice();assert(l.length===3&&new Set(l).size===3&&l.every(k=>Guard.CARDS[k]));const t=m.t;m.step(dt,to);assert.equal(m.t,t,'the battle waits for the card');const k=l[seed%3];m.choose(l.indexOf(k));seen.asked++}
      if((think-=dt)<=0){think=pace;to=steer(m)}
      m.step(dt,to);assert(Number.isSafeInteger(m.n)&&m.n>=1&&Math.abs(m.x)<=1&&m.gate>=0&&m.gate<=m.full,'road '+level+' '+seed);
      assert(m.shots.length<460&&m.foes.length<340,'nothing piles up '+m.shots.length+' '+m.foes.length);
      for(const e of m.events){
        if(e.k==='arm')seen.arms.push(e.arm);if(e.k==='card')seen.cards.push(e.card);if(e.k==='wave')seen.waves.push(e.kind);if(e.k==='evolve')assert.equal(e.lv,++lv,'the attack grows one step at a time');if(e.k==='sign')seen.great=e.m;if((e.k==='gate'||e.k==='crate')&&e.o.was)seen.luck++;
        if(e.k==='zone'){seen.zones++;seen.hits+=e.hit}if(e.k==='rage')seen.rage++;if(e.k==='blow')seen.moves.add(e.mv);if(e.k==='swap')seen.swaps++
      }
      m.events.length=0
    }
    assert(m.done,'road '+level+' '+seed+' comes to an end');assert(seen.asked<=1&&(!seen.asked||ctx.PlayLuck.holds(level)),'a lucky card is a rare guest');bits(plain(m.marks()));return {m,l:level,won:m.done.won,...seen}
  }
  const runs=[];each(l=>runs.push(guard(l,l+(l%2?0:500))));
  const part=(list,f)=>list.filter(f).length/list.length,mean=f=>runs.reduce((a,r)=>a+f(r),0)/runs.length,say=runs.map(r=>r.won?'':r.l).filter(Boolean).join();
  assert(part(runs.filter(r=>r.l<11),r=>r.won)>=.8,'the first stages are kind '+say);assert(part(runs,r=>r.won)>=.5&&part(runs,r=>r.won)<.9,'without skills more than half can be held, and not nearly all: '+say);
  assert(runs.every(r=>r.m.t>18&&r.m.t<130));assert(mean(r=>r.arms.length)>=2,'the attack changes now and then');
  assert.equal(new Set(runs.flatMap(r=>r.arms)).size,Object.keys(Guard.ARMS).length-1,'every attack is found in some box');assert(new Set(runs.flatMap(r=>r.cards)).size>=12,'every kind of card is dealt');
  const great=part(runs,r=>r.great);assert(great>.02&&great<.5,'the great door is rare: '+great);assert(mean(r=>r.luck)>1,'something is left to luck in every battle');
  assert(new Set(runs.flatMap(r=>r.waves)).size>=16,'many kinds of waves');assert(new Set(runs.filter(r=>r.l>6).map(r=>r.waves.join())).size>40,'no two battles alike');
  // The chief of every land fights with his own tricks and gets angrier twice.
  const chiefs=runs.filter(r=>r.m.plan.boss);assert.equal(chiefs.length,5);assert(chiefs.filter(r=>r.won).every(r=>r.rage===2&&r.m.met.has(Guard.CHIEF[r.m.plan.land]))&&chiefs.reduce((a,r)=>a+r.moves.size,0)>=5);
  const z=runs.reduce((a,r)=>a+r.zones,0),h=runs.reduce((a,r)=>a+r.hits,0);assert(z>40&&h<z*.45,'what glows can be dodged: '+h+'/'+z);assert(runs.filter(r=>r.m.plan.land===3).some(r=>r.swaps),'doors change places at night');
  let idle=0;for(let l=6;l<=40;l+=4)idle+=guard(l,l,()=>[-.5,0,.5][l%3]).won;assert(idle<=4,'standing still seldom holds the gate: '+idle);
  const grown=[46,47,48,49,50].filter(l=>guard(l,l,Guard.pilot,[4,4,4,4]).won).length;assert(grown>=3,'skills help late: '+grown);
  assert.deepEqual(guard(9,3).waves,guard(9,3).waves);assert.notDeepEqual(guard(9,3).waves,guard(9,4).waves);

  // Every toy of the gate game lies inside its sheet, and every attack has its box and its badge.
  {
    const size=n=>{const b=fs.readFileSync(path.join(__dirname,'art','gate-'+n+'.webp'));assert.equal(b.toString('latin1',8,12),'WEBP');const k=b.toString('latin1',12,16);assert.equal(k,'VP8X');return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]},seen={};
    for(const [n,[s,x,y,w,h,f]] of Object.entries(Guard.ART)){const [W,H]=seen[s]??=size(s);assert(f>=1&&x>=0&&y>=0&&x+w*f<=W&&y+h<=H,'toy '+n)}
    for(const a of Object.keys(Guard.ARMS))assert(Guard.ART['box-'+a]&&Guard.ART['icon-'+a],'box and badge of '+a);
    for(let k=0;k<8;k++)assert.equal(Guard.ART['pal'+k][5],4);for(const k of ['foe0','foe1','foe2','foe3','foe4','run','bomb','gold','shield','giant','king'])assert.equal(Guard.ART[k][5],4,k)
  }
  assert.equal(Guard.after(7,'×',99),693);assert.equal(Guard.after(3,'+',-9),1);assert.equal(Guard.after(9,'÷',2),5);
  // A wheel door slows down on its way and shows one of its own faces.
  {const o={list:[{v:1},{v:2},{v:3}],ph:1.4,z:9};let last=null,near=0,far=0;for(;o.z>0;o.z-=.02){const f=Guard.face(o);assert(o.list.includes(f));if(last&&f!==last)o.z>5?far++:near++;last=f}assert(far>near*1.5);assert.equal(Guard.face({...o,z:0}).v,2)}
},
tower(third=0){
  // 마왕을 찾아서: there is always a way to the castle, but not by any order at all.
  let careless=0,tried=0;const met=new Set(),seen=new Set();
  each(l=>{
    if(l%3!==third)return;
    const fresh=sk=>Tower.model(l,P.dice(l*131+11),sk),m=fresh(),p=m.plan,L=m.stage;let g=0;
    // Every place stands on the ground, no two on the same spot, and all of it hangs together.
    const at=new Set(L.cells.map(c=>c.x+','+c.y));assert.equal(at.size,L.cells.length,'no cell twice '+l);const spots=new Set();
    m.objs.forEach((r,i)=>{const k=r.x+','+r.y;assert(at.has(k),'way '+l+' '+r.t+' stands on the ground');if(r.pre==null){assert(!spots.has(k),'way '+l+' two things on '+k);spots.add(k)}seen.add(r.t);if(r.grow)seen.add('grow');if(r.zap)seen.add('zap');const n=Tower.NEW[r.t==='door'?'key':r.t==='sink'||r.t==='lift'?'lever':r.grow?'grow':r.t];assert(!n||l>=n[0],'way '+l+' shows '+r.t+' too early');if(r.v!=null)assert(Number.isSafeInteger(r.v)&&r.v>=0)});
    for(const [k,[at]] of Object.entries(Tower.NEW))if(at===l)assert(m.objs.some(r=>r.t===k||k==='grow'&&r.grow||k==='zap'&&r.zap||r.t==='mul'&&k.startsWith('mul')),'way '+l+' brings '+k);
    assert.equal(m.objs.filter(r=>r.t==='boss'&&!r.pre&&r.pre!==0).length,1,'one lord '+l);
    while(!m.done&&g++<90){if(m.offer){assert.equal(new Set(m.offer).size,m.offer.length);m.choose(0);continue}const i=m.best();assert(i>=0,'way '+l+' is not stuck');const r=m.objs[i];assert(m.near(i),'the hint can be reached '+l);assert(m.route(r.x,r.y),'and walked to '+l);assert.equal(m.enter(i),'ok');assert(!m.stuck||m.done,'the hint never leads astray '+l);assert(Number.isSafeInteger(m.n)&&m.n>0);assert(m.floor(...m.cell),'Dream stands on the ground '+l)}
    assert(m.done?.won,'way '+l);assert.deepEqual(plain(m.marks()),[1,1,1],'all three tasks of way '+l);for(const id of m.met)met.add(id);
    if(p.boss)assert(m.met.has(P.GAMES.tower.boss[p.land]));
    // Taking the smallest number first is not always enough.
    const q=fresh();g=0;while(!q.done&&!q.stuck&&g++<90){if(q.offer){q.choose(0);continue}const can=q.objs.map((r,i)=>[r,i]).filter(([r,i])=>q.can(i)&&!['way','portal'].includes(r.t));if(!can.length)break;can.sort(([a],[b])=>(a.v||0)-(b.v||0));q.enter(can[0][1])}tried++;careless+=!q.done?.won;
    // A step back gives the same map again.
    const u=fresh(),n=u.n,i=u.best(),c=String(u.cell);u.enter(i);if(!u.done&&!u.offer){assert(u.undo());assert.equal(u.n,n);assert(!u.isDone(i));assert.equal(String(u.cell),c)}
  });
  assert(careless>=5,'the order matters on '+careless+' of '+tried);if(third===0)for(const k of ['foe','boss','add','mul','sub','key','door','box','shield','bomb','gate','crack','lever','chest','pal','grow'])assert(seen.has(k),'never seen: '+k);
  // Too strong costs a heart; three times and it is over; skills give more.
  let hit=0;for(let l=2;l<9&&!hit;l++){const m=Tower.model(l,P.dice(9)),big=m.objs.findIndex((r,i)=>r.t==='foe'&&m.near(i)&&m.worth(r)>=m.n);if(big>=0){hit=1;assert.equal(m.enter(big),'bump');assert.equal(m.hearts,2);m.enter(big);m.enter(big);assert.equal(m.done.won,false)}}assert(hit,'somebody is too strong');
  assert.equal(Tower.model(4,P.dice(9),[4,2,1,0]).hearts,5);const u=Tower.model(4,P.dice(9),[0,1,0,0]);assert.equal(u.free,1);u.enter(u.best());u.undo();assert.equal(u.free,0,'a mirror undoes for free');
  assert(P.BOOK.tower.filter(id=>!met.has(id)).length<=8,'stickers left: '+P.BOOK.tower.filter(id=>!met.has(id)));
},
tower1(){parts.tower(1)},
tower2(){parts.tower(2)},
fair(){
  // 우당탕 주방: whoever follows the slips feeds every guest in all fifty kitchens, tall and wide; idle hands feed nobody.
  const met=new Set(),all=[0,0,0];let slow=0;
  each(l=>{for(const flat of[false,true]){
    const mk=(o={})=>Fair.model(l,P.dice(l*61+17),[0,0,0,0],{},false,{flat,...o}),q=mk(),R=q.room;
    // Every spot that matters can be walked up to, and every dish can be made here.
    const has=t=>R.st.some(s=>s.t===t&&q.route(s.x,s.y));for(const t of['h','d','s','x','b'])assert(has(t),'kitchen '+l+' '+t);for(const s of R.st)if(!['c','w','h'].includes(s.t))assert(q.route(s.x,s.y),'out of reach '+l+' '+s.t+(s.of||''));
    for(const d of q.plan.menu)for(const p of Fair.DISH[d])for(const r of Fair.FROM[p]?Fair.FROM[p][1]:[p]){assert(R.st.some(s=>s.t==='i'&&s.of===(Fair.RAW[r]||r)),'food for '+d+' in '+l);if(Fair.FROM[p])assert(has(Fair.FROM[p][0]),'fire for '+d+' in '+l)}
    const m=Fair.pilot(mk(),.4);assert(m.done?.won,'kitchen '+l+(flat?' wide':'')+' '+m.served);assert(Number.isSafeInteger(m.coins)&&m.coins>0);bits(plain(m.marks()));for(const id of m.met)met.add(id);
    if(!flat){let best=[0,0,0];for(const s of[17,5,99,41,7,63]){const n=Fair.pilot(Fair.model(l,P.dice(l*61+s),[1,1,0,1],{},false,{flat}),.12);n.marks().forEach((v,i)=>best[i]|=v)}best.forEach((v,i)=>all[i]+=v);
      const z=mk();for(let i=0;i<9000&&!z.done;i++){if(z.offer)z.choose(0);z.step(1/30,null)}assert(z.done&&!z.done.won&&z.served===0,'nobody is fed by waiting '+l);slow+=!!Fair.pilot(mk(),1.6).done?.won}
  }});
  console.log('  kitchen tasks done',all.join(' '),'slow hands',slow);assert(all.every(n=>n>=44),'all three tasks can be done: '+all);
  const left=P.BOOK.fair.filter(id=>!met.has(id));assert(left.length<=1,'stickers left: '+left);
  // One press after another, by hand: fetch, chop, plate, serve.
  const m=Fair.model(1,P.dice(78),[0,0,0,0],{},false,{}),S=m.room.st,at=t=>S.find(s=>s.t===t),press=(s,go=true)=>{assert(m.send(s.i,go));for(let i=0,q=0;i<600&&q<9;i++){q=m.way||m.busy>=0?0:q+1;m.step(1/60,null)}};
  for(let i=0;i<60;i++)m.step(1/60,null);assert(m.seats[0]);const box=S.find(s=>s.of==='lettuce'),b=at('b');press(box);assert.equal(m.held.id,'lettuce');press(b);assert.equal(b.item.id,'lettuce1');assert(!m.held);
  press(at('d'));assert.equal(m.held.id,'plate');press(b);assert.deepEqual(plain(m.held.on),['lettuce1']);const c=at('h');press(c);assert.equal(m.served,1);assert(!m.held);
  // The stick runs, worktops stop it, and nobody ends up inside one.
  const w=Fair.model(24,P.dice(5),[0,0,0,0],{},false,{}),rnd=P.dice(9);let sx=0,sy=0;for(let i=0;i<4000;i++){if(i%25===0){const a=rnd()*6.283;sx=Math.cos(a);sy=Math.sin(a)}w.step(1/60,{x:sx,y:sy});if(rnd()<.05)w.act(w.target);assert(w.room.floor(Math.round(w.x),Math.round(w.y)),'inside a worktop');w.offer=null;if(w.done)break}
  // Food left on the fire burns; standing there puts it out.
  const f=Fair.model(9,P.dice(3),[0,0,0,0],{},false,{}),pan=f.room.st.find(s=>s.t==='pan');pan.in=['meat1'];for(let i=0;i<60*30&&!pan.fire;i++)f.step(1/60,null);assert(pan.fire>0&&f.burnt===1);f.send(pan.i,false);for(let i=0;i<60*8;i++)f.step(1/60,null);assert(pan.fire===0&&pan.soot,'the fire is out');
},
sky(wide){
  // A careful robot flies every sky; the same seed always gives the same flight.
  const fly=(l,s,skill=[0,0,0,0],o={})=>Sky.pilot(Sky.model(l,P.dice(l*61+s),skill,true,{flat:!!wide,...o}),1);
  const marks=[0,0,0],kinds=new Set();let first=0;
  each(l=>{
    const p=Sky.plan(l),g=Sky.goals(l);assert.equal(g.length,3);for(const q of g)assert(q.t.length<=14&&q.pic,l+' task');assert.equal(!!p.boss,l%10===0);
    let won=null;for(let s=1;s<=6&&!won;s++){const m=fly(l,s,s>2?[3,3,3,3]:[0,0,0,0]);if(s===1&&m.done.won)first++;if(m.done.won){won=m;bits(m.marks());m.marks().forEach((v,i)=>marks[i]+=v);assert(m.t>20&&m.t<240,l+' lasts '+m.t);assert(m.coins>0&&m.coins<400,l+' coins '+m.coins)}m.met.forEach(k=>kinds.add(k))}
    assert(won,'sky '+l+(wide?' wide':'')+' can be won');
  });
  assert(first>=22,'most skies are won at the first try: '+first);assert(marks[1]>12&&marks[2]>8,'tasks are within reach '+marks);
  assert(kinds.size>=12,'many different foes');const book=P.BOOK.sky;for(const k of kinds)assert(book.includes(k),k+' has a sticker');
  if(wide)return;
  const a=fly(7,3),b=fly(7,3);assert.deepEqual(plain([a.t,a.coins,a.kills]),plain([b.t,b.coins,b.kills]));
  // Left alone, nobody wins by standing still in a hard sky, and a hit costs a heart.
  const m=Sky.model(33,P.dice(5),[0,0,0,0],false,{});for(let i=0;i<9000&&!m.done;i++){if(m.offer)m.choose(0);m.step(1/30,{x:0,y:0})}assert(m.done&&!m.done.won);assert(m.hits>=3);assert(m.part()>=0&&m.part()<1);
  // A paused frame moves nothing.
  const q=Sky.model(3,P.dice(1),[0,0,0,0],false,{});q.step(0,{x:0,y:0});assert(Number.isFinite(q.x));
  // Endless skies with every twist can be played.
  for(const k of Object.keys(G.TWIST.sky)){const e=fly(12,2,[3,3,3,3],{twist:[k],hard:1.2});assert(e.done,k)}
},
skywide(){parts.sky(true)},
stairs(){
  // Two thumbs that get quicker with the lands climb every stair.
  const climb=(l,s,skill=[0,0,0,0],o={},beat=.40-l*.0026,err=.008)=>Stairs.pilot(Stairs.model(l,P.dice(l*71+s),skill,true,o),beat,err,240,P.dice(l*13+s+5));
  const marks=[0,0,0],kinds=new Set();let first=0;
  each(l=>{
    const p=Stairs.plan(l),g=Stairs.goals(l);assert.equal(g.length,3);for(const q of g)assert(q.t.length<=14&&A.at[q.pic],l+' task '+q.t+' '+q.pic);assert.equal(!!p.boss,l%10===0);
    let won=null;for(let s=1;s<=6&&!won;s++){const m=climb(l,s,s>2?[3,3,3,3]:[1,1,1,1],{rise:G.stage('stairs',l).rise});if(s===1&&m.done?.won)first++;if(m.done?.won){won=m;bits(m.marks());m.marks().forEach((v,i)=>marks[i]+=v);assert(m.t>12&&m.t<200,l+' lasts '+m.t);assert(m.coins>0&&m.coins<400,l+' coins '+m.coins)}m.met.forEach(k=>kinds.add(k))}
    assert(won,'stair '+l+' can be climbed');
  });
  console.log('first tries',first,'tasks',marks.join(' '));
  assert(first>=26,'most stairs are climbed at the first try: '+first);assert(marks[1]>14&&marks[2]>14,'tasks are within reach '+marks);
  assert(kinds.size>=14,'many different foes');for(const k of kinds)assert(P.BOOK.stairs.includes(k),k+' has a sticker');
  const a=climb(7,3),b=climb(7,3);assert.deepEqual(plain([a.t,a.coins,a.n]),plain([b.t,b.coins,b.n]));
  // Whoever stands still runs out of breath; a wrong step costs a heart; a pause moves nothing.
  const m=Stairs.model(5,P.dice(5),[0,0,0,0],false,{});m.act(m.want()!==m.dir);for(let i=0;i<4000&&!m.done;i++)m.tick(1/30);assert(m.done&&!m.done.won&&m.hits>=3);assert(m.part()>=0&&m.part()<1);
  const q=Stairs.model(3,P.dice(1),[0,0,0,0],false,{}),h=q.hearts;q.act(q.want()===q.dir);assert.equal(q.hearts,h-1);const n=q.n,t=q.t;q.tick(0);assert.equal(q.n,n);assert.equal(q.t,t);
  for(const k of Object.keys(G.TWIST.stairs)){const e=climb(12,2,[3,3,3,3],{twist:k,rise:.6});assert(e.done,k)}
  // The stair without an end always ends, later for quicker thumbs, and leads through every land.
  const run=(beat,s)=>Stairs.pilot(Stairs.model(0,P.dice(s),[2,2,2,2],true,{run:true,best:50}),beat,.008,900,P.dice(s+9)),slow=[],fast=[];for(let s=0;s<9;s++){const x=run(.40,s*31+5),y=run(.26,s*31+5);assert(x.done&&y.done&&!y.done.won,'it ends');slow.push(x.n);fast.push(y.n);assert(new Set(y.steps.slice(1).map(q=>q.land)).size===5||y.n<400);assert(y.lords>=1||y.n<100)}
  const mid=l=>l.sort((x,y)=>x-y)[4];assert(mid(slow)>90&&mid(slow)<900&&mid(fast)>mid(slow)*1.3&&mid(fast)<2500,'endless '+slow+' / '+fast);
  // The best height stays; every new hundred pays once.
  const S={market:{coins:0},res:{}};assert(P.may(S,'stairs',0)&&!P.may(S,'snow',0));let w=P.endless(S,'stairs',230,60);assert(w.top&&w.ball===2&&w.coins>0&&w.coins<=20);w=P.endless(S,'stairs',180,9999);assert(!w.top&&w.ball===0&&w.coins===20&&w.best===230);w=P.endless(S,'stairs',301,0);assert(w.top&&w.ball===1&&w.was===230);assert.equal(P.box(JSON.parse(JSON.stringify(S))).run.stairs,301);S.play.run={stairs:'x'};assert.equal(P.box(S).run.stairs,0)
},
jump(){
  // Thumbs that get surer with the lands climb every tower; nobody can be stuck.
  const climb=(l,s,skill=[0,0,0,0],o={},err=.04,max=260)=>Jump.pilot(Jump.model(l,P.dice(l*71+s),skill,true,o),err,.32,max,P.dice(l*13+s+5));
  const marks=[0,0,0],kinds=new Set();let first=0;
  each(l=>{
    const p=Jump.plan(l),g=Jump.goals(l);assert.equal(g.length,3);for(const q of g)assert(q.t.length<=14&&A.at[q.pic],l+' task '+q.t+' '+q.pic);assert.equal(!!p.boss,l%10===0);
    let won=null;for(let s=1;s<=6&&!won;s++){const m=climb(l,s,s>2?[3,3,3,3]:[1,1,1,1],{rise:G.stage('jump',l).rise},.04-l*.0003);if(s===1&&m.done?.won)first++;m.met.forEach(k=>kinds.add(k));if(m.done?.won){won=m;m.marks().forEach((v,i)=>marks[i]+=v);assert(m.t>7&&m.t<260,l+' lasts '+m.t);assert(m.coins>=0&&m.coins<400,l+' coins '+m.coins);if(p.boss)assert.equal(m.lord.hp,0)}
      // every ledge can be reached from the one below
      if(s===1)for(let i=1;i<m.L.length;i++){const a=m.L[i-1],b=m.L[i];assert(b.y-a.y<4.1&&b.y>a.y+.7,l+' step '+i+' '+(b.y-a.y));assert(Math.abs(b.x)+b.w/2<Jump.WALL+.4,'inside')}}
    assert(won,'tower '+l+' can be climbed');
  });
  console.log('first tries',first,'tasks',marks.join(' '),[...kinds].join(' '));
  assert(first>=40,'most towers are climbed at the first try: '+first);assert(marks[1]>14&&marks[2]>14,'tasks are within reach '+marks);
  assert(kinds.size>=10,'many different foes');for(const k of kinds)assert(P.BOOK.jump.includes(k),k+' has a sticker');
  const a=climb(7,3),b=climb(7,3);assert.deepEqual(plain([a.t,a.coins,a.n]),plain([b.t,b.coins,b.n]));
  // Longer holds leap higher; the way shown is the way flown; a spring throws to the side that is held; a pause moves nothing.
  const peak=s=>{const m=Jump.model(1,P.dice(3),[0,0,0,0],false,{});m.press(1);for(let i=0;i<s*60;i++)m.tick(1/60);const way=m.arc();m.let();let h=0;for(let i=0;i<200&&(i<3||m.air);i++){m.tick(1/60);h=Math.max(h,m.y)}return [h,way,m]};
  const lo=peak(.25)[0],[hi,way,end]=peak(1);assert(hi>lo+1.5,'power counts '+lo+' '+hi);assert(way&&way.hit);assert(Math.abs(way.dots.at(-2)-end.x)<.25,'the dots tell the truth');
  const sp=Jump.model(12,P.dice(1),[0,0,0,0],false,{}),q=sp.L[0];q.kind='spring';sp.y=.5;sp.air=true;sp.on=null;sp.press(1);for(let i=0;i<70;i++)sp.tick(1/60);assert(sp.x>1.2,'steered off a spring '+sp.x);const t=sp.t;sp.tick(0);assert.equal(sp.t,t);
  for(const k of Object.keys(G.TWIST.jump)){const e=climb(12,2,[3,3,3,3],{twist:k,rise:.6});assert(e.done?.won,k)}
  // The tower without an end: the storm wins at last, later over surer thumbs.
  const run=(err,think,s)=>Jump.pilot(Jump.model(0,P.dice(s),[2,2,2,2],true,{run:true,best:50}),err,think,900,P.dice(s+9)),slow=[],fast=[];for(let s=0;s<9;s++){const x=run(.07,.6,s*31+5),y=run(.03,.28,s*31+5);assert(x.done&&y.done&&!y.done.won,'it ends');slow.push(x.high);fast.push(y.high)}
  const mid=l=>l.sort((x,y)=>x-y)[4];assert(mid(slow)>50&&mid(slow)<500&&mid(fast)>mid(slow)*1.15&&mid(fast)<2000,'endless '+slow+' / '+fast);console.log('endless',Math.round(mid(slow)),Math.round(mid(fast)))
},
train(){
  // Human thumbs, a little surer with every try, bring every shipload aboard in time.
  const play=(l,s,skill=[0,0,0,0],o={},err=.12,think=.14,max=400)=>Train.pilot(Train.model(l,P.dice(l*91+s*7919+5),skill,true,o),err,think,max,P.dice(l*7+s*31+3));
  const marks=[0,0,0],met=new Set();let first=0,tries=0;
  each(l=>{
    const p=Train.plan(l),g=Train.goals(l);assert.equal(g.length,3);for(const q of g)assert(q.t.length<=14&&A.at[q.pic],l+' task '+q.t+' '+q.pic);assert.equal(!!p.boss,l%10===0);assert(p.time>=40&&p.time<=180);for(const w of p.want)if(w.k==='kin')assert(p.kin.includes(w.t));
    let won=null;for(let s=1;s<=8&&!won;s++){tries++;const m=play(l,s,s>2?[3,3,3,3]:[1,1,1,1],{rise:G.stage('train',l).rise});m.met.forEach(k=>met.add(k));if(s===1&&m.done?.won)first++;
      if(m.done?.won){won=m;m.marks().forEach((v,i)=>marks[i]+=v);assert(m.coins>=0&&m.coins<300,l+' coins '+m.coins);if(p.boss)assert.equal(m.lord.hp,0);assert(m.want.every(w=>w.left<=0))}
      assert(m.done,l+' comes to an end');assert(m.shore(m.x,m.z)<.05,l+' the engine stays ashore');for(const a of m.A)assert(Number.isFinite(a.x+a.z)&&m.shore(a.x,a.z)<.3,l+' nobody is left in the water')}
    assert(won,'voyage '+l+' can be won');
  });
  console.log('first tries',first,'tries',tries,'tasks',marks.join(' '),[...met].join(' '));
  assert(first>=33,'most voyages are won at the first try: '+first);assert(marks[1]>15&&marks[2]>10,'tasks are within reach '+marks);for(const k of met)assert(P.BOOK.train.includes(k),k+' has a sticker');assert(met.size>=20);
  const a=play(6,3),b=play(6,3);assert.deepEqual(plain([a.t,a.coins,a.score]),plain([b.t,b.coins,b.score]));
  // Two of a kind in a row are a pair, others are not; the ramp takes the pairs and the train closes up.
  const lay=(...k)=>{const m=Train.model(2,P.dice(4),[0,0,0,0],true);m.A.length=0;m.O.length=0;m.next=99;for(const q of k){m.A.length=0;m.A.push({id:900+Math.random(),k:q,x:m.x,z:m.z+.2,a:0,t:9,hop:0,vx:0,vz:0,age:1,shy:0});m.tick(1/60,{x:0,y:-1})}m.A.length=0;return m};
  let m=lay(0,0,1);assert.equal(m.cars.length,3);assert(m.cars[0].pair&&m.cars[0].pair===m.cars[1].pair&&!m.cars[2].pair);assert.equal(m.last(),1);
  m=lay(1,0,0,1);assert.equal(m.cars.filter(c=>c.pair).length,2);{const [x,z]=m.dock();m.x=x;m.z=z-.4;for(let i=0;i<60&&m.pairs<2;i++){m.x=x;m.z=z-.4;m.A.length=0;m.tick(1/60,{x:0,y:-1})}}assert.equal(m.pairs,2,'who was kept apart sits together once the others have left');
  // Its own tail stops it, a dash does not mind; a pause moves nothing; the water rises.
  m=Train.model(2,P.dice(9),[0,0,0,0],true);const t=m.t;m.tick(0,{x:1,y:0});assert.equal(m.t,t);m.O.length=0;for(let i=0;i<60*20&&!m.done;i++)m.tick(1/60,{x:Math.cos(i*.05),y:Math.sin(i*.05)});assert(m.sink>.1,'the sea comes nearer '+m.sink);
  m=Train.model(1,P.dice(1),[0,0,0,0],true);const v=()=>{let d=0;for(let i=0;i<30;i++){const x=m.x,z=m.z;m.tick(1/60,{x:0,y:-1});d+=Math.hypot(m.x-x,m.z-z)}return d};m.O.length=0;const slow=v();assert(m.whistle()&&!m.whistle(),'one whistle at a time');assert(v()>slow*1.4,'a dash is fast');
  for(const k of Object.keys(G.TWIST.train)){let ok=0;for(let s=1;s<6&&!ok;s++)ok=play(12,s,[3,3,3,3],{twist:k,rise:.5}).done?.won;assert(ok,k)}
  const calm=play(23,2,[0,0,0,0],{gear:{shield:{v:2,w:1}}});assert(calm.hearts>=1||calm.done.why,'a wing');
  // Without an end: shaky hands get less than steady ones, and the water always wins.
  const run=(err,think,s)=>Train.pilot(Train.model(0,P.dice(s),[2,2,2,2],true,{run:true}),err,think,900,P.dice(s+9)),mid=l=>l.sort((x,y)=>x-y)[4],blind=[],keen=[];for(let s=0;s<9;s++){const x=run(1.9,.5,s*31+7),y=run(.06,.10,s*31+7);assert(x.done&&y.done&&!y.done.won,'it ends '+x.t+' '+y.t);blind.push(x.score);keen.push(y.score)}
  console.log('endless',blind.join(' '),'/',keen.join(' '));assert(mid(keen)>mid(blind)*1.4&&mid(keen)>150&&mid(keen)<6000)
},
nest(){
  // Human thumbs, a little surer with every try, make every nest cosy.
  const play=(l,s,skill=[0,0,0,0],o={},err=.10,think=.4)=>Nest.pilot(Nest.model(l,P.dice(l*83+s),skill,true,o),err,think,420,P.dice(l*7+s+3));
  const marks=[0,0,0],met=new Set();let first=0,tries=0;
  each(l=>{
    const p=Nest.plan(l),g=Nest.goals(l);assert.equal(g.length,3);for(const q of g)assert(q.t.length<=14&&A.at[q.pic],l+' task '+q.t+' '+q.pic);assert.equal(!!p.boss,l%10===0);assert(p.drops>=20&&p.drops<=100);
    let won=null;for(let s=1;s<=7&&!won;s++){tries++;const m=play(l,s,s>2?[3,3,3,3]:[1,1,1,1],{rise:G.stage('nest',l).rise},.10-l*.0008);m.met.forEach(k=>met.add(k));if(s===1&&m.done?.won)first++;
      if(m.done?.won){won=m;m.marks().forEach((v,i)=>marks[i]+=v);assert(m.coins>=0&&m.coins<500,l+' coins '+m.coins);if(p.boss)assert.equal(m.lord.hp,0);assert(m.want.every(w=>w.left<=0))}
      for(const b of m.L){assert(Number.isFinite(b.x+b.y)&&Math.abs(b.x)+b.r<4.1&&b.y>b.r-.35,l+' a ball got out '+b.x+' '+b.y)}}
    assert(won,'nest '+l+' can be won');
  });
  console.log('first tries',first,'tries',tries,'tasks',marks.join(' '),[...met].join(' '));
  assert(first>=38,'most nests are won at the first try: '+first);assert(marks[1]>10&&marks[2]>10,'tasks are within reach '+marks);for(const k of met)assert(P.BOOK.nest.includes(k),k+' has a sticker');assert(met.size>=15);
  const a=play(7,3),b=play(7,3);assert.deepEqual(plain([a.t,a.coins,a.score]),plain([b.t,b.coins,b.score]));
  // Two of a kind become one of the next; others stay apart; a pause moves nothing.
  const m=Nest.model(1,P.dice(5),[0,0,0,0],false,{}),put=(t,x,y)=>{m.now={kind:'pet',t};m.wait=0;m.aim(x);m.drop();for(let i=0;i<110;i++)m.tick(1/60)};put(1,0);put(1,0);assert.equal(m.L.length,1);assert.equal(m.L[0].t,2);put(0,0);assert.equal(m.L.length,2);const t=m.t;m.tick(0);assert.equal(m.t,t);
  const f=m.fall(3,Nest.R[0]);assert(Math.abs(f.y-Nest.R[0])<1e-6&&!f.on,'the dotted way ends on the floor');m.now={kind:'pet',t:3};m.next={kind:'pet',t:0};assert(m.swap()&&m.now.t===0&&m.next.t===3);
  // A rain of balls that never match runs over in the end, and a wing saves the nest once.
  const full=o=>{const m=Nest.model(0,P.dice(2),[0,0,0,0],false,{run:true,...o});for(let i=0;i<9000&&!m.done;i++){m.now={kind:'pet',t:[4,3,2][i%3]};m.wait=0;m.stars=m.bombs=0;m.aim((i%7-3)*1.0);if(i%26===0)m.drop();m.tick(1/60);m.offer=null}return m};const full0=full({}),saved=full({gear:{wing:{v:2,w:1}}});assert.equal(full0.done?.why,'full');assert(saved.t>full0.t+3,'a wing holds longer '+full0.t+' '+saved.t);
  for(const k of Object.keys(G.TWIST.nest)){let ok=0;for(let s=1;s<6&&!ok;s++)ok=play(12,s,[3,3,3,3],{twist:k,rise:.5}).done?.won;assert(ok,k)}
  // Points without an end: whoever lets go just anywhere gets far less than whoever looks.
  const run=(err,s)=>Nest.pilot(Nest.model(0,P.dice(s),[2,2,2,2],true,{run:true}),err,.4,1500,P.dice(s+9)),mid=l=>l.sort((x,y)=>x-y)[6],blind=[],keen=[];for(let s=0;s<13;s++){const x=run(4,s*31+7),y=run(.08,s*31+7);assert(x.done&&y.done&&!y.done.won,'it ends '+x.t+' '+y.t);blind.push(x.score);keen.push(y.score)}
  console.log('endless',blind.join(' '),'/',keen.join(' '));assert(mid(blind)>150&&mid(keen)>mid(blind)*1.4&&mid(keen)<9000)
},
hymn(){
  // 둥둥 찬송 북: 35 discs in five flavours, each with notes made out of its own melody.
  const met=new Set(),rates=[],fails=[],discs=Hymn.discs(),seen=new Set(discs.flatMap(d=>d.levels));
  assert.equal(discs.length,35);assert.equal(seen.size,175);for(const d of discs){assert(d.levels.length===5&&d.levels.every(Boolean),'five flavours of '+d.name);assert(ctx.PlayDisc.COVER.includes(d.tune),'a jacket for '+d.name);const h=d.levels.map(Hymn.hard);assert(h.every((v,i)=>v>=1&&v<=20&&(!i||v>=h[i-1])),'numbers rise '+d.name+' '+h);assert(h[4]>h[3]+1,'thunder is thunder '+d.name)}
  assert(Math.max(...discs.flatMap(d=>d.levels.map(Hymn.hard)))>=18);assert.equal(ctx.PlayDisc.grade(1),'S');assert.equal(ctx.PlayDisc.grade(.1),'C');
  for(let l=1;l<=175;l++){
    const c=Hymn.chart(l),L=P.land(l,'hymn'),play=c.notes.filter(n=>!n.end);
    assert(fs.existsSync(path.join(__dirname,'audio','hymn',c.id+'.mp3')),'song '+c.id);assert(c.length>38&&c.length<92,c.id+' '+c.length);
    assert(c.notes[0].t>c.at+c.m*c.spb-1.2,'the sticks count in first '+l);assert(c.notes.at(-1).t<c.length-.4,'room to breathe out '+l);
    let end=0,quick=9,long=0;for(const n of c.notes){assert('dkrb'.includes(n.k)&&Number.isFinite(n.t)&&n.t>end-1e-6,'order '+l);if(n.end)assert(n.end-n.t>.5&&(n.k!=='b'||n.need/(n.end-n.t)<11),'long note '+l);else if(end)long?assert(n.t-end>.1):quick=Math.min(quick,n.t-end);end=n.end||n.t;long=n.end}
    assert(quick>=[.39,.22,.16,.08,.06][L],'hands can follow '+l+' '+quick);rates.push(c.rate);
    const blue=play.filter(n=>n.k==='k').length/play.length;assert(l===1||blue>.02&&blue<.62,'both sides of the drum '+l+' '+blue);
    // Steady hands win and can do all three tasks, idle hands never win.
    const m=Hymn.pilot(l,l,{stray:.012,slip:0,fast:15});assert(m.done?.won,'song '+l);assert.deepEqual(plain(m.marks()),[1,1,1],'all three tasks of song '+l);bits(plain(m.marks()));for(const id of m.met)met.add(id);
    const z=Hymn.model(l);z.to(c.length+1);assert(!z.done.won&&z.heart===0&&z.miss===c.total,'waiting wins nothing');
    if(L===4&&Hymn.pilot(l,l,{stray:.05,slip:.1,fast:9}).done.won)fails.push(l);if(L<2)assert(Hymn.pilot(l,l,{stray:.05,slip:.1,fast:6}).done.won,'the first flavours are kind '+l)
  }
  const land=q=>rates.slice(q*10,q*10+10),mean=a=>a.reduce((x,y)=>x+y)/a.length;for(let q=1;q<5;q++)assert(mean(land(q))>mean(land(q-1))*1.25,'flavour '+q+' is hotter');
  assert(mean(land(4))>6.5&&Math.max(...rates)>8,'the last flavour is terribly hard '+mean(land(4)));assert(fails.length<=3,'a careless hand cannot tame the thunder: '+fails);
  assert.equal(P.BOOK.hymn.filter(id=>!met.has(id)).length,0,'every sticker can be met: '+P.BOOK.hymn.filter(id=>!met.has(id)));
  // The rules of one stroke: side, window, combo, shield, bell.
  const c=Hymn.chart(21),one=()=>Hymn.model(21),n=c.notes[0],other=n.k==='d'?'k':'d';
  let m=one();m.to(n.t);assert.equal(m.hit(other,n.t),'','the other side does not count');assert.equal(m.hit(n.k,n.t+m.good_*.9),'good');assert.equal(m.combo,1);
  m=one();m.to(n.t);assert.equal(m.hit(n.k,n.t+m.good_*1.2),'ok');m=one();m.to(n.t-1);assert.equal(m.hit(n.k,n.t-1),'','far too early is only noise');
  m=one();m.to(c.notes[1].t+m.fair_+.01);assert(m.miss>=1&&m.combo===0);
  const ring=c.notes.find(q=>q.k==='b');m=one();m.to(ring.t);for(let i=0;i<ring.need;i++)assert.equal(m.hit('d',ring.t+.05+i*.01),i<ring.need-1?'beat':'ring');
  assert.deepEqual(plain(Hymn.chart(33).notes),plain(Hymn.chart(33).notes));{const a=Hymn.pilot(45,1,{stray:.01,slip:0,fast:15}),b=Hymn.pilot(45,1,{stray:.04,slip:.03,fast:12});assert(Number.isSafeInteger(a.score)&&a.score>b.score,'a cleaner hand scores more '+a.score+' '+b.score);const Q={market:{coins:0},res:{}};assert.equal(P.score(Q,45,b.score),0);assert.equal(P.score(Q,45,b.score),null);assert.equal(P.score(Q,45,a.score),b.score);assert.equal(P.scores(Q),a.score)}
}};
const t0=Date.now();parts[ONLY]();console.log('playground '+ONLY+': ok ('+((Date.now()-t0)/1000).toFixed(1)+'s)')
}
