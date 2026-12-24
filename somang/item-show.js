'use strict';
// What did I use, and how does it break things? The item itself does the work,
// each in its own way, and little else is drawn while it does:
//   stripe  an arrow runs out along the line and carries the pieces off
//   bomb    swells and blows its neighbours outward
//   rainbow a thread to every piece of the colour, then they pop
//   prism   arrows along the diagonals
//   hammer  comes down and flattens · bolt  strikes and jolts the lines
//   magnet  pulls every piece of the colour into itself
// Nothing waits for it: pieces go one by one as the item reaches them.
globalThis.ItemShow=(()=>{
 const N=7,U=100/N,X=i=>i%N,Y=i=>i/N|0,sign=Math.sign;
 const far=(i,j)=>Math.max(Math.abs(X(i)-X(j)),Math.abs(Y(i)-Y(j)));
 const TOOLS={hammer:'hammer',cross:'bolt',magnet:'magnet',bomb:'bomb'};
 // Tools move before they strike; a swapped power has already moved.
 const LEAD={hammer:130,bolt:110,magnet:90,bomb:120},lead=f=>f.tool?LEAD[f.p]:0;
 function sources(step,tool){
   const own=tool&&TOOLS[tool.kind]?[{i:tool.i,p:TOOLS[tool.kind],tool:tool.kind}]:[];
   const wide=step.duet?.title==='왕번개 합주!'?step.duet.a:-1;
   return [...own,...step.fired].map(f=>f.i===wide?{...f,wide:true}:f)
 }
 // Does this item reach the cell in its own way?
 function reaches({i,p,wide},j,step){
   const dx=Math.abs(X(i)-X(j)),dy=Math.abs(Y(i)-Y(j)),w=wide?1:0;
   if(wide)return dx<=1||dy<=1;
   if(p==='row')return dy<=w;if(p==='col')return dx<=w;
   if(p==='bolt')return !dx||!dy;if(p==='prism')return dx===dy;
   if(p==='bomb')return dx<=1&&dy<=1;if(p==='hammer')return i===j;
   if(p==='magnet')return true;
   if(p==='rainbow')return step.before[j].c===(step.fired.find(f=>f.i===i)?.c??-2);
   return false
 }
 // For each piece that goes: which item takes it, and when.
 function plan(step,from,stride){
   const at=new Map();if(!from.length)return at;
   for(const j of step.removed){
     let best=null;
     for(const f of from){
       const own=reaches(f,j,step),d=far(f.i,j),score=(own?0:20)+d;
       if(!best||score<best.score)best={score,f,d,own}
     }
     const {f,d,own}=best;
     at.set(j,{f,p:own?f.wide?(Math.abs(Y(f.i)-Y(j))<=1?'row':'col'):f.p:'',t:lead(f)+Math.min(5.5,d)*stride})
   }
   return at
 }
 // How one piece leaves: it fills with light when the item reaches it, leans
 // the way it is struck and bursts (`lag` later). `push` is that way.
 function leave(j,{f,p,t}){
   const i=f.i,dx=X(j)-X(i),dy=Y(j)-Y(i),len=Math.hypot(dx,dy)||1;
   const tail=p==='magnet'?150:p==='hammer'?120:115,ms=t+tail,o=v=>(t+v)/ms;
   const start=t>30?[{transform:'none',offset:0},{transform:'none',offset:o(0)}]:[{transform:'none',offset:0}];
   const gone=(x,y,s=1.32)=>[{transform:'translate('+x*.5+'%,'+y*.5+'%) scale(1.2)',opacity:1,offset:o(60)},{transform:'translate('+x+'%,'+y+'%) scale('+s+')',opacity:0,offset:1}];
   let end,push=null,lag=70;
   if(p==='magnet'&&i!==j)end=[{transform:'translate('+-dx*22+'%,'+-dy*22+'%) scale(1.1)',offset:o(tail*.4)},{transform:'translate('+-dx*100+'%,'+-dy*100+'%) scale(.35)',opacity:1,offset:.98},{transform:'translate('+-dx*100+'%,'+-dy*100+'%) scale(0)',opacity:0,offset:1}];
   else if(p==='hammer'){lag=30;end=[{transform:'translateY(30%) scale(1.35,.32)',opacity:1,offset:o(45)},{transform:'translateY(34%) scale(1.6,.15)',opacity:0,offset:1}]}
   else if(p==='bolt')end=[{transform:'translateX(-9%) scale(1.08)',offset:o(25)},{transform:'translateX(9%) scale(1.14)',offset:o(50)},{transform:'scale(1.22)',opacity:1,offset:o(75)},{transform:'scale(1.35)',opacity:0,offset:1}];
   else{
     push=i===j?null:p==='row'?[sign(dx),0]:p==='col'?[0,sign(dy)]:p==='prism'?[sign(dx)*.7,sign(dy)*.7]:p==='bomb'?[dx/len,dy/len]:null;
     end=gone(push?push[0]*26:0,push?push[1]*26:0)
   }
   return {frames:[...start,...end],ms,t,push,lag,pull:p==='magnet'&&i!==j?[-dx,-dy]:null}
 }
 // The plain match: a breath of light, then the burst.
 const POP={t:0,ms:130,lag:62,frames:[{transform:'scale(1)'},{transform:'scale(1.24)',opacity:1,offset:.5},{transform:'scale(1.36)',opacity:0}]};
 // Where the item itself goes off, and how large.
 function shows(step,from,at,cellOf){
   const out=[],big=step.duet?1.5:0;
   for(const f of from.slice(0,6)){
     const mine=[...at.values()].filter(a=>a.f===f),last=Math.max(0,...mine.map(a=>a.t)),c=cellOf(f.i),all=[1,7,3,0,5];
     const put=(size,time,colors,sparks)=>out.push({...c,size,at:time,colors,sparks});
     if(f.p==='bomb')put(3.7+big,lead(f)+10,[c.c,c.c,5],16);
     else if(f.p==='magnet')put(3.4,last+125,[c.c],16);
     else if(f.p==='rainbow')put(3.2+big,Math.max(60,last*.4),all,14);
     else if(f.p==='bolt')put(2.6,LEAD.bolt-10,[1,6],10);
     else if(f.p==='prism')put(2.4+big,20,[6,3,7],8);
     else if(f.p==='row'||f.p==='col')put(1.9+big,10,[c.c],6)
   }
   return out.slice(0,4)
 }
 function lane(id,over){
   let el=document.getElementById(id);
   if(!el){
     el=document.createElement('div');el.id=id;el.className='sweep';el.setAttribute('aria-hidden','true');
     const board=document.getElementById('board');over?board.append(el):board.insertBefore(el,document.getElementById('pieces'))
   }
   return el
 }
 // The item and what it sends out. `once` plays an element and drops it.
 function play(step,from,at,stride,{once,small=false}){
   if(!from.length)return;
   const under=lane('sweep',false),over=lane('sweepTop',true),seen=new Set();
   const put=(host,cls,css,frames,ms,ease='linear',delay=0,html='')=>{const e=document.createElement('i');e.className=cls;e.style.cssText=css;e.innerHTML=html;host.append(e);once(e,frames,ms,ease,delay)};
   const box=(i,k=0)=>'left:'+(X(i)-k)*U+'%;top:'+(Y(i)-k)*U+'%;';
   const line=(i,turn,n,cls,t,delay)=>put(over,cls,'left:'+(X(i)+.5)*U+'%;top:'+(Y(i)+.5)*U+'%;width:'+n*U+'%',
     [{transform:'rotate('+turn+'rad) scaleX(.02)',opacity:1},{transform:'rotate('+turn+'rad) scaleX(1)',opacity:1,offset:t/(t+130)},{transform:'rotate('+turn+'rad) scale(1,.15)',opacity:0}],t+130,'linear',delay);
   // An arrow from the item to the rim.
   const arrow=(i,vx,vy,tone)=>{
     const n=Math.min(!vx?N:vx<0?X(i):N-1-X(i),!vy?N:vy<0?Y(i):N-1-Y(i))+.3,key=vx+','+vy+':'+(vy===0?Y(i):vx===0?X(i):i);
     if(n<1||seen.has(key))return;seen.add(key);
     const t=n*stride,turn=Math.atan2(vy,vx);
     line(i,turn,n*Math.hypot(vx,vy),'ray '+tone,t,0);
     put(over,'tip '+tone,box(i),[{transform:'rotate('+turn+'rad) scale(.6)',opacity:1},{transform:'translate('+vx*n*100+'%,'+vy*n*100+'%) rotate('+turn+'rad) scale(1)',opacity:1,offset:t/(t+90)},{transform:'translate('+vx*(n+.3)*100+'%,'+vy*(n+.3)*100+'%) rotate('+turn+'rad) scale(.7)',opacity:0}],t+90)
   };
   from.slice(0,10).forEach((f,order)=>{
     const {i,p,wide}=f,mine=[...at].filter(([j,a])=>a.f===f&&j!==i),last=Math.max(0,...mine.map(([,a])=>a.t));
     // The stream of light has the colour of the piece it came from.
     const tone='c'+(step.before[i].c??2);
     const rows=wide?[-1,0,1]:[0];
     if(p==='row'||wide)for(const k of rows){const j=i+k*N;if(Y(i)+k<0||Y(i)+k>=N)continue;arrow(j,-1,0,tone);arrow(j,1,0,tone)}
     if(p==='col'||wide)for(const k of rows){const j=i+k;if(X(i)+k<0||X(i)+k>=N)continue;arrow(j,0,-1,tone);arrow(j,0,1,tone)}
     if(p==='prism')for(const vx of [-1,1])for(const vy of [-1,1])arrow(i,vx,vy,'ice');
     if(p==='bomb'){const k=step.duet?.title==='쌍둥이 폭죽!'?2:1;put(under,'boom',box(i,k)+'width:'+(2*k+1)*U+'%;height:'+(2*k+1)*U+'%',[{transform:'scale(.25)',opacity:1},{transform:'scale(1)',opacity:1,offset:.38},{transform:'scale(1.06)',opacity:0}],340,'ease-out',lead(f))}
     if(p==='rainbow')mine.slice(0,20).forEach(([j,a])=>{const dx=X(j)-X(i),dy=Y(j)-Y(i);line(i,Math.atan2(dy,dx),Math.hypot(dx,dy),'thread',Math.max(60,a.t),0)});
     if(p==='bolt'){
       const zig=(turn,n)=>n&&line(i,turn,n+.5,'zig',90,LEAD.bolt-20);
       zig(Math.PI,X(i));zig(0,N-1-X(i));zig(-Math.PI/2,Y(i));zig(Math.PI/2,N-1-Y(i))
     }
     // The one in charge: a little larger than life, above the rest.
     if(small||order>2)return;
     const stay=Math.max(210,last+90);
     if(f.tool){
       const icon='<span class="gearIcon '+f.tool+'"></span>';
       if(p==='hammer')put(over,'itemHero',box(i)+'transform-origin:80% 90%',[{transform:'translate(45%,-55%) rotate(35deg) scale(1.2)',opacity:1},{transform:'translate(45%,-70%) rotate(55deg) scale(1.5)',opacity:1,offset:.28},{transform:'translate(25%,-20%) rotate(-28deg) scale(1.5)',opacity:1,offset:.46},{transform:'translate(25%,-20%) rotate(-24deg) scale(1.5)',opacity:1,offset:.8},{transform:'translate(30%,-40%) rotate(0) scale(1.2)',opacity:0}],LEAD.hammer/.46,'ease-in-out',0,icon);
       else if(p==='bolt')put(over,'itemHero',box(i),[{transform:'translateY(-170%) scale(1.1)',opacity:0},{transform:'translateY(0) scale(1.5)',opacity:1,offset:.32},{transform:'scale(1.4)',opacity:1,offset:.78},{transform:'scale(1.1)',opacity:0}],LEAD.bolt/.32,'ease-in',0,icon);
       else if(p==='bomb')put(over,'itemHero',box(i),[{transform:'translateY(-60%) scale(.8)',opacity:0},{transform:'scale(1.35)',opacity:1,offset:.45},{transform:'scale(1.2,1.1)',opacity:1,offset:.7},{transform:'scale(1.7)',opacity:0}],LEAD.bomb/.7,'ease-out',0,icon);
       else{const ms=stay+190;put(over,'itemHero',box(i),[{transform:'scale(.6)',opacity:0},{transform:'scale(1.5)',opacity:1,offset:70/ms},{transform:'scale(1.38)',offset:.5},{transform:'scale(1.5)',opacity:1,offset:.88},{transform:'scale(.9)',opacity:0}],ms,'ease-out',0,icon)}
       return
     }
     const own=document.getElementById('w'+step.before[i].id)?.firstChild;if(!own||p==='butterfly')return;
     const el=own.cloneNode(true);el.dataset.p=p;
     put(over,'itemHero',box(i),[{transform:'scale(1)',opacity:1},{transform:'scale(1.3)',opacity:1,offset:.25},{transform:'scale(1.22)',opacity:1,offset:.75},{transform:'scale(p)'.replace('p',p==='bomb'?1.5:.7),opacity:0}],p==='bomb'?190:stay+60,'ease-out',0,el.outerHTML)
   })
 }
 const icon=k=>'<span class="gearIcon '+k+'"></span>',spot=(i,w=1)=>'left:'+(X(i)-(w-1)/2)*U+'%;top:'+(Y(i)-(w-1)/2)*U+'%;width:'+w*U+'%;height:'+w*U+'%';
 // Pieces that made a new special slide together into it.
 function joins(step){
   const to=new Map();
   for(const m of step.made)for(const j of step.removed){
     if(j===m||step.before[j].c!==step.before[m].c||X(j)!==X(m)&&Y(j)!==Y(m)||far(j,m)>4)continue;
     const d=far(j,m),dx=sign(X(j)-X(m)),dy=sign(Y(j)-Y(m));let run=true;
     for(let k=1;k<d;k++)if(step.before[m+k*(dx+dy*N)].c!==step.before[m].c)run=false;
     if(run)to.set(j,m)
   }
   return to
 }
 function join(j,m){
   const x=(X(m)-X(j))*100,y=(Y(m)-Y(j))*100;
   return {ms:150,t:0,to:m,frames:[{transform:'none',opacity:1},{transform:'translate('+x*-.06+'%,'+y*-.06+'%) scale(1.08)',offset:.25},{transform:'translate('+x+'%,'+y+'%) scale(.6)',opacity:1,offset:.95},{transform:'translate('+x+'%,'+y+'%) scale(0)',opacity:0}]}
 }
 // Helpers that change the board rather than break it.
 function helper(kind,i,{once,cells=[]}){
   const over=lane('sweepTop',true),put=(css,frames,ms,ease='ease-in-out')=>{const e=document.createElement('i');e.className='itemHero';e.style.cssText=css;e.innerHTML=icon(kind);over.append(e);once(e,frames,ms,ease)};
   if(kind==='pin')put(spot(i),[{transform:'translate(-160%,-190%) rotate(-25deg) scale(1.1)',opacity:0},{transform:'translate(-70%,-150%) rotate(12deg) scale(1.3)',opacity:1,offset:.35},{transform:'translate(20%,-55%) rotate(-10deg) scale(1.3)',opacity:1,offset:.7},{transform:'translate(0,0) scale(.8)',opacity:.4}],260);
   if(kind==='wand')put(spot(i)+';transform-origin:15% 90%',[{transform:'translate(50%,-60%) rotate(25deg) scale(1.2)',opacity:0},{transform:'translate(50%,-60%) rotate(35deg) scale(1.4)',opacity:1,offset:.25},{transform:'translate(30%,-40%) rotate(-25deg) scale(1.4)',opacity:1,offset:.6},{transform:'translate(40%,-60%) rotate(10deg) scale(1.2)',opacity:0}],420);
   if(kind==='brush'){
     // The brush visits the cells in the order they are painted.
     const stops=cells.map((j,k)=>({transform:'translate('+((X(j)-X(i))*100+25)+'%,'+((Y(j)-Y(i))*100-45)+'%) rotate('+(k%2?18:-14)+'deg) scale(1.35)',opacity:1}));
     put(spot(i),[{...stops[0],opacity:0},...stops,{...stops.at(-1),opacity:0}],cells.length*48+90,'linear')
   }
   if(kind==='clock')put(spot(24),[{transform:'scale(.8)',opacity:0},{transform:'scale(2.1)',opacity:1,offset:.2},{transform:'scale(2.1) rotate(180deg)',opacity:1,offset:.7},{transform:'scale(1.4) rotate(180deg)',opacity:0}],620);
   if(kind==='shuffle')put(spot(24),[{transform:'scale(.8)',opacity:0},{transform:'scale(2.3) rotate(160deg)',opacity:1,offset:.25},{transform:'scale(2.3) rotate(560deg)',opacity:1,offset:.75},{transform:'scale(1.2) rotate(720deg)',opacity:0}],440,'linear')
 }
 // The armed tool hovers over the cell it would work on.
 function aim(kind,i){
   let el=document.getElementById('aimTool');
   if(i<0||!kind){el?.remove();return}
   if(!el){el=document.createElement('i');el.id='aimTool';lane('sweepTop',true).append(el)}
   if(el.dataset.k!==kind){el.dataset.k=kind;el.innerHTML=icon(kind)}
   const low=Y(i)<1;
   el.style.cssText='left:'+X(i)*U+'%;top:'+(Y(i)+(low?.75:-.85))*U+'%'
 }
 return {sources,plan,leave,play,shows,POP,joins,join,helper,aim}
})();
