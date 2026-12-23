// 단짝 수첩 — choices are stored as tiny branch indices, never as HTML.
// The first reply changes what the neighbour brings to the second story.
// The second decides which keepsake material a close friend gathers.
(() => {
 'use strict';
 const CAP=8, SHEEP=8;
 // Drumming near a neighbour: BEATS strokes give one heart, then the tune
 // stays with them for TUNE and no more hearts come from the drum until it fades.
 const BEATS=12, TUNE=60*60*1000;
 const order=[8,0,1,2,3,4,5,6,7];
 const boostLine={beat:'불꽃북 2칸 더 채우고 시작',tool:'도전 퍼즐에서 도구 2칸으로 시작',gift:'좋아하는 재료 +4'};
 // [boost, favourite, wish, memento art, title, opening, first answers, follow-up, second answers]
 const tales=[
  ['gift','wheat','폭신한 발바닥 빵을 구울래요.','goods0','빵이 폴짝!',
   '드림아, 빵 반죽이 자꾸 그릇에서 도망쳐요! 어떤 모양으로 구울까요?',
   [['긴 귀를 쫑긋!','어머, 빵이 날 닮았어요. 귀부터 먹기는 아까운데…','토끼빵 귀가 서로 붙었어요.'],
    ['동그란 꼬리 세 개!','하나, 둘, 셋… 어라? 하나는 내 꼬리였네!','꼬리빵이 쪼르르 굴러왔어요.']],
   '따끈할 때 누구랑 나눌까요?',
   [['길손의 도시락에','문 앞에 놓인 빈 도시락에 작은 꽃 한 송이가 들어 있었어요.','flower'],
    ['아침잠 많은 이웃과','빵 냄새를 맡고 제일 먼저 깬 건… 내 배였어요!','wheat']]],
  ['tool','fruit','새 포도나무에 열매가 딱 한 송이예요.','goods3','보랏빛 콧수염',
   '포도 한 송이로 모두에게 주스를 대접하고 싶어요. 좋은 수 없을까요?',
   [['물에 살짝 띄워요','물속에도 포도송이가 한가득! 반짝반짝 예뻐요.','포도알 띄운 물에 달빛이 비쳐요.'],
    ['얼음으로 얼려요','곰 발바닥 틀에 쏙! 내 발보다 훨씬 작아요.','발바닥 얼음이 살살 녹아요.']],
   '한 모금 마셨더니 코 밑이 보라색이 됐어요!',
   [['같이 수염을 그려요','꼬마 손님들이 우리를 할아버지라고 불렀어요. 에헴!','fruit'],
    ['샘물 거울을 봐요','웃다가 물에 코를 쏙! 이제 거품 수염이 났어요.','water']]],
  ['beat','flower','작은 씨앗도 누군가 기다리면 싹이 난대요.','deco2','삐약이의 한 뼘 정원',
   '제일 작은 씨앗이 혼자 남았어요. 어디에 심으면 좋을까요?',
   [['빈 달걀 껍데기에','나도 여기서 나왔어. 겁내지 마, 씨앗아!','달걀 모자를 쓴 새싹이 고개를 쏙 내밀었어요.'],
    ['창 아래 햇볕에','아침마다 해님보다 내가 먼저 인사할래요.','창문을 톡톡 두드리는 소리에 깼어요.']],
   '새싹이 나보다 커졌어요! 이름을 붙여 주세요.',
   [['쑥쑥이','이름을 부를 때마다 발끝이 간질간질해요. 나도 크려나 봐요!','flower'],
    ['삐죽이','삐약이랑 삐죽이! 우린 같은 둥지에서 자란 자매예요.','wood']]],
  ['tool','wood','주소가 번진 편지에 새 표지를 달아야 해요.','goods2','받는 이가 없는 편지',
   '“비 오는 날 날 안아 준 친구에게.” 주소가 다 번졌어요. 누구 편지일까요?',
   [['봉투를 맡아 봐요','갓 구운 빵 냄새랑 내 발 냄새가 나요. 이상하다냥.','봉투를 다시 맡으니 익숙한 냄새가 났어요.'],
    ['발도장을 맞춰 봐요','동글동글… 어? 내 발을 대 보니 꼭 맞아요!','발도장 사이에 내 이름이 숨어 있었어요.']],
   '나한테 온 첫 편지였어요! 답장은 어떻게 보낼까요?',
   [['꼬리로 하트를 꾹','꼬리 끝이 분홍색이 됐어요. 오늘은 안 씻을래요!','flower'],
    ['작은 종이배로','강 건너에서 꼬마가 손을 흔들어요. 편지가 닿았나 봐요.','wood']]],
  ['beat','wood','풍차에 작은 날개를 달아 주고 싶어요.','deco10','바람 한 숟갈',
   '풍차가 낮잠을 자는지 꿈쩍도 안 해요. 바람을 부를까요?',
   [['드림이가 날갯짓!','우와! 내 앞머리까지 꼿꼿하게 섰어요.','네 날갯짓을 따라 풍차가 힘차게 돌아요.'],
    ['뚠뚠이가 후우!','후우… 꼬르륵! 배에서 먼저 바람이 나왔어요.','배꼽바람에도 풍차가 한 바퀴 돌았어요.']],
   '돌아가는 소리가 노래 같아요. 어떤 소리를 보탤까요?',
   [['나무 막대로 딱딱','첫 연주가 끝나자 참새들이 떼로 앙코르를 외쳤어요!','wood'],
    ['조약돌로 차르륵','어라? 빗소리인 줄 알고 새싹이 고개를 내밀었어요.','stone']]],
  ['gift','fruit','오늘은 마중 나갈 힘이 잔뜩 필요해요!','goods5','보리의 첫 표 한 장',
   '회전목마 첫 손님이 부끄러워서 못 탄대요. 나도 처음엔 그랬는데…',
   [['천천히 손을 흔들어요','꼬리야, 조금만 천천히! 나도 같이 흔들리잖아!','꼬마가 내 꼬리를 따라 손을 흔들어요.'],
    ['두 자리를 붙여요','어깨를 꼭 붙이면 혼자가 아닌 걸 알겠죠?','붙어 앉은 꼬마가 내 귀에 속삭여요.']],
   '“딱 한 바퀴만 더!” 이번엔 뭐가 되어 볼까요?',
   [['하늘을 나는 기사','나는 꼬리로 구름을 가르고 꼬마는 별을 땄어요!','fruit'],
    ['숲속 우편배달부','한 바퀴 돌 때마다 작은 꽃편지가 한 통씩 쌓였어요.','flower']]],
  ['beat','stone','밤마다 빛나는 조약돌로 별자리를 이을래요.','landmark3','일곱 번째 별',
   '별이 여섯 개밖에 안 보여요. 일곱 번째 별은 어디 있지?',
   [['연못을 들여다봐요','어머, 물고기가 입에 별을 물고 있어요!','물고기가 별을 퐁 하고 뱉었어요.'],
    ['눈을 잠깐 감아요','깜빡! 네 눈 속에서 작은 별이 반짝였어요.','네 눈에 비친 별이 꼬리를 달았어요.']],
   '일곱 별을 잇자 길이 생겼어요. 어디로 이어 줄까요?',
   [['길 잃은 이들의 집','내가 처음 이 마을을 찾은 밤에도 저 별이 길을 비췄어요.','stone'],
    ['깊이 잠든 숲','나뭇잎에 내려앉은 별이 이슬이 되어 반짝여요.','water']]],
  ['gift','water','해먹 아래에 마실 물을 떠 놓을래요.','deco9','반쪽짜리 낮잠',
   '꾸벅… 혼자 자려니 해먹이 너무 넓어요. 옆에 누울래요?',
   [['날개를 이불처럼 덮어요','날개 끝에 햇살 냄새가 나요. 딱 오 분만…','눈을 뜨니 날개 위에 꽃잎이 수북해요.'],
    ['자장가를 흥얼거려요','음음… 드림아, 노래하다 먼저 잠들면 어떡해요!','새들이 네 자장가 뒷부분을 불러 줬어요.']],
   '배고픈 친구들을 위해 뭘 준비해 둘까요?',
   [['시원한 샘물','물소리에 잠이 스르르… 이번엔 친구들도 같이 잠들었어요.','water'],
    ['작은 밀 쿠키','바삭 소리에 모두 눈이 번쩍! 낮잠보다 맛있는 게 있네요.','wheat']]],
  ['tool','flower','길손에게 건넬 첫 꽃다발을 만들자.','deco4','폭신한 길잡이',
   '드림아, 내 털 한 뭉치가 바람을 타고 날아갔어! 저걸로 뭐가 될까?',
   [['길을 비추는 구름이요','구름아, 길 잃은 친구가 보이면 살짝 그늘을 만들어 줘!','네가 이름 붙인 구름이 돌아왔어.'],
    ['작은 새의 이불이요','좋아! 오늘 밤은 누군가 발끝까지 따뜻하겠다.','이불을 덮고 자던 아기 새가 찾아왔어.']],
   '저기 좀 봐! 마을을 향해 누군가 걸어오고 있어.',
   [['우물가에서 반겨요','첫 모금은 길손에게, 두 번째 모금은 너에게. 수고했어, 드림아.','water'],
    ['꽃길을 만들어 줘요','한 걸음마다 꽃이 피네. 네가 제일 먼저 심은 건 다정함이었어.','flower']]]
 ];
 function create({S,img,art,save,sheet,render:refresh,celebrate,goWork,costChips,canPay,pay,back,notify}){
   const {FOLK,RES}=HavenData;
   const old=S.friends||{};
   const valid=i=>Number.isInteger(i)&&i>=0&&i<=SHEEP;
   const records=tales.map((_,i)=>{
     const r=old.entries?.[i],picks=[];
     for(const a of [r?.path?.[0],r?.path?.[1]]){if(a!==0&&a!==1)break;picks.push(a)}
     const rec={hearts:Math.max(0,Math.min(CAP,Math.floor(r?.hearts)||0)),path:picks};
     if(r?.tune>0&&Number.isFinite(r.tune))rec.tune=r.tune;
     return rec;
   });
   // Friends remember a walk even when the player saves in another village.
   const ready=i=>valid(i)&&(i===SHEEP||records[i].path.length>0);
   const here=i=>ready(i)||(valid(i)&&S.folk[i]?.st==='home');
   const state=S.friends={with:ready(old.with)?old.with:null,entries:records};
   const name=i=>i===SHEEP?'몽실':FOLK[i].name;
   const resource=k=>RES.find(r=>r.id===k);
   const goods=k=>img(resource(k).gem,'frItem')+resource(k).name;
   const portrait=i=>i===SHEEP?img('guide0','frFace'):
     '<i aria-hidden="true" class="frFace sprite" style="--sheet:url('+art(FOLK[i].sheet)+');--row:'+FOLK[i].row+'"></i>';
   // On the map somebody else may be standing in for them (cast.js).
   const seen=i=>i!==SHEEP&&globalThis.HavenCast?.look(S,i)?.id||'';
   const walker=i=>seen(i)?HavenCast.sprite(HavenCast.look(S,i),'frFace'):portrait(i);
   const partner=()=>{
     const i=state.with;
     if(!ready(i))return null;
     return {name:name(i),art:i===SHEEP?'guide0':FOLK[i].home,face:portrait(i),boost:tales[i][0]};
   };
   const total=()=>records.reduce((n,r)=>n+r.hearts,0);
   const memoryCount=()=>records.reduce((n,r)=>n+r.path.length,0);
   const keepsake=i=>tales[i][8][records[i].path[1]]?.[2];
   const unlocked=i=>records[i].path.length===0||records[i].path.length===1&&records[i].hearts>=5;
   function addHearts(i,n){
     const r=records[i],added=Math.min(n,CAP-r.hearts);
     if(added){r.hearts+=added;notify('heart',added)}
     return added;
   }
   // Milliseconds of the tune left. A clock that was turned back does not lock it.
   const beats=tales.map(()=>0);
   function tune(i,now=Date.now()){
     const d=now-(records[i]?.tune||0);
     return d>=0&&d<TUNE?TUNE-d:0;
   }
   // One stroke heard by neighbour i: {part} of the way, a new {heart},
   // or {happy} while the tune is still playing in their head.
   function hear(i,now=Date.now()){
     if(!here(i))return null;
     if(records[i].hearts===CAP)return {best:true};
     if(tune(i,now))return {happy:true};
     if(++beats[i]<BEATS)return {part:beats[i]/BEATS};
     beats[i]=0;records[i].tune=now;addHearts(i,1);save();
     return {heart:records[i].hearts,name:name(i)};
   }
   // A preview must not award gifts, change hearts, or count a lamp bonus
   // toward the minimum amount picked on the board.
   function reward(gains,result){
     const i=state.with;
     if(!ready(i)||!result?.won&&Object.values(gains).reduce((a,b)=>a+b,0)<24)return null;
     const items={},add=(key,n)=>{items[key]=(items[key]||0)+n};
     if(tales[i][0]==='gift')add(tales[i][1],4);
     const k=keepsake(i);
     if(records[i].hearts===CAP&&k)add(k,3);
     const line=Object.entries(items).map(([id,n])=>resource(id).name+' +'+n);
     if(records[i].hearts<CAP)line.unshift('♥ +1');
     return {items,line:line.length?name(i)+' · '+line.join(' '):''};
   }
   function onRound(gains,result){
     const prize=reward(gains,result);
     if(!prize)return;
     for(const [k,v] of Object.entries(prize.items))gains[k]=(gains[k]||0)+v;
     addHearts(state.with,1);
   }
   const wish=i=>{
     const r=records[i],h=r.hearts;
     const extra=r.path[0]?'water':'flower';
     const cost={[tales[i][1]]:h<3?4:h<6?6:8};
     if(h>=3){const key=extra===tales[i][1]?'wheat':extra;cost[key]=h>=6?4:2}
     return cost;
   };
   function header(label,tab='list'){
     return '<header><button class="frBack" data-fr="'+tab+'">‹ '+(tab==='festival'?'축제':tab==='album'?'앨범':'수첩')+'</button><h2 id="sheetTitle">'+label+'</h2></header>';
   }
   const hearts=i=>'<span class="frCount">♥ '+records[i].hearts+' / '+CAP+'</span>';
   const boost=i=>tales[i][0]==='gift'?goods(tales[i][1])+' +4':boostLine[tales[i][0]];
   const gauge=i=>'<span class="frGauge" aria-label="하트 '+records[i].hearts+'개">'+
     Array.from({length:CAP},(_,j)=>'<i'+(j<records[i].hearts?' class="lit"':'')+'>♥</i>').join('')+'</span>';
   function list(album=false){
     const title=album?'추억 앨범':'단짝 수첩';
     const blurb=album?'함께 고른 이야기를 다시 펼쳐 봐요.':'이야기를 나누면 함께 산책하고 퍼즐도 도와줘요.';
     const tabs='<nav><button data-fr="list" aria-pressed="'+!album+'">친구들 ♥ '+total()+'</button>'+
       '<button data-fr="album" aria-pressed="'+album+'">추억 '+memoryCount()+' / 18</button></nav>';
     const cards=order.map(i=>{
       const r=records[i],lock=!here(i),active=!lock&&i===state.with;
       if(album)return r.path.map((a,j)=>{
         const label=tales[i][j?8:6][a][0];
         return '<button class="frPhoto frHue'+i+'" data-fr="memory" data-i="'+i+'" data-j="'+j+'">'+
           '<span>'+img(j?resource(keepsake(i)).gem:tales[i][3])+portrait(i)+'</span><b>'+name(i)+' · '+(j+1)+'화</b><small>'+label+'</small></button>';
       }).join('');
       const tag=active?'동행 중':r.hearts===CAP&&r.path.length===2?'단짝':unlocked(i)?'이야기':'';
       return '<button class="frCard frHue'+i+(active?' frActive':'')+'" data-fr="open" data-i="'+i+'"'+(lock?' disabled':'')+'>'+
         '<span>'+portrait(i)+(lock||!tag?'':'<em>'+tag+'</em>')+'</span><b>'+name(i)+'</b>'+
         (lock?'<small>'+(S.folk[i].st==='waiting'?'마을에 왔어요':FOLK[i].level+'단계부터')+'</small>':hearts(i))+'</button>';
     }).join('');
     sheet('<section class="frBook">'+header(title,'festival')+tabs+'<p class="frIntro">'+blurb+'</p>'+
       (cards?'<div class="'+(album?'frPhotos':'frRoll')+'">'+cards+'</div>':
        '<div class="frEmpty">'+img('hero')+'<b>몽실이 이야기부터 들어 볼까요?</b><button class="big green" data-fr="open" data-i="8">몽실 만나기</button></div>')+
       (!album?'<small class="frFoot">첫 이야기를 나눈 친구는 어느 마을에서든 함께 걸을 수 있어요.</small>':'')+'</section>');
   }
   function scene(i,pic){
     return '<div class="frScene frHue'+i+'"><i class="frCloud"></i>'+img('hero','frDream')+img(pic,'frProp')+portrait(i)+'<em>♥</em></div>';
   }
   function open(i,note=''){
     if(!here(i))return list();
     const r=records[i],t=tales[i],j=r.path.length,price=wish(i);
     const lacks=Object.keys(price).find(k=>(S.res[k]||0)<price[k]);
     const max=r.hearts===CAP,bff=max&&j===2,active=state.with===i;
     const story=j===2?'<button class="frLink" data-fr="album">두 편 모두 수집! 추억 앨범 ›</button>':
       '<button class="frStory" data-fr="read" data-i="'+i+'" '+(unlocked(i)?'':'disabled')+'>'+
       img(t[3])+'<span><b>'+(j?'2화':'1화')+' · '+t[4]+'</b><small>'+
       (unlocked(i)?'이야기 듣기'+(max?'':' · ♥ +1'):'♥ 5개가 되면 이어져요')+'</small></span>'+(unlocked(i)?'›':'')+'</button>';
     const gift=max?'':'<div class="frWish"><div><b>선물하기 · ♥ +'+Math.min(CAP-r.hearts,2)+'</b>'+costChips(price)+'</div>'+
       (lacks?'<button data-fr="gather" data-i="'+i+'" class="mini amber">'+resource(lacks).name+' 모으기</button>':
       '<button class="mini green" data-fr="give" data-i="'+i+'">선물 주기</button>')+'</div>';
     const walk=ready(i)?'<button data-fr="walk" data-i="'+i+'" class="big '+(active?'blue':'green')+'">'+
       (active?'동행 쉬기':!ready(state.with)?'함께 걷기':'동행 바꾸기')+'</button>':'';
     const talk=note||(bff?'오늘도 너랑 걸어서 참 좋아!':max?'우리 이야기의 뒷부분이 궁금하지 않아?':t[2]);
     sheet('<section class="frBook frPage">'+header(name(i)+(bff?' · 단짝':active?' · 동행 중':''))+
       scene(i,t[3])+'<div class="frBody"><div class="frMeter">'+gauge(i)+hearts(i)+(max||!tune(i)?'':'<span class="frTune" aria-label="북소리에 흥이 났어요">♪ '+Math.ceil(tune(i)/60000)+'분</span>')+'</div>'+
       '<p role="status" class="frSpeech">'+talk+'</p>'+story+gift+
       '<div class="frSkill"><b>동행 효과</b> '+boost(i)+
       (j===2?'<div><b>단짝 효과</b> '+goods(keepsake(i))+' +3'+(max?'':' · ♥ 8에 시작')+'</div>':'')+
       (max&&!bff&&t[0]!=='gift'?'':'<small>함께 재료 24개 이상을 모으거나 도전에 성공하면<br>'+
       (max?'재료 선물을 받아요.':t[0]==='gift'?'♥ +1과 재료 선물을 받아요.':'♥ +1을 받아요.')+'</small>')+'</div>'+
       (walk||'<small class="frFoot">첫 이야기를 마치면 함께 걸을 수 있어요.</small>')+'</div></section>');
   }
   function episode(i,j,album=false){
     if(!here(i)||(j!==0&&j!==1))return;
     const t=tales[i],r=records[i],a=r.path[j],saved=a!==undefined;
     if(!saved&&(j!==r.path.length||!unlocked(i)))return;
     const question=j?t[6][r.path[0]][2]+' '+t[7]:t[5],answers=t[j?8:6];
     let body='<p class="frSpeech">'+question+'</p>';
     if(saved){
       const choice=answers[a];
       body+='<p class="frReply">'+choice[0]+'</p><p class="frSpeech">'+choice[1]+'</p>'+
         (album?'':'<small class="frFoot">추억 앨범에 담았어요!'+(j?' · 단짝 재료 '+goods(choice[2]):'')+'</small>')+
         '<button class="big green" data-fr="open" data-i="'+i+'">'+name(i)+' 만나기</button>';
     }else{
       body+='<small class="frFoot">'+(j?'♥ 8 단짝이 되면 선택한 재료를 +3 받아요.':'드림이는 뭐라고 답할까요?')+'</small>'+
         '<div class="frChoices">'+answers.map(([label,,key],k)=>'<button data-fr="pick" data-i="'+i+'" data-j="'+j+'" data-a="'+k+'">'+label+
           (j?'<span>'+goods(key)+'</span>':' ›')+'</button>').join('')+'</div>';
     }
     sheet('<section class="frBook frPage">'+header((j+1)+'화 · '+t[4],album?'album':'list')+
       scene(i,j&&saved?resource(keepsake(i)).gem:t[3])+
       '<div class="frBody"><b class="frName">'+name(i)+'</b>'+body+'</div></section>');
   }
   function shine(){
     const el=document.querySelector('.frScene');
     if(el){const r=el.getBoundingClientRect();celebrate(r.left+r.width/2,r.top+r.height*.48,48)}
   }
   document.addEventListener('click',e=>{
     const b=e.target.closest('[data-fr]');
     if(!b||b.disabled||b.isConnected===false)return;
     const k=b.dataset.fr,i=Number(b.dataset.i),j=Number(b.dataset.j),a=Number(b.dataset.a);
     if(k==='festival')return back();
     if(k==='album'||k==='list')return list(k==='album');
     if(!here(i))return;
     const r=records[i];
     if(k==='open')return open(i);
     if(k==='read')return episode(i,r.path.length);
     if(k==='memory'&&r.path[j]!==undefined)return episode(i,j,true);
     if(k==='pick'&&r.path.length===j&&j<2&&(a===0||a===1)&&unlocked(i)){
       r.path.push(a);addHearts(i,1);notify('story',1);save();refresh();episode(i,j);shine();
     }
     if(k==='give'&&r.hearts<CAP){
       const price=wish(i);
       if(!canPay(price))return open(i);
       pay(price);const n=addHearts(i,2);
       save();refresh();open(i,'고마워! 이 마음 꼭 간직할게. ♥ +'+n);shine();
     }
     if(k==='gather'&&r.hearts<CAP){
       const price=wish(i),id=Object.keys(price).find(k=>(S.res[k]||0)<price[k]);
       if(id)goWork(id);
     }
     if(k==='walk'&&ready(i)){
       state.with=state.with===i?null:i;
       save();refresh();open(i,state.with===null?'다음 산책 때 또 불러 줘!':'드림아, 나란히 걷자! 퍼즐도 도와줄게.');
     }
   });
   // Follow Dream's trail in map coordinates. Waiting behind by a fixed
   // distance (not a time delay) keeps both friends visible after a stop.
   const calm=matchMedia('(prefers-reduced-motion:reduce)');
   let companion=null,observer=null,frame=0,sentHome=0;
   const span=(a,b)=>Math.hypot((a.x-b.x)*2,a.y-b.y);
   function place(node,p){
     node.style.left=p.x+'%';node.style.top=p.y+'%';
     node.style.zIndex=Math.round(p.y*10)+2;
   }
   // Use the same banks, open bridges and house footprints as Dream.
   const gap=5.6;
   function sheepHome(map){
     const pos=map.querySelector('.shepherd')?.dataset;
     if(pos?.x&&pos.y)return {x:+pos.x,y:+pos.y};
     return globalThis.TownPlan?.at?.(46.1,61)??{x:46.1,y:61}
   }
   function beside(p){
     // A companion invited from a bridge, doorstep or bend starts beside
     // Dream, on the same continuous piece of walkable ground.
     for(const d of [gap,gap*.6])for(const angle of [4,0,3,1,5,7,2,6]){
       const dx=Math.cos(angle*Math.PI/4)*d/2,dy=Math.sin(angle*Math.PI/4)*d;
       let i=1;
       while(i<=8&&HavenHero.walkable(p.x+dx*i/8,p.y+dy*i/8,S.level))i++;
       if(i===9)return {x:p.x+dx,y:p.y+dy}
     }
     return p;
   }
   function travel(node,a,b,done){
     const path=HavenHero.route(a,b,S.level);
     const len=[0];
     for(let j=1;j<path.length;j++)len.push(len[j-1]+span(path[j-1],path[j]));
     const total=len.at(-1);
     place(node,b);
     if(!total||!node.animate||calm.matches)return done();
     const tween=node.animate(path.map((p,j)=>({left:p.x+'%',top:p.y+'%',zIndex:Math.round(p.y*10)+2,offset:len[j]/total})),
       {duration:Math.min(2600,Math.max(120,total*15)),easing:'linear'});
     tween.onfinish=done;
   }
   function detach(map){
     observer?.disconnect();observer=null;
     if(!companion)return;
     const node=companion;
     companion=null;
     if(+node.dataset.pal!==SHEEP){node.remove();return}
     // The player can change partners while the sheep is still on its way.
     const p={x:parseFloat(node.style.left),y:parseFloat(node.style.top)};
     const animations=node.getAnimations?.()||[];
     if(animations.length&&map.clientWidth&&map.clientHeight){
       const style=getComputedStyle(node);
       p.x=100*parseFloat(style.left)/map.clientWidth;
       p.y=100*parseFloat(style.top)/map.clientHeight
     }
     const n=++sentHome;
     node.disabled=true;node.classList.add('frReturn');
     animations.forEach(a=>a.cancel());
     travel(node,p,sheepHome(map),()=>{
       node.remove();
       if(n===sentHome)map.classList.remove('frSheepAway');
     });
   }
   function attach(map,hero,i){
     const sheep=i===SHEEP;
     const node=document.createElement('button');
     node.className='frPal';node.dataset.pal=i;
     node.setAttribute('aria-label',name(i)+(sheep?'과 이야기':' 만나기'));
     if(sheep){
       ++sentHome;map.querySelector('.frReturn')?.remove();
       map.classList.add('frSheepAway');node.dataset.act='shep';
     }else{node.dataset.fr='open';node.dataset.i=i}
     node.innerHTML=(sheep?img('npc0','frFace'):walker(i))+'<b>♥</b>';
     node.dataset.look=seen(i);
     map.append(node);companion=node;
     const position=()=>({x:hero.at?.x??parseFloat(hero.style.left),y:hero.at?.y??parseFloat(hero.style.top)});
     const now=position(),initial=beside(now);
     const path=[initial,now];
     let d=span(initial,now),previous=initial,approaching=sheep;
     // A moving target may have rounded a corner during the first leg.
     // Rejoin it at the current tail of the trail without snapping forward.
     function approach(start){
       if(companion!==node)return;
       const finish=previous;
       if(span(start,finish)<.25){approaching=false;place(node,finish);return}
       travel(node,start,finish,()=>approach(finish))
     }
     function step(){
       if(companion!==node)return;
       const pos=position(),delta=span(path.at(-1),pos);
       if(delta<.06)return;
       if(delta>4){
         const route=HavenHero.route(path.at(-1),pos,S.level);
         for(const p of route.slice(1,-1)){d+=span(path.at(-1),p);path.push(p)}
       }
       d+=span(path.at(-1),pos);path.push(pos);
       while(path.length>2&&d-span(path[0],path[1])>=gap){d-=span(path[0],path[1]);path.shift()}
       const a=path[0],b=path[1];
       const k=Math.max(0,Math.min(1,(d-gap)/(span(a,b)||1)));
       const pt={x:a.x+k*(b.x-a.x),y:a.y+k*(b.y-a.y)};
       if(Math.abs(pt.x-previous.x)>.01)node.style.setProperty('--frDirection',pt.x<previous.x?-1:1);
       previous=pt;if(!approaching)place(node,pt);
     }
     observer=new MutationObserver(step);
     observer.observe(hero,{attributes:true,attributeFilter:['style']});
     if(sheep)approach(sheepHome(map));
     else place(node,initial);
   }
   function beforeTravel(){
     // Cancel both joining and returning animations before replacing the map.
     ++sentHome;
     observer?.disconnect();observer=null;
     if(frame){cancelAnimationFrame(frame);frame=0}
     companion=null;
     const map=document.getElementById('map');
     if(!map)return;
     for(const node of map.querySelectorAll('.frPal')){
       for(const a of node.getAnimations?.()||[]){a.onfinish=null;a.cancel()}
       node.remove()
     }
     map.classList.remove('frSheepAway');
     map.querySelectorAll('.walker.frAway').forEach(el=>el.classList.remove('frAway'));globalThis.HavenSight?.errand();
   }
   function render(){
     const map=document.getElementById('map'),hero=document.getElementById('hero');
     if(!map)return;
     const i=ready(state.with)?state.with:null;
     if(companion&&+companion.dataset.pal!==i)detach(map);
     map.querySelectorAll('.walker').forEach(w=>w.classList.toggle('frAway',+w.dataset.i===i));globalThis.HavenSight?.errand();
     // A travelling friend may also be next in line for a house here.
     // Leave their request on the board without showing a second copy.
     const guest=map.querySelector('.traveller');
     if(guest)guest.classList.toggle('frInvite',+guest.dataset.i===i);
     if(i===null)return;
     if(!hero){
       if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(document.getElementById('hero'))render()});
       return;
     }
     if(!companion)attach(map,hero,i);
     else if(i!==SHEEP&&companion.dataset.look!==seen(i)){
       companion.querySelector('.frFace').outerHTML=walker(i);companion.dataset.look=seen(i);
     }
     companion.classList.toggle('frBest',records[i].hearts===CAP&&!!keepsake(i));
   }
   return {open,warm:(i,n)=>{const added=addHearts(i,n);if(added)save();return added},render,beforeTravel,partner,total,reward,onRound,hear,tune};
 }
 globalThis.HavenFriends=Object.freeze({create});
})();
