// Each pose is rendered from the same 3D rig. The origin stays between the feet.
(() => {
 'use strict';
 const sheet=new Image(),stand=new Image(),trot=new Image(),drum=new Image();
 stand.src='art/dream.webp';
 sheet.src='art/dream-atlas.webp';
 trot.src='art/trot.webp';
 drum.src='art/drumbeats.webp';
 const tracks={idle:[0,16],walk:[16,16],away:[32,16],toward:[48,16],
               soar:[64,16],jump:[80,5],fall:[85,6],joy:[91,5]};
 const ready=im=>im.complete && im.naturalWidth>0;
 const town={trot0:0,trot1:1,trot2:2,trot3:3,trot4:4,rest:5,hello:6};
 // The two mallets strike at cells 0 and 6. Each note floats up for two hits.
 function music(c,frame,d){
   c.save();
   c.scale(d/280,d/280);
   c.lineCap='round';c.lineJoin='round';
   for(const side of [1,-1]){
     const n=(frame+(side<0?6:0))%12;
     if(n<3){
       const u=n/3;
       c.save();
       c.translate(side>0?35:-21,-68);
       c.strokeStyle='#ffcf31';c.lineWidth=5;
       c.fillStyle='#fff8c7';c.globalAlpha=1-u;
       c.beginPath();c.ellipse(0,5,18+u*32,8+u*16,0,0,Math.PI*2);c.stroke();
       for(let j=0;j<3;j++){
         c.rotate(.82);
         c.fillRect(-2,14+30*u,5,10*(1-u));
       }
       c.restore();
     }
     const u=n/12;
     c.save();
     c.globalAlpha=Math.min(1,(1-u)*3);
     c.translate(side*(105+22*Math.sin(Math.PI*u)), -60-166*u);
     c.rotate(side*(.32*Math.cos(Math.PI*u)-.22));
     c.scale(.46+Math.sin(Math.PI*u)*.6,.46+Math.sin(Math.PI*u)*.6);
     c.beginPath();
     c.moveTo(-3,0);c.lineTo(-3,-32);c.quadraticCurveTo(13,-25,12,-17);
     c.strokeStyle='#fffdf0';c.lineWidth=14;c.stroke();
     c.strokeStyle=c.fillStyle=side>0?'#ff5567':'#279cfe';c.lineWidth=8;c.stroke();
     c.beginPath();c.ellipse(-10,0,11,8,-.52,0,Math.PI*2);
     c.strokeStyle='#fffdf0';c.lineWidth=5;c.stroke();c.fill();
     c.restore();
   }
   c.restore();
 }
 function paint(c,x,y,height,stride=0,pose='walk',facing=1,quiet=false){
   const [start,length]=tracks[pose]||tracks.idle;
   const u=(stride%1+1)%1;
   c.save();
   c.translate(x,y);
   if(facing<0)c.scale(-1,1);
   c.imageSmoothingEnabled=true;
   if(pose==='drum'&&ready(drum)){
     const cell=drum.naturalWidth/4,d=height*1.15,i=Math.floor(u*12);
     c.drawImage(drum,(i%4)*cell,Math.floor(i/4)*cell,cell,cell,-d/2,-d*.97,d,d);
     if(!quiet)music(c,i,d);
   }else if(town[pose]!=null&&ready(trot)){
     const cell=trot.naturalWidth/10,d=height*1.21;
     c.drawImage(trot,Math.floor(u*10)*cell,town[pose]*cell,cell,cell,-d/2,-d*.928,d,d);
   }else if(ready(sheet)){
     const i=start+Math.floor(u*length);
     const cell=sheet.naturalWidth/8;
     const d=height*4.31/(['joy','soar'].includes(pose)?3.69:3.38);
     c.drawImage(sheet,(i%8)*cell,Math.floor(i/8)*cell,cell,cell,-d/2,-d*.909,d,d);
   }else if(ready(stand))c.drawImage(stand,-height/2,-height*.97,height,height);
   c.restore();
 }
 globalThis.DreamStep={paint,ready(fn){
   for(const im of [sheet,stand,trot,drum])if(!ready(im))im.addEventListener('load',fn,{once:true});
 }};
})();
