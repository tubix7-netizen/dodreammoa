// 마을 가꾸기. Only a confirmed swap changes the village. Keep the building
// objects (and thus production clocks and shop inventory) intact.
(() => {
  'use strict';
  const partner = {
    bakery:'orchard', juice:'well', florist:'flowers',
    post:'harbour', carousel:'pavilion', observatory:'starhouse'
  };
  const banks = ['서쪽 들판', '마을 중심', '동쪽 들판'];
  const bank = ({x,y}) => globalThis.TownPlan?.area?.(x,y) ?? (x < 26 ? 0 : x > 74 ? 2 : 1);
  const reach = 29;
  const isShop = p => p && Object.hasOwn(partner, p.b);
  function create({S,PLACES,isDecor,img,save,sheet,render,closeSheet,pop,toast}) {
    const {BUILD,FOLK} = HavenData;
    const name = p => !p ? '빈터' : p.home != null ? FOLK[p.home].name + '네 집' : BUILD[p.b].name;
    function picture(p) {
      if(p.home != null) return FOLK[p.home].home;
      const b = BUILD[p.b];
      return S.heaven && b.heaven ? b.heaven : b.art[Math.min(p.lv || 1,b.art.length) - 1];
    }
    // Map width is twice its height. Rivers divide the three neighbourhoods.
    // Addresses move when the atlas changes page. A bonus always uses the
    // landscape currently in view, including a preview of a proposed swap.
    function nearby(i) {
      const a=PLACES[i], side=bank(a);
      return PLACES.flatMap((b,j) => i!==j && side===bank(b) &&
        Math.hypot(2*(a.x-b.x),a.y-b.y)<=reach ? [j] : []);
    }
    function clipRange(at) {
      const side=bank(at),left=[],right=[];
      const percent=x => Math.max(0,Math.min(100,50+(x-at.x)*100/reach)).toFixed(2)+'%';
      for(let j=0;j<=50;j++){
        const y=Math.max(0, Math.min(100,at.y+(j/25-1)*reach));
        const {w,e}=TownPlan.bank(y),lo=[0,w[1],e[1]][side],hi=[w[0],e[0],100][side];
        left.push(percent(lo)+' '+j*2+'%');
        right.push(percent(hi)+' '+j*2+'%');
      }
      return 'polygon('+left.concat(right.reverse()).join(',')+')';
    }
    function ties(i, places) {
      if(!isShop(places[i])) return [];
      const id = places[i].b, owner = BUILD[id].by;
      const near = nearby(i).map(j => places[j]).filter(Boolean);
      return [
        {label:name({home:owner}), hit:near.some(p => p.home === owner)},
        {label:BUILD[partner[id]].name, hit:near.some(p => p.b === partner[id])},
        {label:'장식', hit:near.some(p => p.b && isDecor(p.b))}
      ];
    }
    function bonus(i, places = S.places) {
      return ties(i, places).filter(t => t.hit).length * 10;
    }
    function describe(i) {
      if(!isShop(S.places[i])) return '';
      return '판매 +' + bonus(i) + '% · ' + ties(i,S.places).map(t => t.label).join(', ') + '이 가까우면 각각 +10%';
    }
    function badges(i, places) {
      const list = ties(i, places);
      if(!list.length) return '';
      return '<span class="gdTies">' + list.map(t =>
        '<span class="' + (t.hit ? 'lit' : '') + '">' + (t.hit ? '✓ ' : '') + t.label + '</span>').join('') + '</span>';
    }
    function button(i) {
      const p = S.places[i];
      if(!p) return '';
      const extra = isShop(p) ? ' · 판매 +' + bonus(i) + '%' : '';
      return '<button class="gdMove" data-act="garden" data-i="' + i + '">' +
        img('deco0') + '<span><b>자리 옮기기' + extra + '</b>' + badges(i,S.places) + '</span><i>›</i></button>';
    }
    function hint(p) {
      if(isShop(p)) return '동그라미 안에 아래 세 가지를 모으면 판매 보너스가 하나당 10%씩 올라요.';
      if(p.b && isDecor(p.b)) return '가게 곁을 꾸미면 판매 보너스가 10% 올라요. 가게마다 한 번씩 적용돼요.';
      const id = Object.keys(partner).find(id => p.home != null ? BUILD[id].by === p.home : partner[id] === p.b);
      return id ? BUILD[id].name + ' 가까이에 두면 그 가게에 판매 보너스 10%가 붙어요.' :
        '자리를 바꿔도 지금까지 모은 재료와 생기는 그대로예요.';
    }
    function open(i) {
      const source = S.places[i], lot = PLACES[i], places = S.places, page = TownPlan.page;
      if(!source || lot.lv > S.level) return;
      const allowed = j => PLACES[j]?.big === lot.big && PLACES[j].lv <= S.level && j !== i;
      if(!PLACES.some((_,j) => allowed(j))) return;
      const preview = j => {
        const next = S.places.slice();
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      };
      const shops = S.places.flatMap((p,k) => isShop(p) ? [k] : []);
      const before = new Map(shops.map(k => [S.places[k], bonus(k)]));
      function report(j, places) {
        const lines = [];
        for(const [shop,old] of before) {
          const k = places.indexOf(shop), value = bonus(k, places);
          if(value === old && shop !== source && k !== i) continue;
          const cls = value > old ? 'up' : value < old ? 'down' : '';
          lines.push('<span class="' + cls + '">' + name(shop) + ' <b>+' + old + '% → +' + value + '%</b></span>');
        }
        return '<div class="gdChanges">' + lines.join('') + '</div>' + badges(j,places);
      }
      function marker(pl,j) {
        const p = S.places[j], style = 'left:' + pl.x + '%;top:' + pl.y + '%';
        if(!allowed(j) && j !== i) {
          return p ? '<span class="gdScenery" style="' + style + '">' + img(picture(p)) + '</span>' : '';
        }
        const title = banks[bank(pl)] + ' ' + name(p) + (j === i ? ' · 현재 자리' : '');
        const cls = j === i ? 'here' : !p ? 'free' : '';
        return '<button class="gdSpot ' + cls + '" data-garden="spot" data-j="' + j +
          '" style="' + style + '" aria-label="' + title + '" aria-pressed="false">' +
          (p ? img(picture(p)) : '+') + '</button>';
      }
      const tabs = banks.map((title,b) => {
        const level = [4,1,6][b];
        return '<button data-garden="bank" data-j="' + b + '"' + (S.level < level ? ' disabled' : '') + '>' +
          title + (S.level < level ? ' · ' + level + '단계' : '') + '</button>';
      }).join('');
      sheet('<div class="gdBook"><h2 id="sheetTitle">' + name(source) + ' 옮기기</h2>' +
        '<p class="sub">빈터로 옮기거나 같은 크기의 자리를 맞바꿔요.</p>' +
        '<div class="gdTabs">' + tabs + '</div>' +
        '<div class="gdStrip"><div class="gdMap"><canvas width="1200" height="600" aria-hidden="true"></canvas><i class="gdRange" hidden></i>' +
        PLACES.map(marker).join('') + '</div></div>' +
        '<div class="gdKey"><span>지금 자리</span><span>옮길 자리</span><span>빈터</span></div>' +
        '<div class="gdSummary" aria-live="polite"></div>' +
        '<button class="big green" data-garden="apply" disabled>지도에서 자리를 고르세요</button></div>');
      const root = document.querySelector('#sheet .gdBook');
      TownTerrain.preview(root.querySelector('.gdMap canvas'));
      const strip = root.querySelector('.gdStrip'), range = root.querySelector('.gdRange');
      const apply = root.querySelector('[data-garden=apply]'), summary = root.querySelector('.gdSummary');
      const bankButtons = [...root.querySelectorAll('[data-garden=bank]')];
      const spots = [...root.querySelectorAll('[data-garden=spot]')];
      let target = i;
      function choose(j) {
        target = j;
        const same = j === i, other = S.places[j], at = PLACES[j];
        for(const btn of spots) btn.setAttribute('aria-pressed', +btn.dataset.j === j ? 'true' : 'false');
        if(isShop(source)) {
          // Clip the radius at the river so it cannot imply a cross-bank bonus.
          range.hidden = false;
          range.style.cssText = 'left:' + at.x + '%;top:' + at.y + '%;width:' + reach + '%;height:' + reach*2 +
            '%;clip-path:' + clipRange(at);
        }
        if(same) {
          summary.innerHTML = '<p>' + hint(source) + '</p>' + badges(i,S.places);
        } else {
          const to = other ? img(picture(other)) + name(other) : banks[bank(at)] + ' 빈터';
          summary.innerHTML = '<div class="gdPair">' + img(picture(source)) + name(source) +
            '<b>' + (other ? '↔' : '→') + '</b>' + to + '</div>' + report(j,preview(j));
        }
        apply.disabled = same;
        apply.textContent = same ? '지도에서 자리를 고르세요' : other ? '서로 자리 바꾸기' : '이곳으로 옮기기';
      }
      const centers = banks.map((_,b) => {
        const xs=PLACES.filter(p=>bank(p)===b).map(p=>p.x);
        return (Math.min(...xs)+Math.max(...xs))/2;
      });
      function showBank() {
        const mid=(strip.scrollLeft+strip.clientWidth/2)*100/Math.max(1,strip.scrollWidth);
        const current=centers.reduce((best,x,k)=>Math.abs(x-mid)<Math.abs(centers[best]-mid)?k:best,0);
        bankButtons.forEach((b,k) => b.setAttribute('aria-pressed', current === k ? 'true' : 'false'));
      }
      function go(b) {
        strip.scrollLeft = strip.scrollWidth*centers[b]/100 - strip.clientWidth/2;
        showBank();
      }
      choose(i);
      go(bank(lot));
      strip.addEventListener('scroll',showBank,{passive:true});
      root.addEventListener('click', e => {
        const el = e.target.closest('[data-garden]');
        if(!el || el.disabled || !root.isConnected || places !== S.places || page !== TownPlan.page) return;
        const j = +el.dataset.j;
        switch(el.dataset.garden) {
          case 'bank': go(j); break;
          case 'spot': if(j === i || allowed(j)) choose(j); break;
          case 'apply': {
            if(!allowed(target) || S.places[i] !== source) return;
            const other = S.places[target];
            S.places[target] = source;
            S.places[i] = other;
            for(const k of [i,target]) {
              const home = S.places[k]?.home;
              if(home != null) S.folk[home].at = k;
            }
            save(); closeSheet(); render(); pop(target);
            toast(other ? '두 곳의 자리를 바꿨어요!' : name(source) + ' 이사 완료!');
            break;
          }
        }
      });
    }
    return {button,open,bonus,describe};
  }
  globalThis.HavenGarden = Object.freeze({create});
})();
