// An invitation on the wind, and the two little ones who run after it.
// Put every actor in world coordinates, even when the camera moves.
(() => {
 'use strict';
 function sprite(world,k,extra=''){
   const el=document.createElement('span');
   el.className='littleLamb lamb'+k+' '+extra;el.setAttribute('aria-hidden','true');
   const fleece=document.createElement('i');el.append(fleece);
   world.append(el);
   return el;
 }
 function invitation(world,signal,sound){
   const animations=[],els=[];
   const run=(el,frames,duration,delay=0,options={})=>{
     if(!el.animate)return;
     const a=el.animate(frames,{duration,delay,fill:'both',...options});animations.push(a);
     return a;
   };
   function prop(className,key){
     const el=document.createElement('span');
     el.className='storyWind '+className;el.setAttribute('aria-hidden','true');
     if(key)el.innerHTML='<img alt="" src="art/'+key+'.webp">';
     world.append(el);els.push(el);
     return el;
   }
   const line=[
     [40.7,45,0,-12,.36],[42.2,42,.10,7,.87],[46.6,39,.21,-14,1.04],
     [47.8,32.5,.30,-8,1.02],[44.4,28.6,.42,17,.98],[37.4,30.2,.55,-8,1],
     [27,33,.675,-18,.94],[14,31,.80,-17,.96],[0,29,.9,7,.93],[-14,31,1,22,.7]
   ];
   const arc=(x,y,offset,angle,z)=>({left:x+'%',top:y+'%',offset,transform:'translate(-50%,-50%) rotate('+angle+'deg) scale('+z+')',opacity:offset===1?0:1});
   const letter=prop('flyingLetter','p1');
   run(letter,line.map(f=>arc(...f)),4030,180);
   // Catch the breeze behind the envelope, leaving its silhouette clear.
   for(let j=0;j<8;j++){
     const flake=prop('windLeaf windLeaf'+j%3);
     const frames=line.map(([x,y,t,r,z])=>arc(x+Math.sin(j*1.68+t*8)*2.5,y+Math.cos(j*2.8+t*12)*3,t,r+330*t+j*32,z));
     frames[0].opacity=0;
     run(flake,frames,3990,255+j*84);
   }
   for(let k=0;k<2;k++){
     const lamb=sprite(world,k,'runningLamb');els.push(lamb);
     const y=36.6+k*1.3;
     const path=[[65+k*5,y,0],[55+k*5,y+.28,.18],[46+k*5,y-.12,.31],[39+k*5,y,.405],[26+k*5,y-.55,.57],[10+k*5,36.7+k*.5,.74],[-12+k*4,36,.92],[-21+k*3,36,1]];
     run(lamb,path.map(([x,y,offset])=>({left:x+'%',top:y+'%',offset,opacity:offset===1?0:1})),4540,1040+k*96);
   }
   const bell=prop('lostBell','gem-p0');
   run(bell,[{opacity:0,scale:.3,transform:'translateY(-35%) rotate(-28deg)'},{opacity:1,scale:1.1,transform:'translateY(-84%) rotate(27deg)',offset:.39},{opacity:1,transform:'translateY(9%) rotate(-9deg)',offset:.78},{opacity:1,scale:1,transform:'none'}],580,2820);
   const note=setTimeout(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))sound('mail')},2840);
   const finish=()=>{clearTimeout(note);for(const a of animations)a.cancel();for(const el of els)el.remove()};
   const end=setTimeout(finish,5940);
   signal.addEventListener('abort',()=>{clearTimeout(end);finish()},{once:true});
 }
 function run({state,world,signal,quiet,sound}){
   const town=state.town,d=state.area;
   const opening=d===0&&state.firstWalk&&state.phase==='opening';
   if(opening&&!quiet())invitation(world,signal,sound);
   let actors=[],age=0,walking;
   function spawn(k){
     const x=d===0?106.6+5*k:81+5*k,y=d===0?57+k:66;
     const slot=(town.lambFeet??={})[d]??=[];
     const at=slot[k]??=[x,y];
     const el=sprite(world,k);
     el.style.left=at[0]+'%';el.style.top=at[1]+'%';
     return {el,at,route:[],dist:0,frame:-1,dir:-1,time:0};
   }
   function step(dt,dream,route){
     if(state.done<2)return;
     if(!actors.length)actors=[spawn(0),spawn(1)];
     const follow=!!town.walkPals&&state.done>=3;
     if(follow!==walking){walking=follow;for(const a of actors){a.route=[];a.time=0}}
     age+=dt;
     for(const [k,a] of actors.entries()){
       const p=a.at,leader=k?actors[0].at:[dream.x,dream.y],dist=Math.hypot(leader[0]-p[0],leader[1]-p[1]);
       a.time-=dt;
       if(a.time<=0){
         a.time=.21+k*.04;
         let goal;
         if(walking){
           if(dist>=(k?5.7:7.65))goal=leader;
           else a.route=[];
         }else if(state.done>=3){
           const wave=(age+k*1.4)%38;
           goal=d===0?[wave<19?116+k*6:134+k*6,66+1.2*k]:[wave<19?72+k*6:86+k*6,36+1.2*k];
           if(Math.hypot(p[0]-goal[0],p[1]-goal[1])<.1)goal=null;
         }
         if(goal)a.route=route([...p],goal);
       }
       const pace=walking?Math.min(69,29+dist*.68):10.2;
       let remaining=pace*dt,moving=false;
       const minGap=k?5.58:7.18;
       if(walking&&a.route.length===1)remaining=Math.min(remaining,Math.max(0,dist-minGap));
       while(a.route.length&&remaining>.0001){
         const next=a.route[0],dx=next[0]-p[0],dy=next[1]-p[1];
         const length=Math.hypot(dx,dy),part=Math.min(remaining,length);
         if(Math.abs(dx)>.04)a.dir=Math.sign(dx);
         if(length>.001){p[0]+=part*dx/length;p[1]+=part*dy/length;moving=true}
         a.dist+=part;remaining-=part;
         if(part===length)a.route.shift();else break;
       }
       if(moving||a.frame<0){
         a.el.style.left=p[0]+'%';a.el.style.top=p[1]+'%';a.el.style.zIndex=Math.round(p[1]*2+1);
         a.el.style.setProperty('--dir',a.dir);
       }
       const frame=moving?Math.floor(a.dist*.7)%8:1;
       if(frame!==a.frame){
         a.el.style.setProperty('--step',frame*100/7+'%');a.frame=frame;
       }
       if(moving!==a.moving){a.moving=moving;a.el.classList.toggle('trotting',moving)}
     }
   }
   function reset(){for(const a of actors){a.time=0;a.route=[]}}
   signal.addEventListener('abort',()=>actors.forEach(a=>a.el.remove()),{once:true});
   return {step,reset};
 }
 globalThis.Lambs={run};
})();
