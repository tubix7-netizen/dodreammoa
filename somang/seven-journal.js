// Each five-puzzle episode has a single replayable card. The village's missions
// belong to the last episode before a gate, even at a chapter or town boundary.
globalThis.SevenJournal=(() => {
  'use strict';
  const lock='<svg class="sjLock" aria-label="잠김" viewBox="0 0 16 19" fill="currentColor">'+
    '<path d="M3.6 9V6a4.4 4.4 0 0 1 8.8 0v3" fill="none" stroke="currentColor" stroke-width="2.3"/>'+
    '<rect x="1" y="7" width="14" height="11" rx="3"/><path d="M8 10v5" stroke="#fff7dd" stroke-width="2.5"/></svg>';
  function open({S,img,sheet,post,town,mission,start}){
    const {bounds,names,gifts,where}=Seven;
    const cleared=S.post.cleared,pending=Seven.pending(S);
    const current=pending?.town??where(Math.min(cleared,bounds.at(-1)-1)).town;
    if(!Number.isInteger(town)||!names[town])town=current;
    const progress=Seven.progress(S,town),tasks=Seven.tasks(town);
    const first=bounds[town],end=bounds[town+1];
    const chapters=[];
    for(let n=first;n<end;n+=5){
      const info=where(n);
      const group=chapters[info.chapter]??={title:info.chapterName,from:n,episodes:[]};
      group.episodes.push({...info,n});
    }
    const focus=pending?.town===town?tasks[pending.task].at-1:cleared;
    const here=where(Math.max(first,Math.min(focus,end-1))).chapter;
    const finished=progress.done===progress.tasks&&progress.wins===progress.total;
    const go=town===current&&!finished;
    const summary='퍼즐 '+progress.wins+' / '+progress.total+' · 미션 '+progress.done+' / '+progress.tasks;
    const chaptersHTML=chapters.map(({title,from,episodes},i)=>{
      const total=episodes.length*5,wins=Math.max(0,Math.min(total,cleared-from));
      return '<button type="button" data-sj-chapter="'+i+'" aria-controls="sjList">'+
        '<small>챕터 '+(i+1)+'<span>'+wins+' / '+total+'</span></small>'+
        '<b>'+title+'</b><i><i style="width:'+wins/total*100+'%"></i></i></button>';
    }).join('');
    sheet('<section class="sevenJournal" aria-labelledby="sjTitle">'+
      '<header>'+img('guide0')+'<div><h2 id="sjTitle">'+(town+1)+'장 · '+names[town]+'</h2>'+
      '<p>'+summary+'</p></div></header>'+
      '<nav aria-label="챕터 선택">'+chaptersHTML+'</nav>'+
      '<div id="sjList" tabindex="0" role="region" aria-live="polite"></div>'+
      '<footer><div><small>'+(finished?'함께 만든 선물':'마을의 선물')+'</small><b>'+gifts[town]+'</b></div>'+
      (go?'<button type="button" data-sj-go>'+(pending?'미션 보기':cleared===first?'첫 이야기 열기':'이어서 하기')+' ›</button>':
        finished?'<strong>✓ 이야기 완성</strong>':'')+'</footer></section>');
    const root=document.querySelector('#sheet .sevenJournal'),list=root.querySelector('#sjList');
    const tabs=root.querySelectorAll('[data-sj-chapter]');
    function episodeRow({index,episode,episodeName,main,n}){
      const done=cleared>=n+5,active=go&&!pending&&cleared>=n&&cleared<n+5;
      const tag=done||active?'button':'div';
      const action=active?' type="button" data-sj-go aria-current="step"':done?' type="button" data-sj-card="'+index+'"':'';
      const hint=done?'✓ 다시 읽기':active?(cleared-n)+' / 5 ›':lock;
      const portrait=Seven.letter(index,0).face;
      return '<'+tag+' class="sjRow sjEpisode"'+action+'>'+img(portrait)+
        '<span><small>'+(episode+1)+'화 · '+(n-first+1)+'~'+(n-first+5)+'판 · '+(main?'마을 이야기':'이웃 편지')+'</small>'+
        '<b>'+episodeName+'</b></span><strong>'+hint+'</strong></'+tag+'>';
    }
    function taskRow({title,at},i){
      const active=pending?.town===town&&pending.task===i;
      const tag=active?'button':'div';
      const action=active?' type="button" data-sj-go aria-current="step"':'';
      const hint=active?'미션 보기 ›':i<progress.done?'✓ 완료':(at-first)+'판 후';
      return '<'+tag+' class="sjRow sjTask"'+action+'><small>미션</small>'+
        '<b>'+title+'</b><strong>'+hint+'</strong></'+tag+'>';
    }
    function select(chapter){
      tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===chapter)));
      const {title,episodes}=chapters[chapter];
      list.setAttribute('aria-label',title+' 에피소드');
      list.innerHTML=episodes.map(ep=>{
        const gate=tasks.findIndex(t=>t.at===ep.n+5);
        return episodeRow(ep)+(gate<0?'':taskRow(tasks[gate],gate));
      }).join('');
      const active=list.querySelector('[aria-current]');
      list.scrollTop=active?active.offsetTop-(list.clientHeight-active.offsetHeight)/2:0;
    }
    root.addEventListener('click',event=>{
      const btn=event.target.closest('button');
      if(!btn)return;
      if(btn.hasAttribute('data-sj-chapter'))select(Number(btn.dataset.sjChapter));
      else if(btn.hasAttribute('data-sj-card'))post.card(Number(btn.dataset.sjCard));
      else if(btn.hasAttribute('data-sj-go'))pending?mission():start();
    });
    select(here);
  }
  return Object.freeze({open});
})();
