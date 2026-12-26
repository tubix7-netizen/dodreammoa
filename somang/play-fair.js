// 우당탕 주방: Dream runs a kitchen alone. Guests stand at the hatch and say
// what they want; Dream fetches, chops, fries, boils and bakes, puts it on a
// plate and hands it over, all while three things are on the fire. The stick
// runs, one button does whatever the spot in front is for, and a tap on a spot
// goes there and does it. Five kitchens, each with its own dishes and its own
// trouble: floors that slide by the sea, a thief in the village, a kitchen
// split in the clouds, fire from the floor in the dragon's house.
// This file has the rules (a plain model, playable without a screen) and the
// flat picture; play-kitchen.js draws the kitchen in three dimensions.
globalThis.PlayFair=(()=>{
 'use strict';
 const TAU=Math.PI*2,PARTY=4,cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
 // What a knife makes of things. Buns, flour and eggs go in as they are.
 const CHOP={lettuce:'lettuce1',tomato:'tomato1',onion:'onion1',mush:'mush1',carrotq:'carrot1',meat:'meat1',fish:'fish1',cheese:'cheese1',dough:'dough1',berryq:'berry1',choco:'choco1'},RAW=Object.fromEntries(Object.entries(CHOP).map(([a,b])=>[b,a]));
 // What fire makes of them, and how long that takes.
 const COOK={
   pan:{sec:5,make:{meat2:['meat1'],fish2:['fish1']}},
   pot:{sec:6.5,make:{soupt:['tomato1','tomato1','tomato1'],soupm:['mush1','mush1','mush1'],soupf:['fish1','onion1','tomato1'],soupc:['carrot1','carrot1','onion1']}},
   oven:{sec:7,make:{pizza0:['dough1','tomato1','cheese1'],pizza1:['dough1','cheese1','mush1'],pizza2:['dough1','cheese1','meat1'],cake0:['flour','egg','berry1'],cake1:['flour','egg','choco1'],cake2:['flour','egg','carrot1']}}
 };
 const FROM={};for(const k in COOK)for(const o in COOK[k].make)FROM[o]=[k,COOK[k].make[o]];
 const DISH={
   leaf:['lettuce1'],salad:['lettuce1','tomato1'],feast:['lettuce1','onion1','tomato1'],bur0:['bun','meat2'],bur1:['bun','lettuce1','meat2'],bur2:['bun','cheese1','meat2','tomato1'],
   fry:['fish2'],fish:['fish2','lettuce1'],soupt:['soupt'],soupm:['soupm'],soupf:['soupf'],soupc:['soupc'],
   pizza0:['pizza0'],pizza1:['pizza1'],pizza2:['pizza2'],cake0:['cake0'],cake1:['cake1'],cake2:['cake2'],sweet:['berry1','choco1']
 };
 const NAME={leaf:'아삭 샐러드',salad:'토마토 샐러드',feast:'무지개 샐러드',bur0:'꼬마 버거',bur1:'초록 버거',bur2:'치즈 버거',fry:'생선구이',fish:'생선 정식',soupt:'토마토 수프',soupm:'버섯 수프',soupf:'바다 수프',soupc:'당근 수프',pizza0:'토마토 피자',pizza1:'버섯 피자',pizza2:'고기 피자',cake0:'딸기 케이크',cake1:'초코 케이크',cake2:'당근 케이크',sweet:'달콤 접시'};
 // What each kitchen cooks, day by day.
 const MENU=[
   ['leaf','salad','salad feast','bur0 salad','bur0 bur1','bur1 feast','bur1 bur2','bur2 salad','bur2 bur1 feast','bur2 bur1 feast'],
   ['fry','fish salad','soupt','soupt fish','soupf','soupf fish','soupc soupt','soupf soupc','soupf soupt fish','soupf soupc fish'],
   ['pizza0','pizza0','pizza0 soupm','pizza1','pizza1 pizza0','pizza2','pizza2 soupm','pizza2 pizza1','pizza2 pizza0 soupm','pizza2 pizza1 soupt'],
   ['sweet','cake0','cake0 sweet','cake1','cake1 cake0','cake2 sweet','cake2 cake1','cake0 cake1 sweet','cake2 cake0 cake1','cake2 cake0 cake1'],
   ['bur2 soupt','pizza2 salad','soupf bur1','cake1 fish','pizza1 bur2','soupc pizza2','cake0 bur2','soupf pizza0 fish','bur2 pizza2 cake1','bur2 pizza2 soupf cake0']
 ].map(l=>l.map(s=>s.split(' ')));
 // How many guests a steady hand can please in a day (the tenth: how many dishes the chief eats).
 // Seconds until the shop shuts, from how long an unhurried cook needs for each stage.
 const TIME=[152,141,135,174,146,188,213,141,194,194,145,140,147,137,156,158,182,126,142,224,139,176,156,164,179,177,163,161,166,161,129,125,139,134,147,139,156,148,163,138,165,141,102,119,155,178,140,140,154,152];
 const GUESTS=['8 5 5 8 6 5 6 5 5 6','6 5 4 4 4 4 4 3 4 5','3 4 4 4 4 4 4 4 4 4','5 4 6 6 6 5 6 6 5 5','4 4 3 4 4 4 4 4 4 4'].map(l=>l.split(' ').map(Number));
 const CHIEF=['bear','walrus','golem','thunder','dragon'],WHO=['rabbit','bear','chick','cat','panda','puppy','fox','elephant'];
 const BOONS={hand:['빠른 손','썰기·불 +25%','magnet'],feet:['씽씽 장화','걸음 +15%','boots'],calm:['느긋한 노래','기다림 +25%','clock'],tip:['반짝 동전','팁 +40%','goldcoin'],time:['해가 천천히','시간 +12초','star'],plate:['접시 하나 더','접시 +1','soup'],pal:['토끼 요리사','도마를 맡아 줘요','rabbit-cheer',1],party:['깜짝 잔치','지금 바로 잔치!','drum',1],dice:['운명의 상자','팁 두 배 아니면 꽝','g-box-luck',1]};
 const sub=(a,b)=>{const l=b.slice();return a.every(v=>{const i=l.indexOf(v);return i>=0&&l.splice(i,1)})},less=(a,b)=>{const l=a.slice();for(const v of b){const i=l.indexOf(v);if(i>=0)l.splice(i,1)}return l};

 function plan(level,skill=[0,0,0,0],up={},opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'',shop=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10;
   const menu=MENU[shop][k-1],heavy=menu.reduce((a,d)=>a+work(d),0)/menu.length;
   const time=TIME[level-1],pace=heavy*.62+4.4;
   return {shop,k,boss,menu,time,goal:boss?1:GUESTS[shop][k-1]+(tw==='crowd'?1:0)+Math.min(3,Math.round(rise*1.2)),chief:boss?GUESTS[shop][9]+Math.min(3,Math.round(rise)):0,
     seats:Math.min(4,(k<3?2:3)+(k>7)+(tw==='crowd')),patience:(46+heavy*3.4-k*.8)*(1+skill[0]*.06)*(1+gv('cloud')+(up.sign||0)*.03)/(1+rise*.28)*(tw==='gold'?.8:tw==='pair'?1.4:1),gap:Math.max(4,pace*(tw==='crowd'?.62:tw==='pair'?1.1:.86)/(1+rise*.1)),
     two:tw==='pair'?.8:Math.min(.5,rise*.2),plates:3+(k>6)+Math.floor(skill[3]/2)+gw('magnet'),speed:(1+skill[1]*.06)*(1+(up.shelf||0)*.04)*(1+gv('magnet')),
     burn:shop===0&&k<6?0:Math.max(8,16-k*.3-shop*.5-rise*1.5)*(1+gw('clock')*.25),wash:shop>0&&k>3||shop===0&&k>7,belts:shop===1?k<3?0:1+(k>6):shop===4&&k>6?1:0,split:shop===3&&k>2&&k%3!==0,jets:shop===4?2+(k>4)+(k>8):0,thief:tw==='imp'?7:shop===2?18-k:k>5?30:0,
     ...task(level,shop,k,boss?GUESTS[shop][9]:GUESTS[shop][k-1])}
 }
 const task=(level,shop,k,n)=>{const third=k===10?'party':['all','chain','party'][(level+shop)%3];return {warm:Math.max(1,Math.round(n*.45)),third:third==='party'&&n<5?'chain':third,chain:Math.max(3,Math.min(5,n-(k<4?1:0)))}};
 // Roughly how many steps a dish takes.
 function work(d){return 2+DISH[d].reduce((a,p)=>a+(FROM[p]?2+FROM[p][1].reduce((s,q)=>s+(RAW[q]?2:1),0):RAW[p]?2:1),0)}
 function goals(level){
   const p=plan(level);
   return [p.boss?{pic:['bear-cheer','seal','golem','thunder','dragon'][p.shop],t:'대장 손님 모시기'}:{pic:'heart',t:'손님 '+p.goal+'명'},{pic:'star',t:'따끈하게 '+p.warm+'번'},{all:{pic:'clock',t:'한 명도 안 놓치기'},chain:{pic:'crown',t:p.chain+'번 잇따라 대접'},party:{pic:'drum',t:'잔치 한 번 열기'}}[p.third]]
 }

 // ---------------------------------------------------------- the kitchen
 // A room of squares, walls of worktops round it. Tall for a phone held
 // upright, wide for one on its side.
 function room(P,dice,flat){
   const W=flat?9:7,H=flat?7:8,cell=new Map(),key=(x,y)=>x+','+y,st=[],mid=(W-1)/2;
   const inner=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1,wall=new Set();
   const shape=P.split?5:P.k<3?0:[1,2,3,4,0,6][(P.k*3+P.shop*2)%6];
   if(P.split){if(flat)for(let y=1;y<H-1;y++)wall.add(key(mid,y));else for(let x=1;x<W-1;x++)wall.add(key(x,4))}
   else if(shape===1){for(const [x,y] of flat?[[mid-1,3],[mid,3],[mid+1,3]]:[[3,3],[3,4]])wall.add(key(x,y))}
   else if(shape===2){for(const [x,y] of flat?[[2,3],[6,3],[3,3],[5,3]]:[[2,3],[4,3],[2,5],[4,5]])wall.add(key(x,y))}
   else if(shape===3){for(const [x,y] of flat?[[mid,1],[mid,2],[mid,3]]:[[1,4],[2,4],[3,4]])wall.add(key(x,y))}
   else if(shape===4){for(const [x,y] of flat?[[3,3],[3,4],[3,5],[5,1],[5,2],[5,3]]:[[1,3],[2,3],[3,5],[4,5],[5,5]])wall.add(key(x,y))}
   else if(shape===6){for(const [x,y] of flat?[[2,2],[4,4],[6,2]]:[[2,3],[4,3],[3,5]])wall.add(key(x,y))}
   const put=(x,y,o)=>{const s={i:st.length,x,y,item:null,...o};st.push(s);cell.set(key(x,y),s);return s};
   const hatch=flat?[mid-1,mid,mid+1]:[2,3,4];
   for(const x of hatch)put(x,0,{t:'h'});
   for(const [x,y] of[[0,0],[W-1,0],[0,H-1],[W-1,H-1]])put(x,y,{t:'w'});
   for(const s of wall){const [x,y]=s.split(',').map(Number);put(x,y,{t:'c',isle:true})}
   // The rim, from the hatch down the left, along the front, up the right.
   const rim=[];for(let x=hatch[0]-1;x>0;x--)rim.push([x,0]);for(let y=1;y<H-1;y++)rim.push([0,y]);for(let x=1;x<W-1;x++)rim.push([x,H-1]);for(let y=H-2;y>0;y--)rim.push([W-1,y]);for(let x=W-2;x>hatch.at(-1);x--)rim.push([x,0]);
   const raw=[...new Set(P.menu.flatMap(d=>DISH[d]).flatMap(p=>FROM[p]?FROM[p][1]:[p]))].map(q=>RAW[q]||q),fires=[...new Set(P.menu.flatMap(d=>DISH[d]).filter(p=>FROM[p]).map(p=>FROM[p][0]))];
   while(fires.length&&fires.length<(P.k>4?3:2))fires.push(fires[fires.length-1-(fires.length>1?1:0)]);
   // Only what can be walked up to is any good.
   const open=(x,y)=>inner(x,y)&&!cell.has(key(x,y)),n=rim.length,spot=Array(n).fill(null),free=i=>spot[i]===null&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>open(rim[i][0]+a,rim[i][1]+b));
   const sit=(from,o)=>{for(let j=0;j<n;j++)for(const d of j?[1,-1]:[0]){const i=((from+d*j)%n+n)%n;if(free(i)){spot[i]=o;return i}}return -1};
   const turn=P.k<4?0:dice.int(-1,1),at=f=>Math.round(f*n)+turn;
   // Things lie in the order they are used, looser as the days go on.
   sit(n-1,{t:'d',clean:P.plates});sit(n-3,{t:'s',dirty:0});sit(P.k<4?0:Math.round(n*.5),{t:'x'});
   fires.forEach((f,i)=>sit(at(.80-i*.11),{t:f,in:[],out:null,k:0,over:0,soot:false,fire:0}));
   raw.forEach((q,i)=>sit(at(.10)+i*(P.k<3?1:P.k>6?2:1),{t:'i',of:q}));
   const isles=st.filter(s=>s.isle);let boards=2+(P.k>8);
   for(const s of isles.filter((_,i)=>shape!==5||i%2===1).slice(0,shape===5?1:boards))if(boards>0){s.t='b';s.k=0;boards--}
   for(;boards>0;boards--)sit(at(.52)+boards,{t:'b',k:0});
   for(let i=0;i<n;i++)put(rim[i][0],rim[i][1],{t:'c',...(spot[i]||{})});
   if(dice()<.5&&P.k>1)for(const s of st)s.x=W-1-s.x;
   cell.clear();for(const s of st)cell.set(key(s.x,s.y),s);
   const floor=(x,y)=>inner(x,y)&&!cell.has(key(x,y)),pads=[],belts=new Map(),jets=[];
   if(P.split){const a=flat?[[1,3],[W-2,3]]:[[1,2],[W-2,6]];pads.push(a);const b=flat?[[mid-1,5],[mid+1,1]]:[[W-2,3],[1,5]];pads.push(b)}
   if(P.belts){for(let q=0;q<P.belts;q++){if(flat){const y=q?4:2;for(let x=1;x<W-1;x++)if(floor(x,y))belts.set(key(x,y),[q?-1:1,0])}else{const x=q?5:1;for(let y=1;y<H-1;y++)if(floor(x,y))belts.set(key(x,y),[0,q?-1:1])}}}
   if(P.jets){const l=[];for(let y=2;y<H-2;y++)for(let x=1;x<W-1;x++)if(floor(x,y)&&(x+y)%2)l.push([x,y]);for(let i=0;i<P.jets&&l.length;i++){const [q]=l.splice(dice.int(0,l.length-1),1);jets.push({x:q[0],y:q[1],at:i*1.7})}}
   let home=null;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(floor(x,y)&&(!home||hyp(x-mid,y-2)<hyp(home[0]-mid,home[1]-2)))home=[x,y];
   return {W,H,st,cell,key,floor,pads,belts,jets,home,shape,hatch,flat:!!flat}
 }

 function model(level,dice,skill=[0,0,0,0],up={},own=false,opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'',P=plan(level,skill,up,opt),R=room(P,dice,opt.flat),S=R.st,at=(x,y)=>R.cell.get(R.key(x,y));
   const need=Math.max(2,PARTY-gw('drum')),every=tw==='gold'?2:6-gw('coin'),ease=gv('clock'),pant=S.find(s=>s.t==='d'),sink=S.find(s=>s.t==='s');
   const m={level,plan:P,room:R,shop:P.shop,t:0,left:P.time,x:R.home[0],y:R.home[1],vx:0,vy:0,dx:0,dy:1,held:null,seats:Array(P.seats).fill(null),chief:null,came:0,served:0,lost:0,coins:0,chain:0,best:0,warm:0,party:0,parties:0,need,burnt:0,stun:0,way:null,goal:-1,busy:-1,target:-1,back:[],thief:null,thiefIn:P.thief?P.thief*(.6+dice()*.5):1e9,
     offer:null,gifted:false,cards:{},twist:tw,gear:G,stay:gw('cloud'),pal:-1,helpIn:gv('helper'),next:.6,events:[],met:new Set(),done:null,serveT:0};
   const say=(k,o)=>m.events.push({k,...o}),speed=()=>P.speed*(1+.25*(m.cards.hand||0))*(m.party>0?1.8:1),pace=()=>4.1*(1+.15*(m.cards.feet||0))*(m.party>0?1.2:1);
   const recipes=k=>Object.entries(COOK[k].make).filter(([o])=>P.menu.some(d=>DISH[d].includes(o)));
   const fits=(s,p)=>!s.out&&!s.soot&&!s.fire&&recipes(s.t).some(([,r])=>sub([...s.in,p],r)),plated=(on,p)=>P.menu.some(d=>sub([...on,p],DISH[d])),plate=on=>({id:'plate',on});
   const wants=()=>m.seats.flatMap((g,seat)=>g?g.list.map(d=>({g,seat,d,left:g.wait*g.full})):[]).sort((a,b)=>a.left-b.left);
   const dishOf=on=>P.menu.find(d=>DISH[d].length===on.length&&sub(on,DISH[d]));

   function guest(){
     const i=m.seats.indexOf(null);if(i<0)return;const a=P.menu[m.came<P.menu.length&&!P.boss?m.came:dice.int(0,P.menu.length-1)],list=[a];if(dice()<P.two)list.push(P.menu[dice.int(0,P.menu.length-1)]);
     const gold=m.came>1&&!P.boss&&(m.came+1)%every===0;m.seats[i]={list,wait:1,full:P.patience*(1+.25*(m.cards.calm||0))*(1+(list.length-1)*.6)*(P.boss?1.05:1),who:P.boss?CHIEF[P.shop]:WHO[(m.came*3+level)%WHO.length],gold,t:0,sad:0};m.came++;say('come',{seat:i,gold})
   }
   function serve(on,s){
     const d=dishOf(on);if(!d)return false;const w=wants().find(q=>q.d===d);if(!w)return false;
     const g=w.g,k=g.wait,hot=k>.42-ease*.5,pay=Math.round((3+P.shop*.6+work(d)*.45+(hot?3:0)+k*3)*(1+skill[2]*.06+gv('coin')+.4*(m.cards.tip||0))*(g.gold?2.5:1)*(m.party>0?1.5:1));
     m.coins+=pay;m.chain++;m.best=Math.max(m.best,m.chain);if(hot)m.warm++;m.met.add('k-'+d);m.serveT=.6;
     g.list.splice(g.list.indexOf(d),1);const last=!g.list.length;if(P.boss){m.served++}else if(last)m.served++;
     say('serve',{i:s.i,seat:w.seat,d,pay,hot,chain:m.chain,last,who:g.who,gold:g.gold});g.wait=Math.min(1,g.wait+.3);if(last){m.seats[w.seat]=null;m.next=Math.min(m.next,P.boss?.8:2.2)}
     m.back.push(3.2);if(m.chain>0&&m.chain%need===0&&m.party<=0)feast();
     if(!P.boss&&!m.gifted&&m.served>=Math.ceil(P.goal/2)&&P.k>1||P.boss&&!m.gifted&&m.served>=3)gift();
     if(m.served>=(P.boss?P.chief:P.goal))end(true);return true
   }
   function feast(){m.party=m.long=9*(1+gv('drum'));m.parties++;say('party',{})}
   function gift(){
     m.gifted=true;const l=Object.keys(BOONS).filter(k=>k!=='pal'||S.some(s=>s.t==='b')),out=[];while(out.length<3){const k=l.splice(dice.int(0,l.length-1),1)[0];out.push(k)}m.offer=out;
     if(!PlayLuck.holds(level)){m.offer=out.filter(k=>k!=='dice');m.choose(0,true)}
   }
   m.choose=(i,auto=false)=>{
     const k=m.offer?.[i];if(!k)return;m.offer=null;m.cards[k]=(m.cards[k]||0)+1;let good=true;
     if(k==='time')m.left+=12;else if(k==='plate')pant.clean++;else if(k==='party')feast();else if(k==='calm')for(const g of m.seats)if(g)g.full*=1.25;
     if(k==='pal')m.pal=S.filter(s=>s.t==='b').map(s=>s.i)[0];if(k==='dice'){good=dice()<.55;m.coins=good?m.coins*2:m.coins}
     say('boon',{good,id:k,auto})
   };
   const end=won=>{if(m.done)return;m.done={won,coins:m.coins};m.way=null;say(won?'won':'closed',{})};

   // One press: whatever this spot and these hands are good for.
   m.act=i=>{
     if(m.done||m.stun>0)return '';const s=S[i];if(!s)return '';const h=m.held,no=(why,o)=>{say('no',{i,why,...o});return ''},ok=(k,o)=>{say(k,{i,...o});return k};
     if(s.fire>0)return no('fire');
     if(s.t==='h'){if(h?.id!=='plate'||!h.on.length)return h?no('plate'):no('');if(serve(h.on,s)){m.held=null;return 'serve'}return no('order')}
     if(s.t==='x'){if(!h)return no('');if(h.id==='plate'){if(!h.on.length)return no('');h.on=[]}else m.held=null;return ok('bin')}
     if(s.t==='d'){if(!h){if(s.clean<1)return no(sink.dirty?'dirty':'plates');s.clean--;m.held=plate([]);return ok('plate')}if(h.id==='plate'&&!h.on.length){s.clean++;m.held=null;return ok('put')}
       if(h.id!=='plate'&&s.clean>0&&plated([],h.id)){s.clean--;m.held=plate([h.id]);return ok('dish',{id:h.id})}return no('')}
     if(s.t==='s')return no(s.dirty?h?'hands':'':'');
     if(s.t==='i'){const q=s.of;if(!h&&!s.item){m.held={id:q};return ok('take',{id:q})}if(h?.id==='plate'&&!CHOP[q]&&plated(h.on,q)){h.on.push(q);return ok('dish',{id:q})}if(h?.id===q&&!s.item){m.held=null;return ok('put')}return no('')}
     if(COOK[s.t]){
       if(s.soot){if(h)return no('soot');m.held={id:'soot'};s.soot=false;s.in=[];s.k=s.over=0;return ok('take',{id:'soot'})}
       if(s.out){
         if(h?.id==='plate'&&plated(h.on,s.out)){h.on.push(s.out);const id=s.out;clear(s);return ok('dish',{id,big:true})}
         if(!h&&s.t!=='pot'){m.held={id:s.out};clear(s);return ok('take',{id:m.held.id,big:true})}return no(s.t==='pot'?'plate':'')
       }
       if(h&&h.id!=='plate'&&fits(s,h.id)){s.in.push(h.id);m.held=null;return ok('add',{id:h.id,full:recipes(s.t).some(([,r])=>r.length===s.in.length)})}
       return no(h&&CHOP[h.id]?'chop':h?'':s.in.length?'more':'')
     }
     if(s.t==='c'||s.t==='b'){
       const q=s.item;
       if(!h){if(!q)return no('');if(s.t==='b'&&CHOP[q.id])return ok('chop');s.item=null;s.k=0;m.held=q;return ok('take',{id:q.id})}
       if(!q){if(s.t==='b'&&h.id==='plate')return no('');s.item=h;s.k=0;m.held=null;return ok(s.t==='b'&&CHOP[h.id]?'board':'put',{id:h.id})}
       if(q.id==='plate'&&h.id!=='plate'&&plated(q.on,h.id)){q.on.push(h.id);m.held=null;return ok('dish',{id:h.id})}
       if(h.id==='plate'&&q.id!=='plate'&&plated(h.on,q.id)){h.on.push(q.id);s.item=null;s.k=0;return ok('dish',{id:q.id})}
       if(h.id==='plate'&&q.id==='plate'){if(!h.on.length||!q.on.length){[h.on,q.on]=[[],[...h.on,...q.on]];const a=h.on;return a&&ok('put')}return no('')}
       // Hands full and the place taken: swap, so nobody ever gets stuck.
       if(s.t==='c'){s.item=h;m.held=q;return ok('swap',{id:q.id})}
       return no(CHOP[q.id]?'hands':'')
     }
     return ''
   };
   const clear=s=>{s.in=[];s.out=null;s.k=s.over=0};

   // The spot Dream looks at.
   m.look=()=>{
     let best=-1,far=.28;for(const s of S){if(s.t==='w')continue;const dx=s.x-m.x,dy=s.y-m.y,d=hyp(dx,dy);if(d>1.42)continue;const side=Math.min(Math.abs(dx),Math.abs(dy)),v=(dx*m.dx+dy*m.dy)/d-Math.max(0,d-.9)*1.1-side*.9;if(v>far){far=v;best=s.i}}return best
   };
   // The way to a spot: squares to walk, through the magic doors too.
   const pad=(x,y)=>{for(const [a,b] of R.pads){if(a[0]===x&&a[1]===y)return b;if(b[0]===x&&b[1]===y)return a}return null};
   m.route=(gx,gy,fx=Math.round(m.x),fy=Math.round(m.y))=>{
     const goal=R.floor(gx,gy)?new Set([R.key(gx,gy)]):new Set([[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>R.floor(gx+a,gy+b)).map(([a,b])=>R.key(gx+a,gy+b)));
     if(!goal.size)return null;const seen=new Map([[R.key(fx,fy),null]]),q=[[fx,fy]];
     for(let h=0;h<q.length;h++){const [x,y]=q[h],k=R.key(x,y);if(goal.has(k)){const out=[];for(let p=k;p;p=seen.get(p))out.unshift(p.split(',').map(Number));return out.slice(1)}
       const p=pad(x,y),l=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];if(p)l.unshift(p);for(const [a,b] of l)if(R.floor(a,b)&&!seen.has(R.key(a,b))){seen.set(R.key(a,b),k);q.push([a,b])}}
     return null
   };
   m.send=(i,go=true)=>{const s=S[i];if(!s||s.t==='w'||m.done)return false;const w=m.route(s.x,s.y);if(!w)return false;m.way=w;m.goal=i;m.go=go;return true};
   m.walk=(x,y)=>{if(!R.floor(x,y))return false;const w=m.route(x,y);if(!w)return false;m.way=w;m.goal=-1;return true};
   const hot=j=>{const u=(m.t+j.at)%5.2;return u>4?1:u>3?-(u-3):0};m.jet=hot;

   function move(dt,stick){
     let vx=0,vy=0;const push=stick?hyp(stick.x,stick.y):0;
     if(push>.12){m.way=null;m.goal=-1;vx=stick.x;vy=stick.y;const l=push;m.dx=vx/l;m.dy=vy/l}
     else if(m.way){
       let q=m.way[0];while(q&&hyp(q[0]-m.x,q[1]-m.y)<.09){m.way.shift();q=m.way[0]}
       if(q){const d=hyp(q[0]-m.x,q[1]-m.y),jet=R.jets.find(j=>j.x===q[0]&&j.y===q[1]);if(d>1.7){const p=pad(Math.round(m.x),Math.round(m.y));if(!p)m.way=null}
         else if(!(jet&&hot(jet)&&hyp(m.x-jet.x,m.y-jet.y)>.75)){vx=(q[0]-m.x)/d;vy=(q[1]-m.y)/d;const lim=d/dt/pace();if(lim<1){vx*=lim;vy*=lim}m.dx=(q[0]-m.x)/d;m.dy=(q[1]-m.y)/d}}
       else{const g=S[m.goal];m.way=null;if(g){const d=hyp(g.x-m.x,g.y-m.y);m.dx=(g.x-m.x)/d;m.dy=(g.y-m.y)/d;m.target=g.i;m.stick=g.i;if(m.go)m.act(g.i)}}
     }
     if(m.stun>0){vx=vy=0;m.stun-=dt}
     const sp=pace(),k=Math.min(1,dt*16);m.vx+=(vx*sp-m.vx)*k;m.vy+=(vy*sp-m.vy)*k;if(m.way&&!push){m.vx=vx*sp;m.vy=vy*sp}
     const b=R.belts.get(R.key(Math.round(m.x),Math.round(m.y)));let ax=m.vx,ay=m.vy;if(b&&!(m.way&&m.way.length)&&m.busy<0){ax+=b[0]*1.05;ay+=b[1]*1.05}
     // Round shoulders: brush along the worktops, slip round a corner.
     const r=.29,hits=(x,y)=>{for(let a=Math.round(x-r);a<=Math.round(x+r);a++)for(let b=Math.round(y-r);b<=Math.round(y+r);b++)if(!R.floor(a,b)){const cx=cl(x,a-.5,a+.5),cy=cl(y,b-.5,b+.5);if(hyp(x-cx,y-cy)<r)return [cx,cy]}return null};
     const nx=m.x+ax*dt,ny=m.y+ay*dt,q1=hits(nx,m.y);if(!q1)m.x=nx;else if(!vy&&push){const e=m.y-q1[1];if(Math.abs(e)>.04&&!hits(m.x,m.y+Math.sign(e)*dt*2))m.y+=Math.sign(e)*dt*2}
     const q2=hits(m.x,ny);if(!q2)m.y=ny;else if(!vx&&push){const e=m.x-q2[0];if(Math.abs(e)>.04&&!hits(m.x+Math.sign(e)*dt*2,m.y))m.x+=Math.sign(e)*dt*2}
     const cx=Math.round(m.x),cy=Math.round(m.y),p=pad(cx,cy),in_=p&&hyp(m.x-cx,m.y-cy)<.24;
     const far=m.way?.length&&hyp(m.way[0][0]-m.x,m.way[0][1]-m.y)>1.7;if(!p)m.fresh=false;else if(in_&&(m.way?far:!m.fresh)){say('warp',{x:m.x,y:m.y,a:p[0],b:p[1]});m.x=p[0];m.y=p[1];m.fresh=true}
     m.going=hyp(m.vx,m.vy)>.5;if(m.going&&push||m.goal<0&&!m.way&&push)m.stick=-1;
     for(const j of R.jets)if(hot(j)>0&&m.stun<=0&&!(m.safe>0)&&hyp(m.x-j.x,m.y-j.y)<.52){m.stun=.85;m.safe=2;m.way=null;say('ouch',{x:m.x,y:m.y})}
     m.safe=Math.max(0,(m.safe||0)-dt)
   }
   const taken=()=>S.filter(s=>s.t==='c'&&s.item&&s.item.id!=='soot');
   function rogue(dt){
     if(!P.thief)return;const q=m.thief;
     if(!q){if((m.thiefIn-=dt)<=0){const l=taken();if(!l.length){m.thiefIn=2;return}const s=l[dice.int(0,l.length-1)];let far=null,best=-1;for(let y=1;y<R.H-1;y++)for(let x=1;x<R.W-1;x++)if(R.floor(x,y)&&!pad(x,y)){const w=m.route(s.x,s.y,x,y),d=w?Math.min(7,w.length)+Math.min(4,hyp(x-m.x,y-m.y)):-1;if(d>best&&w){best=d;far=[x,y,w]}}if(!far){m.thiefIn=5;return}m.thief={x:far[0],y:far[1],home:[far[0],far[1]],way:far[2],to:s.i,item:null,t:0,dx:0,dy:1};say('thief',{x:far[0],y:far[1]})}return}
     q.t+=dt;if(q.t<.7)return;
     if(hyp(q.x-m.x,q.y-m.y)<.62){const back=q.item;if(back){const s=S.find(s=>s.t==='c'&&!s.item);if(s)s.item=back}m.coins+=3;m.thief=null;m.thiefIn=P.thief*(.8+dice()*.5);m.met.add('imp');say('shoo',{x:q.x,y:q.y,i:back?1:0});return}
     const n=q.way[0];if(n){const d=hyp(n[0]-q.x,n[1]-q.y),v=2.0*dt;q.dx=(n[0]-q.x)/(d||1);q.dy=(n[1]-q.y)/(d||1);if(d<=v||d>1.7){q.x=n[0];q.y=n[1];q.way.shift()}else{q.x+=q.dx*v;q.y+=q.dy*v}return}
     if(!q.item){const s=S[q.to];if(!s.item){m.thief=null;m.thiefIn=P.thief*.6;return}if((q.grab=(q.grab||0)+dt)<.8)return;q.item=s.item;s.item=null;say('steal',{i:s.i});q.way=m.route(q.home[0],q.home[1],Math.round(q.x),Math.round(q.y))||[]}
     else{const it=q.item;if(it.id==='plate')m.back.push(4);m.thief=null;m.thiefIn=P.thief*(.8+dice()*.5);say('gone',{x:q.x,y:q.y})}
   }
   m.step=(dt,stick)=>{
     if(m.done||m.offer)return;m.t+=dt;m.left-=dt;if(m.party>0)m.party-=dt;m.serveT=Math.max(0,m.serveT-dt);
     move(dt,stick);if(m.stick>=0&&!m.going)m.target=m.stick;else m.target=m.look();
     // Knife, sponge and bucket work by themselves while Dream stands there.
     const s=S[m.target];m.busy=-1;
     if(s&&!m.going&&m.stun<=0){
       if(s.fire>0){m.busy=s.i;s.fire-=dt*.95*speed();if(s.fire<=0){s.fire=0;s.soot=true;s.out=null;say('out',{i:s.i})}}
       else if(!m.held&&s.t==='b'&&s.item&&CHOP[s.item.id]){m.busy=s.i;chop(s,dt*speed()*.95)}
       else if(!m.held&&s.t==='s'&&s.dirty>0){m.busy=s.i;s.k=(s.k||0)+dt*speed()*1.15;if(s.k>=1){s.k=0;s.dirty--;pant.clean++;say('clean',{i:s.i})}}
     }
     if(m.pal>=0){const b=S[m.pal];if(b.item&&CHOP[b.item.id]&&m.busy!==b.i)chop(b,dt*.5*speed(),true)}
     // The little helper of the treasure box: a cut now and then.
     if(m.helpIn&&(m.helpT=(m.helpT??m.helpIn)-dt)<=0){let n=1+gw('helper');for(const b of S)if(n&&b.t==='b'&&b.item&&CHOP[b.item.id]&&m.busy!==b.i){chop(b,1,true);n--}if(n&&sink.dirty){sink.dirty--;pant.clean++;say('clean',{i:sink.i,help:1})}m.helpT=m.helpIn}
     for(const q of S)if(COOK[q.t]){
       if(q.fire>0)continue;const r=!q.out&&!q.soot&&recipes(q.t).find(([,r])=>r.length===q.in.length&&sub(q.in,r));
       if(r){q.k+=dt*speed()/COOK[q.t].sec;if(q.k>=1){q.k=1;q.out=r[0];q.over=0;say('done',{i:q.i,id:r[0]})}}
       else if(q.out&&P.burn){const was=q.over;q.over+=dt;if(was<P.burn*.45&&q.over>=P.burn*.45)say('smoke',{i:q.i});if(q.over>=P.burn){q.out=null;q.in=[];q.k=0;q.over=0;q.fire=1;m.burnt++;m.chain=0;say('fire',{i:q.i})}}
     }
     for(let i=m.back.length-1;i>=0;i--)if((m.back[i]-=dt)<=0){m.back.splice(i,1);if(P.wash){sink.dirty++;say('dirty',{i:sink.i})}else{pant.clean++;say('back',{i:pant.i})}}
     m.seats.forEach((g,i)=>{if(!g)return;g.t+=dt;if(m.party<=0)g.wait-=dt/g.full;if(g.wait<=0){if(m.stay>0){m.stay--;g.wait=.4;say('stay',{seat:i});return}m.seats[i]=null;m.lost++;m.chain=0;say('leave',{seat:i,who:g.who});if(P.boss){m.left-=8;const f=S.filter(s=>COOK[s.t]&&!s.fire&&s.in.length);if(f.length){const q=f[dice.int(0,f.length-1)];clear(q);q.fire=1;say('fire',{i:q.i})}say('stomp',{})}m.next=Math.min(m.next,2)}});
     if((m.next-=dt)<=0){const open=m.seats.includes(null),n=m.seats.filter(Boolean).length;if(open&&(!P.boss||n<2)){guest();m.next=P.boss?6:P.gap*(m.came<2?.5:1)*(.8+dice()*.4)}else m.next=.4}
     if(!m.seats.some(Boolean)&&m.next>1.2)m.next=1.2;
     rogue(dt);if(m.left<=0)end(false)
   };
   function chop(s,k,help){const was=s.k;s.k+=k;if(Math.floor(was*5)!==Math.floor(s.k*5)&&s.k<1)say('cut',{i:s.i,help});if(s.k>=1){s.item={id:CHOP[s.item.id]};s.k=0;m.met.add('k-'+RAW[s.item.id]);say('chopped',{i:s.i,id:s.item.id,help})}}
   m.marks=()=>[1,+(m.warm>=P.warm),+({all:m.lost===0,chain:m.best>=P.chain,party:m.parties>0}[P.third])];
   m.part=()=>cl(m.served/(P.boss?P.chief:P.goal),0,1);

   // ------------------------------------------------ what to do next
   // The same head shows newcomers the way and plays the tests.
   m.advice=()=>{
     const h=m.held,len=s=>{const w=m.route(s.x,s.y);return w?w.length:99},near=l=>l.map(s=>[len(s),s]).filter(q=>q[0]<99).sort((a,b)=>a[0]-b[0])[0]?.[1],go=(s,d=true)=>s?{i:s.i,go:d}:null,all=f=>S.filter(f);
     const space=()=>near(all(s=>s.t==='c'&&!s.item)),fire=near(all(s=>s.fire>0));if(fire)return go(fire,false);
     const want=wants(),toward=on=>want.find(w=>sub(on,DISH[w.d]));
     const hotOut=all(s=>s.out&&P.burn&&s.over>P.burn*.35)[0];
     if(h?.id==='soot')return go(near(all(s=>s.t==='x')));
     if(h?.id==='plate'){
       if(hotOut&&plated(h.on,hotOut.out))return go(hotOut);
       if(h.on.length&&want.some(w=>w.d===dishOf(h.on)))return go(near(all(s=>s.t==='h')));
       for(const w of want){if(!sub(h.on,DISH[w.d]))continue;const miss=less(DISH[w.d],h.on);if(!miss.length)continue;const s=near(all(s=>s.out&&miss.includes(s.out)||(s.t==='c'||s.t==='b')&&miss.includes(s.item?.id)||s.t==='i'&&miss.includes(s.of)));if(s)return go(s)}
       if(!h.on.length&&!want.length)return null;const c=space();if(c)return go(c);return h.on.length?go(near(all(s=>s.t==='x'))):go(pant)
     }
     if(h){
       if(CHOP[h.id]){const b=near(all(s=>s.t==='b'&&!s.item));if(b)return go(b);const c=space();return c?go(c):go(near(all(s=>s.t==='x')))}
       for(const w of want)for(const p of DISH[w.d])if(FROM[p]){const c=near(all(s=>s.t===FROM[p][0]&&fits(s,h.id)&&sub([...s.in,h.id],FROM[p][1])));if(c&&FROM[p][1].includes(h.id))return go(c)}
       const q=near(all(s=>s.t==='c'&&s.item?.id==='plate'&&plated(s.item.on,h.id)&&want.some(w=>sub([...s.item.on,h.id],DISH[w.d]))));if(q)return go(q);
       if(pant.clean>0&&want.some(w=>DISH[w.d].includes(h.id)))return go(pant);
       const c=space();return c?go(c):go(near(all(s=>s.t==='x')))
     }
     if(hotOut){if(hotOut.t!=='pot')return go(hotOut);const p=near(all(s=>s.t==='c'&&s.item?.id==='plate'&&plated(s.item.on,hotOut.out)));if(p)return go(p);if(pant.clean>0)return go(pant)}
     const sooty=near(all(s=>s.soot));if(sooty)return go(sooty);
     const used=new Set();
     for(const w of want){
       const full=near(all(s=>s.t==='c'&&s.item?.id==='plate'&&dishOf(s.item.on)===w.d));if(full)return go(full);
       const Q=all(s=>s.t==='c'&&s.item?.id==='plate'&&s.item.on.length&&!used.has(s.i)&&sub(s.item.on,DISH[w.d])).sort((a,b)=>b.item.on.length-a.item.on.length)[0];if(Q)used.add(Q.i);
       const miss=less(DISH[w.d],Q?Q.item.on:[]),ready=p=>all(s=>!used.has(s.i)&&(s.out===p||(s.t==='c'||s.t==='b')&&s.item?.id===p))[0]||(!RAW[p]&&!FROM[p]?all(s=>s.t==='i'&&s.of===p)[0]:null);
       const got=miss.map(ready);if(got.every(Boolean)){if(Q)return go(Q);const e=near(all(s=>s.t==='c'&&s.item?.id==='plate'&&!s.item.on.length));if(e)return go(e);if(pant.clean>0)return go(pant);if(sink.dirty)return go(sink,false);got.forEach(s=>used.add(s.i));continue}
       got.forEach(s=>s&&used.add(s.i));
       const fetch=q=>{
         if(!RAW[q])return near(all(s=>s.t==='i'&&s.of===q));const have=near(all(s=>(s.t==='c'||s.t==='b')&&s.item?.id===q&&!used.has(s.i)));if(have)return have;
         const b=near(all(s=>s.t==='b'&&s.item?.id===RAW[q]&&s.i!==m.pal));if(b)return b;if(all(s=>s.i===m.pal&&s.item?.id===RAW[q])[0])return null;
         if(!all(s=>s.t==='b'&&!s.item).length){const d=near(all(s=>s.t==='b'&&s.item&&!CHOP[s.item.id]));return d||near(all(s=>s.t==='b'&&s.item))}
         return near(all(s=>s.t==='c'&&s.item?.id===RAW[q]))||near(all(s=>s.t==='i'&&s.of===RAW[q]))
       },send=s=>s&&(s.t==='b'&&s.item&&CHOP[s.item.id]?go(s,false):go(s));
       for(let i=0;i<miss.length;i++){
         if(got[i])continue;const p=miss[i];
         if(FROM[p]){const [t,r]=FROM[p],c=all(s=>s.t===t&&!used.has(s.i)&&!s.out&&!s.soot&&!s.fire&&sub(s.in,r)).sort((a,b)=>b.in.length-a.in.length)[0];if(!c)continue;used.add(c.i);const l=less(r,c.in);if(!l.length)continue;for(const q of l){const s=fetch(q);if(s)return send(s)}continue}
         const s=fetch(p);if(s)return send(s)
       }
     }
     if(sink.dirty&&pant.clean<2)return go(sink,false);
     return null
   };
   return m
 }
 // Plays by the advice: rest seconds between two thoughts.
 function pilot(m,rest=.25,max=400){
   let wait=0,t=0,last='';const D=1/30;while(!m.done&&t<max){
     if(m.offer)m.choose(0);m.step(D,null);t+=D;m.events.length=0;if(m.way||m.stun>0)continue;if(m.busy>=0)continue;if((wait-=D)>0)continue;const a=m.advice();wait=rest;if(a)m.send(a.i,a.go)}
   return m
 }
 const sheets=()=>['pl-cook','pl-dream','pl-kit','pl-snow','pl-pals','pl-mobs','gate-folk','gate-big','pl-bossa','pl-bossb'];

 // ---------------------------------------------------------------- picture
 const PITCH=.88,SP=Math.sin(PITCH),CP=Math.cos(PITCH),ONE=60;
 const point=(x,h,z)=>[x*ONE,-(z*SP+h*CP)*ONE];
 function create(host){
   const {pen,level,skill,first}=host,{toy,text}=pen,up=Object.fromEntries(['sign','shelf'].map(k=>[k,host.up?.(k)||0]));
   const flatRoom=globalThis.innerWidth>globalThis.innerHeight*1.02,m=model(level,HavenPlay.dice(host.seed??level*61+17),skill,up,false,{...host.opt,flat:flatRoom}),P=m.plan,R=m.room,fx=host.sparks(280);
   const WX=x=>x-(R.W-1)/2,WZ=y=>R.H-1-y,V={cx:0,cz:R.H/2,u:60,oy:300};
   const hero={h:0,walk:0,side:0,lean:0,act:0},gone=[],pops=new Map(),later=[];let t=0,W=390,HH=800,shown=0,msg=null,over=null,tip='',tipT=0,finger=null,hintAt=-1,hintT=0,idle=0,stepT=0,sizz=0,button={x:0,y:0,r:40,k:0},chopT=0;
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},teach=(s,sec=5)=>{tip=s;tipT=sec},wait=(s,f)=>later.push([s,f]);
   const screen=(x,h,z)=>{const [a,b]=point(x,h,z),[p,q]=point(V.cx,0,V.cz);return [W/2+(a-p)*V.u/ONE,V.oy+(b-q)*V.u/ONE]},ground=(sx,sy)=>{const [p,q]=point(V.cx,0,V.cz),a=((sx-W/2)*ONE/V.u+p)/ONE,b=-((sy-V.oy)*ONE/V.u+q)/ONE/SP;return [a,b]};
   const n=P.seats,seatX=i=>{const w=Math.min(R.W-1,n*1.75);return (i-(n-1)/2)*w/n},where=s=>[WX(s.x),.8,WZ(s.y)],pt=(s,h=.9)=>point(WX(s.x),h,WZ(s.y));
   const mix=l=>{const c={tomato1:[.86,.17,.08],mush1:[.86,.74,.50],fish1:[.95,.62,.42],onion1:[.92,.72,.78],carrot1:[1,.56,.10]},o=[0,0,0];for(const q of l)(c[q]||[.8,.6,.4]).forEach((v,i)=>o[i]+=v/l.length);return [...o,.95]};
   const war=host.light&&globalThis.PlayKitchen?PlayKitchen.create({m,P,light:host.light,fx,point,screen,wx:WX,wz:WZ,seatX,ONE,SP,PITCH,CHOP,hero,gone,life:!host.calm(),broth:mix,pop:i=>pops.get(i)||0,over:c=>{const [p,q]=point(V.cx,0,V.cz);c.translate(W/2,V.oy);c.scale(V.u/ONE,V.u/ONE);c.translate(-p,-q)},get hint(){return hintT>0?hintAt:-1},get trail(){return m.way&&!m.done?m.way:[]}}):null,deep=()=>war&&!war.lost&&!!host.light;
   const bounce=(i,k=1)=>pops.set(i,k),bits_=(x,y,n,o={})=>fx.burst(x,y,n,{color:['#ffe14a','#fff','#ff9cc0','#9ad0ff'],speed:190,up:80,r:6,...o});
   const COL={lettuce:'#a8e060',tomato:'#ff5a40',onion:'#f0a0d0',mush:'#f0d0a0',carrotq:'#ff9a3a',meat:'#ff7a80',fish:'#ffb8a0',cheese:'#ffd84a',dough:'#fff0d0',berryq:'#ff5a7a',choco:'#8a4a28'};
   const WHY={fire:'불부터 꺼요!',plate:'접시에 담아야 해요',plates:'접시가 곧 돌아와요',dirty:'접시를 씻어 와요',chop:'도마에서 썰어 와요',hands:'손을 비우고 와요',order:'아무도 안 시켰어요',soot:'손을 비우고 치워요',more:'재료가 더 필요해요'};
   const news=host.opt?.rise&&host.seed?'':level===1?'손님이 바라는 걸 만들어요!':level===4?'고기는 프라이팬에 구워요':level===7?'불에 오래 두면 타요!':level===8?'접시도 씻어야 해요':level===11?'생선을 썰어 구워요':level===13?'토마토 셋을 냄비에!':level===14?'바닥이 움직여요!':level===21?'재료 셋을 화덕에!':level===20+1?'':level===31?'':level===32?'밀가루, 달걀, 딸기를 화덕에!':level===34?'동그란 문으로 건너가요':level===41?'바닥에서 불이 나와요!':'';
   if(news)teach(news,7);
   function heard(){
     for(const e of m.events.splice(0)){
       const s=e.i!=null?R.st[e.i]:null,[x,y]=s?pt(s):e.x!=null?point(WX(e.x),.6,WZ(e.y)):[0,0],fl=s?pt(s,.62)[1]:y;if(s&&e.k!=='no')bounce(e.i,1);
       switch(e.k){
         case 'come':host.sound('chirp');if(e.gold)host.sound('twinkle');break;
         case 'take':case 'plate':host.sound('pop',2);hero.act=1;fx.dust(x,fl,16,'#ffffff',3);break;
         case 'put':case 'board':case 'swap':host.sound('stone',.4);host.sound('pop',1);hero.act=1;fx.dust(x,fl,20,'#fff4e0',4);break;
         case 'dish':host.sound('pop',5);host.sound('knock');hero.act=1;bits_(x,y,e.big?16:9,{r:5,speed:130});if(e.big){host.sound('twinkle');fx.ring?.(x,y,34,'#ffe27a')}break;
         case 'add':host.sound('splash');hero.act=1;fx.dust(x,fl,18,'#ffffff',5);bits_(x,y,7,{r:4,speed:110,color:[COL[RAW[e.id]||e.id]||'#fff','#fff']});if(e.full)host.sound('ignite');break;
         case 'bin':host.sound('sweep');fx.dust(x,fl,24,'#d8e8d8',6);break;
         case 'cut':{const c=COL[s.item?.id]||'#fff';if(!e.help||Math.random()<.5)host.sound('snip');bits_(x,y-4,6,{r:4,speed:150,up:90,color:[c,'#fff']});if(!e.help){host.kick(0,1.4);host.buzz(8)}break}
         case 'chopped':host.sound('pop',7);host.sound('beat');fx.impact(x,y,30,{color:'#ffe27a'});bits_(x,y,12,{r:5,color:[COL[RAW[e.id]]||'#fff','#fff','#ffe14a']});if(!e.help){host.punch(.012);host.buzz(14)}break;
         case 'done':host.sound('title');host.sound('gift');fx.rays(x,y,76,'#ffe27a',.7);bits_(x,y,14,{kind:'star',r:7});fx.say(x,y-34,'다 됐다!',20,'#fff2a0','#a04a10');break;
         case 'smoke':host.sound('clock');fx.say(x,y-34,'타요!',22,'#ff8a5a','#5a1a10');break;
         case 'fire':host.sound('ignite');host.sound('invalid');host.shake(12);host.flash(.25);host.buzz(50);fx.impact(x,y,70,{color:'#ff6a1a',chunk:['#ff9a3a','#5a3a30','#ffd84a'],floor:fl,dust:'#4a3a40'});fx.say(x,y-40,'불이야!',26,'#ffb04a','#7a1a10');break;
         case 'out':host.sound('splash');host.sound('water');fx.dust(x,fl,44,'#ffffff',14);bits_(x,y,20,{color:['#9ad8ff','#fff'],r:5});break;
         case 'clean':host.sound('water',.5);host.sound('twinkle');bits_(x,y,8,{color:['#e0f8ff','#9ad8ff'],r:5,g:60});break;
         case 'back':host.sound('pop',1);break;case 'dirty':host.sound('stone',.3);break;
         case 'warp':{host.sound('swap');const [a,b]=point(WX(e.a),.5,WZ(e.b));bits_(x,y,14,{color:['#c08aff','#fff']});bits_(a,b,18,{color:['#c08aff','#fff']});break}
         case 'ouch':host.sound('invalid');host.sound('boing');host.shake(10);host.buzz(40);host.flash(.2);fx.impact(x,y,44,{color:'#ff6a1a',dust:'#5a4a4a'});fx.say(x,y-46,'앗 뜨거!',22,'#ffd08a','#8a2a10');break;
         case 'thief':host.sound('squeak');fx.dust(x,y+20,34,'#c8a88a',10);fx.say(x,y-26,'킥킥!',20,'#e0b8ff','#4a1a6a');break;
         case 'steal':host.sound('squeak');fx.say(x,y-30,'냠냠!',22,'#e0b8ff','#4a1a6a');break;
         case 'gone':host.sound('invalid');fx.dust(x,y+20,34,'#c8a88a',10);break;
         case 'shoo':host.sound('boing');host.sound('collect');host.punch(.02);host.hold(.06);host.buzz(24);fx.impact(x,y,52,{color:'#b86aff'});bits_(x,y,18,{kind:'star',r:8});fx.say(x,y-36,e.i?'되찾았다!':'잡았다!',24,'#ffe14a','#7a3a10');break;
         case 'serve':{
           const q=m.seats[e.seat],X=P.boss?0:seatX(e.seat);host.sound('collect');host.sound(e.hot?'power':'gift');host.sound('hello');host.punch(e.last?.03:.015);host.hold(.05);host.buzz(20);
           fx.impact(x,y,54,{color:e.gold?'#ffd23a':'#ff9a4a',n:1.2});fx.rays(x,y,110,'#ffe27a',.8);bits_(x,y,24,{kind:'star',r:8});const [a,b]=point(X,1.5,R.H-.02);bits_(a,b,10,{kind:'heart',color:'#ff7fa0',r:9,speed:120,up:110,g:40});
           fx.say(x,y-44,'+'+e.pay,30+Math.min(10,e.chain*2),'#ffe14a','#a04a10');if(e.hot)fx.say(x,y-78,'따끈따끈!',21,'#fff','#e0503a');if(e.chain>1&&e.chain%m.need)wait(.25,()=>shout(e.chain+'번 잇따라!','#ff8f3a'));
           if(e.last)gone.push({who:e.who,x:X,t:0,life:1.7,glad:true,item:DISH[e.d].slice(),gold:e.gold});else if(q)q.happy=1;break}
         case 'leave':host.sound('lose');host.sound('invalid');gone.push({who:e.who,x:P.boss?0:seatX(e.seat),t:0,life:1.5,glad:false});{const [a,b]=point(P.boss?0:seatX(e.seat),1.4,R.H);fx.say(a,b,'흥!',28,'#cfe0ff','#4a4a8a')}break;
         case 'stay':host.sound('gift');break;
         case 'stomp':host.sound('roar');host.shake(22);host.flash(.35);shout('쿵! 시간 -8','#e0406a');break;
         case 'party':host.sound('cheer');host.sound('win');host.flash(.4);shout('잔치다!','#ff5a9a');for(let i=0;i<5;i++)wait(i*.18,()=>{const [a,b]=point((Math.random()-.5)*R.W,2+Math.random(),Math.random()*R.H);fx.burst(a,b,22,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:220,up:60})});break;
         case 'boon':host.sound(e.good?'power':'invalid');if(!e.good)shout('꽝!','#8a5ad8');else if(e.id==='dice')shout('팁이 두 배!','#ffab1c');else if(e.auto)shout(BOONS[e.id][0]+'!','#ff8a2e');break;
         case 'no':if(e.why&&WHY[e.why]){host.sound('invalid');bounce(e.i,.6);const [a,b]=point(WX(m.x),1.5,WZ(m.y));fx.say(a,b,WHY[e.why],17,'#ffe58a','#6a3414')}else if(e.why==='')host.sound('swish');break;
         case 'won':host.sound('win');host.sound('cheer');shout(P.boss?'대장이 활짝!':'오늘 장사 끝!','#ff9a1e');for(let k=0;k<6;k++)wait(k*.22,()=>{const [a,b]=point((Math.random()-.5)*R.W,2.4+Math.random(),Math.random()*R.H);fx.burst(a,b,28,{kind:'paper',color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'],r:7,speed:240,up:60})});break;
         case 'closed':host.sound('curtain');break
       }
     }
   }
   function tick(dt,stick,w,h){
     W=w;HH=h;const wide=w>h*1.02;
     if(m.offer&&!host.busy)host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:!!BOONS[k][3]})),i=>{m.choose(i);heard()},'선물 하나 골라요');
     t+=dt;fx.tick(dt);war?.tick(dt);tipT=Math.max(0,tipT-dt);if(msg&&(msg.t+=dt)>1.6)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);hero.act=Math.max(0,hero.act-dt*4);button.k=Math.max(0,button.k-dt*5);
     for(const [k,v] of pops)v-dt*4<=0?pops.delete(k):pops.set(k,v-dt*4);for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();
     for(const q of gone)q.t+=dt;for(let i=gone.length-1;i>=0;i--)if(gone[i].t>gone[i].life)gone.splice(i,1);for(const g of m.seats)if(g?.happy)g.happy=Math.max(0,g.happy-dt);
     const ox=m.x,oy=m.y;m.step(dt,m.done?null:stick);const v=Math.hypot(m.x-ox,m.y-oy);if(v<1)hero.walk+=v*1.7;
     hero.h=m.going?Math.abs(Math.sin(hero.walk*3.3))*.05:m.done?.won?Math.abs(Math.sin(t*7))*.24:0;hero.lean+=((m.going?.14:0)-hero.lean)*Math.min(1,dt*10);hero.side*=.9;
     if(m.going&&(stepT-=dt)<=0){stepT=.21;host.sound('step',.25);const [x,y]=point(WX(m.x),0,WZ(m.y));fx.dust(x,y,10,'#ffffff',2)}
     heard();
     // Newcomers are shown the next step; so is anyone who stands about.
     idle=m.going||m.busy>=0||m.way?0:idle+dt;const novice=level<=2&&first!==false||level===1;hintT=Math.max(0,hintT-dt);if(!m.done&&(novice||idle>5)){if(hintT<=0||novice){const a=m.advice();hintAt=a?a.i:-1;hintT=a?.3:0}}
     // The eye: the whole kitchen, a little toward Dream.
     const topH=wide?142:216,u=Math.min((w-(wide?250:6))/(R.W+.34),(h-topH-(wide?14:h*.17))/((R.H-.1)*SP+1.3),wide?104:96),mid=(R.H-1)/2+.12;
     V.u=u;V.cx=0;V.cz=mid;V.oy=topH+((R.H/2+.4)*SP+1.05)*u;
     button.r=wide?Math.min(50,h*.125):Math.min(52,w*.125);button.x=w-button.r-(wide?26:20);button.y=h-button.r-(wide?26:Math.max(24,h*.035));
     if(m.done&&!over)over=m.done.won?{won:true,marks:m.marks(),coins:m.coins,met:[...m.met],title:P.boss?'최고의 요리사!':'장사 잘했다!',wait:2000}:{won:false,met:[...m.met],title:P.boss?'대장 손님이 갔어요':'문 닫을 시간!',part:m.part(),line:P.boss?'':'손님 '+m.served+' / '+P.goal,pic:'dream-dizzy',wait:900}
   }
   // What the button would do now, in a word and a picture.
   function verb(){
     const s=R.st[m.target],h=m.held;if(!s)return ['',null];if(s.fire>0)return ['끄기','potion0'];
     const own=h?h.id==='plate'?dishPic(h.on)||'i-plateq':pic(h.id):null;
     if(s.t==='h')return h?.id==='plate'&&h.on.length?['내기',own]:['',null];if(s.t==='x')return h?['버리기','i-binq']:['',null];
     if(s.t==='d')return !h?s.clean?['접시','i-plateq']:['',null]:h.id==='plate'&&!h.on.length?['놓기','i-plateq']:['담기','i-plateq'];if(s.t==='s')return s.dirty&&!h?['설거지','i-plateq']:['',null];
     if(s.t==='i')return !h?['집기',pic(s.of)]:h.id===s.of?['놓기',pic(s.of)]:h.id==='plate'&&!CHOP[s.of]?['담기',pic(s.of)]:['',null];
     if(COOK[s.t]){if(s.soot)return h?['',null]:['치우기','i-binq'];if(s.out)return h?.id==='plate'?['담기','k-'+s.out]:!h&&s.t!=='pot'?['꺼내기','k-'+s.out]:['',null];return h&&h.id!=='plate'&&!CHOP[h.id]?['넣기',own]:['',null]}
     if(!h)return s.item?s.t==='b'&&CHOP[s.item.id]?['썰기','i-knifeq']:['집기',s.item.id==='plate'?dishPic(s.item.on)||'i-plateq':pic(s.item.id)]:['',null];
     if(!s.item)return s.t==='b'&&h.id==='plate'?['',null]:['놓기',own];if(s.item.id==='plate'||h.id==='plate')return ['담기',own];return s.t==='c'?['바꾸기',pic(s.item.id)]:['',null]
   }
   const ing=id=>{const r=RAW[id]||id;return r==='fish'?'i-fish1':'i-'+r},pic=id=>{const r=ing(id);return pen.at(r)?r:pen.at('k-'+id)?'k-'+id:id==='meat2'?'k-bur0':id==='fish2'?'k-fry':id==='soot'?'i-binq':null},dishPic=on=>{const d=P.menu.find(d=>DISH[d].length===on.length&&sub(on,DISH[d]));return d?'k-'+d:null};
   const press=()=>{if(m.done||over)return;button.k=1;m.way=null;if(m.target>=0){m.act(m.target);m.stick=m.going?-1:m.target}else host.sound('swish');idle=0},inButton=(x,y)=>Math.hypot(x-button.x,y-button.y)<button.r*1.18;
   const grab=(x,y)=>{if(!inButton(x,y))return false;press();return true};
   function down(x,y){finger={x,y,t}}
   function move(x,y){if(finger&&Math.hypot(x-finger.x,y-finger.y)>12)finger=null}
   function up_(x,y){const q=finger;finger=null;if(!q||t-q.t>.45||Math.hypot(x-q.x,y-q.y)>12||m.done)return;
     // A tap: walk to that spot and do what it is for.
     let best=-1,far=Math.max(22,V.u*.75);for(const s of R.st){if(s.t==='w')continue;const [a,b]=screen(WX(s.x),.62,WZ(s.y)),d=Math.hypot(a-x,b-y);if(d<far){far=d;best=s.i}}
     const [gx,gz]=ground(x,y),fx_=Math.round(gx+(R.W-1)/2),fy=Math.round(R.H-1-gz);if(best>=0&&!(R.floor(fx_,fy)&&far>Math.max(15,V.u*.5))){
       if(m.send(best)){bounce(best,.8);host.sound('pop',3)}
       else host.sound('invalid',.45)
     }else m.walk(fx_,fy);idle=0}
   const key=(k,again)=>{if(k===' '||k==='enter'||k==='e'){if(!again)press();return true}return false};

   // ---------------------------------------------------- slips and signs
   function card(c,x,y,w,h,g,list,k,gold){
     const mad=k<.25,sh=mad?Math.sin(t*30)*1.6:0;c.save();c.translate(x+sh,y);const e=pen.pop(Math.min(1,g.t*3));c.scale(e,e);
     c.fillStyle='#3a1a0a40';pen.round(c,-w/2+1,4,w,h,11);c.fill();const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,gold?'#fff3b8':'#fffdf6');gr.addColorStop(1,gold?'#ffd84a':mad?'#ffd0c0':'#fff0d6');c.fillStyle=gr;pen.round(c,-w/2,0,w,h,11);c.fill();c.lineWidth=2;c.strokeStyle=mad?'#ff5a4a':gold?'#f0a820':'#ffffff';c.stroke();
     const n=list.length,cw=w/n;list.forEach((d,i)=>{const X=-w/2+cw*(i+.5),s=Math.min(cw*.80,h*.60);fit(c,'k-'+d,X,h*.36,s);
       // What goes into it, small, below.
       const raw=DISH[d].flatMap(p=>FROM[p]?FROM[p][1]:[p]).map(ing),r=Math.min(h*.23,(cw-6)/raw.length);raw.forEach((q,j)=>fit(c,q,X+(j-(raw.length-1)/2)*r,h*.745,r*.96))});
     c.fillStyle='#7a4a2a30';pen.round(c,-w/2+6,h-9,w-12,5,2.5);c.fill();c.fillStyle=k>.55?'#5fc84a':k>.25?'#ffb02e':'#ff4a3a';pen.round(c,-w/2+6,h-9,Math.max(5,(w-12)*k),5,2.5);c.fill();c.restore()
   }
   const fit=(c,n,x,y,s,o)=>{const a=pen.at(n);if(!a)return;const k=s/Math.max(a[3],a[4]);toy(c,n,0,x+(a[6]-a[3]/2)*k,y+(a[7]-a[4]/2)*k,a[8]*k,o)};
   function signs(c,w,h){
     const wide=w>h*1.02,U=V.u;
     // over the fires: what is in, how far, and when it is time
     for(const s of R.st){
       if(COOK[s.t]&&!s.soot&&s.fire<=0&&(s.in.length||s.out)){
         const [x,y0]=screen(WX(s.x),s.t==='oven'?1.35:1.18,WZ(s.y)),r=Math.max(13,U*.25),y=y0-r*.2;
         if(s.out){const late=P.burn&&s.over>P.burn*.45,b=Math.abs(Math.sin(t*(late?12:5)))*4;c.fillStyle='#0003';c.beginPath();c.arc(x,y+2-b,r+2,0,TAU);c.fill();c.fillStyle=late?'#ff4a3a':'#5fc84a';c.beginPath();c.arc(x,y-b,r+1,0,TAU);c.fill();c.lineWidth=2.4;c.strokeStyle='#fff';c.stroke();if(late){text(c,'!',x,y-b+1,r*1.5,'#fff',null);c.strokeStyle='#ffe14a';c.lineWidth=3.4;c.beginPath();c.arc(x,y-b,r+4,-Math.PI/2,-Math.PI/2+TAU*(1-s.over/P.burn));c.stroke()}else{c.strokeStyle='#fff';c.lineWidth=r*.26;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x-r*.42,y-b+r*.05);c.lineTo(x-r*.1,y-b+r*.38);c.lineTo(x+r*.45,y-b-r*.32);c.stroke()}}
         else if(s.k>0){c.fillStyle='#fffaf0';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.lineWidth=r*.34;c.strokeStyle='#e8d4b8';c.beginPath();c.arc(x,y,r*.72,0,TAU);c.stroke();c.strokeStyle='#ff8a2a';c.beginPath();c.arc(x,y,r*.72,-Math.PI/2,-Math.PI/2+TAU*s.k);c.stroke()}
         else{const l=s.in,z=U*.34,B=Math.max(...Object.entries(COOK[s.t].make).filter(([o,q])=>P.menu.some(d=>DISH[d].includes(o))&&sub(l,q)).map(([,q])=>q.length),1),ww=B*z+6;c.fillStyle='#fffaf0e8';pen.round(c,x-ww/2,y-z/2-3,ww,z+6,z/2);c.fill();for(let j=0;j<B;j++){const X=x+(j-(B-1)/2)*z;if(l[j])fit(c,ing(l[j]),X,y,z*.9);else{c.fillStyle='#d8c0a0';c.beginPath();c.arc(X,y,z*.16,0,TAU);c.fill()}}}
       }
       const work=m.busy===s.i||s.i===m.pal&&s.item&&CHOP[s.item.id]?s.t==='b'?s.k:s.t==='s'?s.k:s.fire>0?1-s.fire:null:s.t==='b'&&s.k>0?s.k:null;
       if(work!=null){const [x,y]=screen(WX(s.x),1.28,WZ(s.y)),ww=U*.84;c.fillStyle='#4a2a1ab0';pen.round(c,x-ww/2-2,y-6,ww+4,12,6);c.fill();c.fillStyle=s.t==='s'?'#6fd0ff':s.fire>0?'#6fd0ff':'#ffd23a';pen.round(c,x-ww/2,y-4,Math.max(8,ww*work),8,4);c.fill()}
     }
     // the slips of the guests
     const list=P.boss?m.seats.map((g,i)=>[g,i]).filter(q=>q[0]):m.seats.map((g,i)=>[g,i]),slots=P.boss?2:P.seats,cw=Math.min(wide?132:112,(w-(wide?240:14))/slots-5),ch=wide?68:Math.min(86,h*.105),top=wide?58:106;
     list.forEach(([g,i],j)=>{if(!g)return;const x=P.boss?w/2+(j-(list.length-1)/2)*(cw+8):w/2+(i-(slots-1)/2)*(cw+5);
       // a thread down to its guest
       const [gx,gy]=screen(P.boss?0:seatX(i),1.15,R.H);c.strokeStyle='#ffffffb0';c.lineWidth=2.4;c.setLineDash([2,6]);c.lineCap='round';c.beginPath();c.moveTo(x,top+ch+2);c.lineTo(gx,Math.max(top+ch+4,gy-U*.2));c.stroke();c.setLineDash([]);card(c,x,top,g.list.length>1?cw+(P.boss?0:4):cw,ch,g,g.list,cl(g.wait,0,1),g.gold)});
   }
   function pad(c,w,h){
     const {x,y,r}=button,[v,p]=m.done?['',null]:verb(),on=!!v,k=1-button.k*.12;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#3a1a0a50';c.beginPath();c.arc(0,5,r,0,TAU);c.fill();
     const g=c.createLinearGradient(0,-r,0,r);g.addColorStop(0,on?'#ffd86a':'#fff6e6d0');g.addColorStop(1,on?'#ff8a2a':'#e8d4b8d0');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.lineWidth=3.5;c.strokeStyle='#fff';c.stroke();c.fillStyle='#ffffff50';c.beginPath();c.ellipse(0,-r*.58,r*.58,r*.24,0,0,TAU);c.fill();
     if(on){fit(c,p,0,-r*.18,r*1.12);text(c,v,0,r*.56,r*.42,'#fff','#8a3a10',.24)}else fit(c,'i-cookhat',0,0,r*.95,{alpha:.55});c.restore()
   }
   function front(c,w,h){
     signs(c,w,h);pad(c,w,h);
     if(m.party>0){const k=m.party/m.long;c.fillStyle='#ff5a9a';c.globalAlpha=.9;pen.round(c,w/2-60,h-14,120*Math.min(1,k),7,3.5);c.fill();c.globalAlpha=1}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.2?1-(k-1.2)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w/2,h*.40);c.scale(s,s);text(c,msg.txt,0,0,Math.min(46,w*.11),msg.color,msg.line,.24);c.restore()}
     if(tipT>0){const s=Math.min(19,w*.046);c.globalAlpha=Math.min(1,tipT*2);c.font='700 '+s+'px '+pen.FONT;const q=c.measureText(tip).width+34,x=w>h?w/2:Math.max(q/2+10,w*.40),y=h-s*(w>h?1.4:2.4);pen.round(c,x-q/2,y-s,q,s*2,s);c.fillStyle='#fffaf0f4';c.fill();text(c,tip,x,y+1,s,'#6a3b14',null);c.globalAlpha=1}
   }

   // ------------------------------------------- without the graphics card
   const SKIN=[['#d8b47a','#eccd96','#8fbf5a','#f4e4c0','#a8d86a'],['#7ec4d8','#a8e0ea','#3f9fd0','#fff0d0','#f4e0ae'],['#c07a50','#dc9c70','#c8502e','#f8dcb0','#eebc7a'],['#cbb8f0','#e8dcff','#9a7ae0','#fff4ff','#c8d4ff'],['#584a70','#76668e','#4a3a62','#9a88ac','#5a2030']];
   function flat(c,w,h){
     const S=SKIN[P.shop];c.fillStyle=S[4];c.fillRect(0,0,w,h);c.save();const [p,q]=point(V.cx,0,V.cz);c.translate(w/2,V.oy);c.scale(V.u/ONE,V.u/ONE);c.translate(-p,-q);const D=ONE*SP,box=(x,y,h)=>{const [a,b]=point(WX(x),h,WZ(y));return [a-ONE/2,b-D/2]};
     m.seats.forEach((g,i)=>{if(!g||P.boss&&m.seats.findIndex(Boolean)!==i)return;const [x,y]=point(P.boss?0:seatX(i),0,R.H);toy(c,(P.boss?['bear-idle','seal','golem','thunder','dragon'][P.shop]:g.who+'-idle'),t*6,x,y+8,P.boss?104:62)});
     for(let y=1;y<R.H-1;y++)for(let x=1;x<R.W-1;x++)if(R.floor(x,y)){const [a,b]=box(x,y,0),j=R.jets.find(q=>q.x===x&&q.y===y),v=R.belts.get(R.key(x,y));c.fillStyle=v?'#6a7590':S[(x+y)&1];c.fillRect(a,b,ONE+.5,D+.5);if(v){c.strokeStyle='#ffd23a';c.lineWidth=5;c.save();c.translate(a+ONE/2,b+D/2);c.rotate(Math.atan2(v[1],v[0]));c.beginPath();c.moveTo(-8,-11);c.lineTo(6,0);c.lineTo(-8,11);c.stroke();c.restore()}if(j){const k=m.jet(j);c.fillStyle=k>0?'#ff7a1a':k<0?'#c05a3a':'#4a4458';c.beginPath();c.ellipse(a+ONE/2,b+D/2,22,17,0,0,TAU);c.fill();if(k>0)for(let i=0;i<3;i++){c.fillStyle=['#ff7a1a','#ffb02a','#ffe27a'][i];c.beginPath();c.ellipse(a+ONE/2,b+D/2-16-i*3,14-i*4,30-i*8+Math.sin(t*20+i)*4,0,0,TAU);c.fill()}}}
     for(const q of R.pads.flat()){const [x,y]=point(WX(q[0]),0,WZ(q[1]));c.lineWidth=5;c.strokeStyle='#a05aff';c.beginPath();c.ellipse(x,y,21,17,0,0,TAU);c.stroke()}
     const it=(q,x,y,s)=>{if(!q)return;if(q.id==='plate'){const d=dishPic(q.on);if(d)return fit(c,d,x,y,s*1.15);fit(c,'i-plateq',x,y,s);q.on.forEach((p,i)=>fit(c,pic(p),x+(i-(q.on.length-1)/2)*s*.3,y-4,s*.5))}else fit(c,pic(q.id),x,y,s*(CHOP[q.id]?.9:.72))};
     const rows=[];for(const s of R.st)rows.push([s.y+.0,()=>{
       const [a,b]=box(s.x,s.y,.62),X=a+ONE/2,Y=b+D/2,k=1+(pops.get(s.i)||0)*.1;c.fillStyle=S[2];c.fillRect(a,b,ONE+.5,D+.62*CP*ONE);c.fillStyle=s.t==='h'?'#ff7a4a':m.target===s.i?'#fff2a0':S[3];pen.round(c,a+1.5,b+1.5,ONE-3,D-3,7);c.fill();
       if(s.t==='i')fit(c,ing(s.of),X,Y,44*k);if(s.t==='d'){for(let i=0;i<Math.min(4,s.clean);i++)fit(c,'i-plateq',X,Y+4-i*4,46*k);}if(s.t==='s'){c.fillStyle='#6fc8f0';pen.round(c,a+8,b+7,ONE-16,D-14,8);c.fill();if(s.dirty)fit(c,'i-plateq',X,Y,34)}if(s.t==='x')fit(c,'i-binq',X,Y-4,46*k);if(s.t==='h')fit(c,'i-bellq',X,Y,24);
       if(COOK[s.t]){fit(c,s.t==='oven'?'i-ovenq':s.t==='pan'?'i-panq':'i-potq',X,Y-(s.t==='oven'?9:4),(s.t==='oven'?62:48)*k);if(s.out)fit(c,pic(s.out),X,Y-6,34)}if(s.t==='b'){c.fillStyle='#d89a5a';pen.round(c,a+7,b+7,ONE-14,D-14,7);c.fill();if(!s.item)fit(c,'i-knifeq',X,Y,34)}it(s.item,X,Y-3,42*k);
       if(s.fire>0)for(let i=0;i<3;i++){c.fillStyle=['#ff5a1a','#ff9a2a','#ffe27a'][i];c.beginPath();c.ellipse(X,Y-14-i*2,18-i*5,32-i*9+Math.sin(t*18+i)*4,0,0,TAU);c.fill()}}]);
     rows.push([m.y+.3,()=>{const [x,y]=point(WX(m.x),hero.h,WZ(m.y)),n=m.stun>0?'dream-hurt':m.busy>=0?'dream-cook':m.done?.won?'dream-cheer':m.going?'dream-e':'dream-idle';pen.shade(c,x,y,17,7,.28);toy(c,n,t*(m.going?14:7),x,y+6,66,{flip:m.dx<0});it(m.held,x+(m.dx<0?-18:18),y-22,32)}]);
     if(m.thief)rows.push([m.thief.y+.2,()=>{const [x,y]=point(WX(m.thief.x),0,WZ(m.thief.y));toy(c,'imp',t*10,x,y+6,52);it(m.thief.item,x,y-46,28)}]);
     rows.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());if(hintT>0&&hintAt>=0){const s=R.st[hintAt],[x,y]=point(WX(s.x),1.1+.1*Math.sin(t*6),WZ(s.y));c.fillStyle='#ffd23a';c.strokeStyle='#8a4a10';c.lineWidth=3;c.beginPath();c.moveTo(x-12,y-16);c.lineTo(x+12,y-16);c.lineTo(x,y+4);c.closePath();c.stroke();c.fill()}
     fx.draw(c);c.restore()
   }
   let waited=0;
   function draw(c,w,h){W=w;HH=h;if(deep()&&war.draw(c,w,h,{cx:V.cx,cz:V.cz,u:V.u,ox:w/2,oy:V.oy,dpr:host.dpr,poor:host.poor})){front(host.light.words(c),w,h);return}flat(c,w,h);front(c,w,h)}
   return {stick:true,ready:()=>!deep()||war.ready||(waited+=.016)>20&&!(waited=0),get mood(){return deep()&&war.ready?war.mood:undefined},model:m,tick,draw,down,move,up:up_,grab,second:grab,key,screen,cancel(){finger=null},get over(){return over},
     hud:()=>'<span class="plClock'+(m.left<12?' low':'')+'"><i style="width:'+Math.round(100*cl(m.left/P.time,0,1))+'%"></i><b>'+Math.max(0,Math.ceil(m.left))+'</b></span><span>'+pen.chip(P.boss?'k-'+P.menu[0]:'heart',1.4)+'<b>'+m.served+'/'+(P.boss?P.chief:P.goal)+'</b></span><span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({LIT:true,PARTY,CHOP,RAW,COOK,FROM,DISH,NAME,MENU,WHO,CHIEF,BOONS,work,plan,goals,sheets,room,model,pilot,create})
})();
