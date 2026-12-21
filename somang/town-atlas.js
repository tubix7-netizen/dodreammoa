// The map is a snapshot of this village, above the same water and paths that
// Dream walks. Choosing a pin never changes a save or teleports the player.
(() => {
  'use strict';
  const fold='<svg class="taFold" viewBox="0 0 64 57" aria-hidden="true" fill="none" stroke-linejoin="round">'+
    '<path d="M4 18 22 11 41 17 57 11 61 45 44 52 23 46 3 53Z" fill="#ffedba" stroke="#85512b" stroke-width="3"/>'+
    '<path d="M22 13 24 44 7 49 8 21Z" fill="#ffe8a3"/><path d="M22 13 41 19 43 50 24 44Z" fill="#efbc68"/>'+
    '<path d="M8 25Q15 20 17 23T23 23L24 32Q15 28 8 34Z" fill="#79c450"/><path d="M8 44Q16 34 25 39T43 37L57 27 58 33 43 42Q39 45 27 43T7 48Z" fill="#58bedf"/>'+
    '<path d="M13 36Q30 18 34 32Q36 37 44 28" stroke="#a25b27" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 5"/>'+
    '<path d="M47 31Q35 18 35 12a11 11 0 0 1 22 1Q57 20 47 31Z" fill="#fe6553" stroke="#ab3533" stroke-width="2.4"/>'+
    '<circle cx="46" cy="12" r="5" fill="#fff6da"/><path d="M40 7Q43 3 48 4" stroke="#ffafa1" stroke-linecap="round" stroke-width="2.5"/></svg>';
  const lock='<svg class="taLock" aria-hidden="true" viewBox="0 0 18 21" fill="currentColor">'+
    '<path fill="none" d="M4 10V7a5 5 0 0 1 10 0v3" stroke="currentColor" stroke-width="2.6"/>'+
    '<rect x="1" y="8" rx="2.8" width="16" height="12"/><circle fill="#fff4d8" cx="9" cy="13" r="1.8"/><path stroke="#fff4d8" stroke-width="2" d="M9 13v4"/></svg>';
  const at=({x,y})=>'left:'+x+'%;top:'+y+'%';
  const dist=(a,b)=>Math.hypot((a.x-b.x)*2,a.y-b.y);
  function district({x,y}){
    const {w,e}=TownPlan.bank(y);
    return x<w[1]?4:x>e[0]?6:1
  }
  const chapterNo=page=>page<216?(page+1)+'장':'무한 '+(page-215);
  function chapter(S){
    const page=TownJourney.current(S);
    return chapterNo(page)+' · '+TownJourney.info(S,page).name
  }
  // Six ink palettes for the little cut-paper landscapes on the travel cards.
  const ink=[
    ['#ffde99','#ceb45a','#8d9b3c','#cdde71'],['#dac9fa','#a187cd','#625ea6','#c0b4ed'],
    ['#adf0ff','#57c2c6','#188fb2','#ffe5a1'],['#c4f2e3','#8cbe59','#39896a','#b8de62'],
    ['#ffe095','#de9d58','#a8564f','#efb557'],['#ffd7e3','#da95c1','#aa67a2','#f3afbd']
  ];
  function paintStamps(root){
    for(const canvas of root.querySelectorAll('canvas[data-craft]')){
      const craft=canvas.dataset.craft,brush=craft==='fountain'?TownCrafts:JourneyCrafts;
      const context=canvas.getContext('2d');
      if(context)brush.draw(context,craft,92,183,Math.min(174,17500/brush.heights[craft]),2,false)
    }
  }
  function stamp(t,img,large=false){
    const [sky,far,near,hill]=ink[t.theme];
    const pic=t.page<6||large?'<canvas width="184" height="184" data-craft="'+t.icon+'"></canvas>':img(t.stamp);
    return '<div aria-hidden="true" class="taStamp"><svg viewBox="0 0 112 80" preserveAspectRatio="none">'+
      '<path fill="'+sky+'" d="M0 0H112V80H0z"/><circle cx="88" cy="18" r="10" fill="#fff8bd"/>'+
      '<path fill="#fff" opacity=".85" d="M5 19q1-6 7-5 5-12 14-2 9-2 10 7zm70 11q2-6 9-5 4-10 13-2 7-1 10 7z"/>'+
      '<path fill="'+far+'" d="M0 44 15 24Q21 16 26 24L53 48 77 35Q84 26 91 32L112 44V80H0Z"/>'+
      '<path fill="'+near+'" d="M0 37Q17 35 48 54 86 66 112 32V80H0Z"/>'+
      '<path fill="'+hill+'" d="M0 67Q48 40 112 64V80H0Z"/>'+
      '<path fill="#fff7ca" d="M59 54Q71 61 57 66T56 80H34Q28 72 49 66T55 54Z"/></svg>'+pic+'</div>'
  }
  function banks(level){
    let paths='';
    for(const [key,li,x,min] of [['w',1,0,4],['e',0,200,6]]){
      if(level>=min)continue;
      const points=Array.from({length:101},(_,y)=>2*TownPlan.bank(y)[key][li]+','+y);
      paths+='<polygon fill="#282848" opacity=".46" points="'+x+',0 '+points.join(' ')+' '+x+',100"/>';
    }
    return paths;
  }
  function create({S,img,sheet,closeSheet,toast,hero,travel}){
    const area=document.getElementById('mapArea');
    let button=document.getElementById('townAtlas');
    if(!button){
      button=document.createElement('button');
      button.id='townAtlas';button.dataset.act='townAtlas';
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML=fold+'<b>지도<small></small></b>';
      area.append(button)
    }
    function paint(){
      const label=chapter(S);
      button.setAttribute('aria-label','마을 지도 열기 · '+label);
      button.querySelector('small').textContent=label;
    }
    function passport(){
      const here=TownJourney.current(S),last=TownJourney.latest(S),size=6;
      const info=i=>TownJourney.info(S,i);
      let selected=here,first=-1;
      const quick=(cls,label)=>'<button class="'+cls+'">'+label+'</button>';
      sheet('<section class="townAtlas taBook"><header>'+fold+'<h2 id="sheetTitle">마을 여행</h2>'+
        '<button class="taLocal">‹ 마을 지도</button></header>'+
        '<nav class="taShort" aria-label="마을 바로 찾기">'+quick('taEarlier','‹ 이전 마을')+
        quick('taCurrent','내 위치')+quick('taLatest','최신 마을 ›')+'</nav>'+
        '<div class="taGrid"></div>'+
        '<nav class="taBrowse" aria-label="여행책 넘기기"><button class="taPrev" aria-label="앞쪽 마을">‹</button>'+
        '<label><span></span><select aria-label="마을 범위 선택"></select></label>'+
        '<button class="taNext" aria-label="뒤쪽 마을">›</button></nav>'+
        '<div class="taPostcard"><div class="taChoice" aria-live="polite"></div>'+
        '<button class="taDepart big green"></button></div></section>');
      const book=document.querySelector('.taBook'),get=q=>book.querySelector(q),grid=get('.taGrid'),ranges=get('select');
      if(!last){
        get('.taShort').outerHTML='<p class="taHint">편지 다섯 통을 전하면 새 마을이 열려요. 이곳에도 언제든 다시 올 수 있어요.</p>';
        get('.taBrowse').hidden=true;
      }
      const range=i=>chapterNo(i)+(last>i?' ~ '+chapterNo(Math.min(last,i+size-1)):'');
      // After the main story the number of islands has no upper bound.
      function showRanges(from){
        const end=last-last%size;
        const start=Math.max(0,Math.min(end-size*100,from-size*50));
        ranges.replaceChildren();
        if(start)ranges.add(new Option(range(0),0));
        const until=Math.min(end,start+size*100);
        for(let n=start;n<=until;n+=size)ranges.add(new Option(range(n),n));
        if(until<end)ranges.add(new Option(range(end),end));
        ranges.value=from
      }
      function choose(n){
        if(n<0||n>last)return;
        selected=n;
        const from=Math.floor(n/size)*size;
        if(first!==from){
          first=from;
          let cards='';
          for(let p=first;p<=Math.min(last,first+size-1);p++){
            const t=info(p);
            cards+='<button data-page="'+p+'" class="taTown">'+stamp(t,img)+
              '<span><small>'+chapterNo(p)+(p===here?' · 여기':p===last?' · 최신':!t.visited?' · 처음':'')+
              '</small><b>'+t.name+'</b></span></button>'
          }
          if(last+1<first+size){
            const final=S.post.cleared===Campaign.length&&!S.post.ending;
            cards+='<div class="taAhead">'+lock+'<span><small>다음 마을</small><b>'+
              (final?'마지막 편지 읽기':'편지 '+(S.post.cleared%5)+' / 5통')+'</b></span></div>'
          }
          grid.innerHTML=cards;paintStamps(grid);
          showRanges(first);
          ranges.disabled=last<size;
          get('.taBrowse label span').textContent=range(first)+(last<size?'':' ▾');
          get('.taPrev').disabled=!first;
          get('.taNext').disabled=first+size>last
        }
        if(last)get('.taEarlier').disabled=selected===0;
        for(const el of grid.querySelectorAll('button'))el.setAttribute('aria-pressed',+el.dataset.page===n);
        const t=info(n);
        get('.taChoice').innerHTML=stamp(t,img,true)+'<div><small>'+chapterNo(n)+' · '+t.region+'</small>'+
          '<strong>'+t.name+'</strong><p>마을 '+t.level+'단계 · 건물과 장식 '+t.built+'개 · 이웃 '+t.neighbors+'명</p></div>';
        paintStamps(get('.taChoice'));
        const go=get('.taDepart');
        go.textContent=n===here?'이 마을 지도 보기':t.visited?'다시 찾아가기 ›':'이 마을로 떠나기 ›';
      }
      grid.onclick=e=>{
        const el=e.target.closest('[data-page]');
        if(el)choose(+el.dataset.page)
      };
      if(last){
        get('.taEarlier').onclick=()=>choose(selected-1);
        get('.taCurrent').onclick=()=>choose(here);
        get('.taLatest').onclick=()=>choose(last);
      }
      get('.taPrev').onclick=()=>choose(first-size);
      get('.taNext').onclick=()=>choose(first+size);
      ranges.onchange=()=>choose(+ranges.value);
      get('.taLocal').onclick=open;
      get('.taDepart').onclick=()=>selected===here?open():travel(selected);
      choose(selected)
    }
    function place(i){
      const p=S.places[i];
      if(!p)return;
      const b=HavenData.BUILD[p.b],home=HavenData.FOLK[p.home];
      const pic=home?home.home:S.heaven&&b.heaven?b.heaven:b.art[Math.min(p.lv||1,b.art.length)-1];
      const lot=TownPlan.places[i];
      return {name:home?home.name+'네 집':b.name,pic,x:lot.x,y:lot.y,big:lot.big};
    }
    function open(){
      const me=hero();
      if(!me)return;
      me.refresh();
      const base={x:me.x,y:me.y},stops=TownPlan.stops;
      const owned=S.places.map((_,i)=>place(i)).filter(Boolean).sort((a,b)=>a.y-b.y);
      const pins=stops.map((p,i)=>'<button data-pin="'+i+'" aria-label="'+(i+1)+'. '+p.name+
        (S.level<p.lv?' · '+p.lv+'단계부터':'')+'" style="'+at(p)+'" class="taPin'+(S.level<p.lv?' taShut':'')+'">'+(i+1)+'</button>').join('');
      const choices=stops.map((s,i)=>{
        const shut=s.lv>S.level;
        return '<button data-pin="'+i+'" class="taPlace'+(shut?' taShut':'')+'"><i>'+(i+1)+'</i>'+
          '<span>'+s.name+'</span>'+(shut?'<small>'+lock+s.lv+'단계</small>':s.art?img(s.art):'')+'</button>';
      }).join('');
      sheet('<section class="townAtlas"><header>'+fold+'<h2 id="sheetTitle">'+chapter(S)+'</h2><button class="taTravel">마을 여행 ›</button></header>'+
        '<div class="taLand"><div class="taWorld">'+
        '<canvas width="1100" height="550" aria-hidden="true"></canvas>'+
        owned.map(p=>'<div class="taBuilt'+(p.big?'':' tiny')+'" style="'+at(p)+'">'+img(p.pic)+'</div>').join('')+
        '<svg aria-hidden="true" viewBox="0 0 200 100">'+banks(S.level)+'<polyline/><polyline/></svg>'+
        '<i class="taPoint" hidden></i>'+pins+'<span class="taDream" style="'+at(base)+'">'+img('hero','','드림이의 현재 위치')+'</span>'+
        '</div><div class="taTip">'+img('hero')+'<b>내 위치</b><span>가고 싶은 곳을 눌러 보세요.</span></div></div>'+
        '<div class="taStops">'+choices+'</div>'+
        '<footer><div aria-live="polite"><b></b><p></p></div><button class="big green">걸어가기 ›</button></footer></section>');
      const page=document.querySelector('#sheet .townAtlas'),world=page.querySelector('.taWorld');
      page.querySelector('.taTravel').onclick=passport;
      TownTerrain.preview(world.querySelector('canvas'));
      const go=page.querySelector('footer button'),pin=page.querySelector('.taPoint'),dream=page.querySelector('.taDream');
      // Keep the exact point visible next to Dream's badge if standing by a pin.
      const nearby=stops.reduce((best,p)=>dist(p,base)<dist(best,base)?p:best);
      if(dist(nearby,base)<13||base.x<5||base.x>95){
        const left=base.x>86||(base.x>=14&&base.x<=nearby.x);
        dream.classList.add(left?'taLeft':'taRight');
      }
      let finish;
      function select(p,index=-1){
        const closed=p.lv>S.level;
        for(const btn of page.querySelectorAll('[data-pin]'))btn.setAttribute('aria-pressed',+btn.dataset.pin===index);
        finish=closed?null:{...p,...me.settle(p.x,p.y)};
        pin.hidden=index>=0;
        if(!pin.hidden)pin.style.cssText=at(finish||p);
        const route=closed?[]:HavenHero.route(base,finish,S.level);
        const trail=route.map(q=>q.x*2+','+q.y).join(' ');
        for(const el of world.querySelectorAll('polyline'))el.setAttribute('points',trail);
        const here=finish&&dist(finish,base)<1,blocked=!closed&&!route.length;
        page.querySelector('footer b').textContent=p.name;
        page.querySelector('footer p').textContent=closed?'마을이 '+p.lv+'단계가 되면 다리를 건널 수 있어요.':blocked?'지금은 갈 수 없어요. 다른 길을 골라 보세요.':p.note;
        go.disabled=closed||here||blocked;
        go.textContent=closed?p.lv+'단계부터':blocked?'길 막힘':here?'여기예요':'걸어가기 ›'
      }
      page.addEventListener('click',e=>{
        const el=e.target.closest('[data-pin]');
        if(el)return select(stops[+el.dataset.pin],+el.dataset.pin);
        if(!world.contains(e.target))return;
        const r=world.getBoundingClientRect(),p={x:100*(e.clientX-r.left)/r.width,y:100*(e.clientY-r.top)/r.height};
        const lv=district(p);
        const house=owned.find(q=>dist({...q,y:q.y-(q.big?3:1.5)},p)<(q.big?5:3));
        if(house)return select({...house,y:house.y+2.6,lv:district(house),note:house.big?'건물 앞까지 걸어가요.':'장식 곁으로 걸어가요.'});
        select({...p,lv,name:lv===4?'서쪽 강변':lv===6?'동쪽 강변':'마을 산책',note:'표시한 곳에서 가까운 길을 찾아가요.'})
      });
      go.onclick=()=>{
        if(!finish||go.disabled||hero()!==me)return;
        const target=finish;
        closeSheet();
        if(me.drumming)me.drum(false);
        me.walkTo(target.x,target.y,()=>{
          me.hop();
          if(target.note&&stops.some(s=>s.name===target.name))toast(target.name+' · '+target.note,2800);
        })
      };
      const first=stops.findIndex(s=>S.level>=s.lv&&dist(s,base)>6);
      select(stops[Math.max(first,0)],Math.max(first,0));
    }
    return {open,paint};
  }
  globalThis.TownAtlas={create};
})();
