// Particle effects are independent of board state. Bounded sprites share one
// RAF for both the puzzle and the village, even during overlapping cascades.
(() => {
  'use strict';
  const TAU = 2 * Math.PI, random = Math.random;
  const palette = ['#ff4560', '#ffbe24', '#87ee39', '#3cd9ff', '#c583ff', '#ff8a30', '#fff9df', '#ff7ac8'];
  const RING=0, LIGHT=1, DART=2, GEM=3, PETAL=4, STAR=5, GLINT=6, RIBBON=7, EDGE=8, SWIRL=9, BEAM=10, NOTE=11, CROWN=12, EMBERS=13;
  const COMET=14, CHORD=15, RAY=16; // Composite effects use no atlas slots.
  const N = 96, WHITE = 6, GOLD = 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const game = document.getElementById('game');
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.id = 'juice';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:47;';
  game.appendChild(canvas);

  // Bake highlights, facets and gradients once. There is no shadow blur, filter,
  // pixel readback or gradient construction on the animation path.
  const atlas = document.createElement('canvas');
  atlas.width = (EMBERS+1)*N;
  atlas.height = palette.length*N;
  const a = atlas.getContext('2d');
  function shape(points, fill, stroke, width) {
    a.beginPath();
    for (let i=0; i<points.length; i+=2) a.lineTo(points[i],points[i+1]);
    a.closePath();
    a.fillStyle = fill;
    a.fill();
    if (stroke) { a.lineWidth=width; a.strokeStyle=stroke; a.stroke(); }
  }
  function bake(color,row) {
    function at(col) { a.setTransform(1,0,0,1,(col+.5)*N,(row+.5)*N); }
    a.lineJoin='round';
    at(RING);
    a.beginPath();
    a.arc(0,0,39,0,TAU);
    for (const [w,ink] of [[16,color+'45'],[9,color],[4,'#fffde0']]) {
      a.lineWidth=w; a.strokeStyle=ink; a.stroke();
    }
    at(LIGHT);
    const halo = a.createRadialGradient(0,0,0,0,0,N/2);
    halo.addColorStop(0,'#ffffef');
    halo.addColorStop(.24,'#fffcd7');
    halo.addColorStop(.5,color+'b0');
    halo.addColorStop(1,color+'00');
    a.fillStyle=halo; a.fillRect(-48,-48,N,N);
    at(DART);
    const tail=a.createLinearGradient(-46,0,46,0);
    tail.addColorStop(0,color+'00');
    tail.addColorStop(.5,color); tail.addColorStop(.89,'#fffbd2'); tail.addColorStop(1,'white');
    shape([-46,0,30,-11,46,0,30,11],tail);
    shape([-18,0,33,-5,43,0,33,5],'#ffffed');
    at(GEM);
    shape([-36,-18,5,-36,35,-16,18,28,-15,37],color,'#fffeef',6);
    shape([-36,-18,5,-36,35,-16,-2,-6],'#ffffff91');
    shape([-2,-6,35,-16,18,28,-15,37],'#69345c36');
    shape([-36,-18,5,-36,-2,-6],'#fffbe6');
    at(PETAL);
    a.beginPath(); a.moveTo(-41,0);
    a.bezierCurveTo(6,-33,42,-23,42,-5);
    a.bezierCurveTo(42,26,-2,24,-41,0);
    a.fillStyle='#fffeee';a.fill();
    a.bezierCurveTo(14,0,38,21,39,-6);
    a.fillStyle='#ffdba655';a.fill();
    at(STAR);
    const star=[];
    for(let i=0;i<10;i++){
      const angle=i*TAU/10-Math.PI/2, r=i%2?20:42;
      star.push(Math.cos(angle)*r,Math.sin(angle)*r);
    }
    shape(star,color,'#fffbd6',6);
    shape([0,-40,0,4,-11,-14,0,-40],'#fffbce');
    shape([-38,-12,-1,3,35,-12,2,15],'#ffffff60');
    at(GLINT);
    shape([0,-45,9,-9,43,0,9,9,0,45,-9,9,-43,0,-9,-9],color);
    shape([0,-34,5,-5,32,0,5,5,0,34,-5,5,-32,0,-5,-5],'white');
    at(RIBBON);
    shape([-32,-22,35,-30,25,22,-41,29],color,'#fffdd9',4);
    shape([-32,-22,35,-30,31,-17,-35,-9],'#ffffff90');
    at(EDGE);
    const edge=a.createLinearGradient(0,-47,0,47);
    for (const [p,c] of [[0,color+'00'],[.37,color+'b0'],[.46,color],[.5,'white'],[.55,color],[1,color+'00']])
      edge.addColorStop(p,c);
    a.fillStyle=edge;a.fillRect(-48,-48,N,N);
    // Two broken crescents leave the new falling pieces legible.
    at(SWIRL);
    for(const d of [0,Math.PI]){
      a.rotate(d);
      for(const [r,ink,w] of [[39,color+'70',11],[39,color,5],[38,'#fffde6',2.7],[33,'#fffce1',1.7]]){
        a.beginPath();
        a.arc(0,0,r,-1.17,r===33?.3:1.02);
        a.lineWidth=w; a.strokeStyle=ink; a.stroke();
      }
      shape([9,-37,16,-40,23,-37,16,-33],'#fff');
    }
    at(BEAM);
    const shine=a.createLinearGradient(-46,0,46,0);
    shine.addColorStop(0,color+'00'); shine.addColorStop(.32,color+'cc');
    shine.addColorStop(.84,'#fffabe'); shine.addColorStop(1,'white');
    shape([-47,-9,27,-14,47,0,27,14,-47,9],shine);
    for(const side of [-1,1])shape([-46,side*27,15,side*22,38,side*12,24,side*23],shine);
    shape([-32,0,25,-5,43,0,25,5],'#fffef3');
    at(NOTE);
    // A beveled eighth note with a bright rim so it reads over any tile.
    const ink=a.createLinearGradient(0,-39,0,40);
    ink.addColorStop(0,'#fffcdb');ink.addColorStop(.25,color);
    ink.addColorStop(.7,color);ink.addColorStop(1,'#af3a8d');
    a.beginPath();
    a.moveTo(-4,-37);a.quadraticCurveTo(-3,-44,4,-40);
    a.bezierCurveTo(22,-27,40,-20,28,5);
    a.bezierCurveTo(26,-6,18,-10,9,-12);
    a.lineTo(9,18);a.bezierCurveTo(8,39,-27,48,-33,30);
    a.bezierCurveTo(-40,14,-17,4,-4,7);a.closePath();
    a.lineWidth=10;a.strokeStyle='#702354';a.stroke();
    a.lineWidth=6;a.strokeStyle='#fffce6';a.stroke();
    a.fillStyle=ink;a.fill();
    a.beginPath();a.ellipse(-19,16,8,3,-.5,0,TAU);a.fillStyle='#ffffffcf';a.fill();

    // Tapered spokes and their tips separate during a burst. Bake all twelve
    // spokes at once so each fan costs a single draw even on a full clear.
    at(CROWN);
    const spark=a.createLinearGradient(10,0,43,0);
    spark.addColorStop(0,color+'00'); spark.addColorStop(.6,color);
    spark.addColorStop(.91,'#fff6c9'); spark.addColorStop(1,'#ffffff');
    for(let j=0;j<12;j++){
      const r=j%2?31:43;
      shape([8,0,r-5,-2.4,r,0,r-5,2.4],spark);
      shape([r-9,0,r-4,-.85,r,0,r-4,.85],'#ffffdf');
      a.rotate(TAU/12);
    }
    at(EMBERS);
    for(let j=0;j<12;j++){
      const r=j%2?31:43;
      shape([r-5,0,r-1.2,-1.3,r,-4,r+1.2,-1.3,r+4.3,0,r+1.2,1,r,4,r-1.2,1],color,'#fff6d9',1.1);
      a.rotate(TAU/12);
    }
  }
  let sprites=atlas;
  if (a && g) {
    palette.forEach(bake);
    // An immutable source avoids per-sprite canvas snapshots on some renderers.
    if(window.createImageBitmap) window.createImageBitmap(atlas)
      .then(bitmap=>{ sprites=bitmap; atlas.width=atlas.height=1; })
      .catch(()=>{}); // Canvas is already usable while decoding or as fallback.
  }
  const pool=Array.from({length:280},()=>({end:0}));
  // Keep a few guaranteed slots for the main explosions. A 49-cell hit can
  // otherwise recycle the last of the three launches before it even lands.
  const blooms=Array.from({length:6},()=>({end:0}));
  let nextBloom=0;
  let cursor=0, frame=0, ratio=1, edge=null, camera=null, recoil=null;
  function stop() {
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    if(camera) camera.cancel();
    camera=null;
    recoil?.cancel(); recoil=null;
    edge=null;
    for(const p of pool) p.end=0;
    for(const b of blooms) b.end=0;
    if(g){ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,canvas.width,canvas.height); }
  }
  function prepare(reduced) {
    if(!g || !a || document.hidden || motion.matches || reduced) { stop(); return; }
    const box=game.getBoundingClientRect(), w=box.width, h=box.height;
    if(!w || !h) return;
    ratio=Math.min(window.devicePixelRatio || 1,1.65,Math.sqrt(2100000/(w*h)),4096/Math.max(w,h));
    const width=Math.ceil(w*ratio), height=Math.ceil(h*ratio);
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    if(!frame) frame=requestAnimationFrame(paint);
    return box;
  }
  function add(type,color,t,life,x,y,size,dx=0,dy=0,fall=0,rot=0,spin=0,alpha=1) {
    const p=pool[cursor];
    cursor=(cursor+1)%pool.length;
    p.type=type; p.color=color; p.start=t; p.life=life; p.end=t+life;
    p.x=x; p.y=y; p.size=size; p.dx=dx; p.dy=dy; p.fall=fall;
    p.rot=rot; p.spin=spin; p.alpha=alpha;
  }
  function stamp(type,color,x,y,w,h,angle,alpha) {
    if (alpha<.01 || w<.4 || h<.4) return;
    const u=Math.cos(angle)*ratio, v=Math.sin(angle)*ratio;
    g.setTransform(u,v,-v,u,x*ratio,y*ratio);
    g.globalAlpha=alpha;
    g.drawImage(sprites,type*N+1,color*N+1,N-2,N-2,-w*.5,-h*.5,w,h);
  }
  function bloom(x,y,color,size,start,angle=0){
    const b=blooms[nextBloom];
    nextBloom=(nextBloom+1)%blooms.length;
    b.x=x;b.y=y;b.color=color;b.size=size;b.start=start;b.end=start+485;b.angle=angle;
  }
  function firework(b,t){
    const {x,y,color:c,size:s}=b;
    const u=1-(1-t)**3, r=b.angle+.14*u, d=s*(.1+.9*u);
    const alpha=Math.min(1,(1-t)*2.2), fall=s*t*t*.145;
    const accent=c===GOLD?0:GOLD;
    // A fast circular wave overtakes the sparks. The long and short tips
    // separate under gravity while the centre clears for falling pieces.
    if(t<.56){
      const q=1-t/.56, wave=s*(1.17-q*q);
      stamp(RING,c,x,y,wave,wave,0,.85*q);
      stamp(LIGHT,accent,x,y,d*.8,d*.8,0,.8*q);
      stamp(GLINT,WHITE,x,y,d*.64,d*.64,-r,.9*q);
    }
    stamp(CROWN,c,x,y+fall,d,d,r,alpha*(1-t*t));
    stamp(CROWN,accent,x,y+fall*.65,d*.78,d*.78,Math.PI/12+r,.92*alpha*(1-t));
    stamp(EMBERS,c,x,y+fall,d,d,r,alpha);
    if(t>.21){
      const second=s*(.44+.52*u);
      stamp(EMBERS,accent,x,y+fall*1.36,second,second,Math.PI/12+r,alpha*Math.min(1,(t-.21)*5));
    }
  }
  // A comet follows a curved path in local coordinates. Draw only a short
  // section behind the head, so no line stays across the next move.
  function comet(p,t,alpha) {
    const s=p.size, c=p.color, u=t*(1.55-.55*t);
    let x=p.x+p.dx*u, y=p.y+p.dy*u-4*p.fall*u*(1-u);
    const headX=x,headY=y;
    for(let k=0;k<5;k++) {
      const v=Math.max(0,u-(k+1)*.071);
      const tx=p.x+p.dx*v, ty=p.y+p.dy*v-4*p.fall*v*(1-v);
      const length=Math.hypot(x-tx,y-ty);
      stamp(EDGE,c,(tx+x)/2,(ty+y)/2,length+1,s*(1.5-k*.23),Math.atan2(y-ty,x-tx),alpha*(.8-k*.13));
      x=tx;y=ty;
      if(!v) break;
    }
    stamp(LIGHT,c,headX,headY,s*2,s*2,0,.65*alpha);
    stamp(STAR,c,headX,headY,s,s,p.rot+t*p.spin,alpha);
  }
  // Two notes circle the swap axis, then split as the star opens.
  function chord(p,t) {
    const x=p.x,y=p.y,s=p.size,rainbow=p.life>300;
    const burst=Math.min(1,Math.max(0,(t-.15)*4));
    const alpha=Math.min(1,(1-t)*3.7);
    const turn=p.rot+t*3.9;
    const d=s*(.2+burst*(.81+.2*Math.sin(t*Math.PI)));
    const color=rainbow?4:GOLD;
    stamp(LIGHT,color,x,y,d*2.9,d*2.9,0,.79*alpha);
    stamp(SWIRL,rainbow?3:5,x,y,d*1.87,d*1.87,turn,.85*alpha);
    stamp(SWIRL,color,x,y,d*1.62,d*1.62,-turn+.53,.76*alpha);
    stamp(GLINT,WHITE,x,y,d*2.12,d*2.12,turn*.34,alpha*.89);
    stamp(STAR,GOLD,x,y,d,d,(1-burst)*1.65-.2+t*.34,alpha);
    const radius=s*(.52-.28*burst+.96*burst*t);
    const noteSize=s*(.63-.18*t);
    for(const sign of [-1,1]){
      const nx=x+sign*radius*Math.cos(turn),ny=y+sign*radius*Math.sin(turn);
      stamp(LIGHT,sign<0?4:3,nx,ny,noteSize*1.8,noteSize*1.8,0,.6*alpha);
      stamp(NOTE,sign<0?0:3,nx,ny,noteSize,noteSize,sign*.3+Math.sin(turn)*.25,alpha);
    }
  }
  // A tapered strip follows a quadratic arc in the ray's local normal.
  // All colors and soft edges come from the atlas, including on high-DPR screens.
  function ray(p,t) {
    const u=t*(1.24-.24*t),length=Math.hypot(p.dx,p.dy);
    const nx=-p.dy/length,ny=p.dx/length;
    const bow=4*p.fall*u*(1-u);
    const headX=p.x+p.dx*u+nx*bow,headY=p.y+p.dy*u+ny*bow;
    const alpha=Math.min(1,(1-t)*5.5)*p.alpha;
    let x=headX,y=headY;
    for(let i=0;i<7;i++){
      const v=Math.max(0,u-(i+1)*.076),bend=4*p.fall*v*(1-v);
      const sx=p.x+p.dx*v+nx*bend,sy=p.y+p.dy*v+ny*bend;
      const w=Math.hypot(x-sx,y-sy)+1,h=p.size*(1-i*.106);
      const mx=(x+sx)/2,my=(y+sy)/2,rot=Math.atan2(y-sy,x-sx);
      stamp(EDGE,p.color,mx,my,w,h,rot,alpha*(.94-.1*i));
      stamp(EDGE,(p.color+1)%6,mx+nx*h*.19,my+ny*h*.19,w,h*.42,rot,alpha*(.85-.095*i));
      x=sx;y=sy;
      if(!v)break;
    }
    stamp(LIGHT,p.color,headX,headY,p.size*1.39,p.size*1.39,0,.8*alpha);
    stamp(GLINT,WHITE,headX,headY,p.size*.65,p.size*.83,p.rot+1.6*t,alpha);
  }
  function paint(now) {
    frame=0;
    if (document.hidden || motion.matches) { stop(); return; }
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,canvas.width,canvas.height);
    let active=false;
    if(edge && now<edge.end) {
      const {x,y,w,h,d,start,end,color}=edge;
      const t=Math.max(0,(now-start)/(end-start)), strength=(1-t)*(1-t)*.88;
      stamp(EDGE,color,x+w/2,y,w,d,0,strength);
      stamp(EDGE,color,x+w/2,y+h,w,d,0,strength);
      stamp(EDGE,color,x,y+h/2,h,d,Math.PI/2,strength);
      stamp(EDGE,color,x+w,y+h/2,h,d,Math.PI/2,strength);
      active=true;
    }
    for (let k=0;k<pool.length;k++) {
      const p=pool[k];
      if(p.end<=now) continue;
      active=true;
      if(now<p.start) continue;
      const t=(now-p.start)/p.life, remain=1-t, ease=1-remain*remain;
      const s=p.size, c=p.color, r=p.rot+p.spin*t;
      const x=p.x+p.dx*ease, y=p.y+p.dy*ease+p.fall*t*t;
      const alpha=p.alpha*Math.min(1,remain*1.9);
      if(p.type===CHORD) {
        chord(p,t);
      } else if(p.type===RAY) {
        ray(p,t);
      } else if(p.type===COMET) {
        comet(p,t,p.alpha*Math.min(1,remain*3.2));
      } else if(p.type===BEAM) {
        const length=Math.hypot(p.dx,p.dy), d=length*Math.min(1,ease*1.3);
        const trail=Math.min(s*3.7,d)*(1-t*t);
        const f=(d-.46*trail)/length;
        stamp(BEAM,c,p.x+p.dx*f,p.y+p.dy*f,trail,s*(.61+.34*remain),r,alpha);
        const head=d/length, hx=p.x+p.dx*head, hy=p.y+p.dy*head;
        stamp(LIGHT,c,hx,hy,s,s,0,.65*alpha);
        stamp(GLINT,WHITE,hx,hy,s*.58,s*.81,r+.5*t,alpha);
      } else if(p.type===SWIRL) {
        const d=s*(.22+.78*ease);
        stamp(SWIRL,c,x,y,d,d,r,alpha*remain);
      } else if(p.type===RING) {
        const d=s*(.21+.79*ease);
        stamp(RING,c,x,y,d,d,0,p.alpha*remain);
      } else if (p.type===LIGHT) {
        const d=s*(.58+.42*ease);
        stamp(LIGHT,c,x,y,d,d,0,p.alpha*remain*remain);
      } else if (p.type===DART) {
        const len=s*(.35+Math.sin(t*Math.PI)*.85);
        stamp(DART,c,x,y,len,s*.65*remain,r,alpha);
      } else {
        let d=s*(1-.63*t*t), h=d;
        if (p.type===STAR) {
          const vx=p.dx*remain, vy=p.dy*remain+p.fall*t;
          const speed=Math.hypot(vx,vy);
          if(speed>.1) {
            const l=Math.min(s*5, speed*.63);
            stamp(DART,c,x-vx*.46*l/speed,y-vy*.46*l/speed,l,d*1.28,Math.atan2(vy,vx),alpha*.94);
          }
          stamp(LIGHT,c,x,y,d*1.85,d*1.85,0,alpha*.73);
        } else if (p.type===GLINT) {
          d=h=s*(.26+.74*Math.sin(t*Math.PI));
        } else if(p.type===RIBBON || p.type===PETAL) h*=.2+.8*Math.abs(Math.cos(t*9+p.rot));
        stamp(p.type,c,x,y,d,h,r,alpha);
      }
    }
    for(const b of blooms){
      if(b.end<=now)continue;
      active=true;
      if(now>=b.start)firework(b,(now-b.start)/(b.end-b.start));
    }
    if(active) frame=requestAnimationFrame(paint);
  }

  function shake(strength,level) {
    if(!game.animate || !window.CSS?.supports('translate','1px 1px')) return;
    // A tiny elastic press on the tile layer leaves the touch grid fixed.
    const pieces=document.getElementById('pieces');
    recoil?.cancel();
    const pressure=.008+.0015*level;
    recoil=pieces?.animate?.([
      {scale:1},{scale:1-pressure,offset:.16},{scale:1+pressure*.78,offset:.41},
      {scale:1-pressure*.24,offset:.73},{scale:1}
    ],{duration:230,easing:'ease-out'});
    if(camera) camera.cancel();
    const sign=random()<.5?-1:1;
    camera=game.animate([[0,0],[-.8,.53],[1,-.67],[-.62,-.1],[.29,.43],[-.12,-.18],[0,0]]
      .map(([x,y])=>({translate:(x*strength*sign)+'px '+(y*strength)+'px'})),
      {duration:100+strength*19,easing:'ease-out'});
  }

  function blossom(x,y,c,s,t,level,count,soft) {
    const wide=1+.034*level;
    add(LIGHT,c,t,210,x,y,s*1.84*wide,0,0,0,0,0,soft ? .27 : .86);
    add(RING,c,t,260+level*13,x,y,s*1.65*wide,0,0,0,0,0,soft ? .46 : .9);
    if(level>=2 && !soft) add(GLINT,GOLD,t+44,200,x,y,s*.88,0,0,0,.2,.65);
    const angle=random()*TAU;
    for(let k=0;k<count;k++){
      const dir=angle+(k+random()*.58)*TAU/count;
      const range=(.61+random()*.67)*s*wide;
      const dx=Math.cos(dir)*range, dy=Math.sin(dir)*range;
      if(k%3===0) {
        add(DART,k%2?c:GOLD,t,172+random()*95,x,y,s*(.56+random()*.48),dx,dy,0,dir);
      } else {
        const type=k%5===0?PETAL:k%2?GLINT:GEM;
        add(type,type===GLINT && k%4===1?WHITE:c,t+random()*40,275+random()*175,
          x,y,s*(.15+random()*.16),dx,dy-s*.46,s*(.54+random()*.57),dir,random()*6-3);
      }
    }
  }
  function shower(x,y,s,t,amount,festive) {
    const phase=random()*TAU;
    for(let j=0;j<amount;j++) {
      const dir=phase+(j+random()*.65)*TAU/amount;
      const type=j%4===0?STAR:j%3===0?GLINT:j%2===0?PETAL:RIBBON;
      const color=type===STAR?GOLD:Math.floor(random()*palette.length);
      const speed=s*(.52+random()*.72);
      add(type,color,t+random()*95,(festive?770:420)+random()*320,x,y,
        s*(type===STAR ? .15 : .079)*(1+random()*.42),Math.cos(dir)*speed,Math.sin(dir)*speed-s*.47,
        s*(type===STAR ? .5 : 1.15),dir,random()*7-3);
    }
  }

  function specials(fired,made,cells,left,top,s,t,box) {
    const cx=i=>left+(i%7+.5)*s, cy=i=>top+(Math.floor(i/7)+.5)*s;
    // A newly formed power gathers light inward. Firing releases it outward.
    for(const i of made.slice(0,4)) {
      const x=cx(i),y=cy(i);
      for(let j=0;j<4;j++) {
        const angle=j*TAU/4+.46,dx=Math.cos(angle)*s,dy=Math.sin(angle)*s;
        add(DART,GOLD,t+16,150,x+dx,y+dy,s*.74,-dx,-dy,0,angle+Math.PI);
      }
      add(SWIRL,GOLD,t+96,342,x,y,s*1.97,0,0,0,.7,2.1);
      add(GLINT,WHITE,t+102,246,x,y,s,0,0,0,.2,-.58);
    }
    // Limit simultaneous trails when a chain triggers several powers.
    const axes=new Set();
    for(const {i,p} of fired.slice(0,6)) {
      const x=cx(i), y=cy(i);
      if(p==='row'||p==='col'||p==='cross'){
        for(const vertical of p==='cross'?[0,1]:[Number(p==='col')]) {
          const axis=vertical?7+i%7:Math.floor(i/7);
          if(axes.has(axis))continue;
          axes.add(axis);
          const color=vertical?3:GOLD;
          for(const dir of [-1,1]){
            const d=(dir>0?7*s:0)-(vertical?y-top:x-left);
            const dx=vertical?0:d,dy=vertical?d:0;
            const life=152+Math.abs(d)/s*20;
            add(BEAM,color,t,life,x,y,s,dx,dy,0,Math.atan2(dy,dx));
            add(GLINT,color,t+life*.45,208,x+dx,y+dy,s*.73,0,0,0,.39,.79);
          }
        }
      }else if(p==='rainbow'){
        // Tie the origin to a sample of the disappearing colored pieces.
        const stride=Math.max(1,Math.ceil(cells.length/7));
        for(let k=0;k<cells.length;k+=stride){
          const cell=cells[k],dx=cell.x-box.left-x,dy=cell.y-box.top-y;
          if(Math.abs(dx)+Math.abs(dy)<.5*s)continue;
          add(COMET,(k/stride)%6,t+(k/stride)*8,246,x,y,s*.34,dx,dy,s*.46,0,2.1);
        }
        add(SWIRL,4,t+58,332,x,y,s*3.1,0,0,0,1.1,-1.7);
      }else if(p==='bomb'){
        add(SWIRL,5,t,312,x,y,s*4.12,0,0,0,.3,-1.96);
        add(SWIRL,GOLD,t+50,300,x,y,s*3.6,0,0,0,-.4,2.25);
        for(let k=0;k<8;k++){
          const angle=k*TAU/8;
          add(DART,k%2?5:GOLD,t+20,215,x,y,s*1.18,Math.cos(angle)*s*1.9,Math.sin(angle)*s*1.9,0,angle);
        }
      }
    }
  }
  function duet({rect,a,b,marks=[],rainbow=false,reduced=false}) {
    const cell=i=>Number.isInteger(i)&&i>=0&&i<49;
    if(!rect?.width||!cell(a)||!cell(b))return;
    const box=prepare(reduced);
    if(!box)return;
    const now=performance.now(),life=rainbow?450:250,s=rect.width/7;
    const cx=i=>rect.left-box.left+(i%7+.5)*s,cy=i=>rect.top-box.top+(Math.floor(i/7)+.5)*s;
    const x=(cx(a)+cx(b))/2,y=(cy(a)+cy(b))/2;
    const axis=Math.atan2(cy(b)-cy(a),cx(b)-cx(a));
    const colors=[0,5,GOLD,2,3,4];
    const targets=[...new Set(marks)].filter(cell);
    const dense=targets.length>16;
    // For a full board, send one ray to the furthest tile in each angular
    // sector. All 49 still light up in order of distance from the duet.
    const rays=new Map();
    for(const i of targets){
      const dx=cx(i)-x,dy=cy(i)-y,dist=Math.hypot(dx,dy)/s;
      const angle=Math.atan2(dy,dx);
      const sector=Math.floor(12*((angle+TAU)%TAU)/TAU);
      const color=rainbow?colors[sector%6]:GOLD;
      const arrive=now+life*(.48+.34*Math.min(1,dist/6));
      const key=dense?sector:i;
      if(dist>.73&&(!rays.has(key)||rays.get(key).dist<dist)){
        rays.set(key,{dx,dy,dist,color,arrive,angle});
      }
      const flash=arrive-life*.07,remaining=now+life-flash;
      add(LIGHT,color,flash,Math.min(remaining,life*.27),cx(i),cy(i),s*(dense ? .94 : 1.43),0,0,0,0,0,dense ? .47 : .77);
      add(GLINT,color,flash,Math.min(remaining,life*.29),cx(i),cy(i),s*(dense ? .62 : .91),0,0,0,-.39,.79);
    }
    const start=now+life*.22;
    for(const {dx,dy,dist,color,arrive,angle} of rays.values()){
      const bend=Math.min(.89,dist*.26)*s;
      add(RAY,color,start,arrive-start,x,y,s*(dense ? .57 : .77),dx,dy,bend,angle,0,dense ? .74 : .94);
    }
    // The shorter non-rainbow chord also reads when no other cells transform.
    for(let j=0;j<8;j++){
      const angle=axis+(j+.5)*TAU/8;
      const radius=s*(j%2?1.04:1.56);
      const color=rainbow?colors[j%6]:j%2?GOLD:5;
      add(DART,color,start,life*.62,x,y,s*.89,radius*Math.cos(angle),radius*Math.sin(angle),0,angle);
    }
    add(CHORD,GOLD,now,life,x,y,s,0,0,0,axis);
    // The two musical notes burst away from the axis of the swap.
    for(const dir of [-1,1]){
      const d=s*(rainbow?1.55:1.12)*dir;
      bloom(x-Math.sin(axis)*d,y+Math.cos(axis)*d,dir<0?7:3,
        s*(rainbow?3.15:2.42),now+life*(dir<0?.54:.76),axis+dir*.15);
    }
  }

  // Up to three beats arrive around the 280ms board impact. Nothing
  // waits for the effect to finish and no drawing timer outlives the RAF.
  function salvo({rect,marks,size=rect?.width/7,finale=false,reduced=false}={}){
    if(!rect?.width||!Number.isFinite(size)||size<=0||!Array.isArray(marks)||
       marks.length<(finale?1:3)||marks.length>3||!marks.every(i=>Number.isInteger(i)&&i>=0&&i<49))return;
    const box=prepare(reduced);
    if(!box)return;
    const now=performance.now(),s=size,l=rect.left-box.left,top=rect.top-box.top;
    const colors=finale?[4,7,GOLD]:[7,3,GOLD];
    marks.forEach((i,j)=>{
      const x=l+(i%7+.5)*s,y=top+(Math.floor(i/7)+.5)*s;
      const ox=l+(j+2.5)*s,oy=top+6.87*s;
      const start=now+j*44,life=220+j*16,c=colors[j];
      add(COMET,c,start,life,ox,oy,s*.55,x-ox,y-oy,s*(.55+j*.14),-.3,3.8);
      add(SWIRL,c,start,life,x,y,s*1.55,0,0,0,.25,2.74);
      bloom(x,y,c,s*(finale?4.2:3.3),start+life,j*.25);
    });
  }

  function hit({cells,size:s,power=false,combo=1,rect,reduced=false,fired=[],made=[]}) {
    if(!cells?.length || !(s>0)) return;
    const box=prepare(reduced);
    if(!box) return;
    const t=performance.now(),n=cells.length;
    const level=Math.min(9,Math.max(0,combo-1)+(power?2:0)+Math.min(3,Math.floor(n/5)));
    // Keep the crisp core on every square, trading fragments for broad
    // strokes on large clears. Emission peaks below the fixed pool size.
    const count=Math.min(10+level,Math.max(0,Math.floor(128/n)-2));
    let x=0,y=0;
    for(let i=0;i<n;i++) {
      const cell=cells[i],cx=cell.x-box.left,cy=cell.y-box.top;
      x+=cx; y+=cy;
      blossom(cx,cy,cell.c,s,t+Math.min(i*13,64),level,count,n>9);
    }
    x/=n; y/=n;
    if(n>=3){
      // Two stars peel away from the pop on different ballistic arcs.
      const reach=s*(1.33+level*.075),color=cells[0].c;
      if(n<=9)add(SWIRL,color,t+32,338,x,y,s*(2.95+level*.12),0,0,0,-.32,1.92,.84);
      for(const dir of [-1,1]){
        const dx=dir*reach,dy=dir===1?-.37*s:.15*s;
        add(COMET,dir===1?GOLD:color,t+32,395,x,y,s*.46,dx,dy,reach*(dir===1?.8:.62),dir*.6,dir*3.1);
        add(GLINT,WHITE,t+215,255,x+dx*.82,y+dy*.6-reach*.51,s*.38,0,0,0,0,.79);
      }
      if(combo>=2||power)shower(x,y,s*(1.21+level*.13),t+54,4+level,false);
    }
    if(rect){
      const l=rect.left-box.left,top=rect.top-box.top,w=rect.width,h=rect.height;
      if(fired.length||made.length)specials(fired,made,cells,l,top,s,t,box);
      // Stagger just the first two ignitions. For a natural chain without
      // a power, follow the actual clearing pieces rather than the centre.
      const peaks=Math.min(2,fired.length)||(combo>=2||n>=8?1:0);
      for(let j=0;j<peaks;j++){
        const source=fired[j],cell=cells[Math.floor(n/2)];
        const px=source?l+(source.i%7+.5)*s:cell.x-box.left;
        const py=source?top+(Math.floor(source.i/7)+.5)*s:cell.y-box.top;
        const color=source?({row:5,col:3,rainbow:4,bomb:0}[source.p]??7):cell.c;
        bloom(px,py,color,s*(1.86+.17*level),t+18+j*78,.34*combo+j*.22);
      }
      if(level>=1){
        const color=combo>=7?4:combo>=5?5:combo>=3?GOLD:cells[0].c;
        edge={x:l,y:top,w,h,d:s*(.38+.052*level),color,start:t,end:t+297+level*21};
        for(let i=0;i<level+2;i++){
          const f=(i+random())/(level+2);
          const cx=l+w*(i%2?f:i%4===0?0:1),cy=top+h*(i%2?(i%4===1?0:1):f);
          add(GLINT,GOLD,t+random()*120,350,cx,cy,s*.42,0,-s*.4,0,0,.57);
        }
      }
      if(combo>=3){
        // Climb the outer rails, keeping the center clear for queued moves.
        for(const dir of [-1,1]){
          const xx=l+(dir>0?w:0),yy=top+h*.93;
          const rise=h*Math.min(.91,.36+(combo-3)*.14);
          add(COMET,GOLD,t+32,420,xx,yy,s*.46,0,-rise,0,dir*.3,dir*3);
          for(let j=0;j<4;j++)add(GLINT,j%2?WHITE:5,t+75+j*55,270,xx,yy-rise*(j+1)*.23,s*.42,dir*.23*s,-s*.32,0,.35,.47);
          if(combo>=5)shower(xx,yy-rise,s*(combo>=7?1.34:.97),t+305,combo>=7?12:7,false);
        }
      }
    }
    shake(Math.min(4.7,s*(.025+.007*level)),level);
  }
  function celebrate(x,y,size) {
    const box=prepare(false);
    if(!box) return;
    const s=Math.max(52,Math.min(size,box.width*.32,box.height*.24,190));
    const now=performance.now();
    for(let j=0;j<3;j++) {
      const cx=x-box.left+(j===0?0:j===1?-.65:.65)*s;
      const cy=y-box.top-(j===0 ? .08 : .63)*s, t=now+j*150;
      const radius=s*(j===0?1.12:.75);
      add(LIGHT,GOLD,t,470,cx,cy,radius*1.9,0,0,0,0,0,.72);
      add(RING,j===0?GOLD:WHITE,t,500,cx,cy,radius*1.65,0,0,0,0,0,.57);
      shower(cx,cy,radius,t,j===0?44:28,true);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('resize',stop);
  motion.addEventListener?.('change',()=>{if(motion.matches) stop();});
  globalThis.Juice=Object.freeze({duet,hit,salvo,celebrate});
})();
