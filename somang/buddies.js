// Personal orders are independent of the twelve story milestones.
// Every friend has one keepsake. Their gifts can be stored and placed again.
(() => {
 'use strict';
 const names=['소풍 빵 수레','포도 나눔통','삐요의 꽃바구니','하트 우체통','꼬마 바람개비','호두의 과자집','별빛 등불','구름 해먹'];
 const friends=['모찌','두둥','삐요','단추','뭉치','호두','홍시','구름'];
 const visits=[0,0,0,0,4,12,24,40];
 const wishes=[
   '소풍에 못 온 친구가 있어. 빵을 싣고 언덕 너머로 폴짝, 찾아갈래!',
   '포도 한 송이로 여덟 잔이 나올까? 작은 잔 여덟 개를 씻어 뒀어.',
   '삐약! 내 키만 한 꽃다발로 깜짝 인사를 하고 싶어.',
   '‘보고 싶다냥’ 하고 썼어. 내 마음이 닿을까?',
   '동생이랑 처음으로 목마를 타! 내 머리 위 새싹이 벌써 들썩여.',
   '킁킁, 빵 냄새! 매일 편지를 배달하는 친구한테 간식을 선물할래.',
   '귀를 쫑긋하니 산길에서 발소리가 들려. 별빛을 들고 마중 나갈까?',
   '하아암… 해먹에 나란히 누워 주스 마시며 구름 구경할래?'
 ];
 const notes=[
   '빵 수레를 끌고 갔더니 친구가 돗자리를 폈어. 거기도 소풍이 됐지!',
   '포도 나눔통에 딱 한 잔이 더 남았어! 아홉 번째 잔은 드림이 거야. 짠!',
   '꽃바구니 뒤에 쏙 숨었는데 다들 날 알아봤어. 꽃이 ‘삐약’ 했대!',
   '우체통에 ‘나도!’라고 답장이 왔어. 두 글자에 꼬리가 살랑살랑.',
   '동생이 깔깔 웃을 때마다 바람개비가 빙글! 웃음도 바람이 되나 봐.',
   '과자집 앞에서 기다리던 손님이 누구게? 바로 너야, 드림아! 잠깐 쉬어 가.',
   '돌아올 땐 발소리가 두 배였어. 내일도 이 등불 아래서 만나기로 했지!',
   '저 구름은 드림이, 그 옆은 나! 우리 하늘에서도 꼭 붙어 다니네.'
 ];
 const valid=k=>Number.isInteger(k)&&k>=0&&k<8;
 const arrived=(town,k)=>valid(k)&&town.totalSales>=visits[k];
 function ensure(t){
   t.bonds=Array.from({length:8},(_,i)=>Math.max(0,Math.min(3,Math.trunc(t.bonds?.[i])||0)));
   t.sky=[1,2].includes(t.sky)?t.sky:0;
   t.photos??={};
   const seen=new Set();
   t.decor.forEach((v,i)=>{
     if(!(v>=12&&v<20))return;
     if(!valid(v-12)||seen.has(v))t.decor[i]=null;
     else{seen.add(v);t.bonds[v-12]=Math.max(t.bonds[v-12],1)}
   });
 }
 function guest(t){
   const n=visits.filter(v=>v<=t.totalSales).length;
   return (t.orders||0)%n;
 }
 const available=t=>t.wins>=4;
 function order(t,k){
   const pref=Market.favorite(k);
   const job=Orders.next(t,t.nextShop??(t.shops.some(s=>s?.id===pref)?pref:undefined));
   return {...job,friend:k};
 }
 function complete(t,job,coins){
   const k=valid(job.friend)?job.friend:(job.number-1)%4;
   const before=t.bonds[k];
   const extra=job.rush?Math.floor(coins/2):0;
   const after=t.bonds[k]=Math.min(3,before+(job.rush?2:1));
   t.coins+=extra;
   return {friend:k,coins:coins+extra,extra,firstGift:before===0,gold:before<3&&after===3};
 }
 function place(t,k,i){
   if(!valid(k)||!t.bonds[k]||!Number.isInteger(i)||t.decor[i]!==null||t.decor.includes(12+k))return false;
   t.decor[i]=12+k;if(t.paint)delete t.paint[i];return true;
 }
 function store(t,i){
   if(!Number.isInteger(i)||!valid(t.decor[i]-12))return false;
   t.decor[i]=null;if(t.paint)delete t.paint[i];return true;
 }
 function remember(t,area,receipt){
   const k=receipt.kind;
   if(!valid(k)||!t.bonds[k]||receipt.tip<4)return false;
   const fresh=!t.photos[k];
   t.photos[k]={area,sky:t.sky,shop:receipt.id,serial:receipt.serial};
   const look=t.shops.find(s=>s?.id===receipt.id)?.look;
   if(look)t.photos[k].look=look;
   return fresh;
 }
 globalThis.Buddies=Object.freeze({names,friends,visits,wishes,notes,arrived,ensure,guest,available,order,complete,place,store,remember});
})();
