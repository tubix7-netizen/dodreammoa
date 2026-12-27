/* 환난에서 살아남기 — 성문과 글자판의 편집용 원본
   편지 삽화는 art/gate.webp, 타이틀의 한글 로고는 art/title.webp입니다.
   이 파일을 일반 브라우저의 빈 페이지에서 실행하면 두 그림을 내려받을 수 있습니다. */
(function(){
"use strict";
/* Ink plate for the first letter. Render once with a browser 2D canvas. */
function rainGate(c){
  const w=640,h=360,scale=1.5;
  c.width=w*scale;c.height=h*scale;
  const g=c.getContext("2d",{willReadFrequently:true});
  g.scale(scale,scale);
  let seed=23927;
  function rn(n=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return n*seed/4294967296}
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
  function line(c,w,...p){
    g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.lineWidth=w;g.strokeStyle=c;g.stroke()
  }
  function oval(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=c;g.fill()}
  function mist(x,y,rx,ry,c){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,c);v.addColorStop(1,c.slice(0,7)+'00');
    box(-1,-1,2,2,v);g.restore()
  }
  function wash(y1,y2,...colors){
    const v=g.createLinearGradient(0,y1,0,y2);colors.forEach((col,i)=>v.addColorStop(i/(colors.length-1),col));return v
  }
  const ink="#090e12",stone="#182329",slate="#334448",rim="#859493",fog="#a3afab";
  box(0,0,w,h,wash(0,245,"#15242d","#586e78","#9baead","#d1d1bb"));
  mist(437,194,112,158,"#f6efd27c");
  // Broken stretches in the evening cloud cover.
  for(let i=0;i<170;i++){
    const y=rn(192),x=300+rn(300);
    mist(x,y,8+rn(80),1+rn(12),rn()>.5?"#23323e22":"#dce3da1f")
  }
  // A ridge and the wall across the valley.
  shape("#76888b","M286 170L335 140 370 159 381 157 420 189 463 166 470 167 511 147 580 134V239H286Z");
  shape("#6c8084","M335 183L373 151 400 163 431 190 475 180 491 160 521 145 550 140V242H335Z");
  function city(x,y,z,col){
    g.save();g.translate(x,y);g.scale(z,z);
    box(-11,0,22,84,col);
    for(let i=-12;i<=10;i+=6)box(i,-4,4,7,col);
    box(-13,3,26,3,col);
    for(let i=-8;i<=9;i+=7)box(i,10,1.6,4,ink+"7d");
    g.restore()
  }
  for(let x=340;x<562;x+=8+rn(7)){
    const y=184+rn(22)-Math.abs(x-430)*.18;
    box(x,y,17,60,slate);
    if(rn()<.2)city(x+4,y-8,.61,slate)
  }
  city(450,166,.7,"#394b50");city(486,153,.93,slate);
  line("#40534f",.8,450,164,450,150);
  shape("#48575b","M450 150L431 152 438 154 434 158 450 155Z");
  box(315,115,300,140,wash(130,237,"#c8cfc200","#adbdb7a5","#c0cec8fa"));
  for(let i=0;i<45;i++)mist(350+rn(192),180+rn(61),12+rn(50),3+rn(10),"#e1e1d425");
  // Outer houses descend to the path.
  shape("#526268","M480 237V204H490V184L500 184 500 168 514 168 514 145 570 145V242Z");
  shape("#526468","M321 244V144H375V166H388V174H402V197H411V210H423V231Z");
  for(let x=385;x<401;x+=6)box(x,180,2,8,slate);
  for(let i=0;i<14;i++){
    let x=479+rn(26),y=197+rn(23);line("#45575d",.7,x,y,x+rn(5),y+23)
  }
  box(300,186,260,57,wash(186,243,"#b9c8be00","#bbc9beed"));
  // Waterlogged street and thin sheets of reflected sky.
  box(0,235,640,130,wash(235,360,"#53646a","#2e434c","#17242b","#080e13"));
  shape("#a6b2ac","M396 235H491L481 240 500 243 460 247 497 251 470 258 493 262 443 265 414 264 375 261 422 258 390 253 402 249 378 246 419 242 390 240Z");
  shape("#56686d","M399 251L475 258 450 260 488 265 467 268 501 276 432 273 410 281 377 283 431 285 413 289 345 287 361 281 389 277 352 274 411 267 390 261 426 260Z");
  for(let i=0;i<2700;i++){
    let d=rn(),y=236+d*d*128,x=443+(rn()-.5)*(135+260*d),u=1+rn(5+11*d);
    let f=Math.abs(x-444)/(60+72*d);
    let c=rn()<f*.55+d*.27+.28?"#060e1550":(rn()>.86?"#b2ced245":"#99b2b62c");
    box(x,y,u,.15+rn(.65+d),c)
  }
  for(let i=0;i<28;i++){
    let t=rn(),x=327+rn(216),y=246+t*112;
    g.beginPath();g.ellipse(x,y,1+8*t,.4+t*1.1,0,.15,2.1);g.strokeStyle="#a8b8b65e";g.lineWidth=.65;g.stroke()
  }
  // Thin, hunched figures beyond the threshold.
  function lost(x,y,s,dir,lean,stride,a){
    g.save();g.translate(x,y);g.scale(s*dir,s);g.globalAlpha=a;
    const shade="#1b282e";
    g.save();
    g.translate(0,-17);g.rotate(.05*lean);g.translate(0,17);
    shape(shade,"M-5 -13L-4 -18 -5 -22 -6 -27 -5 -31 -2 -33 1 -33 3 -32 5 -30 6 -27 5 -24 4 -23 4 -19 5 -15 4 -16 4 -13 2 -15 1 -13 -1 -15 -2 -13Z");
    shape(shade,"M-3 -31L-1 -35 0 -37 2 -38 5 -37 6 -35 5 -32 4 -31 2 -30Z");
    shape(shade,"M-4 -31L-6 -29 -8 -22 -8 -18 -7 -15 -7 -11 -5 -12 -5 -16 -6 -21 -3 -26Z");
    if(stride===3){
      shape(shade,"M4 -31L6 -29 8 -23 12 -22 15 -22 16 -20 13 -20 10 -20 6 -21 3 -26Z")
    }else shape(shade,"M3 -30L7 -28 9 -22 9 -20 10 -15 9 -12 8 -14 7 -19 6 -21 3 -24Z");
    g.restore();
    shape(shade,"M-4 -17L0 -16 -1 -9 -3 -6 -3 -2 -1 -1 0 0 -6 0 -5 -5 -5 -9Z");
    shape(shade,"M0 -17L4 -17 5 -11 4 -7 3 -4 4 -2 6 -2 6 -1 0 -1 1 -7 1 -10Z");
    g.globalAlpha*=.48;
    for(let n=0;n<27;n++)box(rn(6)-4,n*1.1,2+rn(7),rn(1.75),shade);
    g.restore()
  }
  lost(427,234,.61,1,3,3,.43);lost(474,235,.68,1,2,4,.42);
  lost(459,240,1.01,-1,2,4,.76);lost(404,239,.88,1,1,3,.65);
  lost(434,246,1.51,-1,3,3,.99);
  mist(431,228,92,13,"#c3d3d12d");
  // Masonry. All visible block edges are cut against the same arch.
  function coursing(x1,x2,y1,y2,size){
    for(let y=y1;y<y2;y+=size){
      for(let x=x1-rn(55);x<x2;){
        let a=size*(1.15+rn(1.5)),yy=y+rn(1.1),X=x+a-1;
        let L=Math.floor(rn(13)+14);
        let color='rgb('+L+','+(L+9)+','+(L+14)+')';
        shape(color,'M'+(x+rn(4))+' '+(yy+1)+'L'+(X-2)+' '+y+' '+X+' '+(y+3)+' '+(X-rn(1.8))+' '+(y+size-rn(3))+' '+(x+.7)+' '+(y+size-2)+'Z');
        line("#a0a49822",.7,x+3,yy+1,X-3,y+.6);
        for(let j=0;j<9;j++)box(x+rn(a),y+rn(size),rn(4),rn(2),"#060b1266");
        x+=a
      }
    }
  }
  shape("#26363e","M340 275V47L389 81V126L383 126 383 170 392 174 392 231 400 233 400 247Z");
  for(let j=0;j<4;j++){
    let y=103+j*27;
    box(378,y,6,4,ink);box(381,y+.5,8,1,slate)
  }
  shape("#111c23","M342 138L390 155 409 178 402 176 398 179 389 176 386 174 366 173Z");
  line(slate,1.1,389,155,405,177,405,234);
  line("#6f8589",.7,406,177,406,231);
  box(388,201,3,27,ink);
  for(let i=0;i<5;i++)box(380+i*2,239+i*2,16,2,slate);
  // The gate's opening and a rotted beam.
  const gate=new Path2D("M0 0H640V362H613L545 295V142C539 79 503 42 451 42C399 42 358 79 354 143L354 207 358 208 358 222 353 224 351 266 331 275 310 358H0Z");
  g.save();g.clip(gate);box(0,0,w,h,ink);
  coursing(205,640,0,281,20);
  box(150,0,530,330,wash(0,340,"#050a0dbf","#070c0f4d","#04090cee"));
  g.restore();
  g.save();g.translate(451,143);g.scale(1,1.05);
  for(let i=0;i<17;i++){
    let a=Math.PI+(Math.PI/17)*i+.005,b=a+.179,r=97+rn(2),R=118+rn(8);
    g.beginPath();g.arc(0,0,r,a,b);g.arc(0,0,R,b,a,true);g.closePath();
    g.fillStyle=rn()>.5?"#152025":"#1c282d";g.fill();
    g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle="#778488";g.lineWidth=.9;g.stroke();
    g.beginPath();g.arc(0,0,R-.5,a,b);g.strokeStyle="#364146";g.lineWidth=1;g.stroke();
    for(let j=0;j<32;j++){
      let th=a+rn(.18),d=r+rn(R-r);box(Math.cos(th)*d,Math.sin(th)*d,1+rn(1.6),rn(2.1),"#04090b60")
    }
  }
  g.restore();
  for(let j=0;j<5;j++){
    let x=353+rn(2),y=144+20*j;
    box(x-21,y,22,19,j%2?stone:"#1d292f");box(x,y,1+rn(1.4),19,rim);box(x-6,y,5,18,"#414f52")
  }
  box(320,137,40,9,ink);box(322,136,39,1.8,slate);box(359,137,1.6,8,rim);
  box(318,228,43,5,"#222e32");box(318,233,42,25,ink);
  line("#738385",1,334,229,361,228,361,236);
  shape(ink,"M0 0H267V26L280 31 285 78 319 99 341 133 333 144 323 150 324 260 360 245 390 251 363 261 310 303 288 360H0Z");
  shape("#111a20","M201 2L279 38 285 117 312 126 303 258 241 270Z");
  shape("#060b0f","M160 11L230 28 264 58 294 72 331 131 316 129 286 113 260 112 263 355H0V0Z");
  // Wood frame and a torn cloth hanging in the rain.
  line(ink,5.8,184,35,370,111);line("#4b5658",1,280,73,370,108);
  line(ink,2.9,298,124,362,108);
  shape("#10171d","M295 89L367 111 365 144 363 136 358 146 358 167 355 151 354 158 348 150 345 172 342 157 337 185 327 163 318 170 308 140Z");
  shape("#26323a","M365 111L366 131 363 126 360 140 359 120 357 113 356 135 351 149 351 123 344 112Z");
  line("#869192",.7,367,111,365,139);line(ink,1,367,111,364,171);
  // Sparse hanging ropes. Leave the open sky empty.
  g.beginPath();g.moveTo(354,100);g.quadraticCurveTo(417,142,543,74);g.lineWidth=1.2;g.strokeStyle=stone;g.stroke();
  shape("#26333b","M377 111L403 114 401 138 397 144 395 139 394 153 392 145 388 161 386 137 383 143Z");
  shape("#19272e","M465 108L482 102 480 119 477 124 476 119 473 127 470 128 469 134 469 116Z");
  // Dark ledge at street level.
  for(let i=0;i<160;i++){
    let x=219+rn(170),y=247+rn(32)+(381-x)*.24;
    let r=rn(14)+1;oval(x,y,r,r*.42,ink);box(x,y-r*.42,r*.7,.6,"#3c4b50")
  }
  for(let j=0;j<37;j++){
    let x=349+rn(47),y=273+rn(20);
    line(ink,1.2,x,y,x-4+rn(10),y-rn(24))
  }
  shape(ink,"M0 241L272 243 339 269 398 282 373 293 331 297 308 323 337 326 304 339 375 344 422 361H0Z");
  // Rain tracks etched into the sky and masonry.
  for(let j=0;j<1500;j++){
    let x=212+rn(430),y=rn(314),l=1+rn(12);
    line(rn()>.8?"#dbe8e533":"#c7dcde19",.18+rn(.5),x,y,x-l*.24,y+l)
  }
  pilgrim();
  // A dry-ink vignette and the irregular grain of a small screen print.
  const shade=g.createLinearGradient(0,0,w,0);
  [[0,.75],[.32,.55],[.48,.13],[.63,0],[.86,.02],[1,.71]].forEach(([a,v])=>shade.addColorStop(a,"rgba(4,8,11,"+v+")"));
  box(0,0,w,h,shade);
  box(0,0,w,h,wash(0,h,"#02050960","#090b0c00","#00000000","#04090b00","#05090bc4"));
  const im=g.getImageData(0,0,c.width,c.height),rgba=im.data;
  for(let i=0;i<rgba.length;i+=4){
    let grain=(rn()+rn()+rn()-1.5)*Math.min(22,5+rgba[i+1]*.14);
    for(let j=i;j<i+3;j++)rgba[j]=Math.max(2,Math.round((rgba[j]+grain)/4)*4)
  }
  g.putImageData(im,0,0);
  function pilgrim(){
    // A single traveller at the threshold, from behind and in profile.
    const dark="#080d11", half="#19262e", edge="#4d6267", cold="#9eafac";
    mist(528,239,62,141,"#6d81882e");
    // Back leg, windblown hem, far arm.
    shape("#05090d","M508 213L566 216 582 281 580 306 568 360H511L525 330 515 309 520 293 504 295 513 264Z");
    shape(dark,"M571 149L592 169 597 208 594 228 599 259 592 269 583 260 586 231 566 187Z");
    line("#52666b",.8,598,247,596,229,597,214);
    shape("#0e161a","M521 174L563 133 578 159 582 195 575 213 579 257 591 293 584 291 589 302 576 302 583 324 575 312 573 316 560 300 558 319 548 315 534 322 514 303 509 312 508 292 504 298 503 281 513 231Z");
    shape("#202b30","M512 232L523 234 512 256 510 281 515 298 505 291 504 272Z");
    shape("#080b0f","M557 227L550 244 550 265 542 278 537 306 542 255 530 273 526 297 527 230Z");
    line("#323f45",.8,521,243,516,262,517,292);
    // Profile and a broken, rain-dark fringe.
    shape(dark,"M533 131L526 119 515 117 512 111 508 109 508 105 503 103 507 94 506 83 512 73 522 68 541 71 550 80 548 91 545 96 546 110 556 123Z");
    shape("#303c40","M512 87L507 97 504 102 510 104 509 108 511 110 516 106 518 101 514 96Z");
    shape("#10181c","M506 92L516 87 523 97 515 97 508 94Z");
    line(cold,1,508,95,503,103,508,104);line("#899795",.7,508,106,511,110);
    shape("#0b1115","M504 92L504 82 501 85 506 74 511 68 508 68 521 63 518 60 530 62 540 61 537 64 547 68 554 76 552 76 557 91 554 89 556 101 552 97 551 108 545 104 546 112 532 101 529 89 524 96 522 104 517 95 518 86 515 90 515 85 508 96 510 85Z");
    shape("#334049","M505 80L511 69 521 64 538 63 526 66 518 71 529 68 519 75 514 80 514 76 506 84 513 72Z");
    line("#789097",1,505,77,512,68,524,64);
    for(let i=0;i<29;i++){
      let x=502+rn(44),y=61+Math.abs(x-527)*.62+rn(19);
      line(rn()>.6?edge:half,.65,x-2,y+7,x,y+2,x+rn(7),y)
    }
    shape("#111c22","M522 118L536 109 549 105 568 111 577 126 590 137 596 161 596 180 578 191 536 179 515 156 501 143 507 130Z");
    // Coarse shawl. A few broken contours catch the light on the left.
    shape("#28383f","M501 144L504 128 515 118 526 117 532 111 556 105 540 114 525 122 536 125 563 130 535 129 514 124 513 130 533 142 507 137Z");
    shape("#38494f","M501 141L504 127 513 120 523 119 535 111 548 107 537 114 523 123 518 121 511 124 505 131 506 136Z");
    shape("#090e13","M509 136L530 139 547 146 538 138 553 142 576 127 567 145 548 157 520 153Z");
    shape("#24343c","M514 131L532 137 558 138 571 132 561 142 547 145 554 142 536 141Z");
    line(cold,1.2,501,139,504,127,514,119,523,118);
    line("#657579",.8,512,125,531,131,540,131);
    line(edge,.9,517,123,529,120,540,115);
    line("#4e5960",.9,543,151,563,145,572,135);
    // Leather strap and a buckled bag across the back.
    shape("#080c10","M509 134L518 130 561 206 549 209Z");
    line("#625c50",1.4,513,132,546,194);
    line("#5b5f59",.8,517,132,537,166);
    line(edge,1,522,143,531,159);
    shape("#0b1013","M532 186L565 173 585 183 590 221 585 239 551 249 533 243 527 212Z");
    shape("#21292b","M528 197L532 185 564 174 584 182 551 192 547 200 545 229 549 245 535 243 533 232 537 225Z");
    shape("#141e23","M551 194L586 183 585 204 573 211 558 213 550 207Z");
    line("#465155",1,532,187,561,175,570,176);line("#364447",1,545,240,548,216,547,201,551,192,582,182);
    line("#313b3e",1,551,209,563,215,580,210);
    shape("#2a2e2d","M565 193L571 191 573 221 569 225Z");
    line("#7a7362",1,566,210,573,209,574,215,567,217,566,210);
    for(let i=0;i<7;i++)box(551+4*i,194-i,1,.7,edge);
    // Forearm and clenched hand.
    shape(half,"M501 136L516 135 529 151 526 177 518 195 521 203 517 208 508 229 492 225 489 220 493 208 491 201 490 186 493 169 491 164 495 150Z");
    shape(dark,"M510 136L526 147 531 169 523 185 517 198 522 203 515 206 512 221 501 223 505 208 501 206 499 196 514 194 505 190 516 190 520 169 516 175 518 161Z");
    shape("#35474f","M490 201L490 184 493 171 491 164 495 149 502 136 512 135 503 144 496 160 505 154 495 167 500 166 494 173 497 176 492 184 495 185Z");
    line("#94a8a6",1,490,192,491,180,493,173,492,165,496,148,501,139);
    line("#667579",.8,494,157,498,148,504,142);
    line(edge,1,493,169,509,160);line(edge,.8,493,194,501,193,495,200);
    shape("#362e2a","M491 213L502 216 513 216 508 230 490 226Z");
    line("#7b5f47",1,490,216,500,220,509,220);
    shape(dark,"M492 223L505 227 502 238 498 241 491 240 487 237 487 232Z");
    line("#a67a51",1,491,225,487,233,488,238,494,240);
    line("#735340",1,493,234,493,240,499,241);
    // Small suspended oil lamp. This is the only warm light on the plate.
    mist(490,258,43,49,"#ec72262b");mist(490,258,21,23,"#f9892d35");
    line(dark,1.25,481,260,487,242,493,237,499,246,500,261);
    shape("#231a17","M477 260L484 260 486 257 494 257 498 260 505 260 499 266 497 269 486 269 483 265Z");
    shape("#96502b","M477 260L484 260 487 257 496 259 501 262 493 262 490 266 484 265Z");
    line("#e89143",1.2,478,260,490,262,502,261);
    g.globalCompositeOperation="lighter";
    mist(481,257,18,21,"#d0491469");mist(481,257,8,10,"#ff6e18a6");
    shape("#ffc266","M480 259Q475 255 484 249Q481 254 483 256L482 259Z");
    for(let i=0;i<65;i++){
      let y=280+rn(76),d=(y-280)/70;
      box(480+rn(18+d*8)-10,y,rn(9)+1,rn(1),rn()>.7?"#cf772964":"#bc571928")
    }
    g.globalCompositeOperation="source-over";
    for(let i=0;i<100;i++){
      let x=464+rn(159),y=rn(350),l=2+rn(11);line("#a8c6ca31",.6,x,y,x-l*.24,y+l)
    }
  }
}

/* Korean masthead. Each path is a separate pass of the brush. */
function letter(canvas){
  canvas.width=1032;canvas.height=562;
  const g=canvas.getContext("2d",{willReadFrequently:true});
  let seed=202603;
  function r(d=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return d*seed/4294967296}
  g.scale(2.6,2.6);g.translate(18,12);g.transform(1,-.025,-.052,1,0,.5);
  function brush(w,...p){
    const a=[],b=[];
    for(let i=0;i<p.length-2;i+=2){
      const x=p[i],y=p[i+1],dx=p[i+2]-x,dy=p[i+3]-y,d=Math.hypot(dx,dy),u=dx/d,v=dy/d;
      let N=Math.ceil(d);
      for(let n=0;n<=N;n++){
        let t=n/N,wx=x+dx*t,wy=y+dy*t;
        let R=w*(.49+.028*Math.sin(n*.32)+.04*Math.sin(t*4.1))+r(.7);
        a.push([wx-v*(R-r(1)),wy+u*(R-r(1))]);
        b.push([wx+v*(R-r(1)),wy-u*(R-r(1))])
      }
      for(let n=0;n<13;n++){
        let dw=(r()>.5?1:-1)*w*(.42+r(.22)),t=r(.92),h=Math.min(1.06,t+r(.74));
        g.lineWidth=.07+r(.62);g.beginPath();
        g.moveTo(x+t*dx-dw*v,y+t*dy+dw*u);
        g.lineTo(x+h*dx-dw*v+r(.7),y+h*dy+dw*u+r(.7));g.stroke()
      }
    }
    g.beginPath();for(let [x,y] of a.concat(b.reverse()))g.lineTo(x,y);
    g.closePath();g.fill()
  }
  function round(x,y,w,h,d){
    g.beginPath();g.ellipse(x,y,w,h,.02,0,Math.PI*2);g.lineWidth=d;g.stroke();
    for(let i=0;i<45;i++){
      let a=r(6),dw=(r()>.5?1:-1)*(d*.42+r(d*.20));g.lineWidth=.35+r(.85);
      g.beginPath();g.ellipse(x,y,w+dw,h+dw,.02,a,a+r(1.7));g.stroke()
    }
  }
  g.fillStyle=g.strokeStyle='#e5e4d9';
  function glyph(i,f){
    g.save();g.translate(i*94,r(2)-1);g.rotate((r()-.5)*.04);f();g.restore()
  }
  function ah(x,y,h,w=14){brush(w,x,y,x-1,h);brush(12,x+1,y+(h-y)*.43,x+18,y+(h-y)*.4)}
  function nieun(x,y,X,Y){brush(14,x,y,x-1,Y+4);brush(12,x-6,Y,X,Y-1.5)}
  function siot(x,y){brush(14,x+4,2,x-1,17,5,y);brush(13,x-1,16,x+24,y-3)}
  g.save();g.scale(.84,.91);
  glyph(0,()=>{
    brush(9,20,3,41,2);brush(8,3,15,57,13);
    round(30,32,16,9,9);
    brush(9,30,42,30,57);brush(9,1,58,59,55);
    ah(69,1,70,13);nieun(18,67,79,88)
  });
  glyph(1,()=>{nieun(12,7,53,49);ah(68,1,68);nieun(18,64,78,87)});
  glyph(2,()=>{
    round(22,45,15.5,30,12);brush(11,39,42,58,41);
    brush(12,55,6,54,89);brush(14,78,1,77,96)
  });
  glyph(3,()=>{
    brush(16,30,7,26,40,18,57,4,79);brush(15,26,38,51,74);
    brush(13,45,39,77,38);brush(15,76,1,75,95)
  });
  g.restore();
  g.translate(1,99);
  glyph(0,()=>{
    siot(27,43);ah(68,-1,48);
    brush(10,11,56,77,54);brush(12,71,52,70,73);brush(10,12,72,76,70);
    brush(12,18,69,18,92);brush(10.5,12,91,79,89)
  });
  glyph(1,()=>{round(27,44,19,32,14);ah(68,0,96,15)});
  glyph(2,()=>{
    nieun(13,3,53,40);ah(68,0,49,14);
    brush(11,12,58,77,56);brush(14,18,54,17,96);brush(14,70,54,69,95);
    brush(12,12,91,76,89)
  });
  glyph(3,()=>{
    brush(15,1,15,52,12);brush(15,45,10,42,35,37,53,27,68,7,85);
    brush(16,75,1,74,100)
  });
  g.globalCompositeOperation="destination-out";
  g.fillStyle=g.strokeStyle="#111";
  for(let i=0;i<1180;i++){
    let x=r(395),y=r(213),rad=r(1.6);
    for(let a=0;a<r(18);a++){
      g.globalAlpha=.32+r(.67);
      g.fillRect(x+r(10)-4,y+r(6)-2,.16+r(rad),.15+r(rad))
    }
  }
  for(let i=0;i<300;i++){
    let x=r(384),y=r(219);
    g.beginPath();g.globalAlpha=.25+r(.6);g.lineWidth=.08+r(.56);g.moveTo(x,y);
    if(i%3)g.lineTo(x+r(2),y-r(21));else g.lineTo(x+r(27),y-r(2));g.stroke()
  }
  const bits=g.getImageData(0,0,canvas.width,canvas.height);
  for(let i=3;i<bits.data.length;i+=4){
    if(!bits.data[i])continue;
    bits.data[i]*=r()<.041?r(.62):1-r(.086)
  }
  g.putImageData(bits,0,0);
}

for(const [render,name,quality] of [[rainGate,"gate.webp",.96],[letter,"title.webp",.995]]){
  const c=document.createElement("canvas"),a=document.createElement("a");
  render(c);
  a.download=name;
  a.href=c.toDataURL("image/webp",quality);
  a.append(c,document.createElement("br"),name,document.createElement("br"));
  document.body.append(a);
}
})();
