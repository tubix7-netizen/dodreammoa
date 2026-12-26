// 하늘을 나는 드림이: Dream flies up through five skies and breathes fire by
// itself; the hand only leads the way. Little dragons come in rows, others
// dive, shoot, burst or carry gifts; hot stones fall where a beam shows them.
// Every tenth sky belongs to a chief. The rules are a plain model that can be
// flown without a screen; play-sky-view.js draws it on the graphics card.
// The sky is W wide (x from the middle) and D deep (y up from the bottom).
globalThis.PlaySky=(()=>{
 'use strict';
 const TAU=Math.PI*2,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;
 const POWER=[1,1.4,1.85,2.4,3,3.7,4.5,5.5],RATE=.105,TALL=[6.2,11.2],WIDE=[11.6,6.4];
 // model: [picture for the book, size, flies like]
 const FOE={drake:['drake',.46],bat:['bat',.42],cloudy:['cloud',.46],jelly:['jelly',.44],ghosty:['ghost',.44],beetle:['g-foe2',.46],bomber:['g-bomb',.46],thief:['imp',.42],fishy:['fish',.42],ice:['g-shield',.50]};
 const FOLK=[{dive:'bat',shoot:'cloudy',stream:'beetle'},{dive:'fishy',shoot:'jelly',stream:'bat'},{dive:'bat',shoot:'beetle',stream:'cloudy'},{dive:'ghosty',shoot:'cloudy',stream:'jelly'},{dive:'bat',shoot:'ghosty',stream:'beetle'}];
 const LORD=['owl','jelly','golem','thunder','dragon'];
 // What a chief can do, by phase.
 const MOVES=[[['fan','fan','dive'],['fan','rain','dive'],['fan','dive','ring','rain']],[['ring','wall'],['ring','wall','call'],['swirl','wall','ring','call']],[['rain','fan'],['rain','beam','fan'],['rain','beam','ring','dive']],[['beam','fan'],['beam','swirl','call'],['beams','swirl','wall','fan']],[['fan','beam','rain'],['swirl','dive','beam','call'],['beams','swirl','rain','wall','dive']]];
 const BOONS={
   twin:['쌍둥이 불꽃','양옆으로 하나씩 더','g-icon-fire'],big:['왕불꽃','불꽃 힘 +35%','g-icon-ball'],pal:['아기 불새','곁에서 함께 쏴요','g-bird'],bolt:['번개 구슬','맞으면 옆으로 번쩍','g-icon-bolt'],
   pierce:['뚫는 불꽃','하나를 뚫고 지나가요','sword'],heart:['하트 하나','하트 +1','heart'],shield:['구름 방패','한 번 막아 줘요','shield'],pull:['왕자석','멀리서도 끌어와요','magnet'],storm:['불꽃 폭풍','폭풍이 바로 가득','star'],luck:['몰라몰라','대박 아니면 꽝','g-box-luck']};
 const plan=level=>{
   const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10,D=(level-1)/49;
   return {level,land,k,boss,D,mid:k===5,waves:boss?3:6+Math.floor(k/3)+Math.floor(land/2),hp:1+D*1.5,speed:1.7+D*.5+k*.02,safe:(boss?3:2)+(land>2),third:['all','gem','combo'][(level+land)%3],rate:boss?.6:Math.round((.7-D*.2)*10)/10,gems:boss?2:3+Math.floor(k/4),combo:boss?6+land:8+Math.floor(k*.4)+land}
 };
 const goals=level=>{const P=plan(level);return [{t:P.boss?'대장 이기기':'하늘 끝까지 날기',pic:P.boss?LORD[P.land]:'g-icon-fire'},{t:'하트 '+P.safe+'개 넘게 안 잃기',pic:'heart'},P.third==='all'?{t:'열에 '+Math.round(P.rate*10)+' 물리치기',pic:'drake'}:P.third==='gem'?{t:'별 '+P.gems+'개 모으기',pic:'star'}:{t:P.combo+'번 잇따라',pic:'g-icon-bolt'}]};

 // Which waves come, in order: something new with every land.
 function script(P,dice){
   const {land,k}=P,pool=['row','vee','stream','snake','row'];if(land+k>2)pool.push('dive','dive');if(land+k>4)pool.push('shoot');if(P.level>6)pool.push('meteor');if(P.level>11)pool.push('bomb','shoot');if(P.level>21)pool.push('ice','gap');if(P.level>31)pool.push('cross','meteor');
   const out=[];let last='';for(let i=0;i<P.waves;i++){let w=i===0?'row':pool[Math.floor(dice()*pool.length)];if(w===last&&w!=='row')w='row';if(P.mid&&i===P.waves-1)w='elite';out.push(last=w)}
   if(!P.boss&&P.waves>4)out.splice(2+Math.floor(dice()*3),0,'gift');return out
 }
 function model(level,dice,skill=[0,0,0,0],quiet=false,opt={}){
   const P=plan(level),G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'',[W,D]=opt.flat?WIDE:TALL,near=opt.flat?.62:1,cols=opt.flat?9:5;
   const hpK=P.hp*(1+rise)*(opt.flat?.72:1),might=(1+skill[0]*.07)*(1+gv('flame')),full=3+Math.floor(skill[1]/2)+(skill[1]>0)+Math.floor(gv('heart')+1e-6);
   const m={plan:P,W,D,cols,t:0,scroll:0,x:0,y:D*.16,vx:0,tx:0,ty:D*.16,hearts:full,full,safe:0,power:1+gw('flame'),shots:[],foes:[],bolts:[],drops:[],marks_:[],stones:[],beams:[],boons:{twin:0,big:0,pal:gv('bird')?1:0,bolt:0,pierce:0,pull:0},gauge:0,storm:0,dash:0,shield:gw('cloud'),magnet:0,coins:0,stars:0,kills:0,seen:0,combo:0,comboT:0,best:0,hits:0,lord:null,offer:null,done:null,events:[],met:new Set(),wave:-1,script:script(P,dice),rest:1.2,part_:0,revive:gw('heart')};
   const say=(k,o={})=>quiet?0:m.events.push({k,...o}),pick=l=>l[Math.floor(dice()*l.length)],lane=i=>(i-(cols-1)/2)*(W/cols);
   const tier=()=>cl(Math.floor(P.D*4.2+dice()*1.6),0,4);
   function foe(kind,x,y,o={}){
     const f={kind,x,y,x0:x,y0:y,t:0,r:FOE[kind]?.[1]||.5,hp:4*hpK,vx:0,vy:-P.speed*near,how:'fall',tier:0,hit:0,...o};f.hp=Math.max(1,f.hp);f.max=f.hp;f.id=m.seen++;m.foes.push(f);if(FOE[kind])m.met.add(FOE[kind][0]);return f
   }
   const row=(y=D+1,kind='drake')=>{const weak=Math.floor(dice()*cols),T=tier();for(let i=0;i<cols;i++){const t=i===weak?Math.max(0,T-1):T;foe(kind,lane(i),y,{hp:(i===weak?2.6:4.6+t*.7)*hpK,tier:t,row:true})}};
   function launch(w){
     const F=FOLK[P.land],extra=tw==='crowd'?1:0;
     if(w==='row'){row();if(P.k>5||extra)row(D+1+3.4*near)}
     else if(w==='vee'){const n=cols>6?9:5;for(let i=0;i<n;i++)foe(F.stream,(i-(n-1)/2)*W/n,D+1+Math.abs(i-(n-1)/2)*.75*near,{hp:3.2*hpK,tier:tier()})}
     else if(w==='stream'||w==='cross'){for(const s of w==='cross'||extra?[-1,1]:[pick([-1,1])])for(let i=0;i<7;i++)foe(F.stream,s*(W/2+.6),D*.9,{how:'curve',s,wait:i*.36,hp:2.4*hpK,vy:0})}
     else if(w==='snake'){for(let i=0;i<8+extra*3;i++)foe('drake',0,D+1+i*.85*near,{how:'snake',amp:W*.36,hp:3*hpK,tier:Math.min(4,tier()+i%2)})}
     else if(w==='dive'){const n=3+Math.floor(P.k/4)+extra;for(let i=0;i<n;i++)foe(F.dive,(i-(n-1)/2)*W/n,D+1+(i%2)*.8,{how:'dive',wait:.9+i*.55,hp:3.4*hpK})}
     else if(w==='shoot'){const n=2+Math.floor(P.land/2)+extra;for(let i=0;i<n;i++)foe(F.shoot,(i-(n-1)/2)*W/n,D+1,{how:'hover',stay:D*.80-(i%2)*.8*near,cool:1+i*.5,hp:9*hpK,big:1.2,r:.55})}
     else if(w==='bomb'){const n=cols>6?7:4;for(let i=0;i<n;i++)foe(i%2?'bomber':'drake',(i-(n-1)/2)*W/n,D+1+(i%2)*.5,{hp:(i%2?2:6)*hpK,tier:tier(),boom:i%2===1});row(D+2.2+near)}
     else if(w==='ice'){const open=Math.floor(dice()*cols);for(let i=0;i<cols;i++)foe(i===open?'drake':'ice',lane(i),D+1,{hp:(i===open?4:22)*hpK,tier:tier(),row:true});for(let i=0;i<3;i++)foe(F.dive,lane(Math.floor(dice()*cols)),D+3+i,{how:'dive',wait:2+i*.6,hp:3*hpK})}
     else if(w==='gap'){for(let j=0;j<3;j++){const g=Math.floor(dice()*cols);for(let i=0;i<cols;i++)if(i!==g)foe('drake',lane(i),D+1+j*2.5*near,{hp:3.6*hpK,tier:tier(),row:true})}}
     else if(w==='meteor'){for(let i=0;i<4+Math.floor(P.D*4)+extra*2;i++)stone(i*.62,i%3===1?m.x:lane(Math.floor(dice()*cols)));for(let i=0;i<4;i++)foe(F.stream,lane(Math.floor(dice()*cols)),D+1.5+i*1.5*near,{hp:2.6*hpK})}
     else if(w==='gift'){for(let i=0;i<(tw==='gold'?3:1);i++)foe('thief',pick([-1,1])*W*.3,D+1+i,{how:'run',wait:0,hp:14*hpK,r:.5,big:1.15,gift:true,life:8})}
     else if(w==='elite')foe(F.shoot,0,D+1.4,{how:'hover',stay:D*.76,cool:1.2,hp:(95-P.D*22)*hpK,r:1.0,big:2.4,elite:true})
     // one of every wave carries a star, one a bit of fire
     const l=m.foes.filter(f=>f.t===0&&!f.gem&&f.kind!=='ice');if(l.length&&w!=='gift'&&w!=='elite'){pick(l).star=true;if(m.wave%2===0||m.power<2)pick(l).orb=true}
   }
   const stone=(wait,x)=>m.stones.push({x:cl(x,-W/2+.5,W/2-.5),t:-wait,warn:1.05,y:D+1,r:.52});
   const beam=(x,wait=0,w=.62)=>m.beams.push({x:cl(x,-W/2+.4,W/2-.4),t:-wait,warn:1.1,on:.65,w});
   const bolt=(x,y,a,v=3.1,o={})=>{if(m.bolts.length<130)m.bolts.push({x,y,vx:Math.cos(a)*v*near,vy:Math.sin(a)*v*near,r:.15,...o})},aim=(x,y)=>Math.atan2(m.y-y,m.x-x);
   function drop(kind,x,y,o={}){m.drops.push({kind,x,y,vx:(dice()-.5)*1.6,vy:1.6+dice(),t:0,...o})}
   const coins=(x,y,n)=>{for(let i=0;i<n;i++)drop('coin',x,y)};
   function fell(f,by=''){
     f.gone=true;if(f.mini)return;m.kills++;m.combo++;m.comboT=1.9;m.best=Math.max(m.best,m.combo);m.gauge=Math.min(1,m.gauge+(f.elite?.3:.030)*(1+skill[3]*.10)*(1+gv('star')));
     say('fell',{x:f.x,y:f.y,kind:f.kind,big:f.big||1,tier:f.tier,boom:f.boom,elite:f.elite,combo:m.combo,by});if(m.combo%10===0)say('combo',{n:m.combo});
     coins(f.x,f.y,f.elite?10:f.gift?0:1);if(f.star)drop('star',f.x,f.y);if(f.orb)drop('orb',f.x,f.y);
     if(f.gift){m.met.add('g-box-luck');say('gift',{x:f.x,y:f.y});const r=dice();if(r<.16){say('empty',{x:f.x,y:f.y})}else drop(r<.38?'dash':r<.56?'heart':r<.74?'magnet':r<.88?'shield':'orb',f.x,f.y),coins(f.x,f.y,tw==='gold'?12:7)}
     else if(dice()<gv('cloud'))drop('shield',f.x,f.y);else if(dice()<.035+skill[2]*.006)drop(pick(['magnet','shield','dash','orb']),f.x,f.y);
     if(f.boom)for(const g of m.foes)if(!g.gone&&hyp(g.x-f.x,g.y-f.y)<2.2)hurt(g,16*hpK,'boom')
   }
   function hurt(f,d,by=''){if(f.gone||f.y>D+.3&&!by)return false;f.hp-=d;f.hit=.12;if(f.hp<=0){fell(f,by);return true}return false}
   const force=()=>POWER[Math.min(7,m.power-1)]*.78*might*(1+m.boons.big*.35);
   function fire(){
     const p=Math.min(8,m.power),d=force(),lanes=[0];if(p>=3)lanes.splice(0,1,-.17,.17);const each=d/lanes.length;
     for(const q of lanes)m.shots.push({x:m.x+q,y:m.y+.45,vx:0,vy:12*near,d:each,r:.16+p*.012,p,pierce:m.boons.pierce});
     for(let i=0;i<m.boons.twin;i++)for(const s of[-1,1])m.shots.push({x:m.x+s*(.32+i*.2),y:m.y+.2,vx:s*(1.7+i*1.5),vy:12*near,d:d*.38,r:.13,p:2,pierce:0});
     say('shot')
   }
   function pal(i){const s=i%2?-1:1,f=nearest(m.x+s*.9,m.y,7);if(!f)return;m.shots.push({x:m.x+s*.95,y:m.y-.1,vx:s*1.5,vy:7*near,d:force()*(.55+gv('bird')),r:.13,p:1,pierce:0,home:f,bird:true})}
   const nearest=(x,y,r,not)=>{let b=null,q=r;for(const f of m.foes){if(f.gone||f===not||f.y>D)continue;const d=hyp(f.x-x,f.y-y);if(d<q){q=d;b=f}}return b||(m.lord&&!m.lord.gone&&m.lord!==not&&m.lord.y<D?m.lord:null)};
   function wound(why){
     if(m.inv>0||m.dash>0||m.storm>0||m.done)return;
     if(m.shield>0){m.shield--;m.inv=1.1;say('block');return}
     m.hearts--;m.hits++;m.inv=1.7;m.combo=0;m.power=Math.max(1+gw('flame'),m.power-1);say('ouch',{why});for(const b of m.bolts)if(hyp(b.x-m.x,b.y-m.y)<2.4)b.gone=true;
     if(m.hearts<=0){if(m.revive>0){m.revive--;m.hearts=2;m.inv=3;say('rise')}else{m.done={won:false,why};say('lost')}}
   }
   m.useStorm=()=>{if(m.gauge<1||m.done||m.storm>0)return false;m.gauge=0;m.storm=1.5+gw('star')*.4;m.stormT=0;say('storm');return true};
   function lordStart(){const h=(P.land===0?210:195+P.land*19)*hpK*(tw?1.1:1);m.lord={kind:LORD[P.land],x:0,y:D+2.6,t:0,hp:h,max:h,r:1.15,hit:0,phase:0,cool:2,act:'',at:0,lord:true};m.met.add(LORD[P.land]);say('lord')}
   function lordStep(L,dt){
     L.t+=dt;L.hit=Math.max(0,L.hit-dt);const home=D*(opt.flat?.76:.80);if(L.y>home+.05&&!L.act){L.y+=(home-L.y)*Math.min(1,dt*1.8);return}
     const ph=L.hp>L.max*.66?0:L.hp>L.max*.33?1:2;if(ph>L.phase){L.phase=ph;L.act='';L.cool=1.5;m.bolts=[];say('phase',{x:L.x,y:L.y,n:ph});coins(L.x,L.y,8);drop(ph===1?'orb':'shield',L.x,L.y);drop('star',L.x,L.y);return}
     if(!L.act){L.x+=(Math.sin(L.t*.55)*W*.27-L.x)*Math.min(1,dt*1.4);L.y+=(home+Math.sin(L.t*1.3)*.2-L.y)*Math.min(1,dt*2);if((L.cool-=dt)<=0){const l=MOVES[P.land][ph];L.act=l[L.turn=((L.turn??-1)+1)%l.length];L.at=0;L.n=0;L.aim=m.x;say('wind',{act:L.act});}return}
     L.at+=dt;const a=L.act,w=.55,end=c=>{L.act="";L.cool=c-ph*.25};
     if(L.at<w)return;const n=L.at-w,again=(e,max,f)=>{while(L.n<max&&n>=L.n*e)f(L.n++);return L.n>=max};
     if(a==='fan'){if(again(.55,2+ph,i=>{const c=3+ph*2,A=aim(L.x,L.y);for(let j=0;j<c;j++)bolt(L.x,L.y-.7,A+(j-(c-1)/2)*.24,3.1+P.D);say('spit',{x:L.x,y:L.y})}))end(1.7)}
     else if(a==='ring'){if(again(.8,1+ph,i=>{const c=12+ph*3;for(let j=0;j<c;j++)bolt(L.x,L.y,(j+i*.5)/c*TAU,2.5+P.D*.6);say('spit',{x:L.x,y:L.y,big:1})}))end(1.8)}
     else if(a==='swirl'){if(again(.085,30+ph*6,i=>{for(const s of[0,Math.PI])bolt(L.x,L.y,-Math.PI/2+s+Math.sin(i*.13)*2.4+i*.05,2.6);if(i%4===0)say('spit',{x:L.x,y:L.y,small:1})}))end(1.6)}
     else if(a==='wall'){if(again(1.15,2+(ph>1),i=>{const c=cols+3,g=1+Math.floor(dice()*(c-3));for(let j=0;j<c;j++)if(j!==g&&j!==g+1)bolt((j-(c-1)/2)*W/c,L.y-.4,-Math.PI/2,2.5+P.D*.5);say('spit',{x:L.x,y:L.y,big:1})}))end(1.9)}
     else if(a==='rain'){if(again(.42,4+ph*2,i=>stone(0,i%2?m.x:lane(Math.floor(dice()*cols)))))end(1.6)}
     else if(a==='beam'){if(again(.9,1+ph,i=>beam(m.x)))end(2)}
     else if(a==='beams'){if(again(1.5,2,i=>{const g=Math.floor(dice()*cols);for(let j=0;j<cols;j++)if(Math.abs(j-g)>(cols>6?1:.5)&&(j+i)%(cols>6?2:1)===0)beam(lane(j),0,.42)}))end(2.4)}
     else if(a==='call'){if(again(1,1,()=>launch(pick(['vee','dive','stream']))))end(2.6)}
     else if(a==='dive'){if(L.n===0){L.n=1;L.aim=m.x;say('mark',{x:m.x})}const q=n;L.warn=q<.75?q/.75:0;if(q<.75)L.x+=(L.aim-L.x)*Math.min(1,dt*7);else if(q<1.35){if(L.n===1){L.n=2;say('dash')}const k=(q-.75)/.6;L.y=home+(m.D*.12-home)*Math.sin(k*Math.PI/2)**2}else if(q<2.3)L.y+=(home-L.y)*Math.min(1,dt*5);else end(1.3)}
   }
   const CARD=()=>{const l=Object.keys(BOONS).filter(k=>k!=='luck'&&!(k==='pierce'&&m.boons.pierce>1)&&!(k==='pull'&&m.boons.pull)&&!(k==='heart'&&m.hearts>=m.full+2)&&!(k==='pal'&&m.boons.pal>3)),o=[];while(o.length<2){const k=pick(l);if(!o.includes(k))o.push(k)}o.splice(Math.floor(dice()*3),0,'luck');return o};
   function gain(k){if(k==='heart')m.hearts++;else if(k==='shield')m.shield++;else if(k==='storm')m.gauge=1;else m.boons[k]++}
   m.choose=(i,auto=false)=>{const k=m.offer?.[i];m.offer=null;if(!k)return;if(k!=='luck'){gain(k);say('boon',{good:true,id:k,auto});return}if(dice()<.45){say('boon',{good:false,id:k});return}m.power=Math.min(8,m.power+2);gain(pick(['twin','big','pal']));say('boon',{good:true,id:k,jack:true})};
   m.lead=(x,y)=>{m.tx=cl(x,-W/2+.35,W/2-.35);m.ty=cl(y,.55,D*.72)};
   function take(q){
     if(q.kind==='coin'){m.coins+=1;m.gauge=Math.min(1,m.gauge+.003)}else if(q.kind==='star'){m.stars++;m.coins+=3}else if(q.kind==='orb'){if(m.power<8)m.power++;else{m.coins+=5;m.gauge=1}}
     else if(q.kind==='heart'){if(m.hearts<m.full+2)m.hearts++}else if(q.kind==='shield')m.shield=Math.min(3,m.shield+1);else if(q.kind==='magnet')m.magnet=9;else if(q.kind==='dash'){m.dash=3.2;m.bolts=[]}
     say('take',{kind:q.kind,x:q.x,y:q.y,power:m.power})
   }
   m.step=(dt,stick)=>{
     if(m.done||m.offer||!(dt>0))return;dt=Math.min(.05,dt);m.t+=dt;if(hyp(m.x-(m.restX??9),m.y-(m.restY??9))>.9){m.restX=m.x;m.restY=m.y;m.idle=0}else if(level>4&&(m.idle=(m.idle||0)+dt)>3.4&&!m.offer){m.idle=.9;stone(0,m.x)}
     if(stick&&(stick.x||stick.y))m.lead(m.x+stick.x*9*dt+(m.tx-m.x)*0,m.y-stick.y*8*dt);
     const ox=m.x,q=1-Math.exp(-dt*22),dx=(m.tx-m.x)*q,dy=(m.ty-m.y)*q,l=hyp(dx,dy),lim=(20+skill[2]*.5)*dt*(1+gv('wing')),f=l>lim?lim/l:1;m.x+=dx*f;m.y+=dy*f;m.vx+=((m.x-ox)/dt-m.vx)*Math.min(1,dt*14);
     m.scroll+=dt*(m.dash>0?9:2.4);for(const k of['inv','dash','magnet','comboT'])if(m[k]>0)m[k]=Math.max(0,m[k]-dt);else m[k]=0;if(m.comboT<=0)m.combo=0;
     // --- the storm
     if(m.storm>0){m.storm-=dt;m.stormT=(m.stormT||0)-dt;if(m.stormT<=0){m.stormT=.12;m.bolts=[];for(const g of m.foes)if(!g.gone&&g.y<D+.5)hurt(g,3.4*force(),'storm');if(m.lord&&m.lord.y<D){m.lord.hp-=3.0*force();m.lord.hit=.1}}}
     // --- shots
     if((m.gun=(m.gun||0)-dt)<=0&&(m.foes.length||m.lord||m.rest>0)){m.gun=RATE/(1+skill[2]*0);fire()}
     if(m.boons.pal&&(m.palT=(m.palT||0)-dt)<=0){m.palT=.55-gw('bird')*.12;for(let i=0;i<m.boons.pal;i++)pal(i)}
     for(const s of m.shots){
       if(s.home&&!s.home.gone){const a=Math.atan2(s.home.y-s.y,s.home.x-s.x),v=10*near;s.vx+=(Math.cos(a)*v-s.vx)*Math.min(1,dt*8);s.vy+=(Math.sin(a)*v-s.vy)*Math.min(1,dt*8)}
       s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.y>D+.6||Math.abs(s.x)>W/2+1||s.y<-1){s.gone=true;continue}
       for(const g of m.foes){if(g.gone||g===s.last||Math.abs(g.x-s.x)>g.r+s.r||Math.abs(g.y-s.y)>g.r+.25||g.y>D+.3)continue;
         const by=hurt(g,s.d);say('hit',{x:s.x,y:g.y-g.r*.6,kind:g.kind,dead:by});if(m.boons.bolt&&dice()<.22+m.boons.bolt*.12){const z=nearest(g.x,g.y,3.2,g);if(z){if(z.lord){z.hp-=s.d*1.4;z.hit=.1}else hurt(z,s.d*1.4,'bolt');say('bolt',{x:g.x,y:g.y,a:z.x,b:z.y})}}
         if(s.pierce-->0){s.last=g;s.d*=.8}else{s.gone=true;break}}
       const L=m.lord;if(!s.gone&&L&&hyp(L.x-s.x,L.y-s.y)<L.r+s.r&&L.y<D+.4){L.hp-=s.d;L.hit=.08;s.gone=true;m.gauge=Math.min(1,m.gauge+.0016*(1+skill[3]*.1)*(1+gv('star')));say('hit',{x:s.x,y:s.y+.3,lord:true})}
     }
     m.shots=m.shots.filter(s=>!s.gone);
     // --- those who come
     const me=.20;
     for(const g of m.foes){
       if(g.gone)continue;g.t+=dt;g.hit=Math.max(0,g.hit-dt);const s=tw==='rush'?1.28:1;
       if(g.wait>0&&g.how==='curve'){g.wait-=dt;continue}
       if(g.how==='fall')g.y+=g.vy*dt*s;else if(g.how==='snake'){g.y+=g.vy*dt*s*.95;g.x=Math.sin(g.y0*.55+g.t*1.5)*g.amp}
       else if(g.how==='curve'){g.a=(g.a||0)+dt*s;const k=g.a*.42;g.x=g.s*(W/2+.6)*Math.cos(k*Math.PI);g.y=D*.9-k*D*.62+Math.sin(k*TAU)*.5;if(k>1.25)g.out=true}
       else if(g.how==='dive'){if(g.state!==1){const y=D*.84;g.y+=(y-g.y)*Math.min(1,dt*2.4);g.x+=Math.sin(g.t*2+g.id)*.3*dt;if((g.wait-=dt)<=0){g.state=1;g.lock=.5;g.ax=m.x;say('aim',{x:g.x,y:g.y})}}else if(g.lock>0){g.lock-=dt;if(g.lock<=0){const A=Math.atan2(m.y-g.y,m.x-g.x);g.vx=Math.cos(A)*(5.2+P.D*.9)*near;g.vy=Math.min(-3.5*near,Math.sin(A)*(5.2+P.D*.9)*near);say('dive',{x:g.x,y:g.y})}}else{g.x+=g.vx*dt*s;g.y+=g.vy*dt*s}}
       else if(g.how==='hover'){if(g.t<(g.elite?40:11)){g.y+=(g.stay-g.y)*Math.min(1,dt*1.7);g.x=cl(g.x0+Math.sin(g.t*.9+g.id)*W*(g.elite?.28:.10),-W/2+.5,W/2-.5);if((g.cool-=dt)<=0&&g.y<D){g.cool=(g.elite?1.5:2.5)-P.D*.6;const A=aim(g.x,g.y),c=g.elite?5:P.land>1?3:1;for(let j=0;j<c;j++)bolt(g.x,g.y-.3,A+(j-(c-1)/2)*.26,2.9+P.D);say('spit',{x:g.x,y:g.y,small:!g.elite})}}else g.y-=3*dt}
       else if(g.how==='run'){g.y+=(D*.74-g.y)*Math.min(1,dt*1.5);g.x=Math.sin(g.t*1.5+g.id*2.2)*W*.38;if(g.t>g.life){g.y+=6*dt*(g.t-g.life)*3;if(g.y>D+1){g.out=true}}}
       if(g.y<-1||g.out){g.gone=true;continue}
       if(hyp(g.x-m.x,(g.y-m.y))<g.r*.80+me){if(m.dash>0){hurt(g,999*hpK,'dash')}else if(!(m.inv>0)){wound('foe');if(!g.elite)hurt(g,12*hpK,'ram')}}
     }
     m.foes=m.foes.filter(g=>!g.gone);
     for(const b of m.bolts){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y<-.5||b.y>D+1||Math.abs(b.x)>W/2+.7)b.gone=true;else if(!b.gone&&hyp(b.x-m.x,b.y-m.y)<b.r+me-.04){b.gone=true;wound('bolt')}else if(!b.near&&hyp(b.x-m.x,b.y-m.y)<.62){b.near=true;m.gauge=Math.min(1,m.gauge+.012);say('graze',{x:b.x,y:b.y})}}
     m.bolts=m.bolts.filter(b=>!b.gone);
     for(const s of m.stones){const was=s.t;s.t+=dt;if(was<0&&s.t>=0)say('warn',{x:s.x});if(s.t>s.warn){if(!s.fly){s.fly=true;say('stone',{x:s.x})}s.y-=13*near*dt;if(hyp(s.x-m.x,s.y-m.y)<s.r*.85+me){wound('stone')}if(s.y<-1.5)s.gone=true}}
     m.stones=m.stones.filter(s=>!s.gone);
     for(const s of m.beams){const was=s.t;s.t+=dt;if(was<0&&s.t>=0)say('warn',{x:s.x,beam:1});if(was<=s.warn&&s.t>s.warn)say('beam',{x:s.x});if(s.t>s.warn&&s.t<s.warn+s.on&&Math.abs(s.x-m.x)<s.w*.62+me*.6)wound('beam');if(s.t>s.warn+s.on)s.gone=true}
     m.beams=m.beams.filter(s=>!s.gone);
     const pull=(m.magnet>0||m.dash>0?9:.95+m.boons.pull*1.5+gv('wing')*4+gw('wing')*.5)*(m.done?9:1);
     for(const q of m.drops){q.t+=dt;const d=hyp(q.x-m.x,q.y-m.y);if(q.t>.25&&(d<pull||q.go)){q.go=true;const v=12*dt+q.t*.02;q.x+=(m.x-q.x)/(d||1)*Math.min(d,v);q.y+=(m.y-q.y)/(d||1)*Math.min(d,v)}else{q.vy=Math.max(-2.1*near,q.vy-6*dt);q.x=cl(q.x+q.vx*dt,-W/2+.3,W/2-.3);q.vx*=1-dt*1.5;q.y+=q.vy*dt}if(d<.42){q.gone=true;take(q)}else if(q.y<-.6)q.gone=true}
     m.drops=m.drops.filter(q=>!q.gone);
     // --- the chief, and what comes next
     const L=m.lord;if(L){lordStep(L,dt);if(hyp(L.x-m.x,L.y-m.y)<L.r*.72+me)wound('lord');if(L.hp<=0){L.gone=true;m.lord=null;m.bolts=[];m.beams=[];m.stones=[];for(const g of m.foes)hurt(g,1e6,'storm');m.kills++;say('beaten',{x:L.x,y:L.y});coins(L.x,L.y,24);finish()}}
     else if(!m.done&&!m.over){
       const busy=m.foes.some(g=>g.how==='hover'||g.how==='run'||g.y>D*.42||g.how==='curve'||g.how==='dive'&&g.y>D*.3)||m.stones.some(s=>s.t<0);
       if(!busy)m.rest-=dt;
       if(!busy&&m.rest<=0){
         m.wave++;m.part_=Math.max(m.part_,m.wave/(m.script.length+(P.boss?3:0)));m.rest=.55;
         if(m.wave===Math.ceil(m.script.length/2)&&!m.gave){m.gave=true;m.offer=CARD();if(PlayLuck.holds(level)){m.wave--;say('offer');return}m.choose(m.offer.findIndex(k=>k!=='luck'),true)}
         if(m.wave<m.script.length){launch(m.script[m.wave]);say('wave',{n:m.wave,kind:m.script[m.wave]})}
         else if(P.boss){if(!m.lordCame){m.lordCame=true;lordStart()}}else if(!m.foes.length)finish();else m.wave--
       }
     }
     if(m.over&&(m.over-=dt)<=0){m.done={won:true};say('won')}
   };
   function finish(){if(m.over)return;m.over=1.6;m.dash=0;for(const q of m.drops)q.go=true}
   m.part=()=>m.lord?.6+.4*(1-m.lord.hp/m.lord.max):m.part_*(P.boss?1:.95);
   m.marks=()=>{const w=!!m.done?.won;return [w,w&&m.hits<=P.safe,w&&(P.third==='all'?m.kills>=m.seen*P.rate:P.third==='gem'?m.stars>=P.gems:m.best>=P.combo)].map(v=>v?1:0)};
   return m
 }
 // A pair of eyes that flies by itself: away from what will hit, under what can be hit.
 function pilot(m,care=1,max=400){
   let next=0,aim=[0,m.y];const D=m.D,W=m.W;
   while(!m.done&&m.t<max){
     if(m.offer){m.choose(m.offer.findIndex(k=>k!=='luck'));continue}
     if((next-=1/30)<=0){next=.07;let best=1e9;
       for(let i=0;i<=12;i++)for(const y of[D*.10,D*.17,D*.26,D*.36]){
         const x=(i/12-.5)*(W-.8);let c=Math.abs(x-m.x)*.10+Math.abs(y-D*.15)*.10;
         for(let q=1;q<=6;q++){const t=q*.13,k=Math.min(1,t*20/(Math.hypot(x-m.x,y-m.y)||1)),px=m.x+(x-m.x)*k,py=m.y+(y-m.y)*k;
           for(const b of m.bolts){const d=Math.hypot(b.x+b.vx*t-px,b.y+b.vy*t-py);if(d<.75)c+=(.8-d)*14*care}
           for(const g of m.foes){const vy=g.how==='fall'||g.how==='snake'?g.vy:g.how==='dive'&&g.state===1&&g.lock<=0?g.vy:0,vx=vy===g.vy?g.vx:0,d=Math.hypot(g.x+vx*t-px,g.y+vy*t-py);if(d<g.r+.55)c+=(g.r+.7-d)*18*care}
           if(m.lord){const d=Math.hypot(m.lord.x-px,m.lord.y-py);if(d<1.9)c+=(2-d)*14}
         }
         for(const s of m.stones)if(s.t>-.1&&Math.abs(s.x-x)<.95)c+=9*care;for(const s of m.beams)if(s.t>-.1&&Math.abs(s.x-x)<s.w+.4)c+=14*care;if(m.lord?.act==='dive'&&m.lord.at<1.95&&Math.abs(m.lord.aim-x)<1.7)c+=16*care;
         let g0=9;for(const g of m.foes)if(g.y>y&&g.y<D){const d=Math.abs(g.x-x),near=g.kind==='ice'?3:(D-g.y)*.05+(g.gift?-1.2:0)+(g.row?g.hp/g.max*.4:0);g0=Math.min(g0,d*1.1+near)}if(m.lord)g0=Math.min(g0,Math.abs(m.lord.x-x)*.9);c+=Math.min(3,g0);
         for(const q of m.drops)c-=Math.max(0,1-Math.hypot(q.x-x,q.y-y))*(q.kind==='coin'?.35:1.6);
         if(c<best){best=c;aim=[x,y]}}
       if(m.gauge>=1&&(m.lord||m.foes.length>4||m.bolts.length>14))m.useStorm()}
     m.lead(...aim);m.step(1/30,null)
   }
   return m
 }
 const sheets=()=>['pl-dream','pl-kit','pl-mobs','pl-bossa','pl-bossb','pl-snow','gate-folk','gate-big','gate-toys'];

 // ---------------------------------------------------------------- picture
 const PITCH=1.02,SP=Math.sin(PITCH),CP=Math.cos(PITCH),ONE=60,point=(x,h,z)=>[x*ONE,-(z*SP+h*CP)*ONE];
 const LOOK=[['#5ab4f4','#d8f2ff','#ffffff'],['#1c86c0','#8fe6e8','#ffffff'],['#8a5ad0','#ffb890','#ffe4c8'],['#1c2468','#6a70d0','#a8b0ff'],['#2a0c1a','#a03a24','#ff8a4a']];
 function create(host){
   const {pen,level,skill,first}=host,{toy,text}=pen,flatRoom=globalThis.innerWidth>globalThis.innerHeight*1.02;
   const m=model(level,HavenPlay.dice(host.seed??level*61+17),skill,false,{...host.opt,flat:flatRoom}),P=m.plan,fx=host.sparks(260),V={cz:m.D/2,u:60,oy:300},later=[];
   let t=0,W=390,HH=800,hold=null,msg=null,over=null,tip='',tipT=0,shown=0,shotT=0,hitT=0,coinT=0,coinN=0,button={x:0,y:0,r:34,k:0},bar=1;
   const pt=(x,h,y)=>point(x,h,y),screen=(x,y)=>{const [a,b]=pt(x,0,y),[,q]=pt(0,0,V.cz);return [W/2+a*V.u/ONE,V.oy+(b-q)*V.u/ONE]};
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec},wait=(s,f)=>later.push([s,f]);
   const me={m,P,light:host.light,fx,pt,ONE,SP,PITCH,wide:flatRoom,gun:0,dt:0,glad:false,over:c=>{const [,q]=pt(0,0,V.cz);c.translate(W/2,V.oy);c.scale(V.u/ONE,V.u/ONE);c.translate(0,-q)}};
   const war=host.light&&globalThis.PlaySkyway?PlaySkyway.create(me):null,deep=()=>war&&!war.lost&&!!host.light;
   const NEWS={1:'손가락으로 이리저리 끌어요!',3:'불꽃 구슬을 먹으면 세져요',4:'빨간 줄이 보이면 비켜요!',7:'불기둥이 뜨면 돌이 떨어져요',11:'폭탄 심술이를 터뜨려요!',21:'얼음 말고 빈틈으로!',10:'대장이 와요!'};if(NEWS[level])teach(NEWS[level],6);
   const spark=(x,y,n,c)=>{if(!deep())fx.burst(x,y,n,{color:c||['#ffe14a','#fff','#ff9a4a'],speed:190,r:5})};
   function heard(){
     for(const e of m.events.splice(0)){
       const [x,y]=e.x!=null?pt(e.x,.2,e.y??m.D*.5):[0,0];
       switch(e.k){
         case 'shot':me.gun=1;if(shotT<=0){shotT=.27;host.sound('sweep',.12)}break;
         case 'hit':if(hitT<=0){hitT=.055;host.sound(e.lord||e.kind==='ice'?'stone':'pop',.2)}if(deep()){war.spark(x,y,e.lord?3:2,['#ffd86a','#fff'],150);war.air.emit({kind:host.light.KIND.GLINT,x,y,s0:13,s1:4,life:.12,rot:Math.random()*3,color:'#fff0b0'})}else fx.burst(x,y,2,{color:'#fff',speed:120,r:3});break;
         case 'fell':host.sound(e.elite?'roar':'pop',e.elite?1:Math.min(8,1+e.combo%8));if(e.boom||e.elite){host.sound('hammer');host.shake(e.elite?18:9);host.flash(.2);host.buzz(24)}else{host.kick(0,.8);if(e.combo%4===0)host.buzz(8)}if(e.by==='ram')host.sound('knock');if(deep())war.fell(e);else fx.impact(x,y,e.big>1.5?70:34,{color:'#ff9a3a'});if(e.elite){host.slow(.35);host.punch(.03)}break;
         case 'combo':fx.say(...pt(m.x,1.2,m.y),e.n+'번!',27,'#ffe14a','#a04a10');host.sound('twinkle');break;
         case 'bolt':if(deep())war.bolt(e);break;
         case 'graze':host.sound('swish',.3);if(deep())war.spark(x,y,3,'#ff9ac0',110);break;
         case 'spit':host.sound(e.big?'ignite':'boing',e.small?.25:.5);if(deep())war.ring(e.x,e.y-.4,e.small?26:54,'#ff3a7a');break;
         case 'warn':host.sound('clock',.8);break;case 'stone':host.sound('ignite');host.shake(5);break;
         case 'beam':host.sound('knock');host.sound('ignite');host.shake(14);host.flash(.25);host.buzz(40);break;
         case 'aim':host.sound('clock',.6);break;case 'dive':host.sound('swish');break;
         case 'gift':host.sound('gift');host.punch(.02);fx.rays(x,y,90,'#ffd84a',.6);break;case 'empty':host.sound('invalid');fx.say(x,y-24,'꽝!',30,'#e0c8ff','#4a2a7a');break;
         case 'take':if(e.kind==='coin'){if(coinT<=0){coinT=.05;host.sound('collect',.5)}if(deep()&&Math.random()<.5)war.spark(x,y,2,'#ffe06a',90)}else{const T={star:['별!','#ffe14a','#a05a10'],orb:[m.power>=8?'불꽃 가득!':'불꽃 +1','#ffb04a','#8a2a10'],heart:['하트!','#ff9ac0','#8a1a4a'],shield:['방패!','#a8e4ff','#1a4a8a'],magnet:['왕자석!','#ff9ab0','#8a1a3a'],dash:['돌진!','#9affea','#0a5a5a']}[e.kind];host.sound(e.kind==='star'?'twinkle':'power');host.punch(.014);host.buzz(16);fx.say(...pt(m.x,e.kind==='star'?1.9:1.3,m.y),T[0],25,T[1],T[2]);if(deep()){war.ring(m.x,m.y,95,T[1]);war.spark(...pt(m.x,.2,m.y),14,[T[1],'#fff'],260)}else spark(x,y,14);if(e.kind==='dash'){host.flash(.3);host.sound('jump')}}break;
         case 'block':host.sound('stone');host.sound('boing');host.shake(6);fx.say(...pt(m.x,1.3,m.y),'막았다!',24,'#a8e4ff','#1a4a8a');if(deep())war.ring(m.x,m.y,120,'#6ac8ff');break;
         case 'ouch':host.sound('invalid');host.sound('knock');host.shake(18);host.flash(.45);host.slow(.3);host.buzz(70);if(deep())war.blast(m.x,m.y,ONE*1.1,'#ff3a4a',.2);else fx.impact(...pt(m.x,.2,m.y),60,{color:'#ff3a4a'});break;
         case 'rise':host.sound('power');host.sound('win');host.flash(.6);shout('다시 일어나요!','#ff5a9a');break;
         case 'storm':host.sound('roar');host.sound('ignite');host.sound('hammer');host.flash(.7);host.shake(24);host.punch(.05);host.buzz(80);shout('불꽃 폭풍!','#ff5a1a','#fff2c0');break;
         case 'wave':if(e.kind==='elite'){shout('커다란 심술이!','#a04ae0');host.sound('roar')}else if(e.kind==='gift')host.sound('squeak');break;
         case 'lord':host.sound('roar');host.shake(16);shout('대장이 나타났다!','#e0305a');break;
         case 'phase':host.sound('roar');host.shake(18);host.flash(.4);host.slow(.4);if(deep())war.blast(e.x,e.y,ONE*2,'#ff3a2a',.3);shout(e.n>1?'화가 났어요!':'으르렁!','#ff4a3a');break;
         case 'wind':host.sound('clock',.5);break;case 'mark':host.sound('roar',.5);break;case 'dash':host.sound('jump');host.shake(12);break;
         case 'beaten':host.sound('win');host.sound('hammer');host.flash(.8);host.shake(26);host.slow(.9);host.buzz(120);for(let i=0;i<9;i++)wait(i*.11,()=>{const X=e.x+(Math.random()-.5)*2.4,Y=e.y+(Math.random()-.5)*2;host.sound('stone');if(deep())war.blast(X,Y,ONE*(.9+Math.random()),i%2?'#ff6a1a':'#ffd03a',.3);else fx.impact(...pt(X,.2,Y),60,{color:'#ffb03a'})});shout('대장을 이겼다!','#ff8a1e');break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.jack)shout('대박!','#ffab1c');else if(e.auto)shout(BOONS[e.id][0]+'!','#ff8a2e');if(e.good&&deep())war.ring(m.x,m.y,150,'#ffe27a');break;
         case 'won':host.sound('win');host.sound('cheer');me.glad=true;if(!P.boss)shout('하늘 끝까지 왔다!','#ff9a1e');for(let k=0;k<6;k++)wait(k*.2,()=>fx.burst(...pt((Math.random()-.5)*m.W,1,Math.random()*m.D),26,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60}));break;
         case 'lost':host.sound('lose');break
       }
     }
   }
   function tick(dt,stick,w,h){
     W=w;HH=h;const wide=w>h*1.02;
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:k==='luck'})),i=>{m.choose(i);heard()},'하늘 선물 하나!');
     t+=dt;me.dt=dt;me.gun=Math.max(0,me.gun-dt*9);shotT-=dt;hitT-=dt;coinT-=dt;tipT=Math.max(0,tipT-dt);button.k=Math.max(0,button.k-dt*5);if(msg&&(msg.t+=dt)>1.6)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();fx.tick(dt);war?.tick(dt);if(!m.done)m.step(dt,stick);else m.scroll+=dt*2.4;heard();
     if(m.gauge>=1&&!m.told){m.told=true;teach('불꽃 단추를 눌러요!',4)}
     const top=wide?66:112,u=Math.min((w-(wide?170:0))/(m.W+.1),(h-top-6)/((m.D+.3)*SP));V.u=u;V.oy=top+(h-top)/2+(wide?4:10);
     const s=m.lord;if(s)bar+=(Math.max(0,s.hp/s.max)-bar)*Math.min(1,dt*9);
     button.r=wide?40:36;button.x=w-button.r-14;button.y=h-button.r-(wide?18:26);
     if(m.done&&!over)over=m.done.won?{won:true,marks:m.marks(),coins:m.coins,met:[...m.met],title:P.boss?'하늘을 지켰어요!':'훨훨 날았어요!',wait:1700}:{won:false,met:[...m.met],title:'앗, 떨어졌어요!',part:m.part(),line:'',pic:'dream-dizzy',wait:1100}
   }
   const press=()=>{button.k=1;if(!m.useStorm())host.sound('swish');heard()},inside=(x,y)=>Math.hypot(x-button.x,y-button.y)<button.r*1.25;
   const grab=(x,y)=>{if(!inside(x,y)||m.gauge<1)return false;press();return true};
   function down(x,y){hold={x,y,tx:m.x,ty:m.y}}
   function move(x,y){if(!hold||!(V.u>0))return;
     const e=(host.gain||1)*1.08/V.u;
     m.lead(hold.tx+(x-hold.x)*e,hold.ty-(y-hold.y)*e/SP);
     // never let the finger run ahead of the edge: turning back answers at once
     if(Math.abs(hold.tx+(x-hold.x)*e-m.tx)>.02){hold.tx=m.tx;hold.x=x}if(Math.abs(hold.ty-(y-hold.y)*e/SP-m.ty)>.02){hold.ty=m.ty;hold.y=y}}
   const key=(k,again)=>{if(k===' '||k==='enter'){if(!again)press();return true}return false};
   function front(c,w,h){
     const wide=w>h*1.02;
     // little bars over whoever is hurt
     for(const g of m.foes)if(g.hp<g.max&&g.y<m.D&&!(g.how==='curve'&&g.wait>0)){const [x,y]=screen(g.x,g.y),ww=V.u*(g.big>2?1.9:.66),Y=y-V.u*(g.big>2?1.25:.72);c.fillStyle='#2a1430b0';pen.round(c,x-ww/2-1.5,Y-1.5,ww+3,7,3.5);c.fill();c.fillStyle=g.elite?'#c86aff':'#ff5a5a';pen.round(c,x-ww/2,Y,Math.max(4,ww*g.hp/g.max),4,2);c.fill()}
     if(m.lord){const ww=Math.min(w*.72,360),x=w/2-ww/2,y=wide?62:114;c.fillStyle='#2a1430c0';pen.round(c,x-3,y-3,ww+6,18,9);c.fill();const g=c.createLinearGradient(0,y,0,y+12);g.addColorStop(0,'#ff9a6a');g.addColorStop(1,'#e8284a');c.fillStyle=g;pen.round(c,x,y,Math.max(10,ww*bar),12,6);c.fill();c.fillStyle='#ffffff90';for(const k of[.33,.66])c.fillRect(x+ww*k-1,y,2,12)}
     // the storm: a button that fills with fire
     {const {x,y,r}=button,k=m.gauge,full=k>=1,s=(1-button.k*.12)*(full?1+.05*Math.sin(t*8):1);c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#2a103060';c.beginPath();c.arc(0,4,r,0,TAU);c.fill();c.fillStyle='#fff8ecd0';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.save();c.beginPath();c.arc(0,0,r-3,0,TAU);c.clip();const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,'#ffe06a');g.addColorStop(1,'#ff5a1a');c.fillStyle=g;const Y=r-2*r*k;c.beginPath();c.moveTo(-r,r);for(let i=-r;i<=r;i+=6)c.lineTo(i,Y+Math.sin(i*.18+t*5)*2.6);c.lineTo(r,r);c.fill();c.restore();c.lineWidth=3;c.strokeStyle=full?'#fff':'#ffffffd0';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();toy(c,'g-icon-fire',0,0,r*.48,r*1.3,{alpha:full?1:.6});c.restore()}
     if(m.combo>2){const k=Math.min(1,m.comboT/1.9),x=wide?w-54:16,y=wide?h*.42:h*.24;c.textAlign='left';c.save();c.globalAlpha=.4+.6*k;text(c,m.combo+'',x+20,y,34,'#ffe14a','#a03a10',.2);text(c,'연속',x+20,y+25,14,'#fff','#a03a10',.24);c.restore()}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.2?1-(k-1.2)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.36);c.scale(s,s);text(c,msg.txt,0,0,Math.min(44,w*.105),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(19,w*.046);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,x=w>h?w/2:Math.max(q/2+10,w*.42),y=h-s*(w>h?1.4:2.2);pen.round(c,x-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,x,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   // ------------------------------------------- without the graphics card
   function flat(c,w,h){
     const L=LOOK[P.land];let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,L[0]);g.addColorStop(1,L[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
     for(let i=0;i<9;i++){const s=.6+(i%3)*.4,y=((i*173+m.scroll*(26+s*34))%(h+160))-80,x=(i*0.618%1)*w;c.globalAlpha=.30+.12*(i%3);c.fillStyle=L[2];for(const [a,b,r] of[[-30,4,20],[0,-6,28],[32,4,19]]){c.beginPath();c.arc(x+a*s,y+b*s,r*s,0,TAU);c.fill()}}c.globalAlpha=1;
     c.save();me.over(c);const TINT=['','rgba(255,190,40,.38)','rgba(70,210,80,.38)','rgba(60,120,255,.40)','rgba(255,40,50,.42)'];
     const column=(x,w0,col)=>{const [a,b]=pt(x,0,m.D+1),[,d]=pt(x,0,-1);c.fillStyle=col;c.fillRect(a-w0*ONE,b,w0*2*ONE,d-b)};
     for(const s of m.stones)if(s.t>=0&&!s.fly)column(s.x,.5,'rgba(255,60,30,'+(.18+.16*Math.abs(Math.sin(t*14)))+')');for(const s of m.beams)if(s.t>=0)column(s.x,s.w*(s.t<s.warn?.9:1.2),s.t<s.warn?'rgba(255,40,110,'+(.18+.16*Math.abs(Math.sin(t*14)))+')':'rgba(255,220,255,.9)');if(m.lord?.warn)column(m.lord.aim,1.1,'rgba(255,40,30,.3)');
     for(const q of m.drops){const [x,y]=pt(q.x,0,q.y);if(q.kind==='orb'||q.kind==='dash'){c.fillStyle=q.kind==='orb'?'#ff7a1a':'#3ae0d0';c.beginPath();c.arc(x,y,17,0,TAU);c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();toy(c,q.kind==='orb'?'g-icon-fire':'boots',0,x,y+11,26)}else toy(c,{coin:'goldcoin',star:'star',heart:'heart',shield:'shield',magnet:'magnet'}[q.kind],0,x,y+13,q.kind==='coin'?26:38)}
     for(const f of m.foes){if(f.how==='curve'&&f.wait>0)continue;const [x,y]=pt(f.x,0,f.y),s=66*(f.big||1);toy(c,f.kind==='ice'?'crystal':FOE[f.kind][0],t*9+f.id,x,y+s*.45,s,{wash:f.hit>0?'rgba(255,255,255,.7)':f.kind==='drake'?TINT[f.tier]:''});if(f.gift)toy(c,'g-box-luck',0,x,y-22,36);if(f.star)toy(c,'star',0,x+20,y-14,22);if(f.orb)toy(c,'g-icon-fire',0,x-20,y-14,24)}
     const L0=m.lord;if(L0){const [x,y]=pt(L0.x,0,L0.y);toy(c,L0.kind,t*7,x,y+80,190,{wash:L0.hit>0?'rgba(255,255,255,.4)':''})}
     for(const s of m.shots){const [x,y]=pt(s.x,0,s.y),r=s.r*ONE;g=c.createRadialGradient(x,y,1,x,y,r*2);g.addColorStop(0,'#fff');g.addColorStop(.4,s.bird?'#ff7ab0':'#ffc03a');g.addColorStop(1,'rgba(255,90,20,0)');c.fillStyle=g;c.beginPath();c.ellipse(x,y,r*1.3,r*2.4,0,0,TAU);c.fill()}
     {const [x,y]=pt(m.x,0,m.y);if(!(m.inv>0&&Math.sin(t*34)>.3)){if(m.dash>0){c.fillStyle='rgba(90,255,230,.5)';c.beginPath();c.ellipse(x,y+50,30,96,0,0,TAU);c.fill()}pen.hero(c,x,y+34+Math.sin(t*4)*3,84,{dy:-1,t:t*1.6%1,rot:Math.max(-.35,Math.min(.35,m.vx*.04))});for(let i=0;i<m.boons.pal;i++)toy(c,'g-bird',t*11,x+(i%2?-1:1)*(52+Math.floor(i/2)*24),y+16,42)}if(m.shield){c.lineWidth=4;c.strokeStyle='#7ad0ffd0';c.beginPath();c.arc(x,y-4,44,0,TAU);c.stroke()}}
     for(const b of m.bolts){const [x,y]=pt(b.x,0,b.y);c.fillStyle='#ff1a5a';c.beginPath();c.arc(x,y,12,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,6,0,TAU);c.fill()}
     for(const s of m.stones)if(s.fly){const [x,y]=pt(s.x,0,s.y);c.fillStyle='#ff8a2a';c.beginPath();c.ellipse(x,y-34,22,58,0,0,TAU);c.fill();toy(c,'rock',0,x,y+24,58)}
     if(m.storm>0){c.fillStyle='rgba(255,120,30,.28)';c.fillRect(-3e3,-3e3,6e3,6e3)}fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;HH=h;if(deep()&&war.draw(c,w,h,{cz:V.cz,u:V.u,ox:w/2,oy:V.oy,dpr:host.dpr,poor:host.poor})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {ready:()=>!deep()||war.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&war.ready?war.mood:undefined},model:m,tick,draw,down,move,up(){hold=null},cancel(){hold=null},grab,second:(x,y)=>{if(!inside(x,y))return false;press();return true},key,screen,get over(){return over},
     hud:()=>'<span class="plHearts">'+Array.from({length:Math.max(m.full,m.hearts)},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">'+pen.chip('heart',1.25)+'</i>').join('')+'</span>'+(m.lord?'':'<span class="plClock"><i style="width:'+Math.round(100*Math.min(1,Math.max(0,m.wave)/m.script.length))+'%"></i></span>')+'<span>'+pen.chip('star',1.4)+'<b>'+m.stars+(P.third==='gem'?'/'+P.gems:'')+'</b></span><span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({LIT:true,LORD,FOE,BOONS,plan,goals,sheets,model,pilot,create})
})();
