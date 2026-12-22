// 황무지 가꾸기: every village starts as bare, cracked land. Three things
// bring the green back: the village level, every building (the land around
// it wakes up) and the wild spots Dream clears on foot with a little water.
// town-terrain.js asks `land(S)` how green each place is and paints it.
// Cleared spots are saved per village in S.wild = {page:[spot ids]}.
globalThis.HavenWild=(()=>{
 'use strict';
 const TOTAL=24,WATER=2,TAU=Math.PI*2;
 // How much of the land the level alone has woken, from level 1 to 10.
 const SHARE=[0,0,.08,.18,.3,.44,.6,.76,.9,1,1];
 const KINDS={
   rock:{name:'돌무더기',sound:'stone',gain:{stone:4},after:'꽃밭'},
   stump:{name:'마른 그루터기',sound:'knock',gain:{wood:4},after:'꽃나무'},
   thorn:{name:'가시덤불',sound:'snip',gain:{flower:4},after:'꽃덤불'},
   dust:{name:'갈라진 밭',sound:'dig',gain:{wheat:5},after:'밀밭'},
   cart:{name:'부서진 수레',sound:'knock',gain:{fruit:3},coins:5,after:'쉼터'}
 };
 const ORDER=['rock','stump','thorn','dust','rock','thorn','cart','stump','dust'];
 const PRIZES={6:15,12:25,18:40,24:80};
 const near=(a,x,y)=>Math.hypot((a.x-x)*2,a.y-y);
 const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const memo=new Map();
 function toRoad(x,y){
   let d=1e9;
   for(const path of TownPlan.roads)for(let i=1;i<path.length;i++){
     const [a,b]=path[i-1],[u,v]=path[i],dx=(u-a)*2,dy=v-b,l=dx*dx+dy*dy||1;
     const t=Math.max(0,Math.min(1,((x-a)*2*dx+(y-b)*dy)/l));
     d=Math.min(d,Math.hypot((x-a)*2-t*dx,y-b-t*dy))
   }
   return d
 }
 // The spots of the village on screen: clear of houses, streets and water,
 // spread out, some on either side of the rivers. Nearest first.
 function spots(){
   const page=TownPlan.page||0;
   if(memo.has(page))return memo.get(page);
   const rand=random(0x51f15e^Math.imul(page+3,0x9e3779b1)),list=[],room=[6,12,6],start=TownPlan.start;
   for(let gap=15;gap>=7&&list.length<TOTAL;gap-=1.6)for(let i=0;i<1400&&list.length<TOTAL;i++){
     const x=4+rand()*92,y=15+rand()*76,side=TownPlan.area(x,y),{w,e}=TownPlan.bank(y);
     if(!room[side]||[w,e].some(b=>x>b[0]-2.6&&x<b[1]+2.6)||near(start,x,y+6)<15)continue;
     if(TownPlan.places.some(p=>near(p,x,y+1)<(p.big?7.4:5.4))||TownPlan.props.some(p=>near(p,x,y+1)<7.6)||
       TownPlan.stops.some(p=>near(p,x,y)<5)||list.some(p=>near(p,x,y)<gap)||toRoad(x,y)<1.9)continue;
     room[side]--;list.push({x,y,side})
   }
   list.sort((a,b)=>near(a,start.x,start.y)-near(b,start.x,start.y));
   list.forEach((p,i)=>Object.assign(p,{i,kind:ORDER[(i+page)%ORDER.length]}));
   memo.set(page,list);return list
 }
 const cleared=S=>{const a=S?.wild?.[TownPlan.page||0];return Array.isArray(a)?a.filter(i=>Number.isInteger(i)&&i>=0&&i<spots().length):[]};
 const share=S=>SHARE[Math.max(1,Math.min(10,S?.level||1))];
 // Green blobs in a fixed order, starting round the square, so land that has
 // woken never dries out again.
 function blobs(){
   const key='b'+(TownPlan.page||0);
   if(memo.has(key))return memo.get(key);
   const rand=random(0x7a3c1^Math.imul((TownPlan.page||0)+1,0x5bd1e995)),s=TownPlan.start,list=[];
   for(let i=0;i<170;i++){
     const x=rand()*102-1,y=rand()*102-1;
     list.push({x,y,r:10+rand()*8,o:near(s,x,y)*.75+rand()*55})
   }
   list.sort((a,b)=>a.o-b.o);memo.set(key,list);return list
 }
 // Everything green now, and `at(x,y)`: 0 on bare ground, 1 in the green.
 function land(S){
   const part=share(S);
   if(part>=1)return null;
   const all=blobs(),list=all.slice(0,Math.round(all.length*part)),done=new Set(cleared(S));
   (S.places||[]).forEach((p,i)=>{const at=TownPlan.places[i];if(p&&at)list.push({x:at.x,y:at.y-1,r:(at.big?15:9)+2*((p.lv||1)-1)})});
   for(const p of spots())if(done.has(p.i))list.push({x:p.x,y:p.y,r:11});
   return {list,at:(x,y)=>{
     let g=0;
     for(const b of list){const d=near(b,x,y)/b.r;if(d<1)g=Math.max(g,Math.min(1,(1-d)*2.4))}
     return g
   }}
 }
 // Neighbouring houses and stalls stand in ruins until the village can feed
 // them. The nearest come back first; the last at level nine.
 function arrivals(){
   const key='a'+(TownPlan.page||0);
   if(memo.has(key))return memo.get(key);
   const s=TownPlan.start,out=TownPlan.props.map(()=>1);
   const order=TownPlan.props.map((p,i)=>({i,d:near(p,s.x,s.y),k:p.kind})).filter(p=>!['fountain','jetty'].includes(p.k)).sort((a,b)=>a.d-b.d);
   order.forEach((p,n)=>out[p.i]=2+Math.min(7,Math.floor(n*8/order.length)));
   memo.set(key,out);return out
 }
 const returning=level=>arrivals().filter(l=>l===level&&l>1).length;
 const sign=S=>[TownPlan.page||0,cleared(S).join('.'),(S.places||[]).map(p=>p?p.lv||1:0).join('')].join('|');
 function percent(S){
   if(share(S)>=1&&cleared(S).length===spots().length)return 100;
   const built=(S.places||[]).filter(Boolean).length;
   return Math.min(99,Math.round(50*share(S)+30*cleared(S).length/(spots().length||1)+20*Math.min(1,built/18)))
 }

 // ------------------------------------------------------------------ pictures
 // 100 units wide, standing on y=0, like TownGroves.draw.
 const HEIGHT={dead:142,bramble:70,rock:74,stump:84,thorn:78,dust:62,cart:82,ruin:92,crates:74};
 function draw(c,kind,x,y,width,seed=0){
   const rand=random(Math.imul(seed+7,2654435761)>>>0);
   c.save();c.translate(x,y);c.scale(width/100,width/100);c.lineCap=c.lineJoin='round';
   const oval=(x,y,a,b,col,t=0)=>{c.beginPath();c.ellipse(x,y,a,b,t,0,TAU);c.fillStyle=col;c.fill()};
   const poly=(col,pts,edge)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.6;c.stroke()}};
   const line=(col,w,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
   const shade=(a,b,...cols)=>{const g=c.createLinearGradient(0,a,0,b);cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g};
   const floor=(rx=42)=>oval(0,-8,rx,8,'#4a2c1a40');
   const stone=(x,y,a,b)=>{
     oval(x+1,y+b*.55,a*1.02,b*.55,'#4a2c1a55');oval(x,y,a,b,shade(y-b,y+b,'#e9e3d6','#b9b0a4','#857b76'));
     oval(x-a*.28,y-b*.38,a*.42,b*.26,'#fffaf0aa',-.3);line('#6f665f66',1.4,x+a*.1,y+b*.1,x+a*.36,y+b*.36,x+a*.3,y+b*.62)
   };
   const twig=(x,y,len,a,w,col,depth)=>{
     const u=x+Math.cos(a)*len,v=y+Math.sin(a)*len;
     line('#5e3f2c',w+1.6,x,y,u,v);line(col,w,x,y,u,v);
     if(depth)for(const s of [-1,1])twig(u,v,len*(.62+rand()*.16),a+s*(.42+rand()*.32),w*.6,col,depth-1)
   };
   if(kind==='dead'){
     floor(30);
     poly(shade(-60,0,'#a98262','#8a6247','#6b4632'),[[-9,-4],[-5,-30],[-6,-58],[4,-58],[5,-28],[11,-4]],'#5e3f2c');
     twig(-3,-54,24,-2.1,5.4,'#9a7252',2);twig(2,-55,27,-1.05,5.4,'#a57d5c',2);twig(0,-56,30,-1.57+rand()*.3-.15,4.6,'#9a7252',1);
     oval(1,-30,3,4.6,'#553524');
     for(let i=0;i<4;i++)oval(rand()*60-30,-4-rand()*5,2.6,1.6,'#c08a45',rand()*3)
   }else if(kind==='bramble'||kind==='thorn'){
     floor(40);
     const n=kind==='thorn'?13:8;
     for(let i=0;i<n;i++){
       const a=-2.9+i*(2.65/(n-1)),r=30+rand()*14,X=Math.cos(a)*r*1.15,Y=Math.sin(a)*r-6;
       c.beginPath();c.moveTo(X*.12,-5);c.quadraticCurveTo(X*.4,Y*1.25,X,Y);
       c.strokeStyle='#5f4a2a';c.lineWidth=5;c.stroke();c.strokeStyle=['#a08a4c','#8b7a45','#b39a5a'][i%3];c.lineWidth=3;c.stroke();
       if(kind==='thorn')for(const t of [.45,.7,.92]){const px=X*t,py=-5+(Y+5)*t*1.05;line('#efe0b0',2.2,px,py,px+(i%2?5:-5),py-5)}
     }
     if(kind==='thorn')for(const [a,b] of [[-20,-26],[14,-33],[27,-17]]){oval(a,b,4.6,4.6,'#8d4a5e');oval(a-1.3,b-1.5,1.5,1.4,'#e9a9ba')}
   }else if(kind==='rock'){
     floor(44);stone(-20,-17,21,15);stone(21,-15,20,13);stone(1,-35,19,15);stone(-31,-7,10,7);stone(33,-5,9,6);
     line('#b59a4a',2.6,-6,-6,-10,-15);line('#b59a4a',2.6,-4,-6,-3,-17);line('#b59a4a',2.6,-2,-6,3,-14)
   }else if(kind==='stump'){
     floor(40);
     poly(shade(-46,0,'#b98a62','#94694a','#6f4a33'),[[-25,-3],[-20,-42],[20,-42],[26,-3],[12,-8],[0,-2],[-12,-8]],'#5e3f2c');
     oval(0,-43,21,9,'#5e3f2c');oval(0,-44,19.5,7.8,'#e6c08a');oval(0,-44,13,5,'#cf9f68');oval(0,-44,7,2.6,'#e6c08a');
     line('#6f4a33',2,-9,-34,-11,-16);line('#6f4a33',2,8,-32,9,-14);
     twig(21,-28,16,-.8,4,'#a57d5c',1);
     for(const [a,b] of [[-34,-5],[31,-3]])oval(a,b,5,2.4,'#c08a45',.4)
   }else if(kind==='dust'){
     oval(0,-20,47,20,'#6f452a88');oval(0,-22,45,18,shade(-40,-4,'#b37b4b','#9a6438'));
     for(let i=-2;i<=2;i++){
       const p=y=>i*17+(y+22)*.16;
       line('#7a4a2a',5,p(-37)+0,-37+Math.abs(i)*3,p(-7),-7-Math.abs(i)*3);line('#cf9a63',2,p(-37)+3.4,-36+Math.abs(i)*3,p(-7)+3.4,-8-Math.abs(i)*3)
     }
     for(const [a,b] of [[-26,-24],[-6,-17],[14,-28],[30,-19]]){line('#c9a84f',2.6,a,b,a-2,b-13);line('#c9a84f',2.6,a,b-6,a+6,b-12);oval(a-2,b-14,2.6,3.6,'#a98936',.3)}
   }else if(kind==='cart'){
     floor(44);
     poly('#8f5f3c',[[-38,-22],[30,-34],[36,-18],[-32,-6]],'#5e3f2c');poly('#b98352',[[-38,-22],[30,-34],[31,-42],[-39,-31]],'#5e3f2c');
     line('#5e3f2c',2,-16,-35,-14,-10);line('#5e3f2c',2,8,-39,11,-14);
     const wheel=(x,y,r,t)=>{c.save();c.translate(x,y);c.rotate(t);c.beginPath();c.ellipse(0,0,r,r*.94,0,.5,TAU);c.strokeStyle='#5e3f2c';c.lineWidth=7;c.stroke();c.strokeStyle='#c98f58';c.lineWidth=4;c.stroke();
       for(let i=0;i<5;i++)line('#8f5f3c',3,0,0,Math.cos(i*1.26+1)*r*.85,Math.sin(i*1.26+1)*r*.8);oval(0,0,4,4,'#5e3f2c');c.restore()};
     wheel(-20,-14,13,.3);wheel(38,-9,11,1.4);line('#a57d5c',5,-38,-26,-46,-8);
     oval(6,-46,9,7,'#d8b98a');line('#8f6a45',1.6,0,-48,12,-47)
   }else if(kind==='ruin'){
     // Four broken walls and a fallen beam: a house waiting for its people.
     oval(0,-12,48,11,'#4a2c1a4a');
     const wall='#dcc6a2',dark='#a98d6a',edge='#6b4f3a';
     poly(dark,[[-34,-18],[-34,-58],[-26,-62],[-19,-52],[-8,-56],[-2,-44],[10,-50],[18,-38],[28,-46],[36,-40],[36,-18]],edge);
     poly(shade(-60,-6,'#f0dfc0',wall,'#bfa680'),[[-42,-6],[-42,-50],[-36,-58],[-29,-50],[-24,-40],[-14,-34],[-14,-6]],edge);
     poly(shade(-50,-6,'#f0dfc0',wall,'#bfa680'),[[16,-6],[16,-24],[23,-32],[30,-30],[36,-44],[43,-38],[43,-6]],edge);
     c.beginPath();c.roundRect(-34,-40,11,13,3);c.fillStyle='#6b4f3a';c.fill();line('#cdb48c',2,-28.5,-40,-28.5,-27);
     line(edge,7.6,-16,-10,30,-60);line('#9c6b45',4.8,-16,-10,30,-60);line(edge,6.6,-26,-60,12,-14);line('#b58155',4,-26,-60,12,-14);
     for(const [a,b,w] of [[-6,-8,8],[5,-6,7],[12,-10,6]]){c.beginPath();c.roundRect(a-w/2,b-4,w,6,2);c.fillStyle='#d9a072';c.fill();c.strokeStyle=edge;c.lineWidth=1.2;c.stroke()}
     line('#a08a4c',2.6,-38,-5,-41,-15);line('#a08a4c',2.6,-36,-5,-34,-16);line('#a08a4c',2.6,38,-5,42,-14);line('#a08a4c',2.6,36,-5,33,-13)
   }else if(kind==='crates'){
     oval(0,-9,44,9,'#4a2c1a4a');
     const crate=(x,y,s,t)=>{c.save();c.translate(x,y);c.rotate(t);c.beginPath();c.roundRect(-s/2,-s,s,s,3);c.fillStyle=shade(-s,0,'#d3a06b','#a87446');c.fill();c.strokeStyle='#6b4630';c.lineWidth=2;c.stroke();
       line('#7a5236',2.4,-s*.38,-s*.88,s*.38,-s*.12);line('#e9c08c',1.6,-s*.4,-s*.66,s*.4,-s*.66);c.restore()};
     crate(-20,-5,28,-.06);crate(16,-4,25,.1);crate(-6,-32,23,.24);
     line('#6b4630',5.4,24,-6,38,-46);line('#c98f58',3,24,-6,38,-46);
     poly('#c86f6a',[[38,-46],[10,-40],[16,-30],[22,-37],[28,-28]],'#7a4340');
     oval(-38,-6,5,4,'#c9a84f')
   }
   c.restore()
 }

 // ------------------------------------------------------------------ on the map
 function create(o){
   const {S,save,toast,flyGains,render,celebrate,count}=o;
   const pictures={};let drawn='',busy=false,told=false;
   function picture(kind){
     if(pictures[kind])return pictures[kind];
     const c=document.createElement('canvas'),k=2.4;
     c.width=100*k;c.height=(HEIGHT[kind]+6)*k;
     draw(c.getContext('2d'),kind,50*k,(HEIGHT[kind]+2)*k,96*k,3);
     return pictures[kind]=c.toDataURL('image/png')
   }
   const root=()=>document.getElementById('wilds');
   function paint(){
     const box=root();if(!box)return;
     const open=o.ready(),done=new Set(cleared(S)),key=open?sign(S):'';
     if(key===drawn)return;drawn=key;
     box.innerHTML=open?spots().filter(p=>!done.has(p.i)).map(p=>
       '<button class="wild '+p.kind+'" data-act="wild" data-i="'+p.i+'" data-x="'+p.x+'" data-y="'+p.y+'" style="left:'+p.x+'%;top:'+p.y+'%;z-index:'+(Math.round(p.y*10)-2)+'" aria-label="'+KINDS[p.kind].name+' 가꾸기">'+
       '<img alt="" src="'+picture(p.kind)+'"></button>').join(''):''
   }
   function work(i){
     const p=spots()[i],el=root()?.querySelector('[data-i="'+i+'"]');
     if(!p||busy||cleared(S).includes(i))return;
     const k=KINDS[p.kind];
     if((S.res.water||0)<WATER){
       o.hero()?.say('물이 필요해요!');
       toast('물 '+WATER+'개를 주면 '+k.name+' 자리에 초록이 돋아요. 우물에서 거두거나 퍼즐에서 모아 봐요!',3200);return
     }
     busy=true;S.res.water-=WATER;
     const hit=n=>{
       el?.classList.remove('hit');if(el)void el.offsetWidth;el?.classList.add('hit');
       o.hero()?.hop();o.sound(k.sound);if(n===2)o.sound('water');
       if(n<2)return setTimeout(()=>hit(n+1),o.calm()?1:300);
       setTimeout(()=>finish(p,k,el),o.calm()?1:260)
     };
     hit(0)
   }
   function finish(p,k,el){
     busy=false;
     S.wild={...S.wild,[TownPlan.page||0]:[...cleared(S),p.i]};
     for(const [r,n] of Object.entries(k.gain))S.res[r]=(S.res[r]||0)+n;
     if(k.coins&&S.market)S.market.coins+=k.coins;
     const n=cleared(S).length,prize=PRIZES[n]||(n===spots().length?PRIZES[24]:0);
     if(prize&&S.market)S.market.coins+=prize;
     if(n===6||n===18)o.award?.(1,'황무지 '+n+'곳을 가꾼 선물');
     count('wild');save();
     const r=el?.getBoundingClientRect();
     if(r){celebrate(r.left+r.width/2,r.top+r.height/2,prize?110:36);flyGains(k.gain,el)}
     globalThis.VillageFX?.grow?.(p.x,p.y);
     o.sound(prize?'win':'sprout');o.hero()?.say(prize?'아멘!':['초록이다!','꽃이 피었어!','좋아요!'][n%3]);
     el?.remove();
     toast(prize?n+'곳을 가꿨어요! 선물 금화 +'+prize:k.name+' 자리가 '+k.after+'이 됐어요 · 가꾼 자리 '+n+' / '+spots().length,2600);
     // Let the flowers open before the ground is painted again.
     setTimeout(render,o.calm()?1:420)
   }
   // The first time Dream passes one, he wonders about it aloud.
   function tick(x,y){
     if(told||!o.ready()||cleared(S).length)return;
     if(spots().some(p=>near(p,x,y)<7)){told=true;o.hero()?.say('여기 가꿔 볼까?',2200)}
   }
   return {paint,work,tick}
 }
 return Object.freeze({TOTAL,WATER,KINDS,HEIGHT,PRIZES,spots,cleared,land,arrivals,returning,percent,sign,draw,create})
})();
