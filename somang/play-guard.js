// 성문을 지켜라: Dream's little army holds the road in front of the village
// gate. Numbers come down the road to be caught (+1, +1, +1 … or a ×99 door
// behind thick ice), soldiers shoot by themselves, and wave after wave of
// grumps runs for the gate. Being on one side means not being on the other:
// a packed column of grumps here, a row of locked gift boxes there. Shots that
// fly through a rainbow arch multiply, and a red hoop turns good when shot at.
// Dream breathes fire, and the more grumps are chased off the more the fire
// grows: little flame, twin flames, great fireball, wings of fire, firebird.
// Lengths are in road half-widths: x runs from -1 to 1, z is the way up the
// road with the army at 0 and the gate just behind it.
// The record is kept under the key "road" (the first name of this game).
globalThis.PlayGuard=(()=>{
 'use strict';
 const FAR=14,SEE=5.8,FLY=10,BEAT=.16,FULL=9999999,WALK=3.4,GATE=20,BACK=-1.35,HEAT=.42;
 // Grumps chased off before each new fire, and how each fire flies: side step,
 // drift, how wide it hits and how far it bursts.
 const GROW=[24,90,200,340];
 const FIRES=[{at:[[0,0]],r:.15,burst:0},{at:[[-.1,0],[.1,0]],r:.15,burst:0},{at:[[0,0]],r:.2,burst:.36},{at:[[0,-.17],[0,0],[0,.17]],r:.2,burst:.32},{at:[[0,0]],r:.46,burst:0}];
 const PACE={one:2.1,gate:1.7,ice:1.25,foe:1.25,run:2.1,giant:.85,king:.72};
 // One grump point costs the army this much of a soldier.
 const TRADE=.45;
 const nice=n=>{n=Math.max(1,Math.round(n));return n<20?n:n<100?Math.round(n/5)*5:n<1000?Math.round(n/10)*10:Math.round(n/100)*100};
 const after=(n,op,v)=>Math.max(1,Math.min(FULL,Math.round(op==='×'?n*v:op==='÷'?n/v:n+v)));
 // What the army shoots down each second.
 const power=(n,arms=0)=>(5+n*1.3)*1.3**arms;
 const TOPS=[99,99,99,50,99,20,99,30,99,10];
 const top=level=>TOPS[(level-1)%TOPS.length];
 const lane=s=>s<0?{x0:-1,x1:0}:{x0:0,x1:1};

 // The plan of a stage, written while a sensible captain plays it once: each
 // wave is measured by the army that captain really has at that moment.
 function director(level,dice,ease=1){
   const hard=Math.min(1,(level-1)/34),f=(.62+hard*.5)*ease,late=(level<4?[.35,.48,.6][level-1]:.7+hard*.42)*ease;
   const bag=['doors','stream','boxes',...(level>1?['arch']:[]),...(level>2?['runners','hoops']:[]),...(level>3?['giant']:[]),...(level>7?['squeeze']:[])];
   const waves=3+Math.min(4,Math.floor(level/5)),side=()=>dice()<.5?-1:1;
   let id=0,pr=0,wave=0,next=.4,deck=[],last='',phase='waves',m=null;const out=[];
   const add=(t,wait,o)=>{const q={id:id++,t,at:m.t+wait,...o};out.push(q);return q};
   const can=sec=>power(m.n,m.arms)*sec;
   function pack(x0,x1,total,many,wait,long,o={}){
     many=Math.max(1,Math.min(many,Math.round(total)));const hp=Math.max(1,Math.round(total/many));
     for(let i=0;i<many;i++)add('foe',wait+long*(i+dice()*.8)/many,{x:x0+.1+(x1-x0-.2)*dice(),hp,k:dice.int(0,4),sp:PACE.foe*(.92+dice()*.16),...o})
   }
   const half=(s,...a)=>pack(...(s<0?[-1,0]:[0,1]),...a);
   // Shoulder to shoulder, a whole side of the road full of them.
   function horde(s,total,sec,wait,wide=5){
     const rows=Math.max(3,Math.min(Math.round(sec/.18),Math.floor(total/.3/wide))),hp=Math.max(.3,Math.round(total/rows/wide*100)/100);
     for(let r=0;r<rows;r++)for(let i=0;i<wide;i++)add('foe',wait+r*.18+dice()*.05,{x:(s<0?-1:0)+.08+.84*(i+(r&1?.5:0))/(wide-.5)+(dice()-.5)*.05,hp,k:dice.int(0,4),sp:PACE.foe})
   }
   // Rainbow arches stand still for a while; what is shot through them multiplies.
   const arch=(s,v,wait,stay,z=2.8)=>add('arch',wait,{...lane(s),x:s*.5,v,stay,z});
   // Gift boxes: enough shots open one, and what is inside joins the army.
   const box=(s,sec,wait,o)=>add('crate',wait,{...lane(s),x:s*.5,hp:nice(can(sec)*(.75+hard*.3)),...o});
   const stream=(s,n,v,wait=0,gap=.3)=>{for(let i=0;i<n;i++)add('one',wait+i*gap,{x:s*.5+Math.sin(i*.9)*.1,v})};
   const each=()=>Math.max(1,Math.round(m.n*.045));
   const pair=(s,a,b,wait=0)=>{pr++;add('gate',wait,{...lane(s),...a,pr});add('gate',wait,{...lane(-s),...b,pr})};
   const kinds={
     stream(){const s=side();stream(s,11,each());half(-s,can(2.9)*f,34,.2,2.8);return 5.6},
     doors(){
       const s=side(),m2=dice()<.25?3:2,by=m.n*(m2-1),close=1.6-hard*.7,a=nice(dice()<.5?by*close:by/close);
       pair(s,{op:'+',v:a},wave===1||dice()<.4?{op:'÷',v:2}:{op:'×',v:m2});
       pack(-1,1,can(3.9)*f*1.35,56,1.2,2.8);return 6.4},
     boxes(){
       const s=side(),big=dice()<.5?{op:'×',v:2}:{op:'+',v:nice(m.n*.6)};horde(s,can(4)*f,2.5,.2);
       box(-s,.75,0,{op:'+',v:nice(m.n*.16)});box(-s,1.2,1.5,big);box(-s,1.3,3.1,m.arms<4?{fire:1}:{op:'+',v:nice(m.n*.25)});return 7.6},
     arch(){const s=side(),v=dice()<.5?3:2;arch(s,v,(FAR-SEE)/PACE.foe-1.2,6);horde(s,can(3.6)*f*(1+(v-1)*.7),2.7,0);half(-s,can(.5)*f,8,1,3);stream(-s,8,each(),.4,.4);return 7.4},
     hoops(){const s=side(),a=Math.max(2,Math.round(m.n*.22));for(let i=0;i<3;i++){const x=(i%2?-s:s)*.5;add('hoop',i*1.7,{x,x0:x-.26,x1:x+.26,v:-a,up:Math.max(1,m.n*.045),max:Math.max(3,Math.round(m.n*.32))})}pack(-1,1,can(2)*f,34,1,4.2);return 6.6},
     runners(){stream(-1,5,each(),0,.5);stream(1,5,each(),.25,.5);pack(-1,1,can(1.4)*f,14,1.4,3,{sp:PACE.run,k:1,run:1});return 5},
     giant(){const s=side();add('foe',0,{x:s*.5,hp:nice(can(3.8)*f*1.3),k:2,sp:PACE.giant,big:1});stream(-s,9,each(),.6,.42);half(-s,can(1.2)*f,8,3,1.4);return 6.8},
     squeeze(){stream(0,7,each(),0,.4);pack(-1,-.55,can(1.6)*f,20,.3,2.6);pack(.55,1,can(1.6)*f,20,.3,2.6);return 6}
   };
   function feed(now){
     m=now;if(m.t<next)return;
     if(phase==='waves'){
       if(wave<waves){
         if(!deck.length)deck=dice.mix(bag);
         let k=['stream','doors','boxes'][wave]||deck.pop();if(k===last&&deck.length){deck.unshift(k);k=deck.pop()}
         if(m.n>420&&k==='doors')k='squeeze' in kinds&&level>7?'squeeze':'stream';
         add('wave',0,{n:wave+1});next=m.t+kinds[k]()*(1.02-hard*.14);last=k;wave++;return
       }
       // +1, +1, +1 … on one side, the great door in the ice on the other.
       const s=side();pr++;
       add('sign',.1,{m:top(level)});
       add('ice',.4,{...lane(s),x:s*.5,hp:nice(can(3.4)*(.62+hard*.3)),sp:PACE.ice});
       add('gate',1.05,{...lane(s),op:'×',v:top(level),big:1,pr,sp:PACE.ice});add('gate',1.05,{...lane(-s),op:'+',v:1,pr,sp:PACE.ice});
       stream(-s,16,each(),.2,.34);half(-s,can(1.5)*f,9,2.4,3.4);
       next=m.t+FAR/PACE.ice+1.7;phase='flood';return
     }
     if(phase==='flood'){
       // Everything they have: one side of the road packed full, then the other,
       // each with its arches, and the king behind them all.
       add('flood',0,{});const s=side(),long=3.4+hard*1.2,turn=long+1,come=(FAR-SEE)/PACE.foe;
       for(const [q,w] of[[s,0],[-s,turn]]){
         horde(q,Math.max(60,can(long)*late*3.5),long*.95,w,7);half(-q,Math.max(6,can(.35)*late),10,w+.4,long);
         arch(q,level>2?3:2,w+come-1,long+2.8,2.7);arch(q,2,w+come-.7,long+2.5,3.7)
       }
       if(level>9)for(const [w,x] of[[2,-s*.5],[turn+1.6,s*.5]])add('foe',w,{x,hp:nice(can(1.1)*late),k:2,sp:PACE.giant,big:1});
       add('foe',turn*.55,{x:0,hp:Math.max(10,nice(can(9)*late)),k:5,sp:PACE.king,king:1,big:1});
       arch(s,5,turn*.55+(FAR-SEE)/PACE.king+.4,99,2.7);
       next=1e9;phase='end'
     }
   }
   return {feed,out,waves}
 }

 // A sensible captain: weighs what can be caught against who gets through.
 function pilot(m){
   const w=m.wide(),might=power(m.n,m.arms),gain=(o,v=o.v)=>Math.log(after(m.n,o.op||'+',v)/m.n);let best=null;
   for(const x of [m.to,-.75,-.5,-.25,0,.25,.5,.75]){
     let s=-Math.abs(x-m.x)*.06,many=1,from=9;for(const o of m.items)if(o.t==='arch'&&x>=o.x0&&x<o.x1){many*=o.v;from=Math.min(from,o.z)}
     for(const o of m.items){
       const eta=o.z/o.sp;if(eta<-.05)continue;
       if(o.t==='hoop'){if(eta<3&&Math.abs(o.x-x)<.2+w*.8)s+=gain(o,Math.min(o.max,Math.round(o.v+Math.max(0,eta-.2)/BEAT*o.up*.6)))*(eta<1?3.2:2)}
       else if(o.t==='one'){if(eta<1.5&&Math.abs(o.x-x)<.2+w)s+=o.v/m.n*2.2*(1-eta*.4)}
       else if(x>=o.x0&&x<o.x1){
         if(o.t==='gate'){if(eta<2.6)s+=gain(o)*(eta<1.2?3.2:1.6)}
         else if(o.t==='crate'){if(o.z<SEE&&o.hp<might*eta*1.05)s+=(o.fire?.9:.45+gain(o)*1.6)*(eta<2.4?1.3:1)}
         else if(o.t==='ice'&&o.z<SEE&&o.hp<might*eta*1.15+m.n*.6)s+=1.5+(eta<2.5?1.2:0)
       }
     }
     for(const o of m.foes){
       if(o.z>SEE)continue;const near=Math.abs(o.x-x)<w*.9+(o.big?.3:.1),cost=Math.min(1,(o.king?20:o.big?5:1)/m.gate);
       if(near)s+=Math.min(1.2,o.hp/might)*.55*(1+2/(o.z+1.6))*(o.z>from?1+.3*(many-1):1)+(o.z<1.6?cost*1.6:cost*.25)
     }
     if(!best||s>best[1]+.02)best=[x,s]
   }
   return best[0]
 }

 function run(level,script,feed){
   const m={level,t:0,x:0,to:0,n:5,most:5,arms:0,ember:0,heat:0,gate:GATE,items:[],foes:[],shots:[],script,at:0,wave:0,waves:0,beat:0,odd:0,felled:0,events:[],done:null,top:top(level)};
   const say=(k,o)=>m.events.push({k,...o});
   m.wide=()=>Math.min(.54,.12+.032*Math.sqrt(m.n));
   const grow=n=>{m.n=n;m.most=Math.max(m.most,n)};
   function spawn(q){
     if(q.t==='wave'){m.wave=q.n;say('wave',{n:q.n});return}
     if(q.t==='sign'){m.wave=m.waves+1;say('sign',{m:q.m});return}
     if(q.t==='flood'){m.flood=1;say('flood',{});return}
     const o={...q,z:q.z??FAR,sp:q.sp||PACE[q.t]||PACE.ice};if(o.hp)o.all=o.hp;if(q.t==='arch')say('arch',{o});
     (q.t==='foe'?m.foes:m.items).push(o);if(q.king)say('king',{o})
   }
   function hurt(d){m.sore=(m.sore||0)+d*TRADE;const k=Math.min(m.n-1,Math.floor(m.sore+1e-6));m.sore-=k;m.n-=k}
   function warm(k){m.ember+=k;while(m.arms<GROW.length&&m.ember>=GROW[m.arms]){m.arms++;say('evolve',{tier:m.arms})}}
   function broke(o){
     o.gone=1;const from=m.n;if(o.op)grow(after(m.n,o.op,o.v));say(o.t,{o,from});
     if(o.fire)warm(Math.max(0,(GROW[m.arms]??0)-m.ember))
   }
   function fell(o){
     o.gone=1;m.felled++;say('fell',{o});warm(o.king?0:o.big?6:1);
     if(o.king){const k=m.gate/GATE;m.done={won:true,stars:k>=.9?3:k>=.5?2:1};for(const q of m.foes)if(!q.gone){q.gone=1;say('fell',{o:q})}}
   }
   function shoot(dt){
     m.beat+=dt;if(m.beat<BEAT)return;m.beat-=BEAT;m.odd^=1;
     const k=Math.min(9,1+Math.floor(Math.sqrt(m.n)/1.7)),d=power(m.n,m.arms)*.55*BEAT/k,w=m.wide()*.88;
     for(let i=0;i<k;i++)m.shots.push({x:m.x+(k>1?((i+(m.odd?.25:-.25))/(k-1)*2-1)*w:(m.odd?.05:-.05)),z:.15,d,part:1/k});
   }
   // Dream's own fire goes up the middle.
   function blaze(dt){
     m.heat+=dt;if(m.heat<HEAT)return;m.heat-=HEAT;
     const q=FIRES[m.arms],d=power(m.n,m.arms)*.45*HEAT/q.at.length;
     for(const [dx,vx] of q.at)m.shots.push({x:m.x+dx,vx,z:.35,d,part:.5/q.at.length,fire:m.arms+1,r:q.r,burst:q.burst});
     say('blaze',{tier:m.arms})
   }
   m.step=(dt,to)=>{
     if(m.done)return;
     feed?.(m);m.t+=dt;if(to!=null)m.to=to;
     while(m.at<m.script.length&&m.script[m.at].at<=m.t)spawn(m.script[m.at++]);
     const lim=1-m.wide()*.55;m.to=Math.max(-lim,Math.min(lim,m.to));m.x+=Math.max(-WALK*dt,Math.min(WALK*dt,m.to-m.x));
     shoot(dt);blaze(dt);const w=m.wide();
     // Grumps by how far up the road they are, so an arrow only asks the near ones.
     const rows=[];for(const o of m.foes)if(!o.gone&&o.z<SEE+1)(rows[Math.max(0,Math.floor((o.z+2)*2))]||=[]).push(o);
     // Arrows go through whoever they are strong enough for.
     const more=[];
     for(const s of m.shots){
       const z=s.z;s.z+=(s.fire?FLY*.8:FLY)*dt;if(s.vx)s.x+=s.vx*dt*3;
       for(const o of m.items){
         if(o.t==='arch'){
           if(o.gone||z>=o.z||s.z<o.z||s.x<o.x0||s.x>o.x1)continue;
           // Through the arch: more of them, each as strong as before.
           const k=m.shots.length+more.length>150||s.fire>2?1:Math.min(s.fire?2:3,o.v);s.d*=o.v/k;s.hot=(s.hot||1)*o.v;say('pass',{o});
           for(let i=1;i<k;i++)more.push({...s,x:Math.max(o.x0+.04,Math.min(o.x1-.04,s.x+(i%2?1:-1)*(.05+.05*i)))});continue
         }
         if(o.gone||o.z<z-.15||o.z>s.z+.05||s.x<o.x0||s.x>o.x1)continue;
         if(o.hp>0){const d=Math.min(s.d,o.hp);o.hp-=d;s.d=0;say('hit',{o,x:s.x});if(o.hp<=.001)broke(o)}
         else if(o.up){const was=o.v;o.v=Math.min(o.max,o.v+o.up*s.part);s.d=0;say('hit',{o,x:s.x});if(was<0&&o.v>=0)say('turn',{o})}
         if(!(s.d>0))break
       }
       if(s.d>0)near:for(let r=Math.max(0,Math.floor((z+1.8)*2));r<=(s.z+2.08)*2;r++)for(const o of rows[r]||[]){
         if(o.gone||o.z<z-.2||o.z>s.z+.08||Math.abs(o.x-s.x)>(o.king?.6:o.big?.2:0)+(s.r||.13))continue;
         if(s.burst){
           // A great fireball bursts among them.
           const all=s.d;s.d=0;say('burst',{x:s.x,z:o.z,r:s.burst});
           for(let k=Math.max(0,r-1);k<=r+1;k++)for(const q of rows[k]||[]){
             if(q.gone||q!==o&&Math.hypot(q.x-s.x,q.z-o.z)>s.burst)continue;
             q.hp-=q===o?all:all*.55;q.hurt=m.t;if(q.hp<=.001){fell(q);if(m.done)return}
           }
           break near
         }
         const d=Math.min(s.d,o.hp);o.hp-=d;s.d-=d;o.hurt=m.t;if(o.big)say('hit',{o,x:s.x});if(o.hp<=.001){fell(o);if(m.done)return}
         if(s.d<=.001)break near
       }
       if(s.d<=.001||s.z>SEE)s.gone=1
     }
     m.shots=m.shots.filter(s=>!s.gone);m.shots.push(...more);
     for(const o of m.items){
       if(o.gone)continue;
       if(o.t==='arch'){if(m.t-o.at>o.stay)o.gone=1;continue}
       // A gift box that arrives locked is a chance gone by.
       if(o.t==='crate'&&o.z<=.3){o.gone=1;say('miss',{o});continue}
       // Ice that is still standing when it arrives costs one soldier a point.
       if(o.hp>0&&o.z<=.12&&o.z>-.4&&m.x+w*.4>o.x0&&m.x-w*.4<o.x1&&m.n>1){const d=Math.min((m.n-1)/TRADE,Math.ceil(o.hp),Math.ceil(o.all/.45*dt));hurt(d);o.hp-=d;say('lose',{o,d});if(o.hp<=.001)broke(o);continue}
       const was=o.z;o.z-=o.sp*dt;
       if(o.t==='one'){if(o.z<=.05&&o.z>-.8&&Math.abs(o.x-m.x)<.16+w){o.gone=1;grow(after(m.n,'+',o.v));say('one',{o})}}
       else if(o.t==='hoop'&&was>0&&o.z<=0){
         if(Math.abs(o.x-m.x)<.2+w*.8){const from=m.n,v=Math.round(o.v);o.gone=1;grow(after(m.n,'+',v));say('hoop',{o,from,v,good:v>=0})}
       }
       else if(o.t==='gate'&&was>0&&o.z<=0){
         if(m.x>=o.x0&&(m.x<o.x1||o.x1===1)&&!m.items.some(q=>q!==o&&q.t==='ice'&&!q.gone&&q.x0===o.x0)){
           const from=m.n,v=Math.round(o.v);o.gone=1;grow(after(m.n,o.op,v));say('gate',{o,from,v,good:m.n>=from})
         }
       }
       if(o.z<BACK-.4)o.gone=1
     }
     for(const o of m.foes){
       if(o.gone)continue;
       const r=o.king?.5:o.big?.25:.06;
       if(o.z<.18&&o.z>-1.15&&m.n>1&&Math.abs(o.x-m.x)<w+r){
         const d=Math.min((m.n-1)/TRADE,o.hp,o.all/(o.king?2.4:o.big?.9:.06)*dt);hurt(d);o.hp-=d;say('lose',{o,d});
         if(o.hp<=.001){fell(o);if(m.done)return}
         continue
       }
       o.z-=o.sp*dt;
       if(o.z<=BACK){
         o.gone=1;m.gate=Math.max(0,m.gate-(o.king?GATE:o.big?5:1));say('breach',{o});
         if(!m.gate){m.done={won:false};say('lost',{});return}
       }
     }
     m.items=m.items.filter(o=>!o.gone);m.foes=m.foes.filter(o=>!o.gone)
   };
   return m
 }
 // Which battle each stage plays: the first of its many possible ones that
 // quick, slow and clumsy hands could all hold (play-smoke.cjs plays them).
 const PICK=[0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,5,2,0,0,2,0,1,1,2,3,0,2,2,3,0,1,0,3,0,0,1];
 const plans=new Map();
 function plan(level,go=PICK[level-1]||0){
   const key=level+':'+go;if(plans.has(key))return plans.get(key);
   const d=director(level,HavenPlay.dice(level*173+29+go*7919),1-go*.03),m=run(level,[],now=>{d.feed(now);const l=d.out.splice(0);if(l.length){now.script.push(...l);const left=now.script.splice(now.at).sort((a,b)=>a.at-b.at);now.script.push(...left)}});
   let to=0,think=0;while(!m.done&&m.t<150){if((think-=1/30)<=0){think=.3;to=pilot(m)}m.step(1/30,to);m.events.length=0}
   const got={script:m.script,waves:d.waves,won:!!m.done?.won,left:m.gate,time:m.t,n:m.n};plans.set(key,got);return got
 }
 const model=(level,go)=>{const p=plan(level,go),m=run(level,p.script.map(o=>({...o})));m.waves=p.waves;m.time=p.time;return m};

 // ---------------------------------------------------------------- picture
 const DEEP=6,CROWD=130,FIRE=['꼬마 불꽃','쌍둥이 불꽃','큰 불덩이','불날개','불새'];
 const FLAME=[['#ffe27a','#ff8a2a','#f0431e'],['#ffe27a','#ff8a2a','#f0431e'],['#fff0a0','#ff9a2a','#e8331e'],['#fff3b0','#ffab2a','#ff4a3a'],['#ffffff','#ffd24a','#ff5a8a']];
 const SKIES=[
   {sky:['#4fb4f7','#a9e2ff','#fff3cf'],hill:['#a5dd96','#83cf79'],grass:['#a4e069','#93d65b'],road:['#ffeec6','#ffe3ad'],curb:['#ff8fae','#ffffff']},
   {sky:['#ff8f8a','#ffc48a','#fff0bd'],hill:['#e7a67e','#c98a72'],grass:['#cfdc6c','#bfd05e'],road:['#fff0d2','#ffe2b8'],curb:['#ff9a4d','#fff6e2']},
   {sky:['#3b3f9a','#7a6fd0','#ffb9d6'],hill:['#6a6cbf','#5757a8'],grass:['#6fae8f','#63a184'],road:['#e9dcff','#dacaf8'],curb:['#8f7bea','#fff3b5'],night:1},
   {sky:['#6ad3e8','#ffd4ea','#fff7dd'],hill:['#f3b4d6','#d99bd0'],grass:['#aee8b2','#9ddfa6'],road:['#fff4f8','#ffe4ef'],curb:['#7fd8f0','#ffffff']}
 ];
 // The neighbours from behind: body, scarf, ears and tail of each.
 const PALS=[
   {fur:'#fff4e6',low:'#e6cdb4',coat:'#ff8fb8',scarf:'#e8456f',ear:'long'},{fur:'#c47a45',low:'#91512a',scarf:'#ee4455',ear:'round'},
   {fur:'#ffdc3a',low:'#e6a712',scarf:'#4fb6ee',ear:'tuft'},{fur:'#ffac54',low:'#dd7a26',scarf:'#38b79c',ear:'point',tail:'#ffac54'},
   {fur:'#ffffff',low:'#cfd2e2',coat:'#3a3a4c',scarf:'#7fd33a',ear:'round',tip:'#3a3a4c'},{fur:'#fff1dc',low:'#dcc3a2',scarf:'#ffc02e',ear:'flop',tip:'#9a5c36'},
   {fur:'#ff8a3c',low:'#d75a18',scarf:'#25b0a0',ear:'point',tip:'#5a2c1c',tail:'#fff4e6'},{fur:'#a9b2ea',low:'#7a82c6',scarf:'#8a55d8',ear:'big',tip:'#ffa8c8'}
 ];
 const count=n=>n>=1e6?(n/1e4).toFixed(0)+'만':String(n).replace(/\B(?=(\d{3})+$)/g,',');


 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,shade,glow,star,heart,dream,friend,pic,grump,tag}=pen;
   const m=model(level),fx=o.sparks(280),look=SKIES[Math.floor((level-1)/2)%SKIES.length];
   const stamps=new Map(),pals=[],ghosts=[];
   let t=0,L=null,drag=null,shown=m.n,big=0,banner=null,tip=first?'손가락을 좌우로 밀어요!':'',tipT=first?7:0,chain=0,chainT=0,joy=0,sad=0,arched=0,sky=null,land=null,boom=0,lean=0,hitT=0,hurtT=0,popT=0,flare=0,breach=0,king=null,puffs=0;
   const shout=(s,color='#fff',sec=1.4)=>banner={s,color,t:0,sec};
   shout('적군이 온다!','#fff3b0',1.7);
   function layout(w,h){
     if(L&&L.w===w&&L.h===h)return;
     const flat=h<480&&w>h;
     L={w,h,flat,R:Math.min(w*.43,h*(flat?.56:.36)),hy:h*(flat?.2:.17),cy:h*(flat?.7:.705)};L.wall=at(0,BACK+.12).y;sky=land=null
   }
   // Screen spot of a place on the road, d up the road from the army.
   const at=(x,d)=>{const s=DEEP/(DEEP+Math.max(-2.9,d));return{x:L.w/2+x*L.R*s,y:L.hy+(L.cy-L.hy)*s,u:L.R*s}};
   const dim=d=>Math.max(0,Math.min(1,(FAR-d)/2));
   // Pictures drawn once and stamped many times.
   function stamp(key,w,h,draw){
     let q=stamps.get(key);if(q)return q;
     q=document.createElement('canvas');q.width=Math.ceil(w*2);q.height=Math.ceil(h*2);const g=q.getContext('2d');g.scale(2,2);g.translate(w/2,h);draw(g);stamps.set(key,q);return q
   }
   const put=(c,q,x,y,h)=>{const w=h*q.width/q.height;c.drawImage(q,x-w/2,y-h,w,h)};
   const ball=(c,x,y,rx,ry,a,b)=>{const g=c.createRadialGradient(x-rx*.35,y-ry*.45,rx*.1,x,y,Math.max(rx,ry)*1.15);g.addColorStop(0,'#fff');g.addColorStop(.22,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()};
   // A soldier from behind: a neighbour with a helmet, a plume and a round
   // shield on the back. The helmet shines more as the fire grows.
   const METAL=[['#e9b27a','#a8693a'],['#e4ebf5','#8c9ab4'],['#ffe27a','#d9931f'],['#ffd0e4','#d9588f'],['#c9f3ff','#4f9fdc']];
   function pal(k,f,rank){
     return stamp('pal'+k+f+rank,88,124,c=>{
       const p=PALS[k],coat=p.coat||p.fur,dark=p.coat?p.coat:p.low,foot=p.ear==='tuft'?'#ff9a2e':p.coat&&k===4?'#3a3a4c':p.low,e=p.tip||p.fur,l=p.tip||p.low;
       for(const s of[-1,1])ball(c,s*10,-5-((f?s:-s)>0?7:0),9,6,foot,foot);
       if(p.tail){c.strokeStyle=p.low;c.lineCap='round';c.lineWidth=12;c.beginPath();c.moveTo(12,-18);c.quadraticCurveTo(34,-16,30,-38);c.stroke();ball(c,30,-39,8,9,p.tail,p.tail)}
       ball(c,0,-25,22,21,coat,dark);for(const s of[-1,1])ball(c,s*21,-28+(f?s:-s)*3,6.5,10,coat,dark);
       for(const s of[-1,1]){
         if(p.ear==='long')ball(c,s*13,-98,6,16,p.fur,p.low);
         else if(p.ear==='round')ball(c,s*23,-82,9,9,e,l);
         else if(p.ear==='big')ball(c,s*28,-73,12,12,p.fur,p.low);
         else if(p.ear==='flop')ball(c,s*27,-58,8,16,e,l);
         else if(p.ear==='point'){c.fillStyle=e;c.strokeStyle=e;c.lineJoin='round';c.lineWidth=5;c.beginPath();c.moveTo(s*12,-82);c.lineTo(s*27,-99);c.lineTo(s*28,-70);c.closePath();c.fill();c.stroke()}
       }
       ball(c,0,-62,28,24,p.fur,p.low);
       // helmet, brim and plume
       const [a,b]=METAL[rank],g=c.createLinearGradient(-26,-92,26,-60);g.addColorStop(0,'#fff');g.addColorStop(.3,a);g.addColorStop(1,b);
       c.fillStyle=g;c.beginPath();c.moveTo(-28,-64);c.bezierCurveTo(-30,-98,30,-98,28,-64);c.quadraticCurveTo(0,-54,-28,-64);c.fill();
       c.strokeStyle=b;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-28,-64);c.quadraticCurveTo(0,-53,28,-64);c.stroke();
       for(const [x,y,r] of[[0,-92,6],[-2,-100,7],[2,-109,6]])ball(c,x,y,r,r*1.15,p.scarf,p.scarf);
       ball(c,0,-28,17,17,b,b);ball(c,0,-28,14,14,p.scarf,p.scarf);if(rank>1)star(c,0,-28,8,'#fff3b0',null);else heart(c,0,-28,6.5,'#fff')
     })
   }
   const foe=(k,f)=>stamp('foe'+k+f,84,78,c=>{c.translate(0,-5);grump(c,0,0,k,1.05,false,f?1.5:-1.5)});
   const one=v=>stamp('one'+v,86,64,c=>{
     const g=c.createLinearGradient(0,-60,0,-6);g.addColorStop(0,'#c9ff8c');g.addColorStop(1,'#3fae35');
     round(c,-38,-58,76,50,22);c.fillStyle='#fff';c.fill();round(c,-34,-54,68,42,19);c.fillStyle=g;c.fill();
     c.fillStyle='#ffffff70';round(c,-26,-51,52,13,7);c.fill();text(c,'+'+v,0,-32,v>99?23:30,'#fff','#23801f',.2)
   });
   // Fire: a flame with a white heart; the last one has wings.
   const tongue=(c,w,h,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,-h);c.bezierCurveTo(w*.35,-h*.62,w,-h*.5,w*.86,-h*.1);c.bezierCurveTo(w*.7,h*.24,-w*.7,h*.24,-w*.86,-h*.1);c.bezierCurveTo(-w,-h*.5,-w*.2,-h*.55,0,-h);c.fill()};
   const flame=(tier,f)=>stamp('flame'+tier+f,150,130,c=>{
     const q=FLAME[tier];c.translate(0,-52);
     const g=c.createRadialGradient(0,0,6,0,0,tier===4?74:50);g.addColorStop(0,q[1]+'cc');g.addColorStop(1,q[1]+'00');c.fillStyle=g;c.fillRect(-75,-75,150,127);
     if(tier===4)for(const s of[-1,1]){c.save();c.scale(s,1);for(const [col,k] of[[q[2],1],[q[1],.78],[q[0],.5]]){c.fillStyle=col;c.beginPath();c.moveTo(4,14*k);c.bezierCurveTo(30*k,6,44*k,-30-f*6,70*k,-34-f*10);c.bezierCurveTo(66*k,-10,58*k,2,44*k,8);c.bezierCurveTo(46*k,18,28*k,26,6,26*k);c.fill()}c.restore()}
     const w=tier===2?34:tier===4?20:24,h=tier===2?50:tier===4?48:40+f*5;tongue(c,w,h,q[2]);tongue(c,w*.76,h*.76,q[1]);tongue(c,w*.46,h*.48,q[0]);
     if(tier===4){c.fillStyle='#fff';for(const s of[-1,1]){c.beginPath();c.arc(s*5,-14,3,0,TAU);c.fill()}}
   });

   // A door over one lane. Good ones are blue or gold, the great one a rainbow.
   function gate(c,q,d,been=0){
     const v=Math.round(q.v),great=q.big&&q.op==='×',bad=q.op==='÷',a=at(q.x0+.05,d),b=at(q.x1-.05,d),u=a.u,w=b.x-a.x,x=a.x,ht=u*(great?1.5:.86),y=a.y;
     let fade=d<0?Math.max(0,1+d*1.6):dim(d);if(been)fade*=1-been;if(fade<=.01||w<4)return;
     c.save();c.globalAlpha=fade;
     const col=bad?['#ff9aa8','#ef3f63','#b01d45']:great?['#fff3a0','#ff9d2e','#c2501a']:q.op==='×'?['#ffe98a','#ffab2e','#b8601a']:['#a6ecff','#2fa8f2','#1766b8'];
     const g=c.createLinearGradient(0,y-ht,0,y);
     if(great){glow(c,x+w/2,y-ht*.55,u*1.15,'rgba(255,240,150,.8)',fade);['#ff7fb0ee','#ffc24dee','#fff08aee','#8fe88aee','#7ccbffee','#c79bffee'].forEach((k,i)=>g.addColorStop(((i/6+t*.35)%1),k))}
     else{g.addColorStop(0,col[0]+'e0');g.addColorStop(1,col[1]+'a8')}
     c.globalAlpha=fade;c.fillStyle=g;round(c,x,y-ht,w,ht,u*.1);c.fill();c.lineWidth=Math.max(1.5,u*.035);c.strokeStyle='#ffffffe6';c.stroke();
     c.save();round(c,x,y-ht,w,ht,u*.1);c.clip();c.fillStyle='#ffffff55';const sh=x-w*.4+((t*.6+q.id*.3)%1.6)*w;c.beginPath();c.moveTo(sh,y);c.lineTo(sh+w*.16,y);c.lineTo(sh+w*.42,y-ht);c.lineTo(sh+w*.26,y-ht);c.fill();c.restore();
     for(const px of[x,x+w]){const pg=c.createLinearGradient(px-u*.05,0,px+u*.05,0);pg.addColorStop(0,'#fff');pg.addColorStop(1,col[1]);c.fillStyle=pg;round(c,px-u*.045,y-ht-u*.05,u*.09,ht+u*.06,u*.045);c.fill();ball(c,px,y-ht-u*.06,u*.07,u*.07,col[0],col[1])}
     const s=q.op+count(v),z=Math.min(u*(great?.58:.42),w*1.45/Math.max(2,s.length))*(great?1+.06*Math.sin(t*8):1);
     text(c,s,x+w/2,y-ht*(great?.68:.5),z,'#fff',col[2],.17);
     if(great)for(let i=0;i<5;i++){const k=(t*.5+i*.2)%1;star(c,x+w*(.08+.84*((i*.37)%1)),y-k*ht*1.1,u*.055*Math.sin(k*Math.PI),'#fff',null,t*3+i)}
     c.restore()
   }
   function ice(c,q,d){
     const a=at(q.x0+.06,d),b=at(q.x1-.06,d),u=a.u,w=b.x-a.x,ht=u*.74,hot=t-(q.shakeT||-9)<.1,x=a.x+(hot?Math.sin(t*90)*u*.018:0),y=a.y,left=q.hp/q.all,cols=3,rows=2,bw=w/cols,bh=ht/rows;
     c.save();c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1+d));shade(c,x+w/2,y,w*.56,u*.07,.2);
     for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
       const g=c.createLinearGradient(0,y-(r+1)*bh,0,y-r*bh);g.addColorStop(0,'#f4fdff');g.addColorStop(.35,'#b9ecff');g.addColorStop(1,'#6cb9ee');
       c.fillStyle=g;round(c,x+k*bw+u*.008,y-(r+1)*bh+u*.008,bw-u*.016,bh-u*.016,u*.06);c.fill();c.lineWidth=Math.max(1,u*.014);c.strokeStyle='#ffffffd8';c.stroke();c.fillStyle='#ffffffb0';round(c,x+k*bw+bw*.16,y-(r+1)*bh+bh*.16,bw*.3,bh*.14,bh*.07);c.fill()
     }
     cracks(c,x,y,w,ht,u,left,'#2f78b8');tag(c,x+w/2,y-ht-u*.02,count(Math.ceil(q.hp)),'me',Math.max(9,u*.24)*(hot?1.12:1));c.restore()
   }
   function cracks(c,x,y,w,ht,u,left,col){
     if(left>=.85)return;c.strokeStyle=col;c.lineWidth=Math.max(1,u*.013);c.beginPath();
     for(let i=0;i<Math.ceil((1-left)*9);i++){let px=x+w*((i*.37+.2)%1),py=y-ht*((i*.53+.3)%1);c.moveTo(px,py);for(let j=0;j<3;j++){px+=Math.cos(i*2.1+j*1.7)*u*.08;py+=Math.sin(i*2.1+j*1.7)*u*.08;c.lineTo(px,py)}}c.stroke()
   }
   // A ribboned gift box with its strength on the front and what it holds
   // floating over it.
   const WRAP=[['#ffb3d2','#f0598f','#fff3b0','#a82a5e'],['#a8e6ff','#3a9be6','#fff3b0','#1b5c9e'],['#ffd79a','#f0902e','#fff','#a2500f']];
   function gift(c,q,d){
     const p=at(q.x,d),u=p.u,hot=t-(q.shakeT||-9)<.1,sq=hot?1.05:1,w=u*.62*sq,h=u*.44/sq,x=p.x+(hot?Math.sin(t*90)*u*.015:0),y=p.y,[a,b,r,ink]=WRAP[q.fire?2:q.op==='×'?0:1];
     c.save();const fade=dim(d)*Math.max(0,Math.min(1,1+d));c.globalAlpha=fade;shade(c,x,y,w*.62,u*.07,.22);
     let g=c.createLinearGradient(0,y-h,0,y);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;round(c,x-w/2,y-h,w,h,u*.07);c.fill();
     c.fillStyle=r;c.fillRect(x-w*.085,y-h,w*.17,h);cracks(c,x-w/2,y,w,h,u,q.hp/q.all,ink);
     g=c.createLinearGradient(0,y-h*1.22,0,y-h*.9);g.addColorStop(0,'#fff');g.addColorStop(.35,a);g.addColorStop(1,b);c.fillStyle=g;round(c,x-w*.55,y-h*1.2,w*1.1,h*.32,u*.05);c.fill();c.fillStyle=r;c.fillRect(x-w*.085,y-h*1.2,w*.17,h*.32);
     for(const s of[-1,1]){c.save();c.translate(x,y-h*1.2);c.scale(s,1);c.fillStyle=r;c.strokeStyle=ink+'55';c.lineWidth=Math.max(1,u*.01);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(u*.05,-u*.17,u*.24,-u*.14,u*.17,-u*.02);c.quadraticCurveTo(u*.1,u*.02,0,0);c.fill();c.stroke();c.restore()}
     text(c,count(Math.ceil(q.hp)),x,y-h*.46,u*.25*(hot?1.14:1),'#fff',ink,.2);
     const by=y-h*1.2-u*.34+Math.sin(t*4+q.id)*u*.025,z=u*.19;glow(c,x,by,z*2,'rgba(255,250,200,.85)',fade);c.globalAlpha=fade;
     if(q.fire)put(c,flame(Math.min(4,m.arms+1),Math.sin(t*14)>0?1:0),x,by+u*.33,u*.68);
     else{ball(c,x,by,z*1.12,z*1.12,q.op==='×'?'#ffd84a':'#8fe06a',q.op==='×'?'#f08a1e':'#3fa03a');c.lineWidth=Math.max(1.5,u*.022);c.strokeStyle='#fff';c.beginPath();c.arc(x,by,z*1.12,0,TAU);c.stroke();const n=q.op+count(q.v);text(c,n,x,by,Math.min(u*.22,u*.56/n.length),'#fff',q.op==='×'?'#a2500f':'#1f6a20',.2)}
     c.restore()
   }
   // A rainbow arch over one lane: shots that fly through come out as many.
   function arch(c,q,d){
     const age=m.t-q.at,k=Math.min(1,age*4)*Math.min(1,Math.max(0,(q.stay-age)*4));if(k<=0)return;
     const a=at(q.x0+.08,d),b=at(q.x1-.08,d),u=a.u,w=b.x-a.x,x=a.x+w/2,y=a.y,ht=u*.6*(k<1?k*1.15:1),pass=t-(q.passT||-9)<.12;
     c.save();c.globalAlpha=k;const pathway=r=>{c.beginPath();c.moveTo(x-w/2*r,y);c.lineTo(x-w/2*r,y-ht*.45*r);c.bezierCurveTo(x-w/2*r,y-ht*1.14*r,x+w/2*r,y-ht*1.14*r,x+w/2*r,y-ht*.45*r);c.lineTo(x+w/2*r,y)};
     const g=c.createLinearGradient(0,y-ht,0,y);g.addColorStop(0,pass?'#ffffffb0':'#bff4ff80');g.addColorStop(1,'#7fd8ff30');pathway(1);c.fillStyle=g;c.fill();
     c.lineCap='round';c.lineWidth=u*.036;['#ff6f91','#ffb84a','#fff07a','#7fe08a','#6fc4ff'].forEach((f,i)=>{pathway(1.04-i*.07);c.strokeStyle=f;c.stroke()});
     for(const s of[-1,1]){ball(c,x+s*w*.45,y,u*.085,u*.06,'#fff','#ffc0dc');star(c,x+s*w*.45,y-ht*.62+Math.sin(t*5+s)*u*.02,u*.06,'#fffbd0','#ffb52e',t*2*s)}
     const z=u*.17*(pass?1.12:1),top=y-ht*.98;ball(c,x,top,z*1.2,z*1.2,'#7fd0ff','#2b7fe0');c.lineWidth=Math.max(1.5,u*.025);c.strokeStyle='#fff';c.beginPath();c.arc(x,top,z*1.2,0,TAU);c.stroke();text(c,'×'+q.v,x,top,z*1.35,'#fff','#1c4fa8',.2);c.restore()
   }
   // A hoop with a number that climbs while it is shot at.
   function hoop(c,q,d){
     const p=at(q.x,d),u=p.u,v=Math.round(q.v),bad=v<0,hot=t-(q.shakeT||-9)<.12,r=u*.29*(hot?1.06:1),y=p.y-u*.36+Math.sin(t*4+q.id)*u*.02,col=bad?['#ffb0bb','#ef3f63','#a0163c']:['#c2ffb0','#3fbf5a','#1b7a36'];
     c.save();c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1+d*1.4));shade(c,p.x,p.y,r*.9,u*.05,.18);
     const g=c.createRadialGradient(p.x,y,r*.1,p.x,y,r);g.addColorStop(0,'#ffffffa0');g.addColorStop(1,col[1]+'70');c.fillStyle=g;c.beginPath();c.arc(p.x,y,r,0,TAU);c.fill();
     c.lineWidth=u*.075;c.strokeStyle=col[1];c.stroke();c.lineWidth=u*.024;c.strokeStyle=col[0];c.beginPath();c.arc(p.x,y,r*1.03,-2.6,-.6);c.stroke();
     for(let i=0;i<6;i++){const a=t*(bad?-1:1.6)+i*TAU/6;if(bad)ball(c,p.x+Math.cos(a)*r,y+Math.sin(a)*r,u*.032,u*.032,col[0],col[2]);else star(c,p.x+Math.cos(a)*r,y+Math.sin(a)*r,u*.055,'#fff6b0','#ffa52e',a)}
     const n=(bad?'−':'+')+count(Math.abs(v));text(c,n,p.x,y,Math.min(u*.27,u*.72/n.length)*(hot?1.14:1),'#fff',col[2],.2);c.restore()
   }
   function grunt(c,q,d){
     const p=at(q.x,d),u=p.u,hot=t-(q.hot||-9)<.1,hop=Math.abs(Math.sin(t*(q.run?13:8)+q.id*1.7))*u*(q.big?.07:.05);c.globalAlpha=dim(d);
     if(q.big){
       const s=u/62*.86*(hot?1.04:1);shade(c,p.x,p.y,u*.38,u*.09,.24);grump(c,p.x,p.y-hop,q.k,s,false,t*5);
       tag(c,p.x,p.y-u*.92-hop,count(Math.ceil(q.hp)),'boss',Math.max(9,u*.2))
     }else if(q.run){c.save();c.translate(p.x,p.y-u*.16-hop);c.rotate(-t*9-q.id);c.drawImage(foe(1,0),-u*.19,-u*.19,u*.38,u*.35);c.restore()}
     else put(c,foe(q.k,Math.sin(t*8+q.id*1.7)>0),p.x,p.y-hop,u*(hot?.46:.42));
     c.globalAlpha=1
   }
   function boss(c,q,d){
     const p=at(0,d),u=p.u*(L.flat?.6:.9),up=joy>0?joy*joy*.32:0,hop=joy?0:Math.abs(Math.sin(t*4))*u*.1,s=u/62*(t-(q.hot||-9)<.08?1.03:1)*Math.max(.35,1-up*.35);
     c.save();const a=dim(d)*(joy?Math.max(0,1-Math.max(0,joy-1.6)):1);glow(c,p.x,p.y-u*.9-up*u,u*1.7,joy?'rgba(255,238,150,.85)':'rgba(120,70,200,.5)',a);c.globalAlpha=a;
     shade(c,p.x,p.y,u*.8,u*.14,.25);grump(c,p.x,p.y-hop-up*u,5,s*1.72,joy>0,t*5);
     if(!joy){const w=u*1.5,y=p.y-u*2.12;round(c,p.x-w/2,y,w,u*.16,u*.08);c.fillStyle='#3b2560';c.fill();const g=c.createLinearGradient(0,y,0,y+u*.16);g.addColorStop(0,'#ff9ab8');g.addColorStop(1,'#e0345f');c.fillStyle=g;round(c,p.x-w/2+u*.02,y+u*.02,Math.max(u*.1,(w-u*.04)*q.hp/q.all),u*.12,u*.06);c.fill();text(c,count(Math.ceil(q.hp)),p.x,y-u*.15,u*.3,'#fff','#5c34a8',.2)}
     c.restore()
   }

   // Sky, hills, road and houses only change with the window.
   function scene(){
     const {w,h,hy}=L,sheet=()=>{const q=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);q.width=Math.ceil(w*k);q.height=Math.ceil(h*k);const c=q.getContext('2d');c.scale(k,k);return [q,c]};
     let [q,c]=sheet(),g=c.createLinearGradient(0,0,0,hy*1.05);look.sky.forEach((k,i)=>g.addColorStop(i/2,k));c.fillStyle=g;c.fillRect(0,0,w,h);
     if(look.night)for(let i=0;i<60;i++){c.globalAlpha=.4+(i%5)*.12;star(c,(i*173.3)%w,(i*61.7)%(hy*.8),1.5+(i%4),'#fff7c4',null,i)}c.globalAlpha=1;sky=q;
     [q,c]=sheet();land=q;
     for(const [k,amp,y] of[[0,.2,.93],[1,.11,1]]){c.fillStyle=look.hill[k];c.beginPath();c.moveTo(0,hy+4);for(let x=0;x<=w;x+=8)c.lineTo(x,hy*y-hy*amp*(.5+.5*Math.sin(x/(w*.11+k*24)+k*2+level)));c.lineTo(w,hy+4);c.fill()}
     g=c.createLinearGradient(0,hy*.72,0,hy);g.addColorStop(0,look.sky[2]+'00');g.addColorStop(1,look.sky[2]);c.fillStyle=g;c.fillRect(0,hy*.72,w,hy*.28+4);
     c.fillStyle=look.grass[0];c.fillRect(0,hy,w,h-hy);
     const step=.8,END=46;
     for(let i=Math.floor(END/step);i>=-4;i--){
       const d0=i*step,d1=d0+step,a=at(1,d0),b=at(1,d1),odd=i&1;
       if(odd){c.fillStyle=look.grass[1];c.fillRect(0,b.y,w,a.y-b.y+1)}
       const a2=at(1.1,d0).x,b2=at(1.1,d1).x;
       c.fillStyle=look.curb[odd];c.beginPath();c.moveTo(w-a2,a.y+1);c.lineTo(a2,a.y+1);c.lineTo(b2,b.y);c.lineTo(w-b2,b.y);c.fill();
       c.fillStyle=look.road[(i>>1)&1];c.beginPath();c.moveTo(w-a.x,a.y+2);c.lineTo(a.x,a.y+2);c.lineTo(b.x,b.y);c.lineTo(w-b.x,b.y);c.fill();
       if(d0<11)for(let k=0;k<4;k++){const x0=-1+k*.5+.03,x1=x0+.44,p=at(x0,d0+.05),q=at(x1,d0+.05),r=at(x0,d1-.05),e=at(x1,d1-.05),n=((i*7+k*5)%9+9)%9;c.globalAlpha=(n===2?.6:n<5?.3:.14)*Math.min(1,(11-d0)/4);c.fillStyle='#fff';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.lineTo(e.x,e.y);c.lineTo(r.x,r.y);c.fill();
         if(n===2){const m=at((x0+x1)/2,(d0+d1)/2);c.globalAlpha*=.9;c.save();c.translate(m.x,m.y);c.scale(1,.5);if(i%2)star(c,0,0,m.u*.085,look.curb[0],null,0);else heart(c,0,0,m.u*.085,look.curb[0]);c.restore()}}
       c.globalAlpha=1;
       if(odd){const u=a.u*.018,v=b.u*.018;c.fillStyle='#ffffffd8';c.beginPath();c.moveTo(w/2-u,a.y);c.lineTo(w/2+u,a.y);c.lineTo(w/2+v,b.y);c.lineTo(w/2-v,b.y);c.fill()}
       for(const s of[-1,1]){const f=at(s*(1.3+((i*7+s*3)%5+5)%5*.13),d0+.3);c.fillStyle=['#fff','#ff9cc0','#ffe06a','#d5b0ff'][((i%4)+4)%4];const r=f.u*.028;if(r>.8)for(let e=0;e<5;e++){c.beginPath();c.arc(f.x+Math.cos(e*1.257)*r,f.y+Math.sin(e*1.257)*r,r*.72,0,TAU);c.fill()}}
     }
     g=c.createLinearGradient(0,hy,0,hy+(h-hy)*.17);g.addColorStop(0,look.sky[2]);g.addColorStop(.3,look.sky[2]);g.addColorStop(1,look.sky[2]+'00');c.fillStyle=g;c.fillRect(0,hy-1,w,(h-hy)*.17+1);
     let ready=true;const gap=2.1;
     for(let i=Math.floor(27/gap);i>=-1;i--)for(const s of[-1,1]){
       const d=i*gap+(s>0?1:0);if(d<-1.3)continue;const n=TREES[((i*3+(s>0?5:0)+level)%TREES.length+TREES.length)%TREES.length],shop=/shop|fest/.test(n),p=at(s*(shop?2.02:1.68),d),k=(shop?1.5:1.25)*p.u;
       if(!pen.picture('art/'+n+'.webp'))ready=false;shade(c,p.x,p.y,k*.36,k*.09,.16);pic(c,n,p.x,p.y-k*.44,k,Math.min(1,(27-d)/9))
     }
     land.ready=ready
   }
   const TREES=['grove1','shop0','grove2','deco11','shop2','grove3','shop4','grove0','shop1','festival1','shop3'];
   // The village wall, seen from inside, with the strength of the gate on it.
   function wall(c){
     const {w,h}=L,hot=breach>0?Math.sin(t*70)*breach*7:0,y=L.wall+(L.flat?4:10),u=at(0,BACK).u,k=m.gate/GATE,mw=Math.max(20,u*.2);
     c.save();c.translate(hot,0);
     let g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,'#f7d9a8');g.addColorStop(.3,'#e8be86');g.addColorStop(1,'#b98052');
     c.fillStyle='#00000022';c.fillRect(-20,y-6,w+40,8);c.fillStyle=g;
     c.strokeStyle='#a8764a';c.lineWidth=3;for(let x=-mw*.4;x<w+mw;x+=mw*1.55){round(c,x,y-mw*.52,mw,mw*.9,mw*.18);c.stroke();c.fill()}c.fillStyle='#a8764a';c.fillRect(-20,y-1.5,w+40,3);c.fillStyle=g;
     c.fillRect(-20,y,w+40,h-y);c.fillStyle='#ffffff9c';c.fillRect(-20,y,w+40,3);
     c.strokeStyle='#b97f4c66';c.lineWidth=2;const bh=Math.max(15,mw*.62);c.beginPath();for(let r=0,yy=y+4;yy<h+bh;r++,yy+=bh){c.moveTo(-20,yy+bh);c.lineTo(w+20,yy+bh);for(let x=(r%2?mw*.65:0)-mw;x<w+mw;x+=mw*1.3){c.moveTo(x,yy);c.lineTo(x,yy+bh)}}c.stroke();
     if(k<1){c.strokeStyle='#7c4a2caa';c.lineWidth=2.5;c.beginPath();for(let i=0;i<Math.ceil((1-k)*10);i++){let x=w*((i*.381+.13)%1),yy=y+4;c.moveTo(x,yy);for(let j=0;j<3;j++){x+=(j%2?-1:1)*mw*.2;yy+=bh*.5;c.lineTo(x,yy)}}c.stroke()}
     for(const s of[0,1]){const x=s?w-mw*.7:mw*.7,f=Math.sin(t*4+s)*mw*.08;c.strokeStyle='#8a5a34';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x,y-mw*1.7);c.stroke();c.fillStyle='#ff7d9c';c.beginPath();c.moveTo(x,y-mw*1.7);const e=s?-1:1;c.quadraticCurveTo(x+e*mw*.5,y-mw*1.75+f,x+e*mw*1.05,y-mw*1.4+f);c.quadraticCurveTo(x+e*mw*.5,y-mw*1.2+f,x,y-mw*1.05);c.fill()}
     const bw=Math.min(w*.66,330),bh2=Math.min(30,(h-y)*.42),by=y+(h-y)*.5-bh2/2,bx=w/2-bw/2;round(c,bx-3,by-3,bw+6,bh2+6,bh2);c.fillStyle='#fffaf0';c.fill();round(c,bx,by,bw,bh2,bh2/2);c.fillStyle='#6b4630';c.fill();
     g=c.createLinearGradient(0,by,0,by+bh2);const low=k<.35;g.addColorStop(0,low?'#ffb09a':'#ff9fc0');g.addColorStop(1,low?'#e0402e':'#ee4d80');if(k>0){round(c,bx+2,by+2,Math.max(bh2-4,(bw-4)*k),bh2-4,bh2/2);c.fillStyle=g;c.fill()}
     heart(c,bx+bh2*.2,by+bh2*.46,bh2*.62*(1+(low?.12*Math.sin(t*10):0)),'#ff5f86');text(c,'성문 '+m.gate,w/2,by+bh2*.54,bh2*.62,'#fff','#8a2648',.2);c.restore()
   }
   // Flames on Dream's head, wings and a warm light as the fire grows.
   function captain(c){
     const p=at(m.x,.02),tier=m.arms,u=p.u*(L.flat?.72:1),H=u*(.62+tier*.04)*(1+flare*.25),hop=joy?Math.abs(Math.sin(t*8))*u*.2:Math.abs(Math.sin(t*7))*u*.025,y=p.y-hop,kick=Math.max(0,1-(t-hitT)*6)*u*.03;
     shade(c,p.x,p.y,u*.17,u*.05,.22);if(tier||flare)glow(c,p.x,y-u*.3,u*(.36+tier*.08+flare*.4),'rgba(255,170,60,.75)',Math.min(1,.45+tier*.13+flare));
     if(tier>2&&!sad)for(const s of[-1,1]){c.save();c.translate(p.x,y-H*.42);c.scale(s,1);c.rotate(-.12+Math.sin(t*9)*.16);const q=FLAME[tier],W=u*(.34+.1*(tier-3));for(const [col,k] of[[q[2],1],[q[1],.78],[q[0],.52]]){c.fillStyle=col;c.beginPath();c.moveTo(0,W*.12*k);c.bezierCurveTo(W*.4*k,0,W*.6*k,-W*.6*k,W*1.15*k,-W*.72*k);c.bezierCurveTo(W*1.08*k,-W*.35*k,W*1.0*k,-W*.15*k,W*.72*k,-W*.02*k);c.bezierCurveTo(W*.74*k,W*.16*k,W*.5*k,W*.26*k,0,W*.4*k);c.fill()}c.restore()}
     if(sad)dream(c,p.x,p.y,H,{pose:'rest',step:t*4});else if(joy>.5)dream(c,p.x,y,H,{pose:'hello',step:t*8});else dream(c,p.x,y+kick,H,{dx:(lean<-.03?-1:1)*.62,dy:-1,step:Math.abs(lean)>.02?t*16:t*7});
     if(!sad){const k=u*(.1+tier*.024)*(1+flare),q=FLAME[tier],top=y-H*(joy>.5?.8:.79);for(const [dx,s,a] of[[-.55,.72,-.3],[.55,.72,.3],[0,1.1,0]]){c.save();c.translate(p.x+dx*k,top);c.rotate(a+Math.sin(t*13+dx*4)*.1);const z=k*s*(1+.1*Math.sin(t*17+dx*9));tongue(c,z*.6,z*1.35,q[2]);tongue(c,z*.44,z,q[1]);tongue(c,z*.25,z*.6,q[0]);c.restore()}}
   }

   const spot=(q,up=0)=>{const x=q.t==='gate'?(q.x0+q.x1)/2:q.x||0,p=at(x,Math.max(-.2,q.z));return[p.x,p.y-p.u*up,p.u]};
   const paper=(x,y,u,n)=>{for(let i=0;i<n;i++)fx.add({kind:'paper',x:x+(Math.random()-.5)*u,y:y+(Math.random()-.5)*u*1.2,vx:(Math.random()-.5)*u*5,vy:-u*(1+Math.random()*3),g:u*4,life:1.2+Math.random()*.8,spin:(Math.random()-.5)*12,r:u*.06,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})};
   const ON={
     one({o:q}){chain=chainT>0?chain+1:1;chainT=.7;sound('pop',Math.min(8,chain));const [x,y,u]=spot(q,.3);fx.burst(x,y,4,{kind:'star',color:'#d9ff9a',r:u*.05,speed:u*.9});big=Math.max(big,.35)},
     gate({o:q,from,v,good}){
       ghosts.push({q,t0:t});const [x,y,u]=spot(q,.45);
       if(q.op==='×'&&q.v>=10){boom=1;o.hold(.3);o.flash(.42);o.shake(18);sound('power');sound('cheer',5);sound('curtain');shout('×'+q.v+'!!','#ffe14a',1.9);big=1.6;for(let i=0;i<2;i++)fx.add({x,y,kind:'ring',color:['rgba(255,255,255,.7)','rgba(255,225,74,.6)'][i],r:u*(.8+i*.6),life:.45+i*.15});paper(x,y,u,60)}
       else if(good){sound('bonus');o.flash(.16);big=Math.max(big,q.op==='×'?1:.7);fx.add({x,y,kind:'ring',color:'rgba(255,255,255,.8)',r:u*.55,life:.35});fx.burst(x,y,q.op==='×'?18:10,{kind:'star',color:['#fff6b0','#9fe4ff','#ffc0dc'],r:u*.06,speed:u*1.8,up:u*.5})}
       else{sound('invalid');o.shake(9);fx.burst(x,y,9,{color:'#ff8fa6',r:u*.05,speed:u});fx.say(x,y,'−'+count(from-m.n),u*.24,'#ffd9df','#b01d45')}
     },
     turn({o:q}){const [x,y,u]=spot(q,.36);sound('star');fx.add({x,y,kind:'ring',color:'#b9ffb0',r:u*.6,life:.35});fx.burst(x,y,8,{kind:'star',color:'#eaffb0',r:u*.05,speed:u*1.2})},
     hoop({o:q,from,v,good}){const [x,y,u]=spot(q,.36);if(good){sound('bonus');big=Math.max(big,.6);fx.add({x,y,kind:'ring',color:'#d9ffb0',r:u*.7,life:.4});fx.burst(x,y,9,{kind:'star',color:'#eaffb0',r:u*.05,speed:u*1.4})}else{sound('invalid');o.shake(9)}fx.say(x,y-u*.2,(good?'+':'−')+count(Math.abs(good?v:from-m.n)),u*.24,'#fff',good?'#1b7a36':'#b01d45')},
     arch({o:q}){sound('star');const p=at(q.x,q.z);fx.burst(p.x,p.y-p.u*.35,12,{kind:'star',color:['#ff9cc0','#fff07a','#8fe88a','#7ccbff'],r:p.u*.06,speed:p.u*1.5,up:p.u*.4});if(!arched){arched=1;shout('무지개 문으로 쏴요!','#c9f3ff',1.7)}},
     pass({o:q}){q.passT=t},
     miss({o:q}){const [x,y,u]=spot(q,.2);fx.burst(x,y,6,{kind:'dot',color:'#fff',r:u*.08,speed:u*.9,life:.4})},
     hit({o:q,x}){q.shakeT=q.hot=t;if(puffs<14&&Math.random()<.45){puffs++;const p=at(x,Math.max(0,q.z));fx.burst(p.x,p.y-p.u*.4,1,{kind:'dot',color:q.t==='ice'?'#e8fbff':'#ffd9a0',r:p.u*.05,speed:p.u*.8,life:.35})}},
     burst({x,z,r}){if(puffs>18)return;puffs+=2;const p=at(x,z);fx.add({x:p.x,y:p.y-p.u*.14,kind:'ring',color:'#ffb45a',r:p.u*r*1.3,life:.28});fx.burst(p.x,p.y-p.u*.14,3,{kind:'dot',color:['#ffe27a','#ff8a2a','#ff5a3a'],r:p.u*.075,speed:p.u*1.2,up:p.u*.3,life:.4})},
     blaze(){hitT=t},
     ice({o:q}){const [x,y,u]=spot(q,.35);sound('bolt');sound('snip');o.shake(14);fx.burst(x,y,34,{kind:'dot',color:['#fff','#bdeeff','#7fcaf5'],r:u*.075,speed:u*2.6,up:u*.8,g:u*5});shout('열렸다!','#dff6ff',1)},
     crate({o:q,from}){
       const [x,y,u]=spot(q,.3),W=WRAP[q.fire?2:q.op==='×'?0:1];sound('gift');sound('bonus');o.shake(8);fx.burst(x,y,14,{kind:'dot',color:[W[0],W[1],W[2]],r:u*.075,speed:u*2.4,up:u*.8,g:u*5});paper(x,y,u*.7,14);
       if(q.op){big=Math.max(big,q.op==='×'?1.1:.7);fx.say(x,y-u*.4,q.op+count(q.v),u*.34,'#fff',q.op==='×'?'#c2501a':'#1f6a20')}
     },
     evolve({tier}){flare=1;o.hold(.16);o.flash(.3);o.shake(10);sound('ignite');sound('star');if(tier>2)sound('power');shout(FIRE[tier]+'!',['','#ffd98a','#ffc06a','#ffb04a','#ffe14a'][tier],1.5);const p=at(m.x,.02);fx.add({x:p.x,y:p.y-p.u*.4,kind:'ring',color:'rgba(255,190,100,.55)',r:p.u*.5,life:.4});fx.burst(p.x,p.y-p.u*.5,22,{kind:'star',color:['#ffe27a','#ff8a2a','#ff5a3a'],r:p.u*.06,speed:p.u*2.2,up:p.u*.8})},
     fell({o:q}){
       const p=at(q.king?0:q.x,Math.max(-1.2,q.z)),u=p.u;
       if(q.king){joy=.001;king=q;o.hold(.4);o.flash(.6);o.shake(22);sound('power');sound('cheer',6);sound('curtain');shout('지켜냈다!','#ffe14a',2.4);for(let i=0;i<90;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*L.h*.3,vy:150+Math.random()*170,vx:(Math.random()-.5)*50,life:2.6+Math.random(),spin:(Math.random()-.5)*8,r:7,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]});return}
       if(q.big){sound('make');o.shake(9);fx.burst(p.x,p.y-u*.4,16,{kind:'star',color:['#fff','#ffe58a','#cbb6f5'],r:u*.08,speed:u*1.7,up:u*.4});return}
       if(t-popT>.085){popT=t;sound('pop',1+Math.floor(Math.random()*3))}
       if(puffs<16){puffs++;fx.burst(p.x,p.y-u*.16,2,{kind:'dot',color:['#fff','#e6dcff'],r:u*.075,speed:u*.6,up:u*.3,g:-u*.3,life:.42});if(Math.random()<.3)fx.add({kind:'heart',x:p.x,y:p.y-u*.25,vy:-u*.7,life:.6,r:u*.06,color:'#ff8fb0'})}
     },
     lose({o:q,d}){if(t-hurtT<.09)return;hurtT=t;const p=at(Math.max(-1,Math.min(1,q.x||m.x)),.1);fx.burst(p.x,p.y-p.u*.2,3,{kind:Math.random()<.5?'star':'dot',color:['#fff','#ffd0e0','#cbb6f5'],r:p.u*.07,speed:p.u*1.5,up:p.u*.4,life:.45});if(q.big)o.shake(5);sound('swap')},
     breach({o:q}){breach=1;sound('mallet');o.shake(q.big?18:8);const p=at(q.x||0,BACK);fx.burst(p.x,L.wall,8,{kind:'dot',color:['#fff4dc','#e8c391','#c99464'],r:p.u*.05,speed:p.u*.9,up:p.u*.6,g:p.u*3});fx.say(p.x,L.wall-12,'−'+(q.king?GATE:q.big?5:1),p.u*.17,'#ffd9df','#b01d45')},
     wave({n}){if(n>1)sound('step',2)},
     sign({m:v}){shout('×'+v+' 문이다!','#ffe14a',1.6);sound('title')},
     flood(){shout('우르르 몰려온다!','#ffd0dc',2);sound('roll');o.shake(12)},
     king(){sound('roll');o.shake(14)},
     lost(){sad=.001;o.shake(24);o.flash(.3);sound('mallet');for(let i=0;i<30;i++)fx.add({kind:'dot',x:Math.random()*L.w,y:L.wall,vx:(Math.random()-.5)*200,vy:-120-Math.random()*240,g:620,life:1,r:5+Math.random()*7,color:['#fff4dc','#e8c391','#c99464'][i%3]})}
   };

   // The army itself: everyone keeps their own place around the middle.
   function crowd(dt){
     const want=Math.min(CROWD,m.n-1),w=m.wide();
     while(pals.length<want){const i=pals.length,a=Math.random()*TAU;pals.push({k:(i*5+level)%8,x:m.x+Math.cos(a)*w*.3,z:-.35+Math.sin(a)*w*.3,a:Math.random()*9,q:9+Math.random()*7,s:0,wait:boom?i*.005:0})}
     while(pals.length>want){const p=pals.pop(),b=at(p.x,p.z);if(pals.length%3===0&&puffs<16){puffs++;fx.burst(b.x,b.y-b.u*.15,2,{color:'#fff',r:b.u*.07,speed:b.u*.8,life:.35})}}
     const n=pals.length;
     pals.forEach((p,i)=>{
       const a=i*2.39996,r=w*Math.sqrt((i+.8)/Math.max(6,n));p.wait-=dt;
       const tx=m.x+Math.cos(a)*r,tz=-.14-w*.9+Math.sin(a)*r*.86,f=Math.min(1,dt*p.q);p.x+=(tx-p.x)*f;p.z+=(tz-p.z)*f;if(p.wait<=0)p.s+=(1-p.s)*Math.min(1,dt*11)
     })
   }
   function tick(dt,stick,w,h){
     layout(w,h);t+=dt;puffs=Math.max(0,puffs-dt*60);
     if(stick?.x)m.to+=stick.x*2.6*dt;
     m.step(dt);for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     if(joy)joy+=dt;if(sad)sad+=dt;chainT-=dt;boom=Math.max(0,boom-dt);flare=Math.max(0,flare-dt*1.6);breach=Math.max(0,breach-dt*3);
     while(ghosts.length&&t-ghosts[0].t0>.35)ghosts.shift();
     crowd(dt);fx.tick(dt);
     const gap=m.n-shown;shown=Math.abs(gap)<1?m.n:shown+gap*Math.min(1,dt*(gap>0?7:14));
     big=Math.max(0,big-dt*2.2);lean+=((m.to-m.x)-lean)*Math.min(1,dt*9);tipT=Math.max(0,tipT-dt);if(banner&&(banner.t+=dt)>banner.sec)banner=null
   }
   function draw(c,w,h){
     layout(w,h);if(!land||!land.ready)scene();c.drawImage(sky,0,0,w,h);
     c.save();c.translate(w/2,L.hy);c.rotate(t*.05);c.fillStyle=joy?'#fff6b055':'#ffffff26';for(let i=0;i<14;i++){c.rotate(TAU/14);c.beginPath();c.moveTo(0,0);c.lineTo(h,-h*.1);c.lineTo(h,h*.1);c.fill()}c.restore();
     c.fillStyle=look.night?'#ffffff4a':'#ffffffd8';for(let i=0;i<5;i++){const x=((i*.27+t*.006*(1+i%3))%1.3-.15)*w,y=L.hy*(.34+(i*.37%1)*.4),s=Math.min(30,L.hy*.12)*(.7+(i%3)*.3);c.beginPath();c.arc(x,y,s,0,TAU);c.arc(x+s*1.1,y+s*.2,s*.75,0,TAU);c.arc(x-s*1.1,y+s*.25,s*.65,0,TAU);c.fill()}
     if(joy){const k=Math.min(1,joy/1.1);c.save();c.globalAlpha=.75;c.lineWidth=Math.max(5,h*.013);['#ff7f8f','#ffb45a','#ffe66a','#8fe88a','#7ccbff','#c79bff'].forEach((q,i)=>{c.strokeStyle=q;c.beginPath();c.arc(w/2,L.hy+8,Math.min(w*.46,L.hy*.86)-i*c.lineWidth,Math.PI,Math.PI+Math.PI*k);c.stroke()});c.restore()}
     c.drawImage(land,0,0,w,h);
     const items=[];
     for(const q of m.items){
       const d=q.z;if(d<-1.3)continue;
       if(q.t==='gate')items.push({d,f:()=>gate(c,q,d)});
       else if(q.t==='one')items.push({d,f(){const p=at(q.x,d),b=Math.sin(t*5+q.id)*p.u*.03;c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1.3+d));shade(c,p.x,p.y,p.u*.13,p.u*.04,.18);put(c,one(q.v),p.x,p.y-p.u*.1+b,p.u*.3);c.globalAlpha=1}});
       else items.push({d:d+.01,f:()=>({ice,crate:gift,arch,hoop})[q.t](c,q,d)})
     }
     for(const g of ghosts)items.push({d:0,f:()=>gate(c,g.q,0,(t-g.t0)/.35)});
     for(const q of m.foes)items.push({d:q.z,f:()=>q.king?boss(c,q,q.z):grunt(c,q,q.z)});
     if(joy&&king)items.push({d:king.z,f:()=>boss(c,king,king.z)});
     for(const s of m.shots)items.push({d:s.z,f(){
       const p=at(s.x,s.z),u=p.u;
       if(s.fire){const T=s.fire-1,k=u*[.34,.34,.62,.46,1][T]*(s.hot?1.22:1);c.globalAlpha=.4;put(c,flame(T,0),p.x,p.y+k*.12,k*.8);c.globalAlpha=1;put(c,flame(T,Math.sin(t*24+s.x*9)>0?1:0),p.x,p.y-u*.06,k)}
       else{const y=p.y-u*.2,l=u*(s.hot?.2:.13);c.strokeStyle=s.hot?'#8ff0ff':'#fff6c4';c.lineWidth=Math.max(1.4,u*(s.hot?.036:.022));c.lineCap='round';c.beginPath();c.moveTo(p.x,y+l);c.lineTo(p.x,y);c.stroke();star(c,p.x,y,Math.max(2,u*(s.hot?.05:.042)),s.hot?'#f4ffff':'#ffd84a',null,t*8)}
     }});
     const small=pals.length>40?.33:.38,rank=m.arms;
     pals.forEach((p,i)=>items.push({d:p.z,f(){
       const b=at(p.x,p.z),k=p.s<.02?0:p.s*(1+.35*Math.sin(Math.min(1,p.s)*Math.PI)),hop=Math.abs(Math.sin(t*8+p.a))*b.u*(joy?.16:.03);
       if(!k)return;if(i<46)shade(c,b.x,b.y,b.u*.09*k,b.u*.03*k,.16);
       if(joy>.5)friend(c,p.k,b.x,b.y-hop,b.u*small*1.4,{step:t*8+p.a,flip:i%2});else put(c,pal(p.k,Math.sin(t*8+p.a)>0?1:0,rank),b.x,b.y-hop,b.u*small*k)
     }}));
     items.push({d:-.02,f:()=>captain(c)});
     items.sort((a,b)=>b.d-a.d);for(const q of items)q.f();c.globalAlpha=1;
     const p=at(m.x,.02);tag(c,Math.max(p.u*.4,Math.min(w-p.u*.4,p.x)),p.y-p.u*.1,count(Math.round(shown)),'me',p.u*(.18+.1*Math.min(1.4,big)));
     wall(c);fx.draw(c);
     if(breach>0){const g=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,h*.75);g.addColorStop(0,'#ff305000');g.addColorStop(1,'rgba(255,48,80,'+breach*.4+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     if(first&&m.t<5&&!drag?.moved){const k=Math.sin(t*2.6),x=w/2+k*L.R*.5,y=L.wall-20;c.save();c.globalAlpha=Math.min(1,5-m.t);c.strokeStyle='#ffffffb0';c.lineWidth=7;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(w/2-L.R*.5,y);c.lineTo(w/2+L.R*.5,y);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.strokeStyle='#5b2c0c';c.lineWidth=3;c.beginPath();c.arc(x,y,15,0,TAU);c.fill();c.stroke();c.restore()}
     if(banner){const k=Math.min(1,banner.t*5),q=banner.t>banner.sec-.3?(banner.sec-banner.t)/.3:1,n=banner.s.length;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,Math.max(L.hy*.8,h*.2),Math.min(n<6?76:50,w*(n<6?.18:.1),h*(L.flat?.1:.16))*(k<1?.4+k*.8:1.2-Math.min(.2,(banner.t-.2)*1.4)+.03*Math.sin(t*9)),banner.color,'#a8385a',.2);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=L.wall-s*3.4;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   const down=x=>{drag={x0:x,from:m.to,moved:false}};
   function move(x){
     if(!drag||!L)return;const lim=1-m.wide()*.55;let to=drag.from+(x-drag.x0)/(L.R*.8);
     if(Math.abs(x-drag.x0)>7)drag.moved=true;if(!drag.moved)return;
     // Past the edge, turning back answers at once.
     if(Math.abs(to)>lim){to=Math.sign(to)*lim;drag.from=to;drag.x0=x}m.to=to
   }
   // A tap without a slide walks to that spot.
   const up=x=>{if(drag&&!drag.moved&&L)m.to=(x-L.w/2)/L.R;drag=null};
   const HINT=['얼음을 깨고 큰 문으로!','숫자를 먹어 군사를 키워요','무지개 문으로 쏘면 불이 늘어요','선물 상자를 쏴서 열어요'];
   return {model:m,tick,draw,down,move,up,cancel(){drag=null},
     get over(){return m.done&&{...m.done,wait:m.done.won?2500:1100,title:m.done.won?'군사 '+count(m.n)+'명!':'성문이 뚫렸어요',line:m.done.won?'성문 '+m.gate+' / '+GATE:HINT[level%4],pic:'worried'}},
     hud(){
       const k=m.arms,part=k>=GROW.length?1:(m.ember-(GROW[k-1]||0))/(GROW[k]-(GROW[k-1]||0));
       return '<span class="plFire"><i style="width:'+Math.round(100*Math.min(1,part))+'%"></i><b>'+FIRE[k]+'</b></span><span class="plSave">×'+m.top+'</span><span class="plNeed">'+Array.from({length:m.waves+1},(_,i)=>'<i class="'+(i<m.wave||m.flood?'on':'')+'"></i>').join('')+'</span>'
     }}
 }
 return Object.freeze({FAR,GATE,GROW,FIRES,nice,after,power,top,pilot,plan,count,model,create})
})();
