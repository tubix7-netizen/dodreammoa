// A plaza order has its own board. The story visit, pending puzzle and letters stay intact.
(() => {
 'use strict';
 const names=['딸기 빵집','방긋 꽃집','날개 우체국','포도 주스 가게','별사탕 천문대','빙글 회전목마',
   '튤립 화단','하트 벤치','토끼 화분','별빛 가로등','둥실 풍선','벚꽃 나무','오리 분수','꽃 아치','딸기 피크닉','꽃 그네','별 관람차','무지개 구름'];
 const jobs=[
   ['소풍 빵 꾸러미','따끈한 빵에 하트를 콕 찍어 줄래?','tile5','tile0'],
   ['꽃다발 한 아름','들꽃을 초록 잎으로 포근히 감싸 줘.','flower','tile2'],
   ['반짝이는 답장','별이랑 하트로 반짝이는 우표를 만들자!','tile1','tile0'],
   ['포도 한 잔','포도알에 아침 이슬을 톡톡, 섞어 줘!','tile4','tile3'],
   ['밤하늘 별사탕','작은 등불마다 별 하나씩 담아 줘.','tile1','p10'],
   ['목마의 간식','목마한테 사과 한 입, 빵 한 입 주자!','apple','tile5']
 ];
 const objects=id=>id<6?'shop'+id:'deco'+(id-6);
 function next(town,shop){
   const stores=town.shops.filter(Boolean);
   const id=shop??stores[(town.orders||0)%stores.length].id;
   const [title,ask,...icons]=jobs[id];
   return {id,title,ask,icons,number:(town.orders||0)+1};
 }
 function create(order){
   const series=[0,0,2,4,6,8,12,13,14,10,16,17,20,23,19,22,25,27];
   const n=order.number-1;
   const k=series[n<series.length?n:8+(n-8)%10];
   const r=Levels.create(k,true);
   if(n===0)r.goals=[[0,6],[2,4]];
   else if(n===1)r.goals=[[0,9],[2,6]];
   else if(r.goals.length===1){
     r.goals[0][1]-=3;r.goals.push([2,5]);
   }
   if(n>=2)r.left+=2;
   if(order.rush)r.left=Math.max(7,r.left-6);
   const orderData={...order,icons:[...order.icons.slice(0,2),'tile2','tile4','tile3'].filter((a,i,t)=>t.indexOf(a)===i)};
   return Object.assign(r,{order:orderData,n:Math.floor(k/4),peak:0,bonus:0,
     hasIce:!!(r.ice.length||r.wood.length),hasWood:!!r.wood.length,hasDrops:!!r.drops.length});
 }
 globalThis.Orders={names,objects,next,create};
})();
