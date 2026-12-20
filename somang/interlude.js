// One optional village activity at a time, scoped to the host dialog.
(() => {
  'use strict';
  let live;
  const sounds = (name, tone) => globalThis.Sounds?.play(name, tone);
  const slots = (n, render) => Array.from({length:n}, (_,i)=>render(i)).join('');
  const rand = n => Math.floor(Math.random()*n);

  function stop() {
    if (!live) return;
    live.clear();
    live.panel.remove();
    live = null;
  }

  function play(n, container, done, {lessons,save}={}) {
    stop();
    if (!Number.isInteger(n) || n < 0 || n > 11 || !(n%3)) { done(); return; }
    const panel = document.createElement('section');
    panel.className = 'il';
    container.replaceChildren(panel);
    const timers = new Set();
    function clear() {
      for (const id of timers) clearTimeout(id);
      timers.clear();
    }
    function later(fn, delay) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (live?.panel === panel && panel.isConnected) fn();
      }, delay);
      timers.add(id);
    }
    const lesson = n%3===1 ? 'postcard' : 'signal';
    const view = live = {panel, clear, later,
      teaching:!!lessons && !lessons.off && !lessons[lesson],
      learned() {
        if (!view.teaching || live!==view) return;
        view.teaching=false;
        lessons[lesson]=true;
        save?.();
      },
      finish(message) {
        clear();
        panel.classList.add('il-won');
        panel.querySelector('.il-info').textContent = message;
        sounds('build');
        later(()=>{ stop(); done(); }, 940);
      }
    };
    panel.addEventListener('click', e => e.stopPropagation());
    if (n%3 === 1) postcard(view, Math.floor(n/3));
    else echo(view, Math.floor(n/3));
  }

  function coaching(region,words) {
    return '<span class="il-coach"><img alt="" src="art/npc'+region+'.webp"><span>'+words+'</span></span>';
  }
  function postcard(view, region) {
    const {panel,later,finish}=view;
    const scene = ['valley','bay','grape','sky'][region];
    const village = ['푸른들 마을','물빛 포구','포도빛 언덕','별빛 고원'][region];
    const cols=region ? 3 : 2, count=cols*2;
    // Shuffle disjoint pairs. Swapping both halves of each pair solves it in 2–3 moves.
    const order=Array.from({length:count},(_,i)=>i), unused=order.slice();
    while (unused.length) {
      const i=unused.pop(), j=unused.splice(rand(unused.length),1)[0];
      [order[i],order[j]]=[j,i];
    }
    panel.innerHTML =
      '<p>조각 두 개의 자리를 바꿔<br><b>'+village+' 엽서</b>를 고쳐요.</p>'+
      '<div class="il-frame"><div class="il-picture" style="--cols:'+cols+';--scene:url(art/'+scene+'.webp)">'+
      slots(count,()=>'<button type="button" class="il-piece"></button>')+
      '</div></div><div class="il-info" role="status"></div>'+
      '<button type="button" class="il-replay">완성 그림 보기</button>';
    const tiles=[...panel.querySelectorAll('.il-piece')];
    const info=panel.querySelector('.il-info'), preview=panel.querySelector('.il-replay');
    const row=i=>Math.floor(i/cols), col=i=>i%cols;
    const place=i=>(row(i)?'아랫줄 ':'윗줄 ')+(col(i)+1)+'번째';
    const caption=panel.querySelector('p'),normal=caption.innerHTML;
    let first=-1, moving=false, showing=view.teaching, swaps=0;
    function draw() {
      const correct=order.filter((p,i)=>p===i).length;
      const finished=correct===count;
      const hint=first<0 ? order.findIndex((part,i)=>part!==i) : order.indexOf(first);
      tiles.forEach((tile,i)=>{
        const part=showing ? i : order[i];
        tile.style.backgroundPosition=(100*col(part)/(cols-1))+'% '+(row(part)*100)+'%';
        tile.setAttribute('aria-pressed', String(i===first && !showing));
        const suggest=view.teaching && !showing && i===hint;
        if(suggest)tile.dataset.guide=first<0?'1':'2';
        else delete tile.dataset.guide;
        tile.setAttribute('aria-label', (suggest?'추천 조각 '+tile.dataset.guide+'번, ':'')+place(i)+' 칸, '+place(part)+' 조각'+(order[i]===i?', 완성':''));
        tile.classList.toggle('il-mended',order[i]===i && !finished && !showing);
        tile.disabled=showing || order[i]===i;
      });
      panel.classList.toggle('il-whole', showing || finished);
      preview.textContent=showing ? '조각으로 돌아가기' : '완성 그림 보기';
      preview.setAttribute('aria-pressed',String(showing));
      if(view.teaching && !finished) {
        caption.innerHTML=coaching(region,showing ?
          '<b>완성된 엽서야!</b><br>하늘과 땅이 어디 있는지 잘 봐 둬.' :
          first<0?'<b>1번 조각을 톡 눌러 봐!</b><br>같은 조각을 또 누르면 선택이 풀려.' :
          '<b>이제 2번 조각을 눌러 봐!</b><br>두 조각이 서로 자리를 바꿀 거야.');
        info.textContent=showing ? '그림을 기억했으면 조각을 펼쳐 봐요.' : '헷갈리면 아래에서 완성 그림을 다시 봐요.';
        if(showing)preview.textContent='조각 펼치기';
        return;
      }
      caption.innerHTML=normal;
      if (finished) {
        moving=true;
        preview.disabled=true;
        finish(['파란 실이 꽃밭까지 이어져요!','빨간 부표 뒤에 배가 보여요!','지름길이 호박밭을 지나요!','마지막 굽이에 불빛이 없어요!'][region]);
      } else {
        info.textContent=showing ? '그림의 위아래를 잘 살펴봐요.' :
          first>=0 ? '바꿀 조각을 하나 더 골라요.' :
          swaps===1 && correct ? '좋아요! ✓ 표시는 제자리를 찾은 조각이에요.' :
          swaps ? '제자리를 찾은 조각  '+correct+' / '+count : '먼저 조각 하나를 골라요.';
      }
    }
    preview.onclick=()=>{
      if(moving) return;
      showing=!showing;
      sounds('page');
      draw();
    };
    tiles.forEach((tile,i)=>tile.onclick=()=>{
      if(moving || showing || tile.disabled) return;
      if(first===-1 || i===first) {
        first=first===i ? -1 : i;
        sounds('tap'); draw(); return;
      }
      const j=first;
      first=-1;
      moving=true;
      swaps++;
      [order[i],order[j]]=[order[j],order[i]];
      const success=i===order[i] || j===order[j];
      if(success)view.learned();
      sounds(success ? 'pop':'swap', Math.min(6,swaps+1));
      draw();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for(const [to,from] of [[i,j],[j,i]]) {
          const x=100*(col(from)-col(to)), y=100*(row(from)-row(to));
          tiles[to].animate?.([
            {transform:'translate('+x+'%,'+y+'%) scale(.92)'},
            {transform:'translate(0,0) scale(1)'}
          ],{duration:185,easing:'ease-out'});
        }
      }
      if(!panel.classList.contains('il-won')) later(()=>{moving=false;},190);
    });
    draw();
  }

  function echo(view, region) {
    const {panel,clear,later,finish}=view;
    const src=['p0','tile1','p10'], names=['방울','별','등불'];
    const sequence=region ? [rand(3)] : [1,0,2];
    const length=[3,4,4,5][region];
    while(sequence.length<length) {
      // Include all three notes and avoid adjacent duplicates.
      const choices=[0,1,2].filter(k=>k!==sequence[sequence.length-1]);
      const missing=choices.filter(k=>!sequence.includes(k));
      sequence.push(sequence.length===2 && missing.length ? missing[0] : choices[rand(2)]);
    }
    panel.innerHTML =
      '<p><b>'+['짧게 두 번, 길게 한 번!','뱃사람들을 불러요.','루미에게 신호를 보내요.','작은 불빛을 잔치로 이끌어요.'][region]+
      '</b><br>불이 켜진 순서대로 눌러요.</p>'+
      '<div class="il-notes" aria-hidden="true">'+slots(length,()=>'<span>·</span>')+'</div>'+
      '<div class="il-keys">'+slots(3,i=>'<button type="button" class="il-key" aria-label="'+
        (i+1)+'번 '+names[i]+'"><img alt="" src="art/'+src[i]+'.webp"><b>'+(i+1)+'</b></button>')+
      '</div><div class="il-info" role="status"></div>'+
      '<button class="il-replay" type="button">신호 다시 보기</button>';
    const keys=[...panel.querySelectorAll('.il-key')], notes=[...panel.querySelectorAll('.il-notes span')];
    const info=panel.querySelector('.il-info'), replay=panel.querySelector('.il-replay');
    let index=0, mistakes=0, waiting=true;
    function lock(value) {
      waiting=value;
      keys.forEach(key=>key.setAttribute('aria-disabled',String(value)));
      replay.disabled=value;
    }
    function light(i,length) {
      keys[i].classList.add('il-lit');
      sounds('pop',1+i*2);
      later(()=>keys[i].classList.remove('il-lit'),length);
    }
    function demo() {
      clear();
      index=0;
      lock(true);
      notes.forEach(note=>{note.textContent='·';note.className='';});
      keys.forEach(key=>key.classList.remove('il-lit','il-miss'));
      info.textContent='불빛 순서를 기억해요.';
      let at=310;
      sequence.forEach((key,i)=>{
        const duration=i===length-1 ? 620 : 310;
        later(()=>{
          light(key,duration);
          notes[i].textContent=key+1;
          notes[i].className='il-cue';
          info.textContent=names[key]+'  ·  '+(i+1)+' / '+length;
        },at);
        at+=duration+175;
      });
      later(()=>{
        notes.forEach(note=>{
          if(mistakes<2) note.textContent='·';
          note.className='';
        });
        info.textContent=mistakes>=2 ? '위 숫자대로 눌러 봐요.' : '이제 따라 해 봐요!';
        lock(false);
      },at);
    }
    const caption=panel.querySelector('p'),normal=caption.innerHTML;
    let practice=0;
    function rehearse() {
      // A self-paced dry run. The real sequence and its timers start only from the button.
      notes.forEach((note,i)=>{
        note.hidden=i>=2;
        note.className=i<practice?'il-good':'il-cue';
        if(i<2)note.textContent=i+2;
      });
      keys.forEach((key,i)=>{
        key.classList.toggle('il-lit',i===practice+1);
        key.setAttribute('aria-disabled',String(practice===2));
      });
      caption.innerHTML=coaching(region,[
        '<b>나랑 연습해 볼래?</b><br>별, 등불 순서로 신호를 보내자.',
        '<b>별이 반짝였어!</b><br>다음은 등불 차례야.',
        '<b>신호가 잘 닿았어!</b><br>이제 불빛 '+length+'개의 순서를 기억해 줘.'
      ][practice]);
      info.textContent=['먼저 빛나는 2번 별을 눌러요.','3번 등불을 누르면 연습 끝!','숫자가 사라지면 같은 순서로 눌러요.'][practice];
      replay.textContent=practice===2?'신호 보기':'연습 건너뛰기';
    }
    replay.onclick=()=>{
      if(view.teaching) {
        view.learned();
        notes.forEach(note=>note.hidden=false);
        caption.innerHTML=normal;
        replay.textContent='신호 다시 보기';
        demo();
      } else if(!waiting) demo();
    };
    keys.forEach((key,i)=>key.onclick=()=>{
      if(view.teaching){
        if(practice===2)return;
        if(i===practice+1){
          sounds('pop',1+i*2);
          practice++;
          rehearse();
        }else info.textContent='빛나는 '+(practice+2)+'번 '+names[practice+1]+'을 눌러 봐요.';
        return;
      }
      if(waiting) return;
      if(sequence[index]!==i) {
        mistakes++;
        lock(true);
        key.classList.add('il-miss');
        sounds('invalid');
        info.textContent='아쉬워요. 다시 보여 줄게요!';
        later(demo,820);
        return;
      }
      light(i,185);
      notes[index].className='il-good';
      notes[index++].textContent=i+1;
      if(index===length) {
        lock(true);
        keys.forEach(button=>button.classList.add('il-lit'));
        finish(['산에서 불빛이 반짝였어요!','뱃사람들이 모여들어요!','산에서 답이 없어요. 더 밝은 빛이 필요해요!','작은 불빛이 답했어요!'][region]);
      } else info.textContent='좋아요!  '+index+' / '+length;
    });
    if(view.teaching)rehearse(); else demo();
  }

  globalThis.Interlude=Object.freeze({play,stop});
})();
