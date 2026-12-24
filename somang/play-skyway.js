// How 하늘을 나는 드림이 looks on a graphics card: far above drifting land and
// clouds, everyone shaped in three dimensions (play-field.js), fire and light
// from play-light.js. The rules and the plain picture are in play-sky.js.
globalThis.PlaySkyway=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/quest3d.bin?v=fluff1','art/snow3d.bin?v=fluff1'],TAU=Math.PI*2,hyp=Math.hypot;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // morning over meadows, noon over the sea, evening canyon, night above the clouds, the dragons' fire
 const AIR=[
  {kind:6,low:-9,hi:'#ffffff',lo:'#58a8ee',sun:dir(-.45,.72,-.40),sunCol:mul(lin('#ffecc4'),2.0),skyCol:mul(lin('#9fd0f4'),.85),lowCol:mul(lin('#8fc4a0'),.55),fog:mul(lin('#bfe2f6'),.95),step:0,props:[['tree',1],['pine',.9],['bloom',.9],['birch',.7]],grade:{sat:1.14,shade:[0,.008,.02],sun:[.02,.014,0]}},
  {kind:7,low:-7,hi:'#46cfd0',lo:'#0c5f9a',sun:dir(-.40,.78,-.38),sunCol:mul(lin('#fff0c4'),1.8),skyCol:mul(lin('#8fd0f4'),.8),lowCol:mul(lin('#6fc0c8'),.55),fog:mul(lin('#a0dcec'),.9),step:1,props:[['palm',1],['ship',.8],['palm',.8],['column',.8]],grade:{sat:1.14,shade:[0,.012,.02],sun:[.02,.012,0]}},
  {kind:6,low:-9,hi:'#f6b48e',lo:'#c47a9a',sun:dir(-.62,.52,-.36),sunCol:mul(lin('#ffbe7a'),2.3),skyCol:mul(lin('#c0a8dc'),.66),lowCol:mul(lin('#d08a5a'),.55),fog:mul(lin('#f0a884'),.8),step:2,props:[['obelisk',.9],['cactus',.9],['column',.8],['obelisk',.7]],grade:{sat:1.12,shade:[.02,0,.03],sun:[.03,.010,-.01]}},
  {kind:6,low:-9,hi:'#8f94d8',lo:'#3a3f86',sun:dir(-.40,.74,-.44),sunCol:mul(lin('#cfd8ff'),1.55),skyCol:mul(lin('#8a96ff'),.78),lowCol:mul(lin('#7a6ae0'),.6),fog:mul(lin('#5a62c0'),.7),step:3,night:1,props:[['column',1],['crystal',.9],['starfir',.8],['column',.8]],grade:{sat:1.16,shade:[.004,0,.035],sun:[.014,.010,.02]}},
  {kind:8,low:-8,hi:'#ff6a1a',lo:'#200808',sun:dir(-.44,.74,-.40),sunCol:mul(lin('#ffc8a0'),1.35),skyCol:mul(lin('#8a70c8'),.6),lowCol:mul(lin('#ff5a1a'),.65),fog:mul(lin('#7a2a24'),.85),step:4,night:1,props:[['spire',.9],['deadtree',.9],['spire',.7],['ember',.9]],grade:{sat:1.16,shade:[.006,0,.03],sun:[.03,.004,0]}}
 ];
 // model, size, how it moves its limbs, how it hangs in the air
 const FOE={drake:['drake',.90,.9],bat:['bat',.86,-1],cloudy:['cloudy',.92,.2],jelly:['jelly',.92,.3],ghosty:['ghosty',.92,.2],beetle:['beetle',.88,.9],bomber:['bomber',.66,.3],thief:['thief',.70,.8],fishy:['fishy',.95,1.2],ice:['icewall',1.05,0]};
 const LORD={owl:['owl',1.55,-1],jelly:['jelly',2.4,.4],golem:['golem',1.05,.3],thunder:['thunder',1.75,.3],dragon:['dragon',1.30,-1]};
 // weak to strong: white, honey, leaf, sky, fire
 const TIER=[[1,.42,.70,.46],[1,.74,.16,.46],[.32,.86,.34,.44],[.26,.52,1,.50],[1,.20,.22,.52]],HOT=['#ffb03a','#ffd23a','#ff8a2a','#ff5a2a','#ff4a6a','#c05aff','#5a9aff','#5affea'];
 function create(o){
   const {m,P,light,fx,pt,ONE,SP}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const A=AIR[P.land],K=light.KIND,air=light.air(520),FAR=A.fog.map(v=>Math.min(1,v**(1/2.2))),dead=[];let t=0,Z=0,tail=0;
   const chance=(i,k)=>{const v=Math.sin(i*127.1+k*74.7+P.level)*43758.5453;return v-Math.floor(v)};
   const add=(n,x,h,y,q)=>F.add(n,x,h,y+Z,q),lamp=(x,h,y,r,c,a)=>F.lamp(x,h,y+Z,r,c,a);
   // Islands far below pass by more slowly than the wind up here.
   function land(){
     const gap=2.7,slow=m.scroll*.62,first=Math.floor((slow-3)/gap);
     for(let j=first;j<first+(m.D+9)/gap;j++){
       const y=j*gap-slow,side=j%2?1:-1,off=chance(j,1),x=side*(m.W*.5+.2+off*(o.wide?4:1.9)),h=A.kind===7?-3.2:-3.4-chance(j,2)*1.6,Y=y+3.2,s=1.1+chance(j,3)*.6,a=chance(j,4)*TAU,haze=[...FAR,A.night?.30:.24];
       if(chance(j,5)<.16)continue;const p=A.props[Math.floor(chance(j,6)*A.props.length)];
       if(p[0]==='ship'){add('ship',x,h-.4+Math.sin(t+j)*.05,Y,{s:.95,yaw:a,tint:haze});continue}
       add('step'+A.step+(j&1),x,h,Y,{s:s*1.15,yaw:a,tint:haze});add('step'+A.step+0,x+side*s*.8,h-.4,Y+.7,{s:s*.8,yaw:a*2,tint:haze});add(p[0],x,h,Y,{s:p[1]*(1+s*.25),yaw:a,tint:haze,side:Math.sin(t+j)*.02});
       if(chance(j,7)>.5)add(A.props[(j+1)&3][0]==='ship'?'palm':A.props[(j+1)&3][0],x+side*s*.8,h-.4,Y+.7,{s:.8,yaw:a*3,tint:haze})}
     // wisps of cloud between the land and the fight
     for(let j=0;j<4;j++){const L=m.D+8,y=L-((m.scroll*.95+j*L/4)%L)-3,[px,py]=pt((chance(j,8)-.5)*m.W*1.2,-1.5,y);light.put(K.SMOKE,px,py,95,52,j,.35,A.night?'#6a70c8':'#ffffff',.13,j)}
   }
   const spark=(x,y,n,c,v=170,q={})=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,s=v*(.3+Math.random());air.emit({kind:K.STREAK,x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,drag:3,life:.25+Math.random()*.3,s0:2.6,s1:.5,long:7,way:true,color:Array.isArray(c)?c[i%c.length]:c,fade:2,...q})}};
   function blast(x,y,r,c='#ff8a2a',h=0){const [px,py]=pt(x,h,y);air.emit({kind:K.BLAST,x:px,y:py,s0:r*.8,s1:r,life:.42,rot:Math.random()*6,color:c,fade:0,lamp:r*2.4});spark(px,py,Math.round(5+r*.10),[c,'#ffe9b0'],r*4.2);for(let i=0;i<2;i++)air.emit({kind:K.SMOKE,x:px+(Math.random()-.5)*r*.5,y:py,vy:14,life:.7,age:-.08,s0:r*.4,s1:r*.9,rot:Math.random()*6,color:A.night?'#4a4270':'#8a86a0',a:.30})}
   function shots(){
     for(const s of m.shots){
       const [x,y]=pt(s.x,.15,s.y),way=Math.atan2(s.vx,s.vy),c=s.bird?'#ff5aa0':HOT[Math.min(7,(s.p||1)-1)],z=ONE*s.r*(s.bird?.9:1.18);
       light.put(K.FIREBALL,x-Math.sin(way)*z*1.3,y+Math.cos(way)*z*1.3,z*.95,z*2.5,way,0,c,1,s.x*7);light.put(K.GLOW,x,y,z*1.6,z*1.6,0,0,c,.34)}
     const q=m.shots[0];if(q)lamp(q.x,.4,q.y,2.0,[1,.6,.25],1.2)
   }
   function bolts(){
     // What hurts is never in doubt: a white heart in a hard red rim.
     for(const b of m.bolts){const [x,y]=pt(b.x,.15,b.y),z=ONE*b.r*(1.75+.12*Math.sin(t*16+b.x*5));light.put(K.GLOW,x,y,z*1.9,z*1.9,0,0,'#ff1a5a',.8);light.put(K.RING,x,y,z*1.05,z*1.05,0,.1,'#ff2a6a',1,1);light.put(K.GLOW,x,y,z*.72,z*.72,0,0,'#ffffff',1)}
     for(const s of m.stones){if(s.t<0)continue;const k=Math.min(1,s.t/s.warn);
       if(!s.fly){const [x,y0]=pt(s.x,0,m.D+.4),[,y1]=pt(s.x,0,-.5),b=.5+.5*Math.sin(t*(12+k*24));light.put(K.BEAM,x,(y0+y1)/2,ONE*.62,(y1-y0)/2,0,0,'#ff3a1a',.22+.26*k*b);light.put(K.STREAK,x-ONE*.46,(y0+y1)/2,1.6,(y1-y0)/2,0,0,'#ff6a3a',.6);light.put(K.STREAK,x+ONE*.46,(y0+y1)/2,1.6,(y1-y0)/2,0,0,'#ff6a3a',.6)}
       else{add('boulder',s.x,-.3,s.y,{s:.62,ahead:t*9,yaw:s.x,hot:.25,tint:[1,.42,.14,.5]});const [x,y]=pt(s.x,.1,s.y);light.put(K.FIREBALL,x,y-ONE*.85,ONE*.62,ONE*1.35,Math.PI,0,'#ff6a1a',1,s.x);light.put(K.GLOW,x,y,ONE*1.2,ONE*1.2,0,0,'#ff7a2a',.5);lamp(s.x,.6,s.y,3,[1,.42,.12],3);if(Math.random()<.7)air.emit({kind:K.SMOKE,x,y:y-ONE*.8,vy:-20,life:.6,s0:14,s1:30,color:'#5a4a5a',a:.35,rot:Math.random()*6})}}
     for(const s of m.beams){if(s.t<0)continue;const [x,y0]=pt(s.x,0,m.D+.4),[,y1]=pt(s.x,0,-.5),mid=(y0+y1)/2,h=(y1-y0)/2,k=s.t/s.warn,w=s.w*ONE;
       if(k<1){const b=.5+.5*Math.sin(t*(12+k*30));light.put(K.BEAM,x,mid,w*(.25+.75*k),h,0,0,'#ff2a6a',.20+.22*b);for(const e of[-1,1])light.put(K.STREAK,x+e*w,mid,1.8,h,0,0,'#ff5a9a',.75)}
       else{const f=(s.t-s.warn)/s.on,z=w*(1.5-.8*f);light.put(K.BEAM,x,mid,z*1.7,h,0,0,'#8a3aff',.8*(1-f*f));light.put(K.BEAM,x,mid,z,h,0,0,'#ffd8ff',1-f*f);for(let i=0;i<2;i++)light.put(K.BOLT,x+Math.sin(t*20+i*3)*w*.4,mid+Math.sin(t*9+i)*h*.3,w*1.1,h*.6,0,0,'#d8a0ff',.9,Math.floor(t*22)+i);lamp(s.x,.5,m.y+2,5,[.7,.4,1],4*(1-f))}}
   }
   function foes(){
     for(const g of m.foes){if(g.how==='curve'&&g.wait>0)continue;const [n,s0,w]=FOE[g.kind],s=s0*(g.big||1),h=(g.how==='fall'&&g.row?0:Math.sin(t*3+g.id)*.07),mad=g.how==='dive'&&g.state===1,lean=mad?-.35:g.kind==='ice'?0:.12;
       const vx=g.how==='snake'?Math.cos(g.y0*.55+g.t*1.5):g.how==='run'?Math.cos(g.t*1.5+g.id*2.2):0;
       add(n,g.x,h-.2,g.y,{s:s*(1+(g.hit>0?.10:0)),yaw:mad?Math.atan2(-g.vx,-g.vy):-vx*.7,step:t*(w<0||g.kind==='drake'?15:4)+g.id,walk:w,ahead:lean,side:vx*.18,hot:g.hit>0?.55:0,tint:g.kind==='drake'?TIER[g.tier]:g.elite?[.8,.2,1,.22]:mad?[1,.2,.15,.35]:undefined});
       const [x,y]=pt(g.x,.3,g.y);
       if(g.gift){add('crate-luck',g.x,h+.95,g.y,{s:.52,yaw:t});light.put(K.RAYS,x,y-ONE*.4,ONE*.85,ONE*.85,t*.4,0,'#ffd23a',.55,1)}
       if(g.star||g.orb){light.put(K.GLOW,x,y,ONE*.75,ONE*.75,0,0,g.star?'#ffe03a':'#ff5a1a',.42+.14*Math.sin(t*6));light.put(K.GLINT,x+ONE*.28,y-ONE*.34,ONE*.26,ONE*.26,t*2,0,g.star?'#fff0a0':'#ffb06a',1)}
       if(g.boom){light.put(K.GLINT,x,y-ONE*.42,ONE*.2,ONE*.2,t*8,0,'#ffc84a',1);light.put(K.GLOW,x,y,ONE*.7,ONE*.7,0,0,'#ff4a1a',.3+.25*Math.sin(t*9))}
       if(mad&&g.lock>0){const a=Math.atan2(m.x-g.x,m.y-g.y),[bx,by]=pt(m.x,.1,m.y);light.put(K.STREAK,(x+bx)/2,(y+by)/2,3,hyp(bx-x,by-y)/2,Math.atan2(by-y,bx-x)+Math.PI/2,0,'#ff3a4a',.75)}
       if(mad&&g.lock<=0)light.put(K.FIREBALL,x,y-ONE*.4,ONE*.4,ONE*1.0,Math.atan2(g.vx,g.vy),0,'#b04aff',.7,g.id)
     }
     for(let i=dead.length-1;i>=0;i--){const q=dead[i];if(q.t>q.life){dead.splice(i,1);continue}const k=q.t/q.life;add(q.n,q.x+q.vx*q.t,.2+q.t*1.6-q.t*q.t*5,q.y+q.vy*q.t,{s:q.s*(1-k*.3),yaw:q.t*9,ahead:q.t*7,burn:Math.max(.01,k),hot:.6*(1-k),tint:q.tint})}
   }
   function lord(){
     const L=m.lord;if(!L)return;const [n,s,w]=LORD[L.kind],wind=L.act&&L.at<.55?L.at/.55:0,dive=L.act==='dive'&&L.at>1.3,c=['#ffc04a','#4ad8ff','#ff8a3a','#b06aff','#ff4a2a'][P.land];
     add(n,L.x+(L.warn?Math.sin(t*60)*.06:0),-.4+Math.sin(t*2)*.1,L.y,{s:s*(1+wind*.08+(L.hit>0?.02:0)),yaw:Math.max(-.7,Math.min(.7,(L.x-m.x)*.18)),step:t*(w<0?(dive?22:9):3),walk:w,blow:wind?-1.7*wind:0,ahead:dive?-.4:.16,hot:L.hit>0?.30:L.warn?.2+.2*Math.sin(t*30):0,tint:L.phase>1?[1,.2,.2,.16+.08*Math.sin(t*6)]:undefined});
     lamp(L.x,1.6,L.y-1.4,4.5,[1,.8,.7],2.4);const [x,y]=pt(L.x,.3,L.y);light.put(K.SIGIL,x,y,ONE*2.0,ONE*2.0*SP,t*.2,.3,c,.45+.4*wind,2);
     if(wind){light.put(K.VORTEX,x,y,ONE*1.3*wind,ONE*1.3*wind,-t*4,0,c,.8*wind,3);light.put(K.GLOW,x,y+ONE*.4,ONE*1.4*wind,ONE*1.4*wind,0,0,c,.8*wind)}
     if(L.warn){const [x0,y0]=pt(L.aim,0,L.y),[,y1]=pt(L.aim,0,-.5);light.put(K.BEAM,x0,(y0+y1)/2,ONE*1.15,(y1-y0)/2,0,0,'#ff2a1a',.30+.25*L.warn*Math.abs(Math.sin(t*20)))}
     if(L.phase&&Math.random()<.35)air.emit({kind:K.SMOKE,x:x+(Math.random()-.5)*ONE*1.6,y,vy:-40,life:.9,s0:8,s1:26,color:'#6a5a70',a:.35,rot:Math.random()*6})
   }
   function gifts(){
     for(const q of m.drops){const [x,y]=pt(q.x,.2,q.y),b=Math.sin(t*5+q.x*3)*.05;
       if(q.kind==='coin')add('coin',q.x,b,q.y,{s:.86,yaw:t*6+q.x*4,hot:.1});
       else{const c={star:'#ffe03a',heart:'#ff5a8a',orb:'#ff6a1a',shield:'#5ac8ff',magnet:'#ff4a6a',dash:'#7affea'}[q.kind];light.put(K.RAYS,x,y,ONE*.8,ONE*.8,t*.6,0,c,.6,1);light.put(K.GLOW,x,y,ONE*.62,ONE*.62,0,0,c,.55);
         if(q.kind==='star')add('star',q.x,b-.1,q.y,{s:.55,yaw:t*2.4,hot:.12});else if(q.kind==='heart')add('heart',q.x,b-.1,q.y,{s:.52,yaw:Math.sin(t*3)*.6});else if(q.kind==='shield')add('shieldq',q.x,b-.1,q.y,{s:.8,yaw:Math.sin(t*2)*.5});
         else if(q.kind==='orb'){light.put(K.FLAME,x,y-ONE*.1,ONE*.34,ONE*.52,0,.9,'#ff7a1a',1,q.x);light.put(K.RING,x,y,ONE*.48,ONE*.48,0,.15,'#ffd08a',.9,1)}
         else if(q.kind==='dash'){light.put(K.VORTEX,x,y,ONE*.42,ONE*.42,t*6,0,'#5affea',1,2);light.put(K.RING,x,y,ONE*.48,ONE*.48,0,.15,'#c8fff4',.9,1)}
         else{light.put(K.RING,x,y,ONE*.42,ONE*.42,0,.2,'#ff5a7a',1,1);light.put(K.BOLT,x,y,ONE*.3,ONE*.4,t*3,0,'#ffd0e0',1,Math.floor(t*12))}}}
   }
   function hero(){
     const x=m.x,y=m.y,[px,py]=pt(x,.2,y),dash=m.dash>0,blink=m.inv>0&&!dash&&Math.sin(t*34)>.25,tilt=Math.max(-.5,Math.min(.5,m.vx*.045)),p=Math.min(8,m.power),c=HOT[p-1];
     add('dream',x,-.25+Math.sin(t*4)*.04,y,{s:.74,yaw:Math.PI-tilt*.8,step:t*(dash?26:15),walk:-1,side:tilt,ahead:o.glad?0:-.42,hot:blink?.7:o.gun>0?.10:0});
     const [fx_,fy]=pt(x,1.05,y+.32);light.put(K.FLAME,fx_-tilt*8,fy-ONE*.14,ONE*.20,ONE*.36,tilt*.6,.9,'#ff7a22',1,3);light.put(K.GLOW,fx_,fy,ONE*.5,ONE*.5,0,0,c,.45);lamp(x,1.2,y+.5,2.6,[1,.55,.2],2.2);
     // the breath at the beak
     const [gx,gy]=pt(x,.3,y+.62);if(o.gun>0){light.put(K.GLINT,gx,gy,ONE*(.24+p*.03),ONE*(.24+p*.03),t*9,0,'#fff0c0',o.gun);light.put(K.GLOW,gx,gy,ONE*.42,ONE*.42,0,0,c,.7*o.gun)}
     if((tail-=o.dt)<=0){tail=.03;air.emit({kind:K.MOTE,x:px+(Math.random()-.5)*ONE*.5,y:py+ONE*.35,vy:130,life:.5,s0:3.4,s1:.6,color:c,fade:2})}
     for(let i=0;i<m.boons.pal;i++){const s=i%2?-1:1,q=x+s*(.95+Math.floor(i/2)*.55),r=y-.12-Math.floor(i/2)*.3+Math.sin(t*3+i)*.06;add('phoenix',q,-.1,r,{s:.34,yaw:Math.PI,step:t*17+i,walk:-1,ahead:-.35,side:tilt});const [a,b]=pt(q,.1,r);light.put(K.GLOW,a,b,ONE*.42,ONE*.42,0,0,'#ff6a3a',.45)}
     if(m.shield>0){light.put(K.FIELD,px,py-ONE*.2,ONE*.72,ONE*.80,0,0,'#4ab8ff',.55,1);light.put(K.RING,px,py-ONE*.2,ONE*.76,ONE*.84,0,.2,'#a8e4ff',.8,1)}
     if(m.magnet>0){for(let i=0;i<3;i++){const k=(t*1.3+i/3)%1;light.put(K.RING,px,py,ONE*2.2*(1-k),ONE*2.2*(1-k)*SP,0,.4,'#ff6a8a',.45*k)}}
     if(dash){light.put(K.FIREBALL,px,py+ONE*1.5,ONE*.95,ONE*2.9,0,0,'#3affe0',.95,2);light.put(K.FIREBALL,px,py+ONE*.9,ONE*.55,ONE*1.9,0,0,'#ffffff',.9,5);light.put(K.FIELD,px,py-ONE*.3,ONE*.9,ONE*1.0,0,0,'#5affea',.7,2);lamp(x,.8,y,4,[.3,1,.9],4);for(let i=0;i<3;i++)air.emit({kind:K.STREAK,x:(Math.random()-.5)*ONE*m.W+pt(0,0,0)[0],y:pt(0,0,m.D)[1],vy:1500+Math.random()*700,life:.55,s0:1.6,s1:1.6,long:34,way:true,color:'#d8fff8',a:.5,fade:1})}
     if(m.storm>0){const q=Math.min(1,m.storm*2);for(let i=0;i<5;i++){const a=t*3+i/5*TAU,R=1.4+Math.sin(t*5+i)*.4;const [a1,b1]=pt(x+Math.cos(a)*R,.3,y+1+Math.sin(a)*R);light.put(K.FIREBALL,a1,b1,ONE*.34,ONE*.9,a+Math.PI/2,0,i%2?'#ff5a1a':'#ffc03a',q,i)}
       light.put(K.VORTEX,...pt(0,.3,m.D*.55),ONE*m.W*.5,ONE*m.D*.42,t*3,0,'#ff6a1a',.65*q,1);light.put(K.RAYS,px,py,ONE*4,ONE*4,t,0,'#ffb03a',.6*q,2);if(Math.random()<.5){const [a,b]=pt((Math.random()-.5)*m.W,.2,Math.random()*m.D);air.emit({kind:K.BLAST,x:a,y:b,s0:ONE*.5,s1:ONE*.8,life:.35,rot:Math.random()*6,color:'#ff7a1a',fade:0,lamp:ONE*2})}}
   }
   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,spark,blast,HOT,
     fell(e){const q=e.elite||e.big>2?1.1:.26,f=FOE[e.kind];if(f)dead.push({n:f[0],s:f[1]*e.big,x:e.x,y:e.y,vx:(Math.random()-.5)*5,vy:3+Math.random()*2,t:0,life:q,tint:e.kind==='drake'?TIER[e.tier]:undefined});blast(e.x,e.y,ONE*(e.elite?1.7:e.boom?1.5:.62),e.boom||e.elite?'#ff5a1a':'#ffa03a',.2)},
     bolt(e){const [x,y]=pt(e.x,.3,e.y),[a,b]=pt(e.a,.3,e.b);air.emit({kind:K.BOLT,x:(x+a)/2,y:(y+b)/2,s0:9,s1:7,long:hyp(a-x,b-y)/16,rot:Math.atan2(b-y,a-x)+Math.PI/2,life:.16,color:'#a8c8ff',fade:0,lamp:50})},
     ring(x,y,r,c){const [a,b]=pt(x,.1,y);air.emit({kind:K.RING,x:a,y:b,s0:r*.3,s1:r,long:1,life:.4,color:c,fade:1})},
     tick(dt){t+=dt;air.tick(dt);for(const q of dead)q.t+=dt},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;Z=m.scroll;
       F.clear();F.begin({pitch:o.PITCH,yaw:0,u,at:[0,S.cz+Z],x:ox,y:oy,w,h,range:60});c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       land();foes();lord();gifts();hero();shots();bolts();air.draw(top);fx.draw(top);
       const rad=hyp(w,h)/u*.5;light.show(F.draw(...light.wide,t,{...A,fogs:[36,.014,-3.2,A.kind===7?.30:A.kind===8?.62:.34],sky:FAR,hi:rgb(A.hi),lo:rgb(A.lo),area:[0,S.cz+Z+6,60,60],box:{x:0,mid:S.cz+Z+1,wide:Math.min(16,rad+2),long:Math.min(18,rad+4)}},!S.poor));return true
     },
     mood:f=>({amb:[1+f*.35,1+f*.30,1+f*.2],...A.grade,curve:.18,edge:A.night?.26:.10,glow:.85})
   }
 }
 return Object.freeze({create,FILES})
})();
