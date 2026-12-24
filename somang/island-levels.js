// 풍선 우체국 · each envelope fixes the goals and terrain, not the refill.
// A retry or an old postcard needs only the chapter and the chosen reply.
(() => {
 'use strict';
 const cells=Array.from({length:49},(_,i)=>i);
 // Cut-paper pictures, 7 by 7. One of them is the heart of every board and
 // always stands upright and whole; everything else is laid out around it.
 const ART=Object.entries({
   heart:'........##.##.#..#..##.....#.#...#...#.#.....#...',
   fullheart:'........##.##.##############.#####...###.....#...',
   star:'...#......#....#.#.#...###..#######..#.#...#...#.',
   diamond:'...#.....#.#...#...#.#.....#.#...#...#.#.....#...',
   gem:'........#####.#..#..#.#.#.#...###.....#..........',
   flower:'..#.#...#.#.#.#..#..#.##.##.#..#..#.#.#.#...#.#..',
   tulip:'.......#..#..###.#.#########.#####....#.....###..',
   butterfly:'#.....###.#.###.###.#.#.#.#.#.###.###.#.##.......',
   smile:'..###...#...#.#.#.#.##.....###...##.#####........',
   cross:'...#......#....#####....#......#......#......#...',
   fish:'.........###.#.#...###.#...#.#...##..###.#.......',
   crown:'.......#..#..##.#.#.###...###.....########.......',
   house:'...#.....#.#...#...#.#######.#.#.#..#.#.#..#####.',
   tree:'...#.....###...#.#.#...###...#.#.#.#######...#...',
   moon:'..###...##....##.....##.....##......##......###..',
   umbrella:'..###...#.#.#.#..#..########...#....#.#.....#....',
   snow:'#..#..#.#.#.#...###..#######..###...#.#.#.#..#..#',
   rabbit:'.#...#..#...#..#...#..#####.#.#.#.##..#..#.#####.',
   cat:'.......#.....###...###.###.##.#.#.##..#..#.#####.',
   bell:'...#.....###...#...#..#...#..#...#.#######...#...',
   note:'..#####..#...#..#...#..#...#.##..#####.###.#...#.',
   key:'..###....#.#....###.....#......##.....#......##..',
   boat:'...#......##.....###....#...#######.#...#...###..',
   gift:'.#...#...#.#..########..#..#########..#..########',
   letter:'.......#########...###.#.#.##..#..##.....########',
   mushroom:'..###...#.#.#.#.....########..#.#....#.#....###..',
   leafring:'..#.#...#...#.#.....#.......#.....#.#...#...#.#..',
   clover:'..#.#...#####.#######.#.#.#.#######.#####....#...',
   wave:'........#...#.#.#.#.#...#....#...#.#.#.#.#...#...',
   ladder:'#.....##.....#.#...#...#.#.....#.....#.#...#...#.',
   candle:'...#.....#.#.....#.....###....#.#....#.#...#####.',
   apple:'....#.....#....##.##.#.....##.....#.#...#...#.#..',
   bird:'........#...#.#.#.#.#...#.....###.....#.....#.#..',
   sun:'...#....#...#...###..#.#.#.#..###...#...#....#...',
   petals:'.#...#.#.#.#.#.#...#....#....#...#.#.#.#.#.#...#.',
   dots:'#.#.#.#.......#.#.#.#.......#.#.#.#.......#.#.#.#',
   hour:'#######.#...#...#.#.....#.....#.#...#...#.#######',
   spiral:'#######......#.####.#.#..#.#.##...#......########',
   paw:'.........#.#..#.....#...#.....###...#####..##.##.',
   ribbon:'.......##...###.#.#.##..#..##.#.#.###...##.......'
 }).map(([name,rows])=>{
   const at=cells.filter(i=>rows[i]==='#'),left=new Set(at);let parts=0;
   while(left.size){
     const line=[left.values().next().value];left.delete(line[0]);parts++;
     while(line.length){const i=line.pop();for(const j of [i%7?i-1:-1,i%7<6?i+1:-1,i-7,i+7])if(left.delete(j))line.push(j)}
   }
   return {name,cells:at,parts}
 });
 const HEART=[1,2,4,5,7,9,10,11,13,14,20,22,26,30,32,38];
 // Ways to fill the ground around a picture. Each is the same on the left and
 // on the right, so that a board looks laid out and never merely scattered.
 const far=(i,x,y)=>Math.abs(i%7-x)+Math.abs((i/7|0)-y),mid=i=>Math.abs(i%7-3);
 const GROUND=[
   i=>far(i,3,3),i=>-far(i,3,3),i=>(mid(i)+(i/7|0))%2*20+far(i,3,3),i=>Math.abs((i/7|0)-3)*3-mid(i),
   i=>mid(i)*5+(i/7|0),i=>-mid(i)*5+(i/7|0),i=>-(i/7|0)*4+mid(i),i=>(i/7|0)*4-mid(i),
   i=>Math.abs(mid(i)-Math.abs((i/7|0)-3))*5+mid(i),i=>(mid(i)%2)*12+((i/7|0)%2)*12+mid(i)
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
 const FROM={vines:4,lamps:11,clocks:19,deep:30,grow:60,crates:90,sturdy:120},NEW=['vines','lamps','clocks','crates'];
 const MAIL=.9,FIELD=.9,THICK=1.5,NEED=4.6,BOOM=.95,POWERS=.95;
 const heat=chapter=>chapter<4?0:Math.min(7,chapter/31);
 // No two episodes run have the same rhythm: a short sprint, a long haul or an
 // even walk may stand at any of the middle letters.
 const RHYTHM=[[1,1,.65,1.2,1.1],[1,.7,1.25,1,1.15],[.8,1.2,1,.65,1.2],[1,1,1.2,.7,1.1],[.7,1.1,.75,1.25,1.1],[1,1.25,1,1,1]];
 // Moves for letters 11 to 1080, both replies, from thousands of played boards:
 // see the level bake in island-levels-smoke.cjs (--bake).
 const MOVES='77888778ba9977ba978988bbee799877ff8b77cd8877ab8878dd9977eba8bb9978badbddee7787787799779c7888779d779999aacc777777997b77879977g878bbcc8877a878998877ba7899bb77baca779978ac78cc77b97777dd99cc778b77aa9777777777da7b78bb9977db9aaabb77997888bb887b7788aa779ab87799b977777788ea778777cc9777a9bb88cg8878aa7777ab789988779adb88dd898a7877bb77ab788899c977baaa88b97777aacc8977a89977bf8ccbbb9977a97888aa77aa8799ccb9789777aa77aa77bb88fa77788888cc77a977bb9977779977ae7787997777a99a9999779a77bbaab77777779977c9a988aac87777777789778777bbe977ab8877fba77788aa77997788bb77abc9bbaaa9777777887799778877c777bbbbaaac777788aaba77899977bb87a8bbaa77b977bbaa779a87aabb9898a8779977cb77dd99de778a8899c977ccaabb7777779977cc8b9aaa8877a999998877997788cc797a77778877aaaaaaaabb7777ccccab77a788ff8a77ad8877ae9777997777bb77aa7777ab9888aa877977779977aa77aaddgd77ba99bbbe777777bba877999977dc89bbaa9977a977bb88777a88bbcc87889b77bb77ca77aa99ab7788aaaafd77ab88cc7977779977ec8b9acc8877abbc999977aa77bbbb8a9b8777cc88ecbaaa88ee7777aa99bf779b77cccb77ba9977dd8977999977bb97997777bc9bccdddca87777dd77ee99aaaaca77da99aabb777777bb9a77abbb77fb8aacaa8877aa77999977ba99cceeaa9aaa77ee78bd779988ae7799cc99ea77cd77ee997777aa77gd9aab99aa77baadaabb77aa77cccc998a7977ee77dcddbb889d77779988bd779877ddca77bb7777ac8777888877ab98aaaa77bca9bbhhc8897777bb77cd9999aabd77baaa99bb777777cc88779a9977fd9899aa8877ac7799aa77cb99bbee7998cc77bb77ca77aa99de7789aa99be77db77cca877779977ce799a999977eecdaacc77ca77aabba9999977ee77bccb88aafb7877aa99bd778999ccab77decc77cc787799cc77ab89ccdd77dddeaadd99987777aa77bf9baa88cd77ac99ccde777777cc8a77aa9977ee9cbebbaa77bb77bbaa77ddbcbbddcb989a779978dd77eeaacf77da88aacc77bb77ee997777aa77de88a9bbaa779cdcddbb77eb77aabbcb9c9977bb77efabaabbcd7777aa99ed77a988cc9977efaa77de997799aa77dcbbaabb77dddebbffaaba7777bb77ffadbb99fg77dcbbccef777788ffba77bbaa77ic99cb999977df77ddbb78eecbaajjdcbddc77dd77ce77aaaafh77cbcceedd77ec77ddac7777aa77debbbbaaaa77ab9abbcc77dg77bbeeec9a9977cc87fdcdccaade7777bb99ff77bb88ffdb77fdaa77ffcb77ddbb77debcbbbb77fefeaaeeab9b7788ff88ffcbaaccde77fg99cccd777799ff9c78cecc77hcaadcbbaa77dc77ccaa87egcacciicbcbdc77dd77de77bbaaef77aaccaafd77bc99ffcc7777bb77geabcbbb9977dcd9';
 // Beyond the story the same measure is estimated from what lies on the board.
 const LOAD={base:0,need:.09,powers:1,boom:1,whale:.4};
 function troubles(chapter,step,path){
   const pool=NEW.filter(k=>chapter>=FROM[k]);
   if(!pool.length)return [];
   const main=pool.find(k=>chapter===FROM[k])||chapter===FROM.sturdy&&'crates'||chapter===FROM.grow&&'vines'||pool[(chapter+(chapter>>3))%pool.length];
   if(chapter===FROM[main])return [main];
   // While there is only one of them, most boards still go without.
   if(pool.length<2)return step===3?[]:[main];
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
   const n=chapter*5+step,primed=Puzzle.PAIRS[n%6],tilt=roll(4);
   const orient=i=>{const x=i%7,y=i/7|0;return (tilt&2?6-y:y)*7+(tilt&1?6-x:x)};
   const free=new Set(cells);
   // The whale swims its whole course, so that comes before any marker.
   if(wants('whale')){
     stage.route=pick(routes).map(orient);
     for(const i of stage.route)free.delete(i);
     stage.whale=[12,13,15,path?16:17][tier]+Math.round(Math.min(hot,6)*.5);
     stage.whale=Math.min(stage.whale,2*stage.moves);
   }
   const fields=['rockets','clouds','ice'].filter(wants),trouble=extra.filter(wants);
   // Cells by the chosen ground, always both halves of a pair together.
   function around(count,ok=()=>true,look=pick(GROUND)){
     const out=[],seen=new Set(),order=[...free].filter(ok).sort((a,b)=>look(a)-look(b)||(a/7|0)-(b/7|0)||mid(a)-mid(b));
     for(const i of order){
       if(seen.has(i))continue;
       const j=i-i%7+6-i%7,pair=i!==j&&free.has(j)&&ok(j)?[i,j]:[i];
       pair.forEach(v=>seen.add(v));
       if(out.length+pair.length>count){if(!out.length)out.push(i);continue}
       out.push(...pair);
     }
     for(const i of out)free.delete(i);
     return out;
   }
   const lead=fields[0];
   if(lead){
     // Fireworks that touch go off together, so theirs is a broken outline.
     const want=(lead==='rockets'?15:17)+Math.round(hot*FIELD),clear=a=>a.cells.filter(i=>free.has(i)).length;
     const whole=ART.filter(a=>clear(a)>=a.cells.length*(stage.route?.55:1)&&(lead!=='rockets'||a.parts>=3)&&!(wants('mail')&&a.cells.length>20)&&Math.abs(clear(a)*beat**-.5-want)<=8);
     const fit=whole.length?whole:ART.filter(a=>a.parts>2);
     // Each letter of an episode has its own fifth of the album, turned by one
     // picture with every episode, so the same one seldom comes back soon.
     const own=list=>list.filter(a=>ART.indexOf(a)%5===step),at=list=>list[(chapter+path*(1+chapter%2))%list.length];
     const shape=intro?null:at(own(fit).length>1?own(fit):fit);
     stage[lead]=(intro?HEART:shape.cells).filter(i=>free.delete(i));
     if(!intro)stage.shape=shape.name;
   }
   // Room for what must still come, so that nothing is squeezed out.
   if(trouble.includes('crates')){
     const cap=Math.min(12,4+Math.round(hot*.95*beat));
     const spots=around(cap,i=>!primed.includes(i)&&!primed.includes(i-i%7+6-i%7),pick([GROUND[0],GROUND[1],GROUND[3],GROUND[5],GROUND[8],GROUND[9]]));
     const hard=chapter>=FROM.sturdy?Math.min(spots.length,2*Math.round((hot-2.6)*.75)):0;
     stage.crates=spots.map((i,k)=>[i,k<hard?2:1]);
     if(hard)stage.sturdy=true;
   }
   // Lamps keep off the rim, where a piece of the right kind is hard to bring.
   if(trouble.includes('lamps')){
     let c=roll(6);
     stage.lamps=around(Math.min(6,2+Math.round(hot*.5*beat)),i=>i%7&&i%7<6&&i>6&&i<42).map(i=>[i,(c=(c+1+roll(4))%6)]);
   }
   // Clocks ride high, so there is time to see them come down.
   if(trouble.includes('clocks')){
     stage.clocks=around(Math.min(6,2+Math.round(hot*.55*beat)),i=>i<28);
     stage.fuse=chapter<60?5:4;
   }
   if(wants('mail'))stage.mail=around(Math.min(16,size(7+tier+(finale?1:0)+roll(3)+hot*MAIL)),i=>i<35,pick([GROUND[2],GROUND[7],GROUND[5],GROUND[9]]));
   if(trouble.includes('vines')){
     stage.vines=around(Math.max(2,Math.min(13,free.size-3,4+Math.round(hot*1.1*beat))));
     if(chapter>=FROM.grow&&(chapter+step)%2===0)stage.grow=true;
   }
   for(const field of fields.slice(1)){
     const count=size((12+tier+roll(3)+hot*FIELD)*(trouble.length&&chapter>=4?.8:1));
     stage[field]=around(Math.max(2,Math.min(count,free.size-3)));
   }
   if(stage.ice&&chapter+step>1){
     // Thick ice in the middle of the drawing, thinner towards its edge.
     stage.ice.sort((a,b)=>far(a,3,3)-far(b,3,3)||mid(a)-mid(b)||a-b);
     const layers=Math.min(stage.ice.length-2,(finale?7:2)+tier+roll(3)+Math.round(hot*THICK));
     stage.thick=stage.ice.splice(0,Math.max(0,layers));
     if(chapter>=FROM.deep&&stage.thick.length>3)stage.deep=stage.thick.splice(0,Math.min(stage.thick.length-1,Math.max(2,Math.round((hot-.5)*1.4))));
   }
   if(wants('need'))stage.need=intro?26:chapter<4?36+6*tier+2*roll(3)+(stage.rockets?10:0)+(finale?10:0):2*Math.round((28+roll(4)+(stage.rockets?5:0)+hot*NEED)*beat);
   if(wants('boom'))stage.boom=chapter<4?(finale?6:4)+tier+(stage.rockets?1:0):size(6+roll(2)+(stage.rockets?1:0)+hot*BOOM);
   if(wants('powers'))stage.powers=chapter<4?4+tier:size(6+roll(2)+hot*POWERS);
   const baked=n>=10&&n<1080?parseInt(MOVES[2*(n-10)+path]||'',36):NaN;
   if(baked)stage.moves=baked;
   else if(n>=10)stage.moves=Math.max(8,Math.min(18,Math.round(Object.entries(LOAD).reduce((sum,[k,w])=>sum+(k==='base'?w:w*(stage[k]?.length??stage[k]??0)),0))));
   if(stage.whale)stage.moves=Math.max(stage.moves,Math.ceil(stage.whale/2));
   // The first board of a new trouble says what it does.
   const fresh=step===0||chapter===FROM.deep||chapter===FROM.sturdy||chapter===FROM.grow?Object.keys(FROM).find(k=>chapter===FROM[k]&&stage[k]):'';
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
