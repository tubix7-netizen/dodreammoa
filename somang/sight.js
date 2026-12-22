// 마을의 눈길: the map is ten windows wide, so only what the window shows is
// kept alive. Houses, trees and folk beyond it are put to sleep (.away: not
// drawn, not animated) and wake just before they come into sight. Folk move
// in steps of a fifth of a second; glide() smooths the steps on the
// compositor, so walking neighbours cost the page no layout.
globalThis.HavenSight=(()=>{
 'use strict';
 const STILL='#lots>*,#wilds>*,#streets>*,#meadow>*,#seasonWish';
 // How far beyond the window things stay awake, in windows: beside, above
 // (feet up there, nothing to see) and below (feet down there, roof in sight).
 const SIDE=.55,ABOVE=.16,BELOW=.62,STEP=210;
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
 let map,wrap,village,still=[],W=1,H=1,vw=1,vh=1,sx=0,sy=0,box=[-1,-1,101,101],at=null;
 const measure=()=>{W=map.clientWidth||1;H=map.clientHeight||1;vw=wrap.clientWidth;vh=wrap.clientHeight};
 const all=()=>!map||!vw||village.classList.contains('v3d');
 const out=(x,y)=>x<box[0]||x>box[2]||y<box[1]||y>box[3];
 function put(o,off){if(o.off!==off){o.off=off;o.el.classList.toggle('away',off)}}
 function look(){
   if(!map)return;
   at=[sx,sy];
   box=all()?[-1e3,-1e3,1e3,1e3]:[(sx-vw*SIDE)/W*100,(sy-vh*ABOVE)/H*100,(sx+vw*(1+SIDE))/W*100,(sy+vh*(1+BELOW))/H*100];
   for(const o of still)put(o,out(o.x,o.y));
   for(const g of map.querySelectorAll('#walkers>*,#crowd>*,#visits>*'))if(g.sight)put(g.sight,out(g.sight.x,g.sight.y))
 }
 // Called whenever the map has been painted anew.
 function refresh(){
   if(!map)return;
   still=[];
   for(const el of map.querySelectorAll(STILL)){
     const x=parseFloat(el.style.left),y=parseFloat(el.style.top);
     if(Number.isFinite(x)&&Number.isFinite(y))still.push({el,x,y,off:el.classList.contains('away')})
   }
   measure();look();
   HavenGround.look(sx,sy,vw,vh,W,H);HavenShade.dress(map)
 }
 // The camera says where it put the window; the map itself never scrolls.
 function moved(x,y){
   sx=x;sy=y;if(!map)return;
   HavenGround.look(sx,sy,vw,vh,W,H);
   if(!at||Math.abs(sx-at[0])>vw*.2||Math.abs(sy-at[1])>vh*.08)look()
 }
 // One step of somebody walking: the place is set at once, the picture follows.
 function glide(el,x,y){
   if(!map)return false;
   const g=el.sight??={el,x,y,off:false,dx:0,dy:0,run:null},s=el.style,ox=g.x,oy=g.y;
   s.left=x.toFixed(3)+'%';s.top=y.toFixed(3)+'%';g.x=x;g.y=y;put(g,out(x,y));
   if(g.off||x===ox&&y===oy||calm?.matches||!el.animate||all())return true;
   // Whatever was left of the step before is walked together with this one.
   const left=g.run?.playState==='running'?1-Math.min(1,(g.run.currentTime||0)/STEP):0;
   g.run?.cancel();
   g.dx=(ox-x)*W/100+g.dx*left;g.dy=(oy-y)*H/100+g.dy*left;
   if(Math.abs(g.dx)+Math.abs(g.dy)>vw*.5){g.dx=g.dy=0;g.run=null;return true}
   g.run=el.animate([{translate:g.dx.toFixed(2)+'px '+g.dy.toFixed(2)+'px'},{translate:'0px 0px'}],{duration:STEP,easing:'linear'});
   return true
 }
 function attach(o){
   ({map,wrap,village}=o);measure();HavenGround.attach(o);
   wrap.addEventListener('scroll',()=>{wrap.scrollLeft=wrap.scrollTop=0},{passive:true});
   if(typeof ResizeObserver==='function'){const r=new ResizeObserver(()=>{measure();look();HavenGround.look(sx,sy,vw,vh,W,H)});r.observe(map);r.observe(wrap)}
   refresh()
 }
 // While the neighbour who walks along is in a shop, nobody trots at Dream's side.
 function errand(){const m=document.getElementById('map');m?.classList.toggle('frShopping',!!m.querySelector('.walker.frAway.shopping'))}
 return {attach,errand,refresh,look,glide,moved,get size(){return {W,H,vw,vh,sx,sy}}}
})();
