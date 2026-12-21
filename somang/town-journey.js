// The story owns the frontier. The map owns the player's current address.
// Only the active settlement is stored at the original top level. Shelved
// settlements keep their own residents, arranged lots and production clocks.
globalThis.TownJourney=(()=>{
 'use strict';
 const current=S=>S.journey?.here??0;
 const latest=S=>Seven.latest(S);
 function legacy(S){
   // An address moves out of the archive while the player lives there.
   const last=latest(S),saved=new Set([current(S),...Object.keys(S.journey?.towns??{}).map(Number)]);
   return [...saved].filter(p=>p>last).sort((a,b)=>a-b)
 }
 const hosts=[0,3,7,2,1,0,6];
 const lanternStops=[
   ['별마중 등대','깜빡, 깜빡, 한참 쉬고 깜빡. 바다에서 답이 와요.','landmark3'],
   ['밤하늘 종탑','별님이 종을 치면 등대지기가 불을 밝혀요.','goods2'],
   ['해먹 정자','가지에 걸린 파란 실이 바닷바람에 흔들려요.','grove3'],
   ['별빵 골목','저녁 배를 기다리며 다 같이 먹을 빵을 구워요.','goods0'],
   ['거울샘 언덕','샘에 고인 밤하늘에 별이 하나 더 떠 있어요.','gem-p9'],
   ['달빛 과수원','달이 뜨면 사과마다 작은 불빛이 맺혀요.','grove0'],
   ['조개등 부두','나루가 뱃머리에 조개 등잔을 달고 있어요.','landmark1'],
   ['은하수 덩굴길','포도 덩굴 아래로 반딧불이 길을 내요.','deco5']
 ];
 const icons=['fountain','stonegate','shell','apple','oven','parasol'];
 const regions=['햇살 들판','보랏빛 돌산','산호빛 물가','단풍 과수원','황금 밀밭','비꽃 숲'];
 const landmarks=['두레박 광장','발자국 돌문','진주빛 바위굴','사과 여관','냄비 빵집','버섯 우산정'];
 const hints=['옛 우물 앞에서 몽실이를 만나요.','돌문 아래 징검길에 작은 발자국이 남았어요.','굴 안에 파도가 실어 온 진주가 빛나요.',
   '달큰한 사과 향이 창가에 머물러요.','커다란 냄비 아래에서 빵이 노릇하게 익어요.','큼직한 버섯 아래에서 소나기를 피해요.'];
 // North, riverside, market, two western and two eastern destinations.
 const streets=[null,
   ['바위 시계탑','솔그늘 정자','몽돌 샛길','너럭바위 언덕','이끼 과수원','메아리 나루','돌담 포도밭'],
   ['바닷바람 풍차','조개 정자','소금빵 거리','파도 언덕','모래톱 과수원','진주 나루','바닷가 덩굴길'],
   ['잼 공방','단풍 정자','사과파이 길','노을 언덕','능금나무 길','잎새 나루','가을 포도원'],
   ['밀가루 방앗간','보리 정자','아침빵 골목','이삭 언덕','사과잼 길','밀자루 나루','건포도 밭'],
   ['빗방울 누각','우산 정자','꽃잎 샛길','구름 언덕','꿀벌 과수원','연잎 나루','이슬 덩굴원']
 ];
 const north=['tower','tower','mill','cottage2','mill','gazebo'];
 const northHints=['','바위산에 종소리가 오래도록 울려요.','짭짤한 바람이 날개를 돌려요.',
   '사과를 뭉근하게 졸이는 냄새가 나요.','보드라운 밀가루가 빵집으로 가요.','빗방울이 지붕 위에서 북을 쳐요.'];
 function themeOf({island:name,theme}){
   if(/돛|바다|나루|물비늘|부두|포구|등대|선착장|여울|해변|바닷|뱃|호수|파도|잔교|개울|물결|항$/.test(name))return 2;
   if(/돌|바위|굴$|동굴|도서|서고/.test(name))return 1;
   if(/농|밀|언덕|빵|부엌|화덕|목장|조반|식탁|냄비|풍차/.test(name))return 4;
   if(/사과|과일|살구|모과|포도|도토리|수박|수염|버섯|장터/.test(name))return 3;
   if(/골목/.test(name))return 1;
   if(/꽃|정원|민들레|숲|가랑비|마당|그늘|뜰|봄/.test(name))return 5;
   if(/우체|마른샘|우편|우물|정거장|광장/.test(name))return 0;
   return theme%6
 }
 const summary=page=>{
   if(page===6)return {name:Seven.names[6],stamp:'landmark3',region:'별빛 바다',theme:2,icon:'beacon',north:'tower',page};
   const letter=Campaign.read(page,0,0),theme=themeOf(letter);
   return {name:Seven.names[page]??letter.island,stamp:letter.stamp,region:regions[theme],theme,icon:icons[theme],north:north[theme],page}
 };
 function info(S,page){
   const data=summary(page),t=page===current(S)?S:S.journey?.towns[page];
   return {...data,visited:!!t,level:t?.level??2,built:t?t.places.filter(Boolean).length:1,
     neighbors:t?t.folk.filter(f=>f.st==='home').length:1}
 }
 function valid(S){
   const j=S.journey;
   if(j===undefined)return true;
   // Old saves used a new address every five wins. This ceiling is only
   // for decoding existing records, never for unlocking unvisited towns.
   const wins=S.post?.cleared??0,ceiling=Math.floor(wins/5);
   if(!Number.isSafeInteger(wins)||wins<0||
     !j||j.v!==1||!Number.isSafeInteger(j.here)||j.here<0||j.here>ceiling||
     !j.towns||typeof j.towns!=='object'||Array.isArray(j.towns))return false;
   return Object.entries(j.towns).every(([k,t])=>String(Number(k))===k&&Number.isSafeInteger(+k)&&+k>=0&&+k<=ceiling&&+k!==j.here&&
     t&&Array.isArray(t.places)&&t.places.length===S.places.length&&
     t.places.every(p=>!p||(p.home!=null?!!HavenData.FOLK[p.home]:!!HavenData.BUILD[p.b]))&&
     Array.isArray(t.folk)&&t.folk.length===S.folk.length&&t.folk.every(f=>['home','away','waiting'].includes(f?.st))&&
     t.guides&&Number.isInteger(t.level)&&t.level>=1&&t.level<=10)&&(!j.here||!!j.towns[0])
 }
 function init(S){
   // The single old map had this exact address book and river layout.
   S.journey??={v:1,here:0,towns:{}};
   locate(current(S))
 }
 function locate(page){
   TownPlan.select(page);
   if(page===6){
     lanternStops.forEach(([name,note,art],i)=>Object.assign(TownPlan.stops[i],{name,note,art}));
     return
   }
   const {theme}=summary(page);
   if(!theme)return;
   streets[theme].forEach((name,i)=>TownPlan.stops[i+1].name=name);
   Object.assign(TownPlan.stops[1],{note:northHints[theme],art:['goods2','goods2','gem-p9','gem-apple','gem-p9','grove3'][theme]});
   Object.assign(TownPlan.stops[0],{name:landmarks[theme],note:hints[theme],art:['goods2','gem-stone','landmark1','gem-apple','goods0','grove2'][theme]})
 }
 function newTown(S,page){
   const places=S.places.map(()=>null),folk=S.folk.map(()=>({st:'away'}));
   const i=hosts[page],at=(page+1)%2;
   // A local host welcomes Dream. No supplies or coins are issued on arrival.
   places[at]={home:i,t:Date.now()};folk[i]={st:'home',at};
   return {places,folk,level:2,heaven:false,guides:{}}
 }
 const snapshot=({places,folk,level,heaven,guides})=>({places,folk,level,heaven,guides});
 const canVisit=(S,n)=>Number.isSafeInteger(n)&&n>=0&&n!==current(S)&&
   (n<=latest(S)||Object.hasOwn(S.journey?.towns??{},n));
 function move(S,page){
   if(!canVisit(S,page))return false;
   const j=S.journey,arrival=j.towns[page]||newTown(S,page);
   j.towns[j.here]=snapshot(S);
   delete j.towns[page];
   Object.assign(S,arrival);j.here=page;
   locate(page);
   return true
 }
 return Object.freeze({init,valid,current,latest,legacy,info,summary,move,canVisit})
})();
