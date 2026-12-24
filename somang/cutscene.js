// The little plays that open and close every episode and every town: friends
// walk onto a small stage, talk, laugh and hand things over. A tap goes on, one
// button leaves. The words are in scenes.js; letters from neighbours far away
// (campaign.js) dress their own stage. Shapes come from play-field.js, light
// from play-light.js; without a graphics card the friends are plain pictures.
globalThis.Cutscene=(()=>{
 'use strict';
 const FILE='art/story3d.bin?v=fluff1',TAU=Math.PI*2,hyp=Math.hypot;
 const rgb=h=>{const s=h.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)},lin=h=>rgb(h).map(v=>v**2.2),mul=(a,k)=>a.map(v=>v*k),dir=(x,y,z)=>{const l=hyp(x,y,z);return [x/l,y/l,z/l]};
 // name: [model, size, colour of the name, picture]
 const CAST={드림:['dream',.68,'#a8542f','hero'],몽실:['lamb',.70,'#c08a1a','guide0'],나루:['otter',.70,'#2f5ab0','guide1'],토리:['squirrel',.70,'#c8482a','guide2'],루미:['owlet',.72,'#5a55c0','guide3'],
  토실:['rabbit',.68,'#d84a68','buddy0'],포근:['bear',.72,'#96602f','buddy1'],삐약:['chick',.62,'#d08a00','buddy2'],냥냥:['cat',.70,'#c8761a','buddy3'],뚠뚠:['panda',.74,'#4a8a4a','buddy4'],보리:['puppy',.70,'#3f66c0','buddy5'],별님:['fox',.70,'#d8622a','buddy6'],말랑:['koala',.70,'#5f78b0','buddy7'],
  구름:['cloudling',.80,'#5a9ad0'],별:['starling',.84,'#d89a00'],게:['crab',.62,'#d8483a']};
 const CALL={구름:'아기 구름',별:'작은 별',게:'꼬마 게'};
 // where a thing stands: b at the back, s to a side, f in front, h in the hand; [place, size, lift]
 const PROP={wellq:['b',.92],cotr:['b',1],cotb:['b',1],coty:['b',1],cotg:['b',1],cotp:['b',1],shopq:['b',.95],pavi:['b',.98],millq:['b',.92],beaconq:['b',.95],appletree:['b',.95],mushhut:['b',.95],doorstone:['b',.98],hammockq:['b',.92],lineq:['b',.95],tableq:['b',1],potbig:['b',.95],boatq:['b',.85],pierq:['s',.62],rockq:['s',.85],
  lampq:['s',.85],signq:['s',.9],mailq:['s',.95],scopeq:['s',.85],drumq:['s',.8],umbq:['s',.95],sackq:['s',1],fenceq:['s',.8],wheatq:['s',1.1],flora:['s',1],florb:['s',1],florc:['s',1],
  letterq:['h',.72],bucketq:['f',.85],breadq:['f',.95],jamq:['f',.95],basketq:['f',.85],bottleq:['f',.85],pebbleq:['f',.95],cushq:['f',.9],shelllamp:['f',.95],pearlq:['f',.95],chairw:['f',.85],chairb:['f',.85]};
 const SPOT={b:[[0,1.75],[-1.30,1.45],[1.35,1.55]],s:[[1.62,.62],[-1.66,.55],[1.5,-.35]],f:[[.02,-.42],[-1.18,-.92],[1.22,-.88]],h:[[0,.15]]};
 // Dry well, stony way, sea cave, rainy ridge, evening alley, baking hill, pier at night.
 const SET=[
  {isle:'isles',kind:1,low:-1.25,hi:'#b8dc78',lo:'#7ab04e',sky:'#ffe9c4',top:'#6ec0f0',clouds:.95,sun:dir(-.50,.70,-.46),sunCol:mul(lin('#ffe8bc'),1.65),skyCol:mul(lin('#a8d4f4'),.62),lowCol:mul(lin('#e0b48a'),.55),orb:[.30,.24,.12],disc:[.2,.16,.030,.55],around:['bloom','tree','tuft','stones'],grade:{sat:1.12,shade:[.006,.004,.012],sun:[.022,.014,0]}},
  {isle:'isleg',kind:1,low:-1.25,hi:'#9ed470',lo:'#5f9e48',sky:'#dff2ec',top:'#58b0e8',clouds:1,sun:dir(-.46,.74,-.44),sunCol:mul(lin('#fff0cc'),1.6),skyCol:mul(lin('#a8d8f4'),.62),lowCol:mul(lin('#a8b890'),.5),orb:[.22,.20,.12],disc:[.8,.15,.030,.5],around:['pine','rockq','flora','stones'],grade:{sat:1.12,shade:[.002,.006,.014],sun:[.02,.014,0]}},
  {isle:'isles',kind:7,low:-.62,hi:'#46cfd0',lo:'#0c5f9a',sky:'#d4f2f4',top:'#3aa0e0',clouds:.9,sun:dir(-.42,.76,-.46),sunCol:mul(lin('#fff0c8'),1.62),skyCol:mul(lin('#94d8f4'),.62),lowCol:mul(lin('#9ac8b8'),.55),orb:[.26,.22,.12],disc:[.22,.14,.030,.6],around:['palm','rockq','florc','palm'],grade:{sat:1.14,shade:[0,.010,.018],sun:[.02,.013,0]}},
  {isle:'isleg',kind:6,low:-2.4,hi:'#f4fbff',lo:'#a8c8dc',sky:'#e4eef4',top:'#8ab0cc',clouds:1.1,rain:1,sun:dir(-.40,.80,-.42),sunCol:mul(lin('#eef4ff'),1.28),skyCol:mul(lin('#b8d4ec'),.74),lowCol:mul(lin('#9ab8a8'),.55),orb:[.10,.10,.10],disc:[.7,.12,.030,.4],around:['mushroom','florb','tuft','birch'],grade:{sat:1.14,shade:[0,.006,.018],sun:[.012,.012,.006]}},
  {isle:'islec',kind:6,low:-2.6,hi:'#ffc8a0',lo:'#a878a8',sky:'#ffcfa0',top:'#7a6ac0',clouds:.85,dusk:1,sun:dir(-.66,.50,-.42),sunCol:mul(lin('#ffbe82'),1.75),skyCol:mul(lin('#b0a4e4'),.60),lowCol:mul(lin('#d8946a'),.55),orb:[.42,.20,.06],disc:[.22,.34,.050,.8],around:['fenceq','tree','florb','lampq'],grade:{sat:1.12,shade:[.014,0,.03],sun:[.03,.010,-.006]}},
  {isle:'islef',kind:1,low:-1.25,hi:'#f2d070',lo:'#c89a3a',sky:'#fff0cc',top:'#78c0ec',clouds:1,sun:dir(-.52,.68,-.44),sunCol:mul(lin('#ffe6b0'),1.68),skyCol:mul(lin('#b0d4f0'),.60),lowCol:mul(lin('#e0b070'),.55),orb:[.30,.22,.08],disc:[.78,.17,.032,.6],around:['wheatq','tree','wheatq','bloom'],grade:{sat:1.12,shade:[.008,.003,.012],sun:[.024,.014,0]}},
  {isle:'isleg',kind:7,low:-.62,hi:'#3a6ac0',lo:'#0c1f5a',sky:'#6a7ad0',top:'#141a4e',clouds:.32,stars:1,night:1,sun:dir(-.42,.76,-.46),sunCol:mul(lin('#c4d2ff'),1.35),skyCol:mul(lin('#8a98ff'),.72),lowCol:mul(lin('#5a60b8'),.62),orb:[.72,.70,.52],disc:[.76,.15,.040,.35],around:['rockq','starry','florc','lampq'],grade:{sat:1.16,shade:[.004,.002,.032],sun:[.014,.010,.016]}}
 ];
 const WORDS=[['우물','wellq'],['두레박','bucketq'],['빵','breadq'],['반죽','breadq'],['사과','basketq'],['잼','jamq'],['과수원','appletree'],['나무','appletree'],['우체','mailq'],['편지함','mailq'],['배','boatq',/(?:^|[ ,.“])배[가를는에 로]/],['돛','boatq'],['우산','umbq'],['등불','shelllamp'],['등잔','shelllamp'],['불빛','lampq'],['북소리','drumq'],['연주','drumq'],['노래','drumq'],['악보','drumq'],['별','scopeq'],['의자','chairw'],['해먹','hammockq'],['지붕','cotb'],['문','cotr',/(?:^|[ ,.“쪽])문[이을은에 ]/],['집','coty',/집/],['식탁','tableq'],['접시','tableq'],['솥','potbig'],['국','potbig',/국[이을 ]/],['풍차','millq'],['밀','wheatq',/밀[이을알밭 ]/],['꽃','florb'],['돌','pebbleq',/돌[이을에 ]/],['바위','rockq'],['조개','pearlq'],['진주','pearlq'],['표지','signq'],['팻말','signq'],['간판','signq'],['버섯','mushhut'],['주스','bottleq'],['포도','bottleq'],['자루','sackq'],['보따리','sackq'],['천','lineq',/(?:^|[ ])천[이을에 ]/],['역','signq',/역[에장]/]];
 const HELP=['내가 도와줄게! 같이 가 보자.','걱정 마. 내 북소리만 따라와!','좋아, 하나씩 해 보자!','무슨 일인지 같이 알아보자!','여기까지 편지해 줘서 고마워!','둘이 하면 금방일 거야!'],
  GLAD=['다행이다! 또 편지해 줘.','네 옆에 있을 수 있어서 좋았어!','우리, 꽤 잘 어울리는 짝이었지?','다음엔 우리 마을에도 놀러 와!','이 이야기, 친구들한테도 들려줄게.','헤어져도 편지로 만나자!'];
 const seat=n=>n===1?[[0,.1]]:n===2?[[-.68,0],[.68,0]]:n===3?[[-1.02,-.04],[.04,.42],[1.04,-.02]]:n===4?[[-1.24,-.08],[-.42,.46],[.46,.40],[1.26,-.06]]:[[-1.36,-.10],[-.72,.62],[.02,.10],[.76,.62],[1.38,-.08]];

 const SAID=/^(\p{L}+)([!^~.?,*])/u;
 // ------------------------------------------------------------ which play
 const said=(s,b)=>s.replace(/\{([^{}~]*)~([^{}~]*)\}/g,(_,x,y)=>b===1?y:x);
 function dress(text,b=0){
   const l=[];let big=0;for(const [w,p,how] of WORDS){if(l.length>2||l.includes(p)||!(how?how.test(text):text.includes(w)))continue;if(PROP[p][0]==='b'&&big++)continue;l.push(p)}
   return l
 }
 // The plays that belong to letter n: `when` is 'start' or 'end'.
 function plays(n,when,b=0){
   const w=Seven.where(n),far=w.index>=216,town=far?w.index%7:w.town,T=TownScenes[town],i=w.index,list=[];
   if(when==='start'&&!far&&n===Seven.bounds[town])list.push({town,kind:'town',props:T.open[0].split(' '),lines:T.open[1],title:[(town+1)+'장',Seven.names[town]]});
   if(!far&&w.main){
     const e=T.eps[w.task],props=e[0].split(' ').filter(Boolean),title=[(town+1)+'장 · '+w.chapterName,w.episodeName];
     if(when==='start'){const told=w.task?T.told[w.task-1]:'';list.push({town,props,lines:told?['-지난 이야기\n'+told,...e[1]]:e[1],title})}
     else list.push({town,props,lines:e[2].map(s=>said(s,b)),last:next(n)});
     return list
   }
   const a=Seven.letter(i,0,b),z=Seven.letter(i,4,b),who=l=>CAST[l.name]?l.name:'몽실';
   if(when==='start'){const text=a.request+' '+(a.reply||'');list.push({town,props:dress(text),title:['이웃 편지',a.island],lines:['[+letterq]-‘'+a.island+'’에서 편지가 날아왔어요.',who(a)+'!'+a.request,...(a.reply?[(CAST[a.replyName]?a.replyName:who(a))+'.'+a.reply]:[]),'드림^'+HELP[i%HELP.length]]})}
   else{const text=z.request+' '+(z.reply||'');list.push({town,props:dress(text),lines:[who(z)+'~'+z.request,...(z.reply?[(CAST[z.replyName]?z.replyName:who(z))+'^'+z.reply]:[]),'드림^'+GLAD[(i*5+2)%GLAD.length]],last:next(n)})}
   return list
 }
 function next(n){const k=(Math.floor(n/5)+1)*5;if(k>=1080)return '';const w=Seven.where(k);return w.town===Seven.where(n).town?w.episodeName:''}
 const farewell=town=>[{town,kind:'close',props:['pavi','tableq'],gifts:town+1,lines:TownScenes[town].close,title:[(town+1)+'장 · '+Seven.names[town],'함께 차린 식탁']}];
 // Which plays has this village seen? Three small numbers say it all.
 function book(S){const c=S.cut;if(c&&[c.s,c.e,c.t].every(Number.isSafeInteger))return c;const k=Math.floor((S.post?.cleared||0)/5);let t=0;while(t<7&&S.seven?.done?.[t]===8)t++;return S.cut={s:k-1,e:k-1,t:t-1}}
 function due(S,n,when){
   const c=book(S),i=Math.floor(n/5);if(when==='start'){if(i<=c.s)return null;const l=plays(n-n%5,'start');c.s=i;return l}
   if(n%5!==4||i<=c.e)return null;c.e=i;return plays(n,'end',S.post.recent?.at?.(-1)?.chapter===i?S.post.recent.at(-1).branch:S.post.archive?.[i]?.branch??S.post.branch)
 }
 function feast(S,town){const c=book(S);if(town<=c.t)return null;c.t=town;return farewell(town)}

 // ------------------------------------------------------------ the stage
 let root=null,el={},L=null,noLight=false,free=0,on=null;
 function build(){
   root=document.createElement('section');root.id='cut';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','이야기 장면');
   root.innerHTML='<canvas class="view"></canvas><canvas class="glass"></canvas><canvas class="words"></canvas><i class="bar"></i><i class="bar low"></i><div class="cutTitle" hidden><small></small><b></b></div><div class="cutSay" aria-live="polite" hidden><b></b><p></p><i class="tail"></i><i class="more"></i></div><button type="button" class="cutSkip">건너뛰기</button><i class="veil"></i>';
   document.body.append(root);for(const k of['view','glass','words','cutTitle','cutSay','cutSkip','veil'])el[k]=root.querySelector('.'+k);
   root.addEventListener('pointerdown',e=>{if(!e.target.closest('.cutSkip')){e.preventDefault();on?.tap()}});
   el.cutSkip.onclick=()=>on?.leave();
   addEventListener('keydown',e=>{if(!on)return;if(['Enter',' ','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)on.tap()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();on.leave()}},true)
 }
 const chance=(i,k=0)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};

 function play(list,{sound=()=>{},calm=()=>false,done=()=>{}}={}){
   if(on||!list?.length){done();return false}
   if(!root)build();clearTimeout(free);
   if(!L&&!noLight&&globalThis.PlayLight&&globalThis.PlayField){L=PlayLight.create(el.view,el.glass,el.words);noLight=!L}
   const lit=()=>!!L?.ok&&!noLight,F=lit()?PlayField.of(L,[FILE]):null,plain=el.view.getContext('2d'),pics={};
   root.hidden=false;root.classList.add('in');document.body.classList.add('cutOn');const before=document.activeElement;
   let raf=0,last=0,t=0,part=-1,P,set,line=-1,actors=[],things=[],text='',shown=0,said_=0,cardT=0,card='',closing=0,ready=false,wait=0,look={x:0,z:1},want={x:0,z:1},air=null,talker=null,slow=0,fine=0,over=false,crowd=0;
   const K=globalThis.PlayLight?.KIND;
   const has=n=>actors.find(a=>a.n===n);
   function place(){const l=actors.filter(a=>!a.gone),s=seat(l.length);const o=[...l].sort((a,b)=>a.side-b.side||a.no-b.no);o.forEach((a,i)=>{a.tx=s[Math.min(i,s.length-1)][0];a.tz=s[Math.min(i,s.length-1)][1]})}
   function enter(n,at=false){
     if(!CAST[n]||has(n)&&!has(n).gone)return has(n);const old=has(n);if(old){old.gone=0;place();return old}
     const no=actors.length,side=n==='드림'?-.2:[1,-1,.4,-.6,.2,.8][no%6],a={n,no,side,x:side<0?-3.0:3.0,z:.2+no*.05,y:0,yaw:0,t:no*1.7,mood:'.',mt:9,gone:0,model:CAST[n][0],s:CAST[n][1],fly:n==='구름'||n==='별'};
     actors.push(a);place();if(at){a.x=a.tx;a.z=a.tz}return a
   }
   function put(p,at=false){
     const q=PROP[p];if(!q||things.some(o=>o.p===p&&!o.gone))return;const used=things.filter(o=>!o.gone&&PROP[o.p][0]===q[0]).length,s=SPOT[q[0]][used];if(!s)return;
     let [x,z]=s;if(q[0]==='b'&&things.some(o=>o.p==='pavi')&&p==='tableq'){x=0;z=.95}
     things.push({p,x,z,s:q[1],t:at?9:0,how:q[0],yaw:q[0]==='b'?(x?-Math.sign(x)*.32:0):q[0]==='s'?-Math.sign(x)*.35:.25*(used%2?1:-1)});
     if(!at){sound('gift',.6);sparkle(x,z,q[0]==='b'?1.1:q[0]==='h'?1.3:.35)}
   }
   const cam=()=>{
     const w=root.clientWidth||1,h=root.clientHeight||1,tall=h>w*1.05,R=(tall?Math.min(w/(2.74+.40*crowd),h/3.9):Math.min(w/3.9,h/2.75))*look.z,up=1.34,D=6.4;
     const foot=tall?h*.665:h*.70;return {w,h,R,D,up,x:w/2-look.x*R,y:foot-up*R}};
   let C=cam();const pt=(x,y,z)=>{const q=C.D/(C.D+z);return [C.x+x*C.R*q,C.y+(C.up-y)*C.R*q,C.R*q]};
   function sparkle(x,z,y){if(!air||calm())return;const [a,b,k]=pt(x,y,z);for(let i=0;i<16;i++){const r=i/16*TAU,v=k*(.5+Math.random()*.9);air.emit({kind:K.GLINT,x:a,y:b,vx:Math.cos(r)*v,vy:Math.sin(r)*v-k*.4,g:k*1.2,drag:2,life:.6+Math.random()*.5,s0:k*.07,s1:k*.02,rot:r,color:['#ffe58a','#ffb0d0','#a0e8ff','#ffffff'][i%4],fade:1.5})}air.emit({kind:K.RING,x:a,y:b,s0:k*.15,s1:k*.8,life:.5,color:'#fff2b0',a:.8,fade:1})}
   function begin(i){
     part=i;P=list[i];set=SET[P.town];line=-1;actors=[];things=[];text='';shown=0;talker=null;ready=false;wait=0;look={x:0,z:1.12};want={x:0,z:1};air?.clear();
     (P.props||[]).forEach(p=>put(p,true));enter('드림',true);
     const first=(P.lines.join('|').match(/(?:^|\|)(?:\[[^\]]*\])*(\p{L}+)[!^~.?,*]/gu)||[]).map(s=>s.replace(/^\|?(\[[^\]]*\])*/,'').slice(0,-1)).filter((n,j,l)=>CAST[n]&&l.indexOf(n)===j);
     // Whoever is not called in later is there from the start.
     const later=(P.lines.join('').match(/\[>([^\]]+)\]/g)||[]).map(s=>s.slice(2,-1));first.filter(n=>!later.includes(n)).slice(0,4).forEach(n=>enter(n,true));
     say('');if(P.title){card='title';cardT=P.kind==='town'?2.9:2.3;el.cutTitle.children[0].textContent=P.title[0];el.cutTitle.children[1].textContent=P.title[1];el.cutTitle.className='cutTitle'+(P.kind?' grand':'');el.cutTitle.hidden=false;sound(P.kind==='town'?'curtain':'title',.7)}
     else{card='';cardT=0;el.cutTitle.hidden=true;step()}
     paintBg=null
   }
   function say(s,who){text=s;shown=0;said_=0;el.cutSay.hidden=!s;const b=el.cutSay.children[0],p=el.cutSay.children[1];b.textContent=who?(CALL[who]||who):'';b.style.background=who?CAST[who][2]:'';el.cutSay.classList.toggle('told',!who);p.innerHTML='';if(s){const a=document.createElement('span'),z=document.createElement('span');z.className='yet';z.textContent=s;p.append(a,z)}el.cutSay.classList.remove('all')}
   function type(k){const p=el.cutSay.children[1];if(!text||p.children.length<2)return;p.children[0].textContent=text.slice(0,k);p.children[1].textContent=text.slice(k)}
   function step(){
     line++;let s=P.lines[line];if(s===undefined){finish();return}
     const re=/^\[([+\->&<])([^\]]+)\]/;for(let m;(m=re.exec(s));s=s.slice(m[0].length)){if(m[1]==='+')put(m[2]);else if(m[1]==='-')things.forEach(o=>{if(o.p===m[2])o.gone=1});else if(m[1]==='>')enter(m[2]);else{const a=has(m[2]);if(a){a.gone=1;a.tx=a.side<0?-3.2:3.2;place()}}}
     const m=SAID.exec(s);if(s[0]==='-'||!m){talker=null;want={x:0,z:1};say(s.replace(/^-/,''),null);sound('twinkle',.35);return}
     const a=enter(m[1])||null;talker=a;if(a){a.mood=m[2];a.mt=0;want={x:a.tx*.30,z:m[2]==='!'?1.13:m[2]===','||m[2]==='*'?1.10:1.06}}
     say(s.slice(m[0].length),m[1]);sound(VOICE[m[1]]||'chirp',m[2]==='*'||m[2]===','?.3:.55);if(m[2]==='!'&&a&&air)mark(a)
   }
   function mark(a){const [x,y,k]=pt(a.x,1.55*a.s/.7+.1,a.z);if(calm())return;for(let i=0;i<7;i++){const r=-Math.PI/2+(i-3)*.36;air.emit({kind:K.STREAK,x:x+Math.cos(r)*k*.24,y:y+Math.sin(r)*k*.16,vx:Math.cos(r)*k*1.5,vy:Math.sin(r)*k*1.5,drag:5,life:.38,s0:k*.030,s1:k*.008,long:5,way:true,color:'#fff0a0',fade:1.4})}}
   function finish(){if(P.last){card='last';cardT=1.9;say('');talker=null;want={x:0,z:.96};el.cutTitle.children[0].textContent='다음 이야기';el.cutTitle.children[1].textContent=P.last;el.cutTitle.className='cutTitle next';el.cutTitle.hidden=false;actors.forEach(a=>{a.mood='^';a.mt=0});P={...P,last:''};sound('gift',.6);return}
     if(part+1<list.length){fade(()=>begin(part+1))}else leave()}
   function fade(f){if(closing)return;closing=1;root.classList.add('shut');setTimeout(()=>{closing=0;if(over)return;f();root.classList.remove('shut')},340)}
   function tap(){
     if(closing||over)return;if(card){if(cardT>.0&&t<.35)return;cardT=0;return}
     if(shown<text.length){shown=text.length;type(shown);el.cutSay.classList.add('all');return}step()
   }
   function leave(){
     if(over)return;over=true;sound('tap');root.classList.add('shut');setTimeout(()=>{cancelAnimationFrame(raf);root.hidden=true;root.classList.remove('shut','in');document.body.classList.remove('cutOn');on=null;try{before?.focus?.({preventScroll:true})}catch{}done();
       // The graphics card gets its memory back once nobody needs the stage.
       free=setTimeout(()=>{if(!on&&L){try{L.gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}root.remove();root=null;L=null;el={}}},25000)},340)
   }
   let paintBg=null;
   function tick(now){
     if(over&&!root)return;raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-(last||now))/1000);last=now;t+=dt;if(!(dt>0))return;
     const n=F?.got([FILE]);if(F&&!n&&!F.lost){wait+=dt}ready=!!n;const three=lit()&&F&&!F.lost&&(n||wait<4);
     if(card&&(!three||n||wait>4)){cardT-=dt;if(cardT<=0){el.cutTitle.hidden=true;const was=card;card='';if(was==='last')finish();else step()}}
     if(text&&shown<text.length){said_+=dt*30;const k=Math.min(text.length,Math.floor(said_));if(k>shown){shown=k;type(k);if(shown>=text.length)el.cutSay.classList.add('all')}}
     const e=1-Math.exp(-dt*3.2);look.x+=(want.x-look.x)*e;look.z+=(want.z-look.z)*e;crowd+=(Math.max(0,actors.filter(a=>!a.gone).length-2)-crowd)*e;C=cam();
     for(const a of actors){a.t+=dt;a.mt+=dt;const dx=a.tx-a.x,dz=a.tz-a.z,d=hyp(dx,dz),go=d>.03;a.go=go;if(go){const v=Math.min(d,dt*2.3);a.x+=dx/d*v;a.z+=dz/d*v}
       let to=0;if(go)to=Math.max(-1.25,Math.min(1.25,Math.atan2(-dx,.9)));else if(talker&&talker!==a)to=Math.max(-.85,Math.min(.85,Math.atan2(-(talker.x-a.x),1.1)));else if(talker===a){const o=actors.filter(q=>q!==a&&!q.gone);const mid=o.length?o.reduce((s,q)=>s+q.x,0)/o.length:0;to=o.length?Math.max(-.42,Math.min(.42,(a.x-mid)*.4)):0}else to=-a.x*.12;a.yaw+=(to-a.yaw)*(1-Math.exp(-dt*7))}
     for(const o of things)o.t+=dt;
     const tail=el.cutSay.children[2];if(talker){const x=pt(talker.x,0,talker.z)[0],r=el.cutSay.offsetWidth,l=el.cutSay.offsetLeft-(getComputedStyle(el.cutSay).translate!=='none'?0:0);tail.style.left=Math.max(el.cutSay.children[0].offsetLeft+el.cutSay.children[0].offsetWidth+20,Math.min(r-34,x-(root.clientWidth-r)/2))+'px';tail.hidden=false}else tail.hidden=true;
     slow=slow*.95+dt*.05;three&&n?draw3(dt):flat(three)
   }
   // How a mood moves the body: up, side, ahead, step, walk, squash
   function pose(a){
     const m=a.mt,talk=a===talker&&shown<text.length,q={y:0,side:0,ahead:0,step:a.t*2.2,walk:.10};
     if(a.go)return {y:0,side:0,ahead:-.05,step:a.t*11,walk:.95};
     const say=talk?Math.abs(Math.sin(a.t*9))*.035:0;
     if(a.mood==='!'){const k=Math.min(1,m/.42);q.y=Math.sin(k*Math.PI)*.34;q.step=m*20;q.walk=k<1?-.9:.12}
     else if(a.mood==='^'){const k=m%.52/.52,l=m<2.1;q.y=l?Math.sin(k*Math.PI)*.22:0;q.step=m*16;q.walk=l?-.8:.14}
     else if(a.mood==='~'){q.side=Math.sin(m*3)*.09;q.walk=.22;q.step=m*3}
     else if(a.mood==='?'){q.side=.17*Math.min(1,m*5)*(a.x>0?1:-1);q.walk=.08}
     else if(a.mood===','){q.ahead=.13*Math.min(1,m*3);q.y=0;q.step=m*1.6;q.walk=.05}
     else if(a.mood==='*'){q.ahead=.05;q.side=Math.sin(m*1.6)*.06;q.walk=.05}
     else if(a.mood==='.'&&m<1)q.ahead=.12*Math.max(0,Math.sin(m*9))*(1-m);
     q.y+=say;if(a!==talker&&a.mood!=='^'&&m>2.2)a.mood='.';return q
   }
   function draw3(dt){
     fine||=Math.max(1.25,Math.min(2,Math.sqrt(1.3e6/(C.w*C.h))));if(slow>.030&&t>3&&fine>1){fine=Math.max(1,fine-.25);slow=.016}
     const d=Math.min(fine,devicePixelRatio||1);L.begin(C.w,C.h,d,dt);const cx=plain;const W=Math.round(C.w*d),H=Math.round(C.h*d);if(el.view.width!==W||el.view.height!==H){el.view.width=W;el.view.height=H}cx.setTransform(d,0,0,d,0,0);L.at(cx);L.soft=.42;air||=L.air(260);
     F.clear();F.begin({x:C.x,y:C.y,R:C.R,deep:C.D,up:C.up,w:C.w,h:C.h});
     const A=set;F.add(A.isle,0,0,1.0,{s:1.02});if(A.isle==='islec')F.add('cobbles',0,.02,.2,{s:1.05});
     // greenery round the rim, hills and small islands far behind
     for(let i=0;i<15;i++){const a=(i/15)*Math.PI*1.12-.19,r=2.62+chance(i,1)*.42,x=Math.cos(a)*r,z=1.0+Math.sin(a)*r*.98,p=A.around[i%4],big=['tree','pine','palm','bloom','birch','starry'].includes(p);if(big&&Math.abs(x)<1.1&&z<2.4)continue;if(p==='starry'){F.add('crystal',x,0,z,{s:.45,yaw:i});continue}F.add(p,x,0,z,{s:(big?.92:.8)+chance(i,2)*.28,yaw:chance(i,3)*TAU,side:big?Math.sin(t*1.1+i)*.012:0})}
     for(let i=0;i<9;i++)F.add(['tuft','flora','stones','florc'][i%4],(i%2?1:-1)*(1.15+chance(i,5)*1.5),0,-1.05+chance(i,6)*.55,{s:.55+chance(i,7)*.25,yaw:i*2});
     const haze=[...rgb(A.sky),A.night?.35:.30];
     if(A.kind===1)for(let i=0;i<9;i++){const x=(i-4)*3.6+chance(i,8)*1.5,z=11+chance(i,9)*7;F.add('hillq',x,A.low-.1,z,{s:1.7+chance(i,10)*1.3,yaw:0,tint:haze});if(i%2)F.add(i%4===1?'tree':'pine',x+1,A.low+1.0,z-1,{s:1.7,tint:haze})}
     else for(let i=0;i<5;i++){const x=(i-2)*4.4+(chance(i,8)-.5)*2,z=10+chance(i,9)*6,y=A.kind===7?A.low+.12:A.low+.5+Math.sin(t*.4+i)*.08;F.add(A.isle,x,y,z,{s:.42+chance(i,10)*.25,yaw:i,tint:haze});F.add(A.around[0]==='rockq'?'pine':A.around[0]==='fenceq'?'cotr':A.around[0]==='mushroom'?'mushhut':A.around[0],x,y,z,{s:1.1,tint:haze,yaw:.3*i})}
     for(const o of things){if(o.gone)continue;const k=Math.min(1,o.t/.45),b=k<1?(1-(1-k)**3)*(1+.32*Math.sin(k*Math.PI)):1,s=o.s*b;
       if(o.p==='letterq'){const y=1.42+Math.sin(t*2.2)*.09;F.add('letterq',o.x+Math.sin(t*.9)*.12,y,o.z,{s,step:t*13,walk:-1.1,side:Math.sin(t*1.7)*.09});const [x,z,q]=pt(o.x,y+.2,o.z);L.put(K.GLOW,x,z,q*.55,q*.5,0,0,'#fff0b0',.30);if(Math.random()<.10&&!calm())air.emit({kind:K.GLINT,x:x+(Math.random()-.5)*q*.6,y:z+q*.1,vy:q*.3,life:.9,s0:q*.05,s1:q*.01,color:'#fff0a0'});continue}
       F.add(o.p,o.x,0,o.z,{s,yaw:o.yaw,step:t*1.4,walk:.12});
       if(o.p==='millq')F.add('sailsq',o.x+Math.sin(-o.yaw)*.6*s,1.48*s,o.z-.64*s,{s:s*.92,yaw:o.yaw,side:t*.7});
       if(o.p==='lampq'){F.lamp(o.x,1.35*s,o.z,3,[1,.72,.36],A.night||A.dusk?1.6:.3);const [x,y,q]=pt(o.x,1.56*s,o.z);L.put(K.GLOW,x,y,q*.4,q*.4,0,0,'#ffc860',A.night||A.dusk?.55:.15)}
       if(o.p==='shelllamp'||o.p==='pearlq'){F.lamp(o.x,.3,o.z-.2,2.2,[1,.78,.5],.9);const [x,y,q]=pt(o.x,.24*s,o.z);L.put(K.GLOW,x,y,q*.42,q*.42,0,0,o.p==='pearlq'?'#ffe0ff':'#ffd880',.5)}
       if(o.p==='beaconq'){const [x,y,q]=pt(o.x,2.08*s,o.z),a=Math.sin(t*.8);L.put(K.GLOW,x,y,q*.7,q*.7,0,0,'#ffe08a',.8);L.put(K.BEAM,x+a*q*1.7,y,q*.30,q*1.9,Math.PI/2,0,'#fff0b0',.25)}}
     if(P.gifts)gifts(P.gifts);
     for(const a of actors){if(a.gone&&Math.abs(a.x)>2.9)continue;const q=pose(a),s=a.s*(1+.02*Math.sin(a.t*2.4)),h=a.fly?.55+Math.sin(a.t*1.8)*.07:0;
       F.add(a.model,a.x,h+q.y,a.z,{s,yaw:a.yaw,step:a.fly?a.t*9:q.step,walk:a.fly?-.5:q.walk,side:q.side,ahead:q.ahead});
       if(a.n==='별'){const [x,y,k]=pt(a.x,h+.4,a.z);L.put(K.GLOW,x,y,k*.6,k*.6,0,0,'#ffd84a',.42);F.lamp(a.x,h+.4,a.z-.3,2,[1,.85,.4],.7)}
       if(a===talker&&a.mood===','&&!calm()&&Math.random()<.03){const [x,y,k]=pt(a.x+(a.fly?.05:.13),h+1.05*a.s/.7*(a.fly?.45:1),a.z-.35);air.emit({kind:K.GLOW,x,y,vy:k*.05,g:k*1.2,life:.7,s0:k*.03,s1:k*.03,color:'#8ad0ff',a:.9})}
       if(a===talker&&a.mood==='^'&&!calm()&&Math.random()<.16){const [x,y,k]=pt(a.x+(Math.random()-.5)*.9,h+.6+Math.random()*.9,a.z);air.emit({kind:K.GLINT,x,y,vy:-k*.25,life:.8,s0:k*.07,s1:k*.01,rot:Math.random()*3,color:['#ffe07a','#ffa0c8','#9ae0ff'][Math.floor(Math.random()*3)]})}
       if(a===talker&&a.mood==='~'&&a.mt<2.4)for(let i=0;i<2;i++){const u=(a.mt*.55+i*.5)%1;F.add('heart',a.x+(i?-.42:.44)+Math.sin(u*7)*.06,h+1.15+u*.62,a.z-.1,{s:.42*Math.sin(u*Math.PI),yaw:Math.sin(t*2+i)*.4})}}
     weather();air.tick(dt);air.draw(cx);L.at(cx);
     const col=A.sky,fog=lin(col);
     L.show(F.draw(...L.wide,t,{kind:A.kind,low:A.low,hi:rgb(A.hi),lo:rgb(A.lo),sun:A.sun,sunCol:A.sunCol,skyCol:A.skyCol,lowCol:A.lowCol,fog:mul(fog,.95),fogs:[11,.045,A.low-.3,.55],sky:rgb(col),area:[0,42,75,60],box:{mid:1.2,wide:4.1,long:5.4},dome:{top:rgb(A.top),puff:A.night?[.36,.42,.76]:A.dusk?[1,.80,.72]:[1,1,1],orb:A.orb,disc:A.disc,clouds:A.clouds,stars:A.stars||0}},fine>1.1));
     L.end({edge:.10,glow:.75,...A.grade})
   }
   function gifts(n){// what the towns behind us have given, laid on the table
     const G=[null,['pebbleq',-.74,.95],['shelllamp',.72,.95],['umbq',-1.02,.55],['jamq',-.38,1.0],['breadq',.10,1.2],['chairw',1.0,.92]];const T=things.find(o=>o.p==='tableq');if(!T)return;
     for(let i=1;i<n;i++){const [p,x,s]=G[i];if(p==='umbq'){F.add(p,T.x-1.26,0,T.z-.15,{s:.95,side:.10});continue}if(p==='chairw'){F.add(p,T.x+1.25,0,T.z-.35,{s:.85,yaw:-.5});F.add('chairb',T.x+.80,0,T.z-.62,{s:.92,yaw:-.25});continue}F.add(p,T.x+x,.63,T.z-.08,{s:s*.72,yaw:i*.7})}
   }
   function weather(){
     if(calm())return;const w=C.w,h=C.h;
     if(set.rain)for(let i=0;i<46;i++){const v=.9+chance(i,1)*.7,u=(t*v+chance(i,2))%1,x=chance(i,3+Math.floor(t*v+chance(i,2))%7)*w*1.1-u*26,y=u*h*1.05;L.put(K.STREAK,x,y,1.5,18+chance(i,4)*14,.05,0,'#d8f0ff',.85)}
     else if(set.night||set.dusk)for(let i=0;i<18;i++){const x=(chance(i,1)+Math.sin(t*.3+i)*.05)*w,y=h*(.34+chance(i,2)*.42)+Math.sin(t*.7+i*2)*14;L.put(K.GLOW,x,y,7,7,0,0,'#ffe88a',.5*Math.max(0,Math.sin(t*(1+chance(i,3))+i*4)))}
     else for(let i=0;i<9;i++){const u=(t*(.05+chance(i,1)*.03)+chance(i,2))%1,x=(chance(i,3)+u*.45)*2.6-1.9+Math.sin(t*.9+i)*.1,y=2.5-u*2.45,z=.9+chance(i,4)*1.6;F.add('heart',x,y,z,{s:.13,tint:[1,.80,.88,.55],yaw:t*1.7+i,side:t*1.1+i*2,ahead:t*.8})}
   }
   // Without the graphics card: a painted hill and the friends' own pictures.
   function flat(blank){
     const c=plain,d=Math.min(1.5,devicePixelRatio||1),W=Math.round(C.w*d),H=Math.round(C.h*d);if(lit()){if(blank&&!el.glass.dataset.on){}el.glass.style.visibility='hidden';el.words.style.visibility='hidden'}if(el.view.width!==W||el.view.height!==H){el.view.width=W;el.view.height=H;paintBg=null}
     c.setTransform(d,0,0,d,0,0);const g=c.createLinearGradient(0,0,0,C.h);g.addColorStop(0,set.top);g.addColorStop(.6,set.sky);g.addColorStop(1,set.hi);c.fillStyle=g;c.fillRect(0,0,C.w,C.h);const [,y0,k]=pt(0,0,.6);
     c.fillStyle=set.isle==='isles'?'#f4d89c':set.isle==='islec'?'#c8bcb0':set.isle==='islef'?'#f0d078':'#9ed468';c.beginPath();c.ellipse(C.x,y0+k*.2,k*3.1,k*.95,0,0,TAU);c.fill();if(blank)return;
     for(const a of [...actors].sort((p,q)=>q.z-p.z)){if(a.gone&&Math.abs(a.x)>2.9)continue;const q=pose(a),[x,y,z]=pt(a.x,q.y+(a.fly?.5:0),a.z),s=z*1.35*a.s/.7;c.save();c.translate(x,y);c.rotate(q.side);c.fillStyle='#0002';c.beginPath();c.ellipse(0,2,s*.32,s*.07,0,0,TAU);c.fill();const f=CAST[a.n][3];
       if(f){let im=pics[f];if(!im){im=pics[f]=new Image();im.src=globalThis.HavenShrink?.(f)||'art/'+f+'.webp'}if(im.complete&&im.naturalWidth){const r=im.naturalWidth/im.naturalHeight;c.drawImage(im,-s*r/2,-s,s*r,s)}}
       else{c.fillStyle=CAST[a.n][2];const r=s*.24;c.beginPath();if(a.n==='별')for(let i=0;i<10;i++){const b=-Math.PI/2+i*Math.PI/5,e=i%2?r*.55:r*1.15;c.lineTo(Math.cos(b)*e,-r+Math.sin(b)*e)}else for(const [u,v,e] of[[0,0,1],[-.8,.15,.6],[.8,.15,.6]]){c.moveTo(u*r+e*r,-r+v*r);c.arc(u*r,-r+v*r,e*r*.9,0,TAU)}c.fill();c.fillStyle='#2a1a20';for(const u of[-1,1]){c.beginPath();c.arc(u*r*.3,-r,r*.12,0,TAU);c.fill()}}c.restore()}
   }
   const VOICE={게:'snip',별:'twinkle',구름:'pop'};
   on={tap,leave,get line(){return line},get part(){return part},get text(){return text},get ready(){return ready},get card(){return card}};
   begin(0);if(lit()){el.glass.style.visibility=el.words.style.visibility=''}
   const show=()=>{if(on&&ready){el.glass.style.visibility=el.words.style.visibility=''}else if(on)setTimeout(show,60)};if(lit()){el.glass.style.visibility='hidden';show()}
   raf=requestAnimationFrame(tick);requestAnimationFrame(()=>root?.classList.remove('in'));return true
 }
 // Fetched ahead of time, so the curtain rises at once.
 let fetched=false;function warm(){if(fetched||!globalThis.fetch)return;fetched=true;setTimeout(()=>{try{fetch(FILE).catch(()=>{fetched=false})}catch{}},2500)}
 return Object.freeze({play,plays,farewell,due,feast,book,warm,get on(){return !!on},get now(){return on},CAST,PROP})
})();
