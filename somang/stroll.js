// Locations are percentages of the painted village. The camera and footsteps use the same space.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const distance=(a,b)=>Math.hypot((a[0]-b[0])*1.5,a[1]-b[1]);
 const at=([x,y])=>'left:'+x+'%;top:'+y+'%';
 const face=(from,to)=>to[0]<from[0]?-1:1;
 const place=(el,p)=>{el.style.left=p[0]+'%';el.style.top=p[1]+'%'};
 // One pointer owns the stick. Dragging the scenery still belongs to the camera.
 function controls(stick,opts,use){
   const keys=new Set(),cap=stick.querySelector('i');
   const axes={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
     KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]};
   let pointer=null,bounds,x=0,y=0,tap=0,nx=0,ny=0;
   const button=code=>code==='KeyE'||code==='Space'||code==='Enter';
   function update(a,b){
     const mag=Math.hypot(a,b),scale=mag<.14?0:Math.min(1,mag)/mag;
     x=a*scale;y=b*scale;
     stick.classList.toggle('pressed',!!(x||y));
     cap.style.transform='translate('+x*51+'%,'+y*51+'%)';
   }
   function keyboard(){
     let a=0,b=0;for(const key of keys){a+=axes[key][0];b+=axes[key][1]}
     update(a,b);
   }
   function point(e){
     const a=(e.clientX-bounds.left-bounds.width/2)/(.33*bounds.width);
     const b=(e.clientY-bounds.top-bounds.height/2)/(.33*bounds.height);
     update(a,b);
   }
   function nudge(){
     // Short key presses and taps must survive a dropped frame.
     nx=x;ny=y;tap=88;
   }
   function reset(){
     tap=0;keys.clear();pointer=null;update(0,0);
   }
   stick.addEventListener('pointerdown',e=>{
     if(pointer!==null||e.button!==0)return;
     e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);
     bounds=stick.getBoundingClientRect();point(e);nudge();
   },opts);
   stick.addEventListener('pointermove',e=>{
     if(pointer!==e.pointerId)return;
     point(e);if(!x&&!y)tap=0;
   },opts);
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{
     if(pointer!==e.pointerId)return;
     if(ev!=='pointerup')tap=0;
     pointer=null;keyboard();
   },opts);
   window.addEventListener('keydown',e=>{
     if(e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
     if(axes[e.code]){
       e.preventDefault();
       if(!e.repeat){
         Sounds.unlock();keys.add(e.code);
         if(pointer===null){keyboard();nudge()}
       }
     }else if(button(e.code)&&!e.repeat){
       if(e.code!=='KeyE'&&e.target.closest?.('button:focus-visible')&&!keys.size)return;
       e.preventDefault();Sounds.unlock();use();
     }
   },opts);
   window.addEventListener('keyup',e=>{
     if(keys.delete(e.code)&&pointer===null)keyboard();
   },opts);
   window.addEventListener('blur',reset,opts);
   window.addEventListener('pagehide',reset,opts);
   return {
     read(dt){
       const pulse=tap>0&&!(x||y);
       tap-=dt;
       return pulse?[nx,ny]:[x,y];
     },reset
   };
 }

 let active;
 function stop(){
   if(!active)return;
   active.dispose();active=null;
 }
 function start(o){
  stop();
  const {game,world,d,sc,dock,camera,savePosition,sound,quiet,guide,explore,hunt,story}=o;
  const pickups=hunt?o.clues.filter(c=>!o.found.includes(c.id)):[];
  const main=pickups[0]?.pos||o.goal;
  const zone=o.zone,mailbox=zone.mail;
  const lastPlot=zone.stops[o.count-1];
  const entry=lastPlot?zone.snap([lastPlot[0]+(lastPlot[0]<50?-3.8:3.8),lastPlot[1]+4.3]):zone.start;
  let pos=o.position?zone.snap(o.position):entry;
  const label=pickups.length?o.huntLabel+' 줍기':guide+'에게 가기';
  let walk=null,raf,lastTime=performance.now(),clock=0,heading=face(pos,main),gotThere=0,foot=0,rendered=-1;
  let paused=false;
  const spots=[{pos:mailbox,type:'mail',tag:'우편 배달',a11y:'우편함으로 가기 · 폴짝! 우편 배달'}];
  if(pickups.length){
    pickups.forEach(c=>spots.push({pos:c.pos,id:c.id,type:'clue',tag:o.huntLabel,a11y:o.huntLabel+' 줍기'}));
  }else{
    spots.push({pos:main,type:'guide',tag:guide,a11y:guide+(d?'와':'이와')+' 대화하기'});
  }
  for(const g of o.guests){
    if(spots.every(s=>distance(s.pos,g.pos)>8))spots.push(g);
  }
  const goal=spots[1];
  const mid=Math.abs(pos[0]-main[0])<12&&Math.abs(pos[1]-main[1])<25?[(pos[0]+main[0])*.5,(pos[1]+main[1])*.5]:pos.slice();
  const peeks=zone.stops.map((p,i)=>({type:'peek',id:i,pos:p,tag:(i+1)+'번 길목'}));
  const marks=[...o.built.map(b=>b.pos),...spots.map(s=>s.pos),pos];
  camera.sync({key:'walk/'+d+'/'+o.id,mode:explore?'explore':'walk',target:mid,marks,smooth:o.smooth});
  const dots=$('dots').children;
  spots.forEach((s,i)=>dots[i+o.built.length].classList.add(s.type));
  const playerDot=dots[dots.length-1];playerDot.classList.add('you');
  const deck=$('isleDeck');
  const markers=Array.from(deck.querySelectorAll('.waypad:not(.openPad)'));
  for(const el of markers)el.dataset.tale=o.tales[Number(el.dataset.landmark)];
  let scout=null;
  const stampEls=Array.from(deck.querySelectorAll('[data-stamp]'));
  function gather(){
    for(const el of stampEls){
      const i=Number(el.dataset.stamp);
      if(!el.isConnected||o.stamps.includes(i)||distance(pos,zone.sides[i])>2.95)continue;
      el.classList.add('gathered');setTimeout(()=>el.remove(),480);
      o.collect(i,zone.sides[i]);
    }
  }
  game.classList.add('onFoot');
  const person=(s,i)=>{
   const body=s.type==='mail'?'postbox.svg':s.type==='clue'?o.item+'.webp':'npc'+(s.type==='guest'?s.id:d)+(s.type==='guide'&&o.worried?'w':'')+'.webp';
   const msg=s.type==='guide'?o.greeting:s.type==='guest'?'…':'';
   return '<button class="resident '+s.type+'" style="'+at(s.pos)+'" data-walk="'+i+'" data-clue="'+(s.id??'')+'" aria-label="'+s.a11y+'">'+
     (msg?'<span class="callout">'+(s.type==='guide'?'<b>!</b>':'')+msg+'</span>':'')+
     '<i></i><img alt="" src="art/'+body+'"><span class="nameTag">'+s.tag+'</span></button>';
  };
  const trail=document.createElement('div');trail.className='pebbleTrail';
  sc.innerHTML=spots.map(person).join('')+
   '<div class="stroller" aria-label="드림이" role="img"><i></i><canvas width="300" height="276"></canvas></div>';
  const me=sc.querySelector('.stroller'),canvas=me.querySelector('canvas'),ctx=canvas.getContext('2d');
  sc.prepend(trail);
  const stepView=(x,y)=>Math.abs(y)<Math.abs(x)*.84?'walk':y<0?'away':'toward';
  const mePose=(pose,stride)=>{
   ctx.clearRect(0,0,300,276);
   DreamStep.paint(ctx,150,252,220,stride%1,pose,heading);
  };
  const note=pickups.length?'남은 '+o.huntLabel+' '+pickups.length+'개':explore&&!story?'마을 산책':o.mission;
  dock.innerHTML='<div class="walkDock">'+
   '<div class="waySign" aria-live="polite">'+note+'</div>'+
   '<div class="walkButtons"><button class="action" data-action="plaza" aria-label="소망 광장 · 마을 꾸미기"><img src="art/shop0.webp" alt="">꾸미기</button>'+
   '<button class="action grass" data-trip="go"><img alt="" src="art/'+(pickups.length?o.item:'npc'+d)+'.webp">'+label+'</button>'+
   (explore?'<button class="action" data-trip="back" aria-label="이야기 계속"><img src="art/p11.webp" alt=""></button>':'')+
   '</div></div>';
  dock.insertAdjacentHTML('beforeend','<button class="mailSide" data-trip="post" aria-label="미니게임 · 폴짝! 우편 배달"><img src="art/postbox.svg" alt="">배달</button>');
  const sign=dock.querySelector('.waySign');
  dock.insertAdjacentHTML('afterbegin','<div class="stick" role="group" aria-label="드림이 이동 조이스틱" title="끌어서 걷기 · 방향키 또는 WASD">'+
    '<b></b><b></b><b></b><b></b><i><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 25 15 38 20 25 25 20 38 15 25 2 20 15 15Z"/></svg></i></div>');
  const stick=dock.querySelector('.stick'),mission=dock.querySelector('[data-trip="go"]'),post=dock.querySelector('[data-trip="post"]');
  const initial=mission.innerHTML;
  let neighbor=null,manual=null;
  function nearby(){
    // A deliberate action starts a conversation. Passing friends never opens a dialog.
    let best=8.45,next=null;
    for(const s of spots){
      const dist=distance(pos,s.pos);
      if(dist<best&&(s.type!=='mail'||dist<6.9)){best=dist;next=s}
    }
    const hint=next?null:markers.find(el=>distance(pos,zone.stops[Number(el.dataset.landmark)])<5.8);
    if(hint!==scout){
      scout?.classList.remove('scouting');scout=hint;
      scout?.classList.add('scouting');
    }
    if(next===neighbor)return;
    neighbor=next;
    sc.querySelectorAll('[data-walk]').forEach((el,i)=>el.classList.toggle('approached',spots[i]===neighbor));
    const mail=neighbor?.type==='mail';
    post.classList.toggle('inReach',mail);
    mission.classList.toggle('inReach',!!neighbor&&!mail);
    if(neighbor&&!mail){
      const clue=neighbor.type==='clue';
      const art=clue?o.item:'npc'+(neighbor.type==='guide'?d:neighbor.id);
      mission.innerHTML='<img alt="" src="art/'+art+'.webp">'+(clue?'주워 보기':'대화하기');
    }else mission.innerHTML=initial;
    sign.textContent=neighbor?(mail?'우편함 · 배달하러 가기':neighbor.type==='clue'?neighbor.tag+' 발견!':neighbor.tag+' · 이야기 듣기'):note;
  }
  dock.insertAdjacentHTML('beforeend','<button class="wayBeacon" data-trip="go" aria-label="'+label+' · 방향 안내" hidden><img alt="" src="art/'+(hunt?o.item:'npc'+d)+'.webp"><i></i></button>'+
    (explore&&o.count?'<button class="action blue fixVillage" data-action="arrange">꾸미기</button>':''));
  const beacon=dock.querySelector('.wayBeacon');
  const bubble=sc.querySelector('.guide .callout');
  const direct=()=>{
    const [u,v]=camera.project(...main);
    const seen=u>.085&&u<.915&&v>.34&&v<.88&&!(u>.81&&v<.41);
    beacon.hidden=seen||!!walk;
    if(bubble)bubble.hidden=!seen||u<.145||u>.855||v<.43&&u<.31;
    if(!beacon.hidden){
      const dx=(u-.5)*game.clientWidth,dy=(v-.62)*game.clientHeight;
      beacon.style.left=clamp(u*100,10,90)+'%';beacon.style.top=clamp(v*100-6,53,73)+'%';
      beacon.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
    }
  };
  direct();
  const myEvent=new AbortController(), opts={signal:myEvent.signal};
  const input=controls(stick,opts,()=>scout?plot(Number(scout.dataset.landmark)):go(neighbor||goal));
  const p0=()=>{place(me,pos);place(playerDot,pos);gather()};
  p0();mePose('idle',0);
  DreamStep.ready(()=>{if(me.isConnected&&!walk&&!manual)mePose('idle',clock/2650)});
  const route=(a,b,ref,along=true)=>{
    const path=zone.travel(a,b,along);
    const count=Math.min(105,Math.ceil(path.length/1.95));
    const dots=[];
    for(let j=1;j<count;j++){
      const [x,y]=path.point(j/count);
      dots.push('M'+(x*1.5).toFixed(2)+' '+y.toFixed(2)+'h.01');
    }
    const shape=dots.join('');
    trail.innerHTML='<svg aria-hidden="true" viewBox="0 0 150 100" stroke-linecap="round"><path transform="translate(0 .1)" d="'+shape+'" stroke="#a450148f" stroke-width=".93"/><path d="'+shape+'" stroke="#fff9b9" stroke-width=".79"/></svg>'+(ref?'':'<b style="'+at(b)+'"></b>');
    return path;
  };
  const landing=s=>{
    if(s.type==='clue'||s.type==='stamp')return s.pos;
    const shift=4.24,dir=pos[0]<=s.pos[0]?-1:1;
    const left=[s.pos[0]+dir*shift,s.pos[1]+1.7],right=[s.pos[0]-dir*shift,s.pos[1]+1.7];
    const a=zone.snap(left),b=zone.snap(right);
    return distance(a,left)<2||distance(b,right)>2?a:b;
  };
  const guideTrail=()=>{
    if(story&&distance(pos,main)>8.5)route(pos,main,true);else trail.replaceChildren();
  };
  guideTrail();nearby();
  function finishManual(){
    if(!manual)return;
    manual=null;foot=0;sc.classList.remove('walking');
    mePose('idle',clock/2650);savePosition(pos.slice());guideTrail();direct();nearby();
  }
  function steer(ax,ay,dt){
    if(!manual){
      walk=null;gotThere=0;foot=0;
      trail.replaceChildren();me.classList.remove('arrived');
      sc.classList.add('walking');
      manual={follow:camera.follow(true),stride:0};
      sign.textContent=note;neighbor=undefined;nearby();
    }
    // Both axes use painted-world height, including diagonals and the zoomed view.
    const pace=.0228*dt,aspect=world.offsetHeight/world.offsetWidth;
    const next=zone.slide(pos,[pos[0]+pace*ax*aspect,pos[1]+pace*ay]);
    const delta=distance(next,pos);
    if(Math.abs(ax)>.07)heading=ax<0?-1:1;
    if(delta>.001){
      pos=next;p0();manual.stride+=delta/10.6;
      mePose(stepView(ax,ay),manual.stride);
      if(Math.floor(manual.stride*2)>foot){
        foot=Math.floor(manual.stride*2);sound('step',1+foot%2);dust();
      }
    }else mePose('idle',clock/2650);
    manual.follow(pos[0],pos[1]-1);nearby();
    if(clock-rendered>75){direct();rendered=clock}
  }
  function startTo(b,s){
    if(manual){input.reset();finishManual()}
    const a=pos.slice();
    scout?.classList.remove("scouting");scout=null;
    if(walk?.s&&s===walk.s)return;
    const {point,length:dist}=route(a,b,s,!!s);
    if(dist>.8)heading=face(a,b);
    const len=quiet()?10:clamp(120+dist*36,245,4900);
    gotThere=0;foot=0;
    walk={s,b,point,time:0,len,follow:camera.follow(),steps:Math.max(2,Math.round(len/154)),dist};
    sign.textContent=s?(s.type==='mail'?'빨간 우편함으로!':s.type==='clue'?s.tag+' 찾으러 가는 중':['house','stamp','peek'].includes(s.type)?s.tag:s.tag+' 만나러 가는 중'):'쫑쫑쫑…';
    sc.classList.add('walking');beacon.hidden=true;
    me.classList.remove('arrived');
  }
  function go(s){startTo(landing(s),s)}
  function stamp(i){go({type:'stamp',pos:zone.sides[i],tag:'숨은 우표 찾으러 가는 중'})}
  function plot(i){
    if(story&&i===o.count){go(goal);return}
    if(i<o.count){
      const house=o.built.find(p=>p.id%12===i);if(house){go(house);return}
    }
    go(peeks[i]);
  }
  function visit(p){
    const candidates=[...spots.map(s=>[s.pos,()=>go(s)]),...o.built.map(s=>[s.pos,()=>go(s)]),
      ...zone.sides.map((v,i)=>[v,()=>stamp(i)]).filter((_,i)=>!o.stamps.includes(i)),
      ...zone.stops.map((v,i)=>[v,()=>plot(i)])];
    candidates.sort((a,b)=>distance(a[0],p)-distance(b[0],p));
    if(distance(p,candidates[0][0])<6.15)candidates[0][1]();else startTo(zone.snap(p));
  }
  function click(e){
    if(!active||e.defaultPrevented)return;
    const b=e.target.closest('button');
    if(b?.dataset.stamp!==undefined){stamp(Number(b.dataset.stamp));return}
    if(b?.dataset.landmark!==undefined){plot(Number(b.dataset.landmark));return}
    if(b?.dataset.walk!==undefined){go(spots[Number(b.dataset.walk)]);return}
    if(b?.classList.contains('building')){
      e.stopPropagation();
      const house=o.built.find(p=>p.id===Number(b.dataset.id));
      if(house)go(house);
      return;
    }
    if(b)return;
    const r=world.getBoundingClientRect();
    const x=(e.clientX-r.left)*100/r.width,y=(e.clientY-r.top)*100/r.height;
    const nearby=spots.find(s=>distance([x,y],s.pos)<5)||(story&&!hunt&&distance([x,y],[main[0],main[1]-6])<6?goal:null);
    if(nearby){go(nearby);return}
    startTo(zone.snap([x,y]));
  }
  function nav(e){
    const key=e.target.closest('[data-trip]')?.dataset.trip;
    if(key==='post')go(spots[0]);
    if(key==='go')go(e.target.closest('.wayBeacon')||!neighbor||neighbor.type==='mail'?goal:neighbor);
    if(key==='back')o.back();
  }
  world.addEventListener('click',click,opts);
  dock.addEventListener('click',nav,opts);
  function dust(){
   if(quiet())return;
   const puff=document.createElement('b');puff.className='puff';
   place(puff,pos);sc.appendChild(puff);
   const drift=heading*(foot%2?-11:-5);
   const a=puff.animate([{transform:'translate(-50%,-50%) scale(.5)'},{opacity:0,transform:'translate('+drift+'px,-12px) scale(1.8)'}],{duration:340,easing:'ease-out'});
   a.onfinish=()=>puff.remove();
  }
  function frame(now){
    const dt=clamp(now-lastTime,0,walk?440:98);lastTime=now;
    if(document.hidden||document.querySelector('dialog[open]')){
      input.reset();finishManual();paused=true;return;
    }
    paused=false;
    raf=requestAnimationFrame(frame);
    clock+=dt;
    const [ax,ay]=input.read(dt);
    if(ax||ay){steer(ax,ay,dt);return}
    if(manual)finishManual();
    if(!walk){
     if(clock-rendered>72){rendered=clock;direct();if(!quiet())mePose('idle',clock/2650)}
     return;
    }
    const w=walk;
    w.time+=dt;
    const t=clamp(w.time/w.len,0,1);
    if(t<1||!gotThere){
     const q=t-.065*Math.sin(t*Math.PI*2);
     const last=pos;pos=w.point(q);
     if(Math.abs(last[0]-pos[0])>.005)heading=face(last,pos);
     p0();
     if(w.dist>2&&!quiet()&&Math.floor(q*w.steps)>foot){
      foot=Math.floor(q*w.steps);sound('step',1+foot%2);dust();
     }
     w.follow(pos[0],pos[1]-1);
     mePose(stepView((pos[0]-last[0])*1.5,pos[1]-last[1]),w.steps*.5*q);
    }
    if(t<1)return;
    if(!gotThere){
      gotThere=clock;
      sc.classList.remove('walking');trail.replaceChildren();
      if(w.s)heading=face(pos,w.s.pos);
      mePose('idle',0);savePosition(pos.slice());
      if(w.s){
        sound(w.s.type==='mail'?'mail':w.s.type==='clue'?'pop':'hello');
        me.classList.add('arrived');
        const el=sc.querySelector('[data-walk="'+spots.indexOf(w.s)+'"]');
        if(el&&!quiet())el.animate([{translate:'0 0'},{translate:'0 -10%'},{translate:'0 0'}],320);
      }
    }
    if(w.s&&!quiet()&&clock-gotThere<315)return;
    walk=null;sign.textContent=note;guideTrail();neighbor=undefined;nearby();
    if(w.s&&w.s.type!=='stamp')o.arrive(w.s);
  }
  const resume=()=>{if(paused&&!document.hidden){paused=false;lastTime=performance.now();raf=requestAnimationFrame(frame)}};
  const suspend=()=>{input.reset();finishManual()};
  window.addEventListener('blur',suspend,opts);
  window.addEventListener('pagehide',suspend,opts);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()},opts);
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',resume,opts);
  active={where:()=>pos.slice(),story:()=>go(goal),visit,dispose(){
    if(manual)savePosition(pos.slice());cancelAnimationFrame(raf);myEvent.abort();game.classList.remove('onFoot');
    sc.classList.remove('walking');
  }};
  raf=requestAnimationFrame(frame);
 }
 globalThis.TownWalk={start,stop,where:()=>active?.where(),visit:p=>active?.visit(p),story:()=>active?.story()};
})();
