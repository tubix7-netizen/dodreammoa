// Chapter landscapes grow out of the town's outer margins. Shared earth tones
// tie their edges to the village grass. The central shapes are chapter-specific.
globalThis.JourneyLand=(()=>{
 'use strict';
 const tau=Math.PI*2;
 const greens=['#f2f68b','#9fd443','#58aa43','#287553'];
 const roses=['#fff0f2','#ff98c6','#d761a5','#91438f'];
 const autumn=['#fff5a0','#ffb742','#ee6f26','#b2392a'];
 const gold=['#fff4a9','#ffd457','#eca327','#a85a2b'];
 const ice=['#fffff7','#9feeff','#4fc7eb','#3670a9'];
 const reds=['#ffe6b4','#ff674c','#ef3045','#a81741'];
 const lilac=['#ece7ff','#bbafe3','#857abd','#4f5286'];

 function draw(c,theme,x,y,width,seed=0,night=false){
   if(!(width>0))return;
   let s=(Math.imul(seed|0,0x9e3779b1)^0x7b12a939)>>>0;
   const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
   const vary=r=>(rand()*2-1)*r;
   c.save();c.translate(x,y);c.scale(width/100,width/100);
   c.lineJoin=c.lineCap='round';
   function fill(col){c.fillStyle=col;c.fill()}
   function oval(x,y,w,h,col,a=0){
     c.beginPath();c.ellipse(x,y,w,h,a,0,tau);fill(col)
   }
   function poly(col,...pts){
     c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.closePath();fill(col)
   }
   function stroke(col,w,...pts){
     c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.lineWidth=w;c.strokeStyle=col;c.stroke()
   }
   function fade(x,y,a,b,...colors){
     const g=c.createLinearGradient(x,y,a,b);
     colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));return g
   }
   function air(x,y,w,h,col){
     c.save();c.translate(x,y);c.scale(w,h);
     const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,col);g.addColorStop(.69,col.slice(0,7)+'46');g.addColorStop(1,col.slice(0,7)+'00');
     oval(0,0,1,1,g);c.restore()
   }
   function jewel(x,y,w,h,p){
     c.save();c.translate(x,y);c.scale(w,h);
     const g=c.createRadialGradient(-.36,-.6,.05,-.13,-.29,1.45);
     g.addColorStop(0,p[0]);g.addColorStop(.32,p[1]);g.addColorStop(.74,p[2]);g.addColorStop(1,p[3]);
     oval(0,0,1,1,g);c.restore()
   }
   // Soft-edged contour with two stable undulations, repeated for nested
   // blades of turf, harvest ledges and the concentric waterlines.
   const phase=rand()*tau;
   function contour(x,y,rx,ry,col,k=1){
     c.beginPath();
     for(let j=0;j<56;j++){
       const t=j*tau/56,r=1+k*(.075*Math.sin(t*3+phase)+.045*Math.cos(t*5-phase));
       c.lineTo(x+Math.cos(t)*rx*r,y+Math.sin(t)*ry*r)
     }
     c.closePath();fill(col)
   }
   function mound(x,y,w,h,p){
     contour(x,y+2,w,h,fade(x,y,x,y+h+2,'#6c503e','#946033','#9c683a'));
     contour(x,y+.8,w,h,fade(x-w,y-h,x+w,y+h,p[1],p[3]));
     contour(x,y,w,h,fade(x-w*.46,y-h,x+w*.45,y+h,p[0],p[1],p[2]));
   }
   function bush(x,y,r,p){
     oval(x,y,r*1.11,r*.35,'#37271b4a');
     jewel(x,y-.58*r,r,.73*r,p);
     jewel(x+.46*r,y-.48*r,.49*r,.51*r,p);
     jewel(x-.23*r,y-.93*r,.65*r,.61*r,p);
     for(let j=0;j<4;j++)oval(x+vary(r*.64),y-r*(.7+vary(.4)),r*.137,r*.08,p[0]+'b0',vary(.7))
   }
   function flower(x,y,r,col){
     oval(x,y+.33*r,r,.77*r,'#4828414d');
     for(let j=0;j<5;j++){
       const a=j*tau/5;
       oval(x+.58*r*Math.cos(a),y+.53*r*Math.sin(a),r*.48,r*.43,col,a)
     }
     oval(x,y,r*.39,r*.36,'#df802b');oval(x-.08*r,y-.12*r,r*.29,r*.24,'#fff188')
   }
   function pebbles(x,y,r,p){
     const w=r*(.65+rand()*.47),h=w*(.53+rand()*.4);
     oval(x,y,w*1.16,h*.32,'#43283949');
     poly(fade(x-w,y-h,x+w,y,p[1],p[2],p[3]),x-w,y-h*.15,x-w*.76,y-h*.8,x-w*.1,y-h*1.2,
       x+.71*w,y-.89*h,x+w,y-h*.37,x+w*.5,y,x-w*.37,y+h*.08);
     poly(p[0],x-w*.76,y-h*.8,x-w*.1,y-h*1.2,x+w*.71,y-.89*h,x+.27*w,y-.67*h,x-w*.47,y-h*.56)
   }
   function shine(x,y,r){
     if(night)air(x,y,r*2.9,r*2.1,'#fff48288');
     poly('#fffce5',x-r,y,x-r*.16,y-r*.15,x,y-r*1.4,x+r*.18,y-r*.15,x+r,y,x+r*.18,y+r*.17,x,y+r*1.4,x-r*.16,y+r*.15)
   }
   const stone=['#fff8de','#dfc899','#bf9372','#936154'];
   const mirror=rand()<.5?-1:1;
   c.scale(mirror,1);
   air(0,-10,49,10,'#574d2d91');
   function meadow(){
     mound(3,-20,34,12,greens);mound(-5,-15,38,10,greens);
     for(let j=0;j<3;j++)bush(10+j*9,-26+vary(2),6+rand()*4,greens);
     // The missing corner of an old arch is rounded by ivy.
     const h=3+Math.floor(rand()*2);
     function brick(x,y,w,t){
       const base=fade(x-w,y-t,x+w,y,'#ffeebe','#e6c78f','#ab7f53');
       c.beginPath();c.roundRect(x-w,y-t,w*2,t,1.4);fill(base);
       oval(x,y-t+.3,w*.96,1.35,'#fff0c7');
       stroke('#9574525c',.72,x-w*.81,y-.63,x+w*.78,y-.63);
       oval(x+vary(w*.57),y-t*.52,.71,.53,'#be956f83')
     }
     for(let i=0;i<h;i++)brick(-14+vary(.55),-18-i*6.7,6+rand(),6.5);
     brick(-14,-18-h*6.7,8.25,5.4);
     brick(-4,-19-h*6.7,4,4.4);
     for(let i=0;i<2;i++)brick(3+vary(.55),-18-i*6.8,5.8,6.6);
     brick(3,-31.5,7.35,4.8);
     bush(-14,-21-h*6.7,6.2,greens);
     for(let i=0;i<8;i++)jewel(-19+Math.sin(i*.86)*2,-18-h*6.7+2.36*i,2.35,2.36,greens);
     for(const k of [-28,-17,7,30])bush(k,-12+vary(3),4.2+rand()*4,greens);
     for(let i=0;i<5;i++)pebbles(-8+i*6,-11+vary(3),4,stone);
     for(let i=0;i<18;i++){
       const X=vary(35),Y=-12-Math.abs(Math.sin(X*.12))*rand()*8+vary(3);
       flower(X,Y,1.14+rand()*1.1,['#fffde8','#ff99aa','#ffce36'][i%3])
     }
   }
   function crags(){
     mound(0,-15,39,9,['#dbedc1','#97cc86','#669a6f','#40647e']);
     function spire(x,y,w,h){
       const end=x+vary(w*.33),t=y-h;
       oval(x,y,w*1.2,3.8,'#2f245e56');
       poly(fade(x-w,t,x+w,y,lilac[1],lilac[2],lilac[3]),x-w,y-1,x-w*.7,t+h*.26,
         end-w*.32,t,end+w*.46,t+.85,x+w*.67,t+h*.31,x+w,y-h*.12,x+w*.6,y+1);
       poly(fade(end,t,end,y,'#ffefd8','#bcb7da','#817ab7'),x-w,y-1,x-w*.7,t+h*.26,
         end-w*.32,t,end+w*.11,t+.2,end-w*.15,t+h*.42,x-w*.29,y-h*.1);
       poly(fade(end,t,x+w,y,'#9996ce','#605198','#434470'),end+w*.46,t+.85,x+w*.67,t+h*.31,
         x+w,y-h*.12,x+w*.46,y,x+w*.24,t+h*.34);
       for(let j=0;j<3;j++){
         const v=.32+j*.23;
         stroke('#4e4a864b',.8,x-w*.68,t+h*v,end-.22*w,t+h*(v+.03),x+w*.63,t+h*(v-.04))
       }
       oval(end,t+.8,w*.5,2.2,'#d9fbb0');
       for(let j=0;j<4;j++)jewel(end+(j-1.5)*w*.2,t+1.7+vary(.67),w*.22,1.68,greens);
       if(w>9)bush(x+w*.57,y-h*.37,3.6,greens)
     }
     spire(-23,-19,11,20+rand()*11);spire(14,-20,14,22+rand()*11);
     spire(-7,-16,13.8,36+rand()*6);spire(2,-13,9,18+rand()*6);
     spire(28,-15,10.5,12+rand()*9);
     for(let i=0;i<9;i++)pebbles(-28+i*7,-10+vary(2),4+rand()*3,lilac);
     for(const k of [-32,-17,12,33])bush(k,-9+vary(2),3.4+rand()*2.5,greens);
     for(let j=0;j<6;j++)flower(vary(27),-11+vary(3),1.54,j%2?'#f2f4ff':'#c69aff');
     shine(-11,-45,1.7);shine(22,-24,1.39)
   }
   function lagoon(){
     const sand=['#fffeca','#ffe191','#f1b956','#bc7c4c'];
     mound(0,-23,42,18,sand);
     contour(0,-24,36,14.8,'#fff9d8');
     contour(0,-24,34.8,13.8,fade(0,-37,0,-11,'#0093b9','#38d6da','#75f4e9'));
     contour(-4,-23,27,10,fade(0,-34,0,-11,'#1979bd','#2dbbda','#4dd9de'));
     for(let i=0;i<26;i++){
       const x=vary(29),y=-24+vary(11)*Math.sqrt(1-(x/29)**2);
       oval(x,y,.86+rand()*2,.34,'#e8fff8ac',.02)
     }
     for(const k of [-30,-21,-13,21,27]){
       const v=rand()*5;
       pebbles(k,-31+vary(3),6+v,lilac);bush(k+2,-32,3+rand()*3,greens)
     }
     for(const k of [-1,1]){
       for(let i=0;i<9;i++){
         const a=i*.31-1.1,dx=k*(Math.cos(a)*2+rand()*4+25);
         oval(dx,-12+Math.sin(a)*3,1.3,.65,i%2?'#fff4c0':'#d6994f',a)
       }
     }
     // Open scallop and pearl.
     c.save();c.translate(8,-10);
     for(let i=-4;i<=4;i++){
       const a=i*.28;
       oval(5*Math.sin(a),-4*Math.cos(a),2.4,5.8,fade(0,-9,0,0,i%2?'#fff2e0':'#ffd6e0','#f196ac','#c55b85'),a)
     }
     oval(0,.85,10.2,3.4,'#e08499');oval(0,.17,9.4,2.58,'#ffdfc1');
     jewel(0,-3.46,4.6,4.72,['#ffffff','#fff7e7','#c0e6f3','#bf86bb']);
     shine(-2,-5.9,1.92);c.restore();
     for(let i=0;i<4;i++){
       const x=-28+i*4,y=-10+vary(2);
       jewel(x,y,1.75,1.68,i===2?roses:ice)
     }
     shine(16,-26,2);shine(-15,-20,1.6)
   }
   function flowerHills(){
     mound(-8,-19,33,14,['#ffe1e5','#ffc4e1','#bf9ed8','#77609c']);
     mound(6,-15,33,10,['#faffb9','#aad987','#64b489','#477e85']);
     for(let j=0;j<7;j++)bush(-29+10*j,-23+vary(4),5+rand()*3,j%2?roses:greens);
     function mushroom(x,y,h,p){
       oval(x,y,h*.44,h*.098,'#50354964');
       c.beginPath();c.moveTo(x-h*.13,y);
       c.quadraticCurveTo(x-h*.23,y-h*.18,x-h*.09,y-h*.65);
       c.lineTo(x+h*.16,y-h*.63);c.quadraticCurveTo(x+h*.04,y-h*.31,x+h*.17,y-h*.08);
       c.quadraticCurveTo(x+h*.09,y+h*.04,x-h*.13,y);
       fill(fade(x-h*.21,y,x+h*.23,y,'#c4709a','#ffead4','#fff5d9','#eeb58c'));
       const v=y-h*.67;
       oval(x,v,h*.43,h*.15,'#b0597d');
       for(let i=-4;i<=4;i++)stroke('#f9b2c4',h*.023,x+i*h*.062,v+h*.06,x+i*h*.092,v+h*.14-h*.004*i*i);
       c.beginPath();c.moveTo(x-h*.46,v);
       c.bezierCurveTo(x-h*.4,v-h*.46,x+h*.29,v-h*.54,x+h*.46,v);
       c.bezierCurveTo(x+h*.41,v+h*.15,x-h*.4,v+h*.16,x-h*.46,v);
       fill(fade(x-h*.1,v-h*.34,x+h*.09,v+h*.11,p[0],p[1],p[2],p[3]));
       for(let i=-2;i<=2;i++){
         const X=x+h*(i*.15),Y=v-h*(.055+(i%2===0?.085:0)-.025*i*i);
         oval(X,Y,h*(.061-Math.abs(i)*.006),h*.038,'#fff7dd',i*.22)
       }
       jelly(x-h*.37,v+h*.08,h*.046)
     }
     function jelly(x,y,r){
       jewel(x,y,r,r*1.22,ice);oval(x-r*.4,y-r*.46,r*.28,r*.35,'white')
     }
     mushroom(-10,-17,34+rand()*7,roses);mushroom(15,-14,22+rand()*6,lilac);
     mushroom(-26,-11,13,reds);mushroom(1,-10,12,roses);
     for(let j=0;j<26;j++){
       const x=vary(33),y=-10+vary(4)-Math.abs(x)*.11;
       flower(x,y,1+rand()*1.57,['#fffce9','#ff72ac','#ffcb54','#b986f3'][j%4])
     }
     for(let j=0;j<3;j++)air(vary(20),-13+vary(4),23,4,'#fffafba9');
     shine(-26,-32,1.9);shine(26,-25,1.8)
   }
   function terraces(orchard){
     const p=orchard?['#fcf588','#c6d354','#89ac41','#659142']:gold;
     function sapling(x,y,h){
       oval(x+1,y,h*.45,h*.13,'#5921344d');
       stroke('#8e472a',h*.14,x,y-.6,x,y-h*.62);
       stroke('#e88e39',h*.04,x-h*.03,y-1,x-h*.03,y-h*.48);
       const col=rand()<.52?autumn:honeyTree;
       for(const [u,v,w] of [[0,-.71,.35],[-.22,-.55,.25],[.2,-.56,.27],[0,-.5,.24]])jewel(x+h*u,y+h*v,w*h,w*h,col);
       for(let j=0;j<5;j++){
         const X=x+h*((j-2)*.146+vary(.04)),Y=y-h*(.46+.32*(j%2)+vary(.066));
         jewel(X,Y,h*.083,h*.084,reds);oval(X-h*.029,Y-h*.022,.51,.45,'#fff8eb')
       }
     }
     const honeyTree=['#fff892','#ffdf53','#f2992f','#cc5723'];
     function stalk(x,y,h,a){
       c.save();c.translate(x,y);c.rotate(a);
       stroke('#aa6221',.68,0,0,0,-h);
       for(let i=0;i<3;i++){
         const Y=-h+i*1.8;
         oval(-.82,Y,1.67,.84,'#fff693',.92);oval(.78,Y,1.67,.88,'#fcd147',-.92)
       }
       oval(0,-h-1.9,.74,1.7,'#fff7ba');c.restore()
     }
     for(let j=0;j<3;j++){
       const x=4-j*2,y=-30+j*9.5,w=26+6*j;
       mound(x,y,w,7.8,p);
       for(let i=0;i<16;i++){
         const X=x+vary(.94*w),Y=y+Math.sqrt(1-((X-x)/w)**2)*8;
         oval(X,Y,1.1+rand(),.58,'#ffe8999c')
       }
       if(orchard){
         const aisle=j===0||j===2;
         for(const k of (aisle?[-.56,.37]:[-.77,-.045,.7])){
           sapling(x+k*w+vary(2),y+1.2+vary(1.3),15+rand()*9)
         }
         if(aisle)for(let i=0;i<6;i++)oval(x-4+vary(3),y+vary(2),1.65,.73,'#fff3bb',.1)
       }else{
         for(let i=0;i<2;i++)for(let k=0;k<w/1.47;k++){
           const dx=-w*.89+k*2.64+vary(.76);
           stalk(x+dx,y+3*i-1.3-Math.abs(dx)*.085+1.65*Math.sin(dx*.17+j*.91),9+rand()*6-j*1.5,.25+vary(.16))
         }
       }
     }
     for(const k of [-34,26,33])pebbles(k,-8+vary(1.5),5,stone);
     bush(-27,-7,4,greens);bush(23,-7,3.7,greens);
     for(let j=0;j<7;j++)flower(vary(25),-7+vary(1.2),1+rand()*.7,j%2?'#fffde8':'#ff7951');
     if(!orchard)shine(7,-40,2.17)
   }
   function moonReef(){
     air(0,-9,49,9,'#27275e9c');
     oval(0,-13,46,11,fade(0,-22,0,-2,'#3f3d93','#3070b4','#5bffec'));
     oval(0,-15,42,8,'#89f7ff');oval(0,-15,39,7,'#2679bd');
     for(const [x,y,w,h] of [[-25,-17,10,21],[25,-14,10,32],[13,-12,8,22],[-36,-12,6,12],[36,-12,6,15]]){
       const d=x*.25;
       poly(fade(x,y-h,x,y,'#f8e8ff','#ad98ff','#5558b6'),x-w,y,x-w+d,y-h*.65,x+d,y-h,x+w+d,y-h*.57,x+w,y);
       poly('#5663ab',x+d,y-h,x+w+d,y-h*.57,x+w,y,x+1,y);
       stroke('#def7ff',1.5,x-w,y,x-w+d,y-h*.65,x+d,y-h);
     }
     air(-4,-33,29,29,'#fff78c9c');
     c.beginPath();c.arc(-4,-34,18,.48,Math.PI*1.58);
     c.bezierCurveTo(-14,-39,-3,-23,12,-26);fill(fade(0,-52,0,-14,'#ffffd4','#ffe770','#ffae33'));
     for(const [x,y,r] of [[-2,-12,9],[-3,-9,5],[1,-6,3]])oval(x,y,r,1,'#fff3bc');
     for(const [x,y,r] of [[6,-41,5],[-27,-47,2],[26,-50,3],[-39,-20,2],[14,-27,2]])shine(x,y,r);
   }
   switch(theme){
     case 6:moonReef();break;
     case 1:crags();break;
     case 2:lagoon();break;
     case 3:terraces(true);break;
     case 4:terraces(false);break;
     case 5:flowerHills();break;
     default:meadow()
   }
   if(night)for(let i=0;i<5;i++)shine(vary(35),-9-rand()*20,.72+rand()*.65);
   c.restore()
 }
 return {draw}
})();
