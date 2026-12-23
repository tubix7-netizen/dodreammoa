// The strolls follow the painted lanes. Repainting a lot (or taking a friend
// out for a walk) must not restart the other residents' outings.
(() => {
  'use strict';
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  const distance=(a,b)=>Math.hypot((a.x-b.x)*2,a.y-b.y);
  const at=(x,y)=>globalThis.TownPlan?.at?.(x,y)??{x,y};
  const ZOOM=globalThis.TownPlan?.zoom||1;
  let map,town,page,locals=[],birds=[],last=0;
  let api,chat,gap=0,sheep,previous;
  function connect(options){api=options}
  function endChat(){
    if(!chat)return;
    chat.el.remove();
    chat.a.rest=chat.b.rest=0;
    chat=null;
    gap=6;
  }
  function listenNearby(visible,dream,dt){
    gap=Math.max(0,gap-dt);
    if(!map.classList.contains('frSheepAway'))visible.push(sheep);
    sheep.cool=Math.max(0,sheep.cool-dt);
    if(chat){
      const {a,b,el,story}=chat;
      chat.time-=dt;
      if(!visible.includes(a)||!visible.includes(b)||distance(a,dream)>31||chat.time<=0){endChat();return}
      if(!chat.replied&&chat.time<5.5){
        chat.replied=true;
        el.querySelector('span').textContent=story.reply;
        el.classList.toggle('ltLeft')
      }
      return
    }
    if(gap)return;
    // Prefer two neighbours when both are on screen. The shepherd also
    // joins the conversations, especially in a new village with one home.
    for(let i=1;i<visible.length;i++){
      const b=visible[i];
      if(b.cool||distance(b,dream)>20)continue;
      for(let j=0;j<i;j++){
        const a=visible[j];
        if(a.cool||distance(a,dream)>20||Math.abs(a.x-b.x)<1.8||distance(a,b)>7.4)continue;
        const story=LocalTalk.encounter(api,town,page,a.i,b.i,previous);
        previous=story.key;
        const el=document.createElement('button');
        el.className='ltBubble';
        el.type='button';
        el.setAttribute('aria-label',story.label);
        el.innerHTML='<b aria-hidden="true">♥</b><span>'+story.start+'</span>';
        el.style.left=(a.x+b.x)/2+'%';
        el.style.top=(Math.min(a.y,b.y)-8.1)+'%';
        el.classList.toggle('ltLeft',(a.x<b.x)===(story.left===a.i));
        el.onclick=()=>{if(chat?.el===el){endChat();story.listen()}};
        map.append(el);
        a.face=a.x<b.x?1:-1;
        b.face=-a.face;
        a.rest=b.rest=11;
        a.cool=b.cool=24;
        chat={el,a,b,story,time:11};
        return
      }
    }
  }
  function show(person){
    const {el,x,y,face,rest}=person;
    if(!globalThis.HavenSight?.glide(el,x,y)){el.style.left=x.toFixed(3)+'%';el.style.top=y.toFixed(3)+'%'}
    el.style.zIndex=Math.round(y*10)+1;
    el.style.setProperty('--heading',face);
    el.classList.toggle('townRest',rest>0||quiet.matches);
  }
  function hello(person,reply){
    const el=document.createElement('span');
    el.className='townHello';
    el.textContent=reply?'♥':'♪';
    person.el.append(el);
    setTimeout(()=>el.remove(),1500);
  }
  function stroll(person,dt){
    // Hopping along to a drum or a trick, everybody stands where they are.
    if(person.el.classList.contains('groove'))return;
    if(person.rest>0){person.rest=Math.max(0,person.rest-dt);return}
    const {x,y,step,pts}=person,target=pts[step],d=distance(person,target);
    const t=d<.001?1:Math.min(1,dt*person.speed/d);
    if(Math.abs(target.x-x)>.03)person.face=target.x<x?-1:1;
    person.x=x+t*(target.x-x);
    person.y=y+t*(target.y-y);
    if(t<1)return;
    if(step===pts.length-1||step===0){
      person.dir*=-1;
      person.rest=2.2+.4*(person.i%4);
    }else if((step+person.i)%4===0)person.rest=1.1;
    person.step+=person.dir;
  }
  function stopTogether(a,b){
    if(a.cool||b.cool||a.rest||b.rest||Math.abs(a.x-b.x)<1.5)return;
    const d=distance(a,b);
    if(d<4.2||d>6.8)return;
    a.face=a.x<b.x?1:-1;
    b.face=-a.face;
    a.rest=b.rest=2.4;
    a.cool=b.cool=22;
    hello(a,false);
    setTimeout(()=>{if(locals.includes(b)&&b.el.isConnected&&b.rest>0)hello(b,true)},560);
  }
  // Tiny ground birds peck in the square. As Dream approaches they fly to
  // opposite verges. The shadow stays on the ground during the short arc.
  function sparrow(map,i,x,y,edgeX,edgeY){
    const el=document.createElement('i'),pale=i===1;
    el.className='townBird';
    el.setAttribute('aria-hidden','true');
    el.innerHTML='<svg viewBox="0 0 44 36" aria-hidden="true">'+
      '<path d="M15 24l-1 9m8-9l1 9" fill="none" stroke="#ad5d34" stroke-width="3" stroke-linecap="round"/>'+
      '<path d="M10 16L1 11 2 21 13 24" fill="'+(pale?'#9babbf':'#904830')+'"/>'+
      '<path d="M8 18C10 12 15 11 19 10Q22 0 31 3C42 6 42 23 31 28C21 34 6 28 8 18" fill="'+(pale?'#d9e2f3':'#e69d49')+'"/>'+
      '<ellipse cx="25" cy="20" rx="12" ry="10" fill="'+(pale?'#fff':'#fff1cf')+'"/>'+
      '<circle cx="32" cy="11" r="3" fill="#5b3728"/><circle cx="33" cy="10" r="1" fill="#fff"/>'+
      '<path d="M36 13l8 2-8 3" fill="#f38328"/><ellipse cx="30" cy="16" rx="3" ry="1.6" fill="#ffb39b"/>'+
      '<path class="townWing" d="M23 18Q18 9 6 17Q10 28 21 23Z" fill="'+(pale?'#a8bddd':'#b56634')+'"/>'+
      '<path d="M22 7q3-5 8-2" fill="none" stroke="#fff9bd" stroke-width="2" stroke-linecap="round"/></svg>';
    el.style.setProperty('--delay',-i*1.74+'s');
    const bird={el,home:at(x,y),edge:at(edgeX,edgeY),away:false,wait:0};
    perch(bird);
    map.append(el);
    return bird;
  }
  function perch(b){
    const p=b.away?b.edge:b.home;
    b.el.style.left=p.x+'%';b.el.style.top=p.y+'%';
    b.el.style.zIndex=Math.round(p.y*10);
    b.el.style.setProperty('--heading',(b.edge.x>b.home.x)===b.away?1:-1);
  }
  function scatter(b,dream,dt){
    b.wait=Math.max(0,b.wait-dt);
    if(b.el.classList.contains('takingOff')&&b.wait<3.5)b.el.classList.remove('takingOff');
    if(b.wait)return;
    const d=distance(dream,b.home);
    if(b.away?d<8/ZOOM:d>4.3/ZOOM)return;
    b.away=!b.away;b.wait=4.4;
    b.el.classList.add('takingOff');perch(b);
  }
  function paint(S){
    const next=document.getElementById('map'),plan=globalThis.TownPlan;
    if(!next||!plan)return;
    if(town&&page!==plan.page)for(const p of locals)if(p.visit)globalThis.HavenVisits?.leave(p);
    const arrived=town!==S||next!==map||page!==plan.page;
    if(arrived){
      endChat();gap=0;previous=null;
      sheep={...at(46.1,61),i:8,cool:0};
      page=plan.page;
      for(const p of locals)p.el.querySelectorAll('.townHello').forEach(el=>el.remove());
      for(const b of birds)b.el.remove();
      map=next;town=S;last=0;locals=[];
      birds=[sparrow(map,0,51.9,65.7,54.6,61.6),sparrow(map,1,50.8,67.3,49.3,69.4)];
    }
    const walks=plan.walks.filter(w=>w.lv<=S.level&&w.pts.length>1);
    if(!walks.length)return;
    const group=document.getElementById('walkers');
    group.setAttribute('aria-hidden','true');
    const prev=locals;
    // Give new households crossing routes near the plaza first. A host
    // may have any resident index, and keeps their lane when others arrive.
    const free=[0,2,3,1,4,5,6,7].filter(k=>walks[k]&&!prev.some(p=>p.lane===k));
    locals=[];
    const walkers=Array.from(group.querySelectorAll('.walker'));
    const opening=S.localTalk?.[page]?.find(r=>r[0]==='v0');
    if(opening){
      // Bring both speakers back to the square on a return trip.
      const rank=el=>opening.includes(+el.dataset.i)?0:1;
      walkers.sort((a,b)=>rank(a)-rank(b));
    }
    for(const el of walkers){
      const i=+el.dataset.i;
      let person=prev.find(p=>p.i===i);
      if(!person){
        const lane=api&&free.length?free.shift():i%walks.length;
        const pts=walks[lane].pts.map(([x,y])=>({x,y}));
        // Leave space for the player when the village opens on the square.
        const start=i===0?pts.reduce((j,p,k)=>distance(p,plan.start)>5&&distance(p,plan.start)<distance(pts[j],plan.start)?k:j,0):
          Math.floor((i*.618%1)*pts.length);
        const dir=start===0?1:start===pts.length-1?-1:!i||i%2?1:-1;
        person={el,i,lane,pts,...pts[start],step:start+dir,dir,face:dir,rest:0,speed:(3.4+.42*(i%4))/ZOOM,cool:0};
        if(api&&lane===0){
          // Start on the lane a few steps to the left of the shepherd.
          person.x=pts[0].x*.4+pts[1].x*.6;
          person.y=pts[0].y*.4+pts[1].y*.6;
          person.step=1;person.dir=person.face=1;
        }else if(api&&lane===2){
          Object.assign(person,pts[2],{step:3,dir:1,face:-1});
        }
      }
      person.el=el;
      locals.push(person);
      show(person);
      // A resident may be present in both villages and reuse its element.
      if(arrived)for(const a of el.getAnimations?.()||[])if(!a.animationName)a.cancel()
    }
  }
  // Off to somebody's door (visits.js), or inside: no strolling, no chats.
  function away(p,dt){
    const V=globalThis.HavenVisits;
    if(!V||quiet.matches||!api||p===chat?.a||p===chat?.b||p.el.classList.contains('groove'))return !!p.visit;
    p.home=p.i;const out=V.detour(p,dt,()=>p.pts[p.step]);
    if(out&&!p.visit){p.rest=0;show(p)}
    return out
  }
  // Whoever lives here is at home when Dream comes in.
  function host(i,door){const p=locals.find(p=>p.i===i);if(!p||!globalThis.HavenVisits)return;if(chat&&(p===chat.a||p===chat.b))endChat();p.trip=null;HavenVisits.host(p,door)}
  function tick(x,y){
    if(!map||(!api&&quiet.matches))return;
    const now=performance.now(),dt=Math.max(0,Math.min(.32,(now-(last||now))/1000));
    last=now;
    if(map.classList.contains('dancing'))return;
    const visible=locals.filter(p=>!p.el.classList.contains('shopping')&&!p.el.classList.contains('frAway')&&!away(p,dt));
    for(const p of visible){
      p.cool=Math.max(0,p.cool-dt);
      if(!quiet.matches&&p!==chat?.a&&p!==chat?.b)stroll(p,dt);
    }
    if(api&&globalThis.LocalTalk)listenNearby([...visible],{x,y},dt);
    else for(let i=1;i<visible.length;i++)
      for(let j=0;j<i;j++)stopTogether(visible[i],visible[j]);
    for(const p of visible)show(p);
    if(!quiet.matches)for(const bird of birds)scatter(bird,{x,y},dt);
  }
  globalThis.TownLife={connect,paint,tick,host};
})();
