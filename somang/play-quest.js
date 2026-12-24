// How 마왕을 찾아서 looks on a graphics card: islands hanging in the air, seen
// from a corner, with everything that stands on them shaped in three
// dimensions (play-field.js). The rules and the flat picture are in
// play-tower.js.
globalThis.PlayQuest=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/quest3d.bin?v=fluff1'],TAU=Math.PI*2,hyp=Math.hypot;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // Five lands: a meadow in the morning, a harbour at noon, ruins in the late
 // sun, a temple above the clouds, and the demon's land at night.
 const AIR=[
   {kind:6,low:-7,hi:'#ffffff',lo:'#5ab4f4',sun:dir(-.42,.74,-.38),sunCol:mul(lin('#ffe9bc'),2.1),skyCol:mul(lin('#9fd0f4'),.74),lowCol:mul(lin('#8fc4a0'),.5),fog:mul(lin('#cfe9f6'),.95),lampK:.7,props:[['tree',1.0],['pine',.9],['bloom',.9],['tree',.8]],small:['flora','florb','florc','grass'],grade:{sat:1.12,shade:[0,.010,.02],sun:[.02,.016,0]}},
   {kind:7,low:-1.5,hi:'#4fd6d0',lo:'#0f6fa4',sun:dir(-.38,.80,-.36),sunCol:mul(lin('#fff0c4'),1.75),skyCol:mul(lin('#8fd0f4'),.72),lowCol:mul(lin('#6fc0c8'),.5),fog:mul(lin('#a9e0ec'),.9),lampK:.7,props:[['palm',1.0],['palm',.85],['column',.8],['stones',1.2]],small:['stones','grass'],grade:{sat:1.12,shade:[0,.014,.02],sun:[.02,.014,0]}},
   {kind:6,low:-7,hi:'#c9a4ec',lo:'#7a80f0',sun:dir(-.60,.56,-.34),sunCol:mul(lin('#ffc684'),2.4),skyCol:mul(lin('#b4b0dc'),.60),lowCol:mul(lin('#d08a5a'),.52),fog:mul(lin('#f0b482'),.8),lampK:.8,props:[['obelisk',.9],['cactus',.9],['palm',.9],['column',.8]],small:['cactus','stones'],grade:{sat:1.08,shade:[.018,0,.025],sun:[.03,.012,-.01]}},
   {kind:6,low:-6,hi:'#d9c2f6',lo:'#6a6fdc',sun:dir(-.40,.72,-.46),sunCol:mul(lin('#ffe6e0'),1.75),skyCol:mul(lin('#b0b4ff'),.80),lowCol:mul(lin('#a89cf0'),.6),fog:mul(lin('#d4ccff'),.9),lampK:.9,props:[['column',1.0],['crystal',.9],['column',.8],['bloom',.9,[.72,.70,1,.45]]],small:['florc','florb'],grade:{sat:1.12,shade:[.006,0,.03],sun:[.022,.008,.012]}},
   {kind:8,low:-6.5,hi:'#ff6a1a',lo:'#200808',sun:dir(-.44,.74,-.40),sunCol:mul(lin('#c8b0ff'),1.10),skyCol:mul(lin('#8a70c8'),.52),lowCol:mul(lin('#ff5a1a'),.55),fog:mul(lin('#7a2a24'),.85),lampK:1.35,night:1,props:[['spire',.9],['deadtree',.9],['ember',1.0],['spire',.7]],small:['ember'],grade:{sat:1.14,shade:[.004,0,.03],sun:[.03,.004,.0]}}
 ];
 const FOE={slime:['slime',.62,'hop'],crab:['crab',.60,'side'],jelly:['jelly',.62,'float'],cactus:['cactling',.60],imp:['thief',.50],cloud:['cloudy',.62,'float'],ghost:['ghosty',.62,'float'],bat:['bat',.56,'fly'],drake:['drake',.60],'g-foe0':['grunt',.52],'g-foe1':['spear',.52],'g-foe2':['beetle',.60],'g-foe3':['shielder',.52],'g-foe4':['wolf',.62]};
 const LORD={'g-king':[['brute',.72]],queen:[['queen',.92]],sheriff:[['sheriff',.95]],thunder:[['thunder',.95,'float']],dragon:[['dragon',.74],['king',.68],['king',.80]]};
 const ITEM={mul:['star',.62,.42],key:['gkey',.95,.12],shield:['shieldq',.92,.12],bomb:['bombq',.90,0],box:['crate-luck',.56,0],chest:['chest',1.05,0]};

 function create(o){
   const {m,P,light,fx,FONT}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const A=AIR[P.land],K=light.KIND,air=light.air(220),L=m.stage,yaw=o.YAW,face=-yaw,turns=new Map(),pt=o.point;let t=0,last=0,dead=[];
   const FAR=A.fog.map(v=>Math.min(1,v**(1/2.2)));
   const at=new Map(L.cells.map(c=>[c.x+','+c.y,c])),dice=(x,y,k=0)=>{const v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
   const turn=(q,dx,dz,k=.22,free=true)=>{let to=Math.atan2(-dx,-dz);if(!free){let d=(to-face)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;to=face+Math.max(-.85,Math.min(.85,d))}let a=turns.get(q);if(a===undefined)a=to;let d=(to-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;a+=d*k;turns.set(q,a);return a};
   // What stands around the way: far islets with trees and ruins, lower down.
   const far=[];{const xs=L.cells.map(c=>c.x),ys=L.cells.map(c=>c.y),x0=Math.min(...xs)-5,x1=Math.max(...xs)+5,y0=Math.min(...ys)-4,y1=Math.max(...ys)+6;
     for(let i=0;i<260&&far.length<15;i++){const x=x0+Math.floor(dice(i,1)*(x1-x0+1)),y=y0+Math.floor(dice(i,2)*(y1-y0+1));if(L.cells.some(c=>Math.abs(c.x-x)<3&&Math.abs(c.y-y)<3)||far.some(f=>Math.abs(f.x-x)<4&&Math.abs(f.y-y)<4))continue;
       const infront=L.cells.some(c=>c.x<=x+1&&c.y>=y-1&&hyp(c.x-x,c.y-y)<3.2);far.push({x,y,h:P.land===1?-1.0:-(infront?3.6:2.4)-dice(i,3)*1.6,p:A.props[Math.floor(dice(i,4)*A.props.length)],n:1+Math.floor(dice(i,5)*3),b:dice(i,6)*TAU,low:infront})}}
   const words=[],say=(s,x,y,size,col='#ffffff',edge='#0b1430',a=1,plate=null)=>words.push([String(s),x,y,size,col,edge,a,plate]);
   function letters(c){
     c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
     for(const [s,x,y,z,col,edge,a,plate] of words){c.globalAlpha=a;c.font='700 '+z.toFixed(1)+'px '+FONT;
       if(plate){const w=Math.max(z*1.25,c.measureText(s).width+z*.62),h=z*1.18;c.fillStyle='#0a1024b0';c.beginPath();c.roundRect(x-w/2-1.6,y-h/2+1.4,w+3.2,h+1.6,h/2);c.fill();const g=c.createLinearGradient(0,y-h/2,0,y+h/2);g.addColorStop(0,plate[0]);g.addColorStop(1,plate[1]);c.fillStyle=g;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h/2);c.fill();c.lineWidth=1.3;c.strokeStyle='#ffffffb0';c.stroke();c.lineWidth=Math.max(2,z*.13);c.strokeStyle=edge;c.strokeText(s,x,y+z*.04);c.fillStyle='#fff';c.fillText(s,x,y+z*.04);continue}
       c.lineWidth=Math.max(2.4,z*.18);c.strokeStyle=edge;c.strokeText(s,x,y+z*.03);const g=c.createLinearGradient(0,y-z*.5,0,y+z*.45);g.addColorStop(0,'#ffffff');g.addColorStop(.4,'#ffffff');g.addColorStop(1,col);c.fillStyle=g;c.fillText(s,x,y)}
     c.globalAlpha=1;words.length=0
   }
   const PLATE={can:['#5fd06a','#1f8a3e'],no:['#ff6a78','#c01c3c'],far:['#7d86a8','#4a5274'],plus:['#58b8ff','#1f6fd0'],star:['#ffc93c','#e07a10'],gate:['#6fe0f0','#1f86b0'],toll:['#c08af0','#6f3cb0']};
   const ring=(x,y,r,c,a,h=0)=>{const [px,py]=pt(x,h+.03,y);light.put(K.RING,px,py,r*62,r*62*o.SP,0,.18,c,a,1)};

   function tile(c){
     const s=o.drop(c),k=dice(c.x,c.y)<.42?1:0,q=c.o>=0?m.objs[c.o]:null,h=s;if(h<-6)return;
     if(q&&LINKS.has(q.t)){
       const along=L.isle[q.a].x!==L.isle[q.b].x,y=along?0:Math.PI/2,i=c.o,v=o.state[i];
       if(q.t==='crack'){const f=v.fall||0;if(f<1.2)F.add('crackt',c.x,h-f*f*5,c.y,{s:1,yaw:Math.floor(dice(c.x,c.y,2)*4)*Math.PI/2,side:f*1.2*(dice(c.x,c.y,1)-.5),ahead:f*.8,burn:Math.max(0,f-.5)});return}
       const up=v.up??1;if(up<=.01){F.add('plank',c.x,h-.95,c.y,{s:.98,yaw:y,burn:-.66,side:.0});return}
       F.add('plank',c.x,h-(1-up)*.95,c.y,{s:1.03,yaw:y,burn:up<.98?-(1-up)*.66:0});if(q.t==='sub'&&!v.gone)F.add('thorns',c.x,h,c.y,{s:1,yaw:y});return
     }
     F.add(c.hall?'stepk':'step'+P.land+k,c.x,h,c.y,{s:1.005,yaw:Math.floor(dice(c.x,c.y,2)*4)*Math.PI/2});
     if(!c.hall&&c.r>=0&&!o.taken(c.x,c.y)&&dice(c.x,c.y,5)<.36){const n=A.small[Math.floor(dice(c.x,c.y,6)*A.small.length)];F.add(n,c.x+(dice(c.x,c.y,7)-.5)*.6,h,c.y+.30+(dice(c.x,c.y,8)-.5)*.2,{s:n==='ember'||n==='cactus'?.26:n==='stones'?.42:.55,yaw:dice(c.x,c.y,9)*6,side:Math.sin(t*1.7+c.x)*.05})}
   }
   const LINKS=new Set(['way','lift','sink','crack','sub']);
   const short=o.short;
   function numbers(r,i,x,y,h,near,can){
     const [px,py]=pt(x,h,y),big=r.t==='boss';
     if(r.t==='foe'||big){const v=m.worth(r),veil=m.twist==='veil',p=near?can?PLATE.can:PLATE.no:m.n*(1+(big?m.edge.boss:m.edge.foe))>v?PLATE.can:PLATE.no,z=big?31:r.big?25:22,a=near?1:.80;say(veil&&!near?'?':short(v),px,py,z,'#fff',p===PLATE.can?'#0d4a20':'#5c0818',a,p);
       if(r.grow){const e=px+z*.72+String(short(v)).length*z*.30,f=py-3+Math.sin(t*5)*3;light.put(K.SHARD,e,f,7,10,0,0,'#ff3a5a',a);light.put(K.GLOW,e,f,14,14,0,0,'#ff3a5a',.5*a)}if(r.zap){const e=py-z*.95;say('÷2',px,e,17,'#ffe45a','#4a2a00',a)}
       if(r.near?.some(b=>!m.isDone(b))){const u=.5+.5*Math.sin(t*4);light.put(K.GLOW,px,py,z*1.6,z*1.1,0,0,'#ff8a2a',.25*u)}
       return}
     if(r.t==='add'||r.t==='pal'){say('+'+short(r.v),px,py,21,'#fff','#0c2c66',near?1:.82,PLATE.plus);return}
     if(r.t==='mul'){say('×'+r.v,px,py,25,'#fff','#6a3000',1,PLATE.star);return}
     if(r.t==='box'){say('?',px,py,22,'#fff','#4a1c80',near?1:.82,PLATE.toll);return}
     if(r.t==='gate'){say(short(r.v),px,py,23,'#fff',m.n>=r.v?'#0d4a20':'#5c0818',1,m.n>=r.v?PLATE.can:PLATE.gate);return}
     if(r.t==='sub'){say('-'+short(r.v),px,py,20,'#fff','#38106a',near?1:.82,PLATE.toll);return}
   }
   function thing(r,i){
     const v=o.state[i];if(v.gone||r.t==='way'||r.t==='lift'||r.t==='sink'||r.t==='crack')return;
     const x=r.x,y=r.y,near=m.near(i),can=near&&!!m.can(i),bob=Math.sin(t*2.4+i*1.7)*.045,mark=o.hint===i;
     if(r.pre!=null&&!m.isDone(r.pre))return;
     if(near&&!o.busy){const c=r.t==='foe'||r.t==='boss'?can?'#6aff8a':'#ff5a6a':'#ffe27a',p=.5+.5*Math.sin(t*3.4+i);ring(x,y,.50+.03*p,c,.55+.25*p)}
     if(mark){ring(x,y,.62+.08*Math.sin(t*6),'#fff2a0',1);const [px,py]=pt(x,1.7+.12*Math.sin(t*6),y);light.put(K.GLOW,px,py,26,26,0,0,'#ffe45a',.8);light.put(K.SHARD,px,py,9,17,Math.PI,0,'#ffd23a',1)}
     if(r.t==='foe'){
       const [n,s0,how]=FOE[r.k]||FOE.slime,s=s0*(r.big?1.34:[.92,1,1.10][r.s||0]),h=how==='float'?.10+Math.sin(t*2.6+i)*.06:how==='fly'?.34+Math.sin(t*5+i)*.06:how==='hop'?Math.abs(Math.sin(t*3.4+i))*.09:0,hx=o.hero.x-x,hz=o.hero.z-y,look=hyp(hx,hz)<2.6;
       const wind=v.wind||0,a=look?turn(r,hx,hz,.12,false):turn(r,Math.sin(yaw)*1,-Math.cos(yaw),.06)+Math.sin(t*.9+i*2)*.004;
       F.add(n,x+Math.sin(t*50)*.03*(v.shake||0),h,y,{s:s*(1+(v.shake||0)*.10),yaw:a,step:t*(how==='fly'?16:3)+i,walk:how==='fly'?-1:.16,ahead:wind*.35,blow:wind?1.6*wind:0,hot:v.hot>0?.5:0,tint:r.zap?[1,.9,.25,.34]:r.grow?[1,.35,.45,.16+.10*Math.sin(t*4)]:undefined});
       if(r.zap&&Math.random()<.10){const [px,py]=pt(x,.5+Math.random()*.4,y);light.put(K.BOLT,px+(Math.random()-.5)*30,py,7,20,Math.random()*6,0,'#ffe45a',1,Math.random()*9)}
       if(r.grow&&Math.random()<.06){const [px,py]=pt(x,.2,y);air.emit({kind:K.MOTE,x:px+(Math.random()-.5)*34,y:py,vy:-34,life:.8,s0:3,s1:1,color:'#ff6a8a',fade:2})}
       numbers(r,i,x,y,h+F.high(n)*s+.34,near,can);return
     }
     if(r.t==='boss')return lord(r,i,v,near,can);
     if(r.t==='gate'||r.t==='door'){const along=L.isle[r.a].x!==L.isle[r.b].x,op=v.open||0;F.add(r.t,x,-op*1.35,y,{s:.98,yaw:along?Math.PI/2:0,burn:op>.6?(op-.6)*2.4:0});if(r.t==='gate'){const [px,py]=pt(x,1.2-op,y);light.put(K.GLOW,px,py,24,24,0,0,'#6fe0ff',.5*(1-op))}if(op<.2)numbers(r,i,x,y,1.58,near,can);if(r.t==='door'&&m.keys()>0&&near){const [px,py]=pt(x,.6,y);light.put(K.GLOW,px,py,40,40,0,0,'#ffe07a',.4+.2*Math.sin(t*5))}return}
     if(r.t==='sub'){numbers(r,i,x,y,.62,near,can);return}
     if(r.t==='pal'){const n=PALS[r.who%8];F.add(n,x,.02,y,{s:.50,yaw:face,step:t*3,walk:.12,blow:r.lock?-.6-.3*Math.sin(t*6):-1.2-.3*Math.sin(t*8)});if(r.lock)F.add('cageq',x,0,y,{s:1.05});numbers(r,i,x,y,r.lock?1.42:1.22,near,can);if(r.lock){const [px,py]=pt(x,.55,y);light.put(K.GLOW,px,py,16,16,0,0,'#ffc83a',.5)}return}
     if(r.t==='lever'){F.add('lever'+(m.isDone(i)?1:0),x,0,y,{s:.95,yaw:face*.6});return}
     if(r.t==='portal')return;
     if(r.t==='add'){F.add('flask'+(r.pic||0),x,.10+bob,y,{s:.95,yaw:t*.9+i});numbers(r,i,x,y,1.02+bob,near,can);return}
     const q=ITEM[r.t];if(!q)return;F.add(q[0],x,q[2]+(r.t==='bomb'||r.t==='chest'||r.t==='box'?0:bob+.05),y,{s:q[1]*(r.t==='bomb'?1+.03*Math.sin(t*8):1),yaw:r.t==='mul'||r.t==='key'||r.t==='shield'?t*1.5+i:face*.7,hot:r.t==='mul'?.12:0});
     const [px,py]=pt(x,.42,y);if(r.t==='mul'){light.put(K.RAYS,px,py,54,54,t*.3,0,'#ffd84a',.55,1);light.put(K.GLOW,px,py,38,38,0,0,'#ffcf3a',.45)}else if(r.t==='chest'||r.t==='key')light.put(K.GLOW,px,py,30,30,0,0,'#ffe07a',.32+.12*Math.sin(t*3+i));
     if(r.t==='bomb'){const [bx,by]=pt(x+.13,.70,y);light.put(K.GLOW,bx,by,12,12,0,0,'#ff9a2a',.9);if(Math.random()<.4)air.emit({kind:K.MOTE,x:bx,y:by,vx:(Math.random()-.5)*50,vy:-40,g:120,life:.4,s0:2.4,s1:.6,color:'#ffd05a',fade:2});if(near||mark){for(let a=0;a<4;a++){const e=[[-2.5,-2.5],[2.5,-2.5],[2.5,2.5],[-2.5,2.5]],[p,q]=e[a],[u,w]=e[(a+1)%4],[x1,y1]=pt(x+p,.04,y+q),[x2,y2]=pt(x+u,.04,y+w);light.put(K.STREAK,(x1+x2)/2,(y1+y2)/2,3,hyp(x2-x1,y2-y1)/2,Math.atan2(y2-y1,x2-x1)+Math.PI/2,0,'#ff9a3a',.5)}}}
     numbers(r,i,x,y,r.t==='mul'?1.08+bob:1.05,near,can)
   }
   const PALS=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
   function shape(r){if(r.elite){const [n,s,how]=FOE[r.k]||FOE.slime;return [n,s*1.75,how]}const l=LORD[r.k]||LORD['g-king'];return l[Math.min(l.length-1,r.phase)]}
   function lord(r,i,v,near,can){
     const [n,s,how]=shape(r),x=r.x,y=r.y,h=how==='float'?.12+Math.sin(t*2)*.06:0,wind=v.wind||0,c=P.land===4?'#ff4a2a':'#c04aff',hx=o.hero.x-x,hz=o.hero.z-y,rise=v.rise===undefined?1:v.rise;
     F.add(n,x+Math.sin(t*50)*.04*(v.shake||0),h,y,{s:s*(.4+.6*rise),yaw:turn(r,hyp(hx,hz)<5?hx:Math.sin(yaw),hyp(hx,hz)<5?hz:-Math.cos(yaw),.08,false),step:t*2.4,walk:.22,blow:wind?1.8*wind:.25+.2*Math.sin(t*1.7),ahead:wind*.3-.03,hot:v.hot>0?.4:n==='king'?.16:0,tint:wind?[1,.2,.14,.25]:undefined});
     F.lamp(x-Math.sin(yaw)*.9,1.5,y+Math.cos(yaw)*-.9,3.4,[1,.72,.60],2.0*A.lampK);const [px,py]=pt(x,.05,y);light.put(K.SIGIL,px,py,82,82*o.SP,0,.25,c,.7,2);if(Math.random()<.35){air.emit({kind:K.MOTE,x:px+(Math.random()-.5)*120,y:py,vy:-60-Math.random()*50,life:1.2,s0:3.4,s1:1,color:c,fade:2})}
     numbers(r,i,x,y,h+F.high(n)*s+.42,near,can);if(r.phases>1){const [ax,ay]=pt(x,h+F.high(n)*s+.98,y);for(let j=0;j<r.phases;j++)light.put(K.GLOW,ax+(j-(r.phases-1)/2)*20,ay-4,j>=r.phase?11:6,j>=r.phase?11:6,0,0,j>=r.phase?'#ff3a5a':'#8a94b8',1)}
   }
   function hero(){
     const H=o.hero,s=.60*(1+Math.min(.16,Math.log10(m.n+1)*.03)),a=turn(H,H.dx,H.dz,.30);
     F.add('dream',H.x,H.h,H.z,{s:s*(1+H.puff*.22),yaw:a,step:H.go?H.walk*3.2:t*2.4,walk:H.go?1:.10,blow:H.cheer?-1.7-.3*Math.sin(t*14):H.blow,ahead:H.lean,side:H.side,hot:H.hot>0?.4:0});
     const [px,py]=pt(H.x,H.h+1.78*s,H.z),z=11+Math.min(9,Math.log10(m.n+1)*2.2);light.put(K.FLAME,px,py-z*.5,z*.85,z*1.5,H.go?-.2:0,.8,'#ff7a22',1,3);light.put(K.GLOW,px,py-z*.3,z*2,z*2,0,0,'#ff8a2a',.3);F.lamp(H.x,H.h+1.1,H.z,2.6,[1,.46,.14],1.5*A.lampK);
     if(m.sh)for(let i=0;i<m.sh;i++){const q=t*2.2+i/m.sh*TAU;F.add('shieldq',H.x+Math.cos(q)*.55,H.h+.25+Math.sin(t*3+i)*.05,H.z+Math.sin(q)*.55,{s:.48,yaw:-q+Math.PI/2})}
     if(m.keys()>0)for(let i=0;i<Math.min(3,m.keys());i++){const [kx,ky]=[H.x-Math.sin(-a)*.0-.35+.18*i,H.z+.35];F.add('gkey',kx,H.h+.62+Math.sin(t*3+i)*.05,ky,{s:.5,yaw:t*2+i})}
     const [nx,ny]=pt(H.x,H.h+1.78*s+.52,H.z);say(short(Math.round(o.shown)),nx,ny,32*(1+o.big*.5),'#8fd8ff','#0a2050')
     // Friends set free walk behind.
     o.party.forEach((p,i)=>F.add(PALS[p.who%8],p.x,p.h||0,p.z,{s:.42,yaw:turn(p,p.dx,p.dz,.25),step:p.go?p.walk*3.6:t*3+i,walk:p.go?1:.12,blow:H.cheer?-1.7-.3*Math.sin(t*13+i):p.new>0?-1.6:0}))
   }

   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,
     // Something beaten flies off and burns away.
     fell(i){const r=m.objs[i],[n,s]=r.t==='boss'?shape(r):FOE[r.k]||FOE.slime,dx=r.x-o.hero.x,dz=r.y-o.hero.z,l=hyp(dx,dz)||1;dead.push({n,s:s*(r.big?1.34:1),x:r.x,z:r.y,h:.1,vx:dx/l*3.2,vz:dz/l*3.2,vh:4.4,r:0,t:0,life:r.t==='boss'?1.3:.75,yaw:turns.get(r)||face})},
     tick(dt){t+=dt;last=dt;air.tick(dt);for(const q of dead){q.t+=dt;q.vh-=13*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.h=Math.max(0,q.h+q.vh*dt);q.r-=dt*6}dead=dead.filter(q=>q.t<q.life)},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr,rad=hyp(w,h)/S.u*.5;
       F.clear();F.begin({pitch:o.PITCH,yaw,u,at:[S.cx,S.cz],x:ox,y:oy,w,h,range:44});
       c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       const seen=(x,z,p=1.6)=>{const [a,b]=o.screen(x,0,z);return a>-p*S.u&&a<w+p*S.u&&b>-p*S.u*1.2&&b<h+p*S.u*2.2};
       for(const q of far)if(seen(q.x,q.y,3)){const bob=P.land===1?0:Math.sin(t*.6+q.b)*.08,hh=q.h+bob,haze=[...FAR,P.land===1?.38:.50];if(P.land!==1||q.p[0]!=='ship'){F.add('step'+P.land+(q.n&1),q.x,hh,q.y,{s:1.5,yaw:q.b,tint:haze});if(q.n>1)F.add('step'+P.land+0,q.x+1.05,hh-.35,q.y+.5,{s:1.1,yaw:q.b*2,tint:haze})}F.add(q.p[0],q.x,hh,q.y,{s:q.p[1]*(q.low?.55:.85),yaw:q.b,tint:haze,side:Math.sin(t+q.b)*.015})}
       for(const q of L.cells)if(seen(q.x,q.y))tile(q);
       // The castle behind its lord, and its fires.
       const g=L.isle[L.castle],gx=g.x*4,gz=g.y*4;if(seen(gx,gz+2,5)){F.add('step'+P.land+1,gx,-.03,gz+2,{s:1});for(const d of[-1,0,1])F.add('stepk',gx+d,-.02,gz+2,{s:1});F.add('keep',gx,0,gz+2.55,{s:.62,yaw:face*.55});for(const d of[-1,1]){const [px,py]=pt(gx+d*1.25,.75,gz+1.35);F.add('lamppost',gx+d*1.25,0,gz+1.35,{s:.8});F.add('warflag',gx+d*1.75,0,gz+2.0,{s:.75,yaw:face});light.put(K.FLAME,px,py-6,9,18,0,.8,'#ff7a22',1,d+2);F.lamp(gx+d*1.25,.8,gz+1.2,2.6,[1,.42,.12],1.3*A.lampK)}}
       for(const q of m.objs)if(q.t==='portal')for(const [x,y] of[[q.x,q.y],[q.x2,q.y2]])if(seen(x,y)){const [px,py]=pt(x,.06,y);F.add('ring',x,0,y,{s:1.05,yaw:t*.5});light.put(K.VORTEX,px,py,28,28*o.SP,t*1.5,.3,'#a05aff',.95,1);light.put(K.BEAM,px,py-34,16,40,0,0,'#b88aff',.35);if(Math.random()<.2)air.emit({kind:K.MOTE,x:px+(Math.random()-.5)*36,y:py,vy:-50,life:.9,s0:2.6,s1:.6,color:'#d0a8ff',fade:2})}
       m.objs.forEach((r,i)=>{if(seen(r.x,r.y,2))thing(r,i)});
       for(const q of dead)F.add(q.n,q.x,q.h,q.z,{s:q.s,ahead:q.r,yaw:q.yaw,burn:Math.max(.001,(q.t/q.life)**1.2),hot:.3*(1-q.t/q.life)});
       hero();
       if(o.trail)for(const [x,y,k] of o.trail){const [px,py]=pt(x,.05,y);light.put(K.GLOW,px,py,9,7,0,0,'#fff2b0',.9*k)}
       if(o.flags?.life&&Math.random()<.06){const [px,py]=o.pick(Math.random()*w,h+10);air.emit({kind:P.land===4?K.MOTE:K.MOTE,x:px,y:py,vx:14,vy:-46,life:5,s0:3.2,s1:2,color:P.land===4?'#ff8a3a':P.land===3?'#ffd8ff':'#ffffff',a:.7})}
       air.draw(top);fx.draw(top);letters(top);
       const fogs=[33,.018,P.land===1?-.9:-1.2,P.land===1?.30:.10];
       light.show(F.draw(...light.wide,t,{...A,fogs,sky:A.fog.map(v=>Math.min(1,v**(1/2.2))),hi:rgb(A.hi),lo:rgb(A.lo),area:[S.cx+2,S.cz,46,46],box:{x:S.cx,mid:S.cz+.5,wide:Math.min(15,rad+1.5),long:Math.min(15,rad+2.5)}},!S.poor));
       return true
     },
     mood:f=>({amb:[1+f*.35,1+f*.30,1+f*.2],...A.grade,curve:.18,edge:A.night?.30:.10,glow:.8})
   }
 }
 return Object.freeze({create,FILES})
})();
