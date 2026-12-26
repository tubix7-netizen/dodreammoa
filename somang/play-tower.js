// 마왕을 찾아서: a number puzzle on islands seen from a corner. Dream walks from
// the camp to the demon's castle. Only a smaller number can be beaten, and its
// courage is added to Dream's; whatever stands in a passage must be dealt with
// before the ground behind it can be reached. So the way is free and the order
// is everything: stars multiply (late is better), rune gates want a number,
// keys open a door or a cage, thorns cost courage, cracked bridges bear one
// crossing, levers raise one bridge and sink another, grumps grow with every
// fight, bombs halve those around them, lightning halves the winner.
// A map is made along one winning order and the demon is then measured against
// the best order found, so late ones ask for a plan. The rules know nothing of
// a screen; play-quest.js shows them on a graphics card, the end of this file
// draws them flat.
globalThis.PlayTower=(()=>{
 'use strict';
 const HEARTS=3,CAP=9999999,TAU=Math.PI*2,bits=n=>{let k=0;while(n){n&=n-1;k++}return k};
 const foes=[['slime','g-foe0','g-foe1'],['crab','jelly','g-foe2'],['cactus','g-foe3','imp'],['cloud','ghost','bat'],['drake','g-foe4','ghost']],KINGS=['g-king','queen','sheriff','thunder','dragon'];
 const PALS=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
 // When each thing is first met, and what is said about it then.
 const NEW={mul:[3,'별은 숫자를 곱해요'],box:[4,'무엇이 들었을까요?'],gate:[5,'문의 숫자만큼 용기가 필요해요'],key:[6,'열쇠로 문이나 우리를 열어요'],sub:[8,'가시 다리는 용기를 깎아요'],shield:[11,'방패는 한 번 막아 줘요'],crack:[13,'한 번 건너면 무너져요'],grow:[15,'싸울 때마다 자라요'],bomb:[17,'폭탄은 둘레의 심술을 절반으로!'],zap:[21,'번개 심술이는 용기를 절반 깎아요'],lever:[23,'지렛대는 다리를 바꿔요'],portal:[26,'빛나는 원은 서로 이어져요']};
 const FOE=r=>r.t==='foe'||r.t==='boss',DULL={foe:0,boss:0,guard:false};
 const LINK={way:1,portal:1,lift:1,sink:1};   // passages nobody has to deal with

 // ------------------------------------------------------------- the rules
 // Whether a passage can simply be walked through now.
 const passable=(r,mask,i)=>r.t==='way'||r.t==='portal'||(r.t==='lift'?mask>>r.by&1:r.t==='sink'?!(mask>>r.by&1):r.t!=='crack'&&mask>>i&1);
 function reach(L,mask,pos){
   let seen=1<<pos,grown=true;
   while(grown){grown=false;for(const [i,r] of L.edges)if(passable(r,mask,i)){const a=seen>>r.a&1,b=seen>>r.b&1;if(a!==b){seen|=1<<(a?r.b:r.a);grown=true}}}
   return seen
 }
 const about=(L,mask)=>{let keys=0,fights=0;L.objs.forEach((r,i)=>{if(mask>>i&1){if(r.t==='key')keys++;if(r.lock||r.t==='door')keys--;if(FOE(r))fights++}});return {keys,fights,mask}};
 const worth=(r,q)=>{let v=r.v+(r.grow||0)*q.fights;for(const b of r.near||[])if(q.mask>>b&1)v/=2;return Math.max(1,Math.ceil(v))};
 // One thing: [courage, shields] afterwards, null when it is too strong, undefined while shut.
 function meet(n,sh,r,q,edge=DULL){
   if((r.lock||r.t==='door')&&q.keys<1)return undefined;
   if(FOE(r)){const v=worth(r,q);if(n*(1+(r.t==='boss'?edge.boss:edge.foe))>v){const s=Math.min(CAP,n+v);return [r.zap?Math.ceil(s/2):s,sh]}return sh>0&&(r.t==='foe'||edge.guard)?[n,sh-1]:null}
   if(r.t==='add'||r.t==='pal')return [Math.min(CAP,n+r.v),sh];
   if(r.t==='mul')return [Math.min(CAP,n*r.v),sh];
   if(r.t==='box')return [Math.min(CAP,r.op==='×'?n*r.v:n+r.v),sh];
   if(r.t==='gate')return n>=r.v?[n,sh]:null;
   if(r.t==='sub')return n>r.v?[n-r.v,sh]:null;
   if(r.t==='shield')return [n,Math.min(3,sh+1)];
   return [n,sh]
 }
 // What can be walked up to from where Dream stands.
 function near(L,i,mask,seen){
   const r=L.objs[i];if(mask>>i&1||LINK[r.t])return false;
   if(r.pre!=null&&!(mask>>r.pre&1))return false;
   if(r.a==null)return !!(seen>>r.in&1);
   const a=seen>>r.a&1,b=seen>>r.b&1;return r.t==='crack'?a!==b:!!(a||b)
 }
 const beyond=(r,seen,pos)=>r.a==null?r.in:r.t==='crack'?seen>>r.a&1?r.b:r.a:seen>>r.a&1?r.a:r.b;
 // Looks for a way to the demon: the strongest one arrived with, and its first
 // step. Layer by layer, keeping those with much courage and those with much
 // still to gain. sure: nothing was left out, so that a "no" is a no.
 function solve(L,n,{mask=0,sh=0,pos=0,pals=false,edge=DULL,wide=150,quick=false}={}){
   // `quick`: any way will do. A narrow look mostly finds one at once.
   if(quick){const s=solve(L,n,{mask,sh,pos,pals,edge,wide:9,quick:null});if(s.ok||s.sure)return s}
   const objs=L.objs,kings=objs.map((r,i)=>r.t==='boss'?i:-1).filter(i=>i>=0),need=pals?objs.reduce((a,r,i)=>r.t==='pal'?a|1<<i:a,0):0,home=objs[kings[0]].in;
   const rest=mask=>{let a=0,m=1;objs.forEach((r,i)=>{if(mask>>i&1)return;if(r.t==='mul'||r.op==='×')m*=r.v;else if(r.t==='foe'||r.t==='add'||r.t==='pal'||r.t==='box')a+=r.v});return [a,m]};
   let layer=[{n,mask,sh,pos,first:-1}],best=null,sure=true,seenMax=0;
   const last=s=>{let q=s.n,z=s.sh,mk=s.mask;for(const k of kings){if(mk>>k&1)continue;const o=meet(q,z,objs[k],about(L,mk),edge);if(!o)return 0;q=o[0];z=o[1];mk|=1<<k}return q};
   while(layer.length){
     const next=new Map();
     for(const s of layer){
       const seen=reach(L,s.mask,s.pos),q=about(L,s.mask);
       if(seen>>home&1&&(s.mask&need)===need){seenMax=Math.max(seenMax,s.n);const e=last(s);if(e&&(!best||s.n>best.n))best={n:s.n,end:e,first:s.first<0?kings.find(k=>!(s.mask>>k&1)):s.first,mask:s.mask};if(e&&quick===null)return {ok:true,sure,best,most:seenMax}}
       for(let i=0;i<objs.length;i++){
         const r=objs[i];if(r.t==='chest'||!near(L,i,s.mask,seen))continue;const z=meet(s.n,s.sh,r,q,edge);if(!z)continue;
         const mk=s.mask|1<<i,pos=beyond(r,seen,s.pos),key=(mk*4+z[1])*(r.t==='crack'?64:1)+(L.fixed?0:reach(L,mk,pos)*2**28),o=next.get(key);
         if(!o||o.n<z[0])next.set(key,{n:z[0],mask:mk,sh:z[1],pos,first:s.first<0?i:s.first})
       }
     }
     layer=[...next.values()];
     if(layer.length>wide*2){sure=false;const a=layer.sort((x,y)=>y.n-x.n).slice(0,wide);for(const s of layer){const [p,m]=rest(s.mask);s.pot=(s.n+p)*m}const b=layer.slice(wide).sort((x,y)=>y.pot-x.pot||y.n-x.n).slice(0,wide);layer=[...a,...b]}
   }
   return {ok:!!best,sure,best,most:seenMax}
 }

 // ------------------------------------------------------------- the maps
 const plan=level=>{const land=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1;return {land,k,boss:k===10,third:level>=6&&k%2===0?'pals':'undo'}};
 function goals(level){
   const p=plan(level);
   return [p.boss?{pic:KINGS[p.land],t:'대장 이기기'}:{pic:'crown',t:'성문 되찾기'},{pic:'heart',t:'하트 안 잃기'},p.third==='pals'?{pic:'rabbit-idle',t:'친구 모두 구하기'}:{pic:'mirror',t:'되돌리지 않기'}]
 }
 const STEP=4,key=(x,y)=>x+','+y;
 function draft(level,dice){
   const p=plan(level),L=p.land,may=k=>level>=NEW[k][0],fresh=Object.keys(NEW).find(k=>NEW[k][0]===level),boss=p.boss;
   // The islands: a crooked way up from camp to castle, and side branches.
   const many=Math.min(11,3+Math.floor(level*.45)+(boss?1:0)),C=many<5?2:3,full=Math.min(18,Math.round(8+level*.55)),start=[C>>1,0],at=new Map([[start.join(),0]]),isle=[{x:start[0],y:0,links:[]}],edges=[],join=(a,b)=>{edges.push([a,b]);isle[a].links.push(b);isle[b].links.push(a)};
   const add=(x,y,from)=>{const i=isle.length;isle.push({x,y,links:[]});at.set(x+','+y,i);join(from,i);return i};
   let cur=0;const mainLen=Math.max(2,Math.round(many*.62));
   while(isle.length<mainLen){const q=isle[cur],opt=[[0,1],[0,1],[1,0],[-1,0]].map(([a,b])=>[q.x+a,q.y+b]).filter(([x,y])=>x>=0&&x<C&&!at.has(x+','+y));const [x,y]=opt.length?dice.pick(opt):[q.x,q.y+1];cur=add(x,y,cur)}
   const top=isle[cur],castle=(()=>{const i=add(top.x,top.y+1,cur);return i})();
   for(let g=0;isle.length<many&&g<60;g++){const i=dice.int(0,isle.length-1);if(i===castle)continue;const q=isle[i],[dx,dy]=dice.pick([[1,0],[-1,0],[0,1],[1,0],[-1,0]]),x=q.x+dx,y=q.y+dy;if(x<0||x>=C||y<0||y>isle[castle].y||at.has(x+','+y))continue;add(x,y,i)}
   // Ground: three by three with worn corners; the middle and the way out stay.
   const cells=new Map(),put=(x,y,o)=>cells.set(key(x,y),{x,y,...o}),room=isle.map((q,i)=>{const free=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const corner=a&&b;if(corner){free.push([q.x*STEP+a,q.y*STEP+b]);continue}if(a||b){const out=q.links.some(l=>isle[l].x-q.x===a&&isle[l].y-q.y===b);if(!out&&dice()<.22&&i!==castle)continue}put(q.x*STEP+a,q.y*STEP+b,{r:i})}return dice.mix(free)});
   const objs=[],placed=(i,o)=>{const c=room[i].pop();if(!c)return -1;const q=isle[i],mx=q.x*STEP,my=q.y*STEP;if(!cells.has(key(c[0],my))&&!cells.has(key(mx,c[1])))put(c[0],my,{r:i});put(c[0],c[1],{r:i});objs.push({...o,x:c[0],y:c[1],in:i});return objs.length-1};
   const gap=(a,b)=>[isle[a].x*STEP+(isle[b].x-isle[a].x)*2,isle[a].y*STEP+(isle[b].y-isle[a].y)*2];
   const link=(a,b,o)=>{const [x,y]=gap(a,b);put(x,y,{r:-1,o:objs.length});objs.push({...o,x,y,a,b});return objs.length-1};

   let n=dice.int(4,9);const first=n,have=[0],mine=new Set([0]),held=[];let fights=0,who=dice.int(0,7),keys=0,extra=0;
   const foe=(lo,hi,q={})=>{const v=Math.max(1,Math.min(n-1,Math.round(n*(lo+dice()*(hi-lo)))));fights++;n+=v;return {t:'foe',v,k:foes[L][dice.int(0,2)],s:dice.int(0,2),...q}};
   // Somewhere behind us with room to spare.
   const back=()=>{const l=dice.mix(have.filter(i=>room[i].length>0&&i!==castle));return l.length?l[0]:-1};
   const pools=()=>dice.mix([...(may('gate')?['gate']:[]),...(may('key')?['door','door']:[]),...(may('sub')?['sub']:[]),...(may('shield')?['guard']:[]),...(may('crack')?[]:[]),...(may('grow')?['grow']:[]),...(may('bomb')?['bomb']:[]),...(may('zap')?['zap']:[])]);
   let pool=pools();if(fresh){const f={key:'door',shield:'guard'}[fresh]||fresh;if(['gate','door','sub','guard','grow','bomb','zap'].includes(f)){pool=[f,...pool.filter(q=>q!==f)]}}
   function blocker(a,b){
     // The thing in the passage from a (ours) to b.
     const roll=dice(),kind=(level<5?false:roll<.58||fresh&&pool.length&&!pool.used)?pool.shift():null;if(kind)pool.used=1;if(!pool.length)pool=Object.assign(pools(),{used:1});
     if(kind==='gate')return link(a,b,{t:'gate',v:Math.max(2,Math.round(n*(.80+dice()*.18)))});
     if(kind==='door'&&room.some((r,i)=>mine.has(i)&&r.length)){placed(back(),{t:'key',v:0});return link(a,b,{t:'door',v:0})}
     if(kind==='sub'){const v=Math.max(2,Math.round(n*(.14+dice()*.16)));if(n>v+2){n-=v;return link(a,b,{t:'sub',v})}}
     if(kind==='guard'&&back()>=0){placed(back(),{t:'shield',v:0});return link(a,b,{t:'foe',v:Math.round(n*(1.25+dice()*.8)),k:foes[L][dice.int(0,2)],s:2,big:1})}
     if(kind==='grow'){const e=Math.max(3,Math.round(n*(.6+dice()*.35))),w=Math.max(1,Math.round(e*.10)),v=e-w*fights;if(v>1){fights++;n+=e;return link(a,b,{t:'foe',v,grow:w,k:foes[L][dice.int(0,2)],s:1})}}
     if(kind==='bomb'&&room[a].length){const b_=placed(a,{t:'bomb',v:0}),e=Math.max(2,Math.round(n*(.6+dice()*.34))),i=link(a,b,{t:'foe',v:e*2,k:foes[L][dice.int(0,2)],s:2,big:1});fights++;n+=e;objs[b_].tag=1;return i}
     if(kind==='zap'){const v=Math.max(2,Math.min(n-1,Math.round(n*(.75+dice()*.2))));fights++;n=Math.ceil((n+v)/2);return link(a,b,{t:'foe',v,zap:1,k:foes[L][dice.int(0,2)],s:1})}
     return link(a,b,foe(level<3?.3:.45,level<3?.75:.97))
   }
   function furnish(i){
     if(i===castle)return;const deep=level<4?1:dice()<.38?2:1;
     for(let z=0;z<deep&&room[i].length>1&&objs.length<full;z++){
       const roll=dice();
       if(may('mul')&&(roll<.20&&objs.filter(o=>o.t==='mul'||o.op==='×').length<2+(level>24))){const v=level>=19&&dice()<.25?3:2;placed(i,{t:'mul',v});if(dice()<.5)n*=v;else held.push(v)}
       else if(roll<.44){const v=Math.max(2,Math.round(n*(.18+dice()*.28)));placed(i,{t:'add',v,pic:dice.int(0,2)});n+=v}
       else if(level>1&&roll<.66){const lock=may('key')&&dice()<.45&&back()>=0,v=Math.max(2,Math.round(n*(.15+dice()*.22)));if(lock)placed(back(),{t:'key',v:0});placed(i,{t:'pal',v,who:who++%8,...(lock?{lock:1}:{})});n+=v}
       else if(may('box')&&roll<.76){const x=dice()<.4&&objs.filter(o=>o.t==='mul'||o.op==='×').length<3,v=x?2:Math.max(3,Math.round(n*(.3+dice()*.35)));placed(i,{t:'box',op:x?'×':'+',v});n=x?n*2:n+v}
       else if(level>3&&roll<.84&&!objs.some(o=>o.t==='chest'))placed(i,{t:'chest',v:0});
       else placed(i,foe(.25,.9))
     }
   }
   if(level>3)furnish(0);
   const wait=edges.slice();
   while(wait.length){
     const can=wait.filter(([a,b])=>mine.has(a)!==mine.has(b)&&(a!==castle&&b!==castle));const e=can.length?dice.pick(can):wait.find(([a,b])=>mine.has(a)!==mine.has(b));if(!e)break;wait.splice(wait.indexOf(e),1);
     const [a,b]=mine.has(e[0])?e:[e[1],e[0]];if(objs.length<full+2)blocker(a,b);else link(a,b,{t:'way',v:0});mine.add(b);have.push(b);furnish(b)
   }
   // Short cuts: a second way between two islands.
   const pairs=[];isle.forEach((q,i)=>isle.forEach((o,j)=>{if(j>i&&Math.abs(q.x-o.x)+Math.abs(q.y-o.y)===1&&!q.links.includes(j)&&i!==castle&&j!==castle)pairs.push([i,j])}));
   const cut=(want=false)=>{const q=dice.mix(pairs).pop();if(!q||objs.length>23)return;pairs.splice(pairs.indexOf(q),1);const [a,b]=q,k=want||dice.pick(['sub',...(may('crack')?['crack','crack']:[]),...(may('gate')?['gate']:[]),'foe']);for(const [s,o] of[[a,b],[b,a]]){const dx=isle[o].x-isle[s].x,dy=isle[o].y-isle[s].y,x=isle[s].x*STEP+dx,y=isle[s].y*STEP+dy;if(!cells.has(key(x,y)))put(x,y,{r:s})}
     if(k==='sub'&&may('sub'))link(a,b,{t:'sub',v:Math.max(2,Math.round(n*.08))});else if(k==='crack')link(a,b,{t:'crack',v:0});else if(k==='gate')link(a,b,{t:'gate',v:Math.max(3,Math.round(n*(.3+dice()*.4)))});else link(a,b,{t:'foe',v:Math.max(2,Math.round(n*(.3+dice()*.5))),k:foes[L][dice.int(0,2)],s:1})};
   if(fresh==='crack'||may('crack')&&dice()<.45){if(pairs.length)cut('crack');else{const i=objs.findIndex(o=>o.a!=null&&o.t==='foe'&&!o.big&&isle[o.a].links.length>1&&o.a!==castle&&o.b!==castle&&isle[o.b].links.length===1);if(i>=0){const o=objs[i];objs[i]={t:'crack',v:0,x:o.x,y:o.y,a:o.a,b:o.b}}}}
   if(level>9)for(let i=0;i<1+(dice()<.4);i++)cut();
   // A lever turns two passages round.
   if((fresh==='lever'||may('lever')&&dice()<.45)&&objs.length<24){const c=objs.map((o,i)=>[o,i]).filter(([o])=>o.a!=null&&o.t==='foe'&&!o.big&&!o.grow&&o.a!==castle&&o.b!==castle);if(c.length){const [o,i]=dice.pick(c),r=back();if(r>=0&&r!==o.b){const by=placed(r===o.b?0:Math.min(r,o.a),{t:'lever',v:0});if(by>=0){objs[i]={t:'lift',v:0,x:o.x,y:o.y,a:o.a,b:o.b,by};const s=objs.map((q,j)=>[q,j]).filter(([q,j])=>j!==i&&q.a!=null&&['gate','sub'].includes(q.t)&&q.a!==castle&&q.b!==castle);if(s.length){const [q,j]=dice.pick(s);objs[j]={t:'sink',v:0,x:q.x,y:q.y,a:q.a,b:q.b,by}}}}}}
   // Two rings of light join far places.
   if((fresh==='portal'||may('portal')&&dice()<.4)&&objs.length<24){const l=dice.mix(isle.map((_,i)=>i).filter(i=>i!==castle&&room[i].length));let a=l.pop(),b=l.find(q=>q!=null&&Math.abs(isle[q].y-isle[a].y)>=2);if(a!=null&&b!=null){const p=room[a].pop(),q=room[b].pop();for(const [c,i] of[[p,a],[q,b]]){put(...c,{r:i});put(c[0],isle[i].y*STEP,{r:i})}objs.push({t:'portal',v:0,x:p[0],y:p[1],x2:q[0],y2:q[1],a,b})}}
   if(!objs.some(o=>o.t==='pal')&&p.third==='pals'){const i=back();if(i>=0){placed(i,{t:'pal',v:Math.max(2,Math.round(first*.5)),who:who++%8})}}
   // The demon's hall.
   const c=isle[castle],phases=boss?L<1?2:3:1;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)put(c.x*STEP+a,c.y*STEP+b,{r:castle,hall:1});
   for(let i=0;i<phases;i++)objs.push({t:'boss',v:1,k:boss?KINGS[L]:foes[L][level%3],elite:!boss,phase:i,phases,...(i?{pre:objs.length-1}:{}),...(L>2&&boss&&i===0?{zap:1}:{}),x:c.x*STEP,y:c.y*STEP+1,in:castle,who:(who+i)%8});
   const S={level,start:first,cells:[...cells.values()],objs,isle,castle,home:[isle[0].x*STEP,isle[0].y*STEP],C};
   S.edges=objs.map((o,i)=>[i,o]).filter(([,o])=>o.a!=null);S.fixed=!objs.some(o=>['crack','sink'].includes(o.t));
   // A bomb reaches two steps around itself.
   objs.forEach((o,i)=>{if(o.t!=='bomb')return;objs.forEach(q=>{if(q.t==='foe'&&Math.max(Math.abs(q.x-o.x),Math.abs(q.y-o.y))<=2)(q.near=q.near||[]).push(i)})});
   return S
 }
 // Someone who takes whatever they can: how much courage brings them to the castle.
 function ramble(S,dice){
   let n=S.start,sh=0,mask=0,pos=0,most=0;const king=S.objs.findIndex(o=>o.t==='boss');
   for(let g=0;g<40;g++){const seen=reach(S,mask,pos),q=about(S,mask),can=[];if(seen>>S.castle&1)most=n;S.objs.forEach((r,i)=>{if(r.t==='boss'||r.t==='chest'||!near(S,i,mask,seen))return;const z=meet(n,sh,r,q);if(z)can.push([i,z])});if(!can.length)break;const [i,z]=dice.pick(can),r=S.objs[i];pos=beyond(r,seen,pos);mask|=1<<i;[n,sh]=z}
   return most
 }
 function build(level,dice){
   const p=plan(level),fresh=Object.keys(NEW).find(k=>NEW[k][0]===level),want=p.third==='pals';let best=null,rate=-1;
   for(let i=0,ok=0;i<160&&ok<(level<4?3:5);i++){
     const S=draft(level,dice);if(S.objs.length>27)continue;
     if(fresh&&!S.objs.some(r=>r.t===fresh||r[fresh])&&i<150)continue;
     // As strong as the best way found leaves one, less a little.
     const w=solve(S,S.start,{pals:want});if(!w.most)continue;
     const lo=[];for(let z=0;z<12;z++)lo.push(ramble(S,dice));lo.sort((a,b)=>a-b);const mid=lo[level<11?3:7],top=w.most,hard=level<11?(level-1)*.055:Math.min(.92,.32+p.k*.04+p.land*.08);
     // the demon stands between what luck brings and what a plan brings
     let n=top;const kings=S.objs.filter(o=>o.t==='boss');let v=Math.max(1,Math.min(top-1,Math.round(Math.max(top*(level<11?.3:.42),mid+(top-mid)*hard)*.985)));
     kings.forEach((k,z)=>{k.v=z?Math.max(1,Math.min(n-1,Math.round(n*(.58+dice()*.3)))):v;n=k.zap?Math.ceil((n+k.v)/2):n+k.v});
     if(!solve(S,S.start,{pals:want,quick:true}).ok)continue;ok++;
     const spread=(top-mid)/top,r=(level<4?1-spread:Math.min(.6,spread))+S.objs.length*.012-(S.objs.some(o=>o.t==='chest')||level<4?0:.05)+(new Set(S.objs.map(o=>o.t)).size)*.02;S.luck=lo.filter(q=>q>kings[0].v).length/12;
     if(r>rate){rate=r;best=S}
   }
   if(best)return best;for(let g=0;g<200;g++){const S=draft(level,dice),w=solve(S,S.start,{pals:want});if(!w.most)continue;let n=w.most;for(const k of S.objs)if(k.t==='boss'){k.v=Math.max(1,Math.floor(n*.6));n=k.zap?Math.ceil((n+k.v)/2):n+k.v}if(solve(S,S.start,{pals:want,quick:true}).ok)return S}
   throw new Error('no map for '+level)
 }

 // What a chest holds: one of three gifts.
 const BOONS={apple:['꿀 사과','용기 +12%','g-heart'],heart:['하트 하나','하트 +1','heart'],mirror:['거울 조각','되돌리기 +1','mirror'],lamp:['작은 등불','도움말 +1','lamp'],shield:['새 방패','방패 하나','shield'],dice:['운명의 상자','용기 두 배 아니면 꽝','mystery',1],sword:['날 선 칼','조금 센 심술이도 거뜬','sword',1]};
 // opt: treasures (play-gear.js), how much stronger the grumps are, a twist.
 function model(level,dice,skill=[0,0,0,0],opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const stage=build(level,dice),P=plan(level),edge={foe:gv('sword'),boss:gw('sword')?gv('sword')+(gw('sword')>1?.05:0):0,guard:gw('crown')>0};if(gw('sword')>1)edge.foe+=.05;
   let start=stage.start;const guards=Math.min(3,Math.floor(gv('crown'))*(gw('crown')>1?2:1)),pals=P.third==='pals';
   const more=tw==='brave'?1.6:1;start=Math.round(start*more);
   if(G.potion)start=Math.max(start+1,Math.round(start*(1+gv('potion'))));
   // Stronger grumps, but only as far as someone equipped as such a map expects
   // still finds a way, and this climber too.
   const fair={foe:Math.min(.25,rise*.08),boss:Math.min(.12,rise*.04),guard:false},fairN=Math.round(stage.start*more*(1+Math.min(.9,rise*.28))),way=S=>solve(S,start,{sh:guards,pals,edge,quick:true}).ok&&(!rise||solve(S,fairN,{pals,edge:fair,quick:true}).ok);
   const harder=(r,g)=>({...stage,objs:stage.objs.map(q=>FOE(q)||q.t==='gate'?{...q,v:Math.max(1,Math.round(q.v*(1+r))),...(g&&q.t==='foe'&&!q.grow?{grow:Math.max(1,Math.round(q.v*.05))}:{})}:{...q})}),bind=S=>{S.edges=S.objs.map((o,i)=>[i,o]).filter(([,o])=>o.a!=null);return S};
   let L=bind({...stage,objs:stage.objs.map(q=>({...q}))});
   const top=Math.min(3,rise+(more>1?.5:0));if(top||tw==='grow')search:for(const g of tw==='grow'?[1,0]:[0])for(let r=top;r>=0;r-=Math.max(.03,top/9)){const S=bind(harder(r,g));if(way(S)){L=S;stage.rose=r;stage.grew=g;break search}}
   const HEART=(tw==='care'?1:HEARTS+Math.floor(skill[0]/2))+Math.floor(gv('heart'));
   const m={level,plan:P,stage:L,objs:L.objs,n:start,sh:guards,pos:0,cell:[...L.home],mask:0,full:HEART,hearts:HEART,free:skill[1]+Math.floor(gv('mirror'))+(opt.far?Math.max(0,3-Math.ceil(opt.far/20)):0),strict:!!opt.far,hints:1+skill[2]+Math.floor(gv('lamp'))+(tw==='care'?1:0),twist:tw,gear:G,lives:gw('heart'),offer:null,edge,undos:0,lost:0,past:[],saved:0,won:0,events:[],met:new Set(),done:null,stuck:false,lit:0};
   m.seen=()=>reach(L,m.mask,m.pos);m.about=()=>about(L,m.mask);m.worth=r=>worth(r,m.about());m.isDone=i=>!!(m.mask>>i&1);m.keys=()=>m.about().keys;
   m.near=i=>near(L,i,m.mask,m.seen());m.can=i=>m.near(i)?meet(m.n,m.sh,m.objs[i],m.about(),edge):null;
   m.passable=i=>passable(L.objs[i],m.mask,i);
   const pal=()=>m.objs.reduce((a,r,i)=>r.t==='pal'?a+(m.isDone(i)?0:1):a,0);m.left=pal;m.pals=()=>m.objs.filter(r=>r.t==='pal').length;
   // The cells one walks over to thing i (its own cell last), or null.
   const at=new Map(L.cells.map(c=>[key(c.x,c.y),c]));
   m.floor=(x,y)=>{const c=at.get(key(x,y));if(!c)return false;const i=m.objs.findIndex(o=>o.x===x&&o.y===y&&!LINK[o.t]&&o.pre==null);if(i>=0){if(m.objs[i].t==='boss')return m.objs.every((o,j)=>o.t!=='boss'||m.isDone(j));if(m.objs[i].t==='crack')return false;return m.isDone(i)}const l=m.objs.findIndex(o=>o.x===x&&o.y===y&&(o.t==='lift'||o.t==='sink'));return l<0||m.passable(l)};
   m.route=(x,y,last=true)=>{
     const from=key(...m.cell),goal=key(x,y),prev=new Map([[from,null]]),q=[m.cell];if(from===goal)return [];
     while(q.length){const [a,b]=q.shift(),step=[[a+1,b],[a-1,b],[a,b+1],[a,b-1]];for(const o of m.objs)if(o.t==='portal'){if(o.x===a&&o.y===b)step.push([o.x2,o.y2]);if(o.x2===a&&o.y2===b)step.push([o.x,o.y])}
       for(const s of step){const k=key(...s);if(prev.has(k))continue;const end=k===goal;if(!(end&&last&&at.has(k))&&!m.floor(...s))continue;prev.set(k,[a,b]);if(end){const out=[s];let c=[a,b];while(c&&key(...c)!==from){out.unshift(c);c=prev.get(key(...c))}return out}q.push(s)}}
     return null
   };
   const check=()=>{if(m.done)return;const s=solve(L,m.n,{mask:m.mask,sh:m.sh,pos:m.pos,edge,wide:120,quick:true});m.stuck=!s.ok&&(s.sure||!m.objs.some((_,i)=>m.can(i)));if(m.stuck&&m.offer)m.stuck=false;if(m.stuck&&m.strict&&m.free<1){if(m.lives>0){m.lives--;m.free+=2;m.events.push({k:'again'})}else m.done={won:false,shut:true}}};
   m.enter=i=>{
     const r=m.objs[i];if(m.done||m.offer||!r||!m.near(i))return null;
     const q=m.about(),z=meet(m.n,m.sh,r,q,edge),v=FOE(r)?worth(r,q):r.v;
     if(z===undefined){m.events.push({k:'locked',i});return 'locked'}
     if(z===null){if(!FOE(r)){m.events.push({k:'short',i,v});return 'short'}m.hearts--;m.lost++;m.events.push({k:'bump',i,v,n:m.n});m.met.add(r.k);if(gw('lamp')&&!m.lit){m.lit=1;m.hints++}if(!m.hearts){if(m.lives>0){m.lives--;m.hearts=Math.min(m.full,2);m.events.push({k:'again'})}else m.done={won:false}}return 'bump'}
     m.past.push({i,n:m.n,sh:m.sh,saved:m.saved,pos:m.pos,cell:m.cell,mask:m.mask});
     let chest=false;const was=m.n,seen=m.seen(),block=FOE(r)&&z[1]<m.sh;m.pos=beyond(r,seen,m.pos);m.cell=r.t==='boss'?[r.x,r.y-1]:r.t==='crack'?(()=>{const s=L.isle[m.pos],dx=Math.sign(s.x*STEP-r.x),dy=Math.sign(s.y*STEP-r.y);return [r.x+dx,r.y+dy]})():r.t==='gate'||r.t==='door'||r.t==='lever'||r.t!=='foe'||1?[r.x,r.y]:m.cell;
     m.mask|=1<<i;m.n=z[0];m.sh=z[1];m.won++;if(FOE(r)){m.met.add(r.k);if(gw('potion')&&r.big)m.n=Math.min(CAP,Math.round(m.n*(1+.04*gw('potion'))))}else if(r.t==='shield')m.met.add('shield');else if(r.t==='chest'){m.met.add('chest1');m.offer=dice.mix(Object.keys(BOONS).filter(k=>!(BOONS[k][3]&&dice()<.5)&&!(k==='heart'&&m.hearts>=m.full+2))).slice(0,3);if(gw('lamp')>1)m.hints++;chest=!(PlayLuck.holds(level)&&!m.asked);m.asked=true}
     if(r.t==='pal')m.saved++;
     const last=r.t==='boss'&&r.phase===r.phases-1;m.events.push({k:r.t,i,gain:m.n-was,v,n:m.n,who:r.who,block,op:r.op,zap:r.zap,phase:r.phase,last});
     if(last){m.done={won:true};if(P.boss)m.met.add('crown')}
     if(chest){m.offer=m.offer.filter(k=>k!=='dice');m.choose(0,true)}else check();return 'ok'
   };
   m.choose=(j,auto=false)=>{const k=m.offer?.[j];if(!k)return false;m.offer=null;const from=m.n;let good=true;if(k==='apple')m.n=Math.min(CAP,m.n+Math.max(2,Math.round(m.n*.12)));else if(k==='heart'){m.hearts++;m.full=Math.max(m.full,m.hearts)}else if(k==='mirror')m.free+=1;else if(k==='lamp')m.hints+=1;else if(k==='shield')m.sh=Math.min(3,m.sh+1);else if(k==='sword'){m.met.add('sword');edge.foe+=.06}else if(dice()<.5)m.n=Math.min(CAP,m.n*2);else good=false;m.events.push({k:'boon',boon:k,from,n:m.n,good,auto});check();return k};
   m.undo=()=>{const p=m.past.pop();if(!p||m.done)return false;m.offer=null;m.n=p.n;m.sh=p.sh;m.saved=p.saved;m.pos=p.pos;m.cell=p.cell;m.mask=p.mask;m.won--;if(m.free>0)m.free--;else m.undos++;if(gw('mirror')&&m.hearts<m.full)m.hearts=Math.min(m.full,m.hearts+gw('mirror'));m.stuck=false;check();m.events.push({k:'undo',i:p.i});return true};
   // A next step that still leads to the demon; -1 when there is none.
   m.best=()=>{for(const all of pals?[true,false]:[false]){const s=solve(L,m.n,{mask:m.mask,sh:m.sh,pos:m.pos,edge,pals:all});if(s.ok)return s.best.first}return -1};
   m.hint=()=>{if(m.hints<1||m.done)return -1;const i=m.best();if(i>=0)m.hints--;return i};
   m.part=()=>{const l=m.objs.filter(r=>!LINK[r.t]);return l.filter(r=>m.isDone(m.objs.indexOf(r))).length/l.length};
   m.marks=()=>[1,+!m.lost,pals?+(pal()===0):+!m.undos];
   check();return m
 }
 const sheets=level=>['pl-dream','pl-pals','pl-tower','pl-kit','pl-snow','pl-mobs','gate-folk',plan(level).land?'pl-bossb':'gate-big'];

 // ------------------------------------------------------------- the picture
 const short=n=>n>=1e5?Math.floor(n/1e4)+'만':n>=1e4?(Math.floor(n/1e3)/10)+'만':String(n),YAW=.66,PITCH=.68,SP=Math.sin(PITCH),CP=Math.cos(PITCH),SY=Math.sin(YAW),CY=Math.cos(YAW),ONE=60;
 // Where a place on the map lies on the flat sheet everything is drawn on.
 const point=(x,h,z)=>[ONE*(x*CY+z*SY),-ONE*(CP*h+SP*(z*CY-x*SY))];
 function create(host){
   const {pen,level,skill,first}=host,{toy,text}=pen,m=model(level,HavenPlay.dice(host.seed??level*131+11),skill,host.opt),P=m.plan,L=m.stage,fx=host.sparks(300),hyp=Math.hypot;
   const state=m.objs.map((r,i)=>({gone:false,up:r.t==='lift'?0:1,open:0,fall:0,shake:0,hot:0,wind:0})),H={x:L.home[0],z:L.home[1],h:0,dx:.6,dz:1,go:false,walk:0,blow:0,lean:0,side:0,hot:0,puff:0,cheer:false},party=[];
   const king=m.objs.find(r=>r.t==='boss'),V={cx:king.x,cz:king.y,u:60,px:0,pz:0};
   let t=0,W=400,HH=700,shown=m.n,big=0,act=null,path=[],goal=-1,want=-1,hintAt=-1,hintT=0,drag=null,msg=null,over=null,tip='',tipT=0,intro=host.calm()?0:2.6,wide=false,hist=[],ticks=0,tickT=0,waited=0,trail=[];
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec};
   const news=host.opt?.rise&&host.seed?null:Object.keys(NEW).find(k=>NEW[k][0]===level);if(first&&level===1)teach('나보다 작은 숫자를 눌러요!',9);else if(news)teach(NEW[news][1],8);
   const screen=(x,h,z)=>{const [a,b]=point(x,h,z),[p,q]=point(V.cx,0,V.cz);return [W/2+(a-p)*V.u/ONE,HH*.56+(b-q)*V.u/ONE]};
   const ground=(sx,sy)=>{const [p,q]=point(V.cx,0,V.cz),a=((sx-W/2)*ONE/V.u+p)/ONE,b=-((sy-HH*.56)*ONE/V.u+q)/ONE/SP;return [a*CY-b*SY,a*SY+b*CY]};
   const drop=c=>0,filled=new Set(m.objs.flatMap(r=>[r.x+','+r.y,...(r.x2!=null?[r.x2+','+r.y2]:[])]));
   const war=host.light&&globalThis.PlayQuest?PlayQuest.create({m,P,light:host.light,fx,FONT:pen.FONT,state,hero:H,party,point,screen,drop,YAW,PITCH,SP,short,taken:(x,y)=>filled.has(x+','+y),pick:(x,y)=>{const [a,b]=ground(x,y);return point(a,0,b)},flags:{life:!host.calm()},
     over:c=>{const [p,q]=point(V.cx,0,V.cz);c.translate(W/2,HH*.56);c.scale(V.u/ONE,V.u/ONE);c.translate(-p,-q)},get hint(){return hintT>0?hintAt:-1},get busy(){return !!act&&act.step!=='walk'},get shown(){return shown},get big(){return big},get trail(){return trail}}):null,deep=()=>war&&!war.lost&&!!host.light;
   // After a step back everything stands as the rules say.
   function sync(){m.objs.forEach((r,i)=>{const d=m.isDone(i),v=state[i];v.gone=d&&!['lever','chest','gate','door'].includes(r.t);if(r.t==='gate'||r.t==='door')v.open=+d;if(r.t==='crack')v.fall=d?2:0;if(r.t==='sub')v.gone=d;v.wind=0});const have=m.objs.map((r,i)=>[r,i]).filter(([r,i])=>r.t==='pal'&&m.isDone(i)).map(([r])=>r.who);for(let i=party.length-1;i>=0;i--)if(!have.includes(party[i].who))party.splice(i,1)}
   const pop=(x,y,n,o={})=>fx.burst(x,y,n,{color:['#ffe14a','#fff','#ff9cc0','#9ad0ff'],speed:200,up:70,r:6,...o});
   const reset=()=>{H.x=m.cell[0];H.z=m.cell[1];H.h=0;H.go=false;path=[];act=null;goal=want=-1;hist=[];for(const p of party){p.x=H.x-.3;p.z=H.z-.4}};

   // What a tap means: a thing, or a place to walk to.
   function under(x,y){
     let best=-1,far=Math.max(23,V.u*.68);m.objs.forEach((r,i)=>{if(state[i].gone||m.isDone(i)&&r.t!=='chest'||LINK[r.t]&&r.t!=='portal'||r.pre!=null&&!m.isDone(r.pre))return;const [a,b]=screen(r.x,r.t==='boss'?.7:r.t==='sub'||r.t==='crack'?.1:.42,r.y),d=hyp(a-x,(b-y)*.86)-(r.t==='boss'?V.u*.35:0);if(d<far){far=d;best=i}});return best
   }
   function order(i){
     if(m.done||m.offer||i<0)return;const r=m.objs[i];
     if(act&&act.step!=='walk'){want=i;return}
     if(!m.near(i)){if(r.t==='portal'||m.isDone(i))return walk(r.x,r.y);host.sound('invalid');state[i].shake=1;teach('가는 길이 막혀 있어요',2.4);return}
     const p=m.route(r.x,r.y);if(!p)return;hintT=0;tipT=Math.min(tipT,.3);const stop=['foe','boss','gate','door'].includes(r.t)||r.lock&&!m.keys();
     path=stop?p.slice(0,-1):p;trail=p.map(([x,y])=>[x,y,1]);goal=i;act={step:'walk'};host.sound('pop',3);if(wide)wide=false;V.px=V.pz=0
   }
   function walk(x,y){if(act&&act.step!=='walk')return;const p=m.route(x,y,false);if(!p||!p.length)return;path=p;goal=-1;act={step:'walk'};trail=p.map(([x,y])=>[x,y,1]);V.px=V.pz=0;host.sound('pop',2)}
   function begin(i){
     const r=m.objs[i],before=m.n,from=[H.x,H.z],res=m.enter(i);if(!res){act=null;return}const ev=m.events.splice(0);
     act={step:'do',t:0,i,r,res,ev,before,from,foe:FOE(r),blow:false};H.dx=r.x-H.x||H.dx;H.dz=r.y-H.z||(r.x!==H.x?0:H.dz);H.go=false;
     if(res==='locked'||res==='short'){host.sound('invalid');state[i].shake=1;const [x,y]=point(r.x,1.5,r.y);fx.say(x,y,res==='locked'?'열쇠가 필요해요':'용기가 모자라요',17,'#ffe58a','#7a4318')}
     else if(act.foe)host.sound('swish')
   }
   function impact(a){
     const r=a.r,i=a.i,v=state[i],e=a.ev[0],[x,y]=point(r.x,.55,r.y),fl=point(r.x,0,r.y)[1],[hx,hy]=point(H.x,.6,H.z);
     if(a.res==='bump'){v.wind=0;H.hot=.3;host.buzz(40);host.kick(-6,3);fx.impact(hx,hy,46,{color:'#ff6a7a',way:Math.PI,floor:fl,dust:'#ffffff'});host.sound('invalid');host.sound('boing');host.shake(14);host.hold(.09);pop(hx,hy,14,{color:['#fff','#ffb0b0']});fx.say(hx,hy-44,'으악!',24,'#fff','#c03050');if(a.ev.some(e=>e.k==='again')){host.sound('power');host.flash(.5);shout('용의 심장!','#e0406a')}else if(m.hearts)teach('숫자가 더 커야 해요!',3);return}
     big=.5;
     if(a.foe){
       const boss=r.t==='boss';host.sound(boss?'mallet':'beat');host.sound('pop',Math.min(8,m.won));host.shake(boss?18:r.big?11:7);host.hold(boss?.20:.10);host.punch(boss?.08:.035);host.kick(boss?9:5,-3);host.buzz(boss?55:22);
       fx.impact(x,y,boss?120:r.big?78:58,{color:boss?'#ff5a3a':'#ff8a3e',way:-.6,chunk:['#ffd9a0','#f0a060','#ffffff'],floor:fl,n:boss?2:1.3,dust:'#fff4e0'});fx.sweep(x-14,y+3,boss?84:52,-.4,1);if(boss)fx.rays(x,y,200,'#ffe27a',.9);
       if(e.block){host.sound('stone');fx.say(x,y-46,'막았다!',24,'#bfe4ff','#2f5fa8');war?.fell(i);v.gone=true;return}
       war?.fell(i);v.gone=true;pop(x,y,boss?46:18,{kind:'star',r:boss?10:7,speed:boss?320:220});fx.say(x,y-(boss?168:46),'+'+short(e.v),(boss?38:26)+Math.min(8,m.won*.6),'#ffe14a','#c04a20');
       if(e.zap)setTimeout(()=>{host.sound('invalid');host.flash(.35);const [a,b]=point(H.x,1.6,H.z);fx.say(a,b,'÷2',32,'#cfe0ff','#5a4aa8')},380);
       if(boss){host.flash(e.last?.7:.35);host.sound(e.last?'curtain':'roar');if(e.last){host.sound('cheer');host.hold(.4)}else{const n=m.objs.findIndex(q=>q.pre===i);if(n>=0){state[n].rise=0;setTimeout(()=>{host.sound('roar');host.shake(18)},420);shout(P.land===4&&r.phase===0?'마왕이 나타났다!':'더 화났어요!','#e0406a')}}}
       return
     }
     if(r.t==='chest'){host.sound('gift');host.sound('twinkle');host.punch(.03);fx.rays(x,y,130,'#ffe27a',.9);pop(x,y,24,{kind:'star'});const b=a.ev.find(q=>q.k==='boon');if(b){shout(BOONS[b.boon][0]+'!','#ff8a2e');if(b.n>b.from)fx.say(x,y-60,'+'+short(b.n-b.from),30,'#ffe14a','#c04a20')}return}
     if(r.t==='gate'||r.t==='door'){host.sound(r.t==='door'?'gift':'stone');host.sound('knock');host.shake(6);fx.dust(x,fl,50,'#efe6ff',12);pop(x,y,14,{color:r.t==='door'?['#ffd84a','#fff']:['#8fe8ff','#fff']});if(r.t==='door')fx.say(x,y-50,'찰칵!',24,'#ffe58a','#8a4a1a');return}
     if(r.t==='crack'){host.sound('stone');return}
     if(r.t==='lever'){host.sound('knock');host.sound('stone');host.shake(8);host.buzz(24);pop(x,y,14,{});fx.say(x,y-40,'덜컹!',24,'#ffe58a','#8a4a1a');return}
     v.gone=true;
     if(r.t==='pal'){host.sound('hello');host.sound('collect');host.punch(.03);pop(x,y,16,{kind:'heart',color:'#ff7fa0',r:9,speed:140,up:110,g:40});fx.impact(x,y,46,{color:'#7fdcff'});fx.say(x,y-46,'+'+short(e.v),28,'#fff','#2f6fc0');party.push({who:r.who,x:r.x,z:r.y,dx:0,dz:-1,walk:0,new:.9,go:false});return}
     if(r.t==='mul'||e.op==='×'){host.sound('power');host.sound('twinkle');host.flash(.35);host.punch(.055);host.buzz(26);fx.impact(x,y,74,{color:'#ffc63e',n:1.4});fx.rays(x,y,170,'#ffe27a',.9);host.shake(6);pop(x,y,30,{kind:'star',r:8});fx.say(x,y-46,'×'+r.v+'!',36,'#ffe14a','#c04a20')}
     else if(r.t==='add'||r.t==='box'){host.sound('collect');host.sound('gift');host.punch(.02);host.buzz(12);fx.impact(x,y,44,{color:'#7fdc5a'});pop(x,y,18,{color:['#b6f08a','#fff','#ffe14a']});fx.say(x,y-46,'+'+short(r.v),28,'#fff','#3f8a2c')}
     else if(r.t==='sub'){host.sound('snip');host.kick(0,4);host.buzz(20);H.hot=.2;fx.impact(x,y,40,{color:'#b48af0'});fx.say(x,y-46,'-'+short(r.v),27,'#e4d4fa','#54407a')}
     else if(r.t==='key'){host.sound('gift');pop(x,y,14,{});fx.rays(x,y,90,'#ffe27a',.6)}
     else if(r.t==='shield'){host.sound('stone');pop(x,y,14,{color:['#9ad0ff','#fff']});fx.impact(x,y,40,{color:'#6fc0ff'})}
     else if(r.t==='bomb'){host.sound('ignite');host.sound('mallet');host.flash(.55);host.shake(24);host.punch(.08);host.buzz(70);fx.impact(x,y,170,{color:'#ff7a2e',chunk:['#ff8f3a','#ffe14a','#5a3a4a'],floor:fl,n:1.8,dust:'#6a5a6a'});host.hold(.18);pop(x,y,46,{speed:380,r:9,color:['#ff8f3a','#ffe14a','#fff']});m.objs.forEach((q,j)=>{if(q.near?.includes(i)&&!m.isDone(j)){state[j].hot=.4;state[j].shake=1;const [a,b]=point(q.x,1.6,q.y);fx.say(a,b,'÷2',26,'#ffe14a','#c04a20')}})}
   }
   function after(a){
     // Where the thing stood there is ground now; Dream goes on to where the rules put it.
     act=null;if(a.res==='ok'&&!m.done){const [x,y]=m.cell;if(H.x!==x||H.z!==y){path=a.r.t==='crack'?[[a.r.x,a.r.y],[x,y]]:[[x,y]];if(a.r.t==='crack'&&H.x===a.r.x&&H.z===a.r.y)path.shift();act={step:'walk'};goal=-1;act.fall=a.r.t==='crack'?a.i:-1}}
     if(m.done?.won){shout('용기 '+short(m.n)+'!','#ff9a1e');host.sound('win');H.cheer=true;H.dx=SY;H.dz=-CY;for(let k=0;k<5;k++)setTimeout(()=>{const [x,y]=point(H.x+(Math.random()-.5)*4,2.6+Math.random()*2,H.z);fx.burst(x,y,30,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60})},k*230)}
     else if(m.stuck)teach('길이 막혔어요. 되돌려 볼까요?',5);
     if(want>=0&&!act){const q=want;want=-1;order(q)}
   }
   const cheerFor=()=>{for(const e of m.events.splice(0)){if(e.k!=='boon')continue;big=.5;host.sound(e.good?'power':'invalid');if(!e.good){shout('꽝!','#8a5ad8');continue}host.sound('twinkle');host.flash(.3);const [x,y]=point(H.x,.8,H.z);pop(x,y,30,{kind:'star',r:8});if(e.n>e.from)fx.say(x,y-60,'+'+short(e.n-e.from),34,'#ffe14a','#c04a20')}};

   function tick(dt,_,w,h){
     W=w;HH=h;if(m.offer&&!act&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:!!BOONS[k][3]})),i=>{m.choose(i);cheerFor()},'선물 하나 골라요');
     t+=dt;fx.tick(dt);war?.tick(dt);tipT=Math.max(0,tipT-dt);hintT=Math.max(0,hintT-dt);big=Math.max(0,big-dt);if(msg&&(msg.t+=dt)>1.7)msg=null;H.hot=Math.max(0,H.hot-dt);H.puff=Math.max(0,H.puff-dt*3);for(const q of trail)q[2]-=dt*1.4;trail=trail.filter(q=>q[2]>0);
     m.objs.forEach((r,i)=>{const v=state[i],to=(a,b,k)=>a+(b-a)*Math.min(1,dt*k);v.shake=Math.max(0,v.shake-dt*2.4);v.hot=Math.max(0,v.hot-dt);if(v.rise<1)v.rise=Math.min(1,v.rise+dt*1.4);if(r.t==='lift'||r.t==='sink'){const u=m.passable(i)?1:0;v.up=Math.abs(v.up-u)<.01?u:to(v.up,u,5)}if((r.t==='gate'||r.t==='door')&&m.isDone(i))v.open=to(v.open,1,6);if(r.t==='crack'&&v.fall>0&&v.fall<3)v.fall+=dt*1.5});
     // The number runs up with a rattle that climbs.
     const aim=act?.step==='do'&&!act.blow?act.before:m.n;shown+=(aim-shown)*Math.min(1,dt*8);if(Math.abs(aim-shown)<.6)shown=aim;else if(t-tickT>.055){tickT=t;ticks++;host.sound('pop',Math.min(8,ticks))}if(t-tickT>.4)ticks=0;
     H.blow=0;H.lean=0;H.side=0;H.go=false;
     if(act?.step==='walk'){
       let left=dt*(path.length>7?8.4:6.4);
       while(left>0&&path.length){
         const [x,z]=path[0],dx=x-H.x,dz=z-H.z,d=hyp(dx,dz);H.go=true;
         if(d>1.6&&Math.abs(dx)+Math.abs(dz)>1.6){const [a,b]=point(H.x,.5,H.z),[p,q]=point(x,.5,z);pop(a,b,16,{color:['#d0a8ff','#fff']});pop(p,q,20,{color:['#d0a8ff','#fff']});host.sound('swap');host.flash(.15);H.x=x;H.z=z;H.puff=1;path.shift();m.cell=[x,z];hist=[];continue}
         if(d>1e-3){H.dx=dx;H.dz=dz}const s=Math.min(left,d);if(d<=s+1e-6){H.x=x;H.z=z;path.shift();if(m.floor(x,z))m.cell=[x,z];if(act.fall>=0&&!path.length){state[act.fall].fall=.01;host.sound('stone');host.shake(8);const [a,b]=point(m.objs[act.fall].x,0,m.objs[act.fall].y);fx.dust(a,b,44,'#d8d0e4',10)}}else{H.x+=dx/d*s;H.z+=dz/d*s}H.walk+=s*1.7;left-=s
       }
       H.h=H.go?Math.abs(Math.sin(H.walk*2.6))*.05:0;if(H.go&&Math.floor(H.walk*1.5)!==Math.floor((H.walk-dt*8)*1.5)){const [x,y]=point(H.x,0,H.z);fx.dust(x,y,12,'#ffffff',2);host.sound('step',.3)}
       if(!path.length){const g=goal,a=act;act=null;goal=-1;if(g>=0)begin(g);else if(want>=0){const q=want;want=-1;order(q)}}
     }else if(act){
       const a=act,r=a.r,v=state[a.i];a.t+=dt;
       if(a.foe){
         const hit=.20,boss=r.t==='boss',end=boss?.95:.52,dx=r.x-a.from[0],dz=r.y-a.from[1],l=hyp(dx,dz)||1,reach=Math.max(.0,l-(boss?.95:.62));
         if(a.t<hit){const k=a.t/hit;H.x=a.from[0]+dx/l*(reach*k*k-.12*Math.sin(k*Math.PI));H.z=a.from[1]+dz/l*(reach*k*k-.12*Math.sin(k*Math.PI));H.h=Math.sin(k*Math.PI)*.42;H.blow=.4+k*1.6;H.lean=-.25+k*.2;if(a.res==='bump')v.wind=k;H.go=true}
         else{if(!a.blow){a.blow=true;impact(a)}const k=Math.min(1,(a.t-hit)/(end-hit));
           if(a.res==='bump'){const b=Math.min(1,k*1.3);H.x=a.from[0]+dx/l*reach*(1-b);H.z=a.from[1]+dz/l*reach*(1-b);H.h=Math.sin(b*Math.PI)*.7;H.side=Math.sin(b*Math.PI)*.5;H.lean=-.7*Math.sin(b*Math.PI)}else{H.blow=1.9*(1-k*1.6);H.lean=.34*(1-k);H.puff=Math.max(H.puff,.5*(1-k))}
           if(k>=1){if(a.res==='bump'){H.x=a.from[0];H.z=a.from[1];H.h=0}after(a)}}
       }else{
         if(!a.blow){a.blow=true;if(a.res==='ok')impact(a)}if(a.res==='ok'&&!['gate','door','crack','sub','lever'].includes(r.t)){H.h=Math.abs(Math.sin(Math.min(1,a.t/.4)*Math.PI))*.30;H.blow=-1.6}if(r.t==='lever')H.blow=1.4;
         if(a.t>=({crack:.02,sub:.12,gate:.34,door:.34,lever:.55,bomb:.55}[r.t]||.36)){H.h=0;after(a)}
       }
     }
     if(H.cheer){H.h=Math.abs(Math.sin(t*7))*.22}
     // Friends step where Dream stepped.
     const tail=hist[0];if(!tail||hyp(tail[0]-H.x,tail[1]-H.z)>.07)hist.unshift([H.x,H.z]);if(hist.length>140)hist.length=140;
     party.forEach((p,i)=>{p.new=Math.max(0,(p.new||0)-dt);const q=hist[Math.min(hist.length-1,8*(i+1))]||[H.x-.4,H.z-.3],dx=q[0]-p.x,dz=q[1]-p.z,d=hyp(dx,dz);p.go=d>.06;p.h=p.new>0||H.cheer?Math.abs(Math.sin(t*9+i))*.24:p.go?Math.abs(Math.sin(p.walk*3))*.05:0;if(p.go&&!p.new){const s=Math.min(d,dt*(d>2?16:7.5));p.x+=dx/d*s;p.z+=dz/d*s;p.walk+=s*1.6;p.dx=dx;p.dz=dz}});
     // The eye: first the demon's castle, then Dream; a drag looks about.
     const flat=w>h*1.05,near=Math.min(w/(flat?8:5.5),(h-(flat?60:170))/(flat?5.2:7.2),112);let tx=H.x+V.px,tz=H.z+V.pz,tu=near;
     const xs=L.cells,mid=k=>{let a=9e9,b=-9e9;for(const c of xs){const q=k(c);a=Math.min(a,q);b=Math.max(b,q)}return [a,b]};
     if(wide){const [a,b]=mid(c=>c.x*CY+c.y*SY),[p,q]=mid(c=>c.y*CY-c.x*SY),A=(a+b)/2,B=(p+q)/2+.6;tx=A*CY-B*SY+V.px;tz=A*SY+B*CY+V.pz;tu=Math.min(near*.92,w/(b-a+5),(h-(flat?70:190))/((q-p)*SP+3.4))}
     if(intro>0){intro-=dt*(waited>.4?1:.6);waited+=dt;if(intro>1.5){tx=king.x;tz=king.y+.4;tu=near*.92}else{const k=1-Math.max(0,intro)/1.5,e=k*k*(3-2*k);V.cx=king.x+(H.x-king.x)*e;V.cz=king.y+.4+(H.z-king.y-.4)*e;tx=V.cx;tz=V.cz;tu=near*(.92-.2*Math.sin(e*Math.PI))}if(intro<=0&&level>1&&first!==false)shout(P.boss?'대장을 이겨라!':'성으로!','#ff8f3a')}
     const boost=act?.step==='do'&&act.r.t==='boss'?1.16:1,ease=Math.min(1,dt*(drag?30:4.6));V.cx+=(tx-V.cx)*ease;V.cz+=(tz-V.cz)*ease;V.u=V.u?V.u+(tu*boost-V.u)*Math.min(1,dt*4):tu;
     if(m.done&&!act&&!over)over=m.done.won?{won:true,marks:m.marks(),met:[...m.met],title:P.boss?P.land===4?'마왕을 이겼어요!':'대장도 웃었어요!':'성문을 되찾았어요!',wait:1900}:{won:false,met:[...m.met],title:m.done.shut?'길이 막혔어요':'다시 가 봐요',part:m.part(),line:m.done.shut?'되돌리기가 모자랐어요':'작은 숫자부터 차근차근',pic:'dream-dizzy',wait:700}
   }
   function down(x,y){if(m.done)return;drag={x,y,x0:x,y0:y,px:V.px,pz:V.pz,hit:under(x,y)}}
   function move(x,y){if(!drag)return;if(hyp(x-drag.x0,y-drag.y0)>10)drag.moved=true;if(drag.moved&&intro<=0){const [a,b]=ground(x,y),[p,q]=ground(drag.x,drag.y);V.px=Math.max(-14,Math.min(14,V.px-(a-p)));V.pz=Math.max(-26,Math.min(26,V.pz-(b-q)));drag.x=x;drag.y=y}}
   function up(x,y){if(!drag)return;const q=drag;drag=null;if(q.moved)return;if(intro>0){intro=Math.min(intro,.25);return}const i=q.hit>=0?q.hit:under(x,y);if(i>=0)return order(i);const [a,b]=ground(x,y);walk(Math.round(a),Math.round(b))}
   function press(a){
     if(a==='look'){wide=!wide;V.px=V.pz=0;intro=0;host.sound('page');return}
     if(act&&act.step!=='walk')return;
     if(a==='undo'){if(!m.undo())return;m.events.length=0;host.sound('swish');host.sound('swap');shown=m.n;hintT=0;sync();reset();H.puff=1}
     if(a==='hint'){const i=m.hint();if(i>=0){hintAt=i;hintT=7;V.px=m.objs[i].x-H.x;V.pz=m.objs[i].y-H.z;V.px*=.5;V.pz*=.5;host.sound('twinkle')}else{host.sound('invalid');if(m.stuck)teach('되돌려야 해요!',3)}}
   }

   // ------------------------------------------- without the graphics card
   const TOP=[['#a4dc5a','#7fbf3e','#9a6a40'],['#f6e3ae','#e4c98a','#b8925c'],['#f4cb84','#e0a75e','#a96d3c'],['#ffffff','#dfe6ff','#a9b6e8'],['#76628a','#5c4a70','#33283c']],SKY=[['#8fd6ff','#e8fbff'],['#5fc4e8','#c8f4f4'],['#ffd9a0','#ffb27a'],['#b9b4ff','#ffe6f6'],['#2c1c4a','#8a3a40']];
   const ART={mul:['star',58],key:['key',50],shield:['shield',54],bomb:['bomb',58],box:['mystery',58],chest:['chest1',60],add:['potion0',54]},depth=c=>-(c.y*CY-c.x*SY);
   const pill=(c,s,x,y,z,a,b)=>{c.font='800 '+z+'px '+pen.FONT;const w=Math.max(z*1.3,c.measureText(s).width+z*.7),h=z*1.24;pen.round(c,x-w/2,y-h/2,w,h,h/2);c.fillStyle=a;c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();text(c,s,x,y+1,z,'#fff',b,.17)};
   function flat(c,w,h){
     const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,SKY[P.land][0]);g.addColorStop(1,SKY[P.land][1]);c.fillStyle=g;c.fillRect(0,0,w,h);
     c.save();const [p,q]=point(V.cx,0,V.cz);c.translate(w/2,h*.56);c.scale(V.u/ONE,V.u/ONE);c.translate(-p,-q);
     const seen=(x,z)=>{const [a,b]=screen(x,0,z);return a>-120&&a<w+120&&b>-60&&b<h+160},poly=(c,l,col)=>{c.fillStyle=col;c.beginPath();l.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill()};
     const cells=[...L.cells].filter(q=>seen(q.x,q.y)).sort((a,b)=>depth(a)-depth(b)),[hi,md,lo]=TOP[P.land];
     for(const q of cells){
       const r=q.o>=0?m.objs[q.o]:null,v=q.o>=0?state[q.o]:null;let k=0;if(r&&LINK[r.t]&&r.t!=='portal'&&r.t!=='way'){k=(1-v.up)*.9;c.globalAlpha=.35+.65*v.up}if(r?.t==='crack'){if(v.fall>.8)continue;k=v.fall*2;c.globalAlpha=1-v.fall}
       const e=.5,A=point(q.x-e,-k,q.y-e),B=point(q.x+e,-k,q.y-e),C=point(q.x+e,-k,q.y+e),D=point(q.x-e,-k,q.y+e),d=[0,26],bridge=r&&(LINK[r.t]||r.t==='sub'),dn=([a,b])=>[a,b+(bridge?9:d[1])];
       poly(c,[A,B,dn(B),dn(A)],bridge?'#7a4c2c':lo);poly(c,[D,A,dn(A),dn(D)],bridge?'#5f3a22':q.hall?'#241624':P.land===4?'#241a2c':md);poly(c,[A,B,C,D],bridge?r.t==='crack'?'#b9b4c4':'#c98f56':q.hall?'#7a3448':(q.x+q.y)%2?hi:md);c.globalAlpha=1
     }
     const list=[];m.objs.forEach((r,i)=>{if(!state[i].gone&&!(r.pre!=null&&!m.isDone(r.pre))&&seen(r.x,r.y))list.push([depth({x:r.x,y:r.y}),()=>item(c,r,i)])});list.push([depth({x:H.x,y:H.z})+.01,()=>me(c)]);party.forEach(p=>list.push([depth({x:p.x,y:p.z}),()=>{const [x,y]=point(p.x,p.h||0,p.z);toy(c,PALS[p.who%8]+(p.go?'-se':'-idle'),t*8,x,y+6,46)}]));
     list.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());fx.draw(c);c.restore()
   }
   function item(c,r,i){
     if(LINK[r.t]&&r.t!=='portal'||r.t==='crack')return;const near=m.near(i),can=near&&!!m.can(i),[x,y]=point(r.x,0,r.y),bob=Math.sin(t*3+i)*2.5,v=state[i],hue=a=>a?['#3fae4a','#1c5a26']:['#e0406a','#8c1c40'];
     if(near||hintT>0&&hintAt===i){c.globalAlpha=.5+.3*Math.sin(t*4);c.lineWidth=3;c.strokeStyle=hintT>0&&hintAt===i?'#fff27a':FOE(r)?can?'#5fe07a':'#ff5a7a':'#ffe27a';c.beginPath();c.ellipse(x,y,30,30*SP,0,0,TAU);c.stroke();c.globalAlpha=1}
     if(FOE(r)){const s=r.t==='boss'?r.elite?96:118:r.big?74:58,val=m.worth(r),ok=near?can:m.n>val;pen.shade(c,x,y,s*.26,s*.09,.25);toy(c,r.k,t*6,x,y+5,s,{sx:1+v.shake*.1});pill(c,short(val)+(r.zap?' ÷2':''),x,y-s*.86,r.t==='boss'?25:18,...hue(ok));if(r.grow){const e=x+16+short(val).length*6,f=y-s*.86+Math.sin(t*5)*2;c.fillStyle='#ff4a6a';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(e-6,f+4);c.lineTo(e,f-6);c.lineTo(e+6,f+4);c.closePath();c.stroke();c.fill()}return}
     if(r.t==='gate'||r.t==='door'){if(v.open>.9)return;c.globalAlpha=1-v.open;c.fillStyle=r.t==='gate'?'#7f8db0':'#9a6038';pen.round(c,x-25,y-52,50,56,14);c.fill();c.lineWidth=3;c.strokeStyle='#fff8';c.stroke();if(r.t==='door')toy(c,'lock',0,x,y-6,42);else pill(c,short(r.v),x,y-28,18,...hue(m.n>=r.v));c.globalAlpha=1;return}
     if(r.t==='sub'){toy(c,'spikes',0,x,y+8,54);pill(c,'-'+short(r.v),x,y-28,17,'#8f6bd0','#54379a');return}
     if(r.t==='pal'){toy(c,PALS[r.who%8]+'-cold',t*4,x,y+5,50);toy(c,'cage',0,x,y+8,66,{alpha:r.lock?1:.6});pill(c,'+'+short(r.v),x,y-62,17,'#2f8fe6','#1c5aa6');return}
     if(r.t==='portal'){for(const [a,b] of[[r.x,r.y],[r.x2,r.y2]]){const [px,py]=point(a,0,b);c.lineWidth=5;for(let j=0;j<3;j++){c.globalAlpha=.8-j*.2;c.strokeStyle=['#a05aff','#d0a8ff','#fff'][j];c.beginPath();c.ellipse(px,py,22-j*6+Math.sin(t*4+j)*2,(22-j*6)*SP,0,0,TAU);c.stroke()}c.globalAlpha=1}return}
     if(r.t==='lever'){c.lineCap='round';c.lineWidth=6;c.strokeStyle='#6a4026';const k=m.isDone(i)?1:-1;c.beginPath();c.moveTo(x,y-2);c.lineTo(x+k*15,y-32);c.stroke();c.fillStyle=k>0?'#4ae06a':'#ff3a4a';c.beginPath();c.arc(x+k*15,y-34,7,0,TAU);c.fill();return}
     const a=ART[r.t];if(!a)return;toy(c,r.t==='add'?'potion'+(r.pic||0):a[0],0,x,y+2+bob-(r.t==='chest'?bob:3),a[1],{alpha:m.isDone(i)?.4:1});if(r.t==='mul')pill(c,'×'+r.v,x,y-54,19,'#ffab1c','#a35f0a');else if(r.t==='add')pill(c,'+'+short(r.v),x,y-52,17,'#2f8fe6','#1c5aa6')
   }
   function me(c){const [x,y]=point(H.x,H.h,H.z),g=point(H.x,0,H.z)[1];pen.shade(c,x,g,18,8,.28);const a=act,n=H.cheer?'dream-cheer':H.hot>0?'dream-hurt':a?.foe?'dream-smash':H.go?'dream-e':'dream-idle';toy(c,n,a?.foe?Math.min(9.9,a.t*17):t*(H.go?14:7),x,y+6,68*(1+H.puff*.2),{flip:H.dx*CY+H.dz*SY<0});text(c,short(Math.round(shown)),x,y-68,27*(1+big*.5),'#fff','#1c5aa6',.2)}
   function front(c,w,h){
     if(first&&level===1&&!m.won&&!act&&intro<=0){const i=m.best();if(i>=0){const [x,y]=screen(m.objs[i].x,.3,m.objs[i].y);hand(c,x+8,y+10+Math.abs(Math.sin(t*5))*9)}}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.3?1-(k-1.3)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.25);c.scale(s,s);text(c,msg.txt,0,0,Math.min(46,w*.11),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(20,w*.048);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,y=h-s*(w>h?1.3:2.2);pen.round(c,w/2-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,w/2,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }
   function draw(c,w,h){W=w;HH=h;if(deep()&&war.draw(c,w,h,{cx:V.cx,cz:V.cz,u:V.u,ox:w/2,oy:h*.56,dpr:host.dpr,poor:host.poor})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   function hand(c,x,y){c.save();c.translate(x,y);c.rotate(-.35);c.fillStyle='#fff';c.strokeStyle='#7a4318';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.arc(0,-1,6,Math.PI,0);c.lineTo(6,16);c.quadraticCurveTo(20,14,20,24);c.lineTo(18,38);c.quadraticCurveTo(16,46,6,46);c.lineTo(-4,46);c.quadraticCurveTo(-10,44,-14,34);c.lineTo(-20,24);c.quadraticCurveTo(-18,17,-11,22);c.lineTo(-6,27);c.closePath();c.fill();c.stroke();c.restore()}
   const LOOK='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500z" fill="#ffe2a0" stroke="#8a5426" stroke-width="1.800" stroke-linejoin="round"/><path d="M9 4v13.500M15 6.500V20" stroke="#8a5426" stroke-width="1.500"/><path d="M5.500 14l2-3 3 2 3-4" fill="none" stroke="#e0406a" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/></svg>';
   return {ready:()=>!deep()||war.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&war.ready?war.mood:undefined},model:m,tick,draw,down,move,up,press,order,screen,
     key(k,again){const a=({z:'undo',h:'hint',' ':'look'})[k];if(!a)return false;if(!again)press(a);return true},get still(){return !act&&intro<=0},cancel(){drag=null},get busy(){return !!act},get over(){return over},
     hud:()=>'<span class="plHearts">'+Array.from({length:m.full},(_,i)=>'<i class="'+(i<m.hearts?'on':'')+'">'+pen.chip('heart',1.2)+'</i>').join('')+'</span>'+
       (m.pals()?'<span class="plChip">'+pen.chip('rabbit-idle',1.5)+'<b>'+m.saved+'/'+m.pals()+'</b></span>':'')+
       '<button data-play="undo" class="plUndo'+(m.stuck?' ping':'')+'"'+(m.past.length&&!m.done&&!(m.strict&&m.free<1)?'':' disabled')+' aria-label="되돌리기">'+pen.chip('mirror',1.6)+(m.free>0?'<b>'+m.free+'</b>':'')+'</button><button data-play="hint" class="plUndo"'+(m.hints>0&&!m.done?'':' disabled')+' aria-label="도움말">'+pen.chip('potion1',1.5)+'<b>'+m.hints+'</b></button><button data-play="look" class="plUndo" aria-label="지도 보기">'+LOOK+'</button>'}
 }
 return Object.freeze({LIT:true,HEARTS,NEW,BOONS,PALS,FOE,meet,worth,solve,near,reach,plan,goals,sheets,build,model,create})
})();
