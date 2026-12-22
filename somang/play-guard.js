// 성문을 지켜라: Dream and a little army hold the bridge in front of the
// village gate. Grumps come down the bridge, soldiers shoot by themselves, and
// the player only slides left and right: a packed side here, a gift box there.
// It is a game of luck. No two battles are alike: a battle is dealt while it is
// being played, wave by wave, from a shuffled deck. Doors may be hidden ("?")
// or spin like a wheel until the last moment, a golden grump runs off with a
// treasure, and once in a while there stands a great ×99 door in the ice.
// Shooting a gift box open often hands Dream another way to attack (ARMS).
// Chasing grumps off makes whatever Dream holds grow, five steps in all.
// Lengths are in road half-widths: x runs from -1 to 1, z is the way up the
// bridge with the army at 0 and the gate just behind it.
// The record is kept under the key "road" (the first name of this game).
globalThis.PlayGuard=(()=>{
 'use strict';
 const FAR=12.4,SEE=8.4,FLY=11.5,BEAT=.16,FULL=9999999,WALK=3.8,GATE=20,BACK=-.95;
 // Grumps chased off before the attack grows a step.
 const GROW=[26,95,200,340],TOP=GROW.length;
 const PACE={one:2.2,gate:1.9,ice:1.4,foe:1.3,run:2.5,giant:.95,king:.82};
 // One grump point costs the army this much of a soldier.
 const TRADE=.45;
 // Dream's attacks: seconds between two of them and how strong a whole second
 // of it is. `luck` is how often a gift box holds it.
 const ARMS={
   fire:{name:'꼬마 불꽃',beat:.32,k:1.35,luck:0},
   fan:{name:'부채 불꽃',beat:.46,k:1.75,luck:10},
   ball:{name:'큰 불덩이',beat:.8,k:1.55,luck:10},
   bolt:{name:'번개',beat:.44,k:.95,luck:10},
   beam:{name:'무지개 빛',beat:.1,k:.95,luck:8},
   snow:{name:'눈보라',beat:.22,k:.95,luck:9},
   drum:{name:'둥둥 북소리',beat:1.1,k:.42,luck:9},
   star:{name:'별 부메랑',beat:.9,k:.85,luck:10},
   love:{name:'쫓아가는 하트',beat:.6,k:1.5,luck:9},
   wind:{name:'회오리',beat:1.5,k:1.3,luck:8},
   bird:{name:'불새',beat:1.05,k:1.25,luck:2}
 };
 const KINDS=Object.keys(ARMS);
 const nice=n=>{n=Math.max(1,Math.round(n));return n<20?n:n<100?Math.round(n/5)*5:n<1000?Math.round(n/10)*10:Math.round(n/100)*100};
 const after=(n,op,v)=>Math.max(1,Math.min(FULL,Math.round(op==='×'?n*v:op==='÷'?n/v:n+v)));
 // What the army shoots down each second; Dream's own attack is about as much.
 const power=(n,lv=0)=>(5+n*1.3)*1.2**lv;
 const lane=s=>s<0?{x0:-1,x1:0}:{x0:0,x1:1};
 // A wheel door turns fast far away and slower and slower as it comes near.
 const face=o=>o.list[((Math.floor(o.ph+.5*Math.max(0,o.z)**1.6)%o.list.length)+o.list.length)%o.list.length];
 // What hides behind a "?": [how likely, what].
 const HIDE=[[28,'×',2],[14,'×',3],[6,'×',5],[3,'×',10],[1.2,'×',99],[18,'+',.6],[16,'÷',2],[8,'+',-.25],[5.8,'+',0]];
 const TREAT=[[26,'arm'],[22,'×',2],[14,'×',3],[6,'×',5],[2.5,'×',10],[1,'×',99],[13,'+',.7],[5,'bird'],[10.5,'none']];
 const GOLD=[[30,'×',3],[26,'×',5],[14,'×',10],[4,'×',99],[26,'bird']];
 function draw(dice,list){let r=dice()*list.reduce((a,q)=>a+q[0],0);for(const q of list)if((r-=q[0])<0)return q;return list[0]}

 // ---------------------------------------------------------------- the dealer
 // Every wave is measured by the army that stands there now, but only partly:
 // `par` follows it slowly, so a lucky door is felt for a while, and so is a
 // bad one.
 function dealer(m,level,dice){
   const hard=Math.min(1,(level-1)/34),f=2.3+hard*1.5,late=3.8+hard*2.5,waves=4+Math.min(4,Math.floor(level/6));
   const bag=['stream','doors','boxes','twin','hide',...(level>1?['arch','snake']:[]),...(level>2?['wheel','runners','three']:[]),...(level>3?['hoops','bombs','giant']:[]),...(level>4?['gold','heart']:[]),...(level>6?['squeeze','wall']:[])];
   let par=Math.log(m.n),wave=0,next=.3,deck=[],last='',phase='waves',dry=0,turn=dice()<.5?-1:1;
   const side=()=>turn=dice()<.72?-turn:turn;
   const add=(t,wait,o)=>{m.soon.push({t,at:m.t+wait,...o})};
   const ref=(k=.5)=>Math.exp(par+(Math.log(m.n)-par)*k),can=(sec,k)=>power(ref(k),m.lv)*sec;
   const plus=k=>Math.max(1,nice(ref(.7)*k));
   function pack(x0,x1,total,many,wait,long,o={}){
     many=Math.max(1,Math.min(many,Math.round(total)));const hp=Math.max(1,Math.round(total/many));
     for(let i=0;i<many;i++)add('foe',wait+long*(i+dice()*.8)/many,{x:x0+.13+(x1-x0-.26)*dice(),hp,k:dice.int(0,4),sp:PACE.foe*(.94+dice()*.12),...o})
   }
   const half=(s,...a)=>pack(...(s<0?[-1,0]:[0,1]),...a);
   // Shoulder to shoulder on one side of the bridge.
   function horde(s,total,rows,wait,wide=4){
     const hp=Math.max(.3,Math.round(total/rows/wide*100)/100);
     for(let r=0;r<rows;r++)for(let i=0;i<wide;i++)add('foe',wait+r*.21+dice()*.04,{x:(s<0?-1:0)+.12+.76*(i+(r&1?.5:0))/(wide-.5)+(dice()-.5)*.04,hp,k:dice.int(0,4),sp:PACE.foe})
   }
   // A picture walked down the bridge: rows of dots, the first row in front.
   function shape(rows,total,x,wait,gap=.17,row=.2){
     const n=rows.join('').replace(/[^o]/g,'').length,hp=Math.max(.5,Math.round(total/n*100)/100);
     rows.forEach((s,r)=>[...s].forEach((q,i)=>{if(q==='o')add('foe',wait+r*row,{x:Math.max(-.9,Math.min(.9,x+(i-(s.length-1)/2)*gap)),hp,k:r%5,sp:PACE.foe})}))
   }
   const arch=(s,v,wait,stay,z=3.2)=>add('arch',wait,{...lane(s),x:s*.5,v,stay,z});
   // Another attack than the one in hand, most of the time.
   function arm(){
     let r;do r=draw(dice,KINDS.map(k=>[ARMS[k].luck,k]))[1];while(r===m.arm&&dice()<.85||r===m.dealt);
     return m.dealt=r
   }
   const box=(x,sec,wait,o,w=.36)=>add('crate',wait,{x,x0:x-w,x1:x+w,hp:nice(can(sec)*(.8+hard*.35)),...o});
   const stream=(s,n,v,wait=0,gap=.36)=>{const b=dice()*6,k=.12+dice()*.14;for(let i=0;i<n;i++)add('one',wait+i*gap,{x:s*.5+Math.sin(i*.8+b)*k,v})};
   const each=()=>plus(.07);
   const good=()=>dice()<.6?{op:'+',v:plus(.35+dice()*.5)}:{op:'×',v:2},bad=()=>dice()<.5?{op:'÷',v:2}:{op:'+',v:-plus(.3)};
   const pair=(s,a,b,wait=0)=>{const pr=dice();add('gate',wait,{...lane(s),...a,pr});add('gate',wait,{...lane(-s),...b,pr})};
   const wheel=(o)=>({list:o?[...o.list.slice(2),...o.list.slice(0,2)]:dice.mix([{op:'×',v:2},{op:'÷',v:2},{op:'+',v:plus(.6)},{op:'×',v:dice()<.3?5:3},{op:'+',v:-plus(.25)}]),ph:o?o.ph+.45:dice()*5});
   // Two of them never show the same thing at the same time.
   const wheels=s=>{const w=wheel();pair(s,w,wheel(w))};
   // A box with another attack on the side where fewer grumps are.
   const gift=(s,wait=1)=>{if(dice()<.8)box(s*.5,.9,wait,{arm:arm()})};
   const kinds={
     stream(){const s=side();stream(s,8,each());half(-s,can(2.9)*f,22,.2,2.6);gift(s,2.9);return 5.4},
     doors(){
       const s=side(),r=dice(),a=good();
       if(r<.4)pair(s,{op:'×',v:2},{op:'+',v:plus(.5+dice()*.9)});else if(r<.68)pair(s,a,bad());
       else if(r<.82)pair(s,{op:'×',v:3},{op:'×',v:2});else if(level>4)pair(s,{op:'÷',v:2},{op:'+',v:-plus(.25)});else pair(s,a,bad());
       pack(-1,1,can(3.4)*f,34,1.1,2.6);gift(-s,3);return 6},
     boxes(){
       const s=side();horde(s,can(3.8)*f,9,.1);box(-s*.5,.85,0,{arm:arm()});
       box(-s*.5,1.1,1.7,dice()<.45?{luck:1}:dice()<.5?{op:'×',v:2}:{op:'+',v:plus(.6)});return 6.4},
     twin(){const s=side();box(-.5,1.3,0,{arm:arm()});box(.5,1.3,0,{arm:arm()});pack(-1,1,can(2.8)*f,26,1,3);if(dice()<.5)box(s*.5,1.2,2.4,{luck:1});return 6.2},
     hide(){const s=side();pair(s,{luck:1},dice()<.6?{op:'+',v:plus(.35)}:{luck:1});pack(-1,1,can(3)*f,30,1,2.8);gift(s,3);return 5.8},
     wheel(){if(dice()<.75)wheels(1);else pair(side(),wheel(),{luck:1});pack(-1,1,can(3)*f,30,1,2.8);gift(side(),3);return 6},
     three(){const l=dice.mix([{luck:1},{luck:1},{arm:arm()}]);[-.66,0,.66].forEach((x,i)=>box(x,1.15,0,l[i],.28));pack(-1,1,can(2.8)*f,28,1.2,3);return 6.2},
     arch(){const s=side(),v=dice()<.4?3:2;arch(s,v,(FAR-SEE)/PACE.foe-1,6);horde(s,can(3.2)*f*(1+(v-1)*.6),11,0);half(-s,can(.6)*f,6,1,3);gift(-s,.6);return 6.6},
     hoops(){const s=side(),a=Math.max(2,plus(.22));for(let i=0;i<3;i++)add('hoop',i*1.7,{x:(i%2?-s:s)*.5,x0:(i%2?-s:s)*.5-.3,x1:(i%2?-s:s)*.5+.3,v:-a,up:Math.max(1,ref()*.045),max:Math.max(3,Math.round(ref()*.36))});pack(-1,1,can(2)*f,24,1,4);return 6},
     runners(){const s=side();for(const q of[s,-s])half(q,can(1)*f,9,q===s?.2:1.5,1.1,{sp:PACE.run,k:1,run:1});stream(-s,4,each(),0,.4);gift(s,2.2);return 4.6},
     giant(){const s=side();add('foe',0,{x:s*.5,hp:nice(can(3.6)*f*1.25),k:2,sp:PACE.giant,big:1});stream(-s,7,each(),.5,.42);half(-s,can(1)*f,7,2.6,1.4);gift(-s,3.6);return 6.4},
     bombs(){const s=side();horde(s,can(4)*f,9,.1);for(const [x,w] of[[.3,.35],[.7,.95],[.4,1.6]])add('foe',w,{x:s*x,hp:Math.max(1,nice(can(.22))),k:0,bomb:1,sp:PACE.foe});half(-s,can(1)*f,8,.6,2.4);gift(-s,1.2);return 6},
     gold(){add('foe',.4,{x:0,hp:nice(can(1.5)),k:3,gold:1,sp:1.25});pack(-1,1,can(2.4)*f,22,.6,3.2);return 5.2},
     snake(){const n=26,b=dice()*6,hp=Math.max(1,Math.round(can(3.2)*f/n));for(let i=0;i<n;i++)add('foe',.2+i*.14,{x:Math.sin(i*.3+b)*.72,hp,k:i%5,sp:PACE.foe});gift(side(),2);return 5.6},
     heart(){shape(['...o...','..ooo..','.ooooo.','ooooooo','ooooooo','.oo.oo.'],can(3.2)*f,side()*.42,.2);gift(turn*-1,1);return 5},
     squeeze(){stream(0,7,each(),0,.4);pack(-1,-.5,can(1.6)*f,14,.3,2.6);pack(.5,1,can(1.6)*f,14,.3,2.6);return 5.4},
     wall(){for(let i=0;i<5;i++)add('foe',0,{x:-.8+i*.4,hp:nice(can(.62)*f),k:2,sp:PACE.giant,shield:1,big:.6});pack(-1,1,can(1.6)*f,18,.8,2);box(side()*.5,1,2.6,{arm:arm()});return 6}
   };
   // Something nobody planned, between two waves.
   function chance(){
     const r=dice();
     if(r<.5)add('meteor',.6,{n:4+dice.int(0,3)});
     else{const v=plus(.05);for(let i=0;i<9;i++)add('one',.2+(i%3)*.1+Math.floor(i/3)*.35,{x:-.6+(i%3)*.6,v});add('help',.1,{})}
   }
   return ()=>{
     if(m.t<next)return;
     par+=(Math.log(m.n)-par)*.4;par=Math.max(par,Math.log(4)+wave*.34);
     if(phase==='waves'){
       if(wave<waves){
         if(!deck.length)deck=dice.mix(bag);
         let k=deck.pop();if(k===last&&deck.length){deck.unshift(k);k=deck.pop()}
         if(!wave&&level<3)k=level<2?'stream':'boxes';
         m.wave=++wave;const long=kinds[k]();next=m.t+long*(1-hard*.12);last=k;m.events.push({k:'wave',n:wave,kind:k});
         if(wave>1&&dice()<.16)chance();return
       }
       // The last breath before the storm: once in a while the great door.
       m.wave=waves+1;const s=side(),rare=dice()<(m.n<Math.exp(par)*.8?.3:.2);
       if(rare){
         const v=draw(dice,[[45,99],[30,50],[25,30]])[1];m.great=v;add('sign',.1,{m:v});
         add('ice',.4,{...lane(s),x:s*.5,hp:nice(can(3.3)*(.62+hard*.3))});add('gate',1.15,{...lane(s),op:'×',v,big:1,pr:2,sp:PACE.ice});
         stream(-s,12,each(),.2,.36);half(-s,can(1.4)*f,8,2.2,3);next=m.t+FAR/PACE.ice+1
       }else{
         add('eve',.1,{});const r=dice();
         if(r<.4){pair(s,{luck:1},{luck:1},.3);box(-.5,.9,2.4,{arm:arm()});box(.5,.9,2.4,{arm:arm()})}
         else if(r<.75){wheels(s);box(s*.5,.9,2.4,{luck:1});box(-s*.5,.9,2.4,{arm:arm()})}
         else{const l=dice.mix([{luck:1},{luck:1},{luck:1}]);[-.66,0,.66].forEach((x,i)=>box(x,1,.3,l[i],.28));pair(s,{op:'×',v:2},{luck:1},2.6)}
         pack(-1,1,can(1.6)*f,12,1.4,2.4);next=m.t+FAR/PACE.gate+1.4
       }
       phase='flood';return
     }
     if(phase==='flood'){
       // Everything they have, one side after the other, and whoever leads them.
       add('flood',0,{});const s=side(),turnT=4.4+hard*1.1,come=(FAR-SEE)/PACE.foe,big=(sec)=>can(sec,.72)*late,style=dice();
       for(const [q,w] of[[s,0],[-s,turnT]]){
         if(style<.6)horde(q,big(6.4),level<4?13:17,w,6);
         else if(style<.8){for(let i=0;i<3;i++)shape(['..oo..','.oooo.','oooooo','oooooo'],big(1.9),q*.5,w+i*1.15,.15,.2)}
         else{const hp=Math.max(1,big(6)/60);for(let i=0;i<60;i++)add('foe',w+i*.062,{x:q*(.5+.36*Math.sin(i*.42)),hp:Math.round(hp*100)/100,k:i%5,sp:PACE.foe})}
         if(level>3)for(const y of[1.2,2.4])add('foe',w+y,{x:q*(.3+dice()*.4),hp:Math.max(1,nice(can(.2))),k:0,bomb:1,sp:PACE.foe});
         arch(q,level>2&&dice()<.5?3:2,w+come-.9,turnT+1.6,3);if(dice()<.6)arch(q,2,w+come-.6,turnT+1.2,4.3);
         box(-q*.5,.8,w+.6,dice()<.7?{arm:arm()}:{luck:1})
       }
       // Who leads them, and what is special about it.
       const lead=turnT*.75;
       if(level>5&&dice()<.35)for(const q of[-1,1])add('foe',lead+(q>0?1.2:0),{x:q*.5,hp:Math.max(8,nice(big(4.6))),k:5,sp:PACE.king*1.06,king:1,big:1,twin:1,way:'hop'});
       else add('foe',lead,{x:0,hp:Math.max(10,nice(big(8.4))),k:5,sp:PACE.king,king:1,big:1,way:level<3?'':dice.pick(['','hop','call','dash'])});
       arch(s,level<3?3:dice()<.3?5:3,lead+(FAR-SEE)/PACE.king+.4,99,3);next=1e9;phase='end'
     }
   }
 }

 // A sensible captain: weighs what can be caught against who gets through.
 function pilot(m){
   const w=m.wide(),might=power(m.n,m.lv)*1.7,log=(op,v)=>Math.log(after(m.n,op,v)/m.n),gain=o=>o.luck?.42:o.list?(q=>log(q.op,q.v))(face(o)):log(o.op||'+',o.v);let best=null;
   for(const x of [m.to,-.75,-.5,-.25,0,.25,.5,.75]){
     let s=-Math.abs(x-m.x)*.06,many=1,from=9;for(const o of m.items)if(o.t==='arch'&&x>=o.x0&&x<o.x1){many*=o.v;from=Math.min(from,o.z)}
     for(const o of m.items){
       const eta=o.z/o.sp;if(eta<-.05)continue;
       if(o.t==='hoop'){if(eta<3&&Math.abs(o.x-x)<.2+w*.8)s+=log('+',Math.min(o.max,Math.round(o.v+Math.max(0,eta-.2)/BEAT*o.up*.6)))*(eta<1?3.2:2)}
       else if(o.t==='one'){if(eta<1.5&&Math.abs(o.x-x)<.2+w)s+=o.v/m.n*2.2*(1-eta*.4)}
       else if(x>=o.x0&&x<o.x1){
         if(o.t==='gate'){if(eta<2.2)s+=gain(o)*(eta<1.1?3.2:1.6)}
         else if(o.t==='crate'){if(o.z<SEE&&o.hp<might*eta*1.05)s+=(o.arm?.8:.4+gain(o)*1.6)*(eta<2.4?1.3:1)}
         else if(o.t==='ice'&&o.z<SEE&&o.hp<might*eta*1.1+m.n*.6)s+=1.5+(eta<2.5?1.2:0)
       }
     }
     for(const o of m.foes){
       if(o.z>SEE)continue;const near=Math.abs(o.x-x)<w*.9+(o.big?.3:.1),cost=Math.min(1,(o.king?20:o.big?5:1)/m.gate);
       if(near)s+=Math.min(1.2,o.hp/might)*.55*(1+2/(o.z+1.6))*(o.z>from?1+.3*(many-1):1)+(o.gold?1.4:0)+(o.z<1.6?cost*1.6:cost*.25)
     }
     if(!best||s>best[1]+.02)best=[x,s]
   }
   return best[0]
 }

 // ---------------------------------------------------------------- the battle
 function model(level,seed=1){
   const dice=HavenPlay.dice(level*7919+seed*104729);
   const m={level,seed,t:0,x:0,to:0,n:5,most:5,arm:'fire',lv:0,ember:0,heat:0,gate:GATE,items:[],foes:[],shots:[],soon:[],stones:[],wave:0,waves:4+Math.min(4,Math.floor(level/6)),beat:0,odd:0,felled:0,mercy:dice()<.3,events:[],done:null,beam:0};
   const say=(k,o)=>m.events.push({k,...o});
   m.wide=()=>Math.min(.5,.11+.03*Math.sqrt(m.n));
   const grow=n=>{m.n=n;m.most=Math.max(m.most,n)};
   const deal=dealer(m,level,dice);
   function spawn(q){
     if(q.t==='sign'){say('sign',{m:q.m});return}
     if(q.t==='flood'){m.flood=1;say('flood',{});return}
     if(q.t==='eve'||q.t==='help'){say(q.t,{});return}
     if(q.t==='meteor'){for(let i=0;i<q.n;i++)m.stones.push({at:m.t+.5+i*.26,x:null});say('meteor',{});return}
     const o={...q,id:m.id=(m.id||0)+1,z:q.z??FAR,sp:q.sp||PACE[q.t]||PACE.gate};if(o.hp)o.all=o.hp;if(q.t==='arch')say('arch',{o});
     (q.t==='foe'?m.foes:m.items).push(o);if(q.king)say('king',{o});if(q.gold)say('gold',{o})
   }
   function hurt(d){m.sore=(m.sore||0)+d*TRADE;const k=Math.min(m.n-1,Math.floor(m.sore+1e-6));m.sore-=k;m.n-=k}
   function grown(){m.lv++;say('evolve',{lv:m.lv,arm:m.arm})}
   function warm(k){m.ember+=k;while(m.lv<TOP&&m.ember>=GROW[m.lv])grown()}
   // Another attack in hand; the same one again grows a step.
   function take(arm){
     if(arm===m.arm){if(m.lv<TOP){m.ember=Math.max(m.ember,GROW[m.lv]);grown()}else grow(after(m.n,'×',2));return}
     m.arm=arm;m.heat=0;m.beam=0;say('arm',{arm})
   }
   // What a sealed thing turns out to hold.
   function reveal(o,list){
     let [,op,v]=draw(dice,list);
     if(op==='arm'){do v=draw(dice,KINDS.map(k=>[ARMS[k].luck,k]))[1];while(v===m.arm)}
     if(op==='bird'){op='arm';v='bird'}
     if(op==='+')v=v?Math.sign(v)*nice(Math.abs(v)*m.n):0;
     o.luck=0;o.was=1;o.op=op==='arm'||op==='none'?null:op;o.v=v||0;o.arm=op==='arm'?v:null;o.none=op==='none'||op==='+'&&!v
   }
   function broke(o){
     o.gone=1;const from=m.n;if(o.luck)reveal(o,TREAT);
     if(o.op)grow(after(m.n,o.op,o.v));say(o.t,{o,from,good:!o.none});if(o.arm)take(o.arm)
   }
   function fell(o){
     if(o.gone)return;o.gone=1;m.felled++;say('fell',{o});warm(o.king?0:o.big?5:1);
     if(o.bomb)boom(o.x,o.z,.8,power(m.n,m.lv)*1.1);
     if(o.gold){const q={t:'crate',x:o.x,z:o.z,gold:1};reveal(q,GOLD);const from=m.n;if(q.op)grow(after(m.n,q.op,q.v));say('treasure',{o:q,from});if(q.arm)take(q.arm)}
     if(o.king&&!m.foes.some(q=>q.king&&!q.gone)){
       const k=m.gate/GATE;m.done={won:true,stars:k>=.9?3:k>=.5?2:1};for(const q of m.foes)if(!q.gone){q.gone=1;say('fell',{o:q})}
     }
   }
   function boom(x,z,r,d){
     say('boom',{x,z,r});for(const o of m.foes)if(!o.gone&&Math.hypot(o.x-x,(o.z-z)*.8)<r+(o.king?.4:0))bite(o,o.king?d*.4:d)
   }
   const bite=(o,d)=>{if(o.gone)return;o.hp-=d;o.hurt=m.t;if(o.hp<=.001)fell(o)};
   function knock(o,d,x,part=1){
     if(o.gone)return;
     if(o.hp>0){o.hp-=d;say('hit',{o,x});if(o.hp<=.001)broke(o)}
     else if(o.up){const was=o.v;o.v=Math.min(o.max,o.v+o.up*part);say('hit',{o,x});if(was<0&&o.v>=0)say('turn',{o})}
   }
   const solid=o=>!o.gone&&(o.hp>0&&o.t!=='foe'||o.up);
   const through=(x,z)=>m.items.reduce((a,o)=>o.t==='arch'&&!o.gone&&o.z<z&&x>=o.x0&&x<o.x1?a*o.v:a,1);

   function shoot(dt){
     m.beat+=dt;if(m.beat<BEAT)return;m.beat-=BEAT;m.odd^=1;
     const k=Math.min(7,1+Math.floor(Math.sqrt(m.n)/1.9)),d=power(m.n,m.lv)*BEAT/k,w=m.wide()*.88;
     for(let i=0;i<k;i++)m.shots.push({x:m.x+(k>1?((i+(m.odd?.25:-.25))/(k-1)*2-1)*w:(m.odd?.05:-.05)),z:.15,vz:FLY,d,part:1/k,r:.14});
   }
   // Dream's own attack goes up the middle.
   function blaze(dt){
     const a=ARMS[m.arm],L=m.lv;m.heat+=dt;if(m.heat<a.beat)return;m.heat-=a.beat;
     const d=power(m.n,L)*a.k*a.beat,x=m.x,put=o=>m.shots.push({x,z:.35,vx:0,vz:FLY*.8,d,part:.6,arm:m.arm,r:.17,...o});
     say('blaze',{arm:m.arm});
     if(m.arm==='fire')put({r:.17+L*.015});
     else if(m.arm==='fan'){const n=3+L;for(let i=0;i<n;i++)put({vx:(i/(n-1)-.5)*(.5+L*.05),d:d/n,part:.6/n})}
     else if(m.arm==='ball')put({burst:.46+L*.05,r:.22,vz:FLY*.62});
     else if(m.arm==='snow')for(const s of[-1,1])put({x:x+s*(.05+dice()*(.24+L*.03)),vx:s*.06,vz:FLY*.6,d:d*.62,part:.3,r:.16,slow:1.6,seen:[]});
     else if(m.arm==='star'){const n=1+(L>>1);for(let i=0;i<n;i++)put({x:x+(i-(n-1)/2)*.34,vz:FLY*.75,back:0,r:.24,seen:[]})}
     else if(m.arm==='love'){const n=3+L;for(let i=0;i<n;i++)put({x:x+(i-(n-1)/2)*.09,vx:(i-(n-1)/2)*.12,vz:FLY*.55,d:d/n,part:.6/n,home:1})}
     else if(m.arm==='wind')put({vz:2.3,wind:.4+L*.035,age:0,x0:x,d:d/1.5,seen:[]});
     else if(m.arm==='drum')put({vz:7.6,ring:1,r:.8,push:.42,seen:[]});
     else if(m.arm==='bird')put({vz:6.4,r:.46,seen:[]});
     else if(m.arm==='bolt'){
       // It finds its own way: the nearest one, then from one to the next.
       const pts=[[x,.3]];let from=[x,0],q=null,pow=d;const hit=new Set();
       for(let i=0;i<4+L;i++){
         let best=null,far=i?.95:SEE;
         for(const o of m.foes){if(o.gone||hit.has(o)||o.z<0||o.z>SEE)continue;const g=i?Math.hypot(o.x-from[0],(o.z-from[1])*.7):o.z+Math.abs(o.x-x)*3;if(g<far){far=g;best=o}}
         if(!i)for(const o of m.items)if(solid(o)&&o.z<SEE&&o.z>0&&x>=o.x0&&x<=o.x1&&o.z<(best?.z??99)+1.2){best=o;far=0}
         if(!best)break;q=best;pts.push([q.x,q.z]);hit.add(q);
         if(q.t==='foe')bite(q,pow*(1+(through(x,q.z)-1)*.6));else{knock(q,pow*(1+(through(x,q.z)-1)*.6),x,.6);break}
         if(m.done)return;from=[q.x,q.z];pow=d*.62
       }
       if(pts.length>1)say('bolt',{pts})
     }else if(m.arm==='beam'){
       let end=SEE+1,stop=null;for(const o of m.items)if(solid(o)&&o.z>0&&o.z<end&&x>=o.x0&&x<=o.x1){end=o.z;stop=o}
       m.beam=end;const r=.12+L*.022;
       for(const o of m.foes)if(!o.gone&&o.z>0&&o.z<end&&Math.abs(o.x-x)<r+(o.king?.4:o.big?.2:.05)){bite(o,d*(1+(through(x,o.z)-1)*.6));if(m.done)return}
       if(stop)knock(stop,d*1.5,x,.2)
     }
   }
   function fly(s,dt,rows,more){
     const z=s.z;s.z+=s.vz*dt;if(s.vx)s.x+=s.vx*dt*(s.home?1:3);
     if(s.home){
       if(!s.goal||s.goal.gone||s.goal.z<s.z-.3){let far=9;s.goal=null;for(const o of m.foes){if(o.gone||o.z<s.z+.1||o.z>SEE+1||(o.aim||0)>o.hp+s.d)continue;const g=o.z-s.z+Math.abs(o.x-s.x)*1.5;if(g<far){far=g;s.goal=o}}if(s.goal)s.goal.aim=(s.goal.aim||0)+s.d}
       if(s.goal){const g=s.goal.x-s.x;s.x+=Math.sign(g)*Math.min(Math.abs(g),dt*3.4)}
     }
     if(s.wind){s.age+=dt;s.x=Math.max(-.85,Math.min(.85,s.x0+Math.sin(s.age*2.2)*.42))}
     if(s.back!==undefined&&!s.back&&s.z>5.4+m.lv*.3){s.back=1;s.vz=-s.vz;s.seen=[]}
     for(const o of m.items){
       if(o.t==='arch'){
         if(o.gone||z>=o.z||s.z<o.z||s.x<o.x0||s.x>o.x1)continue;
         // Through the arch: more of them, each as strong as before.
         const k=m.shots.length+more.length>140||s.seen||s.burst||s.home?1:Math.min(s.arm?2:3,o.v);s.d*=o.v/k;s.hot=(s.hot||1)*o.v;say('pass',{o});
         for(let i=1;i<k;i++)more.push({...s,x:Math.max(o.x0+.04,Math.min(o.x1-.04,s.x+(i%2?1:-1)*(.05+.05*i)))});continue
       }
       if(!solid(o)||s.x<o.x0||s.x>o.x1)continue;
       if(s.wind){if(Math.abs(o.z-s.z)<.5)knock(o,s.d*dt*1.4,s.x,dt);continue}
       if(o.z<Math.min(z,s.z)-.15||o.z>Math.max(z,s.z)+.05)continue;
       if(s.seen){if(!s.seen.includes(o)){s.seen.push(o);knock(o,s.d,s.x,s.part)}continue}
       const left=Math.max(0,s.d-(o.hp||s.d));knock(o,s.d,s.x,s.part);s.d=o.hp===undefined?0:left;if(!(s.d>0))break
     }
     if(s.d>0){
       const lo=Math.min(z,s.z),hi=Math.max(z,s.z),wide=s.wind||0;
       near:for(let r=Math.max(0,Math.floor((lo-.4+2)*2));r<=(hi+.5+2)*2;r++)for(const o of rows[r]||[]){
         if(o.gone)continue;const reach=o.king?.5:o.big?.2:0;
         if(wide){
           if(Math.abs(o.x-s.x)>wide+reach||Math.abs(o.z-s.z)>.55)continue;
           bite(o,s.d*dt);if(m.done)return;if(!o.big){o.x+=(s.x-o.x)*Math.min(1,dt*2.4);o.z+=o.sp*dt*.8}continue
         }
         if(o.z<lo-.2||o.z>hi+.08||Math.abs(o.x-s.x)>reach+s.r)continue;
         if(s.seen){
           if(s.seen.includes(o))continue;s.seen.push(o);if(s.slow)o.slow=m.t+s.slow;if(s.push&&!o.gold)o.z+=o.king?.05:o.big?.12:s.push;
           bite(o,s.d);if(m.done)return;continue
         }
         if(s.burst){
           // A great fireball bursts among them.
           const all=s.d;s.d=0;say('burst',{x:s.x,z:o.z,r:s.burst});
           for(let k=Math.max(0,r-2);k<=r+2;k++)for(const q of rows[k]||[]){
             if(q.gone||q!==o&&Math.hypot(q.x-s.x,q.z-o.z)>s.burst+(q.king?.4:0))continue;bite(q,q===o?all:all*.6);if(m.done)return
           }
           break near
         }
         const d=Math.min(s.d,o.hp);s.d-=d;bite(o,d);if(o.big)say('hit',{o,x:s.x});if(m.done)return;
         if(s.d<=.001)break near
       }
     }
     if(s.d<=.001||s.z>SEE+(s.arm&&!s.home?1:0)||s.back&&s.z<.1)s.gone=1
   }
   function opened(o){
     const from=m.n;if(o.list){const q=face(o);o.op=q.op;o.v=q.v;o.spun=1;o.list=null}
     if(o.luck)reveal(o,HIDE);const v=Math.round(o.v);o.gone=1;if(o.op)grow(after(m.n,o.op,v));say('gate',{o,from,v,good:m.n>from,even:m.n===from})
   }
   m.step=(dt,to)=>{
     if(m.done)return;
     m.t+=dt;deal();if(to!=null)m.to=to;
     let k=0;for(const q of m.soon)if(q.at<=m.t)spawn(q);else m.soon[k++]=q;m.soon.length=k;
     const lim=1-m.wide()*.6;m.to=Math.max(-lim,Math.min(lim,m.to));m.x+=Math.max(-WALK*dt,Math.min(WALK*dt,m.to-m.x));
     shoot(dt);blaze(dt);if(m.done)return;const w=m.wide();
     // Grumps by how far up the road they are, so a shot only asks the near ones.
     const rows=[];for(const o of m.foes)if(!o.gone&&o.z<SEE+2)(rows[Math.max(0,Math.floor((o.z+2)*2))]||=[]).push(o);
     const more=[];for(const s of m.shots){fly(s,dt,rows,more);if(m.done)return}
     m.shots=m.shots.filter(s=>!s.gone);m.shots.push(...more);
     // Stars from the sky look for the thickest crowd.
     for(const s of m.stones)if(m.t>=s.at&&!s.gone){
       let best=null;for(let i=0;i<6;i++){const o=m.foes[Math.floor(dice()*m.foes.length)];if(o&&o.z<SEE&&o.z>.6&&!o.king){const c=m.foes.reduce((a,q)=>a+(Math.hypot(q.x-o.x,q.z-o.z)<.7),0);if(!best||c>best[2])best=[o.x,o.z,c]}}
       s.gone=1;if(best)boom(best[0],best[1],.75,power(m.n,m.lv)*2)
     }
     if(m.stones.length)m.stones=m.stones.filter(s=>!s.gone);if(m.done)return;
     for(const o of m.items){
       if(o.gone)continue;
       if(o.t==='arch'){if(m.t-o.at>o.stay)o.gone=1;continue}
       // A gift box that arrives locked is a chance gone by.
       if(o.t==='crate'&&o.z<=.3){o.gone=1;say('miss',{o});continue}
       // Ice that is still standing when it arrives costs one soldier a point.
       if(o.hp>0&&o.z<=.12&&o.z>-.4&&m.x+w*.4>o.x0&&m.x-w*.4<o.x1&&m.n>1){const d=Math.min((m.n-1)/TRADE,Math.ceil(o.hp),Math.ceil(o.all/.45*dt));hurt(d);o.hp-=d;say('lose',{o,d});if(o.hp<=.001)broke(o);continue}
       const was=o.z;o.z-=o.sp*dt;
       if(o.t==='one'){if(o.z<=.05&&o.z>-.7&&Math.abs(o.x-m.x)<.18+w){o.gone=1;grow(after(m.n,'+',o.v));say('one',{o})}}
       else if(o.t==='hoop'&&was>0&&o.z<=0){
         if(Math.abs(o.x-m.x)<.2+w*.8){const from=m.n,v=Math.round(o.v);o.gone=1;grow(after(m.n,'+',v));say('hoop',{o,from,v,good:v>=0})}
       }
       else if(o.t==='gate'&&was>0&&o.z<=0){
         if(m.x>=o.x0&&(m.x<o.x1||o.x1===1)&&!m.items.some(q=>q!==o&&q.t==='ice'&&!q.gone&&q.x0===o.x0))opened(o);
         else if(o.list||o.luck){// what it would have been
           if(o.list){const q=face(o);o.op=q.op;o.v=q.v;o.list=null}else reveal(o,HIDE)
         }
       }
       if(o.z<BACK-.5)o.gone=1
     }
     for(const o of m.foes){
       if(o.gone)continue;
       const r=o.king?.5:o.big?.25:.06;
       if(o.z<.18&&o.z>BACK+.12&&m.n>1&&Math.abs(o.x-m.x)<w+r){
         const d=Math.min((m.n-1)/TRADE,o.hp,o.all/(o.king?2.4:o.big?.9:.06)*dt);hurt(d);o.hp-=d;say('lose',{o,d});
         if(o.hp<=.001){fell(o);if(m.done)return}
         continue
       }
       let sp=o.sp*(o.slow>m.t?.45:1);
       if(o.way==='hop')o.x+=((o.twin?Math.sign(o.x||1)*.5:0)+Math.sin(m.t*1.1+o.id)*(o.twin?.2:.42)-o.x)*Math.min(1,dt*1.6);
       if(o.way==='dash'&&o.z<6&&!o.ran&&o.hp<o.all*.6){o.ran=m.t+.9;say('dash',{o})}
       if(o.ran>m.t)sp*=3;
       if(o.way==='call'&&o.z<SEE&&m.t>(o.cry||(o.cry=m.t+1))){o.cry=m.t+3.2;say('call',{o});for(let i=0;i<4;i++)m.soon.push({t:'foe',at:m.t+.1*i,x:-.75+i*.5,z:o.z+.2,hp:Math.max(1,o.all*.012),k:1,run:1,sp:PACE.run*.8})}
       if(o.gold)o.x=Math.sin(m.t*2.1+o.id)*.72;
       if(o.run&&o.z<4)o.x+=(Math.max(-.9,Math.min(.9,o.x+Math.sin(m.t*5+o.id)*.3))-o.x)*dt;
       o.z-=sp*dt;
       if(o.z<=BACK){
         o.gone=1;if(o.gold){say('fled',{o});continue}
         m.gate=Math.max(0,m.gate-(o.king?GATE:o.big>=1?5:o.big?2:1));say('breach',{o});
         if(!m.gate){
           // Now and then the last beat of the drum turns everything around.
           if(m.mercy&&!o.king){m.mercy=0;m.gate=5;say('mercy',{});for(const q of m.foes)if(!q.gone&&q.z<5){if(q.king)q.z+=1.5;else fell(q);if(m.done)return}break}
           m.done={won:false};say('lost',{});return
         }
       }
     }
     m.items=m.items.filter(o=>!o.gone);m.foes=m.foes.filter(o=>!o.gone)
   };
   return m
 }

 // ---------------------------------------------------------------- picture
 // The camera hangs high behind the army and looks down: the bridge fills the
 // screen from edge to edge, there is no sky, blue is ours and red is theirs.
 const DEEP=9,INK='#1d2350',LEAD=.34;
 const LOOK=[
   {sea:['#45b8ec','#2a8bd3'],road:'#cdc7cb',seam:'#bdb6bc',rail:['#ffffff','#9fb0cc']},
   {sea:['#8ccf68','#66b04f'],road:'#d6cab2',seam:'#c5b799',rail:['#fff8e6','#b99a6a'],field:1},
   {sea:['#f79a80','#c25f86'],road:'#d8c5bd',seam:'#c7b1aa',rail:['#fff1e0','#c58a86']},
   {sea:['#3a4aa5','#222d6e'],road:'#a7a9cd',seam:'#9698bf',rail:['#ffe9a8','#7f7fb4'],night:1}
 ];
 // Every attack has its own colour, which its box, its shots and the bar share.
 const HUE={fire:['#ffb04a','#ee5a1e'],fan:['#ff8a5a','#dd2f2f'],ball:['#ff9a3a','#c93a12'],bolt:['#ffe34a','#e59a00'],beam:['#ff9ae0','#a259e8'],snow:['#a8e6ff','#3d9fe0'],drum:['#ffbf6a','#c9682a'],star:['#ffd84a','#f09a1a'],love:['#ff9ac0','#e63d7c'],wind:['#8ff0cf','#1f9f86'],bird:['#ffe27a','#ff4a5a']};
 const count=n=>n>=1e6?(n/1e4).toFixed(0)+'만':String(n).replace(/\B(?=(\d{3})+$)/g,',');
 // The neighbours from behind: fur, ears and what peeks out of the helmet.
 const PALS=[['#fff4e6','#e0c4a6','long'],['#c47a45','#8f4f28','round'],['#ffdc3a','#e6a712','tuft'],['#ffac54','#dd7a26','point'],['#ffffff','#cfd2e2','dark'],['#fff1dc','#c99c6a','flop'],['#ff8a3c','#d75a18','point'],['#b9c0f0','#828ac9','big']];

 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,shade,glow,star,heart,dream,friend}=pen;
   const m=model(level,1+Math.floor(Math.random()*9999999)),fx=o.sparks(260),look=LOOK[Math.floor((level-1)/2)%LOOK.length];
   const stamps=new Map(),pals=[],zaps=[],falls=[],ghosts=[];
   let t=0,L=null,drag=null,shown=m.n,big=0,banner=null,tip=first?'손가락을 좌우로 밀어요!':'',tipT=first?6:0,chain=0,chainT=0,joy=0,sad=0,land=null,boomT=0,lean=0,hurtT=0,popT=0,flare=0,breach=0,king=null,puffs=0,ring=0;
   const shout=(s,color='#fff',sec=1.1)=>banner={s,color,t:0,sec};
   function layout(w,h){
     if(L&&L.w===w&&L.h===h)return;
     const flat=h<480&&w>h,top=flat?h*.08:Math.min(76,h*.085),s=DEEP/(DEEP+(flat?8:10)),cy=h*(flat?.77:.765),hy=(top-cy*s)/(1-s);
     L={w,h,flat,top,cy,hy,R:Math.min(w*.475,(cy-hy)/DEEP/(flat?.35:.42))};L.wall=at(0,BACK+.1).y;land=null
   }
   // Screen spot of a place on the bridge, d up the road from the army.
   const at=(x,d)=>{const s=DEEP/(DEEP+Math.max(-3,d));return{x:L.w/2+x*L.R*s,y:L.hy+(L.cy-L.hy)*s,u:L.R*s}};
   const dim=d=>Math.max(0,Math.min(1,(FAR-d)*1.6));
   // Pictures drawn once and stamped many times.
   function stamp(key,w,h,draw,k=2.4){
     let q=stamps.get(key);if(q)return q;
     q=document.createElement('canvas');q.width=Math.ceil(w*k);q.height=Math.ceil(h*k);const g=q.getContext('2d');g.scale(k,k);g.translate(w/2,h);draw(g);stamps.set(key,q);return q
   }
   const put=(c,q,x,y,h)=>{const w=h*q.width/q.height;c.drawImage(q,x-w/2,y-h,w,h)};
   const mid=(c,q,x,y,h)=>put(c,q,x,y+h/2,h);
   const num=(c,s,x,y,size,edge=INK)=>text(c,s,x,y,size,'#fff',edge,.24);
   function ball(c,x,y,rx,ry,a,b,edge,w=4){
     c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
     const g=c.createRadialGradient(x-rx*.35,y-ry*.5,rx*.1,x,y,Math.max(rx,ry)*1.15);g.addColorStop(0,a);g.addColorStop(.45,a);g.addColorStop(1,b);c.fillStyle=g;c.fill()
   }
   const panel=(c,x,y,w,h,r,a,b)=>{const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);round(c,x,y,w,h,r);c.fillStyle=g;c.fill()};

   // A soldier from behind: blue helmet, blue coat, the neighbour's own ears.
   const pal=(k,f)=>stamp('pal'+k+f,92,116,c=>{
     const [fur,low,ear]=PALS[k],E='#153063';c.lineJoin='round';c.lineCap='round';
     for(const s of[-1,1])ball(c,s*10,-6-((f?s:-s)>0?7:0),9,6.5,low,low,E);
     ball(c,0,-26,21,20,'#5cb0ff','#2a6fd0',E);for(const s of[-1,1])ball(c,s*20,-29+(f?s:-s)*3,6.5,9,fur,low,E,3);
     for(const s of[-1,1]){
       if(ear==='long')ball(c,s*12,-97,6.5,16,fur,low,E);
       else if(ear==='round'||ear==='dark')ball(c,s*22,-85,9,9,ear==='dark'?'#4a4a5e':fur,ear==='dark'?'#2f2f40':low,E);
       else if(ear==='big')ball(c,s*29,-72,12,13,fur,low,E);
       else if(ear==='flop')ball(c,s*27,-58,8,15,low,low,E);
       else if(ear==='point'){c.beginPath();c.moveTo(s*10,-86);c.lineTo(s*25,-105);c.lineTo(s*28,-74);c.closePath();c.lineWidth=8;c.strokeStyle=E;c.stroke();c.fillStyle=fur;c.fill()}
     }
     if(ear==='tuft')ball(c,0,-96,5,9,fur,low,E);
     ball(c,0,-62,27,24,fur,low,E);
     const g=c.createLinearGradient(-20,-92,20,-58);g.addColorStop(0,'#a9d8ff');g.addColorStop(.35,'#4aa3ff');g.addColorStop(1,'#1f5fc4');
     c.beginPath();c.moveTo(-29,-62);c.bezierCurveTo(-31,-99,31,-99,29,-62);c.quadraticCurveTo(0,-53,-29,-62);c.closePath();c.lineWidth=7;c.strokeStyle=E;c.stroke();c.fillStyle=g;c.fill();
     c.strokeStyle='#ffffffb0';c.lineWidth=4;c.beginPath();c.moveTo(-23,-63);c.quadraticCurveTo(0,-56,23,-63);c.stroke();star(c,0,-76,7,'#fff',null)
   });
   // A grump that came to fight: one round red body, a hat of its own, and a
   // face that can be read from far away.
   const COAT={foe:['#ff7f87','#c4224c'],run:['#ffb45a','#d95a14'],bomb:['#6a6480','#27213a'],gold:['#ffeb8a','#e8961a'],giant:['#b98af2','#6430b4'],king:['#a06ae0','#4b2090'],cold:['#bfe6ff','#5a9fe0']};
   const imp=(kind,k,f)=>stamp('imp'+kind+k+f,104,112,c=>{
     const [a,b]=COAT[kind],E=kind==='cold'?'#1f4a86':'#4a0f2c';c.lineJoin='round';c.lineCap='round';c.translate(0,-3);
     for(const s of[-1,1])ball(c,s*13,-6-((f?s:-s)>0?6:0),11,7,b,b,E);
     const hat=(draw,fill)=>{c.beginPath();draw();c.lineWidth=8;c.strokeStyle=E;c.stroke();c.fillStyle=fill;c.fill()};
     if(kind==='bomb'){c.strokeStyle='#d9b27a';c.lineWidth=5;c.beginPath();c.moveTo(0,-68);c.quadraticCurveTo(4,-88,18,-88);c.stroke()}
     else if(kind==='king')hat(()=>{c.moveTo(-26,-60);c.lineTo(-32,-94);c.lineTo(-13,-78);c.lineTo(0,-102);c.lineTo(13,-78);c.lineTo(32,-94);c.lineTo(26,-60);c.closePath()},'#ffd23c');
     else if(k===0||kind==='giant')for(const s of[-1,1])hat(()=>{c.moveTo(s*10,-62);c.quadraticCurveTo(s*18,-84,s*30,-88);c.quadraticCurveTo(s*30,-66,s*26,-50);c.closePath()},'#fff1d6');
     else if(k===2)hat(()=>{c.moveTo(-26,-52);c.lineTo(-24,-80);c.lineTo(-10,-68);c.lineTo(0,-90);c.lineTo(10,-68);c.lineTo(24,-80);c.lineTo(26,-52);c.closePath()},b);
     else if(k===3)hat(()=>{c.moveTo(-6,-62);c.bezierCurveTo(-14,-92,20,-98,16,-78);c.bezierCurveTo(12,-70,4,-78,8,-62);c.closePath()},a);
     else if(k===4)for(const s of[-1,1])hat(()=>{c.ellipse(s*29,-58,11,15,s*.5,0,TAU)},b);
     ball(c,0,-36,32,33,a,b,E,5);
     if(k===1&&kind==='foe'){hat(()=>{c.moveTo(-38,-46);c.bezierCurveTo(-38,-94,38,-94,38,-46);c.quadraticCurveTo(0,-34,-38,-46);c.closePath()},'#e0304f');c.fillStyle='#fff';for(const [x,y,r] of[[-17,-62,6],[8,-72,7],[23,-55,5]]){c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}}
     const y=k===1&&kind==='foe'?-28:-38;
     for(const s of[-1,1]){c.fillStyle='#fff';c.beginPath();c.ellipse(s*12,y,9.5,10,0,0,TAU);c.fill();c.fillStyle='#22122e';c.beginPath();c.arc(s*10,y+2,5,0,TAU);c.fill()}
     c.strokeStyle='#22122e';c.lineWidth=6;for(const s of[-1,1]){c.beginPath();c.moveTo(s*23,y-14);c.lineTo(s*5,y-6);c.stroke()}
     c.lineWidth=4;c.beginPath();c.arc(0,y+21,7,Math.PI*1.15,Math.PI*1.85);c.stroke()
   });

   // Fire: a flame with a white heart; the last one has wings.
   const tongue=(c,w,h,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,-h);c.bezierCurveTo(w*.35,-h*.62,w,-h*.5,w*.86,-h*.1);c.bezierCurveTo(w*.7,h*.24,-w*.7,h*.24,-w*.86,-h*.1);c.bezierCurveTo(-w,-h*.5,-w*.2,-h*.55,0,-h);c.fill()};
   const flame=(kind,f)=>stamp('flame'+kind+f,150,130,c=>{
     const q=kind==='bird'?['#fff','#ffd24a','#ff4a6a']:kind==='fan'?['#fff0a0','#ff8a3a','#e0282e']:['#fff0a0','#ff9a2a','#e8431e'],bird=kind==='bird';c.translate(0,-52);
     const g=c.createRadialGradient(0,0,6,0,0,bird?74:50);g.addColorStop(0,q[1]+'cc');g.addColorStop(1,q[1]+'00');c.fillStyle=g;c.fillRect(-75,-75,150,127);
     if(bird)for(const s of[-1,1]){c.save();c.scale(s,1);for(const [col,k] of[[q[2],1],[q[1],.78],[q[0],.5]]){c.fillStyle=col;c.beginPath();c.moveTo(4,14*k);c.bezierCurveTo(30*k,6,44*k,-30-f*6,70*k,-34-f*10);c.bezierCurveTo(66*k,-10,58*k,2,44*k,8);c.bezierCurveTo(46*k,18,28*k,26,6,26*k);c.fill()}c.restore()}
     const w=kind==='ball'?36:bird?20:25,h=kind==='ball'?48:bird?48:42+f*5;tongue(c,w,h,q[2]);tongue(c,w*.76,h*.76,q[1]);tongue(c,w*.46,h*.48,q[0]);
     if(bird){c.fillStyle=INK;for(const s of[-1,1]){c.beginPath();c.arc(s*5,-14,2.6,0,TAU);c.fill()}}
   });
   function bolt(c,s,fill='#ffe34a',edge='#a85f00'){c.beginPath();for(const [x,y] of[[.2,-1],[-.55,.14],[-.08,.14],[-.24,1],[.56,-.22],[.1,-.22]])c.lineTo(x*s,y*s);c.closePath();c.lineJoin='round';c.lineWidth=s*.26;c.strokeStyle=edge;c.stroke();c.fillStyle=fill;c.fill()}
   function flake(c,s,col='#fff',w=.2){c.strokeStyle=col;c.lineWidth=s*w;c.lineCap='round';for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,-s);c.lineTo(0,s);for(const q of[-1,1])for(const e of[-1,1]){c.moveTo(0,q*s*.5);c.lineTo(e*s*.32,q*s*.84)}c.stroke();c.restore()}}
   function twister(c,s,beat=0){for(let i=0;i<5;i++){const y=s*(.9-i*.42),r=s*(.22+i*.17),x=Math.sin(beat+i*.8)*s*.1;c.beginPath();c.ellipse(x,y,r,r*.36,0,0,TAU);c.fillStyle=i%2?'#d8fff2e0':'#7fe6c8e0';c.fill();c.lineWidth=s*.07;c.strokeStyle='#1f9f86';c.stroke()}}
   function drum(c,s){c.lineWidth=s*.14;c.strokeStyle='#7a3514';round(c,-s*.8,-s*.45,s*1.6,s*1.2,s*.3);c.stroke();c.fillStyle='#e0672e';c.fill();c.strokeStyle='#ffe0a0';c.lineWidth=s*.1;c.beginPath();for(let i=0;i<4;i++){c.lineTo(-s*.75+i*s*.5,i%2?s*.62:-s*.2)}c.stroke();c.beginPath();c.ellipse(0,-s*.45,s*.8,s*.34,0,0,TAU);c.fillStyle='#fff3d6';c.fill();c.lineWidth=s*.14;c.strokeStyle='#7a3514';c.stroke()}
   // The badge of an attack, on its box, on the bar and in the banner.
   const GLYPH={
     fire(c){c.translate(0,14);put(c,flame('fire',0),0,28,82)},fan(c){for(const s of[-1,1,0]){c.save();c.rotate(s*.55);put(c,flame('fan',0),0,s?22:26,s?56:66);c.restore()}},ball(c){c.translate(0,12);put(c,flame('ball',0),0,30,96)},
     bolt(c){bolt(c,29)},beam(c){c.rotate(.5);['#ff5f7f','#ffb03a','#ffef5a','#6fe08a','#5fb8ff'].forEach((q,i)=>{c.fillStyle=q;round(c,-20+i*8,-32,8.6,64,2);c.fill()})},snow(c){flake(c,27,'#2f86cf',.34);flake(c,27)},
     drum(c){c.translate(0,-3);drum(c,27)},star(c){star(c,0,0,28,'#fff6c0','#b86a00',.3)},love(c){heart(c,0,3,29,'#fff');heart(c,0,2,22,'#ff4f8a')},wind(c){twister(c,27,1)},bird(c){c.translate(0,10);put(c,flame('bird',0),0,30,86)}
   };
   const badge=arm=>stamp('badge'+arm,100,100,c=>{
     c.translate(0,-50);const [a,b]=HUE[arm];c.beginPath();c.arc(0,0,46,0,TAU);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(0,0,40,0,TAU);const g=c.createLinearGradient(0,-40,0,40);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fill();
     c.fillStyle='#ffffff50';c.beginPath();c.ellipse(-8,-22,24,11,-.3,0,TAU);c.fill();c.save();c.beginPath();c.arc(0,0,46,0,TAU);c.clip();GLYPH[arm](c);c.restore()
   });
   const urls=new Map(),url=arm=>{if(!urls.has(arm)){const q=document.createElement('canvas');q.width=q.height=96;q.getContext('2d').drawImage(badge(arm),0,0,96,96);urls.set(arm,q.toDataURL())}return urls.get(arm)};

   // --- things on the bridge
   const isBad=q=>q.op==='÷'||q.op==='+'&&q.v<0;
   const word=q=>q.op==='×'?'×'+q.v:q.op==='÷'?'÷'+q.v:(q.v<0?'−':'+')+count(Math.abs(Math.round(q.v)));
   // Two posts and a pane of light, like every door here.
   function pane(c,q,d,ht,cols,fade){
     const a=at(q.x0+.05,d),b=at(q.x1-.05,d),u=a.u,x=a.x,w=b.x-a.x,y=a.y;c.save();c.globalAlpha=fade;
     const g=c.createLinearGradient(0,y-u*ht,0,y);g.addColorStop(0,cols[0]+'f0');g.addColorStop(1,cols[1]+'c8');c.fillStyle=g;c.fillRect(x,y-u*ht,w,u*ht);
     c.fillStyle='#ffffff90';c.fillRect(x,y-u*ht,w,u*.03);
     for(const p of[x,x+w]){c.fillStyle=cols[2];round(c,p-u*.05,y-u*(ht+.1),u*.1,u*(ht+.13),u*.04);c.fill();c.fillStyle='#ffffff80';c.fillRect(p-u*.028,y-u*(ht+.06),u*.022,u*ht)}
     return{u,x:x+w/2,y,w}
   }
   const BLUE=['#7fd2ff','#2f8ff0','#1a5fc0'],RED=['#ff9aa4','#ee3a5c','#a81a40'],GOLDEN=['#ffe88a','#ffa01e','#b8620a'],VIOLET=['#d3a6ff','#8a45e6','#5a22a8'];
   function gate(c,q,d,been=0){
     let fade=d<0?Math.max(0,1+d*2):dim(d);if(been)fade*=1-been;if(fade<=.01)return;
     const spin=q.list,s=spin?face(q):q,great=q.big&&q.op==='×',cols=q.luck?VIOLET:great?GOLDEN:isBad(s)?RED:s.op==='×'?GOLDEN:BLUE,ht=great?1.15:.66;
     if(great){const p=at(q.x,d)||0;glow(c,at((q.x0+q.x1)/2,d).x,at(0,d).y-at(0,d).u*.6,at(0,d).u*1.1,'rgba(255,240,150,.85)',fade)}
     const {u,x,y,w}=pane(c,q,d,ht,cols,fade);
     if(q.luck){for(let i=0;i<4;i++){const k=(t*.5+i*.25)%1;star(c,x+w*(-.38+.25*i),y-u*ht*k,u*.05*Math.sin(k*Math.PI),'#fff',null,t*2+i)}num(c,'?',x,y-u*ht*.52,u*.56*(1+.07*Math.sin(t*6)),'#3c1478')}
     else if(spin){
       // The wheel: what is in the window, and what is coming next.
       const p=q.ph+.5*Math.max(0,q.z)**1.6,f=p-Math.floor(p),z=u*.4;c.save();c.beginPath();c.rect(x-w/2,y-u*ht,w,u*ht);c.clip();
       num(c,word(s),x,y-u*ht*.5+(f<.18?(1-f/.18)*u*.12:0),z);c.restore();
       for(const e of[-1,1]){c.fillStyle='#fff';c.beginPath();c.moveTo(x+e*w*.5,y-u*ht*.68);c.lineTo(x+e*w*.5,y-u*ht*.32);c.lineTo(x+e*(w*.5-u*.12),y-u*ht*.5);c.fill()}
     }else{const s2=word(q);num(c,s2,x,y-u*ht*.52,Math.min(u*(great?.62:.42),w*1.5/Math.max(2,s2.length))*(great?1+.06*Math.sin(t*8):1))}
     c.restore()
   }
   function arch(c,q,d){
     const age=m.t-q.at,k=Math.min(1,age*4)*Math.min(1,Math.max(0,(q.stay-age)*4));if(k<=0)return;
     const pass=t-(q.passT||-9)<.12,{u,x,y}=pane(c,q,d,.36*k,pass?['#ffffff','#7fe8ff','#2a6fd0']:['#b8f4ff','#35c4f0','#2a6fd0'],k*.92);num(c,'×'+q.v,x,y-u*.2,u*.32*(pass?1.1:1));c.restore()
   }
   function cracks(c,x,y,w,ht,u,left,col){
     if(left>=.8)return;c.strokeStyle=col;c.lineWidth=Math.max(1,u*.016);c.beginPath();
     for(let i=0;i<Math.ceil((1-left)*7);i++){let px=x+w*((i*.37+.2)%1),py=y-ht*((i*.53+.3)%1);c.moveTo(px,py);for(let j=0;j<3;j++){px+=Math.cos(i*2.1+j*1.7)*u*.08;py+=Math.sin(i*2.1+j*1.7)*u*.08;c.lineTo(px,py)}}c.stroke()
   }
   function ice(c,q,d){
     const a=at(q.x0+.06,d),b=at(q.x1-.06,d),u=a.u,w=b.x-a.x,ht=u*.7,hot=t-(q.shakeT||-9)<.1,x=a.x+(hot?Math.sin(t*90)*u*.018:0),y=a.y,bw=w/3,bh=ht/2;
     c.save();c.globalAlpha=dim(d);shade(c,x+w/2,y,w*.56,u*.08,.25);
     for(let r=0;r<2;r++)for(let k=0;k<3;k++){panel(c,x+k*bw+u*.01,y-(r+1)*bh+u*.01,bw-u*.02,bh-u*.02,u*.06,'#eefbff','#79c4f2');c.lineWidth=Math.max(1,u*.02);c.strokeStyle='#ffffff';c.stroke()}
     cracks(c,x,y,w,ht,u,q.hp/q.all,'#2f78b8');num(c,count(Math.ceil(q.hp)),x+w/2,y-ht*.5,u*.4*(hot?1.12:1),'#1b4f8f');c.restore()
   }
   // A gift box: how many shots it still needs on the front, what it holds in a
   // bubble over it. Purple with a question mark: nobody knows.
   function gift(c,q,d){
     const p=at(q.x,d),u=p.u,hot=t-(q.shakeT||-9)<.1,sq=hot?1.06:1,w=u*(q.x1-q.x0)*.98*sq,h=u*.44/sq,x=p.x+(hot?Math.sin(t*90)*u*.015:0),y=p.y,lid=h*.3;
     const [a,b]=q.luck?['#c99aff','#7a38d8']:q.arm?HUE[q.arm]:q.op==='×'?['#ffe07a','#f0921e']:['#8fd6ff','#2f86e0'],rib=q.luck?'#ffe14a':'#fff';
     c.save();c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1+d));shade(c,x,y+u*.01,w*.6,u*.1,.28);
     c.lineWidth=Math.max(2,u*.045);c.strokeStyle=INK;round(c,x-w/2,y-h,w,h,u*.05);c.stroke();round(c,x-w*.54,y-h-lid*.8,w*1.08,lid,u*.05);c.stroke();
     panel(c,x-w/2,y-h,w,h,u*.05,a,b);cracks(c,x-w/2,y,w,h,u,q.hp/q.all,INK+'90');c.fillStyle=rib;c.fillRect(x-w*.07,y-h,w*.14,h*.16);
     panel(c,x-w*.54,y-h-lid*.8,w*1.08,lid,u*.05,a,b);c.fillStyle='#ffffff50';round(c,x-w*.5,y-h-lid*.72,w,lid*.32,u*.03);c.fill();c.fillStyle=rib;c.fillRect(x-w*.07,y-h-lid*.8,w*.14,lid);
     for(const s of[-1,1]){c.save();c.translate(x,y-h-lid*.8);c.scale(s,1);c.beginPath();c.ellipse(u*.1,-u*.04,u*.1,u*.055,-.4,0,TAU);c.lineWidth=u*.035;c.strokeStyle=INK;c.stroke();c.fillStyle=rib;c.fill();c.restore()}
     num(c,count(Math.ceil(q.hp)),x,y-h*.42,Math.min(u*.31,w*1.25/count(Math.ceil(q.hp)).length)*(hot?1.12:1));
     const by=y-h-lid-u*.3+Math.sin(t*4+q.id)*u*.02,z=u*.44;
     if(q.arm)mid(c,badge(q.arm),x,by,z);
     else{ball(c,x,by,z*.46,z*.46,q.luck?'#c48aff':q.op==='×'?'#ffcf3a':'#5fc0ff',q.luck?'#6a2ad0':q.op==='×'?'#ee8a14':'#2070d8','#fff',u*.05);const s=q.luck?'?':word(q);num(c,s,x,by+u*.01,q.luck?u*.36*(1+.08*Math.sin(t*6)):Math.min(u*.24,u*.62/s.length))}
     c.restore()
   }
   function hoop(c,q,d){
     const p=at(q.x,d),u=p.u,v=Math.round(q.v),bad=v<0,hot=t-(q.shakeT||-9)<.12,r=u*.31*(hot?1.06:1),y=p.y-u*.34,col=bad?['#ff8a94','#e8284c']:['#a8f07a','#2fae46'];
     c.save();c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1+d*1.4));shade(c,p.x,p.y,r*.9,u*.07,.25);
     c.beginPath();c.arc(p.x,y,r,0,TAU);c.fillStyle=col[1]+'55';c.fill();c.lineWidth=u*.11;c.strokeStyle=INK;c.stroke();c.lineWidth=u*.075;c.strokeStyle=col[1];c.stroke();c.lineWidth=u*.02;c.strokeStyle=col[0];c.beginPath();c.arc(p.x,y,r*1.04,-2.6,-.6);c.stroke();
     const n=(bad?'−':'+')+count(Math.abs(v));num(c,n,p.x,y,Math.min(u*.3,u*.8/n.length)*(hot?1.14:1));c.restore()
   }
   const coin=v=>stamp('one'+v,78,78,c=>{c.translate(0,-39);ball(c,0,0,31,31,'#7fe0ff','#1f86e6','#fff',7);const s='+'+count(v);num(c,s,0,1,s.length>4?20:s.length>3?25:31,'#0f3f86')});
   function pick(c,q,d){const p=at(q.x,d);c.globalAlpha=dim(d)*Math.max(0,Math.min(1,1.3+d));shade(c,p.x,p.y,p.u*.12,p.u*.05,.22);put(c,coin(q.v),p.x,p.y-p.u*.03+Math.sin(t*5+q.id)*p.u*.02,p.u*.32);c.globalAlpha=1}
   function bar(c,x,y,w,h,k,a='#ff8a94',b='#e0284c'){round(c,x-w/2-h*.2,y-h*.2,w+h*.4,h*1.4,h*.7);c.fillStyle=INK;c.fill();panel(c,x-w/2,y,Math.max(h,w*Math.max(0,k)),h,h*.5,a,b)}
   function grunt(c,q,d){
     const p=at(q.x,d),u=p.u,hot=t-(q.hot||-9)<.1,cold=q.slow>m.t,hop=Math.abs(Math.sin(t*(q.run?13:8)+q.id*1.7))*u*(q.big?.05:.04),f=Math.sin(t*8+q.id*1.7)>0?1:0;
     c.globalAlpha=dim(d);
     if(q.shield){put(c,imp('foe',2,f),p.x,p.y-hop,u*.62);panel(c,p.x-u*.2,p.y-u*.36-hop,u*.4,u*.3,u*.05,'#d9a066','#8f5a2a');c.lineWidth=u*.035;c.strokeStyle='#4a2a12';c.stroke();num(c,count(Math.ceil(q.hp)),p.x,p.y-u*.2-hop,u*.17)}
     else if(q.big){shade(c,p.x,p.y,u*.36,u*.12,.28);put(c,imp(cold?'cold':'giant',0,f),p.x,p.y-hop,u*(hot?1.12:1.08));bar(c,p.x,p.y-u*1.14-hop,u*.6,u*.07,q.hp/q.all);num(c,count(Math.ceil(q.hp)),p.x,p.y-u*1.24-hop,u*.24)}
     else if(q.gold){glow(c,p.x,p.y-u*.3,u*.6,'rgba(255,230,120,.8)',1);put(c,imp('gold',3,f),p.x,p.y-hop*2,u*.7);bar(c,p.x,p.y-u*.8,u*.42,u*.06,q.hp/q.all,'#fff08a','#ffb01e');star(c,p.x+u*.2*Math.sin(t*5),p.y-u*(.2+.3*((t*1.3)%1)),u*.05,'#fff',null,t*4)}
     else if(q.bomb){put(c,imp('bomb',9,f),p.x,p.y-hop,u*.54);const g=.5+.5*Math.sin(t*22+q.id);star(c,p.x+u*.085,p.y-u*.46-hop,u*(.055+.03*g),g>.5?'#fff3a0':'#ff8a2a',null,t*9)}
     else if(q.run){c.save();c.translate(p.x,p.y-u*.19-hop);c.rotate(Math.sin(t*14+q.id)*.3);put(c,imp(cold?'cold':'run',0,f),0,u*.2,u*.44);c.restore()}
     else put(c,imp(cold?'cold':'foe',q.k,f),p.x,p.y-hop,u*(hot?.55:.51));
     c.globalAlpha=1
   }
   function boss(c,q,d){
     const p=at(q.x,d),u=p.u*(q.twin?.72:1),up=joy>0?joy*joy*.32:0,hop=joy?0:Math.abs(Math.sin(t*4))*u*.08,hot=t-(q.hot||-9)<.08,mad=q.ran>m.t;
     c.save();const a=dim(d)*(joy?Math.max(0,1-Math.max(0,joy-1.2)):1);c.globalAlpha=a;shade(c,p.x,p.y,u*.72,u*.22,.3);
     put(c,imp('king',9,Math.sin(t*(mad?18:6))>0?1:0),p.x+(mad?Math.sin(t*60)*u*.02:0),p.y-hop-up*u,u*(hot?1.86:1.8)*Math.max(.35,1-up*.35));
     if(!joy){const y=p.y-u*1.86-hop;bar(c,p.x,y,u*1.1,u*.11,q.hp/q.all);num(c,count(Math.ceil(q.hp)),p.x,y-u*.14,u*.3)}
     c.restore()
   }

   // Water, bridge and rails only change with the window.
   function scene(){
     const {w,h}=L,q=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);q.width=Math.ceil(w*k);q.height=Math.ceil(h*k);const c=q.getContext('2d');c.scale(k,k);land=q;
     let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,look.sea[1]);g.addColorStop(1,look.sea[0]);c.fillStyle=g;c.fillRect(0,0,w,h);
     const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();for(const [x,d,up=0] of pts){const p=at(x,d);c.lineTo(p.x,p.y-p.u*up)}c.closePath();c.fill()};
     for(let i=0;i<34;i++)for(const s of[-1,1]){
       const p=at(s*(1.35+((i*37)%50)/22),((i*7.3)%17)-1),r=p.u*(.08+(i%4)*.025);
       if(look.field){const e=p.u*.026;for(let k=0;k<5;k++){c.fillStyle=['#fff','#ffe27a','#ffc0d8'][i%3];c.beginPath();c.arc(p.x+Math.cos(k*1.257)*e,p.y+Math.sin(k*1.257)*e*.8,e*.7,0,TAU);c.fill()}}
       else{c.strokeStyle='#ffffff'+(look.night?'30':'48');c.lineWidth=Math.max(1.2,p.u*.016);c.lineCap='round';c.beginPath();c.arc(p.x,p.y,r,Math.PI*1.15,Math.PI*1.85);c.stroke();c.beginPath();c.arc(p.x+r*1.6,p.y+r*.1,r*.7,Math.PI*1.15,Math.PI*1.85);c.stroke()}
     }
     const E=26;poly([[-1.16,-2.6],[1.16,-2.6],[1.16,E],[-1.16,E]],'#00103024');poly([[-1.1,-2.6],[1.1,-2.6],[1.1,E],[-1.1,E]],look.rail[1]);poly([[-1.03,-2.6],[1.03,-2.6],[1.03,E],[-1.03,E]],look.road);
     for(let i=-2;i<E;i++){const p=at(-1.03,i),e=at(1.03,i);c.strokeStyle=look.seam;c.lineWidth=Math.max(1,p.u*.014);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(e.x,e.y);c.stroke();poly([[-.022,i+.2],[.022,i+.2],[.022,i+.75],[-.022,i+.75]],'#ffffffe0')}
     for(const s of[-1,1]){poly([[s*.95,-2.6],[s*.975,-2.6],[s*.975,E],[s*.95,E]],'#ffffffb0');
       for(let d=E;d>=-2;d-=1){const p=at(s*1.065,d);c.fillStyle=look.rail[1];round(c,p.x-p.u*.04,p.y-p.u*.2,p.u*.08,p.u*.22,p.u*.02);c.fill();c.fillStyle=look.rail[0];round(c,p.x-p.u*.04,p.y-p.u*.24,p.u*.08,p.u*.1,p.u*.03);c.fill()}
       poly([[s*1.045,-2.6,.17],[s*1.085,-2.6,.17],[s*1.085,E,.17],[s*1.045,E,.17]],look.rail[0]);poly([[s*1.045,-2.6,.12],[s*1.06,-2.6,.12],[s*1.06,E,.12],[s*1.045,E,.12]],look.rail[1])}
   }
   // The village wall, seen from inside, with the strength of the gate on it.
   function wall(c){
     const {w,h}=L,hot=breach>0?Math.sin(t*70)*breach*7:0,y=L.wall,k=m.gate/GATE,mw=Math.max(20,L.R*.24),low=k<.35;
     c.save();c.translate(hot,0);c.fillStyle='#00000026';c.fillRect(-20,y-5,w+40,6);
     c.fillStyle='#f2d3a0';c.strokeStyle='#8a5a34';c.lineWidth=3;for(let x=w/2-Math.ceil(w/mw)*mw*.8;x<w+mw;x+=mw*1.6){round(c,x,y-mw*.34,mw,mw*.7,mw*.14);c.stroke();c.fill()}
     c.fillStyle='#8a5a34';c.fillRect(-20,y,w+40,3);panel(c,-20,y+3,w+40,h-y+10,0,'#f2d3a0','#c98f5c');
     const bh=Math.min(28,(h-y)*.5),bw=Math.min(w*.6,300),by=y+(h-y)*.5-bh/2+1,x0=w/2-bw/2;bar(c,w/2,by,bw,bh,k,low?'#ffb09a':'#ff9fc0',low?'#e0402e':'#ee4d80');
     const z=bh*(.72+(low?.1*Math.sin(t*10):0));heart(c,x0+bh*.1,by+bh*.45,z,'#fff');heart(c,x0+bh*.1,by+bh*.44,z*.78,'#ff3f6c');num(c,String(m.gate),w/2,by+bh*.54,bh*.8);c.restore()
   }
   function captain(c){
     const p=at(m.x,LEAD),u=p.u,H=u*.8*(1+flare*.22),hop=joy?Math.abs(Math.sin(t*8))*u*.2:Math.abs(Math.sin(t*7))*u*.025,y=p.y-hop,[a]=HUE[m.arm];
     c.save();c.globalAlpha=.55+.25*Math.sin(t*6);c.strokeStyle=a;c.lineWidth=u*.035;c.beginPath();c.ellipse(p.x,p.y,u*.27,u*.13,0,0,TAU);c.stroke();c.restore();shade(c,p.x,p.y,u*.2,u*.08,.28);
     if(sad)dream(c,p.x,p.y,H,{pose:'rest',step:t*4});else if(joy>.5)dream(c,p.x,y,H,{pose:'hello',step:t*8});else dream(c,p.x,y,H,{dx:(lean<-.03?-1:1)*.62,dy:-1,step:Math.abs(lean)>.02?t*16:t*7});
     // A little fire on the head, taller with every step.
     if(!sad){const k=u*(.075+m.lv*.022)*(1+flare),top=y-H*.8;for(const [dx,s,r] of[[-.55,.7,-.3],[.55,.7,.3],[0,1.1,0]]){c.save();c.translate(p.x+dx*k,top);c.rotate(r+Math.sin(t*13+dx*4)*.1);const z=k*s*(1+.1*Math.sin(t*17+dx*9));tongue(c,z*.6,z*1.35,HUE[m.arm][1]);tongue(c,z*.42,z*.95,a);tongue(c,z*.22,z*.5,'#fff');c.restore()}}
   }
   // What the soldiers shoot: a drop of blue light, brighter past an arch.
   const dart=hot=>stamp('dart'+hot,30,70,c=>{
     const g=c.createLinearGradient(0,-66,0,-4);g.addColorStop(0,'#fff');g.addColorStop(.3,hot?'#5ff2ff':'#7fd0ff');g.addColorStop(1,hot?'#1fc8ff':'#2f86ff');
     const drop=k=>{c.beginPath();c.moveTo(0,-4);c.bezierCurveTo(-4*k,-26,-9*k,-46,-9*k,-55);c.arc(0,-55,9*k,Math.PI,0);c.bezierCurveTo(9*k,-46,4*k,-26,0,-4)};
     drop(1.35);c.fillStyle=hot?'#0a7fd0':'#1b5fd0';c.fill();drop(1);c.fillStyle=g;c.fill()
   });
   function shot(c,s){
     const p=at(s.x,s.z),u=p.u,hot=s.hot?1.2:1,y=p.y-u*.2;
     if(!s.arm){mid(c,dart(s.hot?1:0),p.x,y,u*(s.hot?.4:.32));return}
     const L5=1+m.lv*.09;
     if(s.arm==='fire'||s.arm==='fan')mid(c,flame(s.arm,Math.sin(t*24+s.x*9)>0?1:0),p.x,y,u*(s.arm==='fan'?.42:.5)*L5*hot);
     else if(s.arm==='ball')mid(c,flame('ball',0),p.x,y,u*.86*L5*hot);
     else if(s.arm==='bird')mid(c,flame('bird',Math.sin(t*20)>0?1:0),p.x,y-u*.1,u*1.35*L5);
     else if(s.arm==='snow'){c.save();c.translate(p.x,y);c.rotate(t*4+s.x*9);const z=u*.1*L5*hot;flake(c,z,'#2f86cf',.46);flake(c,z,'#fff',.22);c.restore()}
     else if(s.arm==='star'){c.save();c.globalAlpha=.35;star(c,p.x,y+u*(s.back?-.22:.22),u*.17*L5,'#ffe27a',null,t*12);c.restore();star(c,p.x,y,u*.21*L5*hot,'#ffe14a','#a85f00',t*14)}
     else if(s.arm==='love'){const z=u*.1*L5*hot;heart(c,p.x,y,z*1.35,'#fff');heart(c,p.x,y,z,'#ff3f82')}
     else if(s.arm==='wind'){c.save();c.translate(p.x,y-u*.1);c.globalAlpha=.92;twister(c,u*.42*L5,t*9);c.restore()}
     else if(s.arm==='drum'){
       const a=Math.max(0,1-s.z/(SEE+1));c.save();c.globalAlpha=.35+.65*a;c.lineCap='round';
       for(const back of[.55,0])for(const [w,col] of[[.2,'#a8481a'],[.14,'#ffb44a'],[.05,'#fff6d8']]){if(back&&w>.19)continue;c.strokeStyle=col;c.lineWidth=u*w*(back?.6:1);c.beginPath();for(let i=0;i<=14;i++){const x=s.x+(i/14*2-1)*(.86-back*.3),q=at(x,s.z-back-Math.abs(i/7-1)**2*.5);c.lineTo(q.x,q.y-q.u*.12)}c.stroke()}c.restore()
     }
   }
   function ray(c){
     if(m.arm!=='beam'||!m.beam||sad||joy)return;
     const a=at(m.x,LEAD+.1),b=at(m.x,m.beam),r=(.12+m.lv*.022)*(1+.08*Math.sin(t*40)),cols=['#ff5f7f','#ffb03a','#fff07a','#6fe08a','#5fb8ff','#b98aff'];
     c.save();c.globalAlpha=.35;c.fillStyle='#fff';c.beginPath();c.moveTo(a.x-a.u*r*1.5,a.y-a.u*.2);c.lineTo(a.x+a.u*r*1.5,a.y-a.u*.2);c.lineTo(b.x+b.u*r*1.5,b.y-b.u*.2);c.lineTo(b.x-b.u*r*1.5,b.y-b.u*.2);c.fill();c.globalAlpha=.95;
     cols.forEach((q,i)=>{const l=-1+i/3,e=l+1/3;c.fillStyle=q;c.beginPath();c.moveTo(a.x+a.u*r*l,a.y-a.u*.2);c.lineTo(a.x+a.u*r*e,a.y-a.u*.2);c.lineTo(b.x+b.u*r*e,b.y-b.u*.2);c.lineTo(b.x+b.u*r*l,b.y-b.u*.2);c.fill()});
     c.fillStyle='#ffffffc0';c.beginPath();c.moveTo(a.x-a.u*r*.3,a.y-a.u*.2);c.lineTo(a.x+a.u*r*.3,a.y-a.u*.2);c.lineTo(b.x+b.u*r*.3,b.y-b.u*.2);c.lineTo(b.x-b.u*r*.3,b.y-b.u*.2);c.fill();
     if(m.beam<SEE)star(c,b.x,b.y-b.u*.2,b.u*.2*(1+.2*Math.sin(t*30)),'#fff',null,t*6);c.restore()
   }

   const spot=(q,up=0)=>{const p=at(q.t==='gate'?(q.x0+q.x1)/2:q.x||0,Math.max(-.2,q.z));return[p.x,p.y-p.u*up,p.u]};
   const paper=(x,y,u,n)=>{for(let i=0;i<n;i++)fx.add({kind:'paper',x:x+(Math.random()-.5)*u,y:y+(Math.random()-.5)*u*1.2,vx:(Math.random()-.5)*u*5,vy:-u*(1+Math.random()*3),g:u*4,life:1+Math.random()*.7,spin:(Math.random()-.5)*12,r:u*.055,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})};
   // How lucky was that: a jackpot stops the world for a moment, a dud sags.
   function fate(x,y,u,q,from){
     const v=q.op==='×'?q.v:0,s=q.none?'허탕!':q.arm?'':word(q);
     if(v>=5){boomT=1;o.hold(v>9?.35:.2);o.flash(v>9?.45:.25);o.shake(v>9?18:10);sound('power');sound('cheer',v>9?6:4);if(v>9)sound('curtain');shout(v>9?'×'+v+' 대박!!':'×'+v+' 행운!','#ffe14a',v>9?1.9:1.3);big=v>9?1.6:1.2;paper(x,y,u,v>9?56:26);fx.add({x,y,kind:'ring',color:'rgba(255,235,120,.7)',r:u*.9,life:.45});return}
     if(q.none){sound('lose');fx.say(x,y,'허탕!',u*.42,'#e6dcff','#4a2a80');return}
     if(isBad(q)){sound('invalid');o.shake(9);fx.burst(x,y,8,{color:'#ff8fa6',r:u*.05,speed:u});fx.say(x,y,s,u*.42,'#ffd0d8','#a01838');return}
     sound('bonus');big=Math.max(big,q.op==='×'?1:.7);if(q.op==='×')o.flash(.14);if(s)fx.say(x,y,s,u*.4,'#fff',q.op==='×'?'#b8620a':'#1a5fc0');fx.burst(x,y,q.op==='×'?14:8,{kind:'star',color:['#fff6b0','#9fe4ff','#ffc0dc'],r:u*.06,speed:u*1.8,up:u*.5})
   }
   const ON={
     one({o:q}){chain=chainT>0?chain+1:1;chainT=.7;sound('pop',Math.min(8,chain));const [x,y,u]=spot(q,.2);fx.burst(x,y,3,{kind:'star',color:'#c9f3ff',r:u*.05,speed:u*.9});big=Math.max(big,.35)},
     gate({o:q,from}){ghosts.push({q,t0:t});const [x,y,u]=spot(q,.45);if((q.was||q.spun)&&!(q.op==='×'&&q.v>=5))o.hold(.12);fate(x,y,u,q,from)},
     turn({o:q}){const [x,y,u]=spot(q,.36);sound('star');fx.add({x,y,kind:'ring',color:'#b9ffb0',r:u*.6,life:.35})},
     hoop({o:q,from,v,good}){const [x,y,u]=spot(q,.36);if(good){sound('bonus');big=Math.max(big,.6);fx.burst(x,y,8,{kind:'star',color:'#eaffb0',r:u*.05,speed:u*1.4})}else{sound('invalid');o.shake(8)}fx.say(x,y-u*.2,(good?'+':'−')+count(Math.abs(good?v:from-m.n)),u*.3,'#fff',good?'#1b7a36':'#b01d45')},
     arch(){sound('star')},pass({o:q}){q.passT=t},
     miss({o:q}){const [x,y,u]=spot(q,.2);fx.burst(x,y,6,{kind:'dot',color:'#fff',r:u*.08,speed:u*.9,life:.4})},
     hit({o:q,x}){q.shakeT=q.hot=t;if(puffs<12&&Math.random()<.35){puffs++;const p=at(x,Math.max(0,q.z));fx.burst(p.x,p.y-p.u*.3,1,{kind:'dot',color:'#fff',r:p.u*.05,speed:p.u*.8,life:.3})}},
     burst({x,z,r}){if(puffs>18)return;puffs+=2;const p=at(x,z);fx.add({x:p.x,y:p.y-p.u*.14,kind:'ring',color:'#ffb45a',r:p.u*r*1.2,life:.28});fx.burst(p.x,p.y-p.u*.14,4,{kind:'dot',color:['#ffe27a','#ff8a2a','#ff5a3a'],r:p.u*.09,speed:p.u*1.4,up:p.u*.3,life:.4})},
     boom({x,z,r}){const p=at(x,z);sound('mallet');o.shake(8);if(m.stones.length)falls.push({x:p.x,y:p.y,u:p.u,t0:t});fx.add({x:p.x,y:p.y-p.u*.1,kind:'ring',color:'#fff0a0',r:p.u*r*1.3,life:.4});fx.burst(p.x,p.y-p.u*.14,12,{kind:'dot',color:['#fff3a0','#ff9a2a','#ff5a3a','#6a6480'],r:p.u*.11,speed:p.u*2,up:p.u*.4,life:.5})},
     bolt({pts}){zaps.push({pts,t0:t});if(zaps.length>4)zaps.shift()},
     blaze({arm}){if(arm==='drum'){ring=1;sound('beat',1+Math.floor(Math.random()*3))}},
     arm({arm}){flare=.7;sound('gift');sound('star');shout(ARMS[arm].name+'!',HUE[arm][0],1.2);const p=at(m.x,.02);fx.add({x:p.x,y:p.y-p.u*.4,kind:'ring',color:HUE[arm][0],r:p.u*.6,life:.4});if(arm==='bird'){o.hold(.2);o.flash(.35);sound('power');paper(p.x,p.y,p.u,30)}},
     evolve({lv}){flare=1;o.flash(.2);sound('ignite');const p=at(m.x,.02);fx.say(p.x,p.y-p.u*.95,lv>=TOP?'최고 단계!':'쑥쑥!',p.u*.26,'#fff',HUE[m.arm][1]);fx.burst(p.x,p.y-p.u*.5,16,{kind:'star',color:HUE[m.arm],r:p.u*.06,speed:p.u*2.2,up:p.u*.8})},
     ice({o:q}){const [x,y,u]=spot(q,.35);sound('bolt');sound('snip');o.shake(14);fx.burst(x,y,30,{kind:'dot',color:['#fff','#bdeeff','#7fcaf5'],r:u*.08,speed:u*2.6,up:u*.8,g:u*5});shout('열렸다!','#dff6ff',.9)},
     crate({o:q,from}){const [x,y,u]=spot(q,.3);sound('gift');o.shake(6);fx.burst(x,y,12,{kind:'dot',color:q.arm?HUE[q.arm]:['#c99aff','#ffe14a','#fff'],r:u*.08,speed:u*2.4,up:u*.8,g:u*5});if(q.op||q.none)fate(x,y-u*.3,u,q,from)},
     gold({}){sound('twinkle');shout('황금 심술이다!','#ffe14a',1.2)},
     treasure({o:q,from}){const [x,y,u]=spot(q,.3);paper(x,y,u,20);if(q.op)fate(x,y,u,q,from)},
     fled(){sound('swish');fx.say(L.w/2,L.wall-20,'놓쳤다!',L.R*.18,'#fff','#8a5a00')},
     meteor(){sound('twinkle');shout('별똥별!','#fff3b0',1.2)},help(){sound('hello');shout('지원군이다!','#bfe6ff',1.2)},eve(){sound('roll');shout('운을 믿어 봐요!','#e8d0ff',1.3)},
     mercy(){flare=1;o.hold(.35);o.flash(.6);o.shake(20);sound('power');sound('beat',3);sound('cheer',5);shout('기적의 북소리!','#ffe14a',1.8);const p=at(m.x,.02);for(let i=0;i<3;i++)fx.add({x:p.x,y:p.y,kind:'ring',color:'rgba(255,225,120,.7)',r:p.u*(1+i*.7),life:.5+i*.15})},
     dash(){sound('roll');o.shake(10)},call(){sound('swish')},
     fell({o:q}){
       const p=at(q.x,Math.max(BACK,q.z)),u=p.u;
       if(q.king){o.shake(16);if(m.done?.won&&!joy){joy=.001;king=q;o.hold(.4);o.flash(.6);sound('power');sound('cheer',6);sound('curtain');shout('지켜냈다!','#ffe14a',2.4);for(let i=0;i<80;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*L.h*.3,vy:150+Math.random()*170,vx:(Math.random()-.5)*50,life:2.6+Math.random(),spin:(Math.random()-.5)*8,r:7,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})}else{sound('make');fx.burst(p.x,p.y-u*.6,20,{kind:'star',color:['#fff','#ffe58a'],r:u*.1,speed:u*2})}return}
       if(q.big){sound('make');o.shake(7);fx.burst(p.x,p.y-u*.4,12,{kind:'star',color:['#fff','#ffe58a','#cbb6f5'],r:u*.08,speed:u*1.7,up:u*.4});return}
       if(t-popT>.085){popT=t;sound('pop',1+Math.floor(Math.random()*3))}
       if(puffs<16){puffs++;fx.burst(p.x,p.y-u*.16,2,{kind:'dot',color:['#fff','#ffc8d0'],r:u*.08,speed:u*.7,up:u*.3,g:-u*.3,life:.36})}
     },
     lose({o:q}){if(t-hurtT<.09)return;hurtT=t;const p=at(Math.max(-1,Math.min(1,q.x||m.x)),.1);fx.burst(p.x,p.y-p.u*.2,3,{kind:Math.random()<.5?'star':'dot',color:['#fff','#ffd0e0','#cbb6f5'],r:p.u*.07,speed:p.u*1.5,up:p.u*.4,life:.45});if(q.big)o.shake(5);sound('swap')},
     breach({o:q}){breach=1;sound('mallet');o.shake(q.big?18:8);const p=at(q.x||0,BACK);fx.burst(p.x,L.wall,7,{kind:'dot',color:['#fff4dc','#e8c391','#c99464'],r:p.u*.05,speed:p.u*.9,up:p.u*.6,g:p.u*3})},
     sign({m:v}){shout('×'+v+' 문이 떴다!','#ffe14a',1.5);sound('title')},
     flood(){shout('총공격이다!','#ffc0cc',1.4);sound('roll');o.shake(12)},
     king(){sound('roll');o.shake(12)},
     lost(){sad=.001;o.shake(24);o.flash(.3);sound('mallet');for(let i=0;i<30;i++)fx.add({kind:'dot',x:Math.random()*L.w,y:L.wall,vx:(Math.random()-.5)*200,vy:-120-Math.random()*240,g:620,life:1,r:5+Math.random()*7,color:['#fff4dc','#e8c391','#c99464'][i%3]})}
   };

   // The army itself: everyone keeps their own place behind Dream. A big army
   // is shown by fewer, larger soldiers and the number under it.
   const crew=n=>Math.round(n<14?n-1:Math.min(46,13+7*Math.log2(n/13)));
   function crowd(dt){
     const want=crew(m.n),w=m.wide();
     while(pals.length<want){const i=pals.length,a=Math.random()*TAU;pals.push({k:(i*5+level)%8,x:m.x+Math.cos(a)*w*.3,z:-.2+Math.sin(a)*w*.2,a:Math.random()*9,q:9+Math.random()*7,s:0,wait:boomT?i*.012:0})}
     while(pals.length>want){const p=pals.pop(),b=at(p.x,p.z);if(puffs<16){puffs++;fx.burst(b.x,b.y-b.u*.15,2,{color:'#fff',r:b.u*.07,speed:b.u*.8,life:.35})}}
     const n=pals.length;
     pals.forEach((p,i)=>{
       const a=i*2.39996+.5,r=(w+.02)*Math.sqrt((i+.8)/Math.max(5,n));p.wait-=dt;
       const tx=m.x+Math.cos(a)*r,tz=-.12-w*.5+Math.sin(a)*r*.62,f=Math.min(1,dt*p.q);p.x+=(tx-p.x)*f;p.z+=(tz-p.z)*f;if(p.wait<=0)p.s+=(1-p.s)*Math.min(1,dt*11)
     })
   }
   let near=null,seenFace='';
   function tick(dt,stick,w,h){
     layout(w,h);t+=dt;puffs=Math.max(0,puffs-dt*60);
     if(stick?.x)m.to+=stick.x*2.8*dt;
     m.step(dt);for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     // The wheel of the nearest spinning door ticks as it slows down.
     near=m.items.find(q=>q.list&&q.z<4.5&&m.x>=q.x0&&m.x<q.x1);if(near){const s=near.id+word(face(near));if(s!==seenFace){seenFace=s;sound('tap')}}
     if(joy)joy+=dt;if(sad)sad+=dt;chainT-=dt;boomT=Math.max(0,boomT-dt);flare=Math.max(0,flare-dt*1.6);breach=Math.max(0,breach-dt*3);ring=Math.max(0,ring-dt*3);
     while(ghosts.length&&t-ghosts[0].t0>.3)ghosts.shift();while(zaps.length&&t-zaps[0].t0>.16)zaps.shift();while(falls.length&&t-falls[0].t0>.3)falls.shift();
     crowd(dt);fx.tick(dt);
     const gap=m.n-shown;shown=Math.abs(gap)<1?m.n:shown+gap*Math.min(1,dt*(gap>0?7:14));
     big=Math.max(0,big-dt*2.2);lean+=((m.to-m.x)-lean)*Math.min(1,dt*9);tipT=Math.max(0,tipT-dt);if(banner&&(banner.t+=dt)>banner.sec)banner=null
   }
   function draw(c,w,h){
     layout(w,h);if(!land)scene();c.drawImage(land,0,0,w,h);
     const items=[];
     for(const q of m.items){
       const d=q.z;if(d<-1.2)continue;
       if(q.t==='gate')items.push({d:d-.01,f:()=>gate(c,q,d)});else if(q.t==='one')items.push({d,f:()=>pick(c,q,d)});
       else items.push({d:d+.01,f:()=>({ice,crate:gift,arch,hoop})[q.t](c,q,d)})
     }
     for(const g of ghosts)items.push({d:0,f:()=>gate(c,g.q,0,Math.min(1,(t-g.t0)/.3))});
     for(const q of m.foes)items.push({d:q.z,f:()=>q.king?boss(c,q,q.z):grunt(c,q,q.z)});
     if(joy&&king)items.push({d:king.z,f:()=>boss(c,king,king.z)});
     for(const s of m.shots)items.push({d:s.z,f:()=>shot(c,s)});
     const small=.46-.05*Math.min(1,pals.length/40);
     pals.forEach((p,i)=>items.push({d:p.z,f(){
       const b=at(p.x,p.z),k=p.s<.02?0:p.s*(1+.35*Math.sin(Math.min(1,p.s)*Math.PI)),hop=Math.abs(Math.sin(t*8+p.a))*b.u*(joy?.16:.03);
       if(!k)return;shade(c,b.x,b.y,b.u*.12*k,b.u*.05*k,.22);
       if(joy>.5)friend(c,p.k,b.x,b.y-hop,b.u*small*1.4,{step:t*8+p.a,flip:i%2});else put(c,pal(p.k,Math.sin(t*8+p.a)>0?1:0),b.x,b.y-hop,b.u*small*k)
     }}));
     items.push({d:LEAD-.01,f:()=>captain(c)});items.push({d:LEAD+.02,f:()=>ray(c)});
     items.sort((a,b)=>b.d-a.d);for(const q of items)q.f();c.globalAlpha=1;
     for(const z of zaps){const pts=z.pts.map(([x,d])=>{const p=at(x,d);return[p.x,p.y-p.u*.22,p.u]});c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=1-(t-z.t0)/.16*.6;
       const path=[];for(let i=1;i<pts.length;i++){const [x0,y0,u]=pts[i-1],[x1,y1]=pts[i];const N=Math.max(2,Math.min(9,Math.round(Math.hypot(x1-x0,y1-y0)/u*3)));for(let k=0;k<N;k++)path.push([x0+(x1-x0)*k/N+(k?((k&1?1:-1)*.1+(Math.random()-.5)*.1)*u:0),y0+(y1-y0)*k/N+(k?(Math.random()-.5)*u*.12:0)])}path.push(pts[pts.length-1]);
       for(const [k,col] of[[.1,'#a85f00'],[.065,'#ffe34a'],[.025,'#fff']]){c.strokeStyle=col;c.lineWidth=L.R*k*(1+m.lv*.1);c.beginPath();for(const [x,y] of path)c.lineTo(x,y);c.stroke()}
       for(const [x,y,u] of pts.slice(1))star(c,x,y,u*.13,'#fffbd0',null,t*9);c.restore()}
     for(const f of falls){const k=(t-f.t0)/.3;c.save();c.globalAlpha=1-k;c.lineCap='round';for(const [e,col] of[[.2,'#ffb03a'],[.1,'#fff3b0']]){c.strokeStyle=col;c.lineWidth=f.u*e;c.beginPath();c.moveTo(f.x+f.u*2.2*(1-k*.6),f.y-f.u*3.4*(1-k*.6));c.lineTo(f.x,f.y);c.stroke()}star(c,f.x,f.y-f.u*.1,f.u*.3,'#ffe14a','#c9700a',t*8);c.restore()}
     // How many we are, under the army where it hides nobody.
     const wd=m.wide(),foot=at(m.x,-.14-wd*.5-(pals.length?(wd+.02)*.62:.05)),s=count(Math.round(shown)),z=L.R*(.19+.09*Math.min(1.4,big));
     c.font='700 '+z+'px '+pen.FONT;const tw=c.measureText(s).width+z*.9,tx=Math.max(tw/2+6,Math.min(w-tw/2-6,foot.x)),ty=Math.min(L.wall-z*.75,foot.y+z*.62);round(c,tx-tw/2,ty-z*.66,tw,z*1.32,z*.66);c.fillStyle='#fff';c.fill();panel(c,tx-tw/2+3,ty-z*.66+3,tw-6,z*1.32-6,z*.6,'#5bb8ff','#2470d0');num(c,s,tx,ty+1,z,'#123a80');
     wall(c);fx.draw(c);
     if(breach>0||m.gate<6&&!m.done){const k=Math.max(breach,m.gate<6?.35+.25*Math.sin(t*7):0),g=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,h*.75);g.addColorStop(0,'#ff305000');g.addColorStop(1,'rgba(255,48,80,'+k*.45+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     if(first&&m.t<5&&!drag?.moved){const k=Math.sin(t*2.6),x=w/2+k*L.R*.5,y=L.wall-18;c.save();c.globalAlpha=Math.min(1,5-m.t);c.strokeStyle='#ffffffd0';c.lineWidth=7;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(w/2-L.R*.5,y);c.lineTo(w/2+L.R*.5,y);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(x,y,15,0,TAU);c.fill();c.stroke();c.restore()}
     if(banner){const k=Math.min(1,banner.t*6),q=banner.t>banner.sec-.25?(banner.sec-banner.t)/.25:1,n=banner.s.length;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,L.top+(L.flat?h*.17:h*.1),Math.min(50,w/(n+1.6),h*(L.flat?.1:.085))*(k<1?.4+k*.8:1.2-Math.min(.2,(banner.t-.16)*1.6)),banner.color,INK,.26);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=L.cy-L.R*1.25;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   const down=x=>{drag={x0:x,from:m.to,moved:false}};
   function move(x){
     if(!drag||!L)return;const lim=1-m.wide()*.6;let to=drag.from+(x-drag.x0)/(L.R*.8);
     if(Math.abs(x-drag.x0)>7)drag.moved=true;if(!drag.moved)return;
     // Past the edge, turning back answers at once.
     if(Math.abs(to)>lim){to=Math.sign(to)*lim;drag.from=to;drag.x0=x}m.to=to
   }
   // A tap without a slide walks to that spot.
   const up=x=>{if(drag&&!drag.moved&&L)m.to=(x-L.w/2)/L.R;drag=null};
   const HINT=['다음 판엔 운이 다를 거예요!','선물 상자를 쏘면 공격이 바뀌어요','물음표는 대박 아니면 허탕!','빛나는 문으로 쏘면 불이 늘어요','폭탄 심술이를 먼저 쏴 봐요'];
   return {model:m,tick,draw,down,move,up,cancel(){drag=null},
     get over(){return m.done&&{...m.done,wait:m.done.won?2300:1100,title:m.done.won?'군사 '+count(m.n)+'명!':'성문이 뚫렸어요',line:m.done.won?'성문 '+m.gate+' / '+GATE:HINT[m.seed%HINT.length],pic:'worried'}},
     hud(){
       const k=m.lv,part=k>=TOP?1:(m.ember-(GROW[k-1]||0))/(GROW[k]-(GROW[k-1]||0));
       return '<span class="plFire"><i style="width:'+Math.round(100*Math.min(1,part))+'%"></i><img src="'+url(m.arm)+'" alt=""><b>'+ARMS[m.arm].name+'</b><u>'+(k+1)+'</u></span><span class="plNeed">'+Array.from({length:m.waves+1},(_,i)=>'<i class="'+(i<m.wave-1||m.flood?'on':i===m.wave-1?'now':'')+'"></i>').join('')+'</span>'
     }}
 }
 return Object.freeze({FAR,GATE,GROW,ARMS,nice,after,power,face,pilot,count,model,create})
})();
