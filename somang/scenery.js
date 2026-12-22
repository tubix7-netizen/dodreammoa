// A fixed-size, transparent festival layer follows the same roads and
// banks as the player, with a smaller field of view on mobile devices.
(() => {
 'use strict';
 const seasons=[
   {colors:['#ff83af','#fff7ef','#ffcd67','#f54879','#fff'],accent:'#ffb9cd',gift:'flower'},
   {colors:['#86f0ff','#fffab1','#fff','#58caff','#40ddc5'],accent:'#6dedff',gift:'water'},
   {colors:['#f05c26','#ffbb2d','#fff385','#b94a19','#ff9851'],accent:'#ffc462',gift:'wheat'},
   {colors:['#fff','#b4eeff','#c5caff','#94ffff','#ffdc83'],accent:'#e4fbff',gift:'fruit'}
 ];
 const tau=2*Math.PI;
 const at=(x,y)=>globalThis.TownPlan?.at?.(x,y)??{x,y};
 const currentPage=()=>globalThis.TownPlan?.page??0;
 function decorate(canvas,season,tier,chapter){
   const c=canvas.getContext('2d');
   if(!c)return;
   const {colors,accent}=seasons[season],night=season===3;
   // New roadside blooms each chapter. A save or harvest never moves them.
   let seed=58101+Math.imul(chapter,2654435761);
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
   // Little hand-painted vignettes stay on the grass, just off Dream's paths.
   // Their feet are clear of the plot centres and the river crossings.
   const stops=(g,a,b,d)=>{g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,d);return g};
   const shade=(y,h,a,b,d)=>stops(c.createLinearGradient(0,y,0,y+h),a,b,d);
   const foliage=night?['#8feaed','#538caa','#3c538f']:season===2?['#ffce67','#dd8538','#9d5824']:['#d0fa60','#83cc36','#3e822c'];
   const fabric=[['#ff7095','#ffa326','#51cfd2','#8778ff'],['#29a5e8','#43d7bc','#ffda34','#f9698f'],
     ['#ff804a','#ffc324','#bf4938','#fc8791'],['#84e0ff','#ffe47b','#b595ff','#ff8faf']][season];
   function grove(x,y,size,kind){
     c.save();c.translate(x,y);c.scale(size,size);
     glow(2,3,60,'#3e462994',.31);
     for(let j=0;j<12;j++){
       const q=rand()*65-32;
       c.save();c.translate(q,rand()*6-2);c.rotate(q*.025+(rand()-.5)*1.4);
       const r=10+rand()*16;
       disc(0,-r*.6,r*.39,shade(-r*1.2,r*1.2,...foliage),1.65);
       disc(-r*.12,-r*.87,r*.08,'#fffeb872',2.5);c.restore();
     }
     if(kind){
       // A shy pair of toadstools, one tucked behind the other.
       for(const j of [-1,1]){
         c.save();c.translate(j*15,-(j<0?4:0));c.rotate(j*.14);
         if(j>0)c.scale(.7,.7);
         const cap=night?'#a9baff':j<0?'#f84d52':'#ff9737';
         if(night)glow(0,-22,47,'#9eeeffad');
         disc(0,-13,14,shade(-22,23,'#ecac6f','#fffbdc','#efd389'),1.15);
         for(const dx of [-5,5]){disc(dx,-10,1.6,'#552529',1.38);disc(dx*1.7,-8,2.2,'#fc9a85',.65)}
         disc(0,-24,23,'#a34c40',.4);
         c.beginPath();c.moveTo(-23,-24);c.bezierCurveTo(-22,-55,19,-57,23,-24);
         c.bezierCurveTo(18,-15,-17,-15,-23,-24);c.fillStyle=stops(c.createRadialGradient(-9,-41,0,0,-31,23),'#ffcdc2',cap,night?'#6b63af':'#c43a3b');c.fill();
         for(const [u,v,r] of [[-11,-35,4.7],[5,-41,3.6],[11,-28,4.9],[-16,-26,2.5]])disc(u,v,r,'#fffbdc',.8);
         c.restore();
       }
     }
     const buds=kind?[[-31,-6,9],[3,-1,6],[30,-8,8]]:[[-21,-13,12],[0,-22,15],[20,-10,10],[-5,-4,8]];
     for(const [u,v,r] of buds){
       const tint=rand()<.4?'#fffdf6':fabric[Math.floor(rand()*4)];
       disc(u+1,v+2,r,'#53403355');flower(u,v,r,tint);
       disc(u-1,v-2,r*.19,'#fff8d6');
     }
     c.restore();
   }
   // Walk each road, planting small irregular groups along its verge. A
   // road junction, a future garden plot or a bridgehead stays unobstructed.
   const plan=globalThis.TownPlan,roads=[];
   if(!plan)return;
   const plaza=at(50,59),cx=plaza.x*20,cy=plaza.y*10;
   for(const line of plan.roads)for(let i=1;i<line.length;i++){
     const [ax,ay]=line[i-1],[bx,by]=line[i];
     const x=ax*20,y=ay*10,dx=bx*20-x,dy=by*10-y,d=Math.hypot(dx,dy);
     if(d>0)roads.push({x,y,dx,dy,d})
   }
   const occupied=[];
   for(const p of plan.places)occupied.push({x:p.x*20,y:p.y*10,rx:p.big?54:27,ry:p.big?66:33});
   for(const p of plan.props)occupied.push({x:p.x*20,y:p.y*10,rx:p.w*10,ry:p.w*16});
   const free=(x,y,r)=>{
     if(x<r||x>2000-r||y<115+r||y>946-r||Math.hypot(x-cx,y-cy)<110+r)return false;
     const {w,e}=plan.bank(y/10);
     for(const bank of [w,e])if(x>bank[0]*20-r-13&&x<bank[1]*20+r+13)return false;
     for(const p of occupied)if(Math.abs(x-p.x)<r+p.rx&&y>=p.y-p.ry-r&&y<=p.y+r+6)return false;
     for(const a of roads){
       const t=Math.max(0,Math.min(1,((x-a.x)*a.dx+(y-a.y)*a.dy)/(a.d*a.d)));
       if(Math.hypot(x-a.x-a.dx*t,y-a.y-a.dy*t)<23+r)return false;
     }
     return true;
   };
   let thickets=0;
   for(const a of roads){
     for(let f=rand()*38;f<a.d;f+=22+rand()*45){
       const off=(rand()<.5?-1:1)*(33+rand()*33);
       const x=a.x+(a.dx*f-a.dy*off)/a.d,y=a.y+(a.dy*f+a.dx*off)/a.d;
       if(!free(x,y,8))continue;
       if(thickets<7+tier&&rand()<.3&&free(x,y,22)){
         grove(x,y,.38+rand()*.19,rand()<.45);
         occupied.push({x,y,rx:27,ry:30});thickets++;
         continue
       }
       const count=2+Math.floor(rand()*3)+(tier>=5?2:0);
       for(let j=0;j<count;j++){
         const u=x+rand()*17-8,v=y+rand()*13-6;
         const tint=colors[Math.floor(rand()*colors.length)],r=2+rand()*3.3;
         if(night){
           glow(u,v,r*2.3,'#91ceff58');star(u,v,r*1.35,tint)
         }else if(season===2){
           c.save();c.translate(u,v);c.rotate(rand()*Math.PI);
           disc(0,1,r*.75,'#86501c44',1.9);disc(0,0,r*.72,tint,1.8);c.restore()
         }else flower(u,v,r,tint);
       }
     }
   }
   // Blue thread from the very first letter, with stitched flags and a
   // tiny wax-sealed envelope hanging between each pair of bridge posts.
   function garland(mid,top,w,size){
     c.save();c.translate(mid,top);c.scale(size,size);w/=size;
     for(const x of [-w,w]){
       disc(x,83,19,'#52341863',.36);
       c.fillStyle=night?'#5f5182':'#a65a38';c.fillRect(x-5,-4,10,89);
       c.fillStyle='#ffc886';c.fillRect(x-3,3,3,80);
       glow(x,-3,night?68:30,'#fff3acb1');
       disc(x,-3,11,shade(-12,20,'#fff9db','#ffe368','#f78d24'));
       disc(x-4,-6,3,'#fff');
     }
     c.beginPath();c.moveTo(-w,6);c.quadraticCurveTo(0,75,w,6);
     c.strokeStyle='#4d446b';c.lineWidth=4;c.stroke();
     c.strokeStyle='#91e7ff';c.lineWidth=2.3;c.stroke();
     for(let k=-4;k<=4;k++){
       const t=k/5;
       c.save();c.translate(w*t,40.5-34.5*t*t);c.rotate(Math.atan(-69*t/w));
       if(!k){
         c.fillStyle='#e6a059';c.fillRect(-23,4,46,31);
         c.fillStyle='#fffbe5';c.fillRect(-23,2,46,30);
         c.beginPath();c.moveTo(-23,3);c.lineTo(0,18);c.lineTo(23,3);
         c.strokeStyle='#e2b373';c.lineWidth=2;c.stroke();
         c.fillStyle='#ff5070';c.beginPath();c.moveTo(0,24);c.bezierCurveTo(-20,8,-4,6,0,13);c.bezierCurveTo(4,6,20,8,0,24);c.fill();
       }else{
         const col=fabric[(k+4)%4];
         c.beginPath();c.moveTo(-14,0);c.lineTo(14,0);c.lineTo(0,29);c.closePath();
         c.fillStyle=col;c.fill();c.strokeStyle='#fff7cb';c.lineWidth=1.7;c.stroke();
         if(k%2===0)star(0,10,6,'#fffed1',5);else disc(0,10,4,'#fff8ce');
       }
       c.restore();
     }
     c.restore();
   }
   // Every new milestone lights another little part of a neighbourhood.
   // Tie the flags to the lanterns on the back rail of each bridge.
   for(const b of plan.bridges){
     const north=b.y<50;
     if(tier<(north?1:3))continue;
     const [a,z]=plan.bank(b.y)[b.side];
     const mid=(a+z)*10,half=(z-a)*10+34,size=half/180;
     const top=(b.y-b.h)*10-34-83*size;
     garland(mid,top,half,size);
     if(tier>=(north?4:6))for(const x of [mid-half,mid+half])candle(x,top-5,size,accent);
   }
   // Reflected stars and floating lanterns follow each winding channel,
   // including shallow bends. Leave the spaces below the bridges clear.
   for(const side of ['w','e']){
     for(let j=0;j<34;j++){
       const y=11+j*2.4+rand()*1.8;
       if(plan.bridges.some(b=>side===b.side&&Math.abs(y-b.y)<b.h+4.5))continue;
       if(plan.props.some(p=>p.kind==='jetty'&&Math.abs(p.y-3-y)<5&&(p.x<plaza.x?'w':'e')===side))continue;
       const [lo,hi]=plan.bank(y)[side],w=20*(hi-lo);
       if(w<32)continue;
       const x=(lo+hi)*10+(rand()-.5)*(w-27)*.58,h=y*10;
       disc(x,h,4+rand()*9,night?'#91d7ff9c':'#fffbe280',.13);
       if(j%3===1)star(x,h,3+rand()*4,'#ffffee');
       if(tier<2||j%6!==2||w<52)continue;
       c.save();c.translate(x,h);c.scale(.57,.57);
       for(let k=0;k<3;k++)disc(0,7+k*7,24-5*k,'#ffe697bc',.14);
       glow(0,0,64,'#ffe485bf',.42);
       for(let q=-1;q<=1;q++){
         c.save();c.rotate(.74*q);
         disc(0,-13,10,colors[(j+2)%5],1.32);
         disc(0,-10,8,'#fff4ba',1.2);c.restore();
       }
       glow(0,-17,48,'#ffcd659c');disc(0,-16,5,'#fffdeb',1.6);
       c.restore();
     }
   }
   if(tier>=7)for(let i=0;i<12;i++){
     const a=tau*i/12,x=cx+96*Math.cos(a),y=cy+77*Math.sin(a);
     glow(x,y,15,'#fff9a485');star(x,y,5,'#fffbe2',5)
   }
   if(tier===8){
     c.save();c.translate(cx,cy);c.scale(.49,.395);
     glow(0,0,135,'#fff3a8bb');
     star(0,3,57,'#b7771b',5);star(0,0,56,'#fffdec',5);
     star(0,0,49,'#ffa61d',5);star(0,-3,43,'#ffe449',5);
     for(const dx of [-12,12]){disc(dx,2,3.4,'#753812',1.46);disc(dx*1.6,10,4,'#ec8171',.65)}
     c.beginPath();c.arc(0,6,5,.12*Math.PI,.88*Math.PI);c.lineWidth=2.7;c.strokeStyle='#753812';c.stroke();
     c.restore()
   }
 }
 // Every star stays on an unlocked path. Do not move the first one away
 // from the player's field of view before they have learned to collect it.
 const wishes=[
   [52.6,57.1,'두레박 광장 동쪽'],[46,39,'종탑 우체길 서쪽'],[57.6,72.6,'빵 냄새 골목 끝'],
   [34.6,68.2,'꽃그늘 정자 앞'],[55,38.5,'종탑 우체길 동쪽'],[31.3,36,'서쪽 윗다리 앞'],
   [51.7,68.9,'빵 냄새 골목'],[68.6,64,'동쪽 아랫다리 앞']
 ];
 function findWish(S){
   const turn=S.festival?.turn;
   if(turn==null||S.wishStarTick>=turn)return null;
   const first=S.wishStarTick==null?0:turn%wishes.length;
   for(let j=0;j<wishes.length;j++){
     const [u,v,where]=wishes[(first+j)%wishes.length];
     const {x,y}=at(u,v);
     if(globalThis.HavenHero?.walkable?.(x,y,S.level)===false)continue;
     const stops=globalThis.TownPlan?.stops;
     const label=stops?where.replace('두레박 광장',stops[0].name).replace('종탑 우체길',stops[1].name)
       .replace('꽃그늘 정자',stops[2].name).replace('빵 냄새 골목',stops[3].name):where;
     return {x,y,where:label}
   }
   return null
 }
 function create({S,img,save,toast,celebrate,render,flyGains}){
   const map=document.getElementById('map'),area=document.getElementById('mapArea');
   const sky=document.createElement('div'),trim=document.createElement('canvas'),wish=document.createElement('div');
   wish.hidden=true;
   sky.id='seasonSky';trim.id='seasonTrim';wish.id='seasonWish';
   trim.width=2000;trim.height=1000;
   for(const el of [sky,trim,wish])el.setAttribute('aria-hidden','true');
   map.append(wish);area.append(sky);
   sky.innerHTML=Array.from({length:12},(_,i)=>
     '<i style="left:'+((i*41+7)%104-3)+'%;top:'+((i*23+4)%96)+'%;--fall:'+(7+i%7)+'s;--delay:-'+(i*3.77).toFixed(2)+'s;--size:'+(5+i%6)+'px"></i>').join('');
   // Wings are CSS layers on the map, behind the walkers. No work is
   // scheduled in the movement loop and no animation changes hit testing.
   const meadow=document.createElement('div');
   meadow.id='meadow';meadow.setAttribute('aria-hidden','true');map.querySelector('#land').after(meadow);
   function flight(night){
     const perches=night?[[9,19],[18,57],[30,24],[35,73],[40,53],[42,22],[46,78],[48,33],[52,16],[54,43],[58,68],[62,25],[66,49],[69,81],[81,31],[92,79]]:
       [[11,31],[34,71],[44,30],[51,57],[58,48],[63,79],[85,44]];
     meadow.innerHTML=perches.map(([x,y])=>at(x,y)).map(({x,y},i)=>
       '<i class="'+(night?'nightSpark':'meadowWing')+'" style="left:'+x+'%;top:'+y+'%;--drift:'+(8+i%6)+'s;--delay:-'+(i*2.93).toFixed(2)+'s;--wing:'+['#ff70a1','#4dccff','#ffbd26'][i%3]+'"></i>').join('');
   }
   let scene=-1,level=-1,chapter=-1,stamp=-1,target=null;
   let partyTimer,hintTimer;
   function beforeTravel(){
     clearTimeout(partyTimer);clearTimeout(hintTimer);
     for(const a of sky.getAnimations?.()||[])a.cancel();
     scene=chapter=stamp=-1;target=null;
     sky.hidden=trim.hidden=wish.hidden=true;HavenGround.dress(null);
     delete map.dataset.season;
   }
   function paint(view){
     const page=currentPage(),changed=chapter!==page;
     if((changed||!view)&&scene!==-1)beforeTravel();
     const {season=-1,tier=0,turn}=view||{};
     if(changed||(scene===3)!==(season===3))flight(season===3);
     chapter=page;
     sky.hidden=trim.hidden=!view;
     if(!view)return;
     if(scene!==season||level!==tier||changed){
       map.dataset.season=sky.dataset.season=String(season);
       scene=season;level=tier;
       decorate(trim,scene,level,chapter);HavenGround.dress(trim);
     }
     if(stamp===turn)return;
     clearTimeout(hintTimer);stamp=turn;
     target=findWish(S);
     wish.hidden=!target;
     if(!target)return;
     const {x,y}=target;
     wish.style.cssText='left:'+x+'%;top:'+y+'%;z-index:'+Math.round(y*10-2);
     wish.innerHTML='<i>'+img('goods4')+'</i>'+(S.wishStarTick==null?'<b>내게 걸어와!</b>':'');
     const hint=wish.querySelector('b');
     if(hint)hintTimer=setTimeout(()=>hint.remove(),10500);
   }
   function tick(x,y){
     if(!target||chapter!==currentPage()||Math.hypot((target.x-x)*2,target.y-y)>3.8)return;
     target=null;S.wishStarTick=stamp;
     const gift=HavenData.RES.find(r=>r.id===seasons[scene].gift),n=3+Math.floor(level/4);
     S.res[gift.id]=(S.res[gift.id]||0)+n;save();
     const b=wish.getBoundingClientRect();
     flyGains?.({[gift.id]:n},wish);
     wish.hidden=true;render();
     celebrate(b.left+b.width/2,b.top+b.height/2,42);
     toast('소망별이 두고 간 선물 · '+gift.name+' +'+n);
   }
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
   return {paint,tick,party,beforeTravel};
 }
 globalThis.HavenScenery={create,findWish};
})();
