'use strict';
// What did I use, and how does it break things? The item itself does the work,
// each in its own way, and little else is drawn while it does:
//   stripe  an arrow runs out along the line and carries the pieces off
//   bomb    swells and blows its neighbours outward
//   rainbow a thread to every piece of the colour, then they pop
//   prism   arrows along the diagonals
//   hammer  comes down and flattens · bolt  strikes and jolts the lines
//   magnet  pulls every piece of the colour into itself
// Nothing waits for it: its reach lights up at once, and then the pieces go
// one by one as the item gets to them, slowly enough to follow by eye.
globalThis.ItemShow=(()=>{
 const N=7,U=100/N,X=i=>i%N,Y=i=>i/N|0,sign=Math.sign;
 const far=(i,j)=>Math.max(Math.abs(X(i)-X(j)),Math.abs(Y(i)-Y(j)));
 const TOOLS={hammer:'hammer',cross:'bolt',magnet:'magnet',bomb:'bomb'};
 // A bomb piece swells inside its ring; everything it does starts as it bursts.
 const FUSE=165;
 // Tools move before they strike; a swapped power has already moved.
 const LEAD={hammer:135,bolt:130,magnet:110,bomb:160},lead=f=>f.tool?LEAD[f.p]:f.p==='bomb'?FUSE:0;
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
   // The magnet itself bursts last, with everything it caught.
   for(const [j,a] of at)if(a.p==='magnet'&&a.f.i===j)a.t=Math.max(a.t,...[...at.values()].filter(q=>q.f===a.f&&q!==a).map(q=>q.t+75));
   return at
 }
 // How one piece leaves: it fills with light when the item reaches it, leans
 // the way it is struck and bursts (`lag` later). `push` is that way.
 function leave(j,{f,p,t}){
   const i=f.i,dx=X(j)-X(i),dy=Y(j)-Y(i),len=Math.hypot(dx,dy)||1;
   const tail=p==='magnet'?150:p==='hammer'?120:115,ms=t+tail,o=v=>(t+v)/ms;
   const start=t>30?[{transform:'none',offset:0},{transform:'none',offset:o(0)}]:[{transform:'none',offset:0}];
   // It swells with light, then folds up into a twinkle instead of fading away.
   const gone=(x,y)=>[{transform:'translate('+x*.5+'%,'+y*.5+'%) scale(1.24)',opacity:1,offset:o(62)},{transform:'translate('+x+'%,'+y+'%) rotate('+(x<0?-50:50)+'deg) scale(.08)',opacity:.9,offset:1}];
   let end,push=null,lag=70;
   if(p==='magnet'&&i!==j)end=[{transform:'translate('+-dx*22+'%,'+-dy*22+'%) scale(1.1)',offset:o(tail*.4)},{transform:'translate('+-dx*100+'%,'+-dy*100+'%) scale(.35)',opacity:1,offset:.98},{transform:'translate('+-dx*100+'%,'+-dy*100+'%) scale(0)',opacity:0,offset:1}];
   else if(p==='magnet')return {frames:[{transform:'scale(1)',opacity:1,offset:0},{transform:'scale(1.12)',opacity:1,offset:40/ms},{transform:'scale(.1)',opacity:0,offset:100/ms},{transform:'scale(.1)',opacity:0,offset:1}],ms,t,push,lag,pull:null};
   else if(p==='hammer'){lag=30;end=[{transform:'translateY(30%) scale(1.35,.32)',opacity:1,offset:o(45)},{transform:'translateY(34%) scale(1.6,.15)',opacity:0,offset:1}]}
   else if(p==='bolt')end=[{transform:'translateX(-9%) scale(1.08)',offset:o(25)},{transform:'translateX(9%) scale(1.14)',offset:o(50)},{transform:'scale(1.22)',opacity:1,offset:o(75)},{transform:'scale(.08) rotate(50deg)',opacity:.9,offset:1}];
   else{
     push=i===j?null:p==='row'?[sign(dx),0]:p==='col'?[0,sign(dy)]:p==='prism'?[sign(dx)*.7,sign(dy)*.7]:p==='bomb'?[dx/len,dy/len]:null;
     end=gone(push?push[0]*26:0,push?push[1]*26:0)
   }
   return {frames:[...start,...end],ms,t,push,lag,pull:p==='magnet'&&i!==j?[-dx,-dy]:null}
 }
 // The plain match: a fruit or a log drinks in the light, swelling all the
 // while so that nothing ever stands still, and then it bursts.
 function pop(quick=1){
   const lag=Math.round(205*quick),ms=lag+95,o=v=>v/ms;
   return {t:0,ms,lag,charge:true,frames:[{transform:'scale(1)'},{transform:'scale(.95)',offset:o(lag*.2)},{transform:'scale(1.09)',offset:o(lag*.62)},{transform:'scale(1.27)',opacity:1,offset:o(lag)},{transform:'scale(.08) rotate(50deg)',opacity:.9,offset:1}]}
 }
 // Where the item itself goes off, and how large.
 function shows(step,from,at,cellOf){
   const out=[],big=step.duet?1.5:0;
   for(const f of from.slice(0,6)){
     const mine=[...at.values()].filter(a=>a.f===f),last=Math.max(0,...mine.map(a=>a.t)),c=cellOf(f.i),all=[1,7,3,0,5];
     const put=(size,time,colors,sparks)=>out.push({...c,size,at:time,colors,sparks});
     if(f.p==='bomb')put(4.7+big,lead(f),[c.c,c.c,5],18);
     else if(f.p==='magnet')put(4.3,last+125,[c.c],18);
     else if(f.p==='rainbow')put(4.2+big,Math.max(60,last*.4),all,16);
     else if(f.p==='bolt')put(3.5,LEAD.bolt-10,[1,6],12);
     else if(f.p==='prism')put(3.2+big,20,[6,3,7],10);
     else if(f.p==='row'||f.p==='col')put(2.7+big,10,[c.c],8)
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
   const arrow=(i,vx,vy,tone,rocket=false)=>{
     const n=Math.min(!vx?N:vx<0?X(i):N-1-X(i),!vy?N:vy<0?Y(i):N-1-Y(i))+.3,key=vx+','+vy+':'+(vy===0?Y(i):vx===0?X(i):i);
     if(n<1||seen.has(key))return;seen.add(key);
     const t=n*stride,turn=Math.atan2(vy,vx);
     // A streak of light as wide as the pieces, with no edges of its own.
     const long=n*Math.hypot(vx,vy),lane='rotate('+turn+'rad) ',ms=t+290,o=v=>v/ms;
     put(over,'band '+tone+(vx&&vy?' slim':''),'left:'+(X(i)+.5)*U+'%;top:'+(Y(i)+.5)*U+'%;width:'+long*U+'%',
       [{transform:lane+'scaleX(.02)',opacity:.9},{transform:lane+'scaleX(1)',opacity:.8,offset:o(Math.min(t,130))},{transform:lane+'scaleX(1)',opacity:.85,offset:o(t+140)},{transform:lane+'scale(1,.12)',opacity:0}],ms);
     line(i,turn,long,'ray '+tone,t,0);
     // The two halves of the rocket part and fly to the rim, all the way out.
     if(rocket){put(over,'rocket',box(i),[{transform:'rotate('+turn+'rad) scale(1.05)',opacity:1},{transform:'translate('+vx*(n+.6)*100+'%,'+vy*(n+.6)*100+'%) rotate('+turn+'rad) scale(1.2)',opacity:1}],t+45,'cubic-bezier(.35,.05,.8,.95)');
       // Whoosh: a puff is left behind where it took off.
       put(over,'puff',box(i),[{transform:'translate('+-vx*8+'%,'+-vy*8+'%) scale(.35)',opacity:.95},{transform:'translate('+-vx*22+'%,'+-vy*22+'%) scale(1.25)',opacity:.7,offset:.4},{transform:'translate('+-vx*30+'%,'+-vy*30+'%) scale(1.7)',opacity:0}],330,'ease-out');return}
     put(over,'tip '+tone,box(i),[{transform:'rotate('+turn+'rad) scale(.6)',opacity:1},{transform:'translate('+vx*n*100+'%,'+vy*n*100+'%) rotate('+turn+'rad) scale(1)',opacity:1,offset:t/(t+90)},{transform:'translate('+vx*(n+.3)*100+'%,'+vy*(n+.3)*100+'%) rotate('+turn+'rad) scale(.7)',opacity:0}],t+90)
   };
   // A star lands on a piece the item has picked out.
   const star=(j,tone,t,size=1.65)=>put(over,'hit '+tone,box(j,(size-1)/2)+'width:'+size*U+'%;height:'+size*U+'%',[{transform:'scale(.2) rotate(-40deg)',opacity:0},{transform:'scale(1)',opacity:1,offset:.45},{transform:'scale(.3) rotate(45deg)',opacity:0}],240,'ease-out',Math.max(0,t-105));
   from.slice(0,10).forEach((f,order)=>{
     const {i,p,wide}=f,mine=[...at].filter(([j,a])=>a.f===f&&j!==i),last=Math.max(0,...mine.map(([,a])=>a.t));
     // The stream of light has the colour of the piece it came from.
     const tone='c'+(step.before[i].c??2);
     const rows=wide?[-1,0,1]:[0];
     if(p==='row'||wide)for(const k of rows){const j=i+k*N;if(Y(i)+k<0||Y(i)+k>=N)continue;arrow(j,-1,0,tone,!small);arrow(j,1,0,tone,!small)}
     if(p==='col'||wide)for(const k of rows){const j=i+k;if(X(i)+k<0||X(i)+k>=N)continue;arrow(j,0,-1,tone,!small);arrow(j,0,1,tone,!small)}
     if(p==='prism')for(const vx of [-1,1])for(const vy of [-1,1])arrow(i,vx,vy,'ice');
     if(p==='bomb'){const k=step.duet?.title==='쌍둥이 폭죽!'?2:1,w=(2*k+1)*U;
       // How far it will go, drawn round it while it swells.
       if(!f.tool)put(over,'reach '+tone,box(i,k)+'width:'+w+'%;height:'+w+'%',[{transform:'scale(.35)',opacity:0},{transform:'scale(1.04)',opacity:.75,offset:.45},{transform:'scale(.98)',opacity:.9}],FUSE,'ease-out');
       // One round wave that stops just where its reach stops.
       put(over,'reach '+tone,box(i,k)+'width:'+w+'%;height:'+w+'%',[{transform:'scale(.15)',opacity:1},{transform:'scale(1.02)',opacity:1,offset:.55},{transform:'scale(1.1)',opacity:0}],460,'cubic-bezier(.15,.75,.35,1)',lead(f));
       put(over,'flash',box(i,1)+'width:'+3*U+'%;height:'+3*U+'%',[{transform:'scale(.4)',opacity:1},{transform:'scale(1.5)',opacity:0}],170,'ease-out',lead(f));
       put(under,'boom',box(i,k)+'width:'+(2*k+1)*U+'%;height:'+(2*k+1)*U+'%',[{transform:'scale(.25)',opacity:1},{transform:'scale(1)',opacity:1,offset:.38},{transform:'scale(1.06)',opacity:0}],420,'ease-out',lead(f))}
     if(p==='rainbow'){
       // Its colours open out in a ring, all the way to the farthest piece.
       const k=Math.max(1.5,...mine.map(([j])=>Math.hypot(X(j)-X(i),Y(j)-Y(i))))+.5,w=(2*k+1)*U;
       put(over,'halo',box(i,k)+'width:'+w+'%;height:'+w+'%',[{transform:'scale(.06) rotate(0)',opacity:1},{transform:'scale(.9) rotate(100deg)',opacity:.95,offset:.75},{transform:'scale(1) rotate(130deg)',opacity:0}],last+200,'ease-out')
     }
     if(p==='rainbow')mine.slice(0,20).forEach(([j,a])=>{const dx=X(j)-X(i),dy=Y(j)-Y(i);line(i,Math.atan2(dy,dx),Math.hypot(dx,dy),'thread',Math.max(60,a.t),0)});
     if(p==='magnet')mine.slice(0,20).forEach(([j,a])=>{const dx=X(j)-X(i),dy=Y(j)-Y(i),n=Math.hypot(dx,dy);put(over,'ray '+tone,'left:'+(X(i)+.5)*U+'%;top:'+(Y(i)+.5)*U+'%;width:'+n*U+'%',(q=>[{transform:q+'scale(.05,.4)',opacity:0},{transform:q+'scale(1,.75)',opacity:.85,offset:.42},{transform:q+'scale(1,.9)',opacity:.9,offset:.62},{transform:q+'scale(.04,.5)',opacity:0}])('rotate('+Math.atan2(dy,dx)+'rad) '),a.t+150,'ease-in-out')});
     if((p==='rainbow'||p==='magnet')&&!small)mine.slice(0,20).forEach(([j,a])=>star(j,'c'+(step.before[j].c??2),a.t));
     // Everything else leaves a twinkle where it was.
     else if(!small&&p!=='hammer')mine.slice(0,12).forEach(([j,a])=>star(j,'c'+(step.before[j].c??2),a.t+150,1.3));
     if(p==='hammer')star(i,tone,LEAD.hammer+70,2.9);
     if(p==='bolt'){
       arrow(i,-1,0,'gold');arrow(i,1,0,'gold');arrow(i,0,-1,'gold');arrow(i,0,1,'gold');
       const zig=(turn,n)=>n&&line(i,turn,n+.5,'zig',90,LEAD.bolt-20);
       zig(Math.PI,X(i));zig(0,N-1-X(i));zig(-Math.PI/2,Y(i));zig(Math.PI/2,N-1-Y(i))
     }
     // The one in charge: a little larger than life, above the rest.
     if(small||order>2)return;
     const stay=Math.max(210,last+90);
     if(f.tool){
       // The picked piece turns into the tool, no larger than a piece itself,
       // does its work and goes the way the pieces go: full of light, then burst.
       const icon='<span class="gearIcon '+f.tool+'"></span>',tool=(frames,ms,ease='linear',css='')=>put(over,'itemHero tool '+tone,box(i)+css,frames,ms,ease,0,icon);
       if(p==='hammer'){const ms=LEAD.hammer+190,o=v=>v/ms;tool([{transform:'translate(28%,-34%) rotate(20deg) scale(.2)',opacity:0},{transform:'translate(34%,-52%) rotate(48deg) scale(1.2)',opacity:1,offset:o(75)},{transform:'translate(12%,-6%) rotate(-30deg) scale(1.15)',opacity:1,offset:o(LEAD.hammer)},{transform:'translate(14%,-14%) rotate(-20deg) scale(1.2)',opacity:1,offset:o(LEAD.hammer+90)},{transform:'translate(14%,-20%) scale(.08) rotate(40deg)',opacity:.9}],ms,'linear','transform-origin:80% 90%')}
       else if(p==='bolt'){const ms=LEAD.bolt+190,o=v=>v/ms;tool([{transform:'translateY(-110%) scale(.3)',opacity:0},{transform:'translateY(-60%) scale(1.1)',opacity:1,offset:o(55)},{transform:'translateY(4%) scale(1.12,1)',opacity:1,offset:o(LEAD.bolt)},{transform:'scale(1.3)',opacity:1,offset:o(LEAD.bolt+90)},{transform:'scale(.08) rotate(50deg)',opacity:.9}],ms)}
       else if(p==='bomb')tool([{transform:'scale(.2)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.38},{transform:'scale(.98,1.04)',opacity:1,offset:.6},{transform:'scale(1.34)',opacity:1,offset:.97},{transform:'scale(1.5)',opacity:0}],LEAD.bomb+12);
       else{
         // The magnet trembles, and gives a little jump for every piece it catches.
         const end=last+125,ms=end+95,o=v=>Math.min(.995,v/ms),k=[{transform:'scale(.2) rotate(-30deg)',opacity:0,offset:0},{transform:'scale(1.16) rotate(6deg)',opacity:1,offset:o(80)}];
         for(let v=125,q=0;v<end-50;v+=45,q++)k.push({transform:'scale('+(1.02+Math.min(.16,q*.022)+(q&1?.05:0))+') rotate('+(q&1?-7:7)+'deg)',opacity:1,offset:o(v)});
         k.push({transform:'scale(1.36)',opacity:1,offset:o(end)},{transform:'scale(.08) rotate(50deg)',opacity:.9,offset:1});tool(k,ms)
       }
       return
     }
     const own=document.getElementById('w'+step.before[i].id)?.firstChild;if(!own||p==='butterfly'||p==='row'||p==='col')return;
     const el=own.cloneNode(true);el.dataset.p=p;
     put(over,'itemHero',box(i),...(p==='bomb'?[[{transform:'scale(1)',opacity:1},{transform:'scale(1.45)',opacity:1,offset:.7},{transform:'scale(1.7)',opacity:0}],FUSE+25]:
       p==='rainbow'?[[{transform:'scale(1)',opacity:1},{transform:'scale(1.7) rotate(160deg)',opacity:1,offset:.35},{transform:'scale(1.6) rotate(420deg)',opacity:1,offset:.85},{transform:'scale(2.2) rotate(480deg)',opacity:0}],stay+90]:
       [[{transform:'scale(1)',opacity:1},{transform:'scale(1.3)',opacity:1,offset:.25},{transform:'scale(1.22)',opacity:1,offset:.75},{transform:'scale(.7)',opacity:0}],stay+60]),'ease-out',0,el.outerHTML)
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
   const over=lane('sweepTop',true),put=(css,frames,ms,ease='ease-in-out')=>{const e=document.createElement('i');e.className='itemHero tool c2';e.style.cssText=css;e.innerHTML=icon(kind);over.append(e);once(e,frames,ms,ease)};
   if(kind==='pin')put(spot(i),[{transform:'translate(-110%,-130%) rotate(-25deg) scale(.4)',opacity:0},{transform:'translate(-55%,-105%) rotate(12deg) scale(1.15)',opacity:1,offset:.35},{transform:'translate(14%,-45%) rotate(-10deg) scale(1.15)',opacity:1,offset:.7},{transform:'translate(0,0) scale(.8)',opacity:.4}],260);
   if(kind==='wand')put(spot(i)+';transform-origin:15% 90%',[{transform:'translate(50%,-60%) rotate(25deg) scale(.3)',opacity:0},{transform:'translate(42%,-48%) rotate(35deg) scale(1.2)',opacity:1,offset:.25},{transform:'translate(24%,-30%) rotate(-25deg) scale(1.2)',opacity:1,offset:.62},{transform:'translate(30%,-40%) rotate(10deg) scale(.1)',opacity:.8}],420);
   if(kind==='brush'){
     // The brush visits the cells in the order they are painted.
     const stops=cells.map((j,k)=>({transform:'translate('+((X(j)-X(i))*100+16)+'%,'+((Y(j)-Y(i))*100-26)+'%) rotate('+(k%2?18:-14)+'deg) scale(1.2)',opacity:1}));
     put(spot(i),[{...stops[0],opacity:0},...stops,{...stops.at(-1),opacity:0}],cells.length*48+90,'linear')
   }
   if(kind==='clock')put(spot(24),[{transform:'scale(.2)',opacity:0},{transform:'scale(1.6)',opacity:1,offset:.2},{transform:'scale(1.5) rotate(180deg)',opacity:1,offset:.75},{transform:'scale(1.85) rotate(180deg)',opacity:1,offset:.9},{transform:'scale(.1) rotate(220deg)',opacity:.8}],620);
   if(kind==='shuffle')put(spot(24),[{transform:'scale(.2)',opacity:0},{transform:'scale(1.6) rotate(160deg)',opacity:1,offset:.25},{transform:'scale(1.7) rotate(560deg)',opacity:1,offset:.78},{transform:'scale(.1) rotate(720deg)',opacity:.8}],440,'linear')
 }
 // The armed tool hovers over the cell it would work on.
 function aim(kind,i){
   let el=document.getElementById('aimTool'),way=document.getElementById('aimWay');
   if(i<0||!kind){el?.remove();way?.remove();return}
   // The same shape it will burst in, shown before the finger lifts.
   const key=kind+i;
   if(way?.dataset.k!==key){
     way?.remove();way=document.createElement('i');way.id='aimWay';way.dataset.k=key;
     const cell=(cls,j,w=1)=>'<i class="'+cls+'" style="left:'+(X(j)-(w-1)/2)*U+'%;top:'+(Y(j)-(w-1)/2)*U+'%;width:'+w*U+'%;height:'+w*U+'%"></i>';
     way.innerHTML=kind==='cross'?'<i class="band gold" style="left:0;top:'+(Y(i)+.5)*U+'%;width:100%"></i><i class="band gold" style="left:'+(X(i)+.5)*U+'%;top:0;width:100%;transform:rotate(90deg)"></i>':kind==='bomb'?cell('reach c3',i,3):cell('hit gold',i,1.35);
     lane('sweepTop',true).append(way)
   }
   if(!el){el=document.createElement('i');el.id='aimTool';lane('sweepTop',true).append(el)}
   if(el.dataset.k!==kind){el.dataset.k=kind;el.innerHTML=icon(kind)}
   const low=Y(i)<1;
   el.style.cssText='left:'+X(i)*U+'%;top:'+(Y(i)+(low?.75:-.85))*U+'%'
 }
 return {sources,plan,leave,play,shows,pop,joins,join,helper,aim}
})();
