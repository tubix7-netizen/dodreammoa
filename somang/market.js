// The open market shares its materials, residents and plot IDs with the village.
// A shop stores finished goods. Raw material harvest clocks remain independent.
(() => {
 'use strict';
 const GOODS={
   bakery:{n:'딸기빵',art:'goods0',cost:{wheat:5,water:2,fruit:1},price:7},
   juice:{n:'포도 주스',art:'goods3',cost:{fruit:6,water:3},price:8},
   florist:{n:'햇살 꽃다발',art:'goods1',cost:{flower:6,water:2,wood:2},price:9},
   post:{n:'날개 편지',art:'goods2',cost:{wood:5,flower:3,water:2},price:9},
   carousel:{n:'목마 이용권',art:'goods5',cost:{wood:5,stone:4,flower:3},price:11},
   observatory:{n:'별사탕',art:'goods4',cost:{fruit:5,wheat:4,water:3},price:11}
 };
 const PLANS=[
   ['deco4','풍선 길',2,24,'장터에 풍선을 달아요. 인기 상품의 웃돈이 3에서 6으로 올라요.'],
   ['festival0','열기구 배달',5,55,'마을에 열기구가 떠요. 주문마다 금화 8개를 더 받아요.'],
   ['deco6','나눔 샘',9,90,'단골이 물을 길어 줘요. 상품을 만들 때 물이 들지 않아요.'],
   ['festival1','별빛 축제',14,140,'가게마다 별빛을 밝히고 상품을 한 번에 한 개씩 더 만들어요.']
 ];
 const ORDERS=[
   ['guide0','몽실','첫 손님 도시락','멀리서 온 친구가 빈손으로 돌아가지 않게 챙겨 줄래?'],
   ['guide1','나루','강 건너 소풍','강바람 맞으며 나누고 싶어. 작은 배에 실어 줘!'],
   ['guide2','토리','정원 음악회','오늘 첫 공연이야. 떨고 있는 친구들을 응원해 줘!'],
   ['guide3','루미','밤길 마중','별이 뜨면 길손들을 만나러 가. 깜짝 선물을 준비해 볼까?'],
   ['guide0','몽실','감사 잔치','마을을 가꾼 이웃들에게 고맙다고 전하고 싶어.'],
   ['guide1','나루','바닷길 꾸러미','다음 포구에도 우리 마을의 마음을 전해 볼래?']
 ];
 const isShop=id=>Object.hasOwn(GOODS,id);
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const $=id=>document.getElementById(id);
 function create({S,PLACES,garden,img,art,save,sheet,render,toast,stars,pay,canPay,
   costChips,placeOf,resName,resGem,buildMenu,goWork,lacking,placeSheet,refreshFestival,visitShop,made,collected}){
   const {BUILD,RES,FOLK}=HavenData;
   const m=S.market={coins:0,day:0,orders:0,sales:0,stock:{},keep:{},bulk:{},bought:0,plans:[],order:null,...S.market};
   // The first village retains its original fields and old saves. Each other
   // village owns one shelf. Currency, sales, expansion plans and the daily
   // purchase limit belong to the player travelling between the villages.
   const page=()=>globalThis.TownPlan?.page??0;
   function shelf(){
     const id=page();
     if(!id)return m;
     const shelves=m.shelves??={};
     return shelves[id]??={stock:{},keep:{},bulk:{},order:null}
   }
   if(m.order&&m.order.customer==null)m.order.customer=m.orders%ORDERS.length;
   const shops=()=>Object.keys(GOODS).filter(k=>placeOf(k)!==-1);
   const count=id=>shelf().stock[id]||0;
   const coin=n=>img('coin','mkCoin')+n;
   const hot=()=>{const ids=shops();return ids[m.day%ids.length]};
   // Boosts bought in 마을 키우기 (upgrades.js).
   const up=key=>globalThis.HavenUpgrades?.level(S,key)||0;
   const price=id=>Math.round((GOODS[id].price+(hot()===id?(m.plans[0]?6:3):0))*(1+garden.bonus(placeOf(id))/100)*(1+.2*up('recipe')));
   const salePrice=id=>(shelf().bulk[id]?Math.round(price(id)*.76):price(id))+(S.festival?.lamp===4?2:0);
   const batch=id=>1+(S.places[placeOf(id)]?.lv||1)+Number(!!m.plans[3])+up('shelf');
   function cost(id){
     const bill={...GOODS[id].cost};
     if(m.plans[2])delete bill.water;
     return bill;
   }
   // A request remains exactly as quoted until delivery, even after a shop
   // moves or another shop opens. Later orders rotate among the open shops.
   function request(){
     if(shelf().order)return shelf().order;
     const ids=shops();
     if(!ids.length)return null;
     const n=m.orders,items={},size=Math.min(ids.length,1+Math.min(2,n%4));
     let reward=4;
     for(let k=0;k<size;k++){
       const id=ids[(n+k)%ids.length],qty=k===0?2:1+((n+k)%2);
       items[id]=qty;reward+=(GOODS[id].price+4)*qty;
     }
     shelf().order={items,reward,customer:n%ORDERS.length};
     save();
     return shelf().order;
   }
   const ready=o=>o&&Object.keys(o.items).every(k=>count(k)>=o.items[k]);
   const value=o=>o.reward+(m.plans[1]?8:0)+(S.festival?.lamp===6?10:0);
   const icon=(id,c='')=>img(GOODS[id].art,c,GOODS[id].n);
   let focus='',tab='shops',message='',fromOrder=false;
   function open(next='shops',note=''){
     tab=next;message=note;
     const ids=shops(),o=request(),pick=hot();
     if(!ids.includes(focus))focus=pick;
     const titles=[['shops','가게'],['orders','주문'+(ready(o)?' •':'')],['plans','마을 사업']];
     const grow='<button class="mkOrderLink" data-act="grow">'+img('deco4')+'가게 키우기와 퍼즐 도우미 ›</button>';
     const tabs=titles.map(([k,n])=>'<button data-mk="tab" data-key="'+k+'" aria-pressed="'+(k===tab)+'">'+n+'</button>').join('');
     const banner='<div class="mkHead"><b id="sheetTitle">소망 장터</b><strong>'+coin(m.coins)+'</strong><em>★ '+stars()+'</em></div>';
     const body=tab==='plans'?plans():!ids.length?empty():tab==='orders'?orders(o):store(ids,pick);
     sheet('<section class="market" data-market-town="'+page()+'">'+banner+'<nav>'+tabs+'</nav>'+(message?'<div class="mkNote" role="status">'+message+'</div>':'')+(ids.length?grow:'')+body+'<button class="moonLink" data-fair="moon">'+img('festival2')+'달빛 야시장 열기 ›</button></section>');
   }
   function empty(){
     const waiting=S.folk[0].st!=='home';
     return '<div class="mkEmpty">'+img('shop0')+'<b>첫 가게를 열어 봐요!</b><p>'+
       (waiting?'우물을 파고 토실이를 맞이하면 딸기 빵집을 지을 수 있어요.':'토실이가 앞치마를 둘렀어요. 딸기 빵집을 지어 첫 손님을 맞아요.')+
       '</p><small>퍼즐에서 모은 밀로 빵을 만들고 이웃에게 팔거나 주문을 배달해요.</small></div>'+
       (waiting?'<button class="big green" data-act="close">마을로</button>':'<button class="big green" data-mk="build">가게 지으러 가기</button>');
   }
   function openShop(id,order=false){
     if(!isShop(id)||placeOf(id)<0)return;
     focus=id;fromOrder=order;open();
   }
   function store(ids,pick){
     const id=focus,i=placeOf(id),b=BUILD[id],g=GOODS[id],p=S.places[i],c=cost(id),lack=lacking(c);
     const tabs=ids.map(k=>'<button data-mk="shop" data-key="'+k+'" aria-pressed="'+(id===k)+'" aria-label="'+BUILD[k].name+'">'+icon(k)+'<b>'+count(k)+'</b>'+(pick===k?'<i>★</i>':'')+'</button>').join('');
     const mode=shelf().keep[id]?'hold':shelf().bulk[id]?'bulk':'each';
     const policy=[['each','낱개 판매'],['bulk','묶음 할인'],['hold','보관']].map(([k,label])=>
       '<button data-mk="mode" data-key="'+k+'" aria-pressed="'+(mode===k)+'">'+label+'</button>').join('');
     const help={each:'손님 한 명에게 한 개씩 제값에 팔아요.',bulk:'개당 가격을 낮춰 두 개까지 한꺼번에 팔아요.',hold:'주문용으로 남겨 둬요. 이웃에게 팔지 않아요.'};
     const order=shelf().order?.items[id]||0;
     return '<div class="mkStrip">'+tabs+'</div>'+
       '<div class="mkScene">'+img(b.art[p.lv-1],'stall')+'<div><small>'+FOLK[b.by].name+'의 '+b.name+' · '+p.lv+'단계</small><b>'+g.n+' <strong>'+count(id)+'개</strong></b><span>개당 '+coin(salePrice(id))+(pick===id?' · 인기 상품':'')+'</span></div></div>'+
       '<button class="mkNear" data-mk="place">'+garden.describe(i)+' ›</button>'+
       '<div class="mkRecipe"><b>한 번에 '+batch(id)+'개 만들기</b>'+costChips(c)+
       (lack?'<button class="big green" data-mk="work">'+img(resGem(lack))+resName(lack)+' 모으러 가기</button>':
         '<button class="big green" data-mk="make">'+icon(id)+g.n+' 만들기</button>')+
       '</div><div class="mkSwitch">'+policy+'</div><p class="mkModeHint">'+help[mode]+'</p>'+
       (order||fromOrder?'<button class="mkOrderLink" data-mk="tab" data-key="orders">'+img('goods2')+(order?'주문에 '+g.n+' '+order+'개가 필요해요':'주문으로 돌아가기')+' ›</button>':'')+
       '<p class="mkFoot">퍼즐에서 재료 24개를 모으거나 도전에 성공하면 가게마다 손님이 한 명씩 다녀가고 인기 상품이 바뀌어요.</p>';
   }
   function orders(o){
     const [face,who,title,ask]=ORDERS[o.customer??m.orders%ORDERS.length];
     const lines=Object.entries(o.items).map(([id,n])=>'<button data-mk="orderShop" data-key="'+id+'">'+icon(id)+'<span>'+GOODS[id].n+'<small>'+BUILD[id].name+'</small></span><b class="'+(count(id)>=n?'enough':'')+'">'+count(id)+' / '+n+'</b> ›</button>').join('');
     return '<div class="mkLetter">'+img(face)+'<div><b>'+who+'의 '+title+'</b><p>'+ask+'</p></div></div>'+
       '<section class="mkItems">'+lines+'</section><p class="mkFoot">상품을 누르면 가게로 가요. 재고와 주문은 마을마다 따로 보관해요.</p>'+
       '<button class="big green" data-mk="deliver"'+(ready(o)?'':' disabled')+'>배달하기 · '+coin(value(o))+'</button>'+
       '<p class="mkFoot">지금까지 배달 '+m.orders+'건 · 가게 판매 '+m.sales+'개</p>';
   }
   function plans(){
     const rows=PLANS.map(([pic,n,star,c,line],i)=>{
       const done=m.plans[i];
       return '<div class="mkPlan">'+img(pic)+'<div><b>'+n+'</b><small>'+line+'</small></div>'+
         (done?'<strong>완성 ✓</strong>':'<button data-mk="plan" data-i="'+i+'"'+(stars()<star||m.coins<c?' disabled':'')+'><span>★ '+star+'</span><span>'+coin(c)+'</span></button>')+'</div>';
     }).join('');
     return '<p class="mkFoot">모든 마을에 함께 적용되는 사업이에요. 필요한 별을 모으면 금화만 써요.</p>'+
       rows+'<button class="mkOrderLink" data-act="journey">★ 퍼즐에 도전해 별 모으기 ›</button>'+
       '<h3>재료 한 묶음 · 금화 16개로 6개씩</h3><p class="mkFoot">남은 묶음 '+(2-m.bought)+' / 2 · 퍼즐에서 재료 24개를 모으거나 도전에 성공하면 새로 들어와요.</p><div class="mkBuy">'+RES.map(r=>'<button data-mk="buy" data-key="'+r.id+'"'+(m.coins<16||m.bought>=2?' disabled':'')+'>'+img(r.gem)+r.name+'<small>현재 '+S.res[r.id]+'</small></button>').join('')+'</div>';
   }
   function commit(note){
     const y=$('sheet').querySelector('.sheetBody')?.scrollTop||0;
     save();render();open(tab,note);
     const body=$('sheet').querySelector('.sheetBody');
     if(body&&y>0)body.scrollTop=y;
   }
   $('sheet').addEventListener('click',e=>{
     const el=e.target.closest('[data-mk]');
     if(!el||el.disabled||!el.isConnected)return;
     const panel=el.closest?.('[data-market-town]');
     if(panel&&panel.dataset.marketTown!==String(page()))return;
     const {mk,key}=el.dataset,i=+el.dataset.i;
     if(mk==='tab'){fromOrder=false;return open(key)}
     if(mk==='build')return buildMenu();
     if(mk==='shop'||mk==='orderShop')return openShop(key,mk==='orderShop');
     if(mk==='plan'){
       const [,title,n,c]=PLANS[i];
       if(m.plans[i]||stars()<n||m.coins<c)return;
       m.coins-=c;m.plans[i]=true;
       return commit(title+' 완성! 마을에 새 풍경이 생겼어요.');
     }
     if(mk==='buy'&&RES.some(r=>r.id===key)&&m.coins>=16&&m.bought<2){
       m.coins-=16;m.bought++;S.res[key]+=6;
       return commit(resName(key)+' 6개를 샀어요.');
     }
     if(mk==='deliver'){
       const o=request();if(!ready(o))return;
       for(const [id,n] of Object.entries(o.items))shelf().stock[id]-=n;
       const earned=value(o);m.coins+=earned;m.orders++;shelf().order=null;
       return commit('무사히 도착했어요! 금화 +'+earned+' · 다음 편지가 왔어요.');
     }
     if(!isShop(focus)||placeOf(focus)<0)return;
     if(mk==='place')return placeSheet(placeOf(focus));
     if(mk==='work')return goWork(lacking(cost(focus)));
     if(mk==='mode'){
       shelf().keep[focus]=key==='hold';shelf().bulk[focus]=key==='bulk';
       return commit('');
     }
     if(mk==='make'){
       const c=cost(focus);if(!canPay(c))return;
       pay(c);shelf().stock[focus]=count(focus)+batch(focus);made?.();
       return commit(GOODS[focus].n+' '+batch(focus)+'개 완성! '+(ready(shelf().order)?'주문을 배달할 수 있어요.':shelf().keep[focus]?'창고에 넣었어요.':'가게에 진열했어요.'));
     }
   });
   function sell(id){
     if(!count(id)||shelf().keep[id]||placeOf(id)<0)return 0;
     const units=Math.min(count(id),shelf().bulk[id]?2:1);
     const n=salePrice(id)*units;m.coins+=n;m.sales+=units;shelf().stock[id]-=units;
     return n;
   }
   // A sale made while Dream is in the village waits in the shop's till
   // until Dream walks past the counter or taps the coins.
   const till=()=>shelf().till??={};
   function earn(id){
     const n=sell(id);
     if(n){m.coins-=n;till()[id]=(till()[id]||0)+n}
     return n;
   }
   function collect(id){
     const n=till()[id]||0;
     if(!n)return 0;
     till()[id]=0;m.coins+=n;save();paint();
     collected?.(id,placeOf(id),n);
     return n;
   }
   function near(x,y){
     for(const id of shops()){
       if(!till()[id])continue;
       const pl=PLACES[placeOf(id)];
       if(Math.hypot((pl.x-x)*2,pl.y+2-y)<(pl.big?7:5))return collect(id);
     }
     return 0;
   }
   function tills(){
     const host=$('visits');if(!host)return;
     for(const el of host.querySelectorAll('.mkTill'))if(!till()[el.dataset.key]||placeOf(el.dataset.key)<0)el.remove();
     for(const id of shops()){
       const n=till()[id];if(!n)continue;
       let el=host.querySelector('.mkTill[data-key="'+id+'"]');
       if(!el){
         el=document.createElement('button');el.type='button';el.className='mkTill';el.dataset.key=id;
         el.onclick=e=>{e.stopPropagation();const i=placeOf(id);if(i<0)return;visitShop?.(i,()=>collect(id))||collect(id)};
         host.append(el);
       }
       const pl=PLACES[placeOf(id)];
       el.style.left=pl.x+'%';el.style.top=pl.y+'%';el.style.zIndex=Math.round(pl.y*10)+6;
       el.innerHTML=img('coin','mkCoin')+'<b>'+n+'</b>';
       el.setAttribute('aria-label',BUILD[id].name+' 금고 · 금화 '+n+'개 거두기');
       el.classList.toggle('heavy',n>=40);
     }
   }
   function newDay(){
     const earned=shops().reduce((n,id)=>n+sell(id),0);
     m.day++;m.bought=0;
     const issued=epoch;
     if(earned)setTimeout(()=>{if(issued===epoch&&!$('village').hidden)toast('일하는 사이 이웃들이 다녀갔어요 · 금화 +'+earned)},450);
   }
   function button(p){
     if(!isShop(p.b))return '';
     return '<button class="mkOrderLink" data-mk="shop" data-key="'+p.b+'">'+icon(p.b)+GOODS[p.b].n+' 만들기 · 재고 '+count(p.b)+'개 ›</button>';
   }
   function tag(p){
     if(!isShop(p.b))return '';
     const n=count(p.b);
     return '<span class="mkStock'+(shelf().keep[p.b]?' kept':'')+'">'+icon(p.b)+(n||'+')+'</span>';
   }
   function paint(){
     tills();
     const order=page()?m.shelves?.[page()]?.order:m.order;
     $('marketCount').textContent=ready(order)?'배달 가능!':'금화 '+m.coins;
     $('map').classList.toggle('starlit',!!m.plans[3]);
     PLANS.forEach(([pic],i)=>{
       if(!m.plans[i])return;
       let el=$('mkArt'+i);
       if(!el){
         el=document.createElement('img');el.id='mkArt'+i;el.alt='';el.src=art(pic);
         $('visits').append(el);
       }
       const [x,y]=[[42.7,61],[70,24],[57.5,67.6],[22,25]][i];
       const at=globalThis.TownPlan?.at?.(x,y)??{x,y};
       el.style.left=at.x+'%';el.style.top=at.y+'%';
       el.style.zIndex=i%2?525:Math.round(at.y*10)-2;
     });
   }

   // Borrow a neighbour at the exact point on their stroll, then retrace
   // their steps after the sale. Both crossings use Dream's bridge map.
   function routeToShop(k,pl){
     const walker=document.querySelector('.walker[data-i="'+k+'"]');
     const map=$('map');
     const from=walker?{x:100*walker.offsetLeft/map.offsetWidth,y:100*walker.offsetTop/map.offsetHeight}:TownPlan.start;
     const points=HavenHero.route(from,{x:pl.x,y:pl.y+2.6},S.level);
     if(!points.length)return null;
     const path=[{...points[0],at:0}];
     for(const {x,y} of points.slice(1)){
       const a=path[path.length-1],step=Math.hypot((x-a.x)*2,y-a.y);
       if(step>.02)path.push({x,y,at:a.at+step});
     }
     walker?.classList.add('shopping');
     const length=path[path.length-1].at;
     return u=>{
       const d=u*length;
       for(let i=1;i<path.length;i++){
         const a=path[i-1],b=path[i];
         if(d<=b.at){
           const f=(d-a.at)/(b.at-a.at);
           return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
         }
       }
       return path[path.length-1];
     };
   }
   // Several neighbours can shop at once once the shop has a brighter
   // sign. Each borrows a different neighbour and heads to a shop that
   // still has goods nobody else is already walking over to buy.
   let visits=[],clock=0,cursor=0,epoch=0;
   const maxVisits=()=>1+up('sign');
   const every=()=>(m.sales?3800:600)/(1+.5*up('sign'));
   function finish(v){
     if(!v)return;
     v.node.remove();visits=visits.filter(x=>x!==v);
     if(!visits.some(x=>x.k===v.k))document.querySelector('.walker[data-i="'+v.k+'"]')?.classList.remove('shopping');
   }
   function finishAll(){for(const v of [...visits])finish(v);document.querySelectorAll('.walker.shopping').forEach(w=>w.classList.remove('shopping'))}
   function beforeTravel(){
     // No stock is reserved before service. A paid sale has already been
     // persisted. Dismissing the visitor must never debit or refund twice.
     finishAll();epoch++;clock=cursor=tick.last=0;
     focus=message='';tab='shops';fromOrder=false;
   }
   const walking=id=>visits.filter(v=>v.id===id&&!v.paid).length;
   function begin(){
     const ids=shops().filter(k=>count(k)>walking(k)&&!shelf().keep[k]);
     if(!ids.length){clock=0;return}
     const id=ids[cursor++%ids.length],i=placeOf(id),pl=PLACES[i];
     const busy=new Set(visits.map(v=>v.k));
     const pool=FOLK.map((_,k)=>k).filter(k=>S.folk[k].st==='home'&&BUILD[id].by!==k&&k!==S.friends?.with&&!busy.has(k));
     if(!pool.length&&visits.length)return;
     const k=pool.length?pool[cursor%pool.length]:(S.friends?.with===4?5:4),f=FOLK[k];
     const route=routeToShop(k,pl);
     if(!route)return;
     const node=document.createElement('i');
     node.className='mkVisitor'+(f.sheet==='guests'?' guest':'');
     node.innerHTML='<i class="sprite" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i><span>'+icon(id)+'</span>';
     $('visits').append(node);
     visits.push({id,i,node,t:0,k,paid:0,route,face:1,where:page(),lot:S.places[i]});
   }
   function step(v,dt){
     const {id,i,node,k}=v;
     if(v.where!==page()||S.places[i]!==v.lot||placeOf(id)!==i||(!v.paid&&(shelf().keep[id]||!count(id))))return finish(v);
     document.querySelector('.walker[data-i="'+k+'"]')?.classList.add('shopping');
     v.t+=dt;
     const u=calm.matches?1:Math.max(0,Math.min(1,v.t/3100,(8000-v.t)/2900));
     const {x,y}=v.route(u);
     if(v.x!=null&&Math.abs(v.x-x)>.01)v.face=v.x>x?-1:1;
     v.x=x;
     node.style.cssText='left:'+x+'%;top:'+y+'%;z-index:'+Math.round(y*10+3)+';--dir:'+v.face;
     if(v.t>=5100&&v.paid&&!v.returning){
       v.returning=true;
       node.classList.remove('atCounter');
       node.querySelector('span').innerHTML=icon(id);
     }
     if(v.t>=3100&&!v.paid){
       v.paid=earn(id);
       if(!v.paid)return finish(v);
       save();paint();refreshFestival?.();
       const badge=document.querySelector('.lot[data-i="'+i+'"] .mkStock');
       if(badge)badge.outerHTML=tag(S.places[i]);
       node.querySelector('span').innerHTML=coin('+'+v.paid);
       node.classList.add('served','atCounter');
       if(visits.length<2)toast((S.folk[k].st==='home'?FOLK[k].name:'나그네')+' · “'+['기다리던 맛이에요!','한 모금에 기운이 나요!','우리 집이 환해지겠어요!','소중한 마음을 담을게요!','한 바퀴 더 탈래요!','별이 입안에서 반짝여요!'][['bakery','juice','florist','post','carousel','observatory'].indexOf(id)]+'”  금고에 금화 +'+v.paid,2300);
     }
     if(v.t>=8000)finish(v);
   }
   function tick(){
     const now=performance.now(),dt=Math.min(500,now-(tick.last||now));
     tick.last=now;
     if(document.hidden||$('village').hidden||$('sheet').open)return;
     if(visits.length<maxVisits()){
       if((clock+=dt)>=(visits.length?every()*.6:every())){clock=0;begin()}
     }
     for(const v of [...visits])step(v,dt);
   }
   setInterval(tick,150);
   const inTills=()=>Object.values(till()).reduce((a,b)=>a+(b||0),0);
   return {open,openShop,tag,button,newDay,render:paint,isShop,beforeTravel,near,collect,inTills};
 }
 globalThis.HavenMarket={create};
})();
