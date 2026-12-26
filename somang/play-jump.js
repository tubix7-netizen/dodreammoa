// 폴짝 점프왕: a tower of ledges and one single jump. Hold a side of the screen
// to gather strength, let go to leap that way; whoever misses falls, and falls,
// down to whatever ledge is there. Nobody ever loses: the tower only waits.
// Ledges slide, crumble, blink, spring and carry; the wind pushes; little
// rascals walk about. Every tenth tower has a chief on top who is beaten with
// the bells on the way. The rules are a plain model that can be climbed
// without a screen; play-spire.js draws it on the graphics card.
globalThis.PlayJump=(()=>{
 'use strict';
 const TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 // metres and seconds; the tower is 2*WALL wide
 const WALL=3.75,G=24,VX=4.7,VY0=6.2,VY1=14.4,BODY=.34,DT=1/120,FULL=.72;
 const LORD=['owl','crab','golem','thunder','king'],LORDPIC=['owl','crab','golem','thunder','g-king'];
 const FOE={slime:'slime',beetle:'g-foe2',crab:'crab',fishy:'fish',cactling:'cactus',imp:'imp',bat:'bat',ghosty:'ghost',drake:'drake',brute:'g-foe4'};
 const FOLK=[['slime','beetle'],['crab','fishy'],['cactling','imp'],['bat','ghosty'],['drake','imp','brute']];
 const LEN={a:1.5,b:2.3,c:3.4};
 const BOONS={
   wing:['작은 날개','공중에서 한 번 더 폴짝','g-bird'],eye:['매의 눈','뛸 길이 끝까지 보여요','mirror'],rope:['구조 밧줄','떨어지면 끌어 올려 줘요','rope'],umbrella:['솜털 낙하산','천천히 내려와요','cloud'],
   sole:['끈끈 신발','발판 끝도 꼭 잡아요','boots'],gold:['황금 발자국','동전이 두 배','goldcoin'],rocket:['불꽃 로켓','지금 바로 슝!','g-icon-fire'],luck:['몰라몰라','대박 아니면 꽝','g-box-luck']};
 const plan=level=>{
   if(!level)return {level:0,run:true,land:0,k:0,boss:false,D:.1,goal:Infinity,wide:1,reach:0,third:'coin'};
   const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10,D=Math.pow((level-1)/49,.8);
   return {level,land,k,boss,D,goal:boss?14+land*2:Math.round(10+D*14+k*.4),wide:mix(1,.0,D),reach:mix(.74,.94,D),aim:level<6?1:mix(.85,.34,D),third:['coin','time','fire'][(level+land)%3]}
 };
 const coinsOf=P=>Math.round(P.goal*.55),timeOf=P=>Math.round(P.goal*mix(3.6,4.4,P.D)+8),fallsOf=P=>P.level<11?2:P.level<31?3:4;
 const third=P=>P.third==='coin'?{t:'동전 '+coinsOf(P)+'개 줍기',pic:'goldcoin'}:P.third==='time'?{t:timeOf(P)+'초 안에',pic:'clock'}:{t:'불꽃 점프 한 번',pic:'g-icon-fire'};
 const goals=level=>{const P=plan(level);return [{t:P.boss?'대장 이기기':'꼭대기 오르기',pic:P.boss?LORDPIC[P.land]:'skygate'},{t:fallsOf(P)+'번까지만 떨어지기',pic:'cloud'},third(P)]};
 const leg=y=>{const n=Math.floor(Math.max(0,y)/60);return {land:n%5,D:Math.min(1,.06+y/420)}};

 function model(level,dice,skill=[0,0,0,0],quiet=false,opt={}){
   const P=plan(level),Q=opt.gear||{},gv=k=>Q[k]?.v||0,gw=k=>Q[k]?.w||0,tw=opt.twist||'',rise=opt.rise||0;
   const m={plan:P,L:[],n:0,x:0,y:0,vx:0,vy:0,air:false,dir:0,face:1,hold:0,power:0,t:0,went:0,stun:0,squat:0,heat:0,fire:0,falls:0,streak:0,best:0,coins:0,picked:0,kills:0,rocket:null,top:0,high:0,from:0,on:null,done:null,over:false,events:[],met:new Set(),offer:null,
     boons:{wing:0,eye:0,rope:0,umbrella:0,sole:0,gold:0},rope:Math.round(gv('rope')),wings:gw('bird'),lord:null,shots:[],storm:P.run?-9:null,slip:0,drops:[]};
   const say=(k,o={})=>quiet?0:m.events.push({k,...o}),pick=l=>l[Math.floor(dice()*l.length)];
   const quick=1+skill[1]*.05+gv('leg'),grip=()=>.16+skill[2]*.025+m.boons.sole*.12+gv('sole'),full=FULL/quick;
   const aim=()=>m.boons.eye||m.fire>0||m.went<gw('eye')*10?1:Math.min(1,(P.run?mix(.8,.36,leg(m.y).D):P.aim)+skill[0]*.07+gv('eye'));
   const speed=(k,d,small)=>small?[d*2.3,3.6]:[d*VX,mix(VY0,VY1,k)];
   const wind=y=>{for(const w of m.winds||[])if(y>w.y0&&y<w.y1)return w.a*Math.min(1,(y-w.y0)*2,(w.y1-y)*2);return 0};
   // Where a ledge is at a given time.
   const px=(L,t=m.t)=>L.mv?L.x+L.mv.a*Math.sin(t*TAU/L.mv.T+L.mv.p):L.x,py=(L,t=m.t)=>L.up?L.y+L.up.a*Math.sin(t*TAU/L.up.T+L.up.p):L.y;
   const shown=(L,t=m.t)=>!L.gone&&(L.kind!=='blink'||((t+L.p)%3.4)<2.35),fades=(L,t=m.t)=>L.kind==='blink'?cl((2.35-(t+L.p)%3.4)/.6,0,1):1;
   // One jump, worked out ahead: used to build the tower, to draw the dotted arc and by the robot.
   function flight(x,y,vx,vy,{list=null,t=m.t,far=2.6,mark=null,from=null}={}){
     let s=0,b=0;const up=vy;
     while(s<far){const oy=y;vx+=wind(y)*DT;vy=Math.max(-17,vy-G*DT);x+=vx*DT;y+=vy*DT;s+=DT;if(x<-WALL+BODY){x=-WALL+BODY;vx=Math.abs(vx)*.62;b++}else if(x>WALL-BODY){x=WALL-BODY;vx=-Math.abs(vx)*.62;b++}
       if(mark)mark.push(x,y);
       if(list&&vy<0)for(const L of list){if(L===from&&s<.12)continue;const ty=py(L,t+s);if(oy>=ty-.02&&y<=ty&&Math.abs(x-px(L,t+s))<=L.w/2+.12&&shown(L,t+s))return {L,x,y:ty,s,b,up}}}
     return {L:null,x,y,s,b,up}
   }
   // ---- the tower grows from ledge to ledge, each within one jump of the last
   function put(L){L.i=m.L.length;L.p=dice()*3.4;m.L.push(L);return L}
   let side=1,calm=3;m.winds=[];
   function grow(){
     const last=m.L[m.L.length-1],i=m.L.length,Z=P.run?{...P,...leg(last.y)}:P,D=Math.min(1.3,Z.D+rise*.25),Lv=P.run?1+D*49:P.level,top=!P.run&&i===P.goal,rest=!top&&(P.run?i%12===0:!P.boss&&i>3&&i%8===0&&i<P.goal-2),bell=P.boss&&i>2&&i%3===0;
     // choose a leap: from somewhere on the last ledge, with some strength, now and then off the wall
     let hit=null;for(let q=0;q<60&&!hit;q++){
       const d=q>30?(dice()<.5?1:-1):Math.abs(last.x)>1.7?-Math.sign(last.x):dice()<.72?side:-side,k=mix(.30,Z.reach||mix(.74,.94,D),dice()**.6),x0=last.x+(dice()-.5)*last.w*.55,[vx,vy]=speed(k,d);
       const need=mix(1.65,2.7,Math.min(1,D+.1))*(.82+dice()*.36);const peak=vy*vy/(2*G),y1=last.y+Math.min(peak-.25,need);if(y1<last.y+(q<40?1.35:.8))continue;
       // fall through y1 on the way down
       let x=x0,y=last.y,v=vx,w=vy,s=0,b=0;while(s<2.4){v+=0;w-=G*DT;x+=v*DT;const oy=y;y+=w*DT;s+=DT;if(x<-WALL+BODY){x=-WALL+BODY;v=Math.abs(v)*.62;b++}else if(x>WALL-BODY){x=WALL-BODY;v=-Math.abs(v)*.62;b++}if(w<0&&oy>=y1&&y<=y1)break}
       if(s>=2.4||b>1||b&&Lv<9||Math.abs(x-last.x)<1.0&&q<40)continue;hit={x,y:y1,d,k,b}}
     hit||={x:cl(last.x+(last.x>0?-2:2),-2,2),y:last.y+1.2,d:last.x>0?-1:1,k:.4,b:0};
     const big=top||rest||bell,size=big?'c':dice()<mix(.75,.05,D)?'c':dice()<mix(.9,.42,D)?'b':'a',w=big?top?5.2:4.4:LEN[size],x=cl(hit.x+(dice()-.5)*w*.25,-WALL+w/2-.15,WALL-w/2+.15);side=dice()<.7?-hit.d:hit.d;
     const L=put({x,y:hit.y,w,size,kind:'',land:Z.land,d:hit.d,k:hit.k});calm--;
     if(top){L.kind='goal';return}if(rest){L.kind='rest';calm=1;return}if(bell){L.kind='bell';calm=0;return}
     if(calm<=0){
       const l=[];if(Lv>2)l.push('foe');if(Lv>3)l.push('spring');if(Lv>5)l.push('cloud','cloud');if(Lv>10)l.push('ice','ice');if(Lv>13)l.push('lift');if(Lv>17)l.push('crack','crack');if(Lv>24)l.push('foe');if(Lv>27)l.push('blink','blink');if(Lv>32||tw==='thorny')l.push('thorn','thorn');
       if(l.length&&dice()<mix(.42,.80,D)+(tw?.08:0)){const kind=pick(l);
         if(kind==='foe'){if(L.w>2){L.foe={kind:pick(FOLK[Z.land]),d:1,x:0,v:mix(.5,1.2,D)};calm=1}}
         else if(kind==='cloud'){L.kind='cloud';L.w=1.85;L.mv={a:Math.min(WALL-L.w/2-.1-Math.abs(L.x),mix(.7,1.7,D))+.0,T:mix(5.2,3.6,D),p:dice()*TAU};if(L.mv.a<.3){L.x*=.5;L.mv.a=.9}}
         else if(kind==='lift'){L.up={a:mix(.35,.8,D),T:mix(4.6,3.4,D),p:dice()*TAU}}
         else if(kind==='crack'){L.kind='crack';L.w=2.05}else if(kind==='ice'){L.kind='ice';L.w=2.25}else if(kind==='blink'){L.kind='blink';L.w=1.9}
         else if(kind==='thorn'){if(L.w>2)L.thorn=dice()<.5?-1:1}
         else if(kind==='spring'){L.kind='spring';calm=1}
         if(!L.mv)L.x=cl(L.x,-WALL+L.w/2-.15,WALL-L.w/2+.15)}}
     if(Lv>21&&Z.land===2&&dice()<.22||tw==='windy'&&dice()<.3){const a=(dice()<.5?-1:1)*mix(2.2,4.2,D);m.winds.push({y0:L.y-.2,y1:L.y+2.6,a})}
     // things to pick up, on the ledge or on a little ledge aside
     const r=dice();if(r<.34+skill[3]*.03)L.item={k:'coin',x:0,h:.55};else if(r<.40+skill[3]*.004)L.item={k:pick(['wing','rope','star','gift']),x:0,h:.6};
     if(L.item&&L.foe)L.item.h=1.4;
     if(dice()<.24&&!P.boss){const sx=L.x>0?-1:1,X=sx*(WALL-.85-dice()*.4),Y=L.y+(dice()-.3)*.8;if(Math.abs(X-L.x)>L.w/2+(L.mv?L.mv.a:0)+1.1&&(Math.abs(X-last.x)>last.w/2+.9||Y-last.y>1.3)){const e=put({x:X,y:Y,w:1.5,size:'a',kind:'',land:Z.land,aside:true});e.of=L.i;e.item={k:dice()<.18+skill[3]*.01?'gift':'coins',x:0,h:.6};m.L.pop();L.i=i;(m.S||=[]).push(e)}}
   }
   m.S=[];put({x:0,y:0,w:7.4,size:'c',kind:'ground',land:P.land});m.on=m.L[0];
   const ahead=()=>{while(P.run?m.L[m.L.length-1].y<m.high+22:m.L.length<=P.goal)grow()};ahead();
   if(P.boss){m.lord={kind:LORD[P.land],hp:Math.floor(P.goal/3),n:4,t:3.2,act:'',at:0,hit:0,angry:0};m.lord.hp=m.L.filter(l=>l.kind==='bell').length;m.lord.max=m.lord.hp}
   const all=()=>near=near&&near.y===Math.round(m.y)&&near.n===m.L.length?near:{y:Math.round(m.y),n:m.L.length,l:[...m.L,...m.S].filter(l=>Math.abs(l.y-m.y)<13)};let near=null;const list=()=>all().l;
   function coin(n,x,y){m.coins+=n*(1+m.boons.gold)*(tw==='gold'?1.5:1);m.picked+=n;say('coin',{x,y})}
   function take(L){
     const it=L.item;L.item=null;const x=px(L)+it.x,y=L.y+it.h;
     if(it.k==='coin')coin(1,x,y);else if(it.k==='coins')coin(3,x,y);
     else if(it.k==='gift'){m.met.add('g-box-luck');say('gift',{x,y});const r=dice();if(r<.24)say('empty',{x,y});else if(r<.62)coin(6,x,y);else if(r<.82){m.heat=1;kindle();say('take',{kind:'star',x,y})}else{m.wings++;say('take',{kind:'wing',x,y})}}
     else if(it.k==='star'){m.heat=1;kindle();say('take',{kind:'star',x,y})}
     else{if(it.k==='wing')m.wings++;else m.rope++;say('take',{kind:it.k,x,y})}
   }
   function kindle(){if(m.heat>=1&&!m.fire){m.fire=1;m.heat=0;say('kindle')}}
   const idx=L=>L.aside?L.of:L.i;
   // Feet on a ledge.
   function land(L){
     const y=py(L),fell=m.from-y,was=m.n,i=idx(L);m.y=y;m.vy=0;m.air=false;m.on=L;m.wingUsed=0;m.sprung=false;const X=m.x-px(L);
     m.squat=.16;say('land',{x:m.x,y,v:fell,kind:L.kind});
     const drop=was-i;if(drop>=2||fell>4.2){m.falls++;m.streak=0;m.stun=.55;m.heat*=.4;say('fall',{n:drop})}
     {m.n=i;if(i>m.top&&!L.aside){const up=i-m.top;m.top=i;m.streak++;m.best=Math.max(m.best,m.streak);const mid=Math.abs(X)<.24&&L.kind!=='ground';m.heat=Math.min(1,m.heat+(.115+(mid?.09*(1+gw('leg')):0))*(1+gv('fire'))*(P.run?.8:1)*Math.min(2,up));if(mid)say('mid',{x:m.x,y});if(m.streak%5===0)say('streak',{n:m.streak});kindle()}}
     if(m.y>m.high){m.high=m.y}
     if(L.kind==='crack'&&L.at==null)L.at=m.t;
     if(L.kind==='ice')m.slip=m.vx*.55*(1-gw('sole')*.5);m.vx=0;
     if(L.kind==='rest'&&!L.used){L.used=true;m.met.add('flagq');m.rope+=gw('rope');say('rest');const l=Object.keys(BOONS).filter(k=>k!=='luck'&&!(m.boons[k]>1)),o=[];while(o.length<2){const k=pick(l);if(!o.includes(k))o.push(k)}o.push(dice()<.5?'luck':pick(l.filter(k=>!o.includes(k))));m.offer=o;m.rests=(m.rests||0)+1;if(P.run?PlayLuck.rest(m.rests):PlayLuck.holds(level)&&m.rests===1)say('offer');else choose(0,true)}
     if(L.kind==='bell'&&!L.used){L.used=true;m.met.add('towbell');ring(L)}
     if(L.kind==='goal'){if(m.lord&&m.lord.hp>0)strike(m.lord.hp);if(!m.done){m.done={won:true};m.met.add('skygate');say('won')}}
     if(P.run)ahead();
     if(L.kind==='spring'){m.squat=0;const d=m.hold>0?m.dir:0;launch(d*1.6,16.4);m.sprung=true;say('spring',{x:m.x,y})}
   }
   function ring(L){say('bell',{x:L.x,y:L.y});coin(2,L.x,L.y+1);strike(1)}
   function strike(n){const l=m.lord;if(!l||l.hp<=0)return;l.hp=Math.max(0,l.hp-n);l.hit=.6;l.t=Math.max(l.t,1.8);l.act='';say('strike',{hp:l.hp});if(!l.angry&&l.hp<=l.max/2){l.angry=1;say('angry')}if(l.hp<=0){m.met.add(LORDPIC[P.land]);m.shots.length=0;say('beaten');coin(12,m.x,m.y+1)}}
   function launch(vx,vy){m.from=m.y;m.vx=vx;m.vy=vy;m.air=true;m.off=m.on;m.offT=.12;m.on=null;if(vx)m.face=Math.sign(vx)}
   // ---- the one control: press(dir) gathers, turn(dir) changes the side, let() leaps
   function press(d){
     if(m.done||m.offer)return false;m.first=true;m.dir=d;if(d)m.face=d;
     if(m.air||m.rocket){if(!m.rocket&&(m.wings>0||m.boons.wing>(m.wingUsed||0))&&m.vy<6){if(m.boons.wing>(m.wingUsed||0))m.wingUsed=(m.wingUsed||0)+1;else m.wings--;m.vy=9.6;m.vx=d*VX;m.from=Math.max(m.from,m.y);if(d)m.face=d;say('flap',{x:m.x,y:m.y});return true}m.hold=.001;return true}
     m.hold=.001;m.power=0;return true
   }
   const turn=d=>{if(m.hold>0&&d!==m.dir){m.dir=d;if(d)m.face=d}};
   function let_(){
     const h=m.hold;m.hold=0;if(!h||m.done||m.offer||m.air||m.stun>0||m.rocket){m.power=0;return false}
     const k=m.power;m.power=0;m.slip=0;
     if(m.fire>0&&k>.12){m.fire=0;m.fired=(m.fired||0)+1;soar(3+gw('fire'));return true}
     const small=k<.12&&m.dir;const [vx,vy]=speed(small?0:Math.max(0,(k-.12)/.88),m.dir,small);launch(vx,vy);m.went++;say(small?'hop':'jump',{x:m.x,y:m.y,k});return true
   }
   // A leap of fire carries Dream over several ledges at once.
   function soar(n){const to=m.L[Math.min(m.L.length-1,m.n+n)];let g=to;while(g.i>m.n+1&&(g.kind==='crack'||g.kind==='spring'||g.foe||g.thorn))g=m.L[g.i-1];m.rocket={x:m.x,y:m.y,L:g,t:0,T:.45+n*.10};m.air=true;m.on=null;m.from=m.y;say('soar',{x:m.x,y:m.y})}
   // `auto`: handed over in passing, without a card to choose.
   function choose(i,auto=false){const k=m.offer?.[i];m.offer=null;if(!k)return;let good=true,id=k,jack=false;if(k==='luck'){const r=dice();if(r<.45)good=false;else{id=pick(Object.keys(BOONS).filter(k=>k!=='luck'&&!(m.boons[k]>1)));jack=r>.82}}
     if(good)for(let j=0;j<(jack?2:1);j++){if(id==='rocket'){if(!m.rocket)soar(5)}else if(id==='rope'){m.rope+=2}else m.boons[id]++}
     say('boon',{good,id,jack,auto})}
   function knock(x,why){if(m.rocket||m.inv>0)return;m.inv=1;m.hold=0;m.power=0;m.from=Math.max(m.from,m.y);m.on=null;m.air=true;m.off=null;m.vy=6.4;m.vx=(m.x>=x?1:-1)*3.4;m.stun=.35;m.streak=0;say('knock',{x:m.x,y:m.y,why})}
   function step(dt){
     m.t+=dt;m.inv=Math.max(0,(m.inv||0)-dt);m.stun=Math.max(0,m.stun-dt);m.squat=Math.max(0,m.squat-dt);m.offT=Math.max(0,(m.offT||0)-dt);
     const l=list();
     for(const L of l){if(L.foe){const f=L.foe,e=L.w/2-.45;f.x+=f.d*f.v*dt;if(Math.abs(f.x)>e){f.x=cl(f.x,-e,e);f.d=-f.d}if(f.hit>0)f.hit-=dt}
       if(L.kind==='crack'&&L.at!=null&&!L.gone&&m.t-L.at>mix(1.5,.95,P.D)){L.gone=true;L.back=m.t+3;say('crumble',{x:L.x,y:L.y});if(m.on===L){m.on=null;m.air=true;m.from=m.y;m.vx=0;m.vy=0}}
       if(L.gone&&L.back<m.t){L.gone=false;L.at=null}}
     if(m.rocket){const r=m.rocket;r.t+=dt;const k=Math.min(1,r.t/r.T),e=k*k*(3-2*k);m.x=mix(r.x,px(r.L),e);m.y=mix(r.y,py(r.L),e)+Math.sin(k*Math.PI)*1.3;for(const L of l)if(L.item&&hyp(px(L)-m.x,L.y+.5-m.y)<1.2)take(L);else if(L.foe&&hyp(px(L)+L.foe.x-m.x,L.y+.3-m.y)<1)fell(L);if(k>=1){m.rocket=null;m.from=m.y;m.x=cl(m.x,-WALL+BODY,WALL-BODY);land(r.L)}return}
     if(!m.air){
       const L=m.on;m.x+=px(L,m.t)-px(L,m.t-dt);m.y=py(L);if(m.slip){m.x+=m.slip*dt;m.slip*=1-dt*1.6;if(Math.abs(m.slip)<.05)m.slip=0}
       if(!shown(L)||Math.abs(m.x-px(L))>L.w/2+.22){m.on=null;m.air=true;m.from=m.y;m.vy=0;m.vx=m.slip||0;m.slip=0;m.off=L;m.offT=.2}
       else{if(m.hold>0&&m.stun<=0){m.hold+=dt;m.power=Math.min(1,m.power+dt/full)}
         if(L.thorn&&m.x*0+Math.sign(m.x-px(L))===L.thorn&&Math.abs(m.x-px(L))>.35&&spike(L)>.9)knock(px(L),'thorn')}
     }else{
       if(m.sprung){const to=m.hold>0?m.dir*3.9:0;m.vx+=cl(to-m.vx,-15*dt,15*dt)}
       const oy=m.y;m.vx+=wind(m.y)*dt;m.vy=Math.max(-17+m.boons.umbrella*5+Math.min(8,gv('bird')*12),m.vy-G*dt);m.x+=m.vx*dt;m.y+=m.vy*dt;
       if(m.x<-WALL+BODY){m.x=-WALL+BODY;if(m.vx<0){m.vx=-m.vx*.62;m.face=1;say('wall',{x:-WALL,y:m.y})}}else if(m.x>WALL-BODY){m.x=WALL-BODY;if(m.vx>0){m.vx=-m.vx*.62;m.face=-1;say('wall',{x:WALL,y:m.y})}}
       if(m.y>m.from)m.from=m.y;
       if(m.vy<0)for(const L of l){if(L===m.off&&m.offT>0)continue;const ty=py(L);if(oy>=ty-.03&&m.y<=ty+.001&&Math.abs(m.x-px(L))<=L.w/2+grip()&&shown(L)){land(L);break}}
       // the rope catches whoever falls too far
       if(m.air&&m.rope>0&&m.vy<-9&&m.y<m.L[m.top].y-3.4){m.rope--;const g=[...m.L].slice(0,m.top+1).reverse().find(L=>!L.gone&&L.kind!=='spring'&&L.kind!=='blink'&&!L.foe&&!L.thorn)||m.L[0];m.rocket={x:m.x,y:m.y,L:g,t:0,T:.7,rope:1};say('rope',{x:m.x,y:m.y})}
     }
     // things and folk within reach
     for(const L of l){const X=px(L);if(L.item&&hyp(X+L.item.x-m.x,py(L)+L.item.h-(m.y+.45))<.62)take(L);
       if(L.foe&&!m.rocket){const f=L.foe,dx=X+f.x-m.x,dy=m.y-py(L);if(Math.abs(dx)<.55&&dy>-.5&&dy<.75&&!(m.inv>0)){if(m.air&&m.vy<-1&&dy>.12){fell(L);m.vy=8.4;m.from=m.y;say('stomp',{x:m.x,y:m.y})}else if(m.fire>0){fell(L)}else knock(X+f.x,'foe')}}}
     // the chief on high
     const b=m.lord;if(b&&b.hp>0&&!m.done){
       b.hit=Math.max(0,b.hit-dt);const to=Math.min(m.L.length-1,m.top+3);b.n+=cl(to-b.n,-dt*4,dt*4);b.t-=dt;
       if(b.t<=0&&!b.act){b.act=pick([['gust'],['ball'],['ball','quake'],['ball','gust'],['ball','quake','ball']][P.land]);b.at=.85;b.aimX=m.x;say('wind',{act:b.act})}
       if(b.act&&(b.at-=dt)<=0){const a=b.act,q=m.L[Math.round(b.n)]||m.L[m.L.length-1];b.act='';b.t=mix(4.4,2.9,P.D)*(b.angry?.75:1);say('throw',{act:a});
         if(a==='ball'){for(let j=0;j<1+(b.angry?1:0);j++)m.shots.push({x:q.x+(j?1:-1)*.4,y:q.y+.9,vx:(b.aimX>q.x?1:-1)*(1.2+dice()*1.4),vy:2.5,r:.34,t:0})}
         else if(a==='gust')m.gust={t:2.2,a:(m.x>0?-1:1)*mix(2.4,3.8,P.D)};else for(const L of m.L)if(L.i>m.n+1&&L.i<m.n+4&&!L.kind&&!L.foe){L.kind='crack';break}}}
     if(m.gust){m.gust.t-=dt;if(m.air)m.vx+=m.gust.a*dt;if(m.gust.t<=0)m.gust=null}
     for(const s of m.shots){s.t+=dt;s.vy-=G*.55*dt;const oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;if(Math.abs(s.x)>WALL-.35){s.x=Math.sign(s.x)*(WALL-.35);s.vx=-s.vx}if(s.vy<0)for(const L of l)if(shown(L)&&oy>=py(L)+s.r-.03&&s.y<=py(L)+s.r&&Math.abs(s.x-px(L))<L.w/2){s.y=py(L)+s.r;s.vy=3.6;say('bounce',{x:s.x,y:s.y});break}
       if(hyp(s.x-m.x,s.y-m.y-.45)<.62&&!(m.inv>0)&&!m.rocket){s.dead=true;if(m.fire>0)say('smash',{x:s.x,y:s.y});else knock(s.x,'ball')}if(s.y<m.y-9||s.t>9)s.dead=true}
     m.shots=m.shots.filter(s=>!s.dead);
     // without an end, but with a storm that climbs after you
     if(P.run&&m.first){Object.assign(P,leg(m.high));const v=mix(.42,1.55,Math.min(1,m.high/320))+Math.max(0,m.high-320)/900;m.storm=Math.max(m.storm+v*dt,m.high-15);if(m.y<m.storm+.2){m.done={won:false};say('lost')}if(opt.best>=20&&!m.told&&m.high>=opt.best+1){m.told=true;say('record')}const g=Math.floor(m.high/60);if(g>(m.gate||0)){m.gate=g;say('gate',{n:g*60})}}
   }
   const spike=L=>{const v=(m.t+L.p)%2.8;return v<1.5?0:v<1.9?.25:v<2.7?1:.4};
   function fell(L){const f=L.foe;L.foe=null;m.kills++;m.met.add(FOE[f.kind]);say('fell',{x:px(L)+f.x,y:py(L)+.4,kind:f.kind});coin(2,px(L)+f.x,py(L)+.5)}
   let rest_=0;
   function tick(dt){if(!(dt>0)||m.offer||m.done)return;rest_=Math.min(.1,rest_+dt);while(rest_>=DT&&!m.done&&!m.offer){rest_-=DT;step(DT)}}
   // The dotted arc for the leap that would be made now.
   function arc(){if(m.air||m.stun>0||m.power<.12||m.rocket)return null;const [vx,vy]=speed((m.power-.12)/.88,m.dir),dots=[],f=flight(m.x,m.y,vx,vy,{list:list(),mark:dots,from:m.on});return {dots,k:m.fire>0?1:aim(),hit:f.L}}
   const marks=()=>[m.done?.won?1:0,m.done?.won&&m.falls<=fallsOf(P)?1:0,m.done?.won&&(P.third==='coin'?m.picked>=coinsOf(P):P.third==='time'?m.t<=timeOf(P):m.fired>0)?1:0];
   return Object.assign(m,{press,turn,let:let_,choose,tick,arc,flight,speed,px,py,shown,fades,spike,wind,marks,list,full,part:()=>P.run?1:Math.min(.99,m.top/P.goal)})
 }
 // A robot with human thumbs: it looks for the leap that lands safest on a ledge above and is off by a little.
 function pilot(m,err=.03,think=.35,max=300,dice=Math.random){
   let w=.3,go=null,lost=0;for(let t=0;t<max&&!m.done;t+=1/60){
     if(m.offer){const i=m.offer.findIndex(k=>k!=='luck');m.choose(i<0?0:i);continue}
     m.tick(1/60);m.first=true;
     if(m.sprung&&m.air){const U=m.L[Math.min(m.L.length-1,m.n+1)],dx=m.px(U)-m.x,d=Math.abs(dx)<.35?0:Math.sign(dx);if(d){if(!m.hold)m.press(d);else m.turn(d)}else if(m.hold)m.let();go=null;continue}
     if(m.air||m.stun>0||m.rocket){go=null;if(m.hold)m.let();continue}
     if(go){if(m.power>=go.k||m.power>=1){m.let();go=null;w=think*(.6+dice()*.8)}continue}
     if((w-=1/60)>0)continue;
     const L=m.on;let best=null;
     for(const n of [1,2,3,0].slice(0,L.aside?4:3)){const up=m.L[Math.min(m.L.length-1,m.n+n)];if(up===L)continue;for(const d of [-1,1])for(let k=0;k<=1;k+=.04){const wait=(k*.88+.12)*m.full,[vx,vy]=m.speed(k,d),f=m.flight(m.x,m.y,vx,vy,{list:m.list(),t:m.t+wait,from:L});if(f.L!==up)continue;const e=up.w/2-Math.abs(f.x-m.px(up,m.t+wait+f.s));const foe=up.foe&&Math.abs(m.px(up)+up.foe.x-f.x)<.7?.5:0;if(e-foe>(best?.e??.10))best={d,k:k*.88+.12,e:e-foe}}if(best)break}
     if(best){lost=0;go={k:cl(best.k+(dice()+dice()-1)*err*2,.13,1)};m.press(best.d)}
     else{const want=m.L[Math.min(m.L.length-1,m.n+1)],to=(want.x>m.x?1:-1)*(lost%9>5?-1:1),edge=(m.x-m.px(L))*to>L.w/2-.55;lost++;m.press(edge&&lost<14?-to:to);m.tick(1/60);m.let();w=.12}
   }return m}
 const sheets=()=>['pl-dream','pl-kit','pl-mobs','pl-bossa','pl-bossb','pl-snow','gate-folk','gate-big','gate-toys','pl-toys'];
 // ------------------------------------------------------------ on the screen
 const LOOK=[['#5ab0f4','#e6f7ff','#9ad45a','#5f9a38'],['#2aa4dc','#ccfaf4','#ecc088','#e05058'],['#7a8ae0','#ffd8a0','#eebc6c','#b87a40'],['#3a3aa0','#e0b4e8','#ffffff','#c8b8f4'],['#30205a','#e8705a','#8a7cb4','#4e4270']];
 function create(host){
   const {pen,level,skill}=host,{toy,text}=pen,m=model(level,HavenPlay.dice(host.seed??level*71+29),skill,false,host.opt||{}),P=m.plan,best0=host.opt?.best||0,fx=host.sparks(220),later=[],ONE=60,CP=.969;
   const V={y:0,u:44,ox:200,oy:560},hero={x:0,face:1,flash:0,pop:0,hard:0};
   let t=0,W=390,H=800,msg=null,over=null,tip='',tipT=0,shown=0,hpBar=1,coinT=0,helped=level<=2&&(level||best0<20)?1:0,low=P.boss?1:0,press=[0,0],full=false,dash=0;
   const wait=(s,f)=>later.push([s,f]),shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec},told=new Set(),teachOnce=(k,s)=>{if(!told.has(k)&&level<20){told.add(k);teach(s,3.2)}};
   const near=()=>m.L.concat(m.S).filter(L=>L.y>V.y-(H-V.oy)/V.u-2.6&&L.y<V.y+V.oy/V.u+2);
   const me={m,P,light:host.light,fx,pen,hero,dt:0,glad:false,near,over:c=>{c.translate(V.ox,V.oy);c.scale(V.u/ONE,V.u/ONE)},arc};
   const way=host.light&&globalThis.PlaySpire?PlaySpire.create(me):null,deep=()=>way&&!way.lost&&!!host.light;
   const at=(x,y)=>way?way.at(x,y):[x*ONE,-(y-V.y)*CP*ONE],spot=(x,y)=>[x*ONE,-y*CP*ONE];
   const NEWS={1:'꾹 눌러 힘을 모으고, 떼면 폴짝!',2:'왼쪽을 누르면 왼쪽으로 뛰어요!',3:'벽에 부딪히면 통 튕겨요!',4:'심술이는 위에서 밟아요!',6:'구름 발판은 둥둥 떠다녀요!',8:'통통 발판에서는 누른 쪽으로 날아요!',10:'종을 울려서 대장을 혼내요!',11:'얼음은 미끄러워요!',18:'금 간 발판은 얼른 떠나요!',28:'깜빡이는 발판은 때를 봐요!',33:'가시가 들어갈 때 지나가요!'};if(NEWS[level])teach(NEWS[level],6);else if(!level&&best0<20)teach('먹구름보다 높이 올라가요!',5);
   const word=(s,size=25,c='#fff',e='#7a3b12',h=1.7,x=m.x,y=m.y)=>{const [a,b]=spot(cl(x,-2.6,2.6),y+h);fx.say(a,b,s,size*1.25,c,e)},flower=(x,y,r,c,n)=>{const [a,b]=spot(x,y);if(deep())way.pop(a,b,r*ONE,c,n);else fx.impact(a,b,r*42,{color:c})},halo=(x,y,r,c,f)=>{if(deep())way.ring(...spot(x,y),r*ONE,c,f)};
   const party=(n=6)=>{for(let k=0;k<n;k++)wait(k*.2,()=>fx.burst((Math.random()-.5)*W/V.u*.8*ONE,-(V.y+Math.random()*H*.5/V.u)*CP*ONE,26,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60}))};
   function heard(){
     for(const e of m.events.splice(0)){
       const x=e.x??m.x,y=e.y??m.y;
       switch(e.k){
         case 'jump':host.sound('jump');host.sound('swish',.4+e.k*.4);host.buzz(10);hero.pop=1;if(deep())way.dust(...spot(x,y),ONE*(.35+e.k*.35),'#ffffff',4+Math.round(e.k*4));if(e.k>.9){host.punch(.012);halo(x,y+.1,.9,'#ffffff',.35)}break;
         case 'hop':host.sound('step',1);hero.pop=.5;break;
         case 'land':{const k=cl(e.v/6,0,1);hero.hard=k;host.sound('land',.5+k*.5);if(k>.5){host.sound('knock',k);host.shake(3+k*7);host.buzz(20)}if(m.on)m.on.dip=.4+k;if(deep())way.dust(...spot(x,y),ONE*(.34+k*.5),e.kind==='ice'?'#d8f4ff':'#ffffff',4+Math.round(k*6));break}
         case 'mid':host.sound('pop',Math.min(8,m.streak));halo(x,y+.05,.9,'#ffe27a',.3);word('쏙!',20,'#ffe14a','#a04a10',1.35);break;
         case 'streak':host.sound('twinkle');host.punch(.014);word(e.n+'번 연속!',27,'#ffe14a','#a04a10',2.0);break;
         case 'fall':host.sound('invalid');host.shake(12);host.buzz(60);hero.flash=.6;word(e.n>=5?'아이고야!':'어이쿠!',28,'#cfe8ff','#1a3a7a',1.6);break;
         case 'wall':host.sound('knock',.6);host.buzz(8);flower(x*.94,y+.4,.34,'#ffffff',3);break;
         case 'spring':host.sound('boing');host.sound('jump');host.punch(.02);if(m.on)m.on.boing=1;{const L=m.off;if(L)L.boing=1}halo(x,y,1.1,'#ffb0d0',.4);teachOnce('spring','누른 쪽으로 날아가요!');break;
         case 'stomp':host.sound('boing');host.punch(.018);host.buzz(24);hero.pop=1;word('콩!',26,'#fff','#d0508a',1.2);break;
         case 'fell':host.sound('pop',2+m.kills%6);host.sound('mallet');host.shake(4);if(deep())way.fell(e);else fx.impact(...spot(x,y),34,{color:'#ffb03a'});break;
         case 'knock':host.sound('invalid');host.sound('knock');host.shake(12);host.slow(.18);host.buzz(50);hero.flash=1;flower(x,y+.5,.7,'#ff5a6a',8);word('아야!',26,'#ffe0e0','#a01a3a',1.5);break;
         case 'coin':if(coinT<=0){coinT=.05;host.sound('collect',.6)}if(deep())for(let i=0;i<3;i++)way.form(1,spot(x,y)[0]+(Math.random()-.5)*20,spot(x,y)[1],8,'#ffd84a',{vy:-80-Math.random()*40,vx:(Math.random()-.5)*90});else fx.burst(...spot(x,y),4,{color:['#ffe14a','#fff'],speed:150,r:4});break;
         case 'take':host.sound('power');host.buzz(16);host.punch(.016);{const q={wing:['날개!','#ffe08a','#a04a10'],rope:['밧줄!','#fff0c0','#8a5a1a'],star:['불꽃 별!','#ffd46a','#a03a10']}[e.kind];word(q[0],26,q[1],q[2],1.7);halo(x,y,1.1,q[1]);flower(x,y,.6,q[1],10);if(e.kind==='wing')teachOnce('wing','공중에서 한 번 더 눌러요!')}break;
         case 'gift':host.sound('gift');flower(x,y,.8,'#c88aff',10);break;case 'empty':host.sound('invalid');word('꽝!',28,'#e0c8ff','#4a2a7a',1.7);break;
         case 'kindle':host.sound('ignite');host.flash(.25);host.buzz(40);halo(m.x,m.y+.5,1.8,'#ffb03a');word('불꽃 준비!',27,'#ffd46a','#b03a0a',2.0);teachOnce('fire','다음 점프는 불꽃 점프!');break;
         case 'soar':host.sound('power');host.sound('ignite');host.flash(.4);host.punch(.05);host.shake(9);host.buzz(60);shout('불꽃 점프!','#ff5a1a','#fff2c0');halo(x,y+.3,2.4,'#ffb03a');flower(x,y+.3,1.2,'#ff8a2a',14);break;
         case 'rope':host.sound('swish');host.sound('power',.6);word('휘익!',28,'#fff0c0','#8a5a1a',1.6);break;
         case 'flap':host.sound('swish');host.sound('jump');hero.pop=1;halo(x,y+.2,.9,'#fff3d0',.4);if(deep())for(let i=0;i<5;i++)way.form(5,spot(x,y)[0]+(Math.random()-.5)*50,spot(x,y)[1],10,'#fff3d0',{vx:(Math.random()-.5)*160,vy:40+Math.random()*60});break;
         case 'crumble':host.sound('stone');break;
         case 'rest':host.sound('chirp');host.sound('hello');break;case 'offer':break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.jack)shout('대박!','#ffab1c');else if(e.auto)shout(BOONS[e.id][0]+'!','#ff8a2e');if(e.good)halo(m.x,m.y+.5,1.8,'#ffe27a');break;
         case 'bell':host.sound('hammer');host.sound('twinkle');host.sound('mallet');host.shake(10);host.flash(.3);host.punch(.035);host.buzz(60);if(m.on)m.on.swing=1;if(deep()&&m.lord)way.toll(x-1.2,y+.7,m.lord.ox??0,(m.lord.oy??y+5)+.6);word('댕~!',38,'#ffe14a','#a03a10',2.2,x-1.0,y);break;
         case 'strike':wait(.3,()=>{const l=m.lord;host.sound('stone');host.shake(14);host.buzz(40);flower(l.ox??0,(l.oy??m.y+5)+.7,1.2,'#ffb03a',14)});break;
         case 'angry':host.sound('roar');host.shake(12);shout('화가 났어요!','#ff4a3a');break;
         case 'wind':host.sound('clock',.6);break;case 'throw':host.sound(e.act==='gust'?'sweep':'roar',.6);host.shake(5);if(e.act==='gust')word('휘이잉!',28,'#e0f4ff','#2a5a9a',3);else teachOnce('ball','공을 피해요!');break;
         case 'bounce':host.sound('knock',.3);if(deep())way.dust(...spot(x,y-.3),ONE*.3,'#fff0dc',3);break;case 'smash':host.sound('stone');flower(x,y,.8,'#d8b090',10);break;
         case 'beaten':{const l=m.lord;host.sound('win');host.sound('hammer');host.flash(.7);host.shake(24);host.slow(.8);host.buzz(120);for(let k=0;k<7;k++)wait(.3+k*.12,()=>{host.sound('stone');flower((l.ox??0)+(Math.random()-.5)*2.4,(l.oy??m.y)+.5+(Math.random()-.5)*2,.6+Math.random()*.7,k%2?'#ff7a2a':'#ffd03a',9)});shout('대장을 이겼다!','#ff8a1e');break}
         case 'won':host.sound('win');host.sound('cheer');me.glad=true;if(!P.boss)shout('꼭대기다!','#ff9a1e');party();break;
         case 'gate':host.sound('win');host.flash(.3);shout(e.n+'미터!','#ff8a1e');party(3);break;
         case 'record':host.sound('win');host.sound('twinkle');host.flash(.5);host.punch(.04);host.buzz(60);shout('새 기록!','#ff5a9a');halo(m.x,m.y+.6,2.4,'#ffe27a');break;
         case 'lost':host.sound('lose');host.flash(.4);host.shake(20);break
       }
     }
   }
   function tick(dt,stick,w,h){
     W=w;H=h;const wide=w>h*1.02;
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:k==='luck'})),i=>{m.choose(i);heard()},'쉬어 가며 선물 하나!');
     t+=dt;me.dt=dt;coinT-=dt;tipT=Math.max(0,tipT-dt);if(msg&&(msg.t+=dt)>1.5)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);press=press.map(v=>Math.max(0,v-dt*5));
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();fx.tick(dt);way?.tick(dt);m.tick(dt);heard();
     if(hop){
       if(m.done||m.offer||m.rocket||m.stun>0||t>hop.until)hop=null;
       else if(!m.air){m.press(hop.d);hop=null;up()}
     }
     hero.x=m.x;hero.face+=(m.face-hero.face)*Math.min(1,dt*18);hero.flash=Math.max(0,hero.flash-dt*2.6);hero.pop=Math.max(0,hero.pop-dt*4.5);
     if(m.hold>0&&!m.air){press[m.dir<0?0:1]=1;const n=m.power>=1;if(n&&!full){host.sound('tap');host.buzz(12)}full=n;if(helped&&m.power>.5)helped=0}else full=false;
     // the eye looks a little ahead, and races after whoever falls
     const drop=m.air&&m.vy<-9,to=m.y+(drop?-1.6:1.5+Math.min(1,m.power)*.6);V.y+=(to-V.y)*(1-Math.exp(-dt*(m.rocket?8:drop?9:4.6)));
     const u=wide?Math.min(w/9,h/11.5):Math.min(w/8.75,h/14);V.u=u;V.ox=w/2;low+=((m.lord&&m.lord.hp>0?1:0)-low)*Math.min(1,dt*2.5);V.oy=wide?h*(.66+.06*low):h*(.63+.07*low);if(!t||V.first===undefined){V.first=1;V.y=m.y+1.5}
     if(m.lord)hpBar+=(Math.max(0,m.lord.hp/m.lord.max)-hpBar)*Math.min(1,dt*9);
     if(m.done&&!over)over=P.run?{run:true,n:Math.floor(m.high),unit:'미터',won:false,met:[...m.met],coins:Math.round(m.coins),wait:1100}:{won:true,marks:m.marks(),coins:Math.round(m.coins),met:[...m.met],title:P.boss?'종탑을 되찾았어요!':'탑 꼭대기에 섰어요!',wait:1700}
   }
   // The one control: the side that is held is where the leap will go.
   // A very short tap just before landing should make one small hop.
   // Flaps, steering a spring jump and charged releases keep their own rules.
   let hop=null;
   const sideOf=x=>x<W/2?-1:1,down=x=>{hop=null;if(!m.done&&!m.offer)m.press(sideOf(x))},
     move=x=>{if(m.hold>0&&Math.abs(x-W/2)>5)m.turn(sideOf(x))},
     up=()=>{
       if(m.hold>0&&m.air&&m.vy<0&&!m.sprung&&!m.rocket&&!m.done&&!m.offer&&!(m.stun>0))hop={d:m.dir,until:t+.11};
       m.let();heard()
     };
   const KEY={arrowleft:-1,a:-1,arrowright:1,d:1,' ':0,arrowup:0,w:0,enter:0};let held='';
   const key=(k,again)=>{if(!(k in KEY))return false;const d=KEY[k]||m.face||1;if(!again){hop=null;if(held&&m.hold>0)m.turn(d);else m.press(d);held=k}return true},keyup=k=>{if(k===held){held='';up()}};
   // The dotted way of the leap that is being gathered.
   function arc(c){
     const a=m.hold>0&&m.arc();if(!a)return;dash=(dash+me.dt*1.6)%1;const n=a.dots.length/2,far=Math.floor(n*a.k),step=9,col=m.fire>0?'#ff7a2a':m.power>.96?'#ff6a4a':'#ffffff';let last=null;
     for(let i=Math.floor(dash*step)+4;i<far;i+=step){const [x,y]=at(a.dots[i*2],a.dots[i*2+1]+.4),k=1-i/n*.45,z=a.k<1?cl((far-i)/40,0,1):1;c.globalAlpha=z;c.fillStyle='rgba(50,30,80,.55)';c.beginPath();c.arc(x,y,8.4*k,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.arc(x,y,5.8*k,0,TAU);c.fill();last=[x,y]}
     c.globalAlpha=1;if(a.k>=1&&a.hit){const i=n-1,[x,y]=at(a.dots[i*2],m.py(a.hit)),z=1+Math.sin(t*10)*.08;c.lineWidth=9;c.strokeStyle='rgba(50,30,80,.5)';c.beginPath();c.ellipse(x,y,30*z,10*z,0,0,TAU);c.stroke();c.lineWidth=5;c.strokeStyle=col;c.stroke()}
   }
   function arrow(c,x,y,r,d,k,p){
     c.save();c.translate(x,y+k*3);c.scale(1-k*.08,1-k*.08);c.globalAlpha=.62+.38*k;c.fillStyle='rgba(40,28,76,.30)';c.beginPath();c.arc(0,4,r,0,TAU);c.fill();c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,k?'#ffd66a':'#a8e4ff');g.addColorStop(1,k?'#ff8a2a':'#4aa8f0');c.fillStyle=g;c.beginPath();c.arc(0,0,r-4.5,0,TAU);c.fill();c.fillStyle='#ffffff40';c.beginPath();c.ellipse(0,-r*.42,r*.56,r*.28,0,0,TAU);c.fill();
     if(p>0){c.lineWidth=6;c.lineCap='round';c.strokeStyle=p>.96?'#ff3a1a':'#fff6c0';c.beginPath();c.arc(0,0,r-2,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,p));c.stroke()}
     // a leap: a bow with a head
     c.scale(d,1);c.lineCap=c.lineJoin='round';for(const [w,col] of[[r*.26,k?'#b0500e':'#1c5aa8'],[r*.14,'#fff']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(-r*.46,r*.32);c.quadraticCurveTo(-r*.12,-r*.60,r*.34,-r*.02);c.moveTo(r*.36,-r*.34);c.lineTo(r*.36,r*.02);c.lineTo(r*.0,r*.06);c.stroke()}c.restore()
   }
   function front(c,w,h){
     const wide=w>h*1.02,y0=wide?64:112,r=wide?Math.min(42,h*.10):Math.min(42,w*.105),by=h-r-(wide?22:Math.max(24,h*.04)),bx=r+(wide?34:22);
     arrow(c,bx,by,r,-1,press[0],m.hold>0&&m.dir<0?m.power:0);arrow(c,w-bx,by,r,1,press[1],m.hold>0&&m.dir>0?m.power:0);
     if(helped&&!m.done&&!m.hold){const x=w-bx,k=(t*1.1)%1;c.lineWidth=5;c.strokeStyle='rgba(255,255,255,'+(1-k)+')';c.beginPath();c.arc(x,by,r+4+k*22,0,TAU);c.stroke()}
     // how strong the leap is, right by Dream
     if(m.hold>0&&!m.air&&m.power>.05){const [a,b]=at(m.x,m.y),s=V.u/ONE,x=V.ox+a*s,y=V.oy+b*s-V.u*1.42,L=Math.min(74,V.u*1.6),k=m.power;c.fillStyle='rgba(40,24,70,.6)';pen.round(c,x-L/2-4,y-9,L+8,18,9);c.fill();c.fillStyle='#fffaf2';pen.round(c,x-L/2-1.5,y-6.5,L+3,13,6.5);c.fill();const g=c.createLinearGradient(x-L/2,0,x+L/2,0);g.addColorStop(0,'#6ae0c0');g.addColorStop(.55,'#ffd84a');g.addColorStop(1,'#ff5a2a');c.fillStyle=g;pen.round(c,x-L/2+1,y-4,Math.max(8,(L-2)*k),8,4);c.fill()}
     // the way up the tower
     {const X=wide?w-26:w-15,Y0=wide?h*.24:h*.24,Y1=wide?h*.66:h*.60,k=P.run?(m.y%60)/60:cl(m.y/m.L[m.L.length-1].y,0,1),z=Y1-(Y1-Y0)*k,top=P.run?(m.high%60)/60:cl(m.L[m.top].y/m.L[m.L.length-1].y,0,1);c.fillStyle='rgba(40,24,70,.38)';pen.round(c,X-6,Y0-6,12,Y1-Y0+12,6);c.fill();c.fillStyle='#ffffff';pen.round(c,X-3,Y0-3,6,Y1-Y0+6,3);c.fill();c.fillStyle='#ffc23a';const q=Y1-(Y1-Y0)*top;pen.round(c,X-3,q-3,6,Y1-q+6,3);c.fill();if(m.lord)m.L.forEach(L=>{if(L.kind==='bell')toy(c,'star',0,X,Y1-(Y1-Y0)*L.y/m.L[m.L.length-1].y+7,14,{alpha:L.used?.35:1})});toy(c,P.boss?LORDPIC[P.land]:'skygate',0,X,Y0+4,P.boss?26:24);toy(c,'dream-ne',0,X,z+12,27)}
     if(P.run&&m.first&&!m.done){const d=m.y-m.storm;if(d<7){const b=.5+.5*Math.sin(t*12),k=cl((7-d)/6,0,1);const g=c.createLinearGradient(0,h,0,h*.62);g.addColorStop(0,'rgba(120,50,220,'+(.42*k+.12*b*k)+')');g.addColorStop(1,'rgba(120,50,220,0)');c.fillStyle=g;c.fillRect(0,h*.62,w,h*.38)}}
     if(m.lord&&m.lord.hp>0){const n=m.lord.max,s=26,X=w/2-(n-1)*s/2,Y=y0;c.fillStyle='rgba(50,30,70,.42)';pen.round(c,X-s*.8-26,Y-3,(n-1)*s+s*1.6+30,30,15);c.fill();toy(c,LORDPIC[P.land],0,X-s*.95,Y+25,32);for(let i=0;i<n;i++)toy(c,'heart',0,X+i*s+4,Y+23,i<m.lord.hp?23:18,{alpha:i<m.lord.hp?1:.32})}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.1?1-(k-1.1)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.30);c.scale(s,s);text(c,msg.txt,0,0,Math.min(44,w*.105),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(19,w*.044);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,Y=wide?h-s*1.7:y0+(m.lord?56:20);pen.round(c,w/2-q/2,Y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,Y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   // ------------------------------------------- without the graphics card
   function flat(c,w,h){
     const L0=LOOK[P.run?Math.floor(Math.max(0,V.y)/60)%5:P.land];let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,L0[0]);g.addColorStop(1,L0[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
     for(let i=0;i<7;i++){const s=.6+(i%3)*.4,y=((i*173+V.y*(10+s*14))%(h+160))-80,x=(i*.618%1)*w;c.globalAlpha=.30+.1*(i%3);c.fillStyle='#fff';for(const [a,b,r] of[[-30,4,20],[0,-6,28],[32,4,19]]){c.beginPath();c.arc(x+a*s,y+b*s,r*s,0,TAU);c.fill()}}c.globalAlpha=1;
     c.save();me.over(c);for(const s of[-1,1]){c.fillStyle=L0[3];const [x]=at(s*(WALL+.4),0);c.fillRect(x-22,-V.oy*ONE/V.u,44,h*ONE/V.u);c.fillStyle='#ffffff30';c.fillRect(x-16,-V.oy*ONE/V.u,8,h*ONE/V.u)}
     for(const L of near()){
       if(!m.shown(L))continue;const jig=L.kind==='crack'&&L.at!=null?Math.sin(t*55)*2:0,[x,y]=at(m.px(L),m.py(L)),wd=L.w*ONE;c.globalAlpha=.3+.7*m.fades(L);c.fillStyle='rgba(40,24,60,.55)';pen.round(c,x-wd/2-3+jig,y-3,wd+6,32,11);c.fill();c.fillStyle=L.kind==='ice'?'#8ad8ff':L.kind==='cloud'?'#cfe4ff':L.kind==='crack'?'#a8815c':L.kind==='blink'?'#a894ff':L0[3];pen.round(c,x-wd/2+jig,y,wd,26,9);c.fill();c.fillStyle=L.kind==='ice'?'#e6faff':L.kind==='cloud'?'#ffffff':L.kind==='crack'?'#e6c8a0':L.kind==='blink'?'#eee8ff':L0[2];pen.round(c,x-wd/2+jig,y,wd,12,6);c.fill();
       if(L.kind==='crack'){c.strokeStyle='#6a4024';c.lineWidth=3;c.beginPath();for(const q of[-36,0,36]){c.moveTo(x+q,y+1);c.lineTo(x+q+6,y+11);c.lineTo(x+q-3,y+22)}c.stroke()}
       if(L.kind==='spring'){c.fillStyle='#ff5a86';pen.round(c,x-26,y-13,52,14,7);c.fill()}if(L.thorn){const k=m.spike(L);c.fillStyle=k>.9?'#ff5a9a':'#c89ae8';for(let j=0;j<5;j++){const q=x+L.thorn*(18+j*11);c.beginPath();c.moveTo(q-5,y);c.lineTo(q,y-4-20*k);c.lineTo(q+5,y);c.fill()}}
       if(L.kind==='rest')toy(c,'camp1',t*8,x+wd*.3,y,46);if(L.kind==='goal')toy(c,'skygate',0,x,y+4,170);if(L.kind==='bell')toy(c,'towbell',0,x-wd*.3,y,96,{alpha:L.used?.5:1});
       if(L.item)toy(c,{coin:'goldcoin',coins:'goldcoin',wing:'g-bird',rope:'rope',star:'star',gift:'g-box-luck'}[L.item.k],0,x+L.item.x*ONE,y-L.item.h*ONE+22,L.item.k==='coins'?42:34);if(L.foe)toy(c,FOE[L.foe.kind],t*8,x+L.foe.x*ONE,y+3,56);c.globalAlpha=1}
     for(const s of m.shots){const [x,y]=at(s.x,s.y);toy(c,'rock',0,x,y+24,48,{rot:t*5})}
     const l=m.lord;if(l&&l.hp>0){const i=Math.floor(l.n),k=l.n-i,a=m.L[i],b=m.L[i+1]||a;l.ox=a.x+(b.x-a.x)*k;l.oy=a.y+(b.y-a.y)*k;const [x,y]=at(l.ox,l.oy);toy(c,LORDPIC[P.land],t*7,x,y,120,{wash:l.hit>0?'rgba(255,255,255,.5)':''})}
     if(P.run){const [,y]=at(0,m.storm);g=c.createLinearGradient(0,y-60,0,y+60);g.addColorStop(0,'rgba(80,40,150,0)');g.addColorStop(1,'rgba(60,34,120,.95)');c.fillStyle=g;c.fillRect(-w*2,y-60,w*4,h*3)}
     {const [x,y]=at(m.x,m.y);if(m.fire>0){g=c.createRadialGradient(x,y-34,4,x,y-34,60);g.addColorStop(0,'rgba(255,190,60,.9)');g.addColorStop(1,'rgba(255,90,20,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-34,60,0,TAU);c.fill()}c.save();c.translate(x,y+3);const q=m.hold>0&&!m.air?1-.3*m.power:m.air?1.1:1;c.scale(1/Math.sqrt(q),q);if(!(m.inv>0&&Math.sin(t*36)>.3))pen.hero(c,0,0,74,{dx:m.face,dy:0,act:me.glad?'cheer':'',t:m.air?t*2:0});c.restore()}
     arc(c);c.translate(0,V.y*CP*ONE);fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;H=h;if(deep()&&way.draw(c,w,h,{y:V.y,u:V.u,ox:V.ox,oy:V.oy,dpr:host.dpr,poor:host.poor})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {ready:()=>!deep()||way.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&way.ready?way.mood:undefined},model:m,tick,draw,down,move,up,cancel:()=>{hop=null;m.hold=0;m.power=0;held=''},second:x=>{move(x);return true},key,keyup,get over(){return over},
     hud:()=>'<span>'+pen.chip('boots',1.4)+'<b>'+(P.run?Math.floor(m.high)+'m':m.n+'/'+P.goal)+'</b></span>'+(P.run?best0?'<span>'+pen.chip('crown',1.3)+'<b>'+Math.max(best0,Math.floor(m.high))+'m</b></span>':'':'<span>'+pen.chip('cloud',1.4)+'<b>'+m.falls+'</b></span>')+(m.rope||m.wings?'<span>'+pen.chip(m.wings?'g-bird':'rope',1.35)+'<b>'+(m.wings||m.rope)+'</b></span>':'')+'<span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({LIT:true,LORD,LORDPIC,FOE,BOONS,WALL,plan,goals,sheets,model,pilot,create})
})();
