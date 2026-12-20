// World units are percentages of the central meadow. The paths continue across both streams.
(() => {
 'use strict';
 const names=['토끼 모찌','곰돌이 두둥','병아리 삐요','고양이 단추','판다 뭉치','강아지 호두','여우 홍시','코알라 구름'];
 const load=name=>{const img=new Image();img.src='art/'+name+'.webp';return img};
 const pals=['pals','guests','restpals','restguests'].map(load);
 const goods=['goods0','goods1','goods2','goods3','goods4','goods5','nibbled'].map(load);
 const guideSheet=load('guidesteps');
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Walkways span the water at 36 and 66. Shop footprints depend on where the player put them.
 const banks=[[-5,6],[94,105]].flatMap(([l,r])=>[[l,r,0,34],[l,r,38,64],[l,r,68,100]]);
 function obstacles(town){
   const walls=[...banks];
   town.shops.forEach((shop,i)=>{
     if(!shop)return;
     const x=23+27*(i%3), y=i<3?32:62;
     walls.push([x-9.5,x+9.5,y-11,y+1]);
   });
   return walls;
 }
 const inside=(x,y,[l,r,t,b])=>x>l&&x<r&&y>t&&y<b;
 function safePoint(x,y,walls){
   x=clamp(x,-44,144);y=clamp(y,13,87);
   for(const w of walls){
     if(!inside(x,y,w))continue;
     const [l,r,t,b]=w;
     // A touch in the water picks a bank or a nearby bridge. Never place a foot in the stream.
     const d=Math.min(x-l,r-x,y-t,b-y);
     if(d===y-t)y=t;
     else if(d===b-y)y=b;
     else x=d===x-l?l:r;
   }
   return [x,y];
 }
 function clear(from,to,walls){
   const [x,y]=from,dx=to[0]-x,dy=to[1]-y;
   for(const [l,r,t,b] of walls){
     if(!dx&&(x<=l||x>=r)||!dy&&(y<=t||y>=b))continue;
     const start=Math.max(0,dx?(dx>0?l-x:r-x)/dx:0,dy?(dy>0?t-y:b-y)/dy:0);
     const end=Math.min(1,dx?(dx>0?r-x:l-x)/dx:1,dy?(dy>0?b-y:t-y)/dy:1);
     if(start+1e-7<end)return false;
   }
   return true;
 }
 function itinerary(start,goal,walls){
   if(clear(start,goal,walls))return [goal];
   // The shortest safe path can turn only at a corner of a shop or at a bridge entrance.
   const points=[start,goal];
   for(const [l,r,t,b] of walls){
     for(const y of [t,b])if(y>0&&y<100)points.push([l,y],[r,y]);
   }
   const best=points.map(()=>Infinity),via=[],seen=[];
   best[0]=0;
   for(;;){
     let v=-1;
     for(let i=0;i<points.length;i++)if(!seen[i]&&(v<0||best[i]<best[v]))v=i;
     if(v<0||!Number.isFinite(best[v]))return [];
     if(v===1)break;
     seen[v]=true;
     const p=points[v];
     points.forEach((q,w)=>{
       if(seen[w])return;
       const d=best[v]+Math.hypot(q[0]-p[0],q[1]-p[1]);
       if(d>=best[w]||!clear(p,q,walls))return;
       best[w]=d;via[w]=v;
     });
   }
   const steps=[];
   for(let i=1;i!==0;i=via[i])steps.unshift(points[i]);
   return steps;
 }
 function run({world,town,lambs,quiet=()=>false,sound=()=>{},initial,guide,area,shops,decor,onSale,onTip,open,canVisit,customer=-1,onMove=()=>{},onFriend=()=>{}}){
   const friends=[];
   let raf=0,then=0,clock=0,ended=false,paused=false,visited=null,manualUntil=0,walls=obstacles(town);
   const puffs=new Set(),beats=[1,2,1,2,1,3];
   let queued=false,beat=-1,drumStart=0,heading=null,lastStride=0,lastPuff=-1,idleStart=0;
   function sprite(id){
     const isPal=id>=0,kind=id;
     const el=document.createElement(isPal?'button':'div');
     el.className=isPal?'parkMover':'parkMover parkDream';
     if(isPal){
       el.type='button';el.dataset.pal=id;
       const caption=document.createElement('small');caption.className='doing';el.append(caption);
       el.setAttribute('aria-label',names[kind]+(id===customer?'의 주문 듣기':'에게 인사하기'));
     }else{
       el.setAttribute('role','img');el.setAttribute('aria-label','드림이');
     }
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=isPal?176:300;
     canvas.setAttribute('aria-hidden','true');el.append(canvas);world.append(el);
     const actor={el,canvas,ctx:canvas.getContext('2d'),id,kind,x:0,y:0,dir:1,
       walk:0,step:'idle',until:0,lastFrame:'',bubble:null};
     if(isPal){
       if(id===customer){
         const badge=document.createElement('span');
         badge.className='palOrder';
         badge.setAttribute('aria-hidden','true');
         badge.innerHTML='<img src="art/tile0.webp" alt="">';
         el.append(badge);
       }
       el.onclick=e=>{e.stopPropagation();if(open())meet(id)};
     }
     return actor;
   }
   function place(a,x,y){
     a.x=x;a.y=y;
     const s=a.el.style;
     s.left=x.toFixed(3)+'%';s.top=y.toFixed(3)+'%';
     s.zIndex=Math.round(y*2);
   }
   function hide(a){
     a.bubble?.remove();a.bubble=null;
     a.el.classList.remove('greeting');
   }
   function balloon(a,img){
     hide(a);
     const b=document.createElement('span'),icon=new Image();
     icon.src='art/'+img;icon.alt='';b.className='parkBubble';
     b.append(icon);
     a.el.classList.add('greeting');
     a.el.append(b);a.bubble=b;
     a.fadeAt=clock+1.3;
     if(!quiet()&&a.canvas.animate){
       a.canvas.getAnimations().forEach(anim=>anim.cancel());
       a.canvas.animate([{translate:'0 0'},{translate:'0 -17%',offset:.36},
         {translate:'0 0',offset:.72},{translate:'0 -4%',offset:.84},{translate:'0 0'}],{duration:470,easing:'ease-out'});
     }
   }
   function hero(a){
     const still=quiet();
     let pose=a.step,phase=a.walk,length=10;
     if(pose==='drum'){
       length=12;
       phase=still?4/12:(clock-drumStart)*16/12;
     }else if(pose==='idle'){
       const t=(clock-idleStart)%8;
       const wave=!still&&!a.bubble&&!a.journey&&t>=6.9;
       pose=wave?'hello':'rest';
       phase=wave?(t-6.9)/1.1:still?0:t/2.3;
     }
     const frame=Math.floor((phase%1)*length);
     const key=[pose,a.dir,frame,still].join('/');
     if(a.lastFrame===key)return;
     a.ctx.clearRect(0,0,300,300);
     DreamStep.paint(a.ctx,150,267,229,(frame+.5)/length,pose,a.dir,still);
     a.lastFrame=key;
   }
   function render(a){
     if(a.bubble&&clock>=a.fadeAt)hide(a);
     if(a.id<0)return hero(a);
     const moving=a.step!=='idle'&&a.step!=='joy',stride=a.walk%1;
     const frame=moving?Math.floor(8*stride):1;
     const hasGoods=a.goods!=null;
     const bite=a.bites>0?Math.floor(a.bites*3.4)%4:0;
     const col=a.seated?(hasGoods?bite:4+Math.floor(clock*2)%4):frame;
     const product=hasGoods?goods[a.goods===0&&a.bites>=2.4?6:a.goods]:null;
     const key=[a.step,a.dir,col,a.seated,product?.src,a.activity,bite].join('/');
     const seat=a.restY??a.exitY;
     if(seat!=null)a.el.style.zIndex=Math.round(seat*2)+1;
     if(key===a.lastFrame)return;
     const c=a.ctx;
     const sheet=pals[(a.seated?2:0)+(a.kind>>2)];
     if(!sheet.naturalWidth||product&&!product.naturalWidth)return;
     const w=sheet.naturalWidth/8;
     a.el.classList.toggle('resting',!!a.seated);
     const caption=a.el.firstChild;
     if(caption.textContent!==(a.activity||'')){
       caption.textContent=a.activity||'';
       a.el.classList.toggle('busyPal',!!a.activity);
     }
     c.clearRect(0,0,176,176);
     c.save();
     if(a.dir<0){c.translate(176,0);c.scale(-1,1)}
     c.drawImage(sheet,col*w,(a.kind%4)*w,w,w,0,0,176,176);
     if(product){
       const half=[30,36,28,29,28,32][a.goods],cx=a.seated?97:122;
       const cy=a.bites>0?[116,108,100,111][bite]:119-(moving?Math.sin(stride*4*Math.PI)*5:0);
       c.shadowColor='#6a300d77';c.shadowBlur=4;c.shadowOffsetY=3;
       c.drawImage(product,cx-half,cy-half,half*2,half*2);
     }
     c.restore();
     a.lastFrame=key;
   }
   const dream=sprite(-1);
   place(dream,...safePoint(...(initial?.length===2&&initial.every(Number.isFinite)?initial:[43,67.5]),walls));
   render(dream);
   DreamStep.ready(()=>{if(!ended){dream.lastFrame='';render(dream)}});
   // Construction can put the new shop's footprint under a walking actor.
   // Walk out through its closest edge before resuming the planned route.
   function route(start,goal,extra=[]){
     const entry=safePoint(...start,walls);
     const path=itinerary(entry,safePoint(...goal,walls),walls.concat(extra));
     if(entry[0]!==start[0]||entry[1]!==start[1])path.unshift(entry);
     return path;
   }
   const shoppers=Visitors.run({town,shops,decor,actors:friends,path:route,place,guide,dream,
     onSale(a,r){onSale(a,r);arrivals()},onTip});
   // Keep one guide per region, including its last real footprint on the path.
   const feet=town.guideFeet??={};
   let leader,trail=[],target,dist=0,pace;
   function guideTo(el,x,y){
     if(!el)return;
     if(!leader){
       leader=el;
       feet[area]=safePoint(...(feet[area]||[x,y]),walls);
     }
     if(target?.[0]===x&&target[1]===y)return;
     target=[x,y];
     const start=feet[area];
     trail=route(start,target);
     let length=0,prev=start;
     for(const point of trail){
       length+=Math.hypot(point[0]-prev[0],point[1]-prev[1]);prev=point;
     }
     pace=Math.max(38,length/2.38);
     guideStep(0);
   }
   function guideStep(dt){
     if(!leader||!trail.length)return;
     const here=feet[area];
     // Reduced motion silences flourishes, never the trip across the bridge.
     let available=dt*pace;
     while(trail.length){
       const [x,y]=trail[0],dx=x-here[0],dy=y-here[1],length=Math.hypot(dx,dy);
       if(Math.abs(dx)>.01)leader.classList.toggle('fromWest',dx>0);
       const step=Math.min(available,length);
       dist+=step;
       if(length>available){
         here[0]+=dx*step/length;here[1]+=dy*step/length;break;
       }
       available-=length;here[0]=x;here[1]=y;trail.shift();
     }
     leader.style.left=here[0]+'%';leader.style.top=here[1]+'%';
     leader.classList.toggle('onTrail',!!trail.length&&!!guideSheet.naturalWidth);
     if(trail.length)leader.style.setProperty('--stride',Math.floor((dist/10%1)*8)*100/7+'%');
     else leader.classList.toggle('fromWest',target[0]<0);
   }
   function hit(){
     const n=Math.floor((clock-drumStart)/.375);
     if(n===beat||n>=beats.length||paused)return;
     beat=n;
     sound('beat',beats[n]);
   }
   function drum(){
     if(ended)return false;
     if(dream.journey||manualUntil){queued=true;return true}
     hide(dream);
     queued=false;drumStart=clock;beat=-1;
     dream.step='drum';dream.until=clock+beats.length*.375;
     hit();render(dream);
     return true;
   }
   function cancel(){
     if(visited){
       visited.el.classList.remove('meeting');
       visited.until=0;
       visited=null;
     }
     dream.journey=null;
     manualUntil=0;
     queued=false;heading=null;idleStart=clock;
     dream.step='idle';dream.until=0;
   }
   function move(x,y,cheer,callback,faceDir){
     if(ended||paused||!Number.isFinite(x)||!Number.isFinite(y))return false;
     cancel();
     hide(dream);
     const start=[dream.x,dream.y],goal=safePoint(x,y,walls);
     const path=itinerary(start,goal,walls);
     if(!path.length)return false;
     let length=0,prev=start;
     for(const p of path){
       length+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);prev=p;
     }
     const speed=Math.max(33,length/(cheer?1.35:2.65));
     dream.journey={path,speed,cheer,callback,faceDir};
     return true;
   }
   function meet(id){
     const a=friends[id];
     if(!a||ended||paused||world.classList.contains('placingNow'))return false;
     if(visited===a)return true;
     // Approach the closest unoccupied side, staying on this bank of the stream.
     const choices=[-8.1,8.1].map(delta=>{
       const x=a.x+delta,y=a.y+.75;
       let cost=Math.hypot(x-dream.x,y-dream.y);
       if(x<6.7||x>93.3)cost+=150;
       if(guide&&Math.hypot(guide[0]-x,guide[1]-y)<7.5)cost+=65;
       if(friends.some(other=>a!==other&&Math.hypot(other.x-x,other.y-y)<6))cost+=14;
       return {x,y,cost,face:delta<0?1:-1};
     }).sort((a,b)=>a.cost-b.cost);
     const {x,y,face}=choices[0];
     const arrived=()=>{
       visited=null;
       a.el.classList.remove('meeting');
       a.until=clock+1.4;
       onFriend(a.id,a.kind,a.x,a.y);
     };
     if(!move(x,y,false,arrived,face))return false;
     visited=a;hide(a);
     a.el.classList.add('meeting');a.dir=-face;a.step='idle';
     sound('tap');return true;
   }
   // Dust stays behind at the footfall even as the camera pans or zooms.
   function kickDust(x,y,side){
     if(quiet()||!dream.canvas.animate||clock-lastPuff<.085)return;
     lastPuff=clock;
     const puff=document.createElement('span');
     puff.setAttribute('aria-hidden','true');
     puff.style.cssText='position:absolute;pointer-events:none;width:1.52%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#fffef4 38%,#ffefcaa6 59%,transparent 71%)';
     puff.style.left=(x-1.4*Math.sin(heading)+side*Math.cos(heading)-.76)+'%';
     puff.style.top=(y-1.4*Math.cos(heading)-.78)+'%';
     puff.style.zIndex=Math.round(y*2)-1;
     world.append(puff);puffs.add(puff);
     const anim=puff.animate([{opacity:.42,transform:'scale(.43)'},
       {opacity:.88,transform:'translateY(-24%) scale(1.03)',offset:.29},
       {opacity:0,transform:'translate('+(-80*Math.sin(heading)+side*36)+'%,-101%) scale(1.52)'}],
       {duration:417,easing:'ease-out'});
     anim.oncancel=anim.onfinish=()=>{puff.remove();puffs.delete(puff)};
   }
   function stride(x,y){
     const dx=x-dream.x,dy=y-dream.y;
     const d=Math.hypot(dx,dy);
     if(d<1e-7)return;
     const aim=Math.atan2(dx,dy);
     if(heading==null||quiet())heading=aim;
     else{
       const delta=aim-heading,limit=Math.max(0,clock-lastStride)*21;
       heading+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-limit,limit);
       heading=Math.atan2(Math.sin(heading),Math.cos(heading));
     }
     lastStride=clock;
     const row=Math.round(Math.abs(heading)*4/Math.PI);
     if(row>0&&row<4)dream.dir=heading<0?-1:1;
     dream.step='trot'+row;
     const previous=Math.floor(dream.walk*2);
     dream.walk+=d/10.6;
     if(previous!==Math.floor(dream.walk*2))kickDust(x,y,previous%2?1:-1);
     place(dream,x,y);
   }
   // If a nearly straight approach grazes a bridge entrance or a shop
   // corner, guide the feet to its edge one step at a time. A deliberate
   // diagonal still slides along the bank in the player's chosen direction.
   function cornerStep(from,x,y,dx,dy){
     const across=Math.abs(dx)>Math.abs(dy)*3;
     if(!across&&Math.abs(dy)<=Math.abs(dx)*3)return false;
     const wall=walls.find(w=>inside(x,y,w));
     if(!wall)return false;
     const [l,r,t,b]=wall,river=banks.includes(wall);
     if(river&&!across)return false;
     const pos=across?from[1]:from[0],low=across?t:l,high=across?b:r;
     const edge=pos-low<high-pos?low:high;
     if(Math.abs(edge-pos)>(river?6:3.5))return false;
     const speed=Math.hypot(dx,dy);
     const nudge=pos+clamp(edge-pos,-speed,speed);
     const point=across?[from[0],nudge]:[nudge,from[1]];
     if(pos===nudge||!clear(from,point,walls))return false;
     stride(...point);
     return true;
   }
   function walkBy(dx,dy){
     if(ended||paused||!Number.isFinite(dx)||!Number.isFinite(dy)||!(dx||dy))return;
     if(!manualUntil){cancel();hide(dream)}
     const a=dream,from=[a.x,a.y],x=clamp(a.x+dx,-44,144),y=clamp(a.y+dy,13,87);
     if(x===a.x&&y===a.y)return;
     if(clear(from,[x,y],walls))stride(x,y);
     else if(!cornerStep(from,x,y,dx,dy)){
       if(x!==a.x&&clear(from,[x,a.y],walls))stride(x,a.y);
       else if(y!==a.y&&clear(from,[a.x,y],walls))stride(a.x,y);
       else return;
     }
     manualUntil=clock+.081;
     onMove(a.x,a.y,true);
   }
   function walkTo(x,y){
     if(!move(x,y,false))return;
     if(quiet()||!dream.canvas.animate)return;
     const [u,v]=dream.journey.path.at(-1);
     const mark=document.createElement('i');
     mark.className='walkMark';mark.setAttribute('aria-hidden','true');
     mark.style.left=u+'%';mark.style.top=v+'%';mark.style.zIndex=Math.round(v*2)-1;
     world.append(mark);puffs.add(mark);
     const pulse=mark.animate([{scale:'.38',opacity:.5},{scale:'1',opacity:1,offset:.31},
       {scale:'.9',opacity:1,offset:.56},{scale:'1.35',opacity:0}],{duration:630,easing:'ease-out'});
     pulse.onfinish=pulse.oncancel=()=>{mark.remove();puffs.delete(mark)};
   }
   function walk(dt){
     const a=dream,w=a.journey;
     if(!w){
       if(manualUntil>clock)return;
       if(a.step==='drum'&&clock<a.until){hit();return}
       if(a.step!=='idle'){heading=null;idleStart=clock;a.step='idle'}
       if(manualUntil){
         manualUntil=0;
         onMove(a.x,a.y,false);
       }
       if(queued)drum();
       return;
     }
     if(w.greetAt){
       if(clock<w.greetAt)return;
       a.journey=null;
       if(queued)drum();
       w.callback();return;
     }
     let budget=dt*w.speed;
     while(w.path.length){
       const [x,y]=w.path[0],d=Math.hypot(x-a.x,y-a.y);
       if(d>budget){
         stride(a.x+(x-a.x)*budget/d,a.y+(y-a.y)*budget/d);
         onMove(a.x,a.y,true);return;
       }
       stride(x,y);budget-=d;w.path.shift();
     }
     a.step='idle';
     idleStart=clock;heading=null;
     if(w.faceDir)a.dir=w.faceDir<0?-1:1;
     // Open a conversation only once both walkers have actually arrived.
     if(w.callback&&trail.length&&!visited)return;
     onMove(a.x,a.y,false);
     if(w!==a.journey||ended)return;
     if(visited){
       balloon(visited,'tile0.webp');balloon(a,'tile0.webp');
       sound('chirp');
       if(!quiet()){w.greetAt=clock+.36;return}
     }
     a.journey=null;
     if(w.cheer||queued)drum();
     if(w.cheer){
       let greeted=0;
       for(const bud of friends){
         if(Math.hypot(bud.x-a.x,bud.y-a.y)>33||greeted>=3)continue;
         bud.until=clock+1.4;bud.dir=bud.x>a.x?-1:1;
         balloon(bud,'tile0.webp');greeted++;
       }
     }
     w.callback?.();
   }
   function refresh(){
     if(ended)return;
     walls=obstacles(town);
     if(walls.some(w=>inside(dream.x,dream.y,w))){
       cancel();
       place(dream,...safePoint(dream.x,dream.y,walls));
     }
     shoppers.refresh();lambs?.reset();
     if(trail.length){target=null;guideTo(leader,...guide)}
     arrivals();
   }
   function arrivals(){
     const want=Math.min(8,Math.max(customer+1,4+[4,12,24,40].filter(n=>n<=town.totalSales).length));
     while(friends.length<want){
       const i=friends.length,a=sprite(i);
       const start=[[56,66],[19,36],[81,66],[9,66],[92,36],[7,36],[92,66],[7,66]][i];
       place(a,...safePoint(...start,walls));friends.push(a);
       shoppers.init(a);render(a);
     }
   }
   function frame(now){
     if(ended)return;
     raf=requestAnimationFrame(frame);
     if(paused||document.hidden||world.classList.contains('placingNow')||document.querySelector('dialog[open]')){then=now;return}
     if(!dream.journey&&!manualUntil&&now-then<30)return;
     const dt=then?clamp((now-then)*.001,0,.09):0;
     then=now;clock+=dt;
     guideStep(dt);walk(dt);if(ended)return;render(dream);
     lambs?.step(dt,dream,route);
     if(!open())return;
     for(const a of friends){
       if(a!==visited&&a.until<=clock&&canVisit(a,dt))shoppers.step(a,dt);
       else a.step='idle';
       render(a);
     }
   }
   refresh();
   // A first-time lesson may have already paused the world before this image arrived.
   for(const sheet of pals)if(!sheet.complete)sheet.addEventListener('load',()=>{
     if(!ended)friends.forEach(render);
   },{once:true});
   raf=requestAnimationFrame(frame);
   return {
     visit:(x,y,callback,faceDir)=>move(x,y,false,callback,faceDir),
     meet,cancel,walkBy,walkTo,guideTo,drum,
     pause:value=>{paused=!!value},
     position:()=>[dream.x,dream.y],
     celebrate:(x,y)=>move(x,y,true),
     refresh,
     stop(){
       ended=true;cancelAnimationFrame(raf);
       for(const puff of puffs)puff.remove();
       puffs.clear();
       for(const a of [dream,...friends]){a.el.onclick=null;a.el.remove()}
     }
   };
 }
 globalThis.ParkLife={run};
})();
