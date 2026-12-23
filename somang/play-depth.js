// Depth for the mini games: hazy hills far away, toys standing in the middle,
// something soft and near at the corners, and light that falls from one side.
// All of it is painted once and kept, so a rich view costs no more than a
// plain one: the games lay the finished pictures down.
globalThis.PlayDepth=(()=>{
 'use strict';
 const TAU=Math.PI*2;
 const sheet=(w,h,q=1)=>{const v=document.createElement('canvas');v.width=Math.max(1,Math.ceil(w*q));v.height=Math.max(1,Math.ceil(h*q));const c=v.getContext('2d');c.scale(q,q);c.imageSmoothingQuality='high';return [v,c]};
 const dice=seed=>{let a=seed*7919+13;return ()=>{a=(a*16807)%2147483647;return a/2147483647}};
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const mix=(a,b,k)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('')};
 // A ball of colour lit from the upper right.
 function ball(c,x,y,r,hi,body,lo){const g=c.createRadialGradient(x+r*.34,y-r*.42,r*.05,x,y,r*1.02);g.addColorStop(0,hi);g.addColorStop(.55,body);g.addColorStop(1,lo);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 // A cloud with a body: a shaded underside and tops in the sun.
 function cloud(c,x,y,s,hi='#ffffff',lo='#c9d8f2'){
   const P=[[-1.5,.16,.55],[1.5,.18,.52],[-.85,-.12,.80],[.9,-.08,.76],[0,-.42,1.04],[.45,.10,.72],[-.42,.12,.74]];
   c.save();c.beginPath();c.rect(x-s*3,y-s*3,s*6,s*3.62);c.clip();
   c.fillStyle=lo;c.beginPath();for(const [a,b,k] of P){c.moveTo(x+(a+k)*s,y+b*s);c.arc(x+a*s,y+b*s,s*k,0,TAU)}c.fill();
   for(const [a,b,k] of P){const X=x+(a+k*.16)*s,Y=y+(b-k*.20)*s,r=s*k*.92,g=c.createRadialGradient(X+r*.2,Y-r*.3,r*.1,X,Y,r);g.addColorStop(0,hi);g.addColorStop(.5,hi+'d0');g.addColorStop(1,hi+'00');c.fillStyle=g;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill()}
   c.restore()
 }
 // One fold of land: lit along its edge, deeper in colour towards its foot.
 function ridge(c,w,y,h,top,foot,rim,step=6){
   c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+step;x+=step)c.lineTo(x,y(x));c.lineTo(w,h);c.closePath();
   let m=1e9;for(let x=0;x<=w;x+=step*4)m=Math.min(m,y(x));
   const g=c.createLinearGradient(0,m,0,h);g.addColorStop(0,top);g.addColorStop(1,foot);c.fillStyle=g;c.fill();
   if(rim){c.save();c.clip();c.strokeStyle=rim;c.lineWidth=5;c.beginPath();for(let x=0;x<=w+step;x+=step)c.lineTo(x,y(x)+1);c.stroke();c.restore()}
 }
 const wave=(seed,a,l)=>x=>(Math.sin(x/l+seed)*.6+Math.sin(x/l*2.3+seed*1.7)*.28+Math.sin(x/l*4.9+seed*2.9)*.12)*a;
 // Sharp mountains with a sunny and a shaded face, snow on their tops.
 function peaks(c,w,base,n,H,col,dark,cap,D){
   for(let i=0;i<n;i++){
     const x=(i+.15+D()*.7)/n*w,h=H*(.55+D()*.5),r=h*(.75+D()*.35),t=[x+(D()-.5)*r*.2,base-h];
     const face=(pts,f)=>{c.fillStyle=f;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()};
     const m=[x-r*.12,base],g=c.createLinearGradient(0,base-h,0,base);g.addColorStop(0,col);g.addColorStop(1,mix(col,'#ffffff',.35));
     face([[x-r,base],t,[x+r,base]],g);const g2=c.createLinearGradient(0,base-h,0,base);g2.addColorStop(0,dark);g2.addColorStop(1,mix(dark,'#ffffff',.35));face([[x-r,base],t,[x-r*.02,base-h*.62],[x-r*.16,base-h*.38],m],g2);
     if(cap){const k=.27;face([t,[t[0]+(x+r-t[0])*k,base-h*(1-k)],[t[0]+r*.13,base-h*(1-k*.72)],[t[0]+r*.02,base-h*(1-k*1.25)],[t[0]-r*.10,base-h*(1-k*.8)],[t[0]+(x-r-t[0])*k,base-h*(1-k)]],cap)}
   }
 }
 const haze=(c,w,y0,y1,col,a=1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,col+'00');g.addColorStop(1,col+Math.round(a*255).toString(16).padStart(2,'0'));c.fillStyle=g;c.fillRect(0,y0,w,y1-y0)};
 // Light that falls in broad beams from a corner of the sky.
 function shafts(c,x,y,len,col,a,n=5,from=1.75,to=2.75){
   c.save();c.globalCompositeOperation='lighter';
   for(let i=0;i<n;i++){const k=from+(to-from)*(i+.2)/n,d=.035+.05*((i*37%10)/10),g=c.createRadialGradient(x,y,0,x,y,len);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(k-d)*len,y+Math.sin(k-d)*len);c.lineTo(x+Math.cos(k+d)*len,y+Math.sin(k+d)*len);c.fill()}
   c.restore()
 }
 // A toy seen through air (tint) or too near to be sharp (blur).
 function toyAs(pen,c,name,x,y,size,{tint='',k=0,blur=0,flip=false,alpha=1,f=0}={}){
   const a=pen.at(name);if(!a)return true;const s=size/a[8],w=a[3]*s,h=a[4]*s,pad=8+blur*2,q=blur?1/blur:2,[v,g]=sheet(w+pad*2,h+pad*2,q);
   if(!pen.toy(g,name,f,pad+a[6]*s,pad+a[7]*s,size))return false;
   if(tint){g.globalCompositeOperation='source-atop';g.globalAlpha=k;g.fillStyle=tint;g.fillRect(0,0,w+pad*2,h+pad*2)}
   let im=v;if(blur){const [v2,g2]=sheet(w+pad*2,h+pad*2,Math.min(1,2.2/blur));g2.drawImage(v,0,0,w+pad*2,h+pad*2);im=v2}
   c.save();c.globalAlpha*=alpha;c.imageSmoothingQuality='high';c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(im,-a[6]*s-pad,-a[7]*s-pad,w+pad*2,h+pad*2);c.restore();return true
 }
 // The shadow something tall throws over the ground, away from the light.
 function cast(c,x,y,w,len,a=.2,lean=-1,col='20,30,70'){
   c.save();c.translate(x,y);c.transform(1,0,lean*.9,.42,0,0);const g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.beginPath();c.ellipse(0,-len*.42,w*.5,len*.55,0,0,TAU);c.fill();c.restore()
 }
 // Blades of grass in a tuft.
 function tuft(c,x,y,s,cols,D){for(let i=0;i<7;i++){const a=(i-3)*.23+(D()-.5)*.2,h=s*(.6+D()*.6);c.fillStyle=cols[i%cols.length];c.beginPath();c.moveTo(x+(i-3)*s*.1-s*.05,y);c.quadraticCurveTo(x+(i-3)*s*.1+Math.sin(a)*h*.4,y-h*.6,x+(i-3)*s*.1+Math.sin(a)*h,y-Math.cos(a)*h);c.quadraticCurveTo(x+(i-3)*s*.12+Math.sin(a)*h*.4,y-h*.4,x+(i-3)*s*.1+s*.06,y);c.fill()}}
 function bloom(c,x,y,r,col,eye='#ffc93c'){c.fillStyle='rgba(30,70,40,.18)';c.beginPath();c.ellipse(x-r*.4,y+r*.7,r*1.5,r*.6,0,0,TAU);c.fill();for(let i=0;i<5;i++){const a=i*1.257-.3;ball(c,x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.62,r*.62,'#ffffff',col,mix(col,'#8a4a8a',.25))}ball(c,x,y,r*.42,'#fff3b0',eye,'#c98a1a')}
 // A pebble or a stone of a path, seen flat.
 function stone(c,x,y,rx,ry,hi,body,lo){c.fillStyle='rgba(40,30,60,.20)';c.beginPath();c.ellipse(x-rx*.08,y+ry*.34,rx*1.04,ry*1.02,0,0,TAU);c.fill();c.fillStyle=lo;c.beginPath();c.ellipse(x,y+ry*.16,rx,ry,0,0,TAU);c.fill();const g=c.createLinearGradient(x+rx*.6,y-ry,x-rx*.6,y+ry);g.addColorStop(0,hi);g.addColorStop(1,body);c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry*.92,0,0,TAU);c.fill()}

 // ------------------------------------------------------------------ towers
 // The five lands behind the towers: what is far, what stands between.
 // Ground of real stuff seen from above (art/tex-*.webp): one tile and its
 // neighbours meet without a seam.
 const tex=(pen,n)=>pen.picture('art/tex-'+n+'.webp');
 function tile(pen,c,n,x,y,w,h,size,turn=0){
   const im=tex(pen,n);if(!im)return false;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.imageSmoothingQuality='high';
   for(let i=0;i*size<w;i++)for(let j=0;j*size<h;j++)if(turn){c.save();c.translate(x+i*size+size,y+j*size);c.rotate(Math.PI/2);c.drawImage(im,0,0,size+.5,size+.5);c.restore()}else c.drawImage(im,x+i*size,y+j*size,size+.5,size+.5);c.restore();return true
 }
 // The same lying away from us: row by row, smaller towards (vx,vy).
 function tilt(pen,c,n,x0,x1,top,h,vx,vy,size,turn=0,deep=2.4){
   let im=tex(pen,n);if(!im)return false;const S=im.naturalWidth;if(turn){const [v,g]=sheet(S,S);g.translate(S,0);g.rotate(Math.PI/2);g.drawImage(im,0,0);im=v}
   c.save();c.imageSmoothingQuality='high';const A=(h-vy)**2/size*deep;
   for(let y=top;y<h;y+=1){const k=(y+.5-vy)/(h-vy),W=size*k,v=A/(y+.5-vy),q=((-v%1)+1)%1*S,n0=Math.floor((x0-vx)/W)-1;const thick=Math.min(S*.5,Math.max(1,A/(y+.5-vy)**2*S));const sy=Math.min(S-thick,q);for(let i=n0;vx+i*W<x1;i++)c.drawImage(im,0,sy,S,thick,vx+i*W,y,W+.6,1.6)}
   c.restore();return true
 }
 // The dots of a ground, for painting that goes dot by dot.
 function dots(pen,n,size=256){const K='dots'+n;if(dots[K])return dots[K];const im=tex(pen,n);if(!im)return null;const [v,g]=sheet(size,size);g.imageSmoothingQuality='high';g.drawImage(im,0,0,size,size);const d=g.getImageData(0,0,size,size).data;let m=[0,0,0];for(let i=0;i<d.length;i+=64)for(let j=0;j<3;j++)m[j]+=d[i+j];return dots[K]={d,size,mean:m.map(q=>q/(d.length/64))}}
 // Painted lands to stand far behind: [picture, x,y,w,h of the part, which side
 // of it matters most (0 left .. 1 right)], one part for tall and one for wide
 // screens, and the sky above it when the part is too low.
 const SCENE={
   valley:{tall:['storybook',514,0,508,742,.42],wide:['storybook-wide',0,420,1254,370,.5],sky:['#1f9df0','#5cc3fb']},
   bay:{tall:['bay',905,0,640,500,.62],wide:['bay',385,0,1287,500,.6],sky:['#1a94ea','#3ba9f2'],fade:.30},
   desert:{tall:['desert',380,60,560,600,.5],wide:['desert',0,130,1200,530,.5],sky:['#3aa4ec','#6cc2f2'],fade:.18},
   castle:{tall:['storybook',1026,0,508,1000,.45],wide:['storybook-wide',0,838,1254,414,.6],sky:['#6fc4e6','#8fd0ea']},
   night:{tall:['storybook',2,0,508,690,.4],wide:['storybook-wide',0,2,1254,392,.5],sky:['#140f3c','#1b1550']},
   vines:{tall:['grape',560,0,640,500,.6],wide:['grape',385,0,1287,500,.6],sky:['#2a9ae8','#58b8f2'],fade:.30},
   peaks:{tall:['sky',520,0,640,500,.6],wide:['sky',300,0,1372,500,.55],sky:['#0e0f3a','#1a1a58'],fade:.24}
 };
 function scene(pen,c,name,w,h){  // lay the land over w x h, its foot at the bottom
   const S=SCENE[name],[src,x,y,pw,ph,at]=w>h*.95?S.wide:S.tall,im=pen.picture('art/'+src+'.webp');
   let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,S.sky[0]);g.addColorStop(1,S.sky[1]);c.fillStyle=g;c.fillRect(0,0,w,h);if(!im)return false;
   const k=Math.max(w/pw,Math.min(h/ph,w/pw*1.7)),W=pw*k,H=ph*k,X=(w-W)*at,Y=h-H;c.imageSmoothingQuality='high';
   if(Y<1){c.drawImage(im,x,y,pw,ph,X,Y,W,H);return true}
   // too low: its own sky goes on upwards
   const [v,m]=sheet(w,H,Math.min(2,1/k+.2));m.imageSmoothingQuality='high';m.drawImage(im,x,y,pw,ph,X,0,W,H);m.globalCompositeOperation='destination-out';g=m.createLinearGradient(0,0,0,H*(S.fade||.2));g.addColorStop(0,'#000');g.addColorStop(.25,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=g;m.fillRect(0,0,w,H*(S.fade||.2));c.drawImage(v,0,Y,w,H);return true
 }
 // The painted ground: a piece of lawn, sand or cloud and its mirror, so that it
 // goes on without a seam. 512 wide.
 const TURF={lawn:['bay',250,530,560,190],sand:['desert',250,640,560,118],cloud:['storybook',1030,770,500,250],dusk:['sky',340,540,560,190]};
 function turf(pen,kind){
   const [src,x,y,w,h]=TURF[kind],im=pen.picture('art/'+src+'.webp');if(!im)return null;
   const K='turf'+kind;let v=turf[K];if(!v){let c;[v,c]=sheet(512,176,2);c.imageSmoothingQuality='high';c.drawImage(im,x,y,w,h,0,0,256.5,176);c.save();c.translate(512,0);c.scale(-1,1);c.drawImage(im,x,y,w,h,0,0,256.5,176);c.restore();turf[K]=v}return v
 }
 function lay(pen,c,kind,x0,x1,y,h){const v=turf(pen,kind);if(!v)return false;for(let x=Math.floor(x0/512)*512;x<x1;x+=511.5)c.drawImage(v,x,y,512,h);return true}

 const TOWER=[
   {scene:'valley',turf:'lawn',near:['#a9e27e','#63b84f'],air:'#e9f6ff',veil:.10,big:/apple|cherry|gfir/,stand:['tulips','apple','fence','hydra','cherry','sunflowers','mossrock','apple','tulips'],front:['tulips','hydra'],path:['#fff4dc','#dcc7a0','#a88a64'],blade:['#7cc24a','#4f9a3c','#a8dc6e'],cloud:['#ffffff','#c4d6f4']},
   {scene:'bay',turf:'sand',near:['#fff0c4','#ecc27c'],air:'#e2f7ff',veil:.10,big:/palm|beach/,stand:['palm','reef','beach','palm','urns','reef'],front:['reef','agave'],path:['#fffdf0','#ecd8ae','#bf9d6c'],cloud:['#ffffff','#b9dcf2'],sea:1},
   {scene:'desert',turf:'sand',near:['#ffe0a0','#e8ad60'],air:'#fff0d0',veil:.08,big:/palm|cacti/,stand:['cacti','urns','palm','sandrock','agave','cacti','urns'],front:['cacti','agave'],path:['#fff0d0','#dfb984','#a87a4c'],cloud:['#fffaf0','#f4d0a8']},
   {scene:'castle',turf:'cloud',near:['#ffffff','#f3d8f0'],air:'#fff2fb',veil:.08,big:/cherry/,stand:['cloudlet','cherry','cloudlet','hydra','cloudlet','lampost','cloudlet'],front:['cloudlet','cloudlet'],path:['#ffffff','#f3e2f4','#c9a9d8'],cloud:['#ffffff','#e6c9ee'],soft:1},
   {scene:'night',turf:'dusk',near:['#4f8a6a','#2c5a52'],air:'#3a2c74',veil:.10,big:/gfir|lampost/,stand:['lampost','glowshroom','gfir','hydra','crystal','gfir','mossrock'],front:['glowshroom','hydra'],path:['#c9c0d8','#8c84a8','#4a4468'],blade:['#3f7a5c','#2f5f50','#5f9a70'],cloud:['#8f78c8','#4a3a86'],night:1}
 ];
 function tower(pen,land,LK){
   const T=TOWER[land];let A=null,key='';
   // The strips: each wider than the screen by as far as it will be moved.
   function make(w,h,ground,span){
     const q=Math.min(w>700?1.5:2,(globalThis.devicePixelRatio||1)),D=dice(land*31+5),u=Math.max(.7,Math.min(1.25,h/844));let ok=true;const put=(...a)=>{if(!toyAs(pen,...a))ok=false};
     // far: the painted land itself, seen through a little air
     const Wf=w+span*.08+4,Hf=ground+26*u,[far,f]=sheet(Wf,Hf,Math.min(q,1.5));if(!scene(pen,f,T.scene,Wf,Hf))ok=false;
     let g=f.createLinearGradient(0,Hf*.35,0,Hf);g.addColorStop(0,T.air+'00');g.addColorStop(1,T.air+(T.night?'50':'70'));f.fillStyle=g;f.fillRect(0,0,Wf,Hf);f.fillStyle=T.air;f.globalAlpha=T.veil;f.fillRect(0,0,Wf,Hf);f.globalAlpha=1;
     // near: what stands just behind the towers
     const Wn=w+span*.45+4,Hn=250*u,[near,v]=sheet(Wn,Hn,q),lift=62*u,wn=wave(land+4,9*u,120*u);
     if(T.soft)for(let i=0;i<Wn/(70*u)+1;i++)put(v,'cloudlet',i*70*u,Hn-lift+wn(i*70*u)+26*u,(104+D()*34)*u,{flip:D()<.5});
     v.save();v.beginPath();v.moveTo(0,Hn);for(let x=0;x<=Wn+6;x+=6)v.lineTo(x,Hn-lift+wn(x)+(T.soft?12*u:0));v.lineTo(Wn,Hn);v.closePath();v.fillStyle=T.near[0];v.fill();v.clip();if(!lay(pen,v,T.turf,0,Wn,Hn-lift-12*u,120*u))ok=false;
     g=v.createLinearGradient(0,Hn-lift-9*u,0,Hn-lift+26*u);g.addColorStop(0,T.night?'rgba(190,220,255,.28)':'rgba(255,255,235,.55)');g.addColorStop(1,'rgba(255,255,255,0)');v.fillStyle=g;v.fillRect(0,0,Wn,Hn);v.restore();
     if(T.blade)for(let i=0;i<Wn/7/u;i++){const x=D()*Wn;tuft(v,x,Hn-lift+wn(x)+(1+D()*4)*u,(5+D()*5)*u,T.blade,D)}
     for(let i=0;i<Wn/70/u;i++){const x=(i+.2+D()*.6)*70*u,n=T.stand[i%T.stand.length],s=(T.big.test(n)?148:/fence/.test(n)?104:/cloudlet/.test(n)?78:80)*(.88+D()*.26)*u,y=Hn-lift+wn(x)+(10+D()*20)*u;if(!T.soft){cast(v,x,y,s*.30,s*.6,.22);pen.shade(v,x,y,s*.24,s*.07,.24)}put(v,n,x,y,s,{flip:D()<.5&&n!=='fence'});if(/lampost|crystal|glowshroom/.test(n)&&T.night)pen.lit(v,()=>pen.light(v,x+(n==='lampost'?s*.16:0),y-s*(n==='lampost'?.62:.34),s*.55,n==='lampost'?'255,205,110':'170,130,255',.6))}
     if(T.blade)for(let i=0;i<Wn/26/u;i++)tuft(v,D()*Wn,Hn-lift+(18+D()*30)*u,(7+D()*7)*u,T.blade,D);
     // very near, so near that it is soft
     const fr=T.front.map((n,i)=>{const [p,x]=sheet(190*u,150*u,1);const k=i?.62:.38;if(!toyAs(pen,x,n,190*u*k,146*u,190*u,{blur:5,flip:!!i,tint:T.night?'#1a1040':land===3?'#ffffff':'#2f5a3a',k:T.night?.45:land===3?.1:.10}))ok=false;if(!toyAs(pen,x,T.front[1-i],190*u*(i?.2:.8),158*u,150*u,{blur:6,tint:T.night?'#1a1040':'#2f5a3a',k:T.night?.5:.12}))ok=false;return p});
     A={far,near,fr,w,h,u,q,ground,Wf,Wn,Hf,Hn,lift,ok,t:performance.now()};return A
   }
   // The ground the towers stand on, in their own space.
   function floor(c,x0,x1,deep,at){
     c.fillStyle=T.near[1];c.fillRect(x0,-9,x1-x0,deep+20);const H=Math.max(140,deep+12);lay(pen,c,T.turf,x0,x1,-9,H);
     let g=c.createLinearGradient(0,-9,0,24);g.addColorStop(0,T.night?'rgba(190,220,255,.34)':'rgba(255,255,235,.72)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x0,-9,x1-x0,34);
     g=c.createLinearGradient(0,20,0,H);g.addColorStop(0,'rgba(20,40,60,0)');g.addColorStop(1,T.night?'rgba(10,8,40,.45)':T.soft?'rgba(190,120,200,.16)':'rgba(30,60,30,.20)');c.fillStyle=g;c.fillRect(x0,20,x1-x0,H);
     for(let k=Math.floor(x0/92)-1;k<x1/92+1;k++){
       const D=dice(((k%977)+977)%977+land*7+1),a=k*92;for(let i=0;i<4;i++)D();
       if(T.blade)for(let i=0;i<5;i++)tuft(c,a+i*18.4+D()*12,-6+D()*3,6+D()*5,T.blade,D);
       if(land===0){tuft(c,a+D()*92,20+D()*62,10+D()*5,T.blade,D);for(let i=0;i<2;i++)bloom(c,a+D()*92,20+D()*68,2.4+D()*1.6,['#ff9ac0','#ffffff','#ffffff','#ffd86a'][Math.floor(D()*4)])}
       if(T.night&&D()<.6){const x=a+D()*92,y=26+D()*60;pen.lit(c,()=>pen.light(c,x,y,14,'255,220,140',.7));ball(c,x,y,1.8,'#ffffff','#fff0c0','#ffc860')}
       if(T.sea&&D()<.8)stone(c,a+D()*92,24+D()*62,4+D()*3,2.8+D()*1.6,'#fff6ee',['#f7b9a8','#f3dcb4','#cfe6ea'][Math.floor(D()*3)],'#b98a74');
       if(D()<.45&&!T.soft)stone(c,a+D()*92,22+D()*66,4+D()*4,2.6+D()*2,...T.path)
     }
     // a path of stones runs from every door towards us
     for(const X of at){if(X<x0-160||X>x1+160)continue;const D=dice(Math.round(Math.abs(X))+3);for(let j=0;j<7;j++){const y=30+j*13+j*j*1.6,s=1+j*.16;if(y>deep+20)break;for(const i of j%2?[-.5,.5]:[-1,0,1])stone(c,X+i*24*s+(D()-.5)*5,y+(D()-.5)*3,10.5*s*(.86+D()*.25),4.7*s,...T.path)}
       // the shade the tower throws
       const g2=c.createLinearGradient(X+90,0,X-230,60);g2.addColorStop(0,'rgba(20,20,70,.34)');g2.addColorStop(1,'rgba(20,20,70,0)');c.fillStyle=g2;c.beginPath();c.moveTo(X+104,-4);c.lineTo(X-108,-4);c.lineTo(X-260,46);c.quadraticCurveTo(X-60,64,X+70,26);c.closePath();c.fill()}
   }
   function paint(c,move){const o=A,x=k=>-Math.min(move*k,1e6);c.drawImage(o.far,x(.08),0,o.Wf,o.Hf);c.drawImage(o.near,x(.45),o.ground-o.Hn+o.lift-22*o.u,o.Wn,o.Hn)}
   return {
     T,floor,paint,
     ready(w,h,ground,span){const k=[w,h,Math.round(ground),Math.round(span)].join();if(!A||k!==key||!A.ok&&performance.now()-A.t>500){key=k;make(w,h,ground,span)}return A},
     // the soft things at the corners slide by faster than all the rest
     front(c,move){if(!A)return;const u=A.u,W=190*u,H=150*u,d=Math.sin(move*.006)*26*u;c.drawImage(A.fr[0],-70*u-d,A.h-H*.70,W,H);c.drawImage(A.fr[1],A.w-W+70*u-d,A.h-H*.68,W,H)}
   }
 }
 // What makes a room hollow: shade under the ceiling and in the corner, a beam
 // from the window or the glow of the torches on the floor.
 const INNER=[['p',-.30],['p',.32],['s',-.20],['s',.18],['d',.20],['d',0],['v',0],['v',0],['n',0],['n',0],['g',-.20],['g',.18]];
 function inner(pen,land,odd,RW,RH){
   const [kind,wx]=INNER[land*2+odd];
   return pen.stamp('inner'+land+odd,RW,RH+4,c=>{
     const L=-RW/2+9,R=RW/2-9,T=-RH/2,B=RH/2-7;c.save();c.beginPath();c.rect(L,T,R-L,B-T);c.clip();
     let g=c.createLinearGradient(0,T,0,T+34);g.addColorStop(0,'rgba(30,14,60,.34)');g.addColorStop(1,'rgba(30,14,60,0)');c.fillStyle=g;c.fillRect(L,T,R-L,34);
     g=c.createLinearGradient(L,0,L+46,0);g.addColorStop(0,'rgba(30,14,60,.26)');g.addColorStop(1,'rgba(30,14,60,0)');c.fillStyle=g;c.fillRect(L,T,46,B-T);
     g=c.createLinearGradient(R,0,R-26,0);g.addColorStop(0,'rgba(30,14,60,.18)');g.addColorStop(1,'rgba(30,14,60,0)');c.fillStyle=g;c.fillRect(R-26,T,26,B-T);
     g=c.createLinearGradient(0,B-24,0,B-9);g.addColorStop(0,'rgba(40,14,40,0)');g.addColorStop(1,'rgba(40,14,40,.20)');c.fillStyle=g;c.fillRect(L,B-24,R-L,15);
     if(kind==='n'){for(const x of[-RW*.37,RW*.34]){g=c.createRadialGradient(x,T+30,2,x,T+34,66);g.addColorStop(0,'rgba(255,190,90,.50)');g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.fillRect(L,T,R-L,B-T)}}
     else if(kind==='v'){g=c.createRadialGradient(0,B,8,0,B,RW*.55);g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(L,T,R-L,B-T)}
     else{const x=wx*RW,d=wx>.1?-1:1;g=c.createLinearGradient(x,T+20,x+d*56,B);g.addColorStop(0,'rgba(255,252,220,.52)');g.addColorStop(1,'rgba(255,248,200,.10)');c.fillStyle=g;c.beginPath();c.moveTo(x-15,T+16);c.lineTo(x+15,T+16);c.lineTo(x+d*66+28,B);c.lineTo(x+d*66-28,B);c.fill();c.fillStyle='rgba(255,250,210,.36)';c.beginPath();c.ellipse(x+d*66,B-5,31,6,0,0,TAU);c.fill()}
     c.restore()
   },2)
 }
 const SIDE=[['#a86f45','#6e4428'],['#e9ddc8','#b3a48c'],['#b0703c','#74461f'],['#f1e6d0','#bcab90'],['#6b4a58','#3a2632'],['#8f5c36','#5a371e']];
 const side=(pen,k,RH)=>pen.stamp('side'+k,16,RH+4,c=>{const [a,b]=SIDE[k],g=c.createLinearGradient(-7,0,7,0);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.moveTo(-7,-RH/2);c.lineTo(6,-RH/2);c.lineTo(6,RH/2-7);c.lineTo(-7,RH/2);c.fill();c.fillStyle='#ffffff50';c.fillRect(-7,-RH/2,13,3);c.fillStyle='rgba(20,10,50,.25)';c.fillRect(-7,-RH/2+3,13,4);c.fillStyle='rgba(20,10,50,.16)';for(let i=0;i<4;i++)c.fillRect(i%2?-4:0,-RH/2+22+i*24,5,9)},2);

 // -------------------------------------------------------------------- snow
 // Snow with folds: every drift has a sunny brow and a blue hollow under it.
 function snow(c,size,ground,ink,seed,pen){
   if(pen&&tile(pen,c,'snow',0,0,size,size,size)){c.globalCompositeOperation='multiply';c.fillStyle=mix(ground[0],'#ffffff',.30);c.fillRect(0,0,size,size);c.globalCompositeOperation='source-over';return true}
   const D=dice(seed+3);c.fillStyle=ground[0];c.fillRect(0,0,size,size);
   const all=(x,y,f)=>{for(const a of[-size,0,size])for(const b of[-size,0,size])f(x+a,y+b)};
   for(let i=0;i<22;i++){const x=D()*size,y=D()*size,r=26+D()*46;all(x,y,(x,y)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ground[1]);g.addColorStop(1,ground[1]+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)})}
   // drawn small and laid down large: wind-blown, without a hard edge
   const [soft,o]=sheet(size,size,.3);
   for(let i=0;i<7;i++){const x=D()*size,y=D()*size,l=44+D()*46,b=9+D()*9,t=(D()-.5)*.4;for(const a of[-size,0,size])for(const e of[-size,0,size]){o.save();o.translate(x+a,y+e);o.rotate(t);
     let g=o.createLinearGradient(0,0,0,b*1.7);g.addColorStop(0,ink+'78');g.addColorStop(1,ink+'00');o.fillStyle=g;o.beginPath();o.ellipse(0,b*.5,l,b*1.3,0,0,TAU);o.fill();
     g=o.createLinearGradient(0,-b*1.4,0,b*.3);g.addColorStop(0,'#ffffff00');g.addColorStop(1,'#ffffffe0');o.fillStyle=g;o.beginPath();o.ellipse(l*.06,-b*.35,l*.92,b*.8,0,0,TAU);o.fill();o.restore()}}
   c.imageSmoothingQuality='high';c.drawImage(soft,0,0,size,size);
   for(let i=0;i<60;i++){const x=4+D()*(size-8),y=4+D()*(size-8);c.fillStyle='rgba(255,255,255,'+(.4+D()*.6)+')';c.beginPath();c.arc(x,y,.6+D()*1.3,0,TAU);c.fill()}
   for(let i=0;i<5;i++){const x=12+D()*(size-24),y=12+D()*(size-24),r=3+D()*3;c.fillStyle='#ffffff';c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.fill()}
 }
 // One soft mound of snow.
 const mound=(pen,ink)=>pen.stamp('mound'+ink,92,54,c=>{
   let g=c.createRadialGradient(-8,9,3,-4,8,40);g.addColorStop(0,ink+'c0');g.addColorStop(1,ink+'00');c.save();c.scale(1,.46);c.fillStyle=g;c.fillRect(-50,-40,100,90);c.restore();
   g=c.createLinearGradient(14,-14,-10,13);g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#ffffff');g.addColorStop(1,mix('#ffffff',ink,.42));c.fillStyle=g;c.beginPath();c.moveTo(-33,7);c.bezierCurveTo(-28,-8,-12,-14,4,-14);c.bezierCurveTo(20,-14,30,-4,34,7);c.bezierCurveTo(20,13,-20,13,-33,7);c.fill();
   c.fillStyle='#ffffff';c.beginPath();c.ellipse(9,-7,13,4,.12,0,TAU);c.fill()
 },1.5);
 // The long shadow of a tree on the snow, and one that a fire throws.
 const long=(pen,ink)=>pen.stamp('long'+ink,150,90,c=>{c.translate(66,-32);c.transform(1,0,0,1,0,0);c.rotate(-.44);const g=c.createLinearGradient(0,0,-138,0);g.addColorStop(0,ink+'e0');g.addColorStop(.6,ink+'80');g.addColorStop(1,ink+'00');c.fillStyle=g;c.beginPath();c.moveTo(4,-13);c.bezierCurveTo(-30,-32,-60,-27,-134,-3);c.bezierCurveTo(-60,27,-30,30,4,13);c.closePath();c.fill()},1);
 const flung=pen=>pen.stamp('flung',120,44,c=>{const g=c.createLinearGradient(-58,0,58,0);g.addColorStop(0,'rgba(24,40,60,.62)');g.addColorStop(1,'rgba(24,40,60,0)');c.fillStyle=g;c.beginPath();c.moveTo(-54,-9);c.bezierCurveTo(-20,-13,10,-19,58,-16);c.lineTo(58,16);c.bezierCurveTo(10,19,-20,13,-54,9);c.quadraticCurveTo(-60,0,-54,-9);c.fill()},1);
 // Branches so near to the eye that they blur, at two corners.
 function boughs(pen,name,k){
   const A=[0,1].map(i=>{const [v,c]=sheet(200,190,1);const ok=toyAs(pen,c,name,i?128:72,196,250,{blur:6,flip:!!i,tint:'#1c2f66',k:.12+k*.72})&&toyAs(pen,c,name,i?40:166,214,190,{blur:7,tint:'#1c2f66',k:.16+k*.72});return ok&&v});
   return A[0]&&A[1]&&A
 }
 // Ice with a thickness: a snowy rim, a dark edge, cracks and long gleams.
 const ice=pen=>pen.stamp('icepool',230,230,c=>{
   const E=(r,f,dy=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(0,dy,r,r,0,0,TAU);c.fill()};
   E(110,'rgba(90,140,210,.35)',4);E(108,'#ffffff');E(100,'#5fa6dc');c.save();c.beginPath();c.arc(0,0,100,0,TAU);c.clip();
   let g=c.createLinearGradient(30,-90,-30,100);g.addColorStop(0,'#8fd2f6');g.addColorStop(.5,'#c4ecff');g.addColorStop(1,'#e9f9ff');c.fillStyle=g;c.beginPath();c.arc(0,9,97,0,TAU);c.fill();
   for(const [x,y,r] of[[-40,30,46],[46,-14,38],[10,58,30]]){g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(70,150,220,.38)');g.addColorStop(1,'rgba(70,150,220,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
   c.fillStyle='rgba(255,255,255,.42)';for(const [x,k] of[[-50,18],[-20,7],[52,12]]){c.beginPath();c.moveTo(x-k,100);c.lineTo(x+k,100);c.lineTo(x+k+70,-100);c.lineTo(x-k+70,-100);c.fill()}
   c.strokeStyle='#ffffff';c.lineCap='round';c.lineJoin='round';for(const p of[[-70,-10,-42,2,-30,-14,-6,-4],[-42,2,-36,22,-20,34],[20,40,38,30,62,38],[38,30,42,12]]){c.lineWidth=2.2;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
   c.restore()
 },1.4);

 // ------------------------------------------------------------------- shops
 // Boards of wood, seen from above, with a grain.
 function wood(c,x,y,w,h,hi,lo,D,rows=3,pen=null){
   if(pen&&tile(pen,c,'planks',x,y,w,h,h/rows*6)){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,hi);g.addColorStop(1,lo);c.save();c.globalCompositeOperation='soft-light';c.fillStyle=g;c.fillRect(x,y,w,h);c.globalCompositeOperation='source-over';c.globalAlpha=.34;c.fillRect(x,y,w,h);c.restore();return}
   const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,hi);g.addColorStop(1,lo);c.fillStyle=g;c.fillRect(x,y,w,h);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const dark=mix(lo,'#7a3f14',.45);
   for(let r=0;r<rows;r++){const Y=y+h*r/rows,H=h/rows;c.fillStyle=(r%2?'#ffffff':'#7a3f14')+'0e';c.fillRect(x,Y,w,H);for(let i=0;i<w/26;i++){const a=x+D()*w,b=Y+D()*H,l=16+D()*60;c.strokeStyle=dark+(D()<.5?'2c':'1c');c.lineWidth=.7+D();c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+l/2,b+(D()-.5)*3,a+l,b);c.stroke()}
     if(r){c.fillStyle=dark+'50';c.fillRect(x,Y-.8,w,1.4);c.fillStyle='#ffffff50';c.fillRect(x,Y+.6,w,1)}for(let q=x+D()*130;q<x+w;q+=110+D()*120){c.fillStyle=dark+'48';c.fillRect(q,Y,1.4,H)}}
   c.restore()
 }
 // A floor of tiles running away to a point.
 function tiles(c,w,y0,y1,vx,vy,n,A,B){
   const X=(i,y)=>vx+(i-n/2)*(w*1.9/n)*(y-vy)/(y1-vy),ys=[];let y=y1,s=(y1-y0)*.30;while(y>y0){ys.push(y);y-=s;s*=.74;if(s<4)break}ys.push(y0);
   for(let j=0;j<ys.length-1;j++)for(let i=0;i<n;i++){c.fillStyle=(i+j)%2?A:B;c.beginPath();c.moveTo(X(i,ys[j]),ys[j]);c.lineTo(X(i+1,ys[j]),ys[j]);c.lineTo(X(i+1,ys[j+1]),ys[j+1]);c.lineTo(X(i,ys[j+1]),ys[j+1]);c.fill()}
   c.lineWidth=1.2;c.strokeStyle='#ffffff70';for(let j=1;j<ys.length-1;j++){c.beginPath();c.moveTo(0,ys[j]);c.lineTo(w,ys[j]);c.stroke()}
 }
 function shop(pen,c,w,h,L,ch,tint,wall){
   const D=dice(9),[pale,body,deep]=tint,y=L.cy,u=Math.min(1.2,h/844);
   c.fillStyle=pale;c.fillRect(0,0,w,h);
   if(wall){const H=Math.max(y*1.16,w*wall.height/wall.width),W=H*wall.width/wall.height;c.drawImage(wall,w/2-W/2,y*1.07-H,W,H)}
   // the shade at the top of the wall and behind the counter
   let g=c.createLinearGradient(0,0,0,y*.42);g.addColorStop(0,mix(deep,'#5a2a30',.4)+'7a');g.addColorStop(1,deep+'00');c.fillStyle=g;c.fillRect(0,0,w,y*.42);
   g=c.createLinearGradient(0,y-86*u,0,y);g.addColorStop(0,mix(deep,'#6a3a20',.3)+'00');g.addColorStop(1,mix(deep,'#6a3a20',.3)+'aa');c.fillStyle=g;c.fillRect(0,y-86*u,w,86*u+2);
   for(const s of[0,1]){g=c.createLinearGradient(s?w:0,0,s?w-w*.24:w*.24,0);g.addColorStop(0,mix(deep,'#5a2a30',.4)+'50');g.addColorStop(1,deep+'00');c.fillStyle=g;c.fillRect(0,0,w,y)}
   // the sun through the window
   {const [b,x]=sheet(w,h,.16);x.globalCompositeOperation='lighter';for(const [a,k] of[[-.085,.075],[.085,.075]]){const X=w*(.5+a),q=x.createLinearGradient(X,y*.40,X-w*.42,y+ch);q.addColorStop(0,'rgba(255,236,170,.18)');q.addColorStop(1,'rgba(255,226,140,.07)');x.fillStyle=q;x.beginPath();x.moveTo(X-w*k,y*.36);x.lineTo(X+w*k,y*.36);x.lineTo(X+w*(k*1.7-.36),y+ch);x.lineTo(X-w*(k*1.7+.36),y+ch);x.fill()}
    c.imageSmoothingQuality='high';c.globalCompositeOperation='lighter';c.drawImage(b,0,0,w,h);pen.light(c,w*.5,y*.45,Math.min(w,h)*.46,'255,236,170',.05);c.globalCompositeOperation='source-over'}
   // the kitchen floor and the shade of the counter on it
   tiles(c,w,y+ch,h,w/2,y-h*.26,10,mix(pale,body,.34),mix(pale,'#ffffff',.55));
   g=c.createLinearGradient(0,y+ch,0,h);g.addColorStop(0,mix(deep,'#5a2a30',.35)+'8c');g.addColorStop(.22,deep+'26');g.addColorStop(.6,'#ffffff10');g.addColorStop(1,deep+'40');c.fillStyle=g;c.fillRect(0,y+ch,w,h-y-ch);
   pen.lit(c,()=>pen.light(c,w*.46,y+ch+(h-y-ch)*.42,w*.7,'255,246,214',.24,(h-y-ch)*.42));
   // the counter: a board with a thick rounded lip, a cloth hanging from it
   wood(c,0,y,w,ch-12,mix('#fff4dc',pale,.3),mix('#f0c88e',body,.18),D,2,pen);
   g=c.createLinearGradient(0,y,0,y+ch*.5);g.addColorStop(0,'#ffffffb0');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,y,w,ch*.5);c.fillStyle='#ffffff';c.fillRect(0,y,w,3);c.fillStyle='#8a4a1c40';c.fillRect(0,y+3,w,2);
   pen.lit(c,()=>{pen.light(c,w*.26,y+ch*.42,w*.28,'255,240,180',.46,ch*.38)});
   g=c.createLinearGradient(0,y+ch-14,0,y+ch+2);g.addColorStop(0,'#fff8e8');g.addColorStop(.35,mix('#f2c88c',body,.2));g.addColorStop(1,mix('#a8642c',deep,.4));c.fillStyle=g;c.fillRect(0,y+ch-14,w,16);
   const n=Math.ceil(w/40)+1;for(let i=0;i<n;i++){const x=i*40-((n*40-w)/2),m=i%2;c.save();c.shadowColor='#5a2a1066';c.shadowBlur=8;c.shadowOffsetY=5;c.beginPath();c.moveTo(x,y+ch);c.lineTo(x+40,y+ch);c.lineTo(x+40,y+ch+6);c.arc(x+20,y+ch+6,20,0,Math.PI);c.closePath();g=c.createLinearGradient(0,y+ch,0,y+ch+26);g.addColorStop(0,m?'#e9dccb':deep);g.addColorStop(.3,m?'#ffffff':body);g.addColorStop(1,m?'#efe2d2':mix(body,deep,.55));c.fillStyle=g;c.fill();c.restore();c.strokeStyle=m?body+'90':'#ffffffa0';c.lineWidth=1.6;c.setLineDash([4,3]);c.beginPath();c.arc(x+20,y+ch+5,15.5,.15,Math.PI-.15);c.stroke();c.setLineDash([])}
   // the work table under the keys
   const ks=L.keys.filter(q=>!q.big);if(ks.length){const x0=Math.max(-20,Math.min(...ks.map(q=>q.x))-12),x1=Math.min(w+20,Math.max(...ks.map(q=>q.x+q.w))+12),t=Math.min(...ks.map(q=>q.y))-11;c.save();c.shadowColor='#4a200a70';c.shadowBlur=16;c.shadowOffsetY=-3;pen.round(c,x0,t,x1-x0,h-t+40,20);c.fillStyle='#c98a4c';c.fill();c.restore();c.save();pen.round(c,x0,t,x1-x0,h-t+40,20);c.clip();wood(c,x0,t,x1-x0,h-t+4,mix('#e8b67c',body,.16),mix('#a8683a',deep,.22),D,4,pen);g=c.createLinearGradient(0,t,0,t+26);g.addColorStop(0,'#fff2d8c0');g.addColorStop(.16,'#fff2d880');g.addColorStop(.18,'#6a30104a');g.addColorStop(1,'#6a301000');c.fillStyle=g;c.fillRect(x0,t,x1-x0,26);
     for(const q of ks){c.fillStyle='#4a200a3c';pen.round(c,q.x-4,q.y-2,q.w+8,q.h+11,Math.min(24,q.h*.33));c.fill()}c.restore()}
 }
 // A plate with a rim and a well.
 const plate=(pen,ring)=>pen.stamp('plate'+ring,200,84,c=>{
   const E=(rx,ry,f,dy=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(0,dy,rx,ry,0,0,TAU);c.fill()};let g=c.createRadialGradient(-8,14,20,-8,12,98);g.addColorStop(0,'rgba(90,40,10,.42)');g.addColorStop(1,'rgba(90,40,10,0)');c.save();c.scale(1,.38);c.fillStyle=g;c.beginPath();c.arc(-6,28,98,0,TAU);c.fill();c.restore();
   E(88,31,'#cfc4c0',4);g=c.createLinearGradient(60,-30,-60,30);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#efe8ea');E(88,30.5,g);c.strokeStyle=ring;c.lineWidth=4;c.beginPath();c.ellipse(0,0,76,25.4,0,0,TAU);c.stroke();g=c.createLinearGradient(40,-22,-40,22);g.addColorStop(0,'#d9d0d6');g.addColorStop(.4,'#f6f2f4');g.addColorStop(1,'#ffffff');E(60,19,g,1);E(56,16.6,'#ffffff',3);c.strokeStyle='#ffffff';c.lineWidth=2.4;c.beginPath();c.ellipse(0,-1,84,28,0,Math.PI*1.1,Math.PI*1.45);c.stroke()
 },2);

 // ------------------------------------------------------------------- stage
 // What the drummers see behind them and stand on.
 function stage(pen,c,W,h,G,look,L,props){
   const D=dice(L*31+7),cx=W/2,fl=G.floor,u=Math.min(1.25,h/420);let ok=true;const put=(...a)=>{if(!toyAs(pen,...a))ok=false};
   const back=fl-h*.06,BACK=['valley','bay','castle','night','peaks'][L];c.save();c.beginPath();c.rect(0,0,W,back);c.clip();if(!scene(pen,c,BACK,W,back))ok=false;c.restore();
   let g=c.createLinearGradient(0,back*.3,0,back);g.addColorStop(0,'rgba(255,240,220,0)');g.addColorStop(1,L<3?'rgba(255,244,226,.42)':'rgba(40,20,80,.30)');c.fillStyle=g;c.fillRect(0,0,W,back);
   {const [b,x]=sheet(W,back,.16);x.translate(cx,back*.9);for(let i=0;i<14;i++){x.fillStyle='rgba('+look.ray+','+(L<3?.16:.10)+')';x.beginPath();x.moveTo(0,0);x.arc(0,0,Math.hypot(W,h),Math.PI+i/14*Math.PI,Math.PI+(i+.5)/14*Math.PI);x.fill()}c.imageSmoothingQuality='high';c.drawImage(b,0,0,W,back)}
   // bushes and flowers along the back edge of the stage
   for(let i=0,n=Math.ceil(W/54);i<=n;i++){const x=(i+(D()-.5)*.3)/n*W,k=Math.abs(x-cx)/(W/2),q=props[i%props.length];put(c,q,x,fl-h*(.115-.02*k*k)+6*u,(30+k*22)*(.9+D()*.3)*u,{flip:D()<.5})}
   // the boards of the stage run away from us
   const top=fl-h*.11,T=x=>{const k=(x-cx)/(W*.78);return h-(h-top)*Math.sqrt(Math.max(0,1-k*k))};
   c.save();c.beginPath();c.moveTo(0,h);for(let x=0;x<=W;x+=6)c.lineTo(x,T(x));c.lineTo(W,h);c.closePath();c.shadowColor='#2a083a80';c.shadowBlur=16;c.shadowOffsetY=-3;g=c.createLinearGradient(0,top,0,h);g.addColorStop(0,mix(look.floor[0],'#ffffff',.12));g.addColorStop(1,look.floor[1]);c.fillStyle=g;c.fill();c.shadowColor='transparent';c.clip();
   if(tilt(pen,c,'planks',0,W,top-4,h,cx,top-h*.42,Math.min(W*.62,430),1,1.5)){c.globalCompositeOperation='soft-light';c.fillStyle=look.floor[L<3?0:1];c.globalAlpha=L<3?.55:.9;c.fillRect(0,top-4,W,h);c.globalAlpha=1;c.globalCompositeOperation='source-over';g=c.createLinearGradient(0,top,0,h);g.addColorStop(0,L<3?'rgba(255,236,200,.36)':'rgba(120,80,160,.30)');g.addColorStop(1,'rgba(90,40,20,.10)');c.fillStyle=g;c.fillRect(0,top-4,W,h)}else ok=false;
   pen.lit(c,()=>{pen.light(c,cx,fl+4,W*.44,look.ray,L<2?.24:.40,(h-top)*.62);pen.light(c,cx,fl+2,W*.24,'255,244,210',L<2?.20:.34,(h-top)*.34)});c.restore();
   c.strokeStyle='#ffffff90';c.lineWidth=2.4;c.beginPath();for(let x=0;x<=W;x+=6)c.lineTo(x,T(x));c.stroke();
   // two lamps high in the corners send their beams to the middle
   {const [b,x]=sheet(W,h,.2);for(const s of[-1,1]){const X=cx+s*Math.min(W*.42,420),Y=-10;g=x.createLinearGradient(X,Y,cx-s*W*.02,fl);g.addColorStop(0,'rgba(255,244,206,'+(L<2?.34:.46)+')');g.addColorStop(1,'rgba(255,244,206,.03)');x.fillStyle=g;x.beginPath();x.moveTo(X-8,Y);x.lineTo(X+8,Y);x.lineTo(cx+W*.20-s*W*.03,fl+8);x.lineTo(cx-W*.20-s*W*.03,fl+8);x.fill()}c.imageSmoothingQuality='high';c.globalCompositeOperation='lighter';c.drawImage(b,0,0,W,h);c.globalCompositeOperation='source-over'}
   // curtains with deep folds, a gold band, and their shade on the boards
   const ww=Math.min(W*.135,74);
   for(const s of[-1,1]){const X=k=>s<0?k:W-k,n=5,low=fl+6*u;
     g=c.createLinearGradient(X(ww*.7),0,X(ww*2),0);g.addColorStop(0,'rgba(50,8,50,.42)');g.addColorStop(1,'rgba(50,8,50,0)');c.fillStyle=g;c.fillRect(Math.min(X(ww*.7),X(ww*2)),0,ww*1.3,h);
     for(let i=n-1;i>=0;i--){const a=ww*i/n,b=ww*(i+1)/n;g=c.createLinearGradient(X(a),0,X(b),0);g.addColorStop(0,'#7c1238');g.addColorStop(.38,'#ff6a7e');g.addColorStop(.6,'#d43758');g.addColorStop(1,'#7c1238');c.fillStyle=g;c.beginPath();c.moveTo(X(a),0);c.lineTo(X(b),0);c.quadraticCurveTo(X(b-2),low*.38,X(b*.74),low*.56);c.quadraticCurveTo(X(b*.98),low*.78,X(b*1.14),low+i);c.quadraticCurveTo(X((a+b)*.57),low+7,X(a*1.14),low+i-1);c.quadraticCurveTo(X(a*.98),low*.78,X(a*.74),low*.56);c.quadraticCurveTo(X(a),low*.38,X(a),0);c.fill()}
     g=c.createLinearGradient(0,low*.54,0,low*.60);g.addColorStop(0,'#fff0a8');g.addColorStop(.5,'#f0ae34');g.addColorStop(1,'#a8620e');c.fillStyle=g;c.beginPath();c.moveTo(X(0),low*.55);c.quadraticCurveTo(X(ww*.4),low*.60,X(ww*.80),low*.545);c.lineTo(X(ww*.80),low*.575);c.quadraticCurveTo(X(ww*.4),low*.635,X(0),low*.585);c.fill()}
   // small lamps along the front of the stage
   const m=Math.max(5,Math.round(W/64));for(let i=0;i<m;i++){const x=W*(i+.5)/m,y=h-G.lane/2-5;pen.lit(c,()=>{pen.light(c,x,y-7,30,'255,226,140',.8);pen.light(c,x,y-34,34,'255,226,140',.22,48)});ball(c,x,y-3,6.4,'#ffffff','#ffe89a','#e8a02e');c.fillStyle='#8a4a1c';pen.round(c,x-7.5,y,15,7,3);c.fill();c.fillStyle='#d99a4a';c.fillRect(x-6,y+1,12,2)}
   return ok
 }
 // The boards the big drum stands on.
 function boards(pen,c,W,top,H,G,look,props){
   const D=dice(5),cx=G.cx,cy=G.cy,R=G.r,vy=top-(H-top)*1.1,hi=mix('#ffdfa8',look.floor[0],.35),lo=mix('#d08a4c',look.floor[1],.4);let ok=true;
   let g=c.createLinearGradient(0,top,0,H);g.addColorStop(0,lo);g.addColorStop(.35,hi);g.addColorStop(1,lo);c.fillStyle=g;c.fillRect(0,top,W,H-top);
   if(tile(pen,c,'planks',cx-Math.ceil(W/2/330)*330,top,Math.ceil(W/2/330)*660,H-top,330)){c.globalCompositeOperation='soft-light';c.fillStyle=look.floor[0];c.globalAlpha=.6;c.fillRect(0,top,W,H-top);c.globalAlpha=1;c.globalCompositeOperation='source-over'}else ok=false;
   g=c.createLinearGradient(0,top,0,top+44);g.addColorStop(0,'rgba(50,14,40,.62)');g.addColorStop(1,'rgba(50,14,40,0)');c.fillStyle=g;c.fillRect(0,top,W,44);
   pen.lit(c,()=>pen.light(c,cx,cy-R*.1,Math.max(R*1.7,W*.6),'255,236,180',.42));
   g=c.createRadialGradient(cx,cy,R*.9,cx,cy,Math.hypot(W,H-top)*.62);g.addColorStop(0,'rgba(60,16,50,0)');g.addColorStop(1,'rgba(60,16,50,.46)');c.fillStyle=g;c.fillRect(0,top,W,H-top);
   // the drum's shade, and a woven mat with a fringe under it
   g=c.createRadialGradient(cx-R*.06,cy+R*.12,R*.8,cx-R*.08,cy+R*.13,R*1.22);g.addColorStop(0,'rgba(60,16,30,.62)');g.addColorStop(1,'rgba(60,16,30,0)');c.fillStyle=g;c.fillRect(0,top,W,H-top);
   // toys that came to listen, in the corners the hands leave free
   const S=[[.075,top+34],[.925,top+34],[.07,H-10],[.93,H-10]];if(W>R*3)S.push([.20,H-30],[.80,H-30],[.16,top+(H-top)*.5],[.84,top+(H-top)*.5]);
   S.forEach(([k,y],i)=>{const x=W*k,s=Math.min(96,W*.20)*(y>H-40?1.2:.95),n=props[i%props.length];pen.shade(c,x-3,y,s*.32,s*.10,.34);if(!pen.toy(c,n,0,x,y,s,{flip:k>.5}))ok=false;if(/lamp/.test(n))pen.lit(c,()=>pen.light(c,x+(k>.5?-1:1)*s*.14,y-s*.6,s*.7,'255,214,120',.5))});
   return ok
 }
 // The big drum: a lacquered body with its cords, a studded rim that stands
 // up, and a skin that is pale, worn in the middle and shaded at its edge.
 function drum(pen,c,R){
   const E=(r,f,y=0)=>{c.fillStyle=f;c.beginPath();c.arc(0,y,r,0,TAU);c.fill()};let g=c.createLinearGradient(-R,0,R,0);g.addColorStop(0,'#5a0f1c');g.addColorStop(.3,'#d8432f');g.addColorStop(.62,'#f2694a');g.addColorStop(1,'#7c1620');E(R*.985,g,R*.105);
   c.save();c.beginPath();c.arc(0,R*.105,R*.985,0,TAU);c.arc(0,R*.01,R*.97,0,TAU,true);c.clip();c.strokeStyle='#ffd98a';c.lineWidth=R*.016;for(let i=0;i<34;i++){const a=.06+i/34*(Math.PI-.12),b=a+.05*(i%2?1:-1);c.beginPath();c.moveTo(Math.cos(a)*R*.95,Math.sin(a)*R*.95);c.lineTo(Math.cos(b)*R*1.02,Math.sin(b)*R*.98+R*.12);c.stroke()}c.restore();
   g=c.createLinearGradient(R*.5,-R,-R*.5,R);g.addColorStop(0,'#c4f0ff');g.addColorStop(.3,'#5cc0f8');g.addColorStop(.7,'#2f8ad8');g.addColorStop(1,'#1a549c');E(R*.97,g);
   c.strokeStyle='rgba(12,40,100,.5)';c.lineWidth=R*.014;c.beginPath();c.arc(0,0,R*.965,.1,Math.PI-.1);c.stroke();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=R*.022;c.lineCap='round';c.beginPath();c.arc(0,0,R*.935,Math.PI*1.12,Math.PI*1.88);c.stroke();c.strokeStyle='rgba(255,255,255,.30)';c.lineWidth=R*.05;c.beginPath();c.arc(0,0,R*.90,Math.PI*1.60,Math.PI*1.84);c.stroke();
   for(let i=0;i<22;i++){const a=i/22*TAU,x=Math.cos(a)*R*.855,y=Math.sin(a)*R*.855,r=R*.042;c.fillStyle='rgba(10,30,90,.45)';c.beginPath();c.ellipse(x-r*.2,y+r*.55,r*1.12,r,0,0,TAU);c.fill();ball(c,x,y,r,'#fffbe2','#ffc94a','#a8640e');c.fillStyle='#fff';c.beginPath();c.arc(x+r*.3,y-r*.38,r*.22,0,TAU);c.fill()}
   // the gold hoop, then the skin lying a little lower
   g=c.createLinearGradient(R*.4,-R*.75,-R*.4,R*.75);g.addColorStop(0,'#fff2b0');g.addColorStop(.4,'#eab044');g.addColorStop(1,'#8f4f12');E(R*.765,g);E(R*.735,'#8a5426');
   g=c.createRadialGradient(0,-R*.08,R*.08,0,0,R*.735);g.addColorStop(0,'#fff8e4');g.addColorStop(.5,'#ffefcb');g.addColorStop(.84,'#f6d39a');g.addColorStop(1,'#d99f5c');E(R*.72,g);
   c.save();c.beginPath();c.arc(0,0,R*.72,0,TAU);c.clip();const D=dice(3);
   for(let i=0;i<150;i++){const a=D()*TAU,d=Math.sqrt(D())*R*.7,l=R*(.02+D()*.07);c.strokeStyle='rgba(150,90,40,'+(.04+D()*.08)+')';c.lineWidth=.8+D()*1.4;const x=Math.cos(a)*d,y=Math.sin(a)*d;c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y+(D()-.5)*l,x+l,y+(D()-.5)*l*.5);c.stroke()}
   g=c.createRadialGradient(0,R*.045,R*.62,0,R*.045,R*.80);g.addColorStop(0,'rgba(90,40,10,0)');g.addColorStop(1,'rgba(90,40,10,.62)');c.fillStyle=g;c.fillRect(-R,-R,R*2,R*2);
   c.save();c.translate(R*.18,-R*.40);c.rotate(-.10);c.scale(1,.46);g=c.createRadialGradient(0,0,0,0,0,R*.52);g.addColorStop(0,'rgba(255,255,255,.80)');g.addColorStop(.5,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-R,-R,R*2,R*2);c.restore();c.restore();
   // three hearts chasing each other, pressed into the skin
   const H=[['#ff7f86','#d83c58','#ffc2c0'],['#ffbe44','#d9820e','#ffe9a8'],['#6cc2f6','#2f7fcc','#c8ecff']];for(let i=0;i<3;i++){const a=i/3*TAU,x=Math.sin(a)*R*.23,y=-Math.cos(a)*R*.23,r=R*.17;for(const [dx,dy,f,k] of[[-R*.006,R*.014,'rgba(120,60,20,.5)',1.03],[0,0,H[i][1],1],[R*.004,-R*.008,H[i][0],.93]]){c.save();c.translate(x+dx,y+dy);c.rotate(a);pen.heart(c,0,0,r*k,f);c.restore()}c.save();c.translate(x,y);c.rotate(a);c.fillStyle=H[i][2];c.globalAlpha=.8;c.beginPath();c.ellipse(-r*.42,-r*.42,r*.2,r*.12,-.6,0,TAU);c.fill();c.restore()}
 }
 // The lane of the notes: a groove of dark lacquer in a golden frame.
 function lane(c,W,l,col){
   c.fillStyle='rgba(30,10,40,.35)';c.fillRect(0,14,W,l+6);let g=c.createLinearGradient(0,3,0,l+17);g.addColorStop(0,'#fff6cc');g.addColorStop(.06,'#f2b548');g.addColorStop(.5,'#ffd978');g.addColorStop(.95,'#d98e24');g.addColorStop(1,'#8a4c0c');c.fillStyle=g;c.fillRect(0,3,W,l+14);
   c.fillStyle='#5a2c10';c.fillRect(0,9.5,W,l+1);g=c.createLinearGradient(0,11,0,l+9);g.addColorStop(0,mix(col,'#000010',.55));g.addColorStop(.22,col);g.addColorStop(.8,mix(col,'#ffffff',.10));g.addColorStop(1,mix(col,'#ffffff',.26));c.fillStyle=g;c.fillRect(0,11,W,l-2);
   c.save();c.beginPath();c.rect(0,11,W,l-2);c.clip();c.fillStyle='rgba(255,255,255,.05)';for(let x=-l;x<W+l;x+=34){c.beginPath();c.moveTo(x,l+10);c.lineTo(x+15,l+10);c.lineTo(x+15+l*.6,10);c.lineTo(x+l*.6,10);c.fill()}c.fillStyle='rgba(255,255,255,.08)';c.fillRect(0,11+l*.12,W,l*.22);c.restore();
   for(let x=9;x<W;x+=26){ball(c,x,6.6,1.9,'#fff','#fff0b0','#b8741a');ball(c,x,l+13.4,1.9,'#fff','#ffe08a','#a8640e')}
 }
 return Object.freeze({lay,ice,wood,tiles,shop,plate,stage,boards,drum,lane,sheet,dice,mix,ball,cloud,ridge,wave,peaks,haze,shafts,toyAs,cast,tuft,bloom,stone,tower,inner,side,snow,mound,long,flung,boughs,tex,tile,tilt,dots,scene})
})();
