// 땅의 창: the ground of the village is one painting 4,000 dots wide, ten
// times what the window shows. Kept in the page as it is, a phone carries all
// of it along on every single frame. So the painting (and the seasonal trim
// over it) stays off the page, and only a piece a little larger than the
// window is copied onto one small canvas. Walking slides that piece along;
// a new one is cut only when the window comes near its edge.
globalThis.HavenGround=(()=>{
 'use strict';
 const SIDE=.34,TALL=.26,EDGE=.07;
 let map,wrap,village,land,view,c,ground=null,trim=null,cut=null,stale=true,cuts=0;
 function canvas(cls){const el=document.createElement('canvas');el.className=cls;return el}
 const hidden=()=>!map||!ground||village?.classList.contains('v3d');
 // sx, sy: where the window stands on the map; W, H: the size of the map.
 function look(sx,sy,vw,vh,W,H){
   if(hidden()||!vw||!vh||!W)return false;
   const near=cut&&!stale&&cut.W===W&&cut.vw===vw&&cut.vh===vh&&
     (sx-vw*EDGE>=cut.x||cut.x<=0)&&(sy-vh*EDGE>=cut.y||cut.y<=0)&&
     (sx+vw*(1+EDGE)<=cut.x+cut.w||cut.x+cut.w>=W-1)&&(sy+vh*(1+EDGE)<=cut.y+cut.h||cut.y+cut.h>=H-1);
   if(near)return false;
   // Whole dots of the painting, so the copy needs no blending.
   const k=ground.width/W,w=Math.min(ground.width,Math.ceil(vw*(1+SIDE*2)*k)),h=Math.min(ground.height,Math.ceil(vh*(1+TALL*2)*k));
   const x=Math.max(0,Math.min(ground.width-w,Math.round((sx-vw*SIDE)*k))),y=Math.max(0,Math.min(ground.height-h,Math.round((sy-vh*TALL)*k)));
   if(!view){view=canvas('groundView');c=view.getContext('2d',{alpha:false});land.prepend(view)}
   if(!c)return false;
   if(view.width!==w||view.height!==h){view.width=w;view.height=h}
   c.drawImage(ground,x,y,w,h,0,0,w,h);
   if(trim&&!trim.hidden){const q=trim.width/ground.width;c.drawImage(trim,x*q,y*q,w*q,h*q,0,0,w,h)}
   const s=view.style;s.width=w/k+'px';s.height=h/k+'px';s.transform='translate('+x/k+'px,'+y/k+'px)';
   cut={x:x/k,y:y/k,w:w/k,h:h/k,W,vw,vh};stale=false;cuts++;
   return true
 }
 function again(){
   if(!map)return;
   const {sx,sy}=HavenSight.size;
   stale=true;look(sx,sy,wrap.clientWidth,wrap.clientHeight,map.clientWidth,map.clientHeight)
 }
 // The old ground lingers on top for a moment and fades, so new green seeps in.
 function fade(){
   if(!view||!cut||hidden())return;
   const old=canvas('landFade');old.width=Math.ceil(view.width/2);old.height=Math.ceil(view.height/2);
   old.getContext('2d')?.drawImage(view,0,0,old.width,old.height);
   for(const k of ['width','height','transform'])old.style[k]=view.style[k];
   land.querySelector('.landFade')?.remove();land.append(old);
   setTimeout(()=>{old.remove();old.width=0},1700)
 }
 function attach(o){({map,wrap,village}=o);land=map.querySelector('#land');again()}
 return {attach,look,again,fade,
   paint(el){ground=el;again()},
   dress(el){trim=el;again()},
   get cuts(){return cuts},get cut(){return cut}}
})();
// The slanted shadow under a house is its own picture in one dark colour.
// Cut out once for each picture; a mask would be cut anew on every frame.
globalThis.HavenShade=(()=>{
 'use strict';
 const made=new Map();
 function make(src){
   if(!made.has(src))made.set(src,new Promise((done,no)=>{
     const i=new Image();i.onerror=no;
     i.onload=()=>{
       const el=document.createElement('canvas');el.width=112;el.height=Math.max(1,Math.round(112*i.naturalHeight/i.naturalWidth));
       const c=el.getContext('2d');c.drawImage(i,0,0,el.width,el.height);
       c.globalCompositeOperation='source-in';c.fillStyle='#3a2208';c.fillRect(0,0,el.width,el.height);
       if(!el.toBlob)return done('url('+el.toDataURL()+')');
       el.toBlob(b=>b?done('url('+URL.createObjectURL(b)+')'):no())
     };
     i.src=src
   }));
   return made.get(src)
 }
 function dress(root){
   for(const el of root.querySelectorAll('i.bldShade:not(.flat)')){
     const src=/url\(["']?([^"')]+)/.exec(el.style.getPropertyValue('--pic'))?.[1];
     if(src)make(src).then(url=>{el.style.backgroundImage=url;el.classList.add('flat')},()=>made.delete(src))
   }
 }
 return {dress}
})();
