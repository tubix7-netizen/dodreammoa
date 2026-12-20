(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const {objects}=Orders,names=[...Orders.names,...Buddies.names,...Landmarks.names];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const img=key=>'<img src="art/'+key+(['coin','flower','apple','postbox'].includes(key)?'.svg':'.webp')+'" alt="">';
 const coin=img('coin');
 const cash=n=>coin+' '+n.toLocaleString('ko-KR');
 const venue=k=>'<span class="venue venue'+k+'">'+img('landmark'+k)+img('landmark'+k+'fx')+'</span>';
 const item=(id,level=1)=>id>=26?venue(id-26):id>=18?img('buddy'+(id-18)):img(objects(id)+(id<6&&level>1?'_'+level:''));
 const wardrobe=['기본','벚꽃 정원','달빛 궁전'];
 const styledShop=(s,look)=>look===1?'spring'+s.id:look===2?'moon'+s.id:objects(s.id)+'_3';
 const storeArt=s=>s.level===3?img(styledShop(s,s.look)):item(s.id,s.level);
 const btn=(op,label,style='',index='',alt='')=>'<button type="button" class="'+style+'" data-park="'+op+'" data-pick="'+index+'"'+(alt?' aria-label="'+alt+'"':'')+'>'+label+'</button>';
 const face=k=>'<i class="facePal" style="--pal:'+k%4+(k>=4?';background-image:url(art/guests.webp)':'')+'"></i>';
 const {shops,decor}=Landmarks;
 const where={shops,decor};
 const spot=(x,y,w,layer=y*2)=>'left:'+x+'%;top:'+y+'%;width:'+w+'%;z-index:'+Math.round(layer);
 let active,session;
 function stop(){active?.();active=session=null}
 // Map coordinates are square, so a placement survives any viewport rotation.
 function camera(box,world,onTouch,input={}){
   const touches=new Map(),bounds=()=>box.getBoundingClientRect();
   let s=1,x=0,y=0,fit=false,z=1,base=0,minimum,pan,origin,suppress=0,focus=[.5,.5];
   let gesture='',startMode='',lastFollow=0,gliding,drawnSize,drawnFit;
   const mode=()=>input.mode?.()||'home';
   const manual=()=>mode()==='photo'||mode()==='placing';
   const hero=()=>input.position?.()||[50,50];
   const midpoint=()=>{
     const [p,q]=[...touches.values()];
     return q?[(p[0]+q[0])*.5,(p[1]+q[1])*.5,Math.hypot(p[0]-q[0],p[1]-q[1])]:[...p,0];
   };
   function update(){
     const {width:w,height:h}=bounds();

     x=2*s<=w?(w-s)/2:clamp(x,w-s*1.5,s*.5);
     // Keep Dream out from under the fixed HUD at either end of the trail.
     const margin=mode()==='home'&&s>=h*.995?Math.min(s*.16,h*.17):0;
     y=s<=h?(h-s)/2:clamp(y,h-s-margin,margin*.75);
     if(s!==drawnSize){
       drawnSize=s;
       world.style.width=s+'px';
       world.style.setProperty('--map-px',s+'px');
     }
     world.style.transform='translate3d('+x+'px,'+y+'px,0)';
     focus=[(w/2-x)/s,(h/2-y)/s];
     box.classList.toggle('zoomedOut',s<h*.995);
     if(fit!==drawnFit){
       drawnFit=fit;$('parkFit').setAttribute('aria-pressed',String(fit));
     }
   }
   function resize(){
     const {width:w,height:h}=bounds();
     if(!w||!h)return;
     base=w<h*.9?h*1.075:Math.min(Math.max(w,h*1.025),h*1.12);
     minimum=Math.min(w*.495,h*.77);
     s=fit?minimum:clamp(base*z,minimum,base*2.15);
     fit=s===minimum;z=s/base;
     x=w/2-focus[0]*s;y=h/2-focus[1]*s;
     update();
   }
   function zoom(factor,cx,cy){
     const prior=s;
     s=clamp(s*factor,minimum,base*2.15);
     if(prior===s)return;
     if(mode()==='home'){
       // A pinch changes scale only. Never use its moving midpoint to pan the town.
       const [u,v]=hero(),{width:w,height:h}=bounds();
       const px=x+prior*u/100,py=y+prior*v/100;
       x=(fit?w/2:clamp(px,w*.25,w*.75))-s*u/100;
       y=(fit?h*.54:clamp(py,h*.25,h*.7))-s*v/100;
     }else{
       x=cx-(cx-x)*s/prior;y=cy-(cy-y)*s/prior;
     }
     fit=s===minimum;z=s/base;update();
   }
   const abort=new AbortController(),opts={signal:abort.signal};
   const observer=new ResizeObserver(resize);observer.observe(box);
   function release(){
     if(gesture==='walk')input.release?.();
     gesture='';
   }
   function cancel(){
     release();
     const ids=[...touches.keys()];
     touches.clear();
     if(ids.length)suppress=performance.now()+350;
     for(const id of ids)if(box.hasPointerCapture(id))box.releasePointerCapture?.(id);
   }
   window.addEventListener('blur',cancel,opts);
   window.addEventListener('pagehide',cancel,opts);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()},opts);
   box.addEventListener('pointerdown',e=>{
     if(e.button!==0)return;
     touches.set(e.pointerId,[e.clientX,e.clientY]);
     pan=midpoint();
     if(touches.size===1){
       startMode=mode();gesture='tap';origin=pan.slice(0,2);suppress=0;
     }else{
       release();gesture='pinch';suppress=Infinity;
     }
   },opts);
   box.addEventListener('pointermove',e=>{
     if(!touches.has(e.pointerId))return;
     if(startMode!==mode()||e.pointerType==='mouse'&&e.buttons===0){cancel();return}
     touches.set(e.pointerId,[e.clientX,e.clientY]);
     const now=midpoint();
     if(gesture==='tap'){
       if(Math.hypot(now[0]-origin[0],now[1]-origin[1])<(e.pointerType==='mouse'?5:8))return;
       gesture=manual()?'pan':mode()==='home'&&input.allowed?.()?'walk':'ignore';
       gliding?.cancel();
     }
     suppress=Infinity;
     if(!box.hasPointerCapture(e.pointerId))box.setPointerCapture(e.pointerId);
     if(gesture==='walk'){
       if(!input.allowed()){cancel();return}
       if(fit){fit=false;z=1;focus=hero().map(n=>n/100);resize()}
       input.steer(origin,now.slice(0,2));
     }else if(gesture==='pan'||gesture==='pinch'){
       if(manual()){x+=now[0]-pan[0];y+=now[1]-pan[1]}
       if(pan[2]&&now[2]&&now[2]!==pan[2])zoom(now[2]/pan[2],now[0],now[1]);
       else if(manual())update();
     }
     pan=now;
   },opts);
   function up(e){
     // Implicit touch capture on a child is transferred to the stage on drag.
     if(e.type==='lostpointercapture'&&e.target!==box)return;
     if(!touches.delete(e.pointerId))return;
     release();
     if(touches.size){
       pan=midpoint();
       gesture=touches.size>1?'pinch':manual()?'pan':'ignore';
     }else if(suppress||e.type!=='pointerup')suppress=performance.now()+350;
   }
   for(const event of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(event,up,opts);
   // The mouse can leave the stage before passing the touch slop threshold.
   window.addEventListener('pointerup',up,opts);
   window.addEventListener('pointercancel',up,opts);
   box.addEventListener('click',e=>{
     if(e.detail&&performance.now()<suppress){e.stopPropagation();return}
     if(!e.target.closest('button'))onTouch(clamp((e.clientX-x)*100/s,-44,144),clamp((e.clientY-y)*100/s,13,87));
   },{...opts,capture:true});
   box.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0023),e.clientX,e.clientY)},{...opts,passive:false});
   resize();
   return {
     cancel,
     toggle(all=!fit){fit=all;focus=all||mode()!=='home'?[.5,.5]:hero().map(n=>n/100);z=1;resize()},
     step(f){const r=bounds();zoom(f,r.width/2,r.height/2)},
     center(){const r=bounds();fit=false;focus=[.5,.5];z=Math.min(r.width*.99,r.height*.77)/base;resize()},
     focus(p){focus=[p[0]/100,p[1]/100];z=1;fit=false;resize()},
     follow(u,v){
       if(gesture==='pinch'||fit||mode()!=='home')return;
       const {width:w,height:h}=bounds(),xx=x+s*u/100,yy=y+s*v/100;
       // A small quiet area absorbs short steps and changes of direction.
       const now=performance.now(),dt=clamp(now-lastFollow,6,65);
       lastFollow=now;
       const blend=1-Math.exp(-dt/82);
       const track=(n,a,b,span)=>clamp(n+(clamp(n,a,b)-n)*blend,span*.24,span*.74)-n;
       const dx=track(xx,w*.414,w*.586,w),dy=track(yy,h*.47,h*.59,h);
       if(Math.abs(dx)+Math.abs(dy)>.05){x+=dx;y+=dy;update()}
     },
     glide(p){
       const start=world.style.transform;
       this.near(p);
       const end=world.style.transform;
       if(start!==end&&world.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
         gliding=world.animate([{transform:start},{transform:end}],{duration:470,easing:'ease-in-out'});
     },
     near(p){
       const {width:w,height:h}=bounds();
       if(s<base*.8){fit=false;z=1;focus=[p[0]/100,p[1]/100];resize()}
       const xx=x+s*p[0]/100,yy=y+s*p[1]/100;
       if(xx<w*.25||xx>w*.75||yy<h*.25||yy>h*.64){
         x=w/2-s*p[0]/100;y=h*.45-s*p[1]/100;update()
       }
     },
     stop(){cancel();gliding?.cancel();abort.abort();observer.disconnect()}
   };
 }
 function bringToLife(world,quiet){
   const spots=[[0,13,20,16],[3,20,20,9],[0,34,20,15.6],[2,41,20,9],[3,50,18,11],[1,62,18,11],[0,69,21,15],[2,81,18,9],[0,88,20,15],
     [2,11,49,9],[3,20,49,10],[2,32,47,8],[2,71,46,9],[3,82,48,11],[2,90,47,7],
     [0,9,80,16],[2,24,80,8],[0,36,81,14],[3,43,80,10],[2,51,81,8],[3,60,81,11],[0,69,82,17],[2,77,82,8],[1,92,80,10],
     [0,-24,19,16],[3,-35,19,12],[2,-11,18,9],[0,123,18,14],[2,132,17,8],[3,114,19,12]];
   let html=spots.map(([k,x,y,w])=>'<div class="grove" aria-hidden="true" style="'+spot(x,y,w)+'">'+img('grove'+k)+'</div>').join('');
   if(!quiet()){
     const motes=Array.from({length:24},(_,j)=>'<i style="--i:'+j+';left:'+(j*37%103)+'%;top:'+(22+j*23%54)+'%"></i>').join('');
     const ripples=[0,100].map((x,j)=>[14,27,48,57,77,85].map((y,k)=>'<b style="left:'+(x+Math.sin(k+j)*2)+'%;top:'+y+'%;--i:'+(k+5*j)+'"></b>').join('')).join('');
     html+='<div class="summer" aria-hidden="true">'+motes+ripples+'</div>';
     html+='<div class="dapple" aria-hidden="true"></div>';
   }
   world.insertAdjacentHTML('beforeend',html);
   const trees=world.querySelectorAll('.grove');
   return town=>trees.forEach((el,j)=>{
     const [,x,y,w]=spots[j];
     el.hidden=decor.some(([u,v],i)=>town.decor[i]!=null&&Math.abs(x-u)<w*.4+5&&Math.abs(y-v)<9);
   });
 }
 function enter({state,save,sound,quiet,order,trip,settings,celebrate,reward}){
   stop();
   const town=state.town,screen=$('plaza');
   const guest=Buddies.guest(town);
   const pending=(k=guest)=>state.orderRound?.order||Buddies.order(town,k);
   const area=state.area;
   const namesPal=Buddies.friends;
   const customer=()=>pending().friend??(pending().number-1)%4;
   const guide=[57,37];
   let host,client,life,mode='home',category='decor',placing=null,preview=-1,origin=-1,chosen=-1,menuSlot=-1,promptTimer;
   screen.hidden=false;screen.classList.toggle('parkCalm',quiet());
   screen.setAttribute('aria-label',trip.regions[area]);
   screen.style.setProperty('--landscape','url(art/'+(area?'park'+area:'squarepark')+'.webp)');
   screen.innerHTML='<div class="parkStage"><div id="parkWorld"><i class="parkEdge north" aria-hidden="true"></i><i class="parkEdge" aria-hidden="true"></i></div></div>'+
     '<div class="parkNav">'+btn('menu',img('p2')+'<span>메뉴</span>','action blue')+btn('free','안내 건너뛰기','freePlay')+
     '<button data-park="ledger" id="money" aria-label="마을 수입과 퍼즐 도구"></button>'+
     btn('festival',img('festival0')+'<span>잔치</span>','fairButton')+
     btn('settings',$('game').querySelector('header .gear').innerHTML,'gear','','설정')+'</div>'+
     '<button class="parkRibbon" data-park="diary" aria-label="여행 일지">'+trip.regions[area]+'</button>'+
     '<div id="joybase" aria-hidden="true"><i></i></div><div id="teachTown" hidden></div>'+
     '<div class="parkZoom"><button data-park="zoomIn" aria-label="마을 확대">+</button><button data-park="zoomOut" aria-label="마을 축소">−</button><button id="parkFit" data-park="fit" aria-label="마을 전체 보기"><svg viewBox="0 0 32 32"><path d="M4 12V5H11M21 5H28V12M28 20V27H21M11 27H4V20"/></svg></button></div>'+
     '<div id="parkDock"></div><aside id="parkPanel" hidden></aside><output id="parkNotice" role="status"></output>';
   const world=$('parkWorld'),box=screen.querySelector('.parkStage'),panel=$('parkPanel'),dock=$('parkDock');
   const fair=Festival.run({town,world,screen,shops,decor,img,names,item,btn,ok,modal,home,save,quiet,sound,celebrate,tip,money});
   const landscape=bringToLife(world,quiet);
   const cam=camera(box,world,(x,y)=>{
     if(state.firstShop)return;
     if(placing){tip('점선 자리를 눌러 볼까요?');return}
     if(panel.hidden){
       if(mode==='photo'){life.visit(x,y);return}
       if(mode==='catalog')home();
       host.walked();life.walkTo(x,y);
     }
   },{
     mode:()=>mode,position:()=>life?.position(),allowed:()=>host?.allowed(),
     steer:(origin,point)=>host.steer(origin,point),release:()=>host.release()
   });

   const totalCash=()=>town.shops.reduce((a,shop,i)=>a+Market.due(town,i),0);
   const resumingSale=state.firstShop&&totalCash()>0;
   let tasted=resumingSale,servedFor=0;
   function firstVisitor(a,dt){
     // The first visit is a single transaction. Don't sell twice on a tutorial reload.
     if(!state.firstShop)return true;
     if(a.kind!==0||resumingSale||town.tips)return false;
     if(!tasted&&town.totalSales&&((servedFor+=dt)>4.8||a.bites>.85)){
       tasted=true;money();
     }
     return true;
   }

   function tip(s){
     const el=$('parkNotice');el.innerHTML=s;el.classList.add('pop');
     clearTimeout(promptTimer);promptTimer=setTimeout(()=>el.classList.remove('pop'),2500);
   }
   function money(){
     const el=$('money');
     if(el.dataset.value!==String(town.coins)){
       el.innerHTML=cash(town.coins);el.dataset.value=town.coins;
       el.setAttribute('aria-label','보유 '+town.coins+'코인 · 마을 수입과 퍼즐 도구');
     }
     const c=$('takeCoins'),n=totalCash();
     const display=String(n)+(state.firstShop&&tasted?'ready':'');
     if(c&&c.dataset.value!==display){
       c.dataset.value=display;
       if(state.firstShop){
         c.disabled=!n||!tasted;
         if(n&&tasted){
           c.innerHTML='첫 수입 받기 '+cash(n);
           $('shopHint').textContent=town.tips?'모찌가 벤치에서 꾸벅꾸벅 졸다가 팁도 남겼어. 빵값이랑 같이 받자!':'모찌 볼이 빵빵해졌어! 빵값을 받아 보자. 벤치에서 쉬면 팁도 준대.';
         }else if(n){
           c.innerHTML='모찌가 벤치로 가는 중…';
           $('shopHint').textContent='따끈한 빵을 꼭 안고 어디로 갈까? 저기 하트 벤치가 비었네!';
         }
       }else{
         c.innerHTML=coin+'<span>수입 받기<small>'+(n?'+'+n+' 코인':'손님 맞는 중')+'</small></span>';
         c.classList.toggle('paying',n>0);
       }
     }
     for(const b of world.querySelectorAll('.shopIncome')){
       const id=+b.dataset.pick,due=Market.due(town,id);
       b.hidden=!due||!!placing||!!(state.firstShop&&!tasted);
       if(b.dataset.total!==String(due)){
         b.innerHTML=cash(due);b.dataset.total=due;
         b.setAttribute('aria-label',names[town.shops[id].id]+' 수입 '+due+'코인 · 모두 받기');
       }
     }
   }
   function parcel(op,text,cl,id,pos,alt){
     return '<button type="button" class="plot '+cl+'" style="'+pos+'" data-park="'+op+'" data-pick="'+id+'" aria-label="'+alt+'">'+text+'</button>';
   }
   function paint(){
     landscape(town);
     world.querySelectorAll('.plot').forEach(el=>el.remove());
     let html='';
     for(const kind of ['shops','decor']){
       const store=kind==='shops',active=placing?.kind===kind;
       where[kind].forEach(([x,y],i)=>{
         const value=town[kind][i];
         const occupied=value!==null;
         const type=occupied?(store?value.id:value+6):-1;
         const w=store?20.9+(occupied?value.level-1:0)*.89:(type>=26?16.66:type>=18?13.15:[11,12,13,15,16,17].includes(type)?13:10.45);
         if(occupied){
           let extra='';
           if(store){
             extra='<span class="shopRank">'+img('tile1').repeat(value.level)+'</span>';
             if(value.id===0)extra+='<i class="aroma" aria-hidden="true"><b></b><b></b><b></b></i>';
             if(value.level>1)extra+='<i class="facets" aria-hidden="true"></i>';
             html+=parcel('take',coin,'shopIncome',i,spot(x+7.45,y-w*.59,6,200),'가게 수입 받기');
           }
           if(type>=26&&town.projects[type-26].level>1)extra+='<i class="goldMusic" aria-hidden="true">'+img('tile1')+'</i>';
           if(store&&placing?.type>=26&&preview>=0&&Landmarks.close(i,preview))extra+='<span class="venuePreview">'+coin+' +2</span>';
           const variant=!store?town.paint?.[i]||0:0;
           html+=parcel(store?'building':'ornament',(store?storeArt(value):item(type))+extra,(store?'storeLot shopKind'+value.id+' rank'+value.level:'gardenLot hue'+variant+(type>=26?' projectLot':type>=18&&town.bonds[type-18]>=3?' buddyGold':''))+(active&&origin===i?' lifted':''),i,spot(x,y,w),names[type]+' · '+(store?'가게 관리':'장식 관리'));
         }else if(store&&!placing&&i!==1){
           const ready=Market.unlocks.some((n,k)=>k<6&&n<=town.wins&&!town.shops.some(s=>s?.id===k));
           html+=parcel('buildSpot','<i>'+(ready?'+':'')+'</i>','spareLot '+(ready?'vacant':''),i,spot(x,y,15),i+1+'번 가게 자리 열기');
         }
         if(active&&(!occupied||origin>=0)){
           const show=i===preview;
           if(show)html+=parcel('slot',item(placing.type,store&&origin>=0?town.shops[origin].level:1),'ghostLot',i,spot(x,y,store?21:placing.type>=26?16.66:placing.type>=18?13.15:11,223),'놓을 자리 미리보기');
           html+=parcel('slot',(show?'✓':i===origin?'●':occupied?'⇄':'+')+(influence(placing.type,i)?'<i class="venueCoin">'+coin+'</i>':'')+(fair.match(placing.type,i)?'<b class="paired">'+img('tile0')+'</b>':''),'selectLot '+(show?'picked':''),i,spot(x,y,store?13:9,224), (i+1)+'번 '+(store?'가게':'장식')+' 자리'+(occupied?' · 교환':''));
         }
       });
     }
     if(!placing&&!town.shops[1]){
       html+=parcel('buildSpot',img('deco7'),'welcomeGate',1,spot(50,32,15),'가게 열기');
     }
     world.insertAdjacentHTML('beforeend',html);
     world.classList.toggle('placingNow',!!placing);
     money();
   }
   function home(){
     cam.cancel();host.release();
     screen.querySelector('.postcardTools')?.remove();
     world.inert=false;mode='home';placing=null;preview=origin=chosen=menuSlot=-1;
     dismiss();screen.dataset.mode=mode;
     screen.dataset.guide=state.firstWalk?'story':state.firstShop?'sale':'free';
     const label=state.orderRound?'이어하기':'주문 퍼즐';
     dock.innerHTML=host.mission()+
       '<div class="parkActions">'+btn('catalog',img('deco0')+'<span>꾸미기</span>','action blue')+
       '<button data-park="take" class="action" id="takeCoins"></button>'+
       btn('order',img('tile0')+'<span>'+label+'</span>','action grass')+'</div>';
     paint();host.home();
     for(const el of world.querySelectorAll('.plot,.parkMover,.neigh')){
       el.inert=state.firstWalk?!el.matches('.hostFriend,.shiny'):state.firstShop?!el.matches('.shopIncome'):false;
     }
   }
   const price=id=>Market.prices[id];
   const lock=id=>town.wins<Market.unlocks[id];
   const have=id=>id<6&&town.shops.some(store=>store?.id===id);
   function shopList(group=category,slot=-1){
     cam.cancel();host.release();
     life.cancel();host.clear();
     category=group;chosen=slot;mode='catalog';screen.dataset.mode=mode;
     const stores=category==='shops',projects=category==='projects';
     dock.innerHTML='<div class="storeTray"><div class="trayTabs">'+
       btn('decorList','장식','tab '+(stores||projects?'':'tabOn'))+btn('shopList','가게','tab '+(stores?'tabOn':''))+
       (state.done>=4?btn('projects','명소','tab '+(projects?'tabOn':'')):'')+(town.bonds.some(Boolean)?btn('regulars','선물','tab'):'')+btn('ledger',coin+' 수입','tab')+btn('close','×','dismiss','','꾸미기 닫기')+'</div>'+
       '<div class="trayGrid">'+(projects?projectShelf():Orders.names.map((name,i)=>{
         if((i<6)!==stores)return '';
         const note=have(i)?'영업 중':lock(i)?'퍼즐 '+Market.unlocks[i]+'회':cash(price(i));
         return btn('buy',item(i)+'<b>'+name+'</b><span>'+note+'</span>','shelf'+(lock(i)?' locked':'')+(have(i)?' owned':''),i,name+' '+(have(i)?'영업 중':lock(i)?'퍼즐 '+Market.unlocks[i]+'회 완료 시 열림':price(i)+'코인'));
       }).join(''))+'</div></div>';
     if(projects)return;
     host.lesson(stores?'shopList':'catalog');
     if(stores&&town.wins===1&&!have(1)&&!state.lessons.off)dock.querySelector('[data-park=buy][data-pick="1"]')?.classList.add('tryShop');
   }
   function modal(title,body,actions=''){
     cam.cancel();host.release();
     clearTimeout(promptTimer);$('parkNotice').classList.remove('pop');
     host.clear();life.cancel();life.pause(true);
     panel.hidden=false;box.inert=dock.inert=true;
     for(const el of screen.querySelectorAll('.parkNav,.parkZoom,.sideBooks,#joybase,.parkRibbon'))el.inert=true;
     panel.innerHTML='<section class="sheet" role="dialog" aria-modal="true" aria-label="'+title+'">'+
       btn('cancelPanel','×','dismiss','','닫기')+'<h2>'+title+'</h2><div class="scroll">'+body+(actions?'<div class="actions">'+actions+'</div>':'')+'</div></section>';
     panel.querySelector('.dismiss').focus({preventScroll:true});
   }
   function dismiss(){
     clearPostcard();
     panel.className='';world.style.translate='';life.pause(false);
     panel.hidden=true;box.inert=dock.inert=false;
     for(const el of screen.querySelectorAll('.parkNav,.parkZoom,.sideBooks,#joybase,.parkRibbon'))el.inert=false;
     panel.replaceChildren();
   }
   function ok(key,text,id='',tone='grass'){return btn(key,text,'action '+tone,id)}
   function frameTalk(point){
     panel.className='talkPanel';
     const sheet=panel.firstElementChild;
     const reposition=()=>{
       if(panel.hidden||panel.firstElementChild!==sheet)return;
       const h=box.clientHeight,w=box.clientWidth;
       const scene=world.getBoundingClientRect(),loc=getComputedStyle(world).translate;
       const [px,py]=loc==='none'?[0,0]:loc.split(' ').map(parseFloat);
       const targetX=scene.left-(px||0)+point[0]*scene.width/100,targetY=scene.top-(py||0)+point[1]*scene.width/100;
       const across=h<=520&&w>h;
       const x=across?w*.245-targetX:clamp(targetX,w*.25,w*.75)-targetX;
       const limit=across?h*.73:h-sheet.offsetHeight-h*.08;
       const y=Math.min(0,Math.max(h*.25,limit)-targetY);
       world.style.translate=Math.round(x)+'px '+Math.round(y)+'px';
     };
     reposition();
   }
   function seekOrder(){
     home();host.clear();life.meet(customer());
   }
   function showOrder(id,kind,x,y){
     if(mode!=='home')home();
     cam.near([x,y]);host.acted('friend');
     const job=pending(kind),other=state.orderRound&&kind!==customer();
     const hello=[
       '소풍에 가져갈 따끈한 빵이 필요해.',
       '오늘은 친구에게 꽃다발을 선물하고 싶어.',
       '기다리던 편지에 답장을 쓰고 싶어.',
       '친구들이 목말라해. 시원한 주스를 나눠 주자!',
       '오늘 밤은 우리도 별을 보고 싶어.',
       '회전목마가 한참 달렸더니 배가 고프대.'
     ][job.id];
     client=state.orderRound?job:{...job,friend:kind};
     const amount=Math.min(150,90+5*town.wins);
     const extra=Math.floor(amount/2);
     const rush=state.orderRound?(job.rush?'<p>특급 주문 · 이동 6회 줄이고 도장 두 개!</p>':''):Buddies.available(town)?
       '<button class="rushOrder" data-park="rush" aria-pressed="false"><i></i><span><b>특급 주문</b> 이동 6회 줄이기</span><strong>도장 2개 · +'+extra+'코인</strong></button>':'';
     const chat=Market.favorite(kind)===job.id?Buddies.wishes[kind]:hello;
     const unlock=names.filter((n,i)=>Market.unlocks[i]===town.wins+1);
     const lines=other?'드림아, '+namesPal[customer()]+'의 주문부터 같이 도와줄까?':
       (state.orderRound?'기다리고 있었어! 하던 퍼즐부터 이어 갈까?':chat+' '+job.ask);
     modal(namesPal[kind]+' · '+job.title,
       '<div class="customer">'+face(kind)+'<p>'+lines+'</p></div>'+
       '<div class="recipe">'+item(job.id)+'<span>'+job.icons.slice(0,2).map(key=>img('gem-'+key)).join('')+'</span><b class="jobPay">'+cash(amount+(job.rush?extra:0))+'</b></div>'+
       (!other?rush:'')+
       (!other&&!town.bonds[kind]&&town.orders?'<p class="giftSoon">'+item(18+kind)+' 첫 주문 선물 · '+Buddies.names[kind]+'</p>':'')+
       (unlock.length?'<p class="unlockSoon">완료하면 '+unlock.join(' · ')+' 열림</p>':'')+
       host.inline('order','주문 그림 두 종류를 목표만큼 모아 줘요. 번 코인으로 가게를 열고 마을을 꾸밀 수 있어요.'),
       ok('cancelPanel','나중에','','blue')+ok(other?'order':'playOrder',other?namesPal[customer()]+' 만나기':state.orderRound?'퍼즐 이어하기':'퍼즐 시작'));
     frameTalk([x,y]);
   }
   function paid(a,r,isTip){
     const paired=fair.payment(r,isTip);
     // The visitor has already credited the till. The display and the save follow the same receipt.
     if(mode!=='photo'&&!isTip&&r.milestone?.length){
       tip(r.milestone.map(k=>Landmarks.names[k]).join(' · ')+' 옆에서 여섯 건 판매! 이제 명소를 키울 수 있어요.');
       sound('buddy');
     }
     const photo=isTip&&r.tip>=4;
     if(photo&&Buddies.remember(town,area,r)&&mode!=='photo'){
       tip(namesPal[r.kind]+'와 찍은 첫 사진! 단골 수첩에 넣었어요.');sound('buddy');
     }
     money();save();
     const box=a.el.getBoundingClientRect();
     if(mode==='photo'||box.right<0||box.left>screen.clientWidth||box.bottom<0||box.top>screen.clientHeight)return;
     if(photo)celebrate(box.x+box.width/2,box.y+box.height*.5,75);
     if(!quiet()&&!isTip){
       const id=town.shops.findIndex(s=>s?.id===r.id);
       const store=world.querySelector('.storeLot[data-pick="'+id+'"]');
       store?.firstChild?.animate?.([{scale:'1 1'},{scale:'1.045 .95',offset:.23},{scale:'.97 1.064',offset:.56},{scale:'1 1'}],{duration:420,easing:'ease-out'});
       const counter=world.querySelector('.shopIncome[data-pick="'+id+'"]');
       if(counter&&!counter.hidden){
         const rct=counter.getBoundingClientRect(),x=box.x+box.width*.5,y=box.y+box.height*.42;
         for(let j=0;j<3;j++){
           const c=new Image();c.src='art/'+(j===2&&paired?'tile0.webp':'coin.svg');c.className='coinArc';screen.append(c);
           c.animate([{transform:'translate('+x+'px,'+y+'px) scale(.38)',opacity:0},{opacity:1,offset:.18},
             {transform:'translate('+(x+42*(j-1))+'px,'+(y-63)+'px) scale(1.05) rotate(19deg)',offset:.53},
             {transform:'translate('+rct.x+'px,'+rct.y+'px) scale(.36)',opacity:.25}],{delay:j*65,duration:615,fill:'both',easing:'ease-out'}).onfinish=()=>c.remove();
         }
       }
     }
     const badge=document.createElement('span');badge.className='saleFloat'+(isTip?' thankYou':'');
     badge.innerHTML=(photo?'찰칵! ':isTip?'팁 ':r.bonus?'잔치! ':r.boost?'두 배! ':r.local?'명소! ':'')+coin+'+'+(isTip?r.tip:r.amount);
     badge.style.left=a.x+'%';badge.style.top=(a.y-7.8)+'%';world.append(badge);
     if(!isTip)sound('sale');
     if(!quiet()&&badge.animate){
       badge.animate([{opacity:0,translate:'0 20%',scale:.75},{opacity:1,translate:'0 -22%',scale:1.12,offset:.18},{opacity:1,translate:'0 -60%',scale:1,offset:.7},{opacity:0,translate:'0 -124%'}],{duration:1350,easing:'ease-out'}).onfinish=()=>badge.remove();
     }else setTimeout(()=>badge.remove(),1100);
     if(!isTip&&[4,12,24,40].includes(r.serial)){
       tip(namesPal[[4,12,24,40].indexOf(r.serial)+4]+'도 마을에 놀러 왔어요!');
     }else if(!isTip&&town.visits[r.kind]===3)tip(namesPal[r.kind]+'의 세 번째 방문! 단골 수첩에 선물이 있어요.');
   }
   function hearts(k){
     const n=town.bonds[k];
     return '<span class="buddyHearts" aria-label="우정 도장 '+n+'개">'+[1,2,3].map(j=>'<i class="'+(n>=j?'full':'')+'">'+img('tile0')+'</i>').join('')+'</span>';
   }
   function regulars(){
     const people=namesPal.map((name,k)=>{
       const visits=town.visits[k],wait=Buddies.visits[k]-town.totalSales;
       if(wait>0)return '<article class="future">'+face(k)+'<b>'+name+'</b><span>앞으로 '+wait+'건 더 팔면 놀러 와요</span></article>';
       const gift=town.thanks?.[k]?'단골 선물 받음':visits>=3?btn('gift',cash(30)+' 받기','action grass',k,name+'의 단골 선물 받기'):visits+' / 3회';
       return '<article>'+btn('profile',face(k)+'<b>'+name+'</b>'+hearts(k)+(town.bonds[k]?img('buddy'+k):img('goods'+Market.favorite(k)))+'<strong>›</strong>','viewPal',k,name+'의 우정 수첩')+'<div>'+gift+'</div></article>';
     }).join('');
     const photos=Object.keys(town.photos).length;
     modal('단골 수첩','<p>친구를 눌러 주문을 듣고 선물을 모아요.<br>세 번 사러 온 친구는 30코인도 줘요.</p><div class="regulars">'+people+'</div>',
        ok('ledger','수입 보기','','blue')+ok('album','사진첩 '+photos+'/8','','amber'));
   }
   function postCard(k){
     const r=town.photos[k],scene=['valley','bay','grape','sky'][r.area];
     return '<div class="palPhoto"><div class="palPhotoPic light'+r.sky+'" style="--land:url(art/'+scene+'.webp)">'+(r.look?img(styledShop({id:r.shop},r.look)):img('shop'+r.shop))+item(18+k)+face(k)+img('dream')+'</div><span>'+namesPal[k]+' · '+trip.regions[r.area]+'의 '+['아침','노을','별밤'][r.sky]+'</span></div>';
   }
   function album(){
     const pics=namesPal.map((name,k)=>{
       const present=town.photos[k];
       const body=present?postCard(k):'<div class="blankCard">'+img('buddy'+k)+'<span>'+name+'의 사진</span></div>';
       return btn('profile',body,'postcardBtn',k,name+'의 '+(present?'사진 보기':'사진 모으는 법'));
     }).join('');
     modal('함께 찍은 사진','<p>친구가 가게에 들른 뒤 자기 선물 앞에서 사진을 찍어요. 가장 최근의 한 장씩 간직해요.</p><div class="palAlbum">'+pics+'</div>',ok('regulars','단골 수첩','','blue'));
   }
   function present(k){
     return '<div class="giftReveal '+(town.bonds[k]>=3?'buddyGold':'')+'">'+item(18+k)+'</div>';
   }
   function profile(k){
     if(!Buddies.arrived(town,k)){
       modal(namesPal[k]+'에게서 온 편지',present(k)+'<p>앞으로 '+(Buddies.visits[k]-town.totalSales)+'건 더 팔면 놀러 올게!</p>',ok('regulars','단골 수첩'));return;
     }
     const n=town.bonds[k],where=town.decor.indexOf(12+k);
     const talk=town.photos[k]?Buddies.notes[k]:n?'내 선물이 보이면 꼭 들러서 사진을 찍을게!':pending(k).id===Market.favorite(k)?Buddies.wishes[k]:'내가 준비한 선물이 있어! 오늘 주문을 도와줄래?';
     const info=!n?'첫 주문을 도우면 이 장식을 선물로 받아요.':n<3?'사진 팁 +4코인 · 도장 세 개면 +8코인':'우정 도장 완성! 사진 팁 +8코인';
     modal(namesPal[k]+'의 '+Buddies.names[k],(town.photos[k]?postCard(k):present(k))+
       '<div class="buddyChat">'+face(k)+'<p>'+talk+'</p></div>'+
       '<div class="bondStatus">'+hearts(k)+'<b>'+info+'</b></div>'+
       '<p class="palPref">'+img('goods'+Market.favorite(k))+' '+names[Market.favorite(k)]+'에 가면 1코인을 더 내요.</p>',
       ok('regulars','수첩','','blue')+(n?ok(where<0?'placeGift':'findGift',where<0?'선물 놓기':'구경하기',k,'amber'):'')+
       ok('visitPal',state.orderRound&&customer()!==k?'하던 주문':'만나러 가기',k));
   }
   function chooseGift(k){
     if(!town.bonds[k]){profile(k);return}
     const from=town.decor.indexOf(k+12);
     if(from<0&&!town.decor.includes(null)){
       modal('자리가 가득 찼어요',present(k)+'<p>선물은 단골 수첩에 있어요. 장식을 팔거나 다른 선물을 보관해 자리를 만들어 주세요.</p>',ok('close','마을로'));return;
     }
     home();placement(18+k,from);
   }
   function manageGift(i){
     const k=town.decor[i]-12;
     modal(Buddies.names[k],present(k)+'<div class="buddyChat">'+face(k)+'<p>'+Buddies.notes[k]+'</p></div>'+
       '<p>'+namesPal[k]+'의 사진 팁 +'+(town.bonds[k]>=3?8:4)+'코인 · 보관하면 단골 수첩에서 다시 꺼낼 수 있어요.</p>',
       ok('packGift','보관하기',i,'blue')+ok('moveDecor','옮기기',i,'amber')+ok('profile','수첩 보기',k));
   }
   function orderReceipt(r,more,unlocked){
     const k=r.friend,placed=town.decor.includes(k+12);
     const medal=r.gold?'황금빛 우정!':r.firstGift?namesPal[k]+'의 첫 선물':'배달 성공!';
     const show=r.firstGift||r.gold;
     const thanks=r.gold?'이제 사진을 찍을 때마다 팁을 8코인씩 남길게!':r.firstGift?'내 선물을 놓아 줘. 다음엔 거기서 같이 사진 찍자!':'고마워, 드림아! 또 만나자.';
     const display=show?present(k)+'<strong>'+Buddies.names[k]+'</strong>':'';
     const choice=show&&!placed?ok('placeGift','선물 놓기',k):ok('newShop',unlocked.length?'꾸미기':'다음 주문',unlocked.length?Number(unlocked[0]<6):2);
     modal(medal,display+'<div class="buddyChat">'+face(k)+'<p>'+thanks+'</p></div>'+
       '<div class="bondStatus">'+hearts(k)+'<b>'+(r.rush?'특급 보너스 포함 ':'')+'+'+cash(r.coins)+'</b></div><p>'+r.title+' · 최고 '+r.peak+'콤보<br>'+(r.bonus?'남은 이동 보너스 '+r.bonus+'코인 포함<br>':'')+'다음 '+town.rush+'번 판매 수입은 두 배!</p>'+more,
       ok('cancelPanel','마을 보기','','blue')+choice);
     if(show){sound('buddy');const c=panel.querySelector('.giftReveal').getBoundingClientRect();celebrate(c.x+c.width/2,c.y+c.height/2,126)}
   }
   const lighting=['햇살 가득','노을빛','별이 총총'];
   function skyChoice(){
     return '<div class="skyChoice" role="group" aria-label="마을 시간대">'+lighting.map((label,i)=>
       '<button type="button" data-park="sky" data-pick="'+i+'" aria-pressed="'+(town.sky===i)+'"><i aria-hidden="true"></i><b>'+label+'</b></button>').join('')+'</div>';
   }

   function ledger(){
     const count=state.extraHammers||0;
     const receipts=town.log.map(r=>'<li>'+face(r.kind)+'<b>'+namesPal[r.kind]+'</b>'+img('goods'+r.id)+'<small>'+
       [r.bonus?'잔치 +5':r.favorite?'취향 딱!':'',r.boost?'2배':'',r.local?'명소 +'+r.local:'',r.tip?'팁 +'+r.tip:''].filter(Boolean).join(' · ')+'</small><strong>+'+(r.amount+r.tip)+'</strong></li>').join('');
     modal('마을 수입',
       '<p class="totalSold">누적 판매 '+town.totalSales+'건 · '+cash(town.gross)+' <small>팁 '+town.tips+' 포함</small></p>'+
       '<p>'+(town.rush?'다음 '+town.rush+'번은 판매 수입 두 배!':'퍼즐을 풀면 다음 5번은 판매 수입 두 배!')+'</p>'+
       '<div class="incomeList">'+town.shops.map((s,i)=>s?'<div>'+storeArt(s)+names[s.id]+'<small>'+s.sales+'건</small><b>'+cash(s.till)+'</b></div>':'').join('')+'</div>'+
       '<div class="actions">'+ok('regulars','단골 수첩','','blue')+ok('take','수입 받기 '+cash(totalCash()))+'</div>'+
       '<p class="shopRule">장식 보너스 +'+Market.bonus(town)+'% · 벤치에서 쉬면 팁 +2</p>'+
       '<h3>최근 판매</h3>'+(receipts?'<ol class="receipts">'+receipts+'</ol>':'<p>친구가 계산하면 여기에 기록돼요.</p>')+
       '<div class="hammerShop">'+img('tool0')+'다음 퍼즐에 망치 +1'+btn('hammer',cash(65),'action')+'</div>'+
       '<p>보너스 망치 '+count+'개 준비됨</p>');
   }
   function project(k){
     if(!Landmarks.names[k])return;
     const p=town.projects[k],j=Landmarks.placeOf(town,k),locked=!Landmarks.open(state,k);
     const neighbors=Landmarks.neighbors(town,j);
     const cost=Landmarks.prices[k],canBuy=town.coins>=cost;
     const icon='<div class="projectHero">'+item(26+k)+'</div>';
     const perk='<div class="projectPerk">'+img(['drum','tile1','tool2','tool0'][k])+'<div><b>'+(p.level===1?'키우면 열리는 응원':'새 퍼즐마다')+'</b><br>'+Landmarks.skills[k]+'</div></div>';
     const desc='<div class="buddyChat">'+img('guide'+k)+'<p>'+Landmarks.reasons[k]+'</p></div>';
     if(locked){
       modal(Landmarks.names[k],icon+desc+'<p>'+trip.regions[k]+'에서 '+(3*k+1)+'장을 마치면 지을 수 있어요.</p>',ok('cancelPanel','알겠어요'));return;
     }
     if(j<0){
       const space=town.decor.includes(null),short=!p.bought&&!canBuy;
       const issue=short?'건설 비용이 '+(cost-town.coins)+'코인 부족해요.':!space?'장식 하나를 팔거나 보관해 빈자리를 만들어요.':'코인 표시가 있는 자리를 찾아보세요.';
       modal(Landmarks.names[k],icon+desc+'<p>가까운 가게는 한 건 팔 때마다 2코인을 더 벌어요. 여섯 건을 팔면 명소를 키울 수 있어요.</p>'+perk+'<p>'+issue+'</p>',
         ok('cancelPanel','닫기','','blue')+(short?ok('order','주문 받기'):space?ok('putProject',p.bought?'다시 놓기':cash(cost)+' 자리 고르기',k):''));return;
     }
     const line=neighbors.length?neighbors.map(i=>names[town.shops[i].id]).join(' · ')+'<br>판매 한 건마다 +2코인':'가까운 가게가 없어요. 코인 표시가 있는 자리로 옮겨 봐요.';
     const value=Math.min(p.sales,Landmarks.threshold);
     const rank=p.level===2?'성장 완료 · 주변 판매 '+p.sales+'건':value===Landmarks.threshold?(canBuy?'이제 명소를 키울 수 있어요!':'키우기까지 '+(cost-town.coins)+'코인 남았어요.'):'주변 판매 '+value+' / 6건';
     const meter='<div class="projectMeter"><b>'+rank+'</b><div><i style="width:'+value/6*100+'%"></i></div></div>';
     const grow=p.level===1&&value===Landmarks.threshold&&canBuy?ok('growProject','키우기 '+cash(cost),k):ok('visitProject','연주하러 가기',k);
     modal(Landmarks.names[k],icon+'<p>'+line+'</p>'+meter+perk+
       '<p class="packExplain">보관하면 명소의 효과가 잠시 쉬어요. 꾸미기에서 무료로 다시 놓을 수 있어요.</p>',
       ok('packProject','보관',k,'blue')+ok('moveDecor','옮기기',j,'amber')+grow);
   }
   function buildProject(k){
     if(!Landmarks.open(state,k)||Landmarks.placeOf(town,k)>=0||!town.decor.includes(null)||Landmarks.cost(town,k)>town.coins)return;
     home();placement(26+k);
   }
   function projectShelf(){
     return Landmarks.names.map((name,k)=>{
       const p=town.projects[k],j=Landmarks.placeOf(town,k),ready=Landmarks.open(state,k);
       const text=!ready?(3*k+1)+'장 완료':j>=0?(p.level===2?'성장 완료':p.sales>=6?'키우기':p.sales+' / 6건'):p.bought?'다시 놓기':cash(Landmarks.prices[k]);
       return btn('project',item(k+26)+'<b>'+name+'</b><span>'+text+'</span>','shelf venueCard'+(!ready?' locked':j>=0?' owned':''),k,name+' 명소');
     }).join('');
   }
   function upgradeProject(k){
     if(!Landmarks.improve(town,k))return;
     const point=decor[Landmarks.placeOf(town,k)];
     save();home();cam.focus(point);bounce(point);sound('buddy');
     tip(Landmarks.names[k]+' 완성! 새 퍼즐마다 '+Landmarks.skills[k]);
   }
   function influence(type,i){
     if(type>=26)return Landmarks.neighbors(town,i).length;
     if(type<6)return Landmarks.connected(town,i).length;
     return 0;
   }
   function placementInfo(type,index,swap){
     if(index<0)return type>=26?'코인 표시를 찾아요':'놓을 자리를 톡!';
     const n=influence(type,index);
     if(n)return type>=26?'가게 '+n+'곳에 +2코인씩':'명소 효과 +'+(n*2)+'코인';
     if(type>=26)return '가까운 가게가 없어요';
     return fair.match(type,index)?'잔치 하트 두 배!':swap?'두 자리가 바뀌어요':'이 자리가 좋을까요?';
   }

   function chooseStyle(s,i){
     if(s.level<3)return '';
     return '<div class="storeCloset" role="group" aria-label="가게 외관">'+wardrobe.map((v,n)=>
       '<button data-park="changeLook" data-pick="'+n+'" data-index="'+i+'" aria-label="'+v+' 외관" aria-pressed="'+(n===(s.look||0))+'">'+img(styledShop(s,n))+'<span>'+v+'</span></button>').join('')+'</div>';
   }
   function manage(store,i){
     menuSlot=i;
     const shop=store?town.shops[i]:null;
     const id=store?shop.id:town.decor[i]+6;
     if(id>=26){project(id-26);return}
     if(id>=18){manageGift(i);return}
     const cost=store?Market.upgradeCost(town,i):0;
     const art='<div class="lookAt '+(store?'':'hue'+(town.paint?.[i]||0))+'">'+(store?storeArt(shop):item(id))+'</div>';
     if(store){
       const rate=Market.quote(town,i);
       modal(names[id],art+host.inline('shop','친구가 계산할 때마다 수입이 쌓여요. 가게를 키우면 한 번에 더 많이 벌어요.')+'<div class="rank">'+img('tile1').repeat(shop.level)+'</div>'+chooseStyle(shop,i)+
       '<p class="pairNote">'+item(Festival.pairs[id]+6)+names[Festival.pairs[id]+6]+(fair.match(id,i)?' 옆이라 잔치 하트 두 배!':' 옆에 두면 잔치 하트 두 배!')+'</p>'+
       (Landmarks.extra(town,i)?'<p class="venueSales">'+Landmarks.connected(town,i).map(k=>Landmarks.names[k]).join(' · ')+' 덕분에 +'+Landmarks.extra(town,i)+'코인 포함</p>':'')+
       '<p>한 번에 <b>'+rate+'코인</b> · 받을 수입 '+Market.due(town,i)+'코인</p>'+
       '<p>총 '+shop.sales+'건 판매 · '+shop.gross+'코인 (팁 '+shop.tips+'코인)</p>'+
       '<p>'+(cost?'키우면 한 번에 '+Market.quote(town,i,shop.level+1)+'코인을 벌어요.'+(shop.level===2?' 세 가지 외관도 열려요.':''):'그림을 누르면 무료로 외관이 바뀌어요.')+'</p>',
       ok('moveStore','옮기기',i,'blue')+(cost?ok('upgrade','키우기 '+cash(cost),i):ok('take','수입 받기')));
     }else{
       modal(names[id],art+host.inline('paint','색을 누르면 바로 바뀌어요. 옮기기는 무료예요. 팔면 가격의 절반을 돌려받아요.')+'<div class="paintDots">'+['딸기빛','풀빛','하늘빛'].map((name,num)=>btn('paint','', 'colordot hue'+num+((town.paint?.[i]||0)===num?' selected':''),num,name)).join('')+'</div>'+
       '<p>'+([7,14,15].includes(id)?'물건을 산 친구가 여기서 쉬면 팁을 남겨요.':'색을 골라 우리 마을에 어울리게 꾸며요.')+'</p>',
       ok('sellAsk','팔기 '+cash(price(id)/2),i,'amber')+ok('moveDecor','옮기기',i,'blue'));
     }
   }
   function placement(type,from=-1){
     const kind=type<6?'shops':'decor',list=town[kind];
     const prior=chosen;
     if(from<0&&list.every(v=>v!==null)){tip('자리가 가득 찼어요. 장식을 눌러 팔 수 있어요.');return}
     dismiss();placing={kind,type};origin=from;mode='placing';screen.dataset.mode=mode;
     preview=from<0&&prior>=0&&list[prior]===null?prior:-1;
     cam.center();
     placeBar();paint();host.lesson(from<0?'place':'move');
   }
   function placeBar(){
     const {kind,type}=placing;
     const swapping=origin>=0&&preview>=0&&town[kind][preview]!==null;
     dock.innerHTML='<div class="placeBar">'+item(type)+'<div><b>'+names[type]+'</b><small>'+placementInfo(type,preview,swapping)+'</small></div>'+
       btn('cancelPlace','취소','action blue')+'<button class="action grass" data-park="confirm" '+(preview<0||preview===origin?'disabled':'')+'>'+(origin<0?(type>=26?(Landmarks.cost(town,type-26)?cash(Landmarks.cost(town,type-26))+' 짓기':'놓기'):type>=18?'선물 놓기':cash(price(type))+' 놓기'):swapping?'바꾸기':'옮기기')+'</button></div>';
   }
   function bounce(p){
     const r=world.getBoundingClientRect();
     celebrate(r.left+p[0]*r.width/100,r.top+(p[1]-6)*r.width/100,106);
     const beside=shops.includes(p)?(p[0]>50?-8:8):0;
     life.celebrate(p[0]+beside,p[1]+4);sound('build');
   }
   function commit(){
     if(!placing||preview<0||preview===origin)return;
     const {kind,type}=placing,pos=where[kind][preview],placingNew=origin<0;
     if(placingNew){
       if(!(type>=26?Landmarks.position(state,type-26,preview):type>=18?Buddies.place(town,type-18,preview):Market.buy(town,type,preview))){tip('빈자리를 다시 골라 주세요.');return}
       if(kind==='shops')town.nextShop=type;
     }else{
       if(!Market.move(town,kind,origin,preview))return;
       if(kind==='decor'&&town.paint){
         const p=town.paint;[p[origin],p[preview]]=[p[preview]||0,p[origin]||0];
       }
     }
     save();home();life.refresh();cam.focus(pos);bounce(pos);
     if(type>=26){tip(names[type]+' · '+placementInfo(type,where[kind].indexOf(pos),false));return}
     tip(fair.match(type,where[kind].indexOf(pos))?'찰떡궁합! 손님이 살 때마다 잔치 하트 두 배':placingNew&&kind==='shops'?names[type]+' 문 열었어요!':kind==='shops'?'새 자리로 이사했어요!':'장식 보너스 +'+Market.bonus(town)+'% · 가게 수입에 반영돼요');
   }
   function collect(){
     const n=Market.collect(town);
     if(!n){if(!panel.hidden)dismiss();tip('친구가 가게에서 계산하면 코인이 쌓여요.');return}
     dismiss();
     const first=state.firstShop;
     if(first){state.firstShop=false;state.lessons.town_income=true;screen.dataset.guide='free'}
     save();
     const dest=$('money').getBoundingClientRect();
     if(!quiet()){
       for(const el of world.querySelectorAll('.shopIncome:not([hidden])')){
         const r=el.getBoundingClientRect();
         for(let j=0;j<4;j++){
           const c=new Image();c.src='art/coin.svg';c.className='coinArc';screen.append(c);
           const x=r.left+r.width/2,y=r.top;
           c.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x+j*19-30)+'px,'+(y-65)+'px) scale(1.17)',offset:.32},{transform:'translate('+dest.left+'px,'+dest.top+'px) scale(.6)'}],{duration:560+j*44,easing:'ease-in-out',fill:'both'}).onfinish=()=>c.remove();
         }
       }
     }
     money();sound('mail');
     if(first){
       home();host.clear();
       modal('모찌의 쫑긋한 두 귀','<div class="customer">'+face(0)+'<p>냠, 딸기 쏙쏙! 아까 개울 건너에서 “메에!” 하니까 작은 목소리로 “메에!” 하고 답하더라. 몽실이한테도 알려 줄래?</p></div>'+
         '<p class="firstEarn">빵집 수입 +'+cash(n)+' · 꽃집도 열 수 있어요!</p>',
         ok('flowers','꽃집 보러 가기','','blue')+ok('meet','몽실이 만나기'));
       frameTalk([59,60]);
     }else{
       host.lesson('income');tip('가게 수입 +'+n+'코인!');
     }
   }

   function cancel(){
     if(!panel.hidden){dismiss();if(mode==='home')host.home()}
     else if(placing){const from=origin,type=placing.type;home();cam.toggle(false);if(from<0&&type>=26)shopList('projects');else if(from<0&&type<18)shopList()}
     else if(mode==='catalog'||mode==='photo'){home();cam.focus(life.position())}
     else settings();
   }
   function purchase(type){
     if(have(type)){manage(true,town.shops.findIndex(s=>s?.id===type));return}
     const wins=Market.unlocks[type]-town.wins,missing=price(type)-town.coins;
     if(wins>0||missing>0){
       modal(names[type],'<div class="lookAt">'+item(type)+'</div><p>'+(wins>0?'퍼즐을 '+wins+'번 더 깨면 열려요.':missing+'코인이 더 필요해요.')+'</p>',
         (totalCash()&&wins<=0?ok('take','수입 받기','','amber'):'')+ok('order','주문 퍼즐'));
       return;
     }
     placement(type);
   }
   let postcardURL='',shooting=false;
   function clearPostcard(){
     if(postcardURL){URL.revokeObjectURL(postcardURL);postcardURL=''}
   }
   function photoMode(){
     home();host.clear();life.cancel();
     mode='photo';screen.dataset.mode=mode;world.inert=true;cam.focus(life.position());
     const controls=document.createElement('div');controls.className='postcardTools';
     controls.innerHTML=btn('photoBack','×','lensClose','','사진 모드 닫기')+
       '<div class="photoRow">'+btn('photoTime','<i class="clockIcon"></i>시간대')+
       btn('photoPose',img('drum')+'연주')+
       btn('shoot','<i></i>','shutter','','엽서 찍기')+
       btn('zoomOut','<strong>−</strong>축소')+
       btn('zoomIn','<strong>+</strong>확대')+'</div>';
     screen.append(controls);
     globalThis.VillageCapture?.prepare?.(world,area)?.catch?.(()=>{});
     tip('화면을 끌어 구도를 잡고, 드림이가 설 곳을 눌러요.');
   }
   async function photograph(){
     if(shooting||mode!=='photo')return;
     shooting=true;life.pause(true);
     const controls=screen.querySelector('.postcardTools');
     controls.inert=true;box.inert=true;
     sound('mail');
     try{
       const blob=await VillageCapture.take({world,screen,sky:town.sky,area,title:trip.regions[area]});
       if(listener.signal.aborted||mode!=='photo')return;
       if(!blob)throw Error('Empty image');
       clearPostcard();postcardURL=URL.createObjectURL(blob);
       modal('내 마을 엽서','<img class="myPostcard" alt="내가 꾸민 '+trip.regions[area]+' 엽서" src="'+postcardURL+'"><p>사진을 길게 눌러 보관할 수도 있어요.</p>',
         ok('cancelPanel','다시 찍기','','blue')+'<a class="action grass" href="'+postcardURL+'" download="드림이의_'+trip.regions[area].replaceAll(' ','_')+'.png">엽서 저장</a>');
     }catch(err){
       if(!listener.signal.aborted)tip('사진을 다 담지 못했어요. 잠시 후 다시 찍어 주세요.');
     }finally{
       shooting=false;controls.inert=false;
       if(panel.hidden){box.inert=false;life.pause(false)}
     }
   }
   const listener=new AbortController();
   const lambs=Lambs.run({world,state,sound,quiet,signal:listener.signal});
   const sky=VillageSky.run({world,screen,town,quiet,signal:listener.signal});
   Sounds.scene('town',town.sky);
   function click(e){
     if(e.target===panel){cancel();return}
     const b=e.target.closest('[data-park]');if(!b)return;
     const i=Number(b.dataset.pick),a=b.dataset.park;
     sound('tap');
     if(fair.action(a,i,b))return;
     if(a==='fairDecor'){home();shopList('decor');return}
     if(a==='menu'){
       modal('마을 메뉴','<div class="townMenu">'+[['map','p2','지도'],['diary','p1','여행 일지'],['book','p11','복 도감'],['fruits','apple','열매 나무'],['mail','postbox','우편 배달'],['regulars','goods0','단골 수첩'],['help','dream','게임 방법']].map(([op,key,name])=>btn(op,img(key)+name)).join('')+'</div>'+skyChoice()+
         btn('photoMode','<i></i>내 마을 엽서 찍기','takePostcard')+
         (state.done>=3?'<button data-park="walkPals" class="lambSwitch" aria-pressed="'+!!town.walkPals+'"><span class="littleLamb"><i></i></span><span class="littleLamb lamb1"><i></i></span><b>두리와 솔이</b><strong>'+(town.walkPals?'쉬게 하기':'같이 산책')+'</strong></button>':''));
       return;
     }
     if(a==='help')dismiss();
     if(host.click(a,i,b))return;
     switch(a){
       case 'settings':cam.cancel();host.release();if(!state.firstShop&&!state.firstWalk)life.cancel();settings();return;
       case 'help':life.cancel();trip.help();return;
       case 'order':seekOrder();return;
       case 'playOrder':order(client||pending());return;
       case 'catalog':case 'decorList':shopList('decor');return;
       case 'flowers':shopList('shops');return;
       case 'shopList':shopList('shops',chosen);return;
       case 'buildSpot':shopList('shops',i);return;
       case 'photoMode':photoMode();return;
       case 'photoBack':if(!shooting)cancel();return;
       case 'photoTime':town.sky=(town.sky+1)%3;sky.apply(town.sky);Sounds.scene('town',town.sky);save();tip(lighting[town.sky]);return;
       case 'photoPose':life.drum();return;
       case 'shoot':photograph();return;
       case 'projects':shopList('projects');return;
       case 'project':project(i);return;
       case 'putProject':buildProject(i);return;
       case 'growProject':upgradeProject(i);return;
       case 'visitProject':{
         const point=decor[Landmarks.placeOf(town,i)];if(!point)return;
         home();host.clear();cam.focus(point);life.celebrate(point[0],point[1]+4);return;
       }
       case 'packProject':
         if(Landmarks.store(town,i)){save();home();life.refresh();tip('명소를 보관했어요. 꾸미기에서 다시 놓을 수 있어요.')}return;
       case 'buy':purchase(i);return;
       case 'building':manage(true,i);return;
       case 'ornament':manage(false,i);return;
       case 'ledger':ledger();return;
       case 'regulars':regulars();return;
       case 'sky':town.sky=i;sky.apply(i);Sounds.scene('town',i);save();cancel();tip(lighting[i]+' · '+trip.regions[area]);return;
       case 'walkPals':
         if(state.done<3)return;
         town.walkPals=!town.walkPals;save();home();cam.focus(life.position());sound('mail');
         tip(town.walkPals?'두리와 솔이가 달려오고 있어요!':'두리와 솔이가 초원에서 쉬어 가요.');return;
       case 'visitPal':
         if(!Buddies.arrived(town,i))return;
         home();host.clear();life.meet(state.orderRound?customer():i);return;
       case 'placeGift':chooseGift(i);return;
       case 'profile':profile(i);return;
       case 'album':album();return;
       case 'packGift':
         if(Buddies.store(town,i)){save();home();life.refresh();tip('단골 수첩에 소중히 보관했어요.')}return;
       case 'findGift':{
         const index=town.decor.indexOf(i+12);
         if(index>=0){home();host.clear();const point=decor[index];cam.focus(point);life.celebrate(point[0],point[1]+4)}
         return;
       }
       case 'rush':{
         if(!client||state.orderRound||!Buddies.available(town))return;
         client.rush=!client.rush;
         b.setAttribute('aria-pressed',String(client.rush));
         const amount=Math.min(150,90+5*town.wins);
         panel.querySelector('.jobPay').innerHTML=cash(client.rush?amount+Math.floor(amount/2):amount);
         return;
       }
       case 'gift':{
         if(!(town.visits[i]>=3)||town.thanks?.[i])return;
         (town.thanks??={})[i]=true;town.coins+=30;
         save();money();regulars();sound('win');tip(namesPal[i]+'의 단골 선물 +30코인!');return;
       }
       case 'take':collect();return;
       case 'close':case 'cancelPanel':case 'cancelPlace':cancel();return;
       case 'zoomIn':cam.step(1.24);if(mode!=='photo')host.lesson('camera');return;
       case 'zoomOut':cam.step(1/1.24);if(mode!=='photo')host.lesson('camera');return;
       case 'fit':cam.toggle();host.lesson('camera');return;
       case 'slot':if(placing){preview=i;paint();placeBar();host.lesson('confirm')}return;
       case 'confirm':commit();return;
       case 'moveStore':placement(town.shops[i].id,i);return;
       case 'moveDecor':placement(town.decor[i]+6,i);return;
       case 'paint':
         town.paint??={};town.paint[menuSlot]=i;save();paint();manage(false,menuSlot);return;
       case 'sellAsk':
         modal('장식을 팔까요?', '<p>'+names[town.decor[i]+6]+'을 팔면 '+price(town.decor[i]+6)/2+'코인을 돌려받아요.</p>',ok('cancelPanel','취소','','blue')+ok('sell','팔기',i,'amber'));
         return;
       case 'sell':{
         const n=Market.sell(town,i);
         if(!n)return;
         if(town.paint)delete town.paint[i];
         save();home();life.refresh();tip(n+'코인을 돌려받았어요.');return;
       }
       case 'changeLook':{
         const at=Number(b.dataset.index),s=town.shops[at];
         if(!s||s.level!==3||!wardrobe[i]||s.look===i)return;
         s.look=i;save();paint();sound('build');
         for(const icon of panel.querySelectorAll('[data-park=changeLook]'))icon.setAttribute('aria-pressed',String(icon===b));
         const picture=panel.querySelector('.lookAt img');
         picture.src='art/'+styledShop(s,i)+'.webp';
         if(!quiet())picture.animate([{scale:.81},{scale:1.07,offset:.67},{scale:1}],260);
         return;
       }
       case 'upgrade':
         if(Market.upgrade(town,i)){
           save();home();life.refresh();cam.focus(shops[i]);bounce(shops[i]);
           tip(names[town.shops[i].id]+(town.shops[i].level===3?' · 가게를 누르면 외관을 바꿀 수 있어요!':' 2단계!'));return;
         }
         tip('코인이 더 필요해요. 수입을 받거나 주문 퍼즐을 해 보세요.');return;
       case 'hammer':
         if((state.extraHammers||0)>=3){tip('이미 보너스 망치 3개를 챙겼어요.');return}
         if(town.coins<65){tip('망치를 사려면 '+(65-town.coins)+'코인이 더 필요해요.');return}
         state.extraHammers=(state.extraHammers||0)+1;town.coins-=65;save();money();ledger();
         sound('power');tip('다음에 새로 시작하는 퍼즐에 망치 +1');return;
     }
   }
   screen.addEventListener('click',click,{signal:listener.signal});
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!shooting&&!document.querySelector('dialog[open]')){e.preventDefault();cancel()}
   },{signal:listener.signal});
   town.feet??={};
   life=ParkLife.run({town,world,lambs,sound,quiet,guide,area,shops,decor,onSale:(a,r)=>paid(a,r,false),onTip:(a,r)=>paid(a,r,true),
     canVisit:firstVisitor,open:()=>!state.firstWalk&&(!state.firstShop||life.position()[0]>=41),
     initial:town.feet[area],customer:customer(),onFriend:showOrder,
     onMove:(x,y,moving)=>{
       if(mode==='home')cam.follow(x,y);
       if(!moving){town.feet[area]=[x,y];save()}
     }});
   host=Neighborhood.run({trip,state,save,world,life,guide,cam,screen,dock,panel,btn,ok,img,coin,cash,spot,modal,dismiss,home,frameTalk,tip,quiet,celebrate,sound,signal:listener.signal});
   session={meet:host.meet,refresh:()=>{save();home();host.resume()},home,quest:host.quest,teach:host.clear};
   cam.focus(state.firstShop?[53,57]:town.feet[area]||(state.firstWalk?[50,48]:[50,50]));
   home();
   if(state.firstShop&&life.position()[0]<41)life.visit(42,66,()=>cam.glide([53,60]),1);
   if(!reward)host.resume();
   if(reward){
     const idx=town.shops.findIndex(s=>s?.id===reward.id);
     cam.focus(shops[idx]);bounce(shops[idx]);
     const unlocked=names.map((n,i)=>Market.unlocks[i]===town.wins?i:-1).filter(id=>id>=0);
     const more=unlocked.length?'<div class="newArrivals">'+unlocked.map(id=>'<span>'+item(id)+names[id]+'</span>').join('')+'</div><p>이제 마을에 놓을 수 있어요!</p>':'';
     orderReceipt(reward,more,unlocked);
   }
   panel.addEventListener('click',e=>{
     const n=e.target.closest('[data-park=newShop]');
     if(!n)return;
     dismiss();
     if(n.dataset.pick==='2'){seekOrder();return}
     shopList(n.dataset.pick==='1'?'shops':'decor');
   },{signal:listener.signal});

   active=()=>{
     host.stop();
     listener.abort();clearPostcard();clearTimeout(promptTimer);
     cam.stop();life.stop();screen.hidden=true;screen.replaceChildren();
   };
 }
 globalThis.Plaza={face,enter,stop,meet:()=>session?.meet(),refresh:()=>session?.refresh(),quest:()=>session?.quest(),teach:()=>session?.teach(),home:()=>session?.home()};
})();
