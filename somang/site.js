// 뚝딱 터: nothing springs up by itself. Choosing what to build lays out the
// ground with its materials; Dream walks there and builds it with the mallet,
// stroke by stroke. While a site is near, the round drum button is the mallet.
// A site is {town, at, n, need, cost} and what it becomes: b (a building),
// home (a neighbour's house) or up (the next level of what stands there).
globalThis.HavenSite=(()=>{
 'use strict';
 const NEED={tree:16,home:10,shop:10,up:8,decor:6},GAP=235;
 function need(site,big){return site.b==='tree'?NEED.tree:site.up?NEED.up:site.home!=null?NEED.home:big?NEED.shop:NEED.decor}
 // Saved sites are only trusted as far as the village can still use them.
 function init(S,{PLACES,BUILD,FOLK}){
   S.sites=(Array.isArray(S.sites)?S.sites:[]).filter(q=>q&&Number.isInteger(q.at)&&PLACES[q.at]&&Number.isInteger(q.town)&&q.cost&&typeof q.cost==='object'&&
     (q.up||(q.home!=null?!!FOLK[q.home]:!!BUILD[q.b]))).map(q=>({...q,n:Math.max(0,Math.floor(q.n)||0),need:Math.max(1,Math.min(20,Math.floor(q.need)||8))}));
   return S.sites
 }
 function create(o){
   const {S,PLACES,BUILD,FOLK,img,art}=o,$=id=>document.getElementById(id);
   init(S,o);
   let near=null,last=0,hold=0,greeted='';
   const here=()=>S.sites.filter(q=>q.town===o.town());
   const at=i=>here().find(q=>q.at===i);
   const planned=id=>here().some(q=>q.b===id&&!q.up),welcoming=i=>here().find(q=>q.home===i);
   const name=q=>q.up?BUILD[S.places[q.at].b].name+' 키우기':q.home!=null?FOLK[q.home].name+'네 집 짓기':BUILD[q.b].name+(q.b==='tree'||q.b==='orchard'?' 심기':' 짓기');
   const node=q=>$('lots').querySelector('.lot[data-i="'+q.at+'"]');
   function lay(q){
     const pl=PLACES[q.at];
     q={town:o.town(),n:0,...q};q.need=need(q,pl.big);
     S.sites.push(q);o.save();o.closeSheet();o.render();
     o.sound('dig');lead(q);
     if(S.sites.length===1||!S.siteTip){S.siteTip=true;o.save();o.toast('터를 잡았어요! 화살표를 따라가서 뚝딱뚝딱 지어요',3200)}
     return true
   }
   function lead(q){
     const pl=PLACES[q.at],hero=o.hero();o.closeSheet();
     if(hero&&!close(q,hero.x,hero.y))hero.guide(pl.x,pl.y+1.6);
     else hero?.hop();
     return true
   }
   const close=(q,x,y)=>{const pl=PLACES[q.at];return Math.hypot((pl.x-x)*2,pl.y+2-y)<=(pl.big?7:5)};
   // ---------------------------------------------------------------- picture
   const ring=q=>'<span class="stRing" aria-hidden="true">'+img('tool0')+'</span>';
   const wood='<i class="stWood" aria-hidden="true"></i>';
   function html(q,style,pic,cls){
     return '<button class="lot stSite'+cls+'" style="'+style+';--done:'+q.n/q.need+'" data-act="site" data-i="'+q.at+'" aria-label="'+name(q)+' 공사 터">'+
       '<i class="stPad" aria-hidden="true"></i><span class="stUp">'+img(pic,'bld plan')+img(pic,'bld')+'</span>'+wood+
       '<i class="stPile" aria-hidden="true">'+img('gem-plank')+img('gem-brick')+'</i>'+ring(q)+'</button>'
   }
   const over=q=>wood+ring(q);
   // ---------------------------------------------------------------- work
   function tick(x,y){
     const q=here().filter(q=>close(q,x,y)).sort((a,b)=>gap(a,x,y)-gap(b,x,y))[0]||null;
     if(q===near)return;
     near=q;$('drumBtn').classList.toggle('toBuild',!!q);$('drumBtn').setAttribute('aria-label',q?name(q):o.label());
     if(q){
       progress(q);const key=q.town+':'+q.at;
       if(greeted!==key){greeted=key;o.hero().say(q.up?'더 멋지게 지어 볼까?':'여기에 뚝딱!',1500)}
     }else release()
   }
   const gap=(q,x,y)=>Math.hypot((PLACES[q.at].x-x)*2,PLACES[q.at].y+2-y);
   function progress(q){
     $('drumBtn').style.setProperty('--ring',q.n/q.need+'turn');
     node(q)?.style.setProperty('--done',q.n/q.need)
   }
   function strike(){
     const q=near,hero=o.hero();
     if(!q||!S.sites.includes(q))return false;
     const now=performance.now();
     if(now-last<GAP)return true;
     last=now;q.n++;
     const pl=PLACES[q.at],full=q.n>=q.need;
     hero.hammer(pl.x<hero.x?-1:1);
     // The mallet lands a moment after it is raised.
     setTimeout(()=>{
       if($('village').hidden)return;
       o.sound('hammer',q.n/q.need);progress(q);
       const el=node(q);
       if(el&&!o.calm()){
         el.querySelector('.stUp,.bld')?.animate?.([{scale:'1.05 .93'},{scale:'.98 1.03',offset:.5},{scale:'1 1'}],{duration:190,easing:'ease-out'});
         chips(el,q.n)
       }
       if(full)finish(q);else if(q.n%4===0)o.save()
     },105);
     return true
   }
   // Splinters and dust hop off the wall where the mallet lands.
   function chips(el,n){
     for(let i=0;i<5;i++){
       const c=document.createElement('i');c.className='stChip'+(i%2?' dust':'');el.append(c);
       const a=(-150+i*30+n*17%25)*Math.PI/180,r=1.2+Math.random()*1.1;
       c.animate([{translate:'0 0',opacity:1,rotate:'0deg'},{translate:Math.cos(a)*r+'em '+(Math.sin(a)*r-.4)+'em',opacity:1,rotate:'160deg',offset:.55},{translate:Math.cos(a)*r*1.35+'em '+(Math.sin(a)*r*.3+.7)+'em',opacity:0,rotate:'300deg'}],{duration:520,easing:'cubic-bezier(.2,.7,.5,1)'}).onfinish=()=>c.remove()
     }
   }
   function finish(q){
     if(!S.sites.includes(q))return;
     S.sites.splice(S.sites.indexOf(q),1);near=null;release();
     $('drumBtn').classList.remove('toBuild');$('drumBtn').setAttribute('aria-label',o.label());$('drumBtn').style.setProperty('--ring','0turn');
     o.done(q)
   }
   // Held down, the mallet keeps going.
   function press(){release();if(!strike())return false;hold=setInterval(()=>{if(!near||document.hidden)release();else strike()},GAP+25);return true}
   function release(){clearInterval(hold);hold=0}
   function sheet(i){
     const q=at(i);if(!q)return;
     const hero=o.hero();if(near===q)return hero.say('뚝딱 단추를 눌러요!',1500);
     const pic=q.up?BUILD[S.places[i].b].art[Math.min(S.places[i].lv||1,BUILD[S.places[i].b].art.length-1)]:q.home!=null?FOLK[q.home].home:BUILD[q.b].art[0];
     o.sheet('<div class="talk">'+img(pic,'face')+'<div><b id="sheetTitle">'+name(q)+'</b><div class="stBar"><i style="width:'+Math.round(q.n/q.need*100)+'%"></i></div></div></div>'+
       '<button class="big green" data-act="siteGo" data-i="'+i+'">지으러 가기 ›</button><div><button class="mini" data-act="siteOff" data-i="'+i+'">터 치우기</button></div>')
   }
   function clear(i){
     const q=at(i);if(!q)return;
     for(const [k,v] of Object.entries(q.cost))S.res[k]=(S.res[k]||0)+v;
     S.sites.splice(S.sites.indexOf(q),1);if(near===q){near=null;release();$('drumBtn').classList.remove('toBuild')}
     o.save();o.closeSheet();o.render();o.sound('sweep');o.toast('재료를 모두 돌려받았어요')
   }
   addEventListener('pointerup',release,true);addEventListener('pointercancel',release,true);addEventListener('blur',release);
   return {lay,lead,at,here,planned,welcoming,name,html,over,tick,strike,press,release,sheet,clear,get near(){return near}}
 }
 return {create,init,need}
})();
