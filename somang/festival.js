// A festival needs both shop customers and puzzle combos. Each reward is recorded
// as soon as it is chosen so leaving the celebration never loses a prize.
(() => {
 'use strict';
 const pairs=[1,0,3,8,4,9];
 const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=18.5;
 function ensure(town){
   return town.fair??={count:0,hearts:0,sparks:0,special:0,stars:0,party:null};
 }
 function needs(f){
   return [Math.min(48,12+f.count*6),Math.min(10,4+f.count)];
 }
 function ready(f){
   const [h,s]=needs(f);
   return f.hearts>=h&&f.sparks>=s&&!f.party;
 }
 function win(town,peak){
   const f=ensure(town);
   f.sparks=Math.min(needs(f)[1],f.sparks+Math.max(1,peak||1));
 }
 function seed(town,r){
   const f=ensure(town);
   if(!f.stars||r.gift)return;
   f.stars--;r.gift=true;
   r.board[24].p='rainbow';
 }
 function start(f,key){
   if(!ready(f)||![0,1].includes(key))return false;
   if(key)f.stars+=2;else f.special+=10;
   f.count++;f.hearts=f.sparks=0;
   f.party={key,seen:0};
   return true;
 }
 function gift(town,index){
   const f=ensure(town),p=f.party;
   if(!p||![0,1,2].includes(index)||p.seen&(1<<index))return 0;
   p.seen|=1<<index;
   const n=[5,10,15][(index+f.count)%3];
   town.coins+=n;
   return n;
 }
 function add(town,amount){
   const f=ensure(town);
   f.hearts=Math.min(needs(f)[0],f.hearts+amount);
 }
 function run({town,world,screen,shops,decor,img,names,item,btn,ok,modal,home,save,quiet,sound,celebrate,tip,money}){
   const f=ensure(town),launch=screen.querySelector('.fairButton');
   const pairAt=(id,i)=>town.decor.some((value,j)=>value===pairs[id]&&close(shops[i],decor[j]));
   function match(type,i){
     if(type<6)return pairAt(type,i);
     return town.shops.some((s,j)=>s&&pairs[s.id]===type-6&&close(shops[j],decor[i]));
   }
   function status(){
     const [h,s]=needs(f),now=ready(f)||!!f.party;
     const fill=Math.round(50*(f.hearts/h+f.sparks/s));
     launch.hidden=!town.wins;
     launch.classList.toggle('ready',now);
     launch.style.setProperty('--fill',(now?100:fill)+'%');
     launch.querySelector('span').textContent=f.party?'선물':now?'잔치 열기':'잔치';
     launch.setAttribute('aria-label',f.party?'잔치 선물 받기':now?'소망 나눔 잔치 열기':'잔치 준비 '+fill+'%');
     screen.classList.toggle('fairReady',!!now);
   }
   function payment(r,isTip){
     const was=ready(f),i=town.shops.findIndex(s=>s?.id===r.id);
     const linked=i>=0&&pairAt(r.id,i);
     add(town,isTip||linked?2:1);
     if(!isTip&&linked)r.pair=true;
     status();
     if(!was&&ready(f)&&screen.dataset.guide==='free')tip('잔치 준비 끝! 위쪽 열기구를 눌러 봐요.');
     return linked;
   }
   const booked=()=>[f.special?'다음 '+f.special+'번 판매에 5코인씩 추가':'',f.stars?'새 퍼즐 '+f.stars+'판에 무지개 조각':''].filter(Boolean).join(' · ');
   function scene(){
     const p=f.party;
     const line=p.key?'별빛 소풍':'나눔 장터';
     const guests=Array.from({length:4},(_,i)=>{
       const k=(i+f.count-1)%Math.min(8,4+[4,12,24,40].filter(t=>town.totalSales>=t).length);
       return '<i class="feastPal" style="--row:'+k%4*100/3+'%;--i:'+i+';background-image:url(art/'+(k<4?'restpals':'restguests')+'.webp)"></i>';
     }).join('');
     const balloons=[0,1,2].map(i=>'<button class="airship" data-park="fairGift" data-pick="'+i+'" aria-label="'+(i+1)+'번째 열기구 선물" '+(p.seen&1<<i?'hidden':'')+'>'+img('festival'+((i+p.key)%2))+'</button>').join('');
     const result=p.key?'새 퍼즐 두 판에 무지개가 생겨요!':'다음 열 번은 5코인씩 더 받아요!';
     modal(line+'에 오신 걸 환영해요!', '<div class="fairStage '+(p.key?'night':'day')+'"><div class="airships">'+balloons+'</div>'+
       '<div class="dance">'+img('festival2')+guests+'<b>'+img('fire')+'</b></div></div>'+
       '<p class="fairLine">'+(p.seen===7?'열기구 선물 +30코인!': '열기구 세 대를 톡 눌러 선물을 받아요.')+'</p><p>'+result+'</p>',p.seen===7?ok('fairEnd','마을로 돌아가기'):'');
     const panel=screen.querySelector('#parkPanel');
     panel.className='fairShow';
     if(!quiet()){
       const b=panel.querySelector('.fairStage').getBoundingClientRect();
       celebrate(b.left+b.width*.17,b.top+b.height*.46,82);
       celebrate(b.left+b.width*.84,b.top+b.height*.35,85);
     }
   }
   function show(){
     if(f.party){scene();return}
     const [hearts,sparks]=needs(f);
     const meter=(label,icon,n,max,how)=>'<div class="fairMeter">'+img(icon)+'<section><b>'+label+'<strong>'+n+' / '+max+'</strong></b><i><span style="width:'+100*n/max+'%"></span></i><p>'+how+'</p></section></div>';
     const links=town.shops.map((s,i)=>s?'<div>'+item(s.id)+names[s.id]+' + '+item(pairs[s.id]+6)+names[pairs[s.id]+6]+'<b>'+(pairAt(s.id,i)?'완성':'배치')+'</b></div>':'').join('');
     const intro='<div class="fairIntro">'+img('festival0')+'<p>'+(ready(f)?'친구들이 모였어요! 이번 잔치에서 어떤 선물을 나눌까요?':'친구들의 하트와 퍼즐에서 모은 불꽃으로 다 같이 잔치를 열어요.')+'</p></div>';
     const options='<div class="partyChoices">'+btn('fairStart',img('goods0')+'<b>나눔 장터</b><span>다음 판매 10번<br>매번 5코인 추가</span>','',0)+btn('fairStart',img('tile1')+'<b>별빛 소풍</b><span>새 퍼즐 2판<br>무지개로 시작</span>','',1)+'</div>';
     const goals=meter('친구의 하트','tile0',f.hearts,hearts,'구매할 때 1개, 팁을 주면 2개 더!')+meter('열정 불꽃','fire',f.sparks,sparks,'퍼즐을 깨면 그 판의 최고 콤보만큼 받아요.')+
       '<details class="fairPairs"><summary>가게 옆에 장식을 놓으면 하트 두 배</summary>'+links+'<p>꾸미기에서 하트가 뜨는 자리를 골라요.</p></details>';
     modal((f.count+1)+'번째 소망 나눔 잔치',intro+(ready(f)?options:goals)+(booked()?'<p class="booked">'+booked()+'</p>':''),ready(f)?'':ok('fairDecor','꾸미기','','blue')+ok('order','주문 퍼즐'));
   }
   function action(op,i,b){
     if(op==='festival'){show();return true}
     if(op==='fairStart'){
       if(start(f,i)){save();status();sound('win');scene()}
       return true;
     }
     if(op==='fairGift'){
       const n=gift(town,i);
       if(!n)return true;
       const box=b.getBoundingClientRect();
       b.disabled=true;save();money();sound('mail');
       celebrate(box.left+box.width/2,box.top+box.height*.52,88);
       b.replaceChildren();b.classList.add('popped');b.textContent='+'+n;
       if(f.party.seen===7){
         const p=screen.querySelector('.fairLine');
         p.textContent='열기구 선물 +30코인!';
         p.parentElement.insertAdjacentHTML('beforeend','<div class="actions">'+ok('fairEnd','마을로 돌아가기')+'</div>');
         sound('win');
       }
       return true;
     }
     if(op==='fairEnd'||op==='cancelPanel'&&f.party?.seen===7&&screen.querySelector('.fairShow')){
       f.party=null;save();status();home();tip(booked());return true;
     }
     return false;
   }
   status();
   return {status,payment,match,action,booked};
 }
 globalThis.Festival={run,seed,ensure,win,start,gift,needs,ready,add,pairs};
})();
