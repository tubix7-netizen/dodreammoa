// 드림이의 소망의 마을 — the village. A dry plot turns green as Dream builds,
// feeds travelling animals and gives them homes. Puzzles (haven-work.js)
// bring the materials. Saved per browser under its own key.
(() => {
 'use strict';
 const {RES,SITES,BUILD,FOLK,GUIDES,LEVELS,STORY}=HavenData;
 const HOUR=3600e3,CAP=12;
 const $=id=>document.getElementById(id);
 const art=n=>'art/'+n+(n==='coin'||n==='apple'||n==='flower'?'.svg':'.webp');
 const ui=n=>'<i class="ui ui-'+n+'" aria-hidden="true"></i>';
 const img=(n,cl='',alt='')=>'<img class="'+cl+'" src="'+art(n)+'" alt="'+alt+'">';
 const resName=id=>RES.find(r=>r.id===id).name,resGem=id=>RES.find(r=>r.id===id).gem;
 const subject=n=>n+((n.charCodeAt(n.length-1)-44032)%28?'이':'가');
 const calm=matchMedia('(prefers-reduced-motion:reduce)');

 // Lot indices are persistent even after new paths open.
 const PLACES=TownPlan.places;
 {const m=document.getElementById('map');m?.style.setProperty('--zoom',TownPlan.zoom);m?.style.setProperty('--big',TownPlan.big||1);m?.style.setProperty('--tree',TownPlan.tree||1);m?.style.setProperty('--tiny',TownPlan.tiny||1)}
 let townAtlas;
 let bloom,garden,market,sites,fair,friends,scenery,moon,flight,post,plans,concert,play;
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
 let villageCode;
 function loadVillage3D(){
   if(globalThis.Village3D)return Promise.resolve(Village3D);
   if(!villageCode)villageCode=new Promise((resolve,reject)=>{
     const el=document.createElement('script');el.src='village3d.js?v=well1';
     el.onload=()=>globalThis.Village3D?resolve(Village3D):el.onerror();
     el.onerror=()=>{villageCode=null;el.remove();reject(new Error('village3d'))};
     document.head.append(el)
   });
   return villageCode
 }
 function view3d(on){
   if(on&&!village3d){
     // Nearly a megabyte that most players never use: fetched when it is chosen.
     if(!globalThis.Village3D){
       if(view3d.asked)return;
       view3d.asked=true;
       loadVillage3D().then(()=>{
         view3d.asked=false;
         if(!flatView()){view3d(true);if(dlg.open&&dlg.querySelector('[data-act="view3d"]'))settingsSheet()}
       },()=>{
         view3d.asked=false;
         try{localStorage.setItem('somang.view','flat')}catch{}
         toast('3D 마을을 불러오지 못했어요.',2400)
       });
       return effects()
     }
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
   glad({harvest:12,till:12,hello:12,cook:20,wild:30,puzzle:45}[key]||100);
   if(!HavenLedger.count(S,can,key,n))return;
   setTimeout(()=>{if(!$('village').hidden)toast('일거리를 마쳤어요 · '+HavenLedger.JOBS[key].text+' · 장부에서 금화를 받아요!',3000)},900);
   paintChip()
 }
 function paintChip(){
   const b=$('greenChip'),open=can('work')||can('build');b.hidden=!open;if(!open)return;
   const pct=HavenWild.percent(S),n=HavenLedger.ready(S,can).length;
   b.innerHTML=ui('leaf')+'<b>'+pct+'%</b>'+(n?'<em>'+n+'</em>':'');
   b.setAttribute('aria-label','마을 장부 열기 · 초록 '+pct+'퍼센트'+(n?' · 받을 금화 '+n+'개':''))
 }
 function ledgerSheet(note=''){
   const rate={};S.places.forEach(p=>{for(const [k,v] of Object.entries(rateOf(p)))rate[k]=(rate[k]||0)+v});
   sheet(HavenLedger.sheet(S,{can,img,ui,gem:resGem,rate,life:life(),levels:LEVELS,till:market.inTills()},note))
 }
 const gates={fair:'fair',friends:'friends',concert:'concert',blueprints:'plans',
   garden:'garden',market:'market',cast:'cast',castDraw:'cast',castGo:'cast',castSwap:'cast',castSettle:'cast',journey:'classic',postbook:'album',folk:'folk',playground:'play',playGo:'play',playChest:'play'};
 function openSatchel(){
   // Pictures and names; a badge only where something is waiting.
   const tickets=HavenToolbox.box(S).tickets,jobs=HavenLedger.ready(S,can).length;
   const entries=[
     ['journal','goods2','마을 수첩'],
     ...(bloom?.score()?[['bloom','gem-flower','꽃뜰']]:[]),
     ['work','gem-plank','퍼즐'],
     ['play','festival1','놀이터',play.waiting()?'<i class="badge">'+play.waiting()+'</i>':'','playground'],
     ['build','shop0','짓기'],
     ['ledger','guide1','마을 장부',jobs?'<i class="badge">'+jobs+'</i>':''],
     ['toolbox','tool0','도구 상자',tickets?'<i class="badge">'+tickets+'</i>':''],
     ['grow','deco4','키우기'],
     ['cast','face-irum','캐릭터',HavenCast.waiting(S)?'<i class="badge">'+HavenCast.waiting(S)+'</i>':''],
     ['folk','guide0','이웃',settled()?'<i class="badge soft">'+settled()+'</i>':''],
     ['market','goods0','장터','<i class="badge soft">'+img('coin')+(S.market?.coins||0).toLocaleString('en-US')+'</i>'],
     ['fair','festival1','축제'],
     ['classic','deco11','도전 퍼즐','','journey'],
     ['plans','landmark1','건물 뽑기','','blueprints'],
     ['album','festival0','우표첩','','postbook']
   ];
   const buttons=entries.filter(entry=>['journal','bloom'].includes(entry[0])||can(['grow','ledger','toolbox'].includes(entry[0])?'work':entry[0])).map(([key,pic,title,badge='',a])=>
     '<button data-act="'+(a||key)+'"'+(key==='album'?' data-i="0"':'')+'>'+img(pic)+'<b>'+title+'</b>'+badge+'</button>');
   if(!buttons.length)return;
   sheet('<div class="satchel"><h2 id="sheetTitle">'+HavenCast.who(S).name+'의 가방</h2><div class="n'+buttons.length%3+'">'+buttons.join('')+'</div></div>')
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
   $('playGo').hidden=!can('play');$('playGo').classList.toggle('fresh',play.fresh()||!!play.waiting());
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
   document.querySelector('#title .titleLine').textContent='✦ 소망을 잇는 편지 ✦';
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
     '<p>'+slotInfo(item)+'</p><p>'+id+'번 여행의 모든 마을과 편지, 재료를 지울까요? 이 작업은 되돌릴 수 없어요.</p>'+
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
   const order=PLACES.map((p,i)=>i).filter(i=>PLACES[i].big===big&&PLACES[i].lv<=S.level&&!S.places[i]&&!sites.at(i));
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
   const q=sites.here()[0];
   if(q)return {kind:'site',i:q.at,title:sites.name(q),line:'',cost:null};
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
   const tip=missing>0?'다음 단계 ‘'+LEVELS[S.level].name+'’까지 생기가 '+missing+' 더 필요해요.':'';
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
   if(!isDecor(id)&&sites.planned(id))return sites.lead(sites.here().find(q=>q.b===id));
   const chosen=PLACES[lot];
   const at=chosen&&chosen.big!==isDecor(id)&&chosen.lv<=S.level&&!S.places[lot]&&!sites.at(lot)?lot:freePlace(!isDecor(id));
   if(at<0){toast(isDecor(id)?'장식 자리가 다 찼어요 · 마을이 자라면 자리가 늘어요':'빈 땅이 없어요 · 마을이 자라면 땅이 넓어져요');return false}
   if(!canPay(b.cost[0])){toast(subject(resName(lacking(b.cost[0])))+' 모자라요');return false}
   pay(b.cost[0]);
   return sites.lay({at,b:id,cost:b.cost[0],...forTask&&{task:hereTask().at}})
 }
 // The last stroke of the mallet (site.js): what was planned stands there now.
 function raised(q){
   const i=q.at,pl=PLACES[i];
   if(q.up){const p=S.places[i];harvestOne(i);p.lv=(p.lv||1)+1}
   else if(q.home!=null){S.places[i]={home:q.home,t:Date.now()};S.folk[q.home]={st:'home',at:i}}
   else S.places[i]={b:q.b,lv:1,t:Date.now()};
   count('raise');VillageFX.grow?.(pl.x,pl.y,q.up?1.3:1.5);
   save();sound(q.home!=null?'buddy':'build');render();pop(i);
   const t=hereTask(),what=q.home!=null?FOLK[q.home].name+'네 집':BUILD[q.up?S.places[i].b:q.b].name;
   hero?.say(['우아, 다 됐다!','뚝딱 완성!','참 예쁘다!'][i%3],2000);glad(100);
   // Let the new house be seen for a moment before a window opens over it.
   const page=TownPlan.page,later=f=>setTimeout(()=>{if(page===TownPlan.page&&!$('village').hidden&&!dlg.open)f()},1150);
   if(t&&q.task===t.at&&fulfilled(t))return later(()=>finishTask(t.at));
   if(q.b==='tree')return heaven();
   if(q.up){toast(subject(what)+' '+S.places[i].lv+'단계로 자랐어요!');advance();render();return}
   if(q.home!=null)return later(()=>talk([[FOLK[q.home].home,FOLK[q.home].name,FOLK[q.home].thanks]],()=>{advance();render();hero?.say('아멘!')},'반가워요!'));
   const event=advance();render();
   if(!event&&can('market')&&market.isShop(q.b))later(()=>market.openShop(q.b))
 }
 function upgrade(i){
   const p=S.places[i],b=BUILD[p.b],lv=p.lv||1;
   if(lv>=b.cost.length)return;
   if(sites.at(i))return sites.lead(sites.at(i));
   const cost=b.cost[lv];
   if(!canPay(cost)){toast(subject(resName(lacking(cost)))+' 모자라요');return}
   pay(cost);sites.lay({at:i,up:true,cost})
 }
 function harvestOne(i){
   const p=S.places[i],r=ready(p);
   for(const [k,v] of Object.entries(r))S.res[k]+=v;
   p.t=Date.now();return r;
 }
 function welcome(i,forTask=false){
   const f=FOLK[i],cost=sum(f.need,f.house);
   if(S.folk[i].st!=='waiting'&&!(forTask&&S.folk[i].st==='away'&&hereTask()?.i===i))return;
   if(sites.welcoming(i))return sites.lead(sites.welcoming(i));
   if(!canPay(cost)){toast(subject(resName(lacking(cost)))+' 모자라요');return}
   const at=freePlace(true);
   if(at<0){toast('빈 땅이 없어요 · 마을이 자라면 땅이 넓어져요');return}
   pay(cost);
   return sites.lay({at,home:i,cost,...forTask&&{task:hereTask().at}})
 }
 function heaven(){
   S.heaven=true;S.level=10;save();render();hero?.say('할렐루야!',3000);
   sound('win');celebrate(innerWidth/2,innerHeight*.4,220);
   const here=TownPlan.page;
   setTimeout(()=>{if(here===TownPlan.page)talk([['guide0','몽실',STORY.levels[9]],['hero','드림',STORY.ending]],()=>render(),'천국 같은 마을')},900);
 }
 function levelUp(from,to){
   hero?.cheer();hero?.say('아멘!',2200);glad(100);sound('win');fanfare();
   const opened=Object.keys(BUILD).filter(id=>BUILD[id].level===to&&!BUILD[id].guide).map(id=>BUILD[id].name);
   const land=PLACES.filter(p=>p.lv===to).length;
   const back=HavenWild.returning(to);
   if([3,5,7].includes(to))award(1,'마을 '+to+'단계 선물');
   const friend=to%2===0&&HavenCast.ticket(S);if(friend)save();
   const extra=(back?'<p class="opened">초록이 번져서 떠났던 이웃집 <b>'+back+'채</b>에 다시 불이 켜졌어요!</p>':'')+(opened.length?'<p class="opened">새로 지을 수 있어요: <b>'+opened.join(', ')+'</b></p>':'')+(land?'<p class="opened">땅이 넓어졌어요: 빈터 '+land+'곳</p>':'')+(friend?'<p class="opened">'+ui('ticket')+' 친구 뽑기권 <b>+1</b></p>':'');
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
 // Only what has changed is made anew: a gather touches one house, not forty.
 function patch(host,list){
   const was=host.made;host.made=list;
   if(was?.length!==list.length)host.innerHTML=list.join('');
   else list.forEach((q,i)=>{if(q!==was[i])host.children[i].outerHTML=q})
 }
 function render(){
   if(!S)return;
   const L=life(),lv=S.level;
   // HUD
   $('resBar').innerHTML=RES.map(r=>'<span class="res" role="button" tabindex="0" data-act="resHelp" data-res="'+r.id+'" aria-label="'+r.name+' '+(S.res[r.id]||0)+'">'+img(r.gem)+'<b>'+(S.res[r.id]||0)+'</b></span>').join('');
   $('levelNo').textContent=lv;$('levelName').textContent=LEVELS[lv-1].name;
   const lo=LEVELS[lv-1].life,hi=LEVELS[lv]?.life;
   $('levelFill').style.width=(S.heaven?100:hi===Infinity||hi==null?100:Math.max(4,Math.min(100,(L-lo)/(hi-lo)*100)))+'%';
   $('starCount').textContent=stars();
   $('folkCount').textContent=settled()+' / '+FOLK.length;
   // Terrain, courtyard plantings and bridge gates depend on the town level.
   $('map').classList.toggle('heaven',!!S.heaven);
   TownPlan.occupy(S.places);
   TownTerrain.render(S,can('fair'),can('build'),art,'cover');
   bloom?.render();
   townAtlas.paint();
   // lots
   const h=[];
   PLACES.forEach((pl,i)=>{
     const p=S.places[i],open=pl.lv<=lv,q=sites.at(i);
     const style='left:'+pl.x+'%;top:'+pl.y+'%;z-index:'+Math.round(pl.y*10);
     if(!p&&q){
       h.push(sites.html(q,style,q.home!=null?FOLK[q.home].home:BUILD[q.b].art[0],(q.home!=null?' home':q.b==='tree'?' tree':BUILD[q.b].art[0].startsWith('landmark')?' landmark':'')+(pl.big?'':' small')));return
     }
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
     const grow=(p.home!=null?1.3:pl.big&&!cls?1.18:1)*(1+.06*Math.min(2,(p.lv||1)-1));
     h.push('<button class="lot built'+cls+(q?' raising':'')+'" style="'+style+';--grow:'+grow+(q?';--done:'+q.n/q.need:'')+'" data-act="place" data-i="'+i+'" data-x="'+pl.x+'" data-y="'+pl.y+'" aria-label="'+name+'"><i class="bldShade" style="--pic:url('+art(pic)+')"></i>'+img(pic,'bld')+bubble+counter+lvTag+(q?sites.over(q):'')+'</button>');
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
   patch($('lots'),h);
   hero?.refresh();
   // residents stroll along the paths
   const walkers=$('walkers'),residents=TownPlan.page+'-'+S.folk.map((f,i)=>f.st==='home'?HavenCast.look(S,i).id:0).join();
   if(walkers.dataset.residents!==residents){
   walkers.dataset.residents=residents;
   walkers.innerHTML=S.folk.map((f,i)=>f.st!=='home'?'':
     '<i class="walker" data-i="'+i+'">'+HavenCast.sprite(HavenCast.look(S,i))+'</i>').join('');
   }
   if(can('plans'))plans.paint();
   if(can('thread'))StarThread.paint(S,img);
   paintCast();
   market.render();
   friends.render();
   fair.paint();
   scenery.paint(can('fair')?fair.view():null);
   paintTunes();
   TownLife.paint(S);
   TownCrowd.paint(S);
   wild?.paint();paintChip();
   villageFocus();
   HavenSight.refresh();
   // harvest button
   const all={};S.places.forEach(p=>{if(p)for(const [k,v] of Object.entries(ready(p)))all[k]=(all[k]||0)+v});
   const any=Object.values(all).reduce((a,b)=>a+b,0);
   $('harvestAll').hidden=!any;
   $('harvestAll').innerHTML=any?'모두 거두기 <b>+'+any+'</b>':'';
   renderGoal();
 }
 // What a material is for and where it comes from, right by the chip.
 function resHelp(b){
   const r=RES.find(r=>r.id===b.dataset.res),place=SITES.find(s=>s.res===r.id),own=S.places.reduce((n,p)=>n+(p&&(rateOf(p)[r.id]||0)),0);
   $('toast').classList.remove('show');
   GoalHelp.show({host:$('village'),at:b,title:r.name+' <small>'+(S.res[r.id]||0)+'개 있어요</small>',pic:img(r.gem),
     text:'퍼즐에서 '+r.name+' 조각을 맞추면 모여요.'+(can('work')?'\n‘'+place.name+'’에서는 두 배!':'')+(own?'\n마을에서도 저절로 자라고 있어요.':''),
     button:can('work')?'<button>모으러 가기</button>':'',onbutton:()=>goWork(r.id)})
 }
 function costChips(cost,ask=false){
   return '<div class="cost">'+Object.entries(cost).map(([k,v])=>{
     const have=S.res[k]||0;
     return '<span class="'+(have>=v?'ok':'short')+'"'+(ask?' role="button" data-act="resHelp" data-res="'+k+'"':'')+'>'+img(resGem(k))+'<b>'+(have>=v?v:have+'/'+v)+'</b></span>';
   }).join('')+'</div>';
 }
 // A mission belongs to one address. Visiting an older village must not
 // credit a building (or charge for a meal) at the current story milestone.
 function hereTask(){
   const t=Seven.pending(S);
   return t?.town===TownJourney.current(S)?t:null
 }
 const siteOf=t=>sites.here().find(q=>t.kind==='folk'?q.home===t.i:t.kind==='build'&&q.b===t.id);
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
   if(siteOf(t))return sites.lead(siteOf(t));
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
     const q=siteOf(t);
     if(q)return sites.lead(q);
     if(!canPay(t.cost))return missionSheet();
     // A house or a shop is built in person; finishTask is called again then.
     if(t.kind==='build')return build(t.id,-1,true);
     if(t.kind==='folk')return welcome(t.i,true);
     pay(t.cost);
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
   if(feast&&cut(Cutscenes(c=>c.feast(S,t.town)),shown))return;
   shown();
   function shown(){
   hero?.cheer();glad(100);sound(feast?'win':'chirp');
   if(feast)celebrate(innerWidth/2,innerHeight*.36,150);
   sheet('<section class="sevenTask"><small>✦ '+Seven.names[t.town]+' · 마을 미션 '+(t.task+1)+'/8 완료</small>'+
     '<h2 id="sheetTitle">'+(feast?'선물 · '+Seven.gifts[t.town]:t.kind==='folk'?FOLK[t.i].name+'의 새집':BUILD[t.id].name+' 완성')+'</h2>'+
     '<div class="stScene">'+img(t.pic)+'<p>'+line+'</p></div>'+
     (before<S.level?'<p class="sub">마을 '+S.level+'단계 · '+LEVELS[S.level-1].name+'</p>':'')+
     (feast&&!last?'<button class="big green" data-act="departTask" data-i="'+(t.town+1)+'">'+Seven.names[t.town+1]+' 여행하기 ›</button>':
     '<button class="big green" data-act="post">'+(last?'다 함께 식탁에 앉기':'다음 편지 읽기')+' ›</button>')+
     '<button class="mini" data-act="journal" data-i="'+t.town+'">마을 수첩</button> <button class="mini" data-act="close">더 머물기</button></section>');
  }
 }
 function renderGoal(){
   const g=nextGoal(),el=$('goal');
   const t=hereTask();
   if(t){
     // The long button below already says what to do; here is only how far along the village is.
     el.innerHTML='<div class="thisJob stepRow">'+img(t.pic)+'<div class="goalHead"><b>마을 미션</b><i class="pips8" aria-hidden="true">'+
       Array.from({length:8},(_,k)=>'<u class="'+(k<t.task?'on':k===t.task?'now':'')+'"></u>').join('')+'</i></div><strong>'+(t.task+1)+'<small>/8</small></strong></div>';
     return
   }
   if(!S.post.cleared&&!can('build')&&!can('work')){
     el.innerHTML='<div class="firstWish">'+img('grove1')+'<b>우물 안에서 파닥파닥 소리가 나요!</b></div>';return
   }
   let btn='';
   if(g.kind==='site')btn='<button class="big green glow" data-act="siteGo" data-i="'+g.i+'">지으러 가기</button>';
   else if(g.kind==='guide')btn='<button class="big green" data-act="guide" data-i="'+g.i+'">이야기 듣기</button>';
   else if(g.kind==='done'||g.kind==='work')btn='<button class="big green" data-act="work">일터로 가기</button>';
   else if(canPay(g.cost)){
     btn=g.kind==='folk'?'<button class="big green glow" data-act="welcome" data-i="'+g.i+'">맞이하기</button>':
       g.kind==='upgrade'?'<button class="big green glow" data-act="upgrade" data-i="'+g.i+'">키우기</button>':
       '<button class="big green glow" data-act="buildNow" data-id="'+g.id+'">짓기</button>';
   }else{
     const lack=lacking(g.cost);
     btn='<button class="big green" data-act="work" data-res="'+lack+'">'+img(resGem(lack))+resName(lack)+' 모으기</button>';
   }
   if(!can('work')&&g.cost&&!canPay(g.cost)){
     el.innerHTML='<div class="firstWish">'+img(g.kind==='folk'?FOLK[g.i].home:'grove1')+'<b>'+(g.kind==='folk'?FOLK[g.i].name+'의 집을 지을 재료를 모아요!':'편지를 따라가며 재료를 모아요!')+'</b></div>';return
   }
   const picture=g.kind==='site'?'tool0':g.kind==='build'?BUILD[g.id].art[0]:g.kind==='folk'?FOLK[g.i].home:'guide0';
   el.innerHTML='<div class="thisJob">'+img(picture)+'<div class="goalHead"><b>'+g.title+'</b>'+
     (g.cost&&!canPay(g.cost)?costChips(g.cost,true):'')+'</div>'+btn+'</div>';
 }
 function pop(i){
   const el=document.querySelector('.lot[data-i="'+i+'"]');
   if(!el)return;
   hero?.hop();
   el.animate?.([{transform:'translate(-50%,-100%) scale(.2)',opacity:0},{transform:'translate(-50%,-100%) scale(1.15)',opacity:1,offset:.6},{transform:'translate(-50%,-100%) scale(1)'}],{duration:calm.matches?1:520,easing:'ease-out'});
   const r=el.getBoundingClientRect();celebrate(r.left+r.width/2,r.top+r.height/2,r.width);
 }
 function celebrate(x,y,s){if(!calm.matches)try{Juice.celebrate(x,y,s)}catch{}}
 // A volley across the sky for a village that has grown.
 function fanfare(){[[.5,.34,190],[.22,.24,120],[.78,.26,120],[.36,.16,100],[.64,.15,100]].forEach(([x,y,r],i)=>setTimeout(()=>celebrate(innerWidth*x,innerHeight*y,r),i*230))}
 // What was gathered pours out of the building and hops into the counter.
 function flyGains(g,fromEl){
   if(calm.matches||$('resBar').hidden)return;
   const from=fromEl?.getBoundingClientRect?.()||{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
   const x=from.left+from.width/2,y=from.top+from.height/2;
   Object.keys(g).forEach((k,j)=>{
     const goal=document.querySelector('.res[data-res="'+k+'"]'),to=goal?.getBoundingClientRect();if(!to)return;
     pour(art(resGem(k)),Math.min(6,1+Math.ceil(g[k]/3)),x,y,to.left+to.width/2,to.top+to.height/2,j*80,()=>hop(goal))
   });
 }
 function hop(el){el.animate?.([{transform:'scale(1)'},{transform:'scale(1.22)',offset:.35},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}
 function pour(src,n,x,y,tx,ty,wait,landed){
   for(let i=0;i<n;i++){
     const f=document.createElement('img');f.src=src;f.className='fly';f.style.left=x+'px';f.style.top=y+'px';
     document.body.append(f);
     const a=-Math.PI/2+(i-(n-1)/2)*.5,r=n>1?46+i%2*20:12,at=(dx,dy,z)=>'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale('+z+')';
     f.animate([{transform:at(0,0,.3),easing:'cubic-bezier(.2,.8,.3,1)'},{transform:at(Math.cos(a)*r,Math.sin(a)*r,1.25),offset:.36,easing:'cubic-bezier(.6,0,.8,.5)'},{transform:at(tx-x,ty-y,.8)}],
       {duration:760,delay:wait+i*45,fill:'both'}).onfinish=()=>{f.remove();landed?.()};
   }
 }

 // ---------------------------------------------------------------- sheets
 const dlg=$('sheet');
 // Told by a class on the game itself: a rule that watched for the open sheet
 // from outside made every small change in the village restyle all of it.
 if(typeof MutationObserver==='function')new MutationObserver(()=>$('game').classList.toggle('sheetOpen',dlg.open)).observe(dlg,{attributes:true,attributeFilter:['open']});
 function sheet(html){
   hero?.cancelInput();
   dlg.innerHTML='<div class="sheetBody"><button class="x" data-act="close" aria-label="닫기">×</button>'+html+'</div>';
   dlg.querySelectorAll('[data-act],[data-fair]').forEach(el=>{
     const gate=gates[el.dataset.act]||el.dataset.fair;
     if(gate&&['friends','fair','concert','plans','garden','market','classic','album','folk','moon','flight'].includes(gate)&&!can(gate))el.hidden=true
   });
   const locked=!!dlg.querySelector('[data-locked]');
   dlg.querySelector('.x').hidden=locked;
   globalThis.Phrase?.fix(dlg);
   if(!dlg.open)dlg.showModal();
   dlg.querySelector('.sheetBody').animate?.([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:calm.matches?1:180,easing:'ease-out'});
 }
 function closeSheet(){if(dlg.open)dlg.close()}
 function dismissSheet(){
   const level=!!dlg.querySelector('.levelUp');
   closeSheet();
   if(level){advance();render()}
 }
 // Focus goes back to the button that opened the sheet. After a finger or a
 // mouse let go of it, or the space bar would open it again instead of drumming.
 dlg.addEventListener('close',()=>{const el=document.activeElement;if(el&&el!==document.body&&!el.matches(':focus-visible'))el.blur()});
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
   const done=ids.filter(id=>!isDecor(id)&&has(id)),open=ids.filter(id=>!done.includes(id)&&(isDecor(id)||!sites.planned(id)));
   const tiles=open.map(id=>{
     const b=BUILD[id],make=Object.entries(b.make||{}).map(([k,v])=>'<span>'+img(resGem(k))+'+'+v+'</span>').join('');
     return '<div class="tile">'+img(b.art[0])+'<b>'+b.name+'</b><div class="meta"><span>'+ui('life')+'+'+b.life+'</span>'+make+'</div>'+costChips(b.cost[0])+
       '<button class="mini green" data-i="'+(here?lot:-1)+'" data-act="buildNow" data-id="'+id+'"'+(canPay(b.cost[0])?'':' disabled')+'>짓기</button></div>'
   }).join('');
   sheet('<h2 id="sheetTitle">'+(here?here.big?'여기에 지을까요?':'무엇으로 꾸밀까요?':'무엇을 지을까요?')+'</h2>'+(can('plans')?plans.link():'')+
     (tiles?'<div class="tiles">'+tiles+'</div>':'<p class="sub">지금 지을 수 있는 건 다 지었어요!</p>')+
     (done.length?'<details class="more"><summary>지은 건물 '+done.length+'</summary><div class="thumbs">'+done.map(id=>'<span>'+img(BUILD[id].art[0])+BUILD[id].name+'</span>').join('')+'</div></details>':''))
 }
 function placeSheet(i){
   const p=S.places[i];
   if(!p)return buildMenu();
   const r=ready(p),got=Object.keys(r).length?harvestOne(i):null;
   if(got){save();sound('sale');flyGains(got,document.querySelector('.lot[data-i="'+i+'"]'));render()}
   if(p.home!=null){
     const f=FOLK[p.home];
     sheet('<div class="talk">'+img(f.home,'face home')+'<div><b id="sheetTitle">'+f.name+'네 집</b><p>'+f.kind+' '+f.name+' · '+f.thanks+'</p>'+
       '<small class="meta">'+Object.entries(f.make).map(([k,v])=>img(resGem(k))+'+'+v).join(' ')+' 시간마다'+'</small></div></div>'+
       (got?'<p class="gotLine"><span>거두었어요</span>'+gainText(got)+'</p>':'')+garden.button(i)+'<button class="big berry" data-act="friends" data-i="'+p.home+'">단짝 수첩 열기</button><button class="big green" data-act="close">좋아요</button>');
     return;
   }
   const b=BUILD[p.b],lv=p.lv||1,more=b.cost.length>lv;
   const make=Object.entries(b.make||{}).map(([k,v])=>img(resGem(k))+'+'+(v*lv)).join(' ');
   sheet('<div class="talk">'+img(S.heaven&&b.heaven?b.heaven:b.art[Math.min(lv,b.art.length)-1],'face')+'<div><b id="sheetTitle">'+Blueprints.rank(p.b)+b.name+(b.cost.length>1?' · '+lv+'단계':'')+'</b><p>'+b.line+'</p>'+
     '<small class="meta">'+ui('life')+'+'+(b.life*lv)+(make?' '+make+' 시간마다':'')+'</small></div></div>'+(got?'<p class="gotLine"><span>거두었어요</span>'+gainText(got)+'</p>':'')+
     market.button(p)+garden.button(i)+
     (sites.at(i)?'<button class="big green" data-act="siteGo" data-i="'+i+'">지으러 가기 ›</button><button class="mini" data-act="siteOff" data-i="'+i+'">터 치우기</button>':more?'<h3>'+(lv+1)+'단계로 키우기'+(market.isShop(p.b)?' <small>상품 값 +'+HavenMarket.RISE*100+'%</small>':'')+'</h3>'+costChips(b.cost[lv])+'<button class="big green" data-act="upgrade" data-i="'+i+'"'+(canPay(b.cost[lv])?'':' disabled')+'>키우기</button>':'<button class="big green" data-act="close">좋아요</button>'));
 }
 function welcomeSheet(i){
   if(sites.welcoming(i))return sites.lead(sites.welcoming(i));
   const f=FOLK[i];
   sheet('<div class="talk">'+'<i class="sprite big" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i><div><b id="sheetTitle">나그네 '+f.kind+' '+f.name+'</b><p>'+f.arrive+'</p></div></div>'+
     '<h3>먹을 것</h3>'+costChips(f.need)+'<h3>쉴 집 짓기</h3>'+costChips(f.house)+
     '<p class="sub">시간마다 '+Object.keys(f.make).map(k=>img(resGem(k),'chip')).join(' ')+' 을 모아 줘요</p>'+
     (canPay(sum(f.need,f.house))?'<button class="big green glow" data-act="welcome" data-i="'+i+'">맞이하기</button>':
       '<button class="big green" data-act="work" data-res="'+lacking(sum(f.need,f.house))+'">'+resName(lacking(sum(f.need,f.house)))+' 모으러 가기</button>'));
   sound('hello');
 }
 function folkSheet(){
   const tile=(f,i)=>{
     const st=S.folk[i].st,face='<i class="sprite" style="--sheet:url('+art(f.sheet)+');--row:'+f.row+'"></i>';
     return '<div class="tile'+(st==='away'?' far':'')+'">'+(st==='home'?img(f.home):face)+'<b>'+(st==='away'?'?':f.name)+'</b>'+
       (S.cast.swap[i]?'<span class="castHome">'+HavenCast.face(HavenCast.get(S.cast.swap[i]))+'</span>':'')+
       (st==='waiting'?'<button class="mini green" data-act="welcome" data-i="'+i+'">맞이하기</button>':
        st==='home'?'<button class="mini" data-act="friends" data-i="'+i+'">♥ 만나기</button>':'<small>'+f.level+'단계에 와요</small>')+'</div>'
   };
   sheet('<h2 id="sheetTitle">우리 이웃 '+settled()+' / '+FOLK.length+'</h2><button class="friendLink" data-act="friends">'+img('guide0')+'단짝 수첩 ♥ '+friends.total()+' ›</button><div class="tiles four">'+FOLK.map(tile).join('')+'</div>');
 }
 function workSheet(prefer){
   const order=SITES.slice().sort((a,b)=>(b.res===prefer)-(a.res===prefer));
   sheet('<h2 id="sheetTitle">어디로 갈까요?</h2>'+trailLink()+'<div class="sites">'+
     order.map(s=>'<button class="site'+(s.res===prefer?' pick':'')+'" data-act="go" data-res="'+s.res+'">'+img(resGem(s.res))+'<b>'+s.name+'</b><small>지금 '+(S.res[s.res]||0)+'</small><i class="badge soft">×2</i></button>').join('')+'</div>');
 }
 function levelsSheet(){
   const L=life();
   sheet('<h2 id="sheetTitle">마을이 자라는 길</h2><p class="sub">'+ui('life')+' 생기 '+L+'</p><ol class="levels">'+
     LEVELS.map((l,i)=>'<li class="'+(S.level>i+1?'past':S.level===i+1?'now':'')+'"><b>'+(i+1)+'. '+l.name+'</b><small>'+(S.level>i?'✓':i===9?'생명나무 동산':ui('life')+l.life)+'</small></li>').join('')+'</ol>');
 }
 function upgradesSheet(note=''){
   sheet(HavenUpgrades.sheet(S,img,note));
 }
 function settingsSheet(){
   const flip=(on,icon,name,act)=>'<button class="'+(on?'on':'off')+'" aria-pressed="'+on+'" '+act+'>'+ui(icon)+name+'</button>';
   sheet('<h2 id="sheetTitle">설정</h2><div class="setTiles">'+
     flip(!!S.sound,S.sound?'sound':'mute','효과음','data-act="toggle" data-key="sound"')+
     flip(!!S.music,'music','음악','data-act="toggle" data-key="music"')+
     flip(!!village3d,'cube','3D 마을','data-act="view3d"')+
     '<button data-act="help">'+ui('help')+'게임 방법</button><button data-act="steps">'+ui('way')+'처음 설명</button><button data-act="story">'+ui('book')+'첫 이야기</button><button data-act="slots">'+ui('save')+'저장 칸</button></div>'+
     (temporary||unsaved?'<p class="sub">'+(temporary?'이 마을은 저장되지 않아요.':messages[unsaved])+'</p>':'')+
     '<a class="mini" href="../#games">'+ui('home')+'드림모아로</a>');
 }
 // One picture, one name; the words wait inside.
 function helpSheet(){
   const topic=([pic,title,text])=>'<details name="help"><summary>'+pic+title+'</summary><p>'+text+'</p></details>';
   if(!can('classic'))return sheet('<h2 id="sheetTitle">이렇게 놀아요</h2><div class="help">'+[
     [img('gem-apple'),'퍼즐','옆 조각과 자리를 바꿔 같은 모양 셋을 맞춰요.'],
     [img('hero'),'걷기','왼쪽 스틱을 밀어서 걸어요.'],
     [img('grove1'),'짓기','모은 재료로 터를 잡고, 걸어가서 망치로 뚝딱뚝딱 지어요.'],
     [img('goods2'),'편지','아래 금빛 버튼으로 이야기를 이어 가요.']
   ].map(topic).join('')+'</div>');
   sheet('<h2 id="sheetTitle">이렇게 놀아요</h2><div class="help">'+[
     [img('hero'),'걷기','왼쪽 스틱이나 화살표 키로 걸어요. 이웃이나 문 앞에서 손 단추(E 키)를 누르면 이야기하고 집에도 들어가요. 지도에서 갈 곳을 고르면 화살표가 길을 알려 줘요. 건물 앞을 지나면 재료를 거둬요.'],
     [img('gem-plank'),'퍼즐','셋을 맞추면 재료를 가져와요. 금화는 가게에서 벌어요. 넷은 줄무늬, 다섯은 무지개! 고른 일터의 재료는 두 배예요.'],
     [img('tool0'),'도구 상자','도구는 편지로 받거나 뽑아요. 퍼즐에는 2개, 도구 주머니를 사면 3개까지 가져가요.'],
     [ui('ticket'),'뽑기권','꽝이 나와도 다음엔 더 잘 나와요. 하루 일거리를 다 하거나, 황무지를 6곳과 18곳 가꾸거나, 마을이 3·5·7단계가 되면 받아요.'],
     [img(resGem('water')),'황무지 가꾸기','물방울이 달린 자리를 누르면 물 2개로 가꿔요. 꽃이 피고 무너진 집도 돌아와요.'],
     [ui('leaf'),'마을 장부','마을이 얼마나 초록인지 보고, 하루 일거리로 금화를 받아요.'],
     [img('grove1'),'짓기','지은 건물은 시간마다 재료를 모아요. 건물을 누르면 키울 수 있어요.'],
     [img('buddy0'),'이웃','찾아온 나그네에게 먹을 것과 집을 마련해 주면 이웃이 돼요.'],
     [ui('life'),'생기','건물과 이웃이 늘면 생기가 올라요. 마을 단계가 오르고 새 땅이 열려요.'],
     [img('goods0'),'장터','상품을 만들면 손님이 사 가요. 가게 앞을 지나며 금고를 거둬요. 이웃집이나 장식이 가까우면 더 비싸게 팔려요.'],
     [img('goods1'),'손님','퍼즐에서 재료 24개를 모으면 가게마다 손님이 다녀가고 인기 상품이 바뀌어요.'],
     [img('goods2'),'편지','금빛 버튼으로 친구의 부탁을 들어요. 이야기를 마치면 우표를 받아요.'],
     [img('drum'),'불꽃북','조각을 맞추면 북이 차요. 가득 차면 톡! 피버타임에는 판을 두드리는 곳마다 터져요.'],
     [img('face-irum'),'캐릭터','왼쪽 위 얼굴을 눌러 다른 친구로 걸어요. 오른쪽 단추는 저마다의 동작! 북은 드림이만 쳐요. 곁의 이웃은 ♥가 오르고, 한 시간 쉬었다가 또 올라요.'],
     [img('landmark1'),'건물 뽑기','도면을 뽑아 하늘 마을에 세워요. 퍼즐 보상이 늘어요.'],
     [img('festival0'),'도전 퍼즐','얼음, 폭죽, 구름 세 갈래 길이에요. 별을 모으면 마을 사업이 열려요.'],
     [img('landmark3'),'축제','원하는 목표를 골라 등불을 켜요. 마을의 계절도 바꿀 수 있어요.'],
     [img('guide0'),'단짝','함께 걷는 단짝마다 퍼즐을 다르게 도와줘요.'],
     [img('festival2'),'야시장','손님이 원하는 간식을 보고 몇 개씩 만들지 정해요.'],
     [img('festival1'),'별똥별 소풍','열기구로 별을 모아 별자리를 이어요.']
   ].map(topic).join('')+'</div>');
 }
 // ---------------------------------------------------------------- toast
 let toastTimer=0;
 function toast(text,ms=2600){
   const t=$('toast');t.style.width='';
   // A number stays on the line of its thing, and the box hugs two lines too.
   t.textContent=String(text).replace(/ ([+×]\d)/g,'\u00a0$1');globalThis.Phrase?.fix(t);
   if(document.createRange){
     const r=document.createRange();r.selectNodeContents(t);
     const c=getComputedStyle(t),w=r.getBoundingClientRect().width;
     if(w>0&&t.clientHeight>2.6*parseFloat(c.fontSize)+parseFloat(c.paddingTop)*2)t.style.width=Math.ceil(w+parseFloat(c.paddingLeft)*2+1)+'px';
   }
   t.classList.add('show');
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),ms);
 }

 // ---------------------------------------------------------------- work
 const classicStars=()=>S.trail.reduce((n,x)=>n+x,0);
 const stars=()=>classicStars()+(S.post?.stars||0);
 const pathOffset=id=>12*Math.floor(id/12);
 const firstGift=id=>[20,30,40][pathOffset(id)/12];   // materials of that puzzle
 const unlockedStage=id=>id%12===0||!!S.trail[id-1];
 function trailLink(){
   if(!can('classic'))return '';
   const next=HavenWork.challenges.slice(12,24).find(s=>!S.trail[s.id]);
   return '<div class="trails">'+post.link()+'<button class="trailLink skyLink" data-act="journey" data-path="24">'+img('deco11')+'<span><b>구름 바다</b><small>꼬마 고래를 깨워요</small></span> ›</button><button class="trailLink fireLink" data-act="journey" data-path="12">'+img('drum')+'<span><b>불꽃 길</b><small>'+(next?(next.id-11)+'길 '+next.name:'모두 빛나요!')+'</small></span><strong>★ '+stars()+'</strong> ›</button></div>';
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
     '<button class="big '+(fire?'berry':sky?'blue':'green')+'" data-act="challenge" data-i="'+stage.id+'">'+stage.moves+'번 안에 도전'+(S.trail[stage.id]?'':' · 첫 성공 '+img(resGem(HavenWork.challenges[stage.id].res))+' '+firstGift(stage.id))+'</button></div>');
 }
 // The packing table comes first whenever there is a choice to make or a new
 // tool to show. Closing it leaves Dream in the village.
 let packing=null;
 function toolSheet(focus=null){
   const starting=!!packing;
   sheet(HavenToolbox.sheet(S,{img,ui,focus,starting,stage:packing?.stage,goal:packing?.goal}));
   HavenToolbox.see(S);save()
 }
 function award(n,why){
   if(HavenToolbox.ticket(S,n))setTimeout(()=>{if(!$('village').hidden)toast('도구 뽑기권을 받았어요 · '+why+' · 가방의 도구 상자에서 뽑아요!',3400)},1500)
 }
 // A short play opens and closes every episode and every town (cutscene.js).
 const Cutscenes=f=>globalThis.Cutscene?f(Cutscene):null;
 function cut(list,then){
   if(!list)return false;
   save();closeSheet();hero?.cancelInput?.();$('toast').classList.remove('show');
   return Cutscene.play(list,{sound:(n,k)=>sound(n,k),calm:()=>calm.matches,done:()=>{hero?.wake?.();then()}})
 }
 function goWork(res,challenge,stage=null,ready=false){
   if(stage){
     if(Seven.pending(S))return missionSheet();
     const town=Seven.where(stage.post.n).town;
     if(town!==TownPlan.page&&!travel(town,true))return;
     if(cut(Cutscenes(c=>c.due(S,stage.post.n,'start')),()=>goWork(res,challenge,stage,ready)))return;
   }
   if(!ready&&HavenToolbox.asks(S,stage)){
     const site=SITES.find(s=>s.res===res)||SITES[0],plan=stage||HavenWork.challenges[challenge];
     packing={res,challenge,stage,goal:plan?plan.goal:site.name+' · '+resName(site.res)+' 두 배'};
     if(!$('work').hidden){$('work').hidden=true;$('village').hidden=false;Sounds.scene('town',0);render()}
     return toolSheet()
   }
   packing=null;
   house?.leave(true);hero?.cancelInput();
   closeSheet();clearTimeout(toastTimer);$('toast').classList.remove('show');hero?.drum(false);
   const site=SITES.find(s=>s.res===res)||SITES[0];
   $('village').hidden=true;$('work').hidden=false;
   Sounds.scene('puzzle');
   const partner=can('friends')?friends.partner():null;
   const before=bloom?.score();
   HavenWork.start({site,res:RES,sound,celebrate,challenge,bloomNote:()=>bloom?.notice(before),
     helpers:{moves:HavenUpgrades.level(S,'moves'),tools:HavenUpgrades.level(S,'tools'),sparkle:HavenUpgrades.level(S,'sparkle')+HavenTreasure.gift(S)},
     keep:()=>{save();render()},streak:HavenTreasure.run(S),treasure:HavenTreasure.chests(S,{img,ui,resName,resGem,site:site.res,stage,ready:()=>can('build')}),
     tools:HavenToolbox.packed(S,stage),
     crop:n=>{S.res[site.res]=(S.res[site.res]||0)+n;save();return resName(site.res)+' +'+n},
     partner,stage,img,preview:stage&&post.preview,guest:can('concert')?concert.guest():null,golden:can('concert')&&concert.golden(),
     festivalBonus:(g,r)=>[can('fair')&&fair.bonus(g,r),can('friends')&&friends.reward(g,r)?.line,can('plans')&&Blueprints.reward(S,g,r)].filter(Boolean).join('\n'),
     rewardText:stage?resName(stage.post.letter.res)+' +'+stage.post.pack+(can('market')?' · 금화 +'+stage.post.reward:''):Number.isInteger(challenge)&&!S.trail[challenge]?'첫 성공 선물 · '+resName(site.res)+' +'+firstGift(challenge):'',
     collect:(gains,result)=>{
     const earned=Object.values(gains).reduce((a,b)=>a+b,0);
     if(bloom&&result?.harvested&&!stage&&!Number.isInteger(challenge))
       SomangBloom.free(S,RES.findIndex(r=>r.id===site.res),result.freeStars);
     fair.round(gains,result);
     if(can("friends")&&(earned>=24||result?.won))friends.onRound(gains,result);
     if(can("plans"))Blueprints.reward(S,gains,result,true);
     HavenTreasure.after(S,result,earned,!!(stage||Number.isInteger(challenge)));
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
       if(!S.trail[challenge])S.res[site.res]=(S.res[site.res]||0)+firstGift(challenge);
       S.trail[challenge]=Math.max(S.trail[challenge]||0,result.stars);
     }
     if(earned>=24||result?.won)market.newDay();
     if(n>0){S.stats.works++;S.stats.gathered+=n}
     if(earned>=12||result?.won)count('puzzle');
     const encore=can("concert")&&concert.encore(result);
     const message=can("thread")&&StarThread.collect(S,result,site.res,resName);
     save();
     return [message,encore&&encore.name+' 앙코르 · 금화 +2'+(encore.first?' · 금빛 실 +1':'')+(encore.final?' · 황금 불꽃북 획득!':'')].filter(Boolean).join(' / ');
     },
     done:function done(gains,result){
     if(stage&&result?.won&&cut(Cutscenes(c=>c.due(S,stage.post.n,'end')),()=>done(gains,result)))return;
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
     const fresh=can('play')&&play.news();if(fresh)setTimeout(()=>{sound('gift');toast('새 놀이가 열렸어요! · '+fresh,3400)},900)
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
   // A tap opens things where they stand; only the stick moves Dream.
   if(b.closest('#map')&&['welcome','guide','shep'].includes(b.dataset.act))hero?.hello();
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
     case 'resHelp':resHelp(b);break;
     case 'work':b.dataset.res?goWork(b.dataset.res):workSheet(lacking(nextGoal().cost||{}));break;
     case 'satchel':openSatchel();break;
     case 'bloom':bloom?.act(b);break;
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
     case 'cutscene':{const n=i,b=S.post.archive[Math.floor(n/5)]?.branch??0,back=()=>post.card(Math.floor(n/5));cut([...Cutscene.plays(n,'start',b),...Cutscene.plays(n+4,'end',b)].map(q=>({...q,last:''})),back);break}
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
     case 'site':sites.sheet(i);break;
     case 'siteGo':sites.lead(sites.at(i));break;
     case 'siteOff':sites.clear(i);break;
     case 'upgrade':upgrade(i);break;
     case 'welcome':if(b.closest('#sheet'))welcome(i);else welcomeSheet(i);break;
     case 'guide':guideVisit(i);break;
     case 'folk':folkSheet();break;
     case 'cast':{
       const grid=dlg.querySelector('.ctGrid'),top=[dlg.scrollTop,dlg.firstElementChild?.scrollTop||0,grid?.scrollTop||0],same=!!dlg.querySelector('.ctCard');
       castSheet(b.dataset.key);
       if(same){dlg.scrollTop=top[0];dlg.firstElementChild.scrollTop=top[1];dlg.querySelector('.ctGrid').scrollTop=top[2]}
       break
     }
     case 'castGo':if(HavenCast.choose(S,b.dataset.key)){
       save();closeSheet();render();friends.render();paintTunes();
       sound('buddy');hero?.hop();celebrate(innerWidth/2,innerHeight*.5,90);
       setTimeout(()=>{if(!dlg.open&&S.cast.now===b.dataset.key)strike()},420)
     }break;
     case 'castDraw':{
       const key=HavenCast.draw(S);if(!key)break;
       save();sound('draw');
       if(key.miss){sheet(HavenCast.missed(S,key,{img,ui,gem:r=>img(resGem(r))}));setTimeout(()=>sound('lose'),850);render();break}
       castSheet(key,true);setTimeout(()=>{sound('win');celebrate(innerWidth/2,innerHeight*.32,160)},900);render();break
     }
     case 'castSwap':sheet(HavenCast.places(S,b.dataset.key));break;
     case 'castSettle':if(HavenCast.settle(S,b.dataset.key,b.dataset.i===undefined?null:i)){save();sound('buddy');render();friends.render();castSheet(b.dataset.key)}break;
     case 'friends':friends.open(Number.isInteger(i)?i:undefined);break;
     case 'fair':fair.hub();break;
     case 'harvest':harvestAll(b);break;
     case 'levels':levelsSheet();break;
     case 'settings':settingsSheet();break;
     case 'help':helpSheet();break;
     case 'steps':FirstSteps.again();closeSheet();toast('처음 설명을 다시 보여 드릴게요!');break;
     case 'story':if(!cut(Cutscenes(c=>c.plays(0,'start')),()=>render()))talk(STORY.opening,()=>render(),'시작하기');break;
     case 'toggle':S[b.dataset.key]=!S[b.dataset.key];save();applySound();settingsSheet();break;
     case 'wild':wild?.work(i);break;
     case 'ledger':ledgerSheet();break;
     case 'playground':play.hub();break;
     case 'playGo':hero?.cancelInput();hero?.drum(false);play.start(b.dataset.key);break;
     case 'playChest':play.chest();break;
     case 'jobClaim':{
       const n=HavenLedger.claim(S,can,b.dataset.key);if(!n)break;
       const all=S.daily.got.length===S.daily.jobs.length&&HavenToolbox.ticket(S);
       save();sound('win');celebrate(innerWidth/2,innerHeight*.35,90);render();ledgerSheet('금화 +'+n+'! 모두 '+S.market.coins+(all?' · 도구 뽑기권 +1':''));break
     }
     case 'toolbox':packing=null;toolSheet();break;
     case 'toolPick':{
       const from=[dlg.scrollTop,dlg.firstElementChild?.scrollTop||0];
       if(HavenToolbox.toggle(S,b.dataset.key,packing?.stage)){save();sound('make')}
       toolSheet(b.dataset.key);
       dlg.scrollTop=from[0];if(dlg.firstElementChild)dlg.firstElementChild.scrollTop=from[1]
     }
       break;
     case 'toolStart':if(packing){const w=packing;goWork(w.res,w.challenge,w.stage,true)}break;
     case 'toolDraw':{
       const got=HavenToolbox.draw(S);if(!got)break;
       save();sound('draw');sheet(HavenToolbox.reveal(S,got,{img,ui,gem:r=>img(resGem(r))}));render();
       setTimeout(()=>{if(got.miss)return sound('lose');sound('win');celebrate(innerWidth/2,innerHeight*.32,150)},850);break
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
       if(on&&!village3d&&!view3d.asked)toast('이 기기에서는 3D 마을을 그릴 수 없어요.',2400);
       break
     }
     case 'shep':shepTalk();break;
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
   const say=voice||(g.kind==='done'?'천국 같은 마을이 됐어. 고마워, 드림!':g.kind==='work'?'일터에 가서 재료를 모아 오자!':'다음엔 ‘'+g.title+'’ 어때?');
   toast('몽실 · '+say,3000);sound('chirp');
 }
 // ---------------------------------------------------------------- Dream
 const greeted={};
 function heroTick(x,y,moving){
   if(!S||dlg.open)return;
   if(house?.inside){TownLife.tick(x,y);TownCrowd.tick(x,y);return}
   sing(moving);
   if(can('build'))sites.tick(x,y);
   touch?.look();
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
   const near=4.4*.8*2*(TownPlan.tiny||1)/(TownPlan.zoom||1),now=Date.now();
   document.querySelectorAll('#walkers .walker:not(.shopping):not(.frAway):not(.indoor)').forEach(w=>{
     const k=w.dataset.i;if(greeted[k]>now)return;
     const at=w.sight;if(!at||Math.hypot((at.x-x)*2,at.y-y)>near)return;
     greeted[k]=now+9000;sound('chirp');count('hello');
     const h=document.createElement('b');h.className='heroHeart';h.textContent='♥';w.append(h);setTimeout(()=>h.remove(),1100);
   });
 }
 // ---------------------------------------------------------------- drum
 // The round drum at the lower right is one stroke per press. Sixteen
 // strokes once an hour put heart into every building: half an hour of work
 // is done at once. Neighbours close enough to hear it dance along, and
 // twelve strokes give them a heart (friends.js), also once an hour each.
 const DRUM_GOAL=16,DRUM_GAP=60*60*1000,DRUM_BOOST=30*60*1000;
 const drumReady=()=>Date.now()-(S.drumT||0)>=DRUM_GAP;
 const drumRing=n=>$('drumBtn').style.setProperty('--ring',n+'turn');
 function drumChange(on){
   $('map').classList.toggle('dancing',on);
   if(!on)drumRing(0);
 }
 // Whoever is out walking does their own thing (cast.js); Dream drums.
 function strike(){
   if(!S||!hero||$('village').hidden)return;
   const b=$('drumBtn');b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');
   if(house?.inside)return house.drum(strike.k=(strike.k||0)+1);
   if(HavenCast.who(S)===HavenCast.DREAM)hero.stroke();else hero.act();
 }
 // A trick makes everybody nearby hop three times. Hearts come from the drum only.
 function acted(own,ms){
   const c=HavenCast.who(S),m=$('map'),b=$('drumBtn');
   if(!hero.skin.act.quiet)hero.say(c.say,Math.min(1800,ms));
   b.animate?.([{'--ring':'0turn'},{'--ring':'1turn'}],{duration:ms});
   for(let k=0;k<3;k++)setTimeout(()=>{
     if($('village').hidden)return;
     audience(false);m.classList.add('beat');setTimeout(()=>m.classList.remove('beat'),150)
   },ms*(.3+k*.18));
 }
 // The button and the round picture at the top show who is walking.
 function paintCast(){
   const c=HavenCast.who(S),b=$('drumBtn'),go=$('castGo'),drum=c===HavenCast.DREAM;
   b.classList.toggle('goldenDrum',drum&&concert.golden());
   if(b.dataset.who!==c.id){
     b.dataset.who=c.id;b.style.setProperty('--hue',c.hue);
     b.querySelector('img').src=HavenCast.button(c);
     b.setAttribute('aria-label',c.name+' '+c.does);
   }
   go.hidden=!can('cast');
   const n=HavenCast.waiting(S),key=c.id+n;
   if(go.dataset.key!==key){
     go.dataset.key=key;go.style.setProperty('--hue',c.hue);
     go.innerHTML='<span>'+HavenCast.face(c)+'</span>'+(n?'<em>'+n+'</em>':'');
     go.setAttribute('aria-label','캐릭터 고르기 · 지금 '+c.name+(n?' · 뽑기권 '+n+'장':''));
   }
   hero?.wear(HavenCast.skin(c));
 }
 function castSheet(focus,won){sheet(HavenCast.sheet(S,{img,ui,focus,won,can}))}
 $('drumBtn').addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();Sounds.unlock();strike()});
 // The keyboard and screen readers press it with a click that has no pointer.
 $('drumBtn').addEventListener('click',e=>{if(!e.detail)strike()});
 for(const id of ['drumBtn','stick'])$(id).addEventListener('contextmenu',e=>e.preventDefault());
 function drumBeat(n,own){
   const k=own?n:++drumBeat.k;
   sound('beat',k%4===0?3:k%2?1:2);
   // The houses nod along, but never faster than twice a second.
   const m=$('map'),now=performance.now();
   if(now-(drumBeat.at||0)>480){drumBeat.at=now;m.classList.add('beat');clearTimeout(drumBeat.t);drumBeat.t=setTimeout(()=>m.classList.remove('beat'),190)}
   audience(own);
   if(!own){if(k%11===1)hero.say('신난다!');return}
   drumRing(((n-1)%DRUM_GOAL+1)/DRUM_GOAL);
   if(n===DRUM_GOAL&&drumReady()){
     S.drumT=Date.now();
     S.places.forEach(p=>{if(p&&p.t)p.t-=DRUM_BOOST});
     save();render();sound('win');hero.say('아멘!',2200);
     celebrate(innerWidth/2,innerHeight*.4,150);
     if(S.places.some(Boolean))toast('북소리에 건물마다 재료가 모였어요!',2800);
   }else if(n%8===0)hero.say(['좋아요!','둥둥!','준비완료!'][n/8%3]);
 }
 drumBeat.k=0;
 // Everyone on the map, as [element, friend number or -1].
 function neighbours(){
   const out=[],add=(q,who)=>document.querySelectorAll(q).forEach(el=>out.push([el,who(el)]));
   add('#walkers .walker:not(.shopping):not(.frAway):not(.indoor)',el=>+el.dataset.i);
   add('#map:not(.frSheepAway) .shepherd',()=>8);
   add('#map .frPal:not(.frReturn)',el=>+el.dataset.pal);
   add('#crowd .walker:not(.indoor),#map .traveller,#map .visitor,#visits .mkVisitor',()=>-1);
   return out;
 }
 // The sway is danced to its end, so nobody stops with a jerk.
 function settle(el){
   const done=()=>{clearTimeout(el.groove);el.removeEventListener('animationiteration',turn);el.classList.remove('groove')},turn=e=>{if(e.animationName==='groove')done()};
   el.addEventListener('animationiteration',turn);el.groove=setTimeout(done,calm.matches||el.classList.contains('away')?0:1250)
 }
 function audience(own){
   const now=Date.now();
   for(const [el,i] of neighbours()){
     if(Math.hypot((parseFloat(el.style.left)-hero.x)*2,parseFloat(el.style.top)-hero.y)>hero.reach)continue;
     el.classList.add('groove');clearTimeout(el.groove);el.groove=setTimeout(()=>settle(el),900);
     const heard=own&&i>=0?friends.hear(i):null;
     if(heard?.part)cup(el,heard.part);
     else if(heard?.heart){
       cup(el,1);sound('chirp');
       const h=document.createElement('b');h.className='heroHeart big';h.textContent='♥+1';el.append(h);setTimeout(()=>h.remove(),1500);
       const r=el.getBoundingClientRect();celebrate(r.left+r.width/2,r.top+r.height*.3,34);
       if(!S.tuneTip){S.tuneTip=true;save();toast(subject(heard.name)+' 흥이 났어요! ♪가 사라지면 또 올릴 수 있어요',3400)}
       paintTunes();
     }else if((heard||i<0)&&now>(el.sung||0)){
       el.sung=now+500+Math.random()*700;
       const h=document.createElement('b');h.className='heroHeart';h.textContent=heard?.best?'♥':'♪';el.append(h);setTimeout(()=>h.remove(),1100);
     }
   }
 }
 // A little heart over the head fills up with every stroke.
 function cup(el,part){
   let c=el.querySelector('.heartCup');
   if(!c){c=document.createElement('i');c.className='heartCup';el.append(c)}
   c.style.setProperty('--p',Math.round(part*100)+'%');
   clearTimeout(c.t);c.t=setTimeout(()=>c.remove(),part===1?600:2600);
 }
 // ♪ stays over a neighbour while the tune is with them.
 function paintTunes(){
   if(!friends)return;
   for(const [el,i] of neighbours()){
     const on=i>=0&&friends.tune(i)>0,have=el.querySelector('.tune');
     if(on&&!have)el.insertAdjacentHTML('beforeend','<em class="tune" aria-hidden="true">♪</em>');
     else if(!on)have?.remove();
   }
 }
 // Good things make Dream happier; a full heart sets her drumming by herself
 // the next time she stands still.
 let mood=0,sangAt=0;
 function glad(n){mood=Math.min(100,mood+n)}
 function sing(moving){
   const now=Date.now();
   if(mood<100||moving||now-sangAt<45000||!hero?.rejoice())return;
   mood=0;sangAt=now;
 }
 const pokes=['안녕!','아멘!','준비완료!','오늘도 힘내요!'];let pokeN=0;
 // ------------------------------------------------------------- the hand key
 let house=null,touch=null;
 const KIND_WORDS=['안녕! 산책하기 좋은 날이야.','꽃길로 걸으면 기분이 좋아져.','어디 가? 나도 거기 가 봤어!','빵 냄새 나는 쪽으로 가 볼까?','우물가에서 만나자!','오늘도 마을이 반짝반짝해.','집에 놀러 와. 문은 열려 있어!','아까 나비를 따라갔었어.'];
 function indoors(){
   house=HavenHouse.create({S,BUILD,FOLK,PLACES,hero:()=>hero,sound:(n,k)=>sound(n,k),calm:()=>calm.matches,save,render,resName,
     visible:()=>!$('village').hidden&&!document.hidden&&!globalThis.Cutscene?.on,frozen:()=>dlg.open,friend:()=>friends.partner()?S.friends.with:null,home:i=>S.folk[i]?.st==='home',
     talk:i=>friends.open(i),place:i=>placeSheet(i),changed:()=>touch?.look(),
     // The first visit of a day warms the heart of whoever lives there.
     visit:i=>{const h=HavenHouse.init(S),day=HavenHouse.today(),key='v'+i;if(h.day!==day){h.day=day;h.got=[]}if(h.got.includes(key))return 0;h.got.push(key);const n=friends.warm(i,1);save();return n},
     guests:key=>HavenVisits.inside(key).map(p=>({p,who:p.i??null,skin:p.i!=null?HavenCast.skin(HavenCast.look(S,p.i)):p.friend?HavenCast.skin(p.friend):HavenCast.skin(HavenCast.FOLKS[p.look]),line:p.look||0})),
     came:d=>{if(d.who!=null)TownLife.host(d.who,d);TownCrowd.invite(d,d.shop?2:1)},
     left:d=>{HavenVisits.release(d.key);const f=HavenVisits.front(d),at=HavenHero.route(f,f,S.level)[0]||f;hero.placeAt(at.x,at.y);render();save()}});
   let at=0,near=[];
   HavenVisits.bind({level:()=>S.level,calm:()=>calm.matches,hidden:()=>!!house.inside||$('village').hidden,
     doors:()=>{const n=performance.now();if(n-at>1500){at=n;near=house.doors()}return near},
     nod:d=>{if(d.lot!=null)document.querySelector('#lots .lot[data-i="'+d.lot+'"]:not(.away) .bld')?.animate?.([{scale:'1 1'},{scale:'1.04 .96'},{scale:'.98 1.03'},{scale:'1 1'}],{duration:260})}});
   touch=HavenTouch.create({hero:()=>hero,room:()=>house,site:()=>sites.near,build:()=>sites.press(),busy:()=>dlg.open,unlock:()=>Sounds.unlock(),toast,
     people:()=>[...document.querySelectorAll('#lots .who')].map(el=>[el,'w'+el.dataset.act+el.dataset.i]).concat(
       [...document.querySelectorAll('#walkers .walker:not(.shopping):not(.frAway):not(.indoor)')].map(el=>[el,+el.dataset.i]),
       [...document.querySelectorAll('#crowd .walker:not(.indoor)')].map((el,k)=>[el,'c'+k])),
     doors:()=>house.doors(),house:i=>{const p=S.places[i];return p&&(p.home!=null||HavenHouse.SHOPS.includes(p.b))},
     enter:d=>house.enter(d),
     talk:(el,i)=>{
       if(typeof i==='number'){sound('hello');friends.open(i);return true}
       if(el.dataset.act){hero.hello();el.click();return true}
       if(el.querySelector('.walkSay'))return true;
       const b=document.createElement('b');b.className='walkSay';b.textContent=KIND_WORDS[(touch.said=(touch.said||0)+1)%KIND_WORDS.length];el.append(b);sound('chirp');setTimeout(()=>b.remove(),2600);return true
     },
     idle:()=>{if(friends.partner()&&S.friends.with>=0&&S.friends.with<8)friends.open(S.friends.with);else hero.hop()}})
 }
 function heroPoke(){
   const p=S.post;
   const first=['우물에 뭐가 있지?','얼음을 녹이자!','누가 울고 있지?','배가 고픈가 봐!','꽃방석을 만들자!'];
   const last=p.cleared===Campaign.length&&!p.ending;
   const thought=last?'내 자리도 있을까?':first[p.cleared]||StoryMoments.at(p.cleared,p.branch).title+'…';
   glad(34);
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
   house?.leave(true);hero?.cancelInput();hero?.drum(false);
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
     toast(prefix+' · '+before.name+' · '+line,2800)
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
   Cutscenes(c=>{c.book(S);c.warm()});
   TownLife.connect?.({S,img,art,sheet,save,toast,closeSheet});
   const oldVillage=!!saved&&!S.journey&&TownJourney.latest(S)>0;
   TownJourney.init(S);
   townAtlas=TownAtlas.create({S,img,art,sheet,closeSheet,toast,travel,hero:()=>hero});
   concert=HavenConcert.create({S,img,art,sheet,save,render});
   StarThread.init(S);
   plans=Blueprints.create({S,img,sheet,save,render,celebrate,resName,resGem,sound:n=>sound(n)});
   garden=HavenGarden.create({S,PLACES,isDecor,art,img,save,sheet,render,closeSheet,pop,toast});
   sites=HavenSite.create({S,PLACES,BUILD,FOLK,img,art,sheet,closeSheet,save,render,toast,sound:(n,k)=>sound(n,k),calm:()=>calm.matches,
     hero:()=>hero,town:()=>TownJourney.current(S),done:raised,label:()=>{const c=HavenCast.who(S);return c.name+' '+c.does}});
   market=HavenMarket.create({S,PLACES,garden,img,art,save,sheet,render,closeSheet,toast,celebrate,stars,
     pay,canPay,costChips,placeOf,resName,resGem,buildMenu,goWork,lacking,placeSheet,refreshFestival:()=>fair?.paint(),
     made:()=>count('cook'),
     collected:(id,i,n)=>{
       count('till');
       sound('sale');hero?.heart('+'+n);
       const lot=document.querySelector('.lot[data-i="'+i+'"]');
       if(lot){
         const r=lot.getBoundingClientRect(),me=$('hero')?.getBoundingClientRect(),x=r.left+lot.offsetWidth/2,y=r.top+r.height*.3;
         celebrate(x,r.top,40);if(me&&!calm.matches)pour(art('coin'),Math.min(8,2+Math.ceil(n/4)),x,y,me.left+me.width/2,me.top+me.height*.5,0)
       }
       toast(BUILD[id].name+' 금고에서 금화 '+n+'개를 거뒀어요 · 모두 '+S.market.coins,2200);
       render()
     }});
   const tools={S,guide:(x,y)=>hero?.guide(x,y),flyGains,img,art,save,sheet,render,toast,celebrate,goWork,costChips,canPay,pay,placeOf,closeSheet,
     back:()=>fair.hub(),notify:(key,n)=>fair.notify(key,n)};
   HavenToolbox.init(S);
   bloom=globalThis.SomangBloom?.create({...tools,loadVillage3D,hero:()=>hero,sound:(n,k)=>sound(n,k)});
   play=HavenPlay.create({...tools,ui,bloom,sound:(n,k)=>sound(n,k),count,award,resGem,can,calm:()=>calm.matches,upgrade:k=>HavenUpgrades.level(S,k),
     shops:()=>market.shelves().map(g=>({...g,shop:BUILD[g.id].art[(S.places[placeOf(g.id)]?.lv||1)-1]}))});
   wild=HavenWild.create({...tools,count,award,sound:n=>sound(n),hero:()=>hero,calm:()=>calm.matches,ready:()=>can('build')||can('work')});
   friends=HavenFriends.create(tools);
   HavenCast.init(S);
   moon=HavenMoon.create(tools);
   flight=HavenFlight.create(tools);
   scenery=HavenScenery.create(tools);
   fair=HavenFestival.create({...tools,stars,concertLink,friends:()=>friends,moon:()=>moon,flight:()=>flight,
     party:()=>{hero?.hop();glad(100);scenery.party()},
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
     visible:()=>!$('village').hidden&&!document.hidden&&!globalThis.Cutscene?.on,frozen:()=>dlg.open,sound:(n,k)=>sound(n,k),inside:()=>!!house?.inside,touchKey:()=>touch?.press(),skin:()=>HavenCast.skin(HavenCast.who(S)),acted,blocked:heroBlocked,tick:heroTick,
     stick:$('stick'),drumChange,beat:drumBeat,drumKey:strike,poke:heroPoke});
   indoors();
   HavenSight.attach({map:$('map'),wrap:$('mapWrap'),village:$('village')});
   hero.refresh();friends.render();fair.paint();paintTunes();
   globalThis.FirstSteps?.create({S,save,img,sound:(n,k)=>sound(n,k)});
   view3d(!flatView());
   // A new village opens with the play of chapter one, right after the start button.
   const opening=then=>{const seen=()=>{Cutscenes(c=>c.due(S,0,'start'));save();then()};
     if(S.intro||S.post.cleared||!cut(Cutscenes(c=>c.plays(0,'start')),seen))then()};
   if(atFair==='explore'){
     opening(()=>{S.intro=true;S.walkTip=true;save();walkTip()})
   }else if(atFair==='post'){
     if(S.intro&&S.post.cleared>=2)manna();
     opening(()=>{if(!S.intro){S.intro=true;S.walkTip=true;save()}post.open()});
   }else if(!S.intro){
     const start=()=>{S.intro=true;S.walkTip=true;save();render();if(atFair)fair.hub();else walkTip()};
     if(atFair)talk(STORY.opening,start,'축제 초대장 열기');else opening(start);
   }else{if(S.post.cleared>=2||can("build"))manna();advance();render();if(atFair&&!dlg.open)fair.hub();else if(!S.walkTip){S.walkTip=true;save();walkTip()}}
   if(oldVillage&&!dlg.open)toast('가꾼 마을은 마른샘터에 있어요. 지도에서 다른 마을로 떠나 보세요!',4600);
   setInterval(()=>{if(!$('village').hidden&&!dlg.open)render()},30000);
 }
 function walkTip(){
   $('stick').classList.add('hint');
   toast('왼쪽 스틱을 밀어 걸어요!',3600);
   setTimeout(()=>{if(!TownPlan.page&&!dlg.open&&!$('village').hidden)toast('광장 우물에 날개 달린 편지가 있어요!',3000)},3900);
   hero?.cheer();
 }
 titleSlot();
 // While the title is on show, the village of this journey is painted ahead.
 function foresee(){
   if(S||leaving||!active.state)return;
   try{
     const s=structuredClone(active.state);
     SomangPace.init(s,true);TownJourney.init(s);TownPlan.occupy(s.places);
     TownTerrain.render(s,SomangPace.can(s,'fair'),SomangPace.can(s,'build'),art,'ahead')
   }catch{}
 }
 if(document.readyState==='complete')setTimeout(foresee,60);else addEventListener('load',()=>setTimeout(foresee,60),{once:true});
 function showLetter(button,p){
   const n=Number.isSafeInteger(p?.cleared)&&p.cleared>=0?p.cleared:0;
   const finale=n===Campaign.length&&!p?.ending;
   const moment=finale?null:Seven.scene(n,p?.branch);
   const task=button.id==='startPost'&&active.state&&Seven.pending(active.state);
   const entry=task?task.title:Seven.home(p);
   const icon=button.querySelector('img'),pic=art(moment?.art||'goods2');
   if(icon.getAttribute('src')!==pic)icon.setAttribute('src',pic);
   button.querySelector('span').textContent=button.id==='startPost'&&!active.state?'게임 시작':entry;
   const place=task?Seven.names[task.town]:finale?'별마중나루':n>=1080?'무한 여정':Seven.names[Seven.where(n).town];
   button.setAttribute('aria-label',place+' · '+entry);
   if(button.id==='startPost'&&n){
     const ribbon=document.querySelector('#title .titleLine');
     ribbon.textContent='✦ '+place+' ✦';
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
 $('titleSound').onclick=()=>{titleSound=!titleSound;$('titleSound').innerHTML=ui(titleSound?'sound':'mute');$('titleSound').setAttribute('aria-pressed',String(titleSound));
   Sounds.unlock();Sounds.settings(titleSound,titleSound)};
 document.addEventListener('pointerdown',()=>{Sounds.unlock()},{passive:true,once:false});
 Sounds.scene('town',0);Sounds.settings(true,true);
 globalThis.Haven={get state(){return S},get play(){return play},get hero(){return hero},get sites(){return sites},get house(){return house},get touch(){return touch},render,advance,life,nextGoal};
})();
