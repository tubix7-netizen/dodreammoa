// 키우기: coins from the shops buy lasting boosts. Three make the shops
// busier and richer; three make every puzzle a little easier. Levels are
// saved in S.upgrades and read by market.js and haven-work.js.
globalThis.HavenUpgrades=(()=>{
 'use strict';
 const LIST=[
   {key:'sign',group:'shop',name:'반짝 간판',art:'deco4',costs:[40,90,180],
     line:lv=>lv?'손님이 '+['','조금 더 자주','더 자주','줄 서서'][lv]+' 와요 · 한 번에 '+(1+lv)+'명까지':'손님이 더 자주, 여럿이 함께 찾아와요.'},
   {key:'shelf',group:'shop',name:'넓은 진열대',art:'goods0',costs:[30,70,150],
     line:lv=>lv?'한 번 만들 때 상품 +'+lv+'개':'상품을 한 번에 더 많이 만들어요.'},
   {key:'recipe',group:'shop',name:'비밀 레시피',art:'goods3',costs:[50,110,220],
     line:lv=>lv?'모든 상품 값 +'+lv*20+'%':'같은 상품을 더 비싸게 팔아요.'},
   {key:'moves',group:'puzzle',name:'넉넉한 손길',art:'gem-plank',costs:[30,80,160],
     line:lv=>lv?'목표 퍼즐 손길 +'+lv+' · 자유 퍼즐 손길 +'+lv*2:'모든 퍼즐에서 손길이 늘어나요.'},
   {key:'tools',group:'puzzle',name:'도구 주머니',art:'tool2',costs:[30,60,100,150,210,280],
     line:lv=>lv?'도구 '+(2+lv)+'칸 · 시작할 때 '+(1+lv)+'칸 차 있어요':'지금은 2칸이에요. 살 때마다 한 칸씩 늘고, 모래시계와 별지팡이도 열려요.'},
   {key:'sparkle',group:'puzzle',name:'반짝 선물',art:'gem-rainbow',costs:[50,120,240],
     line:lv=>lv?'퍼즐을 시작하면 특수 조각 '+lv+'개가 놓여 있어요':'퍼즐 판에 특수 조각을 미리 놓아 줘요.'}
 ];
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
     return '<div class="upRow">'+img(u.art,'','')+'<div><b>'+u.name+' <span class="upDots">'+dots+'</span></b><small>'+u.line(lv)+'</small>'+
       (cost!=null&&lv?'<small class="upNext">다음 · '+u.line(lv+1)+'</small>':'')+'</div>'+
       (cost==null?'<strong>최고 단계 ✓</strong>':'<button class="mini'+(coins>=cost?' green':'')+'" data-act="growBuy" data-key="'+u.key+'"'+(coins>=cost?'':' disabled')+'>'+img('coin','','')+cost+'</button>')+'</div>'
   };
   return '<section class="upgrades"><div class="mkHead"><b id="sheetTitle">마을 키우기</b><strong>'+img('coin','mkCoin','')+coins+'</strong></div>'+
     (note?'<div class="mkNote" role="status">'+note+'</div>':'')+
     '<h3>가게 키우기</h3><p class="sub">손님이 산 금화는 가게 금고에 쌓여요. 드림이가 가게 앞을 지나가면 거둬요.</p>'+LIST.filter(u=>u.group==='shop').map(row).join('')+
     '<h3>퍼즐 도우미</h3><p class="sub">한 번 사 두면 모든 퍼즐에 늘 적용돼요.</p>'+LIST.filter(u=>u.group==='puzzle').map(row).join('')+'</section>'
 }
 return Object.freeze({LIST,level,next,buy,sheet})
})();
