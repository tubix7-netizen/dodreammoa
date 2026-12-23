// 마실 가기: everybody who walks about the village has a mind of their own.
// Hunger, tiredness, curiosity and longing for a friend grow by the minute.
// Whoever feels like it picks the door that suits them best, near and not
// too crowded, goes in, stays a while and comes out again. The same guests
// are found inside when Dream opens that door (house.js).
globalThis.HavenVisits=(()=>{
 'use strict';
 const Z=globalThis.TownPlan?.zoom||1,ROOM=3,FAR=44;
 // What each door is good for: [hunger, tiredness, curiosity, friendship].
 const GIVES={bakery:[1,.1,.3,.1],juice:[.95,.15,.3,.1],florist:[0,.1,1,.35],post:[0,0,.75,.6],observatory:[0,.2,1,.1],home:[.2,.75,.1,.8],cottage:[.15,.6,.2,.6]};
 let o=null,guests=new Map();
 const bind=options=>{o=options;guests=new Map()};
 const kind=d=>d.shop?d.room:d.family!=null?'cottage':'home';
 const front=d=>({x:d.x,y:d.y+2.6/Z});
 const inside=key=>guests.get(key)||[];
 function mind(p){
   if(p.mind)return p.mind;
   const n=p.seed??=Math.floor(Math.random()*1e6),r=k=>(Math.imul(n+k*7919,2654435761)>>>0)/4294967296;
   return p.mind={feel:[r(1)*.7,r(2)*.5,r(3)*.8,r(4)*.6],pace:[.6+r(5),.4+r(6)*.8,.6+r(7),.5+r(8)],last:[]}
 }
 function live(p,dt){const m=mind(p);for(let i=0;i<4;i++)m.feel[i]=Math.min(1,m.feel[i]+dt*m.pace[i]/75);return m}
 // How much this person would like that door now.
 function wish(p,d){
   const m=mind(p),g=GIVES[kind(d)],far=Math.hypot((d.x-p.x)*2,d.y-p.y),own=p.home!=null&&d.who===p.home&&!d.shop;
   if(far>FAR||inside(d.key).length>=ROOM||m.last.includes(d.key))return -1;
   return g.reduce((s,v,i)=>s+v*m.feel[i],0)+(own?m.feel[1]*.7:0)-far/FAR*.55-inside(d.key).length*.18
 }
 function pick(p,least=.42){
   if(!o)return null;
   let best=null,top=least;
   for(const d of o.doors()){const s=wish(p,d);if(s>top){top=s;best=d}}
   return best
 }
 function enter(p,d,stay=9+Math.random()*17){
   const m=mind(p),g=GIVES[kind(d)];g.forEach((v,i)=>m.feel[i]*=1-v*.9);
   m.last=[d.key,...m.last].slice(0,2);
   guests.set(d.key,[...inside(d.key),p]);p.visit={door:d,left:stay};
   const go=()=>{if(p.visit)p.el.classList.add('indoor')};
   if(o.calm()||!p.el.animate||o.hidden())go();
   else{p.el.animate([{opacity:1,scale:'1'},{opacity:0,scale:'.7'}],{duration:260}).onfinish=go;o.nod?.(d)}
 }
 function leave(p){
   const d=p.visit?.door;if(!d)return;
   const rest=inside(d.key).filter(q=>q!==p);rest.length?guests.set(d.key,rest):guests.delete(d.key);
   p.visit=null;const f=front(d),at=globalThis.HavenHero?.route?.(f,f,o.level())?.[0]||f;p.x=at.x;p.y=at.y;p.el.classList.remove('indoor');
   if(!o.calm()&&!o.hidden()&&p.el.animate){p.el.animate([{opacity:0,scale:'.7'},{opacity:1,scale:'1'}],{duration:260});o.nod?.(d)}
 }
 // While somebody is in a house their walk stands still. Whoever lives in
 // the house Dream is visiting stays until Dream has gone.
 function stay(p,dt){
   const v=p.visit;if(!v)return false;
   if(!v.host&&(v.left-=dt)<=0){leave(p);return false}
   return true
 }
 function host(p,d){if(p.visit){if(p.visit.door.key===d.key){p.visit.host=true;return}leave(p)}enter(p,d,6);p.visit.host=true}
 function release(key){for(const p of inside(key)){p.visit.host=false;p.visit.left=Math.min(p.visit.left,5+Math.random()*9)}}
 function along(points){
   if(!points||points.length<2)return null;
   const out=[{...points[0],at:0}];
   for(const q of points.slice(1)){const a=out.at(-1);out.push({x:q.x,y:q.y,at:a.at+Math.hypot((q.x-a.x)*2,q.y-a.y)})}
   return out
 }
 // One step along a way; true at its end.
 function follow(p,way,dt){
   way.t=(way.t||0)+dt*p.speed;const end=way.at(-1);
   if(way.t>=end.at){p.x=end.x;p.y=end.y;return true}
   let i=1;while(way[i].at<way.t)i++;
   const a=way[i-1],b=way[i],f=(way.t-a.at)/Math.max(1e-6,b.at-a.at),x=a.x+(b.x-a.x)*f;
   if(Math.abs(x-p.x)>.01)p.face=x<p.x?-1:1;
   p.x=x;p.y=a.y+(b.y-a.y)*f;return false
 }
 const route=(p,to)=>along(globalThis.HavenHero?.route?.({x:p.x,y:p.y},to,o.level()));
 // Residents stroll along their own lane. Now and then they turn off it,
 // go to a door, and walk back to the lane. True while away from the lane.
 function detour(p,dt,lane){
   if(!o)return false;
   live(p,dt);
   const was=!!p.visit;
   if(stay(p,dt))return true;
   if(was){p.trip={back:true,way:route(p,lane())};return true}
   if(!p.trip){
     if((p.think=(p.think??2+Math.random()*9)-dt)>0)return false;
     p.think=5+Math.random()*5;
     const d=pick(p,.5),way=d&&route(p,front(d));if(!way)return false;
     p.trip={door:d,way};p.rest=0
   }
   const q=p.trip;
   if(!q.way||follow(p,q.way,dt)){
     p.trip=null;
     if(q.door&&inside(q.door.key).length<ROOM)enter(p,q.door);
     else if(q.back){const l=lane();if(Math.hypot((l.x-p.x)*2,l.y-p.y)>3){p.x=l.x;p.y=l.y}}
     else p.trip={back:true,way:route(p,lane())}
   }
   return true
 }
 return Object.freeze({bind,inside,pick,enter,leave,stay,host,release,live,wish,detour,route,follow,front,mind,ROOM})
})();
