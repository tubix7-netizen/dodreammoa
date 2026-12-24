// The streams, paths and gardens share the exact addresses used for walking.
// Ground is painted once, with separate depth-sorted cottages and shade trees.
globalThis.TownTerrain=(()=>{
 'use strict';
 // The canvas has PW x PH pixels. Painting happens in a world
 // `zoom` times larger and is scaled down onto it, so the village spreads
 // out while hedges, fences and flowers keep the size they had beside Dream.
 // Places that frame the old spring (the square, the mosaic) grow with the
 // world, streets a little, so the stalls and the well stay on them.
 // Z is the painted world, ZD the zoom the map is shown at (the camera):
 // sizes on the map element divide by ZD. Structures are drawn BIG times
 // their old size on screen, trees TREE times; their pictures and the ground
 // (PW x PH) get more pixels so a close camera keeps them crisp. ROOM is how
 // much a building has grown against the painted ground.
 const ZD=TownPlan.zoom||1,Z=TownPlan.paint||ZD,BIG=TownPlan.big||1,TREE=TownPlan.tree||BIG,ROOM=BIG*Z/ZD,RW=Math.sqrt(Z)*.98,PW=(globalThis.devicePixelRatio||1)>=1.8?4096:3072,PH=PW/2;
 const W=3000*Z,H=1500*Z,X=30*Z,Y=15*Z,TAU=2*Math.PI,{bank,places,bridges,props,roads}=TownPlan;
 const many=n=>Math.round(n*Z*Z);
 const motifs=[
   ['#ea575e','#ffcd55','#3caac2','#fff6d2'],['#8595de','#f09b6d','#fce9bb','#d6648d'],
   ['#20afbe','#ffecb5','#3899dc','#fc666a'],['#e85072','#ffc135','#98bf39','#ffe3c0'],
   ['#f89837','#ffdf5d','#499e75','#f77667'],['#ed749e','#b889de','#fff1c8','#61c584']
 ];
 // The stalls, plantings and mosaic belong to the current letter.
 // Fixed addresses keep their footprints so a changed chapter never blocks a door.
 const markets=[
   ['cottage2','cottage','cottage','cottage2','oak','blossom',['#ffbdcf','#ff5781','#cd355a','#922747']],
   ['tower','cottage2','gazebo','cottage','pine','pine',['#dac6ff','#8a78dc','#5947ad','#412a74']],
   ['gazebo','cottage2','cottage2','gazebo','oak','pine',['#adf9ff','#2dbbc7','#1987ab','#185578']],
   ['cottage','gazebo','mill','cottage2','blossom','oak',['#ffb372','#f75040','#b9303e','#a33730']],
   ['mill','cottage','cottage2','mill','oak','oak',['#ffe07a','#ff9b28','#bc522e','#833223']],
   ['gazebo','gazebo','cottage2','cottage','blossom','blossom',['#ffbade','#ee78b7','#bf3884','#75234c']]
 ];
 const {at}=TownPlan;
 const pt=(x,y)=>{const t=at(x,y);return [t.x*X,t.y*Y]};
 const landPalette=[
   ['#80b55b','#b5d26b','#c4df6d','#96cb67','#edb36e','#fad292','#4e972e6f'],
   ['#716aa0','#acc2ca','#9bc3bc','#9991bb','#9686ac','#e2d4e3','#6178a16d'],
   ['#6fc8c0','#f6dd96','#fbdc93','#6fd2bc','#eda950','#fff0bb','#0bb7bf83'],
   ['#b48739','#e6b752','#d4c54b','#ce924a','#ce7650','#ffc289','#a5632566'],
   ['#de9c3a','#f6cd62','#f6e177','#b5b73c','#b86f33','#ffe797','#c588278c'],
   ['#72af92','#96d69d','#a5d5a6','#8ab6a2','#b6798d','#ffd9c9','#c47ea379']
 ];
 let build,letter,ground,scene=[],key='',seed=0,stage,season,night,chapter,theme,colors,camProps=[],state,starlit,honored;
 // In flat mode (the 3D village) only the ground is painted: grass, lanes,
 // water, the square. Everything that stands up is listed in `standing`
 // in village units instead, for the 3D scene to build as models.
 // `greens` says how far the land has woken (wild.js); null once it all has.
 let greens=null,alive=new Set(),lastPage=-1;
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
 const wakes=(x,y)=>greens?greens.at(x,y):1;
 let flat=false,standing=null,figuresNow=[],version=0;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const make=(w,h)=>{let el=document.createElement('canvas');el.width=w;el.height=h;return el};
 // One picture of the whole village is a second of work or more. It is done in
 // steps (each `yield` is a place to rest), so the game never has to stand
 // still for it: see render() at the end.
 function*paint(c){
   c.setTransform(PW/W,0,0,PH/H,0,0);
   c.lineJoin=c.lineCap='round';
   standing={meadow:[],fences:[],beds:[],pennants:[],lanterns:[],gates:[],skyline:[]};
   function oval(x,y,rx,ry,col,a=0){
     c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=col;c.fill()
   }
   function box(x,y,w,h,r,col){
     c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
   }
   function soft(x,y,r,color,k=1){
     c.save();c.translate(x,y);c.scale(1,k);
     const g=c.createRadialGradient(0,0,0,0,0,r);
     g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
     c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
   }
   function stroke(p,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke(p)}
   function fill(p,col){c.fillStyle=col;c.fill(p)}
   function line(ax,ay,bx,by,col,w){
     c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineWidth=w;c.strokeStyle=col;c.stroke()
   }
   function curve(pts){
     const p=new Path2D();p.moveTo(...pts[0]);
     for(let i=1;i<pts.length;i++){
       const a=pts[i-2]||pts[0],b=pts[i-1],d=pts[i],e=pts[i+1]||d;
       p.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,...d)
     }
     return p
   }
   function tint(y,h,...cols){
     const g=c.createLinearGradient(0,y,0,y+h);cols.forEach((m,k)=>g.addColorStop(k/(cols.length-1),m));return g
   }
   function rosette(x,y,r,n,col){
     const p=new Path2D();
     for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=r*(i%2?.5:1);
       p.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}
     p.closePath();fill(p,col)
   }
   // Thousands of small flowers in a few colours and sizes: each is painted
   // once and then stamped, dot for dot.
   const stamps=new Map(),DOT=PW/W;
   function bloom(x,y,r,color,free){
     if(r>8.6||free)return flower(x,y,r,color);
     const size=Math.max(2,Math.round(r*2)/2),id=color+size,edge=Math.ceil(size*1.3*DOT)+2;
     let el=stamps.get(id);
     if(!el){
       el=make(edge*2,edge*2);stamps.set(id,el);
       const field=c;c=el.getContext('2d');c.setTransform(DOT,0,0,DOT,edge,edge);flower(0,0,size,color);c=field
     }
     c.drawImage(el,(Math.round(x*DOT)-edge)/DOT,(Math.round(y*DOT)-edge)/DOT,edge*2/DOT,edge*2/DOT)
   }
   // Wide soft patches have no edges to lose: they are mixed on a small sheet
   // and laid over the field in one go.
   function*haze(count,draw,...base){
     const field=c,thin=make(PW/4,PH/4);
     c=thin.getContext('2d');c.setTransform(thin.width/W,0,0,thin.height/H,0,0);
     c.fillStyle=tint(0,H,...base);c.fillRect(0,0,W,H);
     for(let i=0;i<count;i++){draw();if(i%60===59)yield}
     c=field;c.imageSmoothingQuality='medium';c.drawImage(thin,0,0,W,H);thin.width=0
   }
   function flower(x,y,r,color){
     oval(x,y+2,r*1.14,r*.53,'#56482e44');
     for(let k=0;k<5;k++){const a=k*TAU/5;oval(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.54,r*.48,r*.43,color)}
     oval(x,y,r*.4,r*.4,'#ffb13b');oval(x,y-r*.18,r*.23,r*.2,'#fff7bb')
   }
   // Bare ground laid over the grass: cracked earth, pebbles and straw, with
   // soft holes wherever the land has woken up. The random stream is put
   // back afterwards, so the grass beneath never shifts between visits.
   function*wasteland(){
     const kept=seed,field=c,cover=make(PW*.75,PH*.75);seed=60893;
     c=cover.getContext('2d');c.setTransform(cover.width/W,0,0,cover.height/H,0,0);c.lineCap=c.lineJoin='round';
     const night=starlit;
     yield*haze(many(210),()=>soft(rand()*W,rand()*H,70+rand()*190,pick(night?['#6d609c5c','#c5b6e05c']:['#a872425c','#f0d3a067','#b9855152','#e6be8566']),.5+rand()*.3),...(night?['#8b7fb6','#a596c4','#9488bd','#7f74ab']:['#c99c66','#dcb67e','#d2a970','#bd8f5d']));yield;
     // Dried mud breaks into plates.
     const crack=(x,y,a,len,w,depth)=>{
       const pts=[x,y];
       for(let i=0;i<3;i++){a+=(rand()-.5)*.95;x+=Math.cos(a)*len;y+=Math.sin(a)*len*.62;pts.push(x,y);if(depth&&rand()<.72)crack(x,y,a+(rand()<.5?-1:1)*(.8+rand()*.6),len*.68,w*.68,depth-1)}
       const draw=(dx,dy,col,k)=>{c.beginPath();c.moveTo(pts[0]+dx,pts[1]+dy);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i]+dx,pts[i+1]+dy);c.strokeStyle=col;c.lineWidth=k;c.stroke()};
       draw(1.2,2,night?'#d6caee8a':'#f7ddb09c',w);draw(0,0,night?'#4f4478a6':'#80502cb0',w)
     };
     for(let i=0;i<many(250);i++){crack(rand()*W,rand()*H,rand()*TAU,17+rand()*20,2.8,2);if(i%40===39)yield}
     for(let i=0;i<many(620);i++){const x=rand()*W,y=rand()*H,r=1.6+rand()*3.6;oval(x+1,y+1.4,r,r*.6,'#6d452833');oval(x,y,r,r*.62,pick(['#a87c50','#e9cb9a','#93704e','#c8a273']));if(i%200===199)yield}
     for(let i=0;i<many(240);i++){const x=rand()*W,y=rand()*H,k=.8+rand()*.7;for(let j=-1;j<=1;j++)line(x+j*2,y,x+j*6*k,y-(11-Math.abs(j)*3)*k,pick(['#b89a4c','#957a3a','#cdb165']),2);if(i%120===119)yield}
     c.globalCompositeOperation='destination-out';
     for(const b of greens.list){
       const r=b.r*Y,g=c.createRadialGradient(b.x*X,b.y*Y,r*.52,b.x*X,b.y*Y,r);
       g.addColorStop(0,'#000');g.addColorStop(.55,'#000000a8');g.addColorStop(1,'#0000');c.fillStyle=g;c.beginPath();c.arc(b.x*X,b.y*Y,r,0,TAU);c.fill()
     }
     c=field;c.drawImage(cover,0,0,W,H);cover.width=0;seed=kept
   }
   const dry=stage===1&&!globalThis.HavenWild,fall=season===2;
   const pal=starlit?['#594d98','#648cbd','#6da5b5','#48578e','#7966a3','#f5c3ac','#5949915c']:landPalette[theme],grass=chapter&&theme?pal.slice(0,4):dry?['#c3ad65','#dfc57a','#f1d791','#cbb875']:fall?['#b4be55','#d6d059','#ecd076','#c1a74e']:
    season===1?['#76bd57','#a5da64','#a1df6d','#77ba56']:['#8bbc59','#b7d966','#c5df70','#93ce63'];
   // Patches of grass and sand, with flecks of fallen petals and clover.
   yield*haze(many(880),()=>{
     const x=rand()*W,y=rand()*H;
     soft(x,y,52+rand()*184,pick(starlit?[pal[6],'#5e89ab5c','#5dccc454','#bc86d95c']:chapter&&theme?[pal[6],pal[6],'#fffab264','#ffdac75c']:dry?['#995d2541','#fff1bb85','#a0b74f9c','#de9d515b']:['#4e972e6f','#6fb34180','#fff97f91','#ffe1915c']),.48+rand()*.39)
   },...grass);yield;
   // Fine stippling is one tile. Large patches, clover and flower clusters
   // are scattered independently over the full area.
   const field=c,tile=make(W/3,H/3);
   c=tile.getContext('2d');
   for(let i=0;i<3280;i++){
     const x=rand()*tile.width,y=rand()*tile.height,k=rand()*3.5;
     oval(x,y,k+.8,.45+k*.46,pick(['#fffadd64','#79461f21','#fff1a34b','#4f793428']),rand()*.8-.4);if(i%400===399)yield;
     if(i%5===0){
       for(let j=-1;j<=1;j++)oval(x+j*4,y-2,1.65,2+rand()*3,j===0?'#fffcbd94':dry?'#ab823e50':'#43823153',j*.71)
     }
   }
   c=field;
   c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,W,H);
   for(let i=0;i<many(dry?145:350);i++){
     const x=rand()*W,y=rand()*H;
     for(let j=0;j<5;j++)bloom(x+rand()*44,y+rand()*25,2+rand()*4,pick(['#ffffea','#fff4ae','#ff9e6b',colors[0]]));
     if(i%60===59)yield
   }
   yield;if(greens)yield*wasteland();
   yield;
   const tracks=roads.map((a,i)=>({path:curve(a.map(([x,y])=>[x*X,y*Y])),w:RW*(i===1?74:i===0?63:i<7?55:i>=20?29:42)}));
   // Shop and home thresholds are spurs of the nearest street.
   const open=p=>build&&p.lv<=stage;
   const vacant=p=>!state.places[places.indexOf(p)];
   const frontages=[...places.filter(p=>p.big&&(open(p)||!vacant(p))),...props.filter(p=>!['fountain','jetty'].includes(p.kind))];
   frontages.forEach(({x,y})=>{
     let bx=x,by=y,d=1e8;
     roads.forEach(path=>path.slice(1).forEach(([qx,qy],j)=>{
       const [a,b]=path[j],ux=(qx-a)*2,uy=qy-b;
       const t=Math.max(0,Math.min(1,((x-a)*2*ux+(y+1-b)*uy)/(ux*ux+uy*uy||1)));
       const tx=a+t*ux/2,ty=b+t*uy;
       const v=4*(tx-x)**2+(ty-y)**2+(ty<y?130:0);
       if(v<d){d=v;bx=tx;by=ty}
     }));
     if(d<190)tracks.push({path:curve([[x*X,y*Y],[x*X,(y+1.8)*Y],[bx*X,by*Y]]),w:25})
   });
   const p0=new Path2D(),[cx,cy]=pt(50,59);
   if(!chapter)p0.ellipse(cx,cy,177*Z,139*Z,0,0,TAU);
   else {
     const sides=[12,8,86,6,10,95][theme];
     for(let i=0;i<sides;i++){
       const t=(i+.5)*TAU/sides,k=1+(theme===5||theme===2?.072*Math.cos(t*(theme===2?5:8)):0);
       p0.lineTo(cx+Math.cos(t)*196*Z*k,cy+Math.sin(t)*163*Z*k)
     }
     p0.closePath()
   }
   const p1=new Path2D();p1.ellipse(...pt(50,37.3),99*Z,53*Z,0,0,TAU);
   const p2=new Path2D();p2.ellipse(...pt(15.6,29),106*Z,49*Z,-.04,0,TAU);
   for(const [size,color] of [[32,'#805c2821'],[17,'#76532429'],[10,'#ac712d8f'],[7,'#ffedb7'],[1,pal[4]],[-4,pal[5]]]){
     for(const {path,w} of tracks)stroke(path,color,w+size);
     for(const p of [p0,p1,p2]){stroke(p,color,Math.max(2,size+6));fill(p,color)}
     yield
   }
   for(const path of roads)for(let j=1;j<path.length;j++){
     const [x,y]=path[j-1],[a,b]=path[j],l=Math.hypot(2*(a-x),b-y);
     for(let k=0;k<l;k+=.42/Z){
       const u=(x+(a-x)*k/l)*X,v=(y+(b-y)*k/l)*Y;
       if(rand()<.18)soft(u,v,14+rand()*30,'#fff3c18c',.7);
       for(let z=0;z<2;z++){
         const px=u+rand()*31-15,py=v+rand()*28-14,r=1+rand()*4;
         oval(px,py,r*1.6,r*.79,pick(['#dea05a8c','#fff1c397','#c9884652','#fff7d8ca']),rand()*.8)
       }
     }
     yield
   }
   if(theme===1||theme===2){
     // Stepping stones in the hills, plank walks along the tide line.
     for(const {path,w} of tracks.slice(0,roads.length)){
       c.save();
       c.setLineDash(theme===1?[16,3]:[12,3]);c.lineCap='butt';
       stroke(path,theme===1?'#aaa0bc99':starlit?'#805692a3':'#c88444a3',w*.68);
       if(theme===1){c.lineDashOffset=9;stroke(path,'#f3ece8ad',w*.31)}
       else stroke(path,starlit?'#f7d2b1':'#ffda96',w*.59);
       c.restore()
     }
   }
   // Worn terracotta inlays around the old village spring.
   const tileColors=starlit?['#7090ce','#8ac4e0','#afbcee','#8c93d5','#7fd6d6']:[
     ['#f4c284','#fcd59a','#fddea2','#f8cc86','#ffd493'],['#beb7ce','#d2c9de','#e8ddeb','#c7c5df','#dad9ed'],
     ['#85dcd7','#b6ebda','#caefe1','#94dfe1','#c0f4e8'],['#ffc78f','#ffe1be','#ffcf9c','#f7ac80','#fff2bd'],
     ['#ffe77f','#ffd572','#ffe9a6','#ffdb85','#fff0a1'],['#ffbdc0','#ffdbcd','#ffefe4','#ffd5d6','#ffc6d1']
   ][theme];
   function square(x,y,r,stretch){
     c.save();c.translate(x,y);c.scale(1,stretch);
     oval(0,0,r,r,['#da9458','#9184aa','#479fb5','#cf7e52','#e99942','#d67982'][theme]);
     for(const [radius,width,paint] of [[1,6,'#edac59'],[.98,3,'#fff3bb'],[.8,2,'#fff3bb']]){
       const ring=new Path2D();ring.arc(0,0,radius*r,0,TAU);stroke(ring,paint,width)
     }
     for(let k=0;k<6;k++){
       const rr=r*(.975-.152*k),count=Math.floor(rr/5);
       for(let i=0;i<count;i++){
         const t=TAU*(i+k*.5)/count,u=t+TAU/count-.016;
         const tile=new Path2D();tile.arc(0,0,rr,t,u);tile.arc(0,0,Math.max(1,rr-.14*r),u,t,true);tile.closePath();
         fill(tile,k===0&&i%3===0?colors[1]:pick(tileColors))
       }
     }
     oval(0,0,r*.33,r*.33,'#edaf67');oval(0,0,r*.3,r*.3,'#fff1bd');
     rosette(0,0,r*.255,5,'#f0ad44');rosette(0,-1,r*.21,5,'#ffdc6e');
     for(let i=0;i<8&&theme&&r>100*Z;i++){
       c.save();c.rotate(Math.PI*i/4);c.translate(0,r*.744);
       oval(0,0,18,18,colors[0]);oval(0,-1,16,16,'#fff6d8');
       if(starlit){
         oval(0,0,14,14,'#364289');rosette(0,0,12,5,'#ffc748');rosette(0,-2,9,5,'#fff4ae')
       }else if(theme===1){
         oval(0,3,8,6,'#9572ac');
         for(let k=-1;k<=1;k++)oval(7*k,-6+3*Math.abs(k),3,4,'#9572ac',k*.52)
       }else if(theme===2){
         fill(new Path2D('M-12 3H12L6 9H-6Z'),'#2983ac');
         fill(new Path2D('M-1 -11V1H-10ZM1 -9V1H8Z'),'#ef7256')
       }else if(theme===3){
         oval(-3,2,6,8,'#e4483e',-.32);oval(3,2,6,8,'#e4483e',.32);oval(4,-8,5,3,'#67a43c',-.56)
       }else if(theme===4){
         line(0,-8,0,11,'#a3571a',2);
         for(const d of [-1,1])for(let t=-1;t<=1;t++)oval(d*4,t*6-2,2.8,5,'#ed9623',-d*.65)
       }else bloom(0,0,11,'#f3769a',true);
       c.restore()
     }
     c.restore()
   }
   yield;square(cx,cy,161*Z,.805);yield;square(...pt(50,37.73),76*Z,.62);square(...pt(15.8,28.47),58*Z,.63);
   // Trails left behind by visitors from the different letters.
   if(theme===1)for(let i=0;i<14;i++){
     const [x,y]=pt(50+(Math.sin(i*.66)*27+(i%2?8:-8))/X,(988*Z+i*14)/Y);
     oval(x,y,17,9,'#79556099');oval(x,y-2,16,9,'#dfd1ca');
     oval(x,y-2,6,3,'#aa7966');for(let k=-1;k<=1;k++)oval(x+k*5,y-6+Math.abs(k),2,1.6,'#aa7966')
   }
   if(theme===2){
     const d=chapter%2?-1:1,[x,y]=pt(50.43,71.13);
     for(const [r,shade] of [[56,'#c67f50'],[53,'#fff6c1'],[47,'#3098b6'],[42,'#5fcecc']])oval(x,y,r,r*.56,shade);
     oval(x-16,y+3,11,2,'#b7ffec');oval(x+15,y+10,12,1.6,'#eaf9e4');
     c.save();c.translate(x,y);c.scale(d,1);
     fill(new Path2D('M-23 -4H22L13 5H-16Z'),'#994c2b');
     line(-21,-4,20,-4,'#f6c859',4);line(-2,-4,-2,-40,'#90512e',3);
     fill(new Path2D('M-5 -36V-9H-22ZM1 -33V-9H16Z'),'#fffcd9');
     fill(new Path2D('M0 -41V-34L12 -38Z'),'#f55c4a');c.restore()
   }
   frontages.forEach((p,n)=>{
     // Every building stands on its own paved plot, as large as the building.
     const x=p.x*X,y=p.y*Y;
     c.save();c.translate(x,y);c.scale(ROOM,ROOM);c.translate(-x,-y);
     soft(x,y,106,'#75501d61',.57);
     if(!p.kind&&vacant(p)){
       oval(x,y-9,61,29,'#81542431');oval(x,y-12,59,29,dry?'#ddba76':'#b2c766');
       for(let j=0;j<9;j++)oval(x-52+rand()*104,y-21+rand()*21,2+rand()*2,2,'#ffefac85');
     }else{
       oval(x,y-3,69,28,'#ad763e68');oval(x,y-7,68,28,'#ffe0a6');
       for(let i=-2;i<=2;i++)box(x-10+i*22,y+5-Math.abs(i)*2,20,11,5,i%2?'#eabc82':'#efc991');
       // A stone kerb round the front, open at the door, and a flower bed
       // at each corner.
       for(let i=0;i<=16;i++){
         const t=Math.PI*i/16,u=Math.cos(t);if(Math.abs(u)<.34)continue;
         const kx=x+u*70,ky=y-6+Math.sin(t)*29;
         oval(kx,ky+1.6,6.4,4.4,'#a8743f');oval(kx,ky,6,4,i%2?'#fff0d2':'#f4d9ae')
       }
       if(p.kind&&greens&&!flat&&HavenWild.arrivals()[props.indexOf(p)]>stage&&wakes(p.x,p.y)<.8){c.restore();return}
       for(const side of [-1,1]){
         const bx=x+side*63,by=y+5;
         oval(bx,by+2,17,8,'#4f8f3a');oval(bx,by,16,7.4,'#7fbf4e');
         for(let j=0;j<4;j++){
           const fx=bx+(j-1.5)*8,fy=by-2+(j%2)*4,col=colors[(n+j)%colors.length];
           for(let q=0;q<5;q++)oval(fx+Math.cos(q*TAU/5)*3,fy+Math.sin(q*TAU/5)*2.6,2.5,2.3,col);
           oval(fx,fy,1.9,1.7,'#fff4b8')
         }
       }
     }
     c.restore()
   });
   // A new shop should not move lily pads or trees elsewhere in the village.
   seed=741262;yield;
   // A little cliff at the delta. Only its lower lip lies past the footpaths.
   const sea=new Path2D();sea.moveTo(-10,H+8);for(let x=-10;x<W+21;x+=10)sea.lineTo(x,H-40*Z+Math.sin(x/79)*6+Math.sin(x/27)*3);
   sea.lineTo(W+20,H+10);sea.closePath();
   stroke(sea,'#9e7244',23);stroke(sea,'#e7b56a',16);stroke(sea,'#ffdf91',7);fill(sea,starlit?'#3747a1':'#4ec8d3');
   function*stream(side){
     const coords=[];for(let j=-2;j<=102;j+=.5)coords.push(bank(j)[side].map(v=>v*X).concat(j*Y));
     const p=new Path2D();for(const a of coords)p.lineTo(a[0],a[2]);for(const a of [...coords].reverse())p.lineTo(a[1],a[2]);p.closePath();
     for(const [w,m] of [[49,'#304e2e29'],[28,dry?'#d8ab5e':'#6da03e'],[21,dry?'#ffda8b':'#d5e16d'],[16,'#92653b'],[10,'#d19755'],[6,'#f6c47c']])stroke(p,m,w);
     c.save();c.clip(p);
     const water=[['#3799bd','#5cd8d9','#3fb7d1','#55d4d6','#4ec8d3'],['#6265a5','#7e9de3','#82b5e2','#8595da'],
       ['#2385cb','#26bdec','#4de7d5','#168bd0'],['#578e70','#7fd488','#59b391','#54a5a2'],
       ['#38afb4','#8ad7bc','#48aeb3','#56caca'],['#618bc2','#8bd2ed','#8d94e4','#688dcf']];
     fill(p,starlit?tint(0,H,'#202c80','#2856b5','#297fc7','#433f9a','#3747a1'):tint(0,H,...water[theme]));
     for(const [w,m] of [[76,'#56ffdd35'],[43,'#aaf8d95e'],[23,'#aef1e2a0'],[12,'#f9ffecd1'],[7,'#539e968c']])stroke(p,m,w);
     yield;
     for(let i=0;i<many(685);i++){
       if(i%250===249)yield;
       const y=rand()*100,[l,r]=bank(y)[side],x=(l+rand()*(r-l))*X;
       oval(x,y*Y,3+rand()*22,1+rand()*3,pick(['#fffce577','#fffce534','#1383ba38','#c4fcfc6f']),-.11+rand()*.22)
     }
     for(let i=0;i<many(89);i++){
       const y=rand()*100,[l,r]=bank(y)[side],x=(l+rand()*(r-l))*X;
       rosette(x,y*Y,rand()*7+1.8,4,'#fffedcb8')
     }
     if(starlit){
       // Chart the constellations in the current, staying between the banks.
       for(let j=0;j<7;j++){
         let previous;
         for(let k=0;k<6;k++){
           const y=1+j*14+k*1.85,[l,r]=bank(y)[side];
           const a=(l+(r-l)*(.5+.25*Math.sin(2*k+j+(side==='e'?4:0))))*X,b=y*Y;
           if(previous)line(...previous,a,b,'#b0ecffe6',1.75);
           previous=[a,b];
           soft(a,b,27,'#fff080c9');
           rosette(a,b,8+(k%3)*2,4,'#fff797');oval(a,b,3,3,'#fff')
         }
       }
     }
     c.restore();yield;
     for(let i=0;i<30*Z;i++){
       const y=rand()*87+6,[l,r]=bank(y)[side],left=rand()>.5,x=(left?l+.8:r-.8)*X;
       if(bridges.some(b=>b.side===side&&Math.abs(b.y-y)<6))continue;
       for(let j=0;j<3;j++){
         const px=x+rand()*19-12,py=y*Y+rand()*23,r=6+rand()*7;
         oval(px,py+3,r,r*.65,'#2b807e');oval(px,py,r,r*.65,pick(['#93c944','#b1df58','#65bd72']));
         if(j===1&&rand()>.54)bloom(px,py-4,8,'#ffb5d3')
       }
     }
   }
   yield*stream('w');yield;yield*stream('e');yield;
   function bridge({side,y,h}){
     const [a,b]=bank(y)[side],l=(a-1.7)*X,r=(b+1.7)*X,top=(y-h)*Y,bottom=(y+h)*Y;
     const trim=[
       ['#b66934','#f9c068','#f3ae59','#eba555','#c77840','#995028','#ffcf70'],
       ['#676096','#dedcf6','#c3badd','#c7c5e4','#8b81a6','#564774','#d8c3f0'],
       ['#126e8a','#baf3de','#77cfcc','#61bfbc','#117f99','#245e7c','#b3fdef'],
       ['#8e3b2b','#ffb06c','#ec8757','#df7341','#ac4538','#843720','#ffc59c'],
       ['#b96434','#ffd971','#ffca5c','#efb149','#cc893b','#984e25','#ffff97'],
       ['#9a4770','#ffc3cb','#f994aa','#eb8ca2','#b34b61','#964264','#ffe0db']
     ][theme];
     const n=Math.ceil((r-l)/(theme===1?34:19)),w=(r-l)/n;
     box(l+4,top+14,r-l,bottom-top,14,'#36404f68');
     box(l,top,r-l,bottom-top,8,'#96512f');
     for(let i=0;i<n;i++){
       const x=l+i*w,t=top-7*Math.sin(i*Math.PI/n),length=bottom-top;
       box(x,t,w-1,length,3,tint(t,length,trim[0],trim[1],trim[2+i%2],trim[4]));
       box(x,t+6,2.5,length-12,1,'#ffdf99aa');oval(x+w*.48,t+12,2,2,'#a96039');oval(x+w*.48,t+length-9,2,2,'#a96039')
     }
     for(const v of [top-4,bottom]){
       const rail=curve([[l,v-13],[(l+r)/2,v-22],[r,v-13]]);
       stroke(rail,trim[5],11);c.save();c.translate(0,-2);stroke(rail,trim[6],5);c.restore();
       for(let j=0;j<=4;j++){
         const x=l+(r-l)*j/4,t=v-8*Math.sin(Math.PI*j/4);
         box(x-7,t-21,14,27,3,trim[5]);box(x-4,t-21,6,25,2,trim[4]);
         oval(x,t-21,8,5,trim[6]);oval(x,t-21,5,2.8,trim[4]);
         if((theme===3||theme===5)&&j%4)bloom(x,t-24,11,colors[0]);
         if(!(j%4)){
           box(x-9,t-44,18,21,4,'#aa5134');box(x-6,t-42,12,16,3,'#ffe984');
           oval(x,t-44,12,5,colors[0]);oval(x,t-48,5,5,'#ffd451');
           if(night)soft(x,t-32,52,'#fffca7dc')
         }
       }
     }
   }
   if(!flat)for(const b of bridges){bridge(b);yield}
   // Gate rails are taken down when that bank opens.
   for(const {side,y} of bridges){
     const level=side==='w'?4:6;
     if(stage>=level)continue;
     const edge=bank(y)[side],x=(side==='w'?edge[1]+1.48:edge[0]-1.48)*X;
     if(flat){standing.gates.push({x:x/X,y,level,side});continue}
     for(let i=-1;i<=1;i++){
       const v=y*Y+i*36;
       box(x-6,v-19,12,29,3,'#9c5734');oval(x,v-18,7,4,'#ffe195');
       if(i>=0){line(x,v-47,x,v-7,'#98422a',9);line(x,v-47,x,v-7,'#fbb75a',5)}
     }
     box(x-41,y*Y-28,82,37,10,'#8c4123');box(x-40,y*Y-30,80,34,10,'#ffe4a1');
     c.fillStyle='#713e22';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText(level+'단계',x,y*Y-6)
   }
   function fence(x,y,width,slant=0){
     if(flat){standing.fences.push({x:x/X,y:y/Y,len:width/X,slant:slant/Y});return}
     const n=Math.ceil(width/27);
     for(let i=0;i<n;i++){
       const a=x+i*width/n,b=y+slant*i/n;
       for(const h of [7,18]){
         line(a,b-h,a+width/n,b-h+slant/n,'#995632',9);
         line(a,b-h-1,a+width/n,b-h-1+slant/n,'#ffd897',6)
       }
     }
     for(let i=0;i<=n;i++){
       const a=x+i*width/n,b=y+slant*i/n;
       oval(a,b,11,4,'#70491a3e');box(a-6,b-28,12,29,3,'#995532');box(a-4,b-28,7,26,2,'#efac5d');oval(a,b-28,6,3,'#ffe9ad')
     }
   }
   function flowerbed(x,y,w,col){
     if(flat){soft(x,y,w*.66,'#95572b66',.45);standing.beds.push({x:x/X,y:y/Y,w:w/X,color:col});return}
     soft(x,y,w*.66,'#95572b66',.45);box(x-w*.5,y-15,w,24,7,'#aa5b32');box(x-w*.5,y-15,w,18,7,'#eea456');
     for(let j=0;j<w/4;j++){
       const a=x+(rand()-.5)*(w-9),b=y-rand()*10-12;
       oval(a,b,8,12,pick(['#498238','#6cac3b','#8ac739']),rand()-.5)
     }
     for(let j=0;j<w/9;j++)bloom(x+(rand()-.5)*(w-9),y-rand()*9-21,5+rand()*3,pick([col,col,'#fff8dc']))
   }
   function pennants(x,y,w,drop){
     if(flat){standing.pennants.push({x:x/X,y:y/Y,w:w/X,drop:drop/Y,colors:colors.slice(),chapter});return}
     for(const ax of [x,x+w]){
       oval(ax,y+2,12,4,'#74432850');
       line(ax,y,ax,y-64,'#8c452a',7);line(ax-1,y,ax-1,y-64,'#ffd978',3);
       oval(ax,y-64,7,8,'#c46d21');oval(ax,y-67,6,6,'#ffdb53')
     }
     const at=t=>y-62+Math.sin(t*Math.PI)*drop;
     const p=new Path2D();for(let t=0;t<=1.001;t+=.025)p.lineTo(x+w*t,at(t));
     stroke(p,'#9f5434',4);stroke(p,'#fff5c6',1.8);
     const n=Math.floor(w/24);
     for(let j=0;j<n;j++){
       const t=(j+.5)/n,a=x+t*w,b=at(t);
       const flag=new Path2D();flag.moveTo(a-10,at(t-.045));flag.lineTo(a,b+22);flag.lineTo(a+10,at(t+.045));flag.closePath();
       fill(flag,colors[(j+chapter)%4]);stroke(flag,'#a4493635',1.5);
       oval(a,b+6,2.2,2.2,'#fff9d7')
     }
   }
   for(const [x,y,len,s] of [[5,24,4,-.7],[13.5,30,3.2,-.6],[4,59,4.6,1.3],[13,84,2.9,-.8],
       [35,32.4,1.3,-.5],[42.8,32,2,.2],[39.6,53.7,1.5,-.2],[56.5,60.3,2,-1],
       [38,82.3,2.1,.4],[48.5,84,2.1,-.6],[61.5,87.2,3.4,-1],[65.8,27.8,2.5,.8],
       [44.9,74,1.1,.6],[80.1,82.3,3.8,-1.4],[90.5,33.4,3.3,-1],[92.2,51,3.2,-.8]])
     fence(...pt(x,y),len*X,s*Y);
   for(const [x,y,w] of [[47.4,52.7,51],[52.5,52.7,52],[45.4,65.4,42],[52.6,69,48],[42.3,56.9,44],[58.4,57,33],
       [48.1,37.7,48],[52,37.8,49],[35.3,66.6,46],[13.3,26.5,68],[91,24,64],[84.5,62.2,54],[41.2,80.8,66]])
     {const col=pick(colors);if(wakes(pt(x,y)[0]/X,pt(x,y)[1]/Y)>=.34)flowerbed(...pt(x,y),w,col)}
   if(stage>=2||!greens)pennants(...pt(46.3,42.4),7.4*X,22);
   if(stage>=3||chapter>0)pennants(...pt(45.2,76.8),6*X,16);
   if(stage>=4)pennants(...pt(12,35),4.6*X,19);
   if(stage>=6)pennants(...pt(86.8,62),5.1*X,14);
   // Every address has a freshly painted market apron outside the old spring.
   for(const [x,y] of [[43.7,60.6],[56.4,66.7],[38,61],[61.5,61.3],[47.5,40],[52.55,40],[11,40],[88,64]]){
     const [a,b]=pt(x,y);oval(a,b,13,6,'#71503875');
     if(flat){standing.lanterns.push({x:a/X,y:b/Y,colors:[colors[0],colors[2]]});continue}
     box(a-5,b-48,10,48,3,'#864837');box(a-3,b-45,4,42,2,'#f6be65');
     box(a-11,b-70,22,26,6,'#984434');box(a-8,b-68,16,21,5,'#ffdb65');box(a-5,b-65,9,13,4,'#fffdcf');
     oval(a,b-69,15,6,colors[0]);oval(a,b-73,8,6,colors[2]);oval(a,b-79,4,4,'#fff18b');
     if(night||starlit)soft(a,b-52,69,'#ffdc67e8')
   }
   seed=9538;yield;
   // Seasonal wild hedges form the frame without fences across the lanes.
   const cache=new Map();
   function sprite(kind,num){
     const id=kind+num;if(cache.has(id))return cache.get(id);
     const el=make(174,248),z=el.getContext('2d');
     if(kind==='dead'||kind==='bramble')HavenWild.draw(z,kind,87,246,170,num*714+43);
     else TownGroves.draw(z,kind,87,246,170,greens?Math.max(2,stage):stage,season,num*714+43);
     cache.set(id,el);return el
   }
   const meadow=[];
   function groundPlant(kind,x,y,w){meadow.push({kind,x:x*X,y:y*Y,w:w*X/Z,seed:Math.floor(rand()*3)})}
   for(let r=0;r<3*Z;r++)for(let i=-2;i<103;i+=(1.5+rand())/Z){
     const y=2.5+(r+rand())*3/Z,[a,b]=Object.values(bank(y));
     if(i>a[0]&&i<a[1]||i>b[0]&&i<b[1])continue;
     groundPlant(pick(['oak','oak','pine','pine','blossom']),i,y,3.1+rand()*2.8)
   }
   const spots=globalThis.HavenWild?HavenWild.spots():[],tended=new Set(globalThis.HavenWild?HavenWild.cleared(state):[]);
   function away(x,y,r){
     if(spots.some(q=>Math.hypot((x-q.x)*2,y-q.y)<3.4/Z+r))return false;
     if([...places,...props].some(q=>Math.hypot((x-q.x)*2,y-q.y)<(q.big===false?2.6:4.4)*ROOM/Z+r))return false;
     if(Math.hypot((x-cx/X)*2,y-cy/Y)<14+r)return false;
     const {w,e}=bank(y);
     if(x>w[0]-.3&&x<w[1]+.3||x>e[0]-.3&&x<e[1]+.3)return false;
     return roads.every((a,i)=>a.slice(1).every(([ex,ey],j)=>{
       const [u,v]=a[j],dx=(ex-u)*2,dy=ey-v;
       const t=Math.max(0,Math.min(1,((x-u)*2*dx+(y-v)*dy)/(dx*dx+dy*dy)));
       return Math.hypot(2*(x-u)-t*dx,y-v-t*dy)>(i<5?2.4:1.6)*RW/Z+r
     }))
   }
   yield;
   for(let i=0;i<many(980);i++){
     if(i%250===249)yield;
     const x=rand()*100,y=rand()*88+9,w=1.15+rand()*1.75;
     if(!away(x,y,w*.39/Z))continue;
     groundPlant(rand()<.21?'rock':'shrub',x,y,w)
   }
   yield;
   for(let i=0;i<many(155);i++){
     const y=14+rand()*82,x=rand()*100;
     if(away(x,y,2.65/Z))groundPlant(pick(['pine','oak','oak','blossom']),x,y,3.7+rand()*1.45)
   }
   for(let x=-1;x<102;x+=(1.7+rand())/Z){
     const y=98+rand()*2.6,{w,e}=bank(y);
     if(x>w[0]&&x<w[1]||x>e[0]&&x<e[1])continue;
     groundPlant(pick(['rock','shrub','shrub']),x,y,2.3+rand()*1.76)
   }
   function gardenPlant(kind,u,v,w){const p=at(u,v);groundPlant(kind,p.x,p.y,w)}
   for(const [x,y,kind,n,m] of [[3,28,'wheat',2,2],[18,16,'wheat',2,3],[5,21.4,'wheat',2,1],[5,75.5,'wheat',3,1],
     [82,17,'vine',2,2],[92,77.1,'vine',3,1],[92,93.2,'vine',3,2],[24,12,'rock',1,1]]){
     for(let i=0;i<n;i++)for(let j=0;j<m;j++)gardenPlant(kind,x+(2.65*i)/Z,y+(i*.45-3*j)/Z,2.83)
   }
   for(const [x,y,w] of [[17.2,32,3.5],[4,36,2.9],[46.3,47.1,3.2],[54.3,47.4,3.4],[44.3,58,2.2],[55.8,57.7,2.6],
     [45.2,72.7,2.9],[56.2,75.3,2.1],[48,78,2.45],[40.4,43.9,2.8],[59.5,46.3,3.1],[43.9,87.4,3.4],[58,89.5,3.5]])
     gardenPlant('shrub',x,y,w);
   for(const p of places.filter(p=>p.big&&!open(p)&&vacant(p))){
     const t=places.indexOf(p);
     if(t%2)fence((p.x-1.7/Z)*X,(p.y-.8/Z)*Y,94,7);
     groundPlant(t%3===0?'rock':t%3===1?'shrub':'wheat',p.x-.63/Z,p.y,2.86);
     groundPlant(t%3===1?'rock':'shrub',p.x+1/Z,p.y+.62/Z,2.1)
   }
   for(const d of [-1,1]){
     if(theme===3||theme===4)for(let i=0;i<3;i++)gardenPlant(theme===4?'wheat':'vine',50+d*(2.1+.97*i),72.4+i*.78,2.3);
     if(theme===5)for(let i=0;i<3;i++)flowerbed(...pt(50+d*(53+37*i)/X,72-i*7/Y),47,colors[i]);
     if(theme===1)gardenPlant('rock',50+d*2.96,72.5,2.62)
   }
   // A tended spot keeps its garden for good.
   for(const p of spots)if(tended.has(p.i)){
     const a=p.x*X,b=p.y*Y,tall=p.kind==='stump';
     soft(a,b,92,'#5da83a5e',.6);
     if(p.kind==='dust')for(let i=0;i<2;i++)for(let j=0;j<3;j++)groundPlant('wheat',p.x+(j-1)*1.15,p.y+i*1.7-1,2.5);
     else if(tall)groundPlant('blossom',p.x,p.y,4.6);
     else if(p.kind==='cart')groundPlant('oak',p.x,p.y-.4,4.4);
     else for(const s of [-1,1])groundPlant('shrub',p.x+s*.95,p.y-.5,2.7);
     for(let i=0;i<15;i++){const t=i*2.4,k=Math.sqrt((i+1)/15);bloom(a+Math.cos(t)*k*66,b+10+Math.sin(t)*k*27,3.4+(i%3)*1.2,pick([colors[0],colors[1],'#fff7ee','#ffd64f']))}
   }
   // Where the land still sleeps, trees are bare, bushes are brambles and
   // most of the growth is missing altogether.
   if(greens)for(let i=meadow.length-1;i>=0;i--){
     const p=meadow[i];if(p.kind==='rock'||wakes(p.x/X,p.y/Y)>=.34)continue;
     const luck=(Math.abs(Math.sin(p.x*12.9898+p.y*78.233))*43758.5453)%1,tree=['oak','pine','blossom'].includes(p.kind);
     if(flat||luck>(tree?.5:.36)){if(luck>.9&&!flat){p.kind='rock';p.w*=tree?.5:.9}else meadow.splice(i,1)}
     else p.kind=tree?'dead':'bramble'
   }
   if(flat)for(const p of meadow){
     standing.meadow.push({kind:p.kind,x:p.x/X,y:p.y/Y,w:p.w/X,seed:p.seed});
     oval(p.x,p.y,p.w*.36,p.w*.13,'#3d5a2233')
   }
   else for(const [i,p] of meadow.sort((a,b)=>a.y-b.y).entries()){
     if(i%60===59)yield;
     const s=sprite(p.kind,p.seed);
     c.drawImage(s,p.x-p.w/2,p.y-p.w*s.height/s.width,p.w,p.w*s.height/s.width)
   }
   yield;
   if(chapter){
     // A skyline planted in this village's terrain. The same silhouettes
     // return on later visits, irrespective of the harvest or season.
     const clusters=[[4,12,8],[13.4,10,10],[19.3,12,6],[34.5,10.7,8],[43,10.2,9],
       [50,12.1,8.8],[59.5,11,9],[66,10.3,6],[83,11.5,7.8],[91.4,10.7,9.6],[98,13,5.8],
       [2.4,57,4.2],[95.4,35,5.7],[37,95.8,5.1],[53,94.6,6],[83.8,94,5.7]];
     clusters.forEach(([x,y,w],i)=>{
       const [a,b]=pt(x,y),[l,h]=Object.values(bank(b/Y));
       if((a/X+w*.32>l[0]&&a/X-w*.32<l[1])||(a/X+w*.32>h[0]&&a/X-w*.32<h[1]))return;
       if(flat){standing.skyline.push({x:a/X,y:b/Y,w,i});return}
       JourneyLand.draw(c,starlit?6:theme,a,b,w*X,chapter*101+i,night)
     })
   }
   for(const plant of cache.values())plant.width=0;
   for(const el of stamps.values())el.width=0;
   tile.width=0;
   // At dusk the field is cool and the lanterns light the way home.
   if(night||starlit){
     c.fillStyle=night?'#332d80a6':'#432c772f';c.fillRect(0,0,W,H);
     for(const p of props)soft(p.x*X,p.y*Y,170,'#ffe5ac9c',.68);
     for(const p of places)if(p.big)soft(p.x*X,p.y*Y,118,'#ffe5ac5d',.77);
     for(let i=0;i<many(70);i++){
       const a=rand()*W,b=rand()*H;
       soft(a,b,24,'#9fd2f877');rosette(a,b,3+rand()*5,4,'#fcfab8')
     }
   }
 }
 const flora=[
  [31,27,4.3,'pine'],[37.4,29.3,3.6,'oak'],[44.8,33,4,'blossom'],[56.5,35,4,'oak'],
  [40,49.6,3.7,'oak'],[60.1,52.2,3.5,'blossom'],[37.1,52.4,3.2,'pine'],
  [40.2,72,4.15,'oak'],[43.7,78,4,'blossom'],[57.7,82,3.6,'oak'],[60.1,75.8,4.4,'blossom'],
  [49.9,84.6,3.2,'pine'],[32,89.4,4.9,'oak'],[66,89,3.7,'oak'],[4,87,3.5,'pine'],
  [8,83,4.25,'oak'],[13,81,4.3,'oak'],[10.5,92,4,'oak'],[85.4,87,4.6,'blossom'],
  [90.1,54.4,4.2,'oak'],[80.8,34,3.4,'pine'],[92.5,38.2,3.2,'blossom']
 ];
 // The shadow a standing picture throws on the ground (.bldShade slants it).
 function shadeOf(art){
   const k=96/art.width,shade=make(96,Math.max(1,Math.round(art.height*k))),c=shade.getContext('2d');
   shade.className='bldShade';art.className='propPic';
   c.drawImage(art,0,0,shade.width,shade.height);
   c.globalCompositeOperation='source-in';c.fillStyle='#3a2208';c.fillRect(0,0,shade.width,shade.height);
   return shade
 }
 // A hundred canvases in the page are handed over one by one on every step of
 // the way. Once painted, each picture is turned into a plain image, one at a
 // time in quiet moments, those in the window first.
 const rest=f=>globalThis.requestIdleCallback?requestIdleCallback(f,{timeout:400}):setTimeout(f,40);
 function plain(c){
   return new Promise((done,no)=>c.toBlob(b=>{
     if(!b)return no();
     const i=new Image(),src=URL.createObjectURL(b);i.className=c.className;i.alt='';i.draggable=false;
     i.width=c.width;i.height=c.height;i.src=src;
     (i.decode?i.decode():new Promise(r=>i.onload=r)).then(()=>done(i),no)
   }))
 }
 async function hang(list){
   list=list.filter(f=>f.art.toBlob||f.shade.toBlob);
   if(!list.length)return;
   await new Promise(r=>setTimeout(r,1300));
   list=[...list].sort((a,b)=>a.prop.classList.contains('away')-b.prop.classList.contains('away'));
   for(const f of list)for(const k of ['shade','art']){
     await new Promise(rest);
     // Nobody is looking while a mini game is open, and it wants every moment.
     while(document.getElementById('village')?.hidden&&document.getElementById('play')?.hidden===false)await new Promise(r=>setTimeout(r,1500));
     const old=f[k];if(!scene.includes(f))return;
     if(!old.toBlob)continue;
     let img;try{img=await plain(old)}catch{continue}
     if(!scene.includes(f)){URL.revokeObjectURL(img.src);return}
     const beat=old.getAnimations?.()[0]?.startTime;
     f.prop.classList.remove('sprout');old.replaceWith(img);f[k]=img;old.width=0;
     const sway=beat!=null&&img.getAnimations?.()[0];if(sway)sway.startTime=beat
   }
 }
 function take(f){for(const el of [f.art,f.shade])if(el.src)URL.revokeObjectURL(el.src);else el.width=0}
 function*scenery(artUrl){
   const [left,right,south,back,west,east,awning]=markets[theme];
   const stalls=new Map([[43.2,left],[57.6,right],[47.3,south],[54.5,back]]);
   const {icon,north}=TownJourney.summary(chapter);
   const figures=props.map(p=>{
     const gate=p.kind==='fountain';
     const kind=gate?icon:p.kind==='tower'?north:stalls.get(p.ox)||p.kind;
     return {...p,kind,gate}
   }).concat(flora.map(([x,y,w,kind],i)=>{
     const patch=chapter&&(theme===2?[2,9,14,20]:[2,3,5,9,11,12,14,20]).includes(i);
     return {...at(x,y),w:w*(patch?1.31:1),kind:x>38&&x<62?(x<50?west:east):kind,tree:true,patch}
   }));
   figuresNow=figures.map(({kind,x,y,w,tree,gate,patch})=>({kind,x,y,w,tree:!!tree,gate:!!gate,patch:!!patch}));
   const root=document.getElementById('streets');
   // Until the village reaches them, houses are ruins and stalls are crates.
   // Greening the land beside one brings its people home early.
   const due=globalThis.HavenWild?HavenWild.arrivals():[],living=new Set(),first=lastPage!==chapter;
   const asleep=(f,i)=>greens&&!flat&&(f.tree?wakes(f.x,f.y)<.34:i<props.length&&due[i]>stage&&wakes(f.x,f.y)<.8);
   // What looks the same as before keeps its picture; only the rest is drawn.
   const kept=new Map();if(!first)for(const f of scene)kept.set(f.look,f);
   for(const f of scene)if(!kept.has(f.look))take(f);
   root.replaceChildren();scene=[];camProps=[];
   for(const [i,{kind,x,y,w,tree,gate,patch}] of figures.entries()){
     const crafts=JourneyCrafts.heights[kind]?JourneyCrafts:TownCrafts;
     const bare=asleep(figures[i],i),wild=bare&&(tree?'dead':['bakeryCart','gazebo'].includes(props[i]?.kind)?'crates':'ruin');
     if(!bare)living.add(i);
     const height=bare?HavenWild.HEIGHT[wild]/100:patch?.66:tree?1.42:crafts.heights[kind]/100||1;
     const px=tree?1.6:2.2,size=(tree?TREE:BIG)/ZD*w;
     // Drawn in a 238-wide space (`tall` high) whatever the pixel count is.
     const tall=Math.ceil(229*height+9);
     const look=[i,kind,wild||'',stage,season,night,starlit,theme,chapter,px].join(),old=kept.get(look);
     kept.delete(look);
     const art=old?.art||make(Math.round(238*px),Math.ceil(tall*px));
     const c=old?null:art.getContext('2d');c?.scale(px,px);
     if(old);
     else if(bare){
       HavenWild.draw(c,wild,119,tall-4,229,i*31+5);
       if(night){c.globalCompositeOperation='source-atop';c.fillStyle='#1b24699c';c.fillRect(0,0,art.width,art.height)}
     }else if(tree){
       if(patch)JourneyLand.draw(c,starlit?6:theme,119,tall-4,229,i+chapter*83,night);
       else TownGroves.draw(c,kind,119,tall-4,229,stage,season,i);
       if(night){c.globalCompositeOperation='source-atop';c.fillStyle='#1b24699c';c.fillRect(0,0,art.width,art.height)}
     }else crafts.draw(c,kind,119,tall-4,229,kind==='fountain'&&chapter?Math.max(2,stage):stage,night,awning);
     const prop=document.createElement('div');
     prop.className='streetProp '+kind+(tree&&!patch?' tree':'')+(bare?' bare':!first&&!alive.has(i)?' sprout':'');
     prop.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'%;z-index:'+Math.round(y*10-1)+';--sway:'+(-(i*.77)%4).toFixed(2)+'s';
     const shade=old?.shade||shadeOf(art);prop.append(shade,art);
     if(!bare&&['cottage','cottage2','tower'].includes(kind)&&i%3!==0){
       const trail=document.createElement('i');trail.className='townPuff';trail.style.animationDelay=-i*.85+'s';prop.append(trail)
     }
     if(gate){
       const sign=document.createElement('button');
       sign.type='button';sign.className='springSign';sign.dataset.act='townSpring';
       sign.dataset.x=x;sign.dataset.y=y;
       sign.setAttribute('aria-label','광장 · '+letter.name+' 편지');
       prop.append(sign)
     }
     root.append(prop);scene.push({art,shade,prop,look,x,y,w:size,tall:art.height/art.width});camProps.push({el:prop,x,y,w:size,h:size*height*2});
     if(!old)yield
   }
   for(const f of kept.values())take(f);
   const tag=document.createElement('button'),seal=document.createElement('img');
   tag.className=honored?'letterGate honored':'letterGate';tag.type='button';tag.dataset.act='townSpring';
   const pos=at(50,43.4),gate=figures.find(p=>p.gate);
   // Keep the whole letter sign just above the highest point of the roof.
   const roof=(JourneyCrafts.heights[icon]||TownCrafts.heights[icon])/100;
   if(starlit)pos.x=gate.x;
   pos.y=Math.min(pos.y,gate.y-gate.w*BIG/ZD*2*roof-.35/ZD)-(honored?1.5/ZD:0);
   tag.dataset.x=pos.x;tag.dataset.y=pos.y;
   tag.style.left=pos.x+'%';tag.style.top=pos.y+'%';tag.style.zIndex=Math.round(gate.y*10);
   tag.style.setProperty('--trim',awning[2]);
   seal.src=artUrl(letter.stamp);seal.alt='';
   tag.append(seal,letter.name);
   tag.setAttribute('aria-label',letter.name+' 편지 읽기'+(honored?' · 마을 임무 모두 완료':''));
   if(honored){
     tag.title=letter.name+'의 기념 별 · 마을 임무 모두 완료';
     const award=document.createElement('span');
     award.className='townStars';award.setAttribute('aria-hidden','true');
     for(let i=0;i<7;i++)award.append(document.createElement('i'));
     tag.append(award)
   }
   hang(scene);
   root.append(tag);camProps.push({el:tag,...pos,w:7/ZD,h:5/ZD});
   alive=living;lastPage=chapter
 }
 function preview(canvas){
   if(!ground||!canvas)return;
   const c=canvas.getContext('2d');if(!c)return;
   c.save();c.scale(canvas.width/W,canvas.height/H);c.drawImage(ground,0,0,W,H);
   for(const p of scene.slice().sort((a,b)=>a.y-b.y)){
     const w=p.w*X,h=w*p.tall;
     c.drawImage(p.art,p.x*X-w/2,p.y*Y-h,w,h)
   }
   c.restore()
 }
 function tick(x,y){
   for(const p of camProps){
     const close=Math.abs(x-p.x)<p.w*.44+1&&p.y>y&&p.y-y<p.h*.83;
     if(p.close!==close){p.close=close;p.el.classList.toggle('nearDream',close)}
   }
 }
 // Work in hand: a painting that is not finished yet, a little on every frame.
 let job=null,budget=6;
 const paintable=()=>{const el=make(PW,PH);return el.getContext('2d')?el:null};
 function finish(){while(job&&!job.next().done);job=null;curtain(false)}
 // A soft curtain hangs before a village nobody has seen yet.
 function curtain(on){
   const area=document.getElementById('mapArea');if(!area)return;
   if(on&&!document.getElementById('paintWait')){const el=document.createElement('div');el.id='paintWait';el.setAttribute('aria-hidden','true');el.innerHTML='<i></i><i></i><i></i>';area.append(el)}
   area.classList.toggle('painting',on)
 }
 function later(work,ms){
   job=work;budget=ms;
   const step=()=>{
     if(job!==work)return;
     const until=performance.now()+budget;
     do if(work.next().done){job=null;ahead=false;curtain(false);return}while(performance.now()<until);
     requestAnimationFrame(step)
   };
   requestAnimationFrame(step)
 }
 // How a new picture takes the place of the old one: grass first, then all
 // that stands on it. On a visit where only the ground greens a little, Dream
 // walks on over the old picture until the new one is ready.
 function*renew(artUrl){
   const next=paintable();if(!next)return;
   try{
     yield*paint(next.getContext('2d'));
     if(ground&&lastGround===chapter&&!flat&&!calm?.matches)HavenGround.fade();
     const old=ground;ground=next;lastGround=chapter;HavenGround.paint(ground);if(old)old.width=0
   }finally{if(ground!==next)next.width=0}
   if(artUrl){yield*scenery(artUrl);globalThis.HavenSight?.refresh()}
   version++
 }
 // `early`: on the title screen the village the player is about to enter is
 // painted ahead, unseen, so that starting does not have to wait for it.
 let lastGround=-1;
 // `cover`: a village not seen before may be painted behind the curtain.
 function render(S,atFestival,canBuild,artUrl,how=''){
   const early=how==='ahead',cover=how==='cover'&&!flat;
   state=S;
   const page=TownPlan.page,lv=S.level,sn=atFestival?S.festival.season:0;
   const finished=page<7&&typeof Seven!=='undefined'&&Seven?.progress?.(S,page)?.done===8;
   const next=[page,lv,sn,canBuild,finished,globalThis.HavenWild&&lv<9?HavenWild.sign(S):S.places.map((p,i)=>p&&places[i].big?1:0).join('')+(globalThis.HavenWild?HavenWild.cleared(S).length:'')].join(':');
   if(key===next){
     if(!early&&ahead){ahead=false;if(cover&&job){budget=70;curtain(true)}else finish()}
     return
   }
   // A painting begun for something else is no longer wanted.
   job?.return();job=null;
   key=next;stage=lv;season=sn;night=sn===3;chapter=page;ahead=early;
   build=canBuild;letter=TownJourney.summary(page);starlit=page===6;honored=finished;
   theme=letter.theme;colors=starlit?['#e5789c','#ffe28b','#79f2ed','#8273db']:motifs[theme];
   seed=247128+page*113;
   greens=globalThis.HavenWild?HavenWild.land(S):null;
   if(early)later(renew(artUrl),12);
   else if(ground&&lastGround===page&&!flat){
     // Trees wake and houses rise at once; most of them only keep standing.
     for(const _ of scenery(artUrl));
     later(renew(),6)
   }else if(cover){curtain(true);later(renew(artUrl),70)}
   else{job=renew(artUrl);finish()}
 }
 let ahead=false;
 // The 3D village asks for flat ground and reads what stands on it.
 function setFlat(on){on=!!on;if(on===flat)return;flat=on;key='';job?.return();job=null}
 function layout(){
   return {version,ground,flat,standing,figures:figuresNow,theme,colors,night,starlit,stage,season,chapter,
     water:bridges.map(b=>({...b,bank:bank(b.y)[b.side]}))}
 }
 // For the effects layer: is it night, or the starlit last page?
 function mood(){return {night:!!night,starlit:!!starlit,green:greens?.35*greens.list.length/170+.65*Math.min(1,(stage-1)/7):1}}
 return {render,preview,tick,setFlat,layout,mood}
})();
