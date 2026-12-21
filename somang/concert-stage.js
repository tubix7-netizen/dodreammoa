// 드림이의 작은 음악회. A single illustration, no timers or controls.
// Coordinates for the garland and the distant rooftops are in the same frame.
(() => {
 'use strict';
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const colours=['#ffe495','#ff94b2','#86fff3','#fff3b8'];
 // Use the friends' favourite landmarks here. Their home art already contains
 // the character and would put the soloist in two places at once.
 const cottages=['shop0','shop3','shop1','shop2','grove0','shop5','shop4','deco9','landmark0'];
 const sky='<svg class="csSky" viewBox="0 0 400 180" preserveAspectRatio="none">'+
   repeat(46,i=>'<circle cx="'+(i*173%399)+'" cy="'+(i*53%83+1)+'" r="'+(i%3*.36+.4)+'" fill="'+colours[i%4]+'"/>')+
   '<path fill="#2d296d" d="M0 66L54 38L93 73L148 45L195 89L269 44L311 68L350 43L400 81V140H0Z"/>'+
   repeat(23,i=>{
     const h=12+(i*5)%16;
     return '<g transform="translate('+(i*18-6)+' '+(110-h)+')">'+
       '<path fill="'+(i%2?'#544392':'#49397b')+'" d="M0 0L9 -11L18 0V32H0Z"/>'+
       '<path fill="#2d195e" d="M-3 1L9 -13L21 1H17L9 -8L1 1Z"/>'+
       '<path fill="'+colours[i%4]+'" d="M3 3h4v6H3ZM11 3h4v6h-4Z"/>'+
       '<path fill="#ffc578" d="M3 13h4v6H3ZM11 13h4v6h-4Z"/></g>';
   })+'</svg>';
 const garland='<svg class="csGarland" viewBox="0 0 400 180" preserveAspectRatio="none">'+
    '<path d="M0 1Q100 44 200 -9Q300 44 400 1" fill="none" stroke="#ad623c" stroke-width="2"/>'+
    repeat(22,i=>{
      const t=(i%11+.33)/11,y=1+86*t-96*t*t;
      return '<g transform="translate('+(i<11?200*t:400-200*t)+' '+y+')"><path d="M0 0V4" stroke="#e9ad56" stroke-width="2"/>'+
        '<circle cy="5" r="3.05" fill="'+colours[i%4]+'"/><circle cy="5" r="1.55" fill="#fffce1"/></g>';
    })+'</svg>';
 const stars=repeat(11,i=>'<i style="left:'+(5+i*79%90)+'%;top:'+(4+i*37%45)+'%;animation-delay:-'+i*.36+'s"></i>');
 const lamps='<svg class="csLamps" viewBox="0 0 400 180" preserveAspectRatio="none">'+
   repeat(17,i=>{
     const a=(i+1)*Math.PI/18;
     return '<circle cx="'+(200-144*Math.cos(a))+'" cy="'+(145+26*Math.sin(a))+'" r="2.25" fill="'+colours[i%4]+'"/>';
   })+'</svg>';
 const blast='<svg viewBox="-42 -42 84 84">'+repeat(16,i=>
   '<g transform="rotate('+i*22.5+')" fill="currentColor"><path d="M-1 -14Q-2 -26 0 -33Q2 -26 1 -14Z"/>'+
   '<circle cy="-38" r="1.45" fill="#fffbe0"/></g>')+'</svg>';
 const flourishes={
   line:'<svg viewBox="0 0 46 50"><path fill="#ffee80" stroke="#fff8cc" stroke-linejoin="round" stroke-width="1.6" d="M24 2L9 29L20 26L13 48L39 16L25 20L39 2Z"/></svg>',
   cross:'<svg viewBox="0 0 64 64"><path fill="#f8feb9" d="M60 2L21 53L10 42ZM8 5L50 34L44 44Z"/><path fill="#fffbc2" stroke="#ffc16f" d="M12 34L16 44L27 45L19 52L22 62L12 56L3 62L6 52L0 45L9 44Z"/></svg>',
   wing:'<i></i>'
 };
 function singer(id,position,img){
   const actor=id===8?img('guide0'):'<i class="csPal '+(id>3?'csGuest':'')+'" style="--row:'+id%4+'"></i>';
   return '<div class="csPlayer '+position+'"><div>'+actor+'</div></div>';
 }
 function scene({friend,kind,img,playing}){
   const id=Number.isInteger(friend)&&friend>=0&&friend<=8?friend:8;
   const show=Object.hasOwn(flourishes,kind)?kind:'line';
   const others=[0,4,2,6,3,5,1,7].filter(n=>n!==id);
   const start=(id*3)%others.length;
   const crowd=['csLeft','csLeftRear','csRight','csRightRear'].map((pos,k)=>singer(others[(start+k)%others.length],pos,img)).join('');
   return '<div class="csStage cs-'+show+(playing?' csPlaying':'')+'" aria-hidden="true">'+sky+
     '<div class="csAura"></div><div class="csSparkles">'+stars+'</div>'+
     '<div class="csBlast">'+blast+blast+'</div>'+
     '<div class="csVillage">'+img(cottages[id])+img('landmark3')+'</div>'+garland+
     '<div class="csFlourish">'+repeat(2,()=>'<div>'+flourishes[show]+'</div>')+'</div>'+
     '<div class="csPlatform"></div>'+lamps+
     '<div class="csPlayer csDream"><div><i></i></div></div>'+singer(id,'csPartner',img)+crowd+
     '<div class="csNotes"><i>♪</i><i>♫</i><i>♪</i></div></div>';
 }
 globalThis.ConcertStage=Object.freeze({scene});
})();
