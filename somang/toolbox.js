// 도구 상자: puzzle tools are collected one at a time and only a few go along.
// Four come from the story, letter by letter. The other five are drawn with
// coins from the shops or with tickets earned in the village; a draw always
// brings a tool the player does not have yet. Before a puzzle the player packs
// two tools, three once 도구 주머니 has been bought.
// Saved in S.toolbox = {own:[drawn], set:[packed], seen:[...], tickets}.
globalThis.HavenToolbox=(()=>{
 'use strict';
 const STORY={hammer:2,pin:4,cross:6,magnet:8},DRAWN=['bomb','shuffle','brush','clock','wand'];
 const PRICE=[30,45,60,80,100],MAX=3;
 const all=[...Object.keys(STORY),...DRAWN];
 const only=(list,ok)=>Array.isArray(list)?[...new Set(list)].filter(k=>ok.includes(k)):[];
 // Tidy the saved box in place, so every caller holds the same object.
 function box(S){
   const b=S.toolbox&&typeof S.toolbox==='object'?S.toolbox:S.toolbox={};
   return Object.assign(b,{own:only(b.own,DRAWN),set:only(b.set,all),seen:Array.isArray(b.seen)?only(b.seen,all):null,
     tickets:Number.isSafeInteger(b.tickets)&&b.tickets>0?Math.min(9,b.tickets):0})
 }
 const letters=S=>globalThis.SomangPace?.veteran(S)?Infinity:S.post?.cleared||0;
 const story=n=>Object.keys(STORY).filter(k=>n>=STORY[k]);
 const owned=S=>[...story(letters(S)),...box(S).own];
 const slots=S=>HavenUpgrades.level(S,'tools')>0?MAX:2;
 const charges=S=>2+HavenUpgrades.level(S,'tools');
 // An old village has met its tools already; a new one meets each in turn.
 function init(S){const b=box(S);if(!b.seen)b.seen=owned(S)}
 // The first letters teach with the tools they were written for.
 function pool(S,stage){
   const n=stage?.post?.n;
   return Number.isInteger(n)&&n<10&&letters(S)<Infinity?story(n):owned(S)
 }
 const lesson=stage=>Object.keys(STORY).find(k=>STORY[k]===stage?.post?.n);
 // What goes along: the player's own choice, topped up from the newest tool.
 function packed(S,stage){
   const from=pool(S,stage),max=slots(S),taught=lesson(stage);
   const want=box(S).set.filter(k=>from.includes(k));
   for(const k of from.slice().reverse())if(!want.includes(k))want.push(k);
   if(taught&&from.includes(taught))want.unshift(...want.splice(want.indexOf(taught),1));
   return want.slice(0,max)
 }
 function toggle(S,key,stage){
   const now=packed(S,stage),max=slots(S);
   if(!pool(S,stage).includes(key))return false;
   if(now.includes(key))return false;
   // A new pick takes the place of the tool packed longest ago.
   const taught=lesson(stage),out=now.length>=max?now.find(k=>k!==taught):null;
   const next=now.filter(k=>k!==out);next.push(key);
   const b=box(S);b.set=[...next,...b.set.filter(k=>!next.includes(k)&&k!==out)];
   return out||true
 }
 const left=S=>{const own=box(S).own;return DRAWN.filter(k=>!own.includes(k))};
 // Never hand over a tool the bag is still too small to use.
 const ready=S=>left(S).filter(k=>HavenWork.toolInfo.prices[k]<=charges(S));
 const price=S=>PRICE[box(S).own.length]??null;
 function draw(S,luck=Math.random()){
   const from=ready(S),b=box(S),cost=price(S);
   if(!from.length)return null;
   if(b.tickets>0)b.tickets--;
   else if(S.market&&S.market.coins>=cost)S.market.coins-=cost;
   else return null;
   const key=from[Math.min(from.length-1,Math.floor(luck*from.length))];
   b.own.push(key);return key
 }
 function ticket(S,n=1){
   const b=box(S),room=left(S).length-b.tickets;
   if(room<=0)return 0;
   const got=Math.min(room,n);b.tickets+=got;return got
 }
 const fresh=S=>{const seen=box(S).seen||[];return owned(S).filter(k=>!seen.includes(k))};
 const see=S=>{box(S).seen=owned(S)};
 // Stop at the packing table only when there is something to decide or show.
 const asks=(S,stage)=>pool(S,stage).length>slots(S)||fresh(S).some(k=>pool(S,stage).includes(k));

 const icon=k=>'<span class="gearIcon '+k+'"></span>';
 function sheet(S,{img,stage=null,goal='',starting=false,won=null}={}){
   const info=HavenWork.toolInfo,b=box(S),from=pool(S,starting?stage:null),bag=packed(S,starting?stage:null),max=slots(S),news=fresh(S);
   const cap=charges(S),cost=price(S),taught=starting?lesson(stage):null,waiting=ready(S).length,rest=left(S).length;
   const slot=i=>{
     const k=bag[i];
     return i>=max?'<button class="tbSlot locked" data-act="grow"><span class="tbLock"></span><small>도구 주머니를<br>사면 열려요</small></button>':
       k?'<div class="tbSlot">'+icon(k)+'<b>'+info.names[k]+'</b></div>':'<div class="tbSlot empty"><span>+</span><small>빈칸</small></div>'
   };
   const card=k=>{
     const have=from.includes(k),on=bag.includes(k);
     if(!have){
       const hint=k in STORY?'편지 '+STORY[k]+'통에서 받아요':b.own.includes(k)?'이 편지 뒤에 써요':'뽑기에서 나와요';
       return '<div class="tbCard none"><span class="gearIcon '+(k in STORY||b.own.includes(k)?k:'mystery')+'"></span><b>'+(k in STORY||b.own.includes(k)?info.names[k]:'？？？')+'</b><small>'+hint+'</small></div>'
     }
     return '<button class="tbCard'+(on?' on':'')+'" data-act="toolPick" data-key="'+k+'" aria-pressed="'+on+'">'+(news.includes(k)?'<em>새 도구</em>':'')+icon(k)+
       '<b>'+info.names[k]+'<i>'+info.prices[k]+'칸</i></b><small>'+(info.prices[k]>cap?'도구 칸이 '+info.prices[k]+'개일 때 써요':info.tips[k])+'</small></button>'
   };
   const drawing=rest?'<div class="tbDraw"><div><b>도구 뽑기</b><small>'+(waiting?'아직 없는 도구가 꼭 나와요 · 남은 도구 '+rest+'개':'도구 주머니를 키우면 남은 '+rest+'개도 뽑을 수 있어요')+'</small></div>'+
     (waiting?'<button class="mini '+(b.tickets||(S.market?.coins||0)>=cost?'green':'')+'" data-act="toolDraw"'+(b.tickets||(S.market?.coins||0)>=cost?'':' disabled')+'>'+(b.tickets?'뽑기권 '+b.tickets+'장':img('coin')+cost)+'</button>':'<button class="mini" data-act="grow">키우기</button>')+'</div>':
     '<p class="sub">도구를 모두 모았어요!</p>';
   return '<section class="toolbox"'+(starting?' data-starting':'')+'><h2 id="sheetTitle">'+(starting?'도구 챙기기':'도구 상자')+'</h2>'+
     (won?'<div class="tbWon" role="status"><i></i>'+icon(won)+'<b>'+info.names[won]+'</b><small>'+info.tips[won]+'</small></div>':'')+
     (starting?'<p class="sub">'+(goal||'재료를 마음껏 모아요')+'</p>':'<p class="sub">퍼즐에 가져갈 도구를 골라요. 금화는 지금 '+(S.market?.coins||0)+'개예요.</p>')+
     '<div class="tbSlots">'+[0,1,2].map(slot).join('')+'</div>'+
     (taught?'<p class="sub tbTaught">이번 편지에서는 '+info.names[taught]+' 쓰는 법을 배워요.</p>':'')+
     (starting?'<button class="big green tbStart" data-act="toolStart">퍼즐 시작 ›</button>':'')+
     '<div class="tbGrid">'+(starting?all.filter(k=>from.includes(k)):all).map(card).join('')+'</div>'+(starting&&letters(S)<10?'':drawing)+'</section>'
 }
 return Object.freeze({STORY,DRAWN,PRICE,MAX,init,box,owned,slots,charges,pool,packed,toggle,left,ready,price,draw,ticket,fresh,see,asks,sheet})
})();
