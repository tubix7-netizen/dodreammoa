// A three-beat score targets a single immutable pre-gravity board.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 let marks=[],guideTimer,readyNotice=false,flourish;
 const enabled=r=>!!r&&(r.k>0||!!r.order);
 const ready=r=>enabled(r)&&r.charge>=6&&!r.drummed;
 function charge(r,combo){
   if(!enabled(r)||ready(r)||r.drummed)return false;
   r.charge=combo>=3?6:Math.min(6,(r.charge||0)+1);
   return ready(r);
 }
 function best(r,selected){
   const already=new Set(selected.flatMap(Puzzle.beatCells));
   const weights=r.board.map((t,i)=>already.has(i)?0:
     .08+4*(r.ice.includes(i)||r.wood.includes(i))+4*r.drops.includes(t.id)+
      1.5*r.goals.some(([c,m])=>m>0&&t.c===c)+3*!!t.p);
   let best=-1,score=-1;
   for(let i=0;i<49;i++)if(!selected.includes(i)){
     const s=Puzzle.beatCells(i).reduce((m,j)=>m+weights[j],0);
     if(s>score){score=s;best=i}
   }
   return best;
 }
 function update(r,quiet){
   const d=$('drumPower'),n=r.charge||0;
   d.hidden=!enabled(r);
   d.classList.toggle('loaded',ready(r));
   d.classList.toggle('spent',!!r.drummed);
   d.setAttribute('aria-pressed',String($('game').classList.contains('conducting')));
   d.setAttribute('aria-label','열정 드럼 '+(r.drummed?'사용 완료':ready(r)?'준비 완료, 세 곳 지우기':n+'/6 충전'));
   d.style.setProperty('--charge',(n*60)+'deg');
   d.lastElementChild.textContent=r.drummed?'✓':ready(r)?'두둥탁!':n+'/6';
   if(!$('drummer')){
     const spr=document.createElement('i');spr.id='drummer';spr.setAttribute('aria-hidden','true');
     $('dream').append(spr);
   }
   $('game').classList.toggle('beatCalm',quiet);
   $('game').classList.toggle('encore',!r.left&&ready(r));
 }
 function sing(ms=1000){
   clearTimeout(flourish);
   $('dream').classList.add('roll');
   flourish=setTimeout(()=>$('dream').classList.remove('roll'),ms);
 }
 function earn(r,combo,sound,quiet){
   if(!charge(r,combo))return;
   sound('roll');readyNotice=true;
   sing(1400);update(r,quiet);
 }
 function takeNotice(){const result=readyNotice;readyNotice=false;return result}
 function stop(reset=false){
   clearTimeout(guideTimer);
   $('game').classList.remove('conducting');
   $('beatText').hidden=true;
   $('drumMarks').replaceChildren();
   marks=[];
   if(reset){
     readyNotice=false;clearTimeout(flourish);
     $('dream').classList.remove('roll');$('game').classList.remove('encore');
   }
 }
 function stamp(i,css){
   const e=document.createElement('i');e.className=css;
   e.style.left=(i%7+.5)*100/7+'%';
   e.style.top=(Math.floor(i/7)+.5)*100/7+'%';
   $('drumMarks').append(e);
   return e;
 }
 function paint(r,hints){
   clearTimeout(guideTimer);$('drumMarks').replaceChildren();
   const marksArea=new Set(marks.flatMap(Puzzle.beatCells));
   for(const i of marksArea){
     const n=marks.indexOf(i);
     const e=stamp(i,'beatCell'+(n>=0?' picked':''));
     if(n>=0)e.textContent=n+1;
   }
   if(marks.length===3){
     $('beatText').querySelector('span').textContent='두둥탁!  '+marksArea.size+'칸';
     return;
   }
   $('beatText').querySelector('span').textContent=marks.length?
     '남은 '+(3-marks.length)+'곳  ·  다시 눌러 취소':!r.left?'마지막 기회! 세 곳을 톡톡톡':'지울 곳 세 군데를 톡톡톡!';
   if(hints)guideTimer=setTimeout(()=>stamp(best(r,marks),'beatHint'),900);
 }
 function begin(r,hints){
   $('game').classList.add('conducting');
   $('beatText').hidden=false;
   paint(r,hints);
 }
 function hit(i,r,sound,quiet,hints){
   const n=marks.indexOf(i);
   if(n>=0){marks.splice(n,1);sound('tap');paint(r,hints);return null}
   marks.push(i);paint(r,hints);sound('beat',marks.length);
   if(!quiet){
     const frame=$('drummer');
     for(const a of frame.getAnimations())if(a.animationName==='drumCycle')a.currentTime=marks.length===2?330:700;
     const points=marks.length===3?marks:[i];
     for(const j of points){
       const ring=stamp(j,'beatWave');
       ring.animate([{scale:.2,opacity:1},{scale:1,opacity:.92,offset:.4},{scale:2.7,opacity:0}],{duration:300,fill:'forwards'});
       for(let k=-1;k<=1;k++){
         const note=stamp(j,'beatNote');note.textContent=['♪','✦','♫'][k+1];
         note.animate([{translate:'0 0',scale:.16},{translate:k*90+'% -65%',scale:1.25,offset:.47},
            {translate:k*140+'% -160%',scale:.75,opacity:0}],{duration:350,fill:'forwards'});
       }
     }
   }
   return marks.length===3?marks.slice():null;
 }
 globalThis.Rhythm={charge,ready,best,earn,update,begin,hit,stop,sing,takeNotice};
})();
