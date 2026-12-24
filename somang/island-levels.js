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
   // Every other episode opens with the busier of its first two boards.
   if(chapter>=4&&chapter%2&&step<2)step=1-step;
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
 // Every episode asks for a little more than the one before it. New troubles
 // arrive one at a time, each with an episode of its own to be learnt in.
 const FROM={vines:4,lamps:11,clocks:19,deep:30,grow:60},NEW=['vines','lamps','clocks'];
 const MAIL=.9,FIELD=.9,THICK=1.5,NEED=4.6,BOOM=.95,POWERS=.95;
 const heat=chapter=>chapter<4?0:Math.min(7,chapter/31);
 // No two episodes run have the same rhythm: a short sprint, a long haul or an
 // even walk may stand at any of the middle letters.
 const RHYTHM=[[1,1,.65,1.2,1.1],[1,.7,1.25,1,1.15],[.8,1.2,1,.65,1.2],[1,1,1.2,.7,1.1],[.7,1.1,.75,1.25,1.1],[1,1.25,1,1,1]];
 // Moves for letters 11 to 1080, both replies, from thousands of played boards:
 // see the level bake in island-levels-smoke.cjs (--bake).
 const MOVES='8877877ad8aa99a9977999eeea778899aa7877cf8877ab9878dd8877ca8899bb77a9a9aacc798878779977bc789988aa789a9999ca777788997877888877a8779abb8877b888888877ca8a99aa789c9888aa77a977aa77ca7787aaaacb77ba99bbb777777777c88977dd9977dae9bbbb87997888bb797a7777dd77bbb79999aa77778888aa778777bb9777cabbaacg7d78hh88779d89aabb77ab9a77ff7aa77877aa97be788899c877bcccdda87777aaccc97799aa77cc7abc99bb77a978999977af8899bbab78a777bb77aa779977c9777888bbad77bb77ccc977779977ab7787aa777798aaaabb77997799ffb787777788779a9a8899c9777788777a777877aa9977bbaa77d9877788cc77aa8777aa779adaccaa8a7777779977b9879977cd77a9aabb9b77777799cc77aa7777fc8aa9aa9977ba77aa7777b897aaaab889a77788779b77ddbbcg777988aad977be77cca877779977cb8a98aa8877acba8877779a77bbdd899777779977aac88888be7a77aacccb789a88cc8777ec9977ad7877999977ba89aa77779c8977bb9a877777aa77cb879999be77cb99aadb777788dd9877aaee77ac77cabb7777bf77bb88778e87ccaa887aaa77bb79ad779999bb779a99aagd77ba88bb9b7777bb77ce799baa9977caa9999977ab77eecc9b9b9977dd99cbaacc88fe7777dd99be779977cc8a77ec9977ff8a77aa9977cb99999977aa9bbbeeba977777ee87ceaaaaaabc77c9ccaacd777799bb7977abcc77eb8abc889977aa7799aa779f89bbdd79a9ba77bb97dd77bb99bg77abcc99fa78ba77dd9977779977fb9899bbaa779bb999aa77aa77bbbb79998877ee77cbcabb99bd77779977db779877dd8877bd8877bg8777887777aa99aa8877accbaaee99887777dd87ba98ccaaed779cbb99ab777777aa8977999977cb79cdcc8877aa7788bb77beaa99hhac8bca77aa77cb77cc99dd7798aa88af77ba77dd8a77779977cb8788aaaa778babbbaa77bb77aabb89a99877cc77bcbc88ccdb7777aaccbc778977bb9c77ccaa77ce7877888877ab9a99bb77acbc99dd89897777aa77ce99bb99eb77ab99bbcf777777cc7b77bd8877de89eabbbb77ab77ddaa77bdaacceeba99bb77bb77dc77bbaabd779999aacb77cd77cc9a7777aa77de89b9cc9977dbac99bb77db77bbcc8abb8a77cc77ecebddaadf7777ccaadc779977cc9977dfaa77ac997799bb77cdaaaaaa77ccedeeee8a997777aa77gdaa9999de77cc99ddcc777777eeca77bcaa77hi99ea999977cd77ddbb77cccdaahhac99be77dd77dd77bb99gf77acbbbbdb77bb77cc9a7777bb77cg89bcaabb77dcccaacc77cg77aadddba99977bb77eecdbbaadd7777bbaadc77ba77eeab77ecaa77dh8977aaaa77bcabbbbb77deccddeeaa9b7777dd9achcbbbccdf77dbaaaacc777788eeab77ccbb77bd9dcd889977bc77bbdd77bebcaahhaaabbb77dd78dd77bb99ff77cbaabbee77ae77cccd7777dd77gfaababbbb77ccbb';
 // Beyond the story the same measure is estimated from what lies on the board.
 const LOAD={base:0,need:.09,powers:.94,boom:.96,whale:.4};
 function troubles(chapter,step,path){
   const pool=NEW.filter(k=>chapter>=FROM[k]);
   if(!pool.length)return [];
   const main=pool.find(k=>chapter===FROM[k])||pool[(chapter+(chapter>>3))%pool.length];
   if(chapter===FROM[main]||pool.length<2)return step===3&&chapter!==FROM[main]?[]:[main];
   const other=pool[(pool.indexOf(main)+1+(chapter>>1)%(pool.length-1))%pool.length];
   if(step===0)return chapter<30?[]:[main];
   if(step===1)return [main];
   if(step===2)return chapter<90?[path?other:main]:[main,other];
   if(step===3)return chapter<60?[other]:path||chapter>=150?[main,other]:[other];
   return chapter<30?[main]:[main,other];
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
   // A tally gives the board its length. A trouble joins it, and takes the
   // place of a second field while there is only room for three goals.
   const extra=troubles(chapter,step,path),room=chapter<60?3:4;
   for(const k of extra){
     const field=list.findIndex((v,i)=>i&&['ice','mail','clouds','rockets'].includes(v)&&!(v==='rockets'&&step>1&&!path)&&!(v==='clouds'&&list.includes('whale')));
     if(list.length>=room&&field>0)list.splice(field,1);
     if(list.length<room)list.push(k);
   }
   const wants=k=>list.includes(k);
   const intro=chapter===0&&step===0;
   const tier=chapter===0?0:chapter<3?1:chapter<7||chapter%7===0?2:3;
   const finale=step===4,hot=heat(chapter),beat=chapter<4?1:RHYTHM[(chapter*5+(chapter>>2))%6][step],size=v=>Math.max(1,Math.round(v*beat));
   const stage={res,moves:[11,10,10,9,10][step]};
   if((tier===3&&step<4)||(tier===2&&step===2))stage.moves--;
   if(finale&&wants('boom')&&chapter<4)stage.moves++;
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
     place('mail',size(7+tier+(finale?1:0)+roll(3)+hot*MAIL),order.sort((a,b)=>a.key-b.key).map(v=>v.i));
   }
   // Clocks ride high, so there is time to see them come down.
   if(wants('clocks')){
     const high=cells.filter(i=>i<28).map(i=>({i,key:roll(1000)})).sort((a,b)=>a.key-b.key).map(v=>v.i);
     place('clocks',Math.min(6,2+Math.round(hot*.55*beat)),high);
     stage.fuse=chapter<60?5:4;
   }
   // Lamps keep off the rim, where a piece of the right kind is hard to bring.
   if(wants('lamps')){
     const inner=cells.filter(i=>i%7&&i%7<6&&i>6&&i<42).map(i=>({i,key:roll(1000)})).sort((a,b)=>a.key-b.key).map(v=>v.i);
     place('lamps',Math.min(6,2+Math.round(hot*.5*beat)),inner);
     let c=roll(6);stage.lamps=stage.lamps.map(i=>[i,(c=(c+1+roll(4))%6)]);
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
     if(chapter>=4)count=size(extra.length?count*.8:count);
     const keep=3+(wants('vines')?5:0);
     place(field,Math.max(1,Math.min(count,free.size-keep)),[...pattern,...fill]);
     motif=(motif+1+roll(shapes.length-1))%shapes.length;
   }
   if(stage.ice&&chapter+step>1){
     const layers=Math.min(stage.ice.length-2,(finale?7:2)+tier+roll(3)+Math.round(hot*THICK));
     stage.thick=stage.ice.splice(0,Math.max(0,layers));
     if(chapter>=FROM.deep&&stage.thick.length>3)stage.deep=stage.thick.splice(0,Math.min(stage.thick.length-1,Math.max(2,Math.round((hot-.5)*1.4))));
   }
   // Vines hang in a tangle, not one by one.
   if(wants('vines')){
     const count=Math.min(13,free.size-3,4+Math.round(hot*1.1*beat)),order=[...free].map(i=>({i,key:roll(1000)}));
     const seeds=order.sort((a,b)=>a.key-b.key).slice(0,2).map(v=>v.i),far=i=>Math.min(...seeds.map(s=>Math.abs(i%7-s%7)+Math.abs((i/7|0)-(s/7|0))));
     place('vines',Math.max(1,count),order.sort((a,b)=>far(a.i)-far(b.i)||a.key-b.key).map(v=>v.i));
     if(chapter>=FROM.grow&&(chapter+step)%2===0)stage.grow=true;
   }
   if(wants('need'))stage.need=intro?26:chapter<4?36+6*tier+2*roll(3)+(stage.rockets?10:0)+(finale?10:0):2*Math.round((28+roll(4)+(stage.rockets?5:0)+hot*NEED)*beat);
   if(wants('boom'))stage.boom=chapter<4?(finale?6:4)+tier+(stage.rockets?1:0):size(6+roll(2)+(stage.rockets?1:0)+hot*BOOM);
   if(wants('powers'))stage.powers=chapter<4?4+tier:size(6+roll(2)+hot*POWERS);
   const n=chapter*5+step,baked=n>=10&&n<1080?parseInt(MOVES[2*(n-10)+path]||'',36):NaN;
   if(baked)stage.moves=baked;
   else if(n>=10)stage.moves=Math.max(8,Math.min(18,Math.round(Object.entries(LOAD).reduce((sum,[k,w])=>sum+(k==='base'?w:w*(stage[k]?.length??stage[k]??0)),0))));
   if(stage.whale)stage.moves=Math.max(stage.moves,Math.ceil(stage.whale/2));
   // The first board of a new trouble says what it does.
   const fresh=step===0||chapter===FROM.deep||chapter===FROM.grow?Object.keys(FROM).find(k=>chapter===FROM[k]&&(k==='grow'?stage.grow:stage[k])):'';
   if(fresh)stage.fresh=fresh;
   const shown=stage.fresh||extra.find(k=>stage[k]);
   stage.tip=shown?Trials.RULES[stage.grow&&shown==='vines'?'grow':shown][1]:intro?'가운데 줄무늬와 폭죽을 맞바꾸면 하트가 펑!':
     stage.whale?'고래 칸을 노려요. 특수 조각과 함께 터지면 하트가 두 배예요!':
     stage.powers?'같은 재료 네 개를 2×2로 모아 나비를 만들어 보세요!':
     stage.clouds?'구름을 못 걷으면 점선 칸으로 번져요. 구석은 나비에게 맡겨요!':
     stage.thick?'진한 얼음은 여러 겹이에요. 불꽃북으로 먼저 금을 내 봐요!':
     stage.mail?'편지가 붙은 조각을 맞추거나 맨 아래까지 내려 보내요!':
     stage.rockets?'빨간 폭죽을 노려요. 이웃한 폭죽이 줄줄이 터져요!':
     '하늘색 칸의 얼음을 녹여요. 모서리 한 칸은 망치로 콕!';
   return stage;
 }
 globalThis.IslandLevels=Object.freeze({make});
})();
