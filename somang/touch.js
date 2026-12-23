// 손 단추: one key for everything nearby. It talks to neighbours, opens doors,
// builds, reads letters and tends the land; a small sign floats over whatever
// it would touch. People do not answer to a tap on their picture.
globalThis.HavenTouch=(()=>{
 'use strict';
 const far=(x,y,h)=>Math.hypot((x-h.x)*2,y-h.y);
 // The best of all candidates {d, reach, lean}: near ones win, people a little more.
 const choose=list=>list.filter(q=>q.d<q.reach).sort((a,b)=>a.d-a.lean-(b.d-b.lean))[0]||null;
 function create(o){
   const $=i=>document.getElementById(i),btn=$('actBtn'),map=$('map');
   const sign=document.createElement('i');sign.className='actMark';sign.hidden=true;map.append(sign);
   let now=null,shown='';
   const spot=el=>{const s=el.sight;return s?[s.x,s.y]:[parseFloat(el.style.left),parseFloat(el.style.top)]};
   function find(){
     const h=o.hero();if(!h)return null;
     const out=[],add=(x,y,reach,lean,q)=>{if(Number.isFinite(x)&&Number.isFinite(y))out.push({x,y,d:far(x,q.foot??y,h),reach,lean,...q})};
     for(const [el,i] of o.people()){
       if(el.classList.contains('frPal'))continue;
       const [x,y]=spot(el);add(x,y,5.4,1.6,{icon:'talk',label:'이야기',up:4.6,el,i,key:'who'+i})
     }
     const talk=map.querySelector('.ltBubble');
     if(talk){const [x,y]=spot(talk);add(x,y+8.1,8,2.4,{icon:'talk',label:'듣기',up:8.8,el:talk,click:true,key:'hear'})}
     for(const d of o.doors())add(d.x,d.y,4.7,.4,{foot:d.y+1.5,icon:'door',label:'들어가기',up:1.6,door:d,key:d.key});
     for(const el of map.querySelectorAll('#wilds .wild')){const [x,y]=spot(el);add(x,y,4.6,0,{icon:'hand',label:'가꾸기',up:4.4,el,click:true,key:'wild'+el.dataset.i})}
     for(const el of map.querySelectorAll('#lots .lot.empty')){const [x,y]=spot(el);add(x,y,3.4,-.6,{icon:'build',label:'짓기',up:3.2,el,click:true,key:'lot'+el.dataset.i})}
     for(const el of map.querySelectorAll('#lots .lot.built')){
       const i=+el.dataset.i;if(o.house(i))continue;
       const [x,y]=spot(el);add(x,y,4.4,-.8,{foot:y+1,icon:'hand',label:'보기',up:5,el,click:true,key:'see'+i})
     }
     for(const el of map.querySelectorAll('.springSign,.letterGate')){const box=el.classList.contains('letterGate')?el:el.closest('.streetProp'),[x,y]=box?spot(box):[NaN];add(x,y,6.4,.2,{foot:y+1.5,icon:'letter',label:'편지',up:4,el,click:true,key:'letter'})}
     return choose(out)
   }
   function look(){
     const h=o.hero();if(!h)return;
     const room=o.room();
     now=room.inside?room.target:o.site()?{icon:'mallet',label:'뚝딱',key:'site'}:o.busy()?null:find();
     const mark=now&&!room.inside&&now.x!=null;
     sign.hidden=!mark;
     if(mark){sign.style.left=now.x+'%';sign.style.top=(now.y-now.up)+'%';sign.style.setProperty('--pic','url(art/act-'+now.icon+'.svg)')}
     const key=now?now.icon+now.label:'';if(key===shown)return;shown=key;
     btn.classList.toggle('on',!!now);btn.classList.toggle('toBuild',now?.icon==='mallet');
     btn.querySelector('img').src=now?.icon==='mallet'?'art/tool0.webp':'art/act-'+(now?.icon||'hand')+'.svg';
     btn.querySelector('b').textContent=now?.label||'';btn.setAttribute('aria-label',now?now.label:'가까이 가면 쓰는 손 단추')
   }
   function press(){
     btn.classList.remove('hit');void btn.offsetWidth;btn.classList.add('hit');
     look();
     if(o.room().inside)return o.room().act();
     if(o.site()&&o.build())return true;
     if(!now){o.idle();return false}
     if(now.door)return o.enter(now.door);
     if(now.click){now.el.click();return true}
     return o.talk(now.el,now.i)
   }
   btn.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();o.unlock();press()});
   btn.addEventListener('click',e=>{if(!e.detail)press()});
   btn.addEventListener('contextmenu',e=>e.preventDefault());
   // A tap on a neighbour only says how to talk to them.
   let told=0;
   map.addEventListener('click',e=>{
     if(!e.detail||!e.isTrusted||!e.target.closest('.who,.ltBubble'))return;
     e.stopPropagation();e.preventDefault();
     if(Date.now()-told>5000){told=Date.now();o.toast('가까이 가서 손 단추를 눌러요!',2000)}
   },true);
   return {look,press,find,get now(){return now}}
 }
 return Object.freeze({create,choose})
})();
