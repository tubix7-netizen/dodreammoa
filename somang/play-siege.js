// How 성문을 지켜라 looks on a graphics card: a stone causeway under one low
// sun, animal knights in steel, a dark army that comes out of its gate, and
// everything shaped in three dimensions (play-field.js). The rules stay in
// play-guard.js; without the graphics card that file draws its flat picture.
globalThis.PlaySiege=(()=>{
 'use strict';
 const BIN='art/gate3d.bin?v=war1',BACK=-.95,DEEP=9,TAU=Math.PI*2;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2);
 const dir=(x,y,z)=>{const l=Math.hypot(x,y,z);return [x/l,y/l,z/l]},mul=(a,k)=>a.map(v=>v*k);
 // Five lands, five hours of the day.
 const AIR=[
   {kind:0,low:-1.7,hi:'#2fb0c4',lo:'#0b3f63',sun:dir(-.62,.62,-.30),sunCol:mul(lin('#ffcf92'),2.0),skyCol:mul(lin('#8fc0ea'),.62),lowCol:mul(lin('#4f7f8c'),.42),fog:mul(lin('#e0a07c'),.62),fogs:[15,.050,-1.2,.35],stone:[.52,.47,.42,.55],
     set:[['cliff1',9,2.3,7,-1.9,1.3],['column',5,1.55,3,-1.75,1.1],['palm',8,1.9,6,-1.2,1.15],['ship',3,3.2,8,-1.72,1.25],['stones',9,1.45,5,-1.72,1.4]],grade:{sat:1.08,shade:[.0,.012,.03],sun:[.035,.018,-.01]}},
   {kind:1,low:-.32,hi:'#7fa446',lo:'#33552c',sun:dir(-.55,.66,-.32),sunCol:mul(lin('#ffeab8'),1.9),skyCol:mul(lin('#a9cfe0'),.60),lowCol:mul(lin('#5f7a48'),.45),fog:mul(lin('#a9cbb4'),.55),fogs:[14,.052,-.1,.5],stone:[.52,.47,.42,.55],
     set:[['pine',15,1.8,8,-.34,1.15],['tree',9,1.6,6,-.34,1.0],['bloom',6,1.6,5,-.34,.95],['grass',44,1.28,4,-.33,1.0],['stones',9,1.5,5,-.34,1],['cliff2',5,4,8,-.6,1.4]],grade:{sat:1.08,shade:[0,.012,.02],sun:[.025,.02,0]}},
   {kind:2,low:-.30,hi:'#e0a860',lo:'#a8683a',sun:dir(-.70,.50,-.26),sunCol:mul(lin('#ffbc74'),2.3),skyCol:mul(lin('#9fb4e0'),.50),lowCol:mul(lin('#a0683f'),.52),fog:mul(lin('#e08e58'),.58),fogs:[14,.052,-.1,.5],stone:[.62,.43,.27,.60],
     set:[['obelisk',5,1.7,5,-.32,1.25],['palm',8,1.7,6,-.32,1.1],['cactus',10,1.5,5,-.32,.9],['column',7,1.6,5,-.32,1.1],['cliff1',7,3.4,8,-.6,1.5,[.80,.46,.26,.62]],['stones',12,1.4,6,-.32,1,[.74,.5,.3,.5]],['cart',2,1.6,2,-.32,1.1]],grade:{sat:1.06,shade:[.02,0,.03],sun:[.03,.012,-.012]}},
   {kind:3,low:-1.6,hi:'#2a5f9a',lo:'#070f2c',sun:dir(-.40,.80,.18),sunCol:mul(lin('#a8c4ff'),1.35),skyCol:mul(lin('#5f74d8'),.52),lowCol:mul(lin('#2a2c66'),.55),fog:mul(lin('#2c2f6e'),.80),fogs:[13,.055,-1.0,.5],stone:[.36,.38,.62,.55],night:1,
     set:[['crystal',14,1.6,6,-1.5,1.25],['icespike',7,1.7,6,-1.5,1.2],['deadtree',7,1.8,6,-1.0,1.3],['cliff2',9,2.4,7,-2.0,1.35,[.34,.36,.62,.45]],['pine',6,2.4,7,-.9,1.1,[.16,.26,.5,.4]]],grade:{sat:1.10,shade:[.0,.004,.035],sun:[0,.01,.03]}},
   {kind:4,low:-1.5,hi:'#ff6a1a',lo:'#200808',sun:dir(-.50,.68,.10),sunCol:mul(lin('#ffb890'),1.55),skyCol:mul(lin('#a06a8a'),.46),lowCol:mul(lin('#ff5a1a'),.46),fog:mul(lin('#6a2420'),.80),fogs:[13,.055,-.9,.5],stone:[.36,.30,.34,.44],night:1,
     set:[['spire',15,1.7,7,-1.7,1.35],['ember',9,1.6,6,-1.45,1.15],['deadtree',5,1.9,6,-1.2,1.2],['cliff2',8,2.6,7,-2.0,1.4,[.16,.11,.14,.6]]],grade:{sat:1.08,shade:[.03,0,.02],sun:[.03,.0,-.01]}}
 ];
 // Who is who: the model, its size, and how it moves. A minus: wings that beat.
 const WHO={crab:['beetle',.40,.7],'g-foe1':['spear',.35,.75],jelly:['shade',.37,.4],'g-foe0':['grunt',.35,.8],'g-foe2':['grunt',.36,.8,[.30,.34,.52,.32]],slime:['beetle',.40,.7,[.30,.52,.20,.45]],imp:['bat',.42,-1],'g-foe3':['spear',.36,.75,[.52,.24,.22,.28]],cactus:['beetle',.42,.7,[.60,.42,.18,.42]],'g-foe4':['shade',.38,.4,[.42,.12,.20,.35]],ghost:['shade',.38,.4,[.40,.52,.85,.42]],bat:['bat',.42,-1],puff:['beetle',.40,.7,[.28,.30,.60,.45]],drake:['bat',.48,-1,[.75,.20,.10,.5]]};
 const LORD={seal:['warlord',.74],'g-king':['king',.68],golem:['golem',.80],owl:['owl',.72],dragon:['dragon',.70],'g-giant':['brute',.80]};
 const PALS=['pal-rabbit','pal-bear','pal-fox','pal-cat'];

 // One field for every battle; it is kept with the light it belongs to.
 function field(light){
   if(light.field!==undefined)return light.field;
   let f=null;try{f=globalThis.PlayField&&globalThis.DecompressionStream?PlayField.create(light.gl,light.noise):null}catch(e){console.warn(e.message)}
   light.again=()=>{light.field=undefined;light.war=(light.war||0)+1};light.field=f;if(f)f.coming=f.load(BIN).catch(e=>{console.warn(e.message);f.lost=true});return f
 }

 function create(o){
   const {m,P,at,light,air,K,hue,fx,count,word,face,text,FONT,flat}=o;let F=field(light),kept=light.war||0;if(!F)return null;
   const A=AIR[P.land],rand=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647})(P.land*977+P.k*31+7);let dead=[],laid=false,t=0,L=null,gust=0;
   const GLYPH={fire:'#ff8a2a',fan:'#ff5a2a',ball:'#ff6a14',bolt:'#ffc42a',beam:'#ff6ad0',snow:'#5ac8ff',drum:'#ffb03a',star:'#ffc83a',love:'#ff4a8a',wind:'#3fe0b0',bird:'#ff6a2a'};
   function lay(){
     laid=true;F.clear();const s=A.stone;
     for(let i=-1;i<6;i++){F.set('road'+(i&1?1:2),0,0,i*2.4+1.2,{yaw:i%3?0:Math.PI,tint:s});for(const e of[-1,1]){F.set('rail',e*1.17,0,i*2.4+1.2,{yaw:e>0?0:Math.PI,tint:s});F.set('pillar',e*1.17,0,i*2.4,{tint:s,s:1.05})}}
     for(let i=-7;i<7;i++)F.set('rampart',i*1.04+.52,-.10,BACK-.62,{tint:s});for(const e of[-1,1])F.set('tower',e*2.35,-.5,BACK-.5,{s:1.25,tint:s,yaw:e>0?Math.PI:0});
     F.set('hellgate',0,0,13.9,{s:.98});for(const e of[-1,1]){F.set('warflag',e*1.42,-.1,11.6,{s:1.15});F.set('warflag',e*2.0,-.3,12.6,{s:1.4});F.set('tent',e*3.0,A.low,13.2,{s:1.3,yaw:e*.4});if(P.land!==1)F.set('cliff2',e*2.7,A.low-.3,14.2,{s:1.75,yaw:e*1.1,tint:P.land===2?[.80,.46,.26,.62]:P.land===3?[.34,.36,.62,.45]:P.land===4?[.16,.11,.14,.6]:s})}
     for(const [n,k,x0,span,y,z,tint] of A.set)for(let i=0;i<k;i++){const e=i%2?1:-1,q=(i+rand()*.8)/k,far=-1+q*22;F.set(n,e*(x0+rand()**1.5*span),y,far,{s:z*(.75+rand()*.5),yaw:rand()*TAU,tint:tint||(n==='cliff1'||n==='cliff2'||n==='column'||n==='stones'?s:undefined)})}
   }
   // --- words: light letters with a thin dark edge, no balloons
   let words=[];
   const put=(s,x,y,size,col='#ffffff',edge='#0b1024',a=1)=>words.push([s,x,Math.max(y,(L.flat?54:62)+size*.6),size,col,edge,a]);
   function letters(c){
     c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
     for(const [s,x,y,z,col,edge,a] of words){c.globalAlpha=a;c.font='700 '+z.toFixed(1)+'px '+FONT;c.lineWidth=Math.max(2.4,z*.15);c.strokeStyle=edge;c.strokeText(s,x,y+z*.03);const g=c.createLinearGradient(0,y-z*.5,0,y+z*.45);g.addColorStop(0,'#ffffff');g.addColorStop(.42,'#ffffff');g.addColorStop(1,col);c.fillStyle=g;c.fillText(s,x,y)}
     c.globalAlpha=1;words=[]
   }
   function strip(c,x,y,w,h,k,a,b){c.fillStyle='#070a18d8';c.beginPath();c.roundRect(x-w/2-2,y-2,w+4,h+4,(h+4)/2);c.fill();if(k<=0)return;const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.roundRect(x-w/2,y,Math.max(h,w*Math.min(1,k)),h,h/2);c.fill()}
   const bars=[];

   // --- what stands on the road
   const HOT=.09,shake=q=>t-(q.shakeT||-9)<.1?Math.sin(t*90)*.018:0;
   function wall_(q,d,ht,col,a,post,grow=1){ // two stones and the force between them
     const x0=q.x0+.07,x1=q.x1-.07,mid=(x0+x1)/2,p=at(mid,d),u=p.u,H=ht*u,w=(x1-x0)*u;
     if(a>.95)for(const x of[x0,x1])F.add('pylon-'+post,x,0,d,{s:ht*1.12});
     light.put(K.FIELD,p.x,p.y-H*.5*grow,w*.5,H*.5*grow,0,0,col,a*.92,(q.id||0)*.37);light.lamp(p.x,p.y,w*.7,col,.5*a,.4);F.lamp(mid,.3,d-.25,1.7,lin(col),1.5*a);
     if(Math.random()<.5*a)air.emit({kind:K.MOTE,x:p.x+(Math.random()-.5)*w,y:p.y,vy:-H*(.7+Math.random()),drag:.7,life:.7,s0:u*.030,s1:u*.008,color:col,a});
     return {x:p.x,y:p.y,u,H,w}
   }
   const bad=q=>q.op==='÷'||q.op==='+'&&q.v<0;
   const THING={
     gate(q,d,gone=0){
       const a=(d<0?Math.max(0,1+d*2):1)*(1-gone);if(a<=.02)return;
       if(q.off){const k=(m.t-q.offT)/.38;if(k<1){const e=q.off*(1-k*k*(3-2*k));q={...q,x0:q.x0+e,x1:q.x1+e}}}
       const s=q.list?face(q):q,great=q.big&&q.op==='×',kind=q.luck?'luck':bad(s)?'red':s.op==='×'?'gold':'blue',col={luck:'#a04cff',red:'#ff2338',gold:'#ff9a1a',blue:'#2a86ff'}[kind],ht=great?1.25:.74,g=wall_(q,d,ht,col,a,kind,1+gone*.6);
       if(great&&Math.random()<.5)air.emit({kind:K.GLINT,x:g.x+(Math.random()-.5)*g.w,y:g.y-g.H*Math.random(),life:.5,s0:g.u*.02,s1:g.u*.14,color:'#ffe08a',fade:2});
       const w=q.luck?'?':word(s),z=q.luck?g.u*.56*(1+.06*Math.sin(t*6)):Math.min(g.u*(great?.66:.46),g.w*1.5/Math.max(2,w.length));let y=g.y-g.H*.54;
       if(q.list){const p=q.ph+.5*Math.max(0,q.z)**1.6,f=p-Math.floor(p);if(f<.18)y+=(1-f/.18)*g.u*.12}
       put(w,g.x,y,z,{luck:'#e6c4ff',red:'#ffb0b0',gold:'#ffd76a',blue:'#a8dcff'}[kind],{luck:'#2a0a5a',red:'#4a0412',gold:'#5a2400',blue:'#06205a'}[kind],a)
     },
     arch(q,d){const age=m.t-q.at,k=Math.min(1,age*4)*Math.min(1,Math.max(0,(q.stay-age)*4));if(k<=0)return;const hot=t-(q.passT||-9)<.12,g=wall_(q,d,.42*k,'#19d0f0',k*(hot?1:.8),'blue');if(hot)light.put(K.GLOW,g.x,g.y-g.H*.5,g.w*.6,g.H,0,0,'#5fe8ff',.7);put('×'+q.v,g.x,g.y-g.u*.22,g.u*.34*(hot?1.12:1),'#a8f4ff','#063a5a',k)},
     ice(q,d){
       const mid=(q.x0+q.x1)/2,p=at(mid,d),u=p.u,hot=t-(q.shakeT||-9)<.1,left=q.hp/(q.all||q.hp);F.add('icewall',mid+shake(q),0,d,{s:q.x1-q.x0,hot:hot?.35:0,burn:Math.max(0,(1-left)*.22)});F.lamp(mid,.4,d-.5,1.6,[.25,.7,1],1.1);light.lamp(p.x,p.y-u*.3,u*.8,'#4fb4ff',.4);
       if(Math.random()<.2)air.emit({kind:K.SMOKE,x:p.x+(Math.random()-.5)*u,y:p.y,vx:(Math.random()-.5)*u*.3,vy:-u*.1,life:1.4,s0:u*.12,s1:u*.34,color:'#cfeaff',a:.20,rot:Math.random()*6});if(Math.random()<.15)air.emit({kind:K.GLINT,x:p.x+(Math.random()-.5)*u*.8,y:p.y-Math.random()*u*.6,life:.4,s0:u*.02,s1:u*.12,color:'#dff6ff',fade:2});
       put(count(Math.ceil(q.hp)),p.x,p.y-u*.30,u*.36*(hot?1.12:1),'#bfe8ff','#06284a')
     },
     crate(q,d){
       const hot=t-(q.shakeT||-9)<.1,p=at(q.x,d),u=p.u,w=(q.x1-q.x0)*1.02,a=Math.max(0,Math.min(1,1+d)),left=q.hp/q.all,col=q.luck?'#c06aff':q.arm?GLYPH[q.arm]:q.op==='×'?'#ffb52e':'#4fb0ff',sq=hot?1.05:1;if(a<.1)return;
       F.add(q.luck?'crate-luck':q.arm||q.op==='×'?'crate-gold':'crate',q.x+shake(q),0,d,{s:w*sq,hot:hot?.18:0});F.lamp(q.x,w*1.25,d-.1,1.5,lin(col),1.4+1.6*(1-left));light.put(K.RAYS,p.x,p.y-u*w*1.35,u*.62,u*.62,t*.3+q.id,0,col,(.30+.5*(1-left))*a,q.id);light.put(K.GLOW,p.x,p.y-u*w*1.35,u*.46,u*.46,0,0,col,.55*a);
       const n=count(Math.ceil(q.hp));put(n,p.x,p.y-u*.24,Math.min(u*.32,w*u*1.1/n.length)*(hot?1.14:1),'#ffe9c0','#1a0c06',a);
       const y=w*1.36+Math.sin(t*3+q.id)*.03,gy=p.y-u*y;
       if(q.arm)sign(q.arm,q.x,y,d,p.x,gy,u*.24,a);else{const s=q.luck?'?':word(q);light.put(K.SIGIL,p.x,gy,u*.27,u*.27,0,.3,col,.8*a,q.id);put(s,p.x,gy,q.luck?u*.40*(1+.08*Math.sin(t*6)):Math.min(u*.29,u*.7/s.length),q.luck?'#f0c8ff':'#ffe9a0',q.luck?'#2a0a5a':'#3a1c04',a)}
     },
     hoop(q,d){const p=at(q.x,d),u=p.u,v=Math.round(q.v),neg=v<0,hot=t-(q.shakeT||-9)<.12,col=neg?'#ff2a3e':'#3fe05a';F.add(neg?'hoop-bad':'hoop-good',q.x,0,d,{s:.62*(hot?1.05:1),hot:hot?.2:0});F.lamp(q.x,.4,d-.3,1.3,lin(col),1.2);const y=p.y-u*.385;light.put(K.FIELD,p.x,y,u*.17,u*.17,0,0,col,.45,q.id*.3);light.put(K.GLOW,p.x,y,u*.40,u*.40,0,0,col,.45);const n=(neg?'−':'+')+count(Math.abs(v));put(n,p.x,y,Math.min(u*.29,u*.8/n.length)*(hot?1.14:1),neg?'#ffb0b4':'#c4ffc0',neg?'#4a0410':'#064a16')},
     one(q,d){const p=at(q.x,d),u=p.u,a=Math.max(0,Math.min(1,1.3+d)),h=.05+.03*Math.sin(t*4+q.id);F.add('token',q.x,h,d,{s:.72,yaw:Math.sin(t*2+q.id)*.35});light.put(K.GLOW,p.x,p.y-u*(h+.17),u*.20,u*.20,0,0,'#2f9aff',.40*a);const s='+'+count(q.v);put(s,p.x,p.y-u*(h+.175),u*Math.min(.19,.42/s.length),'#cfeaff','#06205a',a)},
     rock(q,d){const p=at(q.x,d),u=p.u,w=q.x1-q.x0,hot=t-(q.shakeT||-9)<.08;F.add('boulder',q.x+shake(q),w*.46,d,{s:w,ahead:-t*2.2-q.id,hot:hot?.25:0});put(count(Math.ceil(q.hp)),p.x,p.y-u*w*1.12,u*.25,'#ffd8b0','#2a1408');if(Math.random()<.5)air.emit({kind:K.SMOKE,x:p.x+(Math.random()-.5)*w*u,y:p.y,vx:(Math.random()-.5)*u*.5,vy:-u*.2,life:.8,s0:u*.08,s1:u*.3,color:'#a08a74',a:.4,rot:Math.random()*6})}
   };
   // The power that waits in a chest, already awake.
   function sign(arm,X,Y,Z,x,y,r,a){
     const c=GLYPH[arm];
     if(arm==='fire')light.put(K.FLAME,x,y-r*.1,r*.72,r*1.25,0,.8,c,a,1);else if(arm==='fan')for(const e of[-1,0,1])light.put(K.FLAME,x+e*r*.55,y+Math.abs(e)*r*.12,r*.42,r*(e?.85:1.1),e*.5,.8,c,a,e+3);
     else if(arm==='ball'){light.put(K.FIREBALL,x+r*.34,y-r*.5,r*.62,r*1.15,2.55,0,c,a,2)}else if(arm==='bolt'){light.put(K.BOLT,x,y,r*.85,r*1.35,.35,0,c,a,1);light.put(K.BOLT,x,y,r*.8,r*1.3,-.4,0,'#9fb0ff',a*.8,4)}
     else if(arm==='beam'){for(const [h,e] of[['#ff4a8a',-.5],['#ffd84a',0],['#5ab4ff',.5]])light.put(K.BEAM,x+e*r*.8,y,r*.34,r*1.1,.5,0,h,a*.9,e)}
     else if(arm==='snow')for(let i=0;i<3;i++)light.put(K.SHARD,x+Math.cos(t+i*2.09)*r*.5,y+Math.sin(t*1.3+i*2.09)*r*.22,r*.34,r*.95,Math.sin(t+i)*.3,0,'#7ad0ff',a,i);
     else if(arm==='wind')light.put(K.VORTEX,x,y,r*.95,r*1.25,0,0,c,a,2);
     else F.add({star:'star',love:'heart',drum:'drum',bird:'phoenix'}[arm],X,Y,Z,{s:arm==='bird'?.36:.46,yaw:arm==='bird'?Math.sin(t)*.5:Math.sin(t*1.6)*.7,ahead:arm==='bird'?-.9:arm==='drum'?-.8:0,step:t*8,walk:arm==='bird'?-.7:0})
   }
   function foe(q,d){
     const p=at(q.x,d),u=p.u,cold=q.slow>m.t,hot=t-(q.hot||-9)<.07||m.t-(q.hurt??-9)<.05,ice=[.45,.80,1,.62],step=t*(q.run?15:cold?3.5:9)+q.id*1.7;let n,s,walk=.8,tint;
     if(q.big){n=q.shield?'shielder':'brute';s=q.shield?.52:.56;walk=.6}else if(q.gold){n='thief';s=.46;walk=1}else if(q.bomb){n='bomber';s=.38}else if(q.shield){n='shielder';s=.38}else if(q.run){n='wolf';s=.46;walk=1.1}else [n,s,walk,tint]=WHO[P.boss&&0||o.foes[q.k%5]]||WHO['g-foe0'];
     const fly=walk<0;F.add(n,q.x,fly?.16+.06*Math.sin(t*5+q.id):n==='shade'?.05+.03*Math.sin(t*3+q.id):0,d,{s:s*(hot?1.04:1),step,walk:fly?-1:walk,tint:cold?ice:tint,hot:hot?HOT*2.6:0,yaw:Math.sin(q.id*7)*.16,ahead:hot?.16:0});
     if(q.big){strip2(p.x,p.y-u*1.30,u*.62,u*.055,q.hp/q.all);put(count(Math.ceil(q.hp)),p.x,p.y-u*1.42,u*.22,'#ffd0c0','#2a0408')}
     else if(q.gold){light.put(K.GLOW,p.x,p.y-u*.4,u*.7,u*.7,0,0,'#ffb52e',.6);F.lamp(q.x,.5,d-.3,1.4,[1,.7,.2],1.6);strip2(p.x,p.y-u*.98,u*.44,u*.05,q.hp/q.all,'#ffe58a','#e09a1e');if(Math.random()<.4)air.emit({kind:K.GLINT,x:p.x+(Math.random()-.5)*u*.4,y:p.y-Math.random()*u*.7,vy:u*.2,life:.5,s0:u*.02,s1:u*.13,color:'#ffe9a0',fade:2})}
     else if(q.bomb){const y=p.y-u*.50;light.put(K.GLINT,p.x,y,u*(.14+.06*Math.sin(t*23)),u*.16,t*7,0,'#ffc84a',1);light.lamp(p.x,y,u*.35,'#ff9a2a',.6);if(Math.random()<.5)air.emit({kind:K.STREAK,x:p.x,y,vx:(Math.random()-.5)*u*2,vy:-u*(.6+Math.random()*1.4),g:u*4,life:.35,s0:u*.02,s1:u*.004,long:7,way:true,color:'#ffc04a',fade:3})}
     if(q.shield)put(count(Math.ceil(q.hp)),p.x,p.y-u*(q.big?.42:.30),u*.17,'#ffd0c0','#1a0c10')
   }
   const strip2=(x,y,w,h,k,a='#ff8a7a',b='#d01c34')=>bars.push([x,y,w,h,k,a,b]);
   function lord(q,d,joy){
     const n=q.boss||q.chief||'g-king',[name,s0]=LORD[n]||LORD['g-king'],p=at(q.x,d),u=p.u*(q.twin?.72:1),s=s0*(q.twin?.72:1),hot=t-(q.hot||-9)<.06,mad=q.ran>m.t||q.rage>1,wind=q.mv&&!joy,blow=q.blow>m.t,back=q.back>m.t,burn=joy?Math.min(1,Math.max(0,(joy-.5)/1.5)):0,h=F.high(name)*s;
     F.add(name,q.x+(mad||wind?Math.sin(t*60)*.012:0),joy?joy*.05:0,d,{s,step:t*(mad?11:q.still?2.4:6),walk:n==='dragon'||n==='owl'?-(wind||blow?1:.55):q.still?.25:.62,blow:wind?1.1:blow?-1:0,hot:hot&&t%.24<.07?.22:wind?.12+.12*Math.sin(t*22):0,tint:wind?[1,.16,.10,.22+.14*Math.sin(t*22)]:undefined,ahead:back||joy?.32:blow?-.24:wind?.14:0,burn,yaw:Math.sin(t*.9)*.10});
     if(burn>=1)return;const c=wind||mad?'#ff2a3e':'#8a3cff';F.lamp(q.x,.5,d-.9,2.8,lin(c),wind?3:1.8);light.put(K.SIGIL,p.x,p.y,u*1.15,u*.48,0,.3,c,(wind?.9:.42)*(1-burn),3);
     if(Math.random()<.5)air.emit({kind:K.SMOKE,x:p.x+(Math.random()-.5)*u*1.4,y:p.y,vx:(Math.random()-.5)*u*.4,vy:-u*.3,life:1.3,s0:u*.15,s1:u*.5,color:P.land===0?'#bcd8e6':'#33233f',a:.34,rot:Math.random()*6});
     if(wind&&Math.random()<.8)air.emit({kind:K.MOTE,x:p.x+(Math.random()-.5)*u*2,y:p.y-Math.random()*u*2,vx:0,vy:-u,life:.5,s0:u*.05,s1:u*.01,color:'#ff6a4a'});
     if(!joy){const y=Math.max(L.flat?88:112,p.y-u*h/s*s0-u*.16);strip2(p.x,y,u*1.25,u*.085,q.hp/q.all,'#ff7a6a','#c0102c');put(count(Math.ceil(q.hp)),p.x,y-u*.17,u*.30,'#ffc8b8','#2a0408');if(wind)put('!',p.x+u*.82,y+u*.02,u*(.6+.08*Math.sin(t*20)),'#ff5a4a','#2a0004')}
   }
   // What is about to be struck: a burning seal that fills up.
   function zone(q){
     const k=Math.max(0,Math.min(1,(m.t-q.t0)/(q.at-q.t0))),c={cold:'#3ab4ff',rock:'#ff9a1a',fire:'#ff3a14'}[q.kind],mid=(q.x0+q.x1)/2,w=q.x1-q.x0,b=.5+.5*Math.sin(t*(10+k*22));F.lamp(mid,.5,.2,w*2.2,lin(c),1.2+2*k);
     const n=Math.max(1,Math.round(w/.95));for(let i=0;i<n;i++){const p=at(q.x0+w*(i+.5)/n,.1),r=p.u*w/n*.52;light.put(K.SIGIL,p.x,p.y,r,r*.62,0,.2+.3*k,c,1,q.t0+i);light.put(K.GLOW,p.x,p.y,r*1.3*(.3+.9*k),r*.8*(.3+.9*k),0,0,c,.5+.4*b);light.put(K.RING,p.x,p.y,r*k,r*.62*k,0,.2,c,.9,1)}
     const p=at(mid,.1);if(Math.random()<.8)air.emit({kind:K.MOTE,x:p.x+(Math.random()-.5)*w*p.u,y:p.y+p.u*.3*(Math.random()-.5),vy:-70-Math.random()*100,life:.6,s0:4,s1:1,color:c});put('!',p.x,p.y,Math.min(58,w*p.u*.5)*(1+.12*b),q.kind==='cold'?'#a8e4ff':'#ffb090','#1a0408',.95)
   }

   const war={
     get ready(){return F.ready},get lost(){return F.lost},
     missile(n,x,z,o_){F.add(n,x,o_.h??.36,z,o_)},lampAt(x,y,z,r,col,a){F.lamp(x,y,z,r,lin(col),a)},
     // Whoever falls is thrown back and burns away to embers.
     fell(q,way=1){
       if(dead.length>=34)return;let n,s,tint;if(q.pal!=null){n=PALS[q.pal%4];s=.27}else if(q.big){n=q.shield?'shielder':'brute';s=q.shield?.52:.56}else if(q.gold){n='thief';s=.46}else if(q.bomb)return;else if(q.shield){n='shielder';s=.38}else if(q.run){n='wolf';s=.46}else [n,s,,tint]=WHO[o.foes[q.k%5]]||WHO['g-foe0'];
       const v=q.big?.5:1;dead.push({n,s,tint:q.slow>m.t?[.45,.80,1,.62]:tint,x:q.x,y:q.pal!=null?0:.05,z:q.z,vx:(Math.random()-.5)*1.6*v,vy:(1.5+Math.random()*1.5)*v,vz:way*(1.4+Math.random()*1.6)*v,r:0,vr:way*(3+Math.random()*4)*v,side:0,vs:(Math.random()-.5)*5*v,t:0,life:q.big?.95:.62,yaw:q.pal!=null?Math.PI:0})
     },
     tick(dt){t+=dt;for(const q of dead){q.t+=dt;q.vy-=9*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<0){q.y=0;q.vy*=-.3;q.vx*=.6;q.vz*=.6;q.vr*=.4}q.r+=q.vr*dt;q.side+=q.vs*dt}dead=dead.filter(q=>q.t<q.life)},
     draw(c,w,h,S){
       L=S.L;if((light.war||0)!==kept){kept=light.war;F=field(light);laid=false}if(!F?.ready)return false;if(!laid)lay();
       const T=c.getTransform(),dpr=S.dpr,cam={x:(T.a*w/2+T.e)/dpr,y:(T.d*L.hy+T.f)/dpr,R:L.R*T.a/dpr,deep:DEEP,up:(L.cy-L.hy)/L.R,w,h};F.begin(cam);light.at(c);light.soft=.42;
       const top=light.words(c);
       // the dark gate far off, awake
       const g=at(0,13.6),gu=g.u,evil=['#ff4a2a','#a04cff','#ff3a5a','#7a5cff','#ff5a1a'][P.land];light.put(K.GLOW,g.x,g.y-gu*1.1,gu*1.5,gu*1.5,0,0,evil,.34);light.put(K.VORTEX,g.x,g.y-gu*1.2,gu*1.1,gu*1.35,Math.PI,0,evil,.34,3);F.lamp(0,1.1,12.6,4.5,lin(evil),3.4);
       if(Math.random()<.6)air.emit({kind:K.SMOKE,x:g.x+(Math.random()-.5)*gu*2.4,y:g.y,vx:(Math.random()-.5)*gu*.3,vy:gu*.12,life:2.4,s0:gu*.2,s1:gu*.7,color:A.night?'#2a1a3a':'#5a3a48',a:.34,rot:Math.random()*6});
       // braziers down both sides
       for(let i=0;i<6;i++)for(const e of[-1,1]){const p=at(e*1.17,i*2.4),z=p.u*.15;if(p.x<-z*2||p.x>w+z*2)continue;light.put(K.FLAME,p.x,p.y-p.u*1.05-z*.95,z*.78,z*1.45,0,.8,'#ff7a22',.95,i*1.7+e);light.lamp(p.x,p.y-p.u*1.0,p.u*.6,'#ff9a3a',A.night?.8:.4);if(i<3)F.lamp(e*1.05,1.1,i*2.4,1.9,[1,.42,.10],(A.night?1.7:.9)*(1+.14*Math.sin(t*13+i*3+e)))}
       for(const q of m.zones)zone(q);
       for(const q of m.items)if(q.z>-1.2)THING[q.t]?.(q,q.z);for(const q of S.ghosts)THING.gate(q.q,0,Math.min(1,(S.t-q.t0)/.3));
       for(const q of m.foes)q.king?lord(q,q.z,0):foe(q,q.z);if(S.joy&&S.king)lord(S.king,S.king.z,S.joy);
       for(const q of dead)F.add(q.n,q.x,q.y+.02,q.z,{s:q.s,tint:q.tint,ahead:q.r,side:q.side,yaw:q.yaw,burn:Math.max(.001,(q.t/q.life)**1.3),hot:.14*(1-q.t/q.life)});
       S.pals.forEach((q,i)=>{const k=q.s<.02?0:q.s*(1+.35*Math.sin(Math.min(1,q.s)*Math.PI));if(k)F.add(PALS[q.k%4],q.x,S.joy?Math.abs(Math.sin(t*8+q.a))*.16:0,q.z,{s:(.31-.03*Math.min(1,S.pals.length/22))*k,yaw:Math.PI+(S.joy>.5?Math.PI:0),step:t*10+q.a,walk:.8,blow:S.joy>.5?1.6:0,ahead:.05})});
       hero(S);S.shots();S.ray();S.sky();
       // the strength of the wall, set into it
       const y=at(0,BACK).y,k=m.gate/m.full,low=k<.35,bw=Math.min(w*.62,320),bh=Math.min(22,(h-y)*.26),by=Math.min(h-bh-14,y+(h-y)*.60),hit=S.breach>0?Math.sin(t*70)*S.breach*7:0;
       air.draw(c);fx.draw(top);
       for(const b of bars)strip(top,...b);bars.length=0;letters(top);
       strip(top,w/2+hit,by,bw,bh,k,low?'#ff9a6a':'#7fe08a',low?'#c0201c':'#1f8a4a');top.strokeStyle='#d9a441';top.lineWidth=1.5;top.beginPath();top.roundRect(w/2+hit-bw/2-3,by-3,bw+6,bh+6,(bh+6)/2);top.stroke();put(String(m.gate),w/2+hit,by+bh*.54,bh*.92);
       // how many we are
       const wd=m.wide(),f=at(m.x,-.14-wd*.5-(S.pals.length?(wd+.02)*.62:.05)),s=count(Math.round(S.shown)),z=L.R*(.20+.05*Math.min(1.4,S.big))*S.beat;top.font='700 '+z+'px '+FONT;const tw=top.measureText(s).width+z*1.0,tx=Math.max(tw/2+6,Math.min(w-tw/2-6,f.x)),ty=Math.min(y-z*.30,f.y+z*.62);
       top.fillStyle='#08112cd8';top.beginPath();top.roundRect(tx-tw/2,ty-z*.62,tw,z*1.24,z*.62);top.fill();top.strokeStyle='#6fb8ff';top.lineWidth=2;top.stroke();put(s,tx,ty+1,z,'#9fd4ff','#04102a');letters(top);
       light.show(F.draw(...light.wide,t,{...A,sky:[...A.fog.map(v=>Math.min(1,v**(1/2.2)))],hi:lin(A.hi).map(v=>v**(1/2.2)),lo:lin(A.lo).map(v=>v**(1/2.2)),box:{mid:5,wide:flat()?7:4.6,long:8.5}},!S.poor));return true
     },
     mood:f=>({amb:[1+f*.5,1+f*.42,1+f*.3],...A.grade,curve:.20,edge:.62,glow:.85}),
     get load(){return F.load3}
   };
   function hero(S){
     const p=at(m.x,.34),u=p.u,lv=m.lv,arm=m.arm,c={snow:'#4ab4ff',wind:'#2fd8a4',beam:'#c46aff',love:'#ff5a9a',bolt:'#ffc42a'}[arm]||'#ff7a22',s=.47*(1+S.flare*.12),beat=S.kick>.1?S.kick:0;
     F.add('dream',m.x,S.joy?Math.abs(Math.sin(t*8))*.22:0,.34,{s,yaw:Math.PI+(S.joy>.5?Math.PI+Math.sin(t*3)*.4:S.lean*.7),step:t*(Math.abs(S.lean)>.05?15:11),walk:S.sad?.1:.75,blow:beat?-(.5+beat*1.4):S.joy>.5?-1.8:0,side:S.lean*-.35,ahead:S.sad?.5:.06,hot:S.sore>0?.22:S.flare*.10});
     if(S.sad)return;const z=u*(.27+lv*.05)*(1+S.flare*.5+S.kick*.14),y=p.y-u*(.90*s/.47)-(S.joy?Math.abs(Math.sin(t*8))*u*.22:0),x=p.x+S.lean*u*.12;
     for(const [dx,k,q] of lv>1?[[-.24,.70,-.36],[.24,.70,.36],[0,1,0]]:[[0,1,0]])light.put(K.FLAME,x+dx*z+Math.sin(q-S.lean*.5)*z*.62*k,y-Math.cos(q)*z*.62*k,z*.50*k,z*.80*k,q-S.lean*.7,.8,c,1,dx*3+2);
     F.lamp(m.x,1.15,.30,2.3+lv*.25,lin(c),2.6+lv*.5+S.kick*2);light.lamp(x,y,u*.9,c,.5);light.put(K.SIGIL,p.x,p.y,u*(.42+.05*lv),u*(.18+.02*lv),0,.3,c,.35+.1*lv,1);
     if(Math.random()<.5)air.emit({kind:K.MOTE,x:x+(Math.random()-.5)*z*.5,y:y-z*.6,vx:(Math.random()-.5)*u*.4,vy:-u*(.5+Math.random()*.6),g:-u*.3,life:.5+Math.random()*.4,s0:u*.028,s1:u*.008,color:c,fade:2})
   }
   return war
 }
 return Object.freeze({create,BIN})
})();
