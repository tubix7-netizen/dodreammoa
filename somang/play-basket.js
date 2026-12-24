// How 데굴데굴 둥지 looks on a graphics card: a woven nest with a pale straw
// back, so that everyone in it stands out, on an islet in the painted sky.
// Every friend is a ball shaped in three dimensions (play-field.js) that
// rolls, dents and pops like dough. The rules are in play-nest.js.
globalThis.PlayBasket=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/quest3d.bin?v=fluff1','art/snow3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/nest3d.bin?v=ns1','art/leap3d.bin?v=jp1'],TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 const PITCH=.20,SP=Math.sin(PITCH),CP=Math.cos(PITCH),ONE=60,MID=4.2,blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
 const COL=['#ff5a5a','#ffd23a','#6ad86a','#ffa8c8','#ffb05a','#ff8a3a','#5ab8ff','#ffe6c8','#b8b8e8','#e0985a','#ffe27a'],MODEL={stone:'ballst',gift:'ballgift',bomb:'ballbomb',star:'ballstar',curse:'ballcurse'},GLOW=['#ffd84a','#ff9a5a','#ffb84a','#8ab8ff','#ff5a3a'];
 const LORD={owl:['owl',.62,.8],crab:['crab',.92,1.2],golem:['golem',.46,.8],thunder:['thunder',.70,-.8],king:['king',.46,.7]};
 function create(o){
   const {m,P,light,fx,wall}=o,LAND=globalThis.PlayStairway?.LAND;let F=LAND&&globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const K=light.KIND,air=light.air(460),R=(n=1)=>(Math.random()-.5)*n;let t=0,WW=9,HI=8,LO=6,leaf=0,A=LAND[P.land],day=0,glee=0;
   const chance=(i,k)=>{const v=Math.sin(i*127.1+k*74.7+P.level)*43758.5453;return v-Math.floor(v)};
   const at=(x,y,z=0)=>[x*ONE,-((y-MID)*CP+z*SP)*ONE],add=(n,x,y,z,q={})=>F.add(n,x,y-MID,z,q),lamp=(x,y,r,c,a)=>F.lamp(x,y-MID,-.9,r,c,a),E=q=>air.emit(q);
   const form=(what,x,y,z,col,q={})=>E({kind:K.FORM,x,y,s0:z,s1:z*.3,life:.7+Math.random()*.4,rot:R(TAU),spin:R(6),color:col,seed:what+.5,fade:2.5,...q});
   const sparks=(x,y,r,c,n)=>{for(let i=0;i<n;i++){const e=Math.random()*TAU,v=r*(2.6+Math.random()*3.6);E({kind:K.COMET,x:x+Math.cos(e)*r*.6,y:y+Math.sin(e)*r*.6,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.3+Math.random()*.2,s0:Math.min(9,r*.10),s1:2,long:3.2,way:true,color:i%2?c:'#fff4d0',fade:3})}};
   const pop=(x,y,r,c,n=6)=>{E({kind:K.POP,x,y,s0:r,s1:r,life:.32,rot:R(TAU),color:c,seed:2+Math.random()*3,fade:0});sparks(x,y,r,c,n)};
   const dust=(x,y,r,c='#ffffff',n=6)=>{for(let i=0;i<n;i++){const s=i<n/2?-1:1,k=.5+Math.random()*.7;E({kind:K.PUFF,x:x+s*r*.5,y:y-r*.08,vx:s*r*3.4*k,vy:-r*(.3+Math.random()*.7),drag:4.5,life:.30+Math.random()*.16,s0:r*.20,s1:r*.27,color:c,a:.95,fade:0})}};
   const ring=(x,y,r,c,flat=1)=>E({kind:K.RING,x,y,s0:r*.3,s1:r,long:flat,life:.42,color:c,fade:1});
   const puffs=(x,y,r,c,n=7)=>{for(let i=0;i<n;i++){const a=i/n*TAU+R(.6),v=r*(1.4+Math.random());E({kind:K.PUFF,x:x+Math.cos(a)*r*.5,y:y+Math.sin(a)*r*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:4,life:.34+Math.random()*.2,s0:r*.34,s1:r*.42,color:i%3?'#ffffff':c,a:.95,fade:0})}};
   const shards=(x,y,r,c,n=9)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=160+Math.random()*260;E({kind:K.SHARD,x:x+R(r),y:y+R(r),vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,g:760,life:.6+Math.random()*.25,s0:r*.24,s1:r*.12,rot:R(TAU),spin:R(12),color:Array.isArray(c)?c[i%c.length]:c,fade:2})}};

   function isles(D){
     const haze=[...D.hor,.44],L=o.landNow();
     for(let j=0;j<9;j++){const side=j%2?1:-1,x=side*(1.3+chance(j,1)*Math.max(2.8,WW*.44)),v=-LO+1.2+j*(LO+HI-1)/8+Math.sin(t*.5+j)*.10,Z=9+chance(j,2)*3,H=(v-Z*SP)/CP+MID,s=1+chance(j,3)*.7,a=chance(j,4)*TAU,props=LAND[L].props,q=props[Math.floor(chance(j,7)*props.length)],p=q[0]==='ember'?'spire':q[0];
       if(Math.abs(x)>WW*.5+2.4)continue;if(q[0]==='ship'){add('ship',x,H,Z,{s:1.1,yaw:a,tint:haze});continue}
       add('step'+L+(j&1),x,H,Z,{s:s*1.5,yaw:a,tint:haze});add(p,x,H,Z,{s:q[1]*(.85+s*.25),yaw:a,tint:haze})}
   }
   function ground(){
     const L=o.landNow(),l=LAND[L].props;add('step'+L+'0',0,-.62,1.2,{s:7.6,yaw:.35});add('step'+L+'1',4.8,-1.0,1.5,{s:5.2,yaw:1.9});add('step'+L+'1',-4.9,-1.0,1.4,{s:5.2,yaw:.9});
     if(WW>10)l.forEach(([n,s],i)=>{if(n==='ship'||n==='ember')return;const [a,b,c]=[[-5.9,2.3,-.95],[5.8,2.2,-.95],[-7.4,1.2,-1.0],[7.5,1.4,-1.0]][i];add(n,a,c,b,{s:s*1.35,yaw:i*2})})
   }
   function nest(){
     const X=wall+.30,j=m.jolt>0?Math.sin(m.jolt*46)*.10*m.jolt/.55:0,tone=o.landNow()===4?[1,.62,.52,.20]:undefined;add('nestk',j,4.10,2.35,{s:1,tint:tone});
     for(let i=0;i<6;i++)for(const s of[-1,1])add('nestw',s*X+j,.55+i*1.46,.10,{s:1.32,yaw:s>0?0:Math.PI*0});
     for(let i=0;i<7;i++)add('nestb',(i-3)*1.13*(wall/3.5)+j,-.30,.06,{s:1.24});
     for(const s of[-1,1]){add('nestt',s*X+j,8.62,.05,{s:1.06,side:-s*.10});add('nestc',s*(X-.02)+j,-.26,-.22,{s:1.12})}
     // two neighbours cheer from the sides
     if(!o.poor()){const hop=glee>0?Math.abs(Math.sin(t*9))*.34:0;add(P.level%2?'rabbit':'chick',-wall-.52,-.86+hop,-1.2,{s:.56,yaw:-.35+Math.sin(t*1.3)*.15,step:t*8,walk:glee>0?1:.1});add(P.level%3?'bear':'fox',wall+.52,-.86+hop*.9,-1.2,{s:.56,yaw:.35+Math.sin(t*1.1+2)*.15,step:t*8+1,walk:glee>0?1:.1})}
   }
   const wrap=a=>a-TAU*Math.round(a/TAU);
   function balls(dt){
     const s0=m.now?.kind==='pet'?m.now.t:-1;
     for(const b of m.L){
       const [px,py]=at(b.x,b.y),r=b.r*ONE,v=hyp(b.vx,b.vy);
       // whoever has come to rest looks at us again
       b.fix=(b.fix||0);if(v<.8)b.fix+=wrap(-(b.a+b.fix))*Math.min(1,dt*(b.kind==='stone'?.7:2.2));const a=b.a+b.fix,hug=b.mate?Math.min(1,b.hug):0,swell=1+b.pop*.20*Math.sin(b.pop*9)+hug*.05,dent=(b.dent||0)*.20,warn=b.over>.2&&!m.done,q={s:2*b.r*swell,side:o.spin*a,tall:1-dent+(b.fuse!=null?Math.sin(t*40)*.06:0)};
       if(b.kind==='pet'){
         if(b.ice)q.tint=[.62,.86,1,.55];else if(warn)q.tint=[1,.25,.25,.20+.20*Math.sin(t*14)];if(hug)q.hot=hug*.5;else if(b.pop>.5)q.hot=(b.pop-.5)*.9;
         add('ball'+b.t,b.x,b.y,0,q);
         if(b.ice){add('ballice',b.x,b.y,-b.r*.35,{s:2.16*b.r,side:b.id*1.3,hot:b.ice>1?0:.04});light.put(K.GLINT,px-r*.4,py-r*.5,r*.35,r*.35,t,0,'#ffffff',.6+.4*Math.sin(t*3+b.id));if(b.ice>1)light.put(K.RING,px,py,r*1.12,r*1.12,0,.10,'#e8faff',.8,1)}
         if(b.bub){light.put(K.BUBBLE,px,py,r*1.30,r*1.30,Math.sin(t+b.id)*.1,0,'#bff0ff',.95,b.id)}
         if(b.t>=8){light.put(K.GLOW,px,py,r*1.35,r*1.35,0,0,COL[b.t],.22);if(b.t===10)light.put(K.RAYS,px,py,r*1.7,r*1.7,t*.3,0,'#ffe27a',.5,2)}
         if(s0===b.t&&m.free(b)&&!m.done)light.put(K.GLOW,px,py,r*1.22,r*1.22,0,0,'#fff6c0',.16+.10*Math.sin(t*5));
       }else{
         const n=MODEL[b.kind];if(b.kind==='stone'&&b.hp>1)q.tint=[.40,.36,.66,.55];if(b.kind==='star')q.side=o.spin*a+t*3;if(b.kind==='gift'||b.kind==='star'||b.kind==='bomb')q.s=1.04;
         add(n,b.x,b.y,0,q);
         if(b.kind==='star'){light.put(K.RAYS,px,py,r*2.2,r*2.2,t*.8,0,'#ffe27a',.65,2);light.put(K.GLOW,px,py,r*1.9,r*1.9,0,0,'#ffc83a',.5)}
         if(b.kind==='bomb'){light.put(K.BLAZE,px+r*.3,py-r*1.25,r*.30,r*.45,0,0,'#ff7a1a',1,3);if(b.fuse!=null)light.put(K.GLOW,px,py,r*2,r*2,0,0,'#ff5a1a',.7)}
         if(b.kind==='gift')light.put(K.GLOW,px,py,r*1.5,r*1.5,0,0,'#d09aff',.35+.15*Math.sin(t*4));
         if(b.kind==='curse'){const k=cl(1-b.n/12,0,1);light.put(K.GLOW,px,py,r*1.6,r*1.6,0,0,b.n<4?'#ff3a6a':'#a04aff',.35+.3*k*Math.sin(t*(4+k*12)))}
       }
     }
   }
   function dream(){
     const H=o.hand,q=m.now,x=H.x,y=o.HAND+(H.up||0);
     if(q){const r=m.rad(q),n=q.kind==='pet'?'ball'+q.t:MODEL[q.kind],k=1-.35*H.grow,[px,py]=at(x,y-r);add(n,x-H.lean*.12,y-r,0,{s:2*r*k,side:-H.lean*.5,tall:1+Math.sin(t*5)*.03});if(q.kind==='star'){light.put(K.RAYS,px,py,ONE*1.1,ONE*1.1,t*.8,0,'#ffe27a',.6,2)}if(q.kind==='bomb')light.put(K.BLAZE,px+r*18,py-r*ONE*1.25,r*18,r*27,0,0,'#ff7a1a',1,3)}
     const glad=o.glad;add('dream',x,y-.04+Math.sin(t*4)*.05+(glad?Math.abs(Math.sin(t*7))*.3:0),.12,{s:.62,yaw:-H.lean*1.2+(glad?Math.sin(t*3)*.4:0),walk:-1,step:t*(q?17:12),side:-H.lean*.30,ahead:q?.06:-.04,tall:1+H.pop*.16+Math.sin(t*6)*.012});
     lamp(x,y+.9,2.6,[1,.9,.72],1)
   }
   function lord(dt){
     const l=m.lord;if(!l||l.gone)return;const [n,s0,w]=LORD[l.kind],s=s0*1.25,away=l.hp<=0;if(away){l.fall=(l.fall||0)+dt;if(l.fall>1.8){l.gone=true;return}}
     const wind=l.act?1-cl(l.at/1.15,0,1):0,hit=o.lordHit(),x=l.x+(hit>.1?Math.sin(t*60)*.05:0)+(away?l.fall*2:0),y=o.LORD+Math.sin(t*2)*.06+(away?l.fall*3-l.fall*l.fall*7:0),c=GLOW[P.land],[px,py]=at(x,y+.8);
     if(!away)add('cloudq',l.x,o.LORD-.02,.15,{s:.90,tint:l.angry?[.8,.3,.4,.4]:[.72,.66,.96,.35]});
     add(n,x,y,.05,{s:s*(1+hit*.08),tall:1-wind*.18+hit*.12+Math.sin(t*3)*.015,yaw:away?t*11:cl((x-o.hand.x)*.16,-.6,.6),step:t*5,walk:w,blow:wind?-1.4*wind:0,ahead:hit*.35-wind*.12,hot:hit*.6+(l.angry?.08+.06*Math.sin(t*9):0),tint:l.angry?[1,.2,.15,.16]:undefined});lamp(x,y+1.4,3,[1,.86,.7],1.2);
     if(wind){light.put(K.SIGIL,px,py+ONE*.55,ONE*1.1*wind,ONE*.36*wind,t*2,.3,c,.95*wind,2);light.put(K.GLOW,px,py,ONE*1.3*wind,ONE*1.3*wind,0,0,c,.6*wind);const k={stone:'ballst',ice:'ballice',curse:'ballcurse'}[l.act];if(k)add(k,x,y+2.05+wind*.15,0,{s:.9*wind,side:t*2});else if(l.act==='bubble')light.put(K.BUBBLE,px,py-ONE*1.2,ONE*.5*wind,ONE*.5*wind,0,0,'#bff0ff',1,1)}
     if(l.angry&&!away&&Math.random()<.2)form(1,px+R(50),py-ONE*.5,5,'#ff7a3a',{vy:-50})
   }
   function drift(dt){
     if(m.gust&&Math.abs(m.gust)>.6&&Math.random()<.4){const s=Math.sign(m.gust),[q,p]=at(-s*(WW*.5),Math.random()*9);E({kind:K.COMET,x:q,y:p,vx:s*(460+Math.random()*220),vy:R(30),life:1,s0:3.2,s1:2,long:12,way:true,color:'#fff4d8',a:.8,fade:2})}
     if((leaf-=dt)<=0){leaf=P.land===4?.13:.24;const L=o.landNow(),up=L===4;E({kind:up||L===3?K.MOTE:K.FORM,x:R(WW+1)*ONE,y:(up?LO:-HI-.4)*ONE,vx:20+R(40)+(m.gust||0)*22,vy:(up?-1:1)*(50+Math.random()*60),life:8,s0:up?3:L===3?2.8:8,s1:up?1.4:L===3?2.2:7,rot:R(TAU),spin:R(3),color:LAND[L].leaf[Math.floor(Math.random()*3)],a:.85,seed:3.5,fade:3})}
   }
   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,at,COL,pop,form,dust,ring,puffs,shards,sparks,cheer(s=.9){glee=Math.max(glee,s)},
     // two become one: a flash, a ring, petals of their own colour
     merge(x,y,t,chain){const r=(.32+t*.17)*ONE,c=COL[t],n=6+t+Math.min(8,chain*2);E({kind:K.GLOW,x,y,s0:r*1.5,s1:r*2.4,life:.26,color:'#fff6d8',fade:1,a:.9});pop(x,y,r*1.15,c,n);ring(x,y,r*(2.0+t*.05),c);if(t>4)ring(x,y,r*1.5,'#ffffff');for(let i=0;i<Math.min(9,3+t);i++){const a=Math.random()*TAU;form(t>6?1:i%2?0:1,x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.7,6+t*.7,i%3?c:'#fff6c0',{vx:Math.cos(a)*(90+t*14),vy:Math.sin(a)*(90+t*14)-70,g:190,life:.8+Math.random()*.3})}
       if(chain>2)for(let i=0;i<chain;i++){const a=i/chain*TAU+t;E({kind:K.RIBBON,x,y,vx:Math.cos(a)*260,vy:Math.sin(a)*260-60,drag:2.4,life:.7,s0:r*.24,s1:r*.10,long:3,way:true,color:['#ff7ab0','#ffd84a','#7ae0ff','#a0f08a'][i%4],fade:2})}},
     blast(x,y){const r=ONE*1.75;E({kind:K.GLOW,x,y,s0:r*1.2,s1:r*1.7,life:.3,color:'#ffd08a',fade:1});E({kind:K.POP,x,y,s0:r,s1:r*1.05,life:.4,color:'#ff7a2a',seed:4,fade:0});ring(x,y,r*1.5,'#ffb04a');for(let i=0;i<14;i++){const a=i/14*TAU+R(.3),v=r*(1.6+Math.random()*1.4);E({kind:K.PUFF,x:x+Math.cos(a)*r*.3,y:y+Math.sin(a)*r*.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:4,life:.45+Math.random()*.3,s0:r*.24,s1:r*.34,color:['#ff6a2a','#ffb84a','#fff0d0'][i%3],fade:0})}sparks(x,y,r*.7,'#ffb03a',14)},
     // the joy of a hug flies up to the chief
     fly(x0,y0,x1,y1,n){const [a,b]=at(x0,y0),[c,d]=at(x1,y1);for(let j=0;j<n;j++){const k=j/n;E({kind:K.COMET,x:a+R(26),y:b+R(26),vx:(c-a)*2.9,vy:(d-b)*2.9,life:.33+k*.05,s0:9,s1:6,long:4,way:true,color:j%2?'#ffd46a':'#fff6d0',fade:.6,lamp:j?0:60})}},
     tick(dt){t+=dt;air.tick(dt);glee=Math.max(0,glee-dt)},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;WW=w/S.u;HI=S.oy/S.u/CP;LO=(h-S.oy)/S.u/CP;
       const L=o.landNow();A=LAND[L];const k=day=o.day(),D={},a=A.from,b=A.to;
       for(const n of['top','hor','puff','orb','disc'])D[n]=blend(a[n],b[n],k);for(const n of['clouds','stars'])D[n]=mix(a[n],b[n],k);D.puff=blend(D.puff,blend(D.top,D.hor,.62),.45);D.clouds*=.8;D.low=1.12;D.rise=t*.0006;
       const lit=n=>blend(A.lamp[0][n],A.lamp[1][n],k);
       F.clear();F.begin({pitch:PITCH,yaw:0,u,at:[0,0],x:ox,y:oy,w,h,range:60});c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       isles(D);ground();nest();balls(S.dt);lord(S.dt);dream();drift(S.dt);
       top.save();o.line(top);air.draw(top);fx.draw(top);top.restore();
       light.show(F.draw(...light.wide,t,{kind:-1,hi:[0,0,0],lo:[0,0,0],low:-99,mild:1,sun:A.way,sunCol:lit('sun'),skyCol:lit('air').map(v=>v*1.06),lowCol:lit('low'),fog:[1,1,1],fogs:[90,.001,-99,0],sky:D.hor,dome:D,box:{x:0,mid:.4,wide:5.6,long:6.8}},!S.poor));return true
     },
     mood:f=>({amb:[1.10+f*.35,1.09+f*.30,1.08+f*.2],curve:0,edge:P.land===4?.12:.03,glow:.5,sat:1.12})
   }
 }
 return Object.freeze({create,FILES,ONE,CP,MID,COL})
})();
