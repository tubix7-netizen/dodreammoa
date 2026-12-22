// 용기 숫자탑: Dream climbs towers of grumpy little creatures. Only someone
// with a smaller number can be cheered up, and their courage is added to
// Dream's. Cheered floors slide over and make Dream's own tower taller. The
// order matters: a doubling star is worth most when it is taken last.
// Every stage is solved while it is made, so it can always be finished.
globalThis.PlayTower=(()=>{
 'use strict';
 const HEARTS=3;
 const good=r=>r.t==='add'||r.t==='mul'||r.t==='key';
 // What Dream has after stepping into a room; null when the room wins.
 function meet(n,r,keys){
   if(r.lock&&!keys)return undefined;
   if(r.t==='foe'||r.t==='boss')return n>r.v?n+r.v:null;
   if(r.t==='add')return n+r.v;
   if(r.t==='mul')return n*r.v;
   if(r.t==='sub')return n-r.v>0?n-r.v:null;
   return n
 }
 // Every total a tower can be left with, starting from each total in `from`.
 function outcomes(rooms,from){
   const ends=new Set(),full=(1<<rooms.length)-1,need=rooms.reduce((m,r,i)=>r.t==='sub'?m:m|1<<i,0);
   const seen=new Map([[0,new Set(from)]]);
   const queue=[0];
   while(queue.length){
     const mask=queue.shift(),now=seen.get(mask);if(now.done)continue;now.done=true;
     const keys=rooms.some((r,i)=>r.t==='key'&&mask>>i&1);
     if((mask&need)===need){for(const n of now)ends.add(n)}
     if(mask===full)continue;
     rooms.forEach((r,i)=>{
       if(mask>>i&1)return;
       const to=mask|1<<i,out=seen.get(to)||new Set();
       for(const n of now){const q=meet(n,r,keys);if(q!=null)out.add(q)}
       if(out.size){if(!seen.has(to)){seen.set(to,out);queue.push(to)}}
     });
     queue.sort((a,b)=>bits(a)-bits(b))
   }
   return ends
 }
 const bits=n=>{let k=0;while(n){n&=n-1;k++}return k};
 // Can the stage still be finished from here?
 function hopeful(towers,at,n){
   let now=[n];
   for(let i=at;i<towers.length;i++){
     const left=towers[i].rooms.filter(r=>!r.done);
     // A key already taken opens the locks that are left.
     const keyed=towers[i].rooms.some(r=>r.t==='key'&&r.done);
     now=[...outcomes(keyed?left.map(r=>({...r,lock:false})):left,now)];
     if(!now.length)return false;
     if(now.length>400)now=now.sort((a,b)=>b-a).slice(0,400)
   }
   return true
 }

 function build(level,dice){
   const towers=[],start=dice.int(4,9),tall=Math.min(6,3+Math.floor(level/4)),many=Math.min(4,2+Math.floor((level+2)/8));
   let n=start,who=dice.int(0,7);
   for(let t=0;t<many;t++){
     const count=Math.max(3,Math.min(tall,3+Math.floor(level/3)+(t?dice.int(-1,1):-1))),rooms=[];
     const bossy=t===many-1;
     let star=level>=3&&(t===1||level>=9&&t===2),key=level>=6&&star&&dice()<.6;
     // Walk through the tower once in the best order, and write down what is met.
     for(let i=0;i<count-(star?1:0)-(key?1:0);i++){
       if(i&&dice()<.24&&!rooms.some(r=>r.t==='add')){const v=Math.max(2,Math.round(n*(.15+dice()*.25)));rooms.push({t:'add',v});n+=v;continue}
       const share=level<3?.35+dice()*.4:!t||rooms.length===1?.6+dice()*.35:.2+dice()*.42,v=Math.max(1,Math.min(n-1,Math.round(n*share)));
       rooms.push({t:'foe',v,k:(who+rooms.length*2+t)%5,who:dice()<.4?who++%8:-1});n+=v
     }
     if(key)rooms.push({t:'key',v:0});
     if(star){const v=level>=12&&dice()<.35?3:2;rooms.push({t:'mul',v,lock:key});n*=v}
     if(level>=5&&count<6&&dice()<.55)rooms.push({t:'sub',v:Math.max(2,Math.round(n*.18))});
     towers.push({rooms:dice.mix(rooms),boss:bossy})
   }
   // The one at the top. The higher the stage, the fewer orders are enough.
   let ends=[start];for(const t of towers)ends=[...outcomes(t.rooms,ends)];
   ends.sort((a,b)=>a-b);
   const max=ends[ends.length-1],min=ends[0],ask=level<3?.0:Math.min(.92,.3+level*.03);
   const line=ends[Math.floor((ends.length-1)*ask)];
   const v=level<3||max===min?Math.max(1,Math.round(min*.8)):Math.min(max-1,line);
   towers.push({rooms:[{t:'boss',v,who:who%8}],boss:true,top:true});
   return {level,start,towers,max}
 }

 function model(level,dice){
   const stage=build(level,dice);
   const m={level,stage,towers:stage.towers.map(t=>({...t,rooms:t.rooms.map(r=>({...r,done:false}))})),at:0,n:stage.start,hearts:HEARTS,past:[],saved:0,won:0,events:[],done:null,stuck:false};
   const tower=()=>m.towers[m.at];
   m.tower=tower;
   m.keys=()=>tower().rooms.some(r=>r.t==='key'&&r.done);
   // Only thorns are left: nothing here is worth staying for.
   const through=()=>tower().rooms.every(r=>r.done||r.t==='sub');
   m.enter=i=>{
     const r=tower()?.rooms[i];
     if(m.done||!r||r.done)return null;
     const q=meet(m.n,r,m.keys());
     if(q===undefined){m.events.push({k:'locked',i});return 'locked'}
     if(q===null){
       m.hearts--;m.events.push({k:'bump',i,v:r.v,n:m.n});
       if(!m.hearts)m.done={won:false};
       return 'bump'
     }
     m.past.push({at:m.at,i,n:m.n,saved:m.saved});
     const gain=q-m.n;m.n=q;r.done=true;m.won++;
     if(r.who>=0&&(r.t==='foe'||r.t==='boss'))m.saved++;
     m.events.push({k:r.t,i,gain,v:r.v,n:q,who:r.who});
     if(through()){
       if(m.at===m.towers.length-1)m.done={won:true,stars:Math.max(1,m.hearts)};
       else{m.at++;m.events.push({k:'next',at:m.at})}
     }
     m.stuck=!m.done&&!hopeful(m.towers,m.at,m.n);
     return 'ok'
   };
   m.undo=()=>{
     const p=m.past.pop();if(!p||m.done)return false;
     m.at=p.at;m.n=p.n;m.saved=p.saved;m.towers[p.at].rooms[p.i].done=false;m.won--;
     m.stuck=!hopeful(m.towers,m.at,m.n);m.events.push({k:'undo',at:p.at,i:p.i});return true
   };
   return m
 }

 // ---------------------------------------------------------------- picture
 const RH=94,RW=164,TINT=[['#ffd9e6','#ffb7cf'],['#d9edff','#afd3fb'],['#fff0c4','#ffdc8a'],['#def6cf','#b7e39a'],['#eadfff','#cfb9fb'],['#ffe3cf','#ffc49c']];
 const short=n=>n>=1e6?(n/1e4).toFixed(0)+'만':String(n);

 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,shade,glow,star,heart,dream,friend,pic}=pen;
   const m=model(level,HavenPlay.dice(level*131+11)),fx=o.sparks(240);
   let t=0,shown=m.n,drag=null,act=null,home=[],cam=0,camTo=0,shift=0,wait=0,banner=null,tip=first?'작은 수의 방으로 끌어요!':'',tipT=first?8:0,big=0;
   const clouds=Array.from({length:7},(_,i)=>({x:Math.random(),y:.06+i*.09,s:.6+Math.random()*.9,v:.004+Math.random()*.008}));
   // How each room is standing now: falling into place after one slides away.
   const view=m.towers.map(q=>q.rooms.map((r,i)=>({y:i*RH,vy:0,x:0,gone:false})));
   home.push({tint:0,y:0});
   const shout=(s,color='#fff',sec=1.5)=>banner={s,color,t:0,sec};
   let z=1,ox=0,ground=0,W=400,H=700;
   function layout(w,h){
     W=w;H=h;const tall=Math.max(4,...m.towers.map(q=>q.rooms.length));
     const flat=h<480&&w>h; // a phone on its side gives every pixel of height to the tower
     z=Math.min(w/400,flat?(h-96)/(tall*RH+64):(h-190)/(tall*RH+80),1.5);ox=w/2;ground=h-(flat?30:Math.max(70,h*.1))
   }
   // World: Dream's tower at x=-98, the towers at 98, 98+260, ...
   const TX=i=>98+i*300,HX=()=>-98+m0*300;let m0=0;
   const X=x=>ox+(x-cam)*z,Y=y=>ground-y*z;
   const roomAt=(x,y)=>{
     if(act)return -1;const rooms=m.tower().rooms;
     return rooms.findIndex((r,i)=>{if(r.done)return false;const v=view[m.at][i],big=r.t==='boss'?2:1;return Math.abs((x-ox)/z+cam-TX(m.at))<RW*.6&&(ground-y)/z>v.y-6&&(ground-y)/z<v.y+RH*big+6})
   };
   const homeY=()=>(home.length-1)*0+lift;let lift=0;

   function go(i){
     const r=m.tower().rooms[i],at=m.at,from={x:HX(),y:4},to={x:TX(at)-34,y:view[at][i].y+8};
     const before=m.n,res=m.enter(i);if(!res)return;
     const ev=m.events.splice(0);
     if(res==='locked'){sound('invalid');fx.say(TX(at),view[at][i].y,'열쇠가 필요해요',20);wobble=[at,i,.4];return}
     sound('jump');act={t:0,i,at,r,res,ev,from,to,before,hit:false}
   }
   let wobble=null;
   function impact(){
     const {at,i,r,res,ev}=act,x=TX(at),y=-(view[at][i].y+40),v=view[at][i];
     if(res==='bump'){
       sound('invalid');o.shake(14);fx.burst(x,y,12,{kind:'star',color:['#ffd84a','#fff'],r:8,speed:190});fx.say(x,y-40,'으악!',30,'#fff','#b03050');act.back=true;
       if(m.hearts)say2('숫자가 더 커야 이겨요!');return
     }
     const main=ev[0],color=main.k==='mul'?['#ffd84a','#fff3b0','#ff9cc0']:main.k==='sub'?['#b9a3d0','#8d76ad']:['#ffd84a','#fff','#ff9cc0','#9ad0ff'];
     o.shake(main.k==='boss'?22:main.k==='foe'?9:4);
     fx.burst(x,y,main.k==='boss'?70:22,{kind:main.k==='sub'?'dot':'star',color,r:main.k==='boss'?12:8,speed:main.k==='boss'?380:230,up:70});
     fx.add({kind:'ring',x,y,r:main.k==='boss'?190:92,color:'#fff3b0',life:.5});
     if(main.k==='mul'){sound('power');sound('twinkle');o.flash(.3);fx.say(x,y-46,'×'+r.v+'!',44,'#ffe14a','#c04a20')}
     else if(main.k==='sub'){sound('snip');fx.say(x,y-46,'-'+r.v,34,'#d9c6f2','#54407a')}
     else if(main.k==='key'){sound('gift');fx.say(x,y-46,'찰칵!',30,'#ffe58a')}
     else if(main.k==='boss'){sound('ignite');sound('curtain');sound('cheer');o.hold(.45);o.flash(.5);fx.say(x,y-60,'+'+short(main.gain),50,'#ffe14a','#c04a20')}
     else{sound(main.k==='add'?'collect':'beat',main.k==='add'?4:3);sound('pop',Math.min(8,m.won));fx.say(x,y-46,'+'+short(main.gain),30+Math.min(16,m.won),'#fff',main.k==='add'?'#3f8a2c':'#c04a6a')}
     if(r.who>=0&&main.k!=='add'){fx.burst(x,y-10,7,{kind:'heart',color:'#ff7fa0',r:10,speed:120,up:90,g:40});sound('hello')}
     v.happy=t;big=.35
   }
   const nudge=()=>level<9||m.hearts<HEARTS;
   const say2=s=>{tip=s;tipT=3.2};
   function settle(){
     // The cheered floor flies over and slips in under Dream's tower.
     const {at,i,r}=act,v=view[at][i];v.gone=true;
     view[at].forEach((q,k)=>{if(k!==i&&!q.gone&&q.to==null&&q.y>v.y)q.drop=(q.drop||0)+(r.t==='boss'?2:1)*RH});
     if(r.t!=='key'){home.unshift({tint:(at*2+i)%6,y:0,from:{x:TX(at)-HX(),y:v.y},t:0,who:r.who});lift=-RH}
     sound('knock');
     const nx=act.ev.find(e=>e.k==='next');
     if(nx){wait=.35;act.next=nx.at;shout(m.towers[nx.at].top?'심술 대왕!':'다음 탑으로!',m.towers[nx.at].top?'#ff9ab0':'#ffe58a')}
     if(m.done?.won){shout('용기 '+short(m.n)+'!','#ffe14a',4);for(let k=0;k<4;k++)setTimeout(()=>{fx.burst(HX()+(Math.random()-.5)*220,-280-Math.random()*200,34,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff'],r:9,speed:260})},k*260)}
     else if(m.stuck&&nudge())say2('순서를 바꿔 볼까요? 되돌리기!')
   }
   function tick(dt){
     t+=dt;fx.tick(dt);tipT=Math.max(0,tipT-dt);big=Math.max(0,big-dt);
     if(banner&&(banner.t+=dt)>banner.sec)banner=null;
     if(wobble&&(wobble[2]-=dt)<=0)wobble=null;
     shown+=(m.n-shown)*Math.min(1,dt*9);if(act&&!act.hit)shown=act.before;if(Math.abs(m.n-shown)<.6)shown=act&&!act.hit?act.before:m.n;
     lift+=(0-lift)*Math.min(1,dt*9);
     for(const f of home)if(f.t!=null&&f.t<1)f.t=Math.min(1,f.t+dt*3.4);
     for(const q of view)for(const v of q)if(v.drop>0){v.vy+=1500*dt;const d=Math.min(v.drop,v.vy*dt);v.y-=d;v.drop-=d;if(v.drop<=0){v.drop=0;v.vy=0;o.shake(2)}}
     if(act){
       act.t+=dt;
       if(!act.hit&&act.t>=.34){act.hit=true;act.t=0;impact()}
       else if(act.hit&&!act.set&&act.t>=(act.res==='bump'?.45:.36)){act.set=true;act.t=0;if(act.res==='ok')settle()}
       else if(act.set&&act.t>=.26){
         if(act.next!=null){if((wait-=dt)<=0){m0=act.next;act=null}}
         else act=null
       }
     }
     camTo=m0*300;cam+=(camTo-cam)*Math.min(1,dt*4.2)
   }
   function down(x,y){
     if(act||m.done)return;
     const hx=X(HX()),hy=Y(40);
     drag={x,y,grab:Math.abs(x-hx)<RW*z*.62&&y<Y(-20)&&y>Y(RH+40),over:roomAt(x,y),x0:x,y0:y}
   }
   function move(x,y){if(drag){drag.x=x;drag.y=y;if(Math.hypot(x-drag.x0,y-drag.y0)>9)drag.moved=true;drag.over=roomAt(x,y)}}
   function up(x,y){if(!drag)return;const i=roomAt(x,y),ok=drag.grab||!drag.moved;drag=null;if(ok&&i>=0)go(i)}

   // ---- drawing, room by room
   function brick(c,x,y,w,h,tint,done){
     const [a,b]=TINT[tint%6],g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);
     round(c,x,y,w,h,12);c.fillStyle=g;c.fill();c.save();c.clip();
     c.strokeStyle='#ffffff70';c.lineWidth=2;for(let r=0;r<4;r++){const yy=y+10+r*22;c.beginPath();c.moveTo(x,yy);c.lineTo(x+w,yy);c.stroke();for(let k=0;k<4;k++){const xx=x+(k+(r%2?.5:0))*w/3.4;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,yy+22);c.stroke()}}
     // a round window with sky in it
     c.fillStyle='#ffffffb8';c.beginPath();c.arc(x+w*.5,y+34,21,0,TAU);c.fill();c.fillStyle='#bfe6ff';c.beginPath();c.arc(x+w*.5,y+34,16,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(x+w*.5-16,y+34);c.lineTo(x+w*.5+16,y+34);c.moveTo(x+w*.5,y+18);c.lineTo(x+w*.5,y+50);c.stroke();
     c.fillStyle='#c98a55';c.fillRect(x,y+h-13,w,13);c.fillStyle='#e8b27a';c.fillRect(x,y+h-13,w,5);c.restore();
     c.lineWidth=4;c.strokeStyle='#a86a3c';round(c,x,y,w,h,12);c.stroke()
   }
   function roof(c,x,y,w,color='#ff8fae'){
     c.fillStyle=color;c.strokeStyle='#a8485f';c.lineWidth=4;c.lineJoin='round';c.beginPath();c.moveTo(x-w/2-13,y+3);c.quadraticCurveTo(x-w*.2,y-22,x,y-62);c.quadraticCurveTo(x+w*.2,y-22,x+w/2+13,y+3);c.closePath();c.fill();c.stroke();
     c.fillStyle='#ffffff4d';for(let i=-2;i<=2;i++){c.beginPath();c.arc(x+i*w*.2,y-6,w*.09,0,Math.PI);c.fill()}
     const f=Math.sin(t*5)*5;c.strokeStyle='#8a5a34';c.lineWidth=4;c.beginPath();c.moveTo(x,y-60);c.lineTo(x,y-92);c.stroke();c.fillStyle='#ffd23c';c.beginPath();c.moveTo(x,y-92);c.quadraticCurveTo(x+14,y-96+f,x+30,y-84+f*.4);c.quadraticCurveTo(x+14,y-80+f*.6,x,y-72);c.fill()
   }
   // Five grumps, one body plan: a puffy cloud, a burr, a stone, a mushroom, a sock of night.
   function grump(c,x,y,k,s,mood,seed=0){
     const COL=[['#a9b6d8','#7484b4'],['#a7d07a','#6b9c45'],['#c5b8a6','#8f7f6c'],['#ff9d8a','#d85a5a'],['#b79be8','#7a5cc0'],['#7f6bb8','#43307c']][k],bob=Math.sin(t*4+seed)*2.4;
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
     c.font='700 '+size+'px '+pen.FONT;const w=Math.max(42,c.measureText(s).width+20);
     const col={foe:['#ff7d94','#d63c5e'],boss:['#9b6fe0','#5c34a8'],add:['#8fdc62','#4aa52b'],mul:['#ffcf3f','#f09a1a'],sub:['#a893c4','#6f5792'],me:['#5bb8ff','#2c7fd6']}[kind];
     const g=c.createLinearGradient(0,y-size*.7,0,y+size*.7);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);
     round(c,x-w/2,y-size*.72,w,size*1.44,size*.72);c.fillStyle='#fff';c.save();c.shadowColor='#0004';c.shadowBlur=5;c.shadowOffsetY=2;c.fill();c.restore();round(c,x-w/2+3,y-size*.72+3,w-6,size*1.44-6,size*.62);c.fillStyle=g;c.fill();text(c,s,x,y+1,size,'#fff',col[1],.16)
   }
   function room(c,r,v,i,at){
     const boss=r.t==='boss',h=boss?RH*2:RH,x=TX(at)-RW/2+(wobble&&wobble[0]===at&&wobble[1]===i?Math.sin(t*60)*4:0),y=-v.y-h,hot=drag&&at===m.at&&drag.over===i&&!r.done;
     brick(c,x,y,RW,h,at*2+i);
     if(hot){c.lineWidth=6;c.strokeStyle='#fff';round(c,x-2,y-2,RW+4,h+4,14);c.stroke();c.lineWidth=3;c.strokeStyle='#ffb52e';c.stroke()}
     const cx=TX(at)+28,base=-v.y-13,joy=v.happy&&t-v.happy;
     if(r.lock&&!m.keys()&&!r.done&&at===m.at){c.fillStyle='#5b3a2a88';round(c,x+4,y+4,RW-8,h-17,9);c.fill();c.fillStyle='#ffc93c';c.strokeStyle='#a86a12';c.lineWidth=3;round(c,cx-52,y+36,38,32,8);c.fill();c.stroke();c.lineWidth=6;c.strokeStyle='#dfe5ef';c.beginPath();c.arc(cx-33,y+36,12,Math.PI,0);c.stroke();c.fillStyle='#8a4a10';c.beginPath();c.arc(cx-33,y+50,4.5,0,TAU);c.fill();tag(c,cx+18,y+50,'×'+r.v,'mul',22);return}
     if(r.t==='foe'){
       if(r.who>=0&&joy)friend(c,r.who,cx,base-(joy?Math.abs(Math.sin(joy*12))*14:0),62,{step:joy*8,flip:true});
       else grump(c,cx,base-(joy?joy*60:0),r.k,1.02,joy,i*2);
       if(!joy)tag(c,cx,y+17,short(r.v),'foe',24)
     }else if(boss){
       const hop=joy?0:Math.sin(t*3)*4;
       if(!joy){friend(c,r.who,TX(at)-46,base,58);c.strokeStyle='#8794ad';c.lineWidth=4;for(let k=0;k<5;k++){c.beginPath();c.moveTo(TX(at)-72+k*13,base-66);c.lineTo(TX(at)-72+k*13,base);c.stroke()}c.lineWidth=6;c.beginPath();c.moveTo(TX(at)-76,base-66);c.lineTo(TX(at)-16,base-66);c.stroke();grump(c,TX(at)+24,base+hop,5,2,false,1);tag(c,TX(at)+18,y+24,short(r.v),'boss',34)}
       else{friend(c,r.who,TX(at)-40,base-Math.abs(Math.sin(joy*10))*22,76,{step:joy*9});grump(c,TX(at)+30,base-joy*20,5,1.5,true,1)}
     }else if(!joy){
       const bob=Math.sin(t*3+i)*3;
       if(r.t==='add'){pic(c,'boon0',cx,base-31+bob,56);tag(c,cx,y+17,'+'+short(r.v),'add',23)}
       else if(r.t==='mul'){glow(c,cx,base-32,46,'rgba(255,225,110,.8)');star(c,cx,base-32+bob,25,'#ffd84a','#ec9a16',Math.sin(t*2)*.2);tag(c,cx,y+17,'×'+r.v,'mul',26)}
       else if(r.t==='key'){c.save();c.translate(cx,base-28+bob);c.rotate(-.5);c.strokeStyle='#c98a14';c.lineWidth=11;c.beginPath();c.arc(-12,0,9,0,TAU);c.moveTo(-3,0);c.lineTo(22,0);c.moveTo(15,0);c.lineTo(15,9);c.stroke();c.strokeStyle='#ffd84a';c.lineWidth=6;c.beginPath();c.arc(-12,0,9,0,TAU);c.moveTo(-3,0);c.lineTo(22,0);c.moveTo(15,0);c.lineTo(15,8);c.stroke();c.restore()}
       else if(r.t==='sub'){c.strokeStyle='#6f5792';c.lineWidth=5;c.lineCap='round';for(let k=0;k<4;k++){c.beginPath();c.moveTo(cx-34+k*17,base);c.quadraticCurveTo(cx-44+k*20,base-24,cx-26+k*17,base-36);c.stroke();c.fillStyle='#a893c4';for(let q=0;q<2;q++){c.beginPath();c.moveTo(cx-36+k*17,base-12-q*12);c.lineTo(cx-46+k*17,base-18-q*12);c.lineTo(cx-35+k*17,base-20-q*12);c.fill()}}tag(c,cx,y+17,'-'+short(r.v),'sub',23)}
     }
   }
   function draw(c,w,h){
     layout(w,h);
     let g=c.createLinearGradient(0,0,0,h);const top=m.towers[m.at]?.top;g.addColorStop(0,top?'#7c6fd6':'#62b8f5');g.addColorStop(.6,top?'#e6a6d8':'#bfe8ff');g.addColorStop(1,'#fff2cf');c.fillStyle=g;c.fillRect(0,0,w,h);
     c.save();c.translate(w*.78-cam*.04,h*.2);c.rotate(t*.05);c.fillStyle='#ffffff30';for(let i=0;i<12;i++){c.rotate(TAU/12);c.beginPath();c.moveTo(0,0);c.lineTo(h*.9,-h*.09);c.lineTo(h*.9,h*.09);c.fill()}c.restore();
     c.fillStyle='#ffffffd0';for(const q of clouds){q.x+=q.v*.016;if(q.x>1.25)q.x=-.25;const x=q.x*w-cam*.1*q.s%w,y=q.y*h,s=30*q.s;c.beginPath();c.arc(x,y,s,0,TAU);c.arc(x+s*1.1,y+s*.2,s*.8,0,TAU);c.arc(x-s*1.1,y+s*.25,s*.7,0,TAU);c.fill()}
     for(const [k,col,par,amp] of[[0,'#a7dca0',.25,54],[1,'#7fcb77',.5,34]]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=14)c.lineTo(x,ground-26+k*26-amp*(.5+.5*Math.sin((x+cam*par*z)/(74+k*30)+k*2)));c.lineTo(w,h);c.fill()}
     c.save();c.translate(ox,ground);c.scale(z,z);c.translate(-cam,0);
     const x0=cam-w/z/2-10;c.fillStyle='#8fd45a';c.fillRect(x0,-2,w/z+20,400);c.fillStyle='#b6ea7c';c.fillRect(x0,-2,w/z+20,9);
     for(let k=Math.floor(x0/46);k<(x0+w/z)/46+1;k++){const a=k*46,q=(k*7919%5+5)%5;for(let e=0;e<5;e++){c.fillStyle=['#fff','#ff9cc0','#ffe06a','#fff','#c9a6ff'][q];c.beginPath();c.arc(a+Math.cos(e*1.257)*5,26+q*9+Math.sin(e*1.257)*5,3.6,0,TAU);c.fill()}c.fillStyle='#ffb52e';c.beginPath();c.arc(a,26+q*9,3,0,TAU);c.fill()}
     // the towers, with what is still standing
     m.towers.forEach((q,at)=>{
       if(Math.abs(at-m0)>1.6)return;
       let peak=0,any=false;q.rooms.forEach((r,i)=>{const v=view[at][i];if(v.gone)return;any=true;peak=Math.max(peak,v.y+(r.t==='boss'?2:1)*RH)});
       if(!any)return;shade(c,TX(at),3,RW*.62,13,.18);
       q.rooms.forEach((r,i)=>{if(!view[at][i].gone)room(c,r,view[at][i],i,at)});
       roof(c,TX(at),-peak,RW,q.top?'#a184ea':'#ff8fae')
     });
     // Dream's tower: the floor being stood on is always at the bottom.
     const hx=HX();shade(c,hx,3,RW*.62,13,.18);
     const seen=Math.min(home.length,Math.max(3,Math.floor((H-210)/z/RH)));
     for(let i=seen-1;i>=0;i--){
       const f=home[i],e=f.t==null?1:1-(1-f.t)**3,x=hx-RW/2+(f.from?f.from.x*(1-e):0),y=i*RH+(i?lift:0)+(f.from?(f.from.y)*(1-e)+Math.sin(e*Math.PI)*40:0);
       brick(c,x,-y-RH,RW,RH,f.tint);
       if(i&&f.who>=0)friend(c,f.who,x+RW/2+Math.sin(t*1.6+i)*22,-y-13-Math.abs(Math.sin(t*5+i))*7,54,{step:t*6,flip:Math.cos(t*1.6+i)<0});
       else if(i){pic(c,['deco0','deco2','goods1','deco1'][i%4],x+RW/2,-y-36,44)}
     }
     roof(c,hx,-(seen*RH+Math.min(0,lift)),RW,'#6cc7f2');
     // Dream: standing at home, being dragged, hopping over, or bounced back
     let x=hx-6,y=-13,pose='rest',dir=1,hopStep=t*7;
     if(act&&!act.set){
       if(!act.hit){const k=act.t/.34;x=hx+(TX(act.at)-40-hx)*k;y=-13-act.to.y*k-Math.sin(k*Math.PI)*70;pose='';hopStep=k*9}
       else{x=TX(act.at)-40+(act.res==='bump'?0:Math.sin(Math.min(1,act.t*9)*Math.PI)*20);y=-act.to.y-5;pose=act.res==='bump'?'':'hello';hopStep=act.t*22}
     }else if(act&&act.res==='bump'){const k=Math.min(1,act.t/.26);x=TX(act.at)-40+(hx-TX(act.at)+34)*k;y=-(act.to.y+5)*(1-k)-13*k-Math.sin(k*Math.PI)*60;dir=-1;pose='';}
     else if(act){const k=Math.min(1,act.t/.26);x=TX(act.at)-40+(hx-TX(act.at)+34)*k;y=-(act.to.y+5)*(1-k)-13*k-Math.sin(k*Math.PI)*40;dir=-1;pose=''}
     else if(drag?.grab&&drag.moved){x=(drag.x-ox)/z+cam;y=(drag.y-ground)/z+36;pose='';hopStep=t*12;
       c.setLineDash([3,13]);c.lineCap='round';c.lineWidth=7;c.strokeStyle='#fff';c.beginPath();c.moveTo(hx,-46);c.quadraticCurveTo((hx+x)/2,Math.min(-46,y)-70,x,y-40);c.stroke();c.setLineDash([])}
     else shade(c,x,-12,26,7,.2);
     dream(c,x,y,112,{dx:dir,dy:.15,step:hopStep,pose});
     tag(c,x,y-112-(big>0?6:0),short(Math.round(shown)),'me',28+big*26);
     c.save();fx.draw(c);c.restore();c.restore();
     if(first&&!m.won&&!act&&!drag){const k=t*.55%1,a=X(hx),b=X(TX(0)),i=m.tower().rooms.reduce((q,r,j,l)=>r.t==='foe'&&r.v<l[q].v?j:q,m.tower().rooms.findIndex(r=>r.t==='foe')),by=Y(view[0][i].y+40);c.globalAlpha=Math.min(1,(1-k)*3);c.fillStyle='#fff';c.strokeStyle='#5b2c0c';c.lineWidth=3;const px=a+(b-a)*k,py=Y(30)+(by-Y(30))*k;c.beginPath();c.arc(px,py,14,0,TAU);c.fill();c.stroke();c.globalAlpha=1}
     if(banner){const k=Math.min(1,banner.t*5),q=banner.t>banner.sec-.3?(banner.sec-banner.t)/.3:1;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,h*.2,Math.min(46,w*.11)*(k<1?.5+k*.65:1),banner.color,'#6a3414',.2);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h-s*1.7;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   function press(a){
     if(a!=='undo'||act)return;
     const p=m.past[m.past.length-1];if(!m.undo())return;m.events.length=0;
     sound('swish');shown=m.n;m0=m.at;
     const r=m.towers[p.at].rooms[p.i];if(r.t!=='key')home.shift();lift=0;
     // Rebuild how that tower stands: whatever is not cheered, in its old order.
     let y=0;m.towers[p.at].rooms.forEach((q,i)=>{const v=view[p.at][i];v.gone=q.done;v.happy=0;v.drop=0;v.vy=0;if(!q.done){v.y=y;y+=(q.t==='boss'?2:1)*RH}})
   }
   // Where a room (or Dream, for -1) stands on the screen.
   const where=i=>i<0?[X(HX()),Y(40)]:[X(TX(m.at)),Y(view[m.at][i].y+44)];
   return {model:m,tick,draw,down,move,up,press,where,cancel(){drag=null},
     get over(){return m.done&&!act&&{...m.done,wait:m.done.won?1300:600,title:m.done.won?'용기 '+short(m.n)+'!':'다시 올라 봐요',line:m.done.won?(m.saved?'친구 '+m.saved+'명을 구했어요':''):'작은 수부터 차근차근',pic:'worried'}},
     hud:()=>'<span class="plHearts">'+Array.from({length:HEARTS},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">♥</i>').join('')+'</span><span class="plSave">탑 '+Math.min(m.at+1,m.towers.length)+' / '+m.towers.length+'</span><button data-play="undo" class="plUndo'+(m.stuck&&nudge()?' ping':'')+'"'+(m.past.length&&!m.done?'':' disabled')+'>↩ 되돌리기</button>'}
 }
 return Object.freeze({HEARTS,meet,outcomes,hopeful,build,model,create})
})();
