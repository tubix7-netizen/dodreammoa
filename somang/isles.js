// Blender deck coordinates are 150 × 100. The scene and its little map use percentages.
(() => {
 'use strict';
 const world=([x,y])=>[x*1.5,y],screen=([x,y])=>[x/1.5,y];
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const style=p=>'left:'+p[0]+'%;top:'+p[1]+'%';
 function create(data,d){
   const nav=IsleNav.create(data);
   const stops=data.stops.map(screen),sides=data.sides.map(screen),mail=screen(data.mail),start=screen(data.start);
   const snap=p=>screen(nav.snap(world(p)));
   // Set back the front doors from the walking lane, especially at bridgeheads.
   const lots=[[32,62.8],[42,77.8],[58,68.1],[48.3,55.7],[57.4,32.6],[62,16.8],[79,17.6],[86,29.7],[118.5,32.3],[134.4,46.5],[114.8,57.45],[125,73.95]];
   const ground=(x,y)=>snap(screen([d%2?150-x:x,y]));
   const homes=lots.map(([x,y])=>ground(x,y));
   if(d>=2)homes.reverse();
   const clues=(d<2?[[38,72.5],[45,57],[58,63]]:[[119,69],[133,57.3],[117,42.5]]).map(p=>ground(...p));
   const host=d<2?ground(34.8,57.3):ground(116.2,70);
   const slide=(p,q)=>screen(nav.slide(world(p),world(q)));
   // Sample the same splines as the raised trails, then connect the two decks.
   const line=[];
   for(const way of data.roads.slice(0,3)){
     for(let i=0;i<way.length-1;i++){
       const [a,b,c,f]=[-1,0,1,2].map(j=>way[Math.max(0,Math.min(i+j,way.length-1))]);
       const n=Math.ceil(dist(b,c)/1.25);
       for(let step=0;step<n;step++){
         const t=step/n;
         line.push(b.map((B,j)=>.5*(2*B+(-a[j]+c[j])*t+(2*a[j]-5*B+4*c[j]-f[j])*t*t+(-a[j]+3*B-3*c[j]+f[j])*t*t*t)));
       }
     }
     line.push(way.at(-1));
   }
   function nearest(p){
     let n=0;
     for(let i=1;i<line.length;i++)if(dist(p,line[i])<dist(p,line[n]))n=i;
     return n;
   }
   function travel(a,b,along=true){
     const from=world(a),to=world(b),path=[nav.snap(from)];
     const append=q=>{
       const end=path.at(-1);
       if(dist(q,end)<.001)return;
       path.push(...nav.route(end,q).slice(1));
     };
     const i=nearest(from),j=nearest(to);
     // Keep auto-walking on the lane near stage markers. For a free-ground tap use a direct path.
     if(along&&Math.abs(i-j)>4&&dist(from,to)>10){
       const dir=Math.sign(j-i);
       let length=dist(from,line[i])+dist(to,line[j]);
       for(let k=i;k!==j;k+=dir)length+=dist(line[k],line[k+dir]);
       if(length<dist(from,to)*2.36+9){
         for(let k=i;k!==j;k+=dir)append(line[k]);
         append(line[j]);
       }
     }
     append(to);
     const lengths=[0];
     for(let n=1;n<path.length;n++)lengths.push(lengths[n-1]+dist(path[n],path[n-1]));
     const length=lengths.at(-1);
     return {length,point(t){
       let u=t*length,i=1;
       while(i<lengths.length&&lengths[i]<u)i++;
       if(i>=lengths.length)return screen(path.at(-1));
       const a=path[i-1],b=path[i],v=(u-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
       return screen([a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]);
     }};
   }
   function pad(i,active){
     return '<button type="button" class="waypad'+(active?' openPad':'')+(i%4===3?' summit':'')+'" data-landmark="'+i+'" style="'+style(stops[i])+'" aria-label="'+(d*3+Math.floor(i/4)+1)+'장 '+(i%4+1)+'번째 장소">'+
      (i%4===3&&!active?'<b class="mileFlag"><em>✦</em></b>':'')+'<i></i><span>'+(active?'':i+1)+'</span></button>';
   }
   const seal=(i,p)=>'<button class="postSeal" data-stamp="'+i+'" aria-label="숨은 우표 '+(i+1)+'" style="'+style(p)+'"><span><svg viewBox="0 0 56 62"><path fill="#fff3bb" stroke="#8b400b" stroke-width="2.4" d="M3 3h50v56H3z"/><path fill="#f85928" d="M8 8h40v46H8z"/><path fill="#ffcf30" d="M11 11h34v40H11z"/><path fill="#1383c9" d="M14 14h28v34H14z"/><path fill="#fff9df" d="M28 19l3.8 7.6 8.6 1.3-6.2 6 1.5 8.5-7.7-4-7.7 4 1.5-8.5-6.2-6 8.6-1.3z"/></svg></span></button>';
   function draw(el,count,current,stamps){
     let html='';
     stops.forEach((p,i)=>{
       if(i>=count)html+=pad(i,i===current);
       else html+='<i class="builtRing" style="'+style(p)+'"></i>';
     });
     sides.forEach((p,i)=>{if(!stamps.includes(i))html+=seal(i,p)});
     // Tiny motes on the waves and butterflies around the flower beds are screen-independent.
     const flip=p=>screen(d%2?[150-p[0],p[1]]:p);
     for(const [n,p] of [[34,42],[71,60],[88,82],[103,64],[92,92],[21,89],[6,50],[10,24],[77,45],[102,26],[113,91],[12,39],[36,37],[104,40],[90,74],[29,96],[50,91]].entries()){
       html+='<i class="sunGlint" style="'+style(flip(p))+';animation-delay:-'+(n*1.71)+'s"></i>';
     }
     for(const [n,p] of [[22,66],[36,57],[44,73],[62,28],[77,34],[119,46],[128,61],[119,73]].entries())
       html+='<i class="petalWing" style="'+style(flip(p))+';animation-delay:-'+(n*2.82)+'s;--wing:'+['#ff6b35','#ffdd18','#f381ca','#69e5ff'][n%4]+'"></i>';
     el.innerHTML=html;
   }
   function chart(count,stamps,pos){
     const pin=(name,p,label,sub)=>'<i class="'+name+'" style="'+style(p)+'" aria-label="'+label+'">'+sub+'</i>';
     return '<button aria-label="마을 전체 지도에서 장소 선택" class="birdMap" style="background-image:url(art/isle'+d+'.webp)">'+
       stops.map((p,i)=>pin(i<count?'built':i===count?'active':'',p,i+1,i<count?'✓':i+1)).join('')+
       sides.map((p,i)=>stamps.includes(i)?'':pin('letter',p,'우표','★')).join('')+
       pin('mail',mail,'우편함','✉')+pin('me',pos,'드림이','<img alt="" src="art/dream.webp">')+'</button>';
   }
   return {travel,snap,slide,stops,sides,mail,start,homes,clues,host,visits:data.visits.map(screen),draw,chart};
 }
 globalThis.Isles=IslandData.map(create);
})();
