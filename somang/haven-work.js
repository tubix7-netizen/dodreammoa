// 일터 — a gathering puzzle on the shared 7×7 engine. Every matched tile is
// brought home; the chosen site's material counts double. No way to lose.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const N=7,COLORS=6,MOVES=20;
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const wait=ms=>new Promise(ok=>setTimeout(ok,calm.matches?1:ms));
 const pos=i=>'translate3d('+(i%N)*100+'%,'+Math.floor(i/N)*100+'%,0)';
 let R=null,board=[],moves=0,gains={},busy=false,sel=-1,hintTimer=0,opts=null,combo=0,best=0,pointer=null;

 const anim=(el,frames,ms,easing='ease-out')=>el&&el.animate?el.animate(frames,{duration:calm.matches?1:ms,easing}):null;
 function gem(c){return 'art/'+R[c].gem+'.webp'}
 function layout(grid,from=null,duration=0){
   const pieces=$('pieces'),old=new Map((from||[]).map((t,i)=>[t.id,i])),ids=new Set(grid.map(t=>'w'+t.id));
   [...pieces.children].forEach(el=>{if(!ids.has(el.id))el.remove()});
   grid.forEach((t,i)=>{
     let el=$('w'+t.id);
     if(!el){
       el=document.createElement('div');el.className='piece';el.id='w'+t.id;
       el.innerHTML='<div class="gem"><img alt="" src="'+gem(t.c)+'"></div>';
       pieces.append(el);
     }
     const g=el.firstChild;
     if(g.dataset.c!=t.c){g.firstChild.src=gem(t.c);g.dataset.c=t.c}
     g.dataset.p=t.p||'';
     el.dataset.i=i;el.style.transform=pos(i);
     if(!duration)return;
     let prev=old.get(t.id);
     if(prev===i)return;
     if(prev===undefined){let k=0;for(let z=i%N;z<N*N;z+=N)if(!old.has(grid[z].id))k++;prev=i-k*N}
     anim(el,[{transform:pos(prev)},{transform:pos(i)}],duration,duration>150?'cubic-bezier(.35,.1,.5,1.15)':'ease-in-out');
   });
 }
 function gainBar(flash){
   $('gainBar').innerHTML=R.map((r,c)=>{
     const n=gains[r.id]||0,dbl=r.id===opts.site.res;
     return '<span class="g'+(dbl?' dbl':'')+(flash&&flash.has(c)?' bump':'')+'" data-res="'+r.id+'"><img alt="" src="art/'+r.gem+'.webp"><b>'+n+'</b>'+(dbl?'<i>×2</i>':'')+'</span>';
   }).join('');
 }
 function burst(step,depth){
   const rect=$('board').getBoundingClientRect(),s=rect.width/N,cells=[],got=new Set();
   for(const i of step.removed){
     const t=step.before[i];
     if(t.c==null||!R[t.c])continue;
     const id=R[t.c].id,n=id===opts.site.res?2:1;
     gains[id]=(gains[id]||0)+n;got.add(t.c);
     cells.push({x:rect.left+(i%N+.5)*s,y:rect.top+(Math.floor(i/N)+.5)*s,c:t.c});
     const el=$('w'+t.id);
     if(el)anim(el.firstChild,[{transform:'scale(1)'},{transform:'scale(1.3)',filter:'brightness(1.7)',offset:.4},{transform:'scale(0)',opacity:0}],150);
   }
   combo++;best=Math.max(best,combo);
   const power=!!(step.made.length||step.fired.length);
   opts.sound(power?'power':'pop',Math.min(9,combo));
   if(!calm.matches)try{Juice.hit({cells,size:s,fired:step.fired,made:step.made,power,combo,rect,reduced:false})}catch{}
   if(depth>1||step.removed.length>=6){
     const el=$('comboText');el.textContent=depth>1?depth+'연쇄!':step.removed.length>=10?'와르르!':'한가득!';
     anim(el,[{opacity:0,transform:'translate(-50%,-30%) scale(.4)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.15)',offset:.25},{opacity:0,transform:'translate(-50%,-110%) scale(.9)'}],620);
   }
   gainBar(got);
 }
 function best1(){
   let top=null;
   for(const m of Puzzle.moves(board))if(!top||m.score>top.score)top=m;
   return top;
 }
 function clearHint(){clearTimeout(hintTimer);document.querySelectorAll('#pieces .hint').forEach(e=>e.classList.remove('hint'))}
 function hint(now){
   clearHint();
   const show=()=>{const m=best1();if(!m||busy)return;for(const i of [m.a,m.b])$('w'+board[i].id)?.classList.add('hint')};
   if(now)show();else hintTimer=setTimeout(show,5200);
 }
 function choose(i){
   document.querySelectorAll('#pieces .selected').forEach(e=>e.classList.remove('selected'));
   sel=i;if(i>=0)$('w'+board[i].id)?.classList.add('selected');
 }
 const adjacent=(a,b)=>a>=0&&b>=0&&Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1;
 async function play(a,b){
   if(busy||moves<=0||!adjacent(a,b))return;
   clearHint();choose(-1);busy=true;
   const prev=board,res=Puzzle.resolve(prev,a,b,COLORS);
   if(!res){
     opts.sound('invalid');
     const tmp=prev.slice();[tmp[a],tmp[b]]=[tmp[b],tmp[a]];
     layout(tmp,prev,100);await wait(100);layout(prev,tmp,110);await wait(110);
     busy=false;hint(false);return;
   }
   moves--;$('movesLeft').textContent=moves;opts.sound('swap');
   layout(res.swapped,prev,120);await wait(120);
   if(res.steps[0]?.duet){opts.sound('duet',res.steps[0].duet.rainbow?2:1);await wait(240)}
   combo=0;let depth=0;
   for(const step of res.steps){
     depth++;burst(step,depth);await wait(130);
     const dt=Math.max(170,215-6*depth);layout(step.after,step.before,dt);await wait(dt);
   }
   if(res.shuffled){opts.sound('shuffle');const before=res.steps.at(-1)?.after||prev;layout(res.board,before,300);await wait(300)}
   board=res.board;busy=false;
   if(moves<=0){finish();return}
   if(moves===5)tip('손길이 다섯 번 남았어요. 특수 조각을 터뜨려 한꺼번에 모아 봐요!');
   hint(false);
 }
 function tip(t){$('workTip').textContent=t}
 function finish(){
   clearHint();busy=true;
   const total=Object.values(gains).reduce((a,b)=>a+b,0);
   opts.sound(total?'finish':'tap');
   const box=document.createElement('div');box.className='workDone';
   box.innerHTML='<div><h2>오늘의 일 끝!</h2><p>'+opts.site.name+'에서 모은 재료예요.</p><div class="got">'+
     R.filter(r=>gains[r.id]).map(r=>'<span><img alt="" src="art/'+r.gem+'.webp"><b>+'+gains[r.id]+'</b><small>'+r.name+'</small></span>').join('')+
     '</div>'+(best>=3?'<p class="best">최고 '+best+'연쇄!</p>':'')+'<button class="big green" data-work="home">마을로 가져가기</button></div>';
   $('work').append(box);
   anim(box.firstChild,[{transform:'scale(.7)',opacity:0},{transform:'scale(1.04)',opacity:1,offset:.7},{transform:'none'}],380);
   if(total)opts.celebrate(innerWidth/2,innerHeight*.4,140);
 }
 function home(){
   const box=document.querySelector('.workDone');box&&box.remove();
   const out=gains;gains={};
   window.removeEventListener('keydown',onKey);
   opts.done(out);
 }
 // ---------------------------------------------------------------- input
 function cellAt(e){
   const r=$('board').getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*N),y=Math.floor((e.clientY-r.top)/r.height*N);
   return x<0||y<0||x>=N||y>=N?-1:y*N+x;
 }
 function onDown(e){
   if(busy||moves<=0||e.button>0)return;
   const i=cellAt(e);if(i<0)return;
   e.preventDefault();clearHint();
   pointer={id:e.pointerId,i,x:e.clientX,y:e.clientY,done:false};
   try{$('board').setPointerCapture(e.pointerId)}catch{}
 }
 function onMove(e){
   const p=pointer;if(!p||p.id!==e.pointerId||p.done)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y,s=$('board').getBoundingClientRect().width/N;
   if(Math.max(Math.abs(dx),Math.abs(dy))<s*.32)return;
   p.done=true;
   const j=Math.abs(dx)>Math.abs(dy)?(dx>0&&p.i%N<N-1?p.i+1:dx<0&&p.i%N>0?p.i-1:-1):(dy>0&&p.i<N*(N-1)?p.i+N:dy<0&&p.i>=N?p.i-N:-1);
   if(j>=0)play(p.i,j);
 }
 function onUp(e){
   const p=pointer;if(!p||p.id!==e.pointerId)return;
   pointer=null;
   if(p.done)return;
   if(sel>=0&&adjacent(sel,p.i))play(sel,p.i);
   else{opts.sound('tap');choose(sel===p.i?-1:p.i);hint(false)}
 }
 function onKey(e){if(e.key==='Escape')quit()}
 function quit(){if(busy&&!document.querySelector('.workDone'))return;if(!document.querySelector('.workDone'))finish()}
 const B=$('board');
 B.addEventListener('pointerdown',onDown);B.addEventListener('pointermove',onMove);
 B.addEventListener('pointerup',onUp);B.addEventListener('pointercancel',()=>{pointer=null});
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-work]');if(!b)return;
   const a=b.dataset.work;
   if(a==='hint'){opts?.sound('tap');hint(true)}
   else if(a==='quit')quit();
   else if(a==='home')home();
 });

 function start(o){
   opts=o;R=o.res;gains={};moves=MOVES;combo=0;best=0;busy=false;sel=-1;
   $('siteName').textContent=o.site.name;$('siteLine').textContent=o.site.line+' · '+R.find(r=>r.id===o.site.res).name+' ×2';
   $('movesLeft').textContent=moves;
   if(!$('cells').children.length)$('cells').innerHTML='<i></i>'.repeat(N*N);
   tip('같은 재료 셋을 한 줄로 맞추면 그만큼 가져가요. 넷이면 줄무늬, 다섯이면 무지개! 실패는 없어요.');
   board=Puzzle.create(COLORS);$('pieces').replaceChildren();layout(board);gainBar();
   window.addEventListener('keydown',onKey);
   anim($('board'),[{transform:'scale(.85)',opacity:.3},{transform:'none',opacity:1}],300);
   hint(false);
 }
 globalThis.HavenWork={start};
})();
