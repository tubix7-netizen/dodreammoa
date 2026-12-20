// The postcard is a painting of the village alone. Only known scenery and
// character layers are sampled. The page, controls, bubbles and labels stay out.
(() => {
 'use strict';
 const sheets=new WeakMap();
 const scenery='.grove,.storeLot,.gardenLot,.welcomeGate,.restored,.runPost,.hostFriend,.parkMover,.littleLamb,.storyWind,.shiny,.summer';
 const artwork=':scope > img,:scope > canvas,:scope > .venue > img,:scope > .homeArt > img,:scope > .stepping,:scope > i:first-child';
 const ready=img=>img.complete&&img.naturalWidth>0;
 // CSS paintings have no DOM image handle. Share their same game-local URLs
 // with the image cache and keep handles only for the life of this park.
 function prepare(world,area){
   if(!sheets.has(world))sheets.set(world,new Map());
   const pool=sheets.get(world);
   function art(name){
     let task=pool.get(name);
     if(!task){
       task=new Promise(resolve=>{
         const img=new Image();
         img.onload=()=>resolve(img);
         img.onerror=()=>{pool.delete(name);resolve(null)};
         img.src='art/'+name+'.webp';
       });
       pool.set(name,task);
     }
     return task;
   }
   return Promise.all([
     art([1,2,3].includes(area)?'park'+area:'squarepark'),
     world.querySelector('.littleLamb')&&art('lambs'),
     world.querySelector('.hostFriend')&&art('guidesteps')
   ]);
 }
 const stops=(g,list)=>{for(const [n,color] of list)g.addColorStop(n,color);return g};
 function glow(c,x,y,w,h,...colors){
   c.save();c.translate(x,y);c.scale(w,h);
   c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),colors);
   c.fillRect(-1,-1,2,2);c.restore();
 }
 function softRect(c,x,y,w,h,r){
   c.beginPath();
   if(c.roundRect)c.roundRect(x,y,w,h,r);
   else{
     c.moveTo(x+r,y);
     c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
     c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);
   }
   c.closePath();
 }
 // Match the light gradients in sky.css in world coordinates, then put
 // the vignette over the air in screen coordinates.
 function light(c,x,y,w,h,sky,rim=false){
   if(!sky)return;
   c.save();c.translate(x,y);c.scale(w,h);
   const fade=(x,y,u,v,...colors)=>{
     c.fillStyle=stops(c.createLinearGradient(x,y,u,v),colors);c.fillRect(0,0,1,1);
   };
   if(sky===2){
     if(rim)glow(c,.5,.45,.8,.68,[.56,'#24136300'],[.78,'#24136324'],[1,'#0c0b4185']);
     else{
       fade(0,0,1,0,[0,'#0b1b543e'],[.3,'#1433940f'],[.72,'#1433940f'],[1,'#1911564d']);
       fade(0,0,0,1,[0,'#10084792'],[.16,'#25388046'],[.38,'#2e2d7c18'],[.78,'#26156639'],[.99,'#12115a8c']);
       c.save();c.translate(.63,.32);c.scale(.58,.53);
       c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),[[0,'#2a497237'],[1,'#2019577a']]);
       c.fillRect(-2,-2,4,4);c.restore();
     }
   }else if(rim){
     c.globalAlpha=.72;
     fade(0,0,1,.25,[.36,'#ff726400'],[.72,'#ff72640e'],[1,'#a3265342']);
     glow(c,.17,.01,.6,.82,[0,'#ffc3474d'],[.8,'#ffc34700']);
   }else{
     c.globalAlpha=.8;
     fade(0,0,0,1,[0,'#ff99563b'],[.43,'#ff995600'],[.62,'#de62472b'],[.89,'#af4d8063'],[1,'#924b7d8c']);
     fade(0,0,1,.18,[.02,'#7e28416e'],[.24,'#7e284100'],[.54,'#81356500'],[.79,'#81356540'],[1,'#b1395554']);
     glow(c,.38,0,.43,.73,[0,'#ffdf8ea6'],[.4,'#ffc1442d'],[.74,'#ffc14400']);
   }
   c.restore();
 }
 // Older iOS browsers lack the 2D context filter. Use the same RGB matrix
 // on the visible crop only, reusing one temporary canvas for all sprites.
 function tint(ctx,w,h,ops){
   const matrix=(r,g,b)=>{
     for(const op of ops){
       const n=parseFloat(op.split('(')[1]);
       const l=.213*r+.715*g+.072*b;
       switch(op.split('(')[0]){
         case 'brightness':r*=n;g*=n;b*=n;break;
         case 'saturate':r=l+n*(r-l);g=l+n*(g-l);b=l+n*(b-l);break;
         case 'sepia':
           [r,g,b]=[r+n*(-.607*r+.769*g+.189*b),g+n*(.349*r-.314*g+.168*b),b+n*(.272*r+.534*g-.869*b)];break;
         case 'hue-rotate':{
           const u=Math.cos(n*Math.PI/180),v=Math.sin(n*Math.PI/180);
           [r,g,b]=[l+u*(r-l)+v*(b-l),l+u*(g-l)+v*(.143*r+.14*g-.283*b),l+u*(b-l)+v*(l-r)];break;
         }
       }
     }
     return [r,g,b];
   };
   const [rr,gr,br]=matrix(1,0,0),[rg,gg,bg]=matrix(0,1,0),[rb,gb,bb]=matrix(0,0,1);
   const block=ctx.getImageData(0,0,w,h),p=block.data;
   for(let i=0;i<p.length;i+=4){
     if(!p[i+3])continue;
     const r=p[i],g=p[i+1],b=p[i+2];
     p[i]=rr*r+rg*g+rb*b;p[i+1]=gr*r+gg*g+gb*b;p[i+2]=br*r+bg*g+bb*b;
   }
   ctx.putImageData(block,0,0);
 }
 function caption(c,w,h,title,sky,dpr){
   const size=Math.min(w,h)*.043;
   c.save();
   c.strokeStyle='#fffae9';c.lineWidth=.45*size;c.strokeRect(0,0,w,h);
   c.translate(w-size*.94,h-size*1.63);c.rotate(-.036);c.scale(size,size);
   c.font='900 64px ui-rounded, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
   const span=Math.min(c.measureText(title).width/64,15)+2.76;
   c.save();c.shadowColor='#3e180f61';c.shadowBlur=size*dpr*.26;c.shadowOffsetY=size*dpr*.13;
   c.fillStyle='#fff8dd';softRect(c,-span,-.93,span,1.86,.42);c.fill();c.restore();
   c.strokeStyle=['#73b685','#ed9c55','#ab8acb'][sky];c.lineWidth=.056;c.setLineDash([.13,.13]);
   softRect(c,-span+.135,-.795,span-.27,1.59,.33);c.stroke();c.setLineDash([]);
   c.fillStyle='#663b25';c.textAlign='right';c.textBaseline='middle';
   c.save();c.scale(1/64,1/64);c.fillText(title,-33,4,960);c.restore();
   // A tiny woolly lamb on the sewn name strip.
   c.translate(-span+1.15,0);
   const dot=(x,y,a,b,color,r=0)=>{
     c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,r,0,Math.PI*2);c.fill();
   };
   for(const sign of [-1,1])dot(.55*sign,0,.27,.16,'#965636',sign*.38);
   dot(0,.035,.59,.55,'#c2824c');dot(0,.02,.55,.52,'#fff');
   dot(0,.13,.467,.397,'#ffe0ab');
   for(const i of [-1,1,0]){
     dot(.285*i,-.4+Math.abs(i)*.1,.24,.226,'#cf945d');
     dot(.285*i,-.37+Math.abs(i)*.1,.22,.212,'#fff');
   }
   for(const sign of [-1,1]){
     dot(.305*sign,.235,.091,.054,'#fe9a84');
     dot(.218*sign,.11,.048,.069,'#4b291d');
   }
   dot(0,.205,.061,.044,'#81452e');
   c.lineCap='round';c.strokeStyle='#81452e';c.lineWidth=.037;c.beginPath();
   c.moveTo(-.1,.306);c.quadraticCurveTo(0,.407,.1,.306);c.stroke();
   c.restore();
 }
 async function take({world,screen,sky,area,title}){
   sky=sky===2?2:sky===1?1:0;
   const [ground,lambs,guide]=await prepare(world,area);
   if(!ground||!world.isConnected||screen.hidden)throw Error('Park unavailable');
   const view=screen.getBoundingClientRect(),map=world.getBoundingClientRect(),W=view.width,H=view.height;
   if(!W||!H||!map.width)throw Error('Park outside view');
   const dpr=Math.min(3,1800/Math.max(W,H));
   const out=document.createElement('canvas');
   out.width=Math.round(W*dpr);out.height=Math.round(H*dpr);
   const c=out.getContext('2d',{alpha:false});
   if(!c)throw Error('Photo canvas unavailable');
   c.scale(out.width/W,out.height/H);c.imageSmoothingQuality='high';
   let scratch;
   function paint(image,sx,sy,sw,sh,x,y,w,h,filter=''){
     const ops=filter.match(/(?:brightness|saturate|sepia|hue-rotate)\([^)]*\)/g);
     if(ops&&!('filter' in c)){
       const a=Math.ceil(Math.min(sw,w*dpr)),b=Math.ceil(Math.min(sh,h*dpr));
       if(!scratch)scratch=document.createElement('canvas');
       if(scratch.width<a)scratch.width=a;
       if(scratch.height<b)scratch.height=b;
       const p=scratch.getContext('2d',{willReadFrequently:true});
       p.clearRect(0,0,a,b);p.drawImage(image,sx,sy,sw,sh,0,0,a,b);
       tint(p,a,b,ops);c.drawImage(scratch,0,0,a,b,x,y,w,h);
     }else{
       if(ops)c.filter=ops.join(' ');
       c.drawImage(image,sx,sy,sw,sh,x,y,w,h);
       if(ops)c.filter='none';
     }
   }
   const X=map.left-view.left-map.width/2,Y=map.top-view.top,M=map.width*2,N=map.height;
   const groundLight=getComputedStyle(world,'::before').filter;
   const fit=world.parentElement.classList.contains('zoomedOut');
   // The full landscape spans twice the width of the coordinate square.
   // When zoomed out, the stage has a separate full-bleed, blurred backdrop.
   if(fit||M<W||N<H){
     const h=1.06*Math.max(H,W/2),w=2*h;
     const blur=document.createElement('canvas');
     blur.height=Math.max(10,Math.round(h/10));blur.width=2*blur.height;
     blur.getContext('2d').drawImage(ground,0,0,blur.width,blur.height);
     paint(blur,0,0,blur.width,blur.height,(W-w)/2,(H-h)/2,w,h,groundLight);
   }
   c.save();
   if(fit){
     softRect(c,X,Y,M,N,.017*N);
     c.save();c.shadowColor='#163a2469';c.shadowBlur=20*dpr;c.shadowOffsetY=6*dpr;
     c.lineWidth=6;c.strokeStyle='#ffefad';c.stroke();c.restore();c.clip();
   }else{c.beginPath();c.rect(X,Y,M,N);c.clip()}
   const u=Math.max(0,-X),v=Math.max(0,-Y),w=Math.min(M,W-X)-u,h=Math.min(N,H-Y)-v;
   const dx=ground.naturalWidth/M,dy=ground.naturalHeight/N;
   if(w>0&&h>0)paint(ground,u*dx,v*dy,w*dx,h*dy,X+u,Y+v,w,h,groundLight);
   light(c,X,Y,M,N,sky);c.restore();
   // Paint the sunbeams on a low-resolution mask, independent of camera zoom.
   const dapple=world.querySelector('.dapple');
   if(sky!==2&&dapple&&visible(dapple,getComputedStyle(dapple))){
     const rays=document.createElement('canvas');rays.width=512;rays.height=256;
     const r=rays.getContext('2d'),sunset=sky===1;
     const beams=r.createLinearGradient(0,0,510,238);
     for(let t=0;t<1;t+=sunset?.19:.21){
       for(const [p,color] of [[.063,'#fffbd100'],[.078,'#fffbd127'],[.087,'#fffbd100'],[.097,'#fffbd139'],[.13,'#fffbd100'],[.15,sunset?'#ffedba4f':'#fffbd119'],[.19,'#fffbd100']]){
         if(t+p<=1)beams.addColorStop(t+p,color);
       }
     }
     r.fillStyle=beams;r.fillRect(0,0,512,256);r.globalCompositeOperation='destination-in';
     r.fillStyle=stops(r.createLinearGradient(0,0,0,256),[[0,'#000'],[sunset?.93:.74,'#0000']]);
     r.fillRect(0,0,512,256);
     c.save();c.globalAlpha=+getComputedStyle(dapple).opacity;c.drawImage(rays,X,Y,M,N);c.restore();
   }
   const box=el=>{
     const b=el.getBoundingClientRect();
     return {x:b.left-view.left,y:b.top-view.top,w:b.width,h:b.height};
   };
   function visible(el,s){
     return !el.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0;
   }
   // An affine transform preserves the centre of a rectangle's bounding box.
   // Translation and transform-origin are already baked into that point, even
   // for the moving sails of a windmill. Reapply just the linear part here.
   function sprite(el,parent,filter){
     const s=getComputedStyle(el);
     if(!visible(el,s))return;
     let image=el,col=0,row=0,cols=1,rows=1;
     if(el.tagName==='I'){
       const sheep=parent.classList.contains('littleLamb');
       if(!sheep&&!el.classList.contains('stepping'))return;
       image=sheep?lambs:guide;
       if(!image)return;
       cols=8;rows=sheep?2:4;
       col=Math.min(7,Math.max(0,Math.round(parseFloat(s.backgroundPositionX)*.07)||0));
       row=Math.round(parseFloat(s.backgroundPositionY)*(rows-1)*.01)||0;
     }else if(el.tagName==='IMG'){
       if(!ready(el)||!/^art\/[\w-]+\.(webp|svg)$/.test(el.getAttribute('src')))return;
     }
     const a=box(el),sw=(image.naturalWidth||image.width)/cols,sh=(image.naturalHeight||image.height)/rows;
     if(!a.w||!a.h||!sw||!sh)return;
     c.save();c.globalAlpha*=+s.opacity;
     c.translate(a.x+a.w/2,a.y+a.h/2);
     if(s.rotate&&s.rotate!=='none')c.rotate(parseFloat(s.rotate)*Math.PI/180);
     if(s.scale&&s.scale!=='none'){
       const [hx,hy=hx]=s.scale.split(' ').map(Number);c.scale(hx,hy);
     }
     if(s.transform&&s.transform!=='none'){
       const t=new DOMMatrixReadOnly(s.transform);c.transform(t.a,t.b,t.c,t.d,0,0);
     }
     const width=parseFloat(s.width)||a.w,height=parseFloat(s.height)||a.h;
     let pw=width,ph=height;
     if(s.objectFit==='contain'){
       const ratio=Math.min(width/sw,height/sh);pw=sw*ratio;ph=sh*ratio;
     }
     const bottom=s.objectPosition?.endsWith('100%');
     const shine=sky===2&&parent.matches('.hostFriend,.parkMover,.projectLot')||parent.matches('.buddyGold');
     c.shadowColor=shine?'#ffdf82c2':'#4e221e4f';
     c.shadowBlur=(shine?4:1.5)*dpr;c.shadowOffsetY=(shine?0:2)*dpr;
     const inherited=el.parentElement===parent?'':getComputedStyle(el.parentElement).filter;
     paint(image,col*sw,row*sh,sw,sh,-pw/2,bottom?height/2-ph:-ph/2,pw,ph,s.filter+' '+inherited+' '+filter);
     c.restore();
   }
   function leaves(group){
     for(const el of group.children){
       const s=getComputedStyle(el);
       if(!visible(el,s))continue;
       const {x,y,w,h}=box(el);
       if(w<=0||h<=0||x>W||y>H||x+w<0||y+h<0)continue;
       c.save();c.globalAlpha*=+s.opacity;c.beginPath();
       if(el.tagName==='B'){
         c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
         c.strokeStyle='#fffdeb';c.lineWidth=1;c.stroke();
       }else{
         c.ellipse(x+w/2,y+h/2,w*.49,h*.3,(parseFloat(s.rotate)||0)*Math.PI/180,0,Math.PI*2);
         c.fillStyle=s.backgroundColor;c.fill();
       }
       c.restore();
     }
   }
   function layer({el,s}){
     if(!visible(el,s))return;
     if(el.matches('.summer')){leaves(el);return}
     const {x,y,w,h}=box(el);
     if(!w||!h||x>W+w||y>H+h||x+w*2<0||y+h*2<0)return;
     c.save();c.globalAlpha*=+s.opacity;
     const tree=el.matches('.grove'),character=el.matches('.parkMover,.littleLamb');
     const sun=sky===2?1:sky===1?.55:0;
     const lantern=el.matches('.gardenLot')&&el.firstElementChild?.getAttribute('src')==='art/deco3.webp';
     const aura=(a,b,u,v,...colors)=>glow(c,x+a*w,y+b*h,u*w,v*h,...colors);
     if(sky===2&&el.matches('.storeLot,.restored'))
       aura(.43,.91,.87,.37,[0,'#ffe7a4cd'],[.47,'#ffb64167'],[.73,'#ff824c24'],[1,'#ff824c00']);
     if(sky===2&&el.matches('.parkDream'))
       aura(.5,.87,.81,.31,[0,'#ffe6a499'],[.59,'#f7ae442f'],[1,'#f7ae4400']);
     if(lantern&&sun){
       c.save();c.globalAlpha*=sun;
       aura(.5,.93,1,.3,[0,'#ffeba997'],[.55,'#ffc14c56'],[1,'#ffc14c00']);
       aura(.5,.23,1.32,1,[.05,'#fffad5c4'],[.31,'#ffc13468'],[.84,'#ffbf3400']);c.restore();
     }else if(!el.matches('.resting,.storyWind')){
       aura(.5,tree?.81:.92,character?.37:.49,character||tree?.085:.116,
         [0,sky===2?'#150c4288':'#43250d83'],[.56,'#4c261946'],[1,'#4c261900']);
     }
     for(const p of el.querySelectorAll('.aroma b')){
       const style=getComputedStyle(p),r=box(p);
       if(visible(p,style)&&r.w&&r.h){
         c.save();c.globalAlpha*=+style.opacity;
         glow(c,r.x+r.w/2,r.y+r.h/2,r.w/2,r.h/2,[0,'#fff'],[.72,'#fffdea91'],[1,'#fffdea00']);c.restore();
       }
     }
     for(const art of el.querySelectorAll(artwork))sprite(art,el,s.filter);
     if(sun&&el.matches('.storeLot')){
       c.globalAlpha*=sun;
       for(const key of ['--pane','--leftLamp','--rightLamp']){
         const pair=s.getPropertyValue(key).trim().split(/\s+/).map(parseFloat);
         if(!Number.isFinite(pair[0]+pair[1]))continue;
         aura(pair[0]/100,pair[1]/100,key==='--pane'?.17:.125,.15,
           [0,'#fffbc7f9'],[.18,'#ffde77bf'],[.44,'#ffb54977'],[1,'#ffb54900']);
       }
     }else if(lantern&&sun){
       c.globalAlpha*=sun;aura(.5,.22,.32,.27,[.36,'#fff78b52'],[.54,'#ffeda286'],[.89,'#ffeda200']);
     }
     c.restore();
   }
   // Only direct siblings participate in the world's depth sorting. A seated
   // visitor can be between their own bench and another shop in front of it.
   const layers=Array.from(world.children).filter(el=>el.matches(scenery))
     .map(el=>({el,s:getComputedStyle(el)}));
   layers.sort((a,b)=>(+a.s.zIndex||0)-(+b.s.zIndex||0)).forEach(layer);
   const air=world.parentElement.querySelector('.villageAir');
   if(air&&visible(air,getComputedStyle(air))&&air.width&&air.height){
     const a=box(air);c.drawImage(air,a.x,a.y,a.w,a.h);
   }
   light(c,0,0,W,H,sky,true);
   caption(c,W,H,title||'소망의 마을',sky,dpr);
   if(scratch)scratch.width=scratch.height=1;
   return new Promise((resolve,reject)=>{
     out.toBlob(blob=>{
       out.width=out.height=1;
       if(blob)resolve(blob);else reject(Error('PNG export failed'));
     },'image/png');
   });
 }
 globalThis.VillageCapture={prepare,take};
})();
