// 보물: what makes a player of the playground stronger from one game to the next.
// Four games (the hymn drum is only about its score) have six treasures each.
// A treasure comes out of the capsule machine, which may well be empty (luck.js),
// and the same one again makes it a step stronger up to +5 (after that it
// crumbles into star dust). Star dust, which every game
// leaves behind, won or lost, strengthens a treasure too: easy at first, a real
// gamble later, but it never gets weaker, and every failure warms it for the
// next try. At +5 and at +10 a treasure wakes up and can do one thing more.
// Two are carried along at first, up to four later.
// 별길 is the road that never ends, behind the first chief of each game: its
// floors grow harder without a limit, most with a twist of their own.
// Saved in S.play.gear = {ball, dust, miss, since, lv:{snow:[0..16 x6],..},
//   on:{snow:[id],..}, heat:{snow:[n x6],..}, far:{snow:n,..}, given}.
globalThis.HavenGear=(()=>{
 'use strict';
 const GAMES=['snow','road','tower','fair','sky','stairs','jump','nest','train'],TOP=15,FREE=5,SWAP=25,BASE=.6,LAST=50;
 const pc=v=>Math.round(v*100)+'%',n=v=>String(Math.floor(v+1e-6)),q=(...a)=>({id:a[0],name:a[1],pic:a[2],rare:a[3],base:a[4],step:a[5],line:a[6],wake:a[7]});
 const RARE=[{name:'보통',w:27,at:10,up:3,dust:12},{name:'희귀',w:15,at:14,up:4,dust:18},{name:'빛나는',w:11,at:19,up:5,dust:26},{name:'전설',w:4,at:26,up:6,dust:45}];
 const GEAR={
   snow:[q('scarf','해님 목도리','scarf',0,.08,.03,v=>'추위 -'+pc(v),['얼어도 한 번 버텨요','얼어도 두 번 버텨요']),q('axe','은빛 도끼','axe',0,.10,.05,v=>'나무 패기 +'+pc(v),['나무마다 장작 +1','나무마다 장작 +2']),
     q('boots','바람 장화','boots',1,.04,.014,v=>'걸음 +'+pc(v),['얼음에 안 미끄러져요','바람에 안 밀려요']),q('ember','용의 불씨','g-icon-fire',1,.12,.07,v=>'불씨 힘 +'+pc(v),['불씨 하나 더','불씨 둘 더']),
     q('orbit','빙글빙글 별','g-icon-star',2,.10,.10,v=>'도는 불꽃 +'+pc(v),['불꽃 하나 더','불꽃 둘 더']),q('bloom','봄의 꽃','flower1',3,.15,.13,v=>'봄바람 힘 +'+pc(v),['바람마다 불이 커져요','바람마다 몸도 녹아요'])],
   road:[q('oak','참나무 방패','shield',0,1,.5,v=>'성문 +'+n(v),['물결마다 성문 +1','물결마다 성문 +2']),q('horn','용감한 나팔수','g-pal2',0,2,.8,v=>'처음 군사 +'+n(v),['물결마다 군사 +5%','물결마다 군사 +10%']),
     q('orb','불타는 구슬','g-icon-ball',1,.06,.035,v=>'불꽃 힘 +'+pc(v),['불꽃 한 단계부터','불꽃 두 단계부터']),q('clover','네잎 상자','g-box-luck',1,.05,.015,v=>'좋은 운 +'+pc(v),['나쁜 문 한 번 막기','나쁜 문 두 번 막기']),
     q('comet','별똥별 주머니','star',2,.10,.12,v=>'별똥별 힘 +'+pc(v),['별똥별이 더 많이','별똥별이 잔뜩']),q('egg','불새의 알','g-bird',3,.10,.11,v=>'불새 힘 +'+pc(v),['한 번 다시 일어나요','두 번 다시 일어나요'])],
   tower:[q('potion','용기 물약','potion0',0,.05,.02,v=>'처음 용기 +'+pc(v),['큰 심술이를 이기면 용기 +4%','큰 심술이를 이기면 용기 +8%']),q('lamp','지혜의 등불','lamp',0,1,.2,v=>'도움말 +'+n(v),['부딪히면 도움말 +1','보물상자마다 도움말 +1']),
     q('sword','별빛 칼','sword',1,.03,.012,v=>pc(v)+' 센 심술이도 거뜬',['대장에게도 통해요','칼이 더 날카로워요']),q('mirror','시간 거울','mirror',1,1,.35,v=>'되돌리기 +'+n(v),['되돌리면 하트도 하나','되돌리면 하트도 둘']),
     q('crown','수호 왕관','crown',2,1,.2,v=>'방패로 시작 '+n(v)+'번',['방패가 대장도 막아요','방패를 둘씩']),q('heart','용의 심장','heart',3,1,.15,v=>'하트 +'+n(v),['한 번 다시 일어나요','두 번 다시 일어나요'])],
   fair:[q('cloud','폭신 구름 방석','cloud',0,.05,.02,v=>'기다림 +'+pc(v),['가려던 손님 한 명 더','가려던 손님 두 명 더']),q('coin','황금 동전','goldcoin',0,.08,.035,v=>'팁 +'+pc(v),['황금 손님이 자주','황금 손님이 더 자주']),
     q('magnet','척척 자석','magnet',1,.05,.02,v=>'썰기·굽기 +'+pc(v),['접시 +1','접시 +2']),q('clock','딱딱 시계','clock',1,.08,.03,v=>'따끈하게 '+pc(v)+' 쉽게',['불에 조금 더 느긋','불에 훨씬 느긋']),
     q('helper','꼬마 도우미','chick-work',2,10,-.45,v=>(+v.toFixed(1))+'초마다 썰어 줘요',['설거지도 도와줘요','한 번에 세 가지']),q('drum','잔치 북','drum',3,.10,.06,v=>'잔치가 '+pc(v)+' 길게',['잔치가 더 빨리','잔치가 훨씬 빨리'])],
   sky:[q('flame','불꽃 깃털','g-icon-fire',0,.06,.03,v=>'불꽃 힘 +'+pc(v),['불꽃 한 단계부터','불꽃 두 단계부터']),q('wing','바람 날개','boots',0,.10,.04,v=>'날갯짓 +'+pc(v)+', 더 멀리서 줍기',['바람이 더 세져요','바람이 쌩쌩']),
     q('heart','씩씩한 심장','heart',1,1,.2,v=>'하트 +'+n(v),['한 번 다시 일어나요','두 번 다시 일어나요']),q('cloud','구름 방패','shield',1,.02,.02,v=>'방패가 '+pc(v)+' 자주',['방패 하나로 시작','방패 둘로 시작']),
     q('star','폭풍의 별','star',2,.12,.06,v=>'폭풍이 '+pc(v)+' 빨리',['폭풍이 더 길게','폭풍이 훨씬 길게']),q('bird','아기 불새','g-bird',3,.10,.08,v=>'불새 힘 +'+pc(v)+', 하나 데리고 시작',['불새가 더 자주','불새가 훨씬 자주'])],
   stairs:[q('lung','산바람 피리','g-icon-wind',0,.06,.03,v=>'숨 +'+pc(v),['돌 때마다 숨이 잠깐 쉬어요','돌 때마다 숨이 푹 쉬어요']),q('guard','구름 방패','shield',0,.02,.02,v=>'선물이 '+pc(v)+' 자주',['방패 하나로 시작','방패 둘로 시작']),
     q('heart','씩씩한 심장','heart',1,1,.2,v=>'하트 +'+n(v),['한 번 다시 일어나요','두 번 다시 일어나요']),q('shoe','통통 신발','boots',1,.015,.004,v=>'오르다가 '+(v*100).toFixed(1)+'%로 슝!',['한 칸 더 높이','두 칸 더 높이']),
     q('fire','불꽃 발찌','g-icon-fire',2,.12,.07,v=>'불꽃 시간이 '+pc(v)+' 빨리',['불꽃이 1초 길게','불꽃이 2초 길게']),q('bird','아기 불새','g-bird',3,.10,.12,v=>'불새가 심술이를 쫓아요 +'+pc(v),['구르는 돌도 깨 줘요','돌도 심술이도 척척'])],
   jump:[q('leg','통통 장화','boots',0,.05,.022,v=>'힘이 '+pc(v)+' 빨리 모여요',['가운데에 서면 불꽃이 더','가운데에 서면 훨씬 더']),q('sole','끈끈 신발','shield',0,.03,.012,v=>'발판 끝을 '+Math.round(v*100)+'cm 더 잡아요',['얼음에서 덜 미끄러워요','얼음에서도 딱 서요']),
     q('eye','매의 눈','mirror',1,.08,.03,v=>'뛸 길이 '+pc(v)+' 더 보여요',['처음 열 번은 끝까지','처음 스무 번은 끝까지']),q('rope','구조 밧줄','rope',1,1,.2,v=>'밧줄 '+n(v)+'개로 시작',['쉴 때마다 밧줄 하나','쉴 때마다 밧줄 둘']),
     q('fire','불꽃 깃털','g-icon-fire',2,.12,.07,v=>'불꽃이 '+pc(v)+' 빨리',['불꽃 점프가 한 칸 더','불꽃 점프가 두 칸 더']),q('bird','아기 불새','g-bird',3,.10,.05,v=>'떨어질 때 '+pc(v)+' 천천히',['날개 하나로 시작','날개 둘로 시작'])],
   nest:[q('straw','포근한 지푸라기','nestq',0,.10,.035,v=>'선이 '+Math.round(v*100)+'cm 높아요',['넘쳐도 1초 버텨요','넘쳐도 2초 버텨요']),q('bell','딸랑 종','towbell',0,.08,.05,v=>'흔들기가 '+pc(v)+' 세져요',['흔들기 +1','흔들기 +2']),
     q('nose','별님 나팔','g-pal2',1,.06,.03,v=>'별님이 '+pc(v)+' 자주 와요',['별님 하나로 시작','별님 둘로 시작']),q('glove','뿅 망치','dream-smash',1,.08,.045,v=>'대장이 '+pc(v)+' 더 아파해요',['돌과 얼음이 한 번에 깨져요','조금 떨어진 돌도 깨져요']),
     q('crown','다정한 왕관','crown',2,.10,.06,v=>'잇따라 합칠 시간 +'+pc(v),['잇따라 합치면 동전 더','잇따라 합치면 동전 듬뿍']),q('wing','수호 날개','g-bird',3,2,.7,v=>'공 '+n(v)+'개 더',['넘칠 때 한 번 지켜 줘요','넘칠 때 두 번 지켜 줘요'])],
   train:[q('bell','딸랑 종','towbell',0,.05,.022,v=>'손님을 '+Math.round(v*100)+'cm 멀리서',['방주에 더 쉽게 대요','방주에 척척 대요']),q('coal','반짝 석탄','coalq',0,.10,.06,v=>'짝꿍마다 김 +'+pc(v),['잇따라 짝꿍이면 동전','잇따라 짝꿍이면 동전 듬뿍']),
     q('wheel','미끌 바퀴','wagonq',1,.05,.022,v=>'기차가 '+pc(v)+' 잘 돌아요',['모래 늪에서 덜 느려요','모래 늪도 거뜬해요']),q('horn','우렁찬 나팔','g-pal2',1,.08,.04,v=>'기적이 '+pc(v)+' 세져요',['김 하나 더 갖고 시작','김 둘 더 갖고 시작']),
     q('lamp','무지개 등불','lamp',2,.05,.02,v=>'시간 +'+pc(v),['보물이 더 자주','보물이 훨씬 자주']),q('shield','수호 날개','g-bird',3,1,.2,v=>'하트 +'+n(v),['한 번 다시 일어나요','두 번 다시 일어나요'])]
 };
 // What a floor or a stage may bring along: [name, picture, what it does].
 const TWIST={
   snow:{storm:['쌩쌩 눈보라','g-icon-snow','눈보라가 안 그쳐요'],crowd:['심술이 떼','imp','작은 심술이가 잔뜩'],giant:['왕눈덩이','yeti','크고 튼튼한 심술이'],wood:['장작 풍년','log','장작이 두 배, 불도 두 배로 먹어요']},
   road:{hide:['몰라몰라 문','g-box-luck','문이 모두 물음표'],rush:['와르르','g-run','심술이가 빨라요'],gold:['황금 사냥','g-gold','물결마다 황금 심술이'],spark:['불꽃 축제','g-icon-fire','센 불꽃, 적은 군사']},
   tower:{grow:['쑥쑥 심술이','potion2','모두 조금씩 자라요'],brave:['큰 용기','potion0','용기도 심술이도 더 세져요'],care:['조심조심','heart','하트 하나, 도움말 하나 더']},
   fair:{crowd:['바글바글','rabbit-idle','손님이 몰려와요'],gold:['황금 손님','goldcoin','급하지만 팁이 커요'],imp:['장난꾸러기 소동','imp','자꾸만 와요'],pair:['둘씩 둘씩','k-bur0','한 번에 두 가지']},
   sky:{crowd:['바글바글 하늘','drake','심술이가 더 많이'],rush:['쌩쌩 바람','g-run','모두 빨라요'],gold:['보물 주머니','g-box-luck','주머니를 훔친 꼬마가 셋']},
   stairs:{bouncy:['통통 계단','boots','통통 발판이 더 많이'],rush:['숨 가쁜 길','clock','숨이 빨리 차요'],thorny:['가시밭 계단','spikes','가시와 심술이가 더 많이'],gold:['황금 계단','goldcoin','동전이 반짝반짝 더 많이']},
   jump:{windy:['쌩쌩 바람 탑','g-icon-wind','여기저기 바람이 불어요'],thorny:['가시밭 탑','spikes','가시 발판이 더 많이'],gold:['황금 탑','goldcoin','동전이 반짝반짝 더 많이']},
   nest:{narrow:['좁은 둥지','nestq','둥지가 조금 좁아요'],bouncy:['통통 둥지','ballpair','공이 통통 튀어요'],gold:['황금 둥지','goldcoin','동전이 반짝반짝 더 많이']},
   train:{swift:['씽씽 기차','traina','기차가 더 빨라요'],wet:['쏟아지는 비','cloud','물이 더 많이 차요'],gold:['황금 방주','goldcoin','동전이 반짝반짝 더 많이']}
 };
 const whole=(v,max=1e6)=>Number.isSafeInteger(v)&&v>0?Math.min(max,v):0,each=f=>Object.fromEntries(GAMES.map(k=>[k,f(k)]));
 const six=(list,max)=>Array.from({length:6},(_,i)=>whole(Array.isArray(list)?list[i]:0,max));
 const stars=S=>GAMES.reduce((a,k)=>a+(S.play.stars?.[k]||[]).reduce((x,y)=>x+y,0),0),best=(S,k)=>HavenPlay.box(S).best[k];
 // Tidied in place. Whoever has already played gets something for it, once.
 function box(S){
   HavenPlay.box(S);const g=S.play.gear&&typeof S.play.gear==='object'?S.play.gear:S.play.gear={},won=g.given?0:stars(S);
   const lv=each(k=>six(g.lv?.[k],TOP+1));
   return Object.assign(g,{ball:g.given?whole(g.ball,9999):3+Math.min(20,Math.floor(won/8)),dust:g.given?whole(g.dust):20+Math.min(300,won*2),miss:whole(g.miss,9),since:whole(g.since,999),given:true,lv,
     heat:each(k=>six(g.heat?.[k],20)),far:each(k=>whole(g.far?.[k],9999)),
     on:each(k=>(Array.isArray(g.on?.[k])?[...new Set(g.on[k])]:[]).filter(id=>{const i=GEAR[k].findIndex(q=>q.id===id);return i>=0&&lv[k][i]>0}).slice(0,slots(S,k)))})
 }
 const slots=(S,k)=>2+(S.play.best[k]>=10)+(S.play.best[k]>=30);
 // Levels are kept one higher, so that 0 means "not found yet".
 const has=(S,k,i)=>box(S).lv[k][i]>0,level=(S,k,i)=>box(S).lv[k][i]-1;
 const value=(g,lv)=>g.base+g.step*lv,wakes=lv=>(lv>=5)+(lv>=10);
 const stats=(S,k)=>{const b=box(S),o={};for(const id of b.on[k]||[]){const i=GEAR[k].findIndex(g=>g.id===id),lv=b.lv[k][i]-1;o[id]={v:value(GEAR[k][i],lv),w:wakes(lv)}}return o};
 const might=(g,lv)=>RARE[g.rare].at+RARE[g.rare].up*lv;
 const power=(S,k)=>{const b=box(S);return (b.on[k]||[]).reduce((a,id)=>{const i=GEAR[k].findIndex(g=>g.id===id);return a+might(GEAR[k][i],b.lv[k][i]-1)},0)+S.play.skill[k].reduce((a,v)=>a+v*4,0)};
 function wear(S,k,i){
   const b=box(S),id=GEAR[k][i].id,on=b.on[k];if(!has(S,k,i))return false;
   if(on.includes(id)){on.splice(on.indexOf(id),1);return true}
   if(on.length>=slots(S,k))on.shift();on.push(id);return true
 }

 // ------------------------------------------------------------- the machine
 const chance=S=>HavenLuck.chance(BASE,box(S).miss);
 const swap=S=>{const b=box(S);if(b.dust<SWAP)return false;b.dust-=SWAP;b.ball++;return true};
 function draw(S,k,roll=Math.random){
   const b=box(S);if(b.ball<1)return null;b.ball--;
   if(roll()>=HavenLuck.chance(BASE,b.miss)){b.miss=Math.min(9,b.miss+1);const toy=HavenLuck.empty(S,3,roll());return {won:false,toy}}
   b.miss=0;b.since++;const w=GEAR[k].map(g=>RARE[g.rare].w+(g.rare===3?b.since*.5:0));let r=roll()*w.reduce((x,y)=>x+y,0),i=0;while(i<5&&(r-=w[i])>=0)i++;
   if(GEAR[k][i].rare===3)b.since=0;const was=b.lv[k][i],full=was>FREE,dust=full?RARE[GEAR[k][i].rare].dust:0;
   if(full)b.dust+=dust;else b.lv[k][i]=was+1;
   if(!was&&b.on[k].length<slots(S,k))b.on[k].push(GEAR[k][i].id);
   return {won:true,i,fresh:!was,lv:b.lv[k][i]-1,dust,woke:!full&&was===5}
 }
 // ------------------------------------------------------------- the drum forge
 const ODDS=[1,.95,.9,.8,.7,.6,.52,.45,.38,.32,.27,.23,.19,.16,.13];
 const cost=lv=>Math.round(7+3*lv+1.15*lv*lv);
 const odds=(S,k,i)=>{const b=box(S),lv=b.lv[k][i]-1;return lv<0||lv>=TOP?0:Math.min(1,ODDS[lv]+b.heat[k][i]*.08)};
 function forge(S,k,i,roll=Math.random){
   const b=box(S),lv=b.lv[k][i]-1;if(lv<0||lv>=TOP||b.dust<cost(lv))return null;const p=odds(S,k,i);b.dust-=cost(lv);
   if(roll()>=p){b.heat[k][i]++;return {ok:false,lv}}
   b.heat[k][i]=0;b.lv[k][i]++;return {ok:true,lv:lv+1,woke:lv===4||lv===9}
 }
 // Something to be done with what is in the bag: a treasure worth forging.
 const ready=(S,k)=>{const b=box(S);return b.lv[k].some((v,i)=>v>0&&v<=TOP&&b.on[k].includes(GEAR[k][i].id)&&b.dust>=cost(v-1))};

 // ------------------------------------------------------------- what a game leaves behind
 // part: how far a lost game came, 0 to 1.
 function gain(S,k,{won,level,fresh=false,daily=false,part=0,gold=false,twist=false}){
   if(!GAMES.includes(k))return {ball:0,dust:0};
   const b=box(S),far=level>LAST?level-LAST:0,boss=level%10===0,deep=far?20+far:level*.4,more=(gold?2:1)*(twist?1.4:1);let ball=0,dust=0;
   if(!won)dust=Math.round((2+deep*.25)*(.4+.6*Math.max(0,Math.min(1,part))));
   else{ball=(fresh?boss?3:1:0)+(daily?1:0);dust=Math.round((fresh?6:4)+deep*(fresh?.5:.3)+(boss&&fresh?12:0))}
   if(gold&&won)ball++;dust=Math.round(dust*more);b.ball+=ball;b.dust+=dust;return {ball,dust}
 }
 // ------------------------------------------------------------- the endless road
 const farOpen=(S,k)=>GAMES.includes(k)&&best(S,k)>=10,far=(S,k)=>box(S).far[k];
 const pickOf=(k,i)=>{const l=Object.keys(TWIST[k]);return l[((i%l.length)+l.length)%l.length]};
 // The tide of a land: a gentle start, two climbs with a rest after each, a chief.
 const TIDE=[.55,.80,.98,1.08,1.14,.80,.98,1.12,.84,1.06];
 // Everything about a stage: which one it is built like, how much harder the
 // grumps are, its twist, and the strength that makes it a fair match.
 function stage(k,level){
   if(!GAMES.includes(k))return {base:level,rise:0,hard:null,twist:'',rec:0,far:0};
   if(level<=LAST){const land=Math.floor((level-1)/10),j=(level-1)%10+1;return {base:level,rise:STEEP[k]*Math.pow((level-1)/49,1.55)*TIDE[j-1],hard:null,twist:level>13&&(j===4||j===8)?pickOf(k,land*2+(j===8)):'',rec:level<11?0:Math.round(25+(level-10)*3.6),far:0}}
   const f=level-LAST,page=Math.floor((f-1)/10),j=(f-1)%10;
   if(j===9)return {base:(page%5+1)*10,rise:rise(k,f),hard:Math.min(1,.4+f*.02),twist:'',rec:rec(f),far:f};
   const land=(page+j*3+1)%5;return {base:land*10+4+(j*5+page)%6,rise:rise(k,f),hard:Math.min(1,.35+f*.02),twist:j%3===2?'':pickOf(k,j+page),rec:rec(f),far:f}
 }
 // A stage that has nothing new to show comes back with a twist.
 const plan=(S,k,level)=>{const st=stage(k,level),b=S.play;return !st.twist&&!st.far&&level>5&&level%10&&GAMES.includes(k)&&b.marks?.[k]?.[level-1]===7?{...st,twist:pickOf(k,(b.way?.n||0)+level),again:true}:st};
 // How much stronger the grumps of a floor are; every game feels it differently.
 const STEEP={snow:1.35,road:.55,tower:1,fair:1.4,sky:.75,stairs:1.1,jump:.9,nest:.8,train:.8},rise=(k,f)=>STEEP[k]*(.035*f+.0005*f*f),rec=f=>Math.round(20+f*5.5);

 // ------------------------------------------------------------- small pictures
 const id=(()=>{let n=0;return ()=>'pg'+(n=(n+1)%9999)})();
 const ICON={
   ball(){const a=id();return '<svg class="pgIc" viewBox="0 0 32 32" aria-hidden="true"><defs><radialGradient id="'+a+'" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#fff3fa"/><stop offset=".4" stop-color="#ff8fc4"/><stop offset="1" stop-color="#d63f8c"/></radialGradient></defs><circle cx="16" cy="16" r="13.500" fill="url(#'+a+')" stroke="#a52f66" stroke-width="1.600"/><path d="M3 17.500q13 6 26 0" fill="none" stroke="#fff" stroke-width="3"/><circle cx="16" cy="19.800" r="3.200" fill="#fff" stroke="#a52f66" stroke-width="1.400"/><ellipse cx="11.500" cy="9.500" rx="4" ry="2.400" fill="#fff" opacity=".85" transform="rotate(-28 11.500 9.500)"/></svg>'},
   dust(){return '<svg class="pgIc" viewBox="0 0 32 32" aria-hidden="true"><g stroke="#c9741a" stroke-width="1.500" stroke-linejoin="round"><path d="M14 4l2.800 7.200L24 14l-7.200 2.800L14 24l-2.800-7.200L4 14l7.200-2.800z" fill="#ffd84a"/><path d="M24 18l1.500 3.500L29 23l-3.500 1.500L24 28l-1.500-3.500L19 23l3.500-1.500z" fill="#fff0a0"/><path d="M25 4l1 2.500L28.500 7.500 26 8.500 25 11l-1-2.500L21.500 7.500 24 6.500z" fill="#ffb8d8"/></g></svg>'},
   power(){const a=id();return '<svg class="pgIc" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="'+a+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23c"/><stop offset="1" stop-color="#ff5a2e"/></linearGradient></defs><path d="M17 2c1 5 8 8 8 16a9 9 0 0 1-18 0c0-4 2-6 3.500-8 .5 2 1.500 3 2.500 3.500C12.500 9 14 5 17 2z" fill="url(#'+a+')" stroke="#b8360f" stroke-width="1.600" stroke-linejoin="round"/><path d="M16.500 15c.5 3 3.500 4 3.500 7a4 4 0 0 1-8 0c0-2 2-3.500 4.500-7z" fill="#fff3b4"/></svg>'}
 };
 return Object.freeze({GAMES,TOP,SWAP,LAST,RARE,GEAR,TWIST,ICON,box,slots,has,level,value,wakes,stats,might,power,wear,chance,swap,draw,cost,odds,forge,ready,gain,farOpen,far,stage,plan,rise,rec})
})();
