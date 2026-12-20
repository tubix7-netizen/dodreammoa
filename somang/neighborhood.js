// One landscape for walking, story encounters, restoration and shopping.
(() => {
 'use strict';
 const lots=[[-14,31],[-14,56],[114,56],[114,31],[-34,31],[-34,56],[134,31],[134,56],[-14,81],[114,81],[-34,81],[134,81]];
 const hosts=[[57,37],[41,37],[62,67],[35,67],[58,36],[25,36],[74,66],[42,36],[75,36],[35,66],[57,36],[65,66]];
 const search=['황동 방울','소라','밀 이삭','산길 초롱'];
 const clues=[[39,36],[78,66],[-12,40]];
 const stamps=[[-24,71],[85,11],[124,48]];
 const lessons={
   first:['드림이와 첫 산책','느낌표가 뜬 친구를 톡 눌러 봐요. 드림이가 쫑쫑 걸어가서 이야기를 들어요.'],
   walk:['내가 직접 움직여요','잔디를 톡 누르거나 왼쪽 스틱을 밀어 보세요. 화면을 끌면 다리 건너까지 보여요.'],
   camera:['마을을 한눈에','한 손가락으로 끌어 둘러보고 두 손가락으로 벌려 보세요. 네 모서리 버튼을 다시 누르면 가까이 보여요.'],
   hunt:['반짝이는 단서를 찾아요','반짝이는 물건을 눌러요. 드림이가 그곳에 닿으면 주워요. 안 보이면 아래 찾기 버튼을 눌러요.'],
   friend:['친구의 주문','하트가 뜬 손님을 찾아가요. 아래 주문 퍼즐을 누르면 드림이가 손님을 직접 찾아가요.'],
   catalog:['꾸미기 가게','옆으로 밀어 구경해요. 마음에 드는 장식을 누르고 빈자리를 고르면 돼요. 벤치를 놓으면 친구가 앉아서 쉬어요.'],
   shopList:['가게 열기','퍼즐을 깨서 가게를 열고 코인으로 지어요. 가게를 누르면 놓을 자리를 고를 수 있어요.'],
   move:['이사하기','빈 곳은 +, 바꿀 수 있는 자리는 ⇄로 표시돼요. 자리를 고른 뒤 아래에서 확정해요. 이사는 무료예요.'],
   place:['어디가 좋을까요?','초록색 +를 눌러 미리 봐요. 다른 자리를 눌러 바꿔도 괜찮아요. 아직 코인은 쓰지 않았어요.'],
   confirm:['여기에 놓을까요?','아래 초록 버튼을 누르면 배치돼요. 마을에서 다시 누르면 언제든 옮길 수 있어요.'],
   income:['수입을 받았어요!','쌓인 코인을 한 번에 받았어요. 가게를 누르면 더 크게 키울 수 있고 위쪽 코인을 누르면 수입 내역을 볼 수 있어요.'],
   unlock:['두 번째 가게를 열어 봐요','방긋 꽃집이 열렸어요! 아래 꾸미기에서 가게를 고르고, 꽃집을 눌러 자리를 정해 주세요.'],
   stamp:['숨은 우표','다리 양옆과 마을 곳곳에 우표가 숨어 있어요. 이 마을의 세 장을 모두 모으면 망치를 받아요.']
 };
 function run({trip,state,save,world,life,guide,cam,screen,dock,panel,btn,ok,img,coin,cash,spot,modal,dismiss,home,frameTalk,tip,quiet,celebrate,sound,signal}){
   const {current,chapter,region,regions,task,dArt}=trip;
   const d=state.area,friend=trip.names[d],active=()=>region()===d;
   const marks=(state.stamps??={})[d]??=[];
   const coach=screen.querySelector('#teachTown'),stick=screen.querySelector('#joybase');
   const $=q=>screen.querySelector(q);
   const keyed=id=>'town_'+id;
   const needs=id=>!state.firstWalk&&!state.firstShop&&!state.lessons.off&&!state.lessons[keyed(id)];
   function acted(id){
     if(!needs(id))return;
     state.lessons[keyed(id)]=true;save();
   }
   function clear(){
     coach.hidden=true;coach.replaceChildren();
     for(const el of screen.querySelectorAll('.tutorialTarget'))el.classList.remove('tutorialTarget');
   }
   function inline(id,text){
     if(!needs(id))return '';
     acted(id);
     return '<div class="instruction">'+img('dream')+'<span>'+text+'</span></div>';
   }
   function lesson(id){
     clear();
     if(!needs(id)||!panel.hidden)return;
     const [title,text]=lessons[id];
     const mark={first:'.hostFriend',hunt:'.shiny',friend:'[data-park=order]',unlock:'[data-park=catalog]',confirm:'[data-park=confirm]',walk:'#joybase',camera:'#parkFit'}[id];
     if(mark)$(mark)?.classList.add('tutorialTarget');
     coach.dataset.step=id;
     coach.innerHTML=img('dream')+'<div><b>'+title+'</b><p>'+text+'</p></div>'+btn('learnClose','×','closeCoach','','이 안내 닫기');
     coach.hidden=false;
     if(!['first','hunt','walk','friend','unlock'].includes(id))acted(id);
   }
   function walked(){
     if(!coach.hidden||needs('walk')){
       if(!coach.hidden&&coach.dataset.step==='walk')acted('walk');
       clear();
     }
   }
   function quest(){
     state.quiz=[];state.phase='quest';save();home();talk();
   }
   function mission(){
     const k=current(),s=state.phase,n=chapter();
     if(state.firstWalk){
       const [title,line,action]={
         opening:['우체부 드림이의 첫 배달','밤마다 산길을 밝혀 주느라 잔치에 못 온 친구가 있어. 그 친구에게 줄 초대장이 바람에 날아갔어!','몽실이 만나기'],
         hunt:['딸랑, 딸랑!','이 소리 들려? 반짝이는 방울을 눌러 봐.','방울 주우러 가기'],
         quest:['솔이의 흔적','방울 옆에 하얀 털이 있어! 몽실이에게 보여 주자.','몽실이에게 가기'],
         ready:['길을 찾았어!','퍼즐로 얻은 별로 이정표를 다시 세우자.','이정표 세우러 가기'],
         result:['개울가의 발자국','몽실이가 발자국을 발견했대!','몽실이 이야기 듣기']
       }[s];
       return '<section class="oneStep"><div>'+img('dream')+'<p><b>'+title+'</b>'+line+'</p></div>'+ok('meet',action)+'</section>';
     }
     if(state.firstShop)return '<section class="oneStep"><div>'+img('goods0')+'<p><b>딸기 빵집의 첫 손님</b><span id="shopHint">모찌가 빵을 사러 왔어! 가게에서 어떻게 주문하는지 같이 볼까?</span></p></div><button class="action grass" data-park="take" id="takeCoins" disabled>모찌가 오는 중…</button></section>';
     const what=!active()?regions[region()]+' 돌아가기':s==='hunt'?search[d]+' 찾기 '+state.quiz.length+'/'+(d?3:1)
       :s==='quest'?(state.round?'퍼즐 이어하기':task(k).name):s==='ready'?task(k).action+' · 별 1개':s==='travel'?regions[d+1]+' 가기'
       :s==='final'?'잔치 다시 보기':s==='opening'?friend+' 만나기':friend+'의 이야기';
     return btn('meet',img('guide'+region())+'<small>'+(n+1)+'장</small><span>'+what+'</span>','mission');
   }
   function mark(op,index,cl,x,y,w,label,body,z){
     return '<button class="neigh '+cl+'" style="'+spot(x,y,w,z)+'" data-park="'+op+'" data-pick="'+index+'" aria-label="'+label+'">'+body+'</button>';
   }
   function locate(k){return lots[state.built[k]?.slot??k%12]}
   function nextLot(){
     const own=Object.keys(state.built).map(Number).filter(k=>Math.floor(k/12)===d);
     const used=new Set(own.map(k=>state.built[k].slot??k%12));
     return !used.has(state.done%12)?state.done%12:lots.findIndex((_,j)=>!used.has(j));
   }
   let hue=0,timer=0;
   const building=(k,color)=>{
     const n=k>>2,choice=state.choices?.[n];
     const medal=k%4===3&&k<state.done&&[0,1].includes(choice)?'<i class="letterSeal seal'+choice+'">'+img('boon'+n)+'</i>':'';
     return '<span class="homeArt tint'+color+'">'+img(dArt(k))+medal+'</span>';
   };
   function draw(){
     for(const el of world.querySelectorAll('.neigh:not(.hostFriend)'))el.remove();
     const s=state.phase,k=current();
     const restored=active()&&['result','reply','ending','award'].includes(s)&&state.built[state.done-1];
     const [u,v]=restored?locate(state.done-1):hosts[active()?k%12:0];
     const x=restored?u+(u<0?-4:4):u,y=restored?v+4:v;
     guide[0]=x;guide[1]=y;
     const flag=active()?(s==='hunt'?'?':'!'):'♥';
     let html='';
     if(!$('.hostFriend')){
       html=mark('host',d,'hostFriend'+(x<0?' fromWest':''),x,y,11.5,friend+'에게 가기',
         img('guide'+d)+'<i class="stepping" style="--row:'+d*100/3+'%"></i><b class="askFlag">'+flag+'</b><span>'+friend+'</span>',204);
     }else $('.hostFriend .askFlag').textContent=flag;
     if(active()&&s==='hunt'){
       clues.slice(0,d?3:1).forEach(([u,v],i)=>{
         if(!state.quiz.includes(i))html+=mark('clue',i,'shiny',u,v,8,search[d]+' 줍기',img(trip.supplies[chapter()]),214);
       });
     }
     for(let j=0;j<12;j++){
       const i=d*12+j,house=state.built[i];
       if(!house)continue;
       const [u,v]=locate(i);
       html+=mark('memory',i,'restored',u,v,17,task(i).name,building(i,house.color),v*2);
     }
     html+=mark('mail',d,'runPost',17,69,8,'우편함에서 미니게임 하기',img('postbox'),139);
     stamps.forEach(([u,v],j)=>{
       if(!marks.includes(j))html+=mark('stamp',j,'myStamp',u,v,5,'숨은 우표 '+(j+1),img('tile1'),190);
     });
     world.insertAdjacentHTML('beforeend',html);
     life.guideTo?.($('.hostFriend'),x,y);
   }
   function render(){
     draw();clear();
     if(!active()||state.firstShop)return;
     if(state.firstWalk){
       if(state.phase!=='hunt')$('.hostFriend')?.classList.add('tutorialTarget');
       return;
     }
     if(state.phase==='hunt'){
       const pt=clues.find((_,i)=>!state.quiz.includes(i));
       if(pt)cam.near(pt);
       lesson('hunt');
     }else if(needs('first')){cam.near(guide);lesson('first')}
     else if(state.town.wins&&!state.town.shops.some(s=>s?.id===1)&&needs('unlock'))lesson('unlock');
     else if(needs('walk')&&state.done>=2)lesson('walk');
     else if(needs('friend')&&state.done>=3)lesson('friend');
   }
   function approach(point,cb,offset=0){
     home();clear();
     const [x,y]=point;
     if($('.parkStage.zoomedOut'))cam.focus(life.position());
     life.visit(x-offset,y+.4,()=>{
       if(signal.aborted||!panel.hidden)return;
       cam.near([x-offset/2,y]);
       sound('chirp');cb();
     },offset>=0?1:-1);
   }
   function meet(){
     if(!active()){trip.depart(region());Plaza.meet();return}
     if(state.phase==='hunt'){
       pick(clues.findIndex((_,i)=>!state.quiz.includes(i)));return;
     }
     acted('first');approach(guide,talk,guide[0]<0?-9:9);
   }
   function pick(i){
     if(!active()||state.phase!=='hunt'||!clues[i]||state.quiz.includes(i))return;
     acted('hunt');
     approach(clues[i],()=>{
       sparkle(clues[i],68);state.quiz.push(i);sound('mail');save();
       if(state.quiz.length===(d?3:1)){
         state.phase='quest';state.quiz=[];save();home();meet();
       }else{
         home();tip(search[d]+' '+state.quiz.length+' / 3');
       }
     });
   }
   function sparkle([x,y],r){
     const box=world.getBoundingClientRect();
     celebrate(box.x+box.width*x/100,box.y+box.width*y/100,r);
   }
   function chat(title,body,buttons,face=img('guide'+d)){
     const at=body.indexOf('<div class="instruction">');
     const speech=at<0?body:body.slice(0,at);
     modal(title,'<div class="friendLine"><div>'+face+'</div><section>'+speech+'</section></div>'+(at<0?'':body.slice(at)),buttons);
     frameTalk(life.position());
   }
   function talk(){
     const phase=state.phase,n=chapter(),k=current(),s=story[n],m=task(k);
     const reply=(text)=>'<strong class="dreamReply">드림　'+text+'</strong>';
     if(!active()){
       chat(friend,['두리랑 솔이가 네 걸음걸이를 흉내 내더라. 폴짝폴짝!','돛을 펼치니까 네 초록 스카프처럼 펄럭이더라.','발자국이 찍힌 빵이야. 드림이 모양 틀로 구웠어!','밤에 반짝이는 불빛은 우리 친구들 집이야.'][d],ok('cancelPanel','더 둘러보기')+ok('diary','여행 일지','','blue'));return;
     }
     if(state.firstWalk&&phase==='opening'){
       chat('몽실', '드림아! 내 동생 두리랑 솔이가 네 초대장을 쫓아갔어. 딸랑! 방금 솔이의 방울 소리 들었어?',ok('intro','응, 같이 찾자!'));
     }else if(state.firstWalk&&phase==='quest'){
       chat('몽실', '솔이 방울이 맞아! 저기 이정표 앞을 좀 봐. 나뭇가지랑 잎을 치우면 발자국이 보일지도 몰라.',ok('startStory',state.round?'퍼즐 이어하기':'퍼즐로 길 치우기'));
     }else if(state.firstWalk&&phase==='ready'){
       modal('발자국을 찾았어!', '<div class="firstSign">'+building(0,0)+'</div><p>별 하나와 '+(state.lastPrize?.coins||90)+'코인을 받았어! 별로 이정표를 다시 세우자.</p>',ok('build',img('tile1')+' 이정표 세우기'));
       frameTalk(life.position());
     }else if(state.firstWalk&&phase==='result'){
       chat('몽실','두리랑 솔이가 개울 쪽으로 갔어! 빵집에 온 모찌가 뭔가 봤을지도 몰라. 물어보러 가자!',ok('bakery','빵집으로 가기'));
     }else if(phase==='opening'){
       const go=[search[d]+' 찾기','엽서 맞추기','신호 따라 하기'][n%3];
       chat(friend+' · '+(n+1)+'장',s.opening+inline('opening','친구의 부탁을 들어 볼까요? 아래 초록 버튼을 누르면 첫 단서를 찾아 나서요.'),ok('intro',go));
     }else if(phase==='quest'){
       chat(friend+' · '+(k%4+1)+'/4',m.ask+reply(m.reply)+inline('quest','퍼즐을 풀면 별과 코인을 받아요. 별은 마을 복구에, 코인은 내 가게와 장식에 써요.'),ok('startStory',state.round?'퍼즐 이어하기':m.verb+' · 퍼즐'));
     }else if(phase==='ready'){
       const prize=state.lastPrize||{},pos=lots[nextLot()];
       for(const el of world.querySelectorAll('.blueprint'))el.remove();
       world.insertAdjacentHTML('beforeend',mark('meet',0,'blueprint',...pos,17,m.name+' 미리보기',building(k,hue),170));
       const colors=['기본','풀빛','노을빛'].map((name,i)=>btn('variant',building(k,i),'chooseTint'+(i===hue?' picked':' '),i,name)).join('');
       modal(m.name,'<b class="storyPay">'+m.success+' '+img('tile1')+' +1 '+cash(prize.coins||90)+'</b>'+
         (prize.peak?'<div class="comboWin">'+img('fire')+prize.peak+'콤보 · '+(prize.bonus?'남은 이동 보너스 '+prize.bonus+'코인 포함':'잔치 불꽃을 모았어요!')+'</div>':'')+
         '<div class="pickTints">'+colors+'</div>'+
         (needs('build')?'<div class="instruction">'+img('dream')+'<span>세 가지 색 중 하나를 골라요. 별 하나로 다리 건너에 세울게요. 나중에 자리를 옮겨도 돼요.</span></div>':''),
         ok('build',img('tile1')+' 1 · '+m.action));
       frameTalk(life.position());
     }else if(phase==='result'){
       if(state.done===3){
         chat(friend,m.result+'<div class="pairLine"><div class="pairIcon"><span class="littleLamb"><i></i></span><span class="littleLamb lamb1"><i></i></span></div>이제 메뉴에서 아기 양들과 산책할 수 있어요.</div>',ok('next','다음 부탁'));
       }else if(state.done%4===2){
         const choices=globalThis.replies[n].map(([line],i)=>ok('reply',line,i,i?'blue':'grass')).join('');
         chat(friend,m.result+reply('뭐라고 대답할까?')+inline('reply','마음에 드는 대답을 골라요. 나눈 이야기는 화면 위 마을 이름을 눌러 여행 일지에서 다시 볼 수 있어요.'),choices);
       }else if(state.done===1&&!state.town.shops.some(shop=>shop?.id===1)){
         chat(friend,m.result+inline('flowers','첫 퍼즐로 방긋 꽃집이 열렸어요! 받은 90코인으로 꽃집을 지을 수 있어요. 아래 부탁 버튼을 누르면 언제든 몽실이를 다시 만나요.'),ok('flowers','꽃집 보러 가기','','blue')+ok('next','다음 부탁'));
       }else chat(friend,m.result,ok('next',state.done%4?'다음 부탁':'함께 편지 쓰기'));
     }else if(phase==='reply'){
       const [line,answer]=globalThis.replies[n][state.choices[n]];
       chat(friend,reply(line)+answer,ok('next','다음 부탁'));
     }else if(phase==='ending'){
       chat(friend,s.ending+inline('letter','한 장에서 네 가지 일을 마치면 복 하나를 편지에 담아요. 모은 편지는 복 도감에서 다시 읽어요.'),ok('next',img('p1')+' 편지에 약속 담기'));
     }else if(phase==='award')trip.prize();
     else if(phase==='travel'){
       chat(regions[d]+' 복구 완료!', ['찢긴 초대장의 나머지 조각을 찾으러 나루에게 가자!','밤눈의 빵을 구운 토리에게 진짜 이름을 물어보자!','흰돌과 초대장을 품에 안고 루미를 만나러 가자!'][d]+inline('travel','새 마을에서도 가게와 장식을 그대로 쓸 수 있어요. 지도에서 이전 마을로 다시 갈 수 있어요.'),ok('cancelPanel','더 걷기','','blue')+ok('depart',regions[d+1]+' 가기'));
     }else if(phase==='final'){
       chat('올해는 나란히','해마다 비어 있던 별무늬 의자에 드림이와 루미가 함께 앉았어요.',ok('movie','마지막 장면','','blue')+ok('replay','퍼즐 다시 하기'),img('delight'));
     }
   }
   function resume(){
     if(active()&&state.phase==='result'&&Math.hypot(life.position()[0]-guide[0],life.position()[1]-guide[1])>15){
       meet();return;
     }
     if(active()&&['ready','result','reply','ending','award','travel'].includes(state.phase))talk();
   }
   function build(){
     if(!active()||state.phase!=='ready'||state.stars!==1||state.done>=48)return;
     const k=state.done,slot=nextLot(),pos=lots[slot];
     state.built[k]={color:hue,slot};state.done++;state.phase='result';state.stars=0;
     delete state.lastPrize;hue=0;acted('build');save();home();clear();
     sound('build');
     const [u,v]=pos;
     const el=$('.restored[data-pick="'+k+'"]');
     life.visit(u+(u<0?6:-6),v+4,()=>{
       if(signal.aborted||!panel.hidden)return;
       if(el&&!quiet())el.animate([{scale:.1},{scale:1.17,offset:.6},{scale:1}],{duration:550,easing:'ease-out'});
       if(cam.glide)cam.glide([u,v]);else cam.near([u,v]);
       sound('chirp');sparkle([u,v-6],110);life.celebrate(u+(u<0?6:-6),v+4);
       timer=setTimeout(()=>{
         if(!signal.aborted&&panel.hidden&&state.phase==='result'&&screen.dataset.mode==='home'&&Math.abs(life.position()[0]-u)<10)talk();
       },quiet()?0:580);
     });
   }
   function memory(i){
     const obj=state.built[i];
     const colors=['기본','풀빛','노을빛'].map((name,j)=>btn('recolor',building(i,j),'chooseTint'+(j===obj.color?' picked':''),j,name)).join('');
     modal(task(i).name,'<p>'+task(i).result+'</p><div data-memory="'+i+'" class="pickTints">'+colors+'</div>'+
       inline('mem','색을 누르면 바로 바뀌어요. 옮기기를 눌러 다리 건너의 빈자리나 다른 건물과 자리를 바꿔요.'),
       ok('relocate','옮기기',i,'blue')+ok('cancelPanel','완료'));
   }
   function relocate(i){
     const tiles=lots.map((_,j)=>{
       const pair=Object.entries(state.built).find(([k,obj])=>Math.floor(+k/12)===d&&obj.slot===j);
       return btn('swap',pair?building(+pair[0],pair[1].color):'+','swapSpot'+(pair&&+pair[0]===i?' here':''),j,(j+1)+'번 자리');
     });
     const row=[0,1,2].map(x=>lots.map(([u,v],j)=>[u,v,j]).filter(a=>a[1]===31+25*x).sort((a,b)=>a[0]-b[0]).map(a=>tiles[a[2]]).join('')).join('');
     modal('옮길 자리를 골라요','<p>왼쪽 두 칸은 왼쪽 강변, 오른쪽은 오른쪽 강변이에요. 건물을 누르면 서로 바꿔요.</p><div class="swapGrid" data-memory="'+i+'">'+row+'</div>',ok('cancelPanel','취소','','blue'));
   }

   function click(a,i){
     clearTimeout(timer);
     if(a!=='learnClose'&&!coach.hidden&&coach.dataset.step==='unlock'&&['catalog','buildSpot'].includes(a))acted('unlock');
     switch(a){
       case 'free':
         state.firstWalk=state.firstShop=false;acted('first');acted('hunt');acted('unlock');save();home();
         return true;
       case 'bakery':
         state.firstWalk=false;state.firstShop=true;state.phase='quest';
         state.lessons.town_first=state.lessons.town_hunt=state.lessons.town_unlock=true;
         save();home();life.visit(42,66,()=>cam.glide([53,60]),1);return true;
       case 'learnClose':{
         const id=coach.dataset.step;acted(id);clear();
         if(id==='first')lesson('walk');
         return true;
       }
       case 'map':case 'diary':case 'book':life.cancel();dismiss();trip[a]();return true;
       case 'host':
         if(active()&&state.phase==='hunt'){
           tip(search[d]+' 찾기 · 아래 버튼으로 찾아갈 수 있어요.');pick(clues.findIndex((_,j)=>!state.quiz.includes(j)));return true;
         }
         if(!active())approach(guide,talk,9);else meet();
         return true;
       case 'meet':meet();return true;
       case 'clue':pick(i);return true;
       case 'mail':approach([17,69],()=>trip.playMail(d),-6);return true;
       case 'stamp':
         approach(stamps[i],()=>{
           if(marks.includes(i))return;
           marks.push(i);
           if(marks.length===3){
             if(state.round?.left>0)state.round.stock[0]++;else state.extraHammers=(state.extraHammers||0)+1;
           }
           save();draw();sparkle(stamps[i],77);sound('win');
           tip(marks.length===3?'우표 세 장 완성! 망치 +1':'우표를 찾았어요! '+marks.length+' / 3');lesson('stamp');
         });return true;
       case 'intro':
         dismiss();
         if(chapter()%3){trip.mini();return true}
         state.phase='hunt';state.quiz=[];save();home();return true;
       case 'flowers':
         state.phase='quest';acted('unlock');save();home();cam.focus([50,50]);return false;
       case 'startStory':trip.begin();return true;
       case 'variant':hue=i;talk();return true;
       case 'build':build();return true;
       case 'reply':state.choices[chapter()]=i;state.phase='reply';save();talk();return true;
       case 'next':
         if(state.phase==='ending'){
           state.phase='award';save();home();trip.prize();return true;
         }
         if(state.phase==='result'&&!(state.done%4)){state.phase='ending';save();talk();return true}
         state.phase='quest';save();home();meet();return true;
       case 'depart':if(state.phase==='travel'&&d<3){state.phase='opening';trip.depart(d+1)}return true;
       case 'movie':dismiss();trip.finishMovie();return true;
       case 'replay':dismiss();trip.chooseReplay();return true;
       case 'memory':approach(locate(i),()=>memory(i),locate(i)[0]<0?-6:6);return true;
       case 'recolor':{
         const k=Number($('[data-memory]').dataset.memory);
         state.built[k].color=i;save();draw();memory(k);return true;
       }
       case 'relocate':relocate(i);return true;
       case 'swap':{
         const k=Number($('[data-memory]').dataset.memory),obj=state.built[k];
         const target=Object.entries(state.built).find(([j,v])=>Math.floor(+j/12)===d&&v.slot===i);
         if(target)target[1].slot=obj.slot;
         obj.slot=i;save();home();cam.focus(lots[i]);sparkle(lots[i],80);return true;
       }
       default:return false;
     }
   }
   const pressed=new Set(),opts={signal};
   let raf,dx=0,dy=0,then=0,pointer=null;
   const allowed=()=>!state.firstWalk&&!state.firstShop&&!document.querySelector('dialog[open]')&&panel.hidden&&screen.dataset.mode==='home';
   function step(now){
     raf=0;
     if(signal.aborted||!allowed()){reset();return}
     let x=dx+Number(pressed.has('arrowright')||pressed.has('d'))-Number(pressed.has('arrowleft')||pressed.has('a'));
     let y=dy+Number(pressed.has('arrowdown')||pressed.has('s'))-Number(pressed.has('arrowup')||pressed.has('w'));
     const len=Math.max(1,Math.hypot(x,y));
     if(x||y){
       const distance=25*Math.min(.06,then?(now-then)/1000:.02);
       life.walkBy(x*distance/len,y*distance/len);
     }
     then=now;
     if(pointer!=null||pressed.size)raf=requestAnimationFrame(step);else then=0;
   }
   function reset(){
     pressed.clear();pointer=null;dx=dy=then=0;
     stick.firstChild.style.transform='';cancelAnimationFrame(raf);raf=0;
   }
   function steer(e){
     if(e.pointerId!==pointer)return;
     const r=stick.getBoundingClientRect(),range=r.width*.34;
     const a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2;
     const len=Math.max(Math.hypot(a,b),range);
     dx=a/len;dy=b/len;
     stick.firstChild.style.transform='translate('+dx*range+'px,'+dy*range+'px)';
     if(!raf)raf=requestAnimationFrame(step);
   }
   stick.addEventListener('pointerdown',e=>{
     if(!allowed())return;
     pointer=e.pointerId;stick.setPointerCapture(pointer);walked();steer(e);
   },opts);
   stick.addEventListener('pointermove',steer,opts);
   for(const key of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(key,e=>{if(e.pointerId===pointer)reset()},opts);
   window.addEventListener('blur',reset,opts);
   document.addEventListener('keydown',e=>{
     if(e.ctrlKey||e.altKey||e.metaKey||!allowed())return;
     const k=e.key.toLowerCase();
     if(k==='e'){if(!e.repeat)meet();return}
     if(!['arrowup','arrowdown','arrowright','arrowleft','w','s','d','a'].includes(k))return;
     e.preventDefault();pressed.add(k);walked();if(!raf)raf=requestAnimationFrame(step);
   },opts);
   document.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()),opts);
   return {meet,quest,resume,home:render,mission,clear,walked,inline,lesson,acted,click,stop(){reset();clearTimeout(timer)}};
 }
 globalThis.Neighborhood={run};
})();
