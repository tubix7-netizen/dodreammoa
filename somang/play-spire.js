// How 폴짝 점프왕 looks on a graphics card: a tower without walls, two rows of
// pillars and an arch now and then, with the painted sky behind; the ledges
// between them stand out by a clear edge. Everyone is shaped in three
// dimensions (play-field.js); Dream is squashed and stretched like dough.
// The rules and the plain picture are in play-jump.js.
globalThis.PlaySpire=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/quest3d.bin?v=fluff1','art/snow3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/stairs3d.bin?v=st3','art/leap3d.bin?v=jp1'],TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 const PITCH=.25,SP=Math.sin(PITCH),CP=Math.cos(PITCH),ONE=60,WALL=3.75;
 const blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),hex=v=>'#'+v.map(q=>Math.round(cl(q,0,1)*255).toString(16).padStart(2,'0')).join('');
 // The clear edge of a ledge, land by land, and the haze that keeps the arches behind.
 const EDGE=[[.13,.20,.08,1],[.05,.17,.34,1],[.34,.14,.08,1],[.17,.10,.46,1],[1,.76,.36,1]],HALF={a:.75,b:1.15,c:1.7};
 const LORD={owl:['owl',.86,.8],crab:['crab',1.25,1.2],golem:['golem',.66,.8],thunder:['thunder',.92,-.8],king:['king',.64,.7]},GLOW=['#ffd84a','#ff9a5a','#ffb84a','#8ab8ff','#ff5a3a'];
 function create(o){
   const {m,P,light,fx}=o,LAND=globalThis.PlayStairway?.LAND,FOE=globalThis.PlayStairway?.FOE;let F=LAND&&globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const K=light.KIND,air=light.air(460),dead=[],R=(n=1)=>(Math.random()-.5)*n;let t=0,Y=0,ay=0,WW=9,HI=11,LO=7,leaf=0,A=LAND[P.land],swing=0,wind=0;
   const chance=(i,k)=>{const v=Math.sin(i*127.1+k*74.7+P.level)*43758.5453;return v-Math.floor(v)};
   // Heights are taken from the lens, so numbers stay small on a long way.
   const at=(x,y,z=0)=>[x*ONE,-((y-Y)*CP+z*SP)*ONE],add=(n,x,y,z,q={})=>F.add(n,x,y-Y,z,q),lamp=(x,y,r,c,a)=>F.lamp(x,y-Y,-.7,r,c,a),landAt=y=>P.run?Math.floor(Math.max(0,y)/60)%5:P.land;
   const E=q=>air.emit({...q,y:q.y+ay});
   const pop=(x,y,r,c,n=6)=>{E({kind:K.POP,x,y,s0:r,s1:r,life:.32,rot:R(TAU),color:c,seed:2+Math.random()*3,fade:0});for(let i=0;i<n;i++){const e=Math.random()*TAU,v=r*(3+Math.random()*4);E({kind:K.COMET,x,y,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.3+Math.random()*.2,s0:r*.11,s1:r*.03,long:3.2,way:true,color:i%2?c:'#fff4d0',fade:3})}};
   const form=(what,x,y,z,col,q={})=>E({kind:K.FORM,x,y,s0:z,s1:z*.3,life:.7+Math.random()*.4,rot:R(TAU),spin:R(6),color:col,seed:what+.5,fade:2.5,...q});
   const dust=(x,y,r,c='#ffffff',n=6)=>{for(let i=0;i<n;i++){const s=i<n/2?-1:1,k=.5+Math.random()*.7;E({kind:K.PUFF,x:x+s*r*.4,y:y-r*.10,vx:s*r*4*k,vy:-r*(.3+Math.random()*.8),drag:4.5,life:.32+Math.random()*.18,s0:r*.26,s1:r*.34,color:c,a:.95,fade:0})}};
   const ring=(x,y,r,c,flat=1)=>E({kind:K.RING,x,y,s0:r*.3,s1:r,long:flat,life:.42,color:c,fade:1});

   // Far islets sink more slowly than the tower.
   function isles(tone){
     const slow=Y*.36,gap=3.5,first=Math.floor((slow-LO-3)/gap),haze=[...tone,.46];
     for(let j=first;j<first+(HI+LO+8)/gap;j++){
       if(chance(j,6)<.10)continue;const L=landAt(j*gap/.36),props=LAND[L].props,side=j%2?1:-1,x=side*(1.1+chance(j,1)*Math.max(2.2,WW*.40)),v=j*gap-slow+Math.sin(t*.5+j)*.08,Z=9+chance(j,2)*3,H=(v-Z*SP)/CP,s=1.0+chance(j,3)*.7,a=chance(j,4)*TAU,q=props[Math.floor(chance(j,7)*props.length)],p=q[0]==='ember'?'spire':q[0];
       if(Math.abs(x)>WW*.5+2.4)continue;if(q[0]==='ship'){F.add('ship',x,H,Z,{s:1.1,yaw:a,tint:haze});continue}
       F.add('step'+L+(j&1),x,H,Z,{s:s*1.5,yaw:a,tint:haze});F.add('step'+L+'0',x+side*s*1.05,H-.5,Z+.5,{s:s*.9,yaw:a*2,tint:haze});F.add(p,x,H,Z,{s:q[1]*(.85+s*.25),yaw:a,tint:haze})}
   }
   // The tower itself: pillars at both sides, arches across the back.
   function walls(tone){
     const a=Math.floor((Y-LO-1)/3),b=Math.ceil((Y+HI+1)/3),top=P.run?1e9:m.L[m.L.length-1].y+1.2,X=WALL+.46,out=WW>14;
     for(let j=Math.max(-1,a);j<=b;j++){const y=j*3-.2;if(y>top)break;const L=landAt(y+1);for(const s of[-1,1]){add('pil'+L,s*X,y,.42,{yaw:s>0?0:.0});if(out){add('pil'+L,s*(X+3.4),y-.8,2.6,{s:.92,tint:[...tone,.34]})}}
       if(j%3===1){const Z=2.6;add('arc'+L,0,y-1.6,Z,{s:1.42,tint:[...tone,.40]});if(out)for(const s of[-1,1])add('arc'+L,s*8.6,y-2.8,4.6,{s:1.1,tint:[...tone,.52]})}}
     // caps on the last pillars
     if(b*3>top){const y=Math.floor((top+.2)/3)*3+2.8;for(const s of[-1,1])add('terrace',s*X,y+.1,.42,{s:.46})}
   }
   function ground(){
     if(Y>LO+3)return;const L=P.land,l=LAND[L].props;add('step'+L+'0',-1.5,-.12,1.4,{s:6.4,yaw:.35});add('step'+L+'1',3.2,-.55,.9,{s:4.8,yaw:1.9});add('step'+L+'1',-4.6,-.60,.6,{s:4.6,yaw:.9});
     l.forEach(([n,s],i)=>{if(n==='ship'||n==='ember')return;const [a,b,c]=[[-2.8,2.0,-.1],[2.9,2.1,-.3],[-5.6,.9,-.55],[5.5,1.0,-.55]][i];add(n,a,c,b,{s:s*1.15,yaw:i*2})})
   }
   function ledge(L){
     const x=m.px(L),y=m.py(L),land=L.land??P.land,on=m.on===L,seen=m.shown(L),q={};let n='led'+land+L.size,h=0,s=L.w/2/HALF[L.size],jig=0,side=0;
     if(!seen&&L.kind!=='crack')return;
     L.dip=(L.dip||0)*Math.max(0,1-o.dt*9);h-=L.dip*.12;
     if(L.kind==='ground'){add('terrace',x,y,.55,{s:1.6});return}
     if(L.kind==='cloud'){n='cloudq';s=1;h+=Math.sin(t*2+L.i)*.02}
     else if(L.kind==='ice'){n='iceq';s=1}
     else if(L.kind==='blink'){n='blinkq';s=1;const k=m.fades(L);if(k<1){q.burn=-(1-k)*.85;jig=1-k}}
     else if(L.kind==='crack'){n='crackq';s=1;if(L.gone){const k=(L.sink=(L.sink||0)+o.dt);if(k>.9)return;h-=k*k*6;side=Math.sin(L.i*7)*k;q.burn=-Math.max(.001,k)}else{L.sink=0;if(L.at!=null){const k=cl((m.t-L.at)/mix(1.5,.95,P.D),0,1);jig=k;h-=k*.06;if(Math.random()<.15+k*.5){const [a,b]=at(x+R(1.8),y,-.3);E({kind:K.SHARD,x:a,y:b,vx:R(40),g:520,life:.55,s0:4,s1:2,rot:R(TAU),spin:R(9),color:'#c09a74',fade:2})}}}}
     if(L.kind==='spring')h-=.34;
     const X=x+(jig?Math.sin(t*60)*.03*jig:0),big=n.startsWith('led')?1:0;add(n,X,y+h,.02,{...q,s,side});
     if(!(q.burn<-.4))add(n,X,y+h-.50*SP,.02+.50*CP,{...q,s,side,blow:5+(big?.062:.055)/s,tint:L.kind==='cloud'?[.24,.36,.62,1]:L.kind==='ice'?[.08,.34,.66,1]:L.kind==='blink'?[.42,.28,.86,1]:EDGE[land]});
     if(q.burn&&L.kind==='crack')return;
     if(L.kind==='blink'){const [a,b]=at(X,y,-.2);light.put(K.GLOW,a,b,ONE*1.3,ONE*.4,0,0,'#c0a8ff',.5*(1-jig))}
     if(L.kind==='ice'){const [a,b]=at(x-.8+1.6*((t*.35+L.i*.3)%1),y+.02);light.put(K.GLINT,a,b,ONE*.18,ONE*.18,0,0,'#ffffff',.9*Math.abs(Math.sin(t*2+L.i)))}
     if(L.kind==='spring'){const k=L.boing=Math.max(0,(L.boing||0)-o.dt*2.6),c=Math.max(1,Math.round(L.w/.9));for(let i=0;i<c;i++)add('springst',x+(i-(c-1)/2)*.86,y-.34,-.02,{s:.98,tall:1+k*.55*Math.sin(k*20)})}
     if(L.thorn){const k=m.spike(L),X=x+L.thorn*(L.w/4+.12),s=Math.max(.8,(L.w/2-.3)/.74);add('platest',X,y+h+.02,-.05,{s});if(k>.02)add('spikest',X,y+h-.32+k*.34,-.05,{s,tint:k>.9?[1,.42,.62,.35]:undefined,hot:k>.9?.1:0});if(k===.25){const [a,b]=at(X,y+.05);light.put(K.RING,a,b,ONE*.62*s,ONE*.26,0,.2,'#ff4a7a',.6+.4*Math.sin(t*26),1)}}
     if(L.up){for(const s of[-1,1]){const [a,b]=at(x+s*(L.w/2-.12),y-.40,-.4);light.put(K.GLOW,a,b,ONE*.24,ONE*.34,0,0,'#8ae0ff',.8);if(Math.random()<.18)E({kind:K.PUFF,x:a+R(8),y:b+6,vy:50,life:.4,s0:6,s1:3,color:'#e8f8ff',fade:0})}}
     if(L.kind==='rest'){add('flagq',x-L.w*.32,y+h,.18,{s:1.05,yaw:.1+Math.sin(t*1.6)*.12});add('camp0',x+L.w*.32,y+h,.12,{s:.58});const [a,b]=at(x+L.w*.32,y+.40);light.put(K.BLAZE,a,b-ONE*.28,ONE*.25,ONE*.38,0,0,'#ff6a1a',1,4);lamp(x+L.w*.32,y+.6,2.4,[1,.6,.25],1.7)}
     if(L.kind==='bell'){const k=L.swing=Math.max(0,(L.swing||0)-o.dt*.7);add('towbell',x-L.w*.30,y+h,.20,{s:.92,side:Math.sin(k*26)*k*.35,hot:L.used?0:.05+.05*Math.sin(t*4)});if(!L.used){const [a,b]=at(x-L.w*.30,y+.62);light.put(K.RAYS,a,b,ONE*1.1,ONE*1.1,t*.4,0,'#ffe27a',.42,2)}}
     if(L.kind==='goal'){add('skygate',x,y+h,.30,{s:.86});const [a,b]=at(x,y+1.6,.8);light.put(K.RAYS,a,b,ONE*2.6,ONE*2.6,t*.25,0,'#ffe27a',.5,2);lamp(x,y+2,3.4,[1,.85,.5],1.2)}
     if(L.item)item(L,x,y);
     if(L.foe)foe(L,x,y)
   }
   function item(L,x,y){
     const it=L.item,X=x+it.x,H=y+it.h+Math.sin(t*3.4+L.i)*.05,[a,b]=at(X,H);
     if(it.k==='coin'||it.k==='coins'){const n=it.k==='coin'?1:3;for(let i=0;i<n;i++)add('coin',X+(i-(n-1)/2)*.40,H-.05+(n>1&&i===1?.18:0),0,{s:.95,yaw:t*3.2+i,hot:.08});return}
     const c={wing:'#ff9a3a',rope:'#ffe07a',star:'#ffb03a',gift:'#c88aff'}[it.k];light.put(K.GLOW,a,b,ONE*.7,ONE*.7,0,0,c,.45);light.put(K.RAYS,a,b,ONE*.8,ONE*.8,t*.5+L.i,0,c,.45,1);
     if(it.k==='wing')add('phoenix',X,H-.05,0,{s:.36,yaw:.4,step:t*13,walk:-1});else if(it.k==='rope')add('ropeq',X,H-.32,0,{s:.85,yaw:Math.sin(t*2)*.5,ahead:-.3});else if(it.k==='star')add('star',X,H-.05,0,{s:.95,yaw:Math.sin(t*2.4)*.7,hot:.1});else add('crate-luck',X,H-.40,0,{s:.52,yaw:t*1.2})
   }
   function foe(L,x,y){
     const f=L.foe,[n,z,w]=FOE[f.kind],fly=f.kind==='bat'||f.kind==='drake'||f.kind==='fishy'||f.kind==='ghosty',h=fly?.16+Math.sin(t*4+L.i)*.05:Math.abs(Math.sin(t*4+L.i))*.05;
     f.turn=(f.turn??-f.d)+(-f.d-(f.turn??-f.d))*Math.min(1,o.dt*9);add(n,x+f.x,y+h,-.04,{s:z*1.02,yaw:f.turn*.95,step:t*(w<0?15:9)+L.i,walk:w})
   }
   function lord(){
     const l=m.lord;if(!l||l.gone)return;const i=Math.floor(l.n),k=l.n-i,a=m.L[i],b=m.L[Math.min(m.L.length-1,i+1)];if(!a)return;const [n,s,w]=LORD[l.kind],away=l.hp<=0,x0=mix(m.px(a),m.px(b),k)+(b.kind==='goal'&&k===0?0:.6),y0=mix(m.py(a),m.py(b),k)+Math.sin(k*Math.PI)*1.2;
     l.ox=(l.ox??x0)+(x0-(l.ox??x0))*Math.min(1,o.dt*8);l.oy=(l.oy??y0)+(y0-(l.oy??y0))*Math.min(1,o.dt*8);if(away){l.fall=(l.fall||0)+o.dt;if(l.fall>1.7){l.gone=true;return}}
     const wind=l.act?1-cl(l.at/.85,0,1):0,hit=l.hit>0?l.hit/.6:0,h=away?l.fall*3.4-l.fall*l.fall*6:0,x=l.ox+(hit?Math.sin(t*60)*.05:0)+(away?l.fall*2.2:0),y=l.oy+h,c=GLOW[P.land];
     add(n,x,y,.05,{s:s*(1+hit*.06),tall:1-wind*.16+hit*.10+Math.sin(t*3)*.015,yaw:away?t*11:cl((x-o.hero.x)*.22,-.7,.7),step:t*(k?13:4),walk:w,blow:wind?-1.5*wind:0,ahead:hit*.35-wind*.12,hot:hit*.6+(l.angry?.08+.06*Math.sin(t*9):0),tint:l.angry?[1,.2,.15,.16]:undefined});
     lamp(x,y+1.6,3.2,[1,.86,.7],1.3);const [q,p]=at(x,y+.7);if(wind){light.put(K.SIGIL,q,p+ONE*.6,ONE*1.2*wind,ONE*.42*wind,t*2,.3,c,.95*wind,2);light.put(K.GLOW,q,p,ONE*1.4*wind,ONE*1.4*wind,0,0,c,.6*wind)}
     if(l.angry&&!away&&Math.random()<.25)form(1,q+R(50),p-ONE*.5,5,'#ff7a3a',{vy:-50})
   }
   function shots(){for(const s of m.shots){const [a,b]=at(s.x,s.y);add('boulder',s.x,s.y,0,{s:.82,ahead:t*6,side:-s.x*1.6,tint:P.land===3?[.62,.60,1,.45]:P.land===4?[1,.36,.16,.40]:undefined,hot:P.land===4?.14:0});light.put(K.RING,a,b,ONE*.50,ONE*.50,0,.2,'#ff5a3a',.35+.3*Math.sin(t*20),1);if(P.land>2){light.put(K.GLOW,a,b,ONE*.8,ONE*.8,0,0,P.land===3?'#8ab0ff':'#ff7a2a',.55);if(Math.random()<.5)E({kind:K.MOTE,x:a+R(20),y:b+R(20),vy:-40,life:.5,s0:3.4,s1:.6,color:P.land===3?'#c8dcff':'#ffb04a',fade:2})}}}
   function winds(){
     const blow=(y0,y1,a)=>{const n=Math.min(.75,(y1-y0)*.14+Math.abs(a)*.05);if(Math.random()<n){const s=Math.sign(a),y=y0+Math.random()*(y1-y0),[q,p]=at(-s*(WALL+.3),y);E({kind:K.COMET,x:q,y:p,vx:s*(380+Math.random()*200),vy:R(20),life:.95,s0:3.2,s1:2,long:12,way:true,color:'#ffffff',a:.75,fade:2})}if(Math.random()<n*.25){const s=Math.sign(a),[q,p]=at(-s*WALL,y0+Math.random()*(y1-y0));form(3,q,p,9,A.leaf[Math.floor(Math.random()*3)],{vx:s*260,vy:R(60),life:1.6,s1:8})}};
     for(const w of m.winds)if(w.y1>Y-LO&&w.y0<Y+HI)blow(w.y0,w.y1,w.a);if(m.gust)blow(Y-LO,Y+HI,m.gust.a*1.4)
   }
   // The storm that climbs after whoever plays without an end.
   function storm(){
     if(!P.run||m.storm<Y-LO-2.4)return;const n=Math.ceil(WW/1.7)+1;for(let r=0;r<Math.min(5,(m.storm-Y+LO)/1.1+1);r++)for(let i=0;i<n;i++){const x=(i-(n-1)/2)*1.7+(r%2?.8:0)+Math.sin(t*.8+i*2+r)*.2,y=m.storm-r*1.1+Math.sin(t*1.7+i*1.3+r*2)*.18;add('cloudq',x,y,-.9+r*.05,{s:1.25,tint:[.23+.05*(r%2),.17,.42,.78],yaw:0})}
     const [,b]=at(0,m.storm+.3);light.put(K.GLOW,0,b,ONE*WW*.6,ONE*1.3,0,0,'#7a4ae8',.7);for(let i=0;i<4;i++)light.put(K.BLAZE,(i-1.5)*WW*.24*ONE+Math.sin(t*2+i)*20,b-ONE*.30,ONE*.42,ONE*.62,0,0,'#8a4aff',.8,i);if(Math.random()<.05){const x=R(WW*.8)*ONE;E({kind:K.BOLT,x,y:b-ONE*.4,s0:18,s1:12,long:3,rot:R(.8),life:.22,color:'#d0b8ff',fade:0,lamp:50})}
   }
   function hero(){
     const H=o.hero,x=m.x,y=m.y,air_=m.air||m.rocket,hot=m.fire>0,[px,py]=at(x,y+.50),deep=air_&&!m.rocket?m.from-m.y:0,fear=cl((deep-2.6)/2,0,1);
     let tall=1+Math.sin(t*3.2)*.014,yaw=-H.face*(air_?1.10:.80),walk=.15,step=t*5,ahead=0,side=0,ox=0;
     if(o.glad){add('dream',x,y+Math.abs(Math.sin(t*7))*.4,-.05,{s:.60,yaw:Math.sin(t*3)*.4,step:t*13,walk:-.8,tall:1+Math.sin(t*14)*.08})}
     else{
       if(m.hold>0&&!air_){const k=m.power;tall=1-.36*k;ox=k>.96?Math.sin(t*70)*.02:0;ahead=-.10*k;walk=0}
       else if(m.rocket){tall=1.16;walk=-1;step=t*24;ahead=-.22;if(m.rocket.rope)side=Math.sin(t*9)*.25}
       else if(m.air){tall=1+cl(Math.abs(m.vy)/70,0,.17)+H.pop*.14;walk=-1;step=t*(m.vy>0?15:21+fear*14);ahead=m.vy>0?-.12:.10;if(m.sprung&&m.vy>0)ahead=-(1-Math.max(0,m.vy)/16.4)*TAU;if(fear)side=Math.sin(t*10)*.35*fear;if(m.stun>0)ahead=t*9}
       else if(m.squat>0)tall=1-Math.sin(m.squat/.16*Math.PI*.9)*(.16+H.hard*.22);
       if(m.stun>0&&!m.air){tall=.72;ahead=.30;side=Math.sin(t*8)*.08}
       const blink=m.inv>0&&Math.sin(t*36)>.3;add('dream',x+ox,y,-.05,{s:.60,yaw,step,walk,side,ahead,tall,hot:blink?.7:H.flash*.5+(m.hold>0&&m.power>.96?.05+.05*Math.sin(t*40):0)})}
     lamp(x,y+1.2,2.4,hot?[1,.5,.15]:[1,.88,.7],hot?3:.8);
     if(m.stun>0&&!m.air)for(let i=0;i<3;i++){const a=t*5+i*TAU/3;light.put(K.FORM,px+Math.cos(a)*ONE*.42,py-ONE*.45+Math.sin(a)*ONE*.13,ONE*.13,ONE*.13,a,0,'#ffe14a',1,1.5)}
     if(hot){light.put(K.BLAZE,px-H.face*2,py-ONE*.98*(tall),ONE*.32,ONE*.48,-H.face*.12-cl(m.vx*.03,-.3,.3),0,'#ff5a14',1,3);light.put(K.GLOW,px,py,ONE*1.1,ONE*1.1,0,0,'#ff8a2a',.42);if(Math.random()<.4)E({kind:K.MOTE,x:px+R(40),y:py+R(40),vy:-70,life:.6,s0:3.4,s1:.6,color:'#ffb04a',fade:2})}
     if(m.hold>0&&!air_&&m.power>.10){const k=m.power,c=k>.96?'#ff6a3a':k>.6?'#ffb03a':'#8ae8ff';light.put(K.GLOW,px,py+ONE*.3,ONE*(.5+k*.5),ONE*(.3+k*.3),0,0,c,.35+.35*k);if(Math.random()<.2+k*.5){const a=Math.random()*TAU,r=ONE*(.9+Math.random()*.4);E({kind:K.MOTE,x:px+Math.cos(a)*r,y:py+Math.sin(a)*r,vx:-Math.cos(a)*r*2.6,vy:-Math.sin(a)*r*2.6,life:.34,s0:3.2,s1:1.2,color:c,fade:1})}}
     if(m.rocket){const c=m.rocket.rope?'#ffe07a':'#ff7a2a';light.put(K.GLOW,px,py,ONE*1.3,ONE*1.3,0,0,c,.7);if(m.rocket.rope){const [a,b]=at(m.px(m.rocket.L),m.py(m.rocket.L)+2.2);light.put(K.BEAM,(px+a)/2,(py+b)/2,4,hyp(a-px,b-py)/2,Math.atan2(b-py,a-px)+Math.PI/2,0,'#fff0c0',.9)}else for(let i=0;i<3;i++){E({kind:K.PUFF,x:px+R(20),y:py+ONE*.4,vx:R(80),vy:90,life:.4,s0:11,s1:5,color:i?'#ffb84a':'#ff6a2a',fade:0});E({kind:K.MOTE,x:px+R(30),y:py+R(20),vx:R(90),vy:80+Math.random()*90,life:.6,s0:4,s1:.8,color:'#ffe08a',fade:2})}}
     else if(m.air&&Math.random()<.4&&Math.abs(m.vy)>7)E({kind:K.COMET,x:px+R(26),y:py+R(20),vx:0,vy:m.vy*14,life:.22,s0:2.6,s1:1,long:7,way:true,color:'#ffffff',a:.6,fade:2});
     if(m.wings+Math.max(0,m.boons.wing-(m.wingUsed||0))>0){const k=t*17;for(const s of[-1,1])light.put(K.FORM,px+s*ONE*(.44+.04*Math.sin(k)),py-ONE*.10,ONE*.20,ONE*.26,s*(1.0+.35*Math.sin(k*.6)),0,'#fff3d0',.95,5.5)}
   }
   function drift(){if((leaf-=o.dt)<=0){leaf=P.land===4?.12:.2;const L=landAt(Y),up=L===4;E({kind:up||L===3?K.MOTE:K.FORM,x:R(WW+1)*ONE,y:(up?LO:-HI-.4)*ONE,vx:20+R(40),vy:(up?-1:1)*(60+Math.random()*60),life:7,s0:up?3:L===3?2.8:8,s1:up?1.4:L===3?2.2:7,rot:R(TAU),spin:R(3),color:LAND[L].leaf[Math.floor(Math.random()*3)],a:.85,seed:3.5,fade:3})}}
   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,at,spot:(x,y)=>[x*ONE,-y*CP*ONE],
     pop:(x,y,...q)=>pop(x,y-ay,...q),form:(w,x,y,...q)=>form(w,x,y-ay,...q),dust:(x,y,...q)=>dust(x,y-ay,...q),ring:(x,y,...q)=>ring(x,y-ay,...q),
     fell(e){const f=FOE[e.kind],[x,y]=at(e.x,e.y);dead.push({n:f[0],s:f[1],x:e.x,y:e.y-.4,vx:(m.x<e.x?1:-1)*(1.8+Math.random()),vh:4.6,t:0});pop(x,y,ONE*.55,'#ffc04a',8)},
     // the sound of a bell flies up to the chief as rings of gold
     toll(x0,y0,x1,y1){const [a,b]=at(x0,y0),[c,d]=at(x1,y1);for(let j=0;j<3;j++)E({kind:K.RING,x:a,y:b,s0:ONE*.3,s1:ONE*(1.4+j*.7),life:.5+j*.12,color:'#ffe27a',fade:1});for(let j=0;j<8;j++){const k=j/7;E({kind:K.COMET,x:mix(a,c,k*.3)+R(24),y:mix(b,d,k*.3)+R(24),vx:(c-a)*2.5,vy:(d-b)*2.5,life:.32+k*.06,s0:8,s1:4,long:4,way:true,color:j%2?'#ffd46a':'#fff6d0',fade:1})}},
     tick(dt){t+=dt;air.tick(dt);for(const q of dead)q.t+=dt},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;Y=S.y;ay=-Y*CP*ONE;WW=w/S.u;HI=S.oy/S.u/CP;LO=(h-S.oy)/S.u/CP;
       const L=landAt(Y);A=LAND[L];const B=LAND[(L+1)%5],k=P.run?Math.max(0,Y)/60%1:cl(Y/Math.max(8,m.L[m.L.length-1].y),0,1),j=P.run?cl((k-.86)/.14,0,1):0,D={},both=(n,v)=>j?(Array.isArray(v)?blend(v,B.from[n],j):mix(v,B.from[n],j)):v,a=A.from,b=A.to;
       for(const n of['top','hor','puff','orb','disc'])D[n]=both(n,blend(a[n],b[n],k));for(const n of['clouds','stars'])D[n]=both(n,mix(a[n],b[n],k));D.puff=blend(D.puff,blend(D.top,D.hor,.62),.45);D.clouds*=.72;D.low=1.12;D.rise=Y*.004+t*.0006;
       const lit=n=>{const v=blend(A.lamp[0][n],A.lamp[1][n],k);return j?blend(v,B.lamp[0][n],j):v},tone=blend(D.hor,D.top,.25);
       F.clear();F.begin({pitch:PITCH,yaw:0,u,at:[0,0],x:ox,y:oy,w,h,range:60});c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       isles(D.hor);walls(tone);ground();for(const L of o.near())ledge(L);lord();shots();winds();storm();
       for(let i=dead.length-1;i>=0;i--){const q=dead[i];if(q.t>1){dead.splice(i,1);continue}add(q.n,q.x+q.vx*q.t,q.y+.2+q.vh*q.t-7*q.t*q.t,-.1,{s:q.s*(1-q.t*.3),yaw:q.t*12,ahead:q.t*9,burn:-Math.max(.001,(q.t-.45)*1.8),hot:.4*(1-q.t)})}
       hero();drift();
       top.save();o.arc(top);top.translate(0,-ay);air.draw(top);fx.draw(top);top.restore();
       light.show(F.draw(...light.wide,t,{kind:-1,hi:[0,0,0],lo:[0,0,0],low:-99,mild:1,sun:A.way,sunCol:lit('sun'),skyCol:lit('air'),lowCol:lit('low'),fog:[1,1,1],fogs:[90,.001,-99,0],sky:D.hor,dome:D,box:{x:0,mid:1.0,wide:6,long:Math.min(13,HI*.8+3)}},!S.poor));return true
     },
     mood:f=>({amb:[1.10+f*.35,1.09+f*.30,1.08+f*.2],curve:0,edge:P.land===4?.16:.04,glow:.55,sat:1.14})
   }
 }
 return Object.freeze({create,FILES,ONE,CP})
})();
