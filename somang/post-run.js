(() => {
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const tau=Math.PI*2;
 const rainbow=['#ff6686','#ffc24f','#fff884','#77ffca','#7dbbff','#d795ff'];
 const fireTrail=[['#fc5524aa',19,0],['#ffb719',11,0],['#fff6a8',4,0],['#ffefa3',2,14],['#fff3a1',2,-13]];
 const rainbowTrail=rainbow.map((color,i)=>[color,5.8,i*4.6-11.5]);
 const themes=[
  ['개울 건너 꽃길','#41894a','#9adb32','#e0fa69','#1eb5ce','#0c739f'],
  ['파도 위 징검길','#19795b','#64dc74','#d1f97a','#22d5d0','#1565a8'],
  ['노을빛 포도밭','#7b7c24','#f4b427','#ffe877','#60c4d9','#4e5a9e'],
  ['달빛 아래 별길','#246c72','#52c6a0','#bbffbb','#348aba','#222758']
 ];
 const load=name=>{const i=new Image();i.src='art/'+name;return i};
 const ready=i=>i.complete&&i.naturalWidth;
 const textIcon=(n,alt='')=>'<img src="art/'+n+'" alt="'+alt+'">';
 const svg=(d)=>'<svg aria-hidden="true" viewBox="0 0 32 32"><path d="'+d+'"/></svg>';
 const arrow=svg('M20 3L6 16l14 13h4v-9h5v-8h-5V3z');
 const stroke=(c,d,fill,line,w=1.5)=>{
   const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}
   if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 };
 const ellipse=(c,x,y,rx,ry,color,a=0)=>{
   c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=color;c.fill();
 };
 function gradient(c,y,h,...colors){
   const g=c.createLinearGradient(0,y,0,y+h);
   colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
 }
 function glint(c,x,y,z,color){
   c.save();c.translate(x,y);c.scale(z,z);
   stroke(c,'M0 -1Q.12 -.1 .78 0Q.1 .12 0 1Q-.12 .1 -.78 0Q-.1 -.13 0 -1',color);
   c.restore();
 }
 function blossom(c,x,y,a,s,col){
   c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
   stroke(c,'M0 6 Q-3 -6 1 -12',null,'#3e8a19',2);
   ellipse(c,-4,0,5,2.3,'#70ae15',.45);
   ellipse(c,3,-4,5,2.2,'#acdc1b',-.64);
   c.translate(1,-13);
   for(let i=0;i<5;i++){c.rotate(tau/5);ellipse(c,-1,-4,2.9,4,col)}
   ellipse(c,0,0,3,3,'#ff9822');ellipse(c,-.5,-.7,2,2,'#ffef6b');
   c.restore();
 }
 // Draw the banks once at high resolution. The same surfaces are also the collision bounds.
 function bank(w,seed,theme){
   const [,leaf,turf,lime]=theme;
   const a=document.createElement('canvas');
   a.width=Math.ceil((w+24)*2);a.height=470;
   const c=a.getContext('2d');c.scale(2,2);c.translate(12,53);
   let seq=seed+332;
   const random=()=>((seq=seq*16807%2147483647)/2147483647);
   c.lineJoin='round';c.lineCap='round';
   const d='M4 7 H'+(w-4)+' V169 H4Z';
   stroke(c,d,gradient(c,4,156,'#713729','#d9803c','#bf5828','#6d372f'),'#733921',3);
   c.save();c.clip(new Path2D(d));
   for(let row=0;row<5;row++){
     const top=21+row*27;
     for(let j=-25*random();j<w+20;j+=44){
       const h=14+random()*10,x=j+random()*5,y=top+random()*7;
       c.save();c.translate(x,y);
       const path='M2 3Q5 -3 22 -1Q38 -3 39 9L33 '+h+'Q11 '+(h+5)+' 6 '+(h-2)+'Z';
       stroke(c,path,gradient(c,0,h,random()>.5?'#f3a658':'#e29d61','#b8552e'),'#8b4025',1.6);
       stroke(c,'M6 4Q14 0 23 2',null,'#ffe295aa',2.4);
       ellipse(c,29,11,3,2.5,'#ae522c');
       c.restore();
     }
   }
   c.fillStyle=gradient(c,38,93,'#65351800','#77382272','#483036d0');c.fillRect(0,35,w,140);c.restore();
   let edge='M2 1 H'+(w-2)+' Q'+(w+6)+' 8 '+(w-1)+' 20';
   for(let i=w-1;i>=17;i-=16)edge+=' q-8 '+(4+14*random())+' -16 '+(random()-.51)*2;
   edge+=' Q-6 26 2 1';
   c.save();c.translate(0,5);stroke(c,edge,'#73330c88');c.restore();
   stroke(c,edge,gradient(c,4,24,turf,leaf),'#39652a',2);
   for(let x=7;x<w-3;x+=8+random()*5){
    const shade=random()>.5?'#add72b':'#ffe95e';
    ellipse(c,x,16+random()*5,2,3,shade,.48);
   }
   const strip='M4 -2Q'+w/2+' -4 '+(w-4)+' -2Q'+(w+7)+' 0 '+(w+2)+' 9Q'+(w-3)+' 15 '+(w-13)+' 12H10Q-7 15 -3 4Q-3 1 4 -2';
   stroke(c,strip,gradient(c,-3,17,lime,turf,leaf),'#407522',2);
   stroke(c,'M3 1 Q'+w/2+' -2 '+(w-3)+' 1',null,'#fff89b',3);
   for(let x=3;x<w;x+=3+random()*8){
     const y=4+random()*5;
     ellipse(c,x,y,1+random(),1,'#ffffa7b0');
     if(random()>.4){
       ellipse(c,x,-3,1.75,4+random()*5,leaf,-.6);
       ellipse(c,x+3,-4,2,5+random()*3,turf,.6);
     }
   }
   for(const x of [15,w-21]){
     for(let j=-1;j<=1;j++)blossom(c,x+j*8,-3,j*.31,.53+random()*.42,['#ff6497','#fffcef','#fff25f'][j+1]);
   }
   return a;
 }
 function open({area,name,guide,best,skyBest=0,finish,exit,quiet,lessons,save}){
   const dialog=document.getElementById('postRun');
   if(dialog.open)return;
   const kit=themes[area],sound=(s,v)=>Sounds.play(s,v);
   const bag=load('p1.webp'),friend=load('npc'+area+'.webp'),post=load('postbox.svg');
   const stamp=load('sky-stamp.svg'),balloon=load('festival'+(area%2)+'.webp');
   const sky=['valley','bay','grape','sky'][area];
   const events=new AbortController(),listen=(el,type,handler)=>el.addEventListener(type,handler,{signal:events.signal});
   const keys=new Set(),pointers=new Map();
   let request=0,r,started,wonAt,saved,paused,queued,last,acc,t,nudge=0,nudgeTime=0,swirl,cam,W,H,base,surface,ratio,z,banks,msgUntil,walkPhase;
   const heat='<svg class="fireMark" aria-hidden="true" viewBox="0 0 36 42"><path d="M4 13Q5 19 10 20Q8 11 19 1Q19 9 25 15Q27 12 27 9C45 34 26 41 18 41C6 41 -4 32 4 13Z" fill="#ff6415" stroke="#922900" stroke-width="2"/><path d="M9 23L14 26Q14 18 20 13Q20 19 25 24Q27 23 28 21C35 38 9 45 9 29Z" fill="#ffcc17"/><path d="M18 24Q21 29 23 32A5 5 0 1 1 14 32Z" fill="#fff8a7"/></svg>';
   const help='방향 버튼을 누른 채 점프! 공중에서 한 번 더!';
   dialog.innerHTML='<div class="postalSky"><img src="art/'+sky+'.webp" alt=""></div>'+
     '<canvas class="riverRun" tabindex="0" aria-label="방향키로 이동, 스페이스바로 점프, 공중에서 한 번 더 누르면 날갯짓, 열정 모드에서는 꾹 눌러 상승, 떼면 하강하며 날개 우표 모으기"></canvas>'+
     '<div class="postHud"><button class="action blue backToTown" data-post="leave" aria-label="마을로 돌아가기">'+svg('M14 3 1 16l13 13v-8h16V11H14Z')+'</button>'+
     '<div class="postPath"><b>'+kit[0]+'</b><span><i></i></span></div>'+
     '<div class="mailBag">'+textIcon('p1.webp','편지')+'<strong></strong></div><button class="action pauseRun" data-post="pause" aria-label="일시 정지">'+svg('M6 5h7v22H6zM19 5h7v22h-7z')+'</button></div>'+
     '<div class="heatBar" hidden>'+heat+'<div class="heatSlots">'+textIcon('p1.webp').repeat(3)+'</div><b></b><span><i></i></span></div>'+
     '<div class="postTitle"><small>'+name+'　·　미니게임</small><h2>폴짝! 우편 배달</h2><span></span></div>'+
     '<div class="postHint" role="status"></div>'+
     '<div class="postKeys"><button class="action blue" data-run="left" aria-label="왼쪽으로">'+arrow+'</button><button class="action blue" data-run="right" aria-label="오른쪽으로">'+arrow+'</button>'+
     '<button class="action grass leap" data-run="jump" aria-label="점프">'+svg('M1 18l14-15h2l14 15h-9v10H10V18z')+'<span>점프</span></button></div>'+
     '<div class="postSheet" hidden></div>';
   const $=s=>dialog.querySelector(s);
   const canvas=$('canvas'),c=canvas.getContext('2d'),skyPic=$('.postalSky img'),sheet=$('.postSheet'),title=$('.postTitle'),hint=$('.postHint'),gauge=$('.postPath i'),bagText=$('.mailBag strong'),jumpBtn=$('[data-run=jump]'),jumpText=$('.leap span');
   const hud=$('.heatBar'),readout=$('.heatBar b'),fill=$('.heatBar i'),slots=[...dialog.querySelectorAll('.heatSlots img')];
   let prevHeat='',prevButton='',lift=0,sparks=[],wake=[],sparkTime=0;
   const moveKeys=new Map([['ArrowLeft','left'],['KeyA','left'],['ArrowRight','right'],['KeyD','right'],['Space','jump'],['KeyW','jump'],['ArrowUp','jump']]);
   function size(){
     const width=dialog.clientWidth,height=dialog.clientHeight;
     if(!width||!height)return;
     ratio=Math.min(window.devicePixelRatio||1,2,1900/Math.max(width,height));
     canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
     z=Math.min(width/448,height/508);
     W=width/z;H=height/z;base=H*.649;
     r.ceiling=clamp(H*.43-43,264,390);
     surface=base+85;
     cam=aim();
     skyPic.style.width=Math.max(width*1.31,height*1.223)+'px';
     skyPic.parentElement.style.height=(base+86)*z+'px';
   }
   function aim(){return clamp(r.x-W*.295,0,Math.max(0,r.finishX+144-W))}
   function say(line,duration){hint.textContent=line;msgUntil=t+duration;hint.hidden=false}
   function bagCount(){bagText.textContent=r.count+' / '+r.letters.length}
   let teaching=!!lessons&&!lessons.off&&!lessons.run;
   function reset(){
     r=ParcelTrack.create(area);
     banks=r.ledges.map(({w},i)=>bank(w,i+area*31,kit));
     cam=0;t=acc=wonAt=walkPhase=0;swirl=[];last=performance.now();
     prevHeat=prevButton='';lift=sparkTime=0;wake=[];sparks=[];hud.hidden=true;
     dialog.classList.remove('inFlight');
     started=paused=queued=false;sheet.hidden=true;title.hidden=false;saved=null;dialog.classList.remove('celebrating');
     clear();size();bagCount();say(help,Infinity);
     title.querySelector('span').innerHTML='바람에 날린 편지를 주워 '+guide+'에게 전해 줘!<br>'+(best?'내 기록 '+best+' / '+r.letters.length+'통'+(skyBest?'　·　우표 '+skyBest+'/3':''):''+Math.ceil(r.letters.length*.6)+'통 이상 배달하면 망치 +1');
     title.querySelector('small').innerHTML=heat+'편지 3통을 연달아 모으면 4초간 열정 비행!';
     cancelAnimationFrame(request);
     if(teaching){paused=true;render();teach(false);return}
     canvas.focus({preventScroll:true});request=requestAnimationFrame(loop);
   }
   // The examples use their own drawing clock. No track, records or pickups advance.
   function teach(flight){
     cancelAnimationFrame(request);
     sheet.hidden=false;
     dialog.classList.add('postLearning');
     for(const el of dialog.children)el.inert=el!==sheet;
     sheet.innerHTML='<section class="sheet runLesson" aria-labelledby="runCoachTitle">'+
       '<button class="dismiss" data-post="leave" aria-label="마을로 돌아가기">×</button>'+
       '<small>첫 우편 배달　'+(flight?2:1)+' / 2</small>'+
       '<h2 id="runCoachTitle">'+(flight?'불꽃 머리로 훨훨!':'개울을 폴짝!')+'</h2>'+
       '<div class="runExample" aria-hidden="true"><canvas width="720" height="288" style="background-image:url(art/'+sky+'.webp)"></canvas>'+
       '<div><b>오른쪽 꾹</b><b></b></div></div>'+
       (flight?
         '<p>편지를 주울 때마다 <b>'+ParcelTrack.streakWindow+'초 안에</b> 다음 편지를 모아 봐요. <b>'+ParcelTrack.required+'통 연속</b>이면 '+ParcelTrack.flightTime+'초 동안 하늘을 날아요!</p>'+
         '<p class="thought"><b>상승</b>을 꾹 누르면 올라가고 떼면 내려와요.<br>날개 우표를 모으면 한 장에 '+ParcelTrack.stampTime+'초 더 날아요!</p>':
         '<p><b>오른쪽</b>을 누른 채 발판 끝에서 <b>점프</b>를 톡! 공중에서 <b>한 번 더</b> 누르면 날갯짓으로 더 멀리 가요.</p>'+
         '<p class="thought">편지를 주워 '+guide+'에게 전해 줘요.<br>키보드는 방향키로 이동하고 스페이스바로 뛰어요.</p>')+
       '<div class="actions"><button class="action blue" data-post="'+(flight?'learnWalk':'startRun')+'">'+(flight?'이전':'바로 시작')+'</button>'+
       '<button class="action grass" data-post="'+(flight?'startRun':'learnFlight')+'">'+(flight?'배달 시작':'비행 배우기')+'</button></div></section>';
     sheet.querySelector('.grass').focus({preventScroll:true});
     const paint=sheet.querySelector('canvas').getContext('2d');
     const prompt=sheet.querySelector('.runExample b:last-child');
     const start=performance.now(),still=quiet();
     let prev=-100;
     function drawExample(now){
       if(!teaching||!dialog.open)return;
       if(!still)request=requestAnimationFrame(drawExample);
       if(!still&&now-prev<32)return;
       prev=now;
       const q=still ? .56 : ((now-start)/(flight?4600:3450))%1;
       const x=37+286*clamp(q/.94,0,1);
       const hop=clamp((q-.15)/.31,0,1),flap=clamp((q-.46)/.36,0,1);
       const soar=flight&&q>.41;
       const h=flight?(soar?Math.sin(Math.PI*clamp((q-.41)/.54,0,1))*60:0)
         :52*(1-(hop-1)**2)+15*Math.sin(flap*Math.PI)-52*flap*flap;
       const pos=soar?'soar':h>0?(q<.56?'jump':'fall'):q>.94?'idle':'walk';
       paint.setTransform(2,0,0,2,0,0);
       paint.clearRect(0,0,360,144);
       paint.fillStyle='#b9f5ff61';paint.fillRect(0,0,360,144);
       paint.fillStyle='#18acd0';paint.fillRect(0,117,360,27);
       for(const xx of [flight?-117:-188,flight?302:269])paint.drawImage(banks[0],xx,49,banks[0].width/2,235);
       const pickups=flight?[[78,76],[119,76],[162,76]]:[[169,32]];
       for(const [px,py] of pickups){
         if(x<px-7 || still&&flight){
           if(ready(bag))paint.drawImage(bag,px-16,py-12,32,24);
           glint(paint,px+11,py-12,5,'#fff880');
         }else if(x<px+18)glint(paint,px,py-20,11,'#fff57a');
       }
       if(flight && x<248)drawStamp(paint,255,31,.76,still?0:q*24);
       else if(flight&&x<275)glint(paint,255,29,16,'#fffbaa');
       DreamStep.paint(paint,x,103-h,soar?49:42,q*5,pos,1);
       const down=flight?(q>.41&&q<.68):((q>=.15&&q<.27)||(q>=.46&&q<.58));
       const label=flight?(q<.41?'편지 모으기':q<.68?'상승 꾹':'손 떼기'):q>.45&&q<.82?'날갯짓':'점프';
       if(prompt.textContent!==label)prompt.textContent=label;
       prompt.classList.toggle('down',down);
     }
     drawExample(start);
     if(still){
       const repaint=()=>{if(prompt.isConnected)drawExample(performance.now())};
       DreamStep.ready(repaint);
       if(!ready(stamp))listen(stamp,'load',repaint);
       if(!ready(bag))listen(bag,'load',repaint);
     }
   }
   function startRun(){
     teaching=false;
     lessons.run=true;save?.();
     cancelAnimationFrame(request);
     dialog.classList.remove('postLearning');
     for(const el of dialog.children)el.inert=false;
     sheet.replaceChildren();
     resume();
   }
   function leave(){
     cancelAnimationFrame(request);events.abort();resize.disconnect();dialog.classList.remove('postLearning');dialog.close();dialog.replaceChildren();exit();
   }
   function clear(){
     pointers.clear();keys.clear();queued=false;nudgeTime=0;
     dialog.querySelectorAll('[data-run]').forEach(b=>b.classList.remove('down'));
   }
   function has(key){return keys.has(key)||[...pointers.values()].includes(key)}
   function press(key){
     if(paused||r.won)return;
     if(!started){started=true;title.hidden=true;hud.hidden=false;say('공중에서 한 번 더 누르면 날갯짓!',3.6)}
     if(key==='jump')queued=true;
     else {nudge=key==='left'?-1:1;nudgeTime=.134}
     $('[data-run='+key+']').classList.add('down');
   }
   function release(key){if(key&&!has(key))$('[data-run='+key+']').classList.remove('down')}
   function menu(won){
     const perfect=r.count===r.letters.length;
     const prize=won&&saved.coins>0?'　·　+'+saved.coins+'코인':'';
     const album=Array.from({length:3},(_,i)=>'<img src="art/sky-stamp.svg" class="'+(r.stars>i?'got':'')+'" alt="">').join('');
     const reward=won&&r.stars===3?'날개 우표 완성!':'날개 우표 '+r.stars+'/3';
     const tip=won?'최고 기록 '+skyBest+'/3　·　새 기록 한 장당 15코인':'비행 중 우표 한 장마다 +'+ParcelTrack.stampTime+'초';
     const msg=!won?'편지 '+r.count+' / '+r.letters.length+'통':saved.earned?'배달 보너스　·　망치 +1':saved.record<Math.ceil(.6*r.letters.length)?'한 번에 '+Math.ceil(.6*r.letters.length)+'통을 모으면 망치 +1':'최고 기록　'+saved.record+' / '+r.letters.length+'통';
     sheet.innerHTML='<section class="sheet"><small>'+kit[0]+'</small><h2>'+(won?(perfect?'한 통도 빠짐없이!':'배달 완료!'):'잠깐 쉬어 가요')+'</h2>'+
     textIcon(won?'delight.webp':'dream.webp','드림')+
     (won?'<p>'+guide+'에게 편지 <b>'+r.count+' / '+r.letters.length+'통</b>을 건넸어요.</p>':'<p>방향 버튼이나 ← → 로 움직여요.<br>점프 버튼이나 스페이스바로 두 번 뛰어요.<br>3.4초 안에 다음 편지를 모아 3연속 달성!<br>비행 중엔 꾹 누르면 오르고 떼면 내려와요.</p>')+
     '<div class="stampAlbum"><div>'+album+'<strong>'+reward+prize+'</strong></div><span>'+tip+'</span></div>'+
     '<p class="thought">'+msg+'</p><div class="actions"><button class="action blue" data-post="leave">마을로</button><button class="action grass" data-post="'+(won?'retry':'resume')+'">'+(won?'다시 배달':'계속하기')+'</button></div></section>';
     sheet.hidden=false;sheet.querySelector('.grass').focus({preventScroll:true});
   }
   function pause(){
     if(paused||r.won||!dialog.open)return;
     paused=true;clear();cancelAnimationFrame(request);menu(false);
   }
   function resume(){
     if(!paused||teaching)return;
     sheet.hidden=true;paused=false;last=performance.now();canvas.focus({preventScroll:true});
     request=requestAnimationFrame(loop);
   }
   listen(dialog,'click',e=>{
     const btn=e.target.closest('button');if(!btn)return;
     const id=btn.dataset.post;
     if(teaching){
       sound('tap');
       if(id==='leave')leave();
       else if(id==='startRun')startRun();
       else if(id==='learnWalk'||id==='learnFlight')teach(id==='learnFlight');
       return;
     }
     if(id==='leave')leave();
     if(id==='pause')pause();
     if(id==='resume')resume();
     if(id==='retry')reset();
     if(btn.dataset.run&&e.detail===0){press(btn.dataset.run);release(btn.dataset.run)}
   });
   listen(dialog,'cancel',e=>{e.preventDefault();if(r.won||teaching)leave();else paused?resume():pause()});
   listen(dialog,'pointerdown',e=>{
     if(e.button!==0||paused||r.won)return;
     const btn=e.target.closest('[data-run]'),key=btn?.dataset.run||(e.target===canvas?'jump':'');
     if(!key)return;
     e.preventDefault();(btn||canvas).setPointerCapture(e.pointerId);
     pointers.set(e.pointerId,key);press(key);
   });
   for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(dialog,type,e=>{
     const key=pointers.get(e.pointerId);pointers.delete(e.pointerId);release(key);
   });
   listen(window,'keydown',e=>{
     if(teaching)return;
     if(e.code==='KeyP'&&!r.won&&!e.repeat){paused?resume():pause();return}
     if(paused||r.won||e.altKey||e.ctrlKey||e.metaKey)return;
     if(['KeyS','ArrowDown'].includes(e.code)){e.preventDefault();keys.add('descend');return}
     const key=moveKeys.get(e.code);if(!key)return;
     e.preventDefault();if(!e.repeat){keys.add(key);press(key)}
   });
   listen(window,'keyup',e=>{
     if(['KeyS','ArrowDown'].includes(e.code))keys.delete('descend');
     const key=moveKeys.get(e.code);keys.delete(key);release(key)
   });
   listen(window,'blur',pause);listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
   function particles(x,y,kind,count){
     if(quiet())return;
     for(let i=0;i<count;i++){
       const a=Math.random()*tau,speed=60+Math.random()*175;
       swirl.push({x,y,vx:speed*Math.cos(a),vy:-80-speed*Math.abs(Math.sin(a)),life:.4+Math.random()*.37,age:0,kind,z:3+Math.random()*6});
     }
   }
   function event(kind){
     if(kind==='stamp')sound(r.stars===3?'win':'chain',r.stars);
     else if(kind==='mail'&&r.chain)sound('chain',r.chain);
     else if(kind!=='mail'||r.flight!==ParcelTrack.flightTime)sound(kind==='flap'?'jump':kind,kind==='mail'?Math.min(9,r.count):1);
     switch(kind){
       case 'ignite':
         dialog.classList.add('inFlight');
         say(r.stamps.length?'꾹 눌러 상승 · 떼어 하강! 우표를 모아 봐요':'열정 모드! 꾹 누르면 상승 · 떼면 하강',ParcelTrack.flightTime);
         particles(r.x,r.y-54,'gold',28);particles(r.x,r.y-13,'wing',12);
         if(!quiet())hud.animate([{scale:.8},{scale:1.19,offset:.44},{scale:1}],380);
         break;
       case 'stamp':
         say(r.stars===3?'우표 3장 완성! 무지개 비행!':'날개 우표 '+r.stars+' / 3　·　비행 +'+ParcelTrack.stampTime+'초',1.5);
         particles(r.x+12,r.y-40,'rainbow',r.stars===3?38:18);
         if(!quiet())slots[r.stars-1].animate([{transform:'translateY(0)'},{transform:'translateY(-45%) scale(1.8) rotate(-15deg)'},{transform:'translateY(0)'}],380);
         break;
       case 'settle':
         dialog.classList.remove('inFlight');
         say('사뿐히 착지!',.8);
         particles(r.x,r.y-20,'wing',7);break;
       case 'mail':
         bagCount();particles(r.x+10,r.y-40,'gold',14);
         if(!quiet())$('.mailBag').animate([{scale:1},{scale:1.24},{scale:1}],260);
         break;
       case 'flap':particles(r.x,r.y,'wing',10);break;
       case 'land':particles(r.x,r.y,'land',4);break;
       case 'splash':particles(r.x,86,'water',23);say('괜찮아! 모은 편지는 그대로야.',1.7);break;
       case 'respawn':cam=aim();break;
       case 'finish':
         clear();wonAt=t;hint.hidden=true;hud.hidden=true;dialog.classList.add('celebrating');
         saved=finish(r.count,r.letters.length,r.stars);best=saved.record;skyBest=Math.max(skyBest,r.stars);
         particles(r.x,r.y-28,'gold',50);break;
     }
   }
   function update(dt){
     t+=dt;
     // Give a quick tap a small, predictable step even when it falls between two rendered frames.
     const dir=Number(has('right'))-Number(has('left'))||(nudgeTime>0?nudge:0);
     nudgeTime-=dt;
     for(const ev of r.step(dt,dir,queued,has('jump'),keys.has('descend')))event(ev);
     // In landscape the camera looks upwards to leave room above the crest.
     const aimLift=Math.max(0,-r.y+91-H*.49,r.flight?406-H*.649:0);
     lift+=(aimLift-lift)*(1-Math.exp(-dt*14));
     if(r.flight&&!quiet()){
       sparkTime-=dt;
       if(sparkTime<=0){
         sparkTime+=.022;
         wake.push({x:r.x-r.face*12,y:r.y-44,age:0});
         sparks.push({x:r.x-r.face*23,y:r.y-56+Math.random()*29,v:-r.face*(40+Math.random()*115),dy:Math.random()*136-77,age:0,life:.28+Math.random()*.25});
       }
     }
     if(wake.length){for(const e of wake)e.age+=dt;while(wake.length&&wake[0].age>(r.stars===3 ? .64 : .38))wake.shift()}
     if(sparks.length){for(const p of sparks){p.age+=dt;p.x+=p.v*dt;p.y+=p.dy*dt}sparks=sparks.filter(p=>p.age<p.life)}
     queued=false;
     if(r.grounded)walkPhase+=dt*Math.abs(r.vx)/86;
     cam+=(aim()-cam)*(1-Math.exp(-dt*13));
     for(const p of swirl){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*620}
     if(swirl.length)swirl=swirl.filter(p=>p.age<p.life);
   }
   function river(y,shade,amp,speed){
     c.fillStyle=shade;c.beginPath();c.moveTo(-3,H);
     for(let i=-4;i<W+7;i+=6)c.lineTo(i,y+amp*Math.sin((i+cam*.68)/21+speed*t)+.5*amp*Math.sin((i+cam*.7)/8-t*1.8));
     c.lineTo(W+8,H);c.closePath();c.fill();
   }
   function heatDisplay(){
     if(hud.hidden)return;
     const charge=r.flight?r.flight/ParcelTrack.flightTime:r.chainLeft/ParcelTrack.streakWindow;
     const state=r.flight?'열정 모드　'+Math.ceil(r.flight*10)/10+'초':r.chain+' / '+ParcelTrack.required+' 연속';
     if(state!==prevHeat){
       prevHeat=state;readout.textContent=state;
       slots.forEach((slot,i)=>{
         const src=r.flight?'art/sky-stamp.svg':'art/p1.webp';
         if(slot.getAttribute('src')!==src)slot.src=src;
         slot.classList.toggle('lit',i<(r.flight?r.stars:r.chain));
       });
       hud.classList.toggle('rainbow',!!r.flight&&r.stars===3);
       hud.classList.toggle('lastSecond',r.flight>0&&r.flight<=1);
     }
     fill.style.transform='scaleX('+Math.min(1,charge)+')';
   }
   function drawStamp(ctx,x,y,size,phase){
     ctx.save();ctx.translate(x,y);ctx.scale(size,size);
     const glow=ctx.createRadialGradient(0,0,8,0,0,54);
     glow.addColorStop(0,'#fffbd6');glow.addColorStop(.44,'#ffef7fe0');glow.addColorStop(1,'#fff4a100');
     ellipse(ctx,0,0,54,54,glow);
     for(const dir of [-1,1]){
       ctx.save();ctx.scale(dir,1);ctx.translate(16,0);ctx.rotate(Math.sin(phase)*.32-.12);
       stroke(ctx,'M0-6Q9-5 24-18Q30-22 28-13Q27-7 22-5Q27-2 17 4Q19 10 4 11Q0 9 0-6',
         gradient(ctx,-13,24,'#fff','#fffbdd','#74c3ff'),'#633b8b',1.8);
       stroke(ctx,'M23-6L12-2M17 4L10 5',null,'#8292e1',1.25);
       ctx.restore();
     }
     ctx.rotate(-.12+.07*Math.cos(phase*.7));
     if(ready(stamp))ctx.drawImage(stamp,-21,-21,42,42);
     else glint(ctx,0,0,22,'#ffb314');
     glint(ctx,-15,-17,6+Math.cos(phase)*2,'#fff');
     glint(ctx,18,16,5-Math.cos(phase)*2,'#fffbab');
     ctx.restore();
   }
   function drawSkyRoute(){
     if(!r.stamps.length)return;
     const time=quiet()?0:t;
     c.save();
     // A string of pearls bends towards the next stamp before it enters a narrow phone screen.
     c.globalAlpha=quiet()?1:clamp(Math.min(r.flightAge,r.flight)*6,0,1);
     const front=r.stamps.filter(s=>!s.got&&s.x>=r.x);
     let x=r.x,y=r.y-39;
     for(const p of front){
       if(x>cam+W)break;
       for(let d=47;d<p.x-x-38;d+=21){
         const dx=x+d;
         if(dx>cam+W)break;
         const u=d/(p.x-x),dy=y+(p.y-y)*u*u*(3-2*u);
         const pulse=Math.pow(.5+.5*Math.sin(d*.035-time*6),2);
         ellipse(c,dx,dy,3.3+pulse,3.3+pulse,'#dc8504bd');
         ellipse(c,dx,dy-.65,2.65+pulse,2.65+pulse,'#ffffdb');
         if(pulse>.72)glint(c,dx,dy,8*pulse,'#fff');
       }
       x=p.x;y=p.y;
     }
     for(const [i,p] of r.stamps.entries()){
       if(p.got||p.x<cam-55||p.x>cam+W+55)continue;
       drawStamp(c,p.x,p.y+3*Math.sin(4*time+i),1,time*8+i);
     }
     c.restore();
   }
   function drawBalloon(){
     if(!ready(balloon))return;
     const time=quiet()?0:t;
     const travel=W+215;
     const x=W+104-(W*.42+cam*.34+Math.sin(time*.23)*23)%travel;
     const height=Math.min(129,H*.142);
     const width=height*balloon.naturalWidth/balloon.naturalHeight;
     c.save();
     c.globalAlpha=(H<615 ? .6 : .88)*(1-.67*clamp((-r.y-124)/70,0,1));
     c.translate(x,H*.235+lift*.19+Math.sin(time*1.34)*7);
     c.rotate(Math.sin(time*.75)*.052);
     c.drawImage(balloon,-width*.5,-height*.5,width,height);
     c.restore();
   }
   function waterGarden(){
     const room=H-surface;
     if(room<126)return;
     const time=quiet()?0:t;
     const offset=cam*.67+time*4;
     const start=Math.floor((offset-60)/228);
     for(let i=start;i*228-offset<W+60;i++){
       const x=97+i*228-offset, y=surface+room*(i%2 ? .28 : .45)+Math.sin(time*1.8+i)*2;
       const size=clamp(room/312,.54,1)*(i%2 ? .76 : 1);
       c.save();c.translate(x,y);c.scale(size,size);
       ellipse(c,-4,1,48,5,'#efffff80');
       ellipse(c,2,2,40,6,'#01566265');
       ellipse(c,-25,1,18,5,gradient(c,-4,9,'#c8ed65','#65b044','#177455'),-.16);
       stroke(c,'M-18-2C-16-13 41-12 40 0C38 11-18 10-19 1L5 0Z',
         gradient(c,-10,20,'#e4fa80','#8cda47','#23925f'),'#26795d',1.35);
       stroke(c,'M21-6Q42-4 33 1',null,'#edff91',2);
       if(i%3!==1){
         const hue=area===3?'#afa3ff':'#ff77a3';
         for(let j=0;j<2;j++){
           for(let k=-2;k<=2;k++){
             const h=22-j*7;
             c.save();c.translate(8,-4+j*4);c.rotate(k*(.61+j*.1));
             stroke(c,'M0 0Q-12-6 0 '+(-h)+'Q12-6 0 0',gradient(c,-h,h,'#fff',hue,'#e94071'),'#fff2de',.9);
             c.restore();
           }
           if(!j)ellipse(c,8,-9,5,3,'#ffe75c');
         }
       }
       c.restore();
     }
   }
   function drawFire(){
     c.save();c.lineCap='round';c.lineJoin='round';
     if(wake.length>1){
       for(const [color,width,offset] of (r.stars===3?rainbowTrail:fireTrail)){
         let prev=wake[0];
         c.strokeStyle=color;
         for(const f of wake){
           const life=1-f.age/(r.stars===3 ? .64 : .38);
           c.globalAlpha=life;c.lineWidth=width*life+.01;
           c.beginPath();c.moveTo(prev.x,prev.y+offset);c.lineTo(f.x,f.y+offset);c.stroke();prev=f;
         }
       }
     }
     c.globalAlpha=1;
     for(const p of sparks)glint(c,p.x,p.y,(1-p.age/p.life)*8,p.age<.1?'#fffbd8':'#ffcb21');
     if(r.flight){
       const x=r.x,y=r.y-51;
       const glow=c.createRadialGradient(x,y,3,x,y,68);
       glow.addColorStop(0,'#fffcef');glow.addColorStop(.45,'#fff690c9');glow.addColorStop(.67,'#ff981a73');glow.addColorStop(1,'#ff7c0000');
       ellipse(c,x,y,68,68,glow);
       const u=r.flightAge/.42;
       if(u<1&&!quiet()){
         c.globalAlpha=1-u;
         for(let i=0;i<12;i++){
           const a=i*tau/12;c.strokeStyle='#fff3ab';c.lineWidth=5*(1-u);
           c.beginPath();c.moveTo(x+Math.cos(a)*u*96,y+Math.sin(a)*u*96);
           c.lineTo(x+Math.cos(a)*(u*96+23),y+Math.sin(a)*(u*96+23));c.stroke();
         }
       }
     }
     c.restore();
   }
   function render(){
     c.setTransform(z*ratio,0,0,z*ratio,0,0);
     c.clearRect(0,0,W,H);
     const part=cam/Math.max(1,r.finishX+144-W);
     skyPic.style.transform='translate3d('+(-100*part*(1-W/Math.max(1.31*W,1.223*H)))+'%,0,0)';
     gauge.style.width=(100*r.x/(r.finishX-48))+'%';
     if(t>msgUntil)hint.hidden=true;
     base=H*.649+lift;surface=base+85;
     heatDisplay();
     const label=r.flight?'상승':r.flaps&&!r.grounded&&!r.fallTime&&!r.landing?'날갯짓':'점프';
     if(prevButton!==label){
       prevButton=label;jumpText.textContent=label;
       jumpBtn.setAttribute('aria-label',r.flight?'꾹 눌러 상승':'점프');
     }
     jumpBtn.classList.toggle('wing',label==='날갯짓');
     drawBalloon();
     for(let i=0;i<14;i++){
       const x=(W*4+i*71+Math.sin(t+i)*11-(cam*.1)%W)%W;
       const y=H*(.27+.29*((i*7)%17)/17)+10*Math.sin(i*5+t);
       glint(c,x,y,.8+3*Math.pow(Math.cos(i+t),6),'#fff9add4');
     }
     river(base+47-lift,'#ccffff',2.4,1.4);
     river(base+52-lift,gradient(c,base+50-lift,92,'#75eddc',kit[4],kit[5]),2.7,1.4);
     c.save();c.translate(-cam,base);
     for(const [i,b] of r.ledges.entries()){
       if(b.x>cam+W+15||b.x+b.w<cam-15)continue;
       c.drawImage(banks[i],b.x-12,b.y-53,banks[i].width/2,235);
     }
     if(cam<75&&ready(post))c.drawImage(post,7,-62,52,62);
     const endY=r.ledges.at(-1).y;
     if(r.finishX<cam+W+80){
       ellipse(c,r.finishX+7,endY-1,38,6,'#3c320e88');
       if(ready(friend)){
         const h=82+(r.won?Math.abs(Math.sin(10*t))*8:Math.sin(3*t)*2),w=h*friend.naturalWidth/friend.naturalHeight;
         c.drawImage(friend,r.finishX+10-w*.5,endY-h,w,h);
         if(r.finishX-r.x<257){
           c.save();c.translate(r.finishX+9,endY-h-22+(quiet()?0:Math.sin(6*t)*3));
           stroke(c,'M0 11C-22-1 -9-17 0-7C9-17 22-1 0 11',gradient(c,-12,24,'#ffb3cc','#fc4770','#d8084d'),'#fff9f9',2.4);
           ellipse(c,-6,-5,2.5,1.4,'#fffcdd',-.5);glint(c,14,-11,6,'#fff')
           c.restore();
         }
       }
       if(ready(post))c.drawImage(post,r.finishX+56,endY-63,56,63);
     }
     for(const [i,p] of r.letters.entries()){
       if(p.got||p.x<cam-40||p.x>cam+W+40)continue;
       const y=p.y+Math.sin(3*t+i)*4;
       const pull=r.flight||r.landing?Math.pow(clamp((155-Math.abs(p.x-r.x))/114,0,1),2):0;
       const px=p.x+(r.x-p.x)*pull,py=y+(r.y-35-y)*pull;
       c.save();c.translate(px,py);c.rotate(Math.sin(t*2+i)*.15-.11+pull*.9);
       const aura=c.createRadialGradient(0,0,4,0,0,34);aura.addColorStop(0,'#fffce3');aura.addColorStop(.58,'#ffdc5bb0');aura.addColorStop(1,'#fff28300');
       ellipse(c,0,0,34,34,aura);
       if(ready(bag))c.drawImage(bag,-21,-16,42,32);
       glint(c,17,-15,6+2*Math.cos(t*4+i),'#fffef3');
       glint(c,-17,13,4+2*Math.sin(t*4+i),'#ffff97');c.restore();
     }
     if(r.flight)drawSkyRoute();
     if(!r.fallTime){
       const ledge=r.ledges.find(b=>b.x<=r.x&&b.x+b.w>=r.x);
       if(ledge)ellipse(c,r.x,ledge.y,clamp(26-(ledge.y-r.y)*.1,9,28),4.4,'#4d330b64');
       if(r.flight||wake.length||sparks.length)drawFire();
       const pose=r.won?'joy':r.flight?'soar':!r.grounded?r.vy<0?'jump':'fall':Math.abs(r.vx)>12?'walk':'idle';
       const cy=r.won?r.y-Math.abs(Math.sin((t-wonAt)*8))*18:r.y;
       const phase=pose==='walk'?walkPhase:r.flight?t*3:t*.53;
       DreamStep.paint(c,r.x,cy,r.won?73:r.flight?81:63,phase%1,pose,r.face,quiet());
     }
     c.restore();
     river(surface-1,'#e8ffffe6',4,-2.5);
     river(surface+5,gradient(c,surface,Math.max(125,H-surface),'#64edeac7',kit[4],kit[5]),4,-2.5);
     for(let i=0;i<44;i++){
       const x=(3*W+i*49-(cam*.4+t*19)%W)%W;
       const y=surface+16+((i*29)%111)/111*(H-surface)+5*Math.sin(i+t*2);
       ellipse(c,x,y,6+7*Math.sin(i+t)**2,1.5,'#eeffff65');
       if(i%4===1)glint(c,x+9,y,Math.max(0,6*Math.sin(i+t*3)),'#fff');
     }
     waterGarden();
     for(const p of swirl){
       const a=p.z*(1-p.age/p.life),x=p.x-cam,y=p.y+base;
       if(r.flight&&Math.abs(p.x-r.x)<21&&p.y>r.y-85&&p.y<r.y-13)continue;
       if(p.kind==='rainbow')glint(c,x,y,a*1.68,p.age<.085?'#fff':rainbow[Math.floor(p.z-3)]);
       else if(p.kind==='gold')glint(c,x,y,a*1.4,p.age<.19?'#fffbd8':'#ffc400');
       else ellipse(c,x,y,a,p.kind==='wing'?a*.38:a,p.kind==='water'?'#a7ffff':p.kind==='land'?'#fff7bbbf':'white',p.age*9);
     }
   }
   function loop(now){
     if(paused||!dialog.open)return;
     acc+=Math.min(.066,Math.max(0,(now-last)/1000));last=now;
     while(acc>=1/120){update(1/120);acc-=1/120}
     render();
     if(r.won&&t-wonAt>(quiet()?.1:1.12)){menu(true);return}
     request=requestAnimationFrame(loop);
   }
   const resize=new ResizeObserver(size);
   dialog.showModal();reset();resize.observe(dialog);
 }
 globalThis.PostRun={open};
})();
