// How 무한의 계단 looks on a graphics card: a stair of floating blocks that
// zigzags up through a painted sky, islets drifting past far behind it, and
// everyone on it shaped in three dimensions (play-field.js). The rules and the
// plain picture are in play-stairs.js.
globalThis.PlayStairway=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/quest3d.bin?v=fluff1','art/snow3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/stairs3d.bin?v=st3'],TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 // one stair goes up by RISE and back by DEEP; ONE dots to a metre on the drawing sheet
 const RISE=.5,DEEP=.55,PITCH=.58,SP=Math.sin(PITCH),CP=Math.cos(PITCH),UP=RISE*CP+DEEP*SP,ONE=60;
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),lin=(h,k=1)=>rgb(h).map(v=>v**2.2*k),blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // The sky changes on the way up: from -> to.
 const sky=(top,hor,puff,orb,x,y,r,halo,clouds,stars)=>({top:rgb(top),hor:rgb(hor),puff:rgb(puff),orb:rgb(orb),disc:[x,y,r,halo],clouds,stars}),light=(sun,air,low)=>({sun:lin(sun[0],sun[1]),air:lin(air[0],air[1]),low:lin(low[0],low[1])});
 const LAND=[
  {way:dir(-.42,.76,-.50),from:sky('#3f9cf0','#cdeeff','#ffffff','#fff0b8',.80,.13,.045,.7,1,0),to:sky('#4f8ef0','#ffe0b4','#fff2e0','#fff0b8',.76,.17,.055,.9,1,0),lamp:[light(['#fff0d2',1.70],['#a8d4ff',.92],['#a4d490',.62]),light(['#ffdca8',1.80],['#a8c4ff',.88],['#e8c490',.60])],props:[['tree',1],['bloom',1],['birch',.9],['pine',.8]],leaf:['#ffb0cc','#ffd0e0','#ff9abc']},
  {way:dir(-.40,.80,-.46),from:sky('#128ad2','#c6fbf2','#ffffff','#fff6cc',.22,.12,.045,.7,.95,0),to:sky('#2a78d8','#ffdcc8','#fff0ea','#ffe8c0',.24,.17,.055,.9,1,0),lamp:[light(['#fff4d8',1.72],['#9adcff',.94],['#8adcd0',.62]),light(['#ffe0b8',1.78],['#a0c8ff',.90],['#e8c0a8',.60])],props:[['palm',1],['column',.8],['palm',.8],['ship',.9]],leaf:['#a8f4ec','#c8fff4','#ffe0b8']},
  {way:dir(-.60,.62,-.48),from:sky('#5aa0ec','#ffe6b4','#fff4dc','#fff0b0',.78,.15,.050,.8,.85,0),to:sky('#6a50c0','#ff9c78','#ffc8b0','#ffd890',.72,.24,.070,1,1,.12),lamp:[light(['#ffe6b0',1.78],['#b0c8f0',.86],['#e8bc80',.62]),light(['#ffb888',1.80],['#b0a0f0',.82],['#e08870',.58])],props:[['obelisk',.9],['cactus',1],['column',.9],['palm',.8]],leaf:['#ffe2a0','#ffd080','#ffb880']},
  {way:dir(-.40,.78,-.48),from:sky('#5a4cc4','#ffb8d6','#ffd8ee','#fff0d0',.24,.18,.055,.8,.95,.25),to:sky('#141a60','#6a5ed0','#a8a0f0','#fff4d0',.26,.15,.060,.9,.75,1),lamp:[light(['#ffd8ea',1.62],['#b0a0ff',.96],['#c090e0',.62]),light(['#dce0ff',1.45],['#8c90ff',1.02],['#8a70e0',.66])],props:[['column',1],['crystal',1],['starfir',.8],['column',.8]],leaf:['#ffe8a0','#c8d4ff','#ffffff']},
  {way:dir(-.44,.74,-.52),from:sky('#3a2a78','#ff9060','#c87a90','#ffd0a0',.74,.24,.070,.9,1,.3),to:sky('#1c1040','#d8404a','#8a3a68','#ff8a60',.70,.18,.075,1,1,.6),lamp:[light(['#ffd4b0',1.62],['#9a88e8',.92],['#e07850',.66]),light(['#ffb89a',1.55],['#8a78e0',.95],['#f05a3a',.68])],props:[['spire',1],['ember',1],['deadtree',1],['spire',.8]],leaf:['#ff8a3a','#ffd06a','#ff5a3a']}
 ];
 // Every stair wears a clear edge, so that the way is never lost in the clouds,
 // and in some lands a coat that stands out from the sky behind.
 const EDGE=[[.16,.10,.12,1],[.04,.15,.28,1],[.20,.08,.10,1],[.10,.06,.32,1],[1,.80,.40,1]],COAT=[null,[1,.72,.40,.20],[1,.62,.26,.24],[1,.78,.34,.34],[.66,.52,.96,.42]];
 // model, size, how it moves
 const FOE={slime:['slime',.62,.6],puff:['puff',.60,.5],beetle:['beetle',.66,.9],crab:['crab',.64,1],fishy:['fishy',.86,1.1],cactling:['cactling',.60,.8],imp:['imp',.50,.8],bat:['bat',.56,-1],ghosty:['ghosty',.66,.3],drake:['drake',.52,-.9],brute:['brute',.44,.7]};
 const LORD={slime:['slime',1.25,.9],crab:['crab',1.25,1.2],sheriff:['sheriff',.92,.9],queen:['queen',.90,.6],king:['king',.66,.7]};
 function create(o){
   const {m,P,light,fx,pen}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   let A=LAND[P.land],mixed=0,B=A;const K=light.KIND,air=light.air(420),dead=[],R=(n=1)=>(Math.random()-.5)*n;let t=0,X=0,I=0,ax=0,ay=0,U=60,WW=6.5,HI=12,LO=6,leaf=0;
   let bird=null;
   const chance=(i,k)=>{const v=Math.sin(i*127.1+k*74.7+P.level)*43758.5453;return v-Math.floor(v)};
   // Everything is set down round the lens, so numbers stay small on a long way.
   const at=(x,i,h=0)=>[(x-X)*ONE,-((i-I)*UP+h*CP)*ONE],add=(n,x,i,h,q)=>F.add(n,x-X,(i-I)*RISE+h,(i-I)*DEEP+(q.z||0),q),lamp=(x,i,h,r,c,a)=>F.lamp(x-X,(i-I)*RISE+h,(i-I)*DEEP-.3,r,c,a);
   // On the endless stair a land lasts a hundred steps and runs into the next.
   const landAt=i=>P.run?Math.floor(Math.max(0,i)/100)%5:P.land,height=()=>P.run?Math.max(0,I)/100%1:P.boss?Math.min(1,1-Math.max(0,m.lord.hp)/m.lord.max):Math.min(1,I/P.goal);
   // What flies about stays where it was born while the lens moves on.
   const E=q=>air.emit({...q,x:q.x+ax,y:q.y+ay});
   const pop=(x,y,r,c,n=6)=>{E({kind:K.POP,x,y,s0:r,s1:r,life:.32,rot:R(TAU),color:c,seed:2+Math.random()*3,fade:0});for(let i=0;i<n;i++){const e=Math.random()*TAU,v=r*(3+Math.random()*4);E({kind:K.COMET,x,y,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.3+Math.random()*.2,s0:r*.11,s1:r*.03,long:3.2,way:true,color:i%2?c:'#fff4d0',fade:3})}};
   const form=(what,x,y,z,col,q={})=>E({kind:K.FORM,x,y,s0:z,s1:z*.3,life:.7+Math.random()*.4,rot:R(TAU),spin:R(6),color:col,seed:what+.5,fade:2.5,...q});
   const dust=(x,y,r,c='#ffffff',n=4)=>{for(let i=0;i<n;i++){const e=Math.PI*(i+.5)/n;E({kind:K.PUFF,x:x+Math.cos(e)*r*.7,y,vx:Math.cos(e)*r*3,vy:-Math.sin(e)*r*.8,drag:4,life:.30+Math.random()*.14,s0:r*.30,s1:r*.34,color:c,a:.95,fade:0})}};
   const ring=(x,y,r,c,flat=1)=>E({kind:K.RING,x,y,s0:r*.3,s1:r,long:flat,life:.42,color:c,fade:1});

   // Islets far behind: they sink more slowly than the stair.
   function isles(tone){
     const slow=I*UP*.42,gap=3.1,first=Math.floor((slow-LO-3)/gap),haze=[...tone,.40];
     for(let j=first;j<first+(HI*UP+LO+8)/gap;j++){
       if(chance(j,6)<.12)continue;const L=landAt(j*gap/(UP*.42)),props=LAND[L].props,side=j%2?1:-1,x=side*(WW*.5-.4+chance(j,1)*Math.max(1.2,WW*.36))-(X-(m.steps[0]?.x||0))*.30,v=j*gap-slow+Math.sin(t*.5+j)*.08,Z=7+chance(j,2)*3,H=(v-Z*SP)/CP,s=1.0+chance(j,3)*.8,a=chance(j,4)*TAU,q=props[Math.floor(chance(j,7)*props.length)];
       if(Math.abs(x)>WW*.5+2.4||v>HI*UP+3||v<-LO-3)continue;
       if(q[0]==='ship'){F.add('ship',x,H,Z,{s:1.1,yaw:a,tint:haze,side:Math.sin(t+j)*.05});continue}
       F.add('step'+L+(j&1),x,H,Z,{s:s*1.5,yaw:a,tint:haze});F.add('step'+L+'0',x+side*s*1.05,H-.5,Z+.5,{s:s*.9,yaw:a*2,tint:haze});F.add(q[0],x,H,Z,{s:q[1]*(.85+s*.25),yaw:a,tint:haze,side:Math.sin(t*1.2+j)*.02});
       if(chance(j,8)>.4){const p=props[(j&1)+1&3];if(p[0]!=='ship')F.add(p[0],x+side*s*1.05,H-.5,Z+.5,{s:.72*p[1],yaw:a*3,tint:haze})}}
   }
   // The ground the climb begins on.
   function foot(){
     if(I>LO/UP+7)return;const x=m.steps[0].x,G0=LAND[landAt(0)];add('step'+P.land+'0',x-.2,0,-.10,{s:4.6,yaw:.35,z:.4});add('step'+P.land+'1',x+2.2,0,-.62,{s:3.1,yaw:1.9,z:-.5});add('step'+P.land+'1',x-2.6,0,-.70,{s:3.0,yaw:.9,z:-.4});
     const l=G0.props;l.forEach(([n,s],i)=>{if(n==='ship')return;const [a,b,c]=[[-1.75,1.4,0],[1.8,1.5,0],[-2.9,-.1,-.6],[2.9,-.3,-.55]][i];add(n,x+a,0,c-.1,{s:s*.95,z:b,yaw:i*2})});
     if(P.land<2)for(let i=0;i<7;i++)add('grass',x-1.8+chance(i,31)*3.8,0,-.08,{s:.9,z:-.7+chance(i,32)*1.8,yaw:i})
   }
   function stairs(){
     const far=m.fog&&!m.done?6.6:99,from=Math.max(0,Math.floor(I-LO/UP-1)),to=Math.min(m.steps.length-1,Math.ceil(I+HI)+1);
     for(let i=from;i<=to;i++){
       const s=m.steps[i],land=s.land??P.land,on=i===m.n,past=m.n-i,x=s.x,born=cl((I+HI-i)*1.2,0,1);let h=0,q={yaw:0},jig=0;const edge=(n,s,z=0)=>{if(!(q.burn<-.5))add(n,x,i,h-.62*SP+.022*s,{yaw:q.yaw,side:q.side,ahead:q.ahead,burn:q.burn,s:s*(n==='terrace'?1.045:1.095),z:z+.62*CP,tint:EDGE[land]})};
       // what lies behind crumbles away; what lies ahead floats into place
       if(past>3&&s.kind!=='rest'&&s.kind!=='pad'&&i>1){s.sink=(s.sink||0)+o.dt;const k=s.sink;h=-k*k*3.4;q.side=Math.sin(i*7)*k*.7;q.ahead=Math.cos(i*5)*k*.6;if(k>1)continue;q.burn=-Math.max(.001,k*k)}
       else if(born<1&&!P.boss)h=-((1-born)**2)*1.1;
       if(i-m.n>far){const k=cl((i-m.n-far)*.8,0,1);if(k>=1)continue;q.burn=-k}
       if(on||past===1)h-=(s.dip=(s.dip||0)*.82)*.10;
       if(s.kind==='rest'||s.kind==='goal'){edge('terrace',s.kind==='goal'?1:.86,.46);add('terrace',x,i,h,{...q,s:s.kind==='goal'?1.0:.86,z:.46});if(s.kind==='goal'||s.gate){add('skygate',x,i,h,{...q,s:.92,z:1.12});const [a,b]=at(x,i,1.9);light.put(K.RAYS,a,b,ONE*2.4,ONE*2.4,t*.25,0,'#ffe27a',.42,2)}if(s.kind==='rest'){add('camp0',x+.62,i,h,{s:.62,z:.75});const [a,b]=at(x+.62,i,.42);light.put(K.BLAZE,a,b-ONE*.30,ONE*.26,ONE*.40,0,0,'#ff6a1a',1,4);lamp(x+.62,i,.6,2,[1,.6,.25],1.6)}continue}
       if(s.kind==='pad'){add('terrace',x,i,h-.02,{s:.80,z:.30});continue}
       let n='sta'+land+(chance(i,9)>.5?1:0);if(s.kind==='ice'){n='icest';q.tint=[.52,.82,1,.34]}
       if(s.kind==='crack'){n='crackst';if(on&&s.at!=null){const k=cl((m.t-s.at)/mix(1.5,.95,P.D),0,1);jig=k;h-=k*.05;if(Math.random()<.10+k*.5){const [a,b]=at(x+R(.8),i,-.2);E({kind:K.SHARD,x:a,y:b,vx:R(30),g:420,life:.5,s0:3.4,s1:2,rot:R(TAU),spin:R(9),color:'#b08a6a',fade:2})}}if(land>2)q.tint=land===3?[.80,.78,1,.45]:[.62,.54,.78,.5]}
       if(m.fever>0&&past>=0&&past<4){q.hot=.16*(1-past/4)}
       if(!q.tint&&COAT[land])q.tint=COAT[land];q.side=(q.side||0)+(jig?Math.sin(t*70)*.03*jig:0);add(n,x+(jig?Math.sin(t*55+i)*.03*jig:0),i,h,{...q,s:1});edge(n,1);
       if(q.burn)continue;
       if(s.kind==='ice'){const [a,b]=at(x-.2+.5*((t*.35+i*.3)%1),i,.02);light.put(K.GLINT,a,b,ONE*.16,ONE*.16,0,0,'#e8fbff',.9*Math.abs(Math.sin(t*2+i)))}
       if(s.kind==='spring'){const k=s.boing=Math.max(0,(s.boing||0)-o.dt*3);add('springst',x,i,h-.02+k*.16*Math.sin(k*22),{s:.92,blow:0});}
       if(s.kind==='thorn'){const w=m.thorn(s),k=m.up(s)?Math.min(1,(w-1.30)*12):m.soon(s)?.16+.05*Math.sin(t*50):Math.max(0,.12-(w<.1?w:.1)*1.2);add('platest',x,i,h+.02,{s:1.05});if(k>.02)add('spikest',x,i,h-.30+k*.34,{s:1.10,hot:m.up(s)?.10:0,tint:m.up(s)?[1,.42,.62,.35]:undefined});if(m.soon(s)&&!m.up(s)){const [a,b]=at(x,i,.05);light.put(K.RING,a,b,ONE*.46,ONE*.26,0,.2,'#ff4a7a',.6+.4*Math.sin(t*24),1)}}
       if(i%10===0&&i&&!P.boss&&!s.foe)add('milest',x+(m.steps[i-1].x<x?.40:-.40),i,h,{s:.62,yaw:m.steps[i-1].x<x?0:Math.PI,z:.22});
       if(s.item)item(s,x,i,h);
       if(s.foe)foe(s,x,i,h)
     }
   }
   function item(s,x,i,h){
     const [a,b]=at(x,i,h+.46),y=Math.sin(t*3.4+i)*.05;
     if(s.item==='coin'){add('coin',x,i,h+.42+y,{s:.95,yaw:t*3.2+i,hot:.08});return}
     const c={drum:'#ffb03a',heart:'#ff5a8a',shield:'#5ac0ff',wing:'#ff9a3a',puffer:'#7ae8ff',gift:'#c88aff'}[s.item];light.put(K.GLOW,a,b,ONE*.66,ONE*.66,0,0,c,.40);light.put(K.RAYS,a,b,ONE*.72,ONE*.72,t*.5+i,0,c,.42,1);
     if(s.item==='drum'){add('drum',x,i,h+.40+y,{s:1.25,ahead:-.75,yaw:Math.sin(t*2)*.3});light.put(K.FORM,a+ONE*.40,b-ONE*(.34+y*3),ONE*.13,ONE*.13,Math.sin(t*4)*.3,0,'#ff7a2a',1,4.5)}
     else if(s.item==='heart')add('heart',x,i,h+.44+y,{s:.80,yaw:Math.sin(t*2.4)*.7});
     else if(s.item==='shield')add('shieldq',x,i,h+.12+y,{s:.95,yaw:Math.sin(t*2)*.5});
     else if(s.item==='wing')add('phoenix',x,i,h+.46+y,{s:.36,yaw:.4,step:t*13,walk:-1});
     else if(s.item==='gift')add('crate-luck',x,i,h+.06+y*.5,{s:.52,yaw:t*1.2});
     else{light.put(K.BUBBLE,a,b,ONE*.36,ONE*.36,0,0,'#5ad8ff',1,i);light.put(K.BUBBLE,a+ONE*.30,b-ONE*.26,ONE*.12,ONE*.12,0,0,'#8ae8ff',1,i+2);light.put(K.BUBBLE,a-ONE*.28,b-ONE*.30,ONE*.08,ONE*.08,0,0,'#8ae8ff',1,i+4)}
   }
   function foe(s,x,i,h){
     const f=s.foe,[n,z,w]=FOE[f.kind],hit=f.hit>0?f.hit/.15:0,fly=f.kind==='bat'||f.kind==='drake'||f.kind==='fishy'||f.kind==='ghosty',y=fly?.16+Math.sin(t*4+i)*.05:Math.abs(Math.sin(t*3+i))*.05,big=f.max>1?1.22:1;
     add(n,x+hit*.12*(o.hero.dir||1),i,h+y,{s:z*big*(1+hit*.12),yaw:cl((x-o.hero.x)*.5,-.7,.7),step:t*(w<0?15:5)+i,walk:w,hot:hit*.6,ahead:-hit*.3,z:.04,tint:f.max>1&&f.hp<f.max?[1,.4,.3,.25]:undefined});
     if(f.max>1)for(let j=0;j<f.max;j++){const [a,b]=at(x+(j-(f.max-1)/2)*.20,i,h+1.12);light.put(K.FORM,a,b,ONE*.085,ONE*.085,0,0,j<f.hp?'#ff4a6a':'#5a4a6a',1,.5)}
   }
   function rolls(){for(const r of m.rolls){if(r.gone)continue;const i=Math.floor(r.at),f=r.at-i,a=m.steps[i],b=m.steps[i+1];if(!a||!b)continue;const x=mix(a.x,b.x,f),h=Math.abs(Math.sin(f*Math.PI))*.42+.34;add('boulder',x,r.at,h,{s:.80,ahead:t*7,side:t*2,yaw:r.v});const [q,w]=at(x,r.at,h),near=r.at-m.n<4;if(near)light.put(K.RING,q,w,ONE*.52,ONE*.52,0,.2,'#ff5a3a',.45+.35*Math.sin(t*22),1);if(Math.random()<.4)E({kind:K.PUFF,x:q+R(16),y:w+ONE*.3,vy:-10,life:.4,s0:8,s1:9,color:'#f0dcc4',fade:0})}}
   function lord(){
     const l=m.lord;if(!l||l.gone)return;const i=Math.floor(l.i),f=l.i-i,a=m.steps[i],b=m.steps[Math.min(m.steps.length-1,i+1)];if(!a)return;const [n,s,w]=LORD[l.kind],x=mix(a.x,b.x,f),jump=Math.sin(f*Math.PI)*.8,wind=l.act?1-cl(l.at/.7,0,1):0,hit=l.hit>0?l.hit/.5:0,c=['#8ae85a','#ff8a5a','#ffc04a','#c88aff','#ff4a3a'][l.land??P.land],away=l.hp<=0?1:0;
     if(away){l.fall=(l.fall||0)+o.dt;if(l.fall>1.6){l.gone=true;return}}
     const h=jump+(away?l.fall*3.2-l.fall*l.fall*5:0);add(n,x+(hit?Math.sin(t*60)*.05:0)+(away?l.fall*2.2:0),l.i,h,{s:s*(1+wind*.10+hit*.06),yaw:away?t*11:cl((x-o.hero.x)*.25,-.6,.6),step:t*(f?13:4),walk:w,blow:wind?-1.5*wind:0,ahead:hit*.35-wind*.15,hot:hit*.6+(l.angry?.08+.06*Math.sin(t*9):0),tint:l.angry?[1,.2,.15,.16]:undefined,z:.06});
     lamp(x,l.i,1.6,3.2,[1,.86,.7],1.3);const [q,y]=at(x,l.i,h+.55);if(wind){light.put(K.SIGIL,q,y+ONE*.45,ONE*1.15*wind,ONE*.62*wind,t*2,.3,c,.95*wind,2);light.put(K.GLOW,q,y,ONE*1.3*wind,ONE*1.3*wind,0,0,c,.6*wind)}
     if(l.angry&&!away&&Math.random()<.25)form(1,q+R(40),y-ONE*.5,5,'#ff7a3a',{vy:-50})
   }
   function hero(){
     const H=o.hero,x=H.x,i=H.i,h=H.h,fly=m.wing>0||m.auto>0,hot=m.fever>0,blink=m.inv>0&&!fly&&!hot&&m.stun<=0&&Math.sin(t*36)>.3,[px,py]=at(x,i,h+.55),happy=o.glad;
     if(happy)add('dream',x,i,h+Math.abs(Math.sin(t*7))*.35,{s:.60,yaw:Math.sin(t*3)*.4,step:t*13,walk:-.8,z:.03});
     else add('dream',x,i,h,{s:.60*(1+H.pop*.10),yaw:-H.face*1.22+(H.fall?t*9:0),step:H.phase,walk:fly?-1:cl(.25+H.move*.9,0,1),side:-H.face*H.hop*.10,ahead:fly?-.30:-H.lunge*.55-H.hop*.10+(m.stun>0&&!m.done&&m.first&&!H.fall?.35:0),hot:blink?.7:H.flash*.5,z:.03});
     lamp(x,i,1.3,2.2,hot?[1,.5,.15]:[1,.86,.66],hot?3.2:.8);
     if(hot){const k=Math.min(1,m.fever*2);light.put(K.BLAZE,px-H.face*3,py-ONE*1.02,ONE*.36,ONE*.52,-H.face*.16,0,'#ff5a14',k,3);light.put(K.GLOW,px,py,ONE*1.2,ONE*1.2,0,0,'#ff8a2a',.42*k);for(let j=1;j<5;j++){const s=m.steps[m.n-j];if(!s)break;const [a,b]=at(s.x,m.n-j,.08);for(const e of[-.24,.22])light.put(K.BLAZE,a+e*ONE,b-ONE*(.24-j*.03),ONE*(.20-j*.028),ONE*(.32-j*.05),0,0,j%2?'#ff6a1a':'#ff8a1e',k,j+e*9)}if(Math.random()<.5)E({kind:K.MOTE,x:px+R(46),y:py+R(50),vy:-70,life:.6,s0:3.4,s1:.6,color:'#ffb04a',fade:2})}
     if(fly){const k=Math.min(1,m.wing*4);light.put(K.GLOW,px,py,ONE*1.1,ONE*1.1,0,0,'#fff0b0',.4*k);if(Math.random()<.8)form(5,px+R(34),py+20,11+Math.random()*4,Math.random()<.5?'#fff3d0':'#ffd27a',{vy:60,vx:R(40)})}
     if(m.bird){const s=-H.face,k=bird?Math.sin((bird.t-=o.dt)/.5*Math.PI):0;let a=x+s*.85+Math.sin(t*1.7)*.12,b=i,c=h+1.05+Math.sin(t*3)*.10;if(bird){if(bird.t<=0)bird=null;else{a=mix(a,bird.x,k);b=mix(b,bird.i,k);c=mix(c,.7,k)}}add('phoenix',a,b,c,{s:.30,yaw:-H.face*1.15,step:t*17,walk:-1,z:.05});const [q,w]=at(a,b,c);light.put(K.GLOW,q,w,ONE*.40,ONE*.40,0,0,'#ff8a3a',.45);if(Math.random()<.3)E({kind:K.MOTE,x:q,y:w,vy:30,life:.5,s0:2.6,s1:.5,color:'#ffb04a',fade:2})}
     if(m.shield>0){light.put(K.BUBBLE,px,py,ONE*.74,ONE*.80,0,0,'#5ac0ff',1,1);for(let j=1;j<m.shield;j++)light.put(K.FORM,px+Math.cos(t*2+j*2.1)*ONE*.7,py+Math.sin(t*2+j*2.1)*ONE*.3,ONE*.10,ONE*.10,0,0,'#8ad8ff',1,1.5)}
     if(!m.done&&m.first&&m.air<.3&&m.fever<=0){const k=1-m.air/.3;if(Math.random()<k*.4)E({kind:K.PUFF,x:px+H.face*24,y:py-24,vx:H.face*46,vy:-14,life:.5,s0:6,s1:9,color:'#ffffff',fade:0});light.put(K.FORM,px-H.face*26,py-ONE*.62+Math.sin(t*10)*2,ONE*.10,ONE*.13,Math.PI,0,'#6ac8ff',k,.5)}
   }
   function drift(){
     // petals, foam, sand, stardust, embers
     if((leaf-=o.dt)<=0){leaf=P.land===4?.10:.16;const x=R(WW+1)*ONE,up=P.land===4;E({kind:up||P.land===3?K.MOTE:K.FORM,x,y:(up?LO:-HI*UP-.4)*ONE,vx:20+R(40),vy:(up?-1:1)*(60+Math.random()*60),life:6,s0:up?3:P.land===3?2.8:8,s1:up?1.4:P.land===3?2.2:7,rot:R(TAU),spin:R(3),color:A.leaf[Math.floor(Math.random()*3)],a:.85,seed:3.5,fade:3})}
   }
   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,at,PITCH,spot:(x,i,h=0)=>[x*ONE,-(i*UP+h*CP)*ONE],
     // from outside, places are given in the world
     pop:(x,y,...q)=>pop(x-ax,y-ay,...q),form:(w,x,y,...q)=>form(w,x-ax,y-ay,...q),dust:(x,y,...q)=>dust(x-ax,y-ay,...q),ring:(x,y,...q)=>ring(x-ax,y-ay,...q),
     fell(e){const s=m.steps[e.i],f=FOE[e.kind],[x,y]=at(s.x,e.i,.4);dead.push({n:f[0],s:f[1],x:s.x,i:e.i,vx:(o.hero.dir||1)*(1.8+Math.random()),vh:4.4,t:0});pop(x,y,ONE*(e.by==='fire'?.60:.52),e.by==='fire'?'#ff7a2a':'#ffc04a',8);if(e.by==='fire')ring(x,y,ONE*.8,'#ff9a4a')},
     bolt(a,b){const A0=m.steps[a],B=m.steps[b];if(!A0||!B)return;const [x,y]=at(A0.x,a,.5),[p,q]=at(B.x,b,.5);E({kind:K.BOLT,x:(x+p)/2,y:(y+q)/2,s0:16,s1:12,long:hyp(p-x,q-y)/30,rot:Math.atan2(q-y,p-x)+Math.PI/2,life:.24,color:'#a8d0ff',fade:0,lamp:60})},
     peck(i){const s=m.steps[i];if(s)bird={i,x:s.x,t:.5}},
     // the blow of a drum flies up to the chief as a ribbon of fire
     beat(x0,i0,x1,i1){const [a,b]=at(x0,i0,.5),[c,d]=at(x1,i1,.6);E({kind:K.WAVE,x:a,y:b,s0:ONE*.6,s1:ONE*1.3,long:.7,life:.45,color:'#ffc04a',fade:1});for(let j=0;j<7;j++){const k=j/6;E({kind:K.COMET,x:mix(a,c,k*.3)+R(20),y:mix(b,d,k*.3)+R(20),vx:(c-a)*2.6,vy:(d-b)*2.6,life:.30+k*.06,s0:9,s1:5,long:4,way:true,color:j%2?'#ff7a2a':'#ffd46a',fade:1})}},
     tick(dt){t+=dt;air.tick(dt);for(const q of dead)q.t+=dt},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;X=S.x;I=S.i;U=S.u;ax=X*ONE;ay=-I*UP*ONE;WW=w/S.u;HI=S.oy/(S.u*UP);LO=(h-S.oy)/S.u;
       A=LAND[landAt(I)];B=LAND[(landAt(I)+1)%5];const k=height();mixed=P.run?cl((k-.88)/.12,0,1):0;const D={},j2=(n,v)=>mixed?(Array.isArray(v)?blend(v,B.from[n],mixed):mix(v,B.from[n],mixed)):v,a=A.from,b=A.to;for(const n of['top','hor','puff','orb'])D[n]=j2(n,blend(a[n],b[n],k));D.disc=j2('disc',blend(a.disc,b.disc,k));D.clouds=j2('clouds',mix(a.clouds,b.clouds,k));D.stars=j2('stars',mix(a.stars,b.stars,k));{const far=blend(D.top,D.hor,.62);D.puff=blend(D.puff,far,.42);D.clouds*=.78}D.low=1.12;D.rise=I*.0085+t*.0006;
       const lit=n=>{const v=blend(A.lamp[0][n],A.lamp[1][n],k);return mixed?blend(v,B.lamp[0][n],mixed):v},sun=mixed?blend(A.way,B.way,mixed):A.way;
       F.clear();F.begin({pitch:PITCH,yaw:0,u,at:[0,0],x:ox,y:oy,w,h,range:60});c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       isles(D.hor);foot();stairs();rolls();lord();
       for(let i=dead.length-1;i>=0;i--){const q=dead[i];if(q.t>1){dead.splice(i,1);continue}add(q.n,q.x+q.vx*q.t,q.i,.2+q.vh*q.t-6.5*q.t*q.t,{s:q.s*(1-q.t*.3),yaw:q.t*12,ahead:q.t*9,burn:-Math.max(.001,(q.t-.45)*1.8),hot:.4*(1-q.t)})}
       hero();drift();
       if(m.fog&&!m.done){const tint='#'+D.hor.map(v=>Math.round(mix(v,1,.45)*255).toString(16).padStart(2,'0')).join('');for(let j=0;j<9;j++){const y=(7.4+Math.floor(j/3)*2.2)*UP,x=((j%3)-1)*WW*.36+Math.sin(t*.5+j*2)*.5;light.put(K.GLOW,x*ONE,-y*ONE,ONE*WW*.42,ONE*2.3,0,0,tint,.62)}}
       top.save();top.translate(-ax,-ay);air.draw(top);fx.draw(top);top.restore();
       light.show(F.draw(...light.wide,t,{kind:-1,hi:[0,0,0],lo:[0,0,0],low:-99,mild:1,sun,sunCol:lit('sun'),skyCol:lit('air'),lowCol:lit('low'),fog:lin('#ffffff'),fogs:[90,.001,-99,0],sky:D.hor,dome:D,box:{x:0,mid:1.2,wide:Math.min(9,WW*.5+1.4),long:Math.min(10,HI*.62+2)}},!S.poor));return true
     },
     mood:f=>({amb:[1.10+f*.35,1.09+f*.30,1.08+f*.2],curve:0,edge:P.land===4?.16:.04,glow:.55,sat:1.14})
   }
 }
 return Object.freeze({create,FILES,UP,ONE,LAND,FOE})
})();
