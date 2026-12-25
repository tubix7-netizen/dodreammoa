// How 눈나라 모닥불 looks on a graphics card: deep snow that a real fire melts
// into spring, friends in winter coats, grumps out of the cold, all shaped in
// three dimensions (play-field.js) and seen from above. The rules stay in
// play-snow.js; without the graphics card that file draws its flat picture.
globalThis.PlayFrost=(()=>{
 'use strict';
 const FILES=['art/folk3d.bin?v=fluff1','art/snow3d.bin?v=fluff1'],U=64,PITCH=.74,SP=Math.sin(PITCH),CP=Math.cos(PITCH),TAU=Math.PI*2,hyp=Math.hypot;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 const dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // Five winters, five hours: late sun in the wood, a clear morning on the lake,
 // midnight in the valley, a violet cave of ice, the last light over the castle.
 // One soft storybook daylight for all: high, even, with pale blue shades. The
 // small lamps and the fire warm only what stands beside them.
 const SOFT={mild:1,sun:dir(-.42,.86,.36),lowCol:mul(lin('#cfd6f4'),.52)};
 const AIR=[
   {...SOFT,hi:'#ffffff',lo:'#dbe8fb',sunCol:mul(lin('#fff4e4'),1.10),skyCol:mul(lin('#d6e6ff'),.62),fog:mul(lin('#e6effc'),.95),lampK:.55,grade:{sat:1.18}},
   {...SOFT,hi:'#fafeff',lo:'#cfe9f7',sunCol:mul(lin('#fff8ea'),1.10),skyCol:mul(lin('#cfeaff'),.62),fog:mul(lin('#dff2fb'),.95),lampK:.5,grade:{sat:1.18}},
   {...SOFT,hi:'#dfe6ff',lo:'#a9b8ee',sunCol:mul(lin('#ccd6ff'),.86),skyCol:mul(lin('#a8b6f4'),.52),lowCol:mul(lin('#8a94dc'),.46),fog:mul(lin('#8f9ee0'),.9),lampK:.9,night:.6,grade:{sat:1.16}},
   {...SOFT,hi:'#f3ecff',lo:'#c9bbf2',sunCol:mul(lin('#f0e4ff'),.98),skyCol:mul(lin('#c8b6f8'),.58),lowCol:mul(lin('#a596e4'),.48),fog:mul(lin('#c4b6f0'),.9),lampK:.75,night:.3,grade:{sat:1.16}},
   {...SOFT,hi:'#fff4f2',lo:'#e6cfe4',sunCol:mul(lin('#ffe6d4'),1.06),skyCol:mul(lin('#e4d0f4'),.60),lowCol:mul(lin('#d4b4d0'),.50),fog:mul(lin('#f0d8dc'),.92),lampK:.7,night:.2,grade:{sat:1.18}}
 ];
 // Beside the two trodden paths of play-field.js, out of the way of the camp.
 const LAMPS=[[96,-330,0],[-20,-590,Math.PI],[-60,420,0],[70,690,Math.PI],[400,-62,0],[690,70,0],[-430,96,Math.PI],[-700,-50,Math.PI]];
 const TREE={fir0:['fir0',.92],fir1:['fir1',.88],birch:['birch',.98],starfir:['starfir',.92],candyfir:['candyfir',.92]},ROCK={rock:['srock',.82],stump:['stump',1.0],crystal:['crystal',1.0],pillar:['icepillar',1.15],tent:['camptent',1.25]};
 const FOE={imp:['imp',.78,'hop'],puff:['puff',.94],bat:['bat',.86,'fly',[.40,.62,1,.45]],snowman:['snowman',.92],yeti:['yeti',.98]},LORD={bigman:['bigman',1.75],seal:['walrus',1.55],owl:['owl',1.35,[.55,.72,1,.25]],golem:['golem',1.50,[.55,.82,1,.55]],frost:['frost',1.55]};
 const FOOD={carrot:['carrot',.85],mushroom:['mushroom',.85],berry:['berry',.85],fish:['fishy',1.05]};

 function create(o){
   const {m,P,R,light,fx,FONT,pen,flowers}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const A=AIR[P.land],K=light.KIND,air=light.air(240),turns=new Map();let t=0,last=0,gale=0,dead=[],flick=1,ring=null,ringCol=null,warns=0;const warnA=new Float32Array(32),warnB=new Float32Array(32);
   const X=x=>x/U,Z=y=>-y/(U*SP),way=(q,dx,dy,k=.25)=>{const to=Math.atan2(-dx,dy);let a=turns.get(q);if(a===undefined)a=to;let d=(to-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;a+=d*k;turns.set(q,a);return a};
   const put=(n,x,y,h=0,p={})=>F.add(n,X(x),h,Z(y),p),lamp=(x,y,h,r,c,a)=>F.lamp(X(x),h,Z(y),r,typeof c==='string'?lin(c):c,a),lift=h=>h*U*CP;
   const words=[],say=(s,x,y,size,col='#ffffff',edge='#0b1430',a=1)=>words.push([s,x,y,size,col,edge,a]);
   function letters(c){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(const [s,x,y,z,col,edge,a] of words){c.globalAlpha=a;c.font='700 '+z.toFixed(1)+'px '+FONT;c.lineWidth=Math.max(2.4,z*.17);c.strokeStyle=edge;c.strokeText(s,x,y+z*.03);const g=c.createLinearGradient(0,y-z*.5,0,y+z*.45);g.addColorStop(0,'#ffffff');g.addColorStop(.4,'#ffffff');g.addColorStop(1,col);c.fillStyle=g;c.fillText(s,x,y)}c.globalAlpha=1;words.length=0}
   const strip=(c,x,y,w,h,k,a,b)=>{c.fillStyle='#070a18c8';c.beginPath();c.roundRect(x-w/2-2,y-2,w+4,h+4,(h+4)/2);c.fill();if(k<=0)return;const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.roundRect(x-w/2,y,Math.max(h,w*Math.min(1,k)),h,h/2);c.fill()};
   const ringed=(x,y,r,k,col)=>{for(let i=0;i<14;i++){const a=-Math.PI/2+i/14*TAU,on=i/14<k;light.put(K.GLOW,x+Math.cos(a)*r,y+Math.sin(a)*r,on?5.5:3,on?5.5:3,0,0,on?col:'#dce8ff',on?1:.5)}};

   function tree(q){
     const [n,s0]=TREE[q.kind]||TREE.fir0,s=s0*q.s;
     if(q.down>0){put('stump',q.x,q.y,0,{s:s*1.05});if(q.fall<1){const f=q.fall;put(n,q.x,q.y,.18,{s,side:-q.side*f*f*1.5,yaw:q.x,burn:f>.72?(f-.72)*3:0})}return}
     const b=q.born>0?pen.pop(1-q.born/.6):1,storm=m.gust.t>0||gale>.2,sway=Math.sin(t*(storm?7:1.1)+q.x*.7)*(storm?.05:.012)+(q.shake>0?Math.sin(q.shake*52)*.11*q.shake/.35:0)+o.wobble(q,.10),me=m.me,near=Math.abs(me.x-q.x)<62&&me.y<q.y&&me.y>q.y-135;
     put(n,q.x,q.y,0,{s:s*b,yaw:q.x*3,side:sway,burn:near?-.55:0});
     if(q.kind==='starfir'&&o.seen(q.x,q.y,0))light.lamp(q.x,q.y-60,60,'#8fa8ff',.3);
     if(q===me.tree&&!me.go&&q.hp<3)ringed(q.x,q.y+14,15,q.hp/3,'#a4f06a')
   }
   function folk(n,q,s,{x=q.x,y=q.y,dx=q.dx||0,dy=q.dy??1,go=0,step=0,act='',tint,h=0,burn=0,side=0,ahead=0,hot=0}={}){
     const yaw=way(q,dx,dy),wave=Math.sin(t*9+x);let p={s,yaw,tint,burn,side,ahead,hot,step:go?step:t*2.2+x,walk:go?.95:.10};if(!ahead)p.ahead=-.10;
     if(act==='cheer'){h+=Math.abs(Math.sin(t*7+x))*.20;p.blow=-1.7-.3*wave;p.walk=.3;p.step=t*14}
     else if(act==='chop'){const k=(t*2.2+x*.01)%1;p.blow=k<.55?1.7*k/.55:1.7*(1-(k-.55)/.45*1.35);p.ahead=k<.55?-.10:.16}
     else if(act==='throw')p.blow=1.5;else if(act==='cold'){p.side=Math.sin(t*46)*.03;p.blow=-.7;p.ahead=.12}
     else if(act==='stir')p.blow=.8+.4*Math.sin(t*8);
     else if(act==='carry')p.blow=-.9;
     put(n,x,y,h,p)
   }
   const pile=(q,n,x,y,h,yaw)=>{for(let i=0;i<Math.min(12,n);i++)put('log',x+(i%2?3:-3)*Math.cos(yaw),y+1,h+Math.floor(i/2)*.17+.01*(i%2),{s:.62,yaw:yaw+.06*(i%3-1)})};
   function dream(dt){
     const me=m.me,s=.64,won=m.done?.won||o.cheer()>0&&!me.go,p={s,go:me.go,step:me.slip?t*3:me.walk/15,hot:me.hurt>0&&Math.floor(me.hurt*14)%2?.35:0};
     if(won)p.act='cheer';else if(m.done||me.warm<26&&!me.go)p.act='cold';else if(me.faint>0){p.ahead=.9;p.side=Math.sin(t*3)*.08}
     else if(me.chop>0&&me.tree){p.act='';p.dx=me.tree.x-me.x;p.dy=me.tree.y-me.y-4}
     else if(me.logs)p.act='carry';
     if(me.chop>0&&me.tree&&!won){const k=me.chop,b=k<.5?k*2:1-(k-.5)*2,yaw=way(me,p.dx,p.dy,.5);F.add('eaglet',X(me.x),0,Z(me.y),{s,yaw,step:0,walk:.1,blow:.3+b*1.9,ahead:.18-b*.34,hot:p.hot})}else folk('eaglet',me,s,p);
     const yaw=turns.get(me)||0,ux=-Math.sin(yaw),uy=Math.cos(yaw);if(me.logs&&!won)pile(me,me.logs,me.x+ux*24,me.y+uy*20,.62,yaw);
     // The flame on the head burns as high as the warmth.
     if(me.faint<=0&&me.warm>8){const k=.45+me.warm*.0065,y=me.y-lift(1.62)-3,z=12*k;light.put(K.FLAME,me.x,y-z*.7,z*.80,z*1.35,me.go?-me.dx*.35:0,.8,'#ff7a22',1,3);light.put(K.GLOW,me.x,y-z*.5,z*1.9,z*1.9,0,0,'#ff8a2a',.30);lamp(me.x,me.y,1.9,2.6,[1,.45,.13],1.5*k*A.lampK)}
     if(m.cards.orbit&&!m.done){const n=m.cards.orbit+1;for(let i=0;i<n;i++){const a=m.t*3.4+i/n*TAU,x=me.x+Math.cos(a)*78,y=me.y-34+Math.sin(a)*58;light.put(K.FIREBALL,x,y,13,34,a+Math.PI,0,'#ff8a2a',1,i);if(i<2)lamp(x,me.y+Math.sin(a)*58,.6,2,[1,.42,.1],1.2)}}
   }
   function pal(p){
     const s=.80,k=p.kind;
     if(!p.free){
       const j=p.rub?Math.sin(t*46)*2:0;folk(k,p,s,{x:p.x+j,dx:0,dy:1,act:'cold',tint:[.55,.80,1,.62*(1-p.thaw)]});put('iceshell',p.x+j,p.y,0,{s:.92,burn:p.thaw*.75});light.lamp(p.x,p.y-40,70,'#6fc4ff',.5);lamp(p.x,p.y,1,1.8,[.3,.7,1],.8);
       if(Math.random()<.10)air.emit({kind:K.GLINT,x:p.x+(Math.random()-.5)*60,y:p.y-Math.random()*80,life:.5,s0:2,s1:11,color:'#dff6ff',fade:2});
       if(p.thaw>0)ringed(p.x,p.y-124,17,p.thaw,'#ff9a3a');else if(hyp(p.x-m.me.x,p.y-m.me.y)<330)put('heart',p.x,p.y,2.05+Math.sin(t*4)*.07,{s:.42,yaw:Math.sin(t*2)*.7});return
     }
     const wob=o.wobble(p,.3),q={go:p.go,step:p.walk/12};if(m.done?.won||p.glad>0||o.cheer()>0&&!p.go)q.act='cheer';else if(p.cold>0||m.done){q.act='cold';q.tint=[.6,.82,1,.35]}else if(!p.go&&p.work>0)q.act={chop:'chop',carry:'chop',throw:'throw',food:'stir',tend:'stir'}[o.job(k)]||'stir';
     if(p.load)q.act='carry';folk(k,p,s*(1+wob*.5),q);const yaw=turns.get(p)||0;if(p.load)pile(p,p.load,p.x-Math.sin(yaw)*22,p.y+Math.cos(yaw)*18,.55,yaw);if(m.buff>0&&!m.done)light.lamp(p.x,p.y-40,44,'#ffa04a',.6)
   }
   function foe(f,dt){
     if(f.boss)return lord(f);
     const [n,s0,how,tint]=FOE[f.kind]||FOE.imp,s=s0*f.s/({imp:84,puff:92,bat:84,snowman:104,yeti:138}[f.kind]||84),h=how==='fly'?.42+Math.sin(f.t*6)*.08:how==='hop'?Math.abs(Math.sin(f.t*9))*.16:0,dx=f.px===undefined?-f.x:f.x-f.px,dy=f.py===undefined?-f.y:f.y-f.py;f.px=f.x;f.py=f.y;
     const yaw=hyp(dx,dy)>.05?way(f,dx,dy,.18):turns.get(f)||0;put(n,f.x,f.y,h,{s:s*(f.act>0?1.12:1),yaw,step:f.t*(how==='fly'?16:9),walk:how==='fly'?-1:.8,tint,hot:f.ouch>.08?.5:0,ahead:f.ouch>0?-.3:.05,blow:f.act>0?1.4:0});
     if(f.log)put('log',f.x,f.y,h+1.25*s,{s:.6,yaw:.3});if(f.hp<f.full)bars.push([f.x,f.y-lift(1.75*s+h)-8,40,5,f.hp/f.full,'#ff9a8a','#d01c34'])
   }
   const bars=[];
   function lord(f){
     const [n,s,tint]=LORD[f.kind]||LORD.bigman,wind=f.wind>0,blow=f.blow>0,fly=f.kind==='owl',dx=f.run?Math.cos(f.run.a):m.me.x-f.x,dy=f.run?Math.sin(f.run.a):m.me.y-f.y,c=wind?'#ff2a3e':'#5ab8ff';
     put(n,f.x+(wind?Math.sin(t*60)*1.5:0),f.y,fly?.5+Math.sin(f.t*3)*.12:0,{s,yaw:way(f,dx,dy,.08),step:f.t*(f.run?14:4),walk:fly?-(wind||blow?1:.6):f.run?1:.5,blow:wind?1.3:blow?-1:0,ahead:blow?.30:wind?-.16:f.run?.35:0,tint:wind?[1,.20,.14,.14+.10*Math.sin(t*22)]:tint,hot:f.ouch>.05&&t%.24<.08?.22:0});
     lamp(f.x,f.y+60,1,3.4,c,wind?1.5:1.1);{const i=warns++;if(i<8){warnA.set([X(f.x),-f.y/U,X(f.x),-f.y/U],i*4);warnB.set([1.5*s/1.5,wind?.5+.5*Math.sin(t*12):0,wind?0:1,0],i*4)}}if(Math.random()<.6)air.emit({kind:K.SMOKE,x:f.x+(Math.random()-.5)*120,y:f.y,vx:(Math.random()-.5)*40,vy:-20,life:1.4,s0:14,s1:42,color:'#dcecff',a:.40,rot:Math.random()*6});
     if(f.run){light.put(K.GLOW,f.x,f.y-50,130,110,0,0,'#8fd0ff',.5);for(let i=0;i<2;i++)air.emit({kind:K.SMOKE,x:f.x+(Math.random()-.5)*70,y:f.y,vx:-Math.cos(f.run.a)*120,vy:-Math.sin(f.run.a)*120-40,life:.7,s0:14,s1:44,color:'#ffffff',a:.7,rot:Math.random()*6})}
     if(wind)say('!',f.x+74,f.y-lift(1.7*s),44+5*Math.sin(t*20),'#ff7a6a','#2a0004')
   }
   function fire(){
     const lit=m.done&&!m.done.won?0:Math.max(.14,m.fuel/100),k=Math.min(2,Math.round(m.fire/m.top*2)),j=o.jump(),s=(1.02+m.fire*.10)*(1-j*.4);put('camp'+k,0,0,0,{s});flick=1+.10*Math.sin(t*13)+.06*Math.sin(t*29+1);
     if(!lit){if(Math.random()<.4)air.emit({kind:K.SMOKE,x:0,y:-14,vx:10,vy:-46,life:2,s0:8,s1:36,color:'#6a6a78',a:.5});return}
     const z=(17+m.fire*6)*(.62+.55*lit)*(1+o.glow()*.3)*(m.done?.won?1.35:1),y=-lift(.22+.10*k);
     for(const [x,h,q,sd] of[[-.62,.80,-.20,1],[.62,.76,.20,2],[-.30,1.02,-.08,3],[.34,1.0,.08,4],[0,1.32,0,5]])light.put(K.FLAME,x*z,y-z*1.05*h+4,z*.70*h,z*1.45*h,q,.85,sd%2?'#ff7a1e':'#ff9a2e',1,sd);
     light.put(K.GLOW,0,y-z*.6,z*2.3,z*2.0,0,0,'#ff8a2a',.34*flick);light.shimmer(0,y-z*2.4,z*2.6,.8);
     const r=o.reach()/U;F.lamp(0,1.7,.30,r*1.30,[1,.46,.13],(2.2+m.fire*.10+o.glow()*.8)*flick*lit*A.lampK*2.6);F.lamp(0,.5,-.6,r*.7,[1,.40,.10],1.5*flick*lit*A.lampK);light.lamp(0,-10,o.reach()*1.05,'#ff8a34',(.16+.22*(A.night||0))*flick*lit+o.glow()*.08,.8);
     if(Math.random()<.75)air.emit({kind:K.MOTE,x:(Math.random()-.5)*z,y:y-z,vx:(Math.random()-.5)*46,vy:-60-Math.random()*90,g:-20,life:.9+Math.random()*1.1,s0:2.6,s1:.8,color:'#ffb04a',fade:2});
     if(Math.random()<.16)air.emit({kind:K.SMOKE,x:(Math.random()-.5)*z*.5,y:y-z*2.6,vx:10+Math.random()*16,vy:-42,life:2.4,s0:7,s1:32,color:A.night?'#3a3f66':'#b8b4cc',a:.24,rot:Math.random()*6});
     // What is left in it, as a ring of light on the ground.
if(!m.done){const low=m.fuel<28;ring=[(70+m.fire*8)/U,m.fuel/100,0,0];ringCol=lin(low?Math.sin(t*12)>0?'#ff1f3a':'#ff7a7a':m.fuel<45?'#ff6a2a':'#ffb42e')}
   }
   function pad(p){
     if(!p.done){
       if(m.fire<p.at)return;const n={pot:'cauldron',cannon:'embergun',lamp:'lamppost'}[p.kind];put(n,p.x,p.y,.10+Math.sin(t*2)*.04,{s:.52,yaw:Math.sin(t*.8)*.5,hot:.12});light.put(K.SIGIL,p.x,p.y,40,28,0,.3,'#ffa01e',1,1);light.put(K.GLOW,p.x,p.y,40,28,0,0,'#ffb52e',.35);put('log',p.x-13,p.y,1.25+Math.sin(t*3)*.05,{s:.55,yaw:.5});say(String(p.need-p.have),p.x+16,p.y-lift(1.38),26,'#ffe0a0','#3a1c04');return
     }
     const j=1+o.wobble(p,.26);
     if(p.kind==='lamp'){put('lamppost',p.x,p.y,0,{s:1.28*j});const x=p.x+.27*1.28*U,y=p.y-lift(.90*1.28);light.put(K.GLOW,x,y,26,26,0,0,'#ffc85a',.85);light.lamp(p.x,p.y-20,120,'#ffc46a',.32,.8);lamp(p.x+20,p.y+6,1.1,3.0,[1,.62,.22],1.9*A.lampK);return}
     if(p.kind==='cannon'){const f=p.shot>1?(p.shot-1)*3:0,a=way(p,p.dx||1,p.dy||.4,.2);put('embergun',p.x+Math.sin(a)*f*9,p.y-Math.cos(a)*f*7,0,{s:.98*j,yaw:a,ahead:-f*.08});return}
     put('cauldron',p.x,p.y,0,{s:.98*j,side:p.cook>0?Math.sin(t*24)*.02:0});const z=p.cook>0?15:9;light.put(K.FLAME,p.x,p.y-z*1.0,z*.9,z*1.4,0,.8,'#ff7a22',1,2);lamp(p.x,p.y+10,.4,1.9,[1,.42,.1],1.2);
     if(p.cook>0||Math.random()<.25)if(Math.random()<.6)air.emit({kind:K.SMOKE,x:p.x+(Math.random()-.5)*20,y:p.y-lift(.6),vx:(Math.random()-.5)*14,vy:-46,life:1.2,s0:6,s1:22,color:'#fff4e4',a:.5,rot:Math.random()*6});
     if(p.cook>0)ringed(p.x,p.y-lift(1.55),16,1-p.cook/2.6,'#ff9a3a');else if(p.food%3)for(let i=0;i<3;i++)light.put(K.GLOW,p.x+(i-1)*17,p.y-lift(1.35),i<p.food%3?9:5,i<p.food%3?9:5,0,0,i<p.food%3?'#ff8f3a':'#e8f0ff',i<p.food%3?1:.5)
   }
   function zone(z){
     const k=Math.min(1,z.t/z.T),i=warns++;if(i<8){const l=z.shape==='line'?z.len:0,ex=z.x+Math.cos(z.a||0)*l,ey=z.y+Math.sin(z.a||0)*l;warnA.set([X(z.x),-z.y/U,X(ex),-ey/U],i*4);warnB.set([z.r/U,k,z.ice?1:0,0],i*4)}
     if(z.shape!=='line'){light.put(K.GLOW,z.x,z.y,z.r*1.15*k,z.r*.9*k,0,0,z.ice?'#3ab4ff':'#ff2f4a',.25+.25*k);if(z.ice)put('icicle',z.x,z.y,(1-k)*5,{s:1.25})}
   }

   const war={
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,
     fell(q){if(dead.length<16){const [n,s,,tint]=(LORD[q.kind]?[...LORD[q.kind].slice(0,2),0,LORD[q.kind][2]]:FOE[q.kind]||FOE.imp),d=hyp(q.x,q.y)||1;dead.push({n,s,tint,x:q.x,y:q.y,h:.1,vx:q.x/d*150,vy:q.y/d*110,vh:LORD[q.kind]?1.6:3.6,r:0,t:0,life:LORD[q.kind]?1.5:.75,yaw:turns.get(q)||0})}},
     tick(dt){t+=dt;last=dt;gale+=((m.storm>0?1:0)-gale)*Math.min(1,dt*2);air.tick(dt);for(const q of dead){q.t+=dt;q.vh-=9*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.h=Math.max(0,q.h+q.vh*dt);q.r-=dt*5}dead=dead.filter(q=>q.t<q.life)},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const {cx,cy}=S,T=c.getTransform(),dpr=S.dpr,u=S.K*T.a/dpr,seen=(x,y,r=90)=>Math.abs(x-cx)*S.K<w/2+r*S.K&&(y-cy)*S.K<h*.48+(r+130)*S.K&&(y-cy)*S.K>-h*.52-r*S.K;o.seen=seen;
       F.clear();F.begin({pitch:PITCH,u:U*u,at:[X(cx),Z(cy)],x:(T.a*w/2+T.e)/dpr,y:(T.d*h*.52+T.f)/dpr,w,h,range:40});
       c.save();c.translate(w/2,h*.52);c.scale(S.K,S.K);c.translate(-cx,-cy);light.at(c);light.soft=.55;const top=light.words(c);c.restore();
       const melt=new Float32Array(24),pond=new Float32Array(24),spots=[[0,0,Math.max(40,o.reach())],...m.lamps().map(p=>[p.x,p.y,98])].slice(0,6);spots.forEach(([x,y,r],i)=>melt.set([X(x),-y/U,r/U,0],i*4));
       m.ice.filter(q=>seen(q.x,q.y,170)).slice(0,6).forEach((q,i)=>pond.set([X(q.x),-q.y/U,q.rx/U,q.ry/U],i*4));
       warns=0;warnB.fill(0);for(const z of m.zones)zone(z);
       for(const q of S.prints)if(!m.cosy(q.x,q.y)&&q.t<7)put('print',q.x,q.y,.0,{s:.62,yaw:-q.a,burn:q.t>4?-(q.t-4)/3:0});
       for(const f of flowers)if(f.h>.05&&f.d>84&&seen(f.x,f.y,20))put(['flora','florb','florc','tuft'][f.k],f.x,f.y,0,{s:1.05*f.s*f.h,yaw:Math.sin(f.x)*.8,side:Math.sin(t*1.8+f.x)*.08});
       for(const q of S.litter)if(seen(q.x,q.y,20)&&!m.cosy(q.x,q.y)){if(q.k===1)put('srock',q.x,q.y,-.05,{s:.24*q.s,yaw:q.x});else if(q.k===3||q.k===6)put('mound',q.x,q.y,-.03,{s:.62*q.s,yaw:q.x});else if(q.k<5)put('tuft',q.x,q.y,-.04,{s:.85*q.s,yaw:q.x,tint:[.86,.80,.62,.75]})}
       // Small lanterns stand by the paths that lead out of the camp.
       for(const [x,y,e] of LAMPS)if(seen(x,y)&&!m.cosy(x,y)){put('lamppost',x,y,0,{s:1.22,yaw:e});const lx=x+.27*1.22*U*Math.cos(e),ly=y-lift(.90*1.22);light.put(K.GLOW,lx,ly,30,30,0,0,'#ffb83a',1);light.put(K.MOTE,lx,ly,9,9,0,0,'#ffd87a',.9);light.lamp(x,y-8,92,'#ffb04a',.34,.7);lamp(x+12,y+6,.9,1.9,[1,.66,.28],.8*A.lampK)}
       for(const q of S.gear)if(seen(q.x,q.y))put('sled',q.x,q.y,0,{s:.95,yaw:q.f?.7:-2.2});
       for(const q of m.trees)if(seen(q.x,q.y,150))tree(q);
       for(const r of m.rocks)if(seen(r.x,r.y,130)){const [n,s]=ROCK[r.kind]||ROCK.rock,me=m.me,near=r.kind!=='tent'&&me.y<r.y&&me.y>r.y-80&&Math.abs(me.x-r.x)<46;put(n,r.x,r.y,0,{s:s*r.s,yaw:r.kind==='tent'?-.45:r.x*2,burn:near?-.5:0});if(r.kind==='crystal'){light.lamp(r.x,r.y-30,70,'#c07aff',.45);if(hyp(r.x-cx,r.y-cy)<260)lamp(r.x,r.y,.8,2,[.6,.3,1],1)}if(r.kind==='tent')light.lamp(r.x,r.y-30,50,'#ffb85a',.4)}
       put('garland',-6,-128,0,{s:1.25,yaw:.04});for(let i=0;i<4;i++)light.lamp(-70+i*42,-128-lift(1.7),26,['#ff6a8a','#ffd23c','#6fcaff','#9be05f'][i],.5);
       for(const p of m.pads)if(seen(p.x,p.y))pad(p);ring=null;fire();
       for(const l of m.logs)if(seen(l.x,l.y)){const b=Math.max(0,Math.sin(Math.min(1,l.t*2.4)*Math.PI))*.7;put('log',l.x,l.y,b,{s:.88,yaw:l.x+Math.min(1,l.t*2)*6,ahead:b*2});if(l.t>.5)light.put(K.GLOW,l.x,l.y-6,20,14,0,0,'#ffd070',.22+.12*Math.sin(t*4+l.x))}
       for(const f of m.foods)if(seen(f.x,f.y)){const [n,s]=FOOD[f.kind]||FOOD.carrot;put(n,f.x,f.y,.08+Math.abs(Math.sin(t*2.6+f.x))*.12,{s,yaw:t*1.2+f.x});light.put(K.GLOW,f.x,f.y-14,24,20,0,0,'#ffe9a0',.24)}
       for(const s of m.stars)if(!s.got&&seen(s.x,s.y)){const near=hyp(s.x-m.me.x,s.y-m.me.y)<240;put('star',s.x,s.y,.55+Math.sin(t*3)*.08,{s:near?1:.6,yaw:Math.sin(t*1.6)*.6,hot:.25});light.put(K.RAYS,s.x,s.y-30,near?60:36,near?60:36,t*.3,0,'#ffd84a',.6,1);lamp(s.x,s.y,.7,2.2,[1,.8,.25],1.3)}
       for(const p of m.pals)if(seen(p.x,p.y))pal(p);for(const f of m.foes)if(seen(f.x,f.y,220))foe(f,last);
       for(const q of dead)put(q.n,q.x,q.y,q.h,{s:q.s,tint:q.tint,ahead:q.r,yaw:q.yaw,burn:Math.max(.001,(q.t/q.life)**1.2),hot:.3*(1-q.t/q.life)});
       dream(last);
       for(const b of m.balls){put('snowball',b.x,b.y,.5,{s:.72,yaw:b.t*7,ahead:b.t*5});if(Math.random()<.5)air.emit({kind:K.SMOKE,x:b.x,y:b.y-20,life:.4,s0:5,s1:13,color:'#ffffff',a:.6})}
       m.shots.forEach((s,i)=>{const r=s.big?22+s.big*4:17,a=Math.atan2((s.tx?.y??s.y)-30-s.y,(s.tx?.x??s.x+1)-s.x),b=s.a??a;light.put(K.FIREBALL,s.x-Math.cos(b)*r*.5,s.y-Math.sin(b)*r*.5,r*.62,r*1.55,b+Math.PI/2,0,s.big?'#ff6a14':'#ff8a2a',1,i);light.lamp(s.x,s.y,r*3.4,'#ff8a34',.7);if(i<3)lamp(s.x,s.y+30,.5,2.1,[1,.42,.1],.8);if(Math.random()<.6)air.emit({kind:K.MOTE,x:s.x,y:s.y,vx:(Math.random()-.5)*50,vy:(Math.random()-.5)*50,life:.45,s0:3.4,s1:.8,color:'#ffb04a',fade:2})});
       air.draw(top);fx.draw(top);for(const b of bars)strip(top,...b);bars.length=0;letters(top);
       // Snow in the air: small far flakes, and a few large ones close to the eye.
       light.at(c);const g=m.gust.t>0?m.gust:null;if(!o.calm()&&m.spring<.3)for(let i=0;i<S.flakes.length;i++){const f=S.flakes[i];f.y+=f.v*(gale>.5?.055:.016);f.x+=gale>.5?.022:g?g.x*.00009:.0008;const x=((f.x-cx*.0006)%1+1)%1*w,y=((f.y-cy*.0006)%1+1)%1*h,big=i%13===0;light.put(K.MOTE,x,y,big?f.r*3:f.r*(gale>.5?1.1:1.3),big?f.r*3:f.r*(gale>.5?3.6:1.4),gale>.5?1.15:0,0,'#eef6ff',gale>.5?.38:big?.5:.8)}
       if(g){const a=Math.atan2(g.y,g.x);for(let i=0;i<9;i++){const k=(t*1.3+i*.23)%1;light.put(K.STREAK,w/2+(k-.5)*w*1.3*Math.cos(a)-Math.sin(a)*(i-4)*h*.13,h/2+(k-.5)*w*1.3*Math.sin(a)+Math.cos(a)*(i-4)*h*.13,5,90,a+Math.PI/2,0,'#dcecff',.4)}}
       const fogs=[29.5-gale*1.5,.05+gale*.012,-9,0],dim=1-gale*.12,fog=mix(A.fog,[.72,.80,.92],gale*.35),sp=m.spring;
       light.show(F.draw(...light.wide,t,{...A,kind:5,low:0,area:[X(cx),Z(cy),w/2/(U*u)+3,h/(U*u*SP)*.75+3],melt,pond,ring,ringCol,warnA,warnB,sunCol:mix(mul(A.sunCol,dim),mul(lin('#fff0c8'),1.9),sp),skyCol:mix(A.skyCol,mul(lin('#a9d4f0'),.7),sp),fog,fogs,sky:[...fog.map(v=>Math.min(1,v**(1/2.2)))],hi:rgb(A.hi),lo:rgb(A.lo),box:{x:X(cx),mid:Z(cy)+.6,wide:w/2/(U*u)+2.2,long:h/2/(U*u)+3.4}},!S.poor));
       return true
     },
     mood:f=>({amb:[1.05+f*.3,1.06+f*.26,1.09+f*.2],...A.grade,curve:.10,edge:m.spring>.5?.02:.03+.55*Math.max(0,1-m.me.warm/42),glow:.42})
   };
   return war
 }
 return Object.freeze({create,FILES})
})();
