// 반짝반짝 마을: a little life laid over the painted village, kept few and
// clean: every piece is a small sticker with a white outline. Two canvases
// the size of the screen, never the size of the map: one on the ground under
// the houses (star glints on the rivers, flowers where Dream walks) and one
// in the air (petals, butterflies, bubbles, hearts, Dream's star dust,
// fireflies at night, now and then a rainbow). Warm light in CSS.
// Pictures only: no taps, no saves, nothing a puzzle or a neighbour reads.
globalThis.VillageFX=(()=>{
 'use strict';
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
 // One small pastel palette for everything.
 const CANDY=['#ff8fc1','#ffc94d','#6fd3ff','#b49cff','#7fe3a0'];
 let map,wrap,area,ground,sky,g,s,raf=0,last=0,w=0,h=0,dpr=1,on=false,wasDark=null,watch=null;
 // The size of the map and where the window stands on it, read once a frame.
 let MW=1,MH=1,SX=0,SY=0;
 // How fine the picture is: 1.5 dots a pixel at most (it is all soft stickers),
 // fewer on a phone that cannot keep up. Standing still, every other frame does.
 let inked=true,fine=1.5,late=0,seen=0,skip=0,still=0;
 const glints=[],petals=[],flies=[],fireflies=[],dust=[],blooms=[],hearts=[],bubbles=[],shines=[];
 let village=null,game=null,resize=null,hx=null,hy=null,walked=0,step=0,nextHeart=2,nextShine=1,rainbow=null,rainbowT=-8;

 // ------------------------------------------------------------------ shapes
 function sprite(size,draw){
   const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);return c
 }
 function starPath(c,x,y,r,points=4,inner=.32){
   c.beginPath();
   for(let i=0;i<points*2;i++){const a=i*Math.PI/points-Math.PI/2,q=i%2?r*inner:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   c.closePath()
 }
 function heartPath(c,x,y,r){
   c.beginPath();c.moveTo(x,y+r*.9);
   c.bezierCurveTo(x-r*1.5,y-r*.1,x-r*.75,y-r*1.15,x,y-r*.4);
   c.bezierCurveTo(x+r*.75,y-r*1.15,x+r*1.5,y-r*.1,x,y+r*.9);c.closePath()
 }
 // Draw a path as a sticker: white rim, colour, a small shine.
 function sticker(c,path,col,rim){
   c.lineJoin='round';c.lineWidth=rim;c.strokeStyle='#fff';path();c.stroke();
   c.fillStyle=col;path();c.fill()
 }
 const glow=sprite(64,(x,n)=>{
   const gr=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
   gr.addColorStop(0,'rgba(255,255,235,.9)');gr.addColorStop(.3,'rgba(255,245,200,.35)');gr.addColorStop(1,'rgba(255,245,200,0)');
   x.fillStyle=gr;x.fillRect(0,0,n,n)
 });
 const fireGlow=sprite(64,(x,n)=>{
   const gr=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
   gr.addColorStop(0,'rgba(255,255,210,1)');gr.addColorStop(.22,'rgba(220,255,130,.6)');gr.addColorStop(1,'rgba(170,255,90,0)');
   x.fillStyle=gr;x.fillRect(0,0,n,n)
 });
 // Petals and flowers are drawn once per colour.
 const petalArt=['#ffb3cf','#ffd0e1','#ffe3a6'].map(col=>sprite(48,(x,n)=>{
   x.translate(n/2,n/2);const p=()=>{x.beginPath();x.moveTo(0,-17);x.bezierCurveTo(15,-10,11,12,0,18);x.bezierCurveTo(-11,12,-15,-10,0,-17)};
   sticker(x,p,col,4);x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.ellipse(-4,-5,3,7,-.3,0,TAU);x.fill()
 }));
 const flowerArt=CANDY.map(col=>sprite(64,(x,n)=>{
   x.translate(n/2,n/2);
   const p=()=>{x.beginPath();for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;x.moveTo(Math.cos(a)*14+11,Math.sin(a)*14);x.arc(Math.cos(a)*14,Math.sin(a)*14,11,0,TAU)}};
   sticker(x,p,col,5);
   x.fillStyle='#fff6bf';x.beginPath();x.arc(0,0,8,0,TAU);x.fill();
   x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.arc(-14,-10,3.2,0,TAU);x.fill()
 }));

 // The sunbeams: painted small and once, then only faded and slid.
 let beams='';
 function rays(){
   if(beams)return beams;
   const W=90,H=160,c=document.createElement('canvas');c.width=W;c.height=H;
   const x=c.getContext('2d'),dx=Math.sin(112*Math.PI/180),dy=-Math.cos(112*Math.PI/180),L=Math.abs(W*dx)+Math.abs(H*dy);
   const line=(ux,uy,len)=>x.createLinearGradient(W/2-ux*len/2,H/2-uy*len/2,W/2+ux*len/2,H/2+uy*len/2);
   const g=line(dx,dy,L);
   for(let k=0;k<4;k++)for(const [at,a] of [[0,0],[.07,0],[.1,.67],[.15,0],[.24,0],[.27,.4],[.31,0]])if(k*.31+at<=1)g.addColorStop(k*.31+at,'rgba(255,247,214,'+a+')');
   x.fillStyle=g;x.fillRect(0,0,W,H);
   const mx=Math.sin(160*Math.PI/180),my=-Math.cos(160*Math.PI/180),m=line(mx,my,Math.abs(W*mx)+Math.abs(H*my));
   m.addColorStop(0,'#000');m.addColorStop(.45,'#0009');m.addColorStop(.85,'#0000');
   x.globalCompositeOperation='destination-in';x.fillStyle=m;x.fillRect(0,0,W,H);
   return beams='url('+c.toDataURL()+')'
 }

 // ------------------------------------------------------------------ layout
 function fit(){
   const r=Math.min(fine,devicePixelRatio||1);
   if(!MW||r!==dpr||watch!==map){
     watch=map;MW=map.clientWidth;MH=map.clientHeight;w=wrap.clientWidth;h=wrap.clientHeight;dpr=r;
     for(const c of [ground,sky]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px'}
     sky.style.left=wrap.offsetLeft+'px';sky.style.top=wrap.offsetTop+'px';SX=-1
   }
   const {sx:x,sy:y}=HavenSight.size;
   still=x===SX&&y===SY?still+1:0;
   if(!still){SX=x;SY=y;ground.style.transform='translate('+x+'px,'+y+'px)'}
 }
 // Map percent to screen pixels inside the scrolled window.
 const MX=x=>x*MW/100-SX,MY=y=>y*MH/100-SY;
 const unit=()=>Math.max(14,Math.min(w,h)/34);
 const night=()=>{const m=globalThis.TownTerrain?.mood?.();return !!(m&&(m.night||m.starlit))};
 const ease=k=>k<.2?Math.sin(k/.2*Math.PI/2)*1.15:k<.35?1.15-.15*(k-.2)/.15:1; // pop in with a little overshoot

 // ------------------------------------------------------------------ water
 function onBridge(side,y){return TownPlan.bridges.some(b=>b.side===side&&Math.abs(b.y-y)<b.h+.6)}
 function waterPoint(){
   const top=SY/MH*100,bottom=(SY+h)/MH*100,left=SX/MW*100,right=(SX+w)/MW*100;
   for(let k=0;k<6;k++){
     const y=rand(Math.max(0,top-2),Math.min(100,bottom+2)),side=Math.random()<.5?'w':'e',[a,b]=TownPlan.bank(y)[side];
     if(b<left||a>right||onBridge(side,y))continue;
     return {x:rand(a+.3,b-.3),y,side}
   }
   return null
 }
 // Crisp star glints that wink on the water, a few at a time.
 function stepWater(dt){
   const want=Math.round(Math.min(26,w*h/12000));
   while(glints.length<want){const p=waterPoint();if(!p)break;glints.push({...p,t:-rand(0,2.4),life:rand(1,1.6),size:rand(.4,.7)})}
   for(let i=glints.length-1;i>=0;i--){const p=glints[i];p.t+=dt;if(p.t>p.life)glints.splice(i,1)}
   const wantB=Math.round(Math.min(4,w*h/60000));
   if(bubbles.length<wantB&&Math.random()<dt*.8){const p=waterPoint();if(p)bubbles.push({...p,dy:0,t:0,life:rand(3.2,4.6),size:rand(.45,.7),ph:rand(0,TAU)})}
   for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.t+=dt;b.dy-=unit()*.8*dt;if(b.t>b.life+.25)bubbles.splice(i,1)}
 }
 function drawGlints(){
   const u=unit();
   for(const p of glints){
     if(p.t<0)continue;
     const a=Math.sin(Math.PI*p.t/p.life),z=u*p.size*(.5+.5*a),x=MX(p.x),y=MY(p.y);
     g.globalAlpha=a*.7;g.drawImage(glow,x-z*1.6,y-z*1.6,z*3.2,z*3.2);
     g.globalAlpha=a;g.fillStyle='#fff';starPath(g,x,y,z,4,.22);g.fill()
   }
   g.globalAlpha=1
 }
 function drawBubbles(t){
   const u=unit();
   for(const b of bubbles){
     const x=MX(b.x)+Math.sin(t*1.6+b.ph)*u*.3,y=MY(b.y)+b.dy;
     if(b.t>b.life){
       const k=(b.t-b.life)/.25;s.globalAlpha=1-k;s.strokeStyle='#fff';s.lineWidth=u*.07;
       for(let i=0;i<6;i++){const a=i*TAU/6,r=u*b.size*(1+k*.7);s.beginPath();s.moveTo(x+Math.cos(a)*r*.75,y+Math.sin(a)*r*.75);s.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);s.stroke()}
       continue
     }
     const z=u*b.size*Math.min(1,b.t*3);
     s.globalAlpha=.95;
     const gr=s.createRadialGradient(x,y,z*.55,x,y,z);
     gr.addColorStop(0,'rgba(220,240,255,.08)');gr.addColorStop(.75,'rgba(200,225,255,.22)');gr.addColorStop(1,'rgba(255,190,235,.45)');
     s.fillStyle=gr;s.beginPath();s.arc(x,y,z,0,TAU);s.fill();
     s.strokeStyle='rgba(255,255,255,.95)';s.lineWidth=Math.max(1.2,u*.06);s.stroke();
     s.fillStyle='#fff';s.beginPath();s.ellipse(x-z*.42,y-z*.42,z*.2,z*.12,-.75,0,TAU);s.fill()
   }
   s.globalAlpha=1
 }

 // ------------------------------------------------------------------ air
 function stepAir(dt,t,dark){
   // Petals and butterflies come back with the green.
   const u=unit(),green=globalThis.TownTerrain?.mood?.().green??1;
   const wantPetals=dark?0:Math.round(Math.min(9,w/60)*Math.min(1,green*1.6)),wantFlies=dark||green<.12?0:Math.round(Math.min(3,Math.round(w/220)+1)*Math.min(1,.34+green)),wantFire=dark?Math.round(Math.min(16,w/30)):0;
   while(petals.length<wantPetals)petals.push({x:rand(-.1,1)*w,y:rand(-.3,.9)*h,vy:rand(16,26),vx:rand(10,20),r:rand(0,TAU),vr:rand(-1.4,1.4),sway:rand(0,TAU),size:rand(.75,1),art:pick(petalArt)});
   petals.length=Math.min(petals.length,wantPetals);
   for(const p of petals){
     p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(t*1.2+p.sway)*16)*dt;p.r+=p.vr*dt;
     if(p.y>h+30||p.x>w+30){p.y=rand(-60,-10);p.x=rand(-.2,.9)*w}
   }
   while(flies.length<wantFlies)flies.push({x:rand(.15,.85)*w,y:rand(.2,.8)*h,tx:0,ty:0,wait:0,ph:rand(0,TAU),col:CANDY[flies.length*2%CANDY.length],size:rand(1.05,1.3)});
   flies.length=Math.min(flies.length,wantFlies);
   for(const f of flies){
     f.wait-=dt;
     if(f.wait<=0){f.tx=rand(.1,.9)*w;f.ty=rand(.15,.85)*h;f.wait=rand(3.5,7)}
     const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy)||1,v=Math.min(d,u*3.2*dt);
     f.x+=dx/d*v+Math.cos(t*3+f.ph)*u*.35*dt;f.y+=dy/d*v+Math.sin(t*4.2+f.ph)*u*.5*dt;if(Math.abs(dx)>4)f.face=dx<0?-1:1
   }
   while(fireflies.length<wantFire)fireflies.push({x:rand(0,1)*w,y:rand(0,1)*h,ph:rand(0,TAU),v:rand(4,10),size:rand(.6,1)});
   fireflies.length=Math.min(fireflies.length,wantFire);
   for(const m of fireflies){m.y-=m.v*dt;m.x+=Math.sin(t*.8+m.ph)*8*dt;if(m.y<-20){m.y=h+20;m.x=rand(0,1)*w}}
 }
 // What the season lets fall: a dozen small pieces, each swinging down a
 // little way and fading (festival petals, bubbles, leaves, snow lights).
 const FALL=[[0,-10,-13,-20,0],[.18,3,-8,24,.92],[.4,19,-2,76,.89],[.69,4,5,120,.85],[1,36,17,222,0]];
 const pieces=Array.from({length:12},(_,i)=>({x:((i*41+7)%104-3)/100,y:(i*23+4)%96/100,fall:7+i%7,delay:i*3.77,size:5+i%6})),looks=[];
 function look(k){
   return looks[k]??=sprite(48,c=>{
     const line=(a,b)=>{const g=c.createLinearGradient(6,2,42,46);g.addColorStop(0,a);g.addColorStop(.85,b);return g};
     if(k===1){
       c.beginPath();c.arc(24,24,21,0,TAU);const g=c.createLinearGradient(6,6,42,42);g.addColorStop(0,'#f9ffff25');g.addColorStop(.6,'#30c4ff35');g.addColorStop(1,'#fffafa7a');
       c.fillStyle=g;c.fill();c.lineWidth=2.5;c.strokeStyle='#e4fcffa1';c.stroke();c.beginPath();c.arc(17,15,4,0,TAU);c.fillStyle='#fff';c.fill()
     }else if(k===3){
       const g=c.createRadialGradient(24,24,0,24,24,22);g.addColorStop(0,'#fff');g.addColorStop(.25,'#fff');g.addColorStop(.6,'#f2fcffae');g.addColorStop(1,'#b9f4ff00');c.fillStyle=g;c.fillRect(0,0,48,48)
     }else{
       c.beginPath();c.moveTo(6,46);c.bezierCurveTo(4,20,14,2,40,2);c.bezierCurveTo(44,26,34,44,6,46);
       c.fillStyle=k===2?line('#ffef60','#f26220'):line('#fff8df','#ff769a');c.fill()
     }
   })
 }
 function drawSeason(t){
   const k=+map.dataset.season;if(!(k>=0))return;
   const art=look(k),view=innerHeight/100;
   for(const p of pieces){
     let u=((t+p.delay)/p.fall)%1;if(k===1)u=1-u;
     let i=1;while(i<4&&u>FALL[i][0])i++;
     const a=FALL[i-1],b=FALL[i],v=(u-a[0])/(b[0]-a[0]),q=v*v*(3-2*v),m=j=>a[j]+(b[j]-a[j])*q,z=p.size*(k===1?1.3:k===3?1.5:1.35);
     s.save();s.globalAlpha=m(4);s.translate(p.x*w+m(1)+p.size/2,p.y*h+m(2)*view+z/2);if(k!==1&&k!==3)s.rotate(m(3)*Math.PI/180);
     s.drawImage(art,-z/2,-z/2,z,z);s.restore()
   }
 }
 function butterfly(f,t){
   const u=unit()*f.size,flap=.3+.7*Math.abs(Math.sin(t*12+f.ph)),rim=u*.12;
   s.save();s.translate(f.x,f.y);s.scale(f.face||1,1);
   for(const side of [-1,1]){
     s.save();s.scale(side*flap,1);
     sticker(s,()=>{s.beginPath();s.ellipse(u*.34,u*.28,u*.28,u*.22,.5,0,TAU)},f.col,rim);
     sticker(s,()=>{s.beginPath();s.ellipse(u*.42,-u*.24,u*.44,u*.36,-.45,0,TAU)},f.col,rim);
     s.fillStyle='rgba(255,255,255,.75)';s.beginPath();s.arc(u*.5,-u*.3,u*.1,0,TAU);s.fill();
     s.restore()
   }
   s.fillStyle='#6b4a3a';s.beginPath();s.ellipse(0,0,u*.08,u*.3,0,0,TAU);s.fill();
   s.restore()
 }
 function drawAir(t,dark){
   const u=unit();
   if(dark){
     s.globalCompositeOperation='lighter';
     for(const m of fireflies){
       const a=.55+.45*Math.sin(t*2.4+m.ph),z=u*m.size;
       s.globalAlpha=Math.max(0,a);s.drawImage(fireGlow,m.x-z,m.y-z,z*2,z*2)
     }
     s.globalCompositeOperation='source-over';s.globalAlpha=1;return
   }
   for(const p of petals){
     s.save();s.translate(p.x,p.y);s.rotate(p.r);s.scale(1,.6+.4*Math.abs(Math.sin(p.r*1.5)));
     const z=u*p.size;s.drawImage(p.art,-z/2,-z/2,z,z);s.restore()
   }
   for(const f of flies)butterfly(f,t)
 }

 // ------------------------------------------------------------------ Dream
 // Each step leaves a star that floats up; every other step a flower pops
 // out of the ground and closes again.
 function stepTrail(dt){
   const hero=document.getElementById('hero');
   const x=hero?.at?.x??parseFloat(hero?.style.left),y=hero?.at?.y??parseFloat(hero?.style.top),u=unit();
   if(Number.isFinite(x)&&Number.isFinite(y)){
     if(hx!=null){
       const d=Math.hypot((x-hx)*MW/100,(y-hy)*MH/100);
       if(d<u*4)walked+=d;
       while(walked>u*.8){
         walked-=u*.8;step++;
         dust.push({x,y,dx:rand(-.4,.4)*u,dy:-u*.3,vx:rand(-.6,.6)*u,vy:-rand(1.4,2)*u,t:0,life:1,size:rand(.32,.42),col:CANDY[step%CANDY.length],spin:rand(-2.5,2.5)});
         if(step%2===0){const side=step%4?1:-1;blooms.push({x:x+side*u*.45*100/MW,y:y+.15,t:0,life:2,size:rand(.5,.62),art:flowerArt[(step>>1)%flowerArt.length],rot:rand(-.4,.4)})}
       }
     }
     hx=x;hy=y
   }
   if(dust.length>40)dust.splice(0,dust.length-40);
   if(blooms.length>40)blooms.splice(0,blooms.length-40);
   for(let i=dust.length-1;i>=0;i--){const p=dust[i];p.t+=dt;p.dx+=p.vx*dt;p.dy+=p.vy*dt;p.vy*=.96;if(p.t>p.life)dust.splice(i,1)}
   for(let i=blooms.length-1;i>=0;i--){const b=blooms[i];b.t+=dt;if(b.t>b.life)blooms.splice(i,1)}
 }
 function drawBlooms(){
   const u=unit();
   for(const b of blooms){
     if(b.t<0)continue;
     const k=b.t/b.life,pop=k>.75?1-(k-.75)/.25:ease(k),z=u*b.size*Math.max(0,pop);
     if(z<=.5)continue;
     g.save();g.translate(MX(b.x),MY(b.y));g.rotate(b.rot);g.scale(1,.8);
     g.drawImage(b.art,-z,-z,z*2,z*2);g.restore()
   }
 }
 function drawDust(dark){
   const u=unit();
   for(const p of dust){
     const k=p.t/p.life,a=k<.1?k/.1:1-(k-.1)/.9,z=u*p.size*ease(Math.min(1,k*1.4)),x=MX(p.x)+p.dx,y=MY(p.y)+p.dy;
     if(dark){s.globalCompositeOperation='lighter';s.globalAlpha=a*.6;s.drawImage(glow,x-z*1.8,y-z*1.8,z*3.6,z*3.6);s.globalCompositeOperation='source-over'}
     s.globalAlpha=a;s.save();s.translate(x,y);s.rotate(p.spin*p.t);
     sticker(s,()=>starPath(s,0,0,z,5,.5),p.col,z*.32);s.restore()
   }
   s.globalAlpha=1
 }

 // ------------------------------------------------------------------ neighbours
 // Now and then a neighbour on screen feels happy and a heart floats up.
 function stepHearts(dt){
   nextHeart-=dt;
   if(nextHeart<=0){
     nextHeart=rand(2.4,4.2);
     const folk=[...document.querySelectorAll('#walkers .walker,#crowd .walker,#visits .mkVisitor,.who')].filter(el=>{
       const x=MX(parseFloat(el.style.left)),y=MY(parseFloat(el.style.top));return x>20&&x<w-20&&y>40&&y<h
     });
     if(folk.length&&hearts.length<3){
       const el=pick(folk);
       hearts.push({x:parseFloat(el.style.left),y:parseFloat(el.style.top),lift:el.offsetHeight*.95,t:0,life:1.8,ph:rand(0,TAU)})
     }
   }
   for(let i=hearts.length-1;i>=0;i--){const p=hearts[i];p.t+=dt;if(p.t>p.life)hearts.splice(i,1)}
 }
 function drawHearts(){
   const u=unit();
   for(const p of hearts){
     const k=p.t/p.life,a=k>.72?1-(k-.72)/.28:1,z=u*.6*ease(Math.min(1,k*1.6));
     const x=MX(p.x)+Math.sin(p.t*4+p.ph)*u*.18,y=MY(p.y)-p.lift-k*u*1.8;
     s.globalAlpha=a;
     sticker(s,()=>heartPath(s,x,y,z),'#ff6fa8',z*.4);
     s.fillStyle='rgba(255,255,255,.85)';s.beginPath();s.ellipse(x-z*.42,y-z*.3,z*.17,z*.11,-.6,0,TAU);s.fill()
   }
   s.globalAlpha=1
 }

 // A building that has been raised shows it: a star winks on its roof.
 function stepShines(dt){
   nextShine-=dt;
   if(nextShine<=0){
     nextShine=rand(.7,1.5);
     const proud=[...map.querySelectorAll('.lot.built')].filter(el=>{
       if(!el.querySelector('.lvTag')&&!el.classList.contains('landmark'))return false;
       const x=MX(parseFloat(el.style.left)),y=MY(parseFloat(el.style.top));return x>0&&x<w&&y>40&&y<h+60
     });
     if(proud.length&&shines.length<3){
       const el=pick(proud);
       shines.push({x:parseFloat(el.style.left),y:parseFloat(el.style.top),dx:rand(-.34,.34)*el.offsetWidth,dy:-rand(.5,.92)*el.offsetHeight,t:0,life:1,size:rand(.55,.8)})
     }
   }
   for(let i=shines.length-1;i>=0;i--){const p=shines[i];p.t+=dt;if(p.t>p.life)shines.splice(i,1)}
 }
 function drawShines(){
   const u=unit();
   for(const p of shines){
     const a=Math.sin(Math.PI*p.t/p.life),z=u*p.size*a;if(z<1)continue;
     s.globalAlpha=Math.min(1,a*1.4);
     sticker(s,()=>starPath(s,MX(p.x)+p.dx,MY(p.y)+p.dy,z,4,.36),'#ffd84d',z*.3)
   }
   s.globalAlpha=1
 }

 // ------------------------------------------------------------------ rainbow
 // On fine days a small sticker rainbow with two puffy clouds peeks out of
 // the top left corner for a while, then tucks away again.
 function rainbowArt(){
   const size=Math.round(Math.min(w,h)*.36*dpr);
   if(rainbow?.width===size)return rainbow;
   rainbow=sprite(size,(c,n)=>{
     const cx=n*.5,cy=n*.78,R=n*.4,band=n*.045;
     c.lineCap='round';
     c.lineWidth=band*5+n*.03;c.strokeStyle='#fff';c.beginPath();c.arc(cx,cy,R-band*2,Math.PI,0);c.stroke();
     ['#ff8fb1','#ffc94d','#fff07a','#7fe3a0','#6fc8ff'].forEach((col,i)=>{
       c.lineWidth=band+.5;c.strokeStyle=col;c.beginPath();c.arc(cx,cy,R-i*band,Math.PI,0);c.stroke()
     });
     for(const sx of [cx-R+band*2,cx+R-band*2]){
       const puff=()=>{c.beginPath();for(const [dx,dy,r] of [[-.09,0,.075],[0,-.04,.09],[.09,0,.075],[0,.03,.08]]){c.moveTo(sx+dx*n+r*n,cy+dy*n);c.arc(sx+dx*n,cy+dy*n,r*n,0,TAU)}};
       c.fillStyle='rgba(160,190,230,.35)';c.save();c.translate(0,n*.02);puff();c.fill();c.restore();
       c.fillStyle='#fff';puff();c.fill()
     }
   });
   return rainbow
 }
 function drawRainbow(dt){
   rainbowT+=dt;
   const period=70,k=((rainbowT%period)+period)%period;
   if(k>10)return;
   const rise=k<1.2?ease(k/1.2*.35):k>8.8?1-(k-8.8)/1.2:1;
   const art=rainbowArt(),z=art.width/dpr,x=-z*.14,y=-z*.3+(1-rise)*-z*.5;
   s.globalAlpha=Math.max(0,Math.min(1,rise))*.92;
   s.drawImage(art,x,y,z,z);s.globalAlpha=1
 }

 // ------------------------------------------------------------------ loop
 function pace(gap){
   if(gap<=0||gap>250)return;
   late+=gap>25?1:-.35;if(late<0)late=0;
   if(late>50){late=0;if(fine>1)fine=1}
 }
 function frame(now){
   raf=0;
   if(!on)return;
   raf=requestAnimationFrame(frame);
   if(document.hidden||village.hidden||game?.classList.contains('sheetOpen')||area?.classList.contains('indoors'))return;
   const gap=now-(seen||now);seen=now;pace(gap);
   fit();
   if(!w||!h){MW=0;return}
   // Nothing under the window moves: petals drift just as well at half the rate.
   skip=still>3&&!dust.length&&!skip&&gap<24;if(skip)return;
   const dt=Math.min(.1,(now-(last||now))/1000),t=now/1000;last=now;
   const dark=night();if(dark!==wasDark){wasDark=dark;area.classList.toggle('fxNight',dark)}
   // The canvas under the houses is touched only while something is on it.
   const busy=glints.length||blooms.length||calm.matches;
   if(busy||inked){g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);if(inked!==!!busy)ground.style.visibility=busy?'':'hidden';inked=!!busy}
   s.setTransform(dpr,0,0,dpr,0,0);s.clearRect(0,0,w,h);
   if(calm.matches)return;
   stepWater(dt);stepAir(dt,t,dark);stepTrail(dt);stepHearts(dt);stepShines(dt);
   drawGlints();drawBlooms();
   if(!dark)drawRainbow(dt);
   drawSeason(t);drawAir(t,dark);drawShines();drawBubbles(t);drawDust(dark);drawHearts()
 }
 function attach(o){
   if(on)return;
   ({map,wrap,area}=o);
   ground??=document.createElement('canvas');ground.className='fxGround';ground.setAttribute('aria-hidden','true');
   sky??=document.createElement('canvas');sky.className='fxSky';sky.setAttribute('aria-hidden','true');
   map.querySelector('#land').after(ground);area.append(sky);
   if(!area.querySelector('.fxRays')){const r=document.createElement('i');r.className='fxRays';r.setAttribute('aria-hidden','true');r.style.backgroundImage=rays();area.append(r)}
   g=ground.getContext('2d');s=sky.getContext('2d');
   area.classList.add('fxOn');
   village=area.closest('#village')||area;game=document.getElementById('game');resize??=typeof ResizeObserver==='function'?new ResizeObserver(()=>{MW=0}):null;resize?.observe(map);resize?.observe(wrap);
   MW=0;on=inked=true;ground.style.visibility='';last=seen=0;wasDark=null;if(!raf)raf=requestAnimationFrame(frame)
 }
 function detach(){
   on=false;if(raf)cancelAnimationFrame(raf);raf=0;resize?.disconnect();
   ground?.remove();sky?.remove();area?.querySelectorAll('.fxRays').forEach(f=>f.remove());
   area?.classList.remove('fxOn','fxNight');
   for(const list of [glints,petals,flies,fireflies,dust,blooms,hearts,bubbles,shines])list.length=0;
   hx=hy=null
 }
 // Something just grew: flowers open in rings around the place and stars
 // of every colour fly up.
 function grow(x,y,size=1){
   if(!on||calm.matches)return;
   const u=unit(),px=100/MW,py=100/MH;
   for(let i=0;i<16;i++){
     const a=i*2.4,r=u*(1+Math.sqrt(i)*1.05)*size;
     blooms.push({x:x+Math.cos(a)*r*px,y:y+Math.sin(a)*r*.6*py,t:-i*.045,life:2.6,size:rand(.55,.8),art:pick(flowerArt),rot:rand(-.4,.4)})
   }
   for(let i=0;i<14;i++)dust.push({x,y,dx:rand(-1.4,1.4)*u*size,dy:-u*rand(.2,1.4),vx:rand(-2.4,2.4)*u,vy:-rand(2,4.4)*u,t:0,life:rand(1,1.5),size:rand(.36,.55),col:CANDY[i%CANDY.length],spin:rand(-3,3)})
 }
 return {attach,detach,grow}
})();
