// 반짝반짝 마을: life laid over the painted village. Two small canvases the
// size of the screen, never the size of the map: one on the ground under
// the houses (glints and ripples on the rivers, drifting cloud shade) and
// one in the air (petals, butterflies, motes of light, fireflies at night),
// plus warm light and a miniature focus at the screen edges in CSS.
// Pictures only: no taps, no saves, nothing a puzzle or a neighbour reads.
globalThis.VillageFX=(()=>{
 'use strict';
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a);
 let map,wrap,area,ground,sky,g,s,raf=0,last=0,w=0,h=0,dpr=1,on=false,wasDark=null;
 const glints=[],streaks=[],petals=[],flies=[],motes=[],clouds=[],twinkles=[];
 // Small pre-drawn sprites.
 function sprite(size,draw){
   const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);return c
 }
 const art={
   glint:sprite(64,(x,n)=>{
     const m=n/2,gr=x.createRadialGradient(m,m,0,m,m,m);
     gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,255,240,.85)');gr.addColorStop(1,'rgba(255,255,240,0)');
     x.fillStyle=gr;x.fillRect(0,0,n,n);
     x.fillStyle='#fff';x.beginPath();
     for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?n*.07:n*.48;x.lineTo(m+Math.cos(a)*r,m+Math.sin(a)*r)}
     x.closePath();x.fill()
   }),
   streak:sprite(64,(x,n)=>{
     const gr=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
     gr.addColorStop(0,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');
     x.fillStyle=gr;x.fillRect(0,0,n,n)
   }),
   cloud:sprite(256,(x,n)=>{
     for(const [cx,cy,r] of [[.5,.5,.42],[.3,.55,.3],[.7,.45,.32],[.45,.35,.28],[.6,.66,.26]]){
       const gr=x.createRadialGradient(cx*n,cy*n,0,cx*n,cy*n,r*n);
       gr.addColorStop(0,'rgba(40,52,24,.5)');gr.addColorStop(1,'rgba(40,52,24,0)');
       x.fillStyle=gr;x.fillRect(0,0,n,n)
     }
   }),
   mote:sprite(48,(x,n)=>{
     const gr=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
     gr.addColorStop(0,'rgba(255,250,214,.95)');gr.addColorStop(.35,'rgba(255,236,160,.45)');gr.addColorStop(1,'rgba(255,236,160,0)');
     x.fillStyle=gr;x.fillRect(0,0,n,n)
   }),
   firefly:sprite(48,(x,n)=>{
     const gr=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
     gr.addColorStop(0,'rgba(255,255,200,1)');gr.addColorStop(.25,'rgba(214,255,120,.6)');gr.addColorStop(1,'rgba(170,255,90,0)');
     x.fillStyle=gr;x.fillRect(0,0,n,n)
   })
 };
 const PETALS=['#ffb7d0','#ffc9dc','#fff3f7','#ffd6e6','#ffe9a8'];
 const WINGS=[['#ffb3d1','#ff7fb0'],['#ffe07a','#ffb43a'],['#b9d8ff','#7fb2ff'],['#d8c2ff','#a989f0']];
 function petal(c){
   const k=document.createElement('canvas');k.width=40;k.height=40;const x=k.getContext('2d');
   x.translate(20,20);x.fillStyle=c;x.beginPath();x.moveTo(0,-15);x.bezierCurveTo(13,-9,10,11,0,16);x.bezierCurveTo(-10,11,-13,-9,0,-15);x.fill();
   x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.ellipse(-3,-4,3,7,-.3,0,TAU);x.fill();
   return k
 }
 const petalArt=PETALS.map(petal);

 // ------------------------------------------------------------------ layout
 function fit(){
   const W=wrap.clientWidth,H=wrap.clientHeight,r=Math.min(2,devicePixelRatio||1);
   if(W!==w||H!==h||r!==dpr){
     w=W;h=H;dpr=r;
     for(const c of [ground,sky]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px'}
   }
   ground.style.left=wrap.scrollLeft+'px';ground.style.top=wrap.scrollTop+'px';
   sky.style.left=wrap.offsetLeft+'px';sky.style.top=wrap.offsetTop+'px';
 }
 // Map percent to screen pixels inside the scrolled window.
 const MX=x=>x*map.clientWidth/100-wrap.scrollLeft,MY=y=>y*map.clientHeight/100-wrap.scrollTop;
 const unit=()=>Math.max(14,Math.min(w,h)/34);

 // ------------------------------------------------------------------ water
 function onBridge(side,y){return TownPlan.bridges.some(b=>b.side===side&&Math.abs(b.y-y)<b.h+.6)}
 function waterPoint(){
   const top=wrap.scrollTop/map.clientHeight*100,bottom=(wrap.scrollTop+h)/map.clientHeight*100;
   const left=wrap.scrollLeft/map.clientWidth*100,right=(wrap.scrollLeft+w)/map.clientWidth*100;
   for(let k=0;k<6;k++){
     const y=rand(Math.max(0,top-2),Math.min(100,bottom+2)),side=Math.random()<.5?'w':'e',[a,b]=TownPlan.bank(y)[side];
     if(b<left||a>right||onBridge(side,y))continue;
     return {x:rand(a+.25,b-.25),y,side}
   }
   return null
 }
 function stepWater(dt){
   const want=Math.round(Math.min(120,w*h/4200));
   while(glints.length<want){const p=waterPoint();if(!p)break;glints.push({...p,t:-rand(0,1.6),life:rand(.8,1.6),size:rand(.55,1.25)})}
   while(streaks.length<want*.6){const p=waterPoint();if(!p)break;streaks.push({...p,t:0,life:rand(2.5,4.5),len:rand(1.4,3.2),speed:rand(.4,.9)})}
   for(const list of [glints,streaks])for(let i=list.length-1;i>=0;i--){
     const p=list[i];p.t+=dt;
     if(p.speed){p.y+=p.speed*dt*.6;const [a,b]=TownPlan.bank(p.y)[p.side];if(p.x<a||p.x>b||onBridge(p.side,p.y))p.t=p.life}
     if(p.t>p.life)list.splice(i,1)
   }
 }
 function drawWater(){
   const u=unit();
   g.globalCompositeOperation='lighter';
   for(const p of streaks){
     const a=Math.sin(Math.PI*p.t/p.life)*.5;if(a<=0)continue;
     g.globalAlpha=a;const x=MX(p.x),y=MY(p.y),L=u*p.len;
     g.drawImage(art.streak,x-L*.18,y-L,L*.36,L*2)
   }
   for(const p of glints){
     if(p.t<0)continue;
     const a=Math.sin(Math.PI*p.t/p.life);g.globalAlpha=Math.min(1,a*1.1);
     const z=u*p.size*(.6+.4*a);g.drawImage(art.glint,MX(p.x)-z,MY(p.y)-z,z*2,z*2)
   }
   g.globalCompositeOperation='source-over';g.globalAlpha=1
 }

 // ------------------------------------------------------------------ cloud shade
 function stepClouds(dt){
   if(!clouds.length)for(let i=0;i<4;i++)clouds.push({x:Math.random(),y:Math.random(),s:rand(.9,1.5),v:rand(.006,.012)});
   for(const c of clouds){c.x+=c.v*dt;c.y+=c.v*.35*dt;if(c.x>1.3){c.x=-.3;c.y=Math.random()}if(c.y>1.3)c.y=-.3}
 }
 function drawClouds(){
   const span=Math.max(w,h)*1.2;
   g.globalAlpha=.22;
   for(const c of clouds){
     const z=span*c.s*.8,x=c.x*(w+span)-span*.6-(wrap.scrollLeft*.15%span),y=c.y*(h+span)-span*.6-(wrap.scrollTop*.15%span);
     g.drawImage(art.cloud,x,y,z,z*.62)
   }
   g.globalAlpha=1
 }

 // ------------------------------------------------------------------ air
 const night=()=>{const m=globalThis.TownTerrain?.mood?.();return !!(m&&(m.night||m.starlit))};
 function stepAir(dt,t){
   const u=unit(),dark=night();
   const wantPetals=dark?0:Math.round(Math.min(26,w/26)),wantFlies=dark?0:Math.min(6,Math.round(w/180)+2),wantMotes=Math.round(Math.min(dark?34:18,w/30));
   while(petals.length<wantPetals)petals.push({x:rand(-.1,1.1)*w,y:rand(-.2,1)*h-h*.1,vy:rand(14,30),vx:rand(8,22),r:rand(0,TAU),vr:rand(-1.6,1.6),sway:rand(0,TAU),size:rand(.45,.8),art:petalArt[Math.floor(Math.random()*petalArt.length)]});
   petals.length=Math.min(petals.length,wantPetals);
   for(const p of petals){
     p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(t*1.3+p.sway)*18)*dt;p.r+=p.vr*dt;
     if(p.y>h+30||p.x>w+30){p.y=rand(-60,-10);p.x=rand(-.2,.9)*w}
   }
   while(flies.length<wantFlies)flies.push({x:rand(.1,.9)*w,y:rand(.15,.85)*h,tx:0,ty:0,wait:0,ph:rand(0,TAU),col:WINGS[Math.floor(Math.random()*WINGS.length)],size:rand(1,1.4)});
   flies.length=Math.min(flies.length,wantFlies);
   for(const f of flies){
     f.wait-=dt;
     if(f.wait<=0){f.tx=rand(.08,.92)*w;f.ty=rand(.12,.88)*h;f.wait=rand(3,7)}
     const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy)||1,v=Math.min(d,u*2.2*dt*1.6);
     f.x+=dx/d*v+Math.cos(t*3+f.ph)*u*.4*dt;f.y+=dy/d*v+Math.sin(t*4.3+f.ph)*u*.55*dt;f.face=dx<0?-1:1
   }
   while(motes.length<wantMotes)motes.push({x:rand(0,1)*w,y:rand(0,1)*h,ph:rand(0,TAU),v:rand(4,12),size:rand(.4,1.1)});
   motes.length=Math.min(motes.length,wantMotes);
   for(const m of motes){m.y-=m.v*dt;m.x+=Math.sin(t*.7+m.ph)*6*dt;if(m.y<-20){m.y=h+20;m.x=rand(0,1)*w}}
   // Little star twinkles popping over the bushes and flower beds.
   const wantTw=Math.round(Math.min(16,w*h/26000));
   while(twinkles.length<wantTw)twinkles.push({x:rand(0,1)*w,y:rand(.05,1)*h,t:-rand(0,2.5),life:rand(.7,1.2),size:rand(.5,1),warm:Math.random()<.5});
   for(let i=twinkles.length-1;i>=0;i--){const k=twinkles[i];k.t+=dt;if(k.t>k.life)twinkles.splice(i,1)}
 }
 function star4(x,y,r,col){
   s.fillStyle=col;s.beginPath();
   for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,q=i%2?r*.16:r;s.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   s.closePath();s.fill()
 }
 function butterfly(f,t){
   const u=unit()*f.size,flap=Math.abs(Math.sin(t*14+f.ph));
   s.save();s.translate(f.x,f.y);s.scale(f.face||1,1);
   s.fillStyle='rgba(60,40,20,.18)';s.beginPath();s.ellipse(u*.2,u*2.4,u*.5,u*.16,0,0,TAU);s.fill();
   for(const side of [-1,1]){
     s.save();s.scale(side*(.25+.75*flap),1);
     s.fillStyle=f.col[0];s.beginPath();s.ellipse(u*.42,-u*.28,u*.5,u*.36,-.5,0,TAU);s.fill();
     s.fillStyle=f.col[1];s.beginPath();s.ellipse(u*.34,u*.24,u*.32,u*.24,.5,0,TAU);s.fill();
     s.fillStyle='rgba(255,255,255,.7)';s.beginPath();s.arc(u*.5,-u*.32,u*.1,0,TAU);s.fill();
     s.restore()
   }
   s.fillStyle='#5b3a2a';s.beginPath();s.ellipse(0,0,u*.08,u*.32,0,0,TAU);s.fill();
   s.restore()
 }
 function drawAir(t){
   const u=unit(),dark=night();
   s.globalCompositeOperation='lighter';
   for(const m of motes){
     const a=(dark?.75:.4)*(.55+.45*Math.sin(t*(dark?2.6:1.6)+m.ph)),z=u*m.size*(dark?.9:.7);
     s.globalAlpha=Math.max(0,a);s.drawImage(dark?art.firefly:art.mote,m.x-z,m.y-z,z*2,z*2)
   }
   for(const k of twinkles){
     if(k.t<0)continue;
     const a=Math.sin(Math.PI*k.t/k.life),z=u*k.size*(.5+.7*a);
     s.globalAlpha=a*.55;s.drawImage(art.mote,k.x-z*1.3,k.y-z*1.3,z*2.6,z*2.6);
     s.globalAlpha=a;star4(k.x,k.y,z,k.warm?'#fff3b0':'#ffffff')
   }
   s.globalCompositeOperation='source-over';
   for(const p of petals){
     s.globalAlpha=.92;s.save();s.translate(p.x,p.y);s.rotate(p.r);s.scale(1,.55+.45*Math.abs(Math.sin(p.r*1.7)));
     const z=u*p.size;s.drawImage(p.art,-z/2,-z/2,z,z);s.restore()
   }
   s.globalAlpha=1;
   for(const f of flies)butterfly(f,t)
 }

 // ------------------------------------------------------------------ loop
 function frame(now){
   raf=0;
   if(!on)return;
   raf=requestAnimationFrame(frame);
   if(document.hidden||area.closest('[hidden]')||!map.clientHeight)return;
   const dt=Math.min(.1,(now-(last||now))/1000),t=now/1000;last=now;
   fit();
   const dark=night();if(dark!==wasDark){wasDark=dark;area.classList.toggle('fxNight',dark)}
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   s.setTransform(dpr,0,0,dpr,0,0);s.clearRect(0,0,w,h);
   if(calm.matches){drawClouds();return}
   stepClouds(dt);stepWater(dt);stepAir(dt,t);
   drawClouds();drawWater();drawAir(t)
 }
 function attach(o){
   if(on)return;
   ({map,wrap,area}=o);
   ground??=document.createElement('canvas');ground.className='fxGround';ground.setAttribute('aria-hidden','true');
   sky??=document.createElement('canvas');sky.className='fxSky';sky.setAttribute('aria-hidden','true');
   map.querySelector('#land').after(ground);area.append(sky);
   if(!area.querySelector('.fxRays')){const r=document.createElement('i');r.className='fxRays';r.setAttribute('aria-hidden','true');area.append(r)}
   if(!area.querySelector('.fxFocus'))for(const k of ['top','bottom']){const f=document.createElement('i');f.className='fxFocus '+k;f.setAttribute('aria-hidden','true');area.append(f)}
   g=ground.getContext('2d');s=sky.getContext('2d');
   area.classList.add('fxOn');
   on=true;last=0;wasDark=null;if(!raf)raf=requestAnimationFrame(frame)
 }
 function detach(){
   on=false;if(raf)cancelAnimationFrame(raf);raf=0;
   ground?.remove();sky?.remove();area?.classList.remove('fxOn');area?.querySelectorAll('.fxFocus,.fxRays').forEach(f=>f.remove());area?.classList.remove('fxNight');
   glints.length=streaks.length=petals.length=flies.length=motes.length=0
 }
 return {attach,detach}
})();
