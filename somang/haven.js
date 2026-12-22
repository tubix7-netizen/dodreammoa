// 드림이의 소망의 마을 — the village. A dry plot turns green as Dream builds,
// feeds travelling animals and gives them homes. Puzzles (haven-work.js)
// bring the materials. Saved per browser under its own key.
(() => {
 'use strict';
 const {RES,SITES,BUILD,FOLK,GUIDES,LEVELS,STORY}=HavenData;
 const HOUR=3600e3,CAP=12;
 const $=id=>document.getElementById(id);
 const art=n=>'art/'+n+(n==='coin'||n==='apple'||n==='flower'?'.svg':'.webp');
 const img=(n,cl='',alt='')=>'<img class="'+cl+'" src="'+art(n)+'" alt="'+alt+'">';
 const resName=id=>RES.find(r=>r.id===id).name,resGem=id=>RES.find(r=>r.id===id).gem;
 const subject=n=>n+((n.charCodeAt(n.length-1)-44032)%28?'이':'가');
 const calm=matchMedia('(prefers-reduced-motion:reduce)');

 // Lot indices are persistent even after new paths open.
 const PLACES=TownPlan.places;
 {const m=document.getElementById('map');m?.style.setProperty('--zoom',TownPlan.zoom);m?.style.setProperty('--big',TownPlan.big||1);m?.style.setProperty('--tiny',TownPlan.tiny||1)}
 let townAtlas;
 let garden,market,fair,friends,scenery,moon,flight,post,plans,concert;
 let S=null,sound=()=>{},soundOn=true,lastToast=0,hero=null;
 // The painted village with living effects (village-fx.js) is the default.
 // The 3D toy diorama (village3d.js) can be chosen in the settings; the
 // choice is kept per device, not in the save.
 let village3d=null;
 const flatView=()=>{try{return localStorage.getItem('somang.view')!=='3d'}catch{return true}};
 function effects(){
   const o={map:$('map'),wrap:$('mapWrap'),area:$('mapArea')};
   if(village3d)VillageFX.detach();else VillageFX.attach(o);
 }
 function view3d(on){
   if(on&&!village3d){
     if(!globalThis.Village3D){addEventListener('load',()=>{if(S&&!flatView())view3d(true)},{once:true});return}
     TownTerrain.setFlat(true);
     village3d=Village3D.attach({map:$('map'),wrap:$('mapWrap'),area:$('mapArea'),village:$('village'),
       hero:()=>hero,state:()=>S,plan:TownPlan,terrain:TownTerrain});
     if(!village3d)TownTerrain.setFlat(false);
   }else if(!on&&village3d){village3d.stop();village3d=null;TownTerrain.setFlat(false)}
   effects();
   if(S)render();
 }
 // The village keeps one story button and one current job. Side trips
 // are reached through the satchel, which grows as the player explores.
 const can=key=>SomangPace.can(S,key);
 // Small daily jobs (ledger.js). A finished one is worth a cheer.
 let wild=null;
 function count(key,n){
   if(!HavenLedger.count(S,can,key,n))return;
   setTimeout(()=>{if(!$('village').hidden)toast('일거리를 마쳤어요 · '+HavenLedger.JOBS[key].text+' · 장부에서 금화를 받아요!',3000)},900);
   paintChip()
 }
 function paintChip(){
   const b=$('greenChip'),open=can('work')||can('build');b.hidden=!open;if(!open)return;
   const pct=HavenWild.percent(S),n=HavenLedger.ready(S,can).length;
   b.innerHTML='<i style="--p:'+pct+'%"></i><span>마을 초록 <b>'+pct+'%</b></span>'+(n?'<em>'+n+'</em>':'');
   b.setAttribute('aria-label','마을 장부 열기 · 초록 '+pct+'퍼센트'+(n?' · 받을 금화 '+n+'개':''))
 }
 function ledgerSheet(note=''){
   const rate={};S.places.forEach(p=>{for(const [k,v] of Object.entries(rateOf(p)))rate[k]=(rate[k]||0)+v});
   sheet(HavenLedger.sheet(S,{can,img,gem:resGem,rate,life:life(),levels:LEVELS,till:market.inTills()},note))
 }
 const gates={fair:'fair',friends:'friends',concert:'concert',blueprints:'plans',
   garden:'garden',market:'market',journey:'classic',postbook:'album',folk:'folk',drum:'drum'};
 function openSatchel(){
   const entries=[
     ['journal','goods2','마을 수첩','챕터와 에피소드'],
     ['work','gem-plank','자유 퍼즐','필요한 재료 모으기'],
     ['build','shop0','짓기','건물과 장식'],
     ['folk','guide0','이웃',settled()?settled()+'가족이 살아요':'첫 이웃 만나기'],
     ['album','goods2','우표첩',S.post.archive.length+'장의 편지','postbook'],
     ['market','goods0','장터',$('marketCount').textContent],
     ['classic','deco11','도전 퍼즐','세 갈래의 별길','journey'],
     ['fair','festival1','소망별 축제','단짝과 놀러 가기'],
     ['plans','landmark1','건물 뽑기','하늘 마을 도면','blueprints'],
     ['ledger','guide1','마을 장부','초록 '+HavenWild.percent(S)+'% · 오늘의 일거리'],
     ['toolbox','tool0','도구 상자',HavenToolbox.box(S).tickets?'뽑기권 '+HavenToolbox.box(S).tickets+'장이 있어요':'도구 '+HavenToolbox.owned(S).length+' / 9 · 챙기고 뽑기'],
     ['grow','deco4','마을 키우기','가게와 퍼즐 도우미 · 금화 '+(S.market?.coins||0)]
   ];
   const buttons=entries.filter(entry=>entry[0]==='journal'||can(['grow','ledger','toolbox'].includes(entry[0])?'work':entry[0])).map(([key,pic,title,sub,a])=>
     '<button data-act="'+(a||key)+'"'+(key==='album'?' data-i="0"':'')+'>'+img(pic)+
     '<span><b>'+title+'</b><small>'+sub+'</small></span></button>');
   if(!buttons.length)return;
   sheet('<div class="satchel"><h2 id="sheetTitle">드림이의 가방</h2><div>'+buttons.join('')+'</div></div>')
 }
 function villageFocus(){
   const n=S.post.cleared;
   showLetter($('postGo'),S.post);
   if(TownJourney.current(S)!==TownJourney.latest(S)){
     const place=TownJourney.summary(TownJourney.latest(S));
     $('postGo').querySelector('span').textContent=place.name+' 편지';
     $('postGo').setAttribute('aria-label',place.name+'에서 편지 계속 읽기')
   }
   const gate=Seven.pending(S);
   if(gate){
     $('postGo').querySelector('span').textContent=gate.title;
     $('postGo').setAttribute('aria-label',Seven.names[gate.town]+' · '+gate.title);
     $('postGo').querySelector('img').src=art(gate.pic)
   }
   $('satchelGo').hidden=!can('work')&&!can('build')&&!can('fair')&&!can('market')&&!can('classic')&&!can('plans')&&!can('folk');
   $('drumBtn').hidden=!can('drum');
   $('village').classList.toggle('newTown',!can('build'));
   $('village').classList.toggle('firstSteps',n===0&&!can('build')&&!can('work'));
   $('resBar').hidden=!can('work');
   $('levelBadge').setAttribute('aria-label','마을 단계 '+S.level+' · '+$('levelName').textContent)
 }
 function fresh(){
   const res={};RES.forEach(r=>res[r.id]=0);
   res.wood=6;res.stone=4;
   return {v:1,res,places:PLACES.map(()=>null),folk:FOLK.map(()=>({st:'away'})),guides:{},level:1,heaven:false,
     intro:false,day:null,streak:0,stats:{works:0,gathered:0},sound:true,music:true,created:Date.now()};
 }
 // ---------------------------------------------------------------- save slots
 const slots=HavenSlots.create(s=>s?.v===1&&Array.isArray(s.places)&&s.places.length===PLACES.length&&
   Array.isArray(s.folk)&&s.folk.length===FOLK.length&&s.res&&s.stats&&s.guides&&TownJourney.valid(s)&&
   s.places.every(p=>!p||(p.home!=null?!!FOLK[p.home]:!!BUILD[p.b])));
 let active=slots.read(slots.selected()),leaving=false,unsaved='',temporary=false;
 const messages={
   blocked:'저장 공간을 사용할 수 없어요. 브라우저의 저장 설정과 남은 공간을 확인해 주세요.',
   changed:'다른 창에서 기록이 바뀌었어요. 덮어쓰지 않도록 저장을 멈췄어요.',
   protected:'읽을 수 없는 기록을 보호하고 있어요. 다른 칸을 선택해 주세요.'
 };
 function report(error){
   unsaved=error;
   const note=$('saveNotice');
   note.hidden=!error;
   if(!error)return;
   note.querySelector('span').textContent=temporary?'임시 플레이 중 · 이 마을은 저장되지 않아요.':messages[error];
   const b=note.querySelector('button');
   b.textContent=temporary?'확인':error==='blocked'?'다시 저장':'새로고침';
   b.onclick=()=>temporary?note.hidden=true:error==='blocked'?save():location.reload();
 }
 function save(){
   if(!S||leaving||temporary)return false;
   const result=slots.save(active,S);
   if(result.error){report(result.error);return false}
   active=result.item;
   if(unsaved)report('');
   return true;
 }
 function titleSlot(){
   const ok=active.status==='ok',locked=!ok&&active.status!=='empty';
   $('startResume').hidden=locked;
   $('startResume').textContent=ok?'내 마을로':'마을 둘러보기';
   $('startPost').disabled=locked;
   $('slotOpen').querySelector('b').textContent=active.id;
   $('slotOpen').querySelector('span').textContent=locked?'저장 확인':ok?'저장 칸':'빈 저장 칸';
   $('slotHome').textContent='저장 칸 '+active.id;
   $('slotHome').setAttribute('aria-label',active.id+'번 여행 · 저장 칸 관리');
   document.querySelector('#title .titleLine').textContent='✦　소망을 잇는 편지　✦';
   showLetter($('startPost'),active.state?.post);
 }
 function launch(item,atFair){
   if(S||leaving)return;
   const error=slots.select(item);
   if(error)return slotMenu(messages[error],error==='blocked');
   active=item;titleSlot();closeSheet();begin(item.state,atFair);
 }
 const stampTime=t=>{
   if(!Number.isSafeInteger(t)||t<=0||t>8640000000000000)return '';
   const d=new Date(t),pad=n=>String(n).padStart(2,'0');
   return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());
 };
 const slotCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
 function slotInfo(item){
   const s=item.state;
   if(!s)return item.status==='empty'?'빈 칸 · 첫 편지부터':item.status==='blocked'?'저장 공간 확인 필요':'읽기 오류 · 보호 중';
   return TownJourney.summary(TownJourney.current(s)).name+' · '+(slotCount(s.level)||1)+'단계 · 편지 '+slotCount(s.post?.cleared)+'통';
 }
 function slotMenu(message='',blocked=false){
   const items=slots.list(),stale=S&&slots.check(active)==='changed';
   const rows=items.map(item=>{
     const {id,status,state}=item,here=id===active.id&&!temporary&&!stale,valid=status==='ok';
     const playable=!temporary&&!stale&&(valid||status==='empty'),same=here&&S&&playable;
     const time=stampTime(item.time);
     const text=!playable?'':same?'돌아가기':valid?'이어하기':'새로 시작';
     const date=valid?(time?(item.legacy?'시작 ':'저장 ')+time:'기존 마을'):'';
     return '<section class="slotRow'+(here?' current':'')+'"><button data-pick="'+id+'" '+(playable?'':'disabled')+'>'+
       img(['grove1','shop0','festival1'][id-1])+'<span><b>'+id+'번 여행 '+(here?'<em>'+(S?'플레이 중':'선택됨')+'</em>':'')+'</b>'+
       '<small>'+slotInfo(item)+'</small>'+(date?'<small>'+date+'</small>':'')+'</span>'+
       (text?'<strong>'+text+' ›</strong>':'')+'</button>'+
       (!temporary&&!stale&&(valid||status==='protected')?'<button data-clear="'+id+'" aria-label="'+id+'번 여행 초기화">초기화</button>':'')+'</section>';
   }).join('');
   const unavailable=blocked||items.every(x=>x.status==='blocked');
   sheet('<div class="saveSlots"><h2 id="sheetTitle">여행 저장 칸</h2>'+
     '<p class="sub">'+(message||(temporary?'임시 플레이 중에는 저장 칸을 바꿀 수 없어요.':stale?messages.changed:unavailable?messages.blocked:'한 칸에 여행한 모든 마을이 함께 저장돼요.'))+'</p>'+
     rows+(stale||temporary?'<button class="mini" data-reload>진행을 종료하고 새로고침</button>':!S&&unavailable?'<button class="mini" data-temporary>저장 없이 플레이</button>':'')+'</div>');
   const menu=dlg.querySelector('.saveSlots');
   menu.onclick=e=>{
     const b=e.target.closest('button');if(!b||!b.isConnected)return;
     if(b.hasAttribute('data-reload'))return location.reload();
     if(b.hasAttribute('data-temporary')){
       temporary=true;$('slotHome').textContent='임시 플레이';closeSheet();report('blocked');return begin(null,'post');
     }
     const item=items.find(x=>x.id===Number(b.dataset.pick||b.dataset.clear));
     if(!item)return;
     if(b.dataset.clear)return confirmReset(item);
     if(!S)return launch(item,item.state?false:'post');
     if(temporary)return;
     if(item.id===active.id&&!slots.check(active))return closeSheet();
     if(!save())return slotMenu(messages[unsaved]);
     const error=slots.select(item);if(error)return slotMenu(messages[error]);
     // Recreate scene timers and listeners as well as game state. A single
     // navigation token is local to this tab, and contains no player data.
     leaving=true;
     try{sessionStorage.setItem(HavenSlots.handoff,JSON.stringify({id:item.id,at:Date.now()}))}catch{}
     location.reload();
   };
 }
 function confirmReset(item){
   const id=item.id;
   sheet('<div class="saveSlots slotConfirm"><h2 id="sheetTitle">'+id+'번 여행 초기화</h2>'+
     '<p>'+slotInfo(item)+'</p><p>'+id+'번 여행의 모든 마을과 편지, 재료를 지울까요?<br>이 작업은 되돌릴 수 없어요.</p>'+
     '<button class="mini green" data-cancel>취소</button> <button class="mini danger" data-erase>'+id+'번만 지우기</button></div>');
   dlg.querySelector('[data-cancel]').onclick=()=>slotMenu();
   dlg.querySelector('[data-erase]').onclick=()=>{
     const result=slots.reset(item);
     if(result.error)return slotMenu(messages[result.error]);
     if(id===active.id){
       if(S){leaving=true;location.reload();return}
       active=result.item;titleSlot();
     }
     slotMenu(id+'번 여행을 비웠어요.');
   };
 }

 // ---------------------------------------------------------------- derived
 function life(){
   let n=0;
   S.places.forEach(p=>{if(!p)return;n+=p.home!=null?12:(BUILD[p.b].life*(p.lv||1))});
   return n;
 }
 function levelOf(n){let l=1;while(l<LEVELS.length-1&&n>=LEVELS[l].life)l++;return S?.heaven?10:l}
 const settled=()=>S.folk.filter(f=>f.st==='home').length;
 const has=id=>S.places.some(p=>p&&p.b===id);
 const placeOf=id=>S.places.findIndex(p=>p&&p.b===id);
 function unlocked(id){
   const b=BUILD[id],L=S.level;
   if(hereTask()?.id===id)return true;
   if(b.final)return L>=9&&settled()===FOLK.length&&['pavilion','harbour','starhouse'].every(has);
   if(b.by!=null)return S.folk[b.by].st==='home';
   if(b.guide)return !!S.guides[b.guide]&&L>=b.level;
   return L>=(b.level||1);
 }
 const canPay=cost=>Object.entries(cost).every(([k,v])=>(S.res[k]||0)>=v);
 function pay(cost){for(const [k,v] of Object.entries(cost))S.res[k]-=v}
 function sum(a,b){const o={...a};for(const [k,v] of Object.entries(b||{}))o[k]=(o[k]||0)+v;return o}
 function freePlace(big){
   const order=PLACES.map((p,i)=>i).filter(i=>PLACES[i].big===big&&PLACES[i].lv<=S.level&&!S.places[i]);
   return order.length?order[0]:-1;
 }
 const isDecor=id=>{const b=BUILD[id];return /^deco|^festival/.test(b.art[0])&&id!=='tree'&&!Object.keys(b.make).length};

 // ---------------------------------------------------------------- production
 function rateOf(p){
   if(!p)return {};
   if(p.home!=null)return FOLK[p.home].make;
   const b=BUILD[p.b],out={};
   for(const [k,v] of Object.entries(b.make||{}))out[k]=v*(p.lv||1);
   return out;
 }
 function ready(p){
   const r=rateOf(p),hours=Math.min(CAP,(Date.now()-(p.t||Date.now()))/HOUR),out={};
   for(const [k,v] of Object.entries(r)){const n=Math.floor(v*hours);if(n>0)out[k]=n}
   return out;
 }
 function harvestAll(fromEl){
   const got={};
   S.places.forEach((p,i)=>{
     if(!p)return;
     const r=ready(p);if(!Object.keys(r).length)return;
     for(const [k,v] of Object.entries(r)){got[k]=(got[k]||0)+v;S.res[k]+=v}
     p.t=Date.now();
   });
   if(!Object.keys(got).length)return;
   save();sound('sale');flyGains(got,fromEl);
   toast('거두었어요 · '+gainText(got));
   render();
 }
 const gainText=g=>Object.entries(g).map(([k,v])=>resName(k)+' +'+v).join(' · ');

 // ---------------------------------------------------------------- flow
 function advance(){
   // Level ups, arrivals and visits are checked after every change.
   const before=S.level,now=levelOf(life());
   if(now>S.level){S.level=now;save();levelUp(before,now);return true}
   const waiting=S.folk.findIndex(f=>f.st==='waiting');
   if(waiting<0){
     const page=TownJourney.current(S);
     const agenda=page<7?Seven.tasks(page):[];
     const next=S.folk.findIndex((f,i)=>f.st==='away'&&S.level>=FOLK[i].level&&
       (i!==0||has('well'))&&!agenda.some(t=>t.i===i&&S.post.cleared<t.at));
     if(next>=0){
       S.folk[next].st='waiting';save();sound('chirp');
       toast('나그네 '+subject(FOLK[next].name)+' 마을 어귀에 도착했어요!');
     }
   }
   GUIDES.forEach((g,i)=>{if(g.level&&S.level>=g.level&&!S.guides[i])S.guides[i]='visiting'});
   return false;
 }
 function nextGoal(){
   const w=S.folk.findIndex(f=>f.st==='waiting');
   if(w>=0){const f=FOLK[w];return {kind:'folk',i:w,face:null,title:'나그네 '+f.name+' 맞이하기',line:f.kind+' '+subject(f.name)+' 지쳐 있어요. 먹을 것과 쉴 집을 마련해 주세요.',cost:sum(f.need,f.house)}}
   const g=GUIDES.findIndex(g=>S.guides[GUIDES.indexOf(g)]==='visiting');
   if(g>=0)return {kind:'guide',i:g,title:GUIDES[g].name+'의 부탁 듣기',line:subject(GUIDES[g].name)+' 마을에 들렀어요.',cost:null};
   if(!has('well'))return buildGoal('well','메마른 땅에 첫 우물을 파요. 물이 있어야 나그네가 머물 수 있어요.');
   if(!has('orchard'))return buildGoal('orchard','그늘과 열매가 있어야 지친 이들이 쉬어 가요.');
   for(const id of ['bakery','juice','florist','post','carousel','observatory'])if(unlocked(id)&&!has(id))return buildGoal(id,BUILD[id].line);
   for(const g2 of GUIDES)if(g2.build&&unlocked(g2.build)&&!has(g2.build))return buildGoal(g2.build,BUILD[g2.build].line);
   if(unlocked('tree')&&!has('tree'))return buildGoal('tree','모든 나그네가 이웃이 되었어요. 마지막으로 모두를 낫게 하는 나무를 심어요.');
   if(S.heaven)return {kind:'done',title:'천국 같은 마을',line:'오늘도 누군가 이 길을 따라 걸어올 거예요. 마을을 더 꾸며 보세요.',cost:null};
   // Otherwise: the cheapest step toward the next level.
   const need=LEVELS[S.level]?.life,missing=need===Infinity?0:need-life();
   const options=Object.keys(BUILD).filter(id=>unlocked(id)&&(!isDecor(id)||can('garden'))&&!BUILD[id].final&&(isDecor(id)?freePlace(false)>=0:freePlace(true)>=0)&&(!has(id)||isDecor(id)))
     .map(id=>({id,cost:BUILD[id].cost[0]})).concat(upgrades());
   options.sort((a,b)=>total(a.cost)-total(b.cost));
   const pick=options[0];
   const tip=missing>0?'다음 단계 「'+LEVELS[S.level].name+'」까지 생기가 '+missing+' 더 필요해요.':'';
   if(!pick)return {kind:'work',title:'재료 모으기',line:tip||'일터에서 재료를 모아 두세요.',cost:null};
   if(pick.up!=null)return {kind:'upgrade',i:pick.up,title:BUILD[S.places[pick.up].b].name+' 키우기',line:tip,cost:pick.cost};
   return {...buildGoal(pick.id,BUILD[pick.id].line),line:tip||BUILD[pick.id].line};
 }
 const total=c=>Object.values(c).reduce((a,b)=>a+b,0);
 function buildGoal(id,line){return {kind:'build',id,title:BUILD[id].name+' 짓기',line,cost:BUILD[id].cost[0]}}
 function upgrades(){
   const out=[];
   S.places.forEach((p,i)=>{if(p&&p.b&&BUILD[p.b].cost.length>(p.lv||1))out.push({up:i,cost:BUILD[p.b].cost[p.lv||1]})});
   return out;
 }
 function lacking(cost){
   let worst=null,gap=0;
   for(const [k,v] of Object.entries(cost||{})){const g=v-(S.res[k]||0);if(g>gap){gap=g;worst=k}}
   return worst;
 }

 // ---------------------------------------------------------------- actions
 function build(id,lot,forTask=false){
   const b=BUILD[id];
   if(!unlocked(id)){toast('아직 지을 수 없어요');return false}
   if(!isDecor(id)&&has(id)){toast('이미 지었어요');return false}
   const chosen=PLACES[lot];
   const at=chosen&&chosen.big!==isDecor(id)&&chosen.lv<=S.level&&!S.places[lot]?lot:freePlace(!isDecor(id));
   if(at<0){toast(isDecor(id)?'장식 자리가 다 찼어요 · 마을이 자라면 자리가 늘어요':'빈 땅이 없어요 · 마을이 자라면 땅이 넓어져요');return false}
   if(!canPay(b.cost[0])){toast(subject(resName(lacking(b.cost[0])))+' 모자라요');return false}
   pay(b.cost[0]);S.places[at]={b:id,lv:1,t:Date.now()};count('raise');
   VillageFX.grow?.(PLACES[at].x,PLACES[at].y,1.5);
   if(forTask){sound('build');return true}
   save();sound('build');closeSheet();
   render();pop(at);
   if(id==='tree'){heaven();return true}
   const event=advance();render();
   if(!event&&can('market')&&market.isShop(id))market.openShop(id);
   return true;
 }
 function upgrade(i){
   const p=S.places[i],b=BUILD[p.b],lv=p.lv||1;
   if(lv>=b.cost.length)return;
   const cost=b.cost[lv];
   if(!canPay(cost)){toast(subject(resName(lacking(cost)))+' 모자라요');return}
   harvestOne(i);
   pay(cost);p.lv=lv+1;count('raise');VillageFX.grow?.(PLACES[i].x,PLACES[i].y,1.3);save();sound('build');closeSheet();render();pop(i);
   toast(subject(b.name)+' '+p.lv+'단계로 자랐어요!');
   advance();render();
 }
 function harvestOne(i){
   const p=S.places[i],r=ready(p);
   for(const [k,v] of Object.entries(r))S.res[k]+=v;
   p.t=Date.now();return r;
 }
 function welcome(i,forTask=false){
   const f=FOLK[i],cost=sum(f.need,f.house);
   if(S.folk[i].st!=='waiting'&&!(forTask&&S.folk[i].st==='away'&&hereTask()?.i===i))return;
   if(!canPay(cost)){toast(subject(resName(lacking(cost)))+' 모자라요');return}
   const at=freePlace(true);
   if(at<0){toast('빈 땅이 없어요 · 마을이 자라면 땅이 넓어져요');return}
   pay(cost);S.places[at]={home:i,t:Date.now()};S.folk[i]={st:'home',at};
   if(forTask){sound('buddy');return true}
   save();sound('buddy');closeSheet();render();pop(at);
   talk([[f.home,f.name,f.thanks]],()=>{advance();render();hero?.say('아멘!')},'반가워요!');
 }
 function heaven(){
   S.heaven=true;S.level=10;save();render();hero?.say('할렐루야!',3000);
   sound('win');celebrate(innerWidth/2,innerHeight*.4,220);
   const here=TownPlan.page;
   setTimeout(()=>{if(here===TownPlan.page)talk([['guide0','몽실',STORY.levels[9]],['hero','드림',STORY.ending]],()=>render(),'천국 같은 마을')},900);
 }
 function levelUp(from,to){
   hero?.cheer();hero?.say('아멘!',2200);sound('win');celebrate(innerWidth/2,innerHeight*.35,180);
   const opened=Object.keys(BUILD).filter(id=>BUILD[id].level===to&&!BUILD[id].guide).map(id=>BUILD[id].name);
   const land=PLACES.filter(p=>p.lv===to).length;
   const back=HavenWild.returning(to);
   if([3,5,7].includes(to))award(1,'마을 '+to+'단계 선물');
   const extra=(back?'<p class="opened">초록이 번져서 떠났던 이웃집 <b>'+back+'채</b>에 다시 불이 켜졌어요!</p>':'')+(opened.length?'<p class="opened">새로 지을 수 있어요: <b>'+opened.join(', ')+'</b></p>':'')+(land?'<p class="opened">땅이 넓어졌어요: 빈터 '+land+'곳</p>':'');
   sheet('<div class="levelUp"><small>마을 단계 '+to+'</small><h2 id="sheetTitle">'+LEVELS[to-1].name+'</h2>'+
     '<div class="say">'+img('guide0','face')+'<p>'+(STORY.levels[to-1]||'')+'</p></div>'+extra+
     '<button class="big green" data-act="closeLevel">좋아요!</button></div>');
 }
 function guideVisit(i){
   const g=GUIDES[i];
   talk([[g.face,g.name,g.line]],()=>{S.guides[i]='met';save();render()},BUILD[g.build].name+' 짓기로 하기');
 }

 // ---------------------------------------------------------------- daily gift
 function manna(){
   const d=new Date(),key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
   if(S.day===key)return;
   const y=new Date(d.getFullYear(),d.getMonth(),d.getDate()-1),ykey=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();
   S.streak=S.day===ykey?S.streak+1:1;S.day=key;
   const n=Math.min(7,S.streak)+2,gift={wheat:n,fruit:n,water:n};
   if(S.streak%7===0)gift.flower=10;
   for(const [k,v] of Object.entries(gift))S.res[k]+=v;
   save();
   setTimeout(()=>{sound('sale');toast('아침 만나 · '+S.streak+'일째 · '+gainText(gift),3600);hero?.say('아멘!')},900);
 }

 // ---------------------------------------------------------------- rendering
 function render(){
   if(!S)return;
   const L=life(),lv=S.level;
   // HUD
   $('resBar').innerHTML=RES.map(r=>'<span class="res" data-res="'+r.id+'">'+img(r.gem)+'<b>'+(S.res[r.id]||0)+'</b></span>').join('');
   $('levelNo').textContent=lv;$('levelName').textContent=LEVELS[lv-1].name;
   const lo=LEVELS[lv-1].life,hi=LEVELS[lv]?.life;
   $('levelFill').style.width=(S.heaven?100:hi===Infinity||hi==null?100:Math.max(4,Math.min(100,(L-lo)/(hi-lo)*100)))+'%';
   $('starCount').textContent=stars();
   $('folkCount').textContent=settled()+' / '+FOLK.length;
   // Terrain, courtyard plantings and bridge gates depend on the town level.
   $('map').classList.toggle('heaven',!!S.heaven);
   TownPlan.occupy(S.places);
   TownTerrain.render(S,can('fair'),can('build'),art);
   townAtlas.paint();
   // lots
   const h=[];
   PLACES.forEach((pl,i)=>{
     const p=S.places[i],open=pl.lv<=lv;
     const style='left:'+pl.x+'%;top:'+pl.y+'%;z-index:'+Math.round(pl.y*10);
     if(!p){
       if(!can('build')||!pl.big&&!can('garden'))return;
       if(open)h.push('<button class="lot empty'+(pl.big?'':' small')+'" style="'+style+'" data-act="lot" data-i="'+i+'" data-x="'+pl.x+'" data-y="'+pl.y+'" aria-label="빈터"><i>+</i></button>');

       return;
     }
     let name,pic,cls='';
     if(p.home!=null){const f=FOLK[p.home];name=f.name+'네 집';pic=f.home;cls=' home'}
     else{const b=BUILD[p.b];name=b.name;pic=S.heaven&&b.heaven?b.heaven:b.art[Math.min((p.lv||1),b.art.length)-1];
       cls=(b.final?' tree':b.art[0].startsWith('landmark')?' landmark':'')+(pl.big?'':' small')}
     const r=ready(p),n=Object.values(r).reduce((a,b)=>a+b,0);
     const bubble=n?'<span class="ripe">'+img(resGem(Object.keys(r)[0]))+'+'+n+'</span>':'';
     const counter=market.tag(p);
     const lvTag=p.lv>1?'<small class="lvTag">'+p.lv+'</small>':'';
     // Each level makes the building a little larger.
     const grow=1+.06*Math.min(2,(p.lv||1)-1);
     h.push('<button class="lot built'+cls+'" style="'+style+';--grow:'+grow+'" data-act="place" data-i="'+i+'" data-x="'+pl.x+'" data-y="'+pl.y+'" aria-label="'+name+'"><i class="bldShade" style="--pic:url('+art(pic)+')"></i>'+img(pic,'bld')+bubble+counter+lvTag+'</button>');
   });
   // The shepherd and whoever is waiting or visiting. Dream is walked by the player.
   const atPerson=(x,y)=>{
     const p=TownPlan.at(x,y);
     return 'style="left:'+p.x+'%;top:'+p.y+'%;z-index:'+Math.round(p.y*10)+'" data-x="'+p.x+'" data-y="'+p.y+'"'
   };
   h.push('<button class="who shepherd" '+atPerson(46.1,61)+' data-act="shep" aria-label="몽실과 이야기하기">'+img('npc0')+'</button>');
   const w=S.folk.findIndex(f=>f.st==='waiting');
   if(w>=0){const f=FOLK[w];
     h.push('<button class="who traveller" '+atPerson(39.8,63)+' data-act="welcome" data-i="'+w+'" aria-label="나그네 '+f.name+'"><i class="sprite" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i><span class="ask">'+Object.keys(f.need).map(k=>img(resGem(k))).join('')+'</span></button>')}
   GUIDES.forEach((g,i)=>{if(S.guides[i]==='visiting')h.push('<button class="who visitor" '+atPerson(58.1+i*2.8,59.5)+' data-act="guide" data-i="'+i+'" aria-label="'+g.name+'">'+img(g.art)+'<span class="bang">!</span></button>')});
   $('lots').innerHTML=h.join('');
   hero?.refresh();
   // residents stroll along the paths
   const walkers=$('walkers'),residents=TownPlan.page+'-'+S.folk.map(f=>f.st==='home'?1:0).join('');
   if(walkers.dataset.residents!==residents){
   walkers.dataset.residents=residents;
   walkers.innerHTML=S.folk.map((f,i)=>f.st!=='home'?'':
     '<i class="walker" data-i="'+i+'"><i class="sprite" style="--sheet:url('+art(FOLK[i].sheet)+');--row:'+FOLK[i].row+'"></i></i>').join('');
   }
   if(can('plans'))plans.paint();
   if(can('thread'))StarThread.paint(S,img);
   $('drumBtn').classList.toggle('goldenDrum',concert.golden());
   market.render();
   friends.render();
   fair.paint();
   scenery.paint(can('fair')?fair.view():null);
   TownLife.paint(S);
   TownCrowd.paint(S);
   wild?.paint();paintChip();
   villageFocus();
   // harvest button
   const all={};S.places.forEach(p=>{if(p)for(const [k,v] of Object.entries(ready(p)))all[k]=(all[k]||0)+v});
   const any=Object.values(all).reduce((a,b)=>a+b,0);
   $('harvestAll').hidden=!any;
   $('harvestAll').innerHTML=any?'모두 거두기 <b>+'+any+'</b>':'';
   renderGoal();
 }
 function costChips(cost){
   return '<div class="cost">'+Object.entries(cost).map(([k,v])=>{
     const have=S.res[k]||0;
     return '<span class="'+(have>=v?'ok':'short')+'">'+img(resGem(k))+'<b>'+Math.min(have,v)+'/'+v+'</b></span>';
   }).join('')+'</div>';
 }
 // A mission belongs to one address. Visiting an older village must not
 // credit a building (or charge for a meal) at the current story milestone.
 function hereTask(){
   const t=Seven.pending(S);
   return t?.town===TownJourney.current(S)?t:null
 }
 function fulfilled(t){
   return t.kind==='folk'?S.folk[t.i].st==='home':t.kind==='build'&&has(t.id)
 }
 function journal(town){
   if(!(Number.isInteger(town)&&town>=0&&town<7))town=TownJourney.latest(S);
   SevenJournal.open({S,art,img,sheet,save,toast,closeSheet,post,town,mission:missionSheet,start:post.open})
 }
 function missionSheet(){
   const t=Seven.pending(S);
   if(!t)return post.open();
   if(t.town!==TownJourney.current(S)&&!travel(t.town,true))return;
   const w=Seven.where(t.at-1),ready=fulfilled(t),lack=!ready&&!canPay(t.cost)&&lacking(t.cost);
   const about=ready?'벌써 준비해 뒀군요! 재료를 더 쓰지 않고 수첩에 남겨요.':
     t.kind==='folk'?FOLK[t.i].name+'에게 따뜻한 한 끼와 쉴 집을 마련해 주세요. 함께 살며 '+Object.keys(FOLK[t.i].make).map(resName).join('·')+' 재료를 모아 줄 거예요.':
     t.kind==='build'?BUILD[t.id].line:'이웃들과 마지막 한 끼를 나눠요. 우리 마을의 선물은 ‘'+Seven.gifts[t.town]+'’예요.';
   sheet('<section class="sevenTask"><small>'+(t.town+1)+'장 '+Seven.names[t.town]+' · 마을 미션 '+(t.task+1)+'/8</small>'+
     '<h2 id="sheetTitle">'+t.title+'</h2><div class="stScene">'+img(t.pic)+'<div><b>'+w.episodeName+'</b><p>'+about+'</p></div></div>'+
     (ready?'':costChips(t.cost))+
     (lack?'<button class="big green" data-act="work" data-res="'+lack+'">'+img(resGem(lack))+resName(lack)+' 모으기 · 자유 퍼즐</button>':
      '<button class="big green" data-act="finishTask" data-i="'+t.at+'">'+(ready?'수첩에 기록하기':t.title)+'</button>')+
     '<button class="mini" data-act="journal" data-i="'+t.town+'">마을 수첩</button> <button class="mini" data-act="close">마을 둘러보기</button></section>');
 }
 function finishTask(at){
   const t=hereTask();
   if(!t||t.at!==at)return;
   const ready=fulfilled(t);
   if(!ready){
     if(!canPay(t.cost))return missionSheet();
     if(t.kind==='meal')pay(t.cost);
     else if(t.kind==='build'){if(!build(t.id,-1,true))return}
     else if(!welcome(t.i,true))return;
   }
   S.seven.done[t.town]++;
   const before=S.level;
   S.level=Math.max(before,levelOf(life()));
   advance();save();render();
   const feast=t.kind==='meal',last=feast&&t.town===6;
   const line=feast?[
     '아기 구름이 식탁보 끝을 잡고 따라나섰어요. 돌문 너머로 작은 발자국이 이어져요.',
     '냥냥이가 조약돌을 주머니에 넣어 줬어요. 파도 소리가 나는 쪽으로 걸어갈까요?',
     '말랑이가 조개 등잔을 밝혔어요. 비구름이 내려앉은 고갯길도 이제 환해요.',
     '삐약이가 우산을 기울여 줬어요. 우산 끝에서 물방울이 떨어질 때마다 사과 향이 짙어져요.',
     '포근이가 잼병 뚜껑을 꼭 닫아 줬어요. 언덕 너머에서 갓 구운 빵 냄새가 나요.',
     '토실이가 아직 따뜻한 빵을 싸 줬어요. 멀리 등대가 눈을 깜빡여요.',
     '식탁에 작은 자리가 하나 더 생겼어요. 작은 별이 파란 의자 옆에서 기다려요.'
   ][t.town]:t.kind==='folk'?FOLK[t.i].thanks:
     ['우물가에 모여 물 한 모금씩 나눠 마셨어요.','','다음에 나무 그늘에서 만나기로 약속했어요.','',
      BUILD[t.id].name+' 앞에 첫 손님이 줄을 섰어요.','','정자에 앉으니 이웃들 노랫소리가 들려요.'][t.task];
   hero?.cheer();sound(feast?'win':'chirp');
   if(feast)celebrate(innerWidth/2,innerHeight*.36,150);
   sheet('<section class="sevenTask"><small>✦ '+Seven.names[t.town]+' · 마을 미션 '+(t.task+1)+'/8 완료</small>'+
     '<h2 id="sheetTitle">'+(feast?'선물 · '+Seven.gifts[t.town]:t.kind==='folk'?FOLK[t.i].name+'의 새집':BUILD[t.id].name+' 완성')+'</h2>'+
     '<div class="stScene">'+img(t.pic)+'<p>'+line+'</p></div>'+
     (before<S.level?'<p class="sub">마을 '+S.level+'단계 · '+LEVELS[S.level-1].name+'</p>':'')+
     (feast&&!last?'<button class="big green" data-act="departTask" data-i="'+(t.town+1)+'">'+Seven.names[t.town+1]+' 여행하기 ›</button>':
     '<button class="big green" data-act="post">'+(last?'다 함께 식탁에 앉기':'다음 편지 읽기')+' ›</button>')+
     '<button class="mini" data-act="journal" data-i="'+t.town+'">마을 수첩</button> <button class="mini" data-act="close">더 머물기</button></section>');
 }
 function renderGoal(){
   const g=nextGoal(),el=$('goal');
   const t=hereTask();
   if(t){
     el.innerHTML='<div class="thisJob">'+img(t.pic)+'<div class="goalHead"><b>마을 미션 '+(t.task+1)+'/8</b></div><button class="big green" data-act="post">'+(fulfilled(t)?'수첩에 기록':t.title)+'</button></div>';
     return
   }
   if(!S.post.cleared&&!can('build')&&!can('work')){
     el.innerHTML='<div class="firstWish">'+img('grove1')+'<b>우물 안에서 파닥파닥 소리가 나요!</b></div>';return
   }
   let btn='';
   if(g.kind==='guide')btn='<button class="big green" data-act="guide" data-i="'+g.i+'">이야기 듣기</button>';
   else if(g.kind==='done'||g.kind==='work')btn='<button class="big green" data-act="work">일터로 가기</button>';
   else if(canPay(g.cost)){
     btn=g.kind==='folk'?'<button class="big green glow" data-act="welcome" data-i="'+g.i+'">맞이하기</button>':
       g.kind==='upgrade'?'<button class="big green glow" data-act="upgrade" data-i="'+g.i+'">키우기</button>':
       '<button class="big green glow" data-act="buildNow" data-id="'+g.id+'">짓기</button>';
   }else{
     const lack=lacking(g.cost);
     btn='<button class="big green" data-act="work" data-res="'+lack+'">'+img(resGem(lack))+resName(lack)+' 모으러 가기</button>';
   }
   if(!can('work')&&g.cost&&!canPay(g.cost)){
     el.innerHTML='<div class="firstWish">'+img(g.kind==='folk'?FOLK[g.i].home:'grove1')+'<b>'+(g.kind==='folk'?FOLK[g.i].name+'의 집을 지을 재료를 모아요!':'편지를 따라가며 재료를 모아요!')+'</b></div>';return
   }
   const picture=g.kind==='build'?BUILD[g.id].art[0]:g.kind==='folk'?FOLK[g.i].home:'guide0';
   el.innerHTML='<div class="thisJob">'+img(picture)+'<div class="goalHead"><b>'+g.title+'</b>'+
     (g.cost&&!canPay(g.cost)?costChips(g.cost):'')+'</div>'+btn+'</div>';
 }
 function pop(i){
   const el=document.querySelector('.lot[data-i="'+i+'"]');
   if(!el)return;
   if(hero){const pl=PLACES[i];hero.visit(pl.x,pl.y,null)}
   el.animate?.([{transform:'translate(-50%,-100%) scale(.2)',opacity:0},{transform:'translate(-50%,-100%) scale(1.15)',opacity:1,offset:.6},{transform:'translate(-50%,-100%) scale(1)'}],{duration:calm.matches?1:520,easing:'ease-out'});
   const r=el.getBoundingClientRect();celebrate(r.left+r.width/2,r.top+r.height/2,r.width);
 }
 function celebrate(x,y,s){if(!calm.matches)try{Juice.celebrate(x,y,s)}catch{}}
 function flyGains(g,fromEl){
   if(calm.matches||$('resBar').hidden)return;
   const from=fromEl?.getBoundingClientRect?.()||{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
   Object.keys(g).forEach((k,j)=>{
     const to=document.querySelector('.res[data-res="'+k+'"]')?.getBoundingClientRect();if(!to)return;
     const f=document.createElement('img');f.src=art(resGem(k));f.className='fly';
     f.style.left=(from.left+from.width/2)+'px';f.style.top=(from.top+from.height/2)+'px';
     document.body.append(f);
     f.animate([{transform:'translate(-50%,-50%) scale(.6)'},{transform:'translate(calc(-50% + '+(to.left+to.width/2-from.left-from.width/2)+'px),calc(-50% + '+(to.top+to.height/2-from.top-from.height/2)+'px)) scale(.9)'}],
       {duration:620,delay:j*70,easing:'cubic-bezier(.5,-.3,.6,1)',fill:'forwards'}).onfinish=()=>f.remove();
   });
 }

 // ---------------------------------------------------------------- sheets
 const dlg=$('sheet');
 function sheet(html){
   hero?.cancelInput();
   dlg.innerHTML='<div class="sheetBody"><button class="x" data-act="close" aria-label="닫기">×</button>'+html+'</div>';
   dlg.querySelectorAll('[data-act],[data-fair]').forEach(el=>{
     const gate=gates[el.dataset.act]||el.dataset.fair;
     if(gate&&['friends','fair','concert','plans','garden','market','classic','album','folk','moon','flight','drum'].includes(gate)&&!can(gate))el.hidden=true
   });
   const locked=!!dlg.querySelector('[data-locked]');
   dlg.querySelector('.x').hidden=locked;
   if(!dlg.open)dlg.showModal();
   dlg.querySelector('.sheetBody').animate?.([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:calm.matches?1:180,easing:'ease-out'});
 }
 function closeSheet(){if(dlg.open)dlg.close()}
 function dismissSheet(){
   const level=!!dlg.querySelector('.levelUp');
   closeSheet();
   if(level){advance();render()}
 }
 dlg.addEventListener('cancel',e=>{e.preventDefault();if(!dlg.querySelector('[data-locked]'))dismissSheet()});
 dlg.addEventListener('click',e=>{if(e.target===dlg&&!dlg.querySelector('[data-locked]'))dismissSheet()});
 let talkQueue=null;
 function talk(lines,done,last='다음'){
   talkQueue={lines:lines.slice(),done,last};nextLine();
 }
 function nextLine(){
   const q=talkQueue;if(!q)return;
   const line=q.lines.shift();
   if(!line){talkQueue=null;closeSheet();q.done&&q.done();return}
   const [face,name,text]=line;
   sheet('<div class="talk" data-locked>'+img(face,'face')+'<div><b id="sheetTitle">'+name+'</b><p>'+text+'</p></div></div>'+
     '<button class="big green" data-act="talkNext">'+(q.lines.length?'다음':q.last)+'</button>');
   sound('page');
 }
 function buildMenu(lot){
   const here=PLACES[lot];
   const ids=Object.keys(BUILD).filter(id=>unlocked(id)&&(!isDecor(id)||can('garden'))&&(!here||here.big!==isDecor(id)));
   const rows=ids.map(id=>{
     const b=BUILD[id],ok=unlocked(id),done=!isDecor(id)&&has(id);
     const why=!ok?(b.by!=null?'나그네 '+subject(FOLK[b.by].name)+' 이웃이 되면':b.guide?subject(GUIDES[b.guide].name)+' 찾아오면':'마을 단계 '+(b.level||1)+'에서'):'';
     const make=Object.entries(b.make||{}).map(([k,v])=>img(resGem(k))+'+'+v+'/시간').join(' ');
     return '<div class="card'+(ok&&!done?'':' dim')+'">'+img(b.art[0],'thumb')+'<div><b>'+Blueprints.rank(id)+b.name+'</b><small>'+b.line+'</small>'+
       '<small class="meta">생기 +'+b.life+(make?' · '+make:'')+'</small>'+(ok&&!done?costChips(b.cost[0]):'')+'</div>'+
       (done?'<span class="tag">지었어요</span>':ok?'<button class="mini green" data-i="'+(here?lot:-1)+'" data-act="buildNow" data-id="'+id+'"'+(canPay(b.cost[0])?'':' disabled')+'>짓기</button>':'<span class="tag">'+why+'</span>')+'</div>';
   });
   sheet('<h2 id="sheetTitle">'+(here?here.big?'이 자리에 지을 건물':'이 자리에 놓을 장식':'무엇을 지을까요?')+'</h2><p class="sub">빈터의 +를 누르면 원하는 자리에 지어요. 지은 뒤에도 옮길 수 있어요.</p>'+ (can('plans')?plans.link():'')+'<div class="cards">'+(rows.join('')||'<p>마을이 자라면 이 자리에 놓을 장식이 생겨요.</p>')+'</div>');
 }
 function placeSheet(i){
   const p=S.places[i];
   if(!p)return buildMenu();
   const r=ready(p),got=Object.keys(r).length?harvestOne(i):null;
   if(got){save();sound('sale');flyGains(got,document.querySelector('.lot[data-i="'+i+'"]'));render()}
   if(p.home!=null){
     const f=FOLK[p.home];
     sheet('<div class="talk">'+img(f.home,'face home')+'<div><b id="sheetTitle">'+f.name+'네 집</b><p>'+f.kind+' '+f.name+' · '+f.thanks+'</p>'+
       '<small class="meta">'+Object.entries(f.make).map(([k,v])=>img(resGem(k))+resName(k)+' +'+v+'/시간').join(' ')+'</small></div></div>'+
       (got?'<p class="gotLine">거두었어요 · '+gainText(got)+'</p>':'')+garden.button(i)+'<button class="big berry" data-act="friends" data-i="'+p.home+'">단짝 수첩 열기</button><button class="big green" data-act="close">좋아요</button>');
     return;
   }
   const b=BUILD[p.b],lv=p.lv||1,more=b.cost.length>lv;
   const make=Object.entries(b.make||{}).map(([k,v])=>img(resGem(k))+resName(k)+' +'+(v*lv)+'/시간').join(' ');
   sheet('<div class="talk">'+img(S.heaven&&b.heaven?b.heaven:b.art[Math.min(lv,b.art.length)-1],'face')+'<div><b id="sheetTitle">'+Blueprints.rank(p.b)+b.name+(b.cost.length>1?' · '+lv+'단계':'')+'</b><p>'+b.line+'</p>'+
     '<small class="meta">생기 +'+(b.life*lv)+(make?' · '+make:'')+'</small></div></div>'+(got?'<p class="gotLine">거두었어요 · '+gainText(got)+'</p>':'')+
     market.button(p)+garden.button(i)+
     (more?'<h3>'+(lv+1)+'단계로 키우기</h3>'+costChips(b.cost[lv])+'<button class="big green" data-act="upgrade" data-i="'+i+'"'+(canPay(b.cost[lv])?'':' disabled')+'>키우기</button>':'<button class="big green" data-act="close">좋아요</button>'));
 }
 function welcomeSheet(i){
   const f=FOLK[i];
   sheet('<div class="talk">'+'<i class="sprite big" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i><div><b id="sheetTitle">나그네 '+f.kind+' '+f.name+'</b><p>'+f.arrive+'</p></div></div>'+
     '<h3>먹을 것</h3>'+costChips(f.need)+'<h3>쉴 집 짓기</h3>'+costChips(f.house)+
     '<p class="sub">맞이하면 '+subject(f.name)+' 이웃이 되어 '+Object.keys(f.make).map(resName).join('·')+' 재료를 매시간 모아 줘요.</p>'+
     (canPay(sum(f.need,f.house))?'<button class="big green glow" data-act="welcome" data-i="'+i+'">맞이하기</button>':
       '<button class="big green" data-act="work" data-res="'+lacking(sum(f.need,f.house))+'">'+resName(lacking(sum(f.need,f.house)))+' 모으러 가기</button>'));
   sound('hello');
 }
 function folkSheet(){
   const rows=FOLK.map((f,i)=>{
     const st=S.folk[i].st;
     return '<div class="card'+(st==='home'?'':' dim')+'">'+(st==='home'?img(f.home,'thumb'):'<i class="sprite thumb" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i>')+
       '<div><b>'+(st==='away'?'아직 오지 않은 나그네':f.kind+' '+f.name)+'</b><small>'+(st==='home'?f.thanks:st==='waiting'?f.arrive:'마을 단계 '+f.level+' 무렵 찾아와요.')+'</small></div>'+
       (st==='waiting'?'<button class="mini green" data-act="welcome" data-i="'+i+'">맞이하기</button>':st==='home'?'<button class="mini" data-act="friends" data-i="'+i+'">♥ 만나기</button>':'')+'</div>';
   }).join('');
   sheet('<h2 id="sheetTitle">나그네와 이웃</h2><button class="friendLink" data-act="friends">'+img('guide0')+'단짝 수첩 · 우정 ♥ '+friends.total()+' ›</button><p class="sub">“나그네를 대접하기를 잊지 말라.” 지친 이를 먹이고 집을 지어 주면 이웃이 되어 마을을 함께 가꿔요.</p><div class="cards">'+rows+'</div>');
 }
 function workSheet(prefer){
   const order=SITES.slice().sort((a,b)=>(b.res===prefer)-(a.res===prefer));
   sheet('<h2 id="sheetTitle">어디로 일하러 갈까요?</h2><p class="sub">퍼즐에서 맞춘 재료를 모두 가져와요. 고른 일터의 재료는 두 배!</p>'+trailLink()+'<div class="sites">'+
     order.map(s=>'<button class="site'+(s.res===prefer?' pick':'')+'" data-act="go" data-res="'+s.res+'">'+img(resGem(s.res))+'<b>'+s.name+'</b><small>'+resName(s.res)+' ×2 · 가진 것 '+(S.res[s.res]||0)+'</small></button>').join('')+'</div>');
 }
 function levelsSheet(){
   const L=life();
   sheet('<h2 id="sheetTitle">마을이 자라는 길</h2><p class="sub">건물과 이웃이 늘면 생기가 올라요. 지금 생기 '+L+'</p><ol class="levels">'+
     LEVELS.map((l,i)=>'<li class="'+(S.level>i+1?'past':S.level===i+1?'now':'')+'"><b>'+(i+1)+'. '+l.name+'</b><small>'+(i===9?'생명나무 동산을 지으면':'생기 '+l.life)+'</small></li>').join('')+'</ol>');
 }
 function upgradesSheet(note=''){
   sheet(HavenUpgrades.sheet(S,img,note));
 }
 function settingsSheet(){
   sheet('<h2 id="sheetTitle">설정</h2><div class="settings">'+
     '<button class="mini '+(S.sound?'green':'')+'" data-act="toggle" data-key="sound">효과음 '+(S.sound?'켜짐':'꺼짐')+'</button>'+
     '<button class="mini '+(S.music?'green':'')+'" data-act="toggle" data-key="music">배경 음악 '+(S.music?'켜짐':'꺼짐')+'</button>'+
     '<button class="mini '+(village3d?'green':'')+'" data-act="view3d">3D 마을 '+(village3d?'켜짐':'꺼짐')+'</button></div>'+
     '<p class="sub">'+(temporary?'이 마을은 저장되지 않아요.':unsaved?messages[unsaved]:active.id+'번 여행에 자동 저장돼요.')+'</p>'+
     '<button class="mini" data-act="help">게임 방법</button> <button class="mini" data-act="story">처음 이야기 다시 보기</button><br><br>'+
     '<a class="mini" href="../#games">드림모아 게임 목록으로</a> <button class="mini" data-act="slots">저장 칸 관리</button>');
 }
 function helpSheet(){
   if(!can('classic'))return sheet('<h2 id="sheetTitle">처음 만나는 마을</h2><div class="help">'+
     '<p>'+img('gem-apple')+'<b>퍼즐</b> · 이웃한 조각을 서로 바꿔 같은 모양 셋을 한 줄로 맞춰요.</p>'+
     '<p>'+img('grove1')+'<b>마을</b> · 모은 재료로 우물을 짓고 토끼 토실이가 쉴 집을 마련해요. 드림이를 움직이려면 땅을 눌러 보세요.</p>'+
     '<p>'+img('goods2')+'<b>가방</b> · 얼어붙은 편지를 녹이면 가방이 생겨요. 도와준 친구가 늘면 할 수 있는 일도 늘어요.</p></div>');

   sheet('<h2 id="sheetTitle">게임 방법</h2><div class="help">'+
     '<p>'+img('gem-plank')+'<b>일터로</b> · 퍼즐에서 같은 재료 셋을 한 줄로 맞춰요. 맞춘 재료는 전부 가져와요. 고른 일터의 재료는 두 배예요. 넷을 맞추면 줄무늬, 다섯이면 무지개 조각! 손길을 다 쓰면 <b>마무리 축복</b>으로 남은 특수 조각이 한꺼번에 터져요. 실패는 없어요.</p>'+
     '<p>'+img('goods2')+'<b>소망을 잇는 편지</b> · 아래쪽 금빛 버튼으로 친구의 부탁을 들어 보세요. 한 곳의 이야기를 마치면 우표가 남아요. 일곱 마을에서 선물을 모아 함께 식탁에 앉으면 무한 여정이 열려요.</p>'+
     '<p>'+img('landmark1')+'<b>건물 뽑기</b> · 짓기에서 도면을 뽑아 하늘 마을에 세워요. 무한 여정에서만 별가루를 모아 전설과 초월에 도전할 수 있어요.</p>'+
     '<p>'+img('festival0')+'<b>퍼즐 도전</b> · 별빛 길은 얼음과 편지, 불꽃 길은 연달아 터지는 폭죽, 구름 바다에는 잠꾸러기 고래가 기다려요. 세 길을 따로 시작할 수 있어요. 별을 모으면 장터의 마을 사업이 열려요.</p>'+
     '<p>'+img('landmark3')+'<b>소망별 축제</b> · 지도 오른쪽 아래 초대장을 열어요. 편지마다 원하는 목표를 골라 등불을 켜세요. 등불 수첩에서 보너스를 바꾸고 마을의 계절도 골라요. 반짝이는 소망별까지 걸어가면 선물을 받아요.</p>'+
     '<p>'+img('guide0')+'<b>단짝 수첩</b> · 몽실과 먼저 이야기를 나눠 보세요. 함께 걷는 단짝마다 도구나 불꽃북 충전, 선물처럼 서로 다른 도움을 줘요.</p>'+
     '<p>'+img('festival2')+'<b>달빛 야시장</b> · 손님이 원하는 간식을 살펴보고, 한 번에 몇 개씩 만들지 정해요. 재료가 남으면 화덕을 한 번 더 쓸 수 있어요.</p>'+
     '<p>'+img('festival1')+'<b>별똥별 소풍</b> · 열기구로 별을 모아 별자리를 이어요. 소풍 선물은 마을로 배달돼요.</p>'+
     '<p>'+img('drum')+'<b>불꽃북</b> · 조각을 맞추면 한 칸, 연쇄나 특수 조각까지 터지면 최대 세 칸씩 차요. 8칸을 채운 뒤 북을 누르고 세 곳을 찍으면 손길을 쓰지 않고 십자 모양으로 터져요.</p>'+
     '<p>'+img('goods0')+'<b>장터</b> · 가게에서 만든 상품을 진열하면 이웃이 사 가요. 주문에 쓸 상품은 보관하세요. 가게 옆에 주인집이나 장식을 놓으면 판매 금액이 올라요.</p>'+
     '<p>'+img('tool0')+'<b>도구 상자</b> · 퍼즐 도구를 하나씩 모아요. 네 가지는 편지로 받고, 다섯 가지는 금화나 뽑기권으로 뽑아요. 이미 가진 도구는 다시 나오지 않아요. 퍼즐에는 2개, 도구 주머니를 사면 3개까지 챙겨 가요. 뽑기권은 하루 일거리를 모두 마치거나, 황무지를 6곳과 18곳 가꾸거나, 마을이 3·5·7단계가 되면 받아요.</p>'+
     '<p>'+img(resGem('water'))+'<b>황무지 가꾸기</b> · 돌무더기, 그루터기, 가시덤불, 갈라진 밭, 부서진 수레를 누르면 드림이가 걸어가 물 2개로 가꿔요. 재료를 얻고 그 자리는 꽃밭이나 쉼터로 바뀌어요. 마을 단계가 오르거나 가까이에 초록이 생기면 무너진 이웃집도 되살아나요.</p>'+
     '<p>'+img('guide1')+'<b>마을 장부</b> · 마을이 얼마나 초록이 됐는지, 한 시간에 얼마나 버는지 볼 수 있어요. 날마다 일거리 세 가지를 마치면 금화를 받아요.</p>'+
     '<p>'+img('grove1')+'<b>짓기</b> · 재료로 우물, 나무, 가게, 장식을 지어요. 지은 건물은 매시간 재료를 모아 줘요. 건물을 누르면 거두거나 키울 수 있어요.</p>'+
     '<p>'+img('buddy0')+'<b>나그네</b> · 마을 어귀에 지친 동물이 찾아와요. 먹을 것과 집을 마련해 주면 이웃이 되고, 새 가게를 열 수 있어요.</p>'+
     '<p>'+img('tile2')+'<b>생기</b> · 건물과 이웃이 늘면 생기가 올라 땅이 푸르러지고 새 땅이 열려요. 열 번째 단계는 천국 같은 마을이에요.</p>'+
     '<p>'+img('goods2')+'<b>마을 여행</b> · 한 마을에 네 챕터가 있어요. 가방 속 마을 수첩에서 에피소드를 찾아보세요. 이웃을 맞이하고 건물을 짓고 함께 식탁을 차리면 다음 장이 열려요. 지도에서 마을 여행을 열면 예전 집과 이웃을 다시 만나요. 재료와 금화는 가지고 다녀요.</p>'+
     '<p>'+img('hero')+'<b>드림이 걷기</b> · 땅을 누르면 그리로 걸어가고, 꾹 누른 채 밀면 마음대로 움직여요. 키보드 화살표도 돼요. 건물 앞을 지나가면 만든 재료를 저절로 거둬요. 몽실을 누르면 다음 할 일을 알려 줘요.</p>'+
     '<p>'+img('drum')+'<b>북 치기</b> · 왼쪽 아래 북 버튼을 누르고 화면을 톡톡 두드리면 드림이가 북을 쳐요. 마을 모두가 춤추고, 한 시간에 한 번 열여섯 번을 치면 건물마다 30분 치 재료가 바로 모여요.</p>'+
     '<p>'+img('guide0')+'<b>지금 할 일</b> · 아래 카드가 늘 다음에 할 일을 알려 줘요. 버튼 하나만 누르면 돼요.</p></div>'+
     '<button class="big green" data-act="close">알겠어요</button>');
 }

 // ---------------------------------------------------------------- toast
 let toastTimer=0;
 function toast(text,ms=2600){
   const t=$('toast');t.textContent=text;t.classList.add('show');
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),ms);
 }

 // ---------------------------------------------------------------- work
 const classicStars=()=>S.trail.reduce((n,x)=>n+x,0);
 const stars=()=>classicStars()+(S.post?.stars||0);
 const pathOffset=id=>12*Math.floor(id/12);
 const firstGift=id=>[12,20,24][pathOffset(id)/12];
 const unlockedStage=id=>id%12===0||!!S.trail[id-1];
 function trailLink(){
   if(!can('classic'))return '';
   const next=HavenWork.challenges.slice(12,24).find(s=>!S.trail[s.id]);
   return post.link()+'<button class="trailLink skyLink" data-act="journey" data-path="24">'+img('deco11')+'<span><b>구름 바다 · 새 퍼즐</b><small>떠다니는 꼬마 고래를 깨워요!</small></span> ›</button><button class="trailLink fireLink" data-act="journey" data-path="12">'+img('drum')+'<span><b>불꽃 길 · 고난도 퍼즐</b><small>'+(next?'다음은 '+(next.id-11)+'길, '+next.name:'열두 곳의 폭죽이 모두 빛나요!')+'</small></span><strong>★ '+stars()+'</strong> ›</button>';
 }
 function journey(selected,path){
   const offset=Number.isInteger(selected)?pathOffset(selected):[0,12,24].includes(path)?path:S.puzzlePath;
   const fire=offset===12,sky=offset===24;
   const stages=HavenWork.challenges.slice(offset,offset+12);
   const current=stages.find(s=>!S.trail[s.id])??stages.at(-1);
   const stage=stages.find(s=>s.id===selected&&unlockedStage(s.id))||current;
   const nodes=stages.map(s=>{
     const n=S.trail[s.id]||0,num=s.id-offset+1,active=stage.id===s.id,locked=!unlockedStage(s.id);
     return '<button data-act="journey" data-i="'+s.id+'" aria-label="'+num+'길 '+s.name+' · 별 '+n+'개" aria-pressed="'+active+'"'+(locked?' disabled':'')+'>'+
       img(resGem(s.res))+'<b>'+num+'</b><small>'+(locked?'잠김':n?'★'.repeat(n)+'☆'.repeat(3-n):'도전')+'</small></button>';
   }).join('');
   const tab=(id,title)=>'<button data-act="journey" data-path="'+id+'" aria-pressed="'+(offset===id)+'">'+title+
     '<small>★ '+S.trail.slice(id,id+12).reduce((n,x)=>n+x,0)+' / 36</small></button>';
   sheet('<div class="trail'+(fire?' fireTrail':sky?' skyTrail':'')+'"><h2 id="sheetTitle">퍼즐 도전 <em>★ '+classicStars()+' / 108</em></h2>'+
     '<button class="postBack" data-act="post">‹ 편지로 돌아가기</button>'+
     '<nav class="pathSwitch">'+tab(0,'별빛 길')+tab(12,'불꽃 길')+tab(24,'구름 바다')+'</nav>'+
     '<p class="sub">'+(sky?'구름을 하나도 못 걷으면 점선 칸에 구름이 생겨요.':fire?'고난도 · 빨간 폭죽을 터뜨리면 상하좌우로 불꽃이 번져요.':'도전에 실패해도 모은 재료는 전부 가져가요.')+'</p>'+
     '<div class="trailGrid">'+nodes+'</div>'+
     '<section><b>'+ (stage.id-offset+1)+'길 · '+stage.name+'</b><strong>'+stage.goal+'</strong><p>'+stage.tip+'</p></section>'+
     '<small>손길 2번을 남기면 ★★, 4번을 남기면 ★★★</small>'+
     '<button class="big '+(fire?'berry':sky?'blue':'green')+'" data-act="challenge" data-i="'+stage.id+'">'+stage.moves+'번 안에 도전'+(S.trail[stage.id]?'':' · 첫 성공 '+img('coin')+' '+firstGift(stage.id))+'</button></div>');
 }
 // The packing table comes first whenever there is a choice to make or a new
 // tool to show. Closing it leaves Dream in the village.
 let packing=null;
 function toolSheet(won=null){
   const starting=!!packing;
   sheet(HavenToolbox.sheet(S,{img,won,starting,stage:packing?.stage,goal:packing?.goal}));
   HavenToolbox.see(S);save()
 }
 function award(n,why){
   if(HavenToolbox.ticket(S,n))setTimeout(()=>{if(!$('village').hidden)toast('도구 뽑기권을 받았어요 · '+why+' · 가방의 도구 상자에서 뽑아요!',3400)},1500)
 }
 function goWork(res,challenge,stage=null,ready=false){
   if(stage){
     if(Seven.pending(S))return missionSheet();
     const town=Seven.where(stage.post.n).town;
     if(town!==TownPlan.page&&!travel(town,true))return;
   }
   if(!ready&&HavenToolbox.asks(S,stage)){
     const site=SITES.find(s=>s.res===res)||SITES[0],plan=stage||HavenWork.challenges[challenge];
     packing={res,challenge,stage,goal:plan?plan.goal:site.name+' · '+resName(site.res)+' 두 배'};
     if(!$('work').hidden){$('work').hidden=true;$('village').hidden=false;Sounds.scene('town',0);render()}
     return toolSheet()
   }
   packing=null;
   hero?.cancelInput();
   closeSheet();clearTimeout(toastTimer);$('toast').classList.remove('show');hero?.drum(false);
   const site=SITES.find(s=>s.res===res)||SITES[0];
   $('village').hidden=true;$('work').hidden=false;
   Sounds.scene('puzzle');
   const partner=can('friends')?friends.partner():null;
   HavenWork.start({site,res:RES,sound,celebrate,challenge,
     helpers:{moves:HavenUpgrades.level(S,'moves'),tools:HavenUpgrades.level(S,'tools'),sparkle:HavenUpgrades.level(S,'sparkle')},
     tools:HavenToolbox.packed(S,stage),
     coins:n=>{S.market.coins+=n;save()},
     partner,stage,img,preview:stage&&post.preview,guest:can('concert')?concert.guest():null,golden:can('concert')&&concert.golden(),
     festivalBonus:(g,r)=>[can('fair')&&fair.bonus(g,r),can('friends')&&friends.reward(g,r)?.line,can('plans')&&Blueprints.reward(S,g,r)].filter(Boolean).join('\n'),
     rewardText:stage&&!can('market')?'':stage?'금화 +'+stage.post.reward:Number.isInteger(challenge)&&!S.trail[challenge]?'첫 성공 선물 · 금화 '+firstGift(challenge)+'개':'',
     collect:(gains,result)=>{
     const earned=Object.values(gains).reduce((a,b)=>a+b,0);
     fair.round(gains,result);
     if(can("friends")&&(earned>=24||result?.won))friends.onRound(gains,result);
     if(can("plans"))Blueprints.reward(S,gains,result,true);
     let n=0;for(const [k,v] of Object.entries(gains)){S.res[k]=(S.res[k]||0)+v;n+=v}
     if(stage){
       const first=S.post.cleared===0;
       IslandPost.record(S,stage,result);
       // The first letter always supplies the missing materials for the well.
       if(first&&S.post.cleared===1&&!has('well')){
         for(const [id,n] of Object.entries(BUILD.well.cost[0]))S.res[id]=Math.max(n,S.res[id]||0);
       }
     }
     else if(result?.won){
       if(!S.trail[challenge])S.market.coins+=firstGift(challenge);
       S.trail[challenge]=Math.max(S.trail[challenge]||0,result.stars);
     }
     if(earned>=24||result?.won)market.newDay();
     if(n>0){S.stats.works++;S.stats.gathered+=n}
     if(earned>=12||result?.won)count('puzzle');
     const encore=can("concert")&&concert.encore(result);
     const message=can("thread")&&StarThread.collect(S,result,site.res,resName);
     save();
     return [message,encore&&encore.name+' 앙코르 · 금화 +5'+(encore.first?' · 금빛 실 +1':'')+(encore.final?' · 황금 불꽃북 획득!':'')].filter(Boolean).join(' / ');
     },
     done:(gains,result)=>{
     const n=Object.values(gains).reduce((a,b)=>a+b,0);
     if(result?.retry)return stage?post.start(stage.post.n):goWork(res,challenge);
     if(stage&&result?.won&&result.next&&post.proceed(stage.post.n+1))return;
     const continuePost=stage?result.next||S.post.cleared===1080&&!S.post.ending:result.next&&result.won&&(challenge+1)%12===0;
     if(!stage&&result?.next&&result.won&&(challenge+1)%12!==0){
       const next=HavenWork.challenges[challenge+1];
       return goWork(next.res,next.id);
     }
     $('work').hidden=true;$('village').hidden=false;
     Sounds.scene('town',S.heaven?0:S.level>=7?0:0);
     render();
     if(result.stamp&&stage?.post.step===4&&stage.post.chapter<216)return post.card(stage.post.chapter);
     if(continuePost)return post.open();
     if(n)setTimeout(()=>flyGains(gains,$('goal')),120);
     advance();render();
   }});
   if(partner){
     const perk={tool:'도구 +1',beat:'불꽃북 +2',gift:'재료 선물'};
     const tag=document.createElement('div');
     tag.className='partnerHello';
     tag.innerHTML=partner.face+'<b>'+partner.name+' · '+perk[partner.boost]+'</b>';
     $('work').append(tag);
     setTimeout(()=>tag.remove(),2600);
   }
 }

 // ---------------------------------------------------------------- input
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-act]');if(!b||!S&&b.dataset.act!=='close')return;
   // Things on the map: Dream walks over first, then it happens.
   if(hero&&b.dataset.x&&b.closest('#map')){
     sound('tap');
     const a=b.dataset.act,greet=a==='welcome'||a==='guide'||a==='shep';
     hero.visit(+b.dataset.x,+b.dataset.y,()=>act(b,true),greet);
     return;
   }
   act(b);
 });
 function act(b,quiet){
   const a=b.dataset.act,i=Number(b.dataset.i);
   if(gates[a]&&!can(gates[a]))return;
   if(!quiet&&a!=='talkNext')sound('tap');
   switch(a){
     case 'close':dismissSheet();break;
     case 'closeLevel':closeSheet();advance();render();break;
     case 'talkNext':nextLine();break;
     case 'work':b.dataset.res?goWork(b.dataset.res):workSheet(lacking(nextGoal().cost||{}));break;
     case 'satchel':openSatchel();break;
     case 'journal':journal(Number.isInteger(i)?i:TownPlan.page);break;
     case 'finishTask':if(b.isConnected)finishTask(i);break;
     case 'departTask':if(b.isConnected&&i===TownJourney.latest(S))travel(i);break;
     case 'townAtlas':townAtlas.open();break;
     case 'townSpring':{
       const here=TownPlan.page;
       if(here<7)journal(here);
       else if(here<216)post.card(here);
       else {const past=S.post.recent.findIndex(p=>p.chapter===here);if(past>=0)post.card(216+past);else townAtlas.open()}
       break
     }
     case 'post':post.open();break;
     case 'concert':concert.act(b,i,post);break;
     case 'postbook':post.album(i);break;
     case 'postcard':post.card(i);break;
     case 'stitch':
     case 'threadPin':
       if(b.isConnected&&(a==='stitch'?StarThread.stitch(S,i):StarThread.pin(S,i))){
         save();render();post.card(Math.floor(i/2));
         if(a==='stitch')dlg.querySelector('.threadCard')?.classList.add('freshStitch');
       }
       break;
     case 'ending':post.ending(i);if(i===Seven.ending.length&&!travel(TownJourney.latest(S)))render();break;
     case 'island':if(b.isConnected)post.start(i);break;
     case 'route':post.choose(i);showLetter($('postGo'),S.post);break;
     case 'blueprints':plans.open();break;
     case 'journey':journey(i,Number(b.dataset.path));break;
     case 'challenge':{const st=HavenWork.challenges[i];if(st&&unlockedStage(i)){S.puzzlePath=pathOffset(i);save();goWork(st.res,i)}break}
     case 'garden':garden.open(i);break;
     case 'market':market.open();break;
     case 'go':goWork(b.dataset.res);break;
     case 'build':buildMenu();break;
     case 'buildNow':build(b.dataset.id,i);break;
     case 'lot':buildMenu(i);break;
     case 'place':placeSheet(i);break;
     case 'upgrade':upgrade(i);break;
     case 'welcome':if(b.closest('#sheet'))welcome(i);else welcomeSheet(i);break;
     case 'guide':guideVisit(i);break;
     case 'folk':folkSheet();break;
     case 'friends':friends.open(Number.isInteger(i)?i:undefined);break;
     case 'fair':fair.hub();break;
     case 'harvest':harvestAll(b);break;
     case 'levels':levelsSheet();break;
     case 'settings':settingsSheet();break;
     case 'help':helpSheet();break;
     case 'story':talk(STORY.opening,()=>render(),'시작하기');break;
     case 'toggle':S[b.dataset.key]=!S[b.dataset.key];save();applySound();settingsSheet();break;
     case 'wild':wild?.work(i);break;
     case 'ledger':ledgerSheet();break;
     case 'jobClaim':{
       const n=HavenLedger.claim(S,can,b.dataset.key);if(!n)break;
       const all=S.daily.got.length===S.daily.jobs.length&&HavenToolbox.ticket(S);
       save();sound('win');celebrate(innerWidth/2,innerHeight*.35,90);render();ledgerSheet('금화 +'+n+'! 모두 '+S.market.coins+(all?' · 도구 뽑기권 +1':''));break
     }
     case 'toolbox':packing=null;toolSheet();break;
     case 'toolPick':
       if(HavenToolbox.toggle(S,b.dataset.key,packing?.stage)){
         const from=[dlg.scrollTop,dlg.firstElementChild?.scrollTop||0];
         save();sound('make');toolSheet();
         dlg.scrollTop=from[0];if(dlg.firstElementChild)dlg.firstElementChild.scrollTop=from[1]
       }
       break;
     case 'toolStart':if(packing){const w=packing;goWork(w.res,w.challenge,w.stage,true)}break;
     case 'toolDraw':{
       const key=HavenToolbox.draw(S);if(!key)break;
       save();sound('win');toolSheet(key);celebrate(innerWidth/2,innerHeight*.3,140);render();break
     }
     case 'grow':packing=null;upgradesSheet();break;
     case 'growBuy':{
       const key=b.dataset.key,u=HavenUpgrades.LIST.find(x=>x.key===key);
       if(u&&HavenUpgrades.buy(S,key)){
         save();sound('build');celebrate(innerWidth/2,innerHeight*.4,120);render();
         upgradesSheet(u.name+' '+HavenUpgrades.level(S,key)+'단계! '+u.line(HavenUpgrades.level(S,key)))
       }
       break
     }
     case 'view3d':{
       const on=!village3d;
       try{localStorage.setItem('somang.view',on?'3d':'flat')}catch{}
       view3d(on);settingsSheet();
       if(on&&!village3d)toast('이 기기에서는 3D 마을을 그릴 수 없어요.',2400);
       break
     }
     case 'shep':shepTalk();break;
     case 'drum':if(hero)hero.drum(!hero.drumming);break;
     case 'slots':slotMenu();break;
   }
 }
 // 몽실 always knows what comes next.
 function shepTalk(){
   const g=nextGoal();
   const p=S.post,cloud=p.branch===1?'깃털을':'북채를';
   const voice=[
     '쉿, 들었어? 우물 쪽이야. 같이 보러 갈래?',
     '편지 날개가 차가워. 파란 실은 내가 풀어 볼게.',
     '아직 누가 아래에 있나 봐. 귀를 기울여 봐.',
     '아기 구름이 '+cloud+' 꼭 쥐고 있네. 사과 반쪽 줄까?',
     '저기, 내 옆에 폭신한 자리를 하나 더 만들자.',
     '쉿, 아기 구름이 잠들었어. 이 발자국은 누구 걸까?'
   ][p.cleared];
   const say=voice||(g.kind==='done'?'천국 같은 마을이 됐어. 고마워, 드림!':g.kind==='work'?'일터에 가서 재료를 모아 오자!':'다음엔 「'+g.title+'」 어때?');
   toast('몽실 · '+say,3000);sound('chirp');
 }
 // ---------------------------------------------------------------- Dream
 const greeted={};
 function heroTick(x,y){
   if(!S||dlg.open)return;
   TownLife.tick(x,y);
   TownCrowd.tick(x,y);
   TownTerrain.tick(x,y);
   if(can('fair'))scenery.tick(x,y);
   // Walking past a shop empties its till.
   if(can('market')&&market.near(x,y))return;
   wild?.tick(x,y);
   // Walking up to a building gathers what it has made.
   for(let i=0;i<PLACES.length;i++){
     const p=S.places[i];if(!p)continue;
     const pl=PLACES[i];
     if(Math.hypot((pl.x-x)*2,pl.y+2-y)>(pl.big?7:5))continue;
     const r=ready(p);if(!Object.keys(r).length)continue;
     const got=harvestOne(i);count('harvest');save();sound('sale');
     flyGains(got,document.querySelector('.lot[data-i="'+i+'"]'));hero.heart('+'+Object.values(got).reduce((a,b)=>a+b,0));
     render();return;
   }
   // Neighbours out for a walk light up when Dream passes.
   const me=document.getElementById('hero')?.getBoundingClientRect();if(!me)return;
   const now=Date.now();
   document.querySelectorAll('#walkers .walker:not(.shopping):not(.frAway)').forEach(w=>{
     const k=w.dataset.i;if(greeted[k]>now)return;
     const r=w.getBoundingClientRect();
     if(Math.hypot(r.left+r.width/2-me.left-me.width/2,r.bottom-me.bottom)>me.width*.8)return;
     greeted[k]=now+9000;sound('chirp');count('hello');
     const h=document.createElement('b');h.className='heroHeart';h.textContent='♥';w.append(h);setTimeout(()=>h.remove(),1100);
   });
 }
 // ---------------------------------------------------------------- drum
 // Dream drums and the village dances. Sixteen strokes once an hour put
 // heart into every building: half an hour of work is done at once.
 const DRUM_GOAL=16,DRUM_GAP=60*60*1000,DRUM_BOOST=30*60*1000;
 function drumChange(on){
   const b=$('drumBtn');b.classList.toggle('on',on);
   b.querySelector('b').textContent=on?'그만':'북 치기';
   $('map').classList.toggle('dancing',on);
   if(on){
     hero.say('준비완료!');sound('roll');
     if(!S.drumTip){S.drumTip=true;save();toast('화면을 톡톡 두드려 북을 쳐요! 열여섯 번이면 마을에 힘이 나요',3600)}
     else toast(drumReady()?'톡톡 두드려 북을 쳐요 · '+DRUM_GOAL+'번이면 힘이 나요!':'톡톡 두드려 북을 쳐요 · 다 같이 춤춰요!',2200);
   }
 }
 const drumReady=()=>Date.now()-(S.drumT||0)>=DRUM_GAP;
 function drumBeat(n){
   sound('beat',n%4===0?3:n%2?1:2);
   const m=$('map');m.classList.add('beat');clearTimeout(drumBeat.t);drumBeat.t=setTimeout(()=>m.classList.remove('beat'),130);
   $('drumBtn').querySelector('b').textContent=n+(drumReady()&&n<DRUM_GOAL?' / '+DRUM_GOAL:'번');
   if(n===DRUM_GOAL){
     if(drumReady()){
       S.drumT=Date.now();
       S.places.forEach(p=>{if(p&&p.t)p.t-=DRUM_BOOST});
       save();render();sound('win');hero.say('아멘!',2200);
       celebrate(innerWidth/2,innerHeight*.4,150);
       toast('북소리에 힘이 나서 건물마다 30분 치 재료가 모였어요! 걸어가서 거둬요',3800);
     }else{
       const left=Math.ceil((DRUM_GAP-(Date.now()-(S.drumT||0)))/60000);
       hero.say('신난다!');toast('마을이 신나게 춤춰요! 힘 내기는 '+left+'분 뒤에 또 돼요',2600);
     }
   }else if(n%8===0)hero.say(['좋아요!','둥둥!','준비완료!'][n/8%3]);
 }
 const pokes=['안녕!','아멘!','준비완료!','오늘도 힘내요!'];let pokeN=0;
 function heroPoke(){
   const p=S.post;
   const first=['파닥파닥…?','내가 녹여 줄게!','누가 울고 있지?',p.branch?'깃털이 간지러워!':'쿵쿵, 들렸어!','옆에 앉자!','발자국이다!'];
   const last=p.cleared===Campaign.length&&!p.ending;
   const thought=last?'내 자리도 있어?':first[p.cleared]||StoryMoments.at(p.cleared,p.branch).title+'…';
   hero.say(pokeN++%2?pokes[Math.floor((pokeN-1)/2)%pokes.length]:thought)
 }
 function heroBlocked(side){
   const now=Date.now();if(now-lastToast<2500)return;lastToast=now;
   toast(side==='w'?'강 건너 서쪽 들판은 마을 단계 4에서 열려요':'강 건너 동쪽 들판은 마을 단계 6에서 열려요');
 }

 // All long-lived systems observe the same S. Stop trips and discards
 // before remapping addresses. Slot writes keep the original read token.
 function travel(page,quiet=false){
   if(!TownJourney.canVisit(S,page)||leaving)return false;
   const error=temporary?'':slots.check(active);
   if(error){closeSheet();report(error);return false}
   const before=TownJourney.info(S,page);
   clearTimeout(toastTimer);$('toast').classList.remove('show');
   hero?.cancelInput();hero?.drum(false);
   market.beforeTravel();friends.beforeTravel();scenery.beforeTravel();
   closeSheet();
   TownJourney.move(S,page);
   TownCrowd.reset();
   S.level=levelOf(life());
   TownPlan.occupy(S.places);
   hero?.placeAt(TownPlan.start.x,TownPlan.start.y);
   for(const key of Object.keys(greeted))delete greeted[key];
   advance();render();save();centre();
   if(!quiet){
     const area=$('mapWrap');
     area.getAnimations?.().forEach(a=>a.cancel());
     if(!calm.matches)area.animate?.([{opacity:.32,transform:'scale(1.045)'},{opacity:1,transform:'scale(1)'}],{duration:430,easing:'ease-out'});
     hero?.cheer();sound('chirp');
     const host=S.folk.findIndex(p=>p.st==='home');
     const prefix=page<7?(page+1)+'장':'예전 여행';
     const line=before.visited?'다시 오셨네요!':host>=0?subject(FOLK[host].name)+' 반겨요!':'어서 오세요!';
     toast(prefix+' · '+before.name+' 　'+line,2800)
   }
   return true
 }
 // ---------------------------------------------------------------- start
 function applySound(){
   Sounds.settings(S.sound,S.music);
 }
 function centre(){
   requestAnimationFrame(()=>hero?.centre());
 }
 function begin(saved,atFair=false){
   S=saved||fresh();
   SomangPace.init(S,!!saved);
   S.puzzlePath=[0,12,24].includes(S.puzzlePath)?S.puzzlePath:24;
   S.trail=HavenWork.challenges.map((_,i)=>Math.max(0,Math.min(3,Math.floor(S.trail?.[i])||0)));
   const concertLink=()=>can('concert')?concert.link():'';
   post=IslandPost.create({S,img,sheet,save,goWork,resName,classicStars,concertLink,story:Seven,onTask:missionSheet});
   Seven.init(S,!!saved);
   TownLife.connect?.({S,img,art,sheet,save,toast,closeSheet});
   const oldVillage=!!saved&&!S.journey&&TownJourney.latest(S)>0;
   TownJourney.init(S);
   townAtlas=TownAtlas.create({S,img,art,sheet,closeSheet,toast,travel,hero:()=>hero});
   concert=HavenConcert.create({S,img,art,sheet,save,render});
   StarThread.init(S);
   plans=Blueprints.create({S,img,sheet,save,render,celebrate,resName});
   garden=HavenGarden.create({S,PLACES,isDecor,art,img,save,sheet,render,closeSheet,pop,toast});
   market=HavenMarket.create({S,PLACES,garden,img,art,save,sheet,render,closeSheet,toast,celebrate,stars,
     pay,canPay,costChips,placeOf,resName,resGem,buildMenu,goWork,lacking,placeSheet,refreshFestival:()=>fair?.paint(),
     visitShop:(i,then)=>!!hero?.visit(PLACES[i].x,PLACES[i].y,then,false),
     made:()=>count('cook'),
     collected:(id,i,n)=>{
       count('till');
       sound('sale');hero?.heart('+'+n);
       const lot=document.querySelector('.lot[data-i="'+i+'"]');
       if(lot)celebrate(lot.getBoundingClientRect().left+lot.offsetWidth/2,lot.getBoundingClientRect().top,40);
       toast(BUILD[id].name+' 금고에서 금화 '+n+'개를 거뒀어요 · 모두 '+S.market.coins,2200);
       render()
     }});
   const tools={S,walkTo:(x,y)=>hero?.walkTo(x,y),flyGains,img,art,save,sheet,render,toast,celebrate,goWork,costChips,canPay,pay,placeOf,closeSheet,
     back:()=>fair.hub(),notify:(key,n)=>fair.notify(key,n)};
   HavenToolbox.init(S);
   wild=HavenWild.create({...tools,count,award,sound:n=>sound(n),hero:()=>hero,calm:()=>calm.matches,ready:()=>can('build')||can('work')});
   friends=HavenFriends.create(tools);
   moon=HavenMoon.create(tools);
   flight=HavenFlight.create(tools);
   scenery=HavenScenery.create(tools);
   fair=HavenFestival.create({...tools,stars,concertLink,friends:()=>friends,moon:()=>moon,flight:()=>flight,
     party:()=>{hero?.hop();scenery.party()},
     go:key=>({
       friends:()=>friends.open(),moon:()=>moon.open(),flight:()=>flight.open(),cloud:()=>journey(null,24),
       fire:()=>journey(null,12),puzzle:()=>post.open(),work:()=>workSheet(lacking(nextGoal().cost||{})),
       folk:folkSheet,market:()=>market.open(),orders:()=>market.open('orders')
     }[key]?.())});
   save();
   $('title').hidden=true;$('village').hidden=false;
   sound=(n,k)=>{if(S.sound)Sounds.play(n,k)};
   Sounds.unlock();Sounds.scene('town',0);applySound();
   S.level=levelOf(life());
   render();centre();
   if(!hero)hero=HavenHero.create({map:$('map'),wrap:$('mapWrap'),level:()=>S?S.level:1,
     visible:()=>!$('village').hidden&&!document.hidden,frozen:()=>dlg.open,sound:n=>sound(n),blocked:heroBlocked,tick:heroTick,
     drumChange,beat:drumBeat,poke:heroPoke});
   hero.refresh();friends.render();fair.paint();
   view3d(!flatView());
   if(atFair==='explore'){
     S.intro=true;S.walkTip=true;save();walkTip()
   }else if(atFair==='post'){
     if(S.intro&&S.post.cleared>=2)manna();
     if(!S.intro){S.intro=true;S.walkTip=true;save()}
     post.open();
   }else if(!S.intro){
     talk(STORY.opening,()=>{S.intro=true;S.walkTip=true;save();render();if(atFair)fair.hub();else walkTip()},atFair?'축제 초대장 열기':'시작하기');
   }else{if(S.post.cleared>=2||can("build"))manna();advance();render();if(atFair&&!dlg.open)fair.hub();else if(!S.walkTip){S.walkTip=true;save();walkTip()}}
   if(oldVillage&&!dlg.open)toast('가꾼 마을은 마른샘터에 있어요. 지도에서 다른 마을로 떠나 보세요!',4600);
   setInterval(()=>{if(!$('village').hidden&&!dlg.open)render()},30000);
 }
 function walkTip(){
   toast('길을 누르거나 꾹 밀어 걸어요. 지도에서 갈 곳을 골라도 돼요!',3600);
   setTimeout(()=>{if(!TownPlan.page&&!dlg.open&&!$('village').hidden)toast('광장 우물에 날개 달린 편지가 있어요!',3000)},3900);
   hero?.cheer();
 }
 titleSlot();
 function showLetter(button,p){
   const n=Number.isSafeInteger(p?.cleared)&&p.cleared>=0?p.cleared:0;
   const finale=n===Campaign.length&&!p?.ending;
   const moment=finale?null:Seven.scene(n,p?.branch);
   const task=button.id==='startPost'&&active.state&&Seven.pending(active.state);
   const entry=task?task.title:Seven.home(p);
   const icon=button.querySelector('img'),pic=art(moment?.art||'goods2');
   if(icon.getAttribute('src')!==pic)icon.setAttribute('src',pic);
   button.querySelector('span').textContent=entry;
   const place=task?Seven.names[task.town]:finale?'별마중나루':n>=1080?'무한 여정':Seven.names[Seven.where(n).town];
   button.setAttribute('aria-label',place+' · '+entry);
   if(button.id==='startPost'&&n){
     const ribbon=document.querySelector('#title .titleLine');
     ribbon.textContent='✦　'+place+'　✦';
   }
 }
 $('slotOpen').onclick=()=>slotMenu();
 $('startPost').onclick=()=>launch(active,'post');
 $('startResume').onclick=()=>launch(active,active.state?false:'explore');
 $('startFair').onclick=()=>launch(active,true);
 function verifySlot(){
   if(leaving||temporary)return;
   const error=slots.check(active);
   if(!error)return;
   if(S)report(error);
   else{active=slots.read(active.id);titleSlot()}
 }
 window.addEventListener('storage',verifySlot);
 window.addEventListener('pageshow',verifySlot);
 try{
   const key=HavenSlots.handoff,once=JSON.parse(sessionStorage.getItem(key));
   sessionStorage.removeItem(key);
   if(once&&once.id===active.id&&Math.abs(Date.now()-once.at)<30000){
     setTimeout(()=>launch(active,active.state?false:'post'),0);
   }
 }catch{}
 let titleSound=true;
 $('titleSound').onclick=()=>{titleSound=!titleSound;$('titleSound').textContent=titleSound?'🔊':'🔇';$('titleSound').setAttribute('aria-pressed',String(titleSound));
   Sounds.unlock();Sounds.settings(titleSound,titleSound)};
 document.addEventListener('pointerdown',()=>{Sounds.unlock()},{passive:true,once:false});
 Sounds.scene('town',0);Sounds.settings(true,true);
 globalThis.Haven={get state(){return S},render,advance,life,nextGoal};
})();
