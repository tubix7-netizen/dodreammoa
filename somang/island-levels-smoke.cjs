// node somang/island-levels-smoke.cjs [simulations per stage]
// Uses real goal, hint and cascade logic without DOM, player data or network.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./haven-data.js');
require('./engine.js');
require('./cloud-sea.js');
require('./fire-path.js');
require('./island-levels.js');
require('./star-thread.js');
const {RES}=HavenData;
const stub={addEventListener(){}};
const source=fs.readFileSync(path.join(__dirname,'haven-work.js'),'utf8')
  .replace(/globalThis.HavenWork=\{.*?\}/,'globalThis.HavenWork={prepareStage,newTask,deliver,applyWave,taskWon,recommend,priority,drumGain,DRUM_MAX,finishAction,kitFor}');
new Function('document','matchMedia',source)({getElementById:()=>stub,addEventListener(){}},()=>({matches:true}));
const W=HavenWork;
const cells=Array.from({length:49},(_,i)=>i);
const single=cells.map(i=>[i]),beats=cells.map(i=>Puzzle.beatCells(i));
const cross=cells.map(i=>cells.filter(j=>i%7===j%7||Math.floor(i/7)===Math.floor(j/7)));
function make(chapter,step,path,theme){
  const res=RES[(chapter+step+theme)%6].id;
  const raw=IslandLevels.make(chapter,step,path,theme,res);
  return W.prepareStage({...raw,post:{n:chapter*5+step,step,branch:step<2?0:path}},36+chapter*5+step);
}
let checked=0;
for(const chapter of [...Array.from({length:256},(_,i)=>i),1e5,2**32,1e10]){
  for(let theme=0;theme<6;theme++)for(let step=0;step<5;step++){
    const pair=[0,1].map(branch=>make(chapter,step,branch,theme));
    if(step<2)assert.deepEqual(pair[0],pair[1]);
    else{assert(pair[0].rockets);assert(!pair[1].rockets)}
    for(const stage of pair){
      const targets=[...stage.ice||[],...stage.thick||[],...stage.rockets||[],...stage.mail||[],
        ...stage.clouds||[],...stage.deep||[],...stage.vines||[],...stage.clocks||[],...(stage.lamps||[]).map(v=>v[0]),...(stage.crates||[]).map(v=>v[0]),...new Set(stage.route||[])];
      assert.equal(targets.length,new Set(targets).size);
      assert(targets.every(i=>cells.includes(i)));
      assert(!stage.mail||stage.mail.every(i=>i<35));
      assert(stage.tip&&stage.goals.length>=2&&stage.goals.length<=4);
      assert(stage.moves>=7&&stage.moves<=20);
      if(stage.whale)assert(stage.clouds&&stage.route.length>=8&&stage.whale<=stage.moves*2);
      checked++;
    }
  }
}
console.log(checked+' configurations passed terrain, difficulty and branch checks.');
let seed=7191;
Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const arrival=make(0,0,0,0);
assert.deepEqual(arrival,make(0,0,0,0));
const grid=Puzzle.prime(Puzzle.create(6),arrival.id);
const [a,b]=cells.filter(i=>grid[i].p);
const opening=Puzzle.preview(grid,a,b,6,new Set(arrival.rockets));
assert.equal(opening.rockets.length,16);
assert(opening.hit.size>=35);
// Score only visible objectives. Target different cells on each drum beat.
function targets(t,board){
  const values=board.map(({id,p,c},i)=>1+5*!!p+CloudSea.weight(t.sky,i)+6*t.rockets.has(i)+
     6*!!t.ice[i]+6*t.letters.has(id)+Trials.weight(t.trial,i,board[i])+3*!!(t.left.need&&RES[c]?.id===t.stage.res));
  function aim(groups,count=1){
    const marks=[];
    while(marks.length<count){
      const scores=groups.map((group,i)=>marks.includes(i)?-1:group.reduce((n,j)=>n+values[j],0));
      const i=scores.indexOf(Math.max(...scores));
      marks.push(i);
      for(const j of groups[i])values[j]=0;
    }
    return marks;
  }
  return {aim,order:W.priority(t,RES)};
}
const lengths={};
// With `measure`, plays on without a limit and returns the moves it took.
function play(raw,measure=0){
  const stage=W.storyStage(raw),kit=W.kitFor(stage);
  let turns=0,played=0,phase=-1;
  let board=Puzzle.prime(Puzzle.create(6),stage.id,stage.crates),moves=measure||stage.moves,took=0,meter=2,fever=0;
  const t=W.newTask(stage,board),pair=kit.thread&&StarThread.board(stage,board,t);
  while(moves>0&&!W.taskWon(t)){
    const {aim,order}=targets(t,board);
    let cascade,swap=false;
    played++;
    if(measure&&(played>120||moves<4))break;
    assert(played<125,'finite puzzle');
    if(!t.path.active&&kit.drum&&meter===W.DRUM_MAX){
      fever=fever||5;
      cascade=--fever?Puzzle.beat(board,aim(beats)[0],6,t.rockets,order):Puzzle.drum(board,aim(beats,3),6,t.rockets,order);
      if(!fever)meter=0;
    }else if(!t.path.active&&kit.tools.length&&((kit.tools.includes('cross')&&t.charge>=2)||t.charge>=1&&moves<=2)){
      const wide=kit.tools.includes('cross')&&t.charge>=2;
      cascade=Puzzle.use(board,aim(wide?cross:single)[0],wide?'cross':'hammer',6,t.rockets,order);
      t.charge-=wide?2:1;
    }else{
      const m=played===1&&kit.first?{a:16,b:17}:W.recommend(t,board,RES);
      assert(m&&Trials.open(t,m.a,m.b),'a move is always open');
      const reverse=t.path.active&&played%2;
      cascade=Puzzle.resolve(board,reverse?m.b:m.a,reverse?m.a:m.b,6,t.rockets,order);
      meter=Math.min(W.DRUM_MAX,meter+W.drumGain(cascade));
      swap=true;moves--;turns++;
    }
    for(const wave of cascade.steps)W.applyWave(t,wave,RES,swap&&wave===cascade.steps[0]);
    if(pair){
      const link=StarThread.turn(pair,cascade.steps,swap);
      meter=StarThread.charge(pair,link,t,meter,W.DRUM_MAX);
    }
    if(t.sky)CloudSea.settle(t,swap);
    board=cascade.board;
    if(t.trial)moves-=Math.min(moves,Trials.settle(t,board,swap).rang);
    W.deliver(t,board);
    const before=t.path.cleared,available=t.path.cells.length;
    moves+=W.finishAction(t,board,cascade,RES);
    took=Math.max(took,measure-moves+(W.taskWon(t)?0:1));
    if(t.path.active){
      if(phase<0)phase=turns;
      assert.equal(t.path.cleared-before,available,'The suggested swap should reach each visible knot');
    }
  }
  if(measure)return W.taskWon(t)?took:99;
  if(W.taskWon(t)){
    const n=stage.post.n,key=n<10?'early':n<180?'first book':n<1080?'later books':'endless';
    (lengths[key]??=[]).push([phase,turns]);
    assert(turns>=phase+3&&t.path.cleared===t.path.total);
  }
  return W.taskWon(t);
}

// Extra moves a player has usually bought by this episode. The bake allows for them.
const bought=j=>j<8?0:j<45?1:j<120?2:3;
function letterStage(n,path){
  const j=Math.floor(n/5),s=n%5,letter=Campaign.read(j,s,path);
  return W.prepareStage({...IslandLevels.make(j,s,path,letter.theme,letter.res),post:{n,step:s,branch:path}},36+n);
}
// node island-levels-smoke.cjs --bake part/parts plays : one line for each letter.
if(process.argv[2]==='--bake'){
  require('./campaign.js');
  for(let i=1;i<=6;i++)require('./volume-'+i+'.js');
  const [part,parts]=process.argv[3].split('/').map(Number),plays=Number(process.argv[4])||20;
  for(let n=10+part;n<1080;n+=parts)for(let path=0;path<=(n%5>=2?1:0);path++){
    const stage=letterStage(n,path),took=Array.from({length:plays},()=>play(stage,60)).sort((a,b)=>a-b);
    console.log([n,path,took.join(','),JSON.stringify(Object.fromEntries(stage.goals.map(g=>[g[0],g[2]])))].join(' '));
  }
  process.exit(0);
}
const sims=Number(process.argv[2])||8;
let wins=0,total=0;
const chapters=[0,1,2,3,6,8,10,11,12,13,14,15,16,17,18,36,72,108,144,180,215,216,217,218,232,333,1000,20000];
for(const chapter of chapters){
  const rates=[];
  for(let step=0;step<5;step++)for(let branch=0;branch<=(step<2?0:1);branch++){
    const stage=make(chapter,step,branch,chapter%6);
    let won=0;
    for(let k=0;k<sims;k++)won+=play(stage);
    total+=sims;wins+=won;
    rates.push(Math.round(100*won/sims));
  }
  if(process.argv[2])console.log(chapter,rates.join(' '));
}
console.log(wins+' wins in '+total+' complete puzzle attempts over '+chapters.length*8+' stage and branch combinations.');
assert(wins>total/4&&wins<total);

// Every town must be harder than the first, and the last ones clearly so.
require('./campaign.js');for(let i=1;i<=6;i++)require('./volume-'+i+'.js');
const rate=(list,more=bought)=>{let won=0,n=0;for(const chapter of list)for(let step=0;step<5;step++)for(let k=0;k<12;k++){const stage=letterStage(chapter*5+step,step<2?0:k%2);won+=play({...stage,moves:stage.moves+more(chapter)});n++}return won/n};
const climb=[[1,2,4,5,7,8,11],[61,65,70,75,79,83,88],[121,126,130,137,140,145,149],[185,190,194,200,203,207,214]].map(list=>rate(list));
console.log('towns 1, 3, 5, 7 won: '+climb.map(v=>Math.round(100*v)+'%').join(' '));
// Episode by episode inside the first town, the part most people see.
const early=[[4,5,7,8,9],[23,25,26,28,29]].map(list=>rate(list));
console.log('town 1, early and late, won: '+early.map(v=>Math.round(100*v)+'%').join(' '));
assert(early[0]>early[1]-.02,'the first town climbs too');
assert(climb[0]>climb[1]&&climb[1]>climb[3]&&climb[0]>climb[2]+.1&&climb[0]>climb[3]+.2&&climb[3]>.25,'puzzles grow harder town by town, and stay possible');

const bare=rate([185,190,194,200,203,207,214],()=>0);
console.log('last town with nothing bought: '+Math.round(100*bare)+'%');
assert(bare>.12,'nobody is ever locked out');

// Optional full campaign sweep, both replies, exactly the live tool rules.
if(process.argv.includes('--campaign')){
  require('./campaign.js');
  for(let i=1;i<=6;i++)require('./volume-'+i+'.js');
  const variants=new Set();
  let attempts=0,solved=0;
  for(let j=0;j<216;j++)for(let s=0;s<5;s++)for(let path=0;path<=(s>=2?1:0);path++){
    const letter=Campaign.read(j,s,path);
    const raw=IslandLevels.make(j,s,path,letter.theme,letter.res);
    variants.add(JSON.stringify(raw));
    const stage=W.prepareStage({...raw,post:{n:j*5+s,step:s,branch:path}},36+j*5+s);
    let won=false;
    for(let n=0;n<72&&!won;n++){attempts++;won=play({...stage,moves:stage.moves+bought(j)})}
    assert(won,'No scripted win for stage '+(j*5+s+1)+' path '+path);
    solved++;
  }
  console.log(solved+' variants won in '+attempts+' attempts, '+variants.size+' distinct configurations.');
  assert.equal(solved,1728);
  assert.equal(variants.size,1728);
}

for(const [key,sample] of Object.entries(lengths)){
  const mean=i=>(sample.reduce((sum,p)=>sum+p[i],0)/sample.length).toFixed(2);
  console.log(key+': '+sample.length+' wins, average swaps before '+mean(0)+', with ribbons '+mean(1));
}
