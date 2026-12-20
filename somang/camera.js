// All landmarks and clues live in the same world coordinates. UI stays screen-fixed.
(() => {
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function setup({game,world,onPlace,canMove,quiet}){
  const $=id=>document.getElementById(id);
  const tools=$('lens'),map=$('overview'),frame=$('viewport'),magnification=$('zoomLabel');
  const contacts=new Map();
  let width=0,height=0,w=0,h=0,x=0,y=0,z=1,context=null,mode=null;
  let gesture=0;
  let latest='',start=null,moved=false,pan=null,group=null,object=null;
  let tick=0,hideTimer,skipTap=false,miniId=null,velocity=[0,0],lastTime=0;
  const running=()=>game.dataset.view==='village'&&context;
  const strolling=()=>mode==='walk'||mode==='explore';
  const isle=()=>game.classList.contains('archipelago');
  const base=()=>isle()?(strolling()?(w/h<.76?1.25:1.48):1.48):strolling()?1.055:w/h<1.1?1.18:1.09;
  function bounds(){
   x=clamp(x,Math.min(0,w-width*z),0);
   const margin=isle()?.28*h:0;
   y=clamp(y,Math.min(0,h-height*z)-(isle()?.17*h:0),margin);
  }
  let paintedZ=0;
  function paint(){
   bounds();
   const trs='translate3d('+x+'px,'+y+'px,0) scale('+z+')';
   if(isle())world.style.transform=trs;else world.style.setProperty('--scenery',trs);
   frame.style.cssText='left:'+(-100*x/(width*z))+'%;top:'+(-100*y/(height*z))+'%;width:'+100*w/(width*z)+'%;height:'+100*h/(height*z)+'%';
   if(paintedZ===z)return;
   paintedZ=z;
   world.style.setProperty('--unit',1/z);
   tools.querySelector('[data-lens="out"]').disabled=z<=1.0001;
   tools.querySelector('[data-lens="in"]').disabled=z>=2.3999;
   magnification.textContent=Math.round(z*100)+'%';
  }
  function markZoom(){
   magnification.classList.add('shown');
   clearTimeout(hideTimer);hideTimer=setTimeout(()=>magnification.classList.remove('shown'),950);
  }
  function panOnly(){
   gesture++;
   if(['opening','quest','result','reply','ending','ready','travel','final'].includes(mode)){
     game.classList.add('looking');
   }
  }
  function halt(){cancelAnimationFrame(tick);tick=0}
  function cancel(){
   if(contacts.size&&moved)skipTap=true;
   halt();contacts.clear();pan=group=object=null;miniId=null;
   world.classList.remove('moving');
  }
  function getHome(){
   const [u,v]=context.target;
   // Give low landmarks room above the mobile dialogue.
   const showing=w/h<1.1&&['ready','result','reply','ending'].includes(mode);
   const s=showing?clamp(.29/(1-.01*v),base(),1.58):base();
   if(isle())return [w*.5-u*.01*width*s,h*(strolling()?.623:.46)-v*.01*height*s,s];
   return [clamp(w*.5-u*.01*width*s,w-width*s,0),
     clamp(h*(strolling()?.63:.44)-v*.01*height*s,h-height*s,0),s];
  }
  function home(animate=false){
   cancel();
   const [tx,ty,sz]=getHome();
   const dx=x,dy=y,dz=z;
   game.classList.remove('looking');magnification.classList.remove('shown');
   const started=performance.now();
   function slide(t){
    const f=1-Math.pow(1-clamp((t-started)/330,0,1),3);
    x=dx+(tx-dx)*f;y=dy+(ty-dy)*f;z=dz+(sz-dz)*f;paint();
    if(f<1)tick=requestAnimationFrame(slide);else tick=0;
   }
   if(animate&&!quiet())tick=requestAnimationFrame(slide);
   else {x=tx;y=ty;z=sz;paint()}
  }
  function resize(preserve=true,smooth=false){
   if(!running())return;
   const cx=(w*.5-x)/(width*z||1),cy=(h*.5-y)/(height*z||1);
   cancel();
   w=game.clientWidth;h=game.clientHeight;
   width=Math.max(w,Math.round(h*1.54));height=Math.max(h,Math.round(w/(1672/941)));
   if(isle()){width=Math.max(w,h*1.5);height=width/1.5}
   world.style.setProperty('--mapW',width+'px');world.style.setProperty('--mapH',height+'px');
   if(preserve){x=w*.5-width*z*cx;y=h*.5-height*z*cy;paint()}else home(smooth);
  }
  function sync(data){
   const keep=(data.preserve||latest===data.key)&&running();
   context=data;latest=data.key;mode=data.mode;
   game.classList.remove('looking');
   map.style.backgroundImage=world.style.backgroundImage;
   if(isle()){
     const area=game.dataset.area;
     world.style.setProperty('--north','url(art/isle'+area+'n.webp)');
     world.style.setProperty('--south','url(art/isle'+area+'s.webp)');
   }else world.style.transform='';
   $('dots').innerHTML=data.marks.map(([px,py])=>'<i style="left:'+px+'%;top:'+py+'%"></i>').join('');
   $('stopLook').textContent=mode==='ready'?'꾸미기 계속':'이야기 계속';
   resize(keep,!!data.smooth);
  }
  function leave(){
   context=null;latest='';world.style.transform='';cancel();game.classList.remove('looking');
  }
  function zoom(value,cx=w*.5,cy=h*.5){
   const to=clamp(value,1,2.4);
   if(!running()||to===z)return;
   halt();panOnly();
   x=cx-(cx-x)*to/z;y=cy-(cy-y)*to/z;z=to;paint();markZoom();
  }
  function center(){
   gesture++;
   if(!running())return;
   if(canMove()){
    const el=world.querySelector('.placing');
    if(el)context.target=[parseFloat(el.style.left),parseFloat(el.style.top)];
   }
   home(true);
  }
  function startGrip(e){
   const a=[...contacts.values()];
   velocity=[0,0];lastTime=performance.now();
   if(a.length>1){
    const [p,q]=a;
    group={distance:Math.max(4,distance(p,q)),z,u:((p.x+q.x)/2-x)/z,v:((p.y+q.y)/2-y)/z};
    object=pan=null;moved=true;panOnly();world.classList.add('moving');
   }else if(a.length===1){
    group=null;
    start=a[0];pan={x,y};
    const building=e?.target.closest('.placing');
    object=building&&canMove()?{u:parseFloat(building.style.left),v:parseFloat(building.style.top)}:null;
   }
  }
  world.addEventListener('pointerdown',e=>{
   if(!running()||e.button!==0||contacts.size>=2)return;
   halt();if(!contacts.size){skipTap=false;moved=false}
   contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   // Keep native click targeting for a tap on a clue or a building.
   (e.target.closest('button')||world).setPointerCapture(e.pointerId);
   startGrip(e);
  });
  world.addEventListener('pointermove',e=>{
   if(!running()||!contacts.has(e.pointerId))return;
   const p={x:e.clientX,y:e.clientY};
   contacts.set(e.pointerId,p);
   if(group){
    const [a,b]=contacts.values();
    z=clamp(group.z*distance(a,b)/group.distance,1,2.4);
    x=(a.x+b.x)/2-group.u*z;y=(a.y+b.y)/2-group.v*z;
    paint();markZoom();return;
   }
   if(!pan||!start)return;
   if(!moved&&distance(p,start)<6)return;
   moved=true;
   const dx=p.x-start.x,dy=p.y-start.y;
   if(object){
    onPlace(object.u+100*dx/(width*z),object.v+100*dy/(height*z));
    return;
   }
   world.classList.add('moving');panOnly();
   const ax=x,ay=y;
   x=pan.x+dx;y=pan.y+dy;paint();
   const t=performance.now(),dt=Math.max(8,t-lastTime);
   velocity=[clamp((x-ax)/dt,-1.6,1.6),clamp((y-ay)/dt,-1.6,1.6)];lastTime=t;
  });
  function release(e){
   if(!contacts.delete(e.pointerId))return;
   if(moved)skipTap=true;
   if(contacts.size){startGrip();return}
   world.classList.remove('moving');
   if(moved&&!object&&!quiet()&&e.type==='pointerup'&&performance.now()-lastTime<64){
    const [vx,vy]=velocity,t0=performance.now(),x0=x,y0=y;
    const coast=t=>{
     const d=clamp(t-t0,0,225),f=90*(1-Math.exp(-d/90));
     x=x0+vx*f;y=y0+vy*f;paint();
     if(d<225)tick=requestAnimationFrame(coast);
    };
    if(Math.hypot(vx,vy)>.18)tick=requestAnimationFrame(coast);
   }
   pan=object=group=null;
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(ev,release);
  world.addEventListener('click',e=>{
    if(skipTap&&e.detail!==0){e.stopPropagation();e.preventDefault()}
  },true);
  world.addEventListener('wheel',e=>{
   if(!running())return;
   e.preventDefault();
   zoom(z*Math.exp(-clamp(e.deltaY*(e.deltaMode===1?14:1),-150,150)*.002),e.clientX,e.clientY);
  },{passive:false});
  tools.addEventListener('click',e=>{
   const which=e.target.closest('button')?.dataset.lens;
   if(which==='home')center();
   if(which==='in'||which==='out')zoom(z+(which==='in'?.22:-.22));
  });
  $('stopLook').addEventListener('click',center);
  function aim(e){
   gesture++;
   const b=map.getBoundingClientRect();
   halt();x=w*.5-width*z*((e.clientX-b.left)/b.width);y=h*.5-height*z*((e.clientY-b.top)/b.height);paint();
  }
  map.addEventListener('pointerdown',e=>{if(e.button!==0)return;miniId=e.pointerId;map.setPointerCapture(e.pointerId);aim(e)});
  map.addEventListener('pointermove',e=>{if(e.pointerId===miniId)aim(e)});
  map.addEventListener('lostpointercapture',()=>miniId=null);
  map.addEventListener('click',e=>{if(e.detail===0)center()});
  window.addEventListener('keydown',e=>{
   if(!running()||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
   const delta={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(delta&&!game.classList.contains('onFoot')){e.preventDefault();halt();panOnly();x+=delta[0]*w*.14;y+=delta[1]*h*.14;paint()}
   if(e.key==='+'||e.key==='=')zoom(z+.22);
   if(e.key==='-')zoom(z-.22);
   if(e.key==='0')center();
   if(e.key==='Escape'&&game.classList.contains('looking')){e.preventDefault();e.stopPropagation();center()}
  },true);
  window.addEventListener('blur',cancel);
  const observer=new ResizeObserver(()=>{
    if(running()&&(game.clientWidth!==w||game.clientHeight!==h))resize(game.classList.contains('looking')||strolling());
  });
  observer.observe(game);
  // A new manual gesture always takes priority over a following camera.
  function follow(manual=false){
   const began=performance.now(),stamp=gesture;
   halt();
   const x0=x,y0=y;
   return (u,v)=>{
    if(!running())return;
    context.target=[u,v];
    if(contacts.size||stamp!==gesture||miniId!=null)return;
    if(quiet()&&!manual){
      const [a,b]=project(u,v);
      if(a>.14&&a<.86&&b>.26&&b<.84)return;
    }
    const f=quiet()?1:1-Math.pow(1-clamp((performance.now()-began)/245,0,1),3);
    const ax=w*.5-u*.01*width*z,ay=h*.64-v*.01*height*z;
    x=x0+(ax-x0)*f;y=y0+(ay-y0)*f;
    paint();
   };
  }
  function project(u,v){return [(x+u*.01*width*z)/w,(y+v*.01*height*z)/h]}
  return {sync,leave,center,follow,project};
 }
 globalThis.TownCamera={setup};
})();
