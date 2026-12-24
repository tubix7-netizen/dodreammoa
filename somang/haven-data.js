// 드림이의 소망의 마을 — content. A dry land, wells and orchards, travellers
// who are fed and given a home, and a village that slowly turns green.
(() => {
 'use strict';
 // Puzzle colour i gathers RES[i].
 const RES=[
   {id:'wood',name:'나무',gem:'gem-plank'},
   {id:'stone',name:'돌',gem:'gem-stone'},
   {id:'wheat',name:'밀',gem:'gem-p9'},
   {id:'fruit',name:'과일',gem:'gem-apple'},
   {id:'water',name:'물',gem:'gem-tile3'},
   {id:'flower',name:'꽃',gem:'gem-flower'}
 ];
 // Where Dream goes to work. The site's own material counts double.
 const SITES=[
   {res:'wood',name:'참나무 숲',line:'쓰러진 나무를 모아요'},
   {res:'stone',name:'돌 언덕',line:'반듯한 돌을 골라요'},
   {res:'wheat',name:'이삭 밭',line:'남은 이삭을 주워요'},
   {res:'fruit',name:'산비탈 과수원',line:'익은 열매를 따요'},
   {res:'water',name:'바위 샘',line:'맑은 물을 길어요'},
   {res:'flower',name:'들꽃 언덕',line:'씨앗 품은 꽃을 꺾어요'}
 ];

 // art: one image per level. make: material per hour per level. life: 생기 per level.
 const BUILD={
   well:{name:'우물',art:['grove1'],cost:[{stone:8,wood:4}],make:{water:4},life:6,level:1,
     line:'메마른 땅의 첫 샘. 물이 매시간 고여요.'},
   orchard:{name:'사과나무',art:['grove0'],cost:[{wood:6,water:6}],make:{fruit:3},life:6,level:1,
     line:'그늘과 열매를 주는 나무. 과일이 매시간 열려요.'},
   flowers:{name:'꽃 울타리',art:['grove3'],cost:[{wood:6,water:4,flower:4}],make:{flower:3},life:6,level:2,
     line:'바람이 씨앗을 날라 꽃이 번져요.'},
   thicket:{name:'버섯 덤불',art:['grove2'],cost:[{water:8,flower:4}],make:{wood:3},life:6,level:3,
     line:'덤불이 자라 땔감과 목재가 생겨요.'},
   bakery:{name:'딸기 빵집',art:['shop0','shop0_2','shop0_3'],heaven:'spring0',cost:[{wood:14,stone:8,wheat:8},{wood:26,stone:18,wheat:16},{wood:40,stone:30,wheat:26}],make:{wheat:5},life:9,by:0,
     line:'토실이가 구운 빵 냄새에 밀 농사도 신이 나요.'},
   juice:{name:'포도 주스 가게',art:['shop3','shop3_2','shop3_3'],heaven:'spring3',cost:[{wood:14,stone:8,fruit:8},{wood:26,stone:18,fruit:16},{wood:40,stone:30,fruit:26}],make:{fruit:5},life:9,by:1,
     line:'포근이가 과수원을 돌보며 주스를 짜요.'},
   florist:{name:'방긋 꽃집',art:['shop1','shop1_2','shop1_3'],heaven:'spring1',cost:[{wood:14,stone:8,flower:8},{wood:26,stone:18,flower:16},{wood:40,stone:30,flower:26}],make:{flower:5},life:9,by:2,
     line:'삐약이가 씨앗을 나눠 마을에 꽃이 늘어요.'},
   post:{name:'날개 우체국',art:['shop2','shop2_2','shop2_3'],heaven:'spring2',cost:[{wood:16,stone:12,water:8},{wood:28,stone:20,water:16},{wood:42,stone:32,water:26}],make:{stone:3},life:10,by:3,
     line:'냥냥이가 먼 곳에 소식을 전해 나그네가 길을 찾아와요.'},
   carousel:{name:'빙글 회전목마',art:['shop5','shop5_2','shop5_3'],heaven:'spring5',cost:[{wood:20,stone:14,flower:10},{wood:32,stone:24,flower:18},{wood:46,stone:36,flower:28}],make:{},life:14,by:5,
     line:'보리가 돌리는 회전목마에 웃음이 퍼져요.'},
   observatory:{name:'별사탕 천문대',art:['shop4','shop4_2','shop4_3'],heaven:'spring4',cost:[{wood:20,stone:18,water:10},{wood:32,stone:28,water:18},{wood:46,stone:40,water:28}],make:{},life:14,by:6,
     line:'별님이가 밤마다 별을 세어 주어 마음이 편안해요.'},
   bench:{name:'하트 벤치',art:['deco1'],cost:[{wood:8,flower:2}],make:{},life:4,level:2,line:'지친 발을 쉬어 가요.'},
   tulips:{name:'튤립 화단',art:['deco0'],cost:[{flower:8,water:4}],make:{},life:4,level:2,line:'붉은 튤립이 길을 밝혀요.'},
   lamp:{name:'별빛 가로등',art:['deco3'],cost:[{stone:6,wood:4}],make:{},life:4,level:3,line:'밤길을 잃지 않게 비춰요.'},
   picnic:{name:'딸기 피크닉',art:['deco8'],cost:[{wood:8,fruit:6}],make:{},life:5,level:3,line:'함께 먹으면 더 맛있어요.'},
   arch:{name:'꽃 아치',art:['deco7'],cost:[{wood:8,flower:10}],make:{},life:5,level:4,line:'마을에 들어서는 문이에요.'},
   fountain:{name:'오리 분수',art:['deco6'],cost:[{stone:12,water:12}],make:{},life:6,level:4,line:'물이 넘쳐 흘러요.'},
   swing:{name:'꽃 그네',art:['deco9'],cost:[{wood:12,flower:8}],make:{},life:6,level:5,line:'아이들이 깔깔 웃어요.'},
   blossom:{name:'벚꽃 나무',art:['deco5'],cost:[{wood:6,water:10,flower:10}],make:{},life:6,level:5,line:'봄이 마을에 왔어요.'},
   bunny:{name:'토끼 화분',art:['deco2'],cost:[{flower:12,water:6}],make:{},life:6,level:6,line:'초록 토끼가 반겨요.'},
   balloons:{name:'둥실 풍선',art:['deco4'],cost:[{fruit:8,flower:8}],make:{},life:6,level:6,line:'잔치가 열렸다는 표시예요.'},
   wheel:{name:'별 관람차',art:['deco10'],cost:[{wood:24,stone:16}],make:{},life:10,level:7,line:'마을이 한눈에 보여요.'},
   rainbow:{name:'무지개 구름',art:['deco11'],cost:[{water:16,flower:16}],make:{},life:10,level:8,line:'다시는 땅이 메마르지 않을 거라는 약속이에요.'},
   feast:{name:'잔칫상',art:['festival2'],cost:[{wheat:16,fruit:16,flower:8}],make:{},life:10,level:6,line:'모두가 한 상에 둘러앉아요.'},
   pavilion:{name:'기쁨의 정자',art:['landmark0'],cost:[{wood:30,stone:20,flower:16}],make:{},life:22,level:4,guide:2,line:'북소리에 맞춰 함께 노래해요.'},
   harbour:{name:'나그네 나루터',art:['landmark1'],cost:[{wood:36,stone:16,water:20}],make:{water:4},life:22,level:5,guide:1,line:'바다 건너 나그네들이 배를 타고 와요.'},
   vineyard:{name:'포도원 망대',art:['landmark2'],cost:[{wood:30,stone:30,fruit:24}],make:{fruit:4},life:22,level:7,line:'포도원을 지키는 망대예요.'},
   starhouse:{name:'별빛 정자',art:['landmark3'],cost:[{wood:30,stone:36,water:20,flower:20}],make:{},life:24,level:8,guide:3,line:'밤에도 꺼지지 않는 빛이 있어요.'},
   tree:{name:'생명나무 동산',art:['deco5'],cost:[{wood:60,stone:40,wheat:40,fruit:60,water:60,flower:60}],make:{},life:40,final:true,
     line:'달마다 열매를 맺고, 잎사귀는 모두를 낫게 하는 나무예요.'}
 };
 // A traveller is fed, then given a home. Homes are the dioramas.
 const FOLK=[
   {name:'토실',kind:'토끼',home:'buddy0',sheet:'pals',row:0,level:1,need:{wheat:6,water:4},house:{wood:6,stone:3},make:{wheat:2},
     arrive:'가뭄에 빵 가게를 잃고 여기까지 걸어왔어요… 밀 한 줌만 있으면 다시 빵을 구울 수 있을 텐데.',
     thanks:'처음 보는 나를 이렇게 맞아 주다니! 이제 이 마을의 빵은 내가 책임질게요. 빵집 자리를 마련해 주면 더 많이 구울게요.'},
   {name:'포근',kind:'곰',home:'buddy1',sheet:'pals',row:1,level:2,need:{fruit:6,water:4},house:{wood:8,stone:4},make:{fruit:2},
     arrive:'포도밭이 다 말라 버렸어요. 목이 너무 말라요… 시원한 물 한 모금이면 좋겠어요.',
     thanks:'목을 축이니 살 것 같아요! 여기 포도나무를 심으면 다시 주스를 짤 수 있겠어요.'},
   {name:'삐약',kind:'병아리',home:'buddy2',sheet:'pals',row:2,level:3,need:{flower:5,wheat:4},house:{wood:8,stone:5},make:{flower:2},
     arrive:'바람에 날려 둥지를 잃었어요. 삐약… 따뜻한 데서 하룻밤만 잘 수 있을까요?',
     thanks:'포근한 둥지가 생겼어요! 제가 꽃씨를 뿌려서 마을을 꽃밭으로 만들게요.'},
   {name:'냥냥',kind:'고양이',home:'buddy3',sheet:'pals',row:3,level:3,need:{fruit:5,water:5},house:{wood:10,stone:6},make:{stone:2},
     arrive:'편지를 전하다 길을 잃었어요. 받는 사람이 이 근처에 산다는데… 아무도 없네요.',
     thanks:'여기서 우체국을 열면 길 잃은 편지도, 길 잃은 친구도 다 여기로 오게 할게요!'},
   {name:'뚠뚠',kind:'판다',home:'buddy4',sheet:'guests',row:0,level:4,need:{wheat:8,water:6},house:{wood:12,stone:8},make:{wood:3},
     arrive:'풍차를 돌릴 바람을 찾아 떠돌고 있어요. 배가 고파서 더는 못 걷겠어요…',
     thanks:'이 언덕엔 바람이 잘 불어요! 풍차를 세우면 목재를 넉넉히 켜 줄게요.'},
   {name:'보리',kind:'강아지',home:'buddy5',sheet:'guests',row:1,level:5,need:{wheat:8,fruit:8},house:{wood:14,stone:8},make:{wheat:2},
     arrive:'과자집에서 쫓겨났어요. 꼬리를 흔들어도 아무도 안 반겨 줘요… 여기는 괜찮을까요?',
     thanks:'반겨 줘서 꼬리가 멈추질 않아요! 회전목마를 돌려서 모두를 웃게 할게요.'},
   {name:'별님',kind:'여우',home:'buddy6',sheet:'guests',row:2,level:6,need:{fruit:8,flower:8},house:{wood:14,stone:12},make:{water:2},
     arrive:'밤마다 별을 따라 걸었어요. 그 별이 이 마을 위에서 멈췄어요.',
     thanks:'별을 따라오길 정말 잘했어요! 천문대를 지으면 밤하늘의 이야기를 들려줄게요.'},
   {name:'말랑',kind:'코알라',home:'buddy7',sheet:'guests',row:3,level:7,need:{water:10,flower:8},house:{wood:16,stone:12},make:{water:3},
     arrive:'나무가 다 말라서 쉴 그늘이 없어요… 조금만 쉬었다 가도 될까요?',
     thanks:'쉬었다 가려 했는데, 여기가 내 집 같아요. 해먹 정원에서 물을 길어 둘게요.'}
 ];
 // Four guides visit as the village grows and ask for a landmark.
 const GUIDES=[
   {name:'몽실',art:'npc0',face:'guide0'},
   {name:'나루',art:'npc1',face:'guide1',level:5,build:'harbour',
     line:'나는 바다를 건너다니는 뱃사공이야. 저 멀리서도 이 마을 불빛이 보이더라. 나루터를 지어 주면 바다 건너 나그네들도 데려올게!'},
   {name:'토리',art:'npc2',face:'guide2',level:4,build:'pavilion',
     line:'이 마을 소문 듣고 왔어! 잔치에는 북소리가 빠질 수 없지. 기쁨의 정자를 지으면 내가 북을 칠게.'},
   {name:'루미',art:'npc3',face:'guide3',level:8,build:'starhouse',
     line:'부엉, 밤길을 걷는 친구들한테 등불을 비춰 주고 있어. 별빛 정자를 세우면 밤에도 이 마을은 어둡지 않을 거야.'}
 ];
 // 생기 needed for each village level. The land heals as it rises.
 const LEVELS=[
   {life:0,name:'메마른 땅'},{life:12,name:'첫 샘물'},{life:30,name:'작은 쉼터'},{life:55,name:'나그네의 길'},
   {life:85,name:'웃음 피는 마을'},{life:120,name:'잔칫집'},{life:160,name:'포도원 마을'},{life:205,name:'별빛 마을'},
   {life:255,name:'소망의 마을'},{life:Infinity,name:'천국 같은 마을'}
 ];
 const STORY={
   opening:[
     ['guide0','몽실','드림아, 여기가 네가 받은 땅이야. 비가 오래 오지 않아서 다들 떠났지.'],
     ['guide0','몽실','그래도 들어 봐. 메마른 땅에도 샘이 터지고 사막에도 꽃이 핀다고 했어.'],
     ['hero','드림','그럼 여기를 길 잃은 나그네들이 쉬어 가는 마을로 만들래요! 누구든 배고프지 않게요.'],
     ['guide0','몽실','좋아! 먼저 숲과 돌 언덕에서 재료를 모아 우물부터 파 보자. 퍼즐을 맞추면 맞춘 만큼 가져올 수 있어.']
   ],
   levels:[
     null,
     '메마른 땅에 샘이 솟았어! 저 멀리서 누가 걸어오는 것 같아.',
     '풀이 돋기 시작했어. 쉬어 갈 곳이 생기니 나그네들이 하나둘 찾아오네.',
     '길가에 꽃이 피었어. 이제 이 길을 따라오면 누구든 밥 한 끼는 먹을 수 있어.',
     '웃음소리가 들려! 온 땅이 다시 초록색이 되고 있어.',
     '오늘은 잔칫날이야. 처음 만난 친구들도 다 같이 한 상에 앉았어.',
     '포도가 익어 가. 열심히 가꾼 보람이 있네!',
     '밤하늘이 이렇게 밝았던 적이 있었나? 별이 쏟아질 것 같아!',
     '이제 마지막 하나가 남았어. 모두를 낫게 하는 나무를 심어 볼까?',
     '이제 이 마을엔 배고픈 친구도, 목마른 친구도 없어. 울면서 온 친구도 모두 웃게 됐네!'
   ],
   ending:'메마른 땅에 생명나무가 섰어요. 맑은 물이 마을 한가운데로 흐르고, 나무는 달마다 열매를 맺어요. 길을 잃고 지쳐서 왔던 나그네들은 이제 서로의 이웃이 되었어요. 문은 늘 열려 있어요. 오늘도 누군가 이 길을 따라 걸어오고 있으니까요.'
 };
 // Pacing: a gathering puzzle brings home about ninety materials, so the
 // heavenly village takes some fifty puzzles. Scale here, not in each entry.
 const scale=(c,k)=>Object.fromEntries(Object.entries(c).map(([r,v])=>[r,Math.round(v*k)]));
 // Builders need feeding too: part of every wood and stone bill becomes
 // bread and fruit for the workers, so all six materials stay in use.
 for(const b of Object.values(BUILD))b.cost=b.cost.map((c,i)=>{
   const o=scale(c,i===2?4:i||b.level>=4||b.final?3:2.3),w=o.wood||0,st=o.stone||0;
   if(w>=10){o.wood=Math.round(w*.7);o.wheat=(o.wheat||0)+Math.round(w*.3)}
   if(st>=10){o.stone=Math.round(st*.7);o.fruit=(o.fruit||0)+Math.round(st*.3)}
   return o;
 });
 for(const f of FOLK){f.need=scale(f.need,2.8);f.house=scale(f.house,2.3)}
 globalThis.HavenData=Object.freeze({RES,SITES,BUILD,FOLK,GUIDES,LEVELS,STORY});
})();
