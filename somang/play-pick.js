// Most of the playground's games show their ten stages in a way of their own:
// the snow land hangs them on a great tree, the gate game marks them on a war
// map with clouds over what is still unknown, the way to the demon's
// castle hangs in the sky from island to island, the fair lays them out on the
// shelves of its shops, and the stair climbs step by step to its chief.
// (The hymn drum has its record shelf, play-disc.js; the endless road keeps
// the winding path of play-hall.js.)
// What stands still is painted once; `live` draws only what moves.
globalThis.PlayPick=(()=>{
 'use strict';
 const TAU=Math.PI*2,D=globalThis.PlayDepth;
 const SCENE=['valley','bay','desert','castle','night'],FRIEND=['rabbit','bear','chick','fox','cat','puppy','panda','elephant'];
 const BALL=[['#ffc4dc','#f0568e','#a02a5e'],['#ffe08a','#f4a021','#a86008'],['#bfe6ff','#3f9be6','#1f5a9c'],['#e0c8ff','#9a66e8','#5a30a0']];
 const GOODS=[['k-salad','k-bur0','k-bur2'],['k-fish','k-soupt','k-soupf'],['k-pizza0','k-soupm','k-pizza2'],['k-sweet','k-cake0','k-cake1'],['k-bur1','k-pizza1','k-cake2']];
 const AWN=['#ef6a4a','#8f7bf4','#54b86a','#4f86e0','#f0a02e'];
 const TREES=[['palm','beach','reef'],['gfir','apple','tulips'],['cacti','palm','sandrock'],['starfir','glowshroom','crystal'],['lavatree','ember','sandrock']];
 const PAPER=['#f8e7bd','#f6e8c6','#f7dfae','#e9dcc8','#efd5b4'];

 // A picture set by the box it fills, not by its anchor.
 function fit(pen,c,name,x,foot,max,o={}){
   const a=pen.at(name);if(!a)return true;const s=max/Math.max(a[3],a[4]);
   return pen.toy(c,name,o.f||0,x+(o.flip?-1:1)*(a[6]-a[3]/2)*s,foot-(a[4]-a[7])*s,s*a[8],o)
 }
 const pal=(pen,i)=>{const all=FRIEND.filter(n=>pen.at(n+'-cheer'));return all.length?all[i%all.length]+'-cheer':''};
 function plate(pen,c,x,y,r,label,col,size=r*1.1){
   c.fillStyle='rgba(40,20,60,.28)';c.beginPath();c.arc(x,y+r*.16,r+2.5,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,r+2.5,0,TAU);c.fill();
   const g=c.createLinearGradient(0,y-r,0,y+r);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();pen.text(c,String(label),x,y+.5,size,'#fff',col[2],.22)
 }
 const GREEN=['#a9ec6a','#53b63a','#2c7a1f'],PINK=['#ff9cc4','#ee5b94','#a52f66'],GREY=['#c3c8dc','#9198b6','#646b8c'],GOLD=['#ffe27a','#f3a01f','#a85a08'];
 const tint=q=>q.done?PINK:q.now?GREEN:GREY;
 function stars(pen,c,x,y,n,r=7){for(let i=0;i<3;i++)pen.star(c,x+(i-1)*r*2.05,y+(i===1?r*.45:0),r,i<n?'#ffd84a':'#ffffff66',i<n?'#e08a12':'#6b5a8a66')}
 // The rule that changes a stage, as a little badge.
 function badge(pen,c,x,y,name,r=12){if(!name)return true;c.fillStyle='#fff';c.beginPath();c.arc(x,y,r+2,0,TAU);c.fill();c.fillStyle='#d9ccff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();return fit(pen,c,name,x,y+r*.82,r*1.64)}
 function chief(pen,c,o,x,y,s){
   const n=o.chief,q=o.info(9),t=o.t;pen.shade(c,x,y+2,s*.27,s*.07,.24);
   if(/cheer/.test(n))pen.toy(c,n,t*8,x,y,s,{wash:q.on?'':'rgba(66,60,120,.34)'});
   else if(q.done)pen.toy(c,n,pen.frames(n)-1,x,y,s);
   else pen.toy(c,n,t*5,x,y-Math.abs(Math.sin(t*2.5))*4,s,{wash:q.on?'':'rgba(66,60,120,.34)'})
 }
 const glad=o=>o.cheer>0&&o.cheer<1.3;

 // ---------------------------------------------------------- the great tree
 const snow={
   lay({W,top,bot,wide}){
     const crown=wide?46:78,T=top+crown,B=bot-(wide?4:18),h=B-T,w=Math.min(W*(wide?.52:.93),h*(wide?2:1.12)),x=W/2,r=Math.max(17,Math.min(27,h*.078,w*.075)),R=[[.86,[-.36,-.12,.12,.36]],[.60,[.25,0,-.25]],[.355,[-.115,.115]]],at=[];
     for(const [y,xs] of R)for(const k of xs)at.push({x:x+k*w,y:T+h*(y-Math.abs(k)*.10),w:r*2.7,h:r*2.9});
     at.push({x,y:T-(wide?4:12),w:110,h:wide?74:104});Object.assign(at,{T,B,h,w0:w,cx:x,r});return at
   },
   paint(c,o){
     const {pen,W,H,look,at,page}=o,R=D.dice(page*13+7);let ok=true,g=c.createLinearGradient(0,0,0,H*.7);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     for(let i=0;i<40;i++){c.fillStyle='rgba(255,255,255,'+(.25+R()*.5)+')';c.beginPath();c.arc(R()*W,R()*H*.45,.8+R()*1.2,0,TAU);c.fill()}
     const base=at.B-(o.wide?26:54);D.peaks(c,W,base,o.wide?7:4,at.h*.62,D.mix(look.ground[1],look.sky[0],.35),D.mix(look.ground[1],look.sky[0],.6),'#ffffff',R);
     D.haze(c,W,base-at.h*.4,base+8,look.sky[1],.75);
     D.ridge(c,W,x=>base-8+D.wave(3+page,16,90)(x),H,look.ground[0],look.ground[1],'rgba(255,255,255,.8)');
     const side=look.props.filter(n=>/fir|birch|crystal|pillar|candy/.test(n));
     for(const [k,s,y] of [[.05,.46,6],[.95,.50,8],[.17,.34,-2],[.84,.36,0]]){const n=side[Math.floor(R()*side.length)]||'fir0',x=W*k;pen.shade(c,x,base+y,24,7,.18);if(!pen.toy(c,n,0,x,base+y,at.h*s*(o.wide?1.1:.8)))ok=false}
     D.ridge(c,W,x=>at.B-(o.wide?8:20)+D.wave(8+page,9,70)(x),H,'#ffffff',look.ground[1],'rgba(255,255,255,.95)');
     // the tree: tier over tier of needles, snow on every hem
     const {T,B,h,w0:w,cx}=at,N=6;c.fillStyle='rgba(30,40,90,.22)';c.beginPath();c.ellipse(cx,B+2,w*.44,h*.05+4,0,0,TAU);c.fill();
     g=c.createLinearGradient(cx-18,0,cx+18,0);g.addColorStop(0,'#6b4226');g.addColorStop(.55,'#a9713f');g.addColorStop(1,'#5a361e');c.fillStyle=g;pen.round(c,cx-w*.045,B-h*.12,w*.09,h*.13,5);c.fill();
     for(let i=N-1;i>=0;i--){
       const y1=T+h*(.20+.755*i/(N-1)),y0=T+h*Math.max(-.02,(.155*i-.09)),half=w*(.115+.375*i/(N-1)),n=5+i*2,hem=[];
       for(let j=0;j<=n;j++){const k=j/n*2-1;hem.push([cx+k*half,y1-Math.abs(k)**1.7*h*.055+(j%2?h*.018:-h*.012)])}
       const path=()=>{c.beginPath();c.moveTo(cx,y0);c.quadraticCurveTo(cx-half*.30,y0+(y1-y0)*.55,hem[0][0],hem[0][1]);for(let j=1;j<=n;j++){const [ax,ay]=hem[j-1],[bx,by]=hem[j];c.quadraticCurveTo((ax+bx)/2,Math.max(ay,by)+h*.026,bx,by)}c.quadraticCurveTo(cx+half*.30,y0+(y1-y0)*.55,cx,y0);c.closePath()};
       c.save();c.translate(0,h*.018);path();c.fillStyle='rgba(12,40,50,.34)';c.fill();c.restore();
       path();g=c.createLinearGradient(cx-half,y0,cx+half,y1);g.addColorStop(0,'#1f6f55');g.addColorStop(.6,'#37976a');g.addColorStop(1,'#63bd7c');c.fillStyle=g;c.fill();
       c.save();c.clip();const m=Math.round(half*(y1-y0)/26);
       for(let j=0;j<m;j++){const ky=R()**.7,y=y0+(y1-y0)*ky*1.06,sp=half*ky,x=cx+(R()*2-1)*sp,a=(x-cx)/half*.9,l=7+R()*8;c.strokeStyle=['#165844','#2a8260','#4fae74','#86d08c'][Math.floor(R()*4)];c.globalAlpha=.55;c.lineWidth=1.3+R();c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(a)*l,y+Math.cos(a)*l);c.stroke()}
       c.globalAlpha=1;g=c.createLinearGradient(0,y0,0,y0+(y1-y0)*.55);g.addColorStop(0,'rgba(8,40,50,.5)');g.addColorStop(1,'rgba(8,40,50,0)');if(i){c.fillStyle=g;c.fillRect(cx-half,y0,half*2,y1-y0)}c.restore();
       for(let j=0;j<=n;j++){const [x,y]=hem[j];if(!(j%2)&&R()<.9){const r=h*.012+R()*h*.008,X=x+(cx-x)*.07;D.ball(c,X+r*.5,y-r*1.1,r*1.25,'#ffffff','#f2f8ff','#c3d8f2');D.ball(c,X-r*1.1,y-r*.7,r,'#ffffff','#eff6ff','#bfd4f0');D.ball(c,X+r*2,y-r*.8,r*.8,'#ffffff','#eff6ff','#bfd4f0')}}
     }
     // the string of lights runs from the first stage to the last
     c.lineWidth=2.4;c.strokeStyle='#12463a';c.beginPath();c.moveTo(at[0].x-at.r*1.5,at[0].y-at.r*1.4);for(let i=0;i<10;i++){const p=at[i],q=at[i-1]||{x:p.x-at.r*1.5,y:p.y};c.quadraticCurveTo((q.x+p.x)/2,(q.y+p.y)/2-at.r*.4,p.x,p.y-at.r*1.25)}c.stroke();
     for(let i=0;i<9;i++)ok=snow.ball(c,o,i)&&ok;
     return ok
   },
   ball(c,o,i,k=1){
     const {pen,at}=o,p=at[i],q=o.info(i),r=at.r*k,col=q.done||q.now?BALL[(i+o.page)%4]:['#eef2fa','#aeb9d2','#6f7b9c'];
     c.save();c.translate(p.x,p.y-at.r*1.25);if(k!==1)c.rotate(Math.sin(o.t*2.4)*.09);c.translate(0,at.r*1.25);
     c.fillStyle='rgba(8,30,40,.34)';c.beginPath();c.arc(-r*.12,r*.22,r*1.02,0,TAU);c.fill();
     c.fillStyle=q.on?'#ffd65a':'#a9b0c4';pen.round(c,-r*.24,-r*1.24,r*.48,r*.36,3);c.fill();
     D.ball(c,0,0,r,...col);c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(-r*.36,-r*.46,r*.26,r*.15,-.6,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.beginPath();c.arc(0,0,r*.86,.4,1.5);c.stroke();
     let ok=true;if(q.on)pen.text(c,String(q.label),0,1,r*1.02,'#fff',col[2],.22);else ok=pen.toy(c,'lock',0,0,r*.62,r*1.6);
     if(q.done)stars(pen,c,0,r*1.02,q.stars,r*.29);if(q.on)ok=badge(pen,c,r*.92,-r*.78,q.twist,r*.42)&&ok;c.restore();return ok
   },
   live(c,o){
     const {pen,at,t}=o,b=o.info(9),p=at[9],W=o.W;
     for(let i=1;i<9;i++){const A=at[i-1],B=at[i];if(!o.info(i-1).done)continue;for(const k of [.33,.66]){const x=A.x+(B.x-A.x)*k,y=(A.y+B.y)/2-at.r*1.4+(B.y-A.y)*(k-.5);pen.lit(c,()=>pen.light(c,x,y,11,['255,220,110','255,150,180','150,220,255'][i%3],.55+.4*Math.sin(t*3+i*2+k*9)))}}
     for(let i=0;i<9;i++)if(o.info(i).now){const q=at[i];pen.lit(c,()=>pen.light(c,q.x,q.y,at.r*2.3+Math.sin(t*4)*4,'255,240,150',.7));snow.ball(c,o,i,1.08+Math.sin(t*4)*.05)}
     pen.lit(c,()=>pen.light(c,p.x,p.y,o.wide?56:76,'255,236,140',b.on?.8:.25));c.save();c.translate(p.x,p.y+(o.wide?2:8));c.rotate(Math.sin(t*1.3)*.05);pen.star(c,0,0,o.wide?30:40,b.on?'#ffd84a':'#c6cbdc',b.on?'#e08a12':'#7d86a4');c.restore();
     chief(pen,c,o,p.x,p.y+(o.wide?26:36),o.wide?66:96);if(b.done)stars(pen,c,p.x,p.y+(o.wide?34:46),b.stars,o.wide?6:8);
     const y=at.B+(o.wide?2:10),fx=o.wide?at.cx+at.w0*.62:W*.86,hx=o.wide?at.cx-at.w0*.62:W*.14;
     pen.shade(c,fx,y,30,8,.2);pen.toy(c,'camp1',0,fx,y,o.wide?84:62);pen.fire?.(c,fx,y-7,o.wide?24:15,t);pen.shade(c,hx,y,17,5,.22);pen.hero(c,hx,y,o.wide?84:88,glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})
   }
 };

 // ---------------------------------------------------------- the war map
 const road={
   lay({W,top,bot,wide}){
     const at=[],T=top+(wide?14:18),B=bot-(wide?6:12),X=wide?W*.04:W*.035,w=W-X*2,h=B-T;
     for(let i=0;i<10;i++){const k=i/9;at.push(wide?{x:X+w*(.075+.80*k),y:T+h*(.60+Math.sin(k*8.6+.4)*.20),w:70,h:64}:{x:W/2+Math.sin(k*9.2+.7)*w*(i>8?0:.33),y:B-h*(.10+.70*k),w:72,h:62})}
     const e=at[9];if(wide){e.x=X+w*.89;e.y=T+h*.66;e.w=130;e.h=120}else{e.x=W/2;e.y=T+h*.225;e.w=170;e.h=130}
     Object.assign(at,{T,B,X,w0:w,h});return at
   },
   line(c,at,wide){c.beginPath();c.moveTo(at[0].x,at[0].y);for(let i=1;i<10;i++){const A=at[i-1],B=at[i];if(wide){const m=(A.x+B.x)/2;c.bezierCurveTo(m,A.y,m,B.y,B.x,B.y)}else{const m=(A.y+B.y)/2;c.bezierCurveTo(A.x,m,B.x,m,B.x,B.y)}}},
   paint(c,o){
     const {pen,W,H,at,page,wide}=o,R=D.dice(page*17+5),{T,B,X,w0:w,h}=at;let ok=D.tile(pen,c,'planks',0,0,W,H,300);if(!ok){c.fillStyle='#8a5a34';c.fillRect(0,0,W,H)}
     let g=c.createRadialGradient(W/2,H*.45,60,W/2,H*.45,Math.max(W,H)*.75);g.addColorStop(0,'rgba(255,220,150,.16)');g.addColorStop(1,'rgba(40,16,10,.60)');c.fillStyle=g;c.fillRect(0,0,W,H);
     // the paper, its edges worn, rolled at both ends
     const edge=()=>{c.beginPath();c.moveTo(X,T);for(let x=X;x<X+w;x+=14)c.lineTo(x,T+Math.sin(x*.7)*1.6);c.lineTo(X+w,T);for(let y=T;y<B;y+=11)c.lineTo(X+w+Math.sin(y*.9)*2.6-1,y);for(let y=B;y>T;y-=11)c.lineTo(X+Math.sin(y*.8+2)*2.6+1,y);c.closePath()};
     c.save();c.shadowColor='rgba(30,10,0,.55)';c.shadowBlur=18;c.shadowOffsetY=8;edge();c.fillStyle=PAPER[page];c.fill();c.restore();
     c.save();edge();c.clip();
     for(let i=0;i<26;i++){const x=X+R()*w,y=T+R()*h,r=20+R()*70;g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+(R()<.5?'190,130,60':'255,248,220')+',.17)');g.addColorStop(1,'rgba(200,150,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
     c.strokeStyle='rgba(140,90,40,.13)';c.lineWidth=1;for(let x=X+w/8;x<X+w;x+=w/8){c.beginPath();c.moveTo(x,T);c.lineTo(x,B);c.stroke()}for(let y=T+w/8;y<B;y+=w/8){c.beginPath();c.moveTo(X,y);c.lineTo(X+w,y);c.stroke()}
     // hills and a river drawn by pen
     c.lineCap=c.lineJoin='round';const ink='rgba(120,72,34,';for(let i=0;i<(wide?14:12);i++){const x=X+R()*w,y=T+30+R()*(h-40),s=15+R()*14;if(at.some(p=>Math.hypot(p.x-x,p.y-y)<52))continue;c.strokeStyle=ink+'.45)';c.lineWidth=2;c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x-s*.4,y-s*1.3,x,y-s*.25);c.quadraticCurveTo(x+s*.5,y-s*1.7,x+s*1.3,y);c.stroke();c.lineWidth=1;for(let j=0;j<4;j++){c.beginPath();c.moveTo(x+s*(.52+j*.14),y-s*(.82-j*.18));c.lineTo(x+s*(.44+j*.16),y-s*(.46-j*.13));c.stroke()}}
     const rx=wide?X+w*.48:X-6,ry=wide?T-6:T+h*.47;c.strokeStyle='rgba(98,170,206,.42)';c.lineWidth=wide?18:20;c.beginPath();c.moveTo(rx,ry);wide?c.bezierCurveTo(rx+50,T+h*.4,rx-60,T+h*.6,rx+20,B+8):c.bezierCurveTo(X+w*.3,ry-46,X+w*.6,ry+52,X+w+8,ry-6);c.stroke();c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=2;c.stroke();
     g=c.createLinearGradient(X,0,X+w,0);g.addColorStop(0,'rgba(120,70,20,.30)');g.addColorStop(.07,'rgba(120,70,20,0)');g.addColorStop(.93,'rgba(120,70,20,0)');g.addColorStop(1,'rgba(120,70,20,.30)');c.fillStyle=g;c.fillRect(X,T,w,h);
     // a wind rose in a corner
     {const x=wide?X+34:X+w-38,y=B-36;c.fillStyle=ink+'.5)';for(let i=0;i<8;i++){const a=i*TAU/8,l=i%2?11:22;c.beginPath();c.moveTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.lineTo(x+Math.cos(a+.5)*5,y+Math.sin(a+.5)*5);c.lineTo(x,y);c.fill()}c.strokeStyle=ink+'.5)';c.lineWidth=1.5;c.beginPath();c.arc(x,y,15,0,TAU);c.stroke()}
     // the road that is won is painted, the rest is only planned
     road.line(c,at,wide);c.setLineDash([3,11]);c.lineWidth=5;c.strokeStyle='#c8512f';c.stroke();c.setLineDash([]);
     // little toys of the land, as if set on the table
     const put=[];for(let n=0;n<160&&put.length<(wide?9:10);n++){const x=X+24+R()*(w-48),y=T+50+R()*(h-64);if(at.some((p,i)=>Math.hypot(p.x-x,(p.y-y+16)*1.1)<(i>8?100:54))||put.some(p=>Math.hypot(p[0]-x,p[1]-y)<50))continue;put.push([x,y])}
     put.sort((a,b)=>a[1]-b[1]);for(const [x,y] of put){pen.shade(c,x,y,15,5,.22);if(!pen.toy(c,TREES[page][Math.floor(R()*3)],0,x,y,54+R()*14))ok=false}
     // the castle to be taken
     const e=at[9],cs=wide?142:178;pen.shade(c,e.x,e.y+4,cs*.46,12,.28);if(!pen.toy(c,'roof'+[1,0,2,3,4][page],0,e.x,e.y+4,cs))ok=false;
     for(let i=0;i<9;i++)if(!road.flag(c,o,i))ok=false;
     c.restore();
     for(const y of wide?[]:[T,B]){g=c.createLinearGradient(0,y-10,0,y+10);g.addColorStop(0,'#fff6dc');g.addColorStop(.5,D.mix(PAPER[page],'#c99a5a',.2));g.addColorStop(1,'#a8793e');c.fillStyle='rgba(50,20,0,.28)';pen.round(c,X-8,y-6,w+16,20,10);c.fill();c.fillStyle=g;pen.round(c,X-8,y-10,w+16,20,10);c.fill();for(const x of [X-12,X+w+12])D.ball(c,x,y,9,'#ffe6a0','#dba23c','#8a5a18')}
     return ok
   },
   // A flag on its pole: red ones are won, the green one calls.
   flag(c,o,i,wave=0){
     const {pen,at}=o,p=at[i],q=o.info(i),col=tint(q),s=q.now?1.12:1;if(!q.on)return true;let ok=true;
     c.save();c.translate(p.x,p.y);c.fillStyle='rgba(90,40,10,.25)';c.beginPath();c.ellipse(0,3,15,6,0,0,TAU);c.fill();D.stone(c,0,1,10,5,'#fff0d0','#d8b98c','#8f6c44');c.scale(s,s);
     c.strokeStyle='#7a4a24';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,-46);c.stroke();D.ball(c,0,-48,4,'#fff4c0','#ffc83c','#b87410');
     const w1=Math.sin(wave)*3,w2=Math.sin(wave-1.4)*3,g=c.createLinearGradient(0,-46,34,-16);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.beginPath();c.moveTo(1,-46);c.bezierCurveTo(14,-50+w1,24,-41+w2,38,-45+w2);c.lineTo(31,-32+w2);c.lineTo(38,-19+w2);c.bezierCurveTo(24,-15+w2,14,-24+w1,1,-20);c.closePath();c.lineWidth=5;c.strokeStyle='#fff';c.lineJoin='round';c.stroke();c.fillStyle=g;c.fill();
     pen.text(c,String(q.label),16,-33+w1*.6,19,'#fff',col[2],.24);if(q.done)stars(pen,c,2,10,q.stars,6.4);ok=badge(pen,c,-14,-36,q.twist,10.5);c.restore();return ok
   },
   live(c,o){
     const {pen,at,t,wide}=o,e=at[9],b=o.info(9);
     // clouds over what nobody has seen yet
     for(let i=1;i<9;i++)if(!o.info(i).on){const p=at[i];for(let j=0;j<2;j++)pen.toy(c,'cloudlet',0,p.x+(j?18:-16)+Math.sin(t*.6+i*1.7+j)*5,p.y+(j?6:-8),wide?92:98,{alpha:.95,flip:!!j})}
     for(let i=0;i<9;i++)if(o.info(i).now){pen.lit(c,()=>pen.light(c,at[i].x,at[i].y-8,46+Math.sin(t*4)*5,'255,220,110',.7));road.flag(c,o,i,t*5)}
     chief(pen,c,o,e.x,e.y+(wide?16:20),wide?84:106);if(b.done)stars(pen,c,e.x,e.y+(wide?26:30),b.stars,8);else if(!b.on)for(const d of [-1,1])pen.toy(c,'cloudlet',0,e.x+d*(wide?50:66)+Math.sin(t*.5+d)*5,e.y+18,wide?84:104,{alpha:.95,flip:d>0});
     // Dream and his guards march from flag to flag
     const w=Math.max(1,Math.min(10,o.walk)),i=Math.floor(w)-1,k=w%1,A=at[i],B=at[Math.min(9,i+1)],go=o.walk<o.aim,last=i>8&&!go,x=last?A.x-(wide?70:92):A.x+(B.x-A.x)*k-(go?0:26),y=last?A.y+22:A.y+(B.y-A.y)*k+(go?0:9);
     if(o.open){for(const [n,d] of [['g-pal0',-24],['g-pal3',-44]])if(!(x+d<at.X+14)){pen.shade(c,x+d,y,10,3,.22);pen.toy(c,n,go?t*7:t*2,x+d,y-(go?Math.abs(Math.sin(t*9+d))*4:0),46)}pen.shade(c,x,y+1,14,4,.26);pen.hero(c,x,y,70,go?{dx:B.x-A.x,dy:B.y-A.y,t:t*1.7}:glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})}
   }
 };

 // ------------------------------------------- the way to the demon's castle
 const AIRS=[['#4fb4ea','#d8f2ff','255,255,255'],['#1f8fc0','#9fe6e2','200,250,250'],['#e8935a','#ffe2b0','255,240,214'],['#5f64d6','#e8ccf6','255,240,255'],['#1c1030','#7a2a24','255,120,50']];
 const tower={
   lay({W,H,top,bot,wide}){
     const at=[],T=top+(wide?8:12),B=bot-(wide?4:10),h=B-T,X=W*.03,w=W-X*2;
     if(wide)for(let i=0;i<10;i++){const k=i/9;at.push({x:X+w*(.055+.79*k),y:T+h*(i>8?.76:.62+(i%2?-.20:.17)),s:Math.min(w/8.4,h*.50)})}
     else for(let i=0;i<10;i++)at.push({x:W/2+(i>8?w*.02:(i%2?1:-1)*w*(i===8?.30:.24)),y:i>8?T+h*.27:B-h*(.07+.0735*i),s:Math.min(w*.37,h*.27)});
     const e=at[9];e.s=wide?Math.min(h*1.12,w*.27):Math.min(w*.72,h*.42);Object.assign(at,{T,B});return at
   },
   link(c,at){c.beginPath();c.moveTo(at[0].x,at[0].y);for(let i=1;i<10;i++)c.lineTo(at[i].x-(i>8?at[9].s*.16:0),at[i].y+(i>8?at[9].s*.12:0))},
   paint(c,o){
     const {pen,W,H,at,page,wide}=o,R=D.dice(page*31+7),[a,b,mist]=AIRS[page];let ok=true,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H);
     // cloud (or, in the last land, the glow of the lava) far below
     for(let i=0;i<46;i++){const x=R()*W,y=R()*H,r=40+R()*130;g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+mist+','+(page===4?.16:.26)+')');g.addColorStop(1,'rgba('+mist+',0)');c.fillStyle=g;c.save();c.translate(x,y);c.scale(1,.5);c.translate(-x,-y);c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
     if(page!==4&&page!==1)for(let i=0;i<9;i++)pen.toy(c,'cloudlet',0,R()*W,H*(.06+i*.11),60+R()*70,{alpha:.5,flip:R()<.5});
     if(page===1){c.lineCap='round';for(let i=0;i<60;i++){const x=R()*W,y=R()*H,l=8+R()*20;c.strokeStyle='rgba(255,255,255,'+(.12+R()*.25)+')';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y-3,x+l,y);c.stroke()}}
     // the way: a rope bridge from island to island
     c.lineCap=c.lineJoin='round';c.save();c.translate(0,7);tower.link(c,at);c.lineWidth=15;c.strokeStyle='rgba(20,16,50,.20)';c.stroke();c.restore();tower.link(c,at);c.lineWidth=14;c.strokeStyle=page===4?'#3c2418':'#8a5630';c.stroke();c.lineWidth=11;c.strokeStyle=page===4?'#6a4228':'#d8a468';c.stroke();c.setLineDash([2,7]);c.lineCap='butt';c.lineWidth=11;c.strokeStyle=page===4?'#3c2418':'#a06a3c';c.stroke();c.setLineDash([]);
     const e=at[9];if(!pen.toy(c,'fort'+page,0,e.x,e.y,e.s))ok=false;
     for(let i=8;i>=0;i--){const p=at[i],q=o.info(i);if(!pen.toy(c,'isle'+page+(i%2),0,p.x,p.y,p.s,q.on?{}:{wash:'rgba(60,54,110,.46)'}))ok=false}
     for(let i=0;i<9;i++)if(!tower.sign(c,o,i))ok=false;
     return ok
   },
   sign(c,o,i,k=1){
     const {pen,at}=o,p=at[i],q=o.info(i),r=Math.max(12,p.s*.135)*k,x=p.x+p.s*.13,y=p.y+p.s*.03;let ok=true;
     if(!q.on)return pen.toy(c,'lock',0,x,y+r*.9,r*2.1);
     plate(pen,c,x,y,r,q.label,tint(q));if(q.done)stars(pen,c,x,y+r*1.12,q.stars,r*.40);return badge(pen,c,x+r*1.12,y-r*.86,q.twist,r*.62)&&ok
   },
   live(c,o){
     const {pen,at,t,page}=o,e=at[9],b=o.info(9),hero=Math.round(o.walk)-1;
     for(let i=0;i<9;i++){const p=at[i],q=o.info(i);if(q.done&&i!==hero&&i%2){const n=pal(pen,i+page*3);if(n){pen.shade(c,p.x-p.s*.16,p.y+p.s*.06,9,3,.22);pen.toy(c,n,t*(5+i%3)+i*2,p.x-p.s*.16,p.y+p.s*.07,p.s*.30)}}if(q.now){pen.lit(c,()=>pen.light(c,p.x,p.y,p.s*.52,page===4?'255,190,90':'255,244,160',.55+.15*Math.sin(t*4)));tower.sign(c,o,i,1.1+Math.sin(t*4)*.06)}}
     chief(pen,c,o,e.x+e.s*.06,e.y+e.s*.13,e.s*.36);if(b.done)stars(pen,c,e.x+e.s*.06,e.y+e.s*.19,b.stars,8);
     if(!o.open)return;
     const w=Math.max(1,Math.min(10,o.walk)),i=Math.floor(w)-1,k=w%1,A=at[i],B=at[Math.min(9,i+1)],go=o.walk<o.aim,last=i>8,s=Math.min(70,at[0].s*.46),off=(n)=>n>8?[-e.s*.22,e.s*.13]:[-at[n].s*.17,at[n].s*.06],[ax,ay]=off(i),[bx,by]=off(Math.min(9,i+1));
     const X=A.x+ax+(B.x+bx-A.x-ax)*k,Y=A.y+ay+(B.y+by-A.y-ay)*k;pen.shade(c,X,Y,s*.2,s*.06,.28);pen.hero(c,X,Y+2,s,go?{dx:B.x-A.x||0,dy:B.y-A.y,t:t*1.7}:glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})
   }
 };

 // ---------------------------------------------------------- the shop shelves
 const fair={
   lay({W,H,top,bot,wide}){
     const at=[];if(wide){const X=W*.05,w=W*.62,h=bot-top,T=top+h*.16,row=(bot-T)/2;for(let i=0;i<9;i++){const n=i<5?5:4,j=i<5?i:i-5;at.push({x:X+w*(j+.5)/n,y:T+row*(i<5?.40:1.40),w:w/5,h:row*.96})}at.push({x:W*.84,y:bot-h*.46,w:W*.24,h:h*.8});Object.assign(at,{X,w0:w,T:top,row,rows:[T+row*.72,T+row*1.72],B:bot,cw:w/5,cb:bot-h*.17})}
     else{const X=W*.055,w=W*.89,h=bot-top,aw=Math.min(46,h*.10),T=top+aw,boss=Math.min(150,h*.30),row=(h-aw-boss)/3;for(let i=0;i<9;i++)at.push({x:X+w*((i%3)+.5)/3,y:T+row*(Math.floor(i/3)+.42),w:w/3,h:row*.98});at.push({x:W*.62,y:bot-boss*.52,w:W*.46,h:boss});Object.assign(at,{X,w0:w,T:top,aw,row,rows:[0,1,2].map(i=>T+row*(i+.74)),B:bot-boss,cw:w/3,cb:bot-boss*.24})}
     return at
   },
   paint(c,o){
     const {pen,W,H,at,page,wide}=o,{X,w0:w,T,row}=at,im=pen.picture('art/pl-shop'+page+'.webp'),col=AWN[page];let ok=!!im;
     c.fillStyle=D.mix(col,'#ffffff',.78);c.fillRect(0,0,W,H);if(im){const k=Math.max(W/im.width,H*.98/im.height),iw=im.width*k,ih=im.height*k;c.imageSmoothingQuality='high';if('filter' in c)c.filter='blur(5px)';c.drawImage(im,W/2-iw/2,0,iw,ih);c.filter='none'}
     let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,246,224,.22)');g.addColorStop(1,'rgba(90,40,20,.34)');c.fillStyle=g;c.fillRect(0,0,W,H);
     // the case: wood all round, warm light within
     const B=at.B+(wide?0:4),aw=wide?Math.max(20,(at.rows[0]-T)*.26):at.aw;c.fillStyle='rgba(50,20,10,.34)';pen.round(c,X-10,T+8,w+20,B-T+6,14);c.fill();
     c.save();pen.round(c,X-9,T,w+18,B-T,12);c.clip();if(!D.tile(pen,c,'planks',X-9,T,w+18,B-T,220))ok=false;c.fillStyle='rgba(120,60,20,.12)';c.fillRect(X-9,T,w+18,B-T);c.restore();
     c.save();pen.round(c,X,T+6,w,B-T-15,8);c.clip();g=c.createLinearGradient(0,T,0,B);g.addColorStop(0,D.mix(col,'#fff6df',.80));g.addColorStop(1,D.mix(col,'#ffe9c4',.66));c.fillStyle=g;c.fillRect(X,T,w,B-T);c.fillStyle='rgba(255,255,255,.20)';for(let x=X;x<X+w;x+=26)c.fillRect(x,T,13,B-T);
     g=c.createLinearGradient(X,0,X+w,0);g.addColorStop(0,'rgba(90,40,30,.30)');g.addColorStop(.10,'rgba(90,40,30,0)');g.addColorStop(.92,'rgba(90,40,30,0)');g.addColorStop(1,'rgba(90,40,30,.22)');c.fillStyle=g;c.fillRect(X,T,w,B-T);
     for(const y of at.rows){g=c.createLinearGradient(0,y-row*.7,0,y);g.addColorStop(0,'rgba(70,30,20,.26)');g.addColorStop(.35,'rgba(70,30,20,0)');c.fillStyle=g;c.fillRect(X,y-row*.72,w,row*.72);for(const q of at)if(q!==at[9]&&Math.abs(q.y-y+row*.32)<row*.3){g=c.createRadialGradient(q.x,y-row*.5,2,q.x,y-row*.3,at.cw*.5);g.addColorStop(0,'rgba(255,248,200,.65)');g.addColorStop(1,'rgba(255,240,180,0)');c.fillStyle=g;c.fillRect(q.x-at.cw/2,y-row*.75,at.cw,row*.75)}}
     c.restore();
     for(const y of at.rows){c.fillStyle='rgba(60,24,10,.28)';c.fillRect(X,y+11,w,9);c.save();pen.round(c,X-5,y-1,w+10,13,4);c.clip();if(!D.tile(pen,c,'planks',X-5,y-1,w+10,13,150))ok=false;c.fillStyle='rgba(255,236,190,.5)';c.fillRect(X-5,y-1,w+10,3);c.fillStyle='rgba(80,34,10,.22)';c.fillRect(X-5,y+8,w+10,4);c.restore()}
     // the awning
     const n=wide?12:9,s=(w+36)/n,x0=X-18;c.fillStyle='rgba(50,20,10,.24)';c.fillRect(x0+6,T+aw*.6,w+24,aw*.62);for(let i=0;i<n;i++){const x=x0+i*s;g=c.createLinearGradient(0,T-8,0,T+aw);const a=i%2?'#ffffff':col;g.addColorStop(0,D.mix(a,'#ffffff',.25));g.addColorStop(.7,a);g.addColorStop(1,D.mix(a,'#6a2a20',.22));c.fillStyle=g;c.beginPath();c.moveTo(x+(i-n/2)*-.9,T-8);c.lineTo(x+s+(i+1-n/2)*-.9,T-8);c.lineTo(x+s,T+aw*.62);c.arc(x+s/2,T+aw*.62,s/2,0,Math.PI);c.closePath();c.fill()}
     c.fillStyle='rgba(255,255,255,.55)';pen.round(c,x0+3,T-9,w+30,4,2);c.fill();
     for(let i=0;i<9;i++)ok=fair.good(c,o,i)&&ok;
     // the counter where the special guest waits
     const cy=at.cb,cx=wide?X+w+16:0,cw=wide?W-cx:W;c.fillStyle='rgba(50,20,10,.3)';c.fillRect(cx,cy-3,cw,10);c.save();c.beginPath();c.rect(cx,cy,cw,H-cy);c.clip();if(!D.tile(pen,c,'planks',cx,cy,cw,H-cy,240))ok=false;c.fillStyle=col+'40';c.fillRect(cx,cy+13,cw,H-cy);g=c.createLinearGradient(0,cy+13,0,H);g.addColorStop(0,'rgba(60,20,10,.30)');g.addColorStop(.2,'rgba(60,20,10,0)');g.addColorStop(1,'rgba(60,20,10,.42)');c.fillStyle=g;c.fillRect(cx,cy+13,cw,H-cy);c.fillStyle='rgba(255,240,205,.55)';c.fillRect(cx,cy,cw,4);c.restore();
     return ok
   },
   good(c,o,i,k=1){
     const {pen,at,page}=o,p=at[i],q=o.info(i),y=at.rows[o.wide?(i<5?0:1):Math.floor(i/3)],size=Math.min(at.cw*.62,at.row*.60)*k,name=GOODS[page][i%3];let ok=true;
     c.save();if(!q.on)c.globalAlpha=.5;pen.shade(c,p.x,y+1,size*.42,size*.10,.3);ok=fit(pen,c,name,p.x,y+2,size,q.on?{}:{wash:'rgba(110,72,52,.88)'});c.restore();
     if(!q.on)ok=fit(pen,c,'lock',p.x,y-size*.16,size*.46)&&ok;
     // the price tag tells which stage it is
     const w=at.cw*.40,h=Math.min(24,at.row*.24),x=p.x-w/2,col=tint(q);c.fillStyle='rgba(50,20,10,.3)';pen.round(c,x+1,y+5,w,h,6);c.fill();c.fillStyle='#fffdf4';pen.round(c,x,y+2,w,h,6);c.fill();c.fillStyle=col[1];pen.round(c,x+2.5,y+4.5,w-5,h-5,4);c.fill();pen.text(c,String(q.label),p.x,y+3+h/2,h*.80,'#fff',col[2],.22);
     if(q.done)stars(pen,c,p.x,y-size-Math.min(8,at.row*.06),q.stars,Math.min(7,at.row*.07));if(q.on)ok=badge(pen,c,p.x+at.cw*.34,y-size*.70,q.twist,Math.min(11,at.row*.13))&&ok;return ok
   },
   live(c,o){
     const {pen,at,t,wide}=o,e=at[9],b=o.info(9),y=at.cb+3,s=wide?e.h*.86:e.h*.92;
     for(let i=0;i<9;i++)if(o.info(i).now){const p=at[i];pen.lit(c,()=>pen.light(c,p.x,p.y,at.cw*.46+Math.sin(t*4)*4,'255,236,130',.75));fair.good(c,o,i,1.06+Math.sin(t*4)*.05)}
     chief(pen,c,o,e.x+(wide?22:44),y,s);if(b.done)stars(pen,c,e.x+(wide?22:44),y+14,b.stars,8);
     // what the guest is dreaming of
     if(b.on&&!b.done){const x=e.x-(wide?48:46),Y=y-s*.80+Math.sin(t*2)*3,r=wide?19:24;c.fillStyle='#fff';c.beginPath();c.arc(x,Y,r,0,TAU);c.arc(x+r*1.06,Y+r*.75,5,0,TAU);c.fill();fit(pen,c,GOODS[o.page][1],x,Y+r*.62,r*1.3)}
     const hx=wide?at.X+at.w0+46:o.W*.17;pen.hero(c,hx,y,wide?86:98,glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})
   }
 };
 // ------------------------------------------------- balloons over the clouds
 const sky={
   lay({W,H,top,bot,wide}){
     const at=[],h=bot-top;if(wide){for(let i=0;i<9;i++)at.push({x:W*(.085+.084*i),y:top+h*(.62-.30*Math.sin(i/8*Math.PI*.5)+(i%2?.20:-.06)),w:W*.085,h:h*.42});at.push({x:W*.90,y:top+h*.42,w:W*.17,h:h*.8})}
     else{const boss=Math.min(170,h*.30),row=(h-boss)/5,X=[.24,.62,.84,.44,.17,.58,.85,.40,.16];for(let i=0;i<9;i++)at.push({x:W*X[i],y:bot-row*(.52+i*.5),w:W*.30,h:row*1.05});at.push({x:W*.60,y:top+boss*.46,w:W*.5,h:boss});at.row=row}
     at.r=wide?Math.min(W*.034,h*.125):Math.min(W*.085,at.row*.40);return at
   },
   paint(c,o){
     const {pen,W,H,look,at,page}=o,R=D.dice(page*17+5);let ok=true,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     if(page>2)for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,'+(.2+R()*.6)+')';c.beginPath();c.arc(R()*W,R()*H*.7,.7+R()*1.3,0,TAU);c.fill()}
     g=c.createRadialGradient(W*.8,H*.12,4,W*.8,H*.12,H*.4);g.addColorStop(0,page===4?'rgba(255,150,80,.7)':'rgba(255,250,210,.75)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
     // cloud over cloud, the near ones bright, the far ones the colour of the air
     const bank=(y,s,k)=>{const a=D.mix(look.ground[0],look.sky[1],k),b=D.mix(look.ground[1],look.sky[0],k*.8);for(let x=-s;x<W+s;x+=s*.72){const q=s*(.55+R()*.5);D.ball(c,x+R()*s*.3,y+R()*s*.2,q,D.mix(a,'#ffffff',.5),a,b)}g=c.createLinearGradient(0,y,0,y+s*1.6);g.addColorStop(0,D.mix(a,b,.3));g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,y+s*.2,W,H-y)};
     bank(H*.62,34,.75);D.haze(c,W,H*.5,H*.75,look.sky[1],.7);bank(H*.76,44,.45);D.haze(c,W,H*.66,H*.88,look.sky[1],.6);bank(H*.89,58,.08);
     // the chief's own cloud
     const b=at[9],s=b.w*.26;for(const [x,y,r] of[[-1.5,.5,.8],[1.5,.5,.8],[-.8,.2,1],[.8,.2,1],[0,.35,1.15]])D.ball(c,b.x+x*s,b.y+b.h*.30+y*s,r*s,'#ffffff',D.mix(look.ground[0],'#ffffff',.4),look.ground[1]);
     // a breeze that leads from balloon to balloon
     c.setLineDash([3,11]);c.lineCap='round';c.lineWidth=4;c.strokeStyle='rgba(255,255,255,.85)';c.beginPath();c.moveTo(at[0].x,at[0].y);for(let i=1;i<10;i++){const p=at[i-1],q=at[i];c.quadraticCurveTo((p.x+q.x)/2,(p.y+q.y)/2-(o.wide?14:-10),q.x,q.y+(i===9?b.h*.2:0))}c.stroke();c.setLineDash([]);
     return ok
   },
   balloon(c,o,i){
     const {pen,at,t}=o,q=o.info(i),p=at[i],r=at.r*(q.now?1.14+.03*Math.sin(t*4):1),x=p.x+Math.sin(t*.7+i*1.9)*3,y=p.y+Math.sin(t*1.1+i*1.3)*5-r*.3,col=q.on?q.now?GREEN:BALL[i%4]:GREY;
     if(q.now)pen.lit(c,()=>pen.light(c,x,y,r*2.1,'255,240,150',.8));
     c.strokeStyle='#8a5a34';c.lineWidth=1.6;c.beginPath();for(const s of[-1,1]){c.moveTo(x+s*r*.52,y+r*.72);c.lineTo(x+s*r*.24,y+r*1.36)}c.stroke();
     const g=c.createRadialGradient(x-r*.35,y-r*.45,r*.1,x,y,r*1.15);g.addColorStop(0,'#ffffff');g.addColorStop(.25,col[0]);g.addColorStop(.75,col[1]);g.addColorStop(1,col[2]);
     const skin=()=>{c.beginPath();c.moveTo(x-r*.26,y+r*1.16);c.bezierCurveTo(x-r*.5,y+r*.8,x-r,y+r*.5,x-r,y-r*.05);c.arc(x,y-r*.05,r,Math.PI,0);c.bezierCurveTo(x+r,y+r*.5,x+r*.5,y+r*.8,x+r*.26,y+r*1.16);c.closePath()};
     skin();c.fillStyle=g;c.fill();c.save();skin();c.clip();c.fillStyle='rgba(255,255,255,.30)';for(const k of[-.62,0,.62]){c.beginPath();c.ellipse(x+k*r,y,r*.17,r*1.2,0,0,TAU);c.fill()}c.restore();c.lineWidth=2.2;c.strokeStyle='#ffffffd0';skin();c.stroke();
     c.fillStyle='#b8793e';pen.round(c,x-r*.28,y+r*1.34,r*.56,r*.40,r*.1);c.fill();c.fillStyle='#e6b070';c.fillRect(x-r*.30,y+r*1.34,r*.60,r*.10);
     if(q.on)pen.text(c,String(q.label),x,y,r*.86,'#fff',col[2],.22);else fit(pen,c,'lock',x,y+r*.5,r*1.0);
     if(q.done)stars(pen,c,x,y-r*1.42,q.stars,Math.min(7,r*.24));return q.on?badge(pen,c,x+r*.86,y-r*.62,q.twist,Math.min(11,r*.42)):true
   },
   live(c,o){
     const {pen,at,t,wide}=o,b=o.info(9),e=at[9];for(let i=0;i<9;i++)sky.balloon(c,o,i);
     const y=e.y+e.h*.30;chief(pen,c,o,e.x,y,e.h*(wide?.72:.80));if(b.done)stars(pen,c,e.x,y+15,b.stars,8);
     // Dream flies beside the balloon that waits
     let i=0;for(let j=0;j<10;j++)if(o.info(j).now)i=j;const p=at[i],s=i===9?-e.w*.42:p.x>o.W*.5?-at.r*2.1:at.r*2.1;pen.hero(c,p.x+s,p.y+at.r*1.1+Math.sin(t*2.4)*6,wide?62:74,glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'cheer',t:t*.8%1})
   }
 };
 // ---------------------------------------------- the stair without an end
 const stairs={
   lay({W,H,top,bot,wide}){
     const at=[],h=bot-top;if(wide){for(let i=0;i<9;i++)at.push({x:W*(.075+.082*i),y:top+h*(.80-[0,.13,.26,.39,.26,.13,.26,.39,.50][i]),w:W*.08,h:h*.34});at.push({x:W*.885,y:top+h*.44,w:W*.18,h:h*.8});at.b=Math.min(W*.098,h*.36);at.run={x:W*.61,y:bot-24}}
     else{const boss=Math.min(190,h*.34),row=(h-boss-6)/9,X=[.17,.35,.53,.71,.84,.66,.48,.30,.17];for(let i=0;i<9;i++)at.push({x:W*X[i],y:bot-row*(.60+i),w:W*.20,h:Math.max(44,row*1.02)});at.push({x:W*.56,y:top+boss*.52,w:W*.6,h:boss});at.b=Math.min(W*.225,row*2.05);at.run={x:W*.70,y:bot-22}}
     return at
   },
   paint(c,o){
     const {pen,W,H,look,at,page,wide}=o,R=D.dice(page*23+11);let ok=true,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     if(page>2)for(let i=0;i<70;i++){c.fillStyle='rgba(255,255,255,'+(.2+R()*.6)+')';c.beginPath();c.arc(R()*W,R()*H*.8,.7+R()*1.4,0,TAU);c.fill()}
     const sx=W*(page%2?.20:.80),sy=H*.17;g=c.createRadialGradient(sx,sy,4,sx,sy,H*.42);g.addColorStop(0,page===4?'rgba(255,150,80,.75)':'rgba(255,250,210,.85)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
     // cloud after cloud, paler the farther they are, thickest at the foot
     for(let i=0;i<13;i++){const k=i/12,y=H*(.16+k*.80),s=(16+k*30)*(wide?.8:1),x=R()*W,a=D.mix(look.sky[1],'#ffffff',page===4?.18:.62),b=D.mix(look.sky[0],look.sky[1],.7);c.globalAlpha=.30+.45*k;for(const [p,q,r] of[[-1.5,.3,.7],[1.5,.3,.7],[-.7,0,1],[.8,-.05,1.05]])D.ball(c,x+p*s,y+q*s,r*s,a,a,b);c.globalAlpha=1}
     // far islands
     for(const [x,y,s] of wide?[[.03,.30,.5],[.52,.16,.4]]:[[.08,.40,.62],[.93,.56,.55]]){if(!pen.toy(c,'isle'+page+'1',0,W*x,H*y,H*s*.30,{alpha:.55}))ok=false}
     // little steps fill the way between the numbered ones
     const b=at.b,name=i=>'sta'+page+(i%2);
     for(let i=9;i>0;i--){const p=at[i-1],q=at[i],n=i===9?1:wide?1:0;for(let j=n;j>0;j--){const k=j/(n+1);if(!pen.toy(c,name(i+1),0,p.x+(q.x-p.x-(i===9?q.w*.18:0))*k,p.y+(q.y+(i===9?q.h*.28:0)-p.y)*k,b*.62,{alpha:.9}))ok=false}}
     const e=at[9];if(!pen.toy(c,'terrace',0,e.x,e.y+e.h*.30,e.h*1.30))ok=false;if(!pen.toy(c,'skygate',0,e.x,e.y+e.h*.24,e.h*.92))ok=false;
     for(let i=8;i>=0;i--){const p=at[i],q=o.info(i);c.fillStyle='rgba(30,24,70,.16)';c.beginPath();c.ellipse(p.x+3,p.y+b*.20,b*.42,b*.12,0,0,TAU);c.fill();if(!pen.toy(c,name(i),0,p.x,p.y,b*1.28,q.on?{}:{wash:'rgba(70,64,120,.50)'}))ok=false}
     for(let i=0;i<9;i++)if(!stairs.sign(c,o,i))ok=false;
     return ok
   },
   sign(c,o,i,k=1){
     const {pen,at}=o,p=at[i],q=o.info(i),r=Math.max(12,at.b*.205)*k,y=p.y-at.b*.05;
     if(!q.on)return pen.toy(c,'lock',0,p.x,y+r*.9,r*2.0);
     plate(pen,c,p.x,y,r,q.label,tint(q));if(q.done)stars(pen,c,p.x,p.y+at.b*.24,q.stars,Math.min(8,r*.42));return badge(pen,c,p.x+r*1.35,y-r*.7,q.twist,r*.60)
   },
   live(c,o){
     const {pen,at,t,page}=o,e=at[9],b=o.info(9),B=at.b,foot=n=>n>8?[-e.h*.36,e.h*.26]:[(at[n].x>o.W*.5?1:-1)*-B*.40,-B*.10];
     for(let i=0;i<9;i++)if(o.info(i).now){const p=at[i];pen.lit(c,()=>pen.light(c,p.x,p.y-B*.05,B*.62,page===4?'255,190,90':'255,244,160',.55+.15*Math.sin(t*4)));stairs.sign(c,o,i,1.12+Math.sin(t*4)*.06)}
     chief(pen,c,o,e.x+e.h*.05,e.y+e.h*.27,e.h*.60);if(b.done)stars(pen,c,e.x+e.h*.05,e.y+e.h*.36,b.stars,8);
     if(!o.open)return;
     const w=Math.max(1,Math.min(10,o.walk)),i=Math.floor(w)-1,k=w%1,A=at[i],Z=at[Math.min(9,i+1)],go=o.walk<o.aim,s=Math.min(78,B*.80),[ax,ay]=foot(i),[bx,by]=foot(Math.min(9,i+1)),X=A.x+ax+(Z.x+bx-A.x-ax)*k,Y=A.y+ay+(Z.y+by-A.y-ay)*k-(go?Math.abs(Math.sin(k*Math.PI))*18:0);
     pen.shade(c,X,Y+2,s*.2,s*.06,.26);pen.hero(c,X,Y+3,s,go?{dx:Z.x-A.x,dy:0,t:t*1.7}:glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})
   }
 };
 // ------------------------------------------- a tower to leap up, ledge by ledge
 const jump={
   lay({W,H,top,bot,wide}){
     const at=[],h=bot-top;
     if(wide){for(let i=0;i<7;i++)at.push({x:W*(.085+.095*i),y:top+h*[.78,.50,.74,.44,.70,.40,.66][i],w:W*.09,h:h*.34});at.push({x:W*.545,y:top+h*.12,w:W*.09,h:h*.26});at.push({x:W*.665,y:top+h*.22,w:W*.09,h:h*.3});at.push({x:W*.875,y:top+h*.50,w:W*.2,h:h*.86});at.b=Math.min(W*.115,h*.46);at.run={x:W*.40,y:bot-22}}
     else{const boss=Math.min(180,h*.31),row=(h-boss-10)/9.25,X=[.30,.67,.36,.70,.31,.64,.33,.69,.36];for(let i=0;i<9;i++)at.push({x:W*X[i],y:bot-row*(.62+i),w:W*.34,h:Math.max(44,row*1.02)});at.push({x:W*.5,y:top+boss*.52,w:W*.7,h:boss});at.b=Math.min(W*.36,row*2.5);at.run={x:W*.77,y:bot-12}}
     return at
   },
   paint(c,o){
     const {pen,W,H,look,at,page,wide}=o,R=D.dice(page*37+5);let ok=true,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     if(page>2)for(let i=0;i<70;i++){c.fillStyle='rgba(255,255,255,'+(.2+R()*.6)+')';c.beginPath();c.arc(R()*W,R()*H*.8,.7+R()*1.4,0,TAU);c.fill()}
     const sx=W*(page%2?.28:.72),sy=H*.20;g=c.createRadialGradient(sx,sy,4,sx,sy,H*.40);g.addColorStop(0,page===4?'rgba(255,150,80,.70)':'rgba(255,250,210,.80)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
     for(let i=0;i<9;i++){const k=i/8,y=H*(.20+k*.74),s=(15+k*26)*(wide?.8:1),x=W*(.12+R()*.76),a=D.mix(look.sky[1],'#ffffff',page===4?.18:.6),b=D.mix(look.sky[0],look.sky[1],.7);c.globalAlpha=.26+.34*k;for(const [p,q,r] of[[-1.5,.3,.7],[1.5,.3,.7],[-.7,0,1],[.8,-.05,1.05]])D.ball(c,x+p*s,y+q*s,r*s,a,a,b);c.globalAlpha=1}
     // the pillars of the tower, one upon another
     const px=wide?Math.min(110,H*.24):W*.30,hp=px*.93;for(const x of wide?[W*.012,W*.985]:[W*.035,W*.965])for(let y=H+hp*.3;y>-hp;y-=hp*.975)if(!pen.toy(c,'pil'+page,0,x,y,px*1.06))ok=false;
     // the leaps from ledge to ledge
     const b=at.b,P=i=>i>8?{x:at[9].x-at[9].h*.10,y:at[9].y+at[9].h*.24}:at[i];
     for(let i=0;i<9;i++){const p=P(i),q=P(i+1),d=Math.sign(q.x-p.x)||1,on=o.info(i+1).on,x0=p.x+d*b*.30,x1=q.x-d*b*(i===8?.1:.34),y0=p.y-b*.10,y1=q.y-b*.10,n=5,up=Math.max(12,(p.y-q.y)*.35);if(!on)continue;for(let j=0;j<=n;j++){const k=j/n,x=x0+(x1-x0)*k,y=y0+(y1-y0)*k-Math.sin(k*Math.PI)*up,r=(wide?2.4:2.9)*(1-.3*Math.abs(k-.5));c.fillStyle='rgba(40,28,76,.30)';c.beginPath();c.arc(x,y+1.5,r+1.4,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}}
     const e=at[9],s=e.h*(wide?.88:1.36);if(!pen.toy(c,'led'+page+'b',0,e.x,e.y+e.h*.29,s*1.12))ok=false;if(!pen.toy(c,'towbell',0,e.x-s*.30,e.y+e.h*.29,s*.50))ok=false;
     for(let i=8;i>=0;i--){const p=at[i],q=o.info(i);if(!pen.toy(c,'led'+page+'b',0,p.x,p.y,b,q.on?{}:{wash:'rgba(70,64,120,.50)'}))ok=false}
     for(let i=0;i<9;i++)if(!jump.sign(c,o,i))ok=false;
     return ok
   },
   sign(c,o,i,k=1){
     const {pen,at}=o,p=at[i],q=o.info(i),r=Math.max(12,Math.min(20,at.b*.135))*k,y=p.y+at.b*.045;
     if(!q.on)return pen.toy(c,'lock',0,p.x,y+r*.9,r*2.0);
     plate(pen,c,p.x,y,r,q.label,tint(q));if(q.done)stars(pen,c,p.x,p.y+at.b*.045+r*1.28,q.stars,Math.min(8,r*.42));return badge(pen,c,p.x+r*1.35,y-r*.7,q.twist,r*.60)
   },
   live(c,o){
     const {pen,at,t,page}=o,e=at[9],b=o.info(9),B=at.b,foot=n=>n>8?[-e.h*.02,e.h*.27]:[(at[n].x>o.W*.5?1:-1)*-B*.27,-B*.01];
     for(let i=0;i<9;i++)if(o.info(i).now){const p=at[i];pen.lit(c,()=>pen.light(c,p.x,p.y+B*.03,B*.46,page===4?'255,190,90':'255,244,160',.5+.15*Math.sin(t*4)));jump.sign(c,o,i,1.12+Math.sin(t*4)*.06)}
     chief(pen,c,o,e.x+e.h*.32,e.y+e.h*.28,e.h*.60);if(b.done)stars(pen,c,e.x+e.h*.02,e.y+e.h*.40,b.stars,8);
     if(!o.open)return;
     const w=Math.max(1,Math.min(10,o.walk)),i=Math.floor(w)-1,k=w%1,A=at[i],Z=at[Math.min(9,i+1)],go=o.walk<o.aim,s=Math.min(76,B*.56),[ax,ay]=foot(i),[bx,by]=foot(Math.min(9,i+1)),X=A.x+ax+(Z.x+bx-A.x-ax)*k,up=go?Math.sin(k*Math.PI):0,Y=A.y+ay+(Z.y+by-A.y-ay)*k-up*Math.max(30,Math.abs(Z.x-A.x)*.26),q=go?1+.16*Math.sin(k*TAU):1+.02*Math.sin(t*3);
     if(!go)pen.shade(c,X,Y+2,s*.2,s*.06,.26);c.save();c.translate(X,Y+3);c.scale(1/Math.sqrt(q),q);pen.hero(c,0,0,s,go?{dx:Z.x-A.x,dy:0,t:t*2.4}:glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1});c.restore()
   }
 };
 // ------------------------------------------- a straw tray of eggs, and who hatched
 const nest={
   lay({W,H,top,bot,wide}){
     const at=[],h=bot-top;
     if(wide){const x0=W*.05,w=W*.60,ch=(h-8)/2;for(let i=0;i<9;i++){const r=i<5?0:1,n=r?4:5,j=r?i-5:i;at.push({x:x0+w*(j+.5)/n,y:bot-4-ch*(r+.5),w:w/n*.92,h:ch*.94})}at.push({x:W*.83,y:top+h*.44,w:W*.24,h:h*.80});at.b=Math.min(w/5*.98,ch*1.05);at.run={x:W*.83,y:bot-20};at.tray=[x0-6,bot-h+2,w+12,h-2]}
     else{const boss=Math.min(178,h*.31),foot=44,ch=(h-boss-foot-14)/3,cw=Math.min(W*.30,150);for(let i=0;i<9;i++){const r=Math.floor(i/3),j=r%2?2-i%3:i%3;at.push({x:W/2+(j-1)*cw,y:bot-foot-ch*(r+.5),w:cw*.96,h:ch*.96})}at.push({x:W/2,y:top+boss*.52,w:W*.62,h:boss});at.b=Math.min(cw*1.06,ch*1.10);at.run={x:W/2,y:bot-12};at.tray=[W/2-cw*1.5-8,bot-foot-ch*3-4,cw*3+16,ch*3+10]}
     return at
   },
   paint(c,o){
     const {pen,W,H,look,at,page,wide}=o,R=D.dice(page*41+7);let ok=true,g=c.createLinearGradient(0,0,0,H*.8);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     if(page>2)for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,'+(.2+R()*.6)+')';c.beginPath();c.arc(R()*W,R()*H*.5,.7+R()*1.4,0,TAU);c.fill()}
     const sx=W*(page%2?.24:.76),sy=H*.17;g=c.createRadialGradient(sx,sy,4,sx,sy,H*.36);g.addColorStop(0,page===4?'rgba(255,150,80,.70)':'rgba(255,250,210,.85)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
     for(let i=0;i<5;i++)D.cloud(c,W*(.08+R()*.84),H*(.13+R()*.20),(12+R()*13)*(wide?.8:1),page===4?'#ffb89a':'#ffffff',page===4?'#7a4a8a':D.mix(look.sky[0],'#ffffff',.55));
     const y0=H*(wide?.42:.38);for(let i=0;i<3;i++)D.ridge(c,W,(f=>x=>y0+i*H*.13+f(x))(D.wave(page*3+i,H*.030,W*.16)),H,D.mix(look.ground[0],look.sky[1],.45-.22*i),D.mix(look.ground[1],look.sky[1],.35-.17*i),D.mix(look.ground[0],'#ffffff',.5));
     const n=wide?4:3;for(let i=0;i<n;i++)for(const s of[-1,1]){const p=look.props[(i*2+(s>0))%look.props.length],x=s<0?W*(.02+R()*.05):W*(.93+R()*.05);if(!pen.toy(c,p,0,x,H*(.46+i*.17),(wide?44:52)+i*8))ok=false}
     // the tray: a mat of plaited straw in a wooden frame
     const [x,y,w,h]=at.tray,q=22;c.fillStyle='rgba(50,30,60,.28)';pen.round(c,x-4,y+4,w+8,h+8,q+4);c.fill();g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#c98a4c');g.addColorStop(1,'#8f5a2e');c.fillStyle=g;pen.round(c,x-7,y-7,w+14,h+14,q+7);c.fill();c.lineWidth=2.5;c.strokeStyle='#f0bd80';pen.round(c,x-5,y-5,w+10,h+10,q+5);c.stroke();
     c.save();pen.round(c,x,y,w,h,q);c.clip();c.fillStyle='#fbe3b0';c.fillRect(x,y,w,h);const z=17;for(let b=0;b*z<h;b++)for(let a=0;a*z<w;a++){const on=(a+b)%2,X=x+a*z,Y=y+b*z;c.fillStyle=on?'#fdebc4':'#f3d497';pen.round(c,X+1,Y+1,z-2,z-2,4);c.fill();c.strokeStyle=on?'rgba(214,166,96,.40)':'rgba(190,140,70,.38)';c.lineWidth=1;c.beginPath();for(const k of[.33,.66]){if(on){c.moveTo(X+2,Y+z*k);c.lineTo(X+z-2,Y+z*k)}else{c.moveTo(X+z*k,Y+2);c.lineTo(X+z*k,Y+z-2)}}c.stroke()}
     g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(110,60,20,.22)');g.addColorStop(.10,'rgba(110,60,20,0)');g.addColorStop(1,'rgba(110,60,20,.10)');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
     // where the way leads, from bowl to bowl
     for(let i=0;i<8;i++){const p=at[i],r=at[i+1],on=o.info(i+1).on;for(let j=1;j<4;j++){const k=j/4,px=p.x+(r.x-p.x)*k,py=p.y+at.b*.20+(r.y-p.y)*k;c.globalAlpha=on?1:.4;c.fillStyle='rgba(120,70,30,.35)';c.beginPath();c.arc(px,py+1.4,4.6,0,TAU);c.fill();c.fillStyle='#fffdf6';c.beginPath();c.arc(px,py,3.4,0,TAU);c.fill();c.globalAlpha=1}}
     for(let i=0;i<9;i++)if(!nest.bowl(c,o,i))ok=false;
     // the chief sits on the greatest egg
     const e=at[9],s=e.h*(wide?.98:1.20);pen.shade(c,e.x,e.y+e.h*.40,s*.40,s*.09,.26);if(!nest.cup(pen,c,e.x,e.y+e.h*.40,s,()=>pen.toy(c,'eggq'+page,0,e.x,e.y+e.h*.40,s*.80,o.info(9).on?{}:{wash:'rgba(60,54,110,.42)'})))ok=false;
     return ok
   },
   // A bowl of twigs with something in it: its near rim comes last.
   cup(pen,c,x,y,s,put){const a=pen.toy(c,'bowlq',0,x,y,s);put();c.save();c.beginPath();c.rect(x-s,y-s*.155,s*2,s);c.clip();const b=pen.toy(c,'bowlq',0,x,y,s);c.restore();return a&&b},
   who:(page,i)=>(i*3+page*2)%10,
   bowl(c,o,i,live=0){
     const {pen,at,page,t}=o,p=at[i],q=o.info(i),B=at.b,y=p.y+B*.30;let ok=true;
     if(!live)pen.shade(c,p.x,y-1,B*.42,B*.10,.20);
     nest.cup(pen,c,p.x,y,B,()=>{
       if(q.done){const k=nest.who(page,i),hop=live?Math.abs(Math.sin(t*2.2+i*1.3))*B*.05:0,r=B*.27;if(!pen.toy(c,'shellq'+page,0,p.x,y-B*.02,B*.62))ok=false;if(!pen.toy(c,'ball'+k,0,p.x,y-B*.33-hop,r/.325,{rot:live?Math.sin(t*1.7+i)*.10:0}))ok=false;c.save();c.beginPath();c.rect(p.x-B,y-B*.30,B*2,B);c.clip();pen.toy(c,'shellq'+page,0,p.x,y-B*.02,B*.62);c.restore()}
       else{const w=live&&q.now?Math.sin(t*9)*.10*Math.max(0,Math.sin(t*1.5)):0;if(!pen.toy(c,'eggq'+page,0,p.x,y-B*.03,B*.66,{rot:w,...(q.on?{}:{wash:'rgba(70,60,110,.40)'})}))ok=false}});
     return nest.sign(c,o,i,live&&q.now?1.10+Math.sin(t*4)*.06:1)&&ok
   },
   sign(c,o,i,k=1){const {pen,at}=o,p=at[i],q=o.info(i),r=Math.max(12,Math.min(18,at.b*.135))*k,x=p.x,y=p.y+at.b*.32;if(!q.on)return pen.toy(c,'lock',0,x,y+r*.75,r*1.9);plate(pen,c,x,y,r,q.label,tint(q));if(q.done)stars(pen,c,x,y+r*1.18,q.stars,Math.min(7.5,r*.42));return badge(pen,c,p.x+at.b*.36,p.y-at.b*.22,q.twist,r*.72)},
   live(c,o){
     const {pen,at,t,page}=o,e=at[9],b=o.info(9),B=at.b;
     for(let i=0;i<9;i++){const q=o.info(i);if(q.now){const p=at[i];pen.lit(c,()=>pen.light(c,p.x,p.y,B*.62,page===4?'255,190,90':'255,236,140',.55+.18*Math.sin(t*4)));nest.bowl(c,o,i,1)}}
     chief(pen,c,o,e.x,e.y-e.h*(o.wide?.06:.13),e.h*.54);if(b.done)stars(pen,c,e.x,e.y+e.h*.43,b.stars,8);
     if(!o.open)return;
     const foot=n=>n>8?[e.x-e.h*.60,e.y+e.h*.42]:[at[n].x+B*.40,at[n].y+B*.36],w=Math.max(1,Math.min(10,o.walk)),i=Math.floor(w)-1,k=w%1,[ax,ay]=foot(i),[bx,by]=foot(Math.min(9,i+1)),go=o.walk<o.aim,s=Math.min(66,B*.54),X=ax+(bx-ax)*k,Y=ay+(by-ay)*k-(go?Math.abs(Math.sin(k*TAU))*14:0);
     pen.shade(c,X,Y+2,s*.2,s*.06,.26);pen.hero(c,X,Y+3,s,go?{dx:bx-ax,dy:0,t:t*1.7}:glad(o)?{act:'cheer',t:o.cheer/1.3}:{act:'idle',t:t*.5%1})
   }
 };
 // ------------------------------------------- a railway that winds through the land down to the ark
 const train={
   lay({W,H,top,bot,wide}){
     const at=[],h=bot-top;
     if(wide){const x0=W*.045,w=W*.60,y0=top+h*.16,hh=h*.84;for(let i=0;i<9;i++){const r=i<5?0:1,j=r?8-i:i;at.push({x:x0+w*(r?(j+.85)/4.6:(j+.45)/5),y:bot-14-hh*(r?.66:.20),w:w/5.4,h:hh*.44})}at.push({x:W*.835,y:top+h*.52,w:W*.26,h:h*.86});at.s=Math.min(w/5*.62,hh*.30);at.run={x:W*.835,y:bot-14}}
     else{const boss=Math.min(196,h*.34),foot=40,ch=(h-boss-foot)/3,cw=Math.min(W*.31,160);for(let i=0;i<9;i++){const r=Math.floor(i/3),j=r%2?2-i%3:i%3;at.push({x:W/2+(j-1)*cw+(r%2?-6:6),y:bot-foot-ch*(r+.42)-(j===1?ch*.10:0),w:cw*.9,h:ch*.9})}at.push({x:W/2,y:top+boss*.50,w:W*.66,h:boss});at.s=Math.min(cw*.60,ch*.56);at.run={x:W/2,y:bot-12}}
     const e=at[9];at.end={x:e.x-(wide?e.w*.18:e.w*.06),y:e.y+e.h*(wide?.34:.46)};return at
   },
   // A smooth way through all the stops: k from 0 (the first) to 9 (the ramp).
   on(at,k){const P=i=>i<0?{x:at[0].x*2-at[1].x,y:at[0].y+8}:i>8?at.end:at[i],i=Math.max(0,Math.min(8,Math.floor(k))),t=k-i,a=P(i-1),b=P(i),c=P(i+1),d=i+2>9?{x:at.end.x,y:at.end.y-30}:P(i+2),f=(p,q,r,s)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t*t*t);return [f(a.x,b.x,c.x,d.x),f(a.y,b.y,c.y,d.y)]},
   rails(c,at,from,to,plan){
     const L=[];for(let k=from;k<=to+1e-6;k+=.02)L.push(train.on(at,Math.min(9,k)));if(L.length<2)return;const line=(o,w,col,dash=[])=>{c.beginPath();L.forEach(([x,y],i)=>{const n=L[Math.min(L.length-1,i+1)],p=L[Math.max(0,i-1)],dx=n[0]-p[0],dy=n[1]-p[1],l=Math.hypot(dx,dy)||1,X=x-dy/l*o,Y=y+dx/l*o*.72;i?c.lineTo(X,Y):c.moveTo(X,Y)});c.setLineDash(dash);c.lineWidth=w;c.strokeStyle=col;c.stroke();c.setLineDash([])};
     c.lineCap='butt';c.lineJoin='round';if(plan){line(0,19,'rgba(255,255,255,.28)');line(0,13,'rgba(110,80,60,.40)',[4,8]);return}
     line(0,25,'rgba(70,46,40,.20)');line(0,21,'#e2cfae');line(0,17,'#9a6a3e',[5,6]);line(0,15,'#b98650',[4,7]);for(const o of[-5.6,5.6]){line(o,4,'#5c6480');line(o,1.9,'#dfe6f6')}
   },
   paint(c,o){
     const {pen,W,H,look,at,page,wide}=o,R=D.dice(page*43+11);let ok=true,g=c.createLinearGradient(0,0,0,H*.45);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
     if(page>2)for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,'+(.2+R()*.6)+')';c.beginPath();c.arc(R()*W,R()*H*.3,.7+R()*1.4,0,TAU);c.fill()}
     for(let i=0;i<5;i++)D.cloud(c,W*(.06+R()*.88),H*(.09+R()*.10),(11+R()*12)*(wide?.8:1),page===4?'#c8a0c8':'#ffffff',page===4?'#5a4a8a':D.mix(look.sky[0],'#ffffff',.55));
     // the sea with the ark on it, then the land
     const e=at[9],sea=wide?H*.24:at.end.y-e.h*.52,shore=wide?H*.40:at.end.y-e.h*.10,S=[['#6fe0f0','#2a92d8'],['#74ecdc','#1c98cc'],['#8adce0','#3e78bc'],['#a8b0ff','#4644ac'],['#6a84d8','#262a6a']][page];
     g=c.createLinearGradient(0,sea,0,shore+H*.12);g.addColorStop(0,S[1]);g.addColorStop(1,S[0]);c.fillStyle=g;c.fillRect(0,sea,W,H);for(let i=0;i<26;i++){const y=sea+5+R()*(shore-sea+20),l=10+R()*34;c.fillStyle='rgba(255,255,255,'+(.18+R()*.3)+')';pen.round(c,R()*W,y,l,2,1);c.fill()}
     const edge=x=>shore+(wide?(x-W*.62)*.0:0)+Math.sin(x*.017+page)*7+(wide?Math.max(0,(x-W*.60)/(W*.40))*H*.40:Math.cos((x-W/2)/W*Math.PI*1.1)*-H*.012);
     const land=(d,col)=>{c.beginPath();c.moveTo(-4,edge(-4)+d);for(let x=0;x<=W+8;x+=8)c.lineTo(x,edge(x)+d+Math.sin(x*.05+d)*1.6);c.lineTo(W+8,H+8);c.lineTo(-4,H+8);c.fillStyle=col;c.fill()};land(-5,'rgba(255,255,255,.65)');land(0,['#ffe6ac','#fffaea','#ffeabc','#ffffff','#cbbede'][page]);land(15,D.mix(look.ground[1],'#5a3a1a',.12));g=c.createLinearGradient(0,shore,0,H);g.addColorStop(0,look.ground[0]);g.addColorStop(1,look.ground[1]);land(18,g);
     c.save();c.beginPath();c.moveTo(-4,edge(-4)+20);for(let x=0;x<=W+8;x+=8)c.lineTo(x,edge(x)+20);c.lineTo(W+8,H+8);c.lineTo(-4,H+8);c.clip();for(let i=0;i<9;i++){const y=shore+(H-shore)*i/9;c.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(40,90,40,.05)';c.beginPath();c.moveTo(-4,y+30);for(let x=0;x<=W+10;x+=10)c.lineTo(x,y+20+Math.sin(x*.012+i*1.3)*12);c.lineTo(W+8,y+(H-shore)/9+30);for(let x=W+8;x>=-4;x-=10)c.lineTo(x,y+(H-shore)/9+20+Math.sin(x*.012+(i+1)*1.3)*12);c.fill()}
     for(let i=0;i<70;i++){const x=R()*W,y=shore+30+R()*(H-shore),s=2.2+R()*2.4;if(page<2&&R()<.5){c.fillStyle=['#ffffff','#ffd84a','#ff9ac0'][Math.floor(R()*3)];for(let j=0;j<5;j++){c.beginPath();c.arc(x+Math.cos(j*TAU/5)*s,y+Math.sin(j*TAU/5)*s*.8,s*.62,0,TAU);c.fill()}c.fillStyle='#ffb02a';c.beginPath();c.arc(x,y,s*.5,0,TAU);c.fill()}else{c.strokeStyle='rgba(30,70,30,.16)';c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(x-4,y-5);c.lineTo(x-1,y);c.lineTo(x,y-7);c.moveTo(x+1,y);c.lineTo(x+4,y-4);c.stroke()}}c.restore();
     // the ark waits
     const aw=e.h*(wide?1.02:1.10);g=c.createRadialGradient(e.x,e.y,8,e.x,e.y,aw*.8);g.addColorStop(0,'rgba(255,244,190,.60)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(e.x-aw,e.y-aw,aw*2,aw*2);if(!pen.toy(c,'arkq',0,e.x,e.y+e.h*(wide?.24:.36),aw*(wide?1.0:1.16),o.info(9).on?{}:{wash:'rgba(50,50,110,.36)'}))ok=false;
     let done=0;for(let i=0;i<9;i++)if(o.info(i).done)done=i+1;train.rails(c,at,Math.max(0,done-.5),9,true);train.rails(c,at,0,Math.min(9,done),false);
     // trees and toys of the land, never on the rails
     const way=[];for(let k=0;k<=9;k+=.1)way.push(train.on(at,k));const put=[];for(let n=0;n<240&&put.length<(wide?10:12);n++){const x=14+R()*(W-28),y=shore+50+R()*(H-shore-62);if(way.some(p=>Math.hypot(p[0]-x,(p[1]-y+14)*1.15)<40)||at.some(p=>Math.hypot(p.x-x,p.y-y)<at.s*.9)||put.some(p=>Math.hypot(p[0]-x,p[1]-y)<48)||y<edge(x)+40||wide&&x>W*.68)continue;put.push([x,y])}
     put.sort((a,b)=>a[1]-b[1]);for(const [x,y] of put){const p=look.props[Math.floor(R()*look.props.length)];pen.shade(c,x,y,15,5,.2);if(!pen.toy(c,p,0,x,y,46+R()*16))ok=false}
     for(let i=0;i<9;i++)if(!train.stop(c,o,i))ok=false;return ok
   },
   // Who lives by a stop: two of a kind once they have been fetched, one alone before.
   who:(page,i)=>(i*5+page*3)%12,
   stop(c,o,i,live=0){
     const {pen,at,page,t}=o,p=at[i],q=o.info(i),s=at.s,k='an'+train.who(page,i),x=p.x,y=p.y-13,hop=j=>live?Math.abs(Math.sin(t*3+i+j*1.4))*5:0;let ok=true;
     if(!live){pen.shade(c,x,y+3,s*.46,s*.12,.22);c.fillStyle='#fff6e0';c.beginPath();c.ellipse(x,y,s*.46,s*.13,0,0,TAU);c.fill();c.fillStyle=q.done?'#ffc0d6':q.now?'#d4f4a8':'#dcd6e6';c.beginPath();c.ellipse(x,y-1.5,s*.40,s*.10,0,0,TAU);c.fill()}
     if(!live||q.now||q.done){const sz=s*1.16;if(q.done){for(const j of[0,1])if(!pen.toy(c,k,0,x+(j?1:-1)*s*.23,y+1-hop(j),sz*.92,{flip:!j}))ok=false;pen.toy(c,'heart',0,x,y-s*.80-hop(0)*.6,s*.30)}else if(!pen.toy(c,k,0,x,y+1-hop(0),sz,q.on?{}:{wash:'rgba(70,64,120,.52)'}))ok=false}
     return train.sign(c,o,i,live&&q.now?1.10+Math.sin(t*4)*.06:1)&&ok
   },
   sign(c,o,i,k=1){const {pen,at}=o,p=at[i],q=o.info(i),r=Math.max(12,Math.min(17,at.s*.25))*k,x=p.x,y=p.y+at.s*.20;if(!q.on)return pen.toy(c,'lock',0,x,y+r*.75,r*1.9);plate(pen,c,x,y,r,q.label,tint(q));if(q.done)stars(pen,c,x,y+r*1.16,q.stars,Math.min(7.5,r*.44));return badge(pen,c,p.x+at.s*.52,p.y-at.s*.52,q.twist,r*.74)},
   live(c,o){
     const {pen,at,t,page}=o,e=at[9],b=o.info(9),s=at.s;
     for(let i=0;i<9;i++){const q=o.info(i);if(q.now){const p=at[i];pen.lit(c,()=>pen.light(c,p.x,p.y-s*.4,s*.95,page===4?'255,190,90':'255,236,140',.50+.18*Math.sin(t*4)));train.stop(c,o,i,1)}}
     chief(pen,c,o,e.x+(o.wide?0:e.w*.30),e.y+e.h*(o.wide?-.30:.08),e.h*(o.wide?.42:.46));if(b.done)stars(pen,c,e.x,e.y-e.h*.42,b.stars,8);
     if(!o.open)return;
     // the little train rolls from stop to stop with two wagons behind it
     const w=Math.max(1,Math.min(10,o.walk))-1,go=o.walk<o.aim,z=Math.min(74,s*1.12),j=go?Math.sin(t*26)*1.4:Math.sin(t*3)*.6;for(const n of[2,1,0]){const k=Math.max(-.6,w-(n?.10+n*.20:0)),[x,y]=train.on(at,Math.max(0,k)),[X]=train.on(at,Math.max(0,k)+.03),px=k<0?x-(X>x?1:-1)*-k*at[0].w*1.1:x,f=X>x;if(n)pen.toy(c,n===1?'wagonp':'wagonq',0,px,y+5+j*(n%2?1:-1),z*.62,{flip:f});else{pen.shade(c,px,y+3,z*.24,z*.07,.24);pen.toy(c,'traina',0,px,y+6+j,z*1.25,{flip:f});if(go||glad(o))for(let q=0;q<3;q++){const a=(t*1.6+q/3)%1;c.globalAlpha=(1-a)*.9;c.fillStyle='#ffffff';c.beginPath();c.arc(px+(f?1:-1)*(z*.10-a*18),y-z*.62-a*24,3+a*7,0,TAU);c.fill()}c.globalAlpha=1}}
   }
 };
 return Object.freeze({snow,road,tower,fair,sky,stairs,jump,nest,train})
})();
