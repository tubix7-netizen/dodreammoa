// Personal orders are independent of the twelve story milestones.
// Every friend has one keepsake. Their gifts can be stored and placed again.
(() => {
 'use strict';
 const names=['소풍 빵 수레','포도 나눔통','삐요의 꽃바구니','하트 우체통','꼬마 바람개비','호두의 과자집','별빛 등불','구름 해먹'];
 const friends=['모찌','두둥','삐요','단추','뭉치','호두','홍시','구름'];
 const visits=[0,0,0,0,4,12,24,40];
 const wishes=[
   '소풍에 못 온 친구한테도 따뜻한 빵을 가져다주고 싶어.',
   '포도 한 알씩 먹다 보니까 한 송이가 금세 사라졌어. 다 같이 마시면 더 좋겠다!',
   '오늘은 꽃이 딱 한 송이 피었어. 둘이서 꽃다발을 만들 수 있을까?',
   '먼저 편지를 보내고 싶은데, 첫마디를 뭘로 할까? 아, ‘보고 싶어’!',
   '나 혼자 타던 목마에 오늘은 동생도 태워 주려고!',
   '작은 빵 부스러기까지 모아 봐. 새들이 우리랑 같이 소풍 갈 수 있게.',
   '어두운 밤길에 혼자 걷는 친구가 있어. 별빛을 좀 빌려주자.',
   '해먹에 누워서 마실 주스가 있으면 아주 달콤한 낮잠을 잘 것 같아.'
 ];
 const notes=[
   '수레를 끌고 언덕까지 다녀왔어. 빵보다 먼저 내 이름을 부르더라!',
   '작은 잔 여덟 개에 똑같이 나눴어. 맨 마지막 잔은 드림이 거야.',
   '우리가 모은 들꽃 덕분에 빈 바구니가 향기로 가득 찼어.',
   '답장을 받았어. ‘나도!’ 딱 두 글자인데 자꾸 꺼내 보게 돼.',
   '동생이 달릴 때마다 바람개비가 돌았어. 그래서 오늘 바람을 여기 담았어.',
   '제일 작은 새가 제일 먼저 왔어! 다음엔 저 지붕 밑에 둥지를 내줄까?',
   '집에 오는 길이 환했어. 다음 친구도 무섭지 않게 이 등을 켜 두자.',
   '세상에서 제일 푹신한 자리야. 드림아, 잠깐은 너도 쉬어 가.'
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
