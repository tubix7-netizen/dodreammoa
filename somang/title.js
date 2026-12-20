(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 function greet(){
   const hello=$('helloDream'),canvas=hello.querySelector('canvas');
   const ctx=canvas.getContext('2d'),wave=new Image();
   let raf,timer,prev=-1,begin=performance.now();
   const dust=document.querySelector('.sundust');
   if(!calm.matches){
     dust.innerHTML=Array.from({length:18},(_,i)=>'<i style="left:'+((i*37+6)%99)+'%;top:'+(36+(i*17)%64)+'%;animation-delay:-'+(i*.64)+'s;animation-duration:'+(4+i%4)+'s"></i>').join('');
     wave.onload=()=>{
       if(!$('titleScreen').hidden){hello.querySelector('.heroStill').hidden=true;canvas.hidden=false;frame(performance.now())}
     };
     wave.src='art/hello.webp';
   }
   function frame(now){
     if($('titleScreen').hidden)return;
     raf=requestAnimationFrame(frame);
     if(hello.classList.contains('excited'))return;
     const phase=(now-begin)%4040;
     const lift=phase<1910 ? .5-.5*Math.cos(phase/1910*Math.PI*4):.075*(1-Math.cos((phase-1910)/2130*Math.PI*2));
     const f=Math.round(lift*15);
     if(f===prev)return;
     const d=wave.naturalWidth/4;prev=f;
     ctx.clearRect(0,0,480,480);ctx.drawImage(wave,f%4*d,Math.floor(f/4)*d,d,d,0,0,480,480);
   }
   hello.onclick=()=>{
     const drum=hello.classList.contains('excited');
     Sounds.unlock();Sounds.play(drum?'roll':'chirp');
     clearTimeout(timer);hello.classList.add('excited');hello.classList.toggle('drumming',drum);
     if(!calm.matches){
       hello.animate([{transform:'translateY(0)'},{transform:'translateY(-10%) rotate(-6deg)',offset:.4},{transform:'translateY(0) rotate(4deg)',offset:.82},{transform:'none'}],{duration:510,easing:'ease-out'});
       for(let i=0;i<11;i++){
         const a=-Math.PI*.1-Math.PI*.8*i/10,star=document.createElement('b');
         star.className='twink';hello.append(star);
         star.animate([{opacity:1,transform:'scale(.45)'},{opacity:1,offset:.54},{opacity:0,transform:'translate('+Math.cos(a)*10+'em,'+Math.sin(a)*9+'em) rotate(126deg)'}],{duration:640+30*i,easing:'ease-out'}).onfinish=()=>star.remove();
       }
     }
     timer=setTimeout(()=>{hello.classList.remove('excited','drumming');begin=performance.now()},drum?2270:1560);
   };
   return ()=>{clearTimeout(timer);cancelAnimationFrame(raf);wave.onload=null};
 }
 function mount({library,regions,settings,start}){
   const screen=$('titleScreen'),dialog=$('journeyDialog'),content=$('journeyBody');
   const next=$('resumeJourney'),fresh=$('newJourney'),speaker=$('titleSound');
   const slots=library.slots,occupied=[0,1].filter(i=>slots[i]);
   const halt=greet();
   let soundOverride=null,starting=false;
   const sound=on=>{
     speaker.setAttribute('aria-pressed',String(on));Sounds.scene('town',0);Sounds.settings(on,on);
   };
   sound(!!(settings.sound||settings.music));
   speaker.onclick=()=>{
     soundOverride=speaker.getAttribute('aria-pressed')!=='true';
     sound(soundOverride);Sounds.unlock();Sounds.play('chirp');
   };
   const stage=s=>{
     if(s.orderPlaying&&s.orderRound?.order)return '주문 퍼즐 '+s.orderRound.order.number;
     const done=s.done-(['result','ending','award','travel','final'].includes(s.phase)?1:0);
     const n=Math.max(0,Math.min(11,Math.floor(done/4)));
     return (s.phase==='final'?'완주':(n+1)+'장')+' · '+regions[s.area??Math.floor(n/3)]+' · 가게 '+(s.town?.shops.filter(Boolean).length??1)+'곳';
   };
   const caption=i=>(i?'두 번째':'첫 번째')+' 여정';
   function ask(title,note){
     $('journeyHeading').textContent=title;
     content.replaceChildren();
     if(note){
       const p=document.createElement('p');p.textContent=note;content.append(p);
     }
     if(!dialog.open)dialog.showModal();
     $('closeJourneys').focus({preventScroll:true});
   }
   function choice(text,run,tone='grass'){
     const button=document.createElement('button');
     button.className='action '+tone;
     button.textContent=text;
     button.onclick=()=>{Sounds.play('tap');run()};
     content.append(button);
     return button;
   }
   function accept(i,reset){
     if(starting)return;
     if(library.changed()){
       ask('저장 기록이 바뀌었어요','다른 창에서 여정이 바뀌었어요. 최신 기록을 다시 불러올게요.');
       choice('기록 불러오기',()=>location.reload());return;
     }
     starting=true;
     if(dialog.open)dialog.close();
     halt();screen.hidden=true;library.select(i);
     const prefs=reset?settings:slots[i];
     const overrides=soundOverride===null?{}:{sound:soundOverride,music:soundOverride&&prefs.music};
     Sounds.unlock();
     start(reset?null:slots[i],overrides);
     // Release the high resolution title artwork on mobile.
     screen.removeEventListener('keydown',onTitleKey);
     screen.replaceChildren();
   }
   function pick(overwrite){
     ask(overwrite?'어느 여정에 새로 쓸까요?':'이어갈 여정을 골라요',overwrite?'두 자리가 모두 찼어요. 선택한 여정만 처음부터 다시 시작해요.':'');
     for(const i of occupied){
       const s=slots[i],date=s.savedAt?new Date(s.savedAt):null;
       const when=date&&Number.isFinite(+date)?' · '+date.toLocaleDateString('ko-KR',{month:'short',day:'numeric'})+' '+date.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}):'';
       const row=choice(caption(i)+'　'+stage(s),()=>overwrite?confirmReset(i):accept(i,false),i?'blue':'grass');
       row.classList.add('journeyRow');
       const sub=document.createElement('small');
       sub.textContent=(s.scene==='puzzle'&&s.round?'퍼즐 진행 중 · ':'')+'퍼즐 '+s.done+'개 완료'+when;row.append(sub);
     }
     choice('취소',()=>dialog.close(),'amber');
   }
   function confirmReset(i){
     ask('새로 시작할까요?',caption(i)+'('+stage(slots[i])+')의 진행 기록을 덮어써요. 다른 여정은 그대로 남아요.');
     choice('취소',()=>dialog.close(),'blue');
     choice('덮어쓰기',()=>accept(i,true),'amber');
   }
   $('titlePost').onclick=()=>{
     Sounds.unlock();Sounds.play('mail');
     const latest=occupied.map(i=>slots[i]).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0];
     const done=latest?.done||0;
     const [sender,art,body]=done===48?
       ['루미','guide3','드림아, 내 옆자리 맡아 뒀어! 별무늬 의자에 어깨를 맞대고 앉아서 우리 소망이 담긴 편지 열두 통을 다시 읽자.'] :
       done>=4?
       ['삐요','postFlight','삐약, 하늘에서 보니 우리 마을이 꽃다발 같아! 마을마다 첫 장을 마치면 특별한 명소를 지을 수 있대. 우리 다음엔 뭘 지을까?'] :
       done>=1?
       ['모찌','buddy0','드림아, 빵 수레가 생기면 네 몫부터 챙길게. 따끈한 빵을 싣고 폴짝폴짝, 우리 같이 소풍 갈래?'] :
       ['나루','guide1','드림아, 잔칫날마다 비어 있던 별무늬 의자 기억나? 밤마다 산길을 밝혀 주는 그 친구의 주소를 찾았어! 올해는 꼭 초대해서 나란히 앉자.'];
     ask(sender+'에게서 온 편지',body);
     const photo=new Image();photo.src='art/'+art+'.webp';photo.className='postSender';photo.alt=sender;
     content.prepend(photo);
     choice('편지 접기',()=>dialog.close(),'blue');
   };
   if(occupied.length){
     screen.classList.add('returning');
     next.disabled=false;
     $('titleButtons').prepend(next);
     $('savedHint').textContent=occupied.length===2?'저장된 여정 2개':stage(slots[occupied[0]]);
   }
   next.onclick=()=>occupied.length===1?accept(occupied[0],false):pick(false);
   fresh.onclick=()=>{
     const slot=library.available();
     if(slot<0){
       if(occupied.length===2)pick(true);
       else ask('기록을 확인해 주세요','읽을 수 없는 기록이 있어요. 기록을 보존하기 위해 새 여정을 저장하지 않았어요.');
     }else if(!occupied.length)accept(slot,true);
     else{
       ask('새 여정을 시작할까요?','지금까지의 여정은 그대로 남아요. 나중에 이어하기에서 두 여정 중 하나를 고를 수 있어요.');
       choice('취소',()=>dialog.close(),'blue');
       choice('새로하기',()=>accept(slot,true));
     }
   };
   $('closeJourneys').onclick=()=>dialog.close();
   dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
   function onTitleKey(e){
     if(e.key==='Enter'&&!dialog.open&&e.target===screen)(next.disabled?fresh:next).click();
   }
   screen.addEventListener('keydown',onTitleKey);
   screen.tabIndex=-1;screen.focus({preventScroll:true});
 }
 globalThis.DreamTitle={mount};
})();
