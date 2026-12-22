// 꽝! Every draw in the village may come up empty: tools, friends and buildings.
// An empty capsule holds something silly instead, worth a handful of material,
// and makes the next one likelier. The draws themselves live in toolbox.js,
// cast.js and blueprints.js; this is what they share.
globalThis.HavenLuck=(()=>{
 'use strict';
 const TOYS=[
   {id:'cone',name:'졸고 있는 솔방울',res:'wood'},{id:'pebble',name:'뻔뻔한 조약돌',res:'stone'},{id:'core',name:'먹다 남은 사과',res:'fruit'},
   {id:'boot',name:'물 새는 장화',res:'water'},{id:'straw',name:'지푸라기 허수아비',res:'wheat'},{id:'weed',name:'시무룩한 꽃',res:'flower'}
 ];
 const STEP=.15;
 // How likely a draw is to work: `base`, and more after every empty capsule.
 const chance=(base,miss=0)=>Math.min(1,base+STEP*miss);
 const percent=k=>Math.round(k*100)+'%';
 function empty(S,n,luck=Math.random()){
   const t=TOYS[Math.min(TOYS.length-1,Math.floor(luck*TOYS.length))];
   if(S.res)S.res[t.res]=(S.res[t.res]||0)+n;
   return {...t,n}
 }
 const clover='<svg class="lkClover" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="8" cy="8" r="4.600"/><circle cx="16" cy="8" r="4.600"/><circle cx="8" cy="15" r="4.600"/><circle cx="16" cy="15" r="4.600"/></g><path d="M12 12c.5 4 2 7 4.500 9.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
 const odds=k=>'<span class="lkOdds" aria-label="성공 확률 '+percent(k)+'">'+clover+percent(k)+'</span>';
 // What the capsule held. `won` is {pic,name,line}; otherwise `toy` fell out.
 function sheet({won=null,toy=null,next=null,again='',back='',gem=''}){
   return '<section class="luck'+(won?' won':' miss')+'"><div class="lkBox">'+(won?'<i class="ctRays"></i>':'<i class="lkPuff"></i>')+'<i class="ctBall"><i></i><i></i></i>'+
     '<div class="lkToy">'+(won?won.pic:'<img src="art/miss-'+toy.id+'.svg" alt="">')+'</div></div>'+
     '<div class="lkText"><h2 id="sheetTitle">'+(won?won.name:'꽝!')+'</h2><p>'+(won?won.line:toy.name)+'</p>'+
     (toy&&!won?'<div class="lkGot">'+gem+'<b>+'+toy.n+'</b></div>':'')+
     (next!=null?'<div class="lkNext">다음엔 '+odds(next)+'</div>':'')+'<div class="lkGo">'+again+back+'</div></div></section>'
 }
 return Object.freeze({TOYS,STEP,chance,percent,empty,odds,sheet})
})();
