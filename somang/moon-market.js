// 달빛 야시장. One saved shift spans three waves. Cooking consumes free
// fire, never shop inventory. Only an explicit restock spends town materials.
(() => {
 'use strict';
 const menu=[
   ['딸기빵','goods0','bakery','wheat'],
   ['포도 주스','goods3','juice','fruit'],
   ['별사탕','goods4','observatory','water']
 ];
 const signs=[
   ['shop0','포근한 화덕','첫 손님을 맞을 때 불꽃 1회 추가',0],
   ['deco7','짝꿍 리본','주문을 이을 때마다 금화 1개 더',6],
   ['deco10','달맞이 잔치','셋 모두 대접할 때마다 금화 2개 더',15]
 ];
 const phases=['초저녁','달맞이','별이 총총'];
 const cheer=['한 입에 쏙!','달콤해!','또 올게!','와아!','냠냠~','고마워!','반짝반짝!','포근해!'];
 const shuffled=a=>{
   const out=a.slice();
   for(let i=out.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[out[i],out[k]]=[out[k],out[i]]}
   return out;
 };
 function newNight(n,sign,stock){
   const folks=shuffled([0,1,2,3,4,5,6,7]),order=shuffled([0,1,2]);
   // First night is a guaranteed six-batch lesson. Later, double orders
   // and triangles offer different ways to connect dishes across waves.
   const waves=phases.map((_,i)=>{
     const a=order[i],b=order[(i+1)%3],c=order[(i+2)%3];
     const trio= n===0||i===0&&n===1 ? [[a],[b],[a,b]]
        : i===2&&n>=2 ? [[a,b],[b,c],[c,a]]
        : ((i+n)%2 ? [[a],[a,b],[b,c]] : [[b,b],[a,b],[a]]);
     const star=n>0?Math.floor(Math.random()*3):-1;
     return shuffled(trio).map((list,k)=>({
       list,who:folks[(i*3+k)%8],paid:0,star:k===star
     }));
   });
   return {sign,stock,waves,wave:0,fire:2+Number(!sign),extra:0,
     served:0,links:0,perfect:0,stars:0,last:[],undo:[]};
 }
 function needed(list,stock){
   return list.find((v,k)=>stock[v]<=list.slice(0,k).filter(x=>v===x).length);
 }
 const linked=(r,o)=>r.last.some(k=>o.list.includes(k));
 const starFirst=(r,o)=>o.star&&r.waves[r.wave].every(x=>!x.paid);
 const tip=(r,o)=>1+(linked(r,o)?1+Number(r.sign===1):0)+Number(starFirst(r,o));
 const total=r=>r.served+r.links*(1+Number(r.sign===1))+r.perfect*(1+2*Number(r.sign===2))+r.stars;
 function create({S,img,save,sheet,render,celebrate,goWork,canPay,pay,back,notify,placeOf}){
   const {RES,FOLK}=HavenData;
   const m=S.moon={night:0,guests:0,best:0,sign:0,shift:null,receipt:null,...S.moon};
   const supplies=()=>menu.map(item=>Number(placeOf(item[2])>=0));
   const summary=()=>m.shift?phases[m.shift.wave]+' · 손님 '+m.shift.served+'명':
     m.night?'누적 손님 '+m.guests+'명 · 최고 '+m.best+'금화':'첫 가게 열기 · 무료';
   const goods=k=>img(menu[k][1],'mnDish',menu[k][0]);
   const money=n=>img('coin','mnCoin','금화')+n;
   const fire=n=>'<i class="mnFire" aria-hidden="true"></i> 불꽃 '+n+'회';
   const pal=k=>'<i aria-hidden="true" class="sprite mn-'+FOLK[k].sheet+'" style="--row:'+FOLK[k].row+'"></i>';
   const btn=(act,label,k='',cls='',off=false,aria='')=>'<button class="'+cls+'" data-moon="'+act+'" data-k="'+k+'"'+
     (off?' disabled':'')+(act==='sign'?' aria-pressed="'+(k===m.sign)+'"':'')+(aria?' aria-label="'+aria+'"':'')+'>'+label+'</button>';
   const sky=()=>'<div class="mnStars" aria-hidden="true"><i></i><b>✦</b><b>✧</b><b>✦</b><b>✦</b></div>'+
     '<div class="mnLights" aria-hidden="true">'+[1,2,3,4,5,6,7,8].map(()=>'<i></i>').join('')+'</div>';
   const stage=()=>'<div class="mnStage">'+sky()+
     img('deco10','mnFerris')+img('deco5','mnTree')+
     '<div class="mnStand"><i></i>'+img('dream','mnDream')+
     '<div>'+menu.map((_,k)=>goods(k)).join('')+'</div></div>'+
     '<div class="mnPass">'+pal(m.night%8)+pal((m.night+2)%8)+pal((m.night+4)%8)+'</div></div>';
   let view='intro',note='',focus=-1,flash=-1;
   function intro(){
     const extra=supplies().map((v,k)=>v?goods(k):'').join('');
     const pick=signs.map(([pic,name,line,threshold],k)=>{
       const locked=m.guests<threshold;
       return btn('sign',img(pic)+'<span><b>'+name+'</b><small>'+(locked?'손님 '+(threshold-m.guests)+'명 더 대접하면 열려요':line)+'</small></span>'+
         '<strong>'+(locked?'잠김':m.sign===k?'✓':'')+'</strong>',k,'mnSign'+(m.sign===k?' chosen':''),locked);
     }).join('');
     return '<div>'+stage()+'<p class="mnBrief"><b>오늘 밤은 어떤 간판을 걸까요?</b>'+
       '간식을 만들고 손님을 톡! 세 팀이 찾아와요.<br>같은 간식이 든 주문을 잇고 팁을 받아요.</p></div>'+
       '<div class="mnStack">'+pick+'<p class="mnTip">'+
       (extra?'우리 가게에서 '+extra+' 한 개씩 도착!':'빵집 · 주스 가게 · 천문대를 지으면 간식이 와요.')+'</p>'+
       btn('start',(m.night+1)+'번째 밤 열기 · 무료','','mnGo')+'</div>';
   }
   function receipt(){
     const r=m.receipt;
     return '<div>'+stage()+'<div class="mnWin"><b>'+(r.served===9?'아홉 손님 모두 활짝!':r.served?'달콤한 밤이었어요!':'내일 또 만나요!')+
       '</b><strong>'+money('+'+r.gold)+'</strong><small>'+(r.gift?r.gift+' · ':'')+'마을 금화 '+S.market.coins+'개 · 최고 '+m.best+'개</small></div></div>'+
       '<div class="mnStack"><div class="mnSlip"><b>'+m.night+'번째 밤 · '+signs[r.sign][1]+'</b>'+
       ['대접한 손님 '+r.served+'명','짝꿍 주문 '+r.links+'번','한 팀 모두 대접 '+r.perfect+'번'].map((text,i)=>
         '<div>'+text+'<b>'+money([r.served,r.links*(r.sign===1?2:1),r.perfect*(r.sign===2?3:1)][i])+'</b></div>').join('')+
       (r.stars?'<div>별 손님 먼저 대접 '+r.stars+'번<b>'+money(r.stars)+'</b></div>':'')+
       '</div><p class="mnTip">'+(r.unlock?'새 간판을 열었어요! '+r.unlock:'지금까지 '+m.guests+'명에게 간식을 선물했어요.')+'</p>'+
       btn('again','내일 밤 준비하기','','mnGo')+'</div>';
   }
   function forecast(r){
     const next=r.waves[r.wave+1];
     if(!next)return '마지막 손님이에요. 남은 간식은 나눠 먹어요!';
     return '다음 팀 '+menu.map((_,k)=>{const n=next.flatMap(o=>o.list).filter(v=>v===k).length;
       return n?goods(k)+'×'+n:''}).join(' ')+' · 불꽃 +2회';
   }
   function queue(r){
     return '<div class="mnQueue">'+sky()+'<div class="mnGuests">'+r.waves[r.wave].map((o,i)=>{
       const yes=needed(o.list,r.stock)===undefined,match=linked(r,o);
       const label=o.paid?cheer[o.who]:o.list.map(goods).join('');
       return btn('serve','<span class="mnOrder">'+label+'</span>'+pal(o.who)+
         '<span class="mnFee">'+(o.paid?'♥ +'+o.paid:(match?'짝꿍 ':'')+money(tip(r,o)))+'</span>',i,
         'mnGuest '+(o.paid?'done':yes?'ready':'')+(starFirst(r,o)?' star':'')+(match&&!o.paid?' match':'')+(flash===i?' jump':''),!!o.paid,
         FOLK[o.who].name+(o.paid?' 대접 완료':(starFirst(r,o)?' 별 손님 ':' ')+o.list.map(j=>menu[j][0]).join(' · ')+
           ' 주문, 금화 '+tip(r,o)+'개, '+(yes?'대접하기':'간식 부족')));
     }).join('')+'</div></div>';
   }
   const cost=k=>({[menu[k][3]]:4});
   function bottom(r,done){
     if(view==='skip')return '<div class="mnConfirm"><b>아직 기다리는 손님이 있어요.</b><small>남은 불꽃과 간식은 다음 팀에도 쓸 수 있어요.</small>'+
       btn('resume','더 대접하기','','mnGo')+btn('confirm',r.wave===2?'이대로 마감하기':'다음 팀 맞이하기','','mnText')+'</div>';
     if(view==='more')return '<div class="mnConfirm"><b>재료 4개로 불꽃 1회 충전</b><small>오늘 남은 충전 '+(2-r.extra)+'회 · 누르면 바로 사용해요</small>'+
       '<div class="mnExtra">'+menu.map((x,k)=>{
         const res=RES.find(g=>g.id===x[3]),ok=canPay(cost(k));
         return btn(ok?'buy':'gather',img(res.gem)+'<b>'+res.name+' '+S.res[res.id]+'개</b><small>'+(ok?'4개 쓰기':'모으러 가기 ›')+'</small>',k,ok?'pay':'');
       }).join('')+'</div>'+btn('resume','가게로 돌아가기','','mnText')+'</div>';
     return '<div class="mnMake"><div class="mnBar"><b>'+fire(r.fire)+'</b>'+
       btn('undo','↶ 되돌리기','','mnUndo',!r.undo.length)+'</div>'+
       '<div class="mnRecipes">'+menu.map(([n],i)=>btn('cook',goods(i)+'<strong>'+r.stock[i]+'</strong><b>'+n+'</b><small>2개 만들기</small>',i,
         focus===i?'guide':'',done||!r.fire,n+' '+r.stock[i]+'개 보유, 2개 만들기')).join('')+'</div></div>'+
       '<div class="mnCmd">'+btn('more',r.extra>=2?'충전 완료':'불꽃 충전','','mnAlt',done||r.extra>=2)+
       btn('next',r.wave===2?'오늘 밤 정산':'다음 팀 ›','','mnGo'+(done?'':' soft'))+'</div>';
   }
   function play(r){
     const done=r.waves[r.wave].every(o=>o.paid);
     const ready=r.waves[r.wave].some(o=>!o.paid&&needed(o.list,r.stock)===undefined);
     const intro=done?'모두 배불러요! 한 팀 보너스 +'+(r.sign===2?3:1)+'금화':
       (r.fire||ready)&&r.waves[r.wave].some(o=>starFirst(r,o))?'★ 손님부터 대접하면 금화 1개를 더 받아요!':
       ready?'초록 말풍선 손님을 톡! 짝꿍 주문은 팁이 붙어요.':
       r.fire?'불꽃 1회로 원하는 간식을 2개씩 만들어요.':'되돌리기, 불꽃 충전 또는 다음 단계를 골라요.';
     const last=r.last.length?'방금 '+r.last.map(goods).join('')+' · ':'';
     return '<div><div class="mnStats"><b>'+phases[r.wave]+' '+(r.wave+1)+'/3</b><span>손님 '+r.served+'/9</span><b>'+money(total(r))+'</b></div>'+
       queue(r)+'<div class="mnForecast">'+forecast(r)+'</div></div>'+
       '<div class="mnStack"><div class="mnNotice" role="status">'+(note||intro)+'</div>'+
       '<div class="mnTip">'+last+signs[r.sign][1]+' · 짝꿍 '+r.links+'번</div>'+bottom(r,done)+'</div>';
   }
   function show(first=false){
     const content='<header>'+btn('back','‹ 축제')+'<b id="sheetTitle">달빛 야시장</b></header>'+
       '<div class="mnBody">'+(m.shift?play(m.shift):view==='receipt'?receipt():intro())+'</div>';
     const panel=document.querySelector('#sheet .moonShop');
     if(first||!panel)sheet('<section class="moonShop">'+content+'</section>');
     else panel.innerHTML=content;
   }
   function open(){
     view=m.shift?'play':m.receipt?'receipt':'intro';
     note='';focus=flash=-1;show(true);
   }
   function finish(r){
     const gold=total(r),unlock=signs.find(s=>m.guests<s[3]&&m.guests+r.served>=s[3])?.[1];
     m.receipt={sign:r.sign,served:r.served,perfect:r.perfect,links:r.links,stars:r.stars,gold,unlock};
     m.night++;m.guests+=r.served;m.best=Math.max(m.best,gold);m.shift=null;
     S.market.coins+=gold;
     m.receipt.gift=notify?.('shift',r.served)||'';
     view='receipt';save();render();show();
     const box=document.querySelector('#sheet .mnWin')?.getBoundingClientRect();
     if(gold&&box)celebrate(box.left+box.width/2,box.top,box.width/3);
   }
   function act(a,k){
     const r=m.shift;
     note='';focus=flash=-1;
     if(a==='back'){back();return}
     if(!r){
       if(a==='again'&&view==='receipt'){m.receipt=null;view='intro'}
       else if(view==='intro'&&a==='sign'&&signs[k]&&m.guests>=signs[k][3])m.sign=k;
       else if(view==='intro'&&a==='start'){m.shift=newNight(m.night,m.sign,supplies());view='play'}
       else return;
       save();show();return;
     }
     const team=r.waves[r.wave],done=team.every(o=>o.paid);
     if(a==='resume')view='play';
     else if(view==='more'&&menu[k]&&(a==='buy'||a==='gather')&&r.extra<2){
       if(a==='gather'){goWork(menu[k][3]);return}
       if(!canPay(cost(k)))return;
       pay(cost(k));r.extra++;r.fire++;view='play';note='불꽃이 생겼어요. 간식을 골라 봐요!';
       render();
     }else if((a==='next'&&view==='play')||(a==='confirm'&&view==='skip')){
       if(!done&&view!=='skip'){view='skip';show();return}
       if(r.wave===2){finish(r);return}
       r.wave++;r.fire+=2;r.undo=[];view='play';
     }else if(view!=='play')return;
     else if(a==='more'&&!done&&r.extra<2)view='more';
     else if(a==='cook'&&menu[k]&&r.fire>0&&!done){
       r.fire--;r.stock[k]+=2;r.undo.push(k);
     }else if(a==='undo'&&r.undo.length){
       r.stock[r.undo.pop()]-=2;r.fire++;
     }else if(a==='serve'&&team[k]&&!team[k].paid){
       const o=team[k],lack=needed(o.list,r.stock);
       if(lack!==undefined){
         focus=lack;
         note=menu[lack][0]+' 부족! '+(r.fire?'반짝이는 간식을 만들어요.':r.undo.length?'방금 만든 간식을 되돌릴 수 있어요.':r.extra<2?'불꽃을 충전해 봐요.':'이제 다음 단계로 넘어가요.');
         show();return;
       }
       for(const v of o.list)r.stock[v]--;
       if(linked(r,o))r.links++;
       if(starFirst(r,o))r.stars++;
       o.paid=tip(r,o);r.served++;r.undo=[];
       r.last=o.list.slice();flash=k;
       if(team.every(x=>x.paid))r.perfect++;
     }else return;
     save();show();
   }
   document.getElementById('sheet').addEventListener('click',e=>{
     const b=e.target.closest('[data-moon]');
     if(!b||b.disabled||!b.isConnected)return;
     act(b.dataset.moon,Number(b.dataset.k));
   });
   return {open,summary};
 }
 globalThis.HavenMoon=Object.freeze({create});
})();
