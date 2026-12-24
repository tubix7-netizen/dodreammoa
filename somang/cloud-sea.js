// 구름 바다. Forecasts are deterministic and visible. A valid swap advances
// the weather once, after the entire cascade, even when it ends in a shuffle.
// Tools, the drum, hints and rejected swaps never advance this clock.
(() => {
 'use strict';
 const stages=[
   {name:'솜사탕 소나기',res:'water',moves:11,
    clouds:[0,3,6,8,12,16,17,18,22,26,31,37,39,42,48],need:46,
    tip:'구름 칸에서 맞춰요! 한 번도 못 맞히면 점선 칸에 구름이 생겨요.'},
   {name:'우르르 팝콘',res:'wheat',moves:10,
    clouds:[0,2,4,6,14,17,20,22,26,29,33,38,43,47],
    rockets:[1,5,8,12,15,19,23,24,25,36,40],need:48,
    tip:'구름 옆 빨간 폭죽을 노려요. 번지는 불꽃도 구름을 걷어 줘요!'},
   {name:'얼음 조각배',res:'stone',moves:10,
    clouds:[0,3,6,9,11,15,19,21,27,29,33,37,39,45],
    ice:[2,4,8,12,16,18,30,32,36,40,44,46],thick:[10,17,24,31,38],
    tip:'연쇄 중 한 번만 구름을 걷어도 안 늘어요. 두 겹 얼음도 녹여요.'},
   {name:'꼬마 고래의 하품',res:'flower',moves:9,
    clouds:[1,3,5,7,13,15,19,23,25,29,33,35,41,43,47],
    route:[24,17,16,22,30,38,32,26,18,17],whale:9,
    tip:'고래 칸을 맞히면 하트 +1! 특수 조각이 함께 터지면 +2예요.'},
   {name:'산들바람 엽서',res:'wood',moves:11,
    clouds:[0,3,6,7,13,14,20,22,24,26,29,33,37,39,42,45,48],
    mail:[1,2,4,5,8,9,10,11,12,16,18],need:50,
    tip:'편지를 바닥까지 내리면 배달 끝! 불꽃북으로 구름을 마구 두드려요.'},
   {name:'반짝이는 산호',res:'fruit',moves:9,
    clouds:[1,5,8,12,15,19,24,28,34,36,40,44,46],
    rockets:[2,3,4,10,16,17,18,29,30,32,33,37,39],
    thick:[0,6,9,11,21,23,25,27,31,42,45,48],
    tip:'구름 사이 폭죽을 이어 터뜨려요. 남은 얼음은 번개로 쭉!'},
   {name:'꽃구름 왈츠',res:'flower',moves:11,
    clouds:[0,2,4,6,8,12,14,17,20,23,25,28,31,34,36,40,44,46],need:54,powers:4,
    tip:'줄무늬와 무지개를 만들어요. 고른 꽃은 한 송이가 두 송이!'},
   {name:'고래의 숨바꼭질',res:'water',moves:10,
    clouds:[2,4,8,12,14,20,21,27,29,33,37,39,42,45,48],
    rockets:[0,6,7,13,15,19,22,26,30,32,38],
    route:[24,16,10,18,25,31,23],whale:12,
    tip:'한 번 움직이면 고래가 헤엄쳐요. 도구와 북을 쓰면 제자리에 있어요.'},
   {name:'포도송이 구름섬',res:'fruit',moves:11,
    clouds:[1,3,5,7,9,11,13,14,17,20,22,24,26,29,31,33,35,41,43,47],need:52,boom:5,
    tip:'특수 조각을 터뜨리면 발동 횟수가 올라요. 과일도 꼭 챙겨요!'},
   {name:'별빛 유리성',res:'stone',moves:10,
    clouds:[0,2,4,6,8,10,12,15,19,23,25,28,31,34,37,39,43,47],
    ice:[3,9,11,14,20,21,27,30,32,36,40,44,46],thick:[7,13,16,18,24,29,33,42,45,48],boom:5,
    tip:'구름과 겹얼음이 한 줄에 보이면 번개를 써요. 고드름이 와르르!'},
   {name:'하늘 우체국',res:'wheat',moves:10,
    clouds:[0,6,7,13,14,17,20,22,26,28,34,37,39,42,45,48],
    mail:[1,3,5,8,10,12,15,19,23,25,30,32],
    powers:5,
    tip:'편지 넷을 한 줄로 맞춰도 배달돼요. 특수 조각을 다섯 개 만들어요.'},
   {name:'잠꾸러기 고래',res:'flower',moves:11,
    clouds:[1,2,4,5,7,13,15,19,21,27,29,33,35,41,43,44,46,47],
    rockets:[3,10,17,23,24,25,31,38,45],
    route:[16,8,0,14,28,42,36,30,32,40,48,34,20,6,12,18],whale:14,
    tip:'왕관 고래에게 하트를 보내요. 특수 조각과 고래를 같이 맞히면 +2!'}
 ];
 function start(stage){
   const clouds=new Set(stage.clouds);
   const sky={clouds,turn:0,forecast:-1,whale:stage.route?.[0]??-1,cleared:0};
   return sky;
 }
 // A new cloud always grows off the edge of a surviving one. Avoid covering
 // another marker, including squares that the little whale will visit later.
 function forecast(task){
   const {sky,stage,ice,rockets}=task;
   const options=new Set();
   for(const source of sky.clouds){
     for(const i of Puzzle.beatCells(source)){
       if(!sky.clouds.has(i)&&!ice[i]&&!rockets.has(i)&&!stage.crates?.some(v=>v[0]===i)&&!stage.route?.includes(i))options.add(i);
     }
   }
   sky.forecast=options.size?[...options][(sky.turn*7+stage.id)%options.size]:-1;
 }
 function hit(task,step){
   const {sky,left}=task;
   let points=0;
   for(const i of [...step.removed,...step.made]){
     if(sky.clouds.delete(i))sky.cleared++;
     if(sky.whale===i)points=step.fired.length?2:1;
   }
   if(points){
     left.whale=Math.max(0,left.whale-points);
     if(!left.whale)sky.whale=-1;
   }
   left.clouds=sky.clouds.size;
 }
 function settle(task,swap){
   const {sky,left,stage}=task;
   let spread=false;
   if(swap){
     if(!sky.cleared&&sky.clouds.size&&sky.forecast>=0){
       sky.clouds.add(sky.forecast);spread=true;
     }
     sky.turn++;
     if(left.whale)sky.whale=stage.route[sky.turn%stage.route.length];
   }
   left.clouds=sky.clouds.size;
   sky.cleared=0;
   forecast(task);
   return spread;
 }
 function weight(sky,i){
   return sky?.whale===i?13:sky?.clouds.has(i)?6:0;
 }
 globalThis.CloudSea=Object.freeze({stages,start,forecast,hit,settle,weight});
})();

// 새 방해꾼 · crates, vines, lamps and clocks join the story one at a time.
//  crates stand in their cell (engine.js): a match beside one or any blast breaks it.
//  vines  a tied piece cannot be swapped until something bursts on its cell;
//         from the third town they also creep on when nothing was cut.
//  lamps  belong to a cell and light when a piece of their own kind bursts there,
//         or when a special piece reaches them.
//  clocks ride on a piece. One that runs out takes a move and starts again.
(() => {
 'use strict';
 const N=7,near=i=>[i%N?i-1:-1,i%N<N-1?i+1:-1,i-N,i+N].filter(j=>j>=0&&j<N*N);
 function start(stage,grid){
   if(!stage.vines&&!stage.lamps&&!stage.clocks&&!stage.crates)return null;
   const t={vines:new Set(stage.vines||[]),grow:!!stage.grow,next:-1,cut:0,lamps:new Map(stage.lamps||[]),fuse:stage.fuse||0,
     clocks:new Map((stage.clocks||[]).map((i,k)=>[grid[i].id,stage.fuse+k%2]))};
   return t;
 }
 const copy=t=>t&&{...t,vines:new Set(t.vines),lamps:new Map(t.lamps),clocks:new Map(t.clocks)};
 function hit(task,step){
   const t=task.trial,left=task.left;
   for(const i of [...step.removed,...step.made]){
     const tile=step.before[i];
     if(t.vines.delete(i))t.cut++;
     if(t.lamps.has(i)&&(step.fired.length||t.lamps.get(i)===tile.c))t.lamps.delete(i);
     t.clocks.delete(tile.id);
   }
   if('crates' in left)left.crates=step.after.filter(v=>v.box).length;
   count(t,left);
 }
 function count(t,left){
   if('vines' in left)left.vines=t.vines.size;
   if('lamps' in left)left.lamps=t.lamps.size;
   if('clocks' in left)left.clocks=t.clocks.size;
 }
 // Shown before it happens, like the clouds' forecast.
 function forecast(task){
   const t=task.trial;t.next=-1;
   if(!t.grow||!t.vines.size||t.vines.size>=16)return;
   const spots=new Set();
   for(const i of t.vines)for(const j of near(i))
     if(!t.vines.has(j)&&!t.lamps.has(j)&&!task.stage.crates?.some(v=>v[0]===j)&&!task.ice[j]&&!task.rockets.has(j)&&!task.sky?.clouds.has(j)&&task.sky?.forecast!==j&&!task.stage.route?.includes(j))spots.add(j);
   if(spots.size)t.next=[...spots][(t.vines.size*5+task.stage.id)%spots.size];
 }
 const open=(task,a,b)=>!task?.trial||!task.trial.vines.has(a)&&!task.trial.vines.has(b);
 const legal=(task,moves)=>task?.trial?.vines.size?moves.filter(m=>open(task,m.a,m.b)):moves;
 // After every action. Ropes never leave a board without a move.
 function settle(task,grid,swap){
   const t=task.trial,out={grew:false,rang:0,loose:0};
   if(swap){
     for(const [id,n] of t.clocks){if(n>1)t.clocks.set(id,n-1);else{out.rang++;t.clocks.set(id,t.fuse)}}
     if(t.grow&&!t.cut&&t.next>=0&&t.vines.size){t.vines.add(t.next);out.grew=true}
   }
   t.cut=0;
   if(t.vines.size){
     const all=Puzzle.moves(grid);
     while(t.vines.size&&all.length&&!legal(task,all).length){
       const m=all.reduce((a,b)=>t.vines.has(b.a)+t.vines.has(b.b)<t.vines.has(a.a)+t.vines.has(a.b)?b:a);
       for(const i of [m.a,m.b])if(t.vines.delete(i))out.loose++;
     }
   }
   if('crates' in task.left)task.left.crates=grid.filter(v=>v.box).length;
   count(t,task.left);forecast(task);
   return out;
 }
 // What a burst on cell i is worth, for hints, seekers and the drum.
 function weight(t,i,tile,fired=0){
   if(!t)return 0;
   if(tile.box)return 9;
   const n=t.clocks.get(tile.id);
   return (t.vines.has(i)?7:0)+(t.lamps.has(i)&&(fired||tile.p||t.lamps.get(i)===tile.c)?13:0)+(n?6+(n<3?5:0):0);
 }
 const RULES={
   crates:['상자','상자는 움직일 수 없어요. 바로 옆에서 맞추면 와장창 부서져요!'],
   sturdy:['튼튼한 상자','쇠띠를 두른 상자는 두 번 부딪쳐야 부서져요!'],
   vines:['덩굴','덩굴에 묶인 조각은 옮길 수 없어요. 그 칸을 터뜨리면 풀려요!'],
   lamps:['등불','등불과 같은 조각을 그 칸에서 맞추거나, 특수 조각을 터뜨려 불을 켜요!'],
   clocks:['시계','숫자가 0이 되면 손길이 하나 줄어요. 그 전에 터뜨려요!'],
   deep:['세 겹 얼음','숫자만큼 여러 번 맞춰야 녹아요!'],
   grow:['자라는 덩굴','덩굴을 하나도 못 풀면 점선 칸으로 자라나요!']
 };
 globalThis.Trials=Object.freeze({start,copy,hit,forecast,settle,open,legal,weight,RULES});
})();
