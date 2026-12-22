// 도구 상자: puzzle tools are collected one at a time and only a few go along.
// Four come from the story, letter by letter. The other five are drawn with
// coins from the shops or with tickets earned in the village; a draw always
// brings a tool the player does not have yet. Before a puzzle the player packs
// two tools, three once 도구 주머니 has been bought.
// Saved in S.toolbox = {own:[drawn], set:[packed], seen:[...], tickets}.
globalThis.HavenToolbox=(()=>{
 'use strict';
 const STORY={hammer:2,pin:4,cross:6,magnet:8},DRAWN=['bomb','shuffle','brush','clock','wand'];
 const PRICE=[120,220,400,650,1000],MAX=3;
 const all=[...Object.keys(STORY),...DRAWN];
 const SAY={hammer:'한 칸을 콕!',pin:'나비가 목표로 날아가요',cross:'가로세로 한 줄씩 펑!',magnet:'같은 색을 모두 펑!',bomb:'둘레 아홉 칸 펑!',
   shuffle:'조각을 다시 섞어요',brush:'이웃 칸을 같은 색으로 칠해요',clock:'손길이 세 번 늘어요',wand:'무지개 조각을 만들어요'};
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
 function sheet(S,{img,ui,stage=null,goal='',starting=false,won=null,focus=null}={}){
   const info=HavenWork.toolInfo,b=box(S),from=pool(S,starting?stage:null),bag=packed(S,starting?stage:null),max=slots(S),news=fresh(S);
   const cost=price(S),taught=starting?lesson(stage):null,waiting=ready(S).length,rest=left(S).length,rich=b.tickets||(S.market?.coins||0)>=cost;
   const slot=i=>{
     const k=bag[i];
     return i>=max?'<button class="tbSlot locked" data-act="grow">'+ui('lock')+'<small>주머니 사기</small></button>':
       k?'<div class="tbSlot">'+icon(k)+'<b>'+info.names[k]+'</b></div>':'<div class="tbSlot empty"><span>＋</span></div>'
   };
   const card=k=>{
     const on=bag.includes(k),known=k in STORY||b.own.includes(k);
     if(!from.includes(k))return '<div class="tbCard none"><span class="gearIcon '+(known?k:'mystery')+'"></span><b>'+(known?info.names[k]:'?')+'</b><small>'+(k in STORY?'편지 '+STORY[k]+'통':known?'곧 써요':'뽑기')+'</small></div>';
     return '<button class="tbCard'+(on?' on':'')+'" data-act="toolPick" data-key="'+k+'" aria-pressed="'+on+'" aria-label="'+info.names[k]+' · 충전 '+info.prices[k]+'칸 · '+SAY[k]+'">'+
       (news.includes(k)?'<em>새 도구</em>':'')+icon(k)+'<b>'+info.names[k]+'</b><span class="pips">'+'<i></i>'.repeat(info.prices[k])+'</span></button>'
   };
   const about=[focus,taught,bag[0]].find(k=>k&&from.includes(k));
   const drawing=rest?'<div class="tbDraw"><div><b>도구 뽑기</b><small>'+(waiting?rich?'새 도구가 꼭 나와요':'가게에서 금화를 벌어요':'도구 주머니를 키워요')+'</small></div>'+
     (waiting?'<button class="mini'+(rich?' green':'')+'" data-act="toolDraw"'+(rich?'':' disabled')+'>'+(b.tickets?ui('ticket')+b.tickets+'장':img('coin')+cost.toLocaleString('en-US'))+'</button>':'<button class="mini" data-act="grow">키우기</button>')+'</div>':'';
   return '<section class="toolbox"'+(starting?' data-starting':'')+'><h2 id="sheetTitle">'+(starting?'도구를 골라요':'도구 상자')+'</h2>'+
     (won?'<div class="tbWon" role="status"><i></i>'+icon(won)+'<b>'+info.names[won]+'</b><small>'+SAY[won]+'</small></div>':'')+
     (starting&&goal?'<p class="sub">'+goal+'</p>':'')+
     '<div class="tbSlots">'+[0,1,2].map(slot).join('')+'</div>'+
     (about&&!won?'<div class="tbTip">'+icon(about)+SAY[about]+'</div>':'')+
     (starting?'<button class="big green tbStart" data-act="toolStart">시작 ›</button>':'')+
     '<div class="tbGrid">'+(starting?all.filter(k=>from.includes(k)):all).map(card).join('')+'</div>'+(starting&&letters(S)<10?'':drawing)+'</section>'
 }
 return Object.freeze({STORY,DRAWN,PRICE,MAX,init,box,owned,slots,charges,pool,packed,toggle,left,ready,price,draw,ticket,fresh,see,asks,sheet})
})();
