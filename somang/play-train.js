// 노아의 동물 기차: Dream drives a little train over a meadow that the flood is
// closing in on. Whoever is met jumps into a wagon; two of a kind in a row are a
// pair, and pairs walk up the ramp of the ark. One finger points the way, the
// whistle makes a dash that nothing stops. A long train earns more in one visit
// but gets in its own way. Every tenth stage has a chief; without an end it is a
// run against the water, which every pair pushes back.
// The rules are a plain model that can be played without a screen;
// play-rails.js draws it on the graphics card.
globalThis.PlayTrain=(()=>{
 'use strict';
 const TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,turn=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
 const WHO=['토끼','병아리','돼지','개구리','여우','코끼리','사자','펭귄','기린','판다','원숭이','하마'],KIN=12;
 const LORD=['wolf','queen','sheriff','thunder','dragon'],LORDPIC=['wolfq','queen','sheriff','thunder','dragon'],FOEPIC={slime:'slime',crab:'crab',cactling:'cactus',ghosty:'ghost',drake:'drake'};
 // a point of the way every STEP metres; the first wagon hangs FIRST behind, the next GAP each
 const STEP=.06,FIRST=1.02,GAP=.74,HEADR=.36,SPEED=3.3,DOCK=1.25;
 const FOLK=[[0,1,2,3,4,10],[7,11,3,1,5,2,10],[6,8,5,10,4,0,2],[9,0,7,4,6,3,8,1],[6,9,5,11,8,4,10,7,0]];
 const BOONS={
   heart:['튼튼한 바퀴','하트가 하나 늘어요','heart'],steam:['칙칙폭폭','기적이 가득 차요','traina'],time:['느긋한 비','시간이 15초 늘어요','clockq2'],pull:['맛있는 냄새','멀리서도 달려와요','carrot'],
   star:['별 손님 둘','누구하고나 짝이 돼요','star'],calm:['포근한 담요','야생 친구가 얌전해요','wagonp'],gold:['황금 기차','동전이 두 배','goldcoin'],luck:['몰라몰라','대박 아니면 꽝','g-box-luck']};
 // How long the rain leaves for each voyage, found with the robot below.
 const TIME=[45,45,55,50,80,65,115,80,55,90,60,90,75,75,150,100,165,115,70,80,95,80,90,95,180,110,150,125,80,125,115,105,110,180,165,90,150,140,80,95,150,140,150,180,180,165,165,175,115,150];
 const plan=level=>{
   if(!level)return {level:0,run:true,land:0,k:0,boss:false,D:.25,kin:FOLK[0].slice(0,5),want:[],time:60,A:6.2,B:7.6,many:7,foes:[],trees:6,cages:0,wild:.4,third:'multi'};
   const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10,D=(level-1)/49,m=Math.round,F=FOLK[land],s0=level*3%F.length,kin=[],want=[];
   for(let i=0,n=Math.min(F.length,level<3?2:3+(land>1?1:0)+(k>5?1:0)+(land===4?1:0));i<n;i++)kin.push(level<11?F[i]:F[(s0+i)%F.length]);
   const N=mix(3,15,D);
   if(boss)want.push({k:'boss',n:1});
   else switch(k){
     case 1:want.push({k:'kin',t:kin[0],n:level===1?1:m(N*.45)},{k:'kin',t:kin[1],n:level===1?1:m(N*.4)});break;
     case 2:want.push({k:'pair',n:m(N*1.05)});break;
     case 3:want.push({k:'foe',n:Math.min(5,2+land)},{k:'pair',n:m(N*.75)});break;
     case 4:want.push({k:'multi',t:2+(land>1?1:0),n:2+(land&1)+(land>2?1:0)});break;
     case 5:want.push({k:'free',n:Math.min(5,2+land)},{k:'pair',n:m(N*.6)});break;
     case 6:want.push({k:'kin',t:kin[0],n:m(N*.28)},{k:'kin',t:kin[1],n:m(N*.28)},{k:'kin',t:kin[2],n:m(N*.24)});break;
     case 7:want.push({k:'score',n:m(mix(90,225,D)/10)*10});break;
     case 8:want.push({k:'multi',t:3+(land===3?1:0),n:1+(land>1?1:0)},{k:'foe',n:Math.min(3,2+land)});break;
     case 9:want.push({k:'kin',t:kin[1],n:m(N*.38)},{k:'pair',n:m(N*.55)});break}
   const foe=['slime','crab','cactling','ghosty','drake'][land],nf=level<3?0:boss?land>1?1:0:k===3||k===8?2+(land>1?1:0):land||k>4?1+(k>6?1:0):0,foes=Array(nf).fill(foe);if(land>1&&k>3&&!boss)foes.push('slime');if(land===4&&(k===3||k===8))foes.splice(0,9,'slime','drake','slime');
   return {level,land,k,boss,D,kin,want,foes,time:TIME[level-1],A:mix(5.4,6.8,D)+(boss?.4:0),B:mix(6.8,8.6,D),many:level<3?5:5+Math.min(4,kin.length-1)+(boss?-1:0),trees:level<2?2:3+Math.min(6,land+Math.floor(k/2)),mud:land===2&&k>2?2:0,portal:land===3&&k>1&&!boss?1:0,storm:land===4&&!boss&&k!==3&&k!==8?1:0,cages:k===5?Math.min(5,2+land):0,wild:level<4?0:mix(.25,1,D),hp:boss?m(mix(9,27,D)):0,third:['multi','swift','safe'][(level+land)%3]}
 };
 const cutsOf=P=>P.level<13?0:P.level<27?1:P.level<41?2:3,multiOf=P=>P.level<12?2:P.level<32?3:4,swiftOf=P=>Math.max(8,Math.round(P.time*.22));
 const third=P=>P.third==='multi'?{t:'한 번에 '+multiOf(P)+'쌍 태우기',pic:'pairq'}:P.third==='swift'?{t:swiftOf(P)+'초 남기기',pic:'clockq2'}:{t:cutsOf(P)?['','한','두','세'][cutsOf(P)]+' 번까지만 끊기기':'기차 안 끊기기',pic:'wagonp'};
 const goals=level=>{const P=plan(level);return [{t:P.boss?'대장 이기기':'친구들 태우기',pic:P.boss?LORDPIC[P.land]:'arkq'},{t:'하트 두 개 남기기',pic:'heart'},third(P)]};

 function model(level,dice,skill=[0,0,0,0],quiet=false,opt={}){
   const P=plan(level),Q=opt.gear||{},gv=k=>Q[k]?.v||0,gw=k=>Q[k]?.w||0,tw=opt.twist||'',rise=opt.rise||0;
   const time=P.run?P.time+gv('lamp')*20:P.time*(1-rise*.07)*(1+skill[2]*.03+gv('lamp'));
   const m={plan:P,x:0,z:-P.B*.45,a:Math.PI/2,aim:Math.PI/2,v:0,S:0,px:[],pz:[],pa:[],off:0,cars:[],A:[],O:[],F:[],I:[],W:[],t:0,left:time,time,sink:0,score:0,coins:0,hearts:3+Math.floor(gv('shield')+1e-6),steam:Math.min(3,1+gw('horn')),full:3,boost:0,inv:0,stun:0,
     pairs:0,best:0,chain:0,cuts:0,board:null,want:P.want.map(w=>({...w,left:w.n})),lord:null,done:null,events:[],met:new Set(),boons:{},offers:0,offer:null,save:gw('shield'),id:1,ark:{x:0,z:P.B+.55,glad:0},guest:0,gust:0};
   const say=(k,q)=>{if(m.events.length<90)m.events.push({k,...q})},coin=(n,x,z)=>{n*=(m.boons.gold?2:1)*(tw==='gold'?1.5:1);m.coins+=n;say('coin',{x,z,n})};
   // ------------------------------------------------ the shore, which the water moves
   const RC=2.6;
   function shore(x,z,s=m.sink){const a=P.A-s-RC,b=P.B-s-RC,dx=Math.abs(x)-a,dz=Math.abs(z)-b;return Math.min(Math.max(dx,dz),0)+hyp(Math.max(dx,0),Math.max(dz,0))-RC}
   function shoreN(x,z){const e=.02,a=shore(x+e,z)-shore(x-e,z),b=shore(x,z+e)-shore(x,z-e),l=hyp(a,b)||1;return [-a/l,-b/l]}
   const dock=()=>[m.ark.x,m.ark.z-2.15];
   // ------------------------------------------------ the way that was driven
   const mark=(x,z,a)=>{m.px.push(x);m.pz.push(z);m.pa.push(a);if(m.px.length>2200){m.px.splice(0,800);m.pz.splice(0,800);m.pa.splice(0,800);m.off+=800}};
   for(let i=0;i<400;i++)mark(m.x,m.z-(400-i)*STEP,Math.PI/2);m.S=399;
   // where the spot d metres behind the engine is
   function at(d,o=[0,0,0]){const f=m.S-d/STEP-m.off,i=cl(Math.floor(f),0,m.px.length-1),j=Math.min(i+1,m.px.length-1),k=cl(f-i,0,1),x=m.px[i],z=m.pz[i],X=m.px[j],Z=m.pz[j];if(hyp(X-x,Z-z)>.4){o[0]=x;o[1]=z;o[2]=m.pa[i];return o}o[0]=x+(X-x)*k;o[1]=z+(Z-z)*k;o[2]=m.pa[i]+turn(m.pa[i],m.pa[j])*k;return o}
   const spot=[0,0,0],reach=()=>.66+skill[0]*.07+gv('bell')+(m.boons.pull?.45:0);
   // ------------------------------------------------ things on the meadow
   const free=(x,z,r,own)=>{for(const o of m.O)if(!o.gone&&o!==own&&hyp(o.x-x,o.z-z)<o.r+r)return false;return true};
   function place(r,far=2.4,apart=1.0,edge=.9){
     const [dx,dz]=dock();for(let i=0;i<60;i++){const x=(dice()*2-1)*(P.A-m.sink-edge),z=(dice()*2-1)*(P.B-m.sink-edge);if(shore(x,z)>-edge||hyp(x-m.x,z-m.z)<far||hyp(x-dx,z-dz)<1.9+r||!free(x,z,r+.35)||m.A.some(a=>hyp(a.x-x,a.z-z)<apart)||m.I.some(a=>hyp(a.x-x,a.z-z)<.9))continue;
       let on=false;for(let c=0;c<m.cars.length;c+=2){at(m.cars[c].d,spot);if(hyp(spot[0]-x,spot[1]-z)<.8){on=true;break}}if(!on||i>40)return [x,z]}
     return null}
   const lone=()=>m.cars.filter(c=>!c.pair&&c.k>=0);
   function newcomer(k,x,z,q={}){const a={id:m.id++,k,x,z,a:-Math.PI/2,t:dice()*2,hop:0,vx:0,vz:0,age:0,shy:0,...q};m.A.push(a);return a}
   // Whoever comes next: mostly the missing half of a pair, and those who are wished for.
   function kinNext(){
     const n=Array(KIN).fill(0);for(const a of m.A)if(!a.cage)n[a.k]++;for(const c of m.cars)if(!c.pair&&c.k>=0)n[c.k]++;const odd=P.kin.filter(k=>n[k]%2),need=m.want.filter(w=>w.k==='kin'&&w.left>0).map(w=>w.t),none=need.filter(k=>!n[k]);
     if(odd.length&&dice()<.72)return odd[Math.floor(dice()*odd.length)];if(none.length)return none[Math.floor(dice()*none.length)];if(need.length&&dice()<.5)return need[Math.floor(dice()*need.length)];return P.kin[Math.floor(dice()*P.kin.length)]}
   function solid(n){const [dx,dz]=dock();for(let i=0;i<n;i++)for(let j=0;j<40;j++){const x=(dice()*2-1)*(P.A-1.3),z=(dice()*2-1)*(P.B-1.3),r=[.34,.44,.38][i%3];if(shore(x,z)>-1.2||hyp(x-dx,z-dz)<2.6||hyp(x-m.x,z-m.z-1.5)<2.6||!free(x,z,r+1.5))continue;m.O.push({x,z,r,kind:i%3===1?'rock':'tree',n:i,s:.85+dice()*.3,shake:0});break}}
   solid(P.trees);
   for(let i=0;i<(P.mud||0);i++){const p=place(1.1,2.6);if(p)m.W.push({kind:'mud',x:p[0],z:p[1],r:.95})}
   if(P.portal){const a=[-P.A*.62,-P.B*.30],b=[P.A*.62,P.B*.34];m.gate=[a,b];for(const o of m.O)if(hyp(o.x-a[0],o.z-a[1])<1.8||hyp(o.x-b[0],o.z-b[1])<1.8)o.gone=true}
   for(let i=0;i<P.cages;i++){const p=place(.5,2.6,1.6);if(p){const c={x:p[0],z:p[1],r:.42,kind:'cage',k:P.kin[i%P.kin.length],shake:0};m.O.push(c)}}
   for(let i=0;i<P.many;i++){const p=place(.3,1.8);if(p)newcomer(level<3?P.kin[(i>>1)%P.kin.length]:kinNext(),...p,{age:1})}
   // ------------------------------------------------ foes
   function foe(kind){const p=place(.5,4.2,.4);if(!p)return null;const f={id:m.id++,kind,x:p[0],z:p[1],a:dice()*TAU,t:1+dice(),hop:0,up:kind==='cactling'?0:1,age:0,r:.34,dir:dice()<.5?-1:1,mode:'',life:0};if(kind==='drake'){f.mode='rest';f.t=2.2+dice()*2;f.x=-P.A-4;f.up=1}m.F.push(f);return f}
   for(const f of P.foes)foe(f);
   if(P.boss){const h=P.hp*(1+rise*.18);m.lord={kind:LORD[P.land],hp:h,max:h,x:0,z:P.B*.1,a:-Math.PI/2,t:2.6,mode:'roam',hit:0,r:.78,to:[0,0],n:0,angry:false}}
   // ------------------------------------------------ wishes, coins, points
   function tally(k,t){for(const w of m.want)if(w.k===k&&w.left>0&&(k==='kin'?w.t===t:k==='multi'?t>=w.t:true)){w.left--;say('goal',{w,left:w.left});if(k!=='pair')return}}
   function gain(n){n=Math.round(n);m.score+=n;for(const w of m.want)if(w.k==='score'&&w.left>0){w.left=Math.max(0,w.n-m.score);if(!w.left)say('goal',{w,left:0})}return n}
   const seat=()=>m.cars.forEach((c,i)=>c.to=FIRST+GAP*i);
   function pairUp(why=''){let n=0;for(let i=0;i+1<m.cars.length;i++){const a=m.cars[i],b=m.cars[i+1];if(a.pair||b.pair||a.k<0&&b.k<0||a.k!==b.k&&a.k>=0&&b.k>=0)continue;const k=a.k<0?b.k:a.k;a.k=b.k=k;a.pair=b.pair=m.id++;a.pop=b.pop=1;n++;at((a.d+b.d)/2,spot);say('pair',{x:spot[0],z:spot[1],who:k,why});m.met.add('an'+k);const was=m.steam;m.steam=Math.min(m.full,m.steam+.5*(1+gv('coal')));if(Math.floor(m.steam)>Math.floor(was))say('ready');if(gw('coal')&&why)coin(gw('coal'),spot[0],spot[1]);i++}return n}
   function join(k,x,z,star=false){const last=m.cars[m.cars.length-1],c={k,pair:0,d:last?last.d+GAP:FIRST,to:0,pop:1,fx:x,fz:z,fly:.28,star};m.cars.push(c);seat();c.d=c.to;m.guest++;say('join',{who:k,x,z,n:m.cars.length});pairUp()}
   // The train comes apart at wagon i: whoever sat behind runs about on the meadow.
   function cutAt(i,why){
     if(dice()<skill[3]*.08){say('hold');return 0}const l=m.cars.splice(i);if(!l.length)return 0;for(const c of l){at(c.d,spot);if(c.k<0){m.I.push({kind:'star',x:spot[0],z:spot[1],t:0,life:14,age:0});continue}const a=newcomer(c.k,spot[0],spot[1],{hop:.5,shy:.9});const q=dice()*TAU;a.vx=Math.cos(q)*2.2;a.vz=Math.sin(q)*2.2;if(shore(a.x,a.z)>-.6)[a.x,a.z]=inside(a.x,a.z,.8)}
     m.cuts++;say('cut',{x:m.x,z:m.z,n:l.length,why});seat();return l.length}
   function inside(x,z,e){for(let i=0;i<30&&shore(x,z)>-e;i++){const [nx,nz]=shoreN(x,z);x+=nx*.12;z+=nz*.12}return [x,z]}
   function hurt(why,x=m.x,z=m.z){if(m.inv>0||m.boost>0||m.done)return false;m.hearts--;m.inv=1.9;m.stun=.32;m.ouch=(m.ouch||[]);m.ouch.push(why);say('hurt',{why,x,z,left:m.hearts});if(m.hearts<=0){if(m.save>0){m.save--;m.hearts=1;m.inv=3;say('saved')}else{m.done={won:false,why:'hurt'};say('lost',{why:'hurt'})}}return true}
   function whistle(){if(m.done||m.offer||m.boost>0||m.steam<1)return false;m.steam-=1;m.boost=1.25*(1+skill[1]*.05+gv('horn'));m.swing=0;say('boost');return true}
   // ------------------------------------------------ up the ramp, two by two
   function aboard(dt){
     const [dx,dz]=dock(),near=hyp(m.x-dx,m.z-dz)<DOCK+(m.board?.9:0)+gw('bell')*.22;
     if(!m.board){if(near&&m.cars.some(c=>c.pair)){m.board={n:0,t:.05,kin:new Set()};say('dock')}else return}
     const B=m.board;if((B.t-=dt)>0)return;const i=m.cars.findIndex(c=>c.pair);
     if(i<0||!near&&B.n>=30){m.board=null;if(!B.n)return;m.best=Math.max(m.best,B.n);tally('multi',B.n);say('boarded',{n:B.n,x:dx,z:dz});if(B.n>=2)coin(B.n,dx,dz);m.ark.glad=1.4;
       if(!m.offers&&(P.run?m.pairs>=16&&dice()<.35:level>2&&m.pairs>=3)&&!m.done)gifts(!P.run&&PlayLuck.holds(level));return}
     const id=m.cars[i].pair,l=m.cars.filter(c=>c.pair===id),k=l[0].k;for(const [i,c] of l.entries()){at(c.d,spot);say('climb',{who:k,i,x:spot[0],z:spot[1],n:B.n})}m.cars=m.cars.filter(c=>c.pair!==id);seat();B.n++;B.t=.17;B.kin.add(k);m.pairs++;
     const p=gain((10+5*Math.min(8,B.n-1)));say('aboard',{who:k,n:B.n,p,x:dx,z:dz});tally('kin',k);tally('pair');coin(1+(B.n>2?1:0),dx,dz);
     if(P.run){const more=Math.max(2,5.6-m.pairs*.045);m.left=Math.min(m.time+15,m.left+more)}
     if(m.lord)strike(1+(B.n>2?.5:0),'horn');
     if(pairUp('again'))B.t=.32}
   // ------------------------------------------------ gifts
   function gifts(ask){m.ask=ask;m.offers++;const l=Object.keys(BOONS).filter(k=>k!=='luck'),o=[];while(o.length<2){const k=l[Math.floor(dice()*l.length)];if(!o.includes(k))o.push(k)}o.push('luck');m.wish=o;m.wishT=.6}
   function choose(i,auto=false){
     let k=m.offer?.[i];if(!k)return;m.offer=null;let good=true,jack=false;if(k==='luck'){const g=dice();m.met.add('g-box-luck');if(g<.42)good=false;else{jack=g>.74;k=['heart','steam','time','star'][Math.floor(dice()*4)]}}
     if(good)for(let n=jack?2:1;n--;){m.boons[k]=(m.boons[k]||0)+1;if(k==='heart')m.hearts++;if(k==='steam')m.steam=m.full;if(k==='time')m.left+=15;if(k==='star')for(let j=0;j<2;j++){const p=place(.3,1.4);if(p)m.I.push({kind:'star',x:p[0],z:p[1],t:0,age:0,life:30})}}
     say('boon',{key:k,good,jack,auto})}
   // ------------------------------------------------ what lies about
   const TAKE=['coal','coal','clock','sort','gift','star','heart'];let nextI=6;
   function items(dt){
     if((nextI-=dt)<=0&&m.I.length<2&&level!==1&&!m.done){nextI=(8.5+dice()*4)/(1+gw('lamp')*.12);let k=TAKE[Math.floor(dice()*TAKE.length)];if(k==='heart'&&m.hearts>=3)k='coal';if(m.hearts<2&&dice()<.35)k='heart';if(k==='sort'&&lone().length<3)k='clock';if(k==='star'&&dice()<.5)k='coal';const p=place(.35,2);if(p)m.I.push({kind:k,x:p[0],z:p[1],t:0,age:0,life:12})}
     for(const q of m.I){q.age+=dt;q.t+=dt;if((q.life-=dt)<=0||shore(q.x,q.z)>-.25){q.gone=true;continue}if(q.age<.25||hyp(q.x-m.x,q.z-m.z)>reach()+.1)continue;q.gone=true;
       if(q.kind==='star'){m.met.add('star');join(-1,q.x,q.z,true);say('take',{what:'star',x:q.x,z:q.z})}
       else if(q.kind==='coal'){m.met.add('coalq');m.steam=Math.min(m.full,m.steam+.5+gv('coal')*.5);say('take',{what:'coal',x:q.x,z:q.z})}
       else if(q.kind==='clock'){m.met.add('clockq2');m.left+=6;say('take',{what:'clock',x:q.x,z:q.z})}
       else if(q.kind==='heart'){m.hearts++;say('take',{what:'heart',x:q.x,z:q.z})}
       else if(q.kind==='sort'){m.met.add('sortq');say('take',{what:'sort',x:q.x,z:q.z});sort()}
       else{const g=dice();m.met.add('g-box-gold');if(g<.32)say('empty',{x:q.x,z:q.z});else if(g<.62)coin(6,q.x,q.z);else if(g<.82){m.steam=Math.min(m.full,m.steam+1);say('take',{what:'coal',x:q.x,z:q.z})}else{m.left+=8;say('take',{what:'clock',x:q.x,z:q.z})}}}
     m.I=m.I.filter(q=>!q.gone)}
   // Everyone changes seats: pairs to the front, the lone ones kind by kind.
   function sort(){const p=m.cars.filter(c=>c.pair),l=m.cars.filter(c=>!c.pair).sort((a,b)=>a.k-b.k);m.cars=[...p,...l];seat();m.cars.forEach((c,i)=>{c.d=c.to;c.pop=1});pairUp('again')}
   // ------------------------------------------------ the animals' own ways
   function wander(dt){
     const w=m.boons.calm?0:P.wild,R=reach();
     for(const a of m.A){
       a.age+=dt;a.shy=Math.max(0,a.shy-dt);a.hop=Math.max(0,a.hop-dt);const d=hyp(a.x-m.x,a.z-m.z);
       if(d<R&&a.shy<=0&&a.age>.2&&m.stun<=0){a.gone=true;join(a.k,a.x,a.z);continue}
       // a push from being thrown off
       if(a.vx||a.vz){a.x+=a.vx*dt;a.z+=a.vz*dt;a.vx*=1-dt*4;a.vz*=1-dt*4;if(hyp(a.vx,a.vz)<.1)a.vx=a.vz=0}
       let sp=0;if(w&&a.shy<=0){a.t-=dt;
         if(a.k===4&&d<2.1){a.a=Math.atan2(a.z-m.z,a.x-m.x);sp=1.5*w}
         else if(a.k===0||a.k===3){if(a.t<=0){a.t=2.6+dice()*2.4;a.hop=.42;a.a=dice()*TAU}sp=a.hop>0?(a.k===3?3.4:2.4)*w:0}
         else if(a.k===7||a.k===8||a.k===10){if(a.t<=0){a.t=1.6+dice()*2.6;a.go=!a.go;a.a=dice()*TAU}sp=a.go?(a.k===10?1.3:.7)*w:0}}
       if(sp){const x=a.x+Math.cos(a.a)*sp*dt,z=a.z+Math.sin(a.a)*sp*dt;if(shore(x,z)>-.7||!free(x,z,.4)){a.a+=2.2}else{a.x=x;a.z=z}}a.sp=sp;
       // up and away from the water
       if(shore(a.x,a.z)>-.62){const [nx,nz]=shoreN(a.x,a.z);a.x+=nx*dt*1.1;a.z+=nz*dt*1.1;a.wet=1}else a.wet=0;
       for(const o of m.O)if(!o.gone){const dx=a.x-o.x,dz=a.z-o.z,q=hyp(dx,dz)||1,s=o.r+.34-q;if(s>0){a.x+=dx/q*s;a.z+=dz/q*s}}}
     m.A=m.A.filter(a=>!a.gone);if((m.next=(m.next||0)-dt)<=0&&m.A.length<P.many+(P.run?Math.min(4,Math.floor(m.pairs/12)):0)){m.next=.55;const p=place(.3,2.2);if(p){const a=newcomer(kinNext(),...p);say('come',{x:a.x,z:a.z,who:a.k})}}}
   // ------------------------------------------------ foes
   const touchCar=(x,z,r)=>{for(let i=0;i<m.cars.length;i++){at(m.cars[i].d,spot);if(hyp(spot[0]-x,spot[1]-z)<r+.30)return i}return -1};
   function smash(f){f.gone=true;m.met.add(FOEPIC[f.kind]);say('smash',{x:f.x,z:f.z,kind:f.kind});gain(8);coin(2,f.x,f.z);tally('foe');m.back=(m.back||[]);m.back.push([P.run?9:5,f.kind])}
   function foes(dt){
     for(const f of m.F){
       f.age+=dt;f.t-=dt;f.hop=Math.max(0,f.hop-dt);const dx=m.x-f.x,dz=m.z-f.z,d=hyp(dx,dz);
       if(f.kind==='slime'){if(f.t<=0){f.t=1.5+dice();f.hop=.5;f.a=d<3.4&&dice()<.5?Math.atan2(dz,dx):dice()*TAU}if(f.hop>0)step(f,1.7,dt)}
       else if(f.kind==='crab'){if(f.rest>0)f.rest-=dt;else{const x=f.x+f.dir*1.25*dt;if(shore(x,f.z)>-.5||!free(x,f.z,.36))f.dir*=-1;else f.x=x;f.a=f.dir>0?0:Math.PI;const i=m.boost>0||m.inv>0?-1:touchCar(f.x,f.z,.26);if(i>=0){f.rest=3.2;f.dir*=-1;say('snip',{x:f.x,z:f.z});cutAt(i,'snip')}}}
       else if(f.kind==='cactling'){if(f.mode===''){f.mode='up';f.t=4+dice()*2}else if(f.t<=0){if(f.mode==='up'){f.mode='down';f.t=.5}else if(f.mode==='down'){const p=place(.4,1.7,.3);if(p){f.x=p[0];f.z=p[1]}f.mode='warn';f.t=1.3;say('dig',{x:f.x,z:f.z})}else{f.mode='up';f.t=4.5+dice()*2;say('sprout',{x:f.x,z:f.z})}}f.up+=((f.mode==='up'?1:0)-f.up)*Math.min(1,dt*9)}
       else if(f.kind==='ghosty'){if(f.shy>0){f.shy-=dt;f.x+=Math.cos(f.a)*2*dt;f.z+=Math.sin(f.a)*2*dt;if(shore(f.x,f.z)>-.3)[f.x,f.z]=inside(f.x,f.z,.5)}else{let i=m.cars.length-1;while(i>=0&&m.cars[i].pair)i--;if(i>=0){at(m.cars[i].d,spot);const ax=spot[0]-f.x,az=spot[1]-f.z,q=hyp(ax,az)||1;f.a=Math.atan2(az,ax);f.x+=ax/q*1.45*dt;f.z+=az/q*1.45*dt;if(q<.36&&m.boost<=0){const c=m.cars.splice(i,1)[0];seat();say('lure',{x:f.x,z:f.z,who:c.k});if(c.k>=0){const a=newcomer(c.k,spot[0],spot[1],{shy:1,hop:.5});a.vx=Math.cos(f.a)*2;a.vz=Math.sin(f.a)*2}pairUp('again');f.shy=4;f.a=dice()*TAU}}else{f.a+=dt*.7;step(f,.6,dt)}}if(d<.62&&f.age>.5){smash(f);say('boo',{x:f.x,z:f.z});continue}}
       else if(f.kind==='drake'){
         if(f.mode==='rest'){if(f.t<=0){const ax=dice()<.55,s=dice()<.5?-1:1,lead=.9;f.p=ax?[-s*(P.A+2.4),cl(m.z+Math.sin(m.a)*m.v*lead,-P.B+1,P.B-3)]:[cl(m.x+Math.cos(m.a)*m.v*lead,-P.A+1,P.A-1),P.B+3];f.q=ax?[s*(P.A+2.4),f.p[1]]:[f.p[0],-P.B-3];f.mode='wind';f.t=1.35;m.W.push({kind:'strip',a:f.p,b:f.q,r:.55,t:0,sec:1.35,hold:1.5,own:f.id});say('warn',{x:f.p[0],z:f.p[1]})}}
         else if(f.mode==='wind'){f.x=f.p[0];f.z=f.p[1];f.a=Math.atan2(f.q[1]-f.p[1],f.q[0]-f.p[0]);if(f.t<=0){f.mode='fly';say('swoop',{x:f.x,z:f.z})}}
         else{f.x+=Math.cos(f.a)*9.5*dt;f.z+=Math.sin(f.a)*9.5*dt;const i=m.boost>0||m.inv>0?-1:touchCar(f.x,f.z,.34);if(i>0){say('snip',{x:f.x,z:f.z});cutAt(i,'swoop')}if((f.x-f.q[0])*Math.cos(f.a)+(f.z-f.q[1])*Math.sin(f.a)>0){f.mode='rest';f.t=2.6+dice()*2.4}}}
       if(f.kind!=='drake'&&shore(f.x,f.z)>-.45)[f.x,f.z]=inside(f.x,f.z,.6);
       if(f.up<.5||f.kind==='ghosty'||f.kind==='drake'&&f.mode!=='fly'||d>f.r+HEADR+(m.boost>0?.22:0))continue;
       if(m.boost>0)smash(f);else if(hurt('foe',f.x,f.z)){bounce(-dx/d||1,-dz/d||0,.0);if(f.kind==='slime')f.a=Math.atan2(-dz,-dx)}}
     m.F=m.F.filter(f=>!f.gone);if(m.back)for(const b of m.back)if((b[0]-=dt)<=0&&!b[2]){b[2]=1;const f=foe(b[1]);if(f)say('come',{x:f.x,z:f.z,who:-1})}if(m.back)m.back=m.back.filter(b=>!b[2]);
     if(P.run&&m.F.length+(m.back?.length||0)<Math.min(5,Math.floor(m.pairs/9)))foe(['slime','crab','cactling','ghosty','drake'][Math.floor(dice()*Math.min(5,1+m.pairs/14))])}
   function step(f,v,dt){const x=f.x+Math.cos(f.a)*v*dt,z=f.z+Math.sin(f.a)*v*dt;if(shore(x,z)>-.5||!free(x,z,.36))f.a+=2.4;else{f.x=x;f.z=z}}
   // ------------------------------------------------ danger shown on the ground before it comes
   function warns(dt){
     for(const w of m.W){if(w.kind==='mud')continue;w.t+=dt;if(w.t<w.sec+(w.hold||0)||w.gone)continue;w.gone=true;
       if(w.kind==='ring'){say('bolt',{x:w.x,z:w.z,r:w.r,how:w.how});if(hyp(m.x-w.x,m.z-w.z)<w.r+.12)hurt('bolt');for(const f of m.F)if(f.kind!=='drake'&&hyp(f.x-w.x,f.z-w.z)<w.r)f.t=1.5}
       else if(w.fire){say('blaze',{a:w.a,b:w.b,r:w.r,how:w.how});const [px,pz]=near(w,m.x,m.z);if(hyp(m.x-px,m.z-pz)<w.r+.15)hurt('fire');else if(m.boost<=0&&m.inv<=0)for(let i=1;i<m.cars.length;i++){at(m.cars[i].d,spot);const [qx,qz]=near(w,spot[0],spot[1]);if(hyp(spot[0]-qx,spot[1]-qz)<w.r*.8){cutAt(i,'fire');break}}}}
     m.W=m.W.filter(w=>!w.gone);
     if(P.storm&&!m.done&&(m.bolt=(m.bolt??5)-dt)<=0){m.bolt=mix(6.5,4.2,P.D);const k=.9,x=m.x+Math.cos(m.a)*m.v*k+(dice()-.5)*1.6,z=m.z+Math.sin(m.a)*m.v*k+(dice()-.5)*1.6;if(shore(x,z)<-.4)m.W.push({kind:'ring',x,z,r:.95,t:0,sec:1.25,how:'bolt'})}}
   const near=(w,x,z)=>{const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],k=cl(((x-w.a[0])*dx+(z-w.a[1])*dz)/(dx*dx+dz*dz),0,1);return [w.a[0]+dx*k,w.a[1]+dz*k]};
   // ------------------------------------------------ a chief who does not like the ark
   function strike(n,why){const l=m.lord;if(!l||l.hp<=0)return;n*=1+gv('horn')*.5;l.hp=Math.max(0,l.hp-n);l.hit=.4;say('strike',{x:l.x,z:l.z,n,why});if(!l.angry&&l.hp<=l.max*.45){l.angry=true;say('angry',{x:l.x,z:l.z})}if(l.hp<=0){m.met.add(LORDPIC[P.land]);m.W=m.W.filter(w=>w.kind==='mud');tally('boss');coin(12,l.x,l.z);say('beaten',{x:l.x,z:l.z})}}
   function chief(dt){
     const l=m.lord;if(!l||l.hp<=0)return;l.hit=Math.max(0,l.hit-dt);l.safe=Math.max(0,(l.safe||0)-dt);l.t-=dt;const dx=m.x-l.x,dz=m.z-l.z,d=hyp(dx,dz)||1;
     if(l.mode==='roam'){if(l.t<=0)attack(l);else{const q=hyp(l.to[0]-l.x,l.to[1]-l.z);if(q<.4)l.to=place(.8,0,.2)||[0,0];else{l.a=Math.atan2(l.to[1]-l.z,l.to[0]-l.x);l.x+=Math.cos(l.a)*dt*(l.angry?1.5:1.1);l.z+=Math.sin(l.a)*dt*(l.angry?1.5:1.1)}}}
     else if(l.mode==='wind'){if(l.act==='dash')l.a=Math.atan2(l.dir[1],l.dir[0]);if(l.t<=0){if(l.act==='dash'){l.mode='dash';l.t=l.sec;say('swoop',{x:l.x,z:l.z})}else tired(l)}}
     else if(l.mode==='dash'){l.x+=l.dir[0]*10*dt;l.z+=l.dir[1]*10*dt;const i=m.boost>0||m.inv>0?-1:touchCar(l.x,l.z,.5);if(i>0){say('snip',{x:l.x,z:l.z});cutAt(i,'dash')}if(l.t<=0||shore(l.x,l.z)>-.8){[l.x,l.z]=inside(l.x,l.z,1);tired(l)}}
     else if(l.mode==='tired'&&l.t<=0){l.mode='roam';l.t=(l.angry?1.5:2.3)*(1-P.D*.2);l.to=place(.8,0,.2)||[0,0]}
     if(shore(l.x,l.z)>-.7&&l.mode!=='dash')[l.x,l.z]=inside(l.x,l.z,1);
     if(d<l.r+HEADR+.10&&l.safe<=0){
       if(m.boost>0){l.safe=.9;strike(3,'ram');if(l.mode!=='dash')tired(l,1.4);bounce(dx/d,dz/d,1)}
       else if(l.mode==='tired'){l.safe=.9;strike(2,'ram');bounce(dx/d,dz/d,1);m.inv=Math.max(m.inv,.6);l.t=Math.min(l.t,.7)}
       else if(hurt('chief',l.x,l.z)){l.safe=1;bounce(dx/d,dz/d,1)}}}
   function tired(l,s){l.mode='tired';l.t=s||(l.angry?2.4:3.1)-P.D*.5;say('tired',{x:l.x,z:l.z})}
   function attack(l){
     const dx=m.x+Math.cos(m.a)*m.v*.7-l.x,dz=m.z+Math.sin(m.a)*m.v*.7-l.z,d=hyp(dx,dz)||1,n=l.n++,sec=(l.angry?1.05:1.35)-P.D*.15,ahead=(k,s=0)=>[m.x+Math.cos(m.a+s)*m.v*k,m.z+Math.sin(m.a+s)*m.v*k];l.mode='wind';l.t=sec;l.a=Math.atan2(dz,dx);
     const strip=(ax,az,bx,bz,r,how)=>m.W.push({kind:'strip',a:[ax,az],b:[bx,bz],r,t:0,sec,hold:how?0:l.sec,fire:!!how,how}),ring=(x,z,r,how,wait=0)=>{if(shore(x,z)<-.2)m.W.push({kind:'ring',x,z,r,t:-wait,sec,how})};
     const what=[['dash'],['ring','wave'],['dash','fan'],['ring','rain'],['fan','rain','dash']][P.land];l.act=what[n%what.length];
     if(l.act==='dash'){l.dir=[dx/d,dz/d];l.sec=Math.min(1.1,(d+2.6)/10);strip(l.x,l.z,l.x+l.dir[0]*l.sec*10,l.z+l.dir[1]*l.sec*10,.62,'')}
     if(l.act==='ring')for(let i=0;i<(l.angry?4:3);i++)ring(...ahead(.45+.45*i,(dice()-.5)*1.1),.95,P.land===3?'bolt':'splash',i*.12);
     if(l.act==='wave'){const z=cl(m.z+Math.sin(m.a)*m.v*.8,-P.B+1.2,P.B-3.4);strip(-P.A,z,P.A,z,.85,'wave');if(l.angry)strip(-P.A,z>0?z-4.2:z+4.2,P.A,z>0?z-4.2:z+4.2,.7,'wave')}
     if(l.act==='fan'){const a=Math.atan2(dz,dx),q=l.angry?2:1;for(let i=-q;i<=q;i++)strip(l.x,l.z,l.x+Math.cos(a+i*.5)*9,l.z+Math.sin(a+i*.5)*9,.42,P.land===4?'fire':'rope')}
     if(l.act==='rain')for(let i=0;i<(l.angry?7:5);i++){const p=i?[(dice()*2-1)*(P.A-1),(dice()*2-1)*(P.B-1)]:ahead(.8);ring(p[0],p[1],.9,P.land===4?'fire':'bolt',i*.10)}
     say('wind',{act:l.act,x:l.x,z:l.z})}
   // ------------------------------------------------ the engine
   function bounce(nx,nz,k=1){const vx=Math.cos(m.a),vz=Math.sin(m.a),q=vx*nx+vz*nz;if(q<0){const rx=vx-2*q*nx,rz=vz-2*q*nz;m.a=Math.atan2(rz,rx)}else if(!k)m.a=Math.atan2(nz,nx);m.aim=m.a;m.held=.28;m.x+=nx*.10;m.z+=nz*.10}
   function hitWall(nx,nz,deep,what,o){
     const vx=Math.cos(m.a),vz=Math.sin(m.a),q=-(vx*nx+vz*nz);m.x+=nx*deep;m.z+=nz*deep;
     if(q>.74&&m.boost<=0&&m.inv<=0){if(o)o.shake=.4;if(what==='cage')say('bump',{x:o.x,z:o.z});else hurt(what,m.x-nx*.3,m.z-nz*.3);bounce(nx,nz);return}
     if(q>0){const s=vx*-nz+vz*nx>=0?1:-1,a=Math.atan2(nx*s,-nz*s);m.a=a+0;const w=turn(m.a,m.aim);m.a+=cl(w,-.05,.05);m.rub=.2}}
   function drive(dt,stick){
     const sx=stick?.x||0,sy=stick?.y||0;m.held=Math.max(0,(m.held||0)-dt);if(m.held<=0&&hyp(sx,sy)>.16){m.aim=Math.atan2(-sy,sx);m.moved=true}
     {const was=m.steam;m.steam=Math.min(m.full,m.steam+dt*.055);if(m.steam>=1&&was<1)say('ready')}m.boost=Math.max(0,m.boost-dt);m.inv=Math.max(0,m.inv-dt);m.stun=Math.max(0,m.stun-dt);
     const mud=m.W.some(w=>w.kind==='mud'&&hyp(m.x-w.x,m.z-w.z)<w.r)&&m.boost<=0;m.mud=mud;
     const top=SPEED*(1+P.D*.10+(P.run?Math.min(.35,m.pairs*.005):0))*(tw==='swift'?1.18:1)*(m.boost>0?1.85:1)*(mud?.55+gw('wheel')*.2:1)*(m.stun>0?.12:1);m.v+=(top-m.v)*Math.min(1,dt*(m.boost>0?9:6));
     const w=(4.7*(1+gv('wheel'))+(m.boost>0?1.2:0))*dt,d=turn(m.a,m.aim);m.lean=(m.lean||0)+(cl(d,-1,1)-(m.lean||0))*Math.min(1,dt*9);m.a+=cl(d,-w,w);
     const n=Math.max(1,Math.ceil(m.v*dt/STEP));for(let i=0;i<n;i++){
       m.x+=Math.cos(m.a)*m.v*dt/n;m.z+=Math.sin(m.a)*m.v*dt/n;
       const s=shore(m.x,m.z)+.34;if(s>0){const [nx,nz]=shoreN(m.x,m.z);hitWall(nx,nz,s,'water')}
       for(const o of m.O){if(o.gone)continue;const dx=m.x-o.x,dz=m.z-o.z,q=hyp(dx,dz)||1,r=o.r+HEADR*.8-q;if(r<=0)continue;if(o.kind==='cage'&&m.boost>0){o.gone=true;m.met.add('cageb');say('freed',{x:o.x,z:o.z,who:o.k});tally('free');gain(10);coin(2,o.x,o.z);newcomer(o.k,o.x,o.z,{shy:.3,hop:.4});continue}hitWall(dx/q,dz/q,r,o.kind,o)}
       if(m.gate&&(m.warp=Math.max(0,(m.warp||0)-dt/n))<=0)for(const g of[0,1]){const p=m.gate[g],q=m.gate[1-g];if(hyp(m.x-p[0],m.z-p[1])<.42){m.x=q[0]+Math.cos(m.a)*.3;m.z=q[1]+Math.sin(m.a)*.3;m.warp=.8;say('warp',{x:p[0],z:p[1],X:q[0],Z:q[1]});break}}
       const lx=m.px[m.px.length-1],lz=m.pz[m.pz.length-1],q=hyp(m.x-lx,m.z-lz);if(q>=STEP){if(q>.4){mark(m.x,m.z,m.a);m.S++}else{const c=Math.floor(q/STEP);for(let j=1;j<=c;j++){mark(lx+(m.x-lx)*j*STEP/q,lz+(m.z-lz)*j*STEP/q,m.a);m.S++}}}}
     // wagons close up along the rails
     for(const c of m.cars){if(c.d>c.to)c.d=Math.max(c.to,c.d-dt*(3.2+(c.d-c.to)*3));c.pop=Math.max(0,c.pop-dt*3.2);c.fly=Math.max(0,(c.fly||0)-dt)}
     // its own tail is in the way
     if(m.boost<=0&&m.inv<=0&&!m.board&&(m.warp||0)<=0)for(let i=2;i<m.cars.length;i++){at(m.cars[i].d,spot);if(hyp(spot[0]-m.x,spot[1]-m.z)<.44){if(hurt('tail',spot[0],spot[1])){m.stun=0;cutAt(i,'tail')}break}}}
   function tick(dt,stick){
     if(dt<=0||m.offer)return;dt=Math.min(dt,.05);if(m.done)return;m.t+=dt;
     if(m.wishT>0&&(m.wishT-=dt)<=0){m.offer=m.wish;if(m.ask){say('offer');return}choose(0,true)}
     m.left-=dt*(level===1&&!m.moved&&m.t<6?0:1);if(m.left<10&&Math.ceil(m.left)<Math.ceil(m.left+dt))say('alarm',{n:Math.ceil(m.left)});
     const f=P.run?cl(1-m.left/28,0,1):cl((1-m.left/m.time-.30)/.70,0,1),deep=(P.run?2.2:mix(1.0,2.0,P.D))*(tw==='wet'?1.5:1)*f**1.25;m.wet=f;m.sink+=(deep-m.sink)*Math.min(1,dt*1.2);m.ark.z=P.B-m.sink+.55;m.ark.glad=Math.max(0,m.ark.glad-dt);
     for(const o of m.O){o.shake=Math.max(0,(o.shake||0)-dt);if(!o.gone&&o.kind!=='cage'&&shore(o.x,o.z)>.25)o.gone=o.sunk=true;if(o.kind==='cage'&&!o.gone&&shore(o.x,o.z)>-.8)[o.x,o.z]=inside(o.x,o.z,.9)}
     drive(dt,stick);if(m.done)return;aboard(dt);wander(dt);items(dt);foes(dt);warns(dt);chief(dt);if(m.done)return;
     if(!P.run&&m.want.every(w=>w.left<=0)&&!m.board){m.done={won:true};m.spare=m.left;coin(Math.min(10,Math.round(m.left*.15)),m.x,m.z);say('won');return}
     if(m.left<=0){m.left=0;m.done={won:false,why:'time'};say('lost',{why:'time'})}
   }
   const marks=()=>[m.done?.won?1:0,m.done?.won&&m.hearts>=2?1:0,m.done?.won&&(P.third==='multi'?m.best>=multiOf(P):P.third==='swift'?m.spare>=swiftOf(P):m.cuts<=cutsOf(P))?1:0];
   const part=()=>P.run?1:Math.min(.99,m.want.reduce((a,w)=>a+(w.k==='boss'?1-m.lord.hp/m.lord.max:1-w.left/w.n),0)/m.want.length);
   const last=()=>{const c=m.cars[m.cars.length-1];return c&&!c.pair&&c.k>=0?c.k:-1};
   return Object.assign(m,{tick,whistle,choose,at,shore,shoreN,dock,marks,part,last,reach,free,P})
 }
 // A robot with human thumbs: it looks a second ahead along a few bends and
 // takes the one that comes nearest to whom it wants without running into anything.
 function pilot(m,err=.12,think=.14,max=400,dice=Math.random){
   const P=m.plan,st={x:0,y:-1},sp=[0,0,0];let w=0,goal=null;
   for(let t=0;t<max&&!m.done;t+=1/60){
     if(m.offer){const i=m.offer.findIndex(k=>k!=='luck');m.choose(i<0?0:i);continue}
     m.tick(1/60,st);m.events.length=0;if((w-=1/60)>0)continue;w=think*(.7+dice()*.6);
     const [dx,dz]=m.dock(),pairs=m.cars.filter(c=>c.pair).length/2,last=m.last(),multi=m.want.find(q=>q.k==='multi'&&q.left>0),aim=multi?multi.t:Math.min(4,1+Math.floor(P.D*3)),l=m.lord,cage=m.O.find(o=>!o.gone&&o.kind==='cage'),foe=m.want.some(q=>q.k==='foe'&&q.left>0)&&m.F.find(f=>f.up>.5&&(f.kind!=='drake'||f.mode==='fly')),dist=(x,z)=>hyp(x-m.x,z-m.z);let ram=false;
     goal=null;if(l&&l.hp>0&&(l.mode==='tired'&&l.t>.5||m.steam>=2)){goal=[l.x,l.z];ram=true}
     else if(cage&&m.steam>=1&&m.want.some(q=>q.k==='free'&&q.left>0)){goal=[cage.x,cage.z];ram=true}else if(foe&&(m.steam>=1||m.boost>0)&&dist(foe.x,foe.z)<5){goal=[foe.x,foe.z];ram=true}
     if(!goal){const alone=m.cars.filter(c=>!c.pair).length;
       if(pairs>=aim&&last<0||pairs>0&&(m.left<9||alone>4))goal=[dx,dz-.2];
       else{let b=1e9;for(const a of m.A){let c=dist(a.x,a.z);if(last>=0)c+=a.k===last?0:pairs?9:6;else{if(!m.A.some(q=>q!==a&&q.k===a.k))c+=4;if(m.want.some(q=>q.k==='kin'&&q.left>0)&&!m.want.some(q=>q.k==='kin'&&q.left>0&&q.t===a.k))c+=5}if(c<b){b=c;goal=[a.x,a.z]}}if(last>=0&&b>8.5&&pairs)goal=[dx,dz-.2];for(const q of m.I)if(dist(q.x,q.z)<2.6&&last<0)goal=[q.x,q.z]}}
     if(!goal)goal=[0,0];
     if(ram&&m.steam>=1&&m.boost<=0&&dist(...goal)<2.8&&Math.abs(turn(m.a,Math.atan2(goal[1]-m.z,goal[0]-m.x)))<.4&&!(l&&l.mode==='tired'&&l.safe>0))m.whistle();
     let best=1e9,to=m.a;const V=m.v||3,cars=[];for(let i=2;i<m.cars.length;i++){m.at(m.cars[i].d,sp);cars.push(sp[0],sp[1])}
     for(let i=-8;i<=8;i++){const h=m.a+i*.36;let x=m.x,z=m.z,a=m.a,cost=0,min=1e9;
       for(let s=0;s<16;s++){a+=cl(turn(a,h),-.40,.40);x+=Math.cos(a)*V*.085;z+=Math.sin(a)*V*.085;const g=hyp(goal[0]-x,goal[1]-z);min=Math.min(min,g+s*.10);let bad=0;const e=m.shore(x,z);if(e>-.40)bad=1;
         if(m.boost<=0){for(const o of m.O)if(!o.gone&&!(ram&&m.steam>=1&&o.kind==='cage')&&hyp(o.x-x,o.z-z)<o.r+.42){bad=1;break}for(let c=0;c<cars.length;c+=2)if(hyp(cars[c]-x,cars[c+1]-z)<.56){bad=1;break}
           for(const f of m.F)if(f.up>.5&&f.kind!=='ghosty'&&(f.kind!=='drake'||f.mode==='fly')&&hyp(f.x-x,f.z-z)<.86){bad=1;break}
           for(const q of m.W){if(q.kind==='mud')continue;const T=q.sec-q.t;if(q.kind==='ring'){if(Math.abs(s*.085-T)<.35&&hyp(q.x-x,q.z-z)<q.r+.3)bad=1}else{const bx=q.b[0]-q.a[0],bz=q.b[1]-q.a[1],k=cl(((x-q.a[0])*bx+(z-q.a[1])*bz)/(bx*bx+bz*bz),0,1);if(s*.085>T-.3&&hyp(q.a[0]+bx*k-x,q.a[1]+bz*k-z)<q.r+.4)bad=1}}
           if(l&&l.hp>0&&!(ram&&l.mode==='tired')&&hyp(l.x-x,l.z-z)<1.35)bad=1}
         if(bad){cost+=(17-s)*2.2;if(s<4)cost+=30;break}}
       cost+=min*1.6+Math.abs(i)*.03;if(cost<best){best=cost;to=h}}
     to+=(dice()+dice()-1)*err*1.6;st.x=Math.cos(to);st.y=-Math.sin(to)}
   return m}
 const sheets=()=>['pl-dream','pl-kit','pl-mobs','pl-bossa','pl-bossb','pl-snow','gate-toys','pl-toys'];
 // ------------------------------------------------------------ on the screen
 const COL=['#fff2ec','#ffd93a','#ff9ac0','#7ae05a','#ff8a3a','#7ab4ff','#ffc83a','#5a80f0','#ffd860','#c8c4e0','#c07a4a','#b08af8'],TURF=[['#a4e25c','#5fb83e','#ffe2a0','#2f9ad8'],['#fff0c4','#f2c987','#fffaea','#2aa8d4'],['#ffd48c','#e89a52','#ffeabc','#4a8ac8'],['#d8ccff','#a08ef0','#ffffff','#5a58c8'],['#9a92c8','#625a9a','#cbbede','#2e3278']];
 const NEWS={1:'손가락을 밀면 기차가 따라가요!',2:'같은 친구가 이어 타면 짝꿍!',3:'기적을 울려 야생 친구를 쿵!',4:'짝꿍을 모아서 한 번에 태워요!',5:'기적을 울려 새장을 깨요!',7:'길게 이을수록 점수가 커져요!',10:'대장이 지쳤을 때 쿵!',11:'꽃게가 기차를 싹둑 잘라요!',21:'선인장이 땅에서 쏙 나와요!',23:'모래 늪에서는 느려져요!',31:'유령이 혼자인 친구를 데려가요!',32:'빛나는 문은 서로 이어져요!',41:'번개가 칠 자리를 피해요!'};
 function create(host){
   const {pen,level,skill}=host,{toy,text}=pen,m=model(level,HavenPlay.dice(host.seed??level*83+29),skill,false,host.opt||{}),P=m.plan,best0=host.opt?.best||0,fx=host.sparks(240),later=[],SP=Math.sin(.86),CP=Math.cos(.86);
   const V={u:46,cx:0,cz:0,ox:195,oy:380,X:0,Y:0,wide:false,set:false},B=[0,0,44,0];
   let t=0,W=390,H=800,msg=null,over=null,tip='',tipT=0,shown=0,hpBar=1,coinT=0,joinT=0,press=null,gate=0,bested=false,last=1/60,glad=0,ready=0;
   const wait=(s,f)=>later.push([s,f]),shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec},told=new Set(),teachOnce=(k,s)=>{if(!told.has(k)&&level<25){told.add(k);teach(s,3.4)}};
   const landNow=()=>P.run?Math.floor(m.pairs/12)%5:P.land,me={m,P,light:host.light,fx,poor:()=>host.poor,landNow,glad:false};
   const field=host.light&&globalThis.PlayRails?PlayRails.create(me):null,deep=()=>field&&!field.lost&&!!host.light;
   const at=(x,z,h=0)=>[x*V.u,-(z*SP+h*CP)*V.u],spotOf=(x,z,h=0)=>{const [a,b]=at(x,z,h);return [a+V.X,b+V.Y]};
   if(NEWS[level])teach(NEWS[level],6);else if(!level&&best0<300)teach('짝꿍을 태우면 바다가 물러나요!',5);
   const word=(s,x,z,size=25,c='#fff',e='#7a3b12',h=1.3)=>{const [a,b]=at(x,z,h);fx.say(a,b,s,size*1.15,c,e)};
   const party=(n=6)=>{for(let k=0;k<n;k++)wait(k*.2,()=>fx.burst(Math.random()*W-V.X,H*(.15+Math.random()*.5)-V.Y,26,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60}))};
   const LOSE={water:'풍덩!',tail:'꽈당!',tree:'콩!',rock:'콩!',foe:'아야!',chief:'아야!',bolt:'찌릿!',fire:'앗 뜨거!'};
   function heard(){
     for(const e of m.events.splice(0)){
       const x=e.x??m.x,z=e.z??m.z,[a,b]=at(x,z,.4),d=deep();
       switch(e.k){
         case 'join':host.sound('pop',Math.min(8,Math.max(0,e.n-1)));host.sound(e.who<0?'twinkle':'chirp',.45);host.buzz(10);host.punch(.006);if(d)field.dust(x,z,.5,'#ffffff',5);else fx.burst(a,b,6,{color:['#fff'],speed:120,r:5});if(joinT<=0)joinT=.1;break;
         case 'pair':host.sound('buddy');host.sound('twinkle',.6);host.buzz(24);host.punch(.018);if(d){field.hearts(x,1.0,z,9);field.pop(x,.6,z,.8,'#ff8ab8',8);field.ring(x,z,1.2,'#ffb0d0')}else fx.burst(a,b,14,{kind:'heart',color:['#ff6a9a','#ffb0cc'],speed:200,r:8});word(e.why==='again'?'또 짝꿍!':'짝꿍!',x,z,25,'#ff5a94','#fff',1.6);glad=Math.max(glad,.6);if(!P.level||P.level>1)teachOnce('dock','방주로 가면 짝꿍이 내려요!');break;
         case 'dock':host.sound('hello');host.sound('whistle',.4);break;
         case 'climb':if(d)field.climb(e.who,e.x,e.z,e.i);break;
         case 'aboard':{const n=Math.min(8,e.n-1);host.sound('collect',1);host.sound('pop',Math.min(8,n+1));host.sound('step',.6);if(e.n>1)host.sound('chain',.5+n*.06);host.punch(.012+n*.004);host.buzz(20+n*6);word((e.n>1?e.n+'쌍! ':'')+'+'+e.p,m.ark.x,m.ark.z-2.0+n*.10,24+Math.min(16,e.n*3),e.n>2?'#ffd84a':'#fff',e.n>2?'#c03a5a':'#a04a10',2.0+Math.min(1.2,n*.22));if(d){field.pop(m.ark.x,.8,m.ark.z-1.7,.7+n*.06,'#ffe27a',7);field.ring(m.ark.x,m.ark.z-2.1,1.5+n*.12,'#ffe27a')}glad=1.2;break}
         case 'boarded':if(e.n>=2){host.sound('bonus');host.sound('cheer',.6+Math.min(.4,e.n*.08));host.shake(4+e.n*2);if(e.n>2){host.flash(.18+e.n*.05);shout(e.n+'쌍 한꺼번에!',e.n>3?'#ff5a94':'#ff9a1e')}if(d)for(let i=0;i<3;i++)wait(i*.1,()=>field.ring(m.ark.x,m.ark.z-1.6,1.6+i*.8,['#ffe27a','#ff9ac8','#8ae0ff'][i]))}else host.sound('gift',.6);break;
         case 'boost':host.sound('whistle');host.sound('swish');host.shake(7);host.kick(Math.cos(m.a)*7,-Math.sin(m.a)*7);host.buzz(30);B[3]=1;if(d){field.dust(m.x-Math.cos(m.a)*.5,m.z-Math.sin(m.a)*.5,.9,'#fff4d8',9);field.ring(m.x,m.z,1.5,'#ffe27a')}break;
         case 'ready':host.sound('power',.5);ready=1;teachOnce('ready','기적을 울릴 수 있어요!');break;
         case 'smash':host.sound('mallet');host.sound('boing',.6);host.shake(11);host.hold(.045);host.punch(.03);host.buzz(40);if(d){field.smash(e.kind,x,z);field.pop(x,.5,z,1.0,'#ffd03a',10)}else fx.impact(a,b,60,{color:'#ffd03a'});word('뻥!',x,z,32,'#ffe14a','#c0300a',1.2);break;
         case 'freed':host.sound('hammer');host.sound('hello');host.shake(9);host.hold(.04);host.buzz(40);if(d){field.shards(x,.6,z,24,['#ffd45a','#fff0b0','#c8a03a'],12);field.pop(x,.6,z,1.0,'#ffe27a',10);field.hearts(x,1,z,6)}else fx.impact(a,b,60,{color:'#ffd45a'});word('풀려났다!',x,z,24,'#fff','#a04a10',1.5);break;
         case 'boo':host.sound('pop',.6);break;
         case 'hurt':host.sound('ka');host.sound('invalid',.6);host.shake(15);host.flash(.16);host.hold(.05);host.slow(.16);host.buzz(80);if(d){field.dust(x,z,1.0,e.why==='water'?'#c8f4ff':'#ffe8d0',10);field.pop(x,.5,z,.8,'#ff6a5a',8);if(e.why==='water')field.ring(x,z,1.4,'#c8f4ff')}else fx.impact(a,b,60,{color:'#ff6a5a'});word(LOSE[e.why]||'아야!',x,z,30,'#ff6a5a','#fff',1.5);if(e.why==='water')host.sound('splash');if(e.why==='tail')teachOnce('tail','기차 꼬리에 부딪히면 끊어져요!');break;
         case 'cut':host.sound('snip');wait(.08,()=>host.sound('shuffle',.7));host.shake(8);if(e.n>1)word(e.n+'친구가 내렸어요',m.x,m.z,19,'#fff','#7a3b7a',2.1);break;
         case 'hold':host.sound('knock',.7);word('튼튼해!',m.x,m.z,24,'#fff','#c03a7a',2);break;
         case 'snip':host.sound('ka',.8);host.shake(8);if(d){field.pop(x,.4,z,.8,'#ff8a5a',8);field.shards(x,.4,z,18,['#c07a3c','#f0b878'],7)}word('싹둑!',x,z,27,'#ffb0a0','#8a2a1a',1.2);break;
         case 'lure':host.sound('croak',.6);word('이리 와~',x,z,22,'#e0d0ff','#5a3a9a',1.6);if(d)field.ring(x,z,1,'#c8b0ff');break;
         case 'goal':host.sound('gift',.6);if(e.w)e.w.hit=1;if(!e.left){host.sound('twinkle');if(m.want.some(w=>w.left>0))word('됐다!',m.x,m.z,28,'#ffe14a','#a04a10',2.2)}break;
         case 'take':host.sound(e.what==='coal'?'ignite':e.what==='clock'?'clock':'power');host.sound('collect',.7);if(d)field.pop(x,.4,z,.6,e.what==='coal'?'#ffa03a':e.what==='clock'?'#8ad0ff':e.what==='sort'?'#c89aff':'#ffe27a',7);word({coal:'칙칙폭폭!',clock:'시간 +'+(e.sec||6),star:'별 손님!',heart:'하트!',sort:'자리 바꾸기!'}[e.what],x,z,23,'#ffe14a','#a04a10',1.3);if(e.what==='star')teachOnce('star','별 손님은 누구하고나 짝꿍!');if(e.what==='sort')host.sound('shuffle');break;
         case 'empty':host.sound('invalid');word('꽝!',x,z,30,'#e0c8ff','#4a2a7a');break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.jack)shout('대박!','#ffab1c');else if(e.auto)shout(BOONS[e.key][0]+'!','#ff8a2e');break;
         case 'coin':if(coinT<=0){coinT=.05;host.sound('collect',.5)}if(d)for(let i=0;i<Math.min(4,1+e.n/2);i++)field.form(1,a+(Math.random()-.5)*30,b,8,'#ffd84a',{vy:-110-Math.random()*60,vx:(Math.random()-.5)*120,g:260});break;
         case 'come':if(d)field.dust(x,z,.45,'#fff',4);if(e.who<0)host.sound('knock',.3);break;
         case 'bump':host.sound('knock');host.sound('ka',.4);host.shake(5);host.buzz(20);word('기적이 필요해요!',x,z,20,'#fff','#7a4a1a',1.6);break;
         case 'warp':host.sound('glide');host.sound('twinkle',.6);host.flash(.12);if(d){field.pop(x,.5,z,.9,'#c8a0ff',9);field.pop(e.X,.5,e.Z,1.0,'#ffa0e0',10)}break;
         case 'dig':host.sound('dig',.5);break;
         case 'sprout':host.sound('sprout',.7);if(d)field.dust(x,z,.8,'#ffe0a8',8);break;
         case 'warn':host.sound('roar',.4);break;
         case 'wind':host.sound('clock',.6);host.sound('roar',.35);break;
         case 'swoop':host.sound('swish');host.sound('sweep',.6);break;
         case 'bolt':host.sound(e.how==='bolt'?'bolt':e.how==='fire'?'ignite':'splash',.9);host.shake(8);if(d)field.bolt(x,z,e.how);else fx.impact(a,b,60,{color:'#ffe04a'});break;
         case 'blaze':host.sound(e.how==='fire'?'ignite':e.how==='wave'?'splash':'swish');host.shake(9);if(d)field.blaze(e.a,e.b,e.r,e.how);break;
         case 'strike':host.sound('mallet');host.sound('power',.7);host.shake(e.why==='ram'?16:8);host.hold(e.why==='ram'?.07:.03);host.punch(e.why==='ram'?.04:.018);host.buzz(60);if(d){field.pop(x,1.0,z,1.3,'#ffd03a',14);field.ring(x,z,2.0,'#ffe27a')}else fx.impact(a,b,90,{color:'#ffd03a'});word(e.why==='ram'?'쿵!':'빵빵!',x,z,e.why==='ram'?38:28,'#ffe14a','#c0300a',2.2);break;
         case 'tired':host.sound('snore',.4);teachOnce('tired','지금이에요! 쿵 부딪쳐요!');break;
         case 'angry':host.sound('roar');host.shake(12);shout('화가 났어요!','#ff4a3a');break;
         case 'beaten':host.sound('win');host.sound('hammer');host.flash(.7);host.shake(24);host.slow(.7);host.buzz(120);for(let k=0;k<7;k++)wait(.15+k*.12,()=>{host.sound('stone',.7);if(d&&m.lord)field.pop(m.lord.x+(Math.random()-.5)*2,Math.random()*2,m.lord.z,.7+Math.random()*.6,k%2?'#ff7a2a':'#ffd03a',9)});shout('대장을 이겼다!','#ff8a1e');break;
         case 'alarm':host.sound('tap',.9);if(e.n<4)host.buzz(20);if(e.n===9)shout('물이 차올라요!','#3a9aff');break;
         case 'saved':host.sound('power');host.flash(.5);shout('날개가 지켰어요!','#ff7ab0');break;
         case 'won':host.sound('win');host.sound('cheer');glad=9;if(!P.boss)shout('모두 태웠다!','#ff9a1e');party();if(d)field.hearts(m.x,1.4,m.z,12);break;
         case 'lost':host.sound('lose');host.flash(.3);host.shake(12);if(e.why==='time')host.sound('splash');break
       }
     }
   }
   // ------------------------------------------------ the eye goes ahead of the engine
   function lay(w,h,dt){
     const wide=V.wide=w>h*1.02;V.u=Math.min(w/(wide?11.5:8.4),h/(wide?7.4:11.5),wide?104:92);V.ox=w/2;V.oy=h*(wide?.54:.50);const u=V.u,a=P.A,b=P.B,hx=w/2/u,up=(V.oy-(wide?58:250))/(u*SP),dn=(h-V.oy-(wide?16:92))/(u*SP),lead=m.boost>0?1.7:1.25;
     const X=m.x+Math.cos(m.a)*lead,Z=m.z+Math.sin(m.a)*lead,fit=(v,lo,hi)=>lo>hi?(lo+hi)/2:cl(v,lo,hi),x=fit(X,-a-1.1+hx,a+1.1-hx),z=cl(Z,Math.min(-b-1.0+dn,b+3.6-up),Math.max(-b-1.0+dn,b+3.6-up));
     if(!V.set){V.set=true;V.cx=x;V.cz=z}else{const k=1-Math.exp(-dt*3.4);V.cx+=(x-V.cx)*k;V.cz+=(z-V.cz)*k}V.X=V.ox-V.cx*u;V.Y=V.oy+V.cz*u*SP;
     const r=wide?Math.min(50,h*.13):Math.min(47,w*.12);B[2]=r;B[0]=w-r-(wide?26:18);B[1]=h-r-(wide?22:Math.max(26,h*.034))}
   function tick(dt,stick,w,h){
     W=w;H=h;last=dt;lay(w,h,dt);
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:k==='luck'})),i=>{m.choose(i);heard()},'방주에서 온 선물!');
     t+=dt;coinT-=dt;joinT-=dt;tipT=Math.max(0,tipT-dt);glad=Math.max(0,glad-dt);ready=Math.max(0,ready-dt*2);if(msg&&(msg.t+=dt)>1.5)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);B[3]=Math.max(0,B[3]-dt*4);
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();fx.tick(dt);field?.tick(dt);m.tick(dt,stick);heard();
     for(const q of m.want)q.hit=Math.max(0,(q.hit||0)-dt*2.4);me.glad=glad>.3;if(m.lord)hpBar+=(Math.max(0,m.lord.hp/m.lord.max)-hpBar)*Math.min(1,dt*9);if(press)press[2]+=dt;
     if(P.run){const g=Math.floor(m.score/300);if(g>gate){gate=g;host.sound('win');host.flash(.3);shout(g*300+'점!','#ff8a1e');party(3)}if(best0>99&&!bested&&m.score>best0){bested=true;host.sound('win');host.flash(.4);shout('새 기록!','#ff5a9a')}}
     if(m.done&&!over){const miss=m.want.find(q=>q.left>0),time=m.done.why==='time';over=P.run?{run:true,n:m.score,unit:'점',title:m.pairs+'쌍을 태웠어요!',pic:'arkq',won:false,met:[...m.met],coins:Math.round(m.coins),wait:1300}:m.done.won?{won:true,marks:m.marks(),coins:Math.round(m.coins),met:[...m.met],title:P.boss?'방주를 지켰어요!':'모두 방주에 탔어요!',wait:1700}
       :{won:false,met:[...m.met],title:time?'물이 다 차올랐어요':'기차가 멈췄어요',part:m.part(),line:miss?(miss.k==='kin'?WHO[miss.t]+' '+miss.left+'쌍만 더!':miss.k==='pair'?miss.left+'쌍만 더!':miss.k==='boss'?'지쳤을 때 쿵 부딪쳐요!':miss.k==='score'?miss.left+'점만 더!':miss.k==='multi'?'짝꿍을 '+miss.t+'쌍 모아서 가요!':miss.k==='free'?'새장 '+miss.left+'개만 더!':'야생 친구 '+miss.left+'마리만 더!'):'',pic:miss?picGoal(miss):'traina',wait:1200}}
   }
   const picGoal=w=>w.k==='kin'?'an'+w.t:w.k==='boss'?LORDPIC[P.land]:w.k==='free'?'cageb':w.k==='foe'?FOEPIC[P.foes[0]]||'slime':w.k==='score'?'star':'pairq';
   // ------------------------------------------------ the whistle: its button, a quick tap, the space bar
   const hitB=(x,y)=>hyp(x-B[0],y-B[1])<B[2]+10,blow=()=>{if(m.done||m.offer)return;if(m.whistle())heard();else if(m.boost<=0){host.sound('invalid',.5);B[3]=.5}},grab=(x,y)=>{if(!hitB(x,y))return false;blow();return true};
   const down=(x,y)=>{press=[x,y,0,0]},move=(x,y)=>{if(press)press[3]=Math.max(press[3],hyp(x-press[0],y-press[1]))};
   function up(x,y){
     const p=press;press=null;
     if(!p||m.done||m.offer)return;
     if(p[3]<8){if(p[2]<.23)blow();return}
     // A quick flick can begin and end between frames. Keep the heading
     // without turning a real steering gesture into a whistle.
     if(p[2]<.16&&hyp(x-p[0],y-p[1])>=8&&!(m.held>0)){
       m.aim=Math.atan2(p[1]-y,x-p[0]);m.moved=true
     }
   }
   const key=(k,again)=>{if(k===' '||k==='enter'||k==='z'||k==='x'||k==='shift'){if(!again)blow();return true}return false};
   // ------------------------------------------------ signs in front
   // A bubble at the rim of the picture for whatever lies outside of it.
   function edge(c,w,h,x,z,pic,size,col,beat=0){
     const [sx,sy]=spotOf(x,z,.5),l=34,r=w-34,o=V.wide?(m.lord?132:92):184,u=h-(V.wide?34:118);if(sx>l-14&&sx<r+14&&sy>o-24&&sy<u+20)return false;const cx=w/2,cy=(o+u)/2,dx=sx-cx,dy=sy-cy,k=Math.min((r-cx)/Math.abs(dx||1e-6),(dy<0?cy-o:u-cy)/Math.abs(dy||1e-6)),X=cx+dx*k,Y=cy+dy*k,a=Math.atan2(dy,dx),s=(1+beat*.10*Math.sin(t*8))*size/2;
     c.save();c.translate(X,Y);c.save();c.rotate(a);c.fillStyle='rgba(50,30,80,.32)';c.beginPath();c.arc(0,3,s+3,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.moveTo(s+13,0);c.lineTo(s*.62,-s*.74);c.lineTo(s*.62,s*.74);c.fill();c.beginPath();c.arc(0,0,s+3,0,TAU);c.fill();c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,s-.5,0,TAU);c.fill();c.restore();toy(c,pic,0,0,s*.74,s*1.62);c.restore();return true}
   function front(c,w,h){
     const wide=V.wide,y0=wide?64:112,pairs=m.cars.filter(q=>q.pair).length/2,want=m.last();
     if(m.left<10&&!m.done||m.hearts<2){const k=m.left<10?(10-m.left)/10:.5,col=m.left<10?'40,120,255':'255,50,60',g=c.createRadialGradient(w/2,h*.5,Math.min(w,h)*.42,w/2,h*.5,Math.max(w,h)*.68);g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(1,'rgba('+col+','+(.28*k+.10*Math.sin(t*9)*k)+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     // at first a line of dots shows the way
     if(level<=2&&level&&!m.done&&m.pairs<2){const [dx,dz]=m.dock();let to=null,b=1e9;if(pairs)to=[dx,dz];else for(const q of m.A){const e=hyp(q.x-m.x,q.z-m.z)+(want>=0&&q.k!==want?50:0);if(e<b){b=e;to=[q.x,q.z]}}
       if(to){const L=hyp(to[0]-m.x,to[1]-m.z);for(let s=.9+(t*1.6)%.5;s<L-.4;s+=.5){const k=s/L,[x,y]=spotOf(m.x+(to[0]-m.x)*k,m.z+(to[1]-m.z)*k,.05);c.globalAlpha=Math.min(1,(L-s)*1.4,(s-.6)*3);c.fillStyle='rgba(90,40,60,.35)';c.beginPath();c.ellipse(x,y+2,6.5,5,0,0,TAU);c.fill();c.fillStyle=pairs?'#ffe27a':'#ffffff';c.beginPath();c.ellipse(x,y,5,3.8,0,0,TAU);c.fill()}c.globalAlpha=1}}
     if(!m.done){
       if(want>=0&&!m.A.some(q=>{if(q.k!==want||q.cage)return false;const [x,y]=spotOf(q.x,q.z,.5);return x>10&&x<w-10&&y>y0&&y<h-60})){let n=null,b=1e9;for(const q of m.A)if(q.k===want){const e=hyp(q.x-m.x,q.z-m.z);if(e<b){b=e;n=q}}if(n)edge(c,w,h,n.x,n.z,'an'+want,40,'#ff6a9e',1)}
       const [dx,dz]=m.dock();edge(c,w,h,dx,dz+1,'arkq',pairs?52:38,pairs?'#ffb02a':'#ffffff',pairs?1:0);
       if(m.lord&&m.lord.hp>0)edge(c,w,h,m.lord.x,m.lord.z,LORDPIC[P.land],42,'#ff4a4a',m.lord.mode==='wind'?1:0)}
     // the whistle and how much steam there is
     {const [x,y,r,k]=B,on=m.steam>=1&&!m.done,s=1-k*.08+ready*.10;c.save();c.translate(x,y+k*3);c.scale(s,s);c.fillStyle='rgba(40,28,76,.32)';c.beginPath();c.arc(0,4,r+3,0,TAU);c.fill();c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,r+3,0,TAU);c.fill();
       for(let i=0;i<3;i++){const a=-Math.PI/2+i/3*TAU+.09,z=TAU/3-.18,f=cl(m.steam-i,0,1);c.lineWidth=6.5;c.lineCap='round';c.strokeStyle='#e6dcec';c.beginPath();c.arc(0,0,r-3,a,a+z);c.stroke();if(f>.02){c.strokeStyle=f>=1?'#ff7a3a':'#ffc48a';c.beginPath();c.arc(0,0,r-3,a,a+z*f);c.stroke()}}
       const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,on?'#ffd86a':'#d8d2e0');g.addColorStop(1,on?'#ff8a3a':'#a8a0b8');c.fillStyle=g;c.beginPath();c.arc(0,0,r-8.5,0,TAU);c.fill();c.fillStyle='#ffffff40';c.beginPath();c.ellipse(0,-r*.40,r*.48,r*.22,0,0,TAU);c.fill();toy(c,'traina',0,0,r*.66,r*2.1,{alpha:on?1:.62,rot:m.boost>0?Math.sin(t*40)*.06:0});
       if(on&&(m.steam>=m.full||level===3||m.lord?.mode==='tired')){const q=(t*1.4)%1;c.lineWidth=4;c.strokeStyle='rgba(255,255,255,'+(1-q)+')';c.beginPath();c.arc(0,0,r+5+q*16,0,TAU);c.stroke()}c.restore()}
     wishes(c,w,h,wide,y0);
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.1?1-(k-1.1)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*(wide?.30:.27));c.scale(s,s);text(c,msg.txt,0,0,Math.min(44,w*.105),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(18,w*.043);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,Y=wide?h-s*1.7:h-B[2]*2-Math.max(40,h*.055)-s;pen.round(c,w/2-q/2,Y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,Y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   // the wishes of this voyage
   function wishes(c,w,h,wide,y0){
     if(m.lord){const L=Math.min(260,w*.58),x=w/2-L/2+16,y=y0+4;c.fillStyle='rgba(50,30,70,.46)';pen.round(c,x-34,y-4,L+42,30,15);c.fill();c.fillStyle='#fff';pen.round(c,x,y+4,L,14,7);c.fill();const g=c.createLinearGradient(x,0,x+L,0);g.addColorStop(0,'#ff5a6a');g.addColorStop(1,'#ffb03a');c.fillStyle=g;if(hpBar>.02){pen.round(c,x+2,y+6,Math.max(10,(L-4)*hpBar),10,5);c.fill()}toy(c,LORDPIC[P.land],0,x-14,y+27,42);return}
     if(P.run)return;const l=m.want,bw=l.length>2?86:102,bh=38,gap=7;l.forEach((q,i)=>{const x=wide?w-bw-14:10,y=y0+i*(bh+gap),done=q.left<=0,s=1+(q.hit||0)*.14;c.save();c.translate(x+bw/2,y+bh/2);c.scale(s,s);c.fillStyle='rgba(60,34,80,.30)';pen.round(c,-bw/2,-bh/2+3,bw,bh,bh/2);c.fill();c.fillStyle=done?'#d8f7c0':'#fffaf2';pen.round(c,-bw/2,-bh/2,bw,bh,bh/2);c.fill();
       const p=picGoal(q);if(q.k==='multi'){toy(c,'pairq',0,-bw/2+22,13,38);pen.round(c,-bw/2+30,2,17,15,7);c.fillStyle='#ff5a8a';c.fill();text(c,''+q.t,-bw/2+38.5,10,13,'#fff',null)}else if(q.k==='pair'||q.k==='kin')toy(c,p,0,-bw/2+22,14,q.k==='pair'?40:36);else toy(c,p,0,-bw/2+21,14,32);if(done){c.strokeStyle='#4ab03a';c.lineWidth=6;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(8,1);c.lineTo(16,9);c.lineTo(31,-9);c.stroke()}else text(c,q.k==='score'?''+q.left:'×'+q.left,19,2,20,'#6a3b14',null);c.restore()})
   }
   // ------------------------------------------- without the graphics card
   function flat(c,w,h){
     const C=TURF[landNow()],u=V.u,o3=[0,0,0];c.fillStyle=C[3];c.fillRect(0,0,w,h);c.save();c.translate(V.X,V.Y);const a=P.A-m.sink,b=P.B-m.sink,box=(e,col)=>{const [x,y]=at(-a-e,b+e),[X,Y]=at(a+e,-b-e);c.fillStyle=col;pen.round(c,x,y,X-x,Y-y,2.4*u);c.fill()};box(.25,'#ffffff70');box(0,C[2]);box(-.6,C[1]);box(-.75,C[0]);
     const [dx,dz]=m.dock(),[px,py]=at(dx,dz);c.fillStyle='#ffe9b8';c.beginPath();c.ellipse(px,py,1.25*u,1.25*u*SP,0,0,TAU);c.fill();c.lineWidth=5;c.strokeStyle=m.cars.some(q=>q.pair)?'#ff7a5a':'#fff';c.stroke();
     for(const q of m.W){const red=q.kind==='mud'?'rgba(120,70,30,.45)':'rgba(255,40,40,'+(.25+.4*Math.min(1,q.t/(q.sec||1)))+')';c.fillStyle=c.strokeStyle=red;if(q.kind==='strip'){const [x,y]=at(...q.a),[X,Y]=at(...q.b);c.lineWidth=q.r*2*u;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}else{const [x,y]=at(q.x,q.z);c.beginPath();c.ellipse(x,y,q.r*u,q.r*u*SP,0,0,TAU);c.fill()}}
     if(m.gate)for(const g of m.gate){const [x,y]=at(...g);c.strokeStyle='#c8a0ff';c.lineWidth=7;c.beginPath();c.ellipse(x,y,.5*u,.5*u*SP,0,0,TAU);c.stroke()}
     c.strokeStyle='#8a5a34';c.lineWidth=.42*u;c.setLineDash([5,9]);c.beginPath();for(let d=0,n=(m.cars.length?m.cars[m.cars.length-1].d:0)+1;d<n;d+=.15){m.at(d,o3);const [x,y]=at(o3[0],o3[1]);d?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.setLineDash([]);
     const l=[];const put=(x,z,n,s,q)=>l.push([z,()=>{const [X,Y]=at(x,z);pen.shade(c,X,Y,s*.28,s*.1,.22);toy(c,n,t*7,X,Y+3,s,q)}]);put(m.ark.x,m.ark.z-.4,'arkq',5.2*u);
     for(const q of m.O)if(!q.gone){if(q.kind==='cage')put(q.x,q.z,'cageb',1.6*u);else put(q.x,q.z,q.kind==='rock'?'rock':'birch',1.9*u)}
     for(const q of m.A)put(q.x,q.z,'an'+q.k,1.35*u,{alpha:q.shy>0?.6:1});for(const q of m.I)put(q.x,q.z,{coal:'coalq',clock:'clockq2',sort:'sortq',star:'star',heart:'heart',gift:'g-box-luck'}[q.kind],.9*u);
     for(const f of m.F)if(f.up>.4&&!(f.kind==='drake'&&f.mode==='rest'))put(f.x,f.z,FOEPIC[f.kind],1.3*u);const L=m.lord;if(L&&L.hp>0)put(L.x,L.z,LORDPIC[P.land],2.6*u,{wash:L.hit>0?'rgba(255,255,255,.5)':''});
     for(const q of m.cars){m.at(q.d,o3);const [x,z]=o3;l.push([z,()=>{const [X,Y]=at(x,z);toy(c,q.pair?'wagonp':'wagonq',0,X,Y+4,.95*u);toy(c,q.k<0?'star':'an'+q.k,0,X,Y-.12*u,.95*u)}])}
     if(!(m.inv>0&&Math.floor(t*11)%2))put(m.x,m.z,'traina',1.7*u,{flip:Math.cos(m.a)>0});l.sort((p,q)=>q[0]-p[0]).forEach(q=>q[1]());const n=m.last();if(n>=0)for(const q of m.A)if(q.k===n){const [x,y]=at(q.x,q.z,1.5);text(c,'♥',x,y+Math.sin(t*6)*3,22,'#ff4a86','#fff',.2)}fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;H=h;lay(w,h,0);if(deep()&&field.draw(c,w,h,{...V,dpr:host.dpr,poor:host.poor,dt:last})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {stick:true,ready:()=>!deep()||field.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&field.ready?field.mood:undefined},model:m,tick,draw,down,move,up,grab,second:grab,cancel:()=>{press=null},key,get over(){return over},spots:()=>({horn:B.slice(),V:{...V}}),
     hud:()=>'<span class="plHearts">'+Array.from({length:Math.max(3,m.hearts)},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">'+pen.chip('heart',1.25)+'</i>').join('')+'</span><span>'+pen.chip('clockq2',1.4)+'<b'+(m.left<10?' class="low"':'')+'>'+Math.ceil(m.left)+'</b></span>'+(P.run?'<span>'+pen.chip('star',1.3)+'<b>'+m.score+'</b></span>':'<span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>')}
 }
 return Object.freeze({LIT:true,WHO,LORD,LORDPIC,FOEPIC,BOONS,plan,goals,sheets,model,pilot,create})
})();
