// Village vegetation. Every sprite is one hundred local units across, planted
// just above y=0. Drawing uses only a local seed, never the puzzle random stream.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const spring = ['#fffdb2','#d4f34f','#88ce31','#3d9c3d','#267450','#1b6549'];
  const leaf = ['#e2fe90','#98ea4b','#55c840','#249859','#247956','#226752'];
  const honey = ['#fffbc7','#ffdf69','#efad37','#ce7325','#af5427','#92402a'];
  const apricot = ['#fff3a9','#ffb73e','#f77929','#db4722','#b6352f','#822d36'];
  const dry = ['#fff7b3','#f2df6b','#bfc343','#92a234','#70903f','#61783e'];
  const rose = ['#fff6e8','#ffccd1','#ff94ae','#f46491','#cb4e7a','#994673'];
  const pink = ['#fffbf0','#ffe1e3','#ffb4bc','#ff749d','#e95d99','#a54279'];
  const fir = ['#ebff94','#b8eb5e','#68c85a','#31a16a','#247c64','#165c52'];
  const fruit = ['#fffdd6','#feabc7','#ff5a82','#ff3455','#c9324c','#a42d40'];
  const grapes = ['#f9ddff','#d7acff','#aa75fa','#8c4de3','#613ab1','#443485'];

  function draw(c,kind,x,y,width,stage=3,season=0,seed=0) {
    if (!c || !(width>0)) return;
    let state=Math.imul(seed|0,2654435761) ^ 98173;
    const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const jitter=n=>(rand()*2-1)*n;
    const early=stage<2,autumn=season===2;
    const light=autumn?honey:early?dry:season===1?leaf:spring;
    const shade=autumn?apricot:early?spring:season===3?fir:leaf;
    const petals=autumn?['#ff9852','#ffe878','#ffedef']:['#fffdf0','#ff89ae','#ffc43c','#ba8afa'];
    const stalk=early?'#95762f':'#437d39';
    const direction=rand()<.5?-1:1;

    c.save();c.translate(x,y);c.scale(width/100,width/100);
    c.lineJoin=c.lineCap='round';

    function grad(x,y,X,Y,...stops){
      const g=c.createLinearGradient(x,y,X,Y);
      stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
    }
    function fill(col){
      c.fillStyle=col;c.fill()
    }
    function oval(x,y,w,h,col,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);fill(col)
    }
    function stroke(col,w,...pts){
      c.beginPath();c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.strokeStyle=col;c.lineWidth=w;c.stroke()
    }
    function poly(col,...pts){
      c.beginPath();c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.closePath();fill(col)
    }
    function ground(rx=46){
      c.save();c.translate(1,-9);c.scale(rx,8.8);
      const g=c.createRadialGradient(0,0,.05,0,0,1);
      g.addColorStop(0,'#39221e99');g.addColorStop(.72,'#4e3c2559');g.addColorStop(1,'#50392b00');
      oval(0,0,1,1,g);c.restore()
    }
    // Plump forms with a soft sky light on the upper left.
    const hues=new Map();
    function puff(x,y,w,h,p,shine=false){
      c.save();c.translate(x,y);c.scale(w,h);
      let g=hues.get(p);
      if(!g){
        g=c.createRadialGradient(-.33,-.58,.03,-.2,-.32,1.45);
        g.addColorStop(0,p[1]);g.addColorStop(.42,p[2]);g.addColorStop(.78,p[3]);g.addColorStop(1,p[4]);
        hues.set(p,g)
      }
      oval(0,0,1,1,g);
      if(shine)oval(-.35,-.53,.23,.108,p[0]+'bc',-.42);
      c.restore()
    }
    function floret(x,y,r,col,angle=0){
      oval(x,y+r*.27,r*.94,r*.87,'#75333b35');
      for(let i=0;i<5;i++){
        const a=angle+i*TAU/5;
        oval(x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.54,r*.48,r*.41,col,a)
      }
      oval(x,y,r*.37,r*.36,'#db7922');
      oval(x-.05*r,y-.09*r,r*.31,r*.28,'#ffdb42');
      oval(x-.15*r,y-.19*r,r*.13,r*.1,'#fff6a5')
    }
    function tuft(x,y,size,p=shade){
      for(let i=-1;i<=1;i++){
        const h=size*(.8+rand()*.26),a=i*.78+jitter(.16);
        const dx=x+Math.sin(a)*h*.7,dy=y-Math.cos(a)*h*.66;
        oval(dx,dy,h*.32,h*.77,grad(dx,dy-h*.74,dx,y,p[1],p[3],p[5]),a);
        oval(dx-.07*h,dy-.25*h,h*.06,h*.28,p[0]+'ab',a+.1)
      }
    }
    function mushroom(x,y,s){
      oval(x,y,s*.73,s*.22,'#60262044');
      oval(x,y-s*.5,s*.38,s*.58,grad(x,y,x,y-s,'#fff9bc','#fffcec','#c98768'));
      puff(x,y-s,s*.94,s*.61,fruit);
      oval(x-.34*s,y-1.23*s,.22*s,.16*s,'#fff4e5',-.25);
      oval(x+.36*s,y-1.1*s,.14*s,.15*s,'#fff4e5')
    }
    function feet(w){
      oval(0,-8,w*.9,4,'#3c311e70');
      for(let i=0;i<12;i++){
        const x=jitter(w*.77),y=-7+jitter(3);
        oval(x,y,1.5+rand()*3,1+rand()*1.2,rand()<.5?shade[3]:light[2],jitter(.5))
      }
      tuft(-w*.53,-7,7);tuft(w*.56,-9,6,light);
      if(!early)floret(w*.5,-13,2.8,'#ffffec');
      if(rand()<.5){
        mushroom(-w*.55,-6,5.6);mushroom(-w*.32,-5,3.7)
      }else{
        for(let i=0;i<3;i++)floret(-w*.65+i*4,-9+jitter(2),2.3+rand()*.5,petals[i])
      }
    }

    // Irregular overlapping cushions and short paired brush marks give each
    // canopy its own silhouette, even among trees planted in rows.
    function crown(x,y,r,p,speckles=true) {
      const a=jitter(.19);
      puff(x,y,r,r*.92,p);
      for(let j=0;j<6;j++){
        const b=a+j*TAU/6,dx=Math.cos(b),dy=Math.sin(b);
        const n=r*(.37+rand()*.1),X=x+dx*r*.72,Y=y+dy*r*.63;
        puff(X,Y,n,n*.96,p);
      }
      puff(x-r*.07,y-r*.16,r*.84,r*.76,p);
      if(!speckles)return;
      for(let j=0;j<9;j++){
        const angle=j*2.39+a,offset=(j+rand())/12;
        const X=x+r*offset*Math.cos(angle),Y=y-r*.13+r*offset*Math.sin(angle),d=r*(.065+rand()*.066);
        const col=rand()<.66?p[0]+'a0':p[4]+'56';
        oval(X-d*.65,Y,d,d*.57,col,.62);
        oval(X+d*.58,Y-d*.1,d*.8,d*.52,col,-.79)
      }
      oval(x-r*.41,y-r*.68,r*.24,r*.075,p[0]+'9f',-.38)
    }
    function tree(bloom){
      ground();
      const a=bloom?pink:light,b=bloom?rose:shade;
      const lean=direction*(1+rand()*5);
      const slant=jitter(5);
      if(bloom)for(let i=0;i<22;i++)oval(jitter(40),-8+jitter(5.9),1.5+rand()*1.4,1,pink[i%4],jitter(.52));
      puff(1,-58,37,24,b);
      const wood=grad(-9,0,11,0,'#713d2b','#e49b4e','#b86b36','#613029');
      for(const side of [-1,1]){
        stroke('#663627',7,lean,-24,side*13,-38,side*23,-55);
        stroke('#c77b41',4,lean,-25,side*13-1,-39,side*22-1,-54)
      }
      c.beginPath();c.moveTo(-16,-7);
      c.bezierCurveTo(-5,-18,lean-9,-37,lean-4,-57);
      c.lineTo(lean+7,-56);c.bezierCurveTo(lean+6,-26,7,-17,16,-8);
      c.quadraticCurveTo(0,-5,-16,-7);fill(wood);
      stroke('#81442a',1.4,lean-1,-40,1,-18,-1,-12);
      stroke('#ffc872',1.55,-10,-10,-6,-15,-5,-23);
      oval(3,-22,2.7,4.6,'#efa157',-.2);oval(3,-22,2,3,'#80422c',-.2);
      feet(35);
      const isTall=bloom?0:5;
      crown(-23,-56+slant,19,b);crown(22,-55-slant,21,b);
      crown(14,-73-isTall-slant,21,a);crown(-18,-73-isTall+slant,22,a);
      crown(lean,-83-isTall+jitter(2),22,a);
      crown(-6,-56,20,bloom?pink:shade);crown(11,-61,16,a);
      // Small butterflies, flowers and the occasional pair of acorns.
      if(bloom){
        for(let i=0;i<34;i++){
          const t=i*2.4,k=Math.sqrt((i+.3)/34);
          const X=-1+k*39*Math.cos(t)+jitter(2),Y=-69+k*28*Math.sin(t)+jitter(2);
          floret(X,Y,1.9+rand()*2.35,i%3?'#fff2e8':'#ff6e9a',t);
        }
      }else{
        for(let i=0;i<6;i++){
          const X=i*12-30+jitter(3),Y=-56+jitter(9);
          if(rand()<.56){
            puff(X,Y,2.65,3.35,honey,true);
            oval(X,Y-2,3,2,'#955632');
            stroke('#744831',1.25,X,Y-3,X+.65,Y-5)
          }else floret(X,Y,2.7,'#fffce4')
        }
      }
    }
    function pine(){
      ground(42);
      stroke('#794529',12,0,-11,0,-65);
      stroke('#ce8243',4,-2,-11,-2,-50);
      feet(30);
      const sun=early?dry:autumn?honey:season===1?leaf:fir;
      const cool=early?spring:autumn?apricot:fir;
      const sweep=direction*(1+rand()*3);
      for(let i=0;i<4;i++){
        const r=43-i*7.7,y=-22-i*23,x=sweep*i/3,top=y-r*.59-34;
        // Rounded fir boughs splay outward at the tips. Lower branches sit
        // beneath the illuminated skirt of the next tier.
        c.beginPath();c.moveTo(x,top);
        c.bezierCurveTo(x-9,top+9,x-r*.8,y-23,x-r,y-r*.27);
        c.bezierCurveTo(x-r*1.05,y-r*.035,x-r*.65,y,x,y);
        c.bezierCurveTo(x+r*.55,y,x+r*1.1,y-r*.04,x+r,y-r*.27);
        c.bezierCurveTo(x+r*.8,y-23,x+10,top+9,x,top);
        fill(grad(x-r*.65,top+11,x+r*.55,y,sun[1],sun[3],cool[5]));
        for(let j=0;j<7;j++){
          const k=[-3,3,-2,2,-1,1,0][j];
          const centre=x+k*r*.273,base=y-.025*r-k*k*r*.022+jitter(1.3);
          const q=r*(.22+rand()*.025),peak=top+(i===3?0:4)+(k*k)*.46;
          c.beginPath();c.moveTo(x,peak);
          c.bezierCurveTo(x-4,peak+10,centre-q*.88,base-q*1.7,centre-q*.94,base-q*.81);
          c.bezierCurveTo(centre-q,base+q*.41,centre+q,base+q*.25,centre+q,base-q*.81);
          c.bezierCurveTo(centre+q*.84,base-q*1.57,x+5,peak+10,x,peak);
          fill(grad(centre-q*.3,base-q*3.1,centre+q*.89,base+.3,
            k<1?sun[1]:sun[2],k<1?sun[2]:cool[3],cool[4],cool[5]));
          const Y=base-q*(1.1+rand()*.57);
          oval(centre-q*.48,Y,q*.13,q*.42,sun[0]+'70',k*.16+.38);
          if(i<3&&k&&rand()<.12){
            oval(centre,base-q*.27,2.3,3.8,'#7a472b',-.13);
            oval(centre-.6,base-q*.38,1.7,1.6,'#de9857')
          }
        }
        if(i===3){
          c.beginPath();c.moveTo(x-1,-134);
          c.quadraticCurveTo(x-4,-124,x-12,-112);
          c.quadraticCurveTo(x-10,-106,x-6,-109);
          c.quadraticCurveTo(x-1,-100,x+5,-111);
          c.quadraticCurveTo(x+13,-105,x+11,-113);
          c.quadraticCurveTo(x+5,-123,x+2,-134);
          c.quadraticCurveTo(x,-137,x-1,-134);
          fill(grad(x-5,-132,x+9,-109,sun[0],sun[1],sun[2],sun[3]));
          oval(x-3,-122,1.2,4,sun[0],.36)
        }
      }
    }
    function shrub(){
      ground();
      const lift=jitter(2);
      crown(1,-34+lift,20,shade);crown(23,-25,18,light);crown(-23,-24,19,light);
      crown(2,-21,16,shade,false);
      for(let i=0;i<10;i++){
        const x=jitter(32),y=-28+jitter(11);
        if (i%3===0){
          puff(x,y,3.4,3.6,fruit,true);puff(x+4,y-1,3,3,fruit,true)
        }else floret(x,y,3+rand()*2.4,petals[i%petals.length],jitter(1))
      }
      tuft(-31,-7,6,shade);tuft(26,-8,7,light);
      mushroom(-20,-5,6);mushroom(-13,-4,3.4)
    }
    function rocks(){
      ground();
      function boulder(x,y,w,h){
        const col=early?['#fff1ca','#edc28f','#cb9572','#a97959','#805c4d']:
          ['#fff2df','#dbd0c5','#ada8aa','#90838a','#77636b'];
        const peak=x+jitter(w*.35),top=y-h;
        oval(x,y,w*.95,h*.145,'#38212c49');
        poly(grad(x,top,x+w*.18,y,col[1],col[2],col[3]),x-w,y-h*.3,x-w*.71,top+h*.27,peak,top,
          x+w*.68,top+h*.11,x+w,y-h*.32,x+w*.85,y-h*.06,x-w*.32,y+h*.05,x-w*.93,y-h*.05);
        poly(grad(x-w*.7,top,x+w*.12,y,col[0],col[1],col[2]),x-w*.71,top+h*.27,peak,top,
          x+w*.68,top+h*.11,x+w*.34,top+h*.37,x-w*.26,top+h*.46);
        poly(grad(x+w*.5,top,x+w,y,col[2],col[3],col[4]),x+w*.68,top+h*.11,
          x+w,y-h*.32,x+w*.85,y-h*.06,x+w*.23,y-h*.025,x+w*.34,top+h*.37);
        stroke(col[0],1,x-w*.7,top+h*.27,peak,top+.4,x+w*.57,top+h*.09);
        for(let i=0;i<8;i++)oval(x+jitter(w*.51),y-h*(.18+rand()*.25),w*.055,h*.023,i%2?col[1]:col[3],-.33)
      }
      tuft(34,-19,11,shade);boulder(4,-15,31,42);boulder(-25,-9,18,26);
      boulder(27,-9,18,20);boulder(3,-6,11,10);
      for(let i=0;i<10;i++){
        const x=12+jitter(13);
        puff(x,-49+jitter(3),3+rand()*3,2+rand()*2,shade)
      }
      tuft(-34,-9,6);tuft(15,-6,6,light);
      floret(15,-12,3.1,petals[0]);floret(20,-17,2.2,petals[1])
    }
    function wheat(){
      ground();
      // Three staggered rows, each ear with its own lean and awns.
      for(let row=0;row<3;row++){
        const foot=-24+row*8;
        stroke('#915432',7,-34,foot,34,foot);stroke('#c18147',3,-34,foot-2,34,foot-2);
        for(let i=0;i<8;i++){
          const x=-32+i*9+jitter(1.8),y=foot+jitter(2),h=22+rand()*13-row*3;
          const a=direction*.095+jitter(.17);
          c.save();c.translate(x,y);c.rotate(a);
          stroke('#99662d',1.4,0,0,0,-h);
          for(let j=0;j<2;j++){
            const d=j*2-1;
            c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(d*2,-14,d*8,-15);
            c.quadraticCurveTo(d*5,-11,0,-1);fill(grad(0,0,0,-15,stalk,'#c4ce41','#ffec6a'))
          }
          for(let j=0;j<3;j++){
            const Y=-h+j*4;
            for(const d of [-1,1]){
              stroke('#ffe9a4',.63,d*2,Y,d*4,Y-5);
              oval(d*1.52,Y,1.9,3.5,d<0?'#d98019':'#aa6322',d*.52);
              oval(d*1.52-.22,Y-1,1.7,3,d<0?'#fff084':'#ffbd31',d*.52)
            }
          }
          oval(0,-h-2,1.5,3.1,'#ffe25d');c.restore()
        }
      }
      tuft(-32,-6,5,shade);tuft(34,-6,4,light)
    }
    function vine(){
      ground();
      for(const y of [-27,-51]){
        stroke('#804020',6,-40,y,40,y);stroke('#f5ad5b',2,-40,y-1.4,40,y-1.4)
      }
      for(const x of [-32,32]){
        stroke('#824b31',9,x,-9,x,-55);stroke('#d6934c',6,x-1,-9,x-1,-56);
        stroke('#efb970',1.6,x-2,-10,x-2,-54);
        oval(x,-56,4.5,2.4,'#fcc881');oval(x,-56,2,1,'#b87544');
        stroke('#704321',2.4,x-4,-48,x+5,-51);tuft(x-2,-7,6,light)
      }
      stroke('#64402a',3,-26,-10,-29,-20,-22,-34,-26,-38,-16,-53,29,-52);
      for(let i=0;i<6;i++)crown(-34+i*13.5,-49+jitter(3),10,i%2?light:shade,false);
      for(let i=0;i<4;i++){
        const X=-24+16*i,Y=-41+jitter(3);
        for(let row=2;row>=0;row--)for(let j=0;j<3-row;j++){
          const x=X+(j-1+row*.5)*5,y=Y+row*5;
          puff(x,y,3.8,4.2,grapes,true)
        }
        const a=jitter(.75);
        oval(X-3,Y-4.7,6,3.2,grad(X-7,Y-9,X,Y,light[1],shade[3],shade[5]),a);
        stroke(light[0]+'aa',.6,X-3-3*Math.cos(a),Y-4.7-3*Math.sin(a),X-3+3*Math.cos(a),Y-4.7+3*Math.sin(a))
      }
      floret(-27,-11,3,petals[0]);floret(27,-7,3,petals[1])
    }
    switch(kind){
      case 'oak':tree(false);break;
      case 'blossom':tree(true);break;
      case 'pine':pine();break;
      case 'shrub':shrub();break;
      case 'rock':rocks();break;
      case 'wheat':wheat();break;
      case 'vine':vine();break;
    }
    c.restore()
  }
  globalThis.TownGroves={draw};
})();
