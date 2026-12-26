// 데굴데굴 둥지: little round animals roll into a nest, and two of a kind that
// touch become one bigger friend, up to Dream with a crown. One finger moves,
// lifting it lets go. Stages ask for certain friends within so many drops;
// sulky stones, ice, bubbles and ticking burrs lie in the way, and every tenth
// nest has a chief who throws more in. Without an end it is a run for points.
// The rules are a plain model, small circles that push, roll and hug, and can
// be played without a screen; play-basket.js draws it on the graphics card.
globalThis.PlayNest=(()=>{
 'use strict';
 const TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
 // the nest: 2*WALL wide, the line at RIM; sizes of the eleven friends
 const WALL=3.5,RIM=8.4,HAND=RIM+1.5,G=27,SUB=5,R=[.32,.44,.56,.69,.85,1.03,1.20,1.39,1.59,1.80,2.04];
 const WHO=['무당벌레','병아리','개구리','토끼','고양이','여우','고래','양','판다','곰','드림 임금님'];
 const PTS=R.map((_,i)=>i*(i+1)/2),LORD=['owl','crab','golem','thunder','king'],LORDPIC=['owl','crab','golem','thunder','g-king'];
 const BOONS={
   star:['별님 셋','누구하고나 짝이 돼요','ballstar'],bomb:['펑펑 폭탄','작은 공과 돌을 치워요','ballbomb'],shake:['흔들흔들 둘','둥지를 더 흔들 수 있어요','g-icon-wind'],high:['높은 둥지','선이 조금 올라가요','nestq'],
   more:['간식 바구니','공이 여덟 개 더','ballpile'],big:['쑥쑥 간식','큰 친구가 더 자주','carrot'],gold:['황금 둥지','동전이 두 배','goldcoin'],luck:['몰라몰라','대박 아니면 꽝','g-box-luck']};
 // How many drops a friend of kind t is worth when kinds 0 to top come in turn.
 const worth=(t,top)=>Math.pow(2,t)/((Math.pow(2,top+1)-1)/(top+1));
 const DROPS=[38,35,30,42,32,34,47,26,74,48,42,49,40,54,34,38,54,28,66,63,58,68,42,44,34,32,58,44,88,76,64,76,46,67,44,40,62,48,79,86,72,89,62,68,64,36,69,78,58,92];
 const plan=level=>{
   if(!level)return {level:0,run:true,land:0,k:0,boss:false,D:.2,top:4,want:[],drops:Infinity,start:[],toss:0,third:'chain'};
   const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10,D=(level-1)/49,top=level<4?2:level<9?3:4,want=[],start=[],add=(what,n,hp=1)=>{for(let i=0;i<n;i++)start.push({what,hp:i%2?1:hp})};
   // how much there is to do grows from a dozen balls to three score
   const work=mix(13,58,D),T=Math.min(9,Math.floor(Math.log2(work/worth(0,top)*1.12))),m=n=>Math.round(n),part=(t,share)=>Math.max(1,m(work*share/worth(t,top)));
   if(boss){want.push({k:'boss',n:1});add('stone',land+1,land>2?2:1)}
   else switch(k){
     case 1:want.push({k:'make',t:level===1?4:T,n:level===1?2:1},...(level>1?[{k:'make',t:3,n:2+land}]:[]));break;
     case 2:want.push({k:'make',t:level===2?3:T-2,n:level===2?4:part(T-2,.95)});break;
     case 3:want.push({k:'stone',n:m(mix(5,11,D))},{k:'make',t:land?T-1:T-2,n:1});add('stone',m(mix(5,11,D)),land>2?2:1);break;
     case 4:want.push({k:'make',t:T-1,n:2});if(land>1)add('stone',land+1);break;
     case 5:want.push({k:'free',n:m(mix(5,10,D))},{k:'make',t:land?T-1:T-2,n:1});add(['ice','bubble','ice','bubble','ice'][land],m(mix(5,10,D)),land>1?2:1);break;
     case 6:want.push({k:'make',t:T-1,n:1},{k:'make',t:T-2,n:1},{k:'make',t:T-3,n:3});break;
     case 7:want.push({k:'score',n:Math.round(mix(200,1000,D)/10)*10});if(land)add('bubble',land+1);break;
     case 8:want.push({k:'stone',n:m(mix(3,5,D))},{k:'free',n:m(mix(3,6,D))},{k:'make',t:land?T-1:T-2,n:1});add('stone',m(mix(3,5,D)),land>1?2:1);add(land%2?'bubble':'ice',m(mix(3,6,D)),land>2?2:1);break;
     case 9:want.push({k:'make',t:Math.min(9,T+(D<.85?1:0)),n:1});if(land)add(land%2?'ice':'stone',Math.min(3,land+1));break}
   if(land===4&&!boss&&k>2)add('curse',k===9?2:1);
   const drops=DROPS[level-1];
   return {level,land,k,boss,D,top,want,drops,start,toss:level<14?0:m(mix(17,10,D)),hp:boss?m(mix(90,430,D)):0,third:['chain','swift','big'][(level+land)%3]}
 };
 const sparesOf=P=>Math.max(3,Math.round(P.drops*mix(.22,.12,P.D))),chainOf=P=>P.level<12?2:P.level<30?3:4,bigOf=P=>Math.min(8,3+Math.round(P.D*3.4)+(P.boss?1:0)),swiftOf=P=>P.drops*2+15;
 const third=P=>P.third==='chain'?{t:chainOf(P)+'번 이어 합치기',pic:'ballpair'}:P.third==='swift'?{t:swiftOf(P)+'초 안에',pic:'clock'}:{t:WHO[bigOf(P)]+' 만나기',pic:'ball'+bigOf(P)};
 const goals=level=>{const P=plan(level);return [{t:P.boss?'대장 이기기':'둥지 소원 이루기',pic:P.boss?LORDPIC[P.land]:'nestq'},{t:'공 '+sparesOf(P)+'개 남기기',pic:'ballpile'},third(P)]};

 function model(level,dice,skill=[0,0,0,0],quiet=false,opt={}){
   const P=plan(level),Q=opt.gear||{},gv=k=>Q[k]?.v||0,gw=k=>Q[k]?.w||0,tw=opt.twist||'',rise=opt.rise||0,wall=tw==='narrow'?WALL-.45:WALL;
   const m={plan:P,wall,L:[],x:0,now:null,next:null,left:P.run?Infinity:Math.max(10,Math.round(P.drops*(1-rise*.10)))+Math.floor(gv('wing')+1e-6),drops:0,wait:.4,t:0,score:0,coins:0,chain:0,chainT:0,best:0,top:0,joy:gw('nose')?1:0,shakes:2+Math.floor(skill[1]/2)+gw('bell'),jolt:0,line:RIM+skill[0]*.08+gv('straw'),limit:3+gw('straw'),over:0,save:gw('wing'),
     want:P.want.map(w=>({...w,left:w.n})),stars:Math.max(0,gw('nose')-1)+(P.run&&gv('wing')?1:0),offer:null,offers:0,boons:{},done:null,quiet:0,bombs:0,events:[],met:new Set(),tilt:0,gust:0,gustT:7,lord:null,made:Array(11).fill(0),id:0,poof:0};
   const say=(k,q)=>{if(m.events.length<80)m.events.push({k,...q})},coin=(n,x,y)=>{n*=(m.boons.gold?2:1)*(tw==='gold'?1.5:1);m.coins+=n;say('coin',{x,y,n})};
   const isPet=b=>b.kind==='pet',free=b=>isPet(b)&&!b.ice&&!b.bub&&!b.mate;
   function ball(kind,x,y,t=0,q={}){const r=isPet({kind})?R[t]:kind==='stone'?.52:kind==='curse'?.50:.48,b={id:m.id++,kind,t,x,y,vx:0,vy:0,a:0,w:0,r,R:r,age:0,over:0,hug:0,pop:0,px:x,py:y,...q};m.L.push(b);return b}
   // ------------------------------------------------ what comes next
   function draw(){
     if(m.stars>0){m.stars--;return {kind:'star',t:0}}
     if(m.bombs>0){m.bombs--;return {kind:'bomb',t:0}}
     if(m.drops>5&&dice()<.028+skill[2]*.007)return {kind:'gift',t:0};
     const top=P.top;let t=Math.min(top,Math.floor(dice()*(top+1)));if(m.boons.big&&dice()<.35)t=Math.min(top,t+1);return {kind:'pet',t}
   }
   const rad=q=>q.kind==='pet'?R[q.t]:.48;
   function aim(x){if(m.done)return;const r=m.now?rad(m.now):.4;m.x=cl(x,-wall+r+.02,wall-r-.02)}
   function drop(){
     if(m.done||m.offer||!m.now||m.wait>0)return false;aim(m.x);const q=m.now,r=rad(q),b=ball(q.kind,m.x+(dice()-.5)*.02,HAND-r,q.t);b.vy=-3;b.fresh=true;m.now=null;m.wait=.42;m.drops++;m.left--;m.quiet=0;say('drop',{x:b.x,y:b.y,t:q.t});if(q.kind==='pet')m.met.add('ball'+q.t);
     for(const c of m.L)if(c.kind==='curse'&&!c.gone){c.n--;say('ticktock',{x:c.x,y:c.y,n:c.n});if(c.n<=0)wake(c)}
     if(P.toss&&m.drops%P.toss===0||P.run&&m.drops>24&&m.drops%Math.max(9,26-Math.floor(m.score/260))===0)throwIn(P.run?(m.score>900&&dice()<.4?'curse':dice()<.3?'ice':'stone'):P.land===4&&dice()<.5?'curse':dice()<.4?'ice':'stone');
     return true
   }
   function swap(){if(m.done||m.offer||!m.now||!m.next)return false;[m.now,m.next]=[m.next,m.now];aim(m.x);say('swap');return true}
   function shake(){if(m.done||m.offer||m.shakes<=0||m.jolt>0||!m.L.length)return false;m.shakes--;m.jolt=.55;say('shake');kick(1+gv('bell'));return true}
   function kick(f=1){for(const b of m.L){if(b.kind==='stone'&&f<1.2)continue;b.vy+=(5.6+dice()*3.4)*f;b.vx+=(dice()-.5)*6.5*f;b.w+=(dice()-.5)*8}}
   // Something is thrown into the nest: from a chief, or from a rascal passing by.
   function throwIn(what,x=(dice()-.5)*(wall*2-2),hp=1){
     const b=what==='ice'||what==='bubble'?ball('pet',x,HAND+1,Math.floor(dice()*4)):ball(what,x,HAND+1,0);if(what==='ice')b.ice=hp;if(what==='bubble')b.bub=true;if(what==='stone')b.hp=hp;if(what==='curse')b.n=11;b.vy=-2;say('thrown',{x,y:HAND+1,what});return b}
   // ------------------------------------------------ hugs, blasts, cracks
   function tally(k,t){for(const w of m.want)if(w.k===k&&w.left>0&&(k!=='make'||w.t===t)){w.left--;say('goal',{w,left:w.left});return}}
   function gain(n){n=Math.round(n);m.score+=n;for(const w of m.want)if(w.k==='score'&&w.left>0){w.left=Math.max(0,w.n-m.score);if(!w.left)say('goal',{w,left:0})}return n}
   function hurt(n,x,y){const l=m.lord;if(!l||l.hp<=0)return;l.hp=Math.max(0,l.hp-n);l.hit=.4;say('hurt',{x,y,n});if(!l.angry&&l.hp<=l.max*.45){l.angry=true;say('angry')}if(l.hp<=0){m.met.add(LORDPIC[P.land]);tally('boss');coin(12,0,RIM+2);say('beaten')}}
   function born(t,x,y,star=false){
     const b=ball('pet',cl(x,-wall+.3,wall-.3),y,t);b.r=R[t]*.72;b.pop=1;
     m.chain=m.chainT>0?m.chain+1:1;m.chainT=1.15*(1+skill[3]*.05+gv('crown'));m.best=Math.max(m.best,m.chain);m.quiet=0;m.made[t]++;m.met.add('ball'+t);
     const p=gain(PTS[t]*(1+Math.min(6,m.chain-1)*.25));say('merge',{t,x:b.x,y,chain:m.chain,p,star});if(t>=5)coin(t-3,x,y);if(m.chain>=3&&m.chain%2)coin(1+gw('crown'),x,y);
     tally('make',t);if(t>m.top){m.top=t;if(t>=4)say('first',{t,x:b.x,y});if(P.run&&t>=5||!P.run&&t===Math.max(5,P.top+2)&&m.offers<1&&m.left>4)gifts(P.run?t===8:PlayLuck.holds(level))}
     hurt((t+1+Math.min(5,m.chain-1))*(1+gv('glove')),b.x,y);
     if((m.joy+=(t+2)*.021*(1+gv('nose'))*(P.run?.8:1))>=1){m.joy-=1;m.stars++;say('joy')}
     // friends close by hop, and whatever is hard there cracks
     for(const c of m.L){if(c===b)continue;const dx=c.x-b.x,dy=c.y-y,d=hyp(dx,dy)||1,o=d-c.r-R[t];if(o>.7)continue;const k=(1-cl(o/.7,0,1))*(1.4+t*.26);c.vx+=dx/d*k;c.vy+=dy/d*k+k*.35;if(o<.34+(gw('glove')>1?.28:0))crack(c)}
     return b
   }
   function crack(c,n=1+gw('glove')){
     if(c.gone||c.safe>0)return;c.safe=.15;
     if(c.kind==='stone'){c.hp-=n;say(c.hp>0?'chip':'shatter',{x:c.x,y:c.y,r:c.r});if(c.hp<=0){c.gone=true;m.met.add('ballst');tally('stone');gain(6);coin(1,c.x,c.y)}}
     else if(c.kind==='curse'){c.gone=true;m.met.add('ballcurse');say('tamed',{x:c.x,y:c.y});gain(10);coin(2,c.x,c.y)}
     else if(c.ice){c.ice-=n;say(c.ice>0?'chip':'thaw',{x:c.x,y:c.y,r:c.r,t:c.t});if(c.ice<=0){c.ice=0;m.met.add('ballfrost');tally('free');gain(4)}}
     else if(c.bub)burst(c)
   }
   function burst(c){if(!c.bub)return;c.bub=false;say('bubble',{x:c.x,y:c.y,r:c.r});tally('free');gain(4)}
   function blast(b){
     b.gone=true;say('blast',{x:b.x,y:b.y});let n=0;for(const c of m.L){if(c===b||c.gone)continue;const dx=c.x-b.x,dy=c.y-b.y,d=hyp(dx,dy)||1;if(d-c.r>1.75)continue;if(c.kind!=='pet'||c.ice||c.bub)crack(c,9);else if(c.t<=3&&!c.mate){c.gone=true;n+=PTS[c.t]+1;say('puff',{x:c.x,y:c.y,t:c.t})}else{c.vx+=dx/d*7;c.vy+=dy/d*7+3}}gain(n);m.quiet=0}
   function wake(c){c.gone=true;say('wake',{x:c.x,y:c.y});const l=m.L.filter(b=>free(b)&&!b.gone).sort((a,b)=>hyp(a.x-c.x,a.y-c.y)-hyp(b.x-c.x,b.y-c.y)).slice(0,3);for(const b of l){b.ice=1;say('freeze',{x:b.x,y:b.y})}}
   // Whoever a star touches grows by one; a gift may hold nothing at all.
   function touch(b,c){
     if(b.gone||c.gone)return;
     if(b.kind==='star'){if(free(c)&&c.age>.12){b.gone=c.gone=true;m.met.add('ballstar');say('starry',{x:c.x,y:c.y});if(c.t<10)born(c.t+1,c.x,c.y,true);else crown(c.x,c.y)}else if(c.kind!=='star'&&c.kind!=='bomb'&&c.kind!=='gift'&&!free(c)&&!c.mate){b.gone=true;say('starry',{x:c.x,y:c.y});crack(c,9)}}
     else if(b.kind==='bomb'&&b.fuse==null){b.fuse=.42;m.met.add('ballbomb');say('fuse',{x:b.x,y:b.y})}
     else if(b.kind==='gift'&&b.fuse==null)b.fuse=.5
   }
   function open(b){
     const g=dice(),x=b.x,y=b.y;b.gone=true;m.met.add('ballgift');say('gift',{x,y});
     if(g<.22){say('empty',{x,y});ball('stone',x,y,0,{hp:1})}else if(g<.50){coin(6,x,y)}else if(g<.72){m.stars++;say('take',{what:'star',x,y})}else if(g<.88){m.bombs+=1;say('take',{what:'bomb',x,y})}else{m.shakes++;say('take',{what:'shake',x,y})}}
   function crown(x,y){m.met.add('ball10');say('crown',{x,y});gain(200);coin(20,x,y);for(const c of m.L)if(!c.gone&&hyp(c.x-x,c.y-y)<4.2){if(c.kind!=='pet'||c.ice||c.bub)crack(c,9);else if(c.t<=4){c.gone=true;say('puff',{x:c.x,y:c.y,t:c.t})}}}
   // `ask`: a card to choose; otherwise the gift is simply handed over.
   function gifts(ask){m.ask=ask;m.offers++;const l=Object.keys(BOONS).filter(k=>k!=='luck'&&!(k==='more'&&P.run)&&!((k==='gold'||k==='big')&&m.boons[k])),o=[];while(o.length<2){const k=l[Math.floor(dice()*l.length)];if(!o.includes(k))o.push(k)}o.push('luck');m.wish=o;m.wishT=.7}
   function choose(i,auto=false){
     let k=m.offer?.[i];if(!k)return;m.offer=null;let good=true,jack=false;if(k==='luck'){const g=dice();m.met.add('g-box-luck');if(g<.42-skill[2]*.02)good=false;else{jack=g>.72;k=['star','bomb','shake','high'][Math.floor(dice()*4)]}}
     if(good)for(let n=jack?2:1;n--;){m.boons[k]=(m.boons[k]||0)+1;if(k==='star')m.stars+=jack?2:3;if(k==='bomb')m.bombs+=2;if(k==='shake')m.shakes+=2;if(k==='high')m.line+=.35;if(k==='more')m.left+=8}
     say('boon',{key:k,good,jack,auto})}
   // ------------------------------------------------ circles that push and roll
   const soft=b=>b.bub?-.16:P.land===3&&!P.run?.86:1,bounce=tw==='bouncy'?.52:.12,hits=[];
   function step(h){
     const L=m.L,n=L.length,gx=Math.sin(m.tilt)*G+m.gust,gy=-Math.cos(m.tilt)*G;
     for(const b of L){
       if(b.r<b.R)b.r=Math.min(b.R,b.r+b.R*h*1.9);const s=soft(b);b.vx+=gx*h*(b.bub?.4:s);b.vy+=gy*h*s;if(b.bub){b.vx*=1-h*1.6;b.vy*=1-h*2.2;if(b.y+b.r>m.line-.9&&b.vy>0)b.vy*=.6}
       b.ox=b.vx;b.oy=b.vy;b.px=b.x;b.py=b.y;b.x+=b.vx*h;b.y+=b.vy*h;b.touch=0}
     // sorted from left to right, only neighbours are looked at
     for(let i=1;i<n;i++){const b=L[i];let j=i-1;while(j>=0&&L[j].x-L[j].r>b.x-b.r){L[j+1]=L[j];j--}L[j+1]=b}
     hits.length=0;
     for(let i=0;i<n;i++){const a=L[i];if(a.gone)continue;const edge=a.x+a.r;
       for(let j=i+1;j<n;j++){const b=L[j];if(b.x-b.r>edge+.03)break;if(b.gone)continue;const dx=b.x-a.x,dy=b.y-a.y,s=a.r+b.r,d2=dx*dx+dy*dy;if(d2>(s+.03)*(s+.03))continue;const d=Math.sqrt(d2)||1e-4;
         if(a.mate===b)continue;
         if(a.t===b.t&&free(a)&&free(b)&&a.age>.04&&b.age>.04){a.mate=b;b.mate=a;a.hug=b.hug=0;continue}
         if(d>=s)continue;const nx=dx/d,ny=dy/d,p=s-d,wa=1/a.r,wb=1/b.r,k=p/(wa+wb);a.x-=nx*k*wa;a.y-=ny*k*wa;b.x+=nx*k*wb;b.y+=ny*k*wb;hits.push(a,b,nx,ny,k)}}
     for(const b of L){if(b.gone)continue;if(b.x-b.r<-wall){const k=-wall+b.r-b.x;b.x+=k;hits.push(null,b,1,0,k*b.r)}else if(b.x+b.r>wall){const k=b.x+b.r-wall;b.x-=k;hits.push(null,b,-1,0,k*b.r)}if(b.y<b.r){const k=b.r-b.y;b.y+=k;hits.push(null,b,0,1,k*b.r)}}
     for(const b of L){b.vx=(b.x-b.px)/h;b.vy=(b.y-b.py)/h}
     // speeds after the push: no spring in it, but a grip that makes them roll
     for(let i=0;i<hits.length;i+=5){
       const a=hits[i],b=hits[i+1],nx=hits[i+2],ny=hits[i+3],k=hits[i+4],wa=a?1/a.r:0,wb=1/b.r,tx=-ny,ty=nx,ax=a?a.vx:0,ay=a?a.vy:0;
       const vn=(b.vx-ax)*nx+(b.vy-ay)*ny,was=(b.ox-(a?a.ox:0))*nx+(b.oy-(a?a.oy:0))*ny,to=was<-1.4?-was*bounce:0,pn=(to-vn)/(wa+wb);if(a){a.vx-=nx*pn*wa;a.vy-=ny*pn*wa}b.vx+=nx*pn*wb;b.vy+=ny*pn*wb;
       const vt=(b.vx-(a?a.vx:0))*tx+(b.vy-(a?a.vy:0))*ty-b.w*b.r-(a?a.w*a.r:0),pt=cl(-vt/(3*(wa+wb)),-.45*k/h,.45*k/h);b.vx+=tx*pt*wb;b.vy+=ty*pt*wb;b.w-=pt*wb*2/b.r;if(a){a.vx-=tx*pt*wa;a.vy-=ty*pt*wa;a.w-=pt*wa*2/a.r}
       b.touch=1;if(a)a.touch=1;
       if(was<-2.2){const f=-was,bf=b.fresh,af=a?.fresh;if(bf||af){const q=b.fresh?b:a;q.fresh=false;say('land',{x:q.x,y:q.y,v:f,t:q.t})}b.dent=Math.max(b.dent||0,cl(f/16,0,.8));if(a)a.dent=Math.max(a.dent||0,cl(f/16,0,.8));if(a?.bub&&bf&&!b.bub)burst(a);else if(b.bub&&af&&!a.bub)burst(b)}
       if(a){if(a.kind==='star'||a.kind==='bomb'||a.kind==='gift')touch(a,b);if(b.kind==='star'||b.kind==='bomb'||b.kind==='gift')touch(b,a)}
       else if(ny>.5&&(b.kind==='bomb'||b.kind==='gift')&&b.fuse==null)b.fuse=.45;
     }
     for(const b of L){b.w*=1-h*(b.touch?1.4:.2);b.a+=b.w*h;const v=hyp(b.vx,b.vy);if(v>26){b.vx*=26/v;b.vy*=26/v}}
   }
   function hugs(dt){
     for(const a of m.L.slice()){const b=a.mate;if(!b||a.gone||b.gone||a.id>b.id)continue;
       a.hug+=dt/.085;b.hug=a.hug;const x=(a.x+b.x)/2,y=(a.y+b.y)/2,k=Math.min(1,dt*14);for(const c of[a,b]){c.x+=(x-c.x)*k;c.y+=(y-c.y)*k;c.vx*=.8;c.vy*=.8}
       if(a.hug>=1){a.gone=b.gone=true;if(a.t<10)born(a.t+1,x,y);else crown(x,y)}}
     for(const b of m.L)if(b.mate?.gone&&!b.gone)b.mate=null
   }
   // ------------------------------------------------ a chief above the nest
   function chief(dt){
     const l=m.lord;if(!l||l.hp<=0)return;l.hit=Math.max(0,l.hit-dt);l.x+=(l.to-l.x)*Math.min(1,dt*2.2);
     if(l.act){if((l.at-=dt)<=0){const a=l.act;l.act='';deed(a)}return}
     if((l.t-=dt)>0||!m.drops)return;l.t=(l.angry?6.2:8.2)*(1-P.D*.12);l.to=(dice()-.5)*(wall*2-2.4);l.act=P.land===4?['curse','ice','stone','stone'][Math.floor(dice()*4)]:l.kind==='owl'?'stone':l.kind==='crab'?(dice()<.6?'bubble':'stone'):l.kind==='golem'?(dice()<.4?'slam':'stone'):dice()<.65?'ice':'stone';l.at=1.15;say('wind',{act:l.act})}
   function deed(a){
     const l=m.lord;say('throw',{act:a,x:l.x});
     if(a==='slam'){m.jolt=.55;kick(.8);return}
     if(a==='ice'||a==='bubble'){const n=l.angry?3:2,c=m.L.filter(b=>free(b)&&!b.gone&&b.t<8);for(let i=0;i<n&&c.length;i++){const b=c.splice(Math.floor(dice()*c.length),1)[0];if(a==='ice'){b.ice=1;say('freeze',{x:b.x,y:b.y})}else{b.bub=true;say('blown',{x:b.x,y:b.y})}}return}
     for(let i=0;i<(l.angry?2:1);i++)throwIn(a,cl(l.x+(i?1.1:0)*(l.x>0?-1:1),-wall+.6,wall-.6),a==='stone'&&P.land>1?2:1)}
   // ------------------------------------------------ time
   let rest=0;
   function tick(dt){
     if(dt<=0||m.offer)return;dt=Math.min(dt,.05);m.t+=dt;
     if(m.wishT>0&&(m.wishT-=dt)<=0&&!m.done){m.offer=m.wish;if(m.ask){say('offer');return}choose(0,true)}
     if(!m.done){m.wait-=dt;if(m.left<=0&&!m.now&&(m.stars>0||m.bombs>0))m.left=1;if(!m.next&&m.left>(m.now?1:0))m.next=draw();if(!m.now&&m.wait<=.16&&m.left>0){m.now=m.next;m.next=m.left>1?draw():null;aim(m.x);say('take_up')}if(m.now&&(m.stars>0||m.bombs>0)&&m.next?.kind==='pet')m.next=draw()}
     if((m.chainT-=dt)<=0)m.chain=0;m.jolt=Math.max(0,m.jolt-dt);
     // sand wind leans on the nest; in the clouds everything is a little lighter
     if(P.land===2&&!P.boss&&!P.run){if((m.gustT-=dt)<=0){m.gustT=9;m.blow=(dice()<.5?-1:1)*mix(5,9,P.D);m.blowT=2.2;say('gust',{d:Math.sign(m.blow)})}m.blowT=Math.max(0,(m.blowT||0)-dt);m.gust+=((m.blowT>0?m.blow:0)-m.gust)*Math.min(1,dt*3)}
     rest+=dt;const h=1/60/SUB;let n=0;while(rest>=h&&n<SUB*4){step(h);rest-=h;n++}
     for(const b of m.L){b.age+=dt;b.safe=Math.max(0,(b.safe||0)-dt);b.pop=Math.max(0,b.pop-dt*3.4);b.dent=Math.max(0,(b.dent||0)-dt*4.5);if(b.fuse!=null&&!b.gone&&(b.fuse-=dt)<=0){if(b.kind==='bomb')blast(b);else if(b.kind==='gift')open(b);else b.fuse=null}if(b.kind==='star'&&b.age>5&&!b.gone){b.gone=true;say('starry',{x:b.x,y:b.y})}}
     hugs(dt);chief(dt);
     // above the line for too long
     let worst=0;for(const b of m.L){if(b.gone||b.bub)continue;if(b.age>1.1&&b.y+b.r>m.line&&hyp(b.vx,b.vy)<3)b.over+=dt;else b.over=Math.max(0,b.over-dt*2.5);worst=Math.max(worst,b.over)}
     m.over=worst/m.limit;if(worst>.5&&Math.floor(worst*2.5)>Math.floor((worst-dt)*2.5))say('alarm',{k:worst/m.limit});
     if(worst>=m.limit&&!m.done){if(m.save>0){m.save--;say('saved');for(const b of m.L)if(b.y+b.r>m.line-1.6){if(b.kind==='pet'&&b.t>5)b.over=0;else b.gone=true,say('puff',{x:b.x,y:b.y,t:b.t})}}else{m.done={won:false,why:'full'};say('lost',{why:'full'})}}
     for(let i=m.L.length-1;i>=0;i--)if(m.L[i].gone)m.L.splice(i,1);
     if(m.done||P.run)return;
     if(m.want.every(w=>w.left<=0)){m.done={won:true};m.spare=Math.max(0,m.left);coin(Math.min(10,Math.round(m.spare*.5)),0,RIM);say('won');return}
     m.quiet+=dt;if(m.left<=0&&!m.now&&!m.stars&&!m.bombs&&m.quiet>.9){let v=0;for(const b of m.L)v=Math.max(v,hyp(b.vx,b.vy),b.mate?9:0,b.fuse!=null?9:0);if(v<.35||m.quiet>5){m.done={won:false,why:'none'};say('lost',{why:'none'})}}
   }
   // Where the friend in the hand would come to lie, and on whom.
   function fall(x,r,skip){let y=r,on=null;for(const b of m.L){if(b.gone||b===skip)continue;const dx=b.x-x,s=r+b.r;if(Math.abs(dx)>=s)continue;const q=b.y+Math.sqrt(s*s-dx*dx);if(q>y){y=q;on=b}}return {y,on}}
   const marks=()=>[m.done?.won?1:0,m.done?.won&&m.spare>=sparesOf(P)?1:0,m.done?.won&&(P.third==='chain'?m.best>=chainOf(P):P.third==='swift'?m.t<=swiftOf(P):m.top>=bigOf(P))?1:0];
   const part=()=>P.run?1:Math.min(.99,m.want.reduce((a,w)=>a+(w.k==='boss'?1-m.lord.hp/m.lord.max:1-w.left/w.n),0)/m.want.length);
   // ------------------------------------------------ how it lies at first
   {let x=-wall+.7,row=0;const l=P.start.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(dice()*(i+1));[l[i],l[j]]=[l[j],l[i]]}
     l.forEach((s,i)=>{const t=s.what==='ice'||s.what==='bubble'?i%4:0,b=s.what==='ice'||s.what==='bubble'?ball('pet',0,0,t):ball(s.what,0,0,0);b.x=x+(dice()-.5)*.3;b.y=.7+row*1.25;b.hp=s.hp;if(s.what==='ice'){b.ice=s.hp;b.hp=0}if(s.what==='bubble')b.bub=true;if(s.what==='curse')b.n=Math.round(mix(16,12,P.D));if((x+=1.5)>wall-.6){x=-wall+1.1+(dice()*.5);row++}});
     if(P.level>6||P.run)for(let i=0;i<(P.run?0:3+P.land);i++)ball('pet',(dice()-.5)*(wall*2-1.4),2.6+row*1.25+i*.9,(i*2+P.level)%4)}
   if(P.boss){m.lord={kind:LORD[P.land],hp:P.hp*(1+rise*.2),x:0,to:0,t:3.5,act:'',at:0,hit:0,angry:false};m.lord.max=m.lord.hp}
   return Object.assign(m,{aim,drop,swap,shake,choose,tick,fall,marks,rad,free,part,wallAt:wall})
 }
 // A robot with human thumbs: it looks for a place beside the same kind, else a low one.
 function pilot(m,err=.12,think=.45,max=420,dice=Math.random){
   let w=.4;for(let t=0;t<max&&!m.done;t+=1/60){
     if(m.offer){const i=m.offer.findIndex(k=>k!=='luck');m.choose(i<0?0:i);continue}m.tick(1/60);if((w-=1/60)>0||!m.now||m.wait>0)continue;
     const look=q=>{const r=m.rad(q);let best=null;for(let i=0;i<=28;i++){const x=(-m.wall+r+.02)+(m.wall-r-.02)*2*i/28,f=m.fall(x,r),on=f.on;let v=-f.y*1.15;
       if(on){if(q.kind==='star')v+=m.free(on)?on.t*2:3;else if(q.kind==='bomb')v+=on.kind!=='pet'||on.ice||on.bub?6:on.t<3?2:-3;else if(m.free(on)&&on.t===q.t){v+=11+q.t;for(const b of m.L)if((b.kind==='stone'||b.kind==='curse'||b.ice||b.bub)&&hyp(b.x-on.x,b.y-on.y)<b.r+on.r+.7)v+=2.5}else if(m.free(on))v-=Math.abs(on.t-q.t)*.45+(on.t<q.t?1.2:0);else v-=on.bub?-3:.6;
         for(const b of m.L)if(b!==on&&m.free(b)&&b.t===q.t&&hyp(b.x-x,b.y-f.y)<b.r+r+.35)v+=4}
       if(f.y+r>m.line)v-=14;if(v>(best?.v??-1e9))best={v,x}}return best},a=look(m.now),b=m.next?look(m.next):null;
     if(b&&b.v>a.v+4.5&&m.swap()){w=.15;continue}
     if(m.over>.35&&m.shakes>0&&m.jolt<=0){m.shake();w=.8;continue}
     m.aim(a.x+(dice()+dice()-1)*err*2);m.drop();w=think*(.6+dice()*.8)
   }return m}
 const sheets=()=>['pl-dream','pl-kit','pl-mobs','pl-bossa','pl-bossb','pl-snow','gate-folk','gate-big','gate-toys','pl-toys'];
 // ------------------------------------------------------------ on the screen
 const COL=['#ff5a5a','#ffd23a','#6ad86a','#ffa8c8','#ffb05a','#ff8a3a','#5ab8ff','#ffe6c8','#b8b8e8','#e0985a','#ffe27a'],SKY=[['#6ab8f4','#eaf8ff'],['#3ab0e0','#d8fbf6'],['#8a94e8','#ffe0b0'],['#4a4ab0','#e8c4ec'],['#3a2a68','#f0906a']],BALL={stone:'ballst',gift:'ballgift',bomb:'ballbomb',star:'ballstar',curse:'ballcurse'};
 const NEWS={1:'손가락을 밀고, 떼면 쏙!',2:'같은 친구끼리 닿으면 자라요!',3:'돌멩이 옆에서 합치면 와장창!',4:'오른쪽 공을 누르면 순서가 바뀌어요!',5:'얼음 옆에서 합치면 녹아요!',6:'꽉 차면 둥지를 흔들어요!',7:'잇따라 합치면 점수가 커져요!',10:'친구를 합쳐서 대장을 혼내요!',15:'비눗방울은 공으로 톡!',21:'바람이 불면 공이 밀려요!',31:'구름 위에선 천천히 떨어져요!',43:'뾰족이가 깨어나기 전에 합쳐요!'};
 function create(host){
   const {pen,level,skill}=host,{toy,text}=pen,m=model(level,HavenPlay.dice(host.seed??level*83+17),skill,false,host.opt||{}),P=m.plan,best0=host.opt?.best||0,fx=host.sparks(240),later=[],ONE=60;
   const V={u:44,ox:200,oy:420,wide:false},hand={x:0,lean:0,up:0,grow:0,pop:0},B={shake:[0,0,40,0],next:[0,0,40,0]};
   let t=0,W=390,H=800,msg=null,over=null,tip='',tipT=0,shown=0,hpBar=1,coinT=0,popT=0,finger=null,turn=0,helped=level<=2&&(level||best0<200)?1:0,gate=0,bested=false,glad=0,held=0,alarmT=0;
   const wait=(s,f)=>later.push([s,f]),shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec},told=new Set(),teachOnce=(k,s)=>{if(!told.has(k)&&level<25){told.add(k);teach(s,3.4)}};
   const landNow=()=>P.run?Math.floor(m.score/1000)%5:P.land;
   const me={m,P,light:host.light,fx,wall:m.wall,poor:()=>host.poor,landNow,day:()=>P.run?(m.score%1000)/1000*.7:m.part()*.85,HAND,LORD:HAND+1.35,hand,lordHit:()=>m.lord?m.lord.hit/.4:0,glad:false,spin:1,over:c=>{c.translate(V.ox,V.oy);c.scale(V.u/ONE,V.u/ONE)},line:guide};
   const nest=host.light&&globalThis.PlayBasket?PlayBasket.create(me):null,deep=()=>nest&&!nest.lost&&!!host.light,MID=4.2,CP=Math.cos(.20),at=(x,y)=>[x*ONE,-(y-MID)*CP*ONE];
   const ballPic=(c,n,x,y,r,o)=>toy(c,n,0,x,y,r/.325,o),picOf=q=>q.kind==='pet'?'ball'+q.t:BALL[q.kind];
   if(NEWS[level])teach(NEWS[level],6);else if(!level&&best0<200)teach('넘치지 않게 오래오래 합쳐요!',5);
   const word=(s,x,y,size=25,c='#fff',e='#7a3b12')=>{const [a,b]=at(cl(x,-m.wall+.7,m.wall-.7),y);fx.say(a,b,s,size*1.25,c,e)};
   const party=(n=6)=>{for(let k=0;k<n;k++)wait(k*.2,()=>fx.burst((Math.random()-.5)*W/V.u*.8*ONE,(Math.random()-.7)*H*.6/V.u*ONE,26,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60}))};
   const say=k=>P.run||k;
   function heard(){
     for(const e of m.events.splice(0)){
       const x=e.x??m.x,y=e.y??RIM,[a,b]=at(x,y),d=deep();
       switch(e.k){
         case 'drop':host.sound('swish',.45);host.buzz(6);hand.pop=1;helped=helped&&m.drops<2?1:0;break;
         case 'take_up':hand.grow=1;break;
         case 'land':{const k=cl(e.v/16,0,1);if(popT<=0){popT=.04;host.sound(e.t>4?'land':'step',.35+k*.5)}if(k>.45){if(d)nest.dust(a,b+R[e.t]*ONE*.8,ONE*(.24+R[e.t]*.32),'#ffffff',4+Math.round(k*3));host.buzz(8)}break}
         case 'merge':{const big=e.t>=5,c=Math.min(8,e.chain-1);host.sound('pop',Math.min(8,Math.floor(e.t*.6)+c));if(e.chain>1)host.sound('twinkle',.35+c*.08);if(big){host.sound('power',.5+e.t*.05);host.shake(3+e.t)}
           host.punch(.006+e.t*.0035+c*.003);host.buzz(10+e.t*4);if(d)nest.merge(a,b,e.t,e.chain);else{fx.impact(a,b,R[e.t]*ONE*1.1,{color:COL[e.t]});fx.burst(a,b,8+e.t*2,{kind:e.t%2?'heart':'star',color:[COL[e.t],'#fff'],speed:190,r:7})}
           if(e.chain>=2)word(e.chain+'번 잇따라!',x,y+R[e.t]+.2,20+Math.min(14,e.chain*3),e.chain>3?'#ffd84a':'#fff',e.chain>3?'#c03a5a':'#a04a10');else if(P.run||P.want.some(w=>w.k==='score'))word('+'+e.p,x,y+R[e.t]*.4,17+e.t*1.5,'#fff','#8a4a1a');
           if(m.lord&&m.lord.hp>0&&d)nest.fly(x,y,m.lord.x,me.LORD+.8,4+Math.min(6,e.t));glad=Math.max(glad,.25+e.t*.06);if(d)nest.cheer(.5+e.t*.1);break}
         case 'first':if(e.t>=5){wait(.12,()=>{host.sound('hello');host.sound('cheer',.7);shout(WHO[e.t]+' 등장!',COL[e.t]==='#ffe6c8'||COL[e.t]==='#b8b8e8'?'#8a7ad8':COL[e.t],'#fff')});host.slow(.16);host.punch(.03)}else host.sound('chirp',.6);break;
         case 'goal':host.sound('gift',.7);if(e.w)e.w.hit=1;if(!e.left){host.sound('twinkle');if(m.want.some(w=>w.left>0))word('됐다!',0,RIM-.6,30,'#ffe14a','#a04a10')}break;
         case 'hurt':wait(d?.26:0,()=>{host.sound('mallet',.6);host.shake(4+e.n);if(d&&m.lord)nest.ring(...at(m.lord.x,me.LORD+.8),ONE*1.3,'#ffe27a')});break;
         case 'angry':host.sound('roar');host.shake(12);shout('화가 났어요!','#ff4a3a');break;
         case 'beaten':host.sound('win');host.sound('hammer');host.flash(.7);host.shake(24);host.slow(.7);host.buzz(120);for(let k=0;k<7;k++)wait(.2+k*.12,()=>{host.sound('stone');if(d&&m.lord)nest.pop(...at(m.lord.x+(Math.random()-.5)*2.4,me.LORD+Math.random()*2),ONE*(.6+Math.random()*.6),k%2?'#ff7a2a':'#ffd03a',9)});shout('대장을 이겼다!','#ff8a1e');break;
         case 'chip':host.sound('knock',.7);if(d)nest.shards(a,b,e.r*20,'#cfd4e8',5);break;
         case 'shatter':host.sound('stone');host.shake(5);host.punch(.012);if(d){nest.shards(a,b,e.r*30,['#b8b4d0','#8a86a8','#e8e6f4'],11);nest.dust(a,b,ONE*.5,'#e8e4f4',7)}else fx.impact(a,b,34,{color:'#c8c4e0'});break;
         case 'thaw':host.sound('snip',.8);host.sound('twinkle',.6);if(d)nest.shards(a,b,e.r*30,['#bff0ff','#e8fbff','#7ad0ff'],11);else fx.impact(a,b,34,{color:'#a0e4ff'});word('녹았다!',x,y+.3,21,'#e8fbff','#2a6ab0');break;
         case 'bubble':host.sound('pop',7);host.sound('splash',.4);if(d)nest.ring(a,b,e.r*ONE*1.6,'#bff0ff');fx.burst(a,b,9,{color:['#bff0ff','#fff'],speed:200,r:5});break;
         case 'blown':host.sound('splash',.6);if(d)nest.ring(a,b,ONE,'#bff0ff');break;
         case 'freeze':host.sound('settle',.9);if(d)nest.shards(a,b,16,'#bff0ff',5);break;
         case 'fuse':host.sound('ignite',.6);break;
         case 'blast':host.sound('mallet');host.sound('stone');host.shake(16);host.flash(.35);host.punch(.04);host.slow(.12);host.buzz(60);if(d)nest.blast(a,b);else fx.impact(a,b,110,{color:'#ff8a2a'});word('펑!',x,y+.5,36,'#ffe14a','#c0300a');break;
         case 'puff':if(d)nest.puffs(a,b,R[e.t||0]*ONE,COL[e.t||0],6);else fx.burst(a,b,6,{color:['#fff',COL[e.t||0]],speed:140,r:6});host.sound('pop',3);break;
         case 'starry':host.sound('twinkle');host.sound('power',.6);if(d){nest.ring(a,b,ONE*1.5,'#ffe27a');for(let i=0;i<8;i++){const q=i/8*TAU;nest.form(1,a,b,9,'#ffd84a',{vx:Math.cos(q)*210,vy:Math.sin(q)*210,g:160})}}break;
         case 'gift':host.sound('gift');if(d)nest.pop(a,b,ONE*.7,'#c88aff',10);break;
         case 'empty':host.sound('invalid');word('꽝!',x,y+.6,30,'#e0c8ff','#4a2a7a');break;
         case 'take':host.sound('power');word({star:'별님!',bomb:'폭탄!',shake:'흔들기 +1'}[e.what],x,y+.6,25,'#ffe14a','#a04a10');break;
         case 'crown':host.sound('win');host.sound('cheer');host.flash(.6);host.shake(18);host.slow(.6);shout('드림 임금님 만세!','#ff9a1e');if(d)for(let i=0;i<4;i++)wait(i*.12,()=>nest.ring(a,b,ONE*(2+i),i%2?'#ff9ac8':'#ffe27a'));party(5);break;
         case 'joy':host.sound('bonus');word('별님이 와요!',0,RIM+.5,25,'#ffe14a','#a04a10');teachOnce('joy','별님은 누구하고나 짝이 돼요!');break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.jack)shout('대박!','#ffab1c');else if(e.auto)shout(BOONS[e.key][0]+'!','#ff8a2e');break;
         case 'coin':if(coinT<=0){coinT=.05;host.sound('collect',.6)}if(d)for(let i=0;i<Math.min(4,1+e.n/2);i++)nest.form(1,a+(Math.random()-.5)*30,b,8,'#ffd84a',{vy:-110-Math.random()*60,vx:(Math.random()-.5)*120,g:260});break;
         case 'swap':host.sound('tap');host.sound('swish',.4);hand.grow=.8;B.next[3]=1;break;
         case 'shake':host.sound('shuffle');host.sound('stone',.6);host.sound('boing');host.shake(20);host.buzz(80);B.shake[3]=1;if(d)for(let i=-3;i<4;i++)nest.dust(...at(i,.1),ONE*.5,'#fff0d0',4);break;
         case 'thrown':host.sound('swish');host.sound(e.what==='ice'?'settle':'knock',.6);if(e.what==='curse')teachOnce('curse',NEWS[43]);break;
         case 'wind':host.sound('clock',.6);break;
         case 'throw':host.sound('roar',.55);host.shake(e.act==='slam'?18:5);if(e.act==='slam'){host.sound('hammer');word('쿵!',e.x,RIM+.6,34,'#ffe0b0','#8a3a10')}break;
         case 'gust':host.sound('sweep');word('휘이잉~',0,RIM-1.4,27,'#e8f6ff','#2a5a9a');break;
         case 'ticktock':if(e.n<4&&e.n>0){host.sound('clock',.8);word(''+e.n,x,y+.5,30,'#ffd0e0','#a01a5a')}break;
         case 'wake':host.sound('roar',.8);host.flash(.2);host.shake(10);if(d)nest.pop(a,b,ONE*1.2,'#a04aff',12);word('앗, 깨어났다!',x,y+.6,24,'#ecd4ff','#5a1a8a');break;
         case 'tamed':host.sound('bonus');if(d)nest.pop(a,b,ONE*.8,'#d09aff',10);word('착해졌어요!',x,y+.5,22,'#fff','#7a3ac0');break;
         case 'alarm':host.sound('tap',.8);alarmT=.3;if(e.k>.5)host.buzz(20);if(e.k>.2)teachOnce('full','넘치기 전에 흔들어요!');break;
         case 'saved':host.sound('power');host.flash(.5);shout('날개가 지켰어요!','#ff7ab0');break;
         case 'won':host.sound('win');host.sound('cheer');glad=9;if(!P.boss)shout('소원 성공!','#ff9a1e');party();if(d)nest.cheer(4);break;
         case 'lost':host.sound('lose');host.flash(.3);host.shake(12);break
       }
     }
   }
   // ------------------------------------------------ where things are
   function lay(w,h){
     const wide=V.wide=w>h*1.02,lord=m.lord&&!m.lord.gone,tall=lord?14.6:12.1;
     if(wide){const base=h-Math.max(26,h*.055);V.u=Math.min(w/15,(base-54)/tall);V.ox=w/2;V.oy=base-(MID+.5)*CP*V.u;const r=Math.min(46,h*.12);B.shake=[r+30,h-r-26,r,B.shake[3]];B.next=[w-r-30,h-r-26,r,B.next[3]]}
     else{const base=h-Math.max(142,h*.172);V.u=Math.min(w/8.5,(base-162)/tall);V.ox=w/2;V.oy=base-MID*CP*V.u;const r=Math.min(41,w*.105),y=h-Math.max(84,h*.103);B.shake=[r+16,y,r,B.shake[3]];B.next=[w-r-16,y,r,B.next[3]]}
     return wide}
   function tick(dt,stick,w,h){
     W=w;H=h;lay(w,h);
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:k==='luck'})),i=>{m.choose(i);heard()},'둥지에 온 선물!');
     t+=dt;coinT-=dt;popT-=dt;alarmT=Math.max(0,alarmT-dt);tipT=Math.max(0,tipT-dt);glad=Math.max(0,glad-dt);if(msg&&(msg.t+=dt)>1.5)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);for(const b of[B.shake,B.next])b[3]=Math.max(0,b[3]-dt*4);
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();fx.tick(dt);nest?.tick(dt);
     if(held)m.aim(m.x+held*dt*(7+Math.min(5,(turn+=dt)*9)));m.tick(dt);heard();
     if(queued){
       if(m.done||m.offer||queued.ball!==m.now)queued=null;
       else if(m.wait<=0){m.aim(queued.x);queued=null;if(m.drop())heard()}
     }
     for(const q of m.want)q.hit=Math.max(0,(q.hit||0)-dt*2.4);
     // Dream glides after the finger and leans into the way
     const was=hand.x;hand.x+=(m.x-hand.x)*(1-Math.exp(-dt*26));const v=(hand.x-was)/Math.max(dt,.001);hand.lean+=(cl(v*.075,-1,1)-hand.lean)*(1-Math.exp(-dt*13));hand.grow=Math.max(0,hand.grow-dt*5);hand.pop=Math.max(0,hand.pop-dt*5);hand.up=Math.sin(hand.pop*Math.PI)*.16;
     me.glad=glad>.45;if(m.lord)hpBar+=(Math.max(0,m.lord.hp/m.lord.max)-hpBar)*Math.min(1,dt*9);
     if(P.run){const g=Math.floor(m.score/1000);if(g>gate){gate=g;host.sound('win');host.flash(.3);shout(g+'000점!','#ff8a1e');party(3)}if(best0>99&&!bested&&m.score>best0){bested=true;host.sound('win');host.flash(.4);shout('새 기록!','#ff5a9a')}}
     if(m.done&&!over){const miss=m.want.find(q=>q.left>0);over=P.run?{run:true,n:m.score,unit:'점',title:'차곡차곡 잘했어요!',pic:'nestq',won:false,met:[...m.met],coins:Math.round(m.coins),wait:1300}:m.done.won?{won:true,marks:m.marks(),coins:Math.round(m.coins),met:[...m.met],title:P.boss?'둥지를 지켰어요!':'포근한 둥지가 됐어요!',wait:1700}
       :{won:false,met:[...m.met],title:m.done.why==='full'?'둥지가 넘쳤어요':'공이 다 떨어졌어요',part:m.part(),line:m.done.why==='full'?'큰 친구를 구석에 모아 봐요!':miss?(miss.k==='make'?WHO[miss.t]+' '+miss.left+'마리만 더!':miss.k==='boss'?'잇따라 합치면 더 아파해요!':miss.k==='score'?miss.left+'점만 더!':(miss.k==='stone'?'돌멩이 ':'갇힌 친구 ')+miss.left+'개만 더!'):'',pic:miss?picGoal(miss):'nestq',wait:1200}}
   }
   const picGoal=w=>w.k==='make'?'ball'+w.t:w.k==='stone'?'ballst':w.k==='free'?(P.start.some(q=>q.what==='ice')?'ballfrost':'cloud'):w.k==='boss'?LORDPIC[P.land]:'star';
   // ------------------------------------------------ one finger: slide, let go
   const hitB=(b,x,y)=>hyp(x-b[0],y-b[1])<b[2]+9,worldX=x=>(x-V.ox)/V.u;
   // Buffer a release only for a ball that is already visible. A new
   // gesture, swap, gift or interruption cancels the buffered drop.
   let queued=null;
   function releaseBall(){
     queued=null;
     if(m.drop())heard();
     else if(m.now&&m.wait>0&&m.wait<=.15&&!m.done&&!m.offer)queued={ball:m.now,x:m.x}
   }
   const down=(x,y)=>{queued=null;if(m.done||m.offer)return;if(hitB(B.shake,x,y)){press('shake');finger=null;return}if(hitB(B.next,x,y)){press('swap');finger=null;return}finger=[x,y];m.aim(worldX(x))};
   const move=x=>{if(finger){finger[0]=x;m.aim(worldX(x))}},up=()=>{if(finger){finger=null;releaseBall()}};
   function press(k){queued=null;if(k==='swap'?m.swap():m.shake())heard();else{host.sound('invalid',.6);B[k==='swap'?'next':'shake'][3]=.5}}
   const KEY={arrowleft:-1,a:-1,arrowright:1,d:1};
   const key=(k,again)=>{if(k in KEY){queued=null;if(!again)turn=0;held=KEY[k];return true}if(again)return [' ','enter','arrowdown','s','z','shift','arrowup','w','x'].includes(k);if(k===' '||k==='enter'||k==='arrowdown'||k==='s'){releaseBall();return true}if(k==='z'||k==='shift'||k==='arrowup'||k==='w'){press('swap');return true}if(k==='x'){press('shake');return true}return false},keyup=k=>{if(KEY[k]===held)held=0};
   // Where the friend in the hand will come to lie, and the line that must stay free.
   function guide(c){
     const X=m.wall+.12,[x0,y0]=at(-X,m.line),[x1]=at(X,m.line),hot=m.over;c.lineCap='round';
     c.save();c.setLineDash([12,13]);c.lineDashOffset=-t*(10+hot*60);c.lineWidth=7;c.strokeStyle='rgba(90,40,40,'+(.20+hot*.3)+')';c.beginPath();c.moveTo(x0,y0+2);c.lineTo(x1,y0+2);c.stroke();c.lineWidth=4.5;c.strokeStyle=hot>.05?'rgba(255,'+Math.round(90-60*hot)+',80,'+(.75+.25*Math.sin(t*16))+')':'rgba(255,255,255,.72)';c.stroke();c.restore();
     if(hot>.08){const [x,y]=at(0,m.line+.62),r=22;c.fillStyle='rgba(70,20,40,.55)';c.beginPath();c.arc(x,y,r+5,0,TAU);c.fill();c.lineWidth=7;c.strokeStyle='#ff5a5a';c.beginPath();c.arc(x,y,r-2,-Math.PI/2,-Math.PI/2+TAU*(1-hot));c.stroke();text(c,''+Math.max(1,Math.ceil(m.limit*(1-hot))),x,y+1,27,'#fff','#a01a3a',.2)}
     if(!m.now||m.done||m.offer)return;const r=m.rad(m.now),f=m.fall(m.x,r),[px,py]=at(m.x,f.y),[,top]=at(m.x,HAND-r*2-.1),pair=f.on&&m.free(f.on)&&(m.now.kind==='star'||m.now.kind==='pet'&&f.on.t===m.now.t),col=m.now.kind==='pet'?COL[m.now.t]:m.now.kind==='bomb'?'#ff8a4a':'#ffe27a';
     for(let y=top+((t*46)%21),i=0;y<py-r*ONE*.9&&i<50;y+=21,i++){c.fillStyle='rgba(70,40,70,.34)';c.beginPath();c.arc(px,y,5.6,0,TAU);c.fill();c.fillStyle=pair?'#fff27a':'#ffffff';c.beginPath();c.arc(px,y,3.7,0,TAU);c.fill()}
     c.save();c.globalAlpha=.30;c.fillStyle=col;c.beginPath();c.arc(px,py,r*ONE,0,TAU);c.fill();c.globalAlpha=1;c.setLineDash([9,9]);c.lineWidth=6;c.strokeStyle='rgba(70,40,70,.35)';c.stroke();c.lineWidth=3.6;c.strokeStyle=pair?'#fff27a':'#ffffff';c.stroke();c.restore();
     if(pair)text(c,'♥',px,py,Math.max(20,r*ONE*.9),'#ff6a9a','#fff',.16);
     if(helped){const k=Math.sin(t*2.6),[hx,hy]=at(m.x,HAND+.35);c.lineWidth=7;c.strokeStyle='#ffffffe8';for(const s of[-1,1]){const x=hx+s*(66+Math.max(0,s*k)*16);c.beginPath();c.moveTo(x-s*11,hy-13);c.lineTo(x,hy);c.lineTo(x-s*11,hy+13);c.stroke()}}
   }
   // ------------------------------------------------ signs in front
   const disc=(c,b,on,a,z)=>{const [x,y,r,k]=b,s=1-k*.08;c.save();c.translate(x,y+k*3);c.scale(s,s);c.globalAlpha=on?1:.55;c.fillStyle='rgba(40,28,76,.32)';c.beginPath();c.arc(0,4,r,0,TAU);c.fill();c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,a);g.addColorStop(1,z);c.fillStyle=g;c.beginPath();c.arc(0,0,r-4.5,0,TAU);c.fill();c.fillStyle='#ffffff48';c.beginPath();c.ellipse(0,-r*.44,r*.56,r*.26,0,0,TAU);c.fill()};
   function front(c,w,h){
     const wide=V.wide,y0=wide?64:112;
     if(m.over>.05){const k=m.over,g=c.createRadialGradient(w/2,h*.5,Math.min(w,h)*.42,w/2,h*.5,Math.max(w,h)*.68);g.addColorStop(0,'rgba(255,40,60,0)');g.addColorStop(1,'rgba(255,40,60,'+(.34*k+.12*Math.sin(t*14)*k)+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
     // shake the nest
     {const b=B.shake,on=m.shakes>0&&!m.done,j=on&&m.over>.15?Math.sin(t*30)*.08:0;disc(c,b,on,'#ffc48a','#f07a3a');c.rotate(j);const r=b[2];toy(c,'nestq',0,0,r*.60,r*1.62);c.restore();count(c,b[0]+b[2]*.70,b[1]-b[2]*.70,m.shakes,on);if(on&&m.over>.15){const k=(t*1.6)%1;c.lineWidth=5;c.strokeStyle='rgba(255,255,255,'+(1-k)+')';c.beginPath();c.arc(b[0],b[1],b[2]+3+k*18,0,TAU);c.stroke()}}
     // who comes next; a tap changes the two about
     {const b=B.next,on=!!m.next&&!m.done;disc(c,b,on,'#a8e4ff','#4a9cf0');if(m.next)ballPic(c,picOf(m.next),0,m.next.t===0?3:2,b[2]*(m.next.kind==='pet'?.40+Math.min(5,m.next.t)*.035:.5));c.restore();
       const r=b[2]*.36,x=b[0]-b[2]*.72,y=b[1]-b[2]*.72;c.fillStyle='#fff';c.beginPath();c.arc(x,y,r+2,0,TAU);c.fill();c.fillStyle='#ff9a3a';c.beginPath();c.arc(x,y,r-.5,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=r*.24;c.lineCap=c.lineJoin='round';for(const s of[0,Math.PI]){c.save();c.translate(x,y);c.rotate(s+B.next[3]*Math.PI);c.beginPath();c.arc(0,0,r*.52,-2.7,-.55);c.moveTo(r*.50,-r*.66);c.lineTo(r*.46,-r*.24);c.lineTo(r*.06,-r*.26);c.stroke();c.restore()}}
     // the joy that calls a star
     {const x0=wide?w-B.next[2]*2-26-92:B.shake[0]+B.shake[2]+22,x1=wide?w-B.next[2]*2-42:B.next[0]-B.next[2]-22,y=wide?h-26:B.shake[1]-6,L=x1-x0,k=cl(m.joy,0,1);c.fillStyle='rgba(50,30,80,.42)';pen.round(c,x0,y-9,L,18,9);c.fill();c.fillStyle='#fffaf2';pen.round(c,x0+2.5,y-6.5,L-5,13,6.5);c.fill();const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'#ffd84a');g.addColorStop(1,'#ff8a6a');c.fillStyle=g;if(k>.04){pen.round(c,x0+4,y-4.5,Math.max(9,(L-8)*k),9,4.5);c.fill()}const s=12+Math.max(0,Math.sin(t*4))*(k>.8?2.5:0);ballPic(c,'ballstar',x0+6+(L-12)*k,y,s)}
     strip(c,w,h,wide);wishes(c,w,h,wide,y0);
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.1?1-(k-1.1)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.36);c.scale(s,s);text(c,msg.txt,0,0,Math.min(44,w*.105),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(18,w*.043);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,Y=wide?h-s*1.7:h-Math.max(150,h*.182)-s*.4;pen.round(c,w/2-q/2,Y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,Y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   const count=(c,x,y,n,on)=>{c.fillStyle='#fff';c.beginPath();c.arc(x,y,14.5,0,TAU);c.fill();c.fillStyle=on?'#ff5a7a':'#a8a0b4';c.beginPath();c.arc(x,y,12,0,TAU);c.fill();text(c,''+n,x,y+1,16,'#fff',null)};
   // small to big: eleven friends in a row
   function strip(c,w,h,wide){
     const n=11,now=m.now?.kind==='pet'?m.now.t:-1;if(wide){const x=26,y1=h*.76-B.shake[2]*.6,y0=74,s=Math.min(30,(y1-y0)/n);c.fillStyle='rgba(50,30,80,.34)';pen.round(c,x-17,y0-s*.6,34,s*n+s*.2,17);c.fill();for(let i=0;i<n;i++)ballPic(c,'ball'+i,x,y0+(n-1-i)*s+s*.1,s*.36*(i===now?1.16:1),{alpha:i<=Math.max(m.top,P.top)?1:.42})}
     else{const s=Math.min(33,(w-36)/n),x0=w/2-s*(n-1)/2,y=h-Math.max(22,h*.026);c.fillStyle='rgba(50,30,80,.34)';pen.round(c,x0-s*.72,y-s*.54,s*(n-1)+s*1.44,s*1.08,s*.54);c.fill();for(let i=0;i<n;i++)ballPic(c,'ball'+i,x0+i*s,y+1,s*.36*(i===now?1.18:1),{alpha:i<=Math.max(m.top,P.top)?1:.42})}
   }
   // the wishes of this nest
   function wishes(c,w,h,wide,y0){
     if(m.lord){const L=Math.min(260,w*.58),x=w/2-L/2+16,y=y0+4;c.fillStyle='rgba(50,30,70,.46)';pen.round(c,x-34,y-4,L+42,30,15);c.fill();c.fillStyle='#fff';pen.round(c,x,y+4,L,14,7);c.fill();const g=c.createLinearGradient(x,0,x+L,0);g.addColorStop(0,'#ff5a6a');g.addColorStop(1,'#ffb03a');c.fillStyle=g;if(hpBar>.02){pen.round(c,x+2,y+6,Math.max(10,(L-4)*hpBar),10,5);c.fill()}toy(c,LORDPIC[P.land],0,x-14,y+27,42);return}
     if(P.run)return;const l=m.want,bw=l.length>2?86:98,bh=36,gap=7;l.forEach((q,i)=>{const x=wide?w-bw-14:w/2+(i-(l.length-1)/2)*(bw+gap)-bw/2,y=wide?y0+i*(bh+gap):y0,done=q.left<=0,s=1+(q.hit||0)*.14;c.save();c.translate(x+bw/2,y+bh/2);c.scale(s,s);c.fillStyle='rgba(60,34,80,.30)';pen.round(c,-bw/2,-bh/2+3,bw,bh,bh/2);c.fill();c.fillStyle=done?'#d8f7c0':'#fffaf2';pen.round(c,-bw/2,-bh/2,bw,bh,bh/2);c.fill();
       const p=picGoal(q);if(p.startsWith('ball'))ballPic(c,p,-bw/2+20,1,13.5);else toy(c,p,0,-bw/2+20,14,30);if(done){c.strokeStyle='#4ab03a';c.lineWidth=6;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(6,1);c.lineTo(14,9);c.lineTo(29,-9);c.stroke()}else text(c,q.k==='score'?''+q.left:'×'+q.left,17,2,q.left>999?17:20,'#6a3b14',null);c.restore()})
   }
   // ------------------------------------------- without the graphics card
   function flat(c,w,h){
     const S=SKY[landNow()];let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,S[0]);g.addColorStop(1,S[1]);c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<6;i++){const s=.6+(i%3)*.4,x=((i*.618+t*.004*s)%1.2-.1)*w,y=h*(.10+.14*i);c.globalAlpha=.4;c.fillStyle='#fff';for(const [a,b,r] of[[-30,4,20],[0,-6,28],[32,4,19]]){c.beginPath();c.arc(x+a*s,y+b*s,r*s,0,TAU);c.fill()}}c.globalAlpha=1;
     c.save();me.over(c);const j=m.jolt>0?Math.sin(m.jolt*46)*7:0,[x0,y0]=at(-m.wall,RIM+.5),[x1,y1]=at(m.wall,0);c.fillStyle='#fff3d6e8';c.fillRect(x0+j,y0,x1-x0,y1-y0);c.fillStyle='#a8713c';pen.round(c,x0-26+j,y0,28,y1-y0+30,13);c.fill();pen.round(c,x1-2+j,y0,28,y1-y0+30,13);c.fill();pen.round(c,x0-26+j,y1-2,x1-x0+52,34,15);c.fill();c.strokeStyle='#d8a468';c.lineWidth=6;c.lineCap='round';for(let i=0;i<9;i++){const y=y0+20+i*(y1-y0)/9;for(const x of[x0-19,x1+5]){c.beginPath();c.moveTo(x+j,y);c.lineTo(x+13+j,y+15);c.stroke()}}
     for(const b of m.L){const [x,y]=at(b.x,b.y),r=b.r*ONE*(1+b.pop*.12);ballPic(c,b.kind==='pet'?'ball'+b.t:BALL[b.kind],x,y,r,{rot:-b.a});if(b.ice){c.fillStyle='rgba(190,240,255,.55)';c.beginPath();c.arc(x,y,r*1.12,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=b.ice>1?6:3;c.stroke()}if(b.bub){c.strokeStyle='#ffffffe0';c.lineWidth=4;c.beginPath();c.arc(x,y,r*1.22,0,TAU);c.stroke();c.fillStyle='#ffffff30';c.fill()}}
     const l=m.lord;if(l&&l.hp>0){const [x,y]=at(l.x,me.LORD);toy(c,LORDPIC[P.land],t*7,x,y,130,{wash:l.hit>0?'rgba(255,255,255,.5)':''})}
     if(m.now){const r=m.rad(m.now),[x,y]=at(hand.x,HAND-r);ballPic(c,picOf(m.now),x,y,r*ONE*(1-.35*hand.grow))}{const [x,y]=at(hand.x,HAND);pen.hero(c,x,y+4,74,{dx:hand.lean||.01,dy:0,act:me.glad?'cheer':'',t})}
     guide(c);fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;H=h;lay(w,h);if(deep()&&nest.draw(c,w,h,{u:V.u,ox:V.ox,oy:V.oy,dpr:host.dpr,poor:host.poor,dt:1/60})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {ready:()=>!deep()||nest.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&nest.ready?nest.mood:undefined},model:m,tick,draw,down,move,up,cancel:()=>{queued=finger=null;held=0},second:(x,y)=>{if(hitB(B.shake,x,y)){press('shake');return true}if(hitB(B.next,x,y)){press('swap');return true}return false},key,keyup,get over(){return over},spots:()=>({shake:B.shake.slice(),next:B.next.slice(),V:{...V}}),
     hud:()=>(P.run?'<span>'+pen.chip('star',1.35)+'<b>'+m.score+'</b></span>'+(best0?'<span>'+pen.chip('crown',1.3)+'<b>'+Math.max(best0,m.score)+'</b></span>':''):'<span>'+pen.chip('ballpile',1.5)+'<b'+(m.left<6?' class="low"':'')+'>'+Math.max(0,m.left+(m.now?0:0))+'</b></span>')+'<span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({LIT:true,WHO,LORD,LORDPIC,BOONS,R,plan,goals,sheets,model,pilot,create})
})();
