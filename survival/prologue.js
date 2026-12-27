// The first night. One clock drives the door, flame, sound and Korean captions.
// Images are static plates. Draw the light and the shadows in their own space.
(function(){
"use strict";
let plates;
function warm(files){
  if(plates)return;
  plates=files.map(url=>{
    const image=new Image();
    image.decoding="async";image.src=url;return image
  })
}
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
function glow(c,x,y,r,tint,alpha){
  if(alpha<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,"rgba("+tint+","+alpha+")");
  g.addColorStop(.32,"rgba("+tint+","+(.29*alpha)+")");
  g.addColorStop(1,"rgba("+tint+",0)");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function flame(c,x,y,size,clock,agitation){
  if(size<=0)return;
  const wave=.048*Math.sin(clock*8.1)+.032*Math.sin(clock*19)+agitation;
  c.save();c.translate(x,y);
  c.scale(size,size*(1+.043*Math.sin(clock*11)+.051*Math.sin(clock*21.4)));
  const k=c.createLinearGradient(0,.04,0,-1);
  k.addColorStop(0,"rgba(76,84,202,.62)");k.addColorStop(.18,"#ff7d26");
  k.addColorStop(.42,"#fff8ba");k.addColorStop(.84,"#ffbb52");k.addColorStop(1,"rgba(255,88,12,0)");
  c.fillStyle=k;c.beginPath();c.moveTo(0,.062);
  c.bezierCurveTo(-.24,-.03,-.119,-.48,wave,-1.02);
  c.bezierCurveTo(.079+wave,-.66,.25,-.14,0,.062);c.fill();
  c.beginPath();c.ellipse(0,-.23,.078,.175,.033,0,2*Math.PI);
  c.fillStyle="#fffeed";c.fill();c.restore()
}
function ash(c,x,y,clock,wind,smoke){
  for(let i=1;i<=28;i++){
    const age=((clock*.39+i*.618)%1),phase=i*8.7;
    const drift=age*(Math.cos(phase)*76+wind)+Math.sin(age*11+phase)*12;
    const height=age*(157+96*Math.cos(phase*5));
    const a=Math.sin(age*Math.PI);
    if(smoke){
      glow(c,x+drift*.41,y-height,8+age*41,"171,180,190",a*.058)
    }else{
      c.fillStyle="rgba(255,177,82,"+(.72*a*a)+")";
      c.beginPath();c.ellipse(x+drift,y-height,.8,1.8,.5,0,Math.PI*2);c.fill()
    }
  }
}
function table(c,t,still,elapsed){
  const clock=still?0:elapsed;
  const knock=t-7.67;
  const alive=1-ease(knock/.19);
  const heat=alive*(1+.06*Math.sin(clock*9)+.056*Math.sin(clock*23));
  // The door leaks light from the lane even after the flame goes out.
  const shade=c.createLinearGradient(65,0,1805,0);
  shade.addColorStop(0,"rgba(2,6,12,"+(.945-.68*alive)+")");
  shade.addColorStop(.66,"rgba(2,5,9,"+(.88-.61*alive)+")");
  shade.addColorStop(.93,"rgba(1,2,6,.12)");
  c.fillStyle=shade;c.fillRect(0,0,1902,827);
  c.save();c.globalCompositeOperation="lighter";
  glow(c,677,412,432,"255,119,24",.21*heat);
  glow(c,675,408,149,"255,94,16",.62*heat);
  glow(c,675,418,44,"255,147,36",.68*heat);
  c.restore();
  const lean=still?0:-.74*ease(knock/.17);
  flame(c,674,428,heat*105,clock,lean);
  if(knock>0&&!still){
    c.save();c.globalAlpha=1-ease(knock/2.25);
    glow(c,674,428,13,"252,78,17",.82);
    ash(c,674,429,knock,-103,true);
    c.restore()
  }
  const step=ease((t-3.1)/2.5),shake=knock>=0&&!still?Math.sin(knock*42)*Math.exp(-knock*9)*6:0;
  const lamplight=ease((t-4)/3.48);
  c.save();c.globalCompositeOperation="lighter";
  glow(c,1480+step*206,539,315,"253,96,16",lamplight*(.11+.02*Math.cos(clock*7)));
  c.globalAlpha=lamplight*.73;c.fillStyle="#bf5422";
  c.beginPath();c.moveTo(1454,568+shake);c.lineTo(1817,586+shake);
  c.lineTo(1816,594);c.lineTo(1454,574);c.fill();c.restore();
  // A pair of feet interrupts the light before the bolt is struck.
  for(let i=0;i<2;i++){
    const f=ease((t-4.81-i*.46)/.9);
    if(!f)continue;
    const x=1875-f*(217+103*i),y=587+(x-1730)*.054;
    c.save();c.translate(x,y);c.rotate(.054);
    glow(c,0,0,105,"2,4,7",.95);c.fillStyle="rgba(3,5,7,.94)";
    c.beginPath();c.ellipse(0,-4,47,13,0,0,Math.PI*2);c.fill();c.restore()
  }
  if(!still&&knock>0){
    c.save();c.globalAlpha=1-ease(knock/1.6);c.fillStyle="#c7aa7c";
    for(let i=1;i<36;i++){
      const age=knock-i*.009;
      if(age>0)c.fillRect(1486+(i*67)%286+Math.sin(i)*age*48,250+(i%5)*7+age*age*(310+i),1.8,2)
    }
    c.restore()
  }
}
function alley(c,t,still){
  const h=still?0:t;
  c.save();c.globalCompositeOperation="lighter";
  const pulse=.8+.13*Math.sin(h*8.5)+.09*Math.sin(h*16.8);
  glow(c,1080,238,172,"239,86,16",.29*pulse);
  glow(c,1071,648,194,"217,94,14",.082*pulse);
  flame(c,1080,252,48*pulse,h,.09);
  if(!still)ash(c,1081,236,h,78,false);
  c.restore();
  // A nearer patrol screens the torch. The reflection disappears first.
  const x=430+1310*ease((t-2.61)/3.1);
  if(!still&&x>445&&x<1738){
    const shade=c.createLinearGradient(x-310,0,x+310,0);
    shade.addColorStop(0,"rgba(0,0,0,0)");shade.addColorStop(.52,"rgba(1,3,5,.61)");shade.addColorStop(1,"rgba(0,0,0,0)");
    c.save();c.transform(1,0,-.28,1,0,0);c.fillStyle=shade;c.fillRect(x-310,394,620,436);c.restore()
  }
}
// The player owns the page turn. Scene time animates light and sound,
// while a separate, optional reading clock advances the first five pages.
const lines=[
  [6600,["그날 밤, 예수님을 믿는 이웃들이 우리 집에 모였다.","로마병에게 들킬까 봐 작은 소리로 기도했다."],[[.17,"foley/cloth",.28,-.23],[.75,"foley/embers2",.17,-.33]]],
  [5800,["누군가 문을 세 번 두드렸다.","늦게 온 이웃을 알아보려고 정한 신호였다."],[[0,"foley/rap",.99,.61],[2.31,"foley/boot1",.22,.82],[3.16,"foley/boot2",.29,.57],[4.18,"foley/creak1",.27,.38]]],
  [4800,["빗장을 풀려는 순간, 네 번째 소리가 울렸다.","“열지 마! 밖에 로마병이야!”"],[[0,"sfx/bang",.63,.59],[.045,"foley/weight",.46,.46],[.29,"foley/inhale",.49,-.15]]],
  [6800,["창밖에선 로마병들이 옆집 문을 부수고 있었다.","“일단 흩어져! 병사들이 떠나면 여기서 다시 만나자.”"],[[.04,"foley/watchiron",.46,-.34],[1.36,"foley/boot3",.42,-.32],[2.13,"foley/boot2",.39,-.08],[2.92,"foley/boot1",.45,.18]]],
  [5600,["나는 횃불 하나와 보리떡 한 개만 챙겼다.","뒷문으로 빠져나와 마을 밖으로 내달렸다."],[[0,"foley/cloth",.62,0],[.46,"foley/gate",.47,.67],[1.68,"foley/stone1",.55,-.14],[2.1,"foley/stone3",.61,.14],[2.51,"foley/stone2",.65,-.11],[2.86,"foley/stone4",.65,.15],[3.17,"foley/stone3",.55,-.13]]],
  [0,["정신을 차려 보니 나 혼자였다. 집으로 돌아가야 한다."],[[.03,"foley/breath2",.81,.04]]]
];
function open(opts){
  const {root,site,still,sound,below,replay}=opts;
  const end=lines.length-1;
  const el=document.createElement("section");
  el.id="svFirstNight";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.setAttribute("aria-label","서막 · 첫째 밤");
  el.innerHTML='<canvas aria-hidden="true"></canvas><div class="old-shade"></div>'+
    '<button type="button" class="next-phrase" aria-hidden="true" tabindex="-1"></button>'+
    '<div class="opening-line"><small></small><p role="status" aria-atomic="true"></p></div>'+
    '<button type="button" class="auto-night"></button>'+
    '<button type="button" class="pass-night">'+(replay?'닫기':'건너뛰기')+'</button>'+
    '<div class="night-nav"><button type="button" class="back-night">‹ 이전</button>'+
    '<div class="night-count"><i></i><b></b></div><button type="button" class="turn-night"></button></div>';
  const canvas=el.querySelector("canvas"),c=canvas.getContext("2d");
  const subtitle=el.querySelector("p"),location=el.querySelector("small");
  const pass=el.querySelector(".pass-night"),field=el.querySelector(".next-phrase");
  const back=el.querySelector(".back-night"),next=el.querySelector(".turn-night");
  const count=el.querySelector(".night-count b"),progress=el.querySelector(".night-count i");
  const auto=el.querySelector(".auto-night");
  let chapter=-1,ms=0,ended=false,all=false,words=[],cue=0,last=0,painted=-1;
  let width=0,height=0,latest=null,playing=false,read=0;
  root.appendChild(el);root.classList.add("first-night");
  function stop(skip){
    if(ended)return;
    ended=true;root.classList.remove("first-night");el.remove();canvas.width=canvas.height=1;
    opts.done(skip)
  }
  function playback(on){
    playing=on&&chapter<end;read=0;
    auto.textContent=playing?"Ⅱ  멈추기":"▷  자동 넘김";
    auto.setAttribute("aria-pressed",String(playing));
    progress.style.transform="scaleX(0)"
  }
  function card(index){
    if(index>=lines.length)return stop(false);
    if(index<0||ended)return;
    if(chapter>=0&&opts.cut)opts.cut();
    const returning=index<chapter;
    chapter=index;ms=0;cue=0;last=0;all=still||returning;painted=-1;el.dataset.card=String(index);
    const final=index===end;
    playback(!returning&&playing);
    back.disabled=!index;auto.hidden=pass.hidden=final;
    next.textContent=final?(replay?"설정으로":"첫밤 시작"):"다음  ›";
    count.textContent=(index+1)+" / "+lines.length;
    const phrases=lines[index][1].slice();
    if(final)phrases.push(below?"갈림길의 물고기 표식에 횃불을 비춰 보자.":"먼저 붉은 천이 묶인 돌탑을 찾아보자.");
    const box=document.createDocumentFragment();
    words=phrases.map((word,i)=>{
      const span=document.createElement("span");
      if(i)box.append(" ");
      span.textContent=word;span.style.opacity=i===0||all?"1":"0";box.appendChild(span);return span
    });
    subtitle.replaceChildren(box);
    location.textContent=final?"첫째 밤  ·  "+site:index===0?"로마 시대  ·  어느 항구 마을":"";
    if(final&&!replay)opts.preview();
    canvas.style.opacity="1";paint(true)
  }
  function paint(force){
    const [duration,,sounds]=lines[chapter],t=ms/1000;
    while(cue<sounds.length&&sounds[cue][0]<=t){
      const entry=sounds[cue++];if(t-entry[0]<.5)sound(entry[1],entry[2],entry[3])
    }
    if(!all&&words[1].style.opacity!=="1")words[1].style.opacity=String(ease((ms-740)/360));
    if(playing)progress.style.transform="scaleX("+clamp(read/duration)+")";
    if(chapter===end&&!replay){
      canvas.style.opacity=String(still?0:1-ease(ms/620));
      return
    }
    const plate=chapter<=2?0:1,picture=plates[plate];
    const w=root.clientWidth,h=root.clientHeight,ready=picture.complete&&picture.naturalWidth;
    if(!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;force=true;
      const k=Math.min(window.devicePixelRatio||1,1.6,1620/w,820/h);
      canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
    }
    if(!force&&painted>=0&&latest===ready&&(still||ms-painted<(ms>7200?90:33)))return;
    latest=ready;painted=ms;
    const W=canvas.width,H=canvas.height;
    const aw=plate===0?1902:1896,ah=plate===0?827:830;
    const s=Math.max(W/aw,H/ah);
    c.setTransform(1,0,0,1,0,0);c.fillStyle="#08090b";c.fillRect(0,0,W,H);
    c.setTransform(s,0,0,s,(W-aw*s)*(plate===0?.714:.5),(H-ah*s)*.5);
    if(ready){
      c.drawImage(picture,0,0,aw,ah);
      if(plate===0)table(c,chapter===0?Math.min(3.1,t):chapter===1?3.18+4.42*Math.min(1,t/5.6):7.67+t,still,t);
      else alley(c,chapter===3?t:6.8+t,still)
    }else{
      glow(c,829,409,610,"155,77,31",.22);flame(c,829,433,89,t,.03)
    }
    if(!still&&(chapter===0||chapter===3)&&t<.62){
      c.fillStyle="rgba(0,0,0,"+(1-ease(t/.62))+")";c.fillRect(0,0,aw,ah)
    }
  }
  function step(){
    if(ended)return;
    if(!all&&words[1].style.opacity!=="1"){all=true;words[1].style.opacity="1"}
    else if(chapter<end)card(chapter+1)
  }
  function advance(){card(chapter+1)}
  field.addEventListener("click",step);
  next.addEventListener("click",advance);
  back.addEventListener("click",()=>card(chapter-1));
  auto.addEventListener("click",()=>playback(!playing));
  pass.addEventListener("click",()=>stop(false));
  card(0);
  return {
    tick(now){
      if(ended||document.hidden){last=0;return}
      const dt=last?Math.min(160,Math.max(0,now-last)):0;
      last=now;ms+=dt;
      if(playing)read+=dt;
      if(playing&&read>=lines[chapter][0])advance();else paint(false)
    },
    key(e,down){
      const code=e.code||e.key;
      if(code==="Tab")return;
      e.preventDefault();
      if(!down||e.repeat)return;
      if(code==="Escape"||code==="KeyS")stop(false);
      else if(code==="ArrowLeft")card(chapter-1);
      else if(code==="ArrowRight"&&chapter<end)advance();
      else if(code==="Space"||code==="Enter"||code==="NumpadEnter"){
        const focused=document.activeElement;
        if([pass,auto,back,next].includes(focused)&&!focused.disabled&&!focused.hidden)focused.click();
        else if(chapter===end)advance();else step()
      }
    },
    reset(){last=0},
    close(){stop(true)}
  }
}
window.SVPrologue={warm,open,cues:[...new Set(lines.flatMap(line=>line[2].map(note=>note[1])))]};
})();
