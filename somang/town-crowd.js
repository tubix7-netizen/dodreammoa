// 북적북적: the village is five quarters. The more homes, shops and gardens a
// quarter has, the more visitors from other towns stroll between its
// doors. Crossing into a quarter shows its name and how lively it is.
// Visitors are scenery only: no save data, no taps, no effect on play.
// Friends from the capsule draw (cast.js) stroll among them.
globalThis.TownCrowd=(()=>{
 'use strict';
 const QUARTERS=[
   {key:'square',name:'광장 마을',line:'우물을 둘러싼 첫 동네'},
   {key:'north',name:'윗마을',line:'종탑 너머 언덕 동네'},
   {key:'south',name:'아랫마을',line:'빵 냄새 나는 남쪽 골목'},
   {key:'west',name:'서쪽 강마을',line:'풍차와 밀밭이 있는 강 건너'},
   {key:'east',name:'동쪽 포구',line:'돛단배가 드나드는 강 건너'}
 ];
 const SHOPS=new Set(['bakery','juice','florist','post','carousel','observatory']);
 const SHEETS=[['pals',0],['pals',1],['pals',2],['pals',3],['guests',0],['guests',1],['guests',2],['guests',3]];
 const KINDS=['bunny','bear','chick','cat','panda','puppy','fox','koala'];
 const MAX=14;
 function quarterAt(x,y){
   const side=TownPlan.area(x,y);
   if(side===0)return 3;
   if(side===2)return 4;
   return y<32?1:y>70?2:0;
 }
 // Liveliness: 0 to 3 stars from what has been built in the quarter.
 function survey(S){
   const out=QUARTERS.map(()=>({built:0,homes:0,shops:0,score:0,stars:0,doors:[]}));
   S.places.forEach((p,i)=>{
     if(!p)return;
     const pl=TownPlan.places[i],q=out[quarterAt(pl.x,pl.y)];
     q.built++;
     if(p.home!=null)q.homes++;
     if(SHOPS.has(p.b))q.shops++;
     q.doors.push({x:pl.x,y:pl.y+2.6/(TownPlan.zoom||1),i});
   });
   for(const q of out){
     q.score=q.built+q.homes+2*q.shops;
     q.stars=q.score>=11?3:q.score>=6?2:q.score>=2?1:0;
   }
   return out;
 }
 const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
 let map,host,sign,people=[],key='',here=-1,shown=-1,since=0,signTimer=0,last=0,state=null,level=1;
 function person(i,q,doors,friend){
   const el=document.createElement('i'),[sheet,row]=SHEETS[(i*5+q*3)%8];
   el.className='walker crowd'+(friend?' friend':'');el.dataset.kind=friend?friend.id:KINDS[(i*5+q*3)%8];
   el.innerHTML=friend?HavenCast.sprite(friend):'<i class="sprite" style="--sheet:url(art/'+sheet+'.webp);--rest:url(art/rest'+sheet+'.webp);--row:'+row+'"></i>';
   host.append(el);
   const order=doors.map((d,k)=>doors[(k*3+i)%doors.length]);
   return {el,q,look:(i*5+q*3)%8,friend,doors:order,stop:0,path:null,at:0,x:order[0].x,y:order[0].y,rest:(i%3)*1.1,face:1,speed:(3+(i%4)*.35)/(TownPlan.zoom||1)};
 }
 function paint(S){
   map=document.getElementById('map');host=document.getElementById('crowd');
   if(!map||!host)return;
   state=S;level=S.level;
   const quarters=survey(S),friends=globalThis.HavenCast?.roamers(S)||[];
   const next=TownPlan.page+':'+friends.map(c=>c.id)+':'+quarters.map(q=>q.stars+'/'+q.doors.map(d=>d.i).join('.')).join('|');
   if(next===key)return;
   key=next;
   for(const p of people)if(p.visit)HavenVisits.leave(p);
   host.replaceChildren();people=[];
   let n=0;
   // Friends keep to the homes nearest the square, or to the well at first.
   const at=TownPlan.start,spots=quarters.flatMap(q=>q.doors).sort((a,b)=>Math.hypot((a.x-at.x)*2,a.y-at.y)-Math.hypot((b.x-at.x)*2,b.y-at.y)).slice(0,9);
   for(const [x,y] of [[42,66],[56,65],[50,71]])if(spots.length<3)spots.push(TownPlan.at(x,y));
   friends.forEach((c,j)=>people.push(person(j,0,spots,c)));
   quarters.forEach((q,k)=>{
     if(q.doors.length<2)return;
     for(let j=0;j<q.stars*2&&n<MAX;j++,n++)people.push(person(n,k,q.doors));
   });
   for(const p of people)show(p);
 }
 function show(p){
   if(!globalThis.HavenSight?.glide(p.el,p.x,p.y)){p.el.style.left=p.x.toFixed(3)+'%';p.el.style.top=p.y.toFixed(3)+'%'}
   p.el.style.zIndex=Math.round(p.y*10)+1;p.el.style.setProperty('--heading',p.face);
   p.el.classList.toggle('townRest',p.rest>0);
 }
 function route(p){
   const from={x:p.x,y:p.y},to=p.doors[(p.stop+1)%p.doors.length];
   const pts=globalThis.HavenHero?.route?.(from,to,level)||[];
   if(pts.length<2)return null;
   const out=[{...pts[0],at:0}];
   for(const q of pts.slice(1)){const a=out.at(-1);out.push({x:q.x,y:q.y,at:a.at+Math.hypot((q.x-a.x)*2,q.y-a.y)})}
   return out;
 }
 function walk(p,dt){
   if(p.el.classList.contains('groove'))return;
   const V=globalThis.HavenVisits;
   if(V){
     V.live(p,dt);const was=p.visit;
     if(V.stay(p,dt))return;
     if(was){p.path=null;p.goal=null;p.rest=.6;return}
   }
   if(p.rest>0){p.rest-=dt;return}
   // A door that suits them, or else the next one on their round.
   if(!p.path&&V&&(p.goal=V.pick(p))){const way=V.route(p,V.front(p.goal));if(way){p.path=way;p.at=0}else p.goal=null}
   if(!p.path){p.path=route(p);p.at=0;if(!p.path){p.stop++;p.rest=2;return}}
   p.at+=dt*p.speed;
   const end=p.path.at(-1);
   if(p.at>=end.at){p.x=end.x;p.y=end.y;p.path=null;const goal=p.goal;p.goal=null;if(goal&&V.inside(goal.key).length<V.ROOM){V.enter(p,goal);return}p.stop=(p.stop+1)%p.doors.length;p.rest=1.6+(p.stop%3)*.9;return}
   for(let i=1;i<p.path.length;i++){
     const a=p.path[i-1],b=p.path[i];
     if(p.at<=b.at){
       const f=(p.at-a.at)/Math.max(1e-6,b.at-a.at),x=a.x+(b.x-a.x)*f;
       if(Math.abs(x-p.x)>.01)p.face=x<p.x?-1:1;
       p.x=x;p.y=a.y+(b.y-a.y)*f;break;
     }
   }
 }
 // The sign over the map names the quarter Dream has just walked into.
 function announce(k){
   sign??=document.getElementById('quarterSign');
   if(!sign||!state)return;
   const q=survey(state)[k],Q=QUARTERS[k];
   sign.innerHTML='<b>'+Q.name+'</b><span>'+Q.line+'</span><em aria-label="북적임 '+q.stars+'단계">북적임 '+stars(q.stars)+'</em>'+
     (q.stars<3?'<small>'+(q.shops?'가게와 집을 더 지으면 손님이 늘어요':'가게를 지으면 손님이 찾아와요')+'</small>':'<small>손님으로 북적북적해요!</small>');
   sign.classList.remove('on');void sign.offsetWidth;sign.classList.add('on');
   clearTimeout(signTimer);signTimer=setTimeout(()=>sign.classList.remove('on'),2600);
 }
 function tick(x,y){
   const now=performance.now(),dt=Math.min(.3,(now-(last||now))/1000);last=now;
   if(map&&!map.classList.contains('dancing'))for(const p of people){walk(p,dt);show(p)}
   // Announce a quarter once Dream has been in it for a moment, so walking
   // along a border does not flash the sign back and forth.
   const k=quarterAt(x,y);
   if(k!==here){here=k;since=now}
   if(shown===-1)shown=k;
   else if(here!==shown&&now-since>700){shown=here;announce(here)}
 }
 // Somebody from around here drops by while Dream is inside.
 function invite(door,n,V=globalThis.HavenVisits){
   people.filter(p=>!p.visit).sort((a,b)=>Math.hypot((a.x-door.x)*2,a.y-door.y)-Math.hypot((b.x-door.x)*2,b.y-door.y)).slice(0,n).forEach((p,i)=>setTimeout(()=>{if(!p.visit&&p.el.isConnected&&V.inside(door.key).length<V.ROOM){p.path=p.goal=null;V.enter(p,door,14+Math.random()*16)}},1200+i*3300))
 }
 function reset(){here=shown=-1;key=''}
 return {QUARTERS,quarterAt,survey,paint,tick,invite,reset};
})();
