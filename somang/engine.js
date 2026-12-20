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
  const same = (a,b) => a.c === b.c && a.p !== 'rainbow' && b.p !== 'rainbow';

  // Ignore a rainbow's original color when matching. A swap with one always works.
  const direct = (a,b) => a.p === 'rainbow' || b.p === 'rainbow' || Boolean(a.p && b.p);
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
    return runs;
  }

  // Count only lines that contain the newly placed tile. This keeps hinting cheap.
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
    return total ? total + (tile.p ? 5 : 0) + Math.max(bonus,axes === 2 ? 5 : 0) : 0;
  }

  function moves(board) {
    const work = board.slice(), result = [];
    function test(a,b) {
      const u = work[a], v = work[b];
      let score;
      if (direct(u,v)) {
        score = u.p === 'rainbow' && v.p === 'rainbow' ? SIZE
          : u.p === 'rainbow' || v.p === 'rainbow' ? 1 + board.filter(t => same(t,u.p === 'rainbow' ? v : u)).length + (u.p && v.p ? 5 : 0)
          : u.p === 'bomb' || v.p === 'bomb' ? 26 : 13;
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
      const blockedA = x(i)>=2 && cs[i-2] === cs[i-1] ? cs[i-1] : -1;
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
  function prime(board,id=0) {
    const pair=[[16,17],[25,32],[23,30],[31,32],[17,24],[23,24]][id%6];
    const out=board.slice();
    out[pair[0]]={...out[pair[0]],p:'row'};
    out[pair[1]]={...out[pair[1]],p:id%3===0?'bomb':'col'};
    return out;
  }

  function shuffle(board,n) {
    const result = board.slice();
    for (let attempt=0; attempt<400; attempt++) {
      for (let i=SIZE-1; i>0; i--) {
        const j = random(i+1);
        [result[i],result[j]] = [result[j],result[i]];
      }
      if (result.some((v,i)=>v!==board[i]) && !scan(result).length && moves(result).length) return result;
    }
    // An extremely skewed color distribution may have no playable permutation.
    // Keep all IDs and earned powers even then.
    const cs = pattern(n);
    return result.map((t,i) => ({...t,c: cs[i]}));
  }

  // Merge intersecting runs, so a T or L earns a single bomb. Long lines take priority.
  function plan(runs,board,preferred) {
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
      const longest = group.reduce((a,b)=>a.cells.length>b.cells.length ? a : b);
      const power = longest.cells.length >= 5 ? 'rainbow'
        : group.length>1 ? 'bomb' : longest.cells.length === 4 ? longest.power : '';
      if (!power) continue;
      const line = longest.cells;
      const choices = power === 'bomb' ? [...crossings,...preferred] : [...preferred];
      choices.push(line[Math.floor(line.length/2)], ...cells);
      const i = choices.find(j => cells.has(j) && !board[j].p);
      if (i !== undefined) upgrades.set(i,power);
    }
    return upgrades;
  }

  function beatCells(index){
    if(!valid(index))return [];
    return [index,index-7,index-1,index+1,index+7].filter(i=>i===index||adjacent(index,i));
  }
  // All three beats land before gravity, preserving targets and firing each power once.
  function drum(board,marks,colors=5,rockets){
    if(!Array.isArray(marks)||marks.length!==3||new Set(marks).size!==3||![...marks].every(valid))return null;
    return settle(board,palette(colors),[],false,{kind:'drum',marks},rockets);
  }

  function impact(before, runs, preferred, combo, tool, n, rockets) {
    const launched=[];
    const hit = new Set(), fired = [];
    const upgrades = plan(runs,before,preferred);
    const mark = i => { if (!upgrades.has(i)) hit.add(i); };
    function area(i,rx,ry) {
      for (let r=Math.max(0,y(i)-ry); r<=Math.min(N-1,y(i)+ry); r++)
        for (let c=Math.max(0,x(i)-rx); c<=Math.min(N-1,x(i)+rx); c++) mark(r*N+c);
    }
    const cross = (i,r=0) => { area(i,N,r); area(i,r,N); };
    let rainbowTarget,duet=null;
    const transform=new Map();
    runs.forEach(run=>run.cells.forEach(mark));
    if (tool) {
      if (tool.kind === 'hammer') mark(tool.i);
      else if(tool.kind==='drum')tool.marks.forEach(i=>beatCells(i).forEach(mark));
      else cross(tool.i);
    }
    if (combo) {
      const [b,a] = preferred, u = before[b], v = before[a];
      mark(a); mark(b);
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
          duet.title=partner.p==='bomb'?'무지개 폭죽!':'무지개 번개!';
          before.forEach((t,i)=>{
            if(t.c!==partner.c||t.p==='rainbow')return;
            duet.marks.push(i);
            if(t.p)return;
            transform.set(i,partner.p);
            duet.transforms.push({i,p:partner.p});
          });
        }
      } else if (u.p === 'bomb' && v.p === 'bomb') {
        duet.title='쌍둥이 폭죽!';area(b,2,2);
      } else {
        const wide=u.p==='bomb'||v.p==='bomb';
        if(wide)duet.title='왕번개 합주!';
        cross(b,wide?1:0);
      }
    }

    // Iterating a Set also visits newly added tiles; each chain reaction fires once.
    for (const i of hit) {
      // A firework is fixed to its cell. Only a removed piece lights it.
      // Extend this wave before gravity, including neighbouring fireworks.
      if(rockets?.has(i)){
        launched.push(i);
        beatCells(i).forEach(mark);
      }
      const p = transform.get(i)||before[i].p;
      if (!p) continue;
      fired.push({i,p});
      if (p === 'row') area(i,N,0);
      if (p === 'col') area(i,0,N);
      if (p === 'bomb') area(i,1,1);
      if (p === 'rainbow') {
        let target = rainbowTarget;
        if (target === undefined) {
          const counts = Array(n).fill(0);
          before.forEach((t,j) => { if (!hit.has(j) && t.p !== 'rainbow') counts[t.c]++; });
          target = counts.indexOf(Math.max(...counts));
        }
        before.forEach((t,j) => { if (t.p !== 'rainbow' && t.c === target) mark(j); });
      }
    }
    return {hit,fired,upgrades,duet,launched};
  }
  function wave(before,runs,preferred,combo,tool,n,rockets){
    const {hit,fired,upgrades,duet,launched}=impact(before,runs,preferred,combo,tool,n,rockets);
    const after = Array(SIZE);
    for (let c=0; c<N; c++) {
      let to = SIZE-N+c;
      for (let i=to; i>=0; i-=N) {
        if (hit.has(i)) continue;
        after[to] = upgrades.has(i) ? {...before[i],p:upgrades.get(i)} : before[i];
        to -= N;
      }
      for (; to>=0; to-=N) after[to] = ordinary(random(n));
    }
    return {before,removed:[...hit],made:[...upgrades.keys()],fired,after,rockets:launched,...(duet?{duet}:{})};
  }

  function settle(swapped,n,preferred=[],combo=false,tool=null,rockets) {
    // Simulation and previews must not mutate the live goal counters.
    const remaining=rockets?.size?new Set(rockets):null;
    // A saved game can be resumed after the module's ID counter has reset.
    for (const t of swapped) nextId = Math.max(nextId,t.id + 1);
    const steps = [];
    let board = swapped, runs = combo || tool ? [] : scan(board);
    while ((runs.length || combo || tool) && steps.length<40) {
      const step = wave(board,runs,preferred,combo,tool,n,remaining);
      for(const i of step.rockets)remaining.delete(i);
      steps.push(step);
      board = step.after;
      runs = scan(board);
      preferred = [];
      combo = false;
      tool = null;
    }
    const shuffled = Boolean(runs.length || !moves(board).length);
    if (shuffled) board = shuffle(board,n);
    return {swapped,steps,board,shuffled};
  }

  function exchange(board,a,b){
    if(!adjacent(a,b))return null;
    const swapped=board.slice();
    swapped[a]=board[b];swapped[b]=board[a];
    const combo=direct(board[a],board[b]);
    if(!combo&&(board[a].c===board[b].c||!(value(swapped,a)||value(swapped,b))))return null;
    return {swapped,combo};
  }
  function resolve(board,a,b,colors=5,rockets){
    const x=exchange(board,a,b);
    return x&&settle(x.swapped,palette(colors),[b,a],x.combo,null,rockets);
  }
  // Preview does not touch the random stream, tile IDs or saved board. It only
  // reasons about the visible first wave, never tomorrow's hidden refills.
  function preview(board,a,b,colors=5,rockets){
    const x=exchange(board,a,b);
    if(!x)return null;
    const {swapped,combo}=x;
    const {hit,fired,upgrades,duet,launched}=impact(swapped,combo?[]:scan(swapped),[b,a],combo,null,palette(colors),rockets);
    return {swapped,hit,upgrades,duet,fired,rockets:launched};
  }
  function recommend(r,options=moves(r.board),from=-1){
    let highest=-1,result=null;
    for(const move of options){
      if(from!==-1&&move.a!==from&&move.b!==from)continue;
      const {a,b}=move;
      const {swapped,hit,upgrades,duet,fired,rockets}=preview(r.board,a,b,r.colors,r.rockets);
      let score=.26*hit.size+(duet?4:0)+Math.min(move.score,12)*.12;
      score+=rockets.length*5+Math.min(fired.length,r.boom||0)*6;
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
  function use(board,index,kind,colors=5,rockets) {
    const n = palette(colors);
    if (kind === 'shuffle') return {swapped:board,steps:[],board:shuffle(board,n),shuffled:true};
    if (!valid(index) || (kind !== 'hammer' && kind !== 'cross')) return null;
    return settle(board,n,[],false,{i:index,kind},rockets);
  }

  globalThis.Puzzle = Object.freeze({create,prime,moves,resolve,use,drum,beatCells,preview,recommend});
})();
