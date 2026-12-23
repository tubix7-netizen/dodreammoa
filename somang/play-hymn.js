// 둥둥 찬송 북: old hymns played on the big drum. Red friends are hit in the
// middle of the drum (둥), blue friends on its rim (딱); long ones are rolls and
// a bell wants many quick hits. Five flavours, all open from the first day:
// 순한맛 to 천둥맛, which is meant to be terribly hard.
// The tunes and the form of every track come from hymn-songs.js. The notes to
// hit are made here out of the melody itself, always the same for a stage.
// model() is the game without a screen, create() plays and draws it.
globalThis.PlayHymn=(()=>{
 'use strict';
 const P=globalThis.HavenPlay,SONG=globalThis.HymnSongs||{tracks:{},tunes:{}},{LAND}=P,TAU=Math.PI*2;
 const idOf=lv=>String(P.land(lv)+1)+String((lv-1)%LAND+1).padStart(2,'0');
 const track=lv=>SONG.tracks[idOf(lv)],tune=lv=>SONG.tunes[track(lv).tune];
 // For each flavour: notes a second (first and last stage), the good and the
 // fair window in seconds, how full the heart must be, how long a note can be
 // seen coming, taps a second a bell asks for, and hits in a row for a fever.
 const FLAVOR=[
   {den:[.95,1.7],win:[.085,.150],clear:58,see:2.3,bell:3.2,hot:20,loss:.9},
   {den:[1.8,2.7],win:[.075,.135],clear:62,see:1.9,bell:4.6,hot:30,loss:1.2},
   {den:[3.0,4.3],win:[.064,.118],clear:66,see:1.55,bell:6.2,hot:40,loss:1.6},
   {den:[4.6,6.3],win:[.055,.102],clear:70,see:1.22,bell:8,hot:50,loss:2},
   {den:[7.1,9.9],win:[.046,.088],clear:74,see:.96,bell:10,hot:60,loss:2.4}
 ];
 // Christmas songs bring snow onto the stage.
 const CAROL=new Set(['silent','noel','joy','come','hark','jingle','angels']);
 const PALS=['rabbit','bear','chick','cat','panda','puppy','fox','elephant','penguin','lion','irum','unicorn','frog','pig','turtle','haebom','horse','haenaem'];

 // ---------------------------------------------------------------- the notes
 const memo=new Map();
 function melody(u,form){
   // What the band plays in this part of the track, in beats from its own start.
   const [at,kind,from,bars]=form,m=u.m,a=from*m,z=(from+bars)*m,out=[];
   if(kind==='break'||kind==='end')return out;
   for(const [b,d,p] of u.list){
     const lead=kind==='verse'&&(from===0?b<0:b>=a-u.pick&&b<a);
     if(!(b>=a&&b<z||lead))continue;
     if(b>=z-u.pick&&z<u.bars*m)continue;
     out.push({b:at+b-a,d,p})
   }
   return out
 }
 function chart(lv){
   if(memo.has(lv))return memo.get(lv);
   const T=track(lv),L=P.land(lv),i=(lv-1)%LAND,F=FLAVOR[L],D=P.dice(lv*97+11),spb=60/T.bpm,U=tune(lv),m=U.m,step=spb/4;
   const u={...U,list:U.n.split(' ').map(s=>s.split(',').map(Number)).map(([b,d,p])=>[b/12,d/12,p])};
   const den=F.den[0]+(F.den[1]-F.den[0])*(i/9),sec=b=>T.at+(m+b)*spb,put=[];   // put: {b, k, big, end, need}
   const least=[.40,.23,.165,.084,.068][L];                     // the smallest gap a hand is asked for
   // Every flavour has its own handwriting: how a run of quick notes is coloured.
   const RUNS=[['dd'],['dd','kk','ddd'],['ddd','ddk','dkd','kkd','kdd'],['ddkk','dkkd','ddkd','dddk','kddk','dkdk'],['dkdk','kddk','dkkd','ddkd','kkdk','dkddkd','ddkkdk','kdkddk']][L];
   const motif=Array.from({length:m*8},()=>D());                // two bars that come back all through the track
   const calls=[];
   T.form.forEach((f,fi)=>{
     const [at,kind,,bars,e]=f,len=bars*m,tail=at+len;
     if(kind==='end'){                                          // the band's own last strokes
       put.push({b:at,k:'d',big:1,must:1});
       if(L)for(let j=0;j<m;j++)put.push({b:at+m+j*.5,k:j%2&&L>1?'k':'d',must:1});else put.push({b:at+m,k:'d',must:1});
       put.push({b:m===4?at+6:at+m+1.5,k:'d',big:1,must:1});return
     }
     if(kind==='break'){                                        // the festival bell
       const end=tail-(u.pick?u.pick+1:1.25);calls.push([at,end]);
       put.push({b:at,k:'b',end,need:Math.max(3,Math.round((end-at)*spb*F.bell)),must:1});return
     }
     const mel=melody(u,f),quiet=kind==='intro',goal=Math.round(len*spb*den*(quiet?.62:e>=3?1.08:1));
     // Long notes at the end of a line become rolls.
     const long=mel.filter(n=>n.d*spb>=(L<2?1.45:1.2)&&n.d>=(m===3?2.5:3)),rolls=new Set();
     long.forEach((n,j)=>{if(L===0?i>=2&&j%2:L<3?j%2===(i&1):j%3===(i%3))rolls.add(n)});
     const last=mel[mel.length-1];if(!quiet&&last&&last.d*spb>1.3&&T.form[fi+1]?.[1]!=='end')rolls.add(last);
     const taken=[];                                            // where nothing else may be
     for(const n of rolls){const end=n.b+n.d-.8;if((end-n.b)*spb<.6){rolls.delete(n);continue}taken.push([n.b-.01,end+.2]);put.push({b:n.b,k:'r',end})}
     const free=b=>!taken.some(([a,z])=>b>=a&&b<=z)&&!calls.some(([a,z])=>b>=a-.01&&b<=z+.3);
     const has=[],near=(b,g)=>has.some(h=>Math.abs(h.b-b)*spb<g-1e-4);
     const beat=b=>{const q=((b-at)%m+m)%m;return q<.01||m-q<.01?4:Math.abs(q-Math.round(q))<.01?(m===4&&Math.round(q)===2?3.2:2.6):Math.abs(q*2-Math.round(q*2))<.01?1.4:.5};
     const own=mel.filter(n=>!rolls.has(n)&&free(n.b)).map(n=>({b:n.b,p:n.p,d:n.d,w:beat(n.b)+Math.min(2,n.d)*.5}));
     if(L<2){
       for(const n of own.slice().sort((a,b)=>b.w-a.w||a.b-b.b)){if(has.length>=goal)break;if(!near(n.b,least))has.push(n)}
       // Long silences get a beat of their own, so the hands never fall asleep.
       if(L)for(let b=at;b<tail-1;b++)if(has.length<goal&&free(b)&&!near(b,spb*1.4))has.push({b,w:1})
     }else{
       for(const n of own)if(!near(n.b,least))has.push(n);
       const spots=[];
       for(let q=0;q<len*4;q++){
         const b=at+q/4;if(!free(b)||b>tail-.2&&u.pick)continue;
         const bar=Math.floor((b-at)/m),back=(b-at)%m,odd=q%4,run=L===2?bar%4===3&&back>=m-1:L===3?bar%4===3&&back>=m-2:bar%4===3||bar%8===5;
         spots.push({b,w:(odd===2?2.1:odd===0?2.6:L===2?.2:.9)+motif[q%(m*8)]*(L===4?2.6:2)+(run?4:0)-(L>2&&bar%4===2&&back>=m-1?2.2:0)})
       }
       for(let round=0;round<2&&has.length<goal;round++)for(const s of spots.sort((a,b)=>b.w-a.w||a.b-b.b)){
         if(has.length>=goal)break;
         if(near(s.b,round||L<3?least:Math.max(least,step*.98)))continue;
         has.push(s)
       }
     }
     has.sort((a,b)=>a.b-b.b);
     // The first beat of every fourth bar is a big one, with a little air around it.
     if(L>1&&!quiet)for(let q=0;q<bars;q+=4){
       const n=has.find(x=>Math.abs(x.b-at-q*m)<.01);if(!n||n.p==null)continue;n.big=1;
       for(let j=has.length-1;j>=0;j--)if(has[j]!==n&&has[j].p==null&&Math.abs(has[j].b-n.b)*spb<[0,0,.32,.24,.15][L])has.splice(j,1)
     }
     // High notes ask for the rim, low ones for the skin; the same pitch keeps its colour.
     const tones=own.map(n=>n.p).sort((a,b)=>a-b),cut=tones[Math.floor(tones.length*(L===0?(i<2?.9:.78-.02*i):L===1?.62:.55))]??99,low=tones[0];
     let run=[];
     const paint=()=>{
       if(run.length>=3){
         let pat='';while(pat.length<run.length)pat+=RUNS[Math.floor(D()*RUNS.length)];
         run.forEach((n,j)=>{n.k=L<4&&n.p!=null&&j===0?(n.p>cut?'k':'d'):pat[j]})
       }else for(const n of run)n.k=n.p!=null?(n.p>cut&&n.p>low?'k':'d'):beat(n.b)>2.5?'d':D()<(L===1?.7:.45)?'k':'d';
       run=[]
     };
     for(const n of has){if(run.length&&(n.b-run[run.length-1].b)>.26)paint();run.push(n)}
     paint();
     for(const n of has)put.push({b:n.b,k:n.k,d:n.d||0,p:n.p,w:n.w,quiet,big:n.big})
   });
   put.sort((a,b)=>a.b-b.b);
   // Nothing too close to a stroke of the band, and nothing inside a bell or a roll.
   const list=[];
   for(const n of put){
     const q=list[list.length-1];
     if(q){const end=q.end??q.b;if((n.b-end)*spb<(q.end!=null?.12:least-.002)){if(n.must&&!q.must)list.pop();else continue}}
     list.push(n)
   }
   const room=[.5,.42,.32,.24,.15][L];
   const notes=list.map((n,j)=>{
     const t=sec(n.b),a=list[j-1],z=list[j+1],alone=(!a||(n.b-(a.end??a.b))*spb>=room)&&(!z||(z.b-n.b)*spb>=room);
     if(n.k==='r'||n.k==='b')return {t,k:n.k,big:0,end:sec(n.end),need:n.need||0};
     return {t,k:n.k,big:n.big||(!n.quiet&&n.d>=2&&alone&&(n.b*7%3<2)?1:0),end:0,need:0}
   });
   const total=notes.filter(n=>n.k==='d'||n.k==='k').length,length=T.at+(m+T.beats)*spb,lines=[];
   for(let b=0;b<=T.beats;b+=m)lines.push(sec(b));
   const c={lv,id:idOf(lv),land:L,name:U.name,by:U.by,band:T.band,bpm:T.bpm,m,at:T.at,spb,notes,lines,total,length,rate:total/(T.beats*spb),
     rolls:notes.filter(n=>n.k==='r'||n.k==='b').length,form:T.form.map(f=>[sec(f[0]),f[1],f[4]]),beat:t=>(t-T.at)/spb-m,flavor:F};
   memo.set(lv,c);return c
 }

 // ---------------------------------------------------------------- the tasks
 const tasks=lv=>{
   const c=chart(lv),L=c.land,i=(lv-1)%LAND,king=P.boss(lv);
   const run=Math.max(10,Math.round(c.total*[.34,.32,.28,.24,.2][L]/5)*5),neat=[60,62,60,56,52][L]+(king?8:0),drops=Math.max(2,Math.round(c.total*[.06,.07,.08,.09,.1][L]));
   const beats=c.notes.reduce((n,q)=>n+(q.k==='b'?q.need:q.k==='r'?Math.max(2,Math.round((q.end-q.t)*[2.4,3.4,4.6,6,7][L])):0),0);
   return {run,neat,drops,beats,third:king?(L<2?'all':'neat'):i%3===1?'drops':i%3===2&&beats>=8?'beats':'neat'}
 };
 const goals=lv=>{
   const q=tasks(lv);
   return [{pic:'heart',t:'마음 가득 채우기'},{pic:'drum',t:'콤보 '+q.run+'번 잇기'},
     q.third==='all'?{pic:'crown',t:'하나도 안 놓치기'}:q.third==='drops'?{pic:'shield',t:'놓치기 '+q.drops+'번까지'}:q.third==='beats'?{pic:'g-box-drum',t:'연타 '+q.beats+'번 치기'}:{pic:'star',t:'최고! '+q.neat+'% 넘기'}]
 };
 const guests=lv=>{const D=P.dice(lv*13+5);return D.mix(PALS).slice(0,6)};
 const sheets=lv=>['pl-dream','pl-pals','pl-crew','pl-guests','pl-newbies','pl-kit',...(P.boss(lv)?['pl-bossa','pl-bossb','gate-big']:[])];

 // ---------------------------------------------------------------- the rules
 // Time is told from outside (the music leads). hit(side,t): side d or k.
 function model(lv){
   const c=chart(lv),F=c.flavor,T=tasks(lv);
   const [good,fair]=F.win;
   const m={chart:c,tasks:T,t:0,next:0,heart:0,clear:F.clear,score:0,combo:0,best:0,good:0,ok:0,miss:0,beats:0,fever:0,fevers:0,done:null,events:[],good_:good,fair_:fair,met:new Set(guests(lv).slice(0,2).map(n=>n+'-cheer'))};
   const notes=m.notes=c.notes.map((n,i)=>({...n,i,st:0,n:0}));          // st: 0 coming, 1 hit, 2 missed
   const share=100/(c.total*.8);
   let head=0,pair=null;
   const say=(k,n,o)=>m.events.push({k,n,...o});
   const worth=()=>(1+Math.min(10,Math.floor(m.combo/10))*.1)*(m.fever>0?1.5:1);
   function land(n,mark,side,off){
     n.st=1;n.at=m.t;const full=mark==='good';m[mark]++;m.combo++;m.best=Math.max(m.best,m.combo);
     m.heart=Math.min(100,m.heart+share*(full?1:.5)*(m.fever>0?1.15:1));
     m.score+=Math.round((full?100:50)*(n.big?2:1)*worth());
     if(m.combo%F.hot===0){m.fever=7;m.fevers++;say('fever')}
     say('hit',n,{mark,side,off});if(n.big)pair={side,t:m.t,n}
   }
   function lose(n,early){
     n.st=2;m.miss++;
     if(m.combo>=10)say('break',n,{was:m.combo});m.combo=0;m.fever=0;
     m.heart=Math.max(0,m.heart-share*F.loss);say('miss',n,{early})
   }
   m.to=t=>{
     const dt=Math.max(0,t-m.t);m.t=t;if(m.fever>0)m.fever=Math.max(0,m.fever-dt);
     while(head<notes.length){
       const n=notes[head];
       if(n.st){head++;continue}
       if(n.end){if(t>n.end+.05){n.st=n.k==='b'&&n.n<n.need?2:1;if(n.k==='b'&&n.st===2)say('bellout',n);head++;continue}break}
       if(t>n.t+fair){lose(n);head++;continue}
       break
     }
     if(!m.done&&t>=Math.min(c.length-.2,notes[notes.length-1].t+1.6)){
       const won=m.heart>=F.clear;m.done={won};if(won)for(const g of guests(lv))m.met.add(g+'-cheer');
       if(won&&P.boss(lv))m.met.add(P.GAMES.hymn.boss[c.land])
     }
   };
   m.hit=(side,t)=>{
     if(m.done)return '';
     if(pair&&pair.side===side&&t-pair.n.at<.075&&t-pair.n.at>=0){const n=pair.n;pair=null;n.both=1;m.score+=100;say('both',n,{side});return 'both'}
     for(let i=head;i<notes.length;i++){
       const n=notes[i];if(n.st)continue;
       if(n.end){
         if(t<n.t-fair*.8)return '';
         if(t>n.end)continue;
         if(n.k==='b'&&side==='k')return '';
         n.n++;m.beats++;m.score+=Math.round(20*worth());m.heart=Math.min(100,m.heart+share*.06);
         if(n.k==='b'&&n.n>=n.need){n.st=1;m.score+=500;m.heart=Math.min(100,m.heart+share*2);say('ring',n,{side});return 'ring'}
         say('beat',n,{side});return 'beat'
       }
       const off=t-n.t,far=Math.abs(off);
       if(off<-(fair+.03))return '';
       if(n.k!==side){                                          // the other colour: only the next one of this colour, close by
         const z=notes.slice(i+1,i+3).find(q=>!q.st&&!q.end&&q.k===side&&Math.abs(t-q.t)<=good);
         if(z&&Math.abs(t-z.t)<far*.7){land(z,'good',side,t-z.t);return 'good'}
         return ''
       }
       if(far<=good){land(n,'good',side,off);return 'good'}
       if(far<=fair){land(n,'ok',side,off);return 'ok'}
       if(off<0&&c.land>1){lose(n,true);return 'miss'}
       return ''
     }
     return ''
   };
   m.neat=()=>Math.round(100*m.good/Math.max(1,c.total));
   m.marks=()=>[1,m.best>=T.run?1:0,(T.third==='all'?m.miss===0:T.third==='drops'?m.miss<=T.drops:T.third==='beats'?m.beats>=T.beats:m.neat()>=T.neat)?1:0];
   return m
 }
 // A drummer for the tests: how far its strokes stray, how often it slips, how fast its hands are.
 function pilot(lv,seed,{stray=.03,slip=.03,fast=9}={}){
   const m=model(lv),D=P.dice(seed*31+lv),g=()=>(D()+D()+D()-1.5)*1.15,acts=[];let last=-9;
   for(const n of m.notes){
     if(n.end){for(let t=n.t+.02;t<n.end;t+=1/Math.min(fast,m.chart.flavor.bell*1.25))acts.push([t,'d'])}
     else if(D()>slip){let t=n.t+g()*stray;if(t-last<1/fast)t=last+1/fast;last=t;acts.push([t,D()<slip*.5?(n.k==='d'?'k':'d'):n.k]);if(n.big&&D()<.6)acts.push([t+.02,n.k])}
   }
   acts.sort((a,b)=>a[0]-b[0]);for(const [t,k] of acts){m.to(Math.max(m.t,t));m.hit(k,t);m.events.length=0}
   m.to(m.chart.length+1);return m
 }

 // ---------------------------------------------------------------- the stage
 // One look for each flavour: sky, floor, light, lamps of the garland.
 const LOOKS=[
   {sky:['#7fd0ff','#fff3d6'],floor:['#ffe0a8','#e9a860'],ray:'255,255,255',ray2:.30,lamp:['#ff8fb4','#ffd84a','#8fdc7a','#8ec6ff'],hill:['#bdeb94','#7fcb62'],lane:'#4a3566',fall:'petal'},
   {sky:['#ffb46b','#fff0c2'],floor:['#ffd49a','#e0894a'],ray:'255,250,200',ray2:.34,lamp:['#ff6f5e','#ffe06a','#7ad0c8','#ff9ed2'],hill:['#ffd98a','#f2ab54'],lane:'#5a3050',fall:'paper'},
   {sky:['#e5405e','#ffb36a'],floor:['#ff9a6a','#c04a4a'],ray:'255,220,150',ray2:.26,lamp:['#ff4a3e','#ffd23c','#ff8a2e','#fff0b0'],hill:['#c23a56','#8c2648'],lane:'#4a1c3c',fall:'paper'},
   {sky:['#2a1a52','#c2443e'],floor:['#8a3a3e','#4a1c36'],ray:'255,150,60',ray2:.24,lamp:['#ff7a22','#ffc52e','#ff4d1f','#ffe9a0'],hill:['#4a2050','#301440'],lane:'#2a1030',fall:'ember'},
   {sky:['#15123c','#5a3fa8'],floor:['#4a4590','#221c54'],ray:'150,170,255',ray2:.22,lamp:['#8ad8ff','#c08cff','#fff08a','#ff8ad8'],hill:['#2e2766','#1c1848'],lane:'#12103a',fall:'bolt'}
 ];
 const RED=['#ff8a6e','#f0452f','#9c1c14'],BLUE=['#8fe0ff','#2f9be8','#155a9c'];
 const sheet=(w,h)=>{const q=document.createElement('canvas');q.width=Math.ceil(w);q.height=Math.ceil(h);return q};
 const KEY='haven-drum-lag',readLag=()=>{try{const n=+localStorage.getItem(KEY);return Number.isFinite(n)?Math.max(-.12,Math.min(.16,n)):0}catch{return 0}};
 const pathOf=lv=>'hymn/'+idOf(lv);

 function create(host){
   const {pen,level:lv,land:L}=host,c0=chart(lv),m=model(lv),F=c0.flavor,look=LOOKS[L],snow=CAROL.has(track(lv).tune),king=host.boss?host.king:'';
   const S=globalThis.Sounds?.track,fx=host.sparks(170),folk=guests(lv);
   let t=0,mark=0,clock=0,seen=0,started=false,ready=0,silent=false,rest=0,over=null,W=0,H=0,G=null,parts={},lag=readLag(),errs=[];
   const TOP=host.top||0;let passed=!TOP;                      // the best score so far
   let hand=[0,0],arm=0,armT=9,drumT=[9,9,9,9],ring=9,ringK='',word=null,flying=[],thump=0,pop=9,flame=0,bolt=0,cards=1,joy=0,lost=0,tapCount=0,shown=0,note=null;
   const calm=host.calm();tasting++;
   // The music is fetched while Dream runs across the screen. No sound at all? Then the drums play alone.
   if(S)Promise.resolve(S.load(pathOf(lv),c0.at)).then(ok=>{silent=!ok;ready=1},()=>{silent=true;ready=1});else{silent=true;ready=1}
   setTimeout(()=>{if(!ready){silent=true;ready=1}},13000);

   // ------------------------------------------------------------- places
   function place(w,h){
     W=w;H=h;const wide=w>h*1.05,top=wide?46:104;
     const lane=Math.max(66,Math.min(104,h*(wide?.19:.108))),ly=wide?h*.545:Math.max(top+lane*.5+h*.27,h*.475),x0=Math.max(lane*.62+(wide?w*.12:6),wide?0:w*.155);
     const r=wide?Math.min(h*.40,w*.2):Math.min(w*.46,(h-ly-lane/2)*.60),cx=w/2,cy=wide?h+r*.10:Math.min(h-r*.80,ly+lane/2+(h-ly-lane/2)*.56);
     G={wide,top,lane,ly,x0,r,cx,cy,dot:lane*[.27,.27,.26,.25,.24][L],big:lane*.40,speed:(w-x0)/F.see*(wide?.72:1),floor:ly-lane/2-(wide?16:30)};
     parts={};paintAll()
   }
   const X=q=>G.x0+(q-t)*G.speed;

   // ------------------------------------------------------------- painted once
   function face(k,R,king){
     const q=sheet((R*2+16)*2,(R*2+16)*2),c=q.getContext('2d');c.scale(2,2);c.translate(R+8,R+8);const col=k==='d'?RED:k==='k'?BLUE:['#ffe27a','#ffb52e','#a8600e'];
     c.fillStyle='rgba(20,8,40,.28)';c.beginPath();c.arc(0,3,R+3,0,TAU);c.fill();
     c.fillStyle='#fffaf0';c.beginPath();c.arc(0,0,R+2,0,TAU);c.fill();c.fillStyle=col[2];c.beginPath();c.arc(0,0,R-1,0,TAU);c.fill();
     const g=c.createRadialGradient(-R*.32,-R*.42,R*.1,0,0,R);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.beginPath();c.arc(0,-R*.04,R*.88,0,TAU);c.fill();
     c.fillStyle='rgba(255,255,255,.62)';c.beginPath();c.ellipse(-R*.34,-R*.52,R*.27,R*.13,-.6,0,TAU);c.fill();
     // a merry little face: red ones laugh, blue ones wink
     c.strokeStyle=c.fillStyle='#4a1c12';c.lineWidth=R*.11;c.lineCap='round';
     const eye=(x,open)=>{c.beginPath();if(open){c.ellipse(x,-R*.06,R*.11,R*.15,0,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x+R*.03,-R*.11,R*.045,0,TAU);c.fill();c.fillStyle='#4a1c12'}else{c.arc(x,-R*.02,R*.14,Math.PI*1.1,Math.PI*1.9);c.stroke()}};
     eye(-R*.32,true);eye(R*.32,k!=='k');
     c.beginPath();c.arc(0,R*.16,R*.24,.12*Math.PI,.88*Math.PI);if(k==='k')c.stroke();else{c.closePath();c.fill();c.fillStyle='#ff9c9c';c.beginPath();c.ellipse(0,R*.34,R*.11,R*.05,0,0,TAU);c.fill()}
     c.fillStyle='rgba(255,170,150,.75)';for(const x of [-.56,.56]){c.beginPath();c.ellipse(x*R,R*.18,R*.13,R*.08,0,0,TAU);c.fill()}
     if(king){c.fillStyle='#ffd84a';c.strokeStyle='#b8730e';c.lineWidth=1.6;c.lineJoin='round';c.beginPath();c.moveTo(-R*.42,-R*.72);c.lineTo(-R*.5,-R*1.16);c.lineTo(-R*.2,-R*.93);c.lineTo(0,-R*1.24);c.lineTo(R*.2,-R*.93);c.lineTo(R*.5,-R*1.16);c.lineTo(R*.42,-R*.72);c.closePath();c.fill();c.stroke()}
     return q
   }
   function paintAll(){
     const D=P.dice(L*31+7),dpr=Math.min(2,devicePixelRatio||1);
     // the stage: sky, hills, curtain and boards
     {
       const h=G.ly,q=sheet(W*dpr,h*dpr),c=q.getContext('2d');c.scale(dpr,dpr);
       let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,look.sky[0]);g.addColorStop(1,look.sky[1]);c.fillStyle=g;c.fillRect(0,0,W,h);
       const cx=W/2,cy=G.floor-h*.22;c.save();c.translate(cx,cy);for(let i=0;i<18;i++){c.fillStyle='rgba('+look.ray+','+(look.ray2*(i%2?.5:1)).toFixed(2)+')';c.beginPath();c.moveTo(0,0);c.arc(0,0,Math.hypot(W,h),i/18*TAU,(i+.5)/18*TAU);c.fill()}c.restore();
       if(L<2)for(let i=0;i<5;i++){const x=D()*W,y=h*(.12+D()*.32),r=15+D()*18;c.fillStyle='rgba(255,255,255,.7)';for(const [a,b,k] of[[-1,.1,.7],[0,-.25,1],[1,.1,.75]]){c.beginPath();c.arc(x+a*r,y+b*r,r*k,0,TAU);c.fill()}}
       else for(let i=0;i<46;i++){c.fillStyle='rgba(255,250,220,'+(.2+D()*.7).toFixed(2)+')';c.beginPath();c.arc(D()*W,D()*h*.6,.7+D()*1.4,0,TAU);c.fill()}
       for(let i=0;i<2;i++){const y=G.floor-(1-i)*h*.09-h*.10;g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,look.hill[0]);g.addColorStop(1,look.hill[1]);c.fillStyle=g;c.globalAlpha=i?1:.75;c.beginPath();c.moveTo(0,h);for(let x=0;x<=W+12;x+=12)c.lineTo(x,y+Math.sin(x/W*(5+i*2)+i*2+L)*h*.035);c.lineTo(W,h);c.fill()}c.globalAlpha=1;
       g=c.createLinearGradient(0,G.floor-h*.11,0,h);g.addColorStop(0,look.floor[0]);g.addColorStop(1,look.floor[1]);c.fillStyle=g;c.beginPath();c.ellipse(cx,h,W*.78,h-G.floor+h*.12,0,Math.PI,TAU);c.fill();
       c.save();c.clip();c.strokeStyle='rgba(90,40,20,.16)';c.lineWidth=2;for(let i=-9;i<=9;i++){c.beginPath();c.moveTo(cx+i*W*.05,G.floor-h*.12);c.lineTo(cx+i*W*.16,h);c.stroke()}c.restore();
       c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=3;c.beginPath();c.ellipse(cx,h,W*.78,h-G.floor+h*.12,0,Math.PI,TAU);c.stroke();
       // red curtains at both sides
       for(const side of [-1,1]){
         const x=side<0?0:W,ww=Math.min(W*.13,64);
         for(let i=0;i<4;i++){const a=x+side*-1*0,x1=x-side*ww*(i/4),x2=x-side*ww*((i+1)/4);g=c.createLinearGradient(x1,0,x2,0);g.addColorStop(0,'#f2546a');g.addColorStop(.5,'#c62c50');g.addColorStop(1,'#8c1a3e');c.fillStyle=g;c.beginPath();c.moveTo(x1,0);c.lineTo(x2,0);c.quadraticCurveTo(x2-side*4,h*.5,x2+side*ww*.12*(i+1)*.5,G.floor-6-i*5);c.lineTo(x1,G.floor-i*5);c.fill()}
       }
       parts.stage=q
     }
     // the lane
     {
       const q=sheet(W*dpr,(G.lane+20)*dpr),c=q.getContext('2d');c.scale(dpr,dpr);
       const g=c.createLinearGradient(0,10,0,G.lane+10);g.addColorStop(0,'#ffffff30');g.addColorStop(.12,'#0000');g.addColorStop(.88,'#0000');g.addColorStop(1,'#0004');
       c.fillStyle='rgba(30,10,40,.25)';c.fillRect(0,14,W,G.lane+4);c.fillStyle='#fff6e2';c.fillRect(0,5,W,G.lane+10);c.fillStyle='#f0a53e';c.fillRect(0,8,W,G.lane+4);c.fillStyle=look.lane;c.fillRect(0,11,W,G.lane-2);c.fillStyle=g;c.fillRect(0,11,W,G.lane-2);
       parts.lane=q
     }
     // the big drum, seen from a little above
     {
       const R=G.r,q=sheet((R*2+40)*dpr,(R*2+40)*dpr),c=q.getContext('2d');c.scale(dpr,dpr);c.translate(R+20,R+20);c.scale(1,.94);
       c.fillStyle='rgba(40,10,30,.28)';c.beginPath();c.ellipse(0,R*.10,R*1.03,R*1.0,0,0,TAU);c.fill();
       let g=c.createLinearGradient(0,-R,0,R);g.addColorStop(0,'#e2503a');g.addColorStop(1,'#8c1e22');c.fillStyle=g;c.beginPath();c.arc(0,R*.05,R,0,TAU);c.fill();
       g=c.createLinearGradient(0,-R,0,R);g.addColorStop(0,'#9be4ff');g.addColorStop(.5,'#46b0f0');g.addColorStop(1,'#2272bc');c.fillStyle=g;c.beginPath();c.arc(0,0,R*.97,0,TAU);c.fill();
       c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=R*.02;c.beginPath();c.arc(0,0,R*.93,Math.PI*1.08,Math.PI*1.92);c.stroke();
       for(let i=0;i<22;i++){const a=i/22*TAU,x=Math.cos(a)*R*.855,y=Math.sin(a)*R*.855,r=R*.038;c.fillStyle='rgba(20,40,90,.35)';c.beginPath();c.arc(x,y+r*.4,r,0,TAU);c.fill();const k=c.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);k.addColorStop(0,'#fff6cc');k.addColorStop(1,'#eea62a');c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
       c.fillStyle='#c98a3a';c.beginPath();c.arc(0,R*.02,R*.745,0,TAU);c.fill();
       g=c.createRadialGradient(0,-R*.2,R*.1,0,0,R*.74);g.addColorStop(0,'#fffdf2');g.addColorStop(.7,'#ffeec6');g.addColorStop(1,'#f6cf8e');c.fillStyle=g;c.beginPath();c.arc(0,0,R*.72,0,TAU);c.fill();
       // three hearts chasing each other in the middle
       c.save();for(let i=0;i<3;i++){c.save();c.rotate(i/3*TAU);c.translate(0,-R*.23);pen.heart(c,0,0,R*.17,['#ff8a8a','#ffc04a','#7cc8f4'][i]);c.restore()}c.restore();
       parts.drum=q
     }
     parts.d=face('d',G.dot);parts.k=face('k',G.dot);parts.D=face('d',G.big,1);parts.K=face('k',G.big,1);parts.r=face('r',G.dot);
     // light that lies over the drum when it is struck: skin and rim, left and right
     parts.hit=[0,1,2,3].map(i=>{
       const R=G.r,q=sheet(R*2+8,R*2+8),c=q.getContext('2d');c.translate(R+4,R+4);c.scale(1,.94);const right=i%2,skin=i<2;
       c.beginPath();c.rect(right?0:-R-4,-R-4,R+4,R*2+8);c.clip();
       const g=c.createRadialGradient(0,0,skin?0:R*.7,0,0,skin?R*.72:R*.97);g.addColorStop(0,skin?'rgba(255,90,50,.15)':'rgba(60,180,255,.2)');g.addColorStop(1,skin?'rgba(255,70,40,.85)':'rgba(120,225,255,.98)');
       c.fillStyle=g;c.beginPath();if(skin)c.arc(0,0,R*.72,0,TAU);else{c.arc(0,0,R*.97,0,TAU);c.arc(0,0,R*.745,0,TAU,true)}c.fill();return q
     })
   }

   // ------------------------------------------------------------- playing
   const now=p=>t+Math.max(-.1,Math.min(.12,(p-mark)/1000));
   function strike(side,right,stamp){
     hand[right]=1;drumT[(side==='d'?0:2)+right]=0;arm=right;armT=0;thump=1;tapCount++;
     host.sound(side==='d'?'don':'ka');host.buzz(side==='d'?9:5);
     if(G&&!calm){const s=right?1:-1,R=G.r,sx=side==='d'?s*R*.3:s*R*.8,sy=side==='d'?-R*.05:-R*.3,col=side==='d'?'#ff8a4a':'#5fb8ff';
       fx.add({kind:'wave',x:G.cx+sx,y:Math.min(H-20,G.cy+sy),r:R*(side==='d'?.62:.4),life:.3,color:col});
       for(let i=0;i<5;i++){const a=-Math.PI/2+(Math.random()-.5)*1.9,v=R*(2.4+Math.random()*2);fx.add({kind:'streak',x:G.cx+sx,y:Math.min(H-20,G.cy+sy),vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:6,life:.26,r:R*.16,color:col})}}
     if(!started||rest>0||m.done||over)return;
     const p=performance.now(),q=now(Math.abs(p-stamp)<1000?stamp:p),res=m.hit(side,q-lag);
     events(right)
   }
   function events(right=arm){
     for(const e of m.events){
       const x=G.x0,y=G.ly;
       if(e.k==='hit'){
         const good=e.mark==='good',big=e.n.big;ring=0;ringK=good?'good':'ok';word={s:good?'최고!':'좋아!',c:good?'#ffe45e':'#fff',e:good?'#c2541a':'#7a7a9c',t:0};pop=0;
         flying.push({k:big?e.n.k.toUpperCase():e.n.k,t:0,x,y});if(flying.length>10)flying.shift();
         if(!calm)fx.burst(x,y,good?(big?16:7):3,{kind:good?'star':'dot',color:e.n.k==='d'?['#ffd84a','#ff8a5a','#fff']:['#ffd84a','#8fe0ff','#fff'],r:big?9:6,speed:big?300:210});
         if(!calm){const col=e.n.k==='d'?'#ff8a3e':'#4fa8ff';fx.impact(x,y,G.lane*(big?.8:good?.5:.3),{color:col,n:big?1.5:good?.8:.4});if(big){host.punch(.03);host.kick(0,5);host.buzz(24);fx.rays(x,y,G.lane*1.9,'#fff0a0',.6)}else if(good)host.kick(0,1.2)}
         if(good)fx.ring(x,y,G.lane*(big?.95:.6),e.n.k==='d'?'#ffb05a':'#8fe0ff',.35);
         if(big){host.sound(e.side==='d'?'donbig':'kabig');host.shake(5);joy=1;if(L===4)bolt=1}
         if(!e.n.end&&e.off!=null&&e.mark==='good'){errs.push(e.off);if(errs.length>=14){const a=errs.slice().sort((p,q)=>p-q),d=a[7];lag=Math.max(-.12,Math.min(.16,lag+d*.35));errs=[]}}
         if(m.combo&&m.combo%50===0){note={s:m.combo+' 콤보!',t:0};host.sound('cheer',Math.min(5,m.combo/50));host.punch(.03);if(!calm){fx.rays(W/2,G.floor-60,W*.5,'#ffe27a',1);for(let i=0;i<20;i++)fx.add({kind:'paper',x:Math.random()*W,y:-10-Math.random()*60,vy:150+Math.random()*120,vx:(Math.random()-.5)*60,life:1.8,r:8,spin:5,color:['#ff7fae','#ffd84a','#7ad07a','#7ab8ff'][i%4]})}}
       }else if(e.k==='both'){fx.ring(x,y,G.lane*1.2,'#fff',.4);fx.say(x+20,y-G.lane*.5,'×2',22,'#ffe45e','#b0541a')}
       else if(e.k==='beat'){if(!calm)fx.impact(x+(Math.random()-.5)*20,y+(Math.random()-.5)*20,G.lane*.42,{color:'#ffb52e',n:.5});host.kick((Math.random()-.5)*3,1.5);ring=0;ringK='good';pop=0;if(!calm)fx.burst(x,y,2,{kind:'star',color:['#ffd84a','#ff9a3e'],r:6,speed:260});if(e.n.k==='r')flying.push({k:'r',t:0,x,y})}
       else if(e.k==='ring'){host.sound('dongdong');host.punch(.05);host.buzz(50);fx.impact(x+G.big,y,G.lane*1.2,{color:'#ffc63e',n:1.8});fx.rays(x+G.big,y,G.lane*2.6,'#fff0a0',1);host.shake(5);host.flash(.35);if(!calm)fx.burst(x+G.big,y,26,{kind:'star',color:['#ffd84a','#fff','#ff9ed2','#8fe0ff'],r:11,speed:420});word={s:'댕!',c:'#ffe45e',e:'#a8600e',t:0};joy=1}
       else if(e.k==='fever'){flame=1;host.sound('ignite');host.punch(.05);host.buzz(40);if(!calm)fx.rays(W/2,G.floor-60,Math.max(W,H)*.4,'#ffc65a',1.4);host.flash(.4);note={s:'신바람!',t:0,hot:1};if(!calm)fx.burst(W/2,G.floor-60,26,{kind:'star',color:['#ff6a2e','#ffc52e','#fff3b4'],r:10,speed:380,up:80})}
       else if(e.k==='miss'){word={s:'앗!',c:'#cfd3ff',e:'#4a4a86',t:0};lost=1}
       else if(e.k==='bellout')word={s:'앗!',c:'#cfd3ff',e:'#4a4a86',t:0}
     }
     m.events.length=0
   }
   // The music leads: the picture follows the clock of the sound card, softly.
   function tick(dt,_,w,h){
     if(w!==W||h!==H||!G)place(w,h);
     clock+=dt;const p=performance.now(),gap=p-(mark||p);
     if(!started){started=true;t=0;m.to(0);if(!silent)S.start(0)}
     else if(gap>400&&!over&&!m.done){if(!silent)S.stop(0);rest=1.9;t=Math.max(0,t-.9)}        // back from a pause: a short breath first
     mark=p;
     if(rest>0){rest-=dt;if(rest<=0){rest=0;if(!silent)S.start(t)}}
     else if(!silent&&S.on()){
       t+=dt;const a=S.time(),d=a-t;if(Math.abs(d)>.07)t=Math.max(t-.05,a);else t+=d*.12
     }else t+=dt;
     if(!rest)m.to(t-lag-.0);events();
     if(!passed&&m.score>TOP){passed=true;note={s:'새 기록!',t:0,hot:1};host.sound('bonus');host.flash(.35);if(!calm)fx.burst(W/2,G.floor-60,30,{kind:'star',color:['#ffe14a','#ff9cc4','#fff'],r:10,speed:340,up:120})}
     fx.tick(dt);for(let i=0;i<4;i++)drumT[i]+=dt;armT+=dt;ring+=dt;pop+=dt;thump=Math.max(0,thump-dt*7);if(word&&(word.t+=dt)>.42)word=null;if(note&&(note.t+=dt)>1.25)note=null;
     flame+=((m.fever>0?1:0)-flame)*Math.min(1,dt*5);bolt=Math.max(0,bolt-dt*2.6);joy=Math.max(0,joy-dt*1.6);lost=Math.max(0,lost-dt*2.2);shown+=(m.heart-shown)*Math.min(1,dt*7);
     for(const f of flying)f.t+=dt*2.3;flying=flying.filter(f=>f.t<1);
     if(flame>.4&&!calm&&Math.random()<dt*22)fx.add({x:(king&&!G.wide?W*.35:W/2)+(Math.random()-.5)*110,y:G.floor-20,vy:-150-Math.random()*90,life:.8,kind:'light',r:18,color:Math.random()<.5?'255,150,50':'255,220,110'});
     if(m.done&&!over){
       const won=m.done.won,all=won&&!m.miss;try{localStorage.setItem(KEY,lag.toFixed(4))}catch{}
       if(won){host.flash(.5);for(let i=0;i<3;i++)fx.burst(W*(.2+.3*i),G.floor-70,16,{kind:'paper',color:['#ff7fae','#ffd84a','#7ad07a','#7ab8ff','#c08cff'],r:9,speed:330,up:160,life:1.6});host.sound('cheer',5)}
       over={won,score:m.score,marks:m.marks(),met:[...m.met],coins:0,wait:won?1600:900,title:all?'하나도 안 놓쳤어요!':won?['참 잘했어요!','신나게 쳤어요!','손이 불났어요!','북이 타올라요!','천둥을 이겼어요!'][L]:'조금만 더!',pic:'dream-dizzy'}
     }
   }
   const side=(x,y)=>{const d=Math.hypot(x-G.cx,(y-G.cy)/.94);return d<G.r*.735?'d':'k'};

   // ------------------------------------------------------------- drawing
   const sprite=(c,q,x,y,k=1)=>{const w=q.width/2*k,h=q.height/2*k;c.drawImage(q,x-w/2,y-h/2,w,h)};
   function people(c){
     const beat=Math.max(0,c0.beat(t)),hop=1-Math.abs((beat%1)*2-1),warm=shown/F.clear,fy=G.floor,s=G.wide?Math.min(96,(fy-26)*.5):Math.min(104,(fy-G.top)*.42),big=s*(G.wide?1.55:1.62),duo=king&&!G.wide,me=duo?W*.35:W/2;
     // more neighbours come as the heart fills up
     const at=[[-.31,.0,1],[.31,.0,1],[-.41,-.10,.86],[.41,-.10,.86],[-.19,-.15,.8],[.19,-.15,.8]],span=G.wide?Math.min(W*.62,760):W;
     const order=[4,5,2,3,0,1],dance=m.fever>0||m.combo>=10||warm>=1;
     for(const i of order){
       const need=[0,0,.34,.5,.72,.95][i];if(warm<need)continue;if(duo&&i<2)continue;
       const [dx,dy,k]=duo?[[-.42,-.12,.8],[.45,-.12,.8],[-.29,-.27,.74],[.19,-.30,.74]][i-2]:at[i],x=W/2+dx*span+(king&&G.wide&&dx>0?big*.85:0),y=fy+dy*s*1.7,n=folk[i],z=s*k,up=dance?Math.max(0,Math.sin((beat+i*.5)*Math.PI))*z*.10:0;
       pen.shade(c,x,y,z*.27,z*.07,.2);
       pen.toy(c,n+(dance||joy>0?'-cheer':'-idle'),dance?beat*4+i*2:clock*4+i,x,y-up,z,{flip:dx>0,rot:dance?Math.sin((beat+i)*Math.PI)*.05:0})
     }
     if(king){
       // The chief folds his arms at first. A warm heart makes even him dance.
       const k=big*(1.05+.1*Math.min(1,warm)),win=warm>=1,x=duo?W*.70:W/2+big*1.2,y=fy-2;pen.shade(c,x,y,k*.3,k*.07,.24);
       if(win)pen.lit(c,()=>pen.light(c,x,y-k*.45,k*.75,'255,220,130',.5));
       pen.toy(c,king,win?beat*pen.frames(king)/2:warm>.5?beat*1.5:clock*3,x,y-(win?hop*k*.08:0),k,{flip:!win,rot:win?Math.sin(beat*Math.PI)*.07:warm>.5?Math.sin(beat*Math.PI)*.025:0})
     }
     // Dream and the little drum: a strike of each wing, hair on fire
     const im=pen.picture('art/drumbeats.webp?v=2'),x=me,y=fy+(G.wide?4:12);
     if(flame>.05)pen.lit(c,()=>pen.light(c,x,y-big*.5,big*(.85+.08*Math.sin(clock*12)),'255,140,40',.55*flame));
     pen.shade(c,x,y,big*.3,big*.075,.24);
     if(im){
       const f=armT<.055?(arm?0:6):armT<.12?(arm?1:7):armT<.2?(arm?2:5):4,w=im.naturalWidth/4,h=im.naturalHeight/3,q=big*1.08,hopY=dance?hop*5:hop*2.5;
       c.save();c.translate(x,y);const j=pen.jelly(armT,.13);c.scale(1+j,1-j);c.drawImage(im,f%4*w,Math.floor(f/4)*h,w,h,-q/2,-q*.965-hopY,q,q);c.restore()
     }
   }
   function garland(c){
     const n=G.wide?15:9,b=Math.floor(Math.max(0,c0.beat(t))*2),y0=G.wide?6:G.top+4,sag=G.wide?22:18,p=i=>[W*(i+.5)/n,y0+Math.sin((i+.5)/n*Math.PI)*sag+Math.abs(Math.sin((i+.5)/n*Math.PI*3))*5];
     c.strokeStyle='rgba(80,40,60,.5)';c.lineWidth=2;c.beginPath();c.moveTo(0,y0);for(let i=0;i<n;i++)c.lineTo(...p(i));c.lineTo(W,y0);c.stroke();
     for(let i=0;i<n;i++){const [x,y]=p(i),on=(i+b)%2===0,col=look.lamp[i%4];c.fillStyle=on?'#fffbe0':col;c.beginPath();c.arc(x,y+8,on?6.5:5.5,0,TAU);c.fill();c.strokeStyle=col;c.lineWidth=2.4;c.stroke()}
   }
   function gauge(c){
     const y=G.floor+(G.wide?1:9),h=G.wide?11:14,x=G.x0+G.lane*.62,w=W-x-(G.wide?W*.14:46),k=Math.max(0,Math.min(1,shown/100)),z=F.clear/100,done=shown>=F.clear;
     pen.round(c,x-3,y-3,w+6,h+6,h);c.fillStyle='#fffaf0';c.fill();pen.round(c,x,y,w,h,h/2);c.fillStyle='#5a3a5c';c.fill();
     c.save();pen.round(c,x,y,w,h,h/2);c.clip();c.fillStyle='#ffffff1f';c.fillRect(x+w*z,y,w*(1-z),h);
     if(k>0){const g=c.createLinearGradient(x,0,x+w,0);if(done){const q=(clock*.6)%1;for(let i=0;i<=6;i++)g.addColorStop(i/6,'hsl('+(((i/6-q)*360+720)%360)+',95%,64%)')}else{g.addColorStop(0,'#ff9a5a');g.addColorStop(z,'#ff5a7a');g.addColorStop(1,'#ff5a7a')}c.fillStyle=g;c.fillRect(x,y,w*k,h);c.fillStyle='rgba(255,255,255,.45)';c.fillRect(x,y+2,w*k,h*.24)}
     c.restore();c.fillStyle='#fffaf0';c.fillRect(x+w*z-1.5,y,3,h);
     const beat=done?1+.16*(1-Math.max(0,c0.beat(t))%1):.92,hx=x+w+(G.wide?20:22),r=(G.wide?14:17)*beat;
     if(done)pen.lit(c,()=>pen.light(c,hx,y+h/2,r*2.6,'255,120,150',.8));
     pen.heart(c,hx,y+h/2-1,r+3,'#fff');pen.heart(c,hx,y+h/2-1,r,done?'#ff4a72':'#d9a4b4');G.hx=hx;G.hy=y+h/2
   }
   function lane(c){
     const y=G.ly,l=G.lane;c.drawImage(parts.lane,0,y-l/2-10,W,l+20);
     if(flame>.03){const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(255,120,30,'+(.55*flame)+')');g.addColorStop(1,'rgba(255,60,90,0)');c.fillStyle=g;c.fillRect(0,y-l/2+1,W,l-2)}
     if(lost>0){c.fillStyle='rgba(110,120,220,'+(.35*lost)+')';c.fillRect(0,y-l/2+1,G.x0*2.2,l-2)}
     for(const q of c0.lines){const x=X(q);if(x<G.x0-30||x>W+4)continue;c.fillStyle='rgba(255,255,255,.34)';c.fillRect(x-1,y-l/2+3,2,l-6)}
     // the ring
     const hit=Math.max(0,1-ring/.16),R=G.dot+7;
     if(hit>0)pen.lit(c,()=>pen.light(c,G.x0,y,R*(1.8+hit),ringK==='good'?'255,210,90':'170,190,255',hit*.9));
     c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=3;c.beginPath();c.arc(G.x0,y,G.big+6,0,TAU);c.stroke();
     c.fillStyle='rgba(255,255,255,.12)';c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(G.x0,y,R+hit*3,0,TAU);c.fill();c.stroke();
     // the notes, the farthest first
     const ns=m.notes;let a=m.i0||0;while(a<ns.length&&(ns[a].st===1||Math.max(ns[a].t,ns[a].end)<t-.6))a++;m.i0=a;let z=a;while(z<ns.length&&X(ns[z].t)<W+60)z++;
     const bob=1+.07*(1-Math.max(0,c0.beat(t))%1);
     for(let i=z-1;i>=a;i--){
       const n=ns[i];if(n.st===1)continue;let x=X(n.t);
       if(n.k==='r'){
         const e=X(n.end);if(e<-40)continue;x=Math.max(x,-60);const r=G.dot*.86;
         pen.round(c,x-2,y-r-2,Math.max(r*2,e-x)+r+4,r*2+4,r+2);c.fillStyle='#fffaf0';c.fill();pen.round(c,x,y-r,Math.max(r*2,e-x)+r,r*2,r);c.fillStyle='#ffc23c';c.fill();c.fillStyle='rgba(255,255,255,.4)';c.fillRect(x+r,y-r*.72,Math.max(0,e-x-r),r*.3);
         c.fillStyle='rgba(200,110,10,.45)';for(let q=x+r*2.1;q<e;q+=r*1.5){c.beginPath();c.arc(q,y+r*.1,r*.2,0,TAU);c.fill()}
         sprite(c,parts.r,x,y,n.n?bob*1.06:1);continue
       }
       if(n.k==='b'){
         const live=t>=n.t-.02;if(live&&t>n.end){if(n.st)continue}
         if(live)x=G.x0;const left=n.need-n.n,k=1+.5*n.n/n.need,sw=n.n?Math.sin(clock*38)*.16:Math.sin(clock*5)*.08;bell(c,x+(live?G.dot*.2:0),y-(live?G.lane*.12:0),G.big*(live?1.15*k:.95),sw);
         if(live)pen.text(c,String(left),x,y+G.lane*.02,G.lane*.42,'#fff','#a8430e',.24);continue
       }
       const fade=n.st===2?.4:1;if(fade<1)c.globalAlpha=fade;sprite(c,parts[n.big?n.k.toUpperCase():n.k],x,y,x<W*.98?bob:1);if(fade<1)c.globalAlpha=1
     }
     for(const f of flying){const k=f.t,x=f.x+(G.hx-f.x)*k,y2=f.y+(G.hy-f.y)*k-Math.sin(k*Math.PI)*G.lane*1.1;c.globalAlpha=k>.8?(1-k)*5:1;sprite(c,parts[f.k],x,y2,1-k*.45);c.globalAlpha=1}
     if(word){const k=word.t/.42,s=G.lane*.37*(1+pen.jelly(word.t,-.45));c.globalAlpha=k>.6?(1-k)/.4:1;pen.text(c,word.s,Math.max(G.x0,s*1.1),y-l*.5-4-k*8,s,word.c,word.e,.28);c.globalAlpha=1}
   }
   function bell(c,x,y,r,sw){
     c.save();c.translate(x,y-r*.9);c.rotate(sw);c.translate(0,r*.9);
     c.fillStyle='#7a4a0e';c.beginPath();c.arc(0,r*.78,r*.2,0,TAU);c.fill();
     const g=c.createLinearGradient(-r,0,r,0);g.addColorStop(0,'#d98a16');g.addColorStop(.35,'#fff0a0');g.addColorStop(.6,'#ffc52e');g.addColorStop(1,'#c4760e');
     c.fillStyle='#fffaf0';c.strokeStyle='#fffaf0';c.lineWidth=5;c.lineJoin='round';
     c.beginPath();c.moveTo(-r*.92,r*.66);c.quadraticCurveTo(-r*.6,r*.4,-r*.58,-r*.2);c.quadraticCurveTo(-r*.5,-r*.86,0,-r*.9);c.quadraticCurveTo(r*.5,-r*.86,r*.58,-r*.2);c.quadraticCurveTo(r*.6,r*.4,r*.92,r*.66);c.closePath();c.stroke();c.fillStyle=g;c.fill();
     c.fillStyle='#ff6f8f';c.fillRect(-r*.66,r*.18,r*1.32,r*.14);c.fillStyle='#e24a6e';c.beginPath();c.ellipse(0,-r*.95,r*.2,r*.13,0,0,TAU);c.fill();c.restore()
   }
   function drum(c){
     const R=G.r,j=pen.jelly(armT,.032),x=G.cx,y=G.cy;
     // rings of sound spreading over the floor
     const b=Math.max(0,c0.beat(t))%1;c.strokeStyle='rgba(255,255,255,'+(.55*(1-b))+')';c.lineWidth=5;c.beginPath();c.ellipse(x,y,R*(1.02+b*.22),R*(.96+b*.2),0,0,TAU);c.stroke();
     if(flame>.05)pen.lit(c,()=>pen.light(c,x,y,R*1.55,'255,130,50',.5*flame));
     c.save();c.translate(x,y);c.scale(1+j,1-j);const w=R*2+40;if(armT<.7||flame>.05)c.drawImage(parts.drum,-w/2,-w/2,w,w);
     for(let i=0;i<4;i++){const a=1-drumT[i]/.17;if(a>0){c.globalAlpha=a;c.drawImage(parts.hit[i],-R-4,-R-4)}}c.globalAlpha=1;c.restore();
     // two small words tell which is which until the hands know it
     const hint=Math.max(.0,1-Math.max(0,tapCount-24)/20);
     if(hint>0||L===0&&lv<4){c.globalAlpha=lv<4?.92:hint*.9;pen.text(c,'둥',x,y+R*.46,R*.2,'#fff','#d23c28',.26);for(const s of [-1,1])pen.text(c,'딱',x+s*R*.855,y+(G.wide?-R*.32:R*.0),R*.155,'#fff','#1c64ac',.26);c.globalAlpha=1}
     if(m.combo>=5){const s=(G.wide?.34:.36)*R*(1+Math.abs(pen.jelly(pop,.3))),hot=m.fever>0||m.combo>=100;pen.text(c,String(m.combo),x,y-R*(G.wide?.40:.06),s,hot?'#fff3b0':'#fff',hot?'#e0451a':'#b0541a',.2);pen.text(c,'콤보',x,y-R*(G.wide?.40:.06)+s*.72,R*.115,'#8a4a1c',null)}
   }
   function draw(c,w,h){
     if(!G)place(w,h);
     // Stage, floor and the drum at rest stand still: painted once.
     c.drawImage(host.layer('stage',parts,c=>{c.drawImage(parts.stage,0,0,W,G.ly);const top=G.ly+G.lane/2+8,g=c.createLinearGradient(0,top,0,H),q=G.r*2+40;g.addColorStop(0,'#ffe9bf');g.addColorStop(1,'#f3b878');c.fillStyle=g;c.fillRect(0,top-8,W,H-top+8);c.drawImage(parts.drum,G.cx-q/2,G.cy-q/2,q,q)}),0,0,W,H);
     if(L===4&&!calm){const q=Math.max(bolt,Math.sin(clock*.9)>.995?.5:0);if(q>0){c.fillStyle='rgba(190,210,255,'+(.4*q)+')';c.fillRect(0,0,W,G.ly);c.strokeStyle='rgba(255,255,230,'+q+')';c.lineWidth=4;c.beginPath();let x=W*(.2+.6*((m.good*.37)%1)),y=0;c.moveTo(x,y);while(y<G.floor-60){x+=(((y*7+m.good*13)%29)-14)*1.7;y+=26;c.lineTo(x,y)}c.stroke()}}
     if(!calm)fall(c);
     garland(c);people(c);
     if(flame>.3)for(const s of [-1,1])pen.fire(c,W/2+s*Math.min(W*.40,330),G.floor-2,17*flame,clock+s,1);
     drum(c);gauge(c);lane(c);
     // how much of the song is left, along the lower edge of the lane
     const k=Math.max(0,Math.min(1,t/c0.length));c.fillStyle='#ffffff55';c.fillRect(0,G.ly+G.lane/2+1,W,3);c.fillStyle='#ffe45e';c.fillRect(0,G.ly+G.lane/2+1,W*k,3);
     fx.draw(c);
     if(note){const q=note.t/1.25,s=Math.min(W*.13,58)*Math.max(.3,pen.pop(Math.min(1,q*2.4)));c.globalAlpha=q>.75?(1-q)*4:1;pen.text(c,note.s,W/2,G.top+(G.floor-G.top)*.24,s,note.hot?'#fff3b0':'#fff',note.hot?'#e0451a':'#d0509a',.22);c.globalAlpha=1}
     // the name of the hymn, while the sticks count in
     const show=c0.at+c0.m*c0.spb+1.1;
     if(t<show&&!rest){const a=Math.min(1,t*4,(show-t)*2.5);c.globalAlpha=Math.max(0,a);const s=Math.min(25,W/(c0.name.length+4)),y=G.top+(G.floor-G.top)*.15,ww=s*(c0.name.length*.92+2.2);pen.round(c,W/2-ww/2,y-s*.95,ww,s*1.9,s);c.fillStyle='#fffaf0';c.fill();c.strokeStyle='#ff9a5a';c.lineWidth=3;c.stroke();pen.text(c,c0.name,W/2,y+1,s,'#7a3b12',null);
       const n=Math.floor((t-c0.at)/c0.spb)+1;if(n>=1&&n<=c0.m){const q=((t-c0.at)/c0.spb)%1;pen.text(c,String(c0.m-n+1),W-G.lane,G.ly,G.lane*.62*(1.25-q*.3),'#fff','#e0559a',.2)}c.globalAlpha=1}
     if(rest>0)pen.text(c,String(Math.ceil(rest/.63)),W/2,G.ly,G.lane*.9,'#fff','#e0559a',.2)
   }
   function fall(c){
     if(snow){c.fillStyle='#fff';for(let i=0;i<34;i++){const a=(i*.618)%1,k=(clock*(.05+.05*((i*.27)%1))+(i*.377)%1)%1,r=1.6+3*((i*.71)%1);c.globalAlpha=.55+.4*((i*.43)%1);c.beginPath();c.arc(((a+Math.sin(clock*.6+i)*.03+1)%1)*W,k*G.ly,r,0,TAU);c.fill()}c.globalAlpha=1;return}
     const f=look.fall;if(f==='bolt')return;
     for(let i=0;i<14;i++){const a=(i*.618)%1,k=((clock*(.05+.04*((i*.27)%1))+(i*.377)%1)%1),up=f==='ember',y=(up?1-k:k)*G.floor,x=((a+Math.sin(clock*.5+i)*.04)%1)*W,r=2.5+3*((i*.71)%1);
       if(up)pen.lit(c,()=>pen.light(c,x,y,r*3.2,'255,140,50',.6));
       else{c.save();c.translate(x,y);c.rotate(clock+i);if(f==='paper')c.scale(1,Math.cos(clock*2+i));c.fillStyle=look.lamp[i%4];c.beginPath();if(f==='paper')c.rect(-r,-r*.6,r*2,r*1.2);else c.ellipse(0,0,r*1.5,r*.8,0,0,TAU);c.fill();c.restore()}}
   }
   return {multi:true,model:m,chart:c0,tick,draw,strike,jump(q){t=q;if(!silent)S.start(q)},get time(){return t},get lag(){return lag},ready:()=>ready,
     down(x,y,w,h,id,stamp){if(G)strike(side(x,y),x>G.cx?1:0,stamp??performance.now())},
     key(k,again,stamp){const q={f:['d',0],j:['d',1],d:['k',0],k:['k',1],' ':['d',1],arrowleft:['d',0],arrowright:['d',1],arrowup:['k',0],arrowdown:['k',1]}[k];if(!q)return false;if(!again&&G)strike(q[0],q[1],stamp??performance.now());return true},
     stop(){S?.stop(.15)},pause(){if(!silent)S.stop(0)},
     hud(){return '<span class="plClock plBest'+(passed&&TOP?' new':'')+'"><i style="width:'+(TOP?Math.min(100,Math.round(100*m.score/TOP)):100)+'%"></i><b>'+m.score.toLocaleString('ko')+'</b></span>'+(TOP?'<span>'+pen.chip('crown',1.5)+'<b>'+Math.max(TOP,m.score).toLocaleString('ko')+'</b></span>':'')},
     get over(){return over}}
 }
 // A taste of the song while its card is open: the refrain, softly.
 let tasting=0;
 function taste(lv){
   const S=globalThis.Sounds?.track,my=++tasting;if(!S)return;if(!lv){S.stop(.25);return}
   const c=chart(lv),f=c.form.filter(q=>q[1]==='verse'),from=(f[f.length-1]||f[0])[0];
   Promise.resolve(S.load(pathOf(lv),c.at)).then(ok=>{if(ok&&my===tasting)S.start(from-.02,{soft:true,fade:.4,length:14})})
 }
 return Object.freeze({title:lv=>tune(lv).name,FLAVOR,PALS,idOf,chart,tasks,goals,sheets,guests,model,pilot,create,taste})
})();
