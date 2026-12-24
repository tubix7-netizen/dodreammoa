// How 우당탕 주방 looks on a graphics card: a room of worktops seen from the
// front and above, the guests behind the hatch, and every bit of food shaped
// in three dimensions (play-field.js). The rules and the flat picture are in
// play-fair.js.
globalThis.PlayKitchen=(()=>{
 'use strict';
 const FILES=['art/gate3d.bin?v=fluff1','art/folk3d.bin?v=fluff1','art/snow3d.bin?v=fluff1','art/quest3d.bin?v=fluff1','art/cook3d.bin?v=fluff1'],TAU=Math.PI*2,hyp=Math.hypot;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // A meadow, a beach, a village in the sand, the clouds, the dragon's cave.
 const AIR=[
   {kind:1,low:-.05,hi:'#a8d86a',lo:'#6fae44',sun:dir(-.46,.78,-.36),sunCol:mul(lin('#ffedc4'),1.32),skyCol:mul(lin('#a8d4f4'),0.56),lowCol:mul(lin('#d8b48a'),.55),fog:mul(lin('#cfe9f6'),.95),lampK:.8,props:[['tree',1.0],['bloom',.9],['florb',1.1],['pine',.9]],grade:{sat:1.12,shade:[.004,.006,.02],sun:[.02,.014,0]}},
   {kind:2,low:-.05,hi:'#f4e0ae',lo:'#e0c080',sun:dir(-.42,.82,-.34),sunCol:mul(lin('#fff2cc'),1.19),skyCol:mul(lin('#9ad8f4'),0.59),lowCol:mul(lin('#c8c4a8'),.55),fog:mul(lin('#a9e0ec'),.9),lampK:.8,props:[['palm',1.0],['stones',1.1],['palm',.85],['florc',1.0]],grade:{sat:1.12,shade:[0,.012,.02],sun:[.02,.014,0]}},
   {kind:2,low:-.05,hi:'#eebc7a',lo:'#d08a4a',sun:dir(-.56,.64,-.32),sunCol:mul(lin('#ffcf90'),1.45),skyCol:mul(lin('#c4b8dc'),0.49),lowCol:mul(lin('#d89a66'),.55),fog:mul(lin('#f0b482'),.8),lampK:.95,props:[['cactus',.9],['column',.9],['palm',.9],['stones',1.0]],grade:{sat:1.08,shade:[.016,0,.022],sun:[.03,.012,-.01]}},
   {kind:6,low:-5,hi:'#fbeaff',lo:'#8a9cf0',sun:dir(-.42,.78,-.40),sunCol:mul(lin('#ffeef0'),1.16),skyCol:mul(lin('#c0c0ff'),0.62),lowCol:mul(lin('#c8b4f0'),.6),fog:mul(lin('#d4ccff'),.9),lampK:.9,props:[['column',1.0],['bloom',.9],['crystal',.9],['florc',1.1]],grade:{sat:1.12,shade:[.006,0,.03],sun:[.022,.008,.012]}},
   {kind:8,low:-1.6,hi:'#ff6a1a',lo:'#200808',sun:dir(-.44,.80,-.36),sunCol:mul(lin('#ffc8a0'),0.89),skyCol:mul(lin('#9a80d0'),0.44),lowCol:mul(lin('#ff7a3a'),.55),fog:mul(lin('#7a2a24'),.85),lampK:1.35,night:1,props:[['spire',.9],['ember',1.0],['deadtree',.9],['obelisk',.8]],grade:{sat:1.14,shade:[.004,0,.03],sun:[.03,.006,.0]}}
 ];
 const BROTH={soupt:[.86,.17,.08,.95],soupm:[.86,.74,.50,.95],soupf:[.95,.52,.24,.95],soupc:[1,.56,.10,.95]},LAYER={meat2:.085,cheese1:.028,tomato1:.075,onion1:.06,lettuce1:.085};
 // Where each bit of a dish lies on its plate: [model, x, up, back, size, tint].
 function arrange(on){
   const l=[];if(!on.length)return l;
   if(on.includes('bun')){let h=.045;l.push(['bunlow',0,h,0,1.05]);h+=.06;for(const p of['meat2','cheese1','tomato1','onion1','lettuce1'])if(on.includes(p)){l.push([p,0,h,0,1.08]);h+=LAYER[p]*1.05}l.push(['bunup',0,h+.015,0,1.05]);return l}
   const n=on.length;on.forEach((p,i)=>{
     if(BROTH[p]){l.push(['soupq',0,.03,0,.98],['brothq',0,.165,0,1,BROTH[p]]);return}
     if(/^(pizza|cake\d)/.test(p)){l.push([p,0,.045,0,p[0]==='p'?1.02:1]);return}
     const a=i/n*TAU-1.2,r=n===1?0:n===2?.095:.115;l.push([p,Math.cos(a)*r,.045+(p==='lettuce1'?0:.02),Math.sin(a)*r,n===1?1.12:n===2?.86:.76])});
   return l
 }
 const GUEST={rabbit:.62,bear:.62,chick:.66,cat:.62,panda:.62,puppy:.62,fox:.62,elephant:.60},CHIEF={bear:1.35,walrus:1.0,golem:.80,thunder:.98,dragon:.92};

 function create(o){
   const {m,P,light,fx}=o;let F=globalThis.PlayField?PlayField.of(light,FILES):null,kept=light.war||0;if(!F)return null;
   const A=AIR[P.shop],K=light.KIND,air=light.air(240),R=m.room,pt=o.point,WX=o.wx,WZ=o.wz;let t=0;
   const turns=new Map(),turn=(q,dx,dz,k=.25)=>{const to=Math.atan2(-dx,-dz);let a=turns.get(q);if(a===undefined)a=to;let d=(to-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;a+=d*k;turns.set(q,a);return a};
   const dice=(x,k=0)=>{const v=Math.sin(x*127.1+k*74.7)*43758.5453;return v-Math.floor(v)};
   // Trees and stones round the house.
   const round=[];for(let i=0;i<34;i++){const side=i%2?1:-1,x=side*(R.W/2+.7+dice(i,1)*5.5),z=-1+dice(i,2)*(R.H+3.4);if(round.some(q=>hyp(q.x-x,q.z-z)<1.25))continue;round.push({x,z,p:A.props[Math.floor(dice(i,3)*A.props.length)],a:dice(i,4)*TAU})}
   for(let i=0;i<8;i++){const x=-R.W/2+.6+dice(i,11)*(R.W-1.2),z=-1.5-dice(i,12)*3.6;if(!round.some(q=>hyp(q.x-x,q.z-z)<1.1))round.push({x,z,p:A.props[i%2?2:A.kind===1?1:3],a:dice(i,13)*TAU})}
   for(let i=0;i<9;i++)round.push({x:(i-4)*1.5+dice(i,7)*.5,z:R.H+1.9+dice(i,8)*.8,p:A.props[i%A.props.length],a:dice(i,9)*TAU});
   const food=(id,x,h,z,s=1,yaw=.35,o2={})=>F.add(id,x,h,z,{s,yaw,...o2});
   function item(q,x,h,z,s=1.3,yaw=.35){
     if(!q)return;if(q.id==='plate'){const k=s*.94;F.add('plateq',x,h,z,{s:k,yaw});const c=Math.cos(yaw),n=Math.sin(yaw);for(const [id,a,b,d,e,tint] of arrange(q.on))F.add(id,x+(a*c+d*n)*k,h+b*k,z+(-a*n+d*c)*k,{s:e*k,yaw:yaw+a*3,tint});return}
     food(q.id==='soot'?'sootq':q.id,x,h,z,s,yaw)
   }
   const face=s=>{// worktops turn their doors to the room
     if(s.isle)return 0;const x=s.x,y=s.y;return y===0?0:y===R.H-1?Math.PI:x===0?-Math.PI/2:x===R.W-1?Math.PI/2:0};
   const glow=(x,h,z,r,c,a)=>{const [px,py]=pt(x,h,z);light.put(K.GLOW,px,py,r,r,0,0,c,a)};
   function station(s){
     const x=WX(s.x),z=WZ(s.y),top=.625,see=o.pop(s.i),bump=see>0?1+see*.10:1,l=P.shop,sel=m.target===s.i&&!m.done,yw=face(s);
     if(s.t==='w'){F.add('top'+l,x,0,z,{s:1});F.add(l===4?'ember':l===3?'florc':l===1?'florb':l===2?'cactus':'flora',x,top,z,{s:l===2||l===4?.30:.72,yaw:s.i});return}
     if(sel){const [px,py]=pt(x,top+.02,z);light.put(K.RING,px,py,o.ONE*.60,o.ONE*.60*o.SP,0,.14,'#fff2a0',.9+.1*Math.sin(t*6),1);light.put(K.GLOW,px,py,o.ONE*.7,o.ONE*.5,0,0,'#ffe07a',.22)}
     if(s.t==='h'){F.add('hatchq',x,0,z,{s:1,yaw:0,hot:sel&&m.held?.id==='plate'?.12:0});const i=s.x-R.hatch[0];if(i===0)F.add('bellq',x-.30,.66,z+.24,{s:1.15*bump});return}
     if(s.t==='i'){F.add('top'+l,x,0,z,{s:1,yaw:yw});F.add('crateq',x,top,z,{s:1.12});food(s.of,x,top+.10,z,1.95*bump,.45);return}
     if(s.t==='d'){F.add('top'+l,x,0,z,{s:1,yaw:yw});for(let i=0;i<Math.min(7,s.clean);i++)F.add('plateq',x,top+i*.055,z,{s:1.38*bump});if(!s.clean)F.add('plateq',x,top,z,{s:1.38,burn:-.72});return}
     if(s.t==='s'){F.add('sinkq',x,0,z,{s:1,yaw:yw});for(let i=0;i<Math.min(5,s.dirty);i++)F.add('plateq',x+.05*(i%2),.60+i*.07,z-.02,{s:1.2,tint:[.52,.40,.26,.55],side:.18*(i%2?1:-1)});if(m.busy===s.i&&Math.random()<.5){const [px,py]=pt(x+(Math.random()-.5)*.6,.75,z);air.emit({kind:K.RING,x:px,y:py,vy:-30-Math.random()*30,vx:(Math.random()-.5)*30,life:.7,s0:3+Math.random()*5,s1:5,color:'#e8fbff',fade:2})}return}
     if(s.t==='x'){F.add('binq',x,0,z,{s:1.12*bump});return}
     if(s.t==='c'||s.t==='b'){
       F.add('top'+l,x,0,z,{s:1,yaw:yw});if(s.t==='b'){F.add('boardq',x,top,z,{s:1.22});const on=m.busy===s.i||s.i===m.pal&&s.item&&o.CHOP[s.item.id],k=on?Math.abs(Math.sin(t*15)):0;if(on)F.add('knifeq',x+.05,top+.10+k*.24,z-.02,{s:1.35,yaw:.2,side:-.25+k*.5});else F.add('knifeq',x+.30,top+.03,z+.18,{s:1.05,yaw:1.35})}
       if(s.item){const chop=s.t==='b'&&o.CHOP[s.item.id]?s.k:0;item(s.item,x,top+(s.t==='b'?.07:0),z,(s.item.id==='plate'?1.34:1.62)*bump*(chop?1-.10*Math.abs(Math.sin(t*15)):1),.35)}
       return}
     // ---- something on the fire
     if(s.t==='oven'){
       F.add('ovenq',x,0,z,{s:1,yaw:0});const k=s.out||s.in.length?1:.45;F.lamp(x,.8,z-.7,1.9,[1,.45,.12],1.2*k*A.lampK);if(s.out){item({id:s.out},x,.66,z-.42,1.25*bump)}else s.in.forEach((q,i)=>food(q,x+(i-(s.in.length-1)/2)*.24,.66,z-.44,1.15*bump,.4));
       if(k===1&&Math.random()<.25){const [px,py]=pt(x+.18,1.2,z+.18);air.emit({kind:K.SMOKE,x:px,y:py,vx:6,vy:-34,life:1.2,s0:6,s1:16,color:'#fff4e6',a:.35})}
     }else{
       F.add('stoveq',x,0,z,{s:1,yaw:yw});const cooking=s.in.length&&!s.soot&&(s.k>0||s.out),sh=cooking?Math.sin(t*34+s.i)*.012:0;if(cooking){for(let i=0;i<6;i++){const a=i/6*TAU+t,[px,py]=pt(x+Math.cos(a)*.21,.66,z+Math.sin(a)*.21);light.put(K.FLAME,px,py-3,4.4,9,0,.7,i%2?'#5ab8ff':'#ff9a3a',.85,i)}F.lamp(x,.8,z-.5,1.5,[1,.55,.2],.9*A.lampK)}
       if(s.t==='pan'){F.add('panq',x+sh,.655,z,{s:1.10*bump,yaw:.5});const q=s.out||s.in[0];if(q&&!s.soot)food(q,x+sh,.70+(cooking&&!s.out?Math.abs(Math.sin(t*9))*.015:0),z,1.42*bump,.5)}
       else{F.add('potq',x+sh,.655,z,{s:1.12*bump});const n=s.in.length;if(n&&!s.soot){const c=BROTH[s.out]||o.broth(s.in);F.add('brothq',x+sh,.86+n*.04,z,{s:1.24,tint:c});if(!s.out)s.in.forEach((q,i)=>{const a=i*2.1+t*(cooking?1.3:0);food(q,x+Math.cos(a)*.13,.86+n*.04+Math.sin(t*5+i)*.01,z+Math.sin(a)*.13,.62,a)});if(cooking&&Math.random()<.3){const [px,py]=pt(x+(Math.random()-.5)*.3,1.0,z);light.put(K.GLOW,px,py,5,5,0,0,'#fff',.5)}}}
       if(cooking&&Math.random()<(s.out?.32:.14)){const [px,py]=pt(x,1.02,z);air.emit({kind:K.SMOKE,x:px+(Math.random()-.5)*16,y:py,vx:(Math.random()-.5)*10,vy:-38,life:1.1,s0:6,s1:17,color:s.over>P.burn*.45&&P.burn?'#6a6470':'#ffffff',a:s.over>P.burn*.45&&P.burn?.6:.34})}
     }
     if(s.soot)food('sootq',x,s.t==='oven'?.66:.72,z-(s.t==='oven'?.42:0),1.3);
     if(s.fire>0){const u=.6+.5*s.fire;for(let i=0;i<4;i++){const [px,py]=pt(x+(i-1.5)*.18,.72,z-.1*(i%2));light.put(K.FLAME,px,py-16*u,13*u,30*u,Math.sin(t*3+i)*.15,.9,i%2?'#ff7a1a':'#ffb02a',1,i*1.7)}glow(x,1,z,52*u,'#ff6a1a',.6);F.lamp(x,1.1,z-.4,3.4,[1,.42,.10],2.6*u);if(Math.random()<.5){const [px,py]=pt(x,1.3,z);air.emit({kind:K.SMOKE,x:px+(Math.random()-.5)*24,y:py,vx:(Math.random()-.5)*16,vy:-60,life:1.4,s0:9,s1:26,color:'#3a3038',a:.7})}}
   }
   function floor(){
     for(let y=1;y<R.H-1;y++)for(let x=1;x<R.W-1;x++)if(R.floor(x,y)){
       const X=WX(x),Z=WZ(y),b=R.belts.get(R.key(x,y)),j=R.jets.find(q=>q.x===x&&q.y===y);
       if(b){F.add('beltq',X,0,Z,{s:1,yaw:b[0]?b[0]>0?0:Math.PI:b[1]>0?Math.PI/2:-Math.PI/2});const u=(t*1.05)%1,[px,py]=pt(X+b[0]*(u-.5),.02,Z-b[1]*(u-.5));light.put(K.GLOW,px,py,8,6,0,0,'#fff0a0',.35*Math.sin(u*Math.PI));continue}
       F.add('floor'+P.shop+((x+y)&1),X,0,Z,{s:1});
       if(j){const k=m.jet(j);F.add('jetq',X,.01,Z,{s:1});if(k){const [px,py]=pt(X,.02,Z);if(k>0){for(let i=0;i<5;i++){const a=i/5*TAU+t*3,[qx,qy]=pt(X+Math.cos(a)*.2,.1,Z+Math.sin(a)*.2);light.put(K.FLAME,qx,qy-22,13,34,Math.sin(t*9+i)*.12,.9,i%2?'#ff5a1a':'#ffc02a',1,i*2)}F.lamp(X,.9,Z,2.8,[1,.40,.08],2.4);light.put(K.GLOW,px,py-14,46,46,0,0,'#ff6a1a',.7)}else{light.put(K.RING,px,py,30,30*o.SP,0,.16,'#ff5a2a',-k*(.6+.4*Math.sin(t*22)),1);light.put(K.GLOW,px,py,24,18,0,0,'#ff6a2a',-k*.8)}}}
     }
     for(const p of R.pads)for(const [x,y] of p){const X=WX(x),Z=WZ(y),[px,py]=pt(X,.05,Z);const c=p===R.pads[0]?'#a05aff':'#3fb8ff';F.add('ring',X,0,Z,{s:.96,yaw:t*.6});light.put(K.VORTEX,px,py,25,25*o.SP,t*1.5,.3,c,.95,1);light.put(K.BEAM,px,py-28,13,34,0,0,c,.35)}
   }
   function guests(){
     m.seats.forEach((g,i)=>{
       if(!g)return;if(P.boss&&m.seats.findIndex(Boolean)!==i)return;const x=P.boss?0:o.seatX(i),z=R.H-.02+(P.boss?.55:.0),come=Math.min(1,g.t*1.6),e=1-(1-come)**2,s=P.boss?CHIEF[g.who]:GUEST[g.who]||.6,mad=g.wait<.25,hop=mad?Math.abs(Math.sin(t*9))*.07:Math.abs(Math.sin(t*3+i))*.02;
       F.add(g.who,x+(1-e)*(i%2?3:-3),hop,z,{s:s*(P.boss?1.12:1),yaw:turn(g,(1-e)*(i%2?-1:1)+Math.sin(t*.8+i)*.25,-1,.15),step:t*(come<1?11:3)+i,walk:come<1?1:.14,blow:g.happy>0?-1.8-.3*Math.sin(t*14):mad?.8+.5*Math.sin(t*12):0,side:mad?Math.sin(t*16)*.05:0,tint:g.gold?[1,.78,.15,.42]:mad?[1,.2,.1,.18+.1*Math.sin(t*10)]:undefined});
       if(g.gold&&Math.random()<.2){const [px,py]=pt(x+(Math.random()-.5)*.7,Math.random(),z);air.emit({kind:K.GLINT,x:px,y:py,life:.6,s0:9,s1:2,color:'#ffe27a'})}
     });
     // Fed guests go home hopping.
     for(const q of o.gone){const k=q.t/q.life;F.add(q.who,q.x+(q.x<0?-1:1)*Math.max(0,q.t-.55)*3.4,Math.abs(Math.sin(q.t*10))*(q.glad?.32:.04),R.H-.02+(P.boss?.55:0),{s:(P.boss?CHIEF[q.who]*1.12:GUEST[q.who]||.6),yaw:q.t<.55?0:(q.x<0?1:-1)*1.3,step:q.t*13,walk:q.t<.55?.2:1,blow:q.glad?-1.7-.4*Math.sin(q.t*16):.3,burn:k>.8?-(k-.8)*5:0,tint:q.gold?[1,.78,.15,.42]:undefined});if(q.glad&&q.item&&q.t<.6)item({id:'plate',on:q.item},q.x,.72,R.H-.45,1.1)}
   }
   function chef(){
     const s=.63,x=WX(m.x),z=WZ(m.y),b=m.busy>=0,st=m.room.st[m.target],aim=!m.going&&st&&(m.stick>=0||b),dx=aim?st.x-m.x:m.dx,dy=aim?st.y-m.y:m.dy,yaw=turn(m,dx,-dy,.34),go=m.going,h=o.hero.h,hurt=m.stun>0,win=m.done?.won;
     const chop=b&&st?.t==='b',wash=b&&st?.t==='s',carry=!!m.held,blow=hurt?-2:win?-1.7-.3*Math.sin(t*14):carry?-.92:chop?.7+.7*Math.abs(Math.sin(t*15)):wash?-.8-.25*Math.sin(t*14):b?-.7-.6*Math.abs(Math.sin(t*9)):o.hero.act>0?-1.2*o.hero.act:0;
     F.add('dream',x,h,z,{s,yaw,step:go?o.hero.walk*3.3:t*2.4,walk:go?1:.10,blow,side:hurt?Math.sin(t*30)*.12:o.hero.side,ahead:hurt?-.2:o.hero.lean+(b?.10:0),hot:hurt?.35:0,tint:hurt?[.25,.12,.10,.45]:m.party>0?[1,.7,.2,.10+.08*Math.sin(t*12)]:undefined});
     const fx1=-Math.sin(yaw),fz=-Math.cos(yaw);F.add('cookhat',x+fx1*o.hero.lean*.9,h+1.63*s+.015*Math.sin(t*(go?14:4)),z+fz*o.hero.lean*.9,{s:.86,yaw,ahead:-.18,side:hurt?.4:Math.sin(o.hero.walk*3.3)*.05*go});
     const [px,py]=pt(x,h+1.6*s+.40,z);light.put(K.FLAME,px,py-7,8,15,go?-.2:0,.8,'#ff7a22',1,3);
     if(m.held)item(m.held,x+fx1*.40,h+.44+(go?Math.abs(Math.sin(o.hero.walk*3.3))*.03:Math.sin(t*3)*.008),z+fz*.40,m.held.id==='plate'?1.22:1.5,yaw+.35);
     if(m.party>0){glow(x,.5,z,44,'#ffb02a',.34);F.lamp(x,1.1,z,2.6,[1,.62,.2],1.4)}
     if(m.pal>=0){const q=m.room.st[m.pal],free=[[0,1],[0,-1],[1,0],[-1,0]].find(([a,c])=>R.floor(q.x+a,q.y+c))||[0,1],X=WX(q.x+free[0]*.0),Z=WZ(q.y);const on=q.item&&o.CHOP[q.item.id];F.add('rabbit',X+(q.isle?.0:Math.sign(q.x-(R.W-1)/2)*.0),.62,Z+.34,{s:.38,yaw:0,step:t*3,walk:.1,blow:on?.6+.7*Math.abs(Math.sin(t*15)):0})}
   }
   function thief(){const q=m.thief;if(!q)return;const x=WX(q.x),z=WZ(q.y),up=Math.min(1,q.t/.7);const go=q.way.length>0&&q.t>.7;F.add('imp',x,go?Math.abs(Math.sin(t*12))*.05:0,z,{s:.56*up,yaw:turn(q,q.dx,-q.dy,.3),step:t*15,walk:go?1:.2,blow:q.item?-1:q.grab?-1.2:0});if(q.item)item(q.item,x,.86,z,1.2);const [px,py]=pt(x,.03,z);light.put(K.RING,px,py,28,28*o.SP,0,.2,'#ff4a6a',.6+.4*Math.sin(t*9),1)}

   return {
     get ready(){return F.got(FILES)},get lost(){return F.lost},get load(){return F.load3},air,
     tick(dt){t+=dt;air.tick(dt)},
     draw(c,w,h,S){
       if((light.war||0)!==kept){kept=light.war;F=PlayField.of(light,FILES)}if(!F?.got(FILES))return false;
       const T=c.getTransform(),dpr=S.dpr,sc=T.a/dpr,u=S.u*sc,ox=(T.a*S.ox+T.e)/dpr,oy=(T.d*S.oy+T.f)/dpr;
       F.clear();F.begin({pitch:o.PITCH,yaw:0,u,at:[S.cx,S.cz],x:ox,y:oy,w,h,range:40});
       c.save();o.over(c);light.at(c);light.soft=.5;const top=light.words(c);c.restore();
       for(const q of round){const [a,b]=o.screen(q.x,0,q.z);if(a>-90&&a<w+90&&b>-60&&b<h+160){if(A.kind===6||A.kind===8){const bob=Math.sin(t*.6+q.a)*.06;F.add('step'+(A.kind===6?3:4)+'0',q.x,-.5+bob,q.z,{s:.95,yaw:q.a});F.add(q.p[0],q.x,-.5+bob,q.z,{s:q.p[1]*.62,yaw:q.a})}else F.add(q.p[0],q.x,-.05,q.z,{s:q.p[1]*.78,yaw:q.a,side:Math.sin(t+q.a)*.012})}}
       if(A.kind===6||A.kind===8)for(let i=0;i<R.W;i++)F.add('step'+(A.kind===6?3:4)+(i&1),i-(R.W-1)/2,-.01,R.H-.05,{s:1.005});
       floor();for(const s of R.st)station(s);guests();thief();chef();
       // A thread of light to where the next step is, for newcomers.
       if(o.hint>=0){const s=R.st[o.hint],x=WX(s.x),z=WZ(s.y),[px,py]=pt(x,1.42+.10*Math.sin(t*6),z);light.put(K.GLOW,px,py,24,24,0,0,'#ffe45a',.8);light.put(K.SHARD,px,py,11,20,Math.PI,0,'#ffd23a',1);const [qx,qy]=pt(x,.64,z);light.put(K.RING,qx,qy,36+3*Math.sin(t*6),(36+3*Math.sin(t*6))*o.SP,0,.18,'#fff2a0',1,1)}
       for(const [x,y] of o.trail){const [px,py]=pt(WX(x),.05,WZ(y));light.put(K.GLOW,px,py,9,7,0,0,'#fff2b0',.8)}
       if(o.life&&Math.random()<.05)air.emit({kind:K.MOTE,x:(Math.random()-.5)*R.W*62,y:pt(0,0,-1)[1],vx:12,vy:-44,life:6,s0:3,s1:2,color:P.shop===4?'#ff8a3a':'#fff6d0',a:.7});
       air.draw(top);fx.draw(top);
       light.show(F.draw(...light.wide,t,{...A,fogs:[33,.018,-1.2,.10],sky:A.fog.map(v=>Math.min(1,v**(1/2.2))),hi:rgb(A.hi),lo:rgb(A.lo),area:[S.cx,S.cz+2,40,40],box:{x:0,mid:R.H/2-.2,wide:R.W/2+2,long:R.H/2+2.6}},!S.poor));
       return true
     },
     mood:f=>({amb:[1+f*.35,1+f*.30,1+f*.2],...A.grade,curve:.18,edge:A.night?.28:.10,glow:.8})
   }
 }
 return Object.freeze({create,arrange,FILES,BROTH})
})();
