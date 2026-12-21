// Puzzle numbers and stamp indices never change. A settlement spans many
// five-letter episodes, some local, others sent in by distant neighbours.
globalThis.Seven=(()=>{
 'use strict';
 const bounds=[0,150,300,450,600,760,920,1080];
 const names=['마른샘터','오목돌길','물비늘굴','가랑비마루','수염골목','냄비언덕','별마중나루'];
 const gifts=['파란 식탁보','이름 새긴 조약돌','조개 등잔','꽃우산','사과잼','둥근 빵','작은 의자'];
 const cast=['몽실','나루','토리','루미','토실','포근','삐약','냥냥','뚠뚠','보리','별님','말랑','드림'];
 const face=name=>{const i=cast.indexOf(name);return i===12?'hero':i<4?'guide'+i:'buddy'+(i-4)};
 const plans=[[0,1,'bakery',2],[4,5,'post',6],[1,3,'juice',0],[5,7,'florist',4],
   [3,0,'juice',6],[4,2,'bakery',5],[7,5,'observatory',3]];
 const starts=p=>p<4?[0,7,15,23]:[0,8,16,24];
 const anchors=p=>p<4?[0,4,7,11,15,19,23,29]:[0,4,8,12,16,20,24,31];
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const townOf=n=>bounds.slice(1,7).filter(x=>n>=x).length;
 function where(n){
   const town=townOf(n),index=Math.floor(n/5),local=index-bounds[town]/5;
   const chapter=starts(town).filter(k=>k<=local).length-1,episode=local-starts(town)[chapter];
   const task=anchors(town).indexOf(local),main=task>=0,script=TownScripts[town];
   const episodeName=main?script.episodes[task][0]:Campaign.read(index,0,0).island;
   return {town,index,chapter,episode,main,task,episodeName,chapterName:script.chapters[chapter]}
 }
 const lists=[];
 function tasks(town){
   if(lists[town])return lists[town];
   const [a,b,shop,c]=plans[town];
   return lists[town]=['well',a,'orchard',b,shop,c,'pavilion',null].map((item,task)=>{
     const at=bounds[town]+(anchors(town)[task]+1)*5,base={town,task,at};
     if(item===null)return {...base,kind:'meal',title:'함께 식탁 차리기',pic:'deco8',cost:{wheat:12,fruit:10,water:8}};
     if(Number.isInteger(item)){
       const f=HavenData.FOLK[item],cost={...f.need};
       for(const [k,v] of Object.entries(f.house))cost[k]=(cost[k]||0)+v;
       return {...base,kind:'folk',i:item,title:f.name+' 맞이하기',pic:f.home,cost}
     }
     const b=HavenData.BUILD[item];
     return {...base,kind:'build',id:item,title:b.name+(item==='orchard'?' 심기':' 짓기'),pic:b.art[0],cost:b.cost[0]}
   })
 }
 function init(S,returning=false){
   const wins=count(S.post?.cleared),prev=S.seven?.v===1?S.seven:null;
   const old=Math.min(1080,prev?count(prev.old):returning?wins:0);
   const done=names.map((_,p)=>{
     const reached=n=>tasks(p).filter(t=>t.at<=n).length;
     return Math.min(reached(wins),Math.max(reached(old),count(prev?.done?.[p])))
   });
   S.seven={v:1,old,done};
 }
 function progress(S,p){
   const total=bounds[p+1]-bounds[p],wins=Math.min(total,Math.max(0,count(S.post?.cleared)-bounds[p]));
   return {total,wins,done:S.seven?.done?.[p]||0,tasks:8}
 }
 function pending(S){
   if(!S.seven?.done)return null;
   for(let p=0;p<7;p++){
     const t=tasks(p)[S.seven.done[p]];
     if(t&&S.post.cleared>=t.at)return t;
     if(S.post.cleared<bounds[p+1])break
   }
   return null
 }
 const latest=S=>pending(S)?.town??townOf(count(S.post?.cleared));
 function letter(index,step,branch=0){
   const base=Campaign.read(index,step,step<2?0:branch);
   if(index>=216)return base;
   const w=where(index*5);
   if(!w.main){
     const note=step===2&&SideNotes[index];
     if(index===3&&step===4)base.request='밀가루 풀로 문패를 붙여 줘. 이젠 먼 섬에서도 편지를 보내올 수 있어!';
     return note?{...base,advisor:{name:note[0],face:face(note[0]),line:note[1]}}:base
   }
   const [island,left,right,...lines]=TownScripts[w.town].episodes[w.task];
   const [name,request,replyName,reply,action]=lines[step].map(s=>s.replace(/\{([^{}~]+)~([^{}~]+)\}/g,(_,a,b)=>step>=2&&branch===1?b:a));
   return {...base,island,name,face:face(name),request,reply,replyName,replyFace:face(replyName),
     title:index===0?base.title:action,action,choices:[left,right]}
 }
 function scene(n,b=0){
   const old=StoryMoments.at(n,b);
   if(n>=1080)return old;
   const w=where(n);
   if(!w.main)return {...old,request:n===19?letter(3,4,b).request:old.request,island:'이웃 편지 · '+old.island,next:n%5===4?'다음 에피소드':old.next,teaser:n%5===4?'':old.teaser};
   const step=n%5,l=letter(w.index,step,b),t=tasks(w.town)[w.task];
   const next=step===4?t.title:letter(w.index,step+1,b).action;
   return {title:n<5?old.title:l.title,island:l.island,name:l.name,face:l.face,request:l.request,
     action:l.action,entry:n<5?old.entry:l.action,arrival:n<5?old.arrival:'',
     art:n<5?old.art:t.pic,teaser:step===4?t.title:n<4?old.teaser:'',next}
 }
 function home(p){
   const n=count(p?.cleared);
   return n===1080&&!p?.ending?'식탁에 앉기':scene(n,p?.branch).entry
 }
 return Object.freeze({names,bounds,gifts,where,init,progress,pending,latest,tasks,letter,scene,home,ending:TownScripts[6].ending})
})();
