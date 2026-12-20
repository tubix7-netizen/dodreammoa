(function(){
"use strict";
// Keep the new slots separate so that an old open tab cannot restore a retired run.
var SAVE_PREFIX="dm-surv-",SKEY=SAVE_PREFIX+"v2",RKEY=SKEY+"-rec",OKEY=SKEY+"-opt";
function removeLegacySaves(){
  // Only the four retired keys belong to this reset. Other games share the site.
  for(var name of ["v1","v1-previous","rec","opt"]){
    try{localStorage.removeItem(SAVE_PREFIX+name)}catch(e){}
  }
}
var MW=100,MH=100,NT=MW*MH;
/* 바닥 */
var GRASS=0,DIRT=1,ROAD=2,STONEF=3,WOODF=4,SAND=5,WATER=6,FIELD=7,BRIDGE=8;
/* 구조물 */
var WALL=1,TWALL=2,DOOR=3,DOORO=4,DOORB=5,WIN=6,WINB=7,GATE=8,GATEO=9,GATEB=10,TREE=11,THICK=12,FENCE=13,ROCK=14,STUMP=15,FURN=16,BUSH=17;
var DAYMIN=1440,GMS=4.5;/* 하루 5분 20초 */
function clamp(v,a,b){return v<a?a:v>b?b:v}
function hyp(a,b){return Math.sqrt(a*a+b*b)}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y){var h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967296}
function escH(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

/* ---------- 아이템 ---------- c: f 양식 · d 물 · h 치료 · m 재료 · t 도구 · w 무기 · a 갑주 · l 등불 · s 특별 · r 말씀 */
var IT={
manna:{n:"만나",ic:"🍘",c:"f",w:.1,h:18,d:"하늘에서 내린 양식이에요. 맛은 꿀 섞은 과자 같아요 (출 16:31). 하루가 지나면 상해요 — 단, 여섯째 날 거둔 것은 안식일까지 괜찮아요."},
bread:{n:"보리떡",ic:"🍞",c:"f",w:.3,h:26,sp:5760,d:"든든한 보리떡이에요."},
matzo:{n:"무교병",ic:"🫓",c:"f",w:.2,h:20,d:"누룩 없이 구운 떡이에요. 오래 두어도 상하지 않아요 (출 12:39)."},
fig:{n:"무화과",ic:"🍑",c:"f",w:.1,h:9,th:3,sp:4320,d:"달콤한 무화과 열매예요."},
dates:{n:"대추야자",ic:"🌰",c:"f",w:.1,h:8,d:"말린 대추야자예요. 상하지 않아요."},
pomeg:{n:"석류",ic:"🍎",c:"f",w:.2,h:9,th:7,sp:7200,d:"알알이 붉은 석류예요."},
grapes:{n:"포도",ic:"🍇",c:"f",w:.2,h:7,th:9,sp:2880,d:"목도 축여 주는 포도송이예요."},
olive:{n:"감람 열매",ic:"🫒",c:"f",w:.1,h:5,d:"감람나무 열매예요. 상하지 않아요."},
honey:{n:"석청",ic:"🍯",c:"f",w:.3,h:15,fe:-8,d:"요한이 먹던 들꿀이에요 (마 3:4). 마음이 조금 편안해져요."},
locust:{n:"메뚜기",ic:"🦗",c:"f",w:.05,h:6,d:"세례 요한의 양식이에요 (마 3:4). 생각보다 고소해요!"},
milk:{n:"양젖",ic:"🥛",c:"f",w:.4,h:8,th:14,sp:1440,d:"신선한 양젖이에요. 금방 상해요."},
cheese:{n:"치즈",ic:"🧀",c:"f",w:.2,h:15,sp:14400,d:"양젖으로 만든 치즈예요."},
quail:{n:"메추라기 (날것)",ic:"🐦",c:"f",w:.3,h:3,raw:1,sp:1440,d:"구워 먹어야 해요 (출 16:13). 날로 먹으면 배탈이 나요."},
quailc:{n:"구운 메추라기",ic:"🍗",c:"f",w:.25,h:32,sp:2880,d:"노릇하게 구운 메추라기예요."},
fish:{n:"생선 (날것)",ic:"🐟",c:"f",w:.4,h:4,raw:1,sp:1440,d:"굽거나 소금에 절여야 해요."},
fishc:{n:"구운 생선",ic:"🍤",c:"f",w:.35,h:30,sp:2880,d:"숯불에 구운 생선이에요 (요 21:9)."},
fishs:{n:"절인 생선",ic:"🐠",c:"f",w:.35,h:22,d:"소금에 절여 상하지 않아요."},
tea:{n:"우슬초 꿀차",ic:"🍵",c:"f",w:.25,h:5,th:28,en:12,fe:-10,sp:2880,d:"우슬초와 석청을 넣고 끓였어요. 갈증을 풀고 기력을 12 회복해요. 배탈 회복 시간도 4시간 줄여요."},
ration:{n:"여행 양식",ic:"🫓",c:"f",w:.35,h:46,fe:-4,d:"무교병에 치즈와 대추야자를 곁들인 한 끼예요. 가볍고 상하지 않아요."},
raisins:{n:"건포도",ic:"🍇",c:"f",w:.1,h:16,fe:-3,d:"포도 두 송이를 말린 가벼운 간식이에요. 오래 두어도 상하지 않아요."},
smoked:{n:"훈제 메추라기",ic:"🍗",c:"f",w:.2,h:25,d:"소금을 바른 뒤 연기에 쐬어 먼 길에 챙기기 좋아요. 상하지 않아요."},
fishpot:{n:"렌즈콩 생선탕",ic:"🍲",c:"f",w:.5,h:48,th:22,en:8,sp:2160,d:"막 잡은 생선에 콩을 넣어 푹 끓였어요. 먹으면 온기가 18 올라요."},
stew:{n:"붉은 죽",ic:"🥣",c:"f",w:.4,h:45,th:6,sp:2880,d:"에서가 장자의 명분과 바꾼 바로 그 죽이에요 (창 25:34). 정말 배불러요!"},
cake:{n:"숯불에 구운 떡",ic:"🥯",c:"f",w:.2,h:40,en:35,fe:-10,d:"엘리야가 먹고 그 힘으로 사십 주야를 걸어간 떡이에요 (왕상 19:8). 기력도 돌아와요."},
loaves:{n:"오병이어 바구니",ic:"🧺",c:"f",w:1,h:60,th:10,fe:-20,d:"보리떡 다섯 개와 물고기 두 마리 (요 6:9). 먹고 나면 남은 조각이 생겨요!"},
barley:{n:"보리 이삭",ic:"🌾",c:"f",w:.2,h:2,d:"그냥 먹을 수도 있지만, 맷돌에 갈면 가루가 돼요."},
flour:{n:"보리 가루",ic:"🍚",c:"m",w:.3,d:"물과 함께 화덕에서 구우면 보리떡이 돼요."},
lentil:{n:"렌즈콩",ic:"🥜",c:"m",w:.2,d:"물과 함께 끓이면 붉은 죽이 돼요."},
salt:{n:"소금",ic:"🧂",c:"m",w:.1,d:"너희는 세상의 소금이니 (마 5:13). 생선을 절여요."},
skin:{n:"가죽부대",ic:"🍶",c:"d",w:.3,cap:5,d:"물을 5번 담을 수 있어요. 오염된 우물물은 정수하거나 끓여야 해요. 강물과 빗물도 탁해요."},
bottle:{n:"질그릇 물병",ic:"🫙",c:"d",w:.3,cap:3,d:"물을 3번 담을 수 있어요. 탁한 물은 농사나 가열 요리에 먼저 사용해요."},
purifier:{n:"정화석",ic:"💎",c:"m",w:.1,d:"물통 하나를 정수하는 일회용 돌. 가방에서 물 관리를 여세요. 집의 궤, 회당과 여관에 있어요."},
cloth:{n:"베 조각",ic:"🧣",c:"m",w:.1,d:"붕대나 횃불을 만들어요."},
tunic:{n:"누빈 웃옷",ic:"👕",c:"a",slot:"body",w:.55,def:.05,warm:7,qt:.15,d:"소매와 자락을 몸에 붙게 꿰맸어요. 수색할 때 조용히 움직이기 좋아요."},
robe:{n:"겉옷",ic:"🧥",c:"a",slot:"body",w:.8,def:.03,warm:17,rain:.56,d:"추위와 비를 막아요. 찢으면 베 조각 3개나 붕대 2개를 얻어요."},
cloak:{n:"기름 먹인 망토",ic:"🧥",c:"a",slot:"body",w:1.1,def:.08,warm:23,rain:.72,qt:-.10,d:"두꺼운 천에 감람유를 먹여 빗물을 튕겨 내요. 걸을 때 자락이 바스락거려요."},
bandage:{n:"붕대",ic:"🩹",c:"h",w:.05,heal:4,stop:1,d:"상처 하나를 싸매요."},
obandage:{n:"기름 바른 붕대",ic:"💟",c:"h",w:.06,heal:18,stop:9,d:"선한 사마리아인처럼 기름을 붓고 싸매요 (눅 10:34). 모든 상처를 멈추고 체력도 회복해요."},
balm:{n:"길르앗의 유향",ic:"🌿",c:"h",w:.1,heal:35,fe:-10,d:"길르앗에는 유향이 있지 아니한가 (렘 8:22). 체력을 크게 회복해요."},
figcake:{n:"무화과 반죽",ic:"🍪",c:"h",w:.1,heal:22,stop:1,d:"히스기야의 종처에 붙인 무화과 반죽이에요 (왕하 20:7)."},
log:{n:"통나무",ic:"🪵",c:"m",w:2.5,d:"톱으로 켜면 판자 3장이 돼요. 모닥불 재료이기도 해요."},
plank:{n:"판자",ic:"🟫",c:"m",w:1.2,d:"망치와 못이 있으면 문과 창문을 막을 수 있어요."},
nails:{n:"못",ic:"📌",c:"m",w:.02,d:"바리케이드 1단에 2개가 들어요."},
stick:{n:"막대기",ic:"🥢",c:"w",w:.4,dmg:7,rng:1.2,cd:.5,dur:20,kb:.9,d:"약하지만 없는 것보단 나아요. 횃불·화살 재료예요."},
hammer:{n:"망치",ic:"🔨",c:"w",w:.7,tool:1,dmg:9,rng:1.0,cd:.55,dur:80,kb:.8,d:"바리케이드를 칠 때 꼭 필요해요."},
saw:{n:"톱",ic:"🪚",c:"t",w:.8,d:"통나무를 판자로 켜요."},
axe:{n:"도끼",ic:"🪓",c:"w",w:1.4,tool:1,dmg:17,rng:1.15,cd:.8,dur:70,kb:1,d:"나무를 베어 통나무를 얻어요. 무기로도 좋아요."},
net:{n:"그물",ic:"🕸️",c:"t",w:.9,d:"그물을 배 오른편에 던지라 (요 21:6). 강가에서 물고기를 잡아요."},
oil:{n:"감람유",ic:"🧴",c:"m",w:.4,d:"등불을 채우거나 상처에 발라요 (마 25:4)."},
ejar:{n:"빈 항아리",ic:"⚱️",c:"m",w:.8,d:"횃불과 함께 기드온의 항아리를 만들어요."},
lamp:{n:"등불",ic:"🪔",c:"l",w:.4,lr:6.5,burn:600,slot:"off",d:"밤을 밝혀요. 기름이 떨어지면 감람유로 채워요. 슬기로운 처녀들처럼 기름을 준비하세요 (마 25:4)."},
torch:{n:"횃불",ic:"🔥",c:"l",w:.5,lr:8,burn:300,slot:"off",d:"아주 밝지만 다 타면 없어져요."},
staff:{n:"목자의 지팡이",ic:"🦯",c:"w",w:1.2,dmg:11,rng:1.55,cd:.62,dur:60,kb:1.35,d:"주의 지팡이와 막대기가 나를 안위하시나이다 (시 23:4). 길어서 멀리서 밀어내요."},
goad:{n:"소 모는 막대기",ic:"🏒",c:"w",w:1.6,dmg:14,rng:1.8,cd:.78,dur:70,kb:1.15,d:"삼갈이 소 모는 막대기로 블레셋 사람 육백 명을 쳤어요 (삿 3:31). 가장 길어요."},
jaw:{n:"나귀의 새 턱뼈",ic:"🦴",c:"w",w:.6,dmg:21,rng:1.1,cd:.6,dur:45,kb:.8,d:"삼손이 나귀의 새 턱뼈로 천 명을 쳤어요 (삿 15:15). 아주 강해요!"},
ehud:{n:"에훗의 양날 칼",ic:"🗡️",c:"w",w:.5,dmg:18,rng:1.1,cd:.4,dur:90,kb:.5,d:"길이가 한 규빗 되는 좌우에 날선 칼이에요 (삿 3:16). 아주 빨라요."},
sword:{n:"성령의 검",ic:"⚔️",c:"w",w:1,dmg:42,rng:1.6,cd:.42,dur:0,kb:1.5,arc:2.8,faith:3,d:"성령의 검 곧 하나님의 말씀 (엡 6:17). 넓게 베고 절대 부러지지 않아요. 믿음 3단계부터 들 수 있어요."},
sling:{n:"다윗의 물매",ic:"🪢",c:"w",w:.2,rngd:1,dmg:28,rng:7.5,cd:1.0,ammo:"stone",stun:1.4,d:"물매를 가지고 블레셋 사람에게로 나아가니라 (삼상 17:40). 매끄러운 돌을 날려요."},
bow:{n:"요나단의 활",ic:"🏹",c:"w",w:.8,rngd:1,dmg:22,rng:9.5,cd:.8,ammo:"arrow",stun:.5,d:"요나단의 활은 물러가지 아니하였도다 (삼하 1:22). 화살을 쏴요."},
stone:{n:"매끄러운 돌",ic:"🪨",c:"m",w:.15,d:"시내에서 매끄러운 돌 다섯을 골라 (삼상 17:40). 강가 모래밭에서 주워요. 물매로 쏘거나 바닥에 던져 무리를 유인해요."},
arrow:{n:"화살",ic:"🪶",c:"m",w:.04,d:"활로 쏴요. 막대기로 만들 수 있어요."},
helm:{n:"구원의 투구",ic:"⛑️",c:"a",slot:"head",w:.8,def:.15,wd:.5,d:"구원의 투구를 쓰라 (엡 6:17). 받는 피해 -15%, 상처가 덜 생겨요."},
breast:{n:"의의 흉배",ic:"🦺",c:"a",slot:"body",w:1.5,def:.22,d:"의의 흉배를 붙이라 (엡 6:14). 받는 피해 -22%."},
belt:{n:"진리의 허리띠",ic:"🎗️",c:"a",slot:"belt",w:.3,cap:8,sr:.35,d:"진리로 너희 허리띠를 띠고 (엡 6:14). 짐 +8, 지구력 회복 +35%."},
shoes:{n:"평안의 복음의 신",ic:"👡",c:"a",slot:"feet",w:.4,spd:.12,qt:.35,d:"평안의 복음이 준비한 것으로 신을 신고 (엡 6:15). 빠르고 조용히 걸어요."},
shield:{n:"믿음의 방패",ic:"🛡️",c:"a",slot:"off",w:2,blk:.35,d:"믿음의 방패를 가지고 악한 자의 모든 화전을 소멸하고 (엡 6:16). 정면 피해 35% 감소. 적을 조준하면 지구력을 써서 막아요. (등불과 같은 손)"},
pack:{n:"가죽 배낭",ic:"🎒",c:"a",slot:"back",w:.6,cap:10,d:"짐을 10만큼 더 들 수 있어요."},
shofar:{n:"양각나팔",ic:"📯",c:"s",w:.5,uses:3,d:"여리고의 나팔! 불면 가까운 검은 무리가 놀라 도망가요. 하지만 큰 소리에 먼 곳의 무리가 몰려와요. (3번)"},
harp:{n:"다윗의 수금",ic:"🪕",c:"s",w:1,d:"다윗이 수금을 타면 악신이 떠나더라 (삼상 16:23). 연주하면 두려움이 사라지고 주변 무리가 흩어져 떠나요. (다시 쓰려면 기다려야 해요)"},
gideon:{n:"기드온의 항아리",ic:"🏺",c:"s",w:1,d:"항아리를 부수고 횃불을 들라 (삿 7:20). 던지면 큰 빛이 터져 주변 무리가 쓰러지고 흩어져요."},
cord:{n:"라합의 붉은 줄",ic:"🧶",c:"s",w:.2,d:"붉은 줄을 창에 매어 두면 그 집은 구원받았어요 (수 2:18). 집 안 창문에 매달면 검은 무리가 그 집을 부수지 못해요."},
egg:{n:"새알",ic:"🥚",c:"f",w:.05,h:3,raw:1,sp:4320,d:"새 둥지에서 찾은 알이에요. 익혀 먹어요 (신 22:6)."},
eggc:{n:"구운 새알",ic:"🍳",c:"f",w:.05,h:14,sp:2880,d:"고소하게 익힌 새알이에요."},
bitter:{n:"쓴 나물",ic:"🥬",c:"f",w:.1,h:6,th:2,sp:2880,d:"유월절에 먹던 쓴 나물이에요 (출 12:8). 들판에서 캐요."},
hyssop:{n:"우슬초",ic:"🍃",c:"h",w:.05,heal:8,fe:-15,d:"우슬초로 나를 정결케 하소서 (시 51:7). 상처를 달래고 마음을 가라앉혀요."},
note:{n:"누군가의 쪽지",ic:"🗺️",c:"s",w:.02,d:"누군가 무언가를 숨겨 둔 곳을 적은 쪽지예요. 읽으면 지도에 ✖ 표시가 생겨요."},
diary:{n:"남은 자의 일기",ic:"📔",c:"s",w:.2,d:"먼저 이곳에서 버틴 사람이 남긴 일기예요."},
shovel:{n:"삽",ic:"⛏️",c:"t",w:1.2,d:"땅을 빨리 팔 수 있어요. 감추인 보화를 캘 때 좋아요."},
meal:{n:"마르지 않는 가루통",ic:"🫙",c:"s",w:.6,d:"엘리야 때 사르밧 과부의 가루통처럼 (왕상 17:16) 매일 아침 가루와 기름이 생겨요."},
scroll:{n:"말씀 두루마리",ic:"📜",c:"r",w:.2,d:"읽으면 두려움이 가라앉고 믿음이 자라요."}
};
var WOFF={lamp:1,torch:1,shield:1};
/* ---------- 말씀 (개역한글) ---------- e: 특별 효과 */
var VS=[
["시편 23:4","내가 사망의 음침한 골짜기로 다닐지라도 해를 두려워하지 않을 것은 주께서 나와 함께 하심이라 주의 지팡이와 막대기가 나를 안위하시나이다"],
["시편 46:1","하나님은 우리의 피난처시요 힘이시니 환난 중에 만날 큰 도움이시라"],
["시편 27:1","여호와는 나의 빛이요 나의 구원이시니 내가 누구를 두려워하리요 여호와는 내 생명의 능력이시니 내가 누구를 무서워하리요"],
["이사야 41:10","두려워 말라 내가 너와 함께 함이니라 놀라지 말라 나는 네 하나님이 됨이니라 내가 너를 굳세게 하리라 참으로 너를 도와 주리라 참으로 나의 의로운 오른손으로 너를 붙들리라"],
["여호수아 1:9","내가 네게 명한 것이 아니냐 마음을 강하게 하고 담대히 하라 두려워 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라"],
["시편 121:1-2","내가 산을 향하여 눈을 들리라 나의 도움이 어디서 올꼬 나의 도움이 천지를 지으신 여호와에게서로다"],
["요한복음 1:5","빛이 어두움에 비취되 어두움이 깨닫지 못하더라"],
["시편 119:105","주의 말씀은 내 발에 등이요 내 길에 빛이니이다","lamp"],
["로마서 8:35","누가 우리를 그리스도의 사랑에서 끊으리요 환난이나 곤고나 핍박이나 기근이나 적신이나 위험이나 칼이랴"],
["로마서 5:3-4","다만 이뿐 아니라 우리가 환난 중에도 즐거워하나니 이는 환난은 인내를, 인내는 연단을, 연단은 소망을 이루는 줄 앎이로다"],
["시편 91:1-2","지존자의 은밀한 곳에 거하는 자는 전능하신 자의 그늘 아래 거하리로다 내가 여호와를 가리켜 말하기를 저는 나의 피난처요 나의 요새요 나의 의뢰하는 하나님이라 하리니"],
["잠언 18:10","여호와의 이름은 견고한 망대라 의인은 그리로 달려가서 안전함을 얻느니라"],
["마태복음 4:4","사람이 떡으로만 살 것이 아니요 하나님의 입으로 나오는 모든 말씀으로 살 것이라","bread"],
["요한복음 16:33","세상에서는 너희가 환난을 당하나 담대하라 내가 세상을 이기었노라"],
["빌립보서 4:13","내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라","str"],
["이사야 40:31","오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리의 날개치며 올라감 같을 것이요 달음박질하여도 곤비치 아니하겠고 걸어가도 피곤치 아니하리로다","eagle"],
["출애굽기 14:14","여호와께서 너희를 위하여 싸우시리니 너희는 가만히 있을지니라","still"],
["시편 4:8","내가 평안히 눕고 자기도 하리니 나를 안전히 거하게 하시는 이는 오직 여호와시니이다","sleep"],
["마태복음 11:28","수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라","rest"],
["요한복음 6:35","나는 생명의 떡이니 내게 오는 자는 결코 주리지 아니할 터이요 나를 믿는 자는 영원히 목마르지 아니하리라","life"],
["시편 34:7","여호와의 사자가 주를 경외하는 자를 둘러 진치고 저희를 건지시는도다","angel"],
["이사야 43:2","네가 물 가운데로 지날 때에 내가 함께 할 것이라 강을 건널 때에 물이 너를 침몰치 못할 것이며 네가 불 가운데로 행할 때에 타지도 아니할 것이요 불꽃이 너를 사르지도 못하리니"],
["신명기 31:6","너희는 마음을 강하게 하라 담대히 하라 그들을 두려워 말라 그들 앞에서 떨지 말라 이는 네 하나님 여호와 그가 너와 함께 행하실 것임이라 결단코 너를 떠나지 아니하시고 버리지 아니하시리라"],
["빌립보서 4:6-7","아무 것도 염려하지 말고 다만 모든 일에 기도와 간구로 너희 구할 것을 감사함으로 하나님께 아뢰라 그리하면 모든 지각에 뛰어난 하나님의 평강이 그리스도 예수 안에서 너희 마음과 생각을 지키시리라","pray"]
];
var VEF={lamp:"등불의 기름이 가득 찼어요",bread:"배고픔이 조금 채워졌어요",str:"잠시 동안 공격이 강해져요",eagle:"잠시 동안 지치지 않고 달릴 수 있어요",still:"쫓아오던 검은 무리가 길을 잃었어요",sleep:"오늘 밤은 두려워도 잠들 수 있어요",rest:"기력이 회복되었어요",life:"배고픔과 목마름이 채워졌어요",angel:"가까운 검은 무리가 물러났어요",pray:"한동안 기도의 힘이 두 배가 돼요"};

/* ---------- 검은 무리 ---------- */
var ET={
shade:{n:"악귀",hp:30,spd:.85,nspd:1.2,dmg:8,bash:5,r:.3,sz:1,eye:"255,90,122"},
runner:{n:"질주하는 악귀",hp:22,spd:1.25,nspd:2.6,dmg:6,bash:3,r:.27,sz:.9,eye:"255,176,0"},
brute:{n:"거인 악귀",hp:130,spd:.6,nspd:.85,dmg:18,bash:16,r:.42,sz:1.45,eye:"255,59,59"},
whisper:{n:"속삭이는 악령",hp:40,spd:.8,nspd:1.05,dmg:4,bash:2,r:.3,sz:1.05,eye:"178,140,255",fear:5},
archer:{n:"로마 궁병",hp:29,spd:.93,nspd:.82,dmg:11,bash:3,r:.29,sz:1,eye:"237,158,92"}
};

/* ---------- 가구 · 시설 ---------- */
var OT={
jar:{n:"항아리",ic:"🏺",inv:1},chest:{n:"궤",ic:"🧰",inv:1},shelf:{n:"찬장",ic:"🗄️",inv:1},bed:{n:"침상",ic:"🛏️"},
oven:{n:"화덕",ic:"🔥",inv:1,cook:1},mill:{n:"맷돌",ic:"⚙️",mill:1},stall:{n:"시장 가판대",ic:"🧺",inv:1},table:{n:"탁자",ic:"🪑"},
bench:{n:"긴 의자",ic:"🪑"},anvil:{n:"모루",ic:"⚒️"},scrollbox:{n:"두루마리 함",ic:"📜",inv:1},holy:{n:"성물함",ic:"✨",inv:1},
well:{n:"우물",ic:"🪣"},menorah:{n:"등잔대",ic:"🕎"},logs:{n:"통나무 더미",ic:"🪵",inv:1},campfire:{n:"모닥불",ic:"🔥",cook:1},
ftree:{n:"과일나무",ic:"🌳"},cart:{n:"버려진 수레",ic:"🛒",inv:1},camel:{n:"쓰러진 낙타의 짐",ic:"🐪",inv:1},bundle:{n:"주인 잃은 짐보따리",ic:"🎒",inv:1},press:{n:"기름틀",ic:"🫒",inv:1},cavebox:{n:"굴 속 궤",ic:"🧰",inv:1},stash:{n:"감추인 보화",ic:"💰",inv:1},barrel:{n:"빗물통",ic:"🛢️"},npcT:{n:"강도 만난 사람",ic:"🤕"},npcW:{n:"사르밧 과부",ic:"🙍"},smith:{n:"대장간 선반",ic:"🗄️",inv:1},carp:{n:"목공 선반",ic:"🗄️",inv:1},wchest:{n:"무기 궤",ic:"🧰",inv:1}
};
var FT={fig:{n:"무화과나무",it:"fig",a:1,b:3,rg:2},olive:{n:"감람나무",it:"olive",a:2,b:4,rg:3},pomeg:{n:"석류나무",it:"pomeg",a:1,b:2,rg:3},date:{n:"대추야자나무",it:"dates",a:2,b:4,rg:3},vine:{n:"포도나무",it:"grapes",a:1,b:3,rg:2}};
/* 전리품 표 [아이템, 무게, 최소, 최대] */
var LT={
jar:[["barley",6,1,3],["flour",5,1,2],["oil",4,1,1],["lentil",4,1,2],["salt",2,1,1],["dates",3,1,3],["olive",3,1,3],["ejar",3,1,1],["matzo",2,1,1]],
chest:[["robe",6,1,1],["cloth",6,1,3],["lamp",2.5,1,1],["oil",3,1,1],["pack",1.1,1,1],["hammer",2,1,1],["nails",3,2,6],["bandage",3,1,2],["skin",2,1,1],["scroll",1.6,1,1],["stick",2,1,1],["bottle",2,1,1],["torch",1.2,1,1],["note",.6,1,1],["shovel",.3,1,1]],
shelf:[["bread",5,1,2],["matzo",5,1,2],["fig",3,1,2],["dates",4,1,3],["honey",2,1,1],["cheese",3,1,1],["milk",2,1,1],["salt",2,1,1],["olive",2,1,3],["pomeg",2,1,2],["grapes",1.5,1,1],["bottle",2,1,1],["figcake",1,1,1]],
stall:[["fig",4,1,3],["pomeg",4,1,2],["grapes",4,1,2],["fish",3,1,2],["quail",2,1,2],["honey",2,1,1],["salt",2,1,1],["dates",3,1,3],["olive",3,1,3],["cheese",2,1,1],["bread",2,1,1]],
smith:[["hammer",4,1,1],["nails",6,3,8],["axe",2,1,1],["saw",2,1,1],["stick",2,1,1]],
carp:[["plank",6,1,3],["log",3,1,1],["nails",6,3,8],["hammer",3,1,1],["saw",3,1,1],["stick",3,1,2]],
scrollbox:[["scroll",6,1,1],["lamp",2,1,1],["oil",3,1,1],["balm",1,1,1]],
logs:[["log",6,1,3],["stick",4,1,3],["plank",2,1,2]],
oven:[["bread",3,1,1],["matzo",2,1,1]],
wchest:[["arrow",5,3,8],["stone",3,2,5],["staff",1,1,1],["oil",2,1,1],["bandage",2,1,2],["torch",2,1,1],["stick",2,1,1]],
granary:[["barley",8,2,4],["flour",6,1,3],["lentil",5,1,2],["salt",2,1,1]],
cart:[["bread",3,1,2],["matzo",3,1,2],["dates",3,1,3],["salt",2,1,1],["skin",2,1,1],["cloth",3,1,2],["robe",2,1,1],["nails",2,2,5],["plank",2,1,2],["oil",2,1,1],["hammer",.6,1,1],["shovel",.5,1,1],["note",.5,1,1]],
camel:[["dates",5,2,4],["skin",3,1,1],["cloth",3,1,2],["robe",2,1,1],["salt",2,1,1],["cheese",2,1,1],["fishs",1.5,1,1],["honey",1,1,1],["lamp",1,1,1],["oil",2,1,1]],
bundle:[["bread",3,1,1],["bandage",3,1,2],["skin",2,1,1],["scroll",1.5,1,1],["note",1.3,1,1],["stick",2,1,1],["robe",2,1,1],["cloth",2,1,2],["figcake",1,1,1],["matzo",2,1,1],["oil",1,1,1],["hyssop",1,1,1]],
press:[["oil",6,1,3],["olive",4,2,4]],
cavebox:[["matzo",3,1,2],["dates",3,1,3],["oil",3,1,1],["lamp",1.5,1,1],["torch",2,1,1],["bandage",2,1,2],["scroll",2,1,1],["stone",2,2,4],["arrow",2,2,5],["staff",.6,1,1],["jaw",.4,1,1],["note",.8,1,1]],
stash:[["loaves",2,1,1],["balm",3,1,1],["honey",2,1,1],["oil",3,1,2],["nails",3,4,8],["plank",2,2,3],["obandage",3,1,2],["goad",1,1,1],["ehud",.8,1,1],["jaw",.8,1,1],["pack",1,1,1],["cord",.6,1,1],["matzo",3,2,3],["cheese",2,1,1],["shofar",.5,1,1]],
safe:[["matzo",4,1,3],["dates",4,2,4],["plank",4,1,2],["nails",4,2,6],["bandage",3,1,2],["skin",2,1,1],["oil",3,1,1],["hammer",1,1,1],["honey",1,1,1],["fishs",2,1,2]],
inn:[["bread",4,1,2],["cheese",3,1,1],["robe",4,1,1],["cloth",4,1,2],["bottle",3,1,1],["skin",2,1,1],["bandage",2,1,1]]
};

/* ---------- 세계 상태 ---------- */
var lck=new Uint8Array(NT),fl=new Uint8Array(NT),st=new Uint8Array(NT),shp=new Int16Array(NT),bhp=new Int16Array(NT),bid=new Int16Array(NT),oid=new Int16Array(NT),seen=new Uint8Array(NT);
var BL=[],OB=[],GI=[],EN=[],FG={},RCX=new Int16Array(MH),TF=new Float32Array(NT),PF=new Float32Array(NT);
var TX0=20,TY0=20,TX1=76,TY1=76,RIVX=86,T0=480;
var BNAME={house:"집",home:"나의 집",synagogue:"회당",inn:"여관",granary:"곡식 창고",smithy:"대장간",carpenter:"목공소",tower:"망대",farm:"농가",fisher:"어부의 집",shep:"목자의 오두막"};
function I(x,y){return y*MW+x}
function inb(x,y){return x>=0&&y>=0&&x<MW&&y<MH}
function isDoorish(s){return s===DOOR||s===DOORO||s===DOORB||s===WIN||s===WINB||s===GATE||s===GATEO||s===GATEB}
function solid(k){if(fl[k]===WATER)return true;var s=st[k];if(bhp[k]>0&&isDoorish(s))return true;return !(s===0||s===DOORO||s===DOORB||s===WINB||s===GATEO||s===GATEB||s===STUMP||s===BUSH)}
function solidXY(x,y){return !inb(x,y)||solid(I(x,y))}
function opaque(k){if(fortOpaque(k))return true;var s=st[k];if(s===WALL||s===TWALL||s===DOOR||s===GATE||s===THICK)return true;if((s===WIN||s===WINB||s===DOORB||s===GATEB)&&bhp[k]>=70)return true;return false}
function wallish(s){return s===WALL||s===TWALL||isDoorish(s)}
/* 검은 무리 길찾기 비용 (-1 = 못 지나감) */
function ecost(k){if(fl[k]===WATER)return -1;var s=st[k],b=bid[k],pr=b>=0&&BL[b].prot,bb=bhp[k];
  if(s===0||s===STUMP||s===BUSH)return 1;
  if(s===DOORO||s===DOORB||s===GATEO||s===GATEB){if(!bb)return 1;return pr?-1:(s===GATEO||s===GATEB?14:7)+bb/8}
  if(s===WINB)return pr?-1:(bb?10+bb/8:2.5);
  if(s===DOOR)return pr?-1:7+(shp[k]+bb)/10;
  if(s===WIN)return pr?-1:9+(shp[k]+bb)/10;
  if(s===GATE)return 14+(shp[k]+bb)/25;
  return -1}
/* 다익스트라 (이진 힙) */
var HK=new Float64Array(NT*9),HV=new Int32Array(NT*9),HN=0;
function hpush(k,v){if(HN>=HK.length)return;var i=HN++;while(i>0){var p=(i-1)>>1;if(HK[p]<=k)break;HK[i]=HK[p];HV[i]=HV[p];i=p}HK[i]=k;HV[i]=v}
function hpop(){var rv=HV[0],k=HK[--HN],v=HV[HN],i=0;for(;;){var l=i*2+1;if(l>=HN)break;var r=l+1,c=(r<HN&&HK[r]<HK[l])?r:l;if(HK[c]>=k)break;HK[i]=HK[c];HV[i]=HV[c];i=c}HK[i]=k;HV[i]=v;return rv}
var D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function dijk(out,seeds,x0,y0,x1,y1,lim){x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(MW-1,x1);y1=Math.min(MH-1,y1);
  var x,y,k;for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)out[y*MW+x]=1e9;
  HN=0;for(k=0;k<seeds.length;k++){out[seeds[k]]=0;hpush(0,seeds[k])}
  while(HN>0){var kk=HK[0],u=hpop();if(kk>out[u]+.001)continue;if(kk>lim)break;var ux=u%MW,uy=(u/MW)|0;
    for(var d=0;d<8;d++){var nx=ux+D8[d][0],ny=uy+D8[d][1];if(nx<x0||ny<y0||nx>x1||ny>y1)continue;var nk=ny*MW+nx,c=ecost(nk);if(c<0)continue;
      if(d>=4){if(c!==1||ecost(uy*MW+nx)!==1||ecost(ny*MW+ux)!==1)continue;c=1.414}
      var nd=kk+c;if(nd<out[nk]){out[nk]=nd;hpush(nd,nk)}}}
}
function mkObj(t,x,y,ex){var o={t:t,x:x,y:y};if(OT[t]&&OT[t].inv)o.inv=[];if(ex)for(var q in ex)o[q]=ex[q];OB.push(o);var k=I(x,y);oid[k]=OB.length-1;st[k]=FURN;return o}
function addTo(inv,id,n,ex){var d=IT[id];if(!d)return null;n=n||1;
  if(d.cap!==undefined||d.burn||d.uses||d.dur||id==="scroll"||d.c==="a"||d.c==="s"&&id!=="cord"){var last=null;for(var j=0;j<n;j++){var o={id:id,n:1};if(d.cap!==undefined)o.c=0;if(d.burn)o.c=100;if(d.uses)o.c=d.uses;if(d.dur)o.c=d.dur;if(ex)for(var q in ex)o[q]=ex[q];inv.push(o);last=o}return last}
  var sp=ex&&ex.sp!==undefined?ex.sp:null;
  for(var i=0;i<inv.length;i++){var it=inv[i];if(it.id===id&&(sp===null?it.sp===undefined:(it.sp!==undefined&&Math.abs(it.sp-sp)<360))){it.n+=n;if(sp!==null)it.sp=Math.min(it.sp,sp);return it}}
  var o2={id:id,n:n};if(sp!==null)o2.sp=sp;inv.push(o2);return o2}

function genMap(seed,resume){
  caveTop=null;sizeWorld(resume);
  var rnd=mulberry(seed),ri=function(a,b){return a+Math.floor(rnd()*(b-a+1))},pick=function(a){return a[Math.floor(rnd()*a.length)]};
  fl.fill(GRASS);st.fill(0);shp.fill(0);bhp.fill(0);bid.fill(-1);oid.fill(-1);seen.fill(0);lck.fill(0);BL=[];OB=[];FG={};
  var x,y,i,k,cx,cy,r;
  // Keep the riverside walk and the northern approach to the fisher's
  // doorway clear. A date palm on that step used to cut off a supply run.
  function riverWalk(x,y){
    return x===TX1+1&&y>=49&&y<=66||x>=78&&x<=82&&(y===60||y===66)
  }
  function grassy(x,y){
    if(openStreets){
      if(riverWalk(x,y))return false;
      for(var d=0;d<4;d++)if(isDoorish(st[I(x+D8[d][0],y+D8[d][1])]))return false
    }
    var kk=I(x,y);return st[kk]===0&&(fl[kk]===GRASS||fl[kk]===DIRT)}
  for(i=0;i<46;i++){cx=ri(4,95);cy=ri(4,95);r=ri(1,3);for(y=cy-r;y<=cy+r;y++)for(x=cx-r;x<=cx+r;x++)if(inb(x,y)&&hyp(x-cx,y-cy)<=r+rnd()*.8)fl[I(x,y)]=DIRT}
  /* 강 */
  var ph=rnd()*6;
  for(y=0;y<MH;y++){var rc=RIVX+Math.round(Math.sin(y*.11+ph)*1.6);RCX[y]=rc;for(x=rc-1;x<=rc+1;x++)fl[I(x,y)]=WATER;fl[I(rc-2,y)]=SAND;fl[I(rc+2,y)]=SAND;if(rnd()<.55)fl[I(rc-3,y)]=SAND;if(rnd()<.4)fl[I(rc+3,y)]=SAND}
  /* 성 안 땅 */
  for(y=TY0;y<=TY1;y++)for(x=TX0;x<=TX1;x++)fl[I(x,y)]=rnd()<.82?DIRT:GRASS;
  /* 큰길 */
  for(x=3;x<MW-3;x++)for(y=47;y<=48;y++){k=I(x,y);fl[k]=fl[k]===WATER?BRIDGE:(x>TX0&&x<TX1?ROAD:DIRT)}
  for(y=3;y<MH-3;y++)for(x=47;x<=48;x++){k=I(x,y);fl[k]=y>TY0&&y<TY1?ROAD:DIRT}
  /* 성벽과 성문 */
  for(x=TX0;x<=TX1;x++){st[I(x,TY0)]=TWALL;st[I(x,TY1)]=TWALL}
  for(y=TY0;y<=TY1;y++){st[I(TX0,y)]=TWALL;st[I(TX1,y)]=TWALL}
  [[47,TY0],[48,TY0],[47,TY1],[48,TY1],[TX0,47],[TX0,48],[TX1,47],[TX1,48]].forEach(function(p){k=I(p[0],p[1]);st[k]=GATEO;shp[k]=320});
  for(x=TX0+1;x<TX1;x++){fl[I(x,TY0+1)]=DIRT;fl[I(x,TY1-1)]=DIRT}for(y=TY0+1;y<TY1;y++){fl[I(TX0+1,y)]=DIRT;fl[I(TX1-1,y)]=DIRT}
  /* 광장 */
  for(y=43;y<=52;y++)for(x=43;x<=52;x++)fl[I(x,y)]=ROAD;
  /* 필지 나누기 */
  var lots=[],openStreets=openCountry();
  // Four quarters share two wide paved avenues. Secondary lanes and the
  // wall walk stay open even where the individual house footprints vary.
  function quarters(){
    // Each new settlement shifts both cross streets. No plot can extend
    // through the three-tile verge between neighbouring blocks.
    var west=ri(31,32),east=ri(61,62),north=ri(31,32),south=ri(61,62);
    var xs=[[24,west-1],[west+3,43],[52,east-1],[east+3,72]];
    var ys=[[24,north-1],[north+3,43],[52,south-1],[south+3,72]];
    var plots=[];
    for(var row=0;row<4;row++)for(var col=0;col<4;col++){
      var x0=xs[col][0],x1=xs[col][1],y0=ys[row][0],y1=ys[row][1];
      var outerX=col===0||col===3,outerY=row===0||row===3;
      if(!outerX&&!outerY){
        x0=Math.max(x0,col===1?0:54);x1=Math.min(x1,col===1?41:72);
        y0=Math.max(y0,row===1?0:54);y1=Math.min(y1,row===1?41:72)
      }
      plots.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,corner:outerX&&outerY,
        ward:(col>=2?1:0)+(row>=2?2:0)})
    }
    function assign(kind,accept){
      var choices=plots.filter(function(p){return !p.kind&&(!accept||accept(p))});
      var p=pick(choices);
      p.kind=kind;return p
    }
    // Keep the two armouries and the two orchards on opposite sides of town.
    var watch=assign("towerA",function(p){return p.corner});
    assign("towerB",function(p){return p.corner&&p.ward===3-watch.ward});
    assign("synagogue",function(p){return !p.corner&&Math.max(p.w,p.h)>=9});
    var garden=assign("garden");
    assign("garden",function(p){return p.ward===3-garden.ward});
    assign("home");assign("inn");assign("carpenter");assign("smithy");assign("granary");
    plots.forEach(function(p){
      var type=p.kind||"house",w=p.w,h=p.h;
      if(type==="home")w=h=7;
      else if(type==="house"||type==="towerA"||type==="towerB"){
        w=ri(6,Math.min(w,8));h=ri(6,Math.min(h,8))
      }else if(type!=="synagogue"){
        w=ri(7,w);h=ri(7,h)
      }
      var x=ri(p.x,p.x+p.w-w),y=ri(p.y,p.y+p.h-h);
      var site=[x,y,x+w-1,y+h-1];site.ty=type;lots.push(site)
    });
    function lane(q,lo,hi){return q===lo||q===lo+1||q===hi||q===hi+1}
    for(var y=TY0+1;y<TY1;y++)for(var x=TX0+1;x<TX1;x++){
      var main=x>=46&&x<=49||y>=46&&y<=49;
      var market=x>=43&&x<=52&&y>=43&&y<=52;
      var ring=x===22||y===22||x===74||y===74;
      var laneX=lane(x,west+1,east),laneY=lane(y,north+1,south);
      var f=main||market?ROAD:ring||laneX||laneY?DIRT:GRASS;
      if(laneX&&laneY||laneX&&(y===45||y===50)||laneY&&(x===45||x===50))f=ROAD;
      fl[I(x,y)]=f
    }
  }
  function bsp(x0,y0,x1,y1){var w=x1-x0+1,h=y1-y0+1,s,q;
    if((w<=11&&h<=11)||(w<=13&&h<=13&&rnd()<.35)){lots.push([x0,y0,x1,y1]);return}
    if(w>=h&&w>=11){s=ri(x0+5,x1-5);for(q=y0;q<=y1;q++)fl[I(s,q)]=DIRT;bsp(x0,y0,s-1,y1);bsp(s+1,y0,x1,y1)}
    else if(h>=11){s=ri(y0+5,y1-5);for(q=x0;q<=x1;q++)fl[I(q,s)]=DIRT;bsp(x0,y0,x1,s-1);bsp(x0,s+1,x1,y1)}
    else lots.push([x0,y0,x1,y1])}
  if(openStreets)quarters();
  else{
    // Keep the old parcel layout and its exact seeded draw order on resume.
    bsp(22,22,46,46);bsp(49,22,74,46);bsp(22,49,46,74);bsp(49,49,74,74);
    /* 광장과 겹치는 필지 잘라내기 */
    lots=lots.map(function(L){var a=L[0],b=L[1],c=L[2],d=L[3];if(c<43||a>52||d<43||b>52)return L;
      var opts=[];if(a<43)opts.push([a,b,Math.min(c,41),d]);if(c>52)opts.push([Math.max(a,54),b,c,d]);if(b<43)opts.push([a,b,c,Math.min(d,41)]);if(d>52)opts.push([a,Math.max(b,54),c,d]);
      opts.sort(function(p,q){return (q[2]-q[0]+1)*(q[3]-q[1]+1)-(p[2]-p[0]+1)*(p[3]-p[1]+1)});var o=opts[0];if(!o||o[2]-o[0]<4||o[3]-o[1]<4)return null;return o}).filter(Boolean);
    /* 특별한 건물 정하기 */
    var area=function(L){return (L[2]-L[0]+1)*(L[3]-L[1]+1)},ctr=function(L){return[(L[0]+L[2])/2,(L[1]+L[3])/2]};
    lots.forEach(function(L){L.ty=null});
    var srt=lots.slice().sort(function(a,b){return area(b)-area(a)});
    function take(ty,f){for(var j=0;j<srt.length;j++){var L=srt[j];if(!L.ty&&(!f||f(L))){L.ty=ty;return L}}return null}
    function nearest(ty,px,py,f){var best=null,bd=1e9;lots.forEach(function(L){if(L.ty||(f&&!f(L)))return;var c=ctr(L),dd=hyp(c[0]-px,c[1]-py);if(dd<bd){bd=dd;best=L}});if(best)best.ty=ty;return best}
    take("synagogue",function(L){return L[2]-L[0]>=8&&L[3]-L[1]>=7});take("inn");take("granary");take("smithy");take("carpenter");
    nearest("towerA",22,22);nearest("towerB",74,74);
    var hm=nearest("home",38,58,function(L){return area(L)<=100&&L[2]-L[0]>=5&&L[3]-L[1]>=5});
    if(!hm)hm=nearest("home",38,58,function(L){return L[2]-L[0]>=5&&L[3]-L[1]>=5});
    lots.forEach(function(L){if(!L.ty)L.ty=rnd()<.1?"garden":"house"});
  }
  /* 건물 만들기 */
  var SPEC={};
  function building(x0,y0,x1,y1,type,style){
    var b={id:BL.length,x0:x0,y0:y0,x1:x1,y1:y1,type:type,prot:0,sty:style};BL.push(b);
    var floorT=style===2?WOODF:STONEF;
    for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){k=I(x,y);bid[k]=b.id;if(x===x0||x===x1||y===y0||y===y1){st[k]=WALL}else{fl[k]=floorT;st[k]=0}}
    var sides=[0,1,2,3].map(function(sd){var mx=sd===2?x0-1:sd===3?x1+1:(x0+x1)/2,my=sd===0?y0-1:sd===1?y1+1:(y0+y1)/2;return{sd:sd,sc:hyp(mx-47.5,my-47.5)+rnd()*6}}).sort(function(a,b){return a.sc-b.sc});
    function sideTiles(sd){var out=[],q;if(sd<2){for(q=x0+1;q<x1;q++)out.push([q,sd===0?y0:y1,0,sd===0?-1:1])}else{for(q=y0+1;q<y1;q++)out.push([sd===2?x0:x1,q,sd===2?-1:1,0])}return out}
    function placeDoor(sd){var T=sideTiles(sd).filter(function(t){var ox=t[0]+t[2],oy=t[1]+t[3];return inb(ox,oy)&&!solidXY(ox,oy)&&st[I(ox,oy)]===0});if(!T.length)return false;var t=pick(T);k=I(t[0],t[1]);st[k]=DOOR;shp[k]=70;return true}
    var dn=0;for(var si=0;si<4&&!dn;si++)if(placeDoor(sides[si].sd))dn=1;
    if(!dn){var T2=sideTiles(sides[0].sd),t2=T2[Math.floor(T2.length/2)];k=I(t2[0],t2[1]);st[k]=DOOR;shp[k]=70;var ok2=I(t2[0]+t2[2],t2[1]+t2[3]);if(st[ok2]!==TWALL&&st[ok2]!==THICK){st[ok2]=0;oid[ok2]=-1}}
    if((openStreets&&type==="home")||rnd()<.35){var op=[1,0,3,2][sides[0].sd];placeDoor(op)}
    /* 창문 */
    for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){if(!(x===x0||x===x1||y===y0||y===y1))continue;if((x===x0||x===x1)&&(y===y0||y===y1))continue;k=I(x,y);if(st[k]!==WALL)continue;
      var nearD=false;for(var d=0;d<4;d++){var nk=I(x+D8[d][0],y+D8[d][1]);if(inb(x+D8[d][0],y+D8[d][1])&&(st[nk]===DOOR||st[nk]===WIN))nearD=true}
      if(!nearD&&rnd()<.34){st[k]=WIN;shp[k]=28}}
    /* 칸막이 */
    var iw=x1-x0-1,ih=y1-y0-1,q;
    if(iw>=7&&rnd()<.7){var px=x0+1+Math.floor(iw/2);if(st[I(px,y0)]!==DOOR&&st[I(px,y1)]!==DOOR){for(q=y0+1;q<y1;q++){st[I(px,q)]=WALL}k=I(px,ri(y0+1,y1-1));st[k]=DOORO;shp[k]=50}}
    else if(ih>=7&&rnd()<.7){var py=y0+1+Math.floor(ih/2);if(st[I(x0,py)]!==DOOR&&st[I(x1,py)]!==DOOR){for(q=x0+1;q<x1;q++){st[I(q,py)]=WALL}k=I(ri(x0+1,x1-1),py);st[k]=DOORO;shp[k]=50}}
    return b}
  function bconn(b){var tot=0,start=-1,x,y,k;for(y=b.y0;y<=b.y1;y++)for(x=b.x0;x<=b.x1;x++){k=I(x,y);if(x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1&&(st[k]===0||st[k]===DOORO))tot++;if(st[k]===DOOR&&start<0){for(var d=0;d<4;d++){var nx=x+D8[d][0],ny=y+D8[d][1];if(nx>b.x0&&nx<b.x1&&ny>b.y0&&ny<b.y1&&st[I(nx,ny)]===0){start=I(nx,ny);break}}}}
    if(start<0)return false;var seenB={},qq=[start],n=0;seenB[start]=1;while(qq.length){var u=qq.pop();n++;var ux=u%MW,uy=(u/MW)|0;for(var d2=0;d2<4;d2++){var vx=ux+D8[d2][0],vy=uy+D8[d2][1];if(vx<=b.x0||vx>=b.x1||vy<=b.y0||vy>=b.y1)continue;var v=I(vx,vy);if(!seenB[v]&&(st[v]===0||st[v]===DOORO)){seenB[v]=1;qq.push(v)}}}return n===tot}
  function furnish(b,list,lt){var C=[],x,y,k,d;
    for(y=b.y0+1;y<b.y1;y++)for(x=b.x0+1;x<b.x1;x++){k=I(x,y);if(st[k]!==0)continue;var nw=false,nd=false;
      for(d=0;d<8;d++){var nk=I(x+D8[d][0],y+D8[d][1]),s=st[nk];if(d<4&&(s===WALL||s===WIN))nw=true;if(s===DOOR||s===DOORO)nd=true}
      if(nw&&!nd)C.push([x,y])}
    for(var j=C.length-1;j>0;j--){var q=Math.floor(rnd()*(j+1)),t=C[j];C[j]=C[q];C[q]=t}
    var placed=[];
    list.forEach(function(t){for(var c=0;c<C.length;c++){var p=C[c];if(!p)continue;k=I(p[0],p[1]);if(st[k]!==0)continue;var o=mkObj(t,p[0],p[1],{b:b.id});if(bconn(b)){placed.push(o);C[c]=null;if(o.inv)o.lt=(lt&&lt[t])||t;return}OB.pop();oid[k]=-1;st[k]=0}});
    return placed}
  var homeB=null,special={};
  lots.forEach(function(L){var ty=L.ty;
    if(openStreets&&ty==="garden"){
      // Open orchard, with a walkable two-tile crossing between each pair.
      var fruit=pick(["fig","pomeg","olive"]);
      [L[1]+1,L[3]-1].forEach(function(gy){
        [L[0]+1,L[2]-1].forEach(function(gx){mkObj("ftree",gx,gy,{k:fruit,rp:0})})
      });
      st[I(L[0],L[1])]=BUSH;st[I(L[2],L[3])]=BUSH;
      return
    }
    if(ty==="garden"){for(y=L[1];y<=L[3];y++)for(x=L[0];x<=L[2];x++){fl[I(x,y)]=GRASS;if(rnd()<.06)st[I(x,y)]=BUSH}var gx=ri(L[0]+1,L[2]-1),gy=ri(L[1]+1,L[3]-1);mkObj("ftree",gx,gy,{k:pick(["fig","pomeg","olive"]),rp:0});return}
    var x0=L[0],y0=L[1],x1=L[2],y1=L[3];
    if(!openStreets&&(ty==="house"||ty==="home")){if(x1-x0>=6&&rnd()<.6)x0++;if(x1-x0>=6&&rnd()<.6)x1--;if(y1-y0>=6&&rnd()<.6)y0++;if(y1-y0>=6&&rnd()<.6)y1--}
    for(y=L[1];y<=L[3];y++)for(x=L[0];x<=L[2];x++)if(x<x0||x>x1||y<y0||y>y1){fl[I(x,y)]=rnd()<.6?GRASS:DIRT;if(rnd()<.05)st[I(x,y)]=BUSH}
    var tyb=ty==="towerA"||ty==="towerB"?"tower":ty;
    var sty=tyb==="synagogue"?1:tyb==="tower"?3:tyb==="carpenter"?2:(rnd()<.5?0:(rnd()<.5?2:4));
    var b=building(x0,y0,x1,y1,tyb,sty);b.tag=ty;special[ty]=b;var a=(x1-x0-1)*(y1-y0-1),list;
    if(tyb==="house"){list=["bed","jar","chest","shelf"];var ex=["jar","oven","mill","table","bed","shelf","jar","chest"];for(var e=0;e<Math.min(4,Math.floor(a/9));e++)list.push(pick(ex));furnish(b,list)}
    else if(tyb==="home"){homeB=b;furnish(b,["bed","chest","shelf","oven","jar","mill"])}
    else if(tyb==="synagogue"){furnish(b,["holy","scrollbox","scrollbox","menorah","chest","bench","bench","bench","bench","bench"])}
    else if(tyb==="inn"){list=["chest","bed","bed","shelf","oven","jar","shelf","bed","bed","jar","table","bed"];furnish(b,list,{shelf:"inn",jar:"jar",chest:"inn"})}
    else if(tyb==="granary"){furnish(b,["jar","jar","jar","jar","jar","jar","jar","jar","mill"],{jar:"granary"})}
    else if(tyb==="smithy"){furnish(b,["smith","holy","anvil","smith","oven","chest"])}
    else if(tyb==="carpenter"){furnish(b,["carp","carp","logs","table","chest","logs"])}
    else if(tyb==="tower"){furnish(b,["wchest","holy","bed","jar","wchest"])}
  });
  if(openStreets){
    // A worn path to each doorway makes entrances visible from either side.
    BL.forEach(function(b){
      for(var y=b.y0;y<=b.y1;y++)for(var x=b.x0;x<=b.x1;x++){
        if(st[I(x,y)]!==DOOR)continue;
        var dx=x===b.x0?-1:x===b.x1?1:0,dy=y===b.y0?-1:y===b.y1?1:0;
        for(var d=1;d<=5;d++){
          var cell=I(x+d*dx,y+d*dy);
          if(st[cell]||fl[cell]!==GRASS)break;
          fl[cell]=DIRT
        }
      }
    });
    // Two renewable branch sources just off the corners of the home.
    st[I(homeB.x0-1,homeB.y0-1)]=BUSH;
    st[I(homeB.x1+1,homeB.y1+1)]=BUSH;
    for(var sprig=0;sprig<25;sprig++){
      var gx=ri(24,72),gy=ri(24,72),spot=I(gx,gy);
      if(!st[spot]&&bid[spot]<0&&fl[spot]===GRASS)st[spot]=BUSH
    }
  }
  /* 성 밖 집들 */
  function outside(x0,y0,x1,y1,ty,list,lt){for(y=y0-1;y<=y1+1;y++)for(x=x0-1;x<=x1+1;x++){k=I(x,y);if(st[k]===TWALL||st[k]===THICK||fl[k]===WATER)continue;st[k]=0;if(oid[k]>=0)oid[k]=-1;fl[k]=fl[k]===SAND?SAND:DIRT}var b=building(x0,y0,x1,y1,ty,ty==="shep"?2:(rnd()<.5?0:4));b.tag=ty;furnish(b,list,lt);return b}
  special.farmA=outside(6,52,12,57,"farm",["chest","bed","jar","jar","shelf","oven","mill"]);
  special.farmB=outside(57,82,63,87,"farm",["chest","bed","jar","shelf","oven","jar"]);
  special.farmC=outside(26,7,32,12,"farm",["chest","bed","jar","shelf","mill","jar"]);
  special.fisher=outside(78,61,82,65,"fisher",["chest","bed","jar","shelf"]);
  special.shep=outside(91,17,95,22,"shep",["chest","holy","bed","jar"]);
  /* 우물 · 가판대 */
  function okSpot(x,y){var kk=I(x,y);if(st[kk]!==0||bid[kk]>=0||fl[kk]===WATER)return false;for(var d=0;d<4;d++){var n=I(x+D8[d][0],y+D8[d][1]);if(isDoorish(st[n]))return false}return true}
  function spotNear(x,y){for(var rr=0;rr<12;rr++)for(var yy=y-rr;yy<=y+rr;yy++)for(var xx=x-rr;xx<=x+rr;xx++){if(inb(xx,yy)&&okSpot(xx,yy)&&Math.abs(xx-47.5)>1&&Math.abs(yy-47.5)>1)return[xx,yy]}return[x,y]}
  var wells=[[45,45],[15,55],[92,44],[60,30],[34,64]];
  if(openStreets){
    // Choose two open courtyards, one near home and one across town.
    // Never place the basin in a through lane, a doorway or a market stall.
    function courtWell(cx,cy,backup){
      var sites=[],low=Infinity;
      for(var y=24;y<=72;y++)for(var x=24;x<=72;x++){
        if((x<48)!==(cx<48)||(y<48)!==(cy<48)||fl[I(x,y)]!==GRASS||!okSpot(x,y))continue;
        if(x>=42&&x<=53&&y>=42&&y<=53)continue;
        var crowd=0;
        for(var t=0;t<8;t++)if(solid(I(x+D8[t][0],y+D8[t][1])))crowd++;
        var score=Math.abs(hyp(x-cx,y-cy)-9)+crowd*4;
        if(score<low)low=score;
        sites.push({x:x,y:y,score:score})
      }
      if(!sites.length)return backup;
      var found=pick(sites.filter(function(p){return p.score<=low+2}));
      return [found.x,found.y]
    }
    var hx=(homeB.x0+homeB.x1)/2,hy=(homeB.y0+homeB.y1)/2;
    wells[3]=courtWell(hx,hy,wells[3]);
    wells[4]=courtWell(96-hx,96-hy,wells[4])
  }
  wells.forEach(function(p,j){var q=j?spotNear(p[0],p[1]):p;mkObj("well",q[0],q[1])});
  [[43,43],[45,43],[50,43],[52,43],[43,52],[45,52],[50,52],[52,52],[43,45],[43,50],[52,45],[52,50]].forEach(function(p){if(!okSpot(p[0],p[1]))return;var o=mkObj("stall",p[0],p[1]);o.lt="stall"});
  /* 양 우리 울타리 */
  for(x=90;x<=95;x++){st[I(x,28)]=FENCE;st[I(x,36)]=FENCE}for(y=28;y<=36;y++){st[I(95,y)]=FENCE;if(y<31||y>33)st[I(90,y)]=FENCE}
  /* 밭 · 과수원 */
  function rect(x0,y0,x1,y1,f){for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)if(inb(x,y))f(x,y,I(x,y))}
  [[5,26,17,43],[24,80,44,93],[53,5,72,16]].forEach(function(R){rect(R[0],R[1],R[2],R[3],function(x,y,k){if(st[k]===0&&(fl[k]===GRASS||fl[k]===DIRT)&&rnd()<.92)fl[k]=FIELD})});
  rect(5,5,18,18,function(x,y,k){if((x-5)%3===0&&(y-5)%3===1&&grassy(x,y)&&rnd()<.85)mkObj("ftree",x,y,{k:"olive",rp:0})});
  rect(5,60,18,77,function(x,y,k){if((y-60)%2===0&&x%2===1&&grassy(x,y)&&rnd()<.9)mkObj("ftree",x,y,{k:"vine",rp:0})});
  for(i=0;i<16;i++){y=ri(6,93);x=RCX[y]-ri(4,6);if(x>TX1+1&&grassy(x,y)&&y!==47&&y!==48)mkObj("ftree",x,y,{k:"date",rp:0})}
  for(i=0;i<26;i++){x=ri(4,95);y=ri(4,95);if((x>=TX0-1&&x<=TX1+1&&y>=TY0-1&&y<=TY1+1)||!grassy(x,y)||fl[I(x,y)]===FIELD||x===47||x===48||y===47||y===48)continue;mkObj("ftree",x,y,{k:pick(["fig","fig","pomeg","olive"]),rp:0})}
  /* 숲 · 바위 · 덤불 */
  function freeOut(x,y){if(openStreets&&riverWalk(x,y))return false;if(!inb(x,y)||x<3||y<3||x>=MW-3||y>=MH-3)return false;if(x>=TX0-1&&x<=TX1+1&&y>=TY0-1&&y<=TY1+1)return false;var kk=I(x,y);if(st[kk]!==0||fl[kk]===FIELD||fl[kk]===WATER||fl[kk]===BRIDGE||fl[kk]===SAND)return false;if(Math.abs(x-47.5)<2||Math.abs(y-47.5)<2)return false;for(var d=0;d<8;d++){var n=I(x+D8[d][0],y+D8[d][1]);if(bid[n]>=0)return false}return true}
  for(i=0;i<70;i++){cx=ri(4,95);cy=ri(4,95);var edge=Math.min(cx,cy,99-cx,99-cy)<12;r=ri(1,edge?4:2);for(y=cy-r;y<=cy+r;y++)for(x=cx-r;x<=cx+r;x++)if(freeOut(x,y)&&hyp(x-cx,y-cy)<=r&&rnd()<(edge?.6:.45))st[I(x,y)]=TREE}
  for(i=0;i<500;i++){x=ri(3,96);y=ri(3,96);if(Math.min(x,y,99-x,99-y)<8&&freeOut(x,y)&&rnd()<.5)st[I(x,y)]=TREE}
  for(i=0;i<40;i++){x=ri(4,95);y=ri(4,95);if(freeOut(x,y))st[I(x,y)]=ROCK}
  for(i=0;i<160;i++){x=ri(4,95);y=ri(4,95);if(freeOut(x,y))st[I(x,y)]=BUSH}
  /* ----- 여러 파밍 장소 ----- */
  var j;
  function okOut(x,y){if(openStreets&&(riverWalk(x,y)||x>TX0&&x<TX1&&y>TY0&&y<TY1))return false;if(!inb(x,y)||x<4||y<4||x>=MW-4||y>=MH-4)return false;var kk=I(x,y);if(st[kk]!==0||bid[kk]>=0||fl[kk]===WATER||fl[kk]===BRIDGE)return false;for(var d=0;d<4;d++){var n=I(x+D8[d][0],y+D8[d][1]);if(isDoorish(st[n]))return false}return true}
  /* 길가의 버려진 수레 · 쓰러진 낙타 */
  var roadSpots=[];for(i=6;i<94;i++){if(i>=TX0-1&&i<=TX1+1)continue;roadSpots.push([i,45],[i,50],[45,i],[50,i])}
  for(i=0;i<9;i++){var rs=pick(roadSpots);if(okOut(rs[0],rs[1]))mkObj(i<6?"cart":"camel",rs[0],rs[1],{lt:i<6?"cart":"camel"})}
  /* 주인 잃은 짐보따리 */
  for(i=0,j=0;i<300&&j<10;i++){x=ri(5,94);y=ri(5,94);if(okOut(x,y)&&fl[I(x,y)]!==FIELD){mkObj("bundle",x,y,{lt:"bundle"});j++}}
  /* 감람원의 기름틀 */
  for(i=0,j=0;i<80&&j<2;i++){x=ri(6,17);y=ri(6,17);if(okOut(x,y)){mkObj("press",x,y,{lt:"press"});j++}}
  /* 바위 굴 */
  [[ri(6,12),ri(84,90)],[ri(88,92),ri(84,90)],[ri(6,12),ri(30,40)]].forEach(function(c0){var ccx=c0[0],ccy=c0[1];for(y=ccy-2;y<=ccy+2;y++)for(x=ccx-2;x<=ccx+2;x++){if(!inb(x,y))continue;var kk=I(x,y);if(bid[kk]>=0||fl[kk]===WATER)return}
    for(y=ccy-2;y<=ccy+2;y++)for(x=ccx-2;x<=ccx+2;x++){var kk2=I(x,y),edge=Math.abs(x-ccx)===2||Math.abs(y-ccy)===2;st[kk2]=edge?ROCK:0;if(fl[kk2]===FIELD)fl[kk2]=DIRT;if(oid[kk2]>=0){oid[kk2]=-1}}
    var gx=ccx+(ccx<50?2:-2);st[I(gx,ccy)]=0;st[I(gx,ccy+1)]=0;fl[I(ccx,ccy)]=DIRT;mkObj("cavebox",ccx,ccy-1,{lt:"cavebox"})});
  OB=OB.filter(function(o){return oid[I(o.x,o.y)]>=0||o.t==="stash"});oid.fill(-1);OB.forEach(function(o,q){oid[I(o.x,o.y)]=q});
  /* 밭에 감추인 보화 (쪽지로 찾아요) */
  for(i=0,j=0;i<400&&j<5;i++){x=ri(5,94);y=ri(5,94);var sk=I(x,y);if(st[sk]!==0||bid[sk]>=0||oid[sk]>=0||fl[sk]===WATER||fl[sk]===ROAD||fl[sk]===BRIDGE)continue;if(x>TX0&&x<TX1&&y>TY0&&y<TY1&&rnd()<.7)continue;OB.push({t:"stash",x:x,y:y,inv:[],lt:"stash",hid:1});oid[sk]=OB.length-1;j++}
  /* 잠긴 문 · 방울 · 남은 자의 은신처 */
  BL.forEach(function(b){if(b.type!=="house"&&b.type!=="farm"&&b.type!=="inn"&&b.type!=="granary")return;for(y=b.y0;y<=b.y1;y++)for(x=b.x0;x<=b.x1;x++){var kk=I(x,y);if(st[kk]===DOOR&&(x===b.x0||x===b.x1||y===b.y0||y===b.y1)&&rnd()<.32){lck[kk]=rnd()<.35?2:1;b.lk=1}}});
  var hs=BL.filter(function(b){return b.type==="house"&&b.id!==(special.home?special.home.id:-1)});for(i=0;i<2&&hs.length;i++){var sb=hs.splice(Math.floor(rnd()*hs.length),1)[0];sb.safe=1;var wins=[];
    for(y=sb.y0;y<=sb.y1;y++)for(x=sb.x0;x<=sb.x1;x++){var kk3=I(x,y);if(!(x===sb.x0||x===sb.x1||y===sb.y0||y===sb.y1))continue;if(st[kk3]===WIN){bhp[kk3]=110;wins.push(kk3)}if(st[kk3]===DOOR){bhp[kk3]=110;lck[kk3]=0}}
    if(wins.length){var ew=pick(wins);st[ew]=WINB;bhp[ew]=0}OB.forEach(function(o){if(o.b===sb.id&&o.inv&&o.t!=="holy")o.lt="safe"})}
  if(openCountry()){makeCountry(seed);markStations()}
  /* 가장자리 가시덤불 */
  for(y=0;y<MH;y++)for(x=0;x<MW;x++)if(x<3||y<3||x>=MW-3||y>=MH-3){k=I(x,y);st[k]=THICK;if(fl[k]===WATER)fl[k]=WATER}
  /* 전리품 */
  OB.forEach(function(o){if(!o.inv)return;var T=LT[o.lt||o.t];if(!T)return;var bb=o.b!==undefined&&BL[o.b],rolls=o.t==="stash"?ri(3,4):o.lt==="safe"?ri(2,4):o.t==="press"?ri(1,2):o.t==="stall"?ri(1,2):o.t==="oven"?(rnd()<.35?1:0):(rnd()<.22?0:ri(1,o.t==="jar"?2:3));if(bb&&bb.lk&&o.t!=="holy")rolls++;
    for(var j=0;j<rolls;j++){var tot=0;T.forEach(function(e){tot+=e[1]});var rr=rnd()*tot;for(var q=0;q<T.length;q++){rr-=T[q][1];if(rr<=0){var e=T[q],n=ri(e[2],e[3]);if(e[0]==="scroll")addTo(o.inv,"scroll",1,{b:ri(0,VS.length-1)});else if(IT[e[0]].sp)addTo(o.inv,e[0],n,{sp:T0+Math.round(IT[e[0]].sp*(.5+rnd()))});else addTo(o.inv,e[0],n);break}}}});
  function boxOf(b,t){if(!b)return null;for(var j=0;j<OB.length;j++){var o=OB[j];if(o.b===b.id&&o.t===t)return o}return null}
  function anyBox(b){if(!b)return null;for(var j=0;j<OB.length;j++){var o=OB[j];if(o.b===b.id&&o.inv&&o.t!=="holy")return o}return null}
  function put(b,t,id,n,ex){var o=boxOf(b,t)||anyBox(b);if(!o){var cand=OB.filter(function(q){return q.inv&&q.t!=="holy"&&q.t!=="stall"});o=pick(cand)}if(o)addTo(o.inv,id,n,ex)}
  var holyMap={synagogue:"sword",towerA:"helm",towerB:"shield",smithy:"breast",inn:"belt",shep:"shoes"};
  for(var hk in holyMap){var hbb=special[hk],ho=boxOf(hbb,"holy");if(ho){ho.inv=[];addTo(ho.inv,holyMap[hk],1);addTo(ho.inv,"scroll",1,{b:ri(0,VS.length-1)});addTo(ho.inv,"balm",1)}else put(hbb,"chest",holyMap[hk],1)}
  OB.forEach(function(o){if(o.t==="holy"&&!o.inv.length){addTo(o.inv,"scroll",1,{b:ri(0,VS.length-1)});addTo(o.inv,"balm",1)}});
  put(special.shep,"chest","sling",1);put(special.shep,"chest","staff",1);put(special.shep,"chest","stone",5);put(special.shep,"jar","cheese",1,{sp:T0+14400});
  put(special.towerA,"wchest","bow",1);put(special.towerA,"wchest","arrow",8);put(special.towerB,"wchest","sling",1);put(special.towerB,"wchest","stone",4);
  put(special.farmA,"chest","goad",1);put(special.farmB,"chest","axe",1);put(special.farmC,"chest","axe",1);put(special.smithy,"smith","ehud",1);put(special.smithy,"smith","axe",1);
  put(special.fisher,"chest","net",1);put(special.fisher,"jar","salt",2);put(special.inn,"chest","harp",1);put(special.synagogue,"scrollbox","shofar",1);
  put(special.carpenter,"carp","saw",1);put(special.carpenter,"carp","hammer",1);
  BL.forEach(function(b){if(b.safe)put(b,"chest","diary",1)});
  var houses=BL.filter(function(b){return b.type==="house"});
  function hb(){return houses.length?pick(houses):null}
  put(hb(),"chest","cord",1);put(hb(),"chest","cord",1);put(hb(),"chest","jaw",1);put(hb(),"shelf","loaves",1);put(hb(),"shelf","loaves",1);put(hb(),"chest","balm",1);put(hb(),"chest","hammer",1);put(hb(),"chest","pack",1);put(hb(),"chest","lamp",1);
  /* 나의 집 */
  if(homeB){var hc=boxOf(homeB,"chest"),hs=boxOf(homeB,"shelf"),hj=boxOf(homeB,"jar");
    if(hc){hc.inv=[];addTo(hc.inv,"bread",2,{sp:T0+5760});addTo(hc.inv,"bandage",1);addTo(hc.inv,"cloth",2);var lp=addTo(hc.inv,"lamp",1);lp.c=50;addTo(hc.inv,"oil",1)}
    if(hs){hs.inv=[];addTo(hs.inv,"matzo",2);addTo(hs.inv,"dates",2)}if(hj){hj.inv=[];addTo(hj.inv,"barley",2)}}
  /* 옷은 다른 전리품 추첨이 끝난 뒤 배치해 같은 시드의 보관함을 유지한다. */
  if(homeB)put(homeB,"chest","tunic",1);
  if(openStreets){
    put(homeB,"chest","purifier",1);
    put(special.synagogue,"scrollbox","purifier",2);
    put(special.inn,"chest","purifier",2);
  }
  put(special.shep,"chest","cloak",1);put(special.inn,"chest","cloak",1);
  put(special.farmA,"chest","tunic",1);
  if(!resume&&homeB)homeBasket(homeB);
  harbourPrepare(resume);
  /* 마을로 가는 길 (성문 쪽으로 몰려오는 무리의 길잡이) */
  var sd=[];for(y=45;y<=50;y++)for(x=45;x<=50;x++)if(ecost(I(x,y))===1)sd.push(I(x,y));dijk(TF,sd,0,0,MW-1,MH-1,1e8);
  var sx=48,sy=58;if(homeB){var best=1e9;for(y=homeB.y0+1;y<homeB.y1;y++)for(x=homeB.x0+1;x<homeB.x1;x++){k=I(x,y);if(st[k]!==0)continue;var dd=hyp(x-(homeB.x0+homeB.x1)/2,y-(homeB.y0+homeB.y1)/2);if(dd<best){best=dd;sx=x;sy=y}}}
  return{sx:sx+.5,sy:sy+.5,home:homeB?homeB.id:-1}
}

/* ---------- 게임 · 플레이어 ---------- */
var G=null,P=null,MAXE=200;
var MODES={d7:{n:"7일 환난",days:7,init:70,wave:[7,4],ic:"🌱",d:"로마의 지배 아래 일곱 밤을 버티세요."},
d40:{n:"40일 환난",days:40,init:100,wave:[10,5],ic:"🏜️",d:"광야의 40일처럼 길고 깊은 환난. 날이 갈수록 무리가 강해져요."},
inf:{n:"끝없는 환난",days:0,init:100,wave:[10,5],ic:"♾️",d:"끝이 없어요. 며칠을 버틸 수 있는지 도전해 보세요."}};
var SLOTS=[["main","손","✋"],["off","보조","🫲"],["head","머리","🙂"],["body","몸","👕"],["belt","허리","➖"],["feet","발","🦶"],["back","등","🎒"]];
function day(){return Math.floor(G.T/DAYMIN)+1}
function hourF(){return (G.T%DAYMIN)/60}
function amb(){if(inCave())return .035;var h=hourF(),v;if(h>=6.5&&h<18.5)v=1;else if(h>=21||h<4.5)v=0;else if(h<6.5)v=(h-4.5)/2;else v=1-(h-18.5)/2.5;var ec=G&&G.ev&&G.ev.ecl;if(ec&&G.T>=ec.s&&G.T<ec.e){var p=Math.min(1,Math.min(G.T-ec.s,ec.e-G.T)/25);v=Math.min(v,1-.88*p)}return v}
function bloodNight(){return G&&G.ev&&G.ev.blood===Math.floor((G.T-360)/DAYMIN)+1&&nightK()>.4}
function nightK(){return 1-amb()}
function clockStr(){var m=Math.floor(G.T%DAYMIN),h=Math.floor(m/60),mm=m%60;return (h<12?"오전 ":"오후 ")+((h%12)||12)+":"+(mm<10?"0":"")+mm}
function lvOf(x){var T=[0,20,60,140,260,450],l=0;for(var i=1;i<T.length;i++)if(x>=T[i])l=i;return l}
function lvNext(x){var T=[0,20,60,140,260,450];for(var i=1;i<T.length;i++)if(x<T[i])return T[i];return 0}
function skill(k){return lvOf(P.xp[k]||0)}
var SKN={fight:["⚔️","전투","공격력이 세져요"],carp:["🔨","목공","바리케이드가 튼튼하고 빨라져요"],fora:["🌿","채집","열매·물고기를 더 많이 얻어요"],faith:["🕊️","믿음","두려움이 덜 생겨요 · 3단계: 성령의 검"]};
function addXP(k,v){var b=skill(k);P.xp[k]=(P.xp[k]||0)+v;var a=skill(k);if(a>b){toast(SKN[k][0]+" "+SKN[k][1]+" "+a+"단계가 되었어요! ("+SKN[k][2]+")","good");sfx("lvl")}}
function newPlayer(x,y){return{x:x,y:y,fa:Math.PI*.5,hp:100,hun:80,thi:80,ene:92,fear:12,sta:100,bleed:0,inv:[],eq:{main:null,off:null,head:null,body:null,belt:null,feet:null,back:null},
  xp:{fight:0,carp:0,fora:0,faith:0},run:false,sneak:false,lampOn:false,atkT:0,swing:0,swA:0,act:null,hurtT:0,bub:null,sleep:false,buf:{},walkPh:0,noiseT:0,harpT:-9999,prayN:0,prayT:-9999,mv:0,moods:{},hot:[null,null,null,null,null,null],shoveCd:0,shoveT:0,grabT:0}}
/* 무게 */
function itW(it){var d=IT[it.id];return (d.w||0)*(it.n||1)+(d.c==="d"?(it.c||0)*.2:0)}
function invW(){var w=0;P.inv.forEach(function(it){w+=itW(it)});return Math.round(w*10)/10}
function capW(){var c=(trait("strong")?19:14)+(talent("search",1)?3:0);if(P.eq.back)c+=IT.pack.cap;if(P.eq.belt)c+=IT.belt.cap;return c}
function cnt(id){var n=0;P.inv.forEach(function(it){if(it.id===id)n+=it.n||1});return n}
function hasTool(id){return P.inv.some(function(it){return it.id===id})}
function isEq(it){for(var k in P.eq)if(P.eq[k]===it)return k;return null}
function take(id,n){for(var i=P.inv.length-1;i>=0&&n>0;i--){var it=P.inv[i];if(it.id!==id||isEq(it))continue;var q=Math.min(n,it.n||1);it.n-=q;n-=q;if(it.n<=0)P.inv.splice(i,1)}
  for(i=P.inv.length-1;i>=0&&n>0;i--){it=P.inv[i];if(it.id!==id)continue;q=Math.min(n,it.n||1);it.n-=q;n-=q;if(it.n<=0){unEq(it);P.inv.splice(i,1)}}return n<=0}
function rmInst(it){var i=P.inv.indexOf(it);if(i<0)return;unEq(it);P.inv.splice(i,1)}
function unEq(it){for(var k in P.eq)if(P.eq[k]===it){P.eq[k]=null;if(k==="off")P.lampOn=false}}
function give(id,n,ex){var d=IT[id];if(!d)return null;if(d.sp&&!(ex&&ex.sp!==undefined)){ex=ex||{};ex.sp=G.T+d.sp}if(P.hot)autoHot(id);return addTo(P.inv,id,n||1,ex)}
function spoiled(it){return it.sp!==undefined&&G.T>it.sp}
function itName(it){var d=IT[it.id],n=d.n;if(it.id==="scroll"&&it.b!==undefined&&VS[it.b])n="두루마리 · "+VS[it.b][0];if(spoiled(it))n="상한 "+n;return n}
function itSub(it){var d=IT[it.id],s=[];if(d.c==="d")s.push((it.bad===2?"독이 든 물 ":it.bad?"탁한 물 ":"물 ")+(it.c||0)+"/"+d.cap);if(d.burn)s.push((d.c==="l"&&it.id==="lamp"?"기름 ":"남은 불 ")+Math.round(it.c)+"%");if(d.uses)s.push(it.c+"번 남음");if(d.dur)s.push("내구도 "+Math.round(it.c/d.dur*100)+"%");if(d.dur===0&&d.c==="w"&&!d.rngd)s.push("부러지지 않음");
  if(it.sp!==undefined&&!spoiled(it)){var left=(it.sp-G.T)/60;s.push(left<24?"🕒 "+Math.max(1,Math.round(left))+"시간 뒤 상함":"🕒 "+Math.round(left/24)+"일 뒤 상함")}return s.join(" · ")}
/* 장비 효과 */
function defK(){var d=0;if(P.eq.head)d+=IT.helm.def;if(P.eq.body)d+=IT[P.eq.body.id].def||0;return d}
function fullArmor(){return !!(P.eq.head&&P.eq.body&&P.eq.body.id==="breast"&&P.eq.belt&&P.eq.feet&&P.eq.off&&P.eq.off.id==="shield"&&P.eq.main&&P.eq.main.id==="sword")}
function armorCount(){var n=0;["helm","breast","belt","shoes","shield","sword"].forEach(function(id){if(P.inv.some(function(it){return it.id===id}))n++});return n}
function weapon(){var w=P.eq.main;return w?IT[w.id]:{n:"맨손",dmg:0,rng:1.4,cd:.73,kb:0,ic:"✋"}}
function lightR(){var o=P.eq.off;if(!o||!P.lampOn)return 0;var d=IT[o.id];if(!d.lr||o.c<=0)return 0;return d.lr}
/* 저장 */
function packI(inv){return inv.map(function(it){var a=[it.id,it.n||1];if(it.c!==undefined||it.sp!==undefined||it.b!==undefined)a.push(it.c===undefined?null:Math.round(it.c*10)/10,it.sp===undefined?null:Math.round(it.sp),it.b===undefined?null:it.b);if(it.bad&&it.c>0)a[5]=it.bad===2?2:1;return a})}
function unpackI(a){return (a||[]).map(function(q){var it={id:q[0],n:q[1]||1};if(q[2]!=null)it.c=q[2];if(q[3]!=null)it.sp=q[3];if(q[4]!=null)it.b=q[4];if((q[5]===1||q[5]===2)&&it.c>0)it.bad=q[5];return it}).filter(function(it){return !!IT[it.id]})}
function packBits(a){var s="",C="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";for(var i=0;i<a.length;i+=6){var v=0;for(var j=0;j<6;j++)if(a[i+j])v|=1<<j;s+=C[v]}return s}
function unpackBits(s,a){var C="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";for(var i=0;i<s.length;i++){var v=C.indexOf(s[i]);for(var j=0;j<6;j++)if(i*6+j<a.length)a[i*6+j]=(v>>j)&1}}
function saveGame(){if(!G||G.over&&!G.ev.fallen)return;try{
  var world=caveSaveMap(),{st,shp,bhp,lck,seen,BL,OB,GI,EN,FG}=world;
  var stc=new Array(NT);for(var k=0;k<NT;k++)stc[k]=String.fromCharCode(65+st[k]);
  var sh=[],bh=[],lk=[];for(k=0;k<NT;k++){if(shp[k])sh.push(k,shp[k]);if(bhp[k])bh.push(k,bhp[k]);if(lck[k])lk.push(k,lck[k])}
  var eqi={};for(var s in P.eq)if(P.eq[s])eqi[s]=P.inv.indexOf(P.eq[s]);
  var p={};["x","y","fa","hp","hun","thi","ene","fear","sta","bleed","xp","lampOn","buf","harpT","prayT","prayN","sneak","hot","haven"].forEach(function(q){p[q]=P[q]});p.inv=packI(P.inv);p.eq=eqi;
  if(inCave()){var entry=caveMouth();p.x=entry.x;p.y=entry.y}
  var o={v:1,seed:G.seed,mode:G.mode,T:G.T,g:{recK:G.recK||0,stats:G.stats,ev:world.ev,eid:G.eid,lh:G.lh,home:G.home,wx:G.wx,fires:G.fires||[],wplan:G.wplan||null,alarm:G.alarm||null},bu:BL.filter(function(b){return b.burnt}).map(function(b){return b.id}),p:p,st:stc.join(""),sh:sh,bh:bh,lk:lk,seen:packBits(seen),
    ob:OB.map(function(o){var q={};for(var f in o){if(f==="inv")q.inv=packI(o.inv);else q[f]=o[f]}return q}),
    gi:GI.map(function(g){return[Math.round(g.x*100)/100,Math.round(g.y*100)/100,packI([g.it])[0],g.fg||0]}),
    en:EN.filter(function(e){return e.hp>0&&!e.dead}).map(function(e){return[e.t,Math.round(e.x*10)/10,Math.round(e.y*10)/10,Math.round(e.hp),e.s==="chase"?"go":e.s,Math.round(e.tx),Math.round(e.ty)].concat(e.raid?[e.raid]:e.post?[0,e.post,e.postX,e.postY]:[])}),
    fg:FG,pr:BL.filter(function(b){return b.prot}).map(function(b){return b.id})};
  localStorage.setItem(SKEY,JSON.stringify(o));window.__svSaveErr=undefined
  }catch(e){
    if(!window.__svSaveErr&&ROOT)toast("저장 실패 · 브라우저 저장 공간을 확인하세요.","bad");
    window.__svSaveErr=String(e)
  }}
function hasSave(){try{var r=localStorage.getItem(SKEY);if(!r)return null;var o=JSON.parse(r);return o&&o.v===1?o:null}catch(e){return null}}
function loadGame(o){
  genMap(o.seed,o);
  for(var k=0;k<NT;k++)st[k]=o.st.charCodeAt(k)-65;
  shp.fill(0);bhp.fill(0);for(k=0;k<o.sh.length;k+=2)shp[o.sh[k]]=o.sh[k+1];for(k=0;k<o.bh.length;k+=2)bhp[o.bh[k]]=o.bh[k+1];
  unpackBits(o.seen,seen);if(o.lk){lck.fill(0);for(k=0;k<o.lk.length;k+=2)lck[o.lk[k]]=o.lk[k+1]}
  OB=o.ob.map(function(q){var b={};for(var f in q){if(f==="inv")b.inv=unpackI(q.inv);else b[f]=q[f]}return b});oid.fill(-1);OB.forEach(function(b,i){oid[I(b.x,b.y)]=i});
  GI=o.gi.map(function(g){return{x:g[0],y:g[1],it:unpackI([g[2]])[0],fg:g[3]||0}}).filter(function(g){return g.it});
  FG=o.fg||{};(o.pr||[]).forEach(function(id){if(BL[id])BL[id].prot=1});(o.bu||[]).forEach(function(id){if(BL[id]){BL[id].burnt=1;BL[id].sty=5}});
  G=newG(o.seed,o.mode);G.T=o.T;for(var q in o.g)G[q]=o.g[q];
  P=newPlayer(o.p.x,o.p.y);for(q in o.p){if(q==="inv"||q==="eq")continue;P[q]=o.p[q]}P.inv=unpackI(o.p.inv);for(var s in o.p.eq){var it=P.inv[o.p.eq[s]];if(it)P.eq[s]=it}
  // Old saves treated rolled-up robes as a stack and tracked wearing one in the weather state.
  // Append the extra copies only after restoring every saved equipment index.
  P.inv.forEach(function(it){
    if(it.id==="robe"&&it.n>1){var count=it.n-1;it.n=1;addTo(P.inv,it.id,count)}
  });
  if(G.ev.climate&&G.ev.climate.robe!==undefined){
    if(G.ev.climate.robe&&!P.eq.body)P.eq.body=P.inv.find(function(it){return it.id==="robe"})||null;
    delete G.ev.climate.robe;
  }
  EN=[];o.en.forEach(function(e){if(ET[e[0]]){var n=spawnE(e[0],e[1],e[2],e[4]==="horde"?"horde":e[4]==="go"?"go":"wander");n.hp=e[3];n.tx=e[5];n.ty=e[6];if(e[7]&&n.t==="archer"){n.raid=e[7];n.s="go";n.hear=0}else if(e[8]){n.post=e[8];n.postX=e[9];n.postY=e[10]}}});
  var sd=[];for(var y=45;y<=50;y++)for(var x=45;x<=50;x++)if(ecost(I(x,y))===1)sd.push(I(x,y));dijk(TF,sd,0,0,MW-1,MH-1,1e8);
  caveLocate();
  if(G.ev.cave.active){districtStart(false);caveEnter(true)}
}
function delSave(){try{localStorage.removeItem(SKEY)}catch(e){}}
function getRec(){try{return JSON.parse(localStorage.getItem(RKEY))||{}}catch(e){return{}}}
function setRec(r){try{localStorage.setItem(RKEY,JSON.stringify(r))}catch(e){}}
function newG(seed,mode){return{seed:seed,mode:mode,T:T0,stats:{kills:0,read:[],eat:0,loot:0,bar:0},ev:{lastRaven:-9,lastQuail:0,wideHarbour:1,openCountry:openCountry()},eid:0,lh:Math.floor(T0/60),home:-1,over:0}}

/* ---------- 검은 무리 ---------- */
var PFT=0,PFX=-1,PFY=-1,FX=[],NZ=[];
function spawnE(t,x,y,s,surface){
  if(!surface&&t==="archer"&&!romanSurface())t="shade";
  var d=ET[t];
  if(!surface&&hitsSolid(x,y,d.r)&&freeTile(x|0,y|0)){x=(x|0)+.5;y=(y|0)+.5}
  var e={t:t,x:x,y:y,hp:d.hp,s:s||"wander",tx:x,ty:y,cd:Math.random(),bt:0,stun:0,fall:0,fl:0,ph:Math.random()*6.28,lk:Math.random()*.3,lost:0,wt:0,wx:0,wy:0,stk:0,al:0,kx:0,ky:0,at:0,gt:s==="go"?9:0,id:++G.eid,mvx:0,mvy:0};(surface||EN).push(e);return e}
function randType(night,rng){
  rng=rng||Math.random;
  if(romanSurface()&&rng()<romanShare(night))return "archer";
  var d=day(),r=rng();if(d>=4&&r<.06+.008*Math.min(d,15))return"brute";r=rng();if(night&&d>=2&&r<.12+.012*Math.min(d,20))return"runner";r=rng();if(d>=3&&r<.1)return"whisper";return"shade"}
function freeTile(x,y){var k=I(x,y);return inb(x,y)&&!solid(k)&&fl[k]!==WATER&&st[k]!==DOORB&&st[k]!==WINB}
function initialEnemies(n){
  var roll=mulberry(G.seed^0x6f9b23a1);
  var tries=0,made=gateWatch(n,roll),first=[],patrolled=made>0,b=BL[G.home];
  if(n>made&&b){
    // Place one roaming sentry on a street near a door. The initial room stays safe.
    for(var sy=b.y0;sy<=b.y1;sy++)for(var sx=b.x0;sx<=b.x1;sx++){
      if(st[I(sx,sy)]!==DOOR)continue;
      for(var dy=-5;dy<=5;dy++)for(var dx=-5;dx<=5;dx++){
        var xx=sx+dx,yy=sy+dy,k=I(xx,yy),d=hyp(xx+.5-P.x,yy+.5-P.y);
        if(d>6&&d<9&&inb(xx,yy)&&bid[k]<0&&freeTile(xx,yy)&&TF[k]<1e8&&los(xx+.5,yy+.5,sx+.5,sy+.5))first.push([xx,yy]);
      }
    }
    if(first.length){var p=first[Math.floor(first.length*roll())];spawnE("shade",p[0]+.5,p[1]+.5,"wander");made++}
  }
  while(made<n&&tries<n*40){tries++;var inside=roll()<(openCountry()?.42:.62),x,y;
  if(inside){x=TX0+1+Math.floor(roll()*(TX1-TX0-1));y=TY0+1+Math.floor(roll()*(TY1-TY0-1))}else{x=4+Math.floor(roll()*(MW-8));y=4+Math.floor(roll()*(MH-8))}
  if(!freeTile(x,y)||hyp(x-P.x,y-P.y)<11)continue;var b=bid[I(x,y)];if(b>=0&&(b===G.home||BL[b].type==="home"))continue;if(b>=0&&roll()<.5)continue;
  // The closest sentry is always a demon. Farther out an exposed
  // street has a patrol, while buildings favor close combat.
  var patrol=romanSurface()&&b<0&&!patrolled;
  if(patrol)patrolled=true;
  var type=patrol?"archer":randType(false,roll);
  if(type==="archer"&&b>=0)type="shade";
  spawnE(type,x+.5,y+.5,"wander");made++;
  if(roll()<.3&&made<n){for(var j=0;j<2;j++){var ox=x+Math.round(roll()*2-1),oy=y+Math.round(roll()*2-1);if((ox!==x||oy!==y)&&freeTile(ox,oy)&&bid[I(ox,oy)]!==G.home&&made<n){spawnE("shade",ox+.5,oy+.5,"wander");made++}}}}}
function spawnWave(n,msg){if(EN.length>=MAXE)return 0;n=Math.min(n,MAXE-EN.length);var made=0,tries=0;
  while(made<n&&tries<400){tries++;var side=Math.floor(Math.random()*4),x,y,a=4+Math.floor(Math.random()*((side<2?MW:MH)-8));
    if(side===0){x=a;y=4}else if(side===1){x=a;y=MH-5}else if(side===2){x=4;y=a}else{x=MW-5;y=a}
    if(!freeTile(x,y)||hyp(x-P.x,y-P.y)<24)continue;var g=Math.min(n-made,3+Math.floor(Math.random()*4)),night=nightK()>.5;
    for(var j=0;j<g*3&&g>0;j++){var ox=x+Math.round(Math.random()*4-2),oy=y+Math.round(Math.random()*4-2);if(!freeTile(ox,oy))continue;spawnE(randType(night),ox+.5,oy+.5,"horde");made++;g--}}
  return made}
function dawnFade(){var n=0;EN.forEach(function(e){if(e.raid||e.dead||e.s==="chase")return;var k=I(e.x|0,e.y|0);if(bid[k]>=0)return;if(hyp(e.x-P.x,e.y-P.y)<9)return;if(Math.random()<.45){e.dead=1;e.dt=0;e.fade=1;n++}});return n}
function noise(x,y,r,source){r*=source?.55:townVolume(x,y,source);if(wxK()==="rain")r*=.65;var me=!source&&P&&hyp(x-P.x,y-P.y)<.8;if(me&&r>=(P.nzB||0)*Math.max(0,P.nzBT||0)/.9){P.nzB=r;P.nzBT=.9}NZ.push([x,y,r,me?1:0,source])}
var FOVA={shade:.94,runner:.91,brute:.82,whisper:1.22,archer:1.05};
function canSee(e,pd,R){if(hiding()||G.over||pd>R)return false;if(pd>ET[e.t].r+(e.s==="chase"?.54:.26)&&Math.abs(angD(Math.atan2(P.y-e.y,P.x-e.x),e.fa||0))>(FOVA[e.t]||1.1))return false;return sightOpen(e,pd)}
/* 시야 (LOS) */
function los(x0,y0,x1,y1){var dx=x1-x0,dy=y1-y0,d=hyp(dx,dy),n=Math.ceil(d/.33);for(var i=1;i<n;i++){var t=i/n,x=(x0+dx*t)|0,y=(y0+dy*t)|0;if((x!==(x1|0)||y!==(y1|0))&&opaque(I(x,y)))return false}return true}
function pLit(){return lightR()>0}
// Surface patrols. Enemies restored from a surface save pass through spawnE too.
function romanSurface(){
  return typeof inCave!=="function"||!inCave();
}
function romanShare(night){
  var risk=challenge();
  return (risk==="story"?.11:risk==="hard"?.29:.21)*(night?.7:1);
}
// Numbers here are world tile distances and real seconds. Both shots in a
// volley have their own wind-up, fixed bearing and opportunity to interrupt.
var bowDrill={
  story: {range:7.6,draw:1.53,lock:.76,speed:8.8,pause:3.8,limit:1},
  normal:{range:8.8,draw:1.22,lock:.59,speed:10.8,pause:3.4,limit:2},
  hard:  {range:9.5,draw:1.04,lock:.47,speed:12.5,pause:2.8,limit:3}
};
function romanInterrupt(e){
  e.nocking=e.second=false;e.lineX=e.lineY=null;e.wind=0;e.cd=Math.max(.68,e.cd);
}
function romanTactics(e,dt,pd,dx,dy){
  var risk=challenge(),drill=bowDrill[risk]||bowDrill.normal;
  dx=P.x-e.x;dy=P.y-e.y;pd=hyp(dx,dy);
  var bearing=Math.atan2(dy,dx);
  if(e.nocking){
    // Once committed, an arrow flies in a straight line. Closing a door
    // during the final half second leaves it in the wood.
    if(e.lineX!=null&&hyp(e.lineX-e.x,e.lineY-e.y)>.12){romanInterrupt(e);return true}
    if(e.wind>e.lock){
      if(!e.seen||pd<1.75||pd>drill.range||volleyLength(e.x,e.y,dx/pd,dy/pd,pd)<pd){
        romanInterrupt(e);return true;
      }
      e.aim=e.fa=bearing;e.mark=pd;
    }
    e.wind=Math.max(0,e.wind-dt);
    if(e.wind<=e.lock&&e.lineX==null){
      e.lineX=e.x;e.lineY=e.y;
      contactAlert(e);sfxAt("bowlock",e.x,e.y,.84)
    }
    if(e.wind>0)return true;
    e.nocking=false;e.shot=true;e.at=.42;
    e.second=!e.second&&(risk==="hard"||risk==="normal"&&day()>=2);
    e.cd=e.second?.61:drill.pause+Math.random()*.55;
    var speed=drill.speed;
    FX.push({k:"pj",roman:e,x:e.lineX,y:e.lineY,t:0,max:e.reach/speed,am:"arrow",
      vx:Math.cos(e.aim)*speed,vy:Math.sin(e.aim)*speed});
    sfxAt("bow",e.x,e.y,1.22);noise(e.x,e.y,4.5,e.id);
    return true;
  }
  if(e.wind>0)return false; // Finishing a close-range strike.
  if(!e.seen||pd>drill.range||pd<.01||volleyLength(e.x,e.y,dx/pd,dy/pd,pd)<pd){
    e.second=false;return false;
  }
  if(e.at>0)return true;
  // Preserve a firing lane. If backed against a wall, switch to melee.
  if(pd<3.65&&pd>1.03){
    var pace=dt*(pd<2.35?1.35:.81);
    if(moveC(e,-dx/pd*pace,-dy/pd*pace,ET.archer.r)>pace*.35){
      e.fa=bearing;return true;
    }
  }
  if(pd<2.35){e.second=false;return false}
  faceTo(e,bearing,dt*1.8);
  if(e.cd>0||G.over)return true;
  var count=0;
  for(var i=0;i<EN.length;i++){
    var other=EN[i];
    if(!other.dead&&other.nocking&&other.wind>0&&++count>=drill.limit){
      e.cd=.23+Math.random()*.19;return true;
    }
  }
  if(P.sleep)wake("활시위 당기는 소리에 잠에서 깼어요!");
  e.nocking=true;e.lineX=e.lineY=null;e.fa=e.aim=bearing;e.reach=drill.range;e.mark=pd;e.lock=drill.lock;
  e.windMax=e.wind=drill.draw;
  sfxAt("drawbow",e.x,e.y,1.25);
  return true;
}
function romanDrops(e){
  GI.push({x:e.x,y:e.y,it:{id:"arrow",n:2+Math.floor(Math.random()*3)}});
  if(Math.random()<.23)GI.push({x:e.x+.13,y:e.y-.08,it:{id:"bow",n:1}});
}
function sightR(e){
  var nk=nightK(),r=8.4-nk*3.1,lit=nk>.32&&pLit();
  if(lit)r=10.6;
  else if(nk>.32&&hordeGlow)r=Math.max(r,9);
  if(P.sneak){
    r*=lit?.7:.46;
    if(!lit&&!hordeGlow)r*=hordeCover();
  }
  if(P.sleep)r*=.6;
  if(G.flashT>0&&nk>.4)r=Math.max(r,8);
  var w=wxK();if(w==="fog")r*=.65;else if(w==="rain")r*=.85;
  r*=skyEnemySight();
  return Math.min(12,r);
}
/* 플레이어 쪽 길 (흐름장) */
function updPF(force){var px=P.x|0,py=P.y|0;if(!force&&px===PFX&&py===PFY&&PFT>0)return;PFX=px;PFY=py;PFT=.35;dijk(PF,[I(px,py)],px-30,py-30,px+30,py+30,80)}
function pfAt(x,y){if(x<PFX-30||x>PFX+30||y<PFY-30||y>PFY+30)return 1e9;return PF[I(x,y)]}
function stepField(F,ex,ey,useP){var tx=ex|0,ty=ey|0,cur=useP?pfAt(tx,ty):F[I(tx,ty)];if(cur>=1e8)return null;var best=cur,bx=-1,by=-1;
  for(var d=0;d<8;d++){var nx=tx+D8[d][0],ny=ty+D8[d][1];if(!inb(nx,ny))continue;var v=useP?pfAt(nx,ny):F[I(nx,ny)];if(v<best-.01){if(d>=4&&(ecost(I(nx,ty))!==1||ecost(I(tx,ny))!==1))continue;best=v;bx=nx;by=ny}}
  return bx<0?null:[bx,by]}
/* 문 · 창문 부수기 */
function hitStruct(k,dmg){var s=st[k];if(bhp[k]>0){bhp[k]=Math.max(0,bhp[k]-dmg);if(bhp[k]===0){hordeInvalidate();toastNear(k,"바리케이드가 부서졌어요!");foleyFracture(k,false)}return}
  shp[k]-=dmg;if(shp[k]<=0){shp[k]=0;if(s===DOOR||s===DOORO){st[k]=DOORB;toastNear(k,"문이 부서졌어요!")}else if(s===WIN){st[k]=WINB;if(fortPiece(k))toastNear(k,"나무벽이 무너졌어요!");else{toastNear(k,"창문이 깨졌어요!")}}else if(s===GATE||s===GATEO){st[k]=GATEB;toast("성문이 부서졌어요! 무리가 성 안으로 들어와요","bad")}foleyFracture(k,s===WIN&&!fortPiece(k));hordeInvalidate()}}
function toastNear(k,m){var x=k%MW,y=(k/MW)|0;if(hyp(x-P.x,y-P.y)<9)toast(m,"bad")}
function bash(e,k){if(bid[k]>=0&&BL[bid[k]].prot)return;e.bt-=e._dt;if(e.bt>0)return;e.bt=1.1+Math.random()*.4;var d=ET[e.t].bash*(nightK()>.5?1.25:1);hitStruct(k,d);e.at=.25;noise(k%MW+.5,((k/MW)|0)+.5,6,e.id);
  var x=k%MW,y=(k/MW)|0,dd=hyp(x-P.x,y-P.y);if(dd<14){sfxAt("bang",x+.5,y+.5,1);if(dd<7&&G.T-(G.ev.bangT||0)>40){G.ev.bangT=G.T;var b=bid[k],pb=bid[I(P.x|0,P.y|0)];toast(b>=0&&b===pb?"검은 무리가 이 집 문을 두드려요!":"쿵! 쿵! 무언가 부수는 소리가 들려요","bad");if(P.sleep)wake("쿵쿵 소리에 잠에서 깼어요!")}}}
function blockAhead(e,dx,dy){var x=(e.x+dx*.6)|0,y=(e.y+dy*.6)|0;if(!inb(x,y))return -1;var k=I(x,y);if(solid(k)&&isDoorish(st[k])){var b=bid[k];if(b>=0&&BL[b].prot)return -1;return k}return -1}
/* 움직임 · 충돌 */
function hitsSolid(x,y,r){var x0=Math.floor(x-r),x1=Math.floor(x+r),y0=Math.floor(y-r),y1=Math.floor(y+r);for(var ty=y0;ty<=y1;ty++)for(var tx=x0;tx<=x1;tx++){if(!solidXY(tx,ty))continue;var cx=clamp(x,tx,tx+1),cy=clamp(y,ty,ty+1),ddx=x-cx,ddy=y-cy;if(ddx*ddx+ddy*ddy<r*r)return true}return false}
function moveC(o,dx,dy,r){if(!dx&&!dy)return 0;var n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.2),mv=0;dx/=n;dy/=n;
  for(var i=0;i<n;i++){if(!hitsSolid(o.x+dx,o.y+dy,r)){o.x+=dx;o.y+=dy;mv+=Math.abs(dx)+Math.abs(dy);continue}
    if(dx&&!hitsSolid(o.x+dx,o.y,r)){o.x+=dx;mv+=Math.abs(dx)}else if(dy&&!hitsSolid(o.x,o.y+dy,r)){o.y+=dy;mv+=Math.abs(dy)}}return mv}
/* 한 마리 갱신 */
// Sight, melee reach, and navigation have different rules. A window admits light, not a blade.
// Distance to first solid tile as a fraction of the segment. A diagonal
// seam between two walls blocks a thrust, an arrow and its preview alike.
function strikeFraction(x0,y0,x1,y1){
  if(!Number.isFinite(x0+y0+x1+y1))return 0;
  var x=Math.floor(x0),y=Math.floor(y0),ex=Math.floor(x1),ey=Math.floor(y1);
  if(x===ex&&y===ey)return 1;
  var dx=x1-x0,dy=y1-y0,h=dx<0?-1:1,v=dy<0?-1:1;
  var ix=dx?1/Math.abs(dx):Infinity,iy=dy?1/Math.abs(dy):Infinity;
  var tx=dx?(h>0?x+1-x0:x0-x)*ix:Infinity;
  var ty=dy?(v>0?y+1-y0:y0-y)*iy:Infinity;
  while(x!==ex||y!==ey){
    var t=Math.min(tx,ty);
    if(Math.abs(tx-ty)<1e-9&&x!==ex&&y!==ey){
      if(solidXY(x+h,y)&&solidXY(x,y+v))return Math.min(t,.999999);
      x+=h;y+=v;tx+=ix;ty+=iy;
    }else if(x!==ex&&(tx<ty||y===ey)){x+=h;tx+=ix}
    else{y+=v;ty+=iy}
    if(solidXY(x,y))return Math.min(t,.999999)
  }
  return 1
}
function clearStrike(x0,y0,x1,y1){
  return strikeFraction(x0,y0,x1,y1)>=1;
}
function faceTo(e,a,dt){if(e.fa===undefined)e.fa=a;e.fa+=angD(a,e.fa)*Math.min(1,dt*7)}
function updE(e,dt,pd){var d=ET[e.t];e._x=e.x;e._y=e.y;e._dt=dt;if(e.woundT>0)e.woundT-=dt;e.ph+=dt*(1.8+Math.min(10,(e.vel||0)*3.9));if(e.fl>0)e.fl-=dt;if(e.at>0)e.at-=dt;if(e.al<1)e.al=Math.min(1,e.al+dt*1.5);
  if(e.shot&&e.at<=0)e.shot=false;
  if(e.nocking&&(!e.wind||e.s!=="chase"||e.scare>0||e.stun>0||e.fall>0||G.over))romanInterrupt(e);
  if(e.kx||e.ky){moveC(e,e.kx*dt,e.ky*dt,d.r);e.kx*=Math.pow(.02,dt);e.ky*=Math.pow(.02,dt);if(Math.abs(e.kx)+Math.abs(e.ky)<.05)e.kx=e.ky=0}
  pd=hyp(P.x-e.x,P.y-e.y);
  if(e.contact&&(!e.wind||e.s!=="chase"||e.stun>0||e.scare>0||e.fall>0||G.over||
      hyp(e.x-e.contact.x,e.y-e.contact.y)>.1)){
    e.contact=null;e.wind=0;e.cd=Math.max(e.cd,.42)
  }
  if(e.s!=="chase"||e.fall>0||e.stun>0||e.scare>0||G.over)e.lunge=e.grab=0;
  if((e.fall>0||e.stun>0)&&e.s==="chase")loseSight(e,dt);
  if(e.fall>0){e.fall-=dt;if(e.fall<=0)e.cd=Math.max(e.cd,.6);return}if(e.stun>0){e.stun-=dt;return}
  if(e.grab>0){contactHold(e,dt,pd);return}
  if(e.scare>0){e.scare-=dt;var ax=e.x-P.x,ay=e.y-P.y,al=hyp(ax,ay)||1;moveC(e,ax/al*d.nspd*dt,ay/al*d.nspd*dt,d.r);if(e.scare<=0&&e.s==="chase"){e.s="wander";e.lost=0}return}
  if(e.cd>0)e.cd-=dt;var nk=nightK(),spd=(d.spd+(d.nspd-d.spd)*nk)*(bloodNight()?1.15:1)*(e.t==="runner"?1.24:1.32),dx=P.x-e.x,dy=P.y-e.y;
  /* 보기 */
  if(e.hear>0)e.hear-=dt;
  if(noticePlayer(e,pd,dt)){
      stealthForget(e);e.aw=1;e.s="chase";e.lost=0;e.tx=P.x;e.ty=P.y;e.seen=1;e.probes=1;hordeAlert(e);if(e.t==="whisper"){
        sfxAt("scream",e.x,e.y,.8);
        FX.push({k:"ring",x:e.x,y:e.y,t:0,max:.75,c:"204,164,255",r:4.5});
      }else if(e.t!=="archer"&&pd<13&&Math.random()<.7)sfxAt("moan",e.x,e.y);
      spotted(pd)
  }
  if(stealthTurn(e,dt))return;
  if(e.raid&&e.s!=="chase"&&!(e.hear>0)&&raidMarch(e,dt))return;
  var mx=0,my=0,sp=0,bk=-1;
  if(e.s==="chase"){
    if(e.t==="archer"&&romanTactics(e,dt,pd,dx,dy))return;
    var inReach=pd<=contactReach(e)&&meleeClear(e.x,e.y,P.x,P.y);
    if(contactMelee(e,dt,dx,dy,pd,inReach,spd))return;
    // Pursuit stops at the last known position when sound and sight are cut off.
    var step=null;
    if(!e.seen){
      if(hyp(e.tx-e.x,e.ty-e.y)<.6){hordeLook(e);return}
      step=hordeRoute(e);
      mx=(step?step[0]+.5:e.tx)-e.x;my=(step?step[1]+.5:e.ty)-e.y;
      if(step&&solid(I(step[0],step[1])))bk=I(step[0],step[1]);
    }
    else if(e.seen&&pd<4.5&&clearStrike(e.x,e.y,P.x,P.y)){mx=dx;my=dy}
    else{
      step=stepField(PF,e.x,e.y,true);
      if(step){
        mx=step[0]+.5-e.x;my=step[1]+.5-e.y;
        var sk=I(step[0],step[1]);
        if(solid(sk)&&isDoorish(st[sk]))bk=sk;
      }else{mx=e.tx-e.x;my=e.ty-e.y}
    }
    sp=spd;
    if(inReach&&pd<d.r+.49)sp=0;
  }
  else if(e.s==="go"){
    e.gt-=dt;mx=e.tx-e.x;my=e.ty-e.y;
    if(hyp(mx,my)<.72||e.gt<=0){hordeLook(e);return}
    var lead=hordeRoute(e);
    if(lead){
      mx=lead[0]+.5-e.x;my=lead[1]+.5-e.y;
      if(solid(I(lead[0],lead[1])))bk=I(lead[0],lead[1]);
    }
    sp=spd*(e.hear>0?.91:.77);
  }
  else if(e.s==="look"){
    e.lt-=dt;e.fa=e.scanA+Math.sin((e.scanT-e.lt)*2.45)*1.35*(e.id%2?1:-1);
    if(e.lt<=0&&!hordeProbe(e)){e.s="wander";e.wt=0}
  }
  else if(e.s==="horde"){var st2=stepField(TF,e.x,e.y,false);if(st2&&TF[I(e.x|0,e.y|0)]>10){mx=st2[0]+.5-e.x;my=st2[1]+.5-e.y;sp=spd*.7;var sk2=I(st2[0],st2[1]);if(solid(sk2)&&isDoorish(st[sk2]))bk=sk2}else{e.s="wander"}}
  else{e.wt-=dt;if(e.wt<=0){e.wt=1.5+Math.random()*3.5;if(Math.random()<.45){e.wx=0;e.wy=0}else{var a=Math.random()*6.28;e.wx=Math.cos(a);e.wy=Math.sin(a);hordeFollow(e)}}mx=e.wx;my=e.wy;sp=spd*.35;if(!e.wx&&!e.wy)e.fa=(e.fa||0)+Math.sin(e.ph*.35+e.id)*dt*.6}
  var ml=hyp(mx,my),ox0=e.x,oy0=e.y;if(e.s==="chase"&&e.seen&&pd<7)faceTo(e,Math.atan2(dy,dx),dt);else if(ml>.01&&sp>0)faceTo(e,Math.atan2(my,mx),dt);
  if(ml>.01&&sp>0){mx/=ml;my/=ml;e.mvx=mx;e.mvy=my;
    if(bk>=0&&hyp(bk%MW+.5-e.x,((bk/MW)|0)+.5-e.y)<1.25){bash(e,bk);return}
    var mv=moveC(e,mx*sp*dt,my*sp*dt,d.r);
    if(mv<sp*dt*.3){e.stk+=dt;var ba=blockAhead(e,mx,my);if(ba>=0&&(e.s==="chase"||e.s==="horde"||e.s==="go")){bash(e,ba);return}if(e.stk>1.2){e.stk=0;if(e.s==="wander"){e.wt=0}else{var a2=Math.random()*6.28;moveC(e,Math.cos(a2)*.3,Math.sin(a2)*.3,d.r)}if(e.s==="go"&&Math.random()<.4)hordeLook(e)}}else e.stk=0}
}
/* 소리 듣기 */
function hearNoise(){
  if(!NZ.length)return;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||e.wind>0||e.stun>0||e.fall>0||e.scare>0||(e.s==="chase"&&e.seen))continue;
    var winner=null,strength=0;
    for(var j=0;j<NZ.length;j++){
      var z=NZ[j],dd=hyp(e.x-z[0],e.y-z[1]);
      if(dd>=z[2]||(z[4]&&z[4]===e.id))continue;
      // Shelter dampens footsteps. Loud tools and alarms remain audible outside.
      if(e.lured&&e.hear>0&&!z.stone&&z[2]<=5)continue;
      if(e.peek&&!z.stone)continue;
      if(z.foot&&e.soundMark>0&&hyp(e.tx-z[0],e.ty-z[1])<2.4)continue;
      if(z[4]&&(!hordeIdle(e)||e.raid||e.reportUntil>G.T))continue;
      var transfer=stealthTrace(e.x,e.y,z[0],z[1],true);
      if(z.foot&&transfer<.9&&z[2]<3)continue;
      var loud=z[2]*transfer-dd;
      if(loud>strength){strength=loud;winner=z}
    }
    if(!winner)continue;
    // Keep one acoustic anchor for a whole cluster. Spread out once they reach it.
    // Don't let a faint footstep instantly erase a louder decoy.
    if(e.s==="go"&&e.hear>0&&!winner.stone&&strength<(e.salience||0)*e.hear*.22)continue;
    var w=winner,target=w.anchor||(w.anchor=hordeAnchor(w[0],w[1]));
    if(!target)continue;
    stealthListen(e,w,target,strength);
  }
  NZ.length=0;
}
/* 서로 밀어내기 */
function separate(){var H={},i,e,k;for(i=0;i<EN.length;i++){e=EN[i];if(e.dead)continue;k=(e.x|0)+(e.y|0)*MW;(H[k]||(H[k]=[])).push(e)}
  for(i=0;i<EN.length;i++){e=EN[i];if(e.dead)continue;var tx=e.x|0,ty=e.y|0,r=ET[e.t].r;for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){var L=H[(tx+ox)+(ty+oy)*MW];if(!L)continue;for(var j=0;j<L.length;j++){var f=L[j];if(f===e||f.id<e.id)continue;var dx=f.x-e.x,dy=f.y-e.y,dd=hyp(dx,dy),m=r+ET[f.t].r;if(dd<.001){dx=.001;dy=0;dd=.001}if(dd<m){var p=(m-dd)*.5;dx/=dd;dy/=dd;moveC(e,-dx*p,-dy*p,r);moveC(f,dx*p,dy*p,ET[f.t].r)}}}}
  if(hiding())return;
  /* 플레이어와 겹치지 않게 */
  for(i=0;i<EN.length;i++){e=EN[i];if(e.dead)continue;var ddx=e.x-P.x,ddy=e.y-P.y,d2=hyp(ddx,ddy),mm=ET[e.t].r+.26;if(d2<mm&&d2>.001){moveC(e,ddx/d2*(mm-d2),ddy/d2*(mm-d2),ET[e.t].r)}}}
function updEnemies(dt){if(PFT>0)PFT-=dt;var chasing=false;
  listenTick(dt);
  for(var i=0;i<EN.length;i++){var e=EN[i];if(e.dead){
      e.dt=(e.dt||0)+dt;
      var pose=gaitBook.get(e);if(pose)pose.down=Math.min(1,pose.down+dt*4.1);
      continue
    }var pd=hyp(e.x-P.x,e.y-P.y);if(e.s==="chase"&&pd<34)chasing=true;
    if(pd>30&&e.s!=="horde"&&e.s!=="go"){e.acc=(e.acc||0)+dt;if(e.acc<.5)continue;var adt=e.acc;e.acc=0;if(e.s==="chase"){e.s="go";e.gt=6}updE(e,Math.min(adt,.5),pd)}else{updE(e,dt,pd);var mvd=hyp(e.x-e._x,e.y-e._y)/Math.max(.001,dt);e.vel=(e.vel||0)*.82+Math.min(6,mvd)*.18;
      if(pd<24&&(e.t!=="archer"||fpActive()||listenState.left>0)){
        walkCycle(e,gaitFor(e),e.t,e.x-e._x,e.y-e._y,dt,true)
      }
    }
  }
  enemySounds(dt);
  if(chasing)updPF(false);hearNoise();separate();
  for(i=EN.length-1;i>=0;i--)if(EN[i].dead&&EN[i].dt>1.1)EN.splice(i,1)}
/* 플레이어가 맞음 */
function hurtP(e,hold,arrow,clasp){
  if(G.over||P.guardT>0||hiding())return;
  var d=ET[e.t],dm=d.dmg*(1+.04*Math.min(day()-1,20))*(nightK()>.5?1.12:1)*(hold?1.25:1);if(G.mode==="d7")dm*=.85;
  var from=arrow?Math.atan2(-arrow.vy,-arrow.vx):Math.atan2(e.y-P.y,e.x-P.x);
  var front=!hold&&P.eq.off&&P.eq.off.id==="shield"&&Math.abs(angD(P.fa,from))<=1.12;
  if(front){
    var cost=e.t==="brute"?14:7;
    if(fightFocused()&&P.sta>=cost){
      P.sta-=cost;P.effortT=.46;
      if(!arrow){e.kx=(e.x-P.x)*2;e.ky=(e.y-P.y)*2}
      sfx("block");contactImpact(0,from,"방어",true);return
    }
    dm*=1-IT.shield.blk
  }
  if(clasp&&!hold&&!arrow){
    if(P.grabT>0)return;
    e.grab=P.grabT=1.55;e.cd=1;goodsClear();
    if(P.act)cancelAct();
    sfx("grab");return
  }
  goodsClear();if(PANEL==="bag")closePanel();dm*=(talent("fight",0)?.88:1)*(1-defK())*(challenge()==="story"?.64:challenge()==="hard"?1.15:1);P.hp-=dm;P.hurtT=.4;P.guardT=.36;
  contactImpact(Math.round(dm),from,(front?"방패 ":hold?"붙잡힘 ":arrow?"화살 ":"")+"−");
  P.fear=Math.min(100,P.fear+(hold?8:6));SHK=Math.max(SHK,e.t==="brute"?1.3:.86);sfx("hurt");
  try{if(navigator.vibrate)navigator.vibrate(40)}catch(x){}
  medHurt(e,dm,hold);
  if(P.act)cancelAct("공격을 받아 멈췄어요");if(P.sleep)wake("검은 무리의 공격에 잠에서 깼어요!");
  if(P.hp<=0)die(d.n)}
/* 플레이어 공격 */
// A press during recovery can buffer one next swing. Holding the button uses the same chain.
function attack(tx,ty,stomp,bufferedAngle){
  if(hiding())return;
  if(G.over||P.sleep||PANEL)return;
  // A tap, held attack, directed click or queued input all use the same rule.
  if(!armedForStrike())return shove(tx,ty);
  hand.push=null;
  if(P.atkT>0){
    if(P.atkT<=.16){
      // Preserve a bearing rather than a point: a step while recovering must
      // not flip the queued attack back towards where the character was.
      var locked=tx!=null?Math.atan2(ty-P.y,tx-P.x):fightFocused()?fightDirection():null;
      P.queueStrike={x:tx,y:ty,it:P.eq.main,stomp:stomp,angle:locked};
    }
    return;
  }
  var w=weapon(),it=P.eq.main,id=it.id,ranged=!!w.rngd,focused=fightFocused();
  if(w.faith&&skill("faith")<3){toast("성령의 검은 믿음 3단계부터 들 수 있어요","bad");return}
  var guided=focused||fpActive()||bufferedAngle!=null||tx!=null;
  var aim=bufferedAngle!=null?bufferedAngle:tx!=null?Math.atan2(ty-P.y,tx-P.x):focused?fightDirection():P.fa;
  var target=stomp||fightTarget(w,aim,tx,ty,guided,false);
  if(stomp&&!canFinish(stomp,aim,.65))return;
  var down=canFinish(target,aim,guided?.65:1.08);
  // The close finisher also works while carrying a bow, even with an empty quiver.
  if(ranged&&!down&&cnt(w.ammo)<1){
    if(!P.dryT){toast(w.ammo==="stone"?"매끄러운 돌이 없어요":"화살이 없어요","bad");sfx("nope");P.dryT=1.6}
    P.atkT=.25;return;
  }
  if(P.act)cancelAct();
  // The weapon follows the player's bearing. A quick, unaimed swing gets
  // only a slight correction within its own attack arc.
  if(!fpActive()&&target&&(down||!guided)){
    var offset=angD(Math.atan2(target.y-P.y,target.x-P.x),aim);
    aim+=down?offset:clamp(offset,-.14,.14);
  }
  P.fa=aim;
  var fresh=P.chainT>0&&P.chainId===id&&!ranged,move=MOVES[id]||MOVES.fist;
  P.combo=down?3:ranged?0:fresh&&P.combo<3?P.combo+1:1;
  var heavy=P.combo===3,tired=P.sta<6||P.ene<12||P.stumbleT>.1,steady=fightSteady();
  var trained=(id==="staff"||id==="sling")&&profession("shepherd");
  P.chainId=id;P.chainT=0;P.queueStrike=null;
  var cd=down?.54:w.cd*(ranged?.84:heavy?1.04:move[3]);
  P.atkT=Math.max(.26,cd)*(tired?1.32:1)*(trained&&!down?.93:1);
  P.atkT*=medSwing();
  fpBeat=null;P.swDur=P.swing=Math.min(P.atkT*.96,ranged&&!down?.42:.68);P.swA=0;
  P.sta=Math.max(0,P.sta-(down?8:ranged?4.5:move[4]+(heavy?3:0))*(trained?.8:1));
  P.effortT=down?.34:heavy?.31:.19;
  P.sprinting=false;P.fastT=0;
  var counter=P.riposteT>0&&!down&&!ranged,braced=focused&&FOCUS.hold>=.78&&P.mv<.4&&!tired;
  P.riposteT=0;if(!ranged)FOCUS.hold=0;
  if(ranged&&!down){
    take(w.ammo,1);
    var speed=(id==="sling"?17:22)*(1+steady*.12);
    aim=volleyBearing(target,aim,guided,tx,speed,steady);
    var precise=focused&&steady>=.92&&FOCUS.hold>=.78;
    var spread=precise?0:volleySpread(steady,trained);
    if(spread)aim+=spread*(Math.random()-Math.random());
    FX.push({k:"pj",originX:P.x,originY:P.y,x:P.x,y:P.y,vx:Math.cos(aim)*speed,vy:Math.sin(aim)*speed,t:0,max:w.rng/speed,
      am:w.ammo,dmg:w.dmg*(1+.06*skill("fight"))*(P.buf.str>G.T?1.5:1),stun:w.stun,
      precision:precise,steady:steady});
    FOCUS.hold=0;
    sfx(w.ammo==="stone"?"sling":"bow");noise(P.x,P.y,3);return;
  }
  var wind=heavy?.39:move[6]==="thrust"?.21:move[6]==="smash"?.33:.28;
  P.contactFrame=wind;P.missCue=null;
  P.strike={it:it,w:w,delay:Math.min(.27,P.swDur*wind),aim:aim,target:target,counter:counter,braced:braced,
    ambush:P.sneak&&target&&target.s!=="chase"&&Math.abs(angD(target.fa||0,Math.atan2(P.y-target.y,P.x-target.x)))>1.95,
    drive:clamp(((P.kvx||0)*Math.cos(aim)+(P.kvy||0)*Math.sin(aim))/4,-1,1),
    heavy:heavy,tired:tired,down:down,move:move};
  sfx("swing",down?.65:heavy?1.25:move[6]==="thrust"?.54:.77);
}
function resolveStrike(s){
  if(!armedForStrike()||P.eq.main!==s.it||P.sleep||G.over)return;
  var t=s.target,w=s.w,heavy=s.heavy,move=s.move,reach=s.down?finishReach:meleeReach(w,heavy);
  // The bearing is committed through contact. A target can step clear,
  // and another moving into the arc can intercept the blow.
  var half=move[0]+(heavy&&move[6]!=="thrust"?.27:0),hit=0,quiet=true,targets=[];
  var base=w.dmg*(1+.075*skill("fight"))*(P.fear>75?.72:P.fear>45?.9:1)*(s.tired?.76:1)*(P.buf.str>G.T?1.5:1);
  // An unhurried attack or timely response is stronger than swinging in retreat.
  if(!s.down)base*=1+(s.counter?.42:0)+(s.braced?.15:0)+s.drive*.12;
  var id=s.it.id;
  if(s.down){
    if(canFinish(t,s.aim,.65)){
      targets.push({e:t,score:0});
      FX.push({k:"ring",x:t.x,y:t.y,t:0,max:.24,c:"246,209,144",r:.68});
    }
  }else{
    combatArc(s.aim,half,reach,id,P.combo);
    for(var i=0;i<EN.length;i++){
      var e=EN[i];if(e.dead)continue;
      var dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy),angle=Math.abs(angD(Math.atan2(dy,dx),s.aim));
      if(d>reach+ET[e.t].r||angle>half||!meleeClear(P.x,P.y,e.x,e.y))continue;
      if(e.fall>0)continue; // A standing sweep passes over a prone body.
      targets.push({e:e,score:e===t?-1:d+angle*.45});
    }
    targets.sort(function(a,b){return a.score-b.score});
  }
  var limit=s.down||s.tired?1:move[heavy?2:1];
  for(var j=0;j<targets.length&&j<limit;j++){
    var foe=targets[j].e;
    var sneak=P.sneak&&foe.s!=="chase"&&!s.down&&
      (foe===t&&s.ambush||Math.abs(angD(foe.fa||0,Math.atan2(P.y-foe.y,P.x-foe.x)))>1.95);
    var mult=sneak?4.5:heavy?2.14:P.combo===2?1.26:1.1;
    var damage=s.down?Math.max(s.tired?19:32,Math.round((w.rngd?0:base)*2.7)):
      Math.max(1,Math.round(base*mult*Math.pow(move[5],j)));
    var kb=s.down?.14:w.kb*(s.counter?1.32:s.braced?1.09:1)*(heavy?1.46:id==="staff"?.58:.32);
    // A planted blow catches an approaching foe on the outer third of
    // the weapon. A pole pressed against the chest instead makes space.
    var gap=hyp(foe.x-P.x,foe.y-P.y)-ET[foe.t].r;
    var sweet=s.braced&&!s.down&&gap>=w.rng*.64&&gap<=reach;
    if(!s.down&&w.rng>=1.5&&gap<.38&&!sneak&&!s.counter){
      damage=Math.max(1,Math.round(damage*.72));kb=Math.max(kb,.86);
    }
    if(sweet){damage=Math.round(damage*1.13);kb*=1.4}
    var crush=(id==="hammer"||id==="axe"||s.counter||sweet)&&foe.t==="brute"&&foe.wind>0;
    hitE(foe,damage,kb,heavy||sneak||crush||s.counter,sneak?"sneak":s.down?"down":crush?"break":s.counter?"parry":heavy?"finish":id,s.aim,move[6]);
    if(sweet&&!foe.dead&&foe.t!=="brute")foe.stun=Math.max(foe.stun,.39);
    if(!sneak)quiet=false;
    hit++;
  }
  if(hit){
    // Briefly hold the contact pose. Input, damage timers and enemies keep advancing.
    P.impactT=heavy?.054:move[6]==="smash"?.04:.026;
    fpStrikeBeat(targets[0].e,s.down?"down":id,heavy?1.65:move[6]==="smash"?1.25:.79,false);
    P.chainT=s.down?0:P.atkT+.46;
    addXP("fight",hit*1.2);
    if(s.it&&!s.down&&w.dur&&--s.it.c<=0){
      toast(w.n+"이(가) 부서졌어요!","bad");sfx("crack");rmInst(s.it);
    }
    if(s.down){part(t.x,t.y,"#edc89f",4,1.8);sfx("step",.8)}
  }
  if(!hit)handMiss(s.aim,half,reach,s.down);
  var loud=quiet?1.6:id==="ehud"?3:heavy?8:5;
  noise(P.x,P.y,hit?loud:P.sneak?1.2:2.4);
}
function angD(a,b){var d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
function hitE(e,dm,kb,crit,kind,angle,stroke){
  if(e.dead)return;
  var d=ET[e.t],big=e.t==="brute",dx=e.x-P.x,dy=e.y-P.y,dd=hyp(dx,dy)||1;
  var force=kb*(big?.42:1)*3.45;
  e.grab=0;e.lunge=0;e.hp-=dm;e.fl=.16;stealthForget(e);e.s="chase";e.lost=0;e.seen=1;e.tx=P.x;e.ty=P.y;
  // Direct thrust, short hammer impact, or a sweeping force to the weapon side.
  var off=stroke==="cut"?(P.combo===2?-.20:.20):0;
  var hitAngle=angle==null?Math.atan2(dy,dx):angle+clamp(angD(Math.atan2(dy,dx),angle),-.9,.9)*.61+off;
  e.kx=Math.cos(hitAngle)*force;e.ky=Math.sin(hitAngle)*force;
  if(!big||crit||kind==="stone"){
    e.wind=0;
    if(e.fall>0)e.fall=Math.max(e.fall,.6);
    else if(crit&&!big)e.fall=1.7;
    else e.stun=Math.max(e.stun,big?.16:.22);
  }
  e.hitKind=kind||"light";e.woundT=2.3;
  sfx(crit?"crit":"hit");
  combatImpact(e,Math.round(dm),e.hitKind,crit);
  SHK=Math.max(SHK,crit?.66:.24);
  if(e.hp<=0){
    e.dead=1;e.dt=0;e.wind=0;G.stats.kills++;addXP("fight",2);
    sfx("poof");part(e.x,e.y,"#ffe9ae",8,2);
    if(e.t==="archer")romanDrops(e);
    if(big)toast("거인 악귀를 물리쳤어요!","good");
  }
}
function toastQ(){}
// A timed shove stops an incoming swing. Only threats in front are displaced.
function shove(tx,ty,press,queued){
  if(hiding())return;
  if(G.over||P.sleep||PANEL)return;
  var armed=armedForStrike();
  if(!armed&&P.shoveCd>0&&(!press||P.shoveCd>.11))return;
  var shield=P.eq.off&&P.eq.off.id==="shield",focused=fightFocused();
  if(queued)focused=queued.focused;
  var face=queued?queued.angle:tx!=null&&ty!=null?Math.atan2(ty-P.y,tx-P.x):focused?fightDirection():P.fa;
  var near=fightTarget(weapon(),face,tx,ty,focused,true);
  if(armed&&!queued&&!near&&!P.grabT){
    var down=groundedFoe(face,focused);
    if(down){attack(down.x,down.y,down);return}
  }
  if(P.shoveCd>0){
    if(press&&P.shoveCd<=.11&&!P.act&&!(P.hurtT>0)){
      hand.push={angle:face,focused:focused,it:P.eq.main,off:P.eq.off};
      P.queueStrike=null
    }
    return
  }
  hand.push=null;
  if(P.sta<6&&!P.grabT){
    if(!(P.shoveWarn>0))toast("숨을 조금 돌린 뒤 밀치세요","bad");
    P.shoveWarn=.6;P.atkT=Math.max(P.atkT,.15);return;
  }
  if(!armed){P.combo=0;P.chainT=0;P.chainId=null}
  if(P.act)cancelAct();
  P.fa=face;
  if(!fpActive()&&near&&!focused&&tx==null){
    var difference=angD(Math.atan2(near.y-P.y,near.x-P.x),face);
    P.fa+=clamp(difference,-.10,.10);
  }
  P.shoveCd=shield?.62:.73;P.shoveT=.35;P.sta=Math.max(0,P.sta-(shield?8:11)*(talent("fight",1)?.7:1));
  P.effortT=.37;P.sprinting=false;P.fastT=0;
  P.strike=null;P.swing=0;P.queueStrike=null;P.atkT=Math.max(.15,Math.min(P.atkT,.24));
  FOCUS.hold=0;sfx("shove");noise(P.x,P.y,3);
  var arc=swingHalf(true),foes=[];P.missCue=null;
  combatArc(P.fa,arc,pushReach,"push",0);
  EN.forEach(function(e){
    if(e.dead||e.fall>0)return;
    var dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy)||.001;
    if(d>pushReach+ET[e.t].r||!meleeClear(P.x,P.y,e.x,e.y))return;
    if(Math.abs(angD(Math.atan2(dy,dx),P.fa))>arc&&!e.grab)return;
    foes.push({e:e,d:d,score:e===near?-10:d-(e.grab>0?5:e.wind>0?2:0)});
  });
  foes.sort(function(a,b){return a.score-b.score});
  var max=(shield?3:2)+(challenge()==="story"?1:0),parry=false;
  for(var i=0;i<Math.min(max,foes.length);i++){
    var e=foes[i].e,big=e.t==="brute",timed=e.wind>0||e.grab>0,topple=!big&&(timed||e===near);
    e.grab=e.wind=e.lunge=0;e.cd=Math.max(e.cd,.85);
    var k=(big?1.6:topple?1.42:4.35)/foes[i].d;
    e.kx=(e.x-P.x)*k;e.ky=(e.y-P.y)*k;
    if(topple)e.fall=timed?2.55:1.9;
    else e.stun=Math.max(e.stun,timed?.95:big?.31:.62);
    if(timed){parry=true;P.riposteT=.85;sfx("block");combatImpact(e,0,"parry",true)}
    else sfxAt("hit",e.x,e.y,.56);
  }
  P.grabT=0;
  for(i=0;i<EN.length;i++)if(!EN[i].dead&&EN[i].grab>P.grabT)P.grabT=EN[i].grab;
  if(foes.length){
    fpStrikeBeat(foes[0].e,shield?"shield":"push",parry?1.32:shield?1.17:.91,true);
    addXP("fight",parry?1.1:.6);SHK=Math.max(SHK,.38)
  }
  else handMiss(P.fa,arc,pushReach,false)
}
/* 들켰을 때 */
function spotted(pd){if(G.T-(G.ev.spotT||-99)>40&&pd<11){sfx("sting");P.fear=Math.min(100,P.fear+5);if(Math.random()<.5)say(["들켰다…!","저기 온다!","오지 마!"][Math.floor(Math.random()*3)])}G.ev.spotT=G.T}
/* 가까운 무리의 발소리 · 신음 */
var ESNT=0,EMNT=2;
function enemySounds(dt){ESNT-=dt;EMNT-=dt;if(ESNT>0&&EMNT>0)return;var best=null,bd=8;
  var seat=hideObject(),earX=seat?seat.x+.5:P.x,earY=seat?seat.y+.5:P.y;
  for(var i=0;i<EN.length;i++){var e=EN[i];if(e.dead)continue;var d=hyp(e.x-earX,e.y-earY);if(d<bd&&(e.vel||0)>.15){bd=d;best=e}}
  if(ESNT<=0){ESNT=.42+Math.random()*.2;if(hiding())nookListen(listenState.left>0?null:best,bd);else if(best&&listenState.left<=0)foleyPursuer(best,bd)}
  if(EMNT<=0){EMNT=3+Math.random()*5*(1-nightK()*.6);var m=null,md=14;for(i=0;i<EN.length;i++){e=EN[i];if(e.dead||e.t==="archer")continue;d=hyp(e.x-P.x,e.y-P.y);if(d<md&&Math.random()<.5){md=d;m=e}}if(m)sfxAt("moan",m.x,m.y,Math.max(.15,1-md/14)*.8)}}
function visE(e){
  var k=I(e.x|0,e.y|0);
  if(VIS[k]===VST)return true;
  // Feet can be in the open when the centre of the tile is behind a jamb.
  return !!(P&&!P.sleep&&!e.dead&&(e.contact||e.grab>0)&&hyp(e.x-P.x,e.y-P.y)<1.55&&
    meleeClear(e.x,e.y,P.x,P.y))
}

/* ---------- 플레이어 갱신 ---------- */
var IN={jx:0,jy:0,kx:0,ky:0},VIS=new Uint32Array(NT),VST=1,WCACHE=0,WCT=0;
function say(t){P.bub={t:2.6,txt:t}}
// Only steer deliberate footfalls. The original collider still resolves combat,
// momentum and routed movement. Aim just inside an opening, never at its centre.
function guideStep(dx,dy,r){
  var vertical=Math.abs(dy)>Math.abs(dx),major=vertical?dy:dx,minor=vertical?dx:dy;
  var speed=hyp(dx,dy);
  if(speed<.00001)return;
  var a=vertical?P.y:P.x,b=vertical?P.x:P.y,sign=Math.sign(major);
  if(Math.abs(minor)>.58*Math.abs(major)){
    // The four screen axes run diagonally across the tile grid. Inside an
    // open door put the blocked part of that step along the clear axis.
    if(doorSlide(dx,dy,r,speed,false)||doorSlide(dx,dy,r,speed,true))return;
    var x=P.x|0,y=P.y|0,k=I(x,y);
    if(isDoorish(st[k])&&!solid(k)&&hitsSolid(P.x+dx,P.y+dy,r)){
      if(solidXY(x-1,y)&&solidXY(x+1,y)&&moveC(P,0,Math.sign(dy)*speed,r))return;
      if(solidXY(x,y-1)&&solidXY(x,y+1)&&moveC(P,Math.sign(dx)*speed,0,r))return
    }
    moveC(P,dx,dy,r);return
  }
  var row=Math.floor(a+sign*(r+.40)),col=Math.floor(b),edge=sign>0?row:row+1;
  var run=Math.max(0,(edge-a)*sign-r),slope=minor/Math.abs(major);
  var side=b-col<.5?-1:1;
  if(vertical?solidXY(col,row):solidXY(row,col)){
    // Only catch a near miss. A head-on impact still stops a sprint.
    if(Math.abs(b-col-.5)<.33||side*slope<-.05||
       (vertical?solidXY(col+side,row):solidXY(row,col+side))){
      moveC(P,dx,dy,r);return
    }
    col+=side;side=-side
  }else if(!(vertical?solidXY(col+side,row):solidXY(row,col+side))){
    moveC(P,dx,dy,r);return
  }
  var limit=col+.5+side*(.5-r-.008),delta=limit-b;
  if(side*(slope*Math.max(run,Math.abs(major))-delta)<=0){
    moveC(P,dx,dy,r);return
  }
  // Spend part of the same step on shoulder clearance. Never add speed.
  var drift=delta*Math.min(1,speed/(hyp(delta,run)||1));
  drift=clamp(drift,-.84*speed,.84*speed);
  var forward=sign*Math.sqrt(Math.max(0,speed*speed-drift*drift));
  if(!moveC(P,vertical?drift:forward,vertical?forward:drift,r))moveC(P,dx,dy,r)
}
function guidedStride(dx,dy){
  var x=P.x,y=P.y,n=Math.max(1,Math.ceil(hyp(dx,dy)/.10));
  for(var j=0;j<n;j++)guideStep(dx/n,dy/n,.238);
  return hyp(P.x-x,P.y-y)
}
// Slide along solid edges. Nudge around the corner of a one-tile entrance if within shoulder width.
function stride(dx,dy){
  var r=.238,x=P.x,y=P.y;
  if(moveC(P,dx,dy,r)<.001){
    var vertical=Math.abs(dy)>Math.abs(dx),major=vertical?dy:dx,minor=vertical?dx:dy;
    var u=vertical?x:y,v=vertical?y:x;
    var edge=Math.floor(v+Math.sign(major)*(r+.13)),across=Math.floor(u);
    var side=u-across>.5?1:-1,perp=across+side;
    // When the centre has already crossed, guide the trailing shoulder through as well.
    if(!(vertical?solidXY(across,edge):solidXY(edge,across))){side=-side;perp=across}
    if(Math.abs(u-across-.5)>.2&&minor*side>=-.01&&
       !(vertical?solidXY(perp,edge):solidXY(edge,perp))){
      var correction=side*Math.min(.096,Math.abs(major));
      moveC(P,vertical?correction:0,vertical?0:correction,r);
    }
  }
  return hyp(P.x-x,P.y-y);
}
function updPlayer(dt,gm){
  if(fpActive())fpStep(dt);
  fightTick(dt);
  footworkTick(dt);if(P.shoveWarn>0)P.shoveWarn-=dt;
  if(P.guardT>0)P.guardT-=dt;
  updFX(dt);
  if(P.atkT>0)P.atkT-=dt;
  if(P.shoveCd>0)P.shoveCd-=dt;
  if(fpBeat){fpBeat.age+=dt;if(fpBeat.owner!==P||fpBeat.age>.27&&!(P.swing>0))fpBeat=null}
  if(P.shoveT>0)P.shoveT-=dt;
  if(P.chainT>0)P.chainT-=dt;
  if(P.dryT)P.dryT=Math.max(0,P.dryT-dt);
  if(P.swing>0){P.swing-=dt;P.swA+=dt*(P.impactT>0?.33:1)}
  if(P.strike){
    var wind=P.strike;
    if(P.eq.main!==wind.it||P.sleep||P.act){P.strike=null;P.swing=0}
    else{
      // A planted reach extends the weapon. Neither target selection nor
      // a buffered follow-up is allowed to move the survivor's feet.
      wind.delay-=dt;
      if(wind.delay<=0){P.strike=null;resolveStrike(wind)}
    }
  }
  pushTick();
  if(P.queueStrike&&P.atkT<=0){
    var q=P.queueStrike;P.queueStrike=null;
    if(!P.act&&!P.sleep&&!PANEL&&q.it===P.eq.main)attack(q.x,q.y,q.stomp,q.angle);
  }
  var gb=0,gn=0;
  for(var gi=0;gi<EN.length;gi++){
    var ge=EN[gi];
    if(!ge.dead&&ge.fall>0&&ge.fall<.18&&ge.t!=="brute"&&!P.sleep&&!hiding()&&
      hyp(ge.x-P.x,ge.y-P.y)<.79&&meleeClear(P.x,P.y,ge.x,ge.y))ge.fall=.18;
    if(!ge.dead&&ge.grab>0){gb=Math.max(gb,ge.grab);gn++}
  }
  P.grabT=gb;
  if(P.hurtT>0)P.hurtT-=dt;
  if(P.bub){P.bub.t-=dt;if(P.bub.t<=0)P.bub=null}
  WCT-=dt;if(WCT<=0){WCT=.4;WCACHE=invW()}
  footwork(dt,gn);
  if(P.nzBT>0)P.nzBT-=dt;
  if(!P.running&&!P.strike&&!(P.effortT>0))P.sta=Math.min(100,P.sta+dt*15*climateRest()*(talent("travel",1)?1.22:1)*(P.mv>.2?.82:1)*(P.eq.belt?1+IT.belt.sr:1)*(P.fear>75?.64:1)*(P.ene<20?.7:1));
  /* 등불 */
  var o=P.eq.off;if(o&&P.lampOn&&IT[o.id].burn){o.c-=gm/IT[o.id].burn*100*(o.id==="torch"&&skyId()==="sWind"&&skyOutside()?2:1);if(o.c<=0){o.c=0;P.lampOn=false;if(o.id==="torch"){rmInst(o);toast("횃불이 다 타 버렸어요","bad")}else toast("등불의 기름이 떨어졌어요 · 🧴 감람유로 채워요","bad");say("앗, 불이 꺼졌어…")}}
  /* 두려움 */
  var fg=0,nk=nightK(),inside=bid[I(P.x|0,P.y|0)]>=0;
  for(var i=0;i<EN.length;i++){var e=EN[i];if(e.dead)continue;var dd=hyp(e.x-P.x,e.y-P.y);if(dd<7&&visE(e))fg+=e.s==="chase"?1.7:.9;if(ET[e.t].fear&&dd<4.5)fg+=ET[e.t].fear}
  fg=Math.min(fg,9);if(nk>.6&&!inside&&!lightR()&&!nearFire(P.x,P.y))fg+=.45;
  fg*=(talent("faith",0)?.75:1)*(trait("brave")?.55:1)*(1-.09*skill("faith"))*(fullArmor()?.5:1);
  if(fg>0&&!P.sleep)P.fear=Math.min(100,P.fear+fg*dt);else P.fear=Math.max(0,P.fear-dt*((inside||nk<.4)?1.1:.45)*(P.sleep?3:1));
  /* 시간 걸리는 행동 */
  if(P.act){var a=P.act;a.t+=dt;if(a.nz){a.nt=(a.nt||0)-dt;if(a.nt<=0){a.nt=1;noise(P.x,P.y,a.nz)}}if(a.snd){a.st2=(a.st2||0)-dt;if(a.st2<=0){a.st2=a.si||.6;if(a.snd==="search")foleySearch(a);else sfx(a.snd)}}if(a.t>=a.d){P.act=null;try{a.fn()}catch(er){window.__svErr=String(er&&er.stack||er)}}}
}
function needs(dts,gm){var sl=P.sleep,rn=P.running;
  P.hun=Math.max(0,P.hun-gm*provisionPressure()*((trait("strong")?125:100)/2160)*(sl?.5:1)*(rn?1.35:1));P.thi=Math.max(0,P.thi-gm*(talent("fora",0)?.82:1)*((trait("swift")?125:100)/1440)*(sl?.5:1)*(rn?1.6:1));
  if(sl)P.ene=Math.min(100,P.ene+gm*100/400);else P.ene=Math.max(0,P.ene-gm*(talent("faith",1)?.82:1)*(100/1900)*(rn?1.4:1));
  if(P.hun<=0){P.hp-=gm*.12;if(P.hp<=0)return die("굶주림")}if(P.thi<=0){P.hp-=gm*.2;if(P.hp<=0)return die("목마름")}
  if(medTick(dts,gm))return;
  if(P.hun>35&&P.thi>35&&!P.bleed&&P.hp<100)P.hp=Math.min(100,P.hp+gm*(sl?.2:.045)*(skill("faith")>=5?1.6:1)*(fullArmor()?1.6:1))}
/* 보이는 곳 계산 */
function wxK(){
  if(inCave())return "";
  var w=skyWeather();return w==null?(G&&G.wx?G.wx.k:""):w
}
function computeVis(){visionCast()}
function nearFire(x,y){for(var i=0;i<OB.length;i++){var o=OB[i];if(o.t==="campfire"&&o.fuel>0&&hyp(o.x+.5-x,o.y+.5-y)<6)return true}return false}
/* 시간 걸리는 행동 */
function startAct(lb,d,fn,opt){if(P.act)return false;P.act={lb:lb,t:0,d:d,fn:fn};
  if(opt)for(var q in opt)P.act[q]=opt[q];
  if(talent("search",0)&&/살피는 중|뒤지는 중|챙기기|내려놓기|챙기는 중/.test(lb))P.act.d*=.75;
  if(talent("carp",1)&&P.act.nz&&(/벽|철거|수리|바리케이드|보관함|침상|쪽문/.test(lb)||P.act.snd==="nail"))P.act.nz*=.65;
  return true}
function cancelAct(m){if(!P.act)return;P.act=null;if(m)toast(m)}
/* 상호작용 찾기 */
var CTX=[null,null],CTT=0;
function cdOk(key){return !(FG[key]>G.T)}
function findCtx(chosen){if(chosen==null)chosen=handFocus();var C=[],px=P.x,py=P.y,fx=Math.cos(P.fa),fy=Math.sin(P.fa),i;
  if(hiding()||P.sleep||G.over){nearActions=[];CTX=[null,null];return}
  for(i=0;i<GI.length;i++){var g=GI[i],dd=hyp(g.x-px,g.y-py);if(dd<1.05&&lootReach(g.x,g.y,1.05))C.push({sc:dd*.7-.3,a:[{lb:"줍기 · "+IT[g.it.id].n+((g.it.n||1)>1?" ×"+g.it.n:""),ic:IT[g.it.id].ic,fn:pickupF(g)}]})}
  var ptx=px|0,pty=py|0,myB=bid[I(ptx,pty)];
  for(var oy=-2;oy<=2;oy++)for(var ox=-2;ox<=2;ox++){var tx=ptx+ox,ty=pty+oy;if(!inb(tx,ty))continue;var k=I(tx,ty),cx=tx+.5-px,cy=ty+.5-py,d=hyp(cx,cy);if(d>1.75)continue;
    var dot=d>.01?(cx*fx+cy*fy)/d:1,sc=fpActive()?d+(1-dot)*2:d-dot*.45;var s=st[k],A=[];if(d>.3&&!los(px,py,tx+.5,ty+.5))continue;
    if(s===DOOR||s===DOORO||s===GATE||s===GATEO||s===DOORB||s===GATEB||s===WIN||s===WINB){
      if((s===DOOR||s===GATE)&&OPT.path!==0&&discoveryGuided()&&journeyPath().slice(0,2).some(function(p){return I(p.x|0,p.y|0)===k}))sc=-.6;
      var gate=s===GATE||s===GATEO||s===GATEB,win=s===WIN||s===WINB,lv=barLv(k);
      if(lv>0){if(hasTool("hammer"))A.push({lb:"바리케이드 뜯기",ic:"🔨",fn:unbarF(k)});else A.push({lb:"바리케이드 "+lv+"단 (뜯으려면 망치)",ic:"🪵",fn:null})}
      else if(s===DOOR&&lck[k]){A.push({lb:"잠긴 문 · 따기"+(hasTool("axe")||hasTool("hammer")?"":" (도끼·망치)"),ic:"🔒",fn:hasTool("axe")||hasTool("hammer")?pryF(k):needF("도끼나 망치가 있으면 조용히 딸 수 있어요")});A.push({lb:"문 부수기 (시끄러움)",ic:"💥",fn:breakF(k)})}
      else if(s===DOOR||s===GATE)A.push({lb:gate?"성문 열기":"문 열기",ic:gate?"🏯":"🚪",fn:doorF(k)});
      else if(s===DOORO||s===GATEO)A.push({lb:gate?"성문 닫기":"문 닫기",ic:gate?"🏯":"🚪",fn:doorF(k)});
      if(s!==DOORO&&s!==GATEO&&lv<3&&hasTool("hammer")){var ok=cnt("plank")>=1&&cnt("nails")>=2;A.push({lb:ok?"바리케이드 치기":"바리케이드 (판자·못 부족)",ic:"🪵",fn:ok?barF(k):needF("판자 1장과 못 2개가 필요해요 · 목공소를 찾아보세요")})}
      if(win&&cnt("cord")>0&&bid[k]>=0&&!BL[bid[k]].prot&&myB===bid[k])A.unshift({lb:"라합의 붉은 줄 매달기",ic:"🧶",fn:cordF(k)});
      if(win&&bid[k]>=0&&BL[bid[k]].prot&&!A.length)A.push({lb:"붉은 줄이 매달린 집",ic:"🧶",fn:null})}
    else if(s===FURN&&oid[k]>=0){var o=OB[oid[k]],od=OT[o.t];
      if(o.t==="bed")A.push({lb:"잠자기",ic:"🛏️",fn:sleepF(o)});
      if(od.inv)offerGoods(o,A);
      if(o.t==="bed"||o.t==="shelf"){
        offerHide(o,A);
        if(A[0]&&A[0].hide&&chronicleIs("search"))sc-=1.6
      }
      if(o.t==="oven"||o.t==="campfire")A.unshift({lb:"요리하기",ic:"🍳",fn:function(){openCraft("cook")}});
      if(o.t==="campfire")A.push({lb:"장작 넣기 (통나무·막대기)",ic:"🪵",fn:fuelF(o)});
      if(o.t==="mill")A.push({lb:"맷돌 갈기",ic:"⚙️",fn:function(){openCraft("mill")}});
      if(o.t==="well"){if(o.dry)A.push({lb:"말라 버린 우물",ic:"🪣",fn:null});else A.push({lb:wellPoisoned()?"독이 든 우물 · 물만 긷기":"물 마시기 · 긷기",ic:"🪣",fn:drinkF(true,o)})}
      if(o.t==="barrel")A.push({lb:rainLabel(o),ic:o.basket?"🧺":"🛢️",fn:o.w>=1?barrelF(o):needF(rainWait(o))});
      if(o.t==="npcT")A.push({lb:"강도 만난 사람 돌보기",ic:"🤕",fn:samarF(o)});if(o.t==="npcW")A.push({lb:"과부와 이야기하기",ic:"🙍",fn:widowF(o)});
      if(o.t==="ftree"){var f=FT[o.k];if(o.rp<=G.T)A.push({lb:"따기 · "+IT[f.it].n,ic:IT[f.it].ic,fn:harvF(o)});else A.push({lb:f.n+" (아직 열매 없음)",ic:"🌳",fn:null});if(hasTool("axe"))A.push({lb:"나무 베기",ic:"🪓",fn:chopF(k,o)})}}
    else if(s===TREE){if(hasTool("axe"))A.push({lb:"나무 베기",ic:"🪓",fn:chopF(k)});if(cdOk(k+"n"))A.push({lb:"둥지 · 가지 살피기",ic:"🪺",fn:nestF(k)})}
    else if(s===BUSH&&cdOk(k+"s"))A.push({lb:"나뭇가지 꺾기",ic:"🥢",fn:stickF(k)});
    else if(s===ROCK&&cdOk(k+"r"))A.push({lb:"바위 틈 살펴보기",ic:"🪨",fn:rockF(k)});
    else if(s===0&&oid[k]>=0&&OB[oid[k]].t==="stash"){var so=OB[oid[k]];if(so.rev&&!so.dug)A.push({lb:"땅 파기 · 감추인 보화",ic:"⛏️",fn:digF(so)});else if(so.dug)offerGoods(so,A)}
    else if(s===0){if(fl[k]===WATER){A.push({lb:"강물 마시기 · 담기",ic:"💧",fn:drinkF(false,k)});var shoal=skyId()==="sShoal";
      if(hasTool("net"))A.push({lb:shoal?"그물 던지기 · 세 마리":"그물 던지기",ic:"🕸️",fn:fishF(k)});
      else if(shoal&&skyEvent().hand)A.push({lb:"맨손으로 잡기 · "+skyEvent().hand+"회 남음",ic:"🐟",fn:skyHandFish(k)})}
      else if(fl[k]===SAND&&d<1.2&&cdOk(k+"t"))A.push({lb:"매끄러운 돌 줍기",ic:"🪨",fn:stoneF(k)});
      else if(fl[k]===FIELD&&d<1.1&&cdOk(k+"b")&&!growReserved(k))A.push({lb:"보리 거두기",ic:"🌾",fn:barleyF(k)})}
    provisionContext(k,A);fortContext(k,A);thresholdContext(k,A);if(A.length){A.forEach(function(a){a.cell=k});C.push({sc:k===chosen?-4:sc,a:A})}}
  caveContext(C);
  journeyContext(C);districtContext(C);settlersContext(C);packContext(C);growContext(C);codexContext(C);trailContext(C); C.sort(function(a,b){return a.sc-b.sc});
  nearActions=[];C.forEach(function(group){group.a.forEach(function(a){nearActions.push(a)})});
  if(fpActive())C=C.filter(fpInFront);
  var c0=C[0],c1=C[1];CTX[0]=c0?c0.a[0]:null;CTX[1]=c0&&c0.a[1]?c0.a[1]:(c1?c1.a[0]:null)}
function barLv(k){return bhp[k]>0?Math.ceil(bhp[k]/55):0}
function needF(m){return function(){toast(m,"bad");sfx("nope")}}
function pickupF(g){return function(){lootGround(g)}}
function doorF(k,soft){return function(){var s=st[k],gate=s===GATE||s===GATEO;var tiles=[k];if(gate){for(var d=0;d<4;d++){var n=k+D8[d][0]+D8[d][1]*MW;if(st[n]===GATE||st[n]===GATEO)tiles.push(n)}}
  var opening=s===DOOR||s===GATE;if(!opening){for(var j=0;j<tiles.length;j++){var tx=tiles[j]%MW,ty=(tiles[j]/MW)|0;if(occupied(tx,ty)){toast("문 자리에 무언가 있어서 닫을 수 없어요","bad");return}}}
  tiles.forEach(function(t){st[t]=opening?(gate?GATEO:DOORO):(gate?GATE:DOOR)});var quiet=soft===true&&opening&&!gate;
  foleyLatch(k,gate,opening,quiet);noise(P.x,P.y,quiet?1.25:gate?7:3.5);hordeInvalidate();
  CTT=VT=0;journeyNav=null;
  if(gate&&!opening&&!G.ev.gateTip){G.ev.gateTip=1;toast("성문을 닫았어요 · 해가 높이 뜨기 전에는 성문을 열지 말고 (느 7:3)","good")}}}
function occupied(tx,ty){var r=.3;if(P.x+r>tx&&P.x-r<tx+1&&P.y+r>ty&&P.y-r<ty+1)return true;for(var i=0;i<EN.length;i++){var e=EN[i];if(!e.dead&&e.x+.25>tx&&e.x-.25<tx+1&&e.y+.25>ty&&e.y-.25<ty+1)return true}return false}
function barF(k){return function(){var c=skill("carp");startAct("바리케이드 치는 중",4.2-c*.45,function(){if(!(hasTool("hammer")&&cnt("plank")>=1&&cnt("nails")>=2))return toast("재료가 모자라요","bad");if(barLv(k)>=3)return;take("plank",1);take("nails",skill("carp")>=3&&Math.random()<.4?1:2);bhp[k]=Math.min(165,bhp[k]+55);addXP("carp",4);G.stats.bar++;hordeInvalidate();sfx("nail");toast("🪵 바리케이드 "+barLv(k)+"단 완성!","good")},{nz:11,snd:"nail",si:.7})}}
function unbarF(k){return function(){startAct("바리케이드 뜯는 중",2.6,function(){if(!bhp[k])return;bhp[k]=Math.max(0,(barLv(k)-1)*55);if(Math.random()<.8)give("plank",1);if(Math.random()<.5)give("nails",1);hordeInvalidate();sfx("crack");toast("판자를 뜯어냈어요")},{nz:8,snd:"nail",si:.8})}}
function cordF(k){return function(){var b=BL[bid[k]];if(!b||b.prot)return;take("cord",1);b.prot=1;hordeInvalidate();sfx("holy");toast("🧶 붉은 줄을 매달았어요! 이제 검은 무리가 이 집을 부수지 못해요 (수 2:18)","good");say("이 집은 지켜질 거야")}}
function sleepF(o){return function(){trySleep(o)}}
function lootF(o){return function(){lootSearch(o,P.sneak)}}
function fuelF(o){return function(){provisionOpen(o)}}
function waterCont(){return P.inv.filter(function(it){return IT[it.id].c==="d"})}
function drinkF(well,target){return function(){provisionOpen(target)}}
function harvF(o){return function(){var f=FT[o.k];startAct("열매 따는 중",1.6,function(){if(o.rp>G.T)return;var n=f.a+Math.floor(Math.random()*(f.b-f.a+1))+(skill("fora")>=3?1:0);if(skyId()==="sBloom")n++;give(f.it,n);o.rp=G.T+f.rg*DAYMIN*(.8+Math.random()*.4);addXP("fora",2);sfx("pick");toast(IT[f.it].ic+" "+IT[f.it].n+" ×"+n+" 땄어요")},{snd:"rustle",si:.4})}}
function chopF(k,o){return function(){var ax=P.inv.find(function(it){return it.id==="axe"});startAct("나무 베는 중",5,function(){if(!ax||P.inv.indexOf(ax)<0)return;if(o){var i=OB.indexOf(o);if(i>=0){OB.splice(i,1);oid.fill(-1);OB.forEach(function(b,j){oid[I(b.x,b.y)]=j})}}st[k]=STUMP;give("log",2);give("stick",1);ax.c-=2;if(ax.c<=0){rmInst(ax);toast("도끼가 부서졌어요!","bad")}addXP("carp",1);sfx("crack");toast("🪵 통나무 2개를 얻었어요");PFT=0},{nz:7,snd:"chop",si:.55})}}
function stickF(k){return function(){var key=k+"s";if(!cdOk(key))return toast("여기엔 쓸 만한 가지가 더 없어요");startAct("가지 꺾는 중",1.2,function(){FG[key]=G.T+2*DAYMIN;give("stick",1);sfx("crack");toast("🥢 막대기를 얻었어요");if(st[k]===BUSH&&Math.random()<.18){give("locust",1);toast("🦗 메뚜기도 잡았어요!")}},{snd:"rustle",si:.4})}}
function rockF(k){return function(){var key=k+"r";if(!cdOk(key))return toast("아무것도 없어요");startAct("바위 틈 살피는 중",1.5,function(){FG[key]=G.T+DAYMIN;if(Math.random()<.3+.04*skill("fora")){give("honey",1);toast("🍯 반석에서 나오는 꿀을 찾았어요! (시 81:16)","good")}else if(Math.random()<.5){give("stone",1);toast("🪨 돌을 하나 주웠어요")}else toast("아무것도 없었어요");addXP("fora",1)})}}
function fishF(k){return function(){startAct("그물 던지는 중",4,function(){var shoal=skyId()==="sShoal";if(shoal||Math.random()<.45+.07*skill("fora")){var n=shoal?3:Math.random()<.2?2:1;give("fish",n);toast("🐟 물고기를 "+n+"마리 잡았어요!","good");addXP("fora",3);sfx("splash")}else{toast("이번엔 빈 그물이에요… 다시 던져 봐요");addXP("fora",1);sfx("splash")}},{snd:"splash",si:1.5})}}
function stoneF(k){return function(){var key=k+"t";if(!cdOk(key))return toast("이 근처 돌은 다 주웠어요");startAct("돌 고르는 중",1.2,function(){FG[key]=G.T+DAYMIN;var n=1+(Math.random()<.5?1:0);give("stone",n);sfx("pick");toast("🪨 매끄러운 돌 ×"+n);addXP("fora",1)})}}
function barleyF(k){return function(){var key=k+"b";if(!cdOk(key))return toast("이미 거둔 자리예요");startAct("보리 거두는 중",1.5,function(){FG[key]=G.T+3*DAYMIN;var n=1+(Math.random()<.4+.08*skill("fora")?1:0);if(skyId()==="sBloom")n++;give("barley",n);sfx("rustle");toast("🌾 보리 이삭 ×"+n);if(Math.random()<.2){give("locust",1);toast("🦗 메뚜기도 잡았어요!")}addXP("fora",1)},{snd:"rustle",si:.4})}}
/* 잠 */
function trySleep(o){if(P.bleed>0)return toast("상처를 먼저 싸매야 잠들 수 있어요 🩹","bad");if(P.ene>80&&amb()>.5)return toast("아직 졸리지 않아요");
  if(EN.some(function(e){return !e.dead&&e.s==="chase"&&hyp(e.x-P.x,e.y-P.y)<16}))return toast("검은 무리가 쫓아오고 있어 잠들 수 없어요!","bad");
  if(P.fear>60&&!(P.buf.sleep>G.T))return toast("너무 무서워서 잠이 오지 않아요 · 🙏 기도하거나 말씀을 읽어 보세요","bad");
  cancelAct();P.sleep=true;P.sleepO=o?{x:o.x,y:o.y}:null;toast("잠이 들었어요… zZ");sfx("sleep");closePanel()}
function wake(m){if(!P.sleep)return;P.sleep=false;P.sleepO=null;if(m){toast(m,"bad");say("헉!")}else if(P.ene>=70){toast("☀️ 잘 잤어요! 기력이 돌아왔어요","good")}else toast("잠에서 깼어요");sfx("wake");renderSleep()}
/* 아이템 쓰기 */
function eatIt(it,confirmed){
  if(!it||P.inv.indexOf(it)<0||IT[it.id].c!=="f")return;
  var d=IT[it.id],sp=spoiled(it);
  if((sp||d.raw)&&!confirmed)return provisionWarning(it,sp?"상한 음식":"익히지 않은 음식");
  take1(it);G.stats.eat++;sfx("eat");G.T+=4;
  if(sp||d.raw){
    P.hun=Math.min(100,P.hun+(d.h||0)*(sp?.35:1));
    provisionIll(sp?540:300);return
  }
  P.hun=Math.min(100,P.hun+(d.h||0));if(d.th)P.thi=Math.min(100,P.thi+d.th);
  if(d.fe)P.fear=Math.max(0,P.fear+d.fe);if(d.en)P.ene=Math.min(100,P.ene+d.en);
  if(it.id==="fishpot")climateState().warm=Math.min(100,climateState().warm+18);
  if(it.id==="tea"&&provisionState().ill>0){
    var p=provisionState();p.ill=Math.max(0,p.ill-240);
    toast(p.ill?"배탈 회복까지 "+provisionTime(p.ill):"속이 편안해졌어요.","good");return
  }
  if(it.id==="loaves"){give("bread",2);give("fishc",1);toast("배불리 먹고도 남은 조각이 있어요! (요 6:12)")}
  else toast(d.n+" · 포만감 +"+(d.h||0))
}
function take1(it){if((it.n||1)>1)it.n--;else rmInst(it)}
function drinkIt(it,confirmed){
  if(!it||P.inv.indexOf(it)<0||IT[it.id].c!=="d")return;
  if(!(it.c>0))return toast("물이 비었어요 · 우물이나 강에서 채워요","bad");
  if(it.bad===2)return toast("독이 든 물이에요. 식수와 불씨에서 정수하거나 끓이세요.","bad");
  if(it.bad&&!confirmed)return provisionWarning(it,"탁한 물");
  var dirty=it.bad;provisionDrain(it,1);P.thi=Math.min(100,P.thi+28);sfx("drink");G.T+=3;
  if(dirty)provisionIll(360);else toast("수분 +28 · 남은 물 "+it.c+"/"+IT[it.id].cap)
}
function healIt(it){medUse(it)}
function equipIt(it,slot){var d=IT[it.id];if(d.faith&&skill("faith")<d.faith){toast("믿음 "+d.faith+"단계부터 들 수 있어요 · 말씀을 읽고 기도하며 믿음을 키워요","bad");sfx("nope");return}
  slot=slot||(d.c==="w"?"main":d.slot);if(!slot)return;var cur=P.eq[slot];if(cur===it){P.eq[slot]=null;if(slot==="off")P.lampOn=false;sfx("tap");return}
  P.eq[slot]=it;if(slot==="off"){P.lampOn=!!(d.burn&&it.c>0&&nightK()>.3)}sfx("equip");if(fullArmor()&&!G.ev.armorMsg){G.ev.armorMsg=1;toast("✨ 하나님의 전신갑주를 모두 입었어요! 두려움이 절반으로 줄고 체력이 빨리 회복돼요 (엡 6:13)","good");say("주님의 전신갑주!")}}
function readIt(it){var b=it.b;if(b===undefined)b=it.b=Math.floor(Math.random()*VS.length);closePanel();startAct("말씀 읽는 중",5,function(){readVerse(b)},{snd:"page",si:1.6})}
function readVerse(b){var v=VS[b],first=G.stats.read.indexOf(b)<0,recent=(G.ev["rv"+b]||-9999)>G.T-DAYMIN;G.ev["rv"+b]=G.T;
  if(first){G.stats.read.push(b);addXP("faith",15)}else addXP("faith",recent?1:4);
  P.fear=Math.max(0,P.fear-(recent?12:38));var ef=v[2],msg="";
  if(!recent&&ef){if(ef==="lamp"){P.inv.forEach(function(it){if(it.id==="lamp")it.c=100})}else if(ef==="bread")P.hun=Math.min(100,P.hun+20);else if(ef==="str")P.buf.str=G.T+180;else if(ef==="eagle"){P.buf.eagle=G.T+150;P.sta=100}
    else if(ef==="still"){EN.forEach(function(e){if(!e.dead&&e.s==="chase"){e.s="wander";e.lost=0}})}else if(ef==="sleep")P.buf.sleep=G.T+DAYMIN;else if(ef==="rest")P.ene=Math.min(100,P.ene+30);else if(ef==="life"){P.hun=Math.min(100,P.hun+20);P.thi=Math.min(100,P.thi+20)}
    else if(ef==="angel"){EN.forEach(function(e){if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<7){e.scare=5;e.s="wander"}});FX.push({k:"ring",x:P.x,y:P.y,t:0,max:1,c:"255,240,190",r:7})}else if(ef==="pray")P.buf.pray=G.T+DAYMIN;msg=VEF[ef]}
  sfx("holy");showVerse(v,first,msg,recent)}
function prayAct(){closePanel();startAct("기도하는 중",4.5,function(){var k=(1+.12*skill("faith"))*(P.buf.pray>G.T?2:1)*(G.T-P.prayT<60?.5:1);P.prayT=G.T;P.prayN++;townPrayer();P.fear=Math.max(0,P.fear-24*k);addXP("faith",3);sfx("holy");FX.push({k:"ring",x:P.x,y:P.y,t:0,max:1,c:"255,236,170",r:2.5});
  toast(["🙏 마음에 평안이 찾아왔어요","🙏 주님이 함께하심을 느껴요","🙏 두려움이 조금 가라앉았어요"][P.prayN%3],"good");say(["주님, 함께해 주세요","아멘!","나를 지키소서"][P.prayN%3])},{snd:"hum",si:1.4})}
function harpAct(){if(G.T-P.harpT<240){toast("손가락이 아파요 · "+Math.ceil((240-(G.T-P.harpT))/60)+"시간 뒤에 다시 연주할 수 있어요","bad");return}closePanel();
  startAct("수금 연주하는 중",3,function(){P.harpT=G.T;P.fear=Math.max(0,P.fear-50);var n=0;EN.forEach(function(e){if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<8){e.s="wander";e.scare=5;e.lost=0;n++}});addXP("faith",5);FX.push({k:"ring",x:P.x,y:P.y,t:0,max:1.4,c:"200,230,255",r:8});toast("🪕 악신이 떠나가듯 검은 무리 "+n+"이(가) 물러갔어요 (삼상 16:23)","good")},{snd:"harp",si:.45})}
function shofarIt(it){it.c--;sfx("horn");var n=0;EN.forEach(function(e){if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<6){e.scare=6;e.s="wander";e.stun=.6;n++}});noise(P.x,P.y,30);FX.push({k:"ring",x:P.x,y:P.y,t:0,max:1.2,c:"255,220,140",r:6});
  toast("📯 나팔 소리에 가까운 무리 "+n+"이(가) 달아났어요! 하지만 멀리서 무리가 몰려와요","bad");if(it.c<=0){rmInst(it);toast("양각나팔이 갈라졌어요")}closePanel()}
function gideonIt(it){rmInst(it);closePanel();var tg=null,bd=1e9;EN.forEach(function(e){if(e.dead||!visE(e))return;var d=hyp(e.x-P.x,e.y-P.y);if(d<7&&d<bd){bd=d;tg=e}});var a=tg?Math.atan2(tg.y-P.y,tg.x-P.x):P.fa,dist=tg?Math.min(6,bd):4;
  FX.push({k:"jar",x:P.x,y:P.y,sx:P.x,sy:P.y,ex:P.x+Math.cos(a)*dist,ey:P.y+Math.sin(a)*dist,t:0,max:.55});sfx("swing")}
function gideonBoom(x,y){sfx("boom");noise(x,y,14);FX.push({k:"flash",x:x,y:y,t:0,max:.9});var n=0;EN.forEach(function(e){if(e.dead)return;var d=hyp(e.x-x,e.y-y);if(d<3.3){hitE(e,20,2,false);if(!e.dead){e.fall=2.6;e.tx=x;e.ty=y;e.seen=e.lk=0}n++}else if(d<6.5){e.scare=5;e.s="wander"}});toast("🏺 여호와와 기드온의 칼이다! (삿 7:20)","good")}
function lampToggle(){var o=P.eq.off;if(!o||!IT[o.id].burn)return toast("보조 손에 등불이나 횃불을 들어야 해요","bad");if(o.c<=0)return toast(o.id==="lamp"?"기름이 없어요 · 🧴 감람유로 채워요":"다 탄 횃불이에요","bad");P.lampOn=!P.lampOn;sfx("fire")}
function refillLamp(it){if(cnt("oil")<1)return toast("감람유가 없어요","bad");if(it.c>=99)return toast("이미 가득해요");take("oil",1);it.c=100;sfx("drink");toast("🪔 등불에 기름을 가득 채웠어요","good")}
function dropIt(it){rmInst(it);GI.push({x:P.x+(Math.random()-.5)*.4,y:P.y+(Math.random()-.5)*.4,it:it});sfx("tap")}
/* 제작 */
var RC=[
{id:"bandage",n:1,req:[["cloth",1]],t:1.5,cat:"h"},
{id:"obandage",n:1,req:[["bandage",1],["oil",1]],t:2,cat:"h"},
{id:"bandage",lb:"겉옷 찢어 붕대 만들기",n:2,req:[["robe",1]],t:1.8,cat:"h",d:"겉옷 한 벌로 바로 두 곳을 싸맬 붕대를 만들어요."},
{id:"figcake",n:1,req:[["fig",2]],t:2,cat:"h"},
{id:"cloth",n:3,req:[["robe",1]],t:2,cat:"t"},
{id:"tunic",n:1,req:[["cloth",3]],t:3,cat:"a"},
{id:"cloak",n:1,req:[["robe",1],["cloth",2],["oil",1]],t:5,cat:"a"},
{id:"plank",n:3,req:[["log",1]],tool:"saw",t:4,xp:"carp",nz:5,cat:"t"},
{id:"plank",lb:"도끼로 쪼갠 판자",n:2,req:[["log",1]],tool:"axe",t:4.5,xp:"carp",nz:8,cat:"t",d:"톱 없이도 판자를 만들어요. 나무를 쪼개는 소리가 크게 울려요."},
{id:"stick",n:2,req:[["plank",1]],t:1.4,nz:3,cat:"t"},
{id:"pack",n:1,req:[["cloth",5],["skin",1]],t:4,cat:"t",d:"가죽부대를 잘라 짐을 10만큼 더 들 수 있는 배낭을 만들어요. 안에 든 물은 사라져요."},
{id:"sling",n:1,req:[["cloth",2]],t:2,cat:"t",d:"베를 두 겹으로 꼬아 돌을 날릴 물매를 만들어요."},
{id:"net",n:1,req:[["cloth",4],["stick",1]],t:4,cat:"t"},
{id:"torch",n:1,req:[["stick",1],["cloth",1],["oil",1]],t:2,cat:"t"},
{id:"arrow",n:3,req:[["stick",1]],t:2,cat:"t"},
{id:"gideon",n:1,req:[["ejar",1],["torch",1]],t:2,cat:"t"},
{id:"campfire",n:1,req:[["log",2]],t:4,cat:"t",place:1,lb:"모닥불 피우기",ic:"🔥",d:"밖에서 바로 앞에 피워요. 밤을 밝히고 요리할 수 있어요."},
{id:"basket",n:1,req:[["stick",2],["cloth",1]],t:2.6,cat:"t",place:1,lb:"빗물 바구니 놓기",ic:"🧺",d:"막대기를 엮고 베를 덧대요. 바깥 빈 땅에 놓으면 비 오는 동안 18분마다 한 모금씩, 최대 5회분을 받습니다."},
{id:"barrel",n:1,req:[["plank",2],["nails",2]],t:5,cat:"t",place:1,lb:"빗물통 놓기",ic:"🛢️",d:"밖에 놓아 두면 비가 올 때 물이 차요. 우물이 말랐을 때 좋아요."},
{id:"fishs",n:1,req:[["fish",1],["salt",1]],t:2,cat:"c"},
{id:"raisins",n:1,req:[["grapes",2]],t:3,cat:"c",lb:"건포도 만들기"},
{id:"smoked",n:1,req:[["quail",1],["salt",1]],st:"cook",t:4,cat:"c"},
{id:"cheese",n:1,req:[["milk",1],["salt",1]],t:3,cat:"c",lb:"양젖 치즈 굳히기",d:"금방 상하는 양젖을 치즈로 만들어 열흘간 보관해요."},
{id:"fishpot",n:1,req:[["fish",1],["lentil",1],["water",1]],st:"cook",t:4,cat:"c"},
{id:"eggc",n:1,req:[["egg",1]],st:"cook",t:2,cat:"c"},
{id:"flour",n:1,req:[["barley",2]],st:"mill",t:3,cat:"c"},
{id:"bread",n:1,req:[["flour",1],["water",1]],st:"cook",t:4,xp:"fora",cat:"c"},
{id:"oil",n:1,req:[["olive",4]],st:"mill",t:3,xp:"fora",cat:"c"},
{id:"tea",n:2,req:[["hyssop",1],["honey",1],["water",2]],st:"cook",t:3,cat:"c"},
{id:"matzo",n:1,req:[["flour",1],["water",1]],st:"cook",t:3,cat:"c"},
{id:"ration",n:1,req:[["matzo",1],["cheese",1],["dates",1]],t:2,cat:"c"},
{id:"stew",n:1,req:[["lentil",2],["water",1]],st:"cook",t:4,cat:"c"},
{id:"quailc",n:1,req:[["quail",1]],st:"cook",t:3,cat:"c"},
{id:"fishc",n:1,req:[["fish",1]],st:"cook",t:3,cat:"c"}];
function nearSt(kind){
  if(kind==="cook")return !!provisionHeat(30);
  return kind==="mill"&&OB.some(function(o){return o.t==="mill"&&lootReach(o.x+.5,o.y+.5,2.2)})
}
function nearWater(){var px=P.x|0,py=P.y|0;for(var y=py-1;y<=py+1;y++)for(var x=px-1;x<=px+1;x++){if(!inb(x,y)||!lootReach(x+.5,y+.5,2.2))continue;var k=I(x,y);if(fl[k]===WATER)return true;if(oid[k]>=0&&OB[oid[k]].t==="well"&&!OB[oid[k]].dry&&!wellPoisoned())return true}return false}
function craftStock(id){
  return P.inv.filter(function(it){return it.id===id&&!spoiled(it)}).sort(function(a,b){
    return +!!isEq(a)-+!!isEq(b)||(a.sp||0)-(b.sp||0)||(a.c||0)-(b.c||0);
  });
}
function have(id){
  if(id==="water"){var n=nearWater()?99:0;waterCont().forEach(function(it){if(it.bad!==2)n+=it.c||0});return n}
  return craftStock(id).reduce(function(sum,it){return sum+(it.n||1)},0);
}
function useUp(id,n){
  if(id==="water"){
    if(nearWater())return;
    var L=waterCont().filter(function(it){return it.bad!==2}).sort(function(a,b){return (b.bad||0)-(a.bad||0)});
    for(var i=0;i<L.length&&n>0;i++){var q=Math.min(n,L[i].c||0);provisionDrain(L[i],q);n-=q}
    return;
  }
  var stock=craftStock(id);
  for(var j=0;j<stock.length&&n>0;j++){
    var it=stock[j],amount=Math.min(n,it.n||1);n-=amount;
    if(amount===(it.n||1))rmInst(it);else it.n-=amount;
  }
}
function canCraft(r,finishing){if(r.tool&&!hasTool(r.tool))return false;if(r.st==="cook"?!provisionHeat(30,null,finishing?0:r.t):r.st&&!nearSt(r.st))return false;for(var i=0;i<r.req.length;i++)if(have(r.req[i][0])<r.req[i][1])return false;if(r.place&&!placeSpot())return false;return true}
function placeSpot(){if(inCave())return null;var x=(P.x+Math.cos(P.fa)*1.1)|0,y=(P.y+Math.sin(P.fa)*1.1)|0;if(!inb(x,y))return null;var k=I(x,y);if(k===I(caveMouth().x|0,caveMouth().y|0)||growReserved(k)||districtReserved(k)||st[k]!==0||oid[k]>=0||bid[k]>=0||fl[k]===WATER||fl[k]===BRIDGE||(x===(P.x|0)&&y===(P.y|0)))return null;return[x,y]}
function craft(r,n,box){
  var order=benchPlan(r,n==null?1:n,box);
  if(P.act||!benchValid(order,false))return false;
  closePanel();return benchRun(order)
}
function benchPlace(r){
  if(r.place){var p=placeSpot();if(!p)return toast("놓을 자리가 없어요","bad");if(r.id==="basket"){mkObj("barrel",p[0],p[1],{basket:1,w:0});sfx("craft");toast("빗물 바구니를 놓았어요 · 비가 오면 최대 5회분을 받아요.","good");CTT=HUDT=0}
  else if(r.id==="barrel"){mkObj("barrel",p[0],p[1],{w:0});sfx("craft");toast("🛢️ 빗물통을 놓았어요 · 비가 오면 물이 차요","good")}else{mkObj("campfire",p[0],p[1],{fuel:480});sfx("fire");toast("🔥 모닥불을 피웠어요","good")}PFT=0;return}
}

/* ---------- 새 파밍 · 상호작용 ---------- */
function pryF(k){return function(){startAct("잠긴 문 따는 중",5,function(){if(!lck[k])return;var bell=lck[k]===2;lck[k]=0;sfx("crack");toast("🔓 문이 열렸어요");if(bell)alarm(k)},{nz:8,snd:"nail",si:.9})}}
function breakF(k){return function(){startAct("문 부수는 중",8,function(){if(st[k]!==DOOR)return;var bell=lck[k]===2;lck[k]=0;st[k]=DOORB;shp[k]=0;PFT=0;sfx("crack");toast("💥 문을 부수고 들어갈 수 있어요");if(bell)alarm(k)},{nz:15,snd:"bang",si:.7})}}
function alarm(k){G.alarm={x:k%MW+.5,y:((k/MW)|0)+.5,t:9,nt:0};toast("🔔 딸랑딸랑! 문에 달린 방울이 요란하게 울려요! 무리가 몰려와요","bad");say("방울이…! 빨리 피해야 해")}
function barrelF(o){return function(){provisionOpen(o)}}
function nestF(k){return function(){var key=k+"n";if(!cdOk(key))return toast("이 나무는 이미 살펴봤어요");startAct("나무 살피는 중",1.6,function(){FG[key]=G.T+2*DAYMIN;var r=Math.random();if(r<.28+.04*skill("fora")){var n=1+(Math.random()<.3?1:0);give("egg",n);toast("🥚 새 둥지에서 새알 "+n+"개를 찾았어요","good")}else if(r<.75){give("stick",1);toast("🥢 막대기를 얻었어요")}else toast("아무것도 없었어요");addXP("fora",1);sfx("rustle")},{snd:"rustle",si:.4})}}
function digF(o){return function(){var fast=hasTool("shovel")?2.5:hasTool("axe")||hasTool("hammer")?4.5:7;startAct("땅 파는 중",fast,function(){o.dug=1;sfx("holy");toast("💰 밭에 감추인 보화를 찾았어요! (마 13:44)","good");G.stats.stash=(G.stats.stash||0)+1;openLoot(o)},{nz:4,snd:"chop",si:.7})}}
function revealStash(src){var c=OB.filter(function(o){return o.t==="stash"&&!o.rev});if(!c.length)return false;c.sort(function(a,b){return hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y)});var o=c[Math.min(c.length-1,Math.floor(Math.random()*2))];o.rev=1;o.hid=0;toast("🗺️ "+(src||"쪽지")+"에 적힌 곳을 지도에 ✖로 표시했어요","good");return true}
var DIARY=["셋째 날. 놈들은 소리를 듣고 온다. 맨발로 살금살금 다니니 등 뒤로 지나가도 모르더라.","문에 판자를 대고 못을 박았다. 망치 소리에 놈들이 몰려왔다. 해가 높을 때, 주변이 조용할 때 해야 한다.","놈들은 앞만 본다. 고개를 돌리는 틈을 노려 그림자 뒤로 지나가라.","만나는 아침에만 내린다. 정오가 되면 녹아 버린다. 여섯째 날엔 두 배를 거두어라.","핏빛 달이 뜨는 밤엔 놈들이 갑절로 몰려온다. 그 밤엔 절대 밖에 나가지 마라.","길에서 강도 만난 이를 보거든 지나치지 마라. 기름과 붕대를 늘 챙겨 두어라.","메뚜기 떼가 오면 지붕 아래로 숨어라. 그 소리가 놈들을 부른다.","잠긴 문에 방울이 달린 집이 있다. 문을 따는 순간 온 동네가 깨어난다."];
function readNote(it,diary){rmInst(it);closePanel();if(diary){var t=DIARY[Math.floor(Math.random()*DIARY.length)];P.fear=Math.max(0,P.fear-8);showCard("📔 남은 자의 일기","“"+t+"”",Math.random()<.6&&revealStash("일기")?"일기 끝에 무언가 숨긴 곳이 적혀 있어요. 지도를 보세요.":"");return}
  if(!revealStash("쪽지"))toast("쪽지의 글씨가 너무 흐려 읽을 수 없어요")}
function showCard(title,body,foot){layer("verse",'<div class="vcard"><div class="r">'+escH(title)+'</div><p>'+escH(body)+'</p>'+(foot?'<div class="m">'+escH(foot)+'</div>':'')+'<button class="bt" data-a="close">닫기</button></div>')}
function samarF(o){return function(){var ok=cnt("obandage")>0||(cnt("bandage")>0&&cnt("oil")>0);if(!ok)return toast("상처를 싸맬 붕대와 감람유(또는 기름 바른 붕대)가 필요해요","bad");
  startAct("상처를 싸매 주는 중",4,function(){if(cnt("obandage")>0)take("obandage",1);else{take("bandage",1);take("oil",1)}var i=OB.indexOf(o);if(i>=0){st[I(o.x,o.y)]=0;OB.splice(i,1);oid.fill(-1);OB.forEach(function(b,j){oid[I(b.x,b.y)]=j})}
    P.fear=Math.max(0,P.fear-30);addXP("faith",20);give("bread",2);give("hyssop",1);G.stats.help=(G.stats.help||0)+1;sfx("holy");revealStash("그가 건넨 쪽지");
    showCard("선한 이웃","기름을 붓고 상처를 싸매 주었어요 (눅 10:34). 그는 고맙다며 떡 두 개와 우슬초, 그리고 숨겨 둔 것이 있는 곳을 알려 주었어요.","믿음이 자라고 두려움이 가라앉았어요")},{snd:"page",si:1.2})}}
function widowF(o){return function(){if(o.done)return toast("과부가 고개 숙여 인사해요");var food=["bread","matzo","manna","cake"].filter(function(id){return cnt(id)>0})[0];
  if(!food){showCard("사르밧 과부","“떡 한 조각만 주실 수 있나요? 아들과 함께 먹을 것이 다 떨어졌어요.”","떡(보리떡·무교병·만나)을 가지고 다시 오세요");return}
  take(food,1);o.done=1;give("meal",1);addXP("faith",15);sfx("holy");showCard("사르밧 과부","떡을 나누어 주자 과부가 작은 통을 건넸어요. “이 통은 비지 않을 거예요.” (왕상 17:16)","마르지 않는 가루통을 얻었어요 · 매일 아침 가루와 기름이 생겨요")}}

/* ---------- 그리기 ---------- */
var cv=null,cx=null,LC=null,lx=null,CW=360,CH=640,DPR=1,Z=1,HW=24,HH=12,WH=30,CAMX=0,CAMY=0,OX=0,OY=0,TM=0,FRM=0,ZL=[.76,.87,1.08,1.15,1.32,1.51,1.73],SHK=0;
var CC={};function col(c,f){var key=c[0]+","+c[1]+","+c[2]+"|"+f;var s=CC[key];if(s)return s;s="rgb("+Math.round(c[0]*f)+","+Math.round(c[1]*f)+","+Math.round(c[2]*f)+")";CC[key]=s;return s}
function colA(c,f,a){return "rgba("+Math.round(c[0]*f)+","+Math.round(c[1]*f)+","+Math.round(c[2]*f)+","+a+")"}
var FLC=[[[98,138,66],[108,146,70],[92,130,62]],[[166,136,96],[174,144,102],[158,128,90]],[[178,166,144],[170,158,136],[184,172,150]],[[198,186,160],[190,178,152],[204,192,166]],[[152,110,70],[146,104,66],[158,116,76]],[[214,198,152],[206,190,146],[220,204,158]],[[56,108,150],[62,116,156],[50,102,144]],[[196,172,90],[188,164,84],[204,180,98]],[[128,94,60],[122,88,56],[134,100,64]]];
var WSTY=[[198,162,112],[230,222,204],[142,102,66],[162,158,150],[224,214,192],[78,68,62]],TWC=[188,168,130];
function setZoom(){var base=clamp(Math.max(CW/615,Math.min(CH,CW*.68)/332),1.27,5.1);Z=base*viewZoom;HW=17*Z;HH=8.5*Z;WH=38*Z}
function sx(x,y){return (x-y)*HW+OX}function sy(x,y){return (x+y)*HH+OY}
function s2w(px,py){var a=(px-OX)/HW,b=(py-OY)/HH;return[(a+b)/2,(b-a)/2]}
function tf(k){return VIS[k]===VST?1:seen[k]?.78:.59}
function quad(ax,ay,bx,by,cxx,cyy,dx,dy){cx.beginPath();cx.moveTo(ax,ay);cx.lineTo(bx,by);cx.lineTo(cxx,cyy);cx.lineTo(dx,dy);cx.closePath();cx.fill()}
/* 월드 좌표 상자 (x0..x1, y0..y1, 높이 h0..h1) */
function box(x0,y0,x1,y1,h0,h1,cT,cL,cR){var ax=sx(x0,y0),ay=sy(x0,y0),bx=sx(x1,y0),by=sy(x1,y0),ccx=sx(x1,y1),ccy=sy(x1,y1),dx=sx(x0,y1),dy=sy(x0,y1);
  if(cL){cx.fillStyle=cL;quad(dx,dy-h0,ccx,ccy-h0,ccx,ccy-h1,dx,dy-h1)}if(cR){cx.fillStyle=cR;quad(ccx,ccy-h0,bx,by-h0,bx,by-h1,ccx,ccy-h1)}if(cT){cx.fillStyle=cT;quad(ax,ay-h1,bx,by-h1,ccx,ccy-h1,dx,dy-h1)}}
/* 면 위 사각형: face 0 = +y 면(왼쪽 아래), 1 = +x 면(오른쪽 아래) */
function fq(tx,ty,face,u0,u1,v0,v1,c){var ax,ay,bx,by;if(face===0){ax=sx(tx+u0,ty+1);ay=sy(tx+u0,ty+1);bx=sx(tx+u1,ty+1);by=sy(tx+u1,ty+1)}else{ax=sx(tx+1,ty+u0);ay=sy(tx+1,ty+u0);bx=sx(tx+1,ty+u1);by=sy(tx+1,ty+u1)}cx.fillStyle=c;quad(ax,ay-v0,bx,by-v0,bx,by-v1,ax,ay-v1)}
function ell(x,y,rx,ry,c){cx.fillStyle=c;cx.beginPath();cx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,6.2832);cx.fill()}
function circ(x,y,r,c){cx.fillStyle=c;cx.beginPath();cx.arc(x,y,Math.max(.1,r),0,6.2832);cx.fill()}
function wallFace(k){return (wallish(st[k-1])||wallish(st[k+1]))?0:1}
var EMC={};function emo(ic,sz){var key=ic+"|"+Math.round(sz*DPR);var c=EMC[key];if(c)return c;c=document.createElement("canvas");var S=Math.ceil(sz*DPR*1.35);c.width=c.height=S;var q=c.getContext("2d");q.textAlign="center";q.textBaseline="middle";q.font=Math.round(sz*DPR)+"px Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif";q.fillText(ic,S/2,S/2+sz*DPR*.06);EMC[key]=c;return c}
function drawEmo(ic,x,y,sz,a){var c=emo(ic,sz),S=c.width/DPR;if(a!==undefined)cx.globalAlpha=a;cx.drawImage(c,x-S/2,y-S/2,S,S);cx.globalAlpha=1}
/* 바닥 */
// 지형은 작은 색 지도와 타일 무늬로 나눈다. 광원 변화만 별도로 갱신한다.
var drawFloor=(function(){
  var atlas,base,fog,mask,maskFrame,world,shade;
  var chunks=new Map(),chunkWidth=12,chunkHeight=8,U=48,cacheLimit=22;
  var SIZE=144, W=64, H=32, N=12, CROP=9, SHALLOWS=10;
  function canvas(w,h){
    var c=document.createElement("canvas");c.width=w;c.height=h;return c
  }

  function reset(){
    // Safari에서 맵을 다시 열 때 이전 구역의 픽셀 버퍼를 해제한다.
    chunks.forEach(function(c){c.width=c.height=1});
    chunks.clear()
  }
  // 좌표 하나당 1픽셀. 보간되는 바탕색 덕분에 풀과 흙의 경계가 자연스럽게 섞인다.
  function prepare(){
    world=BL;maskFrame=-1;reset();
    base=canvas(MW,MH);fog=canvas(MW,MH);shade=canvas((MW+MH)*3,(MW+MH)*1.5);
    var q=base.getContext("2d"),img=q.createImageData(MW,MH);
    mask=q.createImageData(MW,MH);
    var pal=[[84,95,65],[142,126,101],[87,80,70],[130,114,97],[87,64,48],
             [200,180,143],[86,130,127],[132,108,59],[63,56,50]];
    for(var k=0;k<NT;k++){
      var x=k%MW,y=(k/MW)|0,c=pal[fl[k]];
      var t=(hash2(x+6,y)-.5)*14+Math.sin(x*.37+y*.23)*11+Math.cos(y*.56-x*.28)*9;
      if(fl[k]===GRASS)t*=1.65;
      if(fl[k]===WATER)c=fl[k-1]!==WATER||fl[k+1]!==WATER?[99,141,131]:[47,83,88];
      var j=k*4;
      img.data[j]=c[0]+t;img.data[j+1]=c[1]+t*.8;img.data[j+2]=c[2]+t*.44;img.data[j+3]=255;
      mask.data[j]=12;mask.data[j+1]=24;mask.data[j+2]=41;
    }
    q.putImageData(img,0,0);
  }
  function bake(){
    atlas=canvas(SIZE*N,SIZE*(SHALLOWS+1));
    var q=atlas.getContext("2d"),r=mulberry(158170),TAU=2*Math.PI;
    function dot(x,y,w,h,c,a){
      q.fillStyle=c;q.beginPath();q.ellipse(x,y,w,h,a||0,0,TAU);q.fill()
    }
    function line(x,y,X,Y,w,c){
      q.strokeStyle=c;q.lineWidth=w;q.beginPath();q.moveTo(x,y);q.lineTo(X,Y);q.stroke()
    }
    function pick(a){return a[(r()*a.length)|0]}
    function tone(c,t){return colA([c[0]+t,c[1]+t*.93,c[2]+t*.75],1,1)}
    function diamond(x,y,a,b,c){
      q.fillStyle=c;q.beginPath();q.moveTo(x-a,y);q.lineTo(x,y-b);q.lineTo(x+a,y);q.lineTo(x,y+b);q.closePath();q.fill()
    }
    function carpet(){
      q.save();q.translate(.5,.5);q.scale(.88,.88);
      q.fillStyle="#603625";q.fillRect(-.51,-.49,1.02,1.015);
      var colors=["#622c28","#ba9160","#243937","#c0a677","#5d322d","#77362b"];
      for(var i=0;i<colors.length;i++){
        var v=[.5,.475,.463,.402,.392,.36][i];
        q.fillStyle=colors[i];q.fillRect(-v,-v,v*2,v*2);
      }
      for(i=0;i<4;i++){
        for(var a=-7;a<=7;a++){
          diamond(a*.058,.433,.019,.019,a%2?"#d6b77e":"#ad6843");
          if(i%2)line(a*.067,.498,a*.067,.535+r()*.02,.012,"#d0b98f");
        }
        q.rotate(Math.PI*.5)
      }
      diamond(0,0,.355,.355,"#bf995e");diamond(0,0,.313,.313,"#2a3935");
      diamond(0,0,.23,.23,"#475950");diamond(0,0,.166,.166,"#b58855");diamond(0,0,.1,.1,"#522622");
      for(i=0;i<4;i++){
        diamond(0,.217,.042,.058,"#c69967");diamond(.25,.25,.071,.071,"#ae6a4a");diamond(.25,.25,.041,.041,"#763026");q.rotate(Math.PI*.5);
      }
      for(i=0;i<72;i++)line(-.5,i/72-.5,.5,i/72-.5,.005,"#e5dabe25");
      for(i=0;i<520;i++){
        var x=r()-.5,y=r()-.5;
        line(x,y,x+.005+r()*.035,y,.002+r()*.008,r()<.55?"#21191247":"#f3d5a044");
      }
      q.restore()
    }
    function stone(x,y,w,h,baseColor){
      var a=.009,b=.018+r()*.048,c=.01+r()*.043;
      q.save();q.translate(x,y);
      q.beginPath();q.moveTo(a,b);q.lineTo(b,a);q.lineTo(w-a-c,a);
      q.lineTo(w-a,b);q.lineTo(w-a,h-c);q.lineTo(w-b,h-a);q.lineTo(a+c,h-a);
      q.lineTo(a,h-a-b);q.closePath();
      var g=q.createLinearGradient(0,h,w,0);
      g.addColorStop(0,tone(baseColor,11));g.addColorStop(1,tone(baseColor,-10));
      q.fillStyle=g;q.fill();
      line(a+.012,b,a+.012,h-a-b,.018,"#fff6d490");
      line(w-a-.011,b,w-a-.011,h-c,.017,"#30271e77");
      if(r()<.33)line(b,.015,b+.05,.045,.009,"#70583e68");
      for(var j=0;j<4;j++)dot(.04+(w-.08)*r(),.04+(h-.08)*r(),.009+r()*.014,.011,"#372f2940");
      if(r()<.26){
        var y0=.12*h+r()*.55*h;
        line(.01,y0,w*.23,y0+.026,.017,"#272b2573");
        line(w*.23,y0+.026,w*.37,y0-.018,.011,"#36312799");
        line(w*.37,y0-.018,w*.58,y0+.019,.008,"#413c34a1");
      }
      q.restore()
    }
    function flooring(f){
      q.save();q.transform(W,H,-W,H,0,-H);
      if(f===ROAD||f===STONEF){
        q.fillStyle=f===ROAD?"#49443d":"#665b4d";q.fillRect(-.006,-.006,1.012,1.012);
        var home=f===STONEF;
        var c=home?[160,141,117]:[126,120,105];
        var count=home?2:3;
        for(var row=0;row<count;row++){
          var n=home?(r()>.6?1:2):2+(r()>.5?1:0),x=0;
          for(var j=0;j<n;j++){
            var next=j===n-1?1:(j+1)/n+(r()-.5)*.23;
            var t=(r()-.5)*(home?25:39);
            stone(x,row/count,next-x,1/count,[c[0]+t,c[1]+t,c[2]+t]);
            x=next;
          }
        }
      }else if(f===WOODF||f===BRIDGE){
        if(f===BRIDGE){q.translate(1,0);q.rotate(Math.PI/2)}
        var oak=f===WOODF?[120,84,54]:[114,92,73];
        q.fillStyle="#46372b";q.fillRect(-.006,-.006,1.012,1.012);
        for(var k=0;k<5;k++){
          var v=k*.2;
          q.fillStyle=tone(oak,r()*27-12);q.fillRect(.004,v+.01,.992,.18);
          line(.005,v+.178,.995,v+.178,.015,"#e1c49a91");
          line(.006,v+.014,.995,v+.014,.011,"#6b381c68");
          for(j=0;j<7;j++){
            var px=r()*.78,py=v+.032+r()*.124;
            line(px,py,px+.216*r(),py,.008,pick(["#f6d39750","#512a1859"]));
          }
          if(r()<.5){
            var knot=.22+r()*.6;
            dot(knot,v+.1,.05,.021,"#71351462");dot(knot,v+.1,.023,.011,"#4821099c")
          }
          dot(.042,v+.1,.012,.012,"#542708bf");dot(.958,v+.1,.012,.012,"#542708bf")
        }
      }
      q.restore()
    }
    function blade(x,y,w,h,c,lean){
      q.fillStyle=c;q.beginPath();q.moveTo(x-w,y);q.quadraticCurveTo(x,y-h*.72,x+lean,y-h);
      q.quadraticCurveTo(x+w,y-h*.52,x+w,y);q.fill()
    }
    function tuft(x,y,s,flowers){
      dot(x+3,y+1,9*s,3.2*s,"#35391d4f");
      var color=pick(["#ffe989","#ffeed3","#ec9952","#f5ca60"]);
      for(var j=0;j<9;j++){
        var px=x+(r()-.5)*10*s,h=(5+12*r())*s,dx=(r()-.53)*10*s;
        blade(px,y,1.12*s,h,pick(j<5?["#343d28","#464f36","#4e5435"]:["#8c925f","#768454","#c2ba7b"]),dx);
        if(flowers&&j<3){
          dot(px+dx,y-h,2.2*s,2*s,color);
          dot(px+dx-.4,y-h-.5,.96*s,.95*s,"#fff7c7");
        }
      }
    }
    function pebble(x,y,s){
      dot(x+s*.56,y+s*.25,s*1.44,s*.57,"#53362455");
      dot(x,y,s,s*.68,"#796249");
      dot(x-.24*s,y-.27*s,s*.9,s*.56,pick(["#cdaf82","#b59a74","#d8c194"]));
      dot(x-.4*s,y-.5*s,s*.49,s*.25,"#ffedb1a0");
    }
    function stalks(){
      for(var i=0;i<20;i++){
        var u=(r()-.5)*1.03,v=(r()-.5)*1.06;
        var x=(u-v)*W,y=(u+v)*H,h=13+r()*21,dx=(r()-.4)*8;
        dot(x+4,y,6,2,"#62392444");
        blade(x,y,1.5,h,"#a66828",dx);
        blade(x,y,2,h*.52,pick(["#e3b044","#d19036","#b58332"]),dx-6);
        line(x-.72,y,x+dx-.78,y-h,1.1,"#ffdb77");
        dot(x+dx,y-h,2.3,6.4,pick(["#ffdf72","#eeb845","#f2be5e"]),dx*.042);
        dot(x+dx-.84,y-h-.75,.9,4.5,"#fff1a8",dx*.042);
      }
    }
    function flecks(f){
      var grass=f===GRASS,dirt=f===DIRT,water=f===WATER||f===SHALLOWS;
      if(water){
        diamond(0,0,W+1,H+.6,f===WATER?"#38636465":"#4d737780");
      }
      if(dirt||grass||f===SAND||water||f===FIELD){
        var palette=water?["#a7d0c647","#20587440","#96c9bc31"]:
          grass?["#a8ab7465","#303a2858","#656d3b59"]:["#533e2934","#dfc5903a","#ecdeb129"];
        for(var i=0;i<20;i++){
          var u=r()-.5,v=r()-.5;
          dot((u-v)*W,(u+v)*H,4+r()*11,water?.6+r()*2:1+r()*4,pick(palette),water?0:(r()-.5)*.32);
        }
      }
      if(!water)for(i=0;i<75;i++){
        u=r()-.5;v=r()-.5;
        dot((u-v)*W,(u+v)*H,.45+r()*2,.32+r()*.85,r()<.5?"#31261845":"#fff5cd64")
      }
      if(grass){
        for(i=0;i<18;i++){
          u=r()-.5;v=r()-.5;
          var x=(u-v)*W,y=(u+v)*H;
          blade(x,y,1.1,r()*6+1,pick(["#343b29bd","#bbb57eb2","#969e67c2"]),r()*8-4)
        }
        for(i=0;i<3;i++)tuft((r()-.5)*65,(r()-.5)*34,.48+r()*.6,r()<.15);
      }
      if(dirt&&r()<.54)tuft((r()-.5)*65,(r()-.5)*34,.56,false);
      if((grass||dirt||f===SAND)&&r()<.62){
        x=(r()-.5)*62;y=(r()-.5)*29;
        pebble(x,y,2+r()*3);pebble(x-5-r()*5,y+r()*4,1+r()*1.9);
      }
    }
    q.lineCap="round";
    for(var f=0;f<=SHALLOWS;f++)for(var i=0;i<N;i++){
      q.save();q.translate(SIZE*i+SIZE*.5,SIZE*f+SIZE*.5);q.beginPath();q.rect(-71,-71,142,142);q.clip();
      if(f===CROP)stalks();
      else {flooring(f);flecks(f)}
      q.restore()
    }
    var rug=canvas(256,256);
    q=rug.getContext("2d");q.scale(256,256);q.translate(.5,.5);q.scale(.96,.92);q.translate(-.5,-.5);
    carpet();atlas.rug=rug
  }
  function ink(q,i,f,x,y,extent){
    q.drawImage(atlas,i*SIZE,f*SIZE,SIZE,SIZE,x-extent,y-extent,extent*2,extent*2)
  }
  function bank(q,x,y,k){
    // 강 가장자리의 얕은 물과 잔물결
    var edges=[-MW,1,MW,-1],dx=[0,U,0,-U,0],dy=[-U*.5,0,U*.5,0,-U*.5];
    for(var d=0;d<4;d++){
      var neighbor=fl[k+edges[d]];
      if(neighbor!==SAND&&neighbor!==DIRT&&neighbor!==GRASS)continue;
      var ax=x+dx[d],ay=y+dy[d],bx=x+dx[d+1],by=y+dy[d+1];
      var r=mulberry(k*7+d);
      q.beginPath();q.moveTo(ax,ay);
      for(var i=1;i<9;i++){
        var u=i*.11,px=ax+(bx-ax)*u,py=ay+(by-ay)*u;
        q.lineTo(px+(x-px)*r()*.11,py+(y-py)*r()*.19)
      }
      q.lineTo(bx,by);
      q.strokeStyle="#8aded573";q.lineWidth=7;q.stroke();
      q.strokeStyle="#fffcdbb5";q.lineWidth=1.8;q.stroke();
      q.fillStyle="#efe8c67a";
      for(i=0;i<14;i++){
        var t=r();
        q.fillRect(ax+(bx-ax)*t+r()*10-6,ay+(by-ay)*t+r()*9-4,r()*3+1,r()+.2)
      }
    }
  }
  function bridge(q,x,y,k){
    q.save();q.transform(U,U*.5,-U,U*.5,x,y-U*.5);
    for(var d=0;d<2;d++){
      if(fl[k+(d?MW:-MW)]===BRIDGE)continue;
      var v=d?.92:0;
      q.fillStyle="#432b23";q.fillRect(-.012,v,.99,.098);
      q.fillStyle="#986339";q.fillRect(-.012,v-.015,1.01,.070);
      q.fillStyle="#deb06c";q.fillRect(-.012,v+.032,1.01,.022);
      for(var p=.12;p<1;p+=.72){
        q.beginPath();q.arc(p,v+.017,.032,0,Math.PI*2);q.fillStyle="#4c3c30";q.fill();
        q.beginPath();q.arc(p-.008,v+.023,.017,0,Math.PI*2);q.fillStyle="#a48660";q.fill()
      }
    }
    q.restore()
  }
  function chunk(a,b){
    var id=b*64+a,c=chunks.get(id);
    if(c){chunks.delete(id);chunks.set(id,c);return c}
    if(chunks.size>=cacheLimit){
      var oldest=chunks.keys().next().value;
      c=chunks.get(oldest);chunks.delete(oldest)
    }else c=canvas(U*chunkWidth+4,U*chunkHeight+4);
    var q=c.getContext("2d"),ox=2-a*chunkWidth*U,oy=2-b*chunkHeight*U;
    q.clearRect(0,0,c.width,c.height);
    q.save();q.transform(U,U*.5,-U,U*.5,ox,oy);q.drawImage(base,0,0);q.restore();
    var left=a*chunkWidth*.5,top=b*chunkHeight,midX=left+top,midY=top-left;
    for(var y=Math.max(0,midY-chunkWidth*.5-3);y<=Math.min(MH-1,midY+chunkHeight+3);y++)
      for(var x=Math.max(0,midX-3);x<=Math.min(MW-1,midX+chunkWidth*.5+chunkHeight+3);x++){
        var px=(x-y)*U+ox,py=(x+y+1)*U*.5+oy;
        if(px<-U*1.2||py<-U*1.2||px>c.width+U*1.2||py>c.height+U*1.2)continue;
        var k=I(x,y),f=fl[k];
        if(f===WATER&&(fl[k-1]!==WATER||fl[k+1]!==WATER))f=SHALLOWS;
        ink(q,(hash2(x+5,y+13)*N)|0,f,px,py,U*SIZE/(2*W));
        if(f===SHALLOWS)bank(q,px,py,k);
        if(f===BRIDGE)bridge(q,px,py,k);
        if(!OPT.low)streetPatina(q,U,px,py,k,f,x,y)
      }
    chunks.set(id,c);return c;
  }
  function terrain(){
    // 한 화면의 타일이 캐시 용량을 초과하지 않도록 넓은 화면에선 구역을 더 크게 묶는다.
    var ratio=Math.max(1,Math.ceil(CW/(HW*48)),Math.ceil(CH/(HW*32)));
    var next=12*ratio,unit=Math.max(8,Math.floor((OPT.low?32:48)/ratio));
    if(next!==chunkWidth||U!==unit){
      reset();chunkWidth=next;chunkHeight=8*ratio;U=unit
    }
    var stepX=chunkWidth*HW,stepY=chunkHeight*HW;
    cacheLimit=Math.min(26,(Math.ceil(CW/stepX)+1)*(Math.ceil(CH/stepY)+1)+4);
    for(var b=Math.floor(-OY/stepY);b*stepY+OY<CH;b++){
      for(var a=Math.floor(-OX/stepX);a*stepX+OX<CW;a++){
        var c=chunk(a,b),x=OX+a*stepX,y=OY+b*stepY;
        cx.drawImage(c,1,1,c.width-2,c.height-2,x-HW/U,y-HW/U,stepX+2*HW/U,stepY+2*HW/U)
      }
    }
  }
  function drawFloor(x0,y0,x1,y1){
    if(inCave())return grottoFloor(x0,y0,x1,y1);
    if(!atlas)bake();
    if(world!==BL)prepare();
    // 투명도 안개는 캐릭터 시야 계산과 같은 주기로만 갱신한다.
    if(maskFrame!==VST){
      maskFrame=VST;
      for(var k=0;k<NT;k++)mask.data[4*k+3]=Math.round(255*(1-tf(k)));
      fog.getContext("2d").putImageData(mask,0,0);
      var q=shade.getContext("2d");q.clearRect(0,0,shade.width,shade.height);
      q.save();q.transform(3,1.5,-3,1.5,MH*3,0);q.drawImage(fog,0,0);q.restore()
    }
    terrain();
    var extent=HW*SIZE/(2*W),scale=HW/W;
    var crops=[],sparkles=[];
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
      var px=(x-y)*HW+OX,py=(x+y+1)*HH+OY;
      if(px<-extent||px>CW+extent||py<-extent||py>CH+extent)continue;
      k=I(x,y);var f=fl[k];
      if(f===FIELD&&!(FG[k+"b"]>G.T))crops.push(px,py,(hash2(x+5,y+13)*N)|0);
      if(f===WATER&&!OPT.low)sparkles.push(px,py,hash2(x,y))
    }
    if(crops.length){
      for(var j=0;j<crops.length;j+=3){
        var sw=OPT.low?0:Math.sin(TM*1.6+crops[j+2]*.19)*scale*1.8;
        ink(cx,crops[j+2],CROP,crops[j]+sw,crops[j+1],extent)
      }
    }
    if(sparkles.length){
      cx.save();cx.lineCap="round";cx.strokeStyle="#cbfff2";cx.lineWidth=Math.max(.9,scale*1.4);
      for(j=0;j<sparkles.length;j+=3){
        var h=sparkles[j+2],phase=TM*1.66+h*34;
        var X=sparkles[j]+HW*(h-.5)+Math.sin(phase*.43)*HW*.18,Y=sparkles[j+1]+Math.cos(phase*.3)*HH*.35;
        cx.globalAlpha=.37+Math.sin(phase)*.36;
        cx.beginPath();cx.moveTo(X-12*scale,Y);cx.lineTo(X+3*scale,Y);
        cx.moveTo(X+6*scale,Y-4*scale);cx.lineTo(X+12*scale,Y-4*scale);cx.stroke()
      }
      cx.restore()
    }
    for(j=0;j<BL.length;j++){
      var b=BL[j];
      if(b.x1<x0||b.y1<y0||b.x0>x1||b.y0>y1)continue;
      var home=b.type==="home";
      if(!b.burnt&&!home&&b.type!=="synagogue"&&b.type!=="inn"&&(b.id%4!==2||b.type!=="house"))continue;
      var w=b.x1-b.x0-1,d=b.y1-b.y0-1;
      cx.save();cx.transform(HW,HH,-HW,HH,sx(b.x0+1,b.y0+1),sy(b.x0+1,b.y0+1));
      if(b.burnt){cx.fillStyle="#251d1ac2";cx.fillRect(0,0,w,d)}
      else {
        var rw=Math.min(w-.1,home?3.7:3.1),rh=Math.min(d-.08,home?2.9:2.1);
        cx.drawImage(atlas.rug,(w-rw)*.5,(d-rh)*.5,rw,rh)
      }
      cx.restore()
    }
    cx.drawImage(shade,OX-MH*HW,OY,(MW+MH)*HW,(MW+MH)*HH)
  }
  return drawFloor;
})();
/* Sun-baked limestone. Rasterize each masonry variant once at a fixed
   resolution, then composite cutaway sections in the ordinary depth pass. */
var stones=new Map(),roofOpacity=[], shadowTile;
var stonePalette=[
  ['#c1b199','#b69f83','#756454','#4c4038','#884838'],
  ['#d1caba','#c8bda3','#8a7f70','#615749','#34504b'],
  ['#bfa88e','#966c52','#674e41','#392c28','#843e30'],
  ['#a79f91','#978f7f','#625d53','#4b463e','#424c54'],
  ['#d7cab2','#c5b396','#847360','#59483e','#49625a'],
  ['#857770','#5f5651','#403a37','#262323','#352c29']
];
function stoneTile(style,side,opening,cut,tall,seed) {
  // A bounded resolution avoids re-baking every wall during a wheel zoom.
  var pxScale=Z*DPR;
  var w=stones.pixelWidth&&viewZoom!==viewTarget?stones.pixelWidth:Math.ceil(40*pxScale)+1,H=Math.ceil(w*78/40);
  if(stones.pixelWidth!==w){stones.clear();stones.pixelWidth=w}
  var key=[style,side,opening,cut,tall,seed].join('.'),pic=stones.get(key);
  if(pic)return pic;
  pic=document.createElement('canvas');pic.width=w;pic.height=H;
  var q=pic.getContext('2d'),p=stonePalette[style],rng=mulberry(371+seed*37+style*73),h=cut?5:tall?51:40;
  q.setTransform(w/40,0,0,H/78,w/2,H*65/78);
  function rect(x,y,w,z,c){q.fillStyle=c;q.fillRect(x,y,w,z)}
  function ink(x,y,r,c){q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,6.29);q.fill()}
  function top(z,sz,c){
    q.fillStyle=c;q.beginPath();q.moveTo(0,-z-8.5*sz);q.lineTo(17*sz,-z);
    q.lineTo(0,-z+8.5*sz);q.lineTo(-17*sz,-z);q.closePath();q.fill()
  }
  function face(f){q.transform(f?-1:1,.5,0,1,f?17:-17,0)}
  function panel(f){
    q.save(); face(f);
    var back=q.createLinearGradient(0,-h,0,0);back.addColorStop(0,p[3]);back.addColorStop(.15,p[f+1]);back.addColorStop(.7,p[f+1]);back.addColorStop(1,p[3]);
    rect(-.04,-h,17.1,h,back);
    if(!cut){
      // Revealed stone courses, chipped lime and timber under the coping.
      for(var row=0;row<h/4.5;row++) {
        var y=-4.5*(row+1);
        for(var x=row%2?-4:0;x<17;x+=8.5) {
          var w=Math.min(x+8.5,17)-Math.max(0,x),u=Math.max(0,x);
          if(row<2||rng()<(tall?.9:style===2?.65:.39)){
            rect(u,y,w-.22,4.14,rng()>.5?'rgba(40,36,29,.14)':'rgba(255,245,220,.105)');
            rect(u,y,w-.22,.27,'rgba(255,248,215,.35)');
            rect(u,y+3.95,w-.22,.3,'rgba(35,26,22,.24)');
          }
        }
      }
      for(var j=0;j<64;j++)rect(rng()*16.5,-rng()*h,.2+rng()*.5,rng()*.52,rng()>.5?'#34261c26':'#ffeecc44');
      adobeWear(q,h,style,seed,f,rng);
      if(style===2||seed===2){
        rect(.1,-h,1.65,h,'#4a3227');rect(.16,-h,1,h,'#674633');rect(.18,-h,.25,h,'#ae8868');
      }
      masonryStains(q,h,seed,style,f);
    }
    rect(0,-2.8,17.1,2.8,'#251d197b');rect(0,-2.8,17,.34,'#e5ceae5b');
    rect(0,-h,17.1,2.55,f?p[3]:p[2]);rect(0,-h,17,.5,p[0]);
    rect(0,-h+2.5,17,.8,'#34211999');
    if(!cut){
      rect(0,-h+3.2,17,1.35,f?'#3d2b27':'#805336');
      [2.3,10.8].forEach(function(t){rect(t-.3,-h+4,2.4,2.3,'#442d2299');rect(t,-h+3.4,2,1.85,'#664327');rect(t,-h+3.4,1.5,1.25,'#b27b4b')});
    }
    if(!cut&&opening&&f===side){
      var door=opening==='door'||opening==='lock',lo=door?0:-12,hi=door?-h*.79:-h*.75;
      rect(1,hi-2,15,lo-hi+2,'#543727');rect(2,hi,13,lo-hi,'#231f1d');
      rect(.3,hi-2.6,16.4,2.2,'#563624');rect(.3,hi-2.7,16.4,.45,'#b89067');
      if(door){
        for(var i=0;i<5;i++){
          rect(2.7+i*2.35,hi+1.5,2.15,lo-hi-1.5,i%2?'#624029':'#875638');
          rect(2.7+i*2.35,hi+1.6,.27,lo-hi-1.8,'#b78d59')
        }
        [-4,hi+6,hi+12].forEach(function(yy){
          rect(2,yy,12.7,1.45,'#403332');ink(3.4,yy+.6,.33,'#a69675');ink(13.4,yy+.6,.33,'#a69675')});
        rect(11,-15,2.9,4.4,'#44352d');ink(12.4,-13,1.1,'#fbd375');
        if(opening==='lock')rect(6.2,-15,4,3.2,'#e1b040')
      }else{
        if(opening==='window'){
          var g=q.createLinearGradient(0,hi,0,lo);g.addColorStop(0,'#171c1b');g.addColorStop(.55,'#38423f');g.addColorStop(1,'#809087');
          rect(2.4,hi+.65,12,lo-hi-.65,g);
          [5.7,10.3].forEach(function(x){rect(x,hi,.84,lo-hi,'#261f1b')});
          rect(2,hi+5,13,.9,'#261f1b');
          [1,13.6].forEach(function(x){rect(x,hi,2.5,lo-hi,p[4]);rect(x,hi,.4,lo-hi,'#e1cb8e88');rect(x,hi+3,2.5,.8,'#3c2922')})
        }
        rect(.65,lo,15.7,2,'#704b34');rect(.5,lo-.5,16,.88,'#b99b74')
      }
    }else if(!cut&&style!==5&&seed===1){
      for(var leaf=0;leaf<23;leaf++){
        var u=2+rng()*12,v=-h+4+rng()*(14-Math.abs(6-u)*1.5);
        ink(u+.3,v+.5,1.45,'#302d1e48');ink(u,v,.65+rng()*.72,['#36402c','#515d37','#323722','#757446'][leaf%4])
      }
    }
    q.restore()
  }
  panel(0);panel(1);top(h,1.008,p[0]);
  q.save();q.transform(1,.5,-1,.5,0,-h-8.5);
  rect(.3,.3,16.4,16.4,'#8c74652c');rect(.3,.4,16,.56,'#fff5d88a');rect(0,0,.53,17,'#fff5d7a4');
  rect(0,16.4,17,.65,'#493d3366');rect(16.45,0,.55,17,'#493d335d');
  if(!cut){rect(8,0,.21,16.8,'#5b372931');for(var j=0;j<34;j++)rect(rng()*16,rng()*16,.3+rng()*.8,.4,'#5a4a415c');
    for(j=0;j<12;j++){var v=rng()*15;rect(v,.11,.51+rng()*1.6,rng()*1.52,'#824e3240')}
    if(seed===4){rect(7,5,3,.26,'#62493665');rect(9.7,5,1.2,.84,'#62493665');rect(10.6,5.7,1.6,.3,'#6249366e')}}
  if(!cut)capStoneWear(q,seed,style);
  if(cut){
    rect(-.01,.01,17,17,'#211e1c8c');
    rect(1,1,15,15,'#eee0ba27');rect(7.9,0,.42,17,'#56382052');
    for(var j=0;j<15;j++)rect(rng()*16,rng()*16,.4+rng()*1.1,.45,'#34242b51')
  }
  if(cut&&opening){
    var win=opening==='window';
    if(side){q.translate(17,0);q.rotate(Math.PI/2)}
    rect(0,2,17,13,'#4c3227');rect(1,3,15,11,win?'#4d746f':'#643a25');
    for(var bar=0;bar<5;bar++){
      rect(1.4+bar*2.88,3.5,2.6,10,win?'#304b49':'#9a5a31');
      rect(1.4+bar*2.88,3.5,.55,10,win?'#65988b':'#d89955')
    }
    rect(1,4,15,1.2,'#32231dd0');rect(1,11.5,15,1.2,'#32231dd0');
    if(win)rect(.5,7.6,16,1.6,'#d1ac75')
  }
  q.restore();
  stones.set(key,pic);return pic
}
function isCut(k,x,y,pb){
  var d=x+y+1-P.x-P.y,u=x-y-P.x+P.y;
  if(d>.09&&d<(st[k]===TWALL?7.5:6.1)&&Math.abs(u)<2.18)return true;
  if(pb<0||bid[k]!==pb)return false;
  var b=BL[pb];return y===b.y1||x===b.x1||d>.15&&x!==b.x0&&y!==b.y0
}
function buildingPass(x0,y0,x1,y1){
  var pb=bid[I(P.x|0,P.y|0)],i,k;
  if(!shadowTile){
    shadowTile=document.createElement('canvas');shadowTile.width=144;shadowTile.height=72;
    var q=shadowTile.getContext('2d');q.scale(1,.5);
    var g=q.createRadialGradient(72,72,0,72,72,72);g.addColorStop(0,'#100e0ef2');g.addColorStop(.5,'#17171bb0');g.addColorStop(1,'#14171800');q.fillStyle=g;q.fillRect(0,0,144,144)
  }
  for(i=0;i<BL.length;i++){
    var b=BL[i],dx=Math.max(0,b.x0-P.x,P.x-b.x1-1),dy=Math.max(0,b.y0-P.y,P.y-b.y1-1);
    var target=pb===i||b.burnt||dx*dx+dy*dy<4.55?0:1;
    if(roofOpacity[i]==null)roofOpacity[i]=target;
    else roofOpacity[i]+=clamp(target-roofOpacity[i],-7.9*frameTime,5.2*frameTime);
    if(roofOpacity[i]<.01)roofOpacity[i]=0;
  }
  cx.save();cx.beginPath();
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
    k=I(x,y);var s=st[k];if(!wallish(s))continue;
    var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5);
    if(px<-4*HW||px>CW+2*HW||py<-2*HW||py>CH+2*HW)continue;
    if(s!==DOORO&&s!==GATEO&&s!==DOORB&&s!==GATEB)
      cx.drawImage(shadowTile,px-1.53*HW,py-.765*HW,3.06*HW,1.53*HW);
  }
  cx.restore();
  visionSun(hourF())
}
function roofTile(x,y,b,opacity){terraceTile(x,y,b,opacity)}
function drawStruct(k,x,y,pb){if(fortDraw(k,x,y,pb))return;
  var s=st[k],f=tf(k),b=bid[k],B=b>=0?BL[b]:null;
  if(s===TWALL&&inCave())return grottoWall(k,x,y);
  if(s===TREE||s===THICK||s===ROCK||s===BUSH||s===STUMP){drawTree(k,x,y,f,s===THICK?3:0,null);return}
  if(s===FURN&&oid[k]>=0){drawObj(OB[oid[k]],x,y,f);return}
  if(s===FENCE){
    box(x+.4,y+.4,x+.6,y+.6,0,15*Z,'#bb986e','#6d4f36','#634332');
    for(var j=0;j<2;j++){
      var z=(4+6*j)*Z;
      if(st[k+1]===FENCE)box(x+.5,y+.45,x+1.5,y+.55,z,z+2.4*Z,'#a67a52','#715038','#5e382f');
      if(st[k+MW]===FENCE)box(x+.45,y+.5,x+.55,y+1.5,z,z+2.4*Z,'#a67a52','#715038','#5e382f')
    }
    return
  }
  var side=wallFace(k),cut=isCut(k,x,y,pb),tall=s===TWALL||s===GATE,lv=barLv(k),style=B?B.sty:3,
      h=cut?5*Z:tall?51*Z:40*Z,px=sx(x+.5,y+.5),py=sy(x+.5,y+.5);
  if(s===DOORO||s===DOORB||s===GATEO||s===GATEB||s===WINB){
    var postH=s===DOORO||s===GATEO?h:5*Z;
    for(var m=0;m<2;m++){
      var a=.86*m;
      if(!side)box(x+a,y+.4,x+a+.14,y+.6,0,postH,'#fac585','#795436','#613623');
      else box(x+.4,y+a,x+.6,y+a+.14,0,postH,'#fac585','#795436','#613623')
    }
    if(s===DOORO||s===GATEO){
      if(!side)box(x+.02,y+.52,x+.13,y+1.35,0,h*.87,'#b69973','#764020','#8d502f');
      else box(x+.52,y+.02,x+1.35,y+.13,0,h*.87,'#b69973','#764020','#8d502f');
      if(!cut){
        cx.save();
        cx.translate(sx(x+(side?.52:.13),y+(side?.13:.52)),sy(x+(side?.52:.13),y+(side?.13:.52)));
        cx.transform(side?Z:-Z,.5*Z,0,Z,0,0);
        for(var n=0;n<5;n++){
          cx.fillStyle=n%2?'#5c3e2d':'#795436';cx.fillRect(n*2.8,-h*.855/Z,2.54,h*.855/Z);
          cx.fillStyle='#b08761';cx.fillRect(n*2.8,-h*.855/Z,.28,h*.855/Z)
        }
        cx.fillStyle='#3b2e2a';cx.fillRect(0,-h*.75/Z,14,1.23);cx.fillRect(0,-4,14,1.23);
        circ(11,-h*.4/Z,1.15,'#e0b566');cx.restore()
      }
    }
  }else{
    var op=s===DOOR||s===GATE?(lck[k]?'lock':'door'):s===WIN?'window':'';
    var pic=stoneTile(style,op?side:0,op,cut,tall,cut?0:Math.floor(hash2(x+3,y+17)*5));
    if(viewZoom!==viewTarget)cx.drawImage(pic,px-20.18*Z,py-65.5*Z,40.36*Z,78.6*Z);
    else cx.drawImage(pic,Math.round(px*DPR-pic.width/2)/DPR,Math.round(py*DPR-pic.height*65/78)/DPR,pic.width/DPR,pic.height/DPR);
    if(B&&!cut&&op&&op!=="window"&&(x===B.x0||x===B.x1||y===B.y0||y===B.y1))paintedSeal(B.type,side,px,py,h);
    if(!cut&&op==='window'&&!lv&&!opaque(k)){
      windowGlass(k,px,py,side,h);
      if(B&&b===pb&&!B.burnt&&!inCave()&&!OPT.low&&visionClear(P.x,P.y,x,y)){
        windowAir(x,y,side,px,py,B,dayCast);
        if(moonCast.power>.02)windowAir(x,y,side,px,py,B,moonCast)
      }
    }
    if(tall&&!cut&&(x+y)%2===1)box(x+.13,y+.13,x+.87,y+.87,h,h+7*Z,'#bba88b','#907e6d','#6f5c4d');
    if(s===TWALL&&!cut&&((x===46||x===49)&&(y===TY0||y===TY1)||(y===46||y===49)&&(x===TX0||x===TX1)))
      cityStandard(px,py-h,x===TX0||x===TX1);
    if(cut&&op==='door'||cut&&op==='lock'){
      cx.save();cx.translate(px,py-h);cx.scale(Z*.69,Z*.69);cx.strokeStyle='#ffda8a';cx.lineWidth=1.7;
      cx.strokeRect(-4,-7,8,12);circ(2,0,.95,'#ffdb93');cx.restore()
    }
    if(B&&B.prot&&(s===WIN||s===WINB))fq(x,y,side,.45,.56,h*.2,h*.82,'#d02d26')
  }
  if(lv>0)for(var i=0;i<lv;i++){
    var z0=cut?i*2*Z:h*(.18+i*.24);
    fq(x,y,side,-.04,1.04,z0,z0+(cut?2:5)*Z,'#6e3d23');
    fq(x,y,side,-.04,1.04,z0+.75*Z,z0+(cut?2:5)*Z,'#bf824b')
  }
}
// Cycles renders, 30° orthographic, 100 px / world unit. The feet of each
// miniature are at (160,256) within a 320 px square in blender/props.py.
var propAtlas;
function preloadProps(){
  if(propAtlas)return;
  propAtlas=new Image();
  propAtlas.decoding="async";
  propAtlas.src="survival/art/props.webp";
  nookAtlas=new Image();nookAtlas.decoding="async";nookAtlas.src="survival/art/nook.webp"
}

var propSprite = (function(){
  var indices = Object.create(null), dim, shadow, glow;
  [
    "chest","open","wchest","holy","cavebox","jar","jug","bed",
    "shelf","smith","carp","scrollbox","table","bench","anvil","logs",
    "oven","mill","press","campfire","menorah","well","barrel","dry",
    "stall0","stall1","stall2","bundle","cart","camel","stash","rock",
    "stump","rocks","bush","briar","bloom","cypress","thick","wild",
    "fig","figBare","olive","oliveBare","pomeg","pomegBare","vine","vineBare",
    "date","dateBare","oak","pine","amber","elm","cedar","golden"
  ].forEach(function(name,index){indices[name]=index});

  function blurDisc(color){
    var c=document.createElement("canvas");
    c.width=c.height=96;
    var q=c.getContext("2d"),g=q.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,color+"1)");g.addColorStop(.46,color+".62)");g.addColorStop(1,color+"0)");
    q.fillStyle=g;q.fillRect(0,0,96,96);
    return c
  }
  // Grade the original plaster, fabric and foliage together once, with a
  // smaller texture for constrained devices. Icons keep their original atlas.
  var daylight;
  function patina(){
    if(daylight)return daylight;
    daylight=document.createElement("canvas");
    daylight.width=OPT.low?1280:1920;daylight.height=daylight.width*7/8;
    var q=daylight.getContext("2d");
    if("filter" in q)q.filter="saturate(46%) brightness(82%) contrast(127%)";
    q.drawImage(propAtlas,0,0,daylight.width,daylight.height);
    if(!("filter" in q)){
      q.globalCompositeOperation="source-atop";q.fillStyle="rgba(36,38,37,.32)";
      q.fillRect(0,0,daylight.width,daylight.height)
    }
    marketCanvas(q,daylight.width/2560);
    if(!OPT.low)orchardLeaves(q);
    return daylight
  }
  // Keep one small, pre-tinted atlas for the explored area. No per-object
  // pixel reads, CSS filters or temporary canvases during normal gameplay.
  function memory(){
    if(!dim){
      dim=document.createElement("canvas");dim.width=1280;dim.height=1120;
      var q=dim.getContext("2d");
      q.drawImage(patina(),0,0,dim.width,dim.height);
      q.globalCompositeOperation="source-atop";
      q.fillStyle="rgba(15,25,31,.42)";q.fillRect(0,0,dim.width,dim.height)
    }
    return dim
  }
  return function(id,x,y,scale,f,alpha,width,height,icon){
    if(!propAtlas)preloadProps();
    var extra=id==="ajar"||id==="shut"||id==="under";
    var index=extra?(id==="ajar"?0:id==="shut"?1:2):indices[id],z=scale*Z,w=width*z,h=height*z;
    if(!shadow)shadow=blurDisc("rgba(15,15,17,");
    if(!OPT.low&&f>.7&&dayCast.power>.02){
      var sx0=(dayCast.x-dayCast.y)*h*.25,sy0=(dayCast.x+dayCast.y)*h*.125;
      cx.globalAlpha=dayCast.power*alpha;
      cx.drawImage(shadow,x+sx0-w*1.38,y+sy0-w*.58,w*2.76,w*1.16)
    }
    cx.globalAlpha=.83*alpha;
    cx.drawImage(shadow,x-w*1.37,y-w*.58,w*2.74,w*1.19);
    cx.globalAlpha=alpha;
    if(extra||propAtlas.naturalWidth&&propAtlas.complete&&index!==undefined){
      var atlas=extra?nookImage(f<.86):f<.86?memory():patina(),mul=atlas.width/(extra?960:2560);
      if(f<.4)cx.globalAlpha*=.62;
      // Crop the larger transparent margins around low furniture.
      var low=height<36, pad=low?47:3, top=low?72:3;
      var m=.24*z, sw=320-2*pad, sh=317-top;
      cx.drawImage(atlas,(index%8*320+pad)*mul,((index>>3)*320+top)*mul,sw*mul,sh*mul,
        x-(160-pad)*m,y-(256-top)*m,sw*m,sh*m)
    }else{
      // Network/offline fallback keeps obstacles and interactables legible.
      drawEmo(icon,x,y-h*.45,Math.min(34,Math.max(14,height))*z,alpha*f)
    }
    cx.globalAlpha=1;
    if(id==="menorah"||id==="oven"){
      if(!glow)glow=blurDisc("rgba(255,148,38,");
      cx.globalAlpha=alpha*f*(.35+.045*Math.sin(TM*8+x));
      if(id==="menorah")cx.drawImage(glow,x-20*z,y-39*z,40*z,22*z);
      else cx.drawImage(glow,x-16*z,y-15*z,16*z,23*z);
      cx.globalAlpha=1
    }
  }
})();

function propFade(tx,ty,r,high){
  // Blend out only where the sprite would actually cover the player's body.
  var dx=Math.abs((tx-ty)-(P.x-P.y))*17, dy=(tx+ty+1-P.x-P.y)*8.5;
  if(dy<=0||dx>=r+6||dy>high+4)return 1;
  return 1-.73*clamp((r+6-dx)/9,0,1)*clamp((high+4-dy)/10,0,1)
}

function propGlint(x,y,t,big){
  if(!detailedCues())return;
  var pulse=Math.sin(t)*.5+.5,r=(big?3.4:1.9)*Z*(.76+.29*pulse);
  cx.save();cx.lineJoin="round";
  cx.globalAlpha=.68+pulse*.32;
  cx.beginPath();cx.moveTo(x-r,y);cx.lineTo(x-.21*r,y-.23*r);
  cx.lineTo(x,y-1.28*r);cx.lineTo(x+.22*r,y-.23*r);
  cx.lineTo(x+r,y);cx.lineTo(x+.22*r,y+.23*r);
  cx.lineTo(x,y+1.28*r);cx.lineTo(x-.21*r,y+.23*r);cx.closePath();
  cx.strokeStyle="rgba(91,50,18,.85)";cx.lineWidth=1.12*Z;cx.stroke();
  cx.fillStyle=big?"#ffdf68":"#fff2b2";cx.fill();cx.restore()
}

var propTrees=["oak","pine","cypress","golden","elm","oak","cedar","pine","elm","cypress","amber"];
function drawTree(k,tx,ty,f,kind,o){
  var x=sx(tx+.5,ty+.5), y=sy(tx+.5,ty+.5), s=st[k], v=hash2(tx+8,ty+36);
  var id, z=.9+.22*hash2(tx+12,ty-8), r=16, h=56, icon="🌳";
  if(o){
    id=o.k+(o.rp<=G.T?"":"Bare");
    if(o.k==="vine"){h=24;r=11}
    if(o.k==="date")icon="🌴"
  }else if(s===STUMP){id="stump";r=6;h=10;icon="🪵"}
  else if(s===ROCK){id=v<.5?"rock":"rocks";r=11;h=16;icon="🪨"}
  else if(s===BUSH){id=v<.42?"bush":v<.78?"briar":"bloom";r=10;h=14;icon="🌿"}
  else if(kind===3)id=v<.57?"thick":"wild";
  else id=propTrees[(v*propTrees.length)|0];
  var alpha=h<20?1:propFade(tx,ty,(r+1)*z,(h+6)*z);
  propSprite(id,x,y,z,f,alpha,r,h,icon);
  if(o&&o.rp<=G.T&&f>.92&&alpha>.72&&detailedCues()){
    propGlint(x+5*Z,y-(h*.61+Math.sin(TM*2+v))*z*Z,TM*3+v,false)
  }
}

var propSize={
  chest:[11,18],open:[11,25],wchest:[11,18],holy:[11,18],cavebox:[11,18],
  jar:[7,19],jug:[9,18],bed:[16,19],shelf:[12,37],carp:[12,36],smith:[12,34],
  scrollbox:[12,34],table:[13,23],bench:[10,14],anvil:[10,22],logs:[12,20],
  oven:[12,23],mill:[10,16],press:[13,23],campfire:[11,10],menorah:[7,30],
  well:[17,44],barrel:[9,18],dry:[9,18],stall:[16,49],bundle:[9,20],
  cart:[16,26],camel:[18,24],stash:[10,6]
};
function drawObj(o,tx,ty,f){
  var t=o.t,x=sx(tx+.5,ty+.5),y=sy(tx+.5,ty+.5),v=hash2(tx,ty);
  if(t==="ftree"){drawTree(-1,tx,ty,f,0,o);return}
  if(t==="stash"&&!o.rev&&!o.dug)return;
  if(t==="npcT"||t==="npcW"){
    var standing=t==="npcW";
    drawHuman({x:tx+.5,y:ty+.5,fa:standing?Math.atan2(P.y-ty-.5,P.x-tx-.5):.6,lie:standing?0:1});
    if(!o.done&&f>.92)halo("!",x,y-(standing?42:19)*Z,"#ffdc81",13);
    return
  }
  if(t==="stash"&&o.dug)t="holy";
  if(t==="jar"&&v<.34)t="jug";
  if(o.basket)return drawBasket(o,x,y,f);
  if(t==="barrel"&&!(o.w>=1))t="dry";
  if((t==="chest"||t==="wchest"||t==="cavebox"||t==="holy")&&o.inv&&!o.inv.length)t="open";
  var size=propSize[t]||[10,18], w=size[0],h=size[1],alpha=h>=16?propFade(tx,ty,w,h):1;
  var id=t==="stall"?"stall"+Math.floor(v*3):t, def=OT[o.t];
  var cover=hiding()&&hideObject(),occupied=cover===o;
  if(occupied)alpha=1;
  else if(cover){
    // The camera now looks at the hiding place, although the player still
    // occupies the entrance. Soften only furniture in front of the hideout.
    var u=tx-cover.x,v=ty-cover.y;
    alpha=u+v>0&&8.5*(u+v)<h+5&&17*Math.abs(u-v)<w+13?.39:1
  }
  if(nookAtlas&&nookAtlas.complete&&nookAtlas.naturalWidth){
    if(t==="shelf"&&closet(o)){id=occupied?"shut":"ajar";h=42;w=15}
    else if(t==="bed"&&occupied)id="under"
  }
  propSprite(id,x,y,1,f,alpha,w,h,def?def.ic:"📦");
  if(t==="stall"&&v>.42&&!OPT.low)marketFringe(x,y,id,alpha,f);
  if(t==="well"&&(o.dry||wellPoisoned())&&f>.9&&alpha>.75)halo(o.dry?"마른 우물":"독이 든 우물",x,y-48*Z,o.dry?"#ffd9a3":"#ffab88",9);
  if(!occupied&&f>.9&&alpha>.75&&o.inv&&o.inv.length&&!o.srch&&detailedCues()){
    var gold=t==="holy"||t==="stash", a=TM*2.45+v*14;
    if(gold||Math.abs(P.x-tx-.5)+Math.abs(P.y-ty-.5)<6){
      propGlint(x,y-(h+2.5+1.05*Math.sin(a))*Z,a,gold)
    }
  }
  if(t==="campfire"&&o.fuel>0){
    cx.save();cx.translate(x,y-4*Z);cx.scale(Z,Z);
    for(var i=0;i<4;i++){
      var b=(i-1.5)*2.6, phase=TM*10+i*4, hh=10+4*Math.sin(phase)+i;
      cx.beginPath();cx.moveTo(b-3,1);
      cx.bezierCurveTo(b-5,-5,b+1,-7,b+2*Math.cos(phase),-hh);
      cx.bezierCurveTo(b+1,-6,b+6,-2,b+2,1);
      cx.fillStyle=i===1?"#fff4ae":i===2?"#ffcf47":"#ec6729";cx.fill()
    }
    cx.restore()
  }
}

function drawGround(g){var px=sx(g.x,g.y),py=sy(g.x,g.y);if(g.fg){if(groundStillLife(g,px,py))return;var tw=.5+.5*Math.sin(TM*4+g.x*7);circ(px,py-2*Z,(1.2+tw)*Z,"rgba(255,250,210,"+(.5+tw*.4)+")");drawEmo(IT[g.it.id].ic,px,py-5*Z,10*Z,.9);return}if(g.it.id==="manna"){var t=TM*2+g.x;for(var i=0;i<4;i++){var a=i*1.7+g.y;ell(px+Math.cos(a)*4*Z,py+Math.sin(a)*2*Z,2.4*Z,1.4*Z,"rgba(250,248,236,.95)")}if(Math.sin(t)>.7)circ(px,py-3*Z,1.2*Z,"#fff");return}
  if(groundStillLife(g,px,py))return;
  ell(px,py,6*Z,3*Z,"rgba(0,0,0,.22)");drawEmo(IT[g.it.id].ic,px,py-6*Z-Math.sin(TM*2+g.x*3)*1.2*Z,13*Z)}
/* 효과 */
function part(x,y,c,n,sp){
  if(OPT.low)n=Math.ceil(n/2);
  for(var i=0;i<n&&FX.length<(OPT.low?42:105);i++){
    var a=Math.random()*6.28,v=Math.random()*sp;
    FX.push({k:"p",x:x,y:y,z:10+Math.random()*12,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
      vz:10+Math.random()*30,t:0,max:.36+Math.random()*.33,c:c});
  }
}
function combatArc(a,half,r,id,combo){
  var hue=id==="push"?"#a0e8ef":id==="sword"?"#87eeff":combo===3?"#ffb343":
    id==="ehud"||id==="axe"?"#dcfaff":"#ffe3ae";
  FX.push({k:"arc",x:P.x,y:P.y,t:0,max:combo===3?.28:.185,aim:a,half:half,r:r,
    hue:hue,id:id,combo:combo,cuts:handStops(a,half,r)});
}
function combatImpact(e,amount,kind,big){
  var hurt=kind==="hurt",hue=hurt?"#ff8064":kind==="parry"?"#95edff":kind==="sneak"?"#a8f5d8":
      big?"#ffd564":kind==="sword"||kind==="arrow"?"#bcf5ff":"#fff4d8";
  var label=kind==="precision"?"정조준 ":kind==="down"?"마무리 ":kind==="break"?"저지 ":kind==="sneak"?"기습 ":kind==="parry"?(armedForStrike()?"반격":"저지"):kind==="finish"?"강타 ":hurt?"−":"";
  if(label&&!hurt&&FX.some(function(f){return f.k==="impact"&&f.t===0&&f.kind===kind}))label="";
  FX.push({k:"impact",t:0,max:big?.59:.43,target:e,x:e.x,y:e.y,amount:label+(amount||""),kind:kind,
           hue:hue,big:!!big,rot:Math.random()*6.28,low:kind==="down"||e.fall>0&&!big,hurt:hurt});
}
function updFX(dt){
  for(var i=FX.length-1;i>=0;i--){
    var f=FX[i],timeLeft=f.max-f.t;f.t+=dt;
    if(f.k==="p"){f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vz-=42*dt}
    else if(f.k==="pj"){
      if(volleyStep(f,Math.min(dt,timeLeft))){FX.splice(i,1);continue}
      if(!f.roman&&f.t>=f.max)dropAmmo(f,f.x,f.y,.85)
    }
    else if(f.k==="jar"){
      var p=Math.min(1,f.t/f.max);
      f.x=f.sx+(f.ex-f.sx)*p;f.y=f.sy+(f.ey-f.sy)*p;
      if(p>=1){FX.splice(i,1);gideonBoom(f.ex,f.ey);continue}
    }
    if(f.t>=f.max)FX.splice(i,1)
  }
}
function dropAmmo(f,x,y,ch){
  if(Math.random()<ch&&inb(x|0,y|0)&&!solidXY(x|0,y|0))GI.push({x:x,y:y,it:{id:f.am,n:1}});
}
function drawArc(f){
  var p=f.t/f.max,z=Z,heavy=f.combo===3,push=f.id==="push",dir=f.combo===2?1:-1;
  var head=Math.min(1,.5+p*1.45),tail=Math.max(0,(p-.08)*1.09);
  var x=sx(f.x,f.y),y=sy(f.x,f.y)-(push?13:17)*z;
  var rad=HW*1.4142*f.r*(push?.62+.38*Math.min(1,p*3.5):1),tipRad=rad*handRadius(f,0);
  var girth=(heavy?8:push?4.6:3.8)*z*(1-.53*p);
  cx.save();cx.translate(x,y);
  var style=MOVES[f.id]&&MOVES[f.id][6];
  if(!heavy&&(style==="thrust"||style==="smash")){
    var end=f.aim+Math.PI*.25,dx=Math.cos(end)*tipRad,dy=Math.sin(end)*tipRad*.5;
    var stab=style==="thrust",u=stab?dx*.22:dx*.68,v=stab?dy*.22:dy-27*z;
    cx.translate(u,v);cx.rotate(Math.atan2(dy-v,dx-u));
    var len=hyp(dx-u,dy-v),width=(stab?2.2:4.7)*z*(1-p);
    cx.globalAlpha=1-p;cx.beginPath();cx.moveTo(len*p,0);
    cx.lineTo(len*.86,-width);cx.lineTo(len,0);cx.lineTo(len*.86,width);
    cx.closePath();cx.fillStyle=f.hue;cx.fill();
    cx.beginPath();cx.moveTo(len*p,0);cx.lineTo(len,0);cx.strokeStyle="#fff9e9";cx.lineWidth=z;cx.stroke();
    cx.restore();return;
  }
  // Blade trail is an isometric tapered ribbon, traced in opposite directions on each swing.
  function ribbon(width,color,alpha){
    cx.beginPath();
    for(var pass=0;pass<2;pass++){
      for(var i=0;i<=16;i++){
        var q=pass?1-i/16:i/16;
        var a=f.aim+Math.PI*.25+dir*f.half*(2*(tail+(head-tail)*q)-1);
        var offset=dir*(2*(tail+(head-tail)*q)-1);
        var r=Math.max(0,rad*handRadius(f,offset)-(pass?Math.pow(Math.max(0,Math.sin(Math.PI*q)),.68)*width:0));
        var x0=Math.cos(a)*r,y0=Math.sin(a)*r*.5+(q-.45)*(heavy?8:4)*z;
        if(!i&&!pass)cx.moveTo(x0,y0);else cx.lineTo(x0,y0);
      }
    }
    cx.closePath();cx.globalAlpha=alpha*(1-p);cx.fillStyle=color;cx.fill();
  }
  // x-y projects as sqrt(2) cos(a + π/4) and x+y as sqrt(2) sin(a + π/4).
  if(!OPT.low)ribbon(girth*2.1,f.hue,.35);
  ribbon(girth,f.hue,.95);ribbon(girth*.42,"#fffef6",1);
  if(heavy){
    var endX=Math.cos(f.aim+Math.PI*.25)*tipRad,endY=Math.sin(f.aim+Math.PI*.25)*tipRad*.5;
    cx.fillStyle="#fffae4";cx.globalAlpha=.85*(1-p);
    cx.beginPath();cx.moveTo(0,-27*z);cx.quadraticCurveTo(endX,-32*z,endX,endY+13*z);
    cx.quadraticCurveTo(endX-5*z,-25*z,0,-27*z);cx.fill();
  }
  cx.restore();
}
function drawCombatHud(){
  if(!P||!G)return;
  cx.save();
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead)continue;
    if(e.nocking&&e.wind>0)romanWarning(e);
    if(!visE(e))continue;
    var d=ET[e.t],x=sx(e.x,e.y),y=sy(e.x,e.y),z=Z;
    if(e.contact&&e.wind>0&&e.contact.grab)halo("붙잡기",x,y-(e.t==="brute"?52:39)*z,"#ffd794",10);
    if(e.nocking&&e.wind>0){
      var p=1-e.wind/e.windMax;
      cx.beginPath();
      cx.ellipse(x,y,15*z,7.5*z,0,-Math.PI*.5,(2*p-.5)*Math.PI);
      cx.strokeStyle=e.lineX!=null?"#ff7150":"#ffcd79";cx.lineWidth=1.7*z;cx.stroke();
    }
    if(e.woundT>0&&e.hp>0&&e.hp<d.hp){
      var length=(e.t==="brute"?25:17)*z,top=y+5*z;
      cx.globalAlpha=clamp(e.woundT*2,0,1);cx.fillStyle="rgba(30,15,19,.84)";
      cx.fillRect(x-length/2-z*.5,top-z*.5,length+z,z*2.55);
      cx.fillStyle="#ff7760";cx.fillRect(x-length/2,top,length*e.hp/d.hp,z*1.55);
      cx.globalAlpha=1;
    }
  }
  fightHud();
  var labels=[];
  for(i=FX.length-1;i>=0;i--){
    var f=FX[i];
    if(f.k==="arc"){drawArc(f);continue}
    if(f.k!=="impact")continue;
    if(f.from!=null)contactDirection(f);
    var t=f.t/f.max,target=f.target,scale=f.big?1.37:1;
    var height=target.t==="brute"?45:f.low?17:39;
    if(f.hurt||visE(target)){f.x=target.x;f.y=target.y}
    x=sx(f.x,f.y);y=sy(f.x,f.y);z=Z;
    if(f.t<.22){
      var life=f.t/.22;
      cx.save();cx.translate(x,y-height*.46*z);cx.rotate(f.rot);cx.scale(z*scale,z*scale);
      cx.globalAlpha=.86*(1-life);
      cx.fillStyle=f.hue;
      var rays=OPT.low?6:f.big?12:9;
      for(var j=0;j<rays;j++){
        cx.rotate(2*Math.PI/rays);
        var start=2+life*11,end=start+(j%2?6:12)*(1-life*.45);
        cx.beginPath();cx.moveTo(start,-1.65);cx.lineTo(end,0);cx.lineTo(start,1.65);cx.fill();
      }
      if(!OPT.low){
        cx.globalAlpha=.56*(1-life);cx.strokeStyle=f.hue;cx.lineWidth=2.4*(1-life);
        cx.beginPath();cx.arc(0,0,5+12*life,0,Math.PI*2);cx.stroke();
      }
      cx.globalAlpha=1-life;circ(0,0,Math.max(0,4.3-life*6),"#fffef2");
      cx.restore();
    }
    if(!f.amount)continue;
    cx.globalAlpha=clamp((1-t)*3,0,1);
    var rise=(4+11*(1-(1-t)*(1-t)))*z;
    var fy=y-height*z-rise,fs=(f.big?11.3:9.7)*(1+.18*Math.sin(Math.PI*Math.min(1,t*4)));
    var h=fs*Math.max(1,z*.9),w=h*(f.amount.length*.32+.15);
    // Newest hit stays anchored to its target. Move older, overlapping numbers just above it.
    for(var pass=0;pass<3;pass++){
      var prevY=fy;
      for(var a=0;a<labels.length;a++){
        var near=labels[a];
        if(Math.abs(x-near.x)<w+near.w&&Math.abs(fy-near.y)<Math.max(h,near.h))fy=near.y-near.h-1;
      }
      if(fy===prevY)break;
    }
    labels.push({x:x,y:fy,w:w,h:h});
    halo(f.amount,x,fy,f.hue,fs);
  }
  cx.restore();
}
function drawFX(f){
  var px=sx(f.x,f.y),py=sy(f.x,f.y);
  if(f.k==="p"){cx.globalAlpha=Math.max(0,1-f.t/f.max);circ(px,py-f.z*Z,1.45*Z,f.c);cx.globalAlpha=1}
  else if(f.k==="pj"){
    volleyDraw(f,px,py)
  }
  else if(f.k==="shaft")volleyImpact(f,px,py);
  else if(f.k==="jar"){var p=f.t/f.max,hz=Math.sin(p*Math.PI)*40*Z;drawEmo("🏺",px,py-10*Z-hz,12*Z);circ(px+4*Z,py-16*Z-hz,2.5*Z,"rgba(255,160,60,.9)")}
  else if(f.k==="ring"){var r=f.r*(f.t/f.max)*HW*1.4;cx.strokeStyle="rgba("+f.c+","+(1-f.t/f.max)+")";cx.lineWidth=3*Z;cx.beginPath();cx.ellipse(px,py,Math.max(1,r),Math.max(1,r*.5),0,0,6.28);cx.stroke()}
  else if(f.k==="flash"){var q=1-f.t/f.max;var gg=cx.createRadialGradient(px,py,0,px,py,6*HW);gg.addColorStop(0,"rgba(255,250,220,"+q+")");gg.addColorStop(1,"rgba(255,220,120,0)");cx.fillStyle=gg;cx.fillRect(px-6*HW,py-6*HW,12*HW,12*HW)}}
/* 장면 */
var DL=[];
function draw(){var nk=nightK();TM=performance.now()/1000;FRM++;
  cx.setTransform(DPR,0,0,DPR,0,0);cx.fillStyle="#0b0d16";cx.fillRect(0,0,CW,CH);if(!G||!P)return;
  if(fpActive()){fpDraw();return}
  cameraStep(frameTime);
  var c1=s2w(0,-WH*2),c2=s2w(CW,-WH*2),c3=s2w(0,CH+HH*2),c4=s2w(CW,CH+HH*2);
  var x0=Math.max(0,Math.floor(Math.min(c1[0],c2[0],c3[0],c4[0]))-1),x1=Math.min(MW-1,Math.ceil(Math.max(c1[0],c2[0],c3[0],c4[0]))+1),y0=Math.max(0,Math.floor(Math.min(c1[1],c2[1],c3[1],c4[1]))-1),y1=Math.min(MH-1,Math.ceil(Math.max(c1[1],c2[1],c3[1],c4[1]))+1);
  drawFloor(x0,y0,x1,y1);
  weatherFloor(x0,y0,x1,y1);skyShoal();
  if(!inCave()){districtFloor();growDraw();drawHarbour();buildingPass(x0,y0,x1,y1)}
  codexDraw();guideDots();drawSenses(false);contactFans();
  /* 그릴 것 모으기 */
  DL.length=0;var pb=bid[I(P.x|0,P.y|0)],x,y,k;
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){
    k=y*MW+x;var px=(x-y)*HW+OX,py=(x+y)*HH+OY;
    if(px<-HW*2||px>CW+HW*2||py<-HH*2||py>CH+WH*2+HH*2)continue;
    var b=bid[k],B=b>=0?BL[b]:null,roof=B&&roofOpacity[b]>.01&&x>B.x0&&x<B.x1&&y>B.y0&&y<B.y1;
    if(roof){DL.push(x+y+1.12,9,k);if(roofOpacity[b]>.97)continue}
    if(!st[k]){if(oid[k]>=0&&seen[k])DL.push(x+y+.9,7,k);continue}
    if(!seen[k]&&B&&st[k]===FURN&&b!==pb)continue;
    if(st[k]!==WAYSTONE)DL.push(x+y+1,1,k)
  }

  var fgR=2.2+.35*skill("fora")+(P.sneak?1:0);for(var i=0;i<GI.length;i++){var g=GI[i];k=I(g.x|0,g.y|0);if(g.fg&&(VIS[k]!==VST||hyp(g.x-P.x,g.y-P.y)>fgR))continue;if(VIS[k]===VST||(seen[k]&&g.it.id!=="manna"))DL.push(g.x+g.y-.2,4,i)}
  for(i=0;i<EN.length;i++){var e=EN[i];if(Math.abs(e.x-P.x)>24||Math.abs(e.y-P.y)>24)continue;if(visE(e)||e.dead&&e.dt<1.1&&VIS[I(e.x|0,e.y|0)]===VST)DL.push(e.x+e.y,3,i)}

  if(!hiding())DL.push(P.x+P.y,2,0);
  if(!inCave()){journeyCollect(DL);districtCollect(DL);settlersCollect(DL);trailCollect(DL)}
  for(i=0;i<FX.length;i++)if(FX[i].k!=="flash")DL.push(FX[i].x+FX[i].y+.01,5,i);
  /* 깊이 정렬 */
  var n=DL.length/3,ord=new Array(n);for(i=0;i<n;i++)ord[i]=i;ord.sort(function(a,b){return DL[a*3]-DL[b*3]});
  for(i=0;i<n;i++){var j=ord[i]*3,ty=DL[j+1],v=DL[j+2];try{if(ty===1)drawStruct(v,v%MW,(v/MW)|0,pb);else if(ty===2)drawPlayer();else if(ty===3)drawEnemy(EN[v]);else if(ty===6)drawEnemy(EN[v],true);else if(ty===7)drawObj(OB[oid[v]],v%MW,(v/MW)|0,tf(v));else if(ty===4)drawGround(GI[v]);else if(ty===8)journeyDraw();else if(ty===9)roofTile(v%MW,(v/MW)|0,BL[bid[v]],roofOpacity[bid[v]]);else if(ty===10)districtDraw(v);else if(ty===11)settlersDraw(v);else if(ty===14)errandDraw();else if(ty===16)roadDraw();else if(ty===15)keepsakeDraw(v);else if(ty===18)streetDraw();else if(ty===12)trailDraw(v);else drawFX(FX[v])}catch(er){cx.globalAlpha=1;window.__svDrawErr=String(er&&er.stack||er)}}
  for(i=0;i<FX.length;i++)if(FX[i].k==="flash")drawFX(FX[i]);
  packDraw();
  drawLight(nk);
  drawWeather(nk);skyDraw();
  viewEdges(nk);
  if(nk>.3||wxK()==="fog")drawSenses(true);
  if(hiding())nookFrame(hideObject());
  drawStepWaves(false);
  drawMarkers();drawHorde();guideBeacon();drawCombatHud();
  handDraw();
  drawOverlays();
}
function drawLight(nk){visionPaint(nk)}
function drawOverlays(){var px=sx(P.x,P.y),py=sy(P.x,P.y);

  /* 행동 진행 막대 (머리 위) */
  var hy0=py-44*Z;
  if(P.act){var a=P.act,p=clamp(a.t/a.d,0,1),bw=44*Z,bx=px-bw/2;cx.fillStyle="rgba(0,0,0,.65)";cx.fillRect(bx-1,hy0-1,bw+2,5*Z+2);cx.fillStyle="#d8d2c0";cx.fillRect(bx,hy0,bw*p,5*Z);halo(a.lb,px,hy0-5*Z,"#fff5da",7.5)}
  else if(P.bub){cx.globalAlpha=Math.min(1,P.bub.t*3);halo(P.bub.txt,px,hy0,"#fff2c4",7.6);cx.globalAlpha=1}
  if(P.grabT>0){halo("붙잡힘 · "+(ROOT&&ROOT.classList.contains("touch")?"손바닥":OPT.oldKeys?"F":"Space")+" 밀치기",px,py+14*Z,"#ffbe8a",10)}
  /* 조이스틱 */
  if(JS.on){circ(JS.ox,JS.oy,44,"rgba(0,0,0,.18)");cx.strokeStyle="rgba(255,255,255,.3)";cx.lineWidth=1.5;cx.beginPath();cx.arc(JS.ox,JS.oy,44,0,6.28);cx.stroke();circ(JS.ox+IN.jx*42,JS.oy+IN.jy*42,19,"rgba(230,226,214,.42)")}

}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function halo(t,x,y,c,sz){cx.font="700 "+Math.round(sz*Math.max(1,Z*.9))+"px "+UIF;cx.textAlign="center";cx.textBaseline="alphabetic";cx.lineJoin="round";cx.lineWidth=3.2;cx.strokeStyle="rgba(0,0,0,.85)";cx.strokeText(t,x,y);cx.fillStyle=c;cx.fillText(t,x,y)}
var UIF="Pretendard,'Noto Sans KR','Apple SD Gothic Neo',sans-serif",GRN=null,RAINP=[];
function drawFires(){if(!G.fires||!G.fires.length)return;cx.globalCompositeOperation="lighter";for(var i=0;i<G.fires.length;i++){var b=BL[G.fires[i].b];if(!b)continue;if(Math.abs((b.x0+b.x1)/2-P.x)>22||Math.abs((b.y0+b.y1)/2-P.y)>22)continue;
  var gx=sx((b.x0+b.x1)/2+.5,(b.y0+b.y1)/2+.5),gy=sy((b.x0+b.x1)/2+.5,(b.y0+b.y1)/2+.5)-WH*.6,gr=(b.x1-b.x0+3)*HW,g=cx.createRadialGradient(gx,gy,0,gx,gy,gr);g.addColorStop(0,"rgba(255,120,30,.35)");g.addColorStop(1,"rgba(255,80,20,0)");cx.fillStyle=g;cx.fillRect(gx-gr,gy-gr,gr*2,gr*2);
  for(var y=b.y0;y<=b.y1;y++)for(var x=b.x0;x<=b.x1;x++){if(hash2(x*3,y*5)>.6)continue;var wall=wallish(st[I(x,y)]),px=sx(x+.5,y+.5),py=sy(x+.5,y+.5)-(wall?WH*.95:0);
    for(var t=0;t<3;t++){var ph=TM*(7+t*2)+x*1.7+y*2.3+t*2,h=(9+hash2(x+t,y)*10)*Z*(1+.3*Math.sin(ph)),w2=(4.5-t)*Z,ox=(t-1)*3.5*Z+Math.sin(ph*.7)*1.5*Z;
      cx.fillStyle=t===1?"rgba(255,200,90,.75)":"rgba(255,"+(90+t*30)+",30,.6)";cx.beginPath();cx.moveTo(px+ox-w2,py);cx.bezierCurveTo(px+ox-w2,py-h*.5,px+ox+Math.sin(ph)*2*Z,py-h*.75,px+ox+Math.sin(ph*1.3)*2.5*Z,py-h);cx.bezierCurveTo(px+ox+w2*.4,py-h*.6,px+ox+w2,py-h*.35,px+ox+w2,py);cx.fill()}
    if(Math.random()<.05)part(x+.5,y+.5,"rgba(90,86,84,.55)",1,.3)}}cx.globalCompositeOperation="source-over"}
function drawWeather(nk){var w=wxK();
  if(inCave())return grottoAir();
  if(bloodNight()){cx.globalCompositeOperation="multiply";cx.fillStyle="rgba(255,150,120,.27)";cx.fillRect(0,0,CW,CH);cx.globalCompositeOperation="source-over"}
  var L=G.ev&&G.ev.loc;if(L&&L.e>G.T){var ins=bid[I(P.x|0,P.y|0)]>=0;cx.fillStyle="rgba(30,26,14,"+(ins?.35:.7)+")";for(var q=0;q<(OPT.low?90:180);q++){var t=TM*(.6+(q%7)*.05)+q*37.1,x=((Math.sin(q*12.9)*.5+.5)*CW+t*60)%(CW+40)-20,y=((Math.cos(q*7.3)*.5+.5)*CH*.8+Math.sin(t*3+q)*18)%CH;cx.fillRect(x,y,2.2,1.4)}}
  if(!OPT.low&&!nk&&!w){
    cx.fillStyle="rgba(248,234,199,.36)";
    for(var i=0;i<24;i++){var speed=.12+(i%5)*.027;
      var x=(hash2(i,28)*CW+TM*speed*75+OX*.2)%(CW+8),y=(hash2(5,i)*CH+Math.sin(TM*speed*4+i)*22+OY*.16)%(CH+8);
      cx.fillRect(x<0?x+CW:x,y<0?y+CH:y,1.25,1.25)
    }
  }
  if(w==="rain"){
    var count=OPT.low?70:178,wind=.22+Math.sin(TM*.74)*.1,alpha=bid[I(P.x|0,P.y|0)]<0?.39:.26;
    cx.strokeStyle="rgba(190,210,216,"+alpha+")";cx.lineWidth=.95;cx.beginPath();
    for(i=0;i<count;i++){
      var speed=.74+hash2(i,21)*.7,epoch=TM*.92*speed+hash2(i,7),p=epoch%1;
      var x=(hash2(i,epoch|0)*(CW+CH*.45)-p*CH*wind),y=p*(CH+18)-9;
      if(x<-4||x>CW+4)continue;
      var uv=s2w(x,y+8*Z),k=I(uv[0]|0,uv[1]|0),b=bid[k];
      if(b>=0&&roofOpacity[b]<.45&&BL[b]&&!BL[b].burnt)continue;
      cx.moveTo(x,y);cx.lineTo(x-14*speed*wind,y+14*speed)
    }
    cx.stroke()
  }
  drawFires();
  if(G.flashT>0){cx.fillStyle="rgba(230,236,255,"+(G.flashT*.8)+")";cx.fillRect(0,0,CW,CH)}
}

/* ---------- 은신 · 시야와 소리 ---------- */
function coneFor(e){if(e._cone&&FRM-e._cfr<3)return e._cone;var R=sightR(e),fa=e.fa||0,A=FOVA[e.t]||1.1,N=14,pts=[[e.x,e.y]];
  for(var i=0;i<=N;i++){var a=fa-A+2*A*i/N,ca=Math.cos(a),sa=Math.sin(a),t=.3;for(;t<R;t+=.33){var x=e.x+ca*t,y=e.y+sa*t;if(!inb(x|0,y|0)||opaque(I(x|0,y|0)))break}t=Math.min(t,R);pts.push([e.x+ca*t,e.y+sa*t])}
  e._cone=pts;e._cfr=FRM;return pts}
function isoRing(wx,wy,r,fill,stroke,dash){var px=sx(wx,wy),py=sy(wx,wy),rx=r*HW*1.414,ry=r*HH*1.414;cx.beginPath();cx.ellipse(px,py,Math.max(1,rx),Math.max(1,ry),0,0,6.2832);if(fill){cx.fillStyle=fill;cx.fill()}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=1.6;if(dash)cx.setLineDash(dash);cx.stroke();cx.setLineDash([])}}
function drawSenses(edge){if(!detailedCues()||!G||G.over||P.sleep)return;var i,e;
  for(i=0;i<EN.length;i++){e=EN[i];if(e.dead||e.fall>0||e.stun>.4)continue;if(Math.abs(e.x-P.x)>16||Math.abs(e.y-P.y)>16||!visE(e))continue;
    var pts=coneFor(e),ch=e.s==="chase"&&e.seen,sus=!ch&&((e.aw||0)>.04||e.s==="go"||e.s==="look"),c=ch?"255,70,60":sus?"255,170,50":"255,236,170";
    cx.beginPath();for(var j=0;j<pts.length;j++){var X=sx(pts[j][0],pts[j][1]),Y=sy(pts[j][0],pts[j][1]);if(j)cx.lineTo(X,Y);else cx.moveTo(X,Y)}cx.closePath();
    if(!edge){cx.fillStyle="rgba("+c+","+(ch?.093:sus?.08:.048)+")";cx.fill()}cx.strokeStyle="rgba("+c+","+(edge?.28:.24)+")";cx.lineWidth=1.2;cx.stroke()}
  /* 내 소리 범위 */
  var r=Math.max(P.nzR||0,(P.nzB||0)*Math.max(0,P.nzBT||0)/.9);if(r>.4){isoRing(P.x,P.y,r,edge?null:"rgba(130,190,255,.06)","rgba(150,205,255,"+(edge?.37:.44)+")",[6,5]);
    if(!edge&&r>1.5){var lx2=sx(P.x,P.y)+r*HW*1.414,ly2=sy(P.x,P.y);cx.font="700 10px "+UIF;cx.textAlign="left";cx.fillStyle="rgba(170,215,255,.85)";cx.fillText("소리",lx2+3,ly2+3)}}
}
function drawMarkers(){visionHearing();stealthMarkers()}

/* ---------- 사람 모델 (관절 · 쿼터뷰 투영) ---------- */
var VPM=20;
var actorSockets=[[249,53,727,-249,53,727,0,65,1598,0,-182,1167,0,144,1129,0,142,973],[233,99,772,-242,99,790,26,126,1603,11,-156,1195,9,165,1129,3,149,975],[243,-3,749,-216,198,800,32,124,1586,-2,-157,1178,19,164,1112,13,149,958],[242,-77,728,-187,264,797,29,124,1552,-14,-156,1144,25,163,1078,20,148,924],[241,-103,721,-174,287,791,18,125,1536,-22,-155,1127,24,163,1061,21,148,907],[247,-77,737,-185,264,789,3,127,1552,-25,-154,1144,16,164,1078,17,148,924],[251,-3,765,-210,197,785,-14,128,1586,-21,-155,1178,4,165,1112,8,149,958],[242,99,790,-233,99,772,-26,126,1603,-11,-156,1195,-9,165,1129,-3,149,975],[216,198,800,-243,-3,749,-32,124,1586,2,-157,1178,-19,164,1112,-13,149,958],[187,264,797,-242,-77,728,-29,124,1552,14,-156,1144,-25,163,1078,-20,148,924],[174,287,791,-241,-103,721,-18,125,1536,22,-155,1127,-24,163,1061,-21,148,907],[185,264,789,-247,-77,737,-3,127,1552,25,-154,1144,-16,164,1078,-17,148,924],[210,197,785,-251,-3,765,14,128,1586,21,-155,1178,-4,165,1112,-8,149,958],[223,133,818,-233,133,848,45,171,1603,20,-137,1214,14,179,1128,4,154,975],[237,-32,783,-174,287,884,59,165,1575,0,-138,1186,34,176,1099,23,152,947],[223,-147,763,-110,379,904,58,162,1518,-19,-136,1129,45,174,1043,35,150,890],[213,-185,762,-87,407,905,42,165,1490,-34,-133,1101,44,174,1014,38,149,861],[226,-147,779,-115,380,892,14,172,1518,-39,-132,1129,31,177,1043,31,151,890],[246,-33,810,-173,287,860,-17,174,1575,-34,-134,1186,10,179,1099,15,153,947],[233,133,848,-223,133,818,-45,171,1603,-20,-137,1214,-14,179,1128,-4,154,975],[174,287,884,-237,-32,783,-59,165,1575,0,-138,1186,-34,176,1099,-23,152,947],[110,379,904,-223,-147,763,-58,162,1518,19,-136,1129,-45,174,1043,-35,150,890],[87,407,905,-213,-185,762,-42,165,1490,34,-133,1101,-44,174,1014,-38,149,861],[115,380,892,-226,-147,779,-14,172,1518,39,-132,1129,-31,177,1043,-31,151,890],[173,287,860,-246,-33,810,17,174,1575,34,-134,1186,-10,179,1099,-15,153,947],[240,34,573,-246,34,583,13,307,1381,7,-73,1060,4,220,912,1,164,768],[246,-46,576,-231,116,565,27,306,1367,1,-73,1046,15,220,898,10,164,754],[247,-78,576,-220,150,550,24,306,1353,-6,-72,1033,17,219,885,13,164,740],[250,-46,584,-226,116,558,8,307,1367,-9,-72,1046,10,220,898,9,164,754],[246,34,583,-240,34,573,-13,307,1381,-7,-73,1060,-4,220,912,-1,164,768],[231,116,565,-246,-46,576,-27,306,1367,-1,-73,1046,-15,220,898,-10,164,754],[220,150,550,-247,-78,576,-24,306,1353,6,-72,1033,-17,219,885,-13,164,740],[226,116,558,-250,-46,584,-8,307,1367,9,-72,1046,-10,220,898,-9,164,754],[508,136,1176,-99,418,821,31,34,1533,-129,-138,1096,94,101,1066,95,102,911],[451,357,1253,-206,363,766,84,140,1516,-72,-121,1123,91,152,1040,79,131,887],[319,526,1301,-295,276,733,79,233,1491,-33,-97,1138,65,192,1017,51,152,868],[144,603,1319,-354,173,720,32,274,1480,-10,-88,1142,24,210,1008,19,161,861],[-36,576,1309,-382,68,722,-24,245,1491,10,-102,1138,-20,202,1017,-15,160,868],[-180,458,1262,-384,-34,730,-49,155,1516,43,-134,1123,-54,169,1040,-46,146,887],[-255,299,1177,-360,-129,738,-23,40,1533,94,-164,1096,-68,120,1066,-69,121,911],[93,-112,1880,-137,47,1869,-22,-42,1533,-103,-198,1069,48,93,1082,58,112,928],[166,170,1815,-25,262,1793,16,45,1533,-64,-177,1096,47,130,1066,48,131,911],[162,416,1644,9,456,1625,30,138,1521,-32,-146,1119,36,166,1046,32,147,892],[102,574,1401,-24,583,1393,20,232,1496,-9,-109,1136,17,198,1021,13,159,871],[20,616,1130,-96,611,1137,-15,320,1460,3,-66,1147,-11,223,993,-8,165,850],[-39,549,879,-170,535,897,-72,395,1412,4,-22,1153,-44,241,962,-30,165,828],[167,412,1210,-167,412,1210,0,229,1498,0,-111,1135,0,197,1022,0,159,872],[161,540,1210,-161,540,1210,0,229,1498,0,-111,1135,0,197,1022,0,159,872],[156,599,1264,-156,599,1264,0,229,1498,0,-111,1135,0,197,1022,0,159,872],[-3,479,1268,-108,204,1411,-10,64,1532,29,-179,1101,-23,142,1063,-23,140,907],[24,557,948,-47,421,727,0,319,1332,0,-67,1019,0,223,866,0,165,722],[24,560,955,-31,501,836,0,319,1332,0,-67,1019,0,223,866,0,165,722],[31,501,836,-24,560,955,0,319,1332,0,-67,1019,0,223,866,0,165,722],[47,421,727,-24,557,948,0,319,1332,0,-67,1019,0,223,866,0,165,722],[48,416,721,-33,493,824,0,319,1332,0,-67,1019,0,223,866,0,165,722],[33,493,824,-48,416,721,0,319,1332,0,-67,1019,0,223,866,0,165,722],[47,452,1112,-47,452,1112,0,319,1332,0,-67,1019,0,223,866,0,165,722],[282,228,791,-220,321,1073,132,-137,1575,42,-253,1101,52,70,1154,24,111,1007],[486,26,346,-486,26,346,0,-714,308,0,-286,56,0,-243,381,0,-88,376],[303,254,943,-111,370,937,23,131,1505,-27,-151,1099,29,165,1030,26,148,875],[303,254,961,-111,370,955,23,131,1523,-27,-151,1117,29,165,1048,26,148,893],[323,251,936,-94,364,933,51,142,1506,-26,-144,1108,45,167,1031,36,147,877],[335,249,908,-84,360,908,69,147,1484,-24,-140,1090,54,168,1008,42,147,855],[335,249,908,-84,360,908,69,147,1484,-24,-140,1090,54,168,1008,42,147,855],[323,251,936,-94,364,933,51,142,1506,-26,-144,1108,45,167,1031,36,147,877],[303,254,961,-111,370,955,23,131,1523,-27,-151,1117,29,165,1048,26,148,893],[283,255,962,-130,375,954,-3,117,1513,-27,-159,1100,14,161,1039,16,147,884],[271,255,950,-142,377,942,-19,107,1494,-27,-163,1078,5,158,1021,10,147,866],[271,255,950,-142,377,942,-19,107,1494,-27,-163,1078,5,158,1021,10,147,866],[283,255,962,-130,375,954,-3,117,1513,-27,-159,1100,14,161,1039,16,147,884],[303,254,961,-111,370,955,23,131,1523,-27,-151,1117,29,165,1048,26,148,893],[323,251,936,-94,364,933,51,142,1506,-26,-144,1108,45,167,1031,36,147,877],[335,249,908,-84,360,908,69,147,1484,-24,-140,1090,54,168,1008,42,147,855],[335,249,908,-84,360,908,69,147,1484,-24,-140,1090,54,168,1008,42,147,855],[323,251,936,-94,364,933,51,142,1506,-26,-144,1108,45,167,1031,36,147,877],[303,254,961,-111,370,955,23,131,1523,-27,-151,1117,29,165,1048,26,148,893],[283,255,962,-130,375,954,-3,117,1513,-27,-159,1100,14,161,1039,16,147,884],[271,255,950,-142,377,942,-19,107,1494,-27,-163,1078,5,158,1021,10,147,866],[271,255,950,-142,377,942,-19,107,1494,-27,-163,1078,5,158,1021,10,147,866],[283,255,962,-130,375,954,-3,117,1513,-27,-159,1100,14,161,1039,16,147,884]];
/* Blender/Cycles, 8방향. 첫 배열은 각 동작의 손 · 머리 · 등 · 흉부 · 허리 소켓 좌표(mm). */
var ELK={shade:{sc:1,w:1},runner:{sc:.96,w:.94},brute:{sc:1.18,w:1.22},whisper:{sc:1.04,w:1},archer:{sc:1.01,w:1.02}};
var actorImages=Object.create(null),actorFlash;
function loadActorPage(key){
  if(actorImages[key])return actorImages[key];
  var im=actorImages[key]=new Image(),src="survival/art/actors-"+key+".webp";
  im.decoding="async";im.src=src.startsWith("data:")?src:src+"?v=5";
  return im;
}
function preloadActors(){
  if(actorImages["pilgrim-0"])return;
  ["pilgrim-0","tools","pilgrim-1","pilgrim-2","pilgrim-3","gear","town","archer"].forEach(loadActorPage);
}
// The linen pages are always available while a different garment is loading.
// Cache only the currently worn set of dyed clothing on memory-limited phones.
var actorOutfit="";
function actorClothing(id){
  var next=id==="cloak"||id==="robe"?"cloak":id==="tunic"||id==="breast"?"tunic":"";
  if(next&&next!==actorOutfit){
    for(var i=0;i<4;i++){
      if(actorOutfit)delete actorImages[actorOutfit+"-"+i];
      loadActorPage(next+"-"+i);
    }
    actorOutfit=next;
  }
  return next||"pilgrim";
}
function actorFacing(fa){return Math.round((fa||0)*4/Math.PI-1)&7}
function actorCycle(t,n){return (Math.round((t||0)*n/(Math.PI*2))%n+n)%n}
function actorSprite(name,face,row,tint){
  if(!actorImages["pilgrim-0"])preloadActors();
  var hero=name==="pilgrim"||name==="cloak"||name==="tunic",gear=name==="gear";
  var page=hero?"-"+Math.floor(row/20):"";
  var im=actorImages[name+page];
  if(hero){
    row%=20;
    if(!im||!im.naturalWidth)im=actorImages["pilgrim"+page];
  }
  if(!im||!im.complete||!im.naturalWidth){
    if(gear)return;
    if(hero&&actorImages["pilgrim-0"].naturalWidth){im=actorImages["pilgrim-0"];row=0}
    else{
      // 통신이 늦어져도 인물 위치와 방향은 보인다.
      actorOval(0,-.70,.211,.627,hero?"#ae9874":"#2e2d29");
      actorOval(0,-1.388,.109,.138,hero?"#352820":"#181917");
      actorOval(0,-1.192,.241,.086,hero?"#614c3c":"#433f38");
      var a=face*Math.PI/4;
      actorDot(-Math.sin(a)*.092,-1.362+Math.cos(a)*.067,.052,hero?"#bf8d69":"#93826a");return;
    }
  }
  var w=im.naturalWidth/8,h=gear?w:Math.round(w*200/168);
  var dx=gear?-.5652:-84/74,dy=gear?-.5652:-158/74;
  var dw=gear?1.1304:168/74,dh=gear?1.1304:200/74;
  if(tint){
    // 피격 프레임만 작은 타일 한 장에 착색한다.
    if(!actorFlash){actorFlash=document.createElement("canvas");actorFlash.width=168;actorFlash.height=200}
    var f=actorFlash.getContext("2d");
    f.clearRect(0,0,w,h); f.drawImage(im,w*face,h*row,w,h,0,0,w,h);
    f.globalCompositeOperation="source-atop"; f.fillStyle=tint;f.fillRect(0,0,w,h);f.globalCompositeOperation="source-over";
    cx.drawImage(actorFlash,0,0,w,h,dx,dy,dw,dh);
  }else cx.drawImage(im,w*face,h*row,w,h,dx,dy,dw,dh);
}
function actorShadow(fallen,enemy){
  var c=enemy?"12,13,14":"24,19,13",w=fallen?.747:.309;
  actorOval(-.024,0,w*1.57,.195,"rgba("+c+",.11)");
  actorOval(-.008,0,w*1.17,.145,"rgba("+c+",.20)");
  actorOval(0,0,w,.109,"rgba("+c+",.29)");
}
function actorGear(index,dir,pin){
  cx.save();cx.translate(pin[0],pin[1]);actorSprite("gear",dir,index);cx.restore()
}
var actorTools=["stick","hammer","axe","staff","sword","ehud","goad","jaw","bow","sling"];
var actorReach=[.804,.578,.85,1.015,1.159,.607,1.324,.66,.52,.42];
function actorWeapon(id,A,B,projection){
  var dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy);
  var sheet=actorImages.tools,ix=actorTools.indexOf(id);
  cx.save();cx.translate(A[0],A[1]);
  if(sheet&&sheet.complete&&sheet.naturalWidth&&ix>=0){
    if(id==="bow"){
      cx.transform((projection[0]<0?-1:1)*Math.max(.52,Math.abs(projection[0])),projection[1],0,.9,0,0);
    }else{
      cx.rotate(Math.atan2(dy,dx));
      cx.scale(Math.max(.27,len/actorReach[ix]),1);
    }
    if(id==="sword")actorOval(.56,0,.64,.102,"rgba(255,231,141,.24)");
    cx.drawImage(sheet,ix%5*224,Math.floor(ix/5)*128,224,128,-70/104,-64/104,224/104,128/104);
  }else{
    cx.lineCap="round";cx.lineWidth=.069;cx.strokeStyle="#8d4924";
    cx.beginPath();cx.moveTo(0,0);cx.lineTo(dx,dy);cx.stroke()
  }
  actorOval(0,0,.034,.046,"#b6815f");
  cx.restore()
}
function actorOval(x,y,w,h,color){
  cx.fillStyle=color;cx.beginPath();cx.ellipse(x,y,w,h,0,0,Math.PI*2);cx.fill()
}
function actorDot(x,y,r,color){actorOval(x,y,r,r,color)}

function drawPlayer(){
  var a=P.sleep&&P.sleepO?P.sleepO:P;
  var x=a.x+(a===P?0:.5),y=a.y+(a===P?0:.5);
  var face=P.sleep?6:actorFacing(P.fa),theta=face*Math.PI*.25,s=Math.sin(theta),c=Math.cos(theta);
  var main=P.eq.main&&P.eq.main.id,off=P.eq.off&&P.eq.off.id;
  var w=weapon(),frame=0,sw=P.swing>0&&!(P.shoveT>0)&&!P.sleep;
  var progress=sw?clamp((P.swA||0)/Math.max(.01,P.swDur||w.cd*.9),0,1):0;
  var heavy=P.combo===3,reverse=P.combo===2,peak=w.rngd&&!heavy?.28:P.contactFrame||.28;
  var sweep=clamp((progress-peak)*2.30+.5,0,1),returning=clamp((progress-.67)*3,0,1);
  var active=!P.sleep&&!(P.shoveT>0)&&!P.act;
  var guard=active&&!sw&&fightFocused();
  // Rows 59–79 hold the ready pose, side steps and guarded advance.
  // Hysteresis keeps the feet planted when the cursor grazes the diagonal.
  P.sideStep=guard&&P.mv>.07&&!P.sneak&&Math.abs(P.strafe||0)>(P.sideStep?.59:.71);
  if(P.sleep)frame=58;
  else if(P.shoveT>0)frame=46+Math.round(Math.sin(Math.PI*clamp(1-P.shoveT/.35,0,1))*2);
  else if(sw&&returning<.88){
    if(w.rngd&&!heavy)frame=49;
    else if(heavy)frame=40+Math.round(sweep*5);
    else frame=33+Math.round((reverse?1-sweep:sweep)*6);
  }else if(P.stumbleT>.18||P.hurtT>.16||P.grabT>0)frame=57;
  else if(P.act)frame=/기도/.test(P.act.lb)?56:50+actorCycle(TM*9,6);
  else if(guard&&P.mv<=.07)frame=w.rngd?49:59;
  else if(P.sideStep){
    var lateral=(P.strafe<0?-1:1)*(P.backpedal?-1:1);
    frame=60+actorCycle(lateral*P.walkPh,10);
  }else if(guard&&!P.sneak)frame=70+actorCycle(P.walkPh,10);
  else if(P.mv>.07)frame=P.sneak?25+actorCycle(P.walkPh,8):(P.running?13:1)+actorCycle(P.walkPh,12);

  // 화면과 같은 30° 정사영을 써서 무기와 장구가 매 프레임 손을 따라간다.
  function project(r,f,u){var depth=f*c-r*s;return [-r*c-f*s,depth*.5-u*.8660254,depth]}
  function pin(i){var v=actorSockets[frame];i*=3;return project(v[i]*.001,v[i+1]*.001,v[i+2]*.001)}
  var right=pin(0),left=pin(1),head=pin(2),pack=pin(3),chest=pin(4),belt=pin(5);
  var yaw=.55,pitch=.86,reach=actorReach[actorTools.indexOf(main)]||.8;
  if(sw){
    if(heavy){yaw=.08;pitch=2.11+.28*clamp(progress/.21,0,1)-2.96*sweep}
    else if(w.rngd){yaw=.03;pitch=main==="sling"?progress*7.1:0}
    else{yaw=(reverse?-1:1)*(1.46-2.92*sweep);pitch=.42-.91*sweep}
    pitch+=(.86-pitch)*returning;yaw+=(.57-yaw)*returning;
  }else if(guard){yaw=.16;pitch=w.rngd?.14:1.13}
  else if(P.running){yaw=.81;pitch=.43}
  var tip=project(Math.sin(yaw)*Math.cos(pitch)*reach,Math.cos(yaw)*Math.cos(pitch)*reach,Math.sin(pitch)*reach);
  var point=[right[0]+tip[0],right[1]+tip[1]];
  function armament(){
    if(main&&active)actorWeapon(main,right,point,project(0,1,0))
  }
  function secondary(){
    if(!off||!active)return;
    if(off==="shield"){actorGear(3,face,left);return}
    var torch=off==="torch";
    actorGear(torch?6:5,face,left);
    if(!lightR())return;
    var xx=left[0],yy=left[1]-(torch?.383:.151);
    var f=OPT.low||stillView&&stillView.matches?0:.018*Math.sin(TM*7)+.009*Math.sin(TM*12);
    if(!OPT.low){
      var r=(torch?1.08:.82)+f;
      cx.save();cx.globalAlpha=.16+.39*nightK()+f;
      cx.drawImage(paneGlow(0),xx-r,yy-r,r*2,r*2);cx.restore()
    }
    if(torch&&!OPT.low){
      cx.beginPath();cx.moveTo(xx,yy+.1);
      cx.bezierCurveTo(xx-.16,yy+.08,xx-.072,yy-.08,xx-f*3,yy-.19-f);
      cx.bezierCurveTo(xx+.015,yy-.06,xx+.185,yy+.037,xx,yy+.1);
      cx.fillStyle="#ff952b";cx.fill()
    }else actorOval(xx,yy,.076,.093+f,"#ff8f29");
    actorOval(xx,yy+.015,.048,.06+f*.48,"#fff7bb");
  }

  cx.save();cx.translate(sx(x,y),sy(x,y));cx.scale(Z*24.55,Z*22.6);
  actorShadow(P.sleep,false);
  if(P.grabT>0)cx.rotate(Math.sin(TM*21)*.035);
  var mainBack=right[2]+tip[2]*.27<-.04,offBack=left[2]<-.031;
  if(mainBack)armament();
  if(offBack)secondary();
  if(P.eq.back&&pack[2]<=.025&&!P.sleep)actorGear(2,face,pack);
  var bodyId=P.eq.body&&P.eq.body.id;
  actorSprite(actorClothing(bodyId),face,frame,P.hurtT>0?"rgba(255,140,92,"+Math.min(.65,P.hurtT*2.7)+")":"");
  if(!P.sleep){
    if(P.eq.back&&pack[2]>.025)actorGear(2,face,pack);
    if(bodyId==="breast"&&c>.45)actorGear(1,face,chest);
    if(P.eq.belt&&c>.45)actorGear(4,face,belt);
    if(P.eq.head)actorGear(0,face,head);
  }
  if(!mainBack)armament();
  if(!offBack)secondary();
  cx.restore();
}

function drawEnemy(e,ghost){
  var type=e.t,look=ELK[type],time=e.dt||0,alpha=e.al===undefined?1:e.al;
  if(e.dead)alpha*=clamp((1.1-time)/.75,0,1);
  if(!(alpha>0)||!isFinite(e.x+e.y))return;
  var face=actorFacing(e.fa),frame=0,prone=e.dead||e.fall>0;
  var gait=(e.ph||0)*(type==="runner"?1.44:1);
  if(prone){
    var fall=e.dead?Math.max(0,time*4.6):Math.min(e.fall/.31,(1.76-e.fall)*7);
    frame=13+Math.round(3*clamp(fall,0,1));
  }else if(e.stun>0||e.fl>0)frame=13;
  else if(type==="archer"&&e.wind>0&&e.nocking){
    // The bow is rigged to the left palm. Hold at full draw before release.
    face=actorFacing(Number.isFinite(e.aim)?e.aim:e.fa);
    frame=17+Math.round(7*clamp((1-e.wind/(e.windMax||1))*1.22,0,1));
  }else if(type==="archer"&&e.shot&&e.at>0){
    face=actorFacing(Number.isFinite(e.aim)?e.aim:e.fa);
    frame=25+Math.round(4*clamp(1-e.at/.42,0,1));
  }else if(e.wind>0)frame=11;
  else if(e.at>.08||e.grab>0||e.lunge>0)frame=12;
  else if(e.vel>.09||e.scare>0)frame=1+actorCycle(gait,10);
  cx.save();cx.translate(sx(e.x,e.y),sy(e.x,e.y));
  cx.scale(24.5*look.w*Z,22.4*Z*look.sc);
  cx.globalAlpha=ghost?Math.min(alpha,.22):alpha;
  if(!ghost)actorShadow(prone,true);
  if(!frame&&!prone)cx.rotate(Math.sin(TM*1.28+e.id)*.019);
  if(!prone&&!ghost&&!e.nocking&&!e.shot&&(e.wind>0||e.at>0)){
    var lean=e.wind>0?-.10*Math.sin((1-e.wind/e.windMax)*1.85):.17*clamp(e.at/.27,0,1);
    cx.rotate(lean*(Math.cos(e.fa)-Math.sin(e.fa))*.707)
  }
  if(type==="whisper"&&!prone)cx.rotate(.026*Math.sin(gait+e.id));
  var flash=e.fl>0?"rgba(246,185,139,"+Math.min(.74,e.fl*5.9)+")":"";
  if(type==="archer")actorSprite(type,face,frame,ghost?"rgba(17,14,35,.85)":flash);
  else{cx.save();fpFurniture.isometricEnemy(e,ghost);cx.restore()}
  if(!ghost&&!prone&&(e.raid||e.post&&type==="archer"))searchBadge(e);
  if(!ghost&&!prone&&e.stun>0&&e.stun<5){
    for(var j=0;j<3;j++){
      var h=TM*7+j*2.0944;
      actorDot(.211*Math.cos(h),-1.687+.061*Math.sin(h),.048,"#fff1a5")
    }
  }
  cx.restore();
}

// 마을 주민과 호위 대상
function drawHuman(o){
  var frame=o.lie?9:o.walkPh===undefined?0:1+actorCycle(o.walkPh,8);
  cx.save();cx.translate(sx(o.x,o.y),sy(o.x,o.y));cx.scale(23*Z,21*Z);
  actorShadow(o.lie,false);
  actorSprite("town",o.lie?6:actorFacing(o.fa),frame,o.escort?"rgba(185,127,72,.12)":"");
  cx.restore()
}

var AC=null,MG=null,NB=null,WIND=null,RAIN=null,DRONE=null,BUZZ=null,PANV=0,OPT={snd:1,zoom:1,low:0};
try{var oo=JSON.parse(localStorage.getItem(OKEY));if(oo)for(var q0 in oo)OPT[q0]=oo[q0]}catch(e){}
function saveOpt(){foleyMaster();try{localStorage.setItem(OKEY,JSON.stringify(OPT))}catch(e){}}
function au(){if(!OPT.snd)return null;if(!AC){try{var C=window.AudioContext||window.webkitAudioContext;AC=new C();MG=AC.createGain();MG.gain.value=.55;MG.connect(AC.destination);var len=AC.sampleRate;NB=AC.createBuffer(1,len,AC.sampleRate);var dd=NB.getChannelData(0);for(var i=0;i<len;i++)dd[i]=Math.random()*2-1}catch(e){AC=null}}if(AC&&AC.state==="suspended"){try{AC.resume()}catch(e){}}return AC}
function tn(f,d,type,v,f2,dl){var a=au();if(!a)return;var t=a.currentTime+(dl||0),o=a.createOscillator(),g=a.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(outN(a));o.start(t);o.stop(t+d+.05)}
function nz(d,v,f,q,type,f2,dl){var a=au();if(!a)return;var t=a.currentTime+(dl||0),s=a.createBufferSource(),bq=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;bq.type=type||"bandpass";bq.frequency.setValueAtTime(f,t);if(f2)bq.frequency.exponentialRampToValueAtTime(f2,t+d);bq.Q.value=q||1;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(bq);bq.connect(g);g.connect(outN(a));s.start(t,Math.random()*.5);s.stop(t+d+.05)}
var SFXT={};
function sfx(k,vol){if(!OPT.snd)return;var now=performance.now();if(SFXT[k]&&now-SFXT[k]<50)return;SFXT[k]=now;vol=vol===undefined?1:vol;var i;try{switch(k){
case"bleat":tn(387,.21,"triangle",.071*vol,478);tn(471,.42,"triangle",.065*vol,339,.16);tn(930,.26,"sine",.022*vol,708,.16);break;
case"swing":nz(.16,.22*vol,900,1.2,"bandpass",2400);break;
case"hit":nz(.12,.5*vol,300,1,"lowpass",120);tn(120,.12,"sine",.35*vol,60);break;
case"crit":nz(.18,.6*vol,500,1,"lowpass",150);tn(160,.18,"triangle",.4*vol,50);break;
case"poof":nz(.5,.22*vol,1200,.7,"bandpass",300);tn(660,.25,"sine",.1*vol,1320);break;
case"hurt":tn(220,.18,"sawtooth",.16*vol,110);nz(.15,.3*vol,500,1,"lowpass");break;
case"moan":nz(.9,.12*vol,260,6,"bandpass",160);tn(70,.9,"sawtooth",.05*vol,55);break;
case"door":tn(180,.08,"square",.07*vol,140);nz(.18,.2*vol,700,2,"bandpass",400);break;
case"gate":tn(90,.4,"sawtooth",.08*vol,60);nz(.5,.25*vol,300,2,"bandpass",180);break;
case"bang":nz(.2,.6*vol,180,1,"lowpass",80);tn(80,.2,"sine",.4*vol,45);break;
case"crack":nz(.25,.42*vol,1500,1,"highpass",600);break;
case"glass":for(i=0;i<4;i++)tn(1800+Math.random()*1800,.15,"triangle",.06*vol,0,i*.03);break;
case"pick":tn(660,.06,"sine",.15,990);tn(990,.08,"sine",.12,0,.05);break;
case"eat":for(i=0;i<3;i++)nz(.06,.25,1800,2,"bandpass",0,i*.12);break;
case"drink":case"gulp":for(i=0;i<2;i++)tn(300+i*40,.1,"sine",.18,180,i*.15);break;
case"heal":tn(523,.15,"sine",.12);tn(784,.25,"sine",.1,0,.1);break;
case"distantCall":heardAtWell(vol);break;
case"holy":[523,659,784,1047].forEach(function(f,j){tn(f,.9,"sine",.08,0,j*.09)});break;
case"lvl":[392,523,659,784].forEach(function(f,j){tn(f,.3,"triangle",.1,0,j*.07)});break;
case"nail":tn(1400,.05,"square",.05);nz(.08,.3,2400,2,"bandpass");break;
case"chop":nz(.12,.5,600,1,"lowpass",200);tn(140,.1,"sine",.25,70);break;
case"rustle":nz(.25,.12,3000,.8,"bandpass",1500);break;
case"splash":nz(.5,.25,1200,.6,"lowpass",300);break;
case"tock":tn(800,.05,"square",.05,400);break;
case"sling":nz(.2,.2,600,2,"bandpass",2500);break;
case"bowlock":tn(660,.085,"triangle",.081*vol,430);nz(.057,.105*vol,3450,2,"bandpass",1130);break;
case"flyby":nz(.139,.184*vol,5600,4,"bandpass",850);tn(1430,.103,"sine",.029*vol,520);break;
case"drawbow":tn(180,.45,"triangle",.085*vol,560);nz(.23,.09*vol,1800,2,"bandpass",3300);break;
case"bow":tn(200,.15,"triangle",.15*vol,120);nz(.1,.15*vol,3000,2);break;
case"horn":tn(233,1.4,"sawtooth",.12,220);tn(349,1.4,"sawtooth",.07,330,.05);break;
case"harp":var nt=[523,587,659,784,880,1047];tn(nt[Math.floor(Math.random()*6)],.8,"triangle",.12);break;
case"hum":tn(262,1.2,"sine",.05);tn(392,1.2,"sine",.03);break;
case"page":nz(.3,.12,4000,.8,"bandpass",2000);break;
case"boom":nz(.9,.7,800,.5,"lowpass",60);tn(60,.8,"sine",.5,30);break;
case"block":tn(900,.12,"triangle",.18,600);nz(.1,.3,2000,2,"bandpass");break;
case"fire":nz(.6,.15,500,.5,"lowpass",900);break;
case"craft":nz(.1,.2,1500,1.5);tn(500,.08,"triangle",.08,700,.08);break;
case"equip":tn(440,.06,"triangle",.1,660);break;
case"tap":tn(700,.04,"sine",.07);break;
case"nope":tn(200,.15,"square",.05,150);break;
case"sleep":[392,330,262].forEach(function(f,j){tn(f,.6,"sine",.08,0,j*.25)});break;
case"wake":[262,330,392,523].forEach(function(f,j){tn(f,.4,"sine",.09,0,j*.12)});break;
case"dawn":[392,523,659,784,1047].forEach(function(f,j){tn(f,1.6,"sine",.06,0,j*.18)});break;
case"night":tn(110,2.5,"sawtooth",.04,82);nz(2,.06,200,3,"bandpass",120);break;
case"shove":nz(.14,.45*vol,500,1,"lowpass",180);tn(150,.1,"triangle",.2*vol,90);break;
case"lunge":nz(.35,.22*vol,700,3,"bandpass",300);tn(110,.3,"sawtooth",.06*vol,70);break;
case"grab":nz(.25,.4*vol,900,2,"bandpass",400);tn(90,.35,"sawtooth",.12*vol,60);break;
case"sting":tn(185,.9,"sawtooth",.05);tn(196,.9,"sawtooth",.05);tn(277,.9,"triangle",.04);nz(.6,.08,3000,4,"bandpass",800);break;
case"step":nz(.09,.14*vol,260,1.5,"lowpass",120);break;
case"thunder":nz(2.2,.5,300,.6,"lowpass",60);break;
case"rumble":nz(2.4,.45,120,.7,"lowpass",50);tn(40,2.2,"sine",.25,30);break;
case"scream":tn(900,.9,"sawtooth",.05*vol,1300);tn(950,.9,"triangle",.04*vol,700,.1);break;
case"drum":for(i=0;i<4;i++){tn(70,.25,"sine",.35*vol,45,i*.38);nz(.15,.2*vol,200,1,"lowpass",0,i*.38)}break;
case"crash":nz(1.4,.5*vol,700,.6,"lowpass",90);for(i=0;i<3;i++)nz(.3,.25*vol,1800,1,"bandpass",600,.2+i*.25);break;
case"howl":tn(380,1.6,"sine",.08*vol,520);tn(520,1.2,"sine",.06*vol,300,.8);break;
case"bell":for(i=0;i<3;i++){tn(1568,.5,"triangle",.09*vol,0,i*.16);tn(2093,.4,"sine",.05*vol,0,i*.16)}break;
case"heart":tn(60,.12,"sine",.3*vol,40);tn(55,.12,"sine",.22*vol,38,.18);break;
case"cricket":for(i=0;i<3;i++)tn(4300,.025,"sine",.025*vol,0,i*.06);break;
case"bird":tn(2200+Math.random()*900,.08,"sine",.03,3200);tn(2600,.06,"sine",.025,2000,.12);break;
}}catch(e){}}
function windOn(){var a=au();if(!a||WIND)return;try{var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;s.loop=true;f.type="lowpass";f.frequency.value=380;g.gain.value=.035;s.connect(f);f.connect(g);g.connect(foleyScene().air);s.start();WIND={s:s,g:g}}catch(e){}}
function windOff(){if(WIND){try{WIND.s.stop()}catch(e){}WIND=null}}
function outN(a){if(!PANV||!a.createStereoPanner)return MG;try{var p=a.createStereoPanner();p.pan.value=clamp(PANV,-1,1);p.connect(MG);return p}catch(e){return MG}}
function sfxAt(k,x,y,vol){
  if(!P)return sfx(k,vol);
  if(vol===undefined)vol=1;
  if(k==="door"||k==="gate")return foleyLatch(I(x|0,y|0),k==="gate",true,false);
  if(k==="moan")return foleyFoeVoice(x,y,vol);
  if(k==="bang")return foleyPlay("bash",x,y,vol,.97,"bash",.157);
  var d=hyp(x-P.x,y-P.y),v=(vol===undefined?1:vol)*Math.max(0,1-d/17);if(v<.05)return;PANV=fpActive()?fpPan(x-P.x,y-P.y):clamp(((x-y)-(P.x-P.y))/7,-1,1)*.85;sfx(k,v);PANV=0}
function loopN(f,type,gain,q){var a=au();if(!a)return null;try{var s=a.createBufferSource(),bq=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;s.loop=true;bq.type=type;bq.frequency.value=f;bq.Q.value=q||.7;g.gain.value=gain;s.connect(bq);bq.connect(g);g.connect(foleyScene().air);s.start();return{s:s,g:g}}catch(e){return null}}
function ambUpd(){if(!OPT.snd||!AC)return;var nk=P&&G?nightK():0,w=G?wxK():"";
  if(!DRONE){try{var o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain();o.type="sine";o.frequency.value=55;o2.type="triangle";o2.frequency.value=82.5;g.gain.value=0;o.connect(g);o2.connect(g);g.connect(foleyScene().air);o.start();o2.start();DRONE={o:o,o2:o2,g:g}}catch(e){}}
  if(DRONE)DRONE.g.gain.setTargetAtTime((STATE==="play"?.018+nk*.035+(P&&P.fear>60?.02:0):0),AC.currentTime,1.5);
  if(w==="rain"&&STATE==="play"){if(!RAIN)RAIN=loopN(1700,"bandpass",.0001,.64);if(RAIN)RAIN.g.gain.setTargetAtTime(bid[I(P.x|0,P.y|0)]>=0?.019:.061,AC.currentTime,.62)}else if(RAIN){RAIN.g.gain.setTargetAtTime(.0001,AC.currentTime,.8)}
  var loc=G&&G.ev&&G.ev.loc&&G.ev.loc.e>G.T&&STATE==="play";if(loc&&!BUZZ)BUZZ=loopN(620,"bandpass",.0001,2.5);if(BUZZ)BUZZ.g.gain.setTargetAtTime(loc?(bid[I(P.x|0,P.y|0)]>=0?.03:.09):.0001,AC.currentTime,1);
  foleyAround()}
function ambOff(){foleyClose();[RAIN,DRONE,BUZZ].forEach(function(n){if(n)try{(n.s||n.o).stop();if(n.o2)n.o2.stop()}catch(e){}});RAIN=null;DRONE=null;BUZZ=null}

/* ---------- 화면 (HUD · 창) ---------- */
var ATKID=-1,ROOT=null,STATE="title",PANEL=null,RAF=0,LAST=0,SAVT=30,HUDT=0,VT=0,AMBT=0,HBT=0,JS={on:false,id:-1,ox:0,oy:0},SAFEB=0,ATKH=false,ROT=false;
function $s(id){return document.getElementById(id)}
var ICO={sun:"M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",moon:"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",fog:"M3 9h18M5 13h14M3 17h18M7 5h10",rain:"M7 15a4 4 0 0 1 .4-8A5 5 0 0 1 17 8.5a3.3 3.3 0 0 1 0 6.5zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
pause:"M8 5v14M16 5v14",bag:"M5 8h14l-1.2 12H6.2zM9 8V6.5a3 3 0 0 1 6 0V8",heart:"M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z",hammer:"M14 3.5l6.5 6.5-2.5 2.5L11.5 6zM12.5 8L3.5 17l3.5 3.5 9-9",book:"M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5M12 6.5C14 5 17 4.5 20 5v13c-3-.5-6 0-8 1.5zM12 6.5v13",
map:"M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13",sword:"M20 4l-9.5 9.5M20 4h-4.5L7 12.5M20 4v4.5L11.5 17M6 12l6 6M4.5 19.5l3-3",hand:"M8 12V6.5a1.4 1.4 0 0 1 2.8 0V11M10.8 10V5a1.4 1.4 0 0 1 2.8 0v5M13.6 10V6a1.4 1.4 0 0 1 2.8 0v5M16.4 11V8.5a1.4 1.4 0 0 1 2.8 0v5.5a7 7 0 0 1-7 7h-.8a6 6 0 0 1-5.1-2.9L4 14.6a1.4 1.4 0 0 1 2.3-1.6L8 15",
run:"M14 3.5a1.6 1.6 0 1 1 0 .01M9 9l3.5-2 3 3 3 .5M12.5 7l-2 6 3.5 3-1 5M10.5 13l-2.5 3H4.5",sneak:"M15 5a1.6 1.6 0 1 1 0 .01M8 13l4.5-3 3 2.5M12.5 10l-1 4.5 4 1.5 1.5 4M11.5 14.5L7 17H4",close:"M6 6l12 12M18 6L6 18"};
function ico(k){return '<svg viewBox="0 0 24 24"><path d="'+ICO[k]+'"/></svg>'}
function toast(m,kind){if(!ROOT)return;var box=$s("svtoast");if(!box)return;var d=document.createElement("div");if(kind)d.className=kind;d.textContent=String(m).replace(/^(?:[\p{Extended_Pictographic}\uFE0F]\s*)+/u,"");var old=box.lastElementChild;
  if(old&&old.textContent===d.textContent&&!old.classList.contains("out"))return;
  if(old&&old.className===d.className&&!kind)old.remove();
  box.appendChild(d);
  while(box.children.length>2)(Array.from(box.children).find(function(n){return n!==d&&!n.classList.contains("bad")})||box.firstChild).remove();
  setTimeout(function(){d.classList.add("out");setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},500)},kind?3800:3000)}
function closePanel(){benchMenu=null;PANEL=null;LOOT=null;var p=$s("svpan");if(p){p.innerHTML="";p.className="wl"}}
function layer(kind,html){resetControls();PANEL=kind;var p=$s("svpan");p.className="wl on";p.innerHTML=html}
function win(cls,title,sub,body,foot,bid2){return '<div class="win '+cls+'"><div class="wh"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'<button class="x" data-a="close">'+ico("close")+'</button></div><div class="wb svscroll"'+(bid2?' id="'+bid2+'"':'')+'>'+body+'</div>'+(foot?'<div class="wf">'+foot+'</div>':'')+'</div>'}
function bar(v,c){return '<i><u style="width:'+clamp(v,0,100)+'%;background:'+c+'"></u></i>'}
/* ----- 가방 · 주변 ----- */
/* 소지품과 제작대. 같은 아이콘을 단축칸과 상세 화면에 사용한다. */
var groundPaint=Object.create(null);
var INV_ART=(function(){
  var icons=Object.create(null);
  function paint(ids,body,base,light,shade){
    var art='<svg class="inv-art" viewBox="0 0 32 32" aria-hidden="true" stroke="none">'+
      '<path fill="#'+base+'" d="'+body+'"/><path fill="#'+shade+'" d="'+light[1]+'"/>'+
      '<path fill="#'+light[2]+'" d="'+light[0]+'"/></svg>';
    var layers=[body,base,light[1],shade,light[0],light[2]];
    ids.split(' ').forEach(function(id){icons[id]=art;groundPaint[id]=layers});
  }
  var gold='f1bd64',cream='fff0c8',brown='865236',iron='b4d8d6',slate='557478',wood='ce8d4c';
  paint('stick goad','M2 26l8-10 2-1 10-11 4-2 3 4-3 3-9 8-2 3-10 10z',wood,['M3 26l8-10 2-1L24 4l2 1L12 18l-8 9zM10 20l1-1 3 3-1 1zm-2 3 1-1 3 3-1 1z','M5 29l10-12L28 5l1 1-12 11-2 3-10 10z',cream],brown);
  paint('staff','M3 27L17 6c6-9 17 0 10 7-5 5-10-3-5-4 1 3 4 1 3-1-1-3-4-2-6 1L6 30z',wood,['M4 27L18 6q4-5 8-1-4-2-7 2L5 28z','M7 21l3-4 3 2-3 4z',cream],brown);
  paint('purifier','M3 13L11 3H22L30 13L16 30Z','62b9bd',['M3 13L11 3L15 4L10 13L16 30ZM14 13L17 4L22 13Z','M30 13L22 13L16 30ZM3 13H10L16 30Z','d6f4e5'],'368086');
  paint('skin','M18 2l10 5-3 4q3 11-10 17C2 32-2 12 12 10z',wood,['M6 21q-3-9 8-9-8 3-8 9M17 4l1-2 10 5-1 2zM15 13q-8 10 0 10 7 0 0-10','M25 8l-4 3c4 10-8 18-17 11 5 14 25 3 21-11l3-4-11-5z','b9eced'],brown);
  paint('manna bread matzo ration cake figcake','M5 13C7 6 21 4 26 10s6 15-5 16H9C2 26-1 20 5 13z','e2a052',['M8 18q-2-7 6-9-5 3-6 9m7-2q-2-7 6-7-5 1-6 7m6 1q0-5 5-5-4 2-5 5','M3 18q10 10 26-2c0 8-4 10-9 10H9c-5 0-7-3-6-8',cream],'a95931');
  paint('oil honey bottle ejar meal gideon','M10 3h12v4h-2v3c10 0 7 12 2 18H10C4 22 2 10 12 10V7h-2Z','dfa466',['M10 8h12v2H10ZM6 16h20v2H6Zm1 5h18v2H7Zm4-8 2-1v3h-2z','M19 10q7 6-4 18h7q11-17-3-18M12 6h8v2h-8',cream],'9a5636');
  paint('water','M16 2C12 10 6 14 6 19a10 10 0 0020 0C26 14 20 10 16 2','72bfde',['M10 16q-3 9 6 10-6-3-6-10','M16 29Q30 25 22 12q3 10-6 17',cream],'428ab2');
  paint('log plank','M2 22l1-5L20 3l5 1 5 6v5L13 29H8z',wood,['M4 17l6-1 5 6-1 5-5 2-6-4zM8 15L21 4l3 1L11 15z','M13 24l17-13v4L13 29zm-7-5 5 1 1 5-5-1z',cream],brown);
  paint('nails arrow','M3 30l5-9L21 8l-3-3 3-3 9 9-3 3-3-3L10 25z',iron,['M6 26L22 8l1 1zM19 5l2-2 8 8-2 1z','M8 25l16-16 5 3-2 2-3-3L10 25l-7 5z',cream],slate);
  paint('hammer','M3 26L19 9l4 4L7 30z',wood,['M13 4l5-2 12 12-6 6-9-10-7-1z','M8 9l9-5 10 12-3 4-9-10zM5 27l8-9 1 1-8 9z',iron],slate);
  paint('ehud sword','M9 19L22 4l8-2-2 8-15 13z',iron,['M2 27l6-6-4-4 2-2 11 11-2 2-4-4-6 6z','M11 22L30 2l-2 8-15 13z',gold],slate);
  paint('jaw','M4 17l5 4 8-7 8-10 4 1-7 16-14 7-6-8z',cream,['M10 21l-3-4 2-2 4 3zm4-4-3-4 3-2 3 3zm4-4-3-4 3-2 3 3z','M10 26L28 7l-6 14z',iron],'c48949');
  paint('linen','M3 13l2-6 7-4q4 5 8 0l7 4 2 6-5 3-2-3 2 15H8l2-15-2 3z','dfd8bf',['M12 3q4 5 8 0l-4 8zM8 25h16v2H8z','M10 9L8 16l-5-3 5 1zm12 0 3 5 4-1-5 3zm-2 3 4 16h-6z','fffbe9'],'ad9c7c');
  paint('tunic','M2 15l2-9 8-3q4 5 8 0l8 3 2 9-6 2-2-4 2 15H8l2-15-2 4z','50738d',['M10 4l2-1 1 24h-2zm10-1 2 1-1 23h-2zM9 19h14v2H9zM2 13l6 2v2l-6-2zm22 2 6-2v2l-6 2z','M12 3q4 5 8 0l-4 7zM9 12l-1 5-6-2 5-1zm13 1 4 1 4-1v2l-6 2zM15 21l2 7h-4z','d6b77d'],'273e57');
  paint('cloak','M11 3h10l5 6 4 17-13 4-14-4L6 9z','973f32',['M16 11l4 18-7-1zm-3-8h6l-3 4zM6 9l10 3 10-3-10 5zM15 9h3v3h-3z','M11 3l5 6 5-6-5 8zM13 14L9 27l-6-1zm5 0 3 14 7-2z','d9bd88'],'642c26');
  paint('robe','M4 7l8-4 4 6 4-6 8 4 3 11-5 2-4-7 3 15-9 2-9-2 3-15-4 7-5-2z','ad5c46',['M11 3l1-1 4 7 4-7 1 1-4 9 1 17h-3l1-17zM8 16h16v2H8z','M9 10L5 19l2 1 3-8zm12 2 3 16-5 1z','d9bf8e'],'66372c');
  paint('cloth','M3 23l3-15 16-5 8 9-5 14-17 3z','479d9b',['M8 10l12-4 2 2-12 4zm1 13l14-4 3-8 2 2-4 10-14 3z','M6 8l6 6-4 15-5-6zm6 6 18-2-18 6z',cream],'216269');
  paint('bandage obandage','M2 11l8-6 19 10-8 12-18-8z',cream,['M9 11l4 2 1-3 4 2-2 3 4 2-2 3-4-2-2 3-3-2 2-3-4-2z','M21 26c-2-9 12-17 9-6q-2 8-9 6zm3-3q4 1 4-5-4 1-4 5M3 17l18 8v2L3 19z','d05c45'],'c69f7b');
  paint('balm hyssop bitter','M14 25Q2 26 2 12q15 1 12 13M16 19Q8 6 20 2q5 9-4 17M17 24q0-12 13-12-1 13-13 12','9cd888',['M15 30l-2-7-8-8 10 7 2-14v14l10-7-10 9v6z','M20 21l8-7q-1 9-8 7M5 17l7 7q-5 1-7-7',cream],'408970');
  paint('lamp campfire','M16 1c0 9-10 7-8 15s17 5 16-2c0-5-4-9-8-13','e57335',['M16 10q-7 9 0 10 6 0 0-10M2 19h28l-4 4H8zm8 8h13v2H10z','M7 22h19q-9 12-19 0',cream],wood);
  paint('scroll note diary','M8 4h18v21H7L5 7z',cream,['M27 3c4 0 4 7 0 7h-3V6H9v14h12q4 5 8 4c-1 3-3 4-6 4H6c-5 0-5-8-1-8h1V7q0-4 4-4Z','M12 9h10v2H12Zm0 4h7v2h-7Zm-7 9c-2 2 2 5 3 2h12l-1-2z',gold],brown);
  paint('pomeg fig dates olive lentil','M16 9C-1 3 1 28 16 29S33 4 16 9','d56951',['M7 20q-1-10 7-9-5 3-7 9M15 9q-4-8 11-7-3 8-11 7','M5 20Q27 27 24 9c11 6-4 32-19 11','b5d98d'],'9b3e41');
  paint('egg eggc','M6 19C6 13 12 3 16 3s10 10 10 16a10 10 0 11-20 0',cream,['M12 17q6-5 9 2t-8 5q-5-1-1-7','M7 22q10 8 19-4-1 16-19 4',gold],'d39159');
  paint('fish fishc fishs','M8 13q14-12 22 3-9 14-22 3l-6 4 1-7-1-7z',iron,['M22 12h3v3h-3zm-6-4-2 8-3-8z','M8 18q12 4 21-3-10 14-21 3',cream],slate);
  paint('barley','M16 24Q6 23 5 16q8-1 11 8m0 0q0-7 11-8-3 8-11 8M15 16Q6 15 7 7q7 1 8 9m2 0q0-8 8-9-2 9-8 9M16 12Q10 7 16 1q5 8 0 11',gold,['M15 29V15h2v14Z','M9 20l7 3 7-4-7 7Z',cream],wood);
  paint('flour salt loaves','M2 13h28q-3 15-14 15S4 21 2 13','aa6c48',['M4 13Q14-3 28 13Z','M3 16h26l-2 4H5z',cream],gold);
  paint('shield','M16 2Q9 7 4 6q0 18 12 24Q28 24 28 6q-7 0-12-4',gold,['M15 9h2v4h5v2h-5v7h-2v-7h-5v-2h5z','M16 6L7 9q0 10 9 17 9-7 9-17z',cream],slate);
  paint('basket','M3 13Q16 8 29 13L25 27Q16 31 7 27Z',wood,['M7 16Q16 19 25 16L24 19Q16 22 8 19ZM8 22Q16 25 24 22L23 25Q16 27 9 25ZM4 11Q6 -4 16 8Q26 -4 28 11L24 11Q24 3 16 11Q8 3 8 11Z','M3 13Q16 6 29 13Q16 20 3 13ZM9 18L10 26L12 26L11 18ZM21 18L20 26L22 26L23 18Z',gold],brown);
  paint('pack barrel','M5 8q11-11 22 0v19H5z',wood,['M12 13h8v5h-8zm2-9V2h5v3z','M6 17v8h20v-8zM6 10v4h20v-4z',gold],brown);
  paint('bow','M2 25Q7 2 29 3l-2 3Q10 6 6 27z',wood,['M3 27l8-4 6-6-2-2-6 6-2 1-3-3 3 7zm8-8L26 4l-6 2 6-2-1 6-1-4-13 14z','M4 26L27 4l1 1L5 27z',cream],gold);
  paint('axe','M3 26L22 3l4 3L6 30Z',wood,['M13 2l9 5 8 5q-1 8-8 11l-3-11-9-6z','M20 10l7 6-5 5zM6 25l8-10 1 2-7 10z',iron],slate);
  paint('saw','M2 21l8-6 8 8-6 7z',wood,['M7 15L27 2l3 4-2 4-3-1v5l-3-2-1 5-3-1-2 6z','M6 21l3-2 5 4-3 3zM9 15L28 4l1 2L10 17z',iron],slate);
  paint('shovel','M3 26L22 5l4 2-21 22z',wood,['M2 29l1-11 7-3 7 7-4 7zm18-24 4-4 7 6-5 5-3-2 4-3-3-2-2 2z','M3 29l10-11 4 4-4 7z',iron],slate);
  paint('belt','M3 9q12 6 26 0l-1 12q-12 6-24 0z',brown,['M11 12h11v11H11zm2 2v7h7v-7zM6 12h2v8H6zm18 1h2v7h-2z','M3 10l1 9 6 2v-7zm19 4v7l6-2v-8z',gold],wood);
  paint('shoes','M3 6h10l-2 10q11 2 8 9H3zm14-3h10l-2 9q6 2 5 9h-9q-1-4-5-5z',wood,['M3 8h10v3H3zm14-3h10v3H17z','M3 20l15 1v4H3zm18-2h9v3h-9z',gold],brown);
  paint('helm','M3 19Q3 4 16 4t13 15l-2 8-6 1v-8H11v8l-6-1z',gold,['M5 13q1-9 10-8l-2 8zM16 4l3 10h9v3H4v-3h11z','M6 18h20l-3 3v6l-3 1V20h-8v8l-4-2v-5z',cream],slate);
  paint('breast','M8 3q8 8 16 0l5 7-5 5 1 11-9 4-9-4 1-11-5-5z',iron,['M8 3l8 6 8-6-2 6-6 3-6-3zm0 19 8 2 8-2v3l-8 2-8-2z','M16 12l9-4-2 11-7 3zM9 10l6 3-6 5z',gold],slate);
  paint('stone','M3 14l9-8 11 2 7 13-8 6H9l-7-5Z',iron,['M3 15l8-8 11 2-5 6z','M3 15l14 1 5-6 8 11-8 6H9l-7-5Z',cream],slate);
  paint('cord sling net','M4 12q8-16 19-6t-3 21Q3 33 4 12','b9443b',['M5 10l19 15 2-3L8 8zm7-5 15 12L26 12l-9-8zM3 14l15 13-6-1-8-7z','M21 6L6 23l2 2L23 9zM26 10L11 26l4 1 12-14z',gold],brown);
  paint('harp','M3 5q2-4 6 0l-2 8q9 24 18 0l-2-8q4-4 6 0l-1 12q-12 24-24 0Z',gold,['M10 9h2v11h-2zm5 0h2v14h-2zm5 0h2v11h-2z','M6 6h20v4H6zm5 21h10v3H11z',cream],wood);
  paint('shofar','M3 17Q24 30 23 4l7 5Q24 39 2 20z',wood,['M22 3l9 5-2 4-9-6zM4 15l4 4-3 4-4-3z','M16 18l4 7 4-3-6-6z',cream],brown);
  paint('quail quailc','M8 15Q8 1 21 4c16 6 6 21-8 18Z','c5663b',['M11 18l3 4-6 7q-8 3-6-4zM12 12q2-8 10-6-7 0-10 6','M9 14q12 5 18-6 4 9-10 14h-4z',cream],brown);
  paint('locust','M3 21L18 8l11 4-1 6-19 6z','89bb6e',['M7 19L11 7l10 12-10-6zM23 9l6-6-2 8z','M8 21l14-6-1 3-14 5zm17-9h2v2h-2zm-6 7 4 7-6-5z',gold],slate);
  paint('milk','M7 5h18l-2 23H9z',cream,['M5 3h22v4H5zm3 9h16v2H8z','M19 7l-1 19h5l2-19z',gold],iron);
  paint('cheese','M3 15l15-9q10 2 11 8v10H3z',gold,['M3 15l15-9q10 2 11 8zm3 3h3v2H6z','M4 21h4v3H4zm9-4h5v4h-5zm9 2h5v4h-5z',cream],wood);
  paint('torch','M6 28l11-15 4 3-11 14z',wood,['M13 13q-2-9 8-8l6-4q6 21-12 16z','M11 18l3-5 8 5-5 4zM16 13l7-5q-1 10-7 5',gold],'e57136');
  paint('grapes','M5 13q-2-7 6-6t7 1q7-4 9 4l-4 7-6 10-8-7z','9870b2',['M9 11h3v3H9zm8 1h4v4h-4zm-5 6h4v3h-4z','M15 8q3-10 11-5-3 6-11 5','d3a4c3'],'76bb66');
  paint('stew tea','M2 13h28q-3 15-14 15S4 21 2 13',brown,['M3 13Q14 3 29 13Z','M3 16h26l-2 4H5zM8 2h2v5H8zm6-1h2v4h-2zm7 1h2v5h-2z','f38f45'],cream);
  return icons;
})();
function itemArt(id){return INV_ART[id]||(IT[id]||OT[id]||{}).ic||""}

var LOOT=null,LTAB=null,CMI=-1,CONTS=[],INVFILTER='all';
var bagTabs={all:'전체',gear:'장비',food:'식량',heal:'치료',tool:'재료',special:'특별'};
var bagKind={w:'gear',l:'gear',a:'gear',f:'food',d:'food',h:'heal',m:'tool',t:'tool',s:'special',r:'special'};
var bagOrder={w:0,a:1,l:2,d:3,f:4,h:5,r:6,s:7,t:8,m:9};
function catLabel(d){return {f:'식량',d:'물통',h:'치료',m:'재료',t:'도구',w:'무기',a:'장비',l:'등불',s:'특별',r:'말씀'}[d.c]}
function gearEffect(it){
  var d=IT[it.id];
  if(spoiled(it))return '배탈 위험 · 포만감 감소';
  if(d.c==='w')return '공격 '+d.dmg+' · 거리 '+d.rng;
  if(d.c==='d')return (it.bad===2?'독이 든 물 ':it.bad&&it.c?'탁한 물 ':'물 ')+it.c+'/'+d.cap;
  if(d.c==='f')return d.raw?'날것 · 배탈 위험':'포만감 +'+d.h+(d.th?' · 물 +'+d.th:'');
  if(d.c==='h')return '체력 +'+d.heal+(d.stop?' · 지혈':'');
  if(d.slot==='body'){
    var effects=[];
    if(d.warm)effects.push('보온 +'+d.warm);
    if(d.qt)effects.push('발소리 '+(d.qt>0?'−':'+')+Math.round(Math.abs(100*d.qt))+'%');
    if(d.rain)effects.push('빗물 젖음 −'+Math.round(100*d.rain)+'%');
    if(d.def)effects.push('피해 −'+Math.round(100*d.def)+'%');
    return effects.join(' · ');
  }
  if(d.def)return '받는 피해 −'+Math.round(100*d.def)+'%';
  if(d.c==='a'&&d.cap)return '적재량 +'+d.cap;
  return '';
}
function invArtBox(id){return '<span class="ic">'+itemArt(id)+'</span>'}
function bagRow(it,i,own){
  var d=IT[it.id],eq=isEq(it),key=own?P.hot.indexOf(it.id):-1;
  var sub=itSub(it).replace('🕒 ','').replace(/물 \d+\/\d+/,''),stats=gearEffect(it);
  var hint=[stats,sub].filter(Boolean).join(' · ')||catLabel(d);
  var act=own?'it':'lt',quick=own&&itActs(it)[0],use='';
  if(quick&&['eq','eat','drink','heal','read'].includes(quick[0])&&!spoiled(it)&&!d.raw&&!(it.bad&&it.c)){
    var label=({eq:d.slot==='body'?(eq?'벗기':'입기'):eq?'해제':'장착',eat:'먹기',drink:'마시기',heal:'치료',read:'읽기'})[quick[0]];
    use='<button class="inv-fast" data-a="ia" data-i="'+i+'" data-k="'+quick[0]+'"'+
      (d.c==='d'&&!it.c?' disabled':'')+'>'+label+'</button>';
  }
  var checked=panHas(it),warn=spoiled(it)||d.raw||it.bad&&it.c;
  var info=own?'':'<button class="pan-detail" aria-label="물건 정보" data-a="panInfo" data-i="'+i+'">⋯</button>';
  var mark=eq?'<i class="pan-worn" aria-label="장착 중">'+ico("hand")+'</i>':
    '<button class="pan-mark" data-a="panMark" data-i="'+i+'" aria-label="'+escH(itName(it))+' 선택" aria-pressed="'+checked+'"><i></i></button>';
  var pct=d.dur?it.c/d.dur:d.burn?it.c/100:d.c==='d'?(it.c||0)/d.cap:it.sp!==undefined&&d.sp?(it.sp-G.T)/d.sp:null;
  var meter=pct==null?'':'<u class="pan-meter"><i style="width:'+clamp(Math.round(pct*100),0,100)+'%;background:'+
    (warn||pct<=.18?'#dc8565':d.c==='d'?'#87c5ec':pct<.49?'#dbb778':'#78c6ad')+'"></i></u>';
  return '<div class="tr bag-row'+(warn?' spoil':'')+(eq?' equipped':'')+(checked?' pan-picked':'')+'" data-a="'+act+'" data-i="'+i+'">'+
    mark+'<span class="ic">'+itemArt(it.id)+meter+'</span><span class="nm"><strong>'+escH(itName(it))+((it.n||1)>1?' <em>×'+it.n+'</em>':'')+
    (eq?'<span class="tag">'+(eq==='body'?'착용':'장착')+'</span>':'')+(key>=0?'<kbd>'+(key+1)+'</kbd>':'')+'</strong><small>'+escH(hint)+'</small></span>'+
    '<span class="inv-w">'+Math.round(itW(it)*100)/100+'</span>'+(own?use||'<span class="pan-menu">⋯</span>':
    (it.n>1?'<button class="inv-fast" data-a="lt" data-i="'+i+'" data-k="one">1개</button>':'<span class="inv-arrow">←</span>')+info)+'</div>';
}
/* 모서리에 붙인 장식장 위로는 손을 뻗을 수 있다. 벽과 닫힌 창은 통과할 수 없다. */
function lootBarrier(x,y){return solidXY(x,y)&&st[I(x,y)]!==FURN}
function lootReach(x,y,range){
  var dx=x-P.x,dy=y-P.y,d=hyp(dx,dy);
  if(d>range)return false;
  var n=Math.ceil(d/.09),px=P.x|0,py=P.y|0;
  for(var step=1;step<=n;step++){
    var tx=(P.x+dx*step/n)|0,ty=(P.y+dy*step/n)|0;
    if(tx!==px&&ty!==py&&lootBarrier(px,ty)&&lootBarrier(tx,py))return false;
    if(tx===(x|0)&&ty===(y|0))return true;
    if(lootBarrier(tx,ty))return false;
    px=tx;py=ty;
  }
  return true;
}
function nearConts(){
  return OB.filter(function(o){
    return o.inv&&(o.t!=='stash'||o.dug)&&lootReach(o.x+.5,o.y+.5,1.75);
  }).sort(function(a,b){
    return hyp(a.x+.5-P.x,a.y+.5-P.y)-hyp(b.x+.5-P.x,b.y+.5-P.y);
  });
}
function floorItems(){return GI.filter(function(g){return lootReach(g.x,g.y,1.6)})}
function lootSearch(o,quiet){
  if(P.act||P.sleep||G.over||!o||o==='floor')return;
  if(nearConts().indexOf(o)<0)return toast('가까이 다가가야 열 수 있어요','bad');
  if(!o.inv||!o.inv.length)return;
  if(o.srch)return goodsShow(o);
  var fromBag=PANEL==='bag';
  if(PANEL)closePanel();
  P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);
  startAct(furnishingName(o)+(quiet?' 살피는 중':' 뒤지는 중'),quiet?1.6:.65,function(){
    if(nearConts().indexOf(o)<0||G.over)return;
    var note=goodsReveal(o);
    if(!PANEL&&o.inv.length){
      if(fromBag)openInv(o);
      else goodsShow(o,note)
    }
  },{nz:quiet?1.4:7,snd:"search",si:quiet?.49:.36,quiet:quiet,container:o});
}
function lootClock(){
  var mode=challenge();
  return '<span class="loot-clock '+mode+'">'+(mode==='story'?'시간 정지':mode==='hard'?'실시간 진행':'시간 ×0.2')+'</span>';
}
function lootClosed(o){
  return '<div class="loot-closed"><strong>'+furnishingName(o)+' 안이 보이지 않아요</strong>'+
    '<p>서두르면 소리를 듣고 무리가 몰려올 수 있어요. 움직이면 수색을 멈춰요.</p>'+
    '<button class="bt w" data-a="search" data-k="quiet">조용히 살피기 · '+panSeconds(1.6)+'초</button>'+
    '<button class="bt w" data-a="search" data-k="quick">빠르게 뒤지기 · '+panSeconds(.65)+'초</button></div>';
}
function openBag(){openInv(null)}
function openLoot(o){if(o&&o.inv&&o.inv.length)goodsShow(o,goodsReveal(o))}
function invScroll(id){var el=$s(id);return el?el.scrollTop:0}
function revealTab(el){if(el)el.parentNode.scrollLeft=el.offsetLeft-(el.parentNode.clientWidth-el.offsetWidth)/2}
function invHeading(title,caption){
  return '<div class="wh"><b>'+title+'</b><small>'+caption+'</small><button class="x" data-a="close" aria-label="닫기">'+ico('close')+'</button></div>';
}
function openInv(o){
  if(P.sleep||G.over)return;
  if(P.act)cancelAct('가방을 열어 작업을 멈췄어요');
  if(!o&&goodsLive())o=goods.source;
  if(!o&&PANEL!=="bag"&&inCave())o=nearConts().find(function(c){return c.refuge});
  var bagY=invScroll('invBag'),lootY=invScroll('invLoot');
  var fresh=PANEL!=='bag',prev=$s('invBag'),prevLoot=$s('invLoot');
  if(fresh){panMarks=[];INVFILTER='all';LTAB=null;LOOT=null}
  CMI=-1;
  CONTS=nearConts();
  // An empty shelf is always usable for storage, even in legacy saves.
  CONTS.forEach(function(o){if(!o.inv.length)o.srch=1});
  if(o)LTAB=o;
  if(LTAB!=='floor'&&CONTS.indexOf(LTAB)<0)LTAB=CONTS.find(function(c){return c.inv.length})||(floorItems().length?'floor':CONTS[0]||'floor');
  panPrune();LOOT=LTAB==='floor'?null:LTAB;
  var locked=LOOT&&!LOOT.srch;
  var ground=floorItems();
  var src=locked?[]:LTAB==='floor'?ground.map(function(g){return g.it}):LTAB.inv;
  var w=WCACHE=invW(),cap=capW();
  var left=panRows(P.inv,true),right=panRows(src,false);
  var label='<span class="wt'+(w>cap?' over':'')+'">'+(w>cap?'과적 · ':'무게 ')+w+' / '+cap+
            '<span><u style="width:'+Math.min(100,w/cap*100)+'%"></u></span></span>';
  var mine='<div class="ctab svscroll">'+Object.keys(bagTabs).map(function(k){
    return '<button data-a="invfilter" data-k="'+k+'" class="'+(k===INVFILTER?'on':'')+'">'+bagTabs[k]+'</button>';
  }).join('')+'</div>';
  var lootTabs='<div class="ctab svscroll">'+CONTS.map(function(c,i){
    return '<button class="'+(LTAB===c?'on':'')+'" data-a="ltab" data-i="'+i+'">'+panName(c)+' <small>'+(c.srch?c.inv.length||'보관':'?')+'</small></button>';
  }).join('')+'<button class="'+(LTAB==='floor'?'on':'')+'" data-a="ltab" data-i="-1">바닥 <small>'+ground.length+'</small></button></div>';
  var items=left.map(function(e){return bagRow(e.it,e.i,true)}).join('');
  var nearby=locked?lootClosed(LOOT):right.map(function(e){return bagRow(e.it,e.i,false)}).join('');
  var plan=lootPlan(src,false),delay=lootDelay(plan);
  var take=plan.left?(plan.n?'가능한 만큼 · '+plan.n+'개':'짐을 덜어 주세요'):'모두 가져오기';
  if(plan.n)take+=' · '+(delay?panSeconds(delay)+'초':plan.n+'개')+(w+plan.w>cap?' (과적)':'');
  if(locked)take=P.sneak?'은신 수색 · 소음 1.4m':'일반 수색 · 소음 7m';
  if(!locked&&!src.length)take='닫기';
  var controls='<button class="bt" data-a="char">건강</button><button class="bt" data-a="climate">옷차림</button><button class="bt" data-a="craft">제작</button>';
  var apply='<button class="bt p" data-a="lall"'+(src.length&&!plan.n?' disabled':'')+'>'+take+' <kbd>E</kbd></button>';
  if(panMarks.length){
    controls='<button class="bt" data-a="panClear">선택 해제</button><span class="pan-note">'+panMarks.length+'묶음 선택</span>';
    var batch=panPlan();
    apply='<button class="bt p" data-a="panGo"'+(!batch.length?' disabled':'')+'>'+panCaption(batch)+' <kbd>E</kbd></button>';
  }
  var foot=panMarks.length?'작업 도중 움직이면 끝낸 물건까지만 옮겨요.':
    ROOT.classList.contains('touch')?'물건을 눌러 사용하거나 옮기세요. 왼쪽 칸을 체크하면 여러 개를 고를 수 있어요.':
    '끌기　옮기기　　　 · 　　　우클릭　물건 관리　　　 · 　　　Shift + 클릭　한 개　　　 · 　　　체크　여러 개 선택';
  layer('bag','<div class="win C inv-window inv-bag">'+invHeading(ico('bag')+'소지품'+lootClock(),label)+
    '<div class="inv-grid"><section>'+panBar(true,left,false)+mine+'<div class="wb svscroll" id="invBag">'+(items||'<div class="emp">이 분류에는 물건이 없어요.</div>')+
    '</div><div class="wf" id="panActions">'+controls+'</div></section>'+
    '<section>'+panBar(false,right,locked)+lootTabs+'<div class="wb svscroll" id="invLoot">'+(nearby||'<div class="emp">'+
      (LTAB==='floor'?'바닥에 놓인 물건이 없어요.':'비어 있는 '+panName(LOOT)+'입니다.')+'</div>')+
    '</div><div class="wf">'+apply+'</div></section></div><div class="pan-help">'+foot+'</div></div>');
  var bag=$s('invBag'),near=$s('invLoot');
  if(prev&&prev.filterId===INVFILTER)bag.scrollTop=bagY;
  if(prevLoot&&prevLoot.source===LTAB)near.scrollTop=lootY;
  bag.filterId=INVFILTER;near.source=LTAB;
  [bag,near].forEach(function(list){
    revealTab(list.previousElementSibling.querySelector('.on'));
  });
  panBind(bag,left);panBind(near,right);
}
function transferItem(inv,it){
  if(it.bad||it.c!==undefined||it.b!==undefined||it.id==='scroll')inv.push(it);
  else addTo(inv,it.id,it.n||1,it.sp===undefined?null:{sp:it.sp});
}
/* 계획은 원본 참조만 갖는다. 진행 중 취소되면 양쪽의 물건이 그대로 남는다. */
function lootPlan(items,one){
  var w=P.inv.reduce(function(sum,it){return sum+itW(it)},0);
  var free=capW()*1.3-w,plan={moves:[],w:0,n:0,left:0};
  items.forEach(function(it){
    var count=one?1:it.n||1,unit=itW(it)/(it.n||1);
    var n=Math.max(0,Math.min(count,Math.floor((free+.000001)/unit)));
    plan.left+=count-n;
    if(!n)return;
    plan.moves.push({it:it,n:n});plan.n+=n;plan.w+=unit*n;free-=unit*n;
  });
  return plan;
}
function lootDelay(plan){
  if(!plan.n||plan.n===1&&plan.w<=1.2)return 0;
  return Math.round(Math.min(2.6,(.14+plan.moves.length*.14+plan.n*.035+plan.w*.12)*(P.sneak?1.45:1))*10)/10;
}
function lootSplit(it,n){
  if(n===(it.n||1))return it;
  it.n-=n;return Object.assign({},it,{n:n});
}
function lootMove(o,items,one,reopen){
  if(P.act||P.sleep||G.over)return;
  var plan=lootPlan(items,one);
  if(!plan.n)return toast('짐이 너무 무거워요 · 물건을 내려놓거나 배낭을 메세요','bad');
  var delay=lootDelay(plan);
  function finish(){
    var ground=o==='floor',store=ground?floorItems():o.inv;
    if(!ground&&(!o.srch||nearConts().indexOf(o)<0))return;
    var available=ground?store.map(function(g){return g.it}):store;
    if(plan.moves.some(function(m){return available.indexOf(m.it)<0||(m.it.n||1)<m.n}))return;
    var check=lootPlan(plan.moves.map(function(m){return Object.assign({},m.it,{n:m.n})}),false);
    if(check.left)return toast('이제 짐이 너무 무거워요','bad');
    var manna=0,holy=false;
    plan.moves.forEach(function(m){
      var it=lootSplit(m.it,m.n);
      if(it===m.it){
        if(ground)GI.splice(GI.indexOf(store[available.indexOf(it)]),1);
        else store.splice(store.indexOf(it),1);
      }
      transferItem(P.inv,it);autoHot(it.id);
      if(ground&&it.id==='manna')manna+=m.n;
      if(['helm','breast','belt','shoes','shield','sword'].includes(it.id))holy=true;
    });
    WCACHE=invW();CTT=0;HC={};sfx(holy?'holy':'pick');
    if(manna){
      G.stats.manna=(G.stats.manna||0)+manna;
      if(!G.ev.mannaTip){G.ev.mannaTip=1;say('하늘에서 내린 양식이구나!')}
    }
    if(holy)toast('전신갑주 획득 · '+armorCount()+'/6','good');
    else if(plan.left)toast('짐이 무거워 '+plan.left+'개를 남겼어요');
    else if((!reopen||delay)&&(!goods||!available.length))toast((plan.moves.length===1?itName(plan.moves[0].it)+' ×'+plan.n:'물건 '+plan.n+'개')+' 챙겼어요');
    if(reopen&&(!PANEL||PANEL==='bag')){
      if(panAvailable(o).length)openInv(o);else if(PANEL==='bag')closePanel()
    }else if(goods&&goods.source===o)goodsRefresh();
  }
  if(!delay)return finish();
  if(PANEL)closePanel();
  startAct((P.sneak?'조용히 ':'')+plan.n+'개 챙기는 중',delay,finish,{nz:P.sneak?1:4,snd:'rustle',si:.55});
}
function lootGround(g){
  var ground=floorItems();if(ground.indexOf(g)<0)return;
  var items=g.it.id==='manna'?ground.filter(function(q){return q.it.id==='manna'}).map(function(q){return q.it}):[g.it];
  lootMove('floor',items,false,false);
}
function lootTake(i,all,one){
  var o=LTAB;
  if(o!=='floor'&&(!o||nearConts().indexOf(o)<0))return openInv();
  if(o!=='floor'&&!o.srch)return lootSearch(o,P.sneak);
  var src=o==='floor'?floorItems().map(function(g){return g.it}):o.inv;
  if(!src.length&&all)return closePanel();
  if(!all&&!src[i])return;
  lootMove(o,all?src:[src[i]],one,true);
}
function lootAll(){lootTake(0,true)}
function lootPut(i,one,floor){
  var it=P.inv[i],o=floor?'floor':LTAB;if(!it||isEq(it)||!o)return;
  if(o!=='floor'&&(!o.srch||nearConts().indexOf(o)<0))return openInv();
  var entry=lootSplit(it,one?1:it.n||1);
  if(entry===it)rmInst(it);
  if(o==='floor')GI.push({x:P.x,y:P.y,it:entry});
  else transferItem(o.inv,entry);
  CTT=0;sfx('tap');openInv();
}
/* 물건을 한 개씩 분해한다. 장비 교체와 재료 소비는 작업 완료 시점에 다시 검사한다. */
var SALVAGE={
  robe:{cloth:3},tunic:{cloth:2},cloak:{cloth:4},pack:{cloth:3},net:{cloth:2},sling:{cloth:1},
  staff:{stick:2},goad:{stick:2},bow:{stick:1,cloth:1},torch:{stick:1},
  axe:{stick:1},hammer:{stick:1},shovel:{stick:1}
};
function salvageLabel(parts){
  return Object.keys(parts).map(function(id){return IT[id].n+(parts[id]>1?' ×'+parts[id]:'')}).join(' + ');
}
function lootWork(it,key){
  var d=IT[it.id],repair=key==='repair',tear=key==='tear',parts=tear?{bandage:2}:SALVAGE[it.id];
  if(P.act||isEq(it)||P.inv.indexOf(it)<0)return;
  if(repair){
    if(!d.dur||it.c>=d.dur||it.id==='stick')return;
    if(!cnt('cloth')||!cnt('stick'))return toast('막대기 하나와 베 조각 하나가 필요해요','bad');
  }else if(!parts||(tear&&it.id!=='robe'))return;
  var soft=tear||['robe','tunic','cloak','net','pack','sling'].includes(it.id);
  closePanel();
  startAct(d.n+(repair?' 수리 중':soft?' 찢는 중':' 분해 중'),repair?2.2:soft?1.8:1.5,function(){
    if(isEq(it)||P.inv.indexOf(it)<0)return;
    if(repair){
      if(!cnt('cloth')||!cnt('stick')||it.c>=d.dur)return;
      take('cloth',1);take('stick',1);
      it.c=Math.min(d.dur,it.c+Math.ceil(d.dur*(.4+.04*skill('carp'))));
      addXP('carp',1);toast(d.n+' 수리 · 내구도 '+Math.round(it.c/d.dur*100)+'%','good');
    }else{
      take1(it);Object.keys(parts).forEach(function(id){give(id,parts[id])});
      toast(salvageLabel(parts)+' 획득','good');
    }
    WCACHE=invW();HC={};sfx('craft');
  },{snd:soft?'rustle':'craft',si:.65,nz:soft?1.2:4});
}
/* 아이템 메뉴 */
function itActs(it){var d=IT[it.id],A=[],eq=isEq(it);
  if(d.c==="f")A.push(["eat","먹기"]);if(d.c==="d"&&it.bad!==2)A.push(["drink","마시기"]);if(d.c==="h")A.push(["heal",d.stop?"상처 싸매기":"바르기"]);
  if(d.c==="d"||it.id==="purifier")A.push(["watercare","물 관리 · 정수와 끓이기"]);
  if(d.c==="w"||d.slot)A.push(["eq",d.slot==="body"?(eq?"벗기":P.eq.body?"갈아입기":"입기"):eq?"장착 해제":(d.c==="w"?"손에 들기":"착용하기")]);if(d.burn&&eq==="off")A.push(["lamp",P.lampOn?"불 끄기":"불 켜기"]);if(it.id==="lamp")A.push(["oil","기름 채우기"]);
  if(it.id==="scroll")A.push(["read","읽기"]);if(it.id==="stone")A.push(["lure","던져서 유인하기"]);if(it.id==="shofar")A.push(["shofar","불기"]);if(it.id==="harp")A.push(["harp","연주하기"]);if(it.id==="gideon")A.push(["gideon","던지기"]);if(it.id==="note")A.push(["note","읽기"]);if(it.id==="diary")A.push(["diary","읽기"]);
  if((A.length&&it.id!=='robe')||P.hot.indexOf(it.id)>=0)A.push(['hot',P.hot.indexOf(it.id)>=0?'단축칸에서 빼기':'단축칸에 넣기']);
  if(!eq){
    if(it.id==='robe')A.push(['tear','찢기 → 붕대 ×2']);
    if(d.dur&&it.c<d.dur&&it.id!=='stick')A.push(['repair','수리 · 베 조각 + 막대기'+(P.eq.main&&P.eq.main.id==='stick'&&cnt('stick')===1?' (장착 중)':'')]);
    if(SALVAGE[it.id])A.push(['salvage',(d.slot==='body'?'찢기':'분해')+' → '+salvageLabel(SALVAGE[it.id])]);
    var related=RC.filter(function(r){return usesMaterial(r,it.id)}).length;
    if(related)A.push(['uses','제작법 보기 · '+related+'가지']);
    var dest=LTAB&&LTAB!=='floor'&&LTAB.srch?furnishingName(LTAB)+'에 넣기':'바닥에 놓기';
    var ground=LTAB&&LTAB!=='floor'&&!LTAB.srch;
    if(it.n>1)A.push([ground?'floor1':'put1','1개만 '+dest]);
    A.push([ground?'floor':'put',(it.n>1?'전부 ':'')+dest]);
    if(LTAB&&LTAB!=='floor'&&LTAB.srch)A.push(['floor','바닥에 놓기']);
  }
  return A;
}
function openCM(rowEl,i){
  var old=ROOT.querySelector('.cm');
  if(old){old.remove();if(CMI===i){CMI=-1;return}}
  var it=P.inv[i];if(!it)return;
  CMI=i;
  var d=IT[it.id],m=document.createElement('div');
  m.panRef=it;m.panOwn=true;m.className='cm svscroll';
  var stats=[gearEffect(it),d.rngd?IT[d.ammo].n+' '+cnt(d.ammo):'',d.cd?'공격 간격 '+d.cd+'초':'',itSub(it)].filter(Boolean);
  m.innerHTML='<div class="ch"><b>'+itemArt(it.id)+escH(itName(it))+
    '<button data-a="it" data-i="'+i+'" aria-label="닫기">'+ico('close')+'</button></b>'+
    '<em>'+escH(stats.join(' · '))+'</em>'+escH(d.d||'')+'</div>'+panAmount(it,true)+'<div class="inv-actions">'+
    itActs(it).map(function(a){return '<button data-a="ia" data-i="'+i+'" data-k="'+a[0]+'">'+a[1]+'</button>'}).join('')+'</div>';
  ROOT.querySelector('.inv-bag').appendChild(m);
}
function itAct(i,k){var it=P.inv[i];if(!it)return;CMI=-1;switch(k){
  case"watercare":provisionOpen();return;case"eat":eatIt(it);break;case"drink":drinkIt(it);break;case"heal":healIt(it);break;case"eq":equipIt(it);break;case"lamp":lampToggle();break;case"oil":refillLamp(it);break;
  case"read":readIt(it);return;case"tear":case"salvage":case"repair":lootWork(it,k);return;
  case"uses":CRAFT_MAT=it.id;openCraft("uses");return;
  case"lure":closePanel();hordeDistract();return;case"shofar":shofarIt(it);return;case"harp":harpAct();return;case"gideon":gideonIt(it);return;case"note":readNote(it,false);return;case"diary":readNote(it,true);return;
  case"hot":var hi=P.hot.indexOf(it.id);if(hi>=0)P.hot[hi]=null;else{var e=P.hot.indexOf(null);if(e<0){P.hot.shift();P.hot.push(it.id)}else P.hot[e]=it.id}sfx("tap");break;
  case"put":case"put1":case"floor":case"floor1":lootPut(i,k==="put1"||k==="floor1",k==="floor"||k==="floor1");return;case"drop":dropIt(it);break}
  if(PANEL==="bag")openInv();else if(PANEL==="char")openChar()}
function autoHot(id){var c=IT[id]&&IT[id].c;if(!P.hot||P.hot.indexOf(id)>=0)return;if(id!=="stone"&&c!=="d"&&c!=="h"&&c!=="w")return;var e=P.hot.indexOf(null);if(e>=0)P.hot[e]=id}
function useHot(n){var id=P.hot[n];if(!id)return;var L=P.inv.filter(function(it){return it.id===id});if(!L.length){toast(IT[id].n+"이(가) 없어요");sfx("nope");return}var d=IT[id];
  if(d.c==="f"){var f=L.filter(function(it){return !spoiled(it)})[0]||L[0];eatIt(f)}else if(d.c==="d"){var w=L.find(function(it){return it.c>0&&!it.bad})||L.find(function(it){return it.c>0});if(w)drinkIt(w);else toast("물이 비었어요 · 우물이나 강에서 채워요","bad")}else if(d.c==="h")healIt(L[0]);
  else if(d.c==='w'||d.c==='a'||d.c==='l'){
    var equipped=L.find(function(it){return !!isEq(it)})||L[0];
    if(d.c==='l'&&isEq(equipped)==='off')lampToggle();
    else if(!isEq(equipped)){
      equipIt(equipped);
      if(isEq(equipped))toast(d.n+' 장착');
    }else toast(d.n+' 장착 중');
  }else if(id==='stone')hordeDistract();
  else if(id==='scroll')readIt(L[0]);
  else if(id==='shofar')shofarIt(L[0]);
  else if(id==='harp')harpAct();
  else if(id==='gideon')gideonIt(L[0]);
  else if(id==='diary'||id==='note')readNote(L[0],id==='diary');
  else return openBag();
  HC={};hud();
}
/* ----- 건강 · 능력 ----- */
var MOODD={"배고픔":"무언가 먹어야 해요","굶주림":"체력이 줄고 있어요! 당장 먹어요","목마름":"물을 마셔요 · 우물·강·물통","탈수":"체력이 줄고 있어요! 물을 마셔요","피곤함":"침상에서 잠을 자요","기진맥진":"느려지고 약해져요 · 꼭 자야 해요","두려움":"힘이 약해져요 · 기도하거나 말씀을 읽어요","공황":"힘이 크게 약해지고 잠도 못 자요","무거움":"짐이 무거워 느려요","다침":"체력이 낮아요 · 잘 먹고 쉬면 회복돼요","어둠":"등불을 켜거나 집 안으로 들어가요","붙잡힘":"밀치기(✋)나 공격으로 떨쳐 내요!","출혈":"피가 흘러 체력이 줄어요 · 붕대로 싸매요","독수리 날개":"지치지 않고 달릴 수 있어요","능력":"공격이 강해졌어요","전신갑주":"두려움이 절반 · 체력이 빨리 회복돼요","안개":"앞이 잘 안 보여요 · 무리도 당신을 잘 못 봐요","비":"빗소리가 발소리를 덮어 줘요"};
function openChar(){var L=[["체력",P.hp,"#c8463e"],["배부름",P.hun,"#d48b2c"],["물",P.thi,"#3f8fd0"],["기력",P.ene,"#8a7fd8"],["평안",100-P.fear,"#d8cf96"],["지구력",P.sta,"#8cb882"]];
  var a='<div class="info"><h4>몸 상태</h4>'+L.map(function(r){return '<div class="sr"><span>'+r[0]+'</span>'+bar(r[1],r[2])+'<b>'+Math.round(r[1])+'</b></div>'}).join("")+
  medButton()+climateInfo()+provisionInfo()+'<div class="sr"><span>짐</span><b style="width:auto;text-align:left">'+invW()+' / '+capW()+'</b></div>'+
  '<h4>장비</h4><div class="slots">'+SLOTS.map(function(s){var it=P.eq[s[0]];return '<div class="slot'+(it?" on":"")+'" data-a="slot" data-k="'+s[0]+'"><span>'+(it?itemArt(it.id):s[0]==="body"?itemArt("linen"):"·")+'</span><small>'+s[1]+'</small></div>'}).join("")+'</div></div>';
  var ac=armorCount(),b='<div class="info"><h4>하나님의 전신갑주 '+ac+' / 6</h4><div class="arm">'+["helm","breast","belt","shoes","shield","sword"].map(function(id){var has=P.inv.some(function(it){return it.id===id});return '<span class="'+(has?"on":"")+'">'+(has?itemArt(id):"?")+'</span>'}).join("")+'</div><div style="font-size:11px;color:var(--tx2)">회당 · 망대 · 대장간 · 여관 · 목자의 오두막의 빛나는 성물함에 있어요. 모두 갖추면 두려움이 절반!</div>'+
  '<h4>능력</h4>'+Object.keys(SKN).map(function(k){var x=P.xp[k]||0,l=lvOf(x),nx=lvNext(x),T=[0,20,60,140,260,450],pr=nx?((x-T[l])/(nx-T[l]))*100:100;return '<div class="sr"><span>'+SKN[k][1]+' '+l+'</span>'+bar(pr,"#8cb882")+'<b></b></div><div style="font-size:10.5px;color:var(--tx2);margin:-2px 0 4px 64px">'+SKN[k][2]+'</div>'}).join("")+
  '<h4>기록</h4><div style="font-size:11.5px;color:var(--tx2)">견딘 시간 '+survStr()+' · 흩어진 무리 '+G.stats.kills+' · 읽은 말씀 '+G.stats.read.length+'/'+VS.length+' · 먹은 양식 '+G.stats.eat+'</div></div>';
  layer("char",'<div class="win C inv-window"><div class="wh"><b>건강 · 능력</b><small>'+nameplate()+" · "+MODES[G.mode].n+' · '+day()+'일째</small><button class="x" data-a="close">'+ico("close")+'</button></div><div class="wb"><div class="cols"><div class="l svscroll">'+a+'</div><div class="r svscroll">'+b+'</div></div></div></div>')}

/* 맷돌과 화덕에서는 지금 할 수 있는 해당 작업을 우선 선택한다. */
var CRT='all',CRS=0;
var CRAFT_MAT=null;
function usesMaterial(r,id){
  return r.tool===id||r.req.some(function(q){return q[0]===id});
}
function openCraft(cat){
  var oldList=$s('invRecipes'),prevTop=invScroll('invRecipes');
  if(!oldList||!benchMenu||benchMenu.box&&!benchReach(benchMenu.box))benchReset();
  if(!oldList&&cat!=='uses'){
    CRAFT_MAT=null;
    if(CRT==='uses')CRT='all';
  }
  if(cat==='mill'||cat==='cook')CRT='c';
  else if(cat)CRT=cat;
  var recipes=RC.map(function(r,i){return {r:r,i:i,ok:benchLimit(r,benchRows(r,benchMenu.box))>0}})
    .filter(function(e){return CRT==='all'||(CRT==='uses'?usesMaterial(e.r,CRAFT_MAT):e.r.cat===CRT)})
    .sort(function(a,b){return +b.ok-+a.ok||a.i-b.i});
  if(!recipes.length)return;
  var same=oldList&&oldList.getAttribute('data-group')===CRT;
  if(!same||!recipes.some(function(e){return e.i===CRS})){
    var forStation=recipes.find(function(e){return e.ok&&e.r.st===cat})||recipes.find(function(e){return e.r.st===cat});
    CRS=(cat&&forStation?forStation:recipes[0]).i;
  }
  var tabs='<div class="ctab svscroll">'+(CRAFT_MAT?[['uses',IT[CRAFT_MAT].n]]:[]).concat([['all','전체'],['c','요리'],['h','치료'],['t','도구'],['a','옷']]).map(function(c){
    return '<button class="'+(CRT===c[0]?'on':'')+'" data-a="crt" data-k="'+c[0]+'">'+c[1]+'</button>';
  }).join('')+'</div>';
  var rows=recipes.map(function(e){
    var r=e.r,d=IT[r.id]||{};
    return '<button class="tr rc'+(e.ok?'':' no')+(e.i===CRS?' sel':'')+'" data-a="crs" data-i="'+e.i+'">'+invArtBox(r.id)+
      '<span class="nm">'+(r.lb||d.n)+(r.n>1?' <em>×'+r.n+'</em>':'')+'</span><span class="c">'+(e.ok?'가능':r.t+'초')+'</span></button>';
  }).join('');
  if(CRS!==benchMenu.recipe){benchMenu.count=1;benchMenu.recipe=CRS}
  var r=RC[CRS],d=IT[r.id]||{},m=benchMenu,stock=benchRows(r,m.box),max=benchLimit(r,stock);
  if(!max||m.count===3&&max<3)m.count=1;
  var n=m.count===BENCH_LIMIT?Math.max(1,max):m.count;
  m.order=benchPlan(r,n,m.box,stock);
  var ok=!!m.order;
  function req(haveIt,ic,what,status){
    return '<div class="req'+(haveIt?' ok':'')+'"><span>'+ic+'</span>'+what+'<b>'+status+'</b></div>';
  }
  var checklist=r.req.map(function(q,i){
    var u=stock[i],need=q[1]*n,hv=u.bag+u.extra+(n===1?u.worn:0),name=q[0]==='water'?'물':IT[q[0]].n;
    if(hv<need&&P.inv.some(function(it){return it.id===q[0]&&spoiled(it)}))name+=' (상한 재료 제외)';
    return req(hv>=need,itemArt(q[0]),name,q[0]==='water'&&hv>=99?'곁에 물':(u.extra?'가방 '+u.bag+' + '+panName(m.box)+' '+u.extra:hv)+' / '+need);
  }).join('');
  if(r.tool)checklist+=req(hasTool(r.tool),itemArt(r.tool),IT[r.tool].n,hasTool(r.tool)?'보유':'필요');
  if(r.st)checklist+=r.st==='cook'?provisionCheck(r,req,n,m.order&&m.order.heat):req(nearSt(r.st),OT.mill.ic,'맷돌',nearSt(r.st)?'곁에 있음':'곁으로 이동');
  if(r.place)checklist+=req(placeSpot(),'◇','바깥 빈 땅을 바라보기',placeSpot()?'설치 가능':'자리 필요');
  var title=(r.lb||d.n)+(r.n>1?' ×'+r.n:'');
  var warning=ok&&m.order.units[0].some(function(q){return q.worn});
  var detail='<div class="info"><div class="inv-result">'+invArtBox(r.id)+'<div><b>'+title+'</b><p>'+(d.slot==='body'?gearEffect(r)+'<br>':'')+escH(r.d||d.d||'')+'</p></div></div>'+
    '<h4>준비물　'+n+'회분</h4>'+checklist+(r.nz?'<p class="inv-danger">소음 반경 약 '+r.nz+'m</p>':'')+(warning?'<p class="inv-danger">장착 중인 장비가 재료로 쓰여요.</p>':'')+'</div>';
  var create=benchButtons(r,ok,n,max);
  layer('craft','<div class="win C inv-window bench">'+invHeading('만들기 · 요리',recipes.filter(function(e){return e.ok}).length+'가지 제작 가능 <button class="bt fort-link" data-a="fort">건축 <kbd>V</kbd></button> <button class="bt fort-link" data-a="grow">농사</button>' )+
    '<div class="inv-grid"><section>'+tabs+'<div class="wb svscroll" id="invRecipes" data-group="'+CRT+'">'+rows+'</div>'+benchSources()+'</section>'+
    '<section><div class="wb svscroll">'+detail+'</div><div class="wf svscroll">'+create+'</div></section></div></div>');
  revealTab($s('invRecipes').previousElementSibling.querySelector('.on'));
  if(same)$s('invRecipes').scrollTop=prevTop;
  else $s('invRecipes').querySelector('.sel').scrollIntoView({block:'nearest'});
}
function openPray(){
  var fl=skill('faith'),T=[0,20,60,140,260,450],xp=P.xp.faith,nx=lvNext(xp),pr=nx?(xp-T[fl])/(nx-T[fl])*100:100;
  var scrolls=P.inv.map(function(it,i){return [it,i]}).filter(function(p){return p[0].id==='scroll'});
  var actions='<div class="info"><div class="sr"><span>믿음 '+fl+'</span>'+bar(pr,'#e7bb71')+'<b>'+Math.round(pr)+'%</b></div>'+
    '<div class="sr"><span>두려움</span>'+bar(P.fear,'#d07971')+'<b>'+Math.round(P.fear)+'</b></div>'+
    '<button class="bt w" data-a="codex">복음의 증언　'+codexCount(codexState())+' / 4</button><div class="inv-pray"><button class="bt p w" data-a="prayNow">기도하기 · 4.5초</button>'+
    (cnt('harp')?'<button class="bt w" data-a="harp">수금 연주</button>':'')+'</div><h4>가진 두루마리</h4></div>';
  var rows=scrolls.map(function(p){
    var v=VS[p[0].b],rd=G.stats.read.indexOf(p[0].b)>=0;
    return '<button class="tr" data-a="rd" data-i="'+p[1]+'">'+invArtBox('scroll')+'<span class="nm">'+(v?v[0]:'펼치지 않은 말씀')+
      (rd?'':'<span class="tag">새 말씀</span>')+'</span><span class="c">읽기</span></button>';
  }).join('');
  var notes=G.stats.read.map(function(i){
    var v=VS[i];
    return '<button class="vn" data-a="vview" data-i="'+i+'"><b>'+v[0]+'</b>'+escH(v[1])+'</button>';
  }).join('');
  layer('pray','<div class="win C inv-window">'+invHeading('말씀과 기도','말씀 노트 '+G.stats.read.length+' / '+VS.length)+
    '<div class="inv-grid"><section class="svscroll">'+actions+(rows||'<div class="emp">회당의 두루마리 함이나 집 안의 궤를 찾아보세요.</div>')+
    '</section><section class="svscroll"><div class="info"><h4>말씀 노트</h4></div>'+
    (notes||'<div class="emp">두루마리를 읽으면 이곳에 말씀이 남아요.</div>')+'</section></div></div>');
}
function showVerse(v,first,msg,recent){layer("verse",'<div class="vcard"><div class="r">'+v[0]+'</div><p>'+escH(v[1])+'</p>'+(first?'<div class="g">처음 읽은 말씀 · 믿음이 자랐어요</div>':'')+'<div class="m">'+(recent?"마음이 조금 편안해졌어요":"두려움이 가라앉았어요")+(msg?" · "+msg:"")+'</div><button class="bt" data-a="close">아멘</button></div>')}

/* ----- 지도 ----- */
/* Explored roads and the current route, in the same orientation as the field. */
function openMap(){
  var goal=selectGoal();
  layer("map",'<div class="win C"><div class="wh"><b>'+(inCave()?"지하 동굴 지도":"성읍 지도")+'</b><small>'+escH(goal.title)+'　·　'+escH(goal.detail)+'</small><button class="x" data-a="close" aria-label="닫기">'+ico("close")+'</button></div><div class="wb map-main"><div class="mapw"><canvas id="svmap"></canvas><div class="leg" id="svmapmsg"><b style="color:#8fe8d0">● 나</b>　<b style="color:#f7cf82">◆ 목표</b>　발견한 장소</div></div>'+mapTools()+'</div></div>');
  var c=$s("svmap"),w=c.clientWidth||400,h=c.clientHeight||300,dp=Math.min(2,window.devicePixelRatio||1);
  c.width=w*dp;c.height=h*dp;
  var q=c.getContext("2d");q.scale(dp,dp);
  var g=q.createRadialGradient(w/2,h/2,1,w/2,h/2,w*.65);
  g.addColorStop(0,"#243d3d");g.addColorStop(1,"#091719");q.fillStyle=g;q.fillRect(0,0,w,h);
  var l=200,r=-200,t=200,b=-200,x,y,k;
  function bounds(x,y){var a=x-y,f=(x+y)*.65;l=Math.min(a,l);r=Math.max(a,r);t=Math.min(t,f);b=Math.max(b,f)}
  for(y=0;y<MH;y++)for(x=0;x<MW;x++)if(seen[I(x,y)])bounds(x+.5,y+.5);
  var path=goal.x==null?[]:journeyPath();
  path.forEach(function(p){bounds(p.x,p.y)});
  if(goal.x!=null)bounds(goal.x,goal.y);
  var stairs=caveStairs(),home=BL[G.home],homeX=home?(home.x0+home.x1+1)/2:stairs.x,homeY=home?(home.y0+home.y1+1)/2:stairs.y;
  bounds(stairs.x,stairs.y);
  if(inCave())refugeKnown().forEach(function(o){bounds(o.x+.5,o.y+.5)});
  if(!inCave())keepsakeRows().forEach(function(p){if(!p.done)bounds(p.x,p.y)});
  bounds(homeX,homeY);
  (G.ev.packs||[]).forEach(function(p){bounds(p.x,p.y)});
  var z=Math.min(18,(w-80)/Math.max(18,r-l+5),(h-56)/Math.max(12,b-t+5)),ox=w/2-(l+r)*.5*z,oy=h/2-(t+b)*.5*z-9;
  function X(x,y){return ox+(x-y)*z}
  function Y(x,y){return oy+(x+y)*.65*z}
  function diamond(x,y,s,color){
    q.fillStyle=color;q.beginPath();q.moveTo(x,y-s);q.lineTo(x+s,y);q.lineTo(x,y+s);q.lineTo(x-s,y);q.closePath();q.fill()
  }
  q.save();q.transform(z,.65*z,-z,.65*z,ox,oy);
  q.lineWidth=.5/z;q.strokeStyle="#cedfc517";q.beginPath();
  for(var i=-150;i<250;i+=4){q.moveTo(i,-150);q.lineTo(i,250);q.moveTo(-150,i);q.lineTo(250,i)}
  q.stroke();
  var colors=["#516c52","#886951","#a7997c","#bcac8b","#a47449","#c6ac71","#417b87","#a38241","#80583c"];
  for(y=0;y<MH;y++)for(x=0;x<MW;x++){
    k=I(x,y);var s=st[k],f=seen[k];
    if(!f&&bid[k]!==G.home)continue;
    q.fillStyle=s===WALL||s===TWALL?"#e0d1ac":isDoorish(s)?"#935437":s===TREE||s===THICK?"#324d3d":colors[fl[k]];
    q.fillRect(x-.012,y-.012,1.025,1.025)
  }
  q.restore();
  q.strokeStyle="#ffdb87";q.lineWidth=2.5;q.setLineDash([4,5]);q.beginPath();q.moveTo(X(P.x,P.y),Y(P.x,P.y));
  path.forEach(function(p){q.lineTo(X(p.x,p.y),Y(p.x,p.y))});q.stroke();q.setLineDash([]);
  function note(x,y,text,col,dx,dy){
    var a=X(x,y),b=Y(x,y);
    q.font='bold 12px '+UIF;q.textBaseline='middle';q.textAlign='center';q.fillStyle=col;
    q.lineJoin='round';q.strokeStyle='#0a1719';q.lineWidth=4;q.strokeText(text,a+dx,b+dy);q.fillText(text,a+dx,b+dy)
  }
  OB.forEach(function(o){
    var label=o.t==="stash"&&o.rev&&!o.dug?"보화":!seen[I(o.x,o.y)]?"":o.t==="well"?(o.dry?"마른 우물":wellPoisoned()?"독이 든 우물":"우물"):o.t==="holy"&&o.inv.length?"성물함":(o.t==="npcT"||o.t==="npcW")&&!o.done?"사람":"";
    if(label)note(o.x+.5,o.y+.5,label,o.t==="well"?"#a5eaff":"#fff4ca",0,3)
  });
  if(!inCave()){
  [[47.5,TY0],[47.5,TY1],[TX0,47.5],[TX1,47.5]].forEach(function(p){if(seen[I(p[0]|0,p[1]|0)])note(p[0],p[1],"성문","#f4e6cf",0,0)});
  if(z>4.5)atlasRooms().forEach(function(p){if(p.n!=="집"&&hyp(p.cx-P.x,p.cy-P.y)>2)note(p.cx,p.cy,p.n,"#d6d8d0",0,0)});
  Object.keys(G.ev.grow||{}).forEach(function(i){var p=G.ev.grow[i],x=i%MW+.5,y=(i/MW|0)+.5;diamond(X(x,y),Y(x,y),4,p.dead?"#c98c6e":p.ripe?"#f4ce63":"#b8dd83")});
  districtMap().concat(settlersMap()).forEach(function(p){note(p.x,p.y,p.label,"#c2dfa7",0,10)});
  }
  (G.ev.packs||[]).forEach(function(p){note(p.x,p.y,"유품 "+p.n,"#f4b69f",0,9)});
  c.addEventListener("click",function(e){
    var r=c.getBoundingClientRect(),u=ROT?e.clientY-r.top:e.clientX-r.left,v=ROT?r.right-e.clientX:e.clientY-r.top;
    if(inCave()&&refugeKnown().some(function(o){
      var x=o.x+.5,y=o.y+.5;
      if(hyp(X(x,y)-u,Y(x,y)-v)>10)return false;
      pinTo(x,y,refugeName(o));return true
    }))return;
    if(!inCave()&&keepsakeRows().some(function(p,i){
      if(p.done||hyp(X(p.x,p.y)-u,Y(p.x,p.y)-v)>9)return false;
      keepsakePin(i);return true
    }))return;
    var a=(u-ox)/z,b=(v-oy)/(.65*z),x=Math.floor((a+b)/2),y=Math.floor((b-a)/2);
    if(inb(x,y)&&(seen[I(x,y)]||bid[I(x,y)]===G.home))pinTo(x+.5,y+.5);
    else $s("svmapmsg").textContent="밝혀진 곳에 표식을 남길 수 있어요."
  });
  if(inCave())refugeKnown().forEach(function(o){
    var x=o.x+.5,y=o.y+.5;diamond(X(x,y),Y(x,y),4,"#bddacc");
    if(z>=5&&(!goal||goal.x!==x||goal.y!==y))note(x,y,refugeName(o),"#bddacc",0,-12)
  });
  if(home)note(homeX,homeY,"나의 집","#fff3d9",0,15);
  diamond(X(stairs.x,stairs.y),Y(stairs.x,stairs.y),6,"#f1ae72");
  if(!inCave()){
    var dock=harbourSpot();
    if(seen[I(dock.x|0,dock.y|0)])note(dock.x,dock.y,"상선","#d9ddd4",0,12)
  }
  keepsakeMarker(q,X,Y);
  newsMarkers(X,Y,note,diamond);roadMarker(X,Y,note);
  countryNotes(X,Y,note);
  note(stairs.x,stairs.y,inCave()?"지상 계단":"지하 동굴","#ffe2b0",0,13);
  if(goal.x!=null){var u=X(goal.x,goal.y),v=Y(goal.x,goal.y);diamond(u,v,10,"#523920");diamond(u,v,7,"#ffd779");note(goal.x,goal.y,G.ev.pin?"표식":"목표","#ffe4a7",0,-17)}
  q.fillStyle="#83ffda";q.beginPath();q.arc(X(P.x,P.y),Y(P.x,P.y),6,0,2*Math.PI);q.fill();q.strokeStyle="#0b2927";q.lineWidth=2.5;q.stroke()
}

/* ----- 멈춤 메뉴 ----- */
function openMenu(){var b='<div style="padding:6px 0"><div class="opt"><span>소리</span><button class="bt'+(OPT.snd?" on":"")+'" data-a="snd">'+(OPT.snd?"켜짐":"꺼짐")+'</button></div>'+
  '<div class="opt"><span>키보드 조작</span><button class="bt" data-a="oldKeys">'+(OPT.oldKeys?'2.0 방식':'생존 방식')+'</button></div>'+
  '<div class="opt"><span>화면 확대</span><div class="seg">'+["멀리","보통","가까이"].map(function(n,i){return '<button class="bt'+((OPT.zoom===undefined?1:OPT.zoom)===i?" on":"")+'" data-a="zoom" data-k="'+i+'">'+n+'</button>'}).join("")+'</div></div>'+
  '<div class="opt"><span>시야 · 소리 · 수색 표시</span><button class="bt'+(detailedCues()?" on":"")+'" data-a="sense">'+(detailedCues()?"켜짐":"꺼짐")+'</button></div>'+
  '<div class="opt"><span>목표까지 길 안내</span><button class="bt'+(OPT.path!==0?" on":"")+'" data-a="path">'+(OPT.path!==0?"켜짐":"꺼짐")+'</button></div>'+
  '<div class="opt"><span>가벼운 그래픽</span><button class="bt'+(OPT.low?" on":"")+'" data-a="low">'+(OPT.low?"켜짐":"꺼짐")+'</button></div>'+
  '<div class="opt"><span>시점 전환</span><button class="bt" data-a="changeViewpoint">'+(fpActive()?'쿼터뷰로 전환':'1인칭으로 전환')+'</button></div>'+
  '<div class="opt"><span>타이틀 배경</span><button class="bt" data-a="gateArt">'+['해돋이','은신처','성문','항구의 아침'][coverMode()]+'</button></div>'+
  '<div class="opt"><span>전체 화면</span><button class="bt" data-a="fs">전환</button></div>'+
  '<div class="sv-menu-actions"><button class="bt p" data-a="close">계속하기</button><button class="bt" data-a="help">도움말</button><button class="bt" data-a="savequit">저장하고 처음 화면으로</button></div>'+
  '<div style="padding:0 12px 10px;font-size:11px;color:var(--tx2)">'+MODES[G.mode].n+' · '+day()+'일째 '+clockStr()+' · 자동으로 저장돼요</div></div>';
  layer("menu",win("S","일시 정지","",b))}
var HELP='<div class="help"><p>“세상에서는 너희가 환난을 당하나 담대하라 내가 세상을 이기었노라”<br>요한복음 16:33</p><h3>목표</h3><p>검은 무리가 땅을 덮은 환난의 날. 집과 성읍을 뒤져 <b>양식·물·무기</b>를 모으고, 밤에는 숨고, 끝까지 살아남으세요. 새 여정의 목표는 40일 생존입니다. 두 번 결말을 보면 기한이 없는 무한 모드가 열려요. 배를 타고 떠난 여정도 포함됩니다.</p>'+
'<h3>초대교회 · 로마령 항구 마을</h3><p>예수께서 부활하신 뒤, 믿는 이들은 각자의 집에 모여 복음을 나눕니다. 순찰대를 피해 흩어진 이들이 네 장의 증언을 숨겨 두었습니다. 실제 지명과 연대를 따로 정하지 않은 이야기입니다.</p>'+
'<h3>성 밖의 세 불빛</h3><p>넓은 들판은 새 여정에서 열립니다. 지도에서 포도원이나 목초지를 눌러 길을 찾으세요. 포도즙을 세 번 짜면 봉화용 기름을 받습니다. 어린양을 어미에게 데려다주면 심지를 얻습니다. 양이 뒤처지면 잠깐 멈춰 주세요. 길을 잃으면 지도에서 다시 찾을 수 있습니다.</p><p>호숫가 언덕에서 불을 지키면 다음 새벽부터 집의 궤에 이웃의 선물이 놓입니다. 세 장소에서 하루 한 번씩 쉬어 갈 수도 있습니다. 결말과 별개로 진행하는 이야기입니다.</p>'+
'<h3>복음의 증언과 세 결말</h3><p><b>지도(M)</b>에서 증언을 선택하면 길이 표시됩니다. 북문 근처 동굴 계단에서는 E로 오르내리세요. 지하에서는 등불이 길을 밝히지만 악귀도 그 빛을 봅니다. 글을 주우면 <b>말씀과 기도(P)</b>에서 다시 읽을 수 있어요.</p><p>네 장을 모아 집에서 복음을 필사하고 정해진 기간을 버티면 진 엔딩입니다. 필사본 없이 버티면 생존 엔딩입니다. 동쪽 상선에 올라 밧줄을 풀면 언제든 탈출할 수 있습니다. 무한 여정에서는 배로 떠나는 결말만 열립니다.</p>'+
'<h3>흰 세마포 한 벌</h3><p>맨손으로 시작합니다. 집의 궤를 살펴보고 가방의 옷차림에서 옷을 갈아입어 보세요. 젖은 옷은 불 가까이에서 말릴 수 있습니다.</p>'+
'<h3>집을 수색할 때</h3><p>궤 옆에서 <b>E</b>나 수색 버튼을 짧게 누르면 아래에 물건이 나타납니다. 물건 하나를 누르거나 E로 모두 챙기세요. 수색 버튼을 계속 누르면 한 번에 챙깁니다. 상한 음식이나 날것, 오염된 물이 있거나 과적이 예상되면 먼저 목록을 보여 줍니다.</p><p>시간은 계속 흘러요. 자리를 뜨거나 조준하면 목록이 닫힙니다. 수색한 곳은 남은 물건만 바로 꺼냅니다. 빈 궤에는 가방(I)을 열어 물건을 넣을 수 있어요. 편지는 지도(M)에서 다시 읽고 물고기 표식을 찾으세요.</p><h3>성읍에서 살아남는 법</h3><p>여정 준비에서 시드를 다시 뽑거나 직접 입력하세요. 지도(M)에서 시드 번호, 첫날의 순찰과 비 소식을 볼 수 있어요. 같은 번호를 넣으면 같은 성읍을 다시 만납니다.</p><p>가방을 열면 이야기 난이도는 시간이 멈추고, 생존은 1/5 속도, 혹독함은 실시간이에요. 이동하면 수색이나 작업이 취소됩니다. <b>Tab</b>이나 + 버튼에서 주변 행동을 모두 살펴보세요. <b>T</b> 또는 시계 옆의 ▷▷ 버튼으로 4배속을 켜면 위험한 순간 자동으로 느려져요.</p>'+
'<p><b>J</b>로 상처를 보고 소독과 붕대 교체를 선택하세요. <b>V</b>로 건축하고 창문엔 가림막을 달아 불빛을 가리세요. 지도에서 밝혀진 곳에 표식을 찍거나 집으로 길을 찾을 수 있어요. 유품 회수로 시작했다면 사망 화면에서 같은 성읍을 이어서 플레이하고 쓰러진 자리에서 짐을 푸세요.</p>'+
'<h3>제작과 요리</h3><p>K에서 1회, 3회 또는 최대 12회까지 한 번에 만드세요. 가방을 먼저 쓰고, 수색한 보관함을 직접 선택하면 모자란 재료를 더 꺼냅니다. 도중에 움직이면 마친 작업까지만 재료와 불씨가 듭니다.</p><h3>문 앞에서</h3><p>문이나 창을 우클릭하거나 길게 눌러 귀를 기울이세요. 살금살금 이동 중에는 일반 문을 천천히 엽니다. 멀리 있는 궤나 찬장을 누르면 다가가서 살핍니다. 문은 다가간 뒤 한 번 더 누르거나 E로 여세요. 마우스 왼쪽 버튼을 바닥에 계속 누르면 그쪽으로 걷습니다. 마우스 휠을 누른 채 주변을 살피고, 휴대폰에서는 두 손가락으로 배율을 바꿀 수 있어요.</p>'+
'<h3>조준과 유인</h3><p><b>우클릭</b>은 대상 메뉴, 길게 누르면 조준이에요. X로 조준을 고정할 수도 있어요. 왼쪽 클릭으로 공격하세요. 휴대폰에서는 물건을 길게 눌러 메뉴를 열고, 공격 버튼을 끌어 조준하고 놓으세요. 달리기 버튼을 빠르게 두 번 누르면 전력 질주해요. 벽에 정면으로 부딪히면 휘청입니다.</p><p><b>맨손일 때는 밀치기만 가능해요.</b> 덤불에서 나뭇가지를 꺾거나 판자로 막대기를 만들어 가방에서 장착하세요. 무기를 들면 <b>Space</b>로 밀치고 넘어진 적 옆에서 한 번 더 눌러 마무리할 수 있어요. <b>Q</b>로 외치면 주변 무리가 몰려와요. 살금 걸을 때는 작게 불러요. <b>R</b> 또는 돌을 누른 뒤 바닥을 골라 무리를 유인하세요. 연한 호는 시야 밖에서 들리는 발소리의 방향이에요. 조준할 때는 시야가 좁아집니다.</p>'+
'<h3>주변 살피기</h3><p>왼쪽 위 귀 버튼이나 <b>Y</b>를 누르면 5초 동안 근처 적의 발소리에 집중합니다. 발이 닿은 자리에서 파형이 퍼지고, 화면 밖의 소리는 가장자리에 표시됩니다. 벽 너머의 소리는 약해지고 비가 오면 들리는 거리가 줄어요. 소리를 꺼도 파형은 보입니다. 옷장이나 침대 밑에서도 사용할 수 있어요.</p>'+
'<h3>우물가의 목소리</h3><p>목소리가 나는 방향을 살피세요. Tab에서 ‘숨죽여 듣기’를 선택하거나 주변에 물건이 없을 때 몸을 낮추고 E를 누르세요. 지도에서 ‘여정 길 찾기’를 켜면 길을 따라갈 수 있어요. 무사히 집에 도착하면 새벽마다 보급품을 찾아 나설 수 있어요. 소음을 감수하면 두 배를 챙길 수 있지만 무리가 쫓아와요. 밤에는 집에서 탈리아에게 무리 유인이나 치료를 한 번 부탁할 수 있어요. 여정은 선택 사항이에요. 멈춤 메뉴에서 길 안내를 끌 수 있어요.</p><h3>싸우거나 피하거나</h3><p>근접 공격을 이어 가면 <b>세 번째에 강타</b>가 나가요. 붉은 원이 차기 전에 밀치면 공격을 끊고 반격할 수 있어요. 살금살금 다가가 뒤를 노리면 기습 피해를 줘요.</p><h3>조작 (터치)</h3><p>• 바닥을 누르면 그곳까지 걸어요. 왼쪽을 끌면 직접 움직여요 · 오른쪽 아래 <b>칼</b> 공격(꾹 누르면 계속), <b>손</b> 밀치기, 달리기·살금 버튼<br>• 오른쪽 아래 <b>행동 버튼</b>으로 문 열기, 뒤지기, 줍기, 물 긷기 등을 해요 · 화면의 검은 무리를 눌러도 공격해요<br>• 아래 <b>단축칸</b>을 누르면 바로 먹고·마시고·무기를 바꿔요</p>'+
'<h3>조작</h3><p>WASD 이동 · Shift 달리기 · Z 또는 Alt 전력 질주 · C 살금 · E 행동 · E 길게 물건 챙기기, 창문 넘기 또는 주변 행동 · G 둘째 행동 · F 공격 · 1~6 단축칸 · I 가방 · H 건강 · K 만들기 · P 말씀 · M 지도 · L 등불 · U 숙련 · N 공동체 · Esc 취소 또는 멈춤 · 휠 확대와 축소</p><p>일시 정지에서 2.0 방식으로 바꾸면 Space 공격, F 밀치기, Q 둘째 행동, Shift 달리기 전환으로 바뀝니다.</p>'+
'<h3>식수와 불씨</h3><p>새 여정에서는 우물이 오염되기 하루 전에 경고가 와요. 미리 길어 둔 물은 안전해요. 독이 든 우물물은 빈 가죽부대에 받고 정화석을 쓰거나 화덕에서 끓이세요. 집 밖의 빗물 바구니가 차면 탁한 물을 얻어요. 막대기 두 개와 베 조각으로 더 만들 수 있어요. 탁한 물은 농사와 가열 요리에 먼저 써요. 건강에서 물통과 자동 음수를 관리하세요. 배탈은 쉬거나 우슬초 꿀차로 회복합니다. 화덕은 장작을 넣어 보충하세요.</p>'+
'<h3>함께 사는 사람들</h3><p>공동체에서 동료에게 길을 찾으세요. 음식을 나누고 집까지 안내한 뒤 본업, 불침번, 휴식을 맡기세요. 아침 6시에 한 명당 한 끼가 필요합니다. 오후 2시까지 본업을 맡긴 사람은 저녁 6시에 물자를 내놓아요.</p>'+
'<h3>정착과 탐험</h3><p><b>만들기 → 농사</b>에서 풀밭이나 흙길, 보리밭에 보리와 렌즈콩을 심을 수 있어요. 물 한 번에 하루 동안 자라며 빗물로도 자랍니다. 익으면 사흘 안에 거두세요. 비에 젖은 옷은 실내나 모닥불 옆에서 말리고, 건강 화면에서 온기와 젖음을 확인하세요.</p><p><b>지도 → 피난길 기록</b>에서 장터의 게시판을 찾아보세요. 푸른 실에 얽힌 여섯 편의 이야기가 기다립니다. 열어 본 보관함 수와 작물의 상태도 지도에 표시됩니다.</p>'+
'<h3>살아남기</h3><p>• <b>배부름·물·기력</b>이 바닥나면 체력이 줄어요. 상태 아이콘이 오른쪽에 뜨면 살펴보세요.<br>• 매일 아침 6시 땅에 <b>만나</b>가 내려요. 낮 12시면 녹고, 하루 지나면 상해요. 일곱째 날(안식일)엔 없으니 여섯째 날 넉넉히 거두세요.<br>• 날것은 화덕·모닥불에서 요리해요. 상처는 붕대로 싸매요. 침상에서 자면 기력이 돌아와요.</p>'+
'<h3>1인칭으로 걷기</h3><p>여정 준비 또는 일시 정지에서 시점을 바꿀 수 있어요. 같은 장소와 가방, 기록을 이어 씁니다.<br>• PC에서는 WASD로 걷고 좌우 방향키 또는 마우스 드래그로 둘러보세요. 왼쪽 클릭은 공격, 오른쪽 버튼은 조준, E는 행동, G는 두 번째 행동입니다. 마우스 휠로 시선의 높이를 조절해요.<br>• 휴대폰에서는 왼쪽을 끌어 걷고 오른쪽을 끌어 둘러보세요. 행동 버튼을 눌러 눈앞의 물건을 이용하고 손바닥으로 밀치세요. 활은 공격 버튼을 끌어 겨누고 놓아 쏩니다.<br>• 침대 밑과 옷장에 숨으면 틈으로 바깥을 살필 수 있어요. E나 나오기로 몸을 빼세요.</p>'+
'<h3>로마 궁병과 악귀</h3><p>• 발밑에 부채꼴이 보이면 붉어지기 전에 바깥으로 피하세요. 공격 직전 밀치기로 끊을 수도 있어요. <b>붙잡힘</b>이 뜨면 1초 안에 밀쳐서 빠져나오세요.<br>• 궁병의 조준선이 붉게 고정되면 옆으로 피하거나 벽 뒤에 숨으세요. 방패는 정면 피해를 35% 줄여요. 적을 조준하면 지구력 7(거인 14)을 써서 완전히 막아요.<br>• 악귀는 <b>소리</b>를 듣고 <b>눈</b>으로 봐요. 달리기·싸움·망치질은 시끄러워요. 살금살금 다니면 잘 들키지 않아요.<br>• 밀쳐서 쓰러진 무리를 치면 큰 피해를 줘요.<br>• 밤 9시엔 성 밖에서 무리가 몰려와요. 성문을 닫고, 판자·못·망치로 문과 창문을 막으세요.<br>• 안개 낀 날엔 앞이 안 보이고, 비 오는 날엔 빗소리가 발소리를 덮어 줘요.</p>'+
'<h3>몰래 다니기</h3><p>• 일시 정지에서 시야·소리·수색 표시를 켜면 적의 시야가 부채꼴로 보여요. 머리 위 <b>노란 눈</b> 둘레가 차오르다 <b>빨간 느낌표</b>가 뜨면 추격이 시작돼요.<br>• 몸을 낮추면 더 늦게 들켜요. 모퉁이를 돌거나 문을 닫고 시야를 2초쯤 벗어나 보세요. 적의 눈 표시가 옅어지면 마지막으로 보였던 곳에서 조용히 멀어지세요. 창문에는 천을 쳐야 시선을 가릴 수 있어요.<br>• 발밑 <b>파란 점선</b>은 소리가 퍼지는 최대 거리예요. 벽과 닫힌 문은 소리를 줄여 줘요.<br>• 들키기 전에 반대편으로 돌을 던져 보세요. <b>푸른 막대</b>가 뜬 적은 소리를 따라가요. 그동안 등 뒤로 살금살금 지나가세요.</p>'+
'<h3>길에서 만난 사람들</h3><p>낮에 골목이나 들길을 걷다가 이름이 보이면 가까이 가서 말을 걸어 보세요. 헤어진 뒤 하루에서 사흘쯤 지나면 다시 길에서 만나 그날의 뒷이야기를 들을 수 있어요. 만났던 사람의 위치와 대화는 <b>성읍 소식</b>에서 확인하세요.</p>'+
'<h3>파밍 장소</h3><p>집 · 시장 · 대장간 · 목공소 · 회당 · 망대 · 농가 말고도 길가의 버려진 수레와 쓰러진 낙타, 주인 잃은 짐보따리, 감람원 기름틀, 바위 굴, 남은 자의 은신처(창문이 막힌 집)가 있어요. 잠긴 집은 따거나 부숴야 하지만 물건이 더 많아요 — 방울이 달린 문은 조심! 쪽지나 일기를 읽으면 <b>밭에 감추인 보화</b>가 지도에 ✖로 표시돼요. 들판에서 반짝이는 나물·우슬초·새알도 찾아보세요.</p>'+
'<h3>성읍 소식과 피신</h3><p>시계 아래 소식이나 O를 눌러 오늘의 사건, 이웃의 부탁과 내일의 소문을 확인하세요. 이웃의 표식까지 가서 E를 누르면 돕는 방법을 고를 수 있습니다. 여정이 길어질수록 무리가 자주 움직이고 먹을 것이 더 필요해요.</p><p>가택 수색은 다섯 시간 전에 예고됩니다. 들키기 전에 침대나 옷장 옆에서 <b>숨기</b>를 고르세요. 살금 모드(C)나 수색 중에는 E로 바로 숨습니다. 숨어 있는 동안 등불을 끄고 숨을 죽여요. 군화 소리가 멀어지면 E나 나오기를 누르세요. 물과 기력은 계속 줄어듭니다. 소식에서 피신로를 표시하고 북문 쪽 계단에서 E로 내려가세요. 철수 시각까지 지하에서도 시간은 흐릅니다. 악귀는 불빛과 발소리를 쫓습니다.</p><h3>여러 사건</h3><p>우물 오염 · 메뚜기 떼(밖에 있으면 무리를 부름) · 큰 무리의 이동 · 멀리서 들리는 소리 · 불난 집 · 번개 · 핏빛 달(무리 갑절) · 낮에 해가 어두워짐 · 지진 · 가뭄(우물이 마름) · 강도 만난 사람 · 사르밧 과부 · 메추라기 · 까마귀 · 만나</p>'+
'<h3>두려움과 믿음</h3><p>• 무리를 보거나 어둠 속에 있으면 두려움이 커져요. 두려우면 힘이 약해지고 잠이 안 와요.<br>• 기도하고 말씀을 읽으면 두려움이 가라앉고 믿음이 자라요. 믿음 3단계가 되면 <b>성령의 검</b>을 들 수 있어요.</p>'+
'<h3>성경 속 무기와 도구</h3><p>목자의 지팡이 · 소 모는 막대기 · 나귀의 새 턱뼈 · 에훗의 양날 칼 · 다윗의 물매 · 요나단의 활 · 성령의 검 · 양각나팔 · 기드온의 항아리 · 다윗의 수금 · 라합의 붉은 줄 · 하나님의 전신갑주</p></div>';
function openHelp(){layer("help",win("C","도움말","",HELP))}
/* ----- HUD ----- */
var HC={},MNEW={};
function setTxt(id,t){if(HC[id]===t)return;HC[id]=t;var e=$s(id);if(e)e.textContent=t}
function setHtml(id,t){if(HC[id]===t)return;HC[id]=t;var e=$s(id);if(e)e.innerHTML=t}
function survStr(){if(G.T-T0<60)return Math.floor(G.T-T0)+"분";var m=G.T-T0,d=Math.floor(m/DAYMIN),h=Math.floor((m%DAYMIN)/60);return (d?d+"일 ":"")+h+"시간"}
function clock24(){var m=Math.floor(G.T%DAYMIN),h=Math.floor(m/60),mm=m%60;return (h<10?"0":"")+h+":"+(mm<10?"0":"")+mm}
function moodles(){var M=[],w=WCACHE,cp=capW();
  function lo(v,t){return v<t[3]?4:v<t[2]?3:v<t[1]?2:v<t[0]?1:0}
  var l=lo(P.hun,[45,30,15,5]);if(l)M.push(["🍞",l>=3?"굶주림":"배고픔",l]);l=lo(P.thi,[45,30,15,5]);if(l)M.push(["💧",l>=3?"탈수":"목마름",l]);l=lo(P.ene,[35,22,12,5]);if(l)M.push(["😴",l>=3?"기진맥진":"피곤함",l]);
  l=P.fear>90?4:P.fear>75?3:P.fear>55?2:P.fear>35?1:0;if(l)M.push([l>=3?"😱":"😨",l>=3?"공황":"두려움",l]);if(P.grabT>0)M.push(["✋","붙잡힘",4]);
  medMood(M);l=lo(P.hp,[70,50,30,15]);if(l)M.push(["🤕","다침",l]);if(w>cp)M.push(["🎒","무거움",w>cp*1.3?3:2]);
  if(nightK()>.6&&bid[I(P.x|0,P.y|0)]<0&&!lightR()&&!nearFire(P.x,P.y))M.push(["🌑","어둠",1]);var wk=wxK();if(wk==="fog")M.push(["🌫️","안개",1]);if(wk==="rain")M.push(["🌧️","비",1]);
  climateMood(M);
  if(P.buf.eagle>G.T)M.push(["🦅","독수리 날개","g"]);if(P.buf.str>G.T)M.push(["💪","능력","g"]);if(fullArmor())M.push(["✨","전신갑주","g"]);provisionMood(M);return M}
var SAYM={"배고픔":"배가 고파…","굶주림":"너무 배고파… 뭐라도 먹어야 해","목마름":"목이 마르다","탈수":"물… 물이 필요해","피곤함":"좀 쉬고 싶다","기진맥진":"더는 못 버티겠어… 자야 해","두려움":"무서워… 주여!","공황":"주여, 나를 건지소서!","무거움":"짐이 너무 무거워","어둠":"너무 어두워…"};
function hud(){if(!G||!P||STATE!=="play")return;var a=amb(),wk=wxK();
  setHtml("svwi",ico(wk==="rain"?"rain":wk==="fog"?"fog":a<.35?"moon":"sun"));setTxt("svtime",clock24());setTxt("svday",day()+"일째");
  var md=MODES[G.mode];setTxt("svgoal",md.days?"D-"+Math.max(0,Math.ceil((md.days*DAYMIN+T0-G.T)/DAYMIN)):"∞");
  var hp=Math.round(clamp(P.hp,0,100)),sta=Math.round(P.sta);if(HC.hp!==hp){HC.hp=hp;var e=$s("svhp");if(e){e.style.width=hp+"%";e.parentNode.parentNode.classList.toggle("lo",hp<30)}}if(HC.sta!==sta){HC.sta=sta;var e2=$s("svst");if(e2)e2.style.width=sta+"%"}
  var M=moodles(),now=performance.now();M.forEach(function(m){if(!P.moods[m[1]]){MNEW[m[1]]=now;if(m[2]!=="g"&&SAYM[m[1]])say(SAYM[m[1]])}});P.moods={};M.forEach(function(m){P.moods[m[1]]=1});
  setHtml("svmood",M.map(function(m){var cls=m[2]==="g"?"g":"l"+m[2];return '<div class="md pe '+cls+(now-(MNEW[m[1]]||0)<3500?" new":"")+'" data-a="mood" data-k="'+m[1]+'"><i>'+moodIcon(m)+'</i><span>'+m[1]+'</span></div>'}).join(""));
  for(var i=0;i<2;i++){var c=CTX[i],el=$s("svctx"+(i+1));if(!el)continue;var label=c&&P.sneak&&c.lb==="문 열기"?"살며시 열기":c&&c.lb;var t=c?c.ic+label+(c.fn?1:0):"";if(HC["ctx"+i]!==t){HC["ctx"+i]=t;el.innerHTML=c?'<i>'+fieldCue(c)+'</i>'+escH(label)+(i?' <kbd>'+(OPT.oldKeys?'Q':'G')+'</kbd>':' <kbd>E</kbd>'):"";el.style.display=c?"":"none";el.classList.toggle("dis",!!(c&&!c.fn))}}
  if(!hiding())pursuitHud();
  var r=$s("svrun"),s2=$s("svsneak");if(r)r.classList.toggle("on",!!P.run);if(s2)s2.classList.toggle("on",!!P.sneak);
  var w=P.eq.main,wi=w?IT[w.id].ic:ico("hand");setHtml("svatki",w?itemArt(w.id):wi);
  var wd=w&&IT[w.id].dur?Math.round(w.c/IT[w.id].dur*100):-1,amt=w&&IT[w.id].rngd?cnt(IT[w.id].ammo):-1;
  setHtml("sveq1",(w?'<small>손</small>':'<small>맨손</small>')+(w?itemArt(w.id):wi)+(amt>=0?'<em>'+amt+'</em>':'')+(wd>=0?'<u><b style="width:'+wd+'%"></b></u>':''));
  var o=P.eq.off;setHtml("sveq2",'<small>보조</small>'+(o?itemArt(o.id):'<span style="opacity:.3">·</span>')+(o&&IT[o.id].burn?'<u><b style="width:'+Math.round(o.c)+'%;background:#e0a040"></b></u>':''));var q2=$s("sveq2");if(q2)q2.classList.toggle("on",!!(o&&P.lampOn));
  var hb="";for(i=0;i<6;i++){var id=P.hot[i],n=id?cnt(id):0,ic=id?itemArt(id):"",sub=id&&IT[id].c==="d"?P.inv.filter(function(x){return x.id===id}).reduce(function(s,x){return s+(x.c||0)},0):n;hb+='<button class="'+(id&&n?"":"emp")+'" data-a="hot" data-k="'+i+'"><small>'+(i+1)+'</small>'+ic+(id&&sub>1||id&&IT[id].c==="d"?'<em>'+sub+'</em>':'')+'</button>'}setHtml("svhot",hb);
  journeyInfo();expeditionHud();hudDetail();newsHud();goodsHud();fieldState();renderSleep()}
function renderSleep(){var s=$s("svsleep");if(!s)return;if(P&&P.sleep&&STATE==="play"){if(!s.classList.contains("on")){s.classList.add("on");s.innerHTML='<b>잠드는 중</b><span id="svslt"></span><button class="bt" data-a="wake">깨어나기</button>'}var t=$s("svslt");if(t)t.textContent=day()+"일째 "+clock24()+" · 기력 "+Math.round(P.ene)}else if(s.classList.contains("on")){s.classList.remove("on");s.innerHTML=""}}
/* ----- 처음 · 끝 화면 ----- */
/* Title and expedition selection */
/* The original two covers remain selectable in pause settings. */
function coverMode(){return Number.isInteger(OPT.cover)&&OPT.cover>=0&&OPT.cover<4?OPT.cover:OPT.gateArt?2:3}
function titleArt(){
  var mode=coverMode();
  if(mode===3)return '<div class="sv-harbor'+(OPT.low?'':' sea-day')+'" aria-hidden="true"><i></i><i></i><i></i></div>';
  if(mode===2)return '<div class="sv-gate'+(OPT.low?'':' sv-weather')+'" aria-hidden="true"></div>';
  if(mode===1)return '<div class="sv-shutter'+(OPT.low?'':' sv-storm')+'" aria-hidden="true"><div class="pane-view"><div class="pane-gap"></div><div class="pane-light"></div></div></div>';
  return '<div class="sv-morning'+(OPT.low?'':' sv-breeze')+'" aria-hidden="true"><div class="first-light"><div class="sea-light"></div><div class="rising"></div></div></div>'
}

function titleSoundState(){
  var key=$s("svSound");
  if(key){
    key.setAttribute("aria-pressed",String(!!OPT.snd));
    key.setAttribute("aria-label",OPT.snd?"소리 끄기":"소리 켜기");
    key.title=key.getAttribute("aria-label");
    key.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z '+(OPT.snd?'M15 9q3 3 0 6 M18 6q6 6 0 12':'M16 10l5 5m0-5-5 5')+'"/></svg>'
  }
  if(!ROOT||STATE!=="title"||!OPT.snd||document.hidden)roomQuiet();
  else if(!coverMode()||coverMode()===3)dawnMusic();
  else {dawnQuiet();roomAmbience()}
}
/* A distant, muffled call. Its bearing comes from the actual village. */
function heardAtWell(vol){
  var a=au();if(!a)return;
  var mic=a.createGain(),t=a.currentTime+.08;
  mic.gain.setValueAtTime(.0001,t);
  mic.gain.exponentialRampToValueAtTime(.041*vol+.0001,t+.14);
  mic.gain.exponentialRampToValueAtTime(.024*vol+.0001,t+.32);
  mic.gain.exponentialRampToValueAtTime(.0001,t+1.12);
  var voice=a.createOscillator(),throat=a.createBiquadFilter();
  voice.type="sawtooth";throat.type="bandpass";throat.frequency.value=730;throat.Q.value=1.75;
  voice.frequency.setValueAtTime(266,t);voice.frequency.linearRampToValueAtTime(369,t+.135);
  voice.frequency.linearRampToValueAtTime(325,t+.23);voice.frequency.linearRampToValueAtTime(349,t+.36);
  voice.frequency.exponentialRampToValueAtTime(172,t+.94);
  voice.connect(throat);throat.connect(mic);mic.connect(outN(a));
  voice.start(t);voice.stop(t+1.15);
  voice.onended=function(){voice.disconnect();throat.disconnect();mic.disconnect()};
  nz(.74,.048*vol,820,1.8,"bandpass",542,.14)
}
function scrOn(){if(ROOT)ROOT.classList.add("scr-on")}
function scrHtml(cls,h){scrOn();var s=$s("svscr");s.className="scr on "+cls;s.innerHTML=h}
function titleSelect(menu,target){
  var old=menu.querySelector(".is-current");
  if(old===target)return;
  if(old)old.classList.remove("is-current");
  target.classList.add("is-current")
}
function titleKey(e){
  if(!ROOT||STATE!=="title"||e.ctrlKey||e.metaKey||e.altKey)return;
  var screen=$s("svscr"),menu=screen.querySelector(".sv-choices");
  if(!menu){
    if(e.key==="Escape"){
      var back=screen.querySelector('button[data-a="title"]');
      if(back){e.preventDefault();back.click()}
    }
    return
  }
  if(e.key==="Enter"){
    e.preventDefault();
    if(!e.repeat){
      var el=document.activeElement;
      (el&&el.matches(".sv-back,.sv-sound")?el:menu.querySelector(".is-current")).click()
    }
    return
  }
  var step=e.key==="ArrowDown"?1:e.key==="ArrowUp"?-1:0;
  if(!step)return;
  e.preventDefault();
  var items=menu.querySelectorAll("button"),i=Array.prototype.indexOf.call(items,menu.querySelector(".is-current"));
  items[(i+items.length+step)%items.length].focus({preventScroll:true})
}
function showTitle(){
  STATE="title";closePanel();resetControls();ambOff();G=P=null;
  var sv=hasSave(),previous=previousButton(),fallen=sv&&sv.g&&sv.g.ev&&sv.g.ev.fallen;
  var mark="survival/art/title.webp";
  var finished=sv&&sv.g&&sv.g.ev&&sv.g.ev.testimony&&sv.g.ev.testimony.result;
  var label=finished?"결말 다시 보기":fallen?"다음 생존자로 이어가기":sv?"이어하기":"새로 시작";
  var details=sv&&!fallen?'<small>'+(MODES[sv.mode]||MODES.d7).n+' · '+(Math.floor(sv.T/DAYMIN)+1)+'일째'+(sv.g&&sv.g.ev&&sv.g.ev.openCountry?'':' · 옛 지도')+'</small>':'';
  var h=titleArt()+'<section class="sv-cover'+(sv&&previous?' has-extra':'')+'">'+
    (coverMode()===3?'<h1>'+harborMark()+'</h1>':'<h1><img draggable="false" width="1032" height="562" src="'+mark+'" alt="환난에서 살아남기"></h1>')+
    '<div class="sv-choices" role="group" aria-label="시작 메뉴">'+
    '<button class="is-current" data-a="'+(sv?'cont':'newsel')+'">'+label+details+'</button>'+
    (sv?'<button data-a="newsel">새로 시작</button>':'')+previous+
    '<button data-a="help2">생존 안내서</button><button data-a="rec">나의 기록</button></div></section>'+
    '<button data-a="pick" class="sv-back">게임 고르기</button><button class="sv-sound" data-a="titleSound" id="svSound"></button>';
  scrHtml("sv-title",h);windOff();titleSoundState();
  var menu=$s("svscr").querySelector(".sv-choices");
  function select(e){
    var b=e.target.closest("button");
    if(b)titleSelect(menu,b)
  }
  menu.addEventListener("pointerover",select);
  menu.addEventListener("focusin",select)
}

function showIntro(){
  hideScr();
  var j=G.ev.journey;
  if(j&&j.npc){
    var pan=PANV;
    PANV=fpActive()?fpPan(j.npc.x-P.x,j.npc.y-P.y):clamp(((j.npc.x-P.x)-(j.npc.y-P.y))/12,-.83,.83);
    sfx("distantCall",1);PANV=pan;
    say("순찰대가 지나갔다. 누군가 살아 있다.")
  }
}
function resetControls(){
  cameraCancel();fpReset();
  walkTarget=null;
  releaseHands();
  fightReset();waitSpeed=1;hordeAim=false;
  ATKH=false;ATKID=-1;JS.on=false;IN.jx=IN.jy=IN.kx=IN.ky=0;KD={};
  if(P)P.queueStrike=null;
}
function sessionStart(fresh){
  fpBeat=null;listenReset();fpPitch=0;fpHintUntil=performance.now()+8200;
  if(ROOT){roomQuiet();if(OPT.snd)windOn()}
  resetControls();resetView();roofOpacity=[];HUDT=VT=CTT=WCT=0;SHK=0;SAVT=20;
  if(!inCave()){journeyStart(fresh);districtStart(fresh);settlersStart(fresh);caveLocate();codexStart();setupTrails()}
  if(P.haven){
    var cover=hideObject();
    if(!cover||P.haven.kind!==cover.t||!hideReach(cover))delete P.haven;
    else{P.sneak=true;P.run=P.lampOn=false;hideTick()}
  }
  chronicleWelcome(fresh);trainState();hand.voice=0;hand.sprint=false;WCACHE=invW();findCtx();HC={};
  if(ROOT)$s("svtoast").replaceChildren();
}
function journeyInfo(){
  var m=selectGoal(),d=m.x!=null?Math.round(hyp(m.x-P.x,m.y-P.y)):0;
  setTxt('svmission',m.title);setTxt('svdesc',m.detail);setTxt('svdistance',d>1?d+' m':'');
  var loc=bid[I(P.x|0,P.y|0)],b=BL[loc],place=b?BNAME[b.type]:(P.x>TX0&&P.x<TX1&&P.y>TY0&&P.y<TY1?'성읍 골목':countryPlace(P.x,P.y));
  setTxt("svplace",inCave()?"지하 동굴":place||"성읍");
  setTxt('svvital',Math.round(P.hp));setTxt('svwater',Math.ceil(P.thi));setTxt('svfood',Math.ceil(P.hun));
  var v=$s('svstats');v.classList.toggle('low',Math.min(P.thi,P.hun)<26);
  var card=$s("svguide");
  card.classList.toggle('hidden-route',OPT.path===0);
  card.classList.toggle('is-quiet',!!m.quiet);
}
function guideDots(){
  if(walkTarget){
    var route=walkTarget.path,w=route[route.length-1];
    isoRing(w.x,w.y,.27+.04*Math.sin(TM*6),"#7ad6c838","#a1efdb")
  }
  if(P.sleep||G.over||OPT.path===0||!discoveryGuided())return;
  var path=journeyPath(),a=TM*2.6;
  cx.save();
  for(var i=0;i<Math.min(path.length,10);i++){
    var p=path[i],k=I(p.x|0,p.y|0);
    if(!seen[k]&&i>=4||solid(k))break;
    var x=sx(p.x,p.y),y=sy(p.x,p.y),s=(1.6+Math.cos(a-i*.93)*.38)*Z;
    cx.globalAlpha=Math.max(.14,(1-i/12)*.8);
    ell(x,y,s*1.4,s*.9,'#694828');ell(x,y-.65*Z,s,s*.66,'#fff0a7')
  }
  cx.restore()
}
function guideBeacon(){
  if(P.sleep||G.over||OPT.path===0||!discoveryGuided())return;
  var t=selectGoal();if(t.x==null)return;
  var nav=journeyPath(),p=t,door=false;
  for(var i=0;i<Math.min(nav.length,7);i++){
    var point=nav[i],k=I(point.x|0,point.y|0);
    if(solid(k)&&isDoorish(st[k])){p=point;door=true;break}
  }
  var x=sx(p.x,p.y),y=sy(p.x,p.y),z=clamp(Z,1.4,2.7);
  var d=hyp(p.x-P.x,p.y-P.y),h=(door&&!isCut(k,p.x|0,p.y|0,bid[I(P.x|0,P.y|0)])?43:door?11:42)*Z;
  var minY=CH<500?69:94,marginX=Math.min(CW*.22,125),marginY=Math.min(CH*.23,124);
  var out=x<marginX||x>CW-marginX||y-h<minY||y-h>CH-marginY;
  cx.save();
  if(out){
    if(!door&&nav.length>4){var r=nav[Math.min(7,nav.length-1)];x=sx(r.x,r.y);y=sy(r.x,r.y)}
    var ax=x-CW*.5,ay=y-CH*.54,th=Math.atan2(ay,ax);
    var fac=1/Math.max(Math.abs(ax)/(.5*CW-marginX),Math.abs(ay)/(CH*.45-marginY),.001);
    x=CW*.5+ax*fac;y=CH*.54+ay*fac;
    cx.translate(x,y);cx.rotate(th);cx.beginPath();cx.moveTo(11,0);cx.lineTo(-8,8);cx.lineTo(-4,0);cx.lineTo(-8,-8);cx.closePath();
    cx.lineWidth=4;cx.strokeStyle='#33271eab';cx.stroke();cx.fillStyle='#ffdf87';cx.fill()
  }else{
    if(d<.9){cx.restore();return}
    y-=h+z*(6+Math.sin(TM*3)*1.4);
    cx.translate(x,y);cx.rotate(.785398);cx.scale(z,z);
    cx.fillStyle='#40271b';cx.fillRect(-4.2,-4.2,8.4,8.4);
    cx.strokeStyle='#ffdc8a';cx.lineWidth=1;cx.strokeRect(-3.8,-3.8,7.6,7.6);cx.fillStyle='#ffe59e';cx.fillRect(-1.8,-1.8,3.6,3.6);
  }
  cx.restore()
}

function tips(dt){
  if(OPT.tipDone||challenge()!=="story")return;
  var touch=ROOT&&ROOT.classList.contains('touch');
  var list=touch?[[4,"왼쪽을 끌어 이동 · 물건을 길게 눌러 살피기"],[12,armedForStrike()?"공격 버튼에서 끌어 조준 · 놓아서 공격":"맨손은 밀치기만 가능해요 · 덤불에서 가지를 꺾어 장착하세요"],[40,"밤 9시 전에 돌아와 문과 창을 막으세요"]]:
    [[5,"WASD 이동　·　E 행동　·　우클릭으로 살피기"],[12,!armedForStrike()?"맨손은 밀치기만 가능해요 · 덤불에서 가지를 꺾어 장착하세요":OPT.oldKeys?"Space 공격 · F 밀치기":"우클릭 유지 + 좌클릭 공격　·　Space 밀치기"],[40,"밤 9시 전에 돌아와 문과 창을 막으세요"]];
  G.tipT=(G.tipT||0)+dt;var n=G.tipN||0;
  if(n<list.length&&G.tipT>=list[n][0]){
    if(!$s('svtoast').children.length&&!goods&&!P.act)toast(list[n][1]);
    G.tipN=n+1;if(G.tipN>=list.length){OPT.tipDone=1;saveOpt()}
  }
}

function showRec(){var r=getRec(),b=r.best||{},c=r.clear||{},h=titleArt()+'<div class="mp"><div class="mpw svscroll"><h2>나의 기록</h2>';
  for(var k in MODES){
    if(k==="d7"&&!b[k]&&!c[k])continue;
    if(k==="inf"&&completedRuns(r)<2&&!b[k])continue;
    var m=MODES[k];h+='<div class="mo"><span>'+sigil(k==="d7"?"sun":k==="d40"?"moon":"compass")+'</span><div><b>'+m.n+'</b><small>가장 오래 버틴 시간: '+(b[k]?fmtM(b[k]):"없음")+(c[k]?' · 완주 '+c[k]+'번':'')+'</small></div></div>'}
  h+='<p class="endless-info">'+endlessStatus(r)+'</p>'+codexRecords(r);
  h+='<div class="mo"><span>'+sigil("book")+'</span><div><b>물리친 적 '+(r.kills||0)+'</b><small>찾은 말씀 '+((r.verses||[]).length)+' / '+VS.length+'</small></div></div><button class="lk" data-a="title">← 뒤로</button></div></div>';scrHtml("",h)}
function showHelp2(){scrHtml("",titleArt()+'<div class="mp"><div class="mpw help svscroll">'+HELP+'<div style="padding:0 14px"><button class="lk" data-a="title">← 뒤로</button></div></div></div>')}
function fmtM(m){var d=Math.floor(m/DAYMIN),h=Math.floor((m%DAYMIN)/60);return d+"일 "+h+"시간"}

function showDeath(cause){var v=revv(2,10);scrHtml("",'<div class="end"><div class="in"><h2>환난 중에 쓰러졌습니다</h2><div class="c">'+escH(cause==="굶주림"?"배고픔을 이기지 못했습니다":cause==="목마름"?"목마름을 이기지 못했습니다":cause==="상처"?"흐르는 피를 막지 못했습니다":cause==="상한 음식"?"상한 음식을 먹고 쓰러졌습니다":cause+"에게 쓰러졌습니다")+'</div>'+
  '<div class="es"><div><b>'+survStr()+'</b><small>견딘 시간</small></div><div><b>'+G.stats.kills+'</b><small>흩어진 무리</small></div><div><b>'+G.stats.read.length+'</b><small>읽은 말씀</small></div></div>'+
  (v?'<p class="q">“'+escH(v)+'” — 요한계시록 2:10</p>':'')+'<div class="bts">'+(profile().death==="legacy"?'<button class="bt p" data-a="legacy">다음 생존자로 이어가기</button>':'')+'<button class="bt p" data-a="newsel">다시 시작</button><button class="bt" data-a="title">처음 화면으로</button></div></div></div>')}

function revv(c,v){try{var R=window.REVV||[];for(var i=0;i<R.length;i++)if(R[i][0]===c&&R[i][1]===v)return R[i][2]}catch(e){}return ""}

/* ---------- 흐름 ---------- */
function newGame(mode,seed){
  if(seed==null)seed=freshSeed();
  if(!keepJourney())return;
  var st0=genMap(seed);G=newG(seed,mode);G.home=st0.home;P=newPlayer(st0.sx,st0.sy);
  var sk=give("skin",1);sk.c=3;give("bread",1);P.hot=[null,"skin","bread",null,null,null];
  startKit();seedStart();if(fpActive())fpStartBearing();
  EN=[];GI=[];FX=[];NZ=[];initialEnemies(Math.round(MODES[mode].init*pressure()));CAMX=P.x;CAMY=P.y;PFT=0;computeVis();
  STATE="play";sessionStart(true);saveGame();showIntro()}
function contGame(){var o=hasSave();if(!o)return showTitle();try{loadGame(o)}catch(e){window.__svErr=String(e&&e.stack||e);toast("저장된 게임을 불러오지 못했어요","bad");return showTitle()}
  FX=[];NZ=[];CAMX=P.x;CAMY=P.y;PFT=0;computeVis();STATE="play";sessionStart(false);if(codexState().result){G.over=2;showEnding();return}if(G.ev.fallen){G.over=1;if(!useNewLife())showDeath(G.ev.fallen);return}hideScr();toast(day()+"일째 · "+clockStr());sfx("rustle",.38)}
function hideScr(){var s=$s("svscr");if(s){s.className="scr";s.innerHTML=""}if(ROOT)ROOT.classList.remove("scr-on");HC={};hud()}
function die(cause){if(G.over)return;G.over=1;P.hp=0;P.sleep=false;P.act=null;SHK=1.2;sfx("hurt");setTimeout(function(){sfx("night")},400);rec(false);if(profile().death==="legacy"){G.ev.fallen=cause||"검은 무리";saveGame()}else delSave();closePanel();setTimeout(function(){if(G&&G.over===1)showDeath(cause)},1800)}
function rec(clear){var r=getRec(),m=G.T-T0;r.best=r.best||{};r.clear=r.clear||{};if(!r.best[G.mode]||m>r.best[G.mode])r.best[G.mode]=m;if(clear&&(!G.ev.testimony||G.ev.testimony.result!=="escape"))r.clear[G.mode]=(r.clear[G.mode]||0)+1;r.kills=(r.kills||0)+G.stats.kills-(G.recK||0);G.recK=G.stats.kills;r.verses=r.verses||[];G.stats.read.forEach(function(v){if(r.verses.indexOf(v)<0)r.verses.push(v)});setRec(r)}
function ending(exit){
  if(!G||G.over)return;
  var c=codexState();
  if(c.result)return;
  c.result=exit==="escape"?"escape":c.found===15&&c.placed?"gospel":"survive";
  if(inCave())caveLeave();
  var world=G;
  P.sleep=false;P.act=null;closePanel();resetControls();
  rec(true);
  var r=getRec();r.outcomes=r.outcomes||{};
  r.outcomes[c.result]=(r.outcomes[c.result]||0)+1;setRec(r);
  saveGame();G.over=2;
  if(!ROOT)return;
  sfx("dawn");FX.push({k:"flash",x:P.x,y:P.y,t:0,max:1.5});
  setTimeout(function(){if(G===world&&G.over===2)showEnding()},1300)
}
function goEndless(){
  if(!G||G.over!==2||!endlessOpen()||!["gospel","survive"].includes(codexState().result))return;
  delete codexState().result;G.mode="inf";G.over=0;EN=[];STATE="play";hideScr();saveGame();toast("♾️ 끝없는 환난이 계속돼요. 오늘도 담대하게!","good")}
/* 시간마다 일어나는 일 */
function events(){var h=Math.floor(G.T/60);while(G.lh<h){G.lh++;onHour(((G.lh%24)+24)%24,Math.floor(G.lh/24)+1)}}
function outdoorSpot(r,cx0,cy0){for(var t=0;t<40;t++){var x=Math.floor(cx0+(Math.random()*2-1)*r),y=Math.floor(cy0+(Math.random()*2-1)*r);if(!inb(x,y))continue;var k=I(x,y);if(st[k]!==0||bid[k]>=0||fl[k]===WATER||fl[k]===BRIDGE)continue;return[x+.2+Math.random()*.6,y+.2+Math.random()*.6]}return null}
function onHour(h,d){
  if(G.wplan&&G.wplan.until){
    if(G.T>=G.wplan.until)G.wplan=null;
    else if(h===G.wplan.h){
      G.wx={k:"rain",e:G.wplan.until};G.wplan=null;
      toast(inCave()?"지상에 비가 내려요. 바구니에 빗물이 고입니다.":"비가 내려요. 바구니에 빗물이 고이고 발소리가 작아집니다.")
    }
  }
  if(inCave()){if(G.wx&&G.T>=G.wx.e)G.wx=null;return}var md=MODES[G.mode],base=nightWaveSize(d,md);
  /* 날씨 */
  if(G.wx&&G.T>=G.wx.e){var was=G.wx.k;G.wx=null;if(skyWeather()==null)toast(was==="fog"?"안개가 걷혔어요":"비가 그쳤어요")}
  if(G.wplan&&G.wplan.h===h&&!G.wx&&skyWeather()==null){G.wx={k:"rain",e:G.wplan.until||G.T+(3+Math.random()*4)*60};G.wplan=null;toast("🌧️ 비가 내려요 · 빗소리가 발소리를 덮어 줘요");return}
  if(skyWeather()==null&&!G.wx&&d>=2&&((h===5&&Math.random()<.25)||((h===11||h===17)&&Math.random()<.18))){var fog=h===5||Math.random()<.3;G.wx={k:fog?"fog":"rain",e:G.T+(3+Math.random()*5)*60};
    toast(fog?"🌫️ 짙은 안개가 끼었어요 · 앞이 잘 보이지 않아요":"🌧️ 비가 내려요 · 빗소리가 발소리를 덮어 줘요",fog?"bad":"");if(fog)say("안개 속에 뭐가 있을지…")}
  /* 먼 곳의 큰 소리 */
  if(d>=2&&h>=10&&h<=16&&G.T-(G.ev.blastT||0)>DAYMIN*2&&Math.random()<.18){G.ev.blastT=G.T;var a0=Math.random()*6.28,bx=clamp(P.x+Math.cos(a0)*24,6,MW-7),by=clamp(P.y+Math.sin(a0)*24,6,MH-7);NZ.push([bx,by,48]);sfxAt("horn",P.x+Math.cos(a0)*6,P.y+Math.sin(a0)*6,.7);
    toast("📯 멀리서 커다란 나팔 소리가 울렸어요… 무리가 그쪽으로 몰려가요","bad")}
  if(!chronicleIs("search")&&d>=2&&(h===9||h===16))spawnWave(Math.ceil(base*.35));
  if(h===6){spawnForage();if(cnt("meal")){give("flour",1);give("oil",1);toast("🫙 가루통에 가루와 기름이 또 생겼어요 (왕상 17:16)","good")}
    if(d>=4&&!G.ev.ecl&&Math.random()<.07){var es=Math.floor(G.T/DAYMIN)*DAYMIN+690;G.ev.ecl={s:es,e:es+100};G.ev.eclT=0}
    if(!G.ev.drought&&d>=(G.mode==="d7"?4:6)){G.ev.drought=1;var wl=OB.filter(function(o){return o.t==="well"});if(openCountry()){
      var waterRng=mulberry(G.seed^0x4f289d41);
      for(var z=wl.length-1;z>0;z--){
        var a=Math.floor(waterRng()*(z+1)),w=wl[z];wl[z]=wl[a];wl[a]=w
      }
    }else wl.sort(function(){return Math.random()-.5});
    wl.slice(0,Math.max(1,wl.length-2)).forEach(function(o){o.dry=1});setTimeout(function(){toast("🏜️ 가뭄이 들어 우물 몇 곳이 말랐어요… 강이나 빗물통(만들기)을 찾아요","bad")},4500)}
    if(d>=2&&Math.random()<.35){G.wplan={h:Math.random()<.5?11:17,k:"rain"};setTimeout(function(){toast("🌥️ 아침 하늘이 붉고 흐려요… 오늘은 궂은 날씨가 오겠어요 (마 16:3)")},6000)}
    var n=dawnFade();sfx("dawn");GI=GI.filter(function(g){return g.it.id!=="manna"});
    if(d%7===0)toast("🕯️ "+d+"일째 · 오늘은 안식일 — 만나가 내리지 않아요. 어제 거둔 만나는 괜찮아요","good");
    else{var cnt2=d%7===6?30:16,sp=d*DAYMIN+360+(d%7===6?DAYMIN:0);for(var i=0;i<cnt2;i++){var p=outdoorSpot(i<cnt2*.6?14:30,i<cnt2*.6?P.x:47.5,i<cnt2*.6?P.y:47.5);if(p)GI.push({x:p[0],y:p[1],it:{id:"manna",n:1+(Math.random()<.3?1:0),sp:sp}})}
      toast("☀️ "+d+"일째 아침 · 땅에 만나가 내렸어요 (출 16:14)"+(d%7===6?" · 오늘은 두 배!":""),"good")}
    if(n>0)setTimeout(function(){toast("🌤️ 아침 햇살에 검은 무리 "+n+"이(가) 흩어졌어요")},1500);
    if(d>1&&md.days&&d<=md.days)setTimeout(function(){toast("🗓️ 환난 "+d+"일째 · 마지막 아침까지 "+(md.days-d+1)+"일")},3000);saveGame()}
  if(h===12){var had=GI.some(function(g){return g.it.id==="manna"&&hyp(g.x-P.x,g.y-P.y)<14});GI=GI.filter(function(g){return g.it.id!=="manna"});if(had)toast("해가 뜨거워지자 땅의 만나가 스러졌어요 (출 16:21)")}
  if(h===18)toast("🌆 해가 지고 있어요 · 문을 닫고 안전한 곳을 찾으세요");
  if(h===18&&d>=3&&!searchDay(d)&&G.ev.blood!==d&&(d%5===3||Math.random()<.1)){G.ev.blood=d;toast("🌕 오늘 밤 달이 핏빛이에요… 무리가 갑절로 몰려와요 (계 6:12)","bad");say("달이… 피처럼 붉어")}
  if(h===21){var bl=G.ev.blood===d;spawnWave(bl?base*2:base);sfx("night");toast(bl?"🩸 핏빛 달 아래 무리가 크게 몰려와요! 절대 밖에 나가지 마세요":"🌑 밤이 되었어요 · 검은 무리가 몰려와요!","bad");say("밤이 왔어…")}
  if(h===0&&G.ev.blood===d)spawnWave(base);
  rollEvents(h,d);
  if(h===0||h===3)spawnWave(Math.ceil(base*.5));
  if(!chronicleIs("search")&&h===14&&d>=3)spawnWave(Math.ceil(base*.3));
  if(G.ev.ecl&&G.T>G.ev.ecl.e&&!G.ev.eclEnd){G.ev.eclEnd=1;toast("해가 다시 빛나요")}
  if(h===19&&d%4===2){var q=6+Math.floor(Math.random()*5),m=0;for(var j=0;j<q;j++){var pp=outdoorSpot(9,P.x,P.y);if(pp){GI.push({x:pp[0],y:pp[1],it:{id:"quail",n:1,sp:G.T+DAYMIN}});m++}}if(m)toast("🐦 저녁이 되자 메추라기가 날아와 덮었어요 (출 16:13)","good")}
  if(h===10&&P.hun<30&&d-G.ev.lastRaven>=2&&!G.over){G.ev.lastRaven=d;GI.push({x:P.x+.6,y:P.y+.3,it:{id:"bread",n:1,sp:G.T+5760}});GI.push({x:P.x-.4,y:P.y+.6,it:{id:"quailc",n:1,sp:G.T+2880}});toast("🐦‍⬛ 까마귀들이 떡과 고기를 물어 왔어요! (왕상 17:6)","good");say("주님이 먹이시는구나!")}
  if(h===23&&d===1&&!G.ev.night1){G.ev.night1=1;toast("💡 무서우면 🙏 기도하세요. 침상에서 자면 시간이 빨리 흘러요")}}
/* ---------- 여러 사건 ---------- */
function freeOutSpot(r,cx0,cy0,inside){for(var t=0;t<60;t++){var x=Math.floor(cx0+(Math.random()*2-1)*r),y=Math.floor(cy0+(Math.random()*2-1)*r);if(!inb(x,y)||x<4||y<4||x>95||y>95)continue;var k=I(x,y);if(st[k]!==0||oid[k]>=0||fl[k]===WATER||fl[k]===BRIDGE)continue;if(!inside&&bid[k]>=0)continue;var bad=0;for(var d=0;d<4;d++)if(isDoorish(st[I(x+D8[d][0],y+D8[d][1])]))bad=1;if(bad)continue;return[x,y]}return null}
function dirName(x,y){var a=Math.atan2(y-P.y,x-P.x),sxv=Math.cos(a)-Math.sin(a),syv=Math.cos(a)+Math.sin(a);if(Math.abs(sxv)>Math.abs(syv)*1.3)return sxv>0?"동쪽(오른쪽)":"서쪽(왼쪽)";return syv>0?"남쪽(아래)":"북쪽(위)"}
var FORT=[["bitter",4],["hyssop",2],["egg",1.5],["stick",2],["stone",1.4],["honey",.4],["fig",.8],["locust",1]];
function spawnForage(){GI=GI.filter(function(g){return !g.fg});var tot=0;FORT.forEach(function(f){tot+=f[1]});for(var i=0;i<16;i++){var p=freeOutSpot(i<9?18:40,i<9?P.x:50,i<9?P.y:50,false);if(!p)continue;var k=I(p[0],p[1]);if(p[0]>TX0&&p[0]<TX1&&p[1]>TY0&&p[1]<TY1&&fl[k]!==GRASS)continue;var r=Math.random()*tot,id="bitter";for(var j=0;j<FORT.length;j++){r-=FORT[j][1];if(r<=0){id=FORT[j][0];break}}
  var it={id:id,n:1};if(IT[id].sp)it.sp=G.T+IT[id].sp;GI.push({x:p[0]+.3+Math.random()*.4,y:p[1]+.3+Math.random()*.4,it:it,fg:1})}}
var DSND=[["비명 소리","scream"],["북소리","drum"],["무언가 무너지는 소리","crash"],["짐승 울음소리","howl"],["나팔 소리","horn"]];
function rollEvents(h,d){var E=G.ev;
  /* 멀리서 들리는 소리 */
  if(Math.random()<.09&&!G.over){var a=Math.random()*6.28,dd=15+Math.random()*15,x=clamp(P.x+Math.cos(a)*dd,5,MW-6),y=clamp(P.y+Math.sin(a)*dd,5,MH-6),t=DSND[Math.floor(Math.random()*DSND.length)];NZ.push([x,y,30]);sfxAt(t[1],P.x+Math.cos(a)*7,P.y+Math.sin(a)*7,.9);toast("👂 멀리 "+dirName(x,y)+"에서 "+t[0]+"가 들려요… 무리가 그쪽으로 가요")}
  /* 메뚜기 떼 */
  if(!searchDay(d)&&d>=3&&h>=10&&h<=15&&!(E.loc&&E.loc.e>G.T)&&G.T-(E.locT||-9999)>DAYMIN*(G.mode==="d7"?2:3.5)&&Math.random()<(G.mode==="d7"&&!E.locT?.35:.12)){E.locT=G.T;E.loc={e:G.T+180,nt:0};
    for(var k=0;k<NT;k++)if(fl[k]===FIELD)FG[k+"b"]=G.T+3*DAYMIN;toast("🦗 메뚜기 떼가 몰려와요! 그 소리에 무리가 몰려들어요 — 지붕 아래로 숨으세요 (출 10:14)","bad");say("메뚜기 떼다…!")}
  /* 큰 무리의 이동 */
  if(!searchDay(d)&&d>=2&&h>=8&&h<=17&&G.T-(E.migT||-9999)>DAYMIN*1.5&&Math.random()<.1){E.migT=G.T;var side=Math.floor(Math.random()*4),n=Math.min(32,20+d*2),made=0,tries=0;
    while(made<n&&tries<300){tries++;var q=6+Math.floor(Math.random()*((side<2?MW:MH)-12)),sx2=side<2?q:side===2?5:MW-6,sy2=side===0?5:side===1?MH-6:q;if(!freeTile(sx2,sy2)||hyp(sx2-P.x,sy2-P.y)<22)continue;var e=spawnE(randType(nightK()>.5),sx2+.5,sy2+.5,"go");e.tx=P.x+(Math.random()-.5)*12;e.ty=P.y+(Math.random()-.5)*12;e.gt=120;made++}
    sfx("rumble");toast("🌫️ 땅이 울려요… 큰 무리가 "+(side===0?"북쪽":side===1?"남쪽":side===2?"서쪽":"동쪽")+"에서 이쪽으로 지나가요. 숨으세요!","bad")}
  /* 불 */
  if(!searchDay(d)&&d>=3&&Math.random()<.025)igniteNear("random");
  /* 지진 */
  if(!searchDay(d)&&d>=4&&G.T-(E.quakeT||-9999)>DAYMIN*4&&Math.random()<.03)quake();
  /* 강도 만난 사람 */
  if(h===9&&d>=2&&!OB.some(function(o){return o.t==="npcT"})&&G.T-(E.samT||-9999)>DAYMIN*2&&Math.random()<.5){var p=freeOutSpot(22,P.x,P.y,false);if(p&&hyp(p[0]-P.x,p[1]-P.y)>8){mkObj("npcT",p[0],p[1],{e:G.T+2*DAYMIN});E.samT=G.T;toast("😣 "+dirName(p[0],p[1])+" 어딘가에서 신음 소리가 들려요… 길에 다친 사람이 쓰러져 있어요 (지도 ❕)")}}
  /* 사르밧 과부 */
  if(h===10&&d>=2&&!E.widow&&Math.random()<.6){var hs=BL.filter(function(b){return b.type==="house"&&b.id!==G.home&&hyp((b.x0+b.x1)/2-P.x,(b.y0+b.y1)/2-P.y)<26});if(hs.length){var hb2=hs[Math.floor(Math.random()*hs.length)],spot=null;for(var yy=hb2.y0+1;yy<hb2.y1&&!spot;yy++)for(var xx=hb2.x0+1;xx<hb2.x1;xx++){var kk=I(xx,yy);if(st[kk]===0&&oid[kk]<0){spot=[xx,yy];break}}
    if(spot){E.widow=1;mkObj("npcW",spot[0],spot[1],{});EN.forEach(function(e){if(bid[I(e.x|0,e.y|0)]===hb2.id)e.dead=1,e.dt=0});toast("🙍 "+dirName(spot[0],spot[1])+"의 한 집에서 누군가 도움을 청해요 (지도 ❕)")}}}
  /* 정해진 시간이 지난 사람 */
  OB.slice().forEach(function(o){if(o.t==="npcT"&&o.e&&G.T>o.e){var i=OB.indexOf(o);st[I(o.x,o.y)]=0;OB.splice(i,1);oid.fill(-1);OB.forEach(function(b,j){oid[I(b.x,b.y)]=j})}})}
function igniteNear(why){var c=BL.filter(function(b){var cxb=(b.x0+b.x1)/2,cyb=(b.y0+b.y1)/2;return !b.burnt&&b.id!==G.home&&b.type!=="tower"&&hyp(cxb-P.x,cyb-P.y)<26&&!(P.x>=b.x0&&P.x<=b.x1+1&&P.y>=b.y0&&P.y<=b.y1+1)&&!(G.fires||[]).some(function(f){return f.b===b.id})});if(!c.length)return;
  var b=c[Math.floor(Math.random()*c.length)];G.fires=G.fires||[];G.fires.push({b:b.id,e:G.T+240+Math.random()*180,nt:0});toast("🔥 "+dirName((b.x0+b.x1)/2,(b.y0+b.y1)/2)+"에서 "+(why==="bolt"?"번개를 맞은 ":"")+"집에 불이 났어요! 불길과 소리에 무리가 몰려가요","bad")}
function quake(){G.ev.quakeT=G.T;SHK=2.6;sfx("rumble");setTimeout(function(){sfx("crash")},500);var px=P.x|0,py=P.y|0,pb=bid[I(px,py)],n=0;
  for(var y=py-22;y<=py+22;y++)for(var x=px-22;x<=px+22;x++){if(!inb(x,y))continue;var k=I(x,y),s=st[k];if((s===DOOR||s===DOORO)&&bid[k]!==pb&&Math.random()<.3){st[k]=DOORB;lck[k]=0;n++}if(bhp[k]>0)bhp[k]=Math.max(0,bhp[k]-40);if(s===WIN&&Math.random()<.25){st[k]=WINB}}
  EN.forEach(function(e){if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<24){e.fall=1.5+Math.random();e.grab=0}});PFT=0;P.fear=Math.min(100,P.fear+20);toast("🌋 땅이 크게 흔들려요! 큰 지진이에요 (계 6:12) · 문과 바리케이드가 부서졌어요","bad");say("땅이… 흔들려!")}
function updEvents(dt,gm){
  rainCatch(gm);
  if(inCave())return;var E=G.ev;
  if(G.alarm&&G.alarm.t>0){G.alarm.t-=dt;G.alarm.nt-=dt;if(G.alarm.nt<=0){G.alarm.nt=1.1;NZ.push([G.alarm.x,G.alarm.y,24]);sfxAt("bell",G.alarm.x,G.alarm.y)}}
  if(E.loc&&E.loc.e>G.T){E.loc.nt-=dt;if(E.loc.nt<=0){E.loc.nt=11;var ins=bid[I(P.x|0,P.y|0)]>=0;if(!ins){NZ.push([P.x,P.y,20]);if(Math.random()<.4)toast("🦗 메뚜기 떼가 머리 위에서 윙윙거려요… 무리가 몰려와요")}else NZ.push([P.x+(Math.random()-.5)*16,P.y+(Math.random()-.5)*16,16])}}
  if(E.ecl&&!E.eclT&&G.T>=E.ecl.s){E.eclT=1;toast("☀️ 한낮인데 해가 어두워져요… 무리가 밤처럼 날뛰어요 (계 8:12)","bad");say("해가… 어두워졌어")}
  if(G.fires&&G.fires.length){for(var i=G.fires.length-1;i>=0;i--){var f=G.fires[i],b=BL[f.b];f.nt-=dt;if(f.nt<=0){f.nt=1.5;NZ.push([(b.x0+b.x1)/2+.5,(b.y0+b.y1)/2+.5,12]);sfxAt("fire",(b.x0+b.x1)/2,(b.y0+b.y1)/2,.8)}
    if(P.x>=b.x0&&P.x<=b.x1+1&&P.y>=b.y0&&P.y<=b.y1+1){P.hp-=dt*4;P.fear=Math.min(100,P.fear+dt*8);P.hurtT=Math.max(P.hurtT,.15);if(P.hp<=0)return die("불길")}
    if(G.T>f.e){burnOut(b);G.fires.splice(i,1)}}}
  if(wxK()==="rain"){if(Math.random()<dt*.012){G.flashT=.5;setTimeout(function(){sfx("thunder")},600);if(!chronicleIs("search")&&Math.random()<.3)igniteNear("bolt")}}}
function burnOut(b){b.burnt=1;b.sty=5;for(var y=b.y0;y<=b.y1;y++)for(var x=b.x0;x<=b.x1;x++){var k=I(x,y);if(st[k]===DOOR||st[k]===DOORO)st[k]=DOORB;if(st[k]===WIN)st[k]=WINB;bhp[k]=0;lck[k]=0}OB.forEach(function(o){if(o.b===b.id&&o.inv)o.inv=o.inv.filter(function(it){return IT[it.id].c==="w"&&Math.random()<.4})});PFT=0;
  if(hyp((b.x0+b.x1)/2-P.x,(b.y0+b.y1)/2-P.y)<20)toast("불이 꺼졌어요… 집이 까맣게 타 버렸어요")}
/* 메인 루프 */
var AMBU=0;
/* 탈리아와 파수꾼들. A voluntary rescue followed by one supply run per dawn.
   Keep the story state under ev so version 1 saves and the normal checkpoint work. */
var JOURNEY_RUNS=[
  {site:"carpenter",item:"덧문",line:"나무를 대면 저 창문도 한밤은 버텨요.",loot:[["plank",1],["nails",2]],xp:"carp"},
  {site:"inn",item:"약초 상자",line:"여관 주인이 남긴 약이에요. 팔을 좀 보세요.",loot:[["obandage",2]],xp:"fora"},
  {site:"smithy",item:"숫돌",line:"가져온 숫돌로 무기를 갈아 둘게요.",loot:[["axe",1]],xp:"fight"},
  {site:"synagogue",item:"기름 단지",line:"이제 길 잃은 이들도 우리 불빛을 보겠죠.",loot:[["oil",2],["scroll",1]],xp:"faith"},
  {site:"tower",item:"화살통",line:"성벽 위에서 마지막까지 버틴 분들의 활이에요.",loot:[["arrow",8]],xp:"fight"},
  {site:"fisher",item:"마른 생선",line:"빈 그물 아래 숨겨 둔 양식이 이렇게 많다니!",loot:[["fishs",3]],xp:"fora"},
  {site:"farm",item:"보리 종자",line:"한 줌은 남겨 둬요. 다시 심을 날이 올 테니.",loot:[["matzo",3]],xp:"faith"}
];

/* Paths use the player's collision rules. Never cut corners at a wall or
   show a route through a window that has not been broken. Try unlocked doors first. */
var journeyNav=null, journeyQueue=new Int32Array(NT), journeyPrev=new Int32Array(NT);
function journeyPass(i,locked){
  return !solid(i)||((st[i]===DOOR||st[i]===GATE)&&!bhp[i]&&(locked||!lck[i]));
}
function journeyRoute(from,to,locked){
  if(from===to)return [];
  journeyPrev.fill(-1);
  var head=0,tail=0,tx=to%MW,ty=(to/MW)|0,adjacent=!journeyPass(to,true);
  journeyQueue[tail++]=from;
  journeyPrev[from]=from;
  while(head<tail){
    var u=journeyQueue[head++],x=u%MW,y=(u/MW)|0;
    if(u===to||(adjacent&&Math.abs(tx-x)+Math.abs(ty-y)===1)){
      var path=[];
      while(u!==from){
        path.push({x:u%MW+.5,y:((u/MW)|0)+.5});
        u=journeyPrev[u];
      }
      return path.reverse();
    }
    for(var i=0;i<8;i++){
      var nx=x+D8[i][0],ny=y+D8[i][1],v=I(nx,ny);
      if(!inb(nx,ny)||journeyPrev[v]!==-1||!journeyPass(v,locked))continue;
      if(i>=4&&(solid(u)||solid(v)||solid(I(nx,y))||solid(I(x,ny))))continue;
      journeyPrev[v]=u;
      journeyQueue[tail++]=v;
    }
  }
  return null;
}
function journeyPath(){
  var h=selectGoal(true);
  if(h.x==null)return [];
  var from=I(P.x|0,P.y|0),to=I(h.x|0,h.y|0),memo=journeyNav;
  if(!memo||memo.from!==from||memo.to!==to||G.T>=memo.until){
    journeyNav={from:from,to:to,until:G.T+3,
      path:journeyRoute(from,to,false)||journeyRoute(from,to,true)||[]};
  }
  return journeyNav.path;
}
function journeyRoom(b){
  var tile=null,best=Infinity;
  for(var y=b.y0+1;y<b.y1;y++)for(var x=b.x0+1;x<b.x1;x++){
    var k=I(x,y);
    if(solid(k)||isDoorish(st[k]))continue;
    // Leave the centre of the room free for the player.
    var s=hyp(x-(b.x0+1.5),y-(b.y0+1.5));
    for(var a=0;a<4;a++)if(isDoorish(st[I(x+D8[a][0],y+D8[a][1])]))s+=2;
    if(s<best){best=s;tile={x:x+.5,y:y+.5}}
  }
  return tile;
}
function journeyHome(j){
  var b=BL[j.b];
  return P.x>b.x0+1&&P.x<b.x1&&P.y>b.y0+1&&P.y<b.y1;
}
function journeyStart(isNew){
  journeyNav=null;discoveryState();
  if(G.ev.journey)return;
  var home=BL[G.home]||BL.find(function(b){return b.type==="home"||b.type==="house"});
  if(!home)return;
  var base=journeyRoom(home);
  if(!base)return;
  var from=I(base.x|0,base.y|0),npc=null,best=Infinity;
  OB.forEach(function(well){
    if(well.t!=="well"||bid[I(well.x,well.y)]>=0)return;
    var route=journeyRoute(from,I(well.x,well.y),false);
    if(!route||!route.length||route.length>=best)return;
    var p=route[route.length-1];
    if(bid[I(p.x|0,p.y|0)]>=0)return;
    npc=p;best=route.length;
  });
  if(!npc)return;
  G.ev.journey={phase:"call",b:home.id,base:base,npc:npc,runs:0,watch:-1,aid:-1};
  if(!isNew)return;
  /* The guard can be avoided even while unarmed. */
  if(!EN.some(function(e){return hyp(e.x-npc.x,e.y-npc.y)<4.5})){
    journeyRally(npc,1,true);
  }
}
function journeyRally(p,count,guard){
  if(EN.length>=MAXE)return;
  var rnd=guard?mulberry(G.seed^0x621734a0):Math.random;
  var r=guard?4:9,angle=rnd()*Math.PI*2;
  for(var i=0;i<55&&count>0&&EN.length<MAXE;i++){
    angle+=2.4;
    var d=r+rnd()*(guard?1:4),x=Math.floor(p.x+Math.cos(angle)*d),y=Math.floor(p.y+Math.sin(angle)*d);
    if(!inb(x,y))continue;
    var k=I(x,y);
    if(st[k]!==0||bid[k]>=0||fl[k]===WATER||VIS[k]===VST||hyp(P.x-x-.5,P.y-y-.5)<(guard?6:7))continue;
    if(EN.some(function(e){return !e.dead&&hyp(e.x-x-.5,e.y-y-.5)<1.2}))continue;
    var e=spawnE(guard?"shade":randType(nightK()>.5),x+.5,y+.5,guard?"wander":"go");
    if(!guard){e.tx=p.x;e.ty=p.y;e.gt=30}
    count--;
  }
}
function journeyNear(p){
  return hyp(P.x-p.x,P.y-p.y)<1.75&&los(P.x,P.y,p.x,p.y);
}
function journeyBread(){
  return P.inv.find(function(it){return (it.id==="bread"||it.id==="matzo"||it.id==="manna")&&!spoiled(it)});
}
function journeyChange(j,next){
  j.phase=next;
  journeyNav=null;
  CTX=[null,null];CTT=0;
  saveGame();
}
function journeySignal(j,rescue){
  var r=rescue?5:8;
  EN.forEach(function(e){
    if(e.dead||hyp(e.x-P.x,e.y-P.y)>r)return;
    e.scare=rescue?3:6;e.grab=0;e.wind=0;e.stun=.35;e.s="wander";
  });
  sfx("horn");
  FX.push({k:"ring",x:j.npc.x,y:j.npc.y,t:0,max:1.2,c:"255,221,138",r:r});
  if(rescue){
    noise(P.x,P.y,24);
    toast("나팔에 놀란 무리가 물러났어요. 더 몰려오기 전에 달려요!","bad");
  }else{
    var x=j.base.x<47?47.5:48.5,y=j.base.y<47?47.5:48.5;
    noise(x,y,32);
    toast("탈리아가 광장 쪽으로 무리를 유인했어요.","good");
  }
}
function journeyRescue(j,loud){
  if(j.phase!=="call"||!journeyNear(j.npc)||bid[I(P.x|0,P.y|0)]>=0||P.act)return;
  if(loud)journeySignal(j,true);
  else{
    var meal=journeyBread();
    if(!meal)return toast("나눌 떡이 없어요. 탈리아의 나팔을 불어 보세요.");
    take1(meal);sfx("eat");addXP("faith",8);
    toast("탈리아  “살려 주셔서 고마워요. 제가 문을 고칠 수 있어요.”","good");
  }
  j.trail=journeyRoute(I(j.npc.x|0,j.npc.y|0),I(P.x|0,P.y|0),false)||[];
  j.trail.push({x:P.x,y:P.y});j.stride=0;
  journeyChange(j,"escort");
}
/* Walk the route the player actually took. The escort is nonblocking and
   follows even when the player immediately shuts a door behind them. */
function journeyFollow(j,dt){
  var n=j.npc,q=j.trail,end=q[q.length-1]||n;
  if(hyp(P.x-end.x,P.y-end.y)>.11)q.push({x:P.x,y:P.y});
  var budget=dt*clamp(2.8+q.length*.18,3.4,8),mx=n.x,my=n.y;
  while(q.length&&budget>0&&(q.length>8||hyp(P.x-n.x,P.y-n.y)>.98)){
    var dx=q[0].x-n.x,dy=q[0].y-n.y,d=hyp(dx,dy);
    n.fa=Math.atan2(dy,dx);
    if(d<=budget){
      n.x=q[0].x;n.y=q[0].y;budget-=d;q.shift();
    }else{
      n.x+=dx*budget/d;n.y+=dy*budget/d;budget=0;
    }
  }
  n.mv=hyp(n.x-mx,n.y-my)/Math.max(dt,.001);
  j.stride+=n.mv*dt*3.4;
  if(!journeyHome(j)||hyp(n.x-P.x,n.y-P.y)>1.6)return;
  delete j.trail;
  j.homeWalk=journeyRoute(I(n.x|0,n.y|0),I(j.base.x|0,j.base.y|0),false)||[];
  n.mv=0;
  if(!cnt("hammer"))give("hammer",1);
  if(!cnt("staff")){give("staff",1);autoHot("staff")}
  addXP("carp",8);
  sfx("lvl");toast("탈리아를 구했어요! 망치와 목자의 지팡이를 확인하세요.","good");
  journeyDispatch(j);
}
function journeyDispatch(j){
  var spec=JOURNEY_RUNS[j.runs%JOURNEY_RUNS.length];
  var buildings=BL.filter(function(b){return b.type===spec.site&&!b.burnt});
  if(!buildings.length)buildings=BL.filter(function(b){return b.type==="tower"});
  var start=I(j.base.x|0,j.base.y|0);
  for(var i=0;i<buildings.length;i++){
    var b=buildings[(i+Math.floor(j.runs/JOURNEY_RUNS.length))%buildings.length];
    var crates=OB.filter(function(o){return o.b===b.id&&o.inv&&o.t!=="holy"});
    var room=journeyRoom(b);
    if(room)crates.push({x:room.x|0,y:room.y|0});
    for(var k=0;k<crates.length;k++){
      var o=crates[k];
      if(!journeyRoute(start,I(o.x,o.y),true))continue;
      j.target={x:o.x+.5,y:o.y+.5,b:b.id,place:BNAME[b.type]};
      journeyChange(j,"seek");return;
    }
  }
  /* A player may have sealed all exits. Retry after they remove the planks. */
  j.retry=G.T+25;
  if(j.phase!=="wait")journeyChange(j,"wait");
}
function journeyCollectCache(j,loud){
  if(j.phase!=="seek"||!journeyNear(j.target)||bid[I(P.x|0,P.y|0)]!==j.target.b)return;
  startAct(loud?"잠금쇠를 부수는 중":"끈을 푸는 중",loud?.36:1.25,function(){
    if(j.phase!=="seek"||!journeyNear(j.target))return;
    j.load=loud?2:1;
    if(loud){
      sfx("crack");noise(P.x,P.y,19);
      journeyRally(j.target,Math.min(4,2+Math.floor(j.runs/3)),false);
      toast("보급품 두 묶음 확보! 소리를 들은 무리를 따돌리세요.","bad");
    }else{
      sfx("pick");toast("보급품을 조용히 꺼냈어요. 집까지 가져가세요.","good");
    }
    journeyChange(j,"bring");
  },{snd:"rustle",si:.5});
}
function journeyRepair(j){
  var b=BL[j.b],wins=[],exit=false;
  for(var y=b.y0;y<=b.y1;y++)for(var x=b.x0;x<=b.x1;x++){
    if(x!==b.x0&&x!==b.x1&&y!==b.y0&&y!==b.y1)continue;
    var k=I(x,y),s=st[k];
    if(s===DOOR||s===DOORO||s===DOORB){
      if(!bhp[k])exit=true;
      if(s===DOORB)st[k]=DOORO;
      shp[k]=Math.max(shp[k],70+50*j.load);
    }else if((s===WIN||s===WINB)&&!occupied(x,y))wins.push(k);
  }
  if(exit)wins.forEach(function(k){bhp[k]=Math.min(165,bhp[k]+55*j.load)});
  PFT=0;
}
function journeyReturn(j){
  var spec=JOURNEY_RUNS[j.runs%JOURNEY_RUNS.length],bonus="";
  if(spec.site==="carpenter"){
    journeyRepair(j);bonus="문과 창문 보강";
  }else if(spec.site==="inn"){
    medCure();P.hp=Math.min(100,P.hp+25*j.load);bonus="상처 치료";
  }else if(spec.site==="smithy"){
    P.inv.forEach(function(it){if(IT[it.id].dur)it.c=IT[it.id].dur});
    bonus="무기 전부 수리";
  }else if(spec.site==="synagogue"){
    P.fear=0;P.inv.forEach(function(it){if(it.id==="lamp")it.c=100});
    bonus="등불 충전";
  }else if(spec.site==="tower"&&!cnt("bow")){give("bow",1);bonus="요나단의 활"}
  else if(spec.site==="farm"||spec.site==="fisher"){
    P.hun=Math.min(100,P.hun+24*j.load);bonus="따뜻한 식사";
  }
  var got=spec.loot.map(function(q){var n=q[1]*j.load;give(q[0],n);return IT[q[0]].n+" ×"+n});
  addXP(spec.xp,10*j.load);
  toast("탈리아  “"+spec.line+"”");
  toast((bonus?bonus+" · ":"")+got.join(" · "),"good");
  sfx("holy");
  j.runs++;
  j.next=(Math.floor((G.T-360)/DAYMIN)+1)*DAYMIN+360;
  journeyChange(j,"hold");
}
function journeyNight(){
  return hourF()>=21||hourF()<6?Math.floor((G.T-360)/DAYMIN):-1;
}
function journeyAid(j,loud){
  var watch=journeyNight();
  if(watch<0||watch===j.aid||!journeyHome(j)||!journeyNear(j.npc)||P.act)return;
  if(loud)journeySignal(j,false);
  else{
    if(P.hp>=100&&!medCount())return toast("지금은 상처가 없어요.");
    medCure();P.hp=Math.min(100,P.hp+32);sfx("heal");
    toast("탈리아가 출혈을 멈추고 상처를 돌봤어요.","good");
  }
  j.aid=watch;
  journeyChange(j,j.phase);
}
function journeyContext(C){
  if(inCave())return;
  var j=G.ev.journey;
  if(!j||P.sleep||G.over)return;
  var list=[];
  if(P.sneak&&!P.act&&!C.length)C.push({sc:8,a:[{lb:"숨죽여 듣기",ic:"◌",fn:discoveryListen}]});
  if(j.phase==="call"&&journeyNear(j.npc)&&bid[I(P.x|0,P.y|0)]<0){
    var bread=journeyBread();
    if(bread)list.push({lb:IT[bread.id].n+" 한 개 나누기",ic:IT[bread.id].ic,fn:function(){journeyRescue(j,false)}});
    list.push({lb:"나팔로 구출 · 소음",ic:"📯",fn:function(){journeyRescue(j,true)}});
  }else if(j.phase==="seek"&&journeyNear(j.target)&&bid[I(P.x|0,P.y|0)]===j.target.b){
    list.push({lb:"조용히 회수",ic:"📦",fn:function(){journeyCollectCache(j,false)}});
    list.push({lb:"부수기 ×2 · 소음",ic:"🔨",fn:function(){journeyCollectCache(j,true)}});
  }else if(j.phase!=="escort"&&j.phase!=="call"&&journeyNight()>=0&&journeyNight()!==j.aid&&journeyHome(j)&&journeyNear(j.npc)){
    list.push({lb:"탈리아 · 무리 유인",ic:"📯",fn:function(){journeyAid(j,true)}});
    if(P.hp<100||medCount())list.push({lb:"탈리아 · 치료",ic:"🩹",fn:function(){journeyAid(j,false)}});
  }
  if(list.length){
    // When the player faces a nearby door, let them use it without spending aid.
    var p=j.phase==="seek"?j.target:j.npc,dx=p.x-P.x,dy=p.y-P.y,d=hyp(dx,dy);
    var facing=dx*Math.cos(P.fa)+dy*Math.sin(P.fa);
    C.push({sc:d<1.05||facing>d*.4?-1:d+.2,a:list});
  }
}
function journeyTick(dt){
  if(inCave())return;
  var j=G.ev.journey;
  if(!j||G.over)return;
  discoveryTick(j);
  if(j.phase==="call"){
    if(!j.heard&&!P.sleep&&hyp(P.x-j.npc.x,P.y-j.npc.y)<5&&los(P.x,P.y,j.npc.x,j.npc.y)){
      journalLine("우물가에서 탈리아를 만났다.");
      discoveryDisplay("탈리아","사흘째 굶었다고 한다.");
      j.heard=true;toast("탈리아  “사흘째 굶었어요. 제 나팔을 불면 저것들이 잠깐 물러날 거예요.”");
    }
    return;
  }
  if(j.phase==="escort"){journeyFollow(j,dt);return}
  if(solid(I(j.base.x|0,j.base.y|0))){
    j.base=journeyRoom(BL[j.b])||j.base;
    j.homeWalk=journeyRoute(I(j.npc.x|0,j.npc.y|0),I(j.base.x|0,j.base.y|0),false)||[];
  }
  var next=j.homeWalk&&j.homeWalk[0]||j.base;
  var dx=next.x-j.npc.x,dy=next.y-j.npc.y,d=hyp(dx,dy);
  if(d>.02){
    var step=Math.min(d,dt*2.7);
    j.npc.x+=dx*step/d;j.npc.y+=dy*step/d;j.npc.fa=Math.atan2(dy,dx);
    j.stride+=step*3.4;j.npc.mv=2.7;
  }else if(j.homeWalk&&j.homeWalk.length)j.homeWalk.shift();
  else j.npc.mv=0;
  if(j.phase==="bring"&&journeyHome(j))journeyReturn(j);
  if(j.phase==="wait"&&G.T>=j.retry)journeyDispatch(j);
  if(j.phase==="hold"&&G.T>=j.next)journeyDispatch(j);
  var watch=journeyNight();
  if(watch>=0&&j.watch!==watch&&hyp(P.x-j.base.x,P.y-j.base.y)<10){
    j.watch=watch;
    journeyRally(j.base,Math.min(5,2+Math.floor(watch/2)),false);
    toast("탈리아  “발소리예요. 오늘 밤 한 번은 제가 도울 수 있어요.”","bad");
    sfxAt("moan",j.base.x+4,j.base.y+3,.7);
  }
}
function journeyHUD(){
  var j=G&&G.ev&&G.ev.journey;
  if(!j||!P||G.over)return {title:"마지막 아침까지",detail:"낮에 양식을 찾고 밤엔 몸을 숨기세요"};
  var p=j.base,title,detail,spec=JOURNEY_RUNS[j.runs%JOURNEY_RUNS.length];
  if(j.phase==="call"){
    p=j.npc;title="우물가의 목소리";
    if(!j.heard&&challenge()!=="story")return {title:"낯선 목소리",detail:"멈춰서 주변 소리를 들어 보세요.",x:p.x,y:p.y};
    detail=journeyNear(p)?(journeyBread()?"떡을 나누거나 나팔을 부세요":"탈리아의 나팔로 무리를 쫓으세요"):"우물 곁의 탈리아를 구하세요";
  }else if(j.phase==="escort"){
    title="두 사람의 피난처";detail="탈리아와 함께 집 안으로 들어가세요";
  }else if(journeyNight()>=0&&j.aid!==journeyNight()&&journeyHome(j)){
    p=j.npc;title="탈리아의 야간 지원";detail="밤마다 한 번 · 무리 유인 또는 치료";
  }else if(j.phase==="wait"){
    title="닫힌 피난처";detail="집에서 나갈 길을 먼저 확보하세요";
  }else if(j.phase==="seek"){
    p=j.target;title=p.place+"의 "+spec.item;
    detail=journeyNear(p)?"잠금쇠를 부수면 소리가 나지만 두 배예요":"표시된 곳에서 보급품을 회수하세요";
  }else if(j.phase==="bring"){
    title=spec.item+" ×"+j.load+" 확보";detail="집 안으로 돌아가 탈리아와 나누세요";
  }else{
    title="보급 "+j.runs+"회 완료";
    detail=hourF()>=6&&hourF()<21?(journeyHome(j)?"밤 9시 전에 문과 창을 살피세요":"밤 9시 전에 집으로 돌아오세요"):"새벽 6시에 다음 보급 장소가 열려요";
    if(journeyHome(j))return {title:title,detail:detail};
  }
  return {title:title,detail:detail,x:p.x,y:p.y};
}
function journeyCollect(dl){
  var j=G.ev.journey;
  if(!j)return;
  var n=j.npc;
  if(VIS[I(n.x|0,n.y|0)]===VST)dl.push(hyp(P.x-n.x,P.y-n.y)<.55?P.x+P.y-.01:n.x+n.y-.01,8,0);
}
function journeyDraw(){
  var j=G.ev.journey,n=j.npc;
  var facing=n.mv?n.fa:Math.atan2(P.y-n.y,P.x-n.x);
  drawHuman({x:n.x,y:n.y,fa:facing,walkPh:n.mv?j.stride:undefined,lie:0,escort:true},null,null,1);
}

function update(dt){var mul=P.sleep?16:1,gm=dt*GMS*mul;G.T+=gm;tips(dt);chronicleTick(dt,gm);events();climateTick(dt,gm);provisionTick(dt,gm);needs(dt*mul,gm);if(G.over)return;updPlayer(dt,gm);goodsTick();handTick();if(G.over)return;hordeTick(dt,gm);districtTick(dt,gm);settlersTick(dt,gm);trainTick(dt);growTick(dt,gm);journeyTick(dt);visitPin();trailTick(dt);
  if(P.sleep){var n=5,sd=dt*mul/n;for(var i=0;i<n&&!G.over&&P.sleep;i++)updEnemies(sd);sleepCheck()}else updEnemies(dt);
  for(i=OB.length-1;i>=0;i--){var o=OB[i];if(o.t==="campfire"&&o.fuel>0){o.fuel-=gm;if(o.fuel<=0){o.fuel=0}}}
  VT-=dt;if(VT<=0){VT=.07;computeVis()}CTT-=dt;if(CTT<=0){CTT=.07;findCtx()}
  var md=MODES[G.mode];if(md.days&&G.T>=md.days*DAYMIN+T0&&!G.over)return ending();
  updEvents(dt,gm);
  if(G.flashT>0)G.flashT-=dt*2.5;if(wxK()==="rain"&&Math.random()<dt*.02){G.flashT=.5;setTimeout(function(){sfx("thunder")},700)}
  AMBU-=dt;if(AMBU<=0){AMBU=1;ambUpd()}
  AMBT-=dt;if(AMBT<=0){AMBT=2+Math.random()*4;if(!inCave()&&nightK()>.6)foleyWildlife(true);else if(amb()>.9&&bid[I(P.x|0,P.y|0)]<0&&Math.random()<.5)foleyWildlife(false)}
  if(P.fear>72&&!P.sleep){HBT-=dt;if(HBT<=0){HBT=.85;sfx("heart",.7)}}
  if(hiding())hideTick();
  else if(ATKH&&P.atkT<=0)attack();
  SAVT-=dt;if(SAVT<=0){SAVT=20;saveGame()}}
function sleepCheck(){var h=hourF();if(P.ene>=99&&amb()>.6)return wake();if(h>=6&&h<9&&P.ene>=55)return wake();if(P.hun<6||P.thi<6)return wake("배고픔과 목마름에 잠에서 깼어요");if(P.bleed>0)return wake("상처가 아파서 깼어요");
  for(var i=0;i<EN.length;i++){var e=EN[i];if(!e.dead&&e.s==="chase"&&hyp(e.x-P.x,e.y-P.y)<5.5)return wake("검은 무리가 가까이 왔어요! 일어나세요!")}}
var FEMA=.016,FSLOW=0,frameTime=1/60;
function loop(ts){RAF=requestAnimationFrame(loop);var raw=(ts-LAST)/1000||.016,dt=Math.min(.0667,Math.max(.001,raw));LAST=ts;frameTime=dt;foleyMix();
  if(PANEL==="press"){paintPress(performance.now());return}
  if(STATE==="play"&&!PANEL&&raw<.25){FEMA=FEMA*.95+raw*.05;if(FEMA>.031&&DPR>.8){FSLOW+=raw;if(FSLOW>2.5){FSLOW=0;FEMA=.016;DPRC=Math.max(.79,DPR-.26);resize()}}else FSLOW=0}
  if(STATE==="play"&&G&&P){if(PANEL&&!(PANEL==="bag"&&challenge()!=="story"&&!document.hidden)||$s("svscr").classList.contains("on"))return;if(!G.over)tickWorld(dt);else{updFX(dt);EN.forEach(function(e){if(e.dead)e.dt+=dt})}
    if(SHK>0)SHK=Math.max(0,SHK-dt*2.5);try{draw()}catch(er){window.__svDrawErr=String(er&&er.stack||er)}HUDT-=dt;if(HUDT<=0){HUDT=.2;hud()}}}
/* 입력 · 가로 화면 */
function safeIns(){try{var d=document.createElement("div");d.style.cssText="position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";document.body.appendChild(d);var c=getComputedStyle(d),r=[parseFloat(c.paddingTop)||0,parseFloat(c.paddingRight)||0,parseFloat(c.paddingBottom)||0,parseFloat(c.paddingLeft)||0];d.remove();return r}catch(e){return[0,0,0,0]}}
function resize(){if(!cv||!ROOT)return;var vw=window.innerWidth,vh=window.innerHeight,ins=safeIns();ROT=vh>vw*1.05;
  if(ROT){ROOT.classList.add("rot");ROOT.style.width=vh+"px";ROOT.style.height=vw+"px";CW=vh;CH=vw;ROOT.style.setProperty("--sl",ins[0]+"px");ROOT.style.setProperty("--sr",ins[2]+"px");ROOT.style.setProperty("--st",ins[1]+"px");ROOT.style.setProperty("--sb",ins[3]+"px")}
  else{ROOT.classList.remove("rot");ROOT.style.width=vw+"px";ROOT.style.height=vh+"px";CW=vw;CH=vh;ROOT.style.setProperty("--st",ins[0]+"px");ROOT.style.setProperty("--sr",ins[1]+"px");ROOT.style.setProperty("--sb",ins[2]+"px");ROOT.style.setProperty("--sl",ins[3]+"px")}
  CW=Math.max(200,CW);CH=Math.max(150,CH);SAFEB=ROT?ins[3]:ins[2];DPR=Math.min(OPT.low?Math.min(1,DPRC):DPRC,window.devicePixelRatio||1,Math.sqrt((OPT.low?800000:1780000)/(CW*CH)));cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);cx=cv.getContext("2d",{alpha:false});setZoom();EMC={};if(PANEL&&G&&P)draw();if(PANEL==="map")openMap()}
function cvPos(e){if(ROT)return[e.clientY,window.innerWidth-e.clientX];var r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function onDown(e){if(hiding())return;if(e.pointerType==="mouse"&&e.button!==0)return;if(STATE!=="play"||!G||G.over||PANEL)return;e.preventDefault();au();var p=cvPos(e);
  if(!fieldTouchDown(e,p)){
    if(worldTap(p[0],p[1])==="ground"&&!OPT.oldKeys&&e.pointerType==="mouse"){
      hand.pull={t:performance.now(),x:p[0],y:p[1],id:e.pointerId};
      try{cv.setPointerCapture(e.pointerId)}catch(_){}
    }
  }}
function onMove(e){fieldTouchMove(e)}
function onUp(e){fieldTouchUp(e)}
/* Walk to the spot the player tapped. A manual direction, hit, new attack
   or opened panel cancels the route. Never open a door automatically. */
var walkTarget=null;
function walkTo(wx,wy){
  var x=Math.floor(wx),y=Math.floor(wy);
  if(!inb(x,y)||P.sleep||P.grabT>0)return;
  var k=I(x,y),from=I(P.x|0,P.y|0);
  var path=journeyRoute(from,k,false);
  if(!path||path.length>36){toast("다른 길을 찾아야 해요");return}
  for(var i=0;i<path.length;i++){
    var p=path[i],v=I(p.x|0,p.y|0);
    if(solid(v)){path.length=i;break}
  }
  if(path.length===0){if(k===from&&!solid(k))path=[{x:x+.5,y:y+.5}];else return}
  walkTarget={path:path,step:0,stuck:0,dist:1e6};
}
function walkInput(dt){
  var t=walkTarget;
  if(!t)return null;
  if(P.act||P.sleep||P.hurtT>0||P.grabT||P.swing>0||JS.on||IN.kx||IN.ky||ATKH){
    walkTarget=null;return null
  }
  while(t.step<t.path.length){
    var p=t.path[t.step],x=p.x-P.x,y=p.y-P.y,d=hyp(x,y);
    if(d<.135){t.step++;t.dist=1e6;t.stuck=0;continue}
    t.stuck=d>=t.dist-.0005?t.stuck+dt:0;t.dist=d;
    if(t.stuck>.3||solid(I(p.x|0,p.y|0)))break;
    var a=x-y,b=(x+y)*.5,r=hyp(a,b)||1,mag=clamp(d/(dt*(P.run?6:3.8)),.21,1);
    return [a/r*mag,b/r*mag]
  }
  if(t.step===t.path.length&&t.order)hand.arrived=t.order;
  walkTarget=null;return null
}
function worldTap(px,py){
  if(hiding()||P.sleep||PANEL||G.over)return;
  goodsClear();
  if(P.act&&(P.act.snd==="search"||P.act.goodsJob))cancelAct();
  walkTarget=null;
  if(hordeTap(px,py))return;
  var best=null,bd=Math.max(22,.79*VPM*Z);
  EN.forEach(function(e){
    if(e.dead||!visE(e))return;
    var ex=sx(e.x,e.y),ey=sy(e.x,e.y)-(e.fall?.25:.88)*VPM*Z,d=hyp(ex-px,ey-py);
    if(d<bd){bd=d;best=e}
  });
  if(best){attack(best.x,best.y);return}
  if(caveTap(px,py)||trailTap(px,py)||codexTap(px,py)||districtTap(px,py))return;
  var q=targetAt(px,py),w=s2w(px,py+2*Z);
  if(q&&q.obj&&q.o&&hidePlace(q.o)){
    var order=chronicleIs("search")||P.sneak?"hide":"menu";
    goObject(q,order);return
  }
  if(q&&q.obj&&goodsEmpty(q))return;
  if(q&&q.obj&&!OPT.oldKeys){
    if(!q.near){goObject(q,goodsTarget(q)?"goods":"approach");return}
  }
  if(q&&q.obj&&q.near){serveTarget(q);return}
  walkTo(w[0],w[1]);return "ground"
}

var KD={};
function onKey(e,down){if(down&&STATE==="title")titleKey(e);else handKey(e,down)}
function cycleWeapon(){var W=P.inv.filter(function(it){return IT[it.id].c==="w"&&!(IT[it.id].faith&&skill("faith")<IT[it.id].faith)});if(!W.length)return toast("가진 무기가 없어요");var i=W.indexOf(P.eq.main),n=W[(i+1)%(W.length+1)]||null;P.eq.main=n;sfx("equip");toast((n?IT[n.id].ic+" "+IT[n.id].n:"✊ 맨손")+" 들었어요");HC={};hud()}
function goFull(on){try{var d=document,el=d.documentElement;if(on===false||(on===undefined&&(d.fullscreenElement||d.webkitFullscreenElement))){if(d.fullscreenElement&&d.exitFullscreen)d.exitFullscreen().catch(function(){});return}
  var pr=el.requestFullscreen?el.requestFullscreen({navigationUI:"hide"}):(el.webkitRequestFullscreen?el.webkitRequestFullscreen():null);if(pr&&pr.then)pr.then(function(){try{screen.orientation.lock("landscape").catch(function(){})}catch(e){}}).catch(function(){})}catch(e){}}
/* 버튼 처리 */
function act(a,el,ev){var i=el.getAttribute?el.getAttribute("data-i"):null,k=el.getAttribute?el.getAttribute("data-k"):null;au();if(a==="previous")return swapJourney();
  if(a==="survey"){startListening();return}
  if(hiding()&&!PANEL&&STATE==="play"&&!$s("svscr").classList.contains("on")){
    if(a==="emerge")return leaveHide();
    if(a!=="menu"&&a!=="pace"&&a!=="chronicle")return
  }
  if(a==="titleSound"){OPT.snd=OPT.snd?0:1;saveOpt();titleSoundState();return}
  if(a==="changeViewpoint"&&PANEL==="menu"&&G&&P){
    resetControls();fpPitch=0;
    var mode=fpActive()?"quarter":"first";
    if(!G.ev.survivor)G.ev.survivor={};
    profile().view=mode;fpHintUntil=performance.now()+8200;
    closePanel();resetView();findCtx();computeVis();saveGame();hud();return
  }
  if(a==="gateArt"){OPT.cover=(coverMode()+1)%4;saveOpt();openMenu();return}
  if(G&&G.over&&!$s("svscr").classList.contains("on"))return;
  if(a==="goodsTake")return goodsTake(el.goodsItem,ev&&ev.shiftKey);
  if(a==="goodsHide")return goodsClear();
  if(a==="goodsNext")return goodsPage(1);
  if(a==="chronicle")return openChronicle();
  if(a==="newsLog")return openChronicle(true);
  if(a==="newsPin")return newsPin(k);
  if(a==="hideout"){if(inCave()&&chronicleIs("search")){closePanel();waitToggle()}return}
  if(a==="outside")return goOutside();
  if(a==="cachePin")return trailSupply();
  if(a==="way")return trailPin(+i);
  if(a==="press")return pressJuice();
  if(a==="roadPick")return roadChoose(+i,k);
  if(a==="roadPin")return roadPin();
  if(a==="errandPick")return errandChoose(+i);
  if(a==="codexPin")return codexPin(k);
  if(a==="codex")return codexJournal();
  if(a==="embark")return codexCastOff();
  if(a==="talent")return trainSelect(k,+i);
  if(a==="lifeLog")return skillsOpen(true);
  if(handAct(a,i,k)||pannierAct(a,i,k,el,ev)||provisionAct(a,i,k)||settlersAct(a,i,k))return;
  if(medAct(a,i,k)||fortAct(a,i,k)||expeditionAct(a,i,k,el))return;
  if(climateAct(a,i,k))return;
  if(growAct(a,i,k))return;
  switch(a){
  case"close":closePanel();break;
  case"menu":if(PANEL==="menu")closePanel();else openMenu();break;case"bag":if(PANEL==="bag")closePanel();else{LOOT=null;LTAB=null;openInv(null)}break;case"char":if(PANEL==="char")closePanel();else openChar();break;case"craft":if(PANEL==="craft")closePanel();else openCraft();break;case"pray":if(PANEL==="pray")closePanel();else openPray();break;case"map":if(PANEL==="map")closePanel();else openMap();break;
  case"it":openCM(el,+i);break;case"ia":itAct(+i,k);break;
  case"invfilter":INVFILTER=k;openInv();break;case"search":lootSearch(LTAB,k==="quiet");break;case"lt":lootTake(+i,false,k==="one");break;case"ltab":LTAB=+i<0?"floor":CONTS[+i];openInv();break;case"lall":lootAll();break;
  case"slot":var it2=P.eq[k];if(k==="body"&&!it2){climateOpen();break}if(it2){P.eq[k]=null;if(k==="off")P.lampOn=false;sfx("tap")}openChar();break;
  case"crt":CRT=k;openCraft();break;case"crs":CRS=+i;sfx("tap");openCraft();break;case"benchSource":case"benchCount":case"make":benchAction(a,+i);break;
  case"prayNow":prayAct();break;case"harp":harpAct();break;case"rd":readIt(P.inv[+i]);break;case"vview":showVerse(VS[+i],false,"",true);break;
  case"snd":OPT.snd=OPT.snd?0:1;saveOpt();if(!OPT.snd){windOff();ambOff()}else windOn();openMenu();break;case"zoom":delete OPT.lens;OPT.zoom=+k;saveOpt();resetView();openMenu();break;case"low":OPT.low=OPT.low?0:1;saveOpt();resize();openMenu();break;case"fs":goFull();break;case"path":OPT.path=OPT.path===0?1:0;saveOpt();openMenu();break;case"sense":OPT.sense=detailedCues()?0:1;saveOpt();openMenu();break;case"stl":toast("부채꼴은 무리의 눈길이에요. 살금살금(소리 범위 작게) 등 뒤로 다니면 들키지 않아요. 쫓기면 시야를 끊고 빨간 점선 밖으로 벗어나세요");break;
  case"help":openHelp();break;case"savequit":saveGame();closePanel();showTitle();break;
  case"wake":wake();break;
  case"cont":if(ROOT.classList.contains("touch"))goFull(true);contGame();break;case"newsel":showModes();break;case"reroll":setup.seed=freshSeed();setupView();sfx("tap");break;
  case"new":var seed=chosenSeed();if(seed===null)return;if(ROOT.classList.contains("touch"))goFull(true);beginJourney(k,seed);break;case"go":hideScr();say("주님, 함께해 주세요");break;case"title":G=null;P=null;showTitle();break;case"help2":showHelp2();break;case"rec":showRec();break;
  case"endless":goEndless();break;case"pick":if(location.hash==="#survival")history.replaceState(null,"",location.pathname+location.search);survStop();if(window.gpPick)window.gpPick(null);break;
  case"atk":attack();break;case"shove":combatPress(false);break;case"sneak":P.sneak=!P.sneak;if(P.sneak)P.run=hand.sprint=false;sfx("tap");HC={};hud();break;
  case"ctx1":case"ctx2":if(a==="ctx1"&&P.sneak&&CTX[0]&&CTX[0].lb==="문 열기")return pressNearby(0);walkTarget=null;var c=CTX[a==="ctx1"?0:1];if(c&&c.fn){c.fn();CTT=0}else if(c)toast(c.lb);break;
  case"wep":cycleWeapon();break;case"lamp":if(P.eq.off&&IT[P.eq.off.id].burn)lampToggle();else openChar();HC={};hud();break;case"hot":useHot(+k);break;
  case"mood":if(MOODD[k])toast(k+" · "+MOODD[k]);break}}
function buildDom(){ROOT.innerHTML='<canvas id="svc"></canvas>'+
  '<div class="sh" id="svhud">'+
  hudLayout()+
  '<div class="slp" id="svsleep"></div><div class="wl" id="svpan"></div><div class="scr" id="svscr"></div>';
  cv=$s("svc");LC=document.createElement("canvas");lx=LC.getContext("2d");
  if(("ontouchstart" in window)||(navigator.maxTouchPoints>0))ROOT.classList.add("touch");
  cv.addEventListener("pointerdown",onDown);cv.addEventListener("touchstart",function(ev){ev.preventDefault()},{passive:false});cv.addEventListener("pointermove",onMove);cv.addEventListener("pointerup",onUp);cv.addEventListener("pointercancel",onUp);
  function lift(ev){if(goodsHeld===ev.pointerId)goodsHeld=null}
  ROOT.addEventListener("pointerup",lift,true);
  ROOT.addEventListener("pointercancel",lift,true);
  var lastPressed=null;
  ROOT.addEventListener("pointerdown",function(ev){var b=ev.target.closest&&ev.target.closest("[data-a]");lastPressed=b;if(!b||!ROOT.contains(b)||b.disabled)return;var a=b.getAttribute("data-a");
    if(a==="ctx1"&&ev.button===0&&!PANEL&&!P.act&&CTX[0]&&CTX[0].box){
      lastPressed=null;ev.preventDefault();goodsPress(CTX[0],ev.pointerId);return
    }
    if(a==="atk"){ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}ATKH=true;ATKID=ev.pointerId;act(a,b,ev);return}
    if(a!=="shove"&&a!=="run"&&a!=="sneak")return;ev.preventDefault();act(a,b,ev)});
  ROOT.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-a]");if(!b||!ROOT.contains(b)||b.disabled)return;var a=b.getAttribute("data-a");if(ev.detail!==0&&(b!==lastPressed||a==="atk"||a==="run"||a==="shove"||a==="sneak"))return;act(a,b,ev)});
  ROOT.addEventListener("pointerdown",function(ev){if(!(ev.target.closest&&ev.target.closest(".cm,[data-a=it]"))){var m=ROOT.querySelector(".cm");if(m){m.remove();CMI=-1}}},true);
  function atkUp(ev){if(ev.pointerId===ATKID){ATKH=false;ATKID=-1}}ROOT.addEventListener("pointerup",atkUp);ROOT.addEventListener("pointercancel",atkUp);
  ROOT.addEventListener("touchmove",function(ev){if(!(ev.target.closest&&ev.target.closest(".svscroll,.scr")))ev.preventDefault()},{passive:false});
  ROOT.addEventListener("contextmenu",function(ev){ev.preventDefault()});
}
function onVis(){foleyMaster();foleyMix();if(STATE==="title")titleSoundState();if(document.hidden){resetControls();if(STATE==="play"&&G&&!G.over){saveGame();if(!PANEL||PANEL==="bag")openMenu()}}}
function kd(e){onKey(e,true)}function ku(e){onKey(e,false)}
var DPRC=2;
window.survInit=function(){foleyMaster();ROOT=document.getElementById("sv");if(!ROOT)return;document.body.classList.add("svon");
  removeLegacySaves();
  preloadActors();if(typeof preloadProps==="function")preloadProps();buildDom();fpBind();fightBind();viewBind();handMouseBind();bindPull();resize();setTimeout(resize,250);
  window.addEventListener("resize",resize);window.addEventListener("orientationchange",resize);window.addEventListener("blur",resetControls);window.addEventListener("keydown",kd);window.addEventListener("keyup",ku);document.addEventListener("visibilitychange",onVis);
  if(G&&P&&!G.over){STATE="play";hideScr();openMenu()}else showTitle();
  if(OPT.snd&&STATE==="play")windOn();cancelAnimationFrame(RAF);LAST=performance.now();RAF=requestAnimationFrame(loop)};
window.survStop=function(){roomQuiet();cancelAnimationFrame(RAF);RAF=0;if(G&&P&&!G.over&&STATE==="play")saveGame();windOff();ambOff();try{if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(function(){})}catch(e){}
  document.body.classList.remove("svon");window.removeEventListener("resize",resize);window.removeEventListener("orientationchange",resize);window.removeEventListener("blur",resetControls);window.removeEventListener("keydown",kd);window.removeEventListener("keyup",ku);document.removeEventListener("visibilitychange",onVis);JS.on=false;IN.jx=IN.jy=IN.kx=IN.ky=0;KD={};ATKH=false;ROOT=null};
window.gpPick=function(k){gpick=k;if(k){S.gsel=k;if(k==="surv")S.svSeen=1;try{save()}catch(e){}}msg=null;render();try{window.scrollTo(0,0)}catch(e){}};
/* 생존자와 세계 설정. 예전 저장 기록에는 변경된 시작 장비를 소급 지급하지 않는다. */
var origins={
  scout:{n:"정찰꾼",art:"pack",perk:"발소리 −23% · 돌 던지기 +2m",kit:"가죽 배낭 · 무화과",xp:"fora"},
  shepherd:{n:"목자",art:"sling",perk:"물매 조준이 빠르고 전투에 능숙",kit:"베 조각 2장 · 대추야자 2개",xp:"fight"},
  carpenter:{n:"목수",art:"hammer",perk:"목공 2단계 · 짧은 공사 시간",kit:"판자 3장 · 못 8개",xp:"carp"},
  medic:{n:"치유사",art:"obandage",perk:"빠른 처치와 상처 회복",kit:"붕대 3개 · 유향 · 감람유",xp:"faith"}
};
var traits={
  plain:["균형","기본 체력과 허기로 시작합니다."],
  strong:["장사","짐 한도 +5 · 허기 소모 +25%"],
  swift:["달음박질","달리기 지구력 소모 −35% · 갈증 +25%"],
  brave:["담대함","두려움 증가 −45% · 발소리 +28%"]
};
var challenges={
  story:["이야기","무리가 적고 가방을 열면 시간이 멈춰요."],
  normal:["생존","가방을 열어도 시간이 1/5 속도로 흘러요."],
  hard:["혹독함","무리와 상처 위험이 늘고 가방도 실시간이에요."]
};
var afterlife={legacy:["유품 회수","쓰러지면 같은 성읍에 새 생존자가 옵니다."],last:["단 한 번","쓰러지면 이 성읍의 기록을 끝냅니다."]};
var setup=null,nearActions=[],waitSpeed=1;
function profile(){return G&&G.ev&&G.ev.survivor||{}}
function profession(id){return profile().job===id}
function challenge(){return profile().risk||"normal"}
function trait(id){return profile().trait===id}
function pressure(){return challenge()==="hard"?1.37:challenge()==="story"?.63:1}
function nameplate(){
  var s=profile(),j=origins[s.job];
  return (j?j.n:"생존자")+" · "+traits[s.trait||"plain"][0]+" · "+challenges[challenge()][0]+(s.deaths?" · "+(s.deaths+1)+"번째 생존자":"")
}
function showModes(){
  setup={job:"scout",trait:"plain",risk:"normal",death:"legacy",mode:"d40",view:"quarter",seed:freshSeed()};
  setupView()
}
function setupView(){
  var sv=hasSave(),old=$s('sv-prep'),top=old?old.scrollTop:0;
  function option(field,key,label){
    var on=setup[field]===key;
    return '<button class="'+(on?'selected':'')+'" aria-pressed="'+on+'" data-a="setup" data-i="'+field+'" data-k="'+key+'">'+label+'</button>'
  }
  function row(field,title,opts){
    return '<section class="prep-row"><b>'+title+'</b><div class="prep-tabs">'+Object.keys(opts).map(function(k){return option(field,k,opts[k][0])}).join('')+'</div><small>'+opts[setup[field]][1]+'</small></section>'
  }
  var cards=Object.keys(origins).map(function(k){
    var o=origins[k];
    return option("job",k,'<i class="portrait origin-'+k+'"></i><span><b>'+o.n+'</b><small>'+o.perk+'</small><em>'+o.kit+'</em></span>')
  }).join('');
  var h=titleArt()+'<div class="prep-wrap"><div class="prep"><header><button data-a="title" aria-label="처음으로">‹</button><h2>초대교회 · 여정 준비</h2>'+seedField()+'</header>'+
    '<div id="sv-prep" class="svscroll"><div class="prep-jobs">'+cards+'</div><div class="prep-options">'+
    row("view","시점",journeyViews)+row("trait","기질",traits)+row("risk","난이도",challenges)+row("death","사망 후",afterlife)+
    modeOptions(option)+
    '</div></div><footer><span>'+(sv?'<strong>현재 여정을 ‘이전 여정’에 보관합니다. 이전 기록은 하나만 남아요.</strong>':origins[setup.job].n+'　·　'+challenges[setup.risk][0]+'　·　'+MODES[setup.mode].n)+'</span><button data-a="new" data-k="'+setup.mode+'">여정 시작　→</button></footer></div></div>';
  scrHtml("survival-prep",h);bindSeed();$s('sv-prep').scrollTop=top
}
function startKit(){
  var s=setup||{job:"scout",trait:"plain",risk:"normal",death:"last"};
  G.ev.survivor={job:s.job,risk:s.risk,death:s.death,trait:s.trait,deaths:0,view:s.view==="first"?"first":"quarter"};
  P.xp[origins[s.job].xp]=profession("carpenter")?60:20;

  if(profession("scout")){give("pack");give("fig",2)}
  if(profession("medic")){give("bandage",3);give("balm");give("oil")}
  if(profession("carpenter")){give("plank",3);give("nails",8)}
  if(profession("shepherd")){give("cloth",2);give("dates",2)}
  if(challenge()==="story"){give("bandage");give("bread");P.hun=P.thi=100}
}
function useNewLife(){
  var underground=inCave();
  if(underground&&profile().death==="legacy")caveLeave();
  if(profile().death!=="legacy"||!BL[G.home])return false;
  var home=BL[G.home],safe=null,score=-Infinity;
  // Prefer home when safe. Never arrive on a door, in a wall or in a burning house.
  BL.forEach(function(b){
    if(b.burnt||(G.fires||[]).some(function(f){return f.b===b.id}))return;
    var p=journeyRoom(b);if(!p)return;
    var near=12;
    EN.forEach(function(e){if(!e.dead)near=Math.min(near,hyp(e.x-p.x,e.y-p.y))});
    var value=(near>5?30:0)+(b===home?20:0)+near-hyp(p.x-home.x0,p.y-home.y0)*.08;
    if(value>score){safe=p;score=value}
  });
  if(!safe){
    for(var k=0;k<NT;k++){
      if(!st[k]&&bid[k]<0&&!solid(k)&&hyp(k%MW-home.x0,(k/MW|0)-home.y0)<18){
        safe={x:k%MW+.5,y:(k/MW|0)+.5};break
      }
    }
  }
  if(!safe)return false;
  var s=profile(),pack={x:P.x,y:P.y,items:packI(P.inv),n:++s.deaths};
  if(underground){
    var crypt=G.ev.cave;pack.x=crypt.x;pack.y=crypt.y;
    crypt.packs.push(pack);crypt.pin={x:pack.x,y:pack.y,label:"유품 "+pack.n}
  }else (G.ev.packs||(G.ev.packs=[])).push(pack);
  // The death screen can be left or reloaded without duplicating a character's belongings.
  P=newPlayer(safe.x,safe.y);P.guardT=3;
  P.xp[origins[s.job].xp]=profession("carpenter")?60:20;
  delete G.ev.med;delete G.ev.climate;
  EN.forEach(function(e){e.grab=0});
  G.ev.pin=underground?{...caveMouth(),label:"지하 동굴 · 유품"}:{x:pack.x,y:pack.y,label:"유품 "+pack.n};
  delete G.ev.fallen;hordeWorld=null;
  G.over=0;CAMX=P.x;CAMY=P.y;SHK=0;FX=[];NZ=[];journeyNav=null;computeVis();saveGame();
  STATE="play";sessionStart(false);hideScr();toast("성읍의 시간이 이어집니다. 지도에서 유품을 찾으세요.");return true
}
function packContext(C){
  (G.ev.packs||[]).forEach(function(p){
    var d=hyp(p.x-P.x,p.y-P.y);
    if(!p.items.length||d>1.6||!los(P.x,P.y,p.x,p.y))return;
    C.push({sc:d-2,a:[{ic:itemArt('pack'),lb:"유품 "+p.n+" 풀기",fn:function(){
      startAct("유품 푸는 중",1.25,function(){
        if(G.ev.packs.indexOf(p)<0)return;
        unpackI(p.items).forEach(function(it){GI.push({x:p.x,y:p.y,it:it})});
        G.ev.packs.splice(G.ev.packs.indexOf(p),1);P.fa=Math.atan2(p.y-P.y,p.x-P.x);
        saveGame();sfx("pick");goodsShow("floor")
      })
    }}]})
  })
}
function packDraw(){
  (G.ev.packs||[]).forEach(function(p){
    if(VIS[I(p.x|0,p.y|0)]!==VST)return;
    isoRing(p.x,p.y,.47,"#ffc77842","#ffdc93");
    drawGround({x:p.x,y:p.y,it:{id:"pack",n:1}})
  })
}
function selectGoal(forRoute){
  var trail=trailGoal();if(trail)return trail;
  var pin=G.ev.pin;
  if(pin)return {x:pin.x,y:pin.y,title:pin.label,detail:"지도를 열면 목적지를 바꿀 수 있어요"};
  if(inCave())return {title:"지하 동굴",detail:"지도를 열어 돌아갈 계단을 찾아보세요.",quiet:true};
  var m=journeyHUD();
  if(forRoute||discoveryGuided())return m;
  var d=G.ev.discovery,j=G.ev.journey;
  if(d&&d.notice&&d.notice.until>G.T)return d.notice;
  if(j&&j.phase==="call"&&!j.heard)return {title:"낯선 목소리",detail:d&&d.lastCall||"소리가 나면 잠시 멈춰 귀를 기울이세요.",quiet:true};
  return {title:m.title,detail:m.detail,quiet:!(m.x!=null&&journeyNear(m))}
}
function visitPin(){
  var p=G.ev.pin;
  if(p&&hyp(p.x-P.x,p.y-P.y)<1.48&&los(P.x,P.y,p.x,p.y)){
    if(!G.ev.districts||!G.ev.districts.sites.some(function(site,i){
      return districtBooks[i].n===p.label&&site.x===p.x&&site.y===p.y
    }))toast(p.label+"에 도착했어요","good");
    delete G.ev.pin;journeyNav=null
  }
}
function mapTools(){
  var pin=G.ev.pin;
  var extra=(G.ev.packs||[]).map(function(p,i){return '<button data-a="mapPack" data-i="'+i+'">유품 '+p.n+'</button>'}).join('');
  if(inCave())return caveMapTools(extra);
  return '<div class="map-side svscroll"><h3 class="map-start">길 안내'+(countryActive()?'<button data-a="outside">성 밖 ↓</button>':'')+'</h3>'+newsMap()+fieldReport()+
    '<div class="map-tabs">'+
    (pin?'<button data-a="mapClear">표식 지우기</button>':'')+'<button data-a="mapHome">나의 집</button><button data-a="caveStairs">지하 동굴</button>'+extra+'</div>'+
    (pin?'<p class="map-pin">◆ '+pin.label+'　'+Math.ceil(hyp(pin.x-P.x,pin.y-P.y))+' m</p>':'')+codexMap()+trailMap()+discoveryMap()+settlersButton()+districtJournalHTML()+atlasList()+'</div>'
}
function pinTo(x,y,label){
  var k=I(x|0,y|0);
  if(!inb(x|0,y|0)||x<0||y<0)return;
  if(!label&&!seen[k]&&bid[k]!==G.home){toast("아직 살펴보지 못한 곳이에요.");return}
  if(!journeyRoute(I(P.x|0,P.y|0),k,true)){
    var msg=$s("svmapmsg");if(msg)msg.textContent="길이 막혀 있어요. 다른 지점을 골라 주세요.";return
  }
  G.ev.pin={x:x,y:y,label:label||"나의 표식"};journeyNav=null;OPT.path=1;openMap()
}
function listNearby(){
  if(P.sleep)return;
  findCtx();var body=nearActions.map(function(c,i){
    var side="";
    if(c.cell!=null){
      var dx=c.cell%MW+.5-P.x,dy=((c.cell/MW)|0)+.5-P.y;
      side=fpActive()?["↑","↗","→","↘","↓","↙","←","↖"][fpSide(dx,dy)]:["→","↘","↓","↙","←","↖","↑","↗"][(Math.round(Math.atan2((dx+dy)*.5,dx-dy)*4/Math.PI)+8)%8]
    }
    return '<button data-a="near" data-i="'+i+'" '+(c.fn?'':'disabled')+'><i>'+fieldCue(c)+'</i>'+escH(c.lb)+'<b>'+side+'</b></button>'
  }).join("");
  layer("actions",win("S","주변 행동","",'<div class="near-list">'+body+
    '' + (nearActions.some(function(a){return a.fn===discoveryListen})?'':'<button data-a="listen"><i>◌</i>숨죽여 듣기</button>')+'<button data-a="lure"><i>'+itemArt("stone")+'</i>돌로 유인하기 <b>R</b></button><button data-a="fort"><i>'+itemArt("hammer")+'</i>건축하기 <b>V</b></button><button data-a="med"><i>'+itemArt("bandage")+'</i>상처 살피기 <b>J</b></button><button data-a="voice"><i>◇</i>소리로 유인하기</button></div>'))
}
function dangerNear(){
  if(hiding())return !!P.bleed||P.hurtT>0||Math.min(P.hp,P.hun,P.thi)<10;
  if(!P||P.bleed||P.grabT>0||P.hurtT>0||P.fear>72||Math.min(P.hp,P.hun,P.thi)<10)return true;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<(e.s==="chase"?14:5))return true
  }
  return false
}
function waitToggle(){
  if(waitSpeed>1){waitSpeed=1;return}
  if(P.sleep||dangerNear())return toast("지금은 위험해서 시간을 앞당길 수 없어요");
  resetControls();waitSpeed=4;toast("4배속 · 이동하거나 위험이 다가오면 해제됩니다")
}
function tickWorld(dt){
  if(PANEL==="bag"){if(challenge()!=="story")update(dt*(challenge()==="hard"?1:.2));return}
  var steps=waitSpeed;
  for(var i=0;i<steps&&!G.over&&!PANEL;i++){
    if(waitSpeed>1&&(countryActive()&&G.ev.trails.lit>0||P.sleep||IN.kx||IN.ky||IN.jx||IN.jy||walkTarget||P.swing>0||P.shoveT>0||fightFocused()||hordeAiming()||dangerNear())){
      waitSpeed=1;if(i)break;steps=1
    }
    var act=P.act;update(dt);if(act&&act!==P.act){waitSpeed=1;break}
  }
}
function expeditionHud(){
  var e=$s("svmore");
  if(e){
    var extra=nearActions.length-(CTX[0]?1:0)-(CTX[1]?1:0);
    e.hidden=extra<1||P.sleep||!!P.act;setTxt("svextra","+"+Math.max(0,extra))
  }
  var f=$s("svpace");if(f){f.classList.toggle("on",waitSpeed>1);setTxt("svpace",waitSpeed>1?"×4":"▷▷")}
  var l=$s("svlure");if(l){l.classList.toggle("on",hordeAiming());l.disabled=!cnt("stone");l.title="돌로 유인하기 (R) · "+cnt("stone")+"개"}
}
function expeditionAct(a,i,k,el){
  switch(a){
    case "setup":if(i==="mode"&&!modeAllowed(k))return true;setup[i]=k;sfx("tap");setupView();break;
    case "legacy":if(G&&G.over===1&&!useNewLife())toast("다른 생존자가 정착할 집이 없어요");break;
    case "actions":listNearby();break;
    case "near":var c=nearActions[+i];closePanel();if(c&&c.fn)c.fn();CTT=0;break;
    case "lure":closePanel();hordeDistract();break;
    case "pace":waitToggle();break;
    case "listen":closePanel();discoveryListen();break;
    case "routeAssist":
      if(G.ev.journey&&!G.ev.pin){
        G.ev.journey.track=!discoveryGuided();
        if(G.ev.journey.track)OPT.path=1;
        journeyNav=null;openMap()
      }
      break;
    case "letterPin":keepsakePin(+i);break;
    case "cluePin":
      var clue=discoveryState().clues[+i];
      if(clue&&!clue.done&&BL[clue.b]&&!BL[clue.b].burnt)pinTo(clue.x,clue.y,BNAME[BL[clue.b].type]+" · "+IT[clue.item].n);
      break;
    case "refuge":if(inCave()){
      var o=OB.find(function(o){return o.refuge===+i});
      if(o)pinTo(o.x+.5,o.y+.5,refugeName(o))
    }break;
    case "caveStairs":var stair=caveStairs();pinTo(stair.x,stair.y,inCave()?"지상 계단":"지하 동굴");break;
    case "mapHome":var p=journeyRoom(BL[G.home]);if(p)pinTo(p.x,p.y,"나의 집");break;
    case "mapPack":var pack=G.ev.packs[+i];if(pack)pinTo(pack.x,pack.y,"유품 "+pack.n);break;
    case "plotPin":plotPin(+i);break;
    case "roomPin":atlasPin(+i);break;
    case "mapClear":delete G.ev.pin;journeyNav=null;openMap();break;
    case "district":districtAction(el);break;
    default:return false
  }
  return true
}

/* Only mark an interior once the survivor has seen the floor, not just the facade.
   The log reports containers seen from the room, without revealing unopened loot. */
function atlasRooms(){
  var places=[];
  BL.forEach(function(b){
    var cx=(b.x0+b.x1+1)*.5,cy=(b.y0+b.y1+1)*.5;
    if(b.id===G.home||!BNAME[b.type])return;
    var visited=false,found=0,total=0,left=0,pt=null,knownGoods=[];
    for(var y=b.y0+1;y<b.y1;y++)for(var x=b.x0+1;x<b.x1;x++){
      var k=I(x,y);if(!seen[k])continue;
      if(!solid(k)){visited=true;if(!pt)pt={x:x+.5,y:y+.5}}
      var o=OB[oid[k]];
      if(o&&o.inv&&o.t!=="stash"){total++;if(o.srch||!o.inv.length)found++;if(o.srch&&o.inv.length){left++;knownGoods.push(o)}}
    }
    if(!visited)return;
    places.push({b:b.id,x:pt.x,y:pt.y,cx:cx,cy:cy,n:BNAME[b.type],dist:Math.round(hyp(P.x-cx,P.y-cy)),searched:found,total:total,left:left,known:knownGoods})
  });
  return places.sort(function(a,b){return a.dist-b.dist})
}
function atlasList(){
  var entries=atlasRooms(),beds=G.ev.grow||{};
  var fields=Object.keys(beds).map(function(k){return {k:+k,x:k%MW+.5,y:(k/MW|0)+.5,c:beds[k]}});
  fields.sort(function(a,b){return hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y)});
  var h=fields.map(function(p){
    return '<button data-a="plotPin" data-i="'+p.k+'">'+IT[p.c.id].n+'<small>'+growState(p.c)+'　'+Math.ceil(hyp(p.x-P.x,p.y-P.y))+' m</small></button>'
  }).join('');
  h+=entries.map(function(q){
    return '<button data-a="roomPin" data-i="'+q.b+'">'+q.n+'<small>'+q.dist+' m'+(q.total?(q.searched===q.total?(q.left?'　수색 완료':'　모두 비움'):'　수색 '+q.searched+'/'+q.total)+(q.left?' · '+q.left+'곳 남김':''):'')+'</small></button>'
  }).join('');
  return h?'<div class="atlas"><h4>발견한 곳</h4>'+h+'</div>':''
}
function atlasPin(i){
  var q=atlasRooms().find(function(p){return p.b===i});
  if(!q)return;
  if(q.searched===q.total&&q.known.length){
    var box=q.known.sort(function(a,b){return hyp(P.x-a.x-.5,P.y-a.y-.5)-hyp(P.x-b.x-.5,P.y-b.y-.5)})[0];
    return pinTo(box.x+.5,box.y+.5,q.n+" · "+panName(box))
  }
  pinTo(q.x,q.y,q.n)
}
function plotPin(k){
  var c=G.ev.grow[k];
  if(c)pinTo(k%MW+.5,(k/MW|0)+.5,IT[c.id].n+" 텃밭")
}

/* Camera easing and weather. World coordinates remain independent of screen resolution. */
/* A wider, player-relative lens. Keep the three saved presets; the wheel and
   pinch also stop at intermediate magnifications. Camera state never enters a world save. */
var viewZoom=1,viewTarget=1,viewLevel=2,viewWheel=0,viewStamp=0;
var lens={x:0,y:0,dx:0,dy:0,px:0,py:0,lagX:0,lagY:0,look:null,fingers:new Map(),pinch:null};
var stillView=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)");
function cameraCancel(){
  if(lens.pinch&&viewLevel!==lens.pinch.level)saveOpt();
  if(lens.look&&cv)cv.style.cursor="";
  lens.look=lens.pinch=null;lens.fingers.clear();viewWheel=viewStamp=0
}
function resetView(){
  visionStamp=-1;
  cameraCancel();
  lens.x=lens.y=lens.dx=lens.dy=lens.lagX=lens.lagY=0;
  lens.px=P?P.x:0;lens.py=P?P.y:0;
  var level=OPT.lens;
  viewLevel=Number.isInteger(level)&&ZL[level]?level:OPT.zoom===0?0:OPT.zoom===2?ZL.length-1:2;
  viewZoom=viewTarget=ZL[viewLevel];setZoom();
  if(P){CAMX=P.x;CAMY=P.y;OX=CW*.5-(P.x-P.y)*HW;OY=cameraHorizon()-(P.x+P.y)*HH}
}
function cameraHorizon(){return CH*.51+Math.min(CH*.09,15*Z)}
// Outside the central zone, light pressure at the edge of the screen leads the
// sightline. Refer to the neutral centre, never to the previous camera offset.
function lookAmount(v,dead){
  var n=clamp((Math.abs(v)-dead)/(1-dead),0,1);
  return (v<0?-1:1)*n*n*(2-n)
}
function cameraStep(dt){
  dt=clamp(dt,.001,.1);
  var c=lens,steady=stillView&&stillView.matches;
  if(viewZoom!==viewTarget){
    viewZoom+=(viewTarget-viewZoom)*(steady?1:1-Math.exp(-dt*16));
    if(Math.abs(viewTarget-viewZoom)<.001)viewZoom=viewTarget;
    setZoom()
  }
  var stepX=P.x-c.px,stepY=P.y-c.py;
  c.px=P.x;c.py=P.y;
  if(Math.abs(stepX)+Math.abs(stepY)>2.8){
    c.x=c.y=c.dx=c.dy=c.lagX=c.lagY=stepX=stepY=0;
  }
  // Integrate a position follower for a target moving over the frame. Separate
  // lag from lead, so a turn or stop cannot push the character off screen.
  var follow=fightFocused()?72:36,damp=Math.exp(-dt*follow),weight=(1-damp)/(dt*follow);
  c.lagX=steady?0:c.lagX*damp-stepX*weight;
  c.lagY=steady?0:c.lagY*damp-stepY*weight;
  var tx=0,ty=0,aim=fightFocused(),f=FOCUS,look=c.look;
  if(!G.over&&!P.sleep&&!PANEL){
    // A short right click inspects the tile the user actually pressed.
    if(aim&&hand.aim&&!f.toggle&&!hand.aim.used&&!hand.aim.drag&&performance.now()-hand.aim.t<238)aim=false;
    if(look||aim){
      var pointer=look?look.p:!f.touch&&f.pointer;
      var gain=look?1:steady?.42:weapon().rngd?1:.83;
      if(pointer){
        var x=(pointer[0]-CW*.5)/(CW*.5),y=(pointer[1]+.86*VPM*Z-cameraHorizon())/(CH*.5);
        var dead=look?.06:.23;
        tx=lookAmount(x,dead)*gain*Math.min(CW*(look?.235:.16),HW*(look?8:5.7));
        ty=lookAmount(y,dead)*gain*Math.min(CH*(look?.205:.14),HH*(look?10:6.5))
      }else if(f.touch&&f.touch.aim&&!f.touch.cancel){
        var a=f.angle,dist=gain*(weapon().rngd?2.45:1.4);
        tx=(Math.cos(a)-Math.sin(a))*HW*dist;ty=(Math.cos(a)+Math.sin(a))*HH*dist
      }
    }else if(!steady&&P.mv>.08&&!P.act){
      var duration=P.sprinting?.206:P.running?.172:.112;
      // Actual ground velocity keeps the view stable against a wall.
      tx=clamp((stepX-stepY)/dt,-10,10)*HW*duration;
      ty=clamp((stepX+stepY)/dt,-10,10)*HH*duration;
    }
  }
  var spot=hideObject();
  if(spot){
    tx=((spot.x+.5-P.x)-(spot.y+.5-P.y))*HW;
    ty=((spot.x+.5-P.x)+(spot.y+.5-P.y))*HH
  }
  // Critically damped screen-space offset in CSS pixels. No overshoot when
  // releasing aim, turning in place or changing zoom with the wheel.
  var w=look?21:aim?16:18,d=Math.exp(-w*dt);
  var ex=c.x-tx,ey=c.y-ty,ax=c.dx+w*ex,ay=c.dy+w*ey;
  c.x=tx+(ex+ax*dt)*d;c.y=ty+(ey+ay*dt)*d;
  c.dx=(c.dx-ax*w*dt)*d;c.dy=(c.dy-ay*w*dt)*d;
  if(tx===0&&ty===0&&Math.abs(c.x)+Math.abs(c.y)<.02&&Math.abs(c.dx)+Math.abs(c.dy)<1)c.x=c.y=c.dx=c.dy=0;
  var lx=clamp(c.x,-CW*.24,CW*.24)/HW,ly=clamp(c.y,-CH*.205,CH*.205)/HH;
  CAMX=P.x+c.lagX+(lx+ly)*.5;CAMY=P.y+c.lagY+(ly-lx)*.5;
  var amplitude=steady?0:Math.min(1.8,SHK)*Math.min(3.7,Z*1.42);
  OX=CW*.5-(CAMX-CAMY)*HW+amplitude*(.7*Math.sin(TM*44)+.3*Math.sin(TM*71));
  OY=cameraHorizon()-(CAMX+CAMY)*HH+amplitude*(.68*Math.cos(TM*38)+.32*Math.cos(TM*62))
}
function canChangeView(){return G&&STATE==="play"&&!PANEL&&!G.over&&!P.sleep}
function changeView(offset){
  if(!canChangeView())return;
  var level=clamp(viewLevel+offset,0,ZL.length-1);
  if(level===viewLevel)return;
  OPT.lens=viewLevel=level;OPT.zoom=level<2?0:level===2?1:2;
  viewTarget=ZL[level];
  hand.hover=null;
  if(!lens.pinch)saveOpt()
}
function viewBind(){
  var c=lens;
  cv.addEventListener("wheel",function(e){
    if(!canChangeView()||e.ctrlKey||e.metaKey||!e.deltaY)return;
    if(fpActive()){e.preventDefault();fpPitch=clamp(fpPitch-e.deltaY*.0008,-.33,.25);return}
    e.preventDefault();
    var t=performance.now();if(t-viewStamp>175||viewWheel*e.deltaY<0)viewWheel=0;
    viewStamp=t;viewWheel+=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?100:1);
    if(Math.abs(viewWheel)>=60){changeView(viewWheel<0?1:-1);viewWheel=0}
  },{passive:false});
  function distance(){
    var points=c.fingers.values(),a=points.next().value,b=points.next().value;
    return Math.max(22,hyp(a[0]-b[0],a[1]-b[1]))
  }
  function consume(e){e.preventDefault();e.stopImmediatePropagation()}
  cv.addEventListener("auxclick",function(e){if(e.button===1)e.preventDefault()});
  cv.addEventListener("pointerdown",function(e){
    if(!canChangeView())return;
    if(e.pointerType==="mouse"){
      if(e.button!==1)return;
      consume(e);c.look={id:e.pointerId,p:cvPos(e)};hand.hover=null;cv.style.cursor="move"
    }else if(e.pointerType==="touch"&&!hordeAiming()){
      c.fingers.set(e.pointerId,cvPos(e));
      if(c.fingers.size<2)return;
      consume(e);
      if(!c.pinch){
        c.pinch={dist:distance(),level:viewLevel};
        hand.touch=hand.hover=null;JS.on=false;IN.jx=IN.jy=0;
        walkTarget=null
      }
    }else return;
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
  },true);
  cv.addEventListener("pointermove",function(e){
    if(c.look&&e.pointerId===c.look.id){
      if(!(e.buttons&4))return release(e);
      consume(e);c.look.p=cvPos(e);return
    }
    if(!c.fingers.has(e.pointerId))return;
    c.fingers.set(e.pointerId,cvPos(e));
    if(!c.pinch)return;
    consume(e);
    if(c.fingers.size!==2)return;
    var step=c.pinch.level+Math.log(distance()/c.pinch.dist)/.162;
    if(Math.abs(step-viewLevel)>.66)changeView(Math.round(step)-viewLevel)
  },true);
  function release(e){
    if(c.look&&c.look.id===e.pointerId){
      c.look=null;cv.style.cursor="";consume(e);return
    }
    if(!c.fingers.delete(e.pointerId)||!c.pinch)return;
    consume(e);
    if(!c.fingers.size)cameraCancel()
  }
  ["pointerup","pointercancel","lostpointercapture"].forEach(function(type){cv.addEventListener(type,release,true)})
}
/* Draw the route's cast shadows on the floor. The cutaway wall must never hide the avatar. */
function weatherFloor(x0,y0,x1,y1){
  if(!G)return;
  if(inCave()){
    dayCast.power=0;
    grottoSteps(true);
    return
  }
  var rain=wxK()==="rain";
  sunCast(x0,y0,x1,y1);
  grottoSteps(false);
  if(!rain||OPT.low)return;
  rainStones(x0,y0,x1,y1);
  for(var i=0;i<66;i++){
    var tick=TM*1.55+i*.3973,r=tick%1,epoch=tick|0;
    var wx=P.x+(hash2(i,epoch)-.5)*20,wy=P.y+(hash2(epoch,i)-.5)*20;
    if(!inb(wx|0,wy|0))continue;
    var u=I(wx|0,wy|0);if(st[u]||bid[u]>=0)continue;
    var px=sx(wx,wy),py=sy(wx,wy);
    cx.lineWidth=.78;cx.strokeStyle="rgba(193,230,249,"+((1-r)*.54)+")";
    cx.beginPath();cx.ellipse(px,py,(1+3*r)*Z,(1+3*r)*Z*.5,0,0,Math.PI*2);cx.stroke()
  }
}
function viewEdges(nk){visionVignette(nk)}

/* 텃밭 · 성장, 수분, 결실은 게임 내 절대 시각으로 계산한다. */
var growKinds={barley:{h:20,n:6},lentil:{h:34,n:4}},growCell=-1,growNext=0,growWorld=null;
function growReserved(k){return !!(G&&G.ev.grow&&G.ev.grow[k])}
function growWet(){return wxK()==="rain"}
function growGoal(k,id){return growKinds[id].h*(fl[k]===FIELD?48:60)}
function growEnough(k,c){return c.water>=Math.min(DAYMIN,growGoal(k,c.id)-c.done)}
function growHours(m){return Math.ceil(Math.max(0,m)/60)+"시간"}
function growYield(k,c){return growKinds[c.id].n+(talent("fora",1)?1:0)+(fl[k]===FIELD?1:0)+(skill("fora")>=3?1:0)-(c.harm?1:0)+(skyId()==="sBloom"?2:0)}
function growState(c){return c.dead?"시듦":c.ripe?"수확 가능":c.water<=0?"물 필요":"자라는 중"}
function growTick(dt,gm){
  var beds=G.ev.grow;
  if(!beds)return;
  if(growWorld!==G){growWorld=G;growNext=0}
  if(G.T<growNext)return;
  growNext=G.T+2;
  var harvest=0,wilt=0,damage=0;
  for(var key in beds){
    var k=+key,c=beds[k],goal=growGoal(k,c.id);
    if(fl[k]===FIELD)FG[k+"b"]=G.T+3*DAYMIN;
    if(c.dead)continue;
    var elapsed=Math.max(0,G.T-c.last),wet=Math.min(c.water,elapsed),rain=growWet();
    if(rain){wet=elapsed;c.water=DAYMIN}
    else c.water-=wet;
    if(!c.ripe){
      var needed=goal-c.done;
      c.done=Math.min(goal,c.done+wet);
      if(c.done>=goal){c.ripe=c.last+needed;harvest++}
      else{
        c.dry=rain?0:(c.dry||0)+elapsed-wet;
        if(c.dry>=DAYMIN*2){c.dead=true;wilt++}
      }
    }
    c.last=G.T;
    if(c.ripe&&G.T-c.ripe>=DAYMIN*3){c.dead=true;wilt++}
  }
  // A passing pack tramples a plot once. Even a damaged crop gives seed for the next sowing.
  for(var i=0;i<EN.length;i++){
    var e=EN[i],p=beds[I(e.x|0,e.y|0)];
    if(p&&!e.dead&&!p.dead&&!p.harm){p.harm=true;damage++}
  }
  if(P.sleep)return;
  if(harvest)toast("텃밭 "+harvest+"칸에 작물이 익었어요. 사흘 안에 거두세요.","good");
  if(wilt)toast("텃밭 "+wilt+"칸이 시들었어요.","bad");
  if(damage)toast("무리가 작물을 밟았어요. 수확량이 조금 줄어요.","bad");
}
function growReach(k){
  var x=k%MW,y=k/MW|0;
  return k>=0&&k<NT&&Math.max(Math.abs(x-(P.x|0)),Math.abs(y-(P.y|0)))<=1&&
    hyp(x+.5-P.x,y+.5-P.y)<=1.95&&los(P.x,P.y,x+.5,y+.5);
}
function growWhy(k){
  if(codexReserved(k))return "통로와 증언이 놓인 자리는 비워 두세요.";
  if(!growReach(k))return "가까운 칸을 선택하세요.";
  if(growReserved(k))return "";
  if(bid[k]>=0||fl[k]!==FIELD&&fl[k]!==GRASS&&fl[k]!==DIRT)return "집 밖의 풀밭이나 흙길, 보리밭에서 심을 수 있어요.";
  if(oid[k]>=0||st[k]||typeof districtReserved==="function"&&districtReserved(k))return "시설이나 나무가 없는 빈 땅을 선택하세요.";
  return "";
}
function growContext(C){
  var beds=G.ev.grow;
  if(!beds)return;
  var nearest=-1,best=Infinity;
  for(var v=-1;v<=1;v++)for(var u=-1;u<=1;u++){
    var k=I((P.x|0)+u,(P.y|0)+v);
    if(!beds[k]||!growReach(k))continue;
    var d=hyp(k%MW+.5-P.x,(k/MW|0)+.5-P.y);
    if(d<best){best=d;nearest=k}
  }
  if(nearest>=0){
    var c=beds[nearest];
    C.push({sc:best+.13,a:[{cell:nearest,lb:IT[c.id].n+" · "+growState(c),ic:"🌱",fn:function(){growOpen(nearest)}}]});
  }
}
function growJob(action){
  var k=growCell,c=growReserved(k)?G.ev.grow[k]:null,plant=action==="barley"||action==="lentil";
  function valid(){
    if(!growReach(k)||growWhy(k))return false;
    if(plant)return !growReserved(k)&&cnt(action)>0;
    if(!c||!growReserved(k)||G.ev.grow[k]!==c)return false;
    return action==="clear"?c.dead:action==="pick"?c.ripe&&!c.dead:
      action==="water"&&!c.dead&&!c.ripe&&!growEnough(k,c)&&have("water")>0&&!growWet();
  }
  if(P.sleep||P.grabT>0||P.act||!valid())return toast("작업할 땅과 재료를 확인해 주세요.");
  closePanel();walkTarget=null;
  var label=plant?"씨 뿌리는 중":action==="pick"?"수확하는 중":action==="water"?"물 주는 중":"밭 정리 중";
  startAct(label,plant?2.2:1.2,function(){
    if(!valid())return toast("작업 조건이 바뀌었어요.");
    if(plant){
      var beds=G.ev.grow||(G.ev.grow={});
      take(action,1);
      beds[k]={id:action,done:0,last:G.T,water:growWet()?DAYMIN:0,dry:0};
      if(fl[k]===FIELD)FG[k+"b"]=G.T+3*DAYMIN;
      toast(IT[action].n+" 심기 완료. "+(growWet()?"빗물이 땅을 적셔요.":"텃밭에서 물을 주세요."),"good");
    }else if(action==="water"){
      useUp("water",1);c.water+=DAYMIN;c.last=G.T;c.dry=0;sfx("drink");toast("하루치 물을 줬어요.","good");
    }else{
      if(action==="pick"){
        var n=growYield(k,c);give(c.id,n);addXP("fora",3);
        toast(IT[c.id].n+" ×"+n+" 수확","good");
      }else toast("시든 작물을 치웠어요.");
      delete G.ev.grow[k];if(fl[k]===FIELD)FG[k+"b"]=G.T+3*DAYMIN;
    }
    CTT=0;saveGame();
  },{nz:plant?4:2,snd:"rustle",si:.85});
}
function growOpen(at){
  if(inCave())return toast("지하에는 햇빛이 들지 않아요.");
  if(!P||!G||G.over||P.sleep)return;
  growTick(0,0);
  var x=P.x|0,y=P.y|0,grid="",best=-Infinity,pick=I(x,y);
  var cells=[];
  for(var j=-1;j<8;j++){
    var u=j<0?0:D8[j][0],v=j<0?0:D8[j][1];
    if(!inb(x+u,y+v))continue;
    var key=I(x+u,y+v),bed=growReserved(key)&&G.ev.grow[key],ok=!growWhy(key);
    var score=(ok?8:0)+(bed?5:0)+(u*Math.cos(P.fa)+v*Math.sin(P.fa))/(hyp(u,v)||1);
    if(score>best){best=score;pick=key}
    cells.push({k:key,ok:ok,c:bed,u:u,v:v});
  }
  var k=growCell=cells.some(function(q){return q.k===at})?at:pick;
  cells.forEach(function(q){
    var l=50+(q.u-q.v)*16,t=53+(q.u+q.v)*13;
    var state=q.c?growState(q.c):q.ok?"심기 가능":"심기 불가";
    grid+='<button data-a="growCell" data-k="'+q.k+'" aria-label="'+state+' '+q.k%MW+', '+(q.k/MW|0)+'" class="grow-cell '+(q.c?"bed":q.ok?"free":"locked")+(q.k===k?" sel":"")+'" style="left:'+l+'%;top:'+t+'%">'+(q.c?(q.c.dead?"×":q.c.ripe?"◆":q.c.water?"●":"◇"):q.ok?"＋":"×")+'</button>';
  });
  var c=growReserved(k)&&G.ev.grow[k],why=growWhy(k),info="",soil=fl[k]===FIELD?"보리밭":fl[k]===GRASS?"풀밭":fl[k]===DIRT?"흙길":"주변 땅";
  function button(act,label,off){
    return '<button class="bt'+(off?'':' p')+'" data-a="growDo" data-i="'+act+'"'+(off?' disabled':'')+'>'+label+'</button>';
  }
  if(c){
    var goal=growGoal(k,c.id),progress=Math.floor(c.done/goal*100);
    info='<b>'+itemArt(c.id)+IT[c.id].n+' · '+growState(c)+'</b><div class="grow-meter"><i style="width:'+progress+'%"></i></div>';
    if(why)info+='<p>'+why+'</p>';
    else if(c.dead)info+='<p>시든 작물을 치우면 다시 심을 수 있어요.</p>'+button("clear","밭 정리");
    else if(c.ripe)info+='<p>'+growHours(c.ripe+3*DAYMIN-G.T)+' 안에 거두세요.</p>'+button("pick","수확하기 ×"+growYield(k,c));
    else{
      var supply=nearWater()?"물가":("보유 물 "+have("water")+"회");
      info+='<p>성장 '+progress+'% · '+growHours(goal-c.done)+' 더 자라야 해요.</p><p>'+(c.water>0?"남은 수분 "+growHours(c.water):growHours(2*DAYMIN-c.dry)+" 뒤 시들어요.")+' · '+supply+'</p>';
      info+=button("water",growWet()?"빗물이 채워져요":growEnough(k,c)?"수분 충분":"물 주기 · 1회",growWet()||growEnough(k,c)||!have("water"));
    }
    if(c.harm&&!c.dead)info+='<p>무리가 밟아서 수확량이 1개 줄었어요.</p>';
  }else{
    info='<b>'+soil+' · 씨앗 선택</b><p>'+(why||"곡식 1개를 심어요. 물 한 번에 하루 동안 자라고, 비가 오면 자동으로 채워져요.")+'</p>';
    ["barley","lentil"].forEach(function(id){
      info+=button(id,itemArt(id)+IT[id].n+' '+cnt(id)+'/1 · '+growHours(growGoal(k,id)),!!why||!cnt(id));
    });
    info+='<p>'+(fl[k]===FIELD&&!why?"보리밭에서는 20% 빨리 자라고 1개 더 거둬요.":"보리는 밭에서, 렌즈콩은 곡물 창고에서 구해요.")+'</p>';
  }
  var tally=Object.keys(G.ev.grow||{}),ripe=0,dry=0;
  tally.forEach(function(key){
    var bed=G.ev.grow[key];
    if(!bed.dead){if(bed.ripe)ripe++;else if(bed.water<=0)dry++}
  });
  var status=tally.length?"전체 "+tally.length+"칸 · 물 필요 "+dry+" · 수확 "+ripe:"주변 칸을 선택하세요";
  layer("grow",'<div class="win grow-win"><div class="wh"><b>텃밭</b><small>'+status+'</small><button class="x" aria-label="닫기" data-a="close">'+ico("close")+'</button></div><div class="grow-body"><div class="grow-left"><div class="grow-grid"><canvas id="growScene" width="800" height="492"></canvas>'+grid+'</div><small>＋ 심기　◇ 물 필요　◆ 수확</small></div><div class="grow-info svscroll">'+info+'</div></div></div>');
  var scene=$s("growScene");
  if(scene&&cv){
    var pen=scene.getContext("2d"),scale=128/HW;
    pen.drawImage(cv,400-sx(x+.5,y+.5)*scale,261-sy(x+.5,y+.5)*scale,CW*scale,CH*scale);
  }
}
function growAct(a,i,k){
  if(a==="grow"){growOpen();return true}
  if(PANEL!=="grow")return false;
  if(a==="growCell"){growOpen(+k);return true}
  if(a==="growDo"){growJob(i);return true}
  return false;
}
function growDraw(){
  if(!G.ev.grow)return;
  cx.save();
  for(var key in G.ev.grow){
    var k=+key,x=k%MW+.5,y=(k/MW|0)+.5,px=sx(x,y),py=sy(x,y);
    if(!seen[k]||px<-HW||px>CW+HW||py<-HH||py>CH+3*HH)continue;
    var c=G.ev.grow[k],progress=c.done/growGoal(k,c.id);
    cx.globalAlpha=tf(k);cx.fillStyle=c.water&&!c.dead?"#543a2a":"#855c39";
    cx.beginPath();cx.moveTo(px-HW*.97,py);cx.lineTo(px,py-HH*.97);cx.lineTo(px+HW*.97,py);cx.lineTo(px,py+HH*.97);cx.fill();
    cx.lineWidth=Z*1.3;
    for(var row=-1;row<=1;row++){
      cx.strokeStyle="#352318a8";cx.beginPath();
      cx.moveTo(px+HW*(-.33-row*.27),py+HH*(-.33+row*.27));
      cx.lineTo(px+HW*(.33-row*.27),py+HH*(.33+row*.27));cx.stroke();
      for(var col=-1;col<=1;col++){
        var X=px+(col-row)*HW*.27,Y=py+(row+col)*HH*.27;
        if(!c.done&&!c.dead){circ(X,Y,1.5*Z,"#dfb069");continue}
        var h=(c.dead?3:3+progress*13)*Z,lean=Math.sin(TM*1.7+col+row)*Z*progress;
        cx.strokeStyle=c.dead?"#ad7d50":c.ripe?"#d9b94c":"#9fc069";
        cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X+lean,Y-h);cx.moveTo(X,Y-h*.25);cx.lineTo(X+3*Z,Y-h*.67);cx.stroke();
        if(c.ripe&&!c.dead)circ(X+lean,Y-h,2*Z,c.id==="barley"?"#ffdb72":"#d78b45");
      }
    }
  }
  cx.restore();
}

/* 옷의 습기와 체온은 게임 속 시간에 따라 서서히 변한다. */
function climateState(){
  var c=G.ev.climate,n=G.ev.survivor&&G.ev.survivor.deaths||0;
  if(!c||c.life!==n)c=G.ev.climate={wet:0,warm:82,life:n};
  return c;
}
function climateSite(){
  var house=BL[bid[I(P.x|0,P.y|0)]],shelter=!!(house&&!house.burnt),fire=false;
  for(var i=0;i<OB.length;i++){
    var o=OB[i];
    if(o.t==="campfire"&&o.fuel>0&&hyp(o.x+.5-P.x,o.y+.5-P.y)<3.6&&los(P.x,P.y,o.x+.5,o.y+.5)){
      fire=true;break;
    }
  }
  var scene=streetActive();
  if(scene&&scene.id==="embers"&&!scene.covered&&hyp(scene.point.x-P.x,scene.point.y-P.y)<3.6&&
     los(P.x,P.y,scene.point.x,scene.point.y))fire=true;
  var wx=wxK(),coat=P.eq.body&&IT[P.eq.body.id];
  return {fire:fire,in:shelter,wx:wx,rain:!shelter&&wx==="rain",fog:!shelter&&wx==="fog",
    night:nightK(),coat:coat,shield:coat&&coat.rain||0};
}
function climateLoad(){
  var c=climateState(),cold=clamp((50-c.warm)/40,0,1),soaked=clamp((c.wet-65)/35,0,1);
  return (.84*cold+.16*soaked)*(challenge()==="story"?.65:1);
}
function climateRest(){return 1-.4*climateLoad()}
function climateStep(){
  // Rain already masks movement. Once it clears, soggy footfalls carry a little farther.
  var sound=1-(P.eq.body&&IT[P.eq.body.id].qt||0);
  if(P.sneak||wxK()==="rain")return sound;
  return sound*(1+clamp((climateState().wet-55)/45,0,1)*(P.running?.15:.09));
}
function climateTick(dt,gm){
  var c=climateState(),s=climateSite(),sleep=!!P.sleep;
  var dry=s.fire?(s.rain?.88:1.65):s.in?.55:s.fog?.13:.4-.26*s.night;
  if(!s.coat&&(s.in||s.fire))dry*=1.25;
  var change=s.rain&&!s.fire?.39*(1-s.shield):-dry*(sleep?1.5:1);
  var front=skyId();
  if(front==="sRain"&&change>0)change*=1.7;
  c.wet=clamp(c.wet+change*gm,0,100);
  var target=s.fire?96:s.in?84+(sleep?10:0):88-40*s.night-(s.fog?5:s.rain?8:0);
  if(front==="sFrost"&&!s.in&&!s.fire)target=29-15*s.night;
  if(!s.fire)target-=c.wet*(.39-.28*s.shield);
  target=clamp(target+(s.coat&&s.coat.warm||0)+(P.running&&!sleep?8:0),8,100);
  var rate=c.warm>target?(s.rain||c.wet>45?.22:.105):s.fire?1.36:s.in?.49:.35;
  if(front==="sFrost"&&target<c.warm)rate=Math.max(rate,.34);
  c.warm+=clamp(target-c.warm,-gm*rate,gm*rate);
  if(!sleep)P.ene=Math.max(0,P.ene-gm*(100/1900)*(P.running?1.4:1)*.46*climateLoad());
}
function climateMood(M){
  var c=climateState(),m=c.warm<42?["❄️","한기",c.warm<23?3:2]:c.wet>55?["💧","젖은 옷",1]:null;
  if(!m)return;
  for(var i=M.length-1;i>=0;i--)if(M[i][1]==="비"||M[i][1]==="안개"){M[i]=m;return}
  M.push(m);
}
function climateGauges(){
  var c=climateState();
  function gauge(name,n,tone){
    var v=Math.round(n);
    return '<span class="climate-gauge" style="--gauge:'+tone+'">'+name+' <strong>'+v+'%</strong><i><u style="width:'+v+'%"></u></i></span>';
  }
  return gauge("온기",c.warm,c.warm<42?"var(--bad)":"var(--ac)")+gauge("젖음",c.wet,"#94cce1");
}
function climateLabel(s){
  var sky=s.wx==="rain"?"비":s.wx==="fog"?"안개":s.night>.55?"맑은 밤":"맑음";
  return sky+" · "+(s.fire?"모닥불 곁":s.in?"실내":"야외")+" · "+(s.coat?s.coat.n:"흰 세마포");
}
function climateInfo(){
  return '<button class="climate-card" data-a="climate"><span class="climate-head">'+climateLabel(climateSite())+'<b>자세히  ›</b></span>'+climateGauges()+'</button>';
}
function clothingChoices(){
  var worn=P.eq.body,shown={};
  function row(id,it){
    var active=it===worn,action=active?"착용 중":it?(worn?"갈아입기":"입기"):"벗기";
    return '<button class="garment" data-a="changeClothes" data-k="'+id+'" aria-pressed="'+active+'"'+(active?' disabled':'')+'>'+
      itemArt(id)+'<span><b>'+(it?IT[id].n:"흰 세마포")+'</b><small>'+(it?gearEffect(it):'실내와 불 곁에서 25% 빨리 마름')+'</small></span><em>'+action+'</em></button>';
  }
  var list=row("linen",null);
  P.inv.forEach(function(it){
    if(IT[it.id].slot!=="body"||shown[it.id])return;
    shown[it.id]=true;
    list+=row(it.id,worn&&it.id===worn.id?worn:it);
  });
  return '<div class="garments">'+list+'</div>';
}
function climateOpen(){
  if(!G||!P||G.over||P.sleep)return;
  var c=climateState(),s=climateSite();
  var effect=Math.round(100*(1-climateRest())),fatigue=Math.round(46*climateLoad());
  var feeling=c.warm<42?"한기가 들어요":c.wet>55?"옷이 무거워요":c.warm>=70?"몸이 따뜻해요":"선선해요";
  var stealth=s.wx==="rain"?"빗소리로 발소리 범위가 35%, 적의 시야가 15% 줄어요.":
    s.wx==="fog"?"안개 속에서는 적의 시야가 35% 줄어요.":"밤에 등불을 켜면 멀리서도 눈에 띄어요.";
  if(s.wx!=="rain"&&c.wet>55)stealth+=" 젖은 채로 달리면 발소리가 더 멀리 퍼져요. 살금살금 걸으면 괜찮아요.";
  var hint=s.fire?"불 곁에서 금방 마르고 따뜻해져요. 밤에는 불빛이 멀리서도 보여요.":
    s.in?"지붕 아래에서는 옷이 저절로 말라요. 침상에서 자면 더 빨리 말라요.":
    s.rain?"오래 비를 맞으면 체온이 내려가요. 지붕 아래로 가거나 모닥불 곁에서 옷을 말려요.":
    "해가 지면 기온이 떨어져요. 모닥불이나 지붕 있는 집에서 몸을 녹일 수 있어요.";
  var controls='<button class="climate-choice" data-a="crt" data-k="a">옷 만들기</button><button class="climate-choice" data-a="bag">가방</button>';
  if(c.wet>30&&(s.in||s.fire))controls+='<button class="climate-choice" data-a="climateDry">옷 짜기 · 2초</button>';
  layer("climate",'<div class="win S climate-window"><div class="wh"><b>날씨와 옷차림</b><button class="climate-choice" data-a="char">건강 · 장비</button><button class="x" data-a="close" aria-label="닫기">'+ico("close")+'</button></div>'+
    '<div class="wb svscroll climate-sheet"><div class="climate-head">'+climateLabel(s)+'</div><h3>'+feeling+'</h3>'+
    '<div class="climate-bars">'+climateGauges()+'</div><strong>'+(effect?"지구력 회복 −"+effect+"% · 기력 소모 +"+fatigue+"%":"지구력 회복 정상")+'</strong>'+
    clothingChoices()+'<p>'+hint+'</p><p>'+stealth+'</p>'+
    '<div class="climate-buttons">'+controls+'</div></div></div>');
}
function climateAct(a,i,k){
  if(a==="climate"||a==="mood"&&["한기","젖은 옷","비","안개","어둠"].includes(k))climateOpen();
  else if(a==="changeClothes"){
    var it=k==="linen"?P.eq.body:P.inv.find(function(o){return o.id===k&&IT[k].slot==="body"});
    if(it){equipIt(it);climateOpen()}
  }else if(a==="climateDry"){
    if(P.act||P.sleep){toast("다른 행동이 끝나면 옷을 짤 수 있어요");return true}
    closePanel();
    startAct("옷을 짜는 중",2,function(){
      var c=climateState();c.wet=Math.min(c.wet,24);sfx("rustle");toast("옷에서 물기를 짜냈어요","good");
    },{snd:"rustle",si:.55});
  }else return false;
  return true;
}

/* 생존자의 몸 상태. 시간은 게임 속 분 단위이며 G.ev와 함께 저장된다. */
var medParts=["머리","몸통","왼팔","오른팔","왼다리","오른다리"];
function medWound(kind){
  var duration=kind==="골절"?1320:kind==="깊은 상처"?720:300;
  return {kind:kind,total:duration,left:duration,blood:duration===1320?0:duration===720?165:65,
          wrap:0,splint:false,dirt:0,infected:false};
}
function medState(){
  if(!G.ev.med){
    var w=[null,null,null,null,null,null],order=[2,3,1,4,5,0];
    for(var i=0;i<Math.min(6,P.bleed||0);i++)w[order[i]]=medWound("깊은 상처");
    G.ev.med={w:w,next:0};medSync(w);
  }
  return G.ev.med.w;
}
function medSync(w){P.bleed=0;for(var i=0;i<6;i++)if(w[i]&&w[i].blood>0)P.bleed++}
function medCount(){var w=medState(),n=0;for(var i=0;i<6;i++)if(w[i])n++;return n}
function medCure(){var w=medState();w.fill(null);medSync(w)}
function medHurt(e,dm,hold){
  var w=medState(),risk=(G.mode==="d7"?.29:.38)+(hold?.1:0)+(dm>14?.14:0);
  risk*=(challenge()==="story"?.66:challenge()==="hard"?1.2:1)*(P.eq.head?1-IT.helm.wd:1);
  if(G.ev.med.next>G.T||Math.random()>=risk){
    if(Math.random()<.25)say("윽!");
    return;
  }
  var i=[0,1,1,2,2,3,3,4,5][Math.floor(Math.random()*9)];
  if(w[i])return;
  var frac=i>=2&&(e.t==="brute"||dm>14)&&Math.random()<.42;
  var kind=frac?"골절":Math.random()<(hold||dm>12?.6:.29)?"깊은 상처":"긁힘";
  w[i]=medWound(kind);G.ev.med.next=G.T+18;medSync(w);
  say(frac?"뼈가 부러진 것 같아…":"피가 나…");
  toast(medParts[i]+" · "+kind+(frac?"  부목이 필요해요":"  출혈 표시를 눌러 치료해요"),"bad");
}
function medPriority(w){
  return w?(w.blood>0?90:w.infected?60:w.wrap<0?45:w.kind==="골절"&&!w.splint?30:w.wrap===0?15:1)+w.left/1400:0;
}
function medWorst(w){
  var i=0;for(var j=1;j<6;j++)if(medPriority(w[j])>medPriority(w[i]))i=j;return i;
}
function medStatus(w){
  return !w?"양호":w.blood>0?"출혈":w.infected?"감염":w.wrap<0?"붕대 교체":w.kind==="골절"&&!w.splint?"골절":"회복 중";
}
function medMood(M){
  var w=medState(),b=w[medWorst(w)];if(!b)return;
  M.push([P.bleed?"🩸":"🩹",medStatus(b),P.bleed?Math.min(4,P.bleed+1):b.infected?3:medPriority(b)>=30?2:1]);
}
function medPenalty(w){
  if(!w)return 0;
  var bone=w.kind==="골절",base=bone?(w.splint?.055:.18):w.kind==="긁힘"?.045:.105;
  return (base*(w.wrap>0&&!bone?.45:1)+(w.infected?.045:0))*(.45+.55*w.left/w.total);
}
function medMove(){
  var w=medState();return Math.max(.74,1-medPenalty(w[4])-medPenalty(w[5])-medPenalty(w[1])*.6);
}
function medSwing(){
  var w=medState();return Math.min(1.32,1+medPenalty(w[2])+medPenalty(w[3])+medPenalty(w[0])*.75);
}
function medTick(dts,gm){
  var w=medState(),blood=0,medic=profession("medic");
  for(var i=0;i<6;i++){
    var b=w[i];if(!b)continue;
    var bone=b.kind==="골절";
    if(b.blood>0){
      blood+=(b.kind==="긁힘"?.15:.29)*Math.min(1,b.blood/Math.max(.01,gm));
      b.blood=Math.max(0,b.blood-gm);
      if(!b.blood)toast(medParts[i]+" · 피가 멎었어요");
    }
    if(b.wrap>0){
      b.wrap-=gm;
      if(b.wrap<=0){b.wrap=-1;toast(medParts[i]+" · 붕대를 갈아 주세요","bad")}
    }
    if(!bone){
      var dirt=b.wrap>0?-.34:b.wrap<0?.55:.27;
      b.dirt=clamp(b.dirt+gm*dirt*(dirt>0&&P.running?1.3:1),0,100);
      if(!b.infected&&b.dirt>=100){b.infected=true;toast(medParts[i]+" · 상처가 감염됐어요","bad")}
      if(b.infected&&b.dirt<=10){b.infected=false;toast(medParts[i]+" · 감염이 나았어요","good")}
    }
    var recovery=(P.sleep?1.8:P.running?.75:1)*(P.hun>35&&P.thi>35?1:.72)*(medic?1.25:1);
    b.left-=gm*recovery*(b.infected?.48:1)*(b.splint?2.1:b.wrap>0?1.7:1);
    if(b.left<=0){w[i]=null;toast(medParts[i]+" · 다 나았어요","good")}
  }
  medSync(w);
  if(blood>0){
    P.hp-=dts*Math.min(.56,blood)*(challenge()==="story"?.55:1);
    if(P.hp<=0){die("출혈");return true}
  }
  return false;
}
function medClean(b){b.infected=false;b.dirt=0}
function medWrap(b,time){
  b.blood=0;b.wrap=time;
  if(time>300)medClean(b);
}
function medUse(it,index){
  if(!it||P.inv.indexOf(it)<0)return;
  var w=medState(),id=it.id,d=IT[id],i=index==null?medWorst(w):index,b=w[i];
  if(index==null&&d.stop&&id!=="obandage"){
    var best=-1;
    for(var j=0;j<6;j++)if(w[j]&&w[j].kind!=="골절"&&w[j].wrap<=0&&medPriority(w[j])>best){
      i=j;best=medPriority(w[j]);
    }
    b=w[i];
  }
  if(index==null&&(id==="hyssop"||id==="balm")){
    var infected=w.findIndex(function(v){return v&&v.infected});
    if(infected!==-1){i=infected;b=w[i]}
  }
  var msg="";
  if(id==="obandage"){
    for(var n=0;n<6;n++)if(w[n]&&w[n].kind!=="골절"){medWrap(w[n],720);msg="모든 상처를 싸맸어요"}
  }else if(b&&b.kind!=="골절"&&d.stop&&b.wrap<=0){
    medWrap(b,id==="figcake"?210:265);msg=medParts[i]+"의 상처를 싸맸어요";
  }else if(b&&(id==="hyssop"||id==="balm")){
    medClean(b);b.left=Math.max(1,b.left-(id==="balm"?200:65));msg=medParts[i]+"의 회복을 도왔어요";
  }
  if(!msg&&P.hp>=100&&!(d.fe&&P.fear>0))return toast("지금은 쓸 필요가 없어요");
  take1(it);P.hp=Math.min(100,P.hp+(d.heal||0));if(d.fe)P.fear=Math.max(0,P.fear+d.fe);
  medSync(w);sfx("heal");G.T+=5;toast(d.ic+" "+d.n+" · "+(msg||"기운을 되찾았어요"),"good");
}
function medOptions(b){
  var opts=[],bone=b&&b.kind==="골절";
  function add(k,text,hint,t,ids){
    ids=ids||[k];
    opts.push({k:k,text:text,hint:hint,t:Math.round(t*(profession("medic")?.65:1)*10)/10,ids:ids,
      ok:ids.every(function(id){return cnt(id)>0})});
  }
  if(!b&&!medCount()&&P.hp<100){
    if(cnt("bandage"))add("bandage","붕대 쓰기","체력 +4",1.2);
    if(cnt("figcake"))add("figcake","반죽 붙이기","체력 +22",1.4);
    if(cnt("obandage"))add("obandage","기름 붕대 쓰기","체력 +18",1.8);
  }
  if(bone&&!b.splint)add("splint","부목 대기","움직임 개선 · 회복 촉진",2.6,["plank","cloth"]);
  if(b&&!bone&&b.wrap<=0){
    add("bandage",b.wrap<0?"붕대 갈기":"붕대 감기","지혈 · 체력 +4",1.15);
    if(cnt("figcake"))add("figcake","반죽 붙이기","지혈 · 체력 +22",1.35);
    if(!cnt("bandage")&&cnt("cloth"))add("cloth","베로 싸매기","간이 붕대 · 지혈",1.65);
    if(b.blood&&!cnt("bandage")&&!cnt("cloth"))add("pressure","눌러서 지혈","출혈만 멈춰요",3.6,[]);
  }
  if(b&&!bone&&(b.wrap<=0||b.infected)&& (cnt("obandage")||b.infected||P.bleed>1))
    add("obandage","기름 붕대 감기","모든 상처 지혈 · 감염 해소",1.8);
  if((b&&!bone&&(b.infected||b.dirt>=30))||cnt("hyssop")&&(b||P.hp<100||P.fear>0))
    add("hyssop","우슬초 쓰기",b?"감염 해소 · 체력 +8":"두려움 −15 · 체력 +8",1.2);
  if(cnt("balm")&&(b||P.hp<100||P.fear>0))add("balm","유향 쓰기",b?"감염 해소 · 체력 +35":"두려움 −10 · 체력 +35",1.5);
  return opts.sort(function(a,b){return Number(b.ok)-Number(a.ok)});
}
function medCare(i,k){
  if(P.act||P.sleep)return toast("다른 행동이 끝나면 돌볼 수 있어요");
  var b=medState()[i],find=function(){return medOptions(b).find(function(o){return o.k===k&&o.ok})},o=find();
  if(!o)return;
  closePanel();
  startAct(medParts[i]+" · "+o.text,o.t,function(){
    if(medState()[i]!==b||!find())return toast("상태나 재료가 달라져서 치료를 멈췄어요");
    if(k==="splint"||k==="cloth"||k==="pressure"){
      o.ids.forEach(function(id){take(id,1)});
      if(k==="splint")b.splint=true;else medWrap(b,k==="pressure"?0:100);
      medSync(medState());sfx("heal");toast(medParts[i]+(b.splint?"에 부목을 댔어요":"의 피가 멎었어요"),"good");
    }else medUse(P.inv.find(function(it){return it.id===k}),i);
  },{snd:"rustle",si:.5});
}
/* 앞에서 바라본 몸. 화면 오른쪽이 캐릭터의 왼쪽이다. */
function medFigure(w,i){
  var silhouette=[
    "M150 16C164 16 166 26 165 36Q168 36 165 44L162 46Q159 57 150 57Q141 57 138 46L135 44Q132 36 135 36C134 26 136 16 150 16Z",
    "M142 57Q150 62 158 57L159 62L176 68Q183 83 177 100L171 124L176 151L164 158L150 169L136 158L124 151L129 124L123 100Q117 83 124 68L141 62Z",
    "M180 70Q193 72 194 87L197 114Q202 120 202 129L205 156L211 167L210 181Q202 185 201 173L198 166V175Q193 177 194 159L184 129L182 113L179 104Q187 85 180 70Z",
    null,
    "M153 171L165 161L176 155Q181 174 175 197L172 221Q176 234 172 251L167 281L168 291L178 303Q178 309 160 306L156 301V281L153 245L155 222L152 194Z",
    null
  ];
  var labels=[[0,20],[1,28],[1,48],[0,48],[1,76],[0,76]],lines=[
    "M84 65H111L135 41","M216 91H172","M216 156L201 141","M84 156L99 141","M216 246H192L171 225","M84 246H108L129 225"];
  var svg='<svg aria-hidden="true" viewBox="0 0 300 324" preserveAspectRatio="none">'+
    '<g class="med-grid"><circle cx="150" cy="158" r="98"/><circle cx="150" cy="158" r="132"/><path d="M150 5V319M4 158H296"/></g>';
  var keys="";
  for(var j=0;j<6;j++){
    var status=medStatus(w[j]),tone=w[j]?(w[j].blood||w[j].infected?"hurt":status==="회복 중"?"care":"warn"):"fine";
    svg+='<g class="med-'+tone+(j===i?" med-on":"")+'"><path class="med-line" d="'+lines[j]+'"/>'+
      '<path data-a="medPart" data-i="'+j+'" class="med-area" d="'+(silhouette[j]||silhouette[j-1])+'"'+(silhouette[j]?'':' transform="translate(300 0) scale(-1 1)"')+'/></g>';
    keys+='<button data-a="medPart" data-i="'+j+'" aria-pressed="'+(i===j)+'" class="med-key med-'+tone+'" style="'+(labels[j][0]?"right":"left")+':1%;top:'+labels[j][1]+'%">'+medParts[j]+'<small>'+status+'</small></button>';
  }
  return '<div class="med-figure">'+svg+'<path pointer-events="none" class="med-shadow" d="M150 65L150 112M134 85L149 90L166 85M130 134Q150 140 170 134M139 37H145M155 37H161M155 223H170M130 223H145M103 119L115 117M197 119L185 117"/></svg>'+keys+'</div>';
}
function medButton(){
  var n=medCount();
  return '<button class="med-link" data-a="med"><span>부위별 치료</span><strong>'+(P.bleed?"출혈 "+P.bleed+"곳":n?"부상 "+n+"곳":"양호")+'  ›</strong></button>';
}
function medOpen(index){
  if(!G||!P||G.over||P.sleep)return;
  var w=medState(),n=medCount(),i=index==null?(n?medWorst(w):1):index,b=w[i];
  var movement=Math.round(100*(1-medMove())),swing=Math.round(100*(medSwing()-1));
  var impact=[movement?"이동 속도 −"+movement+"%":"",swing?"공격 간격 +"+swing+"%":""].filter(Boolean).join("  ·  ");
  var detail='<div class="med-heading"><b>'+medParts[i]+'</b><span>'+(b?b.kind:"양호")+'</span></div>';
  if(b){
    var progress=Math.floor(100*(1-b.left/b.total));
    var tags=b.kind==="골절"?(b.splint?"부목 고정":"부목 필요"):
      (b.blood?"출혈 중":b.wrap<0?"오염된 붕대":b.wrap>0?"깨끗한 붕대 · "+Math.ceil(b.wrap)+"분 남음":"지혈됨");
    if(b.infected)tags+="  /  감염";else if(b.dirt>20)tags+="  /  오염 "+Math.floor(b.dirt)+"%";
    detail+='<div class="med-progress"><span>'+tags+'</span><strong>회복 '+progress+'%</strong></div><div class="med-meter"><i style="width:'+progress+'%"></i></div>';
  }
  var note=!b?(n?"표시된 상처를 선택해 치료하세요.":"식사와 물을 챙긴 뒤 침상에서 자면 체력이 빨리 차요."):
       b.kind==="골절"?(b.splint?"부목 덕분에 더 빨리 회복해요.":"판자와 베 조각으로 부목을 만들 수 있어요."):
       b.infected?"우슬초나 유향으로 감염을 없애세요. 깨끗한 붕대도 도움이 돼요.":
       b.wrap<0?"붕대를 갈지 않으면 상처가 감염될 수 있어요.":
       b.wrap>0?"잠을 자면 더 빨리 회복해요. 붕대가 더러워지면 갈아 주세요.":
       "겉옷을 찢어 얻은 베 조각으로 붕대를 만들 수 있어요.";
  var choices=b||!n?medOptions(b):[];
  var actions=choices.map(function(o){
    var resources=o.ids.map(function(id){return IT[id].n+" ×"+cnt(id)}).join("  /  ")||"재료 없이 가능";
    return '<button class="med-action" data-a="medCare" data-i="'+i+'" data-k="'+o.k+'" '+(o.ok?"":"disabled")+'>'+
      '<i>'+(o.ids.length?itemArt(o.ids[0]):ico("heart"))+'</i><span><b>'+o.text+'</b>  '+o.hint+'<small>'+resources+'</small></span><strong>'+(o.ok?o.t.toFixed(1)+"초":"부족")+'</strong></button>';
  }).join("");
  if(actions)detail+='<div class="med-options">'+actions+'</div>';
  detail+='<p>'+note+'</p>';
  if(b&&!choices.length||!n)detail+='<button class="med-link" data-a="bag">가방 열기 <span>›</span></button>';
  layer("med",'<div class="win C med-window"><div class="wh"><b>상처 돌보기</b><button class="med-back" data-a="char">건강 · 장비</button><button class="x" data-a="close" aria-label="닫기">'+ico("close")+'</button></div>'+
    '<div class="med-summary"><strong>체력 '+Math.round(P.hp)+' / 100</strong><span>'+(impact||"움직임 양호")+'</span></div>'+
    '<div class="med-layout"><div class="med-body">'+medFigure(w,i)+'</div><div class="svscroll med-info">'+detail+'</div></div></div>');
}
function medAct(a,i,k){
  if(a==="med"||a==="mood"&&["출혈","골절","감염","붕대 교체","회복 중","다침"].includes(k))medOpen();
  else if(a==="medPart")medOpen(+i);
  else if(a==="medCare")medCare(+i,k);
  else return false;
  return true;
}

/* 검은 무리 · 서로의 반응, 들은 위치, 추격이 끊긴 뒤의 수색 */
var hordeFields=[],hordeBudget=0,hordeGlow=false,hordeWorld=null,hordeGlowT=0;
function hordeInvalidate(){
  PFT=0;
  for(var i=0;i<hordeFields.length;i++)hordeFields[i].until=-1;
}
// An investigation uses fixed coordinates. Never read the live player field
// while following a report or a sound. Share a bounded pool of local fields.
function hordeRoute(e){
  var tx=Math.floor(e.tx),ty=Math.floor(e.ty),x=e.x|0,y=e.y|0;
  if(!inb(tx,ty))return null;
  var dist=Math.max(Math.abs(tx-x),Math.abs(ty-y));
  if(dist>25&&e.gt>45&&TF[I(x,y)]>12)return stepField(TF,e.x,e.y,false);
  if(dist>48)return null;
  if(dist<=4&&e.stk<.08&&!solid(I(tx,ty))&&clearStrike(e.x,e.y,e.tx,e.ty))return null;
  var key=I(tx,ty),slot=null,oldest=Infinity;
  for(var j=0;j<hordeFields.length;j++){
    var f=hordeFields[j];
    if(f.key===key&&f.until>G.T&&f.span>=dist)return stepField(f.grid,e.x,e.y,false);
    if(f.until<oldest){slot=f;oldest=f.until}
  }
  if(hordeBudget>0)return null;
  hordeBudget=.075;
  if(!slot||oldest>G.T&&hordeFields.length<10){
    slot={grid:new Float32Array(NT)};hordeFields.push(slot);
  }
  var span=dist>25?49:26;
  slot.key=key;slot.span=span;slot.until=G.T+13;slot.grid.fill(1e9);
  dijk(slot.grid,[key],tx-span,ty-span,tx+span,ty+span,span*2+12);
  return stepField(slot.grid,e.x,e.y,false);
}
function hordeAnchor(x,y){
  var tx=Math.floor(x),ty=Math.floor(y);
  if(inb(tx,ty)&&ecost(I(tx,ty))>0)return [x,y];
  for(var r=1;r<=3;r++)for(var v=ty-r;v<=ty+r;v++)for(var u=tx-r;u<=tx+r;u++)
    if(inb(u,v)&&ecost(I(u,v))===1)return [u+.5,v+.5];
  return null;
}
function hordeGo(e,x,y,duration,probes){
  stealthForget(e);
  e.s="go";e.seen=0;e.aw=Math.min(.22,e.aw||0);e.tx=x;e.ty=y;e.gt=duration;e.hear=2.5;e.probes=probes;e.salience=0;e.lunge=0;
}
function hordeIdle(e){
  return !e.dead&&(e.s==="wander"||e.s==="look")&&!(e.scare>0||e.fall>0||e.stun>0||e.grab>0);
}
// A sighting can redirect a few nearby allies once. Those allies cannot
// instantly relay it farther or inherit the scout's certainty.
function hordeAlert(e){
  if(e.reportUntil>G.T)return;
  var mode=challenge(),late=G.ev.openCountry&&!inCave()&&chronicleRank(day())>=3;
  var radius=(mode==="story"?2.2:mode==="hard"?4.1:3)+nightK()*.45+(late?.4:0);
  var left=mode==="story"?1:mode==="hard"?3:late?2:1;
  var near=[];
  for(var i=0;i<EN.length;i++){
    var o=EN[i];
    if(o===e||o.peek||!hordeIdle(o)||o.raid||o.reportUntil>G.T)continue;
    var d=hyp(o.x-e.x,o.y-e.y);
    if(d<=radius&&stealthTrace(o.x,o.y,e.x,e.y,false))near.push({other:o,d:d})
  }
  near.sort(function(a,b){return a.d-b.d});
  for(i=0;i<near.length&&i<left;i++){
    o=near[i].other;
    hordeGo(o,e.tx,e.ty,3.2,0);
    o.reportUntil=G.T+GMS*6;o.hear=1.6;o.listen=.31;
    o.soundMark=o.soundSpan=1.9
  }
  if(e.t==="whisper")hordeShriek(e);
  e.reportUntil=G.T+GMS*4
}
function hordeLook(e){
  if(e.s==="chase")e.probes=0;
  stealthForget(e);
  e.s="look";e.scanT=e.lt=1.25+Math.random()*.35;
  e.scanA=e.fa||0;e.seen=e.hear=e.aw=e.lunge=0;
}
function hordeProbe(e){
  if(!(e.probes>0))return false;
  var a=e.scanA+(e.id%2?1:-1)*(.62+Math.random()*.77);
  for(var i=0;i<5;i++,a+=1.26){
    var d=2.1+Math.random()*1.9,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
    if(inb(x|0,y|0)&&ecost(I(x|0,y|0))===1&&clearStrike(e.x,e.y,x,y)){
      hordeGo(e,x,y,2.5,e.probes-1);e.hear=0;return true;
    }
  }
  return false;
}
// Nearby idle stragglers loosely trail a lower id. No circular leaders.
function hordeFollow(e){
  if(bid[I(e.x|0,e.y|0)]>=0)return;
  var best=null,near=4.7;
  for(var i=0;i<EN.length;i++){
    var f=EN[i];if(f.id>=e.id||f.dead||f.s!=="wander"||!(f.wx||f.wy))continue;
    var d=hyp(f.x-e.x,f.y-e.y);
    if(d>1.1&&d<near&&los(e.x,e.y,f.x,f.y)){best=f;near=d}
  }
  if(best){
    e.wx=best.x-e.x+best.wx*2;e.wy=best.y-e.y+best.wy*2;
    var n=hyp(e.wx,e.wy)||1;e.wx/=n;e.wy/=n;
  }
}
function hordeCover(){
  var x=P.x|0,y=P.y|0,k=I(x,y),c=1;
  if(st[k]===BUSH||fl[k]===FIELD)c=.67;
  else if(bid[k]>=0)c=.83;
  else for(var i=0;i<4;i++){
    var s=st[I(x+D8[i][0],y+D8[i][1])];
    if(s===TREE||s===THICK||s===WALL||s===TWALL){c=.84;break}
  }
  return (P.mv<.1?.91:1)*c;
}
function hordeLight(){
  if(nightK()<.32)return false;
  for(var i=0;i<OB.length;i++){
    var o=OB[i];
    if((o.t==="campfire"&&o.fuel>0||o.t==="menorah")&&hyp(o.x+.5-P.x,o.y+.5-P.y)<3.6&&los(o.x+.5,o.y+.5,P.x,P.y))return true;
  }
  return false;
}
// The sound of loose stones in the street redirects existing outdoor enemies.
// Pick a route between two streets near a pack, independent of the player's bearing.
function hordeDrift(){
  if(!EN.length)return;
  var start=Math.floor(Math.random()*EN.length),night=nightK()>.5;
  var max=challenge()==="story"?3:night?8:5;
  for(var i=0;i<EN.length;i++){
    var leader=EN[(start+i)%EN.length];
    if(!hordeIdle(leader)||bid[I(leader.x|0,leader.y|0)]>=0||hyp(leader.x-P.x,leader.y-P.y)<9)continue;
    var a=Math.random()*6.28;
    for(var j=0;j<12;j++,a+=.52){
      var d=(night?11:7)+Math.random()*5,x=(leader.x+Math.cos(a)*d)|0,y=(leader.y+Math.sin(a)*d)|0;
      if(!inb(x,y))continue;
      var k=I(x,y);
      if(bid[k]>=0||ecost(k)!==1||fl[k]!==ROAD&&fl[k]!==DIRT||hyp(x+.5-P.x,y+.5-P.y)<7)continue;
      var count=0;
      for(var l=0;l<EN.length&&count<max;l++){
        var e=EN[(start+i+l)%EN.length];
        if(!hordeIdle(e)||bid[I(e.x|0,e.y|0)]>=0||hyp(e.x-leader.x,e.y-leader.y)>7)continue;
        hordeGo(e,x+.5,y+.5,22,0);e.hear=0;count++;
      }
      if(count>1&&hyp(x+.5-P.x,y+.5-P.y)<16){
        sfxAt("crash",x+.5,y+.5,.85);
        if(!P.sleep)toast(dirName(x,y)+"에서 돌이 굴러요. 무리가 그쪽으로 움직여요.");
      }
      return;
    }
  }
}

/* 돌로 유인하기 · 물매와 같은 탄약을 사용 */
var hordeAim=false,hordeRock=null;
function hordeAiming(){return !!(hordeWorld===G&&hordeAim)}
function hordeReady(){
  if(hordeWorld===G)return;
  hordeWorld=G;hordeRock=null;hordeAim=false;hordeBudget=0;hordeGlowT=0;hordeGlow=false;hordeInvalidate();
}
function hordeDistract(){
  if(!P||!G||G.over||P.sleep||PANEL)return;
  hordeReady();
  if(hordeAim){hordeAim=false;return}
  if(hordeRock||P.act)return;
  if(!cnt("stone"))return toast("매끄러운 돌이 없어요. 강가 모래밭을 살펴보세요.");
  if(typeof fightReset==="function"){
    var pointer=FOCUS.pointer;
    fightReset();ATKH=false;FOCUS.pointer=pointer;
  }
  walkTarget=null;hordeAim=true;
  toast("돌을 던질 바닥을 선택하세요. 유인 버튼을 다시 누르면 취소해요.");
}
function hordeRange(){return profession("scout")?10:8}
function hordeLanding(px,py){
  var w=fpActive()?fpLanding(px,py):s2w(px,py),dx=w[0]-P.x,dy=w[1]-P.y,d=hyp(dx,dy);
  if(d<.85)return null;
  var r=Math.min(hordeRange(),d),x=P.x+dx*r/d,y=P.y+dy*r/d;
  var blocked=solidXY(Math.floor(x),Math.floor(y))||!clearStrike(P.x,P.y,x,y);
  return {x:x,y:y,r:r,blocked:blocked};
}
function hordeVolume(x,y){
  var tile=fl[I(x|0,y|0)];
  return tile===ROAD||tile===STONEF||tile===WOODF?14:11;
}
function hordeHeight(p){return (21*(1-p)+Math.sin(Math.PI*p)*46)*Z}
function hordeTap(px,py){
  if(!hordeAiming())return false;
  if(P.act||P.sleep||!cnt("stone")){hordeAim=false;return true}
  var end=hordeLanding(px,py);
  if(!end){hordeAim=false;return true}
  if(end.blocked){
    toast("앞이 막혀 있어요. 열린 길을 골라 주세요.");return true;
  }
  hordeAim=false;take("stone",1);P.fa=Math.atan2(end.y-P.y,end.x-P.x);
  hordeRock={x0:P.x,y0:P.y,x:end.x,y:end.y,duration:.21+.05*end.r,t:0};
  sfx("sling",.65);return true;
}
function hordeTick(dt,gm){
  hordeReady();hordeBudget-=dt;hordeGlowT-=dt;
  if(hordeGlowT<=0){hordeGlowT=.28;hordeGlow=hordeLight()}
  if(hordeAim&&(P.sleep||P.act||G.over||typeof fightFocused==="function"&&fightFocused()))hordeAim=false;
  var f=hordeRock;
  if(f&&(f.t+=dt)>=f.duration){
    stealthStone(f.x,f.y);sfxAt("tock",f.x,f.y,1.8);sfxAt("block",f.x,f.y,.7);
    FX.push({k:"ring",x:f.x,y:f.y,t:0,max:.72,c:"255,204,126",r:3.2});
    hordeRock=null;
  }
  if(G.ev.nextDrift==null)G.ev.nextDrift=G.T+85;
  if(G.T>=G.ev.nextDrift){
    G.ev.nextDrift=G.T+((nightK()>.5?95:165)+Math.random()*55)*(G.ev.openCountry?1-.08*chronicleRank(day()):1);
    hordeDrift();
  }
}
function drawHorde(){
  if(!P||!G||G.over||P.sleep||G!==hordeWorld)return;
  if(!hordeAim&&!hordeRock)return;
  cx.save();
  if(hordeAim){
    isoRing(P.x,P.y,hordeRange(),"rgba(255,205,108,.04)","rgba(255,206,120,.85)",[6,5]);
    halo("돌 유인 · 바닥 선택",sx(P.x,P.y),sy(P.x,P.y)+25*Z,"#ffe1a2",12);
    var ptr=typeof FOCUS!=="undefined"&&FOCUS.pointer,end=ptr&&hordeLanding(ptr[0],ptr[1]);
    if(end){
      var col=end.blocked?"#ff887c":"#ffe1a2";
      for(var j=1;j<16;j++){
        var u=j/16,ax=P.x+(end.x-P.x)*u,ay=P.y+(end.y-P.y)*u;
        circ(sx(ax,ay),sy(ax,ay)-hordeHeight(u),1.5*Z,col);
      }
      isoRing(end.x,end.y,.43,null,col);
      var label=end.blocked?"막힘":stealthPreview(end.x,end.y);
      halo(label,sx(end.x,end.y),sy(end.x,end.y)+19*Z,col,11);
    }
  }
  var f=hordeRock;
  if(f){
    var p=f.t/f.duration,tx=f.x0+(f.x-f.x0)*p,ty=f.y0+(f.y-f.y0)*p;
    var x=sx(tx,ty),y=sy(tx,ty),h=hordeHeight(p);
    isoRing(f.x,f.y,.43,null,"rgba(255,206,120,.86)");
    circ(x,y,3.3*Z,"rgba(0,0,0,.4)");
    circ(x,y-h,4.4*Z,"#493629");circ(x-Z,y-h-Z,3*Z,"#ffe9c0");
  }
  cx.restore();
}

// 입력과 조준은 저장하지 않는다. 패널을 열거나 창을 벗어나면 즉시 해제한다.
var FOCUS={right:false,toggle:false,touch:null,pointer:null,angle:0,hold:0,arm:null};
function fightFocused(){
  return !!(P&&!P.sleep&&G&&!G.over&&!PANEL&&(FOCUS.right||FOCUS.toggle||FOCUS.touch&&FOCUS.touch.aim));
}
function fightReset(){
  var f=FOCUS;
  if(f.touch&&f.touch.auto)ATKH=false;
  hand.aim=hand.push=null;
  f.toggle=f.right=false;f.hold=0;f.pointer=f.touch=f.arm=null;
  if(cv)cv.style.cursor="";
}
function fightToggle(){
  if(!P||P.sleep)return;
  var f=FOCUS;
  f.toggle=!f.toggle;
  if(f.toggle){walkTarget=null;f.angle=P.fa}
  else if(!fightFocused()){f.hold=0;if(cv)cv.style.cursor=""}
}
function fightBind(){
  var f=FOCUS,btn=$s("svatk");
  function ready(){return !hiding()&&ROOT&&STATE==="play"&&P&&G&&!G.over&&!P.sleep&&!PANEL&&!$s("svscr").classList.contains("on")}
  function mouse(e){f.pointer=cvPos(e)}
  function drop(){
    f.right=false;
    if(!fightFocused()){f.hold=0;cv.style.cursor=""}
  }
  cv.addEventListener("pointerdown",function(e){
    if(!ready()||e.pointerType!=="mouse")return;
    mouse(e);
    if(e.button===2){
      // Keep compatibility mouse events: a second button on an already held mouse
      // does not dispatch a second pointerdown.
      hand.aim={x:f.pointer[0],y:f.pointer[1],t:performance.now(),drag:false,used:f.toggle};
      e.stopImmediatePropagation();f.right=true;releasePull();walkTarget=hand.arrived=null;f.angle=P.fa;
      try{cv.setPointerCapture(e.pointerId)}catch(_){}
    }else if(e.button===0&&fightFocused())e.stopImmediatePropagation();
  },true);
  cv.addEventListener("pointermove",function(e){
    if(e.pointerType!=="mouse")return;
    mouse(e);
    // With left held, the browser reports a second button as pointermove.
    if(!f.right&&e.button===2&&(e.buttons&3)===3&&ready()){
      releasePull();walkTarget=hand.arrived=null;hand.aim=null;
      f.right=true;f.angle=P.fa;
      try{cv.setPointerCapture(e.pointerId)}catch(_){}
    }
    if(f.right&&!(e.buttons&2))drop();
  },true);
  cv.addEventListener("mousedown",function(e){
    if(e.button===0&&fightFocused()&&ready()){
      e.preventDefault();mouse(e);au();combatPress(true);
    }
  });
  cv.addEventListener("mouseup",function(e){if(e.button===2)drop()});
  cv.addEventListener("lostpointercapture",drop);
  cv.addEventListener("pointercancel",drop);
  if(!btn)return;
  btn.setAttribute("aria-label","공격 · 끌어서 조준 후 놓기");
  btn.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"||!ready())return;
    e.preventDefault();e.stopPropagation();if(f.touch)return;
    try{btn.setPointerCapture(e.pointerId)}catch(_){}
    au();walkTarget=hand.arrived=null;f.angle=P.fa;
    if(hand.touch)hand.touch.moved=true;
    f.touch={id:e.pointerId,start:cvPos(e),time:0,aim:false,auto:false,cancel:false};
  });
  btn.addEventListener("pointermove",function(e){
    var t=f.touch;
    if(!t||t.id!==e.pointerId||!ready())return;
    var p=cvPos(e),dx=p[0]-t.start[0],dy=p[1]-t.start[1],len=hyp(dx,dy);
    if(len<13&&!t.aim)return;
    if(t.auto){t.auto=false;ATKH=false}
    t.aim=true;t.cancel=len<9;
    if(fpActive()){
      fpLook(dx-(t.lastX||0),dy-(t.lastY||0));t.lastX=dx;t.lastY=dy;t.angle=P.fa
    }else if(!t.cancel)t.angle=Math.atan2(dy-.5*dx,dy+.5*dx);
  });
  function lift(e){
    var t=f.touch;
    if(!t||t.id!==e.pointerId)return;
    if(t.auto)ATKH=false;
    else if(e.type==="pointerup"&&!t.cancel&&ready())combatPress(true);
    f.touch=null;if(!fightFocused())f.hold=0;
  }
  btn.addEventListener("pointerup",lift);btn.addEventListener("pointercancel",lift);
  btn.addEventListener("lostpointercapture",lift);
}
function fightDirection(){
  if(fpActive())return P.fa;
  var f=FOCUS;
  if(f.touch&&f.touch.aim)return f.touch.angle==null?f.angle:f.touch.angle;
  if(f.pointer){
    // Invert the camera projection before cosmetic impact shake.
    var x=(f.pointer[0]-CW*.5)/HW-(P.x-P.y-CAMX+CAMY);
    var y=(f.pointer[1]+.86*VPM*Z-cameraHorizon())/HH-(P.x+P.y-CAMX-CAMY);
    if(hyp(x,y)>.40)return Math.atan2(y-x,y+x);
  }
  return f.angle;
}
function fightTick(dt){
  var f=FOCUS,t=f.touch;
  if(t&&!t.aim&&!t.auto){
    t.time+=dt;
    // A quick tap is immediate on release. A sustained melee press still chains.
    if(t.time>=.18&&!weapon().rngd){t.auto=ATKH=true;attack()}
  }
  if(!fightFocused()){f.hold=0;return}
  var angle=fightDirection(),turn=Math.abs(angD(angle,f.angle)),w=weapon();
  if(f.arm!==P.eq.main){f.arm=P.eq.main;f.hold=0}
  f.angle=angle;walkTarget=null;
  if(cv&&!t&&cv.style.cursor!=="crosshair")cv.style.cursor="crosshair";
  var rate=w.rngd?(w.ammo==="stone"&&profession("shepherd")?2.5:1.8):2.35;
  // Aiming while moving is possible, but both feet must settle before a
  // precise shot or brace. Turning and taking a hit break concentration.
  var walking=clamp((P.mv-.20)/1.15,0,1);
  var shaken=P.hurtT>0||P.shoveT>0||P.stumbleT>0||P.strike;
  var cap=1-walking*(w.rngd?.50:.41);
  f.hold=clamp(f.hold+dt*(shaken?-4:rate*(1-walking*.61))-turn*.64,0,cap);
  if(!P.strike&&!(P.shoveT>0)){
    var arc=angD(angle,P.fa);
    P.fa+=clamp(arc*(1-Math.exp(-32*dt)),-dt*18,dt*18)
  }
}
function fightSteady(){
  var aim=fightFocused()?.46+.54*FOCUS.hold:.53;
  var shake=Math.min(.45,(P.mv||0)*.133)+(P.sta<30?(30-P.sta)*.012:0)+
    Math.max(0,P.fear-50)*.004+(P.hurtT>0?.32:0)+(P.ene<12?.16:0);
  return clamp(aim-shake+.018*skill("fight")+(P.sneak?.055:0),0,1);
}
// [half arc in radians, normal targets, heavy targets, recovery factor,
//  stamina, secondary damage fraction, attack type]
var MOVES={
  fist:  [.71,1,1,.76,5,.60,"thrust"],
  stick: [.94,1,2,.74,6,.64,"cut"],
  hammer:[.65,1,1,.78,7,.62,"smash"],
  axe:   [.94,2,2,.76,10,.76,"smash"],
  staff: [1.18,2,3,.76,8,.64,"cut"],
  goad:  [.47,2,2,.73,8,.79,"thrust"],
  jaw:   [.87,1,2,.79,8,.70,"smash"],
  ehud:  [.58,1,1,.69,4,.72,"thrust"],
  sword: [1.40,3,5,.73,6,.86,"cut"]
};
function meleeReach(w,heavy){return w.rng+(heavy?.48:.40)}
function nextReach(w){
  return meleeReach(w,P.combo===2&&P.chainT>0&&P.eq.main&&P.chainId===P.eq.main.id);
}
function swingHalf(push){
  if(push)return P.eq.off&&P.eq.off.id==="shield"?1.47:1.23;
  var id=P.eq.main&&P.eq.main.id,move=MOVES[id]||MOVES.fist;
  return move[0]+(P.combo===2&&P.chainT>0&&P.chainId===id&&move[6]!=="thrust"?.27:0);
}
function fightTarget(w,aim,tx,ty,focused,push){
  var target=null,best=Infinity,manual=tx!=null,range=push?pushReach:w.rngd?w.rng:nextReach(w);
  var half=swingHalf(push);
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||push&&e.fall>0||!(visE(e)||e.grab>0))continue;
    var dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy),radius=ET[e.t].r;
    var down=e.fall>0&&d<=finishReach;
    if(!down&&d>range+(w.rngd&&!push?0:radius))continue;
    if(e.fall>0&&!down&&!w.rngd)continue;
    var a=Math.abs(angD(Math.atan2(dy,dx),aim));
    // A projected head or torso may overlap a different lane of the
    // street. Only admit candidates within the world-space attack arc.
    var arc=down?(focused?.65:1.08):w.rngd&&!push?
      (focused&&!manual&&!FOCUS.touch?Math.asin(Math.min(.55,(radius+.15)/Math.max(d,.1))):.16+radius/(d+.5)):
      half;
    if(a>arc&&!(push&&e.grab>0))continue;
    if(!(w.rngd&&!push&&!down?clearStrike:meleeClear)(P.x,P.y,e.x,e.y))continue;
    var score=manual?hyp(e.x-tx,e.y-ty):d*.68+a*(focused?2.65:1.1);
    if(manual&&score>(w.rngd&&!push&&!down?.68:.001))continue;
    if(!manual){
      if(e.grab>0)score-=4;
      else if(e.wind>0)score-=focused?.24:.88;
      else if(down)score+=focused?.35:1.3;
    }
    if(score<best){best=score;target=e}
  }
  return target;
}
// Trace on the same floor grid as projectiles, terminating the preview at cover.
function fightTrace(a,limit){
  var dx=Math.cos(a),dy=Math.sin(a);
  var r=limit*strikeFraction(P.x,P.y,P.x+dx*limit,P.y+dy*limit);
  var x=P.x+r*dx,y=P.y+r*dy;
  return [sx(x,y),sy(x,y),r];
}
function fightHud(){
  if(P.sleep||G.over)return;
  var focus=fightFocused(),w=weapon(),a=focus?fightDirection():P.fa;
  var target=focus?fightTarget(w,a,null,null,true,!armedForStrike()):null;
  var s=P.strike;
  if(!focus){
    if(P.missCue&&P.missCue.until>TM&&!(P.hurtT>0))halo(P.missCue.text,sx(P.x,P.y),sy(P.x,P.y)+19*Z,"#efc497",10);
    if(!armedForStrike()||OPT.sense===0||P.strike||P.swing>0)return;
    target=groundedFoe(a,false);
    if(!target||fightTarget(w,a,null,null,false,true))return;
  }
  var x=sx(P.x,P.y),y=sy(P.x,P.y),z=Z;
  var finishing=s?s.down:armedForStrike()&&target&&target.fall>0&&hyp(target.x-P.x,target.y-P.y)<=finishReach;
  if(s){
    a=s.aim;target=s.target;
    if(target&&(target.dead||!visE(target)||(s.down?!canFinish(target,s.aim,.65):
       target.fall>0||hyp(target.x-P.x,target.y-P.y)>meleeReach(w,s.heavy)+ET[target.t].r||
       Math.abs(angD(Math.atan2(target.y-P.y,target.x-P.x),s.aim))>s.move[0]+(s.heavy&&s.move[6]!=="thrust"?.27:0)||
       !meleeClear(P.x,P.y,target.x,target.y))))target=null
  }
  var shoot=w.rngd&&!finishing,steady=fightSteady(),precise=steady>=.92&&FOCUS.hold>=.78;
  var cancel=FOCUS.touch&&FOCUS.touch.cancel,empty=shoot&&cnt(w.ammo)<1;
  var hue=cancel||empty?"#ff967e":finishing||shoot&&precise?"#a3ffd5":shoot?"#ffe3a0":"#fff1c9";
  if(finishing&&target)a=Math.atan2(target.y-P.y,target.x-P.x);
  var range=shoot?w.rng:s?meleeReach(w,s.heavy):armedForStrike()?nextReach(w):pushReach,endpoint=(shoot?fightTrace:handTrace)(a,range);
  cx.save();
  if(focus&&!finishing){
    if(shoot){
      var speed=(w.ammo==="stone"?17:22)*(1+steady*.12);
      a=volleyBearing(target,a,true,null,speed,steady);
      var dx=Math.cos(a),dy=Math.sin(a),dist=volleyLength(P.x,P.y,dx,dy,range);
      var preview=volleyFirst(P.x,P.y,dx,dy,dist,true);
      target=preview&&preview.foe;
      var blocked=!target&&dist<range-.001,stop=target?preview.at:dist;
      var tx=sx(P.x+dx*stop,P.y+dy*stop),ty=sy(P.x+dx*stop,P.y+dy*stop)-17*z;
      if(blocked&&!cancel&&!empty)hue="#ff965d";
      cx.beginPath();cx.moveTo(x,y-17*z);cx.lineTo(tx,ty);
      cx.strokeStyle="rgba(20,14,8,.56)";cx.lineWidth=2.5;cx.stroke();
      cx.strokeStyle=hue;cx.lineWidth=1.15;cx.setLineDash([5,4]);cx.stroke();cx.setLineDash([]);
      cx.save();cx.translate(tx,ty);
      var gap=(4+11*(1-steady))*z;
      for(var n=0;n<4;n++){
        cx.beginPath();cx.moveTo(gap,0);cx.lineTo(gap+5*z,0);
        cx.strokeStyle="#201914";cx.lineWidth=3.1;cx.stroke();cx.lineWidth=1.6;cx.strokeStyle=hue;cx.stroke();
        cx.rotate(Math.PI*.5);
      }
      if(blocked){
        cx.strokeStyle=hue;cx.lineWidth=1.4;
        cx.beginPath();cx.moveTo(-3*z,-3*z);cx.lineTo(3*z,3*z);cx.moveTo(-3*z,3*z);cx.lineTo(3*z,-3*z);cx.stroke()
      }else circ(0,0,1.7*z,hue);
      cx.restore();
    }else{
      var arc=s?s.move[0]+(s.heavy&&s.move[6]!=="thrust"?.27:0):swingHalf(!armedForStrike()),steadyStrike=s?s.braced:FOCUS.hold>=.78&&P.mv<.4&&
        P.sta>=6&&P.ene>=12&&!(P.stumbleT>.1)&&armedForStrike();
      if(steadyStrike)hue="#b8dbc3";
      handSweep(a,arc,range,hue,steadyStrike);
      var hint=!target&&handHint(a,arc,range,false);
      if(hint)hue="#f4ad81";
      else if(target&&!steadyStrike)hue="#b1e5b5";
      var inner=handTrace(a,Math.max(.02,endpoint[2]-.33));
      cx.beginPath();cx.moveTo(inner[0],inner[1]);cx.lineTo(endpoint[0],endpoint[1]);
      cx.strokeStyle=hue;cx.lineWidth=1.9;cx.stroke();
    }
  }
  if(target){
    var u=sx(target.x,target.y),v=sy(target.x,target.y);
    cx.beginPath();cx.ellipse(u,v,14*z,7*z,0,0,Math.PI*2);
    cx.lineWidth=3;cx.strokeStyle="rgba(26,18,9,.8)";cx.stroke();
    cx.lineWidth=1.55;cx.strokeStyle=hue;cx.stroke();
    if(finishing)halo("마무리",u,v+20*z,hue,10.5);
  }
  if(focus&&!finishing){
    var label=cancel?"놓으면 취소":hint?hint:empty?(w.ammo==="stone"?"돌 없음":"화살 없음"):shoot?(precise?"정조준":"조준")+"  "+cnt(w.ammo):!armedForStrike()?"밀치기":steadyStrike?"자세 고정":FOCUS.touch?"놓아 공격":"조준";
    var baseline=y+24*z;
    halo(label,x,baseline,hue,10.5);
    if(shoot&&!empty){
      cx.fillStyle="#171511";cx.fillRect(x-20*z,baseline+3*z,40*z,3*z);
      cx.fillStyle=hue;cx.fillRect(x-19*z,baseline+3.6*z,38*z*steady,1.8*z);
    }
  }
  cx.restore();
}

/* 건축과 창문. 좌표별 설계 정보만 별도 보관한다. 이동, 파손, 경로 탐색,
   저장은 기존 창문·문과 같은 st / shp / bhp 배열을 사용한다. */
var fortPlans=[
  {id:"wall",n:"나무벽",req:{plank:2,nails:2},hp:140,desc:"시야와 통행을 막아요. 무리가 두드리면 부서져요."},
  {id:"gate",n:"쪽문",req:{plank:2,nails:3},hp:95,desc:"지나간 뒤 문을 닫으세요. 판자를 덧대면 더 오래 버텨요."},
  {id:"chest",n:"보관함",req:{plank:2,nails:2},desc:"실내에 짐을 보관해요. 철거하기 전에는 안을 비워야 해요."},
  {id:"bed",n:"침상",req:{plank:2,nails:2,cloth:2},desc:"실내에서 잠을 청해요. 문을 닫고 창에 가림막을 치세요."}
];
var fortUI={plan:0,k:0,face:0};
function fortData(){
  return G.ev.fort||(G.ev.fort={pieces:{},cloth:{}});
}
function fortPiece(k){
  var d=G&&G.ev&&G.ev.fort;
  return d&&d.pieces[k];
}
function fortOpaque(k){
  if(st[k]!==WIN&&st[k]!==WINB)return false;
  var d=G&&G.ev&&G.ev.fort;
  return !!(d&&(st[k]===WIN&&d.pieces[k]||d.cloth[k]===1));
}
function fortRefresh(){
  walkTarget=journeyNav=null;CTT=PFT=VT=0;
  if(typeof hordeInvalidate==="function")hordeInvalidate();
  saveGame();
}
function fortInReach(k){
  var x=k%MW,y=k/MW|0;
  return inb(x,y)&&Math.max(Math.abs(x-(P.x|0)),Math.abs(y-(P.y|0)))<=1&&
    hyp(x+.5-P.x,y+.5-P.y)<=1.8&&los(P.x,P.y,x+.5,y+.5);
}
function fortReserved(k){if(codexReserved(k))return true;if(k===I(caveMouth().x|0,caveMouth().y|0))return true;if(settlersReserved(k))return true;
  var j=G.ev.journey;
  return !!(j&&[j.npc,j.base,j.target].some(function(p){return p&&I(p.x|0,p.y|0)===k}));
}
/* Keep a previously reachable rescue, companion, home and delivery point
   reachable. This test is only needed on confirmation and completion. */
function fortSeals(k){
  var j=G.ev.journey,from=I(P.x|0,P.y|0),s=st[k];
  if(!j)return false;
  return [j.base,j.npc,j.target,caveMouth()].some(function(p){
    if(!p)return false;
    var t=I(p.x|0,p.y|0);
    if(from===t)return false;
    var route;
    try{st[k]=WALL;route=journeyRoute(from,t,true)}finally{st[k]=s}
    return !route&&!!journeyRoute(from,t,true)
  });
}
function fortBusy(k){
  return occupied(k%MW,k/MW|0)||fortReserved(k);
}
function fortWhy(k,plan){
  if(!fortInReach(k))return "한 걸음 더 가까이 가세요.";
  if(growReserved(k)||st[k]||oid[k]>=0||typeof districtReserved==="function"&&districtReserved(k)||fl[k]===WATER||fl[k]===BRIDGE)return "이곳에는 지을 수 없어요.";
  if(fortBusy(k)||(G.ev.packs||[]).some(function(p){return I(p.x|0,p.y|0)===k})||GI.some(function(g){return I(g.x|0,g.y|0)===k}))return "사람이나 물건이 있는 자리예요.";
  var b=BL[bid[k]];
  if(!plan.hp&&(!b||b.burnt))return "가구는 건물 안에 놓을 수 있어요.";
  return "";
}
function fortEnough(req){
  return Object.keys(req).every(function(id){return cnt(id)>=req[id]});
}
function fortPay(req){
  Object.keys(req).forEach(function(id){take(id,req[id])});
}
function fortTime(seconds){if(talent("carp",0))seconds*=.8;
  return seconds*Math.max(.52,1-.07*skill("carp")-(profession("carpenter")?.19:0));
}
function fortJob(label,duration,fn,quiet){
  if(P.act||P.grabT>0||P.sleep)return toast("지금은 작업할 수 없어요");
  closePanel();
  walkTarget=null;
  startAct(label,quiet?duration:fortTime(duration),function(){
    if(fn()!==false)fortRefresh();
  },quiet?{nz:1.4,snd:"rustle",si:.9}:{nz:11,snd:"nail",si:.75});
}
function fortBuild(){
  var k=fortUI.k,i=fortUI.plan,plan=fortPlans[i],face=fortUI.face;
  function check(){
    var why=fortWhy(k,plan);
    if(why)return why;
    if(!hasTool("hammer"))return "망치가 필요해요";
    if(!fortEnough(plan.req))return "재료가 부족해요";
    if(plan.id!=="gate"&&fortSeals(k))return "여정에 필요한 길이에요. 다른 자리를 골라 주세요.";
    return "";
  }
  var msg=check();if(msg)return toast(msg,"bad");
  fortJob(plan.n+" 세우는 중",4,function(){
    var msg=check();if(msg){toast(msg,"bad");return false}
    fortPay(plan.req);
    fortData().pieces[k]={i:i,face:face};
    if(plan.hp){
      st[k]=i===0?WIN:DOOR;
      shp[k]=plan.hp;bhp[k]=lck[k]=0;
    }else mkObj(plan.id,k%MW,k/MW|0,{srch:1,fort:1});
    addXP("carp",5);toast(plan.n+" 완성!","good");
  })
}
function fortFull(k){
  var o=OB[oid[k]];
  return !!(o&&o.inv&&o.inv.length);
}
function fortRemove(k){
  var p=fortPiece(k);
  if(!p||bhp[k]||fortFull(k)||!fortInReach(k))return;
  var tool=hasTool("hammer")||hasTool("axe");
  fortJob("철거하는 중",tool?2.5:6,function(){
    if(fortPiece(k)!==p||bhp[k]||fortFull(k)||!fortInReach(k))return false;
    var idx=oid[k];
    if(idx>=0){
      if(!OB[idx].fort)return false;
      OB.splice(idx,1);oid[k]=-1;
      for(var a=0;a<NT;a++)if(oid[a]>idx)oid[a]--;
    }
    var intact=st[k]!==WINB&&st[k]!==DOORB;
    st[k]=shp[k]=bhp[k]=lck[k]=0;
    delete fortData().pieces[k];
    if(intact&&tool)give("plank",1);
    toast(intact&&tool?"철거하고 판자 1장을 건졌어요":"철거했어요");
  })
}
function fortRepair(k){
  var p=fortPiece(k),plan=p&&fortPlans[p.i],req={plank:1,nails:1};
  if(!plan||!plan.hp||!fortInReach(k)||shp[k]>=plan.hp)return;
  fortJob(plan.n+" 수리 중",2.8,function(){
    if(fortPiece(k)!==p||!fortEnough(req)||!hasTool("hammer")||!fortInReach(k))return false;
    if(fortBusy(k)||(p.i===0&&fortSeals(k))){toast("통로를 비우고 다시 시도하세요");return false}
    fortPay(req);
    st[k]=p.i===0?WIN:DOOR;shp[k]=plan.hp;
    addXP("carp",2);toast(plan.n+" 수리 완료","good");
  })
}
function fortWindow(k){return !fortPiece(k)&&(st[k]===WIN||st[k]===WINB)}
function fortClimbEnd(k){
  var x=k%MW,y=k/MW|0,b=BL[bid[k]],side=b?(x===b.x0||x===b.x1?1:0):wallFace(k);
  var dx=x-(P.x|0),dy=y-(P.y|0);
  if((side?Math.abs(dx)!==1||dy!==0:Math.abs(dy)!==1||dx!==0))return null;
  x+=dx;y+=dy;
  if(solidXY(x,y)||occupied(x,y)||fortReserved(I(x,y)))return null;
  return {x:x+.5,y:y+.5}
}
function fortBareHands(){
  return !(hasTool("hammer")||hasTool("axe")||P.eq.main&&P.eq.main.id!=="sling");
}
function fortGlassCut(){
  if(!fortBareHands()||typeof medState!=="function")return;
  var injuries=medState(),arm=injuries[3]&&!injuries[2]?2:3;
  if(!injuries[arm])injuries[arm]=medWound("긁힘");
  else{
    injuries[arm].wrap=0;
    injuries[arm].blood=Math.max(injuries[arm].blood,45);
  }
  medSync(injuries);sfx("hurt");
  toast((arm===3?"오른팔":"왼팔")+"에 유리 상처를 입었어요 · 상태창에서 치료하세요","bad");
}
function fortWindowJob(k,cmd){
  if(!fortWindow(k)||!fortInReach(k)||bhp[k])return;
  var cloth=fortData().cloth;
  if(cmd==="toggle"&&cloth[k]){
    closePanel();cloth[k]=3-cloth[k];sfx("rustle");fortRefresh();return;
  }
  var names={hang:"가림막 다는 중",take:"가림막 걷는 중",cross:"창틀 넘는 중",smash:"창문 깨는 중"};
  if(!names[cmd])return;
  fortJob(names[cmd],cmd==="cross"?1.7:cmd==="smash"?.45:1,function(){
    if(!fortWindow(k)||!fortInReach(k)||bhp[k])return false;
    if(cmd==="hang"&&!cloth[k]&&cnt("cloth")){
      take("cloth",1);cloth[k]=1;toast("가림막으로 시야를 막았어요","good");
    }else if(cmd==="take"&&cloth[k]){
      delete cloth[k];give("cloth",1);toast("베 조각을 돌려받았어요");
    }else if(cmd==="cross"&&st[k]===WIN&&cloth[k]!==1){
      var end=fortClimbEnd(k);
      if(!end){toast("반대편에 자리가 없어요");return false}
      P.fa=Math.atan2(end.y-P.y,end.x-P.x);P.x=end.x;P.y=end.y;
      noise(P.x,P.y,2);sfx("door");
    }else if(cmd==="smash"&&st[k]===WIN){
      hitStruct(k,shp[k]+1);noise(k%MW+.5,(k/MW|0)+.5,21);P.fear=Math.min(100,P.fear+3);fortGlassCut();
    }else return false;
  },true)
}
function fortContext(k,A){
  var p=fortPiece(k),windowTile=fortWindow(k);
  if(!windowTile&&!p)return;
  var opt={lb:windowTile?"창문 살피기":fortPlans[p.i].n+" 관리",ic:windowTile?"🪟":"🛠️",fn:function(){fortOpen(k)}};
  if(windowTile){
    var cord=A[0]&&A[0].lb.indexOf("라합")===0;
    A.splice(cord?1:0,0,opt);
    if(!cord&&!bhp[k]&&st[k]===WIN&&fortClimbEnd(k)&&!fortOpaque(k)){
      A.splice(1,0,{lb:"조용히 넘기",ic:"🪜",fn:function(){fortWindowJob(k,"cross")}})
    }
  }else{
    if(p.i===0||st[k]===DOORB||bhp[k])A.length=0;
    A.splice(A.length?1:0,0,opt);
  }
}

/* The preview and the placed object share a local orthographic projection.
   Local coordinates run from left to right along the plank, 0–1 across, and
   from ground level up in unscaled art pixels. */
function fortTimber(q,x,y,z,face,gate,open,broken,cut,hp,lv){
  q.save();q.translate(x,y);q.scale(face?-z:z,z);
  var timber=gate?["#b66e39","#95502d","#a85d30"]:["#ad7144","#a0643d","#bc8353"];
  function poly(a,b,c,d,e,f,g,h,color){
    q.fillStyle=color;q.beginPath();q.moveTo(a,b);q.lineTo(c,d);q.lineTo(e,f);q.lineTo(g,h);q.closePath();q.fill()
  }
  function beam(u,v,y,h,width,light,lit,shade){
    var a=17*u-8.5,b=8.5*u-4.25,c=17*v-8.5,d=8.5*v-4.25,w=width;
    poly(a,b-h,c,d-h,c,d-y,a,b-y,lit);
    poly(c,d-h,c+w,d-w/2-h,c+w,d-w/2-y,c,d-y,shade);
    poly(a,b-h,c,d-h,c+w,d-w/2-h,a+w,b-w/2-h,light)
  }
  function dowel(u,v){
    q.fillStyle="#473436";q.beginPath();q.arc(17*u-8.5,8.5*u-4.25-v,.66,0,7);q.fill();
    q.fillStyle="#f4cb90";q.fillRect(17*u-8.7,8.5*u-4.25-v-.45,.46,.5)
  }
  var h=cut?5:gate?28:26;
  q.fillStyle="#391e1688";q.beginPath();q.ellipse(0,0,12,3,.45,0,7);q.fill();
  var i;
  if(open&&!broken){
    var a=-7.2,b=-3.6;
    poly(a,b-h,a,b,a-12,b+6,a-12,b+6-h,"#70432c");
    for(i=0;i<5;i++)poly(a-i*2.4,b+i*1.2-h,a-i*2.4-2,b+i*1.2+1-h,a-i*2.4-2,b+i*1.2+1,a-i*2.4,b+i*1.2,i%2?"#75442b":"#8d5533");
    poly(a,b-h,a-12,b+6-h,a-10,b+7-h,a+2,b+1-h,"#f0bd79")
  }
  if(!open||broken){
    for(i=0;i<6;i++){
      var u=i/6,v=u+.165,top=broken?1.4+(i*17%4):h-(gate||cut?0:(i*7%3)*.83);
      if(!broken&&!cut&&hp<.55&&(i===2||hp<.25&&i===4))top*=.56;
      beam(u,v,.6,top,2,"#ecc189",timber[i%3],"#583522");
      beam(u+.024,u+.048,.9,top-.5,0,"#d49159","#e4ac685e","#6e462e");
    }
    if(!broken&&!cut){
      [5,h-6].forEach(function(v){
        beam(-.04,1.04,v-1,v+2,1,"#efbd80","#855033","#402e24");
        for(var i=0;i<3;i++)dowel(.07+i*.43,v+.45)
      });
      if(gate){
        poly(-6,-10,-4,-8,6,-17,4,-19,"#74412b");
        beam(.79,.99,10,14,1.1,"#e3c993","#444744","#312c28");dowel(.88,12)
      }
    }
  }
  if(!broken)[-.05,.91].forEach(function(u){
    beam(u,u+.14,0,h+1,2.4,"#ffe0aa","#7e4726","#573324");
    if(!cut)beam(u-.02,u+.17,h-3,h-.75,2.4,"#cfaa78","#565553","#3c3533")
  });
  for(i=0;i<lv;i++){
    var t=cut?1+i*2:7+i*4;beam(-.11,1.11,t,t+(cut?1.8:3.4),1.5,"#ffdc9b","#d99a57","#764829");
    if(!cut){dowel(.16,t+1.7);dowel(.85,t+1.7)}
  }
  q.restore()
}
function fortDraw(k,x,y,pb){
  var d=G&&G.ev&&G.ev.fort;
  if(!d)return false;
  var p=d.pieces[k],s=st[k],curtain=d.cloth[k];
  if(!(p&&p.i<2)&&!(curtain&&(s===WIN||s===WINB)))return false;
  var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5),cut=isCut(k,x,y,pb),lv=barLv(k);
  if(p){
    fortTimber(cx,px,py,Z,p.face,p.i===1,s===DOORO,s===DOORB||s===WINB,cut&&Math.abs(x-y-P.x+P.y)<.82,shp[k]/fortPlans[p.i].hp,lv);
    return true
  }
  var side=wallFace(k),B=BL[bid[k]],h=cut?5:40;
  if(s===WIN){
    var pic=stoneTile(B?B.sty:3,side,"window",cut,false,cut?0:Math.floor(hash2(x+3,y+17)*5));
    cx.drawImage(pic,Math.round(px*DPR-pic.width/2)/DPR,Math.round(py*DPR-pic.height*65/78)/DPR,pic.width/DPR,pic.height/DPR)
  }else if(!side){
    box(x,y+.4,x+.14,y+.6,0,5*Z,"#fac585","#a06237","#613623");box(x+.86,y+.4,x+1,y+.6,0,5*Z,"#fac585","#a06237","#613623")
  }else{
    box(x+.4,y,x+.6,y+.14,0,5*Z,"#fac585","#a06237","#613623");box(x+.4,y+.86,x+.6,y+1,0,5*Z,"#fac585","#a06237","#613623")
  }
  function fabric(a,b,low,high,color){fq(x,y,side,a,b,low*Z,high*Z,color)}
  var width=curtain===1?.125:.037,low=cut?1:s===WIN?9:2,high=cut?7:32;
  fabric(.06,.94,high,high+1.6,"#885536");
  for(var j=0;j<6;j++){
    var u=(j>=3?.875-6*width:.125)+j*width;
    fabric(u,u+width,low+j%2*.8,high,j%2?"#368285":"#1b5a62");
    fabric(u,u+width,low+2,low+3,"#dfb276");
  }
  if(B&&B.prot)fabric(.45,.56,h*.2,h*.82,"#d02d26");
  for(j=0;j<lv;j++){
    var z=cut?j*2:h*(.18+j*.24);
    fabric(-.04,1.04,z,z+(cut?2:5),"#bf824b")
  }
  return true
}

/* Select an adjacent cell directly on the paused scene. The canvas stays
   aligned even when the camera is easing or the phone is in portrait. */
function fortOpen(k){
  if(inCave())return toast("지하 동굴에서는 건축할 수 없어요.");
  if(!G||!P||G.over||P.sleep||P.act||P.grabT>0)return toast("지금은 작업할 수 없어요");
  fortData();
  if(k===undefined){
    var score=-Infinity;
    for(var a=0;a<8;a++){
      var dx=D8[a][0],dy=D8[a][1],x=(P.x|0)+dx,y=(P.y|0)+dy;
      if(!inb(x,y))continue;
      var cell=I(x,y),s=(dx*Math.cos(P.fa)+dy*Math.sin(P.fa))/hyp(dx,dy);
      if(!fortWhy(cell,fortPlans[fortUI.plan]))s+=4;
      else if((fortPiece(cell)||fortWindow(cell))&&fortInReach(cell))s+=2;
      if(s>score){k=cell;score=s}
    }
  }
  fortUI.k=k;fortRender()
}
function fortRender(){
  var k=fortUI.k,p=fortPiece(k),plan=fortPlans[fortUI.plan],cloth=fortData().cloth[k],wall=fortWindow(k);
  var manage=fortInReach(k)&&(wall||p),why=fortWhy(k,plan),x=P.x|0,y=P.y|0,s="",grid="",button="";
  function btn(label,op,off,primary){
    return '<button class="bt'+(primary?' p':'')+'" data-a="fortDo" data-i="'+op+'"'+(off?' disabled':'')+'>'+label+'</button>'
  }
  function materials(req){
    var h='<div class="fort-req">';
    Object.keys(req).forEach(function(id){
      var n=cnt(id),ok=n>=req[id];
      h+='<span class="'+(ok?'':'missing')+'">'+itemArt(id)+IT[id].n+' '+n+'/'+req[id]+'</span>';
    });
    return h+'<span class="'+(hasTool("hammer")?'':'missing')+'">'+itemArt("hammer")+(hasTool("hammer")?"망치":"망치 필요")+'</span></div>'
  }
  function hint(m){return '<p>'+m+'</p>'}
  var title;
  if(!manage){
    title="설치할 물건";
    s+='<div class="fort-plans">';
    fortPlans.forEach(function(t,i){
      s+='<button class="bt'+(plan===t?' p':'')+'" data-a="fortPlan" data-i="'+i+'">'+t.n+'</button>'
    });
    s+='</div>'+hint(plan.desc)+materials(plan.req);
    button=plan.hp?btn("회전 R","turn"):"";
    button+=btn("설치하기","build",!!why||!hasTool("hammer")||!fortEnough(plan.req),true);
    s+=why?'<p class="missing">'+why+'</p>':hint("작업 "+fortTime(4).toFixed(1)+"초　·　소음 큼"+(profession("carpenter")?"　·　목수 보너스":""));
  }else{
    var spec=p&&fortPlans[p.i],lv=barLv(k),closed=st[k]!==DOORO,tool=hasTool("hammer");
    title=wall?(st[k]===WIN?"창문":"깨진 창문"):spec.n;
    if(p&&spec.hp)title+="　"+shp[k]+" / "+spec.hp;
    if(lv)title+="　·　보강 "+lv+"단";
    if(wall&&!lv){
      if(!cloth){
        s+=hint("가림막은 양쪽의 시야를 막아요. 소리는 그대로 새어 나가요.");
        s+=btn("가림막 달기 · 베 조각 "+cnt("cloth")+"/1","hang",!cnt("cloth"));
      }else{
        s+=hint(cloth===1?"가림막이 시야를 막고 있어요.":"가림막을 열어 둬서 밖에서도 보여요.");
        s+=btn(cloth===1?"가림막 열기":"가림막 닫기","toggle",false,true)+btn("회수","take");
      }
      if(st[k]===WIN){
        var free=fortClimbEnd(k);
        if(!free||cloth===1)s+=hint(!free?"창문 정면에 서고 건너편을 비워 주세요.":"가림막을 열면 창을 넘을 수 있어요.");
        s+=btn("조용히 넘기","cross",!free||cloth===1)+btn("깨기 · 큰 소음","smash");
        if(fortBareHands())s+='<p class="missing">맨손으로 깨면 팔을 다쳐요. 무기를 들거나 망치 또는 도끼를 챙기세요.</p>';
      }else s+=hint("깨진 틈으로 무리도 들어올 수 있어요.");
    }
    if(p&&spec.hp){
      if(p.i===1&&!lv&&shp[k])s+=btn(closed?"쪽문 열기":"쪽문 닫기","door",false,true);
      if(shp[k]<spec.hp)s+=btn("수리 · 판자 1 + 못 1","repair",!tool||!cnt("plank")||!cnt("nails")||fortBusy(k));
    }
    if((wall||p&&spec.hp)&&closed){
      if(lv)s+=btn("판자 한 장 떼기","unbar",!tool);
      if(lv<3)s+=btn("보강 · 판자 1 + 못 2","bar",!tool||!cnt("plank")||cnt("nails")<2||fortBusy(k));
      if(!tool)s+=hint("보강과 수리에는 망치가 필요해요.");
    }
    if(p){
      s+=hint(fortFull(k)?"짐을 비워야 철거할 수 있어요.":lv?"보강한 판자를 먼저 떼어내세요.":"망치나 도끼로 멀쩡한 구조물을 철거하면 판자 1장을 건져요.");
      button=btn("철거하기","remove",lv||fortFull(k));
      if(p.i>=2)button+=btn(p.i===2?"보관함 열기":"잠자기","use",false,true);
    }else button=btn("돌아가기","close");
  }
  for(var j=0;j<8;j++){
    var dx=D8[j][0],dy=D8[j][1],cell=I(x+dx,y+dy);
    if(!inb(x+dx,y+dy))continue;
    var obj=fortInReach(cell)&&(fortWindow(cell)||fortPiece(cell)),valid=!fortWhy(cell,plan);
    var l=(dx-dy)*61+196,t=(dx+dy)*30.5+144;
    grid+='<button aria-label="'+(obj?"관리":valid?"설치 가능":"설치 불가")+' '+(x+dx)+', '+(y+dy)+'" data-a="fortCell" data-k="'+cell+'" style="left:'+l/3.92+'%;top:'+t/2.5+'%" class="fort-cell '+(obj?"built":valid?"free":"busy")+(k===cell?" sel":"")+'">'+(k===cell?"":obj?"◆":valid?"＋":"×")+'</button>';
  }
  var left='<div class="fort-left"><div class="fort-map"><canvas id="fortScene" width="784" height="500"></canvas>'+grid+'<canvas id="fortGhost" width="784" height="500"></canvas></div><div class="fort-leg">＋ 빈자리　◆ 관리　× 설치 불가</div></div>';
  var right='<div class="fort-right"><div class="fort-body svscroll"><b>'+title+'</b><div class="fort-options">'+s+'</div></div><div class="fort-foot">'+button+'</div></div>';
  layer("fort",'<div class="win fort-win"><div class="wh"><b>건축과 방비</b><small>주변 칸 선택　·　Q / E</small><button class="x" aria-label="닫기" data-a="close">'+ico("close")+'</button></div><div class="fort-inner">'+left+right+'</div></div>');
  var q=$s("fortScene").getContext("2d"),scale=61/HW;
  q.scale(2,2);
  q.drawImage(cv,196-sx(x+.5,y+.5)*scale,144-sy(x+.5,y+.5)*scale,CW*scale,CH*scale);
  q.fillStyle="#0a171f50";q.fillRect(0,0,392,250);
  if(!manage&&!why){
    q=$s("fortGhost").getContext("2d");q.scale(2,2);
    var ox=k%MW-x,oy=(k/MW|0)-y,px=196+(ox-oy)*61,py=144+(ox+oy)*30.5;
    q.globalAlpha=.89;q.shadowColor="#2715088a";q.shadowBlur=5;
    if(plan.hp)fortTimber(q,px,py,Math.min(2.85,(py-3)/35),fortUI.face,fortUI.plan===1,false,false,false,1,0);
    else if(propAtlas&&propAtlas.naturalWidth){
      q.drawImage(propAtlas,plan.id==="bed"?2240:0,0,320,320,px-100,py-160,200,200)
    }
  }
}
function fortAct(a,i,k){
  if(a==="fort"){fortOpen();return true}
  if(PANEL!=="fort")return false;
  if(a==="fortCell"){fortUI.k=+k;fortRender();return true}
  if(a==="fortPlan"){fortUI.plan=+i;fortRender();return true}
  if(a!=="fortDo")return false;
  var t=fortUI.k;
  if(i==="turn"){fortUI.face=1-fortUI.face;fortRender()}
  else if(i==="build")fortBuild();
  else if(i==="close")closePanel();
  else if(i==="repair")fortRepair(t);
  else if(i==="remove")fortRemove(t);
  else if(!fortInReach(t))return true;
  else if(i==="door"){closePanel();doorF(t)();fortRefresh()}
  else if(i==="use"){
    var o=OB[oid[t]];closePanel();if(o&&o.fort){if(o.t==="bed")sleepF(o)();else openInv(o)}
  }else if(i==="bar"||i==="unbar"){
    if(i==="bar"&&fortSeals(t))return toast("여정에 필요한 길은 막을 수 없어요"),true;
    closePanel();(i==="bar"?barF(t):unbarF(t))()
  }else fortWindowJob(t,i);
  return true
}
function fortKey(k,e){
  if(e.type==="keyup"||e.ctrlKey||e.metaKey||e.altKey)return false;
  if(k==="v"&&(!PANEL||PANEL==="craft"||PANEL==="actions"||PANEL==="fort")){
    if(!e.repeat){if(PANEL==="fort")closePanel();else fortOpen()}return true
  }
  if(PANEL!=="fort")return false;
  if(e.repeat)return true;
  var dx=fortUI.k%MW-(P.x|0),dy=(fortUI.k/MW|0)-(P.y|0);
  if(k==="q"||k==="e"){
    var a=Math.atan2(dy,dx)+(k==="q"?-1:1)*Math.PI/4;
    dx=Math.round(Math.cos(a));dy=Math.round(Math.sin(a));
  }else if(k==="arrowup"){dx=dy=-1}
  else if(k==="arrowdown"){dx=dy=1}
  else if(k==="arrowright"){dx=1;dy=-1}
  else if(k==="arrowleft"){dx=-1;dy=1}
  else if(k==="r")fortUI.face=1-fortUI.face;
  else if(/^[1-4]$/.test(k))fortUI.plan=+k-1;
  else if(k==="enter"&&e.target.tagName!=="BUTTON"){
    var b=ROOT.querySelector('.fort-foot [data-i="build"]:enabled');
    if(b)fortBuild();return true
  }else return false;
  if(inb((P.x|0)+dx,(P.y|0)+dy))fortUI.k=I((P.x|0)+dx,(P.y|0)+dy);
  fortRender();return true
}


/* A refugee's trail. These sites live outside the map arrays so old saves,
   building IDs, spawn rolls, sight lines and routes remain unchanged. */
var districtBooks=[
  {n:"장터의 게시판",hint:"성 한가운데 장터",icon:"📜",title:"빈자리",
   text:"지난밤부터 어머니가 보이지 않는다. 사람들은 서문으로 피했다는데, 어머니라면 꼭 이 장터로 돌아오실 거다. 우리가 늘 무화과를 팔던 자리에 내 푸른 실을 묶어 뒀다.",
   q:[["bandage",2]],l:[["hammer",1],["nails",4]]},
  {n:"부서진 짐수레",hint:"서문 밖 보리밭 아래",icon:"🛞",title:"발자국",
   text:"바퀴가 빠진 짐수레 뒤에서 신발 한 짝을 주웠다. 굽에 아버지가 덧댄 가죽이 그대로 남았다. 한쪽만 맨발인 자국이 북쪽으로 이어진다.",
   q:[["matzo",2]],l:[["pack",1],["oil",1]]},
  {n:"옛 망대의 불씨",hint:"북문 밖 길가",icon:"🪔",title:"불빛",
   text:"망대 아래 웅크린 노인이 말했다. 새벽마다 강 건너에서 작은 불이 세 번 깜빡인다고. 장사를 마치고 집에 오실 때 어머니가 내 창을 향해 보내던 신호다.",
   q:[["oil",2]],l:[["lamp",1],["shofar",1]]},
  {n:"좌초한 돛배",hint:"동쪽 다리 아래 모래톱",icon:"⛵",title:"작은 돛",
   text:"돛 한 귀퉁이에 낯익은 바느질이 있다. 어머니는 이 배로 아이들을 세 번이나 실어 날랐단다. 뱃사공이 남문 밖에 푸른 천막이 있다는 말을 전해 줬다.",
   q:[["fishs",2]],l:[["net",1],["salt",3]]},
  {n:"푸른 피난 천막",hint:"남문 밖 들판",icon:"⛺",title:"두 사람 몫",
   text:"천막 안에 보리떡 두 개가 나란히 놓여 있었다. 옆에는 익숙한 글씨로 딱 한 줄. ‘먼저 먹고 포도원으로 오너라. 물은 넉넉히 가져오고.’",
   q:[["obandage",1]],l:[["balm",1],["skin",1]]},
  {n:"포도원의 그늘",hint:"서문 남쪽 포도밭 끝",icon:"🍇",title:"돌아온 실",
   text:"어머니의 손목에 내 실이 묶여 있었다. 울음이 터지려는데 어머니가 먼저 웃으며 물으셨다. ‘그런데 물은?’ 그제야 잊고 온 물병이 생각나 둘이 한참 웃었다.",
   q:[["honey",1],["grapes",2]],l:[["figcake",2],["hyssop",2]]}
];
var districtAtlas=null,districtSprites=[],districtPulse=0,districtShade=null;
var districtWidths=[25,28,25,23,33,25,8,8,11,9,7,13];
var districtHeights=[70,47,72,68,60,61,29,44,22,14,59,21];
function districtCell(p){return I(p.x|0,p.y|0)}
function districtReserved(k){
  var scene=streetActive();
  if(scene&&countryCell(scene.point)===k)return true;
  if(keepsakeReserved(k)||roadReserved(k))return true;
  var task=G&&G.ev&&G.ev.chronicle&&G.ev.chronicle.errand;
  if(task&&!task.done&&!inCave()&&task.point&&countryCell(task.point)===k)return true;
  var d=G&&G.ev.districts;
  return !!(d&&d.sites.some(function(p){return districtCell(p)===k}))
}
function districtFree(x,y){
  if(x<2||y<2||x>=MW-2||y>=MH-2)return false;
  var k=I(x,y),j=G.ev.journey;
  if(st[k]||bid[k]>=0||oid[k]>=0||fl[k]===WATER||fl[k]===BRIDGE)return false;
  return !(j&&j.npc&&hyp(j.npc.x-x-.5,j.npc.y-y-.5)<2.15)
}
function districtNew(){
  var rnd=mulberry(G.seed^68724),sites=[];
  [[46,50],[14,45],[45,14],[RCX[55]-2,55],[50,83],[16,78]].forEach(function(a,t){
    var best=[],x,y;
    for(y=a[1]-6;y<=a[1]+6;y++)for(x=a[0]-7;x<=a[0]+7;x++){
      if(!districtFree(x,y)||t===3&&(x!==RCX[y]-2||y<51))continue;
      var cost=hyp(x-a[0],y-a[1])+rnd()*2;
      if(x===47||y===47||x===48||y===48)cost+=9;
      if(fl[I(x,y)]===FIELD)cost+=3;
      for(var i=0;i<8;i++){
        var v=I(x+D8[i][0],y+D8[i][1]);
        if(st[v]||oid[v]>=0||bid[v]>=0)cost+=i<4?3:1.5;
      }
      best.push({k:I(x,y),cost:cost})
    }
    best.sort(function(a,b){return a.cost-b.cost});
    /* A walled-off market on an edited save must not prevent migration. */
    var pick=best[0];
    for(var i=0;i<Math.min(5,best.length);i++){
      if(journeyRoute(I(47,47),best[i].k,false)){pick=best[i];break}
    }
    var k=pick?pick.k:I(a[0],a[1]);
    sites.push({x:k%MW+.5,y:(k/MW|0)+.5,seen:false,read:false,taken:0})
  });
  return {sites:sites,complete:false}
}
function districtStart(fresh){
  if(!districtAtlas&&typeof Image!=="undefined"){
    districtAtlas=new Image();
    districtAtlas.src="survival/art/districts.webp"
  }
  var data=G.ev.districts||(G.ev.districts=districtNew());
  districtSprites=[];districtPulse=0;
  function place(x,y,t,s){
    districtSprites.push({x:x,y:y,k:I(x|0,y|0),t:t,s:s});
  }
  data.sites.forEach(function(p,i){place(p.x,p.y,i,i===0?.89:1)});
  var rand=mulberry(G.seed^0x7865);
  function decor(x,y,t,scale){
    x=x|0;y=y|0;
    if(!districtFree(x,y)||fl[I(x,y)]===FIELD||x===47||y===47||x===48||y===48)return false;
    for(var i=0;i<4;i++)if(isDoorish(st[I(x+D8[i][0],y+D8[i][1])]))return false;
    for(i=0;i<districtSprites.length;i++){
      var p=districtSprites[i];
      if(Math.abs(p.x-x-.5)<3&&hyp(p.x-x-.5,p.y-y-.5)<(p.t<6?2.29:1.72))return false
    }
    place(x+.5,y+.5,t,scale||.88+.18*rand());return true
  }
  /* Leave gate passages and sight lines along the main roads open. */
  [22,74].forEach(function(x){
    [46,49].forEach(function(y){decor(x,y,10);decor(y,x,10)});
  });
  [26,36,44,51,59,69].forEach(function(x){
    var y=rand()<.5?46:49;
    decor(x,y,7,.88);decor(95-y,x,7,.88)
  });
  [[44,44],[51,44],[51,51],[44,51],[42,46],[53,49]].forEach(function(a){decor(a[0],a[1],8)});
  BL.forEach(function(b){
    /* Put flowers and sacks along façades, never in doorways. */
    var t=b.type==="farm"||b.type==="granary"||b.type==="fisher"?8:b.type==="tower"?10:b.type==="synagogue"?7:6;
    if(b.id!==G.home&&t===6&&rand()<.42)return;
    var corners=[[b.x1+1,b.y0+1],[b.x0+1,b.y1+1],[b.x1-1,b.y1+1],[b.x1+1,b.y1-1]];
    var j=rand()*4|0;
    for(var i=0;i<4;i++){var a=corners[(i+j)%4];if(decor(a[0],a[1],t,.88))break}
  });
  [[91,30],[94,32],[92,35],[94,29]].forEach(function(p){decor(p[0],p[1],11)});
  for(var i=0;i<192;i++){
    var x=3+(rand()*94|0),y=3+(rand()*94|0);
    if(fl[I(x,y)]!==GRASS||x>TX0&&x<TX1&&y>TY0&&y<TY1)continue;
    decor(x,y,9,.77+rand()*.56)
  }
}
function districtCount(){return G.ev.districts.sites.filter(function(p){return p.read}).length}
function districtMap(){
  var d=G&&G.ev.districts,out=[];
  if(d)d.sites.forEach(function(p,t){
    if(p.seen)out.push({x:p.x,y:p.y,label:districtBooks[t].n+(p.taken?" ✓":"")})
  });return out
}
function districtNear(p){
  return hyp(p.x-P.x,p.y-P.y)<2.02&&los(P.x,P.y,p.x,p.y)
}
function districtTick(dt,gm){
  if(inCave())return;
  if(P.sleep||G.over||!G.ev.districts)return;
  districtPulse-=dt;if(districtPulse>0)return;districtPulse=.23;
  G.ev.districts.sites.forEach(function(p,t){
    if(!p.seen&&VIS[districtCell(p)]===VST&&hyp(P.x-p.x,P.y-p.y)<6.6){
      p.seen=true;
      toast("피난길 발견 · "+districtBooks[t].n,"good");sfx("tock")
    }
  })
}
function districtContext(C){
  if(inCave())return;
  if(!G.ev.districts||P.sleep||G.over)return;
  G.ev.districts.sites.forEach(function(p,i){
    if(!districtNear(p))return;
    var b=districtBooks[i];
    C.push({sc:p.taken?2.6:-.44,a:[{cell:districtCell(p),lb:b.n+(p.taken?" · 다시 읽기":p.read?" · 보급품":" · 조사"),ic:b.icon,fn:function(){districtRead(i,false)}}]})
  })
}
function districtTap(px,py){
  if(streetTap(px,py))return true;
  if(inCave())return;
  if(!G.ev.districts)return false;
  return G.ev.districts.sites.some(function(p,t){
    if(!seen[districtCell(p)])return false;
    var dx=(sx(p.x,p.y)-px)/Z,dy=(sy(p.x,p.y)-py)/Z;
    if(Math.abs(dx)>districtWidths[t]+4||dy< -14||dy>districtHeights[t])return false;
    if(districtNear(p))districtRead(t,false);else walkTo(p.x,p.y);
    return true
  })
}
function districtJournalHTML(){
  return G&&G.ev.districts?'<button class="bt dst-log" data-a="district" data-k="log">피난길 기록　'+districtCount()+' / 6</button>':""
}
function districtHeading(p){
  var x=p.x-P.x,y=p.y-P.y,a=Math.round(Math.atan2((x+y)*.5,x-y)*4/Math.PI);
  return hyp(x,y)<2?"주변":["→","↘","↓","↙","←","↖","↑","↗"][(a+8)%8]+" "+Math.round(hyp(x,y))+" m"
}
function districtLog(){
  if(inCave())return toast("지상으로 돌아가면 기록을 볼 수 있어요.");
  var d=G.ev.districts,body=d.sites.map(function(p,i){
    var b=districtBooks[i],mark=p.seen||i===0||d.sites[i-1].read;
    var cmd=p.read?"view":"pin";
    return '<button class="dst-item" data-a="district" data-k="'+cmd+'" data-i="'+i+'" '+(mark?"":"disabled")+'><span>0'+(i+1)+'</span><div><strong>'+(p.read?b.title:p.seen?b.n:"남겨진 단서")+'</strong><small>'+(p.read?b.n:b.hint)+'</small></div><b>'+(p.read?"다시 읽기":mark?"길 안내":districtHeading(p))+'</b></button>'
  }).join("");
  layer("district",'<div class="win C dst-window"><div class="wh"><b>푸른 실 · 피난길 기록</b><small>'+districtCount()+' / 6</small><button class="x" data-a="close" aria-label="닫기">'+ico("close")+'</button></div><div class="wb svscroll">'+body+'</div><div class="dst-tail"><button class="bt" data-a="map">지도</button><span>'+(d.complete?"다윗의 수금 획득 · 이야기를 모두 모았습니다":"여섯 곳의 쪽지를 모두 모으면 다윗의 수금을 얻습니다.")+'</span></div></div>')
}
function districtGoods(reward){
  return reward.map(function(g){return IT[g[0]].n+(g[1]===1?"":" ×"+g[1])}).join(" · ")
}
function districtRead(i,archive){
  var d=G.ev.districts,p=d.sites[i],b=districtBooks[i];
  if(!p||P.sleep||G.over||P.act||archive&&!p.read||!archive&&!districtNear(p))return;
  p.seen=true;
  if(!p.read){
    p.read=true;addXP("faith",2);P.fear=Math.max(0,P.fear-7);
    if(districtCount()===6&&!d.complete){
      d.complete=true;give("harp",1);sfx("holy");toast("푸른 실 완성 · 다윗의 수금 획득","good")
    }
    saveGame()
  }
  sfx("page");
  var options=(archive||p.taken)?"":'<div class="dst-choice"><button data-a="district" data-k="quiet" data-i="'+i+'"><b>조용히 챙기기 · 2초</b><small>'+districtGoods(b.q)+'</small></button><button data-a="district" data-k="loud" data-i="'+i+'"><b>빗장 깨기 · 큰 소음</b><small>기본 물품 + '+districtGoods(b.l)+'</small></button></div>';
  var hint=p.taken?"이미 챙긴 보급품입니다.":archive?"이곳에 보급품이 남아 있습니다.":"보급품은 한 번만 챙길 수 있습니다.";
  layer("district",'<div class="vcard dst-card svscroll"><div class="r">푸른 실　0'+(i+1)+' / 06　·　'+b.n+'</div><h3>'+b.title+'</h3><p>'+b.text+'</p><div class="dst-note">'+hint+'</div>'+options+'<div class="dst-end"><button class="bt" data-a="district" data-k="log">기록 '+districtCount()+' / 6</button>'+(archive?'<button class="bt" data-a="district" data-k="pin" data-i="'+i+'">길 안내</button>':'')+'<button class="bt" data-a="close">닫기</button></div></div>')
}
function districtAction(el){
  var i=+el.getAttribute("data-i"),key=el.getAttribute("data-k");
  if(key==="log")return districtLog();
  if(key==="view")return districtRead(i,true);
  var p=G.ev.districts.sites[i],b=districtBooks[i],loud=key==="loud";
  if(key==="pin"&&p&&(p.seen||!i||G.ev.districts.sites[i-1].read)){
    if(!journeyRoute(I(P.x|0,P.y|0),districtCell(p),true))return toast("가까운 길이 막혀 있어요.");
    return pinTo(p.x,p.y,b.n)
  }
  if((!loud&&key!=="quiet")||!p||!p.read||p.taken||!districtNear(p)||P.act||P.sleep||G.over)return;
  closePanel();walkTarget=null;
  if(loud){noise(P.x,P.y,18);sfx("crack")}else sfx("rustle");
  startAct(loud?"빗장 깨는 중":"보급품 챙기는 중",loud?.75:2,function(){
    if(p.taken||!districtNear(p))return;
    var goods=loud?b.q.concat(b.l):b.q;
    goods.forEach(function(g){give(g[0],g[1],g[0]==="skin"?{c:5}:undefined)});
    p.taken=loud?2:1;addXP("fora",3);G.stats.loot++;
    sfx("pick");toast(districtGoods(goods)+" 획득","good");CTT=0;saveGame()
  })
}
/* Only collect nearby visible art. Shadows lie under characters and wall
   cutaways. The sprite itself is depth sorted and fades over the player. */
function districtVisible(p){
  return seen[p.k]&&(p.t<6||!st[p.k])&&Math.abs(sx(p.x,p.y)-CW*.5)<CW*.5+48*Z&&sy(p.x,p.y)>-33*Z&&sy(p.x,p.y)<CH+90*Z
}
function districtCollect(dl){
  errandCollect(dl);keepsakeCollect(dl);roadCollect(dl);
  for(var i=0;i<districtSprites.length;i++){
    var p=districtSprites[i];
    if(districtVisible(p))dl.push(p.x+p.y-.07,10,i)
  }
}
function districtFloor(){
  if(!districtShade){
    var c=document.createElement("canvas");c.width=c.height=64;
    var q=c.getContext("2d"),g=q.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"rgba(35,13,10,.78)");g.addColorStop(.55,"rgba(35,13,10,.34)");g.addColorStop(1,"rgba(35,13,10,0)");
    q.fillStyle=g;q.fillRect(0,0,64,64);districtShade=c
  }
  for(var i=0;i<districtSprites.length;i++){
    var p=districtSprites[i];if(!districtVisible(p))continue;
    var x=sx(p.x,p.y),y=sy(p.x,p.y),z=p.s*Z,r=districtWidths[p.t]*z*1.3;
    cx.drawImage(districtShade,x-r,y-r*.48,2*r,.96*r);
    if(p.t<6&&!OPT.low){
      for(var j=0;j<22;j++){
        var a=hash2(j,p.k)*6.28,d=r*(.72+.48*hash2(p.k,j));
        ell(x+Math.cos(a)*d,y+Math.sin(a)*d*.48,z*(.6+hash2(j,3)),z*.42,j%3===0?"#efe6b465":"#60330d5e")
      }
    }
  }
}
function districtDraw(i){
  var p=districtSprites[i],t=p.t,x=sx(p.x,p.y),y=sy(p.x,p.y),z=p.s*Z;
  var site=t<6?G.ev.districts.sites[t]:null,lit=VIS[p.k]===VST;
  var a=propFade(p.x-.5,p.y-.5,districtWidths[t]*p.s,districtHeights[t]*p.s);
  /* The landmark itself is walkable. Never obscure an approaching attacker. */
  if(site&&a>.38)for(var n=0;n<EN.length;n++){
    var e=EN[n],depth=(p.x+p.y-e.x-e.y)*8.5;
    if(e.dead||depth<0||depth>districtHeights[t]*p.s||Math.abs((p.x-p.y-e.x+e.y)*17)>districtWidths[t]*p.s)continue;
    if(visE(e)){a=.38;break}
  }
  cx.save();cx.globalAlpha=a*(lit?1:.65);
  if(districtAtlas&&districtAtlas.complete&&districtAtlas.naturalWidth){
    cx.drawImage(districtAtlas,(t%4)*400,(t>>2)*400,400,400,x-60*z,y-96*z,120*z,120*z)
  }else if(site)drawEmo(districtBooks[t].icon,x,y-22*z,30*z,a);
  if(lit&&(t===2||t===7)&&!OPT.low){
    var ax=x+(t===2?17:0)*z,ay=y-(t===2?37:42)*z;
    var pulse=Math.sin(8*TM+i);
    cx.globalCompositeOperation="lighter";
    for(var j=1;j<=4;j++)circ(ax,ay,(j*3.6+.74*pulse)*z,"rgba(255,129,31,.096)");
    circ(ax,ay,(1.66+pulse*.44)*z,"rgba(255,211,106,.92)")
  }
  cx.restore();
  if(!site)return;
  var foot=x+(t===3?-22:t===4?14:11)*z;
  propSprite(site.taken?"open":"chest",foot,y+12*z,.73*p.s,tf(p.k),a,14,15,"📦");
  if(!site.taken&&lit&&a>.62)propGlint(foot,y-6*z+Math.sin(TM*2)*z,TM*2+i,true)
}

/* Each new journey may retain one other run from this save generation. */
function previousJourney(){
  try{
    var j=JSON.parse(localStorage.getItem(SKEY+"-previous"));
    return j&&j.v===1&&j.p&&j.g&&MODES[j.mode]?j:null
  }catch(e){return null}
}
function journeyStorageWarning(){
  var node=$s('sv-prep')||$s('svscr');
  if(!node||node.querySelector('.save-warning'))return;
  var notice=document.createElement("div");notice.className="save-warning";notice.setAttribute("role","alert");
  notice.textContent="저장 공간이 부족해 여정을 바꾸지 못했어요. 기존 여정은 그대로 남아 있습니다.";
  node.prepend(notice);node.scrollTop=0
}
function keepJourney(){
  if(!hasSave())return true;
  try{localStorage.setItem(SKEY+"-previous",localStorage.getItem(SKEY));return true}
  catch(e){journeyStorageWarning();return false}
}
function swapJourney(){
  if(STATE!=="title"||!previousJourney())return;
  var key=SKEY+"-previous",current,prev;
  try{
    current=localStorage.getItem(SKEY);prev=localStorage.getItem(key);
    // Replace the larger of the two entries first to avoid temporarily doubling it.
    if(!current){localStorage.setItem(SKEY,prev);localStorage.removeItem(key)}
    else if(current.length>=prev.length){localStorage.setItem(SKEY,prev);localStorage.setItem(key,current)}
    else{localStorage.setItem(key,current);localStorage.setItem(SKEY,prev)}
  }catch(e){
    try{if(prev&&current){localStorage.setItem(SKEY,current);localStorage.setItem(key,prev)}}catch(_){}
    journeyStorageWarning();return
  }
  showTitle();contGame()
}
function previousButton(){
  var j=previousJourney();
  if(!j)return "";
  var name=MODES[j.mode].n+" · "+(Math.floor(j.T/DAYMIN)+1)+"일째";
  return '<button data-a="previous" title="'+escH(name)+'">이전 여정</button>'
}

/* Hands, intent and world-space input. Keep press/release state out of the save. */
var hand={touch:null,menu:null,sprint:false,runAt:-999,eAt:0,voice:0,hover:null,aim:null,mouseAttack:false,arrived:null};
function sprintHeld(){return !!(KD.z||KD.alt||hand.sprint&&P&&P.run)}
function jogHeld(){return !!(KD.shift||P&&P.run||sprintHeld())}
function releaseHands(){
  goodsClear();
  releasePull();hand.focus=hand.touch=hand.aim=hand.arrived=hand.hover=null;
  hand.eAt=0;hand.mouseAttack=false;
  if(typeof kineticsReset==="function")kineticsReset();
}
function switchJog(){
  var t=performance.now();
  if(P.run&&!hand.sprint&&t-hand.runAt<420){hand.sprint=true}
  else{P.run=!P.run;hand.sprint=false}
  hand.runAt=t;if(P.run)P.sneak=false;sfx("tap");hud()
}
function voice(){
  if(P.sleep||P.act||hand.voice>G.T)return;
  var low=P.sneak;hand.voice=G.T+(low?4:7);
  noise(P.x,P.y,low?5.2:24);say(low?"쉿, 이쪽이야…":"여기다! 이리 와!");
  sfx(low?"rustle":"shove",.45);
  if(!low){P.sta=Math.max(0,P.sta-3);P.fear=Math.min(100,P.fear+1)}
  FX.push({k:"ring",x:P.x,y:P.y,t:0,max:.72,c:low?"159,208,191":"255,162,104",r:low?1.9:4})
}
function handTick(){
  if(hiding())return;
  if(PANEL||!P||P.sleep||G.over)return;
  var t=performance.now();pullTick(t);
  if(hand.eAt&&t-hand.eAt>=340){
    hand.eAt=0;findCtx();
    var vault=nearActions.find(function(a){return a.lb==="조용히 넘기"&&a.fn});
    if(vault&&CTX[0]&&CTX[0].cell===vault.cell)vault.fn();
    else if(nearActions.length)listNearby();
    return
  }
  var press=hand.touch;
  if(press&&t-press.t>=410&&!press.moved){
    JS.on=false;IN.jx=IN.jy=0;hand.touch=null;fieldMenu(press.x,press.y);return
  }
  if(hand.arrived){
    var intent=hand.arrived;hand.arrived=null;
    if(!P.act&&!P.hurtT&&!P.grabT&&!IN.kx&&!IN.ky&&!JS.on&&!fightFocused())serveTarget(intent)
  }
}
function handKey(e,down){
  if(!ROOT||STATE!=="play"||!G||G.over||$s("svscr").classList.contains("on"))return;
  var k=/^Key[A-Z]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
  if(/^(input|textarea|select)$/i.test((e.target||{}).tagName||""))return;
  if(P&&!PANEL&&!P.sleep&&k==="y"&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    if(down&&!e.repeat){au();startListening()}
    e.preventDefault();return
  }
  if(fpActive()&&fpKey(k,e,down))return;
  if(hideInput(k,e,down))return;
  if(PANEL==="press"&&(k==="e"||k===" ")){e.preventDefault();if(down&&!e.repeat)pressJuice();return}
  var classic=!!OPT.oldKeys;
  if(e.metaKey)return;
  if(k==="e"&&!down&&goodsHeld==="key")goodsHeld=null;
  if(!PANEL&&!P.sleep&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&down&&!e.repeat){
    if(k==="escape"&&goods&&!P.act){e.preventDefault();goodsClear();return}
    if(k==="e"&&P.act&&(P.act.snd==="search"||P.act.goodsJob)){e.preventDefault();return}
    if(k==="e"&&goodsLive()){e.preventDefault();goodsTake();return}
    if(k==="e"&&!classic&&!P.act&&!fightFocused()){
      findCtx(handFocus());
      var primary=CTX[0];
      if(primary&&primary.box){
        e.preventDefault();goodsPress(primary,"key");return
      }
    }
  }
  if(k==="alt"||k==="shift"||k==="z"){
    if(PANEL&&!KD[k])return;
    if(!PANEL&&!e.repeat&&down&&k==="shift"&&classic){switchJog();return}
    if(k==="shift"&&classic)return;
    KD[k]=down;
    if(down&&!PANEL)P.sneak=false;
    e.preventDefault();return
  }
  if(down&&(e.ctrlKey||e.altKey&&!KD.alt))return;
  var mv={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
  if(down&&((PANEL==="field"&&mv[k])||(PANEL==="bag"&&(mv[k]||k===" ")&&!e.repeat)))closePanel();
  if(fortKey(k,e)){e.preventDefault();return}
  if(mv[k]){
    if(PANEL&&down)return;
    directionKey(mv,k,down);
    if(down){releasePull();walkTarget=null;hand.focus=hand.arrived=hand.hover=null}
    e.preventDefault();return
  }
  if(k===" "||k==="tab"&&!PANEL)e.preventDefault();
  if(!down){
    if(k===(classic?" ":"f"))ATKH=false;
    if(k==="e"&&hand.eAt){
      hand.eAt=0;
      if(!PANEL&&!P.sleep)pressNearby(0)
    }
    return
  }
  if(e.repeat)return;
  if(PANEL==="bag"&&pannierKey(k,e)){e.preventDefault();return}
  if(PANEL==="bag"&&k==="e"){e.preventDefault();lootAll();return}
  if(k==="escape"){
    if(PANEL)closePanel();
    else if(hordeAiming())hordeDistract();
    else if(fightFocused()||hand.push||P.queueStrike){fightReset();P.queueStrike=null;ATKH=false}
    else if(P.act)cancelAct("작업을 중단했어요.");
    else if(walkTarget)walkTarget=null;
    else openMenu();
    return
  }
  if(k==="tab"&&(!PANEL||PANEL==="actions"||PANEL==="field")){
    e.preventDefault();if(PANEL)closePanel();else listNearby();return
  }
  if(P.sleep){if(k==="e")wake();return}
  if(k==="j"&&(!PANEL||PANEL==="med"||PANEL==="char")){if(PANEL==="med")closePanel();else medOpen();return}
  var tog={i:"bag",b:"bag",h:"char",k:"craft",m:"map",p:"pray",n:"settlers",u:"skills",o:"chronicle"};
  if(tog[k]){if(PANEL===tog[k])closePanel();else act(tog[k],ROOT,e);return}
  if(PANEL)return;
  if(k==="x"){hordeAim=false;fightToggle();e.preventDefault();return}
  if(k==="r"){hordeDistract();return}
  if(k==="t"){waitToggle();return}
  if(k==="+"||k==="="||k==="-"){changeView(k==="-"?-1:1);e.preventDefault();return}
  if(k===" "||k==="f"||k==="e"||k==="q")walkTarget=null;
  if(k===" "||k==="f"){
    e.preventDefault();
    var primary=(k===" ")===classic;
    combatPress(primary);if(primary)ATKH=true
  }else if(k==="e"){
    if(classic)doNearby(0);else hand.eAt=performance.now()||.1
  }else if(k==="q"){
    if(classic)doNearby(1);else voice()
  }else if(k==="g")pressNearby(1);
  else if(k==="c"){P.sneak=!P.sneak;if(P.sneak){P.run=false;KD.z=KD.alt=KD.shift=hand.sprint=false}}
  else if(k==="l")lampToggle();else if(/^[1-6]$/.test(k))useHot(+k-1)
}
function doNearby(index){
  if(goods)goodsClear();
  walkTarget=null;var c=CTX[index];if(c&&c.fn){c.fn();CTT=0}
  else if(c)toast(c.lb)
}
function fieldTouchDown(e,p){
  if(e.pointerType==="mouse")return false;
  if(hordeAiming()){hordeTap(p[0],p[1]);return true}
  if(hand.touch&&hand.touch.id!==e.pointerId)return true;
  hand.touch={id:e.pointerId,x:p[0],y:p[1],t:performance.now(),moved:!!FOCUS.touch};
  if(p[0]<CW*.52&&!JS.on){
    JS.on=true;JS.id=e.pointerId;JS.ox=p[0];JS.oy=p[1];IN.jx=IN.jy=0
  }
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  return true
}
function fieldTouchMove(e){
  var t=hand.touch;if(!t||t.id!==e.pointerId)return;
  var p=cvPos(e);
  if(hyp(p[0]-t.x,p[1]-t.y)>8)t.moved=true;
  if(!JS.on||e.pointerId!==JS.id)return;
  var dx=p[0]-JS.ox,dy=p[1]-JS.oy,l=hyp(dx,dy),R=42;
  if(l>R){JS.ox+=dx-dx/l*R;JS.oy+=dy-dy/l*R;dx=dx/l*R;dy=dy/l*R}
  // The tap radius and stick dead zone must agree, including a return to centre.
  var gain=l>8?(.106+.894*clamp((l-8)/(R-8),0,1))/Math.min(l,R):0;
  IN.jx=dx*gain;IN.jy=dy*gain
}
function fieldTouchUp(e){
  var t=hand.touch;if(!t||e.pointerId!==t.id)return;
  hand.touch=null;
  if(JS.on&&e.pointerId===JS.id){JS.on=false;IN.jx=IN.jy=0}
  if(e.type==="pointerup"&&!t.moved&&!PANEL){
    if(performance.now()-t.t>=410)fieldMenu(t.x,t.y);else worldTap(t.x,t.y)
  }
}
function targetAt(px,py){
  var w=s2w(px,py+2*Z),tx=Math.floor(w[0]),ty=Math.floor(w[1]);
  var pick=null,score=Infinity;
  // Project the centre of the painted object, not just its footprint.
  for(var y=ty-1;y<=ty+3;y++)for(var x=tx-1;x<=tx+3;x++){
    if(!inb(x,y))continue;var k=I(x,y),s=st[k],door=isDoorish(s);
    if(!seen[k]||(!door&&s!==FURN&&s!==TREE&&s!==BUSH&&s!==ROCK))continue;
    if(bid[k]>=0&&bid[k]!==bid[I(P.x|0,P.y|0)]&&s===FURN&&roofOpacity[bid[k]]>.5)continue;
    var height=door?(isCut(k,x,y,bid[I(P.x|0,P.y|0)])?6:18):s===TREE?20:9;
    var dx=(sx(x+.5,y+.5)-px)/HW,dy=(sy(x+.5,y+.5)-height*Z-py)/HW;
    if(s===FURN&&closet(OB[oid[k]])){
      // Both the upper doors and the base are interactive.
      if(dy>0)dy=Math.max(0,dy-1.18)
    }
    var q=dx*dx+dy*dy*(door?.64:1.45);
    if(q<(door?.75:s===FURN?.51:.32)&&q<score){score=q;pick=k}
  }
  if(pick==null&&!inb(tx,ty))return null;
  var k=pick==null?I(tx,ty):pick,x=k%MW+.5,y=(k/MW|0)+.5;
  var o=oid[k]>=0?OB[oid[k]]:null,s=st[k],known=!!seen[k],part=fortPiece(k);
  var name=!known?"미탐색 지역":closet(o)?"옷장":part?fortPlans[part.i].n:o&&o.basket?rainName(o):o&&OT[o.t]&&o.t!=="stash"?OT[o.t].n:
    s===WIN||s===WINB?"창문":isDoorish(s)?(s===GATE||s===GATEO?"성문":"문"):s===TREE?"나무":s===BUSH?"덤불":s===ROCK?"바위":fl[k]===WATER?"강가":growReserved(k)?"텃밭":fl[k]===FIELD?"보리밭":solid(k)?"장애물":"바닥";
  return {k:k,x:x,y:y,name:name,known:known,obj:known&&(pick!==null||isDoorish(s)||s===FURN||growReserved(k)),s:s,o:o,near:hyp(P.x-x,P.y-y)<=1.75&&los(P.x,P.y,x,y)}
}
function onTile(q){
  return nearActions.filter(function(a){return a.cell===q.k})
}
function serveTarget(q){
  if(!q||G.over||PANEL||P.sleep)return;
  if(st[q.k]!==q.s||q.o&&OB[oid[q.k]]!==q.o){toast("그곳의 상황이 달라졌어요.");return}
  if(hyp(q.x-P.x,q.y-P.y)>1.77||!los(P.x,P.y,q.x,q.y))return;
  if(q.order==="hide"){if(hideReach(q.o))enterHide(q.o);return}
  if(q.order==="approach"){approach(q);return}
  if(q.order==="goods"){
    if(goodsTarget(q))lootSearch(q.o,P.sneak);
    return
  }
  q.near=true;P.fa=Math.atan2(q.y-P.y,q.x-P.x);findCtx(q.k);CTT=HUDT=0;
  var aa=onTile(q);
  if(P.sneak&&q.s===DOOR&&!q.order){var soft=aa.find(function(a){return a.lb==="살며시 열기"});if(soft)return soft.fn()}
  if(q.order==="menu"||!aa.length||!aa[0].fn||/파손|깨기|잠긴|바리케이드|잠자기|부수기/.test(aa[0].lb)){
    if(aa.length)fieldMenu(sx(q.x,q.y),sy(q.x,q.y),q);
    return
  }
  if(q.order==="quiet"&&q.o&&q.o.inv)return lootSearch(q.o,true);
  aa[0].fn()
}
function goObject(q,order){
  if(P.sleep||P.grabT>0||P.act)return;
  q.order=order||"use";
  if(q.near)return serveTarget(q);
  var from=I(P.x|0,P.y|0),path=journeyRoute(from,q.k,false);
  if(!path||path.length>36){toast("이쪽으로는 다가갈 수 없어요.");return}
  if(path.length&&I(path[path.length-1].x|0,path[path.length-1].y|0)===q.k&&isDoorish(q.s))path.pop();
  if(path.some(function(p){return solid(I(p.x|0,p.y|0))})){toast("먼저 길을 막은 문을 여세요.");return}
  if(!path.length){serveTarget(q);return}
  walkTarget={path:path,step:0,stuck:0,dist:1e6,order:q};waitSpeed=1
}
function fieldMenu(px,py,target){
  if(!P||G.over||P.sleep||PANEL)return;
  var q=target||targetAt(px,py);if(!q)return;
  var options=[];
  function add(name,fn,shortcut){
    options.push({label:name,fn:fn,key:shortcut||""})
  }
  if(q.near){
    if(q.o&&q.o.inv&&q.known&&(q.o.t!=="stash"||q.o.dug)&&(q.o.srch||!q.o.inv.length))add("여기에 보관",function(){openInv(q.o)},"I");
    findCtx(q.k);onTile(q).forEach(function(a){if(a.fn)add(a.lb,a.fn)})
  }
  if(q.obj&&!q.near&&!options.length&&(!goodsEmpty(q)||hidePlace(q.o)))add("다가가서 살피기",function(){goObject(q,"menu")});
  if(q.obj&&q.o&&q.o.inv&&q.o.inv.length&&!q.o.srch)add("조용히 수색",function(){goObject(q,"quiet")});
  if(!solid(q.k)&&q.known)add("여기로 걷기",function(){walkTo(q.x,q.y)});
  if(q.known)add("지도에 표시",function(){pinTo(q.x,q.y,q.name==="바닥"?"나의 표식":q.name)});
  if(cnt("stone")&&hyp(P.x-q.x,P.y-q.y)>.8)add("이 방향으로 돌 던지기",function(){hordeDistract();hordeTap(sx(q.x,q.y),sy(q.x,q.y))},"R");
  add(P.sneak?"작게 부르기":"소리쳐 유인하기",voice,OPT.oldKeys?"":"Q");
  add("주변 행동 전체",listNearby,"Tab");
  var x=clamp(px+10,10,Math.max(10,CW-260)),y=clamp(py-30,10,Math.max(10,CH-330));
  layer("field",'<div class="field-shade" data-a="close"></div><div class="field-menu svscroll" style="left:'+x+'px;top:'+y+'px"><header>'+escH(q.name)+'<small>'+hyp(P.x-q.x,P.y-q.y).toFixed(1)+' m</small></header>'+
    options.map(function(o,i){return '<button data-a="order" data-i="'+i+'">'+escH(o.label)+'<kbd>'+o.key+'</kbd></button>'}).join("")+'</div>');
  hand.menu=options;
  var box=ROOT.querySelector(".field-menu");
  box.style.top=clamp(py-28,8,Math.max(8,CH-box.offsetHeight-8))+"px";
  box.style.left=clamp(px+8,8,Math.max(8,CW-box.offsetWidth-8))+"px"
}
function handAct(a,i,k){
  if(a==="order"){
    var o=hand.menu&&hand.menu[+i];hand.menu=null;
    closePanel();if(o)o.fn();CTT=0;return true
  }
  if(a==="oldKeys"){OPT.oldKeys=!OPT.oldKeys;saveOpt();openMenu();return true}
  if(a==="voice"){closePanel();voice();return true}
  if(a==="run"){switchJog();return true}
  if(a==="skills"){skillsOpen();return true}
  return false
}
function handDraw(){
  if(!P||PANEL||G.over||P.sleep||fightFocused()||hordeAiming())return;
  var q=hand.hover;
  goodsFocus(q);
  if(walkTarget&&walkTarget.order)q=walkTarget.order;
  if(!q||!q.obj||goods)return;
  var x=sx(q.x,q.y),y=sy(q.x,q.y),u=HW*.93,v=HH*.93;
  var active=hyp(P.x-q.x,P.y-q.y)<=1.75;
  cx.save();cx.strokeStyle=active?"#ffdea3":"#e6f3e8ce";cx.lineWidth=1.6;cx.setLineDash([u*.4,u*.17]);
  cx.beginPath();cx.moveTo(x-u,y);cx.lineTo(x,y-v);cx.lineTo(x+u,y);cx.lineTo(x,y+v);cx.closePath();cx.stroke();
  cx.setLineDash([]);
  if(!walkTarget){
    var text=goodsLabel(q)+(active?"":"  ·  "+Math.round(hyp(P.x-q.x,P.y-q.y))+" m");
    cx.font="600 12px "+UIF;cx.textBaseline="middle";cx.textAlign="center";var w=cx.measureText(text).width+20;
    y=clamp(y+v+18,18,CH-15);x=clamp(x,w/2+3,CW-w/2-3);
    cx.fillStyle="#111816e8";cx.fillRect(x-w/2,y-11,w,22);cx.fillStyle=active?"#ffdc92":"#f2f0df";cx.fillText(text,x,y)
  }
  cx.restore()
}
function handMouseBind(){
  cv.addEventListener("pointerleave",function(){hand.hover=null});
  cv.addEventListener("pointermove",function(e){
    if(e.pointerType!=="mouse"||PANEL||!G||!P||G.over||hiding())return;
    var p=cvPos(e);
    if(hand.aim&&hyp(p[0]-hand.aim.x,p[1]-hand.aim.y)>7)hand.aim.drag=true;
    hand.hover=!fightFocused()?targetAt(p[0],p[1]):null
  });
  cv.addEventListener("mousedown",function(e){
    if(e.button===0&&FOCUS.right&&hand.aim)hand.aim.used=true
  },true);
  cv.addEventListener("mouseup",function(e){
    if(e.button!==2||!hand.aim)return;
    var a=hand.aim;hand.aim=null;
    if(!OPT.oldKeys&&!a.used&&!a.drag&&performance.now()-a.t<238)fieldMenu(a.x,a.y)
  },true);
  cv.addEventListener("pointercancel",function(){hand.aim=null});
  cv.addEventListener("lostpointercapture",function(){if(hand.aim&&performance.now()-hand.aim.t>300)hand.aim=null});
}

/* Personal expertise is earned by doing. The shelter outlives its inhabitants. */
var branches={
  travel:["발걸음","달리기 · 전력 질주",["지구력","달릴 때 숨 소모 −20%"],["회복 호흡","지구력 회복 +22%"]],
  quiet:["은신","무리 근처에서 살금 이동",["고양이 걸음","살금 이동 시 소리 −30%"],["시야 확보","어둠 속 시야 +1.5m"]],
  search:["수색","처음 여는 보관함 · 피난길",["빠른 손","수색·짐 이동 시간 −25%"],["짐 꾸리기","소지 한도 +3"]],
  fight:["전투","공격 적중 · 밀치기",["단단한 자세","받는 피해 −12%"],["균형 감각","밀치기 숨 소모 −30%"]],
  carp:["목공","건축 · 수리 · 벌목",["숙련공","건축 시간 −20%"],["조용한 공사","망치질 소리 −35%"]],
  fora:["채집","낚시 · 수확 · 채집",["절약","갈증 증가 −18%"],["풍작","텃밭 수확량 +1"]],
  faith:["믿음","기도 · 말씀과 사람 돕기",["평정","두려움 증가 −25%"],["인내","깨어 있을 때 피로 −18%"]]
};
function trainState(){
  var book=G.ev.training,life=profile().deaths||0;
  if(!book||book.life!==life){
    G.ev.training=book={life:life,picks:{},travel:0,quiet:0,search:0,loot:G.stats.loot||0,days:[],t:0};
    book.days.push([G.T,"새 생존자 · "+nameplate()])
  }
  return book
}
function talent(group,n){
  var book=G&&G.ev&&G.ev.training;
  return !!(book&&book.life===(profile().deaths||0)&&((book.picks[group]||0)&(1<<n)))
}
function trainValue(k){
  return (k==="travel"||k==="quiet"||k==="search"?trainState()[k]:P.xp[k])||0
}
function trainFree(k){
  var b=trainState().picks[k]||0,lv=lvOf(trainValue(k));
  return lv>=3?b!==3:lv>=1&&!b
}
function journalLine(s){
  var rows=trainState().days;
  if(rows.length&&rows[rows.length-1][1]===s&&G.T-rows[rows.length-1][0]<25)return;
  rows.push([G.T,s]);if(rows.length>35)rows.shift()
}
function trainTick(dt){
  var b=trainState();
  function earn(k,v){
    var before=lvOf(b[k]);b[k]=Math.min(450,b[k]+v);
    var l=lvOf(b[k]);
    if(l!==before){
      var line=branches[k][0]+" "+l+"단계";
      journalLine(line);toast(line+(trainFree(k)?" · 숙련에서 특기를 고르세요":""),"good");sfx("lvl")
    }
  }
  if(P.running)earn("travel",Math.min(P.mv,7)*dt*.125);
  if(P.sneak&&P.mv>.1&&EN.some(function(e){return !e.dead&&hyp(e.x-P.x,e.y-P.y)<9}))earn("quiet",Math.min(P.mv,2)*dt*.55);
  if(G.stats.loot>b.loot){earn("search",4*(G.stats.loot-b.loot));b.loot=G.stats.loot}
  if(b.d!==day()){
    if(b.d)journalLine(day()+"일째 · 흩어진 무리 "+G.stats.kills+"명, 수색 "+G.stats.loot+"회");
    b.d=day()
  }
  if(b.j!==G.ev.journey?.phase){
    b.j=G.ev.journey?.phase;
    if(b.j)journalLine("여정 · "+journeyHUD().title)
  }
  if(b.w!==P.bleed){b.w=P.bleed;if(b.w>0)journalLine("출혈 · "+b.w+"곳")}
}
function skillsOpen(log){
  var book=trainState(),list="",ready=0;
  Object.keys(branches).forEach(function(k){
    var branch=branches[k],xp=trainValue(k),lv=lvOf(xp),next=lvNext(xp),base=[0,20,60,140,260,450][lv],free=trainFree(k);
    if(free)ready++;
    list+='<section><div><b>'+branch[0]+' <em>'+lv+'</em></b><span>'+branch[1]+'</span><div class="train-meter"><i style="width:'+(next?100*(xp-base)/(next-base):100)+'%"></i></div><small>'+Math.floor(xp)+(next?' / '+next:' · 달인')+'</small></div>';
    for(var i=0;i<2;i++){
      var got=talent(k,i),opt=branch[i+2];
      list+='<button data-a="talent" data-k="'+k+'" data-i="'+i+'" '+(got||!free?'disabled':'')+' class="'+(got?'learned':'')+'"><b>'+(got?'✓ ':'')+opt[0]+'</b><span>'+opt[1]+'</span></button>'
    }
    list+='</section>'
  });
  if(log)list=book.days.slice().reverse().map(function(row){
    var day=1+Math.floor(row[0]/1440),h=('0'+Math.floor(row[0]/60%24)).slice(-2),m=('0'+Math.floor(row[0]%60)).slice(-2);
    return '<p><small>'+day+'일　'+h+':'+m+'</small>'+escH(row[1])+'</p>'
  }).join('');
  layer("skills",win("C train-win",log?"생존 일지":"숙련과 특기",nameplate(),
    '<div class="train-top"><button class="bt '+(!log?'on':'')+'" data-a="skills">숙련 '+(ready?'· '+ready:'')+'</button><button class="bt '+(log?'on':'')+'" data-a="lifeLog">기록</button><span>'+(log?'최근 35개 기록':'1단계에 하나를 선택하고 3단계에 둘 다 배워요.')+'</span></div><div class="train-list">'+list+'</div>',"","svTrain"))
}
function trainSelect(k,index){
  if(!branches[k]||!trainFree(k)||talent(k,index))return;
  var y=$s("svTrain").scrollTop;
  trainState().picks[k]=(trainState().picks[k]||0)|(1<<index);
  journalLine(branches[k][index+2][0]+" 습득");sfx("lvl");saveGame();skillsOpen();
  $s("svTrain").scrollTop=y
}

/* HUD glyphs intentionally use the same stroke width as the village map. */
var fieldGlyph={
  camp:"M2 20h20M3 19l7-13 3-3m-2 0 3 4 7 12M16 20l-4-8-4 8M5 16h14",
  skills:"M3 19h18M5 15v-3h3v3M11 15V8h3v7M17 15V4h3v11M3 9l6-6m-5 0h5v5",
  bread:"M3 18C-2 11 12 2 18 4s5 8 0 12-12 6-15 2zM6 8l4 4m0-7 4 4m0-5 3 3",
  drop:"M12 2C10 7 5 11 5 15a7 7 0 0 0 14 0C19 11 14 6 12 2ZM9 14c-1 2 1 4 3 4",
  heart:"M12 21 3 12C-2 4 7-1 12 6 17-1 26 4 21 12Z",
  foot:"M4 16c1-3 2-6 1-11h6l1 8 7 3c2 1 3 2 2 4H4zM5 10h7M4 17h17",
  ear:"M4 12v-2a8 8 0 1 1 15 4l-3 2-2 4a4 4 0 0 1-7-2m1-7a4 4 0 1 1 7 1l-2 2m-5-3 3 2v2",
  noise:"M2 15V9h4l5-4v14l-5-4zM15 9q3 3 0 6M18 5q7 7 0 14",
  spark:"M13 2 5 14h6l-1 8 9-13h-6Z",
  target:"M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0M10 12h4m-2-2v4",
  pack:"M8 6V5a4 3 0 0 1 8 0v1M4 21V11q0-5 5-5h6q5 0 5 5v10zM4 12h16M8 10v5m8-5v5",
  compass:"M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0ZM9 15l2-5 5-2-2 5zM12 1v3m0 16v3M1 12h3m16 0h3",
  build:"M3 21h18V10L12 3 3 10ZM8 21v-8h8v8M2 11 12 2l10 9",
  stone:"M2 16 7 6l8-1 7 8-3 6H6ZM2 16l7-3 4-7M9 13l10 6M9 13h13"
};
function sigil(n){
  if(!fieldGlyph[n])return ico(n);
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+fieldGlyph[n]+'" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
function toolRow(){
  return [["menu","pause","멈춤","Esc"],["bag","pack","가방","I"],["char","heart","건강","H"],["craft","hammer","제작","K"],["skills","skills","숙련","U"],["settlers","camp","공동체","N"],["pray","book","말씀과 기도","P"],["map","map","지도","M"],["lure","stone","돌로 유인","R"]].map(function(row){
    return '<button data-a="'+row[0]+'" aria-label="'+row[2]+'" '+(row[0]==="lure"?'id="svlure"':'')+'>'+sigil(row[1])+'<span>'+row[2]+'</span><i>'+row[3]+'</i></button>'
  }).join("")
}
function hudLayout(){
  return hideControls()+'<div class="tb field-tools">'+toolRow()+'</div>'+
    '<div class="survivor-bar"><button class="portrait" data-a="char" id="svface" aria-label="몸 상태"></button>'+
    '<div class="vitals" data-a="char"><div class="bar-line hp">'+sigil("heart")+'<span><u id="svhp"></u></span><b id="svvital"></b></div>'+
    '<div class="bar-line st">'+sigil("spark")+'<span><u id="svst"></u></span><b id="svbreath"></b></div>'+
    '<button class="reserves" id="svstats" data-a="char">'+sigil("bread")+'<b id="svfood"></b>'+sigil("drop")+'<b id="svwater"></b>'+sigil("moon")+'<b id="svenergy"></b></button></div>'+
    '<button class="ear-level" data-a="stl"><div class="stl" id="svstl"></div><div id="svmeter"></div></button>'+
    '<button id="svListen" data-a="survey" title="주변 살피기 (Y)" aria-label="주변 살피기">'+sigil("ear")+'<span id="svListenText">주변 살피기</span></button></div>'+
    '<div class="clk"><button id="svpace" data-a="pace" aria-label="4배속 대기" title="4배속 대기 (T)">▷▷</button><b id="svplace"></b><div class="wi" id="svwi"></div><b id="svtime">08:00</b><span><span id="svday">1일째</span><em id="svgoal"></em></span><i id="dayarc"></i></div>'+
    '<button id="svnews" data-a="chronicle" aria-label="성읍 소식" title="성읍 소식 (O)" hidden></button>'+
    '<button class="sv-mission" data-a="map" id="svguide">'+sigil("compass")+'<b id="svmission"></b><em id="svdistance"></em><small id="svdesc"></small></button>'+
    '<div class="mds" id="svmood"></div><div class="nt" id="svtoast"></div>'+
    '<div class="belt"><button class="eqs" id="sveq1" aria-label="주 무기 바꾸기" data-a="wep"></button><button class="eqs" id="sveq2" aria-label="보조 장비" data-a="lamp"></button><div class="hb" id="svhot"></div><button data-a="bag" class="weight">'+sigil("pack")+'<b id="svload"></b></button></div>'+
    '<div id="svfind" hidden role="group" aria-label="발견한 물건"></div>'+
    '<div class="cxb"><button id="svmore" hidden data-a="actions" aria-label="주변 행동"><span id="svextra"></span><kbd>Tab</kbd></button><button id="svctx2" data-a="ctx2"></button><button class="main" id="svctx1" data-a="ctx1"></button></div>'+
    '<div class="ab"><button class="snk" id="svsneak" data-a="sneak" aria-label="살금">'+ico("sneak")+'</button><button class="run" id="svrun" data-a="run" aria-label="달리기">'+ico("run")+'</button><button class="shv" data-a="shove" aria-label="밀치기">'+ico("hand")+'</button><button class="atk" id="svatk" data-a="atk" aria-label="밀치기"><span id="svstance">'+ico("hand")+'</span>'+'<em id="svatki"></em></button></div>'+
    '<div class="jsh"></div><button class="field-help" data-a="help" id="svkeys"></button></div>'
}
function hudDetail(){
  if(!ROOT)return;
  var face=$s("svface"),j=profile().job||"scout";
  face.className="portrait origin-"+j;face.title=nameplate();
  setTxt("svenergy",Math.ceil(P.ene));setTxt("svbreath",Math.ceil(P.sta));
  setTxt("svload",invW()+" / "+capW());$s("svload").classList.toggle("heavy",invW()>capW());
  var radius=Math.max(P.nzR||0,(P.nzB||0)*Math.max(0,P.nzBT||0)/.9);
  var n=radius>.15?Math.ceil(clamp(Math.sqrt(radius)*1.7,1,7)):0;
  if(HC.meter!==n){
    HC.meter=n;
    setHtml("svmeter",[0,1,2,3,4,5,6].map(function(i){return '<i class="'+(i<n?i>4?'loud':'lit':'')+'"></i>'}).join(""));
  }
  $s("dayarc").style.left=(hourF()*100/24)+"%";
  var r=$s("svrun");r.classList.toggle("on",!!jogHeld());r.classList.toggle("spr",!!sprintHeld());
  var perks=Object.keys(branches).filter(trainFree).length;
  ROOT.querySelector('.tb [data-a=skills]').classList.toggle("notice",perks>0);
  var armed=armedForStrike();
  if(HC.armed!==armed){
    HC.armed=armed;
    var button=$s("svatk");
    button.setAttribute("aria-label",armed?"공격 · 끌어서 조준 후 놓기":"밀치기 · 끌어서 방향 선택");
    button.parentNode.classList.toggle("unarmed",!armed);
    setHtml("svstance",ico(armed?"sword":"hand"));
  }
  setHtml("svkeys",!armed?
    '<b>맨손</b>　Space · F 밀치기　<b>E</b> 행동<br>덤불에서 가지를 꺾고 <b>I</b> 가방에서 장착':
    OPT.oldKeys?'<b>Space</b> 공격　<b>F</b> 밀치기<br><b>E · Q</b> 행동　<b>Tab</b> 주변':'<b>우클릭 유지</b> 조준　<b>좌클릭</b> 공격<br><b>Space</b> 밀치기　<b>E</b> 행동　<b>Q</b> 유인');
  var cause=P.stumbleT>0?"휘청임":P.riposteT>0?(armed?"반격 기회":"공격 저지"):P.sprinting?"전력 질주":P.winded?"숨 고르기":fightFocused()?"조준 중":"";
  var status=$s("svstl").querySelector("small");
  if(status){
    if(cause&&!status.parentNode.dataset.tracking){status.textContent=cause;HC.svstl=null}
    status.parentNode.parentNode.classList.toggle("warn",!!(P.riposteT>0||P.stumbleT>0))
  }
}

/* 발놀림과 무기 자세. 방향 전환과 정지는 속도 벡터에만 적용하고,
   목적지 이동은 한 칸씩 정확하게 멈춘다. 화면 전환 시 관성은 저장하지 않는다. */
function armedForStrike(){
  var it=P&&P.eq.main;
  return !!(it&&IT[it.id]&&IT[it.id].c==="w");
}
function kineticsReset(){
  if(!P)return;
  P.kvx=P.kvy=P.mv=P.plant=P.strafe=P.nzR=P.fastT=0;
  P.running=P.sprinting=P.backpedal=P.autoWalk=false;
}
function footworkTick(dt){
  if(P.stumbleT>0)P.stumbleT=Math.max(0,P.stumbleT-dt);
  if(P.riposteT>0)P.riposteT=Math.max(0,P.riposteT-dt);
  if(P.effortT>0)P.effortT=Math.max(0,P.effortT-dt);
  if(P.impactT>0)P.impactT=Math.max(0,P.impactT-dt);
  if(P.stumbleSafe>0)P.stumbleSafe=Math.max(0,P.stumbleSafe-dt);
}
/* Aim and movement vectors are independent. Use actual displacement for steps,
   stopping at walls, stamina costs and the gait phase. */
function footwork(dt,handful){
  if(hiding()){kineticsReset();return}
  var dest=walkInput(dt),jx=dest?dest[0]:IN.jx+IN.kx,jy=dest?dest[1]:IN.jy+IN.ky;
  var mag=clamp(hyp(jx,jy),0,1),manual=!dest&&mag>.105;
  if(P.sleep||G.over||PANEL||P.act&&mag<=.4||P.autoWalk&&!dest&&!manual){
    kineticsReset();return;
  }
  if(manual&&P.act)cancelAct("움직여서 멈췄어요");
  P.autoWalk=!!dest;
  if(P.sta<=2)P.winded=true;
  if(P.sta>=24)P.winded=false;
  var vx=P.kvx||0,vy=P.kvy||0,wasRunning=P.running,wasFast=P.sprinting;
  var moving=mag>.105;
  var wx=moving?jx*.5+jy:0,wy=moving?jy-jx*.5:0;
  if(moving&&fpActive()&&!dest){
    var co=Math.cos(P.fa),si=Math.sin(P.fa);
    wx=-jy*co-jx*si;wy=-jy*si+jx*co
  }
  var length=hyp(wx,wy)||1;
  wx/=length;wy/=length;
  var focused=fightFocused(),eagle=P.buf.eagle>G.T;
  var load=WCACHE/Math.max(1,capW()),excess=clamp((load-1)/.32,0,1),legs=medMove();
  var wantsFast=!dest&&sprintHeld(),canRun=!focused&&!P.sneak&&!handful&&
    !(P.swing>0||P.shoveT>0||P.stumbleT>0)&&((!P.winded&&P.ene>4)||eagle);
  var jogging=moving&&canRun&&(wantsFast||jogHeld()||P.run);
  var sprint=jogging&&wantsFast&&mag>.78&&legs>.85&&load<=1&&P.hp>=22&&
    ((P.sta>(wasFast?4:16)&&P.ene>12)||eagle);
  var k=I(P.x|0,P.y|0),ground=fl[k],brush=st[k]===BUSH,glass=st[k]===WINB;
  var sand=ground===SAND,stone=ground===STONEF||ground===ROAD,wood=ground===WOODF||ground===BRIDGE;
  var rain=wxK()==="rain",slick=rain&&bid[k]<0&&(stone||wood);
  var facing=wx*Math.cos(P.fa)+wy*Math.sin(P.fa);
  // Hysteresis keeps diagonal input on the same foot cycle when a
  // slowly moving pointer crosses a facing boundary.
  P.backpedal=focused&&moving&&facing<(P.backpedal?-.38:-.52);
  P.strafe=focused&&moving?wy*Math.cos(P.fa)-wx*Math.sin(P.fa):0;
  var push=P.shoveT>0?Math.sin(clamp(P.shoveT/.35,0,1)*Math.PI):0;
  var contact=P.swing>0&&!weapon().rngd?clamp(1-Math.abs(P.swA/P.swDur-(P.combo===3?.39:.28))*2.7,0,1):0;
  P.plant=Math.max(push*.85,contact*(P.combo===3?1:.73));
  var speed=P.sneak?1.68:sprint?6.92:jogging?5.05:3.12;
  speed*=clamp((mag-.07)*1.27,.12,1)*legs*skyStepWind(wx,wy);
  if(focused){
    // Share speed between the axes of a forward, lateral or reverse step.
    var pace=facing<0?.58:.79;
    speed/=Math.sqrt(facing*facing/(pace*pace)+P.strafe*P.strafe/(.68*.68))||1;
  }
  if(P.eq.feet)speed*=1+IT.shoes.spd;
  speed*=1-.08*clamp((load-.8)/.2,0,1)-.28*excess;
  if(P.ene<12)speed*=.82;
  if(P.hp<25)speed*=.88;
  if(P.stumbleT>0)speed*=.32;
  speed*=1-P.plant*.57;
  if(glass)speed*=.48;else if(brush)speed*=.69;else if(sand)speed*=jogging?.82:.91;
  else if(ground===FIELD)speed*=.93;
  if(handful){
    speed*=handful>1?.08:.25;
    if(mag>.5)EN.forEach(function(e){if(e.grab>0)e.grab-=dt*.9});
  }
  // A brush with a single pursuer is escapable. A head-on crowd costs momentum.
  if(moving&&!handful){
    var pressure=0;
    for(var i=0;i<EN.length;i++){
      var en=EN[i];if(en.dead||en.fall>0||en.stun>.05)continue;
      var rx=en.x-P.x,ry=en.y-P.y;if(Math.abs(rx)>1||Math.abs(ry)>1)continue;
      var d=hyp(rx,ry),near=ET[en.t].r+.61;
      if(d>=near||d<.001)continue;
      var front=(rx*wx+ry*wy)/d;
      if(front>.28&&clearStrike(P.x,P.y,en.x,en.y))pressure+=clamp((near-d)/.33,0,1)*front*(en.t==="brute"?1.42:1);
    }
    speed*=1-Math.min(.84,pressure*.45);
  }
  var old=hyp(vx,vy),tx=speed*wx,ty=speed*wy;
  var turn=old>.01?clamp(1-(vx*wx+vy*wy)/old,0,2):0;
  // A sidestep can change direction immediately. A sprint must brake
  // through a hard corner, especially on rain-slick flagstones.
  var tau=moving?(sprint?.082:jogging?.051:focused?.014:.019):wasFast?.05:wasRunning?.034:.014;
  if(!dest&&jogging&&wasRunning&&old>3.2&&turn>.58){
    var bend=clamp((turn-.58)/1.32,0,1);
    var brake=1-(sprint?.56:.32)*bend;
    tx*=brake;ty*=brake;
    tau*=1-.19*bend;
  }
  if(slick||sand)tau*=1.25;
  if(!jogging&&!wasRunning){
    if(!moving)tau=.006;
    else if(manual)tau=turn>.72?0:tau*.56
  }
  if(P.stumbleT>0||handful)tau=.014;
  if(dest||old<.04&&moving&&!jogging)tau=0;
  if(old<.04&&jogging){vx=wx*Math.min(3.12,speed);vy=wy*Math.min(3.12,speed)}
  // Integral of v(t)=target+(initial-target) exp(-t/tau), independent of frame rate.
  var keep=tau?Math.exp(-dt/tau):0,weight=tau*(1-keep);
  var dx=tx*dt+(vx-tx)*weight,dy=ty*dt+(vy-ty)*weight;
  P.kvx=tx+(vx-tx)*keep;P.kvy=ty+(vy-ty)*keep;
  if(!moving&&hyp(P.kvx,P.kvy)<.055)P.kvx=P.kvy=0;
  var guide=manual&&!focused&&!handful&&!P.strike&&!(P.swing>0||P.shoveT>0||P.stumbleT>0||P.hurtT>0);
  var x=P.x,y=P.y,moved=guide?guidedStride(dx,dy):stride(dx,dy),mx=P.x-x,my=P.y-y;
  var intended=dx*dx+dy*dy,blocked=intended>.00001&&(mx*dx+my*dy)<intended*.25;
  if(Math.abs(mx)<Math.abs(dx)*.12)P.kvx=0;
  if(Math.abs(my)<Math.abs(dy)*.12)P.kvy=0;
  if(sprint&&P.fastT>.14&&old>5.5&&blocked&&!(P.stumbleSafe>0)){
    P.stumbleT=.40;P.stumbleSafe=1.5;P.kvx=P.kvy=P.fastT=0;
    P.sta=Math.max(0,P.sta-11);P.effortT=.6;
    noise(P.x,P.y,10);sfx("tock");SHK=Math.max(SHK,.62);
    say("윽, 부딪혔어!");jogging=sprint=false
  }
  P.fastT=!sprint?0:moved>dt*5.25?(P.fastT||0)+dt:
    old>5.5?Math.max(0,(P.fastT||0)-dt):0;
  if(moving&&P.swing<=0&&P.shoveT<=0&&!focused&&!fpActive()){
    var ta=Math.atan2(wy,wx);
    // Turn toward the velocity through a running corner. Walk taps
    // follow the requested direction even while brushing against a wall.
    if(jogging&&old>2.3&&P.kvx*wx+P.kvy*wy>0)ta=Math.atan2(P.kvy,P.kvx);
    var rate=sprint?12:jogging?16:27;
    P.fa+=clamp(angD(ta,P.fa)*(1-Math.exp(-(rate+6)*dt)),-dt*rate,dt*rate);
  }
  P.mv=moved/Math.max(.001,dt);
  P.running=jogging&&P.mv>.08;P.sprinting=sprint&&P.mv>3.2;
  P.nzR=0;
  if(P.running&&!eagle){
    var drain=(P.sprinting?30:15)*(trait("swift")?.65:1);
    P.sta=Math.max(0,P.sta-drain*dt*(talent("travel",0)?.8:1)*(1+.55*excess+(sand?.18:0)));
    P.effortT=P.sprinting?.42:.21;
  }
  if(moved<=.00015)return;
  var step=P.sneak?.70:P.sprinting?1.18:P.running?1.055:focused?(P.backpedal?.63:.76-.085*Math.abs(P.strafe)):.89;
  var phase=moved*Math.PI/step*(P.backpedal?-1:1);
  P.walkPh=(P.walkPh+phase+Math.PI*2)%(Math.PI*2);
  var nr=P.sneak?.42:P.sprinting?8.8:P.running?5.5:1.85;
  nr*=glass?1.65:brush?1.33:wood?1.19:stone?1.05:sand?.76:1;
  if(P.eq.feet)nr*=1-IT.shoes.qt;
  if(profession("scout"))nr*=.77;if(trait("brave"))nr*=1.28;
  if(rain)nr*=.65;
  if(P.sneak&&talent("quiet",0))nr*=.7;nr*=climateStep()*(1+excess*.26)*skyStepNoise();
  P.nzR=nr;
  P.noiseT-=moved;
  if(P.noiseT<=0){
    P.noiseT=step+Math.max(-step*.6,P.noiseT);
    var stepSound=[P.x,P.y,nr,1];stepSound.foot=true;NZ.push(stepSound);
    foleyWalk(P.sneak?.13:P.sprinting?.81:P.running?.56:.35,wood,stone,sand,glass,brush,rain&&bid[k]<0)
  }
}
function groundedFoe(face,focused){
  var target=null,nearest=finishReach;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(e.dead||!(e.fall>0))continue;
    var dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy);
    if(d>nearest||!visE(e)||!canFinish(e,face,focused?.65:1.08))continue;
    target=e;nearest=d
  }
  return target;
}

/* 한 칸마다 빛의 세기와 시야 기억을 독립적으로 저장한다. 시야가 바뀌는
   주기에만 광선을 추적하며, 카메라 이동과 광량 보간은 렌더링에 맡긴다. */
var visionLight=new Float32Array(NT),visionKnown=new Float32Array(NT),
    visionGame=null,visionPlayer=null,visionStamp=-1,visionBitmap=null,visionEdge=null,visionBruise=null;
// Centre-to-centre DDA with a closed diagonal corner. The destination wall is
// itself visible, but windows with a drawn curtain stop the next step.
function visionClear(px,py,x,y){
  var ix=px|0,iy=py|0,vx=x+.5-px,vy=y+.5-py;
  var stepx=vx<0?-1:1,stepy=vy<0?-1:1;
  var tx=vx?1/Math.abs(vx):Infinity,ty=vy?1/Math.abs(vy):Infinity;
  var ax=vx?Math.abs(ix+(stepx>0?1:0)-px)*tx:Infinity;
  var ay=vy?Math.abs(iy+(stepy>0?1:0)-py)*ty:Infinity;
  while(ix!==x||iy!==y){
    if(Math.abs(ax-ay)<1e-6){
      if(opaque(I(ix+stepx,iy))&&opaque(I(ix,iy+stepy)))return false;
      ix+=stepx;iy+=stepy;ax+=tx;ay+=ty;
    }else if(ax<ay){ix+=stepx;ax+=tx}
    else{iy+=stepy;ay+=ty}
    if((ix!==x||iy!==y)&&opaque(I(ix,iy)))return false;
  }
  return true
}
function visionEmit(x,y,r,amp){
  if(r<=0||hyp(x-P.x,y-P.y)>26+r)return;
  var left=Math.max(0,x-r|0),right=Math.min(MW-1,x+r|0),bottom=Math.min(MH-1,y+r|0);
  for(var j=Math.max(0,y-r|0);j<=bottom;j++)for(var i=left;i<=right;i++){
    var dx=i+.5-x,dy=j+.5-y,d=dx*dx+dy*dy;
    if(d>=r*r)continue;
    var k=I(i,j),v=1-Math.sqrt(d)/r,power=v*v*(3-2*v)*amp;
    if(power>visionLight[k]&&visionClear(x,y,i,j))visionLight[k]=power
  }
}
function visionSources(nk){
  visionLight.fill(0);
  var lr=lightR(),time=G.T*.032;
  if(lr)visionEmit(P.x,P.y,lr+.5,.98+.018*Math.sin(time*17));
  if(nk<.05)return;
  trailLights();
  var scene=streetActive();
  if(scene&&streetLit(scene))visionEmit(scene.point.x,scene.point.y,scene.id==="wick"?8:4.5,.9);
  if(inCave())grottoLamps();
  else{
    var stairs=caveStairs();
    if(stairs)visionEmit(stairs.x,stairs.y,3.25,.67)
  }
  for(var i=0;i<OB.length;i++){
    var obj=OB[i],x=obj.x+.5,y=obj.y+.5;
    if(Math.abs(P.x-x)>25||Math.abs(P.y-y)>25)continue;
    if(obj.t==="campfire"&&obj.fuel>0)visionEmit(x,y,6.5,.94+.06*Math.sin(time*13+i));
    else if(obj.t==="menorah")visionEmit(x,y,4.25,.85);
    else if(obj.t==="holy"&&obj.inv&&obj.inv.length)visionEmit(x,y,2,.58)
  }
  // District lamp posts pick out small, navigable islands at night.
  if(!inCave()){
  for(i=0;i<districtSprites.length;i++){
    var beacon=districtSprites[i];
    if(beacon.t===2||beacon.t===7&&!st[beacon.k])visionEmit(beacon.x,beacon.y,4.85,.96)
  }
  var fires=G.fires||[];
  for(i=0;i<fires.length;i++){
    var b=BL[fires[i].b];
    if(b)visionEmit((b.x0+b.x1+1)*.5,(b.y0+b.y1+1)*.5,Math.max(6,b.x1-b.x0+1),1)
  }
  }
  for(i=0;i<FX.length;i++){
    var f=FX[i];
    if(f.k==="flash")visionEmit(f.x,f.y,8*(1-f.t/f.max),1);
    if(f.k==="ring")visionEmit(f.x,f.y,f.r*.6,.4*(1-f.t/f.max));
    if(f.k==="jar")visionEmit(f.x,f.y,2.5,.85)
  }
}
function visionCast(){
  VST++;
  var px=P.x,py=P.y,nk=nightK(),fog=wxK()==="fog",rain=wxK()==="rain";
  var weather=skyId()==="sDust"&&skyOutside()?.56:fog?.51:rain?.8:1,focus=fightFocused(),scout=profession("scout");
  var reach=Math.max((15-nk*10.3)*weather,lightR()+1.8);
  var cone=(focus?1.19:1.81)+(scout?.13:0)-(P.fear>77?.13:0);
  var rear=focus?1.96:(scout?3.2:2.65);
  if(P.running){cone-=.14;rear=2.12}
  if(talent("quiet",1))reach+=1.5*nk;if(G.flashT>.18)reach=Math.max(reach,9);
  if(P.sleep){reach=2;rear=2}
  var fresh=G!==visionGame||P!==visionPlayer;
  if(fresh){visionGame=G;visionPlayer=P;visionKnown.fill(0);visionStamp=-1}
  visionSources(nk);
  var radius=P.sleep?2:Math.ceil(Math.max(reach,13*weather)),co=Math.cos(P.fa),si=Math.sin(P.fa);
  var left=Math.max(0,(px|0)-radius),right=Math.min(MW-1,(px|0)+radius),bottom=Math.min(MH-1,(py|0)+radius);
  var front=Math.cos(cone),side=Math.cos(cone+.38);
  for(var y=Math.max(0,(py|0)-radius);y<=bottom;y++)for(var x=left;x<=right;x++){
    var dx=x+.5-px,dy=y+.5-py,d=hyp(dx,dy);
    if(d>radius+.1)continue;
    var k=I(x,y),dot=(dx*co+dy*si)/Math.max(d,.001),v=clamp((dot-side)/(front-side),0,1);
    // A lit doorway or fire can be seen beyond the unlit stretch leading to it.
    var range=P.sleep?2:Math.max(reach,visionLight[k]>.18?13*weather:0);
    var limit=Math.min(rear,range)+(Math.max(range-rear,0))*v;
    if(d>limit&&d>1.8||!visionClear(px,py,x,y))continue;
    VIS[k]=VST;seen[k]=1
  }
  // Smooth the perceived shadow only. Creatures disappear immediately on losing sight.
  for(k=0;k<NT;k++){
    visionKnown[k]=VIS[k]===VST?(fresh?1:.8+.2*visionKnown[k]):visionKnown[k]>.01?visionKnown[k]*.56:0
  }
}
function visionGradient(danger){
  var c=document.createElement("canvas");c.width=180;c.height=112;
  var q=c.getContext("2d");q.scale(90,56);
  var g=q.createRadialGradient(1,1,.32,1,1,1.39);
  var rgb=danger?"146,19,24":"7,17,24";
  g.addColorStop(0,"rgba("+rgb+",0)");g.addColorStop(.42,"rgba("+rgb+",.08)");
  g.addColorStop(.7,"rgba("+rgb+",.36)");g.addColorStop(1,"rgba("+rgb+",.91)");
  q.fillStyle=g;q.fillRect(0,0,2,2);return c
}
function visionTone(nk){
  if(!visionBitmap||LC.width!==MW||LC.height!==MH){
    LC.width=MW;LC.height=MH;visionBitmap=lx.createImageData(MW,MH);visionStamp=-1
  }
  if(visionStamp===VST)return;
  visionStamp=VST;
  var bytes=visionBitmap.data,h=hourF(),rain=wxK()==="rain",fog=wxK()==="fog",blood=bloodNight();
  var dawn=clamp(1-Math.abs(h-6.45)/2.65,0,1),sunset=clamp(1-Math.abs(h-19.1)/2.3,0,1);
  var sun=(1-nk)*(dawn*.065+sunset*.155)*(rain||fog?.12:1),night=nk*(blood?.68:.69);
  var home=bid[I(P.x|0,P.y|0)];
  var wx=rain?.19:fog?.12:.012,baseR=blood?48:8,baseG=blood?15:22,baseB=blood?26:36;
  var below=inCave();
  if(below){
    baseR=7;baseG=14;baseB=20;
    sun=0;night=.635;wx=0
  }
  // The light map is projected isometrically. Update the camera footprint
  // with a margin for zoom and look-ahead between two visibility samples.
  var mid=s2w(CW*.5,CH*.5+12*Z),span=Math.ceil(CW/(4*HW)+CH/(4*HH))+8;
  var x0=Math.max(0,(mid[0]|0)-span),x1=Math.min(MW,(mid[0]|0)+span+1);
  var y0=Math.max(0,(mid[1]|0)-span),y1=Math.min(MH,(mid[1]|0)+span+1);
  if(x1<=x0||y1<=y0)return;
  for(var row=y0;row<y1;row++)for(var k=row*MW+x0;k<row*MW+x1;k++){
    var vis=visionKnown[k],known=seen[k],warm=visionLight[k]*(known?.52+.48*vis:0);
    var shade=(known?.245:.415)*(1-vis),dx=k%MW+.5-P.x,dy=(k/MW|0)+.5-P.y;
    if(bid[k]>=0&&bid[k]!==home&&!known)shade+=.035;
    var near=Math.max(0,1-(dx*dx+dy*dy)/12)*vis;
    var dark=(night+wx)*(1-.44*near)*(1-.98*warm);
    var cool=dark+(1-dark)*shade;
    var amber=(.032+.215*nk)*warm+sun*vis;
    if(below){
      cool=known?cool-.149*vis*(1-warm):.92;
      amber=known?warm*(.18+.08*vis):0
    }
    var alpha=clamp(cool+amber,0,.91);
    var mist=0;
    if(!below&&(bid[k]!==home||home<0)){
      var dist=clamp((Math.sqrt(dx*dx+dy*dy)-(fog?1.8:3.6))*(fog?.17:.082),0,1);
      mist=dist*dist*(3-2*dist)*(fog?.61:rain?.285:.152)*(1-.69*nk)*(1-warm*.72);
      alpha=mist+alpha*(1-mist)
    }
    var blend=(1-mist)*amber/Math.max(.001,alpha),haze=mist/Math.max(.001,alpha);
    var i=k*4;
    bytes[i]=baseR+(255-baseR)*blend+(153-baseR)*haze;
    bytes[i+1]=baseG+((below?149:sunset>dawn?123:184)-baseG)*blend+(168-baseG)*haze;
    bytes[i+2]=baseB+(84-baseB)*blend+(174-baseB)*haze;
    bytes[i+3]=alpha*255;
  }
  lx.putImageData(visionBitmap,0,0,x0,y0,x1-x0,y1-y0)
}
function visionPaint(nk){
  visionTone(nk);
  cx.save();
  cx.imageSmoothingEnabled=true;
  // Project at waist height so the lit region follows bodies as well as floor tiles.
  cx.transform(HW,HH,-HW,HH,OX,OY-12*Z);
  cx.drawImage(LC,0,0);cx.restore()
}
function visionVignette(nk){
  if(!visionEdge){visionEdge=visionGradient(false);visionBruise=visionGradient(true)}
  var harm=clamp(P.hurtT*2.2,0,1),danger=Math.max(P.hp<30?(30-P.hp)/34:0,P.fear>75?(P.fear-75)/45:0);
  var beat=1+.18*Math.sin(TM*6);
  cx.save();
  cx.imageSmoothingEnabled=true;
  cx.globalAlpha=clamp(.42+nk*.19+P.fear*.0014,0,.78);
  cx.drawImage(visionEdge,0,0,CW,CH);
  if(harm||danger){
    cx.globalAlpha=clamp(danger*.58*beat+harm,0,1);
    cx.drawImage(visionBruise,0,0,CW,CH)
  }
  cx.restore()
}

// Nearby footsteps suggest an approximate bearing, never a silhouette through a wall.
var visionSound=new Float32Array(12);
function visionHearing(){
  if(P.sleep||OPT.sense===0||G.over||listenState.left>0)return;
  visionSound.fill(0);
  var limit=(wxK()==="rain"?4.7:6.5)*(P.running?.8:1);
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||visE(e)||e.fall>0||!((e.vel||0)>.15||e.grab>0||e.bt>.6||e.wind>0))continue;
    var x=e.x-P.x,y=e.y-P.y,d=hyp(x,y);
    if(d>=limit)continue;
    var a=Math.atan2((x+y)*.5,x-y),key=(Math.round(a*6/Math.PI)+12)%12;
    visionSound[key]=Math.max(visionSound[key],1-d/limit)
  }
  var px=sx(P.x,P.y),py=sy(P.x,P.y)-16*Z,r=clamp(25*Z,42,96);
  cx.save();cx.lineCap="round";
  for(i=0;i<12;i++){
    var power=visionSound[i];if(power<=0)continue;
    var theta=i*Math.PI/6,t=(TM*1.7+i*.22)%1;
    for(var j=0;j<2;j++){
      var radius=r+9*t+j*5;
      cx.beginPath();cx.arc(px,py,radius,theta-.17,theta+.17);
      cx.globalAlpha=(.3+.69*power)*(1-.65*t)*(j?.61:1);
      cx.lineWidth=3.3;cx.strokeStyle="#30231b";cx.stroke();
      cx.lineWidth=1.6;cx.strokeStyle=power>.57?"#ffa882":"#f8deac";cx.stroke()
    }
  }
  cx.restore()
}

/* The streets are baked into the terrain cache. Marks are seeded in world space
   so the same stones, ruts and market debris appear after streaming or loading. */
function streetPatina(q,u,px,py,k,f,x,y){
  if(f===WATER||f>=9||f===FIELD)return;
  var n=mulberry((k*771+G.seed)|0),market=x>=43&&x<=52&&y>=43&&y<=52,paved=f===ROAD,
      hasWall=wallish(st[k+1])||wallish(st[k-1])||wallish(st[k-MW])||wallish(st[k+MW]),
      home=bid[k]>=0,planks=f===WOODF||f===BRIDGE;
  if(!hasWall&&!paved&&n()<.55)return;
  q.save();q.transform(u,u*.5,-u,u*.5,px,py-u*.5);
  function spot(a,b,w,h,c){
    q.fillStyle=c;q.beginPath();q.ellipse(a,b,w,h,0,0,6.29);q.fill()
  }
  function line(a,b,c,d,w,col){
    q.lineWidth=w;q.strokeStyle=col;q.beginPath();q.moveTo(a,b);q.lineTo(c,d);q.stroke()
  }
  function shard(a,b,s,light,dark){
    var d=(n()-.5)*s;
    spot(a+.01,b+.02,s*.64,s*.44,'#25120a62');
    q.fillStyle=dark;q.beginPath();q.moveTo(a-s*.54,b-s*.38);q.lineTo(a+s*.52,b-s*.19);
    q.lineTo(a+s*.38,b+s*.34);q.lineTo(a+d,b+s*.4);q.closePath();q.fill();
    line(a-s*.44,b-s*.37,a+s*.44,b-s*.2,.018,light)
  }
  function trail(a,b){
    q.save();q.translate(a,b);q.rotate((n()-.5)*.7);
    for(var j=0;j<3;j++){
      var dx=j%2?-.085:.085,dy=j*.29;
      spot(dx,dy,.053,.087,"#38211762");spot(dx,dy+.117,.043,.033,"#34201456");
      for(var m=0;m<6;m++)spot(dx+n()*.18-.09,dy+n()*.19-.095,.012,.009,"#4529146f");
    }
    q.restore()
  }
  if(paved){
    // A pair of cart paths crosses the market and continues to each of the gates.
    if(y===47||y===48||x===47||x===48){
      q.save();
      if(y!==47&&y!==48){q.translate(1,0);q.rotate(Math.PI/2)}
      var off=y===47||x===48&&y!==48?.38:.62;
      line(-.015,off,1.015,off,.185,"#2a221e2a");line(0,off,1,off,.068,"#241c194d");
      for(var i=0;i<9;i++){var a=n();line(a,off+.054,a+.052,off+.045,.019,"#f3daa344")}
      q.restore()
    }
    for(i=0;i<3;i++)spot(n(),n(),.05+n()*.42,.05+n()*.13,n()<.6?"#372d242b":"#b9ac8b30");
    if(n()<.17)trail(.33+n()*.34,.14);
    if(market&&(n()<.24||st[k]===FURN)){
      // Crushed grapes, grain and the edges of clay amphorae.
      a=.15+n()*.7;var b=.15+n()*.7,fruit=n()>.52;
      if(fruit)spot(a,b,.21,.18,"#6f1b235e");
      for(i=0;i<12;i++){
        var t=n()*6.29,r=n()*.42,X=a+r*Math.sin(t),Y=b+r*Math.cos(t);
        if(!fruit)line(X,Y,X+.055+n()*.1,Y+.08-n()*.16,.019,i%2?"#d3ac66":"#7d5d39");
        else if(i<8){spot(X,Y,.041,.04,"#43241485");spot(X,Y-.029,.037,.035,i%2?"#713336":"#8e4450");spot(X-.012,Y-.042,.014,.013,"#eda070aa")}
        else shard(X,Y,.07+n()*.1,"#dc9c66","#925035");
      }
    }
  }
  if(!planks&&n()<(hasWall?.36:.17)){
    var ax=n()*.75+.1,ay=n()*.67+.12;
    for(i=0;i<5;i++){
      var bx=ax+(n()-.5)*.26,by=ay+n()*.18;
      line(ax+.012,ay,bx+.012,by,.019,'#fff2c470');
      line(ax,ay,bx,by,i===4?.01:.019,'#492a2280');
      if(i===2)line(ax,ay,ax+.16,ay-.03,.013,'#462f2588');
      ax=bx;ay=by
    }
  }
  if(hasWall){
    var step=[-MW,1,MW,-1];
    for(var d=0;d<4;d++){
      if(wallish(st[k+step[d]])){
        var dy=.19+n()*.25;
        for(i=0;i<4;i++){
          q.fillStyle=home?'#3a291f15':'#35291f1e';
          q.fillRect(0,-.006,1,dy*(1-.22*i))
        }
        if(!home&&n()<.5){
          var pottery=n()<.35;
          for(i=0;i<8;i++)shard(n(),n()*.3,.036+n()*.105,pottery?'#eca576':'#dfc593',pottery?'#9d5133':'#957a56')
        }
      }
      q.translate(1,0);q.rotate(Math.PI/2)
    }
  }else if(!home&&!paved&&f!==SAND&&n()<.55){
    var a=n()*.65+.18,b=n()*.66+.14;
    for(i=0;i<11;i++){
      X=a+n()*.5-.25;Y=b+n()*.5-.25;
      line(X+.022,Y+.019,X+n()*.09,Y-.072,.039,'#49362145');
      line(X,Y,X+n()*.09,Y-.079,.036,['#7d713d','#a38e42','#b28444','#756c37'][i%4])
    }
  }
  q.restore()
}

/* Broken plaster with staggered thin brick underneath, drainage streaks,
   worn skirting and flaked lime. Called only on a cache miss. */
function adobeWear(q,h,style,seed,face,rng){
  q.save();q.beginPath();q.rect(0,-h+4,17,h-4);q.clip();
  var dark=face?'#221821':'#381d14';
  var y=0,base=q.createLinearGradient(0,-h+4,0,0);
  base.addColorStop(0,dark+'70');base.addColorStop(.25,dark+'02');base.addColorStop(.63,dark+'09');base.addColorStop(1,dark+'8a');
  q.fillStyle=base;q.fillRect(0,-h,17,h);
  for(var i=0;i<17;i++){
    var x=rng()*17,w=rng()*2.4+.1,z=-h+4;
    q.fillStyle=dark+'0e';q.fillRect(x,z,w,2+rng()*13);
    q.fillStyle='#ffe5ae14';q.fillRect(x-.21,z,.29,rng()*11)
  }
  for(i=0;i<3;i++){
    var cx=rng()*16,cy=i?-(rng()*24+5):0,hw=i?1+rng()*3:7+rng()*6,hh=i?3+rng()*5:4+rng()*8;
    q.save();q.beginPath();
    for(var j=0;j<19;j++){
      var a=j*6.2832/19,r=.51+rng()*.53;
      q.lineTo(cx+Math.cos(a)*hw*r,cy+Math.sin(a)*hh*r)
    }
    q.closePath();q.strokeStyle='#ffe7b741';q.lineWidth=.66;q.stroke();q.clip();
    q.fillStyle=dark+'62';q.fillRect(0,-h,17,h);
    for(var row=0;row<13;row++)for(x=-3.6*(row%2);x<17;x+=7.3){
      y=-3.4*row-3.4;
      q.fillStyle=['#ab7151ad','#8d6049aa','#ca936b88','#956445af'][Math.floor(rng()*4)];
      if(style===3||style===5)q.fillStyle='#8a7c72ab';
      q.fillRect(x+.14,y+.1,7,3);q.fillStyle='#ffecc461';q.fillRect(x+.14,y+.1,7,.35)
    }
    q.restore()
  }
  if(seed===3||seed===4&&face===0){
    x=3+rng()*11;y=-h+5;
    q.beginPath();q.moveTo(x,y);
    for(i=0;i<6;i++){
      x+=(rng()-.49)*5;y+=1+rng()*3.6;
      q.lineTo(x,y);
      if(i===2){q.lineTo(x-1,y+.7);q.lineTo(x-3,y+.5);q.moveTo(x,y)}
    }
    q.lineWidth=.39;q.strokeStyle=dark+'a0';q.stroke()
  }
  for(i=0;i<60;i++){
    x=rng()*17;y=-rng()*rng()*h;
    q.fillStyle=i%2?'#fce5b951':dark+'5c';q.fillRect(x,y,.12+rng()*.5,.13+rng()*.36)
  }
  q.restore()
}

/* Merchant seals use painted pictograms. The same small board also
   identifies the starting shelter from the street. */
var sealArt={
  home:"M2 10 Q9 1 19 15 L19 5 Q9 19 2 10 Z",
  inn:"M3 5 V16 M17 9 V16 M3 12 H17 M5 9 H7 M9 9 H16",
  synagogue:"M3 6 Q6 5 10 7 Q14 5 17 6 V15 Q14 14 10 16 Q6 14 3 15 Z M10 7 V16",
  tower:"M4 4 V8 H16 V4 M7 8 L5 16 H15 L13 8 M10 4 V7",
  granary:"M10 17 V5 M10 8 L6 5 M10 8 L14 5 M10 12 L5 8 M10 12 L15 8 M10 15 L6 12 M10 15 L14 12",
  carpenter:"M4 15 L13 6 M11 4 L16 9 M4 5 L9 10 M11 12 L15 16",
  smithy:"M2 6 H18 L15 9 H11 V12 L15 15 H6 L9 12 V9 H5 Z",
  fisher:"M4 6 L4 14 Q12 4 17 10 Q12 16 4 6",
  farm:"M5 4 Q16 6 6 15 Q17 12 16 4 M5 16 L12 9",
  shep:"M6 16 L10 6 Q14 2 15 8 Q15 11 12 10"
};
var seals={};
function paintedSeal(type,face,x,y,h){
  if(!sealArt[type])return;
  var p=seals[type];
  if(!p){
    p=seals[type]=document.createElement('canvas');p.width=p.height=84;
    var q=p.getContext('2d');q.scale(4,4);
    q.fillStyle='#3e241a';q.fillRect(0,0,21,21);
    q.fillStyle=type==='home'?'#4c3424':type==='smithy'?'#773e29':'#35454a';q.fillRect(.75,.75,19,19);
    q.strokeStyle='#d3ab66';q.lineWidth=.6;q.strokeRect(1.5,1.5,17,17);
    q.lineJoin='round';q.lineCap='round';q.strokeStyle=type==='home'?'#f0bd68':'#fae2a1';q.lineWidth=type==='home'?1.8:1.45;
    q.stroke(new Path2D(sealArt[type]))
  }
  cx.save();cx.translate(x,y-h+10*Z);cx.transform(face?-Z:Z,.5*Z,0,Z,0,0);
  cx.fillStyle='#34251f86';cx.fillRect(-15,2,13,14);
  cx.drawImage(p,-15.2,1.4,12.7,12.7);cx.restore()
}
/* Flat roofs. Cache the ridged terracotta or swept earth surface and
   corner features as one depth-sorted tile, independent of camera zoom. */
var terraceTiles=new Map();
function terraceTile(x,y,b,opacity){
  var t=b.type,variant=b.id%5,
      reed=t==='granary'||t==='farm'||variant===2,
      red=b.sty===2||t==='inn'||t==='smithy',
      edge=(x===b.x0+1?1:0)+(y===b.y0+1?2:0)+(x===b.x1-1?4:0)+(y===b.y1-1?8:0),
      salt=(hash2(x+5,y)*4)|0,
      deco=edge===3&&(t==="smithy"||variant!==1&&variant!==4)?(t==='smithy'?2:1):edge===12&&variant!==3?3:!OPT.low&&edge===0&&reed&&salt<2?4:0;
  var id=(((red?6+b.sty:b.sty)*16+edge)*4+salt)*5+deco,can=terraceTiles.get(id);
  if(!can){
    can=document.createElement("canvas");can.width=112;can.height=144;
    var q=can.getContext("2d"),r=mulberry(id*731+17),a=stonePalette[b.sty];
    q.setTransform(2.8,1.4,-2.8,1.4,56,74);
    function rect(x,y,w,h,c){q.fillStyle=c;q.fillRect(x,y,w,h)}
    function stroke(u,v,x,y,w,c){
      q.beginPath();q.moveTo(u,v);q.lineTo(x,y);q.strokeStyle=c;q.lineWidth=w;q.stroke()
    }
    rect(-8.72,-8.72,17.44,17.44,red?'#604034':a[1]);
    if(red){
      for(var i=0;i<4;i++){
        var z=-8.5+i*4.25;
        var g=q.createLinearGradient(z,0,z+4.25,0);
        ['#4d302c','#955a43','#b87656','#743d30','#55372c'].forEach(function(c,j){g.addColorStop(j/4,c)});
        rect(z,-8.6,4.32,17.2,g);
        for(var j=0;j<3;j++){
          var offset=-8.45+j*5.65;
          rect(z,offset,4.2,5.5,r()>.52?'#ffbd8b1c':'#4e2b2631');
          rect(z,offset,4.2,.4,'#5e272150');rect(z,offset+.43,4.2,.24,'#ffe2ad73')
        }
      }
    }else {
      rect(-8.55,-8.55,17.1,17.1,['#6356433c','#71645846','#7f6b533b','#977c534c'][salt]);
      for(i=0;i<30;i++){
        var u=r()*16-8.4,v=r()*16-8;
        rect(u,v,r()*.9+.15,.23+r()*.39,i%2?'#ffe8a751':'#593b2c3d')
      }
      if(salt===3&&edge!==0&&r()<.59){
        q.save();q.rotate(((id%5)|0)*Math.PI/2);
        stroke(-5.2,-5,-4,-1.2,.45,'#6341284a');stroke(-4,-1.2,-1.2,.2,.43,'#63412869');
        stroke(-1.2,.2,-.3,3,.32,'#63412869');stroke(-.3,3,3.9,6,.24,'#63412869');
        stroke(-.3,3,2.2,2,.22,'#63412869');q.restore()
      }
    }
    roofWear(q,r,red);
    for(i=0;i<4;i++){
      if(edge&(1<<i)){
        rect(-8.5,-8.5,4.6,17,'#221c1734');rect(-8.5,-8.5,2.1,17,'#241f1b43');
        rect(-8.5,-8.5,.98,17,'#221b1756')
      }
      q.rotate(Math.PI*.5)
    }
    if(deco===4){
      rect(-7,-6.5,14.6,13.5,'#41241070');rect(-7.3,-7.6,14.3,13.4,'#8e542e');
      for(i=0;i<17;i++)rect(-7.1,-7.2+i*.74,13.5,.48,i%2?'#dea658':'#f1c373');
      for(i=0;i<35;i++){
        u=r()*10-5;v=r()*9-5;
        rect(u,v,1.65,1.5,'#81471a');rect(u,v-.45,1.37,1.2,i%2?'#c08130':'#cd8d30')
      }
    }else if(deco===3){
      rect(-7,-7,15,15,'#493629');
      for(i=0;i<5;i++){
        rect(-6.4+i*2.7,-6.4,2.47,13,i%2?'#80512f':'#b17c4c');
        rect(-6.4+i*2.7,-6.4,.24,13,'#dbaf6b')
      }
      for(i=0;i<2;i++)rect(-7,-5.1+i*8.1,14.7,1.3,'#493422')
    }else if(deco){
      q.setTransform(2.8,0,0,2.8,56,74);
      q.beginPath();q.ellipse(1,1,10,5,0,0,6.29);q.fillStyle='#43251950';q.fill();
      var high=deco===2?15:10;
      for(i=0;i<2;i++){
        q.save();q.transform(i?-1:1,.5,0,1,i?6:-6,-3);
        rect(0,-high,6,high,i?a[2]:a[1]);
        for(j=0;j<4;j++){
          rect(j%2?1:0,-high+j*3,4.8,.45,'#47302040');
          rect(j%2?1:0,-high+j*3+.45,4.8,.32,'#f9e3b54b')
        }
        rect(-1,-high-1.6,7,2.8,i?'#633c2a':'#a96839');q.restore()
      }
      q.transform(1,.5,-1,.5,0,-high-8.4);rect(0,0,7,7,'#c9884e');rect(.75,.75,5.5,5.5,'#5b3424');rect(1.15,1.15,4.7,4.7,'#2e2223')
    }
    terraceTiles.set(id,can)
  }
  var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5)-40*Z;
  cx.globalAlpha=opacity;cx.drawImage(can,px-20*Z,py-74/2.8*Z,40*Z,144/2.8*Z);
  cx.globalAlpha=1;
  if(!OPT.low&&x===b.x0+3&&y===b.y0+3&&b.x1-x>=2&&b.y1-y>=2&&
     (t==="inn"||t==="synagogue"||t==="home"||variant===1)){
    terraceAwning(px,py-15*Z,b.id%3,opacity)
  }
  if(!OPT.low&&edge===6&&b.id%4===0){
    propSprite(b.id%2?'jug':'jar',px,py,.84,.95,opacity,12,18,'🏺');
    propSprite('bloom',px-10*Z,py+1.1*Z,.65,.95,opacity,12,13,'🌿')
  }
}

/* A few ragged streamers on the outer market awnings. Never hide a player
   walking behind a stall or draw past the roof footprint. */
function marketFringe(x,y,id,alpha,f){
  cx.save();cx.translate(x,y);cx.scale(Z,Z);cx.globalAlpha=alpha*f;
  cx.translate(1,-9);
  cx.beginPath();cx.moveTo(-15,-27);cx.lineTo(-14,-39);
  cx.strokeStyle='#66472e';cx.lineWidth=1.3;cx.stroke();
  cx.beginPath();cx.moveTo(-15.4,-27);cx.lineTo(-14.4,-39);
  cx.strokeStyle='#e3b57b';cx.lineWidth=.46;cx.stroke();
  cx.beginPath();cx.moveTo(-14,-38);cx.quadraticCurveTo(-11,-48,-4,-48);
  cx.strokeStyle='#603f2a';cx.lineWidth=1.05;cx.stroke();
  var wave=Math.sin(TM*1.54+id.length+x*.0017)*1.3;
  cx.beginPath();cx.moveTo(-7,-46.8);cx.lineTo(-4,-48.6);cx.lineTo(6,-47+wave);cx.lineTo(3,-44+wave);
  cx.lineTo(7,-41+wave);cx.quadraticCurveTo(-2,-40,-7,-43.2);cx.closePath();
  cx.fillStyle=id==='stall0'?'#b77137':id==='stall1'?'#864040':'#306059';cx.fill();
  cx.beginPath();cx.moveTo(-6,-46.4);cx.lineTo(-3,-47.7);cx.lineTo(3.7,-46.4+wave);cx.strokeStyle='#f7cf8b';cx.lineWidth=.49;cx.stroke();
  cx.restore()
}

/* A hand-woven shade cloth, anchored into four posts on the back corner
   of the rooftop terrace. The low height keeps the street below visible. */
var reedShades=[];
function terraceAwning(x,y,index,opacity){
  var pic=reedShades[index];
  if(!pic){
    pic=reedShades[index]=document.createElement("canvas");
    pic.width=240;pic.height=208;
    var g=pic.getContext("2d");g.setTransform(3.2,0,0,3.2,120,144);
    var pairs=[['#6b4336','#aa5c38','#e8bf83'],['#254143','#467274','#ecd4a0'],['#5c272b','#924640','#d7ac65']][index];
    var r=mulberry(index+156);
    function line(x,y,X,Y,w,c){
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    }
    g.fillStyle='#39242056';g.beginPath();g.moveTo(-26,1);g.lineTo(2,-15);g.lineTo(31,0);g.lineTo(3,16);g.closePath();g.fill();
    [[-27,0],[27,0],[0,-13.5],[0,13.5]].forEach(function(p){
      var a=p[0],b=p[1];
      line(a,b,a,b-18,1.49,'#513428');line(a-.28,b,a-.28,b-18,.58,'#be8251');
      line(a,b+1,a,b-1,1.75,'#46261f');line(a,b-1,a,b-2,1.58,'#cc9d65')
    });
    for(var s=0;s<2;s++){
      g.save();g.transform(s?-1:1,.5,0,1,s?27:-27,-18);
      g.fillStyle=pairs[0];g.beginPath();g.moveTo(0,-1);g.lineTo(27,-1);
      for(var i=14;i>=0;i--)g.lineTo(27*i/14,3.8+Math.sin(i*.22)*1.38+r()*1.5);
      g.closePath();g.fill();
      line(0,2.75,27,2.75,.36,pairs[2]);
      for(i=0;i<8;i++){
        var m=1.85+i*3.3;
        line(m,2.85,m,6.4-r()*1.85,.53,pairs[2])
      }
      g.restore()
    }
    for(i=0;i<7;i++){
      var u=27*i/7,v=u+27/7;
      g.beginPath();g.moveTo(u-27,u*.5-18);
      g.quadraticCurveTo(u-13.5,u*.5-21,u,u*.5-31.5);g.lineTo(v,v*.5-31.5);
      g.quadraticCurveTo(v-13.5,v*.5-21,v-27,v*.5-18);
      g.closePath();g.fillStyle=i===1||i===5?pairs[2]:pairs[1];g.fill();
      for(var j=0;j<8;j++){
        var a=u+3.85*r(),t=r()*.9;
        var px=a-27+t*27,py=a*.5-18-t*13.5+Math.sin(t*Math.PI)*1.4;
        line(px,py,px+2,py-1,.34,j%2?'#f8cc814c':'#51352b37')
      }
    }
    for(s=0;s<2;s++){
      var k=s?-1:1;
      line(-27*k,-18,0,-4.5,.6,'#ebb577');
      line(0,-31.5,27*k,-18,.56,'#f3c783')
    }
  }
  cx.globalAlpha=opacity;cx.drawImage(pic,x-37.5*Z,y-45*Z,75*Z,65*Z);cx.globalAlpha=1
}

/* Selection keeps object references, never list indices. Only completed steps
   move inventory. Equipment, range, origin and weight are rechecked per step. */
var panMarks=[],panOrder=[0,0],panSorts=["분류순","무게순","기한순","이름순"];
var panLabels=["","식량","치료","건축","무기","귀중품"];
function panSeconds(t){
  var factor=typeof talent==="function"&&talent("search",0)?.75:1;
  return Math.round(t*factor*100)/100
}
function panName(o){return (o.refuge?refugeName(o):furnishingName(o))+(panLabels[o.label]?' · '+panLabels[o.label]:'')}
function panRows(list,own){
  var order=panOrder[own?0:1];
  return list.map(function(it,i){return {it:it,i:i,c:IT[it.id].c}})
    .filter(function(e){return !own||INVFILTER==='all'||bagKind[e.c]===INVFILTER})
    .sort(function(a,b){
      if(order===1)return itW(b.it)-itW(a.it);
      if(order===2)return (a.it.sp||1e12)-(b.it.sp||1e12);
      if(order===3)return itName(a.it).localeCompare(itName(b.it),'ko');
      return +!!isEq(b.it)-+!!isEq(a.it)||bagOrder[a.c]-bagOrder[b.c]
    })
}
function panBar(own,rows,locked){
  var label=own?'내 가방':LOOT?panName(LOOT):'주변 바닥',side=own?0:1;
  var weight=rows.reduce(function(s,e){return s+itW(e.it)},0);
  var boxes=rows.filter(function(e){return !isEq(e.it)});
  var all=boxes.length&&boxes.every(function(e){return panHas(e.it)});
  var title=locked?'미수색':rows.reduce(function(n,e){return n+(e.it.n||1)},0)+'개 · '+Math.round(weight*10)/10;
  return '<div class="pan-bar"><button class="pan-mark" data-a="panAll" data-i="'+side+'" aria-label="현재 목록 전체 선택" aria-pressed="'+!!all+'" '+(boxes.length?'':'disabled')+'><i></i></button>'+
    '<strong>'+label+'</strong><span>'+title+'</span>'+
    (!own&&LOOT&&!locked?'<button class="pan-label" data-a="panLabel" title="용도 표식 바꾸기">표식</button>':'')+
    (locked?'':'<button class="pan-sort" data-a="panSort" data-i="'+side+'">'+panSorts[panOrder[side]]+' ↓</button>')+'</div>'
}
function panHas(it){return panMarks.some(function(m){return m.it===it})}
function panMark(it,own){
  if(!it||isEq(it))return;
  if(panHas(it))panMarks=panMarks.filter(function(m){return m.it!==it});
  else panMarks.push({it:it,o:own?null:LTAB})
}
function panAvailable(o){
  return o==='floor'?floorItems().map(function(g){return g.it}):
    o&&o.srch&&nearConts().includes(o)?o.inv:[]
}
function panPrune(){
  panMarks=panMarks.filter(function(m){
    return !isEq(m.it)&&(m.o?panAvailable(m.o):P.inv).includes(m.it)
  })
}
function panPlan(){
  var free=capW()*1.3-P.inv.reduce(function(w,it){return w+itW(it)},0),jobs=[];
  // Put away outgoing items before lifting incoming ones to free carrying capacity.
  panMarks.slice().sort(function(a,b){return +!!a.o-+!!b.o}).forEach(function(m){
    if(!m.o&&LOOT&&!LOOT.srch)return;
    var count=m.count||m.it.n||1,unit=itW(m.it)/(m.it.n||1);
    var n=m.o?Math.min(count,Math.floor((free+.00001)/(unit||.001))):count;
    if(n<=0)return;
    var d=Math.min(2.15,.19+.033*n+.095*n*unit)*(P.sneak?1.45:1);
    free+=n*unit*(m.o?-1:1);
    jobs.push({it:m.it,o:m.o||LTAB,out:!m.o,n:n,d:d})
  });
  return jobs
}
function panCaption(batch){
  if(panMarks.some(function(m){return !m.o})&&LOOT&&!LOOT.srch)return '먼저 보관함을 수색하세요';
  if(!batch.length)return '짐을 덜어 주세요';
  var n=0,time=0,put=0;batch.forEach(function(q){n+=q.n;time+=q.d;if(q.out)put+=q.n});
  var shortfall=n<panMarks.reduce(function(v,m){return v+(m.it.n||1)},0);
  var word=put?(put===n?(LOOT?'넣기':'내려놓기'):'교환'):'가져오기';
  return (shortfall?'가능한 ':'')+n+'개 '+word+' · '+panSeconds(time).toFixed(1)+'초'
}
function panQueue(){
  if(P.act||PANEL!=='bag'||P.sleep||G.over)return;
  panPrune();
  if(!panMarks.length)return openInv();
  if(LOOT&&!LOOT.srch&&panMarks.some(function(m){return !m.o}))return toast('수색한 곳이나 바닥을 고르세요');
  var queue=panPlan(),index=0,done=0,target=LTAB,owner=P,x0=P.x,y0=P.y;
  if(!queue.length)return toast('무거운 짐을 덜어 주세요');
  panMarks=[];closePanel();
  function valid(q){
    if(P!==owner||G.over||P.sleep||hyp(P.x-x0,P.y-y0)>.35||isEq(q.it)||q.n>(q.it.n||1))return false;
    if(q.o!=='floor'&&(!q.o.srch||!nearConts().includes(q.o)))return false;
    if(q.out)return P.inv.includes(q.it);
    if(!panAvailable(q.o).includes(q.it))return false;
    return lootPlan([Object.assign({},q.it,{n:q.n})],false).left===0
  }
  function interrupted(){toast('주변 상황이 달라져 옮기기를 멈췄어요','bad')}
  function step(){
    if(index===queue.length){
      toast(done+'개 옮겼어요','good');
      if(!PANEL&&!P.sleep&&!G.over&&panAvailable(target).length)openInv(target);
      return
    }
    var q=queue[index];
    if(!valid(q))return interrupted();
    startAct((index+1)+'/'+queue.length+' · '+IT[q.it.id].n+(q.out?' 내려놓기':' 챙기기'),q.d,function(){
      if(!valid(q))return interrupted();
      var part=lootSplit(q.it,q.n);
      if(part===q.it){
        if(q.out)rmInst(part);
        else if(q.o==='floor')GI.splice(GI.findIndex(function(g){return g.it===part}),1);
        else q.o.inv.splice(q.o.inv.indexOf(part),1)
      }
      if(q.out&&q.o==='floor')GI.push({x:P.x,y:P.y,it:part});
      else transferItem(q.out?q.o.inv:P.inv,part);
      if(!q.out){
        autoHot(part.id);
        if(part.id==='manna'&&q.o==='floor')G.stats.manna=(G.stats.manna||0)+q.n
      }
      CTT=0;WCACHE=invW();HC={};sfx("pick");index++;done+=q.n;step()
    },{nz:P.sneak?1:4,snd:'rustle'})
  }
  step()
}
function panAmount(it,own){
  if(it.n<3||!it.n||isEq(it)||panMarks.length||own&&LOOT&&!LOOT.srch)return "";
  var n=Math.ceil(it.n/2),label=own?(LOOT?"넣기":"내려놓기"):"가져오기";
  return '<div class="pan-amount"><button data-a="panLess" aria-label="하나 줄이기">−</button>'+
    '<b><span>'+n+'</span> / '+it.n+'</b><button data-a="panMore" aria-label="하나 늘리기">+</button>'+
    '<button data-a="panAmount">'+label+'</button></div>'
}
function panInfo(it){
  var m=ROOT.querySelector('.cm');if(m)m.remove();CMI=-1;
  var i=panAvailable(LTAB).indexOf(it);if(i<0)return openInv();
  var d=IT[it.id],stats=[gearEffect(it),itSub(it),Math.round(itW(it)*100)/100+' 무게'].filter(Boolean);
  var card=document.createElement('div');card.className='cm svscroll';
  card.panRef=it;
  card.innerHTML='<div class="ch"><b>'+itemArt(it.id)+escH(itName(it))+(it.n>1?' ×'+it.n:'')+
    '<button data-a="panClose" aria-label="닫기">'+ico("close")+'</button></b>'+
    '<em>'+escH(stats.join(' · '))+'</em>'+escH(d.d||'')+'</div>'+panAmount(it,false)+'<div class="inv-actions">'+
    '<button data-a="lt" data-i="'+i+'">가져오기</button>'+
    (it.n>1?'<button data-a="lt" data-i="'+i+'" data-k="one">한 개만 가져오기</button>':'')+
    '<button data-a="panMark">'+(panHas(it)?'선택 해제':'함께 옮길 물건에 추가')+'</button></div>';
  ROOT.querySelector('.inv-bag').appendChild(card)
}
function pannierKey(k,e){
  if(k==='escape'){
    var menu=ROOT.querySelector('.cm');
    if(menu){menu.remove();CMI=-1;return true}
    if(panMarks.length){panMarks=[];openInv();return true}
  }
  if(k==='e'&&panMarks.length){panQueue();return true}
  return false
}
function pannierAct(a,i,k,el,ev){
  if(PANEL!=='bag')return false;
  var row=el.closest&&el.closest('.bag-row,.cm'),it=row&&row.panRef,own=row&&row.closest('#invBag');
  // Lists can become stale when manna melts or an equipped torch burns out.
  if(it){
    var source=(a==='ia'||own||row.panOwn)?P.inv:panAvailable(LTAB);
    var current=source.indexOf(it);
    if(current<0){openInv();return true}
    if(a==='it'&&ev&&ev.shiftKey){panMove(it,true,true);return true}
    if(a==='lt'){lootTake(current,false,k==='one'||!!(ev&&ev.shiftKey));return true}
    if(a==='ia'&&current!==+i){itAct(current,k);return true}
    if(a==='it'&&current!==+i){openCM(row,current);return true}
  }
  switch(a){
    case 'panLess':case 'panMore':case 'panAmount':
      if(!it||!row)return true;
      var text=row.querySelector(".pan-amount span");
      var count=clamp(+text.textContent+(a==="panMore"?1:a==="panLess"?-1:0),1,it.n||1);
      if(a==="panAmount"){
        if(!row.panOwn&&lootPlan([Object.assign({},it,{n:count})],false).left){
          text.parentNode.classList.add('over');text.parentNode.title='무게 한도 초과';return true
        }
        panMarks=[{it:it,o:row.panOwn?null:LTAB,count:count}];panQueue()
      }else{text.parentNode.classList.remove('over');text.parentNode.title='';text.textContent=count}
      return true;
    case 'panClose':row.remove();CMI=-1;return true;
    case 'panSort':panOrder[+i]=(panOrder[+i]+1)%panSorts.length;break;
    case 'panLabel':if(LOOT&&LOOT.srch)LOOT.label=((LOOT.label||0)+1)%panLabels.length;break;
    case 'panMark':panMark(it,!!own);break;
    case 'panClear':panMarks=[];break;
    case 'panAll':
      var rows=panRows(+i?panAvailable(LTAB):P.inv,!+i).filter(function(e){return !isEq(e.it)});
      var remove=rows.every(function(e){return panHas(e.it)});
      rows.forEach(function(e){if(panHas(e.it)===remove)panMark(e.it,!+i)});
      break;
    case 'panGo':panQueue();return true;
    case 'panInfo':panInfo(it);return true;
    default:return false
  }
  openInv();return true
}
function panMove(it,own,one){
  if(own){
    if(isEq(it))return toast('장착을 해제한 뒤 옮기세요');
    if(LOOT&&!LOOT.srch)return toast('먼저 보관함을 수색하세요');
    lootPut(P.inv.indexOf(it),one,false)
  }else{
    var i=panAvailable(LTAB).indexOf(it);if(i>=0)lootTake(i,false,one)
  }
}
function panBind(list,rows){
  var own=list.id==='invBag',peer=$s(own?'invLoot':'invBag'),drag=null;
  list.querySelectorAll('.bag-row').forEach(function(row,i){
    row.panRef=rows[i].it;
  });
  function clean(){
    if(!drag)return;
    if(drag.tag)drag.tag.remove();
    peer.classList.remove('pan-target');
    drag.el.classList.remove('pan-drag');drag=null
  }
  list.addEventListener('contextmenu',function(e){
    var row=e.target.closest('.bag-row');if(!row)return;
    e.preventDefault();clean();
    if(!own)return panInfo(row.panRef);
    var i=P.inv.indexOf(row.panRef);if(i>=0)openCM(row,i)
  });
  list.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return;
    var el=e.target.closest('.bag-row');if(!el)return;
    clean();el.setPointerCapture(e.pointerId);drag={el:el,id:e.pointerId,x:e.clientX,y:e.clientY,it:el.panRef}
  });
  list.addEventListener('pointermove',function(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!(e.buttons&1)){clean();return}
    if(!drag.tag){
      if(hyp(drag.x-e.clientX,drag.y-e.clientY)<5)return;
      drag.el.classList.add('pan-drag');
      drag.tag=document.createElement('div');drag.tag.className='pan-ghost';
      drag.tag.innerHTML=itemArt(drag.it.id)+escH(itName(drag.it));
      ROOT.querySelector('.inv-bag').appendChild(drag.tag)
    }
    var frame=ROOT.querySelector('.inv-bag').getBoundingClientRect();
    var x=ROT?e.clientY-frame.top:e.clientX-frame.left,y=ROT?frame.right-e.clientX:e.clientY-frame.top;
    drag.tag.style.left=x+8+'px';drag.tag.style.top=y+6+'px';
    var under=document.elementFromPoint(e.clientX,e.clientY);
    peer.classList.toggle('pan-target',!!(under&&peer.contains(under)))
  });
  list.addEventListener('pointerup',function(e){
    if(!drag||drag.id!==e.pointerId)return;
    var d=drag,under=document.elementFromPoint(e.clientX,e.clientY);clean();
    if(d.tag){
      var block=function(ev){ev.stopImmediatePropagation();ev.preventDefault()};
      d.el.addEventListener("click",block,true);
      setTimeout(function(){d.el.removeEventListener("click",block,true)},0)
    }
    if(!d.tag||!under||!peer.contains(under))return;
    e.preventDefault();panMove(d.it,own,e.shiftKey)
  });
  list.addEventListener('pointercancel',clean);
  list.addEventListener('lostpointercapture',clean)
}

/* 식수 · 불씨 · 배탈. 음식과 물통 자체에 남는 상태와 사람의 상태를 분리한다. */
var provisionFocus=null,provisionWarningItem=null;
function provisionState(){
  var life=profile().deaths||0,p=G.ev.provision;
  if(!p||p.life!==life)p=G.ev.provision={life:life,ill:0,auto:false};
  return p
}
function provisionTime(v){
  v=Math.max(1,Math.ceil(v));return (v>=60?Math.floor(v/60)+"시간 ":"")+(v%60?v%60+"분":"")
}
function provisionIll(minutes){
  var p=provisionState(),scale=challenge()==="story"?.55:challenge()==="hard"?1.2:1;
  p.ill=Math.min(720,p.ill+minutes*scale);
  P.fear=Math.min(100,P.fear+4);say("속이 좋지 않아…");
  toast("배탈 · "+provisionTime(p.ill)+" 동안 수분과 기력이 빨리 줄어요.","bad")
}
function provisionDrain(it,n){
  it.c=Math.max(0,(it.c||0)-n);
  if(!it.c)delete it.bad
}
function provisionWater(){
  var w={good:0,bad:0,poison:0,free:0};
  waterCont().forEach(function(it){w[it.bad?"bad":"good"]+=it.c||0;if(it.bad===2)w.poison+=it.c||0;w.free+=IT[it.id].cap-(it.c||0)});
  return w
}
function provisionTick(dt,gm){
  wellTick();
  var p=provisionState();
  if(p.ill>0){
    var elapsed=Math.min(gm,p.ill);
    p.ill=Math.max(0,p.ill-gm*(P.sleep?1.75:1));
    P.thi=Math.max(0,P.thi-elapsed*(P.sleep?.015:.043));
    if(!P.sleep)P.ene=Math.max(0,P.ene-elapsed*.022);
    if(!p.ill)toast("배탈이 나았어요.","good")
  }
  if(p.auto&&P.thi<22&&!P.sleep&&!P.act&&!G.over){
    var it=P.inv.find(function(it){return IT[it.id].c==="d"&&it.c>0&&!it.bad});
    if(it){
      provisionDrain(it,1);P.thi=Math.min(100,P.thi+28);sfx("drink");
      toast("식수를 마셨어요 · 남은 식수 "+provisionWater().good+"회")
    }
  }
}
function provisionMood(M){
  if(provisionState().ill>0)M.push(["🤢","배탈",2])
}
function provisionInfo(){
  var p=provisionState(),w=provisionWater();
  return '<button class="pv-summary" data-a="provision"><strong>식수와 불씨　›</strong><span>식수 '+w.good+'회　처리 전 '+w.bad+'회</span>'+
    (p.ill?'<em>배탈 · '+provisionTime(p.ill)+' 남음</em>':'')+'</button>'
}
function provisionWarning(it,reason){
  if(P.act||P.sleep||G.over)return;
  provisionWarningItem=it;
  var liquid=IT[it.id].c==="d",msg=liquid?"화덕이나 모닥불에서 끓이면 마실 수 있어요. 탁한 물은 농사에도 쓸 수 있어요.":
    spoiled(it)?"상한 음식은 포만감도 적게 채워요.":"화덕이나 모닥불에서 익혀 드세요.";
  layer("provisionWarning",win("S",reason,"",'<div class="pv-warning"><b>'+escH(itName(it))+'</b><p>'+msg+'</p><p>지금 '+(liquid?"마시면":"먹으면")+' 배탈이 나서 수분과 기력이 빨리 줄어요.</p></div>',
    '<button class="bt p" data-a="close">취소</button><button class="bt" data-a="provRisk">그래도 '+(liquid?"마시기":"먹기")+'</button>'))
}
/* 화덕은 사용한 만큼만 연료를 소모하고 모닥불은 시간에 따라 계속 탄다. */
function provisionFuel(o){return o?(o.fuel==null&&o.t==="oven"?120:Math.max(0,o.fuel||0)):0}
function provisionBy(o){
  return !!o&&OB[oid[I(o.x,o.y)]]===o&&lootReach(o.x+.5,o.y+.5,2.2)
}
function provisionHeat(min,focus,duration){
  // Burning campfires must also last for the queued cook time.
  function enough(o){
    var reserve=o.t==="campfire"&&duration?(duration+.1)*GMS:0;
    return provisionFuel(o)>=min+reserve
  }
  if(focus&&(focus.t==="oven"||focus.t==="campfire")&&provisionBy(focus)&&enough(focus))return focus;
  var best=null,dist=Infinity,px=P.x|0,py=P.y|0;
  for(var y=py-2;y<=py+2;y++)for(var x=px-2;x<=px+2;x++){
    if(!inb(x,y))continue;
    var o=OB[oid[I(x,y)]];
    if(!o||(o.t!=="oven"&&o.t!=="campfire")||!enough(o))continue;
    var d=hyp(x+.5-P.x,y+.5-P.y);
    if(d<dist&&provisionBy(o)){best=o;dist=d}
  }
  return best
}
function provisionBurn(n,selected){
  var o=selected||provisionHeat(n);
  if(!provisionBy(o)||provisionFuel(o)<n)return false;
  o.fuel=provisionFuel(o)-n;return true
}
function provisionCheck(r,req,runs,selected){
  var active=selected||provisionHeat(30,null,r.t),o=active||provisionHeat(0),n=Math.floor(provisionFuel(o)/30);
  return req(!!active,itemArt("campfire"),o?OT[o.t].n:"화덕 또는 모닥불",o?(active?"불씨 "+n+" / "+(runs||1)+"회":"연료 부족"):"곁으로 이동")+
    (o?'<button class="pv-link" data-a="provision">불씨 보충 · 식수 관리　›</button>':'')
}
function provisionContext(k,A){
  if(!A.length)return;
  var o=OB[oid[k]];
  if(o&&(o.t==="oven"||o.t==="campfire")){
    var n=Math.floor(provisionFuel(o)/30),label="불씨 "+n+"회 · 물 끓이기";
    if(n<1)label="불씨 보충하기";
    var a={lb:label,ic:"🔥",fn:fuelF(o)};
    if(o.t==="campfire"&&A[A.length-1].lb.indexOf("장작 넣기")===0)A.pop();
    A.splice(n?1:0,0,a);
  }
  else if(!st[k]&&fl[k]===WATER)A[0].lb="강물 긷기 · 탁함"
}
function provisionSource(ref){
  if(typeof ref==="number"){
    var x=ref%MW,y=ref/MW|0;
    if(!inb(x,y)||fl[ref]!==WATER||!lootReach(x+.5,y+.5,2.2))return null;
    return {ref:ref,n:"강물",bad:1,left:Infinity}
  }
  if(!provisionBy(ref))return null;
  if(ref.t==="well"&&!ref.dry){
    var poisoned=wellPoisoned();
    return {ref:ref,n:poisoned?"독이 든 우물":"우물",bad:poisoned?2:0,left:Infinity}
  }
  if(ref.t==="barrel"&&ref.w>=1)return {ref:ref,n:rainName(ref),bad:1,left:Math.floor(ref.w)};
  return null
}
function provisionFind(ref){
  var s=provisionSource(ref);
  if(s)return s;
  var px=P.x|0,py=P.y|0;
  for(var y=py-1;y<=py+1;y++)for(var x=px-1;x<=px+1;x++){
    if(!inb(x,y))continue;
    var k=I(x,y),r=provisionSource(fl[k]===WATER?k:OB[oid[k]]);
    if(r&&(!s||s.bad>r.bad))s=r
  }
  return s
}
function provisionRoom(it,s){
  return it.c&&(it.bad||0)!==s.bad?0:IT[it.id].cap-(it.c||0)
}
function provisionFill(ref,mode){
  var s=provisionSource(ref);if(!s)return;
  var drink=mode!=="fill",fill=mode!=="drink";
  if(drink&&s.bad===2)return toast("독이 든 물은 바로 마실 수 없어요.","bad");
  var bottles=waterCont().filter(function(it){return provisionRoom(it,s)>0});
  if(!drink&&!bottles.length)return;
  closePanel();startAct(drink?"물 마시는 중":"물 긷는 중",1.35,function(){
    var src=provisionSource(ref);
    if(!src)return toast("물을 길을 수 없어요.","bad");
    if(drink&&src.bad===2)return toast("우물이 오염되어 마시기를 멈췄어요.","bad");
    var used=0;
    if(drink){
      used++;P.thi=src.bad?Math.min(100,P.thi+28):100;
      if(src.bad)provisionIll(360)
    }
    if(fill)bottles.forEach(function(it){
      if(P.inv.indexOf(it)<0)return;
      var add=Math.min(provisionRoom(it,src),src.left-used);
      if(add<=0)return;
      it.c=(it.c||0)+add;used+=add;
      if(src.bad)it.bad=src.bad;else delete it.bad
    });
    if(ref.t==="barrel")ref.w-=used;
    WCACHE=invW();CTT=0;sfx("drink");
    if(!drink||!src.bad)toast(src.n+" · "+(drink?"갈증 해소":"")+(used>Number(drink)?" 물 "+(used-Number(drink))+"회분 보충":""))
  },{snd:"gulp",si:.6})
}
function provisionOpen(ref){
  if(!G||!P||P.sleep||G.over)return;
  if(P.act)return toast("먼저 하던 일을 마치세요.");
  var w=provisionWater(),p=provisionState(),s=provisionFind(ref);
  var cost=Math.ceil(w.bad/5),hot=provisionHeat(Math.max(1,cost)*30,ref,2.4);
  var stove=hot||provisionHeat(0,ref),fuel=Math.floor(provisionFuel(stove)/30);
  var cap=s?waterCont().reduce(function(n,it){return n+provisionRoom(it,s)},0):0;
  provisionFocus={ref:s?s.ref:null,stove:stove,cost:cost};
  function button(k,n,disabled,on){
    return '<button data-a="provDo" data-k="'+k+'" class="bt'+(on?" p":"")+'"'+(disabled?" disabled":"")+'>'+n+'</button>'
  }
  var body='<div class="pv-grid"><section class="svscroll"><h3>물통</h3><div class="pv-meters"><b>식수 '+w.good+'회</b><b>처리 전 '+w.bad+'회</b><b>빈자리 '+w.free+'회</b></div>'+
    button("auto","자동 음수　"+(p.auto?"켜짐":"꺼짐"),false,p.auto)+'<p>자동 음수를 켜면 수분이 22 미만일 때 식수만 마셔요.</p>';
  if(s){
    body+='<h3>'+s.n+(s.left<Infinity?" · "+s.left+"회 남음":"")+'</h3>';
    if(s.bad===2)body+='<p class="pv-caution">바로 마실 수 없어요. 빈 물통에 담고 정수하거나 끓이세요.</p>';
    else if(s.bad)body+='<p class="pv-caution">탁한 물은 그냥 마시면 배탈이 나요.</p>';
    if(!s.bad)body+=button("both","마시고 채우기",false,true);
    body+=button("fill","물만 긷기 · "+Math.min(cap,s.left)+"회",!cap,s.bad&&cap);
    if(s.bad!==2)body+=button("drink",s.bad?"그대로 마시기 · 배탈":"물만 마시기");
    if(!cap)body+='<p>빈 물통이나 수질이 같은 물통이 필요해요.</p>'
  }else body+='<p>오염된 우물물은 정수하거나 끓여야 해요. 강물과 빗물도 탁해요.</p>';
  if(wellWarning())body+='<p class="pv-caution">'+wellMessage()+'</p>';
  var target=filterTarget(),stones=cnt("purifier");
  body+='</section><section class="svscroll"><h3>정화석 · '+stones+'개</h3>';
  if(w.poison)body+='<p class="pv-caution">독이 든 물 '+w.poison+'회분 · 먼저 정수합니다.</p>';
  body+=button("filter","한 통 정수"+(target?" · "+target.c+"회분":"")+" (정화석 1개)",!stones||!target,!!(stones&&target&&!hot));
  if(!stones)body+='<p>집의 궤, 여관, 회당에서 찾아보세요.</p>';
  body+='<h3>'+(stove?OT[stove.t].n+" · 불씨 "+fuel+"회":"화덕과 모닥불")+'</h3>'+
    button("boil","물 모두 끓이기"+(cost?" · 불씨 "+cost+"회":""),!cost||!hot,true);
  if(stove){
    if(cost&&!hot)body+='<p class="pv-caution">끓일 동안 유지될 불씨가 부족해요.</p>';
    var sticks=P.inv.some(function(it){return it.id==="stick"&&!isEq(it)});
    body+=button("stick","막대기 1개 · +3회",!sticks||fuel>=48)+button("log","통나무 1개 · +16회",!cnt("log")||fuel>=48);
    body+='<p>조리 1회에 불씨 1회분을 써요. 손에 든 막대기는 남겨 둬요.'+(stove.t==="campfire"?" 모닥불은 시간이 지나도 타요.":"")+'</p>'
  }else body+='<p>불 가까이에서 물을 끓일 수 있어요. 독이 든 물은 정수하거나 끓이기 전에는 요리와 농사에도 쓸 수 없어요.</p>';
  if(w.bad)body+=button("empty","처리 전 물 전부 비우기");
  if(p.ill)body+='<p class="pv-caution">배탈 · '+provisionTime(p.ill)+' 남음. 자거나 우슬초 꿀차를 마시면 빨리 나아요.</p>';
  body+='</section></div>';
  layer("provision",win("C pv-panel","식수와 불씨","수분 "+Math.round(P.thi)+" / 100",body,
    '<button class="bt" data-a="char">건강</button><button class="bt" data-a="craft">요리 · 제작</button><button class="bt p" data-a="close">닫기</button>'))
}
function provisionAct(a,i,k){
  if(a==="provision"||a==="mood"&&k==="배탈"){provisionOpen();return true}
  if(a==="provRisk"&&PANEL==="provisionWarning"){
    var it=provisionWarningItem;provisionWarningItem=null;closePanel();
    if(it&&P.inv.indexOf(it)>=0){if(IT[it.id].c==="d")drinkIt(it,true);else eatIt(it,true)}
    return true
  }
  if(a!=="provDo"||PANEL!=="provision"||!provisionFocus)return false;
  var f=provisionFocus,o=f.stove,p=provisionState();
  if(k==="auto"){p.auto=!p.auto;provisionOpen(f.ref==null?o:f.ref);return true}
  if(P.act||P.sleep||G.over)return true;
  if(k==="fill"||k==="drink"||k==="both"){provisionFill(f.ref,k);return true}
  if(k==="filter"){purifySkin();return true}
  if(k==="empty"){
    closePanel();startAct("처리 전 물 비우는 중",.9,function(){
      waterCont().forEach(function(it){if(it.bad)provisionDrain(it,it.c)});
      WCACHE=invW();toast("처리 전 물을 비웠어요.")
    });return true
  }
  if(!provisionBy(o))return true;
  if(k==="boil"){
    var water=waterCont().filter(function(it){return it.bad&&it.c>0});
    if(!water.length||!f.cost||provisionFuel(o)<30*f.cost)return true;
    closePanel();startAct("물 끓이는 중",2.4,function(){
      var count=water.reduce(function(n,it){return n+(P.inv.indexOf(it)>=0&&it.bad?it.c:0)},0);
      if(!count||!provisionBurn(Math.ceil(count/5)*30,o))return toast("물통과 불씨를 확인하세요.","bad");
      water.forEach(function(it){if(P.inv.indexOf(it)>=0)delete it.bad});
      toast("식수 "+count+"회분을 준비했어요.","good");sfx("drink");CTT=0
    },{snd:"fire",si:.9,nz:2});return true
  }
  if(k==="stick"||k==="log"){
    closePanel();startAct("불씨 보충 중",1.25,function(){
      var fuel=P.inv.find(function(it){return it.id===k&&!isEq(it)});
      if(!provisionBy(o)||!fuel||provisionFuel(o)>=1440)return;
      take1(fuel);o.fuel=Math.min(1440,provisionFuel(o)+(k==="stick"?90:480));CTT=0;sfx("fire");
      toast("불씨 "+Math.floor(o.fuel/30)+"회분 남음","good")
    },{snd:"rustle",si:.8,nz:2})
  }
  return true
}

/* 한 지붕 아래. 동료와 공동 식량, 일터의 물자와 근무 기록은 성읍에 남는다. */
var settlerTypes=[
  {name:"나아마",trade:"농부",site:"granary",icon:"barley",color:"#b6db91",tint:"rgba(111,163,51,.24)",
    line:"곳간은 텅 비었지만 자루 귀퉁이에서 씨앗을 찾았어요. 뿌릴 땅만 있으면 돼요.",
    work:"곡식 선별",goods:[["barley",3],["lentil",1]],extra:"barley"},
  {name:"엘람",trade:"대장장이",site:"smithy",icon:"hammer",color:"#edbb80",tint:"rgba(178,73,24,.31)",
    line:"무너진 지붕의 못도 다시 펼 수 있습니다. 밤이 오기 전에 문부터 살펴봅시다.",
    work:"자재 손질",goods:[["nails",4],["plank",1]],extra:"plank"},
  {name:"아비야",trade:"약초꾼",site:"inn",icon:"hyssop",color:"#87d9d5",tint:"rgba(29,136,158,.34)",
    line:"맡아 보세요. 우슬초 향이에요. 아직 이 골목 어디엔가 약초가 남아 있어요.",
    work:"약초 손질",goods:[["hyssop",1],["bandage",1]],extra:"bandage"}
];
var settlerJobs={work:"본업",guard:"불침번",rest:"휴식"};
function settlerCell(p){return I(p.x|0,p.y|0)}
function settlersHome(){
  var b=BL[G.home];
  return !!b&&P.x>b.x0+1&&P.x<b.x1&&P.y>b.y0+1&&P.y<b.y1
}
function settlersStart(){
  if(!G||!P||!BL[G.home])return;
  if(G.ev.camp){if(!G.ev.camp.expiry)G.ev.camp.expiry=[];return}
  var origin=journeyRoom(BL[G.home])||P,from=settlerCell(origin);
  var c=G.ev.camp={crew:[],meals:0,expiry:[],stock:{},last:G.T,log:[]};
  // Prefer a workplace with an unlocked route. No extra randomness in map generation.
  settlerTypes.forEach(function(t,i){
    var room,at,used=c.crew.map(function(m){return m.room});
    function score(b){return (b.type===t.site?0:100)+hyp(b.x0-origin.x,b.y0-origin.y)}
    var rooms=BL.filter(function(b){return b.id!==G.home&&!b.burnt&&used.indexOf(b.id)<0&&BNAME[b.type]})
      .sort(function(a,b){return score(a)-score(b)});
    for(var r=0;r<rooms.length;r++){
      var p=journeyRoom(rooms[r]);if(!p||!journeyRoute(from,settlerCell(p),false))continue;
      room=rooms[r];at=p;break
    }
    if(at)c.crew.push({id:i,room:room.id,x:at.x,y:at.y,state:"wait",job:"work",hp:85,trust:30,ate:false,miss:0,step:0})
  })
}
function settlersReserved(k){
  var c=G&&G.ev.camp;
  return !!(c&&c.crew.some(function(m){return settlerCell(m)===k||m.slot===k}))
}
function settlersBed(m){
  var b=BL[G.home],j=G.ev.journey,from=settlerCell(m),best=null,dist=-1;
  for(var y=b.y0+1;y<b.y1;y++)for(var x=b.x0+1;x<b.x1;x++){
    var k=I(x,y);
    if(solid(k)||settlersReserved(k)||j&&settlerCell(j.base)===k||isDoorish(st[k]))continue;
    var d=hyp(x+.5-P.x,y+.5-P.y);
    for(var a=0;a<4;a++)if(isDoorish(st[I(x+D8[a][0],y+D8[a][1])]))d-=2;
    G.ev.camp.crew.forEach(function(other){if(other!==m&&hyp(x+.5-other.x,y+.5-other.y)<1.15)d-=2});
    if(d<dist)continue;
    var path=journeyRoute(from,k,false);
    if(path&&!path.some(function(p){return solid(settlerCell(p))})){best={k:k,path:path};dist=d}
  }
  return best
}
function settlersLog(s,warn){
  var c=G.ev.camp;
  c.log.unshift(day()+"일 "+clock24()+"　"+s);if(c.log.length>6)c.log.pop();
  if(!P.sleep)toast(s,warn?"bad":"good")
}
function settlersFeed(){
  var c=G.ev.camp,hungry=[];
  var dawn=Math.floor((G.T-360)/DAYMIN)*DAYMIN+360;
  // Meals retain the donor's expiration time. Use the oldest portion first.
  var waste=0;
  while(c.expiry.length&&c.expiry[0]<dawn){c.expiry.shift();c.meals--;waste++}
  if(waste)settlersLog("공동 식량 "+waste+"끼가 상했어요.",true);
  c.crew.filter(function(m){return m.state==="home"}).sort(function(a,b){return b.miss-a.miss||a.hp-b.hp})
    .forEach(function(m){
      var t=settlerTypes[m.id];
      m.ate=c.meals>0;
      if(m.ate){
        c.meals--;if(c.expiry.length)c.expiry.shift();m.miss=0;m.hp=Math.min(100,m.hp+(m.job==="rest"?33:6));m.trust=Math.min(100,m.trust+9)
      }else{
        m.miss++;m.hp=Math.max(5,m.hp-14);m.trust=Math.max(0,m.trust-18);
        if(m.miss>=3){
          m.state="wait";m.room=G.home;m.job="rest";delete m.slot;delete m.path;
          settlersLog(t.name+" · 세 끼를 굶고 일을 그만뒀어요. 집에서 다시 말을 걸어 보세요.",true)
        }else hungry.push(t.name)
      }
    });
  if(hungry.length)settlersLog(hungry.join(" · ")+" 식사 부족으로 일을 쉬어요.",true)
}
function settlersFit(m){return m.ate&&m.hp>=30&&m.trust>=15}
function settlersGoods(m){
  var t=settlerTypes[m.id],out={};
  t.goods.forEach(function(q){out[q[0]]=q[1]});if(m.trust>=65)out[t.extra]++;
  return out
}
function settlersList(o){
  return Object.keys(o).filter(function(id){return o[id]>0}).map(function(id){return IT[id].n+" ×"+o[id]}).join(" · ")
}
function settlersFinish(time){
  var c=G.ev.camp,res={};
  c.crew.forEach(function(m){
    if(m.state!=="home"||m.job!=="work"||!settlersFit(m)||time<m.since+240)return;
    var goods=settlersGoods(m);
    Object.keys(goods).forEach(function(id){var n=goods[id];res[id]=(res[id]||0)+n;c.stock[id]=(c.stock[id]||0)+n});
    m.hp=Math.max(5,m.hp-7)
  });
  if(Object.keys(res).length)settlersLog("집에 도착한 물자 · "+settlersList(res))
}
function settlersMarch(m,dt){
  var c=G.ev.camp,t=settlerTypes[m.id],follow=m.state==="follow";
  if(follow&&m.life!==(profile().deaths||0)){
    // Keep the survivor where the escort was interrupted, rather than letting
    // a new character's spawn pull them across the entire map.
    m.state="wait";m.room=bid[settlerCell(m)];delete m.path;m.walk=false;return
  }
  var path=m.path;
  if(follow){
    var tail=path[path.length-1]||m;
    if(hyp(tail.x-P.x,tail.y-P.y)>.13)path.push({x:P.x,y:P.y})
  }
  var spend=dt*(P.sleep?16:1)*(follow?clamp(3.5+.18*path.length,3.5,9):2.35);
  var moved=0;
  // The route is a trail of positions the player actually crossed, as for Talia.
  while(path.length&&spend>0&&(!follow||path.length>9||hyp(P.x-m.x,P.y-m.y)>1.16)){
    var p=path[0],dx=p.x-m.x,dy=p.y-m.y,d=hyp(dx,dy);
    if(d<.001){path.shift();continue}
    var v=Math.min(spend,d);m.x+=dx*v/d;m.y+=dy*v/d;m.fa=Math.atan2(dy,dx);
    moved+=v;spend-=v;if(v===d)path.shift()
  }
  m.step=(m.step+moved*3.55)%(Math.PI*2);m.walk=moved>0;
  if(follow&&settlersHome()&&hyp(m.x-P.x,m.y-P.y)<1.75){
    m.state="home";m.since=G.T;m.room=G.home;m.ate=true;m.miss=0;
    var bed=settlersBed(m);m.path=bed?bed.path:[{x:P.x,y:P.y}];m.slot=bed?bed.k:settlerCell(P);
    sfx("lvl");settlersLog(t.name+" · 집에 도착했어요. 지도에서 공동체를 열어 식량을 나누세요.");
    if(!m.first){addXP("faith",8);m.first=true}
    saveGame()
  }else if(!follow&&!path.length){m.walk=false;delete m.path}
}
function settlersWatch(c,m){
  var guard=m.job==="guard"&&settlersFit(m)&&nightK()>.45&&G.T>=(m.next||0),closest=null,d=guard?4.6:1.18;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(e.dead||e.fall>0||e.stun>0||Math.abs(e.x-m.x)>d)continue;
    var r=hyp(e.x-m.x,e.y-m.y);
    if(r<d&&clearStrike(m.x,m.y,e.x,e.y)){d=r;closest=e}
  }
  var t=settlerTypes[m.id];
  if(closest&&guard){
    m.fa=Math.atan2(closest.y-m.y,closest.x-m.x);
    m.next=G.T+(m.trust>=65?17:25);
    closest.stun=closest.t==="brute"?.55:1.25;closest.wind=closest.lunge=closest.grab=0;
    closest.kx=Math.cos(m.fa)*4;closest.ky=Math.sin(m.fa)*4;
    m.hp=Math.max(5,m.hp-2);
    if(VIS[settlerCell(m)]===VST){
      sfxAt("sling",m.x,m.y,.6);FX.push({k:"ring",x:closest.x,y:closest.y,t:0,max:.47,c:"134,220,197",r:.85})
    }
    if(P.sleep&&settlersHome())wake(t.name+"의 외침에 잠에서 깼어요!")
  }else if(closest&&G.T>=(m.hurt||0)){
    m.hp=Math.max(5,m.hp-12);m.hurt=G.T+55;
    if(G.T>=(c.warning||0)){c.warning=G.T+100;settlersLog("집 안에 무리가 들었어요. "+t.name+" 부상!",true)}
    if(P.sleep&&settlersHome())wake("집에 무리가 들이닥쳤어요!")
  }
}
function settlersTick(dt,gm){
  if(inCave())return;
  var c=G.ev.camp;if(!c||G.over)return;
  if(!c.expiry)c.expiry=[];
  var prev=c.last;c.last=G.T;
  if(Math.floor((prev-360)/DAYMIN)!==Math.floor((G.T-360)/DAYMIN))settlersFeed();
  if(Math.floor((prev-1080)/DAYMIN)!==Math.floor((G.T-1080)/DAYMIN))settlersFinish(Math.floor((G.T-1080)/DAYMIN)*DAYMIN+1080);
  var check=G.T>=(c.scan||0);if(check)c.scan=G.T+1.1;
  for(var i=0;i<c.crew.length;i++){
    var m=c.crew[i];
    if(m.path)settlersMarch(m,dt);
    if(!check)continue;
    if(m.state==="wait"&&!m.seen&&VIS[settlerCell(m)]===VST&&hyp(P.x-m.x,P.y-m.y)<5){
      m.seen=true;toast(settlerTypes[m.id].name+"  “여기예요! 잠깐 이야기 나눌 수 있을까요?”")
    }
    if(m.state==="home")settlersWatch(c,m)
  }
}
function settlersNear(m){return hyp(m.x-P.x,m.y-P.y)<1.86&&clearStrike(P.x,P.y,m.x,m.y)}
function settlersContext(C){
  if(inCave())return;
  var c=G.ev.camp;if(!c||P.sleep||G.over)return;
  c.crew.forEach(function(m,i){
    if(!settlersNear(m))return;
    var t=settlerTypes[m.id];
    C.push({sc:m.state==="wait"?-.22:2.2,a:[{lb:t.name+(m.state==="wait"?" · 대화":" · 공동체"),ic:itemArt(t.icon),cell:settlerCell(m),fn:function(){settlersOpen(i)}}]})
  })
}
function settlersCollect(dl){
  var c=G.ev.camp;if(!c)return;
  c.crew.forEach(function(m,i){
    if(VIS[settlerCell(m)]===VST&&hyp(m.x-P.x,m.y-P.y)<19)dl.push(hyp(m.x-P.x,m.y-P.y)<.62?P.x+P.y-.025:m.x+m.y-.005,11,i)
  })
}
function settlersDraw(i){
  var m=G.ev.camp.crew[i],t=settlerTypes[m.id],x=sx(m.x,m.y),y=sy(m.x,m.y);
  var face=actorFacing(m.walk?m.fa:Math.atan2(P.y-m.y,P.x-m.x));
  cx.save();cx.translate(x,y);cx.scale(22*Z,20.5*Z);
  if(hyp(P.x-m.x,P.y-m.y)<.59)cx.globalAlpha=.56;
  actorShadow(false,false);actorSprite("town",face,m.walk?1+actorCycle(m.step,8):0,t.tint);cx.restore();
  if(m.state==="follow"||hyp(P.x-m.x,P.y-m.y)<1.2)return;
  var close=hyp(P.x-m.x,P.y-m.y)<4.4,warning=m.state==="home"&&!settlersFit(m);
  var label=warning?"! "+t.name:close?t.name:m.state==="wait"?"…":"";
  if(!label)return;
  cx.save();cx.fillStyle=warning?"#f99787":t.color;cx.strokeStyle="#122022";cx.lineWidth=3.3;
  cx.font="700 "+clamp(6.2*Z,11,15)+"px "+UIF;cx.textAlign="center";cx.lineJoin="round";
  cx.strokeText(label,x,y-35*Z);cx.fillText(label,x,y-35*Z);cx.restore()
}
function settlersMap(){
  var c=G.ev.camp;
  return !c?[]:c.crew.filter(function(m){return m.state==="wait"&&m.seen}).map(function(m){return {x:m.x,y:m.y,label:settlerTypes[m.id].name}})
}
function settlersButton(){
  var c=G.ev.camp;if(!c||!c.crew.length)return "";
  var n=c.crew.filter(function(m){return m.state==="home"}).length;
  return '<button class="camp-link" data-a="settlers">공동체　'+n+' / '+c.crew.length+'</button>'
}
function settlersMeal(forLater){
  var dawn=(Math.floor((G.T-360)/DAYMIN)+1)*DAYMIN+360;
  return P.inv.filter(function(it){
    var d=IT[it.id];return d.c==="f"&&!d.raw&&d.h>=15&&!spoiled(it)&&(!forLater||!it.sp||it.sp>=dawn)
  }).sort(function(a,b){return (a.sp||Infinity)-(b.sp||Infinity)||IT[a.id].h-IT[b.id].h})[0]
}
function settlersOpen(index){
  if(inCave())return toast("지상으로 돌아가야 동료와 이야기할 수 있어요.");
  var c=G&&G.ev.camp;if(!c||!c.crew.length||P.sleep||G.over)return;
  if(index==null)index=c.crew.findIndex(function(m){return m.state==="follow"||settlersNear(m)});
  if(!c.crew[index])index=0;
  var m=c.crew[index],t=settlerTypes[m.id],home=settlersHome(),near=settlersNear(m);
  var total=c.crew.filter(function(n){return n.state==="home"}).length;
  var escort=c.crew.some(function(n){return n.state==="follow"}),meal=settlersMeal(),stock=settlersList(c.stock);
  var supply=settlersMeal(!c.crew.some(function(n){return n.state==="home"&&!n.ate}));
  var names=c.crew.map(function(n,i){
    var q=settlerTypes[n.id],status=n.state==="wait"?(BNAME[(BL[n.room]||{}).type]||"성읍"):n.state==="follow"?"동행 중":!n.ate?"식사 필요":n.hp<30?"치료 필요":n.trust<15?"격려 필요":settlerJobs[n.job];
    return '<button class="camp-name'+(index===i?' active':'')+'" data-a="camp" data-k="select" data-i="'+i+'">'+
      '<i>'+itemArt(q.icon)+'</i><span><strong>'+q.name+'</strong><small>'+q.trade+' · '+status+'</small></span></button>'
  }).join("");
  function button(key,label,disabled,main){
    return '<button data-a="camp" data-k="'+key+'" data-i="'+index+'" class="'+(main?'gold':'')+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
  }
  function meter(label,v){return '<span>'+label+' <b>'+v+'</b><i><em style="width:'+v+'%"></em></i></span>'}
  var info='<div class="camp-meters">'+meter("건강",m.hp)+meter("신뢰",m.trust)+'</div>';
  var guide=button("pin","길 안내 · "+Math.round(hyp(P.x-m.x,P.y-m.y))+" m",false,true);
  if(m.state==="wait"){
    info+='<blockquote>“'+(m.first?"혼자서는 견디기 힘들어요. 밥을 함께 먹을 수 있다면 다시 도울게요.":t.line)+'”</blockquote><p>식사 한 끼를 나누고 집까지 안내하세요. 익힌 음식이나 떡 등 포만 15 이상인 음식을 나눌 수 있어요.</p>';
    info+='<div class="camp-controls">'+(near?button("join",escort?"다른 동료를 먼저 안내하세요":meal?IT[meal.id].n+" 나누고 동행":"나눌 음식이 없어요",escort||!meal,true):guide)+'</div>'
  }else if(m.state==="follow"){
    info+='<blockquote>“뒤따라갈게요. 어느 쪽으로 가야 하나요?”</blockquote><p>함께 집 안까지 들어가세요. 도착한 날의 식사는 이미 마쳤어요.</p><div class="camp-controls">'+button("home","집으로 길 안내",false,true)+'</div>'
  }else{
    var detail=m.job==="work"?"오후 2시까지 맡기면 저녁 6시에 물자가 쌓여요. 신뢰 65부터 생산량이 늘어요.":m.job==="guard"?"해가 지면 가까운 적을 돌로 막고, 위급하면 잠든 사람을 깨워요.":"아침에 밥을 먹으면 건강을 33 회복해요.";
    info+='<div class="camp-controls">'+Object.keys(settlerJobs).map(function(id){return button(id,id==="work"?t.work:settlerJobs[id],!home,m.job===id)}).join("")+'</div>';
    info+='<p>'+detail+(home?"":" 업무 변경과 식량 전달은 집 안에서 할 수 있어요.")+'</p>';
    if(!settlersFit(m))info+='<p class="camp-warn">'+(!m.ate?"식사를 못 했어요. 따뜻한 한 끼가 필요해요.":m.hp<30?"건강 30 미만 · 붕대를 쓰거나 쉬게 하세요.":"신뢰 15 미만 · 격려와 식사가 필요해요.")+'</p>';
    info+='<div class="camp-controls">'+(home?button("heal","붕대 · 건강 +30",!cnt("bandage")||m.hp>=100)+button("talk","격려 · 신뢰 +10",m.talk===day()||m.trust>=100):guide)+'</div>'
  }
  info+='<div class="camp-bench"><b>'+t.work+'</b>　'+settlersList(settlersGoods(m))+'</div>';
  if(total||stock){
    info+='<section class="camp-store"><strong>공동 식량 '+c.meals+'끼　·　내일 '+total+'끼 필요</strong><p>매일 아침 6시 한 사람당 한 끼를 써요. 세 끼를 거르면 일을 그만둬요.</p>'+
      '<div class="camp-controls">'+button("food",supply?IT[supply.id].n+" 한 끼 나누기":meal?"아침까지 보관 불가":"나눌 음식 없음",!home||!supply||!total)+button("stock","물자 받기",!home||!stock)+'</div>'+
      (stock?'<p>'+stock+'</p>':'')+'</section>'
  }
  if(c.log.length)info+='<div class="camp-log">'+c.log.slice(0,3).map(function(s){return '<p>'+escH(s)+'</p>'}).join("")+'</div>';
  layer("settlers",'<div class="win camp-panel"><div class="wh"><b>공동체</b><small>정착 '+total+'명　·　'+(home?"나의 집":"외출 중")+'</small><button class="x" data-a="close">'+ico("close")+'</button></div>'+
    '<div class="camp-grid"><div class="camp-names svscroll">'+names+'<button class="camp-map" data-a="map">성읍 지도</button></div><div class="camp-copy svscroll"><h3>'+t.name+'<small>'+t.trade+'</small></h3>'+info+'</div></div></div>')
}
function settlersAct(a,i,key){
  if(a==="settlers"){settlersOpen();return true}
  if(a!=="camp")return false;
  var c=G.ev.camp,m=c&&c.crew[+i];if(!m||PANEL!=="settlers"||G.over)return true;
  var t=settlerTypes[m.id],inside=settlersHome(),meal=settlersMeal();
  if(key==="select"){settlersOpen(+i);return true}
  if(key==="pin"||key==="home"){
    var goal=key==="home"?journeyRoom(BL[G.home]):m;
    if(goal){openMap();pinTo(goal.x,goal.y,key==="home"?"나의 집":t.name)}
    return true
  }
  if(P.act){toast("지금 하는 일을 마쳐야 해요.");return true}
  if(key==="join"&&m.state==="wait"&&meal&&settlersNear(m)&&!c.crew.some(function(n){return n.state==="follow"})){
    take1(meal);m.state="follow";m.trust=Math.min(100,m.trust+18);m.hp=Math.min(100,m.hp+12);
    m.life=profile().deaths||0;m.path=[{x:P.x,y:P.y}];closePanel();sfx("eat");
    var dest=journeyRoom(BL[G.home]);if(dest){G.ev.pin={x:dest.x,y:dest.y,label:"나의 집"};journeyNav=null}
    settlersLog(t.name+" · 함께 집으로 돌아가세요.");saveGame();return true
  }
  if(!inside)return true;
  if(key==="stock"){
    var count=0,weight=P.inv.reduce(function(n,it){return n+itW(it)},0);
    Object.keys(c.stock).forEach(function(id){
      var n=Math.min(c.stock[id],Math.floor((capW()*1.3-weight+.00001)/IT[id].w));
      if(n>0){give(id,n);weight+=IT[id].w*n;c.stock[id]-=n;count+=n}
    });
    if(!count){toast("짐을 조금 내려놓아야 해요.");return true}
  }else if(key==="food"&&meal){
    var hungry=c.crew.find(function(n){return n.state==="home"&&!n.ate});
    meal=settlersMeal(!hungry);
    if(!meal)return true;
    take1(meal);
    if(hungry){hungry.ate=true;hungry.miss=0;hungry.trust=Math.min(100,hungry.trust+9);hungry.since=G.T}
    else{
      c.meals++;
      if(meal.sp){c.expiry.push(meal.sp);c.expiry.sort(function(a,b){return a-b})}
    }
  }else if(m.state==="home"){
    if(key==="talk"&&m.talk!==day()){m.trust=Math.min(100,m.trust+10);m.talk=day()}
    else if(key==="heal"&&cnt("bandage")&&m.hp<100){take("bandage",1);m.hp=Math.min(100,m.hp+30)}
    else if(Object.prototype.hasOwnProperty.call(settlerJobs,key)&&m.job!==key){m.job=key;m.since=G.T}
    else return true
  }else return true;
  sfx("tap");saveGame();
  var y=ROOT&&ROOT.querySelector(".camp-copy"),top=y?y.scrollTop:0;settlersOpen(+i);
  y=ROOT&&ROOT.querySelector(".camp-copy");if(y)y.scrollTop=top;return true
}

/* Rain behind wood. A single gain controls the whole title soundscape,
   including the short echoes still playing when a journey starts. */
var roomTrack=null;
function roomQuiet(){
  dawnQuiet();
  var r=roomTrack;if(!r)return;
  roomTrack=null;clearTimeout(r.timer);
  var t=r.bus.context.currentTime,g=r.bus.gain;
  g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.035);
  r.sources.forEach(function(s){try{s.stop(t+.2)}catch(e){}});
  setTimeout(function(){r.bus.disconnect()},225)
}
function roomAmbience(){
  if(!OPT.snd||document.hidden)return roomQuiet();
  var a=au();if(!a||!NB||roomTrack)return;
  var bus=a.createGain(),r=roomTrack={bus:bus,sources:new Set(),timer:0};
  bus.gain.value=0;bus.gain.setTargetAtTime(1,a.currentTime,.65);bus.connect(MG);
  function voice(source,tail,vol,pan,t,length,attack){
    var amp=a.createGain(),p=amp.gain;
    tail.connect(amp);
    if(a.createStereoPanner&&pan){
      var side=a.createStereoPanner();side.pan.value=pan;
      amp.connect(side);side.connect(bus)
    }else amp.connect(bus);
    if(length){
      p.setValueAtTime(0,t);p.linearRampToValueAtTime(vol,t+attack);
      p.exponentialRampToValueAtTime(.00001,t+length)
    }else p.value=vol;
    r.sources.add(source);
    source.onended=function(){r.sources.delete(source);source.disconnect();amp.disconnect()};
    source.start(t);
    if(length)source.stop(t+length+.02)
  }
  function pane(freq,Q,rate,pan,amount,type,t,length,attack,end){
    var s=a.createBufferSource(),f=a.createBiquadFilter();
    s.buffer=NB;s.loop=true;s.playbackRate.value=rate;
    f.type=type;f.Q.value=Q;f.frequency.setValueAtTime(freq,t);
    if(end)f.frequency.exponentialRampToValueAtTime(end,t+length);
    s.connect(f);voice(s,f,amount,pan,t,length,attack)
  }
  function hum(freq,amount,t,length,end){
    var o=a.createOscillator();o.frequency.setValueAtTime(freq,t);
    if(end)o.frequency.exponentialRampToValueAtTime(end,t+length);
    voice(o,o,amount,length ? .2 : 0,t,length,.007)
  }
  function knock(t,v){
    pane(720,1.25,1,.24,.19*v,"bandpass",t,.16,.004,280);
    hum(132,.085*v,t,.29,89);hum(233,.041*v,t,.12,219);
    hum(105,.021*v,t+.086,.28,86)
  }
  function shutter(){
    if(r!==roomTrack)return;
    if(!OPT.snd||document.hidden)return roomQuiet();
    if(a.state==="running"){
      var t=a.currentTime+.03;
      if(Math.random()<.42){
        pane(321,23,.9,.24,.3,"bandpass",t,1.9,.49,169);
        pane(510,5,.8,.22,.08,"bandpass",t,1.5,.36,240)
      }else{
        knock(t,.8);if(Math.random()<.58)knock(t+.34+Math.random()*.43,.49)
      }
    }
    r.timer=setTimeout(shutter,7000+Math.random()*11000)
  }
  var now=a.currentTime;
  pane(1290,-2,.87,-.38,.065,"lowpass",now);
  pane(1870,1.1,1.13,.5,.037,"bandpass",now);
  hum(74,.013,now);hum(74.18,.009,now);
  r.timer=setTimeout(shutter,3300+Math.random()*2500)
}

/* Door and shutter actions are optional. Keep the ordinary action at index 0. */
function thresholdContext(k,A){
  var s=st[k];
  if(s!==DOOR&&(s!==WIN||!fortWindow(k)))return;
  var x=k%MW+.5,y=(k/MW|0)+.5,part=fortPiece(k);
  if(!lootReach(x,y,1.75))return;
  function available(){
    return st[k]===s&&fortPiece(k)===part&&lootReach(x,y,1.75)&&los(P.x,P.y,x,y)
  }
  function canOpen(){return s===DOOR&&!lck[k]&&!bhp[k]}
  function start(open){
    if(P.act||P.sleep||G.over||P.grabT>0||!available()||open&&!canOpen())return;
    var actor=P;
    walkTarget=null;waitSpeed=1;P.fa=Math.atan2(y-P.y,x-P.x);
    startAct(open?"문을 살며시 여는 중":"귀 기울이는 중",open?1.15:.95,function(){
      if(P!==actor||P.sleep||G.over||P.grabT>0)return;
      if(!available()||open&&!canOpen())return toast("문이나 창의 상태가 달라졌어요.");
      if(open)doorF(k,true)();
      else thresholdListen(k,x,y)
    })
  }
  A.push({lb:"귀 기울이기",ic:"👂",fn:function(){start(false)}});
  if(canOpen())A.push({lb:"살며시 열기",ic:"🚪",fn:function(){start(true)}})
}
function thresholdListen(k,x,y){
  startListening();
  // Test the far side of this wall, including when the listener stands diagonally.
  var b=BL[bid[k]],p=fortPiece(k),dx=x-P.x,dy=y-P.y;
  var vertical=p?!!p.face:b&&((x|0)===b.x0||(x|0)===b.x1)?true:
    b&&((y|0)===b.y0||(y|0)===b.y1)?false:
    wallish(st[k-1])||wallish(st[k+1])?false:
    wallish(st[k-MW])||wallish(st[k+MW])?true:Math.abs(dx)>Math.abs(dy);
  var rain=wxK()==="rain",reach=(rain?3.4:5.6)-.35*barLv(k);
  var close=false,steps=false;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||e.hp<=0||e.fall>0||e.stun>0||visE(e))continue;
    var ex=e.x-x,ey=e.y-y,d=hyp(ex,ey);
    if(d>reach||(vertical?ex*dx:ey*dy)<=0||!los(e.x,e.y,x,y))continue;
    if(d<1.7){close=true;break}
    if(e.vel>.13||e.bt>.6||e.wind>0)steps=true
  }
  if(!close&&!steps)return say(rain?"빗소리에 묻혀 잘 안 들려.":"지금은 조용하다…");
  say(close?"바로 너머에서 긁는 소리가 나.":"희미한 발소리가 들린다.");
  // Only the scratching hint needs a synthetic cue. Walking uses actual footfalls.
  if(!OPT.snd||!close)return;
  var pan=PANV;PANV=fpActive()?fpPan(dx,dy):clamp((dx-dy)*.4,-.6,.6);
  try{
    nz(.48,.19,980,2.1,"bandpass",390);
    nz(.27,.11,690,1.4,"bandpass",330,.28);
  }catch(e){}finally{PANV=pan}
}

/* Read the tile at the moment of the command. Do not open an obstacle the player
   only meant to approach, even when a different action appears on the way. */
function handFocus(){
  if(fpActive())return fpFocus();
  var q=hand.focus;
  if(!q||!G||!P)return;
  if(G.T>q.until||st[q.k]!==q.s||hyp(P.x-q.x,P.y-q.y)>1.78||!los(P.x,P.y,q.x,q.y)){
    hand.focus=null;return
  }
  return q.k
}
function approach(q){
  hand.focus={k:q.k,s:q.s,x:q.x,y:q.y,until:G.T+12};
  hand.hover=null;
  P.fa=Math.atan2(q.y-P.y,q.x-P.x);
  findCtx(q.k);HUDT=0
}
function pressNearby(index){
  findCtx(handFocus());
  if(index===0&&P.sneak&&CTX[0]&&CTX[0].lb==="문 열기"){
    var c=nearActions.find(function(a){return a.cell===CTX[0].cell&&a.lb==="살며시 열기"});
    if(c){walkTarget=null;c.fn();CTT=0;return}
  }
  doNearby(index)
}
function releasePull(){
  if(hand.pull&&hand.pull.steer)IN.jx=IN.jy=0;
  hand.pull=null
}
function pullTick(t){
  var h=hand.pull;
  if(!h)return;
  if(P.act||P.sleep||P.grabT||P.hurtT||PANEL||IN.kx||IN.ky||fightFocused()||ATKH||P.swing>0||JS.on){
    releasePull();return
  }
  if(t-h.t<225)return;
  h.steer=true;
  var x=h.x-sx(P.x,P.y),y=h.y-sy(P.x,P.y),d=hyp(x,y);
  var gain=clamp((d-7)/Math.max(22,1.08*HW),0,1);
  walkTarget=hand.arrived=hand.hover=hand.focus=null;
  IN.jx=x/(d||1)*gain;IN.jy=y/(d||1)*gain
}
function bindPull(){
  cv.addEventListener("pointermove",function(e){
    var m=hand.pull;
    if(!m||e.pointerId!==m.id)return;
    if(!(e.buttons&1)){releasePull();return}
    var p=cvPos(e);m.x=p[0];m.y=p[1]
  },true);
  ["mouseup","pointerup","pointercancel","lostpointercapture"].forEach(function(type){
    cv.addEventListener(type,function(e){
      if(hand.pull&&(e.pointerId==null||e.pointerId===hand.pull.id))releasePull()
    },true)
  })
}
/* The field HUD uses the same simple line icons at every zoom level. */
function fieldCue(c){
  var text=c.lb, icon=c.hide?"ear":/포도/.test(text)?"bread":/어린양/.test(text)?"heart":/봉화/.test(text)?"sun":/증언|필사/.test(text)?"book":/귀 기울이기|듣기/.test(text)?"ear":/물고기 표식|뒤지기|줍기|유품|열기 ·|수색/.test(text)?"pack":
    /대화|탈리아|돌보기|치료/.test(text)?"heart":/움막|집|바리케이드|건축|창문/.test(text)?"build":
    /물|빗물/.test(text)?"drop":/요리|보리|따기/.test(text)?"bread":/잠자기/.test(text)?"moon":
    /넘기|이동/.test(text)?"foot":/만들|부수|깨기|나무 베기|수리/.test(text)?"hammer":"hand";
  return sigil(icon)
}
function moodIcon(m){
  var text=m[1];
  return sigil(/배고픔|굶주림|음식/.test(text)?"bread":/탈수|목마름|젖음/.test(text)?"drop":
    /피곤|기진|어둠/.test(text)?"moon":/비/.test(text)?"rain":/두려움|공황/.test(text)?"ear":
    /무거움/.test(text)?"pack":/붙잡/.test(text)?"hand":/날개|능력/.test(text)?"spark":"heart")
}
function detailedCues(){return OPT.sense===undefined?challenge()==="story":OPT.sense!==0}
function fieldState(){
  var sh=$s("svhud");
  if(!sh||!P)return;
  hideHud(sh);listenHud();sh.classList.toggle("first-view",fpActive());
  if(fpActive())setHtml("svkeys",'<b>드래그</b> 둘러보기　<b>왼쪽 클릭</b> '+(armedForStrike()?'공격':'밀치기')+'<br><b>WASD</b> 이동　<b>E</b> 행동　<b>Tab</b> 주변')
  sh.classList.toggle("alert",P.grabT>0||P.bleed>0||P.hp<35);
  sh.classList.toggle("braced",fightFocused());
  sh.classList.toggle("pursued",EN.some(function(e){return !e.dead&&e.s==="chase"&&e.seen&&hyp(e.x-P.x,e.y-P.y)<9}));
  sh.classList.toggle("has-ailment",P.sta<64||P.hp<78||P.fear>=40||P.hun<42||P.thi<42||P.ene<28)
}


/* Pigment and weathering. These passes run when the tile cache is built.
   All noise is anchored to its material, independent of time and camera. */
function masonryStains(q,h,seed,style,f){
  var rand=mulberry(1857+seed*13+style*17+f*723);
  q.save();q.beginPath();q.rect(.01,-h,16.98,h);q.clip();
  var g=q.createLinearGradient(0,-h,0,0);
  g.addColorStop(0,'#15171788');g.addColorStop(.26,'#14171713');
  g.addColorStop(.65,'#53453100');g.addColorStop(1,'#231f1d6c');
  q.fillStyle=g;q.fillRect(0,-h,17,h);
  for(var i=0;i<22;i++){
    var x=rand()*17,y=rand()<.7?-h+2:-rand()*h,z=rand()*h*.53;
    q.fillStyle=rand()<.73?'#20232012':'#ffe7c012';
    q.fillRect(x,y,.25+rand()*1.27,z);
    q.fillRect(x,y,.1+rand()*.5,z*1.3)
  }
  for(i=0;i<15;i++){
    x=rand()*17;y=rand()<.5?-rand()*5:-rand()*h;
    for(var j=0;j<20;j++){
      q.fillStyle=rand()<.6?'#251e1638':'#f5e7c33f';
      q.fillRect(x+rand()*2,y+rand()*3,.13+rand()*.63,.11+rand()*.51)
    }
  }
  q.restore()
}
function capStoneWear(q,seed,style){
  var r=mulberry(397+seed*19+style*345);
  q.fillStyle=['#241a121a','#f9f9e30d','#2e261321','#342d1f0d','#5437271d'][seed];
  q.fillRect(0,0,17,17);
  for(var i=0;i<100;i++){
    q.fillStyle=r()<.5?'#3a342d40':'#fff1d755';
    q.fillRect(r()*16.7,r()*16.7,.18+r()*.75,.24+r()*.5)
  }
  for(i=0;i<3;i++){
    var x=3+r()*10,y=0;
    q.save();q.translate(8.5,8.5);q.rotate((r()*4|0)*Math.PI*.5);q.translate(-8.5,-8.5);
    q.fillStyle='#332b1e49';q.beginPath();q.moveTo(x,0);
    q.lineTo(x+1,r()*1.5);q.lineTo(x+2,0);q.fill();
    if(r()<.47){
      q.beginPath();q.moveTo(x,0);
      for(var j=0;j<6;j++){x+=r()*2-1;y+=r()*1.63;q.lineTo(x,y)}
      q.lineWidth=.23;q.strokeStyle='#3e322567';q.stroke()
    }
    q.restore()
  }
}
function roofWear(q,r,red){
  for(var i=0;i<14;i++){
    var x=r()*14-8.1,y=r()*14-8;
    q.fillStyle=red?'#2316101e':'#261e1522';
    for(var j=0;j<7;j++)q.fillRect(x+r(),y+r()*1.6,r()*1.7+.26,r()*.53+.2)
  }
  for(i=0;i<80;i++){
    q.fillStyle=r()<.55?'#201a183a':'#ffe6bd41';
    q.fillRect(r()*16-8,r()*16-8,r()*.6+.12,r()*.38+.15)
  }
}

/* World-space light. The same sun vector casts walls, trees and awnings
   and projects window bars. One winding fill keeps joined shadows even. */
var dayCast={x:0,y:0,power:0};
function sunCast(x0,y0,x1,y1){
  var h=hourF(),d=clamp((12.5-h)/6,-1,1),direction=d*1.23-.31;
  var length=1.25+2.35*d*d,dx=length*Math.cos(direction),dy=length*Math.sin(direction);
  dayCast.x=dx;dayCast.y=dy;
  var power=dayCast.power=amb()*(wxK()?.13:.35+.08*Math.abs(d));
  if(power<.01)return;
  cx.save();cx.transform(HW,HH,-HW,HH,OX,OY);
  cx.fillStyle='rgba(14,21,29,'+power+')';cx.beginPath();
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
    var k=I(x,y),s=st[k];
    if(!s)continue;
    var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5);
    if(px<-HW*6||px>CW+HW*6||py<-HH*6||py>CH+HH*6)continue;
    if(s===TREE||s===THICK){
      var tx=x+.5+dx*.8,ty=y+.5+dy*.8;
      cx.moveTo(x+.4,y+.42);cx.lineTo(x+.6,y+.42);cx.lineTo(tx+.12,ty);
      cx.lineTo(tx-.12,ty+.12);cx.lineTo(x+.4,y+.6);cx.closePath();
      cx.moveTo(tx+.94,ty);cx.lineTo(tx+.79,ty+.31);cx.lineTo(tx+.56,ty+.35);
      cx.lineTo(tx+.39,ty+.65);cx.lineTo(tx-.15,ty+.72);cx.lineTo(tx-.42,ty+.53);
      cx.lineTo(tx-.69,ty+.55);cx.lineTo(tx-.92,ty+.08);cx.lineTo(tx-.69,ty-.32);
      cx.lineTo(tx-.81,ty-.51);cx.lineTo(tx-.48,ty-.68);cx.lineTo(tx-.16,ty-.62);
      cx.lineTo(tx+.33,ty-.85);cx.lineTo(tx+.52,ty-.51);cx.lineTo(tx+.81,ty-.46);cx.closePath();
      continue
    }
    if(s===FENCE){
      cx.moveTo(x+.37,y+.38);cx.lineTo(x+.6,y+.38);
      cx.lineTo(x+.63+dx*.42,y+.63+dy*.42);cx.lineTo(x+.44+dx*.42,y+.64+dy*.42);cx.closePath();
      continue
    }
    if(s!==WALL&&s!==TWALL&&s!==DOOR&&s!==GATE&&s!==WIN)continue;
    var tall=s===TWALL||s===GATE,ax=dx*(tall?1.28:1),ay=dy*(tall?1.28:1);
    if(ay>=0){
      cx.moveTo(x,y);cx.lineTo(x+1,y);cx.lineTo(x+1+ax,y+ay);
      cx.lineTo(x+1+ax,y+1+ay);cx.lineTo(x+ax,y+1+ay);cx.lineTo(x,y+1)
    }else{
      cx.moveTo(x,y);cx.lineTo(x+ax,y+ay);cx.lineTo(x+1+ax,y+ay);
      cx.lineTo(x+1+ax,y+1+ay);cx.lineTo(x+1,y+1);cx.lineTo(x,y+1)
    }
    cx.closePath()
  }
  cx.fill();cx.restore()
}
function windowGlass(k,x,y,side,h){
  // Keep shutters and night windows dark unless real light reaches the sill.
  var lamp=visionLight[k]*nightK()*(seen[k]?1:0),sky=amb()*(wxK()?.62:1);
  if(lamp+sky<.06)return;
  cx.save();cx.translate(x,y);cx.scale(Z,Z);
  cx.transform(side?-1:1,.5,0,1,side?17:-17,0);
  var hi=-h*.75/Z;
  cx.globalAlpha=.63*lamp+.34*sky;
  cx.fillStyle=lamp>.13?'#ffae4e':'#e8dfbf';
  for(var i=0;i<3;i++){
    var a=i===0?3.52:i===1?6.55:11.17,w=i===1?3.74:2.2;
    cx.fillRect(a,hi+1,w,3.84);cx.fillRect(a,hi+6.1,w,-18.2-hi)
  }
  cx.restore()
}
function visionSun(h){
  var b=BL[bid[I(P.x|0,P.y|0)]];
  if(!b||b.burnt)return;
  var dx=dayCast.x,dy=dayCast.y,power=dayCast.power,moon=false;
  if(skyId()==="sDust")power*=.22;
  moonPath(h);
  cx.save();cx.transform(HW,HH,-HW,HH,OX,OY);
  cx.beginPath();cx.rect(b.x0+1,b.y0+1,b.x1-b.x0-1,b.y1-b.y0-1);cx.clip();
  cx.fillStyle='rgba(18,19,22,'+(.075+.095*amb())+')';cx.fill();
  function beam(x,y,horiz){
    var k=I(x,y),s=st[k];
    if(!(s===WIN||s===WINB||s===DOORO||s===DOORB)||opaque(k))return;
    var across=horiz?dy:dx;
    if(Math.abs(across)<.14)return;
    var sign=across>0?1:-1,win=s===WIN||s===WINB;
    if(barLv(k))return;
    var depth=sillDepth(x,y,horiz,dx,dy,b);if(depth<.1)return;
    cx.save();
    cx.transform(horiz?1:0,horiz?0:1,dx,dy,x+.5+(horiz?0:sign*.48),y+.5+(horiz?sign*.48:0));
    var g=cx.createLinearGradient(0,0,0,1.65);
    g.addColorStop(0,moon?'#94cfff77':'#ffdfa577');g.addColorStop(1,moon?'#a7ddff00':'#ffe8ad00');
    cx.globalAlpha=power*Math.min(Math.abs(across),1);cx.fillStyle=g;
    cx.fillRect(-.53,0,1.06,depth);
    cx.fillStyle=moon?'#b6dfff':h>17?'#ffae61':'#ffeaad';
    if(win){
      for(var n=0;n<3;n++){
        var a=n*.23-.34;
        if(depth>.24)cx.fillRect(a,.24,.196,Math.min(.42,depth-.24));
        if(depth>.704)cx.fillRect(a,.704,.196,Math.min(.17,depth-.704))
      }
    }else cx.fillRect(-.39,0,.78,Math.min(1,depth));
    cx.restore()
  }
  function openings(){
    if(power<=.02)return;
    for(var i=b.x0+1;i<b.x1;i++)beam(i,dy>0?b.y0:b.y1,true);
    for(i=b.y0+1;i<b.y1;i++)beam(dx>0?b.x0:b.x1,i,false)
  }
  openings();
  if(moonCast.power>.02){
    moon=true;dx=moonCast.x;dy=moonCast.y;power=moonCast.power;openings()
  }
  cx.restore()
}

// Short broken reflections of the sky on wet stone. Keep the water anchored
// to streets so crossing a screen edge never moves it relative to the paving.
function rainStones(x0,y0,x1,y1){
  cx.save();cx.beginPath();
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
    var k=I(x,y);
    if(bid[k]>=0||st[k]||(fl[k]!==ROAD&&fl[k]!==DIRT)||hash2(x,y)>.23)continue;
    var a=sx(x+.5,y+.5),b=sy(x+.5,y+.5);
    if(a<-HW||a>CW+HW||b<-HH||b>CH+HH)continue;
    for(var j=0;j<5;j++){
      var u=a+(hash2(k,j)-.5)*HW*.78,v=b+(j-2)*HH*.105;
      cx.rect(u-HW*.22,v,HW*(.18+.49*hash2(j,k)),.38*Z)
    }
  }
  cx.fillStyle='rgba(186,204,207,'+(.13+.24*amb())+')';cx.fill();cx.restore()
}

// Re-cover market frames with faded canvas. Use the original atlas coordinates
// so seams, hems, pegs and patches weather at the same scale on every device.
function marketCanvas(q,scale){
  q.save();q.scale(scale,scale);
  if("filter" in q)q.filter="none";
  function cloth(x,y,w,h,c){q.fillStyle=c;q.fillRect(x,y,w,h)}
  for(var i=0;i<3;i++){
    var r=mulberry(77+i),dye=['#8e4435','#446261','#ae8152'][i];
    q.save();q.translate(i*320,960);
    q.save();q.transform(1,.5,0,1,63,107);
    cloth(0,0,110,20,['#5e352c','#2b4142','#7c5939'][i]);
    for(var j=0;j<110;j+=2){
      var rag=3+r()*7;
      cloth(j,12,2,rag+4,r()<.45?'#3f2f27af':'#59473999');
      if(j%8===0)cloth(j,16,1.3,14+r()*6,'#ac8b60')
    }
    q.restore();
    q.save();q.transform(1,.5,-.9,.77,141,41);cloth(0,0,110,87,dye);
    var g=q.createLinearGradient(0,0,0,87);
    g.addColorStop(0,'#301c1967');g.addColorStop(.24,'#f8cd8b42');g.addColorStop(.71,'#e9c6a041');g.addColorStop(1,'#221f1d67');
    cloth(0,0,110,87,g);
    for(j=0;j<110;j+=22){
      cloth(j,0,21,87,r()<.5?'#e8d8ad1a':'#130e0b17');
      cloth(j,0,2,87,'#2a201961');cloth(j+2,0,1.3,87,'#ffdec472')
    }
    for(j=0;j<2;j++){
      var x=6+j*93;
      cloth(x,0,5,86,'#d1b88eab');cloth(x+2,0,1.5,86,'#472513bb')
    }
    var u=15+r()*49,v=8+r()*48;
    cloth(u+1,v+2,26,22,'#2f1a145e');cloth(u,v,25,21,['#a97154','#8a8a68','#8d6545'][i]);
    for(j=0;j<22;j+=4){
      cloth(u+j,v+1,2,1.1,'#ffebc1ba');cloth(u+j,v+19,2,1.1,'#ffebc1ba')
    }
    for(j=0;j<620;j++){
      cloth(r()*108,r()*83,r()*2+1,r()*4+.5,r()<.62?'#1d130f2a':'#f9e7bf35')
    }
    for(j=0;j<2;j++){
      x=13+j*83;cloth(x,73,7,8,'#281716ae');cloth(x-1,71,7,7,'#5f3a25');cloth(x-1,71,7,3,'#db9658')
    }
    q.restore();q.restore()
  }
  q.restore()
}
// Break up the broad highlights on orchard crowns. A single repeating cluster
// is clipped to the foliage rows of the atlas once at load time.
function orchardLeaves(q){
  var tile=document.createElement("canvas");tile.width=tile.height=192;
  var p=tile.getContext("2d"),r=mulberry(7838);
  for(var i=0;i<450;i++){
    var x=r()*192,y=r()*192;
    for(var j=0;j<5;j++){
      var u=x+r()*16,v=y+r()*8;
      p.fillStyle=r()<.59?'#19231560':'#e6d99972';
      p.beginPath();p.moveTo(u,v);p.lineTo(u+2,v-3);p.lineTo(u+5,v-2);p.lineTo(u+2,v+1);p.fill()
    }
  }
  q.save();q.globalCompositeOperation="source-atop";
  if("filter" in q)q.filter="none";
  q.fillStyle=q.createPattern(tile,"repeat");
  var cell=q.canvas.width/8;
  for(i=4;i<7;i++)q.fillRect(0,cell*i,cell*8,cell*.645);
  q.restore()
}

/* In the field the player follows sounds and landmarks. Exact routes are
   available from the map. Story mode keeps the guided route by default. */
function discoveryGuided(){
  if(inCave())return !!G.ev.pin;
  var j=G.ev.journey;
  return !!(G.ev.pin||j&&(j.track==null?challenge()==="story":j.track))
}
function discoveryDirection(x,y){
  var dx=x-P.x,dy=y-P.y;
  if(hyp(dx,dy)<1.5)return "바로 곁";
  if(fpActive())return ["앞쪽","오른쪽 앞","오른쪽","오른쪽 뒤","뒤쪽","왼쪽 뒤","왼쪽","왼쪽 앞"][fpSide(dx,dy)];
  return ["오른쪽","오른쪽 아래","아래쪽","왼쪽 아래","왼쪽","왼쪽 위","위쪽","오른쪽 위"][(Math.round(Math.atan2((dx+dy)*.5,dx-dy)*4/Math.PI)+8)%8]
}
function discoveryState(){
  return G.ev.discovery||(G.ev.discovery={clues:[],next:G.T+56,count:0})
}
function discoveryDisplay(title,detail){
  var d=discoveryState();
  d.notice={title:title,detail:detail,until:G.T+24};
  HUDT=0
}
function discoverySound(j,reply){
  var n=j.npc,dx=n.x-P.x,dy=n.y-P.y,d=hyp(dx,dy),k=Math.min(1,11/Math.max(1,d));
  var open=los(P.x,P.y,n.x,n.y),range=(open?22:17)*(wxK()==="rain"?.72:1);
  if(d>range&&!reply)return;
  // Let the player hear where the voice came from, not the current position
  // of an invisible target. Keep this bearing fixed until the next call.
  var clue=discoveryDirection(n.x,n.y)+" · "+(d<6?"가까이":d<12?"골목 너머":"멀리서");
  var state=discoveryState();
  state.lastCall=clue;
  discoveryDisplay(reply?"누가 대답했다":"사람 목소리",clue);
  sfxAt("distantCall",P.x+dx*k,P.y+dy*k,open?1:.67);
  if(!state.called||reply)journalLine((reply?"외침에 돌아온 대답":"누군가 물을 찾고 있다")+" · "+clue);
  state.called=true;
  if(discoveryGuided())say("“여기… 물 좀…” "+clue);
  if(challenge()==="story"||state.drew>G.T)return;
  // One nearby idle listener can approach the well. Never pull chasers away
  // from the survivor, wake an entire block, or spawn an attacker here.
  var closest=null,best=wxK()==="rain"?3.8:5.8;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(!hordeIdle(e))continue;
    var dist=hyp(e.x-n.x,e.y-n.y);
    if(dist<1.5)return;
    if(dist<best&&los(e.x,e.y,n.x,n.y)){best=dist;closest=e}
  }
  if(closest){hordeGo(closest,n.x,n.y,7,1);state.drew=G.T+250}
}
function discoveryTick(j){
  if(P.sleep||G.over||PANEL)return;
  var state=discoveryState();
  if(state.pending){
    var q=state.pending;delete state.pending;
    var title="접힌 쪽지 · "+BNAME[BL[q.b].type];
    discoveryDisplay(title,IT[q.item].n+" · 지도에 기록함");
    if(discoveryGuided())say(title+"에 "+IT[q.item].n+"…");
  }
  if(j.phase!=="call"||j.heard)return;
  var d=hyp(j.npc.x-P.x,j.npc.y-P.y);
  if(hand.voice>G.T&&state.shout!==hand.voice){
    state.shout=hand.voice;
    var outer=hand.voice-G.T>4?22:5;
    if(d<outer*(los(P.x,P.y,j.npc.x,j.npc.y)?1:.65)&&!(state.cool>G.T)){
      state.reply=G.T+3.6;state.cool=G.T+54
    }
  }
  if(state.reply&&G.T>=state.reply){
    var delay=G.T-state.reply;state.reply=0;
    if(delay<9&&d<23){discoverySound(j,true);state.next=G.T+146}
  }
  if(G.T>=state.next&&!state.reply&&(!state.notice||state.notice.until<G.T)){
    // G.T is simulation minutes. Listening is limited to daytime nearby.
    state.next=G.T+(d>22?27:113+(G.seed%37));
    if(hourF()>=6&&hourF()<21)discoverySound(j,false)
  }
}
function discoveryListen(){
  if(P.act||P.sleep||G.over)return;
  walkTarget=null;
  startListening();
  startAct("숨죽여 듣는 중",1.45,function(){
    var j=G.ev.journey,nearest=null,best=wxK()==="rain"?7:10;
    for(var i=0;i<EN.length;i++){
      var e=EN[i];
      if(e.dead||e.fall>0||!((e.vel||0)>.15||e.bt>.6||e.wind>0||e.grab>0))continue;
      var d=hyp(e.x-P.x,e.y-P.y);
      var distance=d/(los(P.x,P.y,e.x,e.y)?1:.7);
      if(distance<best){best=distance;nearest=e}
    }
    if(nearest){
      var thump=nearest.bt>.6;
      if(thump)sfxAt("bang",nearest.x,nearest.y,.9);
      say(discoveryDirection(nearest.x,nearest.y)+" · "+(thump?"뭔가 두드리는 소리":best<4?"발소리가 가깝다.":"발소리가 난다."));
    }else if(!inCave()&&j&&j.phase==="call"&&!j.heard&&hyp(j.npc.x-P.x,j.npc.y-P.y)<(wxK()==="rain"?15:25)){
      var side=discoveryDirection(j.npc.x,j.npc.y);
      discoveryState().lastCall=side+" · 우물 근처";
      say(side+"에서 물 긷는 소리와 기침이 들린다.");
    }else say(wxK()==="rain"?"빗소리뿐이다.":"주변은 잠잠하다.")
  })
}
// Folded scraps point to existing, unopened supplies. Only scan on a completed
// search. Stable floor indices survive object deletion and save reordering.
function discoverySearch(o){
  var state=discoveryState(),here=I(o.x,o.y);
  var known=state.clues.find(function(p){return p.k===here});
  if(known&&!known.done){
    known.done=true;
    journalLine(BNAME[BL[known.b].type]+"의 쪽지 확인 · "+IT[known.item].n)
  }
  state.count++;
  if(state.clues.length>=5||(state.count-1)%4!==0)return;
  var set=[["hammer","axe","saw","stick"],["bandage","balm","cloth"],["pack","lamp","oil"],["nails","plank","axe"],["matzo","honey","barley"]];
  var wants=set[state.clues.length],options=[],from=I(P.x|0,P.y|0);
  for(var i=0;i<OB.length;i++){
    var box=OB[i],b=BL[box.b];
    if(!b||b.burnt||b.id===G.home||b.id===o.b||!BNAME[b.type]||!box.inv||box.srch||box.t==="holy"||box.t==="stash")continue;
    if(state.clues.some(function(p){return p.b===b.id}))continue;
    var best=wants.length;
    for(var a=0;a<box.inv.length;a++){
      var index=wants.indexOf(box.inv[a].id);
      if(index>=0&&index<best)best=index
    }
    if(best>=wants.length)continue;
    var d=hyp(box.x+.5-P.x,box.y+.5-P.y);
    options.push({b:b.id,k:I(box.x,box.y),item:wants[best],score:d+best*10+(b.type==="house"?8:0)})
  }
  options.sort(function(a,b){return a.score-b.score});
  for(i=0;i<Math.min(options.length,8);i++){
    var opt=options[i],path=journeyRoute(from,opt.k,false);
    if(!path||!path.length)continue;
    var first=path.find(function(cell){var k=I(cell.x|0,cell.y|0);return bid[k]===opt.b&&!solid(k)});
    if(!first||hyp(first.x-(opt.k%MW+.5),first.y-((opt.k/MW|0)+.5))<.1)continue;
    var clue={k:opt.k,item:opt.item,b:opt.b,x:first.x,y:first.y};
    state.clues.push(clue);state.pending=clue;
    journalLine("접힌 쪽지 · "+BNAME[BL[clue.b].type]+"에 "+IT[clue.item].n+" 보관");
    break
  }
}
function discoveryMap(){
  var j=G.ev.journey,d=discoveryState(),h="";
  if(j){
    var route=discoveryGuided(),hint=j.phase==="call"&&!j.heard?(d.lastCall?"마지막 소리 · "+d.lastCall:"물 긷는 곳에서 들려온 목소리"):journeyHUD().title;
    h+='<h4>'+escH(hint)+'</h4>';
    if(!G.ev.pin)h+='<div class="map-tabs"><button data-a="routeAssist">'+(route?'여정 안내 끄기':'여정 길 찾기')+'</button></div>'
  }
  h+=keepsakeList();
  if(d.clues.length){
    h+='<div class="atlas"><h4>발견한 쪽지</h4>';
    d.clues.forEach(function(q,i){
      var b=BL[q.b];if(!b||!IT[q.item])return;
      var state=b.burnt?"불에 탐":q.done?"확인함":discoveryDirection(q.x,q.y)+" · 표시";
      h+='<button data-a="cluePin" data-i="'+i+'" '+(q.done||b.burnt?'disabled':'')+'>'+escH(BNAME[b.type])+' · '+IT[q.item].n+'<small>'+state+'</small></button>'
    });
    h+='</div>'
  }
  return h
}


/* Underground art uses a small, deterministic tile cache. Walkable clay and
   the limestone shelf have independent textures. Solid rock stays in shadow. */
var grottoTiles=new Map();
function grottoArt(key,w,h,ox,oy,build){
  if(grottoTiles.has(key))return grottoTiles.get(key);
  var c=document.createElement('canvas');c.width=w*3;c.height=h*3;
  var q=c.getContext('2d');q.setTransform(3,0,0,3,ox*3,oy*3);
  function face(c,p){
    q.beginPath();q.moveTo(p[0],p[1]);
    for(var i=2;i<p.length;i+=2)q.lineTo(p[i],p[i+1]);
    q.closePath();q.fillStyle=c;q.fill()
  }
  function mark(c,x,y,w,h){q.fillStyle=c;q.fillRect(x,y,w,h)}
  function line(c,w,p){
    q.beginPath();q.moveTo(p[0],p[1]);
    for(var i=2;i<p.length;i+=2)q.lineTo(p[i],p[i+1]);
    q.strokeStyle=c;q.lineWidth=w;q.stroke()
  }
  build(q,mulberry(80123+key*61),face,mark,line);
  grottoTiles.set(key,c);
  return c
}
function grottoPaving(seed,road){
  return grottoArt((road?32:0)+seed,36,20,18,10,function(q,r,face,mark,line){
    q.transform(1,.5,-1,.5,0,-8.5);
    q.beginPath();q.rect(-.23,-.23,17.46,17.46);q.clip();
    mark(road?'#67584a':'#525252',-.25,-.25,17.5,17.5);
    // Split the cave bed along short, irregular mineral seams.
    for(var i=0;i<22;i++){
      var x=r()*21-3,y=r()*21-3,w=1+r()*6,h=.6+r()*5;
      face(r()<.52?'#171f234b':'#edd9b22c',[x,y,x+w*.56,y-.53,x+w,y+h*.25,x+w*.8,y+h,x+.54,y+h*.77])
    }
    if(road){
      for(i=0;i<3;i++){
        y=i*5.67;var joint=4+r()*8;
        for(var j=0;j<2;j++){
          x=j?joint:0;w=j?17-joint:joint;
          face('#40352eb8',[x,y,x+w,y,x+w,y+5.67,x,y+5.67]);
          face(j===0?'#97857199':'#b09d8390',[x+.22,y+.87,x+.84,y+.2,x+w-.51,y+.19,x+w-.22,y+4.8,x+w-1,y+5.37,x+.2,y+5.24]);
          line('#dac6a188',.25,[x+.26,y+1,x+.8,y+.24,x+w-.8,y+.21])
        }
      }
    }
    for(i=0;i<2;i++){
      x=r()*16;y=r()*13;
      var s=r()<.5?1:-1;
      line('#16171bba',.24,[x,y,x+s*1.7,y+1,x+s*3,y+.78,x+s*5.9,y+2.9]);
      line('#c1b59f72',.18,[x,y-.2,x+s*1.7,y+.75,x+s*3,y+.52]);
      line('#211d1db8',.19,[x+s*1.7,y+1,x+s*1.8,y+2.6,x+s*3.4,y+4.1])
    }
    if(!road&&seed%4===1){
      var puddle=[1,7,8,4,10,6,15,6,12,12,5,13,3,11];
      face('#32445094',puddle);line('#8ba09f77',.36,[2,8,4,11,9,9]);
      for(i=0;i<6;i++){x=r()*6+4;y=r()*5+6;line('#b0c4c177',.22,[x,y,x+1.5,y-1.5])}
    }
    for(i=0;i<100;i++)mark(r()<.53?'#1b1d1e79':'#f1e1ba6b',r()*17,r()*17,r()*.84+.12,r()*.43+.15);
    for(i=0;i<9;i++){
      x=r()*17;y=r()*17;w=.4+r()*1.38;
      face('#231c1acf',[x,y,x+w,y-.6,x+w,y+.48,x+.22,y+.63]);
      face('#b3a18c',[x-.2,y-.21,x+w*.3,y-.94,x+w,y-.62,x+w*.6,y+.18,x+.14,y+.24])
    }
  })
}
function grottoFloor(x0,y0,x1,y1){
  cx.fillStyle='#080d11';cx.fillRect(0,0,CW,CH);
  cx.save();
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
    var k=I(x,y);
    if(fl[k]===DIRT||st[k]===TWALL)continue;
    var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5);
    if(px<-HW||px>CW+HW||py<-HH||py>CH+HH)continue;
    var seed=hash2(x,y)*20|0;
    cx.globalAlpha=seen[k]?.84+.16*visionKnown[k]:.29;
    cx.drawImage(grottoPaving(seed,fl[k]===ROAD),px-18*Z,py-10*Z,36*Z,20*Z)
  }
  // A narrow band of contact shadow along the base of rock shelves.
  cx.globalAlpha=1;cx.beginPath();
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){
    k=I(x,y);
    if(st[k]!==TWALL||fl[k]===DIRT)continue;
    px=sx(x+.5,y+.5);py=sy(x+.5,y+.5);
    cx.moveTo(px+HW*1.26,py);cx.ellipse(px,py,HW*1.26,HH*1.22,0,0,6.284)
  }
  cx.fillStyle='#14101056';cx.fill();cx.restore()
}
function grottoRock(seed,cut){
  return grottoArt((cut?128:96)+seed,44,58,22,44,function(q,r,face,mark,line){
    var h=cut?3.6+r()*2:23+r()*8;
    for(var side=0;side<2;side++){
      q.save();q.transform(side?-1:1,.5,0,1,side?17:-17,0);
      var g=q.createLinearGradient(0,-h,0,1);
      g.addColorStop(0,'#25272a');g.addColorStop(.28,side?'#60584c':'#837461');
      g.addColorStop(.74,side?'#49413c':'#63594c');g.addColorStop(1,'#201f20');
      mark(g,-.13,-h,17.3,h+.16);
      q.beginPath();q.rect(-.12,-h,17.3,h+.18);q.clip();
      for(var i=0;i<8;i++){
        var a=-h+i*4+r()*1.2,b=a+3+r()*2,t=r()*5+7;
        face(r()<.5?'#1d212269':'#aa927546',[-.4,a,t,a-1.5,18,a-.67,17.2,b,t+1.5,b+.9,-.2,b+.63]);
        line('#1e191b97',.47,[-.2,a,t,a-1.5,18,a-.67]);
        line('#d8b98d8c',.35,[1,a+.38,t,a-1.03,t+2,a-.88])
      }
      for(i=0;i<13;i++){
        var x=r()*17,y=-r()*h,w=1+r()*6,z=2+r()*6;
        face('#1d1f2062',[x,y,x+w,y-1,x+w*.71,y+z*.7,x+.29,y+z]);
        face('#c9ad854c',[x,y,x+w*.7,y-.67,x+w*.38,y+z*.35]);
        line('#1d191abd',.32,[x,y,x+w*.39,y+z*.33,x+w*.2,y+z])
      }
      for(i=0;i<120;i++)mark(r()<.6?'#13161a78':'#ebddbb6b',r()*17,-r()*h,.09+r()*.79,.2+r()*.44);
      q.restore()
    }
    // Angular silhouettes break up the repeating diamond along the roof cut.
    face('#161a1d',[0,-h-8.9,17.4,-h,11,-h+3.8,4,-h+6.55,0,-h+8.7,-17.2,-h]);
    var edge=-17;
    while(edge<16){
      var end=Math.min(17,edge+3+r()*6),y0=-h+8.5-Math.abs(edge)*.5,y1=-h+8.5-Math.abs(end)*.5;
      var peak=(edge+end)*.5;
      face('#484441',[edge,y0,end,y1,peak+1,y1+1.37,peak-1,y0+1.02]);
      face(r()<.45?'#353334':'#202226',[edge,y0,peak,y0-2-r()*5,end,y1]);
      line('#ab99836b',.38,[edge,y0,peak+1,y1+1.37,end,y1]);
      edge=end
    }
    for(i=0;i<17;i++){
      x=r()*29-15;y=7.9-Math.abs(x)*.5;
      mark(r()<.45?'#372f2b':'#665d50',x,y-r()*1.1,r()*1.85+.31,r()*.9+.17)
    }
  })
}
function grottoWall(k,x,y){
  if(fl[k]===DIRT)return;
  var px=sx(x+.5,y+.5),py=sy(x+.5,y+.5);
  var front=st[k+1]!==TWALL||st[k+MW]!==TWALL;
  var cut=!front||isCut(k,x,y,-1);
  var pillar=!cut&&grottoPier(k);
  var tile=pillar?grottoColumn((x+y)%3):grottoRock(hash2(x+23,y)*19|0,cut);
  cx.globalAlpha=seen[k]?1:.39;
  cx.drawImage(tile,px-22*Z,py-44*Z,44*Z,58*Z);
  cx.globalAlpha=1;
  if(front&&!cut&&seen[k]&&grottoWick(k,x,y)){
    var east=st[k+1]!==TWALL;
    grottoLamp(px+(east?8.5:-8.5)*Z,py-9*Z,tf(k))
  }
}

// Only a walkable face can hold an oil lamp. Both the illumination and the
// clay bowl are sourced from the same world coordinate, including after load.
function grottoWick(k,x,y){
  return st[k]===TWALL&&fl[k]!==DIRT&&(st[k+1]===0||st[k+MW]===0)&&(hash2(x+317,y+27)<.145||grottoPier(k)&&x%4!==1&&y%4!==1)
}
function grottoLamps(){
  var p=caveStairs();
  if(p)visionEmit(p.x,p.y,4.82,.72);
  var x0=Math.max(0,(P.x|0)-18),x1=Math.min(MW-1,(P.x|0)+18);
  for(var y=Math.max(0,(P.y|0)-18);y<=Math.min(MH-1,(P.y|0)+18);y++){
    for(var x=x0;x<=x1;x++){
      var k=I(x,y);
      if(grottoWick(k,x,y)){
        var east=st[k+1]===0;
        visionEmit(x+(east?1.12:.5),y+(east?.5:1.12),4,.82)
      }
    }
  }
}
function grottoLamp(x,y,f){
  var light=grottoArt(212,64,64,32,32,function(q,r,face,mark,line){
    var g=q.createRadialGradient(0,0,.1,0,0,31);
    g.addColorStop(0,'#ffe37eeb');g.addColorStop(.18,'#ff963c90');
    g.addColorStop(.49,'#f170262d');g.addColorStop(1,'#ed6f1700');
    mark(g,-32,-32,64,64)
  });
  cx.save();cx.translate(x,y);cx.scale(Z,Z);
  var flicker=stillView&&stillView.matches?0:Math.sin(TM*9+y*.004)+Math.sin(TM*14);
  cx.globalAlpha=f*(.8+.075*flicker);cx.drawImage(light,-32,-35,64,64);
  cx.globalAlpha=f;
  cx.fillStyle='#241914';cx.fillRect(-3.6,1,7.3,1.76);cx.fillRect(-1,1,1.7,3.8);
  cx.fillStyle='#d57f38';cx.fillRect(-3.4,.83,6.7,.51);
  cx.beginPath();cx.ellipse(0,0,3.15,1.2,0,0,6.29);cx.fillStyle='#a65a22';cx.fill();
  cx.beginPath();cx.ellipse(0,-.6,3.35,.62,0,0,6.29);cx.fillStyle='#fcb142';cx.fill();
  cx.fillStyle='#fff3c1';cx.beginPath();cx.moveTo(0,-1);
  cx.quadraticCurveTo(-2.8,-1.7,.54*flicker,-6.4-.56*flicker);
  cx.quadraticCurveTo(2.74,-2.1,0,-1);cx.fill();cx.restore()
}
function grottoStairArt(rise){
  return grottoArt(rise?214:215,66,82,33,63,function(q,r,face,mark,line){
    // Rough-hewn double rail with seven distinct horizontal treads.
    q.save();q.transform(1,-.5,0,1,0,0);
    var g=q.createLinearGradient(0,-36,0,6);
    g.addColorStop(0,rise?'#eee8ca':'#0e1214');g.addColorStop(1,rise?'#8a968f':'#5b5550');
    if(rise){
      q.beginPath();q.arc(-8,-28,10.46,Math.PI,Math.PI*2);
      q.lineTo(2.46,-13);q.lineTo(-18.46,-13);q.closePath();q.fillStyle=g;q.fill();
      for(var i=0;i<9;i++){
        q.save();q.translate(-8,-28);q.rotate((i-4)*Math.PI/9);
        face(i%2?'#887762':'#9b8b71',[-2.5,-14.4,2.46,-14.4,1.55,-9.5,-1.55,-9.5]);
        line('#4b4035',.5,[2.48,-14.3,1.6,-9.5]);line('#ebe5cf',.46,[-1.55,-9.5,1.55,-9.5]);q.restore()
      }
      for(i=0;i<4;i++){
        mark('#5b5044',-22,-28+i*4,4.8,3.8);mark('#a5977b',1.1,-28+i*4,4.63,3.8);
        mark('#dbbc89',-22,-28+i*4,.54,3.8);mark('#edd4a6',1,-28+i*4,.61,3.8)
      }
    }
    face('#211f1c',[-20,-11,1,-11,20,9.7,-1,9.7]);
    for(i=0;i<7;i++){
      var x=-8.5+i*2.8,y=rise?-15.3+i*3.8:-8.5+i*2.8;
      var c=rise?['#efe8cb','#ded9bf','#cec3a3','#cdb995','#c2b693','#b6a386','#a58e74'][i]:
        ['#181817','#211f1d','#332f2b','#514638','#73624b','#a59073','#c4ac8b'][i];
      face('#514638',[x-9,y+2.86,x+9,y+2.86,x+9,y+4.41,x-9,y+4.41]);
      face(c,[x-9,y,x+8.9,y,x+11.71,y+2.86,x-6.21,y+2.86]);
      line(rise||i>3?'#ffe7b5a0':'#554c3c',.48,[x-6.18,y+2.77,x+11.5,y+2.77]);
      for(var j=0;j<6;j++)mark('#3a2f244f',x-6+r()*14,y+r()*2.22,r()+.18,.27);
      for(j=0;j<2;j++){
        var t=x-12.6+j*21.62;
        face('#4c4035',[t,y-.9,t+3.4,y-1,t+6.2,y+1.8,t+6.2,y+5.6,t+2.9,y+5.6,t,y+2.5]);
        face(i%2?'#b09d83':'#9d896f',[t,y-1,t+3.4,y-1,t+6.2,y+1.8,t+2.8,y+1.8]);
        line('#edd2a6',.45,[t,y-.99,t+3.4,y-1,t+6.2,y+1.8])
      }
    }
    q.restore();
    if(!rise){
      // A small carved limestone marker beside the descent.
      q.save();q.translate(28,1);
      face('#453c32',[-19,6,-14,2,-14,-15,-19,-13]);
      face('#88765e',[-19,6,-23,3,-23,-15,-19,-13]);
      face('#d2bfa1',[-24,-15.5,-19,-18,-13,-15.5,-19,-12.5]);
      for(i=0;i<3;i++)line('#322820a6',.37,[-23,-2-i*4,-19,.3-i*4,-14,-2-i*4])
      line('#ffe2a9',.81,[-21,-11,-21,-5,-22,-7,-21,-5,-20,-6]);
      q.restore()
    }
  })
}
function grottoSteps(rise){
  var p=caveStairs();if(!p)return;
  var px=sx(p.x,p.y),py=sy(p.x,p.y);
  if(px<-40*Z||px>CW+40*Z||py<-28*Z||py>CH+65*Z)return;
  var k=I(p.x|0,p.y|0),lit=tf(k);
  cx.save();cx.globalAlpha=lit;
  cx.fillStyle='#12120f9c';cx.beginPath();cx.ellipse(px,py,26*Z,11*Z,0,0,6.29);cx.fill();
  cx.drawImage(grottoStairArt(rise),px-33*Z,py-63*Z,66*Z,82*Z);
  cx.restore();
  if(!rise)grottoLamp(px+9*Z,py-15.8*Z,lit)
}
function grottoAir(){
  var p=caveStairs();if(!p||!seen[I(p.x|0,p.y|0)])return;
  var px=sx(p.x,p.y),py=sy(p.x,p.y);
  if(px<-82*Z||px>CW+48*Z||py<-40*Z||py>CH+103*Z)return;
  var ray=grottoArt(216,118,120,45,98,function(q,r,face,mark,line){
    var g=q.createLinearGradient(0,-96,0,14);
    g.addColorStop(0,'#d7f6ff00');g.addColorStop(.41,'#c2e2ff34');
    g.addColorStop(.73,'#e0f7ff55');g.addColorStop(1,'#b2e4ff00');
    face(g,[27,-96,44,-94,7,16,-29,11]);face(g,[46,-89,49,-88,14,10,9,13]);
    face(g,[21,-65,25,-65,-6,14,-20,8]);
    var halo=q.createRadialGradient(-8,-24,0,-8,-24,32);
    halo.addColorStop(0,'#fcf5d2a3');halo.addColorStop(1,'#abcfff00');
    mark(halo,-40,-57,64,64)
  });
  cx.save();cx.translate(px,py);cx.scale(Z,Z);
  cx.globalAlpha=tf(I(p.x|0,p.y|0))*(hyp(P.x-p.x,P.y-p.y)<.95?.34:.66);
  cx.drawImage(ray,-45,-98,118,120);
  if(!OPT.low){
    var t=stillView&&stillView.matches?0:TM;
    for(var i=0;i<28;i++){
      var u=(hash2(i,733)+t*.043)%1;
      cx.fillStyle='rgba(250,246,216,'+(.83*Math.sin(u*Math.PI))+')';
      cx.fillRect(-24+hash2(i,234)*29+u*42+Math.sin(t+i)*2,7-u*74,.67,.56)
    }
  }
  cx.restore()
}

// Bronze staff, small gilded eagle and wool vexillum on the city gate piers.
function cityStandard(x,y,east){
  var cloth=grottoArt(220,26,60,13,25,function(q,r,face,mark,line){
    mark('#332419',-1,-18,2,32);mark('#ae8950',-.8,-18,.66,29);
    face('#bd9046',[0,-24,1.76,-19.1,0,-17,-1.8,-19.1]);
    line('#ffdc92',.5,[0,-23,-.93,-19.4,0,-17.7]);
    mark('#462815',-12,-16,24,1.8);mark('#cea35f',-12,-16,24,.71);
    for(var i=-9;i<=9;i+=6)mark('#bb8946',i-.5,-16.52,1.1,4.44);
    var g=q.createLinearGradient(-10,0,10,0);
    ['#4f1714','#94332b','#6f2220','#a24732','#7b241a','#48181b'].forEach(function(c,i){g.addColorStop(i/5,c)});
    face(g,[-10,-13,10,-13,10,11,7,10.88,7,12,1,12,0,11,-4,11.4,-5,12.7,-10,11]);
    line('#c4934d',.55,[-8.8,-12.4,-8.8,9.86,8.8,9.86,8.8,-12.4,-8.8,-12.4]);
    for(i=-9;i<=9;i++){
      mark(i%2?'#a5733b':'#e7b461',i,11.3,.6,1+r()*1.72);
      for(var j=0;j<8;j++)mark(r()<.5?'#e8b68b3c':'#190f102f',i,-12+r()*22,.4,.93)
    }
    for(i=0;i<2;i++){
      q.save();q.scale(i?-1:1,1);
      face('#d4a750',[0,-5,7.3,-8.3,6.4,-5,2,-2.1,6,-4,5,-2.4,1,.32,3.3,1.2,1.2,1.7,0,.32]);
      line('#f0c979',.55,[0,-5,7.1,-8.3]);
      line('#ca914c',.5,[0,7.24,5,4.89,6.7,.54]);
      for(j=0;j<4;j++){
        var t=.66+1.36*j,u=6.87-.54*j;
        face('#ce9d49',[t,u,t-.25,u-2.1,t+.77,u-.74])
      }
      q.restore()
    }
    face('#ffdb86',[-1,-4,-.8,-7,1,-7.8,2.5,-6.5,.72,-6,.52,-4]);
    face('#d8a456',[-.9,-1,1,-1,2.3,3.46,-2.2,3.46])
  });
  cx.save();cx.translate(x,y);cx.scale(Z,Z);
  cx.transform(east?-1:1,.49,0,1,east?8.5:-8.5,3.1);
  cx.fillStyle='#1d10154d';cx.fillRect(-8,1,17,15.5);
  cx.drawImage(cloth,-11.1,-22,22.2,52);cx.restore()
}

function grottoPier(k){
  return !st[k-1]&&!st[k+1]&&!st[k-MW]&&!st[k+MW]
}
// Cut blocks and fluting distinguish the excavated chambers from the galleries.
function grottoColumn(seed){
  return grottoArt(240+seed,44,58,22,44,function(q,r,face,mark,line){
    function drum(size,y,h,light,dark,cap){
      face(light,[-size,y-h,0,y-h+size*.5,0,y+size*.5,-size,y]);
      face(dark,[0,y-h+size*.5,size,y-h,size,y,0,y+size*.5]);
      face(cap,[-size,y-h,0,y-h-size*.5,size,y-h,0,y-h+size*.5]);
      line('#d8bb8973',.47,[-size,y-h,0,y-h+size*.5,size,y-h])
    }
    drum(16,0,4,'#81715e','#554f47','#9e9277');
    drum(13.3,-4,2.8,'#6f5640','#433f37','#b2a083');
    drum(11.6,-6.8,19,'#988a6f','#615340','#312f28');
    for(var i=0;i<2;i++){
      q.save();q.transform(i?-1:1,.5,0,1,i?11.6:-11.6,0);
      for(var j=0;j<4;j++){
        var x=.87+j*2.71;
        mark('#201b1554',x,-25,1.59,17);mark('#e7c9977a',x+1.62,-25,.38,16.8)
      }
      for(j=0;j<64;j++)mark(j%2?'#32251c61':'#edc8867b',r()*11,-25+r()*18,r()*.6+.22,.44);
      line('#2c231bc9',.56,[2,-7,3.6,-10,3.3,-12,6,-15,5.7,-17]);
      q.restore()
    }
    drum(12.3,-25.8,1.4,'#b7a07e','#705939','#958266');
    drum(13.4,-27.2,2.8,'#5d5142','#3c332a','#bbaa8b');
    drum(15.3,-30,3.8,'#a29171','#62513f','#494036');
    for(i=0;i<21;i++)mark('#2a211c8e',r()*14-7,-37+r()*6,r()*1.43+.4,.56)
  })
}

// Share inventory path data directly. This keeps loose finds recognizable
// without parsing markup, decoding new images, or floating above the floor.
function groundStillLife(g,x,y,asImage){
  var id=g.it.id;
  var paint=groundPaint[id]||groundPaint[id==="smoked"?"quail":id==="raisins"?"grapes":id==="fishpot"?"stew":"pack"];
  if(!paint||typeof Path2D==="undefined")return false;
  if(!paint.tile){
    var c=document.createElement('canvas');c.width=c.height=72;
    var q=c.getContext("2d");q.scale(2,2);q.translate(2,2);
    var a=new Path2D(paint[0]),b=new Path2D(paint[2]),d=new Path2D(paint[4]);
    q.lineWidth=2.35;q.lineJoin="round";q.strokeStyle="#251c14";
    q.stroke(a);q.stroke(b);q.stroke(d);
    q.fillStyle="#"+paint[1];q.fill(a);
    q.fillStyle="#"+paint[3];q.fill(b);
    q.fillStyle="#"+paint[5];q.fill(d);
    q.globalCompositeOperation="source-atop";
    var gloss=q.createLinearGradient(0,0,7,32);
    gloss.addColorStop(0,"#f2e0a927");gloss.addColorStop(.5,"#42383226");gloss.addColorStop(1,"#30241c80");
    q.fillStyle=gloss;q.fillRect(-2,-2,36,36);
    paint.tile=c
  }
  if(asImage)return paint.tile;
  var size=g.fg?10:g.it.id==="stone"?9:IT[id]&&IT[id].c==="w"?16:13;
  cx.save();cx.translate(x,y);cx.scale(Z,Z);
  cx.fillStyle="#130e0abb";cx.beginPath();cx.ellipse(.72,.4,size*.49,size*.18,0,0,6.29);cx.fill();
  cx.translate(0,-size*.29);cx.rotate((hash2(13*g.x,17*g.y)-.5)*.71);
  cx.drawImage(paint.tile,-size*.5,-size*.39,size,size*.83);
  cx.restore();return true
}

/* Two distinct world grids. Saves keep the original overworld record intact.
   The undercroft layout is generated from the seed, so only its changing
   inhabitants, loose items, chart, pins and survivor position need storage. */
var caveTop=null;
function inCave(){return !!caveTop}
function caveMouth(){
  var p=G&&G.ev.cave&&G.ev.cave.mouth;
  return p||{x:47.5,y:24.5}
}
function caveStairs(){return inCave()?{x:28.5,y:64.5}:caveMouth()}
function caveRelic(){return {x:71.5,y:31.5}}
function caveLocate(){
  var data=G.ev.cave||(G.ev.cave={});
  if(data.mouth)return;
  // Older settlements may already have fortifications occupying the road.
  for(var i=0;i<18;i++){
    var x=47+i%2,y=24+(i>>1),k=I(x,y);
    if(!st[k]&&oid[k]<0&&!districtReserved(k)&&journeyRoute(I(P.x|0,P.y|0),k,true)){
      data.mouth={x:x+.5,y:y+.5};return
    }
  }
  // If the current survivor sealed themselves in, leave an entrance
  // outside: clearing their barricades should still reveal the stairs.
  for(var row=21;row<=45;row++)for(var col=47;col<=48;col++){
    var cell=I(col,row);
    if(!st[cell]&&oid[cell]<0&&!districtReserved(cell)){
      data.mouth={x:col+.5,y:row+.5};return
    }
  }
}
function caveSurface(){
  return {fl,st,shp,bhp,lck,bid,oid,seen,BL,OB,GI,EN,FG,TF,districtSprites,
          pin:G.ev.pin,packs:G.ev.packs,fort:G.ev.fort,grow:G.ev.grow}
}
function caveRecord(active){
  var d=G.ev.cave;
  d.active=active;d.x=P.x;d.y=P.y;d.pin=G.ev.pin;d.packs=G.ev.packs;
  d.seen=packBits(seen);
  d.items=GI.map(g=>[g.x,g.y,packI([g.it])[0]]);
  d.lockers=OB.filter(function(o){return o.refuge}).map(function(o){
    return {id:o.refuge,items:packI(o.inv),searched:!!o.srch,label:o.label||0}
  });
  d.foes=EN.filter(e=>!e.dead&&e.hp>0).map(e=>[e.t,e.x,e.y,e.hp,e.s,e.tx,e.ty,e.fall||0])
}
function caveSaveMap(){
  if(!inCave())return {st,shp,bhp,lck,seen,BL,OB,GI,EN,FG,ev:G.ev};
  caveRecord(true);
  var w=caveTop;
  return {...w,ev:{...G.ev,pin:w.pin,packs:w.packs,grow:w.grow,fort:w.fort}}
}
function caveCarve(){
  fl=new Uint8Array(NT).fill(DIRT);st=new Uint8Array(NT).fill(TWALL);
  shp=new Int16Array(NT);bhp=new Int16Array(NT);lck=new Uint8Array(NT);
  bid=new Int16Array(NT).fill(-1);oid=new Int16Array(NT).fill(-1);
  seen=new Uint8Array(NT);TF=new Float32Array(NT);
  BL=[];OB=[];GI=[];EN=[];FG={};districtSprites=[];
  // The lower gallery loops past a guard room. The upper route winds through
  // a burial chamber and meets it again by the reliquary.
  var rng=mulberry(G.seed^0x5c02);
  function dig(x,y,f){var k=I(x,y);st[k]=0;fl[k]=f||STONEF}
  function bore(x,y){
    for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++)dig(x+a,y+b)
  }
  function passage(nodes){
    var x=nodes[0],y=nodes[1];
    for(var n=2;n<nodes.length;n+=2){
      while(x!==nodes[n]||y!==nodes[n+1]){
        bore(x,y);
        if(x!==nodes[n])x+=Math.sign(nodes[n]-x);else y+=Math.sign(nodes[n+1]-y)
      }
    }
    bore(x,y)
  }
  passage([28,64,28,57,36,57,36,52,43,52]);
  passage([43,52,43,43,38,43,38,34,51,34,51,39,61,39,61,31,71,31]);
  passage([43,52,51,52,51,57,62,57,62,50,71,50,71,31]);
  passage([51,52,51,39]);passage([61,39,71,39]);
  passage([38,43,27,43,27,36]);passage([62,57,62,67,54,67]);
  passage([51,34,51,25,44,25]);passage([71,50,80,50,80,45]);
  [[28,64,5,4],[36,57,3,4],[43,52,5,4],[38,34,5,4],[27,36,4,4],
   [51,39,4,4],[44,25,4,3],[61,39,4,4],[54,67,4,3],[62,57,5,5],
   [71,50,4,4],[80,45,3,3],[71,31,6,5]].forEach(function(r){
    var [x,y,w,h]=r;
    for(var a=-w;a<=w;a++)for(var b=-h;b<=h;b++){
      var d=(a*a/(w*w)+b*b/(h*h));
      if(d<.94+rng()*.36)dig(x+a,y+b,d<.42?ROAD:STONEF)
    }
  });
  [[38,34],[43,52],[62,57],[71,31]].forEach(function(r){
    for(var a of [-2,2])for(var b of [-2,2])st[I(r[0]+a,r[1]+b)]=TWALL
  });
  for(var k=0;k<NT;k++)if(!st[k]){
    for(var v of D8){var q=k+v[0]+v[1]*MW;if(st[q])fl[q]=STONEF}
  }
  // Cut alcoves into solid rock. Existing walking tiles are never occupied.
  dig(23,64);dig(23,63);dig(23,65);dig(54,64);dig(55,64);
  caveLockers();
  dijk(TF,[I(43,52)],0,0,MW-1,MH-1,1e8)
}
function caveStock(){
  var d=G.ev.cave;
  if(d.foes){
    unpackBits(d.seen,seen);
    d.items.forEach(function(g){
      var it=unpackI([g[2]])[0];if(it)GI.push({x:g[0],y:g[1],it:it})
    });
    d.foes.forEach(function(q){
      if(!ET[q[0]])return;
      var e=spawnE(q[0],q[1],q[2],q[4]==="wander"?"wander":"go");
      e.hp=q[3];e.tx=q[5];e.ty=q[6];e.fall=q[7]
    });return
  }
  [[30,62,"torch"],[26,63,"stone",4],[34,56,"staff"],[43,50,"bandage",2],
   [27,35,"sling"],[28,36,"stone",8],[37,33,"matzo",2],[44,25,"shield"],
   [44,26,"oil"],[52,40,"dates",3],[60,38,"hyssop"],[54,67,"lamp"],
   [55,67,"oil",2],[61,59,"bandage"],[72,48,"honey"],[80,45,"skin"],
   [69,31,"scroll"],[74,30,"hyssop",2]].forEach(function(q){
    var item=addTo([],q[2],q[3]||1);if(item.id==="skin")item.c=4;
    if(item.id==="scroll")item.b=Math.abs(G.seed)%VS.length;
    GI.push({x:q[0]+.5,y:q[1]+.5,it:item})
  });
  [[37,54,"shade"],[44,51,"shade"],[34,43,"runner"],[40,34,"shade"],
   [46,25,"whisper"],[50,40,"shade"],[53,57,"runner"],[59,67,"shade"],
   [63,57,"shade"],[70,49,"whisper"],[79,45,"shade"],[61,36,"runner"],
   [72,38,"shade"],[69,30,challenge()==="story"?"shade":"brute"]].forEach(function(q){
    spawnE(q[2],q[0]+.5,q[1]+.5,"wander")
  })
}
function caveEnter(resume){
  var d=G.ev.cave;
  caveTop=caveSurface();
  if(!resume&&caveTop.pin&&hyp(caveTop.pin.x-caveMouth().x,caveTop.pin.y-caveMouth().y)<1)caveTop.pin=null;
  G.ev.packs=d.packs||[];G.ev.pin=d.pin;G.ev.grow=null;G.ev.fort=null;
  caveCarve();caveStock();
  var p=caveStairs();
  P.x=resume?d.x:p.x;P.y=resume?d.y:p.y;
  if(!Number.isFinite(P.x+P.y)||solidXY(P.x|0,P.y|0)){P.x=p.x;P.y=p.y}
  if(!resume)P.fa=-Math.PI/2;
  d.active=true;caveRefresh()
}
function caveLeave(){
  caveRecord(false);
  var w=caveTop;
  ({fl,st,shp,bhp,lck,bid,oid,seen,BL,OB,GI,EN,FG,TF,districtSprites}=w);
  G.ev.pin=w.pin;G.ev.packs=w.packs;G.ev.fort=w.fort;G.ev.grow=w.grow;
  caveTop=null;
  var p=caveMouth();
  P.x=p.x;P.y=p.y;P.fa=Math.PI/2;
  caveRefresh()
}
function caveRefresh(){
  resetControls();resetView();P.kvx=P.kvy=P.mv=P.grabT=P.swing=0;P.strike=null;
  P.running=P.sprinting=false;P.bub=null;P.act=null;
  hordeWorld=visionGame=journeyNav=null;
  PFT=SHK=CTT=VT=HUDT=0;PFX=PFY=-1;
  FX=[];NZ=[];roofOpacity=[];HC={};
  computeVis();findCtx()
}
function caveNear(){
  var p=caveStairs();
  return hyp(P.x-p.x,P.y-p.y)<1.75&&los(P.x,P.y,p.x,p.y)
}
function caveUse(){
  if(!caveNear()||P.act||G.over||P.sleep)return;
  if(P.grabT>0||P.swing>0||P.strike)return toast("먼저 공격을 피하고 계단을 이용하세요.");
  walkTarget=null;
  startAct(inCave()?"지상으로 올라가는 중":"지하 동굴로 내려가는 중",.85,function(){
    if(!caveNear())return;
    if(inCave())caveLeave();else caveEnter(false);
    sfx("rustle");saveGame();
    toast(inCave()?"지하 동굴 · 지도에서 돌아갈 계단을 찾을 수 있어요.":"북문 안쪽 · 지상으로 돌아왔어요.")
  })
}
function caveContext(C){
  if(!caveNear())return;
  var p=caveStairs();
  C.push({sc:-1.2,a:[{cell:I(p.x|0,p.y|0),lb:inCave()?"계단 오르기 · 북문":"계단 내려가기 · 지하 동굴",ic:sigil("foot"),fn:caveUse}]})
}
function caveTap(px,py){
  var p=caveStairs();
  if(!seen[I(p.x|0,p.y|0)]||hyp(px-sx(p.x,p.y),(py-sy(p.x,p.y))*1.55)>Math.max(18,HW*1.18))return false;
  if(caveNear())caveUse();else walkTo(p.x,p.y);
  return true
}
function caveMapTools(extra){
  var codex=typeof codexMap==="function"?codexMap():"";
  return '<div class="map-side svscroll"><h3>지하 동굴</h3>'+newsMap()+'<p>입구 피신함 곁에서 가방을 열어 물과 식량을 미리 넣어 두세요. 등불을 켜면 악귀도 빛을 봅니다.</p><div class="map-tabs"><button data-a="caveStairs">지상 계단</button>'+refugeButtons()+extra+
    (G.ev.pin?'<button data-a="mapClear">표식 지우기</button>':'')+'</div>'+codex+'</div>'
}

/* 동쪽 나루. 세 물길이 겹치는 두 칸만 잔교로 바꿔서 다리와 잇는다. */
function harbourSpot(){
  return {x:Math.max(RCX[45],RCX[46],RCX[47])-.5,y:45.5}
}
function harbourPrepare(resume){
  var x=harbourSpot().x|0;
  fl[I(x,45)]=fl[I(x,46)]=BRIDGE;
  // 원래 강변에 지은 시설이나 놓아 둔 물건은 물에 잠기지 않는다.
  if(resume&&!(resume.g&&resume.g.ev&&resume.g.ev.wideHarbour))return;
  for(var y=38;y<=46;y++)for(var side=-1;side<=1;side+=2){
    var radius=y>=40&&y<=44?3:2;
    for(var i=2;i<=radius;i++){
      var k=I(RCX[y]+i*side,y);
      if(st[k]||oid[k]>=0||bid[k]>=0)break;
      fl[k]=WATER
    }
  }
}
function drawHarbour(sheet){
  if(typeof inCave==="function"&&inCave())return;
  var p=harbourSpot(),X=sx(p.x,p.y),Y=sy(p.x,p.y);
  if(!sheet&&(X<-140*Z||X>CW+68*Z||Y<-52*Z||Y>CH+134*Z))return;
  var q=sheet||cx,time=OPT.low||sheet?0:TM,bob=Math.sin(time*1.52)*.67,roll=Math.cos(time*1.24)*.009;
  var tar="#281d19",gold="#d8a558",rope="#c59a62";
  function path(d){q.beginPath();q.moveTo(d[0],d[1]);for(var i=2;i<d.length;i+=2)q.lineTo(d[i],d[i+1])}
  function fill(c,d){path(d);q.closePath();q.fillStyle=c;q.fill()}
  function line(c,w,d){path(d);q.strokeStyle=c;q.lineWidth=w;q.stroke()}
  function oval(c,x,y,w,h,a){q.beginPath();q.ellipse(x,y,w,h,a||0,0,Math.PI*2);q.fillStyle=c;q.fill()}
  function cable(d,w){line("#251d18bd",w+.45,d);line(rope,w,d)}
  function grad(x,y,x1,y1,colors){
    var g=q.createLinearGradient(x,y,x1,y1);
    colors.forEach(function(c,i){g.addColorStop(i/(colors.length-1),c)});
    return g
  }
  function post(x,y){
    oval("#0d241f64",x,y,4.5,2);
    fill(grad(x-2,0,x+2,0,["#463327","#906039","#35241a"]),[x-1.9,y,x-2,y-10,x+2,y-10,x+1.9,y]);
    oval(rope,x,y-10,2,1);oval("#644128",x,y-10,1.1,.5);
    for(var i=0;i<3;i++)line(i===2?"#6c492e":rope,.62,[x-2,y-8+i,x,y-7.45+i,x+2,y-8+i])
  }
  q.save();q.lineJoin=q.lineCap="round";
  if(sheet){q.translate(91,382);q.scale(3,3)}
  else{q.translate(X,Y);q.scale(Z,Z);q.globalAlpha=tf(I(p.x|0,45))}
  post(-36,10);post(-19,18);post(0,-7);post(16,1);
  cable([-36,3,-30,8,-24,11,-19,11],.8);
  // 고물 계류삭과 배 밑의 물결
  var dx=17*4.08,dy=-8.5*2.08; // 계류 위치 (잔교에서 동쪽 1칸, 북쪽 3.08칸)
  cable([0,-14,10,-10,dx-42,dy+5+bob],.84);
  cable([16,-6,dx-28,dy+8+bob],.92);
  fill("#4c3624",[4,-4,12,.6,dx-30,dy+10+bob,dx-39,dy+6+bob]);
  for(var i=0;i<6;i++){
    var u=i/6,a=4+27*u,b=-5-7*u+u*bob;
    fill(i%2?"#a67445":"#95663c",[a,b,a+8,b+4,a+12,b+3,a+4,b-1]);
    line("#f1ca8966",.42,[a,b,a+8,b+4])
  }
  q.translate(dx,dy);
  oval("#06211e65",0,1,51,14,-.455);
  oval("#0c1a19a8",0,1,44,11,-.46);
  if(!OPT.low)for(var j=0;j<39;j++){
    var h=hash2(j,21),t=time*1.37+j*3.8,x=(h-.5)*85+Math.sin(t)*1.25,y=-x*.5+Math.cos(t*.71)+((j%3)-1)*(6+hash2(j,27)*7);
    line(j%4?"#b2efe05c":"#e8f7cfb2",.38+h*.58,[x-4,y+.4,x,y,x+2.7,y-.4])
  }
  q.translate(0,bob);q.rotate(roll);
  // 선미의 휘어진 목재와 키
  fill("#46291c",[-43,14,-50,-8,-53,-11,-51,-16,-47,-15,-46,-13,-49,-12,-45,-8,-35,7]);
  line(gold,.85,[-43,9,-48,-8,-51,-11,-50,-14,-48,-14]);
  line(tar,2.7,[-29,0,-49,24]);line("#965b2e",1.35,[-29,0,-49,24]);
  fill("#49281c",[-44,16,-51,21,-52,27,-48,26,-43,20]);
  // 갑판과 현측
  fill(tar,[-45,3,-35,-1,-17,-12,12,-26,32,-32,43,-34,47,-40,44,-20,31,-7,11,6,-17,20,-32,22,-40,19]);
  fill("#76402b",[-43,4,-34,1,-15,-11,11,-24,32,-30,43,-32,25,-12,-11,6,-27,10]);
  fill(grad(-2,-20,5,-2,["#5d321c","#ac7445","#724024"]),[-39,8,-20,-6,13,-22,39,-30,24,-11,-23,12]);
  line("#edba72",1.3,[-43,4,-34,0,-17,-11,12,-25,33,-31,43,-33]);
  for(var s=-23;s<31;s+=6){
    line("#412315",1.75,[s-9,-s*.5-15,s+8,-s*.5-7]);
    line("#d6995b",.69,[s-9,-s*.5-15.6,s+8,-s*.5-7.6])
  }
  line(tar,3.8,[0,-10,0,-98]);line("#986039",2.45,[0,-10,0,-98]);line("#eebb73",.64,[-.74,-10,-.74,-98]);
  for(j=0;j<3;j++)line(rope,.7,[-2,-16+j,2,-16+j]);
  function jar(x,y){
    oval("#351a1378",x+1.7,y,5.1,2.5);
    oval("#402216",x,y-4,4.1,5.6);
    oval(grad(x-4,0,x+4,0,["#ab522e","#e58c4c","#71351d"]),x,y-4,3.66,5.1);
    line("#5d281b",.74,[x-3.5,y-5,x-5,y-8,x-2,y-9,x,y-7,x+2,y-9,x+4.5,y-8,x+3.5,y-5]);
    line("#f1c791",.7,[x-3.2,y-5,x,y-4,x+3.2,y-5]);
    oval("#dd985c",x,y-9.4,2.5,1.22);oval("#512617",x,y-9.4,1.53,.8)
  }
  jar(-25,6);jar(-17,2);jar(-18,8);jar(18,-12);jar(25,-16);jar(12,-9);
  // 용골에서 현까지 휘어 있는 켜
  var rim=[-44,4,-34,9,-25,10,-14,7,5,-2,26,-14,39,-26,46,-38];
  var keel=[-39,16,-33,21,-24,21,-12,17,7,8,27,-5,40,-16,44,-23];
  function plank(f){return rim.map(function(n,i){return n*(1-f)+keel[i]*f})}
  fill(grad(-4,-16,7,7,["#dc9145","#aa5834","#703c24","#341f18"]),rim.concat([44,-23,40,-16,27,-5,7,8,-12,17,-24,21,-33,21,-39,16]));
  for(j=1;j<5;j++)line("#281c18a8",.58,plank(.2*j));
  line("#8b2820",2.3,plank(.39));line(gold,.77,plank(.52));line(tar,2.9,rim);line("#da9852",1.7,rim);line("#ffdb92",.55,plank(-.055));
  for(j=0;j<6;j++){
    x=j*10-22;y=-x*.5+.2;oval(tar,x,y+1.9,.71,.56);
    line("#ffd68275",.45,[x-2,y+5,x+1,y+3.55])
  }
  line("#61301d",3,[42,-22,47,-39,51,-42]);line(gold,1,[43,-23,48,-39,51,-41]);
  oval("#edc77b",36,-16.5,3.7,1.93,-.73);oval("#231b17",36.8,-17,1.28,1.54);
  line("#e6f7d8ab",.83,[-39,18,-32,22,-22,21,-16,19]);
  line("#d1efdc99",.64,[18,1,27,-4,31,-7]);
  // 올린 돛의 활대와 삭구
  cable([-42,4,-18,-45,0,-96,26,-64,47,-38],.73);
  cable([-30,-85,-31,-42,-34,8],.58);cable([28,-63,35,-48,40,-26],.56);
  line(tar,2.2,[-33,-88,30,-62]);line("#ad6b3f",1.22,[-33,-88,30,-62]);line("#f5c77e",.5,[-33,-88.6,30,-62.6]);
  // 돛폭마다 곡선을 이어 바람에 부풀어 오르게 한다.
  var wind=Math.sin(time*1.5)*1.25;
  function cloth(u,v){
    var a=Math.sin(v*Math.PI),b=Math.sin(u*Math.PI);
    return [-29+55*u+v*(2-5*u)+a*(8+wind+2*b),-86+22.7*u+v*(43-7*u)-a*3-b*v*5]
  }
  var linen=grad(4,-81,-8,-30,["#95704a","#edcd91","#f9e5b1","#dcb87d","#825637"]);
  function band(a,b,c){
    var d=[];
    for(var i=0;i<=16;i++)d.push.apply(d,cloth(i/16,a));
    for(i=16;i>=0;i--)d.push.apply(d,cloth(i/16,b));
    fill(c,d)
  }
  band(0,1,linen);band(.105,.134,"#984127");band(.16,.173,"#bd5430");
  band(.775,.794,"#974025");band(.82,.923,"#a8442b");band(.94,.953,"#7d3526");
  for(j=0;j<=9;j++){
    var seam=[];
    for(var v=0;v<=12;v++)seam.push.apply(seam,cloth(j/9,v/12));
    line("#683e2369",.68,seam);line("#ffedc86e",.54,seam.map(function(z,i){return i%2?z:z-.7}));
    var hem=cloth(j/9,0);line(rope,.7,[hem[0],hem[1]-1.4,hem[0]+.5,hem[1]+1.1])
  }
  cable([-27,-43,-29,-15,-24,10],.6);cable([23,-28,27,-22,32,-19],.6);
  oval(gold,0,-98,1.86,1.62);
  fill("#ae3824",[0,-96,-7,-97,-17,-102+wind,-26,-100+wind,-17,-98+wind,-9,-92,0,-90]);
  line("#e79e59",.66,[0,-95,-7,-96,-17,-101+wind,-24,-100+wind]);
  q.restore()
}

/* The testimony belongs to the house church, not the current survivor.
   The pages are fixed once, including for a save created before this chapter. */
var TESTIMONY=[
  ["탄생","들판의 목자들","밤에 양 떼를 지키던 목자들이 달려왔습니다. 구유에 누운 아기를 만났다며 온 백성에게 기쁜 소식을 전했습니다.","누가복음 2장","inn"],
  ["부르심","그물을 두고","갈릴리 물가에서 형제들이 그물을 놓았습니다. 예수께서 사람을 낚는 어부로 삼겠다고 하시자 그분을 따라나섰습니다.","마가복음 1장","synagogue"],
  ["십자가","곁에 남은 사람들","십자가 곁에 남은 이들이 있었습니다. 예수께서 어머니를 제자에게 맡기셨고, 그날부터 제자는 그분을 자기 집에 모셨습니다.","요한복음 19장","carpenter"],
  ["부활","무덤을 떠나","새벽에 무덤을 찾은 여인들은 예수께서 살아나셨다는 소식을 들었습니다. 두렵고도 기쁜 마음으로 제자들에게 달려갔습니다.","마태복음 28장"]
];
var CONCLUSIONS={
 gospel:["진 엔딩","다음 사람의 손으로","문을 세 번 두드리는 소리가 났다. 어젯밤 우리 집에서 잠들었던 아이가 돌아왔다. 아이는 품에서 접힌 종이를 꺼냈다. 서툰 글씨로 옮겨 쓴 복음의 첫 줄이었다.","M3 7Q9 5 13 8Q17 5 23 7V20Q17 18 13 21Q8 18 3 20ZM13 8V21M6 11L10 12M6 14L10 15M16 12L20 11M16 15L20 14"],
 survive:["생존 엔딩","아직 밝아 있는 등불","순찰대의 발소리가 골목 끝에서 잦아들었다. 문을 열어 바람을 들이고 남은 기름을 등잔에 부었다. 오늘은 누군가 이 불빛을 보고 찾아올지도 모른다.","M3 14H23Q21 21 15 21H10Q5 20 3 14ZM18 14Q23 7 24 12M11 11Q7 8 13 2Q13 5 16 7Q18 12 11 11Z"],
 escape:["탈출 엔딩","바다 건너편","돛이 바람을 품었다. 로마의 깃발도, 나를 숨겨 주었던 집의 지붕도 시야에서 사라졌다. 건너편 항구에서 내 이름을 묻는다면 이번에는 대답해도 될까.","M2 17H24L20 21H6ZM13 3V17M11 5L4 14H11ZM16 7L21 14H16ZM3 24Q7 22 12 24Q17 22 23 24"]
};
function codexState(){
  return G.ev.testimony||(G.ev.testimony={found:0,placed:0,sites:[]})
}
function codexCount(c){
  return TESTIMONY.reduce(function(n,_,i){return n+((c.found>>i)&1)},0)
}
function codexStart(){
  var home=BL[G.home],c=codexState();
  if(!home||c.sites.length||inCave())return;
  var p=journeyRoom(home)||{x:P.x,y:P.y},from=I(p.x|0,p.y|0);
  c.home=p;
  var used={};used[G.home]=true;
  TESTIMONY.slice(0,3).forEach(function(page){
    var site=null,bs=BL.filter(function(b){return !used[b.id]}).sort(function(a,b){
      return (a.type===page[4]?0:1)-(b.type===page[4]?0:1)
    });
    for(var b of bs){
      var u=journeyRoom(b);
      if(!u||!journeyRoute(from,I(u.x|0,u.y|0),false))continue;
      site={x:u.x,y:u.y,at:BNAME[b.type]||"성읍 안의 집"};used[b.id]=true;break
    }
    c.sites.push(site||{x:p.x,y:p.y,at:"가정교회"})
  });
}
function codexPage(i){return i===3?caveRelic():codexState().sites[i]}
function codexHere(i){
  var p=codexPage(i);
  return !!(p&&(i===3)===inCave()&&!(codexState().found&(1<<i))&&journeyNear(p))
}
function codexInside(){
  return !inCave()&&bid[I(P.x|0,P.y|0)]===G.home
}
function codexAtDock(){
  return !inCave()&&journeyNear(harbourSpot())
}
function codexReserved(k){
  var c=G&&G.ev.testimony;
  if(!c)return false;
  function same(p){return p&&I(p.x|0,p.y|0)===k}
  return inCave()?same(caveRelic()):same(harbourSpot())||same(caveMouth())||c.sites.some(same)
}
function codexContext(C){
  if(!G.ev.testimony||P.act||P.sleep)return;
  var c=codexState();
  function push(label,fn,sc){C.push({sc:sc,a:[{lb:label,fn:fn,ic:"✎"}]})}
  TESTIMONY.forEach(function(t,i){
    if(codexHere(i))push("증언 줍기 · "+t[0],function(){codexTake(i)},-2.4)
  });
  if(c.found===15&&!c.placed&&codexInside())push("복음 필사하기",codexLeave,-2);
  if(codexAtDock())push("배에 오르기",codexBoard,-1.9)
}
function codexTake(i){
  if(!codexHere(i)||P.act||P.sleep||P.grabT>0)return;
  walkTarget=null;
  startAct("종이를 조심스레 펴는 중",1.05,function(){
    if(!codexHere(i))return;
    var c=codexState(),t=TESTIMONY[i];c.found|=1<<i;
    P.fear=Math.max(0,P.fear-12);
    journalLine("증언을 찾았다 · "+t[0]+" ("+codexCount(c)+"/4)");
    sfx("rustle");CTT=HUDT=0;saveGame();
    if(ROOT)showCard(t[1]+"　"+codexCount(c)+" / 4",t[2],t[3]+(c.found===15?" · 집으로 돌아가 복음을 필사하세요.":" · 지도에서 남은 증언을 찾아보세요."))
  },{snd:"rustle"})
}
function codexLeave(){
  var c=codexState();
  if(c.found!==15||c.placed||!codexInside()||P.sleep||P.act||P.grabT>0)return;
  walkTarget=null;
  startAct("가정교회에 남길 복음을 옮겨 쓰는 중",4.5,function(){
    if(!codexInside()||c.placed)return;
    c.placed=day();journalLine("식탁 밑에 복음 필사본 한 부를 남겼다.");
    CTT=HUDT=0;saveGame();sfx("rustle");
    if(ROOT)showCard("복음을 남겼습니다","등잔을 가운데 놓고 네 사람의 증언을 한 장씩 옮겨 썼습니다. 다음 모임에서 읽을 수 있도록 식탁 밑에 한 부를 감추었습니다.",codexDeadline())
  },{snd:"rustle"})
}
function codexBoard(){
  if(!codexAtDock()||P.sleep||P.act||G.over)return;
  walkTarget=null;
  layer("embark",win("S","하구의 상선","탈출 엔딩",
    '<div class="codex-sail"><p>“밀물이 들어온다. 로마 땅을 떠날 거라면 지금 타시오.”</p><p>출항하면 이번 여정은 여기서 끝납니다. 배가 떠나기 전에 움직이면 출항을 취소할 수 있습니다.</p></div>',
    '<button class="bt" data-a="close">남기</button><button class="bt p" data-a="embark">밧줄 풀기 · 3초</button>'))
}
function codexCastOff(){
  if(PANEL!=="embark"||!codexAtDock()||P.act||P.grabT>0||G.over)return;
  closePanel();
  startAct("배를 묶은 밧줄을 푸는 중",3,function(){
    if(codexAtDock()&&!P.grabT&&!G.over)ending("escape")
  },{snd:"rustle",nz:3})
}
function codexDeadline(){
  var n=MODES[G.mode].days;
  return n?(n+1)+"일째 아침 8시까지 살아남으세요.":"무한 여정입니다. 배를 타면 탈출할 수 있습니다."
}
function codexDestination(k){
  if(k==="stairs")return {p:inCave()?caveStairs():caveMouth(),label:inCave()?"지상으로":"지하 동굴"};
  if(k==="sail"&&!inCave())return {p:harbourSpot(),label:"하구의 상선"};
  if(k==="home"&&!inCave())return {p:codexState().home,label:"가정교회"};
  if(!/^[0-3]$/.test(k))return;
  if((k==="3")!==inCave())return codexDestination("stairs");
  return {p:codexPage(+k),label:"증언 · "+TESTIMONY[+k][0]}
}
function codexPin(k){
  var o=codexDestination(k);
  if(o&&o.p)pinTo(o.p.x,o.p.y,o.label)
}
function codexTab(key,label){
  return '<button data-a="codexPin" data-k="'+key+'">'+escH(label)+'</button>'
}
function codexMap(){
  var c=codexState(),n=codexCount(c),below=inCave();
  var h='<h4 class="witness-title">복음의 증언　'+n+' / 4</h4><p>'+
    (c.placed?c.placed+'일째 · 가정교회에 필사본을 남겼습니다.':n===4?'지상 집 안에서 복음을 필사하세요.':'증언 네 장을 모아 집에서 필사하세요.')+
    ' '+codexDeadline()+'</p><div class="map-tabs">';
  TESTIMONY.forEach(function(t,i){
    if(c.found&(1<<i))return;
    if(below&&i<3)return;
    h+=codexTab(i,t[0]+" · "+(i===3?"지하 동굴":c.sites[i]?c.sites[i].at:"성읍"))
  });
  if(!below&&n===4&&!c.placed)h+=codexTab("home","가정교회");
  if(!below)h+=codexTab("sail","상선 · 탈출");
  return h+'<button data-a="codex">증언과 결말</button></div>'
}
function codexJournal(){
  var c=codexState();
  var h='<div class="witness"><p>예수께서 부활하신 뒤, 로마의 지배를 받는 항구 마을. 순찰대가 들이닥친 밤, 믿는 이들은 모임을 흩으며 증언을 나누어 숨겼습니다.</p>';
  TESTIMONY.forEach(function(t,i){
    var has=!!(c.found&(1<<i));
    h+='<section><b>'+t[0]+'　'+(has?t[1]:'아직 찾지 못한 증언')+'</b>'+
      (has?'<p>'+t[2]+'</p><small>'+t[3]+'</small>':codexTab(i,i===3?"동굴로":inCave()?"지상으로":c.sites[i].at+' 길 찾기'))+'</section>'
  });
  var days=MODES[G.mode].days;
  h+='<h4>세 갈래의 결말</h4><p>'+codexDeadline()+'</p>'+
    (days?'<p><b>진 엔딩</b>　증언 네 장을 모아 집에서 필사본을 남기고 '+days+'일을 버티세요.</p>'+
    '<p><b>생존</b>　필사본을 남기지 않고 '+days+'일을 버티세요.</p>':'<p>무한 모드에서는 필사 이후에도 계속 살아갑니다. 진 엔딩과 생존 엔딩은 40일 생존에서 볼 수 있어요.</p>')+
    '<p><b>탈출</b>　동쪽 하구의 상선을 타고 로마 땅을 떠나세요. 무한 여정에서도 가능합니다.</p></div>';
  layer("codex",win("C","복음의 증언",codexCount(c)+" / 4"+(c.placed?"　필사 완료":""),h,
   '<button class="bt" data-a="map">지도 보기</button><button class="bt p" data-a="close">닫기</button>'))
}
function codexPresent(p){
  if(!p)return false;
  var k=I(p.x|0,p.y|0);
  return seen[k]&&hyp(P.x-p.x,P.y-p.y)<8&&los(P.x,P.y,p.x,p.y)
}
function codexDraw(){
  if(!G.ev.testimony)return;
  for(var i=inCave()?3:0;i<(inCave()?4:3);i++){
    if(codexState().found&(1<<i))continue;
    var p=codexPage(i);
    if(!codexPresent(p))continue;
    cx.save();cx.translate(sx(p.x,p.y),sy(p.x,p.y));cx.scale(Z,Z);
    cx.fillStyle="#120c0988";cx.beginPath();cx.ellipse(0,0,8,3,0,0,Math.PI*2);cx.fill();
    cx.rotate(-.38);cx.fillStyle="#855c38";cx.fillRect(-5,-5,11,7);
    cx.fillStyle="#e8d4a5";cx.fillRect(-5,-6,10,7);cx.fillStyle="#644932";
    cx.fillRect(-3,-5,6,.55);cx.fillRect(-3,-3.6,4,.55);cx.fillRect(-3,-2.2,5,.55);
    cx.fillStyle="#b69562";cx.fillRect(-6,-6,1.5,8);cx.fillRect(4.5,-6,1.5,8);
    cx.fillStyle="#8d3428";cx.fillRect(-1.5,-2,2.6,2.6);cx.restore()
  }
}
function codexTap(px,py){
  if(P.act||!G.ev.testimony)return false;
  var r=Math.max(12,9*Z);
  if(!inCave()){
    var d=harbourSpot();
    if(codexAtDock()&&hyp(px-sx(d.x,d.y),py-sy(d.x,d.y))<2*r){codexBoard();return true}
  }
  for(var i=inCave()?3:0;i<(inCave()?4:3);i++){
    var p=codexPage(i);
    if(!p||codexState().found&(1<<i)||!codexPresent(p))continue;
    if(hyp(px-sx(p.x,p.y),py-sy(p.x,p.y)+3*Z)<r){
      if(codexHere(i))codexTake(i);else walkTo(p.x,p.y);
      return true
    }
  }
  return false
}
function endIcon(k){
  return '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="'+CONCLUSIONS[k][3]+'"/></svg>'
}
function codexRecords(r){
  var h='<div class="witness-record">';
  Object.keys(CONCLUSIONS).forEach(function(k){
    var count=r.outcomes&&r.outcomes[k]||0,v=CONCLUSIONS[k];
    h+='<div>'+endIcon(k)+'<span>'+v[0]+'</span><b>'+(count?v[1]+' · '+count+'회':'미발견')+'</b></div>'
  });
  return h+'</div>'
}
function showEnding(){
  var c=codexState(),k=c.result,v=CONCLUSIONS[k],pages=codexCount(c);
  var line=k==="escape"?day()+"일째, 로마 땅을 떠났습니다.":k==="gospel"?c.placed+"일째에 남긴 필사본이 다음 모임에 전해졌습니다.":pages===4?"증언을 모두 모았지만 필사본을 남기지는 못했습니다.":"아직 찾지 못한 증언이 "+(4-pages)+"장 남았습니다.";
  scrHtml("conclusion",'<div class="final-text '+k+'"><div class="final-body svscroll">'+endIcon(k)+
    '<small>'+v[0]+'　·　'+MODES[G.mode].n+'</small><h2>'+v[1]+'</h2><p>'+v[2]+'</p>'+
    '<div class="witness-tail">'+line+'<br>생존 '+survStr()+'　·　증언 '+pages+' / 4<br><span class="endless-info">'+endlessStatus()+'</span></div><div class="bts">'+
    (k!=="escape"&&endlessOpen()?'<button class="bt" data-a="endless">무한 모드로 계속</button>':'')+
    '<button class="bt p" data-a="title">처음 화면으로</button></div></div></div>')
}

/* Leave the footpath and every doorway clear. New houses start with an empty
   outdoor catchment. The serialized object list restores existing settlements. */
function homeBasket(b){
  var doors=[],places=[];
  for(var y=b.y0;y<=b.y1;y++)for(var x=b.x0;x<=b.x1;x++){
    if(st[I(x,y)]===DOOR)doors.push([x,y])
  }
  for(y=b.y0-2;y<=b.y1+2;y++)for(x=b.x0-2;x<=b.x1+2;x++){
    var k=I(x,y);
    if(st[k]||bid[k]>=0||oid[k]>=0||(fl[k]!==GRASS&&fl[k]!==DIRT))continue;
    var open=0,exit=false;
    for(var n=0;n<4;n++){
      var t=I(x+D8[n][0],y+D8[n][1]);
      if(isDoorish(st[t]))exit=true;
      if(!solid(t))open++
    }
    if(exit||open<3)continue;
    if(doors.some(function(p){return p[0]===x||p[1]===y}))continue;
    for(var p of doors){
      var d=hyp(p[0]-x,p[1]-y);
      // Avoid the axis of the doorway even two tiles out.
      if(d<1.4)continue;
      places.push({x:x,y:y,score:d+(fl[k]===GRASS?0:1.2)+(x<b.x0||y<b.y0?.8:0)})
    }
  }
  if(!places.length)return;
  places.sort(function(a,b){return a.score-b.score});
  mkObj("barrel",places[0].x,places[0].y,{w:0,basket:1})
}
function rainName(o){return o.basket?"빗물 바구니":"빗물통"}
function rainCap(o){return o.basket?5:10}
function rainLabel(o){
  var w=o.w||0;
  if(w<1)return rainName(o)+(w>0||wxK()==="rain"?" · "+Math.floor(w*100)+"%":" · 비었음");
  return "빗물 긷기 · 탁함 "+Math.floor(w)+"/"+rainCap(o)
}
function rainWait(o){
  if(bid[I(o.x,o.y)]>=0)return "지붕 아래에서는 빗물을 받을 수 없어요.";
  if(wxK()==="rain")return "한 모금까지 약 "+Math.max(1,Math.ceil((1-(o.w||0))*(skyId()==="sRain"?9:18)))+"분 남았어요.";
  return "비가 올 때마다 조금씩 차요. 최대 "+rainCap(o)+"회분을 담을 수 있어요."
}
function rainCatch(gm){
  var weather=skyWeather();
  if((weather==null?(!G.wx||G.wx.k!=="rain"):weather!=="rain")||gm<=0)return;
  // A surface shower continues to fill baskets while the player is underground.
  var cells=inCave()?caveTop.bid:bid,list=inCave()?caveTop.OB:OB;
  var amount=gm/(weather==="rain"?9:18);
  for(var i=0;i<list.length;i++){
    var o=list[i];
    if(o.t!=="barrel"||cells[I(o.x,o.y)]>=0)continue;
    var w=(o.w||0)+amount;
    // Avoid displaying a full basket that is a fraction of a frame short.
    if(Math.abs(w-Math.round(w))<1e-9)w=Math.round(w);
    o.w=Math.min(rainCap(o),w)
  }
}
function drawBasket(o,x,y,f,asImage){
  var fraction=clamp((o.w||0)/5,0,1),level=Math.ceil(fraction*5);
  var art=grottoArt(1200+level,32,30,16,24,function(q,r,face,mark,line){
    function oval(c,a,b,w,h){
      q.fillStyle=c;q.beginPath();q.ellipse(a,b,w,h,0,0,2*Math.PI);q.fill()
    }
    q.lineJoin=q.lineCap="round";
    oval("#130e0c4d",.3,.6,11.7,4.7);oval("#20160cb5",.7,.4,8.7,3.5);
    var g=q.createLinearGradient(-10,.3,10,-.3);
    g.addColorStop(0,"#58351e");g.addColorStop(.26,"#d2a76b");g.addColorStop(.51,"#b98a51");g.addColorStop(.81,"#784629");g.addColorStop(1,"#402c1d");
    face(g,[-10,-10,-7.4,.1,-4,2.3,0,3.15,4,2.3,7.4,.1,10,-10]);
    for(var j=0;j<6;j++){
      var a=7.45+j*.44,b=.1-1.68*j;
      for(var m=0;m<2;m++)line(m?"#fff0ad61":"#3514068c",m?.51:.97,[-a,b-m*.54,-a*.62,b+1.98-m*.54,0,b+3.15-m*.54,a*.62,b+1.98-m*.54,a,b-m*.54])
    }
    for(j=-3;j<=3;j++){
      var d=(3-Math.abs(j))*.91;
      line("#59321c9e",.86,[j*2.38,d,j*3.09,-8+d]);
      line("#ffd79199",.45,[j*2.38-.42,d,j*3.09-.46,-8+d])
    }
    oval("#532e18",0,-9.38,10.23,4.67);oval("#f1c784",0,-10,10.15,4.51);
    oval("#b7ae90",0,-10,8.87,3.91);oval("#4a4135",0,-9.72,8.12,3.32);
    oval("#605343",0,-9.35,7.13,2.74);
    if(level){
      var h=1.8+level*.29;
      oval("#365766",0,-9.18-level*.16,6.42+level*.31,h);
      oval("#6996a1",0,-9.09-level*.16,6.38+level*.23,h*.79);
      line("#bfe0db",.59,[-5,-9.73,-3.6,-10.18,-2.4,-10.04]);
      line("#e1e3cf",.42,[2.4,-8.68,4.3,-8.8])
    }
    face("#b3af94",[2.1,-6.73,6,-7.64,5.47,-3.21,4.4,-2.6,1.7,-2.4]);
    line("#526f74",.54,[2,-3.62,5.39,-4.4]);
    var handle=[-9,-9,-9.26,-14.9,-7.35,-19,-4,-21.32,0,-22.3,4,-21.32,7.35,-19,9.26,-14.9,9,-9];
    line("#55311d",1.72,handle);line("#c3955a",1.08,handle);
    line("#f0cd8d",.46,handle.slice(2,12))
  });
  if(asImage)return art;
  cx.save();cx.globalAlpha*=f;cx.translate(x,y);cx.scale(Z,Z);cx.drawImage(art,-16,-24,32,30);
  if(level&&wxK()==="rain"&&!OPT.low&&!(stillView&&stillView.matches)){
    var t=(TM*1.88+o.x*.27)%1;
    cx.globalAlpha*=1-t;cx.strokeStyle="#def6fd";cx.lineWidth=.38;
    cx.beginPath();cx.ellipse(-1,-9.48,.5+3.4*t,.22+1.26*t,0,0,Math.PI*2);cx.stroke()
  }
  if(hyp(P.x-o.x-.5,P.y-o.y-.5)<2.35&&f>.85){
    cx.fillStyle="#171917cd";cx.fillRect(-8,5,16,2.1);
    cx.fillStyle="#9ddbe2";cx.fillRect(-7.6,5.42,15.2*fraction,1.24);
    for(var n=1;n<5;n++){
      cx.fillStyle="#111716a8";cx.fillRect(-7.6+3.04*n,5.25,.43,1.6)
    }
  }
  cx.restore()
}

/* Tiles, flood fills and fog all use the same row stride. Switch it only when
   generating or restoring an entire world. Older journeys keep their seed,
   100-column indices, furniture IDs, barricades, stash locations and cave. */
function openCountry(){return MW===148}
function sizeWorld(resume){
  var wide=!resume||!!(resume.g&&resume.g.ev&&resume.g.ev.openCountry);
  if(wide===openCountry())return;
  MW=wide?148:100;MH=wide?144:100;NT=MW*MH;
  fl=new Uint8Array(NT);st=new Uint8Array(NT);shp=new Int16Array(NT);bhp=new Int16Array(NT);
  bid=new Int16Array(NT);oid=new Int16Array(NT);seen=new Uint8Array(NT);lck=new Uint8Array(NT);
  RCX=new Int16Array(MH);TF=new Float32Array(NT);PF=new Float32Array(NT);
  HK=new Float64Array(NT*9);HV=new Int32Array(NT*9);HN=0;
  VIS=new Uint32Array(NT);VST=1;PFT=0;
  journeyQueue=new Int32Array(NT);journeyPrev=new Int32Array(NT);journeyNav=null;
  hordeFields=[];hordeWorld=visionGame=null;
  visionLight=new Float32Array(NT);visionKnown=new Float32Array(NT);visionBitmap=null;
}
function countryPlace(x,y){
  if(x>=97&&y>=97)return "호숫가 언덕";
  if(x>=97)return y<29?"북쪽 물가":y>69?"갈대 습지":"동쪽 포도원";
  if(y>=97)return x>78?"남쪽 나루":"남쪽 목초지";
  return x>RIVX-6?"강가":"성 밖"
}

/* Stable directions for the map and the stores actually left at the bridge. */
function countryPlan(seed){
  var r=mulberry(seed^0x73f49a1b),pick=function(n){return Math.floor(r()*n)};
  var side=pick(3),ford=pick(3),bridgeY=[105,118,132][side]+pick(3)-1;
  var name=["약품과 등불","활과 화살","톱과 망치","망토와 기름"][pick(4)];
  var crossing=["갈대 습지 서쪽 길","갈대 습지 동쪽 길","갈대 습지의 지름길 다리"][ford];
  var store="다리 야영지 · "+name;
  return {bridgeY:bridgeY,ford:ford,crossing:crossing,store:store,
    x:71.5,y:bridgeY+(bridgeY>=120?-6:6)-.5,
    gear:{"약품과 등불":[["obandage",2],["lamp",1]],"활과 화살":[["bow",1],["arrow",10]],
      "톱과 망치":[["saw",1],["hammer",1]],"망토와 기름":[["cloak",1],["oil",2]]}[name],
    hint:"목초지 "+["북동쪽","동쪽","남동쪽"][side]+" 다리 서편에 "+name+" · "+crossing}
}

/* The two old avenues continue beyond the walls. The country roads, shorelines
   and groves have their own seed stream, independent of chest contents. */
function makeCountry(seed){
  var rnd=mulberry(seed^0x5bd1e995),reserve=new Uint8Array(NT),shoot=rnd()*6.28;
  var plan=countryPlan(seed),pathR=mulberry(seed^0x373ddd19),supply=mulberry(seed^0x56ff8409);
  function shift(n){return Math.floor(pathR()*(n*2+1))-n}
  function here(x,y){return (x>=97||y>=97)&&x>=3&&y>=3&&x<MW-3&&y<MH-3}
  function plot(x,y,rx,ry,fn){
    for(var b=y-ry;b<=y+ry;b++)for(var a=x-rx;a<=x+rx;a++)if(here(a,b))fn(a,b,I(a,b))
  }
  function each(fn){
    for(var y=3;y<MH-3;y++)for(var x=y>=97?3:97;x<MW-3;x++)fn(x,y,I(x,y))
  }
  // Reclaim the former hedge and replace the unbounded extension of the
  // two orthogonal roads, retaining the natural course of the river.
  each(function(x,y,k){
    if(st[k]===TREE||st[k]===THICK)st[k]=0;
    if(x<97&&Math.abs(x-RCX[y])<=3)return;
    var ridge=Math.cos(x*.29+y*.12+shoot)+Math.sin(y*.39-x*.09)+.52*Math.sin(.8*x-.66*y);
    fl[k]=ridge+rnd()*.6>1.9?DIRT:GRASS
  });
  function lake(x,y,w,h){
    var t=rnd()*6.28;
    plot(x,y,w+4,h+4,function(a,b,k){
      var u=(a-x)/w,v=(b-y)/h,s=Math.atan2(v,u);
      var shore=(Math.sqrt(u*u+v*v)-1-.08*Math.sin(3*s+t)-.06*Math.cos(5*s+t))*h;
      if(shore<0)fl[k]=WATER;
      else if(shore<1.55+rnd()*.75)fl[k]=SAND
    })
  }
  var shoreX=129+shift(3),shoreY=129+shift(1),bogX=121+shift(3),bogY=81+shift(4);
  lake(shoreX,shoreY,11+shift(1),7+shift(1));
  lake(112+shift(4),22+shift(3),8+shift(1),7+shift(2));
  lake(23+shift(5),113+shift(3),10+shift(3),6+shift(1));
  lake(bogX,bogY,11+shift(1),14+shift(2));
  // Round overlapping end-caps keep bends walkable. The outer shoulder is
  // kept free so arrows can be dodged without snagging on a tree.
  function road(points,width){
    for(var i=1;i<points.length;i++){
      var p=points[i-1],q=points[i],dx=q[0]-p[0],dy=q[1]-p[1],n=Math.ceil(hyp(dx,dy)*2);
      for(var j=0;j<=n;j++){
        var u=p[0]+dx*j/n,v=p[1]+dy*j/n;
        plot(Math.round(u),Math.round(v),3,3,function(x,y,k){
          var d=hyp(x-u,y-v);
          if(d>width+.92)return;
          reserve[k]=1;
          if(d>width+.29*hash2(x,y))return;
          if(fl[k]===WATER||fl[k]===BRIDGE)fl[k]=BRIDGE;
          else fl[k]=DIRT
        })
      }
    }
  }
  var drift=shift(3),by=plan.bridgeY;
  road([[96,47.5],[103,47.5],[110,48.5+drift],[120,47],[132,47],[139,43],[138,33],[131,24+shift(4)],[128,15],[120,11],[107,10],[101,17],[100,28],[106,38],[110,48+drift]],1.52);
  // In a flooded marsh the old direct trail is cut. One of the two banks
  // has a cleared path instead. Some years the boardwalk still crosses it.
  var bank=plan.ford===0?102:plan.ford===1?140:bogX;
  road([[120,47],[120,57],[bank,61],[bank+shift(1),bogY],[bank,102],[121,111],[121,116]],1.75);
  if(plan.ford!==1)road([[121,116],[134,114],[141,104],[142,93+shift(4)],[141,66],[132,47]],1.12);
  road([[47.5,96],[47.5,103],[49+shift(2),111],[48,119],[50,128],[60,133],[65,129],[66,by]],1.64);
  road([[48,119],[57,119],[62,(119+by)/2],[68,by],[98,by],[106,by+shift(2)],[112,116],[121,116]],1.82);
  road([[48,119],[38,114+shift(3)],[37,106],[31,102],[17,102],[9,108],[8,119],[16,128],[28,131],[40,128],[48,119]],1.32);
  plot(86,by,6,2,function(x,y,k){
    if(Math.abs(y-by)>1)return;
    fl[k]=Math.abs(x-86)<=3?BRIDGE:ROAD;reserve[k]=1
  });
  // Fishing jetty follows the north shore as the lake shifts.
  var pier=shoreX-3,tip=119;
  while(tip<shoreY&&fl[I(pier,tip)]!==WATER)tip++;
  plot(pier,tip,1,2,function(x,y,k){
    if(y>119){fl[k]=BRIDGE;reserve[k]=1}
  });
  var nodes=[[120,47],[48,119],[121,116]];
  nodes.forEach(function(p,i){
    plot(p[0],p[1],3,3,function(x,y,k){
      reserve[k]=1;
      fl[k]=GRASS;
      var r=hyp(x-p[0],y-p[1]);
      fl[k]=r<1.8?(i===1?DIRT:ROAD):r<2.5?DIRT:fl[k]
    })
  });
  function free(x,y){
    var k=I(x,y);
    return here(x,y)&&!reserve[k]&&fl[k]!==WATER&&!st[k]&&oid[k]<0
  }
  function put(t,x,y,opt){
    if(!free(x,y))return;
    var o=mkObj(t,x,y,opt);
    plot(x,y,1,1,function(a,b,k){reserve[k]=1});
    return o
  }
  function fruit(x,y,kind){
    put("ftree",x,y,{k:kind,rp:0})
  }
  // Place five rest sites before planting. Search adjacent dry clearings
  // when the rising water has covered a previous campsite.
  function camp(u,v,kind,items,byBridge){
    for(var d=0;d<=15;d++)for(var y=v-d;y<=v+d;y++)for(var x=u-d;x<=u+d;x++){
      if(Math.max(Math.abs(x-u),Math.abs(y-v))!==d||!here(x-2,y-2)||!here(x+2,y+2))continue;
      var good=true;
      plot(x,y,2,2,function(a,b,k){if(!free(a,b))good=false});
      if(!good)continue;
      plot(x,y,2,2,function(a,b,k){fl[k]=DIRT});
      var box=put(kind,x-2,y-1);
      items.forEach(function(it){addTo(box.inv,it[0],it[1])});
      if(byBridge){
        addTo(box.inv,"dates",4);addTo(box.inv,"skin",1).c=5;
        put("well",x-2,y+2)
      }
      put("bed",x+1,y-2);
      put("campfire",x,y,{fuel:0});
      put("logs",x+2,y+1);
      return
    }
  }
  camp(73,Math.floor(plan.y)+1,"cart",plan.gear,true);
  var kits=[["chest",[["cloak",1],["bandage",2]]],["bundle",[["skin",1],["dates",4]]],
    ["wchest",[["sling",1],["stone",8]]],["cavebox",[["net",1],["salt",2]]]];
  [[121,17],[20,124],[bank===102?108:114,69],[132,114]].forEach(function(p){
    var kit=kits.splice(Math.floor(supply()*kits.length),1)[0];
    camp(p[0]+shift(3),p[1]+shift(3),kit[0],kit[1],false)
  });
  put("well",121,73);put("well",117,111);
  put("camel",105,by-5);put("bundle",15,107);
  put("cart",137,75);put("bundle",134,99);
  // Eastern vineyards, a pressing yard and raised rows. Paths cut the
  // trellises into small beds instead of fencing the traveller in.
  [[105,37],[116,37],[127,37],[106,54],[126,54]].forEach(function(o){
    var rows=2+Math.floor(supply()*2),gx=o[0]+shift(2),gy=o[1]+shift(1);
    for(var j=0;j<rows;j++)for(var i=0;i<4;i++){
      var x=gx+i*2,y=gy+j*3;
      if(free(x,y)&&rnd()>.13){
        fl[I(x,y)]=DIRT;fruit(x,y,"vine")
      }
    }
  });
  put("well",114,43);put("press",125,44);put("jar",126,42);
  put("cart",115,52);put("jar",117,52,{lt:"shelf"});put("bundle",124,51);
  // Shepherds' paddocks are broken into short runs with wide openings.
  function rail(x,y,dx,dy,n){
    for(var j=0;j<n;j++,x+=dx,y+=dy){
      if(free(x,y))st[I(x,y)]=FENCE
    }
  }
  rail(39,108,0,1,4);rail(39,108,1,0,6);rail(54,109,1,0,6);
  rail(58,110,0,1,5);rail(40,122,1,0,4);rail(54,123,1,0,7);
  put("well",44,113);put("logs",42,113);put("cart",53,115);
  put("barrel",52,123,{w:4});put("jar",54,125);
  // A spring-fed grove and barley terraces on the far side of each trail.
  [[14,132,5,3],[36,134,6,3],[63,105,7,4],[106,132,6,3],[133,15,5,4],[101,69,4,6]].forEach(function(p){
    plot(p[0],p[1],p[2],p[3],function(x,y,k){
      if(free(x,y)&&y!==p[1]&&rnd()>.04)fl[k]=FIELD
    })
  });
  var orchard=["olive","pomeg","fig","date"];
  [[72,126],[129,25],[101,91],[19,100]].forEach(function(p){
    var kind=orchard.splice(Math.floor(supply()*orchard.length),1)[0],dx=shift(3),dy=shift(3);
    for(var i=0;i<4;i++)for(var j=0;j<3;j++)if(rnd()>.16)fruit(p[0]+i*3+dx,p[1]+j*3+dy,kind)
  });
  put("press",68,127);
  // Seeded clumps leave open meadow between them. Don't grow a wall of
  // scenery on either bank or across a field of harvestable grain.
  function woodland(x,y,k,edge){
    if(!free(x,y)||fl[k]===FIELD||fl[k]===SAND)return;
    var v=rnd();
    if(v<.15)st[k]=BUSH;
    else if(solid(k-1)&&solid(k-MW)||solid(k+1)&&solid(k+MW))return;
    else if(v<.24)st[k]=ROCK;
    else if(v<(edge?.56:.41))st[k]=TREE
  }
  for(var i=0;i<134;i++){
    var x=4+Math.floor(rnd()*(MW-8)),y=4+Math.floor(rnd()*(MH-8));
    if(!here(x,y)){i--;continue}
    var r=2+Math.floor(rnd()*4);
    plot(x,y,r,r,function(a,b,k){
      if(hyp(a-x,b-y)<r+rnd()*.5)woodland(a,b,k,false)
    })
  }
  each(function(x,y,k){
    if(!free(x,y))return;
    if(fl[k]===SAND){
      if(rnd()<.09)st[k]=BUSH;
      else if(rnd()<.04)st[k]=ROCK;
      return
    }
    if(fl[k]===FIELD)return;
    if(Math.min(x,y,MW-x,MH-y)<7)woodland(x,y,k,true);
    else if(rnd()<.012)st[k]=BUSH;
    else if(rnd()<.004&&!solid(k-1)&&!solid(k+1)&&!solid(k-MW)&&!solid(k+MW)){
      var kind=rnd()<.5?"fig":"date",clear=true;
      plot(x,y,2,2,function(a,b,j){if(solid(j))clear=false});
      if(clear)fruit(x,y,kind)
    }
  })
}

/* Wayside scenes share the stonework atlas cache. The painted pieces are
   static, with only the lamps, bonfire and sparks drawn in real time. */
function stationArt(i,complete){
  return grottoArt(1060+i*2+(complete?1:0),94,88,47,64,function(q,r,face,mark,line){
    q.lineCap=q.lineJoin="round";
    var bark="#422d20",honey="#e9c88a",cord="#c59c64",shade="#241b17";
    function oval(c,x,y,a,b,t){
      q.fillStyle=c;q.beginPath();q.ellipse(x,y,a,b,t||0,0,Math.PI*2);q.fill()
    }
    function grad(x,y,x1,y1,list){
      var g=q.createLinearGradient(x,y,x1,y1);
      list.forEach(function(c,j){g.addColorStop(j/(list.length-1),c)});
      return g
    }
    function timber(x,y,u,v,w){
      line("#311e17",w+.4,[x,y,u,v]);
      line("#795034",w,[x,y,u,v]);
      line("#a17149",w*.56,[x-.16,y-.27,u-.16,v-.27]);
      line("#d1a46a",.39,[x-.42,y-.55,u-.42,v-.55]);
      oval("#d9ae6e",u,v,w*.46,w*.35);
      oval("#77452e",u+.18,v,w*.23,w*.18)
    }
    function post(x,y,h){
      oval("#120e0ba8",x,y,2.9,1.07);
      timber(x,y,x,y-h,2.56);
      for(var j=0;j<3;j++)line([cord,honey,cord][j],.55,[x-1.33,y-h+3+j*.73,x+.14,y-h+4+j*.73,x+1.33,y-h+3.6+j*.73])
    }
    function tub(x,y,s){
      q.save();q.translate(x,y);q.scale(s,s);
      oval("#1a1514a0",0,0,9,3);
      oval("#41291d",0,0,6.4,2.8);
      face(grad(-7,0,7,0,["#493021","#c18a51","#87532e","#462a1e"]),[-7,-10,-6.1,0,0,2.5,6.1,0,7,-10]);
      for(var j=-6;j<=6;j+=2)line("#472d2099",.47,[j,-9,j*.92,2.42-j*j*.061]);
      [-6,-2].forEach(function(b){
        line("#3e322a",1.36,[-6.49,b,-3.8,b+1.54,0,b+2,4,b+1.42,6.49,b]);
        line("#a4865d",.44,[-6.49,b-.53,-3.8,b+1,0,b+1.47,4,b+.88,6.49,b-.53])
      });
      oval("#e9bd7c",0,-10,7.1,3.28);oval("#41221b",0,-10,6.13,2.39);
      for(j=-5;j<6;j+=2)line("#72452e",.4,[j,-11.6,j,-10.4]);
      q.restore()
    }
    function grape(x,y,s){
      q.save();q.translate(x,y);q.scale(s,s);
      line("#4b4024",.7,[.6,-3,-.3,0]);
      [[-1.4,0],[.1,-.5],[1.6,.3],[-1,1.4],[1,1.9],[0,3.45]].forEach(function(p,j){
        var a=p[0],b=p[1];
        oval("#27222b",a,b+.39,1.15,1.4);
        oval(j%2?"#604265":"#785378",a,b,1.1,1.14);oval("#dac4c3",a-.34,b-.44,.35,.28)
      });
      q.restore()
    }
    function fleece(x,y,s){
      q.save();q.translate(x,y);q.scale(s,s);
      oval("#1c1612a3",0,0,9.88,3.68,-.23);
      [[3,-1],[-5,.36],[5,.16],[-2,1.5]].forEach(function(p){
        var a=p[0],b=p[1];
        line("#3b2922",1.45,[a,b-6,a+.4,b-2,a+.1,b]);line("#a47a51",.6,[a-.36,b-5,a-.15,b-1.7])
      });
      oval("#6a5342",.3,-7.1,7.4,5.1,-.2);
      for(var j=0;j<27;j++){
        var a=j*2.4,m=Math.sqrt(j/27),u=6.4*Math.cos(a)*m,v=4.08*Math.sin(a)*m-.27*u;
        oval(v>1.4?"#9a8166":"#c9b99a",u,v-7.5,2.08,2.05)
      }
      for(j=0;j<46;j++){
        a=j*2.4;m=Math.sqrt(j/46);u=5.92*Math.cos(a)*m;v=3.2*Math.sin(a)*m-.18*u;
        oval(["#efe4c9","#e5d7b9","#e0cfae"][j%3],u-.75,v-9,1.75,1.34)
      }
      for(j=0;j<144;j++){
        a=j*2.4;m=Math.sqrt(r());u=7.29*Math.cos(a)*m;v=4*Math.sin(a)*m-.26*u;
        mark(j%3?"#fff9de8c":"#9382695e",u,v-8.72,.26,.2)
      }
      oval("#372922",-6.9,-5.6,2.86,3.49,.45);
      oval("#6a4a32",-7.35,-6.35,1.85,2.48,.45);
      oval("#322520",-8.22,-3.4,1.83,1.5);
      oval("#4a3327",-10.33,-7.22,1.94,.9,.43);
      oval("#512f26",-4.05,-6.78,2.27,.87,-.5);
      oval("#d9caae",-6.85,-9.03,3.29,1.84);oval("#f3e5c7",-7.52,-9.89,2.26,1.4);
      oval("#e5ddd3",-5.84,-6.2,.32,.36);q.restore()
    }
    // Contact shadows, crushed gravel and a few sprigs.
    for(var j=6;j>=1;j--)oval("#1b14121a",1,-1,15+j*2.5,6+j*1.3,-.08);
    for(j=0;j<67;j++){
      var a=r()*6.283,d=10+r()*20,x=d*Math.cos(a),y=d*.5*Math.sin(a);
      if(j%5)oval(j%2?"#edd89340":"#2b261b55",x,y,.5+r(),.2+.35*r());
      else for(var b=-1;b<=1;b++)line(b?"#788046":"#b7a05b",.65,[x,y,x+b*1.3,y-r()*2.5-.6])
    }
    if(i===0){
      // A vine canopy over the wine press.
      face("#1d1c13a4",[-23,1,3,-13,21,-5,-3,10]);
      post(3,-13,30);post(-22,-.5,30);post(19,-5,30);
      timber(-22,-22,-14,-31,1.6);timber(19,-26,13,-36,1.6);
      timber(-24,-28,4,-42,2.23);timber(2,-41,21,-32,2.48);
      for(j=0;j<6;j++)timber(-23+j*5,-30-j*2.5,-4+j*5,-20.5-j*2.5,1.65);
      tub(-11,2,1.3);
      timber(-17,-13,-4,-20,1.6);timber(-11,-16,-11,-24,2.2);
      timber(-16,-24,-6,-23,1.12);
      post(-6,7.5,30);timber(-24,-28,-4,-18,2.4);timber(-8,-18,21,-32.5,2.36);
      for(j=0;j<4;j++){
        var u=[-22,-6,19,3][j],v=[-.5,7.5,-5,-13][j];
        if(j<3)for(var l=0;l<3;l++){
          var p=[u-1,v-26];
          for(b=0;b<10;b++)p.push(u+2.03*Math.sin(b*1.36+l),v-26+b*2.75);
          line(["#2c2b1c","#735329","#42522b"][l],.87,p)
        }
      }
      var leaf=["#343f26","#47572b","#64703a","#859344","#afb354"];
      for(j=0;j<255;j++){
        x=r()*28-14;y=r()*20-10;
        var X=x+y-1.8,Y=(y-x)*.5-33;
        b=Math.floor(r()*3)+(j>150?2:j>80?1:0);
        oval("#232c19aa",X,Y+.72,2.75,1.84);
        oval(leaf[b],X,Y,2.17,1.48,(r()-.5)*1.9);
        if(b>1)line("#e3d47877",.36,[X-1.2,Y+.6,X+.73,Y-.35])
      }
      [[-21,-26],[-15,-24],[-10,-23],[-4,-19],[3,-24],[9,-27],[16,-31]].forEach(function(p,j){
        grape(p[0],p[1]+r()*1.4,j%2?1:.81)
      });
      tub(10,5,.92);
      grape(7,-5,.93);grape(12,-6,.94);grape(9.3,-8,.95)
    }else if(i===1){
      // A woven wool lean-to, an ash crook and two ewes.
      face("#241b18a0",[-24,-5,-3,-15,24,-6,2,7]);
      post(-22,-6,16);post(-.5,-14,18);post(17,-6,17);
      face("#674a35",[-22,-21,0,-32,16,-24,16,-6,0,-14,-22,-5]);
      face("#402f23",[-8,-27,0,-41,18,-13,4,-22]);
      for(j=0;j<4;j++)timber(-13,-1-j*1.63,1,-7-j*1.63,1.8);
      post(-2,3,18);timber(-2,3,-4,-31,2);
      timber(-4,-31,14,-40,1.87);
      face(grad(-18,-20,0,-36,["#483226","#2c211c","#98613b"]),[-25,-21,-5,-33,16,-43,20,-21,1,-12]);
      face(grad(-19,-30,-5,-17,["#c59d6a","#edd19d","#a88056"]),[-25,-21,-5,-33,15,-43,-4,-30]);
      face(grad(0,-35,12,-19,["#a87852","#deb578","#cfa672","#94633f"]),[-5,-33,15,-43,17,-32,21,-20,14,-18,6,-14,-1,-12,-3,-21]);
      for(j=1;j<6;j++){
        var u=j*3.34-5,v=-33-j*1.67;
        line("#623a2955",.62,[u,v,u+1,v+10,u+5,v+21]);line("#fff3c433",.5,[u+.8,v,u+2,v+10,u+6,v+21])
      }
      for(j=0;j<2;j++){
        line("#843832",1.17,[21-j*.47,-21-j*2,14,-19-j*2,6,-15-j*2,0,-13-j*2]);
        line("#d0aa72",.63,[21,-19-j*2,14,-17-j*2,6,-13-j*2,0,-11-j*2])
      }
      line("#f2d89a",.87,[-25,-21,-5,-33,15,-43]);line("#603322",1.6,[-25,-21,-6,-31]);
      line(cord,.49,[-25,-21,-29,-2]);line(cord,.56,[21,-19,28,0]);
      timber(-29,-1,-29,-4,1.04);timber(28,0,28,-2.95,1.09);
      for(j=0;j<125;j++){
        var f=r(),g=r();
        mark(j%2?"#fce4ba41":"#3524102e",-4+f*19+g*4,-32-f*9+g*19,.33+r()*.68,.22)
      }
      line("#f3e4bc",.44,[.4,-12,6.1,-13.4,13.7,-17.6,20.6,-19.7]);
      var crook=[-17,4,-15,-19,-16,-22,-18,-23,-20,-22,-20,-19];
      line(bark,1.88,crook);line("#deb274",.98,crook);
      fleece(13,2,1.05);if(complete)fleece(-8,9,.79)
    }else{
      // Limestone cairn and crossing logs. The pennant changes at ignition.
      post(14,-5,45);
      line(cord,.78,[12,-48,19,-51]);oval(honey,14,-51,1.35,1.5);
      var cloth=complete?"#a14532":"#7b6251";
      face(cloth,[15,-47,20,-49,26,-48,32,-50,28,-43,33,-39,27,-37,21,-38,15,-36]);
      face("#30191044",[24,-48,26,-48,28,-37,26,-37]);
      line(honey,.53,[15,-46,20,-48,26,-47,31,-49]);
      line("#ead8af",.82,[16,-42,20,-44,23,-43,26,-41,23,-42,20,-40,16,-42]);
      oval(shade,0,-1,17,8.6);
      for(var row=0;row<3;row++)for(j=0;j<12;j++){
        var t=6.283*(j+.5*(row%2))/12,u=6.283*(j+1+.5*(row%2))/12,R=16-row,
          A=Math.cos(t)*R,B=Math.sin(t)*R*.5-row*4,C=Math.cos(u)*R,D=Math.sin(u)*R*.5-row*4;
        var iv=3/R,V=B-4.4,W=D-4.4;
        var lit=j<=5&&j>=3;
        face(grad(A,V,C,D,lit?["#b69b77","#7e674f"]:["#75644b","#594631"]),[A,B,C,D,C,W,A,V]);
        if(j<6)for(var n=0;n<12;n++){
          var t0=r();
          mark(r()>.5?"#372d213a":"#ebd7aa3d",A+(C-A)*t0,V+(W-V)*t0+r()*3.75,.3+r()*.43,.24+r()*.24)
        }
        line("#2d282299",.53,[A,V,A,B,C,D]);
        if(row===2){
          face(["#ad9d81","#aa9272","#93826c"][j%3],[A,V,C,W,C*(1-iv),W-iv*Math.sin(u)*R*.5,A*(1-iv),V-iv*Math.sin(t)*R*.5]);
          line("#dac39c",.41,[A,V,C,W])
        }
      }
      oval("#2e231d",0,-12,11,5.35);
      for(j=0;j<9;j++){
        var z=-11-j*1.48,d=j%2?1:-1;
        timber(-8*d,z-3.75,8*d,z+3.75,2.8)
      }
      for(j=-1;j<2;j++)timber(j*2,-32+r()*3,j*8,-13,2.2)
    }
    if(complete&&i!==2){
      var ax=i===0?17:-18,ay=i===0?-16:-15;
      line("#422810",.78,[ax,ay,ax+(i===0?2:1),ay-7.5]);
      oval("#673820",ax,ay+1,2.78,1.28);oval(honey,ax,ay+.35,2.44,.72)
    }
  })
}
function drawStation(i,x,y,complete){
  var px=sx(x,y),py=sy(x,y),k=I(x|0,y|0),f=tf(k)*propFade(x-.5,y-.5,19,44);
  if(!f||px<-48*Z||px>CW+48*Z||py<-24*Z||py>CH+64*Z)return;
  cx.save();cx.globalAlpha*=f;cx.translate(px,py);cx.scale(Z,Z);
  cx.drawImage(stationArt(i,complete),-47,-64,94,88);
  if(complete){
    var time=OPT.low||stillView&&stillView.matches?0:TM,stage=i===2;
    cx.translate(i===0?17:i===1?-18:0,i===0?-16:i===1?-15:-19);
    var glow=grottoArt(1069,80,80,40,40,function(q,r,face,mark){
      var g=q.createRadialGradient(0,0,0,0,0,40);
      g.addColorStop(0,"#ffe392ed");g.addColorStop(.27,"#ffb44d8c");
      g.addColorStop(.59,"#fa75232a");g.addColorStop(1,"#ee611500");mark(g,-40,-40,80,80)
    });
    var r=(stage?44:23)*(1+.076*Math.sin(time*7)+.051*Math.cos(time*13));
    cx.drawImage(glow,-r,-r*1.22,r*2,r*2);
    if(!stage)cx.scale(.163,.22);
    var heat=cx.createLinearGradient(0,4,0,-27);
    heat.addColorStop(0,"#f03b1700");heat.addColorStop(.23,"#ffb132e2");
    heat.addColorStop(.64,"#ff7922d7");heat.addColorStop(1,"#f25d243f");
    var core=cx.createLinearGradient(0,5,0,-17);
    core.addColorStop(0,"#ffaa3c07");core.addColorStop(.47,"#fff4afff");core.addColorStop(1,"#ffcb5966");
    for(var j=0;j<11;j++){
      var a=time*5+j*4.2,wave=Math.sin(a),u=Math.cos(j*1.75)*7+wave,
        w=j<5?4.1:2.6,v=-6-(j===1?18:j===3?12:5)-Math.cos(1.6*a)*3.5,b=2+2.3*Math.sin(j*5.3);
      cx.fillStyle=j<6?heat:core;
      cx.beginPath();cx.moveTo(u-w,b);
      cx.bezierCurveTo(u-w*1.4,v*.45,u+w*wave,v*.6,u+.5*w*wave+1,v);
      cx.bezierCurveTo(u+w+wave,v*.58,u+w*1.65,v*.29,u+w,b);
      cx.quadraticCurveTo(u,b+4,u-w,b);cx.fill()
    }
    if(stage&&!OPT.low)for(j=0;j<12;j++){
      var h=(time*.64+j*.19)%1;
      cx.globalAlpha=f*(1-h);
      cx.fillStyle=j%2?"#ffc447":"#ffeeae";
      cx.fillRect(Math.sin(time*4+j*2)*7+h*8,-6-h*41,.84,.97)
    }
  }
  cx.restore()
}

/* A walking lamb. Heading in world radians; the opposing hoof pairs move
   across the ground plane, with a small lift on the return stride. */
function drawLamb(x,y,dir,walk,asImage){
  var heading=(Math.round((dir||0)*4/Math.PI)%8+8)%8;
  var phase=walk&&!OPT.low&&!(stillView&&stillView.matches)?1+(Math.round(walk*4/Math.PI)%8+8)%8:0;
  var art=grottoArt(1100+heading*10+phase,32,28,16,21,function(q,r,face,mark,line){
    q.lineCap="round";
    var d=(heading+1)*Math.PI*.25,dx=Math.cos(d),dy=Math.sin(d);
    var step=phase?(phase-1)*Math.PI*.25:0;
    var hop=phase?Math.pow(Math.sin(step),2)*.85:0;
    function puff(c,x,y,w,h,t){
      q.fillStyle=c;q.beginPath();q.ellipse(x,y,w,h,t||0,0,2*Math.PI);q.fill()
    }
    puff("#1d19165c",.3,.1,8.7,3.6);puff("#1c130f63",0,.1,6.8,2.65);
    var feet=[];
    for(var a=-1;a<2;a+=2)for(var b=-1;b<2;b+=2){
      var side=a*b,angle=step+(side===1?0:Math.PI);
      var u=dx*3.1*a-dy*1.75*b,v=.5*(dy*3.1*a+dx*1.75*b),swing=phase?Math.sin(angle)*2:0;
      feet.push({x:u,y:v,endX:u+dx*swing,endY:v+dy*.5*swing-(phase?Math.max(0,Math.cos(angle))*1.87:0)})
    }
    feet.sort(function(a,b){return a.y-b.y}).forEach(function(p){
      var f=[p.x,p.y-6-hop,p.x+.32*(p.endX-p.x),p.y-3.2,p.endX,p.endY-.8];
      line("#57382a",1.24,f);line("#d2b180",.76,[f[0],f[1],f[2],f[3]]);
      puff("#372622",p.endX,p.endY-.74,.89,.76)
    });
    function head(){
      var a=dx*5.2,b=dy*2.6-8.1-hop,turn=Math.cos(step)*.2;
      puff("#4d3429",a,b,3.15,3.36);
      puff("#785042",a+dx*.67-.44,b-.28,2.12,2.57);
      for(var t=-1;t<2;t+=2){
        var ear=dx+t*2.4;
        puff("#4a3329",a+3.19*t,b-1.92+turn,2.43,1.07,-t*.42+turn);
        puff("#c09170",a+3.19*t,b-1.82+turn,1.45,.36,-t*.42+turn);
        if(dy>-.22&&Math.abs(ear)<3.4){
          puff("#211c1a",a+ear*.76,b-.28,.52,.54);puff("#f5ecd1",a+ear*.76-.13,b-.44,.17,.17)
        }
      }
      if(dy>-.23)puff("#30221e",a+dx*2.2,b+1.7,1.51,1.17);
      puff("#c5ae89",a,b-3.28,3.33,1.8);
      for(var j=-1;j<=1;j++)puff(j?"#efe0c0":"#fff3da",a+j*1.86,b-3.9+j*.42,1.64,1.48)
    }
    if(dy<-.25)head();
    puff("#8a6d4c",0,-6.96-hop,4.12+Math.abs(dx)*1.99,4.5);
    for(var j=0;j<48;j++){
      var h=2.4*j,s=Math.sqrt(j/48),l=Math.cos(h)*s*4,t=Math.sin(h)*s*2.52;
      var u=dx*l-dy*t,v=(dy*l+dx*t)*.5,shade=v-.26*u;
      puff(shade>1?"#ccaf86":"#f2e2c4",u,v-7.46-hop,2.45,2.76)
    }
    for(j=0;j<22;j++){
      h=2.4*j;s=Math.sqrt(j/22);l=Math.cos(h)*s*4;t=Math.sin(h)*s*2.52;
      puff(j%3?"#fff5d8":"#f6e7c4",dx*l-dy*t-.9,(dy*l+dx*t)*.57-9.93-hop,1.85,1.7)
    }
    for(j=0;j<90;j++){
      h=2.4*j;s=Math.sqrt(j/90);l=Math.cos(h)*s*5.34;t=Math.sin(h)*s*3.38;
      puff(j%3?"#fff8d99b":"#c4ab8170",dx*l-dy*t-.3,(dy*l+dx*t)*.85-9.41-hop,.23,.17)
    }
    if(dy<.25)puff("#f8eaca",-dx*5.34,-dy*2.67-6.45-hop,1.27,1.96,.36*dx);
    if(dy>=-.25)head()
  });
  if(asImage)return art;
  cx.drawImage(art,sx(x,y)-16*Z,sy(x,y)-21*Z,32*Z,28*Z)
}

/* 첫 빛 — a quiet 6/8 air for the title. Keep just the next bar scheduled so
   mobile audio interruptions don't leave a queue of notes to play at once. */
var dawnTrack=null;
function dawnQuiet(){
  var song=dawnTrack;
  if(!song)return;
  dawnTrack=null;clearTimeout(song.timer);
  var a=song.bus.context,t=a.currentTime,g=song.bus.gain;
  a.removeEventListener("statechange",song.schedule);
  g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.045);
  song.sources.forEach(function(s){try{s.stop(t+.26)}catch(e){}});
  setTimeout(function(){song.bus.disconnect()},310)
}
function dawnMusic(){
  if(!OPT.snd||document.hidden)return dawnQuiet();
  if(roomTrack)roomQuiet();
  var a=au();if(!a||!NB||dawnTrack)return;
  var bus=a.createGain(),song=dawnTrack={bus:bus,sources:new Set(),timer:0,schedule:schedule};
  var now=a.currentTime,pulse=.392,next=now+.065,bar=0;
  bus.gain.value=0;bus.gain.setTargetAtTime(1,now,.42);bus.connect(MG);
  function stereo(side){
    if(!a.createStereoPanner)return bus;
    var p=a.createStereoPanner();p.pan.value=side;p.connect(bus);return p
  }
  var near=stereo(-.21),far=stereo(.24),sky=stereo(.58);
  // A single quiet, dark reflection behind the strings.
  var echo=a.createDelay(1),damp=a.createBiquadFilter(),wet=a.createGain();
  echo.delayTime.value=.294;damp.frequency.value=1280;wet.gain.value=.16;
  echo.connect(damp);damp.connect(wet);wet.connect(far);
  function wave(partials){
    return a.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials))
  }
  var string=wave([0,1,.43,.19,.07,.064,.032,.011]),reed=wave([0,1,.137,.076,.021,.017]);
  function play(src,t,length){
    song.sources.add(src);
    src.onended=function(){src.disconnect();song.sources.delete(src)};
    src.start(t);if(length)src.stop(t+length+.018)
  }
  function pitch(note){return 440*Math.pow(2,(note-69)/12)}
  function pluck(t,n,level){
    var o=a.createOscillator(),g=a.createGain(),p=g.gain;
    var f=pitch(n),duration=n<53?2.98:1.98;
    o.setPeriodicWave(string);
    o.frequency.setValueAtTime(f*1.004,t);o.frequency.exponentialRampToValueAtTime(f,t+.042);
    p.setValueAtTime(0,t);p.linearRampToValueAtTime(level,t+.009);
    p.exponentialRampToValueAtTime(level*.37,t+.2);
    p.exponentialRampToValueAtTime(.00002,t+duration);
    o.connect(g);g.connect(near);g.connect(echo);play(o,t,duration)
  }
  function flute(t,n,beats){
    var o=a.createOscillator(),g=a.createGain(),p=g.gain,f=pitch(n),d=pulse*beats;
    o.setPeriodicWave(reed);
    o.frequency.setValueAtTime(f*.987,t);o.frequency.linearRampToValueAtTime(f,t+.092);
    for(var i=1;i*.099<d;i++)o.frequency.linearRampToValueAtTime(f*(1+(i%2?1:-1)*.0026),t+.092+i*.099);
    p.setValueAtTime(0,t);p.linearRampToValueAtTime(.034,t+.145);
    p.linearRampToValueAtTime(.029,t+d*.74);p.exponentialRampToValueAtTime(.00001,t+d+.16);
    o.connect(g);g.connect(far);play(o,t,d+.16)
  }
  function birds(t,f){
    [0,.185,.48].forEach(function(gap,i){
      var o=a.createOscillator(),g=a.createGain(),p=g.gain,b=t+gap,d=i===2?.21:.135;
      o.frequency.setValueAtTime(f*(i===1?1.14:1),b);
      o.frequency.exponentialRampToValueAtTime(f*(i===2?1.08:1.34),b+.043);
      o.frequency.exponentialRampToValueAtTime(f*(i===2?.73:.94),b+d);
      p.setValueAtTime(0,b);p.linearRampToValueAtTime(.008-i*.0015,b+.036);
      p.exponentialRampToValueAtTime(.00001,b+d);o.connect(g);g.connect(sky);play(o,b,d)
    })
  }
  // D major. Each row supplies the open bass and inner harmony. Zeroes let
  // the string ring, leaving space for the answering flute to breathe.
  var chords=[
    [50,57,0,66,0,69],[49,0,57,64,0,0],[47,54,62,0,66,0],[43,50,0,59,0,62],
    [50,57,0,66,0,64],[45,0,52,61,0,0],[43,50,59,0,62,0],[45,52,0,62,61,0],
    [50,0,57,66,0,0],[42,49,0,57,0,62],[43,50,0,59,0,0],[50,0,57,64,66,0],
    [47,54,0,62,0,0],[43,50,0,59,0,64],[45,52,0,62,0,61],[50,57,0,0,0,0],
    [43,50,59,0,62,66],[45,52,0,64,0,61],[47,54,62,0,66,69],[42,49,0,57,0,0],
    [43,50,0,59,62,0],[45,0,52,62,61,0],[50,57,0,66,0,62],[0,0,0,0,0,0]
  ];
  var air={
    1:[[3,69,1.7],[5,71,1]],2:[[0,74,3.5],[4,69,1.7]],3:[[0,67,3.8]],
    5:[[1,64,1.8],[3,69,2.7]],6:[[0,71,3.5],[4,69,2]],7:[[0,64,3.4]],
    8:[[2,66,1],[3,69,3]],9:[[0,74,4],[4,76,1.9]],10:[[0,74,3.8],[4,71,1.8]],
    11:[[0,69,3.4]],12:[[0,66,2.8],[3,69,1],[4,71,1.8]],13:[[0,67,3],[3,66,1],[4,64,1.8]],
    14:[[0,62,3],[3,61,2.8]],15:[[0,62,3.8]],
    18:[[3,69,1.7],[5,71,1]],19:[[0,74,3.4],[4,69,1.8]],20:[[0,67,2.9],[3,71,2.8]],
    21:[[0,69,2],[2,64,2.8]],22:[[0,62,4.1]]
  };
  function schedule(){
    if(song!==dawnTrack)return;
    clearTimeout(song.timer);
    if(!OPT.snd||document.hidden)return dawnQuiet();
    if(a.state!=="running")return;
    var t=a.currentTime;
    if(next<t)next=t+.04;
    if(next<t+.48){
      chords[bar].forEach(function(note,i){
        if(note)pluck(next+i*pulse+(i%3===1?.012:0),note,i===0?.112:i===3?.082:.064)
      });
      (air[bar]||[]).forEach(function(n){flute(next+n[0]*pulse,n[1],n[2])});
      if(bar===0||bar===7||bar===16||bar===23)birds(next+.76,bar%2?1740:2130);
      next+=6*pulse;bar=(bar+1)%chords.length
    }
    song.timer=setTimeout(schedule,Math.max(75,(next-a.currentTime-.38)*1000))
  }
  var breeze=a.createBufferSource(),wind=a.createBiquadFilter(),volume=a.createGain();
  breeze.buffer=NB;breeze.loop=true;breeze.playbackRate.value=.67;
  wind.type="lowpass";wind.frequency.value=810;wind.Q.value=-4;
  volume.gain.value=.037;
  breeze.connect(wind);wind.connect(volume);volume.connect(bus);play(breeze,now);
  var swell=a.createOscillator(),depth=a.createGain();
  swell.frequency.value=.083;depth.gain.value=.015;
  swell.connect(depth);depth.connect(volume.gain);play(swell,now);
  a.addEventListener("statechange",schedule);schedule()
}

/* 세 곳의 불빛. Optional countryside journeys do not change the gospel ending. */
var WAYSTONE=18,WAYPOINTS=[
  {x:120.5,y:47.5,n:"동쪽 포도원"},
  {x:48.5,y:119.5,n:"남쪽 목초지"},
  {x:121.5,y:116.5,n:"호숫가 언덕"}
];
function countryCell(p){return I(p.x|0,p.y|0)}
function markStations(){
  WAYPOINTS.forEach(function(p){st[countryCell(p)]=WAYSTONE})
}
function countryActive(){return openCountry()&&!inCave()&&!!(G&&G.ev.trails)}
function setupTrails(){
  if(!openCountry()||inCave()||G.ev.trails||!BL[G.home])return;
  var s=WAYPOINTS[1],lamb;
  // Pick a reachable patch on a path, with room to turn back to the pen.
  var r=mulberry(G.seed^0x784349b),start=r()*6.28;
  for(var i=0;i<60&&!lamb;i++){
    var angle=start+i*2.4,len=10+r()*7;
    var x=(s.x+Math.cos(angle)*len)|0,y=(s.y+Math.sin(angle)*len)|0,k=I(x,y);
    if(st[k]||fl[k]!==DIRT||oid[k]>=0||solid(k+MW)||solid(k-1)||solid(k+1)||solid(k-MW))continue;
    var path=journeyRoute(k,countryCell(s),false);
    if(path&&path.length>=8&&path.length<=20)lamb={x:x+.5,y:y+.5}
  }
  G.ev.trails={done:0,lamb:lamb||{x:59.5,y:119.5},rest:[0,0,0],lit:0};
}
function byTrail(p,reach){return hyp(P.x-p.x,P.y-p.y)<(reach||1.98)&&los(P.x,P.y,p.x,p.y)}
function trailDone(t,i){return !!(t.done&(1<<i))}
function trailPin(i){
  if(!countryActive())return;
  var t=G.ev.trails,p=i===3?t.lamb:WAYPOINTS[i];
  if(p)pinTo(p.x,p.y,p.n||"길 잃은 어린양")
}
function trailHere(p){
  G.ev.pin={x:p.x,y:p.y,label:p.n||"길 잃은 어린양"};
  journeyNav=null;OPT.path=1;HUDT=0
}
function trailMap(){
  if(!openCountry())return '<p>이 여정은 옛 지도를 사용합니다. 새 여정에서 넓은 들판과 새 길을 탐험하세요.</p>';
  if(!countryActive())return "";
  var t=G.ev.trails,done=0;
  var line=WAYPOINTS.map(function(p,i){
    var lit=trailDone(t,i);if(lit)done++;
    return '<button data-a="way" data-i="'+i+'" class="'+(lit?'lit':'')+'">'+(lit?'✓ ':'')+p.n+'</button>'
  }).join("");
  if(t.asked&&!trailDone(t,1)&&!t.lamb.follow)line+='<button data-a="way" data-i="3">어린양 찾기</button>';
  var plan=countryPlan(G.seed);
  return '<section class="way-map"><h4>세 곳의 불빛　'+done+' / 3</h4><p>'+
    (done===3?"새벽마다 집의 궤에 이웃의 선물이 도착합니다.":t.done===3?"호숫가 언덕에서 봉화를 지켜 주세요.":'포도원과 목초지를 도와 호숫가에 봉화를 피우세요.')+
    '</p><div class="map-tabs">'+line+'<button data-a="cachePin" class="way-store">'+plan.store+'</button></div><p>'+plan.hint+'</p></section>'
}
function countryNotes(X,Y,note){
  if(!countryActive())return;
  var t=G.ev.trails;
  WAYPOINTS.forEach(function(p,i){
    if(seen[countryCell(p)]&&hyp(P.x-p.x,P.y-p.y)>2&&(!G.ev.pin||G.ev.pin.label!==p.n))
      note(p.x,p.y,p.n,trailDone(t,i)?"#ffe098":"#ece2ce",0,-8)
  })
}
function trailGift(goods){
  var placed=false;
  goods.forEach(function(pair){
    var n=pair[1],id=pair[0],it=IT[id];
    if(invW()+(it.w||0)*n>capW()+.001){
      var out=[];addTo(out,id,n,it.sp?{sp:G.T+it.sp}:undefined);
      out.forEach(function(item){GI.push({it:item,x:P.x,y:P.y})});placed=true
    }else give(id,n)
  });
  if(placed)toast("가방이 무거워 일부 선물을 발밑에 놓았습니다.")
}
function trailFinish(i,reward){
  var t=G.ev.trails;
  if(trailDone(t,i))return;
  t.done|=1<<i;
  if(G.ev.pin&&["길 잃은 어린양",WAYPOINTS[i].n].includes(G.ev.pin.label))delete G.ev.pin;
  if(i===2){t.lit=0;t.lastGift=Math.floor((G.T-360)/DAYMIN)}
  journalLine(["포도즙을 짜고 봉화에 쓸 기름을 받았다.","어미 곁에 어린양을 데려다주고 심지를 받았다.","호숫가의 봉화가 세 마을을 이었다."][i]);
  if(reward)trailGift(reward);
  P.fear=Math.max(0,P.fear-22);P.sta=Math.min(100,P.sta+28);
  addXP(i===0?"fora":i===1?"faith":"carp",9);
  CTT=HUDT=0;journeyNav=null;saveGame();sfx("wake",.55);
  if(ROOT)toast(["포도원 등불 · 봉화용 기름을 받았습니다.","어린양이 돌아왔어요! 봉화용 심지를 받았습니다.","세 곳의 불빛 · 새벽마다 집의 궤에 선물이 도착합니다."][i],"good")
}
function trailDawn(t){
  var morning=Math.floor((G.T-360)/DAYMIN);
  if(t.done!==7||!(morning>t.lastGift))return;
  t.lastGift=morning;
  var bin=OB.find(function(o){return o.b===G.home&&o.t==="chest"&&o.inv});
  if(!bin)return;
  var gift=[["raisins",2],["bandage",2],["oil",1],["matzo",2]][morning%4];
  addTo(bin.inv,gift[0],gift[1],IT[gift[0]].sp?{sp:G.T+IT[gift[0]].sp}:undefined);
  toast("집에 도착한 선물 · "+districtGoods([gift]),"good")
}
function trailAction(i){
  if(!countryActive()||P.sleep||G.over||P.act||P.grabT>0)return;
  var t=G.ev.trails,p=i===3?t.lamb:WAYPOINTS[i];
  if(!p||!byTrail(p))return;
  walkTarget=null;
  if(i===3){
    if(t.done&2||t.lamb.follow)return;
    startAct("어린양에게 손을 내미는 중",.75,function(){
      if(!byTrail(p))return;
      p.follow=true;p.route=null;t.asked=true;
      trailHere(WAYPOINTS[1]);sfxAt("bleat",p.x,p.y,.85);
      toast("어린양이 따라와요. 뛰지 말고 어미 곁까지 걸어 주세요.")
    });return
  }
  if(trailDone(t,i)){
    if(t.rest[i]>G.T)return toast("오늘은 충분히 쉬었습니다.");
    startAct("이웃과 물을 나누는 중",1.8,function(){
      if(!byTrail(p))return;
      t.rest[i]=(Math.floor((G.T-360)/DAYMIN)+1)*DAYMIN+360;
      P.thi=Math.min(100,P.thi+45);P.ene=Math.min(100,P.ene+18);P.fear=Math.max(0,P.fear-15);
      sfx("drink");toast("물과 쉼 · 갈증과 피로가 줄었습니다.","good")
    });return
  }
  if(i===0)return pressStart();
  if(i===1){
    if(t.lamb.follow)return say("조금만 기다리자.");
    t.asked=true;trailHere(t.lamb);sfxAt("bleat",p.x,p.y,.8);
    toast("울음소리가 들려요. 표시된 곳으로 가서 손을 내밀어 보세요.");return
  }
  if(t.lit>0)return;
  if((t.done&3)!==3){
    var dest=WAYPOINTS[t.done&1?1:0];
    trailHere(dest);return toast(dest.n+"에서 "+(t.done&1?"심지":"기름")+"를 얻어 오세요.")
  }
  startAct("심지에 불을 붙이는 중",1.25,function(){
    if(!byTrail(p))return;
    t.lit=24;t.waves=1;waitSpeed=1;
    trailRaid(p,challenge()==="story"?1:2);noise(p.x,p.y,16);sfx("crack");
    toast("24초 동안 불을 지키세요. 멀리 떨어지면 봉화가 꺼집니다.")
  })
}
function trailRaid(p,n){
  if(EN.length>=MAXE)return;
  var start=(G.seed%19)*.33+G.T*.27;
  // Approach along roads and avoid first appearing on visible tiles.
  for(var j=0;j<40&&n>0&&EN.length<MAXE;j++){
    var a=start+j*2.4,x=Math.floor(p.x+Math.cos(a)*(12+j%3))+.5,y=Math.floor(p.y+Math.sin(a)*(12+j%3))+.5,k=I(x|0,y|0);
    if(!freeTile(x|0,y|0)||VIS[k]===VST||hyp(x-P.x,y-P.y)<8||!journeyRoute(k,countryCell(p),false))continue;
    var e=spawnE("shade",x,y,"go");e.tx=p.x;e.ty=p.y;e.gt=30;n--
  }
}
function trailContext(C){
  streetContext(C);
  errandContext(C);keepsakeContext(C);roadContext(C);
  if(!countryActive()||P.sleep||P.act||G.over)return;
  var t=G.ev.trails;
  function offer(p,i,name){
    if(!byTrail(p))return;
    C.push({sc:-1.8,a:[{lb:name,ic:"☼",cell:countryCell(p),fn:function(){trailAction(i)}}]})
  }
  if(!(t.done&2)&&!t.lamb.follow)offer(t.lamb,3,"어린양 부르기");
  WAYPOINTS.forEach(function(p,i){
    if(trailDone(t,i)){
      if(!(t.rest[i]>G.T))offer(p,i,"물 마시고 쉬기")
    }else if(!i)offer(p,i,"포도즙 짜기");
    else if(i===1&&!t.lamb.follow)offer(p,i,"어린양 찾기");
    else if(i===2&&!t.lit)offer(p,i,t.done===3?"봉화 피우기":"봉화 준비물 찾기")
  })
}
function trailTap(x,y){
  if(errandTap(x,y)||keepsakeTap(x,y)||roadTap(x,y))return true;
  if(!countryActive()||P.act)return false;
  var t=G.ev.trails;
  for(var i=0;i<4;i++){
    var p=i===3?t.lamb:WAYPOINTS[i];
    if(i===3&&(t.done&2||t.lamb.follow||VIS[countryCell(p)]!==VST))continue;
    var d=hyp(P.x-p.x,P.y-p.y);
    if(d>16||!seen[countryCell(p)]||hyp(sx(p.x,p.y)-x,sy(p.x,p.y)-(i===3?4:11)*Z-y)>Math.max(14,(i===3?9:16)*Z))continue;
    if(byTrail(p))trailAction(i);
    else{
      var path=journeyRoute(I(P.x|0,P.y|0),countryCell(p),false);
      if(path&&path.length)walkTo(path[path.length-1].x,path[path.length-1].y)
    }
    return true
  }
  return false
}
function trailTick(dt){
  if(!countryActive()||G.over)return;
  var t=G.ev.trails,b=t.lamb,p=WAYPOINTS[1];
  trailDawn(t);
  if(!(t.done&2)&&!P.sleep){
    var d=hyp(P.x-b.x,P.y-b.y);
    if(b.follow){
      if(d>11){
        b.follow=false;b.walk=0;trailHere(b);toast("어린양이 멈췄어요. 곁으로 돌아와 주세요.")
      }else{
        var near=hyp(b.x-p.x,b.y-p.y)<3.4;
        if(near&&byTrail(p,4.3)){
          b.follow=false;sfxAt("bleat",p.x,p.y,.7);
          trailFinish(1,[["bandage",3],["cloth",3]])
        }else if(d>1.2){
          var dest=P;
          if(!los(b.x,b.y,P.x,P.y)||b.stuck){
            if(!b.route||!(b.next>G.T)){
              b.route=journeyRoute(countryCell(b),countryCell(P),false)||[];b.next=G.T+1.4
            }
            while(b.route.length&&hyp(b.route[0].x-b.x,b.route[0].y-b.y)<.2)b.route.shift();
            if(b.route.length)dest=b.route[0]
          }
          b.dir=Math.atan2(dest.y-b.y,dest.x-b.x);var step=Math.min(d-1,dt*(d>4?3.45:2.85));
          var mv=moveC(b,Math.cos(b.dir)*step,Math.sin(b.dir)*step,.2);
          b.stuck=mv<step*.3;b.walk=(b.walk||0)+mv*5.3
        }else b.walk=0
      }
    }else if(d<15&&!(t.bleat>G.T)){
      sfxAt("bleat",b.x,b.y,1);t.bleat=G.T+18;
      if(d<7&&!t.asked){say("양 울음소리다.");t.asked=true}
    }
  }
  if(t.lit>0){
    p=WAYPOINTS[2];
    if(P.sleep||hyp(P.x-p.x,P.y-p.y)>13){
      t.lit=0;toast("봉화가 꺼졌어요. 남은 기름으로 다시 켤 수 있습니다.");HUDT=0;return
    }
    t.lit=Math.max(0,t.lit-dt);
    if(t.lit<=12&&t.waves===1){
      t.waves++;noise(p.x,p.y,22);trailRaid(p,challenge()==="hard"?4:challenge()==="story"?1:2)
    }
    if(!t.lit)trailFinish(2,[["oil",2],["matzo",3]])
  }
}
function trailGoal(){
  if(!countryActive())return;
  var t=G.ev.trails,b=t.lamb;
  if(t.lit>0)return {title:"봉화 지키기　"+Math.ceil(t.lit)+"초",detail:"불에서 13m 이내에 머무세요.",x:WAYPOINTS[2].x,y:WAYPOINTS[2].y};
  if(b.follow&&!(t.done&2))return {title:"어미에게 돌아가는 길",detail:"어린양과의 거리 "+hyp(P.x-b.x,P.y-b.y).toFixed(1)+"m",x:WAYPOINTS[1].x,y:WAYPOINTS[1].y};
}
function trailLights(){
  if(!countryActive())return;
  var t=G.ev.trails;
  WAYPOINTS.forEach(function(p,i){
    if(trailDone(t,i)||i===2&&t.lit>0)visionEmit(p.x,p.y,i===2?7:4,i===2?1:.78)
  })
}
function trailCollect(dl){
  streetCollect(dl);
  if(!countryActive())return;
  var t=G.ev.trails;
  for(var i=0;i<4;i++){
    var p=i===3?t.lamb:WAYPOINTS[i],k=countryCell(p);
    if(i===3?(t.done&2||VIS[k]!==VST):!seen[k])continue;
    if(Math.abs(p.x-P.x)>26||Math.abs(p.y-P.y)>26)continue;
    dl.push(p.x+p.y-.04,12,i)
  }
}
function trailDraw(i){
  var t=G.ev.trails,p=i===3?t.lamb:WAYPOINTS[i];
  if(i===3)drawLamb(p.x,p.y,p.dir||0,p.walk||0);
  else drawStation(i,p.x,p.y,trailDone(t,i)||i===2&&t.lit>0)
}
/* One thumb or E/Space, three generous timing windows. A missed beat only
   costs the extra fruit. Oil is earned by everyone who completes the press. */
var pressing=null;
function pressStart(){
  var t=G.ev.trails;
  if(t.done&1)return;
  pressing={at:performance.now(),turn:0,hits:0,last:-1000};
  layer("press",win("S","포도원 일손 돕기","",
    '<section class="press-body">'+invArtBox("grapes")+'<p>금빛 구간에 바늘이 들어오면 누르세요.<br>세 번 짜면 봉화용 기름을 받습니다.</p>'+
    '<div class="press-track"><span></span><i></i></div><div id="press-counter" role="status">첫 번째 송이　·　성공할 때마다 건포도 한 줌</div>'+
    '<button class="bt p w" data-a="press">포도즙 짜기　E</button></section>'));
  paintPress(performance.now())
}
function grapeMark(q,time){
  var speed=[2520,2240,1960][q.turn],u=Math.max(0,time-q.at)/speed%1;
  return u<=.5?u*2:2-u*2
}
function paintPress(time){
  if(PANEL!=="press"||!pressing)return;
  var m=ROOT.querySelector(".press-track"),q=pressing;
  m.firstChild.style.left=([37,15,57][q.turn])+"%";
  m.lastChild.style.left=(grapeMark(q,time)*100)+"%"
}
function pressJuice(){
  if(PANEL!=="press"||!countryActive()||!pressing||G.ev.trails.done&1||!byTrail(WAYPOINTS[0]))return;
  var now=performance.now(),q=pressing;
  if(now-q.last<260)return;
  var mark=grapeMark(q,now),gold=Math.abs(mark-[.5,.28,.70][q.turn])<=.13;
  if(gold)q.hits++;
  q.last=q.at=now;q.turn++;
  sfx(gold?"wake":"rustle",.42);
  if(q.turn<3){
    $s("press-counter").textContent=(gold?"좋아요!":"한 번 더!")+"　·　"+q.turn+" / 3　·　건포도 "+q.hits+"줌";
    paintPress(now);return
  }
  pressing=null;closePanel();
  var items=[["grapes",3],["oil",1]];if(q.hits)items.push(["raisins",q.hits]);
  trailFinish(0,items);
  toast(districtGoods(items),"good")
}

/* The seed describes the starting world. Combat and later encounters still
   respond to the player. Never share the terrain stream with those rolls. */
function freshSeed(){
  var seed=Math.floor(Math.random()*4294967296),last=setup&&setup.seed;
  var saved=hasSave();
  while(String(seed)===String(last)||saved&&saved.seed===seed)seed=(seed+1)>>>0;
  return seed
}
function seedField(){
  return '<div class="seed-box"><label for="sv-seed">지도 시드</label><input id="sv-seed" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" aria-label="지도 시드" title="0부터 4294967295까지 숫자를 입력하세요" value="'+escH(String(setup.seed))+'"><button data-a="reroll" title="새 시드 뽑기">↻ 다시 뽑기</button></div>'
}
function bindSeed(){
  var field=$s("sv-seed");
  field.addEventListener("input",function(){setup.seed=field.value.trim();field.setCustomValidity("")});
  field.addEventListener("focus",function(){field.select()})
}
function chosenSeed(){
  var field=$s("sv-seed");
  if(!field)return freshSeed();
  var value=field.value.trim();
  if(!/^\d{1,10}$/.test(value)||Number(value)>4294967295){
    field.setCustomValidity("0부터 4294967295 사이의 숫자를 넣어 주세요.");
    field.reportValidity();field.focus();return null
  }
  return Number(value)
}
var sentryGates=["북문","동문","남문","서문"];
function gateWatch(n,rng){
  var side=G.ev.watchGate=Math.floor(rng()*4),made=0;
  // Start the patrol just outside one gate. Never add to the chosen difficulty's budget.
  var troops=Math.min(n,challenge()==="story"?1:challenge()==="hard"?3:2);
  for(var d=0;d<6&&made<troops;d++){
    var u=47.5+d%2,a=17.5-d,b=79.5+d;
    var x=side===1?b:side===3?a:u,y=side===0?a:side===2?b:u;
    if(!freeTile(x|0,y|0)||hyp(P.x-x,P.y-y)<11)continue;
    spawnE(made===2?"shade":"archer",x,y,"wander");made++
  }
  return made
}
function seedStart(){
  var r=mulberry(G.seed^0x0a3e1245);
  G.ev.rainHour=11+Math.floor(r()*7);
  G.ev.waterDay=5+Math.floor(r()*4);
  G.wplan={h:G.ev.rainHour,k:"rain",until:(G.ev.rainHour+3+Math.floor(r()*4))*60};
}
function fieldReport(){
  if(!countryActive())return "";
  var e=G.ev,first=day()===1;
  var line=first?"아침 "+sentryGates[e.watchGate]+"에 궁병 출몰 · "+e.rainHour+"시부터 비":"";
  if(wellPoisoned()||wellWarning())line=wellMessage();
  return '<p class="seed-info">시드 <span>'+G.seed+'</span>'+(line?'<br>'+line:'')+'</p>'
}
function goOutside(){
  var area=ROOT.querySelector(".way-map");
  if(area)area.scrollIntoView({block:"start",inline:"nearest"})
}
function trailSupply(){
  if(!countryActive())return;
  var plan=countryPlan(G.seed);pinTo(plan.x,plan.y,plan.store)
}

/* Water is marked at collection, not at consumption. A sealed skin filled
   before the event is still safe. bad 1 is murky water, 2 is poisoned. */
function wellPoisoned(){
  return !!(G&&G.ev.waterDay&&G.T>=(G.ev.waterDay-1)*DAYMIN+360)
}
function wellWarning(){
  return !!(G&&G.ev.waterDay&&G.T>=(G.ev.waterDay-2)*DAYMIN+360&&!wellPoisoned())
}
function wellMessage(){
  if(wellPoisoned())return "우물 오염 · 정화석이나 불씨가 필요해요.";
  return G.ev.waterDay+"일째 아침 6시, 우물에 독이 풀립니다. 식수를 미리 받으세요."
}
function wellTick(){
  if(!G.ev.waterDay)return;
  var stage=wellPoisoned()?2:wellWarning()?1:0;
  if(stage<=(G.ev.waterNotice||0))return;
  G.ev.waterNotice=stage;CTT=HUDT=0;
  var text=stage===1?wellMessage():"모든 우물에 독이 풀렸어요. 이제 물을 정수하거나 끓여야 해요.";
  journalLine(text);toast(text,"bad");
  if(!P.sleep)say(stage===1?"빗물 바구니도 챙겨야겠다.":"미리 떠 둔 물은 괜찮아.")
}
function filterTarget(){
  var list=waterCont().filter(function(it){return it.c>0&&it.bad});
  list.sort(function(a,b){return b.bad-a.bad||b.c-a.c});
  return list[0]
}
function purifySkin(){
  var it=filterTarget();
  if(!it||!cnt("purifier"))return;
  closePanel();startAct("정화석으로 물을 거르는 중",1.8,function(){
    if(!cnt("purifier")||P.inv.indexOf(it)<0||!it.bad||!it.c)return;
    useUp("purifier",1);delete it.bad;WCACHE=invW();CTT=HUDT=0;
    toast("정수 완료 · 식수 "+it.c+"회분","good");sfx("drink")
  },{snd:"rustle",si:.7})
}

/* Old records stored time-limit wins in clear. Version 4 also stored them
   by ending in outcomes. Take the larger total to avoid counting them twice.
   A voyage is an ending even though it doesn't earn a time-limit win. */
function completedRuns(record){
  var r=record||getRec(),a=r.clear||{},b=r.outcomes||{};
  function count(n){return Number.isSafeInteger(n)&&n>0?n:0}
  return Math.max(count(a.d7)+count(a.d40),count(b.gospel)+count(b.survive))+count(b.escape)
}
function endlessOpen(){return completedRuns()>=2}
function modeAllowed(mode){return mode==="d40"||mode==="inf"&&endlessOpen()}
function beginJourney(mode,seed){
  if(modeAllowed(mode))newGame(mode,seed);
  else if(!mode)newGame("d40",seed)
}
function modeOptions(option){
  var n=completedRuns(),open=n>=2;
  var label=setup.mode==="inf"?"기한 없이 살아갑니다. 배로 떠나면 여정이 끝납니다.":
    open?"40일을 버티거나 동쪽 하구에서 배로 떠나세요.":"결말을 두 번 보면 무한 모드가 열립니다. 탈출도 포함됩니다.";
  return '<section class="prep-row"><b>여정</b><div class="prep-tabs">'+option("mode","d40","40일 생존")+
    (open?option("mode","inf","무한 모드"):'<button type="button" class="mode-lock" disabled>무한 모드　'+n+' / 2</button>')+
    '</div><small>'+label+'</small></section>'
}
function endlessStatus(r){
  var n=completedRuns(r);
  return n>=2?"무한 모드가 열렸습니다.":"무한 모드까지　"+n+" / 2　·　탈출을 포함해 두 번의 결말이 필요합니다."
}

/* Forty dawns. Deal without replacement from the unlocked encounters.
   A single cached cycle is enough even for very long endless games. */
var chronicleCycle=null,chronicleLookup=null;
var chroniclePhases=["낯선 발자국","성문의 검문","좁혀 오는 포위","끊어진 보급","마지막 파수"];
function chronicleRank(d){return Math.min(4,Math.max(0,Math.floor((d-1)/8)))}
function chronicleDef(id){
  if(!chronicleLookup){
    chronicleLookup={};
    townList.concat(skyList,errandList).forEach(function(a){chronicleLookup[a.id]=a})
  }
  return chronicleLookup[id]
}
function chroniclePlan(seed,d,legacy){
  var block=Math.floor((d-1)/40),base=block*40,offset=d-base;
  if(!chronicleCycle||chronicleCycle.seed!==seed||chronicleCycle.block!==block||chronicleCycle.legacy!==!!legacy){
    var r=mulberry(seed^Math.imul(block+1,0x36bd3781)),plans=[null];
    function roll(n){return Math.floor(r()*n)}
    var searches=[4+roll(3),11+roll(3),17+roll(3),23+roll(3),29+roll(2),34+roll(3),40];
    var pool=townList.concat(skyList).filter(function(a){return a.id!=="search"&&!(legacy&&a.scene)});
    var primary=[],secondary=[];
    function take(list,used,dayNum){
      var allow=list.filter(function(a){return dayNum>=a.min});
      var fresh=allow.filter(function(a){return !used.includes(a.id)});
      if(!fresh.length){
        var gap=Math.min(6,allow.length-1);
        used.splice(0,used.length-gap);
        fresh=allow.filter(function(a){return !used.includes(a.id)})
      }
      var id=fresh[roll(fresh.length)].id;used.push(id);return id
    }
    function deal(id,h,duration){
      var start=(today-1)*DAYMIN+h*60;
      return {id:id,start:start,end:start+duration*60,seed:Math.floor(r()*4294967296),rank:rank}
    }
    for(var j=1;j<=40;j++){
      var today=base+j,rank=chronicleRank(today),hunt=searches.includes(j);
      var id=hunt?"search":take(pool,primary,today),info=chronicleDef(id);
      var dur=hunt?5+Math.floor(rank/2):4+roll(3);
      var h=hunt?(j===40?14:11+roll(6)):info.late?17:today===1?9:8+roll(9);
      var active=deal(id,h,dur),errand=null;
      // Give the first sweep and the last stand room to breathe.
      if(!hunt||j!==40&&j>=11){
        var when=hunt?6:today===1?10:6+roll(6);
        errand=deal(take(errandList,secondary,today),when,hunt?8:8+roll(4))
      }
      plans.push({active:active,errand:errand})
    }
    chronicleCycle={seed:seed,block:block,plans:plans,legacy:!!legacy}
  }
  return chronicleCycle.plans[offset]
}
function chronicleReady(){
  if(!G||!G.ev.openCountry)return null;
  return G.ev.chronicle||(G.ev.chronicle={history:[],active:null,errand:null,helped:0,escaped:0})
}
function chronicleNote(text){
  var c=chronicleReady();if(!c)return;
  c.history.push([Math.floor(G.T),text]);if(c.history.length>24)c.history.shift();
  journalLine(text)
}
function chapterAt(t){
  return String(Math.floor(t/60)%24).padStart(2,"0")+":"+String(Math.floor(t)%60).padStart(2,"0")
}
function chronicleEvent(){
  return G&&G.ev.chronicle&&G.ev.chronicle.active
}
function chronicleIs(id){
  var m=chronicleEvent();
  return !!(m&&m.id===id&&G.T<m.end)
}
function chronicleHour(d){
  if(!G.ev.openCountry||MODES[G.mode].days&&d>MODES[G.mode].days)return null;
  var c=G.ev.chronicle,p=chroniclePlan(G.seed,d,c&&c.legacyDay===d);
  if(c&&c.graceDay===d)return {...p,active:{...p.active,id:"rest"}};
  return p
}
function chronicleWelcome(fresh){
  // A pre-update save may resume inside a search with no advance warning.
  var old=!fresh&&!G.ev.chronicle,c=chronicleReady();
  if(c&&!c.streetEdition){
    if(!fresh)c.legacyDay=day();
    c.streetEdition=1
  }
  if(!c||!old)return;
  var p=chronicleHour(day());
  if(p&&p.active.id==="search"&&G.T>p.active.start-300&&G.T<p.active.end)c.graceDay=day()
}
function chronicleWarn(c,e){
  var name=chronicleDef(e.id).name,raid=e.id==="search",time=chapterAt(e.start);
  c.alert=e.start;
  if(raid){
    waitSpeed=1;
    if(P.sleep)wake("멀리 군화 소리가 들려요.");
    sfx("horn",.68);
    chronicleNote(time+" 수색 예고 · 옷장이나 침대 밑에 숨거나 북문 동굴로 피하세요.");
    toast(time+" 가택 수색 · 옷장, 침대 밑, 북문 동굴에 숨으세요.","bad")
  }else if(chronicleDef(e.id).danger)toast(time+" · "+name+" 예고","bad")
}
function chronicleBegin(c,key,entry){
  var e=c[key]={...entry},a=chronicleDef(e.id),side=key==="errand";
  if(side)errandStart(e,e.rank);
  else if(e.id==="search"){
    waitSpeed=1;if(P.sleep&&!inCave())wake("수색대가 성문을 넘었어요.");
    raidStart(e,e.rank);sfx("drum",.78)
  }else if(skyList.includes(a))skyStart(e,e.rank);
  else townStart(e);
  var line=a.name+" · "+chapterAt(e.end)+"까지";
  chronicleNote(line);
  if(!e.done&&!side&&a.danger)toast(line+(e.id==="search"&&inCave()?" · 동굴 피신 중":""),"bad")
  HUDT=CTT=0
}
function chronicleFinish(c,key,e){
  if(key==="errand"){
    if(e.done&&e.point){c.helped++;c.completed=e.start}
    errandEnd(e)
  }else if(e.id==="search"){
    raidEnd(e);waitSpeed=1;
    var hidden=inCave()&&!!e.sheltered;
    if(!hidden&&e.passedHide)c.concealed=(c.concealed||0)+1;
    if(hidden)c.escaped++;
    var msg=hidden?"수색대 철수 · 동굴에서 무사히 피신했습니다.":e.passedHide?"수색대 철수 · 숨었던 방을 무사히 지나갔어요.":"수색대가 철수했어요.";
    toast(msg,"good");chronicleNote(msg);sfx("wake",.45)
  }else if(skyList.includes(chronicleDef(e.id)))skyEnd(e);
  else townEnd(e);
  var map=inCave()?caveTop:G.ev;
  if(map.pin&&map.pin.news===e.start&&map.pin.newsKey===key){delete map.pin;journeyNav=null}
  c[key]=null;HUDT=CTT=0
}
function chronicleStep(c,key,entry,dt,gm){
  var e=c[key],side=key==="errand";
  if(e&&(e.done||G.T>=e.end||!entry||entry.start!==e.start)){
    c[side?"lastErrand":"lastMain"]=e.start;
    chronicleFinish(c,key,e);e=null
  }
  if(!entry)return;
  if(!e&&G.T>=entry.start&&G.T<entry.end&&c[side?"lastErrand":"lastMain"]!==entry.start){
    chronicleBegin(c,key,entry);e=c[key]
  }
  if(!e||e.done)return;
  if(side)errandTick(e,dt,gm);
  else if(e.id==="search"){
    if(inCave())e.sheltered=true;
    raidTick(e,dt,gm)
  }else if(skyList.includes(chronicleDef(e.id)))skyTick(e,dt,gm);
  else townTick(e,dt,gm)
}
function chronicleTick(dt,gm){
  var c=chronicleReady();if(!c||G.over)return;
  var today=day(),plan=chronicleHour(today),next=plan&&plan.active;
  if(next&&c.alert!==next.start&&G.T>=next.start-(next.id==="search"?300:90)&&G.T<next.start){
    chronicleWarn(c,next)
  }
  chronicleStep(c,"active",next,dt,gm);
  chronicleStep(c,"errand",plan&&plan.errand,dt,gm);
  roadTick(dt)
}
function nightWaveSize(d,m){
  if(!G.ev.openCountry)return Math.min(55,Math.round((m.wave[0]+m.wave[1]*(d-1))*1.3*pressure()));
  // Leave room under the population cap for late patrols.
  var age=Math.min(39,d-1);
  return Math.min(55,Math.round((9+age*.68+age*age*.011)*pressure()))
}
function provisionPressure(){
  return G.ev.openCountry?1+chronicleRank(day())*(challenge()==="story"?.02:challenge()==="hard"?.065:.045):1
}
function searchDay(d){
  var p=chronicleHour(d);return !!(p&&p.active.id==="search")
}

/* City incidents change the rules for a few hours. They leave player-built
   structures and quest items alone. Gate numbers follow sentryGates. */
var townList=[
  {id:"rest",name:"열린 가정교회",min:1,aid:1,hint:"집에 머물면 기력과 마음이 회복돼요. 첫날은 집 안을 살피고 물과 먹을 것을 챙기세요."},
  {id:"search",name:"로마군 가택 수색",min:4,danger:1,hint:"두 번 문을 두드린 뒤 방까지 들어옵니다. 북문 안쪽 계단에서 E로 피신하세요. 집 안에서는 들키기 전에 옷장이나 침대 밑에 숨고 군화 소리가 멀어질 때까지 기다리세요."},
  {id:"toll",name:"성문 검문",min:3,danger:1,hint:"두 성문에 궁병이 교대로 섭니다. 다른 두 문으로 돌아가세요."},
  {id:"horn",name:"광장의 나팔",min:3,danger:1,hint:"나팔 소리가 무리를 중앙 광장으로 불러요. 성벽을 따라 돌아가거나 빈 골목을 수색하세요."},
  {id:"curfew",name:"야간 통행금지",min:9,late:1,danger:1,hint:"성 안 바깥길에서 뛰거나 불을 들면 순찰대가 그 자리를 살핍니다. 불을 끄고 조용히 움직이세요."},
  {id:"spoil",name:"쥐 떼의 습격",min:10,danger:1,hint:"지상에서 가방에 든 상하기 쉬운 음식의 보존 시간이 세 배 빨리 줄어요. 궤에 넣어 두거나 저장식을 준비하세요."},
  {id:"rush",name:"성벽을 넘은 무리",min:6,danger:1,hint:"한쪽 성문에서 달려드는 악귀들이 맞은편으로 이동해요. 큰길에서 벗어나세요."},
  {id:"march",name:"포위된 나루",min:13,danger:1,hint:"궁병들이 상선을 지켜요. 무리하게 탑승하지 말고 강변을 벗어나거나 돌로 유인하세요."},
  {id:"whisper",name:"골목의 속삭임",min:16,late:1,danger:1,hint:"해가 지면 실외에서 두려움이 커져요. 기도하면 두 시간 동안 속삭임을 잠재울 수 있어요."},
  {id:"watch",name:"깨어 있는 망대",min:8,danger:1,hint:"성 안에서 낸 큰 소리가 두 배 멀리까지 퍼져요. 몸을 낮추거나 돌을 멀리 던져 따돌리세요."},
  {id:"forge",name:"대장장이의 하루",min:2,aid:1,hint:"대장간 안에서 20분을 함께 일하면 들고 있는 무기와 도구의 내구도를 회복합니다. 장비를 들고 가세요."},
  {id:"care",name:"여관의 치료소",min:4,aid:1,hint:"여관 안에서 쉬면 체력이 회복되고 배탈이 빨리 가라앉아요. 출혈은 먼저 붕대로 막으세요."},
  {id:"harvest",name:"이삭 줍는 사람들",min:3,aid:1,hint:"곡식 창고 안에서 15분간 이삭을 고르면 보리와 무교병을 나눠 받아요."},
  {id:"pulse",name:"꺼지지 않는 기도",min:12,aid:1,hint:"회당 안에서 한 번 기도하면 남은 시간 동안 발소리와 작업 소음이 줄고 마음이 진정됩니다."}
];
function townGate(side){
  return [{x:47.5,y:20.5},{x:76.5,y:47.5},{x:48.5,y:76.5},{x:20.5,y:48.5}][side]
}
function townSector(){
  return !inCave()&&P.x>TX0&&P.x<TX1+1&&P.y>TY0&&P.y<TY1+1
}
function townStart(e){
  if(chronicleDef(e.id).scene)return streetLocate(e);
  var rng=mulberry(e.seed),side=e.side=rng()*4|0;
  e.second=(side+1+(rng()*3|0))%4;e.next=0;
  e.room={forge:"smithy",care:"inn",harvest:"granary",pulse:"synagogue",rest:"home"}[e.id];
  if(e.room){
    var surface=raidSurface(),b=surface.BL.find(function(b){return b.type===e.room});
    if(b){
      e.building=b.id;
      var k=raidRoom(surface,b);
      e.point=k<0?{x:(b.x0+b.x1+1)/2,y:(b.y0+b.y1+1)/2}:{x:k%MW+.5,y:(k/MW|0)+.5}
    }
  }else if(e.id==="horn")e.point={x:47.5,y:47.5};
  else if(e.id==="march")e.point=harbourSpot();
  if(e.id==="toll"||e.id==="rush")e.point=townGate(side)
}
function townQuiet(e){
  if(chronicleDef(e.id).scene)return e.collected?e.result:e.point?e.point.at+" · "+chronicleDef(e.id).verb:"지상에서 확인하세요.";
  if(e.id==="toll")return sentryGates[e.side]+"과 "+sentryGates[e.second]+" 검문 중";
  if(e.id==="rush")return sentryGates[e.side]+" → "+sentryGates[(e.side+2)%4];
  if(e.collected)return "오늘의 몫을 받았습니다.";
  if(e.id==="forge"||e.id==="harvest")return BNAME[e.room]+" · "+Math.floor(e.work||0)+" / "+(e.id==="forge"?20:15)+"분";
  if(e.id==="pulse"&&e.prayed)return "기도의 응답 · 소음 감소";
  if(e.id==="whisper"&&e.peace>G.T)return chapterAt(e.peace)+"까지 마음의 평안";
  return ""
}
// Groups enter outside sight and walk towards the marked street. Use the same
// population ceiling as other waves, including at the end of a long survival.
function townReinforce(e,from,to,count,kind){
  var list=EN,alive=list.filter(function(a){return a.post===e.start&&!a.dead&&
    (e.id!=="toll"||a.postX===to.x&&a.postY===to.y)});
  if(alive.length>=count)return;
  var r=mulberry(e.seed+(e.waves||0)*37);e.waves=(e.waves||0)+1;
  for(var i=0;i<50&&alive.length<count;i++){
    var angle=r()*Math.PI*2,d=4+r()*9;
    var x=Math.floor(from.x+d*Math.cos(angle)),y=Math.floor(from.y+d*Math.sin(angle)),k=I(x,y);
    if(!inb(x,y)||bid[k]>=0||!freeTile(x,y)||VIS[k]===VST||hyp(P.x-x-.5,P.y-y-.5)<10)continue;
    if(list.some(function(a){return !a.dead&&hyp(a.x-x-.5,a.y-y-.5)<1.2}))continue;
    if(list.length>=MAXE){
      var q=list.findIndex(function(a){return !a.raid&&!a.post&&a.s!=="chase"&&hyp(P.x-a.x,P.y-a.y)>42});
      if(q<0)break;
      list.splice(q,1)
    }
    var a=spawnE(kind,x+.5,y+.5,"go");
    a.post=e.start;a.postX=to.x;a.postY=to.y;
    hordeGo(a,to.x,to.y,35,1);alive.push(a)
  }
}
function townEnd(e){
  if(e.id==="toll"||e.id==="rush"||e.id==="march"||e.id==="curfew"||e.id==="gear"){
    var list=raidSurface().EN;
    for(var i=list.length-1;i>=0;i--)if(list[i].post===e.start){
      var m=list[i];
      if(!inCave()&&!m.dead&&(m.s==="chase"||visE(m))){
        // Never erase an enemy in the middle of a fight.
        delete m.post;
        if(m.s!=="chase")hordeGo(m,47.5,17.5,20,0)
      }else list.splice(i,1)
    }
  }
  if(chronicleDef(e.id).danger)toast(chronicleDef(e.id).name+" 종료")
}
function townGift(e,gm){
  if(e.collected)return;
  var here=bid[I(P.x|0,P.y|0)]===e.building;
  if(!here)return;
  if(e.id==="rest"){
    P.ene=Math.min(100,P.ene+.16*gm);P.fear=Math.max(0,P.fear-.24*gm)
  }else if(e.id==="care"){
    var med=provisionState();
    if(!P.bleed)P.hp=Math.min(100,P.hp+.24*gm);
    if(med.ill>0)med.ill=Math.max(0,med.ill-5*gm)
  }else if(e.id==="forge"||e.id==="harvest"){
    if(P.sleep)return;
    var smith=e.id==="forge",goal=smith?20:15;
    var weapon=smith&&P.inv.find(function(it){return IT[it.id].dur&&it.c<IT[it.id].dur});
    if(smith&&!weapon){
      if(!e.advised){toast("닳은 무기나 도구를 가방에 챙겨 오세요.");e.advised=true}
      return
    }
    if(!e.work)toast(chronicleDef(e.id).name+" · "+goal+"분간 머무르세요.");
    e.work=(e.work||0)+gm;
    if(e.work>=goal){
      e.work=goal;e.collected=1;
      if(smith)P.inv.forEach(function(it){if(IT[it.id].dur)it.c=IT[it.id].dur});
      else trailGift([["matzo",2],["barley",3]]);
      var msg=smith?"대장장이가 장비를 수리했습니다.":"이삭을 골라 무교병과 보리를 받았습니다.";
      toast(msg,"good");chronicleNote(msg);sfx("craft")
    }
  }
}
function townPrayer(){
  var e=chronicleEvent();if(!e)return;
  if(e.id==="pulse"&&!e.prayed&&!inCave()&&bid[I(P.x|0,P.y|0)]===e.building){
    e.prayed=1;P.fear=0;toast("회당의 기도 · 발소리와 작업 소음이 줄었어요.","good")
  }
  if(e.id==="whisper"){
    e.peace=G.T+120;toast("두 시간 동안 속삭임이 멎습니다.","good")
  }
}
function townVolume(x,y,source){
  if(source||inCave()||!P)return 1;
  if(chronicleIs("loom")&&streetMuffle(x,y))return .45;
  if(chronicleIs("watch")&&x>=TX0&&x<=TX1&&y>=TY0&&y<=TY1)return 2;
  if(chronicleIs("pulse")&&chronicleEvent().prayed)return .47;
  return 1
}
function townTick(e,dt,gm){
  if(inCave())return;
  if(chronicleDef(e.id).scene)return streetTick(e);
  if(e.room){townGift(e,gm);return}
  if(e.id==="whisper"&&nightK()>.25&&bid[countryCell(P)]<0&&!(e.peace>G.T)){
    P.fear=Math.min(100,P.fear+gm*(challenge()==="story"?.09:.21))
  }
  if(e.id==="spoil"){
    P.inv.forEach(function(it){if(IT[it.id].c==="f"&&it.sp>G.T&&it.id!=="manna")it.sp-=gm*2})
  }
  if(e.next>G.T)return;
  e.next=G.T+38;
  var troops=challenge()==="story"?2:challenge()==="hard"?5:3+(e.rank>=3?1:0);
  if(e.id==="horn"){
    noise(47.5,47.5,34);sfxAt("horn",47.5,47.5,1);
    if(hyp(P.x-47.5,P.y-47.5)<16)FX.push({k:"ring",x:47.5,y:47.5,t:0,max:1,c:"231,190,120",r:8})
  }else if(e.id==="toll"){
    var other=townGate(e.second);
    townReinforce(e,e.point,e.point,Math.ceil(troops/2),"archer");
    townReinforce(e,other,other,Math.ceil(troops/2),"archer")
  }else if(e.id==="rush"){
    townReinforce(e,e.point,townGate((e.side+2)%4),troops+2,"runner")
  }else if(e.id==="march"){
    townReinforce(e,e.point,e.point, troops,"archer")
  }else if(e.id==="curfew"){
    e.next=G.T+5;
    if(townSector()&&bid[countryCell(P)]<0&&(P.running||P.sprinting||pLit())&&!(e.cool>G.T)){
      e.cool=G.T+48;noise(P.x,P.y,21);
      townReinforce(e,P,P,troops,"archer");
      toast("순찰대가 이쪽으로 옵니다. 골목을 바꾸세요.","bad")
    }
  }
  if(e.id==="rush"||e.id==="toll"||e.id==="march"){
    EN.forEach(function(a){
      if(a.post===e.start&&hordeIdle(a)&&hyp(a.x-a.postX,a.y-a.postY)>4)hordeGo(a,a.postX,a.postY,25,1)
    })
  }
}

/* Roman searches. Four parties enter from different gates. Marching obeys
   the same collision and vision rules as the rest of the army. At higher pressure
   each team fans out to check opposite ends of its assigned quarter. */
function raidSurface(){
  return caveTop||{BL:BL,EN:EN,bid:bid,st:st,fl:fl,bhp:bhp,lck:lck}
}
function raidOpen(w,k){
  var s=w.st[k];
  return !(w.bhp[k]>0||w.fl[k]===WATER)&&
    (!s||s===STUMP||s===BUSH||s===DOORO||s===DOORB||s===GATEO||s===GATEB)
}
function raidRoom(w,b){
  var spot=-1,best=Infinity;
  for(var y=b.y0+1;y<b.y1;y++)for(var x=b.x0+1;x<b.x1;x++){
    var k=I(x,y);
    if(!raidOpen(w,k))continue;
    var d=hyp(x-(b.x0+b.x1)/2,y-(b.y0+b.y1)/2);
    if(d<best){best=d;spot=k}
  }
  return spot
}
function raidStart(ev,rank){
  if(ev.raid)return;
  if(ev.rank==null)ev.rank=rank||0;
  var w=raidSurface(),rng=mulberry(ev.seed^0xf21c91),flip=rng()<.5;
  var teams=[],r=ev.raid={teams:teams,checked:0,blocked:0,total:0,opened:[]};
  var gates=[[47,18],[78,47],[48,78],[18,48]];
  var order=flip?[0,1,3,2]:[3,0,2,1];
  w.BL.forEach(function(b){
    if(b.x0<=TX0||b.x1>=TX1||b.y0<=TY0||b.y1>=TY1||b.burnt)return;
    var ward=(b.x0>48?1:0)+(b.y0>48?2:0),side=order[ward],p=gates[side];
    var t=teams[side]||(teams[side]={route:[],at:0,wait:0});
    var k=raidRoom(w,b);if(k<0)return;
    var cost=hyp(k%MW-p[0],(k/MW|0)-p[1])+rng()*7;
    t.route.push({building:b.id,cell:k,cost:cost});r.total++
  });
  for(var i=0;i<4;i++){
    var t=teams[i];if(!t)continue;
    t.route.sort(function(a,b){return a.cost-b.cost});
    // Search the starting district early enough to matter, but leave the
    // occupants a head start after the horns. Never follow P's current room.
    var idx=t.route.findIndex(function(s){return s.building===G.home});
    if(idx>1)t.route.splice(1,0,t.route.splice(idx,1)[0]);
    var count=challenge()==="story"?1:1+(rank>=3||challenge()==="hard"||rank>=1&&rng()<.45?1:0);
    var p=gates[i],leader=true;
    for(var j=0;j<24&&count>0;j++){
      var a=j%2,b=j>>1;
      var x=p[0]+(i===1?b:i===3?-b:i===0?a:-a);
      var y=p[1]+(i===0?-b:i===2?b:i===1?a:-a);
      if(!raidOpen(w,I(x,y))||!inCave()&&hyp(x+.5-P.x,y+.5-P.y)<9)continue;
      if(w.EN.length>=MAXE){
        // Swap a distant ambient straggler at the population limit.
        var spare=w.EN.findIndex(function(e){
          return !e.raid&&(e.dead||!e.wind&&e.s!=="chase"&&w.bid[I(e.x|0,e.y|0)]<0&&
            (inCave()||hyp(e.x-P.x,e.y-P.y)>26))
        });
        if(spare===-1)break;
        w.EN.splice(spare,1)
      }
      var e=spawnE("archer",x+.5,y+.5,"go",w.EN);
      if(leader){e.raid=i+1;leader=false}
      else{
        // Start at the far end, so two soldiers never crowd a doorway.
        var split=Math.ceil(t.route.length/2);
        var other={route:t.route.splice(split).reverse(),at:0,wait:0};
        e.raid=teams.push(other);
      }
      e.fa=Math.atan2(48-y,48-x);e.cd=1;count--
    }
  }
}
// Cardinal paths stay on streets and cannot shortcut through other homes,
// windows or fortified walls. One route per destination, never per frame.
function raidRoute(w,from,to){
  var start=w.bid[from],goal=w.bid[to],head=0,tail=1;
  journeyPrev.fill(-1);journeyPrev[from]=from;journeyQueue[0]=from;
  while(head<tail){
    var u=journeyQueue[head++];
    if(u===to){
      var path=[];
      while(u!==from){path.push(u);u=journeyPrev[u]}
      return path.reverse()
    }
    for(var i=0;i<4;i++){
      var v=u+D8[i][0]+D8[i][1]*MW;
      if(journeyPrev[v]!==-1)continue;
      var b=w.bid[v];
      if(b>=0&&b!==start&&b!==goal)continue;
      if(!raidOpen(w,v)&&w.st[v]!==DOOR&&w.st[v]!==GATE)continue;
      journeyPrev[v]=u;journeyQueue[tail++]=v
    }
  }
  return null
}
function raidAdvance(r,t,passed){
  if(passed)r.checked++;else r.blocked++;
  t.at++;t.wait=0;t.door=null;t.limit=0;HUDT=0
}
function raidKnock(w,ev,e,t,k){
  var s=w.st[k],b=w.BL[w.bid[k]],r=ev.raid;
  if(s!==DOOR&&s!==GATE){e.march=null;return}
  if(!t.door||t.door.cell!==k)t.door={cell:k,next:0,hits:0};
  var door=t.door;
  if(door.next>G.T)return;
  var brace=w.bhp[k]>0||b&&b.prot;
  var hits=s===GATE?1:w.lck[k]?3:2;
  door.next=G.T+4.05;e.at=.26;
  if(!inCave()){
    var x=k%MW+.5,y=(k/MW|0)+.5;
    if(b&&b.id===bid[I(P.x|0,P.y|0)]&&!door.hits){
      var text=brace?"로마군이 문을 확인합니다. 숨을 죽이세요.":"로마군이 문을 엽니다! 옷장이나 침대 밑에 숨으세요.";
      if(P.sleep)wake(text);else if(!hiding())toast(text,"bad")
    }
    sfxAt("bang",x,y,1);noise(x,y,5,e.id)
  }
  door.hits++;
  if(brace){
    // An unanswered, boarded entrance buys time. No permanent damage and
    // no remote confiscation of anything stored by the player.
    if(door.hits>=4)raidAdvance(r,t,false);
    return
  }
  if(door.hits<hits)return;
  if(!r.opened.includes(k))r.opened.push(k);
  w.st[k]=s===DOOR?DOORO:GATEO;w.lck[k]=0;
  if(!inCave()){
    sfxAt(s===DOOR?"door":"gate",k%MW+.5,(k/MW|0)+.5,.93);
    hordeInvalidate();VT=CTT=0;journeyNav=null
  }
  t.door=null
}
function raidMarch(e,dt){
  var ev=G.ev.chronicle&&G.ev.chronicle.active,r=ev&&ev.raid;
  if(!r)return false;
  var w=raidSurface(),t=r.teams[e.raid-1],spot=t&&t.route[t.at];
  if(!spot){
    e.march=null;
    return false
  }
  e.s="go";e.gt=5;
  if(t.wait){
    e.fa=(e.fa||0)+dt*2.75;
    if(G.T>=t.wait)raidAdvance(r,t,true);
    return true
  }
  var cell=I(e.x|0,e.y|0),goal=spot.cell,b=w.BL[spot.building];
  if(!t.limit)t.limit=G.T+115;
  if(G.T>=t.limit||!b||b.burnt){raidAdvance(r,t,false);return true}
  if(w.bid[cell]===b.id&&hyp(goal%MW+.5-e.x,(goal/MW|0)+.5-e.y)<.78){
    t.wait=G.T+11;t.door=null;return true
  }
  var m=e.march;
  if(!m||m.goal!==goal){
    var path=raidRoute(w,cell,goal);
    if(!path){raidAdvance(r,t,false);return true}
    // Align with a narrow threshold after a shove or a chase.
    if(hyp(e.x-(cell%MW+.5),e.y-((cell/MW|0)+.5))>.18)path.unshift(cell);
    m=e.march={path:path,at:0,stall:0,goal:goal}
  }
  var next=m.path[m.at]||goal,tx=next%MW+.5,ty=(next/MW|0)+.5;
  var dx=tx-e.x,dy=ty-e.y,d=hyp(dx,dy);
  if(d>1.8){e.march=null;return true}
  if(d<.15){m.at++;return true}
  e.tx=tx;e.ty=ty;
  faceTo(e,Math.atan2(dy,dx),dt);
  if(!raidOpen(w,next)){
    if(d<1.4)raidKnock(w,ev,e,t,next);
    else e.march=null;
    return true
  }
  var step=Math.min(d,dt*(2.1+.1*ev.rank));
  e.mvx=dx/d;e.mvy=dy/d;
  if(inCave()){
    // The surface grid is frozen while below ground. Follow the same open
    // tile centres there without ever querying the underground collision map.
    e.x+=step*e.mvx;e.y+=step*e.mvy
  }else{
    var moved=moveC(e,step*e.mvx,step*e.mvy,ET.archer.r);
    m.stall=moved<step*.3?m.stall+dt:0;
    if(m.stall>.72)e.march=null
  }
  return true
}
function raidTick(ev,dt,gm){
  if(!ev.raid)return;
  var r=ev.raid;
  if(!(r.roster>G.T)){
    r.roster=G.T+3;
    var troops=raidSurface().EN.filter(function(e){return e.raid&&!e.dead});
    r.teams.forEach(function(t,i){
      if(!t)return;
      var party=troops.filter(function(e){return e.raid===i+1});
      t.gone=!party.length;
    })
  }
  // When underground only the search advances, not the ordinary surface AI.
  if(inCave()){
    var steps=Math.max(1,Math.ceil(gm/GMS/.15));
    caveTop.EN.forEach(function(e){
      if(!e.raid||e.dead)return;
      stealthForget(e);e.s="go";e.seen=e.aw=e.hear=e.wind=e.grab=0;e.nocking=false;
      for(var i=0;i<steps;i++)raidMarch(e,gm/GMS/steps)
    })
  }
}
function raidEnd(ev){
  if(!ev.raid)return;
  var w=raidSurface(),list=w.EN;
  for(var i=list.length-1;i>=0;i--)if(list[i].raid)list.splice(i,1);
  FX=FX.filter(function(f){return !(f.roman&&f.roman.raid)});
  // Leave previously open doors alone. Never close on an actor or rebuild
  // something the player broke while the patrol was in town.
  ev.raid.opened.forEach(function(k){
    if(w.st[k]!==DOORO&&w.st[k]!==GATEO)return;
    var x=k%MW,y=k/MW|0;
    function near(a){return Math.abs(x+.5-a.x)<.81&&Math.abs(y+.5-a.y)<.81}
    if(!inCave()&&near(P)||list.some(near))return;
    w.st[k]=w.st[k]===DOORO?DOOR:GATE
  });
  if(!inCave()){hordeInvalidate();CTT=VT=0;journeyNav=null}
}
function raidCurrent(ev){
  if(!ev.raid)return;
  var w=raidSurface(),best=Infinity,site;
  var p=inCave()?caveMouth():P;
  ev.raid.teams.forEach(function(t){
    if(!t||t.gone)return;
    var s=t.route[t.at];if(!s)return;
    var d=hyp(s.cell%MW+.5-p.x,(s.cell/MW|0)+.5-p.y);
    if(d<best){best=d;site=s}
  });
  return site
}
function raidPoint(ev){
  var s=raidCurrent(ev);
  return s?{x:s.cell%MW+.5,y:(s.cell/MW|0)+.5}:null
}
function raidStatus(ev){
  var r=ev.raid,s=raidCurrent(ev);
  if(!r)return "수색대 진입 중";
  if(r.teams.every(function(t){return !t||t.gone}))return "수색대가 흩어졌습니다";
  var b=s&&raidSurface().BL[s.building];
  return (b?(BNAME[b.type]||"민가")+" 수색":"거리 순찰")+" · "+(r.checked+r.blocked)+"/"+r.total
}

/* Weather is a temporary layer over the ordinary forecast. Never replace
   G.wx, so a previous shower can still pass while sheltering in the cave. */
var skyList=[
  {id:"sShoal",aid:true,name:"은빛 물고기 떼",hint:"물가에서 맨손으로도 세 번 잡을 수 있어요. 그물로는 한 번에 세 마리씩 잡혀요.",min:2},
  {id:"sBloom",aid:true,name:"무르익은 들판",hint:"과수원과 보리밭에서 하나씩 더 거둬요. 익은 텃밭은 두 개 더 수확해요.",min:2},
  {id:"sRain",name:"쏟아지는 장대비",hint:"바구니와 빗물통이 두 배 빨리 차요. 밖에서는 옷도 빨리 젖으니 망토를 챙기세요.",min:3},
  {id:"sMist",name:"바다 안개",hint:"불을 끄고 몸을 낮추면 적의 눈을 피하기 쉬워요. 등불을 켜면 멀리서도 들켜요.",min:4},
  {id:"sHeat",danger:true,name:"뜨거운 사막 열기",hint:"밖에서 뛰면 갈증이 심해져요. 집 안이나 나무 두 칸 이내로 피하세요.",min:6},
  {id:"sWind",name:"거센 돌풍",hint:"잎이 날리는 쪽으로 걸으면 빨라요. 실외에서 횃불이 두 배 빨리 타요.",min:8},
  {id:"sFrost",late:true,danger:true,name:"서릿발",hint:"밖에서는 체온이 떨어지고 발소리가 커요. 겉옷을 입고 살금살금 걸으세요.",min:10},
  {id:"sDust",danger:true,name:"밀려오는 모래폭풍",hint:"시야가 짧아지고 달릴 때 지구력이 빨리 닳아요. 몸을 낮추면 발소리가 묻혀요.",min:12}
];
var skyKinds={sRain:"rain",sMist:"fog",sDust:"",sHeat:"",sWind:"",sFrost:""};
function skyEvent(){
  var c=G&&G.ev&&G.ev.chronicle,e=c&&c.active;
  return e&&e.start<=G.T&&G.T<e.end?e:null
}
function skyId(){
  var e=!inCave()&&skyEvent();
  return e?e.id:""
}
function skyWeather(){
  var e=skyEvent();
  return e&&skyKinds[e.id]!=null?skyKinds[e.id]:null
}
function skyOutside(){
  var b=BL[bid[I(P.x|0,P.y|0)]];
  return !b||b.burnt
}
function skyShade(){
  if(!skyOutside())return true;
  var x=P.x|0,y=P.y|0;
  for(var a=x-2;a<=x+2;a++)for(var b=y-2;b<=y+2;b++){
    if(!inb(a,b)||(a-x)*(a-x)+(b-y)*(b-y)>4)continue;
    var k=I(a,b),o=OB[oid[k]];
    if(st[k]===TREE||o&&o.t==="ftree")return true
  }
  return false
}
function skyStart(ev,rank){
  if(ev.id==="sShoal")ev.hand=3;
  if(ev.id==="sWind")ev.dir=ev.seed&1?1:-1;
  if(ev.id==="sBloom"){
    // A second picking is possible even if the last crop was picked yesterday.
    var trees=inCave()?caveTop.OB:OB;
    trees.forEach(function(o){if(o.t==="ftree"&&o.rp>G.T)o.rp=G.T})
  }
  CTT=VT=HUDT=0
}
function skyEnd(ev){CTT=VT=HUDT=0}
function skyTick(ev,dt,gm){
  if(inCave())return;
  var rank=ev.rank||0;
  if(ev.id==="sHeat"){
    var shade=skyShade();
    if(!shade){
      var cost=(P.running?.077:.039)*(1+.08*rank)*(P.sleep?.4:1);
      P.thi=Math.max(0,P.thi-gm*cost*(challenge()==="story"?.7:1))
    }
    if(shade&&ev.shade===false&&!P.sleep&&(!ev.nextHint||ev.nextHint<G.T)){
      toast("그늘에 들어서니 열기가 한결 가십니다.");
      ev.nextHint=G.T+35
    }
    ev.shade=shade
  }else if(ev.id==="sDust"&&P.running&&skyOutside()){
    P.sta=Math.max(0,P.sta-dt*(3+.9*rank))
  }
}
function skyStepWind(wx,wy){
  if(skyId()!=="sWind"||!skyOutside()||P.sneak)return 1;
  return 1+skyEvent().dir*(wx-wy)*.105
}
function skyStepNoise(){
  var id=skyId();
  if(id==="loom"&&streetMuffle(P.x,P.y))return .45;
  if((id!=="sDust"&&id!=="sFrost")||!skyOutside())return 1;
  if(id==="sFrost")return P.sneak?1:1.55;
  return P.sneak?.35:.73
}
function skyEnemySight(){
  var id=skyId();
  if(id==="sMist")return P.lampOn&&lightR()?1.46:P.sneak?.65:.9;
  return id==="sDust"&&skyOutside()?.68:1
}
function skyHandFish(k){
  var e=skyEvent();
  return function(){
    if(e!==skyEvent()||!e.hand||inCave())return;
    startAct("얕은 물에서 물고기 잡는 중",2.2,function(){
      if(e!==skyEvent()||!e.hand||inCave()||!lootReach(k%MW+.5,(k/MW|0)+.5,2.2))return;
      e.hand--;give("fish",1);addXP("fora",1);sfx("splash");CTT=0;
      toast("맨손으로 한 마리를 잡았어요. "+(e.hand?"남은 기회 "+e.hand+"회":"이제 그물이 필요해요."),"good")
    },{nz:4})
  }
}
/* Draw in tile space under the player and the buildings. Only already
   visible water throws silver splashes. No new sprites enter the depth sort. */
function skyShoal(){
  if(skyId()!=="sShoal")return;
  var time=stillView&&stillView.matches?.4:TM,px=P.x|0,py=P.y|0,count=0;
  cx.save();
  for(var a=px-9;a<=px+9;a++)for(var b=py-9;b<=py+9;b++){
    var k=I(a,b);if(!inb(a,b)||fl[k]!==WATER||VIS[k]!==VST||hash2(a,b)>.32)continue;
    var p=(time*.55+hash2(b,a))%1,dir=k&1?-1:1;
    var x=sx(a+.5,b+.5),y=sy(a+.5,b+.5);
    cx.strokeStyle="rgba(187,232,236,"+(.8-p*.75)+")";cx.lineWidth=Z;
    cx.beginPath();cx.ellipse(x,y,(3+13*p)*Z,(1+5*p)*Z,0,0,6.29);cx.stroke();
    if(p<.58&&!OPT.low){
      cx.save();cx.translate(x,y);cx.scale(dir*Z,Z);
      cx.translate(p*31-9,-Math.sin(p*5.42)*12);cx.rotate((p-.29)*3.1);
      cx.fillStyle="#46849a";cx.beginPath();cx.moveTo(-1,0);cx.lineTo(-7,-2.8);cx.lineTo(-7,2.8);cx.fill();
      cx.fillStyle="#bbe2e5";cx.beginPath();cx.ellipse(0,0,4.1,1.8,0,0,6.29);cx.fill();
      cx.fillStyle="#233c45";cx.fillRect(1.6,-.63,1,1);cx.restore()
    }
    if(++count>18){cx.restore();return}
  }
  cx.restore()
}
/* A restrained edge tint leaves the central action clear. Particles use
   stable coordinates instead of mutating the world's random sequence. */
var skyPalette={
  sRain:["79,128,164","#bde9f4"],sMist:["180,205,196","#e2ede7"],
  sBloom:["212,171,66","#ffdc83"],sHeat:["236,120,37","#ffc55e"],
  sWind:["148,167,94","#c9af6c"],sFrost:["101,184,238","#e3f6ff"],
  sDust:["202,135,59","#f2c88e"]
};
function skyDraw(){
  var id=skyId(),pal=skyPalette[id];
  if(!pal)return;
  var lit=skyOutside(),dust=id==="sDust",mist=id==="sMist",frost=id==="sFrost",rain=id==="sRain",
      wind=id==="sWind",heat=id==="sHeat",bloom=id==="sBloom",e=skyEvent(),still=stillView&&stillView.matches;
  var time=still?2:TM,alpha=id==="sHeat"&&e.shade?.2:lit?1:.29;
  var n=OPT.low?12:dust?76:rain?58:frost?46:25,dir=wind?e.dir:1;
  cx.save();
  var col=pal[0],radius=Math.max(CW,CH)*.59;
  var tint=cx.createRadialGradient(CW/2,CH/2,0,CW/2,CH/2,radius);
  tint.addColorStop(.08,"rgba("+col+",0)");
  tint.addColorStop(1,"rgba("+col+","+(dust||mist||frost?.45:.22)+")");
  cx.globalAlpha=alpha;cx.fillStyle=tint;cx.fillRect(0,0,CW,CH);
  if(mist&&!OPT.low){
    for(var b=0;b<4;b++){
      var y=CH*(.19+b*.2)+Math.sin(time*.46+b)*24;
      var g=cx.createLinearGradient(0,y-66,0,y+66);
      g.addColorStop(0,"#dfe7e200");g.addColorStop(.5,"#dfe7e217");g.addColorStop(1,"#dfe7e200");
      cx.fillStyle=g;cx.fillRect(0,y-66,CW,132)
    }
  }
  if(lit&&!mist){
    var dx=wind?205:dust?310:rain?-83:heat?5:32,dy=rain?460:heat?-31:frost?42:wind?10:dust?19:14;
    cx.fillStyle=cx.strokeStyle=pal[1];cx.lineWidth=1.15;
    cx.beginPath();
    for(var i=0;i<n;i++){
      var t=time*(.7+.13*(i%6)),x=(hash2(i,83)*(CW+70)+dx*t*dir)%(CW+70),v=(hash2(27,i)*(CH+40)+dy*t)%(CH+40);
      if(x<0)x+=CW+70;if(v<0)v+=CH+40;
      var w=Math.sin(t*2.2+i*7);x-=35;v-=20;
      if(!rain&&!dust)v+=w*11;
      if(dust||rain||wind){
        cx.moveTo(x,v);cx.lineTo(x+(rain?-4:wind?17*dir:24),v+(rain?24:wind?w*2:1.6))
      }
      if(!rain&&!dust){
        cx.globalAlpha=(bloom||frost?.71:.54)+w*.21;
        if(wind||bloom){
          var q=wind?5:3;
          cx.save();cx.translate(x,v);cx.rotate(w*1.4);cx.fillRect(-q*.5,-1,q,1.6+1.5*Math.abs(w));cx.restore()
        }else cx.fillRect(x,v,1.7,1.7)
      }
    }
    if(dust||rain||wind){cx.globalAlpha=wind?.18:.29;cx.stroke()}
  }
  cx.restore()
}

/* Short encounters. Only the current stage and destination are in the save.
   Payment happens when the action finishes. A delivery pays at the far end. */
var errandList=[
  {id:"ebread",min:1,name:"남은 한 바구니",at:"market",art:"bread",hint:"광장에 떡을 굽는 부부가 남아 있어요.",
    story:"“다 팔면 떠나려고 했는데, 날이 저물어도 돌아오지 않는 식구가 있어요. 이 떡을 여관까지 가져다주실래요?”",
    choices:[
      {text:"작은 떡을 얻어 먹기",time:2,goods:[["bread",1]],effect:"rest"},
      {text:"여관까지 배달하기",time:1,to:"inn",goods:[["ration",1],["cheese",2]],xp:"faith",end:"여관 문틈에서 손이 나와 아직 따끈한 바구니를 받아 들었습니다."}]},
  {id:"ecart",min:1,name:"모래에 빠진 수레",at:"west",art:"plank",hint:"서문 밖 바퀴 자국 끝에 멈춘 수레가 있어요.",
    story:"“하나, 둘, 셋 하면 밀어 줘요. 바퀴가 간신히 버티고 있어요. 아니면 짐을 덜고 빈 판자라도 가져가세요.”",
    choices:[
      {text:"짐을 가볍게 덜어 내기",time:2,goods:[["plank",1],["nails",3]]},
      {text:"힘껏 수레 밀기",time:4,noise:16,goods:[["hammer",1],["nails",5]],xp:"carp"}]},
  {id:"elamp",min:1,name:"불씨를 지키는 집",at:"synagogue",art:"lamp",hint:"회당 옆에서 등잔장이가 빈 심지를 다듬고 있어요.",
    story:"“이 불이 꺼지면 늦게 돌아오는 이들이 길을 잃어요. 기름이 있나요? 없다면 이 심지라도 꼬아 줘요.”",
    choices:[
      {text:"심지 꼬기",time:4,goods:[["torch",1]],xp:"carp"},
      {text:"기름을 나누기",cost:["oil",1],time:1,goods:[["lamp",1]],effect:"peace",xp:"faith"}]},
  {id:"enet",min:1,name:"찢어진 그물코",at:"fisher",art:"net",hint:"어부가 그물을 물가에 펼쳐 놓고 손을 흔듭니다.",
    story:"“실이 모자라 오늘은 여기까지예요. 찢어진 데를 기우면, 내 여분의 그물을 드리지요.”",
    choices:[
      {text:"작은 생선 손질하기",time:3,goods:[["fishc",1],["salt",1]]},
      {text:"베를 풀어 그물 깁기",time:3,cost:["cloth",1],goods:[["net",1],["fishs",2]]}]},
  {id:"ejar",min:2,name:"봉인된 물항아리",at:"south",art:"skin",hint:"남문 길가의 물장수가 마지막 식수를 나눠요.",
    story:"“저편 농가에도 목마른 이들이 있어요. 물항아리를 이고 저쪽으로 갈 사람이 있으면 좋겠는데.”",
    choices:[
      {text:"여기서 목 축이기",time:1,effect:"drink",goods:[["bottle",1]]},
      {text:"농가에 물 나르기",time:2,to:"farm",goods:[["purifier",2]],effect:"drink",xp:"faith",end:"한 모금씩 돌려 마시고도 물이 남았습니다. 농부가 주머니 속 정화석을 꺼냅니다."}]},
  {id:"esmith",min:2,name:"식지 않은 모루",at:"smithy",art:"hammer",hint:"대장장이가 불이 꺼지기 전에 쓸 연장을 고쳐 준대요.",
    story:"“남은 숯으로 손에 든 무기를 벼리거나 화살촉을 만들 수 있어요. 망치질은 큰길에서도 들릴 겁니다.”",
    choices:[
      {text:"손에 든 무기 벼리기",time:4,noise:18,effect:"repair",xp:"fight"},
      {text:"남은 화살촉 엮기",time:3,goods:[["arrow",7]],xp:"carp"}]},
  {id:"eledger",min:2,name:"잉크 묻은 손",at:"inn",art:"scroll",hint:"여관 뒤 필경사가 급히 편지를 접고 있어요.",
    story:"“숨어 사는 형제에게 편지를 보내려 해요. 글자만 마저 옮겨 주셔도 좋습니다.”",
    choices:[
      {text:"사본 남기기",time:5,goods:[["scroll",1]],xp:"faith"},
      {text:"회당에 편지 전하기",time:1,to:"synagogue",goods:[["scroll",1],["oil",2]],xp:"faith",effect:"peace",end:"“내 아우의 글씨예요. 살아 있군요!” 편지를 읽던 이가 당신 손을 꼭 붙듭니다."}]},
  {id:"eplot",min:3,name:"비워 둔 이삭",at:"farm",art:"barley",hint:"농가 밭머리에 아직 베지 않은 보리가 남아 있어요.",
    story:"“나그네들 몫으로 남긴 줄이에요. 아이들과 나눠 먹게 껍질을 좀 벗겨 주실래요?”",
    choices:[
      {text:"떨어진 이삭만 줍기",time:1,goods:[["barley",4]]},
      {text:"함께 타작하기",time:5,noise:12,goods:[["flour",3],["lentil",2]],effect:"meal"}]},
  {id:"ehealer",min:3,name:"약초꾼의 손수건",at:"north",art:"balm",hint:"북문 밖 작은 진료소에서 마실 것과 약초를 바꿉니다.",
    story:"“발열 때문에 잠을 이루지 못하는 사람들이 있어요. 우슬초 한 줄기만 있어도 한 번 더 약을 지을 수 있어요.”",
    choices:[
      {text:"그늘에서 꿀차 마시기",time:2,effect:"rest",goods:[["tea",1]]},
      {text:"약초 나누기",time:1,cost:["hyssop",1],goods:[["obandage",2],["balm",1]],xp:"faith"}]},
  {id:"eplanks",min:4,name:"널빤지 한 묶음",at:"carpenter",art:"saw",hint:"목공소에 집을 보강할 널빤지가 남아 있어요.",
    story:"“어젯밤에 무너진 집에서 건져 왔어요. 함께 못을 뽑아 주면 당신 집 창문도 손봐 드리죠.”",
    choices:[
      {text:"자재 받아 가기",time:2,goods:[["plank",2],["nails",4]]},
      {text:"못 뽑기",time:5,noise:15,xp:"carp",effect:"shutters",goods:[["plank",1]]}]},
  {id:"epots",min:5,name:"숯빛 항아리",at:"east",art:"purifier",hint:"동문 밖 옹기장이가 물을 정수할 돌을 챙기는 중이에요.",
    story:"“독이 풀린 우물은 겉만 봐서는 몰라요. 물통을 내밀어 보세요. 돌을 대어 보고, 안 되면 한 통 새로 드리지요.”",
    choices:[
      {text:"탁하거나 독이 든 물 맡기기",time:2,effect:"filter",goods:[["purifier",1]]},
      {text:"항아리 씻기",time:4,goods:[["purifier",1],["skin",1]]}]},
  {id:"ebeacon",min:6,name:"망대의 쇠종",at:"tower",art:"arrow",hint:"망대 아래 파수꾼이 추격대를 유인할 사람을 찾습니다.",
    story:"“저들이 종소리를 따라 여기로 오면 피난민이 성을 빠져나갈 수 있어요. 종을 치거든 뒤도 돌아보지 마세요.”",
    choices:[
      {text:"부러진 화살 모으기",time:2,goods:[["arrow",5]],xp:"fight"},
      {text:"종 울리기",time:1.5,noise:35,goods:[["sling",1],["stone",9]],effect:"alarm",xp:"faith"}]},
  {id:"esalt",min:7,name:"나루의 소금 배",at:"dock",art:"salt",hint:"나룻배 한 척이 소금을 내리고 곧 출항한대요.",
    story:"“생선이 상하기 전에 소금을 쳐야 하는데, 두 손으로는 모자라요. 창고까지 한 자루만 져 줄 수 있겠어요?”",
    choices:[
      {text:"생선 절이기",time:4,goods:[["salt",3],["fishs",1]]},
      {text:"창고에 소금 나르기",time:2,to:"granary",goods:[["salt",4],["ration",2]],end:"소금이 생긴 덕에 남은 생선을 오래 두고 먹을 수 있게 됐습니다."}]},
  {id:"eshears",min:9,name:"양털 한 아름",at:"shep",art:"cloak",hint:"목자의 오두막에서 겨울옷을 짓고 있어요.",
    story:"“오래 걷느라 어깨가 다 젖었군요. 감람유가 있으면 비를 막을 옷을 지어 드릴 텐데.”",
    choices:[
      {text:"양털 고르기",time:3,goods:[["cloth",4],["milk",1]]},
      {text:"기름 먹인 겉옷 짓기",time:4,cost:["oil",1],goods:[["cloak",1],["cloth",2]],xp:"carp"}]},
  {id:"ecave",min:11,name:"돌 틈의 등잔",at:"stairs",art:"oil",hint:"동굴 계단을 지키던 이의 등불이 꺼져 갑니다.",
    story:"“몇 밤째 저 아래에서 오는 발소리만 듣고 있어요. 다 같이 불을 켜면 저들이 길을 찾을 텐데.”",
    choices:[
      {text:"잠시 함께 기도하기",time:3,goods:[["torch",1]],effect:"peace",xp:"faith"},
      {text:"등잔 기름 내어 주기",time:1,cost:["oil",1],goods:[["purifier",2],["tea",2]],xp:"faith"}]},
  {id:"efever",min:13,name:"여관의 빈 침상",at:"inn",art:"bandage",hint:"여관에서 앓던 이들이 밤새 자리를 옮겼어요.",
    story:"“병자들은 목공소 마당으로 떠났어요. 누구든 거기로 간다면 이 약꾸러미를 전해 주세요.”",
    choices:[
      {text:"침구를 빨아 널기",time:5,goods:[["bandage",3],["hyssop",1]]},
      {text:"약꾸러미 전하기",time:1,to:"carpenter",goods:[["balm",1],["tea",3]],effect:"rest",xp:"faith",end:"“약이 왔어요!” 기둥에 몸을 기댄 환자들이 하나둘 고개를 듭니다."}]},
  {id:"ecellar",min:16,name:"금 간 저장고",at:"granary",art:"flour",hint:"곡식 창고 벽에 금이 가고 자루가 쏟아졌어요.",
    story:"“기둥이 위험해요. 우선 앞에 있는 것만 챙기시든지, 판자가 있으면 함께 버팀목을 세워 주세요.”",
    choices:[
      {text:"비상식량 꺼내기",time:2,goods:[["ration",1]]},
      {text:"벽 받치기",time:4,cost:["plank",1],noise:14,goods:[["flour",4],["barley",4],["smoked",2]],xp:"carp"}]},
  {id:"emessenger",min:19,name:"나루로 가는 전령",at:"west",art:"scroll",hint:"서문 밖 전령이 먼 곳의 모임에 전할 소식을 묻습니다.",
    story:"“바다 건너에 있는 이들이 우리 소식을 기다려요. 나루까지 편지를 부탁해도 될까요? 여기서 답장을 써 주셔도 좋습니다.”",
    choices:[
      {text:"안부 편지 쓰기",time:4,goods:[["scroll",1],["raisins",2]],xp:"faith"},
      {text:"선원에게 편지 맡기기",time:1,to:"dock",goods:[["shoes",1],["ration",2]],xp:"faith",end:"선원이 가슴에 편지를 품습니다. “이 배가 닿는 곳마다 여러분의 소식을 전하겠습니다.”"}]},
  {id:"eforge",min:23,name:"부러진 빗장",at:"smithy",art:"shield",hint:"대장간에 마지막 쇠붙이를 녹일 불이 피었어요.",
    story:"“다음 수색까지 남은 시간이 많지 않아요. 집을 지킬 못부터 만들까요? 아니면 길에 들고 갈 방패가 필요합니까?”",
    choices:[
      {text:"못 벼리기",time:3,noise:13,goods:[["nails",8],["hammer",1]],effect:"shutters",xp:"carp"},
      {text:"방패 만들기",time:5,noise:20,cost:["plank",1],goods:[["shield",1]],xp:"fight"}]},
  {id:"efeast",min:28,name:"한 자리를 더",at:"synagogue",art:"ration",hint:"회당 마당에 긴 식탁을 펴 놓고 지나가는 이를 부릅니다.",
    story:"“이 빈자리가 누구 몫인지 아세요? 바로 당신 몫입니다. 식탁을 접기 전에 저 문밖에 있는 이들에게도 한 끼 전하고 싶어요.”",
    choices:[
      {text:"둘러앉아 먹기",time:4,goods:[["bread",1]],effect:"meal",xp:"faith"},
      {text:"북문에 도시락 나누기",time:2,to:"north",goods:[["ration",3],["obandage",2]],effect:"peace",xp:"faith",end:"모두에게 한 조각씩 돌아갔습니다. 여럿이 함께 앉으니 따뜻한 식탁이 됩니다."}]}
];
var errandPlaces={market:[49,46,"광장"],north:[46,16,"북문 밖"],west:[15,48,"서문 밖"],south:[49,81,"남문 밖"],east:[81,48,"동문 밖"]};
function errandDef(ev){return ev&&errandList.find(function(o){return o.id===ev.id})}
function errandCurrent(){
  var ev=G&&G.ev.chronicle&&G.ev.chronicle.errand;
  return ev&&!ev.done&&!inCave()&&ev.point&&G.T>=ev.start&&G.T<ev.end?ev:null
}
function errandPoint(ev){
  return ev&&!ev.done&&!inCave()?ev.point||null:null
}
function errandStatus(ev){
  if(!ev||ev.done)return "";
  var task=errandDef(ev);
  if(!task)return "";
  return ev.stage?ev.point.at+"에 전달하기":ev.point?ev.point.at+" · "+task.hint:task.hint
}
function errandFind(ev,place){
  // The visitor stands outside. Keep doors, the cave landing, crops and other
  // interactables clear. Seeded candidates on streets use the normal pathfinder.
  var rng=mulberry(ev.seed^(ev.stage?0x17418:0x58a28)),a=errandPlaces[place];
  if(!a){
    var b=BL.filter(function(b){return b.type===place});
    if(b.length){
      var lot=b[Math.floor(rng()*b.length)];
      a=[(lot.x0+lot.x1)>>1,(lot.y0+lot.y1)>>1,BNAME[place]+" 앞"]
    }else if(place==="dock"){
      var dock=harbourSpot();a=[(dock.x|0)-4,45,"나루터"]
    }else if(place==="stairs"){
      var stair=caveMouth();a=[stair.x|0,stair.y|0,"동굴 입구"]
    }else a=errandPlaces.market
  }
  var candidates=[],from=countryCell(P);
  for(var y=a[1]-9;y<=a[1]+9;y++)for(var x=a[0]-9;x<=a[0]+9;x++){
    if(!districtFree(x,y))continue;
    var k=I(x,y);
    if(districtReserved(k)||growReserved(k)||codexReserved(k)||settlersReserved(k))continue;
    if(districtSprites.some(function(s){return s.k===k}))continue;
    var cost=hyp(x-a[0],y-a[1])+rng()*2,free=0,door=false;
    for(var i=0;i<4;i++){
      var v=I(x+D8[i][0],y+D8[i][1]);
      if(!solid(v))free++;
      if(isDoorish(st[v]))door=true
    }
    if(free<2||door)continue;
    if(ev.point&&hyp(ev.point.x-x-.5,ev.point.y-y-.5)<6)continue;
    candidates.push({x:x+.5,y:y+.5,at:a[2],score:cost+4-free})
  }
  candidates.sort(function(a,b){return a.score-b.score});
  for(var j=0;j<Math.min(6,candidates.length);j++){
    var spot=candidates[j];
    if(journeyRoute(from,countryCell(spot),false)){
      delete spot.score;return spot
    }
  }
  // Even when the player has sealed every exit with a barricade, visitors
  // should wait for them in an open street, never inside their barricades.
  for(var j=0;j<Math.min(6,candidates.length);j++){
    var spot=candidates[j];
    if(journeyRoute(I(47,47),countryCell(spot),true)){
      delete spot.score;return spot
    }
  }
  return null
}
function errandStart(ev,rank){
  var task=errandDef(ev);
  if(!task||ev.done||ev.point||inCave())return;
  ev.point=errandFind(ev,task.at);
  if(!ev.point)ev.done=ev.skipped=true;
  CTT=0
}
function errandTick(ev,dt,gm){
  if(!ev||ev.done||inCave())return;
  if(!ev.point)errandStart(ev);
  if(!ev.point||ev.met)return;
  if(hyp(P.x-ev.point.x,P.y-ev.point.y)<6&&VIS[countryCell(ev.point)]===VST){
    ev.met=true;sfxAt("tock",ev.point.x,ev.point.y,.8);
    toast(errandDef(ev).name+" · "+(ev.stage?"짐을 건네세요":"가까이 가서 말을 걸어 보세요."),"good")
  }
}
function errandEnd(ev){
  if(!ev||!ev.point)return;
  var state=inCave()?caveTop:G.ev;
  if(state.pin&&state.pin.x===ev.point.x&&state.pin.y===ev.point.y){
    delete state.pin;journeyNav=null
  }
  if(P&&P.act&&P.act.errand===ev)cancelAct("방문자가 길을 떠났어요.");
  CTT=HUDT=0
}
function errandContext(C){
  var ev=errandCurrent();
  if(!ev||P.sleep||P.act||G.over||!districtNear(ev.point))return;
  C.push({sc:-1.88,a:[{cell:countryCell(ev.point),lb:ev.stage?"짐 건네기":errandDef(ev).name+" · 대화",ic:"✦",fn:errandTalk}]})
}
function errandTap(x,y){
  var ev=errandCurrent();
  if(!ev||P.act||P.sleep||VIS[countryCell(ev.point)]!==VST)return false;
  var p=ev.point;
  if(Math.abs(x-sx(p.x,p.y))>Math.max(13,12*Z)||Math.abs(y-sy(p.x,p.y)+20*Z)>Math.max(18,24*Z))return false;
  if(districtNear(p))errandTalk();else walkTo(p.x,p.y);
  return true
}
var errandEffects={drink:"갈증 해소",peace:"두려움 −35",rest:"기력 +25",meal:"포만감 +45",
  repair:"주 무기 내구도 회복",shutters:"집 문 수리와 창문 보강",filter:"한 통 정수",alarm:"9초간 무리 유인"};
function errandReward(c){
  return [c.goods?districtGoods(c.goods):"",errandEffects[c.effect]].filter(Boolean).join(" · ")
}
function errandBlocked(c){
  if(c.cost&&have(c.cost[0])<c.cost[1])return IT[c.cost[0]].n+" 부족";
  if(c.effect==="repair"){
    var it=P.eq.main;
    if(!it||!IT[it.id].dur||it.c>=IT[it.id].dur)return "닳은 무기 장착 필요"
  }
  if(c.effect==="filter"&&!filterTarget())return "정수할 물 필요";
  return ""
}
function errandBenefit(c,p){
  switch(c.effect){
    case"drink":P.thi=100;break;
    case"meal":P.hun=Math.min(100,P.hun+45);break;
    case"rest":P.ene=Math.min(100,P.ene+25);break;
    case"peace":P.fear=Math.max(0,P.fear-35);break;
    case"repair":P.eq.main.c=IT[P.eq.main.id].dur;break;
    case"filter":delete filterTarget().bad;break;
    case"shutters":journeyRepair({b:G.home,load:1});hordeInvalidate();break;
    case"alarm":G.alarm={x:p.x,y:p.y,t:9,nt:0};break
  }
  if(c.goods)trailGift(c.goods);
  addXP(c.xp||"fora",c.to?9:4);WCACHE=invW()
}
function errandTalk(){
  var ev=errandCurrent(),task=errandDef(ev);
  if(!task||P.sleep||G.over||P.act||P.grabT>0||!districtNear(ev.point))return;
  var remain=Math.ceil(ev.end-G.T);
  var head='<div class="err-heading">'+invArtBox(task.art)+'<div><small>'+ev.point.at+'　·　'+(remain>=60?Math.floor(remain/60)+'시간 ':'')+remain%60+'분 남음</small><h3>'+task.name+'</h3></div></div>';
  var choices=task.choices.map(function(c,i){
    if(ev.stage&&i!==ev.choice)return "";
    var lock=errandBlocked(c);
    var desc=ev.stage?"1초":[c.time+"초",c.cost?districtGoods([c.cost])+" 사용":"",c.noise?"소음 "+c.noise+"m":"",c.to?"전달 후 보상":""].filter(Boolean).join(" · ");
    return '<button data-a="errandPick" data-i="'+i+'" '+(lock?"disabled":"")+'><b>'+(ev.stage?"짐 건네기":c.text)+'</b><small>'+desc+'</small><span>'+errandReward(c)+'</span>'+(lock?'<em>'+lock+'</em>':'')+'</button>'
  }).join("");
  var story=ev.stage?"“기다리고 있었어요. 긴 길을 오시느라 고생 많으셨어요.”":task.story;
  walkTarget=null;sfx("page",.55);
  layer("errand",'<div class="vcard svscroll err-card">'+head+'<p>'+story+'</p><div class="err-choices">'+choices+'</div><div class="err-footer"><span>기한 안에 한 가지를 마칠 수 있어요.</span><button class="bt" data-a="close">나중에</button></div></div>')
}
function errandChoose(i){
  var ev=errandCurrent(),task=errandDef(ev);
  if(!task||PANEL!=="errand"||P.sleep||P.act||P.grabT>0||G.over||!districtNear(ev.point))return;
  var c=task.choices[i];
  if(!c||ev.stage&&ev.choice!==i||errandBlocked(c))return;
  var delivering=!!ev.stage;
  closePanel();walkTarget=null;
  startAct(delivering?"짐 건네기":c.text,delivering?1:c.time,function(){
    if(ev!==errandCurrent()||!districtNear(ev.point)||!!ev.stage!==delivering)return;
    var lock=errandBlocked(c);
    if(lock)return toast(lock,"bad");
    if(c.to&&!delivering){
      var dest=errandFind(ev,c.to);
      if(!dest)return toast("전달할 길이 막혔어요. 다른 일을 골라 주세요.");
      ev.stage=1;ev.choice=i;ev.point=dest;ev.met=false;
      if(!G.ev.pin||G.ev.pin.newsKey==="errand"&&G.ev.pin.news===ev.start||G.ev.pin.label===task.name){
        trailHere({x:dest.x,y:dest.y,n:task.name});G.ev.pin.news=ev.start;G.ev.pin.newsKey="errand"
      }
      sfx("rustle");toast(dest.at+"에 전달하세요. 지도에서 길을 찾을 수 있어요.");
      chronicleNote(task.name+" · "+dest.at+"까지 짐을 맡았다.")
    }else{
      if(c.cost)useUp(c.cost[0],c.cost[1]);
      ev.done=true;errandBenefit(c,ev.point);errandEnd(ev);
      sfx("pick");toast(errandReward(c),"good");
      if(c.end)toast(c.end);
      chronicleNote(task.name+" · "+(c.end||c.text+" 완료"))
    }
    CTT=HUDT=0;saveGame()
  },{snd:delivering||!c.noise?"rustle":c.effect==="alarm"?"bell":"nail",si:.9,nz:delivering?0:c.noise||0,errand:ev})
}
function errandCollect(dl){
  var ev=errandCurrent();
  if(!ev||VIS[countryCell(ev.point)]!==VST)return;
  dl.push(ev.point.x+ev.point.y-.03,14,0)
}
function errandDraw(){
  var ev=errandCurrent();if(!ev)return;
  var p=ev.point,x=sx(p.x,p.y),y=sy(p.x,p.y),d=hyp(P.x-p.x,P.y-p.y),task=errandDef(ev);
  var gold=ev.stage?"#bfe5d5":"#ffe2a1";
  var tint=["rgba(123,166,184,.23)","rgba(176,79,48,.19)","rgba(94,168,127,.19)"][(ev.seed>>>0)%3];
  cx.save();cx.translate(x,y);
  if(d<.65)cx.globalAlpha=.44;
  cx.save();cx.scale(Z,Z);
  cx.fillStyle="#17141075";cx.beginPath();cx.ellipse(-3,1,17,6,-.1,0,Math.PI*2);cx.fill();
  // A forked pennant, stitched leather satchel and visitor facing the player.
  var wave=OPT.low?0:1.35*Math.sin(TM*3+p.x);
  cx.lineWidth=1.6;cx.strokeStyle="#67472f";cx.beginPath();cx.moveTo(-11,1);cx.lineTo(-11,-42);cx.stroke();
  cx.lineWidth=.78;cx.strokeStyle="#ac8561";cx.stroke();
  cx.fillStyle=ev.stage?"#26726f":"#ad582e";
  cx.beginPath();cx.moveTo(-11,-41);cx.quadraticCurveTo(-17,-38+wave,-25,-40+wave);
  cx.lineTo(-21,-35+wave);cx.lineTo(-25,-30+wave);cx.quadraticCurveTo(-16,-29+wave,-11,-32);cx.closePath();cx.fill();
  cx.lineWidth=.65;cx.strokeStyle=gold;cx.stroke();
  cx.fillStyle=gold;cx.beginPath();cx.moveTo(-17,-39+wave*.5);cx.lineTo(-14.5,-36+wave*.5);cx.lineTo(-17,-33+wave*.5);cx.lineTo(-19.5,-36+wave*.5);cx.fill();
  cx.fillStyle="#62371f";cx.fillRect(-17,-7,12,9);cx.fillStyle="#be8855";cx.fillRect(-17,-7,12,4);
  cx.fillStyle=gold;cx.fillRect(-12,-5,2,4);
  cx.restore();
  cx.save();cx.scale(22*Z,20.5*Z);
  actorShadow(false,false);actorSprite("town",actorFacing(Math.atan2(P.y-p.y,P.x-p.x)),0,tint);
  cx.restore();
  if(d>.65)halo(d<5?task.name:"◆",x,y-(43+wave)*Z,gold,11);
  cx.restore()
}

/* The player can open the notice by the clock without losing a map marker.
   Destinations are always optional. Never replace an active escort route. */
function newsIcon(kind){
  var path={
    raid:"M12 2v20M4 5h16M6 5v11l6 3 6-3V5M9 9l3 4 3-4M8 3h8",
    letter:"M3 5h18v14H3zM3 6l9 7 9-7M3 18l6-7m6 0 6 7",
    city:"M2 20h20M4 20V9H2L12 3l10 6h-2v11M3 9h18M8 12v5m4-5v5m4-5v5M6 18h12",
    sun:"M2 18h20M6 15a6 6 0 0 1 12 0M12 2v3M3 6l2 2m16-2-2 2M1 13h2m18 0h2M6 21h12",
    cave:"M2 20l2-9 5-7 8 2 4 8 1 6H2ZM7 20l2-8 4-2 3 4 1 6M10 17h5m-4-3h3"
  }[kind];
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
}
function newsTitle(e){
  return e.id==="search"&&inCave()?"동굴 피신":chronicleDef(e.id).name
}
function newsHud(){
  var c=chronicleReady(),b=$s("svnews");if(!b)return;
  b.hidden=!c;
  if(!c)return;
  var p=chronicleHour(day()),main=c.active,side=c.errand,next=p&&p.active;
  var raid=main&&main.id==="search",warning=next&&next.start>G.T&&c.alert===next.start;
  var e=warning?next:raid?main:side&&!side.done&&(!main||!chronicleDef(main.id).danger)?side:main;
  var hot=raid||warning&&next.id==="search";
  var icon=hot?(inCave()?"cave":"raid"):e===side&&side?"letter":e?"sun":"city";
  var name=e?newsTitle(e):"성읍 소식";
  var sub=e?warning?chapterAt(e.start)+" 예고":chapterAt(e.end)+"까지":day()<=40?"오늘의 일정":"기록";
  if(raid)sub=chapterAt(e.end)+" 철수";
  b.classList.toggle("urgent",!!hot);
  setHtml("svnews",newsIcon(icon)+"<b>"+escH(name)+'</b><small>'+sub+'</small><i>›</i>')
}
function newsMap(){
  var c=chronicleReady();if(!c)return "";
  var alert=chronicleIs("search");
  return '<button class="news-map" data-a="chronicle">'+newsIcon(alert?"raid":"city")+
    '<span>'+(alert?(inCave()?"피신 중":raidStatus(c.active)):c.errand&&!c.errand.done?chronicleDef(c.errand.id).name:"성읍 소식")+'</span><b>›</b></button>'
}
function newsMarkers(X,Y,note,diamond){
  if(inCave())return;
  var c=G.ev.chronicle;if(!c)return;
  var e=c.active,job=errandPoint(c.errand);
  if(e&&e.id==="search"&&e.raid){
    e.raid.teams.forEach(function(unit){
      if(!unit)return;
      var target=unit.route[unit.at];if(!target)return;
      var k=target.cell;diamond(X(k%MW+.5,(k/MW|0)+.5),Y(k%MW+.5,(k/MW|0)+.5),4,"#ef7052")
    })
  }
  if(e&&e.id==="toll")[e.side,e.second].forEach(function(s){
    var g=townGate(s);note(g.x,g.y,sentryGates[s]+" 검문","#ff906e",0,-9)
  });
  if(job&&(!G.ev.pin||G.ev.pin.newsKey!=="errand"||G.ev.pin.news!==c.errand.start)){
    diamond(X(job.x,job.y),Y(job.x,job.y),4,"#b6d6a3")
  }
}
function searchBadge(e){
  // Draw only for visible, standing soldiers. The fluttering split pennant
  // is deliberately above the archer's helmet and below the impact numbers.
  var sway=.022*Math.sin(TM*4+e.id);
  cx.save();cx.translate(0,-2.05+sway);cx.lineWidth=.047;cx.strokeStyle="#2c1712";
  cx.fillStyle=e.raid?"#b9412c":"#9b6b31";
  cx.beginPath();cx.moveTo(-.175,-.17);cx.lineTo(.175,-.17);cx.lineTo(.158,.09);cx.lineTo(0,.19);cx.lineTo(-.158,.09);cx.closePath();cx.fill();cx.stroke();
  cx.strokeStyle="#ffdb90";cx.lineWidth=.035;cx.beginPath();
  cx.moveTo(-.18,-.15);cx.lineTo(.18,-.15);cx.moveTo(-.08,-.03);cx.lineTo(0,.059);cx.lineTo(.08,-.03);cx.stroke();cx.restore()
}
function newsPin(k){
  var c=chronicleReady();if(!c)return;
  var e=k==="errand"?c.errand:c.active,p,label;
  if(k==="cave"){p=caveStairs();label=inCave()?"지상 계단":"북문 피신로"}
  else if(e&&!inCave()){
    p=k==="errand"?errandPoint(e):e.point;label=chronicleDef(e.id).name
  }
  if(!p)return;
  if(!journeyRoute(countryCell(P),countryCell(p),true))return toast("길이 막혀 있습니다. 입구를 확인하세요.","bad");
  G.ev.pin={x:p.x,y:p.y,label:label};
  if(k!=="cave"){G.ev.pin.news=e.start;G.ev.pin.newsKey=k==="main"?"active":"errand"}
  journeyNav=null;OPT.path=1;HUDT=0;openMap()
}
function newsRoute(key,label){
  return '<button class="dispatch-go" data-a="newsPin" data-k="'+key+'">'+label+'　↗</button>'
}
function dispatchStory(e,active,side){
  if(!e)return '<section class="dispatch-story quiet"><h3>조용한 골목</h3><p>오늘은 이웃의 부탁이 없습니다. 먹을 것과 불씨를 챙기세요.</p></section>';
  var a=chronicleDef(e.id),raid=e.id==="search",future=e.start>G.T,late=G.T>=e.end;
  var current=active&&active.start===e.start&&!active.done;
  var status=current?"진행 중":future?"예정":side&&(!late||G.ev.chronicle.completed===e.start)?"완료":"종료";
  var icon=side?"letter":raid||a.danger?"raid":skyList.includes(a)?"sun":"city";
  var text=current&&side?errandStatus(active):a.hint;
  var small="",cta="";
  if(raid&&!late){
    small=current?raidStatus(active):"다섯 시간 전 나팔이 울립니다.";
    if(inCave()){
      text="수색대는 지하로 따라오지 않아요. "+chapterAt(e.end)+"에 철수할 때까지 지하의 악귀를 경계하세요.";
      if(current)cta='<button class="dispatch-go" data-a="hideout">동굴에서 4배속 대기</button>'
    }else cta=newsRoute("cave","동굴 피신로 표시")
  }else if(current&&!side){
    small=townQuiet(active);
    if(a.scene&&active.point&&!active.collected&&!inCave())cta=newsRoute("main","현장 위치 표시");
    else if(active.room&&!active.collected&&!inCave())cta=newsRoute("main",BNAME[active.room]+" 길 찾기")
  }else if(current&&side){
    if(!inCave())cta=newsRoute("errand",active.stage?"전달할 곳 표시":"이웃 위치 표시");
    else cta=newsRoute("cave","지상 계단 표시")
  }
  if(!current&&!future&&side)text=status==="완료"?"오늘 이웃의 부탁을 마쳤습니다.":"떠난 이웃의 사연은 기록에 남습니다.";
  return '<section class="dispatch-story '+(raid||a.danger?"rust":side||a.aid?"olive":"")+'"><div class="dispatch-kind">'+newsIcon(icon)+
    (side?"이웃의 부탁":raid?"수색 경보":a.danger?"주의":a.aid?"기회":"오늘의 변화")+'<time>'+chapterAt(e.start)+" – "+chapterAt(e.end)+'</time></div>'+
    '<h3>'+a.name+'<small>'+status+'</small></h3><p>'+escH(text)+'</p>'+(small?'<strong>'+escH(small)+'</strong>':"")+cta+'</section>'
}
function openChronicle(log){
  var c=chronicleReady();if(!c||G.over||P.sleep)return;
  var d=day(),phase=chronicleRank(d),p=chronicleHour(d),tomorrow=chronicleHour(d+1);
  var head='<div class="dispatch-title"><b>'+d+'일째　'+chapterAt(G.T)+'</b><span>'+chroniclePhases[phase]+'</span><i aria-label="위험 단계 '+(phase+1)+'">'+
    [0,1,2,3,4].map(function(j){return '<u class="'+(j<=phase?"lvl":"")+'"></u>'}).join("")+'</i></div>';
  var center='';
  if(log){
    center='<div class="dispatch-history svscroll">'+(c.history.slice().reverse().map(function(line){
      return '<p><time>'+(Math.floor(line[0]/DAYMIN)+1)+'일　'+chapterAt(line[0])+'</time><span>'+escH(line[1])+'</span></p>'
    }).join("")||'<p>새 소식을 들으면 이곳에 기록합니다.</p>')+'</div>'
  }else if(p){
    center='<div class="dispatch-grid">'+dispatchStory(p.active,c.active,false)+dispatchStory(p.errand,c.errand,true)+'</div>'
  }else center='<div class="dispatch-story">마지막 아침이 밝아옵니다. 오전 8시까지 살아남으세요.</div>';
  var foot=log?"이웃을 도운 날 "+c.helped+"일　·　동굴 피신 "+c.escaped+"회"+(c.concealed?" · 실내 은신 "+c.concealed+"회":""):tomorrow?"내일 "+chapterAt(tomorrow.active.start)+"　"+chronicleDef(tomorrow.active.id).name:"마지막 아침을 기다립니다.";
  if(!log)center=roadNews()+center;
  var label=log?"오늘 소식":"지난 기록";
  layer("chronicle",'<div class="win C dispatch"><div class="wh"><b>성읍 소식</b>'+head+'<button class="x" data-a="close" aria-label="닫기">'+ico("close")+'</button></div>'+
    '<div class="dispatch-body svscroll">'+center+'</div><div class="dispatch-tail"><span>'+foot+'</span><button data-a="'+(log?"chronicle":"newsLog")+'">'+label+'</button><button data-a="map">지도</button></div></div>')
}


/* One search per object. Only the contents and o.srch belong in a save.
   Use current object identity to prevent taking from a replaced box, another
   floor, or stale buttons left over from a previous player. */
var goods=null,goodsHeld=null;
function offerGoods(o,A){
  if(!o.inv||!lootReach(o.x+.5,o.y+.5,1.75))return;
  if(!o.inv.length){o.srch=1;return}
  var name=o.t==="stash"?"감추인 보화":panName(o);
  A.push({lb:(o.srch?"꺼내기 · ":P.sneak?"조용히 수색 · ":"수색 · ")+name,box:o,ic:OT[o.t].ic,fn:lootF(o)})
}
function goodsEmpty(q){
  return !!(q.o&&q.o.inv&&!q.o.inv.length&&q.o.t!=="oven"&&!q.o.fort&&q.o.t!=="press")
}
function goodsTarget(q){
  return q.known&&q.o&&q.o.inv&&q.o.inv.length&&q.o.t!=="oven"&&q.o.t!=="press"&&(q.o.t!=="stash"||q.o.dug)
}
function goodsLabel(q){
  if(!q.known)return q.name;
  var o=q.o;
  if(o&&o.inv&&(o.t!=="stash"||o.dug)){
    if(!o.inv.length)return o.refuge?refugeName(o)+" · 가방에서 보관":q.name+" · 비었음";
    if(o.srch)return panName(o)+" · "+o.inv.length+"종";
    return q.name+" · 미수색"
  }
  return q.name
}
function goodsReveal(o){
  if(o.srch||!o.inv||!o.inv.length)return "";
  o.srch=1;G.stats.loot++;
  // Surface notes use surface building indices. Never look them up in the cave.
  if(inCave())return "";
  discoverySearch(o);
  return keepsakeFind(o)||""
}
function goodsItems(o){
  return o==="floor"?floorItems().map(function(g){return g.it}):o.inv
}
function goodsLive(){
  if(!goods||PANEL||P.sleep||G.over||goods.owner!==P||goods.map!==OB)return false;
  var o=goods.source;
  if(o==="floor")return floorItems().length>0;
  return o.srch&&o.inv.length>0&&OB[oid[I(o.x,o.y)]]===o&&lootReach(o.x+.5,o.y+.5,1.75)
}
function goodsClear(){
  goodsHeld=null;
  if(!goods)return;
  goods=null;CTT=HUDT=0;
  var bar=$s("svfind");
  if(bar){bar.hidden=true;bar.replaceChildren();bar.parentNode.classList.remove("browsing")}
}
function goodsPress(action,pointer){
  if(!action.box||!action.box.inv.length||PANEL||P.sleep||G.over||P.act)return;
  goodsClear();hand.eAt=0;walkTarget=null;
  goodsHeld=pointer;
  action.fn();
  if(!P.act&&!goods)goodsHeld=null
}
function goodsShow(o,note){
  if(PANEL||P.sleep||G.over||!goodsItems(o).length)return;
  goods={owner:P,map:OB,source:o,note:note||"",heldUntil:performance.now()+(o!=="floor"&&goodsHeld!==null?375:0)};
  if(!goodsLive())return goodsClear();
  waitSpeed=1;HUDT=CTT=0;
  goodsHud()
}
function goodsTake(it,one){
  if(!goodsLive())return goodsClear();
  if(P.act)return;
  var o=goods.source,items=goodsItems(o);
  goodsHeld=null;
  if(it&&items.indexOf(it)<0)return goodsRefresh();
  var selection=it?[it]:items;
  if(!lootPlan(selection,one&&!!it).n)return;
  lootMove(o,selection,one&&!!it,false);
  if(goods&&P.act){goods.job=P.act;P.act.goodsJob=true;goodsRefresh()}
}
function goodsRefresh(){
  if(!goodsLive())return goodsClear();
  goods.key=null;HUDT=CTT=0;goodsHud()
}
function goodsWarn(it){return spoiled(it)||it.bad&&it.c>0||IT[it.id].raw}
function goodsTick(){
  if(!goods){
    if(!P.act)goodsHeld=null;
    return
  }
  if(!goodsLive()||P.hurtT>0||P.grabT>0||P.swing>0||P.shoveT>0||fightFocused()||hordeAiming()||
    walkTarget||IN.kx||IN.ky||hyp(IN.jx,IN.jy)>.16||P.act&&goods.job!==P.act)return goodsClear();
  if(goods.job&&!P.act){goods.job=null;goodsRefresh()}
  if(goods&&goodsHeld!==null&&performance.now()>=goods.heldUntil){
    goodsHeld=null;
    var items=goodsItems(goods.source),plan=lootPlan(items,false);
    if(!items.some(goodsWarn)&&!plan.left&&invW()+plan.w<=capW()+.0001)goodsTake()
  }
}
function goodsHud(){
  if(!goods)return;
  if(!goodsLive())return goodsClear();
  var bar=$s("svfind");if(!bar)return;
  var o=goods.source,items=goodsItems(o),busy=!!P.act;
  var weight=invW(),limit=capW(),plan=lootPlan(items,false);
  var touch=ROOT.classList.contains("touch"),tight=CW<=930||CH<=460;
  var space=touch?Math.min(760,CW-(CW<=630?226:tight?251:278)):Math.min(790,CW*.65);
  var unit=tight?58:94,room=space-(touch?95:120);
  var size=Math.max(1,Math.floor((room-(items.length*unit>room?39:0))/unit));
  var pages=Math.ceil(items.length/size);
  goods.pages=pages;goods.page=Math.min(pages-1,goods.page||0);
  var from=goods.page*size,part=items.slice(from,from+size);
  var key=[busy,weight,limit,size,goods.page].concat(items.map(function(it){return [it.id,it.n,it.c,it.sp,it.b,!!goodsWarn(it)].join("/")})).join(";");
  if(goods.key===key&&goods.refs&&items.every(function(it,i){return goods.refs[i]===it}))return;
  goods.key=key;goods.refs=items.slice();
  var name=o==="floor"?"바닥":panName(o),heavy=plan.w+weight>limit+.001;
  var label=busy?"챙기는 중":!plan.n?"가방 정리":plan.left?plan.n+"개만":"모두 챙기기";
  var row=part.map(function(it,i){
    var n=it.n||1,fit=lootPlan([it],false).n,kind=goodsWarn(it);
    var text=(it.bad&&it.c>0?"오염된 ":IT[it.id].raw?"날것 · ":"")+itName(it);
    var full=text+(n>1?" ×"+n:"")+" · 무게 "+Math.round(itW(it)*100)/100;
    return '<button data-a="goodsTake" data-i="'+i+'" class="found-item'+(kind?' unsafe':'')+'" title="'+escH(full+(n>1?" · Shift 클릭 한 개":""))+'" aria-label="'+escH(full)+' 챙기기"'+(!fit||busy?' disabled':'')+'>'+
      '<i>'+itemArt(it.id)+'</i><span>'+escH(text)+'</span>'+(n>1?'<b>×'+n+'</b>':'')+'</button>'
  }).join("");
  var more=pages>1?'<button class="found-page" data-a="goodsNext" aria-label="다음 물건 보기">'+(goods.page+1)+'/'+pages+' <b>›</b></button>':"";
  bar.hidden=false;bar.parentNode.classList.add("browsing");
  bar.innerHTML='<div class="found-line"><strong>'+escH(name)+'</strong><span>'+escH(goods.note?(CW<=690?"편지 · 지도에 기록":goods.note):"")+'</span>'+
    '<button data-a="bag" class="found-load" title="가방 열기"'+(busy?' disabled':'')+'>'+sigil("pack")+weight+' / '+limit+' <kbd>I</kbd></button>'+
    '<button data-a="goodsHide" aria-label="물건 보기 닫기">'+ico("close")+'</button></div>'+
    '<div class="found-row"><div class="found-items svscroll">'+row+'</div>'+more+
    '<button class="found-take'+(heavy?' heavy':'')+'" data-a="'+(!plan.n?'bag':'goodsTake')+'"'+(busy?' disabled':'')+'>'+
    (heavy&&!busy?'<small>과적 예상</small>':'')+'<span>'+label+(plan.n&&!busy?' <kbd>E</kbd>':'')+'</span></button></div>';
  var sc=bar.querySelector(".found-items");
  for(var i=0;i<part.length;i++)sc.children[i].goodsItem=part[i];
  if(pages>1){
    var origin=null;
    sc.onpointerdown=function(e){origin=ROT?e.clientY:e.clientX};
    sc.onpointercancel=function(){origin=null};
    sc.onpointerup=function(e){
      var dx=(ROT?e.clientY:e.clientX)-origin;
      if(origin!==null&&Math.abs(dx)>22)goodsPage(dx<0?1:-1);
      origin=null
    }
  }
}
function goodsPage(n){
  if(!goodsLive()||!goods.pages)return;
  goods.page=(goods.page+n+goods.pages)%goods.pages;goodsRefresh()
}
// Only mark the current reachable target, on the floor beneath it. No boxes or
// labels over distant furniture. The open lid remains an in-world empty cue.
function goodsFocus(hover){
  var o=goods?goods.source:P.act?P.act.container:CTX[0]&&CTX[0].box;
  if(!o||o==="floor"||!o.inv.length||!goods&&!P.act&&hover&&hover.obj||!lootReach(o.x+.5,o.y+.5,1.75))return;
  var x=sx(o.x+.5,o.y+.5),y=sy(o.x+.5,o.y+.5),u=HW*.95,v=HH*.95;
  cx.save();cx.translate(x,y);cx.lineJoin="round";cx.lineCap="round";
  cx.beginPath();
  for(var i=-1;i<=1;i+=2)for(var j=-1;j<=1;j+=2){
    cx.moveTo(u*i*.76,v*j*.24);cx.lineTo(u*i,0);
    cx.moveTo(u*i*.24,v*j*.76);cx.lineTo(0,v*j)
  }
  cx.lineWidth=3.2;cx.strokeStyle="#1c160e88";cx.stroke();
  cx.lineWidth=1.4;cx.strokeStyle=o.srch?"#d3e7d0":"#f7d799";cx.stroke();cx.restore()
}

function refugeName(o){return o.refuge===1?"입구 피신함":"안쪽 피신함"}
function caveLockers(){
  var d=G.ev.cave;
  [[22,64],[54,63]].forEach(function(pos,i){
    var id=i+1,x=pos[0],y=pos[1],entry=(d.lockers||[]).find(function(r){return r.id===id});
    var box=mkObj("cavebox",x,y,{refuge:id});
    fl[I(x,y)]=STONEF;
    if(entry){
      box.srch=+entry.searched;box.inv=unpackI(entry.items);box.label=entry.label
    }else if(!i)box.srch=1;
    else{
      var r=mulberry(G.seed^0x2426);
      addTo(box.inv,"bandage",1);addTo(box.inv,r()<.5?"oil":"torch",1);addTo(box.inv,"ration",1)
    }
  })
}
function refugeKnown(){
  return OB.filter(function(o){return o.refuge&&(o.refuge===1||seen[I(o.x,o.y)])})
}
function refugeButtons(){
  return refugeKnown().map(function(o){
    return '<button data-a="refuge" data-i="'+o.refuge+'">'+refugeName(o)+' · '+(o.srch?(o.inv.length?o.inv.length+"묶음":"비었음"):"미수색")+'</button>'
  }).join("")
}


/* Clean key handoffs, including overlapping key presses and WASD + arrows.
   The newest physical press wins each axis until the player lets go. */
var directionOrder=0;
function directionKey(mv,k,down){
  if(!down)KD[k]=0;
  else if(!KD[k])KD[k]=++directionOrder;
  var x=0,y=0,ix=0,iy=0;
  for(var q in mv){
    if(mv[q][0]&&KD[q]>ix){x=mv[q][0];ix=KD[q]}
    if(mv[q][1]&&KD[q]>iy){y=mv[q][1];iy=KD[q]}
  }
  var l=hyp(x,y)||1;IN.kx=x/l;IN.ky=y/l
}

// Diagonal screen input can catch a shoulder on the outside corner of an
// open doorway before the centre reaches it. Spend the blocked component
// along the opening, only within the width of this door, using normal collision.
function doorSlide(dx,dy,r,speed,vertical){
  var u=vertical?P.y:P.x,v=vertical?P.x:P.y,du=vertical?dy:dx,dv=vertical?dx:dy;
  var dir=Math.sign(du),side=Math.sign(dv),i=Math.floor(u+dir*(r+Math.abs(du))),j=Math.floor(v);
  // On the near jamb spend a blocked step sliding toward the open tile.
  var edge=Math.floor(v+side*r);
  if(edge!==j&&solidXY(vertical?j:i,vertical?i:j))j=edge;
  var k=vertical?I(j,i):I(i,j);
  if(!isDoorish(st[k])||solid(k))return false;
  if(vertical?!(solidXY(j-1,i)&&solidXY(j+1,i)):!(solidXY(i,j-1)&&solidXY(i,j+1)))return false;
  var offset=side*(v-j-.5),room=.5-r-.006-offset;
  if(offset<r-.5&&hitsSolid(P.x+dx,P.y+dy,r))room=speed;
  else if(room>=Math.abs(dv)||room<-.035)return false;
  room=Math.max(-speed*.5,room);
  var across=side*room,along=dir*Math.sqrt(Math.max(0,speed*speed-room*room));
  return moveC(P,vertical?across:along,vertical?along:across,r)>0
}

// Only explicit presses get a one-slot grace period. Holding a button never
// schedules a future action. A pending shove cannot turn into a ground attack.
function combatPress(primary){
  if(hand.aim)hand.aim.used=true;
  if(hand.touch)hand.touch.moved=true;
  if(primary&&armedForStrike())attack();
  else shove(null,null,true)
}
function pushTick(){
  var q=hand.push;
  if(!q)return;
  if(P.act||P.sleep||PANEL||G.over||P.hurtT>0||P.eq.main!==q.it||P.eq.off!==q.off){
    hand.push=null;return
  }
  if(P.shoveCd>0)return;
  hand.push=null;shove(null,null,false,q)
}


/* Senses use the actual two positions, not rounded centres. Crossing the
   exact seam between two walls does not reveal the other side. A door or
   wall muffles sound once per tile. Multiple barriers can mask even a shout. */
function stealthPass(k,sound){
  if(!sound)return opaque(k)?0:1;
  var s=st[k];
  if(s===WALL||s===TWALL||s===THICK)return .34;
  if(s===DOOR||s===GATE)return bhp[k]?.38:.59;
  if(s===WIN||s===WINB)return opaque(k)?.49:s===WIN?.82:1;
  if(bhp[k]>0&&isDoorish(s))return .55;
  return 1
}
function stealthTrace(x,y,toX,toY,sound){
  var a=x|0,b=y|0,u=toX|0,v=toY|0;
  if(!inb(a,b)||!inb(u,v))return 0;
  if(!sound&&(opaque(I(a,b))||opaque(I(u,v))))return 0;
  var dx=toX-x,dy=toY-y,sx=dx<0?-1:1,sy=dy<0?-1:1;
  var tx=dx?1/Math.abs(dx):Infinity,ty=dy?1/Math.abs(dy):Infinity;
  var nx=(dx<0?x-a:a+1-x)*tx,ny=(dy<0?y-b:b+1-y)*ty;
  var strength=1;
  while(a!==u||b!==v){
    if(a!==u&&b!==v&&Math.abs(nx-ny)<1e-7){
      strength*=Math.max(stealthPass(I(a+sx,b),sound),stealthPass(I(a,b+sy),sound));
      a+=sx;b+=sy;nx+=tx;ny+=ty
    }else if(b===v||a!==u&&nx<ny){a+=sx;nx+=tx}
    else{b+=sy;ny+=ty}
    if(a!==u||b!==v)strength*=stealthPass(I(a,b),sound);
    if(strength<.02)return 0
  }
  return strength
}
function stealthMemory(){
  var mode=challenge();
  return mode==="hard"?2.1:mode==="story"?1.25:1.6
}
function stealthGlimpse(e){
  if(!e.peek)return;
  e.peek=false;
  if(e.s==="chase"||e.aw<.28)return;
  hordeGo(e,e.peekX,e.peekY,1.75,0);
  e.hear=.85;
  e.salience=3
}
function stealthForget(e){
  e.peek=e.lured=false;e.listen=e.soundMark=0
}
function stealthListen(e,w,target,strength){
  var fresh=!(e.soundMark>0)||hyp(e.tx-target[0],e.ty-target[1])>1.8;
  var decoy=!!w.stone,loud=w[2]>=9&&!w.foot&&!w[4];
  // A footstep marks one patch of ground. Keep the much longer pull of a
  // deliberate lure or alarm, including the short search on arrival.
  var duration=decoy||loud?Math.min(17,6+w[2]*.6):w.foot?2.35:w[4]?2.65:3.55;
  hordeGo(e,target[0],target[1],duration,decoy||loud?1:0);
  e.salience=Math.min(9,strength);
  e.soundSpan=e.soundMark=e.hear=decoy?4:loud?2.5:1.9;
  e.lured=decoy;
  e.listen=decoy?.35:fresh?.31:0;
  if(w[4])e.reportUntil=G.T+GMS*5
}
function stealthTurn(e,dt){
  if(e.soundMark>0)e.soundMark-=dt;
  if(e.s==="chase")return false;
  if(e.peek||e.listen>0){
    var dx=(e.peek?e.peekX:e.tx)-e.x,dy=(e.peek?e.peekY:e.ty)-e.y;
    if(e.listen>0)e.listen-=dt;
    faceTo(e,Math.atan2(dy,dx),dt*1.6);
    return true
  }
  return false
}
function stealthStone(x,y){
  noise(x,y,hordeVolume(x,y));
  NZ[NZ.length-1].stone=true
}
function stealthPreview(x,y){
  var vol=hordeVolume(x,y)*townVolume(x,y,null)*(wxK()==="rain"?.65:1),heard=0;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||!visE(e)||e.stun>0||e.fall>0||e.scare>0||e.wind>0||e.s==="chase"&&e.seen)continue;
    var d=hyp(x-e.x,y-e.y);
    if(d<vol&&d<vol*stealthTrace(e.x,e.y,x,y,true))heard++
  }
  return "소리 "+Math.round(vol)+"칸"+(heard?" · 시야 안 "+heard+"명":"")
}
// No indicators on the far side of a wall. Brief glints work even without
// the full field-of-view overlay, and respect the explicit 'off' setting.
function stealthMarkers(){
  if(OPT.sense===0||!G||G.over||P.sleep)return;
  var full=detailedCues();
  cx.save();cx.lineCap="round";cx.lineJoin="round";
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||e.woundT>0||e.fall>0||e.stun>0||e.scare>0||e.contact&&e.contact.grab&&e.wind>0||!visE(e)||e.al<.22)continue;
    var tracking=e.s==="chase",lock=tracking&&e.seen,alert=e.aw||0;
    var heard=e.soundMark>0&&!tracking&&!e.peek;
    if(!tracking&&!heard&&!e.peek&&!(full&&(alert>.05||e.s==="look")))continue;
    if(!full&&heard&&e.soundMark<1.4)continue;
    var px=sx(e.x,e.y),py=sy(e.x,e.y)-(e.raid||e.post?54:44)*(ELK[e.t].sc||1)*Z-9;
    if(px<0||px>CW||py<0||py>CH)continue;
    var size=clamp(Z*.62,.78,1.18);
    var color=heard?"#9fe2ef":lock?"#ff8767":tracking?"#b2ded0":"#ffd27a";
    cx.save();cx.translate(px,py);cx.scale(size,size);
    cx.globalAlpha*=(full?.98:.87)*(tracking&&!lock?1-.52*clamp(e.lost/stealthMemory(),0,1):1);
    cx.fillStyle="#151818de";cx.beginPath();cx.arc(0,0,9.7,0,6.284);cx.fill();
    cx.strokeStyle=cx.fillStyle=color;cx.lineWidth=1.45;
    cx.beginPath();
    if(heard){
      for(var j=0;j<3;j++)cx.rect(j*4-4.6,-(j===1?5:2),1.5,j===1?10:4);
      cx.fill()
    }else if(lock){
      cx.moveTo(0,-5);cx.lineTo(0,1);cx.lineWidth=2.5;cx.stroke();
      cx.beginPath();cx.arc(0,4.4,1.32,0,6.284);cx.fill()
    }else{
      cx.moveTo(-6,0);cx.quadraticCurveTo(0,-7.2,6,0);cx.quadraticCurveTo(0,7.2,-6,0);cx.stroke();
      cx.beginPath();cx.arc(0,0,1.75,0,6.284);cx.fill()
    }
    var f=tracking?1-e.lost/stealthMemory():heard?e.soundMark/(e.soundSpan||2.5):alert;
    if(f>0){cx.lineWidth=1.65;cx.beginPath();cx.arc(0,0,9,-1.57,-1.57+6.28*Math.min(f,1));cx.stroke()}
    cx.restore()
  }
  cx.restore()
}


/* Environmental sound is mixed separately from the title and UI. All
   variation uses a private sequence so hearing a sound cannot roll loot. */
var foleyRoom=null,foleyCache=Object.create(null),foleyRand=mulberry(14677);
function foleyPaused(){
  return !ROOT||!OPT.snd||document.hidden||STATE!=="play"||!G||G.over||
    !!(PANEL&&(PANEL!=="bag"||challenge()==="story"))
}
function foleyMaster(){
  if(AC&&MG)MG.gain.setTargetAtTime(OPT.snd&&!document.hidden?.55:0,AC.currentTime,.009)
}
function foleyClose(){
  var f=foleyRoom;if(!f)return;
  foleyRoom=null;
  f.live.forEach(function(source){try{source.stop()}catch(_){}});
  f.live.clear();f.out.disconnect();f.dry.disconnect();f.air.disconnect()
}
function foleyMix(){
  var f=foleyRoom;if(!f)return;
  var paused=!!foleyPaused(),cave=inCave();
  if(paused!==f.paused){
    f.out.gain.setTargetAtTime(paused?0:1,AC.currentTime,paused?.012:.052);
    f.paused=paused
  }
  // Let quiet steps and close pursuers come forward without making them louder.
  var level=P&&hiding()?.25:AC.currentTime<f.threat?.53:P&&P.sneak?.71:1;
  if(f.level!==level){
    f.air.gain.setTargetAtTime(level,AC.currentTime,level<f.level?.084:.45);f.level=level
  }
  if(cave!==f.cave){
    f.cave=cave;
    if(f.wet)f.wet.gain.setTargetAtTime(cave?.25:0,AC.currentTime,.08)
  }
}
function foleyScene(){
  if(foleyRoom)return foleyRoom;
  var out=AC.createGain(),dry=AC.createGain(),air=AC.createGain(),wet=null;
  out.gain.value=0;out.connect(MG);dry.connect(out);air.connect(out);
  // One short, dark reflection shared by the entire underground space.
  if(AC.createDelay&&!OPT.low){
    var delay=AC.createDelay(.13),low=AC.createBiquadFilter();
    delay.delayTime.value=.104;low.type="lowpass";low.frequency.value=1260;
    wet=AC.createGain();wet.gain.value=0;
    dry.connect(delay);delay.connect(low);low.connect(wet);wet.connect(out)
  }
  foleyRoom={out:out,dry:dry,wet:wet,live:new Set(),times:Object.create(null),
    next:0,air:air,level:1,threat:0};
  foleyMix();return foleyRoom
}
/* A few short attacks, filtered scrapes and damped resonances form each
   mono clip. Render once per material. A busy street reuses the same PCM. */
function foleyClip(name){
  var clip=foleyCache[name];if(clip)return clip;
  var rate=22050,data=new Float32Array(rate*.78|0),last=0,r=mulberry(9381+name.charCodeAt(0)*177+name.length);
  function part(at,duration,volume,start,end,noise){
    var index=at*rate|0,n=duration*rate|0,phase=0,bass=0,treble=0;
    for(var i=0;i<n;i++){
      var t=i/n,f=start+(end-start)*t;
      var envelope=Math.min(1,i/Math.min(n*.18,73), (n-i)/106);
      envelope*=volume*(1-t)*(1-t)*(1-t);
      var sample;
      if(noise){
        var a=Math.min(.94,f*.00022);
        bass+=a*(r()*2-1-bass);treble+=a*.21*(bass-treble);
        sample=bass-treble
      }else{
        phase+=f*6.2831853/rate;sample=Math.sin(phase)
      }
      data[index+i]+=sample*envelope
    }
    last=Math.max(index+n,last)
  }
  function scrape(at,d,v,a,b){part(at,d,v,a,b,true)}
  function ring(at,d,v,a,b){part(at,d,v,a,b||a,false)}
  function knock(at,n,pitch){
    scrape(at,.091,n*.47,1470,275);
    ring(at,.118,n*.12,pitch,pitch*.64);
    ring(at+.006,.065,n*.042,pitch*2.13,pitch*1.94)
  }
  function clink(at,f,g){
    scrape(at,.037,.108*g,2750,1130);
    ring(at,.26,.062*g,f,f*.996);ring(at,.133,.028*g,f*1.71)
  }
  switch(name){
  case "stone":knock(0,.81,157);scrape(.036,.098,.109,2940,980);break;
  case "wood":knock(0,.78,123);ring(.012,.13,.042,318,288);scrape(.061,.114,.11,680,930);break;
  case "leaves":knock(0,.34,141);scrape(.012,.23,.189,1380,3600);scrape(.07,.074,.12,3500,700);break;
  case "sand":knock(0,.43,125);scrape(.022,.21,.22,1650,690);scrape(.086,.075,.125,2350,1170);break;
  case "rain":knock(0,.68,113);scrape(.024,.178,.198,3180,670);ring(.053,.075,.029,530,1160);break;
  case "shards":knock(0,.66,165);clink(.024,1864,.69);clink(.069,1404,.48);break;
  case "soil":knock(0,.55,136);scrape(.037,.13,.21,1440,390);break;
  case "palm":knock(0,1.1,128);ring(.004,.19,.28,144,53);scrape(.013,.12,.16,1840,210);break;
  case "brace":knock(0,1.1,103);ring(.007,.24,.31,133,49);clink(.016,774,.93);clink(.048,1142,.6);break;
  case "weight":knock(0,1.28,97);ring(0,.22,.30,144,37);scrape(.018,.112,.19,3610,532);break;
  case "edge":scrape(0,.085,.42,3701,886);ring(.009,.168,.26,123,48);clink(.012,1720,.82);clink(.021,2545,.72);break;
  case "tread":knock(0,1.05,101);ring(.018,.33,.25,89,43);scrape(.025,.16,.18,860,440);break;
  case "boot":knock(0,1.09,131);knock(.041,.32,184);clink(.056,1339,.64);clink(.087,998,.43);break;
  case "drag":knock(0,.86,98);scrape(.033,.245,.216,1180,380);break;
  case "jar":clink(0,626,1.21);clink(.081,791,.63);scrape(.084,.186,.145,1200,330);break;
  case "tools":knock(0,.44,208);clink(.017,1544,.87);clink(.083,940,.65);clink(.12,1241,.43);break;
  case "cloth":scrape(0,.304,.234,1050,2580);scrape(.088,.217,.139,3210,1380);break;
  case "paper":scrape(0,.16,.212,3850,1060);scrape(.075,.205,.131,2110,5400);scrape(.176,.083,.114,3600,1090);break;
  case "chest":knock(0,.58,230);scrape(.024,.29,.26,560,870);ring(.052,.212,.037,304,472);knock(.179,.25,172);break;
  case "open":case "gate":
    knock(0,.87,194);clink(.035,730,.39);
    scrape(.059,.404,.261,725,361);
    for(var j=0;j<5;j++){
      ring(.084+.051*j,.129,.028,474-41*j,436-33*j);
      scrape(.085+.051*j,.081,.182,675,234)
    }
    if(name==="gate"){knock(.104,1,86);knock(.313,.67,121);clink(.237,671,.7)}
    break;
  case "close":scrape(0,.169,.23,470,870);knock(.064,1.24,114);knock(.111,.6,268);clink(.14,852,.46);break;
  case "bash":knock(0,1.69,119);ring(.015,.239,.182,86,53);knock(.055,.63,218);scrape(.031,.277,.358,980,166);break;
  case "splinter":knock(0,1.1,88);scrape(0,.23,.31,2800,500);knock(.084,.62,221);scrape(.1,.34,.215,1920,490);break;
  case "glass":knock(0,.8,134);scrape(0,.174,.25,3750,1560);
    for(j=0;j<7;j++)clink(.018+j*.043,1340+r()*1120,.9-j*.08);
    break;
  case "patrol":
    knock(0,1.09,119);knock(.056,.39,137);scrape(.082,.152,.2,1337,645);
    clink(.049,1046,.47);clink(.082,731,.43);clink(.142,1341,.19);break;
  case "hush":
    for(j=0;j<6;j++)scrape(.058*j,.27,.038+.052*Math.sin(.58*j),1150-j*42,750-j*43);
    for(j=0;j<5;j++)scrape(.46+.036*j,.17,.094-j*.012,820,403);
    break;
  case "breath":
    scrape(0,.646,.23,674,190);ring(.029,.68,.076,112,66);
    ring(.112,.51,.045,202,136);scrape(.248,.462,.19,480,215);break;
  case "drip":ring(0,.083,.064,546,1260);ring(.061,.128,.03,466,730);scrape(.03,.198,.087,1160,540);break;
  case "embers":scrape(0,.309,.145,1170,440);knock(.028,.19,670);knock(.093,.15,410);knock(.214,.115,583);break;
  case "water":scrape(0,.57,.13,800,1750);scrape(.163,.48,.12,1500,440);break;
  case "bird":ring(0,.148,.041,1430,2190);ring(.129,.08,.038,1990,1360);ring(.241,.18,.03,1520,2190);break;
  case "insect":for(j=0;j<5;j++)ring(j*.077,.064,.03,2810+58*j,2890+61*j);break;
  }
  clip=AC.createBuffer(1,last,rate);
  clip.getChannelData(0).set(data.subarray(0,last));foleyCache[name]=clip;
  return clip
}
// Pan with the current camera. Closed doors pass more sound than
// masonry. This path has no connection to the enemy hearing simulation.
function foleyPath(x,y){
  var seat=hideObject(),earX=seat?seat.x+.5:P.x,earY=seat?seat.y+.5:P.y;
  var dx=x-earX,dy=y-earY,d=hyp(dx,dy),count=Math.ceil(d*2.5),blocks=0,last=I(earX|0,earY|0),end=I(x|0,y|0);
  for(var i=1;i<count;i++){
    var k=I((earX+dx*i/count)|0,(earY+dy*i/count)|0);
    if(k===end)break;
    if(k===last||k<0||k>=NT)continue;
    last=k;
    if(opaque(k))blocks+=st[k]===DOOR||st[k]===GATE?.6:1;
    else if(st[k]===WIN)blocks+=.27;
    if(blocks>=2)break
  }
  return {walls:Math.min(2,blocks),pan:fpActive()?fpPan(dx,dy):clamp((dx-dy)/(1.5+1.18*d),-.88,.88),dist:d,
    rear:fpActive()&&dx*Math.cos(P.fa)+dy*Math.sin(P.fa)<-.4*d}
}
function foleyPlay(name,x,y,volume,pitch,group,gap){
  if(!AC||AC.state!=="running"||foleyPaused()||!P||volume<.008)return;
  try{
    var f=foleyScene(),t=AC.currentTime;
    if((f.times[group]||0)>t||f.live.size>=(OPT.low?6:10))return;
    var own=x==null,path=own?null:foleyPath(x,y);
    if(path){
      volume*=Math.max(0,1-path.dist/15)*Math.pow(.56,path.walls);
      if(path.rear)volume*=.84;
      if(volume<.045)return;
      if(wxK()==="rain")volume*=.83;
    }
    var src=AC.createBufferSource(),g=AC.createGain(),last=g;
    src.buffer=foleyClip(name);src.playbackRate.value=pitch*(.955+.09*foleyRand());
    g.gain.value=Math.min(volume,1.24);src.connect(g);
    if(path&&path.walls){
      var lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1500/(.56+path.walls);lp.Q.value=.42;
      last.connect(lp);last=lp
    }
    if(path&&AC.createStereoPanner){
      var p=AC.createStereoPanner();p.pan.value=path.pan;last.connect(p);last=p
    }
    var ambient=group==="air";
    if((group==="enemy"||group==="bash")&&volume>.26)f.threat=t+1.18;
    last.connect(ambient?f.air:f.dry);
    src.onended=function(){f.live.delete(src);src.disconnect();last.disconnect()};
    f.times[group]=t+gap;f.live.add(src);src.start()
  }catch(_){}
}
function foleyWalk(gain,wood,stone,sand,glass,brush,wet){
  var k=I(P.x|0,P.y|0),plant=fl[k]===GRASS||fl[k]===FIELD||brush;
  var sound=glass?"shards":wet?"rain":wood?"wood":stone?"stone":plant?"leaves":sand?"sand":"soil";
  var pitch=(P.walkPh<Math.PI?.954:1.046)*(P.eq.feet?1:.926);
  foleyPlay(sound,null,null,gain*(P.eq.feet?.83:1),pitch,"sole",.088)
}
function foleyPursuer(e,d){
  if(!e||e.fall>0||e.stun>0||e.dead)return;
  var boot=e.t==="archer",loud=e.raid||e.s==="chase";
  var pitch=boot?1:e.t==="brute"?.7:e.t==="runner"?1.19:.92;
  var gain=(.85-d*.044)*(loud?1.24:1)*(P.sneak?1.11:1);
  foleyPlay(boot?"boot":"drag",e.x,e.y,gain,pitch,"enemy",.195)
}
function foleyLatch(k,gate,open,soft){
  foleyPlay(open?gate?"gate":"open":"close",k%MW+.5,(k/MW|0)+.5,
    soft?.26:gate?1.05:.84,gate?.78:soft?.86:1,"door",.084)
}
function foleySearch(a){
  var o=a.container;
  var mat=o.t==="jar"||o.t==="oven"?"jar":o.t==="smith"||o.t==="wchest"?"tools":
    o.t==="scrollbox"||o.t==="holy"||o.t==="shelf"?"paper":
    o.t==="chest"||o.t==="cart"||o.t==="cavebox"||o.t==="logs"||o.t==="carp"?"chest":"cloth";
  if(a.t>.35&&mat==="chest")mat="cloth";
  foleyPlay(mat,o.x+.5,o.y+.5,a.quiet?.38:.97,a.quiet?.91:1.07,"search",.155)
}
function foleyFoeVoice(x,y,gain){
  foleyPlay("breath",x,y,gain,nightK()>.52?.88:1,"voice",.7)
}
function foleyAround(){
  if(!AC||AC.state!=="running"||foleyPaused()||!P)return;
  var f=foleyScene(),t=AC.currentTime;
  if(t<f.next)return;
  f.next=t+1.25+foleyRand()*1.7;
  var cave=inCave(),night=nightK(),indoors=bid[I(P.x|0,P.y|0)]>=0;
  var rain=wxK()==="rain",wind=skyId()==="sWind"||skyId()==="sDust";
  if(WIND)WIND.g.gain.setTargetAtTime(cave?.006:indoors?.017:wind?.082:.026+night*.018,t,.4);
  var x=P.x|0,y=P.y|0,water=-1,near=Infinity;
  for(var j=y-4;j<=y+4;j++)for(var i=x-4;i<=x+4;i++){
    if(!inb(i,j))continue;
    var k=I(i,j),o=OB[oid[k]];
    if(o&&o.t==="campfire"&&o.fuel>0){
      foleyPlay("embers",i+.5,j+.5,.8,.92,"air",1);return
    }
    var d=(x-i)*(x-i)+(y-j)*(y-j);
    if(fl[k]===WATER&&d<near){near=d;water=k}
  }
  var a=foleyRand()*6.283,b=foleyRand();
  if(cave||rain&&indoors){
    if(b<.56)foleyPlay("drip",P.x+Math.cos(a)*3,P.y+Math.sin(a)*3,cave?.87:.62,.91+b*.56,"air",1);
  }else if(water>=0&&b<.83)foleyPlay("water",water%MW+.5,(water/MW|0)+.5,.73,.82+b*.28,"air",1)
}
function foleyWildlife(night){
  if(!AC||!P||inCave()||wxK()==="rain"||P.fear>72)return;
  var angle=foleyRand()*6.283;
  foleyPlay(night?"insect":"bird",P.x+4*Math.cos(angle),P.y+4*Math.sin(angle),.88,.79+foleyRand()*.34,"air",1)
}
function foleyFracture(k,glass){
  foleyPlay(glass?"glass":"splinter",k%MW+.5,(k/MW|0)+.5,1,1,"break",.15)
}


/* Letters on the road. Unlike a folded scrap about an existing cupboard,
   each letter reveals a separate cache. It never replaces a container, blocks
   a tile, or sets the player's destination. Save tile centres, not OB indices. */
var keepsakeStories={
  inn:{at:"여관 담장",kind:0,note:"여관 담에 붕대를 뒀다. 네 발은 좀 어떠니?",end:"어머니가 묶던 매듭이다.",
    goods:function(){return P.bleed||P.hp<65?[["obandage",1],["bandage",1]]:[["bandage",2]]}},
  synagogue:{at:"회당 담장",kind:1,note:"오늘 모임은 우리 집이야. 기름은 회당 벽 밑에.",end:"병에 작은 집이 그려져 있다.",
    goods:function(){return nightK()>.35&&!cnt("lamp")?[["oil",1],["torch",1]]:[["oil",1]]}},
  carpenter:{at:"목공소 벽",kind:2,note:"목공소 벽돌 아래 못을 챙겨. 문은 내가 달게.",end:"하나하나 펴 놓은 못이다.",
    goods:function(){return cnt("hammer")?[["nails",4],["plank",1]]:[["nails",4]]}},
  granary:{at:"곡식 창고 벽",kind:1,note:"창고 벽에 씨앗을 남겨요. 봄에 다시 만나요.",end:"씨앗을 마른 잎으로 싸 두었다.",
    goods:function(){return P.hun<45?[["barley",2],["matzo",1]]:[["barley",2],["lentil",1]]}},
  smithy:{at:"대장간 벽",kind:2,note:"또 쫓기거든 대장간 돌 밑을 봐. 맞서진 마.",end:"저 멀리 망치 소리가 들린다.",
    goods:function(){return cnt("bow")?[["arrow",5]]:[["stone",4],["cloth",1]]}},
  fisher:{at:"어부의 집 벽",kind:2,note:"밤새 그물을 던졌어. 어부의 집 벽 밑에 네 몫도.",end:"아직 짠 바다 냄새가 난다.",
    goods:function(){return P.hun<45?[["fishs",2]]:[["fishs",1],["salt",2]]}},
  shep:{at:"목자의 오두막 벽",kind:0,note:"잠들기 전에 목자의 오두막 벽에서 한 모금 마셔.",end:"우유에 맺힌 이슬이 차다.",
    goods:function(){return P.thi<45?[["milk",2]]:[["milk",1],["cheese",1]]}},
  steps:{at:"동굴 계단 옆",kind:0,note:"먼저 내려갈게. 동굴 계단 옆에 불씨를 두마.",end:"심지에 기름이 배어 있다.",
    goods:function(){return cnt("lamp")?[["oil",1],["torch",1]]:[["torch",2]]}},
  wharf:{at:"상선 나루터",kind:0,note:"배가 떠나도 굶지 마라. 나루에 네 몫을 뒀다.",end:"빵을 반으로 잘라 놓았다.",
    goods:function(){return P.ene<45?[["cake",1]]:[["ration",1]]}},
  vines:{at:"동쪽 포도원",kind:1,note:"잔을 나눴던 동쪽 포도원에 첫 열매를 놓아요.",end:"옹기 안쪽에 우리 이름이 있다.",
    goods:function(){return P.thi<45?[["grapes",3]]:[["raisins",2]]}},
  pasture:{at:"남쪽 목초지",kind:0,note:"남쪽 목초지에서 기다렸어. 젖은 옷은 갈아입어.",end:"옷깃에 양털이 붙어 있다.",
    goods:function(){return wxK()==="rain"&&!cnt("robe")?[["robe",1]]:[["cloth",3]]}},
  market:{at:"장터 우물 옆",kind:1,note:"물이 탁해지거든 장터 우물 곁 항아리를 열어.",end:"항아리에 푸른 돌이 들어 있다.",
    goods:function(){return wellPoisoned()&&!provisionWater().good?[["purifier",2]]:[["purifier",1]]}}
};
function keepsakeRows(){
  return G&&G.ev&&G.ev.discovery&&G.ev.discovery.keepsakes||[]
}
function keepsakeReserved(k){
  return !inCave()&&keepsakeRows().some(function(p){return !p.done&&countryCell(p)===k})
}
function keepsakeFind(o){
  if(!G||!G.ev.openCountry||inCave()||G.over||!o||!OT[o.t]||!OT[o.t].inv||
    o.t==="stash"||o.t==="holy"||!o.inv||!o.inv.length||o.inv.some(function(it){return it.id==="note"||it.id==="diary"}))return "";
  var d=discoveryState(),k=I(o.x,o.y),rows=keepsakeRows();
  if(o.letterChecked||rows.length>=6||d.pending||d.clues.some(function(c){return c.k===k}))return "";
  o.letterChecked=1;
  if(rows.filter(function(p){return !p.done}).length>=2)return "";
  var rng=mulberry(G.seed^0x3671ba29^Math.imul(rows.length+1,178871));
  if(d.letterWait==null)d.letterWait=1+Math.floor(rng()*2);
  if(--d.letterWait>0)return "";
  var spot=keepsakeSpot(o,rows,rng);
  if(!spot){d.letterWait=2;return ""}
  d.letterWait=4+Math.floor(rng()*4);
  d.keepsakes=rows;rows.push(spot);
  var text="“"+keepsakeStories[spot.id].note+"”";
  journalLine("물고기 표식 · "+text);CTT=0;
  return text
}
function keepsakeSpot(o,rows,rng){
  var choices=[],from=countryCell(P),wanted=rows.length?36:20;
  function anchor(id,x0,y0,x1,y1){
    if(rows.some(function(p){return p.id===id}))return;
    var dist=hyp((x0+x1)*.5-o.x,(y0+y1)*.5-o.y);
    if(dist<10||dist<16&&id==="market")return;
    choices.push({id:id,x0:x0,y0:y0,x1:x1,y1:y1,score:Math.abs(dist-wanted)+rng()*(rows.length?53:30)})
  }
  // A destination is always another place, beside its own wall or landmark.
  BL.forEach(function(b){
    if(!keepsakeStories[b.type]||b.burnt||o.b===b.id||G.ev.discovery.clues.some(function(c){return !c.done&&c.b===b.id}))return;
    anchor(b.type,b.x0,b.y0,b.x1,b.y1)
  });
  function area(id,p){if(p)anchor(id,p.x|0,p.y|0,p.x|0,p.y|0)}
  area("steps",caveMouth());area("wharf",harbourSpot());
  area("market",OB.find(function(w){return w.t==="well"&&w.x===45&&w.y===45}));
  area("vines",WAYPOINTS[0]);area("pasture",WAYPOINTS[1]);
  choices.sort(function(a,b){return a.score-b.score});
  var tries=0;
  for(var b of choices){
    var point=b.x0===b.x1,r=point?4:1,sites=[];
    for(var y=b.y0-r;y<=b.y1+r;y++)for(var x=b.x0-r;x<=b.x1+r;x++){
      if(!districtFree(x,y))continue;
      var k=I(x,y),dist=hyp(x-b.x0,y-b.y0);
      if(point&&(dist<2||dist>r)||fl[k]===FIELD||districtReserved(k)||growReserved(k)||codexReserved(k)||settlersReserved(k))continue;
      if(rows.some(function(p){return hyp(x+.5-p.x,y+.5-p.y)<7})||districtSprites.some(function(s){return s.k===k}))continue;
      var free=0,door=false;
      for(var i=0;i<4;i++){
        var n=I(x+D8[i][0],y+D8[i][1]);
        if(!solid(n))free++;
        if(isDoorish(st[n]))door=true
      }
      if(door||free<2)continue;
      var back=!point&&x<b.x1&&y<b.y1;
      sites.push({x:x+.5,y:y+.5,score:rng()*2-free+(back?4:0)})
    }
    sites.sort(function(a,b){return a.score-b.score});
    for(var j=0;j<Math.min(2,sites.length);j++){
      var spot=sites[j];
      if(++tries>6)return null;
      if(journeyRoute(from,countryCell(spot),false))return {id:b.id,x:spot.x,y:spot.y}
    }
  }
  return null
}
function keepsakeList(){
  if(inCave())return "";
  var items="";
  keepsakeRows().forEach(function(p,i){
    if(p.done)return;
    var t=keepsakeStories[p.id];
    items+='<button data-a="letterPin" data-i="'+i+'">'+t.at+' · '+Math.round(hyp(P.x-p.x,P.y-p.y))+' m<small>“'+t.note+'”</small></button>'
  });
  return items?'<div class="atlas"><h4>물고기 표식</h4>'+items+'</div>':""
}
function keepsakePin(i){
  var p=keepsakeRows()[i];
  if(!inCave()&&p&&!p.done)pinTo(p.x,p.y,"물고기 표식 · "+keepsakeStories[p.id].at)
}
function keepsakeNear(p){
  return !p.done&&!inCave()&&lootReach(p.x,p.y,1.58)&&los(P.x,P.y,p.x,p.y)
}
function keepsakeContext(C){
  if(!G||inCave()||P.sleep||P.act||G.over)return;
  keepsakeRows().forEach(function(p){
    if(!keepsakeNear(p))return;
    var kind=keepsakeStories[p.id].kind;
    C.push({sc:-1.6,a:[{cell:countryCell(p),lb:"물고기 표식 · "+["매듭 풀기","마개 열기","돌 들기"][kind],
      ic:"✧",fn:function(){keepsakeOpen(p)}}]})
  })
}
function keepsakeTap(x,y){
  if(!G||inCave()||P.act||P.sleep||G.over)return false;
  return keepsakeRows().some(function(p){
    if(p.done||VIS[countryCell(p)]!==VST||hyp(sx(p.x,p.y)-x,sy(p.x,p.y)-4*Z-y)>Math.max(11,9*Z))return false;
    if(keepsakeNear(p))keepsakeOpen(p);else walkTo(p.x,p.y);
    return true
  })
}
function keepsakeOpen(p){
  if(P.sleep||P.act||G.over||P.grabT>0||PANEL||!keepsakeNear(p)||!keepsakeRows().includes(p))return;
  var t=keepsakeStories[p.id];
  walkTarget=null;P.fa=Math.atan2(p.y-P.y,p.x-P.x);
  startAct(["매듭 푸는 중","마개 여는 중","돌을 드는 중"][t.kind],t.kind===2?2:1.3,function(){
    if(!keepsakeNear(p)||G.over||!keepsakeRows().includes(p))return;
    var goods=t.goods();p.done=true;
    var pin=G.ev.pin;
    if(pin&&pin.x===p.x&&pin.y===p.y&&pin.label==="물고기 표식 · "+t.at){delete G.ev.pin;journeyNav=null}
    trailGift(goods);WCACHE=invW();sfx("pick",.55);
    say(t.end+" · "+districtGoods(goods));journalLine(t.at+" · "+t.end+" "+districtGoods(goods));
    CTT=HUDT=0;saveGame()
  },{snd:"rustle",si:.65,nz:t.kind===2?3:1})
}
function keepsakeFish(q,x,y,z,col,outline){
  q.save();q.translate(x,y);q.scale(z,z);q.lineCap="round";
  q.beginPath();q.moveTo(-6,0);q.quadraticCurveTo(-1,-5,6,3);q.moveTo(-6,0);q.quadraticCurveTo(-1,5,6,-3);
  q.strokeStyle=outline;q.lineWidth=3.2;q.stroke();q.strokeStyle=col;q.lineWidth=1.25;q.stroke();q.restore()
}
function keepsakeMarker(q,X,Y){
  if(!inCave())keepsakeRows().forEach(function(p){
    if(!p.done)keepsakeFish(q,X(p.x,p.y),Y(p.x,p.y),1.35,"#ffe69e","#1b302c")
  })
}
function keepsakeCollect(dl){
  if(!inCave())keepsakeRows().forEach(function(p,i){
    if(!p.done&&VIS[countryCell(p)]===VST)dl.push(p.x+p.y-.09,15,i)
  })
}
function keepsakeDraw(i){
  var p=keepsakeRows()[i],kind=keepsakeStories[p.id].kind;
  var art=grottoArt(2700+kind,34,30,17,23,function(q,r,face,mark,line){
    q.fillStyle="rgba(37,24,14,.38)";q.beginPath();q.ellipse(2,1,13,4.5,-.09,0,Math.PI*2);q.fill();
    if(kind===0){
      face("#284349",[-10,-3,-7,-9,-2,-12,7,-10,10,-5,9,1,3,4,-6,2]);
      face("#5f847c",[-10,-4,-7,-9,-3,-12,3,-10,5,-2,3,2,-6,1]);
      face("#85a9a1",[-8,-8,-4,-12,6,-11,8,-8,2,-6]);
      line("#d3a764",1,[-10,-4,3,-7,8,-8]);line("#f8d890",1.2,[-5,-10,-1,-8,6,-11]);
      face("#d4a677",[-2,-7,-7,-14,-1,-12,0,-9,3,-14,6,-13,3,-10]);
    }else if(kind===1){
      face("#6a3529",[-8,-9,-4,-13,-4,-16,5,-16,5,-12,9,-8,8,-2,4,3,-4,3,-8,-2]);
      face("#bb603d",[-8,-9,-4,-13,-3,-15,3,-15,3,-12,6,-9,5,-3,2,2,-4,2,-8,-3]);
      face("#e48a53",[-8,-9,-4,-13,-2,-13,-4,-9,-5,-2,-7,-5]);
      mark("#ad633e",-5,-17,10,2);mark("#f6c481",-5,-17,7,1);
      mark("#845531",-3,-19,6,2);mark("#e1b77c",-3,-19,4,.9);
      line("#f0b275",1.2,[-8,-9,-3,-8,4,-8,8,-9]);
    }else{
      face("#963e26",[-9,2,-11,-2,2,-6,10,1,5,5,2,3,-4,4]);
      face("#625443",[-11,-5,-3,-10,8,-9,11,-5,10,0,4,2,-8,0]);
      face("#958469",[-11,-6,2,-4,4,2,-8,0]);
      face("#d1bc96",[-11,-6,-5,-11,6,-11,11,-6,3,-3,-8,-4]);
      line("#f2dfb1",1,[-10,-6,-6,-10,1,-11]);
      line("#746345",.65,[6,-10,4,-7,7,-5]);
    }
    keepsakeFish(q,0,[-3,-4,-7][kind],.84,"#fff3cc","rgba(35,27,17,.47)")
  });
  cx.drawImage(art,sx(p.x,p.y)-17*Z,sy(p.x,p.y)-23*Z,34*Z,30*Z)
}


/* A recipe owns an explicit batch and a single, opt-in container. These
   references are never visible to farming, trading or other inventory uses. */
var benchMenu=null,BENCH_LIMIT=12;
function benchReach(o){
  return !!(o&&o.srch&&!o.hid&&o.inv&&(o.t==="stash"?o.dug:st[I(o.x,o.y)]===FURN)&&
    OB[oid[I(o.x,o.y)]]===o&&lootReach(o.x+.5,o.y+.5,1.75))
}
function benchEligible(id){
  return id!=="water"&&id!=="oil"&&id!=="milk"&&IT[id].c!=="d"
}
function benchRows(r,box){
  return r.req.map(function(pair){
    var id=pair[0],u={id:id,cost:pair[1],bag:0,extra:0,worn:0,parts:[]};
    if(id==="water"){u.bag=have(id);return u}
    function push(it,from,kind){
      if(!it||it.id!==id||spoiled(it)||it.n===0)return;
      u.parts.push({it:it,from:from,kind:kind});u[kind]+=it.n||1
    }
    var bag=craftStock(id);
    bag.forEach(function(it){if(!isEq(it))push(it,null,"bag")});
    if(box&&benchEligible(id)&&benchReach(box))box.inv.forEach(function(it){push(it,box,"extra")});
    bag.forEach(function(it){if(isEq(it))push(it,null,"worn")});
    return u
  })
}
function benchHeat(r,n){
  // A campfire burns throughout the work, even between completion ticks.
  return provisionHeat(30*n,null,n*r.t+.1*(n-1))
}
function benchLimit(r,rows){
  if(r.tool&&!hasTool(r.tool)||r.st&&r.st!=="cook"&&!nearSt(r.st)||r.place&&!placeSpot())return 0;
  var n=r.place?1:BENCH_LIMIT;
  rows.forEach(function(u){
    var count=Math.floor((u.bag+u.extra)/u.cost);
    // Only the original single recipe can consume equipped gear, with
    // the warning shown on screen. Never include it in a bulk order.
    if(!count&&u.bag+u.extra+u.worn>=u.cost)count=1;
    n=Math.min(n,count)
  });
  if(r.st==="cook")while(n&&!benchHeat(r,n))n--;
  return n
}
function benchPlan(r,n,box,rows){
  if(!r||!Number.isInteger(n)||n<1||n>BENCH_LIMIT||box&&!benchReach(box))return null;
  rows=rows||benchRows(r,box);
  if(n>benchLimit(r,rows))return null;
  var units=Array.from({length:n},function(){return []}),burner=r.st==="cook"?benchHeat(r,n):null;
  for(var u of rows){
    if(u.id==="water")continue;
    var j=0,left=0,q;
    for(var unit of units){
      var need=u.cost;
      while(need>0){
        if(!left){
          q=u.parts[j++];if(!q||q.kind==="worn"&&n>1)return null;
          left=q.it.n||1
        }
        var amount=Math.min(left,need);
        unit.push({it:q.it,from:q.from,id:u.id,worn:q.kind==="worn",amount:amount});
        need-=amount;left-=amount
      }
    }
  }
  return {r:r,units:units,heat:burner,place:r.place?placeSpot():null,
    water:(r.req.find(function(a){return a[0]==="water"})||[])[1]||0,
    owner:P,world:G,x:P.x,y:P.y,completed:0}
}
function benchValid(order,finishing){
  if(!order||order.owner!==P||order.world!==G||G.over||P.sleep||P.grabT>0||hyp(P.x-order.x,P.y-order.y)>.35)return false;
  var r=order.r,unit=order.units[order.completed],fire=order.heat;
  if(!unit||r.tool&&!hasTool(r.tool)||r.st&&r.st!=="cook"&&!nearSt(r.st))return false;
  if(order.water&&have("water")<order.water)return false;
  if(r.place){
    var p=placeSpot();
    if(!p||p[0]!==order.place[0]||p[1]!==order.place[1])return false
  }
  if(r.st==="cook"){
    if(!provisionBy(fire)||fire.t!=="campfire"&&fire.t!=="oven")return false;
    if(provisionFuel(fire)<30+(!finishing&&fire.t==="campfire"?(r.t+.1)*GMS:0))return false
  }
  return unit.every(function(a){
    if(a.from&&(!benchReach(a.from)||!benchEligible(a.id)))return false;
    var inv=a.from?a.from.inv:P.inv;
    return inv.indexOf(a.it)>=0&&a.it.id===a.id&&!spoiled(a.it)&&!!isEq(a.it)===a.worn&&
      (a.it.n==null?1:a.it.n)>=a.amount
  })
}
function benchApply(order){
  if(!benchValid(order,true))return false;
  if(order.heat&&!provisionBurn(30,order.heat))return false;
  if(order.water)useUp("water",order.water);
  order.units[order.completed].forEach(function(a){
    var it=a.it;
    if(a.amount<(it.n||1))it.n-=a.amount;
    else if(a.from)a.from.inv.splice(a.from.inv.indexOf(it),1);
    else rmInst(it)
  });
  order.completed++;CTT=HUDT=0;WCACHE=invW();return true
}
function benchRun(order){
  if(!benchValid(order,false)||P.act)return false;
  var r=order.r,n=order.units.length,lb=r.lb||IT[r.id].n;
  var text=lb+(r.lb?"":" 만드는 중")+(n>1?"　"+(order.completed+1)+" / "+n:"");
  function stopped(){toast("작업 중단 · 재료와 작업 장소를 확인하세요.","bad")}
  return startAct(text,r.t,function(){
    if(!benchApply(order))return stopped();
    if(r.place)return benchPlace(r);
    give(r.id,r.n);WCACHE=invW();if(r.xp)addXP(r.xp,2);sfx("craft");
    if(order.completed<n){
      if(!benchRun(order))stopped();
      return
    }
    toast(IT[r.id].n+(r.n*n>1?" ×"+r.n*n:"")+" 완성!","good")
  },{nz:r.nz||0,snd:r.st==="cook"?"fire":"craft",si:.9})
}
function benchReset(){
  var sources=nearConts().filter(function(o){return benchReach(o)&&o.inv.length});
  benchMenu={box:null,sources:sources,count:1,recipe:-1,order:null}
}
function benchAction(kind,i){
  if(!benchMenu||PANEL!=="craft")return;
  var menu=benchMenu;
  if(kind==="make"){
    if(i!==CRS||!menu.order||P.act)return;
    if(!benchValid(menu.order,false)){
      benchReset();openCraft();return toast("작업 조건이 바뀌었어요. 재료를 확인하세요.","bad")
    }
    closePanel();benchMenu=null;benchRun(menu.order);return
  }
  if(kind==="benchSource"){
    menu.box=menu.sources[i]||null;menu.count=1
  }else menu.count=i;
  openCraft();
  if(kind==="benchSource"){
    var list=$s("invRecipes");
    list.querySelector(".sel").scrollIntoView({block:"nearest"});
    list.nextElementSibling.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"nearest"})
  }
}
function benchSources(){
  var m=benchMenu;
  var buttons=[null].concat(m.sources).map(function(o,i){
    var label=o?"+ "+panName(o):"가방만";
    if(o&&m.sources.some(function(a){return a!==o&&panName(a)===panName(o)}))label+=" "+i;
    return '<button data-a="benchSource" data-i="'+(i-1)+'" aria-pressed="'+(o===m.box)+'">'+escH(label)+'</button>'
  }).join("");
  return '<div class="bench-from"><div class="bench-line svscroll">'+buttons+'</div><small>'+
    (m.box?'가방 우선 · 부족한 재료만 꺼냅니다. 물통과 액체 제외':m.sources.length?'수색한 곳을 선택하면 재료를 함께 씁니다.':'수색을 마친 보관함 곁에서 재료를 더 쓸 수 있어요.')+'</small></div>'
}
function benchButtons(r,ok,n,max){
  var qty=r.place?"":'<div class="bench-line">'+[1,3,BENCH_LIMIT].map(function(q){
    var label=q===BENCH_LIMIT?"최대 "+max+"회":q+"회";
    return '<button data-a="benchCount" data-i="'+q+'" aria-pressed="'+(benchMenu.count===q)+'"'+(q!==1&&(q===BENCH_LIMIT?max<2:max<q)?" disabled":"")+'>'+label+'</button>'
  }).join("")+'</div>';
  return qty+'<button class="bt p w" data-a="make" data-i="'+CRS+'"'+(ok?'':' disabled')+'>'+
    (ok?(r.place?"설치":r.cat==="c"?"요리":"만들기")+(r.place?"":" ×"+r.n*n)+" · "+(Math.round(r.t*n*10)/10)+"초":"준비물을 확인하세요")+'</button>'
}


/* A committed attack has one origin, bearing and footprint. The floor
   warning and the instant of contact both read this same snapshot. */
var closeAttacks={
  shade:  {wind:.52,half:.73},
  runner: {wind:.43,half:.54},
  brute:  {wind:.76,half:.97},
  whisper:{wind:.55,half:.70},
  archer: {wind:.50,half:.62}
};
function contactReach(e){return ET[e.t].r+(e.t==="brute"?.87:.67)}
function contactAlert(e){
  waitSpeed=1;
  if(P.sleep)wake(e.nocking?"활시위 소리에 잠이 깼어요!":"바로 옆에서 인기척이 나요!");
  if(PANEL==="bag")closePanel()
}
function contactHits(c,e){
  var dx=P.x-c.x,dy=P.y-c.y;
  return hyp(dx,dy)<=c.r&&Math.abs(angD(Math.atan2(dy,dx),c.a))<=c.half&&
    meleeClear(c.x,c.y,P.x,P.y)&&meleeClear(e.x,e.y,P.x,P.y)
}
function contactHold(e,dt,pd){
  e.grab-=dt;e.cd-=dt;
  if(pd>contactReach(e)||!meleeClear(e.x,e.y,P.x,P.y)||G.over)e.grab=0;
  if(e.grab>0&&e.cd<=0){e.at=.3;hurtP(e,1);e.grab=0}
  if(e.grab<=0){e.grab=P.grabT=0;e.cd=Math.max(e.cd,1)}
}
function contactMelee(e,dt,dx,dy,pd,inReach,spd){
  if(e.at>0||G.over)return true;
  var c=e.contact;
  if(c){
    e.fa=c.a;e.wind=Math.max(0,e.wind-dt);
    if(e.wind<=1e-6){
      e.wind=0;e.contact=null;e.cd=e.t==="brute"?1.55:1.13;e.at=.30;
      if(contactHits(c,e))hurtP(e,false,null,c.grab);
      else if(pd<5)sfxAt("swing",e.x,e.y,.63)
    }
    return true
  }
  if(!e.seen||e.cd>0){e.lunge=0;return false}
  var a=Math.atan2(dy,dx);
  if(inReach){
    e.lunge=0;
    if(Number.isFinite(e.fa)&&Math.abs(angD(e.fa,a))>.74){
      faceTo(e,a,dt*1.6);return true
    }
    var spec=closeAttacks[e.t];
    e.swipes=(e.swipes||0)+1;
    var grab=e.t!=="archer"&&e.t!=="runner"&&e.swipes%2===0&&!(P.grabT>0);
    e.aim=e.fa=a;
    e.contact={x:e.x,y:e.y,a:a,r:contactReach(e),half:grab?.50:spec.half,grab:grab};
    e.windMax=e.wind=spec.wind+(grab?.18:0);
    contactAlert(e);
    foleyPlay(grab?"breath":e.t==="archer"?"boot":"drag",e.x,e.y,.94,
              e.t==="brute"?.68:grab?.91:1.18,"windup",.12);
    return true
  }
  // One short step on the initial bearing. A dash cannot turn into a hit.
  if(e.lunge>0){
    var step=spd*2.4*Math.min(dt,e.lunge),u=Math.cos(e.dashA),v=Math.sin(e.dashA);
    e.lunge-=dt;
    if(dx*u+dy*v<0||hitsSolid(e.x+u*step,e.y+v*step,ET[e.t].r))e.lunge=0;
    else moveC(e,u*step,v*step,ET[e.t].r);
    if(e.lunge<=0)e.restStep=.48;
    return true
  }
  if(e.restStep>0)e.restStep-=dt;
  else if(e.t!=="archer"&&pd>1.35&&pd<2.6&&Math.abs(angD(a,e.fa))<.56&&
          Math.random()<dt*(e.t==="runner"?1.55:e.t==="brute"?.23:.56)&&meleeClear(e.x,e.y,P.x,P.y)){
    e.lunge=.28;e.fa=e.dashA=a;sfxAt("lunge",e.x,e.y);return true
  }
  return false
}
function contactImpact(amount,from,label,blocked){
  combatImpact(P,amount,blocked?"parry":"hurt",blocked);
  var f=FX[FX.length-1];f.amount=label+(amount||"");f.from=from;f.max=.55
}
function contactDirection(f){
  var t=f.t/f.max,a=f.from,r=1.12+.27*t;
  cx.save();cx.lineCap="round";cx.globalAlpha=.98*(1-t*t);
  cx.beginPath();
  for(var i=-7;i<=7;i++){
    var g=a+i*.06,d=r+(i===0?.12:0),x=P.x+Math.cos(g)*d,y=P.y+Math.sin(g)*d;
    cx.lineTo(sx(x,y),sy(x,y)-8*Z)
  }
  cx.strokeStyle="#35140ebe";cx.lineWidth=3.9*Z;cx.stroke();
  cx.strokeStyle=f.hue;cx.lineWidth=2*Z;cx.stroke();cx.restore()
}
function contactFans(){
  for(var n=0;n<EN.length;n++){
    var e=EN[n],c=e.contact;
    if(!c||e.dead||!e.wind||e.fall>0||e.stun>0||!visE(e))continue;
    var p=clamp(1-e.wind/e.windMax,0,1),risk=contactHits(c,e),warm=e.wind>.19;
    var ink=risk?(warm?"#ffc071":"#ff6651"):"#deca95";
    cx.save();cx.lineJoin="round";cx.lineCap="round";
    var rim=new Path2D(),fan=new Path2D(),x=sx(c.x,c.y),y=sy(c.x,c.y);
    fan.moveTo(x,y);
    for(var i=-12;i<=12;i++){
      var g=c.a+i*c.half/12,u=Math.cos(g)*c.r,v=Math.sin(g)*c.r;
      var d=meleeFraction(c.x,c.y,c.x+u,c.y+v);
      var a=sx(c.x+u*d,c.y+v*d),b=sy(c.x+u*d,c.y+v*d);
      rim.lineTo(a,b);fan.lineTo(a,b)
    }
    fan.closePath();cx.globalAlpha=risk?.22+p*.21:.085;
    cx.fillStyle=c.grab?"#f88b37":"#f3431e";cx.fill(fan);
    cx.globalAlpha=risk?.94:.52;cx.strokeStyle="#2b160fd1";cx.lineWidth=2.9*Z;cx.stroke(rim);
    cx.strokeStyle=ink;cx.lineWidth=1.4*Z;cx.stroke(rim);
    cx.globalAlpha=risk?.78:.42;cx.lineWidth=.67*Z;cx.stroke(fan);
    cx.translate(x,y);cx.scale(.04+.96*p,.04+.96*p);cx.translate(-x,-y);
    cx.strokeStyle="#fff2c9";cx.lineWidth=1.1*Z;cx.stroke(rim);cx.restore()
  }
}
// Keep the escape cue in the existing two lines even while sprinting.
// The last pursuer determines when the player has actually escaped.
var pursuitOwner=null,pursuitWasHot=false,pursuitUntil=0;
function pursuitHud(){
  var hot=0,tracking=0,time=0,probe=false,notice=0;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead)continue;
    var d=hyp(e.x-P.x,e.y-P.y);
    if(e.s==="chase"&&d<24){
      if(e.seen)hot++;
      tracking++;time=Math.max(time,stealthMemory()-(e.lost||0))
    }else if(d<15){
      if(e.peek)notice=Math.max(notice,e.aw||0);
      if((e.s==="go"||e.s==="look")&&hyp(e.tx-P.x,e.ty-P.y)<7)probe=true
    }
  }
  if(pursuitOwner!==P){pursuitOwner=P;pursuitWasHot=false;pursuitUntil=0}
  if(pursuitWasHot&&!tracking)pursuitUntil=TM+1.65;
  pursuitWasHot=!!tracking;
  var title,sub,c,priority=true;
  if(hot){c="r";title="추격 중";sub=hot+"명에게 발각"}
  else if(tracking){c="cool";title="따돌리는 중";sub="남은 시간 "+(Math.ceil(time*10)/10).toFixed(1)+"초"}
  else if(notice>.06){c="y";title="눈치채는 중";sub="의심 "+Math.floor(notice*100)+"%"}
  else if(TM<pursuitUntil){c="cool";title="따돌렸어요";sub=probe?"근처 수색 중":"추격 종료"}
  else if(probe){c="y";title="주변 수색 중";sub="조용히 이동"}
  else{c="g";title="숨어 있음";sub=P.sneak?"살금살금":P.running?"달리면 들려요":"걷는 중";priority=false}
  var el=$s("svstl");if(!el)return;
  el.dataset.tracking=priority?"1":"";
  setHtml("svstl",'<b class="'+c+'">'+title+'</b><small>'+sub+'</small>')
}
// Requiring a sliver on each side of the sightline prevents a single
// diagonal pixel through a corner from exposing a hidden survivor.
function sightOpen(e,d){
  if(!stealthTrace(e.x,e.y,P.x,P.y,false))return false;
  if(d<.15)return true;
  var u=(P.y-e.y)*.075/d,v=(e.x-P.x)*.075/d;
  return !!(stealthTrace(e.x+u,e.y+v,P.x+u,P.y+v,false)&&
    stealthTrace(e.x-u,e.y-v,P.x-u,P.y-v,false))
}


/* Close combat needs room for a hand, not a zero-width line through a jamb.
   Return the first contact along a short segment. Treat both directions and
   both sides of a tile identically. Call after the attack's range check. */
function meleeFraction(x0,y0,x1,y1){
  if(!Number.isFinite(x0+y0+x1+y1))return 0;
  var h=.08,dx=x1-x0,dy=y1-y0,first=1;
  var l=Math.floor(Math.min(x0,x1)-h),r=Math.floor(Math.max(x0,x1)+h);
  var b=Math.floor(Math.min(y0,y1)-h),t=Math.floor(Math.max(y0,y1)+h);
  for(var y=b;y<=t;y++)for(var x=l;x<=r;x++){
    if(!solidXY(x,y))continue;
    var entry=0,exit=1;
    if(dx){
      var a=(x-h-x0)/dx,c=(x+1+h-x0)/dx;
      entry=Math.max(entry,Math.min(a,c));exit=Math.min(exit,Math.max(a,c))
    }
    if(dy){
      var u=(y-h-y0)/dy,v=(y+1+h-y0)/dy;
      entry=Math.max(entry,Math.min(u,v));exit=Math.min(exit,Math.max(u,v))
    }
    if(entry<=exit)first=Math.min(first,entry,.999999);
  }
  return first
}
function meleeClear(x0,y0,x1,y1){return meleeFraction(x0,y0,x1,y1)===1}
var finishReach=1.66,pushReach=1.4;
function canFinish(e,aim,half){
  if(!e||e.dead||!(e.fall>0))return false;
  var dx=e.x-P.x,dy=e.y-P.y;
  return hyp(dx,dy)<=finishReach&&Math.abs(angD(Math.atan2(dy,dx),aim))<=half&&
    meleeClear(P.x,P.y,e.x,e.y)
}
function handTrace(a,r){
  var dx=r*Math.cos(a),dy=r*Math.sin(a),t=meleeFraction(P.x,P.y,P.x+dx,P.y+dy);
  var x=P.x+t*dx,y=P.y+t*dy;
  return [sx(x,y),sy(x,y),r*t]
}
// Freeze occlusion at impact. A door closing after contact must not redraw
// the previous swing or let its trail appear through the wall.
function handStops(aim,half,r){
  var n=36,cuts=null;
  for(var i=0;i<=n;i++){
    var a=aim+half*(2*i/n-1);
    var t=meleeFraction(P.x,P.y,P.x+r*Math.cos(a),P.y+r*Math.sin(a));
    if(t<1){
      if(!cuts)cuts=new Float32Array(n+1).fill(1);
      cuts[i]=t
    }
  }
  return cuts
}
function handRadius(f,t){
  if(!f.cuts)return 1;
  var u=clamp((1+t)*.5,0,1)*(f.cuts.length-1),i=Math.floor(u),j=Math.ceil(u);
  return f.cuts[i]*(1-(u-i))+f.cuts[j]*(u-i)
}
// Test near misses against visible bodies only. Never disclose someone
// behind a wall or outside the survivor's vision cone.
function handHint(aim,arc,reach,finish){
  var dist=Infinity,msg="";
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(e.dead||!visE(e)||!!(e.fall>0)!==!!finish)continue;
    var dx=e.x-P.x,dy=e.y-P.y,gap=hyp(dx,dy)-(finish?0:ET[e.t].r);
    if(gap>=dist||gap>reach+1.15||Math.abs(angD(Math.atan2(dy,dx),aim))>Math.min(.62,arc))continue;
    dist=gap;msg=!meleeClear(P.x,P.y,e.x,e.y)?"가로막힘":gap>reach?"거리 부족":""
  }
  return msg
}
function handMiss(aim,arc,r,finishing){
  var msg=handHint(aim,arc,r,finishing);
  if(msg)P.missCue={until:TM+.46,text:msg}
}
function handSweep(aim,arc,range,hue,steady){
  var prev=null;
  for(var i=0;i<=24;i++){
    var p=handTrace(aim+arc*(i/12-1),range);
    if(prev){
      var blocked=Math.min(prev[2],p[2])<range-.002;
      cx.beginPath();cx.moveTo(prev[0],prev[1]);cx.lineTo(p[0],p[1]);
      cx.strokeStyle="#10130fac";cx.lineWidth=3;cx.stroke();
      cx.strokeStyle=blocked?"#ef9565":steady?hue:"#ede7dba9";cx.lineWidth=blocked?1.7:1.2;cx.stroke()
    }
    prev=p
  }
}


/* A projectile and its warning use one ray. A survivor's .238 world radius
   and .022 of shaft clearance determine the full width of a dangerous lane. */
var volleyRadius=.26;
function volleyLength(x,y,dx,dy,len){
  var ox=-dy*.022,oy=dx*.022;
  var result=1;
  for(var i=-1;i<=1;i++){
    var a=x+i*ox,b=y+i*oy;
    if(solidXY(Math.floor(a),Math.floor(b)))return 0;
    result=Math.min(result,strikeFraction(a,b,a+len*dx,b+len*dy))
  }
  return len*result
}
// Exact first contact with a disk. Test the entire travelled segment,
// including at low frame rates and when a shot starts next to the target.
function volleyContact(x,y,dx,dy,len,o,r){
  var ex=o.x-x,ey=o.y-y,along=ex*dx+ey*dy,cross=ex*dy-ey*dx;
  if(along < -r||along>len+r||Math.abs(cross)>r)return Infinity;
  var push=Math.sqrt(Math.max(0,r*r-cross*cross));
  if(along+push<0||along-push>len)return Infinity;
  var at=Math.max(0,along-push);
  return clearStrike(x+at*dx,y+at*dy,o.x,o.y)?at:Infinity
}
function volleyFirst(x,y,dx,dy,len,visible){
  var first=null,best=Infinity;
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(e.dead||visible&&!visE(e))continue;
    var at=volleyContact(x,y,dx,dy,len,e,ET[e.t].r+.10);
    if(at<best){best=at;first=e}
  }
  return first?{foe:first,at:best}:null
}
function volleyBearing(target,aim,guided,tx,speed,steady){
  if(!target)return aim;
  var correction=!guided||tx!=null?.14:FOCUS.touch?.075:0;
  if(!correction)return aim;
  var lead=hyp(target.x-P.x,target.y-P.y)/speed*Math.min(3,target.vel||0)*(.5+.5*steady);
  if(target.fall>0||target.stun>0)lead=0;
  var intercept=Math.atan2(target.y-P.y+target.mvy*lead,target.x-P.x+target.mvx*lead);
  return aim+clamp(angD(intercept,aim),-correction,correction)
}
function volleySpread(steady,trained){
  return (.008+.205*(1-steady)*(1-steady))*(challenge()==="story"?.62:trained?.82:1)
}
function volleyStep(f,dt){
  if(f.roman&&(!romanSurface()||G.over))return true;
  var speed=hyp(f.vx,f.vy);if(!speed)return true;
  var dx=f.vx/speed,dy=f.vy/speed,step=speed*dt;
  var stop=volleyLength(f.x,f.y,dx,dy,step);
  var first=f.roman?null:volleyFirst(f.x,f.y,dx,dy,stop,false);
  var hit=f.roman?(hiding()?Infinity:volleyContact(f.x,f.y,dx,dy,stop,P,volleyRadius)):first?first.at:Infinity;
  if(hit!==Infinity&&(stop===step||hit<stop)){
    f.x+=dx*hit;f.y+=dy*hit;
    if(f.roman){
      hurtP(f.roman,false,f);
      noise(f.x,f.y,3,f.roman.id);
    }else{
      var e=first.foe,crit=f.precision||Math.random()<.06+.1*(f.steady||0)+.02*skill("fight");
      hitE(e,Math.round(f.dmg*(crit?1.62:1)),1.08,crit,f.precision?"precision":f.am);
      if(!e.dead){
        e.stun=Math.max(e.stun,f.stun||.5);
        if(f.originX!=null){e.seen=0;e.tx=f.originX;e.ty=f.originY;e.lk=0}
      }
      dropAmmo(f,f.x,f.y,.6);noise(f.x,f.y,3.8);addXP("fight",1)
    }
    return true
  }
  if(f.roman&&!f.passed){
    var near=(P.x-f.x)*dx+(P.y-f.y)*dy;
    if(near>=0&&near<=stop){
      f.passed=true;
      var u=f.x+dx*near,v=f.y+dy*near;
      if(hyp(P.x-u,P.y-v)<1.3&&clearStrike(u,v,P.x,P.y))sfxAt("flyby",u,v,.89)
    }
  }
  if(stop<step){
    var travel=Math.max(0,stop-.002);
    f.x+=travel*dx;f.y+=travel*dy;
    if(!f.roman)dropAmmo(f,f.x,f.y,.85);
    sfxAt("tock",f.x,f.y,.7);noise(f.x,f.y,4,f.roman&&f.roman.id);
    if(VIS[I(f.x|0,f.y|0)]===VST||hyp(P.x-f.x,P.y-f.y)<2){
      FX.push({k:"shaft",x:f.x,y:f.y,t:0,max:f.am==="stone"?.21:.64,am:f.am,dx:dx,dy:dy})
    }
    return true
  }
  f.x+=step*dx;f.y+=step*dy;
  return false
}
// Place the corridor under the feet. Its endpoints respect solid cover.
// Striping and arrowheads communicate lock without relying on color alone.
function romanWarning(e){
  if(P.sleep||G.over)return;
  var dx=Math.cos(e.aim),dy=Math.sin(e.aim),locked=e.lineX!=null;
  var x=locked?e.lineX:e.x,y=locked?e.lineY:e.y;
  var dist=volleyLength(x,y,dx,dy,e.reach),start=0;
  if(dist<=.15)return;
  if(!visE(e)){
    var along=(P.x-x)*dx+(P.y-y)*dy;
    if(along<-.26||along>dist+.26||Math.abs((P.x-x)*dy-(P.y-y)*dx)>2.4)return;
    start=Math.max(0,along-3.2)
  }
  var v=volleyContact(x,y,dx,dy,dist,P,volleyRadius)!==Infinity;
  volleyLane(x+start*dx,y+start*dy,dx,dy,dist-start,locked,v,locked?1-e.wind/e.lock:0);
}
function volleyLane(x,y,dx,dy,length,locked,threat,phase){
  if(length<=0)return;
  var z=Z,ox=-dy*volleyRadius,oy=dx*volleyRadius;
  var a=sx(x,y),b=sy(x,y),u=sx(x+dx*length,y+dy*length),v=sy(x+dx*length,y+dy*length);
  var w=(ox-oy)*HW,h=(ox+oy)*HH;
  var ink=locked?threat?"#ff7150":"#e7a47e":"#ffcd79";
  cx.save();cx.globalAlpha=locked?(threat?.99:.61):.75;
  if(locked){
    cx.beginPath();cx.moveTo(a-w,b-h);cx.lineTo(u-w,v-h);cx.lineTo(u+w,v+h);cx.lineTo(a+w,b+h);cx.closePath();
    cx.fillStyle=threat?"#ee532c3b":"#ec7e5121";cx.fill();
    cx.strokeStyle=threat?"#ffaf8955":"#e59c7744";cx.lineWidth=.9;cx.stroke()
  }else cx.setLineDash([3*z,3*z]);
  cx.beginPath();cx.moveTo(a,b);cx.lineTo(u,v);
  cx.strokeStyle="rgba(35,14,7,.82)";cx.lineWidth=3;cx.stroke();
  cx.strokeStyle=ink;cx.lineWidth=1.45;cx.stroke();cx.setLineDash([]);
  var len=hyp(u-a,v-b);
  cx.translate(a,b);cx.rotate(Math.atan2(v-b,u-a));
  for(var i=0;i<2;i++){
    var at=(locked?.11+phase*.20:.16)*len+i*len*.37;
    if(at<6*z||at>len-3*z)continue;
    cx.beginPath();cx.moveTo(at-3.5*z,-2.2*z);cx.lineTo(at,0);cx.lineTo(at-3.5*z,2.2*z);
    cx.strokeStyle="#351d16";cx.lineWidth=3.4;cx.stroke();
    cx.strokeStyle=ink;cx.lineWidth=1.8;cx.stroke()
  }
  cx.restore()
}
function volleyDraw(f,x,y){
  var dx=f.vx-f.vy,dy=(f.vx+f.vy)*.5,z=Z;
  cx.save();
  // A travelling shadow ties the elevated arrow sprite to its floor contact.
  cx.translate(x,y);cx.rotate(Math.atan2(dy,dx));cx.scale(z,z);
  cx.fillStyle="#150e0b66";cx.fillRect(-9,-.65,10,1.3);cx.restore();
  cx.save();cx.translate(x,y-17*z);cx.rotate(Math.atan2(dy,dx));cx.scale(z,z);
  cx.fillStyle=f.roman?"rgba(255,116,77,.81)":"rgba(255,247,195,.46)";
  cx.beginPath();cx.moveTo(-22,0);cx.lineTo(0,-1.65);cx.lineTo(0,1.65);cx.fill();
  if(f.am==="stone"){circ(0,0,2.3,"#43382f");circ(-.5,-.75,1.36,"#f1dcbd")}
  else volleyShaft(f.roman);
  cx.restore()
}
function volleyShaft(red){
  cx.fillStyle="#422819";cx.fillRect(-14,-1.1,12,2.2);
  cx.fillStyle=red?"#ff936e":"#ffdfa4";cx.fillRect(-14,-.58,12,1.16);
  cx.beginPath();cx.moveTo(-10,0);cx.lineTo(-13,-1.85);cx.lineTo(-16,-1.85);cx.lineTo(-14,0);cx.lineTo(-16,1.85);cx.lineTo(-13,1.85);cx.fill();
  cx.fillStyle="#fff8e4";cx.beginPath();cx.moveTo(0,0);cx.lineTo(-4,-1.8);cx.lineTo(-4,1.8);cx.fill()
}
function volleyImpact(f,x,y){
  cx.save();cx.translate(x,y-17*Z);cx.rotate(Math.atan2((f.dx+f.dy)*.5,f.dx-f.dy));cx.scale(Z,Z);
  cx.globalAlpha=clamp(3*(1-f.t/f.max),0,1);
  if(f.am!=="stone"){
    cx.rotate(Math.sin(f.t*93)*.092*Math.exp(-f.t*14));volleyShaft(false)
  }
  if(f.t<.17){
    var t=f.t/.17;
    cx.globalAlpha=1-t;cx.fillStyle="#ffe1a5";
    for(var i=-1;i<=1;i++)cx.fillRect(-t*(i?5:8),i*t*6,2,1.3)
  }
  cx.restore()
}


// Decorative moonlight only. It never reveals a tile or changes stealth.
var moonCast={x:0,y:0,power:0},sillGlow=[];
function moonPath(h){
  moonCast.power=0;
  if(h>=6&&h<19||bloodNight()||wxK()||skyId()==="sDust")return;
  var angle=.78+.055*(h<6?h:h-24);
  moonCast.x=2.8*Math.cos(angle);moonCast.y=2.8*Math.sin(angle);
  moonCast.power=.39*clamp((nightK()-.5)*2,0,1)
}
// Sample both edges just inside the wall. Stop short of corners, internal
// walls and closed doors. Short paths cannot escape the room's footprint.
function sillDepth(x,y,horiz,dx,dy,b){
  x+=horiz?.5:dx>0?1:0;
  y+=horiz?dy>0?1:0:.5;
  var ax=horiz?.49:0,ay=horiz?0:.49;
  for(var i=1;i<=20;i++){
    var u=x+dx*i*.0825,v=y+dy*i*.0825;
    if(u-ax<b.x0+1||u+ax>=b.x1||v-ay<b.y0+1||v+ay>=b.y1||
       opaque(I(u-ax|0,v-ay|0))||opaque(I(u+ax|0,v+ay|0)))return (i-1)*.0825
  }
  return 1.65
}
function paneGlow(id){
  if(sillGlow[id])return sillGlow[id];
  var c=document.createElement('canvas');c.width=c.height=80;
  var q=c.getContext('2d'),g=q.createRadialGradient(40,40,1,40,40,40);
  g.addColorStop(0,id?'#d3eaff':'#ffefb8');
  g.addColorStop(.37,id?'#93c5ff80':'#ffcd7080');
  g.addColorStop(1,id?'#739eff00':'#ffbd5600');
  q.fillStyle=g;q.fillRect(0,0,80,80);
  return sillGlow[id]=c
}
// Draw in wall depth order, before nearer objects, actors, and combat cues.
// Local origin sits on the centre of the actual window pane.
function windowAir(x,y,side,px,py,b,cast){
  if(side?x!==b.x0:y!==b.y0)return;
  var moon=cast===moonCast;
  var dx=cast.x,dy=cast.y,across=side?dx:dy;
  if(across<=.14||cast.power<=.02||wxK()||skyId()==="sDust")return;
  var depth=Math.min(.87,sillDepth(x,y,!side,dx,dy,b));
  if(depth<.2)return;
  var strength=cast.power*Math.min(across,1)*Math.min(depth*2,1)*(.64+.36*visionKnown[I(x,y)]);
  var dir=side?-1:1,endX=(dx-dy)*17*depth,endY=(dx+dy)*8.5*depth+24;
  cx.save();cx.translate(px-dir*8.5*Z,py-19.75*Z);cx.scale(Z,Z);
  cx.globalAlpha=strength*1.35;
  cx.drawImage(paneGlow(moon?1:0),-21,-21,42,42);
  var light=cx.createLinearGradient(0,-6,endX,endY);
  light.addColorStop(0,moon?'#d2efff':'#fff3c4');
  light.addColorStop(.5,moon?'#a0d0ff73':'#ffdc8d73');
  light.addColorStop(1,moon?'#92bfff00':'#ffcc7900');
  cx.fillStyle=light;cx.globalAlpha=strength*.81;
  cx.beginPath();
  for(var i=0;i<3;i++){
    var u=i*4-5.65,v=u+3.32;
    cx.moveTo(dir*u,-5+u*.5);cx.lineTo(dir*v,-5+v*.5);
    cx.lineTo(endX+dir*v,endY+v*.5);cx.lineTo(endX+dir*u,endY+u*.5);cx.closePath()
  }
  cx.fill();
  if(!(stillView&&stillView.matches)){
    cx.fillStyle=moon?'#e4f9ff':'#fff9dc';
    var time=TM*.1+hash2(x,y);
    for(i=0;i<9;i++){
      var t=(time*(.58+i*.093)+i*.361)%1;
      var drift=4.8*Math.sin(i*2.4+time*5);
      cx.globalAlpha=Math.min(1,strength*2.1)*Math.sin(Math.PI*t);
      cx.fillRect(endX*t+drift,endY*t+4*Math.sin(i+time*7),.83,.83)
    }
  }
  cx.restore()
}


// Track an observed position only. Looking away or closing a door freezes
// that point immediately, even if the player keeps moving on the far side.
function loseSight(e,dt){
  e.seen=e.probes=0;
  e.lost=(e.lost||0)+dt;
  if(e.lost<stealthMemory())return;
  hordeGo(e,e.tx,e.ty,.75,0);
  e.aw=.12;e.hear=0
}
// Accumulate time the player was actually exposed. Previously the first
// glance credited an entire future sampling interval, even behind cover.
function noticePlayer(e,pd,dt){
  var tracking=e.s==="chase";
  if(!tracking&&pd>12&&!e.peek&&!e.aw)return false;
  var range=sightR(e),visible=canSee(e,pd,range);
  if(tracking){
    if(visible){
      e.lost=0;e.tx=P.x;e.ty=P.y;e.seen=1;e.probes=0
    }else loseSight(e,dt);
    return false
  }
  e.seen=0;
  if(!visible){
    stealthGlimpse(e);
    e.aw=Math.max(0,(e.aw||0)-dt*.81);
    return false
  }
  e.peek=true;e.peekX=P.x;e.peekY=P.y;
  var mode=challenge(),rate=1.18-.83*pd/range;
  var side=Math.abs(angD(Math.atan2(P.y-e.y,P.x-e.x),e.fa||0))/(FOVA[e.t]||1);
  rate*=1-.48*clamp((side-.48)/.52,0,1);
  if(P.sneak)rate*=.56;
  else if(P.running)rate*=1.36;
  if(P.mv<.1)rate*=.86;
  if(e.s==="go"||e.s==="look")rate*=1.09;
  if(pd<1.8)rate=Math.max(rate,(P.sneak?.65:1.1)+(1.8-pd)*1.45);
  rate*=mode==="story"?.8:mode==="hard"?1.14:1;
  e.aw=Math.min(1,(e.aw||0)+Math.min(dt,.067)*rate);
  return e.aw>=1
}


// A shriek is a loud report at the screamer, never a second player noise.
// Use the same source id as door strikes so patrols cannot call one another
// back indefinitely. The source attenuation in noise() also applies here.
function hordeShriek(e){
  noise(e.x,e.y,12,e.id);
}


/* A house shelf keeps its old cell, inventory, label and search history.
   Only furnished rooms get a wardrobe. Outdoor shelves remain food storage. */
function closet(o){
  if(!o||o.t!=="shelf")return false;
  var b=BL[bid[I(o.x,o.y)]];
  return !!(b&&(b.type==="house"||b.type==="home"||b.type==="inn"))
}
function furnishingName(o){return closet(o)?"옷장":OT[o.t].n}
function hidePlace(o){
  if(!o||o.t!=="bed"&&!closet(o)||inCave())return false;
  var k=I(o.x,o.y),b=BL[bid[k]];
  return !!(b&&!b.burnt&&st[k]===FURN&&OB[oid[k]]===o&&
    !(G.fires&&G.fires.some(function(f){return f.b===b.id})))
}
function hideReach(o){
  return hidePlace(o)&&bid[I(P.x|0,P.y|0)]===bid[I(o.x,o.y)]&&lootReach(o.x+.5,o.y+.5,1.75)
}
function hiding(){return !!(P&&P.haven&&G&&!G.over)}
function hideObject(){return hiding()?OB[oid[P.haven.cell]]||null:null}
function hideWitness(){
  for(var i=0;i<EN.length;i++){
    var e=EN[i];
    if(e.dead||e.fall>0||e.stun>0||e.scare>0)continue;
    var d=hyp(e.x-P.x,e.y-P.y);
    if(d>12||e.s!=="chase"&&!(e.aw>.16))continue;
    if(canSee(e,d,sightR(e)))return true
  }
  return false
}
function offerHide(o,A){
  if(!hideReach(o))return;
  var a={lb:o.t==="bed"?"침대 밑에 숨기":"옷장에 숨기",ic:"◒",hide:true,fn:function(){enterHide(o)}};
  if(chronicleIs("search")||P.sneak)A.unshift(a);else A.push(a)
}
function enterHide(o){
  if(!P||G.over||PANEL||P.sleep||P.act||hiding()||!hideReach(o))return;
  if(P.grabT>0||P.hurtT>0||P.swing>0||P.shoveT>0)return toast("조금만 더 거리를 벌리세요.");
  if(hideWitness())return toast("적이 보고 있어요. 시야를 먼저 끊으세요.","bad");
  var actor=P,k=I(o.x,o.y),bed=o.t==="bed";
  resetControls();P.fa=Math.atan2(o.y+.5-P.y,o.x+.5-P.x);
  startAct(bed?"침대 밑으로 들어가는 중":"옷장 문을 닫는 중",bed?.52:.42,function(){
    if(actor!==P||!hideReach(o)||P.grabT>0||G.over)return;
    if(hideWitness())return toast("눈이 마주쳤어요. 먼저 몸을 가리세요.","bad");
    resetControls();P.bub=null;P.run=P.lampOn=false;P.sneak=true;
    P.haven={cell:k,kind:o.t,entered:G.T};
    if(fpActive()){fpPitch=0;P.fa=Math.atan2(P.y-o.y-.5,P.x-o.x-.5)}
    foleyPlay("cloth",null,null,.68,.88,"hide",.16);
    if(!bed)foleyPlay("close",null,null,.21,.9,"cupboard",.2);
    hideRefresh()
  })
}
function hideRefresh(){
  CTT=HUDT=VT=0;findCtx();
  if(ROOT)hud()
}
function leaveHide(){
  if(!hiding())return;
  var o=hideObject();delete P.haven;fpPitch=0;
  resetControls();P.sneak=true;P.run=false;
  if(o)P.fa=Math.atan2(P.y-o.y-.5,P.x-o.x-.5);
  foleyPlay("cloth",null,null,.52,1.12,"hide",.16);
  hideRefresh()
}
// The soldier follows the ordinary raid path. Listen for a real entry,
// a check in this room and the last soldier crossing the threshold.
function hideTick(){
  var h=P.haven,o=hideObject();
  if(!o||o.t!==h.kind||!hideReach(o)){
    leaveHide();toast("여기는 더 숨을 수 없어요. 자리를 옮기세요.","bad");return
  }
  var room=bid[h.cell],level=0,troops=false,ev=chronicleEvent();
  for(var i=0;i<EN.length;i++){
    var e=EN[i];if(e.dead||e.fall>0)continue;
    var d=hyp(e.x-o.x-.5,e.y-o.y-.5),same=bid[I(e.x|0,e.y|0)]===room;
    if(!same&&d>5)continue;
    if(e.raid&&same&&ev&&ev.raid){
      troops=true;ev.shelterRoom=room;ev.shelterAt=G.T
    }
    var n=same&&d<2.05?4:same?3:d<3.8?2:1;
    if(n>level){h.boot=e.t==="archer";level=n}
  }
  if(troops&&!h.inside)waitSpeed=1;
  if(h.inside&&!troops&&ev&&ev.raid&&ev.shelterRoom===room&&!ev.passedHide){
    ev.passedHide=o.t;waitSpeed=1;
    chronicleNote((o.t==="bed"?"침대 밑에서":"옷장 안에서")+" 숨을 죽였다. 수색대가 방을 지나갔다.")
  }
  if(h.level>=3&&level<3)h.receding=G.T+GMS*3;
  h.inside=troops;h.level=level
}
function hideHud(sh){
  var active=hiding(),bar=$s("svhush");
  sh.classList.toggle("in-cover",active);
  if(!bar)return;
  bar.hidden=!active;if(!active)return;
  var h=P.haven,n=h.level||0,bed=h.kind==="bed",sound=h.boot?"군화 소리":"발소리";
  var note=n===4?"바로 앞에서 "+sound+"가 나요":n===3?h.inside?"로마군이 방 안을 살펴요":"방 안에 누군가 있어요":
    h.receding>G.T?"발소리가 멀어져요":n===2?"문밖에서 "+sound+"가 나요":n===1?"멀리서 "+sound+"가 나요":"주변이 조용해요";
  setTxt("svhushSpot",bed?"침대 밑":"옷장 안");setTxt("svhushEar",note);
  if(bar.dataset.level!==String(n))bar.dataset.level=n;
  setTxt("svhushTime",waitSpeed===1?"4배속 대기":"보통 속도");
  var el=$s("svstl");
  el.dataset.tracking="1";
  setHtml("svstl",'<b class="cool">숨죽이는 중</b><small>'+(h.inside?"수색 중":n>=3?"아주 가까움":"은신 중")+'</small>')
}
function hideControls(){
  return '<div id="svhush" hidden><div class="hush-copy"><i aria-hidden="true">'+sigil("ear")+'</i><div><b id="svhushSpot"></b><span id="svhushEar"></span></div></div>'+
    '<button data-a="pace"><span id="svhushTime"></span><kbd>T</kbd></button><button data-a="emerge">나오기<kbd>E</kbd></button></div>'
}
function hideInput(k,e,down){
  if(!hiding()||PANEL||k==="escape"||k==="o"||k==="-"||k==="+"||k==="=")return false;
  if(!e.metaKey&&!e.ctrlKey)e.preventDefault();
  if(down&&!e.repeat){
    if(k==="e")leaveHide();
    else if(k==="t")waitToggle()
  }
  return true
}


// Keep both the occupied and empty wardrobe on the village furniture palette.
// The smaller sheet has three columns. It is optional until decoding finishes.
var nookAtlas,nookDay,nookDim,nookMasks=[];
function nookImage(dim){
  if(dim?nookDim:nookDay)return dim?nookDim:nookDay;
  var c=document.createElement("canvas"),cell=OPT.low||dim?128:208;
  c.width=3*cell;c.height=cell;
  var q=c.getContext("2d");
  if(!dim&&"filter" in q)q.filter="saturate(46%) brightness(82%) contrast(127%)";
  q.drawImage(dim?nookImage(false):nookAtlas,0,0,c.width,c.height);
  if(dim||!("filter" in q)){
    q.globalCompositeOperation="source-atop";q.fillStyle=dim?"#0f191f6b":"#24262552";
    q.fillRect(0,0,c.width,c.height)
  }
  if(dim)nookDim=c;else nookDay=c;
  return c
}
// Two fixed edge masks. Leave the middle open to see the door and approaching feet.
// A bedside gap runs horizontally. A wardrobe has narrow seams at either side.
function nookMask(bed){
  var index=bed?1:0;
  if(nookMasks[index])return nookMasks[index];
  var c=document.createElement("canvas");c.width=c.height=288;
  var q=c.getContext("2d");
  if(!bed)q.transform(0,1,1,0,0,0);
  for(var side=0;side<2;side++){
    q.save();
    if(side){q.translate(288,288);q.rotate(Math.PI)}
    var shade=q.createLinearGradient(0,0,0,bed?75:69);
    shade.addColorStop(0,"#0c0808f2");shade.addColorStop(.33,"#110b08c9");
    shade.addColorStop(.48,"#19100d81");shade.addColorStop(1,"#1c141000");
    q.fillStyle=shade;q.fillRect(0,0,288,78);
    // Slivers of warm light along the wood grain, baked once.
    q.rotate((side?1:-1)*(bed?.011:.006));
    for(var n=0;n<2;n++){
      var h=(bed?11:8)+n*(bed?13:9),edge=q.createLinearGradient(0,h-3,0,h+4);
      edge.addColorStop(0,"#100d0b18");edge.addColorStop(.41,"#130d09a1");
      edge.addColorStop(.57,n?"#bb895d34":"#976e4f26");edge.addColorStop(1,"#a4754400");
      q.fillStyle=edge;q.fillRect(-3,h-3,294,7)
    }
    q.restore()
  }
  return nookMasks[index]=c
}
function nookFrame(o){
  if(!o||G.over)return;
  var still=OPT.low||stillView&&stillView.matches;
  cx.save();cx.imageSmoothingEnabled=true;
  cx.globalAlpha=still?.86:.86+.025*Math.cos(TM*2.2);
  cx.drawImage(nookMask(o.t==="bed"),0,0,CW,CH);
  cx.restore()
}
// These cues are only in the player's mix. They never enter the AI noise queue.
function nookListen(e,d){
  if(!AC||AC.state!=="running"||foleyPaused())return;
  var near=P.haven&&P.haven.level>1||e&&d<5&&e.fall<=0&&e.stun<=0;
  if(e){
    if(e.t==="archer"&&e.fall<=0&&e.stun<=0){
      foleyPlay("patrol",e.x,e.y,1.24-.071*d,.91,"enemy",.24)
    }else foleyPursuer(e,d)
  }
  foleyPlay("hush",null,null,near?.87:.54,near?1.07:.91,"heldBreath",near?1.69:3.1)
}


// Stable IDs and choice order connect returning neighbours to saved decisions.
var roadStories=[
  {id:"whiskers",name:"테온",title:"야옹거리는 항아리",art:"ejar",
    intro:"빈 항아리가 자꾸 울기에 들여다봤더니, 고양이 한 마리가 바닥에서 절 노려봅니다.",
    choices:[
      {text:"항아리를 살살 눕히기",time:3.2,xp:"carp",goods:[["ejar",1]],
        reply:"아이고, 저 발자국 좀 봐요!",
        later:"젖은 기와마다 발자국이 났지 뭡니까. 그걸 보고 빵집에서 고양이 기와만 스무 장을 사 갔어요.",
        gift:[["bread",1]]},
      {text:"우유로 꾀어 내기",time:1,cost:["milk",1],effect:"peace",xp:"fora",
        reply:"한 번에 펄쩍! 나올 줄 알았구나?",
        later:"아침마다 양젖 짜는 집 앞에 줄을 서요. 오늘은 친구도 둘 데려왔더군요.",
        gift:[["cheese",1],["milk",1]]}
    ]},
  {id:"soles",name:"마론",title:"오른발만 두 짝",art:"shoes",
    intro:"급히 피난 짐을 꾸리다가 장인어른 신을 한 짝 신고 나왔나 봐요. 둘 다 오른발이네요.",
    choices:[
      {text:"베로 왼발 감싸 주기",cost:["cloth",1],time:1.4,xp:"faith",goods:[["dates",1]],
        reply:"돌길도 거뜬하겠어요.",
        later:"장인어른은 왼발 신 두 짝을 들고 절 찾고 계셨어요. 이젠 둘 다 제 신을 신었죠.",
        gift:[["bandage",2]]},
      {text:"돌로 밑창 두드려 펴기",time:2.2,noise:8,xp:"carp",goods:[["stone",2]],
        reply:"이 정도면 왼발도 속겠죠?",
        later:"장인어른이 밑창을 보시더니 딱 한마디 하셨어요. ‘넌 절대 신 장사 하지 마라.’",
        gift:[["cloth",1]]}
    ]},
  {id:"knock",name:"레아",title:"문밖의 두 번, 한 번",art:"plank",
    intro:"남편이 잡혀간 뒤로 밤에 누가 문을 두드리면 겁이 나요. 오늘부터 우리 집에서 예배를 드리는데요.",
    choices:[
      {text:"서로 아는 장단 정하기",time:2.4,noise:5,xp:"faith",effect:"peace",
        reply:"똑똑, 쉬고, 똑. 외웠어요.",
        later:"어젯밤 그 장단이 들렸어요. 문을 열었더니 풀려난 남편이 교우들 한가운데 서 있었죠.",
        gift:[["matzo",1]]},
      {text:"문틈으로 안부 묻는 연습",time:3.1,xp:"faith",goods:[["olive",2]],
        reply:"‘평안하십니까?’ 하면 되겠죠?",
        later:"제가 평안을 묻자 문밖에서 열 사람이 한꺼번에 속삭였어요. 어찌나 웃음이 나던지요.",
        gift:[["raisins",1]]}
    ]},
  {id:"starter",name:"미라",title:"손바닥만 한 반죽",art:"flour",
    intro:"어머니가 남긴 마지막 묵은 반죽이에요. 따뜻할 때 가루를 더 먹여야 다시 부풀 텐데.",
    choices:[
      {text:"보리 가루 나눠 주기",cost:["flour",1],time:1.2,xp:"fora",goods:[["fig",1]],
        reply:"그릇 가장자리에 벌써 거품이 나요.",
        later:"아침에 눈을 뜨니 반죽이 그릇 밖으로 기어 나왔어요. 어머니 빵 냄새가 온 집에 가득했죠.",
        gift:[["bread",2]]},
      {text:"맷돌로 남은 보리 갈기",time:3.5,noise:7,xp:"fora",effect:"drink",
        reply:"돌이 꽤 무겁죠? 물 한 모금 드세요.",
        later:"보릿겨가 씹히는 빵이 됐어요. 내내 입맛이 없다던 할아버지가 한 덩이를 다 드셨답니다.",
        gift:[["bread",1]]}
    ]},
  {id:"garland",name:"야엘",title:"소리 없는 혼인 잔치",art:"pomeg",
    intro:"오늘 제 혼인날이에요. 병사들이 올까 봐 피리꾼을 돌려보냈더니 신랑이 잔뜩 풀이 죽었어요.",
    choices:[
      {text:"감람잎으로 화관 엮기",time:2.7,xp:"carp",goods:[["pomeg",1]],
        reply:"신랑 것도 하나 엮어 볼까요?",
        later:"신랑이 화관을 벗지도 않고 잠들었어요. 아침에 뺨에 잎사귀 자국이 세 줄이나 남았죠.",
        gift:[["grapes",2]]},
      {text:"작게 축복의 노래 부르기",time:2,noise:6,xp:"faith",effect:"peace",
        reply:"두 번째 소절부터는 저도 알아요.",
        later:"담 너머에서 낮은 목소리가 화음을 넣었어요. 알고 보니 돌아갔던 피리꾼이었대요.",
        gift:[["honey",1]]}
    ]},
  {id:"debt",name:"루포",title:"외상값을 지우는 날",art:"barley",
    intro:"이 골목 사람들 외상값을 다 지워 주려오. 밀랍판에 이름이 깊이 패여서 자국이 남는구려.",
    choices:[
      {text:"밀랍을 데워 문지르기",time:3.3,xp:"carp",goods:[["lentil",2]],
        reply:"이제 새 판이나 다름없군.",
        later:"빈 판에 ‘오늘 빵을 나눌 집’이라 썼소. 맨 처음 이름을 올린 이는 내게 빚이 제일 많던 이였지.",
        gift:[["bread",1]]},
      {text:"판을 쪼개 불쏘시개로 쓰기",time:1.3,noise:9,xp:"faith",effect:"meal",
        reply:"이 불로 죽을 끓입시다.",
        later:"빚문서로 쑨 죽이 제일 맛있다고들 하오. 이젠 저마다 한 줌씩 들고 와서 죽을 끓인다오.",
        gift:[["lentil",2]]}
    ]},
  {id:"sparrow",name:"에단",title:"참새 소리 내는 뱃사람",art:"stone",
    intro:"부두에 사는 뱃사람이 제 동생이에요. 형제끼리 쓰던 새 울음 신호를 제가 잊어버렸어요.",
    choices:[
      {text:"참새 소리 흉내 내기",time:1.3,noise:12,xp:"fora",goods:[["fishs",1]],
        reply:"하하, 그 소리예요! 이제 알겠어요.",
        later:"동생이 당신 흉내를 내다 물에 빠질 뻔했어요. 이젠 배에 오를 때마다 둘이 꼭 그 소리를 냅니다.",
        gift:[["salt",2]]},
      {text:"신호용 베 나누기",time:1,cost:["cloth",1],xp:"fora",goods:[["salt",1]],
        reply:"동생을 볼 때마다 흔들게요.",
        later:"그 베에 동생이 푸른 물을 들였어요. 돛대 끝에 단 작은 깃발이 바다에서도 잘 보입니다.",
        gift:[["fishs",2]]}
    ]},
  {id:"dye",name:"다말",title:"보랏빛 손",art:"cloth",
    intro:"염색 일을 끝내고 바로 모임에 갔다가 다들 손을 보랗게 만들었어요. 오늘도 손을 잡고 기도할 텐데요.",
    choices:[
      {text:"기름으로 손 닦아 주기",cost:["oil",1],time:1.5,xp:"fora",goods:[["cloth",2]],
        reply:"손금 사이까지 깨끗해졌네요!",
        later:"손이 깨끗하니 신기한가 봐요. 손바닥을 펴 보라더니 손톱 밑까지 살피는 거 있죠.",
        gift:[["obandage",1]]},
      {text:"먼저 손을 내밀어 기도하기",time:3,xp:"faith",effect:"peace",
        reply:"어머, 당신 손도 물들었잖아요.",
        later:"모두가 손을 펴고 지난번에 묻은 자국을 보여 줬어요. 제 곁에 앉겠다는 분이 둘이나 있었어요.",
        gift:[["cloth",1]]}
    ]},
  {id:"cell",name:"루키오",title:"옥문 앞의 두 그릇",art:"lentil",
    intro:"갇힌 아우가 끼니를 자꾸 옆 사람에게 내준답니다. 한 그릇 더 들여보내고 싶어요.",
    choices:[
      {text:"여분의 떡 한 덩이 건네기",cost:["bread",1],time:1,xp:"faith",goods:[["dates",2]],
        reply:"반씩 잘라 두 그릇에 담을게요.",
        later:"아우에게서 빈 그릇 두 개가 돌아왔어요. 한쪽엔 ‘잘 먹었다’, 한쪽엔 서툰 글씨로 ‘나도’라고요.",
        gift:[["cheese",1],["matzo",1]]},
      {text:"죽에 넣을 나물 다듬기",time:3.2,xp:"fora",goods:[["bitter",2]],
        reply:"이만하면 둘이 넉넉히 먹겠군요.",
        later:"아우 옆에 있던 분이 풀려나서 절 찾아왔어요. 고향에서 먹던 그 쓴 나물 맛이었다고 하더군요.",
        gift:[["tea",1]]}
    ]},
  {id:"name",name:"로사",title:"처음 써 보는 이름",art:"scroll",
    intro:"세례받은 날을 항아리에 새기려는데 제 이름을 쓸 줄 몰라요. 제 손으로 꼭 새겨 보고 싶어요.",
    choices:[
      {text:"흙바닥에 한 글자씩 써 주기",time:3.1,xp:"faith",effect:"rest",
        reply:"로, 사. 이게 정말 제 이름이에요?",
        later:"제 이름을 스무 번쯤 쓰고 나니 항아리에 자리가 없어요. 날짜를 새길 생각은 까맣게 잊었지 뭐예요.",
        gift:[["fig",2]]},
      {text:"조약돌로 글자 놓아 보기",cost:["stone",1],time:2,xp:"faith",goods:[["olive",2]],
        reply:"여기 하나만 더 놓으면 되겠네요.",
        later:"조약돌로 남편 이름도 놓아 봤어요. 남편이 제 이름을 그 옆에 놓았고요.",
        gift:[["honey",1]]}
    ]},
  {id:"echo",name:"엘람",title:"동굴에서 잃어버린 음",art:"harp",
    intro:"동굴에서 찬송을 부르면 메아리가 꼭 한 박자씩 늦어요. 제가 자꾸 거기에 맞춰 버립니다.",
    choices:[
      {text:"손뼉으로 박자 짚어 주기",time:1.8,noise:9,xp:"faith",goods:[["raisins",1]],
        reply:"아, 제 발부터 늦고 있었군요!",
        later:"이번엔 맨 뒷줄 어르신이 무릎을 두드리셨어요. 앞줄과 뒷줄이 처음으로 같이 끝났답니다.",
        gift:[["milk",1]]},
      {text:"두 편으로 나눠 노래 주고받기",time:3.5,noise:3,xp:"faith",effect:"peace",
        reply:"메아리가 한 소절을 맡는 셈이네요.",
        later:"어젠 맨 끝 소절에 낯선 목소리가 섞였어요. 길을 잃었던 일행이 노랫소리를 따라왔답니다.",
        gift:[["dates",2]]}
    ]},
  {id:"lampstand",name:"나단",title:"아내가 앉던 의자",art:"nails",
    intro:"아내가 세상을 떠난 뒤로 아내 의자를 늘 들고 다녔소. 오늘은 다리 하나가 또 빠졌구려.",
    choices:[
      {text:"못을 박아 다리 고정하기",cost:["nails",1],time:1.6,noise:8,xp:"carp",goods:[["cloth",1]],
        reply:"이젠 흔들리지 않는구려.",
        later:"어제 모임에 지팡이 짚은 분이 오셨소. 아내가 늘 그랬듯 나도 제일 좋은 자리를 내드렸다오.",
        gift:[["cake",1]]},
      {text:"앉아서 아내 이야기 듣기",time:3.5,xp:"faith",effect:"rest",
        reply:"그 사람은 무화과를 참 좋아했소.",
        later:"부서진 의자로 작은 상을 만들었소. 그 위에 아내가 좋아하던 무화과를 담아 길손들과 나눴지.",
        gift:[["fig",3]]}
    ]}
];

/* One road story at a time. Only plain data is saved, including the deck,
   the visitor's current position and the choice they will remember. */
function roadState(){
  return G.ev.roads||(G.ev.roads={deck:[],count:0,next:1,walk:0})
}
function roadStory(v){return v&&roadStories.find(function(t){return t.id===v.id})}
function roadRandom(n){return mulberry(G.seed^0x2e0aa8c7^Math.imul(n+1,0x354a143f))}
function roadDeal(s,rnd){
  var pool=roadStories.filter(function(t){return !s.deck.includes(t.id)});
  if(!pool.length){
    var prev=s.deck[s.deck.length-1];
    pool=roadStories.filter(function(t){return t.id!==prev});s.deck=[]
  }
  var id=pool[Math.floor(rnd()*pool.length)].id;
  s.deck.push(id);s.count++;
  return id
}
function roadReserved(k){
  var v=G&&G.ev&&G.ev.roads&&G.ev.roads.visit;
  return !!(v&&!inCave()&&(countryCell(v)===k||countryCell(v.goal)===k))
}
function roadOpen(x,y){
  if(!districtFree(x,y))return false;
  var k=I(x,y);
  if(districtReserved(k)||growReserved(k)||codexReserved(k)||settlersReserved(k)||
     countryCell(caveMouth())===k||districtSprites.some(function(p){return p.k===k}))return false;
  for(var i=0;i<4;i++)if(isDoorish(st[I(x+D8[i][0],y+D8[i][1])]))return false;
  return true
}
function roadSide(rnd){
  // Prefer open streets a little ahead. Approach along a free tile, avoiding
  // the player's route, work sites, other visitors and waiting raiders.
  var best=null,score=Infinity,cos=Math.cos(P.fa),sin=Math.sin(P.fa);
  var err=errandCurrent(),j=G.ev.camp;
  for(var x=(P.x|0)-7;x<=(P.x|0)+7;x++)for(var y=(P.y|0)-7;y<=(P.y|0)+7;y++){
    var dx=x+.5-P.x,dy=y+.5-P.y,d=hyp(dx,dy),fwd=(dx*cos+dy*sin)/d;
    if(d<3.9||d>6.6||fwd<-.05||!inb(x,y))continue;
    var k=I(x,y);
    if(VIS[k]!==VST||!roadOpen(x,y)||!meleeClear(P.x,P.y,x+.5,y+.5))continue;
    var value=(fl[k]===DIRT||fl[k]===ROAD?0:2.7)+Math.abs(d-5)+1.5*(1-fwd)+rnd()*2;
    if(value>=score||err&&hyp(x+.5-err.point.x,y+.5-err.point.y)<3.5)continue;
    if(j&&j.crew.some(function(m){return hyp(x+.5-m.x,y+.5-m.y)<3}))continue;
    if(EN.some(function(e){return !e.dead&&hyp(x+.5-e.x,y+.5-e.y)<4.5}))continue;
    score=value;best={x:x+.5,y:y+.5}
  }
  if(!best)return null;
  var p={x:best.x,y:best.y,goal:best};
  for(var i=0;i<4;i++){
    var x=best.x+D8[i][0],y=best.y+D8[i][1];
    if(hyp(x-P.x,y-P.y)>hyp(p.x-P.x,p.y-P.y)&&roadOpen(x|0,y|0)&&VIS[I(x|0,y|0)]===VST){
      p.x=x;p.y=y
    }
  }
  p.origin={x:p.x,y:p.y};return p
}
function roadCurrent(){
  var s=G&&G.ev.roads,v=s&&s.visit;
  return v&&!G.over&&!inCave()&&G.T<v.end&&!chronicleIs("search")?v:null
}
function roadNear(v){
  return !!(v&&!v.leaving&&!P.act&&!P.sleep&&!hiding()&&!(P.grabT>0)&&
    hyp(P.x-v.x,P.y-v.y)<1.88&&meleeClear(P.x,P.y,v.x,v.y))
}
function roadLeave(s,v){
  var world=inCave()?caveTop:G.ev;
  if(world.pin&&world.pin.road===v.key){delete world.pin;journeyNav=null}
  if(P.act&&P.act.road===v)cancelAct("이웃이 길을 떠났어요.");
  // A missed reunion gets another chance. After that, word travels by
  // letter so that one unanswered meeting cannot monopolise the street.
  if(v.choice!=null&&s.back&&!chronicleIs("search")&&roadStory(v)){
    if(s.back.retry){
      var t=roadStory(v);
      chronicleNote(t.name+"의 전갈 · “"+t.choices[v.choice].later+"”");s.back=null
    }else s.back.retry=true
  }
  s.visit=null;CTT=HUDT=0
}
function roadTick(dt){
  var s=G.ev.roads,v=s&&s.visit;
  if(v){
    if(v.leaving)v.leaving-=dt;
    if(G.T>=v.end||v.leaving<=0||chronicleIs("search")||!roadStory(v)){
      roadLeave(s,v);return
    }
    if(inCave()||P.sleep||hiding())return;
    v.age+=dt;
    var target=v.leaving?v.origin:v.goal;
    var dx=target.x-v.x,dy=target.y-v.y,d=hyp(dx,dy);
    v.walk=false;
    if(d>.001&&(v.leaving||hyp(v.x-P.x,v.y-P.y)>2.2)&&(!P.act||P.act.road!==v)&&
       !solid(countryCell(target))&&meleeClear(v.x,v.y,target.x,target.y)){
      var t=Math.min(1,dt*1.16/d);
      v.x+=dx*t;v.y+=dy*t;v.fa=Math.atan2(dy,dx);v.walk=true
    }
    return
  }
  // Measure exploration, never time spent standing still, waiting or asleep.
  if(!countryActive()||P.sleep||PANEL||hiding()||chronicleIs("search")||G.over||
     P.act||P.grabT>0||hourF()<6||hourF()>=19||bid[countryCell(P)]>=0)return;
  if(!s)s=roadState();
  if(day()<s.next||s.day===day()||!s.back&&MODES[G.mode].days&&
     (day()>=MODES[G.mode].days||s.deck.length>=roadStories.length))return;
  if(s.x!=null)s.walk+=Math.min(hyp(P.x-s.x,P.y-s.y),dt*7);
  s.x=P.x;s.y=P.y;
  var at=s.back?4:s.count?12:6;
  if(s.walk<at||s.check>G.T)return;
  s.check=G.T+3;
  if(dangerNear()||fightFocused()||P.swing>0)return;
  var rnd=roadRandom(s.count*97+day()+(s.back?891:0));
  var p=roadSide(rnd);if(!p)return;
  var id=s.back?s.back.id:roadDeal(s,rnd);
  s.day=day();s.walk=0;s.next=day()+1;
  p.id=id;p.key=id+"-"+day();p.age=0;
  p.end=Math.min(G.T+300,(day()-1)*DAYMIN+20*60);
  if(s.back)p.choice=s.back.choice;
  s.visit=p;CTT=HUDT=0;
  sfxAt("rustle",p.x,p.y,.52)
}
function roadContext(C){
  var v=roadCurrent();
  if(!roadNear(v))return;
  C.push({sc:-1.83,a:[{cell:countryCell(v),lb:roadStory(v).name+(v.choice!=null?" · 안부 묻기":" · 말 걸기"),
    ic:"◇",fn:function(){roadTalk(v)}}]})
}
function roadTap(x,y){
  var v=roadCurrent();
  if(!v||v.leaving||P.act||P.sleep||hiding()||VIS[countryCell(v)]!==VST)return false;
  if(Math.abs(x-sx(v.x,v.y))>Math.max(12,11*Z)||Math.abs(y-sy(v.x,v.y)+20*Z)>Math.max(18,23*Z))return false;
  if(roadNear(v))roadTalk(v);else walkTo(v.goal.x,v.goal.y);
  return true
}
function roadTalk(v){
  if(PANEL||v!==roadCurrent()||!roadNear(v))return;
  var t=roadStory(v),c=t.choices[v.choice],s=G.ev.roads;
  var detail=c?s.back.day+"일째 · "+c.text:"길에서 만난 사람";
  var head='<div class="err-heading">'+invArtBox(t.art)+'<div><small>'+detail+'</small><h3>'+t.name+' · '+(c?"다시 만난 날":t.title)+'</h3></div></div>';
  var choices=(c?[c]:t.choices).map(function(o,i){
    var lock=c?"":errandBlocked(o),line=c?"안부를 나누고 받기":o.text;
    var info=c?districtGoods(c.gift):[o.time+"초",o.cost?districtGoods([o.cost])+" 사용":"",o.noise?"소음 "+o.noise+"m":""].filter(Boolean).join(" · ");
    return '<button data-a="roadPick" data-k="'+v.key+'" data-i="'+i+'" '+(lock?"disabled":"")+'><b>'+line+'</b><small>'+info+'</small>'+
      (lock?'<em>'+lock+'</em>':!c&&errandReward(o)?'<span>'+errandReward(o)+'</span>':"")+'</button>'
  }).join("");
  walkTarget=null;goodsClear();sfx("page",.44);
  layer("road",'<div class="vcard svscroll err-card road-card">'+head+'<p>“'+(c?c.later:t.intro)+'”</p>'+
    '<div class="err-choices">'+choices+'</div><div class="err-footer"><span>'+chapterAt(v.end)+'까지 이 길에 머뭅니다.</span>'+
    '<button class="bt" data-a="close">나중에</button></div></div>')
}
function roadChoose(i,key){
  var v=roadCurrent();
  if(PANEL!=="road"||!roadNear(v)||v.key!==key)return;
  var t=roadStory(v),s=G.ev.roads,back=v.choice!=null;
  var c=t.choices[back?v.choice:i];
  if(!c||back&&i!==0||!back&&errandBlocked(c))return;
  var label=back?"안부 나누는 중":c.text;
  closePanel();walkTarget=null;
  startAct(label,back?.85:c.time,function(){
    if(v!==roadCurrent()||!roadNear(v))return;
    if(back){
      trailGift(c.gift);s.back=null;
      chronicleNote(t.name+" · “"+c.later+"”");
      toast(t.name+"의 선물 · "+districtGoods(c.gift),"good")
    }else{
      var lock=errandBlocked(c);if(lock)return toast(lock,"bad");
      if(c.cost)useUp(c.cost[0],c.cost[1]);
      errandBenefit(c,v);
      s.back={id:v.id,choice:i,day:day()};
      var delay=1+Math.floor(roadRandom(s.count+0x16ac)()*3);
      s.next=day()+Math.min(delay,(MODES[G.mode].days||Infinity)-day());
      chronicleNote(t.name+" · "+c.text+"　“"+c.reply+"”");
      toast(t.name+"　“"+c.reply+"”","good")
    }
    v.leaving=2.3;v.end=Math.min(v.end,G.T+11);v.walk=false;
    WCACHE=invW();sfx("pick",.55);CTT=HUDT=0;saveGame()
  },{road:v,snd:back||!c.noise?"rustle":"nail",si:.85,nz:back?0:c.noise||0})
}
function roadNews(){
  var v=roadCurrent(),s=G.ev.roads;
  if(v&&!v.leaving){
    var t=roadStory(v);
    return '<button class="road-news" data-a="roadPin">'+newsIcon("letter")+'<b>'+t.name+' · '+(v.choice!=null?"반가운 얼굴":t.title)+'</b><span>'+chapterAt(v.end)+'까지　위치 표시 ↗</span></button>'
  }
  if(!s||!s.back||chronicleIs("search"))return "";
  return '<div class="road-news">'+newsIcon("letter")+'<span>'+s.back.day+'일째에 만난 '+roadStory(s.back).name+'의 소식은 낮에 길을 걷다 들을 수 있어요.</span></div>'
}
function roadPin(){
  var v=roadCurrent();if(!v||v.leaving)return;
  pinTo(v.goal.x,v.goal.y,roadStory(v).name);
  if(G.ev.pin&&G.ev.pin.x===v.goal.x&&G.ev.pin.y===v.goal.y)G.ev.pin.road=v.key
}
function roadMarker(X,Y,note){
  var v=roadCurrent();
  if(!v||v.leaving||G.ev.pin&&G.ev.pin.road===v.key)return;
  note(X(v.x),Y(v.y),roadStory(v).name,"#b2ead0",0,-9)
}
function roadCollect(dl){
  var v=roadCurrent();
  if(v&&VIS[countryCell(v)]===VST)dl.push(v.x+v.y-.035,16,0)
}
function roadDraw(){
  var v=roadCurrent();if(!v)return;
  var x=sx(v.x,v.y),y=sy(v.x,v.y),d=hyp(P.x-v.x,P.y-v.y),t=roadStory(v);
  var face=actorFacing(v.walk?v.fa:Math.atan2(P.y-v.y,P.x-v.x));
  var tints=["rgba(64,153,172,.21)","rgba(187,122,58,.22)","rgba(80,133,83,.18)","rgba(155,82,112,.22)"];
  cx.save();cx.translate(x,y);
  cx.globalAlpha=Math.min(1,v.age*3,v.leaving?v.leaving*1.4:1)*(d<.66?.5:1);
  cx.save();cx.scale(22*Z,20.5*Z);
  actorShadow(false,false);actorSprite("town",face,v.walk?1+actorCycle(v.age*7.1,8):0,tints[roadStories.indexOf(t)%4]);
  cx.restore();
  if(!v.leaving&&d>.64){
    var label=(v.choice!=null?"다시 만난 ":"")+t.name;
    var font=clamp(7.5*Z,11,15);
    cx.translate(0,-40*Z-(OPT.low?0:1.2*Math.sin(TM*2.8)));
    cx.font="600 "+font+"px "+UIF;cx.textAlign="center";cx.textBaseline="middle";
    var width=cx.measureText(label).width+font*1.9;
    cx.fillStyle="#172722ed";
    rr(-width/2,-font*.84,width,font*1.68,font*.6);cx.fill();
    cx.beginPath();cx.moveTo(-3,font*.8);cx.lineTo(0,font*1.16);cx.lineTo(3,font*.8);cx.fill();
    cx.fillStyle=v.choice!=null?"#ffd585":"#a3e4c4";
    cx.beginPath();cx.arc(-width/2+font*.74,0,font*.18,0,Math.PI*2);cx.fill();
    cx.fillText(label,font*.3,.5)
  }
  cx.restore()
}


/* Neighbourhood scenes are part of the regular calendar. Everything mutable
   travels with the active event, so no temporary furniture enters a save. */
var streetScenes=[
  {id:"loom",min:2,name:"베 짜는 골목",aid:1,at:"market",prop:"bench",verb:"베틀 돕기",
    hint:"광장에서 북을 치듯 베틀을 돌려요. 주변 열 칸 안에선 발소리와 작업 소리가 묻혀요. 손을 보태고 베를 얻으세요.",
    goods:[["cloth",3]],after:"이웃이 방금 짠 베를 잘라 건넸어요."},
  {id:"pitchers",min:5,name:"밤새 끓인 물",aid:1,at:"inn",prop:"barrel",verb:"끓인 물 받기",
    hint:"여관 주인이 식힌 물을 내놓았어요. 목을 축이고 물통 한 개를 채우세요. 오염된 물통부터 비워 씻어 줍니다.",
    after:"마지막 한 바가지는 길 떠날 사람 몫으로 남겨 뒀어요."},
  {id:"flock",min:3,name:"방울 소리를 따라",at:"shep",prop:"lamb",verb:"가시 빼 주기",
    hint:"목자의 양이 가시덤불에 긁혔어요. 몸을 낮추고 다가가세요. 발소리에 놀라면 방울이 울려 무리가 몰려와요.",
    goods:[["cheese",1]],after:"절뚝이던 양이 어미를 찾았어요. 목자가 치즈를 건넸습니다."},
  {id:"clapper",min:7,name:"끊어진 당김줄",danger:1,at:"north",prop:"anvil",verb:"쇳조각 고정하기",
    hint:"북문 밖 망꾼이 놓친 줄에 쇳조각이 매달려 있어요. 소리를 미끼로 쓰거나 직접 가서 멈추고 못을 챙기세요.",
    goods:[["nails",5]],after:"금속이 부딪히던 소리가 멎었어요. 쓸 만한 못 다섯 개를 골랐습니다."},
  {id:"wick",min:6,name:"나루의 길잡이",aid:1,late:1,at:"dock",prop:"menorah",verb:"불씨 옮기기",
    hint:"배에서 돌아오는 이들이 길을 잃었어요. 켠 등불이나 횃불을 가져가 등잔대에 불을 옮기면 나루가 환해져요.",
    goods:[["oil",1]],after:"맞은편에서 작은 불빛이 답해 왔어요. 뱃사람들이 감람유를 두고 갔습니다."},
  {id:"pigeons",min:4,name:"비둘기의 아침상",at:"granary",prop:"bundle",verb:"보리 자루 묶기",
    hint:"곡식 창고 앞에 보리가 쏟아졌어요. 뛰어가면 새들이 흩어져요. 조용히 다가가 자루를 묶으면 남은 보리를 챙길 수 있어요.",
    goods:[["barley",4]],after:"비둘기 몫을 조금 남기고 자루를 묶었어요."},
  {id:"gear",min:11,name:"바퀴가 빠진 군수레",danger:1,at:"east",prop:"cart",verb:"화살통 풀기",
    hint:"동문 밖 수레를 찾으러 궁병들이 옵니다. 수레에 묶인 화살통을 챙기려면 순찰대를 먼저 따돌리세요.",
    goods:[["arrow",6]],after:"가죽끈을 풀어 화살 여섯 발을 빼냈어요."},
  {id:"embers",min:12,name:"남겨 둔 잔불",late:1,at:"south",prop:"campfire",verb:"불 곁에서 쉬기",
    hint:"남문 밖 야영지에 불씨가 남았어요. 가까이에서 젖은 옷을 말리고 몸을 데우거나 불을 덮고 숯불에 구운 떡을 꺼내세요.",
    other:"불 덮고 떡 꺼내기",after:"따뜻한 돌에 앉아 숨을 골랐어요. 기력이 돌아옵니다."},
  {id:"cast",min:8,name:"둑에 걸린 그물",aid:1,at:"fisher",prop:"bundle",verb:"그물 풀기",
    hint:"어부의 집 앞에 낚싯줄이 엉켜 있어요. 시간을 들여 그물을 건지거나, 매듭을 끊고 생선만 챙기세요.",
    other:"매듭 끊기",goods:[["net",1]],after:"한 올씩 풀어 그물을 건졌습니다."},
  {id:"ovens",min:15,name:"문턱에 놓인 빵",aid:1,at:"home",prop:"oven",verb:"빵 나누기",
    hint:"먼 길 떠난 이가 집 앞 화덕에 빵을 남겼어요. 이웃에게 나눠 두려움을 덜거나 긴 여행을 위해 양식으로 싸 두세요.",
    other:"여행 양식 싸기",after:"문마다 빵 한 조각을 두었어요. 두려움이 가라앉습니다."}
];
streetScenes.forEach(function(a){a.scene=true;townList.push(a)});
function streetActive(){
  if(!G||!P||!G.ev||inCave())return null;
  var e=chronicleEvent();
  return e&&e.point&&e.start<=G.T&&G.T<e.end&&chronicleDef(e.id).scene?e:null
}
function streetLocate(e){
  if(inCave()||e.point||e.done)return;
  e.point=errandFind(e,chronicleDef(e.id).at);
  if(!e.point)e.done=true;
  e.next=G.T
}
function streetLit(e){
  return e.id==="wick"&&e.collected||e.id==="embers"&&!e.covered
}
function streetMuffle(x,y){
  var e=streetActive();
  return e&&hyp(x-e.point.x,y-e.point.y)<10
}
function streetTick(e){
  if(!e.point)streetLocate(e);
  if(!e.point||e.done)return;
  var p=e.point,d=hyp(p.x-P.x,p.y-P.y);
  if(!e.collected&&(e.id==="flock"||e.id==="pigeons")&&d<3.7&&P.running&&
      !P.sleep&&los(p.x,p.y,P.x,P.y)&&!(e.startled>G.T)){
    e.startled=G.T+20;
    noise(p.x,p.y,11);sfxAt("bell",p.x,p.y,.7);
    if(!e.warned){e.warned=true;say(e.id==="flock"?"양이 놀랐어. 몸을 낮추자.":"앗, 비둘기가 날아갔어!")}
    if(e.id==="pigeons"){e.result="흩어진 새들이 마지막 낟알까지 물고 갔어요.";e.collected=true;chronicleNote(e.result)}
    CTT=0
  }
  if(e.next>G.T)return;
  e.next=G.T+32;
  if(e.id==="clapper"&&!e.collected){
    noise(p.x,p.y,18);sfxAt("bang",p.x,p.y,.85);
    if(d<14&&VIS[countryCell(p)]===VST)FX.push({k:"ring",x:p.x,y:p.y,t:0,max:.93,c:"241,158,125",r:5})
  }else if(e.id==="gear"){
    townReinforce(e,p,p,challenge()==="story"?1:2,"archer")
  }else if(e.id==="loom"&&d<12)sfxAt("bang",p.x,p.y,.32)
}
function streetAvailable(e){
  return !!(e&&e===streetActive()&&!e.collected&&!P.sleep&&!P.grabT&&!G.over&&!hiding()&&
    hyp(P.x-e.point.x,P.y-e.point.y)<1.85&&meleeClear(P.x,P.y,e.point.x,e.point.y))
}
function streetUse(e,other){
  if(!streetAvailable(e)||P.act)return;
  var a=chronicleDef(e.id),label=other?a.other:a.verb;
  function need(){
    if(e.id==="wick"&&!pLit())return "등불이나 횃불을 켜고 오세요.";
    if(e.id==="flock"&&!P.sneak)return "몸을 낮추면 양이 안심할 거예요.";
    return ""
  }
  var why=need();if(why)return say(why);
  startAct(label,e.id==="cast"?(other?.55:3.1):e.id==="gear"?2.4:1.35,function(){
    if(!streetAvailable(e)||need())return;
    e.collected=true;CTT=HUDT=VT=0;
    e.result=a.after;
    var reward=a.goods;
    switch(e.id){
      case"pitchers":
        var jar=filterTarget()||waterCont().find(function(it){return it.c<IT[it.id].cap});
        if(jar){delete jar.bad;jar.c=IT[jar.id].cap}
        P.thi=100;break;
      case"cast":
        if(other){reward=[["fish",2]];e.result="그물은 포기하고 생선 두 마리를 건졌어요."}break;
      case"embers":
        if(other){reward=[["cake",1]];e.covered=true;e.result="숯불을 덮고 구운 떡을 꺼냈습니다."}
        else P.ene=Math.min(100,P.ene+28);
        break;
      case"ovens":
        if(other){reward=[["ration",1]];e.result="빵에 치즈와 대추야자를 곁들여 쌌어요."}
        else{P.fear=Math.max(0,P.fear-42);addXP("faith",4)}
        break
    }
    if(reward)trailGift(reward);
    chronicleNote(e.result);say(e.result);sfx("craft");WCACHE=invW()
  },{nz:e.id==="gear"?(P.sneak?.55:4):1})
}
function streetContext(C){
  var e=streetActive();if(!streetAvailable(e)||P.act)return;
  var a=chronicleDef(e.id),cell=countryCell(e.point);
  var rows=[{cell:cell,lb:a.verb,ic:"✦",fn:function(){streetUse(e,false)}}];
  if(a.other)rows.push({cell:cell,lb:a.other,ic:"✦",fn:function(){streetUse(e,true)}});
  C.push({sc:-1.7,a:rows})
}
function streetTap(x,y){
  var e=streetActive();if(!e||e.collected||P.act||P.sleep)return false;
  var p=e.point;
  if(VIS[countryCell(p)]!==VST||Math.abs(x-sx(p.x,p.y))>13*Z||
      Math.abs(y-sy(p.x,p.y)+11*Z)>15*Z)return false;
  if(streetAvailable(e))streetUse(e,false);else walkTo(p.x,p.y);
  return true
}
function streetCollect(dl){
  var e=streetActive();if(!e||e.collected&&e.id==="flock")return;
  var p=e.point;
  if(VIS[countryCell(p)]===VST)dl.push(p.x+p.y-.06,18,0)
}
function streetDraw(){
  var e=streetActive();if(!e)return;
  var p=e.point,a=chronicleDef(e.id),x=sx(p.x,p.y),y=sy(p.x,p.y),d=hyp(p.x-P.x,p.y-P.y);
  var still=OPT.low||stillView&&stillView.matches,t=still?0:TM;
  var h=a.prop==="lamb"?18:Math.max(20,propSize[a.prop][1]);
  cx.save();cx.globalAlpha=d<.62?.5:1;
  if(a.prop==="lamb")drawLamb(p.x,p.y,Math.atan2(P.y-p.y,P.x-p.x),e.startled>G.T?t*6:0);
  else drawObj({t:a.prop,w:3,fuel:!e.covered?1:0},p.x|0,p.y|0,1);
  cx.save();cx.translate(x,y);cx.scale(Z,Z);
  if(e.id==="pigeons"&&(!e.collected||!still&&e.startled>G.T+15)){
    var up=e.collected?clamp(1-(e.startled-G.T-15)/5,0,1):0;
    for(var i=0;i<5;i++){
      var xx=(i%2?1:-1)*(9+4*i+up*48),yy=3-i*1.5-up*63;
      ell(xx,yy,2.8,1.78,i&1?"#95989b":"#f2e2c5");
      circ(xx+(i%2?-2.3:2.3),yy-1.6+Math.sin(t*4+i)*.9,1.26,"#ece4cf");
      if(up)ell(xx,yy-1,1.8,4.1*Math.abs(Math.cos(t*15+i)),"#ddd1ab")
    }
  }else if(e.id==="clapper"&&!e.collected){
    cx.strokeStyle="#63462c";cx.lineWidth=1.7;
    cx.beginPath();cx.moveTo(-6,0);cx.lineTo(-6,-26);cx.lineTo(4,-26);cx.stroke();
    var end=1.9+3.3*Math.sin(t*2.5);
    cx.lineWidth=.85;cx.strokeStyle="#f6d793";cx.beginPath();cx.moveTo(4,-26);cx.lineTo(end,-19);cx.stroke();
    ell(end,-18,2.4,3.1,"#af6939");h=29
  }else if(e.id==="loom"){
    cx.strokeStyle="#714327";cx.lineWidth=1.6;cx.strokeRect(-8,-24,16,15);
    for(var j=0;j<12;j++){
      cx.fillStyle=j%3?"#e3dcae":"#b46557";cx.fillRect(j*1.2-7,-23,1.08,14)
    }
    cx.fillStyle="#a97337";cx.fillRect(-8,-18+Math.sin(5*t)*3,16,1.75);h=25
  }else if(e.id==="wick"&&e.collected){
    for(var j=-1;j<2;j++){
      ell(j*4,-27,2.4,3+.4*Math.sin(8*t+j),"#f6974a");
      ell(j*4,-26.2,1.1,2,"#fffbc1")
    }
  }else if(e.id==="cast"&&!e.collected){
    cx.strokeStyle="#d7c8a2cc";cx.lineWidth=.63;
    for(var j=0;j<7;j++){
      cx.beginPath();cx.moveTo(-7+j*2,-12);cx.lineTo(j*2+3,3);
      cx.moveTo(-7+j*1.65,-12+j*2.5);cx.lineTo(5+j*1.65,-12+j*2.5);cx.stroke()
    }
  }
  cx.restore();
  if(!e.collected&&d>.5)halo(d<5?a.verb:"✦",x,y-(h+3.5)*Z,a.danger?"#ffbc90":"#ffe9ae",10);
  cx.restore()
}


/* Hand-lettered title on a shared pixel grid. Each layer is batched into
   one path per line so this still works offline with no Korean fonts. */
function harborMark(){
  var paper="#fff9e3",ink="#102d43",gilt="#ffdb51",row=["",""],light=["",""],edges=["",""],shade=["",""],waves=["",""];
  function box(x,y,w,h){return "M"+x+" "+y+"h"+w+"v"+h+"h-"+w+"Z"}
  function type(c,i,x,y){
    var d="";
    function bar(a,b,w,h){d+=box(a+x,b+y,w,h)}
    function lit(a,b,w,h){light[i]+=box(a+x,b+y,w,h||1)}
    function low(a,b,w,h){shade[i]+=box(a+x,b+y,w,h||1)}
    function side(a,b,w){edges[i]+=box(a+x,b+y,w,2)}
    function mid(a,b,w,h){waves[i]+=box(a+x,b+y,w,h)}
    function cut(a,b,w,h){d+="M"+(a+x)+" "+(b+y)+"v"+h+"h"+w+"v-"+h+"Z"}
    function ring(a,b,w,h,k,t){
      bar(a+k,b,w-2*k,h);bar(a,b+k,k,h-k*2);bar(a+w-k,b+k,k,h-k*2);
      if(k>1){bar(a+1,b+1,k-1,k-1);bar(a+w-k,b+1,k-1,k-1);
        bar(a+1,b+h-k,k-1,k-1);bar(a+w-k,b+h-k,k-1,k-1)}
      cut(a+t,b+t,w-2*t,h-2*t)
    }
    function wideA(h){bar(21,0,6,h);bar(27,Math.floor(h*.39),4,5);lit(22,1,3)}
    function narrowA(h){bar(16,0,5,h);bar(21,Math.floor(h*.39),3,4);lit(17,1,3)}
    function si(h,w){
      var mid=w>>1;
      bar(mid-3,0,6,h-mid+1);
      for(var j=1;j<=mid-2;j++){
        var step=Math.min(j,mid-3);
        bar(mid-3-step,h-mid+j,6,3);bar(mid-3+step,h-mid+j,6,3)
      }
      lit(mid-2,1,3)
    }
    if(c==="환"){
      bar(5,0,5,2);bar(0,2,14,2);
      ring(1,6,12,8,2,3);
      bar(5,14,4,3);bar(0,16,14,2);narrowA(21);
      bar(1,20,5,6);bar(1,23,20,4);lit(1,2,3);side(1,28,20);low(1,26,20)
    }else if(c==="난"){
      bar(1,1,5,13);bar(1,10,13,4);narrowA(18);
      bar(1,16,5,10);bar(1,22,20,5);lit(2,2,3);side(1,28,20);low(1,26,20)
    }else if(c==="에"){
      ring(0,2,12,22,3,4);
      bar(14,1,4,24);bar(10,10,5,4);bar(20,0,4,27);lit(21,1,2);lit(3,3,3);
      side(3,25,6);side(14,26,4);side(20,28,4);low(3,23,6);low(14,24,4);low(20,26,4)
    }else if(c==="서"){
      bar(6,1,5,9);
      for(var k=0;k<7;k++){
        bar(6-k,8+2*k,5,4);bar(6+k,8+2*k,5,4)
      }
      bar(19,0,5,27);bar(13,8,7,4);lit(7,2,3);lit(20,1,3);
      side(0,25,5);side(12,25,5);side(19,28,5);low(0,23,5);low(12,23,5);low(19,26,5)
    }else if(c==="살"){
      si(13,18);wideA(15);
      bar(1,17,26,3);bar(21,20,6,3);bar(1,23,26,3);
      bar(1,26,6,3);bar(1,29,26,4);lit(2,18,14);lit(2,30,4);
      side(1,34,26);low(1,32,26);
      mid(1,23,26,3);mid(1,26,6,3);mid(1,29,26,4)
    }else if(c==="아"){
      ring(0,2,19,29,4,6);
      wideA(33);lit(4,3,5);lit(1,6,1,5);
      side(4,32,11);side(21,34,6);low(1,28,17,2);low(4,30,11);low(21,31,6,2);
      mid(0,23,6,4);mid(13,23,6,4);mid(6,25,7,2);mid(1,27,17,3);mid(4,30,11,1);mid(21,23,6,10)
    }else if(c==="남"){
      bar(1,1,6,13);bar(1,10,18,5);wideA(17);
      bar(1,19,26,14);cut(7,24,14,4);
      lit(2,2,3);lit(2,19,14);
      side(1,34,26);low(1,31,26,2);
      mid(1,22,26,2);mid(1,24,6,4);mid(21,24,6,4);mid(1,28,26,5)
    }else if(c==="기"){
      bar(0,2,18,6);bar(12,8,6,21);bar(21,0,6,33);
      lit(1,3,10);lit(22,1,3);
      side(12,30,6);side(21,34,6);low(12,27,6,2);low(21,31,6,2);mid(12,23,6,6);mid(21,23,6,10)
    }
    row[i]+=d
  }
  Array.from("환난에서").forEach(function(c,i){type(c,0,16+27*i,[3,2,2,3][i])});
  Array.from("살아남기").forEach(function(c,i){type(c,1,4+34*i,[36,35,36,35][i])});
  function path(d,color,y,stroke,size){
    return '<path d="'+d+'" fill="'+color+'"'+(y?' transform="translate(0 '+y+')"':'')+
      (stroke?' stroke="'+stroke+'" stroke-width="'+size+'"':'')+'/>'
  }
  function letters(n,side,tone,base,shine){
    return path(row[n],ink,4,ink,4)+path(row[n],ink,0,ink,4)+
      path(edges[n],side)+path(row[n],tone,1)+path(row[n],base)+
      (n?path(waves[n],"#ffb43b"):"")+path(shade[n],tone)+path(light[n],shine)
  }
  function star(x,y,color){
    var d=box(x-1,y-5,2,10)+box(x-5,y-1,10,2)+box(x-2,y-2,4,4);
    return path(d,color,0,ink,2)+path(d,color)
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 76" role="img" aria-label="환난에서 살아남기" shape-rendering="crispEdges"><g transform="scale(1.13 1)">'+
    path(box(71,7,10,17)+box(51,32,14,4)+box(23,31,6,6)+box(40,42,15,22)+box(79,58,15,9),ink)+
    letters(0,"#33798a","#94dbe1",paper,"#fff")+
    letters(1,"#a64e33","#f58536",gilt,"#fffacb")+
    star(7,20,"#fffacb")+star(130,14,"#ffdf5c")+'</g></svg>'
}




/* Eye-level mode shares one world, inventory, clock and combat simulation
   with the isometric camera. Only how we look, steer and project is different. */
var journeyViews={
  quarter:["쿼터뷰","위에서 골목과 주변의 움직임을 살핍니다."],
  first:["1인칭","눈앞의 길만 보입니다. 화면을 끌어 뒤를 확인하세요."]
};
var fpX=0,fpY=0,fpAngle=0,fpPitch=0,fpTurn=0,fpDrag=null,fpHintUntil=0;
function fpActive(){return !!(P&&G&&profile().view==="first")}
function fpStartBearing(){
  var b=BL[G.home],best=-1;
  if(!b)return;
  for(var i=0;i<32;i++){
    var a=Math.PI*i/16,dist=0;
    for(var j=1;j<=16;j++){
      var x=P.x+Math.cos(a)*j/4,y=P.y+Math.sin(a)*j/4,k=I(x|0,y|0);
      if(st[k]===DOOR||st[k]===DOORO||st[k]===WIN){dist+=1.4;break}
      if(solid(k))break;
      dist+=.25
    }
    if(dist>best){best=dist;P.fa=a}
  }
}
function fpReset(){fpTurn=0;fpDrag=null}
function fpLook(dx,dy){
  if(!fpActive()||PANEL||G.over||P.sleep)return;
  var speed=fightFocused()?.72:1;
  P.fa=angD(P.fa+dx*speed*3.7/CW,0);
  // Looking up moves the horizon down in screen coordinates.
  fpPitch=clamp(fpPitch-dy*speed*.89/CH,-.33,.25);CTT=0
}
function fpKey(k,e,down){
  if(PANEL)return false;
  if(k==="arrowleft"||k==="arrowright"){
    var side=k==="arrowleft"?-1:1;
    if(down)fpTurn=side;else if(fpTurn===side)fpTurn=0;
    e.preventDefault();return true
  }
  if(k==="="||k==="+"||k==="-"||k==="home"){
    if(down)fpPitch=k==="home"?0:clamp(fpPitch+(k==="-"?-.05:.05),-.33,.25);
    e.preventDefault();return true
  }
  return false
}
function fpStep(dt){
  if(fpTurn&&!P.sleep){
    P.fa=angD(P.fa+fpTurn*dt*(fightFocused()?1.57:2.45),0);
    CTT=0;waitSpeed=1
  }
}
function fpProject(x,y,height){
  var dx=x-fpX,dy=y-fpY,co=Math.cos(fpAngle),si=Math.sin(fpAngle),d=dx*co+dy*si;
  if(d<=.06)return null;
  var scale=fpFocal/d;
  return {x:CW*.5+(dy*co-dx*si)*scale,y:fpHorizon+(fpEye-(height||0))*scale,d:d,scale:scale}
}
function fpFocus(){
  if(hiding()||!P)return;
  var co=Math.cos(P.fa),si=Math.sin(P.fa);
  for(var i=1;i<=22;i++){
    var x=Math.floor(P.x+co*i*.075),y=Math.floor(P.y+si*i*.075);
    if(!inb(x,y))break;
    var k=I(x,y);
    if(st[k]===FURN||isDoorish(st[k])||st[k]===TREE||st[k]===ROCK){
      if(hyp(x+.5-P.x,y+.5-P.y)<=1.75)return k;
      break
    }
    if(opaque(k))break
  }
}
function fpLanding(px,py){
  var off=Math.atan2(px-CW*.5,fpFocal),a=P.fa+off;
  var d=clamp((py<=fpHorizon?11:fpEye*fpFocal/(py-fpHorizon))*1/Math.cos(off),1,hordeRange());
  return [P.x+d*Math.cos(a),P.y+d*Math.sin(a)]
}
function fpBind(){
  function play(){
    return fpActive()&&STATE==="play"&&!PANEL&&!G.over&&!P.sleep&&!$s("svscr").classList.contains("on")
  }
  function own(e){e.preventDefault();e.stopImmediatePropagation()}
  cv.addEventListener("pointerdown",function(e){
    if(!play())return;
    own(e);au();
    var p=cvPos(e),mouse=e.pointerType==="mouse";
    if(mouse&&e.button!==0&&e.button!==2)return;
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    if(!mouse&&!hiding()&&p[0]<CW*.48&&!JS.on){
      JS.on=true;JS.id=e.pointerId;JS.ox=p[0];JS.oy=p[1];IN.jx=IN.jy=0;
      walkTarget=null;return
    }
    if(fpDrag)return;
    fpDrag={id:e.pointerId,x:p[0],y:p[1],dist:0,right:mouse&&e.button===2,time:TM,mouse:mouse};
    if(fpDrag.right&&!hiding()){FOCUS.right=true;FOCUS.angle=P.fa}
  },true);
  cv.addEventListener("pointermove",function(e){
    if(!play())return;
    own(e);
    var p=cvPos(e);
    if(JS.on&&JS.id===e.pointerId){
      var x=p[0]-JS.ox,y=p[1]-JS.oy,l=hyp(x,y);
      if(l>42){x*=42/l;y*=42/l;JS.ox=p[0]-x;JS.oy=p[1]-y}
      IN.jx=l>6?x/42:0;IN.jy=l>6?y/42:0;
      return
    }
    var d=fpDrag;
    if(!d||d.id!==e.pointerId)return;
    var dx=p[0]-d.x,dy=p[1]-d.y;d.x=p[0];d.y=p[1];d.dist+=hyp(dx,dy);
    if(d.dist>3){fpHintUntil=0;fpLook(dx,dy)}
  },true);
  function stop(e){
    if(!fpActive())return;
    if(JS.on&&JS.id===e.pointerId){
      JS.on=false;IN.jx=IN.jy=0;own(e);return
    }
    var d=fpDrag;
    if(!d||d.id!==e.pointerId)return;
    own(e);fpDrag=null;
    if(d.right){FOCUS.right=false;if(!fightFocused())FOCUS.hold=0}
    if(!play()||hiding()||e.type!=="pointerup"||d.dist>7||d.right)return;
    if(hordeAiming()){hordeTap(d.x,d.y);return}
    if(!d.mouse){
      findCtx();
      if(CTX[0]&&CTX[0].fn&&Math.abs(d.x-CW*.5)<CW*.25)pressNearby(0)
    }else combatPress(true)
  }
  cv.addEventListener("pointerup",stop,true);cv.addEventListener("pointercancel",stop,true);
  cv.addEventListener("lostpointercapture",stop,true);
  cv.addEventListener("mousedown",function(e){
    if(!play())return;
    own(e);
    if(e.button===0&&fpDrag&&fpDrag.right&&!hiding())combatPress(true)
  },true)
}
// First-person feedback is local to a play session. Player input, cooldowns
// and target selection continue at normal speed through the contact pause.
var fpBeat=null;
function fpThump(){
  return fpBeat&&fpBeat.owner===P&&fpBeat.age<.27?fpBeat:null
}
function fpStrikeBeat(target,kind,power,push){
  if(!fpActive()||!target)return;
  var dx=target.x-P.x,dy=target.y-P.y;
  fpBeat={owner:P,age:0,power:power,push:push,kind:kind,
    side:clamp((dy*Math.cos(P.fa)-dx*Math.sin(P.fa))*1.6,-1,1),
    x:target.x,y:target.y,low:kind==="down"};
  var clip=kind==="shield"?"brace":push?"palm":
    kind==="ehud"||kind==="sword"||kind==="axe"?"edge":"weight";
  foleyPlay(clip,target.x,target.y,.85+.2*power,1.16-.17*power,"contact",.064)
}
function fpKick(){
  var beat=fpThump();
  if(!beat||fpAir.still)return;
  var t=beat.age,force=Math.sin(t*63+.48)*Math.exp(-t*19)*beat.power;
  // The rendered world dips briefly. The aim ray and UI stay put.
  var k=force*CH*.012;
  cx.translate(k*(.28+beat.side),-k);
  cx.translate(CW/2,CH/2);
  var zoom=1+.019*beat.power*Math.exp(-t*18);
  cx.scale(zoom,zoom);cx.translate(-CW/2,-CH/2)
}
function fpContactMark(){
  var beat=fpThump();
  if(!beat||!beat.push||beat.age>.165||fpAir.still)return;
  var p=fpProject(beat.x,beat.y,1);
  if(!p||p.x<0||p.x>=CW||p.d>fpDepth[p.x|0]+.14)return;
  var t=beat.age/.165,a=clamp(CH/480,.8,1.5)*beat.power;
  cx.save();cx.translate(p.x,clamp(p.y,CH*.34,CH*.58));cx.scale(a,a);
  cx.lineCap="round";cx.strokeStyle=beat.kind==="shield"?"#ffde95":"#fff0d2";
  cx.globalAlpha=(1-t)*.9;cx.lineWidth=1.9-t;
  for(var i=0;i<8;i++){
    cx.rotate(Math.PI*.25);cx.beginPath();cx.moveTo(9+t*21,0);
    cx.lineTo(9+t*21+(1-t)*(i%2?7:14),.7);cx.stroke()
  }
  cx.restore()
}

function fpDraw(){
  fpAngle=P.fa;fpX=CAMX=P.x;fpY=CAMY=P.y;
  cx.save();
  try{
    cx.save();
    try{
      fpKick();fpWorld();fpSprites();fpFrames();
      if(!hiding())drawStepWaves(true)
    }finally{cx.restore()}
    fpHands();fpContactMark();
    if(hiding())drawStepWaves(true);
    if(!hiding()){fpCombat();fpField()}
    fpEdges()
  }finally{cx.restore()}
}
function fpText(text,x,y,color,size){
  cx.save();cx.textAlign="center";cx.textBaseline="middle";
  cx.font="bold "+size+"px system-ui,sans-serif";cx.lineJoin="round";
  cx.lineWidth=3.7;cx.strokeStyle="rgba(9,10,12,.84)";cx.strokeText(text,x,y);
  cx.fillStyle=color;cx.fillText(text,x,y);cx.restore()
}
function fpField(){
  var x=CW*.5,y=CH*.495,u=clamp(CH/510,.78,1.7),small=CH<440;
  if(P.sleep||G.over)return;
  var target=fightTarget(weapon(),P.fa,null,null,true,!armedForStrike());
  var color=target?"#ffa075":CTX[0]?"#ffe4a6":"#fff8ea";
  cx.save();cx.translate(x,y);cx.scale(u,u);
  if(!P.act){
    var r=fightFocused()?3+6*(1-fightSteady()):5;
    cx.beginPath();cx.arc(0,0,1.58,0,Math.PI*2);cx.fillStyle=color;cx.fill();
    if(target||fightFocused()){
      for(var i=0;i<4;i++){
        cx.moveTo(0,r);cx.lineTo(0,r+4);cx.rotate(Math.PI*.5)
      }
    }
    cx.lineWidth=3.1;cx.strokeStyle="#0b141798";cx.stroke();
    cx.lineWidth=1.25;cx.strokeStyle=color;cx.stroke()
  }
  cx.restore();
  var size=clamp(CH*.023,11,19);
  if(P.act){
    var w=Math.min(190,CW*.24);
    fpText(P.act.lb,x,y+CH*.055,"#fff1cf",size);
    cx.fillStyle="#271a16b3";cx.fillRect(x-w/2,y+CH*.092,w,4);
    cx.fillStyle="#ffd486";cx.fillRect(x-w/2,y+CH*.092,w*clamp(P.act.t/P.act.d,0,1),4)
  }
  else if(hordeAiming())fpText("돌 던질 곳 선택",x,y+CH*.08,color,size);
  else if(!target&&CTX[0]&&CTX[0].cell===fpFocus()&&CTX[0].cell!=null&&!goods)
    fpText(CTX[0].lb,x,y+CH*.071,color,size);
  if(P.bub&&P.bub.t>0&&P.bub.txt)fpText(P.bub.txt,x,CH*.7,"#fff6d6",size);
  if(JS.on){
    var dx=IN.jx*40,dy=IN.jy*40;
    circ(JS.ox,JS.oy,44,"#101b2380");circ(JS.ox+dx,JS.oy+dy,19,"#fef6ddd4")
  }
  if(performance.now()<fpHintUntil&&!P.act&&!PANEL&&!goods&&!P.hurtT&&!target&&!JS.on&&
    !dangerNear()&&!$s("svtoast").children.length){
    fpText(ROOT.classList.contains("touch")?"왼쪽 이동  ·  오른쪽 드래그로 둘러보기":"WASD 이동  ·  드래그 또는 ← → 시선  ·  E 행동",
      x,CH*(small?.34:.23),"#fff4d5",size)
  }
}
function fpEdges(){
  var hit=P.hurtT>0?Math.min(.66,P.hurtT*1.85):0,low=clamp((32-P.hp)/32,0,1)*.4;
  if(hit||low){
    var edge=cx.createRadialGradient(CW/2,CH/2,CH*.17,CW/2,CH/2,CW*.58);
    edge.addColorStop(0,"#4d060000");edge.addColorStop(1,"rgba(159,23,8,"+Math.max(hit,low)+")");
    cx.fillStyle=edge;cx.fillRect(0,0,CW,CH)
  }
  if(P.sleep){cx.fillStyle="#010410ca";cx.fillRect(0,0,CW,CH)}
}
// Positive pan always points toward the right edge of the current view.
function fpPan(dx,dy){
  return .88*(dy*Math.cos(P.fa)-dx*Math.sin(P.fa))/(hyp(dx,dy)+.35)
}
function fpSide(dx,dy){
  return (Math.round(angD(Math.atan2(dy,dx),P.fa)*4/Math.PI)+8)%8
}
function fpInFront(group){
  var cell=group.a[0].cell;
  if(cell==null)return true;
  var dx=cell%MW+.5-P.x,dy=(cell/MW|0)+.5-P.y,d=hyp(dx,dy);
  return d<.44||dx*Math.cos(P.fa)+dy*Math.sin(P.fa)>.61*d
}


// The gait clock advances in metres travelled. The exact same leg phase
// plants the foot, strikes a surface and emits a short-lived sound wave.
var gaitBook=new WeakMap(),listenState={left:0,waves:[],player:null,cave:false};
function actorScale(kind){
  return kind==="brute"?1.19:kind==="runner"?.94:kind==="whisper"?1.035:kind==="child"?.79:1
}
function smoothUnit(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function gaitFor(e){
  var g=gaitBook.get(e);
  if(!g){
    var seed=hash2(e.x*61|0,e.y*61|0);
    g={phase:.38+.54*seed+(seed>.5?1:0),seed:seed*6.28,x:e.x,y:e.y,walk:0,travel:0,
      stride:.53,angle:Number.isFinite(e.fa)?e.fa:0,down:e.fall>0||e.dead?1:0,hurt:0,clock:0,reach:0,head:0,reset:true};
    gaitBook.set(e,g)
  }
  return g
}
function listenReset(){
  listenState.left=0;listenState.waves.length=0;listenState.player=P;listenState.cave=inCave()
}
function startListening(){
  if(!P||!G||P.sleep||G.over||PANEL)return;
  if(listenState.player!==P||listenState.cave!==inCave())listenReset();
  waitSpeed=1;listenState.left=5;fpHintUntil=0;HUDT=0;listenHud()
}
function listenTick(dt){
  var l=listenState;
  if(P.sleep||G.over||l.player!==P||l.cave!==inCave()){listenReset();return}
  l.left=Math.max(0,l.left-dt);
  for(var i=l.waves.length-1;i>=0;i--){
    var w=l.waves[i];w.age+=dt;
    if(w.age>=w.duration)l.waves.splice(i,1)
  }
}
function listenHud(){
  if(!ROOT)return;
  var el=$s("svListen");if(!el)return;
  var sec=Math.ceil(listenState.left);
  el.classList.toggle("listening",sec>0);
  setTxt("svListenText",sec?"살피는 중 "+sec:"주변 살피기")
}
function footSignal(e,g,side){
  if(listenState.left<=0||e.dead||e.fall>0||e.stun>0||P.sleep||G.over)return;
  var foot=legTarget(g,side),fx=Math.cos(g.angle),fy=Math.sin(g.angle),size=actorScale(e.t);
  var x=e.x+(foot.x*fy+foot.y*fx)*size,y=e.y+(foot.y*fy-foot.x*fx)*size;
  var path=foleyPath(x,y),rain=wxK()==="rain";
  var radius=(rain?7:10)*(P.running?.77:1)*(e.t==="brute"?1.13:1);
  var distance=path.dist*(1+path.walls*.49);
  if(distance>=radius)return;
  var power=1-.64*distance/radius;
  var waves=listenState.waves;
  if(waves.length>=14)waves.shift();
  waves.push({x:x,y:y,age:0,duration:e.t==="brute"?1.18:.98,kind:e.t,blocked:path.walls>.01,power:power});
  var pitch=e.t==="brute"?.65:e.t==="runner"?1.26:e.t==="whisper"?1.09:e.t==="archer"?1:.9;
  var sound=e.t==="archer"?"boot":e.t==="runner"?"stone":e.t==="brute"?"tread":"drag";
  // Dedicated voices keep left and right footsteps distinct. No AI noise.
  foleyPlay(sound,x,y,1.12+.35*power,pitch*(side===1?1.025:.975),"listen"+e.id,.085)
}
function walkCycle(e,g,kind,dx,dy,dt,enemy){
  var dist=hyp(dx,dy),speed=dist/Math.max(.001,dt),heroDist=hyp(P.x-e.x,P.y-e.y);
  var locked=enemy&&(e.dead||e.fall>0||e.stun>0||e.grab>0||e.lunge>0||e.wind>0||Math.abs(e.kx||0)+Math.abs(e.ky||0)>.4);
  var moving=!locked&&speed>.05&&speed<6.8&&dist<.49;
  var aim=enemy&&e.nocking&&Number.isFinite(e.aim)?e.aim:enemy&&Number.isFinite(e.fa)?e.fa:
    moving?Math.atan2(dy,dx):!g.reset?g.angle:Number.isFinite(e.fa)?e.fa:
    heroDist<4.5?Math.atan2(P.y-e.y,P.x-e.x):g.seed;
  var blend=1-Math.exp(-dt*(enemy&&(e.contact||e.nocking)?24:12));
  g.angle=g.reset?aim:angD(g.angle+angD(aim,g.angle)*blend,0);
  // Residents turn their heads to greet a passerby, keeping their feet in place.
  if(!enemy){
    var look=angD(Math.atan2(P.y-e.y,P.x-e.x),g.angle);
    var glance=!moving&&heroDist<3.7&&Math.abs(look)<2.16?clamp(look,-.89,.89):0;
    g.head+=(glance-g.head)*(1-Math.exp(-dt*6))
  }
  g.reach+=((enemy&&(e.grab>0||e.lunge>0)?1:0)-g.reach)*(1-Math.exp(-dt*21));
  g.reset=false;
  g.clock+=dt;g.x=e.x;g.y=e.y;
  var wasWalking=g.walk>.08;
  g.walk+=((moving?1:0)-g.walk)*(1-Math.exp(-dt*14));
  g.hurt+=((enemy&&(e.fl>0||e.stun>0)?1:0)-g.hurt)*blend;
  var fallen=enemy&&(e.dead||e.fall>0);
  g.down=clamp(g.down+(fallen?dt*3.7:-dt*3.4),0,1);
  if(moving){
    var travel=Math.atan2(dy,dx);
    g.travel=wasWalking?angD(g.travel+angD(travel,g.travel)*blend,0):travel;
    var old=g.phase;
    g.stride+=(clamp(.35+speed*.15,.40,.674)-g.stride)*blend;
    g.phase=(old+dist/(g.stride*actorScale(kind)))%2;
    if(enemy&&Math.floor(old)!==Math.floor(g.phase))footSignal(e,g,g.phase<1?1:-1)
  }
}
// A planted sole moves backwards in local space, then lifts for the swing.
function legTarget(g,s){
  var t=(g.phase+(s>0?0:1))%2,air=Math.max(0,t-1);
  var lift=Math.sin(air*Math.PI),amt=g.walk;
  var delta=(t<1?.5-t:smoothUnit(air)-.5)*g.stride*amt;
  var dir=g.travel-g.angle;
  return {x:s*.108-Math.sin(dir)*delta*.76,y:Math.cos(dir)*delta,
    z:.085+amt*lift*(.084+.14*Math.max(0,g.stride-.46)),toe:amt*lift*(air-.58)*.72}
}

// Footfalls are anchored to a fixed spot on the floor. A second crest trails
// the first. The short vertical trace is readable even at a grazing angle.
function drawStepWaves(first){
  var waves=listenState.waves;
  if(!waves.length||!P||!G||G.over||P.sleep)return;
  var covered=hiding();
  var still=!!(stillView&&stillView.matches),low=OPT.low||still;
  var scale=clamp(Math.min(CW/780,CH/440),.82,1.7);
  var co=first?Math.cos(fpAngle):0,si=first?Math.sin(fpAngle):0;
  var tau=Math.PI*2,slots=0,shown=0,ink="#23191d";
  function stroke(light,width,alpha){
    cx.globalAlpha=alpha*.78;cx.strokeStyle=ink;cx.lineWidth=(width+2.15)*scale;cx.stroke();
    cx.globalAlpha=alpha;cx.strokeStyle=light;cx.lineWidth=width*scale;cx.stroke()
  }
  function trace(x,y,size,t,light,opacity){
    cx.beginPath();
    for(var j=-3;j<=3;j++){
      var loud=Math.max(0,1-Math.abs(j)*.29);
      var tone=still?1:.48+.52*Math.abs(Math.sin(14*t-j*1.96));
      var h=size*(1.05+tone*(.48+.52*Math.max(0,1-t*3))*(j===0?6:4.7)*loud);
      var u=x+j*3.4*size;
      cx.moveTo(u,y-h);cx.lineTo(u,y+h)
    }
    stroke(light,2.22,opacity)
  }
  // Offscreen footsteps point outwards, inside the controls and status bars.
  function bearing(x,y,t,color,alpha){
    var a=Math.atan2(y,x),slot=1<<((Math.round(a*12/tau)+12)%12);
    if(slots&slot||shown===3)return;
    slots|=slot;shown++;
    var u=Math.cos(a),v=Math.sin(a);
    var px=CW*(.5+.334*u),py=CH*(.48+v*(v>0?.27:.205));
    if(CH<460&&(px<305||px>CW-173))py=Math.max(py,128);
    if(CW<670&&px<CW*.47&&$s("svtoast")?.childElementCount)py=Math.max(py,181);
    if(CW<670&&px>CW-130)py=Math.min(py,CH-142);
    if(covered)py=Math.min(py,CH-100);
    cx.save();cx.translate(px,py);cx.rotate(a);
    var pulse=still?0:Math.min(1,t*1.35);
    for(var i=0;i<2;i++){
      cx.beginPath();
      cx.arc(-13*scale,0,(21+6*i+7*pulse)*scale,-.44,.44);
      stroke(color,1.8,alpha*(i?.58:.96))
    }
    cx.rotate(-a);trace(0,0,scale*.86,t,color,alpha);cx.restore()
  }
  function hidden(x,y,d){
    if(x<0||x>=CW||y<0||y>=CH)return false;
    if(fpDepth[x|0]+.065<d)return true;
    var room=fpRoom;
    return !!(room&&room.fDepth&&room.fDepth[(y*room.h/CH|0)*room.w+(x*room.w/CW|0)]*(d-.075)>1)
  }
  function crest(x,y,d,side,radius,blocked,light,width,alpha){
    cx.beginPath();
    if(!first){
      var rx=radius*HW*Math.SQRT2;
      cx.ellipse(x,y,rx,rx*.5,0,0,tau)
    }else{
      // A world-space circle projects asymmetrically near the screen edge.
      // Drop covered segments, except for deliberately muffled sound cues.
      var joined=false,count=low?28:46,z=(fpEye-.014)*fpFocal;
      for(var j=0;j<=count;j++){
        var theta=j*tau/count,q=d+Math.sin(theta)*radius;
        if(q<.08){joined=false;continue}
        var u=CW*.5+(side+Math.cos(theta)*radius)*fpFocal/q,v=fpHorizon+z/q;
        if(v<0||v>CH+2||u<-3||u>CW+3||!blocked&&hidden(u,v,q)){
          joined=false;continue
        }
        if(joined)cx.lineTo(u,v);else cx.moveTo(u,v);
        joined=true
      }
    }
    if(blocked)cx.setLineDash([5*scale,4*scale]);
    stroke(light,width,alpha);
    if(blocked)cx.setLineDash([])
  }
  cx.save();cx.lineJoin="round";cx.lineCap="round";
  for(var i=waves.length-1;i>=0;i--){
    var beat=waves[i],t=beat.age/beat.duration;
    if(t>=1||t<0)continue;
    var x,y,side,d,off;
    if(first){
      var dx=beat.x-fpX,dy=beat.y-fpY;
      d=dx*co+dy*si;side=dy*co-dx*si;
      off=d<=.08;
      if(!off){x=CW*.5+side*fpFocal/d;y=fpHorizon+(fpEye-.014)*fpFocal/d}
    }else{x=sx(beat.x,beat.y);y=sy(beat.x,beat.y);off=false}
    var blocked=beat.blocked||first&&!off&&hidden(x,y,d-.34);
    var power=clamp(beat.power,.35,1),heavy=beat.kind==="brute";
    var color=blocked?"#e0dcc9":beat.kind==="archer"?"#ffdc87":beat.kind==="whisper"?"#d3bcff":heavy?"#ff9569":"#ffb097";
    var alpha=(.65+.35*power)*(blocked?.81:1)*clamp(1.48-1.48*t,0,1);
    if(off||x<9||x>CW-9||y<10||y>CH-(covered?84:12)){
      if(first&&!off&&x>=9&&x<=CW-9)bearing((x-CW*.5)/CW,y>CH-(covered?84:12)?1:-1,t,color,alpha);
      else bearing(first?side:x-CW*.5,first?-d:y-CH*.5,t,color,alpha);
      continue
    }
    var maxRadius=(heavy?1.23:beat.kind==="runner"?.84:1.02)*(.77+.23*power);
    var growth=still?.71:1-(1-t)*(1-t),radius=.08+maxRadius*growth;
    if(first)radius=Math.min(radius,.64*d);
    crest(x,y,d,side,radius,blocked,color,heavy?2.55:2.05,alpha);
    if(!low&&!blocked&&t>.085){
      crest(x,y,d,side,radius*(.48+.26*t),false,"#fff2cf",1.13,alpha*.7)
    }
    if(t<.78||still){
      var size=scale*(heavy?1.3:1.18)*(blocked?.86:1);
      trace(x,y,size,t,color,alpha*(still?1:clamp((.78-t)*4,0,1)))
    }
  }
  cx.restore()
}

/* World-space furniture. All models use floor level z=0 and local +y as
   the front. Keep meshes independent of the camera and of serialized items. */
var fpFurniture=(function(){
  var library=Object.create(null),grain=null,near=.038;
  // Affine transforms are relative to the actor's forward axis. Each mesh
  // keeps one neutral pose and its own set of rigid, articulated sections.
  function point(a,x,y,z){
    return [a[0]*x+a[1]*y+a[2]*z+a[3],a[4]*x+a[5]*y+a[6]*z+a[7],a[8]*x+a[9]*y+a[10]*z+a[11]]
  }
  function pivot(x,y,z,at,rx,ry,rz){
    var c=Math.cos(rx),s=Math.sin(rx),u=Math.cos(ry),v=Math.sin(ry),a=Math.cos(rz),b=Math.sin(rz);
    var m=[a*u,a*v*s-b*c,a*v*c+b*s,0,b*u,b*v*s+a*c,b*v*c-a*s,0,-v,u*s,u*c,0];
    for(var j=0;j<3;j++)m[4*j+3]=at[j]-x*m[4*j]-y*m[4*j+1]-z*m[4*j+2];
    return m
  }
  function compose(a,b){
    var m=[];
    for(var i=0;i<12;i+=4)for(var j=0;j<4;j++)
      m[i+j]=a[i]*b[j]+a[i+1]*b[4+j]+a[i+2]*b[8+j]+(j===3?a[i+3]:0);
    return m
  }
  function tether(from,to){
    var x=to[0]-from[0],y=to[1]-from[1],z=to[2]-from[2],h=hyp(x,y);
    var m=pivot(0,0,0,from,0,Math.atan2(h,z),Math.atan2(y,x));
    m[2]=x;m[6]=y;m[10]=z;
    return m
  }
  function bowGear(m){
    for(var n of ["upperString","lowerString","arrow"]){
      m.part(n);
      m.cyl(0,0,.5,n==="arrow"?.007:.004,1,n==="arrow"?"#cc9556":"#eee0be","",4)
    }
  }
  function rig(obj){
    var e=obj.actor,kind=obj.kind,g=obj.gait,clock=g.clock,scale=actorScale(kind);
    var archer=kind==="archer",fiend=obj.enemy&&!archer,brute=kind==="brute",runner=kind==="runner",wraith=kind==="whisper";
    var still=fpAir.still,relax=still?0:Math.sin(clock*(fiend?3:2.25)+g.seed);
    var down=obj.lying?1:smoothUnit(g.down),walk=g.walk*(1-down),phase=Math.PI*g.phase;
    var stride=walk*Math.cos(phase),running=smoothUnit((g.stride-.54)/.139)*walk;
    var recovery=obj.enemy&&e.at>0?clamp(e.at/(e.shot?.42:.30),0,1):0;
    var winding=obj.enemy&&e.wind>0?clamp(1-e.wind/(e.windMax||1),0,1):0;
    var lift=smoothUnit(winding);
    var draw=archer&&(e.nocking||e.shot);
    var raise=draw?(e.shot?smoothUnit(recovery*1.28):smoothUnit(lift*2.15)):0;
    var pull=draw?(e.shot?Math.pow(recovery,19):smoothUnit((lift-.21)*1.32)):0;
    // Move from the windup into contact before the hit frame, then relax.
    var extend=smoothUnit((winding-.72)/.28);
    var ready=draw?0:smoothUnit(winding/.76)*(1-extend);
    var swipe=draw?0:Math.max(extend,smoothUnit(recovery*1.24));
    var reach=Math.max(g.reach,swipe);
    var hand=(e.swipes||0)%2?1:-1;
    var rise=walk*(.022+.034*Math.cos(2*phase)),side=.027*walk*Math.sin(phase);
    var slump=fiend?(runner?.23:brute?.14:.09):0;
    var bend=slump+.047*walk+.10*running+.26*reach-.13*ready-.23*g.hurt+.012*relax;
    var a=clamp(1.72-obj.distance,0,1);
    if(fiend&&fpEye>.95)bend+=.16*a;
    var height=.709-rise-.046*running-.07*slump-.036*g.hurt-.04*reach-.028*ready;
    if(fiend&&fpEye>.95)height-=a*(brute?.19:.09);
    var twist=hand*(.51*ready-.50*reach)+.14*stride+.5*raise;
    var base=pivot(0,0,height,[0,0,height*(1-down)+.196*down],1.565*down,0,0);
    var lean=side-.17*g.hurt;
    var b={hips:pivot(0,0,.72,[side,0,height],0,0,-stride*.085)};
    b.body=pivot(0,0,.72,[side,0,height+.007*relax],-bend,lean,twist);
    b.head=pivot(0,0,1.23,point(b.body,0,0,1.23),-.26*bend+.16*g.hurt+.026*relax,lean*.6,
        g.head-.04*stride+twist*.14+(still?0:.073*Math.sin(clock*1.4+g.seed)));
    var strings;
    for(var s=-1;s<=1;s+=2){
      var x=s*.108,hip=point(b.hips,x,0,.72),toe=legTarget(g,s);
      var spread=fiend?.028:.008;
      var vx=toe.x+s*spread-hip[0],vy=toe.y-hip[1],vz=hip[2]-toe.z;
      var depth=Math.sqrt(vx*vx+vy*vy+vz*vz),roll=-Math.atan2(vx,vz);
      // Two-link leg solve. The shin follows the knee, while the planted
      // ankle compensates for the vertical motion of the pelvis.
      var angle=Math.atan2(vy,hyp(vx,vz));
      var knee=Math.acos(clamp((depth*depth+.325*.325-.31*.31)/(.65*depth),-1,1));
      var thigh=b["thigh"+s]=pivot(x,0,.72,hip,angle+knee,roll,0);
      var mid=point(thigh,x,0,.395);
      var shin=b["shin"+s]=pivot(x,0,.395,mid,angle-Math.asin(clamp(.325*Math.sin(knee)/.31,-1,1)),roll,0);
      var foot=point(shin,x,0,.085);
      b["foot"+s]=pivot(x,0,.085,foot,toe.toe,0,-s*.09);
      var shoulder=point(b.body,s*.215,0,1.145);
      var active=hand===s||e.grab>0||e.contact&&e.contact.grab;
      var swing=-s*stride*(.40+.35*running);
      var upper=(fiend?.03:-.12)+swing+.04*relax+.22*g.hurt;
      var lower=upper+(fiend?.15:.27)+.47*running;
      var spreadArm=brute?.19:fiend?.123:.145;
      var elbowTurn=0,palmTurn=0;
      if(active){
        upper+=ready*(fiend?1.55:-.62)+reach*(fiend?1.08:1.53);
        lower+=ready*(fiend?1.78:.92)+reach*(fiend?.59:1.35);
        spreadArm+=ready*.73-reach*.08
      }else{
        upper+=.5*ready-.36*reach;lower+=.58*ready-.28*reach
      }
      if(wraith)upper+=.065;
      if(fiend&&down>0){upper*=1-.9*down;lower*=1-.9*down}
      if(archer&&s>0){
        upper+=.30*(1-walk);lower+=.46*(1-walk);
        upper+=(1.78-upper)*raise;lower+=(1.52-lower)*raise;
        spreadArm*=1-raise;elbowTurn=.18*raise;palmTurn=.22*raise
      }
      if(archer&&s<0){
        upper+=(1.4-upper)*raise;lower+=(1.82-lower)*raise;
        spreadArm+=(.33-spreadArm)*raise;
        elbowTurn=(.45+1.20*pull)*raise;
        palmTurn=-(.78+.63*pull)*raise
      }
      x=s*.215;
      var arm=b["arm"+s]=pivot(x,0,1.145,shoulder,upper,-s*spreadArm,elbowTurn);
      var elbow=point(arm,x,0,.865);
      var fore=b["fore"+s]=pivot(x,0,.865,elbow,lower,-s*spreadArm*.44,palmTurn);
      var wrist=point(fore,x,0,.61);
      b["hand"+s]=pivot(x,0,.61,wrist,lower-(fiend?.24:0),-s*.08,palmTurn);
      if(archer&&s<0)strings=wrist;
      if(archer&&s>0){
        b.bow=pivot(0,0,0,wrist,-.14*(1-raise),.94*(1-raise),-.21*(1-raise));
        var top=point(b.bow,0,-.16,.58),bottom=point(b.bow,0,-.16,-.58);
        var knot=point(b.bow,0,-.16,0);
        for(var j=0;j<3;j++)knot[j]+=(strings[j]-knot[j])*pull;
        b.upperString=tether(knot,top);b.lowerString=tether(knot,bottom);
        if(e.nocking&&raise>.45)b.arrow=tether(knot,[wrist[0],wrist[1]+.18,wrist[2]+.018])
      }
    }
    for(var name in b){
      var m=compose(base,b[name]);
      if(scale!==1)for(var i=0;i<12;i++)m[i]*=scale;
      b[name]=m
    }
    return b
  }

  // Actors and furniture use the same geometry, wall tests and depth buffer.
  // Animation data lives outside the save and never steers the AI.
  var errandAttire={ecart:"porter",enet:"porter",esmith:"guard",ebeacon:"guard",eplot:"shepherd",
    ehealer:"healer",eplanks:"porter",eshears:"shepherd",efever:"healer",ecellar:"porter",eforge:"guard",efeast:"guide"};
  var roadsideAttire={whiskers:"trader",soles:"porter",knock:"widow",starter:"healer",garland:"guide",
    debt:"trader",sparrow:"porter",dye:"guide",cell:"shepherd",name:"child",echo:"guard",lampstand:"shepherd"};
  function gatherPeople(r,co,si,f){
    var list=r.people||(r.people=[]),range=OPT.low?14:21;
    list.length=0;
    function place(e,kind,enemy,cue,standing,seat){
      if(!e||e.dead&&e.dt>=.96)return;
      var x=e.x+(seat?.5:0),y=e.y+(seat?.5:0);
      var dx=x-fpX,dy=y-fpY,d=dx*co+dy*si,side=dy*co-dx*si;
      if(d<-.83||d>range||Math.abs(side)>d+1.4)return;
      var far=Math.min(r.w,Math.ceil(r.w*.5+f*(side+1.5)/Math.max(.01,d)));
      var col=Math.max(0,Math.floor(r.w*.5+f*(side-1.5)/Math.max(.01,d)));
      if(d>1){
        while(col<far&&r.wallQ[col]*(d-.93)>1)col++;
        if(col>=far)return
      }
      var distance=hyp(dx,dy);
      if(!enemy&&distance<.29)return;
      var g=gaitFor(e);
      if(!enemy){
        var dt=clamp(frameTime,.001,.08);
        walkCycle(e,g,kind,e.x-g.x,e.y-g.y,dt,false)
      }
      var face=g.angle;
      list.push({actor:e,kind:kind,enemy:enemy,gait:g,distance:distance,cue:cue,lying:!standing,
        k:I(x|0,y|0),pose:{x:x,y:y,fx:Math.cos(face),fy:Math.sin(face)}})
    }
    for(var i=0;i<EN.length;i++)place(EN[i],EN[i].t,true,null,true);
    if(!inCave()){
      var ev=G.ev,j=ev.journey;
      if(j&&j.npc)place(j.npc,"guide",false,"#ffe799",true);
      if(ev.camp)ev.camp.crew.forEach(function(m){
        place(m,["shepherd","guard","healer"][m.id]||"porter",false,null,true)
      });
      var quest=errandCurrent(),v=roadCurrent();
      if(quest)place(quest.point,errandAttire[quest.id]||"trader",false,"#ffcf78",true);
      if(v){
        place(v,roadsideAttire[v.id]||"guide",false,!v.leaving&&(v.choice!=null?"#ffd77b":"#99f4ce"),true)
      }
      for(i=0;i<OB.length;i++){
        var o=OB[i];
        if((o.t==="npcT"||o.t==="npcW")&&oid[I(o.x,o.y)]===i)place(o,o.t==="npcT"?"injured":"widow",false,!o.done&&"#ffd893",o.t!=="npcT",true)
      }
    }
    list.sort(function(a,b){return a.distance-b.distance});
    for(i=0;i<list.length;i++){
      var item=list[i];
      item.detail=i<(OPT.low?2:5)&&item.distance<(OPT.low?3.6:5.9);
      item.mesh=model("@"+item.kind,item.detail,false)
    }
  }
  function footShadow(r,x,y,rx,ry,amount,co,si,f,hz){
    var dx=x-fpX,dy=y-fpY,d=dx*co+dy*si;
    if(d<=.12)return;
    var u=r.w*.5+(dy*co-dx*si)*f/d,v=hz+fpEye*f/d;
    var w=rx*f/d,h=ry*f/d*clamp(fpEye/d,.1,1),pix=r.main.data;
    var right=Math.min(r.w,Math.ceil(u+w)),bottom=Math.min(r.h,Math.ceil(v+h));
    for(var row=Math.max(0,Math.floor(v-h));row<bottom;row++){
      var t=(row+.5-v)/h;
      for(var col=Math.max(0,Math.floor(u-w));col<right;col++){
        var b=(col+.5-u)/w,l=1-t*t-b*b;
        if(l<=0||r.wallQ[col]*d>1)continue;
        var k=row*r.w+col,p=pix[k],strength=1-l*amount;
        pix[k]=fpRGB((p&255)*strength,((p>>8)&255)*strength,((p>>16)&255)*strength)
      }
    }
  }
  function castPeople(r,co,si,f,hz){
    gatherPeople(r,co,si,f);
    for(var i=0;i<r.people.length;i++){
      var obj=r.people[i],p=obj.pose;
      obj.bones=rig(obj);
      var down=obj.lying||obj.gait.down>.45;
      footShadow(r,p.x,p.y,down?.68:.35,down?.63:.31,.38,co,si,f,hz);
      if(down||obj.distance>7)continue;
      for(var s=-1;s<=1;s+=2){
        var sole=point(obj.bones["foot"+s],s*.108,.033,0);
        footShadow(r,p.x+sole[0]*p.fy+sole[1]*p.fx,p.y-sole[0]*p.fx+sole[1]*p.fy,
          .14,.16,clamp(.69-4*sole[2],.08,.69),co,si,f,hz)
      }
    }
  }
  function skin(obj){
    var mesh=obj.mesh,bones=obj.bones;
    for(var i=0;i<mesh.v.length;i++){
      var p=mesh.v[i],m=bones[p.bone];
      if(!m){p.inactive=true;continue}
      p.inactive=false;
      p.x=m[0]*p.bx+m[1]*p.by+m[2]*p.bz+m[3];
      p.y=m[4]*p.bx+m[5]*p.by+m[6]*p.bz+m[7];
      p.z=m[8]*p.bx+m[9]*p.by+m[10]*p.bz+m[11]
    }
    for(var i=0;i<mesh.faces.length;i++){
      var face=mesh.faces[i],m=bones[face.p[0].bone];
      if(!m)continue;
      var nx=m[0]*face.ax+m[1]*face.ay+m[2]*face.az;
      var ny=m[4]*face.ax+m[5]*face.ay+m[6]*face.az;
      var nz=m[8]*face.ax+m[9]*face.ay+m[10]*face.az;
      var inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
      face.nx=nx*inv;face.ny=ny*inv;face.nz=nz*inv
    }
  }

// Roman archer. Rest positions use a common floor, with +Y forward.
// Iron lames, madder wool, polished brass, a split leather skirt and bow.
function legionModel(m){
  var fine=m.detail,i,j,k,s,r,a,b,x,y,z;
  var red="#a52620",cinnabar="#db4831",fold="#6e191d",rim="#ffcc72",gold="#cc873f",
      iron="#69747e",steel="#98a3ab",bright="#cdd3ce",slate="#383e49",black="#251c1d",
      hide="#502a21",trim="#854126",boot="#452821",skin="#bc7050",cheek="#e19868",tan="#874330";
  var metal="metal",wool="cloth",n=fine?12:6,tau=Math.PI*2;
  function oval(x,y,z,r,sy,h,c,mat,sides,rows){m.ball(x,y,z,r,sy,h,c,mat,sides,rows)}
  function plate(x,y,z,rx,ry,h,c,mat){m.box(x,y,z,rx,ry,h,c,mat||metal)}
  function band(z,r,h,c,mat,d){
    m.lathe(0,0,[[z,r,c,mat],[z+h,r]],n,d||.78)
  }

  m.part("hips");
  // The inner tunic peeks out between the pteruges during long strides.
  m.lathe(0,0,[[.531,.208,fold,wool],[.56,.212,red,wool],[.796,.17,red,wool],[.827,0]],n,.78);
  band(.539,.215,.015,cinnabar,wool);
  if(fine){
    for(i=0;i<14;i++){
      a=tau*i/14;
      var strip=[];
      for(j=0;j<4;j++){
        b=a+(j===0||j===3?-.17:.17);
        var low=j<2;r=low?.22:.179;
        strip.push([Math.sin(b)*r,Math.cos(b)*r*.8,low?.578:.749])
      }
      m.face(strip,i%2?hide:trim,"post");
      var sx=Math.sin(a),sy=Math.cos(a);
      m.face([[.218*sx-.01*sy,.175*sy+.01*sx,.608],[.218*sx,.175*sy,.623],
        [.218*sx+.01*sy,.175*sy-.01*sx,.608],[.218*sx,.175*sy,.593]],rim,metal)
    }
  }
  if(fine)m.lathe(0,0,[[.73,.176,hide],[.744,.19,trim],[.752,.19,hide],[.809,.187,gold,metal],[.816,.183]],n,.84);
  else band(.73,.19,.082,hide,"post",.84);
  plate(0,.162,.779,.093,.025,.068,gold);
  if(fine){
    plate(0,.176,.78,.065,.009,.043,slate);
    plate(0,.183,.78,.03,.008,.023,rim);
    for(s=-1;s<=1;s+=2)plate(s*.092,.139,.777,.018,.022,.06,rim)
  }

  m.part("body");
  m.cyl(0,0,1.225,.088,.147,skin,null,7);
  m.lathe(0,0,[[.756,.162,slate],[.84,.185,iron,metal],[1.1,.221,iron,metal],[1.191,.18,fold,wool],[1.214,.083]],n,.76);
  if(fine){
    for(i=0;i<5;i++){
      z=.81+i*.059;r=.19+i*.009;
      m.lathe(0,0,[[z,r,slate],[z+.004,r+.005,bright,metal],[z+.014,r+.005,iron,metal],[z+.06,r+.004]],n,.76)
    }
  }else{
    for(i=0;i<3;i++)band(.83+.088*i,.196+.014*i,.021,steel,metal)
  }
  // Flared collar. Twin suspension straps across the upper breast.
  m.lathe(0,0,[[1.104,.232,steel,metal],[1.168,.22,iron,metal],[1.196,.141,red,wool],[1.206,.084]],n,.78);
  for(s=-1;s<=1;s+=2){
    if(fine)m.beam(s*.081,.167,.939,s*.126,.149,1.153,.019,hide,"post",5,.023);
    if(fine)plate(s*.11,.176,1.086,.042,.02,.05,gold);
    if(fine){
      plate(s*.11,.19,1.088,.025,.01,.026,rim);
      m.beam(s*.09,-.157,.917,s*.123,-.146,1.15,.019,hide,"post",5,.024);
      m.beam(s*.118,.15,1.144,s*.139,.01,1.187,.021,trim,null,5)
    }
  }
  m.lathe(0,0,[[1.168,.157,fold,wool],[1.188,.19,red,wool],[1.215,.163,cinnabar,wool],[1.241,.096]],n,.93);
  // Knot and two scarf ends, layered in front of the armour.
  m.face([[-.131,.17,1.194],[-.075,.188,1.174],[-.17,.19,1.026],[-.225,.171,1.068]],red,wool);
  if(fine){
    m.face([[-.113,.184,1.18],[-.052,.181,1.176],[-.051,.194,1.107],[-.092,.196,1.127]],cinnabar,wool);
    oval(-.1,.161,1.178,.052,.04,.046,red,wool,7,3);
    plate(0,.179,1.134,.061,.021,.045,gold);
    plate(0,.195,1.137,.022,.011,.019,rim)
  }
  // The quiver projects over the draw shoulder.
  function q(j,r,c){
    var x=.109-.254*j,z=.755+.496*j;
    m.beam(x,-.213,z,x-.01,-.213,z+.021,r,c,metal,8)
  }
  m.beam(.109,-.213,.755,-.145,-.213,1.251,.061,hide,"post",fine?10:6,.088);
  if(fine)q(.94,.092,gold);
  if(fine){q(.049,.069,gold);q(.728,.088,trim)}
  for(i=0;i<(fine?5:3);i++){
    x=-.19+i*(fine?.023:.046);y=-.216+.037*Math.cos(i*2.43);
    z=1.39+(i%3)*.043;
    var dx=-.082+(i-2)*.016;
    m.beam(x,y,1.202,x+dx,y,z,.0075,"#d9a164","wood",4);
    m.face([[x+dx,y,z],[x+dx-.021,y,z-.009],[x+dx+.008,y,z-.085],[x+dx+.046,y,z-.089]],
      i%2?cinnabar:"#fff3d5",wool);
    if(fine)m.face([[x+dx,y-.009,z],[x+dx,y+.014,z],[x+dx+.046,y+.014,z-.091],[x+dx+.046,y-.011,z-.089]],i%2?red:"#e8dbc1",wool)
  }

  m.part("head");
  // Face. A flat brow, deep eyes, wedge nose, a close-cut beard and moustache.
  m.lathe(0,.009,[[1.212,0,black],[1.23,.07,black],[1.276,.11,"#442723"],
    [1.307,.121,skin],[1.387,.127,cheek],[1.446,.118,tan],[1.48,0]],n,1.038);
  for(s=-1;s<=1;s+=2){
    function eye(x,z,d){return [s*x,.151-.29*x+d,z]}
    m.face([eye(.011,1.366,0),eye(.085,1.377,0),eye(.077,1.344,0),eye(.025,1.344,0)],"#442222");
    m.face([eye(.021,1.362,.002),eye(.075,1.37,.002),eye(.068,1.349,.002),eye(.026,1.349,.002)],"#fff1d0");
    m.face([eye(.034,1.365,.005),eye(.058,1.368,.005),eye(.055,1.348,.005),eye(.034,1.348,.005)],black);
    m.face([eye(.007,1.38,.005),eye(.078,1.403,.005),eye(.091,1.387,.005),eye(.015,1.365,.005)],black);
    if(fine){
      m.face([eye(.043,1.362,.007),eye(.051,1.363,.007),eye(.05,1.356,.007),eye(.043,1.356,.007)],"#ffeed3");
      m.face([eye(.025,1.342,.001),eye(.075,1.342,.001),eye(.081,1.321,.001)],cheek);
      m.beam(s*.006,.14,1.296,s*.059,.111,1.28,.013,"#35201a",null,5,.008)
    }
  }
  m.face([[-.014,.137,1.38],[0,.173,1.317],[.014,.137,1.38]],"#f3ad72");
  m.face([[0,.173,1.317],[.014,.137,1.38],[.027,.131,1.311]],skin);
  m.face([[0,.173,1.317],[-.014,.137,1.38],[-.027,.131,1.311]],cheek);
  m.face([[0,.173,1.317],[.027,.131,1.311],[0,.134,1.303],[-.027,.131,1.311]],tan);
  plate(0,.126,1.275,.072,.012,.011,black,"cloth");
  if(fine)plate(0,.125,1.263,.047,.011,.012,skin,"cloth");

  // Iron helmet and flaring neck guard. Brass cheek rims frame the eyes.
  m.lathe(0,-.009,[[1.388,.132,slate],[1.412,.163,gold,metal],[1.438,.161,iron,metal],
    [1.507,.135,steel,metal],[1.551,.078,steel,metal],[1.565,0]],n,1.055);
  plate(0,-.136,1.357,.252,.092,.05,iron);
  plate(0,-.178,1.34,.255,.019,.018,gold);
  plate(0,.157,1.415,.246,.056,.021,rim);
  for(s=-1;s<=1;s+=2){
    m.face([[s*.15,.077,1.418],[s*.093,.119,1.396],[s*.064,.126,1.254],[s*.125,.06,1.276]],steel,metal);
    m.face([[s*.154,.078,1.418],[s*.126,.061,1.275],[s*.127,-.055,1.315],[s*.146,-.052,1.412]],iron,metal);
    m.beam(s*.094,.122,1.405,s*.068,.129,1.251,.01,gold,metal,5);
    if(fine){
      m.beam(s*.068,.129,1.251,s*.126,.06,1.275,.008,gold,metal,5);
      m.beam(s*.115,.105,1.379,s*.125,.12,1.379,.017,rim,metal,7);
      m.beam(s*.027,.158,1.441,s*.082,.089,1.522,.007,gold,metal,4);
      m.beam(s*.083,.089,1.522,s*.042,-.014,1.561,.007,rim,metal,4)
    }
  }
  plate(0,0,1.566,.065,.158,.053,gold);
  // A short fan of dyed horsehair along the ridge.
  k=fine?9:4;
  for(i=0;i<k;i++){
    a=(i/(k-1)-.5)*1.97;
    m.beam(0,.075*Math.sin(a),1.566,0,.212*Math.sin(a)-.009,1.496+.191*Math.cos(a),.024,
      i%2?red:cinnabar,wool,fine?6:4,.037)
  }

  for(s=-1;s<=1;s+=2){
    x=.215*s;
    m.part("arm"+s);
    m.cyl(x,0,.956,.063,.209,skin,null,fine?8:5,.078);
    m.cyl(x,0,1.056,.09,.17,red,wool,fine?8:5,.102);
    if(fine)oval(x,0,1.138,.111,.13,.079,iron,metal,10,4);
    else m.cyl(x,0,1.134,.121,.134,iron,metal,6,.091);
    if(fine){
      m.lathe(x,0,[[.966,.087,gold,metal],[.986,.091]],8,1.06);
      for(j=0;j<3;j++){
        z=1.033+.044*j;r=.096+j*.008;
        m.lathe(x,0,[[z,r,bright,metal],[z+.01,r,iron,metal],[z+.043,r-.004]],8,1.1);
        plate(x,.109+j*.008,z+.021,.015,.012,.015,rim)
      }
    }
    m.part("fore"+s);
    m.cyl(x,0,.73,.046,.269,cheek,null,fine?8:5,.07);
    m.cyl(x,0,.736,.057,.161,hide,"post",fine?8:5,.08);
    if(fine){
      for(j=0;j<2;j++)m.cyl(x,0,.657+j*.149,.064+j*.02,.019,gold,metal,8);
      m.cyl(x,0,.711,.073,.024,trim,null,8);
      oval(x,0,.865,.067,.062,.065,skin,null,7,3)
    }
    m.part("hand"+s);
    if(fine)oval(x,.006,.61,.059,.063,.066,cheek,null,8,3);
    else m.cyl(x,.008,.61,.065,.123,cheek,null,5);
    if(fine){
      oval(x-s*.041,.04,.625,.028,.034,.033,skin,null,6,3);
      for(j=-1;j<=1;j++)plate(x+s*.009,.06,.609+j*.021,.056,.008,.005,tan,"cloth")
    }

    x=.108*s;
    m.part("thigh"+s);
    m.cyl(x,0,.553,.066,.357,skin,null,fine?9:6,.089);
    m.part("shin"+s);
    m.cyl(x,0,.244,.052,.332,cheek,null,fine?9:6,.069);
    m.cyl(x,0,.188,.062,.242,boot,"post",fine?9:6,.079);
    if(fine){
      oval(x,.018,.394,.066,.066,.062,skin,null,7,3);
      m.cyl(x,0,.308,.083,.035,trim,"post",8);
      m.cyl(x,0,.328,.084,.01,gold,metal,8);
      for(i=0;i<2;i++)for(j=-1;j<=1;j+=2){
        z=.132+i*.076;
        m.beam(x+j*.047,.047,z,x-j*.047,.057,z+.076,.008,"#bd8053",null,4)
      }
    }
    m.part("foot"+s);
    if(fine)m.lathe(x,.042,[[0,0,black],[0,.074,black],[.028,.074,boot],[.067,.071,trim],[.094,.058,boot],[.112,0]],8,1.67);
    else plate(x,.042,.053,.146,.239,.106,boot,"post");
    if(fine)plate(x,.067,.089,.129,.025,.02,hide,"post")
  }
  m.part("bow");
  m.cyl(0,0,0,.026,.154,hide,"wood",fine?8:5);
  for(s=-1;s<=1;s+=2){
    var limbs=fine?[[0,.067,.025,gold],[.011,.104,.025,trim],[.022,.204,.022,"#bc743b"],
      [-.026,.338,.021,"#d9934d"],[-.118,.458,.018,trim],[-.17,.531,.013,rim],[-.16,.58,.008]]:
      [[0,.067,.028,trim],[.02,.218,.024,"#c48348"],[-.118,.463,.018,rim],[-.16,.58,.012]];
    for(i=1;i<limbs.length;i++){
      a=limbs[i-1];b=limbs[i];
      m.beam(0,a[0],s*a[1],0,b[0],s*b[1],a[2],a[3],"wood",fine?6:4,b[2])
    }
  }
  return true
}

// Same empty human outline in every encounter. The larger and faster
// pursuers still share the original skeleton, scale, gait and attack timing.
function fiendModel(kind,m){
  if(kind!=="shade"&&kind!=="runner"&&kind!=="brute"&&kind!=="whisper")return false;
  var near=m.detail,wide=kind==="brute",lean=kind==="runner"||kind==="whisper";
  var build=wide?1.12:lean?.92:1;
  var ink="#040509",black="#05070b",cold="#090d14",rim="#101621";
  var s,x,i;
  // Each section is [height, half-width, half-depth, forward offset, shade, lateral offset].
  // Closed oval endcaps overlap the adjacent bone even at full extension.
  function contour(cx,profile,n){
    var prev,shade;
    for(var j=0;j<profile.length;j++){
      var p=profile[j],row=[];
      for(var h=0;h<n;h++){
        var angle=h*Math.PI*2/n;
        row.push([cx+(p[5]||0)+Math.sin(angle)*p[1],p[3]+Math.cos(angle)*p[2],p[0]])
      }
      if(!prev)m.face(row,ink,null,true);
      else for(var k=0;k<n;k++){
        var t=(k+1)%n;
        m.face([prev[k],row[k],row[t],prev[t]],shade,null,true)
      }
      prev=row;shade=p[4]||black
    }
    m.face(prev.reverse(),shade,null,true)
  }
  m.part("hips");
  contour(0,[[.588,.109,.085,-.014,ink],[.676,.168*build,.111,-.01],
    [.758,.155*build,.099,0],[.81,.131*build,.088,0]],near?10:6);
  m.part("body");
  var torso=[[.692,.145*build,.101,0],[.819,.138*build,.097,0],
    [.956,.162*build,.111,.003],[1.075,.194*build,.122,.004],
    [1.146,.212*build,.104,-.004,cold],[1.196,.19*build,.083,-.007,cold],
    [1.23,.082*build,.072,-.008],[1.264,.067*build,.071,.004],[1.33,.071,.066,.017]];
  contour(0,near?torso:[torso[0],torso[1],torso[4],torso[6],torso[8]],near?14:8);
  m.part("head");
  // Jaw, temples and the back of the cranium carry the profile. There are
  // deliberately no features on the front of the mask apart from the eyes.
  var skull=[[1.265,.038,.051,.057,ink],[1.278,.066,.078,.04,ink],
    [1.314,.09,.101,.021],[1.371,.105,.116,.015],
    [1.418,.106,.118,.013],[1.463,.1,.11,.009],
    [1.496,.082,.093,.005,cold],[1.518,.059,.065,.002,cold],
    [1.53,.027,.033,0,rim]];
  contour(0,near?skull:[skull[0],skull[2],skull[3],skull[4],skull[6],skull[8]],near?22:10);
  for(s=-1;s<=1;s+=2){
    m.part("head");
    if(near)m.ball(s*.101,.002,1.369,.015,.019,.031,black,null,6,4);
    // Lay the almond-shaped glints against the curved temple. The outward
    // winding keeps the far eye hidden when the head turns into profile.
    var cx=s*.043,z=1.392,w=near?.020:.021,h=near?.0105:.014;
    function eyePoint(dx,dz,offset){
      var u=cx+dx*w,v=z+dz*h+s*dx*.003,t=(v-1.371)/.047;
      var step=Math.PI*2/(near?22:10),a=Math.abs(u)/(.105+.001*t);
      var mid=(Math.floor(Math.asin(a)/step)+.5)*step;
      // Follow the mesh facets at both detail levels, including in profile.
      var depth=(Math.cos(step/2)-a*Math.sin(mid))/Math.cos(mid);
      return [u,.015-.002*t+(.116+.002*t)*depth+offset,v]
    }
    var outline=[[-1,0],[-.51,.74],[.12,1],[.69,.67],[1,.12],[.59,-.71],[-.07,-.94],[-.67,-.56]];
    var pupil=eyePoint(0,0,.0026);
    for(i=0;i<8;i++){
      var a=outline[i],b=outline[(i+1)%8];
      m.face([pupil,eyePoint(a[0],a[1],.0017),eyePoint(b[0],b[1],.0017)],"#ff0808","glow",true)
    }
    if(near)m.face([eyePoint(-.42,0,.0031),eyePoint(0,.58,.0031),
      eyePoint(.42,0,.0031),eyePoint(0,-.57,.0031)],"#ff3927","glow",true);
    x=s*.215;
    m.part("arm"+s);
    var r=.063*build;
    contour(x,[[.835,.039,.04,0],[.896,r*.8,r*.86,0],[1.027,r,r*1.07,0],
      [1.131,r*1.1,r*1.22,0,cold],[1.177,r*.93,r*.93,0,cold,-s*.017],
      [1.196,r*.58,r*.51,0,cold,-s*.045]],near?9:5);
    m.part("fore"+s);
    if(near)contour(x,[[.587,.03,.031,0],[.637,.035,.035,0],
      [.786,r*.88,r*.93,.002],[.863,r*.76,r*.81,0],[.891,.036,.036,0]],8);
    else m.beam(x,0,.587,x,0,.89,.032,black,null,5,r*.93);
    m.part("hand"+s);
    contour(x,[[.506,.039,.023,.014],[.571,.045,.03,0],[.631,.033,.029,0]],near?8:5);
    if(near){
      // Four slightly separated fingers, long and loosely curled.
      for(i=0;i<4;i++){
        var u=(i-1.5)*s,tip=[.425,.409,.419,.438][i];
        m.beam(x+.019*u,.012,.525,x+.024*u,.028,tip+.028,.011,black,null,5,.009);
        m.beam(x+.024*u,.028,tip+.031,x+.022*u,.047,tip,.009,ink,null,5,.006)
      }
      m.beam(x-s*.027,0,.58,x-s*.057,.067,.503,.017,black,null,6,.011)
    }else{
      m.beam(x,0,.539,x,.043,.417,.038,black,null,5,.023);
      m.beam(x-s*.027,0,.58,x-s*.052,.058,.505,.018,black,null,4,.01)
    }
    x=s*.108;
    m.part("thigh"+s);
    contour(x,[[.357,.049,.049,0],[.433,.062,.068,.004],
      [.605,.084*build,.096*build,-.005],[.744,.079*build,.093,-.012]],near?9:5);
    m.part("shin"+s);
    contour(x,[[.057,.036,.043,0],[.155,.043,.048,-.009],
      [.285,.061*build,.067*build,-.015],[.411,.055,.058,.004]],near?8:5);
    m.part("foot"+s);
    contour(x,[[0,.054,.111,.043,ink],[.041,.059,.119,.046],
      [.076,.052,.079,.011],[.121,.04,.05,0]],near?9:5)
  }
  return true
}

// Dress and equipment stay attached to the same joints as the wearer.
// Rows describe skin, hair, tunic, wrap and the hand-woven border.
function neighborModel(kind,m){
  var colors={
    widow:   ["#bd8057","#625149","#697780","#274754","#dcba84"],
    injured: ["#cd895c","#432b23","#bd9360","#893d2f","#eac880"],
    porter:  ["#9f5c3e","#30201e","#e3ad56","#3b6572","#ffcf88"],
    healer:  ["#cc875b","#322023","#f8e4be","#257568","#e7bd6d"],
    guard:   ["#b87349","#3c2820","#536c80","#793b30","#e49b46"],
    guide:   ["#d18e60","#472920","#2b7e82","#e3bc78","#994931"],
    trader:  ["#ab6544","#2c1f23","#6f465b","#c3793b","#ffda79"],
    shepherd:["#b87c59","#8b7865","#edcea0","#7e4832","#d59f52"],
    child:   ["#dc9058","#4f2c1c","#e69339","#4b795c","#ffecb2"]
  }[kind];
  if(!colors)return false;
  var skin=colors[0],hair=colors[1],cloth=colors[2],wrap=colors[3],trim=colors[4],
      linen="#ffedcb",hide="#653823",saddle="#9b5731",sole="#392729",gold="#eab35a",ink="#29181b";
  var near=m.detail,n=near?10:6,k=near?8:5;
  var veil=kind==="widow"||kind==="healer",small=kind==="child",woman=veil||kind==="guide",
      beard=!woman&&!small,rolled=kind==="trader"||kind==="shepherd",mail=kind==="guard";
  var s,i,x,z,y,a,b,mid;
  // Each ring can move independently along Y so cheeks, a jawline, and the
  // back of a hood can follow the silhouette without flat facing cards.
  function shape(x,rows,count,mat){
    var prev;
    for(var j=0;j<rows.length;j++){
      var r=rows[j],ring=[];
      for(var i=0;i<count;i++){
        var t=Math.PI*2*(i/count+.25);
        ring.push([x+r[1]*Math.cos(t),r[3]+r[2]*Math.sin(t),r[0]])
      }
      if(prev)for(var i=0;i<count;i++){
        var u=(i+1)%count;
        m.face([prev[i],prev[u],ring[u],ring[i]],rows[j-1][4],mat,true)
      }
      prev=ring
    }
  }
  function strip(a,b,w,c,mat){
    m.face([[a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]+w,b[1],b[2]],[b[0]-w,b[1],b[2]]],c,mat)
  }
  function jewel(x,y,z,r){
    m.beam(x,y,z,x,y+.018,z,r,gold,"metal",7,r*.84)
  }
  m.part("body");
  m.cyl(0,0,1.225,.081,.17,skin,"",k,.072);
  shape(0,[[.72,.159,.115,0,cloth],[.844,.16,.113,0,cloth],[1.038,.201,.131,0,cloth],
    [1.141,.222,.108,0,cloth],[1.21,.112,.099,0]],n,"cloth");
  // A layered mantle, tied at one shoulder.
  var scarf=mail?hide:wrap;
  shape(0,[[1.056,.226,.146,0,scarf],[1.138,.244,.145,0,near?trim:scarf],
    [1.157,.235,.139,0,scarf],[1.217,.124,.103,0,scarf],[1.238,.080,.079,0]],n,"cloth");
  if(near){
    m.beam(-.169,.098,1.144,.047,.149,1.072,.026,scarf,"cloth",6,.043);
    m.beam(.047,.147,1.072,.163,.096,1.151,.042,scarf,"cloth",6,.027);
    jewel(-.117,.144,1.121,.027);
    m.box(-.117,.165,1.121,.022,.012,.022,wrap,"metal");
    // A cross-body strap and stitched edges, front and back.
    for(s=-1;s<=1;s+=2){
      var c=woman?trim:hide;
      m.beam(-.14,.115*s,1.102,-.006,.137*s,.96,.027,c,"cloth",5,.022);
      m.beam(-.006,.137*s,.96,.137,.083*s,.807,.022,c,"cloth",5,.018)
    }
    if(mail){
      for(i=0;i<4;i++){
        z=.863+i*.05;
        m.cyl(0,0,z,.166+.011*i,.045,i%2?"#84604d":"#664537","metal",10)
      }
    }
  }
  if(veil){
    shape(0,[[.872,.157,.073,-.081,trim],[.895,.163,.082,-.083,wrap],
      [1.153,.213,.097,-.065,wrap],[1.244,.121,.086,-.048]],n,"cloth")
  }else if(kind==="porter"||kind==="shepherd"){
    m.box(0,-.165,.965,.309,.167,.316,kind==="porter"?saddle:hide,"post");
    m.beam(-.187,-.184,1.142,.187,-.184,1.142,.077,linen,"cloth",k);
    if(near){
      m.box(0,-.258,1.029,.304,.043,.128,hide,"wood");
      for(s=-1;s<=1;s+=2){
        m.box(s*.095,-.256,.95,.029,.062,.283,saddle,"post");
        m.beam(s*.111,-.184,1.142,s*.136,-.184,1.142,.081,hide,"post",8);
        m.box(s*.095,-.29,.945,.042,.012,.042,gold,"metal")
      }
    }
  }else if(kind==="guide"&&near){
    m.ball(0,-.148,1.12,.079,.087,.112,hair,"",7,3);
    m.cyl(0,-.15,1.038,.061,.026,trim,"cloth",7)
  }
  m.part("hips");
  shape(0,[[.582,.209,.141,0,cloth],[.709,.19,.14,0,cloth],[.793,.166,.12,0]],n,"cloth");
  m.lathe(0,0,[[.751,.19,hide,"post"],[.822,.182]],n,.785);
  m.box(-.02,.142,.783,.077,.029,.055,gold,"metal");
  if(near){
    m.box(-.02,.16,.783,.046,.01,.027,hide,"wood");
    m.box(.127,.106,.707,.11,.093,.118,saddle,"post");
    m.box(.127,.147,.734,.119,.034,.054,hide,"wood");
    jewel(.127,.165,.72,.012);
    strip([-.106,.106,.759],[-.135,.123,.547],.026,wrap,"cloth");
    for(i=-1;i<=1;i++)m.beam(.127+i*.029,.082,.785,.127+i*.029,.143,.789,.009,trim,"cloth",4)
  }
  for(s=-1;s<=1;s+=2){
    x=s*.215;
    m.part("arm"+s);
    m.cyl(x,0,1.01,.066,.304,cloth,"cloth",k,.083);
    m.ball(x,0,1.134,.09,.095,.077,mail?hide:cloth,"cloth",k,near?3:2);
    m.cyl(x,0,.895,.072,.042,trim,"cloth",k);
    if(near){
      m.cyl(x,0,.931,.073,.022,wrap,"cloth",k);
      if(mail)m.cyl(x,0,1.128,.098,.071,saddle,"post",8,.079)
    }
    m.part("fore"+s);
    m.cyl(x,0,.737,.043,.263,veil?cloth:skin,veil?"cloth":"",k,.064);
    if(near){
      m.ball(x,0,.868,.061,.061,.045,cloth,"cloth",6,3);
      m.cyl(x,0,.68,.049,mail?.111:.031,mail?hide:wrap,"post",k,.054);
      m.cyl(x,0,.651,.048,.016,trim,"cloth",k)
    }
    m.part("hand"+s);
    m.ball(x,.006,.596,.049,.057,.069,skin,"",k,near?4:2);
    if(near)m.beam(x-s*.021,.032,.621,x-s*.03,.059,.581,.022,skin,"",5,.015);
    // The lower hem is split and follows the leg through each step.
    x=s*.108;
    m.part("thigh"+s);
    var hem=veil?.395:mail||small?.493:.438;
    m.cyl(x,0,.55,.069,.337,skin,"",k,.081);
    m.lathe(x,0,[[hem,.107,trim,"cloth"],[hem+.034,.107,cloth,"cloth"],[.689,.09]],k,1.41);
    if(near)m.cyl(x,0,.411,.072,.092,skin,"",k);
    m.part("shin"+s);
    m.cyl(x,0,.244,.044,.336,skin,"",k,.073);
    m.cyl(x,0,.141,.053,mail?.212:.113,hide,"post",k,.062);
    if(near){
      m.cyl(x,0,.24,.064,.037,saddle,"post",k);
      for(i=0;i<2;i++){
        var f=i===0?-1:1;
        m.beam(x+.038*f,.041,.144,x-.041*f,.042,.235,.011,trim,"post",4)
      }
    }
    m.part("foot"+s);
    m.box(x,.046,.026,.129,.226,.052,sole,"wood");
    m.ball(x,.04,.061,.071,.113,.056,mail?saddle:skin,"",k,near?3:2);
    if(near){
      m.box(x,.102,.084,.131,.047,.046,hide,"post");
      m.box(x,.026,.093,.136,.026,.054,saddle,"post");
      m.box(x,.025,.125,.039,.034,.016,gold,"metal")
    }
  }
  m.part("head");
  var jaw=small?.089:beard?.103:.079,base=small?1.234:1.227;
  shape(0,[[base,.043,.056,.045,skin],[1.262,jaw,.093,.033,skin],
    [1.334,.139,.136,.007,skin],[1.405,.144,.144,0,skin],[1.478,.123,.107,0,skin],
    [1.513,.054,.061,0]],near?12:8,"");
  if(near){
    m.cyl(0,.044,base,.046,.012,skin,"",8);
    // A small wedge-shaped nose and short upper lip, fitted to the cheek planes.
    var bridge=[0,.15,1.394],tip=[0,.181,1.332],lip=[0,.141,1.315];
    for(s=-1;s<=1;s+=2){
      var cheek=[s*.025,.133,1.329];
      m.face([bridge,tip,cheek],skin);
      m.face([cheek,tip,lip],"#9e5439");
      m.ball(s*.138,-.016,1.342,.026,.029,.043,skin,"",6,3);
      if(woman)jewel(s*.148,.004,1.308,.012);
      // The eyes follow the curved face at the temples.
      m.beam(.022*s,.139,1.38,.089*s,.114,1.373,.017,"#f2cfad","",6,.012);
      m.ball(.049*s,.145,1.377,.015,.011,.016,ink,"",6,3);
      m.box(.045*s,.157,1.383,.007,.004,.007,linen);
      m.beam(.021*s,.144,1.405,.062*s,.132,1.414,.009,hair,"",5,.012);
      m.beam(.062*s,.132,1.414,.097*s,.104,1.403,.011,hair,"",5,.004)
    }
    m.beam(-.034,.13,1.297,0,.138,1.292,.006,"#76332c","",5);
    m.beam(0,.138,1.292,.034,.13,1.297,.006,"#76332c","",5)
  }else for(s=-1;s<=1;s+=2)m.box(.05*s,.139,1.387,.029,.017,.023,ink);
  if(beard){
    var extent=kind==="shepherd"?1.156:kind==="trader"?1.185:1.204;
    shape(0,[[extent,.021,.03,.073,hair],[1.248,.111,.102,.036,hair],[1.286,.127,.105,.028]],k,"");
    if(near)for(s=-1;s<=1;s+=2){
      m.beam(.024*s,.14,1.308,.082*s,.11,1.286,.014,hair,"",6,.01);
      m.beam(.113*s,.049,1.336,.093*s,.075,1.256,.028,hair,"",6,.036)
    }
  }
  var hood=veil?wrap:rolled?linen:hair;
  shape(0,[[1.253,.11,.059,-.08,hood],[1.391,.155,.128,-.037,hood],
    [1.462,.158,.157,-.013,hood],[1.518,.127,.138,-.012,hood],[1.554,.055,.063,-.018]],n,"cloth");
  m.cyl(0,-.018,1.551,.06,.026,hood,"cloth",k,.023);
  if(veil){
    for(s=-1;s<=1;s+=2){
      m.beam(s*.122,.054,1.443,s*.16,.043,1.192,.045,hood,"cloth",k,.059);
      if(near)m.beam(s*.108,.093,1.456,s*.137,.103,1.18,.009,trim,"cloth",5,.012)
    }
    m.beam(-.128,.083,1.445,.128,.083,1.445,.046,hood,"cloth",k);
    if(near)m.beam(-.108,.138,1.448,.108,.138,1.448,.012,trim,"cloth",6)
  }else if(rolled||kind==="injured"||kind==="guide"){
    var band=kind==="injured"?linen:wrap;
    m.cyl(0,-.007,1.461,.171,.058,band,"cloth",n,.16);
    if(near){
      m.cyl(0,-.007,1.464,.172,.013,kind==="injured"?"#c5ab90":trim,"cloth",n);
      m.beam(-.046,-.152,1.459,-.098,-.175,1.276,.033,band,"cloth",5,.022);
      if(rolled)m.cyl(0,-.008,1.514,.144,.053,linen,"cloth",n,.13)
    }
  }else if(near){
    for(i=0;i<6;i++){
      a=i*.55+.21;
      m.ball(.125*Math.cos(a),.127*Math.sin(a),1.462+.017*Math.sin(i*4),
        .046,.041,small?.058:.048,hair,"",6,3)
    }
  }
  return true
}

  // Player meshes, in metres. The origin of a fist is the centre of the
  // handle. On an open hand it is the wrist. Positive Z is the back of it.
  var fingers=[
    [-.033,.087,.041,.025,.023,.0118,.105],
    [-.011,.093,.044,.028,.024,.0120,.022],
    [ .011,.090,.041,.027,.022,.0112,-.072],
    [ .032,.081,.035,.021,.019,.0100,-.18]
  ];
  function palmMesh(id,m){
    var skin="#ce8054",tan="#bf6c43",edge="#974e32",pad="#da9064",shine="#e9a376",nail="#efb28b";
    var fine=m.detail,n=fine?9:6;
    function bulge(x,y,z,w,d,h,c){
      m.ball(x,y,z,w,d,h,c,"",n,fine?4:3)
    }
    function link(a,b,r,s,c){
      m.beam(a[0],a[1],a[2],b[0],b[1],b[2],r,c,"",n,s)
    }
    // Irregular, elliptical cross sections, with their long axis along X.
    function rings(rows,count,xShift){
      var last;
      for(var j=0;j<rows.length;j++){
        var r=rows[j],ring=[];
        for(var i=0;i<count;i++){
          var a=i*Math.PI*2/count;
          var rad=(r[6]||0)*Math.cos(a*5+.7);
          ring.push([(r[4]||0)+Math.cos(a)*(r[1]+rad),r[0],(r[5]||0)+Math.sin(a)*(r[2]+rad)])
        }
        if(last)for(var i=0;i<count;i++){
          var k=(i+1)%count;
          m.face([last[i],ring[i],ring[k],last[k]],r[3],xShift||"",true)
        }
        last=ring
      }
    }
    if(id==="open"){
      rings([[-.024,.030,.022],[-.005,.034,.023,tan],[.019,.037,.024,skin,-.003],
        [.047,.044,.023,skin,-.002,.001],[.077,.046,.018,pad,0,.002],
        [.09,.041,.014,skin],[.098,.005,.005,tan]],fine?14:9);
      bulge(-.032,.038,-.005,.023,.035,.022,skin);
      for(var i=0;i<4;i++){
        var a=fingers[i],x=a[0],y=a[1],w=a[5];
        bulge(x,y-.004,.004,w*1.11,.014,.014,skin);
        if(fine)link([x*.52,.027,.021],[x,y-.008,.017],.0011,.002,pad);
        for(var j=0;j<3;j++){
          var b=y+a[j+2],r=w*(1-.073*j);
          m.part("digit"+i+j);
          link([x,y,0],[x,b-.003,0],r,r*.90,j?pad:skin);
          bulge(x,b-.003,0,r*.92,j===2?.009:.010,r*.9,j===2?pad:skin);
          if(j===2&&fine)bulge(x,b-.005,r*.836,r*.67,.007,.0017,nail);
          if(j!==2&&fine)link([x-r*.47,b-.006,r*.88],[x+r*.47,b-.006,r*.88],.00062,.00062,tan);
          y=b
        }
        m.part("")
      }
      m.part("thumb");
      link([-.032,.032,-.004],[-.065,.055,-.012],.022,.014,skin);
      bulge(-.065,.055,-.012,.014,.014,.014,pad);
      m.part("tip");
      link([-.065,.055,-.012],[-.081,.082,-.017],.014,.011,pad);
      bulge(-.081,.082,-.017,.011,.012,.011,skin);
      if(fine)bulge(-.085,.079,-.007,.008,.008,.002,nail);
      return
    }
    if(id==="fist"){
      // Wrap four fingers around the far side of the grip. The thumb
      // comes across the index finger, on the opposite side of the shaft.
      link([.026,-.081,-.012],[.038,-.026,0],.032,.037,skin);
      bulge(.036,-.019,0,.03,.049,.052,skin);
      bulge(.012,-.044,.011,.04,.029,.039,tan);
      for(var i=0;i<4;i++){
        var z=.036-i*.023,w=.0136-.00065*i;
        var a=[.048,-.026,z*.94],b=[.043,.021-i*.002,z],c=[.012,.037-i*.002,z-.001],d=[-.019,.028-i*.002,z-.003],e=[-.031,.002,z-.004];
        link(a,b,w*1.18,w*1.09,skin);
        bulge(b[0],b[1],b[2],w*1.08,w*1.12,w,pad);
        link(b,c,w*1.1,w,skin);link(c,d,w,w*.95,pad);
        bulge(c[0],c[1],c[2],w,w,w,skin);
        bulge(d[0],d[1],d[2],w,w,w,skin);
        link(d,e,w*.95,w*.86,tan);bulge(e[0],e[1],e[2],w*.83,w,w*.88,pad);
        if(fine)bulge(e[0]-.009,.007,z-.005,.0025,.008,.007,nail)
      }
      link([.003,-.047,.025],[-.032,-.03,.038],.026,.017,pad);
      bulge(-.031,-.029,.038,.017,.018,.018,skin);
      link([-.031,-.029,.038],[-.045,.007,.026],.017,.013,pad);
      bulge(-.045,.007,.026,.013,.014,.013,skin);
      if(fine)bulge(-.054,.002,.033,.004,.010,.007,nail);
      return
    }
    // Cloth and hide stay attached to the forearm as the wrist rotates.
    var fabric=id==="red"?["#703732","#ae4a35","#dc7949","#f5bd69"]:
      id==="blue"?["#26333a","#40616b","#729492","#d9b372"]:
      ["#8e7053","#d6c5a3","#ffedc6","#af6942"];
    rings([[-.335,.07,.064],[-.24,.066,.057,fabric[1],0,0,.004],
      [-.148,.057,.05,fabric[1],0,0,.003],[-.115,.058,.047,fabric[2],0,0,.003],
      [-.108,.056,.047,fabric[0]],[-.103,.057,.048,fabric[3]],[-.099,.056,.048,fabric[2]],
      [-.095,.054,.046,fabric[3]],[-.09,.053,.046,fabric[2]],[-.086,.038,.033,fabric[0]]],fine?18:10,"cloth");
    rings([[-.125,.047,.037],[-.076,.043,.033,tan],[-.045,.036,.027,skin],
      [-.019,.034,.024,pad],[.002,.032,.024,skin],[.017,.023,.017,tan]],fine?12:8);
    if(fine){
      for(var i=-1;i<=1;i++){
        var x=i*.014;
        link([x*1.56,-.084,.032-.004*Math.abs(i)],[x,-.009,.022-.002*Math.abs(i)],.0017,.001,pad)
      }
    }
  }
  function handJoints(root,curl,spread){
    var bones={"":root};
    for(var i=0;i<4;i++){
      var a=fingers[i],x=a[0],y=a[1],b=root;
      for(var j=0;j<3;j++){
        var bend=-curl*(.47+i*.116)*(j===1?1.31:j===0?.78:.69);
        b=compose(b,pivot(x,y,0,[x,y,0],bend,0,j?0:a[6]*spread));
        bones["digit"+i+j]=b;y+=a[j+2]
      }
    }
    bones.thumb=compose(root,pivot(-.032,.032,-.004,[-.032,.032,-.004],-.32*curl,-.25*curl,.12*spread));
    bones.tip=compose(bones.thumb,pivot(-.065,.055,-.012,[-.065,.055,-.012],-.45*curl,0,-.32*curl));
    return bones
  }

// First-person gear is modelled from the middle of the palm. +Y strikes
// forward and +Z follows the handle. Attach the whole object to the grip.
function playerGear(id,m){
  var iron="#475565",steel="#8396a2",cool="#c1d4d7",edge="#f8f7e0",ink="#29252a",
      brass="#c88538",gold="#ecae47",bronze="#874022",sun="#ffe598",leather="#65311f",
      hide="#3b211c",wood="#a96333",ash="#c98544",heart="#e7af66",thread="#eacc98",
      sea="#167379",turquoise="#51c9bf",navy="#17354b",wine="#993224",shale="#344253";
  var metal="metal",bark="post",cloth="cloth",tau=2*Math.PI;
  var i,j,s,a,b,t,x,y,z;
  function ring(h,r,w,c,mat){
    m.cyl(0,0,h,r,w,c,mat||metal,10)
  }
  // A continuous helical winding with a dark gap between neighbouring turns.
  function wrap(lo,hi,r,turns,c1,c2){
    var pitch=(hi-lo)/turns;
    function point(k,u){
      var a=tau*k/8;
      return [Math.cos(a)*r,Math.sin(a)*r,lo+pitch*(k/8+u)]
    }
    m.cyl(0,0,(lo+hi)/2,r*.955,hi-lo,hide,bark,8);
    for(var i=0;i<(turns-1)*8;i++)
      m.face([point(i,0),point(i+1,0),point(i+1,.84),point(i,.84)],(i>>3)%2?c2:c1,cloth)
  }
  // Stitch convex section rings without triangulating their end caps.
  function join(p,q,cols,mat){
    for(var i=0;i<p.length;i++){
      var j=(i+1)%p.length;
      m.face([p[i],p[j],q[j],q[i]],cols[i%cols.length],mat)
    }
  }
  function woodGrip(end){
    m.lathe(0,0,[[-.139,0,hide],[-.139,.021,leather],[-.124,.023,wood],[-.074,.018,wood],
      [.066,.018,ash,bark],[.128,.019,wood,bark],[end,.021,heart],[end,0]],9);
    wrap(-.108,.112,.0212,9,leather,"#84422b");
    ring(-.113,.023,.009,bronze);
    ring(.113,.022,.009,brass);
    ring(.125,.021,.006,thread,cloth)
  }
  // The handle socket, back peen and striking face have bevelled corners.
  function forge(row){
    var profile,last;
    for(var i=0;i<row.length;i++){
      var q=row[i],x=q[1],h=q[2],z=q[3],d=q[0];
      profile=[[-x*.7,d,z+h],[x*.7,d,z+h],[x,d,z+h*.7],[x,d,z-h*.7],
        [x*.7,d,z-h],[-x*.7,d,z-h],[-x,d,z-h*.7],[-x,d,z+h*.7]];
      if(!i)m.face(profile,q[4][0],metal);
      else join(last,profile,q[4],metal);
      last=profile
    }
    m.face(last,row[row.length-1][5]||steel,metal)
  }
  if(id==="stick"){
    // A trimmed olive branch with a pale split end and one broken twig.
    var knots=[[0,0,-.142,.022],[0,0,.112,.019],[.007,.004,.242,.022],
      [-.002,.016,.337,.032],[-.011,.02,.373,.029],[-.003,.02,.476,.035],[.002,.024,.509,.033]];
    var last;
    for(i=0;i<knots.length;i++){
      var p=knots[i],points=[];
      for(j=0;j<9;j++){
        a=tau*j/9;
        var r=p[3]*(1+.12*Math.cos(j*4));
        points.push([p[0]+r*Math.cos(a),p[1]+r*Math.sin(a),p[2]+(i===6?.011*Math.cos(a):0)])
      }
      if(i)join(last,points,[wood,"#8b4926",ash,wood,leather,wood,"#b4773d",wood,"#713d25"],bark);
      else m.face(points,hide,bark);
      last=points
    }
    m.face(last,heart,"wood");
    m.beam(-.006,0,.32,-.073,.003,.398,.021,wood,bark,7,.013);
    m.beam(-.073,.003,.398,-.075,.003,.401,.013,heart,"wood",7);
    m.face([[-.017,-.014,.376],[-.004,-.017,.406],[-.006,-.019,.469],[-.014,-.016,.453]],heart,bark);
    wrap(.083,.153,.0227,5,thread,"#be864c");
    ring(.079,.022,.008,leather,cloth)
  }else if(id==="hammer"||id==="axe"){
    var axe=id==="axe",h=axe?.37:.297;
    woodGrip(h+.042);
    wrap(h-.114,h-.045,.0228,5,"#864223",leather);
    ring(h-.061,.024,.008,brass);
    ring(h-.047,.025,.012,iron);
    var forged=[steel,cool,iron,shale,ink,iron,steel,cool];
    var shoulder=[cool,steel,shale,iron,shale,iron,shale,steel];
    forge([[-.09,.032,.031,h,[steel]],[-.083,.037,.036,h,[cool]],[-.063,.037,.036,h,forged],
      [-.043,.031,.031,h,shoulder],[-.023,.035,.042,h,forged],[.033,.035,.042,h,forged]]);
    ring(h+.045,.022,.008,leather,bark);
    m.box(0,0,h+.05,.008,.037,.004,cool,metal);
    for(s=-1;s<=1;s+=2){
      m.beam(s*.034,0,h,s*.039,0,h,.018,shale,metal,8);
      m.beam(s*.039,0,h,s*.041,0,h,.01,brass,metal,8);
      m.beam(s*.021,0,h-.053,s*.021,0,h-.112,.005,iron,metal,4,.003)
    }
    if(axe){
      // Swept beard, broad cheek and one continuous polished cutting edge.
      var curve=[[.16,.46],[.18,.421],[.182,.355],[.163,.299],[.127,.258]];
      var shoulderLine=[[.031,.411],[.031,.391],[.031,.361],[.031,.327],[.067,.308]];
      for(s=-1;s<=1;s+=2){
        var inside=[],outside=[],bevel=[];
        for(i=0;i<curve.length;i++){
          var tip=curve[i],heel=shoulderLine[i];
          inside.push([s*.031,heel[0],heel[1]]);
          outside.push([s*.0015,tip[0],tip[1]]);
          bevel.push([s*.012,.84*tip[0]+.16*heel[0],.84*tip[1]+.16*heel[1]])
        }
        for(i=0;i<4;i++){
          m.face([inside[i],inside[i+1],bevel[i+1],bevel[i]],[steel,"#61778a",iron,shale][i],metal);
          m.face([bevel[i],bevel[i+1],outside[i+1],outside[i]],[edge,cool,edge,cool][i],metal)
        }
      }
      for(i=0;i<5;i++){
        var A=curve[i],B=shoulderLine[i];
        if(i===0||i===4)m.face([[-.031,B[0],B[1]],[.031,B[0],B[1]],[.0015,A[0],A[1]],[-.0015,A[0],A[1]]],i?shale:cool,metal);
        if(!i)continue;
        a=curve[i-1];b=shoulderLine[i-1];
        m.face([[-.0015,a[0],a[1]],[.0015,a[0],a[1]],[.0015,A[0],A[1]],[-.0015,A[0],A[1]]],edge,metal);
        m.face([[-.031,b[0],b[1]],[.031,b[0],b[1]],[.031,B[0],B[1]],[-.031,B[0],B[1]]],shale,metal)
      }
    }else{
      forge([[.03,.034,.041,h,[iron]],[.064,.029,.03,h,shoulder],[.085,.043,.043,h,forged],
        [.112,.043,.043,h,forged],[.118,.037,.037,h,[cool],steel]]);
      m.box(0,-.091,h,.032,.002,.03,iron,metal);
      m.box(0,-.094,h,.018,.004,.018,brass,metal)
    }
  }else if(id==="staff"||id==="goad"){
    var crook=id==="staff";
    woodGrip(crook?.683:.681);
    for(i=0;i<2;i++){
      z=.184+i*.392;
      ring(z,.0214,.02,crook?sea:wine,cloth);
      ring(z+.013,.021,.006,gold)
    }
    if(crook){
      // Steam-bent shepherd's crook with a stitched teal binding.
      var previous;
      for(i=0;i<=11;i++){
        a=3.54*i/11;
        var ringPts=[],r=.022+.004*Math.sin(a);
        for(j=0;j<8;j++){
          b=tau*j/8;
          var rad=.096+r*Math.cos(b);
          ringPts.push([-.096+rad*Math.cos(a),r*Math.sin(b),.679+rad*Math.sin(a)])
        }
        if(i)join(previous,ringPts,[ash,wood,"#8f4f2a",leather,"#874124",wood,ash,heart],bark);
        previous=ringPts
      }
      m.face(previous,heart,"wood");
      m.ball(-.182,0,.638,.025,.025,.028,brass,metal,8,4);
      wrap(.601,.672,.0227,5,sea,"#205261");
      ring(.599,.024,.011,gold);
      ring(.673,.024,.011,brass)
    }else{
      wrap(.61,.671,.022,5,hide,leather);
      m.lathe(0,0,[[.65,.023,brass,metal],[.667,.026,iron,metal],[.705,.024,cool,metal],
        [.714,.029,steel,metal],[.731,.022,iron,metal],[.82,0]],8);
      ring(.705,.03,.008,gold);
      for(s=-1;s<=1;s+=2)m.face([[s*.017,-.017,.724],[0,-.026,.724],[0,0,.82]],s>0?iron:cool,metal)
    }
  }else if(id==="jaw"){
    var ivory="#ecc893",bone="#bf8f62",socket="#96663e",teeth="#fff0c8";
    // A curved mandible with a forked ramus and separate tooth sockets.
    var jaw=[[-.132,0,.025,.023],[.098,0,.021,.02],[.16,.004,.05,.03],
      [.228,-.004,.067,.034],[.314,-.036,.066,.026],[.359,-.065,.043,.022],
      [.411,-.083,.024,.016],[.43,-.087,.013,.013]];
    var prev;
    for(i=0;i<jaw.length;i++){
      var J=jaw[i],section=[];
      for(j=0;j<8;j++){
        a=tau*j/8;
        section.push([J[1]+J[2]*Math.cos(a),J[3]*Math.sin(a),J[0]])
      }
      if(i)join(prev,section,[bone,ivory,ivory,socket,socket,bone,ivory,bone],"clay");
      else m.face(section,bone,"clay");
      prev=section
    }
    m.face(prev,ivory,"clay");
    m.beam(.027,0,.245,.055,.006,.357,.032,bone,"clay",8,.018);
    m.ball(.055,.006,.357,.028,.024,.026,ivory,"clay",8,3);
    for(i=0;i<6;i++){
      x=-.039-.012*i;z=.18+.031*i;
      m.beam(x,0,z,x-.021,0,z+.006,.018,socket,"clay",6,.016);
      m.beam(x-.02,0,z+.006,x-.052,0,z+.012,.014,teeth,"clay",6,.012)
    }
    wrap(.062,.116,.0245,4,leather,bronze)
  }else if(id==="ehud"||id==="sword"){
    var holy=id==="sword",body=holy?navy:hide,trim=holy?gold:brass;
    wrap(-.114,.111,.0207,11,body,holy?sea:leather);
    // Rounded pommel held between two small ferrules.
    m.lathe(0,0,[[-.146,0,bronze,metal],[-.14,.019,trim,metal],[-.125,.031,gold,metal],
      [-.116,.029,bronze,metal],[-.101,.022,body],[.097,.019,trim,metal],[.112,.026]],10);
    ring(-.111,.026,.008,sun);
    ring(.093,.023,.009,trim);
    var width=holy?.118:.091;
    for(s=-1;s<=1;s+=2){
      m.beam(0,0,.118,s*width*.72,0,.098,.027,trim,metal,7,.015);
      m.beam(s*width*.72,0,.098,s*width,0,.122,.015,trim,metal,7,.012);
      m.ball(s*width,0,.122,.014,.016,.016,holy?turquoise:gold,metal,7,3);
      m.beam(0,s*.021,.116,0,s*.028,.116,.032,bronze,metal,8,.025);
      m.beam(0,s*.028,.116,0,s*.035,.116,.024,trim,metal,8,.019);
      m.beam(0,s*.035,.116,0,s*.043,.116,.017,holy?turquoise:wine,metal,6,.008)
    }
    // Parallel grind lines meet along a narrow polished spine. Both sides
    // are faceted, so a backswing still reads as a double-edged blade.
    var blade=holy?[[.122,.029,.013],[.175,.043,.012],[.23,.034,.01],[.609,.029,.009],[.72,0,0]]:
      [[.12,.033,.012],[.165,.037,.012],[.356,.03,.009],[.46,0,0]];
    for(s=-1;s<=1;s+=2){
      var row;
      for(i=0;i<blade.length;i++){
        var L=blade[i],W=L[1],H=L[2]*s;
        var line=[[-W,0,L[0]],[-W*.76,H*.36,L[0]],[-W*.072,H,L[0]],[W*.072,H,L[0]],
          [W*.76,H*.36,L[0]],[W,0,L[0]]];
        if(i){
          var colors=holy?["#e7ffff","#86d5de","#fff8c2","#418ca8","#cdfffc"]:[edge,cool,edge,iron,steel];
          for(j=0;j<5;j++){
            var quad=[row[j],row[j+1],line[j+1]];
            if(W)quad.push(line[j]);
            m.face(quad,colors[j],holy&&(j===0||j===2||j===4)?"glow":metal)
          }
        }
        row=line
      }
      if(holy){
        m.face([[0,s*.014,.137],[-.018,s*.014,.169],[0,s*.014,.236],[.018,s*.014,.169]],gold,metal);
        m.face([[0,s*.015,.154],[-.009,s*.015,.17],[0,s*.015,.206],[.009,s*.015,.17]],"#dfffff","glow");
        for(i=0;i<3;i++){
          var u=.257+.034*i;
          m.face([[0,s*.012,u],[-.005,s*.012,u+.008],[0,s*.012,u+.021],[.005,s*.012,u+.008]],sun,"glow")
        }
      }
    }
  }else return false;
  return true
}

// First-person equipment. The grip is the origin, +Y points away from the
// wielder, and +Z is up. Bowstring and sling cords follow the animated hands.
function playerSupport(id,m){
  var dark="#452824",leather="#73402b",ochre="#b66b38",wood="#94502c",ash="#deb274";
  var bronze="#99572d",brass="#d89542",gold="#f7c76a",iron="#53555b",steel="#a6b2b4";
  var flax="#eadbb0",rust="#903429",teal="#23726b",tau=2*Math.PI;
  var n=m.detail?12:8,i,j,s,a,b,x,z;
  function grip(half){
    m.cyl(0,0,0,.017,2*half,dark,"post",n);
    for(var i=0;i<9;i++)m.cyl(0,0,(i-4)*half*.207,.018,half*.18,i%3?leather:"#87472b","cloth",n);
    for(var s=-1;s<=1;s+=2)m.cyl(0,0,s*(half-.005),.021,.012,brass,"metal",n)
  }
  if(id==="bow"){
    grip(.09);
    // A laminated recurve with a horn belly and bound tips. Rings share
    // vertices, leaving no gaps at the bends even when viewed edge-on.
    var curve=[[.08,0,.018,.016],[.108,.004,.024,.015],[.119,.006,.024,.015],
      [.15,.012,.022,.014],[.23,.017,.021,.012],[.306,.007,.019,.011],
      [.365,-.018,.017,.01],[.416,-.053,.015,.009],[.454,-.093,.013,.0085],
      [.476,-.117,.011,.008],[.485,-.123,.011,.007],[.498,-.126,.008,.006]];
    var section=[[-.7,-1],[.7,-1],[1,-.42],[1,.39],[.66,1],[-.66,1],[-1,.39],[-1,-.42]];
    var stave=[dark,ash,wood,ochre,ash,ochre,wood,ash];
    for(s=-1;s<=1;s+=2){
      var last=null;
      for(i=0;i<curve.length;i++){
        var row=curve[i],ring=[];
        for(j=0;j<8;j++)ring.push([section[j][0]*row[2],row[1]+section[j][1]*row[3],s*row[0]]);
        if(last)for(j=0;j<8;j++){
          var h=(j+1)%8;
          var c=i===2||i===10?brass:i===3||i===9?teal:i===11?dark:stave[j];
          m.face([last[j],last[h],ring[h],ring[j]],c,c===brass?"metal":"post")
        }
        last=ring
      }
      for(j=0;j<8;j++)m.face([last[j],last[(j+1)%8],[0,-.125,s*.51]],j<3?bronze:brass,"metal");
      m.face([[0,-.008,.12*s],[.008,-.006,.134*s],[0,-.004,.146*s],[-.008,-.006,.134*s]],gold,"metal")
    }
  }else if(id==="arrow"){
    m.beam(0,0,0,0,.714,0,.005,ash,"post",8,.006);
    m.beam(0,0,0,0,.022,0,.0065,leather,"cloth",7);
    for(i=0;i<3;i++){
      a=tau*i/3+.36;
      var vane=function(y,r,d){return [r*Math.cos(a)-(d||0)*Math.sin(a),y,r*Math.sin(a)+(d||0)*Math.cos(a)]};
      m.face([vane(.025,.004),vane(.023,.02),vane(.055,.018),vane(.056,.004)],i?flax:rust,"cloth");
      m.face([vane(.056,.004),vane(.055,.018),vane(.113,.012),vane(.138,.004)],i?flax:brass,"cloth");
      if(m.detail)for(j=0;j<4;j++){
        var u=.056+j*.014;
        m.face([vane(u,.005,.0003),vane(u+.002,.005,.0003),vane(u-.006,.015-j*.0014,.0003),vane(u-.008,.015-j*.0014,.0003)],i?ash:rust,"cloth")
      }
    }
    m.beam(0,.125,0,0,.147,0,.0065,rust,"cloth",7);
    m.beam(0,.679,0,0,.711,0,.008,leather,"post",8);
    m.beam(0,.705,0,0,.733,0,.0085,iron,"metal",7,.005);
    for(s=-1;s<=1;s+=2){
      var wing=[s*.022,.707,0],tip=[0,.78,0];
      for(j=-1;j<=1;j+=2){
        var ridge=[0,.723,j*.008];
        m.face([wing,ridge,tip],s*j<0?steel:iron,"metal");
        m.face([wing,ridge,[0,.719,0]],"#383b45","metal")
      }
    }
  }else if(id==="shield"){
    grip(.088);
    // Section through the rolled rim, concentric with a staved wooden disk.
    var count=m.detail?32:20;
    function rim(angle,r,y){return [Math.cos(angle)*r,y,Math.sin(angle)*r]}
    m.beam(0,.062,0,0,.088,0,.231,dark,"wood",count);
    var profile=[[.211,.061,dark],[.219,.054,bronze],[.225,.051,brass],
      [.238,.051,gold],[.243,.055,bronze],[.25,.063,brass],[.25,.087,gold],
      [.241,.097,brass],[.22,.096,bronze],[.213,.088]];
    for(i=0;i<count;i++){
      a=i*tau/count;b=(i+1)*tau/count;
      for(j=1;j<profile.length;j++){
        var prev=profile[j-1],next=profile[j];
        m.face([rim(a,prev[0],prev[1]),rim(b,prev[0],prev[1]),rim(b,next[0],next[1]),rim(a,next[0],next[1])],prev[2],"metal")
      }
      m.face([[0,.089,0],rim(a,.218,.089),rim(b,.218,.089)],rust,"cloth")
    }
    // Individual boards terminate beneath the lip. The slim dark gaps and
    // opposing bevels remain visible on the rear, which faces the player.
    for(i=-4;i<=4;i++){
      x=i*.049;
      for(j=-1;j<=1;j+=2){
        var x1=x+.0001*j,x2=x+.0235*j;
        var za=Math.sqrt(.228*.228-x1*x1),zb=Math.sqrt(.228*.228-x2*x2);
        m.face([[x1,.059,za],[x2,.06,zb],[x2,.06,-zb],[x1,.059,-za]],["#9e552b","#864326","#ad6136"][(i+4)%3],"post")
      }
    }
    for(i=0;i<12;i++){
      a=i*tau/12;
      x=.231*Math.cos(a);z=.231*Math.sin(a);
      m.beam(x,.05,z,x,.043,z,.008,bronze,"metal",6,.005);
      m.face([rim(a,.094,.09),rim(a-.105,.127,.09),rim(a,.202,.09),rim(a+.105,.127,.09)],brass,"metal")
    }
    m.beam(0,.09,0,0,.1,0,.091,brass,"metal",n);
    m.ball(0,.098,0,.078,.043,.078,bronze,"metal",n,4);
    for(s=-1;s<=1;s+=2){
      z=.091*s;
      m.box(0,.052,z,.362,.017,.036,leather,"wood");
      m.box(0,.038,z,.079,.023,.052,bronze,"metal");
      m.beam(0,0,z,0,.052,z,.017,bronze,"metal",8,.024);
      for(j=-2;j<=2;j++)if(j)m.beam(j*.076,.043,z,j*.076,.034,z,.009,brass,"metal",7,.006)
    }
  }else if(id==="lamp"){
    // A wheel-thrown oil reservoir, with a loop large enough to clear the fist.
    var clay="#ae5231",glaze="#d9783f",slip="#f3b559",soot="#38231b";
    m.cyl(0,0,0,.013,.147,bronze,"metal",8);
    m.beam(0,0,.068,0,.064,.066,.013,brass,"metal",8);
    m.beam(0,.064,.066,0,.078,-.068,.013,bronze,"metal",8,.016);
    m.beam(0,0,-.068,0,.081,-.104,.013,bronze,"metal",8,.018);
    m.lathe(0,.126,[[-.135,0,clay],[-.135,.047,clay],[-.123,.052,ochre],
      [-.114,.073,clay],[-.092,.085,slip],[-.085,.086,glaze],[-.076,.076,clay],
      [-.069,.071,teal],[-.067,.06,slip],[-.064,.055,glaze],[-.059,.036,slip],
      [-.053,.032,clay],[-.053,.022,soot],[-.067,.021,bronze],[-.067,0]],m.detail?16:10);
    m.beam(0,.177,-.096,0,.221,-.085,.031,glaze,"clay",9,.018);
    m.cyl(0,.22,-.074,.019,.017,clay,"clay",9,.015);
    m.cyl(0,.22,-.064,.007,.013,soot,"post",6);
    if(m.lit){
      m.lathe(0,.22,[[-.063,0,"#ff912d","glow"],[-.049,.015,"#fff1ac","glow"],
        [-.035,.014,"#ffc039","glow"],[-.01,.006,"#ff8c29","glow"],[.007,0]],8)
    }
  }else if(id==="torch"){
    m.cyl(0,0,.058,.016,.492,wood,"post",n,.021);
    m.cyl(0,0,-.17,.018,.028,dark,"cloth",n);
    m.cyl(0,0,.169,.021,.031,leather,"cloth",n);
    m.cyl(0,0,.186,.022,.009,brass,"metal",n);
    // Oil-soaked cloth strips are thickest at the head. The charred folds
    // are still visible when the torch has been extinguished.
    m.lathe(0,0,[[.193,.02,dark],[.216,.034,"#89533c","cloth"],
      [.242,.042,"#ae8052","cloth"],[.279,.049,leather,"cloth"],
      [.31,.052,dark,"cloth"],[.331,.04,"#51312a","cloth"],[.34,0]],n);
    for(i=0;i<4;i++){
      z=.215+i*.026;
      m.beam(0,0,z,0,0,z+.011,.037+.005*i,i===3?dark:i%2?ochre:ash,"cloth",n,.039+.005*i)
    }
    if(m.lit){
      for(i=-1;i<=1;i++){
        z=i===0?.483:i>0?.427:.396;
        m.lathe(i*.029,i*.007,[[.313,0,"#f66b19","glow"],[.339,.03,"#ff9126","glow"],
          [.364,.027,i?"#ff9930":"#ffdf7a","glow"],[z,.011,"#fb7721","glow"],[z+.02,0]],7);
      }
      m.lathe(0,-.03,[[.324,0,"#ffb945","glow"],[.354,.023,"#fff3bc","glow"],
        [.387,.016,"#ffcc47","glow"],[.432,0]],7)
    }
  }else if(id==="stone"){
    m.ball(0,0,0,.035,.033,.034,"#948a79","stone",10,6)
  }else if(id==="pouch"){
    m.lathe(0,0,[[-.039,0,dark],[-.037,.022,leather],[-.016,.047,"#95522e"],
      [.001,.055,leather],[.006,.055,ash],[.006,.05,dark],[-.018,.043,leather],
      [-.031,.023,dark],[-.032,0]],n,.77);
    for(s=-1;s<=1;s+=2){
      m.box(s*.049,0,-.001,.013,.023,.012,leather,"post");
      m.cyl(s*.049,0,.006,.005,.006,brass,"metal",7)
    }
  }else return false;
  return true
}

  // A transparent, independent depth buffer keeps a sleeve out of walls,
  // while the fingers, handle, shaft and bowstring occlude each other.
  var armsLayer=null,drawViewBody=null;
  function handLayer(){
    var w=fpRoom.w,h=fpRoom.h;
    if(!armsLayer||armsLayer.w!==w||armsLayer.h!==h){
      armsLayer={w:w,h:h,wallQ:new Float32Array(w),main:fpPanel(w,h),
        fDepth:new Float32Array(w*h),edges:new Float64Array(h*8)}
    }
    var layer=armsLayer;
    layer.fDepth.fill(0);layer.main.data.fill(0);
    layer.f=Math.min(h*.97,w*.58);layer.closest=100;
    return layer
  }
  function drawHands(){
    var r=handLayer(),still=fpAir.still,dt=clamp(frameTime,.001,.069);
    var main=P.eq.main&&P.eq.main.id,off=P.eq.off&&P.eq.off.id;
    var foc=+!!fightFocused(),lit=!!lightR(),fine=!OPT.low;
    if(!drawViewBody||drawViewBody.hero!==P){
      drawViewBody={hero:P,yaw:P.fa,pitch:fpPitch,hold:foc,sway:0,nod:0,main:main,off:off,swap:0,lower:0}
    }
    var state=drawViewBody;
    if(main!==state.main||off!==state.off){
      state.main=main;state.off=off;state.swap=still?0:1
    }
    state.swap=Math.max(0,state.swap-5*dt);
    state.hold+=(foc-state.hold)*(1-Math.exp(-dt*16));
    state.lower+=((P.act?1:0)-state.lower)*(1-Math.exp(-dt*12));
    state.sway=clamp(state.sway*Math.exp(-dt*11)-angD(P.fa,state.yaw)*.052,-.036,.036);
    state.nod=clamp(state.nod*Math.exp(-dt*12)-(fpPitch-state.pitch)*.212,-.029,.029);
    state.yaw=P.fa;state.pitch=fpPitch;
    var push=P.shoveT>0?clamp(1-P.shoveT/.35,0,1):-1;
    var swing=push<0&&P.swing>0&&main,aim=state.hold;
    var phase=swing?clamp((P.swA||0)/Math.max(.05,P.swDur||.5),0,1):0;
    var beat=fpThump(),step=P.walkPh||0,pace=still?0:clamp(P.mv||0,0,1.2);
    var lift=still?0:Math.sin(TM*2.45)*.003+Math.sin(step*2)*pace*.008;
    var drift=still?0:Math.sin(step)*pace*.012+state.sway*(1-.66*aim);
    lift+=(still?0:state.nod)-(P.hurtT>0?.04*P.hurtT:0)-state.swap*.126-state.lower*.106;
    var fabric=P.eq.body&&P.eq.body.id;
    var sleeves=fabric==="cloak"||fabric==="robe"?"red":fabric==="tunic"||fabric==="breast"?"blue":"linen";
    var reach=push<0?0:push<.18?smoothUnit(.19+push*4.6):1-smoothUnit((push-.24)/.76);
    var grab=P.grabT>0;
    if(grab)reach=Math.max(reach,still?.63:.63+.065*Math.sin(TM*19));
    var blocked=off==="shield",loaded=main==="bow"||main==="sling";
    var ready=push<0||blocked?0:reach;
    var impact=beat?beat.power*Math.exp(-beat.age*20)*Math.sin(beat.age*69):0;
    var bounce=impact*.017;
    function drawItem(id,root,joints){
      var mesh=model("!"+id,fine,lit&&(id==="torch"||id==="lamp"));
      if(!mesh)return;
      var obj={mesh:mesh,view:true,detail:fine,bones:joints||{"":root},pose:{x:fpX,y:fpY,fx:1,fy:0}};
      skin(obj);drawModel(r,obj,1,0,r.f,r.h*.5)
    }
    function pose(s,x,y,z,rx,ry,rz){
      var root=pivot(0,0,0,[x*s+drift,y,z+lift+fpEye],rx,ry,rz);
      if(s<0){root[0]*=-1;root[1]*=-1;root[2]*=-1}
      return root
    }
    function arm(s,root,open,bend,spread){
      var wrist=open?point(root,0,0,0):point(root,.026,-.078,-.011);
      var ex=wrist[0]-s*(.337+.032*reach),ey=wrist[1]-.092,ez=wrist[2]-(fpEye-.41);
      // Point the sleeve down the line from the elbow to the wrist.
      var fore=pivot(0,0,0,wrist,Math.atan2(ez,hyp(ex,ey)),0,Math.atan2(-ex,ey));
      drawItem(sleeves,fore);
      if(open)drawItem("open",root,handJoints(root,bend,spread));
      else drawItem("fist",root)
    }
    function cable(from,to,id){
      if(hyp(to[0]-from[0],to[1]-from[1])+Math.abs(to[2]-from[2])>.003)
        drawItem(id,tether(from,to))
    }
    function empty(s,raise){
      var ext=ready||((grab||!main&&!off)?reach:0);
      var flex=(1-ext)*(.38+.036*s-.15*raise)+.045;
      var x=.212+.008*s-.048*raise-.099*ext;
      var y=.411+.013*s+.046*raise+.194*ext-bounce;
      var z=-.176-.005*s+.04*raise+.123*ext+.008*pace*Math.cos(step)*s;
      var root=pose(s,x,y,z,.52+.13*raise+.57*ext,-.19+.36*ext,.2-.02*ext);
      arm(s,root,true,flex,2.1-.51*ext)
    }
    function auxiliary(){
      if(!off){empty(-1,aim);return}
      var defend=blocked?Math.max(aim,reach):0;
      var x=.237-.081*defend,y=.442+.164*defend+.084*reach-bounce;
      var z=(off==="lamp"?-.101:-.149)+.081*defend-(blocked?0:reach*.055);
      var grip=pose(-1,x,y,z,blocked?-.15:off==="torch"?-.63:.01,.065,.31);
      arm(-1,grip,false);
      var gear=pose(-1,x,y,z,blocked?.17*(1-defend):off==="torch"?-.54:0,
          blocked?.1:off==="torch"?-.06:0,blocked?.77*(1-defend):.2);
      drawItem(off,gear)
    }
    function tool(){
      var move=MOVES[main]||MOVES.fist,mode=move[6],heavy=P.combo===3;
      var thrust=mode==="thrust"&&!heavy,smash=mode==="smash"||heavy;
      var second=P.combo===2,reverse=second?-1:1;
      var angle=main==="sword"||main==="goad"||main==="staff"?-1.01:main==="stick"?-.86:-.65;
      var roll=main==="axe"||main==="hammer"?-.83:main==="staff"?-.32:.032;
      var wind=0,through=0,finish=0,drive=0;
      if(swing){
        var peak=P.contactFrame||.28;
        // A successful blow arrests the arc at its actual contact frame.
        var after=phase-peak,stop=fpBeat&&fpBeat.owner===P&&!fpBeat.push;
        var follow=stop?.25:.195;
        wind=smoothUnit(phase/(peak*.47))*(1-smoothUnit((phase-peak*.47)/(peak*.53)));
        through=smoothUnit((phase-peak*.4)/(peak*.6));
        finish=smoothUnit((after-follow)/Math.max(.125,(stop?.88:1)-peak-follow));
        drive=through*(1-finish);
        through=drive*smoothUnit((after-(stop?.075:0))/(follow*.84))*(stop?.51:1)
      }
      var x=.202-.054*aim,y=.454+.043*aim,z=-.138+.058*aim;
      var rx=angle-.25*aim,ry=-.12+.10*aim,rz=roll;
      var lower=reach*(blocked?.065:.084);
      if(thrust){
        x+=.045*wind-.165*drive;
        y+=.252*drive-.086*wind;z-=.048*wind-.062*drive+.028*through;
        rx+=( -1.425-rx)*drive-.19*wind;ry+=.18*wind+.15*drive;rz+=.092*drive
      }else if(smash){
        x+=.069*wind-.140*drive-.11*through;
        y+=.154*drive-.092*wind;z+=.147*wind+.092*drive-.107*through;
        rx+=(.034-rx)*wind+(-1.505-rx)*drive-.52*through;
        ry+=.21*wind-.18*drive-.28*through;rz*=1-.78*drive
      }else{
        x+=(second?-.339:.104)*wind-.094*drive-.196*through*reverse;
        y+=.132*drive-.083*wind;
        z+=.112*wind+.084*drive-.06*through;
        rx+=.61*wind+(-1.48-rx)*drive+.31*through;
        ry+=(.65*reverse-ry)*wind+(-.144-ry)*drive-.50*reverse*through;
        rz+=.28*reverse*through
      }
      y-=bounce;z+=bounce*.6-lower;x+=.065*reach;
      var root=pose(1,x,y,z,rx,ry,rz);
      // The handle and the fist turn together around the shaft. Let the
      // weapon lead in pitch, so the wrist never flips under the forearm.
      var fist=pose(1,x,y,z,rx*.48,ry*.74,.36+rz*.27);
      arm(1,fist,false);drawItem(main,root)
    }
    function archery(){
      var shot=swing&&P.combo!==3,release=shot?1-smoothUnit(phase):0;
      var drawn=Math.max(aim,release),nocked=cnt("arrow")&&!shot,hold=nocked?drawn:0;
      var jolt=shot?Math.sin(phase*17)*release*.022:0;
      var x=.178-.108*drawn,y=.56+.139*drawn,z=-.160+.046*drawn;
      var root=pose(-1,x,y+jolt,z,-.06,.32*(1-drawn),.07);
      arm(-1,pose(-1,x,y+jolt,z,-.15,.08,.16),false);
      drawItem("bow",root);
      var top=point(root,0,-.125,.51),bottom=point(root,0,-.125,-.51);
      var notch=point(root,0,-.125-(nocked?.043+.216*hold:0),nocked?.054:0);
      // Cant the bow while the arrow is held low. Draw its nock to the
      // cheek along the weapon's axis as the player sights down the shaft.
      if(nocked)notch[0]+=.142-.036*hold;
      cable(notch,top,"string");cable(notch,bottom,"string");
      if(nocked){
        var to=point(root,-.026,.075,.054);
        var dx=to[0]-notch[0],dy=to[1]-notch[1];
        drawItem("arrow",pivot(0,0,0,notch,Math.atan2(to[2]-notch[2],hyp(dx,dy)),0,Math.atan2(-dx,dy)));
        var hand=pose(1,0,0,0,.26,.035,.48);
        hand[3]=notch[0]+.045;hand[7]=notch[1]-.016;hand[11]=notch[2]-.045;
        arm(1,hand,false)
      }else empty(1,.35*release)
    }
    function sling(){
      var shot=swing&&P.combo!==3,fling=shot?1-smoothUnit(phase):0;
      var wind=Math.max(aim,fling),a=still?.4:TM*10;
      var root=pose(1,.191-.093*fling,.435+.16*fling,-.117+.101*wind,-.34,.08,.34);
      arm(1,root,false);
      var pouch=pose(1,.11+.12*wind*Math.cos(a),.52+.16*wind*Math.sin(a)+.15*fling,.009+.112*wind,0,.11,0);
      if(!shot&&cnt("stone"))drawItem("stone",pouch);
      drawItem("pouch",pouch);
      for(var side=-1;side<=1;side+=2)cable(point(root,0,0,.045*side),point(pouch,.05*side,0,0),"cord");
      auxiliary()
    }
    if(loaded&&!grab&&push<0){
      if(main==="bow")archery();else sling()
    }else if(!main||loaded){
      if(off)auxiliary();else empty(-1,aim);
      empty(1,aim)
    }else{
      auxiliary();
      tool()
    }
    fpPanelDraw(r.main)
  }

  // Admit light only from a visible red pixel in front of the face. The
  // depth buffer also clips the halo against helmets, doors and furniture.
  function emberEyes(r,co,si,f,hz){
    var pixels=r.main.data,depth=r.fDepth;
    for(var i=0;i<r.people.length;i++){
      var obj=r.people[i];
      if(!obj.enemy||obj.kind==="archer"||obj.actor.dead)continue;
      var p=obj.pose,b=obj.bones.head;
      for(var s=-1;s<=1;s+=2){
        var pt=point(b,.043*s,.125,1.392);
        var x=p.x-fpX+p.fy*pt[0]+p.fx*pt[1],y=p.y-fpY-p.fx*pt[0]+p.fy*pt[1];
        var d=x*co+y*si;if(d<.22)continue;
        var k=f/d,u=r.w*.5+(y*co-x*si)*k,v=hz+(fpEye-pt[2])*k;
        if(u<0||v<0||u>=r.w||v>=r.h)continue;
        var radius=clamp(.087*k,2,26),visible=false;
        var search=Math.ceil(radius*.43);
        for(var row=Math.max(0,(v|0)-search);row<=Math.min(r.h-1,(v|0)+search)&&!visible;row++){
          for(var col=Math.max(0,(u|0)-search);col<=Math.min(r.w-1,(u|0)+search);col++){
            var j=row*r.w+col,color=pixels[j];
            if((color&255)>188&&((color>>8)&255)<87&&Math.abs(depth[j]*d-1)<.082){
              visible=true;break
            }
          }
        }
        if(!visible)continue;
        var strength=(fpAir.still?.94:.91+.09*Math.cos(obj.gait.clock*3+obj.gait.seed))*(1-fpMist(d));
        for(row=Math.max(0,Math.floor(v-radius));row<Math.min(r.h,v+radius);row++){
          for(col=Math.max(0,Math.floor(u-radius));col<Math.min(r.w,u+radius);col++){
            j=row*r.w+col;
            if(r.wallQ[col]*(d-.015)>1||depth[j]*(d-.046)>1)continue;
            var du=(col+.5-u)/radius,dv=(row+.5-v)/radius;
            var a=1-du*du-1.68*dv*dv;if(a<=0)continue;
            color=pixels[j];var add=strength*a*a*a;
            pixels[j]=fpRGB((color&255)+132*add,((color>>8)&255)+5*add,((color>>16)&255)+3*add)
          }
        }
      }
    }
  }

  function model(id,detail,lit){
    var key=id+":"+Number(detail)+":"+Number(lit);
    if(key in library)return library[key];
    var verts=[],faces=[],lookup=new Map(),turn=Math.PI*2,bone="",view=id[0]==="!",actor=id[0]==="@"||view;
    function vertex(v){
      var tag=bone+":"+(Math.round(v[0]*1e5)+","+Math.round(v[1]*1e5)+","+Math.round(v[2]*1e5));
      var p=lookup.get(tag);
      if(!p){
        p={bone:bone,bx:v[0],by:v[1],bz:v[2],inactive:false,x:v[0],y:v[1],z:v[2],side:0,d:0,q:0,s:0,t:0};
        verts.push(p);lookup.set(tag,p)
      }
      return p
    }
    function face(points,col,mat,one,bevel){
      var a=points[0],b=points[1],c=points[2];
      var u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
      var nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x,len=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if(len<1e-10)return;
      nx/=len;ny/=len;nz/=len;
      var tex=mat==="wood"?1:mat==="post"?2:mat==="cloth"?3:mat==="stone"?4:mat==="glow"?5:mat==="metal"?6:0;
      var hex=parseInt(col.replace("#",""),16);
      var color=fpRGB(hex>>16,(hex>>8)&255,hex&255);
      var axis=Math.abs(nz)>.72?2:Math.abs(nx)>Math.abs(ny)?0:1;
      var edge=null;
      if(bevel&&!actor){
        var u0=a[axis===0?1:0],u1=c[axis===0?1:0],v0=a[axis===2?1:2],v1=c[axis===2?1:2];
        var thick=Math.min(.012,Math.abs(u1-u0)*.22,Math.abs(v1-v0)*.22);
        if(thick>.002)edge=[Math.min(u0,u1)+thick,Math.max(u0,u1)-thick,Math.min(v0,v1)+thick,Math.max(v0,v1)-thick]
      }
      faces.push({p:points.map(vertex),ax:nx,ay:ny,az:nz,nx:nx,ny:ny,nz:nz,one:!!one,col:color,tex:tex,axis:axis,edge:edge})
    }
    function box(x,y,z,w,d,h,c,m){
      var p=[];
      for(var i=0;i<8;i++)p.push([x+(i&1?w:-w)*.5,y+(i&2?d:-d)*.5,z+(i&4?h:-h)*.5]);
      function quad(a,b,e,f){face([p[a],p[b],p[e],p[f]],c,m,true,true)}
      quad(0,2,3,1);quad(4,5,7,6);quad(0,1,5,4);quad(2,6,7,3);quad(0,4,6,2);quad(1,3,7,5)
    }
    function lathe(x,y,profile,n,sy){
      var last;
      for(var j=0;j<profile.length;j++){
        var r=profile[j],ring=[];
        for(var i=0;i<n;i++){
          var a=turn*i/n;
          ring.push([x+Math.cos(a)*r[1],y+Math.sin(a)*r[1]*(sy||1),r[0]])
        }
        if(last)for(var i=0;i<n;i++){
          var k=(i+1)%n,p=profile[j-1];
          var points=!p[1]?[last[i],ring[k],ring[i]]:!r[1]?[last[i],last[k],ring[i]]:[last[i],last[k],ring[k],ring[i]];
          face(points,p[2],p[3],true)
        }
        last=ring
      }
    }
    function beam(x,y,z,x2,y2,z2,r,c,m,n,r2){
      var dx=x2-x,dy=y2-y,dz=z2-z,len=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(!len)return;
      dx/=len;dy/=len;dz/=len;
      var h=Math.sqrt(dx*dx+dy*dy),ux=h?-dy/h:1,uy=h?dx/h:0,vx=-dz*uy,vy=dz*ux,vz=h;
      var lower=[],upper=[];n=n||6;
      if(r2==null)r2=r;
      for(var i=0;i<n;i++){
        var co=Math.cos(turn*i/n),si=Math.sin(turn*i/n);
        var a=ux*co+vx*si,b=uy*co+vy*si,d=vz*si;
        lower.push([x+a*r,y+b*r,z+d*r]);upper.push([x2+a*r2,y2+b*r2,z2+d*r2])
      }
      for(var i=0;i<n;i++){
        var k=(i+1)%n;
        face([lower[i],lower[k],upper[k],upper[i]],c,m,true)
      }
      if(r2)face(upper,c,m,true);
      face(lower.reverse(),c,m,true)
    }
    function cyl(x,y,z,r,h,c,m,n,r2){beam(x,y,z-h*.5,x,y,z+h*.5,r,c,m,n||10,r2)}
    function ball(x,y,z,rx,ry,rz,c,m,n,rows){
      var a=[];rows=rows||4;
      for(var j=0;j<=rows;j++){
        var t=(j/rows-.5)*Math.PI;
        a.push([z+rz*Math.sin(t),!j||j===rows?0:rx*Math.cos(t),c,m])
      }
      lathe(x,y,a,n||8,ry/rx)
    }
    var api={box:box,cyl:cyl,beam:beam,ball:ball,lathe:lathe,face:face,detail:detail,lit:lit,dry:!lit};
    if(actor){
      var kind=id.slice(1);
      api.part=function(part){bone=part};
      if(view){
        if(kind==="string"||kind==="cord"){
          api.cyl(0,0,.5,kind==="cord"?.0046:.0021,1,kind==="cord"?"#a76637":"#f2dfb5","",5)
        }else if(!playerGear(kind,api)&&!playerSupport(kind,api))palmMesh(kind,api)
      }else if(kind==="archer"){legionModel(api);bowGear(api)}
      else if(ET[kind])fiendModel(kind,api);
      else neighborModel(kind,api)
    }else carpentry(id,api)||pottery(id,api)||marketModel(id,api);
    if(!verts.length)return library[key]=null;
    var back=0,front=0,half=0;
    verts.forEach(function(p){back=Math.min(back,p.y);front=Math.max(front,p.y);half=Math.max(half,Math.abs(p.x))});
    return library[key]={v:verts,faces:faces,back:back,front:front,half:half}
  }

// Room furniture in tile units. The back is -Y. Every piece has a finished
// reverse face because a movable piece can be seen from either side.
function carpentry(id,m){
  var oak="#bc773c",cedar="#9d532c",dark="#60321e",honey="#dc9b53",deep="#3d2422",
      linen="#ffedc6",flax="#dfba89",sea="#247780",mint="#71b5a3",red="#a53734",
      bronze="#ba6b35",gold="#ffc04e",iron="#453c42",steel="#94a4ad",clay="#c55730";
  var i,j,s,t,x,y,z,col;
  function plank(x,y,z,w,d,h,c,mat){m.box(x,y,z,w,d,h,c,mat||"wood")}
  function post(x,y,z,w,d,h,c){plank(x,y,z,w,d,h,c,"post")}
  function brass(x,y,z,w,d,h,c){plank(x,y,z,w,d,h,c,"metal")}
  function cloth(x,y,z,w,d,h,c){plank(x,y,z,w,d,h,c,"cloth")}
  function loopPoint(u,r){return [.064+Math.sin(u)*r,.283,.869+Math.cos(u)*r]}
  function pot(x,y,b,c){
    m.cyl(x,y,b+.064,.075,.128,c,"clay",7,.107);
    m.cyl(x,y,b+.118,.11,.021,linen,"clay",7);
    m.cyl(x,y,b+.157,.107,.06,c,"clay",7,.046);
    m.cyl(x,y,b+.21,.044,.052,c,"clay",7,.057);
    if(m.detail)m.cyl(x,y,b+.235,.04,.005,deep,"clay",8)
  }
  if(id==="wardrobe"){
    // Narrow shadow lines separate the two doors, cedar planks and cornice.
    plank(0,-.033,.833,.825,.448,1.4,dark);
    plank(0,-.012,.131,.892,.542,.073,dark);
    plank(0,-.013,.177,.862,.526,.036,oak);
    plank(0,-.014,1.526,.897,.535,.069,dark);
    plank(0,0,1.583,.94,.58,.05,honey);
    for(s=-1;s<=1;s+=2){
      x=s*.385;
      for(t=-1;t<=1;t+=2)post(x,t*.19,.05,.092,.104,.1,cedar);
      post(s*.406,-.008,.846,.048,.484,1.305,cedar);
      post(x,.223,.844,.055,.055,1.305,oak);
      post(s*.04,.221,.844,.056,.052,1.305,oak);
      post(s*.008,.227,.843,.012,.046,1.305,deep);
      post(s*.213,.197,.84,.384,.041,1.29,deep);
      for(j=0;j<3;j++){
        post(s*(.119+j*.095),.213,.833,.091,.025,1.197,[cedar,"#b46230","#9a4c29"][j])
      }
      for(j=0;j<3;j++)plank(s*.212,.232,[.243,.768,1.448][j],.297,.04,.063,oak);
      for(j=0;j<2;j++){
        z=j===0?.312:1.379;
        brass(s*.351,.253,z,.129,.017,.037,iron);
        if(m.detail)brass(s*.306,.264,z,.014,.009,.014,gold)
      }
      if(m.detail){
        post(s*.432,-.177,.842,.024,.053,1.284,oak);
        for(j=0;j<2;j++)plank(s*.431,-.023,j===0?.259:1.431,.023,.402,.056,oak)
      }
    }
    brass(.064,.253,.913,.082,.019,.098,bronze);
    m.beam(.064,.26,.918,.064,.286,.918,.023,gold,"metal",7);
    // The ring has an empty centre and catches a highlight on its upper arc.
    for(i=0;i<8;i++){
      var a=i*Math.PI/4,b=a+Math.PI/4;
      m.face([loopPoint(a,.056),loopPoint(b,.056),loopPoint(b,.038),loopPoint(a,.038)],i===2||i===5?bronze:gold,"metal")
    }
    cloth(.113,-.013,1.641,.446,.288,.066,sea);
    cloth(.118,-.012,1.698,.411,.265,.049,linen);
    if(m.detail){
      cloth(.264,-.012,1.7,.016,.269,.051,red);
      cloth(.24,-.012,1.7,.009,.269,.051,red);
      cloth(.273,-.013,1.639,.028,.291,.069,mint)
    }
  }else if(id==="shelf"||id==="smith"||id==="carp"||id==="scrollbox"){
    post(0,-.213,.666,.824,.045,1.232,dark);
    for(s=-1;s<=1;s+=2){
      post(s*.409,-.009,.653,.066,.461,1.306,cedar);
      post(s*.406,.223,.681,.078,.069,1.231,oak)
    }
    plank(0,0,.056,.908,.506,.112,dark);
    plank(0,0,1.31,.94,.54,.067,honey);
    for(i=0;i<4;i++)plank(0,.014,.13+.375*i,.825,.457,.056,oak);
    for(i=0;i<3;i++){
      z=.158+.375*i;
      if(id==="scrollbox"){
        for(j=0;j<4;j++){
          x=(j-1.5)*.173;
          var h=z+.077,ink=(i+j)%2?red:sea;
          m.beam(x,-.123,h,x,.214,h,.077,(i+j)%3?linen:flax,"cloth",6);
          m.beam(x,.213,h,x,.22,h,.039,dark,"post",5);
          if(m.detail)m.beam(x,.101,h,x,.134,h,.079,ink,"cloth",6)
        }
      }else if(id==="smith"){
        for(j=-1;j<=1;j++){
          x=j*.23;
          if(i===1){
            post(x,.064,z+.131,.042,.044,.262,honey);
            brass(x,.064,z+.249,.088,.239,.092,steel);
            brass(x,.172,z+.25,.092,.029,.097,iron)
          }else for(t=0;t<2+(j===0?1:0);t++)
            brass(x,.042,z+.046+t*.092,.203,.318,.092,(i+j+t)%2?iron:steel)
        }
      }else if(id==="carp"){
        if(i===1){
          for(j=0;j<3;j++)plank(0,.043,z+.042+j*.084,.656-j*.033,.297,.084,[cedar,honey,oak][j])
        }else for(j=-1;j<=1;j++){
          x=j*.232;
          m.beam(x,-.126,z+.113,x,.211,z+.113,.113,cedar,"wood",9);
          m.beam(x,.209,z+.113,x,.215,z+.113,.093,flax,"wood",9)
        }
      }else if(i===1){
        cloth(.131,.017,z+.052,.361,.295,.104,sea);
        cloth(.15,.015,z+.149,.34,.268,.09,flax);
        cloth(.246,.017,z+.05,.021,.299,.107,mint);
        pot(-.192,.045,z,clay)
      }else{
        pot(i?.212:-.212,.034,z,i?sea:"#944129");
        x=i?-.124:.124;
        m.cyl(x,.063,z+.066,.096,.132,i?oak:clay,"clay",8,.158);
        m.cyl(x,.063,z+.129,.161,.02,i?flax:honey,"clay",8);
        if(m.detail)for(j=-1;j<=1;j++)
          m.ball(x+.088*j,j?.081:.025,z+.155,.056,.055,.056,["#9b4030","#e99b3c","#889244"][j+1],"clay",6,3)
      }
    }
  }else if(id==="bed"){
    // Raise the rope frame off the floor, leaving the gap visible underneath.
    for(s=-1;s<=1;s+=2){
      for(t=-1;t<=1;t+=2){
        z=t<0?.72:.464;
        post(.34*s,.55*t,z/2,.09,.1,z,cedar);
        plank(.34*s,.55*t,z,.096,.096,.035,oak)
      }
      plank(.335*s,0,.303,.074,1.02,.128,oak);
      plank(0,.55*s,.336,.608,.081,.105,cedar)
    }
    plank(0,-.552,.529,.608,.065,.281,oak);
    plank(0,-.552,.68,.628,.087,.033,honey);
    cloth(0,0,.416,.678,1.035,.146,flax);
    cloth(0,-.36,.525,.508,.225,.092,linen);
    cloth(0,-.364,.58,.452,.185,.027,"#fff6dd");
    cloth(0,.159,.494,.736,.714,.061,sea);
    cloth(0,-.148,.525,.755,.11,.048,mint);
    cloth(0,-.114,.551,.751,.011,.007,linen);
    for(s=-1;s<=1;s+=2){
      cloth(s*.358,.158,.434,.042,.716,.162,sea);
      cloth(s*.36,-.147,.454,.044,.112,.166,mint)
    }
    for(i=0;i<2;i++){
      y=.306+.072*i;
      cloth(0,y,.525,.75,i?.018:.032,.01,linen);
      for(s=-1;s<=1;s+=2)cloth(s*.378,y,.441,.01,i?.018:.032,.164,linen)
    }
    cloth(0,.506,.45,.591,.042,.122,sea);
    if(m.detail)for(i=-4;i<=4;i++)cloth(i*.063,.529,.395,.018,.012,.091,flax)
  }else if(id==="bench"||id==="table"){
    var table=id==="table",length=table?.7:.4,high=table?.663:.405;
    for(s=-1;s<=1;s+=2){
      for(t=-1;t<=1;t+=2)post(.377*s,(length/2-.076)*t,high/2-.035,.099,.095,high-.07,dark);
      plank(0,(length/2-.077)*s,high-.125,.761,.073,.109,cedar);
      plank(.378*s,0,high-.134,.066,length-.115,.101,cedar)
    }
    var count=table?4:2;
    for(i=0;i<count;i++)plank(0,((i+.5)/count-.5)*length,high-.038,.94,length/count-.004,.076,[oak,honey,"#af6235","#c37a45"][i]);
    if(table){
      cloth(-.19,0,high+.007,.235,.708,.014,red);
      for(s=-1;s<=1;s+=2){
        cloth(-.19,s*.352,high-.068,.235,.016,.151,red);
        cloth(-.19,s*.36,high-.112,.229,.007,.016,flax);
        cloth(-.19+.083*s,0,high+.016,.012,.704,.006,flax)
      }
      pot(-.187,-.081,high+.014,clay);
      m.cyl(.186,.058,high+.021,.131,.042,linen,"clay",12,.18);
      for(s=-1;s<=1;s+=2)m.ball(.186+s*.064,.058,high+.089,.061,.118,.051,honey,"cloth",8,4)
    }else{
      for(s=-1;s<=1;s+=2)plank(.377*s,0,.15,.072,.252,.07,oak);
      plank(0,0,.15,.698,.047,.062,oak)
    }
  }else if(id==="chest"||id==="open"||id==="holy"||id==="wchest"||id==="cavebox"){
    var sacred=id==="holy",open=id==="open";
    col=sacred?"#ce7d2a":id==="wchest"?"#254c52":id==="cavebox"?"#784d3a":cedar;
    var trim=sacred?gold:id==="wchest"?steel:id==="cavebox"?iron:"#654438";
    for(s=-1;s<=1;s+=2)plank(s*.305,0,.053,.11,.505,.106,dark);
    plank(0,0,.104,.92,.55,.057,trim);
    for(s=-1;s<=1;s+=2){
      for(j=0;j<3;j++)plank(0,s*.238,.185+.109*j,.861,.045,.106,col);
      post(s*.414,0,.295,.049,.442,.33,col);
      for(t=-1;t<=1;t+=2){
        brass(s*.305,t*.258,.286,.069,.036,.371,trim);
        if(t>0&&m.detail)for(j=0;j<2;j++)brass(s*.305,.277,.178+.225*j,.022,.01,.022,gold)
      }
      brass(s*.433,0,.46,.044,.503,.044,trim);
      brass(0,s*.244,.46,.907,.054,.044,trim)
    }
    if(open){
      plank(0,0,.157,.793,.436,.051,deep);
      plank(0,-.234,.734,.912,.102,.528,oak);
      plank(0,-.181,.731,.772,.018,.396,dark);
      for(s=-1;s<=1;s+=2)brass(s*.305,-.228,.735,.064,.124,.548,trim)
    }else{
      plank(0,0,.536,.9,.546,.11,col);
      for(j=-1;j<=1;j++)plank(0,j*.156,.596,.843,.155,.048,col);
      for(s=-1;s<=1;s+=2){
        brass(s*.305,0,.535,.073,.568,.124,trim);
        brass(s*.305,0,.603,.074,.486,.059,trim)
      }
      brass(0,.27,.457,.144,.039,.192,trim);
      brass(0,.284,.46,.12,.016,.154,bronze);
      brass(0,.296,.46,.041,.01,.054,deep);
      if(m.detail)for(s=-1;s<=1;s+=2)brass(.039*s,.296,.508,.014,.009,.014,gold);
      if(sacred){
        cloth(0,0,.628,.247,.247,.026,red);
        m.ball(0,0,.663,.078,.078,.067,sea,"metal");
        for(s=-1;s<=1;s+=2)for(t=-1;t<=1;t+=2)m.cyl(s*.305,t*.17,.65,.041,.037,gold,"metal",8,.029)
      }
    }
  }else return false;
  return true
}

// Turned pottery, stonework and the village smithy. Dimensions are in tiles.
// Ring profiles run up the outside and return down the inside of the vessel.
function pottery(id,m){
  var near=m.detail,pi=Math.PI,cos=Math.cos,sin=Math.sin;
  var stone=["#bba085","#d9be9c","#bfac97","#ac9077","#ceb192"];
  var ash="#34272c",wood="#a46034",oak="#cb894b",dark="#693826",steel="#858e95",iron="#46414a";
  var brass="#bc6c31",gold="#efa638",water="#37888d",coal="#ff852c",sun="#ffdc6f";
  var a,b,i,j,k,x,y,z,r,s;
  // A tapered prism in an arched opening, or a wedge in a masonry ring.
  function brick(y0,z0,a,b,r0,r1,lo,hi,color,upright){
    function point(t,r,p){
      return upright?[cos(t)*r,p,z0+sin(t)*r]:[cos(t)*r,y0+sin(t)*r,p]
    }
    var p=[point(a,r0,lo),point(a,r1,lo),point(b,r1,lo),point(b,r0,lo)];
    var q=[point(a,r0,hi),point(a,r1,hi),point(b,r1,hi),point(b,r0,hi)];
    m.face(q,color,"stone");
    for(var n=0;n<4;n++){
      var o=(n+1)%4;
      m.face([p[n],p[o],q[o],q[n]],color,"stone")
    }
  }
  function amphora(cx,cy,f,blue,small){
    var clay=blue?"#238086":"#c35b37",shade=blue?"#185863":"#863d2b";
    var glaze=blue?"#409a9a":"#e07a48",milk="#f3d7a2";
    var n=near?(small?9:14):(small?7:8);
    var bands=[[0,.157,shade],[.031,.18,glaze],[.055,.176,clay],[.20,.24,clay]];
    if(near)bands.push([.25,.256,milk],[.262,.258,shade]);
    bands.push([.276,.26,milk],[.31,.263,shade]);
    if(near)bands.push([.323,.264,milk],[.335,.264,clay]);
    bands.push([.37,.262,clay],[.46,.223,clay],[.54,.115,shade],
      [.601,.105,milk],[.622,.12,clay],[.643,.149,glaze],[.681,.15,glaze],
      [.699,.13,shade],[.699,.095,shade],[.605,.086,ash],[.586,0,ash]);
    m.lathe(cx,cy,bands.map(function(p){return [p[0]*f,p[1]*f,p[2],"clay"]}),n);
    var handle=[[.105,.58],[.235,.588],[.31,.537],[.308,.438],[.235,.381]];
    for(var side=-1;side<=1;side+=2){
      // Rotate the handles of the small jar out of the way of its neighbour.
      var dx=(small?.65:1)*f*side,dy=(small?.76:0)*f*side;
      for(var l=1;l<handle.length;l++){
        var p=handle[l-1],q=handle[l];
        m.beam(cx+dx*p[0],cy+dy*p[0],p[1]*f,cx+dx*q[0],cy+dy*q[0],q[1]*f,.031*f,clay,"clay",near?5:4)
      }
    }
  }
  function flame(x,y,h,r,size){
    m.cyl(x,y,h+size*.32,r*.72,size*.64,coal,"glow",5,r);
    m.cyl(x,y,h+size*.8,r,size*.48,sun,"glow",5,.002)
  }
  switch(id){
    case "jar":
      amphora(0,0,1.11,false,false);
      break;
    case "jug":
      amphora(-.107,.105,1.036,true,false);
      amphora(.231,-.196,.636,false,true);
      break;
    case "oven":
      // The ash-dark recess has an arch, two jambs and its own stone hearth.
      for(i=0;i<10;i++)brick(-.036,0,i*pi/5+.012,(i+1)*pi/5-.012,.1,.423,0,.203,stone[(i*3)%5]);
      m.lathe(0,-.036,[[.181,.386,"#8f4a33","clay"],[.219,.402,"#edc18b","clay"],
        [.249,.401,"#bd5831","clay"],[.438,.38,"#c2613d","clay"],
        [.628,.314,"#c86843","clay"],[.735,.214,"#c86843","clay"],
        [.821,.123,"#ad4a31","clay"],[.944,.103,"#e58f56","clay"],
        [.959,.141,"#ac4b31","clay"],[1.013,.141,"#d67a4d","clay"],
        [1.021,.08,ash,"clay"],[.861,.071,ash],[.843,0,ash]],near?16:10);
      m.box(0,.323,.335,.365,.091,.235,ash,"stone");
      for(i=0;i<8;i++){
        a=i*pi/8;b=a+pi/8;
        m.face([[0,.369,.44],[.185*cos(a),.369,.44+.185*sin(a)],[.185*cos(b),.369,.44+.185*sin(b)]],ash,"stone")
      }
      for(i=0;i<7;i++)brick(0,.442,i*pi/7+.018,(i+1)*pi/7-.018,.178,i===3?.299:.273,.177,i===3?.44:.427,stone[(i*2)%5],true);
      for(s=-1;s<=1;s+=2)for(i=0;i<2;i++)m.box(s*.225,.337,.281+i*.107,.096,.18,.102,stone[i*2+1+s],"stone");
      m.box(0,.313,.196,.629,.306,.079,"#936550","stone");
      for(i=-1;i<=1;i++){
        m.beam(i*.1,.374,.252,i*.1+.026,.425,.274,.038,"#522e24","wood",6);
        flame(i*.088,.384,.27,.044,.229-Math.abs(i)*.091)
      }
      if(near)m.beam(-.126,.423,.27,.131,.418,.278,.028,"#612e23","wood",6);
      break;
    case "mill":
      m.lathe(0,0,[[0,.393,stone[3],"stone"],[.04,.459,stone[1],"stone"],
        [.166,.459,stone[2],"stone"],[.221,.41,dark,"wood"],[.242,.354,ash],
        [.281,.353,stone[3],"stone"],[.301,.422,stone[2],"stone"],
        [.453,.422,stone[1],"stone"],[.491,.39,stone[1],"stone"],
        [.493,.108,stone[3],"stone"],[.419,.084,ash],[.411,0,ash]],near?20:12);
      if(near)for(i=0;i<14;i++){
        a=i*pi/7;b=a+.27;
        m.beam(.374*cos(a),.374*sin(a),.49,.185*cos(b),.185*sin(b),.49,.007,"#a08975","stone",4)
      }
      m.cyl(.187,.18,.602,.041,.275,wood,"post",8);
      m.ball(.187,.18,.733,.057,.057,.043,oak,"wood",8,3);
      break;
    case "press":
      m.lathe(0,0,[[0,.401,stone[3],"stone"],[.063,.448,stone[1],"stone"],
        [.225,.448,stone[2],"stone"],[.277,.412,stone[0],"stone"],
        [.277,.359,stone[3],"stone"],[.19,.322,"#696523"],[.19,0,"#696523"]],14);
      m.beam(-.222,0,.481,-.009,0,.481,.289,stone[1],"stone",16);
      m.beam(-.241,0,.481,.015,0,.481,.103,dark,"wood",8);
      m.beam(-.29,0,.481,.455,0,.481,.054,oak,"wood",8);
      m.box(.263,0,.334,.085,.094,.284,wood,"post");
      if(near)for(i=0;i<13;i++){
        a=i*.246-1.56;r=.205+.087*sin(i*23);
        m.ball(.082+r*cos(a),r*sin(a),.205,.04,.034,.03,i%2?"#9b9645":"#54571c","clay",5,3)
      }
      break;
    case "barrel":
    case "dry":
    case "basket":
      if(id==="basket"){
        var wicker=[[0,.239,dark,"wood"]];
        for(i=0;i<9;i++)wicker.push([.025+.038*i,.246+.012*i,i%2?oak:wood,"wood"]);
        wicker.push([.36,.374,oak,"wood"],[.394,.36,"#e2aa62","wood"],[.397,.313,dark,"wood"],[.046,.2,dark],[.041,0,dark]);
        m.lathe(0,0,wicker,near?16:10);
        if(near)for(i=0;i<13;i++){
          a=2*pi*i/13;
          m.beam(.242*cos(a),.242*sin(a),.019,.365*cos(a),.365*sin(a),.353,.013,"#d49d60","post",4)
        }
        if(m.lit)m.cyl(0,0,.325,.295,.015,water,"clay",12);
      }else{
        m.lathe(0,0,[[0,.299,dark,"post"],[.069,.318,iron,"metal"],[.125,.329,wood,"post"],
          [.397,.369,wood,"post"],[.628,.345,iron,"metal"],[.681,.339,oak,"post"],
          [.742,.324,iron,"metal"],[.783,.323,oak,"wood"],[.783,.276,dark,"post"],
          [.173,.249,ash],[.159,0,ash]],near?16:10);
        if(id==="barrel"){
          m.cyl(0,0,.724,.278,.013,water,"clay",16);
          m.ball(-.132,.035,.731,.012,.114,.008,"#89c5ba","clay",6,3)
        }
      }
      break;
    case "well":
      var count=near?12:8;
      for(j=0;j<4;j++)for(i=0;i<count;i++){
        a=(i+.5*(j%2))*2*pi/count;
        brick(0,0,a+.008,a+2*pi/count-.008,j===3?.298:.315,j===3?.46:.432,j*.148,j*.148+.146,stone[(3*i+j)%5])
      }
      m.cyl(0,0,.236,.31,.017,m.dry?ash:water,"clay",12);
      for(s=-1;s<=1;s+=2){
        m.box(.374*s,-.024,1.088,.105,.118,1.118,wood,"post");
        m.beam(.375*s,-.025,1.305,.09*s,-.025,1.604,.044,oak,"wood",6);
        for(i=0;i<2;i++)m.box(.374*s,-.024,.71+i*.781,.115,.13,.057,iron,"metal")
      }
      m.box(0,-.024,1.652,.932,.141,.136,oak,"wood");
      m.beam(-.453,.017,1.214,.44,.017,1.214,.057,dark,"wood",9);
      m.beam(-.14,.017,1.214,.14,.017,1.214,.086,"#deae70","cloth",10);
      m.beam(0,.017,1.164,0,.017,.95,.016,"#e2b571","cloth",6);
      for(s=-1;s<=1;s+=2)m.beam(.134*s,.017,.838,0,.017,.95,.014,iron,"metal",5);
      m.lathe(0,.017,[[.591,.099,dark,"wood"],[.613,.108,iron,"metal"],[.638,.108,wood,"post"],
        [.784,.13,iron,"metal"],[.81,.135,oak,"wood"],[.841,.14,dark,"wood"],
        [.841,.113,dark,"post"],[.67,.089,ash],[.67,0,ash]],10);
      m.box(.441,.063,1.087,.048,.067,.287,iron,"metal");
      m.beam(.44,.064,.97,.44,.255,.97,.029,wood,"wood",7);
      break;
    case "campfire":
      m.cyl(0,0,.027,.337,.054,ash,"stone",10);
      for(i=0;i<10;i++){
        a=i*pi/5;
        m.ball(.349*cos(a),.349*sin(a),i%2?.112:.093,.106,.106,i%2?.112:.093,stone[(i*3)%5],"stone",near?6:5,3)
      }
      for(i=0;i<5;i++){
        a=2*pi*i/5;
        m.beam(.281*cos(a),.281*sin(a),.106,.083*cos(a-.45),.083*sin(a-.45),.33,.065,dark,"wood",7);
        if(m.lit)flame(.117*cos(a),.117*sin(a),.205,.059,i%2?.227:.343)
      }
      if(m.lit)flame(0,0,.303,.078,.352);
      break;
    case "menorah":
      m.lathe(0,0,[[0,.239,brass,"metal"],[.067,.239,gold,"metal"],[.115,.153,brass,"metal"],
        [.146,.132,gold,"metal"],[.187,.132,gold,"metal"],[.241,.054,gold,"metal"],
        [1.193,.037,gold,"metal"]],10);
      for(i=0;i<3;i++)m.cyl(0,0,.282+i*.211,.064,.035,brass,"metal",7);
      for(i=-3;i<=3;i++){
        x=i*.13;k=Math.abs(i);
        if(i){
          z=1.12-k*.175;
          m.beam(0,0,z,x*.69,0,z+.057,.029,brass,"metal",near?6:4);
          m.beam(x*.69,0,z+.057,x,0,z+.118*k,.027,gold,"metal",near?6:4);
          m.beam(x,0,z+.118*k,x,0,1.194,.025,gold,"metal",near?6:4)
        }
        m.cyl(x,0,1.208,.035,.109,gold,"metal",near?7:5,.068);
        flame(x,0,1.253,.027,.122)
      }
      break;
    case "anvil":
      m.lathe(0,0,[[0,.321,dark,"post"],[.279,.268,iron,"metal"],[.337,.261,wood,"post"],
        [.387,.247,oak,"wood"],[.387,0,oak]],12);
      m.box(-.075,0,.441,.488,.373,.123,iron,"metal");
      m.box(-.065,0,.547,.333,.27,.181,"#38343b","metal");
      m.box(-.074,0,.677,.601,.338,.159,iron,"metal");
      m.box(-.074,0,.758,.607,.348,.046,steel,"metal");
      for(i=0;i<8;i++){
        a=i*pi/4;b=a+pi/4;
        m.face([[.217,.114*cos(a),.675+.085*sin(a)],[.217,.114*cos(b),.675+.085*sin(b)],[.47,0,.745]],i<4?steel:iron,"metal")
      }
      m.box(-.224,-.015,.844,.085,.19,.127,"#63616b","metal");
      m.beam(-.224,.012,.833,.166,.227,.807,.028,oak,"wood",6);
      break;
    case "logs":
      for(i=0;i<3;i++)for(j=0;j<3-i;j++){
        x=(j-1+.5*i)*.29;z=.15+i*.251;
        y=.364+.038*cos(j*31+i*17);
        m.beam(x,-.408,z,x,y,z,.145,(j+i)%2?dark:wood,"wood",near?11:8);
        m.beam(x,y-.04,z,x,y+.013,z,.115,"#e3bb81","wood",near?10:7);
        if(near)m.beam(x,y,z,x,y+.017,z,.062,"#cc924f","wood",8);
        m.beam(x,.153,z,x,.19,z,.15,"#b57a41","cloth",near?12:8)
      }
      break;
    default:return false
  }
  return true
}

// Port market and travellers' belongings. Front is local +Y.
// Every object keeps the same timber, fabric and load on all four sides.
function marketModel(id,m){
  var oak="#955331",end="#bd8046",dark="#643925",iron="#4c4440",brass="#d79d4b";
  var linen="#f5dfb3",wine="#b03e31",sand="#d5ad72",teal="#347879",tau=2*Math.PI;
  var near=m.detail,i,j,k,s,a,b;
  function sack(x,y,z,r,col){
    var n=near?9:6;
    m.cyl(x,y,z+.23*r,.78*r,.46*r,col,"cloth",n,r);
    m.cyl(x,y,z+.87*r,r,.82*r,col,"cloth",n,.76*r);
    m.cyl(x,y,z+1.44*r,.76*r,.32*r,col,"cloth",n,.29*r);
    m.cyl(x,y,z+1.66*r,.37*r,.14*r,dark,"cloth",n,.32*r);
    m.cyl(x,y,z+1.83*r,.29*r,.20*r,col,"cloth",n,.53*r);
    if(!near)return;
    m.cyl(x,y,z+1.94*r,.39*r,.03*r,dark,"cloth",n);
    m.beam(x,y+.32*r,z+1.67*r,x+.31*r,y+.72*r,z+1.31*r,.05*r,wine,"cloth",5);
    m.beam(x+.31*r,y+.72*r,z+1.31*r,x+.32*r,y+.99*r,z+.52*r,.05*r,wine,"cloth",5);
    m.ball(x+.32*r,y+.99*r,z+.52*r,.093*r,.093*r,.14*r,brass,"metal",5,3)
  }
  if(id==="stall0"||id==="stall1"||id==="stall2"){
    var dye=[wine,teal,"#dd8825"][+id[5]];
    var fruit=["#c44829","#799240","#f0ab32"],darkFruit=["#a53423","#557334","#cb7d20"];
    // Braced frame and counter.
    for(s=-1;s<=1;s+=2){
      m.box(s*.406,-.35,.937,.071,.075,1.874,oak,"post");
      m.box(s*.406,.342,.836,.071,.075,1.672,oak,"post");
      if(near){
        m.beam(s*.406,.342,1.38,s*.406,.066,1.656,.032,end,"wood",4);
        m.box(s*.406,.342,1.56,.084,.091,.05,dark,"wood")
      }
    }
    m.box(0,-.35,1.836,.936,.08,.094,end,"wood");
    m.box(0,.342,1.636,.952,.076,.088,end,"wood");
    m.box(0,0,.37,.795,.68,.51,dark,"wood");
    for(i=0;i<4;i++)m.box(0,0,.185+i*.126,.813,.702,.119,[oak,"#a96034",oak,"#ab693a"][i],"wood");
    if(near){
      m.box(0,.355,.422,.36,.019,.137,dye,"cloth");
      for(s=-1;s<=1;s+=2)m.box(0,.367,.422+s*.052,.35,.005,.01,linen,"cloth");
      m.face([[-.07,.369,.422],[0,.369,.381],[.07,.369,.422],[0,.369,.463]],linen,"cloth")
    }
    m.box(0,0,.652,.947,.85,.079,end,"wood");
    // Folded canvas stripes run from the rear rail into a scalloped valance.
    for(i=0;i<7;i++){
      var x=-.595+.17*i,u=x+.17,c=i%2?linen:dye;
      var profile=near?[[-.496,1.932],[-.28,1.854],[.05,1.716],[.37,1.669],[.525,1.639]]:
        [[-.496,1.932],[.05,1.716],[.525,1.639]];
      for(j=1;j<profile.length;j++){
        a=profile[j-1];b=profile[j];
        m.face([[x,a[0],a[1]],[u,a[0],a[1]],[u,b[0],b[1]],[x,b[0],b[1]]],c,"cloth")
      }
      m.face([[x,.525,1.639],[u,.525,1.639],[u,.525,1.524],[u-.035,.525,1.48],
        [x+.085,.525,1.465],[x+.035,.525,1.48],[x,.525,1.524]],c,"cloth");
      if(near)m.face([[x,.526,1.559],[u,.526,1.559],[u,.526,1.576],[x,.526,1.576]],"#e4af5e","cloth")
    }
    // Slatted trays of pomegranates, olives and citrus.
    for(i=0;i<3;i++){
      var mid=(i-1)*.275;
      m.box(mid,.027,.73,.266,.526,.08,oak,"wood");
      if(near){
        for(s=-1;s<=1;s+=2)m.box(mid,.027+s*.255,.78,.271,.026,.087,end,"wood");
        m.box(mid,.026,.771,.248,.462,.009,darkFruit[i],"clay");
        for(j=0;j<3;j++)for(k=-1;k<=1;k+=2)
          m.ball(mid+k*.061,-.12+j*.147,.817,.067,.075,.065,j===0?darkFruit[i]:fruit[i],"clay",5,3);
        m.ball(mid,.05,.884,.071,.073,.068,fruit[i],"clay",6,3)
      }else{
        for(j=-1;j<=1;j++)m.ball(mid,.036+j*.139,.804,.116,.084,.077,fruit[i],"clay",5,2)
      }
    }
  }else if(id==="cart"){
    // A handcart at rest on its iron-bound wheels and a front prop.
    m.box(0,-.085,.255,.846,.075,.075,dark,"wood");
    m.box(0,-.084,.337,.669,.753,.073,oak,"wood");
    m.box(0,.234,.157,.079,.064,.314,oak,"post");
    for(s=-1;s<=1;s+=2){
      m.box(s*.304,-.084,.442,.057,.754,.163,end,"wood");
      m.box(0,-.084+s*.346,.442,.587,.055,.163,oak,"wood");
      m.box(s*.239,.279,.298,.064,.382,.059,dark,"wood");
      // Ring strips instead of solid disks so the ground shows between spokes.
      var side=.397*s,n=near?12:8;
      function rim(t,x,r){return [x,-.085+Math.cos(t)*r,.255+Math.sin(t)*r]}
      for(i=0;i<n;i++){
        a=tau*i/n;b=tau*(i+1)/n;
        for(k=-1;k<=1;k+=2){
          var faceX=side+k*.037;
          m.face([rim(a,faceX,.255),rim(b,faceX,.255),rim(b,faceX,.205),rim(a,faceX,.205)],oak,"wood")
        }
        m.face([rim(a,side-.037,.255),rim(b,side-.037,.255),rim(b,side+.037,.255),rim(a,side+.037,.255)],iron,"metal");
        if(near)m.face([rim(a,side-.037,.205),rim(b,side-.037,.205),rim(b,side+.037,.205),rim(a,side+.037,.205)],dark,"wood")
      }
      for(i=0;i<3;i++){
        a=tau*i/6;
        var py=.223*Math.cos(a),pz=.223*Math.sin(a);
        m.beam(side,-.085-py,.255-pz,side,-.085+py,.255+pz,.018,end,"wood",4)
      }
      m.beam(s*.351,-.085,.255,s*.46,-.085,.255,.057,iron,"metal",7)
    }
    sack(-.071,-.182,.374,.185,sand);
    m.cyl(.095,.095,.487,.083,.23,"#bd5d37","clay",8,.138);
    m.cyl(.095,.095,.644,.138,.084,"#cb7142","clay",8,.056);
    m.cyl(.095,.095,.708,.063,.046,linen,"clay",8,.077)
  }else if(id==="bundle"){
    sack(0,0,0,.371,sand)
  }else if(id==="camel"){
    var tawny="#be7d44",coat="#a4663b",n=near?8:6;
    m.ball(-.041,-.096,.22,.282,.37,.186,tawny,"cloth",n,4);
    for(s=-1;s<=1;s+=2){
      m.ball(-.041+s*.171,-.097,.086,.105,.291,.086,coat,"cloth",n,3);
      m.box(-.041+s*.276,-.13,.262,.132,.271,.234,oak,"cloth");
      m.box(-.041+s*.276,-.13,.348,.149,.29,.054,end,"cloth")
    }
    m.box(-.041,-.121,.377,.533,.324,.091,wine,"cloth");
    if(near)for(s=-1;s<=1;s+=2)m.box(-.041,-.121+s*.118,.381,.538,.016,.093,linen,"cloth");
    sack(-.041,-.133,.423,.145,sand);
    m.beam(-.032,.171,.185,.116,.276,.312,.092,coat,"cloth",n);
    m.beam(.116,.276,.312,.246,.328,.129,.081,coat,"cloth",n);
    m.ball(.266,.342,.119,.099,.1,.087,tawny,"cloth",n,4);
    m.ball(.342,.396,.084,.092,.074,.061,sand,"cloth",n,3);
    if(near){
      m.beam(.217,.327,.164,.209,.309,.227,.025,coat,"cloth",5);
      m.beam(.271,.43,.139,.301,.423,.131,.009,dark,"clay",4)
    }
  }else if(id==="stash"){
    m.cyl(0,0,.036,.394,.072,dark,"stone",10,.336);
    for(i=0;i<9;i++){
      a=tau*i/9;
      m.ball(.336*Math.cos(a),.335*Math.sin(a),.065,.125,.102,.065,["#956744","#836346","#a67e50"][i%3],"stone",6,3)
    }
    for(s=-1;s<=1;s+=2)m.beam(-.22,.22*s,.096,.22,-.22*s,.096,.036,wine,"wood",4)
  }else if(/^fence(?:[0-9]|1[0-5])?$/.test(id)){
    // Each set bit joins a rail exactly halfway to its neighbour.
    var mask=id==="fence"?5:+id.slice(5);
    m.box(0,0,.422,.139,.135,.844,oak,"post");
    m.box(0,0,.844,.157,.15,.044,end,"wood");
    for(j=0;j<2;j++){
      var h=.274+j*.356;
      for(i=0;i<4;i++)if(mask&(1<<i)){
        var dir=i<2?1:-1;
        if(i%2)m.box(0,.275*dir,h,.082,.45,.092,end,"wood");
        else m.box(.275*dir,0,h,.45,.082,.092,end,"wood")
      }
      if(near)m.box(0,0,h,.146,.144,.03,dark,"cloth")
    }
  }else return false;
  return true
}

  // Small repeatable material samples, fixed to the model, not to the screen.
  function textures(){
    var rand=mulberry(31571),t=[];
    for(var j=0;j<7;j++)t.push(new Int8Array(4096));
    for(var y=0;y<64;y++)for(var x=0;x<64;x++){
      var p=y*64+x,noise=rand()-.5,wave=Math.sin(x*Math.PI/32+y*.3);
      t[0][p]=noise*10;
      t[1][p]=t[2][p]=Math.sin(y*1.571+.86*wave)*5+noise*12+Math.sin(y*.59+.8*wave)*5;
      t[3][p]=(x+y)%2?6:-5;
      t[4][p]=noise*22+Math.cos(x*.39-y*.59)*4;
      t[6][p]=noise*7
    }
    return t
  }
  function position(k,id,mesh){
    var tx=k%MW,ty=k/MW|0,fx=0,fy=1,flush=false;
    if(id.indexOf("stall")===0){
      if(Math.abs(tx-47.5)>Math.abs(ty-47.5)){fx=tx<47.5?1:-1;fy=0}
      else fy=ty<47.5?1:-1
    }else if(id.indexOf("fence")!==0){
      // Prefer a solid back wall, then an open approach, then alignment
      // with the next piece on the same wall. Never depend on viewing angle.
      var best=-Infinity;
      for(var i=0;i<4;i++){
        var x=[0,1,0,-1][i],y=[1,0,-1,0][i],dir=x+y*MW;
        var back=st[k-dir],onWall=back===WALL||back===TWALL||back===WIN||back===WINB;
        if(!onWall)continue;
        var score=solid(k+dir)?0:8;
        if(back===WALL||back===TWALL)score+=3;
        var along=y-x*MW;
        if(st[k+along]===FURN)score++;
        if(st[k-along]===FURN)score++;
        if(score>best){best=score;fx=x;fy=y;flush=true}
      }
    }
    var off=flush?clamp(-.476-mesh.back,-.28,.15):0;
    return {x:tx+.5+fx*off,y:ty+.5+fy*off,fx:fx,fy:fy}
  }
  function identify(t,o,k){
    if(t===FENCE)return "fence"+((st[k+1]===FENCE?1:0)|(st[k+MW]===FENCE?2:0)|(st[k-1]===FENCE?4:0)|(st[k-MW]===FENCE?8:0));
    if(!o||t==="ftree"||t==="npcW"||t==="npcT")return "";
    if(t==="shelf"&&closet(o))return "wardrobe";
    if(t==="jar"&&hash2(o.x,o.y)<.34)return "jug";
    if(t==="barrel")return o.basket?"basket":o.w>=1?"barrel":"dry";
    if(t==="stall")return t+Math.floor(hash2(o.x,o.y)*3);
    if(t==="stash")return o.dug?"holy":o.rev?"stash":"";
    if((t==="chest"||t==="wchest"||t==="holy"||t==="cavebox")&&o.inv&&!o.inv.length)return "open";
    return t
  }
  // Clip convex faces against the eye plane before projection. Only faces
  // crossing the plane require the temporary intersection points.
  var clipped=[],crossing=[{},{}];
  function clip(points,f,hz,cx){
    var a=points[points.length-1],count=0,used=0;
    for(var i=0;i<points.length;i++){
      var b=points[i];
      if((a.d<near)!==(b.d<near)){
        var t=(near-a.d)/(b.d-a.d),p=crossing[used++];
        p.x=a.x+t*(b.x-a.x);p.y=a.y+t*(b.y-a.y);p.z=a.z+t*(b.z-a.z);
        p.q=1/near;p.s=cx+(a.side+t*(b.side-a.side))*f*p.q;p.t=hz+(fpEye-p.z)*f*p.q;
        clipped[count++]=p
      }
      if(b.d>=near)clipped[count++]=b;
      a=b
    }
    clipped.length=count;return clipped
  }
  function raster(r,poly,normal,color,detail){
    var left=r.edges,right=left.length/2,w=r.w,h=r.h,lo=h,hi=0;
    var a=poly[poly.length-1],axis=normal.axis,mat=normal.tex;
    var au=(axis===0?a.y:a.x)*a.q,av=(axis===2?a.y:a.z)*a.q;
    // Walk each edge once. Gradients use reciprocal depth, so the wood
    // grain foreshortens continuously even when looking along a cupboard.
    for(var i=0;i<poly.length;i++){
      var b=poly[i],bu=(axis===0?b.y:b.x)*b.q,bv=(axis===2?b.y:b.z)*b.q;
      var sy=Math.max(0,Math.ceil(Math.min(a.t,b.t)-.5)),ey=Math.min(h,Math.ceil(Math.max(a.t,b.t)-.5));
      if(ey>sy){
        var step=1/(b.t-a.t),v=sy+.5-a.t;
        var dx=(b.s-a.s)*step,dq=(b.q-a.q)*step,du=(bu-au)*step,dv=(bv-av)*step;
        var x=a.s+dx*v,q=a.q+dq*v,u=au+du*v,t=av+dv*v;
        var j=sy*4+(step>0?right:0);
        for(var y=sy;y<ey;y++,j+=4,x+=dx,q+=dq,u+=du,t+=dv){
          left[j]=x;left[j+1]=q;left[j+2]=u;left[j+3]=t
        }
        lo=Math.min(sy,lo);hi=Math.max(ey,hi)
      }
      a=b;au=bu;av=bv
    }
    var px=r.main.data,depth=r.fDepth,wall=r.wallQ,tex=grain[mat];
    var R=color&255,G=(color>>8)&255,B=(color>>16)&255;
    var texture=detail&&mat!==5,scale=mat===3?107:78,edge=normal.edge;
    var lum=Math.min(1,(R+G+B)/215);
    for(var y=lo;y<hi;y++){
      var l=y*4,rr=l+right;
      if(left[l]>left[rr]){var tmp=l;l=rr;rr=tmp}
      var sx=Math.max(0,Math.ceil(left[l]-.5)),ex=Math.min(w,Math.ceil(left[rr]-.5));
      if(sx>=ex)continue;
      var step=1/(left[rr]-left[l]),v=sx+.5-left[l];
      var dq=(left[rr+1]-left[l+1])*step,du=(left[rr+2]-left[l+2])*step,dv=(left[rr+3]-left[l+3])*step;
      var q=left[l+1]+dq*v,u=left[l+2]+du*v,t=left[l+3]+dv*v,j=y*w+sx;
      for(var x=sx;x<ex;x++,j++,q+=dq,u+=du,t+=dv){
        if(q<=depth[j]||q<=wall[x])continue;
        depth[j]=q;
        if(!texture){px[j]=color;continue}
        var U=u/q,V=t/q,tu=Math.floor(U*scale)&63,tv=Math.floor(V*scale)&63;
        var n=tex[mat===2?tu*64+tv:tv*64+tu];
        if(edge){
          if(V<edge[2]||U>edge[1])n-=mat===6?34:22;
          else if(U<edge[0]||V>edge[3])n+=mat===6?47:25
        }
        n=(n*lum)|0;
        px[j]=0xff000000|(clamp(B+n,0,255)<<16)|(clamp(G+n,0,255)<<8)|clamp(R+n,0,255)
      }
    }
  }
  function drawModel(r,obj,co,si,f,hz){
    var pose=obj.pose,verts=obj.mesh.v,faces=obj.mesh.faces,x=pose.x-fpX,y=pose.y-fpY;
    var fx=pose.fx,fy=pose.fy,w=r.w,mid=w*.5;
    var eyeX=fx*y-fy*x,eyeY=-fx*x-fy*y;
    var far=0,close=100;
    for(var i=0;i<verts.length;i++){
      var p=verts[i];
      if(p.inactive)continue;
      var dx=x+fy*p.x+fx*p.y,dy=y-fx*p.x+fy*p.y;
      p.side=obj.view?p.x:dy*co-dx*si;p.d=obj.view?p.y:dx*co+dy*si;
      close=Math.min(close,p.d);far=Math.max(far,p.d);
      if(p.d<near)continue;
      p.q=1/p.d;p.s=mid+p.side*f*p.q;p.t=hz+(fpEye-p.z)*f*p.q
    }
    if(far<=near)return;
    r.closest=Math.min(r.closest,close);
    var d=Math.sqrt(x*x+y*y),lt=visionLight[obj.k]||0;
    var warmth=lt*fpAir.flicker,fog=fpMist(d),level=Math.min(1.12,1-fpShade(d)+lt*.48);
    var keyX=.066*fy-.278*fx,keyY=.066*fx+.278*fy;
    var dark=obj.enemy&&obj.kind!=="archer";
    if(obj.view){
      level=.46+.44*fpAir.day+.11*Math.min(1,fpAir.lamp);fog=0;
      keyX=-.14;keyY=-.13;warmth=fpAir.lamp?.13*fpAir.flicker:0
    }
    for(var i=0;i<faces.length;i++){
      var side=faces[i],v=side.p,a=v[0];
      if(a.inactive)continue;
      var s=(eyeX-a.x)*side.nx+(eyeY-a.y)*side.ny+(fpEye-a.z)*side.nz;
      if(side.one&&s<=0)continue;
      var poly=close<near?clip(v,f,hz,mid):v;
      if(poly.length<3)continue;
      var light=(keyX*side.nx+keyY*side.ny+.27*side.nz)*(s<0?-1:1);
      var strength=level*(.965+light);
      // Light falls off at the skirting and on the underside of a shelf.
      var middle=.5*(a.z+v[2].z);
      if(middle<.48)strength*=.73+middle*.56;
      if(side.tex===6)strength*=1.10;
      if(side.tex===5)strength=1.1+.10*fpAir.flicker;
      if(obj.actor&&obj.actor.fl>0){strength+=obj.actor.fl*2.8}
      var color=dark?fpColor(side.col,side.tex===5?1.08:strength,Math.max(0,obj.actor.fl||0)*3,
          side.tex===5?fog*.54:fog*.77):fpColor(side.col,strength,warmth+Math.max(0,obj.actor?obj.actor.fl||0:0)*5,fog);
      raster(r,poly,side,color,obj.detail)
    }
  }

  function prepare(r,co,si,f){
    if(!grain)grain=textures();
    if(!r.fDepth){
      r.fDepth=new Float32Array(r.w*r.h);r.edges=new Float64Array(r.h*8);
      r.items=[];r.shadows=[];r.bands=new Int32Array(r.h*2)
    }
    r.fDepth.fill(0);r.closest=1e4;r.sorted=false;
    for(var i=0;i<r.items.length;i++)r.shadows[r.items[i].k]=null;
    r.items.length=0;
    var range=OPT.low?14:21,spot=hideObject(),w=r.w;
    for(var y=Math.max(0,(fpY|0)-range);y<Math.min(MH,(fpY|0)+range+1);y++){
      for(var x=Math.max(0,(fpX|0)-range);x<Math.min(MW,(fpX|0)+range+1);x++){
        var k=I(x,y),t=st[k];
        if(t!==FURN&&t!==FENCE&&!(t===0&&oid[k]>=0&&OB[oid[k]]&&OB[oid[k]].t==="stash"))continue;
        var o=t===FENCE?null:OB[oid[k]];
        if(t!==FENCE&&(!o||o===spot))continue;
        var dx=x+.5-fpX,dy=y+.5-fpY,d=dx*co+dy*si,side=dy*co-dx*si;
        if(d<-.98||d>range||Math.abs(side)>d+1.55)continue;
        // Reject whole models behind walls before constructing the mesh.
        if(d>1.1){
          var end=Math.min(w,Math.ceil(w*.5+f*(side+1.55)/d)),q=1/(d-1);
          var col=Math.max(0,Math.floor(w*.5+f*(side-1.55)/d));
          while(col<end&&q<r.wallQ[col])col++;
          if(col>=end)continue
        }
        var id=identify(o?o.t:t,o,k);
        if(!id)continue;
        var detail=dx*dx+dy*dy<(OPT.low?11:25);
        var lit=!!(o&&(id==="basket"?o.w>=1:id==="well"?!o.dry:o.fuel>0));
        var mesh=model(id,detail,lit);if(!mesh)continue;
        var pose=position(k,id,mesh);
        var obj={k:k,id:id,pose:pose,mesh:mesh,detail:detail,lit:lit};
        r.items.push(obj);r.shadows[k]=obj
      }
    }
  }
  function shadow(obj,x,y){
    var p=obj.pose,m=obj.mesh;
    x-=p.x;y-=p.y;
    var a=Math.abs(x*p.fy-y*p.fx),b=x*p.fx+y*p.fy;
    var dx=Math.max(0,a-m.half*.8),dy=Math.max(0,b-m.front*.8,m.back*.8-b);
    return .57+.43*Math.min(1,(dx*dx+dy*dy)*23)
  }
  function draw(r,co,si,f,hz){
    castPeople(r,co,si,f,hz);
    for(var i=0;i<r.items.length;i++)drawModel(r,r.items[i],co,si,f,hz);
    for(var i=0;i<r.people.length;i++){
      var person=r.people[i];
      skin(person);drawModel(r,person,co,si,f,hz)
    }
    if(r.people.length)emberEyes(r,co,si,f,hz)
  }
  function glow(r){
    for(var i=0;i<r.items.length;i++){
      var it=r.items[i],hearth=it.id==="oven",lamp=it.id==="menorah";
      if(!hearth&&!lamp&&!(it.id==="campfire"&&it.lit))continue;
      var pos=it.pose,a=hearth?.44:0;
      var p=fpProject(pos.x+pos.fx*a,pos.y+pos.fy*a,lamp?1.33:.39);
      if(!p||p.d>8||p.x<0||p.x>=CW||p.y<0||p.y>=CH)continue;
      var x=p.x*r.w/CW|0,y=p.y*r.h/CH|0;
      if(Math.max(r.wallQ[x],r.fDepth[y*r.w+x])*(p.d-.11)>1)continue;
      var radius=p.scale*(lamp?.48:hearth?.29:.56)*fpAir.flicker;
      var g=cx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
      g.addColorStop(0,"#ffdc89ae");g.addColorStop(.33,"#ffac5359");g.addColorStop(1,"#ff783000");
      cx.fillStyle=g;cx.fillRect(p.x-radius,p.y-radius,2*radius,2*radius)
    }
  }
  // Cut the silhouette of nearer solid objects out of a sprite. Keep the
  // canvas clip from the wall pass, and only visit columns within its bounds.
  function mask(p,ok){
    var r=fpRoom;
    if(r.closest>=p.d)return ok;
    var w=r.w,sx=CW/w,sy=CH/r.h,cut=false;
    var l=Math.max(0,Math.floor((p.x-p.w)/sx)),h=Math.min(w,Math.ceil((p.x+p.w)/sx));
    if(!r.sorted){
      // Most of a frame is empty. Bound occupied scanlines just once.
      for(var y=0;y<r.h;y++){
        var a=0,b=w,off=y*w;
        while(a<b&&!r.fDepth[off+a])a++;
        while(b>a&&!r.fDepth[off+b-1])b--;
        r.bands[y*2]=a;r.bands[y*2+1]=b
      }
      r.sorted=true
    }
    var q=1/p.d;
    for(var y=0;y<r.h;y++){
      var j=w*y,end=Math.min(h,r.bands[y*2+1]);
      for(var x=Math.max(l,r.bands[y*2]);x<end;x++){
        if(r.fDepth[j+x]<=q)continue;
        var left=x;
        while(x<end&&r.fDepth[j+x]>q)x++;
        if(!cut){
          if(ok===1)cx.save();
          cx.beginPath();cx.rect(0,0,CW,CH);cut=true
        }
        cx.rect(left*sx,y*sy,(x-left)*sx,sy)
      }
    }
    if(cut){cx.clip("evenodd");return 2}
    return ok
  }
  // The isometric camera sees the same shoulders, knees, planted feet and
  // swinging arms as the first-person rig. Project their contour as one
  // opaque shape so the overlapping joints never break the black silhouette.
  function isometricEnemy(e,ghost){
    var gait=gaitFor(e),kind=e.t,angle=gait.angle-Math.PI*.25;
    var bones=rig({actor:e,kind:kind,gait:gait,enemy:true,distance:3});
    // drawEnemy already supplies the individual actor's scale and opacity.
    cx.scale(1.13,1.16);
    var scale=1/actorScale(kind),c=Math.cos(angle),s=Math.sin(angle);
    var build=kind==="brute"?1.12:kind==="shade"?1:.92;
    function project(part,x,y,z){
      var p=point(bones[part],x,y,z);
      return [(p[0]*c-p[1]*s)*scale,((p[0]*s+p[1]*c)*.5-p[2]*.8660254)*scale]
    }
    function disk(p,r){
      cx.moveTo(p[0]+r,p[1]);cx.arc(p[0],p[1],r,0,Math.PI*2);cx.closePath()
    }
    function link(a,b,r,t){
      var x=b[0]-a[0],y=b[1]-a[1],d=hyp(x,y);
      if(d<.001)return;
      x/=d;y/=d;
      cx.moveTo(a[0]+y*r,a[1]-x*r);cx.lineTo(b[0]+y*t,b[1]-x*t);
      cx.lineTo(b[0]-y*t,b[1]+x*t);cx.lineTo(a[0]-y*r,a[1]+x*r);cx.closePath()
    }
    cx.beginPath();
    var hip=project("hips",0,0,.696),waist=project("body",0,0,.835);
    var collar=project("body",0,0,1.17),neck=project("body",0,0,1.235);
    var jaw=project("head",0,.043,1.335),head=project("head",0,.01,1.424);
    var width=build*(.111+.063*Math.abs(c));
    disk(hip,width*.92);link(hip,waist,width*.92,width*.84);
    link(waist,collar,width*.84,width);disk(collar,.08);
    link(collar,neck,.117,.073);link(neck,jaw,.073,.081);
    disk(jaw,.085);link(jaw,head,.085,.112);disk(head,.112);
    for(var i=-1;i<=1;i+=2){
      var x=i*.215,shoulder=project("arm"+i,x,0,1.145);
      var elbow=project("fore"+i,x,0,.865),wrist=project("hand"+i,x,0,.61);
      var palm=project("hand"+i,x,0,.53),tips=project("hand"+i,x,.05,.443);
      link(collar,shoulder,.093,.067*build);disk(shoulder,.074*build);
      link(shoulder,elbow,.071*build,.047);disk(elbow,.05);
      link(elbow,wrist,.054*build,.033);disk(wrist,.034);
      link(wrist,palm,.034,.046);disk(palm,.046);
      link(palm,tips,.046,.025);disk(tips,.025);
      x=i*.108;
      var thigh=project("thigh"+i,x,0,.688),knee=project("shin"+i,x,0,.395);
      var heel=project("foot"+i,x,-.013,.06),toe=project("foot"+i,x,.125,.046);
      link(hip,thigh,.094,.087*build);disk(thigh,.087*build);
      link(thigh,knee,.09*build,.059);disk(knee,.059);
      link(knee,heel,.065*build,.039);disk(heel,.052);
      link(heel,toe,.052,.048);disk(toe,.048)
    }
    var hit=e.fl>0;
    if(!ghost){
      cx.lineJoin="round";cx.lineWidth=hit?.058:.042;
      cx.strokeStyle=hit?"#e8806c":"rgba(145,172,205,.48)";cx.stroke()
    }
    cx.fillStyle=ghost?"#110e23":hit?"#401c23":"#040509";cx.fill();
    if(ghost||e.dead||gait.down>.52)return;
    // Test each temple against the camera, preserving a single glint in
    // profile. Translucent ellipses give a soft halo without blur.
    function glint(w,h,color){
      cx.beginPath();cx.ellipse(eye[0],eye[1],w,h,-side*.23,0,Math.PI*2);
      cx.fillStyle=color;cx.fill()
    }
    var m=bones.head;
    for(var side=-1;side<=1;side+=2){
      var nx=side*.43,ny=.90;
      var facing=((m[0]*nx+m[1]*ny)*s+(m[4]*nx+m[5]*ny)*c)*.866+(m[8]*nx+m[9]*ny)*.5;
      if(facing<.06)continue;
      var eye=project("head",side*.048,.085,1.414);
      glint(.087,.068,"rgba(255,0,8,.21)");
      glint(.052,.042,"rgba(255,0,5,.47)");
      glint(.036,.025,"#ff130b");glint(.018,.012,"#ff8970")
    }
  }
  return {prepare:prepare,isometricEnemy:isometricEnemy,draw:draw,mask:mask,shadow:shadow,glow:glow,hands:drawHands}
})();

/* First person. All heights and distances are world tiles. The depth buffer is
   perpendicular to the camera plane, including at the edges of a wide view. */
var fpDepth=new Float32Array(0);
var fpFocal=1,fpHorizon=1,fpEye=1,fpRoom=null,fpAtlas=null,fpAir={};
function fpShade(d){
  var a=fpAir,near=Math.max(0,1-d/(a.lamp||3.9));
  return clamp(.04+d*.016+(1-a.day)*(.67-near*(a.lamp?.67:.28))+(a.inside?.08:0),.03,.94)
}
function fpMist(d){return clamp((d-1.8)*fpAir.mist,0,.96)}
function fpFog(d){return "rgba("+fpAir.r+","+fpAir.g+","+fpAir.b+","+fpMist(d)+")"}

// Textures are painted once into a small atlas with a private random stream.
// A texture is 80 pixels per tile, with room for 2.5 tiles of wall height.
function fpMaterials(){
  var W=80,H=200,canvas=document.createElement("canvas"),a={},rand=mulberry(573192);
  canvas.width=W;canvas.height=H;
  var g=canvas.getContext("2d",{willReadFrequently:true});
  function pick(v){return v[Math.floor(rand()*v.length)]}
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function shade(x,y,w,h,c,t,across){
    var grad=g.createLinearGradient(x,y,across?x+w:x,across?y:y+h);
    grad.addColorStop(0,c);grad.addColorStop(1,t);box(x,y,w,h,grad)
  }
  function rivet(x,y){
    box(x-2,y-2,5,5,"#2e211d");box(x-1,y-1,3,3,"#aa7851");box(x-1,y-1,2,1,"#ffdc97")
  }
  function flecks(n,h){
    for(var i=0;i<n;i++)box(rand()*W,rand()*h,1+rand()*3,rand()>.93?2:1,pick(["#33221530","#fff2bf33","#452e2623"]))
  }
  function save(id,h){
    var pixels=g.getImageData(0,0,W,h||H).data;
    a[id]=new Uint32Array(pixels.buffer)
  }
  function plank(x,y,w,h,c,cross){
    box(x,y,w,h,"#362114");box(x+1,y+1,w-1,h-1,c);
    box(x+1,y+1,w-1,1,"#ffdf9470");box(x+1,y+2,1,h-2,"#edb56978");
    for(var i=0;i<w*h/32;i++){
      var s=1+rand()*(w-2),t=1+rand()*(h-2);
      box(x+s,y+t,cross?Math.min(w-s,1+rand()*12):1,cross?1:Math.min(h-t,1+rand()*23),
        pick(["#ffa87324","#341a1646","#41231448"]))
    }
  }
  function masonry(c,rows,h,course){
    box(0,0,W,h,"#5d4c40");
    for(var j=0;j<rows;j++){
      var y=Math.floor(j*h/rows),height=Math.floor((j+1)*h/rows)-y;
      for(var x=-(j%2?course/2:0);x<W;x+=course){
        box(x+1,y+1,course-1,height-1,pick(c));
        box(x+1,y+1,course-1,1,"#fff3be8a");box(x+1,y+2,1,height-2,"#ffecad52");
        box(x+course-2,y+2,2,height-2,"#2a202139");box(x,y+height-2,course,2,"#1f172332");
        for(var m=0;m<3;m++)box(x+rand()*course,y+rand()*height,rand()*6,rand()*4,"#32221814")
      }
    }
    flecks(460,h)
  }
  var stones=["#aba08c","#bbb5a4","#c7b69d","#ab9c85","#998e7e"],clay=["#e0bf92","#dfb887","#ba966e","#c99d68"];
  masonry(stones,10,H,40);save("city");
  masonry(stones,4,W,40);save(STONEF,W);
  masonry(["#ab8e72","#978674","#b59e89","#988269","#ac977d"],5,W,20);save(ROAD,W);
  var wood=["#97603a","#7e482d","#a5643e","#824528"];
  for(var i=0;i<8;i++)plank(0,i*10,W,10,pick(wood),true);
  save(WOODF,W);
  for(var i=0;i<6;i++)plank(0,i*14,W,14,pick(wood),true);
  for(var x of [6,71])for(var y=5;y<80;y+=14)rivet(x,y);
  save(BRIDGE,W);
  plank(0,0,12,80,"#4c3024");plank(63,0,17,80,"#492d20");
  shade(12,0,25,80,"#271a15aa","#29191d00",true);save("beams",W);
  for(var type of [DIRT,GRASS,FIELD,SAND,WATER]){
    var colors=type===GRASS?["#818852","#a3ab58","#505e43","#cab376"]:type===FIELD?["#ba914c","#dab863","#987b3d","#f2cd6e"]:
      type===DIRT?["#b18b64","#ba976e","#8a654b","#d2b697"]:type===SAND?["#dfbf90","#e8caa5","#cda47a","#ffe2ad"]:
      ["#35888f","#6bb0ab","#225e71","#99dee0"];
    box(0,0,W,W,colors[0]);
    for(i=0;i<460;i++){
      var x=rand()*W,y=rand()*W;
      box(x,y,type===WATER?rand()*11:rand()*4,type===WATER?1:rand()*3,pick(colors))
    }
    if(type!==WATER)flecks(240,W);
    else{
      shade(0,0,W,W,"#317f86a8","#408991bb");
      for(i=0;i<42;i++)box(rand()*W,rand()*W,2+rand()*12,1,pick(["#9ed1c870","#c1f3db75","#1b667e8a"]))
    }
    save(type,W)
  }
  for(var type of ["stairs","up"]){
    box(0,0,W,W,"#211921");
    for(i=0;i<8;i++){
      var inset=type==="up"?(7-i)*3:i*3;
      box(inset,10*i,W-inset*2,6,"#bdb3a0");box(inset,10*i,W-inset*2,2,"#ffdc95")
    }
    shade(0,0,W,W,type==="up"?"#090b1399":"#110d1300",type==="up"?"#fff5cc22":"#060513ed");
    for(x of [0,76])box(x,0,4,W,"#d59e53");
    save(type,W)
  }
  // Rubble and smoke-blackened bedrock for the lower gallery.
  box(0,0,W,H,"#34303a");
  for(i=0;i<164;i++){
    var x=rand()*W,y=rand()*H,d=4+rand()*15;
    g.beginPath();g.moveTo(x-d,y);g.lineTo(x-d*.5,y-d*.9);g.lineTo(x+d*.6,y-d*.78);g.lineTo(x+d,y);
    g.lineTo(x+d*.2,y+d*.6);g.lineTo(x-d*.5,y+d*.8);g.closePath();
    var f=g.createLinearGradient(0,y-d,0,y+d);
    f.addColorStop(0,pick(["#927d72","#9a8b80","#767e87","#ada191"]));f.addColorStop(1,"#32323d");
    g.fillStyle=f;g.fill();g.strokeStyle="#26202988";g.lineWidth=1;g.stroke()
  }
  flecks(1120,H);save("cave");
  box(0,0,W,H,"#26352c");
  for(i=0;i<840;i++)box(rand()*W,rand()*H,1+rand()*8,1+rand()*6,pick(["#283831","#364b34","#45573c","#53664b"]));
  shade(0,0,W,H,"#acc06b66","#15151c7a");save("hedge");
  for(i=0;i<8;i++)plank(i*10,0,10,H,pick(wood));
  for(y of [11,168])plank(0,y,W,16,"#835136",true);
  save("timber");
  function house(band){
    masonry(clay,12,H,40);
    shade(0,15,80,135,"#b5946e","#eacda0");
    flecks(625,H);
    box(0,16,80,4,"#37201565");box(0,20,80,2,"#45281a33");
    box(0,30,80,1,band);box(0,32,80,3,band);
    box(0,124,80,3,band);box(0,129,80,2,band);
    box(0,132,80,18,band);
    for(x=0;x<80;x+=16){
      box(x,135,15,2,"#d8b482");box(x,137,2,10,"#d8b482");
      box(x,145,10,2,"#d8b482");box(x+8,140,2,5,"#d8b482");
      box(x+6,140,4,2,"#d8b482");box(x+13,137,2,10,"#d8b482")
    }
    shade(0,145,80,55,"#39190900","#321b176f");
    plank(0,5,80,12,"#795033",true);box(0,0,80,4,"#b35235")
  }
  for(i=0;i<5;i++){house(["#97442c","#335f64","#725333","#4d525f","#83473d"][i]);save("house"+i)}
  for(var id of ["door","lock","fish","gate","arch","barred","window","drape","gap"]){
    var win=id==="window"||id==="drape"||id==="gap",top=win?43:22,bottom=win?145:H;
    house("#984a30");
    box(0,top-6,W,bottom-top+6,"#39231e");
    plank(0,top-7,W,10,"#8f5b34",true);
    for(x of [1,72])plank(x,top,7,bottom-top,"#91603f");
    if(id==="window"||id==="arch"||id==="gap"){
      g.clearRect(8,top+3,W-16,bottom-top-3);
      if(id==="window")for(x of [20,39,58]){
        box(x,top+3,3,bottom-top-3,"#392924");box(x,top+3,1,bottom-top-3,"#bc8c56")
      }
    }else if(id==="drape"){
      for(i=0;i<8;i++)shade(8+i*8,top+3,8,bottom-top-3,"#a7452b","#55232c",true)
    }else{
      for(i=0;i<8;i++)plank(8+i*8,top+4,8,H-top-6,pick(wood));
      shade(7,top+3,65,25,"#0b090bad","#170a0a00");
      for(y of [44,158]){
        box(8,y,64,10,"#392e2a");box(9,y,62,1,"#7b6050");
        for(x=13;x<72;x+=12)rivet(x,y+5)
      }
      box(57,96,12,21,"#443234");box(59,98,8,16,"#653d28");
      g.strokeStyle="#f9b764";g.lineWidth=2;g.beginPath();g.arc(63,110,5,0,6.29);g.stroke();
      rivet(63,103);
      if(id==="lock"||id==="gate"){box(53,111,18,13,"#e9a349");box(60,114,4,7,"#412324")}
      if(id==="barred")for(y of [41,88,140]){plank(0,y,W,18,"#a67448",true);rivet(5,y+7);rivet(74,y+7)}
      if(id==="fish"){
        g.beginPath();g.moveTo(22,74);g.quadraticCurveTo(34,90,54,74);g.moveTo(22,74);g.quadraticCurveTo(34,58,54,74);
        g.moveTo(54,74);g.lineTo(43,63);g.moveTo(54,74);g.lineTo(43,85);
        g.strokeStyle="#eedbb0";g.lineWidth=2;g.stroke()
      }
    }
    if(win)plank(0,bottom,W,9,"#b47e47",true);
    save(id)
  }
  a.vista=fpSkyline();
  return a
}
function fpPanel(w,h){
  var c=document.createElement("canvas");
  c.width=w;c.height=h;
  var g=c.getContext("2d"),im=g.createImageData(w,h);
  return {canvas:c,g:g,im:im,data:new Uint32Array(im.data.buffer)}
}
function fpPanelDraw(p){
  p.g.putImageData(p.im,0,0);
  cx.save();cx.imageSmoothingEnabled=false;cx.drawImage(p.canvas,0,0,CW,CH);cx.restore()
}
function fpColor(p,level,warm,fog){
  var inv=1-fog;
  var r=((p&255)*level+warm*34)*inv+fpAir.r*fog;
  var g=(((p>>>8)&255)*level+warm*10)*inv+fpAir.g*fog;
  var b=(((p>>>16)&255)*level-warm*14)*inv+fpAir.b*fog;
  return 0xff000000|(Math.max(0,Math.min(255,b))<<16)|(Math.min(255,g)<<8)|Math.max(0,Math.min(255,r))|0
}
function fpRGB(r,g,b){return 0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|(Math.min(255,r)|0)}
// A world-space skyline. Only its elevation is stored, so turning the
// camera or changing the hour does not regenerate the town on the hills.
function fpSkyline(){
  var count=3072,rnd=mulberry(317),stars=[],ridge=new Uint8Array(count),town=new Uint8Array(count);
  for(var x=0;x<count;x++){
    var a=x*2*Math.PI/count;
    ridge[x]=33+12*Math.sin(a*9)+10*Math.sin(a*17+1)+4*Math.sin(a*76)+rnd()*2;
    town[x]=13+6*Math.sin(a*6)+4*Math.sin(a*23)+rnd()*2
  }
  // Stucco villas, pitched roofs and cypress trees.
  for(var n=0;n<130;n++){
    var x=12+(rnd()*(count-24)|0),tall=rnd()<.38;
    var y=town[x]+(tall?14:5)+rnd()*(tall?23:10),w=tall?3:6+(rnd()*6|0);
    for(var i=-w;i<=w;i++){
      var cap=y-(tall?Math.abs(i*i)*2:Math.abs(i)*.6);
      town[x+i]=Math.max(town[x+i],cap)
    }
  }
  for(n=0;n<315;n++){
    var a=rnd()*2*Math.PI;
    stars.push({x:Math.cos(a),y:Math.sin(a),z:rnd()*.84+.07,mag:rnd()})
  }
  return {ridge:ridge,town:town,stars:stars}
}
function fpBackdrop(w,h,hz,f,co,si){
  var sky=fpRoom.sky,vista=fpAtlas.vista,a=fpAir,daylight=a.day,hour=hourF(),mist=a.cloud;
  var sunset=(1-Math.abs(daylight*2-1))*(1-mist),blue=daylight*(1-mist*.68);
  var base=Math.ceil(hz),dark=(1-mist)*(1-daylight);
  for(var y=0;y<base;y++){
    var grad=y/hz;
    var top=fpRGB(8+blue*69+mist*76+grad*(12+daylight*167)+sunset*104,
      15+blue*135+mist*69+grad*(12+daylight*65)+sunset*32,
      33+blue*155+mist*55+grad*(16+daylight*17)-sunset*9);
    if(mist)top=fpColor(top,1,0,mist*(.42+.55*grad));
    sky.fill(top,y*w,(y+1)*w)
  }
  if(dark>.25)for(var star of vista.stars){
    var d=star.x*co+star.y*si;
    if(d<.7)continue;
    var x=(w*.5+(star.y*co-star.x*si)*f/d)|0,y=(hz-f*star.z/d)|0;
    if(y<0||x<0||x>=w)continue;
    var m=(54+star.mag*141)*dark;
    sky[y*w+x]=fpRGB(m*.9,m,m+18)
  }
  var sunAngle=2*Math.PI*((hour-6)/24),lightAngle=daylight>.5?sunAngle:sunAngle+Math.PI;
  var ux=Math.cos(lightAngle),uy=Math.sin(lightAngle),sunUp=.04+.62*Math.abs(uy);
  var align=ux*co+uy*si,shine=align>.5&&mist<.75;
  var sx=w*.5+(uy*co-ux*si)*f/align,sy=hz-f*sunUp;
  var haze=fpRGB(a.r*(.76+.19*mist),a.g*(.84+.14*mist),a.b*(.91+.07*mist));
  var near=fpRGB(a.r*(.54+.36*mist),a.g*(.62+.27*mist),a.b*(.72+.22*mist));
  // Lose distant rooftops in the same haze as the far edge of the road.
  var limit=Math.ceil(f*.105),bands=fpRoom.ridgeColors;
  for(var i=0;i<limit;i++){
    var veil=(1-i/limit);
    bands[i]=fpColor(near,1,0,veil*veil)
  }
  for(var x=0;x<w;x++){
    var n=(x-w/2)/f,heading=Math.atan2(si+n*co,co-n*si);
    var col=(1536+heading*1536/Math.PI|0)%3072;
    var farY=Math.max(0,Math.round(hz-f*vista.ridge[col]/489)),nearY=Math.max(0,Math.round(hz-f*vista.town[col]/489));
    if(shine&&Math.abs(x-sx)<f*.18){
      var dx=(x-sx)/f;
      for(var y=Math.max(0,sy-f*.18|0);y<Math.min(base,sy+f*.18);y++){
        var dy=(y-sy)/f,sun=dx*dx+dy*dy;
        if(sun>.032)continue;
        var p=sky[y*w+x];
        if(sun<.0012)p=daylight>.5?0xffe0faff:0xfffbdcca;
        else{
          var val=1-sun/.032,light=val*val*(1-mist);
          p=fpRGB((p&255)+85*light,((p>>>8)&255)+51*light,((p>>>16)&255)+23*light)
        }
        sky[y*w+x]=p
      }
    }
    for(var y=farY;y<nearY;y++)sky[y*w+x]=haze;
    for(var y=nearY;y<base;y++)sky[y*w+x]=base-y>limit?near:bands[base-y-1]
  }
}
function fpWallTex(k,s,closed){
  var b=BL[bid[k]],atlas=fpAtlas;
  if(s===THICK)return atlas.hedge;
  if(s===TWALL)return fpAir.cave?atlas.cave:atlas.city;
  if(s===WALL)return atlas["house"+((b&&b.sty)||0)]||atlas.house0;
  if(fortPiece(k)&&s===WIN)return atlas.timber;
  if(s===DOOR||s===GATE){
    if(bhp[k])return atlas.barred;
    if(lck[k])return atlas.lock;
    if(s===GATE)return atlas.gate;
    return b&&b.id===G.home?atlas.fish:atlas.door
  }
  if(closed)return bhp[k]?atlas.timber:atlas.drape;
  if(s===WINB)return atlas.gap;
  if(s===WIN)return atlas.window;
  return atlas.arch
}
// A column can see a solid wall through several open doors. Store those
// openings separately for compositing over actors outside the room.
function fpCast(room,co,si,f,hz){
  var w=room.w,h=room.h,pix=room.main.data,light=fpAir.day,cave=fpAir.cave;
  var scale=CW/w;
  room.count=0;room.far=0;
  for(var x=0;x<w;x++){
    var u=(x+.5-w*.5)/f,dx=co-u*si,dy=si+u*co;
    var tx=fpX|0,ty=fpY|0,ix=dx<0?-1:1,iy=dy<0?-1:1;
    var sx=Math.abs(1/dx),sy=Math.abs(1/dy);
    var nx=(dx<0?fpX-tx:tx+1-fpX)*sx,ny=(dy<0?fpY-ty:ty+1-fpY)*sy;
    var bottom=0,top=h,depth=100;
    for(var n=0;n<38;n++){
      var side=nx<=ny,d=side?nx:ny;
      if(d>23)break;
      if(side){tx+=ix;nx+=sx}else{ty+=iy;ny+=sy}
      if(!inb(tx,ty))break;
      var k=ty*MW+tx,type=st[k];
      if(type!==THICK&&(type<WALL||type>GATEB))continue;
      var closed=opaque(k);
      if(!closed&&(type===DOORB||type===GATEB))continue;
      var tex=fpWallTex(k,type,closed);
      var across=side?fpY+d*dy:fpX+d*dx;across-=Math.floor(across);
      var col=Math.min(79,Math.floor(80*((side?dx>0:dy<0)?1-across:across)));
      var wall=type===TWALL&&!cave||type===GATE||type===GATEO?3.55:type===THICK?3.05:2.5;
      var unit=f/Math.max(.015,d),y0=hz-(wall-fpEye)*unit,y1=hz+fpEye*unit;
      var start=Math.max(0,Math.round(y0)),end=Math.min(h,Math.round(y1));
      var py=200/(y1-y0),row=(start+.5-y0)*py;
      var prev=k-(side?ix:iy*MW),lit=visionLight[prev]||0;
      var strength=(1-fpShade(d))*(side?.88:1.08);
      // Soften inside corners where two walls meet.
      if(across<.44||across>.56){
        var adjacent=prev+(across<.5?-1:1)*(side?MW:1);
        if(st[adjacent]&&opaque(adjacent)){
          var shade=Math.max(0,1-2.28*Math.min(across,1-across));
          strength*=1-shade*shade*.32
        }
      }
      var interior=bid[prev]>=0&&bid[prev]===bid[k];
      if(!interior&&light>.4&&side===true)strength*=dx<0?.95:1.12;
      if(interior&&type===WALL)strength*=.96;
      var warm=lit*fpAir.flicker;
      if(type===WIN)warm+=.23*light;
      strength=Math.min(1.08,strength+lit*.51);
      var fog=fpMist(d);
      if(!closed){
        var item=room.frames[room.count]||(room.frames[room.count]={});
        item.done=false;room.far=Math.max(room.far,Math.max(.0001,d));
        item.x=x;item.tex=tex;item.d=d;item.low=start;item.high=end;item.row=row;
        item.dv=py;item.col=col;item.a=strength;item.fog=fog;item.warm=warm;room.count++;
        continue
      }
      var j=start*w+x;
      for(var y=start;y<end;y++,j+=w,row+=py){
        var v=row|0,p=tex[v*80+col];
        var occl=v<12?.76+.02*v:v>176?1-.011*(v-176):1;
        pix[j]=fpColor(p,strength*occl,warm,fog)
      }
      top=start;bottom=end;depth=d;break
    }
    room.top[x]=top;room.bottom[x]=bottom;room.wallQ[x]=1/Math.max(.001,depth);
    fpDepth.fill(depth,Math.round(x*scale),Math.round((x+1)*scale))
  }
}
// The sprite list is painted back to front. Before drawing the next sprite,
// composite just the panes behind it. This preserves cutouts in a window
// across an actor's silhouette without hiding a piece of furniture inside.
function fpFrames(distance){
  var room=fpRoom,threshold=distance||0;
  if(!room||!room.count||!room.far||room.far<threshold)return;
  var panel=room.front,data=panel.data,w=room.w,h=room.h;
  var start=w,end=0,low=h,high=0;
  room.far=0;
  for(var i=room.count-1;i>=0;i--){
    var r=room.frames[i];
    if(r.done)continue;
    if(r.d<threshold){room.far=Math.max(room.far,Math.max(.0001,r.d));continue}
    r.done=true;
    var x=r.x;
    start=Math.min(start,x);end=Math.max(end,x+1);
    low=Math.min(low,r.low);high=Math.max(high,r.high);
    var j=r.low*w+x,row=r.row;
    for(var y=r.low;y<r.high;y++,j+=w,row+=r.dv){
      var p=r.tex[(row|0)*80+r.col];
      if(p>>>24&&room.fDepth[j]*r.d<=1)data[j]=fpColor(p,r.a,r.warm,r.fog)
    }
  }
  if(high<=low||start>=end)return;
  var width=end-start,height=high-low;
  panel.g.putImageData(panel.im,0,0,start,low,width,height);
  cx.save();cx.imageSmoothingEnabled=false;
  cx.drawImage(panel.canvas,start,low,width,height,start*CW/w,low*CH/h,width*CW/w,height*CH/h);
  cx.restore();
  for(var j=low*w+start;j<high*w+start;j+=w)data.fill(0,j,j+width)
}
// Sunlight entering a window spans several floor tiles; projected openings
// use the same boards and covers as enemy visibility. Scanned once per frame.
function fpDaylight(r){
  if(r.sun.length!==NT)r.sun=new Int32Array(NT);
  r.sun.fill(0);
  if(!fpAir.inside||fpAir.cave||fpAir.day<.15)return;
  var b=BL[bid[I(fpX|0,fpY|0)]];
  if(!b)return;
  function beam(x,y,ux,uy){
    var k=I(x,y),s=st[k],win=s===WIN||s===WINB;
    if(!win&&s!==DOORO&&s!==DOORB||opaque(k)||barLv(k))return;
    for(var j=1;j<4;j++){
      var a=x+ux*j,c=y+uy*j,t=I(a,c);
      if(a<=b.x0||c<=b.y0||a>=b.x1||c>=b.y1||opaque(t))return;
      r.sun[t]=(ux!==0?8:0)+(win?4:0)+j
    }
  }
  for(var x=b.x0+1;x<b.x1;x++){beam(x,b.y0,0,1);beam(x,b.y1,0,-1)}
  for(var y=b.y0+1;y<b.y1;y++){beam(b.x0,y,1,0);beam(b.x1,y,-1,0)}
}
function fpPlanes(r,co,si,f,hz){
  var w=r.w,h=r.h,data=r.main.data,cave=fpAir.cave,daylight=fpAir.day;
  var left=r.top,right=r.bottom,atlas=fpAtlas;
  var stairs=caveStairs(),entry=stairs?I(stairs.x|0,stairs.y|0):-1;
  for(var y=0;y<h;y++){
    var offset=y+.5-hz,ceil=offset<0;
    var d=(ceil?fpEye-2.48:fpEye)*f/(offset||.0001),sky=ceil&&!cave;
    var ad=1-fpShade(d),fog=fpMist(d),dx=-si*d/f,dy=co*d/f;
    var px=fpX+co*d-dx*(w-1)*.5,py=fpY+si*d-dy*(w-1)*.5;
    var airy=fpRGB(fpAir.r,fpAir.g,fpAir.b);
    for(var x=0,j=y*w;x<w;x++,j++,px+=dx,py+=dy){
      if(y>=left[x]&&y<right[x])continue;
      if(d>23||px<0||py<0||px>=MW||py>=MH){
        data[j]=sky?r.sky[j]:airy;continue
      }
      var tx=px|0,ty=py|0,k=ty*MW+tx,interior=bid[k]>=0;
      var fx=px-tx,fy=py-ty,u=(80*fx)|0,v=(80*fy)|0;
      var intensity=ad,lit=(visionLight[k]||0),warm=lit*fpAir.flicker;
      var s=st[k],floor=fl[k],tex;
      if(ceil){
        if(!interior&&!cave){data[j]=r.sky[j];continue}
        if(cave){tex=atlas.cave;intensity*=.55}
        else{tex=atlas.beams;intensity*=.68}
      }else if(k===entry){
        tex=cave?atlas.up:atlas.stairs;intensity=Math.max(.56,ad)
      }else if(cave){
        tex=floor===ROAD?atlas[ROAD]:atlas.cave;intensity*=.78
      }else{
        tex=atlas[floor]||atlas[DIRT];
        if(interior){
          // Contact shadows around the base of walls and furniture.
          var edge=0;
          if(st[k+(fx<.5?-1:1)])edge=Math.max(0,Math.abs(fx-.5)-.12);
          if(st[k+(fy<.5?-MW:MW)])edge+=Math.max(0,Math.abs(fy-.5)-.12);
          intensity*=.80-edge*.72
        }
        else if(s===TREE||s===FURN||s===BUSH)intensity*=.73;
        if(floor===WATER&&!fpAir.still)u=(u+Math.floor(4*Math.sin(TM*1.7+fy*4))+80)%80;
        var beam=r.sun[k];
        if(beam){
          var along=(beam&8)?fy:fx,pass=along>.08&&along<.92&&(!(beam&4)||along%.23>.045);
          if(pass){var sun=daylight*(1-fpAir.cloud)*(.6-(beam&3)*.14);intensity+=sun;warm+=sun*1.3}
        }
      }
      if(!ceil&&r.shadows[k])intensity*=fpFurniture.shadow(r.shadows[k],px,py);
      var p=tex[v*80+u];
      data[j]=fpColor(p,Math.min(1.2,intensity+.44*lit),warm,fog)
    }
  }
}
// Rain shares the wall depth buffer. A drop beyond an open window is visible
// through its panes, a drop behind a closed shutter or roof is not.
function fpRain(co,si){
  var left=fpX|0,top=fpY|0,length=OPT.low?7:10,drops=OPT.low?2:4;
  var time=TM*(skyId()==="sRain"?2.9:2.25);
  cx.save();
  cx.lineWidth=clamp(CW/1080,.8,1.5);
  cx.strokeStyle=fpAir.day>.4?"rgba(214,238,245,.45)":"rgba(161,195,217,.24)";
  cx.beginPath();
  for(var y=top-length;y<=top+length;y++)for(var x=left-length;x<=left+length;x++){
    if(!inb(x,y))continue;
    var k=I(x,y);
    if(bid[k]>=0||opaque(k))continue;
    var lx=x-fpX,ly=y-fpY;
    if(lx*co+ly*si<-.5)continue;
    for(var i=0;i<drops;i++){
      var seed=k*4+i,offset=time+hash2(seed,27),t=offset-Math.floor(offset);
      var cycle=offset|0;
      var dx=lx+.72*hash2(seed,cycle)+.24*t,dy=ly+hash2(seed,cycle+71),d=dx*co+dy*si;
      if(d<.6||d>length)continue;
      var scale=fpFocal/d,u=CW*.5+(dy*co-dx*si)*scale;
      if(u<0||u>=CW||fpDepth[u|0]<d)continue;
      var v=fpHorizon+(fpEye-3.5*(1-t))*scale;
      if(v<0||v>CH+60)continue;
      if(v>=0&&v<CH&&fpRoom.fDepth[(v*fpRoom.h/CH|0)*fpRoom.w+(u*fpRoom.w/CW|0)]*d>1)continue;
      var streak=Math.min(CH*.075,.19*scale);
      cx.moveTo(u+si*streak*.07,v-streak);cx.lineTo(u,v);
      if(t>.96){
        var spread=Math.min(7,scale*.035),floorY=fpHorizon+fpEye*scale;
        cx.moveTo(u-spread,floorY);cx.lineTo(u+spread,floorY)
      }
    }
  }
  cx.stroke();cx.restore()
}
function fpWorld(){
  if(!fpAtlas)fpAtlas=fpMaterials();
  var still=!!(stillView&&stillView.matches),low=OPT.low,weather=wxK(),cave=inCave(),a=fpAir;
  var inside=bid[I(fpX|0,fpY|0)]>=0||cave,daylight=amb();
  var w=Math.round(clamp(CW/(low?2.55:1.97),low?246:294,low?390:572));
  var h=Math.max(96,Math.round(w*CH/CW));
  if(!fpRoom||fpRoom.w!==w||fpRoom.h!==h){
    fpRoom={w:w,h:h,wallQ:new Float32Array(w),main:fpPanel(w,h),front:fpPanel(w,h),frames:[],count:0,
      top:new Int32Array(w),bottom:new Int32Array(w),sky:new Uint32Array(w*h),sun:new Int32Array(NT),
      ridgeColors:new Uint32Array(Math.ceil(w*.07))}
  }
  if(fpDepth.length!==Math.ceil(CW)){
    fpDepth=new Float32Array(Math.ceil(CW))
  }
  a.lamp=lightR();a.day=daylight;a.inside=inside;a.cave=cave;a.still=still;
  a.flicker=still?1:.98+.04*Math.sin(TM*13)+.02*Math.sin(TM*17);
  a.cloud=weather==="rain"?.87:weather==="fog"?.67:0;
  a.mist=cave?.085:weather==="fog"?.118:weather==="rain"?.056:.043+(.038*(1-daylight));
  var blood=bloodNight()&&!cave;
  a.r=cave?9:blood?70:8+daylight*(216-a.cloud*55)|0;
  a.g=cave?10:blood?11:15+daylight*(202-a.cloud*43)|0;
  a.b=cave?17:blood?24:29+daylight*(168-a.cloud*18)|0;
  var hide=hideObject(),step=P.walkPh||0,walk=still||hide||P.sleep?0:Math.min(1,P.mv||0);
  fpFocal=.5*CW;
  fpEye=hide?(hide.t==="bed"?.20:.94):P.sneak?.76:1.12;
  fpEye+=walk*(P.running?.029:.016)*Math.sin(step*2);
  var pitch=typeof fpPitch==="number"?fpPitch:0;
  fpHorizon=clamp((hide?.46:.405)+pitch,.045,.86)*CH;
  var r=fpRoom,f=fpFocal*w/CW,hz=fpHorizon*h/CH,co=Math.cos(fpAngle),si=Math.sin(fpAngle);
  if(!cave)fpBackdrop(w,h,hz,f,co,si);
  fpDaylight(r);fpCast(r,co,si,f,hz);
  fpFurniture.prepare(r,co,si,f);fpPlanes(r,co,si,f,hz);
  fpFurniture.draw(r,co,si,f,hz);fpPanelDraw(r.main);fpFurniture.glow(r);
  if(weather==="rain"&&!cave&&!still)fpRain(co,si)
}


/* Natural scenery and loose items remain illustrated. */
var fpSprites=(function(){
  var ink,ship,props;
  var fixtures="chest open wchest holy cavebox jar jug bed shelf smith carp scrollbox table bench anvil logs oven mill press campfire menorah well barrel dry stall0 stall1 stall2 bundle cart camel stash rock stump rocks bush briar bloom cypress thick wild fig figBare olive oliveBare pomeg pomegBare vine vineBare date dateBare oak pine amber elm cedar golden wardrobe".split(" ");
  function sheet(){
    if(!props){props=new Image();props.decoding="async";props.src="survival/art/fp-props.webp"}
    return props.complete&&props.naturalWidth?props:null
  }
  function canvas(w,h){
    var c=document.createElement("canvas");c.width=w;c.height=h;return c
  }
  // Determine which horizontal intervals of a billboard are not behind
  // masonry. The shared per-pixel mask handles furniture and actors.
  function visible(p,r){
    var l=Math.max(0,Math.floor(p.x-r)),h=Math.min(CW,Math.ceil(p.x+r)),a=-1,cut=false;
    if(l>=h)return 0;
    for(var i=l;i<=h;i++){
      if(i<h&&fpDepth[i]+.012>=p.d){if(a<0)a=i}
      else if(a>=0){
        if(i===h&&a===l)return 1;
        if(!cut){cx.beginPath();cut=true}
        cx.rect(a,0,i-a,CH);a=-1
      }
    }
    if(!cut)return 0;
    cx.save();cx.clip();return 2
  }
  // Grade alpha-masked sprites in source texels, never at fullscreen size.
  function paint(p,img,u,v,w,h,x,y,width,height,tint){
    if(!img||!img.width||!(height>0)||y>=CH||y+height<=0)return;
    var lit=visionLight[p.k]||0,shade=clamp(fpShade(p.d)-.5*lit,0,.94);
    if(!ink){ink=canvas(400,440).getContext("2d")}
    var m=Math.min(1,400/w,440/h),sw=Math.round(w*m),sh=Math.round(h*m);
    var q=ink;
    q.clearRect(0,0,sw+2,sh+2);
    q.drawImage(img,u,v,w,h,0,0,sw,sh);
    q.globalCompositeOperation="source-atop";
    if(shade>.035){
      q.fillStyle="rgba(7,10,18,"+shade+")";q.fillRect(0,0,sw,sh)
    }
    if(lit>.23){q.fillStyle="rgba(245,145,61,"+Math.min(.17,lit*.17)+")";q.fillRect(0,0,sw,sh)}
    if(p.d>1.8){q.fillStyle=fpFog(p.d);q.fillRect(0,0,sw,sh)}
    if(tint){q.fillStyle=tint;q.fillRect(0,0,sw,sh)}
    q.globalCompositeOperation="source-over";
    cx.imageSmoothingEnabled=width<sw;
    cx.drawImage(q.canvas,0,0,sw,sh,x,y,width,height)
  }
  function shade(p,r){
    if(p.y-r*.45>CH||p.y+r*.3<0)return;
    cx.beginPath();cx.ellipse(p.x,p.y,r,r*clamp(fpEye/p.d*.82,.09,.45),0,0,Math.PI*2);
    cx.fillStyle="rgba(23,13,14,.35)";cx.fill();
    cx.beginPath();cx.ellipse(p.x,p.y,r*.62,r*clamp(fpEye/p.d*.47,.05,.23),0,0,Math.PI*2);
    cx.fillStyle="#120f124e";cx.fill()
  }
  function light(x,y,r){
    if(r<1)return;
    var g=cx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"#fff1aecc");g.addColorStop(.27,"#ffb75e67");g.addColorStop(1,"#ff813700");
    cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2)
  }
  function spark(p,y,a){
    if(p.d>9||fpDepth[p.x|0]<p.d)return;
    var r=clamp(p.scale*.06,2.4,6)*(OPT.low?1:1+.11*Math.sin(TM*3+p.k));
    cx.beginPath();cx.moveTo(p.x,y-r*1.5);cx.lineTo(p.x+r*.34,y);cx.lineTo(p.x,y+r*1.5);cx.lineTo(p.x-r*.34,y);
    cx.closePath();cx.lineWidth=2;cx.strokeStyle="#372f24";cx.stroke();cx.fillStyle=a||"#ffe5a1";cx.fill()
  }
  function item(p){
    var n=p.id,s=p.scale,size=p.size||1;
    if(n==="lamp"){
      shade(p,s*.21);
      cx.fillStyle="#61472e";cx.fillRect(p.x-s*.015,p.y-s*.75,s*.03,s*.75);
      light(p.x,p.y-s*.845,s*.38);
      spark(p,p.y-s*.855,"#ffecb8");return
    }
    if(p.art){
      var b=s*size;
      if(!p.boat)shade(p,s*size*.28);
      paint(p,p.art,0,0,p.art.width,p.art.height,p.x-b*.5,p.y-b*p.anchor,b,b*p.art.height/p.art.width);
      if(p.cue)spark(p,p.y-s*size*.79,p.cue);
      return
    }
    var rest=n==="bed"||n==="mill"||n==="bench";
    var idx=fixtures.indexOf(n),im=sheet(),anchor=.865;
    if(!im){
      im=propAtlas;anchor=.80;
      if(n==="wardrobe")idx=8;
      if(!im||!im.naturalWidth)return
    }
    if(idx<0)idx=27;
    var w=im.width/8,zoom=3.2*s*size;
    var off=p.collect?.09:rest?.11:.026;
    var y=p.y-off*s;
    shade(p,s*size*(p.collect?.28:rest?.58:.43));
    paint(p,im,(idx%8)*w,(idx>>3)*w,w,w,p.x-zoom*.5,y-zoom*anchor,zoom,zoom);
    if(p.glow)light(p.x,p.y-s*p.glow,s*(.55+.08*Math.sin(7*TM+p.k)));
    if(p.cue)spark(p,Math.min(CH*.76,y-s*size*(p.collect?1.15:.97)),p.cue)
  }
  function district(p){
    var u=p.site,i=u.t,sz=p.scale*4.35*u.s,alpha=clamp((p.d-.66)/1.15,0,1);
    if(!alpha||!districtAtlas||!districtAtlas.naturalWidth)return;
    cx.globalAlpha=alpha;
    shade(p,sz*.26);
    paint(p,districtAtlas,(i%4)*400,(i>>2)*400,400,400,p.x-sz*.5,p.y-sz*.80,sz,sz);
    cx.globalAlpha=1
  }
  function show(){
    var all=[],near=OPT.low?14:21,cave=inCave();
    sheet();
    function add(x,y,size){
      var dx=x-fpX,dy=y-fpY;
      if(Math.abs(dx)>near||Math.abs(dy)>near)return;
      var p=fpProject(x,y,0);if(!p||p.d>near)return;
      var width=size*p.scale;
      if(p.x+width<0||p.x-width>CW)return;
      p.k=I(x|0,y|0);p.w=width;
      all.push(p);return p
    }
    function place(t,id,m,cue){
      if(!t)return;
      var p=add(t.x,t.y,1.2*m);if(!p)return;
      p.id=id;p.size=m;p.cue=cue;p.low=true;
      return p
    }
    function card(t,art,size,anchor,cue){
      var p=place(t,"card",size,cue);if(!p)return;
      p.art=art;p.anchor=anchor;return p
    }
    function object(o,t,k,x,y){
      var id=t,v=hash2(x,y),tree=t==="ftree"||t===TREE;
      if(o){
        if(t!=="ftree")return;
        id=o.k+(o.rp<=G.T?"":"Bare")
      }else if(t===TREE)id=propTrees[(hash2(x+8,y+36)*propTrees.length)|0];
      else if(t===BUSH)id=v<.42?"bush":v<.78?"briar":"bloom";
      else if(t===ROCK)id=v<.5?"rock":"rocks";
      else if(t===STUMP)id="stump";
      else return;
      var p=add(x+.5,y+.5,tree?1.67:1.14);if(!p)return;
      p.id=id;p.size=tree?1.13+.23*v:1
    }
    var i,k,u,x,y;
    for(y=Math.max(0,(fpY|0)-near);y<Math.min(MH,(fpY|0)+near+1);y++){
      for(x=Math.max(0,(fpX|0)-near);x<Math.min(MW,(fpX|0)+near+1);x++){
        k=I(x,y);var t=st[k];
        if(t===FURN){u=OB[oid[k]];if(u)object(u,u.t,k,x,y)}
        else if(t>=TREE&&t<=STUMP||t===BUSH)object(null,t,k,x,y)
      }
    }
    for(i=0;i<fpRoom.people.length;i++){
      var who=fpRoom.people[i];
      if(!who.cue||who.lying||who.distance<1.55)continue;
      var dot=add(who.pose.x,who.pose.y,.12);
      if(dot){dot.signal=who.cue;dot.height=1.73*actorScale(who.kind)}
    }
    var range=2.2+.35*skill("fora")+(P.sneak?1:0);
    for(i=0;i<GI.length;i++){
      var g=GI[i];if(g.fg&&hyp(g.x-P.x,g.y-P.y)>range)continue;
      var drop=place(g,"bundle",.5,"#fff0c4");
      if(drop){drop.art=groundStillLife(g,0,0,true);drop.anchor=.74;drop.collect=true}
    }
    var ev=G.ev,c=ev.testimony;
    if(c)for(i=cave?3:0;i<(cave?4:3);i++){
      if(c.found&(1<<i))continue;
      var page=place(codexPage(i),"holy",.64,"#ffda7c");if(page)page.collect=true
    }
    var stairs=caveStairs();
    if(stairs&&hyp(stairs.x-P.x,stairs.y-P.y)<10)card(stairs,grottoStairArt(cave),1.52,.92,"#8ce4ff");
    if(!cave){
      for(i=0;i<districtSprites.length;i++){
        var site=districtSprites[i],monument=add(site.x,site.y,1.7*site.s);
        if(monument)monument.site=site
      }
      var scene=streetActive();
      if(scene&&(!scene.collected||scene.id!=="flock")){
        var a=chronicleDef(scene.id),p=scene.point;
        if(a.prop==="lamb")card(p,drawLamb(p.x,p.y,0,0,true),1.15,.66,"#e9e58f");
        else{
          var s=place(p,a.prop,.95,scene.collected?"":"#ffd391");
          if(s&&scene.id==="wick"&&scene.collected)s.glow=1.25
        }
      }
      if(countryActive()){
        var tr=ev.trails;
        for(i=0;i<3;i++){
          var post=WAYPOINTS[i];
          if(hyp(post.x-fpX,post.y-fpY)<near)card(post,stationArt(i,trailDone(tr,i)||i===2&&tr.lit>0),3.6,.68)
        }
        if(!(tr.done&2)&&hyp(tr.lamb.x-P.x,tr.lamb.y-P.y)<near){
          var lamb=tr.lamb;
          card(lamb,drawLamb(lamb.x,lamb.y,(lamb.dir||0)-fpAngle,lamb.walk,true),1.21,.66,"#ffefab")
        }
      }
      if(ev.grow)for(var cell in ev.grow){
        var crop=ev.grow[cell],n=+cell;
        place({x:n%MW+.5,y:(n/MW|0)+.5},crop.dead?"briar":"bloom",.6+Math.min(.5,crop.done/growGoal(n,crop.id)*.5))
      }
      var dock=harbourSpot();
      if(hyp(dock.x-fpX,dock.y-fpY)<near+3){
        if(!ship){ship=canvas(512,485);drawHarbour(ship.getContext("2d"))}
        var boat=card({x:dock.x+1,y:dock.y-3.08},ship,6.6,.65);
        if(boat)boat.boat=true
      }
      keepsakeRows().forEach(function(p){
        if(!p.done)place(p,"bundle",.59,"#f7cc91")
      })
    }
    all.sort(function(a,b){return b.d-a.d});
    cx.save();cx.imageSmoothingEnabled=true;
    for(i=0;i<all.length;i++){
      fpFrames(all[i].d);
      var entry=all[i],ok=visible(entry,entry.w);if(!ok)continue;
      ok=fpFurniture.mask(entry,ok);
      if(entry.signal)spark(entry,entry.y-entry.height*entry.scale,entry.signal);
      else if(entry.site)district(entry);else item(entry);
      if(ok===2)cx.restore()
    }
    cx.restore()
  }
  return show
})();


/* The slats at the hiding spot stay fixed. The exposed hands and tools use
   the same mesh projection and depth testing as the characters outside. */
var fpHands=(function(){
  var canvas,q,W,H=264;
  function p(c,a){
    q.fillStyle=c;q.beginPath();q.moveTo(a[0],a[1]);
    for(var i=2;i<a.length;i+=2)q.lineTo(a[i],a[i+1]);
    q.closePath();q.fill()
  }
  function r(c,x,y,w,h){q.fillStyle=c;q.fillRect(x,y,w,h)}
  function l(c,w,a){
    q.strokeStyle=c;q.lineWidth=w;q.beginPath();q.moveTo(a[0],a[1]);
    for(var i=2;i<a.length;i+=2)q.lineTo(a[i],a[i+1]);
    q.stroke()
  }
  var lastKind="",lastWidth=0,lastNight=-1;
  // The close boards and fabric stay fixed while looking through the gap.
  // Cache them; simulated breaths should move the eye, never the furniture.
  function hidingFrame(o,night){
    if(lastKind===o.t&&lastWidth===W&&Math.abs(lastNight-night)<.045)return;
    lastKind=o.t;lastWidth=W;lastNight=night;
    q.clearRect(0,0,W,H);
    var rn=mulberry(6094),bed=o.t==="bed";
    function shade(x,y,w,h,vertical,a,b){
      var g=q.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
      g.addColorStop(0,a);g.addColorStop(1,b);r(g,x,y,w,h)
    }
    function board(x,y,w,h,shine){
      var color=shine?"#6c3a23":"#46281c";
      shade(x,y,w,h,false,"#160e0e",color);
      for(var j=0;j<w*.62;j++){
        var u=x+rn()*w,v=y+rn()*h;
        var k=rn()*w*.04;
        p(rn()>.5?"#b4744230":"#120d1047",[u,v,u+k,v+6,u-k,v+26+68*rn(),u-1.5,v+36]);
      }
      r("#1e1514",x,y,2,h);
      r("#986243",x+w-2,y,2,h);
      r("#bb8c61",x+w-1,y+2,1,h*.64)
    }
    function rivet(x,y){
      r("#170f12",x-4,y-3,8,7);r("#734933",x-3,y-3,5,5);r("#b58055",x-3,y-3,4,2)
    }
    if(bed){
      // Shadow beneath the straw mattress with a draped linen edge.
      var rim=H*.18;
      r("#170f12",0,0,W,rim);shade(0,rim,W,29,true,"#120d0cc9","#0d0a0a00");
      q.save();q.translate(0,rim);q.rotate(-Math.PI/2);board(0,0,25,W,true);q.restore();
      for(var side=0;side<2;side++){
        q.save();if(side){q.translate(W,0);q.scale(-1,1)}
        var edge=Math.round(W*.085);
        board(-4,0,edge,H,true);r("#110d0db8",-4,0,edge-5,H);
        shade(edge-4,0,42,H,false,"#110d0db2","#0c080800");
        rivet(edge-17,rim-12);
        var broad=W*(side?.15:.32);
        p("#23171a",[0,-2,broad+14,-2,broad+3,46,broad+5,59,broad-12,65,broad-13,71,broad-24,76,broad-52,73,broad-92,85,0,111]);
        p("#725843",[0,-4,broad+13,-4,broad+1,47,broad+3,58,broad-13,63,broad-15,69,broad-25,74,broad-53,71,broad-91,82,0,109]);
        p("#483634",[broad-37,-2,broad-15,-2,broad-15,69,broad-26,74,broad-27,66]);
        p("#ae8a60",[broad-16,-2,broad+2,-2,broad-3,60,broad-11,64]);
        l("#c9a372",2,[broad-44,65,broad-25,67,broad-16,64,broad-6,53]);
        p("#39272a",[broad-110,-2,broad-62,-2,broad-71,42,broad-91,82]);
        shade(0,0,broad+16,65,true,"#09090dc7","#20161b00");q.restore()
      }
      shade(0,H-62,W,62,true,"#0d080a00","#0d080af3")
    }else{
      var width=Math.floor(W*.317);
      for(var i=0;i<2;i++){
        q.save();if(i){q.translate(W,0);q.scale(-1,1)}
        board(0,0,width*.45,H,false);board(width*.45,0,width*.33,H,false);
        board(width*.78,0,width*.22,H,true);
        shade(width*.31,0,width*.69,H,false,"#0a090dcc","#140e0e00");
        shade(0,0,width*.31,H,false,"#090809","#0a090dcc");
        shade(width-2,0,22,H,false,"#1c1010ba","#29141200");
        r("#221312",width-8,0,7,H);
        r("#e4a962",width-2,0,1,H);
        r("#9c5e36",width-1,0,1,H);
        for(var j=0;j<2;j++){
          var yy=j?H-55:50;
          p("#190f11",[0,yy-9,width-18,yy-9,width-12,yy,width-18,yy+9,0,yy+9]);
          l("#594237",1,[0,yy-9,width-18,yy-9,width-13,yy]);
          rivet(width-22,yy);rivet(width-56,yy)
        }
        q.restore()
      }
      shade(0,0,W,46,true,"#100d0fd4","#0e0b0b00");
      shade(0,H-54,W,54,true,"#0c080800","#0a0909e4")
    }
    q.globalCompositeOperation="source-atop";q.globalAlpha=.14+night*.54;
    r("#0a0a16",0,0,W,H);q.globalAlpha=1;q.globalCompositeOperation="source-over"
  }
  return function(){
    if(!P||P.sleep||!G||G.over)return;
    var hidden=hideObject();
    if(!hidden){fpFurniture.hands();return}
    W=Math.max(16,Math.round(CW/CH*H));
    if(!canvas||canvas.width!==W){
      canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
      q=canvas.getContext("2d");lastKind=""
    }
    hidingFrame(hidden,nightK());
    cx.save();cx.imageSmoothingEnabled=false;cx.drawImage(canvas,0,0,CW,CH);cx.restore()
  }
})();

/* First-person combat cues. Wind-up and hit indicators sample the simulation's
   committed arc/ray, even for attacks that began outside the camera. */
var fpCombat=(function(){
  var s,still,mx,my,ink="#1c1212",savedRows=[];
  function open(q){
    return q&&q.x>=0&&q.x<CW&&q.d>0&&q.d<=fpDepth[q.x|0]+.04
  }
  function paint(color,w){
    cx.lineWidth=(w+2.2)*s;cx.strokeStyle="rgba(26,13,12,.82)";cx.stroke();
    cx.lineWidth=w*s;cx.strokeStyle=color;cx.stroke()
  }
  function text(msg,x,y,col,sz,stack){
    if(!msg)return;
    cx.font="bold "+Math.round(sz*s)+"px "+UIF;
    var width=cx.measureText(msg).width*.5;
    x=clamp(x,width+5,CW-5-width);
    if(stack){
      for(var i=0;i<savedRows.length;i++){
        var p=savedRows[i];
        if(Math.abs(p.x-x)<width+p.w+3*s&&Math.abs(p.y-y)<14*s)y=p.y-15*s
      }
      savedRows.push({x:x,y:y,w:width})
    }
    cx.lineWidth=3.2*s;cx.strokeStyle=ink;cx.strokeText(msg,x,y);
    cx.fillStyle=col;cx.fillText(msg,x,y)
  }
  // A point on the ellipse around the player's view: behind is always below.
  function bearing(a,dist,color){
    var u=Math.sin(a),v=-Math.cos(a),x=mx+u*CW*dist,y=my+v*CH*dist;
    cx.save();cx.translate(x,y);cx.rotate(a);
    cx.beginPath();cx.moveTo(-6*s,1*s);cx.lineTo(0,-4*s);cx.lineTo(6*s,1*s);
    paint(color,2);cx.restore();
    return {x:x-u*17*s,y:y-v*17*s}
  }
  function warning(e){
    var shot=e.nocking,c=e.contact;
    if(e.dead||!(e.wind>0)||e.scare>0||e.stun>0||e.fall>0||!(shot||c))return;
    var risk,urgent,word;
    if(shot){
      var locked=e.lineX!=null,x=locked?e.lineX:e.x,y=locked?e.lineY:e.y;
      var u=Math.cos(e.aim),v=Math.sin(e.aim),dist=volleyLength(x,y,u,v,e.reach);
      risk=volleyContact(x,y,u,v,dist,P,volleyRadius)!==Infinity;
      urgent=locked;word=locked?"옆으로":"조준 중"
    }else{
      risk=contactHits(c,e);urgent=e.wind<.2;
      word=c.grab?"붙잡기":"밀쳐내기"
    }
    var angle=angD(Math.atan2(e.y-fpY,e.x-fpX),fpAngle);
    if(shot&&urgent&&Math.abs(Math.sin(angle))>.72)word="피하기";
    var mark=fpProject(e.x,e.y,(shot?1.78:1.67)*actorScale(e.t));
    var col=risk?urgent?"#ff8059":"#ffd180":"#9dd8c6";
    var tx,ty;
    if(open(mark)){
      tx=mark.x;ty=clamp(mark.y-25*s,CH*.144,CH*.59);
      if(Math.abs(tx-mx)<.19*CW)ty=Math.min(ty,my-34*s)
    }else{
      if(!risk)return;
      var side=bearing(angle,.29,col);
      tx=side.x;ty=side.y
    }
    tx=clamp(tx,16*s,CW-16*s);ty=clamp(ty,22*s,CH-22*s);
    // Keep side warnings below the health strip and town clock on phones.
    if(tx<(CH<491?307:349)||tx>CW-(CH<491?238:278))ty=Math.max(ty,Math.min(CH*.35,112));
    cx.save();
    if(!risk)cx.globalAlpha=.67;
    cx.translate(tx,ty);cx.scale(s,s);
    cx.beginPath();cx.arc(0,0,9,0,Math.PI*2);
    cx.fillStyle="#241914de";cx.fill();cx.lineWidth=1;cx.strokeStyle="#ffdb9e60";cx.stroke();
    cx.beginPath();cx.arc(0,0,8.4,-1.571,-1.571+Math.PI*2*clamp(1-e.wind/e.windMax,0,1));
    cx.lineWidth=1.85;cx.strokeStyle=col;cx.stroke();
    cx.lineWidth=1.45;cx.beginPath();
    if(!risk){
      cx.moveTo(-4,0);cx.lineTo(-1,3);cx.lineTo(4,-3)
    }else if(shot){
      cx.moveTo(-4,4);cx.lineTo(4,-4);cx.lineTo(0,-4);cx.moveTo(4,-4);cx.lineTo(4,0);
      cx.moveTo(-4,-3);cx.quadraticCurveTo(3,-3,3,4)
    }else{
      cx.moveTo(0,-4.4);cx.lineTo(0,.8);cx.lineWidth=2.3;cx.moveTo(0,4.1);cx.lineTo(0,4.2)
    }
    cx.stroke();cx.restore();
    // One text cue, even if several arrows or hands are telegraphed together.
    if(!risk)return;
    return {x:tx,y:ty,word:word,col:col,time:e.wind}
  }
  function impact(f){
    var t=clamp(f.t/f.max,0,1),col=f.hue;
    cx.globalAlpha=clamp((1-t)*3,0,1);
    if(f.from!=null){
      var angle=angD(f.from,fpAngle),g=bearing(angle,.225,col);
      cx.save();cx.translate(mx,my);cx.rotate(angle);
      var r=CH*(.116+(still?0:.028*t));
      cx.beginPath();cx.arc(0,0,r,-1.98,-1.16);paint(col,2.7);cx.restore();
      text(f.amount,g.x-Math.sin(angle)*20*s,g.y,col,13);
      return
    }
    var e=f.target||f,up=f.low?.32:e.t==="brute"?1.21:1.03;
    var p=fpProject(e.x,e.y,up);if(!open(p))return;
    var x=p.x,y=clamp(p.y,CH*.26,CH*.69);
    if(f.t<.19&&!still){
      var u=f.t/.19;
      cx.save();cx.translate(x,y);cx.rotate(f.rot);
      cx.beginPath();
      for(var i=0;i<(OPT.low?4:8);i++){
        cx.rotate(OPT.low?1.57:.785);
        var inner=(5+14*u)*s,tip=inner+(1-u)*(i%2?6:11)*(f.big?1.4:1)*s;
        cx.moveTo(inner,0);cx.lineTo(tip,0)
      }
      paint(col,1.6);cx.restore()
    }
    text(f.amount,x,y-(20+(still?0:16*t))*s,col,f.big?17:14,true)
  }
  function projectile(f){
    var flying=f.k==="pj",stone=f.am==="stone",speed=flying?hyp(f.vx,f.vy):1;
    if(!speed)return;
    var u=flying?f.vx/speed:f.dx,v=flying?f.vy/speed:f.dy;
    var high=f.roman?1.07:fpEye-.09,arc=stone?.12*Math.sin(Math.PI*f.t/f.max):0;
    var head=fpProject(f.x,f.y,high+arc);
    if(!open(head)||head.y<0||head.y>CH)return;
    var l=stone?.21:.56,z=clamp(head.scale*.016,1.1*s,5*s);
    var tail=fpProject(f.x-u*l,f.y-v*l,high+arc-(f.roman?0:.07));
    if(!flying)cx.globalAlpha=clamp(2-2*f.t/f.max,0,1);
    var x=head.x,y=head.y,col=f.roman?"#ffa06e":stone?"#eeddb5":"#ffedba";
    if(open(tail)){
      var dx=tail.x-x,dy=tail.y-y,len=hyp(dx,dy);
      if(len>1){
        var limit=Math.min(len,CH*.28);dx*=limit/len;dy*=limit/len;
        cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+dx,y+dy);
        paint(stone?"#f9e3be8d":"#dbab68",stone?1:1.8);
        if(!stone){
          cx.save();cx.translate(x+dx,y+dy);cx.rotate(Math.atan2(dy,dx));
          cx.beginPath();cx.moveTo(0,-2*s);cx.lineTo(-5*s,0);cx.lineTo(0,2*s);
          paint(col,1.5);cx.restore()
        }
      }
    }
    circ(x,y,z+s,ink);circ(x,y,z,col);
    if(!flying&&!still&&f.t<.17){
      cx.globalAlpha*=1-f.t/.17;cx.beginPath();cx.arc(x,y,z+f.t*65*s,0,6.284);
      cx.strokeStyle="#ffda96";cx.lineWidth=1.6*s;cx.stroke()
    }
  }
  return function fpCombat(){
    if(!G||!P||G.over||P.sleep)return;
    s=clamp(Math.min(CW/720,CH/412),.92,1.7);still=!!(stillView&&stillView.matches);
    mx=CW*.5;my=CH*.495;savedRows.length=0;
    cx.save();cx.lineCap="round";cx.lineJoin="round";cx.textAlign="center";cx.textBaseline="middle";
    try{
      var cue=null;
      for(var i=0;i<EN.length;i++){
        if(!(EN[i].wind>0))continue;
        var p=warning(EN[i]);if(p&&(!cue||p.time<cue.time))cue=p
      }
      if(cue&&!(P.grabT>0))text(cue.word,cue.x,cue.y+17*s,cue.col,11);
      for(i=FX.length-1;i>=0;i--){
        var f=FX[i];cx.globalAlpha=1;
        if(f.k==="pj"||f.k==="shaft")projectile(f);
        else if(f.k==="impact")impact(f)
      }
      cx.globalAlpha=1;
      if(P.grabT>0){
        var push=ROOT&&ROOT.classList.contains("touch")?"손바닥":OPT.oldKeys?"F":"Space";
        text("붙잡힘  ·  "+push+" 밀치기",mx,CH*.66,"#ffbf83",13)
      }else if(P.missCue&&P.missCue.until>TM)text(P.missCue.text,mx,CH*.634,"#e6c095",11)
    }finally{cx.restore()}
  }
})();

window.__sv={get G(){return G},get P(){return P},get EN(){return EN},get OB(){return OB},get BL(){return BL},get st(){return st},get fl(){return fl},I:I,newGame:beginJourney,attack:attack,give:give,findCtx:findCtx,get CTX(){return CTX},saveGame:saveGame,IN:IN,update:update,get STATE(){return STATE},onHour:onHour,spawnE:spawnE,openBag:openBag,openCraft:openCraft,openPray:openPray,openMap:openMap,openMenu:openMenu,openLoot:openLoot,computeVis:computeVis,get GI(){return GI},draw:draw,closePanel:closePanel,readVerse:readVerse,equipIt:equipIt,die:die,ending:ending,trySleep:trySleep,hud:hud,get FX(){return FX},get lck(){return lck},spawnForage:spawnForage,igniteNear:igniteNear,quake:quake,rollEvents:rollEvents,PF:PF,ecost:ecost,stepField:stepField,updPF:updPF,get bid(){return bid},get shp(){return shp},get bhp(){return bhp},RC:RC,craft:craft,canCraft:canCraft,useIt:itAct,journeyPath:journeyPath,journeyHUD:journeyHUD,findCtxAll:function(){findCtx();return CTX},get TICK(){return 0},doAct:function(){if(P.act){P.act.t=P.act.d}},VS:VS,IT:IT,harpAct:harpAct,prayAct:prayAct,onHourAll:onHour,mkObj:mkObj,showModes:showModes};
})();
