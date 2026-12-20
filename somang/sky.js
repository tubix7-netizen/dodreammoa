// Painted light belongs to the world. The thin air layer renders only what's
// visible, at a bounded resolution, regardless of how far the camera zooms.
(() => {
  'use strict';
  const TAU=Math.PI*2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function atlas(){
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=96;
    const g=sheet.getContext('2d');
    for(const [i,rgb] of ['255,178,48','117,248,255','255,249,96'].entries()){
      const x=48+i*96;
      const halo=g.createRadialGradient(x,48,0,x,48,48);
      halo.addColorStop(0,'#ffffea');
      halo.addColorStop(.075,'#fffcd7');
      halo.addColorStop(.14,'rgba('+rgb+',.87)');
      halo.addColorStop(.28,'rgba('+rgb+',.5)');
      halo.addColorStop(.63,'rgba('+rgb+',.16)');
      halo.addColorStop(1,'rgba('+rgb+',0)');
      g.fillStyle=halo;g.fillRect(x-48,0,96,96);
    }
    g.translate(336,48);g.fillStyle='#fffde0';g.beginPath();
    for(let i=0;i<4;i++){
      g.moveTo(0,-46);g.quadraticCurveTo(3,-3,46,0);g.lineTo(0,0);
      g.rotate(Math.PI/2);
    }
    g.fill();
    // A single wing is folded and mirrored each frame.
    g.translate(51,47);g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(-12,-82,91,-118,84,-75);
    g.bezierCurveTo(85,-50,64,-44,54,-40);
    g.bezierCurveTo(89,-34,61,14,0,0);
    const gold=g.createLinearGradient(5,-16,88,-77);
    gold.addColorStop(0,'#f58241');gold.addColorStop(.62,'#ffd837');gold.addColorStop(1,'#fff9d3');
    g.fillStyle=gold;g.fill();g.lineWidth=3;g.strokeStyle='#ffeb9b';g.stroke();
    g.fillStyle='#fff';g.beginPath();g.arc(60,-63,10,0,TAU);g.fill();
    return sheet;
  }
  function run({world,screen,town,quiet=()=>false,signal}){
    const stage=world.parentElement;
    let hour=0,raf=0,prev=0,ended=false,canvas,ctx,tiles,width=0,height=0;
    const settings=document.getElementById('dialog');
    const quietMedia=matchMedia('(prefers-reduced-motion:reduce)');
    let lastFrame=0,lights=0;
    const still=()=>quietMedia.matches||quiet();
    const post=document.getElementById('postRun'),movie=document.getElementById('cinema');
    const hidden=()=>document.hidden||screen.hidden||screen.dataset.mode==='placing'||post?.open||movie?.open||settings?.open;
    function stop(){
      if(ended)return;
      ended=true;cancelAnimationFrame(raf);
      quietMedia.removeEventListener('change',resume);
      document.removeEventListener('visibilitychange',resume);
      settings?.removeEventListener('close',resume);
      canvas?.remove();delete screen.dataset.sky;delete screen.dataset.skyStill;
    }
    function apply(index){
      if(ended)return;
      hour=index===2?2:index===1?1:0;
      screen.dataset.sky=String(hour);
      resume();
    }
    function resume(){
      if(ended)return;
      cancelAnimationFrame(raf);
      const calm=still();
      screen.dataset.skyStill=String(calm);
      if(calm||document.hidden){
        if(canvas)canvas.hidden=true;
        return;
      }
      if(!canvas){
        canvas=document.createElement('canvas');canvas.className='villageAir';
        canvas.setAttribute('aria-hidden','true');
        ctx=canvas.getContext('2d');if(!ctx)return;
        tiles=atlas();
        stage.append(canvas);
      }
      if(!ctx)return;
      canvas.hidden=false;prev=lastFrame=0;
      raf=requestAnimationFrame(frame);
    }
    function draw(which,x,y,s,alpha,h=s){
      if(alpha<=.015||x<-s||x>width+s||y<-h||y>height+h)return;
      ctx.globalAlpha=Math.min(alpha,1);
      ctx.drawImage(tiles,which*96,0,96,96,x-s/2,y-h/2,s,h);
    }
    function butterfly(x,y,r,phase){
      if(x<0||x>width||y<0||y>height)return;
      const span=(.29+.71*Math.abs(Math.sin(phase*11)))*r;
      ctx.save();ctx.globalAlpha=.94;
      ctx.translate(x,y);ctx.rotate(.58*Math.cos(phase));
      for(let j=0;j<2;j++){
        ctx.drawImage(tiles,384,0,96,96,0,-r,span,r);
        ctx.scale(-1,1);
      }
      ctx.fillStyle='#a05025';ctx.fillRect(-.72,-r*.49,1.44,r*.62);
      ctx.restore();
    }
    function frame(now){
      if(ended)return;
      const calm=still();
      if(calm||document.hidden){resume();return}
      raf=requestAnimationFrame(frame);
      if(hidden()||now-prev<(hour===2?38:46))return;
      prev=now;
      const map=world.getBoundingClientRect(),w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h||!map.width)return;
      if(w!==width||h!==height){
        width=w;height=h;
        const scale=Math.min(1.32,devicePixelRatio||1,Math.sqrt(980000/(w*h)));
        canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
        ctx.setTransform(scale,0,0,scale,0,0);
      }
      ctx.clearRect(0,0,w,h);
      const t=now*.001,u=map.width/100,sz=clamp(u,3.8,14);
      const X=x=>map.left+x*u,Y=y=>map.top+y*u;
      const dt=lastFrame?Math.min(.09,(now-lastFrame)*.001):1;
      const target=[0,.48,1][hour];
      lights+=clamp(target-lights,-dt*2,dt*2);lastFrame=now;
      if(lights>.01){
        // Four lamps at the corners of each bridge in the painted backdrops.
        for(const bay of [0,100]){
          const shift=bay?-1.25:1.25;
          for(const x of [-5.52,5.52]){
            for(const y of [31.7,36.1,61.8,66.1]){
              draw(0,X(bay+x+shift),Y(y),sz*9,lights*(.94+.05*Math.sin(t*3+x+y)));
            }
          }
        }
        // A string of jewel lights follows the treeline.
        for(let j=0;j<31;j++){
          const x=X(j*3.1+3.5),y=Y(8.4+.69*Math.cos(j*1.49));
          const power=lights*(.76+.2*Math.sin(1.2*t+j*.67));
          draw(j%3?0:1,x,y,sz*3.8,power);
          if(j%4===0)draw(3,x,y,sz*1.65,power*.84);
        }
        // Two depths of floating lights. Only the high layer moves with parallax.
        for(let i=0;i<76;i++){
          const phase=1.724*i+t*(.23+.047*(i%7));
          const pulse=.5+.5*Math.sin(3.1*phase+i*.84);
          if(pulse<.13)continue;
          const depth=i%5===1?1.06:1;
          const x=(X(-45+(i*17.51)%190+2.9*Math.cos(phase))-w/2)*depth+w/2;
          const y=(Y(11+(i*29.8)%75+1.6*Math.sin(phase*1.4))-h/2)*depth+h/2;
          const dia=sz*(i%5===1?4.9:3.1)*(.63+.37*pulse);
          draw(i%4?2:1,x,y,dia,pulse*lights);
          if(i%5===1)draw(3,x,y,dia*.46,pulse*pulse*lights);
        }
      }
      // Rippling cyan and gold reflections confined to the water.
      for(let j=0;j<49;j++){
        const y=j<24?14+(j*11.34)%72:92+(j%5)*1.38;
        if(j<24&&((y>30&&y<41)||(y>60&&y<71)))continue;
        const x=j<24?(j%2?100:0)+Math.sin(y*.2)*1.2:-41+((j*53.25)%187);
        const power=Math.pow(Math.max(0,Math.sin(t*1.77+j*1.43)),4);
        if(power<.056)continue;
        const xx=X(x+.42*Math.cos(t+j)),yy=Y(y);
        draw(hour===1?0:1,xx,yy,sz*4.4,power*.64,sz*1.4);
        draw(3,xx,yy,sz*1.68,power*.93);
      }
      if(hour!==2){
        for(let i=0;i<7;i++){
          const phase=t*.69+i*2.9;
          const x=X(-30+i*26+6*Math.sin(phase*.66));
          const y=Y((i%2?45:26)+5*Math.cos(phase*.92)+Math.sin(phase*4)*.6);
          butterfly(x,y,sz*1.19,phase);
        }
      }
    }
    if(signal?.aborted){ended=true;return {stop,apply}}
    signal?.addEventListener('abort',stop,{once:true});
    quietMedia.addEventListener('change',resume);
    document.addEventListener('visibilitychange',resume);
    settings?.addEventListener('close',resume);
    apply(town.sky||0);
    return {apply,stop};
  }
  globalThis.VillageSky=Object.freeze({run});
})();
