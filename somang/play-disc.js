// The record shelf of the hymn drum. Every song is a disc in its painted
// jacket; the shelf is turned with a finger, and the disc in the middle slides
// out, spins and plays its refrain. Below it wait the five flavours of the
// song, each with how hard it is and the best grade so far.
// It draws on the playground's canvas and keeps its buttons in the hall.
globalThis.PlayDisc=(()=>{
 'use strict';
 const TAU=Math.PI*2,FLAVOUR=['순한맛','보통맛','매운맛','불꽃맛','천둥맛'],COLOR=['#5cc46a','#3da9ee','#ffab2e','#f4553c','#9a5cf0'];
 const CELL=240,FACE=236,COLS=7,CAROL=new Set(['silent','noel','joy','come','hark','jingle','angels','bells','green','kings','merry']);
 // Which picture belongs to which song: the order in which covers.py laid them.
 const COVER=['joyful','father','grace','silent','friend','noel','well','trust','sheaves','joy','fount','sweet','hail','praise','sunshine','come','roll','jingle','onward','fortress','angels','glory','hark','holy','jesus','hundred','slane','saints','kum','bells','green','kings','jesu','merry','michael'];
 const GRADES=[['S',.93],['A',.82],['B',.68],['C',0]],grade=k=>GRADES.find(g=>k>=g[1])[0];

 function create({S,P,el,sound,save,calm,head}){
   const pen=P.pen,H=globalThis.PlayHymn,PIC='art/pl-disc.webp'+pen.VER,num=n=>n.toLocaleString('ko');
   let W=1,HH=1,t=0,pos=0,aim=0,vel=0,drag=null,rest=9,flavour=0,shelf='all',spin=0,out=0,played=0,G=null,faces=new Map(),mist=new Map(),list=[],shown=-1;
   const wide=()=>W>HH*1.05,all=H.discs(),shelves={all:()=>true,hymn:d=>!CAROL.has(d.tune),carol:d=>CAROL.has(d.tune)};
   const box=()=>P.box(S),at=i=>list[((i%list.length)+list.length)%list.length],now=()=>at(Math.round(aim)),lv=()=>now().levels[flavour];
   const mark=(l,b=box())=>b.top[l-1]?grade(b.top[l-1]/H.most(l)):'';
   const sheet=()=>pen.picture(PIC),cell=d=>{const i=COVER.indexOf(d.tune);return [i%COLS*CELL,Math.floor(i/COLS)*CELL]};
   function fill(name,keep){shelf=name;list=all.filter(shelves[name]);const i=list.findIndex(d=>d.tune===keep);pos=aim=Math.max(0,i);vel=0;shown=-1}

   // ------------------------------------------------------------- the page
   function open(level){
     const b=box(),l=level||b.song||all[0].levels[0],d=all.find(q=>q.levels.includes(l))||all[0];
     flavour=Math.max(0,d.levels.indexOf(l));fill(shelves[shelf](d)?shelf:'all',d.tune);out=0;frame()
   }
   function frame(){
     el.className='disc';
     el.innerHTML=head()+'<div class="pdShelf">'+[['all','전체'],['hymn','찬송'],['carol','캐럴']].map(([k,n])=>'<button data-play="shelf" data-key="'+k+'" class="'+(k===shelf?'on':'')+'">'+n+'</button>').join('')+'<button class="mix" data-play="mix" aria-label="아무 곡이나">'+pen.chip('g-box-luck',1.7)+'</button></div>'+
       '<div class="pdTurn" role="slider" tabindex="0" aria-label="음반 고르기"></div><div class="pdInfo"></div>';
     const q=el.querySelector('.pdTurn');
     q.addEventListener('pointerdown',e=>{if(drag)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,x0:e.clientX,from:pos,t:e.timeStamp,far:0};vel=0;try{q.setPointerCapture(e.pointerId)}catch{}});
     q.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const d=(e.clientX-drag.x)/step(),dt=Math.max(8,e.timeStamp-drag.t);drag.x=e.clientX;drag.t=e.timeStamp;drag.far=Math.max(drag.far,Math.abs(e.clientX-drag.x0));pos-=d;vel=vel*.5-d/dt*500;aim=Math.round(pos);turned()});
     const end=e=>{
       if(drag?.id!==e.pointerId)return;const tap=drag.far<8;drag=null;
       if(tap&&e.type==='pointerup'){const r=q.getBoundingClientRect(),d=(e.clientX-r.left-r.width/2)/step(),k=Math.abs(d)<.62?0:Math.sign(d)*Math.max(1,Math.round(Math.abs(d)));if(k)go(Math.round(pos)+k);else el.querySelector('[data-play=go]')?.click()}
       else go(Math.round(pos+Math.max(-3,Math.min(3,vel*.16))));vel=0
     };
     q.addEventListener('pointerup',end);q.addEventListener('pointercancel',end);
     q.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();e.stopPropagation();go(aim+k)}});
     G=null;shown=-1;turned(true)
   }
   function go(i){aim=i;turned()}
   function turned(first){
     const i=all.indexOf(now());if(i===shown)return;shown=i;rest=0;played=0;out=0;H.taste(0);if(!first)sound('swap');info()
   }
   function info(){
     const q=el.querySelector('.pdInfo');if(!q)return;const d=now(),b=box(),l=lv(),top=b.top[l-1],m=b.marks.hymn[l-1]||0,c=H.chart(l);
     q.style.setProperty('--c',COLOR[flavour]);
     q.innerHTML='<h3>'+d.name+(d.levels.some(x=>P.did(S,'hymn',x))?'':'<em>NEW</em>')+'</h3><p class="pdBy">'+d.by+' · '+Math.round(c.bpm)+' BPM</p>'+
       '<div class="pdFlav">'+d.levels.map((x,i)=>{const r=mark(x,b);return '<button data-play="flav" data-i="'+i+'" class="'+(i===flavour?'on':'')+'" style="--c:'+COLOR[i]+'" aria-label="'+FLAVOUR[i]+' '+H.hard(x)+'"><b>'+H.hard(x)+'</b><small>'+FLAVOUR[i].slice(0,-1)+'</small>'+(r?'<i class="r'+r+'">'+r+'</i>':'')+'</button>'}).join('')+'</div>'+
       '<div class="pdBest">'+pen.chip('crown',1.7)+'<b>'+(top?num(top):'-')+'</b><span>'+[0,1,2].map(i=>pen.chip('star',1.6,{cls:m>>i&1?'':'off'})).join('')+'</span></div>'+
       '<button class="big green" data-play="go" data-lv="'+l+'">시작!</button>'
   }
   function press(a,b){
     if(a==='flav'){flavour=+b.dataset.i;sound('pop');played=rest>.3?0:played;rest=Math.min(rest,.1);info();return true}
     if(a==='shelf'){const keep=now().tune;fill(b.dataset.key,keep);sound('page');frame();return true}
     if(a==='mix'){sound('clock');go(Math.round(pos)+3+Math.floor(Math.random()*Math.max(1,Math.min(9,list.length-4))));return true}
     return false
   }

   // ------------------------------------------------------------- the picture
   function place(){
     const r=el.getBoundingClientRect(),q=el.querySelector('.pdTurn')?.getBoundingClientRect();if(!q||q.height<20)return;
     const h=q.height,s=Math.min(h*.70,q.width*(wide()?.36:.56),320);G={x:q.left-r.left+q.width/2,y:q.top-r.top+h*.47,s,w:q.width}
   }
   const step=()=>(G?.s||180)*.62;
   // A round face of the disc: the picture, the rainbow, the clear ring, the hole.
   function face(d){
     let q=faces.get(d.tune);if(q)return q;const im=sheet();if(!im)return null;
     q=document.createElement('canvas');q.width=q.height=512;const c=q.getContext('2d'),[x,y]=cell(d);c.translate(256,256);
     c.save();c.beginPath();c.arc(0,0,252,0,TAU);c.clip();c.drawImage(im,x+3,y+3,FACE-6,FACE-6,-256,-256,512,512);
     const g=c.createRadialGradient(0,0,60,0,0,252);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.9,'rgba(20,10,60,.05)');g.addColorStop(1,'rgba(20,10,60,.4)');c.fillStyle=g;c.fillRect(-256,-256,512,512);
     c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=1;for(let i=84;i<250;i+=6){c.beginPath();c.arc(0,0,i,0,TAU);c.stroke()}c.restore();
     c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=5;c.beginPath();c.arc(0,0,250,0,TAU);c.stroke();
     c.fillStyle='#e9ecfb';c.beginPath();c.arc(0,0,74,0,TAU);c.fill();c.strokeStyle='rgba(120,120,180,.55)';c.lineWidth=3;c.stroke();c.beginPath();c.arc(0,0,52,0,TAU);c.stroke();
     c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,30,0,TAU);c.fill();c.globalCompositeOperation='source-over';c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(0,0,32,0,TAU);c.stroke();
     if(faces.size>6)faces.delete(faces.keys().next().value);faces.set(d.tune,q);return q
   }
   // The room takes the colours of the jacket: a tiny copy, blown up soft.
   function air(d){
     let q=mist.get(d.tune);if(q)return q;const im=sheet();if(!im)return null;const a=document.createElement('canvas');a.width=a.height=7;const [x,y]=cell(d),k=a.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(im,x+4,y+4,FACE-8,FACE-8,0,0,7,7);
     q=document.createElement('canvas');q.width=q.height=96;const c=q.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(a,.5,.5,6,6,0,0,96,96);
     const g=c.createLinearGradient(0,0,0,96);g.addColorStop(0,'rgba(34,20,84,.55)');g.addColorStop(.5,'rgba(40,24,96,.28)');g.addColorStop(1,'rgba(26,14,66,.86)');c.fillStyle=g;c.fillRect(0,0,96,96);mist.set(d.tune,q);return q
   }
   function shine(c,x,y,r){
     // The rainbow stands still while the disc turns beneath it.
     const q=pen.stamp?.('cdshine',512,512,g=>{g.beginPath();g.arc(0,0,250,0,TAU);g.arc(0,0,74,0,TAU,true);g.clip('evenodd');
       for(const [a,w] of [[-.72,.36],[-.72+Math.PI,.36],[.86,.17],[.86+Math.PI,.17]]){const h=g.createConicGradient(a-w,0,0);for(const [k,col] of [[0,'255,90,160,0'],[.2,'255,150,120,.30'],[.38,'255,240,140,.42'],[.5,'255,255,255,.66'],[.62,'140,240,255,.42'],[.8,'150,140,255,.30'],[1,'150,120,255,0']])h.addColorStop(k*w/Math.PI,'rgba('+col+')');h.addColorStop(Math.min(1,w/Math.PI+.001),'rgba(0,0,0,0)');g.fillStyle=h;g.beginPath();g.moveTo(0,0);g.arc(0,0,252,a-w,a+w);g.fill()}
     },1);if(q)pen.lay(c,q,x,y,r/252)
   }
   function jacket(c,d,x,y,s,sx=1,dim=0){
     const im=sheet(),r=s*.045;c.save();c.translate(x,y);c.scale(sx,1);
     c.fillStyle='rgba(16,6,50,.30)';pen.round(c,-s/2-3,-s/2+s*.05,s+6,s,r);c.fill();
     c.fillStyle='#fffaf0';pen.round(c,-s/2-s*.02,-s/2-s*.02,s*1.04,s*1.04,r);c.fill();
     if(im){const [X,Y]=cell(d);c.drawImage(im,X+3,Y+3,FACE-6,FACE-6,-s/2,-s/2,s,s)}
     const g=c.createLinearGradient(-s/2,-s/2,s*.3,s/2);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.3,'rgba(255,255,255,.06)');g.addColorStop(.31,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-s/2,-s/2,s,s);
     c.fillStyle='rgba(30,14,70,.22)';c.fillRect(-s/2,-s/2,s*.035,s);
     if(dim>0){c.fillStyle='rgba(24,12,64,'+dim+')';pen.round(c,-s/2-s*.02,-s/2-s*.02,s*1.04,s*1.04,r);c.fill()}
     c.restore()
   }
   function draw(c){
     if(!list.length)return;if(!G)place();const d=now(),a=air(d),beat=H.chart(lv()).bpm/60,b=(t*beat)%1,hop=calm()?0:(1-b)**2,live=globalThis.Sounds?.track?.on?.();
     if(a){c.imageSmoothingEnabled=true;c.drawImage(a,0,0,W,HH)}else{c.fillStyle='#3a2670';c.fillRect(0,0,W,HH)}
     if(!G)return;const {x,y,s}=G;
     // beams from above, and the lights of the desk dancing to the beat
     c.save();c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const q=(i-2)*.30+Math.sin(t*.35+i*1.7)*.12;c.fillStyle='rgba(255,255,255,'+(.030+.022*hop)+')';c.beginPath();c.moveTo(W/2+(i-2)*W*.16,-20);c.lineTo(W/2+(i-2)*W*.16+Math.tan(q-.10)*HH,HH);c.lineTo(W/2+(i-2)*W*.16+Math.tan(q+.10)*HH,HH);c.fill()}c.restore();
     const fy=y+s*.60;
     {const n=wide()?28:22,w=G.w/n;for(let i=0;i<n;i++){const k=Math.abs(Math.sin(i*1.9+Math.floor(t*beat*2)*2.3))*(live&&!calm()?.4+.6*hop:.16)*(1-Math.abs(i/n-.5)*1.2),h=s*.34*Math.max(.04,k);c.fillStyle='rgba(255,255,255,.17)';pen.round(c,x-G.w/2+i*w+w*.18,fy-h,w*.64,h,3);c.fill()}}
     c.save();c.beginPath();c.ellipse(x,fy+s*.02,G.w*.62,s*.15,0,0,TAU);const g=c.createRadialGradient(x,fy,4,x,fy,G.w*.6);g.addColorStop(0,'rgba(255,255,255,'+(.26+.12*hop)+')');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fill();c.restore();
     // the neighbours on the shelf, the farthest first
     const mid=Math.round(pos),L=Math.min(wide()?2:3,Math.floor((list.length-1)/2)),row=[];for(let i=-L;i<=L;i++)row.push(mid+i);
     row.sort((p,q)=>Math.abs(q-pos)-Math.abs(p-pos));
     for(const i of row){
       const o=i-pos,k=Math.abs(o),n=Math.sign(o)*(Math.min(1,k)*.96+Math.max(0,k-1)*.44),z=s*(1-.30*Math.min(1,k)-.09*Math.max(0,k-1)),q=at(i),front=i===Math.round(aim)&&k<.5,e=pen.ease(0,1,1-(1-Math.min(1,out))**3);
       if(front&&e>.01){const f=face(q),R=s*.49,dx=x+s*.30*e;if(f){c.fillStyle='rgba(16,6,50,.28)';c.beginPath();c.arc(dx+3,y+7,R,0,TAU);c.fill();c.save();c.translate(dx,y);c.rotate(spin);c.drawImage(f,-R,-R,R*2,R*2);c.restore();shine(c,dx,y,R)}}
       jacket(c,q,x+n*s-(front?s*.20*e:0),y+(k<1?0:s*.02*k),z*(front?1+.018*hop*e:1),1-.26*Math.min(1,k),Math.min(.62,.30*k))
     }
     // notes that rise while the refrain plays
     if(live&&!calm())for(let i=0;i<7;i++){const k=(t*.28+i/7)%1,X=x+Math.sin(i*2.4+t*.6)*s*.95,Y=y+s*.45-k*s*1.15,z=s*.05*(1+(i%3)*.25);c.globalAlpha=Math.sin(k*Math.PI)*.9;c.fillStyle=['#ffe27a','#ff9cc4','#9fe8ff'][i%3];c.beginPath();c.ellipse(X,Y,z,z*.74,-.4,0,TAU);c.fill();c.fillRect(X+z*.72,Y-z*3,z*.3,z*3);c.beginPath();c.moveTo(X+z*.72,Y-z*3);c.quadraticCurveTo(X+z*2,Y-z*2.6,X+z*1.6,Y-z*1.4);c.quadraticCurveTo(X+z*1.7,Y-z*2.2,X+z*.72,Y-z*2.2);c.fill();c.globalAlpha=1}
   }
   function tick(dt){
     t+=dt;
     if(!drag){const d=aim-pos;pos+=d*Math.min(1,dt*11);if(Math.abs(d)<.002)pos=aim}
     rest+=dt;const still=!drag&&Math.abs(aim-pos)<.04;
     if(still&&rest>.12)out=Math.min(1,out+dt*3.2);else if(!still)out=Math.max(0,out-dt*6);
     spin+=dt*(out>.2?2.6:.4);
     if(still&&rest>.45&&!played){played=1;H.taste(lv())}
   }
   return {open,press,tick,draw,size(w,h){W=w;HH=h;G=null},get level(){return lv()},get song(){return now()},get list(){return list}}
 }
 return Object.freeze({create,COVER,FLAVOUR,COLOR,grade})
})();
