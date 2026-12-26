// 일터 — a gathering puzzle on the shared 7×7 engine. Every matched tile is
// brought home; the chosen site's material counts double even on a failed challenge.
// Every completed round ends with a blessing that fires all remaining
// specials. The free gathering mode also creates two bonus powers.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const N=7,COLORS=6,MOVES=20,BLESS=2,FLYERS=12;
 // effects.js palette rows for wood, stone, wheat, fruit, water, flower.
 // The lit pieces are ready before the first match.
 if(globalThis.Image)for(const k of ['plank','stone','p9','apple','tile3','flower'])(new Image).src='art/lit-'+k+'.webp';
 if(globalThis.Image)for(const k of ['0','1','2','3','4','5','ice','rainbow','bolt'])(new Image).src='art/stream-'+k+'.webp';
 const PAL=[5,6,1,0,3,7],INK=['#d9731f','#6f8fb0','#e0a100','#f0394f','#1f9fe8','#f0529f'];
 const POWER={butterfly:'소망나비!',prism:'별 프리즘!',row:'줄무늬 조각!',col:'줄무늬 조각!',bomb:'폭죽 조각!',rainbow:'무지개 조각!'};
 const PRAISE=['','','','좋아요!','멋져요!','대단해요!','굉장해요!','넘치는 복!'];
 const LAST_TIP='마지막 손길이에요. 연쇄가 끝날 때까지 지켜봐요!';
 const FINALE_TIP='남은 특수 조각이 터져요! 모은 재료도 모두 가져가요.';
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const wait=ms=>new Promise(ok=>setTimeout(ok,calm.matches?1:hurry?ms*.4:ms));
 const pos=i=>'translate3d('+(i%N)*100+'%,'+Math.floor(i/N)*100+'%,0)';
 let R=null,board=[],moves=0,gains={},shown={},busy=false,sel=-1,hintTimer=0,twinkleTimer=0,coolTimer=0,
   opts=null,combo=0,best=0,pointer=null,picked=0,moveTotal=0,run=0,settled=false,
   // Moves left over from a mission: already spent on the party, and whether
   // a tap has asked it to go faster.
   spare=0,party=false,hurry=false;

 // The terrain stays in place. Letters travel with the tile ID, including
 // through gravity, power upgrades and a reshuffle. Animation and scoring
 // consume the same immutable steps as ordinary gathering.
 const challenges=[
   {name:'깨어나는 샘',res:'water',moves:10,ice:[0,2,4,6,9,11,16,18,24,30,32,37,39,42,44,46,48],need:22,
    tip:'파란 칸 위에서 조각을 맞추면 얼음이 녹아요.'},
   {name:'우물가 돌다리',res:'stone',moves:11,ice:[8,9,11,12,15,16,17,18,19,29,30,31,32,33,36,40],need:28,
    tip:'얼음을 녹이면서 돌도 모아요. 돌 하나가 두 개로 쌓여요.'},
   {name:'토실이의 편지',res:'wheat',moves:11,mail:[0,2,4,6,8,10,12],need:34,
    tip:'편지 조각을 맞추거나 맨 아래 줄까지 내려 보내요.'},
   {name:'첫 수확 잔치',res:'fruit',moves:12,powers:3,need:34,
    tip:'넷 이상 또는 ㄱ·ㅗ 모양으로 맞춰 특수 조각을 만들어요.'},
   {name:'한겨울 숲길',res:'wood',moves:10,ice:[1,5,9,11,15,19,29,33,37,39,43,47],thick:[0,3,6,17,24,31,42,45,48],
    tip:'진한 파란 칸은 두 겹이에요. 같은 자리에서 두 번 맞춰요.'},
   {name:'꽃씨 배달부',res:'flower',moves:11,mail:[0,2,4,6,15,19],ice:[7,13,14,16,24,26,30,32,38,42,48],need:44,
    tip:'편지 아래 얼음부터 녹이면 편지도 함께 내려와요.'},
   {name:'숲속 우체국',res:'wood',moves:11,mail:[1,3,5,8,12,24],thick:[0,6,22,26,38,42,48],need:42,
    tip:'두 겹 얼음 위의 편지를 맞춰 두 가지 일을 한 번에 해 봐요.'},
   {name:'별빛 언덕',res:'stone',moves:12,ice:[3,10,16,18,22,26,30,32,38,45],thick:[0,6,8,12,24,36,40,42,48],powers:4,
    tip:'특수 조각끼리 바꾸면 큰 합주가 일어나요. 얼음을 겨냥해 봐요.'},
   {name:'이삭 밭 징검돌',res:'wheat',moves:11,ice:[1,5,7,12,14,20,22,26,28,34,36,41,43,47],thick:[0,6,10,24,38,42,48],need:46,
    tip:'가장자리부터 공략해 봐요. 한 줄을 따라 번개가 닿아요.'},
   {name:'노을빛 과수원',res:'fruit',moves:12,mail:[0,1,3,5,6,14,20,24],need:46,powers:5,
    tip:'과일을 모으면서 편지를 내려요. 다섯을 맞추면 무지개가 생겨요.'},
   {name:'구름 위 옹달샘',res:'water',moves:10,ice:[8,12,15,19,29,33,36,40],thick:[0,3,6,10,16,18,22,24,26,30,32,38,42,45,48],mail:[1,2,4,5,7,13,17,20],
    tip:'겹얼음에 먼저 손을 써요. 번개는 가로와 세로로 뻗어요.'},
   {name:'마을 잔치 초대장',res:'flower',moves:11,ice:[1,5,7,13,22,26,35,41,43,47],thick:[0,6,10,15,19,24,29,33,38,42,48],mail:[2,3,4,8,12,16,18],powers:5,
    tip:'가장자리에 남은 얼음은 망치로 콕! 초대장도 모두 보내요.'},
   ...FirePath,...CloudSea.stages
 ].map((s,id)=>prepareStage({...s,moves:s.moves-(id%12>=8?2:id%12>=4?1:0),
   powers:s.powers?s.powers+Number(id%12>=5):undefined},id));
 function prepareStage(s,id){
   const layers=(s.ice?.length||0)+2*(s.thick?.length||0)+3*(s.deep?.length||0);
   const goals=[
     ['clouds','구름',s.clouds?.length],['whale','고래',s.whale],['ice','얼음',layers],['mail','편지',s.mail?.length],
     ['crates','상자',s.crates?.length],['vines','덩굴',s.vines?.length],['lamps','등불',s.lamps?.length],['clocks','시계',s.clocks?.length],
     ['need',({stone:'돌',wheat:'밀',fruit:'과일',flower:'꽃',wood:'나무',water:'물'})[s.res],s.need],
     ['powers','특수 조각 만들기',s.powers],['rockets','폭죽',s.rockets?.length],['boom','특수 조각 터뜨리기',s.boom]
   ].filter(g=>g[2]);
   return {...s,id,goals,goal:goals.map(([k,label,n])=>k==='clouds'?'구름 모두 걷기':label+' '+n+(k==='mail'?'통':k==='ice'?'겹':k==='boom'||k==='whale'?'번':'개')).join(' · ')};
 }
 // Let the first two letters teach one action each. Keep the original
 // terrain seed, reply, retry allowance and campaign ID for each lesson.
 function storyStage(raw){
   const n=raw.post.n;
   if(n>=10)return prepareStage(raw,raw.id);
   const s={id:raw.id,name:raw.name,res:raw.res,post:raw.post,moves:raw.moves,tip:raw.tip};
   if(n===0){
     s.rockets=raw.rockets;
     s.tip='반짝이는 두 조각의 자리를 바꾸면 하트가 펑!';
   }else if(n===1){
     s.ice=[10,16,17,18,23,24,25,31];
     s.tip='하늘색 칸에서 같은 조각 셋을 맞춰 얼음을 녹여요.';
   }else if(n<5){
     if(raw.rockets)s.rockets=raw.rockets.slice(0,8+n);
     else s.clouds=raw.clouds.slice(0,3+n);
     if(n===2)s.tip='마지막 한 칸이 남으면 망치로 콕 찍어요.';
     if(n===3){
       if(raw.ice)s.ice=raw.ice.slice(0,5);
       else s.mail=raw.mail.slice(0,3);
       s.tip='불꽃북이 가득 차면 톡! 피버타임이 시작돼요.';
     }
     if(n===4){
       s.need=20;
       s.tip='나비핀을 붙인 조각을 옆으로 밀면 목표까지 날아가요.';
     }
   }else{
     // Start with the two motifs drawn for this route. Introduce the
     // third concurrent objective only when the full tool belt is in play.
     let count=0;
     for(const k of ['rockets','clouds','ice','mail']){
       if(!raw[k]||count===2)continue;
       s[k]=raw[k].slice(0,k==='mail'?5:k==='clouds'?9:k==='ice'?10:13);
       if(k==='ice'&&raw.thick&&n>=7)s.thick=raw.thick.slice(0,2);
       count++;
     }
     if(count===1){
       if(raw.powers)s.powers=3;
       else if(raw.boom)s.boom=3;
       else s.need=26;
     }
     if(n===5)s.tip='두 별을 함께 터뜨리면 금빛 실도 받아요.';
     if(n===6)s.tip='번개로 가로와 세로 한 줄씩 싹 비워요!';
     if(n===7&&raw.powers)s.tip='두 목표를 모두 채우면 편지가 완성돼요.';
     if(n===8)s.tip='자석을 고르고 조각을 찍으면 같은 색이 모두 펑!';
   }
   return prepareStage(s,s.id);
 }
 function newTask(stage,grid,partner){
   const ice=Array(N*N).fill(0);
   for(const i of stage.ice||[])ice[i]=1;
   for(const i of stage.thick||[])ice[i]=2;
   for(const i of stage.deep||[])ice[i]=3;
   const letters=new Set((stage.mail||[]).map(i=>grid[i].id));
   const t={stage,ice,letters,rockets:new Set(stage.rockets||[]),left:Object.fromEntries(stage.goals.map(([k,,n])=>[k,n])),charge:firstCharge(partner),tool:''};
   if(stage.post)t.path=knotPath(stage.post);
   if(stage.clouds){t.sky=CloudSea.start(stage);CloudSea.forecast(t)}
   t.trial=Trials.start(stage,grid);
   if(t.trial)Trials.settle(t,grid,false);
   return t;
 }
 function deliver(task,grid){
   for(let i=N*(N-1);i<N*N;i++)task.letters.delete(grid[i].id);
   if(task.stage.mail)task.left.mail=task.letters.size;
 }
 function applyWave(task,step,resources,canCharge){
   const {ice,letters,left,stage}=task;
   for(const i of [...step.removed,...step.made]){
     if(ice[i]){ice[i]--;left.ice--}
     letters.delete(step.before[i].id);
   }
   deliver(task,step.after);
   if(left.need){
     const picked=step.removed.filter(i=>resources[step.before[i].c]?.id===stage.res).length;
     left.need=Math.max(0,left.need-2*picked);
   }
   for(const i of step.rockets)task.rockets.delete(i);
   if(stage.rockets)left.rockets=task.rockets.size;
   if(left.boom)left.boom=Math.max(0,left.boom-step.fired.length);
   if(left.powers)left.powers=Math.max(0,left.powers-step.made.length);
   if(task.sky)CloudSea.hit(task,step);
   if(task.trial)Trials.hit(task,step);
   if(canCharge&&step.made.length)task.charge=Math.min(cap,task.charge+1);
 }
 // The scene has a second beat on the same board. Knots hold the bucket,
 // a wing or a thread of the reply. Only show one small group at a time.
 function knotPath(post){
   const {n,branch=0}=post;
   const patterns=n<3?[[1,1,1,1]]:n<10?[[1,1,2,1],[1,2,1],[2,1,2,1]]:
     [[1,2,2,1],[2,1,2,3],[1,2,1,3,1],[2,2,3,1],[1,3,1,2,2]];
   const rows=patterns[(n+branch+Math.floor(n/5))%patterns.length].slice();
   if(n>=10&&n%5===4)rows.push(3);
   if(n>=1080)rows.push(2);
   const kind=n<2?'ribbon':['ribbon','bloom','bell'][n%3];
   return {kind,rows,total:rows.reduce((a,b)=>a+b),cleared:0,row:0,cells:[],active:false};
 }
 // Keep the original exact hit as a valid solution in all three modes.
 // The counter, flight animation and butterfly use the same footprint.
 function reached(p,i,step){
   const at=j=>j===i||(p.kind==='bell'?adjacent(i,j):p.kind==='bloom'&&i%N===j%N);
   return step.removed.some(at)||step.made.some(at);
 }
 function pathRule(p){
   if(p.kind==='bell')return '종이 있는 칸이나 상하좌우 한 칸을 터뜨려요.';
   if(p.kind==='bloom')return '분홍 세로줄 어디서든 터뜨리면 꽃이 피어요.';
   return '파란 리본 칸에서 같은 조각 셋을 맞춰요.';
 }
 const allGoals=t=>Object.values(t.left).every(n=>n===0);
 function taskWon(t){return allGoals(t)&&(!t.path||t.path.cleared===t.path.total)}
 // Find a visible swap that reaches the knots together. A miss leaves reachable
 // knots in place. If gravity or a shuffle cut the route, only the stranded
 // knots are retied. Previews use the same seekers as live play, never refills.
 function tie(t,grid,count,resources){
   const p=t.path,options=Puzzle.moves(grid);
   const order=priority(t,resources);
   const seed=t.stage.id+13*p.row+5*(t.stage.post.branch||0);
   let best=-1,plan;
   for(let i=0;i<options.length;i++){
     const m=options[(seed+i)%options.length];
     const {hit,upgrades}=Puzzle.preview(grid,m.a,m.b,COLORS,t.rockets,order);
     // Hints highlight a pair, so either drag direction should work, even
     // when the centre of a special duet depends on the destination.
     const back=Puzzle.preview(grid,m.b,m.a,COLORS,t.rockets,order);
     const span=[...hit,...upgrades.keys()].filter(i=>back.hit.has(i)||back.upgrades.has(i));
     const keep=p.cells.filter(j=>span.includes(j));
     const score=(span.length>=count?4:0)+keep.length;
     if(score<=best)continue;
     best=score;
     const to=span.filter(j=>!keep.includes(j));
     while(to.length&&keep.length<count)keep.push(to.splice((seed+keep.length)%to.length,1)[0]);
     plan={move:m,cells:keep};
     if(best===4+p.cells.length)break;
   }
   // A new ribbon can draw a butterfly away from a power-up it formerly
   // hit. Confirm the suggested move with the new targets in both directions.
   if(grid.some(tile=>tile.p==='butterfly')){
     const {a,b}=plan.move;
     while(plan.cells.length>1){
       const seek=priority({...t,path:{...p,cells:plan.cells}},resources);
       const previews=[Puzzle.preview(grid,a,b,COLORS,t.rockets,seek),Puzzle.preview(grid,b,a,COLORS,t.rockets,seek)];
       const reached=plan.cells.filter(i=>previews.every(v=>v.hit.has(i)||v.upgrades.has(i)));
       if(reached.length===plan.cells.length)break;
       plan.cells=reached;
     }
   }
   // A sole rainbow with only one tile of a colour can clear just two.
   // Carry a spare knot to the next set and include a move for it.
   const spare=count-plan.cells.length;
   if(spare)p.rows.splice(p.row,0,spare);
   p.moved=p.cells.some(i=>!plan.cells.includes(i));p.cells=plan.cells;p.hint=plan.move;
   return spare?1:0;
 }
 // Called once per accepted player action, after all chain reactions and
 // gravity. A combo can untie every knot in view, never ones still hidden.
 function finishAction(t,grid,result,resources){
   const p=t.path;
   if(!p||!allGoals(t)||taskWon(t))return 0;
   const first=!p.active;
   p.fresh=first;p.active=true;
   if(!first&&result){
     const remaining=p.cells.filter(i=>!result.steps.some(step=>reached(p,i,step)));
     p.cleared+=p.cells.length-remaining.length;
     p.cells=remaining;
   }
   if(p.cleared<p.total){
     if(!p.cells.length)p.row++;
     const extra=tie(t,grid,p.cells.length||p.rows[p.row-1],resources);
     return first?p.rows.length:extra;
   }
   return 0;
 }
 function rating(task,remaining){return !taskWon(task)?0:remaining>=4?3:remaining>=2?2:1}
 function recommend(task,grid,resources){
   if(task.path?.active)return task.path.hint;
   const goal=resources.findIndex(r=>r.id===task.stage.res);
   const moves=Trials.legal(task,Puzzle.moves(grid));
   if(task.left.powers){
     // Keep hints tied to what a player can see, without guessing the next refill.
     const makers=moves.filter(m=>m.score>3&&Puzzle.preview(grid,m.a,m.b,COLORS).upgrades.size);
     if(makers.length)return makers[0];
   }
   return Puzzle.recommend({
     board:grid,colors:COLORS,targets:priority(task,resources),sky:task.sky,rockets:task.rockets,boom:task.left.boom,ice:task.ice.flatMap((v,i)=>v?[i]:[]),wood:[],
     drops:[...task.letters],goals:task.left.need?[[goal,task.left.need/2]]:[],extra:task.trial&&((i,tile,fired)=>Trials.weight(task.trial,i,tile,fired))
   },moves);
 }

 const DRUM_MAX=8;
 function drumGain(res){
   return 1+Number(res.steps.length>1)+Number(res.steps.some(step=>step.made.length||step.fired.length));
 }
 // Reconstruct only the visible objectives for a seeker after gravity. Never
 // mutate the counters which the renderer will advance one wave at a time.
 function priority(source,resources){
   if(!source)return;
   return (grid,earlier)=>{
     let t=source;
     if(earlier.length){
       t={...source,ice:source.ice.slice(),left:{...source.left},letters:new Set(source.letters),rockets:new Set(source.rockets),
         sky:source.sky&&{...source.sky,clouds:new Set(source.sky.clouds)},trial:Trials.copy(source.trial)};
       for(const step of earlier)applyWave(t,step,resources,false);
       if(t.path?.active)t.path={...t.path,cells:t.path.cells.filter(i=>
         !earlier.some(s=>reached(t.path,i,s)))};
     }
     return grid.map(({id,c,p},i)=>[i,(t.sky?.whale===i?50:0)+(t.sky?.clouds.has(i)?11:0)+
       (t.path?.cells.includes(i)?16:0)+(t.rockets.has(i)?12:0)+(t.ice[i]?8+t.ice[i]:0)+(t.letters.has(id)?9:0)+Trials.weight(t.trial,i,grid[i])+
       (t.left.need&&resources[c]?.id===t.stage.res?4:0)+(p?t.left.boom?9:3:0)])
       .filter(([,score])=>score).sort((a,b)=>b[1]-a[1]).map(([i])=>i);
   };
 }
 const prices={hammer:1,pin:1,cross:2,magnet:2,bomb:2,shuffle:1,brush:2,clock:3,wand:3};
 const toolNames={hammer:'망치',pin:'나비핀',cross:'번개',magnet:'자석',
   bomb:'폭죽 상자',shuffle:'바람개비',brush:'무지개 붓',clock:'모래시계',wand:'별지팡이'};
 // These work on the whole round, not on a cell: press twice, or tap the board.
 const instant={shuffle:true,clock:true};
 const TOOL_SOUND={hammer:'mallet',cross:'bolt',magnet:'pull',shuffle:'shuffle'};
 const CLOCK=3;
 const toolTip={hammer:'한 칸을 콕 찍어 터뜨려요.',pin:'일반 조각에 나비를 붙여요. 옆 조각과 바꾸면 목표로 날아가요!',
   cross:'한 칸을 눌러 가로와 세로를 비워요.',magnet:'재료를 찍으면 같은 색이 모두 터져요. 무지개는 제외해요.',
   bomb:'한 칸을 찍으면 둘레 아홉 칸이 펑! 터져요.',shuffle:'한 번 더 누르면 조각을 모두 새로 섞어요.',
   brush:'찍은 재료로 가로세로 이웃을 칠해요. 칠한 조각이 바로 터져요!',clock:'한 번 더 누르면 손길이 '+CLOCK+'번 늘어요.',
   wand:'고른 조각을 무지개 조각으로 바꿔요. 옆 조각과 바꾸면 그 재료가 모두 펑!'};
 let task=null,kit=null,pair=null;
 // 퍼즐 도우미 (upgrades.js): extra moves, a bigger and fuller tool belt and
 // special pieces waiting on the board. Saved levels arrive with start().
 // The belt holds two charges until 도구 주머니 is bought; each level adds
 // one. Tools that cost more than the belt holds wait, visibly, for it.
 const BELT=2,FIRST=1;
 let help={moves:0,tools:0,sparkle:0},cap=BELT,startMoves=MOVES;
 // Story tools, by letter. The rest are drawn and packed in toolbox.js,
 // which hands the chosen few to start().
 const unlock={hammer:2,pin:4,cross:6,magnet:8};
 const firstCharge=partner=>Math.min(cap,FIRST+Number(partner?.boost==='tool')+help.tools);
 function kitFor(stage,state){
   const n=state&&globalThis.SomangPace?.veteran(state)?Infinity:
     stage?.post?.n??(stage?Infinity:state?.post?.cleared??Infinity);
   return {tools:Object.keys(prices).filter(k=>n>=unlock[k]),drum:n>=3,thread:n>=5,
     simple:n<8,first:stage?.post?.n===0,focusGoal:!!stage?.post&&n<8};
 }
 let lesson=kitFor(null,null);
 // 불꽃북: normal swaps fill it. Full, one press starts a fever. For a few
 // seconds every tap on the board is a stroke of the drum that costs no move,
 // and three strokes together end it.
 const FEVER=5,FEVER_TIME=9;
 let rhythm=2,fever=null,next=null,encore=-1,roundFired=0,roundRockets=0,roundBest=0;
 function updateMeter(){
   const el=$('burstBtn'),full=lesson.drum&&rhythm===DRUM_MAX&&!fever;
   el.style.setProperty('--energy',(fever?Math.max(0,fever.time/FEVER_TIME):rhythm/DRUM_MAX)*100+'%');
   el.classList.toggle('ready',full);el.classList.toggle('onFire',!!fever);
   el.querySelector('small').textContent=fever?fever.left+'번':full?'톡!':rhythm+' / '+DRUM_MAX;
   el.setAttribute('aria-label',full?'불꽃북 · 누르면 피버타임':'불꽃북 충전 '+rhythm+' / '+DRUM_MAX);
 }
 // The strokes still in hand and the time to spend them, over the board.
 function drawFever(){
   let map=document.querySelector('.feverBar');
   if(!fever){map?.remove();$('beatMap').replaceChildren();return}
   if(!map){
     map=document.createElement('div');map.className='feverBar';map.innerHTML='<span>'+'<b></b>'.repeat(FEVER)+'</span><i></i>';
     document.querySelector('.boardWrap').append(map);
     anim(map,[{transform:'translate(-50%,-50%) scale(.3)'},{transform:'translate(-50%,-50%) scale(1.15)',offset:.6},{transform:'translate(-50%,-50%)'}],320)
   }
   map.querySelectorAll('b').forEach((el,i)=>el.classList.toggle('used',i>=fever.left));
   map.querySelector('i').style.transform='scaleX('+Math.max(0,fever.time/FEVER_TIME)+')';
   updateMeter()
 }
 // What is worth hitting now: visible goals and special pieces, never future drops.
 const worth=()=>board.map((t,i)=>1+12*!!task?.path?.cells.includes(i)+5*!!t.p+6*!!task?.ice[i]+CloudSea.weight(task?.sky,i)+
   7*!!task?.rockets.has(i)+5*!!task?.letters.has(t.id)+3*!!(task?.left.need&&R[t.c]?.id===task.stage.res)+
   (pair&&!pair.done&&pair.first!==i&&pair.cells.includes(i)?6:0));
 // A stroke is felt at once, also while the last one is still bursting.
 function stroke(i){
   if(!fever?.on||fever.queue.length>=fever.left)return;
   fever.queue.push(i);opts.sound('beat',1+(fever.left+fever.queue.length)%3);
   if(calm.matches)return;
   const el=document.createElement('u');el.className='stroke';el.style.cssText='left:'+i%N*100/N+'%;top:'+Math.floor(i/N)*100/N+'%';
   $('beatMap').append(el);once(el,[{transform:'scale(.5)',opacity:1},{transform:'scale(2.3)',opacity:0}],300);
   anim($('board'),[{transform:'scale(1)'},{transform:'scale(.985)',offset:.3},{transform:'scale(1)'}],130)
 }
 async function startFever(){
   if(busy||pointer||!opts||!lesson.drum||fever||moves<=0)return;
   if(rhythm<DRUM_MAX){tip('조각을 맞추면 북이 차요. 가득 차면 톡! 피버타임이에요.');return}
   clearHint();choose(-1);markTool(-1);next=null;busy=true;moveTotal=0;kit.tool='drum';drawKit();
   const token=run;fever={left:FEVER,time:FEVER_TIME,queue:[],on:false};
   $('work').classList.add('feverTime');heat(true);drawFever();
   opts.sound('fever');announce('피버타임!',4,900);flash('#ffb52e',.55);tip('판을 마구 두드려요! 손길은 줄지 않아요.');
   await wait(260);
   if(token!==run)return;
   fever.on=true;let last=performance.now(),res=null;
   while(fever.left>0&&(fever.time>0||fever.queue.length)&&!(task&&taskWon(task))){
     const t=performance.now();
     if(!fever.queue.length){fever.time-=Math.min(.1,(t-last)/1000);last=t;drawFever();await new Promise(ok=>setTimeout(ok,30));if(token!==run)return;continue}
     const i=fever.queue.shift();fever.left--;drawFever();moveTotal=0;
     res=Puzzle.beat(board,i,COLORS,task?.rockets,priority(task,R));
     const depth=await cascade(res,token,i);
     if(token!==run)return;
     board=res.board;praise(depth,false);if(task)updateTask(res);
     last=performance.now()
   }
   fever.on=false;fever.left=0;fever.time=0;fever.queue=[];drawFever();
   if(!(task&&taskWon(task))){res=await lastStrokes(token);if(token!==run)return}
   fever=null;rhythm=0;drawFever();updateMeter();$('work').classList.remove('feverTime');heat(false);
   kit.tool='';drawKit();
   if(task)return endTurn(res);
   busy=false;hint(false);tip('피버타임 끝! 조각을 맞춰서 북을 또 채워 봐요.')
 }
 // Three strokes at once to finish with, in the shape that hits the most. An
 // invited neighbour plays along, and the shape is the one they love.
 async function lastStrokes(token){
   const guest=opts.guest&&encore<0?opts.guest:null,values=worth(),marks=[];
   while(marks.length<3)marks.push(HavenConcert.suggest(marks,values,guest?.kind));
   const beat=Puzzle.scoreBeat(marks),res=Puzzle.drum(board,marks,COLORS,task?.rockets,priority(task,R)),rect=$('board').getBoundingClientRect();
   if(guest)encore=guest.i;moveTotal=0;
   if(!calm.matches){
     const banner=document.createElement('div');
     banner.className='beatRibbon '+beat.kind;
     banner.innerHTML=(opts.img?.(guest?guest.face:'drum')||'')+'<span>'+(guest?'♥ ':'')+beat.title+'!</span>';
     $('work').append(banner);
     banner.style.top=rect.top+rect.height*(beat.focus<21 ? .81 : .16)+'px';
     banner.style.left=rect.left+rect.width/2+'px';
     once(banner,[{opacity:0,transform:'translate(-50%,-50%) scale(.45) rotate(-11deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.05)',offset:.18},{opacity:1,transform:'translate(-50%,-54%)',offset:.68},{opacity:0,transform:'translate(-50%,-95%) scale(.9)'}],900);
     Juice.concert?.({rect,marks:marks.slice(),...beat});
     Juice.salvo?.({rect,marks:marks.slice(),size:rect.width/N,finale:false})
   }
   opts.sound('beat',3);await wait(280);
   if(run!==token)return;
   const depth=await cascade(res,token,beat.focus);
   if(run!==token)return;
   board=res.board;praise(depth,false);return res
 }

 function taskIcon(k){
   if(k==='clouds')return '<i class="skyPuff"></i>';
   if(k==='whale')return '<i class="goalWhale"></i>';
   if(k==='rockets')return '<i class="sparkBadge"></i>';
   if(k==='boom')return '<i class="sparkStar">✦</i>';
   if(k==='mail')return '<i class="letterStamp"></i>';
   if(k==='crates'||k==='vines'||k==='lamps'||k==='clocks')return '<i class="trialIcon '+k+'"></i>';
   const src=k==='ice'?'ice.svg':k==='need'?R.find(r=>r.id===task.stage.res).gem+'.webp':'gem-rainbow.webp';
   return '<img alt="" src="art/'+src+'">';
 }
 function knotAction(){
   return ['두레박 올리기','날개 펼치기','목소리 따라가기','사과 나누기','꽃방석 꿰매기',
     '발자국 잇기','날개 자국 재기','돌 틈 열기','식탁 차리기','잼 자국 찾기'][task.stage.post.n]||task.scene.action;
 }
 function knotTip(){
   const p=task.path;
   if(p.fresh)return '손길 +'+p.rows.length+'! '+pathRule(p);
   if(p.kind==='bell')return p.moved?'종이 옮겨 갔어요. 바로 옆 칸을 노려요!':
     p.cells.length>1?'종 바로 옆에서 맞춰도 딸랑! 여러 종을 울려요.':pathRule(p);
   if(p.kind==='bloom')return p.moved?'새로 빛나는 분홍 세로줄에 꽃을 피워요!':
     new Set(p.cells.map(i=>i%N)).size>1?'가로로 길게 맞춰 여러 꽃을 함께 피워요!':pathRule(p);
   if(p.moved)return '리본이 옮겨 갔어요. 새로 빛나는 칸에서 맞춰요!';
   if(p.cells.length>1)return '리본을 한꺼번에 풀 수 있어요. 어느 줄일까요?';
   if(p.cleared&&task.stage.post.n===0)return ['','줄이 팽팽해졌어. 리본 하나 더 풀어 줄래?','두레박이 보여! 조금만 더 당겨 줘.','마지막 리본이야! 안에서 뭔가 반짝여.'][p.cleared];
   if(p.total-p.cleared===1)return '마지막 리본이에요. 빛나는 칸을 터뜨려요!';
   return lesson.tools.length?'리본 칸을 맞춰요. 망치나 연쇄로도 풀려요!':'파란 리본이 달린 칸에서 조각을 맞춰요.';
 }
 function drawKnots(){
   const p=task.path;
   if(!p?.active)return;
   let row=$('knotMarks');
   if(!row){
     row=document.createElement('div');row.id='knotMarks';row.className=p.kind;row.setAttribute('aria-hidden','true');
     $('board').append(row);
   }
   const sig=p.cleared+':'+p.cells.join(',');
   if(row.dataset.at===sig)return;
   row.dataset.at=sig;
   const rain=p.kind==='bloom'?[...new Set(p.cells.map(i=>i%N))]
     .map(x=>'<b style="left:'+x*100/N+'%"></b>').join(''):'';
   row.innerHTML=p.cells.map(i=>'<i style="left:'+i%N*100/N+'%;top:'+Math.floor(i/N)*100/N+'%"><u></u></i>').join('')+rain;
 }
 // A freed ribbon flies to the letter once, even across a long cascade.
 function releaseKnots(step){
   const marks=$('knotMarks')?.children;
   if(!marks)return;
   task.path.cells.forEach((cell,index)=>{
     const mark=marks[index];
     if(!mark||mark.style.visibility||!reached(task.path,cell,step))return;
     mark.style.visibility='hidden';
     if(calm.matches)return;
     const end=$('trailGoals').querySelector('.knotIcon')?.getBoundingClientRect();
     if(!end)return;
     const rect=mark.firstChild.getBoundingClientRect(),tag=document.createElement('i');
     tag.className='knotIcon '+task.path.kind;
     tag.style.cssText='position:absolute;left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px';
     layer().append(tag);
     const dx=end.left-rect.left+(end.width-rect.width)/2,dy=end.top-rect.top+(end.height-rect.height)/2;
     once(tag,[{transform:'rotate(-11deg)'},{transform:'translateY(-80%) scale(1.65) rotate(16deg)',offset:.28},
       {transform:'translate('+dx+'px,'+dy+'px) scale(.7) rotate(-12deg)'}],495,'ease-in-out',index*45);
   });
 }
 function goalHTML(){
   const p=task.path;
   if(p?.active)return '<span class="questCount knotGoal '+p.kind+(taskWon(task)?' met':'')+'"><i class="knotIcon '+p.kind+'"></i><span>'+knotAction()+'</span><b>'+p.cleared+'/'+p.total+'</b></span>';
   return task.stage.goals.map(([k,label,n])=>
     '<button type="button" data-goal="'+k+'" aria-label="'+label+' · 모으는 법" class="questCount'+(!task.left[k]?' met':FRESH.includes(k)&&globalThis.FirstSteps?.has('goal-'+k)===false?' new':'')+'">'+taskIcon(k)+
     '<span>'+(k==='powers'?'만들기':k==='boom'?'터뜨리기':label)+'</span><b>'+
     (k==='clouds'?(task.left[k]?task.left[k]+'칸':'맑음'):k==='vines'?(task.left[k]?task.left[k]+'칸':'끝'):(n-task.left[k])+'/'+n)+'</b></button>').join('');
 }
 // A tap on a goal shows how it is gathered and where it is on the board.
 const FRESH=['whale','boom','powers','clouds','mail','lamps','vines','clocks','crates'];
 function explain(k){
   const at=document.querySelector('#trailGoals [data-goal="'+k+'"]');if(!at||!globalThis.GoalHelp)return;
   const t=task,res=R.find(r=>r.id===t.stage.res),need=k==='need',c=need?R.indexOf(res):k==='lamps'?[...t.trial.lamps.values()][0]??0:0,other=COLORS_OF.find(j=>j!==c);
   const [name,text]=need?[res.name,res.name+' 조각 셋을 맞추면 모여요.\n하나에 두 개씩 쌓여요!']:k==='ice'&&t.stage.deep?.length?[GoalHelp.HOW.ice[0],Trials.RULES.deep[1]]:k==='vines'&&t.stage.grow?[GoalHelp.HOW.vines[0],'덩굴이 감긴 칸을 터뜨려요.\n못 풀면 점선 칸으로 자라요!']:GoalHelp.HOW[k];
   const cells=board.flatMap((v,i)=>(need?v.c===c:k==='whale'?t.sky.whale===i:k==='clouds'?t.sky.clouds.has(i):k==='ice'?t.ice[i]:k==='rockets'?t.rockets.has(i):k==='mail'?t.letters.has(v.id):
     k==='crates'?v.box:k==='vines'?t.trial.vines.has(i):k==='lamps'?t.trial.lamps.has(i):k==='clocks'?t.trial.clocks.has(v.id):k==='boom'?v.p:false)?[i]:[]);
   GoalHelp.show({host:$('work'),at:$('board'),title:name+(t.left[k]?' <small>'+t.left[k]+(k==='clouds'||k==='vines'?'칸':k==='mail'?'통':k==='boom'||k==='whale'?'번':'개')+' 남았어요</small>':''),text,pic:GoalHelp.demo(k,gem(c),gem(other)),cells:busy?null:cells,board:$('board')});
   globalThis.FirstSteps?.learn('goal-'+k);at.classList.remove('new')
 }
 const COLORS_OF=[1,3,2,0];
 function mountTask(){
   const stage=task.stage;
   $('work').classList.add('trailWork');
   $('work').classList.toggle('fireWork',!!stage.rockets||!!task.sky);
   $('work').classList.toggle('skyWork',!!task.sky);
   if(task.sky?.whale>=0){
     const whale=document.createElement('div');
     whale.id='skyWhale';whale.setAttribute('aria-hidden','true');
     if(stage.id===35)whale.className='royal';
     whale.innerHTML='<i></i>';
     $('board').append(whale);
   }
   const info=stage.post;
   if(info){
     // Freeze the scene here. Collecting the reward advances the saved story
     // before this screen closes, and can reset the player's chosen reply.
     task.scene=info.scene||StoryMoments.at(info.n,info.branch);
     $('work').classList.add('storyWork');
     $('siteName').innerHTML=opts.img(info.letter.face,'sceneFace',info.letter.name)+'<span>'+task.scene.title+'</span>';
   }else $('siteName').textContent=(stage.id%12+1)+'. '+stage.name;
   $('siteLine').textContent=(info?info.letter.island:opts.site.name)+' · '+R.find(r=>r.id===stage.res).name+' ×2';
   $('movesLeft').textContent=moves;
   $('gainBar').insertAdjacentHTML('afterend','<div id="trailGoals" aria-live="polite"></div>');
   if(info&&!lesson.first)callOut(info,task.scene);
   drawTask();
 }
 // The first board of a new trouble shows its face and its one rule.
 function freshNote(){
   const k=task.stage.fresh;
   return k?'<div class="freshNote"><i class="trialIcon '+k+'"></i><span><b>새로 나온 '+Trials.RULES[k][0]+'</b>'+Trials.RULES[k][1]+'</span></div>':'';
 }
 // The friend who asked says why, over the board, until the first move.
 function callOut(info,scene){
   document.querySelector('#work .storyCall')?.remove();
   const el=document.createElement('div');el.className='storyCall';
   el.innerHTML=opts.img(info.letter.face)+'<p><b>'+info.letter.name+'</b>'+scene.request+'</p>'+freshNote();whole(el);
   $('board').parentNode.append(el);
   const gone=()=>{removeEventListener('pointerdown',gone,true);removeEventListener('keydown',gone,true);el.classList.add('gone');setTimeout(()=>el.remove(),300);clearTimeout(bye);meet()};
   const token=run;
   // Something never met before shows itself once the friend has spoken.
   const meet=()=>setTimeout(()=>{
     if(token!==run||!task||busy||pointer||moves!==startMoves||!globalThis.FirstSteps||FirstSteps.on||globalThis.GoalHelp?.open)return;
     if(task.stage.fresh)FirstSteps.learn('goal-'+task.stage.fresh);
     const k=FRESH.find(k=>task.left[k]&&!FirstSteps.has('goal-'+k));if(k)explain(k)
   },420);
   setTimeout(()=>{if(!el.isConnected)return;addEventListener('pointerdown',gone,true);addEventListener('keydown',gone,true)},350);
   const bye=setTimeout(gone,task.stage.fresh?9000:5200)
 }
 function mountKit(){
   if(!lesson.tools.length)return;
   const tools=Object.entries(prices).filter(([k])=>lesson.tools.includes(k)).map(([k,cost])=>
     '<button data-work="'+k+'"'+(cost>cap?' class="needBag"':'')+' aria-label="'+toolNames[k]+(cost>cap?' · 도구 주머니를 키우면 열려요':' · 충전 '+cost+' 사용')+'">'+
     '<span class="gearIcon '+k+'"></span><strong>'+toolNames[k]+'</strong><b>'+cost+'</b></button>').join('');
   document.querySelector('.workFoot').insertAdjacentHTML('beforebegin',
     '<div id="trailTools"'+(lesson.tools.length>4?' class="many"':'')+'><div><b>'+'<i></i>'.repeat(cap)+'</b><small>도구 <u></u></small></div><nav>'+tools+'</nav></div>');
   drawKit();
 }
 function drawKit(){
   document.querySelectorAll('#trailTools i').forEach((el,i)=>el.classList.toggle('lit',i<kit.charge));
   const count=document.querySelector('#trailTools u');if(count)count.textContent=kit.charge+'/'+cap;
   document.querySelectorAll('#trailTools button').forEach(el=>{
     el.disabled=prices[el.dataset.work]<=cap&&kit.charge<prices[el.dataset.work];
     el.setAttribute('aria-pressed',kit.tool===el.dataset.work?'true':'false');
   });
 }
 function unmountTask(){
   $('trailTools')?.remove();kit=null;
   $('work').classList.remove('freeWork');
   for(const cell of $('cells').children){cell.className='';cell.removeAttribute('data-ice');delete cell.dataset.beat}
   if(!task)return;
   $('knotMarks')?.remove();
   task=null;
   $('work').classList.remove('trailWork','fireWork','skyWork','storyWork');
   $('skyWhale')?.remove();$('trialMarks')?.remove();
   $('trailGoals').remove();
 }
 function drawTask(){
   const html=goalHTML(),goals=$('trailGoals');
   if(goals.innerHTML!==html){
     const text=[...goals.children].map(e=>e.textContent);
     goals.innerHTML=html;
     if(!calm.matches)[...goals.children].forEach((e,i)=>{
       if(text[i]&&text[i]!==e.textContent)anim(e,[{transform:'scale(1.06)',filter:'brightness(1.5)'},{transform:'none',filter:'none'}],320);
     });
   }
   for(let i=0;i<N*N;i++){
     const el=$('cells').children[i],v=task.ice[i];
     el.classList.toggle('fuse',task.rockets.has(i));
     if(task.sky){
       el.classList.toggle('cloud',task.sky.clouds.has(i));
       el.classList.toggle('forecast',i===task.sky.forecast);
       el.classList.toggle('whaleHere',i===task.sky.whale);
     }
     if(v===Number(el.dataset.ice||0))continue;
     if(el.dataset.ice&&!calm.matches)anim(el,[{filter:'brightness(1.3)'},{filter:'none'}],410);
     if(v)el.dataset.ice=v;else el.removeAttribute('data-ice');
   }
   const whale=$('skyWhale');
   if(whale){
     whale.hidden=task.sky.whale<0;
     if(!whale.hidden)whale.style.transform=pos(task.sky.whale);
   }
   if(task.trial)drawTrial();
   drawKit();
   drawKnots();
   if(task.tool==='drum')return;
   if(busy&&moves===0&&!taskWon(task)){tip(LAST_TIP);return}
   if(task.tool)tip(toolTip[task.tool]);
   else if(taskWon(task))tip(task.scene?arrival():'모두 해냈어요! 모은 재료를 가지고 마을로 돌아가요.');
   else if(task.path?.active)tip(knotTip());
   else if(lesson.tools.length&&moves<=2&&task.charge)tip('도구는 손길을 쓰지 않아요. 마지막 손길 전에 써 보세요!');
   else if(lesson.drum&&rhythm===DRUM_MAX&&moves>0)tip('불꽃북이 가득 찼어요! 북을 톡 누르면 피버타임!');
   else if(pair?.left)tip('남은 별을 '+pair.left+'수 안에 맞혀요! 망치와 불꽃북도 쓸 수 있어요.');
   else if(moves===startMoves)tip((task.stage.post?.help?'응원 +'+task.stage.post.help+'! ':'')+task.stage.tip);
   else if(task.path&&allGoals(task))tip(knotAction()+' 준비 중…');
   else if(task.scene&&task.stage.goals.some(([k])=>!task.left[k]))tip(friendHint());
   else if(task.left.whale)tip('고래가 있는 칸을 터뜨려요! 특수 조각과 함께라면 한 번에 2!');
   else if(task.left.clouds)tip('남은 구름 '+task.left.clouds+'칸을 걷어 내요. 구름을 놓치면 점선 칸에 하나 더 생겨요.');
   else if(task.left.rockets)tip('빨간 폭죽이 있는 칸을 터뜨리세요. 옆 폭죽도 따라 터져요!');
   else if(task.left.vines||task.left.lamps||task.left.clocks||task.left.crates)tip(Trials.RULES[task.left.clocks?'clocks':task.left.crates&&!task.left.vines?'crates':task.left.vines?task.trial.grow?'grow':'vines':'lamps'][1]);
   else if(task.left.boom)tip('특수 조각을 맞추거나 도구로 터뜨리세요. 두 개를 맞바꾸면 더 강해요!');
   else if(task.left.mail)tip('편지 조각을 맞추거나 맨 아래 줄까지 내리면 배달돼요.');
   else if(task.left.ice)tip(task.ice.some(v=>v>1)?'얼음에 적힌 숫자만큼 같은 자리에서 맞춰요.':'하늘색 칸에서 조각을 맞춰 남은 얼음을 녹여요.');
   else if(task.left.powers)tip('넷 이상, ㄱ 또는 ㅗ 모양으로 맞춰 특수 조각을 만들어요.');
   else tip(R.find(r=>r.id===task.stage.res).name+' 조각을 '+Math.ceil(task.left.need/2)+'개 더 맞춰요. 하나에 두 개씩 모여요!');
 }
 // A clock wears its number. Three moves before it rings it turns red.
 function wind(el,id){
   const n=task.trial.clocks.get(id);
   if(n){el.dataset.clock=n;el.classList.toggle('late',n<3)}
   else if(el.dataset.clock){delete el.dataset.clock;el.classList.remove('late')}
 }
 function drawTrial(){
   const t=task.trial;
   let el=$('trialMarks');
   if(!el){el=document.createElement('div');el.id='trialMarks';el.setAttribute('aria-hidden','true');$('board').append(el)}
   const at=i=>'left:'+i%N*100/N+'%;top:'+Math.floor(i/N)*100/N+'%';
   const sig=[...t.vines,'n',t.next,'l',...t.lamps.keys()].join();
   if(el.dataset.at!==sig){
     el.dataset.at=sig;
     el.innerHTML=[...t.vines].map(i=>'<i class="vine" style="'+at(i)+'"></i>').join('')+
       (t.next>=0?'<i class="sprout" style="'+at(t.next)+'"></i>':'')+
       [...t.lamps].map(([i,c])=>'<i class="lamp" style="'+at(i)+'"><img alt="" src="'+gem(c)+'"></i>').join('');
   }
   for(const p of $('pieces').children)wind(p,+p.id.slice(1));
 }
 // Cut ropes drop away and a lit lamp glows once.
 function freed(ropes,lamps){
   if(calm.matches)return;
   const t=task.trial,leave=(i,cls,frames)=>{
     const el=document.createElement('i');el.className=cls+' gone';el.style.cssText='left:'+i%N*100/N+'%;top:'+Math.floor(i/N)*100/N+'%';
     $('board').append(el);once(el,frames,430);
   };
   for(const i of ropes)if(!t.vines.has(i))leave(i,'vine',[{transform:'none',opacity:1},{transform:'translateY(45%) scale(1.15) rotate(14deg)',opacity:0}]);
   for(const i of lamps)if(!t.lamps.has(i))leave(i,'lampGlow',[{transform:'scale(.5)',opacity:1},{transform:'scale(2.1)',opacity:0}]);
 }
 function canAim(i){
   return i>=0&&i<N*N&&!(board[i].box&&['magnet','brush','pin','wand'].includes(kit.tool))&&!((kit.tool==='magnet'||kit.tool==='brush')&&board[i].p==='rainbow'||(kit.tool==='pin'||kit.tool==='wand')&&board[i].p);
 }
 function inRange(i,j){
   if(!canAim(i))return false;
   if(instant[kit.tool])return true;
   if(kit.tool==='magnet')return board[i].c===board[j].c&&board[j].p!=='rainbow';
   if(kit.tool==='bomb')return Math.abs(i%N-j%N)<=1&&Math.abs(Math.floor(i/N)-Math.floor(j/N))<=1;
   if(kit.tool==='brush')return Puzzle.brushCells(i).includes(j);
   return i===j||kit.tool==='cross'&&(i%N===j%N||Math.floor(i/N)===Math.floor(j/N));
 }
 function markTool(i){
   if(!kit)return;
   // The pieces it would reach lift a little; nothing is drawn under them.
   for(let j=0;j<N*N;j++){
     const on=inRange(i,j);$('cells').children[j].classList.toggle('toolTarget',on);
     $('w'+board[j]?.id)?.classList.toggle('aimed',on);
   }
   ItemShow.aim(kit.tool,canAim(i)?i:-1);
 }
 function armTool(kind){
   if(!kit||busy||pointer||!lesson.tools.includes(kind))return;
   if(prices[kind]>cap){tip(toolNames[kind]+' · 도구 칸이 '+prices[kind]+'개여야 써요. 마을 키우기에서 도구 주머니를 사 봐요!');return}
   if(kit.charge<prices[kind])return;
   if(kit.tool===kind&&instant[kind]){fireTool(0);return}
   kit.tool=kit.tool===kind?'':kind;
   clearHint();choose(-1);markTool(-1);drawKit();
   if(task)drawTask();else tip(toolTip[kit.tool]||'세 개를 맞추고 특수 조각을 만들어 봐요!');
   if(!kit.tool)hint(false);
 }
 async function fireTool(i){
   if(!kit||busy||i<0||!kit.tool||kit.charge<prices[kit.tool])return;
   const token=run,kind=kit.tool;
   if(!canAim(i)){tip(kind==='pin'||kind==='wand'?'반짝이는 특수 조각 말고 일반 조각을 골라요!':'무지개 말고 재료를 찍어 주세요!');return}
   const placed=kind==='pin'?'butterfly':kind==='wand'?'rainbow':'';
   const res=placed||kind==='clock'?null:kind==='brush'?Puzzle.brush(board,i,COLORS,task?.rockets,priority(task,R)):
     Puzzle.use(board,i,kind,COLORS,task?.rockets,priority(task,R));
   if(!res&&!placed&&kind!=='clock'){if(kind==='brush')tip('무지개가 끼어 있어요. 다른 칸을 칠해 봐요!');return}
   busy=true;clearHint();markTool(-1);
   kit.charge-=prices[kind];drawKit();moveTotal=0;
   if(kind==='clock'){
     opts.sound('clock');
     if(!calm.matches)ItemShow.helper(kind,24,{once});
     await wait(300);
     if(token!==run)return;
     moves+=CLOCK;showMoves();
     const box=document.querySelector('#work .moves')?.getBoundingClientRect();
     if(box)plus(box.left+box.width/2,box.bottom+14,'손길 +'+CLOCK,'#e07b00','dbl');
     await wait(180);
     if(token!==run)return;
   }else if(placed){
     if(!calm.matches){
       ItemShow.helper(kind,i,{once});opts.sound('twinkle');
       await wait(kind==='wand'?210:200);
       if(token!==run)return;
     }
     board=board.map((v,j)=>j===i?{...v,p:placed}:v);
     layout(board);popPiece(board[i].id,POWER[placed]);
     await wait(200);
     if(token!==run)return;
   }else{
     if(kind==='brush'&&!calm.matches){
       // Show the paint before it bursts.
       opts.sound('brush');
       const path=Puzzle.brushCells(i),old=board.map(v=>'art/'+R[v.c]?.gem+'.webp');
       ItemShow.helper(kind,i,{once,cells:path});layout(res.swapped,board,120);
       // Each piece keeps its old look until the brush gets there.
       path.forEach((j,k)=>{const img=$('w'+res.swapped[j].id)?.querySelector('.gem>img'),now=img?.src;if(!img||!old[j])return;img.src=old[j];setTimeout(()=>{img.src=now},k*48+70)});
       Puzzle.brushCells(i).forEach((j,k)=>anim($('w'+res.swapped[j].id)?.firstChild,[{transform:'scale(1)'},{transform:'scale(1.25) rotate(8deg)',filter:'brightness(1.6)',offset:.5},{transform:'scale(1)'}],230,'ease-out',k*48+40));
       await wait(path.length*48+130);
       if(token!==run)return;
     }
     if(TOOL_SOUND[kind])opts.sound(TOOL_SOUND[kind]);
     if(['hammer','cross','bomb','magnet'].includes(kind))aimed={i,kind};
     if(kind==='shuffle'&&!calm.matches)ItemShow.helper(kind,24,{once});
     const depth=await cascade(res,token,instant[kind]?-1:i);
     if(token!==run)return;
     board=res.board;
     if(kind!=='shuffle')praise(depth,false);
   }
   kit.tool='';drawKit();heat(false);
   if(task)await endTurn(res);
   else{busy=false;hint(false);tip('특수 조각을 만들거나 3연쇄를 터뜨리면 도구가 충전돼요!')}
   if(kind==='wand'&&token===run&&!busy)tip('무지개를 옆 조각과 바꿔요. 바꾼 재료가 판에서 모두 터져요!');
   if(kind==='pin'&&token===run&&!busy)tip('나비를 옆 조각과 바꿔요. 특수 조각 옆이라면 함께 터뜨려 보세요!');
 }
 // ---------------------------------------------------------------- surprises
 // Now and then a present lands on the board. Clear its cell by any means
 // and it opens: more moves, a tool charge, drum beats or materials. A chain of
 // three charges a tool, CHAIN or more gives a move back. Neither appears in
 // the first lessons, and a tool's own chain never pays for the next tool.
 const CHAIN=5;
 let gift=-1,giftWait=2,closingRound=false;
 function dropGift(){
   if(lesson.simple||gift>=0||moves<=1||--giftWait>0)return;
   const cells=board.flatMap((t,i)=>t.p||t.box||i<N||i>=N*(N-1)||task?.ice[i]||task?.rockets.has(i)||task?.sky?.clouds.has(i)||task?.trial?.vines.has(i)||task?.trial?.lamps.has(i)||task?.trial?.clocks.has(t.id)||
     task?.path?.cells.includes(i)||pair?.cells?.includes(i)?[]:[i]);
   if(!cells.length)return;
   gift=cells[Math.floor(Math.random()*cells.length)];
   const el=document.createElement('i');el.id='giftMark';el.setAttribute('aria-hidden','true');
   el.style.cssText='left:'+gift%N*100/N+'%;top:'+Math.floor(gift/N)*100/N+'%';
   $('board').append(el);opts.sound('make');
   anim(el,[{transform:'translateY(-260%) rotate(-20deg)',opacity:0},{transform:'translateY(6%) scale(1.12,.88)',opacity:1,offset:.7},{transform:'none'}],460);
   if(!opts.giftTold){opts.giftTold=true;setTimeout(()=>{if(gift>=0&&!busy)tip('선물 상자가 떨어졌어요! 상자가 있는 칸을 터뜨려 열어 봐요.')},60)}
 }
 function openGift(){
   const at=$('giftMark'),r=at?.getBoundingClientRect();
   gift=-1;giftWait=3+Math.floor(Math.random()*3);
   const prizes=[['crop',3]];
   if(!closingRound){
     prizes.push(['moves',3]);
     if(lesson.tools.length&&kit.charge<cap)prizes.push(['tool',3]);
     if(lesson.drum&&rhythm<DRUM_MAX)prizes.push(['beat',2]);
   }
   let n=Math.random()*prizes.reduce((a,p)=>a+p[1],0),kind=prizes[0][0];
   for(const [k,w] of prizes){kind=k;if((n-=w)<0)break}
   let text;
   if(kind==='moves'){moves+=2;showMoves();text='손길 +2'}
   else if(kind==='tool'){kit.charge=Math.min(cap,kit.charge+1);drawKit();text='도구 +1칸'}
   else if(kind==='beat'){rhythm=Math.min(DRUM_MAX,rhythm+3);updateMeter();text='불꽃북 +3'}
   else text=opts.crop?.(6)||'재료 +6';
   if(r){
     plus(r.left+r.width/2,r.top,'선물! '+text,'#e8447a','dbl');
     opts.celebrate(r.left+r.width/2,r.top+r.height/2,46);
   }
   at?.remove();opts.sound('gift');
 }
 function clearGift(){gift=-1;giftWait=2;$('giftMark')?.remove()}
 function updateTask(res){
   deliver(task,board);
   const bonus=finishAction(task,board,res,R);
   if(bonus){
     $('work').classList.remove('firstSwap');
     moves+=bonus;showMoves();announce(knotAction(),2);
   }
   drawTask();
 }
 const roundOver=()=>moves<=0||Boolean(task&&taskWon(task));
 async function endTurn(res){
   if(task)updateTask(res);
   if(roundOver()){
     const token=run;
     if(!task||moves>0||board.some(t=>t.p)){
       tip(FINALE_TIP);
       const bonus=await finale(token);
       if(token!==run)return;
       // A last blast can save a challenge or unlock the next scene. Only
       // the newly visible goals can grant more moves, never a second tally.
       if(task)updateTask(bonus);
     }
     if(roundOver()){finish();return}
   }
   dropGift();if(!ready())hint(false);
 }
 function resultInfo(){
   return {id:task.stage.id,won:taskWon(task),stars:rating(task,moves+spare),remaining:moves+spare};
 }
 function arrival(){
   if(task.scene.arrival)return task.scene.arrival;
   const stage=task.stage;
   if(stage.whale)return '고래가 눈을 뜨고 꼬리를 살랑살랑 흔들어요!';
   if(stage.mail)return '마지막 편지까지 무사히 도착했어요!';
   if(stage.clouds)return '구름이 걷히자 '+task.scene.island+' 위로 햇살이 쏟아져요.';
   if(stage.ice)return '얼음이 사르르 녹고 물방울이 반짝여요.';
   return task.scene.island+' 하늘에 알록달록 불꽃이 피었어요!';
 }
 // Let the sender help with the unfinished part of a request, including
 // when several goals are cleared in a different order by the same combo.
 function friendHint(){
   const left=task.left;
   if(task.path?.active)return pathRule(task.path)+' 드림이에게 힌트를 부탁해 봐요!';
   if(left.whale)return '고래가 있는 칸을 터뜨려 줘. 특수 조각과 함께라면 한 번에 둘이야!';
   if(left.clouds)return '구름 위에서 조각을 맞춰 줘. 놓치면 점선 칸으로 번져!';
   if(left.rockets)return '빨간 폭죽 하나만 터뜨려도 이웃 폭죽까지 불이 옮겨붙어!';
   if(left.clocks)return '시계가 울리기 전에 톡 터뜨려 줘. 울리면 손길이 하나 줄어!';
   if(left.vines)return task.trial.grow?'덩굴을 한 칸이라도 풀어 줘. 안 그러면 점선 칸으로 자라!':'덩굴에 묶인 칸을 터뜨려 줘. 그래야 옮길 수 있어!';
   if(left.lamps)return '등불에 그려진 조각을 그 칸에서 맞춰 줘. 특수 조각도 좋아!';
   if(left.mail)return '편지를 아래로 내려 줘. 맨 밑에서 내가 받을게!';
   if(left.ice)return task.ice.some(v=>v>1)?'두꺼운 얼음은 숫자만큼 톡톡 두드려 줄래?':'하늘색 얼음 위에서 조각 셋을 맞춰 줄래?';
   if(left.powers)return '같은 조각 넷을 이어 봐. 반짝이는 조각이 생길 거야!';
   if(left.boom)return '특수 조각 두 개를 맞바꿔 보자. 눈부시게 터질 거야!';
   return R.find(r=>r.id===task.stage.res).name+' 조각을 모아 줄래? 하나마다 두 개씩 챙겨 갈 수 있어!';
 }
 const spareText=()=>'남은 손길 '+(moves+spare)+'번'+(spare?' · '+R.find(r=>r.id===opts.site.res).name+' +'+spare*SPARE:'');
 function storyTally(box,stars,total){
   const info=task.stage.post,scene=task.scene,letter=info.letter;
   const page=box.firstElementChild,heading=page.querySelector('h2'),note=page.querySelector('p');
   const home=page.querySelector('[data-work="home"]');
   const well=stars&&lesson.first&&!globalThis.Haven?.state?.places?.some(p=>p?.b==='well');
   const last=info.n===Campaign.length-1,star=info.n<Campaign.length&&(info.n+1)%180===0;
   // The last shared meal also needs a handoff before the ending can start.
   const next=stars&&opts.preview?.(info.n+1);
   const gate=next?.gate;
   box.classList.add('storyTally');
   // Keep the reply and its consequence together, even in a small viewport.
   heading.textContent=scene.title;
   const speech=stars?letter.reply:moves===0?friendHint():scene.request;
   const face=stars&&letter.replyFace||letter.face,name=stars&&letter.replyName||letter.name;
   heading.insertAdjacentHTML('afterend','<div class="islandReply">'+opts.img(face)+
     '<div><b>'+name+'</b>'+speech+'</div></div>');
   if(stars){
     if(scene.teaser&&!gate)note.textContent=scene.teaser;else note.remove();
     if(star)heading.insertAdjacentHTML('beforebegin','<b class="volumeStar">★ '+Campaign.subjects[Math.floor(info.n/180)]+'의 별이 켜졌어요!</b>');
   }else{
     page.querySelector('.stars').remove();
     const gift=info.help+Number(moves===0&&info.help<3&&info.tries%2===1);
     note.textContent=gift?'이웃이 도와줘요. 다시 시작하면 손길 +'+gift+'!':
       total?'모은 재료는 마을로 보냈어요.':'편지는 여기 두고 갈게요. 언제든 돌아와요!';
   }
   note.className='storyBridge';
   const actions=document.createElement('nav');
   actions.className='storyActions';
   home.textContent=well?'마을에 우물 짓기':'마을로';
   if(stars&&last)home.remove();
   else actions.append(home);
   if(gate){
     page.insertAdjacentHTML('beforeend','<div class="nextLetter taskLetter">'+opts.img(gate.pic)+
       '<div><b>마을 미션 · '+(gate.task+1)+'/8</b>'+gate.title+'</div></div>');
   }else if(next){
     const from=next.arrival?'다음 에피소드 · '+next.island:'다음 편지';
     const body=next.choice?'드림이의 답장에 따라 길이 달라져요.':
       next.request+'<strong>'+next.goal+'</strong>';
     const icon=next.name===name&&!next.arrival?next.art||'goods2':next.face;
     page.insertAdjacentHTML('beforeend','<div class="nextLetter">'+opts.img(icon)+
       '<div><b>'+from+' · '+next.name+'</b>'+body+'</div></div>');
   }
   const go=gate?gate.title:next?(next.choice?'답장 고르기':next.arrival?'다음 에피소드':'다음 퍼즐 바로 시작'):scene.next;
   actions.insertAdjacentHTML('beforeend',stars?
     '<button class="big berry" data-work="next">'+go+' ›</button>':
     '<button class="big blue" data-work="retry">다시 도와주기</button>');
   page.append(actions);
   if(stars&&info.step===4){
     const stamp=opts.img(letter.stamp)+letter.island+' 우표';
     actions.insertAdjacentHTML('afterend',info.n<Campaign.length-1?
       '<button class="threadRead" data-work="stamp">'+stamp+' 펼치기 ›</button>':
       '<b class="stampKeepsake">'+stamp+'를 받았어요</b>');
   }
   // Keep all of the actual tally and bonus notices, but let the story
   // continue without paging through the haul after every short scene.
   const reward=stars&&opts.rewardText?' · '+opts.rewardText:'';
   const dust=stars&&info.n>=Campaign.length?' · 별가루 +'+(stars+(info.step===4?3:0)):'';
   page.append(...page.querySelectorAll('.threadPrize,.lampPrize'));
   if(!total&&!stars){
     page.querySelector('.total').remove();page.querySelector('.got').remove();
     return;
   }
   const bag=document.createElement('details');
   bag.className='storyBag';
   bag.innerHTML='<summary>재료 '+total+'개'+reward+dust+'</summary><p>'+spareText()+'</p>'+
     '<div class="trailSummary">'+goalHTML()+'</div>';
   bag.append(...page.querySelectorAll('.got,.total,.fireRecord'));
   page.append(bag);
 }
 function taskTally(box,stars){
   const note=box.querySelector('p');
   note.className='trailNote';
   note.textContent=stars
     ?spareText()+(opts.rewardText?' · '+opts.rewardText:'')
     :'이번에 모은 재료도 마을에 쌓여요.';
   note.insertAdjacentHTML('afterend','<div class="trailSummary">'+goalHTML()+'</div>');
   if(!stars&&!Object.keys(gains).length){
     box.querySelector('h2').textContent='다음에 다시 만나요!';
     note.textContent='재료를 모으기 전에 일터를 나왔어요.';
     box.querySelector('.total').remove();
     box.querySelector('[data-work="home"]').textContent='마을로 돌아가기';
   }
   if(!stars)box.querySelector('[data-work="home"]').insertAdjacentHTML('beforebegin',
     '<button class="big blue" data-work="retry">다시 도전</button>');
   else{
     const copy=(task.stage.id+1)%12?'다음 길 도전':'소망길로';
     const button=box.querySelector('[data-work="home"]');
     button.textContent='마을로';
     button.insertAdjacentHTML('afterend','<button class="big berry" data-work="next">'+copy+' ›</button>');
   }
 }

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
       el.innerHTML='<div class="gem">'+(t.box?'':'<img alt="" src="'+gem(t.c)+'">')+'</div>';
       if(t.box)el.classList.add('crate');
       pieces.append(el);
     }
     const g=el.firstChild;
     if(t.box)g.dataset.box=t.box;
     else if(g.dataset.c!=t.c){if(!g.firstChild){g.innerHTML='<img alt="">';el.classList.remove('crate')}g.firstChild.src=gem(t.c);g.dataset.c=t.c}
     g.dataset.p=t.p||'';
     if(task)el.classList.toggle('carriesLetter',task.letters.has(t.id));
     if(task?.trial)wind(el,t.id);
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
 function fly(groups,size,late=0){
   const L=layer(),token=run,total=[...groups.values()].reduce((a,g)=>a+g.cells.length,0);
   for(const [c,g] of groups){
     const id=R[c].id,target=lesson.focusGoal?$('trailGoals'):slot(id)?.querySelector('img');
     if(calm.matches||!target){credit(id,g.n);continue}
     const to=target.getBoundingClientRect(),tx=to.left+to.width/2,ty=to.top+to.height/2;
     const k=late?1:Math.max(1,Math.min(g.cells.length,Math.round(FLYERS*g.cells.length/total)));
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
         frames.push({transform:'translate('+x+'px,'+y+'px) scale('+(late?.7:1)*s+') rotate('+(t*side/len*240)+'deg)',opacity:late&&!f?0:t>.92?.6:1});
       }
       if(late)frames.splice(1,0,{...frames[0],opacity:1,offset:.01});
       once(el,frames,520+Math.random()*160,'cubic-bezier(.45,.05,.75,.45)',late+j*26,()=>{
         if(token!==run||settled)return;
         credit(id,n);opts.sound('collect',++picked);
       });
     }
   }
 }
 function plus(x,y,text,color,cls='',late=0){
   const el=document.createElement('b');el.className='plus '+cls;el.textContent=text;
   el.style.cssText='left:'+x+'px;top:'+y+'px;color:'+color;
   layer().append(el);
   const w=el.offsetWidth*1.2/2+6;el.style.left=Math.max(w,Math.min(innerWidth-w,x))+'px';
   once(el,[{opacity:0,transform:'translate(-50%,-20%) scale(.4)'},{opacity:1,transform:'translate(-50%,-70%) scale(1.2)',offset:.18},
     {opacity:1,transform:'translate(-50%,-110%) scale(1)',offset:.65},{opacity:0,transform:'translate(-50%,-160%) scale(.9)'}],900,undefined,late);
 }

 // ---------------------------------------------------------------- show
 function announce(text,level,ms=900+level*150,at=0){
   const wrap=document.querySelector('.boardWrap');if(!wrap||calm.matches)return;
   wrap.querySelectorAll('.announce').forEach(e=>e.remove());
   const el=document.createElement('div');el.className='announce lv'+level;el.innerHTML='<span>'+text+'</span>';
   if(at)el.style.top=at*100+'%';
   wrap.append(el);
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
 function burst(step,depth,origin,from,at,quick=1){
   const ropes=task?.trial&&new Set(task.trial.vines),lamps=task?.trial&&new Set(task.trial.lamps.keys());
   if(gift>=0&&(step.removed.includes(gift)||step.made.includes(gift)))openGift();
   roundFired+=step.fired.length;
   roundRockets+=step.rockets.length;
   if(task){
     const letters=[...task.letters],hearts=task.left.whale;
     applyWave(task,step,R,!task.tool&&depth===1);
     if(task.path?.active)releaseKnots(step);
     if(task.sky&&!calm.matches){
       const vis=$('cells').children;
       for(const i of [...step.removed,...step.made]){
         if(!vis[i].classList.contains('cloud'))continue;
         const puff=document.createElement('i');
         puff.className='skyPuff lifted';puff.style.left=i%N*100/N+'%';puff.style.top=Math.floor(i/N)*100/N+'%';
         $('board').append(puff);
         once(puff,[{opacity:1,transform:'scale(.55)'},{transform:'translateY(-20%) scale(1.05)',offset:.5},
           {opacity:0,transform:'translateY(-90%) scale(1.25)'}],470);
       }
       if(hearts>task.left.whale){
         const r=$('skyWhale').getBoundingClientRect();
         plus(r.left+r.width/2,r.top,'고래 +'+(hearts-task.left.whale),'#fe4482','dbl');
         if(!task.left.whale){
           const awake=document.createElement('i');
           awake.className='skyAwake';
           awake.style.cssText='position:absolute;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px';
           layer().append(awake);
           once(awake,[{transform:'scale(.8)'},{transform:'translateY(-55%) scale(1.45) rotate(-12deg)',offset:.42},
             {opacity:0,transform:'translateY(-80%) scale(1.25) rotate(4deg)'}],750);
           opts.celebrate(r.left+r.width/2,r.top+r.height/2,72);
         }
       }
     }
     if(task.trial)freed(ropes,lamps);
     drawTask();
     for(const id of letters)if(!task.letters.has(id)&&!calm.matches){
       const start=$('w'+id)?.getBoundingClientRect(),end=$('trailGoals').querySelector('.letterStamp')?.getBoundingClientRect();
       if(!start||!end)continue;
       const tag=document.createElement('i');tag.className='letterStamp';
       tag.style.cssText='position:absolute;left:'+start.left+'px;top:'+start.top+'px';layer().append(tag);
       once(tag,[{transform:'scale(.7)'},{transform:'translateY(-12px) scale(1.45) rotate(-18deg)',offset:.25},
         {transform:'translate('+(end.left-start.left)+'px,'+(end.top-start.top)+'px) rotate(12deg) scale(.75)'}],560);
     }
   }
   if(!task&&!kit.tool&&depth===1&&step.made.length){kit.charge=Math.min(cap,kit.charge+1);drawKit()}
   const rect=$('board').getBoundingClientRect(),s=rect.width/N,cells=[],groups=new Map(),joining=ItemShow.joins(step);
   const swell=ItemShow.pop(quick),hold=from.length||calm.matches?0:swell.lag,token=run;
   for(const i of step.removed){
     const t=step.before[i];
     if(t.c==null||!R[t.c])continue;
     const id=R[t.c].id,n=id===opts.site.res?2:1;
     gains[id]=(gains[id]||0)+n;moveTotal+=n;
     const cell={i,x:rect.left+(i%N+.5)*s,y:rect.top+(Math.floor(i/N)+.5)*s,c:PAL[t.c]};
     const goes=at.get(i),way=joining.has(i)?ItemShow.join(i,joining.get(i)):goes?ItemShow.leave(i,goes):swell;
     if(goes)cell.wait=goes.t;
     cell.lag=way.charge?0:way.lag;cell.push=way.push;
     if(way.pull)cell.pull=way.pull.map(v=>v*s);
     if(way.to!=null)cell.joins=[(way.to%N-i%N)*s,(Math.floor(way.to/N)-Math.floor(i/N))*s];
     cells.push(cell);
     const g=groups.get(t.c)||{cells:[],n:0};g.cells.push(cell);g.n+=n;groups.set(t.c,g);
     const el=$('w'+t.id);
     if(!el)continue;
     if(!calm.matches&&!t.box){
       // The same piece, lit from inside, fades in over it.
       const lit=document.createElement('i');lit.className='lit';lit.style.backgroundImage='url(art/'+R[t.c].gem.replace('gem-','lit-')+'.webp)';
       el.firstChild.append(lit);
       const on=Math.max(0,way.t-120),full=way.charge?way.lag*.92:way.t+45;
       anim(lit,[{opacity:0,offset:0},{opacity:0,offset:on/way.ms},{opacity:1,offset:Math.min(.98,full/way.ms)},{opacity:1,offset:1}],way.ms,'linear');
     }
     anim(el.firstChild,way.frames,way.ms,'linear')?.finished?.then(()=>{el.style.visibility='hidden'},()=>{});
   }
   combo++;best=Math.max(best,combo);
   const power=!!(step.made.length||step.fired.length);
   if(step.rockets.length>2){
     if(!calm.matches&&!from.length)Juice.salvo?.({rect,size:s,marks:step.rockets.slice(0,2),finale:true});
   }
   // A plain match sounds and flies apart once its pieces are full of light.
   const beat=combo,strike=()=>{
   opts.sound(power?'power':'pop',Math.min(9,beat));
   if(!calm.matches)try{Juice.hit({cells,origin,rockets:step.rockets,size:s,fired:step.fired,made:step.made,power,combo:beat,rect,quiet:from.length>0,shows:ItemShow.shows(step,from,at,i=>({x:rect.left+(i%N+.5)*s,y:rect.top+(Math.floor(i/N)+.5)*s,c:PAL[step.before[i].c]??1})),reduced:false})}catch{}
   };
   if(hold){try{Juice.charge({cells,size:s,ms:hold})}catch{}setTimeout(()=>{if(token===run)strike()},hold)}else strike();
   // The largest groups say how much they brought.
   [...groups].sort((a,b)=>b[1].n-a[1].n).slice(0,2).forEach(([c,g])=>{
     const x=g.cells.reduce((a,p)=>a+p.x,0)/g.cells.length,y=g.cells.reduce((a,p)=>a+p.y,0)/g.cells.length;
     plus(x,y,'+'+g.n,INK[c],R[c].id===opts.site.res?'dbl':'',from.length?Math.max(0,...g.cells.map(q=>q.wait||0))+90:hold);
   });
   // While an item is at work the pieces set off for the counters afterwards.
   fly(groups,s,Math.max(0,...[...at.values()].map(a=>a.t))+(from.length?110:hold));
   if(depth>=4)heat(true);
   if(depth===1)titled=!!step.duet;
   // The words stand on the other half of the board from the item.
   if(step.duet)announce(step.duet.title||'합주!',2,560,(step.duet.b/N|0)<3?.8:.14);
   // One word at a time, and none for a plain first match.
   else if(!calm.matches&&cells.length&&!(titled&&depth<3)&&(depth>1||step.rockets.length>1)){
     // Above the canvas. Offset from the impact so even a big combo leaves
     // the matched cells and the material counters visible.
     const el=$('comboText'),d=Math.min(9,depth);
     const y=cells.reduce((n,c)=>n+c.y,0)/cells.length;
     const cy=y<rect.top+rect.height*.43 ? .68 : .29;
     if(el.parentElement!==$('game'))$('game').append(el);
     el.getAnimations?.().forEach(a=>a.cancel());
     el.style.left=(rect.left+rect.width/2)+'px';el.style.top=(rect.top+cy*rect.height)+'px';
     el.className='c'+Math.min(5,d);
     el.style.fontSize=Math.min(58,s*(d===1 ? .43 : .49+d*.065))+'px';
     el.innerHTML=step.rockets.length>1&&depth===1?'<b>'+step.rockets.length+'</b>연발!':
       '<b>'+depth+'</b>'+(depth===1?'연타!':'연쇄!');
     anim(el,[{opacity:0,transform:'translate(-50%,-20%) scale(.32) rotate(-13deg)'},
       {opacity:1,transform:'translate(-50%,-50%) scale(1.2) rotate(4deg)',offset:.19},
       {opacity:1,transform:'translate(-50%,-66%) scale(1) rotate(-4deg)',offset:.55},
       {opacity:0,transform:'translate(-50%,-108%) scale(.94) rotate(-5deg)'}],440+20*d);
   }
 }
 let aimed=null,titled=false;
 async function cascade(res,token,origin=-1,swap=false,closing=false){
   if(token!==run)return 0;
   const before=pair?.left,link=pair&&StarThread.turn(pair,res.steps,swap);
   combo=0;closingRound=closing;let depth=0;
   for(const step of res.steps){
     if(token!==run)return depth;
     if(closing&&step.fired.length&&!calm.matches){
       for(const {i} of step.fired){
         const el=$('w'+step.before[i].id);
         anim(el?.firstChild,[{transform:'scale(1)'},{transform:'scale(1.28)',filter:'brightness(1.85)'}],155,'ease-in');
       }
       await wait(145);
       if(token!==run)return depth;
     }
     const source=closing?(step.fired[0]?.i??-1):(depth===0?origin:-1);
     const from=ItemShow.sources(step,depth?null:aimed);aimed=null;
     // Items work fast; it is the pieces themselves that take a breath.
     const quick=closing||fever?.6:Math.max(.68,1-depth*.08);
     const stride=closing?26:fever?30:depth?48:60,at=ItemShow.plan(step,from,stride);
     if(!calm.matches)ItemShow.play(step,from,at,stride,{once,small:closing});
     burst(step,++depth,source,from,at,quick);
     // The last ones to go still get to leave before the rest falls.
     const late=calm.matches?0:Math.max(0,...[...at.values()].map(a=>a.t));
     crack(step);
     if(closing)tip(FINALE_TIP);
     if(link?.wave===depth-1){
       if(link.bonus)$('threadMarks').replaceChildren();
       else StarThread.draw(pair);
       if(!calm.matches)try{Juice.link({rect:$('board').getBoundingClientRect(),...link})}catch{}
     }
     await wait(step.fired.some(f=>f.p==='butterfly')?Math.max(280,late+120):late?Math.max(135,late+105):Math.max(step.rockets.length>=3?fever?150:185:0,ItemShow.pop(quick).lag+40));
     if(token!==run)return depth;
     const dt=fever?135:Math.max(145,178-6*depth);layout(step.after,step.before,dt);
     if(step.made.length){
       opts.sound('make');
       step.made.slice(0,3).forEach(i=>{const id=step.before[i].id;popPiece(id,POWER[step.after.find(t=>t.id===id)?.p])});
     }
     await wait(dt);
   }
   if(token!==run)return depth;
   if(link?.bonus){
     rhythm=StarThread.charge(pair,link,kit,rhythm,DRUM_MAX,cap);
     updateMeter();drawKit();StarThread.draw(pair);
     const target=pair.branch===0?$('burstBtn'):pair.branch===1?$('trailTools')?.firstElementChild:null;
     if(target&&!calm.matches)anim(target,[{filter:'brightness(1)'},{filter:'brightness(1.5) drop-shadow(0 0 .35em gold)',transform:'scale(1.1)'},{filter:'brightness(1)'}],480);
   }else if(pair&&!link&&before!==pair.left)StarThread.draw(pair);
   if(depth>=3&&!closing&&!lesson.simple&&!kit.tool&&lesson.tools.length&&kit.charge<cap){
     kit.charge++;drawKit();
     anim($('trailTools')?.firstElementChild,[{transform:'scale(1)'},{transform:'scale(1.16)',filter:'brightness(1.4)',offset:.4},{transform:'scale(1)'}],420);
   }
   if(depth>=CHAIN&&!closing&&!lesson.simple&&!kit.tool){
     moves++;showMoves();
     const box=document.querySelector('#work .moves')?.getBoundingClientRect();
     if(box)plus(box.left+box.width/2,box.bottom+14,depth+'연쇄! 손길 +1','#e07b00','dbl');
   }
   roundBest=Math.max(roundBest,res.steps.reduce((n,step)=>n+step.removed.length,0));
   if(task?.sky){
     const spread=CloudSea.settle(task,swap);
     if(spread&&moves>0)announce('구름 한 칸 더!',1);
   }
   if(task?.trial){
     const {grew,rang}=Trials.settle(task,res.board,swap);
     if(rang&&moves>0){
       moves=Math.max(0,moves-rang);showMoves();opts.sound('invalid');announce('따르릉! 손길 −'+rang,2);
     }else if(grew&&moves>0)announce('덩굴이 자랐어요!',1);
   }
   if(task&&res.shuffled)deliver(task,res.board);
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
   if(lesson.first&&!task.path.active&&moves===startMoves&&!task.tool){
     const ids=board.flatMap((piece,i)=>piece.p?[i]:[]);
     if(ids.length===2&&adjacent(...ids))return {a:ids[0],b:ids[1]};
   }
   if(task)return recommend(task,board,R);
   let top=null;
   for(const m of Puzzle.moves(board))if(!top||m.score>top.score)top=m;
   return top;
 }
 function clearHint(){clearTimeout(hintTimer);document.querySelectorAll('#pieces .hint').forEach(e=>e.classList.remove('hint'))}
 function hint(now){
   clearHint();
   if(busy)return;
   if(kit?.tool){
     if(now){
       // Estimate only the visible strike. Do not inspect future drops.
       const weight=board.map((t,i)=>1+12*!!task?.path?.cells.includes(i)+CloudSea.weight(task?.sky,i)+6*!!task?.rockets.has(i)+5*!!task?.ice[i]+6*!!task?.letters.has(t.id)+
         3*!!(task?.left.need&&R[t.c]?.id===task.stage.res)+2*!!t.p);
       const scores=weight.map((v,i)=>!canAim(i)?-1:weight.reduce((sum,w,j)=>
         sum+(inRange(i,j)?w:(kit.tool==='pin'||kit.tool==='wand')&&adjacent(i,j)&&board[j].p?20:0),0));
       const i=scores.indexOf(Math.max(...scores));
       markTool(i);$('w'+board[i].id)?.classList.add('hint');
     }
     return;
   }
   const show=()=>{const m=best1();if(!m||busy)return;for(const i of [m.a,m.b])$('w'+board[i].id)?.classList.add('hint')};
   if(now)show();else hintTimer=setTimeout(show,lesson.first&&!task.path.active&&moves===startMoves?840:task?.path?.active&&lesson.simple?2500:5200);
 }
 function choose(i){
   document.querySelectorAll('#pieces .selected').forEach(e=>e.classList.remove('selected'));
   sel=i;if(i>=0)$('w'+board[i].id)?.classList.add('selected');
 }
 const adjacent=(a,b)=>a>=0&&b>=0&&Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1;
 // Splinters of the crates that were hit in this wave.
 function crack(step){
   if(!step.boxes)return;
   opts.sound('hammer');
   for(const i of step.boxes){
     if(calm.matches)continue;
     if(step.before[i].box>1)nudge([i]);
     for(let k=0;k<5;k++){
       const p=document.createElement('i');p.className='splinter';
       p.style.cssText='left:'+(i%N+.4)*100/N+'%;top:'+((i/N|0)+.4)*100/N+'%';$('board').append(p);
       const a=(k+.5)/5*Math.PI*2;once(p,[{transform:'rotate('+k*50+'deg)',opacity:1},{transform:'translate('+Math.cos(a)*260+'%,'+(Math.sin(a)*160-60)+'%) rotate('+(k*50+200)+'deg)',opacity:1,offset:.5},{transform:'translate('+Math.cos(a)*380+'%,'+(Math.sin(a)*160+330)+'%) rotate('+(k*50+420)+'deg)',opacity:0}],520);
     }
   }
 }
 const nudge=list=>{for(const i of list)anim($('w'+board[i].id)?.firstChild,[{transform:'none'},{transform:'translateX(-7%)'},{transform:'translateX(7%)'},{transform:'none'}],190)};
 async function play(a,b){
   if(busy||moves<=0||!adjacent(a,b))return;
   if(!Trials.open(task,a,b)){
     clearHint();choose(-1);opts.sound('invalid');
     nudge([a,b].filter(i=>task.trial.vines.has(i)));
     tip(Trials.RULES.vines[1]);hint(false);return;
   }
   if(board[a].box||board[b].box){
     clearHint();choose(-1);opts.sound('invalid');nudge([a,b].filter(i=>board[i].box));
     tip(Trials.RULES.crates[1]);hint(false);return;
   }
   clearHint();choose(-1);busy=true;
   const token=run,prev=board,res=Puzzle.resolve(prev,a,b,COLORS,task?.rockets,priority(task,R));
   if(!res){
     opts.sound('invalid');
     const tmp=prev.slice();[tmp[a],tmp[b]]=[tmp[b],tmp[a]];
     layout(tmp,prev,80);await wait(80);layout(prev,tmp,90);await wait(90);
     if(!ready())hint(false);return;
   }
   if(lesson.first)$('work').classList.remove('firstSwap');
   moves--;showMoves();if(!moves)tip(LAST_TIP);opts.sound('swap');
   layout(res.swapped,prev,95);squash(a,b);await wait(95);
   const duet=res.steps[0]?.duet;
   if(duet){
     opts.sound('duet',duet.rainbow?2:1);
   }
   moveTotal=0;
   const depth=await cascade(res,token,b,true);
   if(token!==run)return;
   board=res.board;
   rhythm=Math.min(DRUM_MAX,rhythm+drumGain(res));
   updateMeter();
   praise(depth,!!duet);heat(false);
   if(task||moves<=0)return endTurn(res);
   dropGift();
   if(moves===5)tip('손길이 다섯 번 남았어요. 특수 조각을 터뜨려 한꺼번에 모아 봐요!');
   if(moves===3)tip('마지막 세 번! 손길을 다 쓰면 남은 특수 조각이 차례로 터져요.');
   if(lesson.drum&&rhythm===DRUM_MAX)tip('불꽃북이 가득 찼어요! 북을 톡 누르면 피버타임!');
   if(!ready())hint(false);
 }
 // Explicitly leaving a puzzle goes straight to finish(), never here.
 async function finale(token){
   if(token!==run)return;
   await wait(260);
   if(token!==run)return;
   if(task&&moves>0)return festa(token);
   announce('마무리 축복!',4,780);opts.sound('bonus');heat(true);flash('#fff3b0',.5);
   await wait(820);
   if(token!==run)return;
   if(!task){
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
   }
   if(token!==run)return;
   moveTotal=0;
   const res=Puzzle.finale(board,COLORS,task?.rockets,priority(task,R));
   await cascade(res,token,-1,false,true);
   if(token!==run)return;
   board=res.board;
   if(moveTotal)announce('재료 +'+moveTotal+'개!',3);
   heat(false);
   await wait(700);
   return res;
 }
 // Moves left over from a finished mission fly onto the board, one after the
 // other. Each brings SPARE of the site's own material and becomes a helper
 // piece, and then they all go off together. A tap hurries the party along.
 const SPARE=2,WAVE=10;
 async function festa(token){
   party=true;
   announce('남은 손길 '+moves+'번!',4,1050);opts.sound('bonus');heat(true);flash('#fff3b0',.5);
   tip('남은 손길이 특수 조각으로 변해서 함께 터져요!');
   await wait(820);
   let res=null,sum=0;
   while(token===run&&(moves>0||!res)){
     const free=board.flatMap((t,i)=>t.p||t.box?[]:[i]),spots=[];
     while(spots.length<Math.min(moves,WAVE)&&free.length){
       // The farthest of a few random cells keeps the new pieces apart.
       const far=i=>Math.min(9,...spots.map(j=>Math.abs(i%N-j%N)+Math.abs(Math.floor(i/N)-Math.floor(j/N))));
       const pick=Array.from({length:5},()=>free[Math.floor(Math.random()*free.length)]).sort((a,b)=>far(b)-far(a))[0];
       spots.push(pick);free.splice(free.indexOf(pick),1);
     }
     const gap=Math.max(75,190-14*spots.length),last=[];
     for(const [k,i] of spots.entries()){
       moves--;spare++;showMoves();
       last.push(land(i,k,token));
       await wait(gap);
       if(token!==run)return;
     }
     await Promise.all(last);
     await wait(260);
     if(token!==run)return;
     moveTotal=0;
     res=Puzzle.finale(board,COLORS,task.rockets,priority(task,R));
     await cascade(res,token,-1,false,true);
     if(token!==run)return;
     board=res.board;sum+=moveTotal;
   }
   if(token!==run)return;
   announce('재료 +'+(sum+spare*SPARE)+'개!',3);opts.sound('cheer',4);
   if(!calm.matches)opts.celebrate(innerWidth/2,innerHeight*.4,120);
   heat(false);
   await wait(800);
   if(token===run)party=hurry=false;
   return res;
 }
 // One spare move: a spark from the counter to cell i, and the piece it makes.
 async function land(i,k,token){
   const rect=$('board').getBoundingClientRect(),s=rect.width/N,x=rect.left+(i%N+.5)*s,y=rect.top+(Math.floor(i/N)+.5)*s;
   const from=document.querySelector('#work .moves')?.getBoundingClientRect();
   if(from&&!calm.matches){
     const el=document.createElement('i'),fx=from.left+from.width/2,fy=from.top+from.height/2,at=(px,py,z)=>'translate('+px+'px,'+py+'px) translate(-50%,-50%) scale('+z+')';
     el.className='spareSpark';el.style.setProperty('--hue',k*47%360+'deg');layer().append(el);
     once(el,[{transform:at(fx,fy,.4)},{transform:at((fx+x)/2+(k%2?s:-s),Math.min(fy,y)+(y-fy)*.35,1.25),offset:.5},{transform:at(x,y,.8)}],330,'ease-in');
   }
   opts.sound('swap');
   await wait(330);
   if(token!==run)return;
   const id=opts.site.res,kind=['row','bomb','col','prism','row','bomb','col','butterfly'][(k+(i%3))%8];
   gains[id]=(gains[id]||0)+SPARE;
   board=board.slice();board[i]={...board[i],p:kind};
   layout(board);popPiece(board[i].id);opts.sound('collect',k);
   plus(x,y-s*.2,'+'+SPARE,INK[R.findIndex(r=>r.id===id)]);
   if(!calm.matches)try{Juice.hit({cells:[{x,y,c:PAL[R.findIndex(r=>r.id===id)]}],size:s,made:[i],power:true,combo:2,rect})}catch{}
 }
 // Two short sentences read best as two lines.
 function tip(t){const el=$('workTip');el.textContent=t;whole(el)}
 function finish(){
   clearHint();clearTimeout(twinkleTimer);clearInput();busy=true;
   const token=run;
   // Let pieces still in the air land before the tally.
   setTimeout(()=>{if(token===run)tally()},calm.matches?0:620);
 }
 function tally(){
   settled=true;
   for(const r of R){const n=(gains[r.id]||0)-(shown[r.id]||0);if(n)credit(r.id,n)}
   const total=Object.values(gains).reduce((a,b)=>a+b,0),stars=task?rating(task,moves+spare):!total?0:total>=170?3:total>=110?2:1;
   opts.sound(total?'finish':'tap');
   const title=task?(stars?task.stage.whale?'고래가 눈을 떴어요!':task.stage.name+' 성공!':'여기까지 잘 왔어요!'):stars===3?'넘치도록 모았어요!':stars===2?'풍성하게 모았어요!':'오늘의 일 끝!';
   const box=document.createElement('div');box.className='workDone';
   box.innerHTML='<div><div class="stars"><i></i><i></i><i></i></div><h2>'+title+'</h2><p>'+opts.site.name+'에서 모은 재료예요.</p><div class="got">'+
     R.filter(r=>gains[r.id]).map(r=>'<span><img alt="" src="art/'+r.gem+'.webp"><b data-n="'+gains[r.id]+'">+0</b><small>'+r.name+'</small></span>').join('')+
     '</div><p class="total">모두 <b>'+total+'</b>개'+(best>=3?' · 최고 '+best+'연쇄!':'')+'</p><button class="big green" data-work="home">마을로 가져가기</button></div>';
   if(task&&!task.scene)taskTally(box,stars);
   if(stars&&task?.stage.whale){
     box.querySelector('h2').insertAdjacentHTML('beforebegin','<i class="skyAwake" aria-hidden="true"></i>');
   }
   if(roundBest){
     const msg=opts.festivalBonus?.(gains,{burst:roundBest,fired:roundFired,combo:best,rockets:roundRockets,won:!!(task&&stars),id:task?.stage.id});
     if(msg){
       const p=document.createElement('p');
       p.className='lampPrize';p.textContent=msg;
       box.querySelector('.total').after(p);
     }
     const stats=['한 번에 '+roundBest+'개',roundFired&&'특수 '+roundFired+'회',roundRockets&&'폭죽 '+roundRockets+'발'];
     box.querySelector('.total').insertAdjacentHTML('afterend','<p class="fireRecord">'+stats.filter(Boolean).join(' · ')+'</p>');
   }
   // Commit once, including on mobile if the player closes from the result.
   const threadText=opts.collect?.(gains,{...(task?resultInfo():{won:false,stars:0,freeStars:stars}),burst:roundBest,fired:roundFired,combo:best,
     rockets:roundRockets,thread:!!pair?.done,encore,harvested:!task&&moves===0});
   if(threadText){
     const line=document.createElement('p');line.className='threadPrize';line.textContent='✦ '+threadText;
     if(task?.stage.post?.n===0&&pair?.done){
       line.insertAdjacentHTML('beforeend','<small>몽실이가 파란 실에 금빛 실을 묶어 줬어. “우표가 오면 여기에 수를 놓자!”</small>');
     }
     box.querySelector('.total').after(line);
   }
   if(task?.scene)storyTally(box,stars,total);
   const bloomNote=opts.bloomNote?.();
   if(bloomNote)box.querySelector('h2')?.insertAdjacentHTML('afterend',bloomNote);
   const won=task?stars>0:total>=110;
   if(won&&!lesson.simple&&opts.treasure){
     const row=opts.treasure.mount(document.createElement('div'),{sound:opts.sound,celebrate:opts.celebrate,save:opts.keep||(()=>{})});
     const first=box.querySelector('button.big')||box.querySelector('button');
     if(first)(first.closest('nav,.tallyNav')||first).before(row);else box.firstChild.append(row)
   }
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
 function home(action='home'){
   if(!settled||!document.querySelector('.workDone'))return;
   const result={...(task?resultInfo():{won:false,stars:0}),retry:action==='retry',next:action==='next',stamp:action==='stamp',
     burst:roundBest,fired:roundFired,combo:best,rockets:roundRockets};
   fever=null;next=null;drawFever();$('work').classList.remove('feverTime');
   $('comboText').getAnimations?.().forEach(a=>a.cancel());
   unmountTask();pair=null;$('threadMarks').replaceChildren();
   const box=document.querySelector('.workDone');box&&box.remove();
   run++;clearTimeout(twinkleTimer);clearTimeout(coolTimer);$('work').classList.remove('fever');
   $('flyLayer')?.replaceChildren();$('work').querySelectorAll('.beatRibbon').forEach(el=>el.remove());
   const out=gains;gains={};
   window.removeEventListener('keydown',onKey);
   window.removeEventListener('blur',clearInput);
   document.removeEventListener?.('visibilitychange',clearInput);
   opts.done(out,result);
 }
 // ---------------------------------------------------------------- input
 function cellAt(e){
   const r=$('board').getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*N),y=Math.floor((e.clientY-r.top)/r.height*N);
   return x<0||y<0||x>=N||y>=N?-1:y*N+x;
 }
 // Every gesture has exactly one owner and can commit at most once.
 // A diagonal hesitates until an axis wins. Releasing a short flick still
 // supplies its final sample even when the browser coalesced all the moves.
 let cursor=-1,queueTimer=0;
 function neighbor(i,step){
   const j=i+step;
   return j>=0&&j<N*N&&adjacent(i,j)?j:-1
 }
 function direction(i,dx,dy,size,lift=false){
   const x=Math.abs(dx),y=Math.abs(dy),d=Math.max(x,y);
   if(d<Math.max(7,Math.min(15,size*.20)))return null;
   if(Math.abs(x-y)<d*(lift?.075:.18))return null;
   return neighbor(i,x>y?(dx>0?1:-1):(dy>0?N:-N))
 }
 function showTouch(i=-1,j=-1,mode=''){
   const a=$('workTouch'),b=$('workTarget');
   if(!a||!b)return;
   a.hidden=i<0;b.hidden=j<0;
   if(i>=0){a.dataset.mode=mode;a.style.transform=pos(i)}
   if(j>=0){b.dataset.mode=mode;b.style.transform=pos(j)}
 }
 function moveCursor(i){
   cursor=i;
   const el=$('workCursor');if(!el)return;
   el.hidden=i<0;
   if(i<0)return;
   el.style.transform=pos(i);
   const t=board[i];
   const name=t.box?'상자':R[t.c]?.name||'조각';
   $('board').setAttribute('aria-label','퍼즐 판 · '+(Math.floor(i/N)+1)+'행 '+(i%N+1)+'열 · '+name+(sel===i?' 선택':''))
 }
 function clearInput(){
   const p=pointer;pointer=next=null;clearTimeout(queueTimer);
   if(p&&B.hasPointerCapture?.(p.id))B.releasePointerCapture(p.id);
   showTouch();moveCursor(-1);if(kit?.tool)markTool(-1)
 }
 function offerSwap(i,j){
   if(busy){
     if(party||settled||moves<=0||kit?.tool)return;
     next=[i,j,performance.now()];showTouch(i,j,'queued');
     clearTimeout(queueTimer);
     queueTimer=setTimeout(()=>{next=null;if(!pointer||pointer.done)showTouch()},900)
   }else{showTouch();play(i,j)}
 }
 function onDown(e){
   if(e.button>0||settled||$('workBreak')?.open)return;
   if(party){hurry=true;return}
   if(fever){const i=cellAt(e);e.preventDefault();if(i>=0)stroke(i);return}
   if(!opts||pointer||moves<=0||document.querySelector('.workDone'))return;
   const i=cellAt(e);if(i<0)return;
   e.preventDefault();if(!busy)clearHint();moveCursor(-1);
   const size=B.getBoundingClientRect().width/N;
   pointer={id:e.pointerId,i,x:e.clientX,y:e.clientY,size,done:false,moved:false};
   if(kit?.tool){if(!busy)markTool(i)}else showTouch(i);
   try{B.setPointerCapture(e.pointerId)}catch{}
 }
 function onMove(e,lift=false){
   const p=pointer;if(!p||p.id!==e.pointerId||p.done)return;
   if(kit?.tool){if(!busy)markTool(cellAt(e));return}
   const dx=e.clientX-p.x,dy=e.clientY-p.y,d=Math.max(Math.abs(dx),Math.abs(dy));
   if(d>=Math.max(7,Math.min(15,p.size*.20)))p.moved=true;
   const j=direction(p.i,dx,dy,p.size,lift);
   if(j==null){
     const look=direction(p.i,dx*1.6,dy*1.6,p.size);
     showTouch(p.i,look??-1);return
   }
   if(j<0){showTouch(p.i,-1,'edge');return}
   p.done=true;offerSwap(p.i,j)
 }
 // The turn is over: go straight on with a swap that was waiting.
 function ready(){
   busy=false;const n=next;next=null;clearTimeout(queueTimer);
   if(!pointer||pointer.done)showTouch();
   if(n&&!kit?.tool&&performance.now()-n[2]<900&&moves>0){play(n[0],n[1]);return true}
   return false
 }
 function tapCell(i){
   if(sel>=0&&adjacent(sel,i))play(sel,i);
   else{opts.sound('tap');choose(sel===i?-1:i);hint(false)}
 }
 function onUp(e){
   const p=pointer;if(!p||p.id!==e.pointerId)return;
   if(!p.done&&!kit?.tool)onMove(e,true);
   pointer=null;
   if(next)showTouch(next[0],next[1],'queued');else showTouch();
   if(p.done||busy||settled)return;
   if(kit?.tool){markTool(-1);fireTool(cellAt(e));return}
   if(p.moved||cellAt(e)<0){hint(false);return}
   tapCell(p.i)
 }
 function onKey(e){
   if($('toolGuide')?.open||$('workBreak')?.open||document.querySelector('dialog[open]')||globalThis.FirstSteps?.on)return;
   if(e.key==='Escape'){
     if(!e.repeat){e.preventDefault();if(sel>=0)choose(-1);else takeBreak()}
     return
   }
   if(e.altKey||e.metaKey||e.ctrlKey||settled||party||pointer||moves<=0||e.target?.closest?.('input,textarea,select'))return;
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-N,ArrowDown:N}[e.key];
   if(!step&&e.key!==' '&&e.key!=='Enter'&&e.key.toLowerCase()!=='h')return;
   if(!step&&e.target?.closest?.('button')&&e.key.toLowerCase()!=='h')return;
   e.preventDefault();
   if(e.key.toLowerCase()==='h'){if(!e.repeat)hint(true);return}
   B.focus?.({preventScroll:true});
   const i=cursor>=0?cursor:sel>=0?sel:Math.floor(N*N/2);
   if(step){
     const j=neighbor(i,step);if(j<0)return;
     if(!kit?.tool&&(e.shiftKey||sel===i)){
       if(e.repeat)return;
       offerSwap(i,j)
     }
     moveCursor(j);if(kit?.tool&&!busy)markTool(j)
   }else if(!e.repeat){
     if(fever)stroke(i);
     else if(!busy){if(kit?.tool)fireTool(i);else tapCell(i)}
     moveCursor(i)
   }
 }
 function takeBreak(){
   if(busy||settled||$('work').hidden)return;
   clearInput();clearHint();
   const box=$('workBreak');
   box.querySelector('b').textContent='남은 손길 '+moves+'번';
   box.showModal()
 }
 function quit(){if(busy&&!document.querySelector('.workDone'))return;if(!document.querySelector('.workDone'))finish()}
 // The glow layers reach past the screen edge. Nothing here may scroll, or
 // the board would slide out from under the finger.
 for(const el of [$('work'),$('game')])el?.addEventListener('scroll',()=>{if(el.scrollTop||el.scrollLeft){el.scrollTop=0;el.scrollLeft=0}},{passive:true});
 const B=$('board');
 B.addEventListener('pointerdown',onDown);B.addEventListener('pointermove',onMove);
 B.addEventListener('pointerup',onUp);
 for(const type of ['pointercancel','lostpointercapture'])B.addEventListener(type,e=>{
   if(pointer?.id===e.pointerId){
     if(!pointer.done)clearInput();else pointer=null;
     markTool(-1)
   }
 });
 document.addEventListener('click',e=>{
   const q=e.target.closest('#trailGoals [data-goal]');
   if(q&&task){opts?.sound('tap');if(globalThis.GoalHelp?.open)GoalHelp.close();explain(q.dataset.goal);return}
   const b=e.target.closest('[data-work]');if(!b)return;
   const a=b.dataset.work;
   if(a==='hint'){opts?.sound('tap');hint(true)}
   else if(a==='beat')startFever();
   else if(a==='quit')takeBreak();
   else if(a==='resume'||a==='finish'){
     const box=$('workBreak');if(!box?.open)return;box.close();
     if(a==='finish')quit();else hint(false)
   }
   else if(a==='home'||a==='retry'||a==='next'||a==='stamp')home(a);
   else if(a==='guide')guide();
   else if(Object.hasOwn(prices,a))armTool(a);
 });

 const whole=el=>{globalThis.Phrase?.fix(el);return el};
 // One picture and one name each; the words wait inside.
 function guide(){
   if(busy||pointer)return;
   const book=document.createElement('dialog');book.id='toolGuide';
   const topic=(k,title,text)=>'<details name="guide"><summary>'+(k.length<2?'<span class="gdGlyph">'+k+'</span>':'<span class="gearIcon '+k+'"></span>')+title+'</summary><p>'+text+'</p></details>';
   const makes=[['make4','넷'],['make5','다섯'],['makeL','ㄱ·ㅗ'],...(lesson.simple?[]:[['make22','2×2']])].map(([k,n])=>'<span><i class="'+k+'"></i>'+n+'</span>').join('');
   const items=[];
   if(task?.path)items.push(topic('hammer','빛나는 부탁',pathRule(task.path)+' 부탁을 마치면 손길이 '+task.path.rows.length+'번 늘어요.'));
   for(const k of ['vines','lamps','clocks','deep'])if(task?.stage[k]?.length){
     const [name,text]=Trials.RULES[k==='vines'&&task.stage.grow?'grow':k];
     items.push('<details name="guide"><summary><i class="trialIcon '+k+'"></i>'+name+'</summary><p>'+text+'</p></details>');
   }
   if(!lesson.simple)items.push(
     topic('pin','소망나비','2×2로 맞추면 생겨요. 옆으로 옮기면 목표로 날아가요.'),
     topic('prism','별 프리즘','세 번째 연쇄에서 생겨요. 대각선 네 방향이 펑!'),
     topic('cross','특수 조각','짝이 안 맞아도 옆 조각과 바꾸면 바로 터져요. 특수 조각끼리 바꾸면 훨씬 크게!'),
     topic('gift','선물 상자','상자가 놓인 칸을 터뜨리면 손길, 도구, 불꽃북, 재료 가운데 하나가 나와요.'),
     topic('✦','연쇄 보너스','3연쇄면 도구 한 칸, '+CHAIN+'연쇄면 손길 하나가 돌아와요.'));
   if(lesson.drum)items.push(topic('drum','불꽃북','조각을 맞추면 북이 차요. 가득 차면 톡! 피버타임에는 판을 두드리는 곳마다 터지고, 손길은 줄지 않아요.'+
     (opts.guest?' 마지막엔 '+opts.guest.name+'도 함께 쳐요!':'')));
   if(lesson.thread)items.push(topic('★','별 잇기','첫 별을 켜고 두 수 안에 다음 별을 켜요. 판을 깨면 금빛 실을 받아요. 놓쳐도 다시 이을 수 있어요.'+
     (pair&&pair.branch>=0?' 이번 선물은 '+(pair.branch?'도구 한 칸':'불꽃북 두 칸')+' 충전!':'')));
   items.push(topic('finale','마무리 축복','목표를 이루거나 손길을 다 쓰면 남은 특수 조각이 모두 터져요.'+
     (task?' 남은 손길은 하나마다 재료 '+SPARE+'개와 특수 조각이 돼요!':'')));
   for(const k of lesson.tools)items.push(topic(k,toolNames[k]+' <b class="pips">'+'<i></i>'.repeat(prices[k])+'</b>',toolTip[k]+' 손길을 쓰지 않아요.'));
   book.innerHTML='<h2>퍼즐 수첩</h2>'+(task&&lesson.simple?'<p class="gdGoal">'+task.stage.goal+'<small>'+task.stage.tip+'</small></p>':'')+
     '<div class="gdMakes">'+makes+'</div><div class="help">'+items.join('')+'</div><button class="big green">퍼즐로 돌아가기</button>';
   $('work').append(whole(book));book.querySelector('button').onclick=()=>book.close();
   book.onclose=()=>book.remove();book.showModal();
 }
 function start(o){
   help={moves:0,tools:0,sparkle:0,...o.helpers};cap=BELT+help.tools;
   run++;opts=o;R=o.res;$('work').scrollTop=$('work').scrollLeft=0;gains={};shown={};moves=MOVES+2*help.moves;combo=0;best=0;picked=0;busy=false;sel=-1;settled=false;spare=0;party=hurry=false;
   $('siteName').textContent=o.site.name;$('siteLine').textContent=o.site.line+' · '+R.find(r=>r.id===o.site.res).name+' ×2';
   document.querySelector('#work .moves')?.classList.remove('low');
   $('work').classList.remove('fever');layer().replaceChildren();
   if(!$('cells').children.length)$('cells').innerHTML='<i></i>'.repeat(N*N);
   tip('같은 재료 셋을 한 줄로 맞추면 그만큼 가져가요. 넷이면 줄무늬, 다섯이면 무지개! 실패는 없어요.');
   clearInput();encore=-1;clearGift();
   B.setAttribute('aria-label','퍼즐 판 · 방향키로 이동, 엔터로 선택, H로 힌트');
   const stage=o.stage||(Number.isInteger(o.challenge)?challenges[o.challenge]:null);
   lesson=kitFor(stage,globalThis.Haven?.state);
   if(o.tools)lesson={...lesson,tools:Object.keys(prices).filter(k=>o.tools.includes(k))};
   $('work').classList.toggle('learning',lesson.simple);
   $('work').classList.toggle('firstSwap',lesson.first);
   $('burstBtn').hidden=!lesson.drum;
   $('threadStatus').hidden=!lesson.thread;
   $('gainBar').hidden=lesson.focusGoal;
   $('threadMarks').replaceChildren();
   // A winning run warms the frame of the board, up to a rainbow.
   const streak=lesson.simple?0:o.streak||0;$('work').dataset.run=Math.min(5,streak);
   $('runBadge').hidden=streak<2;$('runBadge').innerHTML='<b>'+streak+'</b>연승';
   $('burstBtn').classList.toggle('goldenDrum',!!o.golden);
   rhythm=(o.partner?.boost==='beat'?4:2)+Number(!stage&&!!o.golden);fever=null;next=null;$('work').classList.remove('feverTime');drawFever();roundFired=roundRockets=roundBest=0;
   updateMeter();
   board=Puzzle.prime(Puzzle.create(COLORS),stage?.id??0,stage?.crates);
   task=stage?newTask(stage,board,o.partner):null;
   kit=task||{charge:firstCharge(o.partner),tool:''};
   mountKit();
   $('work').classList.toggle('freeWork',!stage);
   if(stage){moves=stage.moves+help.moves;mountTask()}
   else tip(lesson.drum?'반짝이는 특수 조각 두 개를 맞바꿔요. 연쇄를 이어 불꽃북을 채워 보세요!':'같은 재료를 셋씩 맞춰요. 반짝이는 두 조각을 바꾸면 펑!');
   startMoves=moves;
   if(task?.trial||stage?.fresh)tip(stage.tip);
   // Gifted special pieces sit on plain pieces, so nothing matches early.
   if(help.sparkle&&!lesson.first&&!lesson.simple){
     const plain=board.map((p,i)=>p&&!p.p?i:-1).filter(i=>i>=0);
     for(let k=0;k<help.sparkle&&plain.length;k++){
       const i=plain.splice(Math.floor(Math.random()*plain.length),1)[0];
       board[i]={...board[i],p:['row','col','bomb'][k%3]};
     }
   }
   pair=lesson.thread?StarThread.board(stage,board,task,R.findIndex(r=>r.id===o.site.res)):null;
   if(pair)StarThread.draw(pair);
   $('movesLeft').textContent=moves;
   $('pieces').replaceChildren();layout(board);gainBar();
   window.addEventListener('keydown',onKey);
   window.addEventListener('blur',clearInput);
   document.addEventListener('visibilitychange',clearInput);
   anim($('board'),[{transform:'scale(.85)',opacity:.3},{transform:'none',opacity:1}],300);
   // Pieces drop in row by row.
   [...$('pieces').children].forEach(el=>{
     const i=+el.dataset.i,row=Math.floor(i/N);
     anim(el.firstChild,[{transform:'translateY(-'+(120+row*40)+'%) scale(.6)',opacity:0},{transform:'translateY(8%) scale(1.05)',opacity:1,offset:.75},{transform:'none'}],420,'ease-out',(N-1-row)*45+(i%N)*12);
   });
   hint(false);twinkle();
 }
 globalThis.HavenWork={start,challenges,prepareStage};
 globalThis.HavenWork.storyStage=storyStage;
 globalThis.HavenWork.toolInfo=Object.freeze({names:toolNames,tips:toolTip,prices});
})();
