// 풍선 우체국 · each envelope fixes the goals and terrain, not the refill.
// A retry or an old postcard needs only the chapter and the chosen reply.
(() => {
 'use strict';
 const cells=Array.from({length:49},(_,i)=>i);
 // Cut-paper motifs. Mirrors and rotations also apply to the whale's course.
 const shapes=[
   [1,2,4,5,7,9,10,11,13,14,20,22,26,30,32,38], // heart
   [2,3,4,8,12,14,16,18,20,21,27,29,33,37,39,45], // balloon
   [1,5,7,9,11,13,14,17,20,22,24,26,28,31,34,36,40], // wings
   [3,9,11,14,15,19,20,22,26,30,32,36,38,40,42,48], // star
   [3,8,10,12,16,17,18,21,22,23,25,26,27,30,31,32,36,38,40,45], // snowflake
   [2,4,8,10,12,14,20,22,26,28,34,36,38,40,44,46], // flower
   [2,3,4,5,6,9,13,16,20,23,27,29,30,33,34,35,36,39,40], // music
   [0,6,8,12,16,18,22,23,24,25,26,29,33,36,40,43,44,45,46,47], // crown
   [2,3,4,8,10,12,14,17,20,21,24,27,28,29,30,32,33,34,36,40], // bell
   [3,9,11,15,19,22,24,26,28,29,30,32,33,34,38,44,46], // rocket
   [1,2,3,10,12,14,17,19,21,22,23,25,26,27,29,31,34,36,38,45,46,47], // pinwheel
   [3,9,11,15,16,17,18,19,21,27,28,30,32,34,35,41,43,44,45,46,47] // cabin
 ];
 const routes=[
   [24,16,8,14,28,36,30,24,18,12,20,34,40,32],
   [17,9,8,15,23,31,25,19,12,11],
   [24,16,10,18,26,32,38,30,22],
   [16,8,14,22,30,38,46,40,32,24]
 ];
 const first=[
   ['rockets','need'],
   ['ice','mail'],
   [['rockets','boom'],['clouds','powers']],
   [['rockets','ice','need'],['clouds','mail','need']],
   [['rockets','clouds','whale'],['clouds','mail','whale']]
 ];
 function goals(chapter,step,branch,theme,pick){
   if(!chapter)return step<2?first[step]:first[step][branch];
   const arrival=['clouds','rockets','mail','ice','rockets','ice'][theme];
   const bonus=()=>pick(['powers','need','boom']);
   if(step===0)return [arrival,arrival==='rockets'?'need':bonus()];
   if(step===1)return [arrival==='ice'?'clouds':'ice',arrival==='mail'?'rockets':'mail',bonus()];
   if(step===2)return [branch?'clouds':'rockets',branch?pick(['mail','ice']):pick(['mail','clouds']),bonus()];
   if(step===3)return [branch?'mail':'rockets','ice',pick(['need','powers'])];
   // Vary the final challenge. Never make the whale a permanent roadblock.
   if(chapter%3===1)return [branch?'ice':'rockets','clouds','need'];
   if(chapter%3===2)return [branch?'clouds':'rockets','ice','boom'];
   return [branch?'mail':'rockets','clouds','whale'];
 }
 // Every town asks for a little more than the one before it. The first third of
 // a town stays gentle, so a new place is never a wall.
 const MAIL=.9,FIELD=1.3,THICK=1.6,NEED=2.2,BOOM=.6,POWERS=.5;
 const TOWNS=[30,60,90,120,152,184,216];
 function heat(chapter){
   if(chapter<9)return 0;
   const t=TOWNS.findIndex(n=>chapter<n);if(t<0)return 7;
   const from=t?TOWNS[t-1]:0;return t+((chapter-from)*3>=TOWNS[t]-from?.5:0);
 }
 function make(chapter,step,branch,theme,res){
   const path=step<2?0:branch===1?1:0;
   // A small local PRNG keeps visiting the map independent from the game RNG.
   let seed=Math.imul(chapter,1664525)^Math.floor(chapter/4294967296)^Math.imul(step*12+theme*2+path+1,1013904223);
   const roll=n=>{
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     return Math.floor(seed/4294967296*n);
   };
   const pick=a=>a[roll(a.length)];
   const list=goals(chapter,step,path,theme,pick);
   const wants=k=>list.includes(k);
   const intro=chapter===0&&step===0;
   const tier=chapter===0?0:chapter<3?1:chapter<7||chapter%7===0?2:3;
   const finale=step===4,hot=heat(chapter);
   const stage={res,moves:[11,10,10,9,10][step]};
   if((tier===3&&step<4)||(tier===2&&step===2))stage.moves--;
   if(finale&&wants('boom')&&hot<2)stage.moves++;
   const tilt=intro?0:roll(8);
   function orient(i){
     let x=i%7,y=Math.floor(i/7);
     if(tilt&1)x=6-x;
     if(tilt&2)y=6-y;
     return tilt&4?7*x+y:7*y+x;
   }
   const free=new Set(cells);
   // Reserve the whole course before drawing markers. Mail must be placed
   // before competing fields, because it needs space to drop downwards.
   if(wants('whale')){
     stage.route=pick(routes).map(orient);
     for(const i of stage.route)free.delete(i);
     stage.whale=[12,13,15,path?16:17][tier]+Math.round(Math.min(hot,6)*.5);
     if(hot>=1)stage.moves--;
     stage.whale=Math.min(stage.whale,2*stage.moves);
   }
   function place(field,count,shape){
     const selected=[];
     for(const i of shape){
       if(selected.length===count)break;
       if(free.delete(i))selected.push(i);
     }
     stage[field]=selected;
   }
   if(wants('mail')){
     const eligible=cells.filter(i=>i<35);
     // Offset the rows of envelopes, keeping the top of the board busiest.
     const order=eligible.map(i=>({i,key:Math.floor(i/7)*5+roll(17)}));
     place('mail',7+tier+(finale?1:0)+roll(3)+Math.round(hot*MAIL),order.sort((a,b)=>a.key-b.key).map(v=>v.i));
   }
   let motif=intro?0:(theme*2+step+chapter+roll(5))%shapes.length;
   const fields=['rockets','clouds','ice'].filter(wants);
   for(const field of fields){
     const pattern=shapes[motif].map(orient);
     const fill=cells.slice();
     for(let i=fill.length-1;i>0;i--){
       const j=roll(i+1);
       [fill[i],fill[j]]=[fill[j],fill[i]];
     }
     // Lone targets get the full drawing plus two little satellites. On
     // mixed maps keep room for the next field and the forecast marker.
     const secondary=field!==fields[0];
     let count=pattern.length;
     if(field==='rockets'&&!intro)count=12+roll(4);
     if(secondary)count=12+tier+roll(3);
     if(field==='ice'&&fields.length===1)count=16+tier+roll(3);
     if(!intro&&!stage.mail&&fields.length===1)count=pattern.length+2;
     count+=Math.round(hot*FIELD);
     place(field,Math.min(count,free.size-3),[...pattern,...fill]);
     motif=(motif+1+roll(shapes.length-1))%shapes.length;
   }
   if(stage.ice&&chapter+step>1){
     const layers=Math.min(stage.ice.length-2,(finale?7:2)+tier+roll(3)+Math.round(hot*THICK));
     stage.thick=stage.ice.splice(0,layers);
   }
   if(wants('need'))stage.need=intro?26:36+6*tier+2*roll(3)+(stage.rockets?10:0)+(finale?10:0)+2*Math.round(hot*NEED);
   if(wants('boom'))stage.boom=(finale?6:4)+tier+(stage.rockets?1:0)+Math.round(hot*BOOM);
   if(wants('powers'))stage.powers=4+tier+Math.round(hot*POWERS);
   stage.tip=intro?'가운데 줄무늬와 폭죽을 맞바꾸면 하트가 펑!':
     stage.whale?'고래 칸을 노려요. 특수 조각과 함께 터지면 하트가 두 배예요!':
     stage.powers?'같은 재료 네 개를 2×2로 모아 나비를 만들어 보세요!':
     stage.clouds?'구름을 못 걷으면 점선 칸으로 번져요. 구석은 나비에게 맡겨요!':
     stage.thick?'짙은 얼음은 두 겹이에요. 불꽃북으로 먼저 금을 내 봐요!':
     stage.mail?'편지가 붙은 조각을 맞추거나 맨 아래까지 내려 보내요!':
     stage.rockets?'빨간 폭죽을 노려요. 이웃한 폭죽이 줄줄이 터져요!':
     '하늘색 칸의 얼음을 녹여요. 모서리 한 칸은 망치로 콕!';
   return stage;
 }
 globalThis.IslandLevels=Object.freeze({make});
})();
