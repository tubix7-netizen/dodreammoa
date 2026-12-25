// Particle effects are independent of board state. Bounded sprites share one
// RAF for both the puzzle and the village, even during overlapping cascades.
(() => {
  'use strict';
  const TAU = 2 * Math.PI, random = Math.random;
  const palette = ['#ff4560', '#ffbe24', '#87ee39', '#3cd9ff', '#c583ff', '#ff8a30', '#fff9df', '#ff7ac8'];
  const RING=0, LIGHT=1, DART=2, GEM=3, PETAL=4, STAR=5, GLINT=6, RIBBON=7, EDGE=8, SWIRL=9, BEAM=10, NOTE=11, CROWN=12, EMBERS=13;
  const POP=14, HEART=15, WINGS=16, SPOKES=17, CONSTELLATION=18;
  const COMET=19, CHORD=20, RAY=21, FLUTTER=22, PRISM=23; // Composites use no atlas slots.
  const COURIER=24, FUSE=25;
  const FRIEND=26, GARLAND=27;
  const BERRY=0, SUN=1, DROP=2, FLOWER=3, DREAM=4, LAUGH=5, FEATHERS=6, TIARA=7;
  const N = 96, WHITE = 6, GOLD = 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const game = document.getElementById('game');
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.id = 'juice';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:47;';
  game.appendChild(canvas);

  // Bake highlights, facets and gradients once. There is no shadow blur, filter,
  // pixel readback or gradient construction on the animation path.
  const atlas = document.createElement('canvas');
  // Pack four wide textures per column so small particles keep their
  // original cost. A final strip holds the faces and four firework motifs.
  const tiles=Array.from({length:CONSTELLATION+1},(_,type)=>palette.map((_,row)=>{
    if(type<SPOKES)return {x:type*N,y:row*N,d:N};
    const column=(type-SPOKES)*2+Math.floor(row/4);
    return {x:(SPOKES+column*2)*N,y:(row%4)*2*N,d:N*2};
  }));
  tiles[FRIEND]=Array.from({length:8},(_,j)=>({x:(SPOKES+8)*N,y:j*N,d:N}));
  tiles[GARLAND]=Array.from({length:4},(_,j)=>({x:(SPOKES+9)*N,y:2*j*N,d:N*2}));
  atlas.width = (SPOKES+11)*N;
  atlas.height = palette.length*N;
  const a = atlas.getContext('2d');
  function shape(points, fill, stroke, width) {
    a.beginPath();
    for (let i=0; i<points.length; i+=2) a.lineTo(points[i],points[i+1]);
    a.closePath();
    a.fillStyle = fill;
    a.fill();
    if (stroke) { a.lineWidth=width; a.strokeStyle=stroke; a.stroke(); }
  }
  // Candy faces and Dream's two expressions are drawn once at startup.
  // All of the strokes, highlights and colour bands travel as single stamps.
  function bakeFriends(){
    function tile(type,id){
      const {x,y,d}=tiles[type][id];
      a.setTransform(d/N,0,0,d/N,x+d/2,y+d/2);
      a.lineJoin=a.lineCap='round';
    }
    function oval(x,y,w,h,ink,angle=0){
      a.beginPath();a.ellipse(x,y,w,h,angle,0,TAU);a.fillStyle=ink;a.fill();
    }
    function icing(top,mid,base){
      const gloss=a.createLinearGradient(0,-36,0,36);
      gloss.addColorStop(0,top);gloss.addColorStop(.58,mid);gloss.addColorStop(1,base);
      a.strokeStyle='#842758';a.lineWidth=10;a.stroke();
      a.strokeStyle='#fffee8';a.lineWidth=6;a.stroke();
      a.fillStyle=gloss;a.fill();
    }
    function smile(eagle=false,laugh=false){
      for(const sign of [-1,1]){
        const x=sign*(eagle?15:12),y=eagle?1:4;
        oval(x*1.59,y+8,5.8,3.5,eagle?'#ff967e':'#ff527a',sign*.17);
        if(laugh){
          a.beginPath();a.moveTo(x-5,y+1);
          a.quadraticCurveTo(x,y-8,x+5,y+1);
          a.lineWidth=4;a.strokeStyle='#482031';a.stroke();
        }else{
          oval(x,y,4.9,6.6,'#442239');
          oval(x-1.1,y-2.4,1.7,2.2,'#fff');
        }
      }
      if(eagle){
        oval(0,12,9.5,8.5,'#612929');oval(0,16,5.6,2.9,'#ff6371');
        shape([-10,8,-5,3,0,2,5,3,10,8,0,11],'#ffbe13','#cc6415',1.7);
        oval(-3,5,2,1,'#fffaa3');
      }else{
        a.beginPath();a.moveTo(-5,8);a.quadraticCurveTo(0,16,5,8);
        a.strokeStyle='#661f41';a.lineWidth=3.2;a.stroke();
      }
    }
    tile(FRIEND,BERRY);
    a.beginPath();a.moveTo(0,38);
    a.bezierCurveTo(-79,-11,-24,-58,0,-22);
    a.bezierCurveTo(24,-58,79,-11,0,38);a.closePath();
    icing('#ffd3e3','#ff6698','#eb1948');oval(-23,-21,9,4,'#fff8fc',-.6);smile();
    tile(FRIEND,SUN);
    a.beginPath();a.moveTo(-12,-19);
    for(let i=0;i<5;i++){
      a.quadraticCurveTo(0,-59,12,-19);
      a.rotate(TAU/5);a.lineTo(-12,-19);
    }
    a.closePath();icing('#fffbb6','#ffcf32','#ff8c0d');
    oval(-3,-25,3,6,'#fffef0',.25);smile();
    tile(FRIEND,DROP);
    a.beginPath();a.moveTo(0,-39);a.bezierCurveTo(6,-36,34,-9,34,7);
    a.bezierCurveTo(34,49,-34,49,-34,7);a.bezierCurveTo(-34,-9,-6,-36,0,-39);
    icing('#e8ffff','#45e3ff','#2174f5');oval(-12,-13,8,4,'#fff',-.9);smile();
    tile(FRIEND,FLOWER);
    a.beginPath();a.moveTo(-12,-20);
    for(let i=0;i<6;i++){
      a.bezierCurveTo(-22,-48,22,-48,12,-20);
      a.rotate(TAU/6);
    }
    a.closePath();icing('#ffe9ff','#ff92c2','#d53083');
    oval(0,1,21,19,'#ffe065');oval(-4,-31,7,3,'white',-.32);smile();
    for(const id of [DREAM,LAUGH]){
      tile(FRIEND,id);
      a.beginPath();a.moveTo(-8,-29);
      a.bezierCurveTo(-21,-42,-11,-45,-5,-36);
      a.bezierCurveTo(-5,-45,7,-47,5,-35);
      a.quadraticCurveTo(18,-44,11,-29);
      a.bezierCurveTo(43,-21,46,15,27,24);
      a.bezierCurveTo(24,46,-24,46,-27,24);
      a.bezierCurveTo(-46,15,-43,-21,-8,-29);
      icing('#fffce5','#fffdf7','#edc9a8');
      a.beginPath();a.moveTo(-27,23);a.quadraticCurveTo(0,28,27,23);
      a.bezierCurveTo(24,46,-24,46,-27,23);
      a.fillStyle='#a84e27';a.fill();
      shape([-10,25,0,28,9,25,0,33],'#da7941');smile(true,id===LAUGH);
    }
    tile(FRIEND,FEATHERS);
    for(const sign of [-1,1]){
      a.save();a.scale(sign,1);
      a.beginPath();a.moveTo(12,6);
      a.bezierCurveTo(26,3,41,-25,42,-11);a.quadraticCurveTo(44,11,15,16);
      a.closePath();icing('#f7ba62','#bb6837','#913725');
      a.restore();
    }
    tile(FRIEND,TIARA);
    shape([-38,-17,-16,-4,0,-29,16,-4,38,-17,29,17,-29,17],'#ffc226','#fffae5',7);
    shape([-32,8,30,8,29,16,-29,16],'#ed8419');
    shape([0,-11,7,0,0,11,-7,0],'#f3406b','#fffdee',3);
    for(const sign of [-1,0,1])oval(sign*38,sign?-17:-29,5,5,'#fff3a4');
    // A single draw call paints the whole necklace. Leave its middle clear
    // for the flying pieces, the score and the face on the match.
    const colours=['#fc4d84','#ffac2c','#fff283','#72edac','#4edcff','#c483ff'];
    for(let j=0;j<4;j++){
      tile(GARLAND,j);
      for(let k=0;k<12;k++){
        const ink=j===3?colours[k%6]:[j===0?'#ff558c':j===1?'#54dbff':'#ffb201','#fff994'][k%2];
        if(j===3){
          for(let i=0;i<3;i++){
            a.beginPath();a.arc(0,0,31+i*1.8,-.47,-.045);
            a.strokeStyle=colours[(k+i)%6];a.lineWidth=1.75;a.stroke();
          }
        }
        a.save();a.translate(k%2?33:39,0);a.rotate(Math.PI/2);
        if(k%2){
          shape([0,-6,1,-1,4,0,1,1,0,6,-1,1,-4,0,-1,-1],ink,'#fffceb',1);
        }else{
          a.beginPath();a.moveTo(0,6);
          a.bezierCurveTo(-12,-2,-4,-8,0,-3);a.bezierCurveTo(4,-8,12,-2,0,6);
          a.strokeStyle='#fffae1';a.lineWidth=1.85;a.stroke();a.fillStyle=ink;a.fill();
          oval(-3,-2,1.4,.75,'#fff',-.7);
        }
        a.restore();a.rotate(TAU/12);
      }
    }
  }
  function bake(color,row) {
    function at(col) {
      const {x,y,d}=tiles[col][row];
      a.setTransform(d/N,0,0,d/N,x+d/2,y+d/2);
    }
    a.lineJoin='round';
    at(RING);
    a.beginPath();
    a.arc(0,0,39,0,TAU);
    for (const [w,ink] of [[16,color+'45'],[9,color],[4,'#fffde0']]) {
      a.lineWidth=w; a.strokeStyle=ink; a.stroke();
    }
    at(LIGHT);
    const halo = a.createRadialGradient(0,0,0,0,0,N/2);
    halo.addColorStop(0,'#ffffef');
    halo.addColorStop(.24,'#fffcd7');
    halo.addColorStop(.5,color+'b0');
    halo.addColorStop(1,color+'00');
    a.fillStyle=halo; a.fillRect(-48,-48,N,N);
    at(DART);
    const tail=a.createLinearGradient(-46,0,46,0);
    tail.addColorStop(0,color+'00');
    tail.addColorStop(.5,color); tail.addColorStop(.89,'#fffbd2'); tail.addColorStop(1,'white');
    shape([-46,0,30,-11,46,0,30,11],tail);
    shape([-18,0,33,-5,43,0,33,5],'#ffffed');
    at(GEM);
    shape([-36,-18,5,-36,35,-16,18,28,-15,37],color,'#fffeef',6);
    shape([-36,-18,5,-36,35,-16,-2,-6],'#ffffff91');
    shape([-2,-6,35,-16,18,28,-15,37],'#69345c36');
    shape([-36,-18,5,-36,-2,-6],'#fffbe6');
    at(PETAL);
    a.beginPath(); a.moveTo(-41,0);
    a.bezierCurveTo(6,-33,42,-23,42,-5);
    a.bezierCurveTo(42,26,-2,24,-41,0);
    a.fillStyle='#fffeee';a.fill();
    a.bezierCurveTo(14,0,38,21,39,-6);
    a.fillStyle='#ffdba655';a.fill();
    at(STAR);
    const star=[];
    for(let i=0;i<10;i++){
      const angle=i*TAU/10-Math.PI/2, r=i%2?20:42;
      star.push(Math.cos(angle)*r,Math.sin(angle)*r);
    }
    shape(star,color,'#fffbd6',6);
    shape([0,-40,0,4,-11,-14,0,-40],'#fffbce');
    shape([-38,-12,-1,3,35,-12,2,15],'#ffffff60');
    at(GLINT);
    shape([0,-45,9,-9,43,0,9,9,0,45,-9,9,-43,0,-9,-9],color);
    shape([0,-34,5,-5,32,0,5,5,0,34,-5,5,-32,0,-5,-5],'white');
    at(RIBBON);
    shape([-32,-22,35,-30,25,22,-41,29],color,'#fffdd9',4);
    shape([-32,-22,35,-30,31,-17,-35,-9],'#ffffff90');
    at(EDGE);
    const edge=a.createLinearGradient(0,-47,0,47);
    for (const [p,c] of [[0,color+'00'],[.37,color+'b0'],[.46,color],[.5,'white'],[.55,color],[1,color+'00']])
      edge.addColorStop(p,c);
    a.fillStyle=edge;a.fillRect(-48,-48,N,N);
    // Two broken crescents leave the new falling pieces legible.
    at(SWIRL);
    for(const d of [0,Math.PI]){
      a.rotate(d);
      for(const [r,ink,w] of [[39,color+'70',11],[39,color,5],[38,'#fffde6',2.7],[33,'#fffce1',1.7]]){
        a.beginPath();
        a.arc(0,0,r,-1.17,r===33?.3:1.02);
        a.lineWidth=w; a.strokeStyle=ink; a.stroke();
      }
      shape([9,-37,16,-40,23,-37,16,-33],'#fff');
    }
    at(BEAM);
    const shine=a.createLinearGradient(-46,0,46,0);
    shine.addColorStop(0,color+'00'); shine.addColorStop(.32,color+'cc');
    shine.addColorStop(.84,'#fffabe'); shine.addColorStop(1,'white');
    shape([-47,-9,27,-14,47,0,27,14,-47,9],shine);
    for(const side of [-1,1])shape([-46,side*27,15,side*22,38,side*12,24,side*23],shine);
    shape([-32,0,25,-5,43,0,25,5],'#fffef3');
    at(NOTE);
    // A beveled eighth note with a bright rim so it reads over any tile.
    const ink=a.createLinearGradient(0,-39,0,40);
    ink.addColorStop(0,'#fffcdb');ink.addColorStop(.25,color);
    ink.addColorStop(.7,color);ink.addColorStop(1,'#af3a8d');
    a.beginPath();
    a.moveTo(-4,-37);a.quadraticCurveTo(-3,-44,4,-40);
    a.bezierCurveTo(22,-27,40,-20,28,5);
    a.bezierCurveTo(26,-6,18,-10,9,-12);
    a.lineTo(9,18);a.bezierCurveTo(8,39,-27,48,-33,30);
    a.bezierCurveTo(-40,14,-17,4,-4,7);a.closePath();
    a.lineWidth=10;a.strokeStyle='#702354';a.stroke();
    a.lineWidth=6;a.strokeStyle='#fffce6';a.stroke();
    a.fillStyle=ink;a.fill();
    a.beginPath();a.ellipse(-19,16,8,3,-.5,0,TAU);a.fillStyle='#ffffffcf';a.fill();

    // Tapered spokes and their tips separate during a burst. Bake all twelve
    // spokes at once so each fan costs a single draw even on a full clear.
    at(CROWN);
    const spark=a.createLinearGradient(10,0,43,0);
    spark.addColorStop(0,color+'00'); spark.addColorStop(.6,color);
    spark.addColorStop(.91,'#fff6c9'); spark.addColorStop(1,'#ffffff');
    for(let j=0;j<12;j++){
      const r=j%2?31:43;
      shape([8,0,r-5,-2.4,r,0,r-5,2.4],spark);
      shape([r-9,0,r-4,-.85,r,0,r-4,.85],'#ffffdf');
      a.rotate(TAU/12);
    }
    at(EMBERS);
    for(let j=0;j<12;j++){
      const r=j%2?31:43;
      shape([r-5,0,r-1.2,-1.3,r,-4,r+1.2,-1.3,r+4.3,0,r+1.2,1,r,4,r-1.2,1],color,'#fff6d9',1.1);
      a.rotate(TAU/12);
    }
    // Comic impact, tapered streaks and a halo of jewels. Baking each layer
    // as one sprite lets even a 3-tile match emit dozens of distinct sparks.
    at(POP);
    const points=[];
    for(let i=0;i<24;i++){
      const angle=TAU*i/24, r=i%2?16:i%4?31:43;
      points.push(r*Math.cos(angle),r*Math.sin(angle));
    }
    shape(points,color,'#5e225f80',8);
    shape(points,color,'#fffee4',4);
    a.scale(.77,.77);
    shape(points,'#fff9bc');
    a.rotate(.23); a.scale(.78,.78);
    shape(points,'white');
    at(SPOKES);
    const lance=a.createLinearGradient(4,0,46,0);
    lance.addColorStop(0,'#ffffff00'); lance.addColorStop(.26,'#fffdddcc');
    lance.addColorStop(.56,color); lance.addColorStop(.91,color+'cc');
    lance.addColorStop(1,color+'11');
    for(let j=0;j<16;j++){
      const r=[47,24,37,30][j%4];
      shape([3,0,r*.66,-2.2,r,0,r*.56,1.9],lance);
      shape([12,0,r*.73,-.77,r,0,r*.73,.77],'#fffee8dd');
      a.rotate(TAU/16);
    }
    at(CONSTELLATION);
    for(let j=0;j<12;j++){
      a.save();
      a.translate([41,32,37,29][j%4],0);
      if(j%3===0){
        a.scale(.105,.105);
        shape(star,color,'#ffffe2',9);
      }else{
        const r=j%2?3:5;
        shape([-r,0,-1,-1,0,-r,1,-1,r,0,1,1,0,r,-1,1],
          j%2?'#fffde8':color,'#fff9cf',.8);
      }
      a.restore();
      a.rotate(TAU/12);
    }
    at(HEART);
    const ruby=a.createLinearGradient(0,-31,0,36);
    ruby.addColorStop(0,'#fff0ee');ruby.addColorStop(.31,color);ruby.addColorStop(1,'#d82265');
    a.beginPath();a.moveTo(0,38);
    a.bezierCurveTo(-80,-11,-25,-58,0,-22);
    a.bezierCurveTo(25,-58,80,-11,0,38);a.closePath();
    a.lineWidth=7;a.strokeStyle='#fffce1';a.stroke();a.fillStyle=ruby;a.fill();
    a.beginPath();a.ellipse(-22,-17,9,5,-.77,0,TAU);a.fillStyle='white';a.fill();
    at(WINGS);
    for(const sign of [-1,1]){
      a.save();a.scale(sign,1);
      a.beginPath();a.moveTo(0,-10);
      a.bezierCurveTo(34,-59,63,-19,28,3);
      a.bezierCurveTo(50,26,17,44,0,12);a.closePath();
      a.lineWidth=11;a.strokeStyle='#351069';a.stroke();
      a.lineWidth=5;a.strokeStyle='#fffada';a.stroke();
      // The butterfly of the board: a sky-blue upper wing, the lower in its own colour.
      const wing=a.createLinearGradient(0,-38,0,32);
      wing.addColorStop(0,'#c9ffff');wing.addColorStop(.42,'#55cbff');wing.addColorStop(.58,color);wing.addColorStop(1,color);
      a.fillStyle=wing;a.fill();
      a.beginPath();a.ellipse(25,-14,9,5,-.85,0,TAU);a.fillStyle='#fffbda';a.fill();
      a.beginPath();a.ellipse(19,14,6,3,.72,0,TAU);a.fillStyle='#ffffffb2';a.fill();
      a.restore();
    }
    a.beginPath();a.ellipse(0,0,6,21,0,0,TAU);
    a.lineWidth=5;a.strokeStyle='#351069';a.stroke();a.fillStyle='#ffcf3a';a.fill();
  }
  let sprites=atlas;
  if (a && g) {
    palette.forEach(bake);
    bakeFriends();
    // An immutable source avoids per-sprite canvas snapshots on some renderers.
    if(window.createImageBitmap) window.createImageBitmap(atlas)
      .then(bitmap=>{ sprites=bitmap; atlas.width=atlas.height=1; })
      .catch(()=>{}); // Canvas is already usable while decoding or as fallback.
  }

  // ---- Light. Each material bursts in its own way: juice, water, petals,
  // grain, chips or crystal, thrown out of a flash with soft shafts, a
  // rainbow-edged halo and twinkles that hang in the air for a moment.
  const M=128,GLOW=0,FAN=1,HALO=2,FLARE=3,BOKEH=4,BIT=5,BIT2=6,SWELL=7;
  const WOOD=0,STONE=1,WHEAT=2,FRUIT=3,WATER=4,BLOSSOM=5;
  const matter={5:WOOD,6:STONE,1:WHEAT,0:FRUIT,3:WATER,7:BLOSSOM};
  const hues=[['#ff8a24','#ffe3ad','#b9551d'],['#7c9cff','#f1f5ff','#6478d8'],['#ffc42b','#fff4b8','#df8900'],
    ['#ff2f50','#ffc9cf','#c4163b'],['#12a4ff','#d6f7ff','#1476dd'],['#ff55ad','#ffe3f2','#d63a90']];
  let lux=document.createElement('canvas');
  lux.width=8*M;lux.height=6*M;
  (()=>{
    const l=lux.getContext('2d');if(!l)return;
    const poly=(pts,fill)=>{l.beginPath();for(let i=0;i<pts.length;i+=2)l.lineTo(pts[i],pts[i+1]);l.closePath();l.fillStyle=fill;l.fill()};
    const at=(col,row)=>l.setTransform(1,0,0,1,(col+.5)*M,(row+.5)*M);
    const radial=(r,stops)=>{const q=l.createRadialGradient(0,0,0,0,0,r);for(const [p,c] of stops)q.addColorStop(p,c);l.fillStyle=q;l.beginPath();l.arc(0,0,r,0,TAU);l.fill()};
    const curve=(pts,fill)=>{l.beginPath();l.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=6)l.bezierCurveTo(...pts.slice(i,i+6));l.closePath();l.fillStyle=fill;l.fill()};
    hues.forEach(([main,pale,deep],row)=>{
      at(BOKEH,row);
      radial(56,[[0,main+'2e'],[.78,main+'50'],[.9,pale+'c0'],[1,pale+'00']]);
    });
    const shiny=(col,row,draw)=>{at(col,row);l.lineJoin='round';draw(...hues[row])};
    const dot=(x,y,w,h,ink,turn=0)=>{l.beginPath();l.ellipse(x,y,w,h,turn,0,TAU);l.fillStyle=ink;l.fill()};
    const fade=(a,b,c)=>{const q=l.createLinearGradient(-20,-40,20,40);q.addColorStop(0,a);q.addColorStop(.5,b);q.addColorStop(1,c);return q};
    const leaf=()=>{curve([-46,8,-22,-34,24,-34,46,-10,26,28,-16,34,-46,8],fade('#d8ff9a','#7ddc4e','#37a23a'));poly([-40,8,30,-10,-36,12],'#f3ffd0')};
    const drop=(a,b,c)=>{curve([46,0,14,-6,2,-30,-20,-28,-52,-24,-52,24,-20,28,2,30,14,6,46,0],fade(a,b,c));dot(-22,-11,10,6,'#ffffffe8',-.5)};
    shiny(BIT,WOOD,(m,p,d)=>{poly([-44,-12,34,-24,46,-4,38,16,-36,22],fade(p,m,d));poly([-38,-7,32,-18,36,-12,-37,1],'#fff3d3')});
    shiny(BIT2,WOOD,leaf);
    shiny(BIT,STONE,(m,p,d)=>{poly([0,-50,24,-12,14,40,-12,46,-26,-6],fade('#ffffff',m,d));poly([0,-50,-26,-6,-6,2],'#ffffff');poly([0,-50,24,-12,-6,2],p);poly([-6,2,24,-12,14,40],'#c3b5ff')});
    shiny(BIT2,STONE,()=>{poly([0,-46,28,0,0,46,-28,0],fade('#ffffff','#bfe4ff','#a99bff'));poly([0,-46,0,46,-28,0],'#ffffffb0')});
    shiny(BIT,WHEAT,(m,p,d)=>{curve([-48,0,-20,-32,22,-28,48,0,22,28,-20,32,-48,0],fade(p,m,d));poly([-36,-1,34,-3,34,1,-36,3],'#fffbe0')});
    const star=(a,b,c)=>{const pts=[];for(let i=0;i<10;i++){const v=i*TAU/10-TAU/4,q=i%2?22:46;pts.push(Math.cos(v)*q,Math.sin(v)*q)}l.lineWidth=9;l.strokeStyle='#fffbe2';l.beginPath();for(let i=0;i<20;i+=2)l.lineTo(pts[i],pts[i+1]);l.closePath();l.stroke();poly(pts,fade(a,b,c))};
    shiny(BIT2,WHEAT,()=>star('#fff6b5','#ffcf33','#ff9d1c'));
    shiny(BIT,FRUIT,(m,p,d)=>drop(p,m,d));
    shiny(BIT2,FRUIT,leaf);
    shiny(BIT,WATER,(m,p,d)=>drop(p,m,d));
    shiny(BIT2,WATER,(m,p)=>{radial(44,[[0,p+'30'],[.7,m+'55'],[.88,'#ffffffe0'],[1,m+'00']]);dot(-14,-16,10,6,'#ffffff',-.7)});
    shiny(BIT,BLOSSOM,(m,p,d)=>{curve([-46,0,-14,-42,34,-36,44,-6,34,2,40,8,42,12,22,36,-20,30,-46,0],fade(p,m,d));poly([-40,0,16,-10,20,-4,-36,4],'#fff4fa')});
    shiny(BIT2,BLOSSOM,()=>star('#fffbd0','#ffe066','#ffb03a'));
    // The radiance itself is a picture of smooth falloffs, computed beforehand.
    const flat=()=>{if(window.createImageBitmap)window.createImageBitmap(lux).then(b=>{lux=b}).catch(()=>{})};
    if(window.Image){const pic=new Image;pic.onload=()=>{l.setTransform(1,0,0,1,0,0);l.drawImage(pic,0,0);flat()};pic.onerror=flat;pic.src='art/light.webp'}else flat();
  })();
  const glows=Array.from({length:360},()=>({end:0}));
  let nextGlow=0;
  function shed(kind,row,t,life,x,y,size,dx=0,dy=0,fall=0,rot=0,spin=0,alpha=1){
    const p=glows[nextGlow];nextGlow=(nextGlow+1)%glows.length;
    p.kind=kind;p.row=row;p.start=t;p.life=life;p.end=t+life;p.x=x;p.y=y;p.size=size;
    p.dx=dx;p.dy=dy;p.fall=fall;p.rot=rot;p.spin=spin;p.alpha=alpha;
  }
  function luxStamp(kind,row,x,y,d,angle,alpha){
    if(alpha<.012||d<1)return;
    const u=Math.cos(angle)*ratio,v=Math.sin(angle)*ratio;
    g.setTransform(u,v,-v,u,x*ratio,y*ratio);g.globalAlpha=Math.min(1,alpha);
    g.drawImage(lux,kind*M+1,row*M+1,M-2,M-2,-d/2,-d/2,d,d);
  }
  // Light adds up, the bits lie over it, and the twinkles come last.
  function shine(now){
    let live=false;
    for(let pass=0;pass<3;pass++){
      g.globalCompositeOperation=pass===1?'source-over':'lighter';
      for(const p of glows){
        if(p.end<=now)continue;live=true;
        const layer=p.kind===FLARE?2:p.kind===BIT||p.kind===BIT2?1:0;
        if(layer!==pass||now<p.start)continue;
        const t=(now-p.start)/p.life,left=1-t,out=1-left**3,s=p.size;
        const x=p.x+p.dx*out,y=p.y+p.dy*out+p.fall*t*t,r=p.rot+p.spin*t;
        if(p.kind===GLOW)luxStamp(GLOW,p.row,x,y,s*(.55+.45*out),0,p.alpha*left**1.4);
        else if(p.kind===SWELL)luxStamp(GLOW,p.row,x,y,s*(.7+.3*t),0,p.alpha*Math.min(t*1.6,left*3.2,1));
        else if(p.kind===FAN)luxStamp(FAN,p.row,x,y,s*(.3+.7*out),r,p.alpha*left**1.1);
        else if(p.kind===HALO)luxStamp(HALO,p.row,x,y,s*(.18+.82*out),r,p.alpha*left**1.3);
        else if(p.kind===BOKEH)luxStamp(BOKEH,p.row,x,y,s*(.6+.4*out),0,p.alpha*Math.sin(Math.PI*t));
        else if(p.kind===FLARE)luxStamp(FLARE,p.row,x,y,s*Math.sin(Math.PI*Math.min(1,t*1.15+.12)),r,p.alpha*Math.min(1,left*3));
        else luxStamp(p.kind,p.row,x,y,s*(1-.45*t*t),r,p.alpha*Math.min(1,left*2.8));
      }
    }
    g.globalCompositeOperation='source-over';
    return live;
  }
  // How the bits of a material travel: reach, lift, fall, life, spin, size.
  const travel=[[1.05,.35,1.5,430,7,.3],[1.25,.1,.45,360,3,.31],[1.2,.2,.7,430,4,.24],[1.1,.3,1.25,410,0,.25],[.9,.75,1.9,450,0,.26],[1.15,.25,.35,620,4,.33]];
  // The light a piece takes in before it goes: it wells up round it, brightest at the burst.
  function charge({cells,size:s,ms,reduced=false}){
    if(!cells?.length||!(s>0))return;
    const box=prepare(reduced);if(!box)return;
    const t=performance.now(),soft=cells.length>24?.55:1;
    for(const c of cells)if(!c.joins)shed(SWELL,matter[c.c]??WHEAT,t,ms*1.3,c.x-box.left,c.y-box.top,s*1.75,0,0,0,0,0,.62*soft);
  }
  // One piece goes. `push` leans the bits the way the item is moving.
  function shatter(x,y,row,s,t,{bits=6,tw=2,rich=true,push,power=1}={}){
    power*=1.56;
    const [reach,lift,fall,life,spin,size]=travel[row],turn=random()*TAU;
    shed(GLOW,row,t,rich?230:190,x,y,s*(rich?2.5:1.9)*power,0,0,0,0,0,rich?1:.75);
    if(rich){
      shed(FAN,row,t,340,x,y,s*3*power,0,0,0,turn,.35,.85);
    }
    for(let k=0;k<bits;k++){
      const dir=turn+(k+random()*.6)*TAU/bits,far=s*reach*power*(.65+random()*.6);
      let dx=Math.cos(dir)*far,dy=Math.sin(dir)*far-s*lift;
      if(push){dx=dx*.6+push[0]*s*.9;dy=dy*.6+push[1]*s*.9}
      // Drops point the way they fly; the rest tumble.
      shed(k%3===2?BIT2:BIT,row,t+random()*22,life*(.85+random()*.35),x,y,s*size*1.3*(.9+power*.1)*(1+random()*.7),dx,dy,s*fall,spin?random()*TAU:Math.atan2(dy,dx),(random()-.5)*2*spin);
    }
    for(let k=0;k<tw;k++){
      const dir=random()*TAU,far=s*(.35+random()*.85)*power;
      shed(FLARE,row,t+60+random()*170,240+random()*170,x+Math.cos(dir)*far,y+Math.sin(dir)*far,s*(.5+random()*.5),0,-s*.12,0,0,.25);
    }
  }
  // The big one: bomb, duet, the magnet's catch or the heart of a chain.
  function flourish(x,y,rows,s,t,size,{sparks=12,soft=1}={}){
    const row=rows[0],turn=random()*TAU;
    shed(GLOW,row,t,360,x,y,s*size*1.2*Math.min(1,.55+2/size),0,0,0,0,0,.9*soft*Math.min(1,3.6/size));
    shed(FAN,row,t,460,x,y,s*Math.min(size*1.45,8.6),0,0,0,turn,.4,.9*soft);
    shed(FAN,rows[1%rows.length],t+35,400,x,y,s*Math.min(size*1.1,5.2),0,0,0,turn+.22,-.4,.7*soft);
    shed(HALO,row,t+15,400,x,y,s*size,0,0,0,turn,.8,.95*soft);
    shed(HALO,rows[1%rows.length],t+90,380,x,y,s*size*.72,0,0,0,-turn,-.8,.7*soft);
    shed(FLARE,row,t,300,x,y,s*Math.min(2.4,size*.6),0,0,0,0,.2);
    for(let k=0;k<sparks;k++){
      const dir=turn+(k+random()*.4)*TAU/sparks,far=s*size*(k%2?.36:.5)*(.85+random()*.3),r=rows[k%rows.length],[,,fall,life,spin,z]=travel[r];
      shed(k%2?BIT:FLARE,r,t+(k%2?0:30),k%2?life*1.15:430,x,y,s*(k%2?z*1.15:.55),Math.cos(dir)*far,Math.sin(dir)*far,s*(k%2?fall*.6:.35),spin?random()*TAU:dir,k%2?spin*.6:.4);
    }
    for(let k=0;k<3;k++){const dir=random()*TAU,far=s*size*.33;shed(BOKEH,rows[k%rows.length],t+70+k*45,560,x+Math.cos(dir)*far,y+Math.sin(dir)*far,s*(.35+random()*.4),0,-s*.45,0,0,0,.5)}
  }
  const pool=Array.from({length:280},()=>({end:0}));
  // A delivery has to reach its destination even during a 49-tile cascade.
  const couriers=Array.from({length:3},()=>({end:0,type:COURIER,alpha:1}));
  let nextCourier=0;
  let cursor=0, frame=0, ratio=1, edge=null, nova=null, score=null, camera=null, recoil=null;
  function stop() {
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    if(camera) camera.cancel();
    camera=null;
    recoil?.cancel(); recoil=null;
    edge=nova=score=null;
    for(const p of pool) p.end=0;
    for(const p of glows) p.end=0;
    for(const p of couriers) p.end=0;
    if(g){ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,canvas.width,canvas.height); }
  }
  function prepare(reduced) {
    if(!g || !a || document.hidden || motion.matches || reduced) { stop(); return; }
    const box=game.getBoundingClientRect(), w=box.width, h=box.height;
    if(!w || !h) return;
    ratio=Math.min(window.devicePixelRatio || 1,1.45,Math.sqrt(2100000/(w*h)),4096/Math.max(w,h));
    const width=Math.ceil(w*ratio), height=Math.ceil(h*ratio);
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    if(!frame) frame=requestAnimationFrame(paint);
    return box;
  }
  function add(type,color,t,life,x,y,size,dx=0,dy=0,fall=0,rot=0,spin=0,alpha=1) {
    const p=pool[cursor];
    cursor=(cursor+1)%pool.length;
    p.type=type; p.color=color; p.start=t; p.life=life; p.end=t+life;
    p.x=x; p.y=y; p.size=size; p.dx=dx; p.dy=dy; p.fall=fall;
    p.rot=rot; p.spin=spin; p.alpha=alpha;
  }
  function stamp(type,color,x,y,w,h,angle,alpha) {
    if (alpha<.01 || w<.4 || h<.4) return;
    const u=Math.cos(angle)*ratio, v=Math.sin(angle)*ratio;
    g.setTransform(u,v,-v,u,x*ratio,y*ratio);
    g.globalAlpha=alpha;
    const tile=tiles[type][color];
    g.drawImage(sprites,tile.x+1,tile.y+1,tile.d-2,tile.d-2,-w*.5,-h*.5,w,h);
  }
  function bloom(x,y,color,size,start){
    flourish(x,y,[matter[color]??BLOSSOM],size/3,start,2.3,{sparks:8,soft:.85});
  }

  // The swap launches one charm regardless of how many cells clear. It
  // follows the centre of a real match and springs inward at the board rim.
  // No extra timers or free-floating particles survive the next impact.
  function cheer(b,t){
    if(t<.07||t>.95)return;
    const u=(t-.07)/.88, up=1-(1-u)**3, hero=b.tier>=3;
    const scale=Math.min(1,u*5)+.18*Math.sin(Math.min(1,u*2.2)*Math.PI);
    const alpha=Math.min(1,u*8,(1-u)*3.1);
    const s=b.cell*(.6+Math.min(7,b.tier)*.05)*scale;
    const turn=b.spin*(.27*Math.sin(u*5.9)-.15);
    const x=b.x+up*b.dx,y=b.y+up*b.dy+s*.31*u*u;
    stamp(LIGHT,b.accent,x,y,s*1.66,s*1.66,0,.64*alpha);
    if(hero){
      const flap=.81+.27*Math.sin(u*14);
      stamp(FRIEND,FEATHERS,x,y+s*.16,s*1.63,s*1.52*flap,turn,alpha);
      if(b.tier>=5){
        const lift=s*(.49+.13*Math.sin(u*Math.PI));
        stamp(FRIEND,TIARA,x+Math.sin(turn)*lift,y-lift,s*.68,s*.68,turn+.24*b.spin,alpha);
      }
    }
    const face=hero?(u>.32&&u<.72?LAUGH:DREAM):b.face;
    stamp(FRIEND,face,x,y,s,s,turn,alpha);
    const wink=s*(.16+.21*Math.sin(u*Math.PI));
    stamp(GLINT,WHITE,x+s*.39,y-s*.25,wink,wink,turn-u,alpha);
    if(b.tier>=4)stamp(GLINT,GOLD,x-s*.48,y-s*.15,wink,wink,turn+u,alpha);
  }
  // A comet follows a curved path in local coordinates. Draw only a short
  // section behind the head, so no line stays across the next move.
  function comet(p,t,alpha) {
    const s=p.size, c=p.color, u=t*(1.55-.55*t);
    let x=p.x+p.dx*u, y=p.y+p.dy*u-4*p.fall*u*(1-u);
    const headX=x,headY=y;
    for(let k=0;k<5;k++) {
      const v=Math.max(0,u-(k+1)*.071);
      const tx=p.x+p.dx*v, ty=p.y+p.dy*v-4*p.fall*v*(1-v);
      const length=Math.hypot(x-tx,y-ty);
      stamp(EDGE,c,(tx+x)/2,(ty+y)/2,length+1,s*(1.5-k*.23),Math.atan2(y-ty,x-tx),alpha*(.8-k*.13));
      x=tx;y=ty;
      if(!v) break;
    }
    stamp(LIGHT,c,headX,headY,s*2,s*2,0,.65*alpha);
    luxStamp(FLARE,matter[c]??WHEAT,headX,headY,s*2.6,p.rot+t*p.spin,alpha);
  }
  // Two notes circle the swap axis, then split as the star opens.
  function chord(p,t) {
    const x=p.x,y=p.y,s=p.size,rainbow=p.life>300;
    const burst=Math.min(1,Math.max(0,(t-.15)*4));
    const alpha=Math.min(1,(1-t)*3.7);
    const turn=p.rot+t*3.9;
    const d=s*(.2+burst*(.81+.2*Math.sin(t*Math.PI)));
    const color=rainbow?4:GOLD;
    stamp(LIGHT,color,x,y,d*2.9,d*2.9,0,.79*alpha);
    stamp(SWIRL,rainbow?3:5,x,y,d*1.87,d*1.87,turn,.85*alpha);
    stamp(SWIRL,color,x,y,d*1.62,d*1.62,-turn+.53,.76*alpha);
    stamp(GLINT,WHITE,x,y,d*2.12,d*2.12,turn*.34,alpha*.89);
    stamp(STAR,GOLD,x,y,d,d,(1-burst)*1.65-.2+t*.34,alpha);
    const radius=s*(.52-.28*burst+.96*burst*t);
    const noteSize=s*(.63-.18*t);
    for(const sign of [-1,1]){
      const nx=x+sign*radius*Math.cos(turn),ny=y+sign*radius*Math.sin(turn);
      stamp(LIGHT,sign<0?4:3,nx,ny,noteSize*1.8,noteSize*1.8,0,.6*alpha);
      stamp(NOTE,sign<0?0:3,nx,ny,noteSize,noteSize,sign*.3+Math.sin(turn)*.25,alpha);
    }
  }
  // A tapered strip follows a quadratic arc in the ray's local normal.
  // All colors and soft edges come from the atlas, including on high-DPR screens.
  function ray(p,t) {
    const u=t*(1.24-.24*t),length=Math.hypot(p.dx,p.dy);
    const nx=-p.dy/length,ny=p.dx/length;
    const bow=4*p.fall*u*(1-u);
    const headX=p.x+p.dx*u+nx*bow,headY=p.y+p.dy*u+ny*bow;
    const alpha=p.type===COURIER?1:Math.min(1,(1-t)*5.5)*p.alpha;
    let x=headX,y=headY;
    for(let i=0;i<7;i++){
      const v=Math.max(0,u-(i+1)*.076),bend=4*p.fall*v*(1-v);
      const sx=p.x+p.dx*v+nx*bend,sy=p.y+p.dy*v+ny*bend;
      const w=Math.hypot(x-sx,y-sy)+1,h=p.size*(1-i*.106);
      const mx=(x+sx)/2,my=(y+sy)/2,rot=Math.atan2(y-sy,x-sx);
      stamp(EDGE,p.color,mx,my,w,h,rot,alpha*(.94-.1*i));
      stamp(EDGE,p.type===COURIER?GOLD:(p.color+1)%6,mx+nx*h*.19,my+ny*h*.19,w,h*.42,rot,alpha*(.85-.095*i));
      if(p.type===COURIER&&i%3===2)stamp(GLINT,WHITE,mx,my,h*.56,h*.56,rot+t*2,alpha);
      x=sx;y=sy;
      if(!v)break;
    }
    stamp(LIGHT,p.color,headX,headY,p.size*1.39,p.size*1.39,0,.8*alpha);
    if(p.type===COURIER){
      const d=p.size*(.65+.19*Math.sin(t*Math.PI));
      stamp(WINGS,p.bonus?7:p.color,headX,headY,d*(1.29+.54*Math.abs(Math.cos(11*t))),d*1.44,.26*Math.sin(7*t),1);
      stamp(GLINT,WHITE,headX,headY-d*.1,d*.4,d*.4,2*t,1);
    }else if(p.type===FLUTTER){
      const wing=.68+.42*Math.abs(Math.cos(10*t));
      stamp(WINGS,p.color,headX,headY,p.size*wing,p.size,p.rot+.37*Math.sin(t*7),alpha);
    }else stamp(GLINT,WHITE,headX,headY,p.size*.65,p.size*.83,p.rot+1.6*t,alpha);
  }
  function link({rect,from,to,color=GOLD,bonus=false,reduced=false}={}){
    if(!rect?.width||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<49))return;
    const box=prepare(reduced);
    if(!box)return;
    const s=rect.width/7,t=performance.now();
    const x=rect.left-box.left+(to%7+.5)*s,y=rect.top-box.top+(Math.floor(to/7)+.5)*s;
    const dx=(to%7-from%7)*s,dy=(Math.floor(to/7)-Math.floor(from/7))*s;
    const dist=Math.hypot(dx,dy),life=dist?212+Math.min(70,dist/s*14):0;
    const ink=Number.isInteger(color)&&palette[color]?color:GOLD;
    if(dist){
      // Bend upward on horizontal runs and toward the board on vertical ones.
      const side=Math.abs(dx)>=Math.abs(dy)?-Math.sign(dx):Math.sign(dy)*(from%7<3?-1:1);
      const p=couriers[nextCourier];
      nextCourier=(nextCourier+1)%couriers.length;
      Object.assign(p,{start:t,end:t+life,life,x:x-dx,y:y-dy,dx,dy,color:ink,
        size:s*(bonus?1.01:.84),fall:side*s*Math.min(1.44,.46+.17*dist/s),bonus});
    }
    const arrival=t+life,c=bonus?GOLD:ink;
    flourish(x,y,[matter[c]??WHEAT,BLOSSOM],s,arrival-20,bonus?2.6:1.9,{sparks:bonus?10:6});
    if(bonus)add(HEART,7,arrival,300,x,y,s*.8,0,-s*.42,0,-.23,.35);
  }
  function paint(now) {
    frame=0;
    if (document.hidden || motion.matches) { stop(); return; }
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,canvas.width,canvas.height);
    let active=shine(now);
    if(edge && now<edge.end) {
      const {x,y,w,h,d,start,end,color}=edge;
      const t=Math.max(0,(now-start)/(end-start)), strength=(1-t)*(1-t)*.5;
      stamp(EDGE,color,x+w/2,y,w*.9,d,0,strength);
      stamp(EDGE,color,x+w/2,y+h,w*.9,d,0,strength);
      stamp(EDGE,color,x,y+h/2,h*.9,d,Math.PI/2,strength);
      stamp(EDGE,color,x+w,y+h/2,h*.9,d,Math.PI/2,strength);
      for(const dx of [-1,1])for(const dy of [-1,1]){
        const cx=x+w*(.5+.485*dx),cy=y+h*(.5+.485*dy);
        stamp(LIGHT,color,cx,cy,d*1.7,d*1.7,0,strength);
        stamp(GLINT,WHITE,cx,cy,d*.95,d*.95,t*.7,strength);
      }
      active=true;
    }
    if(nova && now<nova.end){
      active=true;
    }
    for (let k=0;k<pool.length;k++) {
      const p=pool[k];
      if(p.end<=now) continue;
      active=true;
      if(now<p.start) continue;
      const t=(now-p.start)/p.life, remain=1-t, ease=1-remain*remain;
      const s=p.size, c=p.color, r=p.rot+p.spin*t;
      const x=p.x+p.dx*ease, y=p.y+p.dy*ease+p.fall*t*t;
      const alpha=p.alpha*Math.min(1,remain*1.9);
      if(p.type===CHORD) {
        chord(p,t);
      } else if(p.type===RAY || p.type===FLUTTER) {
        ray(p,t);
      } else if(p.type===COMET) {
        comet(p,t,p.alpha*Math.min(1,remain*3.2));
      } else if(p.type===PRISM) {
        const reach=Math.min(1,ease*1.47),d=Math.hypot(p.dx,p.dy)*reach;
        const hx=p.x+p.dx*reach,hy=p.y+p.dy*reach;
        const mx=(p.x+hx)/2,my=(p.y+hy)/2,shear=s*.14*remain;
        const nx=Math.sin(r)*shear,ny=-Math.cos(r)*shear;
        stamp(EDGE,7,mx+nx,my+ny,d,s*.65*remain,r,alpha);
        stamp(EDGE,3,mx-nx,my-ny,d,s*.65*remain,r,alpha);
        stamp(EDGE,GOLD,mx,my,d,s*.45*remain,r,alpha);
        stamp(GLINT,WHITE,hx,hy,s*.7,s*.7,r+.5*t,alpha);
      } else if(p.type===FUSE) {
        const lead=Math.min(1,t*1.78),w=s*(.25+lead);
        const hx=p.x+p.dx*lead,hy=p.y+p.dy*lead;
        stamp(BEAM,c,hx-.45*w*Math.cos(r),hy-.45*w*Math.sin(r),w,s*.65,r,alpha);
        stamp(STAR,GOLD,hx,hy,s*.47,s*.47,r+t,alpha);
      } else if(p.type===BEAM) {
        const length=Math.hypot(p.dx,p.dy), d=length*Math.min(1,ease*1.3);
        const trail=Math.min(s*3.7,d)*(1-t*t);
        const f=(d-.46*trail)/length;
        stamp(BEAM,c,p.x+p.dx*f,p.y+p.dy*f,trail,s*(.61+.34*remain),r,alpha);
        const head=d/length, hx=p.x+p.dx*head, hy=p.y+p.dy*head;
        stamp(LIGHT,c,hx,hy,s,s,0,.65*alpha);
        stamp(GLINT,WHITE,hx,hy,s*.58,s*.81,r+.5*t,alpha);
      } else if(p.type===SWIRL) {
        const d=s*(.22+.78*ease);
        stamp(SWIRL,c,x,y,d,d,r,alpha*remain);
      } else if(p.type===RING) {
        const d=s*(.21+.79*ease);
        stamp(RING,c,x,y,d,d,0,p.alpha*remain);
      } else if (p.type===LIGHT) {
        const d=s*(.58+.42*ease);
        stamp(LIGHT,c,x,y,d,d,0,p.alpha*remain*remain);
      } else if (p.type===DART) {
        const len=s*(.35+Math.sin(t*Math.PI)*.85);
        stamp(DART,c,x,y,len,s*.65*remain,r,alpha);
      } else {
        let d=s*(1-.63*t*t), h=d;
        if (p.type===STAR) {
          const vx=p.dx*remain, vy=p.dy*remain+p.fall*t;
          const speed=Math.hypot(vx,vy);
          if(speed>.1) {
            const l=Math.min(s*5, speed*.63);
            stamp(DART,c,x-vx*.46*l/speed,y-vy*.46*l/speed,l,d*1.28,Math.atan2(vy,vx),alpha*.94);
          }
          stamp(LIGHT,c,x,y,d*1.85,d*1.85,0,alpha*.73);
        } else if (p.type===GLINT) {
          d=h=s*(.26+.74*Math.sin(t*Math.PI));
        } else if(p.type===RIBBON || p.type===PETAL) h*=.2+.8*Math.abs(Math.cos(t*9+p.rot));
        stamp(p.type,c,x,y,d,h,r,alpha);
      }
    }
    if(nova&&now>=nova.start&&now<nova.end)cheer(nova,(now-nova.start)/(nova.end-nova.start));
    if(score&&now>=score.end)score=null;
    if(score){
      active=true;
      if(now>=score.start)playScore(score,now-score.start);
    }
    for(const p of couriers){
      if(p.end<=now)continue;
      active=true;
      if(now>=p.start)ray(p,(now-p.start)/p.life);
    }
    if(active) frame=requestAnimationFrame(paint);
  }

  function shake(strength,level) {
    if(!game.animate || !window.CSS?.supports('translate','1px 1px')) return;
    // A tiny elastic press on the tile layer leaves the touch grid fixed.
    const pieces=document.getElementById('pieces');
    recoil?.cancel();
    const pressure=.008+.0015*level;
    recoil=pieces?.animate?.([
      {scale:1},{scale:1-pressure,offset:.16},{scale:1+pressure*.78,offset:.41},
      {scale:1-pressure*.24,offset:.73},{scale:1}
    ],{duration:230,easing:'ease-out'});
    if(camera) camera.cancel();
    const sign=random()<.5?-1:1;
    camera=game.animate([[0,0],[-.8,.53],[1,-.67],[-.62,-.1],[.29,.43],[-.12,-.18],[0,0]]
      .map(([x,y])=>({translate:(x*strength*sign)+'px '+(y*strength)+'px'})),
      {duration:100+strength*19,easing:'ease-out'});
  }

  function blossom(x,y,c,s,t,level,count,soft) {
    const wide=soft?1:1.08+.052*level;
    add(LIGHT,c,t,210,x,y,s*1.6*wide,0,0,0,0,0,soft ? .3 : .5);
    if(!soft)add(RING,c,t,266+level*11,x,y,s*1.6*wide,0,0,0,0,0,.5); // no grid of circles when many go together
    if(!soft)add(GLINT,WHITE,t,200,x,y,s*.85,0,0,0,.2,.5);
    const angle=random()*TAU;
    for(let k=0;k<count;k++){
      const dir=angle+(k+random()*.58)*TAU/count;
      const range=(.86+random()*.9)*s*wide;
      const dx=Math.cos(dir)*range, dy=Math.sin(dir)*range;
      if(k%3===0) {
        add(DART,k%2?c:GOLD,t,205+random()*89,x,y,s*(.88+random()*.59),dx,dy,0,dir);
      } else {
        const type=k===5?HEART:k%2?GLINT:GEM;
        const ink=type===HEART?7:type===GLINT&&k%4===1?WHITE:c;
        add(type,ink,t+random()*32,324+random()*205,
          x,y,s*(type===HEART?.46:.23+random()*.19),dx,dy-s*.61,s*(.58+random()*.69),
          type===HEART?-.3:dir,type===HEART?.65:random()*6-3);
      }
    }
  }
  function shower(x,y,s,t,amount,festive) {
    const phase=random()*TAU;
    for(let j=0;j<amount;j++) {
      const dir=phase+(j+random()*.65)*TAU/amount;
      const type=j%4===0?STAR:j%3===0?GLINT:j%2===0?PETAL:RIBBON;
      const color=type===STAR?GOLD:Math.floor(random()*palette.length);
      const speed=s*(.52+random()*.72);
      add(type,color,t+random()*95,(festive?770:420)+random()*320,x,y,
        s*(type===STAR ? .15 : .079)*(1+random()*.42),Math.cos(dir)*speed,Math.sin(dir)*speed-s*.47,
        s*(type===STAR ? .5 : 1.15),dir,random()*7-3);
    }
  }

  function specials(fired,made,cells,left,top,s,t,box) {
    const cx=i=>left+(i%7+.5)*s, cy=i=>top+(Math.floor(i/7)+.5)*s;
    // A newly formed power gathers light inward. Firing releases it outward.
    for(const i of made.slice(0,4)) {
      const x=cx(i),y=cy(i);
      flourish(x,y,[matter[cells[0].c]??WHEAT],s,t+130,2.5,{sparks:8});
      for(let j=0;j<4;j++) {
        const angle=j*TAU/4+.46,dx=Math.cos(angle)*s,dy=Math.sin(angle)*s;
        add(DART,GOLD,t+16,150,x+dx,y+dy,s*.74,-dx,-dy,0,angle+Math.PI);
      }
      add(SWIRL,GOLD,t+96,342,x,y,s*1.97,0,0,0,.7,2.1);
      add(GLINT,WHITE,t+102,246,x,y,s,0,0,0,.2,-.58);
    }
    // Limit simultaneous trails when a chain triggers several powers.
    const axes=new Set();
    let flights=0;
    for(const {i,p,targets=[]} of fired.slice(0,6)) {
      const x=cx(i), y=cy(i);
      if(p==='butterfly'){
        for(const j of targets){
          if(flights>=6)break;
          if(!Number.isInteger(j)||j===i||j<0||j>=49)continue;
          const dx=cx(j)-x,dy=cy(j)-y;
          const arc=Math.min(s*1.15,Math.hypot(dx,dy)*.32)*(flights%2?1:-1);
          const color=flights%2?4:7,life=167+Math.min(94,Math.hypot(dx,dy)/s*17);
          const start=t+flights*12;
          add(FLUTTER,color,start,life,x,y,s*.94,dx,dy,arc,dx>0?.42:-.42);
          add(SWIRL,color,start+life*.75,215,cx(j),cy(j),s*1.84,0,0,0,0,1.54);
          add(HEART,7,start+life*.83,365,cx(j),cy(j),s*.59,0,-s*.89,s*.22,.23,-.5);
          flights++;
        }
      }else if(p==='rainbow'){
        // Tie the origin to a sample of the disappearing colored pieces.
        const stride=Math.max(1,Math.ceil(cells.length/7));
        for(let k=0;k<cells.length;k+=stride){
          const cell=cells[k],dx=cell.x-box.left-x,dy=cell.y-box.top-y;
          if(Math.abs(dx)+Math.abs(dy)<.5*s)continue;
          add(COMET,(k/stride)%6,t+(k/stride)*8,246,x,y,s*.34,dx,dy,s*.46,0,2.1);
        }
        add(SWIRL,4,t+58,332,x,y,s*3.1,0,0,0,1.1,-1.7);
      }else if(p==='bomb'){
        add(SWIRL,5,t,312,x,y,s*4.12,0,0,0,.3,-1.96);
        add(SWIRL,GOLD,t+50,300,x,y,s*3.6,0,0,0,-.4,2.25);
        for(let k=0;k<8;k++){
          const angle=k*TAU/8;
          add(DART,k%2?5:GOLD,t+20,215,x,y,s*1.18,Math.cos(angle)*s*1.9,Math.sin(angle)*s*1.9,0,angle);
        }
      }
    }
  }
  function duet({rect,a,b,marks=[],rainbow=false,reduced=false}) {
    const cell=i=>Number.isInteger(i)&&i>=0&&i<49;
    if(!rect?.width||!cell(a)||!cell(b))return;
    const box=prepare(reduced);
    if(!box)return;
    const now=performance.now(),life=rainbow?450:250,s=rect.width/7;
    const cx=i=>rect.left-box.left+(i%7+.5)*s,cy=i=>rect.top-box.top+(Math.floor(i/7)+.5)*s;
    const x=(cx(a)+cx(b))/2,y=(cy(a)+cy(b))/2;
    const axis=Math.atan2(cy(b)-cy(a),cx(b)-cx(a));
    const colors=[0,5,GOLD,2,3,4];
    const targets=[...new Set(marks)].filter(cell);
    const dense=targets.length>16;
    // For a full board, send one ray to the furthest tile in each angular
    // sector. All 49 still light up in order of distance from the duet.
    const rays=new Map();
    for(const i of targets){
      const dx=cx(i)-x,dy=cy(i)-y,dist=Math.hypot(dx,dy)/s;
      const angle=Math.atan2(dy,dx);
      const sector=Math.floor(12*((angle+TAU)%TAU)/TAU);
      const color=rainbow?colors[sector%6]:GOLD;
      const arrive=now+life*(.48+.34*Math.min(1,dist/6));
      const key=dense?sector:i;
      if(dist>.73&&(!rays.has(key)||rays.get(key).dist<dist)){
        rays.set(key,{dx,dy,dist,color,arrive,angle});
      }
      const flash=arrive-life*.07,remaining=now+life-flash;
      add(LIGHT,color,flash,Math.min(remaining,life*.27),cx(i),cy(i),s*(dense ? .94 : 1.43),0,0,0,0,0,dense ? .47 : .77);
      add(GLINT,color,flash,Math.min(remaining,life*.29),cx(i),cy(i),s*(dense ? .62 : .91),0,0,0,-.39,.79);
    }
    const start=now+life*.22;
    for(const {dx,dy,dist,color,arrive,angle} of rays.values()){
      const bend=Math.min(.89,dist*.26)*s;
      add(RAY,color,start,arrive-start,x,y,s*(dense ? .57 : .77),dx,dy,bend,angle,0,dense ? .74 : .94);
    }
    // The shorter non-rainbow chord also reads when no other cells transform.
    for(let j=0;j<8;j++){
      const angle=axis+(j+.5)*TAU/8;
      const radius=s*(j%2?1.04:1.56);
      const color=rainbow?colors[j%6]:j%2?GOLD:5;
      add(DART,color,start,life*.62,x,y,s*.89,radius*Math.cos(angle),radius*Math.sin(angle),0,angle);
    }
    add(CHORD,GOLD,now,life,x,y,s,0,0,0,axis);
    // The two musical notes burst away from the axis of the swap.
    for(const dir of [-1,1]){
      const d=s*(rainbow?1.55:1.12)*dir;
      const dx=-Math.sin(axis)*d,dy=Math.cos(axis)*d,ink=dir<0?7:3;
      add(RAY,ink,start,life*(dir<0 ? .36 : .58),x,y,s*.76,dx,dy,s*.48,axis);
      bloom(x+dx,y+dy,ink,
        s*(rainbow?3.15:2.42),now+life*(dir<0?.54:.76),axis+dir*.15);
    }
  }

  // Up to three beats arrive around the 280ms board impact. Nothing
  // waits for the effect to finish and no drawing timer outlives the RAF.
  function salvo({rect,marks,size=rect?.width/7,finale=false,reduced=false}={}){
    if(!rect?.width||!Number.isFinite(size)||size<=0||!Array.isArray(marks)||
       marks.length<(finale?1:3)||marks.length>3||!marks.every(i=>Number.isInteger(i)&&i>=0&&i<49))return;
    const box=prepare(reduced);
    if(!box)return;
    const now=performance.now(),s=size,l=rect.left-box.left,top=rect.top-box.top;
    const colors=finale?[4,7,GOLD]:[7,3,GOLD];
    marks.forEach((i,j)=>{
      const x=l+(i%7+.5)*s,y=top+(Math.floor(i/7)+.5)*s;
      const ox=l+(j+2.5)*s,oy=top+6.87*s;
      const start=now+j*44,life=220+j*16,c=colors[j];
      add(COMET,c,start,life,ox,oy,s*.55,x-ox,y-oy,s*(.55+j*.14),-.3,3.8);
      add(SWIRL,c,start,life,x,y,s*1.55,0,0,0,.25,2.74);
      bloom(x,y,c,s*(finale?2.6:3.3),start+life,j*.25);
    });
  }

  // Keep a single score above the match particles. Even a full-board hit at
  // 280 ms can't evict the motif before the three beats resolve.
  const heartPath=Array.from({length:20},(_,j)=>{
    const a=j*TAU/20;
    return {x:Math.sin(a)**3,y:-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16,
      size:j%2?.22:.34,type:j%2?GLINT:HEART,color:j%2?GOLD:7};
  });
  function concert({rect,marks,focus,kind,extra=[],reduced=false}={}){
    const valid=i=>Number.isInteger(i)&&i>=0&&i<49;
    if(!['line','cross','wing'].includes(kind)||!valid(focus)||!Array.isArray(marks)||
       marks.length!==3||![...marks].every(valid)||new Set(marks).size!==3||
       !Array.isArray(extra)||extra.length>49||
       !(rect?.width>0)||![rect.width,rect.left,rect.top].every(Number.isFinite))return;
    const box=prepare(reduced);
    if(!box)return;
    const start=performance.now(),s=rect.width/7,col=focus%7,row=Math.floor(focus/7);
    const x=rect.left-box.left+(col+.5)*s,y=rect.top-box.top+(row+.5)*s;
    const arms=[],wing=kind==='wing',line=kind==='line',color=wing?7:line?3:4;
    score={start,end:start+730,x,y,s,arms,wing,line,color};
    if(wing){
      // Each illuminated corner sends its own butterfly to the missing one.
      marks.forEach((i,j)=>{
        const dx=(col-i%7)*s,dy=(row-Math.floor(i/7))*s;
        const d=Math.hypot(dx,dy);
        if(!d)return;
        const bend=(j===1?-1:1)*Math.min(d*.31,s*1.1);
        add(FLUTTER,[7,4,3][j],start+21*j,264-21*j,x-dx,y-dy,s*1.05,dx,dy,bend,dx<0?-.33:.33);
      });
    }else{
      // End the two or four runs at the board rim, even for an off-centre X.
      const vertical=marks[0]%7===marks[1]%7;
      const dirs=line?(vertical?[[0,-1],[0,1]]:[[-1,0],[1,0]]):[[-1,-1],[1,1],[1,-1],[-1,1]];
      for(const [vx,vy] of dirs){
        const steps=Math.min(!vx?7:vx<0?col:6-col,!vy?7:vy<0?row:6-row)+.41;
        const angle=Math.atan2(vy,vx),dx=vx*steps*s,dy=vy*steps*s;
        const c=line?3:vx*vy>0?4:GOLD;
        arms.push({dx,dy,angle,c,length:Math.hypot(dx,dy)});
      }
    }
    for(const i of extra){
      if(!valid(i))continue;
      const px=x+(i%7-col)*s,py=y+(Math.floor(i/7)-row)*s;
      add(SWIRL,color,start+94,244,px,py,s*1.2,0,0,0,0,2.4);
      add(GLINT,WHITE,start+143,186,px,py,s*.87,0,0,0,.4,.76);
    }
  }
  function playScore({x,y,s,arms,wing,line,color},ms){
    const u=Math.min(1,ms/235),fade=Math.max(0,Math.min(1,(465-ms)/178));
    const after=Math.max(0,(ms-240)/490);
    const d=s*(.32+.85*Math.sin(u*Math.PI*.63));
    if(wing){
      // A pair of wings snaps open, revealing a ruby and a heart of sparks.
      const open=Math.min(1,Math.max(0,(ms-145)/95));
      const w=d*(.98+.84*Math.abs(Math.cos(ms*.019)))*open;
      stamp(LIGHT,7,x,y,d*2.7,d*2.7,0,.73*fade);
      stamp(WINGS,4,x,y,w,d*1.5,0,fade);
      stamp(HEART,0,x,y,d*open,d*open,0,fade);
      if(after){
        const r=s*(.51+.95*(1-(1-after)**4)),alpha=Math.sin(Math.PI*Math.sqrt(after));
        for(const p of heartPath){
          const diam=s*p.size*(1-.42*after);
          stamp(p.type,p.color,x+r*p.x,y+r*p.y,diam,diam,0,alpha);
        }
      }
      return;
    }
    const reach=Math.min(1,Math.max(0,(ms-57)/(line?236:278)));
    for(const {dx,dy,angle,c,length} of arms){
      const hx=x+dx*reach,hy=y+dy*reach;
      if(reach&&fade){
        const run=length*reach;
        stamp(EDGE,c,(x+hx)/2,(y+hy)/2,run,s*.68,angle,.79*fade);
        if(line){
          // A flickering filament runs between two bevelled arrow tips.
          const n=Math.ceil(run/(s*.41)),amplitude=s*(.075+.062*Math.sin(ms*.074));
          let px=x,py=y;
          for(let k=1;k<=n;k++){
            const arc=k===n?0:(k%2?1:-1)*amplitude;
            const qx=x+dx*reach*k/n-arc*dy/length,qy=y+dy*reach*k/n+arc*dx/length;
            stamp(EDGE,GOLD,(px+qx)/2,(py+qy)/2,Math.hypot(qx-px,qy-py)+1,s*.2,Math.atan2(qy-py,qx-px),fade);
            px=qx;py=qy;
          }
          for(const side of [-1,1]){
            const a=angle+side*.69;
            stamp(BEAM,3,hx-.28*s*Math.cos(a),hy-.28*s*Math.sin(a),s*.81,s*.58,a,fade);
          }
        }else{
          const trail=Math.min(s*2.1,run);
          stamp(BEAM,c,hx-dx*.46*trail/length,hy-dy*.46*trail/length,trail,s*.96,angle,fade);
        }
        stamp(LIGHT,c,hx,hy,s*1.22,s*1.22,0,.81*fade);
        stamp(line?GLINT:STAR,line?WHITE:c,hx,hy,s*.82,s*.82,angle+3*reach,fade);
      }
      if(reach===1){
        const r=s*(.42+1.61*after);
        stamp(CONSTELLATION,c,hx,hy,r,r,angle+after,.92*(1-after));
      }
    }
    stamp(LIGHT,color,x,y,d*2,d*2,0,.89*fade);
    stamp(SWIRL,color,x,y,d*1.75,d*1.75,ms*.012,.96*fade);
    stamp(line?NOTE:STAR,line?3:GOLD,x,y,d,d,line?.31*Math.sin(ms*.018):ms*.009,fade);
  }

  // Trace the actual squares, so a row lights from the swap, L shapes
  // turn corners, and two separate matches never get a connecting beam.
  function ignition(cells,origin,rockets){
    const fuse=rockets.length>0;
    const grid=new Map(cells.map(p=>[p.i,p]));
    const pending=new Set(fuse?rockets:grid.keys());
    const groups=[],links=[],delays=new Map();
    const seeds=fuse?rockets:[origin,...pending];
    for(const start of seeds){
      if(!pending.delete(start)||!grid.has(start))continue;
      const root=grid.get(start),group=[root],edges=[];
      const depth=new Map([[start,0]]);
      let sumX=0,sumY=0,max=0;
      for(const parent of group){
        sumX+=parent.x;sumY+=parent.y;
        const i=parent.i;
        for(const j of [i-7,i%7?i-1:-1,i%7===6?-1:i+1,i+7]){
          if(!pending.has(j))continue;
          const next=grid.get(j);
          if(!next||(!fuse&&next.c!==root.c))continue;
          pending.delete(j);
          max=depth.get(i)+1;
          depth.set(j,max);
          group.push(next);
          edges.push([parent,next]);
        }
      }
      if(!fuse&&group.length<3)continue;
      const offset=Math.min(groups.length*23,46);
      const beat=Math.min(fuse?47:42,((fuse?147:104)-offset)/Math.max(1,max));
      let nearest=Infinity,centre=root;
      for(const cell of group){
        const d=(cell.x-sumX/group.length)**2+(cell.y-sumY/group.length)**2;
        if(d<nearest){nearest=d;centre=cell}
        delays.set(cell.i,offset+beat*depth.get(cell.i));
      }
      groups.push(centre);
      for(const [a,b] of edges)if(links.length<18)links.push({a,b,beat});
    }
    return {groups,links,delays};
  }
  function hit({cells,size:s,power=false,combo=1,rect,reduced=false,fired=[],made=[],rockets=[],origin=-1,quiet=false,shows=[]}) {
    if(!cells?.length || !(s>0)) return;
    const box=prepare(reduced);
    if(!box) return;
    const t=performance.now(),n=cells.length;
    // Combo sets the size independent of the number of matched tiles. Even a
    // small follow-up after a large special gets the next tier's larger wave.
    const tier=Math.min(10,Math.max(1,combo));
    const swell=1+Math.min(7,tier-1)*.15;
    const level=Math.min(10,tier+(power?1:0)+Math.min(3,Math.floor(n/5)));
    // Keep the crisp core on every square, trading fragments for broad
    // strokes on large clears. Emission peaks below the fixed pool size.
    const path=n>=3&&(rockets.length||!fired.length)&&Number.isInteger(cells[0].i)
      ? ignition(cells,origin,rockets):null;
    // The pieces themselves tell the story; a few bits each are enough, and
    // fewer still when a power has drawn its own line across the board.
    const count=Math.min(3,Math.max(0,Math.floor((112-(path?.links.length||0))/n)-3));
    let x=0,y=0;
    for(let i=0;i<n;i++) {
      const cell=cells[i],cx=cell.x-box.left,cy=cell.y-box.top;
      x+=cx; y+=cy;
      const delay=cell.wait??path?.delays.get(cell.i)??Math.min(i*16,68);
      // Each piece has just filled with light; now it bursts.
      const row=matter[cell.c]??WHEAT;
      if(cell.joins)shed(GLOW,row,t+30,170,cx,cy,s*1.3,cell.joins[0],cell.joins[1],0,0,0,.8);
      else if(cell.pull)shed(FLARE,row,t+delay+20,230,cx,cy,s*.8,cell.pull[0],cell.pull[1],0,0,1);
      else shatter(cx,cy,row,s,t+delay+(cell.lag??75),n>24?{bits:3,tw:1,rich:false,push:cell.push,power:.86}:n>10?{bits:4,tw:1,rich:i%2===0,push:cell.push,power:.92*Math.min(1.45,swell)}:{bits:n>6?5:7,tw:n>6?2:3,push:cell.push,power:Math.min(1.75,swell)});
    }
    for(const o of shows)flourish(o.x-box.left,o.y-box.top,(o.colors||[1]).map(c=>matter[c]??WHEAT),s,t+o.at,Math.min(10,o.size*1.22*(.9+swell*.1+(swell-1)*.5)),{sparks:o.sparks,soft:o.soft});
    if(quiet){
      const wings=fired.filter(f=>f.p==='butterfly');
      if(rect&&(wings.length||made.length))specials(wings,made,cells,rect.left-box.left,rect.top-box.top,s,t,box);
      shake(Math.min(5,1.8+tier*.55),1+tier);
      return;
    }
    x/=n; y/=n;
    const focus=path?.groups[0];
    const color=tier>=7?4:tier>=5?0:tier>=3?GOLD:tier===2?3:(focus||cells[0]).c;
    const accent=color===GOLD?7:color===4?3:GOLD;
    // A power draws its own line of fire; the big flower is for plain matches.
    if(n>=3){
      // Centre the burst on a real matched tile, including disconnected
      // groups on opposite sides of the board.
      let centre=focus;
      if(!centre){
        let nearest=Infinity;
        for(const cell of cells){
          const d=(cell.x-box.left-x)**2+(cell.y-box.top-y)**2;
          if(d<nearest){nearest=d;centre=cell}
        }
      }
      x=centre.x-box.left;y=centre.y-box.top;
      const reach=s*(1.64+tier*.21);
      const size=s*(2.3+Math.min(5,tier)*.2);
      const start=t+(focus?Math.min(64,path.delays.get(focus.i)):0);
      const ink=centre.c,spin=tier%2?1:-1;
      const face=ink===0?BERRY:ink===3||ink===6?DROP:ink===7||ink===2?FLOWER:SUN;
      const garland=tier>=4?1:0;
      const col=(x-(rect?rect.left-box.left:0))/s,row=(y-(rect?rect.top-box.top:0))/s;
      const dx=s*(col<1.5?.89:col>5.5?-.89:.27*spin);
      const dy=s*(row<1.8?1:-1)*(.94+Math.min(7,tier)*.095);
      flourish(x,y,[matter[ink]??WHEAT,matter[ink]??WHEAT,matter[tier>2?color:ink]??BLOSSOM],s,start+60,Math.min(8.2,2.7+tier*.8),{sparks:Math.min(22,7+tier*3),soft:.82});
      // From the third link on, rings of light run out over the board; no more than two, to stay light.
      for(let k=0;k<Math.min(2,tier-2);k++)shed(HALO,k%2?matter[color]??BLOSSOM:matter[ink]??WHEAT,start+110+k*75,520,x,y,s*Math.min(8.8,4.6+tier*.6+k*.9),0,0,0,random()*TAU,k%2?-.6:.6,.95-k*.1);
      nova={x,y,c:color,accent,size,tier,spin,start,end:start+445+12*tier,
        face,garland,cell:s,dx,dy};
      if(path){
        for(const target of path.groups.slice(1,2)){
          bloom(target.x-box.left,target.y-box.top,target.c,s*(1.9+.08*tier),
            t+path.delays.get(target.i),.29*tier);
        }
      }
      if(n<=5&&!fired.length){
        let fans=0;
        for(const cell of cells){
          if(cell===centre)continue;
          const ink=tier===1?cell.c:fans%2?accent:color;
          const delay=path?.delays.get(cell.i)??21+fans*26;
          bloom(cell.x-box.left,cell.y-box.top,ink,s*(1.6+.08*tier),t+delay,.36*combo);
          if(++fans===1)break;
        }
      }
      // Stars split into two arcs, then a second pair joins from chain two.
      for(const dir of [-1,1]){
        const dx=dir*reach,dy=dir===1?-.41*s:.19*s;
        add(COMET,dir===1?accent:color,start+26,419,x,y,s*.58,dx,dy,reach*(dir===1?.96:.78),dir*.6,dir*3.1);
        if(tier>=5)add(COMET,dir===1?7:3,start+54,398,x,y,s*.51,dx*.83,-dy,-reach*.69,dir*.8,dir*3.1);
        add(GLINT,WHITE,start+189,255,x+dx*.82,y+dy*.6-reach*.72,s*.62,0,0,0,0,.79);
      }
      shower(x,y,reach*1.08,start+37,4+Math.min(4,tier),false);
    }
    if(rect){
      const l=rect.left-box.left,top=rect.top-box.top,w=rect.width,h=rect.height;
      if(fired.length||made.length)specials(fired,made,cells,l,top,s,t,box);
      // Stagger just the first two ignitions. For a natural chain without
      // a power, follow the actual clearing pieces rather than the centre.
      const peaks=Math.min(2,fired.length);
      for(let j=0;j<peaks;j++){
        const source=fired[j],cell=cells[Math.floor(n/2)];
        const px=source?l+(source.i%7+.5)*s:cell.x-box.left;
        const py=source?top+(Math.floor(source.i/7)+.5)*s:cell.y-box.top;
        const color=source?({row:5,col:3,rainbow:4,bomb:0,butterfly:7,prism:3}[source.p]??7):cell.c;
        bloom(px,py,color,s*(1.9+.08*level),t+18+j*78,.34*combo+j*.22);
      }
      if(tier>=3){
        edge={x:l,y:top,w,h,d:s*(.39+.065*tier),color,start:t,end:t+297+tier*21};
        for(let i=0;i<4;i++){
          const f=(i+random())/4;
          const cx=l+w*(i%2?f:i%4===0?0:1),cy=top+h*(i%2?(i%4===1?0:1):f);
          add(GLINT,GOLD,t+random()*120,350,cx,cy,s*.42,0,-s*.4,0,0,.57);
        }
      }
      if(tier>=4){
        // Climb the outer rails, keeping the center clear for queued moves.
        for(const dir of [-1,1]){
          const xx=l+(dir>0?w:0),yy=top+h*.95;
          const rise=h*Math.min(.91,.46+(tier-3)*.15);
          const ink=dir>0?accent:color;
          add(COMET,ink,t+12,291,xx,yy,s*.67,0,-rise,0,dir*.3,dir*3);
          for(let j=0;j<4;j++)add(GLINT,j%2?WHITE:ink,t+31+j*41,270,xx,yy-rise*(j+1)*.23,s*.53,-dir*.23*s,-s*.32,0,.35,.47);
          bloom(xx-dir*s*.38,yy-rise,ink,s*(1.96+.28*tier),t+204,.18*dir);
          if(tier>=7){
            // Split each rising comet into an inward falling star. Its
            // lingering glints and petals stay near the top, off the action.
            const dx=-dir*s*Math.min(2.58,1.21+.17*tier),dy=.33*s;
            const at=t+207+(dir<0?0:38),height=Math.min(s*(.71+.06*tier),yy-rise-top+.07*s);
            add(COMET,ink,at,294,xx,yy-rise,s*.56,dx,dy,height,-dir*.38,dir*2);
            for(let j=1;j<=3;j++){
              const u=.24*j;
              add(PETAL,j===2?7:GOLD,at+52*j,338,xx+dx*u,yy-rise+dy*u-4*height*u*(1-u),
                s*.35,-dir*.19*s,s*.19,s*.86,dir*.72,-dir*2.8);
            }
            add(GLINT,WHITE,at+216,188,xx+dx,yy-rise+dy,s*.89,0,0,0,.1,.46);
            shower(xx,yy-rise,s*(1.1+.11*tier),t+227,tier,false);
          }
          if(tier>=8)bloom(xx-dir*s*.87,yy,dir>0?3:7,s*(1.31+.34*tier),t+87,.36*dir);
          if(tier>=9)bloom(xx-dir*s*2.58,top+s*.49,dir>0?GOLD:3,s*(1.3+.25*tier),t+405,.22*dir);
        }
      }
    }
    if(path){
      for(const {a,b,beat} of path.links){
        const dx=b.x-a.x,dy=b.y-a.y;
        add(FUSE,rockets.length?5:a.c,t+path.delays.get(a.i),Math.max(60,beat*1.78),
          a.x-box.left,a.y-box.top,s,dx,dy,0,Math.atan2(dy,dx));
      }
    }
    shake(Math.min(6.2,s*(.028+.010*level)),level);
  }
  function celebrate(x,y,size) {
    const box=prepare(false);
    if(!box) return;
    const s=Math.max(52,Math.min(size,box.width*.32,box.height*.24,190));
    const now=performance.now();
    for(let j=0;j<3;j++) {
      const cx=x-box.left+(j===0?0:j===1?-.65:.65)*s;
      const cy=y-box.top-(j===0 ? .08 : .63)*s, t=now+j*150;
      const radius=s*(j===0?1.12:.75);
      add(LIGHT,GOLD,t,470,cx,cy,radius*1.9,0,0,0,0,0,.72);
      add(RING,j===0?GOLD:WHITE,t,500,cx,cy,radius*1.65,0,0,0,0,0,.57);
      shower(cx,cy,radius,t,j===0?44:28,true);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('resize',stop);
  motion.addEventListener?.('change',()=>{if(motion.matches) stop();});
  globalThis.Juice=Object.freeze({duet,hit,charge,salvo,concert,celebrate,link});
})();
