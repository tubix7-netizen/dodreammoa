// 놀이터: the stage every quick game shares. It owns the canvas, the clock,
// the fingers, the sparks and the prizes; each game (play-snow.js,
// play-guard.js, play-tower.js, play-fair.js) brings its rules as a plain model that can be
// played without a screen, plus the drawing of it.
// Saved in S.play = {best:{snow,road,tower,fair}, stars:{snow:[..],..}, day, got:[], runs, chest}.
globalThis.HavenPlay=(()=>{
 'use strict';
 const KINDS=['snow','road','tower','fair'];
 const GAMES={
   snow:{name:'눈나라 모닥불',line:'장작을 모아 친구를 녹여요',pic:'fire',last:30},
   road:{name:'성문을 지켜라',line:'오늘 운은 어떨까? 군사를 키워요',pic:'delight',last:40},
   tower:{name:'용기 숫자탑',line:'나보다 작은 수부터!',pic:'landmark0',last:40},
   fair:{name:'시끌벅적 장날',line:'손님에게 척척 건네요',pic:'shop0',last:30}
 };
 const STEP=12; // stars for each chest
 const dayKey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 const whole=(n,max)=>Number.isSafeInteger(n)&&n>0?Math.min(max,n):0;

 // ---------------------------------------------------------------- record
 // Tidied in place, so every caller holds the same object.
 function box(S,key=dayKey()){
   const b=S.play&&typeof S.play==='object'?S.play:S.play={};
   const best={},stars={};
   for(const k of KINDS){
     stars[k]=(Array.isArray(b.stars?.[k])?b.stars[k]:[]).slice(0,GAMES[k].last).map(n=>whole(n,3));
     best[k]=Math.min(whole(b.best?.[k],GAMES[k].last),stars[k].length)
   }
   if(b.day!==key){b.day=key;b.got=[]}
   return Object.assign(b,{best,stars,got:Array.isArray(b.got)?[...new Set(b.got)].filter(k=>KINDS.includes(k)):[],chest:whole(b.chest,99)})
 }
 const total=S=>{const b=box(S);return KINDS.reduce((n,k)=>n+b.stars[k].reduce((a,c)=>a+c,0),0)};
 const chests=S=>Math.max(0,Math.floor(total(S)/STEP)-box(S).chest);
 const next=(S,k)=>Math.min(GAMES[k].last,box(S).best[k]+1);
 // What a win is worth. The market day is shop work and pays in coins; the
 // other three bring materials and a few coins. The first win of a stage pays
 // best, and the first win of the day in each game pays twice.
 function prize(S,k,level,stars,extra=0){
   const b=box(S),fresh=level>b.best[k],daily=!b.got.includes(k);
   extra=Math.min(extra,90+level*3);
   let coins=k==='fair'?(fresh||daily?extra:Math.ceil(extra*.5)):fresh?2+stars:1;
   if(daily)coins=k==='fair'?Math.round(coins*1.5):coins*2;
   const res={};
   if(k==='snow'){res.wood=(fresh?14:5)+Math.min(16,level);res.water=(fresh?10:4)+Math.min(12,level>>1)}
   if(k==='road'){res.wheat=(fresh?14:5)+Math.min(16,level);res.flower=(fresh?10:4)+Math.min(12,level>>1)}
   if(k==='tower'){res.stone=(fresh?14:5)+Math.min(16,level);res.fruit=(fresh?10:4)+Math.min(12,level>>1)}
   return {coins,res,daily,fresh,ticket:fresh&&k!=='fair'&&level%5===0}
 }
 function record(S,k,level,stars){
   const b=box(S);
   b.best[k]=Math.max(b.best[k],level);
   b.stars[k][level-1]=Math.max(b.stars[k][level-1]||0,stars);
   for(let i=0;i<b.stars[k].length;i++)b.stars[k][i]??=0;
   if(!b.got.includes(k))b.got.push(k);
 }
 // A chest for every dozen stars: coins, and a tool ticket when there is room.
 function openChest(S){
   if(!chests(S)||!S.market)return null;
   const b=box(S);b.chest++;
   const coins=30+Math.min(40,b.chest*5);S.market.coins+=coins;
   return {coins,ticket:HavenToolbox.ticket(S)}
 }
 // Seeded numbers: the same stage is always laid out the same way.
 function dice(seed){
   let a=Math.imul(seed+1,0x9E3779B1)>>>0;
   const next=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   return Object.assign(next,{int:(lo,hi)=>lo+Math.floor(next()*(hi-lo+1)),pick:l=>l[Math.floor(next()*l.length)],
     mix:l=>{const o=l.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o}})
 }

 // ---------------------------------------------------------------- pencils
 const TAU=Math.PI*2;
 const pictures=new Map();
 function picture(src){
   if(!pictures.has(src)){const im=new Image();im.src=src;pictures.set(src,im)}
   const im=pictures.get(src);return im.complete&&im.naturalWidth?im:null
 }
 const FONT='"Somang Icons",Jua,ui-rounded,sans-serif';
 function text(c,s,x,y,size,fill='#fff',edge='#5b2c0c',w=.2,align='center'){
   c.font='700 '+size+'px '+FONT;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
   if(edge){c.lineWidth=size*w;c.strokeStyle=edge;c.strokeText(s,x,y)}
   c.fillStyle=fill;c.fillText(s,x,y)
 }
 function round(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
 const shade=(c,x,y,rx,ry=rx*.36,a=.2)=>{c.fillStyle='rgba(30,30,70,'+a+')';c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()};
 function glow(c,x,y,r,color,a=1){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.replace(/[\d.]+\)$/,'0)'));
   c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
 }
 function star(c,x,y,r,fill='#ffd84a',edge='#e08a12',turn=0){
   c.beginPath();
   for(let i=0;i<10;i++){const a=turn-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   c.closePath();c.lineJoin='round';if(edge){c.lineWidth=r*.34;c.strokeStyle=edge;c.stroke()}c.fillStyle=fill;c.fill()
 }
 function heart(c,x,y,r,fill='#ff6f8f'){
   c.fillStyle=fill;c.beginPath();c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.5,y-r*.1,x-r*.8,y-r*1.1,x,y-r*.35);c.bezierCurveTo(x+r*.8,y-r*1.1,x+r*1.5,y-r*.1,x,y+r*.9);c.fill()
 }
 // Dream: ten steps a row; front, front-side, side, back-side, back, rest, hello.
 // (x,y) is where the feet touch and h is the height of the whole cell.
 function dream(c,x,y,h,{dx=0,dy=1,step=0,pose=''}={}){
   const im=picture('art/trot.webp?v=2');if(!im)return;
   const cell=im.naturalWidth/10;
   const slope=Math.atan2(dy,Math.abs(dx)),row=pose==='rest'?5:pose==='hello'?6:slope>1.18?0:slope>.4?1:slope>-.4?2:slope>-1.18?3:4;
   const f=Math.floor(step)%10,flip=dx<-.01&&row>0&&row<4;
   c.save();c.translate(x,y);if(flip)c.scale(-1,1);
   c.drawImage(im,f*cell,row*cell,cell,cell,-h/2,-h*.928,h,h);c.restore()
 }
 // The eight neighbours: rabbit, bear, chick, cat, panda, dog, fox, koala.
 function friend(c,k,x,y,h,{flip=false,step=0,alpha=1}={}){
   const im=picture(k<4?'art/pals.webp':'art/guests.webp');if(!im)return;
   const cell=im.naturalWidth/8;
   c.save();c.globalAlpha*=alpha;c.translate(x,y);if(flip)c.scale(-1,1);
   c.drawImage(im,(Math.floor(step)%8)*cell,(k%4)*cell,cell,cell,-h/2,-h*.95,h,h);c.restore()
 }
 const pic=(c,name,x,y,h,alpha=1)=>{
   const im=picture('art/'+name+(/^(coin|apple|flower|gift|plank|twig|smile|ice)$/.test(name)?'.svg':'.webp'));if(!im)return;
   const w=h*im.naturalWidth/im.naturalHeight;c.save();c.globalAlpha*=alpha;c.drawImage(im,x-w/2,y-h/2,w,h);c.restore()
 };

 // Five grumps, one body plan: a puffy cloud, a burr, a stone, a mushroom, a sock of night.
 function grump(c,x,y,k,s,mood,beat=0){
   const COL=[['#a9b6d8','#7484b4'],['#a7d07a','#6b9c45'],['#c5b8a6','#8f7f6c'],['#ff9d8a','#d85a5a'],['#b79be8','#7a5cc0'],['#7f6bb8','#43307c']][k],bob=Math.sin(beat)*2.4;
   c.save();c.translate(x,y+bob*.5);c.scale(s*(1+bob*.006),s*(1-bob*.008));
   const g=c.createRadialGradient(-9,-38,4,0,-24,36);g.addColorStop(0,'#ffffffcc');g.addColorStop(.25,COL[0]);g.addColorStop(1,COL[1]);c.fillStyle=g;c.strokeStyle='#4a3560';c.lineWidth=2.4;c.lineJoin='round';
   c.beginPath();
   if(k===0||k===5){for(const [a,b,r] of[[-17,-14,14],[17,-14,14],[-10,-32,15],[11,-31,14],[0,-18,20]]){c.moveTo(a+r,b);c.arc(a,b,r,0,TAU)}c.fill()}
   else if(k===1){for(let i=0;i<24;i++){const a=i/24*TAU,r=i%2?22:30;c.lineTo(Math.cos(a)*r,-25+Math.sin(a)*r)}c.closePath();c.fill();c.stroke()}
   else if(k===2){c.moveTo(-26,0);c.lineTo(-29,-24);c.lineTo(-15,-46);c.lineTo(12,-49);c.lineTo(28,-28);c.lineTo(25,0);c.closePath();c.fill();c.stroke()}
   else if(k===3){c.fillStyle='#fff1dc';round(c,-15,-26,30,27,11);c.fill();c.stroke();c.fillStyle=g;c.beginPath();c.moveTo(-32,-23);c.quadraticCurveTo(-28,-56,0,-56);c.quadraticCurveTo(28,-56,32,-23);c.quadraticCurveTo(0,-14,-32,-23);c.fill();c.stroke();c.fillStyle='#fff';for(const [a,b,r] of[[-14,-39,5],[8,-46,6],[20,-31,4]]){c.beginPath();c.arc(a,b,r,0,TAU);c.fill()}}
   else{c.moveTo(-23,0);c.quadraticCurveTo(-29,-50,0,-50);c.quadraticCurveTo(29,-50,23,0);for(let i=0;i<3;i++)c.quadraticCurveTo(23-i*15.3-7.6,i%2?5:-9,23-(i+1)*15.3,0);c.closePath();c.fill();c.stroke()}
   const ey=k===3?-13:-25,q=k===3?.72:1;c.fillStyle='#2f2148';
   if(mood){c.strokeStyle='#2f2148';c.lineWidth=2.8;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.arc(s*8*q,ey+1,3.4,Math.PI*1.1,Math.PI*1.9);c.stroke()}c.fillStyle='#ff6f8f';c.beginPath();c.arc(0,ey+6,5*q,0,Math.PI);c.fill();c.fillStyle='#ff8fa899'}
   else{for(const s of[-1,1]){c.fillStyle='#fff';c.beginPath();c.arc(s*8*q,ey,5*q,0,TAU);c.fill();c.fillStyle='#2f2148';c.beginPath();c.arc(s*7*q,ey+.6,2.8*q,0,TAU);c.fill()}c.strokeStyle='#2f2148';c.lineWidth=3;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(s*14*q,ey-8);c.lineTo(s*4*q,ey-4);c.stroke()}c.lineWidth=2.4;c.beginPath();c.arc(0,ey+12*q,4*q,Math.PI*1.15,Math.PI*1.85);c.stroke();c.fillStyle='#ff8fa866'}
   for(const s of[-1,1]){c.beginPath();c.ellipse(s*15*q,ey+6,3.6,2.4,0,0,TAU);c.fill()}
   if(k===5){c.fillStyle='#ffd23c';c.strokeStyle='#c98214';c.lineWidth=1.8;c.beginPath();c.moveTo(-14,-43);c.lineTo(-17,-60);c.lineTo(-7,-52);c.lineTo(0,-64);c.lineTo(7,-52);c.lineTo(17,-60);c.lineTo(14,-43);c.closePath();c.fill();c.stroke()}
   c.restore()
 }
 function tag(c,x,y,s,kind,size=25){
   c.font='700 '+size+'px '+FONT;const w=Math.max(42,c.measureText(s).width+20);
   const col={foe:['#ff7d94','#d63c5e'],boss:['#9b6fe0','#5c34a8'],add:['#8fdc62','#4aa52b'],mul:['#ffcf3f','#f09a1a'],sub:['#a893c4','#6f5792'],me:['#5bb8ff','#2c7fd6']}[kind];
   const g=c.createLinearGradient(0,y-size*.7,0,y+size*.7);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);
   round(c,x-w/2,y-size*.72,w,size*1.44,size*.72);c.fillStyle='#fff';c.save();c.shadowColor='#0004';c.shadowBlur=5;c.shadowOffsetY=2;c.fill();c.restore();round(c,x-w/2+3,y-size*.72+3,w-6,size*1.44-6,size*.62);c.fillStyle=g;c.fill();text(c,s,x,y+1,size,'#fff',col[1],.16)
 }

 // Sparks, hearts, snow puffs and floating words, all in the game's own space.
 function sparks(limit=220){
   let list=[];
   return {
     get list(){return list},
     add(o){if(list.length<limit)list.push({vx:0,vy:0,g:0,life:.7,age:0,r:5,kind:'dot',color:'#fff',spin:0,turn:0,...o})},
     burst(x,y,n,o={}){
       for(let i=0;i<n;i++){
         const a=Math.random()*TAU,v=(o.speed||150)*(.4+Math.random()*.8);
         this.add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.up||0),g:260,life:.5+Math.random()*.5,spin:(Math.random()-.5)*9,...o,
           r:(o.r||6)*(.6+Math.random()*.7),color:Array.isArray(o.color)?o.color[i%o.color.length]:o.color||'#fff'})
       }
     },
     say(x,y,s,size=24,color='#fff',edge='#7a3b12'){this.add({x,y,vy:-52,life:1.05,kind:'word',s,r:size,color,edge})},
     tick(dt){for(const p of list){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.turn+=p.spin*dt}list=list.filter(p=>p.age<p.life)},
     draw(c){
       for(const p of list){
         const k=p.age/p.life,a=k<.7?1:1-(k-.7)/.3;c.globalAlpha=a;
         if(p.kind==='word'){const pop=k<.16?.5+k/.16*.7:k<.26?1.2-(k-.16)*2:1;text(c,p.s,p.x,p.y,p.r*pop,p.color,p.edge,.26)}
         else if(p.kind==='star')star(c,p.x,p.y,p.r*(1-k*.5),p.color,null,p.turn);
         else if(p.kind==='heart')heart(c,p.x,p.y,p.r*(1-k*.3),p.color);
         else if(p.kind==='ring'){c.strokeStyle=p.color;c.lineWidth=p.r*.16*(1-k);c.beginPath();c.arc(p.x,p.y,p.r*(.25+k*1.1),0,TAU);c.stroke()}
         else if(p.kind==='paper'){c.save();c.translate(p.x,p.y);c.rotate(p.turn);c.scale(1,Math.cos(p.turn*2.3));c.fillStyle=p.color;c.fillRect(-p.r*.7,-p.r*.45,p.r*1.4,p.r*.9);c.restore()}
         else if(p.kind==='pic')pic(c,p.s,p.x,p.y,p.r*2);
         else{c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,p.r*(1-k*.6),0,TAU);c.fill()}
       }
       c.globalAlpha=1
     }
   }
 }
 const pen=Object.freeze({TAU,FONT,text,round,shade,glow,star,heart,dream,friend,pic,picture,grump,tag});

 // ---------------------------------------------------------------- stage
 function create({S,img,ui,art,save,sheet,closeSheet,render,toast,celebrate,sound,count,award,resGem,shops,upgrade,calm,can}){
   const $=id=>document.getElementById(id);
   const root=$('play'),view=$('playView'),hud=$('playHud'),over=$('playOver'),c=view.getContext('2d');
   const make={snow:()=>PlaySnow,road:()=>PlayGuard,tower:()=>PlayTower,fair:()=>PlayFair};
   let game=null,kind='',level=1,raf=0,last=0,w=0,h=0,dpr=1,hudText='',ended=0,finger=null,stick={x:0,y:0},keys=new Set(),shake=0,flash=0,hold=0,fine=2,pace=[0,0,0];
   const open=()=>!root.hidden;
   function fit(){
     const r=root.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(fine,devicePixelRatio||1);
     view.width=Math.round(w*dpr);view.height=Math.round(h*dpr)
   }
   const host={
     pen,calm,sound:(n,k)=>sound(n,k),
     shake:n=>{if(!calm())shake=Math.max(shake,n)},flash:n=>{if(!calm())flash=Math.max(flash,n)},
     // A held breath on a big moment: the clock almost stops.
     hold:s=>{if(!calm())hold=Math.max(hold,s)},
     get stick(){return stick},sparks
   };
   function readKeys(){
     const x=(keys.has('arrowright')||keys.has('d'))-(keys.has('arrowleft')||keys.has('a')),y=(keys.has('arrowdown')||keys.has('s'))-(keys.has('arrowup')||keys.has('w'));
     const n=Math.hypot(x,y)||1;stick={x:x/n,y:y/n}
   }
   function frame(t){
     raf=requestAnimationFrame(frame);
     let dt=Math.min(.05,(t-last)/1000||0);last=t;
     if(!game||document.hidden||$('sheet').open)return;
     if(hold>0){hold-=dt;dt*=.12}
     // A phone that cannot keep up gets a slightly coarser picture, never a slower game.
     if(pace&&dt<.05){
       pace[0]+=dt;if(++pace[1]>=60){
         const now=pace[0]/pace[1],was=pace[2];pace=[0,0,now];
         // It did not help: the phone holds its own pace (saving power), so be sharp again.
         if(was&&fine<2&&now>was*.9){if(now>.024){fine=2;fit()}pace=null}
         else if(now>.024&&dpr>1){fine=Math.max(1,dpr-.35);fit()}else pace[2]=0
       }
     }
     game.tick(dt,stick,w,h);
     shake=Math.max(0,shake-dt*26);flash=Math.max(0,flash-dt*2.4);
     c.setTransform(dpr,0,0,dpr,0,0);
     c.save();if(shake>.2)c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
     game.draw(c,w,h);c.restore();
     if(flash>0){c.fillStyle='rgba(255,250,225,'+Math.min(.8,flash)+')';c.fillRect(0,0,w,h)}
     if(finger&&game.stick)drawStick();
     const s=game.hud?.()||'';if(s!==hudText){hudText=s;hud.querySelector('.plInfo').innerHTML=s}
     if(game.over&&!ended){ended=1;finish(game.over)}
   }
   function drawStick(){
     const {x0,y0,x,y}=finger,d=Math.hypot(x-x0,y-y0)||1,k=Math.min(1,46/d);
     c.fillStyle='#ffffff2e';c.strokeStyle='#ffffff8c';c.lineWidth=3;c.beginPath();c.arc(x0,y0,48,0,TAU);c.fill();c.stroke();
     c.fillStyle='#ffffffc8';c.beginPath();c.arc(x0+(x-x0)*k,y0+(y-y0)*k,21,0,TAU);c.fill()
   }
   const at=e=>{const r=view.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
   view.addEventListener('pointerdown',e=>{
     if(!game||ended||finger)return;e.preventDefault();
     const [x,y]=at(e);finger={id:e.pointerId,x0:x,y0:y,x,y};
     try{view.setPointerCapture(e.pointerId)}catch{}
     game.down?.(x,y,w,h)
   });
   view.addEventListener('pointermove',e=>{
     if(!finger||e.pointerId!==finger.id)return;
     const [x,y]=at(e);finger.x=x;finger.y=y;
     const dx=x-finger.x0,dy=y-finger.y0,d=Math.hypot(dx,dy);
     if(game?.stick){
       if(d>70){finger.x0=x-dx/d*70;finger.y0=y-dy/d*70}
       stick=d<7?{x:0,y:0}:{x:dx/d*Math.min(1,d/34),y:dy/d*Math.min(1,d/34)}
     }
     game?.move?.(x,y,w,h)
   });
   const lift=e=>{
     if(!finger||e.pointerId!==finger.id)return;
     const [x,y]=at(e);finger=null;stick={x:0,y:0};if(e.type==='pointerup')game?.up?.(x,y,w,h);else game?.cancel?.()
   };
   view.addEventListener('pointerup',lift);view.addEventListener('pointercancel',lift);
   addEventListener('keydown',e=>{
     if(!open()||$('sheet').open)return;
     const k=e.key.toLowerCase();
     if(k==='escape'){e.preventDefault();return leave()}
     if(!/^(arrow(up|down|left|right)|[wasd])$/.test(k))return;
     e.preventDefault();keys.add(k);readKeys()
   });
   addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase()))readKeys()});
   addEventListener('blur',()=>{keys.clear();stick={x:0,y:0};finger=null;game?.cancel?.()});
   if(globalThis.ResizeObserver)new ResizeObserver(()=>{if(open())fit()}).observe(root);
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-play]');if(!b)return;
     sound('tap');const a=b.dataset.play;
     if(a==='quit')leave();
     else if(a==='again')start(kind,level);
     else if(a==='next')start(kind,Math.min(GAMES[kind].last,level+1));
     else if(a==='hub'){leave();hub()}
     else game?.press?.(a,b)
   });

   function start(k,lv=next(S,k)){
     if(!GAMES[k])return;
     closeSheet();$('toast').classList.remove('show');
     kind=k;level=Math.max(1,Math.min(next(S,k),lv));ended=0;hold=0;shake=flash=0;finger=null;keys.clear();stick={x:0,y:0};hudText='';
     $('village').hidden=true;root.hidden=false;root.dataset.game=k;over.hidden=true;over.innerHTML='';
     hud.querySelector('.plName').innerHTML='<b>'+GAMES[k].name+'</b><small>'+level+'단계</small>';
     hud.querySelector('.plInfo').innerHTML='';
     fit();Sounds.scene('puzzle');
     game=make[k]().create({...host,level,first:!box(S).best[k],shops:shops(),up:upgrade});
     cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame)
   }
   function leave(){
     cancelAnimationFrame(raf);game=null;root.hidden=true;over.hidden=true;$('village').hidden=false;
     Sounds.scene('town',0);render()
   }
   function finish(end){
     setTimeout(()=>{
       if(!game||!open())return;
       const won=end.won;let body='';
       if(won){
         const win=prize(S,kind,level,end.stars,end.coins||0);
         record(S,kind,level,end.stars);
         S.market.coins+=win.coins;
         for(const [r,n] of Object.entries(win.res))S.res[r]=(S.res[r]||0)+n;
         if(win.ticket)award(1,GAMES[kind].name+' '+level+'단계');
         count('play');save();
         sound(end.stars===3?'win':'finish');celebrate(innerWidth/2,innerHeight*.32,160);
         body='<div class="plStars">'+[0,1,2].map(i=>'<span class="'+(i<end.stars?'on':'')+'" style="--i:'+i+'">★</span>').join('')+'</div>'+
           '<h2>'+(end.title||'해냈어요!')+'</h2>'+(end.line?'<p>'+end.line+'</p>':'')+
           '<div class="plPrize"><span>'+img('coin')+'<b>+'+win.coins+'</b></span>'+Object.entries(win.res).map(([r,n])=>'<span>'+img(resGem(r))+'<b>+'+n+'</b></span>').join('')+(win.ticket?'<span>'+ui('ticket')+'<b>+1</b></span>':'')+'</div>'+
           (win.daily?'<em class="plDaily">오늘의 첫 승 보너스!</em>':'')+
           '<div class="plNav">'+(level<GAMES[kind].last?'<button class="big green" data-play="next">다음 단계 ›</button>':'')+'<button class="big amber" data-play="again">한 번 더</button><button class="mini" data-play="hub">놀이터</button></div>'
       }else{
         sound('lose');
         body='<div class="plSad">'+img(end.pic||'worried')+'</div><h2>'+(end.title||'아까워요!')+'</h2>'+(end.line?'<p>'+end.line+'</p>':'')+
           '<div class="plNav"><button class="big green" data-play="again">다시 하기</button><button class="mini" data-play="hub">놀이터</button></div>'
       }
       over.innerHTML='<div class="plCard'+(won?' won':'')+'">'+body+'</div>';over.hidden=false;
       over.querySelector('.big')?.focus({preventScroll:true})
     },end.wait??700)
   }

   // The hall: one big ticket per game, stars, and the chest they fill.
   function hub(note=''){
     // The toys of the gate game are fetched while the player looks around here.
     globalThis.PlayGuard?.warm?.();
     const b=box(S),sum=total(S),wait=chests(S),part=wait?STEP:sum%STEP;
     const cards=KINDS.filter(k=>k!=='fair'||shops().length).map(k=>{
       const g=GAMES[k],lv=next(S,k),got=b.stars[k].reduce((a,n)=>a+n,0);
       return '<button class="plGame '+k+'" data-act="playGo" data-key="'+k+'">'+img(g.pic)+'<span><b>'+g.name+'</b><small>'+g.line+'</small><u>'+lv+'단계 · ★ '+got+'</u></span>'+(b.got.includes(k)?'':'<em>×'+(k==='fair'?'1.5':'2')+'</em>')+'</button>'
     }).join('');
     sheet('<section class="playHall"><h2 id="sheetTitle">놀이터</h2>'+(note?'<div class="mkNote" role="status">'+note+'</div>':'')+cards+
       '<div class="plChest'+(wait?' ready':'')+'">'+ui('gift')+'<i><u style="width:'+100*part/STEP+'%"></u></i>'+(wait?'<button class="mini green" data-act="playChest">열기</button>':'<b>★ '+part+' / '+STEP+'</b>')+'</div></section>')
   }
   function chest(){
     const got=openChest(S);if(!got)return;
     save();sound('gift');celebrate(innerWidth/2,innerHeight*.5,170);render();
     hub('금화 +'+got.coins+(got.ticket?' · 도구 뽑기권 +1':'')+'!')
   }
   return {hub,start,leave,chest,open,waiting:()=>chests(S),fresh:()=>KINDS.some(k=>(k!=='fair'||shops().length)&&!box(S).got.includes(k)),
     get game(){return game},get level(){return level}}
 }
 return Object.freeze({KINDS,GAMES,STEP,box,total,chests,next,prize,record,openChest,dice,pen,sparks,create})
})();
