// Miniature landmarks from the postcards beyond the dry well.
// All coordinates are local to a 100-unit canvas, with a shared foot anchor.
(() => {
 'use strict';
 const heights={stonegate:104,shell:101,parasol:107,apple:115,oven:112,beacon:115};
 const TAU=2*Math.PI;
 function draw(c,kind,x,y,width,stage=1,night=false){
   const h=heights[kind];
   if(!h||width<=0)return;
   c.save();c.translate(x-width*.5,y-h*width/100);c.scale(width/100,width/100);
   c.lineJoin=c.lineCap='round';
   const dry=Math.max(0,1-stage*.21)*.29,cache=new Map();
   function color(s){
     if(typeof s!=='string'||s[0]!=='#'||s.length!==7||(!dry&&!night))return s;
     if(cache.has(s))return cache.get(s);
     const n=parseInt(s.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;
     const v=.35*r+.5*g+.15*b;
     const mix=(a,m)=>a+dry*(Math.min(255,v*m)-a)*.49;
     const rgb=night?[r*.48+23,g*.51+20,b*.68+50]:[mix(r,1.15),mix(g,1),mix(b,.75)];
     const result='rgb('+rgb.map(Math.round).join(',')+')';
     cache.set(s,result);return result
   }
   function stops(g,cols){cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),color(s)));return g}
   const v=(a,b,...s)=>stops(c.createLinearGradient(0,a,0,b),s);
   const u=(a,b,...s)=>stops(c.createLinearGradient(a,0,b,0),s);
   function fill(f){c.fillStyle=color(f);c.fill()}
   function stroke(f,t){c.lineWidth=t;c.strokeStyle=color(f);c.stroke()}
   function path(q){
     c.beginPath();c.moveTo(q[0],q[1]);
     for(let i=2;i<q.length;){
       const p=q[i++];
       if(Array.isArray(p)){
         if(p.length===4)c.quadraticCurveTo(...p);else c.bezierCurveTo(...p)
       }else c.lineTo(p,q[i++])
     }
   }
   function shape(q,f,b,t=.6){path(q);c.closePath();fill(f);if(b)stroke(b,t)}
   function line(q,f,t){path(q);stroke(f,t)}
   function dot(a,b,r,f,ry=r,spin=0){
     c.beginPath();c.ellipse(a,b,r,ry,spin,0,TAU);fill(f)
   }
   function local(a,b,z,fn,turn=0){
     c.save();c.translate(a,b);c.scale(z,z);c.rotate(turn);fn();c.restore()
   }
   function glow(a,b,r,inner,outer,squash=1){
     c.save();c.translate(a,b);c.scale(1,squash);
     const f=c.createRadialGradient(0,0,0,0,0,r);
     f.addColorStop(0,inner);f.addColorStop(.6,outer);f.addColorStop(1,outer.slice(0,7)+'00');
     dot(0,0,r,f);c.restore()
   }
   function base(a,b,r){
     glow(a,b,r,'#42211f94','#71442660',.27);
     dot(a,b,r*.8,'#75351d36',r*.135,.05)
   }
   function pearl(a,b,r,light,dark,ry=r){
     dot(a,b,r,stops(c.createRadialGradient(a-r*.35,b-r*.45,0,a,b,r*1.16),[light,light,dark]),ry)
   }
   const gold=(a,b,r)=>pearl(a,b,r,'#fff886','#de710b');
   function star(a,b,r){
     local(a,b,r,()=>{
       const q=[];for(let i=0;i<10;i++){
         const d=TAU*i/10,m=i%2?.57:1;q.push(m*Math.sin(d),-m*Math.cos(d))
       }
       shape(q,'#ee8721','#b86318',.15);c.translate(-.02,-.12);
       shape(q,v(-1,.9,'#ffffb0','#ffdf40','#ffa32a'),'#ffcd37',.12);
       dot(-.24,-.29,.16,'#fffdda',.08,-.58);
     })
   }
   const terracotta=['#ffb276','#ff6844','#bd3150','#762b46'];
   const teal=['#99ffe0','#20c5bf','#2681b7','#3b4c93'];
   const rose=['#ffbdcf','#ff5781','#cd355a','#922747'];
   const cream=['#fffde4','#ffedb6','#f4b570','#b77443'];
   const glass=night?'#fff1a0ff':'#318bb6';
   function plant(a,b,z=1,flowers=true){
     local(a,b,z,()=>{
       dot(1,.4,9,'#683d2545',2.8);
       for(const [i,j,r] of [[-5,-3,4],[-2,-5.2,4.6],[3,-4,5.4],[7,-2.3,2.9],[0,-2,4.1]]){
         pearl(i,j,r,dry>.6?'#d7ce55':'#a5db37','#338147',r*.83)
       }
       if(flowers&&stage>=2){
         for(const [i,j,k] of [[-4,-6,0],[2.5,-4,1],[5.2,-7,2]]){
           if(stage<5&&k!==1)continue;
           for(let l=0;l<5;l++)dot(i+1.5*Math.sin(l*TAU/5),j+1.5*Math.cos(l*TAU/5),1.22,['#fe567e','#fff8ee','#ffb72f'][k]);
           dot(i,j,.95,'#fff368')
         }
       }
     })
   }
   function arch(a,b,w,t,f){
     const r=w*.5,d=b-t+r;
     shape([a-r,b,a-r,d,[a-r,d-r*1.38,a+r,d-r*1.38,a+r,d],a+r,b],f)
   }
   function door(a,b,z=1,p=teal){
     local(a,b,z,()=>{
       arch(0,0,21,29,'#ffdda0');arch(0,0,19,28,'#88452e');arch(0,-.6,15,25,u(-8,7,p[1],p[1],p[2]));
       for(const i of [-4,0,4])line([i,-18,i,-1],p[2],.7);
       dot(0,-18,5.1,'#713633');dot(0,-18,4.6,'#ffc445');dot(0,-18,3.4,glass);
       if(night)glow(0,-18,12,'#fffa8dcc','#ffaf4639');
       else line([-2,-18,[-1,-20,1,-20]],'#b1f7ff',1.3);
       gold(4,-8,1.65);
       line([-10,1,10,1],'#964e3b',3.8);line([-10,-.35,10,-.35],'#ffedb2',2.5)
     })
   }
   function windowAt(a,b,z,frame=terracotta){
     local(a,b,z,()=>{
       arch(0,0,16,19,frame[3]);arch(0,-1,13,16,night?glass:v(-17,-2,'#295485','#54bee6','#acf9ff'));
       line([-6,-9,6,-9],frame[0],1.4);line([0,-16,0,-2],frame[0],1.2);
       line([-8,.7,8,.7],frame[3],3);line([-8,-1,8,-1],frame[1],3);
       if(night)glow(0,-9,17,'#fff7acbb','#ffdf8636');
       if(stage>=4)plant(0,.2,.84);
     })
   }
   function paw(a,b,z,r){
     local(a,b,z,()=>{
       dot(0,2,3.8,'#865336',2.8);
       for(let i=-1;i<=1;i++)dot(i*3.6,-3+i*i*1.2,1.45,'#865336',1.9,i*.46)
     },r)
   }
   function stonegate(){
     base(49,91,49);
     for(const side of [-1,1]){
       c.save();c.translate(50,0);c.scale(side,1);
       shape([11,33,29,38,42,84,24,89,15,66,10,54,0,55,0,34],u(4,31,'#a66e43','#774f42','#d18c4a'));
       for(const [a,b,w,d] of [[33,89,12,19],[32,74,12,17],[28,59,11,18],[20,46,13,18],[10,40,11,15]]){
         local(a,b,1,()=>{
           shape([-w,0,-w,-d+2,-w*.45,-d-3,w*.54,-d-3,w,-d+2,w-1,-2,w*.25,1],u(-w,w,'#bc7049','#ffbf70','#cd8054'),'#965544',1.4);
           shape([-w,-d+2,-w*.45,-d-3,w*.54,-d-3,w,-d+2,0,-d+4],'#ffe5a0');
           shape([w,-d+2,w-1,-2,w*.38,0,w*.49,-d*.55],'#a66142');
           line([-w+2,-d+3,-w+2,-d*.5],'#ffe4b4',1.3)
         },side===1?.05:-.07)
       }
       plant(33,47,.94);plant(37,90,.92);plant(21,93,.69);
       c.restore()
     }
     shape([37,29,63,29,59,51,42,51],u(37,63,'#ffce6a','#fff0ac','#e4a349'),'#b77148',1.3);
     paw(50,40,1.4,.21);
     dot(50,10,5,'#b76941');dot(50,9,3.4,'#ffcc50');
     shape([33,29,[41,23,34,11,49,9],[66,10,58,23,67,29]],u(34,67,'#f39e25','#ffff8e','#ffbf1c','#d75e12'),'#ba6b34',1);
     line([38,24,[49,20,62,24]],teal[2],3);
     dot(50,29,18,'#a84722',4.9);dot(50,28,18,'#ffda39',4.5);dot(50,30,14,'#813427',2.6);gold(50,31,4);
     star(50,17,5);
     line([48,9,[34,0,31,12,48,9]],rose[1],2.5);
     for(const [i,j,t] of [[45,96,-.27],[55,87,.24],[48,79,-.21]]){
       dot(i,j,6.3,'#fbda98',4.1);paw(i,j,.79,t)
     }
   }
   function shell(){
     base(49,88,49);
     dot(50,81,45,'#166bb4',15);dot(50,79,44,v(66,93,'#296cd3','#25cdea','#86fffb'),14);
     // Fan shell ribs around a tide cave.
     for(let i=4;i>=0;i--)for(const s of i?[-1,1]:[1]){
       local(50,77,1,()=>{
         const d=69-i*i*1.15;
         shape([-4,0,[-9,-d*.49,-16,-d+7,-6,-d],[6,-d-8,14,-d,13,-d*.72],[10,-d*.4,5,-6,3,0]],
           u(-12,13,'#6748bd','#9f8afe','#ffdbf7','#8f5dd1'),'#5b4ea8',1.1);
         dot(-2,-d+5,4.2,'#fff8fa',1.6,-.48)
       },i*s*.288)
     }
     arch(50,77,56,50,v(29,77,'#38296d','#006bbb','#4ef9ee'));
     line([22,77,22,55,[22,17,78,17,78,55],78,77],'#fac8ff',3.7);
     for(const [a,b] of [[25,48],[33,36],[43,31],[57,31],[67,36],[75,48]])pearl(a,b,3.3,'#fffbde','#fca5d7');
     dot(50,77,28,'#99ffff',7.5);dot(50,76,24,'#00aef5',6);
     glow(50,61,34,'#ffffffff','#7cfffab0');
     pearl(50,63,13,'#fffef5','#a999ff');dot(45,58,4,'#ffffffff');dot(56,69,3.1,'#ffc8f9');
     for(const [i,j,k] of [[66,51,4.5],[41,44,3.1],[80,16,6.1],[24,16,3.6]]){glow(i,j,k*2.5,'#fff0939a','#fff09380');star(i,j,k)}
     for(const side of [-1,1]){
       c.save();c.translate(50,0);c.scale(side,1);
       for(let i=0;i<4;i++)dot(28+i*4,71+i*1.3,4,i%2?'#45d5bd':'#268cca',16-i*1.3,i*.27-.3);
       for(const [i,j,r] of [[37,82,6],[27,86,5.8],[32,88,4.1]])pearl(i,j,r,'#b8adff','#604fbd',r*.75);
       line([17,85,[10,88,4,88]],'#ffffffbd',1.7);
       c.restore()
     }
     star(77,78,8.3);
   }
   function parasol(){
     base(50,95,49);
     // A letterbox, a bench and an enormous, rain-slick cap.
     line([48,89,[51,51,45,33]],'#ad5c34',13);
     line([46,85,[49,51,43,33]],'#ffc280',7);
     line([27,35,27,68,76,68,76,34],'#93502c',2);
     for(const i of [26,72])line([i,80,i,93],'#79442c',5);
     for(const j of [69,77,84]){
       line([20,j+1,79,j+1],'#995030',7);
       line([20,j-1,79,j-1],j===84?'#ffb653':'#f28139',6);
       for(const i of [26,72])gold(i,j-1,1.2)
     }
     dot(50,47,45,'#b43359',12);dot(50,47,42,v(43,59,'#ae5554','#ffc381','#ffe5bb'),10);
     for(let k=-6;k<7;k++)line([50,44,50+k*6,55-Math.abs(k)*.65],'#c37553',1.2);
     shape([4,48,[9,19,20,5,43,5],[77,1,94,23,96,48],[65,37,27,36,4,48]],v(4,49,'#ffc074','#ff5667','#cb235e'),'#bd3445',1.4);
     for(const [i,j,r,d] of [[29,18,8,-.62],[60,14,7,.35],[49,30,7,0],[78,29,6,.67],[14,34,5,-.93]])dot(i,j,r,'#fff5d7',r*.67,d);
     line([5,49,[40,33,76,41,95,48]],'#ff9756',2.5);
     for(const [a,b] of [[8,60],[17,61],[89,62],[79,10],[14,14],[94,32]]){
       shape([a,b-6,[a-10,b+8,a+10,b+8,a,b-6]],v(b-6,b+4,'#abffff','#27a2f9','#69e9ff'),'#308bc9');
       dot(a-1,b,1,'#fffef8')
     }
     // Tiny red postbox capped with a carried letter.
     line([16,83,16,97],'#904c33',4.6);
     arch(16,87,19,23,rose[3]);arch(16,85,17,22,v(63,85,rose[0],rose[1],rose[2]));
     line([11,73,21,73],'#7e2640',2.6);
     shape([10,77,22,77,22,83,10,83],'#fffef6');line([10,77,16,81,22,77],'#e9a042',1);
     plant(13,99,.9);plant(83,97,1.21);
     for(const [i,j] of [[80,91],[87,87],[92,95],[23,99]]){
       pearl(i,j,4,'#f1c2ff','#9674ee');dot(i-1,j-1,1.2,'#ffe8f8')
     }
   }
   function apple(){
     base(50,104,49);
     line([50,39,[42,21,51,13]],'#7f4026',6.5);
     line([50,39,[42,21,51,12]],'#bd6e31',3.8);
     shape([49,28,[60,4,75,13,88,11],[84,34,63,35,49,28]],u(50,88,'#3e9e30','#93dd41','#429531'));
     line([51,27,[65,23,82,15]],'#d7f77d',1.5);
     line([11,15,47,15],'#773e35',2.5);
     shape([7,15,15,11,15,19],'#dc5739');gold(46,15,3);
     // Cat weather vane and curled tail.
     dot(27,12,7,'#643548',3.6);
     shape([19,10,19,4,23,7,28,4,28,10,[23,16,19,10]],'#643548');
     dot(22,9,.8,'#ffe366');line([32,12,[42,13,41,2,36,4],[33,6,35,8]],'#643548',2.7);
     shape([50,34,[7,6,-2,65,24,94],[39,112,75,103,88,80],[105,39,83,13,50,34]],
       stops(c.createRadialGradient(32,39,3,50,61,47),['#ffa79f','#ff4f55','#e22047','#a52647']),'#942b43',1.6);
     dot(24,44,8,'#fffde6',4,-.8);dot(32,37,2.5,'#fffdea');
     shape([17,69,78,70,78,99,[56,107,19,100]],u(17,79,'#cb6739','#fff5c5','#f6b575'));
     door(48,103,1.23,teal);windowAt(28,91,.79);windowAt(69,91,.79);
     for(let k=0;k<9;k++){
       const i=13+k*7.8,b=63-k*(8-k)*.19,col=k%2?cream:teal;
       shape([i,b,i+8,b,i+8,b+11,[i+8,b+17,i,b+17,i,b+11]],v(b,b+15,col[1],col[0],col[2]),col[2],.45)
     }
     // Carved cat face above the awning.
     dot(48,55,10,'#bc4932');
     shape([37,52,38,42,43,46,53,46,59,42,59,55,[59,67,37,67,37,52]],v(42,64,'#f7aa55','#ffe99c','#ffbe6d'),'#833e23',1.1);
     for(const i of [43,53])dot(i,53,1.4,'#59302d',1.9);
     dot(48,56,1.5,'#e45851');line([44,57,[47,60,48,56],[49,60,52,57]],'#80412f',1.1);
     plant(16,104,1.1);plant(83,102,.97);
     for(const [i,j] of [[71,100],[79,99],[86,100],[77,93]])pearl(i,j,4.9,'#ff7942','#b51c38');
     for(const j of [102,106])line([68,j,89,j-1],'#bd6e38',3.5);
     for(const i of [70,86])line([i,101,i,107],'#fbbc5d',2.7)
   }
   function oven(){
     base(50,100,49);
     for(const [i,j,r] of [[52,20,6],[46,15,6.4],[54,11,7],[61,8,6]]){
       pearl(i,j,r,'#fffef9','#eac9a7')
     }
     shape([12,100,12,74,[18,32,76,31,89,74],89,100,[49,111,12,100]],v(44,104,'#f6ce85','#ffebbb','#cc6e36'),'#914331',1.8);
     // One lid, two wooden handles and copper rivets.
     for(const i of [22,78]){
       line([i,52,i<50?9:91,51,i<50?8:92,40,i,39],'#833e2d',5.3);
       line([i<50?8:92,49,i<50?8:92,41],'#db8755',5)
     }
     shape([16,35,84,35,[88,66,74,65,51,67],[23,66,15,64,16,35]],u(16,84,'#884132','#d97534','#ffa14c','#ba5133','#87403d'));
     dot(50,37,36,'#873922',9);dot(50,36,35,v(29,43,'#c77027','#fcb649'),7.8);
     shape([14,36,[28,14,71,14,86,36],[47,47,14,36]],u(15,85,'#c92f35','#ffc247','#fa6b39','#b92f38'));
     line([14,35,[46,45,86,35]],'#ffe68c',3);
     dot(50,24,8,'#a74524',3.6);gold(50,21,5.1);star(50,51,7.6);
     for(let i=0;i<9;i++)gold(23+6.75*i,56+i*(8-i)*.22,1.25);
     for(const [i,j] of [[16,71],[17,65],[25,73],[39,74],[74,69],[83,75]])line([i,j,i+5,j],'#d9723b',3.3);
     arch(51,102,45,37,'#99412b');arch(51,100,39,32,'#673132');
     arch(51,99,34,28,v(71,99,'#572433','#b63a21','#ff8625'));
     glow(51,91,20,'#ffe14bff','#ff841ba9');
     for(let i=0;i<3;i++)local(43+i*8,97,i===1?1:.67,()=>{
       shape([-5,-1,[-11,-8,0,-10,-2,-21],[6,-15,11,-3,4,-1]],v(-20,-2,'#ff7e14ff','#ffff96ff'));
       dot(0,-4,2.4,'#ffffedff',4.5)
     },i*.27-.27);
     line([30,102,72,102],'#8d402b',5);line([30,100,72,100],'#ffc15c',4);
     windowAt(79,89,.77,teal);plant(84,102,1.12);
     for(let i=0;i<3;i++)local(14+5*i,94,1,()=>{
       line([0,0,0,-11],'#b9662b',8);line([0,0,0,-11],u(-3,4,'#ffe47c','#ffac42'),6.8);
       for(let j=0;j<3;j++)line([-1,-j*3-3,1,-j*3-4],'#fffcb0',1.5)
     },i*.4-.38);
     shape([7,90,[19,93,29,90],26,104,10,103],v(91,104,'#ffad3e','#b4502d'));
     line([8,91,29,91],'#ffe796',2.8)
   }
   function beacon(){
     const ink='#293a71',light='#fff9b4ff';
     base(50,103,48);
     // A tiny reef ringed by moonlit water.
     dot(50,102,47,v(91,114,'#3691c5','#79fff1','#2c8cb7'),11);
     dot(50,101,41,'#f6fff2',9);dot(50,100,39,'#455782',9);
     for(const [x,y,r] of [[19,98,8],[27,93,11],[75,95,12],[85,99,7],[35,104,5],[69,103,6]]){
       pearl(x,y,r,'#a79cd4','#514d86',r*.77)
     }
     // Stone taper and painted courses follow the curve of the tower.
     shape([36,45,64,45,73,97,[51,107,27,97]],u(28,73,'#d2988e','#fffde8','#fff6d5','#aab2d7','#7875ab'),ink,1.6);
     const red=u(28,72,'#b53952','#ff8766','#ff5b50','#cb2a4a','#742753');
     for(const y of [51,77]){
       const w=14+(y-45)*.166;
       shape([50-w,y,[50,y+6,50+w,y],52+w,y+12,[50,y+20,48-w,y+12]],red)
     }
     dot(50,101,24,ink,4);door(50,103,.86);
     for(const [x,y] of [[45,67],[56,54]]){
       dot(x,y,4.8,ink);dot(x,y,3.7,'#f5a423ff');dot(x,y-.3,2.8,light)
     }
     // Lantern room, deck and rail.
     shape([29,41,71,41,65,49,[50,54,35,49]],u(29,71,...teal),ink,1.5);
     dot(50,41,22,ink,5);dot(50,39,22,'#ffd164',4);
     shape([35,20,65,20,65,39,[50,43,35,39]],u(35,65,'#fb682cff','#ffcc43ff',light,'#ffcc43ff','#fb682cff'),ink,2);
     for(const x of [36,42,58,64])line([x,21,x,39],ink,1.65);
     for(const x of [29,35,42,50,58,65,71])line([x,34,x,40+3*Math.sin((x-29)*.075)],ink,1.4);
     line([29,33,[50,40,71,33]],ink,2);line([29,32,[50,39,71,32]],'#ffc676',1.2);
     shape([30,22,[34,14,50,9],[66,14,70,22],[50,27,30,22]],u(31,70,...teal),ink,1.6);
     line([32,21,[50,25,68,21]],'#ffe198',1.5);line([41,20,[44,12,50,10]],'#edffff',1.6);
     star(50,7,5.5);
     plant(23,102,.94);plant(79,102,.77);
     dot(76,96,8,ink);dot(76,96,7,'#fff7d6');dot(76,96,3.4,ink);
     for(let i=0;i<4;i++)local(76,96,1,()=>line([3.5,0,7,0],'#ff5945',3),i*TAU/4+.7);
     for(const x of [15,84])star(x,83+(x%2)*6,3.6);
     glow(50,30,29,'#ffffc5ff','#ffab2748');
     glow(50,30,49,'#fffbe6ff','#ffd66d66',.1);
     dot(50,30,5.3,'#ffffeaff',7);
   }
   const paint={beacon,stonegate,shell:()=>local(2,3,.95,shell),parasol,apple,oven};
   paint[kind]();c.restore()
 }
 globalThis.JourneyCrafts={draw,heights}
})();
