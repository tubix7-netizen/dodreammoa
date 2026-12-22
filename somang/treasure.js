// 연승과 보물 상자: what makes "one more puzzle" worth it. Every win in a row
// puts one more special piece on the next board (three at most), and each win
// ends with three gift boxes to choose from.
// Saved in S.run = {n:wins in a row, best}.
globalThis.HavenTreasure=(()=>{
 'use strict';
 const GIFTS=3;
 const size=n=>Number.isSafeInteger(n)&&n>0?Math.min(9999,n):0;
 function box(S){const r=S.run&&typeof S.run==='object'?S.run:S.run={};return Object.assign(r,{n:size(r.n),best:size(r.best)})}
 const run=S=>box(S).n;
 const gift=S=>Math.min(GIFTS,run(S));
 // A puzzle with a goal can break the run; gathering freely only adds to it.
 function after(S,result,earned,goal){
   const r=box(S),won=goal?!!result?.won:earned>=110;
   if(won){r.n++;r.best=Math.max(r.best,r.n)}
   else if(goal&&!result?.won)r.n=0;
   return won
 }
 // Three boxes: a small, a good and a great one, in any order.
 function boxes(S,{resName,site,stage},luck=Math.random){
   const n=run(S),amount=(lo,hi)=>lo+Math.floor(luck()*(hi-lo+1)),other=['wood','stone','wheat','fruit','water','flower'][Math.floor(luck()*6)];
   const ticket=HavenToolbox.left(S).length>HavenToolbox.box(S).tickets&&luck()<.12+Math.min(.18,n*.03);
   const list=[{kind:'coin',n:amount(2,4)},{kind:'res',res:other,n:amount(8,12)},ticket?{kind:'ticket',n:1}:{kind:'res',res:site||other,n:amount(20,28)+Math.min(16,n*2),big:true}];
   for(let i=2;i>0;i--){const j=Math.floor(luck()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
   return list
 }
 function take(S,b){
   if(b.kind==='coin'){if(!S.market)return false;S.market.coins+=b.n}
   else if(b.kind==='res')S.res[b.res]=(S.res[b.res]||0)+b.n;
   else if(!HavenToolbox.ticket(S)){if(!S.market)return false;S.market.coins+=5}
   return true
 }
 // What the puzzle needs to show them: a row of boxes and one choice.
 function chests(S,o){
   if(!o.ready())return null;
   const {img,ui,resName,resGem}=o,face=b=>b.kind==='coin'?img('coin')+'<b>+'+b.n+'</b>':b.kind==='res'?img(resGem(b.res))+'<b>+'+b.n+'</b>':ui('ticket')+'<b>+1</b>';
   return {mount(root,{sound,celebrate,save}){
     const list=boxes(S,o),row=document.createElement('div');let open=false;
     row.className='giftRow';
     row.innerHTML='<h3>하나를 골라요!</h3><div>'+list.map((b,i)=>'<button data-gift="'+i+'" aria-label="선물 상자 '+(i+1)+'"><i class="gbox"><u></u></i><span>'+face(b)+'</span></button>').join('')+'</div>';
     root.append(row);
     row.addEventListener('click',e=>{
       const b=e.target.closest('[data-gift]');if(!b||open)return;
       const i=+b.dataset.gift,p=list[i];if(!take(S,p))return;
       open=true;save();sound('gift');if(p.big||p.kind==='ticket')sound('cheer',3);
       b.classList.add('mine');const r=b.getBoundingClientRect();celebrate(r.left+r.width/2,r.top+r.height/2,p.big||p.kind==='ticket'?150:70);
       row.querySelector('h3').textContent=p.kind==='coin'?'금화 '+p.n+'개!':p.kind==='res'?resName(p.res)+' '+p.n+'개!':'도구 뽑기권!';
       row.classList.add('open')
     });
     return row
   }}
 }
 return Object.freeze({GIFTS,box,run,gift,after,boxes,take,chests})
})();
