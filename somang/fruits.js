// 열매 나무: nine fruits ripen from the way the player plays — helping friends,
// joyful combos, finishing calmly, trying again. A good tree is known by its
// fruit, so the tree only grows; nothing here can be lost or taken back.
// 아침 만나: a small gift the first time the village is opened each day.
(() => {
 'use strict';
 // stat: which counter grows the fruit. goal: three ripening steps.
 const FRUITS=[
   {id:'love',virtue:'사랑',fruit:'석류',shape:'pomegranate',color:'#e6435a',stat:'wins',goal:[5,20,50],
     how:'퍼즐을 완성해 친구를 도와요',unit:'번 도움'},
   {id:'joy',virtue:'희락',fruit:'포도',shape:'grape',color:'#8f5bd6',stat:'best',goal:[3,5,8],
     how:'콤보를 길게 이어 가요',unit:'콤보 최고 기록'},
   {id:'peace',virtue:'화평',fruit:'감람',shape:'olive',color:'#7fa03a',stat:'calm',goal:[3,10,25],
     how:'망치·번개·섞기 없이 완성해요',unit:'번 도구 없이'},
   {id:'patience',virtue:'오래 참음',fruit:'무화과',shape:'fig',color:'#a0577a',stat:'patience',goal:[1,5,15],
     how:'다시 도전하거나 은혜의 세 걸음으로 끝까지 해내요',unit:'번 다시 일어섬'},
   {id:'kindness',virtue:'자비',fruit:'대추야자',shape:'date',color:'#c9772e',stat:'orders',goal:[3,10,30],
     how:'손님의 주문 퍼즐을 완성해요',unit:'번 주문 배달'},
   {id:'goodness',virtue:'양선',fruit:'사과',shape:'apple',color:'#e9352f',stat:'duets',goal:[3,15,40],
     how:'특수 조각끼리 바꿔 합주를 터뜨려요',unit:'번 합주'},
   {id:'faith',virtue:'충성',fruit:'아몬드',shape:'almond',color:'#d6b27a',stat:'days',goal:[2,7,20],
     how:'날마다 마을에 들러 만나를 받아요',unit:'일 방문'},
   {id:'gentle',virtue:'온유',fruit:'참외',shape:'melon',color:'#f1c232',stat:'saved',goal:[20,80,200],
     how:'이동을 아껴서 완성해요',unit:'번 이동 아낌'},
   {id:'control',virtue:'절제',fruit:'밀 이삭',shape:'wheat',color:'#e0a73c',stat:'frugal',goal:[1,6,15],
     how:'이동을 5번 이상 남기고 완성해요',unit:'번 여유 있게'}
 ];
 const STEP=['아직 싹','꽃이 피었어요','열매가 맺혔어요','잘 익었어요'];
 const REWARD=[null,{coins:15,hammers:0},{coins:30,hammers:1},{coins:60,hammers:2}];
 const MANNA=[{coins:10},{coins:15},{coins:20,hammers:1},{coins:25},{coins:30},{coins:35},{coins:50,hammers:2}];

 function ensure(state){
   const f=state.fruits??={};
   f.c??={};
   for(const k of ['wins','calm','patience','orders','duets','days','saved','frugal'])if(!Number.isFinite(f.c[k]))f.c[k]=0;
   f.tier??={};
   if(!Number.isFinite(f.streak))f.streak=0;
   if(!Number.isFinite(f.run))f.run=0;
   // A journey that began before the tree existed keeps credit for its puzzles.
   if(!f.seeded){
     f.seeded=true;
     f.c.wins=Math.max(f.c.wins,state.done|0);
     f.c.orders=Math.max(f.c.orders,state.town?.orders|0);
   }
   return f;
 }
 const value=(state,fruit)=>fruit.stat==='best'?(state.best||0):ensure(state).c[fruit.stat];
 const tierOf=(v,goal)=>goal.filter(g=>v>=g).length;

 function grant(state,reward){
   if(!reward)return;
   if(state.town)state.town.coins=(state.town.coins||0)+reward.coins;
   if(reward.hammers)state.extraHammers=(state.extraHammers||0)+reward.hammers;
 }
 // Ripen every fruit whose counter passed a step. Rewards are paid once.
 function check(state){
   const f=ensure(state),ripe=[];
   for(const fruit of FRUITS){
     const now=tierOf(value(state,fruit),fruit.goal),was=f.tier[fruit.id]||0;
     for(let t=was+1;t<=now;t++){grant(state,REWARD[t]);ripe.push({fruit,tier:t,reward:REWARD[t]})}
     f.tier[fruit.id]=Math.max(was,now);
   }
   return ripe;
 }
 function record(state,event){
   const f=ensure(state),c=f.c;
   if(event.type==='win'){
     c.wins++;f.run++;
     if(!event.tools)c.calm++;
     if(event.retried)c.patience++;
     if(event.order)c.orders++;
     c.saved+=Math.max(0,event.left|0);
     if(event.left>=5)c.frugal++;
   }else if(event.type==='duet')c.duets++;
   return check(state);
 }
 // Wins in a row pay a little more each time, up to 25 coins.
 function runBonus(state){
   const f=ensure(state);
   if(f.run<2)return null;
   const coins=Math.min(25,5*(f.run-1));
   if(state.town)state.town.coins=(state.town.coins||0)+coins;
   return {run:f.run,coins};
 }
 function breakRun(state){ensure(state).run=0}
 const dayKey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 function daily(state,now=new Date()){
   const f=ensure(state),today=dayKey(now);
   if(f.day===today)return null;
   const yesterday=dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1));
   f.streak=f.day===yesterday?f.streak+1:1;
   f.day=today;f.c.days++;
   const reward=MANNA[(f.streak-1)%MANNA.length];
   grant(state,reward);
   return {streak:f.streak,reward,ripe:check(state)};
 }
 // The fruit nearest to ripening, for a gentle "one more" nudge.
 function next(state){
   let best=null;
   for(const fruit of FRUITS){
     const v=value(state,fruit),t=tierOf(v,fruit.goal);
     if(t>=3)continue;
     const goal=fruit.goal[t],left=goal-v,share=left/goal;
     if(!best||share<best.share)best={fruit,v,goal,left,share,tier:t};
   }
   return best;
 }

 // ---------------------------------------------------------------- drawing
 function art(fruit,tier,size=1){
   const c=tier?fruit.color:'#c9c2ad',leaf=tier?'#4f9a3a':'#b4b39a',shine='#ffffffb0';
   const s=tier>=3?'<path class="glow" d="M24 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff6a8"/>':'';
   let body;
   switch(fruit.shape){
     case 'grape':body=[[18,18],[28,18],[23,26],[13,26],[33,26],[18,34],[28,34],[23,41]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5.6" fill="'+c+'"/><circle cx="'+(x-1.6)+'" cy="'+(y-1.8)+'" r="1.5" fill="'+shine+'"/>').join('');break;
     case 'olive':body='<ellipse cx="24" cy="29" rx="10" ry="14" fill="'+c+'"/><ellipse cx="20" cy="24" rx="3" ry="5" fill="'+shine+'"/>';break;
     case 'fig':body='<path d="M24 14c-3 4-13 10-13 20a13 11 0 0026 0c0-10-10-16-13-20z" fill="'+c+'"/><ellipse cx="19" cy="31" rx="3" ry="5" fill="'+shine+'"/>';break;
     case 'date':body='<ellipse cx="24" cy="29" rx="8" ry="15" fill="'+c+'"/><path d="M24 16v26" stroke="#00000022" stroke-width="2"/><ellipse cx="21" cy="24" rx="2" ry="5" fill="'+shine+'"/>';break;
     case 'almond':body='<path d="M24 12c9 8 11 18 0 32-11-14-9-24 0-32z" fill="'+c+'"/><path d="M24 16c-2 8-2 16 0 24" stroke="#8a5f2a55" stroke-width="2" fill="none"/>';break;
     case 'melon':body='<ellipse cx="24" cy="30" rx="15" ry="12" fill="'+c+'"/>'+[14,20,26,32].map(x=>'<path d="M'+x+' 19q2 11 0 22" stroke="#4f9a3a66" stroke-width="2" fill="none"/>').join('')+'<ellipse cx="18" cy="25" rx="4" ry="3" fill="'+shine+'"/>';break;
     case 'wheat':body='<path d="M24 46V14" stroke="'+(tier?'#b8862b':'#aaa38c')+'" stroke-width="2.4"/>'+[16,22,28,34].map(y=>'<ellipse cx="19" cy="'+y+'" rx="4" ry="6.5" transform="rotate(-28 19 '+y+')" fill="'+c+'"/><ellipse cx="29" cy="'+y+'" rx="4" ry="6.5" transform="rotate(28 29 '+y+')" fill="'+c+'"/>').join('');break;
     case 'apple':body='<path d="M24 18c-6-5-15-2-15 9 0 10 7 17 11 17 2 0 3-1 4-1s2 1 4 1c4 0 11-7 11-17 0-11-9-14-15-9z" fill="'+c+'"/><ellipse cx="17" cy="26" rx="3" ry="5" fill="'+shine+'"/>';break;
     default:body='<circle cx="24" cy="29" r="14" fill="'+c+'"/><path d="M19 15l2 4 3-4 3 4 2-4" fill="'+c+'" stroke="'+c+'" stroke-width="2"/><circle cx="19" cy="24" r="3.4" fill="'+shine+'"/>';
   }
   const stem=fruit.shape==='wheat'?'':'<path d="M24 16c0-4 1-7 3-9" stroke="#7a4a1c" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M26 9c5-4 10-3 12 0-4 3-9 3-12 0z" fill="'+leaf+'"/>';
   return '<svg class="fruitArt tier'+tier+'" viewBox="0 0 48 48" width="'+(2.6*size)+'em" height="'+(2.6*size)+'em" aria-hidden="true">'+stem+body+s+'</svg>';
 }
 const coinText=r=>r?'+'+r.coins+'코인'+(r.hammers?' · 망치 +'+r.hammers:''):'';

 function panel(state){
   ensure(state);
   const total=FRUITS.reduce((n,f)=>n+(ensure(state).tier[f.id]||0),0);
   // Fruit positions on the crown of the tree.
   const spots=[[50,16],[31,24],[69,24],[20,40],[41,36],[60,36],[80,40],[34,52],[66,52]];
   const tree='<div class="fruitTree" aria-hidden="true"><svg viewBox="0 0 100 80" class="crown"><path d="M46 79c2-12 1-20-3-28h14c-4 8-5 16-3 28z" fill="#8a5527"/>'+
     '<ellipse cx="50" cy="36" rx="46" ry="30" fill="#5fae4b"/><ellipse cx="38" cy="28" rx="22" ry="15" fill="#79c45a"/><ellipse cx="66" cy="44" rx="20" ry="13" fill="#4f9a3a"/></svg>'+
     FRUITS.map((f,i)=>'<span style="left:'+spots[i][0]+'%;top:'+spots[i][1]+'%">'+art(f,state.fruits.tier[f.id]||0,.85)+'</span>').join('')+'</div>';
   const rows=FRUITS.map(f=>{
     const v=value(state,f),t=state.fruits.tier[f.id]||0,goal=f.goal[Math.min(t,2)];
     const pct=t>=3?100:Math.round(Math.min(1,v/goal)*100);
     return '<div class="fruitRow tier'+t+'">'+art(f,t)+'<div><b>'+f.virtue+'의 열매 <small>'+f.fruit+' · '+STEP[t]+'</small></b>'+
       '<span>'+f.how+'</span><i><u style="width:'+pct+'%"></u></i><small>'+(t>=3?'다 익었어요! '+v+f.unit:v+' / '+goal+' '+f.unit+' · 다음 보상 '+coinText(REWARD[t+1]))+'</small></div></div>';
   }).join('');
   const f=state.fruits,streak=f.streak||0;
   const week=MANNA.map((m,i)=>'<span class="'+(i<((streak-1)%7+1)&&streak?'got':'')+'">'+(i+1)+'일<b>'+m.coins+(m.hammers?'<em>+망치</em>':'')+'</b></span>').join('');
   return tree+'<p class="fruitLead">좋은 나무는 좋은 열매를 맺어요. 퍼즐을 하는 습관마다 열매가 자라요. <b>익은 열매 '+total+' / 27</b></p>'+
     '<div class="mannaWeek" aria-label="아침 만나 '+streak+'일 연속">'+week+'</div>'+
     '<p class="fruitFoot">아침 만나: 하루에 한 번 마을에 오면 받아요. 날마다 이어 오면 선물이 커져요. 지금 '+streak+'일째.</p>'+
     '<div class="fruitList">'+rows+'</div><p class="fruitFoot">사랑과 희락과 화평과 오래 참음과 자비와 양선과 충성과 온유와 절제 · 갈라디아서 5장 22-23절</p>';
 }

 // Small floating cards that never block a tap. Inside an open dialog they
 // are placed in the dialog so the top layer cannot hide them.
 let queue=[],showing=false;
 function toast(cards,{sound,celebrate}={}){
   queue.push(...cards.map(card=>({card,sound,celebrate})));
   if(!showing)pump();
 }
 function pump(){
   const job=queue.shift();
   if(!job){showing=false;return}
   showing=true;
   const host=document.querySelector('dialog[open]')||document.getElementById('game')||document.body;
   const el=document.createElement('div');
   el.className='fruitToast'+(job.card.kind?' '+job.card.kind:'');
   el.setAttribute('role','status');
   el.innerHTML=job.card.html;
   host.append(el);
   try{job.sound?.(job.card.sound||'buddy')}catch{}
   if(job.card.kind==='ripe'){
     const r=el.getBoundingClientRect();
     try{job.celebrate?.(r.left+r.width/2,r.top+r.height/2,90)}catch{}
   }
   const life=job.card.ms||3200;
   setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();pump()},380)},life);
 }
 function ripeCards(list){
   return list.map(({fruit,tier,reward})=>({kind:'ripe',sound:'buddy',ms:3400,
     html:art(fruit,tier,1.2)+'<div><small>열매 나무 · '+STEP[tier]+'</small><b>'+fruit.virtue+'의 열매</b><span>'+coinText(reward)+'</span></div>'}));
 }
 function mannaCard(gift){
   const r=gift.reward;
   return {kind:'manna',sound:'sale',ms:3600,
     html:'<span class="mannaIcon" aria-hidden="true"><i></i><i></i><i></i></span><div><small>아침 만나 · '+gift.streak+'일째</small><b>'+(gift.streak>1?gift.streak+'일 연속으로 왔어요!':'오늘도 반가워요!')+'</b><span>'+coinText(r)+'</span></div>'};
 }
 function runCard(bonus){
   return {kind:'run',sound:'sale',ms:2600,
     html:'<span class="runFlame" aria-hidden="true">'+bonus.run+'</span><div><small>연속 성공</small><b>'+bonus.run+'번 연속으로 해냈어요!</b><span>보너스 +'+bonus.coins+'코인</span></div>'};
 }
 function nudgeCard(state){
   const n=next(state);
   if(!n||n.left>2)return null;
   return {kind:'nudge',sound:'chain',ms:2800,
     html:art(n.fruit,n.tier,1)+'<div><small>열매 나무</small><b>'+n.fruit.virtue+'의 열매까지 '+n.left+(n.fruit.stat==='best'?'콤보':n.fruit.stat==='saved'?'번 아낌':n.fruit.stat==='days'?'일':'번')+'!</b><span>'+n.fruit.how+'</span></div>'};
 }
 globalThis.FruitTree=Object.freeze({FRUITS,ensure,record,daily,check,next,panel,art,toast,ripeCards,mannaCard,nudgeCard,runBonus,breakRun,runCard});
})();
