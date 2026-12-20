// 별똥별 소풍. A short, replayable flight. Only finished flights pay into the village.
(() => {
 'use strict';
 const courses=[
  {name:'살구빛 아침',sky:['#208bd8','#7adedf','#fff2ae','#ffa17e'],cloud:'#ffa998',groups:10,gap:1.9,travel:2.3,cuts:[320,515,740],line:'별사탕을 따라 열기구를 움직여요!'},
  {name:'라일락 노을',sky:['#473691','#a978e9','#ffafb9','#fff0a2'],cloud:'#d677bf',groups:14,gap:1.62,travel:1.95,cuts:[430,780,1100],line:'두 갈래 구름 사이로 쏙! 사과도 챙겨요.'},
  {name:'은하수 정원',sky:['#130e50','#2b3994','#5c55d5','#ff99ca'],cloud:'#564498',groups:18,gap:1.39,travel:1.65,cuts:[620,1010,1420],line:'굽이치는 별길을 따라 끝까지 날아요!'}
 ];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const stars=(c,n)=>c.cuts.filter(v=>n>=v).length;
 const badges=n=>'<span class="sfStars" aria-label="별 '+n+'개">'+'★'.repeat(n)+'<i>'+'☆'.repeat(3-n)+'</i></span>';
 const elapsed=c=>2.7+(c.groups-1)*c.gap+1.75;
 const tau=2*Math.PI;
 // Design in arrival times, not pixels. A resize or rotation never rearranges the course.
 function trail(level){
   const c=courses[level],items=[],groups=[];
   const side=Math.random()<.5?1:-1;
   const lane=k=>.5+k*.19*side;
   const add=(type,k,t,pack)=>{
     const o={type,x:lane(k),t,pack};items.push(o);return o;
   };
   const path=[0,-1,1,2,0,-2,-1,1,-1,0,2,0,-2,1,0,-1,2,-1];
   for(let n=0;n<c.groups;n++){
     const t=2.7+n*c.gap,k=path[n],prev=path[n-1]||0;
     const d=Math.sign(k-prev),end=path[n+1]??0;
     const pack={list:[],caught:0};groups.push(pack);
     // Lines, bends and hooks of three. Every pack is reachable from the previous one.
     const bend=level===2 ? .83 : level===1 ? .67 : n>2 ? .54 : 0;
     const ks=[k-d*bend,k,k+Math.sign(end-k)*bend];
     ks.forEach((x,i)=>pack.list.push(add('star',x,t+i*c.gap*.18,pack)));
     if(n>0){
       const free=[-2,-1,0,1,2].filter(x=>Math.min(...ks.map(v=>Math.abs(v-x)))>=1.25);
       const first=free.splice(Math.floor(Math.random()*free.length),1)[0];
       add('cloud',first,t+.14*c.gap);
       if(free.length&&level&&(level===2||n%2))add('cloud',free.at(-1),t+.32*c.gap);
     }
     // A detour for an apple pays fruit even when the high-score route is missed.
     if(n%2===1)add('apple',clamp((ks[2]+end)/2+(n%4===1?1:-1)*.82,-2,2),t+.7*c.gap);
   }
   return {items,groups};
 }
 function newRun(level){
   const c=courses[level];
   return {c,level,...trail(level),x:.5,target:.5,v:0,t:0,end:elapsed(c),score:0,full:0,chain:0,best:0,
     charge:0,fever:0,apples:0,hit:0,burst:[],words:[],wake:[],nextWake:0,rank:0};
 }
 function burst(s,x,y,color,n,word){
   if(word)s.words.push({x,y,word,life:.83});
   for(let i=0;i<n&&s.burst.length<92;i++){
     const a=i*tau/n,r=35+Math.random()*85;
     s.burst.push({x,y,dx:0,dy:0,vx:Math.cos(a)*r,vy:Math.sin(a)*r-35,color:i%2?color:'#fff8cf',life:.53});
   }
 }
 function step(s,dt,keys){
   s.t+=dt;
   const dir=Number(keys.right)-Number(keys.left);
   if(dir)s.target=clamp(s.target+dt*dir*1.14,.085,.915);
   const dx=s.target-s.x;
   const move=clamp(dx*(1-Math.exp(-dt*18)),-1.42*dt,1.42*dt);
   s.x+=move;s.v+=(move/dt-s.v)*Math.min(1,dt*13);
   if(s.t>=s.nextWake){
     s.wake.unshift(s.x);s.wake.length=Math.min(s.wake.length,16);
     s.nextWake=s.t+.028;
   }
   s.fever=Math.max(0,s.fever-dt);s.hit=Math.max(0,s.hit-dt);
   for(const p of s.burst){p.dx+=p.vx*dt;p.dy+=p.vy*dt;p.vy+=185*dt;p.life-=dt}
   for(const p of s.words)p.life-=dt;
   s.burst=s.burst.filter(p=>p.life>0);s.words=s.words.filter(p=>p.life>0);
   for(const o of s.items){
     if(o.done||o.t-s.t>s.c.travel)continue;
     const age=s.t-o.t;
     const cloud=o.type==='cloud',apple=o.type==='apple';
     const rx=cloud ? .103 : s.fever ? .24 : .112,rt=cloud ? .105 : .138;
     if(age>rt){o.done=true;o.missed=true;if(!cloud&&!apple)s.chain=0;continue}
     if(age < -rt || ((s.x-o.x)/rx)**2+(age/rt)**2>1)continue;
     o.done=true;
     if(cloud){
       if(s.fever)burst(s,o.x,.72,'#5fefff',10,'퐁!');
       else if(!s.hit){
         s.hit=.7;s.chain=0;s.charge=0;
         burst(s,o.x,.76,'#9b91e1',9,'앗, 먹구름!');
       }
       continue;
     }
     let extra=0,label='';
     if(apple){s.apples++;extra=15;label='사과 +1'}
     else{
       s.chain++;s.best=Math.max(s.best,s.chain);
       extra=10;
       if(++o.pack.caught===3){
         s.full++;extra+=20;label='별자리 완성!';
         if(!s.fever&&++s.charge===2){
           s.charge=0;s.fever=2.85;label='반짝 자석 ×2';
           burst(s,.2,.36,'#fc579e',22);
           burst(s,.8,.3,'#69f8ff',22);
         }
       }
     }
     if(s.fever)extra*=2;
     s.score+=extra;
     if(s.rank<s.c.cuts.length&&s.score>=s.c.cuts[s.rank]){
       s.rank++;
       burst(s,.5,.27,'#ffcf27',28,'★ '+s.rank+'개 획득!');
       burst(s,.23,.21,'#72f5ff',16);
       burst(s,.77,.21,'#ff8ac4',16);
     }
     burst(s,o.x,.73,apple?'#ff6767':'#ffb325',label?15:5,label||'+'+extra);
   }
 }
 function circle(g,x,y,r,color){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill();
 }
 function fade(g,y0,y1,colors){
   const p=g.createLinearGradient(0,y0,0,y1);
   colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p;
 }
 function sparkle(g,x,y,r,color){
   g.fillStyle=color;g.beginPath();
   for(let k=0;k<8;k++){
     const a=k*Math.PI/4,d=k%2?r*.27:r;
     g.lineTo(x+Math.cos(a)*d*.76,y+Math.sin(a)*d);
   }
   g.closePath();g.fill();
 }
 function puff(g,x,y,r,tint,storm=false){
   g.save();g.translate(x,y);g.scale(r/25,r/25);
   const soft=fade(g,-18,14,storm?['#a6a4c9','#67558d','#453563']:['#fffef8','#fff7f0',tint]);
   g.beginPath();g.arc(-14,0,10,Math.PI/2,Math.PI*1.49);g.arc(-3,-4,14,Math.PI*1.09,Math.PI*1.94);
   g.arc(13,0,11,-1.95,Math.PI/2);g.closePath();g.fillStyle=soft;g.fill();
   if(storm){
     g.lineWidth=1.7;g.strokeStyle='#483175';g.stroke();
     for(const side of [-1,1]){
       circle(g,side*6,0,1.9,'#fff');
       g.strokeStyle='#332147';g.lineWidth=2.7;g.beginPath();g.moveTo(side*9,-6);g.lineTo(side*4,-3);g.stroke();
     }
     g.strokeStyle='#fff';g.lineWidth=1.3;g.beginPath();g.arc(0,6,3,Math.PI*1.1,Math.PI*1.9);g.stroke();
     g.beginPath();g.moveTo(-1,11);g.lineTo(6,11);g.lineTo(1,17);g.lineTo(5,17);g.lineTo(-5,25);g.lineTo(-2,19);g.lineTo(-6,19);
     g.closePath();g.fillStyle='#ffdf55';g.fill();g.stroke();
   }
   g.restore();
 }
 function candy(g,x,y,r,tilt){
   g.save();g.translate(x,y);g.scale(r/16,r/16);g.rotate(tilt);
   circle(g,0,0,22,'#fffac04a');circle(g,0,0,18,'#ffffd97a');
   g.beginPath();g.lineJoin='round';
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5-Math.PI*.5,d=i%2?8.7:14;
     g.lineTo(Math.cos(a)*d,Math.sin(a)*d);
   }
   g.closePath();g.lineWidth=5;g.strokeStyle='#bb5c1e';g.stroke();
   g.lineWidth=3;g.strokeStyle='#fff6a6';g.stroke();
   g.fillStyle=fade(g,-13,13,['#fff990','#ffcf39','#ff9125']);g.fill();
   for(const d of [-1,1]){circle(g,d*3.5,-1,1.45,'#763732');circle(g,d*6,2,1.5,'#ff9564')}
   g.beginPath();g.arc(0,1.2,1.9,0,Math.PI);g.strokeStyle='#874522';g.lineWidth=1;g.stroke();g.restore();
 }
 function paintSky(g,w,h,unit,s,calm){
   const t=calm?0:s.t;
   g.fillStyle=fade(g,0,h,s.c.sky);g.fillRect(0,0,w,h);
   const cx=w*.78,cy=h*.22;
   for(let j=4;j>=1;j--)circle(g,cx,cy,(23+j*12)*unit,'#fff3b215');
   circle(g,cx,cy,28*unit,s.level===2?'#f4f8ff':'#fff3ad');
   circle(g,cx-9*unit,cy-9*unit,8*unit,'#fffffe68');
   for(let k=0;k<56;k++){
     const x=((k*37.7+8)%101)/101*w,y=((k*43.6+t*2.4)%110)/110*h;
     const r=(1.6+Math.sin(t*3+k))*unit;
     if(k%6===1)sparkle(g,x,y,r*2,'#fffbd8ee');
     else circle(g,x,y,r*.65,'#fffad7b8');
   }
   // A distant scalloped horizon, two decks of clouds and drifting rays.
   for(let j=0;j<2;j++){
     g.globalAlpha=.37+j*.24;
     for(let i=-1;i<11;i++){
       const x=((i*14+143-t*(1.4+j))%154+154)%154;
       const r=((i*i+5)%7+8)*.014;
       circle(g,(x-26)*w/100,h*(1-.07*(1-j)),r*h,j?s.c.cloud:'#fff2de');
     }
   }
   for(let k=0;k<12;k++){
     g.globalAlpha=.44+(k%3)*.12;
     const x=(k%2?1:0)*w+(k%2?-1:1)*(21+Math.sin(k*5+t*.4)*33)*unit;
     const y=((k*17.1+t*(2.6+k%3))%125-10)*h*.01;
     puff(g,x,y,(22+k%4*12)*unit,s.c.cloud);
   }
   g.globalAlpha=1;
 }
 function pilot(g,s,w,h,u,assets,calm){
   const x=w*s.x,y=h*.758;
   g.save();g.translate(x,y);
   if(s.fever){
     const disk=g.createRadialGradient(0,0,6,0,0,w*.25);
     disk.addColorStop(0,'#fffcabc9');disk.addColorStop(1,'#fffa9f13');
     circle(g,0,0,w*.25,disk);
     g.lineWidth=2*u;g.strokeStyle='#ffffdbbb';g.beginPath();g.arc(0,0,w*.24,0,tau);g.stroke();
     for(let i=0;i<12;i++){
       const a=i*tau/12+(calm?0:s.t*2);
       sparkle(g,Math.cos(a)*w*.24,Math.sin(a)*w*.24,u*5,'#fffc89');
     }
   }
   if(!calm)g.rotate(s.v*.11+(s.hit ? .07*Math.sin(s.hit*40) : .025*Math.sin(s.t*4)));
   g.scale(u,u);if(!calm)g.translate(0,Math.cos(s.t*4)*2);
   if(s.hit)g.globalAlpha=.77;
   if(assets.balloon.naturalWidth){
     g.drawImage(assets.balloon,-50,-44,100,100);
     if(assets.dream.naturalWidth){
       g.drawImage(assets.dream,-18,19,36,36);
       // Fold the rim of the basket over Dream's feet.
       g.drawImage(assets.balloon,206,466,128,53,-12,42,24,10);
     }
   }else{
     circle(g,0,-10,31,'#ed4d51');circle(g,0,-10,19,'#ffcb51');g.fillStyle='#ad5c2a';g.fillRect(-12,21,24,16);
   }
   g.restore();
 }
 function draw(g,w,h,s,assets,calm){
   const u=Math.min(w/360,h/388),travel=s.c.travel;
   const Y=o=>(.758+(s.t-o.t)*.86/travel)*h;
   paintSky(g,w,h,u,s,calm);
   g.lineWidth=2.6*u;g.lineCap='round';g.setLineDash([3*u,6*u]);
   for(const group of s.groups){
     if(group.list[0].t-s.t>travel||group.list[2].t<s.t-.16)continue;
     g.strokeStyle='#fffce2';g.beginPath();
     for(const o of group.list)if(!o.done)g.lineTo(o.x*w,Y(o));
     g.stroke();
   }
   g.setLineDash([]);
   if(!calm){
     if(s.chain>=6||s.fever){
       ['#f96cab','#ffbd4b','#fff37f','#66ffcc','#a0d8ff'].forEach((color,j)=>{
         g.beginPath();g.lineWidth=4*u;g.strokeStyle=color;g.globalAlpha=.8;
         s.wake.forEach((x,i)=>g.lineTo(x*w+(j-2)*4*u,h*.758+(i*6+44)*u));
         g.stroke();
       });
       g.globalAlpha=1;
     }
     for(let j=1;j<12;j++){
       const d=((s.t*2.5+j*.093)%1);
       sparkle(g,(s.x-s.v*d*.08)*w+Math.sin(j*23)*9*u,h*.758+u*(36+d*64),u*(1-d)*6,j%2?'#ffef89':'#fff7e0');
     }
   }
   pilot(g,s,w,h,u,assets,calm);
   for(const o of s.items){
     const y=Y(o);if((o.done&&!o.missed)||y < -32*u||y>h+34*u)continue;
     if(o.missed)g.globalAlpha=.48;
     const x=o.x*w;
     if(o.type==='star')candy(g,x,y,16*u,calm?0:.15*Math.sin(o.t*16+s.t*4));
     else if(o.type==='cloud')puff(g,x,y,24*u,'',true);
     else if(assets.apple.naturalWidth){circle(g,x,y,20*u,'#fff5db90');g.drawImage(assets.apple,x-18*u,y-18*u,36*u,36*u)}
     else circle(g,x,y,14*u,'#ef352e');
     g.globalAlpha=1;
   }
   if(!calm)for(const p of s.burst){
     g.globalAlpha=Math.min(1,p.life*3);
     sparkle(g,p.x*w+p.dx*u,p.y*h+p.dy*u,p.life*11*u,p.color);
   }
   g.globalAlpha=1;g.textAlign='center';
   g.font='1000 '+Math.max(12,u*16)+'px sans-serif';g.lineJoin='round';
   for(const p of s.words){
     if(calm&&p.word.startsWith('+'))continue;
     const x=clamp(p.x*w,64,w-64),y=h*p.y-u*(48+(calm?18:42*(.83-p.life)));
     g.globalAlpha=Math.min(1,p.life*4);g.fillStyle='#fff7ac';g.strokeStyle='#702c5d';g.lineWidth=4;
     g.strokeText(p.word,x,y);g.fillText(p.word,x,y);
   }
   g.globalAlpha=1;
 }
 function create({S,img,art,save,sheet,render,back,notify}){
   const dlg=document.getElementById('sheet'),calm=matchMedia('(prefers-reduced-motion:reduce)');
   const old=S.flight?.scores;
   const best=S.flight={scores:courses.map((_,i)=>clamp(Math.floor(Number(old?.[i]))||0,0,99999))};
   const rank=i=>stars(courses[i],best.scores[i]);
   const summary=()=>'소풍 별 '+courses.reduce((n,_,i)=>n+rank(i),0)+' / 9';
   const canFly=i=>Number.isInteger(i)&&!!courses[i]&&(!i||rank(i-1)>0);
   let flight=null,assets;
   function warm(){
     if(assets)return;
     const get=name=>{const pic=new Image();pic.src=art(name);return pic};
     assets={balloon:get('festival0'),dream:get('dream'),apple:get('gem-apple')};
   }
   function stop(){
     if(!flight)return;
     cancelAnimationFrame(flight.raf);flight.off();flight=null;
   }
   function controls(main){
     main.addEventListener('click',event=>{
       const b=event.target.closest('[data-sf]');
       if(!main.isConnected||!b||b.disabled)return;
       switch(b.dataset.sf){
         case 'back':stop();back();break;
         case 'list':open();break;
         case 'fly':if(canFly(+b.dataset.course))start(+b.dataset.course);break;
         case 'pause':flight?.pause();break;
         case 'resume':flight?.resume();break;
       }
     });
   }
   function open(){
     stop();warm();
     const rows=courses.map((c,i)=>{
       const ready=canFly(i);
       return '<button data-sf="fly" data-course="'+i+'" class="sfCourse sfC'+i+'"'+(ready?'':' disabled')+'>'+
        '<span class="sfOrb">'+(i+1)+'</span><span><b>'+c.name+'</b><small>'+
        (ready?Math.ceil(elapsed(c))+'초 · '+(best.scores[i]?'최고 '+best.scores[i]+'점':'첫 별 '+c.cuts[0]+'점'):'앞 코스에서 별 1개 모으기')+
        '</small></span>'+badges(rank(i))+(ready?'<em>›</em>':'')+'</button>';
     }).join('');
     sheet('<section class="sfMenu"><h2 id="sheetTitle">별똥별 소풍</h2><div class="sfBanner">'+img('festival0','sfAir')+
       '<div><b>'+summary()+'</b><span>별 셋을 이으면 별자리 완성!<br>두 번 완성하면 반짝 자석이 켜져요.</span></div></div>'+
       '<div class="sfCourses">'+rows+'</div><p>먹구름에 닿으면 연속 기록과 자석 충전이 끊겨요.<br>하늘에서 주운 사과는 마을로 가져가요!</p>'+
       '<button class="mini" data-sf="back">‹ 축제로</button></section>');
     controls(dlg.querySelector('.sfMenu'));
   }
   function settle(s){
     if(s!==flight)return;
     stop();
     const {level,score,apples,c}=s,got=stars(c,score),prev=best.scores[level],first=got>0&&stars(c,prev)===0;
     best.scores[level]=Math.max(prev,score);
     const coins=got?(level+2)*got+(first?5:0):0;
     S.res.fruit=(S.res.fruit||0)+apples;S.market.coins+=coins;
     const gift=notify('flight',got)||'';
     save();render();
     const next=first&&level<2;
     sheet('<section class="sfMenu sfResult"><h2 id="sheetTitle">'+c.name+'</h2><div class="sfBanner">'+img('hero','sfAir')+
       '<div>'+badges(got)+'<b>'+score+'점'+(score>prev?' · 새 기록!':'')+'</b></div></div>'+
       '<p>별자리 '+s.full+'개 완성 · 최고 '+s.best+'연속</p>'+
       '<div class="sfPay">'+img('coin')+'금화 +'+coins+img('gem-apple')+'과일 +'+apples+'</div>'+
       (gift?'<p class="sfGift">'+gift+'</p>':'')+
       '<p>'+(next?'다음 하늘이 열렸어요!':first?'마지막 하늘까지 날았어요!':got===3?'세상에서 가장 눈부신 별자리예요!':'별 '+(got+1)+'개까지 '+(c.cuts[got]-score)+'점 남았어요.')+'</p>'+
       '<button class="big '+(next?'green':'blue')+'" data-sf="fly" data-course="'+(next?level+1:level)+'">'+(next?courses[level+1].name+' ›':'한 번 더 날기')+
       '</button><div><button class="mini" data-sf="list">코스 선택</button> <button class="mini" data-sf="back">축제로</button></div></section>');
     controls(dlg.querySelector('.sfMenu'));
   }
   function start(level){
     stop();
     const s=flight=newRun(level);
     sheet('<section class="sfPlay" data-locked>'+
       '<header><div><b id="sheetTitle">'+s.c.name+'</b><small class="sfGoal"></small></div><div class="sfPoints"><b>0점</b><span></span></div>'+
       '<button class="sfPause" data-sf="pause" aria-label="잠시 멈추기">Ⅱ</button></header>'+
       '<div class="sfSky"><canvas aria-label="손가락이나 좌우 화살표로 열기구를 움직여 별을 모아요" tabindex="0"></canvas>'+
       '<div class="sfReadout"><span class="sfCombo"></span><span class="sfTime"></span></div>'+
       '<div class="sfTrack" aria-hidden="true"><div></div>'+s.c.cuts.map(v=>'<i style="left:'+v/s.c.cuts[2]*100+'%">★</i>').join('')+'</div>'+
       '<div class="sfGuide"><b>'+s.c.line+'</b><span>누르거나 좌우로 밀어 출발!</span><small>키보드는 ← →</small></div></div>'+
       '<footer><span class="sfMagnet"></span><span class="sfFruit">'+img('gem-apple')+'<b>0</b></span></footer>'+
       '<div class="sfHold" hidden><div><b>구름 위에서 잠깐 쉬어요</b><small>코스 선택으로 돌아가면 이번 소풍은 취소돼요.</small>'+
       '<button class="big green" data-sf="resume">계속 날기</button><button class="mini" data-sf="list">코스 선택</button></div></div></section>');
     const root=dlg.querySelector('.sfPlay'),q=sel=>root.querySelector(sel);
     controls(root);
     const canvas=q('canvas'),g=canvas.getContext('2d',{alpha:false});
     const keys={left:false,right:false},events=[];
     const score=q('.sfPoints b'),starsBox=q('.sfPoints span'),goal=q('.sfGoal'),combo=q('.sfCombo'),clock=q('.sfTime'),magnet=q('.sfMagnet'),fruit=q('.sfFruit b');
     const progress=q('.sfTrack>div'),markers=root.querySelectorAll('.sfTrack i');
     let pid=null,w=0,h=0,paused=false,flying=false,last=0,shownScore=-1;
     const fit=()=>{
       w=canvas.clientWidth;h=canvas.clientHeight;
       if(!w||!h)return;
       const density=Math.min(window.devicePixelRatio||1,2);
       canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
       g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
       draw(g,w,h,s,assets,calm.matches);
     };
     const on=(node,type,fn)=>{node.addEventListener(type,fn);events.push(()=>node.removeEventListener(type,fn))};
     const resize=new ResizeObserver(fit);
     resize.observe(canvas);fit();
     s.off=()=>{resize.disconnect();events.forEach(fn=>fn())};
     const text=(node,msg)=>{if(node.textContent!==msg)node.textContent=msg};
     function display(){
       const n=s.rank;
       if(shownScore!==s.score){
         shownScore=s.score;
         text(score,s.score+'점');text(starsBox,'★'.repeat(n)+'☆'.repeat(3-n));
         text(goal,n<3?'다음 별 '+s.c.cuts[n]+'점':'별 3개 달성!');
         progress.style.transform='scaleX('+Math.min(1,s.score/s.c.cuts[2])+')';
         markers.forEach((el,i)=>el.classList.toggle('sfLit',i<n));
       }
       text(combo,s.chain>1?s.chain+'연속':'');
       text(clock,Math.ceil(Math.max(0,s.end-s.t))+'초');
       text(magnet,s.fever?'반짝 자석 ×2 · '+s.fever.toFixed(1)+'초':s.hit?'구름에 닿아도 계속 날아요!':'별자리 '+s.charge+'/2 · 두 개면 자석!');
       root.classList.toggle('sfFever',!!s.fever);
       text(fruit,String(s.apples));
     }
     function frame(now){
       if(s!==flight||paused)return;
       if(!root.isConnected||!dlg.open){stop();return}
       let dt=last?clamp((now-last)/1000,0,.1):0;
       last=now;
       if(flying){
         // Substeps keep brief contacts reliable when a phone drops frames.
         while(dt>0){const k=Math.min(dt,1/60);step(s,k,keys);dt-=k}
         if(s.t>=s.end){settle(s);return}
       }
       draw(g,w,h,s,assets,calm.matches);display();
       if(flying)s.raf=requestAnimationFrame(frame);
     }
     function begin(){
       if(flying)return;
       flying=true;q('.sfGuide').hidden=true;
       last=0;cancelAnimationFrame(s.raf);s.raf=requestAnimationFrame(frame);
     }
     function release(){
       const old=pid;pid=null;keys.left=keys.right=false;
       if(old!==null&&canvas.hasPointerCapture(old))canvas.releasePointerCapture(old);
     }
     s.pause=()=>{
       if(paused||s!==flight)return;
       paused=true;release();cancelAnimationFrame(s.raf);q('.sfHold').hidden=false;
       q('[data-sf="resume"]').focus({preventScroll:true});
     };
     s.resume=()=>{
       if(!paused||s!==flight)return;
       paused=false;last=0;q('.sfHold').hidden=true;canvas.focus({preventScroll:true});
       s.raf=requestAnimationFrame(frame);
     };
     const steer=e=>{
       const r=canvas.getBoundingClientRect();
       if(r.width)s.target=clamp((e.clientX-r.left)/r.width,.085,.915);
     };
     on(canvas,'pointerdown',e=>{
       if(paused||pid!==null||e.button>0||e.isPrimary===false)return;
       e.preventDefault();pid=e.pointerId;begin();steer(e);
       try{canvas.setPointerCapture(pid)}catch{}
     });
     on(canvas,'pointermove',e=>{if(!paused&&e.pointerId===pid)steer(e)});
     for(const key of ['pointerup','pointercancel','lostpointercapture'])on(window,key,e=>{if(e.pointerId===pid)pid=null});
     const map={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right'};
     on(window,'keydown',e=>{
       if((e.key==='Escape'||e.key==='p')&&!e.repeat){
         e.preventDefault();if(paused)s.resume();else s.pause();return;
       }
       if(paused||!Object.hasOwn(map,e.key))return;
       e.preventDefault();begin();keys[map[e.key]]=true;
     });
     on(window,'keyup',e=>{if(Object.hasOwn(map,e.key))keys[map[e.key]]=false});
     on(window,'blur',s.pause);on(window,'pagehide',s.pause);
     on(document,'visibilitychange',()=>{if(document.hidden)s.pause()});
     on(dlg,'close',()=>{if(!dlg.open)stop()});
     for(const pic of Object.values(assets))if(!pic.complete)on(pic,'load',fit);
     display();s.raf=requestAnimationFrame(frame);
   }
   return {open,summary};
 }
 globalThis.HavenFlight=Object.freeze({create});
})();
