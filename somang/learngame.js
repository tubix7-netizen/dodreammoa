/* First-use lessons follow the player's actual 7x7 board. They never swap a
   piece, lock controls, consume a turn, or keep a copy of the board in a save. */
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const x = i => i%7, y = i => Math.floor(i/7);
 const inside = (a,b) => b>=0 && b<49 && Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b))===1;
 const cell = i => 'left:'+x(i)*100/7+'%;top:'+y(i)*100/7+'%';
 const direction = {1:'오른쪽으로','-1':'왼쪽으로',7:'아래로','-7':'위로'};
 // Use the same move as the game's automatic hint. Orient it toward the
 // completed line, preferring a requested ingredient on ties.
 function swapExample(r) {
   const board=r.board, moves=Puzzle.moves(board), targets=r.goals.filter(g=>g[1]).map(g=>g[0]);
   const pair=moves[0]?.score>=7?moves[0]:
     moves.find(({a,b})=>targets.includes(board[a].c)||targets.includes(board[b].c))||moves[0];
   if(!pair)return;
   let best;
   for(const [a,b] of [[pair.a,pair.b],[pair.b,pair.a]]){
     const t=board[a];
     let n=0;
     for(const stride of [1,7]){
       let count=1;
       for(const step of [stride,-stride]){
         for(let j=b+step;inside(j-step,j)&&j!==a&&board[j].c===t.c&&board[j].p!=='rainbow';j+=step)count++;
       }
       n=Math.max(n,count);
     }
     const score=t.p==='rainbow'?100:n*2+Number(targets.includes(t.c));
     if(!best||score>best.score)best={a,b,score};
   }
   return best;
 }
 const point=(a,b)=>{
   const turn={1:0,'-1':180,7:90,'-7':270}[b-a];
   return '<i class="teachSwipe" style="'+cell(a)+';--step-x:'+((x(b)-x(a))*100)+'%;--step-y:'+((y(b)-y(a))*100)+'%">'+
      '<svg class="teachArrow" viewBox="0 0 64 64" style="rotate:'+turn+'deg"><path d="M8 22H30V10L56 32 30 54V42H8Z" fill="#ffda39" stroke="#753410" stroke-width="7" stroke-linejoin="round"/><path d="M8 22H30V10L56 32 30 54V42H8Z" stroke="#fffade" stroke-width="4" stroke-linejoin="round" fill="#ffb30e"/></svg>'+
      '<svg class="teachPointer" viewBox="0 0 100 100"><g transform="rotate(-24 52 56)" stroke="#753410" stroke-linejoin="round" stroke-width="3.5">'+
      '<path d="M40 84C34 79 29 74 26 68L18 55Q14 47 21 44Q27 42 32 51L35 54V17C35 6 49 6 49 17V38C51 32 62 32 63 40C66 35 76 37 76 44C81 40 89 45 89 51V64Q89 77 78 84Z" fill="#fffdf4"/>'+
      '<path d="M49 38V47M63 40V50M76 44V52" stroke-linecap="round"/><rect x="37" y="79" width="45" height="14" rx="6" fill="#52c6ff"/></g></svg></i>';
 };
 const toolPages=[
   ['망치로 한 칸을 톡!', '이동은 그대로, 한 칸만 지워요.'],
   ['번개를 내릴 칸을 톡!', '가로와 세로 한 줄씩 지워요.'],
   ['섞기를 한 번 더 눌러요.', '이동을 쓰지 않고 판을 섞어요.']
 ];
 let session;
 function stop(){
   session?.dispose();
   session=null;
 }
 function start({state,round:r,save,nameOf,schedule}){
   stop();
   if(state.lessons?.off||!r?.board)return;
   const host=$('game'),board=$('board'),bar=document.createElement('section'),marks=document.createElement('div');
   bar.id='learnPuzzle';bar.hidden=true;bar.setAttribute('aria-label','드림이의 퍼즐 안내');
   marks.id='learnSquares';marks.setAttribute('aria-hidden','true');
   host.append(bar);board.append(marks);
   const first=r.k===0&&!r.order&&state.done===0;
   const left=id=>!state.lessons?.off&&!state.lessons?.['puzzle_'+id];
   let page,deck=[],selected=-1,turns=r.turns,moving=false,focus;
   function acknowledge(pages){
     if(state.lessons?.off||!pages.length)return;
     state.lessons??={};
     for(const p of pages)state.lessons['puzzle_'+p.id]=true;
     save();
   }
   function lessons(){
     const pages=[],grid=r.board;
     function add(id,title,text,art,where=[],hud='',slide){
       if(left(id))pages.push({id,title,text,art,where,hud,slide});
     }
     if(selected>=0){
       const where='#tools .booster[data-id="'+selected+'"]';
       add('tool'+selected,...toolPages[selected],'tool'+selected,[],where);
       if(selected<2)add('cancelTool','다른 방법을 써 볼까요?', '같은 도구를 다시 누르면 취소돼요.', 'tool'+selected,[],where);
       else add('cancelMix','그대로 두고 싶다면', '아무 조각이나 눌러 취소해요.', 'tool2',[],where);
       return pages;
     }
     if(first){
       if(!left('first'))return pages;
       const pair=Levels.lessonMove(r)||swapExample(r);
       if(!pair)return pages;
       const {a,b,line}=pair;
       const color=grid[a].c, rainbow=grid[a].p==='rainbow';
       const name=rainbow?'무지개':nameOf(color)||'조각';
       const particle=(name.charCodeAt(name.length-1)-44032)%28?'을':'를';
       const lastGoal=r.goals.filter(g=>g[1]).length===1;
       const text=line?(lastGoal?name+' 3개를 치워 발자국을 찾아요!':'같은 그림 3개를 한 줄로 맞춰요.')
         :rainbow?'바꾼 그림이 한꺼번에 사라져요.':'다른 그림도 맞추면 새 조각이 내려와요.';
       add('first',name+particle+' '+direction[b-a]+' 한 칸 밀어요!',text,'guide0',[a,b],'',pair);
       return pages;
     }
     if(r.left&&Rhythm.ready(r)&&!state.lessons?.drum){
       add('drum','파란 드럼을 누르면 두둥탁!','세 곳을 골라요. 이동은 그대로!','drum',[],'#drumPower');
     }
     if(left('swap')){
       const pair=swapExample(r);
       if(pair){
         const {a,b}=pair;
         const rainbow=grid[a].p==='rainbow', both=grid[a].p&&grid[b].p;
         const name=rainbow?'무지개':nameOf(grid[a].c)||'조각';
         const particle=(name.charCodeAt(name.length-1)-44032)%28?'을':'를';
         add('swap',name+particle+' '+direction[b-a]+' 밀어요!',both?'특수 조각 두 개를 바꾸면 모두 팡!':rainbow?'바꾼 그림이 한 번에 사라져요.':'가로나 세로로 같은 그림 3개 이상!', 'dream',[a,b],'',pair);
       }
     }
     // A newly made power is most useful while it is still on the board.
     let suggested;
     for(const [a,t] of grid.entries())if(t.p){
       for(const b of [a+1,a+7])if(inside(a,b)&&grid[b].p){
         const powers=[t.p,grid[b].p],rainbows=powers.filter(p=>p==='rainbow').length;
         const bombs=powers.filter(p=>p==='bomb').length;
         const key=rainbows===2?'doubleRainbow':rainbows?'rainbowPair':'pair';
         const score=rainbows*3+bombs;
         if(left(key)&&(!suggested||score>suggested.score))suggested={a,b,key,rainbows,bombs,score};
       }
     }
     if(suggested){
       const {a,b,key,rainbows,bombs}=suggested;
       const how=rainbows===2?'온 판을 한 번에 지워요!':
         rainbows?(bombs?'같은 그림이 다 폭탄으로!':'같은 그림이 다 번개로!'):
         bombs===2?'주변 5×5칸을 지워요!':bombs?'세 줄씩 십자로 지워요!':'십자로 두 줄이 터져요!';
       add(key,'빛나는 두 조각을 바꿔요!',how,'delight',[a,b],'',{a,b});
     }
     for(const [id,kind,title,text] of [
       ['rainbow','rainbow','한 줄에 5개면 무지개!','바꾼 그림이 한꺼번에 팡!'],
       ['bomb','bomb','T자나 L자로 이으면 폭탄!','함께 맞추면 주변까지 터져요.'],
       ['line','row','4개를 이으면 빛줄기!','함께 맞추면 가로 한 줄이 팡!'],
       ['line','col','4개를 이으면 빛줄기!','함께 맞추면 세로 한 줄이 팡!']
     ]){
       const tile=grid.findIndex(t=>t.p===kind);
       if(tile>=0&&!pages.some(p=>p.id===id))add(id,title,text,'delight',[tile]);
     }
     const ground=r.k<36?'진흙':'얼음';
     if(r.wood.length)add('wood','상자 칸에서 두 번 맞춰요.','상자를 열고 아래 '+ground+'도 치워요.','p3',r.wood.slice(0,3),'#goalwood');
     if(r.ice.length)add(ground==='진흙'?'mud':'ice',ground+' 칸을 깨끗하게!','그 칸의 조각을 지우면 돼요.',ground==='진흙'?'mud':'ice',r.ice.slice(0,3),'#goalice');
     if(r.drops.length)add('post','봉투 붙은 조각을 지워요.','맨 아래 줄로 내려도 배달돼요.','p1',grid.flatMap((t,i)=>r.drops.includes(t.id)?[i]:[]).slice(0,3),'#goaldrops');
     const needed=r.goals.filter(g=>g[1]).map(([c,n])=>(nameOf(c)||'조각')+' '+n+'개');
     const targets=needed.join(' · ');
     const plain=needed.length&&targets.length<=15&&!r.wood.length&&!r.ice.length&&!r.drops.length;
     add('goals',plain?targets:'목표를 다 채우면 성공!', '남은 이동은 '+r.left+'번이에요.','tile1',[],'.status .goals');
     add('turns','맞추면 이동이 1번 줄어요.','두 칸을 차례로 눌러도 바뀌어요.','tile0',[],'.status .moves');
     if(r.turns){
       add('combo','3.4초 안에 또 맞추면 콤보!','연쇄도 콤보예요. 3콤보면 불꽃!','fire',[],'#dream');
       if(r.bonus)add('bonus','5콤보로 망치를 받았어요!','한 판에 한 번씩 받을 수 있어요.','tool0',[],'#tools .booster[data-id="0"]');
       add('hint','막히면 드림이를 톡!', '추천하는 두 칸을 알려 줘요.', 'dream',[],'#dream');
       if(state.hints&&r.turns>=4)add('preview','조각을 톡 누르고 기다려요.', '터질 자리에 빛이 나요.', 'tile1');
     }
     // Keep the next goal in sight instead of showing a long queue of tips.
     return pages.slice(0,2);
   }
   function clear(){
     focus?.classList.remove('teachFocus');focus=null;
     marks.replaceChildren();
   }
   function draw(remaining){
     moving=false;bar.inert=false;
     clear();
     deck=remaining??lessons();page=deck[0];
     const guiding=page?.id==='first';
     host.classList.toggle('firstPuzzle',guiding);
     host.classList.toggle('learnPuzzleOn',!!page);bar.hidden=!page;
     if(!page){bar.replaceChildren();return}
     const {title,text,art,where,hud,slide}=page;
     if(hud){
       focus=host.querySelector(hud);
       focus?.classList.add('teachFocus');
     }
     const companions=slide?.line||[];
     marks.innerHTML=companions.map(i=>'<i class="teachLine" style="'+cell(i)+'"></i>').join('')+
       where.map(i=>'<i class="teachRing" style="'+cell(i)+'"></i>').join('')+(slide?point(slide.a,slide.b):'');
     const more=deck.length>1,svg=art==='mud'||art==='ice';
     bar.innerHTML='<img class="teachArt" alt="" src="art/'+art+(svg?'.svg':'.webp')+'">'+
       '<div class="teachText" role="status" aria-live="polite"><b></b><span></span></div>'+
       (guiding?'':'<button type="button" class="action grass" data-learn="read">'+(more?'다음':'확인')+'</button>')+
       (guiding||more?'<button type="button" class="teachSkip" data-learn="skip" aria-label="이번 퍼즐 안내 건너뛰기" title="이번 안내 건너뛰기">×</button>':'');
     bar.querySelector('b').textContent=title;bar.querySelector('span').textContent=text;
   }
   bar.addEventListener('click',e=>{
     const b=e.target.closest('[data-learn]');
     if(!b||!page||moving)return;
     const keyboard=e.detail===0;
     if(page.id==='first')acknowledge([page,{id:'swap'}]);
     else acknowledge(b.dataset.learn==='skip'?deck:[page]);
     // Reading a card may only advance through this pair. Any other
     // first-use tips get a fresh board example after the next move.
     draw(b.dataset.learn==='skip'?[]:deck.slice(1));
     if(!page)schedule?.();
     if(keyboard)(bar.querySelector('button')||board).focus({preventScroll:true});
   });
   session={
     dispose(){clear();bar.remove();marks.remove();host.classList.remove('learnPuzzleOn','firstPuzzle')},
     active(){return !!page&&!moving},
     preview(){return page?.id==='preview'},
     tool(i){
       if(i===selected)return;
       if(selected>=0&&page)acknowledge(deck);
       selected=i;draw();
     },
     moving(){moving=true;bar.inert=true;clear()},
     moved(){
       if(page&&r.turns!==turns){
         if(page.id!=='first')acknowledge([page]);
         else if(left('swap'))acknowledge([{id:'swap'}]);
       }
       turns=r.turns;draw();
     }
   };
   draw();
 }
 globalThis.LearnGame={start,stop,active:()=>!!session?.active(),preview:()=>!!session?.preview(),tool:i=>session?.tool(i),moving:()=>session?.moving(),moved:()=>session?.moved()};
})();
