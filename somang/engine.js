/* 7×7 match-three. A resolution is an animation timeline of immutable boards.
   Tiles retain their ID through swaps, upgrades, gravity and shuffles. */
(() => {
  'use strict';
  const N = 7, SIZE = N * N;
  let nextId = 1;
  const x = i => i % N, y = i => Math.floor(i / N);
  const valid = i => Number.isInteger(i) && i >= 0 && i < SIZE;
  const adjacent = (i, j) => valid(i) && valid(j) && Math.abs(x(i)-x(j)) + Math.abs(y(i)-y(j)) === 1;
  const random = n => Math.floor(Math.random() * n);
  const palette = n => Number.isInteger(n) && n >= 3 && n <= 7 ? n : 5;
  const ordinary = c => ({id: nextId++, c, p: ''});
  // A crate has no colour: it matches nothing, stands still and is not swapped.
  const same = (a,b) => a.c === b.c && a.c >= 0 && a.p !== 'rainbow' && b.p !== 'rainbow';

  // Every power can be steered into a neighboring cell and goes off there,
  // without needing a match. All of them still have a color for cascades.
  const steer = p => Boolean(p) && p !== 'rainbow';
  const flies = p => p === 'butterfly' || p === 'prism';
  // Steering one power beside plain pieces still counts the lines it makes.
  const lone = (board,[a,b],combo) => combo && steer(board[a].p) !== steer(board[b].p) && !(board[a].p && board[b].p);
  const direct = (a,b) => a.p === 'rainbow' || b.p === 'rainbow' || steer(a.p) || steer(b.p) || Boolean(a.p && b.p);
  const squares = [], atCell = Array.from({length:SIZE},()=>[]);
  for(let i=0;i<SIZE-N;i++)if(x(i)<N-1){
    const box=[i,i+1,i+N,i+N+1];
    squares.push(box);
    for(const j of box)atCell[j].push(box);
  }
  function fullBox(board,[a,b,c,d]){
    return same(board[a],board[b]) && same(board[a],board[c]) && same(board[a],board[d]);
  }
  function scan(board) {
    const runs = [];
    for (const stride of [1,N]) {
      for (let k=0; k<N; k++) {
        const start = stride === 1 ? N*k : k;
        for (let a=0, b; a<N; a=b) {
          b = a+1;
          while (b<N && same(board[start+a*stride],board[start+b*stride])) b++;
          if (b-a >= 3) {
            const cells = [];
            for (let j=a; j<b; j++) cells.push(start+j*stride);
            runs.push({cells, power: stride === 1 ? 'row' : 'col'});
          }
        }
      }
    }
    for(const cells of squares)if(fullBox(board,cells))runs.push({cells,power:'butterfly'});
    return runs;
  }

  // Count only lines and squares that contain the newly placed tile.
  function value(board,i) {
    const tile = board[i];
    let total = 0, bonus = 0, axes = 0;
    for (const stride of [1,N]) {
      let count = 1, extra = 0;
      const pos = stride === 1 ? x(i) : y(i);
      for (const d of [-1,1]) {
        for (let q=pos+d, j=i+d*stride; q>=0 && q<N && same(tile,board[j]); q+=d, j+=d*stride) {
          count++;
          if (board[j].p) extra += 5;
        }
      }
      if (count >= 3) {
        axes++;
        total += count + extra;
        bonus = Math.max(bonus, count >= 5 ? 9 : count === 4 ? 3 : 0);
      }
    }
    for(const box of atCell[i])if(fullBox(board,box)){
      total += 4;
      bonus = Math.max(bonus,4);
      break;
    }
    return total ? total + (tile.p ? 5 : 0) + Math.max(bonus,axes === 2 ? 5 : 0) : 0;
  }

  function moves(board) {
    const work = board.slice(), result = [];
    function test(a,b) {
      const u = work[a], v = work[b];
      if (u.box || v.box) return;
      let score;
      if (direct(u,v)) {
        score = u.p === 'rainbow' && v.p === 'rainbow' ? SIZE
          : u.p === 'rainbow' || v.p === 'rainbow' ? 1 + board.filter(t => same(t,u.p === 'rainbow' ? v : u)).length + (u.p && v.p ? 5 : 0)
          : !u.p || !v.p ? ((u.p||v.p)==='prism'?10:7)
          : u.p === 'bomb' || v.p === 'bomb' || flies(u.p) || flies(v.p) ? 26 : 13;
      } else {
        if (u.c === v.c) return;
        work[a]=v; work[b]=u;
        score = value(work,a) + value(work,b);
        work[a]=u; work[b]=v;
      }
      if (score) result.push({a,b,score});
    }
    for (let i=0; i<SIZE; i++) {
      if (x(i)<N-1) test(i,i+1);
      if (i+N<SIZE) test(i,i+N);
    }
    return result.sort((a,b) => b.score - a.score);
  }

  // Pick a color excluding those that would complete a run to the left or above.
  function layout(n) {
    const cs = [];
    for (let i=0; i<SIZE; i++) {
      // Completing a square forbids the same color as the left neighbor.
      const box = x(i)>0 && y(i)>0 && cs[i-1]===cs[i-N] && cs[i-1]===cs[i-N-1];
      const blockedA = box || x(i)>=2 && cs[i-2] === cs[i-1] ? cs[i-1] : -1;
      const blockedB = y(i)>=2 && cs[i-2*N] === cs[i-N] ? cs[i-N] : -1;
      let c = random(n - (blockedA>=0) - (blockedB>=0 && blockedB!==blockedA));
      if (Math.min(blockedA,blockedB)>=0 && c>=Math.min(blockedA,blockedB)) c++;
      if (Math.max(blockedA,blockedB)>=0 && c>=Math.max(blockedA,blockedB) && blockedA!==blockedB) c++;
      cs.push(c);
    }
    return cs;
  }
  function pattern(n) {
    // Deterministic fallback for a degenerate random generator.
    return Array.from({length:SIZE}, (_,i) => (Math.floor(x(i)/2) + y(i)) % n);
  }
  function create(colors=5) {
    const n = palette(colors);
    for (let k=0; k<120; k++) {
      const board = layout(n).map(ordinary);
      const counts = Array(n).fill(0);
      board.forEach(t => counts[t.c]++);
      if (Math.min(...counts)>=Math.floor(20/n) && moves(board).length>=5) return board;
    }
    return pattern(n).map(ordinary);
  }

  // Retain the material and ID under each starter power. Every starting
  // combination can be activated immediately or saved for a later cascade.
  const PAIRS=[[16,17],[25,32],[23,30],[31,32],[17,24],[23,24]];
  function prime(board,id=0,crates) {
    const pair=PAIRS[id%6];
    const out=board.slice();
    out[pair[0]]={...out[pair[0]],p:'row'};
    out[pair[1]]={...out[pair[1]],p:id%3===0?'bomb':'col'};
    for(const [i,n] of crates||[])if(!out[i].p)out[i]={id:out[i].id,c:-1,p:'',box:n};
    return out;
  }

  function shuffle(board,n) {
    const result = board.slice(), open = board.flatMap((t,i)=>t.box?[]:[i]);
    for (let attempt=0; attempt<400; attempt++) {
      for (let k=open.length-1; k>0; k--) {
        const i = open[k], j = open[random(k+1)];
        [result[i],result[j]] = [result[j],result[i]];
      }
      if (result.some((v,i)=>v!==board[i]) && !scan(result).length && moves(result).length) return result;
    }
    // An extremely skewed color distribution may have no playable permutation.
    // Keep all IDs and earned powers even then.
    const cs = pattern(n);
    const last = result.map((t,i) => t.box ? t : ({...t,c: cs[i]}));
    // Crates that wall in the very last move give way.
    return moves(last).length ? last : last.map((t,i) => t.box ? {id:t.id,p:'',c: cs[i]} : t);
  }

  // Merge intersecting runs, so a T or L earns a single bomb. Long lines take priority.
  function plan(runs,board,preferred,prismBonus) {
    const pending = runs.slice(), upgrades = new Map();
    while (pending.length) {
      const group = [pending.pop()], cells = new Set(group[0].cells), crossings = new Set();
      for (let i=0; i<group.length; i++) {
        for (let k=pending.length-1; k>=0; k--) {
          const run = pending[k];
          if (!run.cells.some(cell => cells.has(cell))) continue;
          pending.splice(k,1);
          group.push(run);
          for (const cell of run.cells) {
            if (cells.has(cell)) crossings.add(cell);
            cells.add(cell);
          }
        }
      }
      const lines = group.filter(run=>run.power!=='butterfly');
      const longest = lines.length ? lines.reduce((a,b)=>a.cells.length>b.cells.length ? a : b) : group[0];
      const power = longest.cells.length >= 5 ? 'rainbow'
        : lines.length>1 ? 'bomb' : longest.cells.length===4 ? longest.power
        : group.length>lines.length ? 'butterfly'
        : prismBonus && longest.cells.every(j=>!board[j].p) ? 'prism' : '';
      if (!power) continue;
      const line = longest.cells;
      const choices = power === 'bomb' ? [...crossings,...preferred] : [...preferred];
      choices.push(line[Math.floor(line.length/2)], ...cells);
      const i = choices.find(j => cells.has(j) && !board[j].p);
      if (i !== undefined) {
        upgrades.set(i,power);
        if(power==='prism')prismBonus=false;
      }
    }
    return upgrades;
  }

  function beatCells(index){
    if(!valid(index))return [];
    return [index,index-N,index-1,index+1,index+N].filter(i=>i===index||adjacent(index,i));
  }
  // The shape adds to all three ordinary hits. Use one consistent order
  // for triggering chained powers regardless of how the shape was traced.
  function scoreBeat(marks){
    if(!Array.isArray(marks)||marks.length!==3||new Set(marks).size!==3||![...marks].every(valid))return null;
    const points=marks.slice().sort((a,b)=>a-b);
    const covered=new Set(points.flatMap(beatCells));
    const cols=new Set(points.map(x)), rows=new Set(points.map(y));
    const mid=points[1];
    let kind='free',title='세 박자',focus=marks[1],reach=[];
    if(rows.size===1||cols.size===1){
      kind='line';title='번개길';focus=mid;
      for(let k=0;k<N;k++)reach.push(rows.size===1?y(mid)*N+k:k*N+x(mid));
    }else if(points.every(i=>x(i)-y(i)===x(mid)-y(mid))||points.every(i=>x(i)+y(i)===x(mid)+y(mid))){
      kind='cross';title='별똥별';focus=mid;
      for(let i=0;i<SIZE;i++)if(Math.abs(x(i)-x(mid))===Math.abs(y(i)-y(mid)))reach.push(i);
    }else if(rows.size===2&&cols.size===2){
      kind='wing';title='나비날개';
      for(const r of rows)for(const c of cols)if(!points.includes(r*N+c))focus=r*N+c;
      reach=beatCells(focus);
    }
    const extra=reach.filter(i=>!covered.has(i));
    return {kind,cells:[...covered,...extra],extra,focus,title};
  }
  // One stroke of the drum in a fever: a cell and its four neighbours.
  function beat(board,i,colors=5,rockets,targets){
    return valid(i)?settle(board,palette(colors),[],false,{kind:'drum',cells:beatCells(i)},rockets,targets):null;
  }
  // All three beats land before gravity, preserving targets and firing each power once.
  function drum(board,marks,colors=5,rockets,targets){
    const beat=scoreBeat(marks);
    return beat&&settle(board,palette(colors),[],false,{kind:'drum',cells:beat.cells},rockets,targets);
  }

  function impact(before, runs, preferred, combo, tool, n, rockets, targets, earlier=[], prismBonus=false) {
    const launched=[], pending=[], seekers=[];
    const hit = new Set(), fired = [], struck = new Set();
    const upgrades = plan(runs,before,preferred,prismBonus);
    const mark = i => {
      if(before[i].box){struck.add(i);return}
      if(upgrades.has(i)||hit.has(i))return;
      hit.add(i);
      pending.push(i);
    };
    function area(i,rx,ry) {
      for (let r=Math.max(0,y(i)-ry); r<=Math.min(N-1,y(i)+ry); r++)
        for (let c=Math.max(0,x(i)-rx); c<=Math.min(N-1,x(i)+rx); c++) mark(r*N+c);
    }
    const cross = (i,r=0) => { area(i,N,r); area(i,r,N); };
    function diagonal(i,width=0){
      for(let j=0;j<SIZE;j++)if(Math.abs(Math.abs(x(i)-x(j))-Math.abs(y(i)-y(j)))<=width)mark(j);
    }
    function strike(i,p){
      if(p==='row')area(i,N,0);
      if(p==='col')area(i,0,N);
      if(p==='bomb')area(i,1,1);
      if(p==='prism')diagonal(i);
    }
    const specialName=p=>({bomb:'폭죽',butterfly:'나비',prism:'프리즘'})[p]||'번개';
    let rainbowTarget,duet=null,payload,order;
    const transform=new Map();
    // A match beside a crate knocks on it, once in each wave.
    runs.forEach(run=>run.cells.forEach(i=>{mark(i);for(const j of beatCells(i))if(before[j].box)struck.add(j)}));
    if (tool) {
      if (tool.kind === 'hammer') mark(tool.i);
      else if(tool.kind==='magnet')before.forEach((tile,j)=>{if(same(before[tool.i],tile))mark(j)});
      else if(tool.kind==='drum')tool.cells.forEach(mark);
      else if(tool.kind==='bomb')area(tool.i,1,1);
      else cross(tool.i);
    }
    if (combo) {
      const [b,a] = preferred, u = before[b], v = before[a];
      // The ordinary swap partner of a steered power is only removed if
      // its new position actually lies inside a strike.
      if(v.p || !steer(u.p))mark(a);
      if(u.p || !steer(v.p))mark(b);
      if(u.p&&v.p)duet={a,b,rainbow:u.p==='rainbow'||v.p==='rainbow',marks:[],transforms:[],title:'십자 합주!'};

      if (u.p === 'rainbow' && v.p === 'rainbow') {
        area(b,N,N);
        rainbowTarget = -1;
        duet.title='온 마을 무지개!';
        duet.marks=[...hit];
      } else if (u.p === 'rainbow' || v.p === 'rainbow') {
        const partner=u.p==='rainbow'?v:u;
        rainbowTarget=partner.c;
        // A paired power is copied to plain tiles of the selected color.
        // Existing powers keep their own identity. All fire in one wave.
        if(duet){
          duet.title='무지개 '+specialName(partner.p)+'!';
          before.forEach((t,i)=>{
            if(t.c!==partner.c||t.p==='rainbow')return;
            duet.marks.push(i);
            if(t.p)return;
            transform.set(i,partner.p);
            duet.transforms.push({i,p:partner.p});
          });
        }
      } else if (duet && (u.p==='butterfly'||v.p==='butterfly')) {
        payload=u.p==='butterfly'?v.p:u.p;
        duet.title=payload==='butterfly'?'나비 떼의 소풍!':'나비 '+specialName(payload)+'!';
      } else if (duet && (u.p==='prism'||v.p==='prism')) {
        const partner=u.p==='prism'?v.p:u.p;
        const center=u.p==='prism'?b:a;
        if(partner==='prism'){
          duet.title='쌍둥이 별빛!';cross(a);cross(b);
        }else if(partner==='bomb'){
          duet.title='별빛 대폭발!';diagonal(center,1);
        }else{
          duet.title='팔방 별빛!';cross(center);
        }
      } else if (u.p === 'bomb' && v.p === 'bomb') {
        duet.title='쌍둥이 폭죽!';area(b,2,2);
      } else if (duet) {
        const wide=u.p==='bomb'||v.p==='bomb';
        if(wide)duet.title='왕번개 합주!';
        cross(b,wide?1:0);
      }
    }

    // Finish all guaranteed strikes before choosing each landing. This
    // prevents wasting both butterflies on cells removed by the first one.
    function seek(wing){
      if(!order)order=(typeof targets==='function'?targets(before,earlier,rockets):targets)||[];
      const free=j=>valid(j)&&!hit.has(j)&&!upgrades.has(j)&&!struck.has(j);
      let j=order.find(free);
      if(j===undefined){
        let best=-1;
        for(let k=0;k<SIZE;k++)if(free(k)){
          const score=(before[k].p?32:0)+(rockets?.has(k)?16:0)+Math.abs(x(k)-x(wing.i))+Math.abs(y(k)-y(wing.i));
          if(score>best){best=score;j=k}
        }
      }
      if(j===undefined)return false;
      wing.targets.push(j);
      mark(j);
      if(!payload||!preferred.includes(wing.i))return wing.targets.length<2;
      duet.marks.push(j);
      if(payload==='butterfly')return wing.targets.length<3;
      // The flown power is copied onto a plain destination. A pre-existing
      // power at that cell keeps its identity and also receives the strike.
      if(before[j].p||before[j].box)strike(j,payload);
      else{
        transform.set(j,payload);
        duet.transforms.push({i:j,p:payload});
      }
      return wing.targets.length<2;
    }
    let next=0,flight=0;
    while(next<pending.length || flight<seekers.length){
      if(next===pending.length){
        if(!seek(seekers[flight]))flight++;
        continue;
      }
      const i=pending[next++];
      // A firework is fixed to its cell. Only a removed piece lights it.
      // Extend this wave before gravity, including neighbouring fireworks.
      if(rockets?.has(i)){
        launched.push(i);
        beatCells(i).forEach(mark);
      }
      const p = transform.get(i)||before[i].p;
      if (!p) continue;
      const activation={i,p};
      fired.push(activation);
      strike(i,p);
      if (p==='butterfly'){
        beatCells(i).forEach(mark);
        activation.targets=[];
        seekers.push(activation);
      }
      if (p === 'rainbow') {
        let target = rainbowTarget;
        if (target === undefined) {
          const counts = Array(n).fill(0);
          before.forEach((t,j) => { if (!hit.has(j) && t.p !== 'rainbow') counts[t.c]++; });
          target = counts.indexOf(Math.max(...counts));
        }
        activation.c = target;
        before.forEach((t,j) => { if (t.p !== 'rainbow' && t.c === target) mark(j); });
      }
    }
    return {hit,fired,upgrades,duet,launched,boxes:[...struck]};
  }
  function wave(before,runs,preferred,combo,tool,n,rockets,targets,earlier,prismBonus){
    const {hit,fired,upgrades,duet,launched,boxes}=impact(before,runs,preferred,combo,tool,n,rockets,targets,earlier,prismBonus);
    const stays = i => before[i].box && !(before[i].box===1 && boxes.includes(i));
    const after = Array(SIZE);
    for (let c=0; c<N; c++) {
      // Pieces fall behind a crate that still stands.
      let to = SIZE-N+c;
      const skip = () => { while (to>=0 && stays(to)) to -= N; };
      for (let i=to; i>=0; i-=N)
        if (stays(i)) after[i] = boxes.includes(i) ? {...before[i],box:before[i].box-1} : before[i];
      skip();
      for (let i=SIZE-N+c; i>=0; i-=N) {
        if (hit.has(i) || before[i].box) continue;
        after[to] = upgrades.has(i) ? {...before[i],p:upgrades.get(i)} : before[i];
        to -= N; skip();
      }
      for (; to>=0; to-=N, skip()) after[to] = ordinary(random(n));
    }
    return {before,removed:[...hit],made:[...upgrades.keys()],fired,after,rockets:launched,...(boxes.length?{boxes}:{}),...(duet?{duet}:{})};
  }

  function settle(swapped,n,preferred=[],combo=false,tool=null,rockets,targets,closing=false) {
    // Simulation and previews must not mutate the live goal counters.
    const remaining=rockets?.size?new Set(rockets):null;
    // A saved game can be resumed after the module's ID counter has reset.
    for (const t of swapped) nextId = Math.max(nextId,t.id + 1);
    const steps = [], swap = !tool&&!closing;
    let board = swapped, runs = tool || closing || combo && !lone(board,preferred,combo) ? [] : scan(board);
    // In a finale, let gravity and ordinary cascades finish before lighting
    // the next surviving power. Include powers earned during the finale.
    const limit=closing?12:40;
    while (steps.length<limit) {
      if(closing&&steps.length===limit-1){
        // Even a board packed with powers, or an endless matching refill,
        // gets one last volley. No upgrade can survive into the tally.
        const cells=board.flatMap((t,i)=>t.p?[i]:[]);
        for(const run of runs)cells.push(...run.cells);
        runs=[];
        if(cells.length)tool={kind:'drum',cells};
      }else if(closing&&!runs.length){
        const i=board.findIndex(t=>t.p);
        if(i>=0)tool={kind:'hammer',i};
      }
      if(!runs.length&&!combo&&!tool)break;
      const step = wave(board,runs,preferred,combo,tool,n,remaining,targets,steps,swap&&steps.length===2);
      for(const i of step.rockets)remaining.delete(i);
      steps.push(step);
      board = step.after;
      runs = scan(board);
      preferred = [];
      combo = false;
      tool = null;
    }
    const shuffled = Boolean(steps.length && (runs.length || !moves(board).length));
    if (shuffled) board = shuffle(board,n);
    return {swapped,steps,board,shuffled};
  }

  function finale(board,colors=5,rockets,targets){
    return settle(board,palette(colors),[],false,null,rockets,targets,true);
  }

  function exchange(board,a,b){
    if(!adjacent(a,b)||board[a].box||board[b].box)return null;
    const swapped=board.slice();
    swapped[a]=board[b];swapped[b]=board[a];
    const combo=direct(board[a],board[b]);
    if(!combo&&(board[a].c===board[b].c||!(value(swapped,a)||value(swapped,b))))return null;
    return {swapped,combo};
  }
  function resolve(board,a,b,colors=5,rockets,targets){
    const x=exchange(board,a,b);
    return x&&settle(x.swapped,palette(colors),[b,a],x.combo,null,rockets,targets);
  }
  // Preview does not touch the random stream, tile IDs or saved board. It only
  // reasons about the visible first wave, never tomorrow's hidden refills.
  function preview(board,a,b,colors=5,rockets,targets){
    const x=exchange(board,a,b);
    if(!x)return null;
    const {swapped,combo}=x;
    const {hit,fired,upgrades,duet,launched,boxes}=impact(swapped,combo&&!lone(swapped,[a,b],combo)?[]:scan(swapped),[b,a],combo,null,palette(colors),rockets,targets);
    return {swapped,hit,upgrades,duet,fired,rockets:launched,boxes};
  }
  function previewBeat(board,marks,colors=5,rockets,targets){
    const beat=scoreBeat(marks);
    if(!beat)return null;
    const tool={kind:'drum',cells:beat.cells};
    const {hit,fired,upgrades,duet,launched}=impact(board,[],[],false,tool,palette(colors),rockets,targets);
    return {swapped:board,hit,upgrades,duet,fired,rockets:launched};
  }
  function recommend(r,options=moves(r.board),from=-1){
    let highest=-1,result=null;
    for(const move of options){
      if(from!==-1&&move.a!==from&&move.b!==from)continue;
      const {a,b}=move;
      const {swapped,hit,upgrades,duet,fired,rockets,boxes}=preview(r.board,a,b,r.colors,r.rockets,r.targets);
      let score=.26*hit.size+(duet?4:0)+Math.min(move.score,12)*.12;
      score+=boxes.length*6+rockets.length*5+Math.min(fired.length,r.boom||0)*6;
      if(r.sky){
        for(const i of [...hit,...upgrades.keys()]){
          if(r.sky.clouds.has(i))score+=6;
          if(r.sky.whale===i)score+=fired.length?19:12;
        }
      }
      const counts=Array(r.colors).fill(0);
      for(const j of hit){
        counts[swapped[j].c]++;
        if(r.ice.includes(j)||r.wood.includes(j))score+=5;
        if(r.drops.includes(swapped[j].id))score+=6;
        if(r.extra)score+=r.extra(j,swapped[j],fired.length);
      }
      for(const [color,left] of r.goals)score+=Math.min(left,counts[color])*1.65;
      for(const power of upgrades.values())score+=power==='rainbow'?9:power==='bomb'?6:4;
      for(const id of r.drops){
        const index=swapped.findIndex(t=>t.id===id);
        if(index<0||hit.has(index))continue;
        const old=r.board.findIndex(t=>t.id===id);
        let down=index;
        for(let i=index+N;i<SIZE;i+=N)if(hit.has(i))down+=N;
        score+=y(down)===N-1?6:(y(down)-y(old))*.8;
      }
      if(score>highest){highest=score;result=move}
    }
    return result;
  }
  function use(board,index,kind,colors=5,rockets,targets) {
    const n = palette(colors);
    if (kind === 'shuffle') return {swapped:board,steps:[],board:shuffle(board,n),shuffled:true};
    if (!valid(index) || !['hammer','cross','magnet','bomb'].includes(kind)) return null;
    if (kind==='magnet' && (board[index].p==='rainbow' || board[index].box)) return null;
    return settle(board,n,[],false,{i:index,kind},rockets,targets);
  }
  // A brush recolours the row of three and the column of three through one
  // cell to that cell's colour, so the paint itself makes a match. Specials
  // keep their power and go off with it; a rainbow has no colour to change.
  function brushCells(i){
    const c=Math.min(N-3,Math.max(0,x(i)-1)),r=Math.min(N-3,Math.max(0,y(i)-1));
    return [...new Set([0,1,2].flatMap(k=>[y(i)*N+c+k,(r+k)*N+x(i)]))]
  }
  function brush(board,i,colors=5,rockets,targets){
    if(!valid(i)||board[i].p==='rainbow'||board[i].box)return null;
    const cells=brushCells(i),c=board[i].c;
    const painted=board.map((t,j)=>cells.includes(j)&&t.p!=='rainbow'&&!t.box?{...t,c}:t);
    if(!scan(painted).length)return null;
    return settle(painted,palette(colors),[i],false,null,rockets,targets)
  }

  globalThis.Puzzle = Object.freeze({create,prime,PAIRS,moves,resolve,use,brush,brushCells,beat,drum,finale,beatCells,scoreBeat,previewBeat,preview,recommend});
})();
