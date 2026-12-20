/* Four puzzles per village chapter. Colors belong to the current chapter,
   terrain is tied to board squares, and each letter travels with a tile ID. */
(() => {
  'use strict';
  const stages = [
    // Palette, moves, [hammer,cross,shuffle], supply quota, extra color goals,
    // ice cells, wood cells (two hits), letter starting cells. All cells are 0-based.

    // 1 · First matches, a second color, then ice
    [5,13,[1,1,1], 3, [[2,3]]],
    [5,15,[1,0,1], 6, [[1,6],[3,3]]],
    [5,14,[1,0,1], 9, [[4,7]], [16,24,32]],
    [5,14,[1,0,1],12, [[3,9]], [9,11,15,17,19,23,25,31]],

    // 2 · Letters along the upper slopes
    [5,14,[1,0,1],13, [[2,8]], [],[], [8,10,12]],
    [5,14,[1,0,1],14, [[1,12]], [],[], [2,4,8,10,12]],
    [5,13,[1,0,1],16, [], [10,16,18,22,26,30,32,38],[], [1,5,9,11]],
    [5,13,[1,0,1],19, [], [8,12,15,19,22,26,30,32,37,39],[], [1,3,5,9,11]],

    // 3 · Clear the wooden path from the center out
    [5,14,[1,1,0],14, [], [16,18,30,32],[23,24,25]],
    [5,15,[2,0,1],15, [], [10,17,22,26,31,38],[16,18,30,32]],
    [5,14,[1,0,1],16, [[1,13]], [],[], [1,3,5,8,10,12]],
    [5,14,[1,0,1],19, [], [9,11,15,19,29,33,37,39],[17,23,24,25,31]],

    // 4 · Introduce the sixth color
    [6,16,[1,0,1],10, [[5,9]]],
    [6,16,[1,0,1],11, [[4,9]], [16,18,30,32]],
    [6,16,[1,0,1],12, [[1,10]], [],[], [3,9,11,17]],
    [6,15,[1,0,1],14, [], [9,11,37,39],[17,24,31]],

    // 5 · Twin arches and a narrow bridge
    [5,15,[2,0,1],16, [[3,14]], [15,16,17,18,19,23,25]],
    [6,17,[1,0,1],12, [[5,10],[2,8]]],
    [5,15,[0,1,1],19, [], [8,12,15,19,29,33,36,40],[16,18,23,24,25,30,32]],
    [6,17,[1,0,1],14, [], [9,11,17,22,23,25,26,31,37,39],[], [0,3,6,15,19]],

    // 6 · Two parcels of land and a letter run
    [6,19,[1,0,1],12, [[5,10]], [],[], [0,6,9,11,15,19]],
    [5,16,[0,1,1],18, [], [8,12,22,26,36,40],[15,16,18,19,29,30,32,33]],
    [6,18,[1,0,2],14, [[2,11]], [],[], [1,2,4,5,9,11,17]],
    [6,17,[1,0,1],16, [[4,10]], [8,12,16,18,24,30,32,36,40]],

    // 7 · Reach the edges with lines and crosses
    [5,17,[2,1,1],21, [[1,12]], [0,6,42,48]],
    [6,18,[0,1,1],14, [], [3,10,21,27,38,45],[17,23,25,31]],
    [5,16,[0,1,1],20, [], [1,5,7,13,14,20,28,34,35,41,43,47],[], [2,4,8,10,12,17]],
    [6,17,[0,1,1],16, [], [2,4,8,12,15,19,29,33,36,40],[16,18,24,30,32]],

    // 8 · Cascades around a fountain
    [6,19,[1,0,1],14, [[3,11],[5,9]]],
    [5,17,[0,1,1],20, [], [2,4,10,14,20,28,34,38,44,46],[16,18,22,24,26,30,32]],
    [6,19,[1,0,1],14, [], [10,15,17,19,22,23,25,26,30,32,38],[], [0,2,4,6,9,11]],
    [6,18,[1,0,1],16, [[5,12]], [],[], [0,1,3,5,6,8,10,12]],

    // 9 · Four wings
    [6,18,[0,1,1],15, [[2,12]], [8,11,19,22,26,29,37,40]],
    [5,17,[0,1,1],20, [], [3,9,11,15,19,21,27,29,33,37,39,45],[10,16,18,23,25,30,32,38]],
    [6,20,[1,0,1],15, [], [1,5,8,12,15,19,22,26,29,33],[], [0,2,3,4,6,9,11]],
    [6,18,[0,1,1],17, [], [9,11,15,19,29,33,37,39],[10,17,22,23,25,26,31,38]],

    // 10 · A winding trail
    [6,20,[1,0,1],14, [[4,12]], [],[], [1,3,5,8,10,12,16,18]],
    [6,19,[1,0,1],15, [[5,11]], [3,9,15,23,24,25,33,39,45]],
    [5,19,[1,1,1],22, [], [1,2,4,5,7,13,21,27,35,41,43,44,46,47],[8,12,15,19,22,26,29,33,36,40]],
    [6,19,[0,1,1],21, [], [2,4,9,11,16,18,23,25,30,32,37,39,44,46],[], [0,1,3,5,6,8,10,12,17]],

    // 11 · Vineyard rows
    [6,21,[1,0,1],15, [[2,13],[4,12]]],
    [6,21,[0,1,1],17, [], [1,5,8,12,15,19,22,26,29,33,36,40,43,47],[10,17,24,31,38]],
    [6,20,[1,0,1],16, [[1,13]], [2,4,9,11,15,19,22,26,29,33,37,39]],
    [6,21,[1,1,2],18, [], [3,7,13,14,20,28,34,35,41,45],[8,12,16,18,24,30,32,36,40]],

    // 12 · A final celebration
    [6,22,[1,0,1],15, [[5,13]], [],[], [0,1,2,3,4,5,6,9,11,17]],
    [6,21,[0,1,1],18, [], [3,9,11,15,19,21,22,23,25,26,27,29,33,37,39,45],[], [0,1,2,4,5,6,10,16,18]],
    [6,21,[1,0,1],19, [[3,15],[2,13]]],
    [6,21,[1,1,1],21, [], [0,3,6,9,11,15,19,21,27,29,33,37,39,42,45,48],[10,16,17,18,23,24,25,30,31,32,38]]
  ];

  // A lesson needs a plain match, with an unambiguous start, destination
  // and two companions. Do not roll gravity or consume tile IDs while hinting.
  function triples(board,actions) {
    const result=[];
    for (const {a:i,b:j,score} of actions) {
      if (score!==3) continue;
      for (const [a,b] of [[i,j],[j,i]]) {
        const c=board[a].c;
        for (const stride of [1,7]) {
          const pos=stride===1?b%7:Math.floor(b/7),line=[];
          for (const d of [-1,1]) {
            for (let p=pos+d,t=b+d*stride;p>=0&&p<7&&t!==a&&board[t].c===c&&board[t].p!=='rainbow';p+=d,t+=d*stride) line.push(t);
          }
          if (line.length===2) result.push({a,b,c,line});
        }
      }
    }
    return result;
  }
  const central=({a,b})=>a%7>0&&a%7<6&&b%7>0&&b%7<6;
  const upper=m=>central(m)&&Math.max(m.a,m.b,...m.line)<21;
  const lower=m=>central(m)&&Math.min(m.a,m.b,...m.line)>=28;
  function lessonMove(round) {
    const moves=triples(round.board, Puzzle.moves(round.board));
    for (const [color,remaining] of round.goals) {
      if (!remaining) continue;
      const choices=moves.filter(m=>m.c===color);
      if (choices.length) return choices.find(color===0?upper:lower)||choices[0];
    }
  }
  // Place the two matches in separate bands so the first refill leaves
  // the second one in place. Permute the palette to keep each board fresh.
  function firstBoard(colors) {
    let board;
    for (let attempt=0; attempt<24; attempt++) {
      board=Puzzle.create(colors);
      const moves=triples(board,Puzzle.moves(board));
      const twig=moves.find(upper),leaf=twig&&moves.find(m=>lower(m)&&m.c!==twig.c);
      if (!leaf) continue;
      const palette=Array.from({length:colors},(_,i)=>i).filter(c=>c!==twig.c&&c!==leaf.c);
      palette.unshift(twig.c);
      palette.splice(2,0,leaf.c);
      for (const tile of board) tile.c=palette.indexOf(tile.c);
      return board;
    }
    // A fixed playable fallback if the random generator keeps repeating.
    const rows=['4410214','3001101','4204130','0033214','2201440','3423403','4232340'];
    board.forEach((tile,i)=>tile.c=Number(rows[Math.floor(i/7)][i%7]));
    return board;
  }
  function opening(k,colors) {
    if (k===0) return firstBoard(colors);
    let board;
    for (let attempt=0; attempt<32; attempt++) {
      board = Puzzle.create(colors);
      const actions = Puzzle.moves(board);
      const counts = Array(colors).fill(0);
      board.forEach(tile => counts[tile.c]++);
      if (Math.min(...counts)<4 || Math.max(...counts)>15) continue;
      if (counts[0]<7 || !actions.some(({a,b}) => !board[a].c || !board[b].c)) continue;
      if (attempt<10 && actions[0].score<7) continue;
      break;
    }
    return board;
  }

  // Orders reuse some puzzle layouts but have their own independent limits.
  // The 4th task ends each chapter. Later boards got more room: a player who
  // follows Dream's hints alone now clears most of them on the first try.
  const storyMoves=[
    13,15,14,14, 14,14,13,13, 14,13,13,13,
    14,14,14,15, 14,16,14,19, 18,15,17,18,
    17,17,18,20, 17,15,19,20, 16,15,18,21,
    17,18,22,27, 18,26,19,29, 19,26,20,29
  ];
  function create(k,order=false) {
    if (!Number.isInteger(k) || k<0 || k>=stages.length) throw new RangeError('Unknown stage');
    const [colors,left,stock,quota,extra,ice=[],wood=[],mail=[]] = stages[k];
    const board = opening(k,colors);
    return {k,board,left:order?left:storyMoves[k],goals:[[0,quota], ...extra.map(g => g.slice())],
      ice:ice.slice(),wood:wood.slice(),drops:mail.map(i => board[i].id),
      stock:stock.slice(),turns:0,colors};
  }

  function collect(round,step) {
    const {before,after,removed} = step;
    const hit = new Set(removed);
    const cracked = round.wood.filter(i => hit.has(i));
    const melted = round.ice.filter(i => hit.has(i));
    // Resolve the pre-wave state before exposing the next layer of ice.
    round.wood = round.wood.filter(i => !hit.has(i));
    round.ice = round.ice.filter(i => !hit.has(i)).concat(cracked);
    for (const goal of round.goals) {
      const [c,amount] = goal;
      let count = 0;
      for (const i of hit) if (before[i].c===c) count++;
      goal[1] = Math.max(0,amount-count);
    }
    const delivered = [];
    round.drops = round.drops.filter(id => {
      const origin = before.findIndex(t => t.id===id);
      if (hit.has(origin)) { delivered.push(origin); return false; }
      const landing = after.findIndex(t => t.id===id);
      if (landing>=42) { delivered.push(landing); return false; }
      return true;
    });
    return {cracked,melted,delivered};
  }

  const won = round => round.goals.every(g => !g[1]) &&
    !round.wood.length && !round.ice.length && !round.drops.length;

  globalThis.Levels = Object.freeze({create,collect,won,lessonMove});
})();
