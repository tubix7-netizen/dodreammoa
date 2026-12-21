// Little buildings along the lanes, painted only when the town changes.
// Each design is 100 units across. The anchor is the centre of its footprint.
(() => {
 'use strict';
 const heights={mill:116,tower:116,cottage:100,cottage2:100,bakeryCart:87,jetty:84,gazebo:100,fountain:108};
 const TAU=2*Math.PI;
 function draw(c,kind,x,y,width,stage=1,night=false,awning=null){
   const h=heights[kind];
   if(!h||width<=0)return;
   c.save();c.translate(x-width*.5,y-h*width/100);c.scale(width/100,width/100);
   c.lineJoin=c.lineCap='round';
   // The old houses still have glazed tile roofs in the dry years.
   const dry=Math.max(0,1-stage*.17)*(kind==="fountain"?.3:1),cache=new Map();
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
   const grape=['#f5bbff','#b677ed','#8146c3','#583582'];
   const rose=(kind==='bakeryCart'&&awning)||['#ffbdcf','#ff5781','#cd355a','#922747'];
   const cream=['#fffde4','#ffedb6','#f4b570','#b77443'];
   const honey=['#fffca1','#ffd53c','#f88728','#b94e26'];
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
   function chimney(a,b,z){
     local(a,b,z,()=>{
       shape([0,0,0,-21,10,-19,10,2],u(0,11,'#ffd49d','#ef9868','#b05645'));
       shape([10,2,10,-19,14,-22,14,-2],'#9b4d46');
       line([2,-8,5,-7],'#cd6340',2);line([7,-12,9,-12],'#ffc283',1.7);
       line([0,-19,11,-17,14,-20],'#813b3a',5);
       line([0,-21,11,-19,14,-22],'#ff9653',5);
       line([1,-22,11,-20],'#ffe593',1.8)
     })
   }
   // Pitch, tile courses and the round ridge cap follow the same vanishing line.
   function roof(a,b,z,p){
     local(a,b,z,()=>{
       shape([-31,25,-9,11,23,-14,54,27,32,42],p[3]);
       shape([-31,25,0,0,32,38,32,44,-31,32],v(0,38,'#ffce89','#fff6ca','#f4b572'));
       shape([0,0,23,-14,54,25,32,39],u(1,46,...p.slice(0,3)),p[3],1.2);
       for(let t=4;t>0;t--){
         const x=t*7.8,y=t*9.45;
         for(let i=0;i<4;i++){
           const x1=x+i*5.8,y1=y-i*3.45;
           shape([x1-8.4,y1-10,x1-2.3,y1-13.7,x1+6.1,y1-3.1,[x1+6.9,y1+1.6,x1,y1+.6]],v(y1-10,y1+1,p[0],p[1],p[2]));
         }
       }
       line([32,41,54.5,27.6],p[3],4.5);
       line([32,39,54.5,25.8],p[1],3.5);
       line([-32,27,0,.6,33,40],p[3],7.5);
       line([-32,24.8,0,-1.6,33,37.8],p[1],6.4);
       line([-32,23,0,-3.4,32,34.4],p[0],2.1);
       line([0,-.5,23,-14],p[2],6);line([0,-2,23,-15],p[1],5.4);line([0,-3,23,-16],p[0],1.9);
       gold(0,-1,3.5)
     })
   }
   function house(a,b,z,p,q,round=false){
     local(a,b,z,()=>{
       const wall=round?'#ffe0ce':'#fff4c8';
       shape([14,50,64,54,64,92,14,85],v(49,90,'#d88755',wall,'#ffde9e'),'#bd693e',1);
       shape([64,54,86,42,86,79,64,92],v(51,92,'#ac5948','#eaa063','#d98557'));
       line([14,84,64,91,86,78],'#a95d3c',5);line([14,82,64,89,86,76],'#ee9347',4);
       for(const [i,j] of [[14,83],[64,90],[85,77]])line([i,j,i,j-29],q[2],3.4);
       c.save();c.transform(1,-.55,0,1,74,74);windowAt(0,0,.8,q);c.restore();
       chimney(65,35,.98);
       roof(38,28,1,p);
       if(round){
         star(38,47,7.3);
         door(48,88,.93,q);windowAt(25,78,.94,q)
       }else{
         dot(38,46,7.3,'#ce754b');dot(38,45,6.5,'#fff3ca');dot(38,45,4.8,glass);
         line([34,45,42,45],'#fff6d8',1.2);line([38,41,38,49],'#fff6d8',1.2);
         door(34,86,1,q);windowAt(53,80,.86,q);
       }
       if(stage<=2){
         // Patches and a shutter left half-closed.
         line([23,67,26,73,22,78],'#c77949',1.1);
         line([68,49,74,43],p[0],2.6);
         line([18,71,23,69],'#b66f46',2.8)
       }
     })
   }
   function cottage(roseRoof){
     base(49,87,48);
     if(roseRoof){
       c.save();c.translate(100,0);c.scale(-1,1);house(0,0,1,teal,rose,true);c.restore();
       plant(18,84,1);plant(27,89,1.13);plant(83,86,.92);
       plant(72,91,.74);
     }else{
       house(0,0,1,terracotta,teal);
       plant(13,86,1.03);plant(74,90,1.09);plant(85,84,.92);
       plant(57,93,.69)
     }
   }
   function flag(a,b,z,col){
     local(a,b,z,()=>{
       line([0,2,0,-15],'#9a5329',2);
       shape([.5,-14,[8,-17,12,-10,21,-12],17,-8,21,-4,[11,-2,5,-8,.5,-5]],v(-16,-3,col[0],col[1],col[2]));
       gold(0,-15,2.3)
     })
   }
   function mill(){
     base(50,102,49);
     house(55,60,.462,honey,terracotta);
     // Whitewashed stone, timber gallery and a sheaf of wheat at the foot.
     shape([28,42,56,42,68,99,[49,111,15,102]],u(17,65,'#ffdda6','#fffce0','#ffefc2','#da8c55'),'#ba7948',1);
     for(const [i,j] of [[23,85],[27,88],[49,69],[54,72],[32,63],[52,93]]){
       line([i,j,i+3,j-.3],'#e99e67',2)
     }
     shape([18,95,[42,101,66,93],68,101,[46,112,15,103]],u(16,70,'#a95738','#d88454','#ac563e'));
     door(39,106,.91,terracotta);
     line([18,74,[44,82,65,73]],'#763531',5);
     line([18,73,[44,81,65,72]],'#e38239',2);
     for(let i=-3;i<=3;i++){
       const j=74-3*i*i/9;
       line([42+7*i,j-2,42+7*i,j+3],'#a45429',1.7)
     }
     line([17,69,[45,76,66,68]],'#ffc75d',2.1);
     arch(38,69,8,12,'#a35935');arch(38,68,5,9,glass);
     shape([18,41,[18,27,36,18,43,10],[51,22,65,25,66,41],[51,53,18,41]],u(19,65,'#fc8235','#ffcb43','#ff7637','#af3540'));
     line([16,41,[42,49,68,40]],'#983336',5);
     line([16,40,[42,48,68,39]],'#ee5437',2.5);
     gold(43,11,4.5);flag(43,9,.42,teal);
     // Each sail is turned slightly away from the wind.
     for(let i=0;i<4;i++)local(40,42,1,()=>{
       line([0,0,0,-42],'#77382a',3);
       if(stage<=1&&i===2)shape([-1,-16,4,-21,6,-30,10,-28,13,-40,-1,-40],cream[1]);
       else shape([-1,-11,[3,-10,9,-12,10,-17],13,-40,-1,-40],u(-1,13,'#ffe3af','#ffffe8','#ffdda4'),'#c57b3e',.7);
       for(let k=0;k<4;k++)line([.5,-16-k*7,9+k,-16-k*7],'#eea857',1.15);
       line([12,-39,9,-16],'#a05429',1.8);
       line([0,-12,0,-42],'#cc7030',2);
       line([0,-34,12,-34,12,-39,0,-39],terracotta[1],2.1)
     },i*Math.PI/2+.57);
     pearl(40,42,7.5,'#d55f38','#8c3928');gold(40,41,5);gold(39,40,2.5);
     plant(17,106,1.04);plant(61,106,.96);plant(89,103,.71);
     for(let i=0;i<4;i++)local(68+i*.8,106,.8,()=>{
       line([0,0,0,-21],'#d1791a',1.5);
       for(let j=0;j<4;j++)dot(j%2?1.5:-1.5,-11-j*3,1.9,j%2?'#eba13a':'#ffe16b',3.5,j%2?.65:-.65);
       dot(0,-24,2,'#ffec86',3.8)
     },(i-1.5)*.36);
     line([65,101,73,101],'#d64443',2.3)
   }
   function tower(){
     base(49,102,49);
     house(1,59,.512,terracotta,teal);
     c.save();c.translate(100,0);c.scale(-1,1);house(0,54,.57,terracotta,teal);c.restore();
     shape([29,100,29,45,63,48,63,106],v(46,106,'#ad6048','#ffdd9a','#fff6cb','#f6ba77'),'#9e683c');
     shape([63,48,74,41,74,99,63,106],u(63,73,'#ce794b','#f19d68'));
     for(const [i,j] of [[30,100],[62,105],[73,98]])line([i,48,i,j],i===73?'#b35a30':'#eea34c',2.6);
     for(const [i,j,k] of [[26,99,102],[26,71,75],[25,47,50]]){
       line([i,j,65,k,76,k-6],'#7e3536',5);
       line([i,j-1,65,k-1,76,k-7],'#e68933',4);
       line([i,j-3,65,k-3,76,k-9],'#ffda66',2)
     }
     door(45,105,1.02,teal);
     dot(45,58,14,'#8a4e36',14.6);
     dot(45,57,13.5,u(32,59,'#ffa729','#fff596','#f3a119'),14);
     dot(45,57,11.5,night?'#ffefb4ff':'#fffce5',12);
     if(night)glow(45,56,21,'#fff8c688','#ffc53255');
     for(let j=0;j<12;j++)dot(45+Math.cos(TAU*j/12)*9.8,57+Math.sin(TAU*j/12)*10.4,j%3?.64:1.15,'#a27648');
     line([40,54,45,57,50,51],'#654254',2.2);gold(45,57,1.8);
     shape([22,43,[37,34,42,19,49,10],[55,25,62,34,76,37],65,45],u(23,72,...teal),'#37598b',1);
     shape([49,10,[52,27,55,33,65,45],76,37,[61,28,56,22,49,10]],u(49,71,teal[2],teal[3]));
     line([21,43,65,46,76,38],teal[3],4);
     line([21,42,65,45,76,37],teal[0],1.5);
     line([35,30,59,31,63,28],honey[1],2.4);
     line([49,10,49,21],'#ffcc27',2.3);star(49,10,7.8);
     plant(14,104,.9);plant(29,107,.88);plant(65,108,1.08);plant(87,105,.82)
   }
   function wheel(a,b,z){
     local(a,b,z,()=>{
       dot(1,0,9,'#6e3540',10);
       dot(0,-1,8.5,u(-8,10,'#fbbe6b','#ba5829'),9.2);
       dot(0,-1,6.5,'#99482f',7);
       for(let i=0;i<3;i++)local(0,-1,1,()=>line([0,-7,0,7],'#f49940',1.6),Math.PI*i/3);
       gold(0,-1,3.3)
     })
   }
   function bakeryCart(){
     base(49,75,49);
     wheel(60,74,.92);
     line([27,34,27,63,82,67,82,31],'#965337',4.8);
     shape([17,63,71,70,86,62,82,44,22,39],u(17,90,'#fbd590','#e49c56','#a45136'));
     shape([17,59,72,65,72,73,17,67],v(59,73,'#e57634','#a6413e'));
     line([12,56,72,63,89,54],'#853a23',6);
     line([12,55,72,62,89,53],'#ed8031',5);
     line([12,53.5,72,60,89,51],'#ffe290',1.7);
     // Bread baked in the morning.
     for(let i=0;i<3;i++)local(19+i*6,49,1,()=>{
       line([0,0,0,-12],'#ad4820',8.5);line([0,-1,0,-13],u(-4,5,'#ffcf57','#ffc174','#f18131'),8);
       for(let j=0;j<3;j++)line([-2,-4-j*4,1,-6-j*4],'#ffefb1',1.65)
     },(i-1)*.46);
     shape([12,45,[21,49,39,47],36,57,15,55],v(46,57,'#f19040','#b35831'));
     line([12,46,38,48],'#ffd379',2.5);
     for(let i=0;i<5;i++)line([13+5*i,47,15+i*5,54],'#e8a35a',1.1);
     for(const [a,b,z] of [[51,48,1.19],[43,53,1],[55,55,.93]])local(a,b,z,()=>{
       pearl(0,0,6.7,'#ffc75b','#ba5324',4.9);
       line([-3,0,-1,-3],'#fff1ae',1.9);line([.5,0,2,-2.7],'#fff1ae',1.85)
     });
     for(let i=0;i<5;i++)local(65+i%3*7+(i>2?2:0),i>2?55:48,1,()=>{
       pearl(0,0,4.7,i===1||i===3?'#ffe156':'#ff5966',i===1||i===3?'#e66318':'#b21c41');
       dot(1,-4,2.7,'#78ad1b',1.4,-.33);dot(-2,-2,1.15,'#fff2c4')
     });
     wheel(29,72,1.07);
     line([14,23,14,59],'#b75f31',3);line([70,29,70,64],'#964834',3);
     // Scalloped awning. Match its vanishing line to the counter below.
     shape([69,26,89,14,96,26,72,34],v(15,37,...rose));
     for(let i=0;i<9;i++){
       const p=i%2?cream:rose,a=7+i*7.7,b=22+i*.86;
       shape([a,b,[a+3,b-11,a+8,b-12,a+16,b-19],a+24,b-18.14,[a+16,b-11,a+10,b-9,a+7.85,b+1]],v(b-18,b+1,p[1],p[0],p[1]));
       shape([a,b,a+7.95,b+.8,a+7.95,b+5,[a+7,b+11,a-1,b+10,a,b+4]],v(b,b+9,p[0],p[1],p[2]),p[2],.38)
     }
     line([22,4,93,12],rose[2],3.4);line([22,3,93,11],rose[0],1.5);
     gold(23,4,3.3);gold(93,11,3.2);star(48,16,9);
     if(night)glow(45,42,34,'#ffeb9a7c','#ffc7543a');
     for(let i=0;i<4;i++)gold(44+i*6,66+i*.6,1.6);
     plant(78,76,1.16)
   }
   function jetty(){
     // Gaps in the water reflections leave the river colour visible.
     for(const [a,b,r] of [[33,79,11],[46,75,7],[66,76,10],[82,71,6],[87,42,9],[56,66,27]]){
       dot(a,b,r,'#d4ffff8a',1.22,-.05)
     }
     function post(a,b){
       dot(a+1,b+1,7.5,'#1f6fa84f',2.9);
       shape([a-3.4,b,a-3.4,b-13,a+3.4,b-13,a+3.4,b,[a,b+3,a-3.4,b]],u(a-4,a+4,'#9b523a','#c57d43','#603136'));
       line([a-3,b-8,[a,b-7,a+3,b-8]],'#ffcd78',1.8);
       dot(a,b-13,3.45,'#ffe39a',1.74);dot(a,b-13,1.9,'#ce8646',.92)
     }
     post(6,48);post(28,52);
     line([6,37,[19,52,27,42]],'#ab5a38',1.9);
     shape([2,46,33,51,24,68,2,64],u(2,33,'#8c492f','#bc7246','#86413b'));
     for(let i=0;i<5;i++)local(2+i*6,46+i,1,()=>{
       shape([0,0,5.8,.82,-1.9,17,-7.6,16],v(1,18,'#ffde99','#e79e4d','#f7b354'),'#a45827',.6);
       line([.2,.9,5,.85],'#fff0b7',1);
       dot(-3,13,.65,'#9c5737')
     });
     post(5,66);post(23,72);
     line([23,60,[37,74,44,55]],'#a15732',1.8);
     dot(67,63,30,'#2181a671',6.5,-.04);
     dot(66,61,25,'#22699f78',5,-.05);
     line([62,10,62,53],'#a25a37',3.5);flag(62,14,.77,rose);
     // Single blue-and-cream lugsail and a small blue jib.
     const sail=[59,10,[44,34,36,42],59,45];
     shape(sail,v(10,47,'#fffef1','#ffedc0','#dc9243'),'#f8fff9',1.5);
     c.save();path(sail);c.clip();
     for(let i=0;i<3;i++)line([37,17+10*i,[48,22+10*i,61,19+10*i]],"#288bda",5);
     c.restore();
     shape([65,13,[86,28,90,42],[80,46,65,42]],u(65,90,'#c0fbff','#e3f8ff','#ffffff','#99dcef'),'#fffbd8',1.2);
     star(75,34,6);
     shape([33,47,[64,53,97,45],[91,57,86,62],[66,70,45,64],[40,60,33,47]],v(47,66,'#fff1a2','#f19836','#bc4043'),'#873841',1.2);
     line([33,46,[57,54,97,44]],'#833540',4.3);
     line([33,45,[57,53,97,43]],'#ffe691',2.9);
     line([41,57,[67,63,91,55]],teal[1],3.8);
     for(let i=0;i<3;i++){dot(53+i*12,59,3.5,'#ffeeb4');dot(53+i*12,59,2.27,'#3e639a')}
     line([43,65,[70,69,87,62]],'#d7ffffd0',2.5);
     if(stage>=5||night){gold(60,50,2.9);if(night)glow(60,50,19,'#ffe078cb','#ffe37635')}
   }
   function gazebo(){
     base(50,88,50);
     const wet=stage>=2;
     // Marble steps, basin and the rear pair of columns.
     dot(50,84,41,'#9e6952',12.4);
     dot(50,81,41,u(9,91,'#ceb4a6','#fff7bc','#ebaf83'),12.1);
     dot(50,79,38,'#fff8d1',11.6);
     dot(50,79,35,'#ca8865',10.5);
     dot(50,78,34,wet?v(70,88,'#30bce2','#92f8ff','#3fd1e4'):'#f3c987',9.5);
     function post(i,b){
       line([i,b,i,34],u(i-4,i+4,'#ffda87','#fffde6','#ffc782','#ca7e46'),8);
       line([i-4,b,i+4,b],'#995435',4.4);
       line([i-4,b-2,i+4,b-2],'#e89038',4.7);
       line([i-3.5,b-5,i+3.5,b-5],'#ffeb92',3.1);
       line([i-4,39,i+4,39],'#ffcc54',4)
     }
     post(31,70);post(69,70);
     if(wet){
       for(const j of [-1,1]){
         line([50,59,[50+13*j,53,50+14*j,77]],'#e9ffff',1.7);
         dot(50+j*12,78,4.2,'#ebffff',1.2)
       }
     }
     dot(50,79,11,'#986136',3.3);dot(50,77,10,'#ffe28c',3.5);
     line([50,77,50,61],u(45,55,'#e88737','#fff5bb','#ffb148'),9);
     shape([35,60,[39,76,61,76,65,60]],u(35,65,'#ffc34d','#fff399','#c2812e'));
     dot(50,60,15.5,'#fdedaf',4);
     dot(50,60,12,wet?'#2ebcdd':'#eba960',3.1);
     if(wet){
       line([48,59,[45,44,41,51]],'#e3ffff',1.6);
       line([52,59,[55,42,60,50]],'#9bf6ff',2);
       dot(50,54,2.5,'#8deaff',7);dot(50,53,1.2,'#ffffff',3.7);
       if(night)glow(50,60,30,'#cbffffa6','#93fffb40')
     }
     post(17,82);post(83,82);
     dot(50,37,42,'#704383',7.7);
     dot(50,36,41,'#fdce55',6.6);
     // Rounded, overlapping petals make a quilted roof.
     const p=grape;
     for(let k=4;k>=0;k--)for(const j of k?[-1,1]:[1]){
       const i=k*j,b=43-k*k*.63,d=50+i*9.2;
       shape([50,10,[50+i*9,13,d+9,28,d+8,b-6],[d+7,b+2,d-7,b+2,d-8,b-6],[d-8,26,50+i*9,12,50,10]],
         u(d-8,d+8,p[2],i>1?p[1]:p[0],p[1],p[2]),p[2],.5)
     }
     line([50,15,50,8],'#f7ac36',3);
     for(let k=0;k<6;k++){
       const a=TAU*k/6;
       pearl(50+5.1*Math.cos(a),9+4.2*Math.sin(a),3.4,'#fff8e9','#ff8bb4')
     }
     gold(50,9,4.1);
     // Cascades of wisteria, gradually flowering as families return.
     for(const j of [-1,1]){
       for(let k=0;k<7;k++){
         const i=50+j*(22+2.7*k),b=39-.9*k;
         dot(i,b,4.9,k%2?'#65ab37':'#a3d834',2.4,k%2?.64:-.52);
         if(stage>2&&k%2===0){
           const n=(k===4?5:k===2?2:3)+(stage>6?2:0);
           for(let l=n-1;l>=0;l--)pearl(i+(l%2?.8:-.5),b+3+l*2.3,2.9-l*.17,l%2?'#f7b0ff':'#bd92ff','#773cb1');
         }
       }
       if(stage>3)line([50+j*31,67,[50+j*25,60,50+j*39,55,50+j*29,48]],'#7daa41',1.85);
       plant(50+j*35,86,1.23);
       plant(50+j*24,91,.93)
     }
   }
   function fountain(){
     const wet=stage>=2;
     base(50,92,48);
     // The village well. Each sandstone course has its own staggered joints.
     dot(50,86,42,'#94513d',14);
     dot(50,84,42,u(9,91,'#d98e55','#ffe6a9','#cf834e'),13);
     dot(50,82,40,'#ffe9af',12);
     for(let k=1;k>=0;k--){
       const b=68+8*k;
       dot(50,b+8,37,'#9b6247',12);
       shape([13,b,13,b+8,[49,b+33,87,b+8],87,b],u(13,87,'#bf7b57','#ffe5b3','#f8c291','#b17045'));
       for(const p of k?[.47,1.33,2.03,2.79]:[.14,.9,1.73,2.52,3.1]){
         const a=50+37*Math.cos(p),d=b+12*Math.sin(p);
         line([a,d,a,d+7],'#aa734d',1.65);
         line([a+1.1,d,a+1.1,d+6],'#fee8b2',.8)
       }
     }
     dot(50,69,40,'#a25d40',13.3);
     dot(50,67,40,u(10,90,'#efa75d','#ffe58a','#e19552'),13);
     dot(50,64.5,40,'#fff3c0',12.9);
     dot(50,64.5,32,v(53,76,'#8a4738','#643243','#301d31'),9.6);
     if(wet){
       dot(50,66,31.2,v(58,76,'#23aff9','#15d4f1','#88f9fb'),8.6);
       glow(49,62,29,'#c5fcffff','#83f5ff7a',.59);
       for(let j=0;j<2;j++)line([34+j*4,68,[46,75-j*3,64-j*2,68]],'#fffcdc',1.2)
     }else{
       dot(50,69,21,'#683d35',4.3);
       line([38,68,45,70,51,69,57,71],'#39202d',1.2)
     }
     for(const i of [20,80]){
       line([i,31,i,65],'#743521',8.5);
       line([i,31,i,64],u(i-3,i+3,'#e88a3d','#ca6635','#9a4527'),7);
       line([i,59,i,62],'#ffba4d',9.4);
       line([i-3,59,i+3,59],'#ffe995',1.1)
     }
     // Wooden hand crank, coil and lifted pail.
     line([12,42,89,42],'#6c3531',5.4);
     line([12,41,89,41],'#d68c48',2.8);
     line([89,42,91,52,96,52],'#874127',3.6);
     for(let i=0;i<5;i++)line([33+i*2.5,38,34+i*2.5,44],i%2?'#e2973c':'#ffe086',2.5);
     gold(90,42,3.2);gold(96,51,2.6);gold(12,42,3);
     line([40,42,40,wet?46:51],'#ffcf68',2.1);
     local(40,wet?57:62,1,()=>{
       line([-8,-5,[-8,-14,8,-14,8,-5]],'#f3ae44',1.8);
       shape([-9,-7,9,-7,6,5,[0,8,-6,5]],u(-9,9,'#ff953f','#ffe58a','#d76e2e'),'#7d4129',.8);
       for(let i=-1;i<=1;i++)line([i*5,-5,i*3.5,4],i?'#b66224':'#ffe598',1);
       dot(0,-7,9.7,'#ffe077',3);dot(0,-7,7,wet?'#72effe':'#8d462c',2.1);
       line([-7,1,[0,3,7,1]],teal[2],3)
     },-.15);
     // Copper-edged scalloped shingles and the carved wishing star.
     for(const s of [-1,1]){
       c.save();c.translate(50,0);c.scale(s,1);
       line([12,23,28,39],'#883325',4);
       shape([0,6,[18,17,26,25,47,26],45,34,[32,37,9,28,0,20]],v(7,35,'#b4582d','#7d3228'));
       const p=s>0?['#8efde5','#1bb3c2','#19569c']:teal;
       for(let j=2;j>=0;j--)for(let i=0;i<5;i++){
         const a=i*9.1,b=4+j*5+i*3.95-i*i*.16,t=8-i;
         shape([a,b,a+9,b+3,a+11,b+t+5,[a+8,b+t+10,a-1,b+t+5]],
           v(b,b+t+7,p[0],p[1],p[2]),p[2],.4)
       }
       line([0,14,[18,24,27,35,46,33]],'#99432b',5.6);
       line([0,12,[18,22,27,33,46,31]],'#efa144',4.2);
       line([0,11,[18,21,28,32,46,30]],'#ffeb8c',1.45);
       gold(46,30,3.3);
       c.restore()
     }
     gold(50,5,4.2);
     dot(50,23,12.4,'#863f2c');dot(50,22,11.45,u(40,61,'#ffa428','#fff7b3','#eda318'));dot(50,22,9.9,'#25599e');
     star(50,22,8.7);
     if(wet){
       glow(59,55,22,'#8dffffcc','#70e6ff53');
       for(const j of [-1,1]){
         line([59,68,[58+j*2,42,60+j*12,48,60+j*12.1,60]],'#32cbf5',3.6);
         line([59,68,[58+j*2,42,60+j*12,48,60+j*12.1,60]],'#b0ffff',2);
         dot(60+j*12,64,1.6,'#baffff',2.3);
         dot(60+j*11,69,3.8,'#cdffff',1.6)
       }
       dot(59,52,2.3,'#fffeda',8);star(59,47,6.5);
       for(const [a,b,r] of [[13,51,3.8],[74,41,3.4],[49,65,2.8],[90,78,3.2],[93,15,2.8],[31,7,2.8]]){
         glow(a,b,r*3.1,'#fff490d2','#fff88956');star(a,b,r)
       }
     }
     plant(17,91,1.17);plant(29,97,.78);plant(82,94,1.15);
     for(const [a,b,r] of [[38,97,3.4],[9,94,3.5],[22,99,3]]){
       dot(a,b+1,r,'#9a6639',r*.55);pearl(a,b,r,'#fff8cc','#d99369',r*.63)
     }
     // The white letter and its blue thread from the first postcard.
     local(59,92,1,()=>{
       dot(0,7,17,'#8c492d66',3.7);
       for(const s of [-1,1]){
         c.save();c.scale(s,1);
         shape([8,-4,[15,-2,16,-5,21,-9],[22,-6,20,-3,18,-2],21,-3,[21,0,18,2,15,2],18,2,[17,6,11,5,10,4]],v(-6,5,'#ffffff','#fffdfb','#c6e5ff'),'#8d6146',.8);
         c.restore()
       }
       shape([-11,-7,11,-7,11,7,-11,7],v(-7,7,'#fffdea','#ffe3ac'),'#a95336',1.3);
       line([-10,-6,0,2,10,-6],'#e7a548',1.4);
       pearl(0,1,3.7,'#ff6072','#be2743');
       line([12,-4,[17,0,12,4,16,6],[21,9,23,2,18,5],[16,7,19,11,25,7]],'#3b86ea',1.9)
     },.14)
   }
   const kinds={cottage:()=>cottage(false),cottage2:()=>cottage(true),mill,tower,gazebo,bakeryCart,fountain,jetty:()=>local(6,3,.93,jetty)};
   kinds[kind]();
   c.restore()
 }
 globalThis.TownCrafts={draw,heights}
})();
