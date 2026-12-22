// 시끌벅적 장날: a minute of happy rush at the player's own shops. Guests show
// what they want, a tap on a crate throws it over, and quick hands in a row
// light up a party. Shops, shop levels and the boosts bought in 마을 키우기
// all count here, so a better village makes a better market day.
globalThis.PlayFair=(()=>{
 'use strict';
 const PARTY=8,LENT=[{id:'bakery',art:'goods0',n:'딸기빵',price:4},{id:'juice',art:'goods3',n:'포도 주스',price:4},{id:'florist',art:'goods1',n:'햇살 꽃다발',price:4},{id:'post',art:'goods2',n:'날개 편지',price:4},{id:'carousel',art:'goods5',n:'목마 이용권',price:4},{id:'observatory',art:'goods4',n:'별사탕',price:4}];
 const plan=(level,up)=>({
   time:42+Math.min(18,level),goal:7+Math.min(17,Math.floor(level*.8)),kinds:Math.min(6,3+Math.floor(level/4)),
   seats:level<3?3:4,patience:Math.max(6.5,13-level*.24)+up.sign*1.2,gap:Math.max(1.05,2.5-level*.05),
   cap:2+up.shelf,cook:Math.max(.8,1.7-up.shelf*.12)
 });
 // The player's own shops come first; empty stalls are lent by the neighbours.
 function goods(shops,n){
   const own=shops.map(s=>({...s,own:true}));
   return [...own,...LENT.filter(l=>!own.some(s=>s.id===l.id))].slice(0,Math.max(3,n))
 }
 function model(level,dice,shops=[],up={}){
   up={sign:0,shelf:0,recipe:0,...up};
   const p=plan(level,up),list=goods(shops,p.kinds);
   const m={level,plan:p,t:0,left:p.time,crates:list.map(g=>({...g,stock:Math.min(2,p.cap),cook:0})),seats:Array(p.seats).fill(null),next:.4,came:0,served:0,lost:0,coins:0,chain:0,best:0,party:0,parties:0,events:[],done:null};
   const say=(k,o)=>m.events.push({k,...o});
   function guest(){
     const seat=dice.pick(m.seats.map((q,i)=>q?-1:i).filter(i=>i>=0));if(seat==null)return;
     m.came++;
     const vip=m.left<9&&!m.vip&&level>=2,gold=!vip&&level>1&&m.came%6===0;if(vip)m.vip=true;
     const size=vip?4:level<2?1:Math.min(3,1+(dice()<.3+level*.018)+(dice()<level*.014));
     const wants=Array.from({length:size},()=>dice.int(0,m.crates.length-1));
     m.seats[seat]={who:dice.int(0,7),wants,all:size,wait:1,age:0,gold,vip,pay:0};say('come',{seat,gold,vip})
   }
   // One thing over the counter, to whoever has waited longest for it.
   m.give=i=>{
     const crate=m.crates[i];if(m.done||!crate)return null;
     const seat=m.seats.map((g,k)=>[g,k]).filter(([g])=>g&&!g.gone&&g.wants.includes(i)).sort((a,b)=>a[0].wait-b[0].wait)[0]?.[1];
     if(seat==null){if(m.chain>2)say('break',{});m.chain=0;say('nobody',{i});return 'nobody'}
     if(!crate.stock&&!m.party){say('empty',{i});return 'empty'}
     if(!m.party)crate.stock--;
     const g=m.seats[seat];g.wants.splice(g.wants.indexOf(i),1);g.pay+=crate.price;g.wait=Math.min(1,g.wait+.16);
     say('give',{i,seat});
     if(!g.wants.length){
       g.gone=.01;g.happy=true;m.served++;m.chain++;m.best=Math.max(m.best,m.chain);
       const pay=Math.max(1,Math.round(g.pay*(1+.2*up.recipe)/15*(g.gold?3:1)*(m.party?2:1)))+(m.chain%10===0?2:0);
       m.coins+=pay;say('pay',{seat,pay,chain:m.chain,gold:g.gold,vip:g.vip});
       if(m.chain&&m.chain%PARTY===0&&!m.party){m.party=6;m.parties++;say('party',{})}
     }
     return 'ok'
   };
   m.step=dt=>{
     if(m.done)return;m.t+=dt;m.left=Math.max(0,m.left-dt);
     if(m.party>0){m.party=Math.max(0,m.party-dt);if(!m.party)say('partyend',{})}
     for(const c of m.crates){if(c.stock<p.cap){c.cook+=dt/(p.cook*(c.own?.85:1));if(c.cook>=1){c.cook=0;c.stock++}}else c.cook=0}
     m.seats.forEach((g,i)=>{
       if(!g)return;g.age+=dt;
       if(g.gone){g.gone+=dt;if(g.gone>.75)m.seats[i]=null;return}
       if(g.age>.5)g.wait-=dt/(p.patience*(1+.35*(g.all-1))*(m.party?3:1));
       if(g.wait<=0){g.gone=.01;m.lost++;m.chain=0;say('leave',{seat:i})}
     });
     const open=m.seats.some(g=>!g);
     if((m.next-=dt)<=0&&open&&m.left>1.5){guest();m.next=p.gap*(m.party?.4:m.left<14?.62:1)*(.75+dice()*.5)}
     if(!m.left&&m.seats.every(g=>!g||g.gone))close();else if(!m.left&&(m.over=(m.over||0)+dt)>6)close()
   };
   function close(){
     const over=(m.served-m.lost)/p.goal;
     m.done=m.served>=p.goal?{won:true,stars:over>=1.8?3:over>=1.35?2:1,coins:m.coins}:{won:false}
   }
   return m
 }

 // ---------------------------------------------------------------- picture
 function create(o){
   const {pen,sound,level,first}=o,{TAU,text,round,shade,star,heart,dream,friend,pic}=pen;
   const up=Object.fromEntries(['sign','shelf','recipe'].map(k=>[k,o.up?.(k)||0]));
   const m=model(level,HavenPlay.dice(level*61+17),o.shops,up),fx=o.sparks(240),throws=[],press=m.crates.map(()=>0),shakeX=m.crates.map(()=>0);
   let t=0,L=null,me={x:0,to:0,hop:0},shown=0,rays=0,banner=null,tip=first?'손님이 바라는 것을 톡!':'',tipT=first?7:0,rush=false;
   const shout=(s,color='#fff',sec=1.5)=>banner={s,color,t:0,sec};
   if(!first)shout('손님 '+m.plan.goal+'명!','#fff3b0');
   function layout(w,h){
     // A phone on its side has no height to spare: one long row of crates.
     const flat=h<480&&w>h,n=m.crates.length,cols=flat?n:n===4?2:3,rows=Math.ceil(n/cols),pad=12,W=Math.min(w,flat?760:560),x0=(w-W)/2;
     const ch=flat?h*.27:Math.min(rows===1?168:140,(h*.38)/rows),cw=(W-pad*(cols+1))/cols,top=h-rows*(ch+pad)-14;
     L={w,h,cols,rows,cw,ch,top,pad,x0,W,seatY:top-(flat?h*.115:Math.max(64,h*.1)),size:Math.min(150,h*(flat?.25:.17),W/m.seats.length*1.16)};
     L.box=i=>({x:x0+pad+(i%cols)*(cw+pad)+(i>=n-n%cols&&n%cols?(cols-n%cols)*(cw+pad)/2:0),y:top+Math.floor(i/cols)*(ch+pad)});
     L.seat=i=>x0+W*(i+.5)/m.seats.length
   }
   const ON={
     come(e){sound(e.vip?'roll':'chirp');if(e.vip)shout('단체 손님!','#ffe58a');else if(e.gold)fx.burst(L.seat(e.seat),L.seatY-60,10,{kind:'star',color:'#ffd84a',r:8,speed:130})},
     nobody(e){sound('invalid');shakeX[e.i]=.3},
     empty(e){sound('swap');shakeX[e.i]=.3},
     give(e){sound('swish');press[e.i]=1;const b=L.box(e.i);me.to=b.x+L.cw/2;me.hop=1;throws.push({i:e.i,seat:e.seat,x:b.x+L.cw/2,y:b.y+L.ch*.4,t:0})},
     pay(e){
       const x=L.seat(e.seat),y=L.seatY-L.size*.9;sound('sale');sound('pop',Math.min(8,e.chain));
       fx.burst(x,y+40,8+Math.min(16,e.pay*2),{kind:'pic',s:'coin',r:11,speed:210,up:150,g:520});fx.burst(x,y+30,5,{kind:'heart',color:'#ff7fa0',r:10,speed:100,up:90,g:20});
       fx.say(x,y,'+'+e.pay,28+Math.min(18,e.pay),'#ffe14a','#a8541a');
       if(e.chain>=3)fx.say(L.w/2,L.h*.24,e.chain+'연속!',26+Math.min(20,e.chain),'#fff','#d0426a');if(e.vip||e.gold)o.flash(.25);if(e.vip){o.shake(10);sound('cheer')}
     },
     party(){sound('power');sound('curtain');o.shake(14);o.flash(.6);o.hold(.2);shout('잔치다!','#ffe14a',2.2);for(let i=0;i<60;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*160,vy:170+Math.random()*120,vx:(Math.random()-.5)*60,life:2.4,r:9,spin:5,color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'][i%5]})},
     partyend(){sound('settle')},break(){},
     leave(e){sound('lose');fx.say(L.seat(e.seat),L.seatY-L.size,'다음에 올게요',20,'#fff','#5a6a94')}
   };
   function tick(dt,_,w,h){
     t+=dt;layout(w,h);m.step(dt);
     for(const e of m.events)ON[e.k]?.(e);m.events.length=0;
     if(!rush&&m.left<14){rush=true;shout('손님이 몰려와요!','#ffb0c4');sound('clock')}
     fx.tick(dt);tipT=Math.max(0,tipT-dt);if(banner&&(banner.t+=dt)>banner.sec)banner=null;
     press.forEach((v,i)=>{press[i]=Math.max(0,v-dt*5);shakeX[i]=Math.max(0,shakeX[i]-dt)});
     for(const q of throws)q.t+=dt*3.6;for(let i=throws.length-1;i>=0;i--)if(throws[i].t>=1){const q=throws[i];fx.burst(L.seat(q.seat),L.seatY-L.size*.5,5,{kind:'star',color:'#fff3b0',r:6,speed:110});throws.splice(i,1)}
     if(!me.to)me.x=me.to=w/2;me.x+=(me.to-me.x)*Math.min(1,dt*12);me.hop=Math.max(0,me.hop-dt*3.4);
     shown+=(m.coins-shown)*Math.min(1,dt*8);rays+=((m.party>0?1:0)-rays)*Math.min(1,dt*4)
   }
   function down(x,y){
     if(!L)return;
     const i=m.crates.findIndex((_,k)=>{const b=L.box(k);return x>=b.x-6&&x<=b.x+L.cw+6&&y>=b.y-6&&y<=b.y+L.ch+6});
     if(i>=0){m.give(i);tipT=Math.min(tipT,2);return}
     // Tapping a guest hands over the first thing they are still waiting for.
     const s=m.seats.findIndex((g,k)=>g&&!g.gone&&Math.abs(x-L.seat(k))<L.size*.5&&y<L.seatY+30&&y>L.seatY-L.size*2);
     if(s>=0){const g=m.seats[s],k=g.wants.find(q=>m.crates[q].stock||m.party);if(k!=null){m.give(k)}}
   }
   function draw(c,w,h){
     if(!L)layout(w,h);
     let g=c.createLinearGradient(0,0,0,h*.7);g.addColorStop(0,rays>.5?'#ff9fc4':'#6cc4f7');g.addColorStop(1,'#fff0d0');c.fillStyle=g;c.fillRect(0,0,w,h);
     if(rays>.02){c.save();c.globalAlpha=rays*.5;c.translate(w/2,L.seatY-60);c.rotate(t*.35);for(let i=0;i<16;i++){c.fillStyle=['#ffe14a','#ff8fb5','#8fe0ff','#b7f08a'][i%4];c.beginPath();c.moveTo(0,0);c.arc(0,0,h,i*TAU/16,(i+.55)*TAU/16);c.fill()}c.restore()}
     else for(let i=0;i<4;i++){const x=((i*.31+t*.008)%1.3-.15)*w,y=h*(.1+i*.055),s=24+i*5;c.fillStyle='#ffffffc4';c.beginPath();c.arc(x,y,s,0,TAU);c.arc(x+s,y+5,s*.75,0,TAU);c.arc(x-s,y+6,s*.7,0,TAU);c.fill()}
     const sky=L.seatY-L.size*1.9;if(sky>190){c.globalAlpha=.9;pic(c,'deco11',w*.5,sky*.62,Math.min(150,sky*.42));c.globalAlpha=1;pic(c,'festival1',w*.17+Math.sin(t*.5)*8,sky*.72+Math.sin(t*.9)*9,Math.min(150,sky*.44));pic(c,'deco10',w*.84,sky*.92,Math.min(170,sky*.5))}
     // rows of little shops behind, then bunting
     const base=L.seatY-6;m.crates.forEach((q,i)=>{const n=m.crates.length,x=w*(i+.5)/n;if(q.own&&q.shop)pic(c,q.shop,x,base-L.size*.55-Math.min(200,w/n*1.6)*.34,Math.min(200,w/n*1.6));else pic(c,i%2?'deco5':'grove0',x,base-60,128)});
     g=c.createLinearGradient(0,base-26,0,L.top);g.addColorStop(0,'#c2ec86');g.addColorStop(1,'#93d358');c.fillStyle=g;c.beginPath();c.moveTo(0,base);c.quadraticCurveTo(w/2,base-34,w,base);c.lineTo(w,h);c.lineTo(0,h);c.fill();
     for(let i=0;i<13;i++){const x=w*(i+.5)/13,y=104+Math.sin(i/12*Math.PI)*26+Math.sin(t*3+i)*2;c.fillStyle=['#ff7fa0','#ffd23c','#7fd6ff','#9be05f','#c29bff'][i%5];c.beginPath();c.moveTo(x-w/28,y);c.lineTo(x+w/28,y);c.lineTo(x,y+w/17);c.fill()}
     // guests with their bubbles
     m.seats.forEach((q,i)=>{
       if(!q)return;
       const x0=L.seat(i),come=Math.min(1,q.age/.4),out=q.gone?Math.min(1,q.gone/.75):0,x=x0+(1-come)*w*.5*(i<m.seats.length/2?-1:1)+(q.gone&&!q.happy?out*w*.4:0);
       const hop=q.gone&&q.happy?Math.abs(Math.sin(q.gone*13))*30:q.age<.4?Math.abs(Math.sin(q.age*16))*10:q.wait<.3?Math.sin(t*28)*2:Math.abs(Math.sin(t*2.4+i))*3,s=L.size*(q.vip?1.16:1);
       c.save();c.globalAlpha=q.gone?1-Math.max(0,out-.6)*2.5:1;shade(c,x,L.seatY+3,s*.3,s*.09,.2);
       if(q.gold||q.vip)pen.glow(c,x,L.seatY-s*.5,s*.8,'rgba(255,224,90,.75)');
       friend(c,q.who,x,L.seatY-hop,s,{step:q.age<.4||q.gone?t*10:t*2,flip:i>=m.seats.length/2});
       if(q.gold)star(c,x+s*.3,L.seatY-s*.86,11,'#ffd84a','#e08a12',Math.sin(t*4)*.3);
       if(!q.gone&&come===1){
         const n=q.wants.length,iw=Math.min(40,L.W/m.seats.length*.4),bw=(n>2?2:n)*iw+18,bh=(n>2?2:1)*iw+24,by=L.seatY-s-bh-2+Math.sin(t*3+i)*2,low=q.wait<.35;
         round(c,x-bw/2,by,bw,bh,16);c.fillStyle='#fff';c.save();c.shadowColor='#5b2c0c55';c.shadowBlur=8;c.shadowOffsetY=3;c.fill();c.restore();c.beginPath();c.moveTo(x-9,by+bh-2);c.lineTo(x+9,by+bh-2);c.lineTo(x,by+bh+11);c.fill();
         if(low){c.lineWidth=4;c.strokeStyle='#ff7a8f';round(c,x-bw/2,by,bw,bh,16);c.stroke()}
         q.wants.forEach((k,j)=>pic(c,m.crates[k].art,x+(n===1?0:((j%2)-.5)*iw),by+8+iw/2+Math.floor(j/2)*iw,iw*.94));
         round(c,x-bw/2+9,by+bh-13,bw-18,7,4);c.fillStyle='#eadfca';c.fill();round(c,x-bw/2+9,by+bh-13,Math.max(6,(bw-18)*q.wait),7,4);c.fillStyle=low?'#ff6a7f':q.wait<.65?'#ffb93a':'#76cf4c';c.fill()
       }
       c.restore()
     });
     // the counter, and Dream running behind the crates
     c.fillStyle='#c98a55';round(c,-10,L.seatY+8,w+20,L.top-L.seatY-14,8);c.fill();c.fillStyle='#f0c48c';round(c,-10,L.seatY+4,w+20,14,7);c.fill();
     for(let i=0;i<Math.ceil(w/44);i++){c.fillStyle=i%2?'#fff':'#ff8fae';c.beginPath();c.moveTo(i*44,L.seatY+17);c.lineTo(i*44+44,L.seatY+17);c.arc(i*44+22,L.seatY+17,22,0,Math.PI);c.fill()}
     dream(c,me.x,L.top-1-Math.sin(me.hop*Math.PI)*24,104,{dx:me.to-me.x,dy:.2,step:t*9,pose:Math.abs(me.to-me.x)>8?'':m.party?'hello':'rest'});
     m.crates.forEach((q,i)=>{
       const b=L.box(i),x=b.x+(shakeX[i]?Math.sin(t*60)*5:0),y=b.y+press[i]*5,wanted=m.seats.some(s=>s&&!s.gone&&s.wants.includes(i)),none=!q.stock&&!m.party;
       round(c,x,y+6,L.cw,L.ch-2,22);c.fillStyle='#b9762f';c.fill();round(c,x,y,L.cw,L.ch-4,22);const k=c.createLinearGradient(0,y,0,y+L.ch);k.addColorStop(0,m.party?'#fff3a8':wanted?'#fffdf2':'#fff3da');k.addColorStop(1,m.party?'#ffc85a':wanted?'#ffe3a0':'#f3dcb0');c.fillStyle=k;c.fill();
       if(wanted&&!none){c.lineWidth=4+Math.sin(t*7)*1.2;c.strokeStyle='#ffb52e';c.stroke()}
       const s=Math.min(L.ch*.72,L.cw*.62)*(1+press[i]*.16+(m.party?.05*Math.sin(t*10+i):0));c.globalAlpha=none?.4:1;pic(c,q.art,x+L.cw/2,y+L.ch*.43,s);c.globalAlpha=1;
       if(none){c.lineWidth=7;c.strokeStyle='#ffffffb0';c.beginPath();c.arc(x+L.cw/2,y+L.ch*.43,s*.42,0,TAU);c.stroke();c.strokeStyle='#ff9d3a';c.beginPath();c.arc(x+L.cw/2,y+L.ch*.43,s*.42,-Math.PI/2,-Math.PI/2+TAU*q.cook);c.stroke()}
       for(let j=0;j<m.plan.cap;j++){c.fillStyle=j<q.stock||m.party?'#ff8a3d':'#d9c39a';c.beginPath();c.arc(x+L.cw/2+(j-(m.plan.cap-1)/2)*14,y+L.ch-17,4.6,0,TAU);c.fill()}
     });
     for(const q of throws){const x=q.x+(L.seat(q.seat)-q.x)*q.t,y=q.y+(L.seatY-L.size*.5-q.y)*q.t-Math.sin(q.t*Math.PI)*70;c.save();c.translate(x,y);c.rotate(q.t*6);pic(c,m.crates[q.i].art,0,0,46);c.restore()}
     fx.draw(c);
     if(banner){const k=Math.min(1,banner.t*5),q=banner.t>banner.sec-.3?(banner.sec-banner.t)/.3:1;c.globalAlpha=Math.max(0,q);text(c,banner.s,w/2,h*.2,Math.min(48,w*.11)*(k<1?.5+k*.65:1+.04*Math.sin(t*9)),banner.color,'#a8385a',.2);c.globalAlpha=1}
     if(tipT>0){const s=Math.min(21,w*.052);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h*.16;round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f2';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   return {model:m,tick,draw,down,get over(){return m.done&&{...m.done,title:m.done.won?'장사 잘했다!':'조금만 더!',line:'손님 '+m.served+'명'+(m.done.won?(m.best>4?' · 최고 '+m.best+'연속':''):' / '+m.plan.goal+'명'),pic:'worried'}},
     hud:()=>'<span class="plClock'+(m.left<10?' low':'')+'"><i style="width:'+Math.round(100*m.left/m.plan.time)+'%"></i><b>'+Math.ceil(m.left)+'초</b></span><span class="plSave">♥ '+m.served+' / '+m.plan.goal+'</span><span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({PARTY,LENT,plan,goods,model,create})
})();
