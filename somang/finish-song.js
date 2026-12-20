// Extra moves become a short descending ripple of dancers and a coin payout.
// The visible counter is cosmetic. Only finish() can credit a round.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const amount=r=>(r.k>0||r.order)?2*Math.max(0,r.left|0):0;
  function show(r,sound){
    const bonus=amount(r),field=$('board'),rect=field.getBoundingClientRect();
    const box=document.createElement('section');
    box.className='lastChord';box.setAttribute('role','status');
    const title=r.order?'주문 완성!':r.k===0?'발자국 발견!':r.k%4===3?'마지막 부탁 성공!':'부탁 해결!';
    box.innerHTML='<img class="bandHeart" src="art/'+(bonus?'fire':'delight')+'.webp" alt=""><div><b>'+title+'</b>'+
      (bonus?'<small>남은 이동 '+(bonus/2)+'번 <img src="art/coin.svg" alt="코인"> +'+bonus+'</small>':'')+'</div>';
    field.parentNode.append(box);
    const beats=Math.min(r.left,8),time=bonus?1050:790;
    sound('curtain',Math.max(1,beats));
    $('combo').textContent='';
    $('rush').classList.remove('on');
    // Each column lands on a different beat. Dim the board behind the ticket
    // and keep the top and bottom rows visible while the characters hop.
    r.board.forEach((t,i)=>{
      const actor=$('t'+t.id)?.firstChild;
      if(!actor?.animate)return;
      actor.animate([{translate:'0 0',scale:1},{translate:'0 5%',scale:'1.1 .85',offset:.16},
       {translate:'0 -18%',scale:1.14,rotate:(i%2?11:-11)+'deg',offset:.47},
       {translate:'0 0',scale:'1.08 .92',offset:.83},{translate:'0 0',scale:1}],
       {duration:386,delay:28*(i%7)+22*Math.floor(i/7),easing:'ease-in-out'});
    });
    if(bonus){
      const src=$('left').getBoundingClientRect();
      const dest=box.getBoundingClientRect();
      for(let i=0;i<beats;i++){
        const coin=new Image();coin.src='art/coin.svg';coin.className='songCoin';
        const x=src.left+src.width/2,y=src.top+src.height/2;
        const dx=dest.right-dest.width*.23-x,dy=dest.top+dest.height*.63-y;
        const mid=dx*.57+rect.width*(i%2?.09:-.07);
        coin.style.cssText='left:'+x+'px;top:'+y+'px;width:'+rect.width*.085+'px';
        $('particles').appendChild(coin);
        coin.animate([{scale:.34,opacity:0},{scale:1.15,opacity:1,offset:.16},
          {translate:mid+'px '+(dy*.28)+'px',rotate:'165deg',offset:.52},
          {translate:dx+'px '+dy+'px',rotate:'315deg',scale:.72,opacity:.25}],
          {duration:415,delay:100+i*46,easing:'ease-in',fill:'both'}).onfinish=()=>coin.remove();
      }
    }
    box.animate([{opacity:0,scale:.56,rotate:'-6deg'},{opacity:1,scale:1.12,rotate:'2deg',offset:.23},
      {opacity:1,scale:.98,rotate:'-1deg',offset:.36},{opacity:1,scale:1.03,offset:.88},{opacity:0,scale:1.12}],
      {duration:time,easing:'ease-out',fill:'both'}).onfinish=()=>box.remove();
    return time;
  }
  globalThis.FinishSong={show,amount};
})();
