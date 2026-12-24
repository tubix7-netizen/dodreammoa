// How 노아의 동물 기차 looks on a graphics card: a toy train that lays its own
// rails over a meadow, twelve kinds of animals, the ark at the shore and the sea
// coming in from all sides (play-field.js, ground 9). The rules are in
// play-train.js; without the graphics card that file draws its flat picture.
globalThis.PlayRails=(()=>{
 'use strict';
 const FILES=['art/train3d.bin?v=tr1'],TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 const PITCH=.86,SP=Math.sin(PITCH),CP=Math.cos(PITCH),blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 const COL=['#fff2ec','#ffd93a','#ff9ac0','#7ae05a','#ff8a3a','#7ab4ff','#ffc83a','#5a80f0','#ffd860','#c8c4e0','#c07a4a','#b08af8'];
 // Five meadows: spring turf, a white beach, red dunes, clouds under stars, a stormy heath.
 const LAND=[
   {hi:'#a4e25c',lo:'#5fb83e',rim:'#ffe2a0',sea1:'#5ce0ee',sea2:'#1c86d0',sun:dir(-.45,.82,-.36),sunCol:mul(lin('#fff2cc'),1.55),skyCol:mul(lin('#a8d2f8'),.62),lowCol:mul(lin('#c8d890'),.34),tree:[['tree',.66],['bloom',.62],['pine',.70]],rock:['stones',1.0],deco:['flora','florb','florc','tuft','tuft','puffq'],ring:'#ff7a5a',leaf:['#ffc0d8','#ffffff','#ffe08a']},
   {hi:'#fff0c4',lo:'#f2c987',rim:'#fffaea',sea1:'#5cecdc',sea2:'#1a94cc',sun:dir(-.40,.86,-.30),sunCol:mul(lin('#fff6dc'),1.50),skyCol:mul(lin('#a0dcf8'),.62),lowCol:mul(lin('#f0dcb0'),.36),tree:[['palm',.66],['palm',.58],['palm',.70]],rock:['rockq',.90],deco:['tuft','puffq','stones','florb','tuft','puffq'],ring:'#ff6a7a',leaf:['#ffffff','#c8f8ff','#ffe8b0']},
   {hi:'#ffd48c',lo:'#e89a52',rim:'#ffeabc',sea1:'#7ad8dc',sea2:'#3a72bc',sun:dir(-.62,.66,-.34),sunCol:mul(lin('#ffdca0'),1.62),skyCol:mul(lin('#c0b4f0'),.60),lowCol:mul(lin('#f0b080'),.36),tree:[['cactus',.80],['cactus',.66],['palm',.60]],rock:['stones',1.05],deco:['tuft','stones','tuft','florc','puffq','tuft'],ring:'#e8503a',leaf:['#ffe8b0','#ffd080','#ffffff']},
   {hi:'#d8ccff',lo:'#a08ef0',rim:'#ffffff',sea1:'#a0a8ff',sea2:'#3c3aa8',sun:dir(-.42,.84,-.30),sunCol:mul(lin('#e4d8ff'),1.22),skyCol:mul(lin('#9a9cff'),.66),lowCol:mul(lin('#b098f0'),.40),tree:[['starfir',.56],['crystal',.80],['starfir',.50]],rock:['crystal',.82],deco:['florc','flora','tuft','florc','flora','tuft'],ring:'#ffb02a',leaf:['#ffffff','#ffe8a0','#d8d0ff'],night:.5},
   {hi:'#b8b0e2',lo:'#867ebe',rim:'#ddd2ee',sea1:'#6a84d8',sea2:'#1e2260',sun:dir(-.56,.72,-.30),sunCol:mul(lin('#ffdccc'),1.38),skyCol:mul(lin('#8088d8'),.66),lowCol:mul(lin('#6a5ab0'),.44),tree:[['birch',.62],['pine',.66],['birch',.56]],rock:['rockq',.95],deco:['tuft','stones','florc','tuft','stones','puffq'],ring:'#ff6a3a',leaf:['#ffb070','#d0c0ff','#ff8a6a'],night:.8}];
 const FOE={slime:['slime',.74],crab:['crab',.80],cactling:['cactling',.72],ghosty:['ghosty',.74],drake:['drake',.86]},LORD={wolf:['wolf',.92],queen:['queen',.80],sheriff:['sheriff',.80],thunder:['thunder',.84],dragon:['dragon',.60]};
 const ITEM={coal:['coalq',1.05,'#ffa03a'],clock:['clockq2',.92,'#8ad0ff'],sort:['sortq',.95,'#c89aff'],star:['star',.90,'#ffe27a'],heart:['heart',.90,'#ff8ab0'],gift:['crate-luck',.72,'#d09aff']};
 function create(o){
   const {m,P,light,fx}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const K=light.KIND,air=light.air(420),R=(n=1)=>(Math.random()-.5)*n,E=q=>air.emit(q),turns=new Map(),warnA=new Float32Array(32),warnB=new Float32Array(32),pond=new Float32Array(24),spot=[0,0,0];
   let t=0,U=50,V={},rainT=0,leaf=0,A=LAND[P.land],flash=0,climb=[],dead=[],smoke=0,party=0;
   const chance=(i,k)=>{const v=Math.sin(i*127.1+k*74.7+P.level)*43758.5453;return v-Math.floor(v)},wrap=a=>a-TAU*Math.round(a/TAU);
   // from the meadow to the picture; heading a (0 east, a quarter turn north) to a turn of a model
   const pt=(x,h,z)=>[x*U,-z*U*SP-h*U*CP],yaw=a=>Math.atan2(-Math.cos(a),-Math.sin(a)),seen=(x,z,p=1.2)=>{const a=x*U+V.X,b=V.Y-z*U*SP;return a>-p*U&&a<V.w+p*U&&b>-p*U&&b<V.h+p*U*2};
   const face=(q,to,k=.2)=>{let a=turns.get(q);if(a===undefined)a=to;a+=wrap(to-a)*k;turns.set(q,a);return a};
   const add=(n,x,h,z,q)=>F.add(n,x,h,z,q),glow=(x,h,z,r,c,a)=>{const [p,q]=pt(x,h,z);light.put(K.GLOW,p,q,r*U,r*U,0,0,c,a)};
   const form=(what,x,y,z,col,q={})=>E({kind:K.FORM,x,y,s0:z,s1:z*.3,life:.7+Math.random()*.4,rot:R(TAU),spin:R(6),color:col,seed:what+.5,fade:2.5,...q});
   const sparks=(x,y,r,c,n)=>{for(let i=0;i<n;i++){const e=Math.random()*TAU,v=r*(2.6+Math.random()*3.6);E({kind:K.COMET,x:x+Math.cos(e)*r*.6,y:y+Math.sin(e)*r*.6,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.3+Math.random()*.2,s0:Math.min(8,r*.12),s1:2,long:3.2,way:true,color:i%2?c:'#fff4d0',fade:3})}};
   const pop=(x,h,z,r,c,n=6)=>{const [a,b]=pt(x,h,z);r*=U;E({kind:K.POP,x:a,y:b,s0:r,s1:r,life:.32,rot:R(TAU),color:c,seed:2+Math.random()*3,fade:0});sparks(a,b,r,c,n)};
   const dust=(x,z,r,c='#ffffff',n=6)=>{const [a,b]=pt(x,.06,z);r*=U;for(let i=0;i<n;i++){const e=i/n*TAU,k=.5+Math.random()*.7;E({kind:K.PUFF,x:a+Math.cos(e)*r*.4,y:b+Math.sin(e)*r*.3,vx:Math.cos(e)*r*3*k,vy:Math.sin(e)*r*2*k-r*.6,drag:4.5,life:.32+Math.random()*.18,s0:r*.24,s1:r*.32,color:c,a:.95,fade:0})}};
   const ring=(x,z,r,c,h=.05)=>{const [a,b]=pt(x,h,z);E({kind:K.RING,x:a,y:b,s0:r*.3*U,s1:r*U,long:SP,life:.42,color:c,fade:1})};
   const shards=(x,h,z,r,c,n=9)=>{const [a,b]=pt(x,h,z);for(let i=0;i<n;i++){const e=Math.random()*TAU,v=150+Math.random()*240;E({kind:K.SHARD,x:a+R(r),y:b+R(r),vx:Math.cos(e)*v,vy:Math.sin(e)*v-110,g:760,life:.6+Math.random()*.25,s0:r*.26,s1:r*.12,rot:R(TAU),spin:R(12),color:Array.isArray(c)?c[i%c.length]:c,fade:2})}};
   const hearts=(x,h,z,n,c=['#ff6a9a','#ffb0cc','#fff'])=>{const [a,b]=pt(x,h,z);for(let i=0;i<n;i++)form(i%4===3?1:0,a+R(24),b+R(14),7+Math.random()*4,c[i%c.length],{vx:R(120),vy:-70-Math.random()*80,g:90,spin:R(2),rot:R(.6)})};
   // --- what stands about for good
   const deco=[],far=[];for(let i=0;i<(o.poor()?16:30);i++){const x=(chance(i,1)*2-1)*(P.A-.7),z=(chance(i,2)*2-1)*(P.B-.7);if(m.shore(x,z,0)>-1.1||!m.free(x,z,.5))continue;const [dx,dz]=m.dock();if(hyp(x-dx,z-dz)<1.9)continue;deco.push({n:i%6,x,z,s:.55+chance(i,3)*.35,a:chance(i,4)*TAU})}
   for(let i=0;i<12;i++){const a=i/12*TAU+chance(i,5)*.4,r=1.28+chance(i,6)*.55;far.push({x:Math.cos(a)*P.A*r*1.12,z:Math.sin(a)*P.B*r*1.05,n:i%4,a:chance(i,7)*TAU,s:.8+chance(i,8)*.5})}

   const pal=(n,x,h,z,a,s,q={})=>add('an'+n,x,h,z,{s,yaw:a,...q});
   function rails(){
     const end=(m.cars.length?m.cars[m.cars.length-1].d:0)+1.1,each=9,S0=Math.floor(m.S/each)*each;
     for(let s=S0+each;s>m.S-end/.06-each&&s>400;s-=each){const d=(m.S-s)*.06;m.at(Math.max(0,d),spot);let [x,z,a]=spot;if(d<0){x+=Math.cos(m.a)*-d;z+=Math.sin(m.a)*-d;a=m.a}if(!seen(x,z,.6))continue;const k=d<.55?cl((d+.62)/1.1,0,1):cl((end-d)/.6,0,1);if(k<=.02)continue;add('railq',x,.012,z,{s:1.02,yaw:yaw(a),burn:k<1?-(1-k)*.9:0})}
   }
   function train(dt){
     const bob=Math.sin(t*17)*.012,blink=m.inv>0&&m.boost<=0&&Math.floor(t*11)%2,hot=m.boost>0?.18+.08*Math.sin(t*30):0,c=Math.cos(m.a),s=Math.sin(m.a),h=o.leap||0,Y=yaw(m.a);
     {const see=blink&&!m.done?-.5:0;add('locoq',m.x,h+bob,m.z,{burn:see,s:.92,yaw:Y,side:-(m.lean||0)*.16,ahead:m.stun>0?-.14:m.boost>0?-.05:0,hot,tall:1+Math.sin(t*17)*.012});
       const g=o.glad?.9:0;add('dream',m.x-c*.32,h+.17+bob+(g?Math.abs(Math.sin(t*8))*.14:0),m.z-s*.32,{s:.40,yaw:Y-(m.lean||0)*.25,side:-(m.lean||0)*.12,step:t*(g?9:3),walk:.1,burn:see,blow:g?-1.6-.3*Math.sin(t*14):m.boost>0?-1.3:.2,hot:hot*.6})}
     // smoke like cotton wool, a tail of light in a dash
     if((smoke-=dt)<=0&&!m.done){smoke=m.boost>0?.05:.17;const [x,y]=pt(m.x+c*.35,h+1.12,m.z+s*.35);E({kind:K.PUFF,x,y,vx:-c*36+R(14),vy:-46+s*20,drag:1.1,life:.75,s0:6.5,s1:13,color:m.boost>0?['#ffe27a','#ffb0d0','#a8f0ff','#c8ffa0'][Math.floor(Math.random()*4)]:'#ffffff',a:.92,fade:0})}
     {const [x,y]=pt(m.x+c*.72,h+.75,m.z+s*.72);light.put(K.GLOW,x,y,U*.34,U*.34,0,0,'#fff2b0',A.night?.8:.35);F.lamp(m.x+c*1.1,.7,m.z+s*1.1,2.8,[1,.86,.58],A.night?1.1:.35)}
     if(m.boost>0){const [x,y]=pt(m.x,.4,m.z),k=Math.min(1,m.boost*2.4);light.put(K.GLOW,x,y,U*1.15,U*1.0,0,0,'#ffb84a',.42*k);light.put(K.RING,x,y,U*.95,U*.95*SP,0,.14,'#fff0b0',.7*k,1);const q=Math.random()*TAU;E({kind:K.COMET,x:x+Math.cos(q)*U*.5,y:y+Math.sin(q)*U*.35,vx:-c*300,vy:s*230,life:.24,s0:5,s1:2,long:5,way:true,color:['#ffe27a','#ff9ac8','#8af0ff'][Math.floor(Math.random()*3)],fade:1.5})}
     m.cars.forEach((q,i)=>{
       m.at(q.d,spot);const [x,z,a]=spot,Y=yaw(a),j=Math.sin(t*17+i*1.7)*.012,p=q.pop*Math.sin(q.pop*Math.PI)*.35;if(!seen(x,z))return;const hop=q.pair&&o.glad?Math.abs(Math.sin(t*8+i))*.12:0;
       add(q.pair?'wagonp':'wagonq',x,j,z,{s:.92*(1+p*.4),yaw:Y,burn:blink?-.3:0});
       const f=q.fly>0?q.fly/.28:0,X=mix(x,q.fx??x,f),Z=mix(z,q.fz??z,f),H=.17+j+hop+Math.sin(f*Math.PI)*.8;
       if(q.k<0)add('star',X,H+.30,Z,{s:.72,yaw:t*2.4,hot:.1});else pal(q.k,X,H,Z,Y,.54*(1+p),{blow:q.pair?-1.2-.4*Math.sin(t*9+i*2):0,step:t*6+i,walk:.08,tall:1+Math.sin(t*5+i*1.3)*.02+p*.3,side:Math.sin(t*3+i)*.04});
       if(q.pair&&Math.random()<.022){const [u,v]=pt(x,1,z);form(0,u,v,6,'#ff7aa8',{vy:-55,vx:R(20),rot:R(.5),spin:0})}});
   }
   function folk(){
     const want=m.last(),wish=new Set(m.want.filter(w=>w.k==='kin'&&w.left>0).map(w=>w.t));if(wish.size>=P.kin.length)wish.clear();
     for(const a of m.A){
       if(!seen(a.x,a.z))continue;const near=hyp(a.x-m.x,a.z-m.z)<2.2,to=a.sp>.1?yaw(a.a):near?yaw(Math.atan2(m.z-a.z,m.x-a.x)):Math.sin(t*.7+a.id)*.5,Y=face(a.id,to,.16),born=a.age<.35?a.age/.35:1,pp=born<1?1+Math.sin(born*Math.PI)*.25:1,hop=a.hop>0?Math.sin(cl(a.hop/.42,0,1)*Math.PI)*.42:near&&!a.sp?Math.abs(Math.sin(t*7+a.id))*.10:0,mine=want===a.k;
       pal(a.k,a.x,hop,a.z,Y,.70*Math.max(.05,born)*pp,{step:t*(a.sp?13:2)+a.id,walk:a.sp>.1?.9:.08,blow:mine||near?-1.6-.4*Math.sin(t*10+a.id):0,burn:a.shy>0&&Math.floor(t*10)%2?-.4:0,tall:1+Math.sin(t*3+a.id)*.02});
       const [x,y]=pt(a.x,.03,a.z);
       if(mine){const k=.5+.5*Math.sin(t*6);light.put(K.RING,x,y,U*(.52+.07*k),U*(.52+.07*k)*SP,0,.18,'#ff5a94',1,1);light.put(K.GLOW,x,y,U*.72,U*.72*SP,0,0,'#ff9ac0',.32+.2*k);const [u,v]=pt(a.x,1.42+(a.k===8?.25:0)+hop+.07*k,a.z);light.put(K.FORM,u,v,U*.19,U*.19,0,0,'#ff4a86',1,.5)}
       else if(wish.has(a.k))light.put(K.RING,x,y,U*.46,U*.46*SP,0,.10,'#fff6c8',.75,1);
     }
     for(const q of climb){const k=q.t/q.life,e=k<.3?k/.3:1,[dx,dz]=m.dock(),w=q.i%2?.16:-.16;let x,z,h;if(k<.34){const f=k/.34;x=mix(q.x,dx+w,f);z=mix(q.z,dz+.25,f);h=Math.sin(f*Math.PI)*1.1}else{const f=(k-.34)/.66;x=dx+w;z=mix(dz+.25,dz+2.0,f);h=.05+f*.74+Math.abs(Math.sin(f*Math.PI*3))*.16}pal(q.k,x,h,z,k<.34?yaw(Math.atan2(dz-q.z,dx-q.x)):0+Math.PI,.62*(k>.9?(1-k)*10:1),{step:t*18+q.i,walk:1,blow:-1.6})}
   }
   function things(){
     for(const q of deco){if(!seen(q.x,q.z,.6)||m.shore(q.x,q.z)>-.55)continue;const n=A.deco[q.n],bend=hyp(q.x-m.x,q.z-m.z)<.8?.35*Math.sign(q.x-m.x||1):0;add(n,q.x,0,q.z,{s:q.s*(n==='puffq'?.8:n==='stones'?.55:.95),yaw:q.a,side:Math.sin(t*1.4+q.a)*.05-bend})}
     for(const b of m.O){if(b.gone&&!(b.sunk&&(b.go=(b.go||0)+.016)<1.2)||!seen(b.x,b.z,2))continue;const sway=Math.sin(t*(1.1+m.wet*2)+b.x)*(.012+m.wet*.03)+(b.shake>0?Math.sin(b.shake*46)*.14*b.shake/.4:0),down=-(b.go||0)*1.1,near=hyp(b.x-m.x,b.z-m.z)<1.3&&m.z>b.z;
       if(b.kind==='cage'){const j=Math.sin(t*3+b.x)>.9?Math.sin(t*44)*.04:0;pal(b.k,b.x,0,b.z,Math.sin(t+b.z)*.4,.56,{blow:-1.2-.3*Math.sin(t*8)});add('cageq',b.x+j,0,b.z,{s:1.22,side:sway});glow(b.x,.5,b.z,.62,'#ffd45a',m.steam>=1?.35+.2*Math.sin(t*5):.12);continue}
       const [n,s]=b.kind==='rock'?A.rock:A.tree[b.n%3];add(n,b.x,down,b.z,{s:s*(b.s||1)*(b.kind==='rock'?.95:.88),yaw:b.x*5,side:sway,burn:near&&b.kind!=='rock'?-.5:0})}
     for(const q of far){if(!seen(q.x,q.z,2))continue;const b=Math.sin(t*.8+q.a)*.05;if(q.n===0)add('boatq',q.x,b,q.z,{s:.9*q.s,yaw:q.a+Math.sin(t*.2+q.a)*.2,side:b});else add(q.n===1?A.rock[0]:'rockq',q.x,-.12,q.z,{s:q.s*(q.n===1?1.2:.9),yaw:q.a})}
     for(const q of m.I){const [n,s,c]=ITEM[q.kind]||ITEM.gift,late=q.life<3&&Math.floor(t*8)%2,k=q.age<.3?q.age/.3:1;if(late)continue;const b=Math.sin(t*3+q.x)*.05;add(F.has(n)?n:'star',q.x,.10+b,q.z,{s:s*k,yaw:q.kind==='star'||q.kind==='heart'?t*2:Math.sin(t*1.4)*.5});const [x,y]=pt(q.x,.03,q.z);light.put(K.GLOW,x,y,U*.62,U*.62*SP,0,0,c,.5);light.put(K.RING,x,y,U*.5,U*.5*SP,0,.08,'#ffffff',.6,1)}
     if(m.gate)m.gate.forEach(([x,z],i)=>{add('ring',x,0,z,{s:1.15,yaw:t*.4});const [a,b]=pt(x,.05,z);light.put(K.VORTEX,a,b,U*.55,U*.55*SP,t*1.5,.3,i?'#ff9ad8':'#8a7aff',.95,1);light.put(K.BEAM,a,b-U*.5,U*.34,U*.75,0,0,i?'#ffb0e0':'#b0a0ff',.4)});
     // the ark rides on the water, the ramp comes down to the landing
     const g=m.ark.glad,ride=Math.sin(t*1.1)*.035;add('arkq',m.ark.x,.02+ride+(g>0?Math.abs(Math.sin(t*9))*.05*g:0),m.ark.z,{s:.98,side:Math.sin(t*.9)*.012,hot:g>0?.05*g:0});glow(m.ark.x,1.05,m.ark.z-.62,.8,'#ffd27a',.55+.1*Math.sin(t*3));F.lamp(m.ark.x,1.1,m.ark.z-1.6,3.4,[1,.78,.42],A.night?1.6:.7);
     if(g>0&&Math.random()<.3){const [x,y]=pt(m.ark.x+R(3),1.6,m.ark.z);form([0,1,4][Math.floor(Math.random()*3)],x,y,8,['#ff7aa8','#ffd84a','#8ae0ff'][Math.floor(Math.random()*3)],{vy:-90,vx:R(40)})}
   }
   function foes(dt){
     for(const f of m.F){
       if(f.kind==='drake'&&f.mode==='rest'||!seen(f.x,f.z,2))continue;const [n,s]=FOE[f.kind],hop=f.hop>0?Math.sin(cl(f.hop/.5,0,1)*Math.PI)*.42:0,up=f.kind==='cactling'?f.up:1,near=hyp(f.x-m.x,f.z-m.z)<2.4,Y=face(f.id,f.kind==='crab'?yaw(Math.atan2(m.z-f.z,m.x-f.x)):yaw(f.a),.2),prey=m.boost>0||f.kind==='ghosty',h=f.kind==='ghosty'?.22+Math.sin(t*3+f.id)*.08:f.kind==='drake'?.35+Math.sin(t*9)*.06:hop;
       if(up<.05){if(f.mode==='warn')dustUp(f);continue}
       add(n,f.x,h-(1-up)*.9,f.z,{s:s*(f.age<.3?f.age/.3:1),yaw:Y,step:t*(f.kind==='drake'?20:f.kind==='crab'?14:4)+f.id,walk:f.kind==='drake'?-1:f.kind==='crab'&&!(f.rest>0)?.9:.15,tall:1+(hop>0?.10:Math.sin(t*4+f.id)*.03),blow:near?1.2:0,burn:f.shy>0?-.45:0});
       const [x,y]=pt(f.x,.03,f.z);light.put(K.RING,x,y,U*.44,U*.44*SP,0,.12,prey?'#8aff9a':'#ff4a5a',.75,1)}
     dead=dead.filter(q=>(q.t+=dt)<q.life);for(const q of dead)add(q.n,q.x+q.vx*q.t,q.h+q.t*4.6-q.t*q.t*7,q.z+q.vz*q.t,{s:q.s,yaw:q.t*13,ahead:q.t*6,burn:Math.max(.001,(q.t/q.life)**1.4)});
     const l=m.lord;if(!l||l.gone)return;const [n,s]=LORD[l.kind],away=l.hp<=0;if(away&&(l.fall=(l.fall||0)+dt)>1.6){l.gone=true;return}
     const wind=l.mode==='wind'?.5+.5*Math.sin(t*22):0,tired=l.mode==='tired',Y=away?t*10:face('lord',yaw(l.a),.18),float=l.kind==='thunder'||l.kind==='queen'?.16+Math.sin(t*2.4)*.06:0,hit=l.hit/.4;
     add(n,l.x+(hit>.1?Math.sin(t*60)*.06:0),float+(away?l.fall*4.4-l.fall*l.fall*3.4:0),l.z,{s:s*(1+hit*.08),yaw:Y+(tired?Math.sin(t*3)*.35:0),step:t*(l.mode==='dash'?22:l.mode==='roam'?9:3),walk:l.kind==='thunder'?-.8:l.mode==='dash'?1:l.mode==='roam'?.55:.12,ahead:tired?.16:wind*.22-(l.mode==='dash'?-.2:0),side:tired?Math.sin(t*4)*.12:0,tall:1-(tired?.08:0)+wind*.06,hot:hit*.6+(l.angry&&!tired?.07+.05*Math.sin(t*9):0),tint:l.angry?[1,.2,.15,.15]:undefined,burn:away?Math.max(.001,l.fall/1.6):0});
     if(away)return;const top=(F.high?F.high(n):1.8)*s+float,[x,y]=pt(l.x,.03,l.z),[a,b]=pt(l.x,top+.18,l.z);light.put(K.RING,x,y,U*1.0,U*1.0*SP,0,.12,tired?'#8aff9a':'#ff3a4a',1,1);light.put(K.GLOW,x,y,U*1.3,U*1.3*SP,0,0,tired?'#6aff8a':'#ff4a3a',.34);F.lamp(l.x,1.6,l.z-1,3,[1,.8,.66],.9);
     if(tired)for(let i=0;i<4;i++){const e=t*4+i/4*TAU;light.put(K.FORM,a+Math.cos(e)*U*.5,b+Math.sin(e)*U*.17,U*.15,U*.15,t*3+i,0,'#ffe04a',1,1.5)}
   }
   const dustUp=f=>{if(Math.random()<.3){const [x,y]=pt(f.x+R(.5),.05,f.z+R(.4));E({kind:K.PUFF,x,y,vx:R(30),vy:-60,drag:3,life:.4,s0:5,s1:9,color:'#ffe0a8',a:.95,fade:0})}};
   function weather(dt,w,h){
     const f=m.wet,L=o.landNow();if((leaf-=dt)<=0){leaf=.32;const night=L>2;E({kind:night?K.MOTE:K.FORM,x:Math.random()*w-V.X,y:-10+Math.random()*h*.6-V.Y,vx:24+R(30),vy:40+Math.random()*30,life:5,s0:night?2.8:7,s1:night?1.6:6,rot:R(TAU),spin:R(3),color:A.leaf[Math.floor(Math.random()*3)],a:.8,seed:3.5,fade:3})}
     if(f<=0||o.poor())return;rainT+=dt*(20+f*150);while(rainT>1){rainT--;const x=Math.random()*(w+120)-20,y=Math.random()*h*.8-60;E({kind:K.STREAK,x:x-V.X,y:y-V.Y,vx:-150,vy:980,life:.26,s0:1.3,s1:1.1,long:17,way:true,color:'#d8f0ff',a:.38+.25*f,fade:2})}
   }
   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,pt,COL,form,pop,dust,ring,shards,hearts,sparks,SP,CP,
     climb:(k,x,z,i)=>climb.push({k,x,z,i,t:0,life:.95}),
     smash:(kind,x,z)=>{const [n,s]=FOE[kind];dead.push({n,s,x,z,h:.1,t:0,life:.8,vx:Math.cos(m.a)*3+R(2),vz:Math.sin(m.a)*3+R(2)})},
     bolt(x,z,how){const [a,b]=pt(x,.05,z);if(how==='bolt'){E({kind:K.BOLT,x:a,y:b-U*2.6,s0:U*.55,s1:U*.5,long:5,life:.22,color:'#fff2a0',seed:Math.random()*9,fade:1});E({kind:K.GLOW,x:a,y:b,s0:U*1.4,s1:U*2,life:.25,color:'#ffe88a',fade:1});sparks(a,b,U*.8,'#ffe04a',12);ring(x,z,1.3,'#fff0a0')}
       else if(how==='fire'){E({kind:K.POP,x:a,y:b-U*.2,s0:U*.9,s1:U,life:.4,color:'#ff7a2a',seed:4,fade:0});sparks(a,b,U*.7,'#ffb03a',10);dust(x,z,.9,'#ffd0a0',7)}
       else{ring(x,z,1.5,'#bff4ff');dust(x,z,1.0,'#e0fbff',10);for(let i=0;i<7;i++)E({kind:K.BUBBLE,x:a+R(U),y:b,vx:R(120),vy:-160-Math.random()*120,g:300,life:.7,s0:5+Math.random()*6,s1:4,color:'#bff0ff',fade:2})}},
     blaze(a,b,r,how){const n=Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/.55);for(let i=0;i<=n;i++){const x=mix(a[0],b[0],i/n),z=mix(a[1],b[1],i/n),[p,q]=pt(x,.1,z);if(how==='fire'){E({kind:K.BLAZE,x:p,y:q-U*.25,vy:-40,s0:U*.42,s1:U*.24,long:1.5,life:.42+Math.random()*.2,color:'#ff7a1a',seed:i,fade:1.5});}else if(how==='wave')E({kind:K.PUFF,x:p+R(20),y:q+R(U*r),vx:R(60),vy:-90-Math.random()*60,g:260,life:.5,s0:U*.22,s1:U*.3,color:i%2?'#ffffff':'#9ae8ff',a:.95,fade:0});else dust(x,z,.5,'#ffe0b0',3)}},
     tick(dt){t+=dt;air.tick(dt);for(const q of climb)q.t+=dt;climb=climb.filter(q=>q.t<q.life)},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;U=S.u;V={...S,w,h,X:S.ox-S.cx*U,Y:S.oy+S.cz*U*SP};A=LAND[o.landNow()];
       F.clear();F.begin({pitch:PITCH,yaw:0,u,at:[S.cx,S.cz],x:ox,y:oy,w,h,range:60});c.save();c.translate(V.X,V.Y);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       things();rails();train(S.dt);folk();foes(S.dt);weather(S.dt,w,h);top.save();air.draw(top);fx.draw(top);top.restore();
       warnA.fill(0);warnB.fill(0);pond.fill(0);let i=0,j=0;for(const q of m.W){if(q.kind==='mud'){if(j<6){pond.set([q.x,q.z,q.r,0],j*4);j++}continue}if(i>7||q.t<=0)continue;const k=cl(q.t/q.sec,.001,1);if(q.kind==='ring')warnA.set([q.x,q.z,q.x,q.z],i*4);else warnA.set([q.a[0],q.a[1],q.b[0],q.b[1]],i*4);warnB.set([q.r,k,q.how==='splash'||q.how==='wave'?1:q.how==='bolt'?2:0,0],i*4);i++}
       const [dx,dz]=m.dock(),f=m.wet,dim=1-.30*f,go=m.cars.some(q=>q.pair)?1:0,W=w/u*.5,H=h/(u*SP)*.5,mx=S.cx+(w/2-S.ox)/S.u,mz=S.cz-(h/2-S.oy)/(S.u*SP);
       light.show(F.draw(...light.wide,t,{kind:9,low:0,mild:1,area:[mx,mz,W+2,H+2.5],isle:[0,0,P.A-m.sink,P.B-m.sink],how:[o.landNow(),f*.7,go,2.6],hi:rgb(A.hi),lo:rgb(A.lo),rim:rgb(A.rim),sea1:rgb(A.sea1),sea2:rgb(A.sea2),pond,warnA,warnB,ring:[dx,dz,1.28,1],ringCol:lin(go?A.ring:'#ffd890'),sun:A.sun,sunCol:mul(blend(A.sunCol,lin('#a8c0f0'),f*.45),dim),skyCol:mul(blend(A.skyCol,lin('#8a9cd8'),f*.4),1),lowCol:A.lowCol,fog:[1,1,1],fogs:[90,.001,-99,0],sky:rgb(A.sea2),box:{x:mx,mid:mz+.5,wide:Math.min(12,W+1.6),long:Math.min(13,H+2.4)}},!S.poor));return true
     },
     mood:f=>({amb:[1.06-m.wet*.10+f*.35,1.06-m.wet*.06+f*.30,1.06+f*.2],curve:0,edge:.04+m.wet*.14+(A.night||0)*.08,glow:.5+(A.night||0)*.3,sat:1.12})
   }
 }
 return Object.freeze({create,FILES,PITCH,SP,CP,COL,LAND})
})();
