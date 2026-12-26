// 첫 걸음 · Dream takes a new player by the hand. One thing at a time, right
// where it is: a light on the button or the pieces, one line of words and a
// hand that shows the motion. Every hint comes once in a save, may be skipped,
// and can be brought back from the settings.
globalThis.FirstSteps=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),N=7;
 const shown=el=>!!el&&!el.hidden&&el.getClientRects().length>0;
 // In the village each button is explained when it first stands there.
 const VILLAGE=[
   ['stick','#stick','왼쪽 스틱을 밀어서\n걸어 봐요!','swipe'],
   ['post','#postGo','여기를 누르면 편지가 열려요.\n퍼즐을 풀면 이야기가 이어져요!','tap'],
   ['act','#actBtn','건물이나 이웃 곁에 가면 켜져요.\n들어가거나 이야기할 때 눌러요!','tap'],
   ['drum','#drumBtn','드림이가 북을 둥둥!\n이웃들이 듣고 좋아해요.','tap'],
   ['res','#resBar','퍼즐에서 모은 재료예요.\n집을 지을 때 써요.'],
   ['goal','#goal','다음에 할 일이 여기에 나와요.\n따라 하면 마을이 자라요!'],
   ['play','#playGo','놀이터예요!\n미니게임을 하러 가 볼까요?','tap'],
   ['green','#greenChip','마을이 얼마나 푸르러졌는지 알려 줘요.\n누르면 마을 장부가 열려요.','tap'],
   ['bag','#satchelGo','가방이에요.\n가게와 이웃을 여기서 살펴봐요.','tap'],
   ['reap','#harvestAll','가게와 집에서 모인 것을\n한 번에 거둬요!','tap'],
   ['cast','#castGo','다른 친구로 바꿔서\n걸을 수도 있어요!','tap']
 ];
 // How each playground game is played: three pictures, a few words each.
 const GAMES={
   snow:[['dream-chop','나무를 톡 누르거나 밀어 걸어요','나무 곁에 서면 저절로 베어요','tap'],['log','왼쪽 위 모닥불을 톡 눌러요','불로 돌아가 장작을 넣어요'],['dream-cold','추워지면 불 곁으로!','따뜻해지면 다시 나가요']],
   road:[['g-pal1','갈 곳을 톡 누르거나 좌우로 밀어요','공격은 저절로 나가요','swipe'],['g-box-luck','선물 상자를 맞혀요','새로운 공격이 나올 수 있어요'],['shield','성문을 끝까지 지켜요','심술이가 닿으면 성문이 약해져요']],
   tower:[['dream-smash','나보다 작은 숫자를 눌러요','이기면 그만큼 더 세져요','tap'],['star','별은 내 숫자를 곱해 줘요','커진 다음에 밟으면 더 좋아요'],['g-king','마지막은 마왕이에요','순서를 잘 골라 더 커져서 만나요']],
   fair:[['dream-cook','할 곳을 톡 누르거나 밀어 걸어요','조리대 앞에선 둥근 단추를 눌러요','swipe'],['i-knifeq','썰고, 익히고, 접시에 담아요','손님 그림과 똑같이 만들어요'],['heart','다 되면 손님에게 가져가요','너무 늦으면 손님이 떠나요']],
   sky:[['dream-n','손가락으로 이리저리 끌어요','불은 저절로 나가요','swipe'],['g-icon-fire','불꽃 구슬을 먹어요','불이 점점 세져요'],['rock','빨간 줄이 보이면 비켜요','그 자리로 돌이 떨어져요']],
   stairs:[['boots','오른쪽 단추는 오르기','보는 쪽으로 한 칸 올라가요','tap'],['dream-se','왼쪽 단추는 돌아 오르기','계단이 꺾이는 곳에서 눌러요','tap'],['heart','멈추지 말고 톡톡톡!','가만히 있으면 숨이 차요']],
   jump:[['dream-cheer','꾹 누르면 힘이 모여요','손을 떼면 폴짝 뛰어요','hold'],['dream-se','누른 쪽으로 뛰어요','왼쪽은 왼쪽, 오른쪽은 오른쪽!'],['cloud','떨어져도 괜찮아요','거기서 다시 올라가면 돼요']],
   nest:[['nestq','손가락을 밀고, 떼면 쏙!','공이 그 자리에 떨어져요','swipe'],['ballpair','같은 친구끼리 닿으면','합쳐져서 더 큰 친구가 돼요'],['ballpile','둥지가 넘치면 끝나요','차오르기 전에 합쳐요']],
   train:[['traina','손가락을 밀면 기차가 따라가요','동물 친구에게 가면 태워요','swipe'],['pairq','같은 친구 둘은 짝꿍!','이어서 태우면 짝이 돼요'],['arkq','짝꿍을 방주로 데려가요','시간이 다 되기 전에 도착해요']],
   hymn:[['dream-cheer','빨간 친구는 북 가운데','둥!','tap'],['drum','파란 친구는 북 테두리','딱!','tap'],['star','동그라미에 겹치는 순간','그때 두드려요']]
 };
 let o=null,box=null,run=null,timer=0,rest=0,strolled=0,spot='',still=0;
 const known=()=>o.S.steps.seen,has=k=>known().includes(k);
 const learn=k=>{if(!has(k)){known().push(k);o.save()}};
 // A village that has come some way already knows its own buttons.
 function create(opts){
   o=opts;stop();
   const S=o.S,old=S.steps;
   if(Array.isArray(old?.seen))S.steps={seen:[...new Set(old.seen.filter(k=>typeof k==='string'))].slice(0,80)};
   else{
     const far=S.post?.cleared||0;
     S.steps={seen:[...(far?['swap']:[]),...(far>1?['match']:[]),...(far>=4?['power','stick','post','act','drum','res','goal','play']:[]),...(far>=10?['tools','fever','stars',...VILLAGE.map(v=>v[0])]:[])]}
   }
   clearInterval(timer);timer=setInterval(look,450)
 }
 function again(){o.S.steps={seen:[]};o.save();rest=strolled=0}
 const hand=kind=>kind?'<i class="stepHand '+kind+'"><img src="art/act-hand.svg" alt=""></i>':'';
 const face=()=>o.img('hero','stepFace');
 function build(){
   box=document.createElement('div');box.id='steps';
   box.innerHTML='<i class="stepRing"></i><div class="stepHands"></div><div class="stepSay" role="dialog" aria-live="polite"></div>';
   box.addEventListener('click',e=>{
     const b=e.target.closest('[data-step]');
     if(b){e.stopPropagation();o.sound('tap');if(b.dataset.step==='skip')finish();else next()}
     else if(run?.list[run.at].tap)next()
   });
   $('game').append(box)
 }
 // list: {at,say,hand,to,until}. With `until` the player does it for real.
 function start(list,keys,town=false){
   if(!box)build();
   run={list,keys:[].concat(keys),at:-1,lost:0,town};next()
 }
 function next(){
   if(!run)return;
   if(++run.at>=run.list.length)return finish();
   const s=run.list[run.at],n=run.list.length;s.enter?.();s.t=performance.now();
   box.className=s.until?'live':'';box.hidden=false;
   box.querySelector('.stepSay').innerHTML=face()+'<div><p>'+s.say.split('\n').map(l=>'<span>'+l+'</span>').join('')+'</p><footer>'+
     (n>1?'<button data-step="skip">건너뛰기</button><em>'+run.list.map((_,i)=>'<i'+(i===run.at?' class="on"':'')+'></i>').join('')+'</em>':'')+
     (s.until?'<b>직접 해 봐요!</b>':'<button class="go" data-step="next">'+(run.at<n-1?'다음':'알겠어요!')+'</button>')+'</footer></div>';
   box.querySelector('.stepHands').innerHTML=hand(s.hand);place()
 }
 function finish(){
   if(!run)return;
   const keys=run.keys,town=run.town;run=null;box.hidden=true;rest=performance.now()+900;if(town)strolled=performance.now()+30000;for(const k of keys)learn(k)
 }
 // Something else took the screen: come back another time.
 function stop(){run=null;if(box)box.hidden=true}
 function place(){
   const s=run.list[run.at],r=s.at();if(!r)return false;
   const ring=box.querySelector('.stepRing'),say=box.querySelector('.stepSay'),h=box.querySelector('.stepHand'),base=box.getBoundingClientRect(),pad=s.pad??7;
   const x=r.left-base.left-pad,y=r.top-base.top-pad,w=r.width+pad*2,q=r.height+pad*2;
   const key=[x,y,w,q].map(Math.round).join();if(s.key===key)return true;s.key=key;
   ring.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+q+'px;border-radius:'+Math.min(26,q/2)+'px';
   // The words stand on the side with more room, never over the light.
   const H=base.height,W=base.width,sh=say.offsetHeight,below=H-(y+q),up=below<sh+30&&y>below;
   say.style.top=Math.max(10,Math.min(H-sh-10,up?y-sh-20:y+q+20))+'px';
   say.style.left=Math.max(10,Math.min(W-say.offsetWidth-10,x+w/2-say.offsetWidth/2))+'px';
   if(h){
     const [a,b]=s.way?.()||[{x:r.left+r.width*(s.hand==='swipe'?.3:.5),y:r.top+r.height*.5},{x:r.left+r.width*.75,y:r.top+r.height*.5}];
     h.style.left=a.x-base.left+'px';h.style.top=a.y-base.top+'px';h.style.setProperty('--dx',b.x-a.x+'px');h.style.setProperty('--dy',b.y-a.y+'px')
   }
   return true
 }
 const rect=sel=>()=>{const e=typeof sel==='string'?document.querySelector(sel):sel;return shown(e)?e.getBoundingClientRect():null};
 // ---------------------------------------------------------------- puzzle
 const piece=i=>document.querySelector('#pieces .piece[data-i="'+i+'"]');
 function around(els){
   const l=els.filter(Boolean).map(e=>e.getBoundingClientRect());if(!l.length)return null;
   const left=Math.min(...l.map(r=>r.left)),top=Math.min(...l.map(r=>r.top));
   return {left,top,width:Math.max(...l.map(r=>r.right))-left,height:Math.max(...l.map(r=>r.bottom))-top}
 }
 const middle=e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
 // The pair to swap, as the hint button shows it, kept for this one step.
 function trySwap(say){
   let pair=[],moves='';
   const seek=()=>{const l=[...document.querySelectorAll('#pieces .hint')];if(l.length===2)pair=l;else if(!pair.length||!pair.every(e=>e.isConnected))document.querySelector('#work [data-work=hint]')?.click()};
   return {say,hand:'swipe',pad:3,enter(){moves=$('movesLeft').textContent;seek()},at(){seek();return pair.length===2?around(pair):null},
     way:()=>pair.map(middle),until:()=>$('movesLeft').textContent!==moves}
 }
 function puzzle(){
   const calm=!document.querySelector('.storyCall')&&!document.querySelector('.workDone')&&!document.querySelector('#work .announce')&&!globalThis.GoalHelp?.open;
   if(!calm||!shown($('board')))return;
   if(!has('swap')&&shown($('trailGoals'))&&$('work').classList.contains('firstSwap'))return start([
     {at:rect('#trailGoals'),say:'이번 판의 목표예요.\n누르면 모으는 법을 알려 줘요!'},
     {at:rect('#work .moves'),say:'남은 손길이에요.\n다 쓰기 전에 목표를 채워요!'},
     trySwap('반짝이는 두 조각의 자리를\n손가락으로 밀어서 바꿔요!')],'swap');
   if(!has('match')&&!$('work').classList.contains('firstSwap')&&!$('work').querySelector('.knotTime')&&shown($('trailGoals')))
     return start([trySwap('같은 조각 셋이 한 줄이 되게\n옆 조각과 바꿔요. 펑!')],'match');
   // A special piece is pointed at once it has come to rest on the board.
   if(has('match')&&!has('power')){
     const e=[...document.querySelectorAll('#pieces .gem')].find(g=>g.dataset.p)?.parentNode,r=e?.getBoundingClientRect(),at=r?[r.left,r.top].map(Math.round).join():'';
     still=at&&at===spot?still+1:0;spot=at;
     if(still>1)return start([{at:()=>e.isConnected?e.getBoundingClientRect():null,pad:4,say:'빛나는 건 특수 조각이에요.\n터뜨리면 줄이나 둘레가 한꺼번에 펑!'}],'power')
   }
   if(!has('tools')&&shown($('trailTools')))return start([{at:rect('#trailTools'),say:'조각 넷을 맞추면 도구가 충전돼요.\n고른 다음 판을 콕 찍어요!',hand:'tap'}],'tools');
   if(!has('fever')&&shown($('burstBtn')))return start([{at:rect('#burstBtn'),say:'조각을 맞추면 불꽃북이 차요.\n가득 차면 톡 눌러 피버타임!',hand:'tap'}],'fever');
   if(!has('stars')&&shown($('threadStatus'))&&document.querySelector('#threadMarks i'))return start([{at:()=>around([...document.querySelectorAll('#threadMarks i')]),pad:4,say:'별 두 개를 이어서 터뜨리면\n선물을 받아요!'}],'stars')
 }
 // --------------------------------------------------------------- village
 function village(){
   const list=VILLAGE.filter(([k,sel])=>!has(k)&&shown(document.querySelector(sel))).slice(0,3);if(!list.length)return;
   const hero=$('hero'),spot=()=>hero?.style.left+hero?.style.top;
   start(list.map(([k,sel,say,h])=>{
     const s={at:rect(sel),say,hand:h};
     if(k==='stick'){let from='';s.enter=()=>from=spot();s.until=()=>spot()!==from}
     return s
   }),list.map(v=>v[0]),true)
 }
 function look(){
   if(!o||document.hidden)return;
   const busy=document.querySelector('dialog[open]')||globalThis.Cutscene?.on||shown($('play'))||shown($('title'));
   if(run){
     if(run.list[run.at].until?.())return next();
     if(busy)return stop();
     // What was to be shown has gone: on to the next thing.
     if(place())run.lost=0;else if(++run.lost>4){run.lost=0;next()}
     return
   }
   if(busy||performance.now()<rest)return;
   if(shown($('work')))puzzle();
   else if(performance.now()>strolled&&shown($('village'))&&!globalThis.Haven?.house?.inside&&o.S.post.cleared>0)village()
 }
 // ------------------------------------------------------------- playground
 // Before the first round of a game. Returns false when there is nothing to say.
 function game(kind,name,chip,go,force=false){
   const rows=GAMES[kind];if(!o||!rows||!shown($('play'))||!force&&has('g-'+kind))return false;
   document.getElementById('stepCard')?.remove();
   const el=document.createElement('div');el.id='stepCard';el.setAttribute('role','dialog');
   el.innerHTML='<section><small>이렇게 놀아요</small><h2>'+name+'</h2><ol>'+rows.map(([pic,title,line,h],i)=>'<li style="--i:'+i+'"><span>'+chip(pic,4.1)+hand(h)+'</span><p><b>'+title+'</b>'+line+'</p></li>').join('')+'</ol><button class="big green">'+(force?'알겠어요!':'해 볼래요!')+'</button></section>';
   el.querySelector('button').onclick=()=>{o.sound('tap');el.remove();learn('g-'+kind);go?.()};
   $('play').append(el);el.querySelector('button').focus({preventScroll:true});return true
 }
 return Object.freeze({create,again,game,has:k=>!o||has(k),learn:k=>{if(o)learn(k)},GAMES,VILLAGE,get on(){return !!run},stop})
})();
