// 소망별 축제. Only the active lamp changes payouts. All missions are
// cumulative so that exploring before opening the invitation counts too.
(() => {
 'use strict';
 const lamps=[
   ['첫 번째 초대장','guide0','몽실','식탁에 빈자리가 하나 있어. 누가 와도 반갑게 맞아 주자!','민들레','deco2','퍼즐에서 24개 이상 모으면 물과 꽃을 3개씩 더 받아요.',1,[['story',1],['gather',24],['sky',1]]],
   ['반쪽을 나누면','guide2','토리','빵을 반으로 갈랐더니 손님 얼굴에 웃음이 두 개나 생겼어!','딸기빵','goods0','야시장을 마치면 손님 한 명당 금화 1개를 더 받아요.',1,[['guests',4],['residents',1],['win',2]]],
   ['바구니 속 별가루','guide1','나루','어라, 열기구 바구니에 별이 떨어졌어. 빵에 솔솔 뿌려 볼까?','구름빵','festival0','소풍에서 얻은 별 하나마다 밀과 과일을 3개씩 받아요.',2,[['sky',3],['fired',12],['gather',240]]],
   ['비 오는 날의 가게','guide0','몽실','우산이 없는 손님이 와서 내 우산을 줬어. 돌아갈 땐 같이 쓰면 되잖아.','반딧불','deco3','장터에서 이웃에게 직접 파는 상품마다 금화 2개가 붙어요.',2,[['sale',3],['guests',11],['heart',6],['win',4]]],
   ['달까지 닿는 합주','hero','드림','북을 세 번 치면 구름이 폴짝 뛰어요. 이번엔 같이 해 볼래요?','북소리','drum','퍼즐에서 3연쇄 이상 내면 나무와 돌을 6개씩 더 받아요.',2,[['combo',5],['sky',6],['stars',13],['fired',32]]],
   ['길 잃은 편지','guide1','나루','주소에 ‘제일 포근한 집’이라고만 적혀 있네. 한 집씩 문을 두드려 볼까?','날개','goods2','장터 주문을 배달할 때 금화 10개를 더 받아요.',2,[['orders',3],['heart',14],['guests',22],['residents',4]]],
   ['밤하늘에 쓴 이름','guide3','루미','불꽃이 지나간 자리에 우리 이름이 남았어. 저기, 네 이름도 찾아봐!','꽃불','fire','한 손길에 조각 30개 이상을 터뜨리면 금화 7개를 받아요.',2,[['fireworks',42],['burst',60],['cloud',4],['stars',25]]],
   ['언제나 너의 자리','guide3','루미','첫날 비워 둔 의자 기억나? 오늘은 드림이 네 자리야. 이제 우리랑 같이 먹자.','소망별','deco11','도전 퍼즐에서 성공할 때마다 여섯 재료를 4개씩 더 받아요.',3,[['stars',40],['residents',6],['sky',15],['guests',36],['heart',26]]]
 ];
 const goals={
   story:['이야기 듣기','friends'],gather:['퍼즐 재료','work'],sky:['소풍 누적 별','flight'],guests:['야시장 손님','moon'],
   residents:['한 마을 최다 입주','folk'],win:['도전 성공','puzzle'],fired:['특수 발동','puzzle'],sale:['상품 판매','market'],
   heart:['우정 하트','friends'],combo:['최고 연쇄','puzzle'],stars:['도전 별','puzzle'],orders:['주문 배달','orders'],
   fireworks:['폭죽 터뜨리기','fire'],burst:['한 번에 터뜨리기','puzzle'],cloud:['구름 바다 성공','cloud']
 };
 const seasons=[['봄꽃','deco5','꽃'],['여름','grove1','물'],['가을','gem-p9','밀'],['눈꽃밤','landmark3','과일']];
 const colors=['#ffe464','#ff81aa','#93ecff','#94ffab','#ffab4b','#ffb0ee','#ff7350','#ffe780'];
 const int=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const count=o=>Object.values(o).reduce((a,v)=>a+int(v),0);
 function create(o){
   const {S,img,save,sheet,render}=o;
   const f=S.festival={season:0,tier:0,lamp:0,turn:0,story:0,gather:0,sky:0,guests:0,win:0,fired:0,combo:0,burst:0,fireworks:0,cloud:0,...S.festival};
   for(const k of Object.keys(f))f[k]=int(f[k]);
   f.tier=Math.min(f.tier,lamps.length);f.season%=4;
   if(!f.lamp||f.lamp>f.tier)f.lamp=f.tier;
   // Keep counting puzzle progress before the invitation arrives. A lamp
   // that changes a side game's rewards arrives with that game.
   const can=key=>globalThis.SomangPace?.can(S,key)??true;
   // Keep the best single village. Revisiting a familiar face must not
   // count that same resident again toward a festival milestone.
   function rememberTown(){
     f.residents=Math.max(f.residents||0,S.folk?.filter(p=>p.st==='home').length||0);
     return f.residents;
   }
   rememberTown();
   const routes={friends:'friends',moon:'moon',flight:'flight',cloud:'classic',fire:'classic',orders:'market',market:'market',folk:'folk'};
   const available=action=>!routes[action]||can(routes[action]);
   const nextLamp=()=>can('fair')&&(f.tier!==1||can('moon'))&&(f.tier!==2||can('flight'));
   const progress=k=>{
     switch(k){
       case 'orders':return S.market.orders;
       case 'sale':return S.market.sales;
       case 'stars':return o.stars();
       case 'residents':return rememberTown();
       case 'heart':return o.friends().total();
       default:return f[k]||0;
     }
   };
   function ready(){
     const task=lamps[f.tier];
     return !!task&&nextLamp()&&task[8].filter(([key,n])=>progress(key)>=n).length>=task[7];
   }
   function notify(key,n){
     n=int(n);
     if(key==='story')f.story+=n;
     if(key==='shift'){
       f.guests+=n;
       if(n)f.turn++;
       if(f.lamp===2&&n){S.market.coins+=n;return '딸기빵 등불 · 금화 +'+n}
     }
     if(key==='flight'){
       f.sky+=n;
       if(n)f.turn++;
       if(f.lamp===3&&n){
         S.res.wheat+=n*3;S.res.fruit+=n*3;
         return '구름빵 등불 · 밀과 과일 +'+n*3+'씩';
       }
     }
     return '';
   }
   function bonus(g,r,grant=false){
     let bill={},label='';
     if(!count(g))return '';
     if(f.lamp===1&&count(g)>=24){bill={water:3,flower:3};label='물과 꽃 +3씩'}
     if(f.lamp===5&&r?.combo>=3){bill={wood:6,stone:6};label='나무와 돌 +6씩'}
     if(f.lamp===7&&r?.burst>=30){if(grant)S.market.coins+=7;label='금화 +7'}
     if(f.lamp===8&&r?.won){
       bill=Object.fromEntries(HavenData.RES.map(a=>[a.id,4]));label='모든 재료 +4씩';
     }
     if(grant)for(const [k,v] of Object.entries(bill))g[k]=(g[k]||0)+v;
     return label?lamps[f.lamp-1][4]+' 등불 · '+label:'';
   }
   function round(g,r={}){
     const sum=count(g);if(!sum)return;
     f.gather+=sum;
     if(sum>=24||r?.won)f.turn++;
     f.combo=Math.max(f.combo,int(r?.combo));f.burst=Math.max(f.burst,int(r?.burst));
     f.fireworks+=int(r?.rockets);f.fired+=int(r?.fired);
     if(r?.won){f.win++;if(r.id>=24&&r.id<36)f.cloud++}
     bonus(g,r,true);
   }
   function light(i){
     if(i!==f.tier||!ready())return false;
     f.tier++;f.lamp=f.tier;
     save();return true;
   }
   function paint(){
     rememberTown();
     const el=document.getElementById('fairBtn');
     if(!el||!can('fair'))return;
     const lit=ready();
     el.classList.toggle('claim',lit);
     const status=document.getElementById('fairStatus');
     if(status){
       const p=o.friends().partner(),l=lamps[f.lamp-1];
       const html='<button data-act="friends">'+(p?p.face:img('guide0'))+'<span>단짝 수첩<b>'+(p?p.name+' 동행 중':'함께 걸을 친구 찾기')+' ›</b></span></button>'+
         '<button data-act="fair">'+img(l?l[5]:'festival1')+'<span>소망별 축제<b>'+(lit?'등불 켜기':l?l[4]+' 등불':'초대장 열기')+' ›</b></span></button>';
       if(status.innerHTML!==html)status.innerHTML=html;
     }
     el.querySelector('small').textContent=lit?'등불 켜기!':f.tier?'등불 '+f.tier+' / 8':'초대장';
     const me=document.getElementById('hero');
     if(me&&f.lamp){
       me.style.setProperty('--lantern',colors[f.lamp-1]);
       if(!me.querySelector('.littleLamp'))me.insertAdjacentHTML('beforeend','<i class="littleLamp" aria-hidden="true"></i>');
     }
   }
   const bar=()=>'<div class="wishString">'+lamps.map((l,i)=>'<i style="--tint:'+colors[i]+'" class="'+(i<f.tier?'lit':'')+'">'+(i<f.tier?'★':'')+'</i>').join('')+'</div>';
   function chapter(){
     if(f.tier===8)return '<button class="feastEnd" data-fair="final">'+img('festival2')+'<span><b>여덟 등불이 모두 켜졌어요!</b><small>마지막 편지 다시 읽기 ›</small></span></button>';
     if(!nextLamp())return '<p class="fairSoon">'+img('goods2')+'친구들의 부탁을 더 들어주면 새 편지가 와요.</p>';
     const [title,face,name,,lamp,,,target,tasks]=lamps[f.tier];
     const list=tasks.filter(([key])=>available(goals[key][1])).map(([key,n])=>{
       const now=progress(key),[label,link]=goals[key];
       return '<button class="'+(now>=n?'achieved':'')+'" data-fair="'+link+'">'+label+' <b>'+(now>=n?'✓':now+'/'+n+' ›')+'</b></button>';
     }).join('');
     return '<section class="fairQuest"><div>'+img(face)+'<b>'+(f.tier+1)+'장 · '+title+'</b>'+
       '<button data-fair="letter">'+name+'의 편지 ›</button></div>'+
       (ready()?'<button class="fairLight" data-fair="light" data-i="'+f.tier+'">✦ '+lamp+' 등불 켜기 ✦</button>':
       '<p>아래 목표 중 '+target+'개를 달성하면 '+lamp+' 등불이 켜져요.</p><div class="fairGoals">'+list+'</div>')+'</section>';
   }
   const home='<button data-fair="hub" class="backFair">‹ 축제</button>';
   function hub(){
     if(!can('fair'))return;
     const items=[];
     if(can('friends'))items.push(['friends','guide0','단짝 수첩','우정 ♥ '+o.friends().total()+' / 72']);
     if(can('classic'))items.push(['cloud','deco11','구름 바다','퍼즐 · ★ '+S.trail.slice(24).reduce((a,b)=>a+b,0)+' / 36']);
     if(can('moon'))items.push(['moon','festival2','달빛 야시장',o.moon().summary()]);
     if(can('flight'))items.push(['flight','festival1','별똥별 소풍',o.flight().summary()]);
     const nav=items.map(([key,pic,title,desc])=>'<button data-fair="'+key+'">'+img(pic)+'<span><b>'+title+'</b><small>'+desc+'</small></span></button>').join('');
     const foot=f.tier?'<div class="fairFoot"><button data-fair="lamps">'+img(lamps[f.lamp-1][5])+'등불 수첩 '+f.tier+'/8 ›</button>'+
       '<button data-fair="seasons">'+img(seasons[f.season][1])+'계절 바꾸기 ›</button></div>':'';
     sheet('<div class="fairHub"><header><h2 id="sheetTitle">소망별 축제</h2><small>여덟 등불에 마음을 담아</small>'+bar()+'</header>'+
       '<div class="fairInside">'+chapter()+'<nav class="fairPlay">'+nav+'</nav>'+
       (can('concert')?o.concertLink?.()||'':'')+foot+'</div></div>');
   }
   function letter(i,lit=false){
     const [title,face,name,line,lamp,art,tip]=lamps[i];
     const final=i===7&&f.tier===8;
     const reward=lit||final;
     sheet('<div class="fairLetter'+(reward?' lit':'')+'">'+home+
       '<div class="letterPic'+(final?' closing':'')+'"><b>'+(i+1)+' / 8</b></div>'+
       '<section><h2 id="sheetTitle">'+title+'</h2><div class="letterTalk">'+img(face)+'<p><b>'+name+'</b>'+line+'</p></div>'+
       (reward?'<div class="litGift">'+img(art)+'<div><b>'+lamp+' 등불을 켰어요!</b><small>'+tip+'</small></div></div>':'')+
       (final?'<p>이제 모든 길이 환해요. 밤늦게 찾아오는 이웃도 헤매지 않도록, 우리 이 불빛은 계속 켜 두어요.</p>':'')+
       (reward?'<button data-fair="party" class="big amber">마을에서 불꽃놀이 보기</button>':ready()?'<button data-fair="light" data-i="'+i+'" class="big amber">등불 켜기</button>':'<button data-fair="hub" class="big green">축제 준비하러 가기</button>')+
       '</section></div>');
   }
   function book(){
     const cards=lamps.slice(0,f.tier).map(([, , , ,name,art,tip],i)=>'<button data-fair="wear" data-i="'+i+'" aria-pressed="'+(f.lamp===i+1)+'">'+img(art)+
       '<span><b>'+name+'</b><small>'+tip+'</small></span><strong>'+(f.lamp===i+1?'사용 중':'걸기')+'</strong></button>').join('');
     sheet('<div class="fairBook">'+home+'<h2 id="sheetTitle">등불 수첩</h2><p class="sub">등불은 한 번에 하나씩 걸어요. 언제든 바꿔도 돼요.</p><div>'+cards+'</div></div>');
   }
   function chooseSeason(){
     const star=globalThis.HavenScenery?.findWish(S);
     const trail=star&&o.walkTo?'<button class="wishWalk" data-fair="wish">'+img('goods4')+'<span>소망별 찾으러 걷기<small>'+star.where+'</small></span> ›</button>':
       '<p class="sub">퍼즐로 재료 24개를 모으거나 도전에 성공하면 별이 돌아와요.</p>';
     const picks=seasons.map(([name,art,gift],i)=>'<button data-fair="season" data-i="'+i+'" aria-pressed="'+(i===f.season)+'">'+img(art)+'<b>'+name+'</b><small>소망별 선물 · '+gift+'</small></button>').join('');
     sheet('<div class="fairBook">'+home+'<h2 id="sheetTitle">우리 마을의 사계절</h2><p class="sub">마음에 드는 계절을 골라요. 마을에 반짝이는 소망별까지 걸어가면 선물이 기다려요!</p><div class="chooseSky">'+picks+'</div>'+
       trail+'</div>');
   }
   function handle(action,i){
     if(!can('fair')||!available(action))return;
     switch(action){
       case 'hub':return hub();
       case 'light':if(light(i)){render();letter(i,true)}return;
       case 'party':o.closeSheet();o.party();return;
       case 'lamps':return book();
       case 'letter':if(nextLamp()&&f.tier<lamps.length)letter(f.tier);return;
       case 'final':if(f.tier===lamps.length)letter(7);return;
       case 'wear':if(i>=0&&i<f.tier){f.lamp=i+1;save();render();hub()}return;
       case 'seasons':return chooseSeason();
       case 'wish':{
         const star=globalThis.HavenScenery?.findWish(S);
         if(star&&o.walkTo){o.closeSheet();o.walkTo(star.x,star.y)}
         return
       }
       case 'season':if(seasons[i]){
         f.season=i;save();o.closeSheet();render();
         const star=globalThis.HavenScenery?.findWish(S);
         o.toast(seasons[i][0]+' 풍경'+(star?' · '+star.where+'에서 소망별이 반짝여요!':''))
       }return;
       default:return o.go(action);
     }
   }
   document.getElementById('sheet').addEventListener('click',e=>{
     const el=e.target.closest('[data-fair]');
     if(el?.isConnected&&!el.disabled)handle(el.dataset.fair,Number(el.dataset.i));
   });
   return {hub,paint,notify,bonus,round,light,ready,handle,view:()=>({tier:f.tier,season:f.season,turn:f.turn})};
 }
 globalThis.HavenFestival={create};
})();
