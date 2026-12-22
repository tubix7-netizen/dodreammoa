// 키우기: coins from the shops buy lasting boosts. Three make the shops
// busier and richer; three make every puzzle a little easier. Levels are
// saved in S.upgrades and read by market.js and haven-work.js.
globalThis.HavenUpgrades=(()=>{
 'use strict';
 // `tag` names what grows and `at(level)` is how much, so a row can simply
 // show "손님 1명 → 2명".
 const LIST=[
   {key:'sign',group:'shop',name:'반짝 간판',art:'deco4',costs:[150,600,2500],tag:'손님',at:lv=>(1+lv)+'명'},
   {key:'shelf',group:'shop',name:'넓은 진열대',art:'goods0',costs:[120,450,2000],tag:'만들 때',at:lv=>'+'+lv+'개'},
   {key:'recipe',group:'shop',name:'비밀 레시피',art:'goods3',costs:[200,800,3200],tag:'상품 값',at:lv=>'+'+lv*20+'%'},
   {key:'moves',group:'puzzle',name:'넉넉한 손길',art:'gem-plank',costs:[100,400,1800],tag:'손길',at:lv=>'+'+lv},
   {key:'tools',group:'puzzle',name:'도구 주머니',art:'tool2',costs:[80,200,500,1100,2200,3800],tag:'도구',at:lv=>(lv?3:2)+'개 · 충전 '+(2+lv)},
   {key:'sparkle',group:'puzzle',name:'반짝 선물',art:'gem-rainbow',costs:[180,700,2800],tag:'특수 조각',at:lv=>'+'+lv}
 ].map(u=>({...u,line:lv=>u.tag+' '+u.at(lv)}));
 const byKey=Object.fromEntries(LIST.map(u=>[u.key,u]));
 function level(S,key){
   const lv=S?.upgrades?.[key];
   return Number.isSafeInteger(lv)&&lv>0?Math.min(lv,byKey[key]?.costs.length||0):0
 }
 function next(S,key){
   const u=byKey[key],lv=level(S,key);
   return u&&lv<u.costs.length?u.costs[lv]:null
 }
 function buy(S,key){
   const cost=next(S,key);
   if(cost==null||!S.market||S.market.coins<cost)return false;
   S.market.coins-=cost;
   S.upgrades={...S.upgrades,[key]:level(S,key)+1};
   return true
 }
 // The sheet lists both groups with the price of the next level.
 function sheet(S,img,note=''){
   const coins=S.market?.coins||0;
   const row=u=>{
     const lv=level(S,u.key),cost=next(S,u.key),dots=u.costs.map((_,i)=>'<i class="'+(i<lv?'on':'')+'"></i>').join('');
     return '<div class="upRow">'+img(u.art,'','')+'<div><b>'+u.name+' <span class="upDots">'+dots+'</span></b><small>'+u.tag+' '+u.at(lv)+(cost!=null?' → <em>'+u.at(lv+1)+'</em>':'')+'</small></div>'+
       (cost==null?'<strong>최고 ✓</strong>':'<button class="mini'+(coins>=cost?' green':'')+'" data-act="growBuy" data-key="'+u.key+'"'+(coins>=cost?'':' disabled')+'>'+img('coin','','')+cost.toLocaleString('en-US')+'</button>')+'</div>'
   };
   return '<section class="upgrades"><div class="mkHead"><b id="sheetTitle">마을 키우기</b><strong>'+img('coin','mkCoin','')+coins.toLocaleString('en-US')+'</strong></div>'+
     (note?'<div class="mkNote" role="status">'+note+'</div>':'')+
     '<h3>가게</h3>'+LIST.filter(u=>u.group==='shop').map(row).join('')+
     '<h3>퍼즐</h3>'+LIST.filter(u=>u.group==='puzzle').map(row).join('')+
     (LIST.some(u=>next(S,u.key)>coins)?'<button class="mkOrderLink" data-act="market">'+img('goods0','','')+'가게에서 금화 벌기 ›</button>':'')+'</section>'
 }
 return Object.freeze({LIST,level,next,buy,sheet})
})();
