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
function table(c,t,still){
  const clock=still?0:t;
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
// These are spoken phrases, not a typewriter. All boxes are measured once,
// before any opacity changes. The first phrase is readable immediately.
const lines=[
  [3180,["그날 밤,","우리는 함께","떡을 뗐다."],[[.17,"foley/cloth",.28,-.23],[.75,"foley/embers2",.17,-.33]]],
  [3100,["세 번 두드리면","문을 열어 주기로 했다."],[[0,"foley/rap",.99,.61],[1.14,"foley/boot1",.22,.82],[1.75,"foley/boot2",.29,.57],[2.3,"foley/creak1",.27,.38]]],
  [2040,["그런데…","한 번 더."],[[0,"sfx/bang",.63,.59],[.045,"foley/weight",.46,.46],[.29,"foley/inhale",.49,-.15]]],
  [2940,["골목은 이미","로마 병사들로","가득했다."],[[.04,"foley/watchiron",.46,-.34],[.94,"foley/boot3",.42,-.32],[1.53,"foley/boot2",.39,-.08],[2.15,"foley/boot1",.45,.18]]],
  [3250,["떡 한 조각과","횃불 하나를 들고","뒷문으로 달렸다."],[[0,"foley/cloth",.62,0],[.21,"foley/gate",.47,.67],[1.14,"foley/stone1",.55,-.14],[1.56,"foley/stone3",.61,.14],[1.97,"foley/stone2",.65,-.11],[2.32,"foley/stone4",.65,.15],[2.63,"foley/stone3",.55,-.13]]],
  [2650,["뒤돌아보니","나 혼자였다."],[[.03,"foley/breath2",.81,.04]]]
];
function open(opts){
  const {root,site,still,sound}=opts;
  const el=document.createElement("section");
  el.id="svFirstNight";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.setAttribute("aria-label","서막 · 첫째 밤");
  el.innerHTML='<canvas aria-hidden="true"></canvas><div class="old-shade"></div>'+
   '<button type="button" class="next-phrase" aria-label="문장 완성 또는 다음 장면"></button>'+
   '<div class="opening-line"><small></small><p role="status" aria-atomic="true"></p></div>'+
   '<button type="button" class="pass-night">건너뛰기 <span aria-hidden="true">›</span></button>';
  const canvas=el.querySelector("canvas"),c=canvas.getContext("2d");
  const subtitle=el.querySelector("p"),location=el.querySelector("small");
  const pass=el.querySelector(".pass-night"),next=el.querySelector(".next-phrase");
  let chapter=-1,ms=0,ended=false,all=false,words=[],cue=0,last=0,painted=-1;
  let width=0,height=0,latest=null;
  root.appendChild(el);root.classList.add("first-night");
  function stop(skip){
    if(ended)return;
    ended=true;root.classList.remove("first-night");el.remove();canvas.width=canvas.height=1;
    opts.done(skip)
  }
  function card(index){
    if(index>=lines.length)return stop(false);
    chapter=index;ms=0;cue=0;all=still;painted=-1;el.dataset.card=String(index);
    const phrases=lines[chapter][1];
    const box=document.createDocumentFragment();
    words=phrases.map((word,i)=>{
      const span=document.createElement("span");
      if(i)box.append(" ");
      span.textContent=word;span.style.opacity=i===0||still?"1":"0";box.appendChild(span);return span
    });
    subtitle.replaceChildren(box);
    location.textContent=chapter===5?"첫째 밤  ·  "+site:"";
    if(chapter===5)opts.preview();
    paint(true)
  }
  function paint(force){
    const [duration,,sounds]=lines[chapter],t=ms/1000;
    while(cue<sounds.length&&sounds[cue][0]<=t){
      const entry=sounds[cue++];if(t-entry[0]<.5)sound(entry[1],entry[2],entry[3])
    }
    words.forEach((word,i)=>{
      const v=all||!i?1:ease((ms-(i===1?340:761))/215);
      if(v===1&&word.style.opacity==="1")return;
      word.style.opacity=String(v)
    });
    const final=chapter===5,plate=chapter<=2?0:1,picture=plates[plate];
    const fadeOut=all||still?0:ease((ms-duration+240)/240);
    subtitle.parentElement.style.opacity=String(1-fadeOut);
    if(final){
      canvas.style.opacity=String(1-ease(ms/620));
      el.style.opacity=String(still?1:1-ease((ms-duration+420)/420));
      return
    }
    const w=root.clientWidth,h=root.clientHeight,ready=picture.complete&&picture.naturalWidth;
    if(!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;force=true;
      const k=Math.min(window.devicePixelRatio||1,1.6,1620/w,820/h);
      canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
    }
    if(!force&&painted>=0&&latest===ready&&(still||ms-painted<33))return;
    latest=ready;painted=ms;
    const W=canvas.width,H=canvas.height;
    const aw=plate===0?1902:1896,ah=plate===0?827:830;
    const s=Math.max(W/aw,H/ah);
    c.setTransform(1,0,0,1,0,0);c.fillStyle="#08090b";c.fillRect(0,0,W,H);
    c.setTransform(s,0,0,s,(W-aw*s)*(plate===0?.714:.5),(H-ah*s)*.5);
    if(ready){
      c.drawImage(picture,0,0,aw,ah);
      if(plate===0)table(c,chapter===0?t:chapter===1?3.18+4.49*t/3.10:7.67+t,still);
      else alley(c,chapter===3?t:2.94+t,still)
    }else{
      // A slow or missing image must not delay either the text or skip.
      glow(c,829,409,610,"155,77,31",.22);flame(c,829,433,89,t,.03)
    }
    if(!still){
      const fade=chapter===0?1-ease(t/.74):chapter===2?ease((t-1.57)/.47):
        chapter===3?1-ease(t/.32):chapter===4?ease((t-2.75)/.5):0;
      if(fade>0){c.fillStyle="rgba(0,0,0,"+fade+")";c.fillRect(0,0,aw,ah)}
    }
  }
  function step(){
    if(ended)return;
    if(!all&&words.some(w=>w.style.opacity!=="1")){all=true;paint(true)}
    else card(chapter+1)
  }
  next.addEventListener("click",step);
  pass.addEventListener("click",()=>stop(false));
  card(0);
  return {
    tick(now){
      if(ended||document.hidden){last=0;return}
      if(last)ms+=Math.min(160,Math.max(0,now-last));
      last=now;
      if(ms>=lines[chapter][0])card(chapter+1);else paint(false)
    },
    key(e,down){
      const code=e.code||e.key;
      if(code==="Tab")return;
      e.preventDefault();
      if(!down||e.repeat)return;
      if(code==="Escape"||code==="KeyS")stop(false);
      else if(code==="Space"||code==="Enter"||code==="NumpadEnter"||code==="ArrowRight"){
        if(document.activeElement===pass)stop(false);else step()
      }
    },
    reset(){last=0},
    close(){stop(true)}
  }
}
window.SVPrologue={warm,open,cues:[...new Set(lines.flatMap(line=>line[2].map(note=>note[1])))]};
})();
