// 선물길: every game, won or lost, is one step on a road of ten with a gift on
// every second stone: star dust, a capsule, candy, a tool ticket, a big box. A
// three-star win and a change of game are worth a second step. Beside the road
// wait three small wishes, each another way to get on (win, forge, pull, sing,
// change games); a wish that comes true pays at once and makes room for a new
// one. And now and then the next game is a golden one that pays double.
// Saved in S.play.way={n:steps, last:game, ask:[{id,k,have}], made:wishes}.
globalThis.PlayTrail=(()=>{
 'use strict';
 const LONG=10,GIFTS={2:'dust',4:'ball',6:'candy',8:'ticket',10:'box'},GOLD=.16;
 const P=()=>globalThis.HavenPlay,G=()=>globalThis.HavenGear;
 // What a wish asks for, how often, what it pays.
 const ASK={
   win:{need:2,pay:{ball:1},pic:k=>({snow:'camp1',road:'g-box-fire',tower:'sword',fair:'i-cookhat',sky:'drake',stairs:'boots',jump:'skygate',nest:'nestq',train:'traina'}[k]),line:k=>P().GAMES[k].name+' 2번 승리',kinds:1},
   fresh:{need:2,pay:{ball:1},pic:()=>'crown',line:()=>'새 단계 2번 깨기'},
   three:{need:1,pay:{candy:2},pic:()=>'star',line:()=>'별 셋 받고 이기기'},
   forge:{need:3,pay:{dust:24},pic:()=>'drum',line:()=>'보물 3번 두드리기'},
   pull:{need:2,pay:{dust:22},pic:()=>'chest1',line:()=>'캡슐 2번 뽑기'},
   turn:{need:2,pay:{ticket:1},pic:()=>'rabbit-cheer',line:()=>'놀이 2번 바꿔 놀기'},
   song:{need:1,pay:{candy:2},pic:()=>'g-box-drum',line:()=>'찬송 북 한 곡 치기'},
   twist:{need:1,pay:{ball:1},pic:()=>'g-box-luck',line:()=>'특별한 판 이기기'},
   play:{need:3,pay:{dust:26},pic:()=>'dream-e',line:()=>'아무 놀이나 3판'}
 };
 const ORDER=['play','forge','win','turn','three','pull','song','fresh','twist'];
 const whole=(n,max)=>Number.isSafeInteger(n)&&n>0?Math.min(max,n):0;
 function box(S){
   const b=P().box(S),w=b.way&&typeof b.way==='object'?b.way:b.way={};
   Object.assign(w,{n:whole(w.n,1e6),last:P().KINDS.includes(w.last)?w.last:'',made:whole(w.made,1e6)});
   w.ask=(Array.isArray(w.ask)?w.ask:[]).filter(q=>q&&ASK[q.id]&&(!ASK[q.id].kinds||G().GAMES.includes(q.k))).slice(0,3).map(q=>({id:q.id,k:q.k||'',have:Math.min(ASK[q.id].need-1,whole(q.have,9))}));
   while(w.ask.length<3)w.ask.push(wish(w,S));
   return w
 }
 // The next wish: never one that is already waiting.
 function wish(w,S){
   const mine=G().GAMES.filter(k=>P().opened(S,k));let q;do{const i=w.made++,id=ORDER[i%ORDER.length];q={id,k:ASK[id].kinds?mine[(i*7>>1)%mine.length]:'',have:0}}while(w.ask.some(o=>o.id===q.id)||q.id==='song'&&!P().opened(S,'hymn'));return q
 }
 const at=S=>box(S).n%LONG,lap=S=>Math.floor(box(S).n/LONG);
 // Told beforehand on the map, so that one looks forward to it.
 const gold=S=>{const n=box(S).n;return n>2&&n%LONG!==0&&P().dice(n*131+17)()<GOLD};
 function pay(S,got){
   const g=G().box(S),b=P().box(S),out={};
   for(const [k,n] of Object.entries(got)){
     if(k==='ticket'){const t=globalThis.HavenToolbox?.ticket(S,n)||0;if(t)out.ticket=(out.ticket||0)+t;else{g.ball+=n;out.ball=(out.ball||0)+n}continue}
     if(k==='coins'){if(S.market)S.market.coins+=n;out.coins=n;continue}
     if(k==='candy')b.candy+=n;else g[k]+=n;out[k]=(out[k]||0)+n
   }
   return out
 }
 function gift(S,i){
   const l=Math.min(12,lap(S)-(i===LONG?1:0)),k=GIFTS[i];
   return pay(S,k==='dust'?{dust:12+l*3}:k==='ball'?{ball:1+Math.floor(l/4)}:k==='candy'?{candy:2+Math.floor(l/4)}:k==='ticket'?{ticket:1}:{ball:2,dust:20+l*5,candy:2,coins:20+l*5})
 }
 // One game is over: walk, open what lies on the way.
 function walk(S,k,{won=false,three=false}={}){
   const w=box(S),turn=!!w.last&&w.last!==k,from=w.n%LONG,steps=1+(won&&three?1:0)+(turn?1:0),got=[];w.last=k;
   for(let i=0;i<steps;i++){w.n++;const p=(w.n-1)%LONG+1;if(GIFTS[p])got.push({at:p,kind:GIFTS[p],...{pay:gift(S,p)}})}
   return {from,steps,to:w.n%LONG,got,turn}
 }
 // Something happened that a wish may have been waiting for.
 function tell(S,what,k='',n=1){
   const w=box(S),done=[];
   w.ask.forEach((q,i)=>{
     const a=ASK[q.id];if(q.id!==what||a.kinds&&q.k!==k)return;
     q.have+=n;if(q.have<a.need)return;
     done.push({id:q.id,k:q.k,line:a.line(q.k),pic:a.pic(q.k),pay:pay(S,a.pay)});w.ask[i]=null
   });
   for(let i=0;i<3;i++)if(!w.ask[i]){w.ask[i]={id:'',k:'',have:0};w.ask[i]=wish(w,S)}
   return done
 }
 // Everything a finished game tells the wishes.
 function after(S,k,{won,three,fresh,twist,turn}){
   const list=[['play']];if(turn)list.push(['turn']);
   if(k==='hymn')list.push(['song']);
   if(won){list.push(['win',k]);if(three)list.push(['three']);if(fresh)list.push(['fresh']);if(twist)list.push(['twist'])}
   return list.flatMap(([a,b])=>tell(S,a,b))
 }
 // ------------------------------------------------------------- pictures
 const small=(kind,{chip,ui,img})=>kind==='dust'?G().ICON.dust():kind==='ball'?G().ICON.ball():kind==='candy'?chip('candy',1.6):kind==='ticket'?ui('ticket'):kind==='coins'?img('coin'):chip('chest1',2);
 const bag=(got,o)=>Object.entries(got).map(([k,n])=>'<span>'+small(k,o)+'<b>+'+n+'</b></span>').join('');
 // The road itself: ten stones, a gift on every second, Dream where he stands.
 function road(S,o,{from=null,steps=0}={}){
   const p=from??at(S),end=Math.min(LONG,p+steps);
   return '<i class="pwRoad"'+(gold(S)?' data-gold':'')+' style="--p:'+p+';--e:'+end+'"><u></u>'+Array.from({length:LONG},(_,i)=>'<s class="'+(i+1<=p?'past':i+1<=end?'step':'')+(GIFTS[i+1]?' gift':'')+(i+1===LONG?' end':'')+'" style="--i:'+i+'">'+(GIFTS[i+1]?small(GIFTS[i+1],o):'')+'</s>').join('')+'<em>'+o.chip('dream-e',2.5,{run:.9})+'</em></i>'
 }
 const wishes=(S,o)=>'<ul class="pwAsk">'+box(S).ask.map(q=>{const a=ASK[q.id];return '<li>'+o.chip(a.pic(q.k),2.3)+'<span><b>'+a.line(q.k)+'</b><i><u style="width:'+Math.round(100*q.have/a.need)+'%"></u></i></span><small>'+bag(a.pay,o)+'</small></li>'}).join('')+'</ul>';
 return Object.freeze({LONG,GIFTS,ASK,box,at,lap,gold,walk,tell,after,road,wishes,bag})
})();
