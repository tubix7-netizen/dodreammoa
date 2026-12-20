// 일터 — a gathering puzzle on the shared 7×7 engine. Every matched tile is
// brought home; the chosen site's material counts double. No way to lose.
// Matched pieces fly into the bar, chains are cheered, and every round ends
// with a blessing that sets off the specials left on the board.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const N=7,COLORS=6,MOVES=20,BLESS=2,FLYERS=12;
 // effects.js palette rows for wood, stone, wheat, fruit, water, flower.
 const PAL=[5,6,1,0,3,7],INK=['#d9731f','#6f8fb0','#e0a100','#f0394f','#1f9fe8','#f0529f'];
 const POWER={row:'줄무늬 조각!',col:'줄무늬 조각!',bomb:'폭죽 조각!',rainbow:'무지개 조각!'};
 const PRAISE=['','','','좋아요!','멋져요!','대단해요!','굉장해요!','넘치는 복!'];
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const wait=ms=>new Promise(ok=>setTimeout(ok,calm.matches?1:ms));
 const pos=i=>'translate3d('+(i%N)*100+'%,'+Math.floor(i/N)*100+'%,0)';
 let R=null,board=[],moves=0,gains={},shown={},busy=false,sel=-1,hintTimer=0,twinkleTimer=0,coolTimer=0,
   opts=null,combo=0,best=0,pointer=null,picked=0,moveTotal=0,run=0,settled=false;

 const anim=(el,frames,ms,easing='ease-out',delay=0)=>el&&el.animate?el.animate(frames,{duration:calm.matches?1:ms,easing,delay:calm.matches?0:delay,fill:'backwards'}):null;
 // Play once, then drop the element, with or without Web Animations.
 function once(el,frames,ms,easing,delay=0,done){
   const a=anim(el,frames,ms,easing,delay),end=()=>{el.remove();done&&done()};
   if(a)a.onfinish=end;else setTimeout(end,ms+delay);
 }
 function gem(c){return 'art/'+R[c].gem+'.webp'}
 function layer(){
   let l=$('flyLayer');
   if(!l){l=document.createElement('div');l.id='flyLayer';$('work').append(l)}
   return l;
 }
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

 // ---------------------------------------------------------------- gain bar
 function gainBar(){
   $('gainBar').innerHTML=R.map(r=>{
     const dbl=r.id===opts.site.res;
     return '<span class="g'+(dbl?' dbl':'')+'" data-res="'+r.id+'"><img alt="" src="art/'+r.gem+'.webp"><b>'+(shown[r.id]||0)+'</b>'+(dbl?'<i>×2</i>':'')+'</span>';
   }).join('');
 }
 const slot=id=>document.querySelector('#gainBar .g[data-res="'+id+'"]');
 function credit(id,n){
   shown[id]=(shown[id]||0)+n;
   const s=slot(id);if(!s)return;
   s.querySelector('b').textContent=shown[id];
   anim(s,[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.25)',filter:'brightness(1.25)',offset:.3},{transform:'scale(1)',filter:'brightness(1)'}],280);
 }
 // Matched pieces arc into their slot; the count rises as each one lands.
 function fly(groups,size){
   const L=layer(),token=run,total=[...groups.values()].reduce((a,g)=>a+g.cells.length,0);
   for(const [c,g] of groups){
     const id=R[c].id,target=slot(id)?.querySelector('img');
     if(calm.matches||!target){credit(id,g.n);continue}
     const to=target.getBoundingClientRect(),tx=to.left+to.width/2,ty=to.top+to.height/2;
     const k=Math.max(1,Math.min(g.cells.length,Math.round(FLYERS*g.cells.length/total)));
     let left=g.n;
     for(let j=0;j<k;j++){
       const cell=g.cells[Math.floor(j*g.cells.length/k)],n=j===k-1?left:Math.floor(g.n/k);left-=n;
       const el=document.createElement('img');el.className='flyer';el.alt='';el.src=gem(c);
       const w=size*.8;
       el.style.cssText='left:'+cell.x+'px;top:'+cell.y+'px;width:'+w+'px;height:'+w+'px;margin:'+(-w/2)+'px 0 0 '+(-w/2)+'px';
       L.append(el);
       const dx=tx-cell.x,dy=ty-cell.y,len=Math.hypot(dx,dy)||1,side=(Math.random()<.5?-1:1)*len*(.18+Math.random()*.2);
       const cx=dx/2-dy/len*side,cy=dy/2+dx/len*side-size*.8,frames=[];
       for(let f=0;f<=8;f++){
         const t=f/8,u=1-t,x=2*u*t*cx+t*t*dx,y=2*u*t*cy+t*t*dy,s=t<.18?1+t*1.6:1.29-(t-.18)*.95;
         frames.push({transform:'translate('+x+'px,'+y+'px) scale('+s+') rotate('+(t*side/len*240)+'deg)',opacity:t>.92?.6:1});
       }
       once(el,frames,520+Math.random()*160,'cubic-bezier(.45,.05,.75,.45)',j*26,()=>{
         if(token!==run||settled)return;
         credit(id,n);opts.sound('collect',++picked);
       });
     }
   }
 }
 function plus(x,y,text,color,cls=''){
   const el=document.createElement('b');el.className='plus '+cls;el.textContent=text;
   el.style.cssText='left:'+x+'px;top:'+y+'px;color:'+color;
   layer().append(el);
   const w=el.offsetWidth*1.2/2+6;el.style.left=Math.max(w,Math.min(innerWidth-w,x))+'px';
   once(el,[{opacity:0,transform:'translate(-50%,-20%) scale(.4)'},{opacity:1,transform:'translate(-50%,-70%) scale(1.2)',offset:.18},
     {opacity:1,transform:'translate(-50%,-110%) scale(1)',offset:.65},{opacity:0,transform:'translate(-50%,-160%) scale(.9)'}],900);
 }

 // ---------------------------------------------------------------- show
 function announce(text,level){
   const wrap=document.querySelector('.boardWrap');if(!wrap||calm.matches)return;
   wrap.querySelectorAll('.announce').forEach(e=>e.remove());
   const el=document.createElement('div');el.className='announce lv'+level;el.innerHTML='<span>'+text+'</span>';
   wrap.append(el);
   const ms=900+level*150;
   anim(el.firstChild,[{opacity:0,transform:'translate(-50%,-50%) scale(.3) rotate(-8deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.22) rotate(3deg)',offset:.16},
     {opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(0)',offset:.3},{opacity:1,transform:'translate(-50%,-56%) scale(1)',offset:.78},
     {opacity:0,transform:'translate(-50%,-80%) scale(.85)'}],ms,'ease-out');
   setTimeout(()=>el.remove(),ms+30);
 }
 function flash(color,strength=.6){
   if(calm.matches)return;
   const el=document.createElement('div');el.className='flash';el.style.background=color;
   $('work').append(el);
   once(el,[{opacity:0},{opacity:strength,offset:.15},{opacity:0}],380);
 }
 function heat(on){
   clearTimeout(coolTimer);
   if(on)$('work').classList.add('fever');
   else coolTimer=setTimeout(()=>$('work').classList.remove('fever'),700);
 }
 function popPiece(id,label){
   const el=$('w'+id);if(!el)return;
   anim(el.firstChild,[{transform:'scale(.2)',filter:'brightness(3)'},{transform:'scale(1.45)',filter:'brightness(1.8)',offset:.45},{transform:'scale(.92)',offset:.75},{transform:'scale(1)',filter:'brightness(1)'}],460,'ease-out');
   const ring=document.createElement('i');ring.className='ring';el.append(ring);
   once(ring,[{transform:'scale(.3)',opacity:1},{transform:'scale(2.2)',opacity:0}],520);
   if(label){
     const r=el.getBoundingClientRect();
     plus(r.left+r.width/2,r.top-r.height*.45,label,'#b5470f','label');
   }
 }
 function squash(a,b){
   for(const i of [a,b]){
     const el=$('w'+board[i]?.id);
     anim(el?.firstChild,[{transform:'scale(1)'},{transform:'scale(1.18,.84)',offset:.4},{transform:'scale(.94,1.06)',offset:.75},{transform:'scale(1)'}],220);
   }
 }
 function twinkle(){
   clearTimeout(twinkleTimer);
   twinkleTimer=setTimeout(()=>{
     if(!opts||$('work').hidden)return;
     if(!busy&&!calm.matches){
       const kids=$('pieces').children,el=kids[Math.floor(Math.random()*kids.length)];
       if(el){el.classList.add('tw');setTimeout(()=>el.classList.remove('tw'),820)}
     }
     twinkle();
   },500+Math.random()*700);
 }
 function showMoves(){
   $('movesLeft').textContent=moves;
   const box=document.querySelector('#work .moves');
   box?.classList.toggle('low',moves>0&&moves<=3);
   anim(box,[{transform:'scale(1)'},{transform:'scale(1.2)',offset:.35},{transform:'scale(1)'}],240);
 }

 // ---------------------------------------------------------------- resolve
 function burst(step,depth){
   const rect=$('board').getBoundingClientRect(),s=rect.width/N,cells=[],groups=new Map();
   for(const i of step.removed){
     const t=step.before[i];
     if(t.c==null||!R[t.c])continue;
     const id=R[t.c].id,n=id===opts.site.res?2:1;
     gains[id]=(gains[id]||0)+n;moveTotal+=n;
     const cell={x:rect.left+(i%N+.5)*s,y:rect.top+(Math.floor(i/N)+.5)*s,c:PAL[t.c]};
     cells.push(cell);
     const g=groups.get(t.c)||{cells:[],n:0};g.cells.push(cell);g.n+=n;groups.set(t.c,g);
     const el=$('w'+t.id);
     if(el)anim(el.firstChild,[{transform:'scale(1)'},{transform:'scale(1.35)',filter:'brightness(1.8)',offset:.4},{transform:'scale(0)',opacity:0}],150);
   }
   combo++;best=Math.max(best,combo);
   const power=!!(step.made.length||step.fired.length);
   opts.sound(power?'power':'pop',Math.min(9,combo));
   if(!calm.matches)try{Juice.hit({cells,size:s,fired:step.fired,made:step.made,power,combo,rect,reduced:false})}catch{}
   // The largest groups say how much they brought.
   [...groups].sort((a,b)=>b[1].n-a[1].n).slice(0,2).forEach(([c,g])=>{
     const x=g.cells.reduce((a,p)=>a+p.x,0)/g.cells.length,y=g.cells.reduce((a,p)=>a+p.y,0)/g.cells.length;
     plus(x,y,'+'+g.n,INK[c],R[c].id===opts.site.res?'dbl':'');
   });
   fly(groups,s);
   if(step.fired.some(f=>f.p==='rainbow'))flash('#fff6d6',.7);
   else if(step.fired.some(f=>f.p==='bomb'))flash('#ffd27a',.4);
   if(step.fired.length||depth>=3)heat(true);
   if(depth>1){
     const el=$('comboText');el.textContent=depth+'연쇄!';el.className='c'+Math.min(5,depth);
     anim(el,[{opacity:0,transform:'translate(-50%,-30%) scale(.4)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.2)',offset:.25},{opacity:0,transform:'translate(-50%,-110%) scale(.9)'}],620);
   }
 }
 async function cascade(res,token){
   combo=0;let depth=0;
   for(const step of res.steps){
     if(token!==run)return depth;
     depth++;burst(step,depth);await wait(130);
     const dt=Math.max(170,215-6*depth);layout(step.after,step.before,dt);
     if(step.made.length){
       opts.sound('make');
       step.made.slice(0,3).forEach(i=>{const id=step.before[i].id;popPiece(id,POWER[step.after.find(t=>t.id===id)?.p])});
     }
     await wait(dt);
   }
   if(res.shuffled){opts.sound('shuffle');const before=res.steps.at(-1)?.after||board;layout(res.board,before,300);await wait(300)}
   return depth;
 }
 function praise(depth,duet){
   if(depth>=3&&!(duet&&depth<4)){
     const lv=Math.min(7,depth);
     announce(PRAISE[lv],lv>=6?4:lv>=4?3:2);opts.sound('cheer',lv-2);
   }else if(moveTotal>=16&&!duet){announce('와르르!',2);opts.sound('cheer',1)}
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
   const token=run,prev=board,res=Puzzle.resolve(prev,a,b,COLORS);
   if(!res){
     opts.sound('invalid');
     const tmp=prev.slice();[tmp[a],tmp[b]]=[tmp[b],tmp[a]];
     layout(tmp,prev,100);await wait(100);layout(prev,tmp,110);await wait(110);
     busy=false;hint(false);return;
   }
   moves--;showMoves();opts.sound('swap');
   layout(res.swapped,prev,120);squash(a,b);await wait(120);
   const duet=res.steps[0]?.duet;
   if(duet){
     opts.sound('duet',duet.rainbow?2:1);heat(true);
     announce(duet.title||'합주!',duet.rainbow?4:3);flash(duet.rainbow?'#fff6d0':'#ffffff',duet.rainbow?.75:.5);
     if(!calm.matches)try{Juice.duet({rect:$('board').getBoundingClientRect(),a:duet.a,b:duet.b,marks:duet.marks,rainbow:duet.rainbow})}catch{}
     await wait(duet.rainbow?420:240);
   }
   moveTotal=0;
   const depth=await cascade(res,token);
   if(token!==run)return;
   board=res.board;
   praise(depth,!!duet);heat(false);
   if(moves<=0){await finale(token);if(token===run)finish();return}
   busy=false;
   if(moves===5)tip('손길이 다섯 번 남았어요. 특수 조각을 터뜨려 한꺼번에 모아 봐요!');
   if(moves===3)tip('마지막 세 번! 남은 특수 조각은 끝날 때 축복으로 한꺼번에 터져요.');
   hint(false);
 }
 // The last move is followed by a blessing: a few plain pieces turn special,
 // then every special left on the board goes off, one after another.
 async function finale(token){
   if(token!==run)return;
   await wait(260);
   announce('마무리 축복!',4);opts.sound('bonus');heat(true);flash('#fff3b0',.5);
   await wait(700);
   const rect=$('board').getBoundingClientRect(),s=rect.width/N,kinds=['row','col','bomb'];
   const plain=board.map((t,i)=>t.p?-1:i).filter(i=>i>=0);
   board=board.slice();
   for(let k=0;k<BLESS&&plain.length;k++){
     if(token!==run)return;
     const i=plain.splice(Math.floor(Math.random()*plain.length),1)[0];
     board[i]={...board[i],p:kinds[Math.floor(Math.random()*kinds.length)]};
     layout(board);popPiece(board[i].id);opts.sound('make');
     if(!calm.matches)try{Juice.hit({cells:[{x:rect.left+(i%N+.5)*s,y:rect.top+(Math.floor(i/N)+.5)*s,c:1}],size:s,made:[i],power:true,combo:3,rect})}catch{}
     await wait(320);
   }
   moveTotal=0;
   for(let n=0;n<12;n++){
     if(token!==run)return;
     const list=board.map((t,i)=>t.p?i:-1).filter(i=>i>=0);
     if(!list.length)break;
     const res=Puzzle.use(board,list[Math.floor(Math.random()*list.length)],'hammer',COLORS);
     if(!res)break;
     await cascade(res,token);
     board=res.board;
     await wait(140);
   }
   if(token!==run)return;
   if(moveTotal)announce('+'+moveTotal+' 축복!',3);
   heat(false);
   await wait(700);
 }
 function tip(t){$('workTip').textContent=t}
 function finish(){
   clearHint();clearTimeout(twinkleTimer);busy=true;
   const token=run;
   // Let pieces still in the air land before the tally.
   setTimeout(()=>{if(token===run)tally()},calm.matches?0:620);
 }
 function tally(){
   settled=true;
   for(const r of R){const n=(gains[r.id]||0)-(shown[r.id]||0);if(n)credit(r.id,n)}
   const total=Object.values(gains).reduce((a,b)=>a+b,0),stars=!total?0:total>=170?3:total>=110?2:1;
   opts.sound(total?'finish':'tap');
   const title=stars===3?'넘치도록 모았어요!':stars===2?'풍성하게 모았어요!':'오늘의 일 끝!';
   const box=document.createElement('div');box.className='workDone';
   box.innerHTML='<div><div class="stars"><i></i><i></i><i></i></div><h2>'+title+'</h2><p>'+opts.site.name+'에서 모은 재료예요.</p><div class="got">'+
     R.filter(r=>gains[r.id]).map(r=>'<span><img alt="" src="art/'+r.gem+'.webp"><b data-n="'+gains[r.id]+'">+0</b><small>'+r.name+'</small></span>').join('')+
     '</div><p class="total">모두 <b>'+total+'</b>개'+(best>=3?' · 최고 '+best+'연쇄!':'')+'</p><button class="big green" data-work="home">마을로 가져가기</button></div>';
   $('work').append(box);
   anim(box.firstChild,[{transform:'scale(.7)',opacity:0},{transform:'scale(1.04)',opacity:1,offset:.7},{transform:'none'}],380);
   box.querySelectorAll('.got span').forEach((el,i)=>{
     anim(el,[{transform:'scale(0) rotate(-12deg)',opacity:0},{transform:'scale(1.2) rotate(4deg)',opacity:1,offset:.6},{transform:'none'}],380,'ease-out',260+i*120);
     const b=el.querySelector('b'),n=+b.dataset.n,t0=performance.now()+260+i*120;
     const tick=now=>{const k=Math.max(0,Math.min(1,(now-t0)/600));b.textContent='+'+Math.round(n*(1-Math.pow(1-k,3)));if(k<1&&box.isConnected)requestAnimationFrame(tick)};
     if(calm.matches)b.textContent='+'+n;else requestAnimationFrame(tick);
   });
   const lift=i=>i===1?'translateY(-.4em) ':'';
   box.querySelectorAll('.stars i').forEach((el,i)=>{
     if(i>=stars)return;
     setTimeout(()=>{
       if(!box.isConnected)return;
       el.classList.add('on');opts.sound('star',i+1);
       anim(el,[{transform:lift(i)+'scale(2.2) rotate(-40deg)',opacity:0},{transform:lift(i)+'scale(1.15)',opacity:1,offset:.6},{transform:lift(i)+'scale(1)'}],360);
       const r=el.getBoundingClientRect();opts.celebrate(r.left+r.width/2,r.top+r.height/2,60);
     },calm.matches?0:520+i*300);
   });
   if(total)setTimeout(()=>{if(box.isConnected)opts.celebrate(innerWidth/2,innerHeight*.4,140)},calm.matches?0:520+stars*300);
 }
 function home(){
   const box=document.querySelector('.workDone');box&&box.remove();
   run++;clearTimeout(twinkleTimer);clearTimeout(coolTimer);$('work').classList.remove('fever');
   $('flyLayer')?.replaceChildren();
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
 // The glow layers reach past the screen edge. Nothing here may scroll, or
 // the board would slide out from under the finger.
 for(const el of [$('work'),$('game')])el?.addEventListener('scroll',()=>{if(el.scrollTop||el.scrollLeft){el.scrollTop=0;el.scrollLeft=0}},{passive:true});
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
   run++;opts=o;R=o.res;$('work').scrollTop=$('work').scrollLeft=0;gains={};shown={};moves=MOVES;combo=0;best=0;picked=0;busy=false;sel=-1;settled=false;
   $('siteName').textContent=o.site.name;$('siteLine').textContent=o.site.line+' · '+R.find(r=>r.id===o.site.res).name+' ×2';
   $('movesLeft').textContent=moves;document.querySelector('#work .moves')?.classList.remove('low');
   $('work').classList.remove('fever');layer().replaceChildren();
   if(!$('cells').children.length)$('cells').innerHTML='<i></i>'.repeat(N*N);
   tip('같은 재료 셋을 한 줄로 맞추면 그만큼 가져가요. 넷이면 줄무늬, 다섯이면 무지개! 실패는 없어요.');
   board=Puzzle.create(COLORS);$('pieces').replaceChildren();layout(board);gainBar();
   window.addEventListener('keydown',onKey);
   anim($('board'),[{transform:'scale(.85)',opacity:.3},{transform:'none',opacity:1}],300);
   // Pieces drop in row by row.
   [...$('pieces').children].forEach(el=>{
     const i=+el.dataset.i,row=Math.floor(i/N);
     anim(el.firstChild,[{transform:'translateY(-'+(120+row*40)+'%) scale(.6)',opacity:0},{transform:'translateY(8%) scale(1.05)',opacity:1,offset:.75},{transform:'none'}],420,'ease-out',(N-1-row)*45+(i%N)*12);
   });
   hint(false);twinkle();
 }
 globalThis.HavenWork={start};
})();
