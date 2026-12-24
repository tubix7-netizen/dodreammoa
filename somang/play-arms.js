// How the attacks of 성문을 지켜라 look, drawn with the light of play-light.js.
// Every weapon has a shape and a pair of colours of its own, all of the same
// brightness; none of them dyes the road. What strikes opens like a flower.
//   const A=PlayArms.create({light,K,air,m,at,deep,war,calm})
//   A.shot(s,p,u,y,hot,a) A.ray(a,b) A.bolt(pts,k,seed) A.hit(x,y,r,arm) A.burst(x,y,u,r,arm) A.fall(f,k)
globalThis.PlayArms=(()=>{
 'use strict';
 // main, second, light on the ground
 const TONE={
  fire:['#ff8f45','#ffcf5e'],fan:['#ff7f70','#ffb884'],ball:['#ff8440','#ffd257'],bolt:['#ffd656','#a98cff'],
  beam:['#f59ad8','#9fc4ff'],snow:['#82c8fb','#cabcff'],drum:['#ffb553','#ff8f98'],star:['#ffd45c','#8fd6ff'],
  love:['#ff86b4','#ffc2a6'],wind:['#6fdcb6','#d2ec86'],bird:['#ff984e','#ff6f86'],none:['#8fc6ff','#d6ecff']
 };
 const HEART=0,STAR=1,FLAKE=2,LEAF=3,NOTE=4,FEATHER=5;
 const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
 // Each weapon lights the ground with the same small warm pool, only a hint of its own colour.
 const POOL=Object.fromEntries(Object.entries(TONE).map(([k,[c]])=>{let q=lin(c);const y=q[0]*.3+q[1]*.59+q[2]*.11;q=q.map(v=>v/y*.42*.55+.42*.45);return[k,q]}));
 const R=(a=1)=>(Math.random()-.5)*a,TAU=Math.PI*2;
 function create({light:g,K,air,m,at,war,deep}){
   let t=0;
   const pool=(s,arm,r=1.15,k=1)=>{if(deep())war.lampAt(s.x,.40,s.z,r,null,k,POOL[arm]);else{const p=at(s.x,s.z);g.lamp(p.x,p.y,p.u*r*.6,TONE[arm][0],.35*k,.5)}};
   const form=(what,x,y,z,rot,col,a=1)=>g.put(K.FORM,x,y,z,z,rot,0,col,a,what+.5);
   // Little shapes left behind on the way.
   const leave=(what,x,y,z,col,o={})=>air.emit({kind:K.FORM,x,y,s0:z,s1:z*.25,life:.45+Math.random()*.35,rot:R(TAU),spin:R(7),color:col,seed:what+.5,a:1,fade:2.5,...o});
   const dust=(x,y,z,u,col,o={})=>air.emit({kind:K.MOTE,x:x+R(z),y:y+R(z),vx:R(u*.5),vy:u*(.1+Math.random()*.5),life:.32+Math.random()*.3,s0:u*.026,s1:u*.006,color:col,fade:2,a:.9,...o});
   // Two ribbons of light, one behind the other: the body of most shots.
   const comet=(x,y,w,h,way,a,b,seed,al=1)=>{const X=x-Math.sin(way)*h*.72,Y=y+Math.cos(way)*h*.72;g.put(K.COMET,X-Math.sin(way)*h*.18,Y+Math.cos(way)*h*.18,w*1.28,h*1.12,way,0,b,.62*al,seed+3);g.put(K.COMET,X,Y,w,h,way,0,a,al,seed)};
   const halo=(x,y,r,c)=>g.put(K.GLOW,x,y,r,r,0,0,c,.42);
   // a flame that starts here and flows out the other way from where it points
   const plume=(x,y,w,h,way,c,seed)=>g.put(K.COMET,x-Math.sin(way)*h,y+Math.cos(way)*h,w,h,way,0,c,.96,seed);
   const SHOT={
     fire(s,p,u,y,z,way,[a,b],id){halo(p.x,y,u*.30*z,a);comet(p.x,y,u*.125*z,u*.25*z,way,a,b,id);if(Math.random()<.35)dust(p.x,y+u*.1,u*.1,u,b)},
     fan(s,p,u,y,z,way,[a,b],id){halo(p.x,y,u*.24*z,a);comet(p.x,y,u*.095*z,u*.20*z,way,a,b,id);if(Math.random()<.22)dust(p.x,y+u*.1,u*.08,u,b)},
     ball(s,p,u,y,z,way,[a,b],id){const w=u*.24*z;halo(p.x,y,w*2.3,a);comet(p.x,y,w,w*1.45,way,a,b,id);g.put(K.FIREBALL,p.x-Math.sin(way)*w*.7,y+Math.cos(way)*w*.7,w*.72,w*1.1,way,0,a,.85,id);for(let i=0;i<3;i++){const e=t*7+i*2.09+id;g.put(K.COMET,p.x+Math.cos(e)*w*1.05,y+Math.sin(e)*w*.9,w*.20,w*.42,e+Math.PI,0,b,.95,id+i)}if(Math.random()<.7)dust(p.x,y+w,w,u,b,{s0:u*.036})},
     snow(s,p,u,y,z,way,[a,b],id){const w=u*.14*z;halo(p.x,y,w*1.9,a);g.put(K.COMET,p.x-Math.sin(way)*w*1.5,y+Math.cos(way)*w*1.5,w*.62,w*1.7,way,0,b,.55,id);form(FLAKE,p.x,y,w,t*3+id,a);if(Math.random()<.34)leave(FLAKE,p.x+R(w),y+w,w*.42,Math.random()<.5?a:b,{vx:R(u*.4),vy:u*.25,g:u*.5})},
     star(s,p,u,y,z,way,[a,b],id){const w=u*.22*z;halo(p.x,y,w*1.8,a);for(let i=1;i<4;i++)form(STAR,p.x,y+(s.back?-1:1)*i*w*.55,w*(1-i*.18),t*13-i*.5,i%2?b:a,.34-i*.07);form(STAR,p.x,y,w,t*13,a);if(Math.random()<.5)leave(STAR,p.x+R(w*1.4),y+R(w),w*.30,Math.random()<.6?a:b,{vx:R(u*.6),vy:u*.2})},
     love(s,p,u,y,z,way,[a,b],id){const w=u*.165*z*(1+.10*Math.sin(t*14+id));halo(p.x,y,w*1.9,a);g.put(K.COMET,p.x-Math.sin(way)*w*1.5,y+Math.cos(way)*w*1.5,w*.60,w*1.75,way,0,b,.62,id);form(HEART,p.x,y,w,Math.sin(t*6+id)*.22+way*.5,a);if(Math.random()<.28)leave(HEART,p.x+R(w),y+w,w*.36,Math.random()<.6?a:b,{vx:R(u*.3),vy:-u*.15,rot:R(.8),spin:R(2)})},
     wind(s,p,u,y,z,way,[a,b],id){const w=u*.52*z;g.put(K.GLOW,p.x,p.y,w*.8,w*.26,0,0,a,.30);g.put(K.SWIRL,p.x,p.y-w*.92,w*.78,w,0,0,a,1,id);g.put(K.SWIRL,p.x,p.y-w*.80,w*.46,w*.80,0,0,b,.55,id+2);for(let i=0;i<4;i++){const e=t*6+i*1.57+id,h=.2+i*.22,q=w*(.22+h*.55);form(LEAF,p.x+Math.cos(e)*q,p.y-w*2*h+Math.sin(e)*q*.28,w*(Math.sin(e)>0?.135:.10),e*1.7+i,i%2?b:a,Math.sin(e)>-.2?1:.55)}},
     drum(s,p,u,y,z,way,[a,b],id){const k=Math.max(0,1-s.z/9),q=u*.74;g.put(K.WAVE,p.x,p.y-u*.06,q,u*.44,0,0,a,.80+.20*k,id);if(Math.random()<.45)leave(NOTE,p.x+R(q*1.7),p.y-u*.1,u*.095,Math.random()<.5?a:b,{vx:R(u*.3),vy:-u*(.8+Math.random()*.6),rot:R(.5),spin:R(1.4),life:.6})},
     bird(s,p,u,y,z,way,[a,b],id){
       // wide wings of three flames each, a long tail that parts, and the bird itself
       const w=u*.46*z,flap=Math.sin(t*12),y0=y-u*.10;halo(p.x,y0,w*2.0,a);
       for(const [e,l,c] of[[-.26,.95,b],[.26,.95,b],[0,1.2,a]])plume(p.x+e*w*.5,y0+w*.35,w*.17,w*.62*l,-e*.9+Math.sin(t*5+e*9)*.08,c,id+e);
       for(const e of[-1,1])for(let i=2;i>=0;i--)plume(p.x+e*w*.16,y0+w*(.02+i*.10),w*(.26-i*.03),w*(.62-i*.11),-e*(1.75-i*.42+flap*.26),i===1?b:i?'#ffd46a':a,id+i+e);
       if(deep())war.missile('phoenix',s.x,s.z,{s:.56*z,h:.46,step:t*12,walk:-1,ahead:-.55});else form(FEATHER,p.x,y0,w*.5,0,a);if(Math.random()<.6)leave(FEATHER,p.x+R(w*1.4),y0+w*.4,u*.085,Math.random()<.5?a:'#ffd46a',{vx:R(u*.6),vy:u*.4,g:u*.4,life:.7})}
   };
   const A={
     TONE,tick(dt){t=(t+dt)%600},
     shot(s,p,u,y,hot,al){
       const q=at(s.x+(s.vx||0)*.15,s.z+(s.vz||1)*.05),way=Math.atan2(q.x-p.x,Math.max(.01,p.y-q.y))*(s.vz<0?-1:1)*.9;
       if(!s.arm){const z=u*.115*hot;g.put(K.COMET,p.x,y+z*.6,u*.040*hot,z,way,0,s.hot?'#5fe0c0':TONE.none[0],al,s.x*3);return}
       const id=s.id_??=Math.random()*9,z=(1+m.lv*.10)*(s.hot?1.12:1);pool(s,s.arm,1.05+m.lv*.05,s.arm==='fan'||s.arm==='snow'?.55:.85);SHOT[s.arm]?.(s,p,u,y,z,way,TONE[s.arm],id)
     },
     // The rainbow from Dream's little fire to whatever stands in its way.
     ray(a,b,end){
       const y0=a.y-a.u*.36,y1=b.y-b.u*.2,w=a.u*(.115+m.lv*.018)*(1+.05*Math.sin(t*34)),h=(y0-y1)/2,mx=(a.x+b.x)/2,my=(y0+y1)/2,tilt=Math.atan2(b.x-a.x,y0-y1);
       g.put(K.GLOW,mx,my,w*2.6,h*1.05,tilt,0,'#f0b8ff',.32);g.put(K.RIBBON,mx,my,w,h*1.03,tilt,0,'#ffffff',1,1);
       if(deep())for(let i=0;i<4;i++)war.lampAt(m.x,.4,.6+(m.beam-.6)*(i+.5)/4,1.05,null,.8,POOL.beam);
       g.put(K.POP,a.x,y0,w*1.9,w*1.9,t*2,.30+.10*Math.sin(t*20),'#ffc0e4',.9,3.2);
       for(let i=0;i<2;i++)if(Math.random()<.5){const k=Math.random();leave(STAR,a.x+(b.x-a.x)*k+R(w*2.4),y0+(y1-y0)*k,a.u*.05,['#ff9cc0','#ffd76a','#9fe0c0','#9fccff','#c8b0ff'][Math.random()*5|0],{vy:-a.u*.5,vx:R(a.u*.5)})}
       if(end&&Math.random()<.55)A.hit(b.x+R(b.u*.2),y1+R(b.u*.2),b.u*.30,'beam')
     },
     // Lightning: a clean golden line in a lilac sheath.
     bolt(pts,k,seed){
       for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1,u]=pts[i],l=Math.hypot(x1-x0,y1-y0),e=Math.atan2(x1-x0,y0-y1),W=Math.min(l*.36,u*.36)*(1+m.lv*.10);g.put(K.BOLT,(x0+x1)/2,(y0+y1)/2,W*1.15,l/2*1.05,e,0,TONE.bolt[1],.95*k,i+3+seed%5);g.put(K.BOLT,(x0+x1)/2,(y0+y1)/2,W,l/2*1.05,e,0,TONE.bolt[0],.35+.65*k,i+seed%7)}
       for(const [x,y,u] of pts.slice(1)){g.put(K.POP,x,y,u*.30,u*.30,0,1-k,TONE.bolt[0],1,2.3+seed%3);g.put(K.GLOW,x,y,u*.36,u*.36,0,0,TONE.bolt[1],.35*k)}
     },
     // A strike of any weapon: the same flower in its own colours, never larger than what it says.
     hit(x,y,r,arm,n=0){const [a,b]=TONE[arm]||TONE.fire;air.emit({kind:K.POP,x,y,s0:r,s1:r,life:.30,rot:R(TAU),color:a,seed:Math.random()*4+1,fade:0});for(let i=0;i<n;i++)A.bit(x,y,r,arm,i%2?b:a)},
     bit(x,y,r,arm,col){const e=Math.random()*TAU,v=r*(3+Math.random()*3.4),what=({love:HEART,star:STAR,beam:STAR,snow:FLAKE,wind:LEAF,drum:NOTE,bird:FEATHER})[arm];if(what==null)air.emit({kind:K.COMET,x,y,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.30+Math.random()*.2,s0:r*.10,s1:r*.03,long:3.2,way:true,color:col,fade:3});else leave(what,x,y,r*.22,col,{vx:Math.cos(e)*v,vy:Math.sin(e)*v-r,drag:3,g:r*5,life:.45+Math.random()*.25})},
     // A bigger blow: two flowers, a soft puff, and what it is made of flies about.
     burst(x,y,u,r,arm){
       const [a,b]=TONE[arm]||TONE.ball,z=u*r;air.emit({kind:K.GLOW,x,y,s0:z*1.0,s1:z*1.3,life:.26,color:a,a:.55,fade:1});
       air.emit({kind:K.POP,x,y,s0:z*1.15,s1:z*1.15,life:.42,rot:R(TAU),color:b,seed:5+Math.random()*2,fade:0});air.emit({kind:K.POP,x,y,s0:z*.80,s1:z*.80,life:.34,rot:R(TAU),color:a,seed:2+Math.random()*2,fade:0});
       for(let i=0;i<5;i++){const e=i/5*TAU+R(.8);air.emit({kind:K.SMOKE,x:x+Math.cos(e)*z*.3,y:y+Math.sin(e)*z*.22,vx:Math.cos(e)*z*1.5,vy:Math.sin(e)*z*.8-z*.5,drag:3,life:.42+Math.random()*.2,s0:z*.18,s1:z*.42,rot:R(TAU),spin:R(2),color:arm==='snow'?'#e8f6ff':'#fff0dc',a:.62,fade:1.6})}
       for(let i=0;i<8;i++)A.bit(x,y,z*.62,arm,i%2?b:a)
     },
     // Any other strike of the game: a gate shot open, a stone, a lid.
     bang(x,y,r,col,n=1){air.emit({kind:K.GLOW,x,y,s0:r*1.2,s1:r*1.5,life:.24,color:col,a:.45,fade:1});air.emit({kind:K.POP,x,y,s0:r*1.35,s1:r*1.35,life:.40,rot:R(TAU),color:'#ffe9b8',seed:4+Math.random()*2,fade:0});air.emit({kind:K.POP,x,y,s0:r*.95,s1:r*.95,life:.32,rot:R(TAU),color:col,seed:2+Math.random()*2,fade:0});for(let i=0;i<Math.ceil(6*n);i++){const e=Math.random()*TAU,v=r*(3+Math.random()*3);air.emit({kind:K.COMET,x,y,vx:Math.cos(e)*v,vy:Math.sin(e)*v,drag:5,life:.32+Math.random()*.2,s0:r*.09,s1:r*.03,long:3.2,way:true,color:i%2?'#ffe08a':col,fade:3})}},
     puff(x,y,r){air.emit({kind:K.POP,x,y,s0:r*.9,s1:r*.9,life:.30,rot:R(TAU),color:'#ffe2b8',seed:2+Math.random()*3,fade:0});for(let i=0;i<4;i++){const e=i/4*TAU+R(1);air.emit({kind:K.SMOKE,x:x+Math.cos(e)*r*.3,y:y+Math.sin(e)*r*.2,vx:Math.cos(e)*r*1.6,vy:Math.sin(e)*r-r*.5,drag:3,life:.38+Math.random()*.18,s0:r*.22,s1:r*.50,rot:R(TAU),color:'#fff2e0',a:.60,fade:1.6})}},
     // A falling star, tail up.
     fall(f,k){const x=f.x+f.u*1.5*(1-k),y=f.y-f.u*6*(1-k);comet(x,y,f.u*.22,f.u*.80,Math.PI+.24,TONE.ball[0],TONE.ball[1],f.t0%9);form(STAR,x,y,f.u*.20,t*9,TONE.star[0])},
     // When a new weapon is taken, or grows: its shapes rise in a ring.
     bloom(x,y,u,arm,n=10){const [a,b]=TONE[arm];air.emit({kind:K.POP,x,y:y-u*.3,s0:u*.95,s1:u*.95,life:.5,rot:R(TAU),color:a,seed:5.4,fade:0});for(let i=0;i<n;i++){const e=i/n*TAU;air.emit({kind:K.COMET,x:x+Math.cos(e)*u*.55,y:y+Math.sin(e)*u*.22,vx:Math.cos(e)*u*.3,vy:-u*(1.3+Math.random()*.6),drag:1.2,life:.65+Math.random()*.2,s0:u*.05,s1:u*.02,long:4,way:true,color:i%2?b:a,fade:2})}for(let i=0;i<n;i++)A.bit(x,y-u*.4,u*.42,arm,i%2?a:b)}
   };
   return A
 }
 return Object.freeze({TONE,create})
})();
