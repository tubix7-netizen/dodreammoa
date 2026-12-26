// 눈나라 모닥불: Dream keeps a fire alive in the snow. Wood feeds the fire, the
// fire melts a circle of spring into the winter, and every time it grows Dream
// picks a gift. Frozen friends thaw and take up jobs, a pot turns finds into
// soup, lamps and an ember cannon can be built, and snow grumps come for the
// flames. Five lands: the wood, the slippery lake, the dark valley, the windy
// cave and the grumps' castle, each with its chief on the tenth night.
// Dream's warmth is both health and fire: it ebbs in the snow, comes back by the
// fire, and embers fly by themselves at any grump near by.
globalThis.PlaySnow=(()=>{
 'use strict';
 const R=640,TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;
 const PALS=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
 const JOB={rabbit:'carry',puppy:'carry',bear:'chop',elephant:'chop',chick:'tend',fox:'throw',cat:'food',panda:'food'};
 const CARDS={
   twin:['불씨 하나 더','동시에 +1','g-icon-fan'],quick:['날쌘 불씨','+25% 빠르게','g-icon-bolt'],big:['왕불씨','힘 +40%','g-icon-ball'],
   axe:['반짝 도끼','패기 +30%','axe'],boots:['씽씽 장화','걸음 +12%','boots'],bag:['큰 가방','장작 +3','bag'],scarf:['포근 목도리','덜 추워요','scarf'],
   orbit:['빙글 불꽃','빙빙 돌아요','g-icon-star'],drum:['둥둥 북','물러가라!','drum'],soup:['꿀맛 수프','힘 두 배','soup'],crew:['영차영차','친구 +35%','rabbit-cheer'],glow:['환한 불빛','봄 +12%','lamp']
 };
 const FOES={imp:{hp:2,v:92,r:26,s:84},puff:{hp:3,v:60,r:28,s:92},bat:{hp:2,v:118,r:24,s:84},snowman:{hp:5,v:50,r:30,s:104},yeti:{hp:8,v:42,r:38,s:138}};
 const BOSS={bigman:{hp:60,v:34,s:250,moves:['slam','call','slam']},seal:{hp:78,v:46,s:235,moves:['charge','charge','rain']},owl:{hp:92,v:58,s:235,moves:['gust','charge','call']},golem:{hp:115,v:32,s:255,moves:['slam','rain','slam']},frost:{hp:140,v:38,s:265,moves:['rain','charge','call','slam','gust']}};
 const LAND=[
   {trees:['fir0','fir1'],foes:['imp','puff'],ground:['#f6fbff','#d9eafb'],ink:'#a9c8ea',night:[0,'150,176,240'],pillar:['rock','stump']},
   {trees:['birch','fir1'],foes:['imp','bat','snowman'],ground:['#f3fbff','#cfe8fb'],ink:'#8fc4ec',night:[0,'150,190,245'],pillar:['rock'],ice:6},
   {trees:['starfir','starfir','fir1'],foes:['bat','puff','imp','snowman'],ground:['#dfe6ff','#b1bdf0'],ink:'#8a97dd',night:[.52,'112,120,222'],pillar:['rock'],dark:1},
   {trees:['fir0','starfir'],foes:['snowman','bat','yeti','puff'],ground:['#f1eaff','#d0c0f4'],ink:'#ab95e0',night:[.10,'190,170,240'],pillar:['crystal','crystal','rock'],wind:1},
   {trees:['candyfir','fir1'],foes:['yeti','snowman','bat','imp','puff'],ground:['#edf2ff','#bccbf0'],ink:'#8fa5dc',night:[.14,'160,172,240'],pillar:['pillar','crystal'],ice:3,wind:1}
 ];
 const plan=level=>{const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1;return {land,k,boss:k===10,friends:Math.min(4,1+(k>2)+(k>5)+(land>1)),third:k===10?'warm':['soup','star','warm'][(level+land)%3]}};
 function goals(level){
   const p=plan(level);
   return [p.boss?{pic:['bigman','seal','owl','golem','frost'][p.land],t:'대장 물리치기'}:{pic:'camp2',t:'봄 불러오기'},{pic:'rabbit-cheer',t:'친구 '+p.friends+'명 구하기'},
     {soup:{pic:'soup',t:'수프 두 번 끓이기'},star:{pic:'star',t:'숨은 별 3개 찾기'},warm:{pic:'scarf',t:'한 번도 안 얼기'}}[p.third]]
 }

 // opt: the treasures carried along (play-gear.js), how much stronger the grumps
 // of this road are, and the twist of the night.
 function model(level,dice,skill=[0,0,0,0],opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const P=plan(level),L=LAND[P.land],hard=opt.hard??Math.pow((level-1)/49,.72);
   const m={level,plan:P,land:P.land,t:0,fire:0,top:P.boss?4:P.k<3&&!P.land?3:4,fed:0,fuel:62,events:[],done:null,offer:null,cards:{},
     me:{x:0,y:86,dx:0,dy:1,vx:0,vy:0,go:0,walk:0,warm:100,logs:0,food:0,chop:0,hit:0,hurt:0,faint:0,shot:.5},
     trees:[],logs:[],foods:[],pads:[],pals:[],foes:[],shots:[],balls:[],zones:[],stars:[],rocks:[],ice:[],boss:null,storm:0,stormIn:34-hard*8,gust:{x:0,y:0,t:0},
     soups:0,buff:0,froze:0,found:0,downs:0,met:new Set(),spring:0,drumT:4,spawnIn:P.k<2&&!P.land?16:9,tend:0};
   const say=(k,o)=>m.events.push({k,...o}),card=k=>m.cards[k]||0;
   m.need=()=>Math.round(((P.k<3&&!P.land?[4,7,9][m.fire]:[6,9,12,15][m.fire]||15)+hard*6+Math.min(8,rise*3))*(tw==='wood'?1.8:1));
   m.warm=()=>(118+m.fire*46+Math.min(1,m.fed/m.need())*30)*(1+card('glow')*.12)*(.8+.2*Math.min(1,m.fuel/40));
   m.cap=()=>5+skill[3]+card('bag')*3+(tw==='wood'?4:0);
   if(G.orbit)m.cards.orbit=1+gw('orbit');m.spare=gw('scarf');m.bloomIn=9;m.twist=tw;m.gear=G;
   m.lamps=()=>m.pads.filter(p=>p.kind==='lamp'&&p.done);
   m.cosy=(x,y)=>hyp(x,y)<m.warm()||m.lamps().some(p=>hyp(p.x-x,p.y-y)<105);
   const max=100;
   const free=(x,y,r,list)=>list.every(q=>hyp(q.x-x,q.y-y)>r+(q.r||30));
   // The land is dealt once: trees in groves, rocks, ice, friends far out.
   {
     const all=[];const put=(lo,hi,r,ok)=>{for(let i=0;i<60;i++){const a=dice()*TAU,d=lo+dice()*(hi-lo),x=Math.cos(a)*d,y=Math.sin(a)*d*.94;if((!ok||ok(x,y))&&free(x,y,r,all)){const q={x,y,r};all.push(q);return q}}return null};
     for(let i=0;i<P.friends;i++){const a=(i/P.friends)*TAU+dice()*1.1,d=250+dice()*170+hard*90,x=Math.cos(a)*d,y=Math.sin(a)*d*.94;all.push({x,y,r:62});m.pals.push({x,y,kind:PALS[(level*3+i+P.land)%8],thaw:0,free:false,t:dice()*9,dx:0,dy:1,walk:0,go:0,work:0,cold:0,load:0,food:0,at:null})}
     if(P.third==='star')for(let i=0;i<3;i++){const q=put(260,R-60,30);if(q)m.stars.push({x:q.x,y:q.y,got:false})}
     // The tent beside the fire; and no crown of a tree may hide the camp.
     m.rocks.push({x:-98,y:-92,kind:'tent',s:.92,flip:false});all.push({x:-98,y:-92,r:54});const open=(x,y)=>!(y>-20&&y<330&&Math.abs(x)<150);
     // Small jobs to build with wood.
     m.pads.push({kind:'pot',x:-104,y:34,need:4,have:0,at:1,done:false,cook:0,food:0});
     if(level>3)m.pads.push({kind:'cannon',x:104,y:-20,need:6,have:0,at:2,done:false,shot:0});
     const far=L.dark?4:level>1?2:0;for(let i=0;i<far;i++){const a=i/far*TAU+.6,d=290;m.pads.push({kind:'lamp',x:Math.cos(a)*d,y:Math.sin(a)*d,need:2,have:0,at:0,done:false})}
     for(const p of m.pads)all.push({x:p.x,y:p.y,r:42});
     for(let i=0;i<(L.ice||0);i++){const a=dice()*TAU,d=230+dice()*300;m.ice.push({x:Math.cos(a)*d,y:Math.sin(a)*d,rx:78+dice()*70,ry:44+dice()*34})}
     // Around the camp the land lies open, widest in the first stages.
     const calm=level<=10?300:level<=30?250:190;for(let i=0;i<30;i++){const near=i<7,q=put(near?calm:calm+50,near?calm+90:R-20,near?32:36,open);if(q)m.trees.push({x:q.x,y:q.y,kind:dice.pick(L.trees),hp:3,shake:0,down:0,flip:dice()<.5,s:.9+dice()*.22})}
     for(let i=0;i<10;i++){const q=put(240,R,34);if(q)m.rocks.push({x:q.x,y:q.y,kind:dice.pick(L.pillar),s:.9+dice()*.3,flip:dice()<.5})}
     for(let i=0;i<9;i++){const q=put(150,R-90,18);if(q)m.foods.push({x:q.x,y:q.y,kind:dice.pick(L.ice?['fish','berry','carrot']:['carrot','mushroom','berry']),t:0})}
   }
   const hurt=(n,x,y)=>{
     const me=m.me;if(me.hurt>0||me.faint>0||m.done)return;me.warm-=n;me.hurt=.9;const d=hyp(me.x-x,me.y-y)||1;me.vx+=(me.x-x)/d*260;me.vy+=(me.y-y)/d*260;say('hurt',{x:me.x,y:me.y})
   };
   const chill=n=>{m.fuel=Math.max(0,m.fuel-n);say('chill',{n})};
   function wound(f,n,x,y){
     f.hp-=n;f.ouch=.18;say('hit',{x:f.x,y:f.y,big:f.boss});
     if(!f.boss){const d=hyp(f.x-x,f.y-y)||1;f.x+=(f.x-x)/d*9;f.y+=(f.y-y)/d*9}
     if(f.hp<=0&&!f.gone){f.gone=true;m.downs++;say(f.boss?'fell':'down',{x:f.x,y:f.y,kind:f.kind});
       if(f.boss){m.boss=null;for(const q of m.foes)if(!q.boss&&!q.gone){q.gone=true;say('down',{x:q.x,y:q.y,kind:q.kind})}win()}
       else{if(f.log)m.logs.push({x:f.x,y:f.y,vx:0,vy:0,t:0});if(dice()<.3)m.foods.push({x:f.x,y:f.y,kind:'berry',t:0})}}
   }
   function win(){if(m.done)return;m.done={won:true};m.zones.length=m.balls.length=0;for(const f of m.foes)if(!f.gone){f.gone=true;say('down',{x:f.x,y:f.y,kind:f.kind})}say('spring',{})}
   function spawn(kind,near){
     const a=dice()*TAU,d=near||Math.min(R+30,m.warm()+300),f={kind,x:Math.cos(a)*d,y:Math.sin(a)*d*.94,...FOES[kind],t:dice()*9,ouch:0,wait:0,dx:0,mode:'come'};
     f.hp=f.full=Math.max(1,Math.round(f.hp*(1+hard*1.2)*(1+rise)*(tw==='giant'?2.3:tw==='crowd'?.4:1)));if(tw==='giant'){f.s*=1.34;f.r*=1.25;f.v*=.9}else if(tw==='crowd'){f.s*=.82;f.v*=1.08}m.foes.push(f);m.met.add(kind);say('foe',{kind,x:f.x,y:f.y});return f
   }
   function bring(){const kind=['bigman','seal','owl','golem','frost'][P.land],a=-Math.PI/2+(dice()-.5)*.8,q=BOSS[kind],hp=Math.round(q.hp*(1+hard*.5)*(1+rise*.45));
     m.boss={kind,boss:true,x:Math.cos(a)*(m.warm()+210),y:Math.sin(a)*(m.warm()+210),hp,full:hp,v:q.v,r:78,s:q.s,t:0,ouch:0,wait:2.2,dx:0,mode:'come',n:0,wind:0,blow:0,run:null};m.foes.push(m.boss);m.met.add(kind);say('boss',{kind})}
   function grow(){
     m.fed-=m.need();m.fed=Math.max(0,m.fed);m.fire++;m.fuel=Math.min(100,m.fuel+26);say('step',{fire:m.fire});
     if(m.fire>=m.top){if(P.boss)bring();else return win()}
     if(m.fire<=m.top){const deck=dice.mix(Object.keys(CARDS).filter(k=>card(k)<3&&(k!=='crew'||m.pals.some(p=>p.free))&&(k!=='soup'||level>1)&&(k!=='drum'||card(k)<2)));m.offer=deck.slice(0,3);
       // One night in five asks; on the others the fire itself hands something over.
       if(!(PlayLuck.holds(level)&&m.fire===2))m.choose(0,true)}
   }
   m.choose=(i,auto=false)=>{const k=m.offer?.[i];if(!k)return;m.cards[k]=card(k)+1;m.offer=null;say('card',{card:k,auto})};
   const feed=()=>{m.fuel=Math.min(100,m.fuel+7+hard*2);if(m.fire<m.top){m.fed++;if(m.fed>=m.need())grow()}};
   // The six tasks of a night: what a boss's blow lands on.
   function zone(o){m.zones.push({t:0,...o});say('warn',{x:o.x,y:o.y})}
   function strike(z){
     say('blow',z);
     const inZ=(x,y)=>z.shape==='line'?(()=>{const dx=Math.cos(z.a),dy=Math.sin(z.a),u=(x-z.x)*dx+(y-z.y)*dy,v=Math.abs(-(x-z.x)*dy+(y-z.y)*dx);return u>-30&&u<z.len+30&&v<z.r})():hyp((x-z.x),(y-z.y)*1.25)<z.r;
     if(inZ(m.me.x,m.me.y))hurt(z.n||22,z.x,z.y);
     for(const p of m.pals)if(p.free&&inZ(p.x,p.y)){p.cold=4;say('cold',{x:p.x,y:p.y})}
     if(inZ(0,0))chill(z.fuel||11)
   }
   function bossStep(f,dt){
     const me=m.me,q=BOSS[f.kind];f.wait-=dt;f.wind=Math.max(0,f.wind-dt);f.blow=Math.max(0,f.blow-dt);
     if(f.run){const u=Math.min(f.run.len,f.run.v*dt);f.x+=Math.cos(f.run.a)*u;f.y+=Math.sin(f.run.a)*u;f.run.len-=u;f.dx=Math.cos(f.run.a);if(hyp(me.x-f.x,me.y-f.y)<72)hurt(24,f.x,f.y);if(f.run.len<=0){f.run=null;f.wait=1.5}return}
     if(f.wind>0)return;
     const aim=f.n%3===2?{x:0,y:0}:me,dx=aim.x-f.x,dy=aim.y-f.y,d=hyp(dx,dy)||1;f.dx=dx;
     if(d>120){f.x+=dx/d*f.v*dt;f.y+=dy/d*f.v*dt}
     if(f.wait>0)return;
     const mv=q.moves[f.n++%q.moves.length],rage=f.hp<f.full*.45;
     if(mv==='slam'){f.wind=1.05;f.wait=3.1;zone({shape:'ring',x:f.x+cl(dx,-70,70),y:f.y+cl(dy,-60,60),r:118+hard*20,T:1.05,by:f});if(rage)zone({shape:'ring',x:me.x,y:me.y,r:74,T:1.45})}
     if(mv==='rain'){f.wind=.8;f.wait=3.4;const n=4+Math.round(hard*4)+(rage?2:0);for(let i=0;i<n;i++)zone({shape:'ring',x:me.x+(i?(dice()-.5)*330:0),y:me.y+(i?(dice()-.5)*280:0),r:52,T:1+i*.16,n:18,fuel:4,ice:1})}
     if(mv==='charge'){f.wind=1;f.wait=2.4;const a=Math.atan2(dy,dx),len=Math.min(430,d+140);zone({shape:'line',x:f.x,y:f.y,a,len,r:54,T:1,by:f,run:1,n:24})}
     if(mv==='gust'){f.wind=.9;f.wait=3.2;m.gust={x:dx/d*150,y:dy/d*150,t:2.1};say('gust',{});chill(4)}
     if(mv==='call'){f.wind=.8;f.wait=3.6;for(let i=0;i<2+(rage?1:0);i++)spawn(dice.pick(L.foes),hyp(f.x,f.y)*.9+60)}
   }
   function palStep(p,dt){
     const me=m.me;p.t+=dt;
     if(!p.free){
       if(m.cosy(p.x,p.y)||hyp(me.x-p.x,me.y-p.y)<78&&!me.faint){p.thaw+=dt/(m.cosy(p.x,p.y)?1.2:2);if(!p.rub){p.rub=1;say('rub',{x:p.x,y:p.y})}
         if(p.thaw>=1){p.free=true;p.glad=1.5;m.met.add(p.kind+'-cheer');say('thaw',{x:p.x,y:p.y,kind:p.kind})}}
       else p.rub=0;
       return
     }
     p.go=0;if(p.glad>0){p.glad-=dt;return}
     if(p.cold>0){p.cold-=dt*(m.cosy(p.x,p.y)?2.5:1);return}
     const v=(128+(m.buff>0?40:0))*(1+card('crew')*.35),job=JOB[p.kind],walk=(x,y,stop)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);if(d<=stop)return true;p.x+=dx/d*v*dt;p.y+=dy/d*v*dt;p.dx=dx/d;p.dy=dy/d;p.walk+=v*dt;p.go=1;return false};
     const pace=dt*(1+card('crew')*.35)*(m.buff>0?1.4:1),reach=m.warm()+190,idle=i=>walk(Math.cos(i*1.9+.6)*88,Math.sin(i*1.9+.6)*74,6);
     p.work=Math.max(0,p.work-dt);
     if(job==='chop'){
       if(p.at&&(p.at.hp<=0||p.at.down))p.at=null;
       if(!p.at&&m.logs.length<8)p.at=m.trees.filter(q=>q.hp>0&&!q.down&&hyp(q.x,q.y)<reach).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0]||null;
       if(!p.at)return void idle(m.pals.indexOf(p));
       if(walk(p.at.x+(p.x<p.at.x?-34:34),p.at.y+8,8)){p.dx=p.at.x-p.x;p.work=.3;p.hit=(p.hit||0)+pace;if(p.hit>1.5){p.hit=0;cut(p.at,p)}}
     }else if(job==='carry'){
       if(p.load>=3||p.load&&!m.logs.length){if(walk(0,0,48)){p.load--;feed();say('feed',{x:p.x,y:p.y,pal:1})}return}
       const q=m.logs.filter(l=>l.t>.5&&hyp(l.x,l.y)<reach+90).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];
       if(q){if(walk(q.x,q.y,18)){m.logs.splice(m.logs.indexOf(q),1);p.load++;say('pick',{x:p.x,y:p.y,pal:1})}}
       else{const t=m.trees.filter(q=>q.hp>0&&!q.down&&hyp(q.x,q.y)<reach).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];if(!t)return void idle(m.pals.indexOf(p));if(walk(t.x+(p.x<t.x?-32:32),t.y+8,8)){p.dx=t.x-p.x;p.work=.3;p.hit=(p.hit||0)+pace;if(p.hit>2.1){p.hit=0;cut(t,p)}}}
     }else if(job==='food'){
       const pot=m.pads.find(q=>q.kind==='pot');
       if(p.food){if(walk(pot.x,pot.y,44)){if(pot.done){p.food=0;pot.food++;say('drop',{x:pot.x,y:pot.y})}else p.work=.2}return}
       const q=m.foods.filter(l=>hyp(l.x,l.y)<reach+140).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];
       if(q&&pot.done){if(walk(q.x,q.y,18)){m.foods.splice(m.foods.indexOf(q),1);p.food=1;say('pick',{x:p.x,y:p.y,pal:1})}}
       else idle(m.pals.indexOf(p))
     }else if(job==='throw'){
       const q=m.foes.filter(f=>!f.gone).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];p.hit=(p.hit||0)+pace;
       if(!q||hyp(q.x,q.y)>reach+80)return void idle(m.pals.indexOf(p));
       if(walk(q.x*.55,q.y*.55,150)||hyp(q.x-p.x,q.y-p.y)<250){p.dx=q.x-p.x;p.dy=0;if(p.hit>.95){p.hit=0;p.work=.35;m.shots.push({x:p.x,y:p.y-34,tx:q,v:330,n:1.4*(1+card('crew')*.2),pal:1,t:0});say('throw',{x:p.x,y:p.y})}}
     }else{m.tending=true;if(walk(58,40,8)){p.dx=-1;p.work=.3}}
   }
   function cut(tree,by){
     tree.hp--;tree.shake=.35;say('chop',{x:tree.x,y:tree.y,me:by===m.me,last:tree.hp<=0});
     const n=(1+(tree.hp<=0?1+(by===m.me?gw('axe'):0):0))*(tw==='wood'?2:1);for(let i=0;i<n;i++){const a=dice()*TAU;m.logs.push({x:tree.x+Math.cos(a)*12,y:tree.y+8,vx:Math.cos(a)*70,vy:Math.abs(Math.sin(a))*50+18,t:0})}
     if(tree.hp<=0){tree.down=24-hard*4;tree.fall=.0001;tree.side=by.x<tree.x?1:-1}
   }
   m.step=(dt,stick)=>{
     m.t+=dt;const me=m.me;
     if(m.done){m.spring=Math.min(1,m.spring+dt/2.4);for(const p of m.pals)p.t+=dt;for(const s of m.trees)s.fall=s.fall?Math.min(1,s.fall+dt*2):s.fall;return}
     if(m.offer)return;
     m.buff=Math.max(0,m.buff-dt);
     // the storm comes and goes
     if(tw==='storm'){if(!m.storm&&m.t>5)say('storm',{});m.storm=m.t>5?9:0}
     else if(m.storm>0){m.storm-=dt;if(m.storm<=0){say('calm',{});m.stormIn=27-hard*7}}
     else if(level>1&&!m.boss&&(m.stormIn-=dt)<=0){m.storm=7.5+hard*3;say('storm',{})}
     if(L.wind&&m.gust.t<=0&&!m.boss&&dice()<dt*.075){const a=dice()*TAU;m.gust={x:Math.cos(a)*92,y:Math.sin(a)*92,t:2.4};say('gust',{})}
     m.gust.t=Math.max(0,m.gust.t-dt);
     m.tending=false;
     // Dream walks; on ice he glides
     const slip=!gw('boots')&&m.ice.some(i=>((me.x-i.x)/i.rx)**2+((me.y-i.y)/i.ry)**2<1),v=292*(1+skill[1]*.05)*(1+gv('boots'))*(1+card('boots')*.12)*(m.buff>0?1.15:1)*(1-.01*Math.min(12,me.logs));
     const want=me.faint>0?{x:0,y:0}:stick,k=Math.min(1,dt*(slip?2.6:hyp(stick.x,stick.y)>.1?30:24));me.slip=slip;
     me.vx+=(want.x*v*(slip?1.25:1)-me.vx)*k;me.vy+=(want.y*v*(slip?1.25:1)-me.vy)*k;
     const px=me.x,py=me.y,push=m.gust.t>0&&gw('boots')<2&&!m.cosy(me.x,me.y)?1:0;
     me.x+=(me.vx+m.gust.x*push)*dt;me.y+=(me.vy+m.gust.y*push)*dt;
     const far=hyp(me.x,me.y);if(far>R){me.x*=R/far;me.y*=R/far}
     const solid=(x,y,r)=>{const dx=me.x-x,dy=(me.y-y)*1.3,d=hyp(dx,dy);if(d<r&&d>.01){me.x=x+dx/d*r;me.y=y+dy/d*r/1.3}};
     solid(0,0,44);for(const t of m.trees)if(!t.down)solid(t.x,t.y,25);for(const r of m.rocks)solid(r.x,r.y,30);for(const p of m.pals)if(!p.free)solid(p.x,p.y,36);for(const p of m.pads)if(p.done&&p.kind!=='lamp')solid(p.x,p.y,30);
     const mv=hyp(want.x,want.y);me.go=mv>.12?1:0;if(me.go){me.dx=want.x/mv;me.dy=want.y/mv;me.walk+=hyp(me.x-px,me.y-py)}
     // warmth
     const cosy=m.cosy(me.x,me.y);me.cosy=cosy;me.hurt=Math.max(0,me.hurt-dt);
     if(me.faint>0){me.faint-=dt;if(me.faint<=0){me.x=0;me.y=80;me.warm=55;say('wake',{})}}
     else{
       const drain=(3.1+hard*2.6+Math.min(2.4,rise*.8))*(m.storm>0?tw==='storm'?1.45:1.9:1)*(1-card('scarf')*.22)*(1-gv('scarf'))/(1+skill[0]*.12)*(m.buff>0?.45:1);
       me.warm=cosy?Math.min(max,me.warm+34*dt):me.warm-drain*dt;
       if(me.warm<=0&&m.spare>0){m.spare--;me.warm=48;say('spare',{x:me.x,y:me.y})}
       if(me.warm<=0){me.warm=0;me.faint=2.2;m.froze++;for(let i=0;i<me.logs;i++)m.logs.push({x:me.x+(dice()-.5)*40,y:me.y+(dice()-.5)*30,vx:0,vy:0,t:0});me.logs=0;chill(8);say('faint',{x:me.x,y:me.y})}
     }
     if(me.faint<=0){
       // chop when standing by a tree
       let near=null,best=78;for(const t of m.trees)if(!t.down){const d=hyp(t.x-me.x,(t.y-me.y)*1.2);if(d<best){best=d;near=t}}
       me.tree=near;me.hit=Math.max(0,me.hit-dt);
       if(near&&!me.go&&me.logs<m.cap()){me.dx=(near.x-me.x)/(best||1);me.dy=(near.y-me.y)/(best||1);me.chop+=dt*(1+card('axe')*.3)*(1+gv('axe'))/.42;if(me.chop%1>=.6&&!me.cut){me.cut=1;cut(near,me)}if(me.chop>=1){me.chop-=1;me.cut=0}}
       else{me.chop=0;me.cut=0}
       for(let i=m.logs.length-1;i>=0&&me.logs<m.cap();i--){const l=m.logs[i];if(l.t>.32&&hyp(l.x-me.x,l.y-me.y)<66){m.logs.splice(i,1);me.logs++;say('pick',{x:l.x,y:l.y})}}
       for(let i=m.foods.length-1;i>=0;i--){const l=m.foods[i];if(me.food<6&&hyp(l.x-me.x,l.y-me.y)<44){m.foods.splice(i,1);me.food++;say('food',{x:l.x,y:l.y,kind:l.kind})}}
       for(const s of m.stars)if(!s.got&&hyp(s.x-me.x,s.y-me.y)<46){s.got=true;m.found++;m.met.add('star');say('star',{x:s.x,y:s.y})}
       // hand over what the back carries: the fire, the building spots
       me.give=(me.give||0)-dt;
       if(me.logs&&me.give<=0){
         if(hyp(me.x,me.y)<82){me.logs--;me.give=.07;feed();say('feed',{x:me.x,y:me.y})}
         else{const p=m.pads.find(p=>!p.done&&m.fire>=p.at&&hyp(p.x-me.x,p.y-me.y)<46);if(p){me.logs--;me.give=.09;p.have++;say('put',{x:p.x,y:p.y});if(p.have>=p.need){p.done=true;say('built',{x:p.x,y:p.y,kind:p.kind})}}}
       }
       const pot=m.pads.find(p=>p.kind==='pot');
       if(me.food&&pot.done&&hyp(pot.x-me.x,pot.y-me.y)<74&&me.give<=0){me.food--;me.give=.16;pot.food++;say('drop',{x:pot.x,y:pot.y})}
       // embers look for the nearest grump
       me.shot-=dt*(1+card('quick')*.25);
       if(me.shot<=0){
         const list=m.foes.filter(f=>!f.gone&&hyp(f.x-me.x,f.y-me.y)<(f.boss?300:235)).sort((a,b)=>hyp(a.x-me.x,a.y-me.y)-hyp(b.x-me.x,b.y-me.y));
         if(list.length){me.shot=.62;const n=1+card('twin')+gw('ember');for(let i=0;i<n;i++)m.shots.push({x:me.x,y:me.y-62,tx:list[i%list.length],v:370,n:(1+skill[2]*.15)*(1+gv('ember'))*(1+card('big')*.4),big:card('big'),t:0,off:(i-(n-1)/2)*.5});if(!cosy)me.warm=Math.max(1,me.warm-.4);say('shot',{x:me.x,y:me.y-62})}
       }
       if(card('orbit'))for(const f of m.foes)if(!f.gone){f.spun=(f.spun||0)-dt;const n=card('orbit')+1;for(let i=0;i<n;i++){const a=m.t*3.4+i/n*TAU;if(f.spun<=0&&hyp(me.x+Math.cos(a)*78-f.x,me.y-24+Math.sin(a)*58-f.y+20)<f.r+14){f.spun=.45;wound(f,1.2*(1+gv('orbit')),me.x,me.y)}}}
       if(card('drum')&&(m.drumT-=dt)<=0){m.drumT=5.4-card('drum');say('drum',{x:me.x,y:me.y});for(const f of m.foes)if(!f.gone&&hyp(f.x-me.x,f.y-me.y)<190){const d=hyp(f.x-me.x,f.y-me.y)||1;if(!f.boss){f.x+=(f.x-me.x)/d*80;f.y+=(f.y-me.y)/d*80}wound(f,1.5,me.x,me.y)}}
     }
     // The flower of spring: every now and then a warm wind blows out of the fire.
     if(G.bloom&&(m.bloomIn-=dt)<=0){
       const r=m.warm()+70,n=3*(1+gv('bloom'));m.bloomIn=11;say('bloom',{r});
       for(const f of m.foes)if(!f.gone&&hyp(f.x,f.y)<r){const d=hyp(f.x,f.y)||1;if(!f.boss){f.x+=f.x/d*90;f.y+=f.y/d*90}wound(f,n,0,0)}
       if(gw('bloom'))m.fuel=Math.min(100,m.fuel+5);if(gw('bloom')>1&&me.faint<=0)me.warm=Math.min(max,me.warm+30)
     }
     for(const l of m.logs){l.t+=dt;l.x+=l.vx*dt;l.y+=l.vy*dt;l.vx*=1-Math.min(1,dt*6);l.vy*=1-Math.min(1,dt*6)}
     for(const t of m.trees){t.shake=Math.max(0,t.shake-dt);if(t.down>0){t.fall=Math.min(1,t.fall+dt*1.7);t.down-=dt;if(t.down<=0){t.down=0;t.hp=3;t.fall=0;t.born=.6}}else if(t.born>0)t.born-=dt}
     if(m.foods.length<6&&dice()<dt*.16){const a=dice()*TAU,d=170+dice()*330;m.foods.push({x:Math.cos(a)*d,y:Math.sin(a)*d,kind:dice.pick(L.ice?['fish','berry']:['carrot','mushroom','berry']),t:0})}
     for(const p of m.pads){
       if(p.kind==='pot'&&p.done){if(p.cook>0){p.cook-=dt*(m.pals.some(q=>q.free&&q.kind==='panda')?1.6:1);if(p.cook<=0){m.soups++;m.buff=16+card('soup')*9;me.warm=max;m.fuel=Math.min(100,m.fuel+8*(1+card('soup')));m.met.add('soup');for(const q of m.pals)if(q.free){q.cold=0;q.glad=1.3}say('soup',{x:p.x,y:p.y})}}else if(p.food>=3){p.food-=3;p.cook=2.6;say('cook',{x:p.x,y:p.y})}}
       if(p.kind==='cannon'&&p.done&&(p.shot-=dt)<=0){const f=m.foes.filter(f=>!f.gone&&hyp(f.x-p.x,f.y-p.y)<370).sort((a,b)=>hyp(a.x,a.y)-hyp(b.x,b.y))[0];if(f){p.shot=1.25;p.dx=f.x-p.x;m.shots.push({x:p.x+Math.sign(p.dx)*26,y:p.y-46,tx:f,v:430,n:2.2+hard,big:2,t:0});say('cannon',{x:p.x,y:p.y})}}
     }
     for(const p of m.pals)palStep(p,dt);
     // shots
     for(let i=m.shots.length-1;i>=0;i--){
       const s=m.shots[i],f=s.tx;s.t+=dt;if(!f||f.gone||s.t>2){m.shots.splice(i,1);continue}
       const dx=f.x-s.x,dy=f.y-f.s*.32-s.y,d=hyp(dx,dy)||1,a=Math.atan2(dy,dx)+(s.off||0)*Math.max(0,1-s.t*3.2)*2.2;
       s.x+=Math.cos(a)*s.v*dt;s.y+=Math.sin(a)*s.v*dt;s.a=a;
       if(d<Math.max(20,f.r*.8)){m.shots.splice(i,1);wound(f,s.n,s.x,s.y+20);say('pop',{x:s.x,y:s.y,big:s.big})}
     }
     for(let i=m.balls.length-1;i>=0;i--){const b=m.balls[i];b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(hyp(b.x-me.x,b.y-me.y)<30){hurt(13,b.x,b.y);m.balls.splice(i,1);say('snowhit',{x:b.x,y:b.y})}else if(b.t>2.2||hyp(b.x,b.y)<34){m.balls.splice(i,1);if(b.t<=2.2)chill(3);say('snowhit',{x:b.x,y:b.y})}}
     // grumps
     m.spawnIn-=dt;
     if(m.spawnIn<=0){
       const alive=m.foes.filter(f=>!f.gone).length,room=(m.boss?4:5+Math.round(hard*8))+(tw==='crowd'?6:tw==='giant'?-2:0)-alive;m.spawnIn=(m.boss?9:9.5-hard*4.8)*(m.storm>0&&tw!=='storm'?.7:1)*(tw==='crowd'?.6:1);
       const n=Math.min(room,1+(dice()<.3+hard)+(m.fire>1&&dice()<.4+hard?1:0)),list=L.foes.slice(0,level<4?1:level<7?2:9);for(let i=0;i<n;i++)spawn(dice.pick(list))
     }
     for(const f of m.foes){
       if(f.gone)continue;f.t+=dt;f.ouch=Math.max(0,f.ouch-dt);if(f.boss){bossStep(f,dt);continue}
       f.wait-=dt;const d0=hyp(f.x,f.y)||1,dx=me.x-f.x,dy=me.y-f.y,dm=hyp(dx,dy)||1;
       let tx=0,ty=0,stop=0,v=f.v*(1+hard*.25);
       if(f.kind==='bat'){tx=me.x;ty=me.y;v*=me.faint>0?.2:f.wait>0?-.6:1}
       else if(f.kind==='snowman'){tx=me.x*.6;ty=me.y*.6;stop=190;if(f.wait<=0&&dm<330){f.wait=2.7-hard*.7;f.act=.4;m.balls.push({x:f.x,y:f.y-20,vx:dx/dm*185,vy:dy/dm*185,t:0});say('toss',{x:f.x,y:f.y})}}
       else if(f.kind==='puff'){stop=104;if(d0<112){if(f.wait<=0){f.wait=1.5;f.act=.7;chill(1.7+hard*.6);say('puff',{x:f.x,y:f.y,a:Math.atan2(-f.y,-f.x)})}}}
       else if(f.kind==='yeti'){stop=88;if(d0<96&&f.wait<=0){f.wait=2.4;f.act=.5;chill(4+hard);say('thump',{x:f.x,y:f.y})}}
       else if(f.mode==='flee'){tx=f.x*9;ty=f.y*9;if(d0>R+20){f.gone=true;continue}}
       else if(d0<58){f.mode='flee';f.log=1;chill(4+hard*2);say('steal',{x:f.x,y:f.y})}
       f.act=Math.max(0,(f.act||0)-dt);
       const ax=tx-f.x,ay=ty-f.y,ad=hyp(ax,ay)||1;if(ad>stop){f.x+=ax/ad*v*dt;f.y+=ay/ad*v*dt}f.dx=stop&&ad<=stop?-f.x:ax*Math.sign(v||1);
       if(dm<f.r+20&&me.faint<=0&&me.hurt<=0){hurt(f.kind==='yeti'?20:12,f.x,f.y);if(f.kind==='bat')f.wait=1.3}
     }
     for(let i=0;i<m.foes.length;i++)for(let j=i+1;j<m.foes.length;j++){const a=m.foes[i],b=m.foes[j],dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy),w=(a.r+b.r)*.7;if(d<w&&d>.01){const q=(w-d)/2*Math.min(1,dt*8);if(!a.boss){a.x-=dx/d*q;a.y-=dy/d*q}if(!b.boss){b.x+=dx/d*q;b.y+=dy/d*q}}}
     m.foes=m.foes.filter(f=>!f.gone);
     for(let i=m.zones.length-1;i>=0;i--){const z=m.zones[i];z.t+=dt;if(z.t>=z.T){m.zones.splice(i,1);if(z.by?.gone)continue;if(z.by){z.by.blow=.45;if(z.run)z.by.run={a:z.a,len:z.len,v:620}}strike(z)}}
     // from its second step the fire spits an ember of its own now and then
     if(m.fire>1&&(m.spit=(m.spit||0)-dt)<=0){const f=m.foes.filter(f=>hyp(f.x,f.y)<m.warm()+60).sort((a,b)=>hyp(a.x,a.y)-hyp(b.x,b.y))[0];if(f){m.spit=1.7-m.fire*.12;m.shots.push({x:0,y:-50,tx:f,v:360,n:1+m.fire*.35+hard,big:1,t:0});say('spit',{x:0,y:-50})}}
     m.fuel-=(1.05+hard*.62+Math.min(.6,rise*.18)+(m.storm>0?tw==='storm'?.35:.7:0))*(m.tending?.68:1)*dt;
     if(m.fuel<=0&&!m.done){m.fuel=0;m.done={won:false};say('out',{})}
   };
   // How far a night came, for what a lost one leaves behind.
   m.part=()=>Math.min(1,(m.fire+Math.min(1,m.fed/m.need()))/(m.top+(P.boss?1:0))+(m.boss?.2*(1-m.boss.hp/m.boss.full):0));
   m.marks=()=>[1,m.pals.every(p=>p.free)?1:0,P.third==='soup'?+(m.soups>=2):P.third==='star'?+(m.found>=3):+(m.froze===0)];
   return m
 }

 // A plain player, for the tests and for quiet corners: chops, feeds, thaws.
 function pilot(m){
   const me=m.me,to=(x,y,stop=6)=>{const dx=x-me.x,dy=y-me.y,d=hyp(dx,dy);return d<stop?{x:0,y:0}:{x:dx/d,y:dy/d}};
   for(const z of m.zones){const d=hyp(z.x-me.x,z.y-me.y);if(z.shape==='ring'&&d<z.r+24)return to(me.x*2-z.x+.1,me.y*2-z.y,0);if(z.shape==='line'){const nx=-Math.sin(z.a),ny=Math.cos(z.a),v=(me.x-z.x)*nx+(me.y-z.y)*ny;if(Math.abs(v)<z.r+22)return {x:nx*(v<0?-1:1),y:ny*(v<0?-1:1)}}}
   if(me.warm<44||me.home&&me.warm<88){me.home=1;return to(0,60,20)}me.home=0;
   if(me.logs>=m.cap()||m.fuel<34&&me.logs>=2||me.back&&me.logs){me.back=me.logs>0;
     const p=m.pads.find(p=>!p.done&&m.fire>=p.at&&p.kind!=='lamp');if(p&&m.fuel>45)return to(p.x,p.y,24);return to(0,0,70)}
   const pot=m.pads[0];if(pot.done&&me.food>=3)return to(pot.x,pot.y,60);
   if(m.boss&&m.fuel>40){const b=m.boss,d=hyp(b.x-me.x,b.y-me.y);if(d>230)return to(b.x,b.y);if(d<165)return to(me.x*2-b.x,me.y*2-b.y)}
   const ice=m.pals.filter(p=>!p.free&&hyp(p.x,p.y)<m.warm()+360).sort((a,b)=>hyp(a.x-me.x,a.y-me.y)-hyp(b.x-me.x,b.y-me.y))[0];
   if(ice&&me.warm>70&&m.fuel>45)me.save=ice;if(me.save&&!me.save.free&&me.warm>40&&m.fuel>30)return to(me.save.x,me.save.y,64);
   const s=m.stars.filter(s=>!s.got).sort((a,b)=>hyp(a.x-me.x,a.y-me.y)-hyp(b.x-me.x,b.y-me.y))[0];if(s&&me.warm>75&&m.fuel>50&&m.fire>1)return to(s.x,s.y,0);
   const f=m.foods.filter(f=>hyp(f.x-me.x,f.y-me.y)<110)[0];if(f&&me.food<6)return to(f.x,f.y,0);
   const w=m.trees.filter(t=>!t.down).sort((a,b)=>hyp(a.x-me.x,a.y-me.y)+hyp(a.x,a.y)*.4-hyp(b.x-me.x,b.y-me.y)-hyp(b.x,b.y)*.4)[0];
   if(!w)return to(0,70,20);if(hyp(w.x-me.x,(w.y-me.y)*1.2)<70)return {x:0,y:0};return to(w.x,w.y,0)
 }

 const sheets=level=>{const p=plan(level);return ['pl-dream','pl-pals','pl-crew','pl-mobs','pl-snow','pl-kit','tex-snow','tex-grass',...(p.boss?['pl-bossa']:[])]};

 // Tap-to-walk uses the same snowfield and solid feet as the joystick.
 // Plan only on a tap or a blocked path. The normal movement simulation
 // still controls speed, slipping, gusts, collision and chopping.
 function trail(m,goal){
   const blocks=[{x:0,y:0,r:44}];
   const add=(q,r)=>blocks.push({x:q.x,y:q.y,r});
   for(const q of m.trees)if(!q.down)add(q,25);
   for(const q of m.rocks)add(q,30);
   for(const q of m.pals)if(!q.free)add(q,36);
   for(const q of m.pads)if(q.done&&q.kind!=='lamp')add(q,30);
   const free=(x,y)=>{
     if(x*x+y*y>R*R)return false;
     for(const b of blocks){
       const dx=x-b.x,dy=(y-b.y)*1.3;
       if(dx*dx+dy*dy<(b.r+5)**2)return false
     }
     return true
   };
   const clear=(a,b)=>{
     const n=Math.ceil(hyp(a.x-b.x,a.y-b.y)/10);
     for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
     return true
   };
   const me=m.me,dist=hyp(me.x-goal.x,me.y-goal.y);
   if(dist<=goal.stop)return [];
   const end={x:goal.x+(me.x-goal.x)*goal.stop/dist,y:goal.y+(me.y-goal.y)*goal.stop/dist};
   if(free(end.x,end.y)&&clear(me,end))return [end];
   // An 81 by 81 grid keeps this bounded, including a tap behind a tent.
   // At most one visit per cell, with a safe nearby fallback for a rock.
   const size=16,n=R*2/size+1,N=n*n,previous=new Int16Array(N).fill(-1);
   const q=new Int16Array(N),cell=i=>({x:(i%n)*size-R,y:Math.floor(i/n)*size-R});
   const start=Math.round((me.x+R)/size)+n*Math.round((me.y+R)/size);
   let head=0,tail=1,best=start,closest=dist;
   previous[start]=start;q[0]=start;
   while(head<tail){
     const at=q[head++],p=cell(at),d=hyp(p.x-goal.x,p.y-goal.y);
     if(d<closest){best=at;closest=d;if(d<=goal.stop+5)break}
     for(const offset of [1,-1,n,-n,n+1,n-1,1-n,-1-n]){
       const next=at+offset;
       if(previous[next]!==-1||Math.abs(next%n-at%n)>1)continue;
       const b=cell(next);previous[next]=-2;
       if(!free(b.x,b.y))continue;
       previous[next]=at;q[tail++]=next
     }
   }
   const path=[];
   for(let k=best;k!==start;k=previous[k])path.push(cell(k));
   const way=[];let a=me;
   for(let i=path.length-1;i>=0;){
     let j=0;while(j<i&&!clear(a,path[j]))j++;
     a=path[j];way.push(a);i=j-1
   }
   return way
 }
 // ------------------------------------------------------------- the picture
 function create(host){
   const {pen,level,skill}=host,P=plan(level),L=LAND[P.land],dice=HavenPlay.dice(host.seed??level*31+7),m=model(level,dice,skill,host.opt),fx=host.sparks(260),{toy,light,lit,TAU:T}=pen,wob=HavenPlay.dice(level+900);
   const {spot,lay,stamp,jelly}=pen;
   const falling=[],late=[];let smackT=-9,hitT=-9,logT=-9,fedT=-9,stirT=-9,turned=0;const bumped=new Map(),wobble=(q,amp)=>{const at=bumped.get(q);if(at==null)return 0;const j=jelly(t-at,amp);if(t-at>.7)bumped.delete(q);return j};
   let W=1,H=1,K=1,cx=0,cy=0,t=0,tile=null,dark=null,over=null,smooth=m.warm(),cheer=0,msg=null,tipT=0,puffT=0,glow=0;
   const flowers=Array.from({length:150},()=>{const a=wob()*T,d=60+Math.sqrt(wob())*(R+30);return {x:Math.cos(a)*d,y:Math.sin(a)*d*.94,k:Math.floor(wob()*4),s:.8+wob()*.5,h:0,d}}),tufts=Array.from({length:90},()=>{const a=wob()*T,d=Math.sqrt(wob())*(R+120);return {x:Math.cos(a)*d,y:Math.sin(a)*d,r:16+wob()*42,k:wob()}}),prints=[],spins=[];
   // Small things that peep out of the snow: twigs, grass, stones. Never bright: only what can
   // be picked up may shine out of the snow.
   const litter=Array.from({length:210},(_,i)=>{const a=wob()*T,d=70+Math.sqrt(wob())*(R+90);return {x:Math.cos(a)*d,y:Math.sin(a)*d*.94,k:[0,1,5,3,4,1,6][i%7],s:.8+wob()*.5}}),gear=Array.from({length:4},(_,i)=>{const a=wob()*T,d=250+wob()*330;return {x:Math.cos(a)*d,y:Math.sin(a)*d*.94,k:'sled',f:wob()<.5}}).filter(q=>[...m.trees,...m.rocks,...m.pads,...m.pals].every(p=>hyp(p.x-q.x,p.y-q.y)>66)&&m.ice.every(p=>hyp(p.x-q.x,p.y-q.y)>150));
   const flakes=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),v:.05+Math.random()*.11,r:1+Math.random()*2.6}));
   // In three dimensions (play-frost.js), if this device can.
   const war=host.light&&globalThis.PlayFrost?PlayFrost.create({m,P,R,light:host.light,fx,FONT:pen.FONT,pen,flowers,wobble:(q,a)=>wobble(q,a),cheer:()=>cheer,glow:()=>glow,reach:()=>smooth,jump:()=>jelly(t-fedT,.2),job:k=>JOB[k],calm:()=>host.calm()}):null,deep=()=>war&&!war.lost&&!!host.light;let waited=0;
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line};
   const pop=(x,y,n,{colors=['#ffd84a','#ff9ac0','#fff','#8fd8ff'],v=230,...o}={})=>fx.burst(x,y,n,{color:colors,speed:v,up:90,...o});
   function heard(){
     for(const e of m.events){
       const k=e.k;
       if(k==='chop'){host.sound(e.me?'mallet':'knock');const q=m.trees.find(q=>q.x===e.x&&q.y===e.y),by=e.me?m.me:{x:e.x-30,y:e.y+10},s=by.x<e.x?1:-1;if(q)bumped.set(q,t);
         fx.impact(e.x-s*16,e.y-34,e.me?e.last?52:34:18,{way:s>0?0:Math.PI,color:'#ffb04a',chunk:['#ffd9a0','#c98a4c','#a86a34'],floor:e.y+8,n:e.me?1:.4});
         // snow shaken out of the crown
         for(let i=0;i<(e.last?9:5);i++)fx.add({kind:'cloud',x:e.x+(Math.random()-.5)*70,y:e.y-70-Math.random()*70,vx:(Math.random()-.5)*50,vy:-20,g:460,floor:e.y+(Math.random()-.5)*20,life:.75+Math.random()*.3,r:4+Math.random()*7,color:'#e8f4ff'});
         if(e.me){fx.sweep(by.x+s*14,by.y-34,46,s>0?0:Math.PI,s);host.kick(s*(e.last?5:2.4),1);host.buzz(e.last?22:10)}
         if(e.last){host.sound('build');falling.push(q);if(e.me){host.hold(.05);host.punch(.018)}}}
       else if(k==='pick'&&!e.pal){host.sound('pop',Math.min(8,m.me.logs));fx.fly(e.x,e.y-8,()=>[m.me.x,m.me.y-34-m.me.logs*3],{s:'log',r:17,up:46,life:.2,spin:16,tail:'#ffe0a8',end:()=>{logT=t}})}
       else if(k==='food'){host.sound('collect');hitT=t;fx.say(e.x,e.y-60,'+1',22,'#ff8f3a','#fff')}
       else if(k==='feed'){host.sound('ignite');glow=1;fx.fly(e.x,e.y-40,[0,-16],{s:'log',r:18,up:54,life:.24,spin:18,tail:'#ffb35a',end:()=>{fedT=t;host.sound('stone');fx.add({kind:'wave',x:0,y:-14,r:74+m.fire*8,life:.35,color:'#ff9a3e'});for(let i=0;i<5;i++)fx.add({kind:'streak',x:(Math.random()-.5)*30,y:-30,vx:(Math.random()-.5)*150,vy:-260-Math.random()*220,drag:2.6,life:.5+Math.random()*.3,r:16+Math.random()*12,color:'#ffb03a'});if(!e.pal){host.kick(0,1.6);host.buzz(7)}}});for(let i=0;i<4;i++)fx.add({kind:'light',x:(Math.random()-.5)*40,y:-30,vx:(Math.random()-.5)*90,vy:-120-Math.random()*120,g:-30,life:.8,r:16,color:'255,190,80'})}
       else if(k==='put')host.sound('stone');
       else if(k==='built'){host.sound('make');for(const p of m.pads)if(p.x===e.x&&p.y===e.y)bumped.set(p,t);host.shake(5);pop(e.x,e.y-40,26,{});fx.impact(e.x,e.y-34,70,{color:'#ffc63e',dust:'#ffffff',floor:e.y+6});host.punch(.025);host.buzz(20);fx.ring(e.x,e.y-20,90,'#ffd84a');shout({pot:'냄비 완성!',cannon:'불씨 대포!',lamp:'등불 반짝!'}[e.kind],'#53b63a')}
       else if(k==='step'){host.sound('power');host.sound('cheer');host.flash(.45);host.shake(8);host.slow(.35);host.punch(.05);host.buzz(40);fx.rays(0,-30,R*.8,'#fff0a0',1.1);fx.add({kind:'wave',x:0,y:-10,r:smooth+170,life:.7,color:'#ffd86a'});for(let i=0;i<14;i++)fx.add({kind:'streak',x:0,y:-40,vx:Math.cos(i/14*T)*620,vy:Math.sin(i/14*T)*560,drag:3.4,life:.5,r:44,color:'#ffcf5a'});cheer=1.3;fx.ring(0,-10,smooth+90,'#fff3a0',.9);fx.ring(0,-10,smooth+40,'#a9ec6a',.7);pop(0,-60,46,{colors:['#ffd84a','#ff9ac0','#fff','#a9ec6a'],v:330,up:180,life:1.2});shout(e.fire>=m.top?(P.boss?'':'봄이 와요!'):'봄이 넓어져요!','#53b63a')}
       else if(k==='bloom'){host.sound('glide');host.sound('twinkle');fx.ring(0,-10,e.r,'#ffc2dc',.9);fx.ring(0,-10,e.r*.7,'#fff3a0',.7);for(let i=0;i<22;i++){const a=i/22*T;fx.add({kind:'heart',x:Math.cos(a)*50,y:Math.sin(a)*44-20,vx:Math.cos(a)*e.r*.9,vy:Math.sin(a)*e.r*.85,g:0,life:.95,r:7+i%3*2,color:['#ff9cc4','#ffd0e4','#fff0a0'][i%3]})}}
       else if(k==='spare'){host.sound('power');host.flash(.3);pop(e.x,e.y-50,26,{colors:['#ffb36b','#ffe14a','#fff']});shout('목도리가 지켰어요!','#ff7a2e')}
       else if(k==='card'){if(e.auto)shout(CARDS[e.card][0]+'!','#ff8a2e');host.sound('bonus');hitT=t;pop(m.me.x,m.me.y-60,24,{});fx.ring(m.me.x,m.me.y-50,80,'#ff9ac0')}
       else if(k==='rub')host.sound('glide');
       else if(k==='thaw'){host.sound('buddy');for(const p of m.pals)if(hyp(p.x-e.x,p.y-e.y)<12)bumped.set(p,t);host.sound('hello');host.flash(.2);host.punch(.03);host.kick(0,3);host.buzz(24);host.hold(.05);fx.impact(e.x,e.y-46,78,{color:'#7fc8ff',chunk:['#dff4ff','#9ad4ff','#c4e8ff'],floor:e.y+8,n:1.5,dust:'#eef8ff'});fx.rays(e.x,e.y-50,120,'#dff4ff',.8);for(let i=0;i<7;i++)fx.add({kind:'heart',x:e.x+(Math.random()-.5)*50,y:e.y-70,vx:(Math.random()-.5)*60,vy:-60-Math.random()*60,life:1.2,r:7,color:'#ff7fae'});shout('고마워!','#f25f99')}
       else if(k==='shot'||k==='spit')host.sound('bolt',.35);else if(k==='throw')host.sound('swish');else if(k==='toss')host.sound('swish');
       else if(k==='hit'){fx.impact(e.x,e.y-(e.big?64:28),e.big?52:24,{color:'#ff9a3e',n:.7,way:-Math.PI/2});if(t-smackT>.07){smackT=t;host.sound('knock');if(e.big){host.kick((Math.random()-.5)*5,-2);host.buzz(9)}}}
       else if(k==='pop'){fx.add({kind:'light',x:e.x,y:e.y,life:.28,r:e.big?60:40,color:'255,180,70'});pop(e.x,e.y,4,{colors:['#ffd23c','#ff8f3a'],v:110,life:.4,r:4})}
       else if(k==='cannon'){host.sound('knock');pop(e.x,e.y-50,6,{colors:['#fff','#ffd23c'],v:90,life:.4})}
       else if(k==='down'){host.hold(.045);host.punch(.014);host.buzz(14);fx.impact(e.x,e.y-34,50,{color:'#ffd23c',chunk:['#ffffff','#cfe9ff'],floor:e.y+6,dust:'#eef6ff'});host.sound('invalid',.5);host.sound('splash');if(deep())war.fell(e);else spins.push({kind:e.kind,x:e.x,y:e.y,t:0});pop(e.x,e.y-34,16,{colors:['#fff','#cfe9ff','#ffd84a'],v:190,up:110});fx.say(e.x,e.y-80,'훠이!',20,'#5a7ad8','#fff')}
       else if(k==='hurt'){host.sound('jump');hitT=t;host.shake(9);host.hold(.05);host.buzz(28);fx.impact(e.x,e.y-44,44,{color:'#7ab8ff',chunk:['#ffffff','#cfe9ff'],floor:e.y+6})}
       else if(k==='snowhit')pop(e.x,e.y,8,{colors:['#fff','#dff0ff'],v:110,life:.5});
       else if(k==='faint'){host.sound('lose');host.shake(10);shout('꽁꽁…','#5a9ae8')}else if(k==='wake'){host.sound('hello');shout('다시 힘내요!','#ff8f3a')}
       else if(k==='storm'){host.sound('swish');shout('눈보라!','#5a7ad8')}else if(k==='gust')host.sound('swish');
       else if(k==='cook'){host.sound('clock');shout('보글보글','#ff8f3a')}
       else if(k==='drop')host.sound('splash');
       else if(k==='soup'){host.sound('gift');host.sound('cheer');cheer=1.2;pop(e.x,e.y-60,30,{});fx.ring(e.x,e.y-30,130,'#ffb36b');for(const p of m.pals)if(p.free)fx.add({kind:'toy',s:'soup',x:e.x,y:e.y-60,vx:(p.x-e.x)*1.2,vy:(p.y-e.y)*1.2-130,g:220,life:.85,r:22});shout('따끈따끈 수프!','#ff7a2e')}
       else if(k==='steal'){host.sound('invalid');shout('장작 도둑!','#8a5ad8')}
       else if(k==='puff'){for(let i=0;i<9;i++)fx.add({kind:'puff',x:e.x,y:e.y-24,vx:Math.cos(e.a+(Math.random()-.5)*.6)*150,vy:Math.sin(e.a+(Math.random()-.5)*.6)*150,g:0,life:.6,r:12,color:'#e6f3ff'})}
       else if(k==='thump'){host.kick(0,4);host.sound('stone');fx.dust(e.x,e.y,60,'#eef6ff',9);fx.add({kind:'wave',x:e.x,y:e.y,r:90,flat:.5,life:.4,color:'#9ad0ff'})}
       else if(k==='star'){host.sound('star');host.flash(.2);pop(e.x,e.y-20,30,{});shout(m.found+' / 3','#f0a81e')}
       else if(k==='drum'){host.sound('beat');for(let i=0;i<3;i++)fx.add({kind:'wave',x:e.x,y:e.y-20,r:120+i*60,life:.4+i*.12,color:'#ffa04a'});fx.dust(e.x,e.y,120,'#ffffff',12);host.punch(.022);host.kick(0,3);host.buzz(16)}
       else if(k==='boss'){host.sound('roll');host.shake(16);host.flash(.4);shout('대장 등장!','#e0406a')}
       else if(k==='blow'){host.shake(e.ice?4:11);if(e.ice){host.sound('glide');pop(e.x,e.y-20,12,{colors:['#dff4ff','#9ad4ff','#fff'],v:170,up:120})}else{host.sound('stone');host.kick(0,6);host.buzz(24);fx.add({kind:'wave',x:e.x,y:e.y,r:e.r*1.3,flat:.7,life:.45,color:'#bfe0ff'});fx.dust(e.x,e.y,e.r,'#f2f8ff',14);pop(e.x,e.y,16,{colors:['#fff','#dff0ff'],v:230,up:80})}}
       else if(k==='fell'){host.sound('win');host.punch(.08);host.buzz(80);fx.impact(e.x,e.y-70,150,{color:'#ff8fb5',chunk:['#ffd84a','#ff9ac0','#ffffff','#9ad4ff'],floor:e.y+10,n:1.6});fx.rays(e.x,e.y-70,300,'#fff0b0',1.6);host.hold(.4);host.shake(20);host.flash(.8);if(deep())war.fell(e);else spins.push({kind:e.kind,x:e.x,y:e.y,t:0,big:1});for(let i=0;i<3;i++)pop(e.x+(i-1)*50,e.y-90,34,{v:360,up:220,life:1.4})}
       else if(k==='spring'){host.sound('curtain');host.flash(.6);cheer=9;fx.ring(0,0,R,'#ffd0e4',1.6)}
       else if(k==='out'){host.sound('sweep');for(let i=0;i<20;i++)fx.add({kind:'puff',x:(Math.random()-.5)*40,y:-30,vx:(Math.random()-.5)*30,vy:-50-Math.random()*50,g:0,life:1.6,r:20,color:'#8f94a8'})}
     }
     m.events.length=0
   }
   let destination=null,touch=null,homePin=null,firstPin=null;
   const screen=(x,y)=>[W/2+(x-cx)*K,H*.52+(y-cy)*K];
   function walkTo(x,y,stop,tree=null){
     const goal={x,y,stop,tree};
     const way=trail(m,goal);
     destination=way.length?{goal,way,stuck:0,best:Infinity,tries:0}:null;
     host.sound('pop',3);
     if(!host.calm())fx.ring?.(x,y,32,'#fff6c4',.5)
   }
   function camp(){
     if(!m.done&&!m.offer){touch=null;walkTo(0,0,57)}
   }
   function down(x,y){touch={x,y,t};destination=null}
   function move(x,y){
     if(touch&&hyp(x-touch.x,y-touch.y)>9)touch=null
   }
   function up(x,y){
     const p=touch;touch=null;
     if(!p||t-p.t>.45||hyp(x-p.x,y-p.y)>9||m.done||m.offer||W<=1)return;
     if(homePin&&hyp(homePin.x-x,homePin.y-y)<34)return camp();
     const gx=cx+(x-W*.5)/K,gy=cy+(y-H*.52)/K;
     if(hyp(gx,(gy+18)*.86)<63)return camp();
     let best=null,score=1;
     if(firstPin&&hyp(firstPin.x-x,firstPin.y-y)<32){
       if(!firstPin.tree)return camp();
       best=firstPin.tree;score=-1
     }
     for(const q of m.trees){
       if(q.down)continue;
       const s=q.s||1,dx=(gx-q.x)/(50*s),dy=(gy-q.y+62*s)/(90*s),d=dx*dx+dy*dy;
       if(d<score){best=q;score=d}
     }
     if(best)return walkTo(best.x,best.y,36,best);
     const f=Math.min(1,(R-9)/(hyp(gx,gy)||1));
     walkTo(gx*f,gy*f,5)
   }
   function steer(stick,dt){
     if(!destination)return stick;
     const me=m.me,d=destination,{way,goal}=d;
     if(m.done||me.faint>0||hyp(stick.x,stick.y)>.08||goal.tree?.down){
       destination=null;return stick
     }
     const q=way[0],dx=q.x-me.x,dy=q.y-me.y,r=hyp(dx,dy);
     if(r<(way.length>1?14:8)){
       way.shift();d.best=Infinity;d.stuck=0;
       if(!way.length)destination=null;
       return stick
     }
     if(r<d.best-1){d.best=r;d.stuck=0}
     else if((d.stuck+=dt)>.38){
       d.stuck=0;d.best=Infinity;d.way=trail(m,goal);
       if(++d.tries>2||!d.way.length)destination=null;
       return stick
     }
     const speed=way.length>1?1:cl(r/(me.slip?110:33),.22,1);
     return {x:dx/r*speed,y:dy/r*speed}
   }
   function pathMark(c){
     if(!destination||m.done)return;
     const [x,y]=screen(destination.goal.x,destination.goal.y);
     const [a,b]=screen(m.me.x,m.me.y);
     c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle='#19846eab';c.lineWidth=4;
     c.setLineDash([1,10]);c.beginPath();c.moveTo(a,b);
     for(const p of destination.way)c.lineTo(...screen(p.x,p.y));
     c.stroke();c.setLineDash([]);
     const z=host.calm()?1:1+.08*Math.sin(t*9);
     c.translate(x,y);c.scale(z,z);c.beginPath();c.ellipse(0,0,23,11,0,0,TAU);
     c.strokeStyle='#fff';c.lineWidth=7;c.stroke();c.strokeStyle='#12a889';c.lineWidth=3.6;c.stroke();c.restore()
   }
   function tick(dt,stick,w,h){
     t+=dt;W=w;H=h;K=Math.min(w/430,h/410);K=Math.max(K,h/1050);
     m.step(dt,steer(stick,dt));heard();war?.tick(dt);
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:CARDS[k][0],line:CARDS[k][1],pic:CARDS[k][2],rare:k==='orbit'||k==='drum'})),i=>m.choose(i),'선물 하나 골라요');
     smooth+=((m.done?.won?smooth:m.warm())-smooth)*Math.min(1,dt*2.4);if(m.done?.won)smooth=Math.max(smooth,m.spring**1.6*(R+260));
     cheer=Math.max(0,cheer-dt);glow=Math.max(0,glow-dt*2.4);
     if(m.me.go){if(!turned)stirT=t;turned=1}else{if(turned)hitT=t;turned=0}
     const me=m.me,look=m.boss&&!m.done?.won?.22:0,tx=m.done?.won?me.x*(1-m.spring)*.8:me.x+(m.boss?(m.boss.x-me.x)*look:0),ty=m.done?.won?me.y*(1-m.spring)*.8:me.y+(m.boss?(m.boss.y-me.y)*look:0);
     cx+=(tx-cx)*Math.min(1,dt*6);cy+=(ty-32-cy)*Math.min(1,dt*6);
     if(me.go&&(puffT-=dt)<0){puffT=.17;prints.push({x:me.x+(prints.length%2?7:-7),y:me.y,t:0,a:Math.atan2(me.dy,me.dx)});if(prints.length>46)prints.shift();for(let i=0;i<2;i++)fx.add({kind:'cloud',x:me.x-me.dx*8,y:me.y-2,vx:-me.dx*(40+Math.random()*50)+(Math.random()-.5)*36,vy:-me.dy*30-30-Math.random()*46,g:200,life:.32+Math.random()*.16,r:3.4+Math.random()*3.4,color:me.cosy?'#d8f0b0':'#f4faff'})}
     // A felled tree lands with all its weight.
     for(let i=falling.length-1;i>=0;i--){const q=falling[i];if(!q||q.down<=0){falling.splice(i,1);continue}if(q.fall>=.92){falling.splice(i,1);const x=q.x+q.side*90*q.s;host.sound('stone');fx.dust(x,q.y,96*q.s,'#f4faff',14);fx.dust(q.x+q.side*40,q.y,50,'#ffffff',6);fx.add({kind:'wave',x,y:q.y,r:110*q.s,flat:.45,life:.4,color:'#cfe6ff'});if(hyp(q.x-me.x,q.y-me.y)<260){host.kick(q.side*2,6);host.buzz(20)}}}
     for(const p of prints)p.t+=dt;for(const s of spins)s.t+=dt;while(spins.length&&spins[0].t>1.4)spins.shift();
     for(const f of flowers)f.h+=((f.d<smooth-16?1:0)-f.h)*Math.min(1,dt*5);
     if(msg&&(msg.t+=dt)>1.5)msg=null;fx.tick(dt);
     if(m.done&&!over)over=m.done.won?{won:true,marks:m.marks(),met:[...m.met],title:P.boss?'대장을 물리쳤어요!':'봄이 왔어요!',wait:2700}:{won:false,met:[...m.met],title:'불이 꺼졌어요',part:m.part(),line:'장작을 조금 더 자주!',pic:'dream-cold',wait:1300}
   }
   // The snow, painted once as a tile that repeats.
   function ground(){
     tile=document.createElement('canvas');tile.width=tile.height=512;const c=tile.getContext('2d');c.scale(2,2);PlayDepth.snow(c,256,L.ground,L.ink,P.land)
   }
   const edge=(c,r,k=1)=>{c.beginPath();for(let i=0;i<=240;i++){const a=i/240*T,q=r*(1+.028*Math.sin(a*3+1)+.014*Math.sin(a*7))*k;c.lineTo(Math.cos(a)*q,Math.sin(a)*q*.94)}c.closePath()};
   // Painted once for each size of the fire's reach, then only laid down.
   function spring(c,x,y,r){
     const R=Math.max(48,2**(Math.ceil(Math.log2(r)*4)/4)),q=stamp('spring'+Math.round(R),(R+22)*2.16,(R+22)*2.16,c=>meadow(c,R),Math.min(1.6,900/(R*2)));lay(c,q,x,y,r/R)
   }
   function meadow(c,r){
     c.save();
     edge(c,r+17);c.fillStyle='rgba(120,170,220,.34)';c.fill();edge(c,r+13);c.fillStyle='#ffffff';c.fill();
     // the cut edge of the snow: its wall shows at the far side
     c.save();edge(c,r+3);c.clip();let q=c.createLinearGradient(0,-r-4,0,-r+30);q.addColorStop(0,'#8fb6e6');q.addColorStop(1,'#cfe4fb');c.fillStyle=q;c.fillRect(-r-20,-r-20,r*2+40,r*2+40);c.translate(0,11);
     edge(c,r+3);const g=c.createRadialGradient(0,-10,10,0,0,r);g.addColorStop(0,'#e0f59a');g.addColorStop(.5,'#a2dc6c');g.addColorStop(.86,'#74bd55');g.addColorStop(1,'#5aa548');c.fillStyle=g;c.fill();
     c.save();c.clip();const D=PlayDepth.dice(7);if(PlayDepth.tile(pen,c,'grass',-r-20,-r-20,r*2+40,r*2+40,150)){const q=c.createRadialGradient(0,-10,10,0,0,r);q.addColorStop(0,'rgba(255,240,150,.42)');q.addColorStop(.6,'rgba(210,240,130,.12)');q.addColorStop(1,'rgba(30,90,60,.26)');c.fillStyle=q;c.fillRect(-r-20,-r-20,r*2+40,r*2+40)}
     for(let i=0;i<r*.5;i++){const a=D()*T,d=Math.sqrt(D())*r;c.fillStyle=['rgba(255,255,190,.16)','rgba(40,120,60,.10)'][i%2];c.beginPath();c.ellipse(Math.cos(a)*d,Math.sin(a)*d*.94,6+D()*16,2.4+D()*5,0,0,T);c.fill()}
     for(let i=0;i<r*1.1;i++){const a=D()*T,d=40+Math.sqrt(D())*(r-34);PlayDepth.tuft(c,Math.cos(a)*d,Math.sin(a)*d*.94,5+D()*5,['#7fcc55','#58a844','#c2ef8c'],D)}
     for(let i=0;i<r*.1;i++){const a=D()*T,d=50+D()*(r-50);PlayDepth.stone(c,Math.cos(a)*d,Math.sin(a)*d*.94,3+D()*3,2+D()*1.6,'#ffffff','#d8d8d0','#9a9a98')}
     c.restore();c.restore();
     // the shade it throws on the grass, and a lip of light in front
     c.save();edge(c,r+3);c.clip();c.lineWidth=16;c.strokeStyle='rgba(20,70,60,.16)';c.translate(0,12);edge(c,r+6);c.stroke();c.restore();
     // puffs of snow all around it, plump and uneven, each with its own shade
     const E=PlayDepth.dice(3),puffs=[];for(let a=0;a<T;){const b=8+E()*7,q=(r+11)*(1+.028*Math.sin(a*3+1)+.014*Math.sin(a*7));puffs.push([Math.cos(a)*q,Math.sin(a)*q*.94,b]);a+=b*1.15/q}
     for(const [x,y,b] of puffs){c.fillStyle=L.ink+'70';c.beginPath();c.ellipse(x-1,y+4.5,b+1,b*.86,0,0,T);c.fill()}for(const [x,y,b] of puffs){c.fillStyle=PlayDepth.mix(L.ink,'#ffffff',.55);c.beginPath();c.ellipse(x,y+1.6,b,b*.84,0,0,T);c.fill()}for(const [x,y,b] of puffs){c.fillStyle='#ffffff';c.beginPath();c.ellipse(x+.6,y-.8,b*.94,b*.72,0,0,T);c.fill()}
     
     c.restore()
   }
   function flower(c,f){
     if(f.h<.03)return;const s=(f.h<1?pen.pop(f.h*.8):1)*f.s,x=Math.sin(t*2+f.x)*.08;c.transform(s,0,-x*s,s,f.x,f.y);lay(c,stamp('bloom'+f.k,34,46,bloom[f.k],3),0,0);c.transform(1/s,0,x/s,1/s,-f.x/s-f.y*x/s,-f.y/s)
   }
   function scrap(c,k){
     const ink=L.ink;c.lineCap='round';
     const hole=(x,y,r)=>{c.fillStyle=ink+'90';c.beginPath();c.ellipse(x,y+1.5,r,r*.42,0,0,T);c.fill()},cap=(x,y,r)=>{c.fillStyle='#ffffff';c.beginPath();c.ellipse(x,y,r,r*.5,0,0,T);c.fill()};
     if(k===0||k===4){hole(0,6,11);for(const [a,h,col] of[[-.5,13,'#a8895a'],[-.2,18,'#c9aa70'],[.08,15,'#8f7446'],[.36,17,'#c9aa70'],[.62,11,'#a8895a']]){c.strokeStyle=col;c.lineWidth=1.7;c.beginPath();c.moveTo(a*8,6);c.quadraticCurveTo(a*10,6-h*.6,a*22,6-h);c.stroke()}cap(0,7,7)}
     else if(k===1){hole(0,5,12);PlayDepth.stone(c,-3,2,9,6,'#dfe6f2','#a9b4c8','#7f8aa2');PlayDepth.stone(c,8,5,5,3.6,'#dfe6f2','#a9b4c8','#7f8aa2');cap(-3,-2,6.6);cap(8,3,3.4)}
     else if(k===3){c.save();c.rotate(-.35);c.strokeStyle='#7a5236';c.lineWidth=2;c.beginPath();c.moveTo(-14,0);c.lineTo(14,0);c.stroke();for(let i=-5;i<6;i++){c.strokeStyle=i%2?'#3f9a78':'#2f7f66';c.lineWidth=1.8;c.beginPath();c.moveTo(i*2.4,0);c.lineTo(i*2.4+5,-6);c.moveTo(i*2.4,0);c.lineTo(i*2.4+5,6);c.stroke()}c.restore();cap(-4,-1,3.4)}
     else if(k===5){c.strokeStyle='#ffffff';c.lineWidth=2;for(let i=0;i<3;i++){const a=i*Math.PI/3;c.beginPath();c.moveTo(Math.cos(a)*9,Math.sin(a)*6);c.lineTo(-Math.cos(a)*9,-Math.sin(a)*6);c.stroke()}}
     else{hole(0,5,8);c.fillStyle='#6b4a30';c.beginPath();c.ellipse(0,1,5.4,7.4,.5,0,T);c.fill();c.fillStyle='#96694a';for(let i=0;i<3;i++)for(let j=-1;j<2;j++){c.beginPath();c.arc(j*3.2-i*.6+1.4,-3+i*3.6,1.7,0,Math.PI);c.fill()}cap(-1,-5,3.6)}
   }
   // A string of little lights from the tent to a post, behind the fire.
   function garland(c){
     const x0=-112,y0=-180,x1=104,y1=-196,px=104,py=-96;pen.shade(c,px,py,12,4,.24);c.lineCap='round';c.strokeStyle='#6b4428';c.lineWidth=9;c.beginPath();c.moveTo(px,py);c.lineTo(px,y1-6);c.stroke();c.strokeStyle='#a8744a';c.lineWidth=5.4;c.stroke();c.strokeStyle='#d9a676';c.lineWidth=1.6;c.beginPath();c.moveTo(px+1.4,py-4);c.lineTo(px+1.4,y1-4);c.stroke();c.fillStyle='#ffffff';c.beginPath();c.ellipse(px,y1-9,8,5,0,0,T);c.fill();
     c.beginPath();c.ellipse(px,py+1,13,5,0,0,T);c.fill();const at=k=>[x0+(x1-x0)*k,y0+(y1-y0)*k+Math.sin(k*Math.PI)*(30+Math.sin(t*1.3)*2)];
     c.strokeStyle='#5a4030';c.lineWidth=2;c.beginPath();for(let i=0;i<=16;i++)c.lineTo(...at(i/16));c.stroke();
     for(let i=0;i<8;i++){const [x,y]=at((i+.5)/8),q=['#ff7f9c','#ffd23c','#6fcaff','#9be05f'][i%4],on=.7+.3*Math.sin(t*2.4+i*1.7);lit(c,()=>light(c,x,y+7,20,'255,226,150',.55*on));c.fillStyle='#5a4030';c.fillRect(x-2,y-1,4,4);c.fillStyle=q;c.beginPath();c.ellipse(x,y+8,4.6,6,0,0,T);c.fill();c.fillStyle='#ffffffc0';c.beginPath();c.ellipse(x+1.4,y+6,1.4,2.2,0,0,T);c.fill()}
   }
   const bloom=[0,1,2,3].map(k=>c=>petals(c,{k}));
   function petals(c,f){
     c.save();
     c.strokeStyle='#5cae4a';c.lineWidth=2;c.lineCap='round';
     if(f.k===3){for(const a of[-.5,0,.5]){c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(a*4,-6,a*12,-11);c.stroke()}}
     else{c.beginPath();c.moveTo(0,0);c.lineTo(0,-9);c.stroke();c.fillStyle=['#ff9cc4','#ffffff','#ffe05a'][f.k];for(let i=0;i<5;i++){const a=i/5*T;c.beginPath();c.arc(Math.cos(a)*4.2,-11+Math.sin(a)*4.2,3.2,0,T);c.fill()}c.fillStyle=['#ffe05a','#ffb52e','#ff8f3a'][f.k];c.beginPath();c.arc(0,-11,2.7,0,T);c.fill()}
     c.restore()
   }
   function ring(c,x,y,r,k,color,w=6){c.lineCap='round';c.lineWidth=w+3;c.strokeStyle='#ffffffe0';c.beginPath();c.arc(x,y,r,0,T);c.stroke();c.lineWidth=w;c.strokeStyle='#e3dccb';c.stroke();if(k>0){c.strokeStyle=color;c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+T*Math.min(1,k));c.stroke()}}
   // Signs and sparks lie over the dusk, so that they shine and can be read.
   const bubble=(c,...a)=>late.push(()=>sign(c,...a));
   function sign(c,x,y,name,txt){
     const w=txt?70:44;pen.round(c,x-w/2-1,y-38,w+2,37,17);c.fillStyle='#22284a24';c.fill();pen.round(c,x-w/2,y-40,w,36,16);c.fillStyle='#fffaf0';c.fill();c.beginPath();c.moveTo(x-6,y-6);c.lineTo(x,y+3);c.lineTo(x+6,y-6);c.fill();
     toy(c,name,0,x-(txt?15:0),y-15,40);if(txt)pen.text(c,txt,x+13,y-21,17,'#8a4a1c')
   }
   function dream(c){
     const me=m.me,s=84,j=me.go?jelly(t-stirT,-.16):jelly(t-hitT,.17),q={sx:1+j,sy:1-j},p=me.hurt>0&&Math.floor(me.hurt*14)%2;
     pen.shade(c,me.x,me.y,18,6,.24);
     if(m.cards.orbit&&!m.done)lit(c,()=>{const n=m.cards.orbit+1;for(let i=0;i<n;i++)for(let j=0;j<5;j++){const a=m.t*3.4+i/n*T-j*.13;light(c,me.x+Math.cos(a)*78,me.y-40+Math.sin(a)*58,(26-j*4),j<2?'255,220,110':'255,120,40',.9-j*.17)}});
     const pack=()=>{const n=Math.min(12,me.logs),b=me.go?Math.sin(me.walk/11)*2:0;for(let i=0;i<n;i++)toy(c,'log',0,me.x-(me.dx<0?-1:1)*(Math.abs(me.dx)>.4?14:0)+(i%2?2:-2),me.y-22-Math.floor(i/2)*7*(1-1.6*jelly(t-logT,.3))+b+(i%2)*2,33,{rot:.05*(i%3-1)})};
     const back=me.dy<-.35;if(!back&&me.logs)pack();
     if(m.done?.won||cheer>0&&!me.go)toy(c,'dream-cheer',t*11,me.x,me.y,s);
     else if(m.done)toy(c,'dream-cold',t*9,me.x,me.y,s);
     else if(me.faint>0)toy(c,'dream-dizzy',t*8,me.x,me.y,s,{alpha:Math.min(1,me.faint*2)});
     else if(me.hurt>.35)toy(c,'dream-hurt',(1-me.hurt/.75)*8,me.x,me.y,s,{...q,flip:me.dx<0});
     else if(me.chop>0&&me.tree)toy(c,me.dy<-.75?'dream-chopn':'dream-chop',me.chop*8,me.x,me.y,s,{flip:me.tree.x<me.x});
     else if(me.go)pen.hero(c,me.x,me.y,s,{dx:me.dx,dy:me.dy,t:me.slip?t*.6:me.walk/108,wash:p?'rgba(255,255,255,.6)':'',...(Math.abs(j)>.01?q:{})});
     else if(me.warm<26)toy(c,'dream-cold',t*10,me.x,me.y,s,{flip:me.dx<0});
     else toy(c,'dream-idle',t*7,me.x,me.y,s,{...q,flip:me.dx<0});
     if(back&&me.logs)pack();
     // the little flame on the head burns as high as the warmth
     if(me.faint<=0&&me.warm>8)pen.fire(c,me.x+(me.go?me.dx*5:0),me.y-58,5+me.warm*.034,t+9,.55+me.warm*.004)
   }
   function tree(c,q){
     const s=(q.kind==='birch'?160:170)*q.s;
     if(q.down>0){{const s=q.s;toy(c,'stump',0,q.x,q.y+2,74*s);c.fillStyle='#fff';c.beginPath();c.ellipse(q.x,q.y+1,21*s,6*s,0,0,T);c.fill();c.fillStyle='#f6d9a6';c.beginPath();c.ellipse(q.x,q.y-27*s,12.5*s,6*s,0,0,T);c.fill();c.strokeStyle='#cf9a58';c.lineWidth=1.6;c.beginPath();c.ellipse(q.x,q.y-27*s,7*s,3.2*s,0,0,T);c.stroke()}if(q.fall<1){const f=q.fall,a=q.side*(f*f)*1.5;toy(c,q.kind,0,q.x,q.y-10,s,{rot:a,alpha:1-Math.max(0,f-.7)/.3,flip:q.flip})}return}
     const b=q.born>0?pen.pop(1-q.born/.6):1,tj=wobble(q,.13),w=Math.max(0,Math.abs(Math.sin(t*.8+q.x*.7))-.55)*.03*Math.sign(Math.sin(t*.8+q.x*.7))+(m.gust.t>0||m.storm>0?Math.sin(t*9+q.x)*.03:0)+(q.shake>0?Math.sin(q.shake*52)*.1*q.shake/.35:0),near=Math.abs(m.me.x-q.x)<58&&m.me.y<q.y&&m.me.y>q.y-130;
     pen.shade(c,q.x,q.y,34*q.s,11*q.s,.2);toy(c,q.kind,0,q.x,q.y,s,{rot:w,sx:b*(1+tj),sy:b*(1-tj),flip:q.flip,alpha:near?.42:1});
     if(q===m.me.tree&&!m.me.go&&q.hp<3)ring(c,q.x,q.y+18,12,q.hp/3,'#8fd46a',5)
   }
   function pad(c,p){
     if(!p.done){
       if(m.fire<p.at)return;const b=1+Math.sin(t*4)*.03;c.save();c.translate(p.x,p.y);c.scale(b,b*.7);c.fillStyle='#ffffffb0';c.strokeStyle='#ffb52e';c.lineWidth=4;c.setLineDash([11,8]);c.lineDashOffset=-t*18;c.beginPath();c.arc(0,0,36,0,T);c.fill();c.stroke();c.setLineDash([]);c.restore();
       toy(c,p.kind,0,p.x,p.y+3,p.kind==='lamp'?74:66,{alpha:.42});bubble(c,p.x,p.y-52,'log',String(p.need-p.have));return
     }
     pen.shade(c,p.x,p.y,30,9,.22);
     const j=wobble(p,.26),z={sx:1+j,sy:1-j};
     if(p.kind==='lamp'){toy(c,'lamp',0,p.x,p.y,118,z);lit(c,()=>light(c,p.x,p.y-66,46+Math.sin(t*5+p.x)*4,'255,214,110',.9));return}
     if(p.kind==='cannon'){const f=p.shot>1?(p.shot-1)*3:0;toy(c,'cannon',0,p.x-Math.sign(p.dx||1)*f*10,p.y,116,{flip:(p.dx||1)<0,sx:(1+j)*(1+f*.10),sy:(1-j)*(1-f*.14)});return}
     pen.fire(c,p.x,p.y-4,p.cook>0?15:8,t+4,.7);toy(c,'pot',0,p.x,p.y-8,98,{...z,rot:p.cook>0?Math.sin(t*24)*.035:0});
     if(p.cook>0){for(let i=0;i<3;i++){const k=(t*1.1+i/3)%1;c.fillStyle='rgba(255,255,255,'+(.7*(1-k))+')';c.beginPath();c.arc(p.x+(i-1)*13+Math.sin(t*4+i)*4,p.y-64-k*44,5+k*10,0,T);c.fill()}ring(c,p.x,p.y-104,13,1-p.cook/2.6,'#ff8f3a',5)}
     else if(p.food%3)for(let i=0;i<3;i++){c.fillStyle=i<p.food%3?'#ff8f3a':'#fff9';c.beginPath();c.arc(p.x+(i-1)*15,p.y-84,5,0,T);c.fill()}
   }
   function pal(c,p){
     const s=80,k=p.kind;
     if(!p.free){const j=p.rub?Math.sin(t*46)*2:0;pen.shade(c,p.x,p.y,32,10,.2);toy(c,k+'-cold',t*3,p.x+j,p.y-10,86,{wash:'rgba(130,190,255,.35)'});toy(c,'iceblock',0,p.x+j,p.y,132,{alpha:.92-p.thaw*.5});if(p.thaw>0)ring(c,p.x,p.y-122,15,p.thaw,'#ff8f3a');else if(hyp(p.x-m.me.x,p.y-m.me.y)<330)bubble(c,p.x,p.y-104+Math.sin(t*4)*4,'heart');return}
     const j=wobble(p,.3)+(p.go?Math.sin(p.walk/11/8*T*2)*-.04:0),z={sx:1+j,sy:1-j};pen.shade(c,p.x,p.y,22,7,.2);
     if(p.load)for(let i=0;i<p.load;i++)toy(c,'log',0,p.x-(p.dx<0?-1:1)*13,p.y-21-i*7,32);
     if(m.done?.won||p.glad>0||cheer>0&&!p.go)toy(c,k+'-cheer',t*10+p.x,p.x,p.y,s,z);
     else if(p.cold>0||m.done)toy(c,k+'-cold',t*9,p.x,p.y,s,{wash:'rgba(130,190,255,.3)'});
     else if(p.go)toy(c,k+(p.dy<-.4?'-ne':'-se'),p.walk/11,p.x,p.y,s,{flip:p.dx<0,...z});
     else if(p.work>0)toy(c,k+'-work',t*10,p.x,p.y,s,{flip:p.dx<0});
     else toy(c,k+'-idle',t*6+p.x,p.x,p.y,s);
     if(m.buff>0&&!m.done)lit(c,()=>light(c,p.x,p.y-50,38,'255,170,80',.35+.15*Math.sin(t*6+p.x)))
   }
   function foe(c,f){
     const fly=f.kind==='bat'||f.kind==='owl'?26+Math.sin(f.t*6)*6:0,hop=f.kind==='imp'?Math.abs(Math.sin(f.t*9))*9:0,flip=(f.dx||0)<0;
     pen.shade(c,f.x,f.y,f.r*.9,f.r*.28,fly?.14:.24);
     if(f.boss){
       const n=f.kind,wind=f.wind>0,fr=f.ouch>.1&&!wind?6:f.blow>0?5:wind?4:f.t*6,j=wind?Math.sin(t*50)*2.5:0;toy(c,n,fr,f.x+j,f.y-fly,f.s,{flip,wash:f.ouch>0?'rgba(255,255,255,.55)':'',sy:1+Math.sin(f.t*4)*.015});
       if(f.run)lit(c,()=>light(c,f.x,f.y-50,130,'170,220,255',.5));return
     }
     const j=f.ouch>0?.24*Math.min(1,f.ouch*7):f.kind==='imp'?.05*Math.cos(f.t*18):0;toy(c,f.kind,f.ouch>0?4:f.t*8,f.x,f.y-fly-hop,f.s*(1+(f.act>0?.1:0)),{sx:1+j,sy:1-j,flip,wash:f.ouch>0?'rgba(255,255,255,.7)':''});
     if(f.log)toy(c,'log',0,f.x,f.y-f.s*.72-hop,40,{rot:.2});
     if(f.hp<f.full){const w=36,y=f.y-f.s*.86-fly;pen.round(c,f.x-w/2-2,y-2,w+4,9,5);c.fillStyle='#fff';c.fill();pen.round(c,f.x-w/2,y,Math.max(4,w*f.hp/f.full),5,3);c.fillStyle='#ff5f7a';c.fill()}
   }
   // The snow is laid in slabs that are already as large as they are seen.
   let slab=null;
   function floor(c,w,h){
     const d=(c.canvas?.width||w)/w,step=256*K,S=Math.ceil(step*d)+1;
     if(!slab||slab.width!==S){slab=document.createElement('canvas');slab.width=slab.height=S;const g=slab.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(tile,0,0,S,S)}
     const X=w/2-cx*K,Y=h*.52-cy*K;for(let y=Y-Math.ceil((Y+24)/step)*step;y<h+24;y+=step)for(let x=X-Math.ceil((X+24)/step)*step;x<w+24;x+=step)c.drawImage(slab,Math.round(x*d)/d,Math.round(y*d)/d,S/d,S/d)
   }
   function draw(c,w,h){
     if(deep()&&war.draw(c,w,h,{K,cx,cy,t,prints,litter,gear,flakes,dpr:host.dpr,poor:host.poor})){front(host.light.words(c),w,h);return}
     if(!tile)ground();
     floor(c,w,h);
     c.save();c.translate(w/2,h*.52);c.scale(K,K);c.translate(-cx,-cy);
     const x0=cx-w/2/K-60,x1=cx+w/2/K+60,y0=cy-h*.52/K-60,y1=cy+h*.48/K+60,seen=(x,y,r=140)=>x>x0-r&&x<x1+r&&y>y0-20&&y<y1+r;
     for(const q of tufts)if(seen(q.x,q.y,60))lay(c,PlayDepth.mound(pen,L.ink),q.x,q.y,q.r/32);
     for(const q of litter)if(seen(q.x,q.y,20))lay(c,stamp('litter'+q.k+P.land,44,40,c=>scrap(c,q.k),2.4),q.x,q.y,q.s);
     for(const i of m.ice)if(seen(i.x,i.y,150)){lay(c,PlayDepth.ice(pen),i.x,i.y,(i.rx+8)/108,(i.ry+7)/108)}
     for(const p of prints)if(!m.cosy(p.x,p.y)&&p.t<7){c.globalAlpha=.3*(1-p.t/7);spot(c,p.x,p.y,4.6,'rgb(110,150,205)',3)}c.globalAlpha=1;
     for(const p of m.lamps())spring(c,p.x,p.y,98);
     spring(c,0,0,Math.max(40,smooth));
     if(!m.done){const q=(66+m.fire*8),low=m.fuel<28&&Math.sin(t*12)>0;c.save();c.scale(1,.66);c.lineCap='round';c.beginPath();c.arc(0,4,q,0,T);c.lineWidth=17;c.strokeStyle='rgba(40,80,40,.28)';c.stroke();c.lineWidth=13;c.strokeStyle='#fffaf0';c.stroke();c.beginPath();c.arc(0,4,q,Math.PI/2-Math.PI*m.fuel/100,Math.PI/2+Math.PI*m.fuel/100);c.lineWidth=8;c.strokeStyle=low?'#ff2f4a':m.fuel<45?'#ff7a3a':'#ffab2e';c.stroke();c.restore()}
     lit(c,()=>light(c,0,-6,smooth*1.12,'255,150,50',.30+.08*Math.sin(t*9)*(m.fuel/100)+glow*.2,smooth*1.02));
     for(const f of flowers)if(f.h>.03&&f.d>74&&seen(f.x,f.y,20))flower(c,f);
     // where a blow will land
     for(const z of m.zones){const k=z.t/z.T;c.save();c.translate(z.x,z.y);if(z.shape==='line'){c.rotate(z.a);pen.round(c,-20,-z.r*.8,z.len+40,z.r*1.6,z.r*.8);c.fillStyle='rgba(255,70,100,.2)';c.fill();c.strokeStyle='#ff5f7a';c.lineWidth=4;c.stroke();pen.round(c,-20,-z.r*.8,(z.len+40)*k,z.r*1.6,z.r*.8);c.fillStyle='rgba(255,70,100,.34)';c.fill()}else{c.scale(1,.8);c.fillStyle='rgba(255,70,100,.2)';c.beginPath();c.arc(0,0,z.r,0,T);c.fill();c.strokeStyle='#ff5f7a';c.lineWidth=4;c.stroke();c.fillStyle='rgba(255,70,100,.36)';c.beginPath();c.arc(0,0,z.r*k,0,T);c.fill();if(z.ice){c.restore();c.save();toy(c,'crystal',0,z.x,z.y-(1-k)*330,86,{rot:Math.PI,up:-60})}}c.restore()}
     for(const l of m.logs)if(seen(l.x,l.y)){const b=Math.max(0,Math.sin(Math.min(1,l.t*2.4)*Math.PI))*26;pen.shade(c,l.x,l.y,14,5,.18);toy(c,'log',0,l.x,l.y-b,50,{rot:Math.min(1,l.t*2)*6.28})}
     for(const f of m.foods)if(seen(f.x,f.y)){const b=Math.abs(Math.sin(t*2.6+f.x))*6;pen.shade(c,f.x,f.y,12,4,.2);toy(c,f.kind,0,f.x,f.y-b,56)}
     // everything that stands, from far to near
     const LS=PlayDepth.long(pen,L.ink),FS=PlayDepth.flung(pen),reach=smooth*1.7,glowing=(m.done&&!m.done.won?0:.35+.65*m.fuel/100);
     // From the sky a long one to one side; near the fire one that points away from it.
     const under=(x,y,s,tall=1)=>{if(s<.5)return;const d=hyp(x,y);if(!host.poor){c.globalAlpha=.62;lay(c,LS,x-50*s,y+16*s,s*.9*tall)}if(d<reach&&d>30){const a=Math.atan2(y,x);c.globalAlpha=(1-d/reach)*.85*glowing;c.translate(x,y);c.rotate(a);lay(c,FS,(20+d*.10)*s+14,0,s*(.5+d/reach*.8)*tall,s*.62);c.rotate(-a);c.translate(-x,-y)}c.globalAlpha=1};
     for(const q of m.trees)if(!(q.down>0)&&seen(q.x,q.y,200))under(q.x,q.y,q.s,1);
     for(const r of m.rocks)if(seen(r.x,r.y,170))under(r.x,r.y,r.s*.6,.8);
     for(const p of m.pals)if(p.free&&seen(p.x,p.y))under(p.x,p.y,.42);for(const f of m.foes)if(!f.boss&&seen(f.x,f.y))under(f.x,f.y,.4);under(m.me.x,m.me.y,.46);
     const all=[];const put=(y,f)=>all.push([y,f]);
     for(const q of m.trees)if(seen(q.x,q.y,170))put(q.y,()=>tree(c,q));
     for(const r of m.rocks)if(seen(r.x,r.y,170))put(r.y,()=>{const s=(r.kind==='rock'||r.kind==='stump'?96:150)*r.s;pen.shade(c,r.x,r.y,34*r.s,10,.2);toy(c,r.kind,0,r.x,r.y,s,{flip:r.flip,alpha:m.me.y<r.y&&m.me.y>r.y-90&&Math.abs(m.me.x-r.x)<46?.55:1});if(r.kind==='crystal')lit(c,()=>light(c,r.x,r.y-50,60,'200,140,255',.3+.15*Math.sin(t*2+r.x)))});
     for(const p of m.pads)if(seen(p.x,p.y))put(p.done?p.y:p.y-30,()=>pad(c,p));
     for(const p of m.pals)if(seen(p.x,p.y))put(p.y,()=>pal(c,p));
     for(const f of m.foes)if(seen(f.x,f.y,200))put(f.y,()=>foe(c,f));
     for(const s of m.stars)if(!s.got&&seen(s.x,s.y)){const near=hyp(s.x-m.me.x,s.y-m.me.y);put(s.y,()=>{lit(c,()=>light(c,s.x,s.y-20,30+Math.sin(t*4)*10,'255,235,120',.8));toy(c,'star',0,s.x,s.y-6-Math.sin(t*3)*5,near<240?66:40,{rot:Math.sin(t*2)*.2,alpha:near<240?1:.7})})}
     if(seen(0,-100,260))put(-96,()=>garland(c));
     for(const g of gear)if(seen(g.x,g.y))put(g.y,()=>{pen.shade(c,g.x,g.y,g.k==='sled'?30:15,6,.2);toy(c,g.k,0,g.x,g.y,g.k==='sled'?84:g.k==='gift'?54:46,{flip:g.f})});
     put(0,()=>{
       pen.shade(c,0,4,46,15,.25);const jj=jelly(t-fedT,.2),big=(1+m.fire*.16)*(1-jj*.5);toy(c,['camp0','camp1','camp2'][Math.min(2,Math.round(m.fire/m.top*2))],0,0,10,112*big,{sx:1+jj,sy:1-jj*.6});
       const live=m.done&&!m.done.won?0:Math.max(.14,m.fuel/100);if(live>0){pen.fire(c,0,-14*big,(18+m.fire*7)*(.5+.62*live)*(1+glow*.25),t,1);if(m.done?.won)pen.fire(c,0,-60,40,t+3,1)}
     });
     put(m.me.y+.1,()=>dream(c));
     all.sort((a,b)=>a[0]-b[0]);for(const q of all)q[1]();
     lit(c,()=>light(c,0,-40,smooth*1.25,'255,140,50',(.16+.05*Math.sin(t*11))*glowing));
     for(const s of spins){const k=s.t/1.1;if(k<1)toy(c,s.kind,s.big?6:4,s.x+(s.big?0:k*60),s.y-Math.sin(k*Math.PI)*(s.big?60:90),(s.big?240:86)*(1-k*.5),{rot:k*(s.big?2:9),alpha:1-k*k,wash:s.t<.1?'rgba(255,255,255,.8)':''})}
     const shine=()=>{for(const s of m.shots){const r=s.big?15+s.big*4:14;lit(c,()=>light(c,s.x,s.y,r*3,'255,150,60',.7));toy(c,'fx-fire',t*18+s.x,s.x,s.y,r*3.1,{rot:(s.a||0)+Math.PI/2})}};
     for(const b of m.balls){pen.shade(c,b.x,b.y+18,9,3,.2);toy(c,'snowball',0,b.x,b.y,44,{rot:b.t*7})}
     c.restore();
     night(c,w,h);c.save();c.translate(w/2,h*.52);c.scale(K,K);c.translate(-cx,-cy);for(const f of late)f();late.length=0;shine();fx.draw(c);c.restore();sky(c,w,h);front(c,w,h)
   }
   // Dusk lies over everything the lights do not reach.
   function night(c,w,h){
     const [a0,color]=L.night,a=Math.min(1,a0+(m.storm>0?.2:0))*(1-m.spring);if(a<.02)return;const q=.25,dw=Math.ceil(w*q),dh=Math.ceil(h*q);
     if(!dark||dark.width!==dw||dark.height!==dh){dark=document.createElement('canvas');dark.width=dw;dark.height=dh}
     const x=dark.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,dw,dh);x.fillStyle='rgba('+color+','+a+')';x.fillRect(0,0,dw,dh);
     const vg=x.createRadialGradient(dw/2,dh*.5,Math.min(dw,dh)*.42,dw/2,dh*.5,Math.hypot(dw,dh)*.56);vg.addColorStop(0,'rgba(60,80,170,0)');vg.addColorStop(1,'rgba(60,80,170,'+(.42*(1-m.spring))+')');x.fillStyle=vg;x.fillRect(0,0,dw,dh);x.globalCompositeOperation='destination-out';
     const at=(X,Y,r,k)=>light(x,(w/2+(X-cx)*K)*q,(h*.52+(Y-cy)*K)*q,r*K*q,'0,0,0',k);
     for(let i=0;i<2;i++)at(0,-20,smooth*1.55,1);at(m.me.x,m.me.y-40,120+m.me.warm*.9,1);if(L.dark)for(const q of m.trees)if(q.kind==='starfir'&&!q.down)at(q.x,q.y-150*q.s,34+Math.sin(t*3+q.x)*5,.85);for(const p of m.lamps()){at(p.x,p.y-40,190,1);at(p.x,p.y-40,120,1)}for(const s of m.shots)at(s.x,s.y,60,.9);for(const s of m.stars)if(!s.got)at(s.x,s.y,46,.9);for(const p of m.pals)if(!p.free)at(p.x,p.y-40,80,.7);if(m.boss)at(m.boss.x,m.boss.y-70,170,.8);
     const was=c.globalCompositeOperation;c.globalCompositeOperation='multiply';c.drawImage(dark,0,0,w,h);c.globalCompositeOperation=was
   }
   function sky(c,w,h){
     if(host.calm())return;const gale=m.storm>0?1:0,g=m.gust.t>0?m.gust:null;
     if(m.spring>.3){for(let i=0;i<40;i++){const k=(t*(.08+i%5*.015)+i*.137)%1,x=((i*.61+Math.sin(t+i)*.04)%1)*w;c.save();c.translate(x,k*h);c.rotate(t*2+i);c.fillStyle=['#ffb6d2','#fff','#ffe08a'][i%3];c.beginPath();c.ellipse(0,0,6,3.4,0,0,T);c.fill();c.restore()}return}
     c.fillStyle='#fffffff0';for(const f of flakes){f.y+=f.v*(gale?.055:.016);f.x+=(gale?.022:g?g.x*.00009:.0008);const x=((f.x-cx*.0006)%1+1)%1,y=((f.y-cy*.0006)%1+1)%1;if(gale){c.beginPath();c.ellipse(x*w,y*h,f.r*4.4,f.r*.9,.42,0,T);c.fill()}else spot(c,x*w,y*h,f.r,'#fffffff0')}
     if(gale){const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.68);v.addColorStop(0,'rgba(225,238,255,0)');v.addColorStop(1,'rgba(225,238,255,.72)');c.fillStyle=v;c.fillRect(0,0,w,h)}
     if(g){c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=3;c.lineCap='round';const a=Math.atan2(g.y,g.x);for(let i=0;i<9;i++){const k=(t*1.3+i*.23)%1,x=w/2+(k-.5)*w*1.3*Math.cos(a)-Math.sin(a)*(i-4)*h*.13,y=h/2+(k-.5)*w*1.3*Math.sin(a)+Math.cos(a)*(i-4)*h*.13;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*40-8,y+Math.sin(a)*40-8,x+Math.cos(a)*78,y+Math.sin(a)*78);c.stroke()}}
     // cold creeps in from the edges as the warmth goes
     const cold=Math.max(0,1-m.me.warm/42);if(cold>0&&!m.done){const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.34,w/2,h/2,Math.max(w,h)*.62);v.addColorStop(0,'rgba(120,190,255,0)');v.addColorStop(1,'rgba(150,210,255,'+.8*cold*(.8+.2*Math.sin(t*6))+')');c.fillStyle=v;c.fillRect(0,0,w,h)}
   }
   function front(c,w,h){
     const px=x=>w/2+(x-cx)*K,py=y=>h*.52+(y-cy)*K;
     // how warm Dream is, beside the head
     if(!m.done){const me=m.me,x=px(me.x),y=py(me.y)-126*K;if(me.warm<97){const W0=52;pen.round(c,x-W0/2-3,y-3,W0+6,14,8);c.fillStyle='#fff';c.fill();pen.round(c,x-W0/2,y,Math.max(8,W0*me.warm/100),8,5);c.fillStyle=me.warm<30?'#5ab0ff':'#ff9a3e';c.fill()}
       if(me.logs>=m.cap())pen.tag?.(c,x,y-16,'가득!','#8a5a2a')}
     if(m.boss&&!m.done&&deep()){const b=m.boss,W0=Math.min(280,w*.6),x=w/2,y=h>w?142:92,n=HavenPlay.count?.(Math.ceil(b.hp))||Math.ceil(b.hp).toLocaleString();c.fillStyle='#070a18d8';c.beginPath();c.roundRect(x-W0/2-3,y-3,W0+6,20,10);c.fill();const g=c.createLinearGradient(0,y,0,y+14);g.addColorStop(0,'#ff8a7a');g.addColorStop(1,'#c0102c');c.fillStyle=g;c.beginPath();c.roundRect(x-W0/2,y,Math.max(14,W0*b.hp/b.full),14,7);c.fill();pen.text(c,n,x,y-13,24,'#ffe0d8','#2a0408',.2)}
     else if(m.boss&&!m.done){const b=m.boss,W0=Math.min(300,w*.62),x=w/2,y=h>w?112:70;pen.round(c,x-W0/2-4,y-4,W0+8,24,13);c.fillStyle='#fff';c.fill();pen.round(c,x-W0/2,y,W0,16,8);c.fillStyle='#e6d8ea';c.fill();pen.round(c,x-W0/2,y,Math.max(14,W0*b.hp/b.full),16,8);c.fillStyle='#e0406a';c.fill();toy(c,b.kind,0,x-W0/2-4,y+26,62)}
     pathMark(c);homePin=firstPin=null;
     // arrows for what is out of sight
     const mark=(X,Y,name,col)=>{const x=px(X),y=py(Y);if(x>20&&x<w-20&&y>70&&y<h-20)return;const a=Math.atan2(y-h/2,x-w/2),r=Math.min((w/2-38)/Math.max(.01,Math.abs(Math.cos(a))),(h/2-64)/Math.max(.01,Math.abs(Math.sin(a)))),ax=w/2+Math.cos(a)*r,ay=h/2+Math.sin(a)*r;c.fillStyle=col;c.beginPath();c.moveTo(ax+Math.cos(a)*31,ay+Math.sin(a)*31);c.lineTo(ax+Math.cos(a+.62)*22,ay+Math.sin(a+.62)*22);c.lineTo(ax+Math.cos(a-.62)*22,ay+Math.sin(a-.62)*22);c.fill();c.beginPath();c.arc(ax,ay,22,0,T);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(ax,ay,18,0,T);c.fill();if(name==='fire'){homePin={x:ax,y:ay};pen.fire(c,ax,ay+9,8,t)}else toy(c,name,0,ax,ay+14,34)};
     if(!m.done){mark(0,0,'fire','#ff7a2e');for(const p of m.pals)if(!p.free)mark(p.x,p.y-30,p.kind+'-idle','#7ab8ff');if(m.boss)mark(m.boss.x,m.boss.y-60,m.boss.kind,'#e0406a');for(const f of m.foes)if(!f.boss&&f.log)mark(f.x,f.y,'log','#8a5ad8')}
     // the first night shows where to go
     if(level<3&&!m.done&&!destination&&m.fire<2){const me=m.me,q=me.logs>=Math.min(4,m.cap())?{x:0,y:0,up:70}:m.trees.filter(t=>!t.down).map(t=>({tree:t,x:t.x,y:t.y,up:150,d:hyp(t.x-me.x,t.y-me.y)})).sort((a,b)=>a.d-b.d)[0];if(q&&!(me.chop>0)){const x=px(q.x),y=cl(py(q.y)-q.up*K-10+Math.sin(t*6)*7,96,h-60);firstPin={x,y,tree:q.tree};c.fillStyle='#fff';c.strokeStyle='#ff7a2e';c.lineWidth=5;c.lineJoin='round';c.beginPath();c.moveTo(x,y+18);c.lineTo(x-17,y-3);c.lineTo(x-7,y-3);c.lineTo(x-7,y-21);c.lineTo(x+7,y-21);c.lineTo(x+7,y-3);c.lineTo(x+17,y-3);c.closePath();c.stroke();c.fill()}}
     if(msg&&msg.txt){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.1?1-(k-1.1)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.25);c.scale(s,s);pen.text(c,msg.txt,0,0,Math.min(40,w*.095),msg.color,msg.line,.24);c.restore()}
   }
   const third=()=>P.third==='soup'?[pen.chip('soup',1.6),Math.min(2,m.soups)+'/2']:P.third==='star'?[pen.chip('star',1.5),m.found+'/3']:[pen.chip('scarf',1.6),m.froze?'×':'✓'];
   function hud(){
     const a=third(),k=m.fire>=m.top?1:m.fed/m.need();
     return '<button class="plPip plCamp" data-play="camp" aria-label="모닥불로 돌아가기" title="모닥불로 돌아가기">'+pen.chip('camp2',1.7)+'<i class="steps">'+Array.from({length:m.top},(_,i)=>'<u style="--k:'+(i<m.fire?100:i===m.fire?Math.round(k*100):0)+'%"></u>').join('')+'</i><b>'+m.me.logs+'</b></button><span>'+pen.chip('rabbit-cheer',1.8,{frame:3})+'<b>'+m.pals.filter(p=>p.free).length+'/'+m.pals.length+'</b></span><span>'+a[0]+'<b>'+a[1]+'</b></span>'
   }
   return {ready:()=>!deep()||war.ready||(waited+=.016)>20,get mood(){return deep()&&war.ready?war.mood:undefined},stick:true,model:m,tick,draw,hud,down,move,up,screen,
     cancel(){touch=destination=null},press(a){if(a==='camp')camp()},
     key(k,again){if(k!==' '&&k!=='enter')return false;if(!again)camp();return true},
     get over(){return over}}
 }
 return Object.freeze({LIT:true,model,create,goals,sheets,plan,pilot,trail,CARDS,PALS})
})();
