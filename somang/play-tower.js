// 용기 숫자탑: Dream climbs towers of grumpy little toys. Only a smaller number
// can be cheered up, and its courage is added to Dream's. Cheered floors slide
// over and make Dream's own tower taller. Around that grows a real puzzle:
// potions and doubling stars, keys and cages, thorns, a star room that costs
// half of everything, shields, bombs that halve the grumps, a mirror that turns
// the number round, gift boxes, and grumps that grow with every step taken
// elsewhere. The chief of each land comes back angrier two or three times.
// A stage is made along one winning order and then measured by playing it at
// random, so early ones are kind and late ones ask for a plan.
globalThis.PlayTower=(()=>{
 'use strict';
 const cl=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2,HEARTS=3,CAP=9999999;
 const FOE=r=>r.t==='foe'||r.t==='boss',SPARE=r=>r.t==='sub'||r.t==='star';
 const rev=n=>+String(n).split('').reverse().join(''),bits=n=>{let k=0;while(n){n&=n-1;k++}return k};
 const foes=[['slime','g-foe0','g-foe1'],['crab','jelly','g-foe2'],['cactus','g-foe3','imp'],['cloud','ghost','bat'],['drake','g-foe4','ghost']],KINGS=['g-king','queen','sheriff','thunder','dragon'];
 const PALS=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
 // When each kind of room is first met, and what is said about it then.
 const NEW={mul:[3,'별은 숫자를 곱해요'],key:[5,'열쇠로 자물쇠를 열어요'],sub:[7,'가시는 안 가도 돼요'],star:[8,'별 방은 절반이 줄어요'],shield:[11,'방패는 한 번 막아 줘요'],grow:[13,'빨리 만나지 않으면 자라요'],box:[15,'무엇이 들었을까요?'],bomb:[21,'폭탄은 심술을 절반으로!'],mirror:[24,'거울은 숫자를 뒤집어요']};
 // What the rooms already done in a tower change for the rest of it.
 const about=(rooms,mask)=>{let keys=0,bombs=0;rooms.forEach((r,i)=>{if(mask>>i&1){if(r.t==='key')keys++;if(r.t==='bomb')bombs++}});return {keys,bombs,count:bits(mask)}};
 const worth=(r,q)=>Math.max(1,Math.ceil((r.v+(r.grow||0)*q.count)/2**q.bombs));
 // One room: [number, shields] afterwards, null when it is too strong, undefined while shut.
 // edge: how much stronger a grump may be for a sharp sword, and for a chief.
 function meet(n,sh,r,q,edge=DULL){
   if(r.lock&&!q.keys)return undefined;
   if(FOE(r)){const v=worth(r,q);if(n*(1+(r.t==='boss'?edge.boss:edge.foe))>v){const s=Math.min(CAP,n+v);return [r.zap?Math.ceil(s/2):s,sh]}return sh>0&&(r.t==='foe'||edge.guard)?[n,sh-1]:null}
   if(r.t==='add')return [Math.min(CAP,n+r.v),sh];
   if(r.t==='mul')return [Math.min(CAP,n*r.v),sh];
   if(r.t==='box')return [Math.min(CAP,r.op==='×'?n*r.v:n+r.v),sh];
   if(r.t==='sub')return n>r.v?[n-r.v,sh]:null;
   if(r.t==='star')return [Math.ceil(n/2),sh];
   if(r.t==='shield')return [n,sh+1];
   if(r.t==='mirror')return [Math.max(1,rev(n)),sh];
   return [n,sh]
 }
 const DULL={foe:0,boss:0,guard:false};
 const open=(r,mask)=>r.pre==null||mask>>r.pre&1;
 // Every number a tower can be left with, from what is done and held now.
 function outcomes(rooms,from,mask0=0,sh0=0,star=false,edge=DULL){
   const ends=new Set(),need=rooms.reduce((m,r,i)=>r.t==='sub'||r.t==='star'&&!star?m:m|1<<i,0),layers=Array.from({length:rooms.length+1},()=>new Map()),at=(mask,sh)=>{const L=layers[bits(mask)],k=mask*8+sh;if(!L.has(k))L.set(k,new Set());return L.get(k)};
   const s0=at(mask0,sh0);for(const n of from)s0.add(n);
   for(const L of layers)for(const [k,set] of L){
     const mask=k>>3,sh=k&7,q=about(rooms,mask);if((mask&need)===need)for(const n of set)ends.add(n);
     rooms.forEach((r,i)=>{if(mask>>i&1||!open(r,mask))return;for(const n of set){const z=meet(n,sh,r,q,edge);if(z)at(mask|1<<i,Math.min(3,z[1])).add(z[0])}})
   }
   return ends
 }
 const trim=(s,n=260)=>{const l=[...s];return l.length>n?l.sort((a,b)=>b-a).slice(0,n):l};
 // `more` tells what a treasure adds at the foot of every further tower.
 function solve(towers,from,at=0,mask=0,sh=0,star=false,edge=DULL,more=null){let now=[from];for(let i=at;i<towers.length;i++){if(more&&i>at)now=[...new Set(now.map(n=>more.n(n)))];now=trim(outcomes(towers[i].rooms,now,i===at?mask:0,i===at?sh:more?more.sh(i):0,star,edge));if(!now.length)return []}return now}

 // ------------------------------------------------------------- the stages
 const plan=level=>{const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1;return {land,k,boss:k===10,third:level>=8&&k%2===0?'star':'undo'}};
 function goals(level){
   const p=plan(level);
   return [p.boss?{pic:KINGS[p.land],t:'대장 이기기'}:{pic:'crown',t:'탑 모두 오르기'},{pic:'heart',t:'하트 안 잃기'},p.third==='star'?{pic:'star',t:'별 방 들르기'}:{pic:'mirror',t:'되돌리지 않기'}]
 }
 function draft(level,dice){
   const p=plan(level),L=p.land,may=k=>level>=NEW[k][0],fresh=Object.keys(NEW).find(k=>NEW[k][0]===level),towers=[],many=p.boss?2:Math.min(4,2+(p.k>2)+(p.k>6&&level>10)),start=dice.int(4,9);
   let n=start,who=dice.int(0,7);
   const foe=(rooms,lo,hi,q={bombs:0,count:0})=>{const v=Math.max(1,Math.min(n-1,Math.round(n*(lo+dice()*(hi-lo)))));const r={t:'foe',v:v*2**q.bombs,k:foes[L][dice.int(0,2)],who:dice()<.45?who++%8:-1};n+=v;return r};
   const tower=(size,last)=>{
     const rooms=[],q={bombs:0,count:0},pool=dice.mix(['add',...(may('mul')?['mul','mul']:[]),...(may('shield')?['shield']:[]),...(may('grow')?['grow']:[]),...(may('box')?['box']:[]),...(may('bomb')?['bomb']:[]),...(may('mirror')?['mirror']:[]),...(may('key')?['cage']:[])]);
     if(fresh&&!towers.length){const f=fresh==='key'?'cage':fresh;if(!['sub','star'].includes(f)){if(pool.includes(f))pool.splice(pool.indexOf(f),1);pool.unshift(f)}}
     let gifts=Math.min(size-2,level<3?+(dice()<.7):1+(dice()<.35+level*.01));
     const put=r=>{rooms.push(r);q.count++};
     put(foe(rooms,level<3?.35:.55,level<3?.75:.96,q));
     while(rooms.length<size){
       const g=gifts>0&&dice()<.7||size-rooms.length<=gifts?pool.shift():null;
       if(g){
         gifts--;
         if(g==='add'){const v=Math.max(2,Math.round(n*(.18+dice()*.3)));put({t:'add',v,pic:dice.int(0,2)});n+=v}
         else if(g==='mul'){const v=level>=17&&dice()<.3?3:2;put({t:'mul',v});n=Math.min(CAP,n*v)}
         else if(g==='box'){const x=dice()<.45,v=x?2:Math.max(3,Math.round(n*(.4+dice()*.4)));put({t:'box',op:x?'×':'+',v});n=x?n*2:n+v}
         else if(g==='cage'&&size-rooms.length>=2){put({t:'key',v:0});const x=dice()<.5&&may('mul'),v=x?2:Math.max(3,Math.round(n*(.35+dice()*.35)));put(x?{t:'mul',v,lock:true}:{t:'add',v,lock:true,who:who++%8});n=x?n*2:n+v}
         else if(g==='shield'&&size-rooms.length>=2){put({t:'shield',v:0});put({t:'foe',v:Math.round(n*(1.15+dice()*.9)),k:foes[L][dice.int(0,2)],who:-1,big:1})}
         else if(g==='bomb'&&size-rooms.length>=2){put({t:'bomb',v:0});q.bombs++;put(foe(rooms,.6,.97,q))}
         else if(g==='mirror'&&n>11&&rev(n)>n*1.15){put({t:'mirror',v:0});n=rev(n)}
         else if(g==='grow'){const e=Math.max(2,Math.round(n*(.5+dice()*.42))),w=Math.max(1,Math.round(e*.16)),v=e-w*q.count;if(v>0){put({t:'foe',v,grow:w,k:foes[L][dice.int(0,2)],who:-1});n+=e}else put(foe(rooms,.3,.8,q))}
         else put(foe(rooms,.3,.85,q));
         continue
       }
       put(foe(rooms,level<3?.3:.22+dice()*.3,level<3?.7:.97,q))
     }
     if(may('sub')&&size<5&&dice()<(fresh==='sub'?1:.4))rooms.push({t:'sub',v:Math.max(2,Math.round(n*.22))});
     return rooms
   };
   for(let t=0;t<many;t++)towers.push({rooms:dice.mix(tower(Math.min(5,3+(p.k>3)+(dice()<.25+level*.012?1:0)-(t?0:1)+(level>2?0:0)),false))});
   if(p.third==='star'){const t=towers[dice.int(0,towers.length-1)];if(t.rooms.length>4)t.rooms=t.rooms.filter(r=>r.t!=='sub');t.rooms.splice(dice.int(0,t.rooms.length),0,{t:'star',v:0})}
   // On top of it all: a big one, or the chief who comes back.
   if(p.boss){
     const helpers=dice.mix(tower(2+(L>1),true)),base=helpers.length,phases=L<1?2:3,rooms=helpers;
     for(let i=0;i<phases;i++){const v=Math.max(2,Math.round(n*(.62+dice()*.33)));rooms.push({t:'boss',v,k:KINGS[L],phase:i,phases,pre:i?base+i-1:undefined,...(L>2&&i===0?{zap:1}:{}),who:(who+i)%8});n=L>2&&i===0?Math.ceil((n+v)/2):n+v}
     towers.push({rooms,top:true,boss:true})
   }else{const v=Math.max(2,Math.round(n*(level<3?.5:.72+dice()*.25)));towers.push({rooms:[{t:'boss',v,k:foes[L][level%3],phase:0,phases:1,who:who%8,elite:1}],top:true});n+=v}
   return {level,start,towers,max:n}
 }
 // How often someone who only avoids the too strong gets to the top.
 function luck(stage,dice,tries){
   let won=0;
   for(let z=0;z<tries;z++){let n=stage.start,ok=true;
     for(const t of stage.towers){let mask=0,sh=0;const need=t.rooms.reduce((m,r,i)=>SPARE(r)?m:m|1<<i,0);
       while((mask&need)!==need){const q=about(t.rooms,mask),can=[];t.rooms.forEach((r,i)=>{if(!(mask>>i&1)&&!SPARE(r)&&open(r,mask)){const o=meet(n,sh,r,q);if(o)can.push([i,o])}});if(!can.length){ok=false;break}const [i,o]=dice.pick(can);mask|=1<<i;n=o[0];sh=o[1]}
       if(!ok)break}
     won+=ok}
   return won/tries
 }
 function build(level,dice){
   const p=plan(level),fresh=Object.keys(NEW).find(k=>NEW[k][0]===level),brings=s=>!fresh||s.towers.some(t=>t.rooms.some(r=>r.t===fresh||fresh==='grow'&&r.grow)),aim=level<3?1:Math.max(.05,.80-p.k*.062-p.land*.05);let best=null,gap=9;
   for(let i=0;i<(level<3?6:p.boss?60:34);i++){
     const s=draft(level,dice);if(!brings(s)&&i<200||p.third==='star'&&!solve(s.towers,s.start,0,0,0,true).length)continue;
     const l=luck(s,dice,36),d=Math.abs(l-aim)+(l===0?.2:0);if(d<gap){gap=d;best=s;best.luck=l}
     if(gap<.05)break
   }
   return best||draft(level,dice)
 }

 // Between two towers Dream may choose one of three gifts.
 const BOONS={apple:['꿀 사과','용기 +12%','g-heart'],heart:['하트 하나','하트 +1','heart'],mirror:['거울 조각','되돌리기 +1','mirror'],lamp:['작은 등불','도움말 +1','lamp'],shield:['새 방패','방패 하나 들고 가기','shield'],dice:['운명의 상자','용기 두 배 아니면 꽝','mystery',1],sword:['날 선 칼','조금 센 심술이도 거뜬','sword',1]};
 // opt: treasures (play-gear.js), how much stronger the grumps are, a twist.
 function model(level,dice,skill=[0,0,0,0],opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const stage=build(level,dice),P=plan(level),edge={foe:gv('sword'),boss:gw('sword')?gv('sword')+(gw('sword')>1?.05:0):0,guard:gw('crown')>0};
   if(gw('sword')>1)edge.foe+=.05;
   let start=stage.start;const guards=Math.floor(gv('crown')),more={n:n=>Math.min(CAP,Math.round(n*(1+.04*gw('potion')))),sh:i=>i<guards?gw('crown')>1?2:1:0};
   // Stronger grumps, but only as far as there still is a way up: for this
   // climber, and for one as well equipped as such a floor expects. Whoever
   // has more than that has room for mistakes. A twist that would shut the way
   // is left out.
   const wants=P.third==='star',way=(t,n=start)=>solve(t,n,0,0,more.sh(0),false,edge,more).length&&(!wants||solve(t,n,0,0,more.sh(0),true,edge,more).length),fairly=t=>{const n=Math.round(stage.start*(1+Math.min(.9,rise*.28))),e={foe:Math.min(.25,rise*.08),boss:Math.min(.12,rise*.04),guard:false};return solve(t,n,0,0,0,false,e).length&&(!wants||solve(t,n,0,0,0,true,e).length)};
   if(G.potion){const n=Math.max(start+1,Math.round(start*(1+gv('potion'))));start=[n,n+1,n+2,n+3].find(q=>way(stage.towers,q))||start}
   const harder=(r,g)=>stage.towers.map(t=>({...t,rooms:t.rooms.map(q=>FOE(q)?{...q,v:Math.max(1,Math.round(q.v*(1+r))),...(g&&q.t==='foe'&&!q.grow?{grow:Math.max(1,Math.round(q.v*.07))}:{})}:q)}));
   let floors=stage.towers;
   if(rise||tw==='grow')search:for(const g of tw==='grow'?[1,0]:[0])for(let r=Math.min(3,rise);r>=0;r-=Math.max(.02,rise/12)){const t=harder(r,g);if(fairly(t)&&way(t)){floors=t;stage.rose=r;stage.grew=g;break search}}
   const HEART=(tw==='care'?1:HEARTS+Math.floor(skill[0]/2))+Math.floor(gv('heart'));
   const m={level,plan:P,stage,towers:floors.map(t=>({...t,rooms:t.rooms.map(r=>({...r,done:false}))})),at:0,n:start,sh:more.sh(0),full:HEART,hearts:HEART,free:skill[1]+Math.floor(gv('mirror'))+(opt.far?Math.max(0,3-Math.ceil(opt.far/20)):0),strict:!!opt.far,hints:1+skill[2]+Math.floor(gv('lamp'))+(tw==='care'?1:0),twist:tw,gear:G,lives:gw('heart'),offer:null,edge,undos:0,lost:0,star:false,past:[],saved:0,won:0,events:[],done:null,stuck:false,met:new Set()};
   const tower=()=>m.towers[m.at],mask=()=>tower().rooms.reduce((a,r,i)=>r.done?a|1<<i:a,0);
   m.tower=tower;m.about=()=>about(tower().rooms,mask());m.worth=r=>worth(r,m.about());m.open=r=>open(r,mask());
   const through=()=>tower().rooms.every(r=>r.done||SPARE(r));
   // High on the endless road steps back are counted, and with none left a shut way is the end.
   const check=()=>{m.stuck=!m.done&&!solve(m.towers,m.n,m.at,mask(),m.sh,false,edge,more).length;if(m.stuck&&m.strict&&m.free<1){if(m.lives>0){m.lives--;m.free+=2;m.events.push({k:'again'})}else m.done={won:false,shut:true}}};
   m.can=i=>{const r=tower()?.rooms[i];return r&&!r.done&&open(r,mask())?meet(m.n,m.sh,r,m.about(),edge):null};
   m.enter=i=>{
     const r=tower()?.rooms[i];if(m.done||m.offer||!r||r.done||!open(r,mask()))return null;
     const q=m.about(),z=meet(m.n,m.sh,r,q,edge),v=FOE(r)?worth(r,q):r.v;
     if(z===undefined){m.events.push({k:'locked',i});return 'locked'}
     if(z===null){m.hearts--;m.lost++;m.events.push({k:'bump',i,v,n:m.n});if(FOE(r))m.met.add(r.k);if(gw('lamp')&&!m.lit){m.lit=1;m.hints++}if(!m.hearts){if(m.lives>0){m.lives--;m.hearts=Math.min(m.full,2);m.events.push({k:'again'})}else m.done={won:false}}return 'bump'}
     m.past.push({at:m.at,i,n:m.n,sh:m.sh,saved:m.saved,star:m.star});
     const was=m.n,block=FOE(r)&&z[1]<m.sh;m.n=z[0];m.sh=z[1];r.done=true;r.was=v;m.won++;if(FOE(r)){m.met.add(r.k)}else if(r.t==='shield')m.met.add('shield');else if(r.t==='star'){m.star=true;m.met.add('chest1')}
     if(r.who>=0)m.saved++;
     m.events.push({k:r.t,i,gain:m.n-was,v,n:m.n,who:r.who,block,op:r.op,zap:r.zap,phase:r.phase,last:r.phase===r.phases-1});
     if(through()&&(!tower().rooms.some(r=>r.t==='star'&&!r.done)||m.skipStar))onward();
     check();return 'ok'
   };
   const onward=()=>{m.sh=0;m.skipStar=false;if(m.at===m.towers.length-1){m.done={won:true};if(P.boss)m.met.add('crown')}else{m.at++;m.n=more.n(m.n);m.sh=more.sh(m.at);if(gw('lamp')>1)m.hints++;m.events.push({k:'next',at:m.at});if(level>3)m.offer=dice.mix(Object.keys(BOONS).filter(k=>!(BOONS[k][3]&&dice()<.5)&&!(k==='heart'&&m.hearts>=m.full+2))).slice(0,3)}};
   // More courage must never shut the way (a mirror could turn it into less).
   const lift=n=>{for(let d=0;d<8;d++){const q=Math.min(CAP,n+d);if(solve(m.towers,q,m.at,mask(),m.sh,false,edge,more).length){m.n=q;return}}};
   m.choose=i=>{
     const k=m.offer?.[i];if(!k)return;m.offer=null;m.past.length=0;const from=m.n;let good=true;
     if(k==='apple')lift(Math.max(m.n+1,Math.round(m.n*1.12)));else if(k==='heart'){m.hearts++;m.full=Math.max(m.full,m.hearts)}else if(k==='mirror')m.free++;else if(k==='lamp')m.hints++;else if(k==='shield')m.sh=Math.min(3,m.sh+1);
     else if(k==='sword'){edge.foe+=.06;edge.boss+=.03}else if(k==='dice'){good=dice()<.5;if(good)lift(m.n*2)}
     check();m.events.push({k:'boon',boon:k,good,from,n:m.n})
   };
   // Only a star room (or thorns) is left: walk on without it.
   m.idle=()=>!m.done&&through();
   m.onward=()=>{if(m.idle()){onward();check();return true}return false};
   m.undo=()=>{const p=m.past.pop();if(!p||m.done)return false;m.at=p.at;m.n=p.n;m.sh=p.sh;m.saved=p.saved;m.star=p.star;m.towers[p.at].rooms[p.i].done=false;m.won--;if(m.free>0)m.free--;else m.undos++;if(gw('mirror')&&m.hearts<m.full)m.hearts=Math.min(m.full,m.hearts+gw('mirror'));m.stuck=false;check();m.events.push({k:'undo',at:p.at,i:p.i});return true};
   // A next step that still leads to the top; the one that leaves the most.
   m.best=()=>{
     let top=-1,pick=-1;const now=mask();
     tower().rooms.forEach((r,i)=>{if(r.done||!open(r,now)||SPARE(r)&&!(r.t==='star'&&P.third==='star'&&!m.star))return;const z=meet(m.n,m.sh,r,about(tower().rooms,now),edge);if(!z)return;
       const nm=now|1<<i,all=(nm&tower().rooms.reduce((a,q,j)=>SPARE(q)&&!(q.t==='star'&&P.third==='star')?a:a|1<<j,0)),e=solve(m.towers,z[0],m.at,nm,z[1],P.third==='star'&&!m.star,edge,more);const v=e.length?Math.max(...e):-1;if(v>top){top=v;pick=i}});
     if(pick<0&&P.third==='star'&&!m.star){const was=P.third;P.third='';const r=m.best();P.third=was;return r}
     return pick
   };
   m.hint=()=>{if(m.hints<1||m.done)return -1;const i=m.best();if(i>=0)m.hints--;return i};
   m.part=()=>{let a=0,b=0;m.towers.forEach(t=>t.rooms.forEach(r=>{b++;a+=r.done}));return a/b};
   m.marks=()=>[1,+!m.lost,P.third==='star'?+m.star:+!m.undos];
   check();return m
 }
 const sheets=level=>{const L=plan(level).land;return ['pl-dream','pl-pals','pl-tower','pl-kit','pl-snow','pl-land','pl-mobs','gate-folk',...[['storybook','storybook-wide','bay'],['bay','desert'],['desert'],['storybook','storybook-wide'],['storybook','storybook-wide','sky']][L],...(L?['pl-bossb']:['gate-big'])]};

 // ------------------------------------------------------------- the picture
 const RW=196,RH=119;
 const short=n=>n>=1e6?Math.floor(n/1e4)+'만':String(n);
 function create(host){
   const {pen,level,skill,first}=host,{toy,light,lit,text,round,lay,stamp,jelly}=pen,m=model(level,HavenPlay.dice(host.seed??level*131+11),skill,host.opt),P=m.plan,LK=PlayHall.LOOK.tower[P.land],fx=host.sparks(280),D=HavenPlay.dice(level+5);
   let t=0,shown=m.n,drag=null,act=null,home=[{room:'room50',who:-1,t:1}],cam=0,m0=0,z=1,ox=0,ground=0,W=400,H=700,cols=1,msg=null,big=0,over=null,hintAt=-1,hintT=0,ghosts=[],tickT=0,ticks=0,landT=-9,wonT=-9,tip='',tipT=0,wob=[],lift=0,quake=0;
   const view=m.towers.map(q=>q.rooms.map((_,i)=>({x:0,y:i*RH,vy:0,gone:false,hid:q.rooms[i].pre!=null,set:false}))),room=(at,i)=>P.land===2?'room2'+(1+i%2):'room'+P.land+i%2;
   // The number plates: a glossy pill whose colour says what the number does.
   const PLATE={foe:['#ff8a9c','#e0406a','#9c1f48'],add:['#a4e86a','#4fb02e','#2f7a1c'],mul:['#ffe066','#ffab1c','#a35f0a'],sub:['#cdb6f2','#8f6bd0','#54379a'],me:['#7fd0ff','#2f8fe6','#1c5aa6']};
   function tag(c,x,y,s,k,size){
     const [a,b,e]=PLATE[k];c.font='800 '+size+'px '+pen.FONT;const w=Math.max(size*1.35,c.measureText(s).width+size*.72),h=size*1.28;
     const plate=c=>{const x=0,y=0;round(c,x-w/2,y-h/2+3,w,h,h/2);c.fillStyle=e;c.fill();const g=c.createLinearGradient(0,y-h/2,0,y+h/2);g.addColorStop(0,a);g.addColorStop(1,b);round(c,x-w/2,y-h/2,w,h,h/2);c.fillStyle=g;c.fill();c.lineWidth=2.6;c.strokeStyle='#fff';c.stroke();
     round(c,x-w/2+h*.24,y-h*.38,w-h*.48,h*.26,h*.13);c.fillStyle='#ffffff5c';c.fill()};
     // A plate that keeps its size is kept; one that swells is drawn as it goes.
     if(Number.isInteger(size))lay(c,stamp('plate'+k+Math.round(w)+'x'+size,w+6,h+10,plate),x,y);else{c.translate(x,y);plate(c);c.translate(-x,-y)}
     text(c,s,x,y+size*.03,size,'#fff',e,.17)
   }
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec};
   const news=host.opt?.rise&&host.seed?null:Object.keys(NEW).find(k=>NEW[k][0]===level);if(first&&level===1)teach('나보다 작은 숫자로!',9);else if(news)teach(NEW[news][1],7);
   const PX=i=>i*(RW*(cols+1)+76)+RW*(cols/2+.5)+26,HX=()=>m0*(RW*(cols+1)+76)-26*0;
   function layout(w,h){
     W=w;H=h;const flat=w>h*1.05;if(cols!==(flat?2:1)){cols=flat?2:1;view.forEach((q,at)=>q.forEach(v=>v.set=false))}
     const tall=Math.max(...m.towers.map(q=>Math.ceil(q.rooms.filter(r=>r.t!=='boss').length/cols)+(q.rooms.some(r=>r.t==='boss')?2:0)));
     z=Math.min(w/(RW*(cols+1)+(flat?120:62)),(h-(flat?74:206))/(Math.max(flat?2.6:4.4,tall)*RH+(flat?92:112)),flat?1.1:1.35);ground=h-(flat?26:Math.max(76,h*.115));
     cam+=0;ox=w/2-(RW*(cols+1)+26)*z/2+RW*z/2
   }
   // Where every room of a tower wants to be: they fall into the lowest free place.
   function slots(at){
     let n=0;const q=m.towers[at],out=[];
     q.rooms.forEach((r,i)=>{const v=view[at][i];if(v.gone||r.t==='boss')return;out[i]={x:cols>1?(n%2?RW/2:-RW/2):0,y:Math.floor(n/cols)*RH};n++});
     const rows=Math.ceil(n/cols),b=q.rooms.findIndex((r,i)=>r.t==='boss'&&!view[at][i].gone);if(b>=0)out[b]={x:0,y:rows*RH,boss:true};
     return {out,rows:rows+(b>=0?2:0),b}
   }
   const X=x=>ox+(x-cam)*z,Y=y=>ground-y*z,wx=x=>(x-ox)/z+cam,wy=y=>(ground-y)/z;
   function roomAt(x,y){
     if(m.done)return -1;const at=m.at,a=wx(x)-PX(at),b=wy(y);let hit=-1;
     m.tower().rooms.forEach((r,i)=>{const v=view[at][i];if(r.done||v.gone||!m.open(r))return;const w=r.t==='boss'?cols:1,h=r.t==='boss'?2:1;if(Math.abs(a-v.x)<RW*w/2+4&&b>v.y-4&&b<v.y+RH*h+4)hit=i});return hit
   }
   const pop=(x,y,n,o={})=>fx.burst(x,y,n,{color:['#ffe14a','#fff','#ff9cc0','#9ad0ff'],speed:230,up:80,r:8,...o});
   // A tap made while Dream is still busy waits its turn.
   let want=null;
   function go(i){
     if(act&&!m.done&&i>=0){want={at:m.at,i};return}
     if(act||m.done||i<0)return;const r=m.tower().rooms[i],at=m.at,v=view[at][i],before=m.n,res=m.enter(i);hintAt=-1;tipT=Math.min(tipT,.3);if(!res)return;
     const ev=m.events.splice(0);
     if(res==='locked'){host.sound('invalid');wob.push({at,i,t:.4});fx.say(PX(at)+v.x,-v.y-60,'열쇠가 필요해요',22,'#ffe58a','#7a4318');return}
     host.sound('jump');const foe=FOE(r);act={step:'go',t:0,i,at,r,res,ev,before,foe,from:{x:HX()+4,y:10},to:{x:PX(at)+v.x-(r.t==='boss'?56:34),y:v.y+13}}
   }
   const spotOf=a=>{const v=view[a.at][a.i];return [PX(a.at)+v.x+(a.r.t==='boss'?24:26),-(v.y+(a.r.t==='boss'?78:46))]};
   function impact(a){
     const [x,y]=spotOf(a),e=a.ev[0],r=a.r;
     if(a.res==='bump'){host.kick(-7,0);host.buzz(40);fx.impact(x-24,y,66,{color:'#ff6a7a',way:Math.PI,floor:-view[a.at][a.i].y-12,dust:'#ffffff'});host.sound('invalid');host.sound('boing');host.shake(15);host.hold(.09);pop(x-26,y,14,{color:['#fff','#ffb0b0']});fx.ring(x-20,y,80,'#ff8f8f');fx.say(x-10,y-60,'으악!',32,'#fff','#c03050');if(a.ev.some(e=>e.k==='again')){host.sound('power');host.flash(.5);shout('용의 심장!','#e0406a');pop(HX(),-60,40,{kind:'heart',color:'#ff7fa0',r:12})}else if(m.hearts)teach('숫자가 더 커야 해요!',3);return}
     big=.5;
     if(FOE(r)){
       const boss=r.t==='boss';host.sound(boss?'mallet':'beat');host.sound('pop',Math.min(8,m.won));host.shake(boss?16:6);host.hold(boss?.17:.09);host.punch(boss?.075:.035);host.kick(boss?9:5,-1);host.buzz(boss?50:22);
       if(e.block){host.sound('stone');pop(x,y,18,{color:['#9ad0ff','#fff']});fx.say(x,y-56,'막았다!',30,'#bfe4ff','#2f5fa8');return}
       pop(x,y,boss?46:22,{kind:'star',r:boss?12:9,speed:boss?360:250});fx.impact(x,y,boss?120:70,{color:'#ff8a3e',way:-.2,chunk:['#ffd9a0','#f0a060','#ffffff'],floor:-view[a.at][a.i].y-12,n:1.3,dust:'#fff4e0'});fx.sweep(x-34,y+4,boss?96:64,-.1,1);if(boss)fx.rays(x,y,230,'#ffe27a',.9);
       fx.say(x,y-(boss?100:52),'+'+short(e.v),(boss?48:32)+Math.min(12,m.won),'#ffe14a','#c04a20');if(e.zap)setTimeout(()=>{host.sound('invalid');host.flash(.4);fx.say(HX(),-150,'÷2',40,'#cfe0ff','#5a4aa8')},420);
       if(boss){host.flash(e.last?.7:.35);host.sound(e.last?'curtain':'roar');if(e.last){host.sound('cheer');host.hold(.4)}}
       if(r.who>=0&&(!boss||e.last)){pop(x,y-10,8,{kind:'heart',color:'#ff7fa0',r:10,speed:130,up:100,g:40});host.sound('hello')}
     }else if(r.t==='mul'||e.op==='×'){host.sound('power');host.sound('twinkle');host.flash(.35);host.punch(.05);host.buzz(26);fx.impact(x,y,80,{color:'#ffc63e',n:1.4});fx.rays(x,y,190,'#ffe27a',.9);host.shake(6);pop(x,y,30,{kind:'star',r:10});fx.say(x,y-54,'×'+r.v+'!',46,'#ffe14a','#c04a20')}
     else if(r.t==='add'||r.t==='box'){host.sound('collect');host.sound('gift');host.punch(.02);host.buzz(12);fx.impact(x,y,48,{color:'#7fdc5a'});pop(x,y,18,{color:['#b6f08a','#fff','#ffe14a']});fx.say(x,y-54,'+'+short(r.v),36,'#fff','#3f8a2c')}
     else if(r.t==='sub'){host.sound('snip');host.kick(0,4);host.buzz(20);fx.impact(x,y,40,{color:'#b48af0'});pop(x,y,10,{color:['#b9a3d0','#8d76ad']});fx.say(x,y-54,'-'+short(r.v),34,'#e4d4fa','#54407a')}
     else if(r.t==='star'){host.sound('star');host.sound('title');host.punch(.05);host.buzz(30);fx.impact(x,y,90,{color:'#ffd23c',n:1.5});fx.rays(x,y,220,'#fff0a0',1.2);host.flash(.4);pop(x,y,40,{kind:'star',r:11,speed:300});fx.say(x,y-60,'별이다!',36,'#ffe14a','#c04a20')}
     else if(r.t==='key'){host.sound('gift');pop(x,y,14,{});fx.say(x,y-54,'찰칵!',32,'#ffe58a','#8a4a1a')}
     else if(r.t==='shield'){host.sound('stone');pop(x,y,14,{color:['#9ad0ff','#fff']});fx.say(x,y-54,'방패!',32,'#bfe4ff','#2f5fa8')}
     else if(r.t==='bomb'){host.sound('ignite');host.sound('mallet');host.flash(.6);host.shake(24);host.punch(.09);host.buzz(70);fx.impact(x,y,170,{color:'#ff7a2e',chunk:['#ff8f3a','#ffe14a','#5a3a4a'],floor:-view[a.at][a.i].y-12,n:1.8,dust:'#6a5a6a'});host.hold(.2);pop(x,y,50,{speed:420,r:12,color:['#ff8f3a','#ffe14a','#fff','#ff5f7a']});fx.ring(x,y,300,'#ffb36b',.7);fx.say(x,y-70,'심술 절반!',36,'#ffe14a','#c04a20')}
     else if(r.t==='mirror'){host.sound('swap');host.sound('twinkle');host.flash(.3);pop(x,y,22,{color:['#dff4ff','#b9a6ff','#fff']});fx.say(x,y-54,a.before+' → '+m.n,32,'#fff','#6a4ad0')}
   }
   function settle(a){
     // The cheered floor flies over and slips in under Dream's own tower.
     const v=view[a.at][a.i],r=a.r;v.gone=true;const q=m.towers[a.at];q.rooms.forEach((o,j)=>{if(o.pre===a.i&&view[a.at][j].hid){view[a.at][j].hid=false;view[a.at][j].set=false;view[a.at][j].drop=1}});
     if(!r.phases||r.phase===r.phases-1||true){home.unshift({room:m.won%2?'room51':'room50',who:r.who>=0&&(r.t!=='boss'||r.phase===r.phases-1)?r.who:-1,from:{x:PX(a.at)+v.x-HX(),y:v.y},t:0,item:r.t});lift=-RH}
     host.sound('knock');quake=.2;wonT=t;
     const nx=a.ev.find(e=>e.k==='next');if(nx){a.next=nx.at;shout(m.towers[nx.at].top?(P.boss?'대장이다!':'꼭대기!'):'다음 탑!',m.towers[nx.at].top?'#e0406a':'#ff8f3a')}
     if(r.t==='boss'&&r.phase<r.phases-1){host.sound('roar');host.shake(14);shout('더 화났어요!','#e0406a')}
     if(m.done?.won){shout('용기 '+short(m.n)+'!','#ff9a1e');host.sound('win');for(let k=0;k<5;k++)setTimeout(()=>fx.burst(HX()+(Math.random()-.5)*300,-260-Math.random()*240,30,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:9,speed:280,up:60}),k*230)}
     else if(m.stuck)teach('순서를 바꿔 볼까요?',4);else if(m.idle())teach('별 방에 들를까요?',5)
   }
   const cheerFor=()=>{for(const e of m.events.splice(0)){if(e.k!=='boon')continue;shown=e.from;big=.5;host.sound(e.good?'power':'invalid');if(!e.good){shout('꽝!','#8a5ad8');continue}host.sound('twinkle');host.flash(.3);pop(HX(),-70,30,{kind:'star',r:10});if(e.n>e.from)fx.say(HX(),-150,'+'+short(e.n-e.from),42,'#ffe14a','#c04a20')}};
   function tick(dt,_,w,h){
     if(m.offer&&!act&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:!!BOONS[k][3]})),i=>{m.choose(i);cheerFor()},'선물 하나 골라요');
     t+=dt;layout(w,h);fx.tick(dt);tipT=Math.max(0,tipT-dt);big=Math.max(0,big-dt);hintT=Math.max(0,hintT-dt);quake=Math.max(0,quake-dt);if(msg&&(msg.t+=dt)>1.7)msg=null;for(const q of wob)q.t-=dt;wob=wob.filter(q=>q.t>0);
     const aim=act&&act.step!=='back'&&act.step!=='slide'?act.before:m.n;shown+=(aim-shown)*Math.min(1,dt*8);if(Math.abs(aim-shown)<.6)shown=aim;lift+=(0-lift)*Math.min(1,dt*9);
     for(const f of home)if(f.t<1){f.t=Math.min(1,f.t+dt*2.7);if(f.t>=1&&f.from){const x=HX();host.sound('stone');host.sound('make');host.kick(0,6);host.buzz(24);wonT=t-.3;fx.dust(x,2,RW*.42,'#fff6e6',12);fx.add({kind:'wave',x,y:-6,r:RW*.8,flat:.35,life:.4,color:'#ffe0a0'})}}
     // The number runs up with a rattle that climbs.
     if(Math.abs((act&&act.step!=='back'&&act.step!=='slide'?act.before:m.n)-shown)>1&&t-tickT>.055){tickT=t;ticks++;host.sound('pop',Math.min(8,ticks))}else if(t-tickT>.4)ticks=0;
     m.towers.forEach((q,at)=>{const {out}=slots(at);q.rooms.forEach((r,i)=>{const v=view[at][i],s=out[i];if(!s||v.gone)return;if(!v.set){v.set=true;v.x=s.x;v.y=s.y+(v.drop?620:0);v.vy=0;return}
       v.x+=(s.x-v.x)*Math.min(1,dt*10);if(v.y>s.y+.5){v.vy+=1900*dt;v.y-=v.vy*dt;if(v.y<=s.y){v.y=s.y;if(v.vy>180){host.kick(0,Math.min(5,v.vy/130));host.sound('knock');v.sq=1;fx.dust(PX(at)+v.x,-v.y,RW*.55,'#ffffff',8)}v.vy=0}}else{v.y+=(s.y-v.y)*Math.min(1,dt*10);v.vy=0}v.sq=Math.max(0,(v.sq||0)-dt*1.7)})});
     if(act){
       // Dream walks light; only the blows keep their weight.
       const a=act;a.t+=dt*(a.step==='hit'?a.r.t==='boss'?1.15:1.5:1.75);
       if(a.step==='go'&&a.t>=.40){a.step='hit';a.t=0;landT=t;if(!a.foe)impact(a)}
       if(a.step==='hit'&&a.foe&&a.res==='ok'&&!a.blow){const n=a.t>.15?2:a.t>.07?1:0;if(n>(a.raps||0)){a.raps=n;const [x,y]=spotOf(a);host.sound('knock');host.kick(n>1?-2.4:2.4,0);host.hold(.02);fx.impact(x+(n>1?14:-14),y+(n>1?16:-16),a.r.t==='boss'?52:32,{color:'#ffc63e',n:.6});fx.sweep(x-26,y,46,n>1?.4:-.5,n>1?-1:1)}}
       if(a.step==='hit'&&a.foe&&!a.blow&&a.t>=(a.res==='bump'?.16:.24)){a.blow=true;impact(a)}
       else if(a.step==='hit'&&a.t>=(a.foe?(a.r.t==='boss'?.86:.62):.42)){a.step='back';a.t=0;if(a.res==='ok')settle(a)}
       else if(a.step==='back'&&a.t>=.40){landT=t;host.sound('pop',2);if(a.next!=null){a.step='slide';a.t=0}else act=null}
       else if(a.step==='slide'&&a.t>=.35){m0=a.next;act=null;hintAt=-1}
     }
     if(!act&&want){const q=want;want=null;if(q.at===m.at&&!m.done&&!m.offer&&m.tower().rooms[q.i]&&!m.tower().rooms[q.i].done)go(q.i)}
     cam+=(HX()-cam)*Math.min(1,dt*4.4);if(Math.abs(HX()-cam)<.3)cam=HX();
     if(m.done&&!act&&!over)over=m.done.won?{won:true,marks:m.marks(),met:[...m.met],title:P.boss?'대장도 웃었어요!':'꼭대기 도착!',wait:1800}:{won:false,met:[...m.met],title:m.done.shut?'길이 막혔어요':'다시 올라 봐요',part:m.part(),line:m.done.shut?'되돌리기가 모자랐어요':'작은 숫자부터 차근차근',pic:'dream-dizzy',wait:700}
   }
   function down(x,y){if(m.done)return;const hx=X(HX());drag={x,y,grab:Math.abs(x-hx)<RW*z*.55&&y<Y(-24)&&y>Y(RH+50),over:roomAt(x,y),x0:x,y0:y}}
   function move(x,y){if(drag){drag.x=x;drag.y=y;if(Math.hypot(x-drag.x0,y-drag.y0)>9)drag.moved=true;drag.over=roomAt(x,y)}}
   function up(x,y){if(!drag)return;const i=roomAt(x,y),ok=drag.grab||!drag.moved;drag=null;if(ok&&i>=0)go(i)}
   function press(a){
     if(act)return;
     if(a==='undo'){const p=m.past[m.past.length-1];if(!m.undo())return;m.events.length=0;host.sound('swish');host.sound('swap');shown=m.n;m0=m.at;home.shift();lift=RH*.4;hintAt=-1;const q=m.towers[p.at];view[p.at][p.i].gone=false;view[p.at][p.i].set=false;view[p.at][p.i].drop=0;q.rooms.forEach((o,j)=>{if(o.pre===p.i)view[p.at][j].hid=true});for(const v of view[p.at])v.vy=0}
     if(a==='hint'){const i=m.hint();if(i>=0){hintAt=i;hintT=6;host.sound('twinkle')}else{host.sound('invalid');if(m.stuck)teach('되돌려야 해요!',3)}}
     if(a==='onward'&&m.onward()){m.events.length=0;host.sound('page');if(m.done){shout('꼭대기!','#ff9a1e')}else{m0=m.at;shout(m.towers[m.at].top?(P.boss?'대장이다!':'꼭대기!'):'다음 탑!','#ff8f3a')}}
   }

   // The land behind: laid down as one picture while the view stands still.
   const land=PlayDepth.tower(pen,P.land,LK),KIND=['room0','room1','room2','room3','room4','room5'];let held='';
   const span=()=>(m.towers.length-1)*(RW*(cols+1)+76)*z;
   function view_(c,w,h){
     const move=cam*z,x0=cam-ox/z-20,A=land.ready(w,h,ground,span());land.paint(c,move);
     c.save();c.translate(ox,ground);c.scale(z,z);c.translate(-cam,0);land.floor(c,x0,x0+w/z+40,(h-ground)/z,[HX(),...m.towers.map((_,i)=>PX(i)),]);c.restore();return A.ok
   }
   const wall=(c,name,x,y,w,sx=1)=>lay(c,PlayDepth.side(pen,KIND.findIndex(k=>name.startsWith(k)),RH),x+w/2+5,y-RH/2,1,sx);
   // A whole room with its shade, its light and its side wall: painted once.
   const whole=name=>stamp('whole'+name,RW+44,RH+44,c=>{wall(c,name,0,RH/2,RW);toy(c,name,0,0,RH/2,RW);inside(c,name,0,RH/2)},Math.min(2,1.1*z*2));
   const inside=(c,name,x,y,k=1,kx=1)=>{const l=+name[4],o=+name[5];lay(c,PlayDepth.inner(pen,l,l===2?o-1:o,RW,RH),x,y-RH*k/2,kx,k)};
   function person(c,r,v,x,y,s,joy){
     // Whoever lives in the room, how it stands and how it takes a blow.
     const boss=r.t==='boss',hit=act&&act.r===r&&act.blow&&act.res==='ok',k=r.k,fr=pen.frames(k),wind=act&&act.r===r&&act.res==='bump'&&act.step==='hit',age=hit?act.t-.24:0;
     let f=t*(boss?5:7)+v.y/50,q={flip:true};if(hit){q.wash=age<.10?'rgba(255,255,255,.85)':'';q.sx=1-jelly(age,.3);q.sq=1+jelly(age,.3);f=fr>4?fr-1:0;q.rot=Math.min(1.1,age*2.2);x+=age*(boss?46:80);y-=Math.sin(Math.min(1,age*2.4)*Math.PI)*(boss?18:34);q.alpha=1-Math.max(0,age-.34)*4;if(q.alpha<=0)return}
     else if(act&&act.r===r&&act.step==='go'&&act.res==='ok'){x+=Math.sin(t*75)*2.6;q.sx=1.07;q.sq=.92}
     else if(act&&act.r===r&&act.raps&&!act.blow){x+=act.raps*5;q.wash=act.t%.08<.05?'rgba(255,255,255,.75)':'';q.sx=1.14;q.sq=.88}
     else if(wind){f=boss&&fr>5?5:f;x-=Math.sin(Math.min(1,act.t*5)*Math.PI)*34;q.sx=1.08}
     toy(c,k,f,x,y,s,{...q,sy:(q.sq||1)*(1+Math.sin(t*4+v.y)*.025)})
   }
   function drawRoom(c,r,i,at){
     const v=view[at][i];if(v.gone||v.hid)return;const boss=r.t==='boss',w=wob.find(q=>q.at===at&&q.i===i),x=PX(at)+v.x+(w?Math.sin(t*60)*5:0),y=-v.y,live=at===m.at,hot=drag&&live&&drag.over===i,hint=live&&hintAt===i&&hintT>0,sq=v.sq?jelly((1-v.sq)/1.7,.11):0,name=room(at,i);
     c.save();if(sq){c.translate(x,y);c.scale(1+sq*.7,1-sq);c.translate(-x,-y)}
     if(boss){toy(c,name,0,x,y,RW*cols,cols>1?undefined:{sy:2});inside(c,name,x,y,2,cols)}else lay(c,whole(name),x,y-RH/2);
     const hw=RW*(boss?cols:1),hh=RH*(boss?2:1);
     if(hot||hint){const z=m.can(i),good=hint||z;c.lineWidth=8;c.strokeStyle='#fff';round(c,x-hw/2+4,y-hh+3,hw-8,hh-6,14);c.stroke();c.lineWidth=4.5;c.strokeStyle=good?'#6fd04a':'#ff5f7a';c.stroke();if(good)lit(c,()=>light(c,x,y-hh/2,hw*.6,'190,255,140',.28+.1*Math.sin(t*8)))}
     const cx=x+26,base=y-13,here=act&&act.r===r,joy=here&&act.step!=='go';
     if(boss){
       const s=r.elite?168:(k=>k==='g-king'?206:226)(r.k);pen.shade(c,x+34,base,52,11,.26);if(r.who>=0&&!(here&&act.blow)){toy(c,PALS[r.who]+'-cold',t*4,x-58*(cols>1?1.7:1),base,82);toy(c,'cage',0,x-58*(cols>1?1.7:1),base+4,116)}else if(here&&act.blow)toy(c,PALS[r.who]+'-cheer',t*11,x-52*(cols>1?1.7:1),base,92);
       person(c,r,v,x+34,base,s);
       if(r.elite)toy(c,'crown',0,x+34,base-s*.62+Math.sin(t*6)*2,58);
       if(!here||!act.blow){tag(c,x+34,y-hh+24,short(live?m.worth(r):r.v),'foe',32);if(r.phases>1)for(let j=0;j<r.phases;j++)toy(c,'heart',0,x+34+(j-(r.phases-1)/2)*25,y-hh+58,j>=r.phase?27:27,{alpha:j>=r.phase?1:.22});if(r.zap)tag(c,x+34+66,y-hh+30,'÷2','sub',19)}
     }else if(r.t==='foe'){
       const s=r.big?122:100;pen.shade(c,cx,base,26,7,.24);
       if(here&&act.blow&&r.who>=0&&act.t>.42)toy(c,PALS[r.who]+'-cheer',t*11,cx,base,92);else person(c,r,v,cx,base,s*(k=>k[0]==='g'?.92:1)(r.k));
       if(!(here&&act.blow)){const val=live?m.worth(r):r.v;if(m.twist==='veil'){const ok=live&&m.can(i);toy(c,'mystery',0,cx,base-s*.60,40);tag(c,cx,y-RH+21,'?',live?ok?'add':'foe':'sub',26)}else tag(c,cx,y-RH+21,short(val),'foe',26);if(r.grow){const b=Math.abs(Math.sin(t*4))*4;c.fillStyle='#fff';c.strokeStyle='#e0406a';c.lineWidth=3;c.lineJoin='round';c.beginPath();const ax=cx+44,ay=y-RH+30-b;c.moveTo(ax,ay-13);c.lineTo(ax+10,ay-1);c.lineTo(ax+4,ay-1);c.lineTo(ax+4,ay+8);c.lineTo(ax-4,ay+8);c.lineTo(ax-4,ay-1);c.lineTo(ax-10,ay-1);c.closePath();c.stroke();c.fillStyle='#ff6a8a';c.fill()}}
     }else if(!joy){
       const bob=Math.sin(t*3+i)*3,by=base-4+bob,put=(n,s=78,o)=>{pen.shade(c,cx,base,20,6,.2);toy(c,n,0,cx,by,s,o)};
       if(r.t==='add'){if(r.lock&&r.who>=0){toy(c,PALS[r.who]+'-idle',t*6,cx,base,84);toy(c,'cage',0,cx,base+3,112)}else put('potion'+(r.pic||0),88);tag(c,cx,y-RH+21,'+'+short(r.v),'add',25)}
       else if(r.t==='mul'){lit(c,()=>light(c,cx,base-32,58,'255,226,110',.75+.2*Math.sin(t*4)));put('star',88,{rot:Math.sin(t*2)*.16});tag(c,cx,y-RH+21,'×'+r.v,'mul',28)}
       else if(r.t==='star'){lit(c,()=>light(c,cx,base-30,62,'255,240,150',.7));put('chest1',92);toy(c,'star',0,cx,base-48+bob*1.6,50,{rot:Math.sin(t*3)*.2});tag(c,cx,y-RH+21,'÷2','sub',23)}
       else if(r.t==='sub'){for(const d of[-24,24])toy(c,'spikes',0,cx+d,base+2,72);tag(c,cx,y-RH+21,'-'+short(r.v),'sub',24)}
       else if(r.t==='key'){lit(c,()=>light(c,cx,base-26,44,'255,226,110',.6));put('key',72,{rot:Math.sin(t*2.6)*.25})}
       else if(r.t==='box'){put('mystery',96,{rot:Math.sin(t*7)*.05});tag(c,cx,y-RH+21,'?','mul',26)}
       else if(r.t==='mirror'){lit(c,()=>light(c,cx,base-30,54,'200,190,255',.6));put('mirror',96);tag(c,cx,y-RH+21,live&&m.n>9?short(rev(m.n)):'↔','me',21)}
       else if(r.t==='bomb'){put('bomb',92,{rot:Math.sin(t*9)*.06});lit(c,()=>light(c,cx+2,base-72+bob,20+Math.random()*6,'255,190,80',.95))}
       else if(r.t==='shield')put('shield',84,{rot:Math.sin(t*2)*.1})
     }
     if(r.lock&&live&&!m.about().keys&&!r.done){toy(c,'lock',0,cx+ (r.who>=0?0:30),base+2,62,{rot:Math.sin(t*3)*.06})}
     c.restore()
   }
   function draw(c,w,h){
     layout(w,h);const key=w+'x'+h;const now=key+'|'+Math.round(cam*z*2)+'|'+Math.round(ground)+'|'+m0;if(now===held)c.drawImage(host.layer('land',now,c=>view_(c,w,h)),0,0,w,h);else view_(c,w,h);held=now;
     if(P.land<3)for(let i=0;i<3;i++){const x=(((i*.43+t*.006*(1+i%2)-cam*.00016)%1.4)+1.4)%1.4*w-w*.2;c.globalAlpha=.86;toy(c,'cloudlet',0,x,h*(.17+i*.055),62+i%2*34)}c.globalAlpha=1;alive(c,w,h);
     c.save();c.translate(ox,ground);c.scale(z,z);c.translate(-cam,0);
     
     m.towers.forEach((q,at)=>{
       if(Math.abs(at-m0)>1.2)return;const {rows,b}=slots(at);if(!rows)return;
       const wide=cols,X0=PX(at);const peak=[0,0];q.rooms.forEach((r,i)=>{const v=view[at][i];if(!v.gone&&!v.hid)for(let j=0;j<wide;j++)if(wide<2||r.t==='boss'||(v.x>0)==!!j)peak[j]=Math.max(peak[j],v.y+(r.t==='boss'?2:1)*RH)});
       for(let j=0;j<wide;j++)toy(c,'foot'+P.land,0,X0+(wide>1?(j-.5)*RW:0),16,RW*1.2);
       q.rooms.forEach((r,i)=>{const v=view[at][i];if(v.gone||v.hid)return;const n=room(at,i),big=r.t==='boss';if(big)for(let j=0;j<2;j++)wall(c,n,X0+v.x,-v.y-j*RH,RW*cols)});
       q.rooms.forEach((r,i)=>{if(r.t!=='boss')drawRoom(c,r,i,at)});if(b>=0)drawRoom(c,q.rooms[b],b,at);
       for(let j=0;j<wide;j++)if(peak[j])toy(c,'roof'+P.land,0,X0+(wide>1?(j-.5)*RW:0),-peak[j]+4,RW*1.1)
     });
     // Dream's own tower: every floor won, the newest at the bottom
     const hx=HX(),n=Math.min(home.length,Math.ceil((ground/z)/RH)+1);toy(c,'foot0',0,hx,16,RW*1.2);
     const tall=n>=home.length;if(tall)toy(c,'roof5',0,hx,-(n*RH+Math.min(0,lift))+4,RW*1.1);
     for(let i=n-1;i>=0;i--){
       const f=home[i],e=1-(1-f.t)**3,x=hx+(f.from?f.from.x*(1-e):0),y=i*RH+(i?lift:0)+(f.from?f.from.y*(1-e)+Math.sin(e*Math.PI)*64:0);
       const j=f.t<1?0:jelly(t-wonT-.3-i*.05,.09);if(f.t<1)toy(c,f.room,0,x,-y,RW,{rot:Math.sin(e*Math.PI)*-.10});else lay(c,whole(f.room),x,-y-RH/2*(1-j),1+j*.6,1-j);
       if(i&&f.who>=0){const p=x+Math.sin(t*1.1+i)*26,d=Math.cos(t*1.1+i);pen.shade(c,p,-y-13,18,5,.2);if(m.done?.won)toy(c,PALS[f.who]+'-cheer',t*11+i,p,-y-13,84);else toy(c,PALS[f.who]+'-se',t*9+i,p,-y-13,84,{flip:d<0})}
       else if(i&&f.item&&f.t>=1){const o={mul:'star',add:'potion1',key:'key',shield:'shield',box:'gift',mirror:'mirror',star:'chest1',bomb:'candy',sub:'heart',foe:'mushroom',boss:'crown'}[f.item];toy(c,o,0,x,-y-14,54)}
     }
     hero(c,hx);
     fx.draw(c);c.restore();land.front(c,cam*z);
     if(first&&level===1&&!m.won&&!act&&!drag){const k=t*.5%1,i=m.best(),[ax,ay]=where(-1),[bx,by]=where(i),e=k<.7?(1-Math.cos(k/.7*Math.PI))/2:1;c.globalAlpha=k>.85?(1-k)/.15:Math.min(1,k*8);hand(c,ax+(bx-ax)*e+10,ay+(by-ay)*e+16);c.globalAlpha=1}
     else if(hintAt>=0&&hintT>0){const [x,y]=where(hintAt);hand(c,x+16,y+26+Math.abs(Math.sin(t*5))*9)}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.3?1-(k-1.3)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.25);c.scale(s,s);text(c,msg.txt,0,0,Math.min(46,w*.11),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(20,w*.05);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h-s*(w>h?1.3:1.9);round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   // Small lives in the air: butterflies, bubbles, sand, stars, embers.
   function alive(c,w,h){
     if(host.calm())return;const L=P.land;
     for(let i=0;i<(L===0?4:9);i++){
       const a=i*2.4,k=(t*(.05+i%4*.014)+i*.273)%1;
       if(L===0){const x=w*(.5+.46*Math.sin(t*.21+a)),y=ground-44-60*Math.abs(Math.sin(t*.34+a*1.7))-i*22,f=Math.abs(Math.sin(t*9+a));lay(c,stamp('fly'+i%3,26,20,c=>{const [p,q]=[['#ffb0d0','#f0609a'],['#ffe27a','#f0a02e'],['#a8dcff','#4f9cf0']][i%3];for(const s of[-1,1]){PlayDepth.ball(c,s*5.4,-2.6,5,'#ffffff',p,q);PlayDepth.ball(c,s*4,3.4,3.4,'#ffffff',p,q)}c.fillStyle='#6a3b2a';c.beginPath();c.ellipse(0,0,1.3,5,0,0,TAU);c.fill()}),x,y,.25+f*.8,1)}
       else if(L===4)lit(c,()=>light(c,w*((i*.37+Math.sin(t*.4+a)*.03)%1),ground-k*h*.6,4+i%3*2,'255,150,200',.8*(1-k)));
       else if(L===3)lit(c,()=>light(c,w*((i*.37)%1),h*(.14+(i*.17)%.5),5+7*Math.max(0,Math.sin(t*2+a)),'255,250,220',.9*Math.max(0,Math.sin(t*2+a))));
       else if(L===1)lay(c,stamp('bub',22,22,c=>{const g=c.createRadialGradient(-3,-3,1,0,0,10);g.addColorStop(0,'rgba(255,255,255,.1)');g.addColorStop(.8,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,.8)');c.fillStyle=g;c.beginPath();c.arc(0,0,10,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(-4,-4.6,2.6,1.6,-.7,0,TAU);c.fill()}),w*(((i*.37)%1)+Math.sin(t+a)*.02),ground-k*h*.55,.4+i%3*.25);
       else{c.globalAlpha=.5*Math.sin(k*Math.PI);pen.spot(c,w*((k*1.3+i*.13)%1.1),ground-14-(i*31)%110-Math.sin(k*9)*6,2+i%3,'#fff0c8',1.4);c.globalAlpha=1}
     }
   }
   function hero(c,hx){
     let x=hx+(0),y=-13,s=118*(1+Math.min(.14,Math.log10(m.n+1)*.028)),name='dream-idle',f=t*7,flip=false,rot=0,wash='',j=jelly(t-landT,.2)+Math.sin(t*4)*.012;const a=act;
     if(m.done?.won&&(!a||a.step==='slide')){name='dream-cheer';f=t*11}
     else if(a){
       if(a.step==='go'){const k=a.t/.40;x=a.from.x+(a.to.x-a.from.x)*k;y=-a.from.y-(a.to.y-a.from.y)*k-Math.sin(k*Math.PI)*76;name='dream-e';f=k*14;rot=Math.sin(k*Math.PI)*.12;j=-.17*Math.abs(Math.cos(k*Math.PI));if(Math.random()<.6)fx.add({kind:'star',x,y:y-40,life:.35,r:6,color:'#fff3b0'})}
       else if(a.step==='hit'){x=a.to.x;y=-a.to.y;if(a.res==='bump'){const k=Math.max(0,a.t-.16);name=k?'dream-hurt':'dream-e';f=k*10;x-=k*60;y-=Math.sin(Math.min(1,k*2.4)*Math.PI)*36}else if(a.foe){name='dream-smash';f=Math.min(9.9,a.t*17);x+=Math.sin(Math.min(1,a.t*3)*Math.PI)*12}else{name='dream-cheer';f=a.t*18;x+=26}}
       else if(a.step==='back'){const k=Math.min(1,a.t/.40),e=k;x=a.to.x+(hx-a.to.x)*e;y=-a.to.y*(1-e)-13*e-Math.sin(k*Math.PI)*(a.res==='bump'?88:58);if(a.res==='bump'){name='dream-dizzy';f=t*8;rot=-k*TAU}else{name='dream-e';f=k*14;flip=true;j=-.15*Math.abs(Math.cos(k*Math.PI))}}
       else if(a.step==='slide'){name='dream-e';f=a.t*22;x=hx+a.t*60}
     }else if(drag?.grab&&drag.moved){x=wx(drag.x);y=-wy(drag.y)+44;name='dream-lift';f=t*9;rot=Math.sin(t*9)*.07;c.setLineDash([3,14]);c.lineCap='round';c.lineWidth=8;c.strokeStyle='#fff';c.beginPath();c.moveTo(hx,-60);c.quadraticCurveTo((hx+x)/2,Math.min(-60,y)-80,x,y-46);c.stroke();c.setLineDash([])}
     else if(m0!==m.at||Math.abs(cam-HX())>3){name='dream-e';f=t*13}
     if(y>-20)pen.shade(c,x,-12,25,7,.24);if(m.n>99)lit(c,()=>light(c,x,y-46,64+Math.min(40,Math.log10(m.n)*9),'255,214,90',.34+.1*Math.sin(t*5)));
     if(a&&(a.step==='go'||a.step==='back')&&!host.calm()){for(const g of ghosts){const k=(t-g.t)/.16;if(k<1)toy(c,g.n,g.f,g.x,g.y,s,{flip,rot:g.r,alpha:.34*(1-k),wash:'rgba(255,214,90,.8)'})}if(!ghosts.length||t-ghosts[ghosts.length-1].t>.035)ghosts.push({x,y,n:name,f,r:rot,t});while(ghosts.length>5)ghosts.shift()}else ghosts.length=0;
     if(m.n>99&&Math.random()<.16)fx.add({kind:'streak',x:x+(Math.random()-.5)*60,y:y-10,vx:0,vy:-120-Math.random()*90,life:.5,r:12,color:'#ffc63e'});
     toy(c,name,f,x,y,s,{flip,rot,wash,sx:1+j,sy:1-j});
     if(m.sh>0)for(let i=0;i<m.sh;i++)toy(c,'shield',0,x+38+i*16,y-14+Math.sin(t*4+i)*3,46);
     tag(c,x,y-s*.86-(big>0?Math.sin(big*TAU)*5:0),short(Math.round(shown)),'me',30*(big>0?1+.12*big+Math.abs(jelly(.5-big,.62)):1)*(short(Math.round(shown)).length>6?.8:1))
   }
   function hand(c,x,y){c.save();c.translate(x,y);c.rotate(-.35);c.fillStyle='#fff';c.strokeStyle='#7a4318';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.arc(0,-1,6,Math.PI,0);c.lineTo(6,16);c.quadraticCurveTo(20,14,20,24);c.lineTo(18,38);c.quadraticCurveTo(16,46,6,46);c.lineTo(-4,46);c.quadraticCurveTo(-10,44,-14,34);c.lineTo(-20,24);c.quadraticCurveTo(-18,17,-11,22);c.lineTo(-6,27);c.closePath();c.fill();c.stroke();c.restore()}
   const where=i=>{if(i<0)return [X(HX()),Y(46)];const v=view[m.at][i];return [X(PX(m.at)+v.x),Y(v.y+(m.tower().rooms[i].t==='boss'?RH:50))]};
   return {model:m,tick,draw,down,move,up,press,where,cancel(){drag=null},get busy(){return !!act},get over(){return over},
     hud:()=>'<span class="plHearts">'+Array.from({length:m.full},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">'+pen.chip('heart',1.2)+'</i>').join('')+'</span><span class="plFloor">'+m.towers.map((q,i)=>'<u class="'+(i<m.at||m.done?.won?'on':i===m.at?'now':'')+(q.top?' top':'')+'"></u>').join('')+'</span>'+
       (P.third==='star'?'<span class="plHearts"><i class="'+(m.star?'on':'')+'">'+pen.chip('star',1.25)+'</i></span>':'')+
       '<button data-play="undo" class="plUndo'+(m.stuck?' ping':'')+'"'+(m.past.length&&!m.done&&!(m.strict&&m.free<1)?'':' disabled')+' aria-label="되돌리기">'+pen.chip('mirror',1.6)+(m.free>0?'<b>'+m.free+'</b>':'')+'</button><button data-play="hint" class="plUndo"'+(m.hints>0&&!m.done?'':' disabled')+' aria-label="도움말">'+pen.chip('potion1',1.5)+'<b>'+m.hints+'</b></button>'+
       (m.idle()?'<button data-play="onward" class="plUndo ping" aria-label="다음 탑으로"><b>다음 ›</b></button>':'')}
 }
 return Object.freeze({HEARTS,NEW,BOONS,PALS,meet,worth,outcomes,solve,luck,plan,goals,sheets,build,model,create})
})();
