// The flower garden is shared by a village's chapters, never by save slots.
// Stars are a lifetime total. Re-decorating doesn't spend another currency.
globalThis.SomangBloom=(()=>{
 'use strict';
 const plots=[
   {name:'꽃밭',need:1,items:[[0,'하트 꽃밭'],[2,'토끼 나무'],[5,'봄꽃 나무']]},
   {name:'쉼터',need:6,items:[[1,'하트 의자'],[6,'오리 분수'],[8,'딸기 소풍']]},
   {name:'길목',need:15,items:[[3,'별빛 등불'],[4,'선물 풍선'],[7,'꽃 아치']]}
 ];
 const builds=['tulips','bench','bunny','lamp','balloons','blossom','fountain','arch','picnic'];
 const items=plots.map(p=>p.items.map(([id])=>id));
 const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
 function init(S){
   const prev=S.bloom;
   const chosen=items.map((row,i)=>row.includes(prev?.chosen?.[i])?prev.chosen[i]:null);
   const best=Array.from({length:6},(_,i)=>Math.min(3,count(prev?.best?.[i])));
   S.bloom={chosen,best,seen:Math.min(plots.length,count(prev?.seen))};
   return S.bloom
 }
 function score(S){
   const sum=row=>Array.isArray(row)?row.reduce((n,v)=>n+Math.min(3,count(v)),0):0;
   // HavenPlay normalizes legacy marks on load. Reading an award or drawing
   // the town must not advance its daily clock, or mutate an active round.
   const mini=(globalThis.HavenPlay?.KINDS||[]).reduce((n,k)=>n+sum(S.play?.stars?.[k]),0);
   return Math.max(count(S.post?.cleared),count(S.post?.stars))+sum(S.trail)+sum(S.bloom?.best)+mini
 }
 const opened=n=>plots.filter(p=>n>=p.need).length;
 function free(S,i,stars){
   if(!Number.isInteger(i)||i<0||i>=6)return;
   S.bloom.best[i]=Math.max(S.bloom.best[i],Math.min(3,count(stars)))
 }
 function change(S,i,id){
   if(!Number.isInteger(i)||i<0||i>=opened(score(S)))return false;
   if(id!==null&&!items[i].includes(id))return false;
   S.bloom.chosen[i]=id;return true
 }
 function notice(S,before){
   const after=score(S);
   if(after<=before||opened(before)===plots.length)return '';
   const first=opened(before),now=opened(after);
   const label=now>first?(first?'꽃뜰에 '+plots[now-1].name+' 열림!':'마을에서 꽃뜰을 꾸며요!'):
     '꽃뜰 '+plots[now].name+'까지 별 '+(plots[now].need-after)+'개';
   return '<span class="bloomNote"><img src="art/gem-flower.webp" alt="">'+label+'</span>'
 }
 // Two beds by the old well and a pair of matching decorations by the path.
 // Positions are relative to the fountain, including on reshaped islands.
 function plantings(S,gate,art){
   const n=opened(score(S));
   if(!gate||!n)return '';
   return [[0,-2.83,2.12,2.16],[1,2.83,2.12,2.16],[2,-2.96,9.65,1.68],[2,2.96,9.65,1.68]].map(([i,dx,dy,w],k)=>{
     const id=S.bloom.chosen[i];if(i>=n||id==null)return '';
     const y=gate.y+dy;
     return '<span class="bloomPlant" data-building="'+builds[id]+'" style="left:'+(gate.x+dx)+'%;top:'+y+'%;width:'+w+'%;z-index:'+Math.round(y*10-1)+';--delay:'+(-1.7*k)+'s">'+
       '<img src="'+art('deco'+id)+'" alt=""><i></i></span>'
   }).join('')
 }
 function create({S,img,art,sheet,closeSheet,save,toast,hero,sound,celebrate,loadVillage3D}){
   init(S);
   const $=id=>document.getElementById(id);
   const button=$('bloomGo'),plants=$('bloomPlants');
   let page=0,draft=[],last='';
   function render(){
     const n=opened(score(S));
     button.hidden=!n;
     button.classList.toggle('fresh',n>S.bloom.seen);
     button.setAttribute('aria-label',n>S.bloom.seen?'꽃뜰 · 새 장식이 있어요':'꽃뜰 꾸미기');
     const html=plantings(S,TownPlan.props.find(p=>p.kind==='fountain'),art);
     if(html!==last){plants.innerHTML=html;last=html}
   }
   const preview=()=>draft.map((id,i)=>id==null?'':'<span class="bloomSpot bp'+i+'">'+img('deco'+id)+(i===2?img('deco'+id):'')+'</span>').join('');
   // Loading the close-up is optional. It must not change the selected view
   // or a draft, even if the player leaves before the file is ready.
   function inspect(panel,on){
     const frame=panel.querySelector('.bloomScene'),toggle=panel.querySelector('.bloomLook');
     frame.classList.toggle('inspecting',on);
     toggle.setAttribute('aria-pressed',String(on));
     toggle.textContent=on?'꽃뜰 보기':'우물 보기';
     const note=panel.querySelector('.bloomHint');
     if(frame.querySelector('.bloomCloseup')){
       frame.querySelector('.bloomCloseup').remove();
       note.textContent=note.dataset.restore;
       delete note.dataset.restore
     }
     if(!on)return;
     note.dataset.restore=note.textContent;
     note.textContent='우물을 불러와요.';
     const slot=document.createElement('div');
     slot.className='bloomCloseup';
     slot.innerHTML=img('grove1');
     frame.append(slot);
     const live=()=>slot.isConnected&&panel.closest('dialog')?.open;
     loadVillage3D().then(api=>{
       if(live())return api.turnWell(slot,()=>{if(live())note.textContent='3D를 불러오지 못했어요.'})
     }).then(()=>{
       if(!live())return;
       note.textContent='우물을 손가락이나 방향키로 돌려 봐요.';
       if(toggle.matches(':focus-visible'))slot.querySelector('canvas')?.focus({preventScroll:true})
     }).catch(()=>{
       if(live())note.textContent='3D를 불러오지 못했어요.'
     })
   }
   function select(i){
     const plot=plots[i],stars=score(S),locked=stars<plot.need;
     page=i;
     const panel=$('bloomPanel');
     inspect(panel,false);
     panel.querySelectorAll('.bloomTabs button').forEach((b,j)=>{
       b.setAttribute('aria-pressed',String(i===j));
       b.classList.toggle('planted',draft[j]!=null)
     });
     panel.querySelector('.bloomTray').innerHTML=plot.items.map(([id,name])=>
       '<button data-act="bloom" data-petal="try" data-i="'+id+'" aria-pressed="'+(draft[i]===id)+'">'+img('deco'+id)+'<b>'+name+'</b></button>').join('');
     panel.querySelector('.bloomClear').disabled=draft[i]==null;
     panel.querySelector('.bloomDone').disabled=locked||draft.every((id,j)=>id===S.bloom.chosen[j]);
     panel.querySelector('.bloomHint').textContent=locked?'별 '+(plot.need-stars)+'개를 더 모으면 꾸밀 수 있어요.':
       '퍼즐과 놀이터에서 모은 별은 그대로 남아요.';
     panel.querySelector('.bloomScene').dataset.plot=i;
     panel.querySelector('.bloomModel').innerHTML=preview();
   }
   function open(){
     const stars=score(S),n=opened(stars);if(!n)return;
     draft=S.bloom.chosen.map((id,i)=>i<n?id:null);
     const empty=draft.slice(0,n).indexOf(null);
     page=empty<0?0:empty;
     if(S.bloom.seen<n){S.bloom.seen=n;save();render()}
     sheet('<div id="bloomPanel">'+
       '<h2 id="sheetTitle">'+img('gem-flower')+'소망 꽃뜰</h2>'+
       '<div class="bloomScene"><span class="bloomScore">★ '+stars+'</span>'+img('grove1','bloomWell')+
       '<button class="bloomLook" data-act="bloom" data-petal="look" aria-pressed="false">우물 보기</button>'+
       '<div class="bloomModel"></div>'+img('hero','bloomDream')+'<i></i><i></i><i></i></div>'+
       '<div class="bloomTools"><div class="bloomTabs">'+plots.map((p,i)=>
         '<button data-act="bloom" data-petal="tab" data-i="'+i+'">'+p.name+(stars<p.need?' <small>★ '+p.need+'</small>':'')+'</button>').join('')+
       '</div><div class="bloomTray"></div><p class="bloomHint" role="status"></p>'+
       '<div class="bloomRow"><button class="bloomClear" data-act="bloom" data-petal="clear">비우기</button>'+
       '<button class="big green bloomDone" data-act="bloom" data-petal="apply">마을에 놓기</button></div></div></div>');
     select(page)
   }
   function act(b){
     const a=b.dataset.petal,id=Number(b.dataset.i);
     if(!a)return open();
     const panel=$('bloomPanel');if(!panel||!panel.contains(b))return;
     if(a==='look'){inspect(panel,b.getAttribute('aria-pressed')!=='true');return}
     const n=opened(score(S));
     // Locked items can be tried on. A preview never goes into a save slot.
     if(page>=n)draft[page]=null;
     if(a==='tab'){if(plots[id])select(id);return}
     if(a==='try'||a==='clear'){
       if(a==='try'&&!items[page].includes(id))return;
       draft[page]=a==='clear'?null:id;
       const focused=document.activeElement===b;
       select(page);
       if(focused)panel.querySelector('.bloomTray [aria-pressed="true"]')?.focus({preventScroll:true});
       sound('chirp');return
     }
     if(a!=='apply'||page>=n)return;
     draft.forEach((id,i)=>{if(i<n)change(S,i,id)});
     save();closeSheet();render();hero()?.cheer();sound('gift');
     const wrap=$('mapWrap').getBoundingClientRect();
     celebrate(wrap.left+wrap.width/2,wrap.top+wrap.height*.43,50);
     toast('꽃뜰이 새로워졌어요!',1800)
   }
   return {render,act,score:()=>score(S),notice:n=>notice(S,n)}
 }
 return Object.freeze({create,init,score,change,opened,notice,free,plantings})
})();
