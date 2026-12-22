// 첫 마을. Count finished story puzzles, never attempts or time spent.
// Carry over the activities a player had actually used before this update.
globalThis.SomangPace=(()=>{
 'use strict';
 const at={work:2,play:2,build:3,folk:4,album:5,thread:5,market:6,garden:8,classic:10,
   friends:12,fair:12,moon:16,plans:20,flight:24,drum:30,concert:40};
 function init(S,returning){
   if(Array.isArray(S.opened))return;
   const kept=new Set();
   if(returning){
     if(S.stats?.works)kept.add('work');
     if(S.places?.some(Boolean))kept.add('build');
     if(S.folk?.some(f=>f.st==='home'))kept.add('folk');
     if(S.level>=2)kept.add('garden');
     if(S.trail?.some(Boolean))kept.add('classic');
     if(S.market?.orders||S.market?.sales||S.market?.bought||S.market?.plans?.some(Boolean))kept.add('market');
     if(S.friends?.with!=null||S.friends?.entries?.some(e=>e.hearts||e.path?.length))kept.add('friends');
     if(S.moon?.night||S.moon?.shift)kept.add('moon');
     if(S.skyTown?.levels?.some(Boolean))kept.add('plans');
     if(S.flight?.scores?.some(Boolean))kept.add('flight');
     if(S.drumT)kept.add('drum');
     if(S.concert?.cleared)kept.add('concert');
     if(S.festival?.tier||S.festival?.story||['friends','moon','flight','concert'].some(key=>kept.has(key))){
       kept.add('fair');kept.add('friends')
     }
   }
   S.opened=[...kept]
 }
 function can(S,key){
   if(!S)return false;
   if((S.post?.cleared||0)>=at[key]||S.opened?.includes(key))return true;
   if(key==='market')return S.places?.some(p=>['bakery','juice','florist','post','carousel','observatory'].includes(p?.b))||false;
   if(key==='folk')return S.folk?.some(f=>f.st==='home')||false;
   return false
 }
 const veteran=S=>!!(S&&((S.post?.cleared||0)>=10||S.trail?.filter(Boolean).length>=10||S.concert?.cleared));
 return Object.freeze({init,can,veteran})
})();
