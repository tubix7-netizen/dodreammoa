// A chapter unlocks a municipal project. Placing the project near a cash
// register connects the businesses. Progress only comes from real purchases.
(() => {
 'use strict';
 const names=['꽃잎 음악당','돛단배 선착장','포도 풍차','별빛 종탑'];
 const reasons=[
   '드림이가 두둥탁 하면 다리 너머에서 솔이가 딸랑! 두리도 발을 굴러 박자를 맞춰.',
   '돛단배가 보인다! 우리 부두 끝에 나란히 서서 제일 먼저 반겨 주자.',
   '바람이 밀을 곱게 갈아 주면 우리도 답례로 빵 냄새를 솔솔 날려 보내자.',
   '딩동댕! 산길을 따라 별빛이 반짝이면 종소리로 대답해 주자. “여기 네 자리가 있어!”'
 ];
 const skills=['드럼 두 칸 충전','이동 한 번 추가','섞기 한 개 추가','망치 한 개 추가'];
 const prices=[180,280,420,560],threshold=6;
 const shops=[32,62].flatMap(y=>[23,50,77].map(x=>[x,y]));
 const decor=[30,60].flatMap(y=>[12,37,63,88].map(x=>[x,y])).concat([45.5,79].flatMap(y=>[16,29,42,58,71,84].map(x=>[x,y])));
 const close=(i,j)=>!!shops[i]&&!!decor[j]&&Math.hypot(shops[i][0]-decor[j][0],shops[i][1]-decor[j][1])<=18.5;
 const valid=k=>Number.isInteger(k)&&k>=0&&k<4;
 const open=(state,k)=>valid(k)&&state.done>=k*12+4;
 const placeOf=(town,k)=>town.decor.indexOf(k+20);
 function ensure(town){
   const seen=new Set();
   town.decor.forEach((v,i)=>{
     if(v<20)return;
     if(!valid(v-20)||seen.has(v))town.decor[i]=null;
     else seen.add(v);
   });
   town.projects=names.map((_,i)=>{
     const p=town.projects?.[i];
     return {bought:!!p?.bought||seen.has(20+i),level:p?.level===2?2:1,sales:Math.max(0,Math.trunc(p?.sales)||0)};
   });
 }
 const neighbors=(t,j)=>t.shops.flatMap((s,i)=>s&&close(i,j)?[i]:[]);
 const connected=(t,i)=>t.decor.flatMap((v,j)=>valid(v-20)&&close(i,j)?[v-20]:[]);
 const extra=(t,i)=>connected(t,i).length*2;
 function checkout(t,i,r){
   const hits=connected(t,i);
   if(!hits.length)return;
   r.local=hits.length*2;
   for(const k of hits){
     const p=t.projects[k];
     if(++p.sales===threshold)(r.milestone??=[]).push(k);
   }
 }
 function cost(t,k){return t.projects[k].bought?0:prices[k]}
 function position(state,k,j){
   const t=state.town;
   if(!open(state,k)||!Number.isInteger(j)||t.decor[j]!==null||placeOf(t,k)>=0||t.coins<cost(t,k))return false;
   t.coins-=cost(t,k);t.projects[k].bought=true;
   t.decor[j]=20+k;if(t.paint)delete t.paint[j];return true;
 }
 function store(t,k){
   const j=placeOf(t,k);
   if(!valid(k)||j<0)return false;
   t.decor[j]=null;if(t.paint)delete t.paint[j];return true;
 }
 function improve(t,k){
   const p=t.projects[k];
   if(!valid(k)||placeOf(t,k)<0||!p?.bought||p.level===2||p.sales<threshold||t.coins<prices[k])return false;
   p.level=2;t.coins-=prices[k];return true;
 }
 function seed(t,r){
   if(!t.projects||r.landmarks||(!r.order&&r.k===0))return;
   r.landmarks=[];
   for(let k=0;k<4;k++){
     if(t.projects[k].level!==2||placeOf(t,k)<0)continue;
     r.landmarks.push(k);
     if(k===0)r.charge=Math.max(2,r.charge||0);
     if(k===1)r.left++;
     if(k===2)r.stock[2]++;
     if(k===3)r.stock[0]++;
   }
 }
 globalThis.Landmarks={names,reasons,skills,threshold,prices,shops,decor,close,open,placeOf,ensure,neighbors,connected,extra,checkout,cost,position,store,improve,seed};
})();
