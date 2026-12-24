// 문 안쪽: every home, shop and cottage can be entered. A room is a doll's
// house baked from toy models (village3d/rooms.mjs); Dream walks about in it
// with the same stick, talks to whoever lives there and tries the furniture.
// Room units: x from the middle, z -4..4.6 (the door is at the front), y up.
// A room may be round, have raised floors with steps, a wall across it, or
// stairs to a second one: it is shaped like its house outside.
globalThis.HavenHouse=(()=>{
 'use strict';
 const {view,rooms}=globalThis.HousePlans,VH=view.h,SPEED=5.2,TAU=Math.PI*2;
 // ------------------------------------------------------------ the camera
 const F=(()=>{const [,py,pz]=view.at,[,ty,tz]=view.to,dy=ty-py,dz=tz-pz,n=Math.hypot(dy,dz);return {py,pz,fy:dy/n,fz:dz/n,k:VH/2/Math.tan(view.fov*Math.PI/360)}})();
 function project(x,y,z,w=view.w){
   const a=y-F.py,b=z-F.pz,s=F.k/(a*F.fy+b*F.fz);
   return [w/2+x*s,VH/2-(b*F.fy-a*F.fz)*s,s]
 }
 // ------------------------------------------------------------- the houses
 const SHOPS=['bakery','juice','florist','post','observatory'],PLAIN=['cosy','weave','music'];
 // Who lives in the little cottages along the lanes: [name, picture row].
 const FAMILY=[['솜이',0],['밤이',1],['해솔',2],['나비',3],['동동',4],['콩이',5],['노을',6],['단비',7]];
 const TALK=[
   ['어서 와! 신발은 거기 두면 돼.','창가 자리가 제일 따뜻해.','오늘 우물물이 참 달더라.'],
   ['수프가 막 끓었어. 냄새 좋지?','비 오는 날엔 난로 옆이 최고야.','혼자 먹으면 심심했는데, 네가 왔네!'],
   ['북소리가 들리면 나도 발을 굴러!','어제는 별이 쏟아질 것 같았어.','문은 늘 열려 있어. 또 와!'],
   ['이불을 햇볕에 말렸더니 구름 같아.','마을이 초록이 되니 새가 돌아왔어.','고마운 사람 얼굴을 떠올리고 있었어.'],
   ['빵 반쪽은 네 몫이야.','꽃씨를 나눠 줄 친구를 찾고 있어.','여기 오래 살고 싶어졌어.'],
   ['노래 하나 불러 줄까? 랄라!','예쁜 돌을 주웠어. 나중에 보여 줄게.','집에 온 걸 환영해!'],
   ['편지를 쓰는 중이야. 받는 이는 비밀!','의자에 앉아 봐. 삐걱 소리도 정겨워.','내일도 해가 뜬대. 신난다!'],
   ['낮잠이 솔솔 오는 집이야.','먼 길 온 친구를 재워 준 적이 있어.','네가 오면 집이 더 환해져.']
 ];
 const GUEST=['뭘 고를까? 다 좋아 보여!','여기 단골이야, 나.','친구 줄 선물을 사러 왔어.','냄새에 이끌려 들어왔지 뭐야.','한 바퀴만 더 구경하고!','오늘은 두 개 살 거야.'];
 const CALLER=['놀러 왔어! 너도?','차 한 잔 얻어 마시는 중이야.','이 집은 올 때마다 포근해.','얘기하다 보니 시간이 훌쩍!','여기 앉아 있으면 졸음이 솔솔.','다음엔 우리 집에도 와!'];
 // What a piece of furniture does: [word on the key, what flies up, sound, lines].
 const PLAY={
   stairs:['올라가기','','',[]],seesaw:['시소 타기','star','boing',['올라간다!','내려간다!']],pond:['물고기 보기','drop','splash',['뻐끔뻐끔, 안녕!','물고기가 따라와요!']],tree:['흔들기','leaf','swish',['잎사귀가 팔랑!','사과가 빨갛게 익었어요.']],round:['앉기','heart','settle',['폭신한 방석!']],stool:['앉기','heart','settle',['빙글! 딱 맞는 의자.']],
   oven:['굽기','steam','ignite',['노릇노릇, 빵이 부풀어요!','조금만 더 기다려요.']],
   hearth:['불 쬐기','ember','ignite',['발끝까지 따끈따끈!','타닥타닥, 좋은 소리!']],
   bed:['눕기','zzz','settle',['폭신폭신…']],sofa:['앉기','heart','settle',['푹신해!']],hammock:['눕기','zzz','settle',['흔들흔들…']],nest:['눕기','zzz','settle',['둥지가 따뜻해!']],
   table:['차 마시기','steam','water',['호로록, 따뜻하다!','향이 참 좋아요.']],
   shelf:['책 보기','star','page',['그림책이 가득해요!','다음 장이 궁금해요.','누가 책갈피로 꽃잎을 끼워 뒀어요.']],
   drawers:['보기','spark','knock',['가지런히 개어 둔 옷이에요.','손수건에 하트가 수놓였어요.']],
   barrel:['맛보기','heart','pop',['새콤달콤 포도!']],crates:['맛보기','heart','pop',['아삭! 잘 익었어요.']],press:['짜기','drop','splash',['꾹꾹, 주스가 졸졸!']],
   plant:['물 주기','drop','water',['잎이 반짝반짝!','쑥쑥 자라라!']],bamboo:['물 주기','drop','water',['대나무가 쑥쑥!']],buckets:['향 맡기','petal','sprout',['꽃향기가 가득!','킁킁, 봄 냄새!']],
   flour:['만지기','steam','settle',['에취! 밀가루가 폴폴.']],mails:['편지 보기','letter','paper',['답장을 기다리는 편지들!','칸마다 이름이 붙어 있어요.']],parcels:['흔들기','spark','knock',['달그락! 무슨 선물일까?']],
   yarn:['굴리기','heart','roll',['데굴데굴!']],cattree:['흔들기','star','boing',['방울이 딸랑!']],mill:['돌리기','leaf','swish',['바람개비가 빙글빙글!']],
   kitchen:['요리하기','steam','water',['보글보글 수프!','간이 딱 맞아요.']],cookies:['맛보기','heart','pop',['바사삭! 하나만 더…']],candy:['보기','star','twinkle',['달콤한 사탕 나무!']],
   moonlamp:['켜기','star','twinkle',['별이 반짝 켜졌어요!']],lamp:['켜기','spark','tap',['방이 환해졌어요!']],globe:['돌리기','spark','roll',['우리 마을은 어디쯤일까?']],scope:['별 보기','star','twinkle',['별 하나, 별 둘!','저 별은 꼭 하트 같아요.']],
   piano:['치기','note','song',['딩동댕!']],drum:['치기','note','beat',['둥둥!']],loom:['짜기','spark','swish',['무지개 천이 한 줄 늘었어요!']],
   display:['구경하기','heart','tap',['딸기 빵이 방긋!']],basket:['선물 바구니','','',[]],counter:['가게 보기','','tap',[]]
 };
 const REST={bed:[0,1.35,-.2],sofa:[0,.98,.18],nest:[0,.75,0],hammock:[0,1,.1],round:[0,.55,0],stool:[0,.75,0]},SIT=['sofa','round','stool'];
 const SONG=[[72,76,79,84],[76,79,84,88],[74,79,83,86],[72,79,76,84]];
 const pick=(a,n)=>a[n%a.length];
 function init(S){
   const h=S.house&&typeof S.house==='object'?S.house:{};
   S.house={day:typeof h.day==='string'?h.day:'',got:Array.isArray(h.got)?h.got.filter(k=>typeof k==='string').slice(0,80):[]};
   return S.house
 }
 const today=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 // The basket at the door is filled once a day, and now and then is not ready.
 function basket(S,key,rand=Math.random,day=today()){
   const h=init(S);
   if(h.day!==day){h.day=day;h.got=[]}
   if(h.got.includes(key))return {later:true};
   h.got.push(key);
   if(rand()<.3)return {miss:true};
   const list=['wood','stone','wheat','fruit','water','flower'],id=list[Math.min(5,Math.floor(rand()*6))],n=2+Math.floor(rand()*3);
   S.res[id]=(S.res[id]||0)+n;return {id,n}
 }
 // Every door of the village one can go through: where it is and what is behind.
 function doors(S,{BUILD,FOLK,PLACES}){
   const out=[],level=S.level||1;
   PLACES.forEach((pl,i)=>{
     const p=S.places[i];if(!p)return;
     if(p.home!=null&&rooms['home'+p.home])out.push({key:'p'+i,x:pl.x,y:pl.y,room:'home'+p.home,lot:i,who:p.home,name:FOLK[p.home].name+'네 집'});
     else if(SHOPS.includes(p.b))out.push({key:'p'+i,x:pl.x,y:pl.y,room:p.b,lot:i,who:BUILD[p.b].by,shop:true,name:BUILD[p.b].name})
   });
   const due=globalThis.HavenWild?.arrivals()||[];let n=0;
   TownPlan.props.forEach((p,i)=>{
     if(!/^cottage/.test(p.kind))return;
     const k=n++;if((due[i]||1)>level)return;
     const f=FAMILY[(k*3+(TownPlan.page||0))%8];
     out.push({key:'c'+(TownPlan.page||0)+'-'+i,x:p.x,y:p.y,room:PLAIN[(k+(TownPlan.page||0))%3],family:(k*3+(TownPlan.page||0))%8,name:f[0]+'네 집'})
   });
   return out
 }

 // ------------------------------------------------------------- one room
 // The height of the floor: decks, and steps that lead up to them.
 function height(q,x,z){
   for(const [a,b,c,d,h,way] of q.steps||[])if(x>=a&&x<=c&&z>=b&&z<=d)return h*(way==='z'?(d-z)/(d-b):way==='x-'?(c-x)/(c-a):(x-a)/(c-a));
   for(const [a,b,c,d,h] of q.decks||[])if(x>=a&&x<=c&&z>=b&&z<=d)return h;
   return 0
 }
 // Where one can stand. Furniture along a wall also closes the gap behind it,
 // and one side of a deck can only be climbed by its steps.
 function floor(id){
   const q=rooms[id],H=q.w/2;
   const solid=q.blocks.map(([a,b,c,d],i)=>{
     if(i>=q.walls)return [a+.12,b+.1,c-.12,d-.1];
     const x=(a+c)/2;
     if((b+d)/2<-1.6)return [a,-9,c,d];
     return Math.abs(x)>H*.55?[x<0?-9:a,q.steps?b:b-1,x<0?c:9,d]:[a,b,c,d]
   });
   const free=(x,z,r=.32)=>z>-3.3&&z<4.55&&Math.abs(x)<H-.45&&(!q.round||Math.hypot(x,z-q.round[1])<q.round[0]-.5)&&!solid.some(([a,b,c,d])=>x>a-r&&x<c+r&&z>b-r*.6&&z<d+r*.8);
   const step=(x,z,u,v)=>free(u,v)&&Math.abs(height(q,u,v)-height(q,x,z))<.3;
   let exit=4.5;while(exit>3.4&&!free(0,exit))exit-=.05;exit=Math.min(4.25,exit-.12);
   return {exit,solid,free,step,height:(x,z)=>height(q,x,z)}
 }
 function create(o){
   const {S,art}=o,$=i=>document.getElementById(i);
   init(S);
   let asked=0,door=null,at=null,VW=view.w,FLOOR=1000,el,cv,c,W=1,H=1,D=1,K=1,raf=0,last=0,t=0,cam=[0,0],me,crew=[],bits=[],ground,plan,spots=[],rest=null,target=null,leaving=0,edge=0,mark,bubble,sayT=0,sayWho=null,step=0,pose=0,beatAt=-9,hand=0;
   const pics=new Map(),pic=src=>{let i=pics.get(src);if(!i){i=new Image();i.src=src;pics.set(src,i)}return i.complete&&i.naturalWidth?i:null};
   const folk=i=>HavenCast.skin(HavenCast.look(S,i)),sheetOf=i=>HavenCast.skin(HavenCast.FOLKS[i]);
   function build(){
     if(el)return;
     el=document.createElement('div');el.id='room';el.hidden=true;
     el.innerHTML='<canvas aria-hidden="true"></canvas><b id="roomName"></b><i id="roomMark" class="actMark" hidden></i><b class="roomSay" role="status"></b>';
     $('mapArea').insertBefore(el,$('sideBar'));cv=el.firstChild;c=cv.getContext('2d');mark=el.querySelector('#roomMark');bubble=el.querySelector('.roomSay');
     o.hero().hold(el);
     new ResizeObserver(size).observe(el)
   }
   function size(){
     W=el.clientWidth||1;H=el.clientHeight||1;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;
     const near=Math.min(W/VW,H/FLOOR);K=Math.min(Math.max(W/VW,H/FLOOR),near*(W>H?1.3:1.9),1.3);cam=null
   }
   const actor=(q,x,z,more={})=>({q,x,z,face:1,row:q.row.rest,phase:Math.random(),go:null,wait:1+Math.random()*3,size:2.3,moving:false,...more});
   function spot(){for(let k=0;k<60;k++){const x=(Math.random()-.5)*(plan.w-2),z=Math.random()*6.4-2.4;if(ground.free(x,z,.5)&&Math.hypot(x,z-3.6)>1.5&&!crew.some(a=>Math.hypot(a.x-x,a.z-z)<1.4))return [x,z]}return [1.6,3]}
   function enter(d){
     if(door||!rooms[d.room])return false;
     build();o.hero().cancelInput();o.hero().drum(false);
     door=d;t=0;last=0;leaving=0;beatAt=-9;crew=[];lay(d.room);if(isDream())pic(DRUM);
     me=actor(HavenCast.skin(HavenCast.who(S)),0,3.55,{size:2.65});
     if(d.shop){
       const k=spots.find(q=>q.name==='counter'||q.name==='scope');
       crew.push(actor(folk(d.who),k.x+(k.name==='scope'?1.6:0),k.z-(k.name==='scope'?.2:1.15),{who:d.who,still:true}));
     }else{
       const [x,z]=spot();
       crew.push(actor(d.who!=null?folk(d.who):sheetOf(FAMILY[d.family][1]),x,z,{who:d.who,family:d.family}))
     }
     // The friend who walks along comes in too.
     const pal=o.friend();if(Number.isInteger(pal)&&pal>=0&&pal<8&&pal!==d.who)crew.push(actor(folk(pal),1.1,3.8,{who:pal,pal:true}));
     for(const a of [me,...crew]){pic(a.q.sheet);if(a.q.still)pic(a.q.still)}
     o.came(d);guests(true);
     for(const a of crew)a.room=d.room;
     if(plan.up)load(plan.up);
     $('roomName').textContent=d.name;el.hidden=false;$('mapArea').classList.add('indoors');size();
     o.sound('knock');setTimeout(()=>o.sound('hello'),260);
     if(!o.calm())el.animate([{clipPath:'circle(4% at 50% 60%)'},{clipPath:'circle(85% at 50% 60%)'}],{duration:460,easing:'cubic-bezier(.3,.7,.3,1)'});
     if(d.who!=null&&!d.shop){const n=o.visit(d.who);if(n)setTimeout(()=>{if(door===d){burst(crew[0].x,1.8,crew[0].z,'heart',9);say(crew[0],'놀러 와 줘서 고마워! ♥ +'+n,2600);o.sound('buddy')}},900);else setTimeout(()=>door===d&&say(crew[0],'또 왔구나! 반가워.',2000),700)}
     else setTimeout(()=>door===d&&say(crew[0],d.shop?'어서 오세요!':pick(TALK[d.family],0),2200),700);
     raf||=requestAnimationFrame(tick);o.changed();return true
   }
   // Guests come and go as they please (visits.js): whoever is in this house
   // stands in the room, comes in over the mat and goes out by it.
   function guests(first=false){
     const now=o.guests(door.key).filter(g=>g.who==null||g.who!==door.who);
     for(const g of now){
       if(crew.some(a=>a.p===g.p||g.who!=null&&a.who===g.who||a.q.sheet===g.skin.sheet)||me.q.sheet===g.skin.sheet)continue;
       const [x,z]=first?spot():[(Math.random()-.5)*1.4,4.3],a=actor(g.skin,x,z,{p:g.p,who:g.who,line:g.line,size:g.who!=null?2.3:2.1,room:door.room,wait:first?1+Math.random()*3:0});
       pic(a.q.sheet);if(a.q.still)pic(a.q.still);crew.push(a);if(!first&&at===door.room)o.sound('chirp')
     }
     for(const a of crew)if(a.p&&!a.out&&!now.some(g=>g.p===a.p)){a.out=t;a.go=null}
     crew=crew.filter(a=>!a.gone)
   }
   function load(id){pic(src(id));rooms[id].mids.forEach((_,i)=>pic(src(id+'-'+i)))}
   function lay(id){
     at=id;plan=rooms[id];ground=floor(id);VW=plan.px;FLOOR=plan.round?1078:1000;bits=[];rest=null;target=null;edge=0;cam=null;load(id);
     spots=plan.points.map(([name,x,z,h],i)=>({name,x,z,h,box:plan.blocks[i],n:0})).filter(q=>PLAY[q.name])
   }
   // Up or down the stairs; the friend who walks along comes too.
   function climb(){
     const up=!!plan.up,to=plan.up||plan.down;if(!to||leaving)return false;
     leaving=1;o.hero().cancelInput();hush();o.sound('stride');setTimeout(()=>o.sound('stride'),160);
     const go=()=>{
       lay(to);size();const q=spots.find(q=>q.name==='stairs');
       [me.x,me.z]=up?[0,3.3]:q?[q.x,q.box[3]+.55]:[0,3];me.row=me.q.row.s;me.moving=false;
       for(const a of crew)if(a.pal){a.room=to;a.x=me.x+.2;a.z=me.z+.2}
       leaving=0;o.changed()
     };
     if(o.calm()||!cv.animate)go();
     else{cv.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 '+(up?22:-22)+'px'}],{duration:190,easing:'ease-in'}).onfinish=()=>{go();cv.animate([{opacity:0,translate:'0 '+(up?-22:22)+'px'},{opacity:1,translate:'0 0'}],{duration:230,easing:'ease-out'})}}
     return true
   }
   function leave(quiet=false){
     if(!door||leaving)return false;
     const d=door,done=()=>{door=null;leaving=0;target=null;el.hidden=true;hush();$('mapArea').classList.remove('indoors');cancelAnimationFrame(raf);raf=0;o.left(d,quiet);o.changed()};
     o.hero().cancelInput();leaving=1;
     if(quiet||o.calm()||!el.animate)done();
     else{o.sound('swish');el.animate([{clipPath:'circle(85% at 50% 78%)'},{clipPath:'circle(3% at 50% 78%)'}],{duration:300,easing:'ease-in',fill:'forwards'}).onfinish=e=>{done();e.target.cancel()}}
     return true
   }
   const src=n=>'art/room-'+n+'.webp?v=1';

   // ------------------------------------------------------------- life
   function walk(a,vx,vz,dt,speed){
     const m=Math.hypot(vx,vz);a.moving=false;if(m<.08)return false;
     const d=speed*dt*Math.min(1,m)/m,x=a.x,z=a.z;
     if(ground.step(a.x,a.z,a.x+vx*d,a.z+vz*d)){a.x+=vx*d;a.z+=vz*d}
     else if(Math.abs(vx)>.05&&ground.step(a.x,a.z,a.x+Math.sign(vx)*speed*dt*Math.min(1,Math.abs(vx)),a.z))a.x+=Math.sign(vx)*speed*dt*Math.min(1,Math.abs(vx));
     else if(Math.abs(vz)>.05&&ground.step(a.x,a.z,a.x,a.z+Math.sign(vz)*speed*dt*Math.min(1,Math.abs(vz))))a.z+=Math.sign(vz)*speed*dt*Math.min(1,Math.abs(vz));
     if(a.x===x&&a.z===z)return false;
     look(a,vx,vz);a.phase=(a.phase+dt*1.7*Math.min(1,m))%1;return a.moving=true
   }
   function look(a,vx,vz){
     const s=Math.round(((Math.atan2(vz,vx)*180/Math.PI+360)%360)/45)%8,R=a.q.row;
     a.face=[1,1,a.face,-1,-1,-1,a.face,1][s];a.row=[R.e,R.se,R.s,R.se,R.e,R.ne,R.n,R.ne][s]
   }
   function tick(now){
     raf=0;if(!door)return;raf=requestAnimationFrame(tick);
     if(!o.visible()){last=0;return}
     const dt=Math.min(.05,last?(now-last)/1000:0);last=now;t+=dt;
     const pad=o.frozen()||leaving?null:o.hero().pad,on=pad&&Math.hypot(pad.vx,pad.vy)>.12;
     if(rest){
       rest.k=Math.min(1,rest.k+dt*4);
       if(on&&rest.k===1&&t-rest.t>.35){const r=rest;rest=null;me.x=r.back[0];me.z=r.back[1];o.sound('land')}
       else if(!SIT.includes(rest.kind)&&t>rest.next){rest.next=t+1.5;puff(me.x,me.y+1.7,me.z,'zzz')}
     }else if(on&&!(drumming()&&t-beatAt<.4)){
       beatAt=-9;const was=me.moving;walk(me,pad.vx,pad.vy,dt,SPEED);
       if(me.moving){step+=dt;if(!was||step>.27){step=0;o.sound('step',pose++%2+1)}}
       // Walking on over the mat goes out of the door.
       edge=pad.vy>.5&&me.z>ground.exit&&Math.abs(me.x)<1.5?edge+dt:0;if(edge>.16){plan.down?climb():leave();return}
     }else me.moving=false;
     if((asked+=dt)>.4){asked=0;guests()}
     for(const a of crew)if(a.room===at||a.out)live(a,dt);
     bits=bits.filter(b=>(b.t+=dt)<b.life);
     aim();draw(dt)
   }
   function live(a,dt){
     const d=Math.hypot(a.x-me.x,a.z-me.z);
     // Nobody stands on Dream's toes: they step aside.
     if(d<1.05&&!a.still&&!rest&&a.out==null&&sayWho!==a){const dx=(a.x-me.x)||(a.phase-.5),dz=a.z-me.z,m=Math.hypot(dx,dz)||1;if(!walk(a,dx/m,dz/m,dt,2.4))walk(a,me.x>0?-1:1,.4,dt,2.4);a.go=null;return}
     if(a.pal){if(d>1.7){walk(a,me.x-a.x,me.z-a.z,dt,SPEED*.92)||(a.moving=false)}else a.moving=false;return}
     if(a.out!=null){const gx=-a.x,gz=4.35-a.z,m=Math.hypot(gx,gz);if(a.room!==at||m<.25||t-a.out>7)a.gone=true;else if(!walk(a,gx/m,gz/m,dt,2.6))walk(a,a.x>0?-1:1,.2,dt,2.6);return}
     const by=a.still?null:crew.find(b=>b!==a&&b.room===at&&b.out==null&&Math.hypot(a.x-b.x,a.z-b.z)<1.35);
     if(by&&sayWho!==a){const dx=(a.x-by.x)||(a.phase-.5),dz=a.z-by.z,m=Math.hypot(dx,dz)||1;if(walk(a,dx/m,dz/m,dt,1.5)){a.go=null;a.wait=1+Math.random()*2;return}}
     if(a.still||d<1.9&&a.go==null||sayWho===a){a.moving=false;a.go=null;if(!a.still&&Math.abs(me.x-a.x)>.2)a.face=me.x<a.x?-1:1;return}
     if((a.wait-=dt)>0){a.moving=false;return}
     // They wander to a piece of furniture and try it, or just somewhere.
     if(!a.go){
       const q=Math.random()<.6?spots[Math.floor(Math.random()*spots.length)]:null,near=q&&[q.x,q.box[3]+.5];
       a.at=near&&ground.free(...near)&&!ground.height(...near)?q:null;a.go=a.at?near:spot();a.till=t+7
     }
     const gx=a.go[0]-a.x,gz=a.go[1]-a.z;
     if(Math.hypot(gx,gz)<.2||t>a.till||!walk(a,gx/Math.hypot(gx,gz),gz/Math.hypot(gx,gz),dt,1.7)){
       const q=a.at,fx=q&&PLAY[q.name][1];
       if(q&&Math.hypot(gx,gz)<.4){a.row=a.q.row.n;if(fx&&!o.calm()){puff(q.x,Math.min(q.h,2.6),q.z+.4,fx);a.pop=t}}
       a.go=a.at=null;a.wait=2+Math.random()*4;a.moving=false;if(!sayWho&&a.line!=null&&Math.random()<.18)say(a,pick(door.shop?GUEST:CALLER,a.line+Math.floor(t)),1900)
     }
   }
   // The nearest thing the key would do.
   function aim(){
     let best=null,score=1.35;
     if(rest)best={kind:'up',label:'일어나기',icon:'hand',at:null};
     else{
       for(const a of crew){if(a.room!==at)continue;const d=Math.hypot(a.x-me.x,a.z-me.z)-.9;if(d<Math.min(score,.8)){score=d;best={kind:'talk',label:'이야기',icon:'talk',a,at:[a.x,a.size+.05+ground.height(a.x,a.z),a.z]}}}
       for(const q of spots){
         const [x0,z0,x1,z1]=q.box;if(Math.abs(ground.height(me.x,me.z)-ground.height(q.x,Math.min(3,z1)))>.7)continue;
         const d=Math.hypot(Math.max(x0-me.x,0,me.x-x1),Math.max(z0-me.z,0,me.z-z1));
         // What Dream stands right up against comes before the people around.
         const near=q.name==='stairs'?d-1:d<.6?d-.7:d;
         if(d<1.05&&near<score){score=near;best={kind:'thing',label:PLAY[q.name][0],icon:q.name==='basket'?'gift':q.name==='stairs'?'stairs':'hand',q,at:[q.x,Math.min(q.h,3.6)+.1,q.z]}}
       }
       if(me.z>3.7&&Math.abs(me.x)<1.5&&(!best||score>.15))best=plan.down?{kind:'down',label:'내려가기',icon:'stairs',at:[0,.5,4.3]}:{kind:'out',label:'나가기',icon:'door',at:[0,.5,4.3]}
     }
     const key=best?best.kind+best.label:'',was=target?target.kind+target.label:'';target=best;if(key!==was)o.changed()
   }
   function act(){
     if(!door||leaving||o.frozen())return false;
     if(!target)return false;
     const g=target;
     if(g.kind==='out')return leave();
     if(g.kind==='down')return climb();
     if(g.kind==='up'){const r=rest;rest=null;me.x=r.back[0];me.z=r.back[1];o.sound('land');return true}
     if(g.kind==='talk'){
       const a=g.a;a.face=me.x<a.x?-1:1;look(me,a.x-me.x,a.z-me.z);
       if(a.who!=null&&!(door.shop&&!a.pal&&!o.home(a.who))){o.sound('hello');puff(a.x,a.size,a.z,'heart');o.talk(a.who)}
       else{a.n=(a.n||0)+1;o.sound('chirp');say(a,a.line!=null?pick(door.shop?GUEST:CALLER,a.line+a.n):a.family!=null?pick(TALK[a.family],a.n):'천천히 둘러봐요!',2400)}
       return true
     }
     return use(g.q)
   }
   function use(q){
     const p=PLAY[q.name],[,fx,snd,lines]=p,n=q.n++;
     look(me,q.x-me.x,q.z-me.z);
     if(q.name==='stairs')return climb();
     if(q.name==='counter'){o.sound('tap');o.place(door.lot);return true}
     if(q.name==='basket'){
       const got=basket(S,door.key);o.save();
       if(got.later)say(me,'오늘은 받았어요. 내일 또!');
       else if(got.miss){o.sound('lose');say(me,'앗, 아직 빈 바구니!');puff(q.x,1,q.z,'steam')}
       else{o.sound('gift');burst(q.x,1,q.z,'star',10);say(me,o.resName(got.id)+' +'+got.n+'!');o.render()}
       return true
     }
     if(REST[q.name]){
       const [dx,up,dz]=REST[q.name],y=up+ground.height(q.x,q.z),back=[me.x,me.z];
       rest={kind:q.name,k:0,t,next:t+.7,back,from:[me.x,me.z],to:[q.x+dx,y,q.z+dz]};me.moving=false;me.row=me.q.row.rest;o.sound('jump');setTimeout(()=>o.sound(snd),240);say(me,lines[0],1600);return true
     }
     if(snd==='song')SONG[n%4].forEach((m,i)=>setTimeout(()=>{if(door){o.sound('note',m);puff(q.x-.8+i*.5,2.3,q.z+.5,'note')}},i*170));
     else if(snd==='beat'){o.sound('beat',n%4===3?3:n%2+1);o.sound('tap')}
     else o.sound(snd);
     if(fx)burst(q.x,Math.min(q.h,2.6)*(fx==='steam'||fx==='ember'?.7:.95),(q.box[1]+q.box[3])/2+.2,fx,fx==='steam'?6:8);
     if(!o.calm())me.pop=t;
     say(me,pick(lines,n));return true
   }
   // Dream takes the drum out indoors too, and everybody hops to it. Only
   // Dream drums: whoever else is walking hops along with their own sound.
   const DRUM='art/drumbeats.webp?v=2',AWAY=1.3,isDream=()=>HavenCast.who(S)===HavenCast.DREAM,drumming=()=>t-beatAt<AWAY;
   function drum(n){
     if(!door||leaving||o.frozen())return;
     if(isDream()){hand=drumming()?6-hand:0;beatAt=t;me.moving=false;me.row=me.q.row.rest}
     if(isDream())o.sound('beat',n%4===3?3:n%2+1);else o.sound(...(me.q.act?.sound?.[0]||['jump']).slice(0,2).map(v=>v??undefined));
     if(!o.calm())for(const a of [me,...crew])if(a!==me||!rest&&!isDream())a.pop=t;
     burst(me.x,2.2+ground.height(me.x,me.z),me.z+.1,'note',3)
   }
   // --------------------------------------------------------- words, sparkle
   function say(a,text,ms=2000){sayWho=a;bubble.textContent=text;globalThis.Phrase?.fix(bubble);bubble.classList.remove('on');void bubble.offsetWidth;bubble.classList.add('on');clearTimeout(sayT);sayT=setTimeout(hush,ms)}
   function hush(){clearTimeout(sayT);sayWho=null;bubble?.classList.remove('on')}
   function puff(x,y,z,kind){bits.push({x,y,z,kind,t:0,life:1.2,vx:(Math.random()-.5)*.7,vy:1.1,spin:(Math.random()-.5)*2,s:1,i:bits.length})}
   function burst(x,y,z,kind,n){if(o.calm())n=2;for(let i=0;i<n;i++)bits.push({x:x+(Math.random()-.5)*1.2,y:y+Math.random()*.4,z,kind,t:-i*.05,life:1+Math.random()*.6,vx:(Math.random()-.5)*2,vy:1.2+Math.random()*1.2,spin:(Math.random()-.5)*5,s:.7+Math.random()*.6,i})}
   const HEART=new Path2D('M0 8C-12 0 -9 -9 -4 -9C-1.500 -9 0 -7 0 -5C0 -7 1.500 -9 4 -9C9 -9 12 0 0 8Z'),STAR=new Path2D(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?4.2:9;return (i?'L':'M')+(Math.cos(a)*r).toFixed(1)+' '+(Math.sin(a)*r).toFixed(1)}).join('')+'Z');
   const TINT={heart:['#ff5d8a','#ff9ab5'],star:['#ffd23f','#fff0a0'],spark:['#fff3b8','#ffe27a'],petal:['#ff9cc4','#ffd0e0','#fff0a0'],leaf:['#7dd06b','#a8e08f'],drop:['#6cc7f2','#a8e4ff'],ember:['#ff9a3c','#ffd23f'],note:['#ff5d8f','#3cb4ff','#9a6bff','#ffb020']};
   function bit(b){
     if(b.t<0)return;
     const u=b.t/b.life,[x,y,s]=project(b.x+b.vx*b.t*.6,b.y+b.vy*b.t*(b.kind==='drop'?1-u*1.6:1)*.8,b.z,VW),k=s/84*b.s*(b.kind==='steam'?1+u:1)*Math.min(1,b.t*9);
     c.save();c.translate(x,y);c.rotate(b.spin*b.t*.5);c.scale(k*1.5,k*1.5);c.globalAlpha=Math.min(1,(1-u)*2);
     const tint=TINT[b.kind];c.fillStyle=tint?tint[b.i%tint.length]:'#fff';c.strokeStyle='#fff';c.lineWidth=2.5;c.lineJoin='round';
     if(b.kind==='steam'){c.globalAlpha*=.6;c.beginPath();c.arc(0,0,8,0,TAU);c.fill()}
     else if(b.kind==='heart'){c.stroke(HEART);c.fill(HEART)}
     else if(b.kind==='star'||b.kind==='spark'){c.stroke(STAR);c.fill(STAR)}
     else if(b.kind==='petal'||b.kind==='leaf'||b.kind==='drop'){c.beginPath();c.ellipse(0,0,5,8,.4,0,TAU);c.fill()}
     else if(b.kind==='letter'){c.fillStyle='#fffdf6';c.strokeStyle='#e8a35c';c.lineWidth=1.5;c.fillRect(-9,-6,18,12);c.strokeRect(-9,-6,18,12);c.beginPath();c.moveTo(-9,-6);c.lineTo(0,1);c.lineTo(9,-6);c.stroke()}
     else if(b.kind==='ember'){c.beginPath();c.arc(0,0,4,0,TAU);c.fill()}
     else{c.rotate(-b.spin*b.t*.5);c.font='17px Jua,sans-serif';c.textAlign='center';c.lineWidth=4;c.fillStyle=b.kind==='zzz'?'#7a8ff0':c.fillStyle;const w=b.kind==='zzz'?'z':['♪','♫'][b.i%2];c.strokeText(w,0,0);c.fillText(w,0,0)}
     c.restore()
   }
   // ----------------------------------------------------------- the picture
   function figure(a){
     let x=a.x,y=ground.height(a.x,a.z),z=a.z;
     if(a===me&&rest){const k=rest.k,q=rest.to;x=rest.from[0]+(q[0]-rest.from[0])*k;z=rest.from[1]+(q[2]-rest.from[1])*k;y=y*(1-k)+q[1]*k+Math.sin(k*Math.PI)*1.1;a.y=y}
     const [px,py,s]=project(x,y,z,VW),q=a.q,sleepy=a===me&&rest&&rest.k===1&&!SIT.includes(rest.kind),size=a.size*s*(q.box||1),im=pic(!a.moving&&q.still||q.sheet);
     if(!(a===me&&rest)){c.fillStyle='rgba(60,30,20,.22)';c.beginPath();c.ellipse(px,py,size*.24,size*.085,0,0,TAU);c.fill()}
     if(!im)return;
     const cw=im.naturalWidth/q.cols,ch=im.naturalHeight/q.rows,f=Math.floor(a.moving?a.phase*q.cols:(t*.55+a.phase)*q.cols)%q.cols;
     // The drumming sheet: twelve drawings, the sticks land on the first and the seventh.
     const beat=a===me&&drumming()&&pic(DRUM);
     if(beat){
       const g=hand+Math.min(5,Math.floor((t-beatAt)/.038)),w=beat.naturalWidth/4,h=beat.naturalHeight/3;
       c.drawImage(beat,(g%4)*w,Math.floor(g/4)*h,w,h,px-size*.475,py-size*(q.foot-.007),size*.95,size*.95);return
     }
     const row=a.moving?a.row:q.row.rest,hop=a.pop&&t-a.pop<.3?Math.sin((t-a.pop)/.3*Math.PI):0;
     c.save();c.translate(px,py-hop*s*.3);if(sleepy)c.rotate(-.3+Math.sin(t*2)*.03);c.scale(a.face,1+(sleepy?Math.sin(t*2)*.02:0));
     c.drawImage(im,f*cw,row*ch,cw,ch,-size/2,-size*q.foot,size,size);c.restore()
   }
   function draw(dt){
     const [fx,fy]=project(me.x,.9+ground.height(me.x,me.z),me.z,VW),w=W/K,h=H/K;
     const gx=w>=VW?(VW-w)/2:Math.max(0,Math.min(VW-w,fx-w/2)),gy=h>=FLOOR?(FLOOR-h)/2:Math.max(0,Math.min(FLOOR-h,fy-h*.56));
     if(!cam)cam=[gx,gy];else{const e=1-Math.exp(-dt*7);cam[0]+=(gx-cam[0])*e;cam[1]+=(gy-cam[1])*e}
     c.setTransform(D,0,0,D,0,0);c.fillStyle=backdrop();c.fillRect(0,0,W,H);
     c.setTransform(D*K,0,0,D*K,-cam[0]*K*D,-cam[1]*K*D);c.imageSmoothingQuality='high';
     const base=pic(src(at));if(base)c.drawImage(base,0,0,VW,VH);
     const list=[...crew.filter(a=>a.room===at),me].map(a=>({x:a.x,z:a===me&&rest?Math.max(a.z,rest.to[2]+1.9):a.z,f:()=>figure(a)}));
     plan.mids.forEach((m,i)=>list.push({x:(m.at[0]+m.at[2])/2>VW/2?1:-1,z:m.z,wall:m.wall,f:()=>{const im=pic(src(at+'-'+i)),[x0,y0,x1,y1]=m.at;if(im)c.drawImage(im,x0,y0,x1-x0,y1-y0)}}));
     // What stands behind a wall across the room is drawn before it.
     const wall=list.find(q=>q.wall!=null);
     if(wall)for(const q of list)if(q!==wall&&q.z<wall.z+.25&&(wall.wall>0?q.x>wall.wall:q.x<wall.wall))q.z-=100;
     if(wall)wall.z=-50;
     list.sort((a,b)=>a.z-b.z).forEach(q=>q.f());
     for(const b of bits)bit(b);
     // The marker and the words are part of the page, so they stay crisp.
     const put=(node,p)=>{const [x,y]=project(...p,VW);node.style.translate=Math.max(28,Math.min(W-28,(x-cam[0])*K)).toFixed(1)+'px '+Math.max(56,(y-cam[1])*K).toFixed(1)+'px'};
     const show=target&&target.at&&!sayWho&&!o.frozen();mark.hidden=!show;
     if(show){put(mark,target.at);if(mark.dataset.icon!==target.icon){mark.dataset.icon=target.icon;mark.style.setProperty('--pic','url(art/act-'+target.icon+'.svg)')}}
     if(sayWho){const a=sayWho;put(bubble,[a===me&&rest?rest.to[0]:a.x,(a===me&&rest?rest.to[1]:ground.height(a.x,a.z))+a.size*.93,a===me&&rest?rest.to[2]:a.z]);const w2=bubble.offsetWidth/2+8,x=parseFloat(bubble.style.translate);bubble.style.translate=Math.max(w2,Math.min(W-w2,x)).toFixed(1)+'px '+bubble.style.translate.split(' ')[1]}
   }
   let sky=null,skyKey='';
   function backdrop(){const k=H+'';if(k!==skyKey){skyKey=k;sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#fff3dc');sky.addColorStop(1,'#ffd9b5')}return sky}
   return {enter,leave,act,doors:()=>doors(S,o),get inside(){return door},get target(){return target},get me(){return me},get crew(){return crew},get resting(){return !!rest},get room(){return at},spots:()=>spots,drum,climb,
     put(x,z){if(me){me.x=x;me.z=z}}}
 }
 return Object.freeze({create,doors,basket,init,today,floor,height,project,PLAY,SHOPS,PLAIN,FAMILY})
})();
