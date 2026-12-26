// 드림이 — the player walks Dream around the village.
// Only the stick moves her (or the arrow keys): it rests at the lower left and
// comes to the finger when the ground is pushed. A tap never makes her walk.
// Positions are percentages of the 2:1 map: x of its width, y of its height.
// The trot sheet holds every pose: 10 frames a row. Another character
// (cast.js) brings a sheet and one trick of their own; only Dream drums.
(() => {
 'use strict';
 const DREAM={id:'dream',sheet:'art/trot.webp?v=2',cols:10,rows:7,box:1,foot:.928,row:{s:0,se:1,e:2,ne:3,n:4,rest:5,hello:6}};
 // Distances are measured in hundredths of the map height. At 2:1 a
 // horizontal percentage is twice as long as a vertical percentage.
 // In a zoomed world a percentage is longer on screen: Dream trots a little
 // faster than before in pixels, and the village still takes longer to cross.
 const ZOOM=globalThis.TownPlan?.zoom||1,BIG=globalThis.TownPlan?.big||1,SPEED=23.5/ZOOM*1.5,TOP=9,BOTTOM=94,LEFT=2,RIGHT=98;
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 // How far a drum beat carries, and how near a guided walk has to come.
 const REACH=26/ZOOM,THERE=7/ZOOM,NEXT=.7;
 const clamp=(a,v,b)=>Math.max(a,Math.min(b,v));
 const dist=(a,b)=>Math.hypot((a.x-b.x)*2,a.y-b.y);
 const open=(side,level)=>side==='w'?level>=4:side==='e'?level>=6:true;
 function water(x,y){
   const {w,e}=TownPlan.bank(y);
   return x>w[0]&&x<w[1]?'w':x>e[0]&&x<e[1]?'e':null;
 }
 function region(x,y){
   const {w,e}=TownPlan.bank(clamp(TOP,y,BOTTOM));
   return x<(w[0]+w[1])/2?'w':x>(e[0]+e[1])/2?'e':'c';
 }
 function onBridge(side,y){
   return TownPlan.bridges.some(b=>b.side===side&&Math.abs(b.y-y)<=b.h);
 }
 // The art and navigation share the same curves. Taps prefer lanes, but
 // Dream can take short cuts on dry land, including by joystick or keys.
 const W=201,SIZE=W*101,cell=(x,y)=>Math.round(x*2)+Math.round(y)*W;
 const point=i=>({x:(i%W)*.5,y:Math.floor(i/W)});
 let terrain=null,cached=null,terrainPage=-1;
 function laneCosts(){
   const costs=new Float32Array(SIZE).fill(1.84);
   for(const road of TownPlan.roads){
     for(let j=1;j<road.length;j++){
       const x=road[j-1][0]*2,y=road[j-1][1],dx=road[j][0]*2-x,dy=road[j][1]-y;
       const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)*1.5));
       for(let k=0;k<=count;k++){
         const cx=x+dx*k/count,cy=y+dy*k/count;
         for(let v=Math.max(0,Math.ceil(cy-5));v<=Math.min(100,cy+5);v++){
           for(let u=Math.max(0,Math.ceil(cx-5));u<=Math.min(200,cx+5);u++){
             const i=v*W+u,d=Math.sqrt((cx-u)**2+(cy-v)**2);
             costs[i]=Math.min(costs[i],1+Math.max(0,d-1.4)*.235);
           }
         }
       }
     }
   }
   return costs;
 }
 function navigation(level){
   if(terrainPage!==TownPlan.page){
     terrainPage=TownPlan.page;terrain=null;cached=null;
   }
   const blocks=TownPlan.blocks();
   if(cached?.level===level&&cached.blocks===blocks)return cached;
   const key=JSON.stringify([level,blocks]);
   if(cached?.key===key){cached.blocks=blocks;return cached}
   const costs=terrain||(terrain=laneCosts());
   const free=new Uint8Array(SIZE);
   function ground(x,y,{w,e},pad=0){
     if(x<LEFT||x>RIGHT||y<TOP||y>BOTTOM)return false;
     if(x<w[1]+pad)return level>=4&&(x<=w[0]-pad||onBridge('w',y));
     if(x>e[0]-pad)return level>=6&&(x>=e[1]+pad||onBridge('e',y));
     return true;
   }
   function walkable(x,y){
     if(!ground(x,y,TownPlan.bank(y)))return false;
     for(const b of blocks){
       if(Math.abs(x-b.x)<b.rx&&Math.abs(y-b.y)<b.ry&&((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2<1)return false;
     }
     return true;
   }
   // Cache the crossings and occupied footprints until a house moves,
   // a bridge opens or the player changes save slots.
   for(let v=TOP;v<=BOTTOM;v++){
     const bank=TownPlan.bank(v);
     for(let u=LEFT*2;u<=RIGHT*2;u++)free[v*W+u]=ground(u/2,v,bank,.08)?1:0;
   }
   // The grid is half a unit across and one unit down, so smaller (zoomed)
   // footprints get a wider margin to keep grid steps off their edges.
   for(const b of blocks){
     const rx=b.rx+.065+(ZOOM>1?.25:0),ry=b.ry+.13+(ZOOM>1?.5:0);
     for(let v=Math.max(TOP,Math.ceil(b.y-ry));v<=Math.min(BOTTOM,b.y+ry);v++){
       const span=rx*Math.sqrt(Math.max(0,1-((v-b.y)/ry)**2));
       for(let u=Math.max(LEFT*2,Math.ceil((b.x-span)*2));u<=Math.min(RIGHT*2,(b.x+span)*2);u++)free[v*W+u]=0;
     }
   }
   function settle(px,py){
     const x=clamp(LEFT,px,RIGHT),y=clamp(TOP,py,BOTTOM);
     if(walkable(x,y))return {x,y};
     let best=Infinity,at=-1;
     for(let v=TOP;v<=BOTTOM;v++){
       const dy=(v-y)**2;
       if(dy>=best)continue;
       for(let u=LEFT*2;u<=RIGHT*2;u++){
         const i=v*W+u,d=dy+(u-2*x)**2;
         if(free[i]&&d<best){at=i;best=d}
       }
     }
     return at<0?TownPlan.start:point(at);
   }
   // At each bridge edge the bank test changes abruptly. Check the dry
   // side exactly, including crossings shorter than a single sample.
   const edges=TownPlan.bridges.flatMap(b=>[b.y-b.h-.00001,b.y+b.h+.00001])
     .map(y=>({y,bank:TownPlan.bank(y)}));
   // On a bend, consecutive grid cells can both be dry while the line
   // between them cuts off the corner of the bridge. Exclude those links
   // from the search itself so a second, valid approach can still win.
   const crossingRows=[];
   for(const edge of edges){
     const r=Math.floor(edge.y);
     (crossingRows[r]||(crossingRows[r]=[])).push(edge);
   }
   const banks=Array.from({length:1001},(_,i)=>TownPlan.bank(i/10));
   const westMin=Math.min(...banks.map(b=>b.w[0]))-.2,westMax=Math.max(...banks.map(b=>b.w[1]))+.2;
   const eastMin=Math.min(...banks.map(b=>b.e[0]))-.2,eastMax=Math.max(...banks.map(b=>b.e[1]))+.2;
   // Before replacing grid steps with a smooth chord, check continuous
   // ellipse intersections and sample the river edges along the chord.
   function lineCost(a,b){
     const dx=b.x-a.x,dy=b.y-a.y,d=dist(a,b);
     if(!d)return 0;
     for(const r of blocks){
       if(Math.min(a.x,b.x)>r.x+r.rx||Math.max(a.x,b.x)<r.x-r.rx||
          Math.min(a.y,b.y)>r.y+r.ry||Math.max(a.y,b.y)<r.y-r.ry)continue;
       const sx=(a.x-r.x)/r.rx,sy=(a.y-r.y)/r.ry,vx=dx/r.rx,vy=dy/r.ry;
       const t=clamp(0,-(sx*vx+sy*vy)/(vx*vx+vy*vy),1);
       if((sx+vx*t)**2+(sy+vy*t)**2<1)return Infinity;
     }
     const min=Math.min(a.x,b.x),max=Math.max(a.x,b.x);
     const nearWater=(max>westMin&&min<westMax)||(max>eastMin&&min<eastMax);
     if(nearWater&&dy){
       for(const edge of edges){
         const t=(edge.y-a.y)/dy;
         if(t>0&&t<1&&!ground(a.x+dx*t,edge.y,edge.bank))return Infinity;
       }
     }
     const n=Math.ceil(d*(nearWater?5:2));
     let total=0;
     for(let k=1;k<=n;k++){
       const x=a.x+dx*k/n,y=a.y+dy*k/n;
       if(nearWater&&!ground(x,y,banks[Math.round(y*10)],.045)&&
          !ground(x,y,TownPlan.bank(y),k<n ? .002 : 0))return Infinity;
       total+=costs[cell(x,y)];
     }
     return d*total/n;
   }
   function anchor(p){
     const i=cell(p.x,p.y);
     if(free[i]&&isFinite(lineCost(p,point(i))))return i;
     let at=-1,best=Infinity;
     for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
       const j=i+u+v*W;
       if(!free[j])continue;
       const q=point(j),d=dist(p,q);
       if(d<best&&isFinite(lineCost(p,q))){best=d;at=j}
     }
     return at;
   }
   // One reusable A* queue shared by Dream and the village walkers.
   const prev=new Int32Array(SIZE),g=new Float64Array(SIZE),f=new Float64Array(SIZE);
   const heap=new Int32Array(SIZE),pos=new Int32Array(SIZE);
   const steps=[-1,1,-W,W,-W-1,-W+1,W-1,W+1];
   function path(start,goal){
     if(start===goal)return [point(start)];
     const gx=goal%W,gy=Math.floor(goal/W);
     let length=0;
     function push(i){
       const dx=Math.abs(i%W-gx),dy=Math.abs(Math.floor(i/W)-gy);
       f[i]=g[i]+Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy);
       let j=pos[i]<0?length++:pos[i];
       while(j>0){
         const k=(j-1)>>1;
         if(f[heap[k]]<=f[i])break;
         heap[j]=heap[k];pos[heap[j]]=j;j=k;
       }
       heap[j]=i;pos[i]=j;
     }
     function pop(){
       const first=heap[0],last=heap[--length];
       pos[first]=-2;
       if(length){
         let j=0;
         while(j*2+1<length){
           let k=j*2+1;
           if(k+1<length&&f[heap[k+1]]<f[heap[k]])k++;
           if(f[last]<=f[heap[k]])break;
           heap[j]=heap[k];pos[heap[j]]=j;j=k;
         }
         heap[j]=last;pos[last]=j;
       }
       return first;
     }
     pos.fill(-1);g[start]=0;push(start);
     while(length){
       const i=pop();
       if(i===goal){
         const points=[point(i)];
         for(let j=i;j!==start;){j=prev[j];points.push(point(j))}
         return points.reverse();
       }
       for(let k=0;k<steps.length;k++){
         const j=i+steps[k];
         if(!free[j]||pos[j]===-2)continue;
         if(k>=4){
           const h=k%2?1:-1;
           if(!free[i+h]||!free[j-h])continue;
         }
         if(k>=2){
           const lo=Math.min(i,j),r=Math.floor(lo/W),row=crossingRows[r];
           if(row&&row.some(edge=>{
             const x=(lo%W+(Math.max(i,j)-lo-W)*(edge.y-r))/2;
             return !ground(x,edge.y,edge.bank,.02);
           }))continue;
         }
         const score=g[i]+(costs[i]+costs[j])*(k>=4?Math.SQRT1_2:.5);
         if(pos[j]>=0&&score>=g[j])continue;
         prev[j]=i;g[j]=score;push(j);
       }
     }
     return [];
   }
   function route(from,to){
     const a=settle(from.x,from.y),b=settle(to.x,to.y);
     if(dist(a,b)<11&&isFinite(lineCost(a,b)))return [a,b];
     const s=anchor(a),t=anchor(b);
     if(s<0||t<0)return [];
     const grid=path(s,t);
     if(!grid.length)return [];
     const chain=[a,...grid,b],result=[a],lengths=[0];
     for(let i=1;i<chain.length;i++){
       const p=chain[i-1],q=chain[i];
       lengths.push(lengths[i-1]+dist(p,q)*(costs[cell(p.x,p.y)]+costs[cell(q.x,q.y)])*.5);
     }
     for(let i=0;i<chain.length-1;){
       // Shorten long runs of grid steps without cutting across a shop
       // or replacing an appealing lane with a long diagonal over grass.
       let lo=i,hi=Math.min(chain.length,i+49),j=hi-1;
       while(hi-lo>1){
         const straight=lineCost(chain[i],chain[j]);
         if(Number.isFinite(straight)&&(straight<=(lengths[j]-lengths[i])*1.025+.32||j===i+1))lo=j;
         else hi=j;
         j=(lo+hi)>>1;
       }
       if(lo===i)return [];
       i=lo;
       if(dist(result[result.length-1],chain[i])>1e-6||i===chain.length-1)result.push(chain[i]);
     }
     return result;
   }
   return cached={key,level,blocks,route,settle,walkable};
 }

 function create(o){
   const map=o.map,wrap=o.wrap;
   const el=document.createElement('div');el.id='hero';el.setAttribute('aria-hidden','true');
   el.innerHTML='<i class="shadow"></i><i class="spr"></i><i class="drm" hidden></i><i class="mal" hidden><b></b></i>';
   map.append(el);
   const spr=el.querySelector('.spr'),drm=el.querySelector('.drm'),mal=el.querySelector('.mal');
   const mark=document.createElement('i');mark.className='heroMark';map.append(mark);
   const arrow=document.createElement('i');arrow.className='heroArrow';arrow.hidden=true;el.append(arrow);
   const wave=document.createElement('i');wave.className='heroWave';wave.setAttribute('aria-hidden','true');wave.style.width=REACH+'%';map.append(wave);
   const stick=o.stick,knob=stick.querySelector('i');

   let skin=DREAM,{cols:COLS,rows:ROWS,row:ROW}=DREAM;
   let x=TownPlan.start.x,y=TownPlan.start.y,face=1,row=ROW.rest,phase=0,aim=null,pose=null,poseT=0,last=0,raf=0,idleT=0;
   let joy=null,keys={},blockedT=0,tickT=0;
   // Drumming: the sheet's mallets land on cells 0 and 6, so a stroke plays
   // half of the twelve-frame cycle. The drum comes out with the first stroke
   // and is put away after a short rest; the count lasts a little longer.
   const AWAY=1300,LOST=3800,HIT=230,ONE=430;
   // With the stick held, the feet wait for as long as the player keeps the
   // beat going, then leave gently; a new push of the stick leaves at once.
   let restFor=ONE,leant=null,ease=1;
   let drumming=false,strokeT=0,half=0,strokes=0,lastStroke=0,lastOwn=-LOST,solo=null;
   // Another character's trick while it lasts: {t, move, timers}.
   let trick=null;
   // The mallet of a building site: nobody walks in the middle of a stroke.
   let busy=0,putAway=0;

   // ------------------------------------------------------------ drawing
   let drawnX,drawnY,drawnZ,drawnFace,drawnCell,drawnSheet,facades=[];
   function frame(r,f,still){
     const sheet=still&&skin.still||skin.sheet;
     if(sheet!==drawnSheet){spr.style.backgroundImage='url('+sheet+')';drawnSheet=sheet}
     const next=r*COLS+f;if(next===drawnCell)return;drawnCell=next;
     spr.style.backgroundPosition=(f*100/(COLS-1))+'% '+(r*100/(ROWS-1))+'%';
   }
   // Put on another character. Their cell is laid so that the feet stand
   // where Dream's stand.
   function wear(next){
     next||=DREAM;
     if(next.id===skin.id&&drawnSheet)return;
     drum(false);endTrick();pose=null;
     skin=next;COLS=skin.cols;ROWS=skin.rows;ROW=skin.row;drawnCell=drawnSheet=null;
     const w=skin.box*100;
     Object.assign(spr.style,{inset:'auto',width:w+'%',height:w+'%',left:(50-w/2)+'%',top:(92.8-skin.foot*w)+'%',
       backgroundSize:COLS*100+'% '+ROWS*100+'%'});
     for(const src of [skin.sheet,skin.still])if(src){const i=new Image();i.src=src}
     el.dataset.who=skin.id;frame(ROW.rest,0,true);wake();
   }
   function revealDream(){
     for(const lot of facades){
       const dy=lot.y-y;
       const behind=dy>.5&&dy<lot.h&&Math.abs(x-lot.x)<lot.r;
       if(behind!==lot.shaded){
         lot.node.classList.toggle('behindDream',behind);
         lot.shaded=behind;
       }
     }
   }
   // Between two set places the picture is only slid: that costs the page no
   // layout. The place itself is set anew when standing still or far away.
   let baseX=null,baseY=null,slid=false;
   function draw(){
     if(x!==drawnX||y!==drawnY||slid&&!width){
       const dx=(x-baseX)*width/100,dy=(y-baseY)*height/100,z=Math.round(y*10)+5;
       if(baseX===null||!width||Math.abs(dx)+Math.abs(dy)>420)settleAt();
       else{el.style.translate=dx.toFixed(2)+'px '+dy.toFixed(2)+'px';slid=true}
       if(z!==drawnZ)el.style.zIndex=drawnZ=z;
       el.at={x,y};drawnX=x;drawnY=y;revealDream();
     }else if(slid)settleAt();
     if(face!==drawnFace){spr.style.setProperty('--face',face);drawnFace=face}
   }
   function settleAt(){el.style.left=x+'%';el.style.top=y+'%';el.style.translate='';baseX=x;baseY=y;slid=false}
   // Measure the trail on the ground. Sliding the camera, holding the stick
   // against a bank and standing still should never grow flowers.
   // They have a holder of their own: a new child straight under the map
   // would make the page look over all of the map's children again.
   const buds=[],trail=document.createElement('div');map.append(trail);
   let foot=0,travel=0;
   function footprints(px,py){
     const dx=(x-px)*2,dy=y-py,step=Math.hypot(dx,dy);
     if(step===0||step>5)return;
     travel+=step;
     if(travel<3.1/ZOOM)return;
     travel%=3.1/ZOOM;
     o.sound?.('stride');
     if(calm.matches||!el.animate)return;
     const index=foot%12,side=(foot++%2?1:-1)*.8;
     let bud=buds[index];
     if(!bud){
       bud=document.createElement('i');bud.setAttribute('aria-hidden','true');
       trail.append(bud);buds[index]=bud;
     }
     const bridge=water(px,py);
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

   let nav=navigation(o.level()),escape=null;
   const settle=(px,py)=>nav.settle(px,py);
   function refresh(){
     // The lot elements are replaced during village renders. Cache their
     // anchors here so walking never has to measure a DOM rectangle.
     facades=Array.from(map.querySelectorAll('.lot.built'),node=>{
       const cls=node.classList,p=TownPlan.places[+node.dataset.i];
       const w=cls.contains('tree')?8.1:cls.contains('landmark')?6.9:cls.contains('small')?3.1:5.5;
       const k=BIG/ZOOM*(parseFloat(node.style?.getPropertyValue?.('--grow'))||1);
       return {node,x:p.x,y:p.y,r:w*k*.47+.4,h:w*k*1.7,shaded:cls.contains('behindDream')};
     });
     revealDream();refreshNavigation();
   }
   function refreshNavigation(){
     const current=navigation(o.level());
     if(current===nav)return;
     nav=current;
     // If a new house occupies the point under Dream, walk out to its
     // nearest edge instead of snapping the sprite across the map.
     escape=nav.walkable(x,y)?null:settle(x,y);
     if(aim)Object.assign(aim,settle(aim.x,aim.y));
   }
   function steer(ux,uy,step,dt){
     // Small substeps keep narrow embankments solid even at 20 fps.
     const oldX=x,oldY=y,n=Math.max(1,Math.ceil(step/.35));
     const dx=ux*step/(2*n),dy=uy*step/n;
     for(let j=0;j<n;j++){
       if(nav.walkable(x+dx,y+dy)){x+=dx;y+=dy}
       else if(dx&&nav.walkable(x+dx,y))x+=dx;
       else if(dy&&nav.walkable(x,y+dy))y+=dy;
       else break;
     }
     if(x!==oldX||y!==oldY){blockedT=0;return}
     const side=water(x+dx,y+dy);
     if(!side||open(side,o.level()))return;
     blockedT+=dt;
     if(blockedT>.5){blockedT=-4;o.blocked?.(side)}
   }
   // ------------------------------------------------------------ loop
   function input(){
     const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
     return joy&&joy.on?joy:kx||ky?{vx:kx,vy:ky}:null
   }
   function fresh(p){
     if(!leant)return true;
     return (p.vx*leant.vx+p.vy*leant.vy)<.64*Math.hypot(p.vx,p.vy)*Math.hypot(leant.vx,leant.vy);
   }
   let run=0;   // 0-1: warmed up to a dash after a moment at full tilt
   function tick(now){
     raf=0;
     const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
     if(!o.visible()){last=0;setTimeout(()=>{if(!raf)raf=requestAnimationFrame(tick)},300);return}
     const px=x,py=y;
     let speed=SPEED;
     const pad=o.inside?.()?null:input();
     // Nobody walks while doing their own thing. Between two strokes, and out
     // of Dream's own happy tune, the stick puts the drum away first.
     if(drumming&&solo&&aim?.go){drum(false);ease=0;run=0}
     if(drumming&&pad&&Math.hypot(pad.vx,pad.vy)>.12&&(solo||now-lastStroke>(fresh(pad)?HIT:restFor))){drum(false);ease=0;run=0}
     if(!o.frozen()&&!o.inside?.()&&!drumming&&!trick&&now>busy){
       if(escape){
         const f=Math.min(1,dt*SPEED/Math.max(1e-8,dist({x,y},escape)));
         x+=(escape.x-x)*f;y+=(escape.y-y)*f;
         if(f===1)escape=null;
       }else if(pad){
         const m=Math.hypot(pad.vx,pad.vy);
         if(m>.12){
           if(aim)aim.go=false;
           const scale=1/Math.max(1,m);
           run=Math.min(1,m)>.85?Math.min(1,run+dt*1.6):Math.max(0,run-dt*4);
           speed=SPEED*(.55+.62*Math.min(1,m*1.35)+.28*run);
           ease=Math.min(1,ease+dt*6);speed*=.3+.7*ease;
           steer(pad.vx*scale,pad.vy*scale,speed*dt,dt);
         }
       }else if(aim?.go&&aim.leg){
         // On an errand Dream trots there without the stick; the stick takes over at once.
         const q=aim.leg,left=dist({x,y},q),bx=x,by=y;
         if(left>.02){
           run=Math.min(1,run+dt*1.6);ease=Math.min(1,ease+dt*6);
           speed=SPEED*(1.17+.28*run)*(.3+.7*ease);
           const f=Math.min(speed*dt,left);steer((q.x-x)*2/left,(q.y-y)/left,f,dt)
         }
         aim.stuck=dist({x,y},{x:bx,y:by})<.002?(aim.stuck||0)+dt:0;
         if(aim.stuck>.9)aim.go=false;
       }else run=0;
     }
     if(aim&&!o.frozen())point(now);
     const ux=(x-px)*2,uy=y-py,moving=!!(ux||uy);
     if(px!==x||py!==y)footprints(px,py);
     else if(!moving)travel=0;
     if(solo)perform(now,moving);
     if(drumming&&now-lastStroke>AWAY)drum(false);
     if(drumming){
       const f=half+Math.min(5,Math.floor((now-strokeT)/38));
       drm.style.backgroundPosition=((f%4)*100/3)+'% '+(Math.floor(f/4)*50)+'%';
       follow(dt,false);return;
     }
     if(trick){
       const u=(now-trick.t)/skin.act.ms;
       if(u>=1)endTrick();
       else{
         if(ROW.act!=null){const q=skin.act.seq,n=q?q.length:COLS;frame(ROW.act,q?q[Math.floor(u*n)]:Math.floor(u*n))}
         else frame(ROW.rest,Math.floor((skin.act.still?u*3:u*4)*COLS)%COLS,true);
         follow(dt,false);return;
       }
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
       frame(ROW.rest,Math.floor(idleT*(COLS===10?7:4))%COLS,true);
     }
     follow(dt,moving);
   }
   // The window moves first, while the page is still settled; the pictures after.
   function follow(dt,moving){
     camera(dt);draw();
     tickT+=dt;
     if(tickT>.18){tickT=0;o.tick?.(x,y,moving)}
     wake();   // something in this frame may have asked for the next one already
   }
   // Point the way to a place chosen on the map. The player still walks: the
   // arrow turns towards the next corner of the road there.
   function point(now){
     const left=dist({x,y},aim);
     if(left<(aim.go?NEXT:THERE)){const then=aim.then;forget();hop();then?.();return}
     if(now>aim.until)return forget();
     if(now<aim.next)return;
     aim.next=now+320;
     const way=nav.route({x,y},aim);
     let q=aim;
     for(const w of way.slice(1))if(dist({x,y},w)>(aim.go?.9:THERE*.5)){q=w;break}
     aim.leg=q;if(aim.go){arrow.hidden=true;aim.next=now+90;return}
     arrow.style.setProperty('--turn',(Math.atan2(q.y-y,(q.x-x)*2)*180/Math.PI).toFixed(1)+'deg');
     arrow.hidden=false;
   }
   function forget(){aim=null;arrow.hidden=true;mark.classList.remove('on')}
   // Follow the feet on both axes. Keep a little more of the scene visible
   // above Dream's head and limit lag on narrow phones. Dragging only moves
   // Dream, never the map independently.
   let width=0,height=0,viewW=0,viewH=0,camX=null,camY=null;
   function centre(){
     width=map.clientWidth;height=map.clientHeight;if(slid)settleAt();
     viewW=wrap.clientWidth;viewH=wrap.clientHeight;
     camX=camY=null;camera(0);
   }
   function camera(dt){
     if(!width||!height||!viewW||!viewH)return;
     const gx=clamp(0,x*width/100-viewW*.5,Math.max(0,width-viewW));
     const focusY=viewW>viewH?clamp(.56,.645-Math.max(0,viewH-310)/1350,.645):.56;
     const gy=clamp(0,y*height/100-viewH*focusY,Math.max(0,height-viewH));
     const ease=calm.matches||camX===null?1:1-Math.exp(-dt*8);
     const nx=clamp(gx-viewW*.18,camX===null?gx:camX+(gx-camX)*ease,gx+viewW*.18);
     const ny=clamp(gy-viewH*.18,camY===null?gy:camY+(gy-camY)*ease,gy+viewH*.18);
     // The map is slid, not scrolled: a scroll makes the page work out every
     // style twice in one frame.
     const sx=Math.round(nx),sy=Math.round(ny);
     if(camX===null||sx!==Math.round(camX)||sy!==Math.round(camY)){
       map.style.translate=-sx+'px '+-sy+'px';globalThis.HavenSight?.moved(sx,sy)
     }
     camX=nx;camY=ny;
   }
   if(typeof ResizeObserver==='function'){
     const resize=new ResizeObserver(centre);
     resize.observe(wrap);resize.observe(map);
   }
   addEventListener('resize',centre);
   function wake(){if(!raf)raf=requestAnimationFrame(tick)}

   // ------------------------------------------------------------ actions
   // `go`: walk there without being led; otherwise the arrow shows the way.
   function guide(px,py,then,go=false){
     if(!Number.isFinite(px)||!Number.isFinite(py))return false;
     refreshNavigation();forget();
     const k=region(px,py);
     if(!open(k,o.level())){o.blocked?.(k);return false}
     aim={...settle(px,py),then,go,next:0,until:performance.now()+90000};
     mark.style.left=aim.x+'%';mark.style.top=aim.y+'%';mark.classList.add('on');
     wake();return true;
   }
   function hello(){if(ROW.hello!=null){pose='hello';poseT=performance.now()+900}o.sound?.('hello');heart();wake()}
   function hop(){spr.classList.remove('hop');void spr.offsetWidth;spr.classList.add('hop')}
   function cheer(){hello();hop()}
   function heart(text='♥'){
     const h=document.createElement('b');h.className='heroHeart';h.textContent=text;el.append(h);
     setTimeout(()=>h.remove(),1100);
   }
   function drum(on){
     if(on===drumming)return;
     drumming=on;drm.hidden=!on;spr.style.visibility=on?'hidden':'';
     if(on){lastStroke=performance.now();half=6;strokeT=0}
     else solo=null;
     o.drumChange?.(on);wake();
   }
   // One stroke. `own` is the player's; Dream's own happy drumming is not
   // counted, and stops as soon as the player joins in.
   function stroke(own=true){
     if(skin.act||!o.visible()||o.frozen())return;
     const now=performance.now();
     if(own){
       // Two strokes make a beat: wait a little longer than the gap between them.
       const gap=now-lastOwn;restFor=gap<1000?clamp(ONE,gap*1.5,1200):ONE;
       solo=null;
       if(now-lastOwn>LOST)strokes=0;
       lastOwn=now;strokes++;
     }
     const p=input();leant=p&&Math.hypot(p.vx,p.vy)>.12?{vx:p.vx,vy:p.vy}:null;
     drum(true);
     half=half?0:6;strokeT=lastStroke=now;
     const n=document.createElement('b'),k=half?strokes:strokes+2;
     n.className='heroNote';n.textContent=['♪','♫','♩','♬'][k%4];
     n.style.setProperty('--dx',(Math.random()*90-45).toFixed(0)+'%');
     n.style.color=['#ff5d8f','#ffb020','#3cb4ff','#9a6bff','#3ccf6a'][k%5];
     el.append(n);setTimeout(()=>n.remove(),1000);
     ring();o.beat?.(own?strokes:0,own);wake();
   }
   // One stroke of the mallet towards the wall: raised, brought down, a nod.
   function hammer(dir){
     if(!o.visible()||o.frozen())return;
     drum(false);endTrick();pose=null;
     face=dir;busy=performance.now()+215;idleT=0;row=ROW.e;frame(row,0);draw();
     mal.style.setProperty('--mside',dir);mal.hidden=false;clearTimeout(putAway);putAway=setTimeout(()=>mal.hidden=true,620);
     if(!calm.matches&&mal.animate){
       const opt={duration:235,easing:'cubic-bezier(.4,0,.3,1)'};
       mal.firstChild.animate([{rotate:'-12deg'},{rotate:'-62deg',offset:.28},{rotate:'46deg',offset:.5},{rotate:'30deg',offset:.7},{rotate:'-12deg'}],opt);
       spr.animate([{rotate:'0deg',translate:'0 0'},{rotate:-7*dir+'deg',translate:'0 -3%',offset:.28},{rotate:9*dir+'deg',translate:2*dir+'% 2%',offset:.5},{rotate:'0deg',translate:'0 0'}],opt);
     }
     wake();
   }
   // What the others do instead of drumming (cast.js has the list). It can be
   // started again once it is nearly over. The walk waits until it is done.
   function act(own=true){
     const a=skin.act;
     if(!a||!o.visible()||o.frozen())return false;
     const now=performance.now();
     if(trick&&now-trick.t<a.ms*.72)return false;
     endTrick();
     trick={t:now,timers:[]};
     const later=(ms,f)=>trick.timers.push(setTimeout(f,ms));
     const still=calm.matches||!spr.animate;
     if(a.keys&&!still){
       spr.style.transformOrigin=a.origin||'50% '+skin.foot*100+'%';
       trick.move=spr.animate(a.keys,{duration:a.ms,easing:'ease-in-out'});
     }
     for(const [name,depth,ms=0] of a.sound||[])later(ms,()=>o.sound?.(name,depth??undefined));
     for(const fx of a.fx||[])later(a.ms*fx[2],()=>HavenCast.toss(el,fx,calm.matches));
     if(!still)for(let k=0;k<(a.ring||1);k++)later(a.ms*(a.ring?.22:.1)+k*170,ring);
     if(a.arc&&!still)later(a.ms*.16,()=>{
       const b=document.createElement('i');b.className='castArc';el.append(b);
       b.animate([{opacity:0,scale:'.3'},{opacity:1,scale:'1.06',offset:.25},{opacity:1,scale:'1',offset:.75},{opacity:0,scale:'1.04'}],{duration:a.ms*.95,easing:'ease-out',fill:'both'}).onfinish=()=>b.remove();
     });
     o.acted?.(own,a.ms);wake();return true;
   }
   function endTrick(){
     if(!trick)return;
     trick.move?.cancel();trick.timers.forEach(clearTimeout);trick=null;
   }
   function ring(){
     if(calm.matches||!wave.animate)return;
     wave.style.left=x+'%';wave.style.top=y+'%';
     wave.animate([{transform:'translate(-50%,-58%) scale(.12)',opacity:.95},{transform:'translate(-50%,-58%) scale(1)',opacity:0}],{duration:620,easing:'cubic-bezier(.2,.7,.4,1)'});
   }
   // Dream is happy: a little tune of her own, one gap (ms) after the other.
   const TUNE=[380,380,190,190,380,380,190,190,190,190,0];
   function rejoice(){
     if(skin.act)return act(false);
     if(drumming||solo||o.frozen()||!o.visible())return false;
     solo={i:0,at:performance.now()+80};
     wake();return true;
   }
   function perform(now,moving){
     if(moving||o.frozen()){solo=null;return}
     if(now<solo.at)return;
     const gap=TUNE[solo.i++];
     solo.at=Math.max(now-60,solo.at)+gap;
     const song=solo;stroke(false);
     solo=gap?song:null;
   }
   // A speech bubble over Dream's head.
   let bubble=null,bubbleT=0;
   function say(text,ms=1600){
     if(!bubble){bubble=document.createElement('b');bubble.className='heroSay';el.append(bubble)}
     bubble.textContent=text;bubble.classList.remove('on');void bubble.offsetWidth;bubble.classList.add('on');
     clearTimeout(bubbleT);bubbleT=setTimeout(()=>bubble.classList.remove('on'),ms);
   }
   function placeAt(px,py){
     cancelInput();forget();refresh();
     const s=settle(px,py);x=s.x;y=s.y;escape=null;draw();centre();wake();
   }

   // ------------------------------------------------------------ input
   const R=28;  // how far the knob travels, in px
   function mapPoint(e){
     const r=map.getBoundingClientRect();
     return {x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100};
   }
   // The first finger that lands keeps the stick; another one may drum.
   function take(e,held,host=map){
     if(joy||o.frozen()||e.button>0)return;
     const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
     joy={id:e.pointerId,sx:held?cx:e.clientX,sy:held?cy:e.clientY,cx,cy,vx:0,vy:0,on:false,held,host};
     stick.classList.remove('hint');
     if(held){try{stick.setPointerCapture(e.pointerId)}catch{}push(e)}
   }
   function push(e){
     if(!joy||joy.id!==e.pointerId)return;
     const dx=e.clientX-joy.sx,dy=e.clientY-joy.sy,d=Math.hypot(dx,dy);
     if(!joy.on){
       if(!joy.held&&d<7)return;
       joy.on=true;stick.classList.add('on');
       if(!joy.held){
         try{joy.host.setPointerCapture(e.pointerId)}catch{}
         stick.style.translate=(joy.sx-joy.cx)+'px '+(joy.sy-joy.cy)+'px';
       }
     }
     const k=Math.min(1,d/R)/Math.max(d,1e-6);
     joy.vx=dx*k;joy.vy=dy*k;
     knob.style.translate=(joy.vx*R)+'px '+(joy.vy*R)+'px';
     wake();
   }
   function rest(){
     joy=null;stick.classList.remove('on');
     stick.style.translate=knob.style.translate='';
   }
   function release(e){
     if(!joy||joy.id!==e.pointerId)return;
     const was=joy;rest();
     if(was.on){
       if(was.held)return;
       // A drag is not a tap: keep the click from reaching what lies under it.
       const stop=ev=>{ev.stopPropagation();ev.preventDefault()};
       map.addEventListener('click',stop,{capture:true,once:true});
       setTimeout(()=>map.removeEventListener('click',stop,true),0);
       return;
     }
     if(e.type!=='pointerup'||!o.visible()||o.frozen()||!map.contains(e.target)||e.target.closest('button'))return;
     // Tapping Dream herself says hello. Tapping the ground does nothing.
     const p=mapPoint(e);
     if(Math.abs(p.x-x)<2.0&&p.y<y+.6&&p.y>y-7.2){cheer();o.poke?.()}
   }
   map.addEventListener('pointerdown',e=>take(e,false));
   stick.addEventListener('pointerdown',e=>{e.preventDefault();take(e,true)});
   map.addEventListener('pointermove',push);stick.addEventListener('pointermove',push);
   // A release outside the map, an app switch or an opening window must
   // never leave a movement vector latched.
   addEventListener('pointerup',release,true);
   addEventListener('pointercancel',release,true);
   for(const host of [map,stick])host.addEventListener('lostpointercapture',e=>{
     if(e.target===host&&joy?.on&&joy.id===e.pointerId)cancelInput();
   });
   // A room indoors takes the finger just as the ground does.
   function hold(host){host.addEventListener('pointerdown',e=>take(e,false,host));host.addEventListener('pointermove',push)}
   function cancelInput(){keys={};rest()}
   const KEYS={ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,w:1,a:1,s:1,d:1};
   addEventListener('keydown',e=>{
     if(e.key===' '&&o.visible()&&!o.frozen()&&!e.target.closest?.('button,a,input,textarea')){e.preventDefault();if(!e.repeat)o.drumKey?.();return}
     if((e.key==='e'||e.key==='E'||e.key==='Enter')&&o.visible()&&!o.frozen()&&!e.target.closest?.('button,a,input,textarea')){e.preventDefault();if(!e.repeat)o.touchKey?.();return}
     if(!KEYS[e.key]||!o.visible()||o.frozen()||e.target.closest?.('input,textarea'))return;
     keys[e.key]=true;e.preventDefault();wake();
   });
   addEventListener('keyup',e=>{if(KEYS[e.key])keys[e.key]=false});
   addEventListener('blur',cancelInput);
   addEventListener('pagehide',cancelInput);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInput()});

   placeAt(x,y);wear(o.skin?.());
   return {wear,act,hold,get pad(){return input()},get who(){return skin.id},get acting(){return trick?(performance.now()-trick.t)/skin.act.ms:0},get skin(){return skin},
     centre,refresh,settle,cancelInput,guide,hello,cheer,hop,heart,placeAt,drum,stroke,hammer,rejoice,say,reach:REACH,get aim(){return aim&&{x:aim.x,y:aim.y,turn:parseFloat(arrow.style.getPropertyValue('--turn'))||0}},get drumming(){return drumming},get x(){return x},get y(){return y}};
 }
 globalThis.HavenHero={
   create,
   route:(from,to,level)=>navigation(level).route(from,to),
   walkable:(x,y,level)=>navigation(level).walkable(x,y)
 };
})();
