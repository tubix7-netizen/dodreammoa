// 미션 도우미 · Tap what a mission asks for and see how it is gathered: a
// tiny board that plays the move over and over, and one line of words.
globalThis.GoalHelp=(()=>{
 'use strict';
 const HOW={
   clouds:['구름','구름 덮인 칸에서 조각을 맞추면\n구름이 걷혀요. 놓치면 한 칸 더 생겨요!'],
   whale:['고래','고래가 있는 칸을 터뜨려요.\n특수 조각과 함께라면 한 번에 2!'],
   ice:['얼음','하늘색 칸에서 조각을 맞춰요.\n숫자가 있으면 그만큼 여러 번!'],
   mail:['편지','편지가 붙은 조각을 맞추거나\n맨 아랫줄까지 내려 보내요.'],
   crates:['상자','상자 바로 옆에서 조각을 맞추면\n와장창 부서져요!'],
   vines:['덩굴','덩굴이 감긴 칸을 터뜨려요.\n묶인 조각은 옮길 수 없어요.'],
   lamps:['등불','등불에 그려진 조각을\n그 칸에서 맞추면 불이 켜져요!'],
   clocks:['시계','숫자가 0이 되기 전에\n시계가 붙은 조각을 터뜨려요!'],
   powers:['특수 조각 만들기','같은 조각 넷을 한 줄로 맞춰요.\nㄱ, ㅗ 모양이나 다섯도 좋아요!'],
   rockets:['폭죽','폭죽이 있는 칸을 터뜨려요.\n옆에 붙은 폭죽도 따라 터져요!'],
   boom:['특수 조각 터뜨리기','줄무늬나 고리가 있는 조각을\n맞추거나 옆 조각과 바꿔요!']
 };
 let el=null,off=null;
 const cell=(gem,cls='',deco='',p='',badge='')=>'<i class="'+cls+'">'+deco+(gem?'<span class="gem"'+(p?' data-p="'+p+'"':'')+'><img alt="" src="'+gem+'"></span>':'')+badge+'</i>';
 // Three (or four) alike: the last one hops into the row, and they burst.
 function demo(k,gem,other){
   const deco={clouds:'<u class="skyPuff"></u>',whale:'<u class="goalWhale"></u>',rockets:'<u class="sparkBadge"></u>',vines:'<u class="trialIcon vines"></u>',
     lamps:'<u class="trialIcon lamps"></u>',mail:'<u class="letterStamp"></u>',clocks:'<u class="ghClock">3</u>'}[k]||'',wide=k==='powers',tile=k==='ice'?'iced':k==='whale'?'whaled':'';
   const row=[cell(gem,'pop'),cell(gem,'pop mid '+tile,'',k==='boom'?'row':'',deco&&'<em>'+deco+'</em>')];
   if(wide)row.push(cell(gem,'pop'));
   return '<div class="ghDemo'+(wide?' wide':'')+' '+k+'" aria-hidden="true">'+(wide?cell(other):'')+cell(other)+(k==='crates'?'<i><span class="trialIcon crates"></span></i>':cell(other))+cell(gem,'down pop')+
     row.join('')+cell(other,'up')+(wide?'<b class="ghNew"><span class="gem" data-p="row"><img alt="" src="'+gem+'"></span></b>':'')+(k==='boom'?'<b class="ghRay"></b>':'')+'</div>'
 }
 function close(){
   if(!el)return;
   const e=el;el=null;off?.();off=null;document.getElementById('goalGlow')?.remove();
   e.classList.add('gone');setTimeout(()=>e.remove(),170)
 }
 // host: where it lives, at: the box it belongs to (beside it, never over it).
 function show({host,at,title,text,pic='',cells=null,board=null,button='',onbutton=null}){
   close();
   el=document.createElement('div');el.id='goalHelp';el.setAttribute('role','dialog');el.setAttribute('aria-label',title);
   el.innerHTML=pic+'<div><b>'+title+'</b><p>'+text.split('\n').map(l=>'<span>'+l+'</span>').join('')+'</p>'+button+'</div>';
   host.append(el);
   if(cells?.length&&board){
     const g=document.createElement('div');g.id='goalGlow';g.setAttribute('aria-hidden','true');
     g.innerHTML=cells.map(i=>'<i style="left:'+i%7*100/7+'%;top:'+(i/7|0)*100/7+'%"></i>').join('');board.append(g)
   }
   const base=host.getBoundingClientRect(),r=at.getBoundingClientRect(),h=el.offsetHeight,w=el.offsetWidth;
   const under=r.bottom+10+h<base.bottom-6,over=r.top-10-h>base.top+6;
   let x=r.left+r.width/2-w/2,y=under?r.bottom+10:over?r.top-10-h:base.bottom-h-10;
   // Sideways there is room beside the board instead.
   if(!under&&!over&&r.left-base.left>w+14)x=r.left-w-12;
   el.style.left=Math.max(8,Math.min(base.width-w-8,x-base.left))+'px';el.style.top=Math.max(8,y-base.top)+'px';
   const e=el,down=v=>{if(e.contains(v.target)){if(v.target.closest('button')){onbutton?.()}else return}close()},late=setTimeout(()=>addEventListener('click',down,true),0),touch=v=>{if(!e.contains(v.target)&&!v.target.closest?.('[data-goal]'))close()};
   addEventListener('pointerdown',touch,true);
   off=()=>{clearTimeout(late);removeEventListener('click',down,true);removeEventListener('pointerdown',touch,true)}
 }
 return Object.freeze({HOW,demo,show,close,get open(){return !!el}})
})();
