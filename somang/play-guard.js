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
// Five lands of ten battles, each with its own weather and its own chief. The
// chief stands on the bridge and fights: what he is about to hit glows red
// first. Halfway through Dream picks one of three lucky cards, and once more
// before a chief comes.
// The record is kept under the key "road" (the first name of this game).
globalThis.PlayGuard=(()=>{
 'use strict';
 const FAR=12.4,SEE=8.4,FLY=11.5,BEAT=.16,FULL=9999999,WALK=6.2,GATE=20,BACK=-.95;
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
 // Lucky cards: [name, what it does, picture, rare].
 const CARDS={
   pals:['군사 두 배','군사 ×2','g-pal0'],might:['매운 불꽃','모든 힘 +25%','g-icon-ball'],quick:['빠른 손','더 빨리 쏘기','g-icon-fan'],twin:['쌍둥이 불','공격이 두 갈래','g-icon-star'],
   slow:['느릿느릿','심술이가 느려져요','g-icon-snow'],wall:['성문 고치기','성문 +9','shield'],luck:['네잎 클로버','좋은 운 +18%','g-box-luck'],grow:['쑥쑥 불꽃','공격 한 단계','g-icon-fire'],
   magnet:['군사 자석','멀리서도 줍기','magnet'],arm:['새 공격','무엇이 나올까요?','mystery'],star:['별똥별 밤','물결마다 별똥별','star',1],bird:['꼬마 불새','불새가 도와줘요','g-bird',1],dice:['운명의 주사위','대박 아니면 허탕','g-box-gold',1],mercy:['기적의 북','한 번 다시 일어나요','g-icon-drum',1]
 };
 const ROLL=[[30,'×',3],[18,'×',5],[9,'×',10],[3,'×',99],[24,'÷',2],[16,'+',0]];
 // Who walks in each land, who leads them, and what the chiefs can do.
 const FOES=[['g-foe0','crab','g-foe1','jelly','g-foe2'],['slime','g-foe1','g-foe2','imp','g-foe3'],['cactus','g-foe3','g-foe0','imp','g-foe4'],['ghost','bat','g-foe4','puff','g-foe1'],['drake','g-foe3','imp','g-foe4','bat']];
 const CHIEF=['seal','g-king','golem','owl','dragon'],MOVES={seal:['throw','sweep','call'],'g-king':['half','call','throw'],golem:['roll','throw','half'],owl:['gust','sweep','call'],dragon:['half','sweep','throw','call']},HURT=['cold','rock','rock','cold','fire'];
 const plan=level=>{const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1;return {land,k,boss:k===10,third:k%2?'army':'jackpot',army:nice([60,90,160,260,400][land]*(1+k*.14))}};
 function goals(level){const p=plan(level);return [p.boss?{pic:CHIEF[p.land],t:'대장 쫓아내기'}:{pic:'g-pal0',t:'성문 지키기'},{pic:'shield',t:'성문 70% 남기기'},p.third==='army'?{pic:'g-pal1',t:'군사 '+p.army+'명 모으기'}:{pic:'g-box-gold',t:'×5 대박 터뜨리기'}]}
 const sheets=level=>{const L=plan(level).land;return ['gate-folk','gate-big','pl-dream','pl-pals','pl-mobs','pl-snow','pl-kit','pl-land',...[['bay'],['storybook-wide'],['desert'],['storybook-wide'],['desert']][L],...(L===1?['tex-grass']:L===2?['tex-sand']:[]),...(L===4?['pl-bossb']:L===1?[]:['pl-bossa'])]};
 function draw(dice,list){let r=dice()*list.reduce((a,q)=>a+q[0],0);for(const q of list)if((r-=q[0])<0)return q;return list[0]}

 // ---------------------------------------------------------------- the dealer
 // Every wave is measured by the army that stands there now, but only partly:
 // `par` follows it slowly, so a lucky door is felt for a while, and so is a
 // bad one.
 function dealer(m,level,dice){
   const hard=m.hard??Math.min(1,(level-1)/44),up=1+m.rise,f=((level<4?2.3:3)+hard*2.1)*up,late=((level<4?3.8:4.6)+hard*2.6)*up,waves=m.waves,P=m.plan,mid=Math.ceil(waves/2);let gifts=0,odd=2;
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
   // What the land itself does now and then.
   const twist=[()=>zone('half','cold'),()=>add('gust',1.2,{}),()=>{const s=side();add('rock',.8,{x:s*.5,x0:s*.5-.42,x1:s*.5+.42,hp:nice(can(.9))})},()=>{m.flip=2},()=>zone('sweep','fire')];
   const zone=(how,kind)=>add('zone',1.4,{how,kind});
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
         if(wave===mid&&!gifts){gifts=1;m.deal();next=m.t+.1;deck.push(k);return}
         m.wave=++wave;if(level>2&&--odd<=0){odd=dice()<.5?2:3;twist[P.land]()}if(m.has('star'))add('meteor',1.6,{n:3+2*m.has('star')});const long=kinds[k]();if(m.twist==='gold'&&k!=='gold')add('foe',.8,{x:0,hp:nice(can(1.1)),k:3,gold:1,sp:1.15});m.waved();next=m.t+long*(1-hard*.12);last=k;m.events.push({k:'wave',n:wave,kind:k});
         if(wave>1&&dice()<.16)chance();return
       }
       // The last breath before the storm: once in a while the great door.
       if(P.boss&&gifts<2){gifts=2;m.deal();next=m.t+.1;return}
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
         arch(q,level>2&&dice()<.5?3:2,w+come-.9,turnT+1.6,P.boss?1.7:3);if(dice()<.6)arch(q,2,w+come-.6,turnT+1.2,P.boss?2.6:4.3);
         box(-q*.5,.8,w+.6,dice()<.7?{arm:arm()}:{luck:1})
       }
       // Who leads them, and what is special about it.
       const lead=turnT*.75;
       if(P.boss)add('foe',lead,{x:0,hp:Math.max(40,nice(big(8.4)*(1.9+P.land*.12))),k:5,sp:PACE.king*1.25,king:1,big:1,boss:CHIEF[P.land],hold:3.5});
       else if(level>5&&dice()<.35)for(const q of[-1,1])add('foe',lead+(q>0?1.2:0),{x:q*.5,hp:Math.max(8,nice(big(4.6))),k:5,sp:PACE.king*1.06,king:1,big:1,twin:1,way:'hop'});
       else add('foe',lead,{x:0,hp:Math.max(10,nice(big(8.4))),k:5,sp:PACE.king,king:1,big:1,way:level<3?'':dice.pick(['','hop','call','dash']),chief:level%3===0?'g-giant':'g-king'});
       arch(s,level<3?3:dice()<.3?5:3,lead+(FAR-SEE)/PACE.king+.4,99,P.boss?1.7:3);next=1e9;phase='end'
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
     for(const q of m.zones)if(x>q.x0-w*.6&&x<q.x1+w*.6)s-=q.at-m.t<1.6?2.6:1;
     for(const o of m.items)if(o.t==='rock'&&o.z<4&&x>o.x0-w*.6&&x<o.x1+w*.6)s-=1.4;
     for(const o of m.foes){
       if(o.z>SEE)continue;const near=Math.abs(o.x-x)<w*.9+(o.big?.3:.1),cost=Math.min(1,(o.king?20:o.big?5:1)/m.gate);
       if(near)s+=Math.min(1.2,o.hp/might)*.55*(1+2/(o.z+1.6))*(o.z>from?1+.3*(many-1):1)+(o.gold?1.4:0)+(o.z<1.6?cost*1.6:cost*.25)
     }
     if(!best||s>best[1]+.02)best=[x,s]
   }
   return best[0]
 }

 // ---------------------------------------------------------------- the battle
 // opt: treasures (play-gear.js), how much stronger the grumps are, a twist.
 function model(level,seed=1,skill=[0,0,0,0],opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const dice=HavenPlay.dice(level*7919+seed*104729),P=plan(level),FULLG=GATE+2*skill[0]+Math.floor(gv('oak')),START=(5+skill[3]+Math.floor(gv('horn')))/(tw==='spark'?2:1)|0;
   const m={level,seed,plan:P,t:0,x:0,to:0,n:START,most:START,rise,hard:opt.hard,twist:tw,gear:G,block:gw('clover'),lives:gw('egg'),full:FULLG,cards:{},offer:null,zones:[],gust:null,flip:0,might:(1+.07*skill[1])*(1+gv('orb')),luck:.06*skill[2]+gv('clover'),jackpot:false,met:new Set(),arm:'fire',lv:0,ember:0,heat:0,gate:FULLG,items:[],foes:[],shots:[],soon:[],stones:[],wave:0,waves:5+Math.min(3,Math.floor(level/8))+(P.boss?1:0),beat:0,odd:0,felled:0,mercy:dice()<.3,events:[],done:null,beam:0};
   const say=(k,o)=>m.events.push({k,...o});
   m.wide=()=>Math.min(.5,.11+.03*Math.sqrt(m.n));
   const grow=n=>{if(n>=m.n*4.9&&m.n>1)m.jackpot=true;m.n=n;m.most=Math.max(m.most,n)};
   const spark=Math.min(TOP,gw('orb')+(tw==='spark'?2:0));if(spark){m.lv=spark;m.ember=GROW[spark-1]}
   if(G.comet)m.cards.star=1+gw('comet');if(G.egg)m.nest=6;
   // A new wave: the treasures that speak up every time.
   m.waved=()=>{if(gw('oak'))m.gate=Math.min(m.full,m.gate+gw('oak'));if(gw('horn')){const k=Math.max(1,Math.round(m.n*.05*gw('horn')));grow(after(m.n,'+',k));say('horn',{k})}};
   m.has=k=>m.cards[k]||0;const pw=()=>power(m.n,m.lv)*m.might;
   // Good luck: now and then fate rolls twice and keeps the better one.
   const score=q=>q[1]==='×'?q[2]:q[1]==='÷'?-2:q[1]==='+'?(q[2]>0?1.5:q[2]?-1:0):q[1]==='none'?0:q[1]==='bird'?6:2;
   const fateful=list=>{const a=draw(dice,list);if(dice()>=m.luck)return a;const b=draw(dice,list);return score(b)>score(a)?b:a};
   m.deal=()=>{m.offer=dice.mix(Object.keys(CARDS).filter(k=>!(CARDS[k][3]&&dice()<.55)&&!(['twin','magnet','mercy','bird'].includes(k)&&m.has(k))&&!(k==='grow'&&m.lv>=TOP)&&!(k==='wall'&&m.gate>m.full-4)&&m.has(k)<2)).slice(0,3)};
   const deal=dealer(m,level,dice);
   function spawn(q){
     if(q.t==='sign'){say('sign',{m:q.m});return}
     if(q.t==='flood'){m.flood=1;say('flood',{});return}
     if(q.t==='eve'||q.t==='help'){say(q.t,{});return}
     if(q.t==='gust'){m.gust={dir:m.x>.1?-1:m.x<-.1?1:dice()<.5?-1:1,end:m.t+1.9};say('gust',{dir:m.gust.dir});return}
     if(q.t==='zone'){aim(q.how,q.kind,1.5);return}
     if(q.t==='meteor'){for(let i=0;i<q.n;i++)m.stones.push({at:m.t+.5+i*.26,x:null});say('meteor',{});return}
     if(tw==='hide'&&q.t==='gate'&&!q.big){q={...q,luck:1};delete q.op;delete q.list}
     if(tw==='rush'&&q.t==='foe'&&!q.king)q={...q,sp:(q.sp||PACE.foe)*1.28,hp:Math.max(.3,q.hp*.86)};
     const o={...q,id:m.id=(m.id||0)+1,z:q.z??FAR,sp:q.sp||PACE[q.t]||PACE.gate};if(o.hp)o.all=o.hp;if(q.t==='arch')say('arch',{o});
     (q.t==='foe'?m.foes:m.items).push(o);if(q.king)say('king',{o});if(q.t==='gate'&&m.flip>0){m.flip--;o.flip=4.6+dice()}if(q.gold)say('gold',{o})
   }
   // Where it will hit glows first: around the army, over half the bridge, or
   // everywhere but one third of it.
   function aim(how,kind,warn=1.35){
     const put=(x0,x1,w=0)=>m.zones.push({x0:Math.max(-1,x0),x1:Math.min(1,x1),t0:m.t,at:m.t+warn+w,kind}),x=m.x;
     if(how==='half')x<0?put(-1,-.02):put(.02,1);
     else if(how==='sweep'){const f=dice.int(0,2);[-1,-.33,.33].forEach((a,i)=>i!==f&&put(a+.01,a+.66))}
     else put(x-.36,x+.36);
     say('aim',{kind})
   }
   function bleed(p,x){const k=Math.min(m.n-1,Math.ceil(m.n*p));if(k>0)m.n-=k;say('ouch',{k,x})}
   m.choose=i=>{
     const k=m.offer?.[i];if(!k)return;m.offer=null;m.cards[k]=m.has(k)+1;const from=m.n;
     if(k==='pals')grow(after(m.n,'×',2));else if(k==='might')m.might*=1.25;else if(k==='wall'){m.full+=3;m.gate=Math.min(m.full,m.gate+9)}else if(k==='luck')m.luck+=.18;else if(k==='grow'){m.ember=Math.max(m.ember,GROW[m.lv]||0);if(m.lv<TOP)grown()}
     else if(k==='arm'){let a;do a=draw(dice,KINDS.map(k=>[ARMS[k].luck,k]))[1];while(a===m.arm);take(a)}else if(k==='mercy')m.mercy=1;else if(k==='bird'){m.nest=m.t+1.5;m.flock=1}
     else if(k==='dice'){const q={x:m.x,z:1.2},[,op,v]=fateful(ROLL);q.op=op==='+'?null:op;q.v=v;q.none=op==='+';if(q.op)grow(after(m.n,op,v));say('treasure',{o:q,from})}
     say('card',{card:k,from})
   };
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
     let [,op,v]=fateful(list);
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
     if(o.gone)return;o.gone=1;m.felled++;m.met.add(o.boss?o.boss:o.king?'g-king':o.shield?'g-shield':o.big?'g-giant':o.gold?'g-gold':o.bomb?'g-bomb':o.run?'g-run':FOES[P.land][o.k%5]);say('fell',{o});warm(o.king?0:o.big?5:1);
     if(o.bomb)boom(o.x,o.z,.8,pw()*1.1);
     if(o.gold){const q={t:'crate',x:o.x,z:o.z,gold:1};reveal(q,GOLD);const from=m.n;if(q.op)grow(after(m.n,q.op,q.v));say('treasure',{o:q,from});if(q.arm)take(q.arm)}
     if(o.king&&!m.foes.some(q=>q.king&&!q.gone)){
       m.done={won:true};m.zones.length=0;for(const q of m.foes)if(!q.gone){q.gone=1;say('fell',{o:q})}
     }
   }
   function boom(x,z,r,d){
     say('boom',{x,z,r});for(const o of m.foes)if(!o.gone&&Math.hypot(o.x-x,(o.z-z)*.8)<r+(o.king?.4:0))bite(o,o.king?d*.4:d)
   }
   // A chief cannot be blown away in one breath: he takes only so much a second,
   // and each of his three tempers counts.
   const bite=(o,d)=>{if(o.gone||o.back>m.t)return;if(o.boss){if(o.z>6)return;d=Math.min(d,o.room??0);o.room-=d}o.hp-=d;if(o.boss&&(o.rage||0)<2)o.hp=Math.max(o.hp,o.all*(o.rage?.335:.665));o.hurt=m.t;if(o.hp<=.001)fell(o)};
   function knock(o,d,x,part=1){
     if(o.gone)return;
     if(o.hp>0){o.hp-=d;say('hit',{o,x});if(o.hp<=.001)broke(o)}
     else if(o.up){const was=o.v;o.v=Math.min(o.max,o.v+o.up*part);say('hit',{o,x});if(was<0&&o.v>=0)say('turn',{o})}
   }
   const solid=o=>!o.gone&&(o.hp>0&&o.t!=='foe'||o.up);
   const through=(x,z)=>m.items.reduce((a,o)=>o.t==='arch'&&!o.gone&&o.z<z&&x>=o.x0&&x<o.x1?a*o.v:a,1);

   function shoot(dt){
     m.beat+=dt*(1+.25*m.has('quick'));if(m.beat<BEAT)return;m.beat-=BEAT;m.odd^=1;
     const k=Math.min(7,1+Math.floor(Math.sqrt(m.n)/1.9)),d=pw()*BEAT/k,w=m.wide()*.88;
     for(let i=0;i<k;i++)m.shots.push({x:m.x+(k>1?((i+(m.odd?.25:-.25))/(k-1)*2-1)*w:(m.odd?.05:-.05)),z:.15,vz:FLY,d,part:1/k,r:.14});
   }
   // Dream's own attack goes up the middle.
   function blaze(dt){
     const a=ARMS[m.arm],L=m.lv;m.heat+=dt*(1+.2*m.has('quick'));if(m.heat<a.beat)return;m.heat-=a.beat;
     const two=m.has('twin')&&m.arm!=='bolt'&&m.arm!=='beam',d=pw()*a.k*a.beat*(m.has('twin')?two?.74:1.45:1),x=m.x,put=o=>{const q={x,z:.35,vx:0,vz:FLY*.8,d,part:.6,arm:m.arm,r:.17,...o};if(!two){m.shots.push(q);return}for(const s of[-1,1])m.shots.push({...q,x:q.x+s*.17,...(q.x0!=null?{x0:q.x0+s*.3}:{}),...(q.seen?{seen:[]}:{})})};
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
     if(o.luck)reveal(o,HIDE);
     // A bad door that a four-leaf clover turns away.
     if(m.block>0&&(o.op==='÷'||o.op==='+'&&o.v<0)){m.block--;o.gone=1;o.op='+';o.v=0;say('block',{o});return}
     const v=Math.round(o.v);o.gone=1;if(o.op)grow(after(m.n,o.op,v));say('gate',{o,from,v,good:m.n>from,even:m.n===from})
   }
   m.step=(dt,to)=>{
     if(m.done||m.offer)return;
     m.t+=dt;deal();if(m.offer)return;
     if(m.gust){if(m.t>m.gust.end)m.gust=null;else m.to+=m.gust.dir*.85*dt}
     for(const q of m.zones)if(m.t>=q.at&&!q.gone){
       q.gone=1;const w=m.wide()*.45,hit=m.x>q.x0-w&&m.x<q.x1+w;say('zone',{o:q,hit});if(hit)bleed(.2,m.x);
       if(q.kind==='fire')for(const o of m.foes)if(!o.gone&&!o.king&&o.z<1.4&&o.x>q.x0&&o.x<q.x1){bite(o,pw()*.5);if(m.done)return}
     }
     if(m.zones.length)m.zones=m.zones.filter(q=>!q.gone);
     if(m.nest&&m.t>m.nest){m.nest=m.t+(m.flock?6.5:11);m.shots.push({x:(dice()-.5)*1.1,z:-.4,vx:0,vz:6,d:pw()*1.6*(1+gv('egg')),part:.6,arm:'bird',r:.42,seen:[]});say('nest',{})}if(to!=null)m.to=to;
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
       s.gone=1;if(best)boom(best[0],best[1],.75,pw()*2*(1+gv('comet')))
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
       if(o.t==='one'){if(m.has('magnet')&&o.z<3)o.x+=(m.x-o.x)*Math.min(1,dt*5);if(o.z<=.05&&o.z>-.7&&Math.abs(o.x-m.x)<.18+w){o.gone=1;grow(after(m.n,'+',o.v));say('one',{o})}}
       else if(o.t==='hoop'&&was>0&&o.z<=0){
         if(Math.abs(o.x-m.x)<.2+w*.8){const from=m.n,v=Math.round(o.v);o.gone=1;grow(after(m.n,'+',v));say('hoop',{o,from,v,good:v>=0})}
       }
       else if(o.t==='gate'&&o.flip&&o.z<=o.flip){o.flip=0;const s=o.x0<0?1:-1;o.x0+=s;o.x1+=s;o.off=-s;o.offT=m.t;if(s>0)say('swap',{o})}
       else if(o.t==='gate'&&was>0&&o.z<=0){
         if(m.x>=o.x0&&(m.x<o.x1||o.x1===1)&&!m.items.some(q=>q!==o&&q.t==='ice'&&!q.gone&&q.x0===o.x0))opened(o);
         else if(o.list||o.luck){// what it would have been
           if(o.list){const q=face(o);o.op=q.op;o.v=q.v;o.list=null}else reveal(o,HIDE)
         }
       }
       else if(o.t==='rock'&&was>.1&&o.z<=.1){o.gone=1;const hit=m.x>o.x0-w*.4&&m.x<o.x1+w*.4;say('crash',{o,hit});if(hit)bleed(.18,o.x)}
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
       if(o.boss){if(lead(o,dt))return;if(m.done)return}
       let sp=o.sp*(o.slow>m.t?.45:1)*(o.king?1:1-.14*m.has('slow'));if(o.still)sp=0;
       if(o.way==='hop')o.x+=((o.twin?Math.sign(o.x||1)*.5:0)+Math.sin(m.t*1.1+o.id)*(o.twin?.2:.42)-o.x)*Math.min(1,dt*1.6);
       if(o.way==='dash'&&o.z<6&&!o.ran&&o.hp<o.all*.6){o.ran=m.t+.9;say('dash',{o})}
       if(o.ran>m.t)sp*=3;
       if(o.way==='call'&&o.z<SEE&&m.t>(o.cry||(o.cry=m.t+1))){o.cry=m.t+3.2;say('call',{o});for(let i=0;i<4;i++)m.soon.push({t:'foe',at:m.t+.1*i,x:-.75+i*.5,z:o.z+.2,hp:Math.max(1,o.all*.012),k:1,run:1,sp:PACE.run*.8})}
       if(o.gold)o.x=Math.sin(m.t*2.1+o.id)*.72;
       if(o.run&&o.z<4)o.x+=(Math.max(-.9,Math.min(.9,o.x+Math.sin(m.t*5+o.id)*.3))-o.x)*dt;
       o.z-=sp*dt;
       if(o.z<=BACK){
         o.gone=1;if(o.gold){say('fled',{o});continue}
         m.gate=Math.max(0,m.gate-(o.king?m.full:o.big>=1?5:o.big?2:1));say('breach',{o});
         if(!m.gate){
           // Now and then the last beat of the drum turns everything around.
           if((m.mercy||m.lives>0)&&!o.king){if(m.lives>0)m.lives--;else m.mercy=0;m.gate=5;say('mercy',{});for(const q of m.foes)if(!q.gone&&q.z<5){if(q.king)q.z+=1.5;else fell(q);if(m.done)return}break}
           m.done={won:false};say('lost',{});return
         }
       }
     }
     m.items=m.items.filter(o=>!o.gone);m.foes=m.foes.filter(o=>!o.gone)
   };
   m.part=()=>Math.min(1,(m.wave-1)/m.waves*.75+(m.flood?.2:0));
   m.marks=()=>[1,+(m.gate>=m.full*.7),P.third==='army'?+(m.most>=P.army):+m.jackpot];
   // The chief of a land: he stops halfway, winds up, and hits. Twice he gets
   // angrier, is thrown back a little, and lets a gift box fall.
   function lead(o,dt){
     if(!o.til){o.til=m.t+30;o.next=m.t+3.4;o.rage=0;o.turn=dice.int(0,2)}
     o.room=Math.min(o.all*.2,(o.room??0)+o.all*.15*dt);
     const fight=o.z<=o.hold&&m.t<o.til;o.still=fight||o.back>m.t;if(o.back>m.t)o.z+=dt*1.7;
     o.x+=(Math.sin(m.t*(o.boss==='seal'?1.5:.8)+o.id)*(o.boss==='seal'?.62:.4)-o.x)*Math.min(1,dt*(o.wind>m.t?.2:1.8));
     const part=o.hp/o.all,want=Math.min(o.rage+1,part<.34?2:part<.67?1:0);
     if(want>o.rage){
       o.rage=want;o.back=m.t+.8;o.next=m.t+1;o.mv=null;say('rage',{o});
       m.soon.push({t:'crate',at:m.t+.5,z:Math.min(SEE,o.z+1),x:-Math.sign(o.x||1)*.5,x0:-Math.sign(o.x||1)*.5-.36,x1:-Math.sign(o.x||1)*.5+.36,hp:nice(pw()*.55),luck:1});
       for(let i=0;i<8;i++)m.soon.push({t:'foe',at:m.t+.3+i*.09,x:-.84+i*.24,z:o.z+1,hp:Math.max(1,o.all*.006),k:i%5,sp:PACE.foe*1.2})
     }
     if(o.mv&&m.t>=o.wind){
       const mv=o.mv,kind=HURT[P.land];o.mv=null;o.blow=m.t+.45;say('blow',{o,mv});
       if(mv==='call')for(let i=0;i<5+o.rage*2;i++)m.soon.push({t:'foe',at:m.t+.08*i,x:-.8+1.6*((i*.37)%1),z:o.z+.1,hp:Math.max(1,o.all*.006),k:1,run:1,sp:PACE.run*.85});
       else if(mv==='roll')for(const s of o.rage>1?[-.66,0,.66].filter((_,i)=>i!==dice.int(0,2)):[Math.sign(m.x||1)*.5])m.soon.push({t:'rock',at:m.t,z:o.z,x:s,x0:s-.3,x1:s+.3,hp:nice(pw()*.8),sp:2.4});
       else if(mv==='gust'){m.gust={dir:m.x>0?-1:1,end:m.t+1.7};say('gust',{dir:m.gust.dir});aim(m.x>0?'half':'half',kind,1.7)}
       else aim(mv,kind,1.35-o.rage*.12)
     }
     if(o.z<6&&!(o.back>m.t)&&!o.mv&&m.t>=o.next){const l=MOVES[o.boss];o.mv=l[o.turn++%l.length];o.wind=m.t+.75;o.next=m.t+3.1-o.rage*.4;say('wind',{o})}
     return false
   }
   return m
 }

 // ---------------------------------------------------------------- picture
 // The camera hangs high behind the army and looks down: the bridge runs
 // up to the brow of a hill with a painted land behind it, blue is ours and red is theirs.
 // Everybody here is a toy that was modelled and lit in 3D and photographed in
 // four steps of its walk; fire, smoke and wind are film strips too. Glow is
 // painted into a small canvas and laid over the picture as real light.
 const DEEP=9,INK='#1d2350',LEAD=.34;
 // Where each one is: [sheet, x, y, width, height, frames].
 const ART={
  pal0:['folk',0,0,200,200,4],pal1:['folk',800,0,200,200,4],pal2:['folk',0,200,200,200,4],pal3:['folk',800,200,200,200,4],pal4:['folk',0,400,200,200,4],pal5:['folk',800,400,200,200,4],
  pal6:['folk',0,600,200,200,4],pal7:['folk',800,600,200,200,4],foe0:['folk',0,800,200,200,4],foe1:['folk',800,800,200,200,4],foe2:['folk',0,1000,200,200,4],foe3:['folk',800,1000,200,200,4],
  foe4:['folk',0,1200,200,200,4],shield:['folk',800,1200,200,200,4],run:['folk',0,1400,200,200,4],bomb:['folk',800,1400,200,200,4],gold:['folk',0,1600,200,200,4],king:['big',0,0,540,540,4],
  giant:['big',0,540,360,360,4],'box-fire':['toys',0,0,256,256,1],'box-fan':['toys',256,0,256,256,1],'box-ball':['toys',512,0,256,256,1],'box-bolt':['toys',768,0,256,256,1],
  'box-beam':['toys',1024,0,256,256,1],'box-snow':['toys',1280,0,256,256,1],'box-drum':['toys',1536,0,256,256,1],'box-star':['toys',0,256,256,256,1],'box-love':['toys',256,256,256,256,1],
  'box-wind':['toys',512,256,256,256,1],'box-bird':['toys',768,256,256,256,1],'box-luck':['toys',1024,256,256,256,1],'box-gold':['toys',1280,256,256,256,1],'box-blue':['toys',1536,256,256,256,1],
  'icon-fire':['toys',0,512,160,160,1],'icon-fan':['toys',160,512,160,160,1],'icon-ball':['toys',320,512,160,160,1],'icon-bolt':['toys',480,512,160,160,1],'icon-beam':['toys',640,512,160,160,1],
  'icon-snow':['toys',800,512,160,160,1],'icon-drum':['toys',960,512,160,160,1],'icon-star':['toys',1120,512,160,160,1],'icon-love':['toys',1280,512,160,160,1],'icon-wind':['toys',1440,512,160,160,1],
  'icon-bird':['toys',1600,512,160,160,1],coin:['toys',0,672,160,160,1],spin:['toys',160,672,150,150,6],heart:['toys',0,832,150,150,6],bird:['toys',0,982,360,360,4],
  'hoop-bad':['toys',1440,982,256,256,1],'hoop-good':['toys',0,1342,256,256,1],ice:['toys',256,1342,480,360,1],wall:['toys',736,1342,300,470,1],flake:['toys',1036,1342,150,150,4],
  'post-blue':['toys',1636,1342,96,344,1],'post-red':['toys',0,1812,96,344,1],'post-gold':['toys',96,1812,96,344,1],'post-luck':['toys',192,1812,96,344,1],rail:['toys',288,1812,96,96,1],
  fire:['fx',0,0,96,152,8],fan:['fx',768,0,96,152,8],rose:['fx',0,152,96,152,8],poof:['fx',0,304,128,128,7],boom:['fx',0,432,160,160,10],cold:['fx',0,592,160,160,10],whirl:['fx',0,752,160,184,8],
  ring:['fx',1280,752,224,224,1],flare:['fx',0,976,224,224,1]
 };
 const SHEET=n=>'art/gate-'+n+'.webp'+HavenPlay.pen.VER,SHEETS=['folk','big','toys','fx'];
 const warm=()=>SHEETS.map(n=>HavenPlay.pen.picture(SHEET(n)));
 const LOOK=[
   {sea:[[18,92,178],[84,204,238]],road:[206,184,152],rail:['#ffffff','#7fb0dc'],air:'206,240,255',back:'bay',props:['palm','reef','mossrock','beach','reef']},
   {sea:[[70,142,62],[156,212,98]],road:[196,166,122],rail:['#fffaf0','#c79a62'],air:'240,252,214',back:'valley',field:1,props:['tulips','apple','hydra','cherry','sunflowers']},
   {sea:[[186,104,62],[255,192,112]],road:[208,160,112],rail:['#fff4e4','#d08a5c'],air:'255,232,196',back:'desert',field:1,props:['cacti','sandrock','palm','urns','agave']},
   {sea:[[18,24,78],[62,84,176]],road:[104,102,160],rail:['#ffe9a8','#6a6ab8'],air:'120,120,214',back:'night',night:1,props:['lampost','glowshroom','gfir','hydra','crystal']},
   {sea:[[118,18,14],[255,120,30]],road:[108,80,96],rail:['#ffcf8a','#9a4452'],air:'255,150,96',back:'desert',dusk:1,lava:1,props:['lavatree','ember','crystal','ember','lavatree']}
 ];
 // Every attack has its own colour, which its box, its shots and the bar share.
 const HUE={fire:['#ffb04a','#ff6a1e'],fan:['#ff8a5a','#f03a2f'],ball:['#ff9a3a','#e8501a'],bolt:['#ffe34a','#ffb01e'],beam:['#ff9ae0','#b06cf0'],snow:['#a8e6ff','#3d9fe0'],drum:['#ffcf7a','#e8862a'],star:['#ffe05a','#ffae1e'],love:['#ff9ac0','#ff4a8a'],wind:['#9ff5d8','#28b896'],bird:['#ffd27a','#ff4a6a']};
 const PALS=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
 const count=n=>n>=1e6?(n/1e4).toFixed(0)+'만':String(n).replace(/\B(?=(\d{3})+$)/g,',');

 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,star,heart}=pen;
   const m=model(level,1+Math.floor(Math.random()*9999999),o.skill,o.opt),P=m.plan,fx=o.sparks(260),look=LOOK[P.land],MATES=PALS;
   // Light, fire and smoke by the graphics card, when there is one (play-light.js).
   const air=o.light?.air(720),K=o.light?.KIND,G=()=>air?o.light:null;
   const stamps=new Map(),pals=[],zaps=[],falls=[],ghosts=[];
   let tapT=-9,streak=0,lastT=-9,growT=-9,zoom=2,t=0,L=null,drag=null,shown=m.n,big=0,banner=null,tip=first?'손가락을 좌우로 밀어요!':'',tipT=first?6:0,chain=0,chainT=0,joy=0,sad=0,land=null,boomT=0,lean=0,hurtT=0,popT=0,flare=0,breach=0,king=null,puffs=0,kick=0,ready=0,wait=0,sore=0,wind=0,over=null;
   // In three dimensions (play-siege.js), if this device can.
   const war=G()&&globalThis.PlaySiege?PlaySiege.create({m,P,at:(x,d)=>at(x,d),light:o.light,air,K,hue:HUE,fx,count,word:q=>word(q),face,text,FONT:pen.FONT,flat:()=>L.w>L.h,foes:FOES[P.land]}):null,deep=()=>war&&!war.lost&&!!G();let wasDeep=!!deep();
   // Words never run off the sides.
   const say0=fx.say.bind(fx);fx.say=(x,y,s,z=24,...q)=>{const e=Math.min(innerWidth*.48,s.length*z*.5+8);say0(L?Math.max(e,Math.min(L.w-e,x)):x,y,s,z,...q)};
   const shout=(s,color='#fff',sec=1.1)=>banner={s,color,t:0,sec};
   function layout(w,h){
     if(L&&L.w===w&&L.h===h)return;
     const flat=h<480&&w>h,top=flat?h*.2:Math.min(150,h*.172),brow=flat?9:10,s=DEEP/(DEEP+brow),cy=h*(flat?.77:.765),hy=deep()?-h*(flat?.16:.10):(top-cy*s)/(1-s);
     L={w,h,flat,top,cy,hy,brow:deep()?99:brow,R:Math.min(w*.475,(cy-hy)/DEEP/(flat?.32:.36))};L.wall=at(0,BACK+.1).y;land=null
   }
   // Screen spot of a place on the bridge, d up the road from the army.
   // Beyond the brow of the hill the road goes down again, out of sight.
   const at=(x,d)=>{const b=L.brow,s=DEEP/(DEEP+Math.max(-3,Math.min(b,d))),u=L.R*s;return{x:L.w/2+x*u,y:L.hy+(L.cy-L.hy)*s+Math.max(0,d-b)*u*.62,u}};
   const dim=d=>Math.max(0,Math.min(1,(FAR-d)*3));

   // --- toys and light
   const page=(w,h)=>{const q=document.createElement('canvas');q.width=Math.ceil(w);q.height=Math.ceil(h);return q};
   function stamp(key,w,h,draw,k=2.4){
     let q=stamps.get(key);if(q)return q;
     q=page(w*k,h*k);const g=q.getContext('2d');g.scale(k,k);g.translate(w/2,h);draw(g);stamps.set(key,q);return q
   }
   const put=(c,q,x,y,h)=>{const w=h*q.width/q.height;c.drawImage(q,x-w/2,y-h,w,h)};
   const mid=(c,q,x,y,h)=>put(c,q,x,y+h/2,h);
   // The same toy in another light: frozen, white for a blink when it is hit,
   // or a white light dyed in any colour.
   const TINT={cold:['#8fd6ff',.55],hot:['#ffffff',.55]};
   function dyed(n,col){
     const key=n+col;let q=stamps.get(key);if(q)return q;
     const a=ART[n],im=pen.picture(SHEET(a[0]));if(!im)return null;
     q=page(a[3]*a[5],a[4]);const g=q.getContext('2d'),[fill,k]=TINT[col]||[col,1];g.drawImage(im,a[1],a[2],a[3]*a[5],a[4],0,0,a[3]*a[5],a[4]);g.globalCompositeOperation='source-atop';g.globalAlpha=k;g.fillStyle=fill;g.fillRect(0,0,q.width,q.height);stamps.set(key,q);return q
   }
   // Small ones come from a half and a quarter sheet, which is far less work.
   function half(n,im,k){const key='half'+n+k;let q=stamps.get(key);if(q)return q;q=page(im.width*k,im.height*k);const g=q.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,q.width,q.height);stamps.set(key,q);return q}
   // One of the newer toys, kept as a small strip of the size it is seen in.
   function kin(c,n,f,x,y,h,{col='',flip=false,rot=0}={}){
     const a=HavenArt.at[n];if(!a)return;const px=h*zoom,z=Math.min(1,px<=64?64/a[8]:px<=128?128/a[8]:1),key='kin'+n+z+col,pitch=a[9]||a[3]+2,k=h/a[8];
     let q=stamps.get(key);
     if(!q){const im=pen.picture('art/'+a[0]+'.webp'+pen.VER);if(!im)return;q=page(pitch*a[5]*z,a[4]*z);const g=q.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,a[1],a[2],pitch*a[5],a[4],0,0,pitch*a[5]*z,a[4]*z);if(col){const [fill,v]=TINT[col]||[col,1];g.globalCompositeOperation='source-atop';g.globalAlpha=v;g.fillStyle=fill;g.fillRect(0,0,q.width,q.height)}stamps.set(key,q)}
     f=((Math.floor(f)%a[5])+a[5])%a[5];c.save();c.translate(x,y);if(rot)c.rotate(rot);if(flip)c.scale(-1,1);c.drawImage(q,f*pitch*z,0,a[3]*z,a[4]*z,-a[6]*k,-a[7]*k,a[3]*k,a[4]*k);c.restore()
   }
   function toy(c,n,f,x,y,h,foot=.89,col='',wide=1){
     const a=ART[n],w=h*a[3]/a[4]*wide;let im=col?dyed(n,col):pen.picture(SHEET(a[0])),k=1;
     if(im&&!col&&a[0]==='folk'){const z=h*zoom/a[4];if(z<=.53)im=half(a[0],im,k=z<=.265?.25:.5)}
     if(!im){if(a[0]==='fx')return;c.fillStyle=/^(pal|coin|post-blue|ice)/.test(n)?'#3f97f4':/^(box|king|giant)/.test(n)?'#8f4cf0':'#ff4a5e';c.beginPath();c.arc(x,y-h*(foot-.5),h*.25,0,TAU);c.fill();return}
     f=((Math.floor(f)%a[5])+a[5])%a[5];c.drawImage(im,((col?0:a[1])+f*a[3])*k,(col?0:a[2])*k,a[3]*k,a[4]*k,x-w/2,y-h*foot,w,h)
   }
   const halo=col=>col.length<7?halo('#'+[...col.slice(1)].map(q=>q+q).join('')):stamp('halo'+col,64,64,c=>{c.translate(0,-32);const g=c.createRadialGradient(0,0,0,0,0,32);for(const [k,a] of[[0,1],[.18,.72],[.4,.34],[.65,.11],[.85,.025],[1,0]])g.addColorStop(k,col+Math.round(a*255).toString(16).padStart(2,'0'));c.fillStyle=g;c.fillRect(-32,-32,64,64)},1);
   const dark=(c,x,y,rx,ry=rx*.4,a=.42)=>{c.globalAlpha*=a;c.drawImage(halo('#0c1030'),x-rx*1.5+rx*.22,y-ry*1.5,rx*3,ry*3);c.globalAlpha/=a};
   const cast=(c,x,y,w,a=.30)=>{c.globalAlpha*=a;c.save();c.translate(x+w*.62,y+w*.10);c.rotate(.20);c.drawImage(halo('#1a1440'),-w*1.15,-w*.30,w*2.3,w*.60);c.restore();c.globalAlpha/=a};
   // Light of this moment, painted all at once at the end.
   let lights=[],words=[];const veil=page(1,1),vc=veil.getContext('2d');
   const light=(x,y,r,col,a=1)=>{const g=G();if(g){g.lamp(x,y,r*1.7,col,Math.min(1,a)*.5);return}if((look.night||look.lava)&&lights.length<220)lights.push([x,y,r,col,a])};
   function shine(c,w,h){
     if(!lights.length)return;   // by day the shapes speak for themselves
     const W=Math.ceil(w/4),H=Math.ceil(h/4);if(veil.width!==W||veil.height!==H){veil.width=W;veil.height=H}
     vc.setTransform(1,0,0,1,0,0);vc.globalCompositeOperation='source-over';vc.globalAlpha=1;vc.clearRect(0,0,W,H);vc.setTransform(.25,0,0,.25,0,0);vc.globalCompositeOperation='lighter';
     for(const [x,y,r,col,a] of lights){vc.globalAlpha=Math.max(0,Math.min(1,a))*.62;vc.drawImage(halo(col),x-r,y-r,r*2,r*2)}
     // Only the part of the screen that has light in it is touched.
     let x0=w,y0=h,x1=0,y1=0;for(const [x,y,r] of lights){x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r)}
     lights=[];x0=Math.max(0,Math.floor(x0/4));y0=Math.max(0,Math.floor(y0/4));x1=Math.min(W,Math.ceil(x1/4));y1=Math.min(H,Math.ceil(y1/4));if(x1<=x0||y1<=y0)return;
     c.save();c.globalCompositeOperation='lighter';c.drawImage(veil,x0,y0,x1-x0,y1-y0,x0*4,y0*4,(x1-x0)*4,(y1-y0)*4);c.restore()
   }
   const num=(c,s,x,y,size,edge=INK)=>text(c,s,x,y,size,'#fff',edge,.2);
   // Numbers lie over all the light, so they can always be read.
   const label=(s,x,y,size,edge,a=1)=>words.push([s,x,Math.max(y,(L.flat?54:62)+size*.6),size,edge,a]);
   function ball(c,x,y,r,a,b){const g=c.createRadialGradient(x-r*.35,y-r*.5,r*.08,x,y,r*1.1);g.addColorStop(0,'#fff');g.addColorStop(.28,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
   const panel=(c,x,y,w,h,r,a,b)=>{const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);round(c,x,y,w,h,r);c.fillStyle=g;c.fill()};

   // Sparks, embers and splinters: streaks of light that fall and go out.
   let bits=[],shows=[],flung=[];
   function spray(x,y,n,col,speed,q={}){
     if(G()){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=speed*(.35+Math.random()*1.1),z=(q.r||4)*(.7+Math.random()*.9);air.emit({kind:q.dot?K.MOTE:K.STREAK,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-(q.up||0),g:q.g??speed*1.5,drag:1.6,life:(q.life||.45)*(.7+Math.random()*.9),s0:q.dot?z*1.5:z*.55,s1:z*.15,long:q.dot?1:9,way:!q.dot,color:Array.isArray(col)?col[i%col.length]:col,a:1,fade:3})}return}
     for(let i=0;i<n&&bits.length<280;i++){const a=Math.random()*TAU,v=speed*(.35+Math.random()*.9);bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-(q.up||0),g:q.g??speed*1.6,life:(q.life||.45)*(.6+Math.random()*.7),age:0,r:(q.r||4)*(.6+Math.random()*.8),col:Array.isArray(col)?col[i%col.length]:col,dot:q.dot})}
   }
   // Smoke that rolls up and thins out.
   const smoke=(x,y,z,n,col,o_={})=>{for(let i=0;i<n;i++)air.emit({kind:K.SMOKE,x:x+(Math.random()-.5)*z,y:y+(Math.random()-.5)*z*.5,vx:(Math.random()-.5)*z*1.6,vy:-z*(.4+Math.random()*.9),drag:1.6,life:.7+Math.random()*.7,s0:z*.34,s1:z*(.8+Math.random()*.5),rot:Math.random()*6,spin:(Math.random()-.5)*1.4,color:col,a:.42,fade:1.3,...o_})};
   function glare(n,x,y,h,sec,q){
     h*=.72;
     const col=q.col||'#ffb45a';
     if(n==='ring')air.emit({kind:K.RING,x,y,s0:h*.10,s1:h*.55,long:q.flat||1,life:sec*1.25,color:col,a:.9,fade:0});
     else if(n==='flare'){air.emit({kind:K.GLINT,x,y,s0:h*1.05,s1:h*.35,life:sec*1.3,rot:q.turn||0,color:col,a:.9,fade:2});air.emit({kind:K.GLOW,x,y,s0:h*.8,s1:h*.5,life:sec*1.5,color:col,a:.55,fade:1,lamp:h*1.5})}
     else if(n==='boom'){air.emit({kind:K.BLAST,x,y,s0:h*.56,s1:h*.64,life:sec*1.7,rot:Math.random()*6,color:'#ff8a2a',a:1,fade:0,lamp:h*1.7});if(h>L.R*.35){smoke(x,y-h*.1,h*.5,3,'#6a5a62',{age:-.16});const g=G();g&&o.kick(0,1)}}
     else if(n==='cold'){air.emit({kind:K.BLAST,x,y,s0:h*.42,s1:h*.50,life:sec*1.4,rot:Math.random()*6,color:'#5ab8ff',a:.9,fade:0,lamp:h*1.3});for(let i=0;i<5;i++){const a=i/5*TAU+Math.random(),v=h*(1.2+Math.random()*1.6);air.emit({kind:K.SHARD,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7-h*.8,g:h*5,life:sec*(1+Math.random()*.6),s0:h*.055,s1:h*.03,long:2.2,rot:a,spin:(Math.random()-.5)*14,color:'#9adfff',fade:4})}}
     else if(n==='poof'){const [a,b]=HUE[m.arm];air.emit({kind:K.BLAST,x,y,s0:h*.40,s1:h*.46,life:sec*1.35,rot:Math.random()*6,color:m.arm==='snow'?'#6ac4ff':b,a:.95,fade:0,lamp:h*1.1});air.emit({kind:K.GLINT,x,y,s0:h*.8,s1:h*.2,life:.16,rot:Math.random()*.6,color:a,a:.9})}
     else return false;return true
   }
   const show=(n,x,y,h,sec,q={})=>{if(G()&&glare(n,x,y,h,sec,q))return;if(shows.length<44)shows.push({n,x,y,h,sec,t0:t,...q})};
   const ring=(x,y,r,col,sec=.4,flat=.55)=>show('ring',x,y,r*2,sec,{col,flat,grow:1,a:.9});
   const flash=(x,y,h,col='#ffffff',sec=.16)=>show('flare',x,y,h*.5,sec,{col,fade:1,a:.85,turn:Math.random()*.8});
   // A grump that is hit for the last time flies off the bridge.
   function fling(n,f,x,y,h,col=''){if(flung.length<26&&!o.calm?.())flung.push({n,f,x,y,h,col,vx:(Math.random()-.5)*h*3.4,vy:-h*(3.2+Math.random()*2.2),spin:(Math.random()-.5)*17,t0:t})}
   function glitter(dt){
     for(const p of bits){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=1-dt*1.5}
     air?.tick(dt);war?.tick(dt);bits=bits.filter(p=>p.age<p.life);shows=shows.filter(q=>t-q.t0<q.sec);flung=flung.filter(q=>t-q.t0<.55)
   }
   function films(c,add){
     for(const q of shows){
       if(!!q.add!==add)continue;const k=(t-q.t0)/q.sec,a=ART[q.n],h=q.h*(q.grow?.18+.82*(1-(1-k)**2.4):q.fade?1-.5*k:1);
       c.save();c.translate(q.x,q.y);if(q.flat)c.scale(1,q.flat);if(q.turn)c.rotate(q.turn);c.globalAlpha=(q.a||1)*(q.grow?1-k*k:q.fade?1-k:1);toy(c,q.n,k*a[5],0,0,h,.5,q.col||'');c.restore()
     }
   }
   function glints(c){
     c.lineCap='round';
     for(const p of bits){
       const k=1-p.age/p.life;c.globalAlpha=Math.min(1,k*1.6);
       if(p.dot){if(look.night||look.lava){const r=p.r*(1.2+k*2);c.drawImage(halo(p.col),p.x-r*1.6,p.y-r*1.6,r*3.2,r*3.2);c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,p.r*.42*k,0,TAU);c.fill()}else star(c,p.x,p.y,p.r*(.6+k*.9),p.col,null)}
       else{const s=.05+.03*k;c.strokeStyle=p.col;c.lineWidth=p.r*k;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*s,p.y-p.vy*s);c.stroke();c.strokeStyle='#fff';c.lineWidth=p.r*.4*k;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*s*.5,p.y-p.vy*s*.5);c.stroke()}
     }
     c.globalAlpha=1
   }

   // The badge of an attack: its little shiny model in a glass ball.
   const badge=arm=>stamp('badge'+arm,100,100,c=>{
     c.translate(0,-50);const [a,b]=HUE[arm];c.fillStyle='#fff';c.beginPath();c.arc(0,0,48,0,TAU);c.fill();
     const g=c.createRadialGradient(-12,-20,4,0,0,46);g.addColorStop(0,'#ffffff');g.addColorStop(.45,a+'b0');g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(0,0,43,0,TAU);c.fill();
     toy(c,'icon-'+arm,0,0,2,arm==='bird'?88:74,.5);c.fillStyle='#ffffff70';c.beginPath();c.ellipse(-12,-31,17,7,-.4,0,TAU);c.fill()
   });
   const urls=new Map(),url=arm=>{if(!ready)return '';if(!urls.has(arm)){const q=page(96,96);q.getContext('2d').drawImage(badge(arm),0,0,96,96);urls.set(arm,q.toDataURL())}return urls.get(arm)};

   // --- things on the bridge
   const isBad=q=>q.op==='÷'||q.op==='+'&&q.v<0;
   const word=q=>q.op==='×'?'×'+q.v:q.op==='÷'?'÷'+q.v:(q.v<0?'−':'+')+count(Math.abs(Math.round(q.v)));
   // Two posts and a pane of light, like every door here.
   const DOOR={blue:['#8fdcff','#2f8ff0'],red:['#ffa6ae','#f0325a'],gold:['#ffeb9a','#ff9f1e'],luck:['#dcb4ff','#8a45e6'],arch:['#c8fbff','#28c4f4']};
   function pane(c,q,d,ht,kind,fade,post=kind){
     const a=at(q.x0+.05,d),b=at(q.x1-.05,d),u=a.u,x=a.x,w=b.x-a.x,y=a.y,[hi,lo]=DOOR[kind],H=u*ht;
     c.save();c.globalAlpha=fade;dark(c,x,y,u*.12);dark(c,x+w,y,u*.12);
     const g=c.createLinearGradient(0,y-H,0,y);g.addColorStop(0,hi+'e6');g.addColorStop(.5,lo+'a8');g.addColorStop(1,lo+'d8');c.fillStyle=g;c.fillRect(x,y-H,w,H);
     c.save();c.beginPath();c.rect(x,y-H,w,H);c.clip();c.globalCompositeOperation='lighter';
     // a slow gleam slides over the glass, and the foot of it burns
     const s=((t*.35+(q.id||0)*.37)%1.8-.4)*w;c.fillStyle='#ffffff30';c.beginPath();c.moveTo(x+s,y);c.lineTo(x+s+w*.16,y);c.lineTo(x+s+w*.16+H*.5,y-H);c.lineTo(x+s+H*.5,y-H);c.fill();
     const e=c.createLinearGradient(0,y-H*.4,0,y);e.addColorStop(0,lo+'00');e.addColorStop(1,hi+'90');c.fillStyle=e;c.fillRect(x,y-H*.4,w,H*.4);c.restore();
     c.fillStyle='#ffffffd0';c.fillRect(x,y-H-u*.012,w,u*.024);c.fillStyle=lo;c.fillRect(x,y-H+u*.012,w,u*.03);
     for(const p of[x,x+w])toy(c,'post-'+post,0,p,y+u*.01,(ht+.16)*u*344/281,.86);
     if(G()&&Math.random()<.45*fade)air.emit({kind:K.MOTE,x:x+Math.random()*w,y,vy:-H*(.6+Math.random()*.9),drag:.8,life:.6+Math.random()*.4,s0:u*.03,s1:u*.01,color:hi,a:fade});
     light(x+w/2,y,w*.62,lo,.42*fade);light(x+w/2,y-H*.5,Math.max(w,H)*.62,lo,.20*fade);
     return{u,x:x+w/2,y,w,H}
   }
   function gate(c,q,d,been=0){
     let fade=d<0?Math.max(0,1+d*2):dim(d);if(been)fade*=1-been;if(fade<=.01)return;
     if(q.off){const k=(m.t-q.offT)/.38;if(k<1){const e=q.off*(1-k*k*(3-2*k));q={...q,x0:q.x0+e,x1:q.x1+e}}}
     const spin=q.list,s=spin?face(q):q,great=q.big&&q.op==='×',kind=q.luck?'luck':great?'gold':isBad(s)?'red':s.op==='×'?'gold':'blue',ht=great?1.15:.68;
     const {u,x,y,w,H}=pane(c,q,d,ht*(1+been*.25),kind,fade);
     if(great){light(x,y-H*.5,u*1.5,'#ffd24a',.55*fade);if(Math.random()<.25)spray(x+(Math.random()-.5)*w,y-H*Math.random(),1,'#fff0a0',u*.5,{g:-u*.6,r:u*.03,dot:1,life:.6})}
     if(q.luck){for(let i=0;i<4;i++){const k=(t*.5+i*.25)%1;star(c,x+w*(-.38+.25*i),y-H*k,u*.05*Math.sin(k*Math.PI),'#fff',null,t*2+i)}label('?',x,y-H*.52,u*.54*(1+.07*Math.sin(t*6)),'#4a1a8a',fade)}
     else if(spin){
       // The wheel: what is in the window, and what is coming next.
       const p=q.ph+.5*Math.max(0,q.z)**1.6,f=p-Math.floor(p);label(word(s),x,y-H*.5+(f<.18?(1-f/.18)*u*.12:0),u*.4,INK,fade);
       for(const e of[-1,1]){c.fillStyle='#fff';c.beginPath();c.moveTo(x+e*w*.46,y-H*.66);c.lineTo(x+e*w*.46,y-H*.34);c.lineTo(x+e*(w*.46-u*.11),y-H*.5);c.fill()}
     }else{const s2=word(q);label(s2,x,y-H*.52,Math.min(u*(great?.62:.42),w*1.5/Math.max(2,s2.length))*(great?1+.06*Math.sin(t*8):1),kind==='gold'?'#a04e08':kind==='red'?'#8f1034':'#17408f',fade)}
     c.restore()
   }
   function arch(c,q,d){
     const age=m.t-q.at,k=Math.min(1,age*4)*Math.min(1,Math.max(0,(q.stay-age)*4));if(k<=0)return;
     const pass=t-(q.passT||-9)<.12,{u,x,y,w,H}=pane(c,q,d,.36*k,'arch',k*.95,'blue');if(pass)light(x,y-H*.5,w*.7,'#5fe8ff',.7);label('×'+q.v,x,y-u*.2,u*.32*(pass?1.12:1),'#0f5a9a',k);c.restore()
   }
   function ice(c,q,d){
     const a=at(q.x0+.06,d),b=at(q.x1-.06,d),u=a.u,w=b.x-a.x,hot=t-(q.shakeT||-9)<.1,x=a.x+w/2+(hot?Math.sin(t*90)*u*.018:0),y=a.y,H=w*360/413;
     c.save();c.globalAlpha=dim(d);dark(c,x,y,w*.56,u*.12);toy(c,'ice',0,x,y,H,.893);if(hot){c.globalAlpha*=.4;toy(c,'ice',0,x,y,H,.893,'hot');c.globalAlpha/=.4}
     light(x,y-H*.4,w*.7,'#4fb4ff',.35);const s=((t*.5)%1.6-.3)*w;c.globalAlpha*=.7;star(c,x-w/2+s,y-H*(.25+.4*((t*.37)%1)),u*.05*Math.abs(Math.sin(t*4)),'#fff',null,t);
     label(count(Math.ceil(q.hp)),x,y-H*.36,u*.4*(hot?1.12:1),'#1b4f8f',dim(d));c.restore()
   }
   // A gift box: how many shots it still needs on the front, what it holds in a
   // ball over it. Purple with a question mark: nobody knows.
   function gift(c,q,d){
     const p=at(q.x,d),u=p.u,hot=t-(q.shakeT||-9)<.1,sq=1+pen.jelly(t-(q.shakeT||-9),.13),w=u*(q.x1-q.x0)*.98,H=w*2.1/1.64,x=p.x+(hot?Math.sin(t*90)*u*.015:0),y=p.y,a=dim(d)*Math.max(0,Math.min(1,1+d)),left=q.hp/q.all;
     const n='box-'+(q.luck?'luck':q.arm||(q.op==='×'?'gold':'blue')),col=q.luck?'#a05cff':q.arm?HUE[q.arm][1]:q.op==='×'?'#ffae1e':'#3f97f4';
     c.save();c.globalAlpha=a;dark(c,x,y-u*.02,w*.62,u*.16);toy(c,n,0,x,y,H/sq,.845,'',sq*sq);if(hot){c.globalAlpha=a*.4;toy(c,n,0,x,y,H/sq,.845,'hot',sq*sq);c.globalAlpha=a}
     // What is inside shines brighter the weaker the box is.
     light(x,y-H*.50,w*(.55+.5*(1-left)),col,(.16+.5*(1-left)*(.8+.2*Math.sin(t*14)))*a);
     label(count(Math.ceil(q.hp)),x,y-H*.145,Math.min(u*.31,w*1.15/count(Math.ceil(q.hp)).length)*(hot?1.14:1),INK,a);
     const by=y-H*.70-u*.12+Math.sin(t*4+q.id)*u*.02,z=u*.46;light(x,by,z*.95,col,.5*a);
     if(q.arm)mid(c,badge(q.arm),x,by,z);
     else{const [h,l]=q.luck?['#d0a0ff','#6a2ad0']:q.op==='×'?['#ffdf6a','#f0901a']:['#7fd0ff','#2070d8'],s=q.luck?'?':word(q);c.fillStyle='#fff';c.beginPath();c.arc(x,by,z*.5,0,TAU);c.fill();ball(c,x,by,z*.45,h,l);label(s,x,by+u*.01,q.luck?u*.36*(1+.08*Math.sin(t*6)):Math.min(u*.24,u*.62/s.length),l,a)}
     c.restore()
   }
   function hoop(c,q,d){
     const p=at(q.x,d),u=p.u,v=Math.round(q.v),bad=v<0,hot=t-(q.shakeT||-9)<.12,H=u*.92*(hot?1.05:1),y=p.y-H*.365,a=dim(d)*Math.max(0,Math.min(1,1+d*1.4)),col=bad?'#ff2f52':'#3fe05a';
     c.save();c.globalAlpha=a;dark(c,p.x,p.y,u*.26,u*.08);c.fillStyle=col+'2a';c.beginPath();c.ellipse(p.x,y,H*.32,H*.28,0,0,TAU);c.fill();toy(c,bad?'hoop-bad':'hoop-good',0,p.x,p.y,H,.86);light(p.x,y,u*.5,col,.24*a);
     const n=(bad?'−':'+')+count(Math.abs(v));label(n,p.x,y,Math.min(u*.3,u*.8/n.length)*(hot?1.14:1),bad?'#8f1034':'#0f6a2c',a);c.restore()
   }
   const coin=v=>stamp('one'+v,80,80,c=>{c.translate(0,-40);toy(c,'coin',0,0,0,88,.5);const s='+'+count(v);num(c,s,0,1,s.length>4?20:s.length>3?25:32,'#0f3f86')});
   function pick(c,q,d){const p=at(q.x,d),a=dim(d)*Math.max(0,Math.min(1,1.3+d)),y=p.y-p.u*.03+Math.sin(t*5+q.id)*p.u*.02;c.globalAlpha=a;dark(c,p.x,p.y,p.u*.12,p.u*.05,.4);if(ready)put(c,coin(q.v),p.x,y,p.u*.33);light(p.x,y-p.u*.16,p.u*.26,'#4fb8ff',.34*a);c.globalAlpha=1}
   function bar(c,x,y,w,h,k,a='#ff9aa4',b='#e0284c'){
     round(c,x-w/2-h*.2,y-h*.2,w+h*.4,h*1.4,h*.7);c.fillStyle=INK;c.fill();const v=Math.max(h,w*Math.max(0,k));panel(c,x-w/2,y,v,h,h*.5,a,b);c.fillStyle='#ffffff60';round(c,x-w/2+h*.25,y+h*.14,Math.max(0,v-h*.5),h*.26,h*.13);c.fill()
   }
   function grunt(c,q,d){
     const p=at(q.x,d),u=p.u,cold=q.slow>m.t,hot=t-(q.hot||-9)<.07||m.t-(q.hurt??-9)<.05,col=hot?'hot':cold?'cold':'',step=t*(q.run?13:cold?3.5:8)+q.id*1.7,hop=Math.abs(Math.sin(step*.8))*u*.03,a=dim(d);
     c.globalAlpha=a;
     if(q.big){
       const H=u*1.32*(hot?1.03:1);dark(c,p.x,p.y,u*.34,u*.13,.5);cast(c,p.x,p.y,u*.62);toy(c,q.shield?'shield':'giant',step*.6,p.x,p.y-hop,H*(q.shield?.72:1),.89,col);
       if(q.shield)label(count(Math.ceil(q.hp)),p.x,p.y-u*.13-hop,u*.17,INK,a);else{bar(c,p.x,p.y-u*1.12-hop,u*.6,u*.07,q.hp/q.all);label(count(Math.ceil(q.hp)),p.x,p.y-u*1.23-hop,u*.24,INK,a)}
     }else if(q.gold){
       dark(c,p.x,p.y,u*.22,u*.08,.5);light(p.x,p.y-u*.3,u*.75,'#ffc83a',.75*a);toy(c,'gold',step,p.x,p.y-hop*2,u*.84,.89,hot?'hot':'');bar(c,p.x,p.y-u*.84,u*.42,u*.06,q.hp/q.all,'#fff08a','#ffb01e');
       if(Math.random()<.3)spray(p.x+(Math.random()-.5)*u*.4,p.y-u*(.1+Math.random()*.5),1,'#fff2a8',u*.3,{g:0,r:u*.03,dot:1})
     }else if(q.bomb){
       const g=.5+.5*Math.sin(t*22+q.id),H=u*.66;dark(c,p.x,p.y,u*.18,u*.07,.5);toy(c,'bomb',step,p.x,p.y-hop,H,.89,col);const sx=p.x+H*.12,sy=p.y-hop-H*.70;light(sx,sy,u*(.16+.08*g),'#ff9a2a',.9*a);c.save();c.globalCompositeOperation='lighter';toy(c,'flare',0,sx,sy,u*(.22+.1*g),.5);c.restore();
       if(Math.random()<.22)spray(sx,sy,1,'#ffd86a',u*.9,{r:u*.022,life:.25})
     }else{dark(c,p.x,p.y,u*.17,u*.065,.5);cast(c,p.x,p.y,u*.30);const n=q.shield||q.run?'':FOES[P.land][q.k%5];if(n&&!n.startsWith('g-'))kin(c,n,hot?4:step%4,p.x,p.y-hop,u*(hot?.50:.46),{col});else {const j=hot?-.17:Math.sin(step*1.6)*.045;toy(c,q.shield?'shield':q.run?'run':n.slice(2),step,p.x,p.y-hop,u*.63*(1+j),.89,col,(1-j)/(1+j))};if(q.shield)label(count(Math.ceil(q.hp)),p.x,p.y-u*.08-hop,u*.17,INK,a)}
     c.globalAlpha=1
   }
   function boss(c,q,d){
     const p=at(q.x,d),u=p.u*(q.twin?.72:1),up=joy>0?joy*joy*.32:0,hop=joy||q.boss?0:Math.abs(Math.sin(t*4))*u*.06,hot=t-(q.hot||-9)<.06,mad=q.ran>m.t||q.rage>1,wind=q.mv&&!joy,blow=q.blow>m.t,back=q.back>m.t,n=q.boss||q.chief||'g-king',a5=pen.frames(n),big_=q.boss?2.35:n==='g-giant'?1.9:2.16,H=u*big_*(hot?1.02:1);
     c.save();const a=dim(d)*(joy?Math.max(0,1-Math.max(0,joy-1.2)):1);c.globalAlpha=a;dark(c,p.x,p.y,u*.66,u*.24,.55);if(!joy)light(p.x,p.y-u*.1,u*(wind?1.7:1.3),wind||mad?'#ff3a5a':'#8a3cff',(wind?.8:mad?.5:.34)*a);
     c.translate(p.x+(mad||wind?Math.sin(t*60)*u*.018:0),p.y-hop-up*u);if(joy)c.rotate(joy*joy*2.2);else if(back)c.rotate(Math.sin(t*22)*.10);
     const k=Math.max(.35,1-up*.35)*H,f=a5>4?joy||back?6:wind?4:blow?5:(q.still?t*5:t*7)%4:t*(mad?16:7),sw=wind?1+.07*Math.sin(t*26):blow?1.12:1;c.scale(sw,2-sw);
     if(n==='g-king'||n==='g-giant')toy(c,n.slice(2),f,0,0,k*(n==='g-giant'?.92:1),.89,hot?'hot':'');else kin(c,n,f,0,0,k*.80,{col:hot?'hot':'' });
     if(n==='g-giant')kin(c,'crown',0,0,-k*.70,k*.34);
     c.restore();
     if(!joy){const y=Math.max(q.boss?L.flat?88:104:0,p.y-u*(n==='g-giant'?1.6:1.86)-hop);c.globalAlpha=a;bar(c,p.x,y,u*1.1,u*.11,q.hp/q.all);if(q.boss)for(const e of[.335,.67]){c.fillStyle='#fff';c.fillRect(p.x-u*.55+u*1.1*e-u*.008,y,u*.016,u*.11)}label(count(Math.ceil(q.hp)),p.x,y-u*.14,u*.3,INK,a);if(wind)label('!',p.x+u*.72,y+u*.02,u*(.5+.06*Math.sin(t*20)),'#b01d45',a);c.globalAlpha=1}
   }
   // What is about to be hit: the stones glow, fuller and fuller.
   const ZONE={cold:['#8fe6ff','#2f9cf0'],rock:['#ffe08a','#ff8a1e'],fire:['#ffd04a','#ff3a1e']};
   function zone(c,q){
     const k=Math.max(0,Math.min(1,(m.t-q.t0)/(q.at-q.t0))),[hi,lo]=ZONE[q.kind],A=at(q.x0+.03,1.15),B=at(q.x1-.03,1.15),C=at(q.x1-.03,-.85),D=at(q.x0+.03,-.85),blink=.5+.5*Math.sin(t*(10+k*22));
     c.save();c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.lineTo(C.x,C.y);c.lineTo(D.x,D.y);c.closePath();c.fillStyle=lo;c.globalAlpha=.26+.16*blink;c.fill();c.globalAlpha=.95;c.lineWidth=3+2*blink;c.lineJoin='round';c.strokeStyle=hi;c.stroke();c.clip();
     c.globalAlpha=.55;c.fillStyle=hi;const y=D.y+(A.y-D.y)*k;c.fillRect(0,y,L.w,L.h);c.globalAlpha=.30;c.fillStyle='#fff';for(let i=-3;i<12;i++){const x=D.x+(i+(t*1.6)%1)*34;c.beginPath();c.moveTo(x,D.y);c.lineTo(x+13,D.y);c.lineTo(x+53,A.y);c.lineTo(x+40,A.y);c.fill()}
     c.restore();const mx=(A.x+B.x+C.x+D.x)/4,my=(A.y+D.y)/2;if(G()){const W=(C.x-D.x)*.5;G().put(K.SIGIL,mx,my,W,W*.44,0,.2+.3*k,hi,.9,q.t0);if(Math.random()<.6)air.emit({kind:K.MOTE,x:D.x+(C.x-D.x)*Math.random(),y:D.y,vy:-60-Math.random()*90,life:.6,s0:4,s1:1,color:hi})}light(mx,my,(C.x-D.x)*.7,lo,.3+.3*k)
     label('!',mx,my,Math.min(54,(C.x-D.x)*.5)*(1+.12*blink),q.kind==='cold'?'#1c5fa8':'#a01d1d',.9)
   }
   function boulder(c,q,d){
     const p=at(q.x,d),u=p.u,w=u*(q.x1-q.x0),hot=t-(q.shakeT||-9)<.08;c.globalAlpha=dim(d);dark(c,p.x,p.y,w*.5,w*.2,.6);
     c.save();c.translate(p.x+(hot?Math.sin(t*80)*u*.02:0),p.y-w*.42-Math.abs(Math.sin(t*9+q.id))*u*.05);c.rotate(Math.sin(t*9+q.id)*.16);const g=c.createRadialGradient(-w*.16,-w*.2,w*.04,0,0,w*.5);g.addColorStop(0,hot?'#fff':'#ffe6cc');g.addColorStop(.5,'#c98f6a');g.addColorStop(1,'#6f4334');c.fillStyle=g;c.beginPath();c.arc(0,0,w*.46,0,TAU);c.fill();
     const e=(t*2.6+q.id)%1;for(const o of[0,.5]){const y=((e+o)%1-.5)*w*.86,r=Math.sqrt(Math.max(0,.2-(y/w)**2))*w;c.strokeStyle='#5a332860';c.lineWidth=w*.05;c.lineCap='round';c.beginPath();c.moveTo(-r*.7,y);c.quadraticCurveTo(0,y+w*.07,r*.7,y);c.stroke()}
     c.fillStyle='#3a1f18';for(const e of[-1,1]){c.beginPath();c.arc(e*w*.14,-w*.02,w*.05,0,TAU);c.fill();c.strokeStyle='#3a1f18';c.lineWidth=w*.045;c.beginPath();c.moveTo(e*w*.24,-w*.16);c.lineTo(e*w*.08,-w*.10);c.stroke()}c.restore();
     label(count(Math.ceil(q.hp)),p.x,p.y-w*1.0,u*.22,'#5a2c1a',dim(d));if(Math.random()<.4)spray(p.x+(Math.random()-.5)*w,p.y,1,'#ffe0c0',u*.8,{r:u*.04,up:u*.4,life:.4});c.globalAlpha=1
   }

   // Water or meadow, the road and its rails: worked out dot by dot, once.
   function scene(){
     const {w,h}=L,k=Math.min(2,devicePixelRatio||1),z=w*h>5e5?1.2:.9,W=Math.ceil(w/z),H=Math.ceil(h/z),low=page(W,H),lc=low.getContext('2d'),im=lc.createImageData(W,H),px=im.data;
     const tab=new Float32Array(4096);let a=7;for(let i=0;i<4096;i++){a=(a*16807)%2147483647;tab[i]=a/2147483647}
     const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(p,r)=>tab[((p&63)+((r&63)<<6))&4095];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
     const step=(p,q,x)=>{x=Math.max(0,Math.min(1,(x-p)/(q-p)));return x*x*(3-2*x)},[deep,pale]=look.sea,road=look.road,air=look.air.split(',').map(Number),SOIL=look.field?PlayDepth.dots(pen,P.land===2?'sand':'grass',512):null,out=[0,0,0];
     // one dot of a tile at (x,y); from far away only its mean colour is left
     const dot=(T,x,y,k)=>{const S=T.size,i=(((x-Math.floor(x))*S|0)+((y-Math.floor(y))*S|0)*S)*4;for(let j=0;j<3;j++)out[j]=T.d[i+j]+(T.mean[j]-T.d[i+j])*k;return out};
     // The brow of the hill sinks a little to both sides.
     const brow=x=>L.top+Math.max(0,Math.abs(x-w/2)/w-.27)**2*h*.16;
     for(let j=Math.max(0,Math.floor((L.top-2)/z));j<H;j++){
       const Y=(j+.5)*z,s=(Y-L.hy)/(L.cy-L.hy),d=Math.max(-3,DEEP/s-DEEP),u=L.R*s,far=step(2,11,d);
       for(let i=0;i<W;i++){
         const X=((i+.5)*z-w/2)/u,ax=Math.abs(X);let r,g,b;
         if(ax<1.06){
           // Smooth and pale, so that whoever walks here is seen at once.
           const q=.96+noise(X*2.2+40,d*1.6)*.06+noise(X*26,d*26)*.025-step(.80,1.05,ax)*.13+step(.75,0,ax)*.035;r=road[0]*q;g=road[1]*q;b=road[2]*q
         }else if(SOIL){
           const n=noise(X*1.1,d*.9),v=dot(SOIL,X*.55,-d*.55,Math.min(1,.18+far*1.2)),q=(P.land===2?1.0:1.08)+n*.22;r=v[0]*q*(P.land===2?1.03:1.06);g=v[1]*q*(P.land===2?.93:1.06);b=v[2]*q*(P.land===2?.80:.84)
         }else if(look.field){
           const n=noise(X*1.5,d*1.3),q=.3+.6*n;r=deep[0]+(pale[0]-deep[0])*q;g=deep[1]+(pale[1]-deep[1])*q;b=deep[2]+(pale[2]-deep[2])*q
         }else{
           // Two nets of light on the water, one over the other.
           const wx=noise(X*1.7+9,d*1.4)*1.5,wy=noise(X*1.7+31,d*1.4+17)*1.5,n1=1-Math.abs(noise(X*2.6+wx,d*2.2+wy)*2-1),n2=1-Math.abs(noise(X*4.1-wy+50,d*3.4+wx)*2-1),c=Math.pow(n1*n2,3.2),q=Math.min(1,.26+.5*noise(X*.8,d*.6)+.3*far+.25*n1);
           r=deep[0]+(pale[0]-deep[0])*q;g=deep[1]+(pale[1]-deep[1])*q;b=deep[2]+(pale[2]-deep[2])*q;const l=c*(look.night?.38:look.lava?.95:.72);r+=(255-r)*l;g+=((look.lava?214:255)-g)*l;b+=((look.lava?90:255)-b)*l
         }
         // The bridge throws its shadow to the right.
         if(ax>=1.06){const sh=1-.36*(X>0?step(1.6,1.08,X):step(1.18,1.08,ax));r*=sh;g*=sh;b*=sh}
         const f=far*(ax<1.06?.22:.36);r+=(air[0]-r)*f;g+=(air[1]-g)*f;b+=(air[2]-b)*f;
         const o4=(j*W+i)*4;px[o4]=r;px[o4+1]=g;px[o4+2]=b;px[o4+3]=255*Math.max(0,Math.min(1,(Y-brow((i+.5)*z))/z+.5))
       }
     }
     lc.putImageData(im,0,0);const q=page(w*k,h*k),c=q.getContext('2d');c.scale(k,k);c.imageSmoothingQuality='high';
     // Behind the brow: a painted land, a little veiled by the air.
     const S=L.top+Math.min(40,h*.05);PlayDepth.scene(pen,c,look.back,w,L.flat?S+w*(look.sink||.15):S);
     if(look.dusk){c.globalCompositeOperation='multiply';let v=c.createLinearGradient(0,0,0,S);v.addColorStop(0,'#8a3a6a');v.addColorStop(1,'#ff9a5a');c.fillStyle=v;c.fillRect(0,0,w,S);c.globalCompositeOperation='source-over'}
     {const v=c.createLinearGradient(0,S*.35,0,S);v.addColorStop(0,'rgba('+look.air+',0)');v.addColorStop(1,'rgba('+look.air+',.75)');c.fillStyle=v;c.fillRect(0,0,w,S)}
     c.drawImage(low,0,0,W*z,H*z);land=q;
     const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();for(const [x,d,up=0] of pts){const p=at(x,d);c.lineTo(p.x,p.y-p.u*up)}c.closePath();c.fill()},E=L.brow,D=PlayDepth.dice(level+5);
     // Flat stones laid in rows, hardly darker than the road between them.
     const slab=(x0,x1,d0,d1,col,lip)=>{const g=.014,A=at(x0+g,d1-g),B=at(x1-g,d1-g),C=at(x1-g,d0+g),F=at(x0+g,d0+g),e=.2,pt=(p,q,t)=>[p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t],Q=[A,B,C,F],path=dy=>{c.beginPath();for(let i=0;i<4;i++){const p=Q[(i+3)%4],m=Q[i],n=Q[(i+1)%4],a=pt(m,p,e),b=pt(m,n,e);c.lineTo(a[0],a[1]+dy);c.quadraticCurveTo(m.x,m.y+dy,b[0],b[1]+dy)}c.closePath()};
       c.fillStyle=lip;path(C.u*.014);c.fill();c.fillStyle=col;path(0);c.fill()};
     const hex=v=>'rgb('+v.map(x=>Math.round(Math.max(0,Math.min(255,x)))).join()+')',shadeOf=k=>hex(road.map((x,i)=>x*k)),mixAir=(k,d)=>{const f=step(2,11,d)*.22;return hex(road.map((x,i)=>x*k+(air[i]-x*k)*f))};
     for(let row=-3;row<E/.8;row++){
       const d0=row*.8,d1=Math.min(E,d0+.8);if(d1-d0<.3)continue;const cut=[-1];let x=-1+.30+D()*.22;while(x<.72){cut.push(x);x+=.34+D()*.26}cut.push(1);
       for(let i=0;i+1<cut.length;i++){const m=Math.abs(cut[i]+cut[i+1])/2,k=1.0+(D()-.5)*.035-.05*step(.5,1,m);slab(cut[i],cut[i+1],d0,d1,mixAir(k+.015,d0),mixAir(k*(look.night||look.lava?.86:.915),d0))}
     }
     // Small things on the ground: tufts and flowers, shells and pebbles.
     if(look.field)for(let i=0;i<230;i++){const d=E-.2-i/230*(E+2.2),X=(D()<.5?-1:1)*(1.16+D()*2.2),p=at(X,d);if(p.x<-20||p.x>w+20)continue;const r=p.u*(.05+D()*.05);
       if(P.land===1){if(i%4)PlayDepth.tuft(c,p.x,p.y,r*1.5,['#7ccb52','#4fa53f','#b9ec84'],D);else{const col=['#ffffff','#ffd9ea','#ffe98a','#d9d0ff'][i%16>>2],n=1+Math.floor(D()*3);for(let e=0;e<n;e++)PlayDepth.bloom(c,p.x+(D()-.5)*r*5,p.y+(D()-.5)*r*2,r*.42,col)}}
       else if(i%3)PlayDepth.stone(c,p.x,p.y,r*(.4+D()*.6),r*(.26+D()*.3),'#fff0d4','#e8bd8a','#b9834e');else PlayDepth.tuft(c,p.x,p.y,r*1.1,['#c9b45a','#a08a3e','#e8d88a'],D)}
     for(const s of[-1,1]){
       
       // the kerb: its inner side, its top, and the shadow of the rail on the road
       poly([[s*1.0,-2.6],[s*1.02,-2.6,.05],[s*1.02,E,.05],[s*1.0,E]],s<0?look.rail[0]+'b0':'#00000048');poly([[s*1.02,-2.6,.05],[s*1.13,-2.6,.05],[s*1.13,E,.05],[s*1.02,E,.05]],look.rail[1]);poly([[s*1.02,-2.6,.05],[s*1.035,-2.6,.05],[s*1.035,E,.05],[s*1.02,E,.05]],'#ffffff70');
       if(s<0)poly([[-.99,-2.6],[-.90,-2.6],[-.90,E],[-.99,E]],'#10143a26');
       poly([[s*1.045,-2.6,.13],[s*1.085,-2.6,.13],[s*1.085,E,.13],[s*1.045,E,.13]],look.rail[1]);
       poly([[s*1.045,-2.6,.245],[s*1.085,-2.6,.245],[s*1.085,E,.245],[s*1.045,E,.245]],look.rail[0]);poly([[s*1.045,-2.6,.215],[s*1.085,-2.6,.215],[s*1.085,-2.6,.245],[s*1.085,E,.245],[s*1.045,E,.245],[s*1.045,E,.215]],look.rail[1])
       for(let d=E;d>=-2;d-=1){const p=at(s*1.065,d);dark(c,p.x+p.u*.03,p.y-p.u*.05,p.u*.07,p.u*.03,.5);toy(c,'rail',0,p.x,p.y-p.u*.05,p.u*.54,.83)}
     }
     // Little flags between the posts, and their shade on the road; a lamp on every fourth post.
     const FLAG=['#ff7f9c','#ffd23c','#6fcaff','#9be05f','#c29bff'];
     for(let d=E;d>=-2;d--)for(const s of[-1,1]){
       if(d%2===0)for(let i=0;i<3;i++){const f=(i+.7)/3.4,q=at(s*1.065,d+f),sag=.40-Math.sin(f*Math.PI)*.09,u=q.u,b=u*.044,y=q.y-u*sag;if(u<24)continue;
         const col=FLAG[(d+i+80)%5];c.fillStyle=PlayDepth.mix(col,'#4a1a5a',.38);c.beginPath();c.moveTo(q.x-b,y);c.lineTo(q.x+b,y);c.lineTo(q.x-s*b*.1,y+b*2.3);c.fill();c.fillStyle=col;c.beginPath();c.moveTo(q.x-b,y);c.lineTo(q.x+b*.35,y);c.lineTo(q.x-s*b*.1,y+b*2.2);c.fill();c.fillStyle='#ffffff90';c.fillRect(q.x-b,y,b*2,Math.max(1,b*.28))}
       c.strokeStyle='#ffffffc0';c.lineWidth=Math.max(1,at(1,d).u*.012);c.beginPath();for(let i=0;i<=8;i++){const f=i/8,q=at(s*1.065,d+f);c.lineTo(q.x,q.y-q.u*(.41-Math.sin(f*Math.PI)*.09))}c.stroke()
     }
     for(let d=E-(E%4);d>=0;d-=4)for(const s of[-1,1]){const p=at(s*1.065,d+.02),u=p.u;c.fillStyle='#5a4a78';c.fillRect(p.x-u*.012,p.y-u*.86,u*.024,u*.46);PlayDepth.ball(c,p.x,p.y-u*.90,u*.062,'#ffffff','#ffe89a','#f0a02e');c.fillStyle='#5a4a78';c.beginPath();c.ellipse(p.x,p.y-u*.962,u*.05,u*.018,0,0,TAU);c.fill();
       pen.lit(c,()=>{const k=look.night||look.lava?1:.55;pen.light(c,p.x,p.y-u*.90,u*.34,'255,216,120',.8*k);const g=at(s*.72,d-.1);pen.light(c,g.x,g.y,g.u*.62,'255,206,110',.36*k,g.u*.24)})}
     // Whatever stands beside the bridge, the far ones first.
     const TALL={palm:1.5,beach:1.25,apple:1.5,cherry:1.5,gfir:1.5,cacti:1.15,lavatree:1.25,lampost:1.25,crystal:1.0,sunflowers:1.0},ISLE=/palm|beach|reef|ember/;
     for(let i=25;i>=0;i--){const n=look.props[(i*7+level)%5],s=i%2?1:-1,tall=(TALL[n]||.84),x=s*(1.32+tall*.16+((i*37)%50)/40),d=-1+i*.44,p=at(x,d);if(d>E-.1||p.x<-p.u*.8||p.x>w+p.u*.8)continue;
       if(look.field)dark(c,p.x+p.u*.04,p.y,p.u*tall*.34,p.u*tall*.12,.42);
       else{const R=p.u*tall*(ISLE.test(n)?.30:.26),low=look.lava?'#ffd06a':'#ffffff';for(const [k,a] of[[1.5,'38'],[1.24,'88']]){c.strokeStyle=low+a;c.lineWidth=Math.max(1,p.u*.016);c.beginPath();c.ellipse(p.x,p.y+p.u*.01,R*k,R*k*.44,0,0,TAU);c.stroke()}
         if(!ISLE.test(n)){const top=look.lava?'#5a3a48':look.night?'#5f8a6e':'#8fbf6a';c.fillStyle=look.lava?'#2c1824':'#6e5a4a';c.beginPath();c.ellipse(p.x,p.y+R*.18,R*1.05,R*.48,0,0,TAU);c.fill();c.fillStyle=PlayDepth.mix(top,'#ffffff',.18);c.beginPath();c.ellipse(p.x,p.y,R*1.05,R*.44,0,0,TAU);c.fill();c.fillStyle=top;c.beginPath();c.ellipse(p.x,p.y+R*.03,R*1.0,R*.41,0,0,TAU);c.fill()}}
       c.save();pen.toy(c,n,0,p.x,p.y+p.u*.03,p.u*tall*.95,{flip:i%3===0});if(/lampost|glowshroom|crystal|ember/.test(n)&&(look.night||look.lava))pen.lit(c,()=>pen.light(c,p.x+(n==='lampost'?(i%3===0?-1:1)*p.u*.2:0),p.y-p.u*tall*(n==='lampost'?.64:.3),p.u*tall*.5,n==='lampost'?'255,205,110':n==='ember'?'255,120,40':'170,130,255',.55));c.restore();
       // sand blown up against its foot
       if(P.land===2&&!SOIL){const R=p.u*tall*(n==='tent'?.46:.34),D=(k,dy,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(p.x-R*k,p.y+R*.13+dy);c.bezierCurveTo(p.x-R*.8*k,p.y-R*.02+dy,p.x-R*.4,p.y-R*.12+dy,p.x,p.y-R*.05+dy);c.bezierCurveTo(p.x+R*.4,p.y-R*.14+dy,p.x+R*.8*k,p.y-R*.02+dy,p.x+R*k,p.y+R*.13+dy);c.bezierCurveTo(p.x+R*.7,p.y+R*.27+dy,p.x-R*.7,p.y+R*.27+dy,p.x-R*k,p.y+R*.13+dy);c.fill()};
         D(1.2,R*.05,'rgba(110,56,28,.28)');const g=c.createLinearGradient(0,p.y-R*.12,0,p.y+R*.26);g.addColorStop(0,'#f0bd80');g.addColorStop(1,'#c98a52');D(1.12,0,g)}}
     // Air over the brow of the hill, and corners that fall a little into shade.
     let g=c.createLinearGradient(0,L.top-h*.05,0,L.top+h*.14);g.addColorStop(0,'rgba('+look.air+',0)');g.addColorStop(.3,'rgba('+look.air+',.34)');g.addColorStop(1,'rgba('+look.air+',0)');c.fillStyle=g;c.fillRect(0,L.top-h*.05,w,h*.2);
     g=c.createRadialGradient(w/2,h*.55,Math.min(w,h)*.55,w/2,h*.55,Math.hypot(w,h)*.62);g.addColorStop(0,'#0a0e3000');g.addColorStop(1,'#0a0e3038');c.fillStyle=g;c.fillRect(0,0,w,h)
   }
   function above(c){
     if(o.calm?.())return;const {w,h}=L;
     for(let i=0;i<2;i++){const k=(t*.022+i*.52)%1,x=(k*1.9-.45)*w,y=h*(.30+i*.26)-k*h*.12,r=Math.min(w,460)*(.44+i*.12);c.globalAlpha=look.night?.16:.20;c.drawImage(halo('#0c1440'),x-r,y-r*.42,r*2,r*.84)}
     c.globalAlpha=1
   }
   function birds(c){
     if(o.calm?.())return;const {w,h}=L,wing=k=>stamp('gull'+k,72,44,c=>{c.translate(0,-22);const y=[-13,-6,2,8][k];for(const s of[-1,1]){const g=c.createLinearGradient(0,0,s*32,y);g.addColorStop(0,'#ffffff');g.addColorStop(1,look.lava||look.night?'#b9a6e8':'#c3d6f2');c.fillStyle=g;c.beginPath();c.moveTo(0,-4);c.quadraticCurveTo(s*14,y*.9-7,s*33,y);c.quadraticCurveTo(s*14,y*.6+5,0,6);c.fill()}PlayDepth.ball(c,0,1,7,'#ffffff','#ffffff','#c3d0ea');c.fillStyle='#ffb03a';c.beginPath();c.moveTo(5,0);c.lineTo(12,2);c.lineTo(5,4);c.fill()},2);
     for(let i=0;i<3;i++){const k=((t+i*2.1)*.055+i*.04)%1.6;if(k>1)continue;const x=(k*1.3-.15)*w,y=h*(.20+i*.05)+Math.sin(k*7+i)*h*.02+k*h*.06,f=Math.abs(((t*2.6+i*.7)%2)-1)*3.99|0,s=Math.min(1,w/420)*(30-i*4);c.globalAlpha=.20;c.fillStyle='#10143a';c.beginPath();c.ellipse(x-w*.06,y+h*.10,s*.55,s*.14,0,0,TAU);c.fill();c.globalAlpha=1;mid(c,wing(Math.min(3,f)),x,y,s)}
   }
   function ripples(c){
     c.save();c.globalCompositeOperation='lighter';const col=look.field?'#fff3a0':look.night?'#8fb4ff':look.lava?'#ffb03a':'#ffffff';
     for(let i=0;i<26;i++){const s=i%2?1:-1,k=(t*(.16+(i%5)*.03)+i*.37)%1,p=at(s*(1.28+((i*37)%40)/26)+Math.sin(t*.5+i)*.04,((i*5.3)%12)-1-k*.5);if(p.x<-20||p.x>L.w+20)continue;c.globalAlpha=Math.sin(k*Math.PI)*.8;const r=p.u*(look.field?.05:.10);c.drawImage(halo(col),p.x-r,p.y-r*(look.field?1:.34),r*2,r*(look.field?2:.68))}
     c.restore()
   }
   // The village wall, seen from inside, with the strength of the gate on it.
   function wall(c){
     const {w,h}=L,hot=breach>0?Math.sin(t*70)*breach*7:0,y=L.wall,k=m.gate/m.full,low=k<.35,pw=Math.max(48,L.R*.40,(h-y)*.88),z=pw/300;
     c.save();c.translate(hot,0);const g=c.createLinearGradient(0,y-pw*.5,0,y-pw*.1);g.addColorStop(0,'#0a0e3000');g.addColorStop(1,'#0a0e3050');c.fillStyle=g;c.fillRect(-20,y-pw*.5,w+40,pw*.62);
     if(ready){const a=ART.wall,im=pen.picture(SHEET(a[0]));if(im)for(let x=w/2-Math.ceil(w/2/pw+.5)*pw;x<w+pw;x+=pw)c.drawImage(im,a[1],a[2],a[3],a[4],x,y-118*z,pw+.6,a[4]*z)}
     if(ready)for(const sd of[-1,1]){
       const z2=Math.max(.7,Math.min(1.1,w/420)),X=sd<0?0:w,q=stamp('keep'+sd,84,150,c=>{const w0=33,B=(y,h,a,b,f)=>{const g=c.createLinearGradient(-w0,0,w0,0);g.addColorStop(0,f?b:a);g.addColorStop(.7,f?a:b);g.addColorStop(1,PlayDepth.mix(b,'#4a200a',.35));c.fillStyle=g;c.fillRect(-w0,y,w0*2,h)};
         B(-112,112,'#f0cf98','#c9935a',0);for(let r=0;r<8;r++)for(let i=-2;i<3;i++){const x=i*17+(r%2?8:0),y=-108+r*14;c.fillStyle=(r*3+i+9)%4?'#ffffff16':'#6a30102a';round(c,x-7.6,y,15,12,3);c.fill();c.fillStyle='#6a301030';c.fillRect(x-7.6,y+11,15,1.6)}
         c.fillStyle='#4a200a50';c.fillRect(-w0,-112,w0*2,8);const g=c.createLinearGradient(0,-126,0,-110);g.addColorStop(0,'#fff0cc');g.addColorStop(1,'#d0a064');c.fillStyle=g;round(c,-39,-126,78,16,4);c.fill();
         for(const x of[-31,-10.5,10,31]){const g=c.createLinearGradient(0,-144,0,-124);g.addColorStop(0,'#fff6de');g.addColorStop(1,'#d8ac70');c.fillStyle='#8a5426';round(c,x-7,-142,15,20,3);c.fill();c.fillStyle=g;round(c,x-8,-144,15,20,3);c.fill()}
         const bx=sd<0?9:-9;c.fillStyle='#4a200a40';c.fillRect(bx-9,-96,22,52);const k=c.createLinearGradient(bx-10,0,bx+10,0);k.addColorStop(0,'#5fb0f4');k.addColorStop(1,'#2a6cc4');c.fillStyle=k;c.beginPath();c.moveTo(bx-10,-100);c.lineTo(bx+10,-100);c.lineTo(bx+10,-52);c.lineTo(bx,-60);c.lineTo(bx-10,-52);c.fill();c.fillStyle='#ffd84a';c.fillRect(bx-12,-102,24,4);star(c,bx,-80,7,'#ffe27a','#d9921a')},2);
       put(c,q,X,y+104*z2,150*z2);const fx0=X-sd*4*z2,fy=y-34*z2;c.fillStyle='#5a3418';c.fillRect(fx0-7*z2,fy-3,14*z2,6*z2);if(G())G().put(K.FLAME,fx0,fy-26*z2,17*z2,30*z2,0,.8,'#ff7a22',1,sd+4);else pen.fire(c,fx0,fy,9*z2,t+sd,1);light(fx0,fy-10*z2,64*z2,'#ffb04a',.62+.10*Math.sin(t*13+sd))
     }
     const e=c.createLinearGradient(0,y,0,h);e.addColorStop(0,'#5a2c1000');e.addColorStop(1,'#5a2c1090');c.fillStyle=e;c.fillRect(-20,y+4,w+40,h-y+10);
     const bh=Math.min(28,(h-y)*.5),bw=Math.min(w*.6,300),by=y+(h-y)*.5-bh/2+1,x0=w/2-bw/2;bar(c,w/2,by,bw,bh,k,low?'#ffb09a':'#ff9fc0',low?'#e0402e':'#ee4d80');
     const s=bh*(1.9+(low?.25*Math.sin(t*10):0));toy(c,'icon-love',0,x0+bh*.1,by+bh*.5,s,.5);num(c,String(m.gate),w/2,by+bh*.54,bh*.8);c.restore()
   }
   const HEAD={fan:'fan',love:'rose',beam:'rose',bird:'rose'};
   function captain(c){
     const p=at(m.x,LEAD),u=p.u,H=u*.8*(1+flare*.22),hop=joy?Math.abs(Math.sin(t*8))*u*.2:Math.abs(Math.sin(t*7))*u*.025,y=p.y-hop,[a,b]=HUE[m.arm];
     dark(c,p.x,p.y,u*.21,u*.08,.6);cast(c,p.x,p.y,u*.40);
     const S=u*.86*(1+flare*.22),side=Math.abs(lean)>.05;
     if(sad)pen.toy(c,'dream-dizzy',t*8,p.x,p.y,S);else if(joy>.5)pen.toy(c,'dream-cheer',t*12,p.x,y,S);else if(sore>0)pen.toy(c,'dream-hurt',(1-sore/.5)*5,p.x,y,S);
     else pen.toy(c,m.arm==='drum'&&kick>.1?'dream-chopn':side?'dream-ne':'dream-n',m.arm==='drum'&&kick>.1?(1-kick)*8:t*(side?16:11),p.x,y,S,{flip:side&&lean<0,sx:1+kick*.09-Math.sin(t*22)*.03-pen.jelly(t-growT,-.1),sy:1-kick*.09+Math.sin(t*22)*.03+pen.jelly(t-growT,-.1),rot:Math.max(-.14,Math.min(.14,lean*.5))});
     // A little fire on the head, taller with every step.
     if(!sad&&G()){
       const z=u*(.30+m.lv*.055)*(1+flare*.5+kick*.12),top=y-H*.735,g=G(),col=m.arm==='snow'?'#4ab4ff':m.arm==='wind'?'#2fd8a4':m.arm==='beam'?'#c46aff':m.arm==='love'?'#ff5a9a':m.arm==='bolt'?'#ffc42a':'#ff7a22';
       for(const [dx,s_,q] of m.lv>1?[[-.24,.70,-.36],[.24,.70,.36],[0,1,0]]:[[0,1,0]])g.put(K.FLAME,p.x+dx*z+Math.sin(q-lean*.5)*z*.62*s_,top-Math.cos(q)*z*.62*s_,z*.52*s_,z*.80*s_,q-lean*.7,.8,col,1,dx*3+2);
       g.lamp(p.x,top,u*1.25,col,.75);g.lamp(p.x,p.y,u*1.1,col,.40,.45);
       if(Math.random()<.35)air.emit({kind:K.MOTE,x:p.x+(Math.random()-.5)*z*.5,y:top-z*.6,vx:(Math.random()-.5)*u*.4,vy:-u*(.5+Math.random()*.6),g:-u*.3,life:.5+Math.random()*.4,s0:u*.028,s1:u*.008,color:col,fade:2})
     }else if(!sad){
       const z=u*(.27+m.lv*.06)*(1+flare*.5+kick*.12),top=y-H*.755;
       for(const [dx,s,r] of m.lv>1?[[-.22,.72,-.34],[.22,.72,.34],[0,1,0]]:[[0,1,0]]){c.save();c.translate(p.x+dx*z,top);c.rotate(r+Math.sin(t*9+dx*4)*.06);c.scale(1,-1);toy(c,HEAD[m.arm]||'fire',t*16+dx*9,0,0,z*s,.16);c.restore()}
     }
   }
   // What the soldiers shoot: a white-hot drop with a long tail of light,
   // wilder in colour once it has flown through an arch.
   const trace=(key,col,mids,edge)=>stamp('trace'+key,46,150,c=>{
     // a rounded bolt with a dark rim, so that it can be read on any road
     const q=(w,y0,y1,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(0,y1);c.bezierCurveTo(-w*.35,y0+60,-w,y0+34,-w,y0+w);c.arc(0,y0+w,w,Math.PI,0);c.bezierCurveTo(w,y0+34,w*.35,y0+60,0,y1);c.fill()};
     q(15,-138,-22,edge);const g=c.createLinearGradient(0,-138,0,-24);g.addColorStop(0,mids);g.addColorStop(.35,col);g.addColorStop(1,col);q(12,-135,-32,g);q(6.4,-130,-72,'#ffffff')
   },1.6);
   // The same shots out of light, each arm in its own way.
   function beam_(c,s,p,u,y,hot,a){
     const g=G(),q=at(s.x+(s.vx||0)*.15,s.z+(s.vz||1)*.05),way=Math.atan2(q.x-p.x,Math.max(.01,p.y-q.y))*(s.vz<0?-1:1)*.9;
     if(!s.arm){const col=s.hot?'#1fe0c0':'#3a8cff',z=u*.15*hot;g.put(K.STREAK,p.x,y+z*.5,u*.036*hot,z,way,0,col,a);g.lamp(p.x,p.y-u*.05,u*.30,col,.42,.5);return}
     if(deep())war.lampAt(s.x,.35,s.z,1.6+m.lv*.1,HUE[s.arm][1],2.2);const Z=(1+m.lv*.09)*.60,[hi,lo]=HUE[s.arm],id=s.id_??=Math.random()*9,trail=(n,col,z,o_={})=>{if(Math.random()<n)air.emit({kind:K.MOTE,x:p.x+(Math.random()-.5)*z,y:y+(Math.random()-.3)*z,vx:(Math.random()-.5)*u*.5,vy:u*(.1+Math.random()*.5),g:-u*.2,life:.35+Math.random()*.35,s0:u*.034,s1:u*.006,color:col,fade:2,...o_})};
     if(s.arm==='fire'||s.arm==='fan'||s.arm==='ball'){
       const big_=s.arm==='ball',w=u*(big_?.36:s.arm==='fan'?.15:.19)*Z*hot,h=w*(big_?1.75:2.3);
       g.put(K.FIREBALL,p.x-Math.sin(way)*h*.5,y+Math.cos(way)*h*.5,w,h,way,0,big_?'#ff6a14':s.arm==='fan'?'#ff4a1e':'#ff7a1a',1,id);g.put(K.GLOW,p.x,y,w*2.4,w*2.4,0,0,lo,.26);g.lamp(p.x,y,w*5.2,lo,.85);g.lamp(p.x,p.y,w*4.4,hi,.8,.42);
       trail(big_?.9:.4,hi,w);if(big_&&Math.random()<.4)air.emit({kind:K.SMOKE,x:p.x,y:y+h*.9,vx:(Math.random()-.5)*u*.3,vy:-u*.1,life:.7,s0:w*.5,s1:w*1.3,color:'#5a4a52',a:.38,rot:Math.random()*6,spin:1})
     }else if(s.arm==='bird'){
       const z=u*.85*Z,f=Math.sin(t*15)*.16;for(const e of[-1,1])g.put(K.FIREBALL,p.x+e*z*.46,y+z*.20,z*.24,z*.66,e*(.95+f),0,'#ff4a2a',.95,id+e);g.put(K.FIREBALL,p.x,y+z*.55,z*.26,z*.85,0,0,'#ff7a1a',1,id+5);if(deep())war.missile('phoenix',s.x,s.z,{s:.62*Z,h:.42,step:t*13,walk:-1,ahead:-.35});else toy(c,'bird',t*11,p.x,y,z*1.75,.5);g.lamp(p.x,y,z*2.6,'#ff7a2a',1);g.lamp(p.x,p.y,z*2.2,'#ffb03a',.9,.4);trail(1,'#ffb84a',z,{life:.7});trail(.7,'#ff6a3a',z)
     }else if(s.arm==='snow'){
       const z=u*.13*Z*hot;g.put(K.GLOW,p.x,y,z*2.4,z*2.4,0,0,lo,.5);for(let i=0;i<3;i++)g.put(K.SHARD,p.x+Math.sin(t*7+i*2.1+id)*z*.45,y+(i-1)*z*.55,z*.42,z*(1.15-i*.12),way+Math.sin(t*5+i+id)*.35,0,'#7ad0ff',1,id+i);g.lamp(p.x,y,z*5,'#4ab4ff',.7);trail(.6,'#c8f0ff',z*1.4,{g:u*.6});if(Math.random()<.22)air.emit({kind:K.SMOKE,x:p.x,y:y+z,life:.6,s0:z*.7,s1:z*1.9,color:'#bfe6ff',a:.26,rot:Math.random()*6})
     }else if(s.arm==='star'){
       const z=u*.62*Z*hot;g.put(K.GLOW,p.x,y,z*.8,z*.8,0,0,'#ffa01e',.32);g.put(K.GLINT,p.x,y,z*.8,z*.8,t*5+id,0,'#ffc83a',.55);if(deep())war.missile('star',s.x,s.z,{s:.50*Z,h:.34,ahead:1.1,yaw:t*12});else toy(c,'spin',t*22,p.x,y,z,.5);g.lamp(p.x,y,z*1.9,'#ffc83a',.8);trail(1,'#ffe48a',z*.5,{kind:K.GLINT,s0:u*.075,s1:u*.02,life:.5});trail(.7,'#ffb52e',z*.4)
     }else if(s.arm==='love'){
       const z=u*.36*Z*hot;g.put(K.FIREBALL,p.x,y+z*.55,z*.30,z*1.0,way,0,'#ff3a86',.75,id);g.put(K.GLOW,p.x,y,z*.95,z*.95,0,0,'#ff4a90',.55);if(deep())war.missile('heart',s.x,s.z,{s:.36*Z,h:.34,yaw:Math.sin(t*8+s.x*8)*.7});else toy(c,'heart',t*14+s.x*8,p.x,y,z,.5);g.lamp(p.x,y,z*2.2,'#ff5a9a',.7);trail(.5,'#ffb0d0',z*.6)
     }else if(s.arm==='wind'){
       const z=u*1.5*Z;dark(c,p.x,p.y,z*.22,z*.08,.4);g.put(K.VORTEX,p.x,p.y-z*.46,z*.44,z*.52,0,0,'#46e0b4',.95,id);g.lamp(p.x,p.y-z*.3,z*.8,'#2fe0b0',.6);g.put(K.RING,p.x,p.y,z*.34,z*.13,0,.35,'#8fffdc',.5,id);
       if(Math.random()<.8){const e=t*9+Math.random()*2;air.emit({kind:K.MOTE,x:p.x+Math.cos(e)*z*.3,y:p.y-z*Math.random()*.8,vx:-Math.sin(e)*u*1.6,vy:-u*.8,life:.5,s0:u*.03,s1:u*.01,color:'#c8fff0'})}if(Math.random()<.3)smoke(p.x,p.y,z*.22,1,'#d8cdb8',{a:.35})
     }else if(s.arm==='drum'){
       const k=Math.max(0,1-s.z/(SEE+1)),e=at(s.x,s.z),wd=e.u*.72;g.put(K.FRONT,e.x,e.y-e.u*.02,wd,e.u*.42,0,0,'#ff8a1e',.55+.45*k,id);g.lamp(e.x,e.y,wd*1.3,'#ffa83a',.95,.5)
     }
   }
   function shot(c,s){
     const p=at(s.x,s.z),u=p.u,hot=s.hot?1.18:1,y=p.y-u*.2,a=Math.min(1,s.z*5);
     if(G()){beam_(c,s,p,u,y,hot,a);return}
     if(!s.arm){
       put(c,s.hot?trace('hot','#19c8b4','#9dffe6','#06605c'):trace('dart','#2f86ff','#8fd8ff','#123a86'),p.x,y+u*.30*hot,u*.42*hot);light(p.x,y,u*(s.hot?.24:.19),s.hot?'#10d0ff':'#2a86ff',.5);
       return
     }
     const L5=1+m.lv*.09,[hi,lo]=HUE[s.arm],f=t*18+s.x*7;
     if(s.arm==='fire'||s.arm==='fan'||s.arm==='ball'){
       const ball_=s.arm==='ball',z=u*(ball_?1.35:s.arm==='fan'?.66:.84)*L5*hot,q=at(s.x+(s.vx||0)*.15,s.z+s.vz*.05);light(p.x,y,z*.62,lo,.62);light(p.x,p.y,z*.5,hi,.25);
       c.save();c.translate(p.x,y);c.rotate(Math.atan2(q.x-p.x,Math.max(.01,p.y-q.y))*.9);toy(c,s.arm==='fan'?'fan':'fire',f,0,0,z,.2,'',ball_?1.25:1.05);c.restore();
       if(Math.random()<(ball_?.7:.3))spray(p.x,y+z*.3,1,hi,u*.35,{g:-u*.2,r:u*.035,dot:1,life:.4})
     }else if(s.arm==='bird'){
       const z=u*1.75*L5;light(p.x,y,z*.6,'#ff4a3a',.5);for(const e of[-.2,.2,0])toy(c,'rose',f+e*20,p.x+e*z,y+z*(e?.24:.30),z*(e?.34:.52),.2);toy(c,'bird',t*11,p.x,y,z,.5);
       if(Math.random()<.5)spray(p.x+(Math.random()-.5)*z*.7,y+z*.2,1,['#ffb84a','#ff6a5a'],u*.7,{g:u*.3,r:u*.032,dot:1,life:.5})
     }else if(s.arm==='snow'){
       const z=u*.36*L5*hot;light(p.x,y,z*1.15,'#5ab8ff',.55);c.save();c.globalAlpha=.5;toy(c,'cold',1+(f%3),p.x,y+z*.45,z*1.1,.5);c.restore();toy(c,'flake',t*9+s.x*9,p.x,y,z,.5);
       if(Math.random()<.35)spray(p.x,y+z*.3,1,'#d8f4ff',u*.4,{g:u*.2,r:u*.022,life:.4})
     }else if(s.arm==='star'){
       const z=u*.62*L5*hot,e=s.back?-1:1;light(p.x,y,z*.72,'#ffbe2a',.6);c.save();for(let i=1;i<4;i++){c.globalAlpha=.36-i*.09;toy(c,'spin',t*22-i,p.x,y+e*i*u*.11,z*(1-i*.1),.5)}c.restore();toy(c,'spin',t*22,p.x,y,z,.5);
       if(Math.random()<.5)spray(p.x+(Math.random()-.5)*z*.5,y,1,'#fff0a0',u*.5,{r:u*.028,dot:1,life:.45})
     }else if(s.arm==='love'){
       const z=u*.36*L5*hot;light(p.x,y,z*.9,'#ff3a86',.36);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.34;const r=z*.42;c.drawImage(halo('#ff5a9a'),p.x-r*.6,y-r*.2,r*1.2,r*4);c.restore();toy(c,'heart',t*14+s.x*8,p.x,y,z,.5);
       if(Math.random()<.18)spray(p.x,y+z*.3,1,'#ffc0da',u*.3,{g:0,r:u*.024,dot:1,life:.4})
     }else if(s.arm==='wind'){
       const z=u*1.35*L5;dark(c,p.x,p.y,z*.22,z*.08,.4);light(p.x,p.y-z*.4,z*.5,'#2fe0b0',.42);toy(c,'whirl',t*14,p.x,p.y+z*.03,z,1);
       for(let i=0;i<4;i++){const a=t*7+i*1.57,h=.2+i*.2,r=z*(.12+h*.36);if(Math.sin(a)>-.3){c.fillStyle='#eafff6';c.beginPath();c.arc(p.x+Math.cos(a)*r,p.y-z*h+Math.sin(a)*r*.25,u*.026,0,TAU);c.fill()}}
     }else if(s.arm==='drum'){
       // Rings of sound run up the road and light it from below.
       const k=Math.max(0,1-s.z/(SEE+1));c.save();c.lineCap='round';c.lineJoin='round';
       for(const [back,wd,al] of[[0,1,1],[.42,.7,.6],[.8,.5,.35]])for(const [w,col,q] of[[.17,'#8a3a08',.55],[.12,'#ff8a1e',.95],[.05,'#ffe9a8',1]]){c.globalAlpha=(.3+.7*k)*al*q;c.strokeStyle=col;c.lineWidth=u*w*wd;c.beginPath();for(let i=0;i<=16;i++){const x=s.x+(i/16*2-1)*(.88-back*.22),e=at(x,s.z-back-Math.abs(i/8-1)**2*.5);c.lineTo(e.x,e.y-e.u*.08)}c.stroke()}
       c.restore();for(const x of[-.6,0,.6]){const e=at(s.x+x,s.z-(x?.18:0));light(e.x,e.y-e.u*.05,e.u*.42,'#ff9a2a',.4*(.4+k*.6))}
     }
   }
   // Rainbow light: soft at the edge, white in the heart, running up the road.
   const strip=()=>stamp('strip',96,256,c=>{
     c.translate(-48,-256);const g=c.createLinearGradient(0,0,96,0);[['#ff2f6a00',0],['#ff4f6ab0',.14],['#ffa03ad8',.28],['#fff07af0',.40],['#fffbe8',.5],['#8ff0b0f0',.60],['#5fb8ffd8',.72],['#b07affb0',.86],['#a05aff00',1]].forEach(([q,k])=>g.addColorStop(k,q));c.fillStyle=g;c.fillRect(0,0,96,256);
     c.globalCompositeOperation='source-atop';for(let i=0;i<46;i++){const x=10+(i*37)%76,y=(i*61)%256,l=30+(i*17)%60;for(const e of[0,-256]){const q=c.createLinearGradient(0,y+e,0,y+e+l);q.addColorStop(0,'#ffffff00');q.addColorStop(.5,i%3?'#ffffff90':'#ffffffe0');q.addColorStop(1,'#ffffff00');c.fillStyle=q;c.fillRect(x,y+e,1.5+i%3,l)}}
   },1);
   function ray(c){
     if(m.arm!=='beam'||!m.beam||sad||joy)return;
     if(G()){
       const g=G(),a=at(m.x,LEAD+.1),b=at(m.x,m.beam),y0=a.y-a.u*.42,y1=b.y-b.u*.2,w=a.u*(.12+m.lv*.02)*(1+.07*Math.sin(t*40)),h=(y0-y1)/2,my=(y0+y1)/2,mx=(a.x+b.x)/2,tilt=Math.atan2(b.x-a.x,y0-y1);
       g.put(K.BEAM,mx,my,w*1.5,h*1.04,tilt,0,'#a03cff',.6,1);g.put(K.BEAM,mx,my,w*.95,h*1.04,tilt,0,'#ff4ab4',.5,2);g.put(K.BEAM,mx,my,w*.45,h*1.04,tilt,0,'#ffd86a',.55,3);
       for(let i=0;i<7;i++){const k=(i+.5)/7,x=a.x+(b.x-a.x)*k,y=y0+(y1-y0)*k;g.lamp(x,y,w*4.4,['#ff5ac0','#8a6aff','#ffb04a'][i%3],.4)}
       g.put(K.GLINT,a.x,y0,w*1.6,w*1.6,t*2,0,'#ff9ae0',.7);g.put(K.SIGIL,a.x,y0,w*1.7,w*.75,0,.35,'#ff9ae0',.9,2);
       if(m.beam<=SEE+.5){g.put(K.GLINT,b.x,y1,b.u*(.8+.2*Math.sin(t*30)),b.u*.8,t*3,0,'#ffd0ff',1);g.put(K.GLOW,b.x,y1,b.u*.8,b.u*.8,0,0,'#ff6ad0',.8);spray(b.x,y1,2,['#ff9ae0','#fff07a','#8fd0ff'],b.u*3,{r:b.u*.05,up:b.u*.6,life:.4})}
       return
     }
     const a=at(m.x,LEAD+.1),b=at(m.x,m.beam),r=(.17+m.lv*.026)*(1+.06*Math.sin(t*40)),q=strip(),N=28,y0=a.y-a.u*.42,y1=b.y-b.u*.2;
     c.save();for(let i=0;i<N;i++){const k=i/N,y=y0+(y1-y0)*k,h=(y0-y1)/N,wd=(a.u+(b.u-a.u)*k)*r*2,x=a.x+(b.x-a.x)*k,v=(1-(k*1.7-t*3.2)%1)%1*(256-256/N);c.drawImage(q,0,v,96,256/N,x-wd/2,y-h,wd,h+.8)}c.restore();
     for(let i=0;i<6;i++){const k=(i+.5)/6;light(a.x+(b.x-a.x)*k,y0+(y1-y0)*k,(a.u+(b.u-a.u)*k)*.42,i%2?'#ff4ac0':'#6a6aff',.30)}
     light(a.x,y0,a.u*.36,'#ff8ae0',.35);c.save();c.globalCompositeOperation='lighter';toy(c,'flare',0,a.x,y0,a.u*(.55+.06*Math.sin(t*37)),.5,'#ffe0fa');
     if(m.beam<=SEE+.5){toy(c,'flare',0,b.x,y1,b.u*(1.0+.2*Math.sin(t*30)),.5);light(b.x,y1,b.u*.7,'#ffb0ff',.8);if(Math.random()<.7)spray(b.x,y1,2,['#ff9ae0','#fff07a','#8fd0ff'],b.u*2.2,{r:b.u*.04,up:b.u*.5,life:.35})}c.restore()
   }

   const spot=(q,up=0)=>{const p=at(q.t==='gate'?(q.x0+q.x1)/2:q.x||0,Math.max(-.2,q.z));return[p.x,p.y-p.u*up,p.u]};
   const paper=(x,y,u,n)=>{for(let i=0;i<n;i++)fx.add({kind:'paper',x:x+(Math.random()-.5)*u,y:y+(Math.random()-.5)*u*1.2,vx:(Math.random()-.5)*u*5,vy:-u*(1+Math.random()*3),g:u*4,life:1+Math.random()*.7,spin:(Math.random()-.5)*12,r:u*.055,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})};
   const rune=(p,z,life)=>air.emit({kind:K.SIGIL,x:p.x,y:p.y,s0:p.u*z*.5,s1:p.u*z*.62,long:.42,life,color:HUE[m.arm][0],fade:0,lamp:p.u*z});
   // How lucky was that: a jackpot stops the world for a moment, a dud sags.
   function fate(x,y,u,q,from){
     const v=q.op==='×'?q.v:0,s=q.none?'허탕!':q.arm?'':word(q);
     if(v>=5){boomT=1;growT=t;o.punch(v>9?.09:.06);o.buzz(v>9?70:36);fx.rays(x,y,u*(v>9?3:2.2),'#ffe27a',v>9?1.5:1);fx.impact(x,y,u*.95,{color:'#ffc63e',n:1.4});o.hold(v>9?.35:.2);o.flash(v>9?.45:.25);o.shake(v>9?18:10);sound('power');sound('cheer',v>9?6:4);if(v>9)sound('curtain');shout(v>9?'×'+v+' 대박!!':'×'+v+' 행운!','#ffe14a',v>9?1.9:1.3);big=v>9?1.6:1.2;paper(x,y,u,v>9?56:26);ring(x,y,u*1.5,'#ffd84a',.55,1);ring(x,y,u*1.0,'#ffffff',.4,1);flash(x,y,u*2.6,'#ffe89a',.4);spray(x,y,34,['#ffe27a','#fff','#ffb03a'],u*4.5,{r:u*.06,up:u*.6});return}
     if(q.none){sound('lose');fx.say(x,y,'허탕!',u*.42,'#e6dcff','#4a2a80');show('poof',x,y,u*.9,.45);return}
     if(isBad(q)){sound('invalid');o.kick(0,7);o.buzz(30);fx.impact(x,y,u*.5,{color:'#ff5a78',way:Math.PI/2});o.shake(7);ring(x,y,u*.8,'#ff3a5a',.35,1);spray(x,y,12,['#ff6a80','#ffb0bc'],u*2.4,{r:u*.045});fx.say(x,y,s,u*.42,'#ffd0d8','#a01838');return}
     growT=t;sound('bonus');big=Math.max(big,q.op==='×'?1:.7);const gold=q.op==='×';o.punch(gold?.035:.016);o.buzz(gold?20:10);fx.impact(x,y,u*(gold?.62:.4),{color:gold?'#ffc63e':'#5fc0ff',n:.8});if(gold)o.flash(.14);if(s)fx.say(x,y,s,u*.4,'#fff',gold?'#b8620a':'#1a5fc0');ring(x,y,u*(gold?1.05:.8),gold?'#ffc83a':'#5fc0ff',.42,1);flash(x,y,u*1.6,gold?'#ffe89a':'#bfe8ff',.28);spray(x,y,gold?20:12,gold?['#ffe27a','#fff','#ffb03a']:['#9fe4ff','#fff','#4fa8ff'],u*3,{r:u*.05,up:u*.5})
   }
   // Every way of hitting looks its own way.
   function burst(x,y,u,r,arm){const h=u*r*2.7;show(arm==='snow'?'cold':'boom',x,y-h*.12,h,.5);ring(x,y,u*r*1.35,arm==='snow'?'#8fd8ff':'#ffb45a',.38);fx.impact(x,y,u*r*.8,{color:arm==='snow'?'#8fd8ff':'#ff9a3e',chunk:arm==='snow'?['#dff6ff','#9ad8ff']:['#7a4a3a','#ffb45a','#c9703a'],floor:y+u*.2,n:.7});spray(x,y,9,arm==='snow'?['#dff6ff','#8fd8ff']:['#ffe27a','#ff9a2a','#ff6a3a'],u*3.4,{r:u*.055,up:u*.8})}
   const over3=()=>{for(let i=0;i<5;i++)ring(L.w/2,L.h*.5,L.R*(.4+i*.3),['#ffd84a','#ff9cc0','#9ad0ff'][i%3],.4+i*.1,1)};
   const ON={
     card({card}){flare=.8;o.sound('gift');o.sound('twinkle');const p=at(m.x,.02);ring(p.x,p.y-p.u*.3,p.u*1.4,'#ffd84a',.5);flash(p.x,p.y-p.u*.5,p.u*2,'#ffe89a',.34);spray(p.x,p.y-p.u*.4,24,['#ffe27a','#fff','#ff9cc0'],p.u*3,{r:p.u*.05,up:p.u,dot:1,life:.7});shout(CARDS[card][0]+'!','#ffe14a',1.3);if(card==='pals'||card==='dice')big=1.2;if(CARDS[card][3])over3()},
     aim(){sound('clock')},ouch({k,x}){sore=.5;o.shake(13);o.hold(.06);sound('stone');const p=at(x??m.x,.1);if(k)fx.say(p.x,p.y-p.u*.9,'−'+count(k),p.u*.4,'#ffd0d8','#a01838');for(let i=0;i<5;i++)show('poof',p.x+(Math.random()-.5)*p.u*.9,p.y-p.u*Math.random()*.4,p.u*.6,.4)},
     zone({o:q,hit}){const x=(q.x0+q.x1)/2,w=q.x1-q.x0,cold=q.kind==='cold';sound(cold?'splash':q.kind==='fire'?'ignite':'mallet');o.shake(hit?10:6);for(let i=0;i<Math.max(2,w*5);i++){const p=at(q.x0+w*Math.random(),-.6+Math.random()*1.5);show(cold?'cold':'boom',p.x,p.y-p.u*.2,p.u*(.7+Math.random()*.5),.4+Math.random()*.25)}const p=at(x,.1);ring(p.x,p.y,p.u*w*.8,ZONE[q.kind][0],.4);flash(p.x,p.y-p.u*.2,p.u*w*2,ZONE[q.kind][0],.2);spray(p.x,p.y,22,[...ZONE[q.kind],'#fff'],p.u*4,{r:p.u*.06,up:p.u*1.2,life:.6});if(!hit)fx.say(p.x,p.y-p.u*.7,'피했다!',p.u*.28,'#fff','#2f7a1c')},
     gust({dir}){sound('sweep');shout(dir<0?'← 바람!':'바람! →','#dff6ff',1.2);for(let i=0;i<36;i++)fx.add({kind:'paper',x:dir>0?-Math.random()*L.w*.6:L.w*(1+Math.random()*.6),y:Math.random()*L.h*.9,vx:dir*(L.w*(.7+Math.random()*.5)),vy:20+Math.random()*50,life:1.9,spin:Math.random()*8,r:5+Math.random()*4,color:P.land===3?['#fff','#c9d4ff','#a6b4ff'][i%3]:['#ffb0cc','#fff','#ffd0e0'][i%3]})},
     rock({o:q}){const [x,y,u]=spot(q,.3);sound('stone');o.hold(.05);o.kick(0,-4);o.buzz(24);fx.impact(x,y,u*.7,{color:'#ffb06a',chunk:['#c98f6a','#8a5a44','#ffe6cc'],floor:y+u*.3,n:1.4,dust:'#f4e4d4'});show('boom',x,y,u*1.2,.45);spray(x,y,20,['#ffe6cc','#c98f6a','#8a5a44'],u*3.4,{r:u*.07,up:u,g:u*6,life:.6});fx.say(x,y-u*.2,'와장창!',u*.3,'#fff','#7a4318')},
     crash({o:q,hit}){const p=at(q.x,.05);sound('mallet');o.shake(hit?14:5);show('boom',p.x,p.y-p.u*.2,p.u*1.3,.45);spray(p.x,p.y-p.u*.2,16,['#ffe6cc','#c98f6a'],p.u*3,{r:p.u*.06,up:p.u*.8,g:p.u*6,life:.6})},
     swap({o:q}){sound('swap');const [x,y,u]=spot(q,.4);fx.say(L.w/2,y,'바뀌었다!',u*.32,'#e8d0ff','#4a1a8a')},nest(){sound('chirp')},
     wind({o:q}){sound('trumpet');q.hot=t},blow({o:q}){const [x,y,u]=spot(q,.4);sound(P.boss&&q.boss==='seal'?'splash':'mallet');o.shake(8);ring(x,y+u*.3,u*1.5,'#ff9ab0',.4)},
     rage({o:q}){const [x,y,u]=spot(q,.8);sound('ignite');sound('roll');o.shake(20);o.hold(.12);o.flash(.3);shout(q.rage>1?'진짜 화났다!':'화났다!','#ff9ab0',1.2);for(let i=0;i<3;i++)ring(x,y,u*(1+i*.6),i%2?'#fff':'#ff5a7a',.4+i*.12,1);spray(x,y,30,['#ff9ab0','#fff','#ffe14a'],u*4,{r:u*.06,up:u,life:.7});paper(x,y,u,14)},
     one({o:q}){growT=t;chain=chainT>0?chain+1:1;chainT=.7;sound('pop',Math.min(8,chain));const [x,y,u]=spot(q,.2);flash(x,y,u*.7,'#bfe8ff',.2);ring(x,y,u*.32,'#6fd0ff',.26,1);spray(x,y,4,['#c9f3ff','#6fd0ff'],u*1.6,{r:u*.035,dot:1});big=Math.max(big,.35)},
     gate({o:q,from}){ghosts.push({q,t0:t});const [x,y,u]=spot(q,.45);if((q.was||q.spun)&&!(q.op==='×'&&q.v>=5))o.hold(.12);fate(x,y,u,q,from)},
     turn({o:q}){const [x,y,u]=spot(q,.36);sound('star');ring(x,y,u*.7,'#8fffa0',.36,1);spray(x,y,10,['#c8ffb8','#6fe88a'],u*2,{r:u*.04,dot:1})},
     hoop({o:q,from,v,good}){const [x,y,u]=spot(q,.36);if(good){sound('bonus');big=Math.max(big,.6);ring(x,y,u*.7,'#8fffa0',.36,1);spray(x,y,12,['#eaffb0','#8fe87a'],u*2.4,{r:u*.045})}else{sound('invalid');o.shake(8)}fx.say(x,y-u*.2,(good?'+':'−')+count(Math.abs(good?v:from-m.n)),u*.3,'#fff',good?'#1b7a36':'#b01d45')},
     arch(){sound('star')},pass({o:q}){q.passT=t},
     miss({o:q}){const [x,y,u]=spot(q,.2);show('poof',x,y,u*.7,.36)},
     hit({o:q,x}){q.shakeT=q.hot=t;if((q.big||q.king||q.t!=='foe')&&t-tapT>.07){tapT=t;const p=at(x,Math.max(0,q.z)),r=p.u*(q.king?.3:.2);fx.impact(p.x+(Math.random()-.5)*r,p.y-p.u*(q.king?.6:.34),r,{color:HUE[m.arm]?.[1]||'#ffb52e',way:-Math.PI/2,n:.45,chunk:q.t==='foe'?null:['#ffffff','#ffe0a0']});if(q.king){sound('knock');o.kick((Math.random()-.5)*2,-1.2)}}if(puffs<14&&Math.random()<.55){puffs++;const p=at(x,Math.max(0,q.z)),y=p.y-p.u*(.18+Math.random()*.26);flash(p.x,y,p.u*.52,m.arm==='snow'?'#bfe8ff':'#d8f0ff',.13);spray(p.x,y,2,['#dff4ff','#8fd0ff'],p.u*2,{r:p.u*.035,up:p.u*.6,life:.28})}},
     burst({x,z,r}){if(puffs>18)return;puffs+=2;const p=at(x,z);burst(p.x,p.y-p.u*.14,p.u,r,m.arm)},
     boom({x,z,r}){const p=at(x,z);sound('mallet');o.kick(0,5);o.punch(.02);o.buzz(16);fx.dust(p.x,p.y,p.u*r,'#fff0dc',8);if(m.stones.length)falls.push({x:p.x,y:p.y,u:p.u,t0:t});burst(p.x,p.y-p.u*.1,p.u,r*1.2);spray(p.x,p.y-p.u*.1,10,['#fff3a0','#ff9a2a','#ff5a3a'],p.u*4.4,{r:p.u*.07,up:p.u*1.2,life:.6})},
     bolt({pts}){zaps.push({pts,t0:t});if(zaps.length>4)zaps.shift();for(const [x,z] of pts.slice(1)){const p=at(x,z);flash(p.x,p.y-p.u*.22,p.u*.62,'#fff0a0',.16);spray(p.x,p.y-p.u*.2,3,['#fff3a0','#9fb8ff'],p.u*2.4,{r:p.u*.035,up:p.u*.4,life:.3})}},
     blaze({arm}){kick=1;if(arm==='drum')sound('beat',1+Math.floor(Math.random()*3))},
     arm({arm}){if(G())rune(at(m.x,.02),1.7,1.1);flare=.7;o.punch(.03);o.buzz(24);sound('gift');sound('star');shout(ARMS[arm].name+'!',HUE[arm][0],1.2);const p=at(m.x,.02);ring(p.x,p.y-p.u*.3,p.u*1.1,HUE[arm][1],.5);ring(p.x,p.y-p.u*.3,p.u*.7,HUE[arm][0],.36);flash(p.x,p.y-p.u*.5,p.u*1.8,HUE[arm][0],.32);spray(p.x,p.y-p.u*.4,18,HUE[arm],p.u*3,{r:p.u*.05,up:p.u*.8,dot:1,life:.6});if(arm==='bird'){o.hold(.2);o.flash(.35);sound('power');paper(p.x,p.y,p.u,30)}},
     evolve({lv}){if(G()){const p=at(m.x,.02);rune(p,2.3,1.5);G().quake(p.x,p.y,p.u*.8,.012);for(let i=0;i<9;i++){const a=i/9*TAU;air.emit({kind:K.FLAME,x:p.x+Math.cos(a)*p.u*.8,y:p.y+Math.sin(a)*p.u*.3-p.u*.35,s0:p.u*.2,s1:p.u*.30,long:1.7,life:.8+Math.random()*.3,color:HUE[m.arm][1],fade:2,vy:-p.u*.25})}}flare=1;o.flash(.2);sound('ignite');o.punch(.05);o.buzz(36);const p=at(m.x,.02);fx.rays(p.x,p.y-p.u*.5,p.u*2,HUE[m.arm][0],1.1);fx.add({kind:'wave',x:p.x,y:p.y-p.u*.3,r:p.u*1.8,life:.5,color:HUE[m.arm][1]});fx.say(p.x,p.y-p.u*.95,lv>=TOP?'최고 단계!':'쑥쑥!',p.u*.26,'#fff',HUE[m.arm][1]);ring(p.x,p.y,p.u*1.4,HUE[m.arm][0],.55);flash(p.x,p.y-p.u*.6,p.u*2.2,HUE[m.arm][0],.4);for(let i=0;i<26&&bits.length<280;i++){const a=i/26*TAU;bits.push({x:p.x+Math.cos(a)*p.u*.4,y:p.y+Math.sin(a)*p.u*.18,vx:Math.cos(a)*p.u*.3,vy:-p.u*(1.4+Math.random()*2),g:0,life:.5+Math.random()*.4,age:0,r:p.u*.05,col:HUE[m.arm][i%2]})}},
     ice({o:q}){const [x,y,u]=spot(q,.35);sound('bolt');sound('snip');o.hold(.08);o.punch(.05);o.kick(0,-5);o.buzz(40);fx.impact(x,y,u*1.1,{color:'#8fd8ff',chunk:['#ffffff','#bdeeff','#7fcaf5'],floor:y+u*.4,n:1.6});o.shake(9);show('cold',x,y,u*2,.6);ring(x,y,u*1.3,'#bfeaff',.5);flash(x,y,u*2.2,'#dff6ff',.3);spray(x,y,40,['#fff','#bdeeff','#7fcaf5'],u*4.5,{r:u*.08,up:u*1.4,g:u*7,life:.7});shout('열렸다!','#dff6ff',.9)},
     crate({o:q,from}){const [x,y,u]=spot(q,.3),col=q.arm?HUE[q.arm]:['#c99aff','#ffe14a','#fff'];sound('gift');o.hold(.05);o.punch(.035);o.buzz(24);fx.impact(x,y,u*.7,{color:col[1],chunk:[...col,'#c98a4c'],floor:y+u*.3,n:1.2});fx.rays(x,y,u*1.6,'#fff0a0',.8);ring(x,y,u*1.0,col[1],.45);flash(x,y,u*2,col[0],.28);spray(x,y,26,[...col,'#fff'],u*3.8,{r:u*.06,up:u*1.3,g:u*5,life:.6});paper(x,y,u*.7,10);if(q.op||q.none)fate(x,y-u*.3,u,q,from)},
     gold({}){sound('twinkle');shout('황금 심술이다!','#ffe14a',1.2)},
     treasure({o:q,from}){const [x,y,u]=spot(q,.3);paper(x,y,u,20);ring(x,y,u*1.2,'#ffd84a',.5);flash(x,y,u*2.2,'#ffe89a',.34);spray(x,y,30,['#ffe27a','#fff','#ffb03a'],u*4,{r:u*.055,up:u*1.4,g:u*5,dot:1,life:.8});if(q.op)fate(x,y,u,q,from)},
     fled(){sound('swish');fx.say(L.w/2,L.wall-20,'놓쳤다!',L.R*.18,'#fff','#8a5a00')},
     meteor(){sound('twinkle');shout('별똥별!','#fff3b0',1.2)},help(){sound('hello');shout('지원군이다!','#bfe6ff',1.2)},eve(){sound('roll');shout('운을 믿어 봐요!','#e8d0ff',1.3)},
     horn({k}){fx.say(L.w/2,at(m.x,.02).y-60,'+'+count(k),24,'#bfe4ff','#1c5aa6');sound('trumpet')},
     block({o:q}){sound('stone');sound('twinkle');const [x,y,u]=spot(q,.4);fx.say(x,y,'막았다!',u*.34,'#d6ff9e','#2c7a1f')},
     mercy(){flare=1;o.hold(.35);o.flash(.6);o.shake(20);sound('power');sound('beat',3);sound('cheer',5);shout('기적의 북소리!','#ffe14a',1.8);const p=at(m.x,.02);for(let i=0;i<4;i++)ring(p.x,p.y,p.u*(1.2+i*.9),i%2?'#ffffff':'#ffd84a',.5+i*.16);flash(p.x,p.y-p.u*.4,p.u*4,'#fff0b0',.5);spray(p.x,p.y-p.u*.3,50,['#ffe27a','#fff','#ffb03a'],p.u*6,{r:p.u*.07,up:p.u,life:.8})},
     dash(){sound('roll');o.shake(10)},call(){sound('swish')},
     fell({o:q}){
       const p=at(q.x,Math.max(BACK,q.z)),u=p.u,cold=q.slow>m.t;
       if(q.king){o.shake(14);o.punch(.09);o.buzz(80);const y=p.y-u*.7;fx.impact(p.x,y,u*1.3,{color:'#c48aff',chunk:['#ffd84a','#c48aff','#ffffff'],floor:p.y+u*.1,n:1.8,dust:'#ffffff'});fx.rays(p.x,y,u*3,'#ffe9a0',1.6);burst(p.x,y,u,1.3);if(m.done?.won&&!joy){joy=.001;king=q;o.hold(.4);o.flash(.6);sound('power');sound('cheer',6);sound('curtain');shout('지켜냈다!','#ffe14a',2.4);for(let i=0;i<4;i++)ring(p.x,y,u*(1.2+i*.8),i%2?'#ffd84a':'#c48aff',.55+i*.18,1);spray(p.x,y,60,['#ffe27a','#fff','#c48aff'],u*6,{r:u*.08,up:u,life:.9});for(let i=0;i<80;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*L.h*.3,vy:150+Math.random()*170,vx:(Math.random()-.5)*50,life:2.6+Math.random(),spin:(Math.random()-.5)*8,r:7,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})}else{sound('make');spray(p.x,y,24,['#fff','#ffe58a','#c48aff'],u*4,{r:u*.07,up:u})}return}
       if(q.big){sound('make');o.hold(.07);o.punch(.03);o.kick(0,4);o.buzz(24);fx.impact(p.x,p.y-u*.45,u*.8,{color:'#ffb52e',chunk:['#ffe58a','#c48aff','#fff'],floor:p.y+u*.06,dust:'#ffffff'});show('boom',p.x,p.y-u*.45,u*1.7,.5);ring(p.x,p.y-u*.1,u*1.0,'#c48aff',.42);spray(p.x,p.y-u*.4,16,['#fff','#ffe58a','#c48aff'],u*3.4,{r:u*.06,up:u*.8});if(deep())war.fell(q);else fling(q.shield?'shield':'giant',0,p.x,p.y-u*.5,u*1.2);return}
       streak=t-lastT<.6?streak+1:1;lastT=t;if(t-popT>.07){popT=t;sound('pop',Math.min(8,1+Math.floor(streak/3)));o.buzz(5);if(!cold)fx.impact(p.x,p.y-u*.26,u*.3,{color:HUE[m.arm]?.[1]||'#ffb52e',n:.4})}if(streak>=10&&streak%10===0){fx.say(p.x,p.y-u*.8,streak+' 연속!',u*.3*Math.min(1.5,1+streak/90),'#ffe14a','#b0531a');o.punch(.02);sound('star')}
       if(war)war.fell(q);
       if(puffs<18){puffs++;const y=p.y-u*.26;show(cold?'cold':'poof',p.x,y,u*.62,.34);if(!deep()&&Math.random()<.6)fling(q.gold?'gold':q.bomb?'bomb':q.run?'run':FOES[P.land][q.k%5].replace('g-',''),0,p.x,y,u*.6,cold?'cold':'');spray(p.x,y,3,cold?['#dff6ff','#8fd8ff']:[HUE[m.arm][0],'#fff'],u*2.2,{r:u*.036,up:u*.5,life:.32})}
     },
     lose({o:q}){if(t-hurtT<.09)return;hurtT=t;const p=at(Math.max(-1,Math.min(1,q.x||m.x)),.1),y=p.y-p.u*.2;o.kick((Math.random()-.5)*2,2);o.buzz(8);fx.impact(p.x,y,p.u*.28,{color:'#ff8fa8',n:.5});show('poof',p.x,y,p.u*.6,.32);spray(p.x,y,5,['#fff','#ffb0c4'],p.u*2.4,{r:p.u*.04,up:p.u*.5,life:.35});if(q.big)o.shake(5);sound('swap')},
     breach({o:q}){breach=1;sound('mallet');o.kick(0,q.big?12:6);o.buzz(q.big?50:22);o.shake(q.big?12:4);const p=at(q.x||0,BACK);show('boom',p.x,L.wall-p.u*.1,p.u*(q.big?1.4:.8),.42);spray(p.x,L.wall,10,['#fff4dc','#e8c391','#ff9a5a'],p.u*2.6,{r:p.u*.05,up:p.u*1.2,g:p.u*4,life:.5})},
     sign({m:v}){shout('×'+v+' 문이 떴다!','#ffe14a',1.5);sound('title')},
     flood(){shout('총공격이다!','#ffc0cc',1.4);sound('roll');o.shake(12)},
     king({o:q}){sound('roll');o.shake(q.boss?20:12);if(q.boss){sound('title');shout('대장이다!','#ff9ab0',1.6)}},
     lost(){sad=.001;o.shake(24);o.flash(.3);sound('mallet');for(let i=0;i<5;i++)show('boom',L.w*(.1+.2*i),L.wall-10,L.R*(.7+Math.random()*.5),.5+Math.random()*.3);for(let i=0;i<30;i++)fx.add({kind:'dot',x:Math.random()*L.w,y:L.wall,vx:(Math.random()-.5)*200,vy:-120-Math.random()*240,g:620,life:1,r:5+Math.random()*7,color:['#fff4dc','#e8c391','#c99464'][i%3]})}
   };

   // The army itself: everyone keeps their own place behind Dream. A big army
   // is shown by fewer, larger soldiers and the number under it.
   const crew=n=>Math.round(n<14?n-1:Math.min(deep()?24:46,13+(deep()?2.4:7)*Math.log2(n/13)));
   function crowd(dt){
     const want=crew(m.n),w=m.wide();
     while(pals.length<want){const i=pals.length,a=Math.random()*TAU;pals.push({k:(i*5+level)%8,x:m.x+Math.cos(a)*w*.3,z:-.2+Math.sin(a)*w*.2,a:Math.random()*9,q:9+Math.random()*7,s:0,wait:boomT?i*.012:0})}
     while(pals.length>want){const p=pals.pop(),b=at(p.x,p.z);war?.fell({pal:p.k,x:p.x,z:p.z},-1);if(puffs<16){puffs++;show('poof',b.x,b.y-b.u*.18,b.u*.5,.32)}}
     const n=pals.length;
     pals.forEach((p,i)=>{
       const a=i*2.39996+.5,r=(w+.02)*(deep()?1.5:1)*Math.sqrt((i+.8)/Math.max(5,n));p.wait-=dt;
       const tx=m.x+Math.cos(a)*r,tz=(deep()?-.30:-.12)-w*(deep()?.42:.5)+Math.sin(a)*r*.62,f=Math.min(1,dt*p.q);p.x+=(tx-p.x)*f;p.z+=(tz-p.z)*f;if(p.wait<=0)p.s+=(1-p.s)*Math.min(1,dt*11)
     })
   }
   let near=null,seenFace='';
   function tick(dt,stick,w,h){
     layout(w,h);t+=dt;puffs=Math.max(0,puffs-dt*60);
     // Nobody marches before the toys are out of their box.
     if(!ready){wait+=dt;if((deep()?war.ready:warm().every(Boolean))||wait>(deep()?20:7)){ready=1;land=L=null;layout(w,h)}else return}
     if(stick?.x)m.to+=stick.x*3.9*dt;
     if(!joy&&!sad)m.step(dt);for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     if(m.offer&&!o.busy){drag=null;o.pick(m.offer.map(k=>({name:CARDS[k][0],line:CARDS[k][1],pic:CARDS[k][2],rare:!!CARDS[k][3]})),i=>m.choose(i),'행운 카드!')}
     // The wheel of the nearest spinning door ticks as it slows down.
     near=m.items.find(q=>q.list&&q.z<4.5&&m.x>=q.x0&&m.x<q.x1);if(near){const s=near.id+word(face(near));if(s!==seenFace){seenFace=s;sound('tap')}}
     if(joy)joy+=dt;if(sad)sad+=dt;chainT-=dt;boomT=Math.max(0,boomT-dt);flare=Math.max(0,flare-dt*1.6);breach=Math.max(0,breach-dt*3);kick=Math.max(0,kick-dt*5);sore=Math.max(0,sore-dt);wind=m.gust?m.gust.dir:0;
     while(ghosts.length&&t-ghosts[0].t0>.3)ghosts.shift();while(zaps.length&&t-zaps[0].t0>.16)zaps.shift();while(falls.length&&t-falls[0].t0>.3)falls.shift();
     crowd(dt);fx.tick(dt);glitter(dt);
     const gap=m.n-shown;shown=Math.abs(gap)<1?m.n:shown+gap*Math.min(1,dt*(gap>0?7:14));
     big=Math.max(0,big-dt*2.2);lean+=((m.to-m.x)-lean)*Math.min(1,dt*9);tipT=Math.max(0,tipT-dt);if(banner&&(banner.t+=dt)>banner.sec)banner=null
   }
   // Lightning and falling stars, made of light.
   function strikes(c){
       const g=G();for(const z of zaps){const k=1-(t-z.t0)/.16,pts=z.pts.map(([x,d])=>{const p=at(x,d);return[p.x,p.y-p.u*.22,p.u]});
         for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1,u]=pts[i],l=Math.hypot(x1-x0,y1-y0),e=Math.atan2(x1-x0,y0-y1),W=Math.min(l*.42,u*.42)*(1+m.lv*.12);g.put(K.BOLT,(x0+x1)/2,(y0+y1)/2,W,l/2*1.06,e,0,'#ffb01e',.45+.55*k,i+z.t0%7);g.put(K.BOLT,(x0+x1)/2,(y0+y1)/2,W*.8,l/2*1.04,e,0,'#8a9aff',.8*k,i+3+z.t0%5)}
         for(const [x,y,u] of pts){g.lamp(x,y,u*1.5,'#ffd86a',k);g.put(K.GLOW,x,y,u*.55,u*.55,0,0,'#ffc83a',.6*k);g.put(K.GLINT,x,y,u*.6*k,u*.6*k,t*9,0,'#fff0a0',k)}}
       for(const f of falls){const k=(t-f.t0)/.3,x=f.x+f.u*1.5*(1-k),y=f.y-f.u*6*(1-k),h=f.u*1.05;g.put(K.FIREBALL,x+h*.24,y-h*.95,f.u*.29,h,Math.PI+.24,0,'#ff7a1a',1,f.t0);g.lamp(x,y,f.u*2.6,'#ffb03a',1);g.lamp(f.x,f.y,f.u*2.6*k,'#ffb03a',k,.45);if(k>.9&&!f.q){f.q=1;g.quake(f.x,f.y,f.u*.6,.012)}}
   }
   function forks(c,z){
       const pts=z.pts.map(([x,d])=>{const p=at(x,d);return[p.x,p.y-p.u*.22,p.u]}),k=1-(t-z.t0)/.16;c.lineJoin='round';c.lineCap='round';
       const path=[],twigs=[];for(let i=1;i<pts.length;i++){const [x0,y0,u]=pts[i-1],[x1,y1]=pts[i],N=Math.max(3,Math.min(12,Math.round(Math.hypot(x1-x0,y1-y0)/u*4)));for(let j=0;j<N;j++){const q=[x0+(x1-x0)*j/N+(j?(Math.random()-.5)*u*.26:0),y0+(y1-y0)*j/N+(j?(Math.random()-.5)*u*.14:0)];path.push(q);if(j&&Math.random()<.4)twigs.push([q,[q[0]+(Math.random()-.5)*u*.5,q[1]-Math.random()*u*.24],[q[0]+(Math.random()-.5)*u*.9,q[1]-Math.random()*u*.45]])}}path.push(pts[pts.length-1]);
       const g=1+m.lv*.1;c.globalCompositeOperation='source-over';for(const [wd,col,a] of[[.088,'#7a2f12',.6],[.066,'#ffa51e',1],[.040,'#ffe25a',1],[.016,'#ffffff',1]]){c.globalAlpha=a*(.4+.6*k);c.strokeStyle=col;c.lineWidth=L.R*wd*g;c.beginPath();for(const [x,y] of path)c.lineTo(x,y);c.stroke();if(wd<.07){c.lineWidth*=.5;for(const q of twigs){c.beginPath();for(const [x,y] of q)c.lineTo(x,y);c.stroke()}}}
       c.globalCompositeOperation='lighter';for(const [x,y,u] of pts)light(x,y,u*.62,'#6a74ff',.42*k)
   }
   function draw(c,w,h){
     // The light went out (a weak device, or a lost picture): lay the plain one out afresh.
     if(wasDeep!==!!deep()){wasDeep=!!deep();L=null;land=null}
     layout(w,h);
     if(deep()&&ready){const T={L,t,dpr:o.dpr,ghosts,joy,sad,king,pals,shown,big,beat:1+Math.abs(pen.jelly(t-growT,.28)),flare,kick,lean,sore,breach,poor:o.poor,shots(){for(const s of m.shots)shot(c,s)},ray(){ray(c)},sky(){strikes(c)}};if(war.draw(c,w,h,T)){above2(G().words(c),w,h);return}}
     if(!land)scene();c.drawImage(o.layer('land',land,c=>c.drawImage(land,0,0,w,h)),0,0,w,h);above(c);ripples(c);if(!ready){wall(c);text(c,'준비하고 있어요',w/2,h*.45,Math.min(26,w*.06),'#fff',INK,.2);return}
     c.imageSmoothingQuality='low';zoom=c.getTransform().a;G()?.at(c);
     for(const q of m.zones)zone(c,q);
     const items=[];
     for(const q of m.items){
       const d=q.z;if(d<-1.2)continue;
       if(q.t==='gate')items.push({d:d-.01,f:()=>gate(c,q,d)});else if(q.t==='one')items.push({d,f:()=>pick(c,q,d)});
       else items.push({d:d+.01,f:()=>({ice,crate:gift,arch,hoop,rock:boulder})[q.t](c,q,d)})
     }
     for(const g of ghosts)items.push({d:0,f:()=>gate(c,g.q,0,Math.min(1,(t-g.t0)/.3))});
     for(const q of m.foes)items.push({d:q.z,f:()=>q.king?boss(c,q,q.z):grunt(c,q,q.z)});
     if(joy&&king)items.push({d:king.z,f:()=>boss(c,king,king.z)});
     for(const s of m.shots)items.push({d:s.z,f:()=>shot(c,s)});
     const small=.52-.06*Math.min(1,pals.length/40);
     pals.forEach((p,i)=>items.push({d:p.z,f(){
       const b=at(p.x,p.z),k=p.s<.02?0:p.s*(1+.35*Math.sin(Math.min(1,p.s)*Math.PI)),hop=Math.abs(Math.sin(t*8+p.a))*b.u*(joy?.16:.02);
       if(!k)return;dark(c,b.x,b.y,b.u*.12*k,b.u*.05*k,.5);
       if(joy>.5)pen.toy(c,MATES[p.k]+'-cheer',t*11+p.a,b.x,b.y-hop,b.u*small*1.16,{flip:i%2});else{const j=Math.sin(t*16+p.a*2)*.05+pen.jelly(t-growT-(i%9)*.022,-.26);toy(c,'pal'+p.k,t*9+p.a,b.x,b.y-hop,b.u*small*k*(1+j),.9,'',(1-j)/(1+j))}
     }}));
     items.push({d:LEAD-.01,f:()=>captain(c)});items.push({d:LEAD+.02,f:()=>ray(c)});
     items.sort((a,b)=>b.d-a.d);let i=0;c.save();c.beginPath();c.rect(0,0,w,L.top+2);c.clip();for(;i<items.length&&items[i].d>L.brow;i++)items[i].f();c.restore();for(;i<items.length;i++)items[i].f();c.globalAlpha=1;
     // Toys that were hit fly off, and then everything that shines.
     for(const q of flung){const k=t-q.t0;c.save();c.globalAlpha=1-(k/.55)**3;c.translate(q.x+q.vx*k,q.y+q.vy*k+q.h*9*k*k);c.rotate(q.spin*k);if(ART[q.n])toy(c,q.n,q.f,0,0,q.h*(1-k*.5),.55,q.col);else kin(c,q.n,4,0,q.h*.3,q.h*.72*(1-k*.5),{col:q.col});c.restore()}
     films(c,false);if(!look.night&&!look.lava)glints(c);c.save();c.globalCompositeOperation='lighter';films(c,true);if(look.night||look.lava)glints(c);
     if(G())strikes(c);else for(const z of zaps)forks(c,z);
     if(!G())for(const f of falls){const k=(t-f.t0)/.3,x=f.x+f.u*2.2*(1-k)*.3,y=f.y-f.u*3.4*(1-k)*.3;c.globalAlpha=1-k;c.save();c.translate(x,y);c.rotate(-2.57);toy(c,'fire',t*18,0,0,f.u*3.2,.2);c.restore();light(f.x,f.y,f.u*1.6,'#ffb03a',1-k)}
     c.globalAlpha=1;c.restore();shine(c,w,h);
     const top=G()?G().words(c):c;for(const [s,x,y,z,edge,a] of words){top.globalAlpha=a;num(top,s,x,y,z,edge)}words=[];top.globalAlpha=1;
     wall(c);const c0=c;c=top;
     // How many we are, under the army where it hides nobody.
     const wd=m.wide(),foot=at(m.x,-.14-wd*.5-(pals.length?(wd+.02)*.62:.05)),s=count(Math.round(shown)),z=L.R*(.19+.05*Math.min(1.4,big))*(1+Math.abs(pen.jelly(t-growT,.28)));
     c.font='700 '+z+'px '+pen.FONT;const tw=c.measureText(s).width+z*.9,tx=Math.max(tw/2+6,Math.min(w-tw/2-6,foot.x)),ty=Math.min(L.wall-z*.42,foot.y+z*.62);round(c,tx-tw/2,ty-z*.66,tw,z*1.32,z*.66);c.fillStyle='#fff';c.fill();panel(c,tx-tw/2+3,ty-z*.66+3,tw-6,z*1.32-6,z*.6,'#5bb8ff','#2470d0');num(c,s,tx,ty+1,z,'#123a80');
     fx.draw(c0);air?.draw(c0);
     above2(c,w,h)
   }
   // What is said over everything.
   function above2(c,w,h){
     if(breach>0||m.gate<6&&!m.done){const k=Math.max(breach,m.gate<6?.35+.25*Math.sin(t*7):0),g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.42,w/2,h/2,Math.hypot(w,h)*.56);g.addColorStop(0,'#ff305000');g.addColorStop(1,'rgba(255,48,80,'+k*.45+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     if(first&&m.t<5&&!drag?.moved){const k=Math.sin(t*2.6),x=w/2+k*L.R*.5,y=L.cy-L.R*1.25-44;c.save();c.globalAlpha=Math.min(1,5-m.t);c.strokeStyle='#ffffffd0';c.lineWidth=7;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(w/2-L.R*.5,y);c.lineTo(w/2+L.R*.5,y);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(x,y,15,0,TAU);c.fill();c.stroke();c.restore()}
     if(banner){const k=Math.min(1,banner.t*6),q=banner.t>banner.sec-.25?(banner.sec-banner.t)/.25:1,n=banner.s.length;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,L.top+(L.flat?h*.09:h*.055),Math.min(36,w/(n+4),h*(L.flat?.085:.06))*Math.max(.3,pen.pop(Math.min(1,banner.t*2.2))),banner.color,INK,.26);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=L.cy-L.R*1.25;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   const down=x=>{drag={x0:x,from:m.to,moved:false}};
   function move(x){
     if(!drag||!L)return;const lim=1-m.wide()*.6;let to=drag.from+(x-drag.x0)/(L.R*.66);
     if(Math.abs(x-drag.x0)>3)drag.moved=true;if(!drag.moved)return;
     // Past the edge, turning back answers at once.
     if(Math.abs(to)>lim){to=Math.sign(to)*lim;drag.from=to;drag.x0=x}m.to=to
   }
   // A tap without a slide walks to that spot.
   const up=x=>{if(drag&&!drag.moved&&L)m.to=(x-L.w/2)/L.R;drag=null};
   const HINT=['다음 판엔 운이 다를 거예요!','선물 상자를 쏘면 공격이 바뀌어요','물음표는 대박 아니면 허탕!','빛나는 문으로 쏘면 불이 늘어요','폭탄 심술이를 먼저 쏴 봐요'];
   const MOODS=[{amb:[.84,.82,.90],shade:[.01,.02,.06],sun:[.05,.035,0]},{amb:[.88,.84,.84],shade:[.02,.02,.05],sun:[.055,.04,0]},{amb:[.88,.80,.82],shade:[.04,.01,.05],sun:[.05,.03,0]},{amb:[.78,.76,.92],shade:[.01,.01,.07],sun:[0,0,.02]},{amb:[.80,.72,.78],shade:[.05,.01,.04],sun:[.03,.01,0]}][P.land];
   return {model:m,tick,draw,mood:f=>deep()?war.mood(f):({...MOODS,amb:MOODS.amb.map(v=>v+f*.35),sat:1.0,curve:.42,edge:.46,glow:1.0}),down,move,up,cancel(){drag=null},
     get over(){return over||=m.done&&(m.done.won?{won:true,marks:m.marks(),met:[...m.met],title:P.boss?'대장을 쫓아냈어요!':'성문을 지켰어요!',line:'군사 '+count(m.most)+'명',wait:2400}:{won:false,met:[...m.met],title:'성문이 뚫렸어요',part:m.part(),line:HINT[m.seed%HINT.length],pic:'dream-dizzy',wait:1100})},
     hud(){
       const k=m.lv,part=k>=TOP?1:(m.ember-(GROW[k-1]||0))/(GROW[k]-(GROW[k-1]||0));
       return '<span class="plFire"><i style="width:'+Math.round(100*Math.min(1,part))+'%"></i>'+(ready?'<img src="'+url(m.arm)+'" alt="">':'')+'<b>'+ARMS[m.arm].name+'</b><u>'+(k+1)+'</u></span><span class="plNeed">'+Array.from({length:m.waves+1},(_,i)=>'<i class="'+(i<m.wave-1||m.flood?'on':i===m.wave-1?'now':'')+'"></i>').join('')+'</span>'
     }}
 }
 return Object.freeze({LIT:true,FAR,GATE,GROW,ARMS,ART,CARDS,FOES,CHIEF,plan,goals,sheets,nice,after,power,face,pilot,count,model,create,warm})
})();
