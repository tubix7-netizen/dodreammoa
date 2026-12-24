// Story copy is derived from the same cursor and reply as the puzzle and the
// stamp album. No second save slot, random draw or progress counter is needed.
globalThis.StoryMoments=(()=>{
 'use strict';
 const pick=(pair,b)=>Array.isArray(pair)?pair[b]:pair;
 const read=(n,b)=>Campaign.read(Math.floor(n/5),n%5,n%5<2?0:b);
 const direction=s=>s+([0,8].includes((s.charCodeAt(s.length-1)-44032)%28)?'로':'으로');
 // The player sees the actual first motifs in the story. A branch can change
 // the terrain, which changes both the request and the way Dream helps.
 const prologue=[
   {entry:'우물 들여다보기',action:'두레박 내리기',art:'grove1',
    request:'드림아, 우물 안에서 파닥파닥 소리가 나. 하트 폭죽으로 안을 밝히고 두레박을 내려 볼래?',
    teaser:'편지를 건졌어요. 그런데 꽁꽁 얼어 있어요!'},
   {title:'얼어붙은 편지',action:'편지 녹이기',art:'goods2',
    request:'편지가 꽁꽁 얼어서 펼 수가 없어. 얼음을 녹여 줘!',
    teaser:'그때 우물 밑에서 우는 소리가 났어요.'},
   {entry:'누가 울고 있지?',art:['drum','grove1'],
    request:['우물 밑에서 누가 울고 있어. 북소리에 맞춰 폭죽을 터뜨려서 우리가 왔다고 알려 주자!',
             '우물 밑에서 누가 울고 있어. 구름을 걷고 깃털로 벽을 톡톡 두드려 보자.'],
    teaser:'아기 구름이 배가 고픈가 봐요.'},
   {action:'사과 나눠 먹기',art:'gem-apple',
    request:['아기 구름이 배가 고픈가 봐. 폭죽으로 언 사과를 녹여서 나눠 주자.',
             '아기 구름이 배가 고픈가 봐. 구름을 걷고 사과랑 편지를 보내 주자.'],
    teaser:'아기 구름이 앉을 자리가 필요해요.'},
   {action:'꽃방석 만들기',art:'gem-flower',
    request:['폭죽으로 꽃밭을 밝히고 꽃을 모아 줘. 아기 구름이 앉을 꽃방석을 만들자.',
             '구름을 걷고 꽃을 모아 줘. 아기 구름이 앉을 꽃방석을 만들자.'],
    teaser:'친구들에게서 편지가 왔어요.'}
 ];
 // On return visits the *story* of a different island can arrive here.
 // Key by its opening line, not the number of laps or the island's name.
 const visits={
   '우편함이 둥실':['풍선 따라가기','편지 녹이기',['빵 구워 주기','사과차 끓이기'],'고래 깨우기'],
   '달이 내려왔어':['반달빵 굽기','빵 밀어내기',['사과잼 터뜨리기','돌 접시 찾기'],['꽃 사다리 엮기','과일 올리기']],
   '여보세요?':['소라 씻기','망루 세우기',['파도 달래기','얼레 만들기'],['귤등 만들기','긴 노 깎기']],
   '씨앗 면접':['홀씨 줄 세우기','뛰어내리기 연습',['꽃 안장 달기','나뭇가지에 매달기'],['들판에 물 주기','싹 틔우기']],
   '숲속 수리점':['작업대 만들기','시계추 끼우기',['홈통 잇기','시간 재기'],['사과 떨어뜨리기','흰 꽃 놓기']],
   '꼬리표 도둑':['발자국 재기','웅덩이 살펴보기',['과일 챙기기','나무 칸 달기'],['빵 배달하기','이름 새기기']],
   '보랏빛 소동':['열매 받아 내기','우물 들여다보기',['뜰채 만들기','과자 준비하기'],['목마른 꽃 찾기','난간 달기']],
   '발 없는 손님':['물고기 도와주기','나무 구하기',['물 끌어오기','꽃 내밀기'],['미끄럼틀 만들기','물길 내기']],
   '잠이 달아났어':['가지 받치기','돌 들어 보기',['표지판 세우기','꽃이불 만들기'],['뿌리 심기','날개 도장 찍기']],
   '풀밭의 약속':['소풍 자리 고르기','그늘에 앉혀 주기',['귤 향 보내기','조약돌 얹기'],['식탁 늘리기','물안개 피우기']],
   '바람 분실물':['바람 찾아가기','빨래집게 꽂기',['옷걸이 건지기','선착장 쌓기'],['물결 다독이기','바닷물 뜨기']],
   '거꾸로 편지':['물에 비춰 보기','선물 고르기',['액자 꾸미기','꽃잎 적시기'],['한 줄 적기','그림 붙이기']]
 };
 // One fleeting line as the last pieces settle, before the visitor answers.
 const arrivals={
   0:'두레박이 올라와요. 안에서 뭔가 움직여요!',
   1:'얼음이 녹자 편지가 스르르 펴져요.',
   2:['북소리 사이로 작은 대답이 돌아와요.','깃털 끝에서 토독, 대답이 들려요.'],
   3:'아삭아삭! 사과 먹는 소리가 나요.',
   4:'아기 구름이 꽃방석에 폭 앉아요.',
   1079:'기도를 마치자 빵 냄새가 솔솔 나요.'
 };
 // The stamp is a reward, so the illustration on the open page shows an
 // object from this location instead. Rows contain six stops in book order.
 const locationArt=[
   'grove1','gem-stone','gem-tile3','goods2','goods2','deco8',
   'deco3','grove3','gem-flower','landmark2','deco3','gem-tile3',
   'gem-plank','gem-plank','grove0','deco3','landmark2','deco9',
   'goods2','shop0','deco9','grove1','grove0','gem-tile3',
   'deco1','landmark1','grove0','festival2','gem-stone','deco3',
   'gem-tile3','grove0','gem-stone','goods2','gem-apple','landmark3',

   'shop0','gem-flower','gem-tile3','gem-stone','shop0','landmark1',
   'grove0','gem-stone','landmark1','grove1','gem-plank','deco1',
   'gem-stone','landmark1','gem-tile3','grove0','deco1','shop2',
   'gem-stone','grove3','gem-flour','gem-stone','goods2','landmark1',
   'deco3','gem-apple','landmark3','gem-flour','deco8','deco3',
   'landmark3','festival2','deco8','deco9','shop0','landmark3',

   'grove3','grove2','gem-tile3','grove2','shop2','landmark2',
   'gem-flower','grove2','deco3','landmark0','grove0','grove3',
   'gem-tile3','landmark0','grove2','grove0','gem-tile3','shop2',
   'landmark1','gem-stone','deco3','festival2','goods2','landmark3',
   'gem-plank','deco5','shop1','deco1','gem-plank','landmark0',
   'grove1','grove3','deco3','festival2','grove1','goods2',

   'goods2','gem-apple','landmark0','gem-tile3','deco1','goods2',
   'gem-tile3','landmark0','gem-apple','gem-flower','grove2','gem-tile3',
   'gem-tile3','gem-tile3','deco1','deco3','deco3','goods2',
   'grove1','grove1','gem-p9','shop0','deco11','landmark1',
   'landmark0','gem-flower','landmark1','gem-tile3','shop3','deco5',
   'gem-flower','gem-stone','landmark0','festival2','gem-tile3','goods2',

   'goods2','landmark1','landmark0','grove3','grove2','gem-tile3',
   'gem-tile3','deco8','shop1','gem-flour','grove1','shop0',
   'landmark1','grove2','goods2','landmark0','deco3','grove0',
   'gem-apple','grove0','landmark1','gem-tile3','festival2','goods2',
   'deco10','gem-stone','gem-tile3','landmark3','shop2','gem-apple',
   'deco3','goods2','shop3','festival2','grove3','landmark0',

   'landmark2','goods2','grove2','gem-stone','goods2','landmark0',
   'grove0','goods2','shop0','gem-flower','landmark0','gem-tile3',
   'landmark1','gem-plank','gem-tile3','deco8','goods2','grove1',
   'deco9','landmark2','deco1','gem-flower','gem-flour','deco8',
   'deco3','goods2','gem-tile3','gem-plank','gem-plank','deco3',
   'grove1','deco9','gem-stone','landmark1','deco9','festival2'
 ];
 function scene(n,branch){
   const b=n%5<2?0:Number(branch===1),chapter=Math.floor(n/5),step=n%5;
   const l=read(n,b),intro=prologue[n],choice=step===2;
   // Every letter is named after what is done in it. Only return visits
   // have their own list of actions.
   const row=n<Campaign.length?null:visits[read(n-step,0).title];
   const action=choice?l.choices[b]:
     pick(intro?.action||row?.[step>2?step-1:step],b)||(row?'함께 도와주기':l.title);
   return {
     title:intro?.title||l.title,island:l.island,name:l.name,face:l.face,
     request:pick(intro?.request,b)||l.request,action,
     entry:intro?.entry||(choice?l.title:action),arrival:pick(arrivals[n],b)||'',
     art:pick(intro?.art,b)||locationArt[chapter]||l.stamp,
     teaser:pick(intro?.teaser,b)||''
   };
 }
 function at(n,branch=0){
   const current=scene(n,branch);
   const next=n===Campaign.length-1?'식탁에 앉기':n%5===4?direction(read(n+1,0).island):scene(n+1,branch).entry;
   return {...current,next};
 }
 function next(post){
   const {next,teaser}=at(post.n,post.branch);
   return {next,teaser};
 }
 function home(post){
   const n=Number.isSafeInteger(post?.cleared)&&post.cleared>=0?post.cleared:0;
   if(n===Campaign.length&&!post.ending)return '식탁에 앉기';
   return scene(n,post?.branch).entry;
 }
 return Object.freeze({at,next,home});
})();
