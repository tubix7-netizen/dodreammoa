// 시끌벅적 장날: a day behind the counter of one of five shops, and every shop
// works in its own way. Bread bakes in the oven and has to come out when it is
// golden; juice is poured by holding a fruit down and letting go at the line;
// flowers are gathered, wrapped and tied when the ring closes; letters go under
// a press while the stamps go round; toys are painted to a swinging beat. Then
// toppings, and the guest who wants exactly that. Good timing makes a perfect
// piece, quick hands in a row light a party, and on the tenth day the chief
// guest orders one thing after another.
// Shop levels and the boosts of the village (up) count here too.
globalThis.PlayFair=(()=>{
 'use strict';
 const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,PARTY=7;
 const SHOPS=[
   {id:'bakery',key:'bread',base:['bread0-raw','bread1-raw','bread2-raw'],tops:['choco','cream','berry']},
   {id:'juice',key:'juice',base:[],fruit:['fruit0','fruit1','fruit2'],tops:['straw','cream','cherry']},
   {id:'florist',key:'flower',base:['flower0','flower1','flower2'],part:['wrap0','wrap1','wrap2'],tops:['ribbon','mist','card']},
   {id:'post',key:'post',base:['parcel0','parcel1','parcel2'],tops:['ribbon','wings','smile']},
   {id:'carousel',key:'toy',base:['toy0-0','toy1-0','toy2-0'],part:['red','blue','yellow'],tops:['bow','medal','key']}
 ];
 const WHO=['rabbit','bear','chick','cat','panda','puppy','fox','elephant','irum','lion','penguin','frog','pig','turtle','unicorn','haebom','horse','haenaem'],CHIEF=['bear','elephant','rabbit','penguin','lion'];
 // Halfway through the day a gift for the shop, one of three.
 const BOONS={hand:['빠른 손','기계 +20%','magnet'],calm:['느긋한 노래','기다림 +25%','clock'],tip:['반짝 동전','팁 +40%','g-coin'],time:['해가 천천히','시간 +10초','star'],plate:['접시 하나 더','접시 +1','soup'],glass:['눈금 안경','완벽이 쉬워져요','g-icon-star'],party:['깜짝 잔치','지금 바로 잔치!','drum',1],dice:['운명의 상자','팁 두 배 아니면 꽝','mystery',1]};
 // opt: treasures (play-gear.js), how much busier the road is, a twist.
 function plan(level,skill=[0,0,0,0],up={},opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const shop=Math.min(4,Math.floor((level-1)/10)),k=(level-1)%10+1,boss=k===10;
   return {shop,k,boss,time:boss?100+Math.min(4,Math.round(rise))*7:58+k*2,goal:boss?1:5+Math.floor(k*.5+shop*.35)+Math.min(6,Math.round(rise*1.8))+(tw==='crowd'?3:0),chief:boss?4+Math.floor(shop*.5)+Math.min(4,Math.round(rise)):0,
     seats:k<3?2:3+(k>7),patience:((30-k*.7-shop*.8)*(1+skill[0]*.06)*(1+gv('cloud'))+(up.sign||0)*1.5)/(1+rise*.38)*(tw==='gold'?.8:tw==='pair'?1.35:1),gap:Math.max(2.2,Math.max(3.3,6.6-k*.26-shop*.16)/(1+rise*.12)*(tw==='crowd'?.72:tw==='pair'?1.25:1)),
     xs:k<2?0:k<3?1:k<5?2:3,mix:Math.min(1,.15+k*.09+shop*.06),two:Math.min(.92,tw==='pair'?.85:(k>5?.18+k*.02:0)+rise*.26),three:Math.min(.6,Math.max(0,rise-.8)*.3),plates:2+Math.floor(skill[3]/2)+gw('magnet'),ovens:k<3?2:3,
     speed:(1+skill[1]*.06)*(1+(up.shelf||0)*.05)*(1+gv('magnet')),perfect:boss?8:3+Math.floor(k*.7),third:boss?'party':['all','chain','party'][(level+shop)%3],chain:5+Math.floor(k/3)}
 }
 function goals(level){
   const p=plan(level);
   return [p.boss?{pic:CHIEF[p.shop]+'-cheer',t:'대장 손님 모시기'}:{pic:'heart',t:'손님 '+p.goal+'명'},{pic:'star',t:'완벽하게 '+p.perfect+'번'},{all:{pic:'clock',t:'한 명도 안 놓치기'},chain:{pic:'crown',t:p.chain+'번 이어서 완벽'},party:{pic:'drum',t:'잔치 한 번 열기'}}[p.third]]
 }
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),sorted=l=>l.slice().sort();

 function model(level,dice,skill=[0,0,0,0],up={},own=false,opt={}){
   const G=opt.gear||{},gv=k=>G[k]?.v||0,gw=k=>G[k]?.w||0,rise=opt.rise||0,tw=opt.twist||'';
   const P=plan(level,skill,up,opt),S=SHOPS[P.shop],key=S.key;let ease=1+gv('clock');const NEED=PARTY-gw('drum'),every=tw==='gold'?2:5-gw('coin');
   const m={level,plan:P,shop:P.shop,key,t:0,left:P.time,seats:Array(P.seats).fill(null),plates:Array(P.plates).fill(null),ovens:Array(key==='bread'?P.ovens:0).fill(null),sel:0,
     next:.5,came:0,served:0,lost:0,coins:0,chain:0,best:0,perfects:0,party:0,parties:0,thief:null,thiefIn:tw==='imp'?6:16+dice()*8,offer:null,gifted:false,cards:{},twist:tw,gear:G,stay:gw('cloud'),pardon:gw('clock')*2-(gw('clock')>0),helpIn:gv('helper'),need:NEED,dial:0,beat:0,pour:null,events:[],done:null,met:new Set(),chief:null};
   const say=(k,o)=>m.events.push({k,...o});
   function order(){
     const o={a:dice.int(0,2),b:null,list:[],x:0};
     if(key==='juice'){o.a=0;const f=dice.int(0,2);o.list=[f,dice()<P.mix?dice.int(0,2):f]}
     if(key==='flower'){o.a=0;const f=dice.int(0,2);o.list=sorted(dice()<P.mix?[f,dice.int(0,2),dice.int(0,2)]:[f,f,f]);o.b=dice.int(0,2)}
     if(key==='post')o.b=dice.int(0,2);
     if(key==='toy')o.b=dice.int(1,3);
     for(let i=0;i<P.xs;i++)if(dice()<.34+P.k*.025)o.x|=1<<i;
     return o
   }
   const ready=q=>key==='bread'||(key==='juice'?q.list.length===2&&!q.fill:key==='flower'?q.tied:q.b!=null);
   const match=(q,o)=>ready(q)&&q.a===o.a&&q.x===o.x&&(q.b??null)===(o.b??null)&&same(q.list,o.list);
   // Could this still become what is wanted?
   const toward=(q,o)=>{
     if(q.a!==o.a||q.x&~o.x)return false;
     if(key==='juice')return same(q.list,o.list.slice(0,q.list.length));
     if(key==='flower'){const left=o.list.slice();for(const f of q.list){const i=left.indexOf(f);if(i<0)return false;left.splice(i,1)}return q.b==null||q.b===o.b}
     if(key==='toy')return q.b==null||q.b===o.b;
     return true
   };
   const wants=()=>m.seats.flatMap((g,s)=>g&&!g.gone&&g.age>.5?g.orders.map(o=>({o,s,g})):[]).sort((a,b)=>a.g.wait-b.g.wait);
   m.match=match;m.ready=ready;m.wants=wants;
   m.dead=q=>!!q&&!wants().some(w=>toward(q,w.o));
   m.fits=q=>q&&wants().find(w=>match(q,w.o));
   const spare=()=>m.plates.findIndex(p=>!p);
   function put(q){const i=spare();if(i<0)return -1;m.plates[i]={a:0,b:null,list:[],x:0,q:0,born:m.t,...q};m.sel=i;return i}
   const good=(at,q)=>{q.q++;m.perfects++;m.chain++;m.best=Math.max(m.best,m.chain);say('perfect',{at,n:m.chain});if(m.chain%NEED===0&&!m.party)feast()};
   const feast=()=>{m.party=7*(1+gv('drum'));m.parties++;say('party',{})};
   const poor=()=>{if(m.pardon>0&&m.chain>1){m.pardon--;say('pardon',{});return}m.chain=0};
   const now=()=>m.plates[m.sel];
   function guest(){
     const free=m.seats.map((q,i)=>q||P.boss&&i===1&&!m.chief?-1:i).filter(i=>i>=0);if(!free.length)return;
     const seat=dice.pick(free),here=m.seats.filter(Boolean).map(g=>g.who),who=dice.pick(WHO.filter(w=>!here.includes(w)&&(!P.boss||w!==CHIEF[P.shop])));
     m.came++;const gold=(level>2||every<5)&&m.came%every===0,n=dice()<P.two?P.three&&dice()<P.three?3:2:1;
     m.seats[seat]={who,orders:Array.from({length:n},order),all:n,wait:1,age:0,gold,pay:0,gone:0};m.met.add(who+'-cheer');say('come',{seat,gold})
   }
   function chief(){
     const list=Array.from({length:P.chief},()=>{const o=order();if(P.xs)o.x|=1<<dice.int(0,P.xs-1);return o});
     m.chief=m.seats[1]={who:CHIEF[P.shop],orders:[list[0]],queue:list.slice(1),all:P.chief,wait:1,age:0,boss:true,pay:0,gone:0};m.met.add(CHIEF[P.shop]+'-cheer');say('chief',{seat:1})
   }
   function serve(i){
     const q=m.plates[i],w=m.fits(q);if(!w)return false;
     const g=w.g,seat=w.s;g.orders.splice(g.orders.indexOf(w.o),1);m.plates[i]=null;
     const n=(2.1+[0,1,2].filter(b=>q.x>>b&1).length*.55+(key==='flower'?.6:0))*(q.q?1.4:1)*(g.gold?2.4:1)*(g.boss?1.7:1)*(m.party?2:1)*(1+(up.recipe||0)*.12)*(1+skill[2]*.06)*(1+gv('coin'))*(1+.4*(m.cards.tip||0))*(m.cards.dice?2:1)*(1+Math.min(1,rise*.4))*(own?1.15:1)*(.5+level*.01),pay=Math.max(1,Math.round(n));
     m.coins+=pay;g.pay+=pay;g.wait=Math.min(1,g.wait+.35);m.met.add(name(q));say('serve',{i,seat,pay,q,perfect:q.q>0});
     if(g.boss&&g.queue.length){g.orders.push(g.queue.shift());g.wait=1;say('more',{seat})}
     if(!g.orders.length){g.gone=.01;g.happy=true;m.served++;say('happy',{seat,gold:g.gold,boss:g.boss});if(g.boss)close(true)}
     const k=m.plates.findIndex(p=>p&&!m.fits(p));if(k>=0)m.sel=k;else{const j=m.plates.findIndex(Boolean);if(j>=0)m.sel=j}
     return true
   }
   const name=q=>key==='bread'?'bread'+q.a+'-ok':key==='juice'?'cup'+q.list.join(''):key==='flower'?'flower'+q.list[0]:key==='post'?'parcel'+q.a:'toy'+q.a+'-'+q.b;
   // Every touch comes through here: a.. what it is made of, b.. the second
   // choice, x.. toppings, s.. the machine, p.. a plate, g.. a guest.
   m.tap=id=>{
     if(m.done)return null;const k=id[0],i=+id.slice(1),q=now();
     if(k==='t'){if(!m.thief)return null;const at=m.thief;m.thief=null;m.thiefIn=(tw==='imp'?7:20)+dice()*12*(tw==='imp'?.4:1);if(at.item){const j=spare();if(j>=0)m.plates[j]=at.item}m.coins+=3;say('shoo',{x:at.x});return 'ok'}
     if(k==='g'){const g=m.seats[i];if(!g||g.gone)return null;const j=m.plates.findIndex(p=>p&&g.orders.some(o=>match(p,o)));return j>=0?serve(j)&&'ok':(say('no',{id}),null)}
     if(k==='p'){
       const p=m.plates[i];if(!p)return null;if(serve(i))return 'ok';
       if(m.sel===i&&m.dead(p)){m.plates[i]=null;poor();say('toss',{i,q:p});const j=m.plates.findIndex(Boolean);if(j>=0)m.sel=j;return 'toss'}
       if(m.sel===i&&key==='flower'&&p.ring)return tie(p);
       m.sel=i;say('pick',{i});return 'ok'
     }
     if(k==='a'){
       if(key==='bread'){const o=m.ovens.findIndex(v=>!v);if(o<0){say('no',{id});return null}m.ovens[o]={a:i,t:0};say('bake',{o,a:i});return 'ok'}
       if(key==='flower'){
         let p=q&&!q.tied&&q.b==null&&q.list.length<3?q:null;if(!p){const j=m.plates.findIndex(v=>v&&!v.tied&&v.b==null&&v.list.length<3);if(j>=0)m.sel=j;else if(put({})<0){say('no',{id});return null}p=now()}
         p.list=sorted([...p.list,i]);say('stem',{i:m.sel,a:i});return 'ok'
       }
       if(put({a:i})<0){say('no',{id});return null}say('put',{i:m.sel,a:i});return 'ok'
     }
     if(k==='b'){
       if(!q){say('no',{id});return null}
       if(key==='flower'){if(q.list.length<3||q.b!=null){say('no',{id});return null}q.b=i;q.ring=.001;say('wrap',{i:m.sel,b:i});return 'ok'}
       if(key==='toy'){
         if(q.b!=null){say('no',{id});return null}
         const hit=Math.abs(m.swing())<.36*ease;if(q.wet!==i+1){q.wet=i+1;q.coat=0;q.fine=0}
         q.coat+=hit?1:.55;q.fine+=hit?1:0;say('paint',{i:m.sel,b:i+1,hit});if(q.coat>=1.99||q.coat>1.5&&q.fine){q.b=i+1;if(q.fine>1)good(m.sel,q);else poor();say('made',{i:m.sel})}else if(q.coat>=1.6){q.b=i+1;poor();say('made',{i:m.sel})}
         return 'ok'
       }
       return null
     }
     if(k==='x'){
       if(!q||!ready(q)||q.x>>i&1||i>=P.xs){say('no',{id});return null}
       q.x|=1<<i;say('top',{i:m.sel,x:i});return 'ok'
     }
     if(k==='s'){
       if(key==='bread'){
         const o=m.ovens[i];if(!o)return null;
         if(o.t>=1.3){m.ovens[i]=null;poor();say('burnt',{o:i});return 'toss'}
         if(o.t<.62){say('early',{o:i});return null}
         const j=put({a:o.a});if(j<0){say('no',{id});return null}m.ovens[i]=null;say('out',{o:i,i:j});if(o.t<=.62+.28*ease)good(j,now());else poor();return 'ok'
       }
       if(key==='flower'&&q?.ring)return tie(q);
       if(key==='post'){
         if(!q){say('no',{id});return null}if(m.press>0)return null;
         const f=m.dial%1;q.b=Math.floor(m.dial)%3;m.press=.32;say('stamp',{i:m.sel,b:q.b});if(wants().some(w=>toward(q,w.o)&&w.o.b===q.b)&&f>.12/ease&&f<1-.12/ease&&!q.again)good(m.sel,q);else if(!wants().some(w=>w.o.a===q.a&&w.o.b===q.b))poor();q.again=1;return 'ok'
       }
     }
     return null
   };
   function tie(q){const f=q.ring%1;q.tied=true;q.ring=0;say('tie',{i:m.sel});if(f>.76-.16*ease&&f<Math.min(.995,.76+.16*ease))good(m.sel,q);else poor();return 'ok'}
   // Juice runs as long as a fruit is held.
   m.hold=(i,on)=>{
     if(key!=='juice'||m.done)return;
     if(on){let q=now();if(!q||q.list.length>1){const j=m.plates.findIndex(v=>v&&v.list.length<2);if(j>=0)m.sel=j;else if(put({fill:0})<0){say('no',{id:'a'+i});return}q=now()}
       if(q.fill&&q.with!==i){say('no',{id:'a'+i});return}q.with=i;q.fill=q.fill||0;m.pour=q;say('pour',{i})}
     else if(m.pour){
       const q=m.pour,f=q.fill;m.pour=null;
       if(f<.8){say('early',{});return}
       q.fill=0;q.list.push(q.with);q.fine=(q.fine||0)+(f>1-.1*ease&&f<=1+.09*ease?1:0);say('level',{i:m.sel,fine:f>1-.1*ease});
       if(q.list.length===2){if(q.fine===2)good(m.sel,q);else poor()}
     }
   };
   m.swing=()=>Math.sin(m.beat*Math.PI);
   function close(won){
     if(m.done)return;for(const g of m.seats)if(g&&!g.gone){g.gone=.01;g.happy=won}
     m.done={won,coins:m.coins};say(won?'won':'closed',{})
   }
   m.step=dt=>{
     if(m.done){for(const g of m.seats)if(g){g.age+=dt;if(g.gone)g.gone+=dt}return}
     if(m.offer)return;
     if(!m.gifted&&level>3&&m.left<P.time*.55&&!m.pour){m.gifted=true;m.offer=dice.mix(Object.keys(BOONS).filter(k=>!(BOONS[k][3]&&dice()<.5))).slice(0,3);return}
     if(G.helper&&(m.helpIn-=dt)<=0){m.helpIn=gv('helper');for(let i=0;i<=gw('helper');i++)m.help()}
     m.t+=dt;m.left=Math.max(0,m.left-dt);const fast=m.party>0?1.6:1;
     if(m.party>0){m.party=Math.max(0,m.party-dt);if(!m.party)say('partyend',{})}
     m.ovens.forEach((o,i)=>{if(!o)return;const was=o.t;o.t+=dt/(3.6/P.speed)*(o.t<.62?fast:1);if(was<.62&&o.t>=.62)say('golden',{o:i});if(was<1.3&&o.t>=1.3)say('smoke',{o:i})});
     if(m.pour){const q=m.pour;q.fill+=dt*.88*P.speed;if(q.fill>1.2){q.fill=0;q.fine=-1;m.pour=null;poor();say('spill',{i:m.sel})}}
     m.dial=(m.dial+dt*(1.05+P.k*.035))%3;m.press=Math.max(0,(m.press||0)-dt);m.beat+=dt*(.82+P.k*.02);
     for(const q of m.plates)if(q?.ring){q.ring+=dt/1.35;if(q.ring>3.4)tie(q)}
     m.seats.forEach((g,i)=>{
       if(!g)return;g.age+=dt;
       if(g.gone){g.gone+=dt;if(g.gone>1.15)m.seats[i]=null;return}
       if(g.age>.8)g.wait-=dt/(P.patience*(g.boss?2.2:1+.45*(g.all-1))*(m.party?3:1));
       if(g.wait<=0&&m.stay>0){m.stay--;g.wait=.4;say('stay',{seat:i})}
       if(g.wait<=0){if(g.boss){close(false);return}g.gone=.01;m.lost++;say('leave',{seat:i})}
     });
     if(P.boss&&!m.chief&&m.t>5)chief();
     if((m.next-=dt)<=0&&m.left>7){guest();const rush=m.left<P.time*.42&&m.left>P.time*.18;if(rush&&!m.rush){m.rush=1;say('rush',{})}m.next=P.gap*(m.party?.55:rush?.7:1)*(P.boss?1.5:1)*(.8+dice()*.4)}
     // a naughty grump after a finished piece
     if(P.k>4&&!m.thief&&(m.thiefIn-=dt)<=0){const i=m.plates.findIndex(p=>p&&ready(p));if(i>=0){m.thief={t:0,i,x:-.12,item:null};say('thief',{})}else m.thiefIn=2}
     if(m.thief){const h=m.thief;h.t+=dt;h.x=h.t<2.6?-.12+h.t/2.6:1-(h.t-2.6)/1.1;if(h.t>2.6&&!h.item&&!h.took){h.took=1;h.item=m.plates[h.i];m.plates[h.i]=null;if(h.item)say('stolen',{i:h.i})}if(h.t>3.9){m.thief=null;m.thiefIn=(tw==='imp'?7:20)+dice()*12*(tw==='imp'?.4:1)}}
     if(!m.left){if(P.boss)close(false);else if(m.seats.every(g=>!g||g.gone)||(m.over=(m.over||0)+dt)>4)close(m.served>=P.goal)}
   };
   m.choose=i=>{
     const k=m.offer?.[i];if(!k)return;m.offer=null;m.cards[k]=1;let good=true;
     if(k==='hand')P.speed*=1.2;else if(k==='calm')P.patience*=1.25;else if(k==='time'){m.left+=10;P.time+=10}else if(k==='plate'){P.plates++;m.plates.push(null)}else if(k==='glass')ease*=1.35;else if(k==='party')feast();
     else if(k==='dice'){good=dice()<.5;if(!good)m.cards.dice=0}
     say('boon',{boon:k,good})
   };
   // The little helper does whatever is next, and does it well.
   m.help=()=>{
     if(m.done||m.pour)return;let a=m.advice();const q=now();
     if(a===''&&q){if(key==='flower'&&q.ring)q.ring=.76;else if(key==='post'){const w=wants().find(w=>toward(q,w.o));if(!w)return;m.dial=w.o.b+.5;m.press=0}else if(key==='toy')m.beat=Math.round(m.beat);else return;a=key==='toy'?'b'+((wants().find(w=>toward(q,w.o))?.o.b||1)-1):'s0'}
     if(!a)return;if(key==='juice'&&a[0]==='a'){m.hold(+a[1],true);if(m.pour){m.pour.fill=1;m.hold(+a[1],false)}}else m.tap(a);say('help',{id:a})
   };
   m.part=()=>P.boss?m.chief?Math.min(1,1-(m.chief.queue.length+m.chief.orders.length)/P.chief):.1:Math.min(1,m.served/P.goal);
   m.marks=()=>[1,+(m.perfects>=P.perfect),P.third==='all'?+!m.lost:P.third==='chain'?+(m.best>=P.chain):+(m.parties>0)];
   // What a sensible shopkeeper would touch next; lights the way on early days.
   m.advice=()=>{
     if(m.thief&&m.thief.x>.25)return 't0';
     for(let i=0;i<m.plates.length;i++)if(m.plates[i]&&m.fits(m.plates[i]))return 'p'+i;
     for(let i=0;i<m.ovens.length;i++)if(m.ovens[i]?.t>=1.3||m.ovens[i]?.t>=.68&&spare()>=0)return 's'+i;
     const open=wants();
     const claim=q=>{const i=open.findIndex(w=>toward(q,w.o));return i<0?null:open.splice(i,1)[0]};
     const jobs=m.plates.map((q,i)=>q&&{i,q,w:claim(q)}).filter(Boolean).sort((a,b)=>(b.i===m.sel)-(a.i===m.sel));
     for(const {i,q,w} of jobs){
       if(!w)continue;const o=w.o;let id=null;
       if(key==='juice'&&q.list.length<2)id='a'+o.list[q.list.length];
       else if(key==='flower'&&!q.tied){if(q.ring)id=q.ring%1>.64&&q.ring%1<.86?'s0':'';else if(q.list.length<3){const left=o.list.slice();for(const f of q.list)left.splice(left.indexOf(f),1);id='a'+left[0]}else id='b'+o.b}
       else if(key==='post'&&q.b!==o.b)id=Math.floor(m.dial)===o.b&&m.dial%1>.2&&m.dial%1<.74?'s0':'';
       else if(key==='toy'&&q.b==null)id=Math.abs(m.swing())<.26?'b'+(o.b-1):'';
       else for(let x=0;x<3;x++)if(o.x>>x&1&&!(q.x>>x&1)){id='x'+x;break}
       if(id==null)continue;if(i!==m.sel)return 'p'+i;return id
     }
     for(const o of m.ovens)if(o){const i=open.findIndex(w=>w.o.a===o.a);if(i>=0)open.splice(i,1)}
     if(open.length&&(key==='bread'?m.ovens.some(o=>!o):spare()>=0))return 'a'+(key==='juice'||key==='flower'?open[0].o.list[0]:open[0].o.a);
     if(spare()<0){const j=jobs.find(q=>!q.w);if(j&&(key!=='bread'||m.ovens.some(o=>o?.t>.6)||open.length))return 'p'+j.i}
     return null
   };
   return m
 }
 const sheets=level=>['pl-dream','pl-pals','pl-guests','pl-newbies','pl-fair','pl-snow','pl-kit','pl-mobs','pl-shop'+plan(level).shop];

 // ------------------------------------------------------------- the picture
 function create(host){
   const {pen,level,skill,first}=host,{toy,light,lit,round,text,lay,stamp}=pen;
   const up=Object.fromEntries(['sign','shelf','recipe'].map(k=>[k,host.up?.(k)||0])),S=SHOPS[plan(level).shop],key=S.key;
   const m=model(level,HavenPlay.dice(host.seed??level*61+17),skill,up,!!host.shops?.some(s=>s.id===S.id),host.opt),P=m.plan,fx=host.sparks(260);
   const TINT=[['#ffd9a0','#ff9d4a','#d9661e'],['#dccbff','#a583f4','#7a52d8'],['#c9f0bd','#7ccf74','#3f9a4c'],['#c4dfff','#6fa8f2','#3f73cf'],['#ffe9a0','#ffc33c','#de8a12']][P.shop];
   let t=0,L=null,over=null,msg=null,act={k:'idle',t:0},idle=0,tip=null,shown=0,rays=0,held=null,squash={},fly=[],shakeId={},topple={},hop=null;const later=[];
   const shout=(txt,color='#ff7a2e',line='#fff')=>msg={txt,t:0,color,line},FULL={bread:160,juice:176,flower:184,post:168,toy:168}[key];
   const TOP={bread:(q,i)=>'btop'+q.a+'-'+i,juice:(q,i)=>'jtop'+i,flower:(q,i)=>'ftop'+i,post:(q,i)=>'ptop'+i+'-'+q.a,toy:(q,i)=>'ttop'+i+'-'+q.a}[key];
   // One piece of ware, laid together from its parts.
   function ware(c,q,x,y,s,raw){
     const has=i=>q.x>>i&1,put=(n,o)=>toy(c,n,0,x,y,s,o);
     if(key==='bread'){put('bread'+q.a+'-'+(raw||'ok'));for(let i=0;i<3;i++)if(has(i))put(TOP(q,i))}
     if(key==='juice'){if(has(0))put('jtop0');if(q.list.length)put('cup'+q.list.join(''));else put('cup');
       if(q.fill>0){const a=pen.at('cup'+(q.list.length?q.list[0]+''+q.with:q.with)),k=s/a[8],lo=q.list.length?.36:.86,span=q.list.length?.36:.40,top=y-a[7]*k+a[4]*k*(lo-span*Math.min(1.05,q.fill));c.save();c.beginPath();c.rect(x-s/2,top,s,y+s/2-top);c.clip();put('cup'+(q.list.length?q.list[0]+''+q.with:q.with));c.restore()}
       if(has(1))put('jtop1');if(has(2))put('jtop2')}
     if(key==='flower'){
       const u=s/184,f=s*176/184;if(q.b!=null)put('wrapb'+q.b);
       [[-42,-34,-.28,.92],[42,-34,.28,.92],[0,-40,0,.95]].forEach(([dx,dy,r,k],i)=>{const v=q.list[[0,2,1][i]];if(v!=null)toy(c,'flower'+v,0,x+dx*u,y+dy*u,f*k,{rot:r})});
       if(has(1))put('ftop1');if(q.b!=null)put('wrapf'+q.b);if(has(0))put('ftop0');if(has(2))put('ftop2')
     }
     if(key==='post'){if(has(1))put('ptop1-'+q.a);put('parcel'+q.a);if(has(0))put('ptop0-'+q.a);if(q.b!=null)put('stamp'+q.b+'-'+q.a);if(has(2))put('ptop2-'+q.a)}
     if(key==='toy'){if(has(2))put('ttop2-'+q.a);const col=q.b??0;put('toy'+q.a+'-'+col);if(q.b==null&&q.coat>0){c.save();const a=pen.at('toy'+q.a+'-0'),k=s/a[8];c.beginPath();c.rect(x-s/2,y-a[7]*k,s,a[4]*k*Math.min(1,q.coat/1.6));c.clip();put('toy'+q.a+'-'+q.wet);c.restore()}if(has(0))put('ttop0-'+q.a);if(has(1))put('ttop1-'+q.a)}
   }
   const BOT={bread:.34,juice:.48,flower:.46,post:.34,toy:.46}[key],MID={bread:.05,juice:.165,flower:.0,post:.09,toy:.145}[key],FIT={bread:1,juice:.98,flower:.84,post:1,toy:.95}[key];
   const onPlate=(c,q,x,y,z,raw)=>ware(c,q,x,y+z*(.25-BOT*FIT),z*FIT,raw);
   // One cut-out, centred by its own edges.
   function mid(c,n,X,Y,s,o){const a=pen.at(n);if(!a)return;const k=s/Math.max(a[3],a[4]);toy(c,n,0,X+(a[6]-a[3]/2)*k,Y+(a[7]-a[4]/2)*k,a[8]*k,o)}
   function layout(w,h){
     if(L&&L.w===w&&L.h===h)return;const flat=w>h*1.05,b=[],n=P.plates;
     L={w,h,flat,cy:flat?h*.45:h*.425};
     L.s=flat?Math.min(136,h*.31):Math.min(172,h*.185);
     L.seat=i=>flat?w*(i+.32)/P.seats:w*(i+.5)/P.seats;
     const keys=[...(S.fruit||S.base).map((_,i)=>'a'+i),...(S.part||[]).map((_,i)=>'b'+i)],tops=Array.from({length:P.xs},(_,i)=>'x'+i);
     const grid=(list,x,y,W,H)=>list.forEach((id,i)=>{const g=8,q=Math.min(W/list.length,150),x0=x+(W-q*list.length)/2;b.push({id,x:x0+i*q+g/2,y,w:q-g,h:H})});
     if(flat){
       const X=w*.46,W=w*.53,bh=h*.15;L.plate=i=>[X+W*(i+.5)/n,L.cy+h*.062];L.ps=Math.min(100,W/n*.94,h*.24);grid(keys,X,h-2*bh-20,W,bh);grid(tops,X,h-bh-10,W,bh);
       L.work={x:w*(key==='post'?.13:.18),y:h*.79,s:Math.min(176,h*.39)};L.me={x:w*.405,y:h*.955}
     }else{
       const bh=Math.min(82,h*.092),y=h-2*bh-26;L.plate=i=>[w*.02+w*.74*(i+.5)/n,L.cy+h*.060];L.ps=Math.min(126,w*.74/n*.94,h*.145);grid(keys,6,y,w-12,bh);grid(tops,6,h-bh-13,w-12,bh);
       L.work={x:w*(key==='post'?.38:.5),s:Math.min(236,(y-L.cy-h*.15)*1.02)};L.work.y=y-L.work.s*.53;L.me={x:w*.875,y:L.cy+h*.158}
     }
     if(key==='bread'){const k=P.ovens,W=flat?w*.36:w*.96,x0=flat?w*.005:w*.02,s=Math.min(flat?h*.40:206,W/k*1.4);L.oven=i=>[x0+W*(i+.5)/k,flat?h*.80:h-2*Math.min(82,h*.092)-32-s*.47];L.os=s;m.ovens.forEach((_,i)=>{const [x,y]=L.oven(i);b.push({id:'s'+i,x:x-W/k/2+2,y:y-s*.42,w:W/k-4,h:s*.86,big:1})})}
     else if(key!=='juice')b.push({id:'s0',x:L.work.x-L.work.s*.62,y:L.work.y-L.work.s*.5,w:L.work.s*1.24,h:L.work.s,big:1});
     m.plates.forEach((_,i)=>{const [x,y]=L.plate(i);b.push({id:'p'+i,x:x-L.ps*.48,y:y-L.ps*.44,w:L.ps*.96,h:L.ps*.84,big:1})});
     L.keys=b
   }
   const spot=id=>{const q=L.keys.find(k=>k.id===id);return q?[q.x+q.w/2,q.y+q.h/2]:id[0]==='g'?[L.seat(+id.slice(1)),L.cy-L.s*.5]:[L.work.x,L.work.y]};
   const play=(k,sec=.9)=>act={k,t:0,sec};
   const bench=i=>key==='bread'?L.plate(i):[L.work.x,L.work.y];
   function heard(){
     for(const e of m.events){
       const k=e.k,at=e.i!=null&&L?bench(e.i):null;
       if(k==='come'){host.sound('chirp');if(e.gold)fx.burst(L.seat(e.seat),L.cy-L.s*.6,12,{kind:'star',color:'#ffd84a',r:8,speed:150})}
       else if(k==='chief'){host.sound('roll');host.shake(10);host.flash(.4);shout('대장 손님!','#e0559a')}
       else if(k==='more'){host.sound('page');fx.say(L.seat(e.seat),L.cy-L.s*1.2,'하나 더!',24,'#e0559a','#fff')}
       else if(k==='bake'){host.sound('knock');play('cook')}else if(k==='golden'){host.sound('title');const [x,y]=L.oven(e.o);fx.ring(x,y,L.os*.42,'#ffd84a');fx.burst(x,y-L.os*.3,7,{kind:'star',color:'#ffe14a',r:7,speed:120,up:60})}
       else if(k==='smoke'){host.sound('sweep');const [x,y]=L.oven(e.o);for(let i=0;i<12;i++)fx.add({x:x+(Math.random()-.5)*50,y:y-20,vx:(Math.random()-.5)*30,vy:-60-Math.random()*50,life:1.3,r:16,color:'#7a7488'})}
       else if(k==='out'){host.sound('pop');play('cook',.5);const [x,y]=L.oven(e.o),[a,b]=L.plate(e.i);fly.push({q:{...m.plates[e.i],x:0},x,y,a,b,t:0,s:L.ps,to:e.i})}
       else if(k==='burnt'){host.sound('invalid');host.shake(5)}
       else if(k==='early'){host.sound('invalid');shakeId[e.o!=null?'s'+e.o:'work']=.35;const [x,y]=e.o!=null?L.oven(e.o):[L.work.x,L.work.y];fx.say(x,y-40,'조금 더!',22,'#ff8f3a','#fff')}
       else if(k==='perfect'){const yes=()=>{const [x,y]=bench(e.at);host.sound('star');host.sound('pop',Math.min(8,e.n));host.hold(.05);host.punch(.02+Math.min(.03,e.n*.004));host.buzz(18);fx.impact(x,y,L.ps*.62,{color:'#ffc63e',n:1.2});fx.rays(x,y,L.ps*(1.2+Math.min(.8,e.n*.12)),'#fff0a0',.8);fx.ring(x,y,L.ps*.8,'#fff3a0');fx.burst(x,y-10,16,{kind:'star',color:['#ffe14a','#fff','#ff9ac0'],r:9,speed:230,up:90});fx.say(x,y-L.ps*.55,e.n>1?'완벽! ×'+e.n:'완벽!',26+Math.min(14,e.n*2),'#ffe14a','#b0531a');squash[e.at]=1};if(key==='bread')later.push([.34,yes]);else yes()}   // bread first has to land
       else if(k==='stem'){host.sound('snip');fx.sweep(at[0],at[1],L.work.s*.24,-.6,1,'#eaffd0');play('cook',.5);fx.burst(...at,6,{color:['#8fd46a','#fff'],r:5,speed:110})}
       else if(k==='put'){host.sound('knock');play('cook',.5);squash[e.i]=1}
       else if(k==='wrap'){host.sound('page');play('cook');fx.ring(...at,L.work.s*.4,['#ff9cc4','#9adcff','#ffe14a'][e.b])}
       else if(k==='tie'){host.sound('gift');host.buzz(10);fx.impact(...at,L.work.s*.24,{color:'#ff8fc0',n:.7});play('cook',.6);fx.burst(...at,12,{color:['#ff9cc4','#ffe14a','#fff'],r:6,speed:190,up:60})}
       else if(k==='pour'){host.sound('splash');play('cook',9)}
       else if(k==='level'){host.sound('water');act.sec=0;if(e.fine)fx.burst(L.work.x,L.work.y,8,{color:['#fff','#c9a6ff','#ffb36b'],r:5,speed:150,up:80})}
       else if(k==='spill'){host.sound('splash');host.sound('invalid');act.sec=0;host.shake(6);fx.burst(L.work.x,L.work.y,26,{color:['#a583f4','#ff9d4a','#ff6a8a'],r:8,speed:240,up:140});fx.say(L.work.x,L.work.y-60,'앗, 넘쳤다!',24,'#7a52d8','#fff')}
       else if(k==='stamp'){host.sound('mallet');host.kick(0,8);host.hold(.04);host.buzz(26);fx.impact(at[0],at[1]+10,L.work.s*.34,{color:'#6fa8f2',floor:at[1]+L.work.s*.3,dust:'#ffffff'});play('smash',.7);fx.burst(at[0],at[1]+20,10,{color:['#fff','#9ad0ff'],r:6,speed:190})}
       else if(k==='paint'){host.sound(e.hit?'brush':'sweep');play('cook',.5);fx.burst(...at,e.hit?16:7,{color:[['#f0525f','#ff9aa0'],['#3f8cf0','#9ad0ff'],['#ffc92e','#fff0a0']][e.b-1],r:7,speed:e.hit?220:120});if(e.hit){host.kick((Math.random()-.5)*6,2);host.buzz(16);fx.impact(...at,L.work.s*.34,{color:['#f0525f','#3f8cf0','#ffc92e'][e.b-1],chunk:[['#f0525f','#ff9aa0'],['#3f8cf0','#9ad0ff'],['#ffc92e','#fff0a0']][e.b-1],floor:at[1]+L.work.s*.35,n:1.2})}}
       else if(k==='made'){squash[e.i]=1;host.sound('build');host.punch(.015);host.buzz(12);const [x,y]=L.plate(e.i);fx.impact(x,y,L.ps*.42,{color:'#ffc63e',n:.7,dust:'#ffffff',floor:y+L.ps*.2})}
       else if(k==='top'){host.sound('pop');host.buzz(8);play('cook',.5);squash[e.i]=1;const [x,y]=spot('x'+e.x),[a,b]=L.plate(e.i);fx.add({kind:'wave',x:a,y:b,r:L.ps*.6,life:.3,color:'#ffb6d2'});fx.dust(a,b+L.ps*.16,L.ps*.4,'#ffffff',4);for(let i=0;i<8;i++){const u=i/8;fx.add({kind:'star',x:x+(a-x)*u,y:y+(b-y)*u-Math.sin(u*3.14)*30,vx:0,vy:20,life:.3+u*.4,r:6,color:'#ffe9a0'})}fx.burst(a,b,8,{color:['#fff','#ffb6d2','#ffe14a'],r:5,speed:150,up:60})}
       else if(k==='pick'){host.sound('tap');host.buzz(5)}
       else if(k==='no'){host.sound('invalid');shakeId[e.id]=.35}
       else if(k==='toss'){host.sound('sweep');const [x,y]=L.plate(e.i);fly.push({q:e.q,x,y,a:L.w*1.1,b:y-130,t:0,s:L.ps,spin:1})}
       else if(k==='serve'){host.sound('swish');play('give',.7);const [x,y]=L.plate(e.i),X=L.seat(e.seat),Y=L.cy-L.s*.42;fly.push({q:e.q,x,y,a:X,b:Y,t:0,s:L.ps,end:()=>{host.sound('sale');host.sound('collect');host.kick(0,-3);host.punch(.018);host.buzz(20);fx.impact(X,Y-6,L.s*.36,{color:'#ff8fc0',n:.9});for(let i=0;i<Math.min(8,2+e.pay/3);i++)fx.fly(X+(Math.random()-.5)*46,Y-30-Math.random()*20,[L.w*.5,30],{pic:'coin',r:11,up:26+Math.random()*30,life:.42,wait:.16+i*.05,tail:'#ffe27a',end:i%2?null:()=>host.sound('pop',Math.min(8,2+i))});fx.burst(X,Y-20,8+Math.min(14,e.pay),{kind:'pic',s:'coin',r:12,speed:230,up:170,g:560});fx.burst(X,Y-30,6,{kind:'heart',color:'#ff7fa0',r:10,speed:120,up:90,g:20});fx.say(X,Y-L.s*.75,'+'+e.pay,28+Math.min(16,e.pay),'#ffe14a','#a8541a')}})}
       else if(k==='happy'&&e.gold){host.flash(.25);host.sound('cheer')}
       else if(k==='leave'){host.sound('lose');fx.say(L.seat(e.seat),L.cy-L.s,'다음에…',22,'#5a6a94','#fff')}
       else if(k==='rush'){host.sound('clock');shout('손님이 몰려와요!','#ff5f8a')}
       else if(k==='party'){host.sound('power');host.sound('curtain');host.punch(.07);host.buzz(60);fx.rays(L.w/2,L.h*.32,Math.max(L.w,L.h)*.5,'#ffe27a',1.8);host.shake(8);host.flash(.55);host.hold(.2);shout('잔치다!','#ffb52e');play('cheer',2);for(let i=0;i<64;i++)fx.add({kind:'paper',x:Math.random()*L.w,y:-20-Math.random()*180,vy:180+Math.random()*130,vx:(Math.random()-.5)*60,life:2.4,r:9,spin:5,color:['#ff9cc0','#ffd84a','#8fe08a','#9ad0ff','#c9a6ff'][i%5]})}
       else if(k==='partyend')host.sound('settle');
       else if(k==='boon'){if(!e.good){host.sound('invalid');shout('꽝!','#8a5ad8')}else if(e.boon!=='party'){host.sound('power');host.flash(.3);shout(BOONS[e.boon][0]+'!','#ff8f3a');fx.burst(L.w/2,L.h*.3,26,{kind:'star',color:['#ffe14a','#ff9ac0','#fff'],r:9,speed:260,up:100})}}
       else if(k==='stay'){host.sound('hello');fx.say(L.seat(e.seat),L.cy-L.s,'조금만 더!',22,'#5a7ad8','#fff')}
       else if(k==='pardon'){host.sound('twinkle');fx.say(L.w/2,L.cy-20,'괜찮아요!',26,'#ffe14a','#b0531a')}
       else if(k==='help'){host.sound('chirp');const [x,y]=spot(e.id);hop={x,y,t:0};fx.burst(x,y,14,{kind:'star',color:['#ffe14a','#fff','#9ae08a'],r:8,speed:170,up:70})}
       else if(k==='thief'){host.sound('trumpet');shout('장난꾸러기를 톡!','#5a7ad8')}else if(k==='stolen'){host.sound('invalid');host.shake(5)}
       else if(k==='shoo'){host.sound('jump');host.sound('bonus');host.hold(.05);host.punch(.025);host.buzz(24);fx.impact(L.w*(.1+.8*e.x),L.cy+30,58,{color:'#6fc0ff',way:-.9});const x=L.w*(.1+.8*e.x),y=L.cy+30;fx.burst(x,y,18,{colors:0,color:['#fff','#9ad0ff','#ffe14a'],r:8,speed:260,up:120});fly.push({imp:1,x,y,a:x+140,b:-120,t:0,s:110,spin:1});fx.say(x,y-60,'훠이! +3',24,'#5a7ad8','#fff')}
       else if(k==='won'){host.sound('cheer');host.flash(.5);play('cheer',9);for(let i=0;i<4;i++)fx.burst(L.w*(.2+i*.2),L.h*.3,16,{kind:'star',color:['#ffe14a','#ff9ac0','#fff'],r:9,speed:300,up:120})}
     }
     m.events.length=0
   }
   function tick(dt,_,w,h){
     if(m.offer&&!host.busy){host.pick(m.offer.map(k=>({name:BOONS[k][0],line:BOONS[k][1],pic:BOONS[k][2],rare:!!BOONS[k][3]})),i=>{m.choose(i);L=null},'가게에 온 선물!')}
     t+=dt;layout(w,h);m.step(dt);heard();idle+=dt;fx.tick(dt);act.t+=dt;if(act.t>(act.sec??1e9))act={k:'idle',t:0};
     if(msg&&(msg.t+=dt)>1.6)msg=null;shown+=(m.coins-shown)*Math.min(1,dt*8);rays+=((m.party>0?1:0)-rays)*Math.min(1,dt*4);
     for(const k in squash)squash[k]=Math.max(0,squash[k]-dt*1.7);for(const k in shakeId)shakeId[k]=Math.max(0,shakeId[k]-dt);
     if(hop&&(hop.t+=dt*1.1)>=1)hop=null;
     for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();
     for(const f of fly)f.t+=dt*(f.spin?1.2:2.8);for(let i=fly.length-1;i>=0;i--)if(fly[i].t>=1){if(fly[i].to!=null)squash[fly[i].to]=1;fly[i].end?.();fly.splice(i,1)}
     tip=(P.k<4||idle>4.5||first)&&!m.done?m.advice():null;
     if(m.done&&!over)over=m.done.won?{won:true,marks:m.marks(),coins:m.coins,met:[...m.met],title:P.boss?'최고의 가게!':'장사 잘했다!',wait:1900}:{won:false,met:[...m.met],title:P.boss?'대장 손님이 갔어요':'조금만 더!',part:m.part(),line:P.boss?'':'손님 '+m.served+' / '+P.goal+'명',pic:'dream-hurt',wait:900}
   }
   function hit(x,y){
     if(!L)return null;
     if(m.thief){const X=L.w*(.1+.8*m.thief.x),Y=L.cy+30;if(Math.hypot(x-X,y-Y)<72)return 't0'}
     const q=L.keys.find(b=>!b.big&&x>=b.x-4&&x<=b.x+b.w+4&&y>=b.y-5&&y<=b.y+b.h+5)||L.keys.find(b=>b.big&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
     if(q)return q.id;
     for(let i=0;i<P.seats;i++)if(m.seats[i]&&Math.abs(x-L.seat(i))<L.w/P.seats/2&&y<L.cy+8&&y>L.cy-L.s*1.9)return 'g'+i;
     return null
   }
   function down(x,y){const id=hit(x,y);if(!id)return;idle=0;squash['k'+id]=1;if(key==='juice'&&id[0]==='a'){held=+id.slice(1);m.hold(held,true)}else m.tap(id)}
   const up_=()=>{if(held!=null){m.hold(held,false);held=null}};

   // How a thing that was touched still wobbles.
   const jig=(id,amp)=>squash[id]?pen.jelly((1-squash[id])/1.7,amp):0;
   const KEY={a:i=>S.fruit?S.fruit[i]:S.base[i],x:i=>null};
   function button(c,q){
     const id=q.id,k=id[0],i=+id.slice(1),sq=squash['k'+id]||0,press=Math.max(0,sq*2-1),j=jig('k'+id,.13),on=tip===id,sh=shakeId[id]>0?Math.sin(t*70)*5:0,x=q.x+sh,y=q.y+press*5+(on?Math.sin(t*9)*2:0),r=Math.min(22,q.h*.3);
     const [hi,body,lo]=k==='x'?['#fffdf4','#ffe9c4','#dcb27a']:k==='b'?[['#ffd3e2','#ff9cc0','#cf5a86'],['#cfeaff','#8cc8f8','#4a86c4'],['#fff2b0','#ffd84a','#cf9a1e']][key==='toy'?i:i]:TINT;
     if(on)lit(c,()=>light(c,x+q.w/2,y+q.h/2,q.w*.95,'255,230,110',.75+.25*Math.sin(t*9)));
     const at=q.w+'x'+q.h,W=q.w,H=q.h,mx=x+W/2,my=y+H/2;
     lay(c,stamp('foot'+lo+at,W+2,H+2,c=>{round(c,-W/2,-H/2,W,H,r);c.fillStyle=lo;c.fill()}),mx,my+6-press*4,1+j,1);
     lay(c,stamp('key'+body+at+on,W+8,H+8,c=>{c.translate(-W/2,-H/2);round(c,0,0,W,H,r);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,hi);g.addColorStop(1,body);c.fillStyle=g;c.fill();c.lineWidth=on?4:2.5;c.strokeStyle=on?'#ff8f3a':'#ffffffd8';c.stroke();round(c,6,4,W-12,H*.26,r*.6);c.fillStyle='#ffffff5a';c.fill()}),mx,my,1+j,1-j);
     const X=x+q.w/2,Y=y+q.h/2,s=Math.min(q.w,q.h*1.05),b=1-j*.8+(on?.05*Math.sin(t*9):0);
     if(k==='a'){const n=KEY.a(i),z={bread:.94,juice:.84,flower:.98,post:.88,toy:.92}[key];mid(c,n,X,Y,s*z*b)}
     else if(k==='b'){if(key==='flower'){const z=s*1.18*b;toy(c,'wrapb'+i,0,X,Y-z*.07,z);toy(c,'wrapf'+i,0,X,Y-z*.07,z)}else{c.save();c.translate(X,Y);c.scale(b,b);const col=['#f0525f','#3f8cf0','#ffc92e'][i],z=s*.27;c.fillStyle='#fff';c.beginPath();c.arc(0,2,z+4,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.moveTo(0,-z*1.25);c.bezierCurveTo(z*1.5,z*.1,z*.9,z*1.15,0,z*1.15);c.bezierCurveTo(-z*.9,z*1.15,-z*1.5,z*.1,0,-z*1.25);c.fill();c.fillStyle='#ffffffb0';c.beginPath();c.ellipse(-z*.34,z*.28,z*.17,z*.32,.35,0,TAU);c.fill();c.restore()}}
     else if(key==='post'&&i===1)ware(c,{a:0,b:null,list:[],x:2},X,Y-s*.06,s*.86*b);
     else top(c,i,X,Y,s*b)
   }
   // A topping on its button: cut out of its big photo, centred.
   function top(c,i,X,Y,s){const n={bread:'btop'+(i===1?1:0)+'-'+i,juice:'jtop'+i,flower:'ftop'+i,post:'ptop'+i+'-'+(i===0?0:1),toy:'ttop'+i+'-0'}[key],a=pen.at(n);if(!a)return;const k=Math.min(s*.92/Math.max(a[3],a[4]*1.05),1.9);toy(c,n,0,X+(a[6]-a[3]/2)*k,Y+(a[7]-a[4]/2)*k,a[8]*k)}
   function bubble(c,g,i){
     const n=g.orders.length,z=(L.flat?70:Math.min(86,L.w/P.seats*(n>2?.44:n>1?.62:.84)))*(g.boss?1.16:1)*(L.flat?n>2?.68:n>1?.86:1:1),bw=n*z*.92+14,bh=z*.98+16,X=L.flat?L.seat(i)+L.s*(g.boss?.46:.33)+bw/2:cl(L.seat(i),bw/2+5,L.w-bw/2-5),Y=L.flat?Math.max(54,L.cy-L.s*.62-bh/2)+Math.sin(t*2.6+i)*2:L.cy-L.s*.80-bh+Math.sin(t*2.6+i)*2.5,low=g.wait<.32,q=pen.pop(cl((g.age-.6)*3.4,0,1));if(q<=0)return;
     c.save();c.translate(X,Y+bh);c.scale(q,q);c.translate(-X,-Y-bh);if(low)c.translate(Math.sin(t*38)*1.6,0);
     lay(c,stamp('say'+!!g.gold+bw.toFixed(1)+'x'+bh.toFixed(1),bw+28,bh+28,c=>{c.shadowColor='#4a2a1240';c.shadowBlur=18;c.shadowOffsetY=6;round(c,-bw/2,-bh/2,bw,bh,20);c.fillStyle=g.gold?'#fff6cf':'#fff';c.fill()}),X,Y+bh/2);c.fillStyle=g.gold?'#fff6cf':'#fff';c.beginPath();const tx=cl(L.seat(i),X-bw/2+22,X+bw/2-22);if(L.flat){c.moveTo(X-bw/2+2,Y+bh*.45);c.lineTo(X-bw/2+2,Y+bh*.45+17);c.lineTo(X-bw/2-11,Y+bh*.45+13)}else{c.moveTo(tx-9,Y+bh-2);c.lineTo(tx+9,Y+bh-2);c.lineTo(tx,Y+bh+12)}c.fill();
     if(low||g.gold||g.boss){c.lineWidth=3.5;c.strokeStyle=low?'#ff6a7f':g.boss?'#ff8fc4':'#ffcf3c';round(c,X-bw/2,Y,bw,bh,20);c.stroke()}
     g.orders.forEach((o,j)=>ware(c,o,X+(j-(n-1)/2)*z*.92,Y+(bh-9)/2+2-z*MID,z*(key==='flower'?1.0:1.14)));
     const W=bw-20;round(c,X-W/2,Y+bh-13,W,7,4);c.fillStyle='#eadfca';c.fill();round(c,X-W/2,Y+bh-13,Math.max(7,W*cl(g.wait,0,1)),7,4);c.fillStyle=low?'#ff5f7a':g.wait<.62?'#ffb52e':'#6cc644';c.fill();
     if(g.boss){for(let j=0;j<g.all;j++){const d=j<g.all-g.orders.length-g.queue.length;pen.star(c,X+(j-(g.all-1)/2)*17,Y-9,8,d?'#ffd84a':'#fff',d?'#e08a12':'#caa9c4')}}
     c.restore()
   }
   function person(c,g,i){
     const s=L.s*(g.boss?1.42:1)*1.12,come=cl(g.age/.8,0,1),out=g.gone?cl((g.gone-(g.happy?.55:0))/.6,0,1):0,side=i<P.seats/2?-1:1,x=L.seat(i)+side*(1-come)*L.w*.4+side*out*L.w*.45,y=L.cy+16;
     let n=g.who+'-idle',f=t*6+i;if(come<1){n=g.who+'-se';f=g.age*13}else if(g.gone){if(g.happy&&g.gone<.75){n=g.who+'-cheer';f=g.gone*13}else{n=g.who+'-se';f=g.gone*13}}else if(m.party>0){n=g.who+'-cheer';f=t*10+i*2}else if(g.wait<.32){n=g.who+'-grr';f=t*7}
     const hop=g.gone&&g.happy?Math.abs(Math.sin(g.gone*9))*16:0,flip=come<1?side>0:g.gone&&(!g.happy||g.gone>=.75)?side<0:false;
     if(g.gold||g.boss)lit(c,()=>light(c,x,y-s*.42,s*.62,g.boss?'255,170,220':'255,224,90',.55+.15*Math.sin(t*4)));
     const j=come<1||g.gone?Math.sin(t*24)*.05:Math.sin(t*3+i*2)*.014+pen.jelly(g.age-.8,-.16);
     toy(c,n,f,x,y-hop,s,{flip,sx:1-j,sy:1+j});if(g.boss)toy(c,'crown',0,x,y-hop-s*.70+Math.sin(t*6)*1.5,s*.36,{rot:Math.sin(t*3)*.06})
   }
   function gauge(c,x,y,r,k){
     // needle over a rainbow of not yet, now, too late
     c.lineCap='butt';const A=-Math.PI*1.12,B=Math.PI*.12,at=v=>A+(B-A)*cl(v/1.3,0,1);
     c.lineWidth=r*.44+5;c.strokeStyle='#fff';c.beginPath();c.arc(x,y,r,A-.09,B+.09);c.stroke();c.lineWidth=r*.44;
     for(const [a,b,col] of[[0,.62,'#ffd9a0'],[.62,.9,'#6fd04a'],[.9,1.3,'#ff7a6a']]){c.strokeStyle=col;c.beginPath();c.arc(x,y,r,at(a),at(b));c.stroke()}
     const a=at(k);c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#7a3f1a';c.beginPath();c.moveTo(r*1.24,0);c.lineTo(0,-4.5);c.lineTo(0,4.5);c.fill();c.beginPath();c.arc(0,0,6.5,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,0,2.6,0,TAU);c.fill();c.restore()
   }
   function oven(c,o,i){
     const [x,y]=L.oven(i),s=L.os,on=!!o,ripe=on&&o.t>=.62&&o.t<=.9,burn=on&&o.t>.9,sh=shakeId['s'+i]>0?Math.sin(t*70)*4:burn?Math.sin(t*44)*1.6:0,b=on?1+Math.sin(t*9)*.012:1;
     pen.shade(c,x,y+s*.44,s*.34,s*.07,.22);if(ripe||tip==='s'+i)lit(c,()=>light(c,x,y,s*.62,'255,226,110',.8));
     toy(c,'station0-'+(on?1:0),0,x+sh,y,s,{sx:b,sy:2-b});
     if(on){const raw=o.t<.62?'raw':o.t<1.3?'ok':'burn';c.save();c.globalAlpha=.98;ware(c,{a:o.a,x:0,list:[]},x+sh,y+s*.105,s*.40*(1+Math.min(.62,o.t)*.18),raw);c.restore();gauge(c,x+sh,y-s*.36,s*.135,o.t);if(ripe){const j=Math.abs(Math.sin(t*8))*9;text(c,'톡!',x,y-s*.60-j,Math.min(26,s*.15),'#53b63a','#fff',.26)}}
     else if(tip?.[0]==='a')text(c,'+',x+sh,y+s*.10,s*.17,'#ffffff90',null)
   }
   function work(c){
     const {x,y,s}=L.work,q=m.plates[m.sel],sh=shakeId.work>0?Math.sin(t*70)*4:0;
     if(key==='bread'){m.ovens.forEach((o,i)=>oven(c,o,i));return}
     // a round mat, so the piece in hand stands out
     c.fillStyle='#ffffff5e';c.beginPath();c.ellipse(x,y+s*.36,s*.62,s*.17,0,0,TAU);c.fill();
     if(key==='juice'){
       const on=!!m.pour;toy(c,'station1-'+(on?1:0),0,x-s*.0+sh+(on?Math.sin(t*50)*1.4:0),y-s*.06,s*1.16);
       if(q){const X=x+sh,Y=y+s*.18;ware(c,q,X,Y,s*.72);
         if(on){const col=['#9a6af0','#ff9d2e','#ff5f7a'][q.with];c.strokeStyle=col;c.lineWidth=s*.045+Math.sin(t*40)*1.4;c.lineCap='round';c.beginPath();c.moveTo(X,Y-s*.24);c.lineTo(X,Y+s*(q.list.length?.0:.14)-q.fill*s*.13);c.stroke();if(Math.random()<.4)fx.burst(X,Y+s*.02,1,{color:col,r:3.4,speed:80,up:60})}
         if(q.list.length<2){const lx=X+s*.30,lh=s*.46,ly=Y+s*.22,f=q.fill||0;round(c,lx-9,ly-lh-4,22,lh+8,11);c.fillStyle='#fff';c.fill();round(c,lx-5,ly-lh,14,lh,7);c.fillStyle='#e9e2f4';c.fill();c.fillStyle='#6fd04a';c.fillRect(lx-5,ly-lh*1.09/1.2,14,lh*.19/1.2);if(f>0){round(c,lx-5,ly-lh*Math.min(1,f/1.2),14,lh*Math.min(1,f/1.2),7);c.fillStyle=['#9a6af0','#ff9d2e','#ff5f7a'][q.with];c.globalAlpha=.82;c.fill();c.globalAlpha=1}
           if(!on&&P.k<4)text(c,q.fill?'이어서!':'꾹 눌러요',X,Y-s*.62,Math.min(22,s*.1),'#7a52d8','#fff',.26)}}
       return
     }
     if(key==='flower'){
       toy(c,'station2-'+(q?.ring?1:0),0,x+sh,y+s*.06,s*1.2);if(q){const b=1+jig(m.sel,.18);ware(c,q,x,y+s*.02,s*.80*b)}
       if(q?.ring){const f=q.ring%1,z=s*(.62-.42*f),ok=f>.6&&f<.92;c.lineWidth=7;c.strokeStyle='#fff';c.beginPath();c.arc(x,y+s*.08,s*.27,0,TAU);c.stroke();c.lineWidth=4;c.strokeStyle='#6fd04a';c.stroke();c.lineWidth=7;c.strokeStyle=ok?'#6fd04a':'#ff8fb5';c.beginPath();c.arc(x,y+s*.08,z,0,TAU);c.stroke();text(c,ok?'지금!':'묶기',x,y-s*.44,Math.min(27,s*.13),ok?'#53b63a':'#e0559a','#fff',.26)}
       return
     }
     if(key==='post'){
       const down=m.press>0?1:0;if(q){const b=1+jig(m.sel,.16);ware(c,q,x+sh,y+s*.24,s*.62*b)}toy(c,'station3-'+down,0,x+sh,y-s*.06+down*s*.05,s*1.12);
       if(q&&down)ware(c,q,x+sh,y+s*.24,s*.62);
       // the stamps go round; the one on top is next
       const X=x+s*.60,Y=y-s*.10,r=s*.20;c.fillStyle='#fff';c.beginPath();c.arc(X,Y,r*1.62,0,TAU);c.fill();c.fillStyle='#dcebff';c.beginPath();c.arc(X,Y,r*1.48,0,TAU);c.fill();c.fillStyle='#ffe58a';c.beginPath();c.moveTo(X,Y);c.arc(X,Y,r*1.48,-Math.PI/2-.62,-Math.PI/2+.62);c.fill();
       for(let i=0;i<3;i++){const d=i-m.dial+.5,a=-Math.PI/2+d*TAU/3,near=Math.floor(m.dial)===i,z=(near?1.5:1)*r*1.0,n='stamp'+i+'-1',v=pen.at(n),k=z/v[3];toy(c,n,0,X+Math.cos(a)*r*.86+(v[6]-v[3]/2)*k,Y+Math.sin(a)*r*.86+(v[7]-v[4]/2)*k,v[8]*k,{alpha:near?1:.6})}
       c.fillStyle='#ff6a7f';c.beginPath();c.moveTo(X-9,Y-r*1.86);c.lineTo(X+9,Y-r*1.86);c.lineTo(X,Y-r*1.4);c.fill();return
     }
     toy(c,'station4-'+(act.k==='cook'?1:0),0,x-s*.42+sh,y+s*.02,s*.98);if(q){const b=1+jig(m.sel,.18);ware(c,q,x+s*.30,y+s*.05,s*.86*b)}
     if(q&&q.b==null){const W=s*.94,X=x+s*.06,Y=y-s*.50,k=m.swing(),ok=Math.abs(k)<.36;round(c,X-W/2-5,Y-5,W+10,28,14);c.fillStyle='#fff';c.fill();round(c,X-W/2,Y,W,18,9);c.fillStyle='#f4dfb4';c.fill();round(c,X-W*.18,Y,W*.36,18,7);c.fillStyle='#6fd04a';c.fill();c.save();c.translate(X+k*W*.46,Y+9);c.fillStyle='#7a3f1a';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.fillStyle=ok?'#ffe14a':'#fff';c.beginPath();c.arc(0,0,8.5,0,TAU);c.fill();c.restore();for(let i=0;i<2;i++)pen.star(c,X+(i-.5)*22,Y+38,8,(q.coat||0)>i*.9+.1?'#ffd84a':'#fff',(q.coat||0)>i*.9+.1?'#e08a12':'#cbb08a')}
   }
   function draw(c,w,h){
     layout(w,h);const wall=pen.picture('art/pl-shop'+P.shop+'.webp?v=toy1');
     // The room, its floor and the counter stand still: painted once.
     const ch=L.flat?h*.145:h*.125,room=host.layer('room',w+'|'+h+'|'+!!wall,c=>{
       c.fillStyle=TINT[0];c.fillRect(0,0,w,h);
       if(wall){const H=Math.max(L.cy*1.16,w*wall.height/wall.width),W=H*wall.width/wall.height;c.drawImage(wall,w/2-W/2,L.cy*1.07-H,W,H)}
       const g0=c.createLinearGradient(0,0,0,L.cy);g0.addColorStop(0,'rgba(255,255,255,0)');g0.addColorStop(1,'rgba(255,250,235,.26)');c.fillStyle=g0;c.fillRect(0,0,w,L.cy+20);
       lit(c,()=>{for(let i=0;i<3;i++)light(c,w*(.17+i*.33),h*.02,Math.min(w,h)*.42,'255,226,150',.34)});
       // the kitchen floor, then the counter
       const TS=Math.max(38,w/10);let gf=c.createLinearGradient(0,L.cy+ch,0,h);gf.addColorStop(0,TINT[0]);gf.addColorStop(1,'#fffaf0');c.fillStyle=gf;c.fillRect(0,L.cy,w,h-L.cy);c.fillStyle=TINT[1]+'2e';for(let y=0,j=0;L.cy+ch+y<h;y+=TS*.62,j++)for(let i=j%2;i*TS<w;i+=2)c.fillRect(i*TS,L.cy+ch+y,TS,TS*.62);
       let g=c.createLinearGradient(0,L.cy,0,L.cy+ch);g.addColorStop(0,'#fff6e2');g.addColorStop(1,'#f6d3a0');c.fillStyle='#b9762f44';c.fillRect(0,L.cy+ch,w,10);c.fillStyle=g;c.fillRect(0,L.cy,w,ch);c.fillStyle='#fff';c.fillRect(0,L.cy,w,5);c.fillStyle=TINT[1];c.fillRect(0,L.cy+ch-9,w,9);
       for(let i=0;i<Math.ceil(w/40);i++){c.fillStyle=i%2?'#fff':TINT[1];c.beginPath();c.moveTo(i*40,L.cy+ch);c.lineTo(i*40+40,L.cy+ch);c.arc(i*40+20,L.cy+ch,20,0,Math.PI);c.fill()}
       return !!wall
     });
     c.drawImage(room,0,0,w,h);
     if(rays>.02){c.save();c.globalAlpha=rays*.42;c.translate(w/2,L.cy);c.rotate(t*.35);for(let i=0;i<16;i++){c.fillStyle=['#ffe14a','#ff8fb5','#8fe0ff','#b7f08a'][i%4];c.beginPath();c.moveTo(0,0);c.arc(0,0,Math.hypot(w,h),i*TAU/16,(i+.55)*TAU/16);c.fill()}c.restore()}
     // bunting
     for(let i=0;i<12;i++){const x=w*(i+.5)/12,y=(L.flat?52:106)+Math.sin((i+.5)/12*Math.PI)*22+Math.sin(t*3+i)*2,z=Math.min(17,w/30);c.fillStyle=['#ff7fa0','#ffd23c','#7fd6ff','#9be05f','#c29bff'][i%5];c.beginPath();c.moveTo(x-z,y);c.lineTo(x+z,y);c.lineTo(x,y+z*1.7);c.fill()}
     m.seats.forEach((g,i)=>{if(g&&!g.boss)person(c,g,i)});m.seats.forEach((g,i)=>{if(g?.boss)person(c,g,i)});
     // the counter once more, over the feet of the guests
     {const z=room.width/w,y=Math.floor(L.cy*z),H=(rays>.02?h:L.cy+ch+44)*z-y|0;c.drawImage(room,0,y,room.width,H,0,y/z,w,H/z)}
     m.seats.forEach((g,i)=>{if(g&&!g.gone&&!g.boss)bubble(c,g,i)});m.seats.forEach((g,i)=>{if(g&&!g.gone&&g.boss)bubble(c,g,i)});
     // plates on the counter
     m.plates.forEach((q,i)=>{
       const [x,y]=L.plate(i),z=L.ps,sel=i===m.sel&&q,fit=q&&!fly.some(f=>f.to===i)&&m.fits(q),b=1+jig(i,.2)+(fit?Math.sin(t*8)*.035:0);
       c.fillStyle='#a9713a40';c.beginPath();c.ellipse(x,y+z*.27,z*.44,z*.15,0,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(x,y+z*.22,z*.44,z*.155,0,0,TAU);c.fill();c.lineWidth=3;c.strokeStyle=sel?'#ff8f3a':TINT[1]+'90';c.beginPath();c.ellipse(x,y+z*.22,z*.36,z*.115,0,0,TAU);c.stroke();
       if(fit||tip==='p'+i)lit(c,()=>light(c,x,y,z*.62,'255,232,120',.8+.2*Math.sin(t*8)));
       if(q&&!fly.some(f=>f.to===i)){onPlate(c,q,x,y-(fit?Math.abs(Math.sin(t*6))*5:0),z*b);
         if(fit){const X=x+z*.32,Y=y-z*.24;c.fillStyle='#fff';c.beginPath();c.arc(X,Y,15,0,TAU);c.fill();c.fillStyle='#6cc644';c.beginPath();c.arc(X,Y,12,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3.6;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(X-5,Y);c.lineTo(X-1,Y+4.4);c.lineTo(X+6,Y-4.4);c.stroke()}
         else if(sel&&m.dead(q)&&m.seats.some(g=>g&&!g.gone&&g.age>.6)){const X=x+z*.32,Y=y-z*.24;c.fillStyle='#fff';c.beginPath();c.arc(X,Y,14,0,TAU);c.fill();c.fillStyle='#f0606a';c.beginPath();c.arc(X,Y,11,0,TAU);c.fill();text(c,'×',X,Y+1,19,'#fff',null)}}
     });
     work(c);
     const a=act.k,f=a==='idle'?t*7:a==='cook'?act.t*13:a==='give'?act.t*10:a==='smash'?act.t*15:act.t*11,z=L.flat?120:Math.min(158,h*.178),lx=L.me.x,ly=L.me.y;
     pen.shade(c,lx,ly,z*.2,z*.06,.22);toy(c,'dream-'+(m.done?.won||m.party>0&&a==='idle'?'cheer':a),m.done?.won||m.party>0&&a==='idle'?t*11:f,lx,ly,z,{flip:a!=='idle'});
     for(const q of L.keys)if(!q.big)button(c,q);
     if(m.thief){const q=m.thief,X=w*(.1+.8*q.x),Y=L.cy+44-Math.abs(Math.sin(t*11))*14;pen.shade(c,X,L.cy+46,22,7,.22);if(q.item)ware(c,q.item,X,Y-64,62);toy(c,'imp',t*11,X,Y,104,{flip:q.t>2.6});c.strokeStyle='#ff5f7a';c.lineWidth=4;c.beginPath();c.arc(X,Y-34,40+Math.sin(t*9)*5,0,TAU);c.stroke()}
     for(const q of fly){const k=q.t,X=q.x+(q.a-q.x)*k,Y=q.y+(q.b-q.y)*k-Math.sin(k*Math.PI)*70,z=q.s*(q.end?1-.45*k:1);c.save();c.translate(X,Y);if(q.spin)c.rotate(k*9);if(q.imp)toy(c,'imp',4,0,30,q.s*(1-k*.4));else ware(c,q.q,0,0,z);c.restore();if(!q.spin&&Math.random()<.5)fx.add({kind:'star',x:X,y:Y,life:.4,r:6,color:'#ffe9a0'})}
     // The little helper hops over to whatever it is doing.
     if(hop){const k=hop.t,X=hop.x+(L.me.x-46-hop.x)*(k<.5?0:(k-.5)*2),Y=hop.y+(L.me.y-hop.y)*(k<.5?0:(k-.5)*2)-Math.abs(Math.sin(k*Math.PI*3))*26;pen.shade(c,X,Y+8,16,5,.18);toy(c,'chick-work',t*12,X,Y+8,74)}
     else if(m.gear.helper){const X=L.me.x-46,Y=L.me.y+4;pen.shade(c,X,Y,15,4,.2);toy(c,'chick-idle',t*6,X,Y,66)}
     fx.draw(c);
     if(tip&&(P.k<3||idle>4.5)){const [x,y]=spot(tip),j=Math.abs(Math.sin(t*5))*10;hand(c,x+14,y+18+j)}
     if(msg){const k=msg.t,s=pen.pop(Math.min(1,k*4)),a=k>1.2?1-(k-1.2)/.4:1;c.save();c.globalAlpha=Math.max(0,a);c.translate(w*(L.flat?.5:.40),L.cy+h*.062);c.scale(s,s);text(c,msg.txt,0,0,Math.min(40,w*.088),msg.color,msg.line,.24);c.restore()}
   }
   // A little glove that shows where to touch.
   function hand(c,x,y){c.save();c.translate(x,y);c.rotate(-.35);c.fillStyle='#fff';c.strokeStyle='#7a4318';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(-6,0);c.arc(0,-1,6,Math.PI,0);c.lineTo(6,16);c.quadraticCurveTo(20,14,20,24);c.lineTo(18,38);c.quadraticCurveTo(16,46,6,46);c.lineTo(-4,46);c.quadraticCurveTo(-10,44,-14,34);c.lineTo(-20,24);c.quadraticCurveTo(-18,17,-11,22);c.lineTo(-6,27);c.closePath();c.fill();c.stroke();c.restore()}
   if(P.k===1)shout(['빵이 노릇할 때 톡!','꾹 눌러 채워요!','꽃 셋, 포장, 리본!','도장을 딱 맞춰 쾅!','박자에 맞춰 쓱쓱!'][P.shop],'#ff7a2e');else if(!P.boss)shout('손님 '+P.goal+'명!');
   return {model:m,tick,draw,down,up:up_,cancel:up_,get over(){return over},hit,spot:id=>L&&spot(id),
     hud:()=>'<span class="plClock'+(m.left<10?' low':'')+'"><i style="width:'+Math.round(100*m.left/P.time)+'%"></i><b>'+Math.ceil(m.left)+'</b></span>'+(P.boss?'':'<span>'+pen.chip('heart',1.4)+'<b>'+m.served+'/'+P.goal+'</b></span>')+'<span>'+pen.chip('star',1.4)+'<b>'+m.perfects+'</b></span><span class="plCoin"><img src="art/coin.svg" alt="">'+Math.round(shown)+'</span>'}
 }
 return Object.freeze({PARTY,SHOPS,plan,goals,sheets,model,create})
})();
