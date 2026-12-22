// 마을 장부: the keeper's one page. How green the village is, what it earns
// an hour, how busy each quarter is, and three small jobs a day that pay
// coins. Jobs are counted by the rest of the game through count(key).
// Saved in S.daily = {day, jobs:[keys], n:{key:done}, got:[keys]}.
globalThis.HavenLedger=(()=>{
 'use strict';
 const JOBS={
   wild:{n:2,coins:12,art:'res:water',text:'황무지 2곳 가꾸기',need:S=>HavenWild.cleared(S).length<=HavenWild.spots().length-2},
   puzzle:{n:2,coins:12,art:'gem-plank',text:'퍼즐 2판 하기',need:()=>true},
   harvest:{n:4,coins:8,art:'res:wheat',text:'건물 앞을 지나며 재료 4번 거두기',need:S=>(S.places||[]).filter(Boolean).length>=2},
   till:{n:3,coins:12,art:'coin',text:'가게 금고 3번 거두기',need:(S,can)=>can('market')&&selling(S)},
   hello:{n:4,coins:8,art:'buddy0',text:'산책하는 이웃에게 4번 인사하기',need:S=>(S.folk||[]).some(f=>f.st==='home')},
   raise:{n:1,coins:15,art:'grove1',text:'건물을 하나 짓거나 키우기',need:(S,can)=>can('build')},
   cook:{n:1,coins:12,art:'goods0',text:'가게에서 상품 한 번 만들기',need:(S,can)=>can('market')&&selling(S)}
 };
 const BONUS=20,SHOPS=['bakery','juice','florist','post','carousel','observatory'];
 const selling=S=>(S.places||[]).some(p=>p&&SHOPS.includes(p.b));
 const dayKey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 // Three jobs the player can really do today; the same all day long.
 function today(S,can,key=dayKey()){
   if(S.daily?.day===key&&Array.isArray(S.daily.jobs)&&S.daily.jobs.every(k=>JOBS[k]))return S.daily;
   let seed=0;for(const ch of key)seed=Math.imul(seed,31)+ch.charCodeAt(0)>>>0;
   const pool=Object.keys(JOBS).filter(k=>JOBS[k].need(S,can)),jobs=[];
   while(pool.length&&jobs.length<3){seed=Math.imul(seed,1664525)+1013904223>>>0;jobs.push(pool.splice(seed%pool.length,1)[0])}
   return S.daily={day:key,jobs,n:{},got:[]}
 }
 // True when this step finished a job, so the caller can cheer.
 function count(S,can,key,n=1){
   const d=today(S,can);
   if(!d.jobs.includes(key))return false;
   const before=d.n[key]||0,goal=JOBS[key].n;
   d.n[key]=Math.min(goal,before+n);
   return before<goal&&d.n[key]===goal
 }
 const ready=(S,can)=>{const d=today(S,can);return d.jobs.filter(k=>(d.n[k]||0)>=JOBS[k].n&&!d.got.includes(k))};
 function claim(S,can,key){
   const d=today(S,can);
   if(!ready(S,can).includes(key)||!S.market)return 0;
   d.got.push(key);
   const n=JOBS[key].coins+(d.got.length===d.jobs.length?BONUS:0);
   S.market.coins+=n;return n
 }
 function sheet(S,o,note=''){
   const {can,img,rate,life,levels,till}=o,d=today(S,can),pct=HavenWild.percent(S),list=HavenWild.spots(),tended=HavenWild.cleared(S).length;
   const mood=pct>=100?'온 마을이 초록이에요!':pct>=70?'꽃향기가 가득해요.':pct>=40?'초록이 넓게 번지고 있어요.':pct>=15?'여기저기 풀이 돋고 있어요.':'아직 메마른 황무지예요. 물을 주고 가꿔 봐요.';
   const next=levels[S.level]?.life,missing=Number.isFinite(next)?Math.max(0,next-life):0;
   const cards=[['지은 건물',(S.places||[]).filter(Boolean).length+' / '+S.places.length],['함께 사는 이웃',(S.folk||[]).filter(f=>f.st==='home').length+' / '+S.folk.length],
     ['가꾼 자리',tended+' / '+list.length],...(can('market')?[['가게 금고','금화 '+till]]:[])];
   const jobs=d.jobs.map(k=>{
     const j=JOBS[k],n=Math.min(j.n,d.n[k]||0),got=d.got.includes(k);
     return '<div class="ldJob'+(got?' got':'')+'">'+img(j.art.startsWith('res:')?o.gem(j.art.slice(4)):j.art)+'<div><b>'+j.text+'</b><i><u style="width:'+100*n/j.n+'%"></u></i></div>'+
       (got?'<strong>완료 ✓</strong>':n>=j.n?'<button class="mini green" data-act="jobClaim" data-key="'+k+'">'+img('coin')+j.coins+' 받기</button>':'<small>'+n+' / '+j.n+'</small>')+'</div>'
   }).join('');
   const make=Object.entries(rate).filter(([,n])=>n).map(([k,n])=>'<span>'+img(o.gem(k))+'<b>'+n+'</b></span>').join('');
   const quarters=TownCrowd.survey(S).map((q,i)=>'<span class="'+(q.stars?'':'quiet')+'"><b>'+TownCrowd.QUARTERS[i].name+'</b><em>'+(q.stars?'★'.repeat(q.stars)+'<s>'+'★'.repeat(3-q.stars)+'</s>':'아직 조용해요')+'</em></span>').join('');
   return '<section class="ledger"><h2 id="sheetTitle">마을 장부</h2>'+(note?'<div class="mkNote" role="status">'+note+'</div>':'')+
     '<div class="ldGreen"><b>마을 초록 '+pct+'%</b><i><u style="width:'+pct+'%"></u></i><small>'+mood+'</small></div>'+
     '<div class="ldStats">'+cards.map(([k,v])=>'<span><small>'+k+'</small><b>'+v+'</b></span>').join('')+'</div>'+
     (missing?'<p class="sub">다음 단계 「'+levels[S.level].name+'」까지 생기 '+missing+' · 건물을 짓거나 키우면 올라요.</p>':'')+
     '<h3>오늘의 일거리 <small>모두 마치면 금화 +'+BONUS+'과 뽑기권</small></h3>'+jobs+
     (make?'<h3>한 시간마다 모이는 재료</h3><div class="ldMake">'+make+'</div>':'')+
     '<h3>동네마다 북적임</h3><div class="ldQuarters">'+quarters+'</div>'+
     '<nav class="ldNav">'+(can('build')?'<button class="big blue" data-act="build">짓기</button>':'')+(can('work')?'<button class="big green" data-act="grow">마을 키우기</button>':'')+'</nav></section>'
 }
 return Object.freeze({JOBS,BONUS,today,count,ready,claim,sheet})
})();
