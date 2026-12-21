// 드림이 — the player walks Dream around the village.
// Tap the ground to walk there, hold and drag for a joystick, or use the
// arrow keys. Positions are percentages of the 2:1 map: x of its width, y of
// its height. The trot sheet holds every pose: 10 frames a row.
(() => {
 'use strict';
 const SHEET='art/trot.webp?v=2',COLS=10,ROWS=7;
 const ROW={s:0,se:1,e:2,ne:3,n:4,rest:5,hello:6};
 const SPEED=34;            // % of map height per second
 const TOP=14,BOTTOM=86;
 // The rivers can only be crossed on the four bridges.
 const BRIDGES=[{x0:22,x1:30,y0:32.5,y1:37.5,side:'w'},{x0:22,x1:30,y0:62.5,y1:67.5,side:'w'},
   {x0:70,x1:78,y0:32.5,y1:37.5,side:'e'},{x0:70,x1:78,y0:62.5,y1:67.5,side:'e'}];
 const BANK={w:{x0:2,x1:22.5,lv:4},c:{x0:29.5,x1:70.5,lv:1},e:{x0:77.5,x1:98,lv:6}};
 const calm=matchMedia('(prefers-reduced-motion:reduce)');

 function create(o){
   const map=o.map,wrap=o.wrap;
   const el=document.createElement('div');el.id='hero';el.setAttribute('aria-hidden','true');
   el.innerHTML='<i class="shadow"></i><i class="spr"></i><i class="drm" hidden></i>';
   map.append(el);
   const spr=el.querySelector('.spr'),drm=el.querySelector('.drm');
   spr.style.backgroundImage='url('+SHEET+')';
   const mark=document.createElement('i');mark.className='heroMark';map.append(mark);
   const stick=document.createElement('div');stick.className='stick';stick.hidden=true;stick.innerHTML='<i></i>';
   document.body.append(stick);

   let x=50,y=64,face=1,row=ROW.rest,phase=0,path=[],done=null,pose=null,poseT=0,last=0,raf=0,idleT=0;
   let visitToken=0,joy=null,keys={},blockedT=0,tickT=0,camX=null;
   // Drumming: each tap on the map is a stroke; the sheet's mallets land on
   // cells 0 and 6, so a stroke plays half of the twelve-frame cycle.
   let drumming=false,strokeT=0,half=0,strokes=0,lastStroke=0;

   const open=side=>o.level()>=BANK[side].lv;
   const region=px=>px<26?'w':px>74?'e':'c';
   function walkable(px,py){
     if(py<TOP||py>BOTTOM)return false;
     for(const k in BANK){const b=BANK[k];if(px>=b.x0&&px<=b.x1)return open(k)}
     for(const b of BRIDGES)if(px>=b.x0&&px<=b.x1&&py>=b.y0&&py<=b.y1)return open(b.side);
     return false;
   }
   // Pull a point onto ground Dream may stand on, on the bank it lies in.
   function settle(px,py){
     py=Math.max(TOP,Math.min(BOTTOM,py));
     let k=region(px);if(!open(k))k='c';
     const b=BANK[k];
     return {x:Math.max(b.x0,Math.min(b.x1,px)),y:py,bank:k};
   }
   const dist=(a,b)=>Math.hypot((a.x-b.x)*2,a.y-b.y);
   // Waypoints from here to there, crossing on whichever bridges are shorter.
   function route(to){
     const from={x,y},a=region(x),t=settle(to.x,to.y),b=t.bank;
     if(a===b)return [t];
     const hops=a==='c'?[b]:b==='c'?[a]:[a,b];
     let best=null;
     const ys=[35,65];
     for(const y1 of ys)for(const y2 of (hops.length>1?ys:[0])){
       const pts=[];let at=a;
       hops.forEach((side,j)=>{
         const yy=j?y2:y1,inner=side==='w'?31:69,outer=side==='w'?21:79;
         if(at==='c'){pts.push({x:inner,y:yy},{x:outer,y:yy});at=side}
         else{pts.push({x:outer,y:yy},{x:inner,y:yy});at='c'}
       });
       pts.push(t);
       let len=0,p=from;for(const q of pts){len+=dist(p,q);p=q}
       if(!best||len<best.len)best={pts,len};
     }
     return best.pts;
   }

   // ------------------------------------------------------------ drawing
   function frame(r,f){
     spr.style.backgroundPosition=(f*100/(COLS-1))+'% '+(r*100/(ROWS-1))+'%';
   }
   function draw(){
     el.style.left=x+'%';el.style.top=y+'%';el.style.zIndex=Math.round(y*10)+5;
     spr.style.setProperty('--face',face);
   }
   // Measure the trail on the ground. Sliding the camera, holding the stick
   // against a bank and standing still should never grow flowers.
   const buds=[];
   let foot=0,travel=0;
   function footprints(px,py){
     if(calm.matches||!el.animate)return;
     const dx=(x-px)*2,dy=y-py,step=Math.hypot(dx,dy);
     if(step===0||step>5)return;
     travel+=step;
     if(travel<4.6)return;
     travel%=4.6;
     const index=foot%12,side=(foot++%2?1:-1)*1.1;
     let bud=buds[index];
     if(!bud){
       bud=document.createElement('i');bud.setAttribute('aria-hidden','true');
       map.append(bud);buds[index]=bud;
     }
     const bridge=(px>BANK.w.x1&&px<BANK.c.x0)||(px>BANK.c.x1&&px<BANK.e.x0);
     const sparkle=bridge||map.dataset.season==='3';
     bud.className='wishStep '+(sparkle?'starStep':'petalStep');
     bud.style.left=(px-side*dy/(2*step))+'%';
     bud.style.top=(py+side*dx/step)+'%';
     bud.style.setProperty('--petal',['#ff7ab1','#fffef7','#ffad4d','#cea3ff'][index%4]);
     bud.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:0},
       {transform:'translate(-50%,-57%) scale(1.12)',opacity:1,offset:.23},
       {transform:'translate(-50%,-55%)',opacity:1,offset:.54},
       {transform:'translate(-50%,-105%) rotate('+side*28+'deg) scale(.5)',opacity:0}],
       {duration:870,easing:'ease-out'});
   }
   function heading(ux,uy){
     const a=Math.atan2(uy,ux)*180/Math.PI;   // 0 = east, 90 = south
     const s=Math.round(((a+360)%360)/45)%8;  // e se s sw w nw n ne
     face=[1,1,face,-1,-1,-1,face,1][s];
     return [ROW.e,ROW.se,ROW.s,ROW.se,ROW.e,ROW.ne,ROW.n,ROW.ne][s];
   }

   // ------------------------------------------------------------ loop
   function tick(now){
     raf=0;
     const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
     if(!o.visible()){last=0;setTimeout(()=>{if(!raf)raf=requestAnimationFrame(tick)},300);return}
     const px=x,py=y;
     let ux=0,uy=0,speed=SPEED;
     const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
     const pad=joy&&joy.on?joy:kx||ky?{vx:kx,vy:ky}:null;
     if(pad&&!o.frozen()){
       path=[];done=null;mark.classList.remove('on');
       const m=Math.hypot(pad.vx,pad.vy);
       if(m>.12){
         ux=pad.vx/Math.max(1,m);uy=pad.vy/Math.max(1,m);
         speed=SPEED*(.4+.65*Math.min(1,m));
         const nx=x+ux*speed*dt/2,ny=y+uy*speed*dt;
         if(walkable(nx,ny)){x=nx;y=ny;blockedT=0}
         else if(walkable(nx,y)){x=nx}
         else if(walkable(x,ny)){y=ny}
         else{
           blockedT+=dt;
           if(blockedT>.5){blockedT=-4;const side=x<50?'w':'e';if(!open(side))o.blocked?.(side)}
         }
       }
     }else if(path.length&&!o.frozen()){
       const t=path[0],dx=(t.x-x)*2,dy=t.y-y,d=Math.hypot(dx,dy);
       let left=0;{let p={x,y};for(const q of path){left+=dist(p,q);p=q}}
       speed=SPEED*(1+Math.min(1,left/90));
       if(d<=speed*dt||d<.3){
         x=t.x;y=t.y;path.shift();
         if(!path.length){mark.classList.remove('on');const f=done;done=null;if(f)f()}
       }else{ux=dx/d;uy=dy/d;x+=ux*speed*dt/2;y+=uy*speed*dt}
     }
     const moving=!!(ux||uy);
     if(px!==x||py!==y)footprints(px,py);
     else if(!moving)travel=0;
     if(drumming&&(moving||now-lastStroke>3800))drum(false);
     if(drumming){
       const f=half+Math.min(5,Math.floor((now-strokeT)/38));
       drm.style.backgroundPosition=((f%4)*100/3)+'% '+(Math.floor(f/4)*50)+'%';
       draw();camera(dt);raf=requestAnimationFrame(tick);return;
     }
     if(pose&&(moving||now>poseT))pose=null;
     if(moving){
       row=heading(ux,uy);idleT=0;
       phase=(phase+dt*speed/SPEED*1.7)%1;
       frame(row,Math.floor(phase*COLS)%COLS);
     }else if(pose==='hello'){
       frame(ROW.hello,Math.min(COLS-1,Math.floor((1-(poseT-now)/900)*COLS)));
     }else{
       idleT+=dt;
       // Turn to face the camera after a moment's rest, then breathe and blink.
       frame(ROW.rest,Math.floor(idleT*7)%COLS);
     }
     draw();
     camera(dt);
     tickT+=dt;
     if(tickT>.18){tickT=0;o.tick?.(x,y,moving)}
     raf=requestAnimationFrame(tick);
   }
   function camera(dt){
     const W=map.clientWidth,view=wrap.clientWidth;
     if(W<=view+2)return;
     const goal=Math.max(0,Math.min(W-view,x/100*W-view/2));
     if(camX==null||Math.abs(wrap.scrollLeft-camX)>2)camX=wrap.scrollLeft;
     camX+=(goal-camX)*Math.min(1,dt*(calm.matches?60:5));
     wrap.scrollLeft=camX;camX=wrap.scrollLeft;
   }
   function wake(){if(!raf)raf=requestAnimationFrame(tick)}

   // ------------------------------------------------------------ actions
   function walkTo(px,py,then){
     visitToken++;
     const k=region(px);if(!open(k))o.blocked?.(k);
     path=route({x:px,y:py});done=then||null;
     const end=path[path.length-1];
     mark.style.left=end.x+'%';mark.style.top=end.y+'%';
     mark.classList.remove('on');void mark.offsetWidth;mark.classList.add('on');
     wake();
   }
   // Walk up to something at (px,py) and stand just in front of it.
   function visit(px,py,then,greet){
     const spot=settle(px,py+3.5);
     path=[];done=null;visitToken++;
     mark.classList.remove('on');
     const go=()=>{
       if(greet){
         const token=visitToken;
         face=px<x?-1:1;hello();
         setTimeout(()=>{if(token===visitToken&&o.visible()&&!o.frozen())then?.()},520);
       }
       else{hop();then&&then()}
     };
     if(dist({x,y},spot)<5){go();return}
     walkTo(spot.x,spot.y,go);
   }
   function hello(){pose='hello';poseT=performance.now()+900;o.sound?.('hello');heart();wake()}
   function hop(){spr.classList.remove('hop');void spr.offsetWidth;spr.classList.add('hop')}
   function cheer(){hello();hop()}
   function heart(text='♥'){
     const h=document.createElement('b');h.className='heroHeart';h.textContent=text;el.append(h);
     setTimeout(()=>h.remove(),1100);
   }
   function drum(on){
     if(on===drumming)return;
     drumming=on;drm.hidden=!on;spr.style.visibility=on?'hidden':'';
     if(on){path=[];done=null;mark.classList.remove('on');strokes=0;lastStroke=performance.now();half=6;strokeT=0}
     o.drumChange?.(on);wake();
   }
   function stroke(){
     if(!drumming)return;
     const now=performance.now();
     half=half?0:6;strokeT=lastStroke=now;strokes++;
     const n=document.createElement('b');n.className='heroNote';n.textContent=['♪','♫','♩','♬'][strokes%4];
     n.style.setProperty('--dx',(Math.random()*90-45).toFixed(0)+'%');
     n.style.color=['#ff5d8f','#ffb020','#3cb4ff','#9a6bff','#3ccf6a'][strokes%5];
     el.append(n);setTimeout(()=>n.remove(),1000);
     o.beat?.(strokes);wake();
   }
   // A speech bubble over Dream's head.
   let bubble=null,bubbleT=0;
   function say(text,ms=1600){
     if(!bubble){bubble=document.createElement('b');bubble.className='heroSay';el.append(bubble)}
     bubble.textContent=text;bubble.classList.remove('on');void bubble.offsetWidth;bubble.classList.add('on');
     clearTimeout(bubbleT);bubbleT=setTimeout(()=>bubble.classList.remove('on'),ms);
   }
   function placeAt(px,py){const s=settle(px,py);x=s.x;y=s.y;path=[];done=null;draw();camX=null;wake()}

   // ------------------------------------------------------------ input
   const R=26;  // joystick travel in px
   function mapPoint(e){
     const r=map.getBoundingClientRect();
     return {x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100};
   }
   map.addEventListener('pointerdown',e=>{
     if(joy||o.frozen()||e.button>0||e.isPrimary===false)return;
     visitToken++;
     if(drumming&&!e.target.closest('button'))stroke();
     joy={id:e.pointerId,sx:e.clientX,sy:e.clientY,vx:0,vy:0,on:false,drum:drumming};
   });
   map.addEventListener('pointermove',e=>{
     if(!joy||joy.id!==e.pointerId)return;
     const dx=e.clientX-joy.sx,dy=e.clientY-joy.sy,d=Math.hypot(dx,dy);
     if(!joy.on){
       if(d<11)return;
       joy.on=true;try{map.setPointerCapture(e.pointerId)}catch{}
       stick.hidden=false;stick.style.left=joy.sx+'px';stick.style.top=joy.sy+'px';
     }
     const k=Math.min(1,d/R)/Math.max(d,1e-6);
     joy.vx=dx*k;joy.vy=dy*k;
     stick.firstChild.style.transform='translate('+(joy.vx*R)+'px,'+(joy.vy*R)+'px)';
     wake();
   });
   function release(e){
     if(!joy||joy.id!==e.pointerId)return;
     const was=joy;joy=null;stick.hidden=true;
     if(was.on){
       // A drag is not a tap: keep the click from reaching what lies under it.
       const stop=ev=>{ev.stopPropagation();ev.preventDefault()};
       map.addEventListener('click',stop,{capture:true,once:true});
       setTimeout(()=>map.removeEventListener('click',stop,true),0);
       return;
     }
     if(e.type!=='pointerup'||!o.visible()||o.frozen()||e.target.closest('button')||was.drum)return;
     const p=mapPoint(e);
     // Tapping Dream herself says hello.
     if(Math.abs(p.x-x)<3.2&&p.y<y+1&&p.y>y-11){cheer();o.poke?.();return}
     walkTo(p.x,p.y);o.sound?.('tap');
   }
   // Keep ownership of the first contact. A release outside the map, app
   // switch, or modal opening must never leave a movement vector latched.
   addEventListener('pointerup',e=>{
     if(map.contains(e.target))release(e);
     else if(joy?.id===e.pointerId)cancelInput();
   },true);
   addEventListener('pointercancel',release,true);
   map.addEventListener('lostpointercapture',e=>{
     if(e.target===map&&joy?.on&&joy.id===e.pointerId)cancelInput();
   });
   function cancelInput(){
     keys={};joy=null;stick.hidden=true;visitToken++;
     done=null;path=[];mark.classList.remove('on');
   }
   const KEYS={ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,w:1,a:1,s:1,d:1};
   addEventListener('keydown',e=>{
     if(drumming&&(e.key===' '||e.key==='Enter')&&o.visible()&&!o.frozen()){e.preventDefault();if(!e.repeat)stroke();return}
     if(!KEYS[e.key]||!o.visible()||o.frozen()||e.target.closest?.('input,textarea'))return;
     keys[e.key]=true;e.preventDefault();wake();
   });
   addEventListener('keyup',e=>{if(KEYS[e.key])keys[e.key]=false});
   addEventListener('blur',cancelInput);
   addEventListener('pagehide',cancelInput);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInput()});

   draw();frame(ROW.rest,0);wake();
   return {cancelInput,walkTo,visit,hello,cheer,hop,heart,placeAt,drum,stroke,say,get drumming(){return drumming},get x(){return x},get y(){return y},stand:(px,py)=>settle(px,py+3.5)};
 }
 globalThis.HavenHero={create};
})();
