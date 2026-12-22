// 눈나라 모닥불: a snowed-in field with one small fire. Dream chops wood, feeds
// the fire and the warm circle grows; whoever is frozen inside it thaws and
// starts to help. Blizzards eat the fire and send snow imps to put it out.
// When the fire is big enough the whole field turns to spring at once.
// `model` holds every rule and knows nothing about the screen.
globalThis.PlaySnow=(()=>{
 'use strict';
 const WARM=[0,128,186,244,302,358,412,462],NEED=[0,8,12,16,20,24,28];
 const REACH=50,GRACE=6;
 const plan=level=>({
   goal:Math.min(7,3+Math.floor((level+1)/3)),
   burn:1.7+Math.min(1.55,level*.075),
   wait:level<3?24:Math.max(15,22-level*.3),
   storm:Math.min(16,8+level*.4),
   imps:level<2?2:Math.min(16,2+Math.ceil(level*.75)),
   // From the third stage the last growth calls one great storm: outlast it.
   last:level>=3,king:level>=4
 });

 function model(level,dice){
   const p=plan(level),field=WARM[p.goal]+130;
   const m={level,plan:p,field,t:0,fire:1,grow:0,fuel:72,low:72,out:0,trees:[],ice:[],pals:[],imps:[],pads:[],flights:[],events:[],
     me:{x:0,y:74,dx:0,dy:1,step:0,logs:0,cap:6,chop:0,power:1,cold:100,frozen:0,froze:0,busy:0,moving:false},
     storm:0,next:p.wait,storms:0,final:false,kingDue:false,chain:0,chainT:0,bonus:0,spring:0,done:null};
   const say=(k,x,y,n)=>m.events.push({k,x,y,n});
   // Trees stand in loose clumps: some always near the fire, the rest further out.
   const clear=(x,y,r)=>m.trees.every(o=>Math.hypot(o.x-x,o.y-y)>r)&&m.ice.every(o=>Math.hypot(o.x-x,o.y-y)>r);
   // One friend sleeps inside every ring the fire will reach.
   let turn=dice()*6.28;
   for(let i=2;i<=p.goal;i++){
     const n=i>5?2:1;
     for(let k=0;k<n;k++){
       turn+=2.1+dice()*.9;
       const r=WARM[i]-34;m.ice.push({x:Math.cos(turn)*r,y:Math.sin(turn)*r*.92,who:(level*3+m.ice.length)%8,at:i,open:0})
     }
   }
   for(let i=0,tries=0;i<12+p.goal*4&&tries<900;tries++){
     const a=dice()*6.28,r=i<5?150+dice()*60:170+dice()*(field-205),x=Math.cos(a)*r,y=Math.sin(a)*r;
     if(!clear(x,y,i<5?52:44)||Math.hypot(x,y-74)<60)continue;
     m.trees.push({x,y,wood:3,back:0,hit:0,seed:dice(),size:.9+dice()*.3});i++
   }
   m.pads.push({kind:'bag',x:-104,y:58,need:6,paid:0,lv:0,max:3},{kind:'axe',x:104,y:58,need:6,paid:0,lv:0,max:3});
   // A smaller fire warms a smaller circle, so a storm bites at once.
   m.warm=()=>m.spring?WARM[m.fire]+m.spring*(field+260):WARM[m.fire]*(.74+.26*Math.min(1,m.fuel/70));
   const inside=(o,extra=0)=>Math.hypot(o.x,o.y)<m.warm()+extra;
   const toward=(o,x,y,v,dt)=>{const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);if(d<2)return 0;const q=Math.min(d,v*dt);o.x+=dx/d*q;o.y+=dy/d*q;o.face=dx;o.step=(o.step||0)+q*.09;return d-q};

   function bloom(){m.spring=.0001;m.storm=0;m.imps.forEach(i=>say('puff',i.x,i.y));m.imps=[];say('spring',0,0)}
   function feed(){
     m.fuel=Math.min(100,m.fuel+7);m.out=0;
     if(m.fire<p.goal){
       m.grow++;
       if(m.grow>=NEED[m.fire]){
         m.grow=0;m.fire++;m.fuel=Math.max(m.fuel,86);say('grow',0,0,m.fire);
         if(m.fire<p.goal)m.next=Math.min(m.next,9);
         else if(p.last){m.final=true;m.storm=0;m.next=4;m.warned=false}
         else bloom()
       }
     }
     say('feed',0,0)
   }
   function chop(tree,power=1){
     const n=Math.min(tree.wood,power);tree.wood-=n;tree.hit=.25;
     if(!tree.wood){tree.back=15;say('fell',tree.x,tree.y)}
     return n
   }
   function hurt(n,x,y){m.fuel=Math.max(0,m.fuel-n);say('douse',x,y,n)}

   function hero(dt,stick){
     const me=m.me;
     if(me.frozen>0){
       me.frozen-=dt;
       if(me.frozen<=0){me.x=0;me.y=74;me.cold=70;say('saved',0,74)}
       return
     }
     const v=Math.hypot(stick.x,stick.y);me.moving=v>.08;
     if(me.moving){
       const speed=178*(inside(me)?1:.9)*Math.min(1,v);
       me.dx=stick.x/v;me.dy=stick.y/v;me.x+=me.dx*speed*dt;me.y+=me.dy*speed*dt;me.step+=speed*dt*.1;
       const r=Math.hypot(me.x,me.y);if(r>field){me.x*=field/r;me.y*=field/r}
       // The fire itself and tree trunks push back softly.
       if(r<34){const a=Math.atan2(me.y,me.x);me.x=Math.cos(a)*34;me.y=Math.sin(a)*34}
     }
     const warm=inside(me)||m.spring;
     me.cold=Math.max(0,Math.min(100,me.cold+(warm?38:m.storm>0?-11:-5.5)*dt));
     if(!me.cold){me.frozen=2.6;me.froze++;m.fuel=Math.max(4,m.fuel-10);say('freeze',me.x,me.y,me.logs);me.logs=0;return}
     if(m.spring)return;
     me.chop=Math.max(0,me.chop-dt);me.busy=Math.max(0,me.busy-dt);
     const r=Math.hypot(me.x,me.y);
     if(!me.chop){
       if(r<76&&me.logs){me.logs--;me.chop=.09;m.flights.push({x:me.x,y:me.y-46,t:0,to:'fire'});return}
       const pad=m.pads.find(q=>q.lv<q.max&&Math.hypot(q.x-me.x,q.y-me.y)<34);
       if(pad&&me.logs&&!me.moving){
         me.logs--;pad.paid++;me.chop=.1;say('pay',pad.x,pad.y);
         if(pad.paid>=pad.need){
           pad.lv++;pad.paid=0;pad.need+=5;
           if(pad.kind==='bag')me.cap+=4;else me.power++;
           say('upgrade',pad.x,pad.y,pad.kind)
         }
         return
       }
       const tree=me.logs<me.cap&&nearest(m.trees.filter(t=>t.wood),me,REACH);
       if(tree){
         const got=Math.min(me.cap-me.logs,chop(tree,me.power));
         me.logs+=got;me.chop=.42;me.busy=.3;say('chop',tree.x,tree.y,got);
         if(me.logs===me.cap)say('full',me.x,me.y)
       }
     }
     m.chainT=Math.max(0,m.chainT-dt);if(!m.chainT)m.chain=0;
     for(const i of m.imps)if(!i.stun&&Math.hypot(i.x-me.x,i.y-me.y)<(i.king?50:36)){
       const a=Math.atan2(i.y-me.y,i.x-me.x);i.hp--;i.stun=.45;i.kx=Math.cos(a)*(i.king?150:260);i.ky=Math.sin(a)*(i.king?150:260);
       say('bump',i.x,i.y,i.hp);
       if(i.hp<=0){m.chain++;m.chainT=2.4;i.gone=1;m.bonus++;say(i.king?'kingdown':'pop',i.x,i.y,m.chain);
         const gift=i.king?10:m.chain%3===0?2:0;if(gift){me.logs=Math.min(me.cap+6,me.logs+gift);say('gift',i.x,i.y,gift)}}
     }
   }
   const nearest=(list,o,far=1e9)=>{let best=null;for(const t of list){const d=Math.hypot(t.x-o.x,t.y-o.y);if(d<far){far=d;best=t}}return best};

   // Thawed friends fetch wood by themselves, but stay by the fire in a storm.
   function helpers(dt){
     m.pals.forEach((f,i)=>{
       const home=i/m.pals.length*6.28+.6,hx=Math.cos(home)*66,hy=Math.sin(home)*58+8;
       if(m.spring){f.dance=1;toward(f,hx*1.5,hy*1.5,90,dt);return}
       if(m.storm>0){f.job=null;f.logs=0;f.cold=1;f.rest=!toward(f,hx,hy,105,dt);return}
       f.cold=0;f.rest=false;
       if(f.logs){if(toward(f,hx*.7,hy*.7,74,dt)<8){f.logs--;f.wait=.25;m.flights.push({x:f.x,y:f.y-34,t:0,to:'fire'})}return}
       if(f.wait>0){f.wait-=dt;f.rest=true;return}
       if(!f.job||!f.job.wood)f.job=nearest(m.trees.filter(t=>t.wood&&inside(t,70)&&!m.pals.some(o=>o!==f&&o.job===t)),f);
       if(!f.job){f.rest=!toward(f,hx,hy,60,dt);return}
       if(toward(f,f.job.x+(f.x<f.job.x?-26:26),f.job.y+6,74,dt)<6){
         f.swing=(f.swing||0)+dt;
         if(f.swing>1.7){f.swing=0;f.logs=chop(f.job);say('palchop',f.job.x,f.job.y)}
       }
     })
   }
   function storms(dt){
     if(m.storm>0){
       m.storm-=dt;
       if(m.spawn>0&&(m.spawnT-=dt)<=0){
         m.spawn--;m.spawnT=m.storm*.8/(m.spawn+1.5);
         const king=m.kingDue&&m.spawn===0,a=dice()*6.28,r=Math.min(field+30,m.warm()+210);
         if(king)m.kingDue=false;
         m.imps.push({x:Math.cos(a)*r,y:Math.sin(a)*r,hp:king?6:1,king,stun:0,melt:0,seed:dice()*9});say(king?'king':'imp',Math.cos(a)*r,Math.sin(a)*r)
       }
       if(m.storm<=0){if(m.final)return bloom();m.next=p.wait;say('calm',0,0)}
     }else if((m.next-=dt)<=0){
       m.storm=p.storm*(m.final?1.25:1);m.storms++;m.wave=m.spawn=m.final?Math.ceil(p.imps*1.4):Math.min(p.imps,Math.ceil(p.imps*(.4+m.storms*.2)));m.spawnT=1.2;m.kingDue=p.king&&m.final;if(m.kingDue)m.spawn++;say('storm',0,0)
     }else if(m.next<4&&!m.warned){m.warned=true;say('warn',0,0,m.final)}
     if(m.storm>0)m.warned=false;
     for(const i of m.imps){
       if(i.stun>0){i.stun=Math.max(0,i.stun-dt);i.x+=i.kx*dt;i.y+=i.ky*dt;continue}
       // Warm air slows an imp and slowly melts it.
       const warm=inside(i);toward(i,0,0,(i.king?30:46)*(warm?.72:1),dt);
       if(warm&&!i.king&&(i.melt+=dt)>7.5){i.gone=1;say('puff',i.x,i.y)}
       if(Math.hypot(i.x,i.y)<34){i.gone=1;hurt(i.king?34:12,i.x,i.y)}
     }
     m.imps=m.imps.filter(i=>!i.gone)
   }

   m.step=(dt,stick={x:0,y:0})=>{
     if(m.done)return;
     m.t+=dt;hero(dt,stick);helpers(dt);
     for(const t of m.trees){t.hit=Math.max(0,t.hit-dt);if(!t.wood&&!m.spring&&(t.back-=dt)<=0){t.wood=3;t.hit=.3}}
     for(const f of m.flights){f.t+=dt*2.6;if(f.t>=1)feed()}
     m.flights=m.flights.filter(f=>f.t<1);
     for(const o of m.ice){
       if(o.open||!inside(o,6))continue;
       o.open=1;m.pals.push({who:o.who,x:o.x,y:o.y,step:0,face:1,logs:0,wait:1.1});say('thaw',o.x,o.y,o.who)
     }
     m.ice=m.ice.filter(o=>!o.open);
     if(m.spring){
       m.spring=Math.min(1,m.spring+dt/2.4);
       if(m.spring===1&&!m.ending)m.ending=m.t;
       if(m.ending&&m.t-m.ending>1.5)m.done={won:true,stars:Math.max(1,3-(m.me.froze>0)-(m.low<10))};
       return
     }
     storms(dt);
     m.fuel=Math.max(0,m.fuel-p.burn*(1+.1*m.fire)*(m.storm>0?1.9:1)*dt);m.low=Math.min(m.low,m.fuel);
     if(!m.fuel){
       if(!m.out)say('ember',0,0);
       m.out+=dt;if(m.out>=GRACE)m.done={won:false}
     }else m.out=0
   };
   return m
 }

 // ---------------------------------------------------------------- picture
 let snowTile,grassTile,pines;
 const sheet=(w,h=w)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return[v,v.getContext('2d')]};
 function prepare({round,TAU}){
   if(snowTile)return;
   const D=HavenPlay.dice(7);let g;
   const wrap=(size,x,y,r,f)=>{for(const ox of[-size,0,size])for(const oy of[-size,0,size])if(x+ox>-r&&x+ox<size+r&&y+oy>-r&&y+oy<size+r)f(x+ox,y+oy)};
   {const [v,c]=sheet(512);c.fillStyle='#e6f1fc';c.fillRect(0,0,512,512);
    for(let i=0;i<34;i++){const x=D()*512,y=D()*512,r=36+D()*70,q=D()<.5?'255,255,255':'188,212,242';wrap(512,x,y,r,(a,b)=>{g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba('+q+',.42)');g.addColorStop(1,'rgba('+q+',0)');c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2)})}
    for(let i=0;i<46;i++){const x=D()*512,y=D()*512;wrap(512,x,y,24,(a,b)=>{c.strokeStyle='rgba(150,182,222,.34)';c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.arc(a,b,9+(i%5)*2,.35,2.5);c.stroke()})}
    for(let i=0;i<150;i++){c.fillStyle='rgba(255,255,255,.95)';c.beginPath();c.arc(D()*512,D()*512,.7+D()*1.5,0,TAU);c.fill()}
    snowTile=v}
   {const [v,c]=sheet(512);c.fillStyle='#9ed95f';c.fillRect(0,0,512,512);
    for(let i=0;i<34;i++){const x=D()*512,y=D()*512,r=34+D()*70,q=D()<.5?'196,238,120':'122,194,74';wrap(512,x,y,r,(a,b)=>{g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba('+q+',.5)');g.addColorStop(1,'rgba('+q+',0)');c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2)})}
    for(let i=0;i<230;i++){const x=D()*512,y=D()*512;c.strokeStyle=D()<.5?'#7cc24a':'#c4ee84';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(x-4,y);c.lineTo(x-6,y-6);c.moveTo(x,y);c.lineTo(x,y-9);c.moveTo(x+4,y);c.lineTo(x+7,y-6);c.stroke()}
    for(let i=0;i<54;i++){const x=12+D()*488,y=12+D()*488,r=3+D()*2.2,col=D.pick(['#fff','#ff9cc0','#ffe06a','#c9a6ff','#ff8a7a']);for(let k=0;k<5;k++){c.fillStyle=col;c.beginPath();c.arc(x+Math.cos(k*1.257)*r,y+Math.sin(k*1.257)*r,r*.72,0,TAU);c.fill()}c.fillStyle=col==='#ffe06a'?'#f09a2a':'#ffcf3a';c.beginPath();c.arc(x,y,r*.62,0,TAU);c.fill()}
    grassTile=v}
   // Snowy pines: three looks, each drawn once.
   pines=[0,1,2].map(k=>{
     const [v,c]=sheet(200,250);c.translate(100,232);
     g=c.createLinearGradient(-12,0,12,0);g.addColorStop(0,'#a56a3c');g.addColorStop(1,'#6e3f22');c.fillStyle=g;round(c,-11,-42,22,44,6);c.fill();
     const tiers=[[74,-22,-104],[59,-74,-150],[42,-122,-196]];
     tiers.forEach(([w,y0,y1],i)=>{
       const path=dy=>{c.beginPath();c.moveTo(0,y1+dy);c.quadraticCurveTo(w*.42,y0-46+dy,w,y0-5+dy);const n=5;for(let q=0;q<n;q++){const x0=w-q*2*w/n,x1=w-(q+1)*2*w/n;c.quadraticCurveTo((x0+x1)/2,y0+13+dy,x1,y0-5+dy)}c.quadraticCurveTo(-w*.42,y0-46+dy,0,y1+dy);c.closePath()};
       g=c.createLinearGradient(-w,0,w,0);const q=[['#4fc0a0','#1f7f78'],['#57b98a','#237a5e'],['#5cb6c4','#277892']][k];g.addColorStop(0,q[0]);g.addColorStop(1,q[1]);
       path(0);c.fillStyle='#17535a44';c.save();c.translate(0,7);c.fill();c.restore();path(0);c.fillStyle=g;c.fill();
       c.save();path(0);c.clip();c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,y1-8);c.lineTo(w*.52,y0-38);
       c.quadraticCurveTo(w*.36,y0-22,w*.24,y0-36);c.quadraticCurveTo(w*.08,y0-14,-w*.08,y0-34);c.quadraticCurveTo(-w*.26,y0-16,-w*.4,y0-34);c.lineTo(-w*.6,y0-30);c.closePath();c.fill();
       c.fillStyle='rgba(168,204,240,.5)';c.beginPath();c.moveTo(w*.1,y1);c.lineTo(w*.52,y0-38);c.quadraticCurveTo(w*.36,y0-22,w*.24,y0-36);c.closePath();c.fill();c.restore()
     });
     return v
   })
 }

 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,shade,glow,star,heart,dream,friend,pic}=pen;
   prepare(pen);
   const m=model(level,HavenPlay.dice(level*97+5)),fx=o.sparks(240);
   const flakes=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*2.6,v:.05+Math.random()*.08}));
   let t=0,cam={x:0,y:40},tip='',tipT=0,ringR=m.warm(),storm=0,pulse=0,steps=0,banner=null;
   const learned={chop:!first,feed:!first,storm:false};
   const say=(s,sec=3)=>{tip=s;tipT=sec};
   const shout=(s,color='#fff',sec=1.7)=>banner={s,color,t:0,sec};
   if(first)say('나무 옆에 서 있어요!',9);else shout('친구 '+m.ice.length+'명을 구해요!','#fff3b0');
   const ON={
     chop(e){sound('mallet');fx.burst(e.x,e.y-34,5,{color:['#fff','#dff0ff'],r:5,speed:80});if(e.n)fx.say(m.me.x,m.me.y-86,'+'+e.n,20,'#ffe9a8');if(!learned.chop){learned.chop=true;say('가방이 차면 모닥불로!',9)}},
     palchop(e){fx.burst(e.x,e.y-30,3,{color:'#fff',r:4,speed:60})},
     fell(e){sound('sweep');fx.burst(e.x,e.y-20,12,{color:['#fff','#cfe6ff','#8fd0b0'],r:7,speed:130})},
     full(e){fx.say(e.x,e.y-104,'가득!',20,'#ffd84a')},
     feed(){pulse=1;sound('stone');fx.burst(0,-26,5,{color:['#ffd84a','#ff8a3d'],r:5,speed:90,up:80,g:-40});if(!learned.feed){learned.feed=true;say('더 넣으면 불이 커져요!',6)}},
     grow(e){sound('ignite');sound('power');o.shake(12);o.flash(.45);o.hold(.12);fx.add({kind:'ring',color:'#ffe58a',r:WARMTH(e.n)*1.5,life:.9});fx.burst(0,-30,34,{kind:'star',color:['#ffd84a','#ff9a3d','#fff'],r:9,speed:280,up:120});shout('불이 커졌어요!','#ffe58a')},
     thaw(e){sound('twinkle');sound('hello');fx.burst(e.x,e.y-30,22,{color:['#bfeaff','#fff','#8fd4ff'],r:8,speed:210,up:90});fx.burst(e.x,e.y-50,6,{kind:'heart',color:'#ff7fa0',r:9,speed:90,up:80,g:20});fx.say(e.x,e.y-96,'고마워!',24,'#fff','#d0426a')},
     warn(e){sound('roll');shout(e.n?'마지막 눈보라!':'눈보라가 와요!','#cfe9ff',2.4);if(!learned.storm){learned.storm=true;say('장작을 미리 넣어요!',4)}},
     storm(){sound('sweep');o.shake(8)},
     calm(){sound('settle');shout('버텼어요!','#ffe58a')},
     imp(e){if(level<3&&m.storms===1)say('눈꼬마를 콩! 밀어요',4)},
     king(){sound('beat',3);shout('눈덩이 대왕!','#ff9ab0');o.shake(14)},
     bump(e){sound(e.n>0?'beat':'pop',3);o.shake(e.n>0?7:4);fx.burst(e.x,e.y-20,8,{color:['#fff','#d5eaff'],r:7,speed:170})},
     pop(e){fx.burst(e.x,e.y-20,14,{color:['#fff','#cfe6ff'],r:8,speed:210,up:60});if(e.n>1)fx.say(e.x,e.y-60,e.n+'연속!',22+Math.min(14,e.n*2),'#ffe58a');sound('collect',Math.min(6,e.n))},
     kingdown(e){sound('ignite');sound('curtain');o.hold(.3);o.shake(18);o.flash(.6);fx.burst(e.x,e.y-40,60,{color:['#fff','#cfe6ff','#ffe58a'],r:13,speed:380,up:120});shout('대왕을 물리쳤어요!','#ffe58a',2.2)},
     gift(e){fx.say(e.x,e.y-84,'장작 +'+e.n,22,'#ffe9a8')},
     puff(e){fx.burst(e.x,e.y-14,8,{color:'#fff',r:6,speed:90})},
     douse(e){sound('splash');o.shake(12);fx.burst(0,-20,16,{color:['#dff0ff','#fff'],r:9,speed:160});fx.say(0,-96,'치익!',26,'#cfe9ff','#2c5a92')},
     freeze(e){sound('invalid');o.shake(10);fx.burst(e.x,e.y-30,18,{color:['#bfeaff','#fff'],r:7,speed:150});shout('꽁꽁!','#bfeaff')},
     saved(){sound('hello');say('추우면 불가로 돌아와요!',3.5)},
     ember(){sound('lose');shout('불씨가 꺼져 가요!','#ffb08a',3);o.shake(8)},
     pay(e){sound('stone');fx.burst(e.x,e.y-8,3,{color:'#ffd84a',r:4,speed:60})},
     upgrade(e){sound('build');o.flash(.25);fx.burst(e.x,e.y-20,20,{kind:'star',color:['#ffd84a','#fff'],r:8,speed:200,up:90});shout(e.n==='bag'?'가방 +4':'도끼 튼튼!','#ffe58a')},
     spring(){sound('curtain');sound('title');o.hold(.5);o.flash(.9);o.shake(16);shout('봄이 왔어요!','#fff',4)}
   };
   const WARMTH=n=>WARM[n];

   function tick(dt,stick){
     t+=dt;m.step(dt,stick);
     for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     fx.tick(dt);tipT=Math.max(0,tipT-dt);pulse=Math.max(0,pulse-dt*3);
     if(banner&&(banner.t+=dt)>banner.sec)banner=null;
     storm+=((m.storm>0?1:0)-storm)*Math.min(1,dt*2);
     ringR+=(m.warm()-ringR)*Math.min(1,dt*(m.spring?9:4));
     if(m.me.moving&&!m.me.frozen&&(steps+=dt)>.24){steps=0;sound('step');if(!m.spring&&Math.hypot(m.me.x,m.me.y)>ringR)fx.add({x:m.me.x,y:m.me.y,r:5,color:'#ffffffcc',life:.35,vy:-14})}
     if(m.spring&&Math.random()<dt*42){const a=Math.random()*TAU,r=Math.random()*340;fx.add({kind:Math.random()<.6?'paper':'heart',x:m.me.x+Math.cos(a)*r,y:m.me.y-300+Math.random()*260,vy:60,vx:-20,g:20,life:1.7,r:8,spin:4,color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#fff'][Math.floor(Math.random()*5)]})}
     // Ahead of the walk a little, and always keeping some fire in mind.
     const k=Math.min(1,dt*4.5),tx=m.spring?0:m.me.x+m.me.dx*(m.me.moving?26:0),ty=m.spring?-10:m.me.y-26+m.me.dy*(m.me.moving?26:0);
     cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k
   }
   function wobble(c,r){
     c.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,q=r*(1+.018*Math.sin(a*7+t*.7)+.014*Math.sin(a*11-t*.5));c.lineTo(Math.cos(a)*q,Math.sin(a)*q*.94)}c.closePath()
   }
   function flames(c,size,power){
     const burn=m.fuel>0||m.spring;
     // stones and crossed logs
     for(let i=0;i<9;i++){const a=i/9*TAU,x=Math.cos(a)*30,y=Math.sin(a)*15+4;c.fillStyle=i%2?'#8f97ad':'#a9b1c4';c.beginPath();c.ellipse(x,y,9,7,0,0,TAU);c.fill();c.fillStyle='#ffffff55';c.beginPath();c.ellipse(x-2,y-3,4,2.4,0,0,TAU);c.fill()}
     for(const [r,q] of[[.5,0],[-.5,0],[0,3]]){c.save();c.translate(0,q);c.rotate(r);log(c,0,0,46);c.restore()}
     if(!burn){for(let i=0;i<3;i++)glow(c,(i-1)*10,-2,14+4*Math.sin(t*6+i),'rgba(255,110,50,.8)');return}
     const h=(34+size*13)*power*(1+pulse*.22),w=(17+size*4.6)*power;
     c.save();c.globalCompositeOperation='lighter';glow(c,0,-h*.4,h*1.5,'rgba(255,140,40,.3)');c.restore();
     for(const [k,col,ww,off] of[[1,'#ff6a3a',1,0],[.78,'#ffa62e',.76,1],[.52,'#ffe25a',.5,2],[.28,'#fff8d8',.28,3]]){
       const sway=Math.sin(t*7+off)*w*.22,hh=h*k*(1+.08*Math.sin(t*11+off*2)),bw=w*ww;
       c.fillStyle=col;c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-bw*1.35,2,-bw*1.1,-hh*.45,-bw*.35+sway*.4,-hh*.62);c.quadraticCurveTo(-bw*.1+sway,-hh*.8,sway,-hh);
       c.quadraticCurveTo(bw*.35+sway,-hh*.78,bw*.45+sway*.4,-hh*.55);c.bezierCurveTo(bw*1.2,-hh*.4,bw*1.35,2,0,4);c.fill()
     }
     // the fire has a face, of course
     const f=Math.min(1,.55+size*.09);c.save();c.translate(0,-h*.17);c.scale(f,f);
     c.fillStyle='#7a2c10';for(const s of[-1,1]){c.beginPath();if(m.fuel<25)c.ellipse(s*9,0,3.4,2,0,0,TAU);else c.ellipse(s*9,0,3.3,4.4,0,0,TAU);c.fill()}
     c.strokeStyle='#7a2c10';c.lineWidth=2.4;c.lineCap='round';c.beginPath();if(m.fuel<25)c.arc(0,10,4,Math.PI*1.15,Math.PI*1.85);else c.arc(0,3,5,.2,Math.PI-.2);c.stroke();
     c.fillStyle='#ff7a5a99';for(const s of[-1,1]){c.beginPath();c.ellipse(s*15,6,4,2.6,0,0,TAU);c.fill()}c.restore();
     if(Math.random()<.3)fx.add({x:(Math.random()-.5)*w,y:-h*.6,vy:-60-Math.random()*50,vx:(Math.random()-.5)*30,r:2.6,color:'#ffd06a',life:.9})
   }
   function log(c,x,y,w=30){
     const h=w*.33;c.fillStyle='#7d4a28';round(c,x-w/2,y-h/2,w,h,h/2);c.fill();c.fillStyle='#b87a46';round(c,x-w/2,y-h/2,w,h*.62,h*.31);c.fill();
     c.fillStyle='#f3cf95';c.beginPath();c.ellipse(x+w/2-h*.32,y,h*.36,h*.48,0,0,TAU);c.fill();c.strokeStyle='#b07a44';c.lineWidth=1.2;c.beginPath();c.ellipse(x+w/2-h*.32,y,h*.17,h*.24,0,0,TAU);c.stroke()
   }
   function cube(c,x,y,who,wob=0){
     shade(c,x,y+2,34,11,.18);c.save();c.translate(x+wob,y);
     friend(c,who,0,-4,66);
     const g=c.createLinearGradient(-30,-74,30,0);g.addColorStop(0,'rgba(226,247,255,.74)');g.addColorStop(.45,'rgba(150,214,250,.5)');g.addColorStop(1,'rgba(96,168,232,.66)');
     c.fillStyle=g;round(c,-31,-72,62,74,13);c.fill();c.strokeStyle='#ffffffd9';c.lineWidth=3;c.stroke();
     c.strokeStyle='#ffffffcc';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-19,-32);c.lineTo(-19,-56);c.moveTo(-19,-20);c.lineTo(-19,-22);c.stroke();
     c.fillStyle='#fff';c.beginPath();c.moveTo(-34,-64);c.quadraticCurveTo(-30,-82,0,-81);c.quadraticCurveTo(31,-82,34,-64);c.quadraticCurveTo(25,-56,17,-64);c.quadraticCurveTo(7,-53,-5,-63);c.quadraticCurveTo(-18,-55,-34,-64);c.fill();c.restore()
   }
   function imp(c,i){
     const s=i.king?2.3:1,hop=i.stun?0:Math.abs(Math.sin(t*7+i.seed))*6*s,q=i.king?1:1-i.melt*.05;
     shade(c,i.x,i.y,18*s*q,6*s*q,.2);c.save();c.translate(i.x,i.y-hop);c.scale(s*q,s*q*(i.stun?.8:1));
     const g=c.createRadialGradient(-6,-24,2,0,-14,24);g.addColorStop(0,'#fff');g.addColorStop(1,'#b3d2f4');c.fillStyle=g;
     c.beginPath();c.arc(0,-12,16,0,TAU);c.arc(0,-31,12,0,TAU);c.fill();
     c.fillStyle='#3a4a78';for(const k of[-1,1]){c.beginPath();c.arc(k*5,-32,2.2,0,TAU);c.fill()}
     c.strokeStyle='#3a4a78';c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(-9,-38);c.lineTo(-3,-35);c.moveTo(9,-38);c.lineTo(3,-35);c.stroke();
     c.fillStyle='#ff9a4a';c.beginPath();c.moveTo(0,-30);c.lineTo(8,-27);c.lineTo(0,-26);c.fill();
     if(i.king){c.fillStyle='#ffd23c';c.strokeStyle='#d98a16';c.lineWidth=1.4;c.beginPath();c.moveTo(-9,-41);c.lineTo(-10,-51);c.lineTo(-4,-46);c.lineTo(0,-53);c.lineTo(4,-46);c.lineTo(10,-51);c.lineTo(9,-41);c.closePath();c.fill();c.stroke()}
     c.restore();
     if(i.king){round(c,i.x-34,i.y-138,68,10,5);c.fillStyle='#2b3a66';c.fill();round(c,i.x-32,i.y-136,64*i.hp/6,6,3);c.fillStyle='#ff7a9a';c.fill()}
   }
   function pad(c,p){
     if(p.lv>=p.max)return;
     const near=Math.hypot(p.x-m.me.x,p.y-m.me.y)<34,r=31+(near?3:0)+Math.sin(t*3)*1.2;
     c.save();c.translate(p.x,p.y);c.scale(1,.72);c.fillStyle='#fffaf0ee';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
     c.lineWidth=6;c.strokeStyle='#e9d3a2';c.stroke();c.strokeStyle='#ff9d3a';c.beginPath();c.arc(0,0,r,-Math.PI/2,-Math.PI/2+TAU*p.paid/p.need);c.stroke();c.restore();
     if(p.kind==='bag'){c.fillStyle='#c98645';round(c,p.x-13,p.y-29,26,22,7);c.fill();c.fillStyle='#e9ad68';round(c,p.x-13,p.y-29,26,10,5);c.fill();c.strokeStyle='#8f5626';c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y-29,7,Math.PI,0);c.stroke();c.fillStyle='#ffd84a';c.fillRect(p.x-3,p.y-22,6,6)}
     else{c.save();c.translate(p.x,p.y-20);c.rotate(.6);c.fillStyle='#a5673a';round(c,-2.5,-14,5,30,2.5);c.fill();c.fillStyle='#dfe9f5';c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(18,-18,17,-4);c.quadraticCurveTo(8,-6,0,-2);c.closePath();c.fill();c.strokeStyle='#8a9ab8';c.lineWidth=1.6;c.stroke();c.restore()}
     log(c,p.x-9,p.y+7,15);text(c,p.need-p.paid,p.x+9,p.y+8,15,'#7a4318',null)
   }

   function draw(c,w,h){
     const z=Math.max(.72,Math.min(1.5,Math.min(w/400,h/640)))*(m.spring?1-.16*m.spring:1);
     c.save();c.translate(w/2,h*.52);c.scale(z,z);c.translate(-cam.x,-cam.y);
     const vw=w/z/2+20,vh=h/z*.55+20,x0=cam.x-vw,y0=cam.y-vh,box=[x0,y0,vw*2,vh*2];
     c.fillStyle=c.createPattern(snowTile,'repeat');c.fillRect(...box);
     // the warm ground
     c.save();wobble(c,ringR+15);c.fillStyle='#ffffffb0';c.fill();wobble(c,ringR+6);c.fillStyle='#bfe3f5';c.fill();
     wobble(c,ringR);c.clip();c.fillStyle=c.createPattern(grassTile,'repeat');c.fillRect(...box);
     let g=c.createRadialGradient(0,0,ringR*.2,0,0,ringR);g.addColorStop(0,'rgba(255,206,110,.34)');g.addColorStop(.7,'rgba(255,230,150,.06)');g.addColorStop(1,'rgba(60,130,90,.34)');c.fillStyle=g;c.fillRect(...box);c.restore();
     m.pads.forEach(p=>!m.spring&&pad(c,p));
     // everything that stands, far to near
     const all=[{y:0,f:()=>flames(c,m.fire,m.spring?1.35:.5+.5*m.fuel/100)}];
     const seen=o=>o.x>x0-80&&o.x<x0+vw*2+80&&o.y>y0-40&&o.y<y0+vh*2+190;
     for(const q of m.trees)if(seen(q))all.push({y:q.y,f:()=>tree(c,q)});
     for(const q of m.ice)if(seen(q))all.push({y:q.y,f:()=>cube(c,q.x,q.y,q.who,Math.sin(t*21)*(Math.hypot(q.x,q.y)<ringR+46?1.6:0))});
     for(const q of m.pals)all.push({y:q.y,f:()=>{
       const hop=q.dance?Math.abs(Math.sin(t*6+q.who))*16:q.cold?Math.sin(t*34+q.who)*1.2:0;
       shade(c,q.x,q.y,20,7,.2);friend(c,q.who,q.x+(q.cold?hop:0),q.y-(q.cold?0:hop),64,{flip:q.face<0,step:q.dance?t*7:q.rest?0:q.step});
       for(let i=0;i<q.logs;i++)log(c,q.x-(q.face<0?-9:9),q.y-30-i*7,20)
     }});
     for(const i of m.imps)all.push({y:i.y,f:()=>imp(c,i)});
     all.push({y:m.me.y,f:()=>hero(c)});
     all.sort((a,b)=>a.y-b.y).forEach(a=>a.f());
     for(const f of m.flights){const k=f.t,x=f.x*(1-k),y=f.y*(1-k)-22*k-Math.sin(k*Math.PI)*46;c.save();c.translate(x,y);c.rotate(k*7);log(c,0,0,24);c.restore()}
     fx.draw(c);c.restore();
     sky(c,w,h,z)
   }
   function tree(c,q){
     const spring=Math.hypot(q.x,q.y)<ringR-10;
     if(!q.wood&&!m.spring){shade(c,q.x,q.y,16,6,.16);c.fillStyle='#8a5530';round(c,q.x-11,q.y-14,22,17,5);c.fill();c.fillStyle='#f0cd96';c.beginPath();c.ellipse(q.x,q.y-13,11,5,0,0,TAU);c.fill();c.strokeStyle='#b98550';c.lineWidth=1.4;c.beginPath();c.ellipse(q.x,q.y-13,5.5,2.4,0,0,TAU);c.stroke();return}
     shade(c,q.x,q.y+1,34*q.size,11*q.size,.2);
     const hides=o=>o.y<q.y&&o.y>q.y-112*q.size&&Math.abs(o.x-q.x)<46*q.size;
     c.save();if(hides(m.me))c.globalAlpha=.42;else if(m.pals.some(hides))c.globalAlpha=.7;c.translate(q.x,q.y+3);c.rotate(Math.sin(q.hit*46)*q.hit*.3);const s=q.size*(m.spring&&spring?1.04+.05*Math.sin(t*5+q.seed*9):1);
     if(m.spring&&spring){const im=pen.picture('art/'+(q.seed<.5?'deco5':'grove0')+'.webp');if(im)c.drawImage(im,-50*s,-91*s,100*s,100*s)}
     else{c.scale(s,s);c.drawImage(pines[Math.floor(q.seed*3)],-52,-121,104,130)}
     c.restore()
   }
   function hero(c){
     const me=m.me;
     if(me.frozen>0){cubeDream(c,me);return}
     shade(c,me.x,me.y,22,8,.24);
     const back=me.dy<-.5,stack=()=>{for(let i=0;i<Math.min(me.logs,18);i++)log(c,me.x+Math.sin(t*5+i*.4)*i*.22-(me.dx>.3?13:me.dx<-.3?-13:0),me.y-34-i*7.4,30)};
     if(!back)stack();
     const lean=me.busy>0?Math.sin(me.busy*21)*.13:0;c.save();c.translate(me.x,me.y);c.rotate(lean);c.translate(-me.x,-me.y);
     dream(c,me.x,me.y+(m.spring?-Math.abs(Math.sin(t*6))*20:0),92,{dx:me.dx,dy:m.spring?1:me.dy,step:me.moving?me.step:t*7,pose:m.spring?'hello':me.moving?'':'rest'});c.restore();
     if(back)stack();
     if(me.cold<80){round(c,me.x-24,me.y-104-(me.logs>5&&!back?me.logs*7.4-28:0),48,9,5);c.fillStyle='#24427a';c.fill();round(c,me.x-22,me.y-102-(me.logs>5&&!back?me.logs*7.4-28:0),44*me.cold/100,5,3);c.fillStyle=me.cold<35?'#ff6a7a':'#7fd4ff';c.fill()}
   }
   function cubeDream(c,me){
     shade(c,me.x,me.y+2,36,12,.18);dream(c,me.x,me.y,88,{dx:me.dx,dy:1,pose:'rest'});
     c.fillStyle='rgba(150,214,250,.6)';round(c,me.x-34,me.y-80,68,84,14);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()
   }
   // Storm light, frost on the glass, falling snow and the words on top.
   function sky(c,w,h,z){
     const fx0=w/2-cam.x*z,fy0=h*.52-cam.y*z,dark=storm*.62+(m.fuel<20&&!m.spring?.18:0);
     if(dark>.02){
       const g=c.createRadialGradient(fx0,fy0,ringR*z*.35,fx0,fy0,ringR*z*1.5+80);g.addColorStop(0,'rgba(255,190,110,'+dark*.12+')');g.addColorStop(.55,'rgba(40,66,140,'+dark*.45+')');g.addColorStop(1,'rgba(16,30,86,'+dark+')');
       c.fillStyle=g;c.fillRect(0,0,w,h)
     }
     const wind=storm*1.5,gone=m.spring;
     if(gone<1){
       c.fillStyle='#fff';for(const f of flakes){f.y+=f.v*.016*(1.6+wind*3.4);f.x+=(.012+wind*.03)*f.v*8*.3;if(f.y>1)f.y-=1;if(f.x>1)f.x-=1;
         c.globalAlpha=(.45+storm*.4)*(1-gone);c.beginPath();c.ellipse(f.x*w,f.y*h,f.r*(1+storm*1.4),f.r,wind?.5:0,0,TAU);c.fill()}
       c.globalAlpha=1
     }
     const frost=m.spring?0:Math.max(0,(62-m.me.cold)/62);
     if(frost>0){const g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.62);g.addColorStop(0,'rgba(190,232,255,0)');g.addColorStop(1,'rgba(214,240,255,'+(.95*frost)+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     // The way home, when the fire is out of sight.
     if(!m.spring&&(fx0<20||fx0>w-20||fy0<90||fy0>h-20)){
       const a=Math.atan2(fy0-h/2,fx0-w/2),x=Math.max(38,Math.min(w-38,w/2+Math.cos(a)*w*.44)),y=Math.max(126,Math.min(h-60,h/2+Math.sin(a)*h*.4));
       c.fillStyle='#fffaf0';c.beginPath();c.arc(x,y,24,0,TAU);c.fill();c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#ff8a3d';c.beginPath();c.moveTo(33,0);c.lineTo(21,-9);c.lineTo(21,9);c.fill();c.restore();
       c.save();c.translate(x,y+11);c.scale(.36,.36);const k=1+.1*Math.sin(t*8);c.fillStyle='#ff7a3a';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-38,-4,-20,-40,0,-62*k);c.bezierCurveTo(20,-40,38,-4,0,0);c.fill();c.fillStyle='#ffe25a';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-20,-3,-10,-22,0,-34*k);c.bezierCurveTo(10,-22,20,-3,0,0);c.fill();c.restore()
     }
     if(m.out>0&&!m.spring)text(c,Math.ceil(GRACE-m.out),w/2,h*.36,96+Math.sin(t*12)*6,'#ffb08a','#7a2010',.14);
     if(banner){const k=Math.min(1,banner.t*5),q=banner.t>banner.sec-.3?(banner.sec-banner.t)/.3:1;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,h*.24,Math.min(44,w*.1)*(k<1?.5+k*.65:1+.15*Math.max(0,1-(banner.t-.2)*6)),banner.color,'#6a3414',.2);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h-Math.max(74,h*.12);round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   return {stick:true,model:m,tick,draw,get over(){return m.done&&{...m.done,title:m.done.won?'봄이 왔어요!':'불이 꺼졌어요',line:m.done.won?'친구 '+m.pals.length+'명을 구했어요':'장작을 미리 넣어 둬요',pic:'worried'}},
     hud:()=>'<span class="plFire'+(m.fuel<25?' low':'')+'"><i style="width:'+Math.round(m.fuel/2)*2+'%"></i><b>불 '+m.fire+' / '+m.plan.goal+'</b></span><span class="plSave">♥ '+m.pals.length+' / '+(m.pals.length+m.ice.length)+'</span>'+
       (m.spring||m.fire>=m.plan.goal?'':'<span class="plNeed">'+Array.from({length:NEED[m.fire]},(_,i)=>'<i class="'+(i<m.grow?'on':'')+'"></i>').join('')+'</span>')}
 }
 return Object.freeze({WARM,NEED,plan,model,create})
})();
