// One coordinate system for the artist, the walker, the garden and the atlas.
// Width is twice height. An address stays in its original save slot and district.
globalThis.TownPlan=(()=>{
 'use strict';
 // The map is drawn this many times larger than the original 2:1 picture
 // (the camera is close), while every figure divides its width by the same
 // number. Addresses keep their percentages, so the village spreads out and
 // the walk from one quarter to the next takes a little journey.
 // The ground is painted as the 1.5x world (`paint`) and shown `zoom` times
 // larger, so the camera sits closer and lanes, hedges and flowers grow with
 // it. On screen, buildings and structures are drawn `big` times their old
 // size, trees `tree` times (they already crowd the houses) and Dream and
 // the neighbours `tiny` times theirs, so the houses tower over the little
 // ones. `girth` is the part of a building that stands in the way of a walk:
 // roofs and awnings reach further than the walls.
 // To move the camera, multiply all of these except `paint` by one number.
 const zoom=2.36,paint=1.5,big=2.24,tree=1.71,girth=1.89,tiny=1;
 const start={x:50,y:62};
 const addresses=[
   [43.3,46.4,1],[56.9,47.7,1],[39,56,1],[62.6,53,1],[47.3,81,1],
   [34.4,30.2,1],[65.8,32.1,1],[41.6,28.4,2],[57.5,25.2,2],
   [34.3,80.8,2],[38,89,3],[54.4,84.2,3],[62.1,84.7,3],[66.3,72.2,3],
   [6.4,34.7,4],[16.1,42,4],[8.8,56.5,4],[18.9,59,4],[5.8,79.3,5],[15.3,88.4,5],
   [83,31,6],[93.6,27.1,6],[84.2,49.3,6],[94.6,54.2,6],[81.8,77,7],[92.1,88.5,7],
   [38,43,2],[48,22,2],[62.3,40.5,2],[38,72.2,2],[51,75,3],[61.7,68,3],
   [33,54,3],[67.3,49,3],[10.4,45.3,4],[16.6,73.35,5],[88.5,41.2,6],[94.4,73,7],
   [35.8,18,5],[64,19,5]
 ];
 const places=addresses.map(([x,y,lv],i)=>({x,y,lv,big:i<26}));
 // Two waterways with different bends, pools and delta mouths.
 function originalBank(y){
   const w=25+1.7*Math.cos((y+4)*.117)+.5*Math.sin(y*.219);
   const e=74.8+1.58*Math.sin(y*.132-1.24)-.47*Math.cos(y*.224);
   const bowl=(cy,r)=>Math.exp(-((y-cy)**2)/(r*r));
   const a=2.35+.44*Math.cos(y*.119)+bowl(52,8)*.7+bowl(99,7)*2;
   const b=2.26+.27*Math.sin(y*.139)+bowl(63,10)*1.65+bowl(98,6)*1.65;
   return {w:[w-a,w+a],e:[e-b,e+b]}
 }
 const bridges=[{side:'w',y:36,h:3.2},{side:'w',y:72,h:3.1},{side:'e',y:35.5,h:3.15},{side:'e',y:64,h:3.3}];
 // The broad streets meet at the market. Narrow lanes loop back via the yards.
 const roads=[
   [[0,48],[5,46],[8,41],[12,38],[18,36],[21,36],[31,36],[36,35],[41,35.5],[46,39],[50,40],[55,38.5],[60,34],[64,36],[68,35.5],[81,35.5],[87,35],[91,37.5],[96,35],[100,32]],
   [[0,68],[5,66],[10,67],[14,70],[19,72],[32,72],[36,67],[40,63],[44,62],[49,62],[53,62.8],[57,62.3],[62,60],[66,61.2],[69,64],[81,64],[86,63],[90,66],[94,65],[100,62]],
   [[43,1],[41,11],[44.8,18],[45,27],[46,39],[47,43],[46.8,50],[46,56],[44.9,61],[45,66],[43,71],[43,77],[46,85],[45,91],[43,100]],
   [[50,62],[51.6,68],[57.6,72.6],[58.5,79],[57.8,90],[61.6,100]],
   [[54.6,9],[55,15],[53.1,22],[54,30],[55,38.5],[53.3,43],[53.6,50],[55,55],[55.1,61],[54,64]],
   [[31,36],[33,39],[34.7,46],[35,54],[37,59.8],[40,63],[42.8,71]],
   [[64,36],[65,42],[66,47],[65,55.7],[62,60],[60.2,67],[57.6,72.6]],
   [[37.4,59.8],[42,58],[46,56],[50,51],[55,55],[59.7,57.3],[65,55.7]],
   [[31.6,17],[38.5,22],[37.1,30],[36,35]],
   [[41.4,35.4],[41,40],[40,48.9],[42.5,51.5],[46.8,50]],
   [[53.6,50],[57,52.3],[60.3,48],[60.8,42],[60,34],[61.5,26],[60.9,13]],
   [[32,72],[31.8,80],[33.7,87],[40.4,85],[46,85],[51,88.8],[57.7,90],[63.6,90],[66.8,85],[65.6,77],[61.8,74.4],[57.6,72.6]],
   [[65.6,77],[69,72],[69,64]],
   [[7,4],[10.5,15],[10.4,28],[12,38],[12.6,45],[14.6,51],[13,59],[10.4,61.5],[10,67],[9.7,78],[12.6,85],[11,97]],
   [[4,18],[9,24],[15,28],[18,36],[19.1,44],[18.2,49.5],[14.6,51],[10.8,50],[5,53],[3.6,61],[5,66]],
   [[19,72],[19.8,66],[16,62.7],[13,59]],
   [[5,66],[2.5,77],[4,85],[8,88],[12.6,85],[17.7,81],[19,72]],
   [[83,6],[85,18],[88.5,24],[87,35],[89.5,41],[89,49],[87.5,55],[86,63],[86.6,75],[89,80],[87,89],[88,98]],
   [[81,35.5],[80,44],[81,52],[84,55],[87.5,55],[91.7,58.7],[96,57],[98,44],[96,35]],
   [[81,64],[80,68],[81,71],[85,71.5],[86.6,75],[90,78],[94,80],[97,88]],
   [[10.5,15],[16.8,21],[19,25],[18,36]],[[40.5,85],[42.8,77]],[[19.8,66],[20.2,59],[18.2,49.5]]
 ];
 const paths=[[1,[[40,63],[45,61.8],[49,62],[53,62.8],[57,62.3],[62,60],[65,56],[66,47],[64,36]]],
   [1,[[33,39],[36,35],[41,35.5],[46,39],[50,40],[55,38.5],[60,34],[64,36]]],
   [1,[[42.8,77],[43,71],[45,66],[45,61],[46,56],[47,50],[46,39],[41,35.5]]],
   [1,[[36,67],[40,63],[45,62],[50,62],[51.6,68],[57.6,72.6],[60.2,67],[62,60]]],
   [4,[[5,46],[8,41],[12,38],[18,36],[31,36],[36,35],[41,35.5]]],
   [4,[[12,38],[14.6,51],[13,59],[10.4,61.5],[10,67],[19,72],[32,72],[36,67],[40,63]]],
   [6,[[57,62.3],[62,60],[66,61.2],[69,64],[81,64],[86,63],[90,66],[94,65]]],
   [6,[[64,36],[68,35.5],[81,35.5],[87,35],[89.5,41],[89,49],[87.5,55],[86,63]]]];
 const walks=paths.map(([lv,pts])=>({lv,pts}));
 const props=[
   ['mill',15.7,25,7.1],['cottage2',6.5,20.5,5.2],['cottage',4.1,43.4,4.5],
   ['cottage',13,65.2,5.2],['bakeryCart',7.4,64,3.6],['cottage2',16.4,79.5,4.5],
   ['tower',50,36,8.1],['cottage',34.6,47,5],['cottage2',60.1,18.2,4.9],
   ['cottage2',43.2,55.6,4.4],['cottage',57.6,56.5,4.6],['bakeryCart',54.6,67.8,3.9],
   ['bakeryCart',40.6,61.4,3.3],['cottage',47.3,72.8,4.3],['cottage2',54.5,77,4.3],
   ['cottage',39.6,80,5.2],['gazebo',33.5,65,5.3],['cottage2',67.8,58,4.7],
   ['mill',63.8,77,5.2],['cottage',67.5,22.6,4.4],['gazebo',90.2,23,5.8],
   ['cottage2',93.6,46.4,5.4],['cottage',83.4,61.7,4.6],['cottage2',90.6,71.7,5.1],
   ['bakeryCart',94.6,62.7,3.2],['cottage',82.7,87,5.5],['jetty',74,56.5,6.4],
   ['jetty',24.7,86.4,5.9],['fountain',50,55,5.6]
 ].map(([kind,x,y,w])=>({kind,x,y,w:/^cottage/.test(kind)?w*1.2:w}));
 const stops=[
   ['두레박 광장',50,62,1,'옛 우물 앞에서 몽실이를 만나요.','grove1'],
   ['종탑 우체길',50,40,1,'푸른 지붕 그늘로 편지가 모여요.','goods2'],
   ['꽃그늘 정자',34.6,68.2,1,'강바람이 쉬어 가는 꽃 그늘이에요.','grove3'],
   ['빵 냄새 골목',52,69.3,1,'따끈따끈한 빵 수레가 기다려요.','goods0'],
   ['바람개비 언덕',15.4,29,4,'황금빛 밀밭과 풍차가 보여요.','gem-p9'],
   ['사과밭 오솔길',12.4,84.9,4,'과수원 옆 샛길로 걸어가요.','grove0'],
   ['파란 돛 나루',81,64,6,'작은 배들이 오가는 여울이에요.','landmark1'],
   ['포도 덩굴원',90.4,79.7,6,'포도송이가 주렁주렁 열려요.','deco5']
 ].map(([name,x,y,lv,note,art])=>({name,x,y,lv,note,art}));
 // Every new page redraws this town from the original coordinates. The
 // plots retain their IDs, including the big/small distinction in old saves.
 const old={start:{...start},bridges:bridges.slice(),roads:roads.slice(),walks:walks.slice(),
   props:props.slice(),stops:stops.slice()};
 const anchors=[0,16,36,54,64,79,92,100];
 // Six sets of survey markers for the west river, town square, east
 // river and elevation. No two streets have to run parallel.
 const plans=[
   [[-3,-1,4,2,0,-3,-2,2],[-3,-5,-3,-4,-3,-1,2,2],[3,4,1,-3,-4,-3,1,3],[0,-3,-7,-7,-6,-3,-1,0]],
   [[2,4,2,-2,-3,1,4,3],[4,3,5,4,5,3,0,-1],[-2,-3,1,4,4,1,-2,-2],[0,3,8,7,6,3,1,0]],
   [[3,3,-2,-3,-2,3,4,2],[-2,1,1,-4,-5,-4,-1,0],[-2,-3,-1,3,3,1,-3,0],[0,4,6,1,-1,-3,-1,0]],
   [[0,-3,-3,2,4,3,-2,-1],[-3,-2,-1,4,5,4,2,0],[3,3,4,0,-2,-3,-2,-1],[0,-3,-7,-1,1,3,1,0]],
   [[3,1,-2,1,3,4,0,-2],[2,4,3,1,-1,-2,-3,-2],[-1,2,3,3,1,-2,-3,-1],[0,1,-2,-6,-7,-4,-2,0]],
   [[1,3,4,1,-1,-2,1,3],[1,-2,-4,-2,0,2,4,3],[0,-2,-3,1,3,2,-1,0],[0,1,1,5,6,4,1,0]]
 ];
 const lerp=(a,b,t)=>a+(b-a)*t;
 function interpolate(points,values,t){
   let j=1;
   while(j<points.length-1&&points[j]<t)j++;
   return lerp(values[j-1],values[j],(t-points[j-1])/(points[j]-points[j-1]))
 }
 let page=0,survey,heights,phase,form,occupied=[];
 function east(x,v){
   const w=interpolate(anchors,survey[0],v);
   const c=interpolate(anchors,survey[1],v);
   const e=interpolate(anchors,survey[2],v);
   if(x<24)return x+w*x/24;
   if(x<44)return x+lerp(w,c,(x-24)/20);
   if(x<=56)return x+c;
   if(x<=75)return x+lerp(c,e,(x-56)/19);
   return x+e*(100-x)/25
 }
 function at(x,y){
   return !page?{x,y}:{x:east(x,y),y:interpolate(anchors,heights,y)}
 }
 function bank(y){
   if(!page)return originalBank(y);
   const v=interpolate(heights,anchors,y),p=originalBank(v);
   for(const side of ['w','e']){
     const a=side==='w'?phase:phase+3.6;
     const wave=.49*Math.sin(y*.165+a)+.27*Math.sin(y*.083-2*a);
     const wide=.22*Math.cos(y*.2+a);
     p[side]=[east(p[side][0],v)+wave-wide,east(p[side][1],v)+wave+wide];
   }
   return p
 }
 function area(x,y){
   const {w,e}=bank(y);
   return x<(w[0]+w[1])/2?0:x>(e[0]+e[1])/2?2:1
 }
 // Additional streets replace selected lanes. Courtyards, forked alleys
 // and waterside walks join public streets at shared junctions.
 const shortcuts=[
   [[36,35],[39,38],[40,43],[40,48.9],[42.5,51.5],[46.8,50]],
   [[46,39],[48.4,42],[50,46.7],[50,51],[53.6,50],[55,55]],
   [[55,38.5],[51.5,43],[50,51],[46.8,50],[42.5,51.5],[37,59.8]],
   [[41,35.5],[37.1,30],[36.6,25],[40.2,22.7],[44.8,18],[50,15],[54.6,9]],
   [[55,38.5],[57.9,33],[61.5,26],[64.7,26.5],[68.7,31.8],[68,35.5]],
   [[46,85],[50.5,82],[51.6,75],[51.6,68],[50,62]],
   [[40,63],[41.1,68],[43,71],[46.6,76.7],[51,78.1],[58.5,79],[65.6,77]],
   [[55.1,61],[57.3,65],[60.2,67],[64.4,66],[69,64]],
   [[31,36],[30.9,44],[31.8,54],[30.6,59.4],[32,72]],
   [[65,42],[69,42.6],[69.5,49],[65,55.7],[62,60]],
   [[5,46],[10.8,50],[14.6,51],[19.3,54.5],[16,62.7],[14,70]],
   [[19,72],[12.1,71.6],[8.8,72.2],[5,66],[1,62]],
   [[81,35.5],[86.1,40],[89,49],[93,49.7],[98,44]],
   [[86,63],[90.7,59.4],[96,57],[98,64],[94,80],[89,80]],
   [[87.5,55],[86,63],[84.1,68.2],[86.6,75],[90,78],[92.8,82.5],[87,89]],
   [[47,43],[50,40],[53.3,43],[53.6,50],[50,51],[46.8,50],[47,43]],
   [[36,67],[35.6,74],[39.5,74.5],[43,71],[45,66],[44,62]],
   [[60,34],[55,30],[50,27.5],[45,27],[41.6,22],[38.5,22]]
 ];
 const layouts=[
   [1,3,6,8,10,12],[2,4,5,7,11,14],[0,2,6,9,10,13,17],
   [3,5,8,12,14,15,16],[1,4,7,9,11,13,16,17],[2,5,6,8,10,13,15]
 ];
 // The four trade crossings remain open at the same milestones. Some
 // villages have a shortcut from the mill, gardens, docks or south fields.
 const crossings=[
   ['w',50.2,[[14.6,51],[18.2,49.5],[20.2,50.2],[31.5,50.2],[35,54]]],
   ['e',80.7,[[65.6,77],[68.5,80.7],[80.5,80.7],[85,79],[86.6,75]]],
   ['e',17,[[60.9,13],[64,17],[69,17],[81,17],[85,18]]],
   ['w',25.2,[[18,36],[19,25.2],[21,25.2],[31,25.2],[37.1,30],[36,35]]]
 ];
 // Which north, south and riverside lanes form the town's high streets?
 // These rejoin the same narrower residential lanes at their endpoints.
 function avenues(lines,kind){
   const [north,south,west,east,clock,park,gate,ridge]=lines;
   const routes=[
     [west,south], [north,east], [park,gate], [ridge,west],
     [clock,north], [south,ridge]
   ][kind];
   return routes.concat(lines.filter(line=>!routes.includes(line)))
 }
 let fixed=[],obstacles=[];
 function occupy(state){
   occupied=state;
   obstacles=fixed.concat(places.flatMap((p,i)=>p.big&&state[i]?[{x:p.x,y:p.y-1.42*girth/zoom,rx:2.2*girth/zoom,ry:1.97*girth/zoom}]:[]))
 }
 function select(n){
   n=Number.isSafeInteger(n)&&n>=0?n:0;
   if(n===page&&fixed.length)return;
   page=n;form=(page+5)%plans.length;
   let seed=(Math.imul(n,0x9e3779b1)^0xa71b1945)>>>0;
   const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   phase=next()*Math.PI*2;
   survey=plans[form].map((row,k)=>row.map((v,i)=>v+(k===3&&(i===0||i===row.length-1)?0:(next()-.5)*(k===3?1.6:1.4))));
   heights=anchors.map((v,i)=>v+survey[3][i]);
   const address=p=>({...p,ox:p.x,oy:p.y,...at(p.x,p.y)});
   const transform=points=>points.map(([x,y])=>{const p=at(x,y);return [p.x,p.y]});
   const replace=(a,b)=>a.splice(0,a.length,...b);
   Object.assign(start,at(old.start.x,old.start.y));
   addresses.forEach(([x,y],i)=>Object.assign(places[i],{ox:x,oy:y},at(x,y)));
   replace(bridges,old.bridges.map(b=>({...b,y:at(50,b.y).y})));
   replace(props,old.props.map(address));
   replace(stops,old.stops.map(address));
   let lines=old.roads;
   if(page){
     const cut=new Set([8,9,10,12,14,16,18,19,20,21,22].filter(()=>next()<.57));
     const links=layouts[form].slice();
     for(let i=0;i<2;i++){
       const j=Math.floor(next()*shortcuts.length);
       if(!links.includes(j))links.push(j)
     }
     lines=avenues(old.roads.filter((_,i)=>!cut.has(i)),form).concat(links.map(i=>shortcuts[i]));
     const crossingsHere=[[0],[1,3],[],[2],[0,1],[3]][form].slice();
     if(n>6&&next()<.55){
       const j=Math.floor(next()*crossings.length);
       if(!crossingsHere.includes(j)&&!crossingsHere.some(k=>crossings[k][0]===crossings[j][0]))crossingsHere.push(j)
     }
     for(const j of crossingsHere){
       const [side,y,path]=crossings[j];
       bridges.push({side,y:at(50,y).y,h:2.55});lines.push(path)
     }
     // Keep the bread cart clear of the doorstep on the inside bend,
     // and the orchard cottage just beyond its decoration bed.
     props[12].x=Math.max(props[12].x,places[2].x+1.58);
     props[5].y=Math.max(props[5].y,places[35].y+6.12);
   }
   replace(roads,lines.map(transform));
   replace(walks,old.walks.map(w=>({lv:w.lv,pts:transform(w.pts)})));
   if(page){
     // Leave room to turn south past the house above the eastern fork.
     const first=walks[0].pts;
     first.splice(7,0,...transform([[66.1,51]]))
   }
   fixed=props.filter(p=>p.kind!=='jetty').map(({kind,x,y,w})=>({
     x,y:y-1.3*girth/zoom,rx:Math.min(2.35,w*.38)*girth/zoom,ry:(kind==='fountain'?2.05:Math.min(2.15,w*.38))*girth/zoom
   }));
   occupy(occupied)
 }
 select(0);
 return {zoom,paint,big,tree,tiny,start,places,roads,walks,props,stops,bank,bridges,blocks:()=>obstacles,occupy,select,area,at,get page(){return page}}
})();
