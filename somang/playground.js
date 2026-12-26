// 놀이터: the stage every game of the playground shares. It owns the canvas, the
// clock, the fingers, the sparks, the prizes and what the player has grown:
// stars for three tasks in every stage, star candy to raise skills with,
// treasures and the endless road behind the maps (play-gear.js), and stickers
// of everyone met. The hymn drum has none of that: there it is all about the
// best score of every song. play-hall.js is the way in (the plaza, the maps of
// five lands, skills and stickers); each game (play-snow.js, play-guard.js,
// play-tower.js, play-fair.js, play-hymn.js) brings its rules as a plain model that can be
// played without a screen, plus the drawing of it.
// Saved in S.play = {best:{snow,road,tower,fair,hymn}, stars:{snow:[..],..}, marks:{snow:[bits],..},
//   candy, skill:{snow:[0-5 x4],..}, book:[sticker], page:[kind], day, got:[], runs, chest,
//   spot: the land of the hymn drum played last, top:[best score of each song], gear: see play-gear.js}.
globalThis.HavenPlay=(()=>{
 'use strict';
 const KINDS=['snow','road','tower','fair','hymn','sky','stairs','jump','nest','train'],TURN=['tower','stairs','hymn','jump','fair','sky','nest','train'].filter(k=>KINDS.includes(k)),LAND=10,LANDS=5,LAST=LAND*LANDS,SONGS=175;
 const GAMES={
   snow:{name:'눈나라 모닥불',pic:'dream-chop',lands:['눈꽃 숲','꽁꽁 호수','별빛 골짜기','수정 동굴','눈도깨비 성'],boss:['bigman','seal','owl','golem','frost'],last:LAST},
   road:{name:'성문을 지켜라',pic:'g-king',lands:['푸른 바닷길','꽃들판','노을 언덕','별밤 성벽','용의 화산'],boss:['seal','g-king','golem','owl','dragon'],last:LAST},
   tower:{name:'마왕을 찾아서',pic:'dream-smash',lands:['꽃구름 들판','반짝 바다','모래 유적','하늘 신전','마왕의 성'],boss:['g-king','queen','sheriff','thunder','dragon'],last:LAST},
   fair:{name:'우당탕 주방',pic:'dream-cook',lands:['들꽃 분식집','바닷가 식당','화덕 마을','구름 디저트','용의 부엌'],boss:['bear-cheer','seal','golem','thunder','dragon'],last:LAST},
   sky:{name:'하늘을 나는 드림이',pic:'dream-cheer',lands:['꽃구름 하늘','반짝 바다 하늘','노을 협곡','별밤 신전','용의 하늘'],boss:['owl','jelly','golem','thunder','dragon'],last:LAST},
   stairs:{name:'무한의 계단',pic:'boots',lands:['꽃길 계단','바닷가 계단','모래탑 계단','별빛 계단','마왕의 계단'],boss:['slime','crab','sheriff','queen','g-king'],last:LAST,run:'무한 모드'},
   jump:{name:'폴짝 점프왕',pic:'dream-cheer',lands:['숲속 나무탑','바닷가 등대탑','모래 신전탑','별빛 궁전탑','마왕의 탑'],boss:['owl','crab','golem','thunder','g-king'],last:LAST,run:'무한 모드'},
   nest:{name:'데굴데굴 둥지',pic:'nestq',lands:['꽃들판 둥지','바닷가 둥지','노을 사막 둥지','별구름 둥지','마왕의 둥지'],boss:['owl','crab','golem','thunder','g-king'],last:LAST,run:'무한 모드',per:1000},
   train:{name:'노아의 동물 기차',pic:'traina',lands:['봄 들판','조개 바닷가','노을 사막','별구름 섬','폭풍 들판'],boss:['wolfq','queen','sheriff','thunder','dragon'],last:LAST,run:'무한 모드',per:300},
   hymn:{name:'둥둥 찬송 북',pic:'drum',lands:['순한맛','보통맛','매운맛','불꽃맛','천둥맛'],boss:['g-king','bigman','golem','dragon','thunder'],last:SONGS,free:true}
 };
 // Songs beyond the fiftieth know their flavour from the song list.
 const more=(lv,k)=>k==='hymn'&&lv>LAST?globalThis.HymnSongs?.more?.[lv-LAST-1]:null;
 const land=(lv,k)=>{const q=more(lv,k);return q?q[1]-1:Math.min(LANDS-1,Math.floor((lv-1)/LAND))},boss=(lv,k)=>k==='hymn'&&lv>LAST?(more(lv,k)?.[1]===LANDS):lv%LAND===0;
 const far=(k,lv)=>lv>LAST&&!GAMES[k].free;
 // Four skills for each game, raised with star candy.
 const COST=[2,4,7,11,16];
 const SKILLS={
   snow:[['따뜻한 목도리','scarf','온기 +12%'],['씽씽 장화','boots','걸음 +5%'],['불씨 사랑','g-icon-fire','불씨 힘 +15%'],['든든한 가방','bag','장작 +1']],
   road:[['튼튼한 성문','shield','성문 +2'],['활활 불꽃','g-icon-ball','불꽃 힘 +7%'],['행운의 상자','g-box-luck','좋은 운 +6%'],['용감한 군사','g-pal1','처음 군사 +1']],
   tower:[['하트 주머니','heart','두 번마다 하트 +1'],['시간 거울','mirror','공짜 되돌리기 +1'],['지혜의 별','star','도움말 +1'],['보물 냄새','chest1','재료 +6%']],
   fair:[['느긋한 손님','clock','기다림 +6%'],['척척 손놀림','i-knifeq','썰기·굽기 +6%'],['반짝 팁','chest1','팁 +6%'],['넓은 쟁반','i-plateq','두 번마다 접시 +1']],
   sky:[['활활 숨결','g-icon-ball','불꽃 힘 +7%'],['하트 주머니','heart','두 번마다 하트 +1'],['날쌘 날개','boots','더 빠르게, 선물도 자주'],['폭풍 구슬','star','폭풍이 +10% 빨리']],
   stairs:[['깊은 숨','g-icon-wind','숨 +6%'],['하트 주머니','heart','두 번마다 하트 +1'],['반짝 눈','star','선물이 더 자주'],['불꽃 발','g-icon-fire','불꽃 시간이 +10% 빨리']],
   jump:[['매의 눈','mirror','뛸 길이 더 길게 보여요'],['통통 다리','boots','힘이 +5% 빨리'],['끈끈 발바닥','shield','발판 끝을 더 잡아요'],['반짝 눈','star','선물이 더 자주']],
   nest:[['높은 둥지','nestq','선이 조금 올라가요'],['힘센 날개','g-icon-wind','두 번마다 흔들기 +1'],['행운의 깃털','g-box-luck','선물 공이 더 자주'],['척척 짝짓기','ballpair','잇따라 합치기가 쉬워요']],
   train:[['긴 팔 손님','carrot','조금 멀어도 태워요'],['우렁찬 기적','towbell','쌩 달리기가 길어져요'],['느긋한 비','clockq2','시간이 조금 늘어요'],['튼튼한 고리','wagonp','꼬리가 가끔 안 끊겨요']],
   hymn:[]
 };
 // Everyone and everything there is to meet, a page for each game.
 const BOOK={
   snow:['rabbit-cheer','bear-cheer','chick-cheer','cat-cheer','panda-cheer','puppy-cheer','fox-cheer','elephant-cheer','imp','puff','bat','snowman','yeti','bigman','seal','owl','golem','frost','soup','star'],
   road:['g-foe0','g-foe1','g-foe2','g-foe3','g-foe4','g-shield','g-run','g-bomb','g-gold','g-giant','g-king','seal','golem','owl','dragon','g-bird'],
   tower:['slime','ghost','cactus','crab','jelly','cloud','drake','g-king','queen','sheriff','thunder','dragon','chest1','sword','shield','crown'],
   fair:['k-salad','k-feast','k-bur0','k-bur1','k-bur2','k-fry','k-fish','k-soupt','k-soupm','k-soupf','k-soupc','k-pizza0','k-pizza1','k-pizza2','k-cake0','k-cake1','k-cake2','k-sweet','imp'],
   sky:['drake','bat','cloud','jelly','ghost','g-foe2','g-bomb','imp','fish','g-shield','g-box-luck','owl','golem','thunder','dragon'],
   stairs:['slime','puff','g-foe2','crab','fish','cactus','imp','bat','ghost','drake','g-foe4','rock','g-box-luck','sheriff','queen','g-king'],
   jump:['slime','g-foe2','crab','fish','cactus','imp','bat','ghost','drake','g-foe4','g-box-luck','flagq','towbell','skygate','owl','golem','thunder','g-king'],
   nest:['ball0','ball1','ball2','ball3','ball4','ball5','ball6','ball7','ball8','ball9','ball10','ballst','ballfrost','ballgift','ballbomb','ballstar','ballcurse','owl','crab','golem','thunder','g-king'],
   train:['an0','an1','an2','an3','an4','an5','an6','an7','an8','an9','an10','an11','coalq','clockq2','sortq','star','cageb','slime','crab','cactus','ghost','drake','g-box-gold','g-box-luck','wolfq','queen','sheriff','thunder','dragon'],
   hymn:['rabbit-cheer','bear-cheer','chick-cheer','cat-cheer','panda-cheer','puppy-cheer','fox-cheer','elephant-cheer','penguin-cheer','lion-cheer','irum-cheer','unicorn-cheer','frog-cheer','pig-cheer','turtle-cheer','haebom-cheer','horse-cheer','haenaem-cheer','g-king','bigman','golem','dragon','thunder']
 };
 const STEP=12; // stars for each chest
 const dayKey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
 const whole=(n,max)=>Number.isSafeInteger(n)&&n>0?Math.min(max,n):0;
 const bits=n=>(n&1)+(n>>1&1)+(n>>2&1);

 // ---------------------------------------------------------------- record
 // Tidied in place, so every caller holds the same object. An older save knows
 // only how many stars a stage gave: they become its first tasks, and the
 // candy they would have paid is handed over once.
 function box(S,key=dayKey()){
   const b=S.play&&typeof S.play==='object'?S.play:S.play={};
   // The drum once had skills too: whoever paid for them gets the candy back.
   const back=(Array.isArray(b.skill?.hymn)?b.skill.hymn:[]).slice(0,4).reduce((a,v)=>a+COST.slice(0,whole(v,COST.length)).reduce((x,y)=>x+y,0),0);
   const best={},stars={},marks={},skill={},old=!b.marks;
   for(const k of KINDS){
     const was=(Array.isArray(b.stars?.[k])?b.stars[k]:[]).slice(0,GAMES[k].last).map(n=>whole(n,3));
     marks[k]=old?was.map(n=>(1<<n)-1):(Array.isArray(b.marks[k])?b.marks[k]:[]).slice(0,GAMES[k].last).map(n=>whole(n,7));
     stars[k]=marks[k].map(bits);
     best[k]=Math.min(whole(b.best?.[k],GAMES[k].last),stars[k].length);
     skill[k]=SKILLS[k].map((_,i)=>whole(b.skill?.[k]?.[i],COST.length))
   }
   const all=KINDS.flatMap(k=>stars[k]).reduce((a,n)=>a+n,0);
   if(b.day!==key){b.day=key;b.got=[]}
   return Object.assign(b,{best,stars,marks,skill,run:Object.fromEntries(KINDS.filter(k=>GAMES[k].run).map(k=>[k,whole(b.run?.[k],1e6)])),candy:Math.min(99999,(old?all:whole(b.candy,99999))+back),song:whole(b.song,SONGS),top:Array.from({length:SONGS},(_,i)=>whole(Array.isArray(b.top)?b.top[i]:0,1e8)),
     book:Array.isArray(b.book)?[...new Set(b.book)].filter(id=>KINDS.some(k=>BOOK[k].includes(id))):[],page:Array.isArray(b.page)?[...new Set(b.page)].filter(k=>KINDS.includes(k)):[],
     told:Array.isArray(b.told)?[...new Set(b.told)].filter(k=>KINDS.includes(k)):null,got:Array.isArray(b.got)?[...new Set(b.got)].filter(k=>KINDS.includes(k)):[],chest:whole(b.chest,99),spot:Math.min(LANDS-1,whole(b.spot,LANDS))})
 }
 // Every pair can be reached by finishing a chapter or by earning stars
 // in the preceding games. Stars are task marks, never spent like candy.
 // Previously played games in older saves stay available independently.
 const GOALS=[3,8,15,24];
 const chapters=S=>{if(!globalThis.Seven||!S?.post)return 99;const w=Seven.where(Math.min(1079,whole(S.post.cleared,1080)));return S.post.cleared>=1080?99:w.town*4+w.chapter};
 const before=(b,tier)=>['snow','road',...TURN.slice(0,tier*2)].reduce((n,k)=>n+b.stars[k].reduce((a,c)=>a+c,0),0);
 function opened(S,k){
   const i=TURN.indexOf(k),tier=i>>1;
   if(i<0||tier<chapters(S))return true;
   const b=box(S);
   return b.best[k]>0||b.stars[k].some(Boolean)||before(b,tier)>=GOALS[tier]
 }
 const later=S=>TURN.find(k=>!opened(S,k))||'';
 function gate(S){
   const k=later(S);if(!k)return null;
   const tier=TURN.indexOf(k)>>1,need=GOALS[tier],have=before(box(S),tier);
   return {have,need,left:need-have,coming:TURN.slice(tier*2,tier*2+2).filter(g=>!opened(S,g))}
 }
 // How many letters still to go until the next one opens.
 const until=S=>{const n=whole(S.post?.cleared,1080),i=TURN.indexOf(later(S));if(i<0)return 0;for(let m=n+1;m<=1080;m++)if(chapters({post:{cleared:m}})>i>>1)return m-n;return 0};
 const total=S=>{const b=box(S);return KINDS.reduce((n,k)=>n+b.stars[k].reduce((a,c)=>a+c,0),0)};
 const chests=S=>Math.max(0,Math.floor(total(S)/STEP)-box(S).chest);
 // Most games open one stage after another. In a free game everything is open
 // from the first day.
 // Stages beyond the last are the floors of the endless road.
 const did=(S,k,lv)=>far(k,lv)?lv-LAST<=HavenGear.far(S,k):GAMES[k].free?(box(S).marks[k][lv-1]||0)>0:lv<=box(S).best[k];
 const nextIn=(S,k,page)=>{
   if(page>=LANDS)return LAST+HavenGear.far(S,k)+1;
   const top=(page+1)*LAND;if(!GAMES[k].free)return Math.min(LAST,box(S).best[k]+1,top);
   for(let lv=top-LAND+1;lv<top;lv++)if(!did(S,k,lv))return lv;return top
 };
 const may=(S,k,lv)=>lv===0?!!GAMES[k].run:GAMES[k].free?Number.isInteger(lv)&&lv>=1&&lv<=GAMES[k].last:lv>LAST?Number.isInteger(lv)&&HavenGear.farOpen(S,k)&&lv<=LAST+HavenGear.far(S,k)+1:lv>=1&&lv<=box(S).best[k]+1;
 const next=(S,k)=>GAMES[k].free?box(S).song||1:Math.min(LAST,box(S).best[k]+1);
 const openTo=(S,k)=>GAMES[k].free?LANDS-1:land(next(S,k));
 // What a win is worth. The market day is shop work and pays in coins; the
 // other three bring materials and a few coins. The first win of a stage pays
 // best, and the first win of the day in each game pays twice.
 function prize(S,k,level,stars,extra=0){
   const b=box(S),fresh=!did(S,k,level),daily=!b.got.includes(k),lv=Math.min(level,30),song=k==='hymn',deep=song?land(level,k)*10+5:level;
   extra=Math.min(extra,90+lv*3);
   const floor=far(k,level);let coins=k==='fair'?(fresh||daily?extra:Math.ceil(extra*.5)):fresh?2+stars:1;
   if(daily)coins=k==='fair'?Math.round(coins*1.5):coins*2;
   const res={},more=k==='tower'?1+b.skill.tower[3]*.06:1,pay=(r,first,again,top)=>res[r]=Math.round(((fresh?first:again)+top)*(boss(level,k)&&fresh?1.6:1)*more);
   if(k==='snow'){pay('wood',14,5,Math.min(16,level));pay('water',10,4,Math.min(12,level>>1))}
   if(k==='road'){pay('wheat',14,5,Math.min(16,level));pay('flower',10,4,Math.min(12,level>>1))}
   if(k==='tower'){pay('stone',14,5,Math.min(16,level));pay('fruit',10,4,Math.min(12,level>>1))}
   if(k==='sky'){pay('wood',14,5,Math.min(16,level));pay('stone',10,4,Math.min(12,level>>1))}
   if(k==='stairs'){pay('stone',14,5,Math.min(16,level));pay('flower',10,4,Math.min(12,level>>1))}
   if(k==='jump'){pay('wood',14,5,Math.min(16,level));pay('wheat',10,4,Math.min(12,level>>1))}
   if(k==='nest'){pay('wheat',14,5,Math.min(16,level));pay('wood',10,4,Math.min(12,level>>1))}
   if(k==='train'){pay('wood',14,5,Math.min(16,level));pay('fruit',10,4,Math.min(12,level>>1))}
   if(k==='hymn'){pay('fruit',14,5,Math.min(16,deep));pay('wheat',10,4,Math.min(12,deep>>1))}
   return {coins,res,daily,fresh,ticket:fresh&&k!=='fair'&&(!song||deep>30)&&level%(floor?10:5)===0}
 }
 // done: the tasks of the stage, as bits. Tasks done on different tries add up.
 function record(S,k,level,done,met=[]){
   if(far(k,level)){
     const b=box(S),far=HavenGear.box(S).far,first=level-LAST>far[k],candy=first?boss(level)?4:1:0;
     far[k]=Math.max(far[k],level-LAST);b.candy+=candy;if(!b.got.includes(k))b.got.push(k);
     return {was:0,now:done|1,candy,first,stickers:stickers(S,k,met)}
   }
   const b=box(S),was=b.marks[k][level-1]||0,now=was|done|1,fresh=bits(now)-bits(was),first=!did(S,k,level);
   for(let i=0;i<level-1;i++)b.marks[k][i]??=0;
   b.marks[k][level-1]=now;b.stars[k]=b.marks[k].map(bits);b.best[k]=Math.max(b.best[k],level);
   const candy=fresh+(first&&boss(level,k)?3:0);b.candy+=candy;
   if(!b.got.includes(k))b.got.push(k);
   return {was,now,candy,first,stickers:stickers(S,k,met)}
 }
 // The best score of a song: what it was before, or null when it stands.
 function score(S,level,n){const b=box(S),was=b.top[level-1];n=whole(n,1e8);if(n<=was)return null;b.top[level-1]=n;return was}
 // An endless game: the best result stays, and every hundred (or `per`) reached for the
 // first time is worth a capsule and two candies.
 function endless(S,k,n,extra=0){const b=box(S),was=b.run[k],per=GAMES[k].per||100,first=Math.max(0,Math.floor(n/per)-Math.floor(was/per)),coins=Math.min(20,Math.round(extra*.12));b.run[k]=Math.max(was,whole(n,1e6));b.candy+=first*2;if(HavenGear.GAMES.includes(k))HavenGear.box(S).ball+=first;return {was,best:b.run[k],top:n>was,ball:first,candy:first*2,coins}}
 const scores=S=>box(S).top.reduce((a,n)=>a+n,0);
 function stickers(S,k,met){const b=box(S),out=[...new Set(met)].filter(id=>BOOK[k].includes(id)&&!b.book.includes(id));b.book.push(...out);return out}
 const skill=(S,k)=>box(S).skill[k].slice();
 const price=(S,k,i)=>COST[box(S).skill[k][i]]??0;
 function raise(S,k,i){const b=box(S),c=price(S,k,i);if(!c||b.candy<c)return false;b.candy-=c;b.skill[k][i]++;return true}
 // A whole page of stickers is worth ten candies, once.
 const pageDone=(S,k)=>BOOK[k].every(id=>box(S).book.includes(id));
 function pagePrize(S,k){const b=box(S);if(b.page.includes(k)||!pageDone(S,k))return 0;b.page.push(k);b.candy+=10;return 10}
 // A chest for every dozen stars: coins, candy, and a tool ticket when there is room.
 function openChest(S){
   if(!chests(S)||!S.market)return null;
   const b=box(S);b.chest++;b.candy+=3;
   const coins=30+Math.min(40,b.chest*5);S.market.coins+=coins;
   return {coins,candy:3,ticket:HavenToolbox.ticket(S)}
 }
 // Seeded numbers: the same stage is always laid out the same way.
 function dice(seed){
   let a=Math.imul(seed+1,0x9E3779B1)>>>0;
   const next=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   return Object.assign(next,{int:(lo,hi)=>lo+Math.floor(next()*(hi-lo+1)),pick:l=>l[Math.floor(next()*l.length)],
     mix:l=>{const o=l.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o}})
 }

 // ---------------------------------------------------------------- pencils
 const TAU=Math.PI*2;
 const pictures=new Map();
 function picture(src){
   if(!pictures.has(src)){const im=new Image();im.src=src;pictures.set(src,im)}
   const im=pictures.get(src);return im.complete&&im.naturalWidth?im:null
 }
 const FONT='"Somang Icons",Jua,ui-rounded,sans-serif';
 // Whatever is drawn again and again is drawn once, kept as a little picture
 // and only laid down after that. (0,0) is the middle of the picture.
 const stamps=new Map(),asked=new Map();
 function stamp(key,w,h,paint,k=2){
   let q=stamps.get(key);if(q)return q;
   q=document.createElement('canvas');q.width=Math.max(1,Math.ceil(w*k));q.height=Math.max(1,Math.ceil(h*k));q.w=q.width/k;q.h=q.height/k;
   const g=q.getContext('2d');g.scale(k,k);g.translate(q.w/2,q.h/2);paint(g);
   if(stamps.size>420)stamps.delete(stamps.keys().next().value);stamps.set(key,q);return q
 }
 const lay=(c,q,x,y,k=1,ky=k)=>c.drawImage(q,x-q.w*k/2,y-q.h*ky/2,q.w*k,q.h*ky);
 globalThis.document?.fonts?.addEventListener?.('loadingdone',()=>{stamps.clear();asked.clear()});
 // Words with an outline are dear: one that stays is kept as a picture, in a
 // few sizes. A number that runs on is written by hand.
 const SIZE=1.22;
 function text(c,s,x,y,size,fill='#fff',edge='#5b2c0c',w=.2,align='center'){
   s=String(s);if(edge&&align==='center'&&size>5&&size<90){
     const n=Math.ceil(Math.log(size)/Math.log(SIZE)),key=s+'|'+fill+edge+w+'|'+n;let q=stamps.get(key);
     if(!q){const seen=(asked.get(key)||0)+1;if(asked.size>900)asked.clear();asked.set(key,seen);if(seen>3){const z=SIZE**n;c.font='700 '+z+'px '+FONT;q=stamp(key,c.measureText(s).width+z*(w+.3),z*(1.5+w),g=>write(g,s,0,0,z,fill,edge,w,align))}}
     if(q){lay(c,q,x,y,size/SIZE**n);return}
   }
   write(c,s,x,y,size,fill,edge,w,align)
 }
 function write(c,s,x,y,size,fill,edge,w,align){
   c.font='700 '+size+'px '+FONT;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
   if(edge){c.lineWidth=size*w;c.strokeStyle=edge;c.strokeText(s,x,y)}
   c.fillStyle=fill;c.fillText(s,x,y)
 }
 function round(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
 // Round spots, in a small and a large picture so that specks stay round too.
 const dot=(color,R)=>stamp('dot'+R+color,R*2+2,R*2+2,g=>{g.fillStyle=color;g.beginPath();g.arc(0,0,R,0,TAU);g.fill()});
 const spot=(c,x,y,r,color,ry=r)=>{const R=r<5?3:r<12?8:18;lay(c,dot(color,R),x,y,r/R,ry/R)};
 const shade=(c,x,y,rx,ry=rx*.36,a=.2)=>{const w=c.globalAlpha;c.globalAlpha=w*a;spot(c,x,y,rx,'rgb(30,30,70)',ry);c.globalAlpha=w};
 function glow(c,x,y,r,color,a=1){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.replace(/[\d.]+\)$/,'0)'));
   c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
 }
 function star(c,x,y,r,fill='#ffd84a',edge='#e08a12',turn=0){
   c.beginPath();
   for(let i=0;i<10;i++){const a=turn-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   c.closePath();c.lineJoin='round';if(edge){c.lineWidth=r*.34;c.strokeStyle=edge;c.stroke()}c.fillStyle=fill;c.fill()
 }
 function heart(c,x,y,r,fill='#ff6f8f'){
   c.fillStyle=fill;c.beginPath();c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.5,y-r*.1,x-r*.8,y-r*1.1,x,y-r*.35);c.bezierCurveTo(x+r*.8,y-r*1.1,x+r*1.5,y-r*.1,x,y+r*.9);c.fill()
 }
 // Dream: ten steps a row; front, front-side, side, back-side, back, rest, hello.
 // (x,y) is where the feet touch and h is the height of the whole cell.
 function dream(c,x,y,h,{dx=0,dy=1,step=0,pose=''}={}){
   const im=picture('art/trot.webp?v=2');if(!im)return;
   const cell=im.naturalWidth/10;
   const slope=Math.atan2(dy,Math.abs(dx)),row=pose==='rest'?5:pose==='hello'?6:slope>1.18?0:slope>.4?1:slope>-.4?2:slope>-1.18?3:4;
   const f=Math.floor(step)%10,flip=dx<-.01&&row>0&&row<4;
   c.save();c.translate(x,y);if(flip)c.scale(-1,1);
   c.drawImage(im,f*cell,row*cell,cell,cell,-h/2,-h*.928,h,h);c.restore()
 }
 const pic=(c,name,x,y,h,alpha=1)=>{
   const im=picture('art/'+name+(/^(coin|apple|flower|plank|twig|smile|ice)$/.test(name)?'.svg':'.webp'));if(!im)return;
   const w=h*im.naturalWidth/im.naturalHeight;c.save();c.globalAlpha*=alpha;c.drawImage(im,x-w/2,y-h/2,w,h);c.restore()
 };

 // The brushes of a blow. Each is painted once: a comic burst, a shock wave, a
 // streak of light, a blade's sweep, a round cloud, a splinter, a sunburst.
 const BLOW={
   wave:col=>stamp('wave'+col,132,132,g=>{const q=g.createRadialGradient(0,0,40,0,0,62);q.addColorStop(0,col+'00');q.addColorStop(.7,col+'48');q.addColorStop(1,col+'90');g.fillStyle=q;g.beginPath();g.arc(0,0,60,0,TAU);g.fill();g.lineWidth=4;g.strokeStyle=col;g.stroke();g.lineWidth=1.6;g.strokeStyle='#ffffff';g.beginPath();g.arc(0,0,58,0,TAU);g.stroke()},1),
   streak:col=>stamp('streak'+col,104,14,g=>{for(const [f,w,x] of[['#7a3b1288',6.4,50],[col,4.6,47],['#ffffffd0',1.8,40]]){g.fillStyle=f;g.beginPath();g.moveTo(-x,0);g.quadraticCurveTo(x*.6,-w,x,0);g.quadraticCurveTo(x*.6,w,-x,0);g.fill()}},1.5),
   cloud:col=>stamp('cloud_'+col,48,48,g=>{const L=[[0,3,14],[-9,5,9],[9,6,9],[-5,-6,10],[7,-5,9]];for(const [d,f] of[[1.6,'#5a6a9a30'],[0,col]])for(const [x,y,r] of L){g.fillStyle=f;g.beginPath();g.arc(x,y+d,r+d*.4,0,TAU);g.fill()}for(const [x,y,r] of L){const q=g.createRadialGradient(x-r*.3,y-r*.45,1,x,y,r);q.addColorStop(0,'#ffffff');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}},1.5),
   chunk:col=>stamp('chunk'+col,28,28,g=>{round(g,-11,-9,22,18,5);g.fillStyle='#0003';g.fill();round(g,-11,-11,22,18,5);g.fillStyle=col;g.fill();round(g,-8,-9,14,5,2.5);g.fillStyle='#ffffff90';g.fill()},1.5),
   rays:col=>stamp('rays'+col,200,200,g=>{const q=g.createRadialGradient(0,0,8,0,0,98);q.addColorStop(0,col+'00');q.addColorStop(.18,col+'20');q.addColorStop(.42,col+'d0');q.addColorStop(1,col+'00');g.fillStyle=q;for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(0,0);g.arc(0,0,98,a-.13,a+.13);g.fill()}},1)
 };
 const GLOWING={light:1};
 // Which of the painted blows suits a colour best.
 const tones=new Map(),tone=col=>{let q=tones.get(col);if(!q){const v=parseInt(String(col).slice(1,7),16)||0xffb52e,r=v>>16,g=v>>8&255,b=v&255;q=b>r+12?'cool':g>r+12&&g>=b?'leaf':r-g>50&&b>g-30?'rose':'warm';tones.set(col,q)}return q};
 let rich=1;   // a phone that struggles gets fewer splinters, never a smaller blow

 // Sparks, hearts, snow puffs and floating words, all in the game's own space.
 // The graphics card's light (play-light.js), while a game that uses it is on.
 let LIGHT=null,dprNow=()=>1;
 function sparks(limit=220){
   let list=[];
   return {
     get list(){return list},
     add(o){if(list.length<limit)list.push({vx:0,vy:0,g:0,life:.7,age:0,r:5,kind:'dot',color:'#fff',spin:0,turn:0,...o})},
     burst(x,y,n,o={}){
       n=Math.ceil(n*rich);for(let i=0;i<n;i++){
         const a=Math.random()*TAU,v=(o.speed||150)*(.4+Math.random()*.8);
         this.add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.up||0),g:260,life:.5+Math.random()*.5,spin:(Math.random()-.5)*9,...o,
           r:(o.r||6)*(.6+Math.random()*.7),color:Array.isArray(o.color)?o.color[i%o.color.length]:o.color||'#fff'})
       }
     },
     say(x,y,s,size=24,color='#fff',edge='#7a3b12'){s=String(s);const same=s.replace(/[\d,.]+/g,'#'),long=!/^[-+×#]*$/.test(same);if(long){const l=list.filter(p=>p.same);for(const p of l)if(p.same===same)p.age=p.life;if(l.length>2)l[0].age=Math.max(l[0].age,l[0].life*.8)}this.add({x,y,vy:-52,life:1.05,kind:'word',s,r:size,color,edge,same:long?same:''})},
     ring(x,y,r,color='#fff',life=.55){this.add({x,y,kind:'ring',r,color,life})},
     // A blow that is felt: burst, wave, streaks, splinters that bounce, dust.
     // way: where it is driven to; chunk: what flies off; floor: where that lands.
     impact(x,y,r,{color='#ffb52e',way=null,chunk=null,floor=null,dust=null,n=1}={}){
       // a game may have a way of its own to show where it strikes
       if(this.flower)this.flower(x,y,r,color,n);else{this.add({kind:'light',x,y,r:r*1.7,life:.2,color:'255,225,150'});this.add({kind:'wave',x,y,r:r*1.5,life:.32,color});this.add({kind:'bang',x,y,r,life:.3,color,turn:Math.random()*TAU})}
       const m=this.flower?0:Math.ceil((2+r*.04)*n*rich);for(let i=0;i<m;i++){const a=way==null?i/m*TAU+Math.random()*.5:way+(Math.random()-.5)*1.7,v=r*(5+Math.random()*6);this.add({kind:'streak',x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:7,life:.24+Math.random()*.14,r:r*(.45+Math.random()*.4),color})}
       if(chunk)for(let i=0;i<Math.ceil((3+r*.07)*n*rich);i++){const a=way==null?-Math.random()*Math.PI:way+(Math.random()-.5)*1.5-.35,v=r*(2.5+Math.random()*4);this.add({kind:'chunk',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-r*2.6,g:760,floor:floor==null?null:floor+(Math.random()-.5)*16,life:.55+Math.random()*.45,r:Math.min(9,2.5+r*.09)*(.6+Math.random()*.7),spin:(Math.random()-.5)*22,color:chunk[i%chunk.length]})}
       if(dust)this.dust(x,floor??y,r*.7,dust)
     },
     // Dust squeezed out to both sides by something heavy.
     dust(x,y,w,color='#ffffff',n=6){n=Math.ceil(n*rich);for(let i=0;i<n;i++){const s=i%2?1:-1,q=Math.random();this.add({kind:'cloud',x:x+s*w*(.2+q*.5),y:y-Math.random()*4,vx:s*w*(1.4+q*2.4),vy:-12-Math.random()*30,drag:4.5,life:.42+Math.random()*.25,r:w*(.13+Math.random()*.13),color})}},
     sweep(x,y,r,a,s=1,color='#ffe9a0'){this.add({kind:'swipe',x,y,r,turn:a,spin:0,life:.24,s,color})},
     rays(x,y,r,color='#ffe27a',life=.7){this.add({kind:'rays',x,y,r,color,life,spin:1.6})},
     // Something thrown in an arc to a place, or to someone who moves.
     fly(x,y,to,{s='',pic='',r=18,up=60,life=.3,wait=0,spin=0,tail='#ffe9a0',paint=null,end=null}={}){this.add({kind:'fly',x,y,x0:x,y0:y,to,s,p:pic,r,up,life,age:-wait,spin,tail,paint,end})},
     tick(dt){
       const done=[];
       for(const p of list){
         p.age+=dt;if(p.age<0)continue;
         if(p.kind==='fly'){const k=Math.min(1,p.age/p.life),e=k*k*(1.6-.6*k),[a,b]=typeof p.to==='function'?p.to():p.to;p.x=p.x0+(a-p.x0)*e;p.y=p.y0+(b-p.y0)*e-Math.sin(k*Math.PI)*p.up;p.turn+=p.spin*dt;if(p.tail&&(p.t_=(p.t_||0)-dt)<0){p.t_=.035/rich;done.push(()=>this.add({kind:'star',x:p.x,y:p.y,life:.3,r:p.r*.32,color:p.tail}))}if(k>=1&&p.end)done.push(p.end);continue}
         if(p.drag){const q=Math.exp(-p.drag*dt);p.vx*=q;p.vy*=q}
         p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.turn+=p.spin*dt;
         if(p.floor!=null&&p.y>p.floor&&p.vy>0){p.y=p.floor;p.vy*=-.46;p.vx*=.6;p.spin*=.5}
       }
       list=list.filter(p=>p.age<p.life);for(const f of done)f()
     },
     draw(c){
       // Words never lie on each other: the newest keeps its place, older ones make room.
       const said=[];for(let i=list.length-1;i>=0;i--){const p=list[i];if(p.kind!=='word'||p.age<0||p.age>=p.life)continue;const W=p.r*(.35+.46*[...p.s].reduce((a,q)=>a+(q>'\u1100'?2:1.2),0)/1),H=p.r*1.15;let go=0;for(let n=0;n<4;n++){const q=said.find(q=>Math.abs(q.x-p.x)<(q.W+W)*.5&&Math.abs(q.y-p.y-go)<(q.H+H)*.5);if(!q)break;go=q.y-(q.H+H)*.5-p.y-1}p.off=p.off==null?go:p.off+(go-p.off)*.4;said.push({x:p.x,y:p.y+go,W,H});p.W=W}
       let glows=0;const G=LIGHT,K=G?.KIND,top=G?G.words(c):c;if(G)G.at(c);
       for(const p of list){
         if(p.age<0)continue;const k=p.age/p.life,a=k<.7?1:1-(k-.7)/.3;
         // With the graphics card at hand all that shines, smokes or shakes is its work.
         if(G){
           const z=p.seed??=Math.random()*9;let mine=true;
           if(p.kind==='light'){const q='#'+p.color.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join('');G.put(K.GLOW,p.x,p.y,p.r,p.r,0,k,q,.55*(1-k));G.lamp(p.x,p.y,p.r*1.7,q,.8*(1-k))}
           else if(p.kind==='bang'){G.put(K.BLAST,p.x,p.y,p.r*1.15,p.r*1.15,p.turn,k,p.color,1,z);G.put(K.GLINT,p.x,p.y,p.r*1.9*(1-k*.5),p.r*1.9*(1-k*.5),p.turn*.2,k,p.color,1-k);G.lamp(p.x,p.y,p.r*2.6,p.color,1-k)}
           else if(p.kind==='wave'||p.kind==='ring'){const e=1-(1-k)**2.6,q=p.r*(.2+e*.95);G.put(K.RING,p.x,p.y,q,q*(p.flat||1),0,k,p.color,.85,z);if(p.kind==='wave')G.quake(p.x,p.y,q*.9,.010*(1-k)*Math.min(1,p.r/110))}
           else if(p.kind==='rays')G.put(K.RAYS,p.x,p.y,p.r*1.15*pop(Math.min(1,k*3)),p.r*1.15*pop(Math.min(1,k*3)),p.turn,k,p.color,(1-k)*.9,z);
           else if(p.kind==='streak'){const q=Math.atan2(p.vy,p.vx)+Math.PI/2;G.put(K.STREAK,p.x,p.y,p.r*.12,p.r*(1.1-k*.6),q,k,p.color,1-k*k)}
           else if(p.kind==='swipe')G.put(K.SLASH,p.x,p.y,p.r*1.15*(p.s<0?-1:1),p.r*1.15,p.turn+Math.PI/2,k,p.color,1);
           else if(p.kind==='cloud'||p.kind==='puff')G.put(K.SMOKE,p.x,p.y,p.r*(1.5+k*1.6),p.r*(1.3+k*1.3),p.turn,k,p.color,.80*a,z);
           else if(p.kind==='star')G.put(K.GLINT,p.x,p.y,p.r*2.1*(1-k*.4),p.r*2.1*(1-k*.4),p.turn*.3,k,p.color,a);
           else if(p.kind==='dot'){const q=Math.hypot(p.vx,p.vy);G.put(K.MOTE,p.x,p.y,p.r*1.7*(1-k*.6),p.r*1.7*(1-k*.6)*(1+Math.min(1.6,q*.005)),Math.atan2(p.vy,p.vx)+Math.PI/2,k,p.color,a)}
           else mine=false;
           if(mine)continue
         }
         if(GLOWING[p.kind]){glows++;continue}
         c.globalAlpha=a;
         if(p.kind==='word'){if(G)top.globalAlpha=a;const M=c.getTransform?.(),z=M?.a/dprNow()||1,ex=M?.e/dprNow()||0,wide=innerWidth,half=Math.min(p.W*z*.5,wide*.5-6),X=((Math.max(half+6,Math.min(wide-half-6,p.x*z+ex))-ex)/z);text(top,p.s,X,p.y+(p.off||0),p.r*Math.max(.3,pop(Math.min(1,k*2.2))),p.color,p.edge,.26)}
         else if(p.kind==='star'){const z=p.r*(1-k*.5)/20;c.translate(p.x,p.y);c.rotate(p.turn);lay(c,stamp('star'+p.color,42,42,g=>star(g,0,0,20,p.color,null)),0,0,z);c.rotate(-p.turn);c.translate(-p.x,-p.y)}
         else if(p.kind==='heart')lay(c,stamp('heart'+p.color,52,44,g=>heart(g,0,0,18,p.color)),p.x,p.y,p.r*(1-k*.3)/18);
         else if(p.kind==='ring'){c.strokeStyle=p.color;c.lineWidth=p.r*.16*(1-k);c.beginPath();c.arc(p.x,p.y,p.r*(.25+k*1.1),0,TAU);c.stroke()}
         else if(p.kind==='paper'){c.save();c.translate(p.x,p.y);c.rotate(p.turn);c.scale(1,Math.cos(p.turn*2.3));c.fillStyle=p.color;c.fillRect(-p.r*.7,-p.r*.45,p.r*1.4,p.r*.9);c.restore()}
         else if(p.kind==='bang'){c.globalAlpha=1;toy(c,'fx-hit-'+tone(p.color),k*6.99,p.x,p.y,p.r*2.7,{rot:p.turn})}
         else if(p.kind==='wave'){const z=p.r/60*(.25+.85*(1-(1-k)**3));c.globalAlpha=(1-k)**1.2*.85;lay(c,BLOW.wave(p.color),p.x,p.y,z,z*(p.flat||1))}
         else if(p.kind==='rays'){c.globalAlpha=.42*(1-k);c.translate(p.x,p.y);c.rotate(p.turn);lay(c,BLOW.rays(p.color),0,0,p.r/98*pop(Math.min(1,k*3)));c.rotate(-p.turn);c.translate(-p.x,-p.y)}
         else if(p.kind==='streak'){const q=Math.atan2(p.vy,p.vx);c.globalAlpha=1-k*k;c.translate(p.x,p.y);c.rotate(q);lay(c,BLOW.streak(p.color),0,0,p.r/50,p.r/50*(1-k*.7));c.rotate(-q);c.translate(-p.x,-p.y)}
         else if(p.kind==='swipe'){c.globalAlpha=1;toy(c,'fx-cut',k*5.99,p.x,p.y,p.r*2.3,{rot:p.turn,sy:p.s<0?-1:1})}
         else if(p.kind==='cloud'){c.globalAlpha=a*.9;lay(c,BLOW.cloud(p.color),p.x,p.y,p.r/21*(.6+pop(Math.min(1,k*2.4))*.5)*(1-k*.35))}
         else if(p.kind==='chunk'){c.translate(p.x,p.y);c.rotate(p.turn);lay(c,BLOW.chunk(p.color),0,0,p.r/11);c.rotate(-p.turn);c.translate(-p.x,-p.y)}
         else if(p.kind==='fly'){c.globalAlpha=1;if(p.paint)p.paint(c,p.x,p.y,k);else if(p.p)pic(c,p.p,p.x,p.y,p.r*2);else toy(c,p.s,0,p.x,p.y+p.r*.6,p.r*2,{rot:p.turn})}
         else if(p.kind==='pic')pic(c,p.s,p.x,p.y,p.r*2);
         else if(p.kind==='toy')toy(c,p.s,p.f||0,p.x,p.y,p.r*2,{rot:p.turn,sx:1-k*.3,sy:1-k*.3});
         else spot(c,p.x,p.y,p.r*(1-k*.6),p.color)
       }
       if(glows)lit(c,()=>{for(const p of list)if(GLOWING[p.kind]&&p.age>=0){
         const k=p.age/p.life;c.globalAlpha=k<.7?1:1-(k-.7)/.3;
         if(p.kind==='light')light(c,p.x,p.y,p.r*(1-k*.6),p.color,1);
       }});
       c.globalAlpha=1
     }
   }
 }
 // ---------------------------------------------------------------- toys
 // Strips of photographed toys (play-art.js). (x,y) is where it stands, size
 // the side of its uncut photo, so friends of one size stay of one size.
 const ART=globalThis.HavenArt||{sheets:{},at:{}},VER='?v=toy5';
 const sheetOf=n=>picture('art/'+n+'.webp'+(/^(pl|gate)-/.test(n)?VER:''));
 const strips=new Map();
 // A copy of a strip washed with a colour: a white flash, blue frost.
 function washed(name,color){
   const key=name+color;if(strips.has(key))return strips.get(key);
   const a=ART.at[name],im=sheetOf(a[0]);if(!im)return null;
   const p=a[9]||a[3]+2,cv=document.createElement('canvas');cv.width=p*a[5];cv.height=a[4];const x=cv.getContext('2d');
   x.drawImage(im,a[1],a[2],cv.width,a[4],0,0,cv.width,a[4]);x.globalCompositeOperation='source-atop';x.fillStyle=color;x.fillRect(0,0,cv.width,cv.height);
   if(strips.size>60)strips.delete(strips.keys().next().value);strips.set(key,cv);return cv
 }
 function toy(c,name,f,x,y,size,{flip=false,alpha=1,rot=0,sx=1,sy=1,wash='',up=0}={}){
   const a=ART.at[name];if(!a)return false;
   const im=wash?washed(name,wash):sheetOf(a[0]);if(!im)return false;
   const k=size/a[8],n=a[5],p=a[9]||a[3]+2,i=((Math.floor(f)%n)+n)%n;
   const was=c.globalAlpha,X=wash?i*p:a[1]+i*p,Y=wash?0:a[2];if(alpha<1)c.globalAlpha=was*Math.max(0,alpha);
   if(!rot&&!flip){c.drawImage(im,X,Y,a[3],a[4],x-a[6]*k*sx,y-(a[7]+up)*k*sy,a[3]*k*sx,a[4]*k*sy);c.globalAlpha=was;return true}
   c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(flip?-sx:sx,sy);
   c.drawImage(im,X,Y,a[3],a[4],-a[6]*k,-(a[7]+up)*k,a[3]*k,a[4]*k);c.restore();c.globalAlpha=was;return true
 }
 const frames=name=>ART.at[name]?.[5]||1;
 // Dream on the new sheets: the way he goes picks the row.
 function hero(c,x,y,size,{dx=0,dy=1,t=0,act='',...o}={}){
   if(act)return toy(c,'dream-'+act,t*frames('dream-'+act),x,y,size,{flip:dx<-.01,...o});
   const s=Math.atan2(dy,Math.abs(dx)),row=s>1.18?'s':s>.4?'se':s>-.4?'e':s>-1.18?'ne':'n';
   // Two soft bounces a round: low as a foot lands, tall as he springs off.
   const b=Math.sin(t*TAU*2)*.045;
   return toy(c,'dream-'+row,t*8,x,y,size,{flip:dx<-.01&&row!=='s'&&row!=='n',sx:1-b,sy:1+b,...o})
 }
 // Light: soft round glows that add up. Call inside lit(c,()=>{...}).
 // Glare hides what is hit, so light stays a hint; the shapes do the talking.
 const GLOW=.42,lights=new Map();
 function lamp(color){
   if(!lights.has(color)){const q=document.createElement('canvas');q.width=q.height=96;const x=q.getContext('2d'),g=x.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'rgba('+color+',1)');g.addColorStop(.25,'rgba('+color+',.55)');g.addColorStop(.6,'rgba('+color+',.14)');g.addColorStop(1,'rgba('+color+',0)');x.fillStyle=g;x.fillRect(0,0,96,96);lights.set(color,q)}
   return lights.get(color)
 }
 function light(c,x,y,r,color='255,190,80',a=1,ry=r){if(r<=0||a<=0)return;const w=c.globalAlpha;c.globalAlpha=w*Math.min(1,a)*GLOW;c.drawImage(lamp(color),x-r,y-ry,r*2,ry*2);c.globalAlpha=w}
 function lit(c,f){const w=c.globalCompositeOperation;c.globalCompositeOperation='lighter';f();c.globalCompositeOperation=w}
 // A living toy flame: slim tongues that whip to a sharp tip, one colour inside
 // the other, small ones tearing off the top, and the light they give.
 function tongue(c,x,y,w,h,t,k,lean=0){
   const a=Math.sin(t*8.5+k*1.7),b=Math.sin(t*13+k*2.9),tip=x+lean*h+(a*.30+b*.14)*w*1.5,mid=x+lean*h*.45-a*w*.26,up=y-h;
   c.moveTo(x,y);
   c.bezierCurveTo(x-w*.62,y+w*.02,x-w*1.24,y-h*.16,mid-w*.60,y-h*.44);
   c.bezierCurveTo(mid-w*.24,y-h*.62,tip-w*.30,up+h*.20,tip,up);
   c.bezierCurveTo(tip+w*.04,up+h*.22,mid+w*.46,y-h*.60,mid+w*.66,y-h*.40);
   c.bezierCurveTo(x+w*1.22,y-h*.15,x+w*.62,y+w*.02,x,y);
 }
 // [how far aside, half width, height, its own beat, leaning]
 const TONGUES=[[0,.52,1,0,0],[-.36,.36,.74,1.3,-.07],[.38,.35,.68,2.7,.08],[-.64,.24,.46,4.1,-.17],[.66,.23,.42,5.2,.18]];
 const HEAT=[[1,1,'#ff4d1f'],[.76,.80,'#ff8a1e'],[.52,.58,'#ffc52e'],[.27,.34,'#fff3b4']];
 function fire(c,x,y,r,t,k=1){
   lit(c,()=>light(c,x,y-r*1.1,r*3,'255,130,36',.40*k,r*3.4));
   const h=r*3.35*(1+Math.sin(t*9)*.05+Math.sin(t*15.7)*.03);
   for(const [fat,tall,col] of HEAT){
     c.beginPath();for(const [dx,w,q,f,lean] of TONGUES)if(tall>.7||!f||tall>.5&&q>.6)tongue(c,x+dx*r*(.28+fat*.62),y-r*.10*(1-fat),w*r*fat,h*q*tall*(1+Math.sin(t*11+f*2.1)*.09),t,f,lean);
     c.fillStyle=col;c.fill()
   }
   for(let i=0;i<3;i++){const p=(t*1.25+i/3)%1,z=r*.30*(1-p),X=x+Math.sin(t*3+i*2.3)*r*.42,Y=y-h*(.72+p*.62);if(z>.6){c.beginPath();tongue(c,X,Y,z*.5,z*2.1,t*1.4,i*3);c.fillStyle=p<.45?'#ffc52e':'#ff7a22';c.fill()}}
   lit(c,()=>light(c,x,y-r*.8,r*.95,'255,220,120',.32*k,r*1.3))
 }
 // pop: in like a jelly, a little too big, a little too small, then still.
 // jelly: how flat something is squeezed so long after a blow (sx 1+j, sy 1-j).
 const ease=(a,b,k)=>a+(b-a)*k,pop=k=>k<=0?0:k>=1?1:1-Math.exp(-5.2*k)*Math.cos(k*11.5)*(1-k*.6),
   jelly=(age,amp=.2)=>age<0||age>.7?0:amp*Math.exp(-age*6.5)*Math.cos(age*24);
 // The same toys on the page: a cut-out that may run through its frames.
 function chip(name,em=3,{run=0,frame=0,cls=''}={}){
   const a=ART.at[name];if(!a)return '';
   const k=em/Math.max(a[3],a[4]),[W,H]=ART.sheets[a[0]],p=(a[9]||a[3]+2)*k,q=n=>+n.toFixed(3)+'em';
   return '<i class="toy '+cls+(run?' run':'')+'" style="width:'+q(a[3]*k)+';height:'+q(a[4]*k)+';background-image:url(art/'+a[0]+'.webp'+(/^(pl|gate)-/.test(a[0])?VER:'')+');background-size:'+q(W*k)+' '+q(H*k)+';background-position:'+q(-a[1]*k-frame*p)+' '+q(-a[2]*k)+(run?';--to:'+q(-a[1]*k-a[5]*p)+';animation-duration:'+run+'s;animation-timing-function:steps('+a[5]+')':'')+'"></i>'
 }
 const need=list=>list.filter(n=>!sheetOf(n));
 const pen=Object.freeze({VER,TAU,FONT,text,round,shade,glow,star,heart,dream,pic,picture,toy,hero,frames,at:n=>ART.at[n],light,lit,fire,ease,pop,jelly,stamp,lay,spot,chip});

 // ---------------------------------------------------------------- stage
 // Pointer travel is measured in CSS pixels. A slow stroke can creep a few
 // steps. On a deliberate reversal the base follows the thumb immediately.
 function dragStick(f,x,y,gain=1){
   const radius=25/gain,dead=4;
   let dx=x-f.x0,dy=y-f.y0,d=Math.hypot(dx,dy);
   const ax=f.x-f.x0,ay=f.y-f.y0,a=Math.hypot(ax,ay);
   if(a>=radius*.82&&!f.turn)f.turn={x:f.x,y:f.y,ux:ax/a,uy:ay/a};
   if(f.turn){
     const q=f.turn,vx=x-q.x,vy=y-q.y,back=-(vx*q.ux+vy*q.uy);
     if(back<=0||Math.abs(vy*q.ux-vx*q.uy)>8)f.turn=null;
     else if(back>=8){
       f.x0=q.x;f.y0=q.y;dx=vx;dy=vy;d=Math.hypot(dx,dy);f.turn=null
     }
   }
   if(d>radius){f.x0=x-dx/d*radius;f.y0=y-dy/d*radius}
   f.x=x;f.y=y;
   const u=Math.min(1,Math.max(0,(d-dead)/(radius-dead)));
   const power=u?(.14+.86*u*(1.46-.46*u)):0;
   return {x:dx/(d||1)*power,y:dy/(d||1)*power}
 }
 const controls={
   snow:['나무를 톡 누르면 가서 베어요. 장작을 모아 왼쪽 위 모닥불을 눌러요.','방향키로 걷고 스페이스로 불에 돌아와요.'],
   road:['가고 싶은 줄을 누르거나 좌우로 밀어요. 공격은 저절로 나가요.','왼쪽과 오른쪽 방향키로 자리를 옮겨요.'],
   tower:['이길 수 있는 숫자를 눌러요. 빈 곳을 밀면 탑을 둘러볼 수 있어요.','Z 되돌리기 · H 힌트 · 스페이스 둘러보기'],
   fair:['조리대나 손님을 톡 누르면 드림이가 찾아가요.','방향키로 이동하고 스페이스로 일해요.'],
   hymn:['빨강은 북 가운데, 파랑은 테두리를 두드려요.','F/J 가운데 · D/K 테두리'],
   sky:['화면 어디서든 끌어 날아요. 불꽃이 차면 단추를 눌러요.','방향키로 날고 스페이스로 불꽃을 써요.'],
   stairs:['오른쪽은 그대로 한 칸, 왼쪽은 돌아서 한 칸 올라요.','오른쪽 키로 오르고 왼쪽 키로 돌아요.'],
   jump:['뛰고 싶은 쪽을 꾹 눌러 힘을 모으고 떼면 폴짝!','좌우 방향키를 꾹 눌렀다 떼요.'],
   nest:['좌우로 밀다가 손을 떼면 공이 떨어져요. 같은 친구를 합쳐요.','좌우로 맞춘 뒤 아래 방향키로 떨어뜨려요.'],
   train:['손가락을 밀어 짝꿍을 태워요. 짧게 톡 누르면 기적을 울려요.','방향키로 달리고 스페이스로 기적을 울려요.']
 };
 const adjustable=['snow','road','fair','sky','train'];
 const feel=(S,k)=>[.74,1,1.34][box(S).feel?.[k]]||1;
 function create({S,img,ui,art,save,sheet,closeSheet,render,toast,celebrate,sound,count,award,resGem,shops,upgrade,calm,can,bloom}){
   const $=id=>document.getElementById(id);
   const root=$('play'),view=$('playView'),hud=$('playHud'),over=$('playOver'),hallBox=$('playHall'),pickBox=$('playPick'),glass=$('playGlass'),words=$('playWords'),c=view.getContext('2d',{alpha:false});
   let L=null,noLight=!globalThis.PlayLight,drags=0;
   const make={snow:()=>PlaySnow,road:()=>PlayGuard,tower:()=>PlayTower,fair:()=>PlayFair,hymn:()=>PlayHymn,sky:()=>PlaySky,stairs:()=>PlayStairs,jump:()=>PlayJump,nest:()=>PlayNest,train:()=>PlayTrain};
   let game=null,kind='',level=1,plan={},golden=false,raf=0,last=0,w=0,h=0,dpr=1,hudText='',ended=0,finger=null,stick={x:0,y:0},keys=new Set(),shake=0,flash=0,hold=0,fine=0,pace=[0,0,0],capped=false,hudT=0,layers=new Map(),primed=new Set(),waiting=null,intro=0,choice=null,slow=0,punch=0,punchV=0,kickX=0,kickY=0,kickVX=0,kickVY=0,buzzed=0;
   dprNow=()=>dpr;
   // A single pause covers a manually opened break and losing app focus.
   // Resume is always intentional, so looking at a notification costs no turn.
   const rest=$('playBreak');
   let paused=false,finishNow=null,replyTimer=0,gain=1;
   function releaseInput(){
     const p=finger;finger=null;keys.clear();stick={x:0,y:0};
     if(p&&view.hasPointerCapture?.(p.id))view.releasePointerCapture(p.id);
     game?.cancel?.()
   }
   function resetOverlay(){
     clearTimeout(replyTimer);finishNow=null;paused=false;
     rest.hidden=true;rest.replaceChildren();hud.inert=pickBox.inert=false
   }
   function resume(){
     if(!paused||!game||document.hidden)return;
     resetOverlay();game.resume?.();last=performance.now();view.focus({preventScroll:true});
     if(choice)pickBox.querySelector('button')?.focus({preventScroll:true})
   }
   function pause(){
     if(!open()||!game||paused||ended||!over.hidden)return;
     paused=true;releaseInput();game.pause?.();hud.inert=pickBox.inert=true;
     const [touch,keyboard]=controls[kind],adjust=adjustable.includes(kind),index=[.74,1,1.34].indexOf(gain);
     rest.innerHTML='<div class="plBreakBox">'+
       '<div class="plBreakHead">'+chip(GAMES[kind].pic,4.3)+'<div><small>'+GAMES[kind].name+(level?' · '+level+(kind==='hymn'?'번':'단계'):' · 무한')+'</small><h2 id="breakName">잠깐 쉬어요</h2></div></div>'+
       '<p>'+touch+'<small>'+keyboard+'</small></p>'+
       (adjust?'<div class="plFeel" role="group" aria-label="손가락 감도"><b>손가락 감도</b>'+['살살','기본','빠르게'].map((s,i)=>'<button data-play="feel" data-i="'+i+'" aria-pressed="'+(index===i)+'">'+s+'</button>').join('')+'</div>':'')+
       '<div class="plBreakNav"><button class="big green" data-play="resume">계속하기</button>'+
       '<button class="big amber" data-play="again">다시 하기</button><button class="mini" data-play="hub">놀이 지도</button><button class="mini" data-play="village">마을로</button></div></div>';
     rest.hidden=false;
     rest.querySelector('[data-play=resume]').focus({preventScroll:true})
   }
   function setFeel(i){
     if(!paused||!adjustable.includes(kind)||![0,1,2].includes(i))return;
     const b=box(S);b.feel={...b.feel,[kind]:i};gain=feel(S,kind);save();
     for(const button of rest.querySelectorAll('[data-play=feel]'))button.setAttribute('aria-pressed',String(+button.dataset.i===i))
   }
   function away(){
     if(!open()||!game)return;
     if(ended)finishNow?.();
     else pause()
   }
   addEventListener('blur',away);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
   addEventListener('pagehide',away);

   const open=()=>!root.hidden,games=()=>KINDS.filter(k=>opened(S,k));
   // About a million dots are plenty for a hand-held screen, and far lighter.
   const best=()=>Math.max(1.5,Math.min(2,Math.sqrt(1.05e6/(w*h))));
   function fit(){
     const r=root.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);fine||=best();dpr=Math.min(fine,devicePixelRatio||1);
     const W=Math.round(w*dpr),H=Math.round(h*dpr);if(view.width!==W||view.height!==H){view.width=W;view.height=H;layers.clear()}
   }
   const warm=list=>need(list);
   const hall=PlayHall.create({S,P:globalThis.HavenPlay,el:hallBox,ui,img,sound:(n,k)=>sound(n,k),start,leave,save,celebrate,games,open,calm,warm,
     goals:(k,lv)=>make[k]().goals(HavenGear.stage(k,lv).base),taste:(k,lv)=>make[k]().taste?.(lv),title:(k,lv)=>make[k]().title?.(lv),openChest(){const got=openChest(S);if(got){save();render()}return got}});
   const host={
     pen,calm,sound:(n,k)=>sound(n,k),
     shake:n=>{if(!calm())shake=Math.max(shake,n)},flash:n=>{if(!calm())flash=Math.max(flash,n)},
     // A held breath on a big moment: the clock almost stops.
     hold:s=>{if(!calm())hold=Math.max(hold,s)},
     slow:s=>{if(!calm())slow=Math.max(slow,s)},
     // The camera leans into a blow and springs back; the phone gives a short tap.
     punch:n=>{if(!calm())punchV=Math.min(1.6,Math.max(punchV,n*24))},
     kick:(x,y)=>{if(!calm()){kickVX=x*30;kickVY=y*30}},
     buzz:n=>{const t=performance.now();if(calm()||t-buzzed<55)return;buzzed=t;try{navigator.vibrate?.(n)}catch{}},
     // A backdrop that stands still is painted once, dot for dot, until it changes.
     layer(name,key,paint){
       let q=layers.get(name);if(!q){q={key:null,cv:document.createElement('canvas')};layers.set(name,q)}
       if(q.key!==key){q.key=key;const v=q.cv;v.width=view.width;v.height=view.height;const g=v.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);if(paint(g)===false)q.key=null}
       return q.cv
     },
     get dpr(){return dpr},
     get stick(){return stick},sparks,get light(){return LIGHT},get busy(){return !!choice},
     // Three gifts, one hand: the game waits while the player chooses.
     pick(list,done,title='하나 골라요'){
       if(choice)return;choice={list,done};releaseInput();sound('gift');
       pickBox.innerHTML='<div class="ppRow"><h3>'+title+'</h3>'+list.map((q,i)=>'<button class="ppCard'+(q.rare?' rare':'')+'" data-play="pick" data-i="'+i+'" style="--i:'+i+'"><span>'+chip(q.pic,4.2)+'</span><b>'+q.name+'</b><small>'+q.line+'</small></button>').join('')+'</div>';
       pickBox.hidden=false;const card=choice;setTimeout(()=>{if(choice===card&&!paused)pickBox.querySelector('button')?.focus({preventScroll:true})},350)
     }
   };
   function choose(i){const q=choice;if(!q)return;choice=null;pickBox.hidden=true;pickBox.innerHTML='';sound('power');last=performance.now();view.focus({preventScroll:true});q.done(i)}
   function readKeys(){
     const x=(keys.has('arrowright')||keys.has('d'))-(keys.has('arrowleft')||keys.has('a')),y=(keys.has('arrowdown')||keys.has('s'))-(keys.has('arrowup')||keys.has('w'));
     const n=Math.hypot(x,y)||1;stick={x:x/n,y:y/n}
   }
   // While the toys are fetched Dream runs across the screen.
   function loading(dt){
     waiting.t+=dt;const left=need(waiting.list),more=game.ready?.()??1,k=(1-left.length/Math.max(1,waiting.list.length))*(more?1:Math.min(.92,.4+waiting.t*.12));waiting.k+=(k-waiting.k)*Math.min(1,dt*6);
     const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7ccbff');g.addColorStop(1,'#fff1cf');c.fillStyle=g;c.fillRect(0,0,w,h);
     const W=Math.min(280,w*.7),x=w/2-W/2,y=h*.56;round(c,x,y,W,18,9);c.fillStyle='#fff';c.fill();round(c,x+3,y+3,Math.max(12,(W-6)*waiting.k),12,6);c.fillStyle='#ff9a3e';c.fill();
     hero(c,x+W*waiting.k,y-3,104,{dx:1,dy:.2,t:waiting.t*1.6});
     // Each sheet is unpacked and handed to the screen here, not in the middle of the game.
     const im=waiting.list.map(sheetOf).find(q=>q&&!primed.has(q));if(im){primed.add(im);c.globalAlpha=.01;c.drawImage(im,0,0,2,2);c.globalAlpha=1}
     if(!im&&!left.length&&more&&waiting.t>.25||waiting.t>14)waiting=null
   }
   function frame(t){
     raf=requestAnimationFrame(frame);
     const gone=(t-last)/1000||0;let dt=Math.min(.05,gone);last=t;
     if(paused||document.hidden||$('sheet').open)return;
     c.setTransform(dpr,0,0,dpr,0,0);
     if(!game){if(hall.mode){hall.tick(dt,w,h);hall.draw(c)}return}
     if(waiting)return loading(dt);
     if(hud.querySelector('.plTwist.wait'))hud.querySelector('.plTwist').classList.remove('wait');
     const real=dt;
     if(hold>0){hold-=dt*1.35;dt*=.16}else if(slow>0){slow-=dt;dt*=.4}
     // A phone that cannot keep up gets a slightly coarser picture, never a slower game.
     if(pace&&gone<(LIGHT?1.2:.25)&&!choice){
       pace[0]+=gone;if(++pace[1]>=20||pace[0]>1.8&&pace[1]>5){
         // Coarser step by step while it is slow. A phone that holds a steady
         // pace of its own (saving power, about 30 a second) gains nothing by
         // that: be sharp again, but only for as long as it keeps that pace.
         const now=pace[0]/pace[1],was=pace[2]||now;pace=[0,0,now>.022?was:0];
         // Hopelessly slow with the light on: go straight to the plain picture.
         if(now>.085&&LIGHT&&!glass.dataset.keep){if(++drags>1){noLight=true;drags=0}pace=[0,0,0]}
         else if(drags=0,now>.022){
           if(capped){if(now>.042){fine=1;fit();pace=null;if(now>.055&&!glass.dataset.keep)noLight=true}}
           else if(dpr>1){fine=Math.max(1,dpr-.36);fit()}
           else if(fine<best()&&now<.037&&now>was*.86){capped=true;fine=best();fit()}
           else pace=null
         }
       }
     }
     if(intro>0)intro-=real;else if(!choice)game.tick(dt,stick,w,h);
     if(rich!==(dpr<1.2&&(devicePixelRatio||1)>1.2?.6:1))rich=rich<1?1:.6;
     // Springs, in small steps so that they hold at any pace.
     for(let i=0;i<3;i++){const q=real/3;punchV+=(-420*punch-19*punchV)*q;punch+=punchV*q;kickVX+=(-520*kickX-20*kickVX)*q;kickX+=kickVX*q;kickVY+=(-520*kickY-20*kickVY)*q;kickY+=kickVY*q}
     shake=Math.max(0,shake-real*26);flash=Math.max(0,flash-real*2.4);
     c.setTransform(dpr,0,0,dpr,0,0);
     const shine=LIGHT=game.mood&&!noLight&&L?.ok?L:null;if(shine)shine.begin(w,h,dpr,dt);if(glass.hidden===!!shine){glass.hidden=words.hidden=!shine}
     c.save();
     // Leaning never shows the edge of the picture: it is drawn a little larger.
     const jx=kickX+(shake>.2?Math.sin(t*.083)*shake*.5:0),jy=kickY+(shake>.2?Math.cos(t*.107)*shake*.5:0);
     if(Math.abs(jx)+Math.abs(jy)>.25||Math.abs(punch)>.0012){const z=Math.max(1+punch,1+2*Math.abs(jx)/w,1+2*Math.abs(jy)/h);c.translate(w/2+jx,h/2+jy);c.scale(z,z);c.translate(-w/2,-h/2)}
     game.draw(c,w,h);c.restore();
     if(shine&&!shine.end(game.mood(flash)))glass.hidden=words.hidden=true;
     const over_=shine?shine.words(c):c;
     if(flash>0&&!shine){c.fillStyle='rgba(255,250,225,'+Math.min(.22,flash*.5)+')';c.fillRect(0,0,w,h)}
     if(finger&&game.stick)drawStick(over_);
     const s=t-hudT>110||game.over?game.hud?.()||'':hudText;if(s!==hudText){hudT=t;hudText=s;hud.querySelector('.plInfo').innerHTML=s}
     if(game.over&&!ended){ended=1;finish(game.over)}
   }
   function drawStick(c){
     const {x0,y0,x,y}=finger,d=Math.hypot(x-x0,y-y0)||1,k=Math.min(32/d,32*gain/25);
     c.fillStyle='#ffffff2e';c.strokeStyle='#ffffff8c';c.lineWidth=3;c.beginPath();c.arc(x0,y0,48,0,TAU);c.fill();c.stroke();
     c.fillStyle='#ffffffc8';c.beginPath();c.arc(x0+(x-x0)*k,y0+(y-y0)*k,21,0,TAU);c.fill()
   }
   const at=e=>{const r=view.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
   view.addEventListener('pointerdown',e=>{
     if(!game||paused||ended||choice||waiting||e.button!==0)return;e.preventDefault();
     if(document.activeElement!==view)view.focus({preventScroll:true});
     if(intro>0){intro=0;hud.querySelector('.plTwist')?.remove()}
     const [x,y]=at(e);
     // A button painted on the stage answers at once, and to a second finger too.
     if(finger?game.second?.(x,y):game.grab?.(x,y))return;if(finger)return;
     if(game.multi)return game.down(x,y,w,h,e.pointerId,e.timeStamp);          // both thumbs at once
     finger={id:e.pointerId,x0:x,y0:y,x,y};keys.clear();stick={x:0,y:0};
     try{view.setPointerCapture(e.pointerId)}catch{}
     game.down?.(x,y,w,h)
   });
   const motion=(x,y)=>{
     if(game?.stick)stick=dragStick(finger,x,y,gain);
     else{finger.x=x;finger.y=y}
     game?.move?.(x,y,w,h)
   };
   view.addEventListener('pointermove',e=>{
     if(finger&&e.pointerId===finger.id)motion(...at(e))
   });
   const lift=e=>{
     if(!finger||e.pointerId!==finger.id)return;
     if(e.type!=='pointerup'){releaseInput();return}
     // On a short flick the last sample may arrive only with pointerup.
     const [x,y]=at(e);
     if(x!==finger.x||y!==finger.y)motion(x,y);
     finger=null;readKeys();game?.up?.(x,y,w,h)
   };
   view.addEventListener('pointerup',lift);view.addEventListener('pointercancel',lift);view.addEventListener('lostpointercapture',lift);
   addEventListener('keydown',e=>{
     if(!open()||$('sheet').open)return;
     const k=e.key.toLowerCase();
     if(k==='escape'||(k==='p'&&game&&!ended&&!e.metaKey&&!e.ctrlKey&&!e.altKey)){
       e.preventDefault();if(!e.repeat)back();return
     }
     if(paused){
       if(k==='tab'){
         const buttons=[...rest.querySelectorAll('button')],at=buttons.indexOf(document.activeElement);
         e.preventDefault();buttons[(at+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
       }
       return
     }
     if(ended||!game||waiting||choice||e.ctrlKey||e.metaKey||e.altKey)return;
     if(intro>0&&/^(arrow(up|down|left|right)|[wasd]| |enter)$/.test(k)){intro=0;hud.querySelector('.plTwist')?.remove()}
     if(game.key&&!e.target.closest?.('button')&&game.key(k,e.repeat,e.timeStamp))return e.preventDefault();
     if(!/^(arrow(up|down|left|right)|[wasd])$/.test(k))return;
     e.preventDefault();keys.add(k);readKeys()
   });
   addEventListener('keyup',e=>{
     if(!open()||!game||paused||choice||ended)return;
     const k=e.key.toLowerCase();game.keyup?.(k);if(keys.delete(k))readKeys()
   });
   if(globalThis.ResizeObserver)new ResizeObserver(()=>{if(open())fit()}).observe(root);
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-play]');if(!b)return;
     const a=b.dataset.play;if(paused&&!rest.contains(b))return;
     if(a!=='pick')sound('tap');
     if(a==='resume')return resume();
     if(a==='feel')return setFeel(+b.dataset.i);
     if(a==='village')return leave();
     if(a==='plaza')return hub();
     if(!game&&hall.press(a,b))return;
     if(a==='quit')back();
     else if(a==='how')FirstSteps.game(b.closest('.map')?.classList[1]||kind,GAMES[b.closest('.map')?.classList[1]||kind].name,chip,null,true);
     else if(a==='pick')choose(+b.dataset.i);
     else if(a==='run')start(kind,0);
     else if(a==='again')start(kind,level);
     else if(a==='next')start(kind,level<LAST||HavenGear.farOpen(S,kind)?level+1:level);
     else if(a==='hub')toMap(b.dataset.from);
     else if(a==='grow'){toMap();hall.press('grow',b)}
     else game?.press?.(a,b)
   });
   // One step back: from a game to its map, from the map to the plaza, home.
   function back(){
     if(!game){if(!hall.back())leave();return}
     if(ended){if(finishNow)finishNow();else toMap();return}
     if(paused)resume();else pause()
   }
   function show(){
     resetOverlay();releaseInput();closeSheet();$('toast').classList.remove('show');
     $('village').hidden=true;root.hidden=false;over.hidden=true;over.innerHTML='';pickBox.hidden=true;pickBox.innerHTML='';choice=null;waiting=null;
     glass.hidden=words.hidden=true;LIGHT=null;ended=0;hold=slow=punch=punchV=kickX=kickY=kickVX=kickVY=0;shake=flash=0;finger=null;keys.clear();stick={x:0,y:0};hudText='';hudT=0;layers.clear();if(pace)pace=[0,0,0];
     fit();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame)
   }
   function toMap(from=0){const k=kind||'snow',deep=!!game&&far(k,level);game?.stop?.();game=null;show();Sounds.scene(k);root.dataset.game='hall';hallBox.hidden=false;hall.size(w,h);const at=+from&&(deep||GAMES[k].free||land(next(S,k))===land(+from))?+from:0;hall.map(k,deep?LANDS:undefined,at)}
   function hub(note=''){game?.stop?.();game=null;show();Sounds.scene('town');root.dataset.game='hall';hallBox.hidden=false;hall.size(w,h);hall.plaza(note)}
   function start(k,lv=next(S,k)){
     if(!GAMES[k]||!opened(S,k))return;
     if(globalThis.FirstSteps?.game(k,GAMES[k].name,chip,()=>start(k,lv)))return;
     game?.stop?.();kind=k;level=may(S,k,lv)?lv:next(S,k);if(GAMES[k].free){box(S).spot=land(level,k);box(S).song=level;save()}const run=level===0,st=plan=run?{base:0,rise:0,hard:null,twist:'',rec:0,far:0,run}:HavenGear.plan(S,k,level);golden=PlayTrail.gold(S);show();Sounds.scene(k==='hymn'?'quiet':k);
     hall.hide();hallBox.hidden=true;root.dataset.game=k;
     gain=feel(S,k);view.focus({preventScroll:true});view.setAttribute('aria-label',GAMES[k].name+' · '+controls[k][0]);
     hud.querySelector('.plName').innerHTML='<b>'+(run?'무한 모드':st.far?'별길':k==='hymn'?PlayHymn.title(level):GAMES[k].lands[land(level)])+'</b><small>'+(run?'':st.far?st.far+'층':k==='hymn'?PlayHymn.hard(level):boss(level)?'대장':level)+'</small>';
     hud.querySelector('.plInfo').innerHTML='';
     const M=make[k]();
     if(M.LIT&&!noLight&&!L){L=PlayLight.create(view,glass,words);noLight=!L}LIGHT=M.LIT&&L?.ok&&!noLight?L:null;
     game=M.create({...host,get gain(){return gain},get light(){return LIGHT},get poor(){return fine<.8},get stick(){return stick},get dpr(){return dpr},get busy(){return !!choice},level:st.base,land:land(st.base,k),boss:!run&&boss(level,k),king:GAMES[k].boss[land(st.base,k)],skill:skill(S,k),first:!box(S).best[k],shops:shops(),up:upgrade,
       seed:run?Math.floor(Math.random()*1e6):st.far?st.far*977+KINDS.indexOf(k)*31+5:undefined,top:k==='hymn'?box(S).top[level-1]:0,opt:{gear:HavenGear.GAMES.includes(k)?HavenGear.stats(S,k):{},rise:st.rise,hard:st.hard??undefined,twist:st.twist,far:st.far,run,best:run?box(S).run[k]:0}});
     // What is special here, told in one glance.
     hud.querySelector('.plTwist')?.remove();
     root.classList.toggle('gold',golden);const news=[...golden?[['황금 판!','','선물이 두 배예요']]:[],...st.twist?[HavenGear.TWIST[k][st.twist]]:[]];
     intro=news.length&&k!=='hymn'?1.5:0;if(st.twist)hud.querySelector('.plName').insertAdjacentHTML('beforeend','<i class="plMark">'+chip(HavenGear.TWIST[k][st.twist][1],1.4)+'</i>');
     if(news.length){const q=document.createElement('div');q.className='plTwist wait'+(golden?' gold':'');q.innerHTML=news.map(([name,pic,line])=>'<p>'+(pic?chip(pic,3):img('coin'))+'<span><b>'+name+'</b><small>'+line+'</small></span></p>').join('');q.addEventListener('animationend',e=>e.target===q&&q.remove());hud.append(q)}
     const list=['pl-fx',...(M.sheets?.(st.base)||[])];if(need(list).length||list.some(n=>!primed.has(sheetOf(n)))||game.ready&&!game.ready())waiting={list,t:0,k:0}
   }
   function leave(){
     resetOverlay();releaseInput();cancelAnimationFrame(raf);game?.stop?.();game=null;Sounds.track?.free();hall.hide();root.hidden=true;over.hidden=true;pickBox.hidden=true;choice=null;$('village').hidden=false;
     Sounds.scene('town',0);render()
   }
   const loot=g=>(g.ball?'<span>'+HavenGear.ICON.ball()+'<b>+'+g.ball+'</b></span>':'')+(g.dust?'<span>'+HavenGear.ICON.dust()+'<b>+'+g.dust+'</b></span>':'');
   // One more step on the road of gifts, and the wishes that came true.
   const road=(way,asks)=>'<div class="plWay">'+PlayTrail.road(S,{chip,ui,img},{from:way.from,steps:way.steps})+(way.got.length||asks.length?'<ul>'+way.got.map(g=>'<li class="'+(g.kind==='box'?'grand':'')+'">'+PlayTrail.bag(g.pay,{chip,ui,img})+'</li>').join('')+asks.map(q=>'<li class="ask">'+chip(q.pic,1.7)+'<small>'+q.line+'</small>'+PlayTrail.bag(q.pay,{chip,ui,img})+'</li>').join('')+'</ul>':'')+'</div>';
   function finish(end){
     // Book the result once at the finish line. Only showing the card is
     // delayed for the celebration. A later round can never inherit it.
     const round=game,available=games(),before=bloom?.score();
     releaseInput();
     {
       const won=end.won;let body='';
       if(end.run){
         const win=endless(S,kind,end.n,end.coins),gear=HavenGear.gain(S,kind,{won:false,level:Math.max(1,Math.min(LAST,Math.round(end.n*12.5/(GAMES[kind].per||100)))),part:1,gold:golden}),way=PlayTrail.walk(S,kind,{won:end.n>=(GAMES[kind].per||100)}),asks=PlayTrail.after(S,kind,{won:false,turn:way.turn});
         gear.ball=(gear.ball||0)+win.ball;S.market.coins+=win.coins;stickers(S,kind,end.met||[]);save();sound(win.top?'win':'finish');if(win.top)celebrate(innerWidth/2,innerHeight*.32,150);
         body='<div class="plSad">'+chip(win.top?'crown':end.pic||'boots',6)+'</div><h2>'+(win.top&&win.was?'새 기록!':end.title||'잘 올랐어요!')+'</h2><div class="plScore'+(win.top?' new':'')+'"><b>'+end.n.toLocaleString('ko')+(end.unit||'칸')+'</b><small>'+(win.top?win.was?'지난 기록보다 +'+(end.n-win.was):'첫 기록!':'최고 '+win.best.toLocaleString('ko')+(end.unit||'칸'))+'</small></div>'+
           '<div class="plPrize">'+loot(gear)+(win.coins?'<span>'+img('coin')+'<b>+'+win.coins+'</b></span>':'')+(win.candy?'<span>'+chip('candy',1.6)+'<b>+'+win.candy+'</b></span>':'')+'</div>'+road(way,asks)+
           '<div class="plNav"><button class="big green" data-play="run">다시 하기</button><button class="mini" data-play="hub">지도</button></div>'
       }else if(won){
         const deep=far(kind,level),gear=HavenGear.gain(S,kind,{won:true,level,fresh:!did(S,kind,level),daily:!box(S).got.includes(kind),gold:golden,twist:!!plan.twist}),song=kind==='hymn',old=song?box(S).top[level-1]:0,top=song?score(S,level,end.score):null;
         const done=(end.marks||[1,0,0]).reduce((a,v,i)=>a|(v?1<<i:0),0)|1,win=prize(S,kind,level,bits(done),end.coins||0),got=record(S,kind,level,done,end.met);
         if(golden)win.coins*=2;S.market.coins+=win.coins;
         for(const [r,n] of Object.entries(win.res))S.res[r]=(S.res[r]||0)+n;
         if(win.ticket)award(1,GAMES[kind].name+' '+(deep?'별길 '+(level-LAST)+'층':level+'단계'));
         const three=bits(done)===3,way=PlayTrail.walk(S,kind,{won,three}),asks=PlayTrail.after(S,kind,{won,three,fresh:got.first,twist:!!plan.twist,turn:way.turn});
         count('play');save();
         sound(bits(done)===3?'win':'finish');celebrate(innerWidth/2,innerHeight*.32,160);
         const tasks=make[kind]().goals(HavenGear.stage(kind,level).base);
         body='<div class="plStars">'+tasks.map((g,i)=>'<span class="'+(got.now>>i&1?'on':'')+(done>>i&1&&!(got.was>>i&1)?' new':'')+'" style="--i:'+i+'">'+chip('star',i===1?4.4:3.6)+'</span>').join('')+'</div>'+
           '<h2>'+(end.title||'해냈어요!')+'</h2>'+
           (song?'<i class="plRank r'+PlayDisc.grade(end.score/PlayHymn.most(level))+'">'+PlayDisc.grade(end.score/PlayHymn.most(level))+'</i><div class="plScore'+(top!==null?' new':'')+'"><b>'+end.score.toLocaleString('ko')+'</b><small>'+(top===null?'최고 '+old.toLocaleString('ko'):top?'새 기록! +'+(end.score-top).toLocaleString('ko'):'첫 기록!')+'</small></div>':'')+
           (deep&&got.first?'<em class="plDaily">최고 '+(level-LAST)+'층!</em>':'')+
           '<ul class="plTasks">'+tasks.map((g,i)=>'<li class="'+(done>>i&1?'on':'')+'" style="--i:'+i+'">'+chip(g.pic,1.7)+'<span>'+g.t+'</span><i></i></li>').join('')+'</ul>'+
           '<div class="plPrize">'+loot(gear)+'<span>'+img('coin')+'<b>+'+win.coins+'</b></span>'+(got.candy?'<span>'+chip('candy',1.6)+'<b>+'+got.candy+'</b></span>':'')+Object.entries(win.res).map(([r,n])=>'<span>'+img(resGem(r))+'<b>+'+n+'</b></span>').join('')+(win.ticket?'<span>'+ui('ticket')+'<b>+1</b></span>':'')+'</div>'+
           (got.stickers.length?'<div class="plNew">'+got.stickers.slice(0,6).map((id,i)=>'<i style="--i:'+i+'">'+chip(id,2.9,{frame:/cheer/.test(id)?3:0})+'</i>').join('')+'<em>새 스티커!</em></div>':'')+
           (win.daily?'<em class="plDaily">오늘의 첫 승 보너스!</em>':'')+
           road(way,asks)+
           '<div class="plNav">'+(song?'<button class="big green" data-play="hub" data-from="'+level+'">다른 곡</button>':level<LAST||HavenGear.farOpen(S,kind)?'<button class="big green" data-play="next">'+(level===LAST?'별길로 ›':'다음 ›')+'</button>':'')+'<button class="big amber" data-play="again">한 번 더</button>'+(song?'':'<button class="mini" data-play="hub" data-from="'+level+'">지도</button>')+'</div>'
       }else{
         sound('lose');const gear=HavenGear.gain(S,kind,{won:false,level,part:end.part,gold:golden,twist:!!plan.twist}),way=PlayTrail.walk(S,kind),asks=PlayTrail.after(S,kind,{won,turn:way.turn}),song=kind==='hymn',old=song?box(S).top[level-1]:0,top=song&&end.score?score(S,level,end.score):null,strong=!song&&(HavenGear.ready(S,kind)||HavenGear.box(S).ball>0||SKILLS[kind].some((_,i)=>price(S,kind,i)&&box(S).candy>=price(S,kind,i)));
         if(end.met)stickers(S,kind,end.met);save();
         body='<div class="plSad">'+(chip(end.pic||'dream-dizzy',7,{run:.9})||img('worried'))+'</div><h2>'+(end.title||'아까워요!')+'</h2>'+(end.line?'<p>'+end.line+'</p>':'')+
           (song?'<div class="plScore'+(top!==null?' new':'')+'"><b>'+(end.score||0).toLocaleString('ko')+'</b><small>'+(top===null?'최고 '+old.toLocaleString('ko'):top?'새 기록! +'+(end.score-top).toLocaleString('ko'):'첫 기록!')+'</small></div>':'')+
           (end.part!=null?'<div class="plPart" aria-label="'+Math.round(end.part*100)+'%까지 왔어요"><i style="width:'+Math.round(end.part*100)+'%"></i></div>':'')+(gear.dust?'<div class="plPrize">'+loot(gear)+'</div>':'')+road(way,asks)+
           '<div class="plNav">'+(strong?'<button class="big amber" data-play="grow">키우기</button>':'')+'<button class="big green" data-play="again">다시 하기</button><button class="mini" data-play="hub"'+(song?' data-from="'+level+'">다른 곡':'>지도')+'</button></div>'
       }
       const note=bloom?.notice(before);
       if(note)body=body.replace('</h2>','</h2>'+note);
       const newGames=games().filter(k=>!available.includes(k));
       if(newGames.length){
         const b=box(S);b.told=[...new Set([...(b.told||available),...newGames])];save();
         const link='<button class="plUnlock" data-play="plaza">'+chip('star',2.3)+'<span>새 놀이가 열렸어요!<small>'+newGames.map(k=>GAMES[k].name).join(' · ')+'</small></span><b>›</b></button>';
         body=body.replace('</h2>','</h2>'+link)
       }
       finishNow=()=>{
         clearTimeout(replyTimer);finishNow=null;
         if(game!==round||!open())return;
         over.innerHTML='<div class="plCard'+(won?' won':'')+'">'+body+'</div>';over.classList.toggle('won',!!won);over.hidden=false;over.scrollTop=0;
         over.querySelector('.big')?.focus({preventScroll:true})
       };
       replyTimer=setTimeout(finishNow,end.wait??700)
     }
   }
   function chest(){const got=openChest(S);if(!got)return;save();sound('gift');celebrate(innerWidth/2,innerHeight*.5,170);render();hub(img('coin')+' +'+got.coins)}
   return {hub,start,leave,chest,open,map:k=>{kind=k;toMap()},waiting:()=>chests(S),fresh:()=>games().some(k=>!box(S).got.includes(k)),
     // A game that has just been opened is announced once.
     news(){const b=box(S),all=games();if(!b.told){b.told=all;save();return ''}const l=all.filter(k=>!b.told.includes(k));if(l.length){b.told.push(...l);save()}return l.map(k=>GAMES[k].name).join(', ')},pick:choose,
     get game(){return game},get paused(){return paused},get level(){return level},get hall(){return hall}}
 }
 return Object.freeze({dragStick,KINDS,GAMES,LAND,LANDS,LAST,STEP,COST,SKILLS,BOOK,land,boss,box,total,chests,next,nextIn,may,did,opened,later,until,gate,openTo,prize,record,endless,score,scores,stick:stickers,skill,price,raise,pageDone,pagePrize,openChest,dice,pen,sparks,create})
})();
