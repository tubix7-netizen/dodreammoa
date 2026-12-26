// 하늘까지 무한 계단: a stair that never stops zigzagging. Two thumbs do it all:
// one climbs the way Dream looks, the other turns round and climbs. Breath runs
// out unless the feet keep moving. Steps crack, slide, bounce and bristle,
// little rascals sit in the way and stones come rolling down. Every tenth
// stair belongs to a chief who flees upward and is beaten by the drums on the
// way. The rules are a plain model that can be climbed without a screen;
// play-stairway.js draws it on the graphics card.
globalThis.PlayStairs=(()=>{
 'use strict';
 const TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 const LORD=['slime','crab','sheriff','queen','king'],LORDPIC=['slime','crab','sheriff','queen','g-king'];
 // model on the stairs: picture for the book
 const FOE={slime:'slime',puff:'puff',beetle:'g-foe2',crab:'crab',fishy:'fish',cactling:'cactus',imp:'imp',bat:'bat',ghosty:'ghost',drake:'drake',brute:'g-foe4'};
 const FOLK=[['slime','puff'],['crab','fishy'],['cactling','imp'],['bat','ghosty'],['drake','imp','brute']];
 const BOONS={
   deep:['깊은 숨','숨이 천천히 줄어요','g-icon-wind'],heart:['하트 하나','하트 +1','heart'],shield:['구름 방패','한 번 막아 줘요','shield'],gold:['황금 발자국','동전이 두 배','goldcoin'],
   shoes:['통통 신발','열두 번마다 폴짝','boots'],flame:['불꽃 발','불꽃 시간이 자주 와요','g-icon-fire'],fist:['번쩍 주먹','맞으면 앞쪽 심술이까지','g-icon-bolt'],wings:['날개 달기','당장 스무 칸 날기','g-bird'],luck:['몰라몰라','대박 아니면 꽝','g-box-luck']};
 // The stair without an end: every hundred steps lead into the next land, the
 // breath grows shorter and a chief lies in wait before each gate.
 const LEG=100,leg=i=>{const D=Math.min(1.2,i/650);return {land:Math.floor(i/LEG)%5,D,L:Math.min(50,1+Math.floor(i/9)),turn:mix(.30,.62,Math.min(1,D*1.25+.05)),pace:1.35+i/250,full:Math.max(.55,4.6-i*.0034)}};
 const plan=level=>{
   if(!level)return {level:0,run:true,k:0,boss:false,goal:Infinity,bouncy:false,rest:true,third:'coin',coins:0,combo:50,time:0,...leg(0)};
   const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10,D=(level-1)/49;
   return {level,land,k,boss,D,goal:boss?0:Math.round(42+D*130+k*2),full:mix(4.4,2.45,D),pace:mix(1.25,2.75,D),turn:mix(.30,.62,Math.min(1,D*1.4+k*.015)),bouncy:land>=3&&k%3===2||level===17,rest:!boss&&level>2,
     third:['coin','combo','time'][(level+land)%3],coins:0,combo:boss?24:Math.round(18+D*34),time:boss?75:0}
 };
 const third=P=>P.third==='coin'?{t:'동전 '+coinsOf(P)+'개 줍기',pic:'goldcoin'}:P.third==='combo'?{t:P.combo+'칸 잇따라',pic:'g-icon-bolt'}:{t:timeOf(P)+'초 안에',pic:'clock'};
 const coinsOf=P=>P.boss?16:Math.round(P.goal*.24),timeOf=P=>P.boss?75:Math.round(P.goal/(1.75+P.D*.95)+4);
 const goals=level=>{const P=plan(level);return [{t:P.boss?'대장 이기기':P.goal+'칸 오르기',pic:P.boss?LORDPIC[P.land]:'boots'},{t:'하트 하나만 잃기',pic:'heart'},third(P)]};

 function model(level,dice,skill=[0,0,0,0],quiet=false,opt={}){
   const P=plan(level),G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,tw=opt.twist||'',rise=opt.rise||0;
   const full=3+Math.floor(skill[1]/2)+(skill[1]>0)+Math.floor(gv('heart')+1e-6),lung=(1+skill[0]*.06)*(1+gv('lung'))/(1+rise*.95)/(1+Math.max(0,P.D)*.12)/(tw==='rush'?1.18:1);let lungs=P.full*lung;
   const m={plan:P,steps:[],n:0,dir:1,t:0,went:0,hearts:full,full,air:1,combo:0,comboT:0,best:0,coins:0,picked:0,kills:0,hits:0,fever:0,heat:0,shield:gw('guard'),wing:0,auto:0,autoT:0,stun:0,inv:0,rolls:[],lord:null,offer:null,done:null,over:false,events:[],met:new Set(),boons:{deep:0,gold:0,shoes:0,flame:0,fist:0},revive:gw('heart'),drums:0,rollT:6,bird:gv('bird'),birdT:4,still:0};
   const say=(k,o={})=>quiet?0:m.events.push({k,...o}),pick=l=>l[Math.floor(dice()*l.length)];
   // ---- the stair grows as it is climbed
   let run=0,side=1,x=0,calm=5;
   function grow(){
     const i=m.steps.length;if(!i){m.steps.push({i:0,x:0,kind:'pad'});run=3;return}
     const Z=P.run?leg(i):P,L=P.run?Z.L:P.level,F=FOLK[Z.land],q100=i%LEG;
     if(run<=0){side=-side;run=1;while(run<6&&dice()>Z.turn)run++}
     if(x+side>4||x+side<-4){side=-side;run=Math.max(run,2)}
     x+=side;run--;const s={i,x,kind:'',land:Z.land};calm--;
     if(P.run?i%50===0:P.rest&&i===Math.round(P.goal*.5)){s.kind='rest';calm=4;if(P.run&&!q100)s.gate=true}
     else if(!P.boss&&i===P.goal){s.kind='goal'}
     else if(P.run?q100>69&&q100<95&&(q100-70)%8===0:P.boss&&i>6&&i%(12-Math.min(2,P.land))===0){s.item='drum';calm=1}
     else if(calm<=0&&(P.boss||i<P.goal-1)){
       const r=dice(),q=.13+Z.D*.13+(tw==='thorny'?.10:0)+Math.min(.13,rise*.12+P.D*.03);
       if(r<q){const l=['foe','foe'];if(L>3)l.push('crack','crack');if(L>5)l.push('spring');if(P.bouncy||tw==='bouncy')l.push('spring','spring');if(L>11)l.push('ice','ice');if(L>14||tw==='thorny')l.push('thorn');if(L>21||tw==='thorny')l.push('thorn');
         const w=pick(l);if(w==='foe'){s.foe={kind:pick(F),hp:L>24&&dice()<.35?2:1};s.foe.max=s.foe.hp;calm=2}else{s.kind=w;calm=w==='crack'?0:2;if(w==='crack')s.set=true}}
       else if(r<q+.30+skill[2]*.012)s.item='coin';
       else if(r<q+(P.run?Math.max(.306,.325-i*.00003):.325)+skill[2]*.004+gv('guard')*.2)s.item=pick(['shield','heart','wing','puffer','gift','gift']);
     }
     if(m.steps[i-1]?.set&&i%4&&!s.item&&!s.foe&&!s.kind&&dice()<.6){s.kind='crack';s.set=true}
     m.steps.push(s)
   }
   const ahead=(k=14)=>{while(m.steps.length<m.n+k)grow()},want=()=>Math.sign(m.steps[m.n+1].x-m.steps[m.n].x),step=()=>m.steps[m.n];
   if(P.boss)m.lord={kind:LORD[P.land],hp:5+Math.round(P.land*1.75),i:8,t:2.6,act:'',at:0,hit:0,angry:0};if(m.lord)m.lord.max=m.lord.hp;
   ahead();m.dir=want();
   const thorn=s=>s.kind==='thorn'?((m.t*1+s.i*.37)%2.1):0,up=s=>thorn(s)>1.30,soon=s=>thorn(s)>.85;
   function coin(n,s){const k=n*(1+m.boons.gold)*(m.fever>0?2:1)*(tw==='gold'?1.5:1);m.coins+=k;m.picked+=n;say('coin',{i:s.i})}
   function ouch(why){
     if(m.done||m.inv>0)return;m.combo=0;
     if(m.shield>0){m.shield--;m.inv=.9;m.stun=.18;m.air=Math.max(m.air,.7);m.dir=want();say('block',{why});return}
     m.hits++;m.hearts--;m.inv=1.5;m.stun=.62;m.air=Math.max(.8,m.air);m.heat=Math.max(0,m.heat-.3);say('ouch',{why});m.dir=want();
     if(m.hearts<=0){if(m.revive>0){m.revive--;m.hearts=Math.ceil(m.full/2);m.inv=2.5;say('rise')}else{m.done={won:false};say('lost',{why})}}
   }
   function smash(s,by='hit'){const f=s.foe;if(!f)return;f.hp-=by==='fire'?9:1;f.hit=.15;if(f.hp>0){say('bump',{i:s.i,kind:f.kind});return}
     s.foe=null;m.kills++;m.met.add(FOE[f.kind]);say('fell',{i:s.i,kind:f.kind,by});coin(1,s);
     if(m.boons.fist&&by==='hit')for(let j=1;j<=2+m.boons.fist*2;j++){const g=m.steps[m.n+1+j];if(g?.foe){say('zap',{i:s.i,to:g.i});smash(g,'fire')}}}
   function strike(){
     const l=m.lord;m.drums++;say('drum',{i:m.n});if(!l||l.hp<=0){if(P.run)m.heat=Math.min(1,m.heat+.5);return}l.hp--;l.hit=.5;l.t=Math.max(l.t,1.6);l.act='';say('strike',{i:l.i,hp:l.hp});
     if(l.hp===Math.floor(l.max/2)){l.angry=1;say('angry')}
     if(l.hp<=0){m.met.add(LORDPIC[LORD.indexOf(l.kind)]);say('beaten',{i:l.i});coin(15,step());if(P.run){m.lords=(m.lords||0)+1;if(m.hearts<m.full){m.hearts++;say('take',{kind:'heart',i:m.n})}}else win()}
   }
   function win(){m.done={won:true};m.stun=9;say('won')}
   function give(s){
     const it=s.item;s.item='';if(it==='coin')coin(1,s);
     else if(it==='drum')strike();
     else if(it==='heart'){m.hearts=Math.min(m.full+1,m.hearts+1);say('take',{kind:it,i:s.i})}
     else if(it==='shield'){m.shield=Math.min(3,m.shield+1);say('take',{kind:it,i:s.i})}
     else if(it==='puffer'){m.air=1;m.heat=Math.min(1,m.heat+.35);say('take',{kind:it,i:s.i})}
     else if(it==='wing'){say('take',{kind:it,i:s.i});fly(10)}
     else if(it==='gift'){m.met.add('g-box-luck');const r=dice();say('gift',{i:s.i});if(r<.22)say('empty',{i:s.i});else if(r<.60)coin(6,s);else if(r<.8){m.heat=1;say('take',{kind:'puffer',i:s.i})}else{m.shield=Math.min(3,m.shield+1);say('take',{kind:'shield',i:s.i})}}
   }
   function fly(n){m.auto=Math.max(m.auto,n);m.autoT=0;m.wing=Math.max(m.wing,n*.075+.25);m.inv=Math.max(m.inv,n*.075+.8)}
   // On the endless stair the world changes with the height.
   function onward(){
     const n=m.n,z=n%LEG;Object.assign(P,leg(n));lungs=P.full*lung;P.bouncy=P.land===3&&z>30&&z<66;
     if(z===62){m.lord={kind:LORD[P.land],land:P.land,hp:3,max:3,i:n+12,t:2.2,act:'',at:0,hit:0,angry:0};say('lord')}
     if(!z){if(m.lord?.hp>0){m.lord.hp=0;say('flee')}say('gate',{n})}
     if(opt.best>=20&&n===opt.best+1)say('record')
   }
   // Dream has set foot on the next step.
   function land(by){
     const from=step();if(from.kind==='crack')from.gone=m.t;m.n++;m.went++;ahead();if(P.run)onward();const s=step();m.air=Math.min(1,m.air+(1/(lungs*P.pace))*(by==='foot'?1:.7));
     if(by==='foot'){m.combo++;m.comboT=1.1;m.best=Math.max(m.best,m.combo);m.heat=Math.min(1,m.heat+.014/(P.run?1+m.n/400:1)*(1+skill[3]*.10)*(1+gv('fire'))*(1+m.boons.flame*.5));
       if(m.heat>=1&&m.fever<=0){m.heat=0;m.fever=5+gw('fire');m.air=1;say('fever')}
       if(m.combo%25===0)say('combo',{n:m.combo});
       if((m.boons.shoes&&m.combo%12===0||gv('shoe')&&dice()<gv('shoe'))&&!m.auto){say('spring',{i:s.i});fly(3+m.boons.shoes+gw('shoe'))}}
     say('step',{i:s.i,by});if(s.foe){smash(s,'fire')}if(s.item)give(s);if(m.done)return;
     for(const r of m.rolls)if(!r.gone&&r.at-m.n<.6){r.gone=true;m.met.add('rock');say('smash',{i:s.i});coin(1,s)}
     if(s.kind==='goal'){win();return}
     if(s.kind==='rest'){m.air=1;m.auto=0;if(!s.used){s.used=true;const l=Object.keys(BOONS).filter(k=>k!=='luck'&&!(m.boons[k]>1)),o=[];while(o.length<2){const k=pick(l);if(!o.includes(k))o.push(k)}o.push(dice()<.5?'luck':pick(l.filter(k=>!o.includes(k))));m.offer=o;m.rests=(m.rests||0)+1;if(P.run?PlayLuck.rest(m.rests):PlayLuck.holds(level)&&m.rests===1)say('offer');else choose(0,true)}}
     if(!m.auto){if(s.kind==='spring'){say('spring',{i:s.i});fly(5)}else if(s.kind==='crack'){s.at=m.t}
       else if(s.kind==='ice'&&!m.steps[m.n+1].foe&&want()===m.dir&&m.steps[m.n+1].kind!=='thorn'){m.slide=.10;say('slide',{i:s.i})}
       else if(s.kind==='thorn'&&up(s)&&m.fever<=0)ouch('thorn')}
     if(!m.auto)m.auto=0
   }
   // `auto`: handed over in passing, without a card to choose.
   function choose(i,auto=false){const k=m.offer?.[i];m.offer=null;if(!k)return;let good=true,id=k,jack=false;if(k==='luck'){const r=dice();if(r<.45)good=false;else{id=pick(['deep','gold','shoes','flame','fist','heart'].filter(k=>!(m.boons[k]>1)));jack=r>.82}}
     if(good)for(let j=0;j<(jack?2:1);j++){if(id==='heart'){m.full++;m.hearts++}else if(id==='shield')m.shield++;else if(id==='wings')fly(20);else m.boons[id]++}
     say('boon',{good,id,jack,auto});m.dir=want();m.stun=.05}
   // The two thumbs: turn=false climbs the way Dream looks, turn=true turns round and climbs.
   function act(turn){
     if(m.done||m.offer||m.stun>0||m.auto>0||m.slide>0)return false;
     m.first=true;if(turn){m.dir=-m.dir;m.still=gw('lung')*(P.run?.22*Math.max(0,1-m.n/900):.22)}const s=m.steps[m.n+1];
     if(m.dir!==want()){say('slip',{dir:m.dir});ouch('slip');return true}
     const r=m.rolls.find(r=>!r.gone&&r.at-m.n<2.2);if(r){r.gone=true;m.met.add('rock');m.kills++;say('smash',{i:m.n+1});coin(1,s);m.combo++;return true}
     if(s.foe){if(m.fever>0){smash(s,'fire');land('foot')}else{smash(s);m.combo++;m.comboT=1.1;m.air=Math.min(1,m.air+.04);say('punch',{i:s.i})}return true}
     if(s.kind==='thorn'&&up(s)&&m.fever<=0){ouch('thorn');return true}
     land('foot');return true
   }
   function tick(dt){
     if(!(dt>0)||m.offer)return;dt=Math.min(.05,dt);m.clock=(m.clock||0)+dt;if(m.done)return;if(!m.first)return;
     m.t+=dt;m.inv=Math.max(0,m.inv-dt);m.wing=Math.max(0,m.wing-dt);m.fever=Math.max(0,m.fever-dt);if(m.comboT>0&&(m.comboT-=dt)<=0)m.combo=0;
     for(let i=m.n;i<Math.min(m.steps.length,m.n+14);i++)if(m.steps[i].foe?.hit>0)m.steps[i].foe.hit-=dt;
     if(m.stun>0)m.stun-=dt;
     if(m.slide>0&&(m.slide-=dt)<=0){m.slide=0;land('ice')}
     if(m.auto>0){m.autoT-=dt;while(m.auto>0&&m.autoT<=0&&!m.done&&!m.offer){m.autoT+=.075;m.auto--;m.dir=want();land('air')}if(m.auto<=0&&!m.done){m.dir=want();if(step().kind==='crack')step().at=m.t}}
     if(m.done)return;const s=step();
     if(m.still>0)m.still-=dt;else if(m.auto<=0&&m.stun<=0&&m.fever<=0){m.air-=dt/lungs/(1+m.boons.deep*.28)*(1+(P.boss?0:P.run?0:.25*m.n/P.goal));if(m.air<=0){ouch('air');if(!m.done)m.air=.8}}
     if(s.kind==='crack'&&s.at!=null&&m.auto<=0&&m.t-s.at>mix(1.5,.95,P.D)){s.at=m.t+.6;say('crumble',{i:s.i});ouch('crack')}
     if(s.kind==='thorn'&&up(s)&&m.auto<=0&&m.inv<=0&&m.fever<=0)ouch('thorn');
     // stones that come rolling down the stair
     if((P.run?m.n>70&&!(m.lord?.hp>0):!P.boss&&P.level>7&&P.level%10>=6)&&(m.rollT-=dt)<=0){m.rollT=mix(6,3.6,P.D)+dice()*2;m.rolls.push({at:m.n+11,v:mix(3,4.6,P.D)});say('roll')}
     for(const r of m.rolls){r.at-=dt*r.v;if(!r.gone&&r.at-m.n<.15){r.gone=true;if(m.auto<=0&&m.fever<=0)ouch('roll');else say('smash',{i:m.n})}}
     m.rolls=m.rolls.filter(r=>!r.gone);
     // a little firebird that clears the way now and then
     if(m.bird&&(m.birdT-=dt)<=0){const r=m.rolls.find(r=>r.at-m.n<6),g=m.steps.slice(m.n+1,m.n+7).find(s=>s.foe);if(r&&gw('bird')){r.gone=true;m.birdT=9/(1+m.bird);say('peck',{i:Math.round(r.at)});say('smash',{i:Math.round(r.at),by:'bird'});coin(1,step())}else if(g){m.birdT=9/(1+m.bird);say('peck',{i:g.i});smash(g,'fire')}else m.birdT=.4}
     const l=m.lord;if(l&&l.hp>0){
       l.hit=Math.max(0,l.hit-dt);const to=m.n+6;if(l.i<to)l.i=Math.min(to,l.i+dt*9);
       if((l.t-=dt)<=0&&!l.act){l.act=pick([['roll'],['roll','roll','crack'],['roll','thorn'],['crack','roll','thorn'],['roll','crack','thorn','call']][P.land]);l.at=.7;say('wind',{act:l.act})}
       if(l.act&&(l.at-=dt)<=0){const a=l.act,base=Math.round(l.i);l.act='';l.t=mix(3.6,2.3,P.D)*(l.angry?.75:1);say('throw',{act:a,i:l.i});
         if(a==='roll'){const n=1+(l.angry&&P.land>0?1:0);for(let j=0;j<n;j++)m.rolls.push({at:l.i-.4+j*1.6,v:mix(3,4.2,P.D)})}
         else if(a==='crack'){for(let i=base-3;i<base+2;i++){const q=m.steps[i];if(q&&i>m.n+2&&!q.kind&&!q.foe&&q.item!=='drum')q.kind='crack'}}
         else if(a==='thorn'){for(const i of[base-2,base+2]){const q=m.steps[i];if(q&&i>m.n+2&&!q.kind&&!q.foe&&q.item!=='drum')q.kind='thorn'}}
         else for(let i=base-3;i<base+2;i+=2){const q=m.steps[i];if(q&&i>m.n+1&&!q.kind&&!q.foe&&q.item!=='drum')q.foe={kind:pick(FOLK[P.land]),hp:1,max:1}}}
     }
   }
   const marks=()=>[m.done?.won?1:0,m.done?.won&&m.hits<=1?1:0,m.done?.won&&(P.third==='coin'?m.picked>=coinsOf(P):P.third==='combo'?m.best>=P.combo:m.t<=timeOf(P))?1:0];
   const part=()=>P.run?1:P.boss?1-m.lord.hp/m.lord.max:Math.min(.99,m.n/P.goal);
   return Object.assign(m,{act,tick,choose,marks,part,want,ahead,thorn,up,soon,coinsOf:coinsOf(P),timeOf:timeOf(P)})
 }
 // A robot with human thumbs: beat seconds between two presses, err of a slip.
 function pilot(m,beat=.33,err=.01,max=240,dice=Math.random){
   let w=.3;for(let t=0;t<max&&!m.done;t+=1/60){
     if(m.offer){const i=m.offer.findIndex(k=>k!=='luck');m.choose(i<0?0:i);continue}
     m.tick(1/60);m.first=true;if((w-=1/60)>0)continue;const s=m.steps[m.n+1];if(s.kind==='thorn'&&!s.foe&&m.fever<=0&&m.soon(s)&&!(m.steps[m.n].kind==='thorn'&&m.soon(m.steps[m.n])))continue;
     const turn=m.want()!==m.dir;if(m.act(dice()<err?!turn:turn))w=beat*(.8+dice()*.4)*(turn?1.18:1)}
   return m
 }
 const sheets=()=>['pl-dream','pl-kit','pl-mobs','pl-bossa','pl-bossb','pl-snow','gate-folk','gate-big','gate-toys'];

 // ---------------------------------------------------------------- picture
 const UP=globalThis.PlayStairway?.UP||.72,ONE=60,LOOK=[['#4aa0f0','#e2f4ff','#8ad050','#a8703c'],['#1c92d6','#ccfaf4','#fff4dc','#d8b880'],['#6a80d8','#ffc49a','#f0c078','#c08048'],['#3a3aa0','#d8a8e0','#f0e8ff','#a898e0'],['#2a1c58','#f07050','#6a6088','#2c2440']];
 function create(host){
   const {pen,level,skill}=host,{toy,text}=pen,m=model(level,HavenPlay.dice(host.seed??level*71+29),skill,false,host.opt||{}),P=m.plan,foeUp=()=>m.lord?.hp>0,best0=host.opt?.best||0,fx=host.sparks(220),later=[],BUSY=host.poor?.6:1;
   const V={x:0,i:0,u:60,ox:200,oy:500},hero={x:0,i:0,h:0,hop:0,dir:1,face:1,phase:0,move:0,lunge:0,flash:0,pop:0,fall:0,side:0};
   let t=0,W=390,H=800,msg=null,over=null,tip='',tipT=0,shown=0,hpBar=1,air=1,coinT=0,stepN=0,helped=level<=2&&(level||best0<20)?14:0,low=P.boss?1:0;
   const thumb=[{x:0,y:0,r:46,k:0},{x:0,y:0,r:46,k:0}],wait=(s,f)=>later.push([s,f]),shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec};
   const me={m,P,light:host.light,fx,pen,hero,dt:0,glad:false,over:c=>{c.translate(V.ox,V.oy);c.scale(V.u/ONE,V.u/ONE)}};
   const way=host.light&&globalThis.PlayStairway?PlayStairway.create(me):null,deep=()=>way&&!way.lost&&!!host.light;
   const at=(x,i,h=0)=>way?way.at(x,i,h):[(x-V.x)*ONE,-((i-V.i)*UP+h*.836)*ONE],
    // where sparks and words are born: a spot of the world, not of the screen
    spot=(x,i,h=0)=>[x*ONE,-(i*UP+h*.836)*ONE],put=(i,h=.5)=>spot(m.steps[i]?.x||0,i,h);
   const NEWS={1:'오른쪽은 오르기, 왼쪽은 돌아 오르기!',2:'멈추면 숨이 차요!',4:'금 간 계단은 얼른 떠나요!',6:'통통 계단은 높이 날려 줘요!',8:'돌이 오면 눌러서 깨요!',10:'북을 쳐서 대장을 혼내요!',12:'얼음에서는 한 칸 미끄러져요!',15:'가시가 들어가면 올라요!'};if(NEWS[level])teach(NEWS[level],6);
   const spark=(x,y,n,c)=>{if(!deep())fx.burst(x,y,n,{color:c||['#ffe14a','#fff','#ff9a4a'],speed:190,r:5})};
   const flower=(x,y,r,c,n)=>{if(deep())way.pop(x,y,r,c,n);else fx.impact(x,y,r*.7,{color:c})};
   const word=(s,size=25,c='#fff',e='#7a3b12',h=1.5)=>{const [x,y]=spot(hero.x,m.n,h);fx.say(x,y,s,size,c,e)};
   function heard(){
     for(const e of m.events.splice(0)){
       const [x,y]=e.i!=null?put(e.i):put(m.n);
       switch(e.k){
         case 'step':hero.hop=1;hero.move=1;stepN++;host.sound('step',1+(stepN&1));if(m.combo&&m.combo%5===0&&e.by==='foot')host.sound('pop',1+Math.floor(m.combo/5)%8);if(e.by==='foot'&&stepN%3===0)host.buzz(6);if(m.steps[e.i])m.steps[e.i].dip=1;if(deep()&&BUSY===1){const [a,b]=put(e.i,.02);way.dust(a,b,ONE*.34,m.fever>0?'#ffd0a0':'#ffffff',e.by==='air'?2:4)}break;
         case 'coin':if(coinT<=0){coinT=.05;host.sound('collect',.5)}if(deep())way.form(1,x,y,8,'#ffd84a',{vy:-90});else spark(x,y,4);break;
         case 'slip':hero.fall=1;hero.side=e.dir;host.sound('swish');break;
         case 'ouch':host.sound('invalid');host.sound('knock');host.shake(15);host.flash(.35);host.slow(.22);host.buzz(60);hero.flash=1;flower(...put(m.n,.7),ONE*.8,'#ff5a6a',8);if(e.why==='air')word('헉헉!',27,'#bfeaff','#1a4a7a');else if(e.why==='crack'){hero.fall=1;hero.side=0;word('와르르!',26,'#ffe0c0','#6a3a1a')}break;
         case 'block':host.sound('stone');host.sound('boing');host.shake(6);word('막았다!',25,'#a8e4ff','#1a4a8a');if(deep())way.ring(...put(m.n,.6),ONE*1.3,'#6ac8ff');break;
         case 'rise':host.sound('power');host.sound('win');host.flash(.6);shout('다시 일어나요!','#ff5a9a');break;
         case 'bump':hero.lunge=1;host.sound('knock');host.kick(m.dir*.6,-.3);host.buzz(12);flower(x,y,ONE*.42,'#ffffff',4);break;
         case 'punch':hero.lunge=1;break;
         case 'fell':host.sound('pop',2+m.kills%6);host.sound('mallet');host.punch(.016);host.shake(4);host.buzz(16);if(deep())way.fell(e);else fx.impact(x,y,34,{color:'#ffb03a'});break;
         case 'zap':host.sound('twinkle');if(deep())way.bolt(e.i,e.to);break;
         case 'peck':host.sound('chirp');if(deep())way.peck(e.i);break;
         case 'smash':if(!e.by)hero.lunge=1;host.sound('stone');host.sound('hammer');host.shake(8);host.punch(.02);host.buzz(24);flower(x,y,ONE*.8,'#d8b090',10);break;
         case 'fever':host.sound('ignite');host.sound('power');host.flash(.45);host.punch(.05);host.shake(9);host.buzz(60);shout('불꽃 시간!','#ff5a1a','#fff2c0');if(deep()){way.ring(...put(m.n,.6),ONE*2.6,'#ffb03a');way.pop(...put(m.n,.6),ONE*1.3,'#ff8a2a',14)}break;
         case 'combo':host.sound('twinkle');host.punch(.014);word(e.n+'칸!',30,'#ffe14a','#a04a10',2.4);break;
         case 'spring':host.sound('boing');host.sound('jump');host.punch(.03);if(m.steps[e.i])m.steps[e.i].boing=1;if(deep())way.ring(...put(e.i,.2),ONE*1.2,'#ffb0d0',.6);word('슝!',28,'#fff','#d0508a',1.8);break;
         case 'slide':host.sound('sweep');break;
         case 'crumble':host.sound('stone');break;
         case 'take':host.sound('power');host.buzz(16);host.punch(.016);{const q={heart:['하트!','#ff9ac0','#8a1a4a'],shield:['방패!','#a8e4ff','#1a4a8a'],puffer:['후우, 시원해!','#c8f8ff','#1a6a7a'],wing:['날개!','#ffe08a','#a04a10']}[e.kind];word(...[q[0],26,q[1],q[2],1.7]);if(deep()){way.ring(x,y,ONE*1.1,q[1]);way.pop(x,y,ONE*.6,q[1],10)}else spark(x,y,14)}break;
         case 'gift':host.sound('gift');if(deep())way.pop(x,y,ONE*.8,'#c88aff',10);break;case 'empty':host.sound('invalid');word('꽝!',28,'#e0c8ff','#4a2a7a',1.7);break;
         case 'offer':host.sound('hello');break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.jack)shout('대박!','#ffab1c');else if(e.auto)shout(BOONS[e.id][0]+'!','#ff8a2e');if(e.good&&deep())way.ring(...put(m.n,.5),ONE*1.8,'#ffe27a');break;
         case 'roll':host.sound('roar',.4);teachOnce('roll','돌이 굴러와요! 눌러서 깨요');break;
         case 'drum':host.sound('beat',3);host.sound('mallet');host.shake(10);host.flash(.25);host.punch(.035);host.buzz(50);if(deep()&&m.lord){const l=m.steps[Math.round(m.lord.i)];way.beat(m.steps[m.n].x,m.n,l?.x||0,m.lord.i)}word('둥!',36,'#ffe14a','#a03a10',1.9);break;
         case 'strike':wait(.26,()=>{host.sound('stone');host.shake(12);host.buzz(40);const [a,b]=put(Math.round(e.i),.7);flower(a,b,ONE*1.2,'#ffb03a',14)});break;
         case 'angry':host.sound('roar');host.shake(12);shout('화가 났어요!','#ff4a3a');break;
         case 'wind':host.sound('clock',.6);break;case 'throw':host.sound(e.act==='roll'?'roar':'knock',.6);host.shake(5);break;
         case 'beaten':host.sound('win');host.sound('hammer');host.flash(.7);host.shake(24);host.slow(.8);host.buzz(120);for(let k=0;k<7;k++)wait(.1+k*.12,()=>{const [a,b]=put(Math.round(e.i),.5);host.sound('stone');flower(a+(Math.random()-.5)*ONE*2.4,b+(Math.random()-.5)*ONE*2,ONE*(.6+Math.random()*.7),k%2?'#ff7a2a':'#ffd03a',9)});shout('대장을 이겼다!','#ff8a1e');break;
         case 'won':host.sound('win');host.sound('cheer');me.glad=true;if(!P.boss)shout('꼭대기다!','#ff9a1e');for(let k=0;k<6;k++)wait(k*.2,()=>fx.burst((V.x+(Math.random()-.5)*W/V.u*.8)*ONE,-(V.i*UP+Math.random()*H*.5/V.u)*ONE,26,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60}));break;
         case 'gate':host.sound('win');host.sound('cheer');host.flash(.3);shout(e.n+'칸!','#ff8a1e');for(let k=0;k<3;k++)wait(k*.16,()=>fx.burst((V.x+(Math.random()-.5)*W/V.u*.8)*ONE,-(V.i*UP+Math.random()*H*.5/V.u)*ONE,22,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff'],r:7,speed:240,up:60}));break;
         case 'lord':host.sound('roar');host.shake(12);shout('대장이다!','#ff4a3a');wait(1.2,()=>teachOnce('lord','북을 세 번 밟으면 이겨요!'));break;case 'flee':host.sound('swish');shout('대장이 달아났다!','#8a5ad8');break;
         case 'record':host.sound('win');host.sound('twinkle');host.flash(.5);host.punch(.04);host.buzz(60);shout('새 기록!','#ff5a9a');if(deep()){way.ring(...put(m.n,.6),ONE*2.4,'#ffe27a');way.pop(...put(m.n,.6),ONE*1.2,'#ffd84a',14)}break;
         case 'lost':host.sound('lose');break
       }
     }
   }
   const told=new Set(),teachOnce=(k,s)=>{if(!told.has(k)&&level<20){told.add(k);teach(s,3)}};
   function tick(dt,stick,w,h){
     W=w;H=h;const wide=w>h*1.02;
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:k==='luck'})),i=>{m.choose(i);heard()},'쉬어 가며 선물 하나!');
     t+=dt;me.dt=dt;coinT-=dt;tipT=Math.max(0,tipT-dt);if(msg&&(msg.t+=dt)>1.5)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);for(const q of thumb)q.k=Math.max(0,q.k-dt*6);
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();fx.tick(dt);way?.tick(dt);m.tick(dt);heard();
     if(buffered){
       if(m.done||m.offer||m.auto>0||m.stun>.06||t>buffered.until)buffered=null;
       else if(!(m.slide>0||m.stun>0))press(buffered.k)
     }
     // where Dream is drawn: a quick hop from stair to stair
     const s=m.steps[m.n],f=1-Math.exp(-dt*(m.auto>0||m.wing>0?17:26));hero.x+=(s.x-hero.x)*f;hero.i+=(m.n-hero.i)*f;hero.hop=Math.max(0,hero.hop-dt*7.5);hero.move=Math.max(0,hero.move-dt*3);hero.phase+=(stepN*Math.PI-hero.phase)*f;
     hero.lunge=Math.max(0,hero.lunge-dt*6);hero.flash=Math.max(0,hero.flash-dt*3);hero.pop=hero.hop;hero.dir=m.dir;hero.face+=(m.dir-hero.face)*Math.min(1,dt*22);hero.fall=Math.max(0,hero.fall-dt*1.7);
     const fl=hero.fall>0?Math.sin((1-hero.fall)*Math.PI):0,l=hero.lunge>0?Math.sin(hero.lunge*Math.PI)*.34:0;hero.ox=fl*.75*hero.side+l*m.dir;hero.h=Math.sin(Math.min(1,hero.hop)*Math.PI)*(m.auto>0?.30:.26)-fl*1.0+l*.2;
     // the eye follows a little behind, and looks ahead when the feet are quick
     V.x+=(s.x*.92-V.x)*(1-Math.exp(-dt*3.6));V.i+=(m.n+Math.min(1.2,m.combo*.03)-V.i)*(1-Math.exp(-dt*(m.auto>0?11:6.5)));
     const u=wide?Math.min(74,h/9.4):Math.min(w/6.1,h/11.8);V.u=u;V.ox=w/2;low+=((P.boss||foeUp()?1:0)-low)*Math.min(1,dt*2.5);V.oy=wide?h*.70:h*(.655+.03*low);
     const r=wide?Math.min(52,h*.12):Math.min(54,w*.132);thumb[0].r=thumb[1].r=r;thumb[0].x=wide?r+34:r+20;thumb[1].x=w-thumb[0].x;thumb[0].y=thumb[1].y=h-r-(wide?26:Math.max(26,h*.045));
     air+=(Math.max(0,m.air)-air)*Math.min(1,dt*12);if(m.lord)hpBar+=(Math.max(0,m.lord.hp/m.lord.max)-hpBar)*Math.min(1,dt*9);
     if(!m.done&&m.first&&m.fever<=0&&m.air<.3&&Math.floor(t*2.6)!==Math.floor((t-dt)*2.6))host.sound('beat',1);
     if(m.done&&!over)over=P.run?{run:true,n:m.n,won:false,met:[...m.met],coins:Math.round(m.coins),wait:1100}:m.done.won?{won:true,marks:m.marks(),coins:Math.round(m.coins),met:[...m.met],title:P.boss?'계단을 되찾았어요!':P.goal+'칸을 올랐어요!',wait:1700}:{won:false,met:[...m.met],title:'아이고, 숨차!',part:m.part(),line:'',pic:'dream-dizzy',wait:1100}
   }
   // Keep a single early press across the short landing on ice or after
   // choosing a gift. A fall and an automatic flight discard it.
   let buffered=null;
   const press=k=>{
     if(m.done||m.offer||m.auto>0)return;
     buffered=null;thumb[k].k=1;
     if(m.slide>0||m.stun>0){
       if(m.stun<=.055&&m.slide<=.105)buffered={k,until:t+.135};
       return
     }
     if(helped>0)helped--;m.act(k===0);heard()
   };
   const grab=x=>{press(x<W/2?0:1);return true};
   const key=(k,again)=>{const l=k==='arrowleft'||k==='a'||k==='z'||k==='shift',r=k==='arrowright'||k==='d'||k==='x'||k===' '||k==='enter'||k==='arrowup'||k==='w';if(!l&&!r)return false;if(!again)press(l?0:1);return true};
   function button(c,b,left,on){
     const {x,y,r}=b,s=1-b.k*.11;c.save();c.translate(x,y+b.k*3);c.scale(s,s);c.fillStyle='rgba(50,30,80,.24)';c.beginPath();c.arc(0,6,r,0,TAU);c.fill();
     const g=c.createLinearGradient(0,-r,0,r);if(left){g.addColorStop(0,'#8fe0ff');g.addColorStop(1,'#3a9af0')}else{g.addColorStop(0,'#ffd66a');g.addColorStop(1,'#ff8a2a')}c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.fillStyle=g;c.beginPath();c.arc(0,0,r-5,0,TAU);c.fill();
     c.fillStyle='#ffffff38';c.beginPath();c.ellipse(0,-r*.42,r*.58,r*.30,0,0,TAU);c.fill();
     if(!left){const k=m.fever>0?m.fever/5:m.heat;c.lineWidth=5;c.lineCap='round';c.strokeStyle=m.fever>0?'#ff3a1a':'#ff5a2a';if(k>.01){c.beginPath();c.arc(0,0,r-2.5,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,k));c.stroke()}}
     // the way Dream will go if this is pressed
     const d=left?-m.dir:m.dir;c.scale(d,1);c.lineCap=c.lineJoin='round';
     const line=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();if(left){c.moveTo(-r*.30,r*.34);c.lineTo(-r*.30,-.0*r);c.moveTo(-r*.30,r*.34);c.bezierCurveTo(-r*.62,r*.10,-r*.46,-r*.36,-r*.02,-r*.30);c.lineTo(r*.28,-r*.30);c.moveTo(r*.08,-r*.54);c.lineTo(r*.34,-r*.30);c.lineTo(r*.08,-r*.06)}else{c.moveTo(-r*.44,r*.34);c.lineTo(-r*.14,r*.34);c.lineTo(-r*.14,r*.04);c.lineTo(r*.16,r*.04);c.lineTo(r*.16,-r*.26);c.lineTo(r*.44,-r*.26)}c.stroke()};
     if(left){const path=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(-r*.40,r*.30);c.lineTo(-r*.02,r*.30);c.bezierCurveTo(r*.46,r*.30,r*.46,-r*.26,0,-r*.26);c.lineTo(-r*.24,-r*.26);c.stroke();c.beginPath();c.moveTo(-r*.10,-r*.50);c.lineTo(-r*.36,-r*.26);c.lineTo(-r*.10,-r*.02);c.stroke()};c.scale(-1,1);path(r*.24,'#1c5aa8');path(r*.13,'#fff')}else{line(r*.24,'#b0500e');line(r*.13,'#fff')}
     c.restore();
     if(on){c.lineWidth=5;c.strokeStyle='rgba(255,255,255,'+(.55+.45*Math.sin(t*9))+')';c.beginPath();c.arc(x,y,r+6+3*Math.sin(t*9),0,TAU);c.stroke()}
   }
   function front(c,w,h){
     const wide=w>h*1.02,ww=Math.min(w*(wide?.36:.62),320),x=w/2-ww/2,y=wide?64:112;
     // how much breath is left
     {const low=m.air<.3&&m.fever<=0&&!m.done,b=low?.5+.5*Math.sin(t*16):0,hot=m.fever>0,k=hot?m.fever/6:air,z=1+b*.03;c.save();c.translate(w/2,y+9);c.scale(z,z);c.translate(-w/2,-y-9);c.fillStyle='rgba(50,30,70,.42)';pen.round(c,x-4,y-4,ww+8,26,13);c.fill();c.fillStyle='#fffaf2';pen.round(c,x-1.5,y-1.5,ww+3,21,10.5);c.fill();c.fillStyle=low?'#ffd0cc':'#d8ecf4';pen.round(c,x+1,y+1,ww-2,16,8);c.fill();const g=c.createLinearGradient(x,0,x+ww,0);if(hot){g.addColorStop(0,'#ff4a1a');g.addColorStop(1,'#ffd03a')}else if(low){g.addColorStop(0,'#ff3a4a');g.addColorStop(1,'#ff8a6a')}else{g.addColorStop(0,'#3ab4f0');g.addColorStop(1,'#7af0c8')}c.fillStyle=g;pen.round(c,x+1,y+1,Math.max(16,(ww-2)*Math.min(1,k)),16,8);c.fill();c.fillStyle='#ffffff70';pen.round(c,x+7,y+3.5,Math.max(3,(ww-14)*Math.min(1,k)-4),4,2);c.fill();toy(c,hot?'g-icon-fire':'g-icon-wind',0,x-2,y+23,31);c.restore()}
     if(foeUp()){const n=m.lord.max,s=Math.min(27,ww/n),X=w/2-(n-1)*s/2,Y=y+34;c.fillStyle='rgba(50,30,70,.42)';pen.round(c,X-s*.8,Y-5,(n-1)*s+s*1.6,27,13);c.fill();for(let i=0;i<n;i++)toy(c,'g-icon-drum',0,X+i*s,Y+20,i<m.lord.hp?25:20,{alpha:i<m.lord.hp?1:.35})}
     button(c,thumb[0],true,helped>0&&!m.done&&m.stun<=0&&m.want()!==m.dir);button(c,thumb[1],false,helped>0&&!m.done&&m.stun<=0&&m.want()===m.dir);
     if(m.combo>4&&!m.done){const k=Math.min(1,m.comboT/1.1),X=wide?w-58:w-46,Y=wide?h*.36:h*.27;c.save();c.globalAlpha=.4+.6*k;c.textAlign='left';text(c,m.combo+'',X,Y,34,'#ffe14a','#a03a10',.2);text(c,'칸째',X,Y+25,14,'#fff','#a03a10',.24);c.restore()}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.1?1-(k-1.1)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*(.34+(m.done?0:.12*low)));c.scale(s,s);text(c,msg.txt,0,0,Math.min(44,w*.105),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(19,w*.044);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,Y=wide?h-s*1.7:y+(foeUp()?88:52);pen.round(c,w/2-q/2,Y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,Y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   // ------------------------------------------- without the graphics card
   function flat(c,w,h){
     const L=LOOK[P.run?Math.floor(Math.max(0,V.i)/LEG)%5:P.land];let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,L[0]);g.addColorStop(1,L[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
     for(let i=0;i<8;i++){const s=.6+(i%3)*.4,y=((i*173+V.i*(10+s*14))%(h+160))-80,x=(i*.618%1)*w;c.globalAlpha=.34+.12*(i%3);c.fillStyle='#fff';for(const [a,b,r] of[[-30,4,20],[0,-6,28],[32,4,19]]){c.beginPath();c.arc(x+a*s,y+b*s,r*s,0,TAU);c.fill()}}c.globalAlpha=1;
     c.save();me.over(c);const from=Math.max(0,Math.floor(V.i-8)),to=Math.min(m.steps.length-1,Math.ceil(V.i+13));
     for(let i=to;i>=from;i--){const s=m.steps[i],past=m.n-i;if(past>4)continue;const jig=s.kind==='crack'&&s.at!=null&&i===m.n?Math.sin(t*55)*2:0,[x,y]=at(s.x,i),wd=ONE*(s.kind==='rest'||s.kind==='goal'||s.kind==='pad'?1.7:1.0);c.globalAlpha=past>2?1-(past-2)*.4:1;
       c.fillStyle=L[3];pen.round(c,x-wd/2+3+jig,y-2,wd-6,30,9);c.fill();c.fillStyle=s.kind==='ice'?'#b8ecff':s.kind==='crack'?'#d8b48a':s.kind==='rest'||s.kind==='goal'||s.kind==='pad'?'#f0c088':L[2];pen.round(c,x-wd/2+jig,y-11,wd,20,8);c.fill();c.fillStyle='#ffffff50';pen.round(c,x-wd/2+6+jig,y-9,wd-12,5,2.5);c.fill();
       if(s.kind==='crack'){c.strokeStyle='#7a4a2a';c.lineWidth=2.5;c.beginPath();c.moveTo(x-18,y-6);c.lineTo(x-4,y+2);c.lineTo(x+4,y-7);c.lineTo(x+18,y+3);c.stroke()}
       if(s.kind==='spring'){c.fillStyle='#ff5a86';pen.round(c,x-19,y-24,38,13,6);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y-18,4,0,TAU);c.fill()}
       if(s.kind==='thorn'){const k=m.up(s)?1:m.soon(s)?.35:.12;c.fillStyle=m.up(s)?'#ff5a9a':'#c89ae8';for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(x+j*9-5,y-9);c.lineTo(x+j*9,y-9-22*k);c.lineTo(x+j*9+5,y-9);c.fill()}}
       if(s.kind==='goal')toy(c,'star',0,x,y-34,62);
       if(s.item)toy(c,{coin:'goldcoin',drum:'drum',heart:'heart',shield:'shield',wing:'g-bird',puffer:'g-icon-wind',gift:'g-box-luck'}[s.item],s.item==='wing'?t*10:0,x,y-10+Math.sin(t*3+i)*3,s.item==='coin'?28:38);
       if(s.foe)toy(c,FOE[s.foe.kind],t*8+i,x,y-6,54*(s.foe.max>1?1.2:1),{wash:s.foe.hit>0?'rgba(255,255,255,.7)':''});c.globalAlpha=1}
     for(const r of m.rolls){const i=Math.floor(r.at),f=r.at-i,a=m.steps[i],b=m.steps[i+1];if(a&&b){const [x,y]=at(a.x+(b.x-a.x)*f,r.at,Math.abs(Math.sin(f*Math.PI))*.4);toy(c,'rock',0,x,y,48,{rot:t*5})}}
     const l=m.lord;if(l&&l.hp>0){const i=Math.floor(l.i),f=l.i-i,a=m.steps[i],b=m.steps[i+1]||a;if(a){const [x,y]=at(a.x+(b.x-a.x)*f,l.i,Math.sin(f*Math.PI)*.8);toy(c,LORDPIC[LORD.indexOf(l.kind)],t*7,x,y,128,{wash:l.hit>0?'rgba(255,255,255,.5)':''})}}
     {const [x,y]=at(hero.x+(hero.ox||0),hero.i,hero.h);if(m.fever>0){g=c.createRadialGradient(x,y-34,4,x,y-34,60);g.addColorStop(0,'rgba(255,190,60,.9)');g.addColorStop(1,'rgba(255,90,20,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-34,60,0,TAU);c.fill()}if(!(m.inv>0&&m.stun<=0&&!m.wing&&Math.sin(t*36)>.3))pen.hero(c,x,y+4,78,{dx:m.dir,dy:0,act:me.glad?'cheer':'',t:hero.phase/6});if(m.shield){c.lineWidth=4;c.strokeStyle='#7ad0ffd0';c.beginPath();c.arc(x,y-34,42,0,TAU);c.stroke()}}
     c.translate(-V.x*ONE,V.i*UP*ONE);fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;H=h;const x=hero.x;hero.x+=hero.ox||0;const done=deep()&&way.draw(c,w,h,{x:V.x,i:V.i,u:V.u,ox:V.ox,oy:V.oy,dpr:host.dpr,poor:host.poor});hero.x=x;if(done){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {ready:()=>!deep()||way.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&way.ready?way.mood:undefined},model:m,tick,draw,grab,second:grab,down(){},cancel(){buffered=null},key,get over(){return over},
     hud:()=>'<span class="plHearts">'+Array.from({length:Math.max(m.full,m.hearts)},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">'+pen.chip('heart',1.25)+'</i>').join('')+'</span><span>'+pen.chip('boots',1.4)+'<b>'+m.n+(P.boss?'':P.run?'칸':'/'+P.goal)+'</b></span>'+(P.run&&best0?'<span>'+pen.chip('crown',1.3)+'<b>'+Math.max(best0,m.n)+'</b></span>':'<span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>')}
 }
 return Object.freeze({LIT:true,LORD,FOE,BOONS,plan,goals,sheets,model,pilot,create})
})();
