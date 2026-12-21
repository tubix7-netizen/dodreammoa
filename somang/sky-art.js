// Individual buildings are small vector game sprites, also used for map pins.
(() => {
 'use strict';
 const hue=[
   ['#ffefe1','#ffd95d','#ff8826','#bd3252','#88325b','#623269','#ffee87'],
   ['#fcffff','#9bffff','#3faee4','#4970bc','#653279','#442057','#ffe064'],
   ['#fffdf4','#fff3ca','#d1aeff','#ad6bed','#594dcf','#422167','#44efec'],
   ['#edffff','#ccff7e','#36c991','#1a9490','#20609d','#252060','#ffb0e5']
 ];
 function svg(id){
   const [white,light,mid,shade,deep,ink,gem]=hue[id-8];
   const line=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
   const path=(d,c,s=ink,w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
   const ellipse=(x,y,rx,ry,c,s=ink,w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" stroke="'+s+'" stroke-width="'+w+'" fill="'+c+'"/>';
   const at=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>';
   const star=(x,y,k,c)=>at(x,y,k,path('M0 -15L4 -4L12 -1L4 4L0 15L-4 4L-12 -1L-4 -4Z',c,'#fff9d8',1.5));
   const crest='<g>'+ellipse(0,0,14,14,mid,'#ffd553',4)+ellipse(0,0,10,10,deep,'#fffaec',2)+star(0,0,.57,gem)+'</g>';
   function tower(x,y,k){
     let s=path('M-17 -35L-16 2Q0 10 16 2L17 -35Z',white)+path('M5 -29V5L16 2L17 -32Z',mid,mid,0);
     s+=ellipse(0,-34,22,7,deep)+path('M-23 -36Q-12 -44 0 -76Q12 -44 23 -36Q0 -24 -23 -36',shade);
     s+=path('M-22 -36L0 -75L-7 -33Z',light,light,0)+path('M0 -73L7 -33L21 -37Z',deep,deep,0);
     s+=line('M-21 -36Q0 -27 21 -36M-17 0Q0 6 17 0','#ffd358',4)+star(0,-75,.58,'#ffcd42');
     s+=path('M-6 -5V-15Q-6 -25 0 -25Q6 -25 6 -15V-5Z',deep,'#e2a147',2)+line('M-2 -10V-19',gem,3);
     return at(x,y,k,s);
   }
   function cloud(x,y,k){
     return at(x,y,k,path('M-34 0Q-39 -11 -25 -13Q-21 -25 -7 -21Q4 -35 16 -18Q33 -20 35 -3Q36 8 21 10Q2 16 -26 9Z',white,light,2)+
       path('M-33 0Q-17 9 -7 4Q8 11 17 3Q31 8 34 -4Q35 13 -3 13Q-30 12 -33 0',mid,mid,0));
   }
   function tree(x,y,k){
     return at(x,y,k,ellipse(0,-10,13,14,'#168582')+ellipse(-3,-16,11,12,'#58de78','#1d9683',1)+ellipse(-6,-21,6,4,'#dfff7f','none')+ellipse(4,-13,4,4,gem,'#fff',1));
   }
   let out='<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">';
   if(id===10||id===11){
     out+=ellipse(100,86,68,64,'none','#ffe072',3)+ellipse(100,86,63,59,'none',white,1);
     for(let a=0;a<8;a++)out+=star(100+68*Math.cos(a*Math.PI/4),86+64*Math.sin(a*Math.PI/4),a%2?.46:.8,gem);
   }
   if(id===8||id===10)for(const sign of [-1,1]){
     out+='<g transform="translate(100 105) scale('+sign+' 1)">';
     for(let i=0;i<4;i++)out+=at(0,18*i,1-i*.08,path('M22 2Q64 -15 92 -46Q94 -2 60 9Q38 14 22 2',i%2?light:white,'#d48145',2)+line('M50 3Q80 -11 87 -27','#ffc645',3));
     out+='</g>';
   }
   out+=cloud(50,169,1.15)+cloud(147,166,1.18)+cloud(93,177,1.25);
   if(id===9){
     out+=path('M23 122L66 45H132L177 122Z',deep)+line('M73 39V135M121 23V142','#905038',6);
     for(const [x,y,k] of [[68,70,.92],[114,56,1.25]])out+=at(x,y,k,path('M-22 -27Q-45 0 -17 26Q6 17 25 21Q7 -3 28 -32Z',white,'#7f4891',2)+at(-2,-4,1,crest));
     out+=path('M7 97Q51 136 184 103L161 150Q102 195 37 152Z',deep)+line('M14 105Q54 138 181 110M35 144Q75 174 164 143','#ffdb62',6);
     for(const x of [53,83,113,143])out+=ellipse(x,138,7,7,gem,'#fff4b0',3);
     out+=star(15,99,1.1,gem)+star(182,102,1.2,gem);
   }else{
     out+=path('M28 140Q100 125 172 140L136 175Q100 190 62 175Z',deep)+ellipse(100,144,74,20,mid,'#ffda71',5);
     out+=tower(64,110,.91)+tower(136,110,.91)+tower(100,112,1.18);
     if(id===11)out+=ellipse(100,96,59,13,shade,'#ffdf82',4)+tree(72,98,1)+tree(131,93,1.17)+tree(104,102,1.4)+tree(47,98,.8)+tree(153,98,.8);
     out+=tower(45,146,.82)+tower(155,146,.82);
     out+=path('M65 150V108L100 69L135 108V150Q101 167 65 150',white)+path('M56 116L100 61L144 116L100 93Z',mid)+line('M58 115L100 67L142 115','#ffd663',5);
     out+=path('M86 154V134Q86 114 100 114Q114 114 114 134V154Z',deep,'#ffbe4d',4)+line('M100 123V153',gem,3);
     out+=at(100,96,1.06,crest);
     for(const x of [30,62,135,168])out+=tree(x,x<40||x>160?155:165,.8);
     out+=star(100,20,.84,'#ffd33f');
   }
   out+=star(34,61,.68,light)+star(175,78,.65,gem)+star(146,168,.58,'#ffcc3f');
   return out+'</svg>';
 }
 globalThis.SkyArt=svg;
})();
