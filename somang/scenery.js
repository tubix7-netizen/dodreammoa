// The festival grows along the edges of the original, still walkable map.
// All scenery is stamped once per theme change; the walking loop only checks
// distance to a single collectible on one of the two central paths.
(() => {
 'use strict';
 const seasons=[
   {colors:['#ff83af','#fff7ef','#ffcd67','#f54879','#fff'],accent:'#ffb9cd',gift:'flower'},
   {colors:['#86f0ff','#fffab1','#fff','#58caff','#40ddc5'],accent:'#6dedff',gift:'water'},
   {colors:['#f05c26','#ffbb2d','#fff385','#b94a19','#ff9851'],accent:'#ffc462',gift:'wheat'},
   {colors:['#fff','#b4eeff','#c5caff','#94ffff','#ffdc83'],accent:'#e4fbff',gift:'fruit'}
 ];
 const tau=2*Math.PI;
 function decorate(canvas,season,tier){
   const c=canvas.getContext('2d');
   if(!c)return;
   const {colors,accent}=seasons[season],night=season===3;
   // Stable placement through autosaves, income updates and season changes.
   let seed=58101;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   c.clearRect(0,0,2000,1000);
   const disc=(x,y,r,col,ratio=1)=>{
     c.fillStyle=col;
     c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,tau);c.fill();
   };
   const glow=(x,y,r,col,ratio=1)=>{
     c.save();c.translate(x,y);c.scale(1,ratio);
     const g=c.createRadialGradient(0,0,0,0,0,r);
     g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
     disc(0,0,r,g);c.restore();
   };
   const star=(x,y,r,col,n=4)=>{
     c.beginPath();
     for(let i=0;i<n*2;i++){
       const a=(i/n-.5)*Math.PI,d=i%2?r*(n===5?.52:.24):r;
       c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
     }
     c.closePath();c.fillStyle=col;c.fill();
   };
   function flower(x,y,r,col){
     c.save();c.translate(x,y);c.rotate(rand()*tau);
     disc(0,r*.32,r,'#5d422840',.78);
     for(let t=0;t<5;t++){
       disc(0,r*.56,r*.43,col,1.13);c.rotate(tau/5);
     }
     disc(0,0,r*.4,'#f1a633');disc(-r*.05,-r*.09,r*.3,'#fff284');c.restore();
   }
   function candle(x,y,size,col){
     c.save();c.translate(x,y);c.scale(size,size);
     glow(0,0,night?88:56,'#ffdf76a9');
     disc(0,1,17,'#7a2b3f',1.26);
     disc(0,0,16,col,1.28);
     disc(0,-.5,11,'#ffecaf',1.78);
     disc(0,-2,8,'#fffadb',2.02);
     c.fillStyle='#923443';c.fillRect(-9,-23,18,6);c.fillRect(-9,17,18,6);
     c.fillStyle='#ffd970';c.fillRect(-7,-21,14,2);c.fillRect(-7,17,14,2);
     c.fillRect(-2,23,4,12);
     disc(-5,-8,2,'#fff');
     c.restore();
   }
   // Tiny clusters across the treetops and the verges of both footpaths.
   for(let i=0;i<260;i++){
     const x=rand()*2000,y=rand()*115;
     const col=colors[i%colors.length];
     if(night){
       glow(x,y,14+rand()*24,'#a0efff73',.6);
       star(x,y,rand()*7+2,col);
     }else if(season===2){
       c.save();c.translate(x,y);c.rotate(rand()*Math.PI);
       disc(0,2,5,'#6d381c60',1.8);disc(0,0,5,col,1.8);c.restore();
     }else flower(x,y,rand()*7+3,col);
   }
   for(const y of [316,385,616,685,875]){
     for(let i=0;i<26;i++){
       const x=28+rand()*1944;
       if((x>444&&x<593)||(x>1400&&x<1556))continue;
       const h=y+rand()*10-5;
       if(night)star(x,h,3+rand()*5,colors[i%5]);
       else flower(x,h,3+rand()*4,colors[i%5]);
       if(tier>=5){
         flower(x+10,h+2,4,colors[(i+2)%5]);
         flower(x+5,h+9,4,colors[1]);
       }
     }
   }
   // Ripple reflections and little paper lantern boats by the ducks.
   for(let i=0;i<46;i++){
     const x=rand()*2000,y=923+rand()*75;
     disc(x,y,8+rand()*16,'#fffeed9a',.085);
     if(i%3===0)star(x,y,6+rand()*9,'#fffde9');
   }
   if(tier>=2)for(let i=0;i<9;i++){
     const x=106+i*222,y=935+i%3*18;
     for(let k=0;k<3;k++)disc(x,y+7+k*7,24-5*k,'#ffe697bc',.14);
     glow(x,y,64,'#ffe485bf',.42);
     for(let j=-1;j<=1;j++){
       c.save();c.translate(x,y);c.rotate(.74*j);
       disc(0,-13,10,colors[(i+2)%5],1.32);
       disc(0,-10,8,'#fff4ba',1.2);c.restore();
     }
     glow(x,y-17,48,'#ffcd659c');
     disc(x,y-16,5,'#fffdeb',1.6);
   }
   // Each tier adds a permanent detail to the garlands or waterfront.
   if(tier>=1){
     for(let x=0;x<2000;x+=250){
       c.beginPath();c.moveTo(x,-6);c.quadraticCurveTo(x+125,94,x+250,-6);
       c.strokeStyle='#563438bd';c.lineWidth=5;c.stroke();
       c.strokeStyle='#ffeba9';c.lineWidth=2;c.stroke();
       for(let i=1;i<12;i++){
         const f=i/12,h=-6+200*f*(1-f),px=x+250*f;
         if(tier>=4&&i===6){candle(px,h+23,.92,colors[(x/250)%5]);continue}
         if(tier>=3&&i%2===0){
           c.save();c.translate(px,h);c.rotate(Math.atan(.8*(1-2*f)));
           c.fillStyle=colors[(i+x/250)%5];
           c.beginPath();c.moveTo(-13,1);c.lineTo(0,27);c.lineTo(13,1);c.closePath();c.fill();
           c.strokeStyle='#fff5bd';c.lineWidth=1.5;c.stroke();c.restore();
         }else{
           glow(px,h+6,21,'#fff0a3be');disc(px,h+6,5,'#fff9b6',1.3);
         }
       }
       if(x>0)flower(x,4,21,accent);
     }
   }
   if(tier>=6){
     for(const x of [437,596,1404,1563])for(const y of [320,620]){
       disc(x,y,15,'#46202640',.32);
       c.fillStyle='#815036';c.fillRect(x-4,y-41,8,41);
       candle(x,y-51,.87,'#ee605e');
     }
   }
   if(tier>=7)for(let i=0;i<21;i++){
     const x=50+95*i,y=881+Math.sin(i*.82)*9;
     glow(x,y-12,27,'#fff5a096');star(x,y-12,9,'#ffffdb',5);
   }
   if(tier===8){
     glow(1000,44,190,'#fff3a8bb');
     star(1000,52,59,'#b7491b',5);star(1000,49,58,'#fffdec',5);
     star(1000,49,50,'#ffa61d',5);star(1000,45,43,'#ffe449',5);
     for(const dx of [-12,12]){disc(1000+dx,52,3.4,'#753812',1.46);disc(1000+dx*1.6,60,4,'#ec8171',.65)}
     c.beginPath();c.arc(1000,56,5,.12*Math.PI,.88*Math.PI);c.lineWidth=2.7;c.strokeStyle='#753812';c.stroke();
   }
 }
 function create({S,img,save,toast,celebrate,render,flyGains}){
   const map=document.getElementById('map'),area=document.getElementById('mapArea');
   const sky=document.createElement('div'),trim=document.createElement('canvas'),wish=document.createElement('div');
   sky.id='seasonSky';trim.id='seasonTrim';wish.id='seasonWish';
   trim.width=2000;trim.height=1000;
   for(const el of [sky,trim,wish])el.setAttribute('aria-hidden','true');
   map.querySelector('#land').after(trim);map.append(wish);area.append(sky);
   sky.innerHTML=Array.from({length:18},(_,i)=>
     '<i style="left:'+((i*41+7)%104-3)+'%;top:'+((i*23+4)%96)+'%;--fall:'+(7+i%7)+'s;--delay:-'+(i*3.77).toFixed(2)+'s;--size:'+(5+i%6)+'px"></i>').join('');
   const slots=[[54,35],[42,65],[46,35],[58,65],[51,35],[38,35],[55,65],[62,35]];
   let scene=-1,level=-1,stamp=-1,target=null;
   function paint({season,tier,turn}){
     if(scene!==season||level!==tier){
       map.dataset.season=sky.dataset.season=String(season);
       scene=season;level=tier;
       decorate(trim,scene,level);
     }
     if(stamp===turn)return;
     stamp=turn;
     const [x,y]=slots[turn%slots.length];
     target=S.wishStarTick>=turn?null:{x,y};
     wish.hidden=!target;
     if(!target)return;
     wish.style.cssText='left:'+x+'%;top:'+y+'%;z-index:'+(y*10-2);
     wish.innerHTML='<i>'+img('goods4')+'</i>'+(S.wishStarTick==null&&!turn?'<b>내게 걸어와!</b>':'');
     const hint=wish.querySelector('b');
     if(hint)setTimeout(()=>hint.remove(),10500);
   }
   function tick(x,y){
     if(!target||Math.hypot((target.x-x)*2,target.y-y)>6)return;
     target=null;S.wishStarTick=stamp;
     const gift=HavenData.RES.find(r=>r.id===seasons[scene].gift),n=3+Math.floor(level/4);
     S.res[gift.id]=(S.res[gift.id]||0)+n;save();
     const b=wish.getBoundingClientRect();
     flyGains?.({[gift.id]:n},wish);
     wish.hidden=true;render();
     celebrate(b.left+b.width/2,b.top+b.height/2,42);
     toast('소망별이 두고 간 선물 · '+gift.name+' +'+n);
   }
   let partyTimer;
   function party(){
     const calm=matchMedia('(prefers-reduced-motion:reduce)');
     if(calm.matches){toast('마을에 소망의 등불이 반짝여요!');return}
     const r=area.getBoundingClientRect();
     if(!r.width||!r.height)return;
     clearTimeout(partyTimer);
     // A short dusk followed by volleys of the same starbursts as the
     // puzzle drum. Keep all three launch sites inside the visible map.
     const n=level===8?5:3, width=Math.min(r.width,r.height)*.94;
     let i=0;
     function volley(){
       if(calm.matches||document.hidden||document.getElementById('village').hidden||document.getElementById('sheet').open)return;
       const mid=r.left+r.width*[.34,.66,.50,.37,.63][i];
       const top=r.top+(r.height-width)*.29;
       if(i===0)sky.animate?.([
         {backgroundColor:'transparent'},{backgroundColor:'#28135059',offset:.12},
         {backgroundColor:'#28135059',offset:.72},{backgroundColor:'transparent'}
       ],n*430+680);
       globalThis.Juice?.salvo?.({rect:{left:mid-width/2,top,width},marks:i%2?[9,3,19]:[15,11,4],finale:true});
       celebrate(mid,r.top+r.height*[.56,.46,.35,.41,.52][i],62+i*9);
       if(++i<n)partyTimer=setTimeout(volley,430);
     }
     volley();
   }
   return {paint,tick,party};
 }
 globalThis.HavenScenery={create};
})();
