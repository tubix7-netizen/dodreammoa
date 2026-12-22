// 와글와글 행진: Dream leads a parade up a sunny road. Slide left and right,
// run through the gates, scoop up the stream of +1s, and break the ice in
// front of the big ×99 door before the king of grumps comes down the road.
// Lengths are in road half-widths: x runs from -1 to 1, z runs forward.
globalThis.PlayRoad=(()=>{
 'use strict';
 const V=2.3,SEE=6.6,NOTE=9,BEAT=.2,FULL=9999999,WALK=3.4;
 const nice=n=>{n=Math.max(1,Math.round(n));return n<20?n:n<100?Math.round(n/5)*5:n<1000?Math.round(n/10)*10:Math.round(n/100)*100};
 const after=(n,op,v)=>Math.max(1,Math.min(FULL,Math.round(op==='×'?n*v:op==='÷'?n/v:n+v)));
 // How hard the parade sings, in grumps cheered up each second.
 const song=n=>2+n*.55;
 const TOPS=[99,99,99,50,99,20,99,30,99,10];
 const top=level=>TOPS[(level-1)%TOPS.length];

 // The road of one stage. `e` follows a good run, so every number fits it.
 function course(level,dice){
   const list=[],hard=Math.min(1,(level-1)/34);let z=6,e=5,id=0;
   const add=(t,o)=>{const q={id:id++,t,z,x0:-1,x1:1,...o};list.push(q);return q};
   const side=()=>dice()<.5?-1:1,lane=s=>s<0?{x0:-1,x1:0}:{x0:0,x1:1};
   const pair=(s,a,b,far=0)=>{const pr=id;add('gate',{...lane(s),...a,z:z+far,pr});add('gate',{...lane(-s),...b,z:z+far,pr})};
   // A trail of +1s that wanders over the road.
   function trail(n,v=1){const a=dice()*6,w=.5+dice()*.4;for(let i=0;i<n;i++)add('one',{z:z+i*.62,x:Math.sin(a+i*w)*.62,v});e+=Math.round(n*.8)*v;z+=n*.62+2.6}
   const rows={
     // Plus or times: which one is more depends on how many you are.
     pick(){const m=dice()<.25+hard*.2?3:2,by=e*(m-1),close=1.6-hard*.75,a=nice(dice()<.5?by*close:by/close);pair(side(),{op:'+',v:a},{op:'×',v:m});e=Math.max(e+a,e*m)},
     mind(){const v=nice(e*(.5+dice()*.4)),bad=dice()<.5?{op:'÷',v:2}:{op:'+',v:-nice(e*.45)};pair(side(),{op:'+',v},bad,0);e+=v},
     // Sing at this one: every hit lifts its number.
     sing(){const up=Math.max(1,Math.round(e*.075)),s=side();pair(s,{op:'+',v:-up*3,up,max:up*12},{op:'+',v:nice(e*.18)});e+=up*8},
     grumps(){const n=nice(e*(.75+hard*.75)),wide=dice()<.45+hard*.4,s=side();
       if(wide){add('mob',{n,k:dice.int(0,4)});e=Math.max(3,Math.round(e-Math.max(0,n-e*1.3)))}
       else{add('mob',{n:nice(n*1.5),k:dice.int(0,4),...lane(s)});add('gate',{...lane(-s),op:'+',v:nice(e*.12),pr:id});e=Math.round(e*1.1)}},
     roll(){const n=8;add('log',{z:z+1.4,x:0,at:dice()*6,sp:1.3+hard*.9,wide:.36});for(let i=0;i<n;i++)add('one',{z:z+i*.6,x:(i%2?.3:-.3)+(i<n/2?-.25:.25),v:Math.max(1,Math.round(e*.02))});if(hard>.4)add('log',{z:z+4,x:0,at:dice()*6,sp:1.6+hard,wide:.36});e+=Math.max(1,Math.round(e*.02))*5;z+=3.4},
     drum(){const s=side();add('ice',{...lane(s),n:nice(e*(.8+hard*.4)),gift:'drum'});add('gate',{...lane(-s),op:'+',v:nice(e*.5),pr:id});e=Math.round(e*1.25)},
     slide(){const v=nice(e*(.6+dice()*.4)),s=side(),pr=id,sway={amp:.42,sp:.9+hard*.7,at:dice()*6};add('gate',{x0:-.5,x1:.5,op:'+',v,sway,pr,solo:1});add('gate',{x0:s<0?-1:.45,x1:s<0?-.45:1,op:'+',v:-nice(e*.35),z:z+2.6,pr:pr+1,solo:1});e+=v;z+=2.6},
     // The small twin of the finale: a stream of +1s beside an icy door.
     twin(){const s=side(),n=8,v=Math.max(1,Math.round(e*.03));for(let i=0;i<n;i++)add('one',{z:z+i*.7,x:-s*.5,v});z+=n*.7;add('ice',{...lane(s),n:nice(e*(.7+hard*.5))});add('gate',{...lane(s),op:'×',v:3,z:z+.7,pr:id});e=Math.round((e+n*v*.5)*2.7)}
   };
   trail(level<3?9:7);
   const bag=['mind','grumps',...(level>1?['pick']:[]),...(level>2?['sing']:[]),...(level>3?['drum']:[]),...(level>4?['roll']:[]),...(level>5?['twin']:[]),...(level>7?['slide']:[])];
   const n=2+Math.min(5,Math.floor((level+1)/4));let deck=[],last='';
   for(let i=0;i<n;i++){
     if(!deck.length)deck=dice.mix(bag);
     let k=deck.pop();if(k===last&&deck.length){deck.unshift(k);k=deck.pop()}
     if(e>260&&(k==='twin'||k==='pick'))k='grumps';
     rows[k]();last=k;z+=6.2-hard*.7
   }
   // The finale: +1, +1, +1 … on one side, the great door in the ice on the other.
   const s=side(),v=Math.max(1,Math.round(e*.03)),m=top(level);
   add('sign',{z:z-1,m,s});
   for(let i=0;i<15;i++)add('one',{z:z+i*.8,x:-s*.5,v});
   z+=12.4;e+=v*7;
   add('ice',{...lane(s),n:nice(e*(.75+hard*.5)),big:1});
   add('gate',{...lane(s),op:'×',v:m,z:z+.8,pr:id,big:1});add('gate',{...lane(-s),op:'+',v:1,z:z+.8,pr:id-1});
   e=Math.round(e*m*(.96-hard*.12));z+=8;
   add('mob',{n:nice(e*.5),k:4,horde:1});z+=8.5;
   add('boss',{n:nice(e),all:nice(e)});
   return {list,e,end:z,hard}
 }

 // A sensible walker: looks at the next stretch and leans to the better side.
 function pilot(m){
   const near=m.list.filter(o=>!o.done&&!o.past&&o.t!=='sign'&&o.z>m.z+.1&&o.z<m.z+7);let best=null;
   for(const x of [m.to,-.5,.5,0,-.75,.75,-.25,.25]){
     let n=m.n;
     for(const o of near){
       const d=o.z-m.z;
       if(o.t==='one'){if(Math.abs(o.x-x)<.45&&d<3)n+=o.v}
       else if(o.t==='log'){if(d<2&&Math.abs(o.x-x)<.6)n*=.78}
       else if(x>=o.x0&&x<o.x1){
         if(o.t==='gate')n=after(Math.max(0,n),o.op,Math.round(o.up?Math.min(o.max,o.v+Math.max(0,d/V/BEAT-1)*o.up*.8):o.v));
         else{n-=Math.max(0,o.n-song(m.n)*m.loud*d/V);if(n<1)break}
       }
     }
     if(!best||n>best[1]*1.02+.01)best=[x,n]
   }
   return best[0]
 }
 // Every road is walked once before it is shown: the last horde and the king
 // are measured by that walk, and a road that swallows the walker is redrawn.
 function survey(level,dice){
   let map;
   for(let go=0;go<12;go++){
     map=course(level,dice);
     const horde=map.list.find(o=>o.horde),king=map.list.find(o=>o.t==='boss'),keep=map.list.map(o=>({...o})),m=run(level,map),near=o=>m.z>o.z-SEE-.4;
     let to=0,think=0,a=0,b=0;
     while(!m.done&&m.t<200){
       if((think-=1/30)<=0){think=.35;to=pilot(m)}
       if(!a&&near(horde)){a=horde.n=nice(m.n*(.8+map.hard*.6))}
       if(!b&&near(king)){const f=level<4?[.02,.12,.35][level-1]:.5+map.hard*.3;b=king.n=king.all=Math.max(5,nice(m.n*(1+song(1e6)/1e6*m.loud*SEE/V)*f))}
       m.step(1/30,to);m.events.length=0
     }
     const h=keep.find(o=>o.horde),k=keep.find(o=>o.t==='boss');h.n=a||h.n;k.n=k.all=b||k.n;
     map={...map,list:keep,par:m.n};
     if(m.done?.won&&m.n>map.e*.12)break
   }
   return map
 }
 const model=(level,dice)=>run(level,survey(level,dice));

 function run(level,map){
   const m={level,list:map.list,par:map.par||map.e,end:map.end,t:0,z:0,x:0,to:0,n:5,most:5,beat:0,notes:[],loud:1,fight:null,events:[],done:null,top:top(level)};
   const say=(k,o)=>m.events.push({k,...o});
   // How wide the parade is on the road.
   m.wide=()=>Math.min(.54,.1+.032*Math.sqrt(m.n));
   const grow=n=>{m.n=n;m.most=Math.max(m.most,n)};
   function lose(){m.n=0;m.done={won:false};say('lost',{})}
   function meet(o){
     if(o.t==='one'){if(Math.abs(o.x-m.x)<.3+m.wide()*.6){o.done=1;grow(after(m.n,'+',o.v));say('one',{o})}else o.past=1;return}
     if(o.t==='log'){o.past=1;if(Math.abs(o.x-m.x)<o.wide+m.wide()*.5){const d=Math.min(m.n-1,Math.ceil(m.n*.22));m.n-=d;say('log',{o,d})}return}
     if(o.t==='sign'){o.past=1;return}
     if(o.t==='gate'){
       if(m.x<o.x0||m.x>=o.x1&&o.x1<1){o.past=1;return}
       const from=m.n,v=Math.round(o.v);o.done=1;grow(after(m.n,o.op,v));
       for(const q of m.list)if(q!==o&&q.t==='gate'&&q.pr===o.pr&&!q.done)q.past=1;
       say('gate',{o,from,v,good:m.n>=from});return
     }
     // Ice, grumps and the king stand in the way: one friend for each.
     const r=m.wide()*.5;
     if(o.t!=='boss'&&(m.x+r<=o.x0||m.x-r>=o.x1)){o.past=1;return}
     o.n=Math.ceil(o.n);if(o.n<1)return clear(o);
     const all=Math.min(m.n,o.n);m.fight={o,rate:all/(o.t==='boss'?1.9:o.t==='ice'?.35:.6),bit:0,lost:0};say('clash',{o})
   }
   function clear(o){
     o.n=0;o.done=1;
     if(o.gift==='drum'){m.loud*=1.6;say('drum',{o})}
     say('clear',{o});
     if(o.t==='boss'){const k=m.n/Math.max(1,m.par);m.done={won:true,stars:k>=(level<6?.5:.8)?3:k>=(level<6?.2:.4)?2:1}}
   }
   const solid=o=>!o.done&&!o.past&&(o.t==='ice'||o.t==='mob'||o.t==='boss'||o.up);
   function sing(dt){
     m.beat+=dt;if(m.beat<BEAT)return;m.beat-=BEAT;
     const k=Math.min(6,1+Math.floor(Math.sqrt(m.n)/2.4)),d=song(m.n)*m.loud*BEAT/k,w=m.wide();
     for(let i=0;i<k;i++)m.notes.push({x:m.x+(k>1?(i/(k-1)*2-1)*w*.8:0),z:m.z+.2,d,part:1/k,far:m.z+SEE});
     say('sing',{k})
   }
   m.step=(dt,to)=>{
     if(m.done)return;
     m.t+=dt;if(to!=null)m.to=to;
     const lim=1-m.wide()*.55;m.to=Math.max(-lim,Math.min(lim,m.to));
     m.x+=Math.max(-WALK*dt,Math.min(WALK*dt,m.to-m.x));
     for(const o of m.list){
       if(o.done||o.past)continue;
       if(o.t==='log')o.x=Math.sin(o.at+m.t*o.sp)*.64;
       if(o.sway){const c=Math.sin(o.sway.at+m.t*o.sway.sp)*o.sway.amp;o.x0=c-.5;o.x1=c+.5}
     }
     if(m.fight){
       const f=m.fight;if(f.o.t==='boss')m.x+=(0-m.x)*Math.min(1,dt*3.5);f.bit+=f.rate*dt;const k=Math.min(m.n,f.o.n,Math.floor(f.bit));f.bit-=k;m.n-=k;f.o.n-=k;f.lost+=k;
       if(k)say('hurt',{o:f.o,k});
       if(f.o.n<=0){m.fight=null;clear(f.o);if(!m.done&&m.n<1)lose()}else if(m.n<1){m.fight=null;lose()}
       return
     }
     m.z+=V*dt;sing(dt);
     // Songs fly to the first thing in their way.
     for(const s of m.notes){
       const from=s.z;s.z+=(NOTE+V)*dt;
       let hit=null;for(const o of m.list)if(solid(o)&&o.z>=from-.1&&o.z<=s.z+.05&&s.x>=o.x0-.04&&s.x<=o.x1+.04&&(!hit||o.z<hit.z))hit=o;
       if(hit){
         s.gone=1;
         if(hit.up){const was=hit.v;hit.v=Math.min(hit.max,hit.v+hit.up*s.part);if(was<0&&hit.v>=0)say('turn',{o:hit});say('hit',{o:hit,x:s.x})}
         else{hit.n-=s.d;hit.hurt=m.t;say('hit',{o:hit,x:s.x});if(hit.n<=0)clear(hit)}
       }else if(s.z>s.far)s.gone=1
     }
     m.notes=m.notes.filter(s=>!s.gone);
     for(const o of m.list){if(m.fight||m.done)break;if(!o.done&&!o.past&&o.z<=m.z)meet(o)}
     if(!m.done&&m.n<1)lose()
   };
   return m
 }

 // ---------------------------------------------------------------- picture
 const DEEP=4.4,FAR=20,CROWD=130;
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
   const m=model(level,HavenPlay.dice(level*173+29)),fx=o.sparks(260),look=SKIES[Math.floor((level-1)/2)%SKIES.length];
   const seen=new Map(),stamps=new Map(),pals=[];
   let t=0,L=null,drag=null,shown=m.n,big=0,bank=0,banner=null,tip=first?'손가락을 좌우로 밀어요!':'',tipT=first?7:0,chain=0,chainT=0,joy=0,sad=0,back=null,boom=0,lean=0,hitT=0,hurtT=0,gold=0;
   const shout=(s,color='#fff',sec=1.4)=>banner={s,color,t:0,sec};
   if(!first)shout('×'+m.top+' 문을 찾아라!','#fff3b0');
   function layout(w,h){
     if(L&&L.w===w&&L.h===h)return;
     const flat=h<480&&w>h;
     L={w,h,flat,R:Math.min(w*.43,h*(flat?.56:.36)),hy:h*(flat?.3:.27),cy:h*(flat?.74:.73)};back=null
   }
   // Screen spot of a place on the road, d ahead of the parade.
   const at=(x,d)=>{const s=DEEP/(DEEP+Math.max(-2.9,d));return{x:L.w/2+x*L.R*s,y:L.hy+(L.cy-L.hy)*s,u:L.R*s}};
   // Pictures drawn once and stamped many times.
   function stamp(key,w,h,draw){
     let q=stamps.get(key);if(q)return q;
     q=document.createElement('canvas');q.width=Math.ceil(w*2);q.height=Math.ceil(h*2);const g=q.getContext('2d');g.scale(2,2);g.translate(w/2,h);draw(g);stamps.set(key,q);return q
   }
   const put=(c,q,x,y,h,flip)=>{const w=h*q.width/q.height;if(flip){c.save();c.translate(x,y);c.scale(-1,1);c.drawImage(q,-w/2,-h,w,h);c.restore()}else c.drawImage(q,x-w/2,y-h,w,h)};
   const ball=(c,x,y,rx,ry,a,b)=>{const g=c.createRadialGradient(x-rx*.35,y-ry*.45,rx*.1,x,y,Math.max(rx,ry)*1.15);g.addColorStop(0,'#fff');g.addColorStop(.22,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()};
   function pal(k,f){
     return stamp('pal'+k+f,84,112,c=>{
       const p=PALS[k],coat=p.coat||p.fur,dark=p.coat?p.coat:p.low,foot=p.ear==='tuft'?'#ff9a2e':p.coat&&k===4?'#3a3a4c':p.low;
       for(const s of[-1,1]){const up=(f?s:-s)>0?7:0;ball(c,s*10,-5-up,9,6,foot,foot)}
       if(p.tail){c.strokeStyle=p.low;c.lineCap='round';c.lineWidth=12;c.beginPath();c.moveTo(12,-18);c.quadraticCurveTo(34,-16,30,-38);c.stroke();ball(c,30,-39,8,9,p.tail,p.tail)}
       ball(c,0,-25,22,21,coat,dark);
       for(const s of[-1,1])ball(c,s*21,-26+(f?s:-s)*3,6.5,10,coat,dark);
       if(!p.tail)ball(c,0,-15,6.5,6,k===4?'#3a3a4c':'#fff',k===4?'#3a3a4c':p.low);
       const e=p.tip||p.fur,l=p.tip||p.low;
       for(const s of[-1,1]){
         if(p.ear==='long')ball(c,s*10,-97,6.5,17,p.fur,p.low);
         else if(p.ear==='round')ball(c,s*20,-83,10,10,e,l);
         else if(p.ear==='big')ball(c,s*27,-76,13,13,p.fur,p.low);
         else if(p.ear==='flop')ball(c,s*26,-60,8,16,e,l);
         else if(p.ear==='point'){c.fillStyle=e;c.strokeStyle=e;c.lineJoin='round';c.lineWidth=5;c.beginPath();c.moveTo(s*7,-83);c.lineTo(s*24,-101);c.lineTo(s*26,-72);c.closePath();c.fill();c.stroke()}
       }
       ball(c,0,-63,28,25,p.fur,p.low);
       if(p.ear==='tuft')for(const s of[-1,0,1])ball(c,s*6,-90-(s?0:4),4,7,p.fur,p.low);
       if(k===3){c.strokeStyle='#a8551c';c.lineWidth=4;c.lineCap='round';for(const s of[-1,0,1]){c.beginPath();c.moveTo(s*9,-85+Math.abs(s)*2);c.lineTo(s*8,-73);c.stroke()}}
       c.strokeStyle=p.scarf;c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(-19,-44);c.quadraticCurveTo(0,-34,19,-44);c.stroke();ball(c,0,-39,6,6,p.scarf,p.scarf)
     })
   }
   const foe=(k,f)=>stamp('foe'+k+f,84,78,c=>{c.translate(0,-5);grump(c,0,0,k,1.05,false,f?1.5:-1.5)});
   const one=v=>stamp('one'+v,86,64,c=>{
     const g=c.createLinearGradient(0,-60,0,-6);g.addColorStop(0,'#c9ff8c');g.addColorStop(1,'#3fae35');
     round(c,-38,-58,76,50,22);c.fillStyle='#fff';c.fill();round(c,-34,-54,68,42,19);c.fillStyle=g;c.fill();
     c.fillStyle='#ffffff70';round(c,-26,-51,52,13,7);c.fill();text(c,'+'+v,0,-32,v>99?23:30,'#fff','#23801f',.2)
   });

   // A door over one lane. Good ones are blue or gold, the great one a rainbow.
   function gate(c,q,d){
     const v=Math.round(q.v),bad=q.op==='÷'||v<0,a=at(q.x0+.05,d),b=at(q.x1-.05,d),u=a.u,w=b.x-a.x,x=a.x,ht=u*(q.big&&q.op==='×'?1.5:.86),y=a.y,been=seen.get(q);
     let fade=d<0?Math.max(0,1+d*1.1):Math.min(1,(FAR-d)/4);
     if(been){const k=(t-been)/.35;if(k>=1)return;fade*=1-k}
     if(fade<=0||w<4)return;
     c.save();c.globalAlpha=fade;
     const col=bad?['#ff9aa8','#ef3f63','#b01d45']:q.big&&q.op==='×'?['#fff3a0','#ff9d2e','#c2501a']:q.op==='×'?['#ffe98a','#ffab2e','#b8601a']:['#a6ecff','#2fa8f2','#1766b8'];
     const g=c.createLinearGradient(0,y-ht,0,y);
     if(q.big&&q.op==='×'){['#ff7fb0ee','#ffc24dee','#fff08aee','#8fe88aee','#7ccbffee','#c79bffee'].forEach((k,i)=>g.addColorStop(((i/6+t*.35)%1),k));glow(c,x+w/2,y-ht*.55,u*1.15,'rgba(255,240,150,.8)',fade)}
     else{g.addColorStop(0,col[0]+'e0');g.addColorStop(1,col[1]+'a8')}
     c.globalAlpha=fade;c.fillStyle=g;round(c,x,y-ht,w,ht,u*.1);c.fill();
     c.lineWidth=Math.max(1.5,u*.035);c.strokeStyle='#ffffffe6';c.stroke();
     // a passing shine
     c.save();round(c,x,y-ht,w,ht,u*.1);c.clip();c.fillStyle='#ffffff55';const sh=x-w*.4+((t*.6+q.id*.3)%1.6)*w;c.beginPath();c.moveTo(sh,y);c.lineTo(sh+w*.16,y);c.lineTo(sh+w*.42,y-ht);c.lineTo(sh+w*.26,y-ht);c.fill();c.restore();
     for(const px of[x,x+w]){const pg=c.createLinearGradient(px-u*.05,0,px+u*.05,0);pg.addColorStop(0,'#fff');pg.addColorStop(1,col[1]);c.fillStyle=pg;round(c,px-u*.045,y-ht-u*.05,u*.09,ht+u*.06,u*.045);c.fill();ball(c,px,y-ht-u*.06,u*.07,u*.07,col[0],col[1])}
     const s=(q.op==='+'?(v<0?'−':'+'):q.op)+count(Math.abs(v)),pump=q.up&&t-hitT<.12&&d<SEE?1.12:1,z=Math.min(u*(q.big?.58:.42),w*1.45/Math.max(2,s.length))*pump*(q.big&&q.op==='×'?1+.06*Math.sin(t*8):1);
     text(c,s,x+w/2,y-ht*(q.big&&q.op==='×'?.68:.5),z,'#fff',col[2],.17);
     if(q.up&&q.v<q.max&&d>0)for(const s of[-1,1])star(c,x+w/2+s*w*.36,y-ht*.88+Math.sin(t*6+s)*u*.03,u*.07,'#fff6b0','#ffa52e',t*2);
     if(q.big&&q.op==='×')for(let i=0;i<5;i++){const k=(t*.5+i*.2)%1;star(c,x+w*(.08+.84*((i*.37)%1)),y-k*ht*1.1,u*.055*Math.sin(k*Math.PI),'#fff',null,t*3+i)}
     c.restore()
   }
   function ice(c,q,d){
     if(d<-.9)return;
     const a=at(q.x0+.06,d),b=at(q.x1-.06,d),u=a.u,w=b.x-a.x,ht=u*(q.big?.74:.62),hot=t-(q.shakeT||-9)<.1,x=a.x+(hot?Math.sin(t*90)*u*.018:0),y=a.y,left=q.n/q.n0;
     c.save();c.globalAlpha=Math.min(1,(FAR-d)/4,1+Math.min(0,d)*1.1);
     shade(c,x+w/2,y,w*.56,u*.07,.2);
     const cols=3,rows=2,bw=w/cols,bh=ht/rows;
     for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
       const g=c.createLinearGradient(0,y-(r+1)*bh,0,y-r*bh);g.addColorStop(0,'#f4fdff');g.addColorStop(.35,'#b9ecff');g.addColorStop(1,'#6cb9ee');
       c.fillStyle=g;round(c,x+k*bw+u*.008,y-(r+1)*bh+u*.008,bw-u*.016,bh-u*.016,u*.06);c.fill();c.lineWidth=Math.max(1,u*.014);c.strokeStyle='#ffffffd8';c.stroke();
       c.fillStyle='#ffffffb0';round(c,x+k*bw+bw*.16,y-(r+1)*bh+bh*.16,bw*.3,bh*.14,bh*.07);c.fill()
     }
     if(q.gift)pic(c,'drum',x+w/2,y-ht*.52,u*.62,.92);
     // cracks grow as the song goes on
     if(left<.85){c.strokeStyle='#2f78b8';c.lineWidth=Math.max(1,u*.013);c.beginPath();for(let i=0;i<Math.ceil((1-left)*9);i++){let px=x+w*((i*.37+.2)%1),py=y-ht*((i*.53+.3)%1);c.moveTo(px,py);for(let j=0;j<3;j++){px+=Math.cos(i*2.1+j*1.7)*u*.08;py+=Math.sin(i*2.1+j*1.7)*u*.08;c.lineTo(px,py)}}c.stroke()}
     tag(c,x+w/2,y-ht-u*.02,count(Math.ceil(q.n)),'me',Math.max(9,u*(q.big?.24:.19))*(hot?1.12:1));
     c.restore()
   }
   function mob(c,q,d,items){
     const full=q.x1-q.x0>1.5,cols=full?q.horde?9:7:4,cap=q.horde?63:full?28:16,most=Math.min(cap,Math.max(4,q.n0)),vis=Math.max(1,Math.ceil(most*q.n/q.n0)),mid=(q.x0+q.x1)/2,span=(q.x1-q.x0)*.82;
     for(let i=0;i<vis;i++){
       const row=Math.floor(i/cols),k=i%cols,x=mid+((k+.5)/cols-.5)*span+(row%2?.05:-.03),e=d+row*.27+.05;
       items.push({d:e,f(){if(e<-1.2||e>FAR)return;const p=at(x,e),hop=Math.abs(Math.sin(t*7+i*1.7))*p.u*.05;c.globalAlpha=Math.min(1,(FAR-e)/4);put(c,foe((i*3+q.k)%5,Math.sin(t*7+i)>0),p.x,p.y-hop,p.u*.37);c.globalAlpha=1}})
     }
     items.push({d:d-.02,f(){if(d<-1||d>15)return;const p=at(mid,d);tag(c,p.x,p.y-p.u*(q.horde?.86:.56),count(Math.ceil(q.n)),'foe',Math.max(9,p.u*(q.horde?.26:.2)))}})
   }
   function king(c,q,d){
     if(d>FAR)return;
     const p=at(0,d),u=p.u*(L.flat?.55:1),up=joy>0?joy*joy*.32:0,hop=joy?0:Math.abs(Math.sin(t*(m.fight?13:4)))*u*.1,s=u/62*(1+(m.fight?Math.sin(t*40)*.03:0))*Math.max(.35,1-up*.35);
     c.save();c.globalAlpha=Math.min(1,(FAR-d)/4)*(joy?Math.max(0,1-Math.max(0,joy-1.6)):1);
     glow(c,p.x,p.y-u*.9-up*u,u*1.7,joy?'rgba(255,238,150,.85)':'rgba(120,70,200,.5)',c.globalAlpha);
     shade(c,p.x,p.y,u*.8,u*.14,.25);
     grump(c,p.x,p.y-hop-up*u,5,s*1.72,joy>0,t*5);
     if(!joy&&q.n>0){const w=u*1.5,y=p.y-u*2.12;round(c,p.x-w/2,y,w,u*.16,u*.08);c.fillStyle='#3b2560';c.fill();const g=c.createLinearGradient(0,y,0,y+u*.16);g.addColorStop(0,'#ff9ab8');g.addColorStop(1,'#e0345f');c.fillStyle=g;round(c,p.x-w/2+u*.02,y+u*.02,Math.max(u*.1,(w-u*.04)*q.n/q.all),u*.12,u*.06);c.fill();text(c,count(Math.ceil(q.n)),p.x,y-u*.15,u*.3,'#fff','#5c34a8',.2)}
     c.restore()
   }
   function log(c,q,d){
     if(d<-1.2||d>FAR)return;
     const p=at(q.x,d),u=p.u,w=u*.74,h=u*.24;c.save();c.globalAlpha=Math.min(1,(FAR-d)/4);
     shade(c,p.x,p.y,w*.6,u*.07,.25);c.fillStyle='#7a4fb0';
     for(let r=0;r<3;r++){const a=(t*5+r*TAU/3)%TAU,y=p.y-h*.55-Math.cos(a)*h*.62;if(Math.sin(a)<-.5)continue;for(let i=0;i<6;i++){const x=p.x-w/2+w*(i+.5+(r%2)*.4)/6.4;c.beginPath();c.moveTo(x-u*.035,y+u*.03);c.lineTo(x,y-u*.09);c.lineTo(x+u*.035,y+u*.03);c.fill()}}
     const g=c.createLinearGradient(0,p.y-h*1.1,0,p.y);g.addColorStop(0,'#e0b489');g.addColorStop(.5,'#b57a4c');g.addColorStop(1,'#7c4a2c');c.fillStyle=g;round(c,p.x-w/2,p.y-h*1.1,w,h*1.1,h*.5);c.fill();
     c.strokeStyle='#6b3d22';c.lineWidth=Math.max(1,u*.012);for(let i=1;i<4;i++){const y=p.y-h*1.1+((i/4+t*1.1)%1)*h*1.1;c.beginPath();c.moveTo(p.x-w*.4,y);c.lineTo(p.x+w*.4,y);c.stroke()}
     for(const s of[-1,1])ball(c,p.x+s*w*.47,p.y-h*.55,h*.24,h*.52,'#ffe2bd','#c98f5c');c.restore()
   }

   // Sky, sun rays and hills only change with the window.
   function scene(){
     const {w,h,hy}=L,q=document.createElement('canvas');q.width=Math.ceil(w);q.height=Math.ceil(h);const c=q.getContext('2d');
     let g=c.createLinearGradient(0,0,0,hy*1.05);look.sky.forEach((k,i)=>g.addColorStop(i/2,k));c.fillStyle=g;c.fillRect(0,0,w,h);
     if(look.night)for(let i=0;i<60;i++){c.globalAlpha=.4+(i%5)*.12;star(c,(i*173.3)%w,(i*61.7)%(hy*.8),1.5+(i%4),'#fff7c4',null,i)}c.globalAlpha=1;
     for(const [k,amp,y] of[[0,.2,.93],[1,.11,1]]){c.fillStyle=look.hill[k];c.beginPath();c.moveTo(0,hy+4);for(let x=0;x<=w;x+=8)c.lineTo(x,hy*y-hy*amp*(.5+.5*Math.sin(x/(w*.11+k*24)+k*2+level)));c.lineTo(w,hy+4);c.fill()}
     g=c.createLinearGradient(0,hy*.72,0,hy);g.addColorStop(0,look.sky[2]+'00');g.addColorStop(1,look.sky[2]);c.fillStyle=g;c.fillRect(0,hy*.72,w,hy*.28+4);
     return q
   }
   const TREES=['grove1','shop0','grove2','deco11','shop2','grove3','shop4','grove0','shop1','festival1','shop3'];
   function ground(c){
     const {w,h,hy}=L,z=m.z,step=.8;
     c.fillStyle=look.grass[0];c.fillRect(0,hy,w,h-hy);
     for(let i=Math.floor((z+FAR)/step);i>=Math.floor((z-2.6)/step);i--){
       const d0=i*step-z,d1=d0+step,a=at(1,d0),b=at(1,d1),odd=i&1,la=w-a.x,lb=w-b.x;
       if(odd){c.fillStyle=look.grass[1];c.fillRect(0,b.y,w,a.y-b.y+1)}
       const edge=1.1,a2=at(edge,d0).x,b2=at(edge,d1).x;
       c.fillStyle=look.curb[odd];c.beginPath();c.moveTo(w-a2,a.y+1);c.lineTo(a2,a.y+1);c.lineTo(b2,b.y);c.lineTo(w-b2,b.y);c.fill();
       c.fillStyle=look.road[(i>>1)&1];c.beginPath();c.moveTo(la,a.y+2);c.lineTo(a.x,a.y+2);c.lineTo(b.x,b.y);c.lineTo(lb,b.y);c.fill();
       // Rounded paving stones, a paler one here and there, and the middle line.
       if(d0<9)for(let k=0;k<4;k++){const x0=-1+k*.5+.03,x1=x0+.44,p=at(x0,d0+.05),q=at(x1,d0+.05),r=at(x0,d1-.05),e=at(x1,d1-.05),n=((i*7+k*5)%9+9)%9;c.globalAlpha=(n===2?.6:n<5?.3:.14)*Math.min(1,(9-d0)/4);c.fillStyle='#fff';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.lineTo(e.x,e.y);c.lineTo(r.x,r.y);c.fill();
         if(n===2){const m=at((x0+x1)/2,(d0+d1)/2);c.globalAlpha*=.9;c.fillStyle=look.curb[0];c.save();c.translate(m.x,m.y);c.scale(1,.5);((i%2)?star(c,0,0,m.u*.085,look.curb[0],null,0):heart(c,0,0,m.u*.085,look.curb[0]));c.restore()}}
       c.globalAlpha=1;
       if(odd){const u=a.u*.018,v=b.u*.018;c.fillStyle='#ffffffd8';c.beginPath();c.moveTo(w/2-u,a.y);c.lineTo(w/2+u,a.y);c.lineTo(w/2+v,b.y);c.lineTo(w/2-v,b.y);c.fill()}
       for(const s of[-1,1]){const f=at(s*(1.3+((i*7+s*3)%5+5)%5*.13),d0+.3);c.fillStyle=['#fff','#ff9cc0','#ffe06a','#d5b0ff'][((i%4)+4)%4];const r=f.u*.028;if(r>.8)for(let e=0;e<5;e++){c.beginPath();c.arc(f.x+Math.cos(e*1.257)*r,f.y+Math.sin(e*1.257)*r,r*.72,0,TAU);c.fill()}}
     }
     const g=c.createLinearGradient(0,hy,0,hy+(h-hy)*.2);g.addColorStop(0,look.sky[2]);g.addColorStop(1,look.sky[2]+'00');c.fillStyle=g;c.fillRect(0,hy-1,w,(h-hy)*.2+1);
     const gap=2.1;for(let i=Math.floor((z+FAR-2)/gap);i>=Math.floor((z-1.4)/gap);i--)for(const s of[-1,1]){
       const d=i*gap+(s>0?1:0)-z;if(d<-1.6)continue;const n=TREES[((i*3+(s>0?5:0))%TREES.length+TREES.length)%TREES.length],shop=/shop|fest/.test(n),p=at(s*(shop?2.02:1.68),d),k=(shop?1.5:1.25)*p.u;
       shade(c,p.x,p.y,k*.36,k*.09,.16);pic(c,n,p.x,p.y-k*.44,k,Math.min(1,(FAR-2-d)/5))
     }
   }

   const spot=(q,up=0)=>{const x=q.x!=null&&q.t!=='gate'?q.x:q.x0==null?0:(q.x0+q.x1)/2,p=at(x,Math.max(-.2,q.z-m.z));return[p.x,p.y-p.u*up,p.u]};
   const ON={
     one({o:q}){seen.set(q,t);chain=chainT>0?chain+1:1;chainT=.7;sound('pop',Math.min(8,chain));const [x,y,u]=spot(q,.3);fx.burst(x,y,4,{kind:'star',color:'#d9ff9a',r:u*.05,speed:u*.9});big=Math.max(big,.35)},
     gate({o:q,from,good}){
       seen.set(q,t);const [x,y,u]=spot(q,.45);
       if(q.op==='×'&&q.v>=10){
         boom=1;o.hold(.3);o.flash(.42);o.shake(18);sound('power');sound('cheer',5);sound('curtain');shout('×'+q.v+'!!','#ffe14a',1.9);big=1.6;
         for(let i=0;i<2;i++)fx.add({x,y,kind:'ring',color:['#fff','#ffe14a'][i],r:u*(.9+i*.7),life:.45+i*.15});
         for(let i=0;i<60;i++)fx.add({kind:'paper',x:x+(Math.random()-.5)*u,y:y+(Math.random()-.5)*u*1.2,vx:(Math.random()-.5)*u*5,vy:-u*(1+Math.random()*3),g:u*4,life:1.2+Math.random()*.8,spin:(Math.random()-.5)*12,r:u*.06,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})
       }else if(good){sound('bonus');o.flash(.16);big=Math.max(big,q.op==='×'?1:.7);fx.add({x,y,kind:'ring',color:'#fff',r:u*.9,life:.45});fx.burst(x,y,q.op==='×'?18:10,{kind:'star',color:['#fff6b0','#9fe4ff','#ffc0dc'],r:u*.06,speed:u*1.8,up:u*.5})}
       else{sound('invalid');o.shake(9);fx.burst(x,y,9,{color:'#ff8fa6',r:u*.05,speed:u});fx.say(x,y,'−'+count(from-m.n),u*.24,'#ffd9df','#b01d45')}
     },
     turn({o:q}){const [x,y,u]=spot(q,.45);sound('star');fx.add({x,y,kind:'ring',color:'#9fe4ff',r:u*.9,life:.4})},
     hit({o:q,x}){hitT=t;q.shakeT=t;if(Math.random()<.7){const p=at(x,Math.max(0,q.z-m.z));fx.burst(p.x,p.y-p.u*.36,1,{kind:q.t==='ice'?'dot':'heart',color:q.t==='ice'?'#e8fbff':'#ffd0e0',r:p.u*.05,speed:p.u*.8,life:.35})}},
     clear({o:q}){
       const [x,y,u]=spot(q,.35);seen.set(q,t);
       if(q.t==='ice'){sound('bolt');sound('snip');o.shake(q.big?14:8);fx.burst(x,y,q.big?34:20,{kind:'dot',color:['#fff','#bdeeff','#7fcaf5'],r:u*.075,speed:u*2.6,up:u*.8,g:u*5});if(q.big)shout('열렸다!','#dff6ff',1)}
       else if(q.t==='mob'){sound('make');for(let i=0;i<(q.horde?34:14);i++)fx.add({kind:i%3?'heart':'star',x:x+(Math.random()-.5)*u*(q.x1-q.x0)*.8,y:y+(Math.random()-.5)*u*.4,vy:-u*(.5+Math.random()*1.4),vx:(Math.random()-.5)*u,life:.7+Math.random()*.5,r:u*.06,color:i%3?'#ff8fb0':'#ffe58a',spin:4});if(q.horde){o.shake(12);o.flash(.3)}}
       else{joy=.001;o.hold(.4);o.flash(.6);o.shake(22);sound('power');sound('cheer',6);sound('curtain');shout('이겼다!','#ffe14a',2.4);for(let i=0;i<90;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*L.h*.3,vy:150+Math.random()*170,vx:(Math.random()-.5)*50,life:2.6+Math.random(),spin:(Math.random()-.5)*8,r:7,color:['#ff7fa0','#ffd84a','#7fd8ff','#a6ec7c','#c79bff'][i%5]})}
     },
     drum({o:q}){gold=1;sound('beat',3);shout('노래가 커졌다!','#ffe58a');const [x,y,u]=spot(q,.4);fx.add({kind:'pic',s:'drum',x,y,vy:u*.9,vx:(L.w/2+m.x*L.R-x),life:.9,r:u*.3})},
     log({o:q,d}){sound('mallet');o.shake(13);hurtT=t;const p=at(q.x,0);fx.say(p.x,p.y-p.u*.6,'−'+count(d),p.u*.24,'#ffd9df','#7a2c10')},
     clash({o:q}){if(q.t==='boss'){sound('roll');shout('힘내자!','#fff',1.2)}else sound('mallet');o.shake(q.t==='boss'?16:8)},
     hurt({o:q}){if(t-hurtT<.07)return;hurtT=t;const p=at(Math.max(q.x0,Math.min(q.x1,m.x+(Math.random()-.5)*m.wide()*2)),.1);fx.burst(p.x,p.y-p.u*.2,3,{kind:Math.random()<.5?'star':'dot',color:['#fff','#ffd0e0','#cbb6f5'],r:p.u*.07,speed:p.u*1.5,up:p.u*.4,life:.45});if(q.t==='boss')o.shake(7);sound('swap')},
     sign({o:q}){shout('×'+q.m+' 문이다!','#ffe14a',1.6);sound('title')},
     lost(){sad=.001;o.shake(12);const p=at(m.x,-.3);fx.burst(p.x,p.y-p.u*.3,20,{kind:'dot',color:['#fff','#e8dcc8'],r:p.u*.08,speed:p.u*1.4})}
   };

   // The parade itself: everyone runs to their own place around the middle.
   function crowd(dt){
     const want=sad?0:Math.min(CROWD,m.n-1),w=m.wide();
     while(pals.length<want){const i=pals.length,a=Math.random()*TAU;pals.push({k:(i*5+level)%8,x:m.x+Math.cos(a)*w*.3,z:-.35+Math.sin(a)*w*.3,a:Math.random()*9,q:9+Math.random()*7,s:0,wait:boom?i*.005:0})}
     while(pals.length>want){const p=pals.pop(),b=at(p.x,p.z);if(pals.length%2===0)fx.burst(b.x,b.y-b.u*.15,2,{color:'#fff',r:b.u*.07,speed:b.u*.8,life:.35})}
     const n=pals.length;
     pals.forEach((p,i)=>{
       const a=i*2.39996,r=w*Math.sqrt((i+.8)/Math.max(6,n));p.wait-=dt;
       const run=m.fight?.22+.1*Math.sin(t*12+p.a):0,tx=m.x+Math.cos(a)*r,tz=-.16-w+Math.sin(a)*r*.95+run;
       const f=Math.min(1,dt*p.q);p.x+=(tx-p.x)*f;p.z+=(tz-p.z)*f;if(p.wait<=0)p.s+=(1-p.s)*Math.min(1,dt*11)
     })
   }
   function tick(dt,stick,w,h){
     layout(w,h);t+=dt;
     for(const q of m.list)if(q.n0==null&&q.n)q.n0=q.n;
     if(stick?.x)m.to+=stick.x*2.6*dt;
     m.step(dt);
     for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     if(!m.done)for(const q of m.list)if(q.t==='sign'&&q.past&&!q.told){q.told=1;ON.sign({o:q})}
     if(joy)joy+=dt;if(sad)sad+=dt;chainT-=dt;boom=Math.max(0,boom-dt);
     crowd(dt);fx.tick(dt);
     const gap=m.n-shown;shown=Math.abs(gap)<1?m.n:shown+gap*Math.min(1,dt*(gap>0?7:14));
     big=Math.max(0,big-dt*2.2);lean+=((m.to-m.x)-lean)*Math.min(1,dt*9);
     tipT=Math.max(0,tipT-dt);if(banner&&(banner.t+=dt)>banner.sec)banner=null
   }
   function draw(c,w,h){
     layout(w,h);back||=scene();c.drawImage(back,0,0,w,h);
     c.save();c.translate(w/2,L.hy);c.rotate(t*.05);c.fillStyle=joy?'#fff6b055':'#ffffff26';for(let i=0;i<14;i++){c.rotate(TAU/14);c.beginPath();c.moveTo(0,0);c.lineTo(h,-h*.1);c.lineTo(h,h*.1);c.fill()}c.restore();
     c.fillStyle=look.night?'#ffffff4a':'#ffffffd8';for(let i=0;i<5;i++){const x=((i*.27+t*.006*(1+i%3))%1.3-.15)*w,y=L.hy*(.34+(i*.37%1)*.4),s=Math.min(30,L.hy*.12)*(.7+(i%3)*.3);c.beginPath();c.arc(x,y,s,0,TAU);c.arc(x+s*1.1,y+s*.2,s*.75,0,TAU);c.arc(x-s*1.1,y+s*.25,s*.65,0,TAU);c.fill()}
     if(joy){const k=Math.min(1,joy/1.1);c.save();c.globalAlpha=.75;c.lineWidth=Math.max(5,h*.013);['#ff7f8f','#ffb45a','#ffe66a','#8fe88a','#7ccbff','#c79bff'].forEach((q,i)=>{c.strokeStyle=q;c.beginPath();c.arc(w/2,L.hy+8,Math.min(w*.46,L.hy*.86)-i*c.lineWidth,Math.PI,Math.PI+Math.PI*k);c.stroke()});c.restore()}
     ground(c);
     const items=[];
     for(const q of m.list){
       const d=q.z-m.z;if(d>FAR||d<-1.4)continue;
       if(q.t==='gate')items.push({d,f:()=>gate(c,q,d)});
       else if(q.t==='one'){if(!q.done)items.push({d,f(){if(d<-1.1)return;const p=at(q.x,d),b=Math.sin(t*5+q.id)*p.u*.03;c.globalAlpha=Math.min(1,(FAR-d)/4,1+Math.min(0,d));shade(c,p.x,p.y,p.u*.13,p.u*.04,.18);put(c,one(q.v),p.x,p.y-p.u*.1+b,p.u*.3);c.globalAlpha=1}})}
       else if(q.t==='log')items.push({d,f:()=>log(c,q,d)});
       else if(q.t==='boss'){if(!q.done||joy)items.push({d,f:()=>king(c,q,d)})}
       else if(q.done)continue;
       else if(q.t==='ice')items.push({d:d+.01,f:()=>ice(c,q,d)});
       else if(q.t==='mob')mob(c,q,d,items)
     }
     for(const s of m.notes){const d=s.z-m.z;items.push({d,f(){const p=at(s.x,d),r=p.u*(m.loud>1?.062:.046);if(m.loud>1)star(c,p.x,p.y-p.u*.26,r*1.25,'#fff29a','#ff9d2e',t*9+s.x*9);else heart(c,p.x,p.y-p.u*.26,r,s.x*37%1>.5?'#ff7fa6':'#ff9f4d')}})}
     const small=pals.length>40?.3:.35;
     pals.forEach((p,i)=>items.push({d:p.z,f(){
       const b=at(p.x,p.z),k=p.s<.02?0:p.s*(1+.35*Math.sin(Math.min(1,p.s)*Math.PI)),hop=Math.abs(Math.sin(t*(joy?8:11)+p.a))*b.u*(joy?.16:.045);
       if(!k)return;if(i<46)shade(c,b.x,b.y,b.u*.09*k,b.u*.03*k,.16);
       if(joy>.5)friend(c,p.k,b.x,b.y-hop,b.u*small*1.45,{step:t*8+p.a,flip:i%2});
       else put(c,pal(p.k,Math.sin(t*11+p.a)>0?1:0),b.x,b.y-hop,b.u*small*k)
     }}));
     items.push({d:-.02,f(){
       const p=at(m.x,.02),hop=joy?Math.abs(Math.sin(t*8))*p.u*.2:Math.abs(Math.sin(t*11))*p.u*.03,H=p.u*.78;
       shade(c,p.x,p.y,p.u*.17,p.u*.05,.22);if(gold||boom)glow(c,p.x,p.y-p.u*.3,p.u*.55,'rgba(255,225,110,.7)');
       if(sad)dream(c,p.x,p.y,H,{pose:'rest',step:t*4});else if(joy>.5)dream(c,p.x,p.y-hop,H,{pose:'hello',step:t*8});
       else dream(c,p.x,p.y-hop,H,{dx:(lean<-.03?-1:1)*.62,dy:-1,step:t*15})
     }});
     items.sort((a,b)=>b.d-a.d);for(const q of items)q.f();c.globalAlpha=1;
     if(!sad){const p=at(m.x,.02);tag(c,Math.max(p.u*.4,Math.min(w-p.u*.4,p.x)),p.y-p.u*.1,count(Math.round(shown)),'me',p.u*(.18+.1*Math.min(1.4,big)))}
     fx.draw(c);
     if(first&&m.t<5&&!drag?.moved){const k=Math.sin(t*2.6),x=w/2+k*L.R*.5,y=Math.min(h-34,L.cy+L.R*.34);c.save();c.globalAlpha=Math.min(1,5-m.t);c.strokeStyle='#ffffffb0';c.lineWidth=7;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(w/2-L.R*.5,y);c.lineTo(w/2+L.R*.5,y);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.strokeStyle='#5b2c0c';c.lineWidth=3;c.beginPath();c.arc(x,y,15,0,TAU);c.fill();c.stroke();c.restore()}
     if(banner){const k=Math.min(1,banner.t*5),q=banner.t>banner.sec-.3?(banner.sec-banner.t)/.3:1;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,Math.max(L.hy*.72,h*.2),Math.min(banner.s.length<6?76:46,w*(banner.s.length<6?.18:.1),h*.17)*(k<1?.4+k*.8:1.2-Math.min(.2,(banner.t-.2)*1.4)+.03*Math.sin(t*9)),banner.color,'#a8385a',.2);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h-s*1.9;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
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
   const HINT=['얼음 앞에 서면 노래로 깨져요','+1을 모으고 큰 문으로!','빨간 문은 피해요'];
   return {model:m,tick,draw,down,move,up,cancel(){drag=null},
     get over(){return m.done&&{...m.done,wait:m.done.won?2500:900,title:m.done.won?'친구 '+count(m.n)+'명!':'다시 모여요!',line:m.done.won?'먹구름 대장도 웃었어요':HINT[level%3],pic:'worried'}},
     hud(){const k=Math.min(1,m.z/(m.end-.5));return '<span class="plClock"><i style="width:'+Math.round(100*k)+'%"></i><b>'+(k>=.99?'대장이다!':'대장까지 '+Math.ceil((m.end-m.z)*4)+'걸음')+'</b></span><span class="plSave">×'+m.top+'</span>'}}
 }
 return Object.freeze({V,SEE,nice,after,song,top,pilot,count,model,create})
})();
