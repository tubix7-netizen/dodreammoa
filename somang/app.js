'use strict';
(() => {
const $ = id => document.getElementById(id), all = sel=>[...document.querySelectorAll(sel)];
const game=$('game'), board=$('board'), modal=$('dialog'), pieces=$('pieces');
const portrait=matchMedia('(max-aspect-ratio:11/10)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
const library=Journeys.library();
let onTitle=true;
const vectors=new Set('ice twig rope plank brick stone cloth gear fleece flower flour apple mud'.split(' '));
const path = name=>'art/'+name+(vectors.has(name)?'.svg':'.webp');
const pic = (name,alt='',cl='')=>'<img class="'+cl+'" src="'+path(name)+'" alt="'+alt+'">';
const firstArt=[10,3,6,4,1,2,7,5,12,11,9,8];
const regions=['푸른들 마을','물빛 포구','포도빛 언덕','별빛 고원'], names=['몽실','나루','토리','루미'];
const backs=['valley','bay','grape','sky'], supplies=['p0','tile0','p11','p8','tile0','p11','p9','tile0','p11','p10','tile0','p11'];
const materials={twig:'나뭇가지',plank:'판자',rope:'밧줄',stone:'디딤돌',cloth:'천',brick:'벽돌',flower:'들꽃',fleece:'양털',flour:'밀가루',gear:'톱니바퀴',apple:'사과',p0:'방울',p8:'소라',p9:'밀 이삭',p10:'등불',tile0:'하트',tile1:'별',tile2:'잎사귀',tile3:'물방울',tile4:'포도',tile5:'빵'};
const stories=globalThis.story;

const tools=['hammer','cross','shuffle'], toolNames=['망치','번개','섞기'];
const messages=['지울 조각 하나를 골라요.','가로세로로 한 줄씩 지울 칸을 골라요.','모든 조각을 다시 섞어요.'];
const bArt=n=>'boon'+n, dArt=k=>k<12?'d'+firstArt[k]:'a'+(k+1);
let palette=[];
function dressBoard(r){
 const required=r.order?.icons||task(r.k).icons;
 const icons=[];
 r.goals.forEach(([colour],i)=>icons[colour]=required[i]);
 const pool=['tile0','tile1','tile2','tile3','tile4','tile5','flower','p10'].filter(x=>!icons.includes(x));
 for(let c=0;c<r.colors;c++)if(!icons[c]){
   const pick=pool.includes('tile'+c)?pool.indexOf('tile'+c):0;
   icons[c]=pool.splice(pick,1)[0];
 }
 return icons;
}
const figure=c=>'gem-'+palette[c], nameOf=c=>materials[palette[c]];
const ground=()=>round.k<36?'mud':'ice';
const task=k=>stories[Math.floor(k/4)].tasks[k%4];
const fresh={done:0,phase:'opening',built:{},sound:true,music:true,hints:true,shaking:true,round:null,scene:'plaza',best:0,quiz:[],stars:0,choices:{}};
const recent=library.slots.filter(Boolean).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0];
const prefs={};
for(const key of ['music','hints','sound','shaking'])prefs[key]=recent?.[key]??fresh[key];
let state={...fresh,...prefs},warns=library.warning;
function save(){
 if(onTitle)return;
 state.savedAt=Date.now();
 state.orderPlaying=state.scene==='puzzle'&&!!round?.order;
 if(!library.write(state)){
   if(!warns)showNote('자동 저장에 실패했어요. 다른 창에서 같은 여정을 열었는지 확인해 주세요.',4200);
   warns=true;return false;
 }
 warns=false;return true;
}
let round=state.round,busy=false,sel=-1,tool=-1,hintTimer,idleTimer,toastTimer,pointer=null,cursor=-1,menu='';
let combo=0,last=0,expire=0,carry=null,pending=null,heatTimer;
const current=()=>clamp(state.done-(['result','ending','award','travel','final'].includes(state.phase)?1:0),0,47);
const chapter=()=>Math.floor(current()/4);
const region=()=>Math.floor(current()/12);
const cleared=()=>Math.floor((state.done-(['result','ending'].includes(state.phase)?1:0))/4);
const live=()=>state.scene==='puzzle';
const replay=()=>state.done===48&&state.phase==='final';
const reduced=()=>calm.matches||!state.shaking;
const sound=(type,k=1)=>Sounds.play(type,k);
const adjacent=(a,b)=>a>=0&&b>=0&&Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7))===1;
const pos=i=>'translate3d('+((i%7+7)%7)*100+'%,'+Math.floor(i/7)*100+'%,0)';
const anim=(el,frames,duration,easing='ease-out')=>{if(!el||!el.animate)return;return el.animate(frames,{duration:calm.matches?1:duration,easing})};
const wait=ms=>new Promise(ok=>setTimeout(ok,calm.matches?1:ms));
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a));
const nodeFor=t=>$('t'+t.id);
const showNote=(s,ms=2200)=>{clearTimeout(toastTimer);$('note').textContent=s;$('note').classList.add('show');toastTimer=setTimeout(()=>{$('note').classList.remove('show')},ms)};

const cinema=$('cinema');
let sceneIndex=0;
function showScene(i){
 sceneIndex=i;
 clearHint();
 const midWay=!!(state.done||state.phase!=='opening'||live());
 const info=[
  ['작년 가을  ·  소망의 마을 잔치','별무늬 의자의 주인',
   '안녕, 난 우체부 드림이야! 저 별무늬 의자 보이지? 밤마다 산길을 밝혀 주는 친구 자리야. 꼭 내 옆에 앉아서 같이 웃었으면 좋겠어.',
   '올해는 꼭 만나러 갈래'],
  ['올해  ·  잔치를 앞두고','그 친구에게 줄 선물',
   '나루 선장이 드디어 주소를 찾았대! 초대장에 감사 편지도 살짝 끼워 줄 거야. 요한계시록 일곱 교회에 주신 열두 약속을 한 장에 하나씩 담아서.',
   '소망 편지책 챙기기'],
  ['푸른들 마을  ·  폭풍이 지난 아침','사라진 초대장',
   '휘이잉, 바람이 내 가방에서 초대장을 쏙 낚아챘어! 어라? 저쪽에서 몽실이가 “두리야, 솔아!” 하고 부르네. 같이 찾아볼까?',
   midWay?'하던 곳으로 돌아가기':'몽실이 만나러 가기'],
  ['올해 가을  ·  별빛 고원 잔치','올해는 나란히',
   '“드림아, 난 늘 산에서 이 잔치를 내려다봤어. 그런데 여기 앉으니 말이야… 저 아래 우리 마을 불빛도 참 예쁘다.”',
   '열두 통의 편지 읽기']
 ][i];
 const [stamp,title,description,next]=info;
 const artName=i===3?'last-feast':i===2?'valley':'first-feast';
 const artDesc=i===3?'불꽃 머리로 활짝 웃으며 루미와 한 의자에 앉아 편지책을 보는 드림이':i===2?'개울을 따라 이어진 푸른들 마을':'전하지 못한 초대장을 든 드림이와 비어 있는 별무늬 의자';
 cinema.dataset.page=i;
 cinema.innerHTML='<div class="reel"><div class="filmArt">'+pic(artName,artDesc,'feast')+(i===1?'<div class="keepsake">'+pic('p11','소망 편지책')+pic('p1','초대장')+'</div>':'')+'</div>'+
   '<div class="script"><span class="stamp">'+stamp+'</span><h2 id="cutTitle">'+title+'</h2><p>'+description+'</p>'+
   '<div class="actions">'+btn(next,'turnPage')+'</div>'+
   (i!==3?'<div class="dots">'+[0,1,2].map(x=>'<i class="'+(i===x?'lit':'')+'"></i>').join('')+'</div>':'')+'</div></div>'+
   '<button class="skipScene" data-action="skipScene">'+(i===3?'마을로':midWay?'이어하기':'건너뛰기')+'</button>';
 if(!cinema.open)cinema.showModal();
 cinema.querySelector('.script .action').focus({preventScroll:true});
}
function endScene(){

 state.readStart=true;delete state.introPage;save();cinema.close();
 schedule();
}
cinema.addEventListener('cancel',e=>{e.preventDefault();endScene()});
function turnPage(){
 sound('page');
 if(sceneIndex<2){
    if(!state.readStart){state.introPage=sceneIndex+1;save()}
    showScene(sceneIndex+1);return;
 }
 endScene();
 if(sceneIndex===3)book();
}


function prepare(k=state.done,retries=0){
  round=state.round=Levels.create(k);
  if(retries){
    round.retries=Math.min(2,retries);
    if(round.retries===2)round.left+=2;
  }
  if(k>0||state.done)Festival.seed(state.town,round);
  Landmarks.seed(state.town,round);
  if(state.extraHammers){round.stock[0]+=state.extraHammers;state.extraHammers=0}
  Object.assign(round,{n:Math.floor(k/4),peak:0,bonus:0,hasIce:!!(round.ice.length||round.wood.length),hasWood:!!round.wood.length,hasDrops:!!round.drops.length});
  save();
}
function updateHeader(){
  const d=round.order?state.area:Math.floor(round.k/12);
  $('stars').textContent=state.stars;
  $('home').setAttribute('aria-label','마을로 돌아가기');
  $('book').setAttribute('aria-label','복 도감 '+cleared()+'/12');
  $('world').style.backgroundImage='url("'+path(portrait.matches?(d?backs[d]+'-p':'portrait'):backs[d])+'")';
  game.dataset.area=d;
}
function progress(){
  const n=round.n;
  $('level').textContent=(n+1)+'장 '+(round.k%4+1)+'/4';
  $('level').classList.toggle('boss',round.k%4===3);
  $('church').textContent=round.k%4===3?'마지막 도전':regions[Math.floor(n/3)];
  $('church').classList.toggle('long',true);
  $('left').textContent=round.left;
  $('left').classList.toggle('low',round.left<=4);
  $('sign').src=path(dArt(round.k));$('blessing').textContent=task(round.k).verb;
  $('reference').textContent=task(round.k).name;
  if(round.order){
    $('level').textContent=(round.order.rush?'특급 ':'주문 ')+round.order.number;
    $('church').textContent=Orders.names[round.order.id];
    $('sign').src=path(Orders.objects(round.order.id));
    $('blessing').textContent=round.order.title;
    $('reference').textContent=regions[state.area];
  }
  const goal=(a,label,m,id)=>'<div class="goal '+(m===0?'done':'')+'" id="goal'+id+'">'+pic(a,label)+'<b>'+(m||'✓')+'</b></div>';
  $('targets').innerHTML=round.goals.map(([c,m])=>goal(figure(c),nameOf(c),m,c)).join('')+
   (round.hasWood?goal('p3','상자',round.wood.length,'wood'):'')+
   (round.hasIce?goal(ground(),ground()==='mud'?'진흙':'얼음',round.ice.length+round.wood.length,'ice'):'')+
   (round.hasDrops?goal('p1','배달할 편지',round.drops.length,'drops'):'');
  [...$('squares').children].forEach((sq,i)=>{sq.className=round.wood.includes(i)?'crate':round.ice.includes(i)?'glass':''});
  Rhythm.update(round,reduced());
  all('.booster').forEach((el,i)=>{
    el.lastElementChild.textContent=round.stock[i];el.classList.toggle('pressed',i===tool);el.classList.toggle('empty',!round.stock[i]);
    el.setAttribute('aria-label',toolNames[i]+' '+round.stock[i]+'개. '+messages[i]);
  });
}
function layout(grid,from=null,duration=0){
  const old=new Map((from||[]).map((t,i)=>[t.id,i]));
  const ids=new Set(grid.map(t=>'t'+t.id));
  [...pieces.children].forEach(el=>{if(!ids.has(el.id))el.remove()});
  grid.forEach((tile,i)=>{
    let el=nodeFor(tile);
    if(!el){
      el=document.createElement('div');el.className='piece';el.id='t'+tile.id;el.setAttribute('role','gridcell');
      el.innerHTML='<div class="gem">'+pic(figure(tile.c))+'</div>';
      pieces.appendChild(el);
    }
    const g=el.firstChild;
    if(g.dataset.c!=tile.c)g.firstChild.src=path(figure(tile.c));
    g.classList.add('toy');
    g.dataset.c=tile.c;g.dataset.p=tile.p;g.classList.toggle('blessed',tile.c===0);
    g.classList.toggle('mail',round.drops.includes(tile.id));
    el.setAttribute('aria-label',(tile.p==='rainbow'?'무지개':nameOf(tile.c))+({row:' 가로 빛줄기',col:' 세로 빛줄기',bomb:' 폭탄'}[tile.p]||'')+(round.drops.includes(tile.id)?' 편지 배달':''));
    el.setAttribute('aria-rowindex',Math.floor(i/7)+1);el.setAttribute('aria-colindex',i%7+1);
    el.style.transform=pos(i);
    if(!duration)return;
    let prev=old.get(tile.id);
    if(prev===i)return;
    if(prev===undefined){
      let num=0;for(let z=i%7;z<49;z+=7)if(!old.has(grid[z].id))num++;
      prev=i-num*7;
    }
    const drop=duration>=164;
    const keyframes=[{transform:pos(prev)}];
    if(drop){
      keyframes.push({transform:pos(i)+' translateY(7%) scale(1.09,.87)',offset:.7},{transform:pos(i)+' translateY(-4%) scale(.96,1.055)',offset:.87});
    }else keyframes.push({transform:'translate3d('+((i%7+prev%7)*50)+'%,'+((Math.floor(i/7)+Math.floor(prev/7))*50)+'%,0) scale(1.1)',offset:.51});
    keyframes.push({transform:pos(i)});
    anim(el,keyframes,duration,drop?'cubic-bezier(.35,.1,.47,1)':'ease-in-out');
  });
}
function start(){
  Sounds.scene('puzzle');Rhythm.stop(true);
  sel=tool=cursor=-1;pointer=null;pieces.replaceChildren();board.classList.remove('picking');
  palette=dressBoard(round);game.dataset.ground=ground();resetHeat();updateHeader();progress();layout(round.board);LearnGame.start({state,round,save,showNote,nameOf,schedule});schedule();
  if(!round.left&&Rhythm.ready(round))setTool(3);
}
function clearHint(){
  clearTimeout(hintTimer);clearTimeout(idleTimer);all('.hint,.aboutToPop,.willKeep').forEach(el=>el.classList.remove('hint','aboutToPop','willKeep'));
}
function schedule(){
  clearHint();
  if(cinema.open||LearnGame.active()||!round?.left||!state.hints||busy||state.scene!=='puzzle'||modal.open||tool>-1||sel>-1)return;
  hintTimer=setTimeout(()=>hint(false),!round.turns&&round.k===0?1800:6800);
}
function hint(explicit){
  if(busy||modal.open||state.scene!=='puzzle')return;
  if(tool===3||!round.left){
    if(tool!==3)setTool(3);
    else showNote('숫자가 있는 칸을 다시 누르면 선택이 풀려요.');
    return;
  }
  if(explicit){choose(-1);setTool(-1)}
  clearHint();
  const possible=Puzzle.moves(round.board);
  const pick=(round.k===0&&!round.order&&state.done===0&&Levels.lessonMove(round))||Puzzle.recommend(round,possible);
  if(!pick)return;
  const {a,b}=pick;
  for(const [i,j] of [[a,b],[b,a]]){
    const el=nodeFor(round.board[i]);
    el.style.setProperty('--hx',(j%7-i%7)*10+'%');el.style.setProperty('--hy',(Math.floor(j/7)-Math.floor(i/7))*10+'%');
    el.classList.add('hint');
  }
  if(explicit){
    traceMove(a,b);
    showNote(round.board[a].p&&round.board[b].p?'특수 조각 둘이 만났어요. 서로 바꿔 봐요!':'빛나는 두 조각의 자리를 바꿔 보세요!');
  }
  idleTimer=setTimeout(schedule,3150);
}
function traceMove(a,b){
  const plan=Puzzle.preview(round.board,a,b,round.colors);
  if(!plan)return;
  for(const i of plan.hit)nodeFor(round.board[i])?.classList.add('aboutToPop');
  for(const i of plan.upgrades.keys())nodeFor(round.board[i])?.classList.add('willKeep');
}
function choose(i){
  clearHint();sel=i;
  all('.selected').forEach(el=>el.classList.remove('selected'));
  if(i<0){schedule();return}
  nodeFor(round.board[i]).classList.add('selected');
  if(!state.hints||tool>-1||busy||LearnGame.active()&&!LearnGame.preview())return;
  // Long enough for a quick two-tap swap to remain visually uninterrupted.
  hintTimer=setTimeout(()=>{
    if(sel!==i||!live()||busy||modal.open||!round.left)return;
    const choice=Puzzle.recommend(round,Puzzle.moves(round.board),i);
    if(!choice)return;
    const other=choice.a===i?choice.b:choice.a;
    traceMove(i,other);
    const el=nodeFor(round.board[other]);
    el.style.setProperty('--hx',(i%7-other%7)*10+'%');
    el.style.setProperty('--hy',(Math.floor(i/7)-Math.floor(other/7))*10+'%');
    el.classList.add('hint');
  },760);
}
function setTool(i){
  if(busy)return;
  if(!round.left&&i>=0&&i!==3){showNote('이동이 다 떨어졌어요. 파란 드럼을 써 봐요!');return}
  if(i===3&&!Rhythm.ready(round)){
    showNote(round.drummed?'이번 판은 이미 연주했어요.':'3콤보를 내거나 여섯 번 터뜨리면 드럼이 차요!',2700);return;
  }
  if(i>=0&&i!==3&&!round.stock[i]){showNote('현재 '+toolNames[i]+' 도구가 없어요.');return}
  Rhythm.stop();
  if(i===3)Rhythm.begin(round,state.hints);
  tool=i;choose(-1);board.classList.toggle('picking',i>=0);progress();
  LearnGame.tool(i===3?-1:i);
  if(i===3){$('note').classList.remove('show');return}
  if(!round.left&&Rhythm.ready(round)){showNote('마지막 기회! 파란 드럼을 눌러 세 곳을 골라요.',4000);return}
  if(i>=0&&!LearnGame.active())showNote(messages[i]+(i===2?' 한 번 더 눌러 사용해요.':''),3000);
  else $('note').classList.remove('show');
}
function fx(tag,x,y,size,src,frames,ms){
  if(reduced())return;
  const f=document.createElement(tag);
  f.style.cssText='position:absolute;left:'+(x-size/2)+'px;top:'+(y-size/2)+'px;width:'+size+'px;height:'+size+'px;object-fit:contain;';
  if(tag==='img')f.src=path(src);else f.style.cssText+=src;
  $('particles').appendChild(f);
  const a=anim(f,frames,ms);
  if(a)a.onfinish=()=>f.remove();else f.remove();
}

// Combo time begins after the pieces have landed. A chain counts even on slow devices.
function resetHeat(){
 clearTimeout(heatTimer);last=0;combo=0;pending=null;carry=null;
 $('rush').classList.remove('on');$('dream').firstChild.src=path('dream');
 $('dream').classList.remove('hot');board.parentElement.removeAttribute('data-heat');
 $('play').classList.remove('lit','blazing');
 $('cheer')?.remove();
}
function countDown(){
 if(!combo)return;
 last=performance.now();clearTimeout(heatTimer);
 const bar=$('rush').firstChild;
 bar.getAnimations().forEach(a=>a.cancel());
 if(!reduced())anim(bar,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],3400,'linear');
 heatTimer=setTimeout(resetHeat,3400);
}
function pulse(power,depth,total){
 clearTimeout(heatTimer);combo++;Rhythm.earn(round,combo,sound,reduced());
 const record=combo>=4&&combo>(state.best||0)&&!round.recordShown;
 round.peak=Math.max(round.peak,combo);state.best=Math.max(state.best,combo);
 if(record){
   round.recordShown=true;
   const pop=document.createElement('strong');pop.className='recordPop';pop.textContent='새 기록! '+combo+'콤보';
   $('play').append(pop);
   const a=anim(pop,[{opacity:0,scale:.4},{opacity:1,scale:1.15,offset:.2},{opacity:1,scale:1,offset:.75},{opacity:0,translate:'-50% -60%'}],1500);
   if(a)a.onfinish=()=>pop.remove();else setTimeout(()=>pop.remove(),1500);
 }
 const m=Math.min(combo,8),boost=combo===5&&round.bonus===0;
 if(boost){round.stock[0]++;round.bonus=1}
 const hot=combo>=3,dream=$('dream');
 dream.classList.toggle('hot',hot);
 const face=path(hot?'fire':'dream');
 if(dream.firstChild.getAttribute('src')!==face)dream.firstChild.src=face;
 sound(power||boost?'power':'pop',combo);
 const meter=$('rush');meter.classList.add('on');meter.lastChild.textContent=combo+' 콤보';
 meter.firstChild.getAnimations().forEach(a=>a.cancel());
 const facePop=hot?1.25:1.08;
 board.parentElement.dataset.heat=m;
 if(!reduced()){
   anim(dream,[{transform:'scale(1.1,.85)'},{transform:'translateY(-'+(4+m*2)+'%) rotate(-10deg) scale('+facePop+')'},{transform:'rotate(7deg) scale(.95,1.05)'},{transform:'none'}],350);
   anim($('frame'),[{scale:1},{scale:1.008+m*.002},{scale:1}],196);
 }
 if(hot&&!reduced()){
   $('play').classList.add('lit');
   $('play').classList.toggle('blazing',combo>=5);
   let friend=$('cheer');
   if(!friend){
     friend=document.createElement('div');friend.id='cheer';friend.setAttribute('aria-hidden','true');
     friend.innerHTML=(round.order?Plaza.face(round.order.friend??(round.order.number-1)%4):pic('npc'+Math.floor(round.n/3)))+'<b></b>';
     $('play').appendChild(friend);
   }
   const cheers=['둥둥둥!','가자아!','불붙었다!','날아간다!','어어어?!','한 번 더!','꺄아악!'];
   friend.lastChild.textContent=cheers[(combo-3)%cheers.length];
   friend.getAnimations().forEach(a=>a.cancel());
   anim(friend,[{transform:'translateY(72%) rotate(12deg) scale(.74)'},{transform:'translateY(-12%) rotate(-13deg) scale(1.14)',offset:.27},{transform:'translateY(4%) rotate(7deg) scale(.97)',offset:.47},{transform:'translateY(-6%) rotate(-6deg)',offset:.7},{transform:'rotate(2deg)'}],580);
 }
 if(combo<2&&!power&&total<5)return;
 const amount=boost?'망치 +1!':combo===3?'열정 모드!':combo>=2?(depth>1?combo+'연쇄!':combo+'콤보!'):total>=7?'대폭발!':'멋져요!';
 const el=$('combo');el.getAnimations().forEach(an=>an.cancel());el.textContent=amount;
 el.style.fontSize=(boost?9:7+m*.73)+'em';el.style.color=m>4?'#ffef71':'#fff6be';
 const a=anim(el,[{transform:'translateY(24%) scale(.3) rotate(5deg)',opacity:0},{transform:'scale(1.18) rotate(-5deg)',opacity:1,offset:.2},{transform:'translateY(-38%) scale(.98)',opacity:1,offset:.64},{transform:'translateY(-115%) scale(.8)',opacity:0}],boost?800:550);
 if(a)a.onfinish=()=>el.textContent='';else el.textContent='';
}
function burst(step,depth,cross,drum){
  const r=board.getBoundingClientRect(),s=r.width/7;
  const loc=i=>[r.left+(i%7+.5)*s,r.top+(Math.floor(i/7)+.5)*s];
  const shots=new Set(),cells=[];
  const power=drum||!!(step.made.length||step.fired.length||cross.length);
  pulse(power,depth,step.removed.length);
  for(const i of step.removed){
    const t=step.before[i],el=nodeFor(t),[x,y]=loc(i);
    cells.push({x,y,c:t.c});
    if(el){
      el.style.zIndex=6;
      anim(el.firstChild,[{transform:'scale(.9,1.12)'},{transform:'scale(1.38,1.26)',filter:'brightness(1.67)',offset:.36},{transform:'scale(0) rotate(16deg)',opacity:0}],146);
    }
    if(!shots.has(t.c)&&round.goals.some(g=>g[0]===t.c&&g[1]>0)){
      shots.add(t.c);
      const goal=$('goal'+t.c).firstChild.getBoundingClientRect();
      const dx=goal.left+goal.width/2-x,dy=goal.top+goal.height/2-y;
      fx('img',x,y,s*.8,figure(t.c),[{transform:'scale(1)'},{transform:'translate('+dx*.47+'px,'+(dy*.4-s)+'px) scale(.9)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.5)',opacity:.75}],285);
    }
  }
  const out=Levels.collect(round,step);
  Juice.hit({cells,size:s,fired:[...step.fired,...cross],made:step.made,power:power||out.cracked.length>0,combo,rect:r,reduced:reduced()});
  for(const i of [...out.delivered,...out.cracked,...out.melted].slice(0,5)){
    const [x,y]=loc(i);
    fx('img',x,y,s*.59,out.delivered.includes(i)?'p1':out.melted.includes(i)?ground():'p3',
      [{transform:'rotate(-8deg)'},{transform:'translateY(-145%) rotate(25deg) scale(1.25)',opacity:0}],500);
  }
  for(const i of step.made){
    const el=nodeFor(step.before[i]);
    if(el)anim(el.firstChild,[{scale:.6},{scale:1.45,filter:'brightness(2)'},{scale:1}],300);
  }
  return shots;
}
async function duetIntro(first){
 const {a,b,marks,rainbow,title,transforms}=first.duet;
 const duration=rainbow?450:250;
 Rhythm.sing(1160);sound('duet',rainbow?2:1);
 Juice.duet({rect:board.getBoundingClientRect(),a,b,marks,rainbow,reduced:false});
 const pop=document.createElement('strong');
 pop.className='duetCall';pop.textContent=title;
 board.parentElement.append(pop);
 pop.animate([{transform:'scale(.3) rotate(8deg)',opacity:0},{transform:'scale(1.1) rotate(-4deg)',opacity:1,offset:.24},
  {transform:'scale(1) rotate(2deg)',opacity:1,offset:.76},{transform:'translateY(-55%) scale(.94)',opacity:0}],
  {duration:duration+255,easing:'ease-out'}).onfinish=()=>pop.remove();
 for(const {i,p} of transforms){
   const gem=nodeFor(first.before[i])?.firstChild;if(!gem)continue;
   gem.dataset.p=p;
   anim(gem,[{scale:.86,filter:'brightness(1)'},{scale:1.17,offset:.42,filter:'brightness(1.86)'},{scale:1,filter:'brightness(1)'}],duration*.93);
 }
 await wait(duration);
}
async function play(a,b,which=-1){
 const drum=which===3;
 if(!live()||modal.open||busy||(drum?!Rhythm.ready(round):round.left<=0||which>=0&&!round.stock[which]))return;
 const prev=round.board;
 if(which<0&&!adjacent(a,b))return;
 const result=drum?Puzzle.drum(prev,a,round.colors):which<0?Puzzle.resolve(prev,a,b,round.colors):Puzzle.use(prev,a,tools[which],round.colors);
 if(drum){
    if(!result)return;
    busy=true;clearTimeout(heatTimer);Rhythm.sing(1260);
    await wait(310);
    round.drummed=true;busy=false;
 }
 setTool(-1);clearHint();clearCursor();busy=true;
 if(!result){
    resetHeat();sound('invalid');
    const temp=prev.slice();[temp[a],temp[b]]=[temp[b],temp[a]];
    layout(temp,prev,96);await wait(96);layout(prev,temp,106);await wait(106);
    if(!round.turns)showNote('가로나 세로로 같은 조각을 3개 이상 맞춰요.');
    busy=false;schedule();return;
 }
 LearnGame.moving();
 if(performance.now()-last>3400||which===2)resetHeat();
 clearTimeout(heatTimer);
 if(which<0){
   round.left--;round.turns++;sound('swap');progress();
   layout(result.swapped,prev,120);await wait(110);
   if(result.steps[0]?.duet){
     const ripe=FruitTree.record(state,{type:'duet'});
     if(ripe.length)FruitTree.toast(FruitTree.ripeCards(ripe),{sound,celebrate});
     if(!reduced())await duetIntro(result.steps[0]);
   }
 }else if(!drum){round.stock[which]--;round.usedTools=true;progress();if(which===2)sound('shuffle')}
 let depth=0;
 for(const step of result.steps){
   depth++;
   const shots=burst(step,depth,which===1&&depth===1?[{i:a,p:'cross'}]:[],drum&&depth===1);
   await wait(140);
   const dt=Math.max(174,220-6*depth);layout(step.after,step.before,dt);progress();
   if(!reduced())for(const c of shots)anim($('goal'+c),[{scale:1},{scale:1.24},{scale:1}],246);
   await wait(dt);
 }
 if(result.shuffled){
   if(which!==2){showNote('움직일 곳이 없어 조각을 다시 섞어요.');sound('shuffle')}
   const before=result.steps.at(-1)?.after||prev;
   Levels.collect(round,{before,after:result.board,removed:[]});
   layout(result.board,before,325);progress();await wait(325);
 }
 round.board=result.board;
 if(Levels.won(round)){
   Rhythm.sing(1160);
   LearnGame.stop();
   if(reduced())await wait(340);
   else await wait(FinishSong.show(round,sound));
   busy=false;finish();return;
 }
 busy=false;const next=pending;pending=null;carry=null;
 save();
 if(!round.left){
   resetHeat();
   if(Rhythm.ready(round)){setTool(3);return}
   sound('lose');lost();return;
 }
 LearnGame.moved();countDown();
 if(Rhythm.takeNotice()&&!LearnGame.active()&&!state.lessons.off&&!state.lessons.drum&&!state.lessons.puzzle_drum){
    state.lessons.drum=true;save();
    showNote('드럼 충전 완료! 파란 드럼을 누르고 지울 곳 세 군데를 골라요.',3500);
 }
 if(next&&next.every(({id,i})=>round.board[i].id===id)&&Puzzle.moves(round.board).some(({a,b})=>[a,b].includes(next[0].i)&&[a,b].includes(next[1].i))){
    play(next[0].i,next[1].i);return;
 }
 schedule();
}
function clearCursor(){all('.key').forEach(el=>el.classList.remove('key'));cursor=-1}
function tap(i){
  if(tool===3){
    const marks=Rhythm.hit(i,round,sound,reduced(),state.hints);
    if(marks)play(marks,null,3);
    return;
  }
  if(!round.left){if(Rhythm.ready(round))setTool(3);return}
  if(tool===2){setTool(-1);return}
  if(tool>=0){play(i,i,tool);return}
  if(sel>=0&&adjacent(sel,i))play(sel,i);
  else{sound('tap');choose(sel===i?-1:i)}
}

board.addEventListener('pointerdown',e=>{
  if(modal.open||pointer||!e.isPrimary||e.button!==0||!live())return;
  Sounds.unlock();clearHint();clearCursor();e.preventDefault();
  const r=board.getBoundingClientRect(),s=r.width/7;
  const i=clamp(Math.floor((e.clientX-r.left)/s),0,6)+7*clamp(Math.floor((e.clientY-r.top)/s),0,6);
  pointer={id:e.pointerId,i,s,x:e.clientX,y:e.clientY,wasBusy:busy,ids:round.board};
  board.setPointerCapture(e.pointerId);
  const el=nodeFor(round.board[i]);
  if(!busy&&el&&!reduced())anim(el.firstChild,[{scale:1},{scale:.85},{scale:1.08},{scale:1}],194);
});
function endDrag(){
 if(pointer?.preview)pointer.preview.style.translate='';
 pointer=null;
}
function swipe(e){
 if(!pointer||e.pointerId!==pointer.id||tool>=0||!round.left)return;
 const {i,s,x,y,wasBusy,ids}=pointer,dx=e.clientX-x,dy=e.clientY-y;
 const horizontal=Math.abs(dx)>Math.abs(dy);
 if(Math.max(Math.abs(dx),Math.abs(dy))<Math.max(9,s*.28)){
   if(!busy&&!wasBusy&&!reduced()){
     const el=nodeFor(round.board[i]);
     if(el){pointer.preview=el.firstChild;pointer.preview.style.translate=(horizontal?dx:0)+'px '+(horizontal?0:dy)+'px'}
   }
   return;
 }
 const j=i+(horizontal?Math.sign(dx):7*Math.sign(dy));endDrag();
 if(j<0||j>=49||!adjacent(i,j)){schedule();return}
 if(busy){
   pending=[i,j].map(i=>({i,id:ids[i].id}));return;
 }
 if(!wasBusy||ids[i].id===round.board[i].id&&ids[j].id===round.board[j].id)play(i,j);
}
board.addEventListener('pointermove',swipe);
board.addEventListener('pointerup',e=>{
 swipe(e);if(!pointer||e.pointerId!==pointer.id)return;
 const {i,wasBusy,ids}=pointer;endDrag();
 if(!wasBusy&&!busy)tap(i);
 else if(busy){
   if(carry&&adjacent(carry.i,i)){pending=[carry,{i,id:ids[i].id}];carry=null}
   else carry={i,id:ids[i].id};
 }
});
board.addEventListener('lostpointercapture',()=>{if(pointer){endDrag();schedule()}});
board.addEventListener('keydown',e=>{
  if(busy||modal.open||state.scene!=='puzzle')return;
  const dir={ArrowUp:-7,ArrowDown:7,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!dir&&!['Enter',' '].includes(e.key))return;
  e.preventDefault();clearHint();Sounds.unlock();
  let next=cursor===-1?24:cursor;
  if(!dir&&cursor!==-1){tap(next);return}
  if(cursor!==-1&&adjacent(next,next+dir)&&next+dir<49)next+=dir;
  clearCursor();cursor=next;
  const el=nodeFor(round.board[next]);el.classList.add('key');board.setAttribute('aria-activedescendant',el.id);
});

const btn=(label,action,id='',tone='grass')=>'<button class="action '+tone+'" data-action="'+action+'" data-id="'+id+'">'+label+'</button>';
const actions=(...list)=>'<div class="actions">'+list.join('')+'</div>';
const prose=s=>'<p>'+s+'</p>';
function open(type,title,html,wide=false){
  clearHint();pointer=null;menu=type;$('note').classList.remove('show');
  modal.innerHTML='<div class="sheet '+(wide?'wide':'')+'"><button class="dismiss" data-action="close" aria-label="닫기">×</button><h2 id="modalTitle">'+title+'</h2><div class="scroll">'+html+'</div></div>';
  if(!modal.open)modal.showModal();
  modal.querySelector('.scroll').scrollTop=0;
  anim(modal.firstElementChild,[{transform:'scale(.9)',opacity:0},{transform:'scale(1)',opacity:1}],180);
}
function close(){menu='';modal.close();schedule()}

function exitDialog(){
 const was=menu;
 if(was==='lose'){leaveLoss();return}
 if(was==='interlude')Interlude.stop();
 if(was==='story'){book();return}
 if(was==='help'||was==='retry'){settings();return}
 if(was==='prize'){advance();return}
 close();
}
modal.addEventListener('cancel',e=>{e.preventDefault();exitDialog()});
modal.addEventListener('click',e=>{if(e.target===modal)exitDialog()});
const tag=n=>'<div class="kicker">'+chapters[n].church+' 교회　·　'+chapters[n].ref+'</div>';
function promise(n,extra=''){
 const c=chapters[n];return '<div class="story">'+tag(n)+'<div class="halo">'+pic(bArt(n),c.title,'reward')+'</div><h3>'+c.title+'</h3>'+prose(c.text)+extra+'</div>';
}
// Journal entries are scoped to the chosen save slot. Write to .value only.
function reflection(n){
 return '<div class="thought">'+chapters[n].act+'</div>'+
   '<details class="prayerNote" data-page="'+n+'"><summary>'+pic('p1')+(state.lines?.[n]?'내가 남긴 소망':'내 소망 한 줄 쓰기')+'</summary>'+
   '<textarea rows="3" maxlength="160" aria-label="나의 소망 한 줄" spellcheck="false" autocomplete="off" placeholder="오늘 마음에 남은 말씀이나 감사한 일을 적어 봐요."></textarea>'+
   '<div class="noteSave"><span role="status">이 브라우저의 현재 여정에 저장돼요.</span>'+btn('저장','keepLine',n,'blue')+'</div></details>';
}
function mountNote(n){
 const page=modal.querySelector('.prayerNote');if(!page)return;
 const field=page.querySelector('textarea'),status=page.querySelector('[role=status]');
 field.value=typeof state.lines?.[n]==='string'?state.lines[n]:'';
 field.addEventListener('input',()=>{status.textContent='저장을 누르면 기록돼요. '+field.value.length+' / 160'});
 page.addEventListener('toggle',()=>{if(page.open)page.scrollIntoView({block:'nearest'})});
}
function keepLine(n){
 const page=modal.querySelector('.prayerNote');
 if(!page||Number(page.dataset.page)!==n||n<0||n>=cleared())return;
 const field=page.querySelector('textarea'),status=page.querySelector('[role=status]');
 const line=field.value.trim().slice(0,160);
 state.lines??={};
 const prev=state.lines[n];
 if(line)state.lines[n]=line;else delete state.lines[n];
 if(!save()){
   if(prev)state.lines[n]=prev;else delete state.lines[n];
   status.textContent='저장하지 못했어요. 열린 다른 창을 확인해 주세요.';return;
 }
 sound('mail');
 page.querySelector('summary').lastChild.textContent=line?'내가 남긴 소망':'내 소망 한 줄 쓰기';
 status.textContent=line?'소망 한 줄을 저장했어요.':'기록을 비웠어요.';
}
function letter(n){
 const s=stories[n],choice=state.choices?.[n];
 const memory=globalThis.replies[n][choice];
 const seal=memory?'<details class="sealReply seal'+choice+'"><summary>편지에 담은 우리 대화</summary><p>드림이　'+memory[0]+'</p><p>'+names[Math.floor(n/3)]+'　'+memory[1]+'</p></details>':'';
 return '<div class="written">'+pic('p1')+'<b>'+s.writer+'의 '+(n===11?'답장':'편지')+'</b><p>'+s.letter+'</p>'+seal+'</div>';
}
function read(n){
 const earned=n<cleared();
 open('story',earned?(n+1)+'번째 복':'제'+(n+1)+'장 보상',promise(n,earned?letter(n)+reflection(n):'<div class="thought">‘'+stories[n].title+'’의 네 가지 일을 마치면 이 복을 모을 수 있어요.</div>')+actions(btn('복 도감','book','','blue'),btn('계속하기','dismiss')));
 if(earned)mountNote(n);
}
function firstHelp(id,text){
 const key='town_'+id;
 if(state.lessons.off||state.lessons[key])return '';
 state.lessons[key]=true;save();return '<div class="instruction">'+pic('dream')+'<span>'+text+'</span></div>';
}
function book(){
 sound('page');
 let html=firstHelp('book','궁금한 그림을 눌러 보세요. 한 장을 끝낼 때마다 복 하나가 열려요. 체크된 복을 열면 친구의 편지를 읽고 내 소망을 한 줄 남길 수 있어요.')+'<p class="sub">일곱 교회에 보내신 말씀<br><b>이기는 자의 복 '+cleared()+' / 12</b></p>';
 html+='<div class="cells">'+chapters.map((ch,i)=>{
   const earned=i<cleared(),active=i===cleared();
   const noted=earned&&state.lines?.[i];
   return '<button data-action="card" data-id="'+i+'" class="cell '+(earned?'':active?'now':'locked')+'" aria-label="'+(i+1)+'번째 복 '+ch.title+(noted?' · 소망 기록 있음':'')+'">'+(earned?'<span class="check">✓</span>':'')+'<span class="tag">'+(i+1)+' · '+ch.church+'</span>'+pic(bArt(i))+'<strong>'+ch.title+'</strong>'+(noted?'<small class="mine">내 소망</small>':'')+'</button>';
 }).join('')+'</div>';
 open('book','복 도감 · 소망 편지',html+actions(btn('여행 일지','diary','','amber'),btn('계속하기','dismiss')),true);
}
let afterWin=null;
function finish(){
 const k=round.k,peak=round.peak;
 afterWin={ripe:FruitTree.record(state,{type:'win',left:round.left,tools:!!round.usedTools,retried:!!(round.retries||round.graced),order:!!round.order})};
 afterWin.run=FruitTree.runBonus(state);
 const bonus=FinishSong.amount(round);
 const coins=Market.win(state);
 state.town.coins+=bonus;
 Festival.win(state.town,peak);
 if(round.order){
   const reward={...round.order,peak,bonus,...Buddies.complete(state.town,round.order,coins)};
   reward.coins+=bonus;
   state.town.orders=round.order.number;
   state.orderRound=null;
   sound('win');showSquare(reward);return;
 }
 const again=replay();
 sound('win');
 if(!again){state.stars=1;state.phase='ready'}
 state.round=null;round=null;
 if(again){
   showSquare();
   open('again','해냈다, 우리!',pic('fire','드림','reward')+prose(task(k).name+' · 최고 '+peak+'콤보 · +'+(coins+bonus)+'코인')+actions(btn('마을로','dismiss','','blue'),btn('다른 퍼즐','replay')));return;
 }
 state.lastPrize={coins:coins+bonus,peak,bonus};
 showSquare();
 celebrate(innerWidth/2,innerHeight*.5,123);
}
function leaveLoss(){
 FruitTree.breakRun(state);
 if(round.order)state.orderRound=null;else state.round=null;
 showSquare();
}
function lost(){
 const left=round.goals.filter(([,n])=>n).map(([color,n])=>[figure(color),nameOf(color),n]);
 const mud=ground()==='mud';
 if(round.wood.length)left.push(['p3','상자',round.wood.length]);
 if(round.ice.length||round.wood.length)left.push([ground(),mud?'진흙':'얼음',round.ice.length+round.wood.length]);
 if(round.drops.length)left.push(['p1','편지',round.drops.length]);
 const report=left.map(([art,title,n])=>'<span>'+pic(art)+title+' '+n+'</span>').join('');
 const tip=round.wood.length?'상자 위에서 먼저 맞춰 봐요. 같은 자리를 두 번 터뜨려야 바닥까지 깨끗해져요.':
   round.drops.length?'편지 아래에서 맞춰 봐요. 봉투가 맨 아래에 닿아도 배달돼요.':
   round.ice.length?'모서리에 남은 '+(mud?'진흙은':'얼음은')+' 망치로 지울 수 있어요. 이동을 쓰지 않아요.':
   round.turns<4?'같은 그림 셋을 한 줄로 맞춰요. 드림이를 누르면 바꿀 두 칸을 알려 줘요.':
   '목표가 잘 안 보이면 드림이를 눌러 봐요. 목표를 모으기 좋은 두 칸을 찾아 줄게요.';
 const support=!round.order&&round.retries>=1;
 const grace=!round.graced?'<div class="graceMove">'+pic('fire')+'<span>넘어져도 다시 일어나요. 한 판에 한 번, 이동 3번을 선물로 받을 수 있어요.</span></div>':'';
 const cheer=support?'<div class="friendRetry">'+pic('guide'+Math.floor(round.k/12))+'<span>'+names[Math.floor(round.k/12)]+'의 응원 · 이번엔 이동 2번 더!</span></div>':'';
 open('lose','우리 한 번 더 해 볼까?',pic('worried','드림이','reward')+
  '<h3>다음엔 이것부터 찾아보자!</h3><div class="stillNeeded">'+report+'</div>'+prose(tip)+cheer+grace+
  actions(btn('마을로','return','','blue'),btn('다시 도전','restart'),!round.graced?btn('은혜의 세 걸음 +3','grace','','grass'):''));
}
function restorePuzzle(saved){
 // Restoring a failed board must not withdraw anything from the next puzzle.
 if(!saved.left&&!Rhythm.ready(saved)){
   round=saved;game.dataset.view='puzzle';start();lost();return;
 }
 if(saved.order)beginOrder(saved.order);else begin(saved.k);
}
function settings(){
 const row=(text,key)=>'<button class="setting" data-action="switch" data-key="'+key+'" aria-pressed="'+state[key]+'"><span>'+text+'</span><span class="toggle '+(state[key]?'on':'')+'">'+(state[key]?'켜짐':'꺼짐')+'</span></button>';
 open('settings','설정',row('효과음','sound')+row('배경 음악','music')+row('자동 힌트','hints')+row('화면 흔들림과 폭발 효과','shaking')+
 '<button class="setting" data-action="lessons" aria-pressed="'+!state.lessons.off+'">처음 하는 일 안내<span class="toggle '+(!state.lessons.off?'on':'')+'">'+(state.lessons.off?'꺼짐':'켜짐')+'</span></button>'+
 '<button class="openingLink" data-action="teachAgain">'+pic('dream')+' 튜토리얼 다시 배우기</button>'+
 '<div class="sub" style="margin-top:1em">'+(warns?'이 브라우저에서는 자동 저장을 쓸 수 없어요.':'이 브라우저에 자동 저장돼요. 최고 '+state.best+'콤보')+'</div>'+
 actions(btn('게임 방법','help','','blue'),live()?btn('다시 시작','retry','','amber'):btn('계속하기','dismiss'))+
 (warns?'':'<button class="openingLink" data-action="backTitle">'+pic('p1')+' 타이틀로 돌아가기</button><button class="openingLink" data-action="backMoa">'+pic('p2')+' 드림모아 게임 목록으로</button>'));
}
function help(){
 const line=(asset,title,text)=>'<div class="line">'+pic(asset)+'<div><strong>'+title+'</strong>'+text+'</div></div>';
 open('help','게임 방법','<div class="guide">'+prose('드림이와 함께 산 위 친구에게 감사 편지를 전해요. 마을 일을 네 가지 마칠 때마다 일곱 교회에 주신 약속 하나를 편지에 담아요.')+
 line('shop0','내가 꾸미는 마을','느낌표가 뜬 친구에게 다가가 부탁을 듣거나 하트가 뜬 손님의 주문을 받아요. 퍼즐을 깨면 새 가게와 장식이 열려요. 마을에 머무는 동안 친구들이 물건을 살 때마다 수입이 쌓여요. 위쪽 코인을 눌러 판매 내역을 볼 수 있어요.')+
 line('postFlight','내 마을 엽서','마을 메뉴에서 엽서 찍기를 누르면 버튼과 이름표가 사라져요. 화면을 끌고, 잔디를 눌러 드림이를 세우고, 시간대와 포즈를 고른 뒤 동그란 셔터를 눌러요.')+
 line('landmark0','마을 명소','각 마을에서 첫 장을 마치면 꾸미기에서 새 명소를 지을 수 있어요. 명소 옆 가게에서 손님이 계산하면 판매 한 건마다 2코인을 더 받아요. 여섯 건을 팔면 명소를 키워서 다음 퍼즐에 도움을 받을 수 있어요.')+
 line('gem-p0','두리와 솔이','첫 장에서 두 아기 양을 구출하면 마을 메뉴에 같이 산책이 생겨요. 마을을 가로질러 걸을 때 양들이 다리를 찾아 쫓아와요.')+
 line('buddy0','단골 수첩','친구의 첫 주문을 도우면 기념 장식이 생겨요. 마을에 놓으면 그 친구가 물건을 사러 왔다가 사진을 남기고 팁도 줘요. 도장 세 개를 모으면 사진 팁이 4코인에서 8코인으로 올라요. 메뉴에서 단골 수첩을 열어 보세요.')+
 line('buddy6','특급 주문','퍼즐을 네 번 깬 뒤 주문을 받을 때 선택해요. 이동이 여섯 번 줄고 코인이 50% 늘어요. 우정 도장도 두 개 받아요.')+
 line('dream','드림이와 산책','마을 왼쪽이든 오른쪽이든 누른 채 가고 싶은 쪽으로 밀어요. 살짝 밀면 걷고 쭉 밀면 뛰어요. 손을 떼면 멈춰요. 친구나 잔디를 톡 눌러도 찾아가요. 키보드는 방향키나 WASD로 걷고 E로 친구를 찾아가요.')+
 line('p1','폴짝! 우편 배달','빨간 우편함을 찾아가세요. 방향 버튼을 누르며 점프하고, 공중에서 한 번 더 누르면 날갯짓해요. 각 마을에서 편지의 60% 이상을 처음 배달하면 퍼즐 망치를 하나 받아요.')+
 line('delight','열정 비행','3.4초 안에 다음 편지를 주우면 콤보가 이어져요. 3통 연속으로 모으면 머리 깃털이 불꽃으로 변하고 4초 동안 날 수 있어요! 상승을 꾹 누르면 올라가고, 떼면 내려와요. 하늘에 나타난 날개 우표 세 장에 도전해 봐요. 마을마다 최고 기록을 늘릴 때 한 장당 15코인을 받아요.')+
 line('p2','넓은 마을 둘러보기','화면이 드림이를 따라가요. 두 손가락으로 확대하거나 축소해요. 네 모서리 버튼으로 마을을 한눈에 보고 다시 누르면 드림이 곁으로 돌아와요. 숨은 우표 세 장을 모으면 망치 하나를 받아요.')+
 line('apple','열매 나무','퍼즐을 하는 습관마다 사랑·희락·화평·오래 참음·자비·양선·충성·온유·절제의 열매가 자라요. 열매가 꽃 피고, 맺히고, 익을 때마다 코인과 망치를 받아요. 마을 메뉴에서 열어 보세요.')+
 line('p9','아침 만나','하루에 한 번 마을에 오면 선물이 내려요. 날마다 이어 오면 선물이 커지고, 3일째와 7일째에는 망치도 받아요.')+
 line('fire','은혜의 세 걸음 · 연속 성공','이동이 다 떨어지면 한 판에 한 번 이동 3번을 선물로 받을 수 있어요. 퍼즐을 연달아 깨면 연속 성공 보너스 코인이 쌓여요.')+
 line('tile1','별과 마을','퍼즐을 깨고 받은 별로 마을을 복구해요. 완성한 건물을 누르면 색과 위치를 바꿀 수 있어요.')+
 line('tile0','같은 조각 셋','옆 조각과 자리를 바꿔 가로나 세로로 세 개 이상 맞춰요. 밀거나 두 칸을 차례로 누르세요.')+
 line('fire','드림이의 연주','3.4초 안에 다음 조각을 맞추면 콤보가 이어져요. 연쇄도 콤보예요! 3콤보에 드림이가 열정 모드로 드럼을 치고, 한 판에 한 번 5콤보에서 망치를 받아요.')+
 line('tile1','남은 이동 보너스','두 번째 이야기 퍼즐부터, 성공할 때 아껴 둔 이동 1번당 2코인이 더 들어와요. 주문 퍼즐에서도 받을 수 있어요.')+
 line('drum','두둥탁! 열정 드럼','두 번째 이야기 퍼즐부터 3콤보를 내거나 조각을 여섯 번 터뜨리면 충전돼요. 드럼을 눌러 세 곳을 고르세요. 한 번 더 누르면 선택을 취소해요. 세 번째 박자에 각 칸과 상하좌우가 함께 터져요. 한 판에 한 번, 이동을 쓰지 않아요.')+
 line('tile4','특수 조각','네 개는 한 줄을, T·L자는 주변을 지워요. 다섯 개를 한 줄로 맞춘 무지개는 교환한 그림을 모두 지워요. 특수 조각끼리도 바꿔 보세요.')+
 line('gem-tile1','특수 조각 합주','무지개와 폭탄을 바꾸면 같은 색 조각이 폭탄으로 변해 터져요. 번개도 가능해요. 무지개 둘을 붙이면 화면 전체가 반짝!')+
 line('p3','상자와 진흙, 얼음','상자 위에서 맞춘 다음 같은 자리에서 한 번 더 맞춰 진흙이나 얼음을 치워요.')+
 line('p1','편지 배달','봉투가 붙은 조각을 없애거나 맨 아래 줄로 내려보내세요.')+
 line('dream','드림이의 힌트','드림이를 누르면 서로 바꿀 두 조각이 움직여요. 자동 힌트가 켜져 있을 때 조각 하나를 골라 잠시 기다리면 추천 방향과 터질 자리가 보여요.')+
 line('tool0','망치 · 번개 · 섞기','망치는 한 칸, 번개는 십자로 지워요. 섞기를 두 번 누르면 판을 섞어요. 이동 횟수는 줄지 않아요.')+'</div>'+actions(btn('알겠어요','dismiss')),true);
}
function diary(n=live()?round.n:chapter()){
 const last=chapter();
 n=clamp(Number.isInteger(n)?n:last,0,last);
 const s=stories[n],d=Math.floor(n/3),friend=names[d],earned=n<cleared();
 const page=(label,i)=>i<0||i>last?'<button class="action blue" disabled>'+label+'</button>':btn(label,'leaf',i,'blue');
 const nav=last?'<nav class="leafNav" aria-label="여행 일지 넘기기">'+page('이전 장',n-1)+'<b aria-live="polite">'+(n+1)+' / '+(last+1)+'장</b>'+page('다음 장',n+1)+'</nav>':'';
 const talk=(who,text)=>'<p><b>'+who+'</b>　'+text+'</p>';
 const rows=s.tasks.map((t,j)=>{
   const k=n*4+j,done=k<state.done,active=k===state.done&&['quest','ready'].includes(state.phase);
   if(!done&&!active)return '';
   const memory=done&&j===1?globalThis.replies[n][state.choices?.[n]]:null;
   const exchange=memory?'<div class="memory">'+talk('드림',memory[0])+talk(friend,memory[1])+'</div>':'';
   const conversation=talk(friend,t.ask)+talk('드림',t.reply);
   const content=done?t.result+exchange+'<details><summary>대화 다시 읽기</summary>'+conversation+'</details>':conversation;
   return '<div class="line '+(active?'today':'')+'">'+pic(dArt(k))+'<div><strong>'+(j+1)+'. '+t.name+(done?' ✓':' · 진행 중')+'</strong>'+content+'</div></div>';
 }).join('');
 const end=earned?'<div class="written">'+pic('p1')+'<b>편지를 쓰며</b>'+talk(friend,s.ending)+'</div>':'';
 const card='<button class="prizeLink" data-action="card" data-id="'+n+'">'+pic(bArt(n))+'<span>'+(earned?s.writer+'의 '+(n===11?'답장':'편지')+' 읽기':'소망 편지에 담을 약속')+'<br><b>'+chapters[n].title+'</b></span></button>';
 open('diary','여행 일지',firstHelp('diary','지난 대화를 다시 읽을 수 있어요. 맨 아래 그림을 누르면 이 장에 담긴 약속이 보여요.')+'<div class="diaryPage">'+nav+'<h3>'+(n+1)+'장 · '+s.title+'</h3><p class="sub">'+regions[d]+' · '+chapters[n].church+' 교회</p><p class="recap">'+s.thread+'</p><div class="written">'+talk(friend,s.opening)+'</div>'+rows+end+card+
   actions(btn('첫 이야기','watch','','blue'),btn('계속하기','dismiss'))+'</div>',true);
}

function map(){
 const d=region(),max=state.phase==='travel'?d+1:d;
 const pins=regions.map((name,j)=>{
   const locked=j>max,amount=clamp(state.done-j*12,0,12);
   return '<button class="pin spot'+j+(j===max?' here':'')+(locked?' fog':'')+'" data-action="visit" data-id="'+j+'"><b>'+name+'</b><small>'+(locked?(j*3)+'장 완료 후':amount+' / 12')+'</small></button>';
 }).join('');
 open('map','여정 지도',firstHelp('map','열린 마을을 눌러 방문해요. 친구 찾아가기를 누르면 지금 도와줄 친구가 있는 곳까지 드림이가 걸어가요.')+'<div class="atlas">'+pins+'</div><p class="sub">세 장을 마치면 다음 마을로 길이 열려요. 가게와 장식은 어디서든 함께해요. 다리 건너 복구한 장소는 각 마을에 남아요.</p>'+
 '<button class="openingLink" data-action="watch">'+pic('p1')+' 드림이의 첫 이야기 다시 보기</button>'+
 actions(btn('여행 일지','diary','','amber'),btn('복 도감','book','','blue'),btn('친구 찾아가기','continue')),true);
}
function chooseReplay(){
 const cells=stories.map((s,n)=>'<div class="replayRow"><strong>'+(n+1)+'장 · '+s.title+'</strong><div>'+s.tasks.map((_,i)=>btn(''+(i+1),'playAgain',n*4+i,i===3?'amber':'grass')).join('')+'</div></div>').join('');
 open('replay','퍼즐 다시 하기',cells,true);
}
function showSquare(reward=null){
 Rhythm.stop(true);LearnGame.stop();clearHint();resetHeat();
 state.scene='plaza';round=state.round;pointer=null;
 // Daily manna and ripe fruit arrive as small cards after the village is drawn.
 const cards=[],gift=!state.firstWalk&&!state.firstShop&&state.town?FruitTree.daily(state):null;
 if(gift)cards.push(FruitTree.mannaCard(gift),...FruitTree.ripeCards(gift.ripe));
 if(afterWin){
   if(afterWin.run)cards.push(FruitTree.runCard(afterWin.run));
   cards.push(...FruitTree.ripeCards(afterWin.ripe));
   if(!afterWin.ripe.length){const nudge=FruitTree.nudgeCard(state);if(nudge)cards.push(nudge)}
   afterWin=null;
 }
 if(cards.length)setTimeout(()=>FruitTree.toast(cards,{sound,celebrate}),760);
 state.area=clamp(state.area??region(),0,region());
 game.dataset.view='plaza';game.dataset.area=state.area;
 $('note').classList.remove('show');close();save();
 Plaza.enter({state,save,sound,quiet:reduced,order:beginOrder,settings,celebrate,reward,
   trip:{names,regions,supplies,current,chapter,cleared,region,task,dArt,map,book,diary,fruits,playMail,help,begin,prize,mini,
     depart,finishMovie:()=>showScene(3),chooseReplay}});
}
function fruits(){
 sound('page');
 open('fruits','열매 나무',FruitTree.panel(state)+actions(btn('계속하기','dismiss')),true);
}
function prize(){
 const n=chapter();
 const next=state.done===48?'잔치에 가기':state.done%12===0?'다음 마을 준비':'다음 장';
 const landmark=n%3===0?'<p class="brandNew">'+pic('landmark'+Math.floor(n/3))+' 꾸미기에서 '+Landmarks.names[Math.floor(n/3)]+'을 지을 수 있어요.</p>':'';
 open('prize',(n+1)+'번째 소망 편지',promise(n,letter(n)+reflection(n))+landmark+actions(btn(next,'advance')));
 mountNote(n);
 sound('buddy');
 const halo=modal.querySelector('.halo');
 if(!reduced())for(let j=0;j<16;j++){
   const a=Math.PI*2*j/16,d=3.7+(j%3)*1.1;
   const star=document.createElement('i');star.setAttribute('aria-hidden','true');
   halo.append(star);
   const target='translate('+Math.cos(a)*d*1.36+'em,'+Math.sin(a)*d*.73+'em)';
   star.animate([{transform:'scale(.15)',opacity:0},{opacity:1,offset:.26},{transform:target+' rotate(90deg)',opacity:.86,offset:.74},{transform:target+' scale(.1) rotate(130deg)',opacity:0}],{duration:850,delay:195+j%3*82,easing:'ease-out',fill:'both'}).onfinish=()=>star.remove();
 }
 anim(modal.querySelector('.reward'),[{scale:0,rotate:'-45deg'},{scale:1.2,offset:.7},{scale:1,rotate:'0deg'}],580);
}
function mini(){
 const n=chapter();
 open('interlude',n%3===1?'찢어진 엽서':'불빛 신호','<div id="mini"></div><button class="skip" data-action="skip">이야기 바로 보기</button>');
 Interlude.play(n,$('mini'),nextQuest,{lessons:state.lessons,save});
}
function nextQuest(){
 Interlude.stop();close();Plaza.quest();
}
function depart(i){
 state.area=i;showSquare();
}
function advance(){
 if(state.phase!=='award')return;
 state.phase=state.done===48?'final':state.done%12?'opening':'travel';
 close();Plaza.refresh();
 if(replay()){celebrate(innerWidth/2,innerHeight*.45,220);showScene(3)}
}
function beginOrder(job,again=false){
 Plaza.stop();close();
 if(again||(!state.orderRound?.left&&!Rhythm.ready(state.orderRound))){
   state.orderRound=Orders.create(job);
   Festival.seed(state.town,state.orderRound);
   Landmarks.seed(state.town,state.orderRound);
   if(state.town.nextShop===job.id)delete state.town.nextShop;
   if(state.extraHammers){state.orderRound.stock[0]+=state.extraHammers;state.extraHammers=0}
 }
 round=state.orderRound;state.scene='puzzle';game.dataset.view='puzzle';
 $('note').classList.remove('show');
 start();save();if(!round.turns&&!LearnGame.active())showNote(round.gift?'잔치 선물! 가운데 무지개를 옆 조각과 바꿔 봐요.':round.order.ask,2200);
 anim($('stage'),[{opacity:.3,scale:.84},{opacity:1,scale:1}],300);
}
function begin(k=state.done){
 if((!replay()&&(k!==state.done||state.phase!=='quest'))||k>47||k<0)return;
 Plaza.stop();close();
 if(!round||round.k!==k||(!round.left&&!Rhythm.ready(round)))prepare(k);
 state.scene='puzzle';game.dataset.view='puzzle';
 start();save();$('note').classList.remove('show');
 if(!round.turns&&!LearnGame.active()){
   const earth=ground()==='mud'?'진흙':'얼음';
   const msg=k===0?'가지와 잎을 각각 3개씩 맞춰 길을 열어요!':round.wood.length?'상자 칸에서 두 번 맞춰 아래 '+earth+'까지 치워요.':round.drops.length?'편지가 붙은 조각을 지우거나 아래로 내려 배달해요.':round.ice.length?earth+' 칸에서 조각을 맞춰 깨끗이 치워요.':task(k).verb+' · 같은 그림을 3개씩 맞춰요!';
   if(msg)showNote(round.gift?'잔치 선물! 가운데 무지개를 옆 조각과 바꿔 봐요.':msg,2300);
 }
 anim($('stage'),[{opacity:.3,scale:.84},{opacity:1,scale:1}],300);
}
function celebrate(x,y,s){if(!reduced())Juice.celebrate(x,y,s)}
function playMail(d){
 const scores=state.postScores??={};
 const personal=scores[d]||0,stamps=state.skyStamps??={};
 PostRun.open({area:d,lessons:state.lessons,save,name:regions[d],guide:names[d],best:personal,skyBest:stamps[d]||0,quiet:reduced,
   finish:(amount,total,stars=0)=>{
    const old=stamps[d]||0,coins=Math.max(0,stars-old)*15;
    stamps[d]=Math.max(old,stars);state.town.coins+=coins;
    const best=scores[d]||0;
    const earned=amount>=Math.ceil(total*.6)&&best<Math.ceil(total*.6);
    scores[d]=Math.max(amount,best);
    if(earned){
      if(round?.left>0)round.stock[0]++;
      else state.extraHammers=(state.extraHammers||0)+1;
    }
    save();
    return {record:scores[d],earned,coins};
   },exit:()=>{Plaza.home();if(state.extraHammers)showNote('다음 퍼즐에 보너스 망치 +'+state.extraHammers)}
 });
}

portrait.addEventListener('change',()=>{if(!onTitle&&live())updateHeader()});
function lessons(reset){
 if(reset)state.lessons={};
 else state.lessons.off=!state.lessons.off;
 save();
 if(live()){
   LearnGame.stop();if(!state.lessons.off)LearnGame.start({state,round,save,showNote,nameOf,schedule});
 }else Plaza.teach();
 if(reset){close();if(!live())Plaza.home()}else settings();
}
function dispatch(action,i,el){
 if(busy)return;
 sound('tap');
 switch(action){
   case 'lessons':lessons(false);break;
   case 'teachAgain':lessons(true);break;
   case 'home':if(live()){if(replay()&&!round.order)state.round=null;showSquare()}else map();break;
   case 'continue':close();if(state.area!==region())depart(region());Plaza.meet();break;
   case 'visit':
    if(i===state.area){close();return}
    if(i>region()&&state.phase==='travel'&&i===region()+1){state.phase='opening';depart(i);return}
    if(i>region()){
       open('locked',regions[i],pic('npc'+i,'','reward')+prose(i*3+'장을 마치면 '+names[i]+'의 마을로 떠나요.')+actions(btn('여정 지도','home')));return;
    }
    depart(i);break;
   case 'turnPage':turnPage();break;
   case 'skipScene':endScene();break;
   case 'leaf':sound('page');diary(i);break;
   case 'watch':close();showScene(0);break;
   case 'lastScene':showScene(3);break;
   case 'skip':nextQuest();break;

   case 'advance':advance();break;
   case 'grace':
    if(menu!=='lose'||!live()||round.graced||round.left>0)break;
    round.graced=true;round.left=3;close();progress();save();sound('chain',2);
    showNote('은혜의 세 걸음! 이동이 3번 더 생겼어요.',2600);
    if(!reduced())anim($('left'),[{scale:1},{scale:1.6},{scale:1}],420);
    break;
   case 'return':leaveLoss();break;
   case 'drum':if(live())setTool(tool===3?-1:3);break;
   case 'hint':hint(true);break;
   case 'tool':if(i===2&&tool===2)play(0,0,2);else setTool(tool===i?-1:i);break;
   case 'close':exitDialog();break;
   case 'dismiss':close();break;
   case 'promise':
    if(round?.order&&live()){
      open('recipe',round.order.title,pic('shop'+round.order.id,'','reward')+prose(round.order.ask)+prose('목표 조각을 모아 배달하면 가게와 장식에 쓸 코인을 받아요.')+actions(btn('계속하기','dismiss')));break
    }
    diary();break;
   case 'diary':diary();break;
   case 'book':book();break;
   case 'keepLine':keepLine(i);break;
   case 'card':read(i);break;
   case 'stars':open('stars','마을의 별',pic('tile1','별','reward')+prose('이야기 퍼즐을 마칠 때마다 별 하나를 얻어요. 모은 재료와 별을 써서 친구들을 도와요. 각 장의 네 가지 일을 마치면 복 하나를 소망 편지에 담아요.')+actions(btn('여행 일지','diary','','amber'),btn('계속하기','dismiss')));break;
   case 'settings':settings();break;
   case 'backMoa':
    if(save())location.replace('../#games');else settings();
    break;
   case 'backTitle':
    save();
    if(!warns)location.reload();else settings();
    break;
   case 'switch':
     state[el.dataset.key]=!state[el.dataset.key];save();Sounds.settings(state.sound,state.music);
     if(el.dataset.key==='shaking'){
       if(live())Rhythm.update(round,reduced());
       else $('plaza').classList.toggle('parkCalm',reduced());
     }
     settings();break;
   case 'help':help();break;
   case 'retry':open('retry','다시 시작할까요?',prose('지금 퍼즐만 새로 시작해요. 모은 복과 마을은 그대로 남아요.')+actions(btn('계속하기','dismiss','','blue'),btn('다시 시작','restart')));break;
   case 'restart':{
     if(menu==='lose')FruitTree.breakRun(state);
     if(round.order){beginOrder(round.order,true);break}
     const retries=menu==='lose'?(round.retries||0)+1:0;
     close();prepare(round.k,retries);begin(round.k);break;
   }
   case 'replay':chooseReplay();break;
   case 'playAgain':begin(i);break;
 }
}
document.addEventListener('pointerdown',()=>Sounds.unlock(),{passive:true});
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-action]');if(el)dispatch(el.dataset.action,Number(el.dataset.id),el);
});
document.addEventListener('keydown',e=>{
 if(onTitle||state.scene==='plaza'||e.key!=='Escape'||modal.open||cinema.open||$('postRun').open||busy)return;
 if(live()&&(tool>=0||sel>=0))setTool(-1);else settings();
});
$('squares').innerHTML='<i></i>'.repeat(49);
$('lights').innerHTML=Array.from({length:18},(_,i)=>'<i class="mote" style="top:'+(44+Math.random()*61)+'%;left:'+(Math.random()*100)+'%;animation-delay:'+(-i*.8)+'s;animation-duration:'+(4+Math.random()*6)+'s"></i>').join('');
DreamTitle.mount({library,regions,settings:prefs,start(record,overrides){
 state={...fresh,...prefs,built:{},choices:{},quiz:[],lessons:{},...record,...overrides};
 // Background music used to start switched off. Turn it on once for every
 // journey now that the village has its own music; the switch still works.
 if(!state.bgmOn){state.bgmOn=true;if(overrides?.sound!==false)state.music=true}
 const starting=!state.town;
 const square=Market.ensure(state);
 Festival.ensure(square);Buddies.ensure(square);Landmarks.ensure(square);
 if(starting){
   square.decor[5]=0;square.decor[6]=1;
 }
 if(!square.welcomed){
   if(!square.decor.includes(1)){
     const empty=[6,5,10,11,...square.decor.keys()].find(i=>square.decor[i]===null);
     if(empty!==undefined)square.decor[empty]=1;
   }
   square.welcomed=true;
 }
 if(!record||(state.firstWalk===undefined&&!state.done&&!square.wins&&!square.totalSales&&state.phase==='opening'&&!state.lessons.off)){
   state.firstWalk=true;state.readStart=true;
   square.feet={0:[39,49]};
 }
 round=state.round;onTitle=false;
 game.hidden=false;game.inert=false;
 Sounds.settings(state.sound,state.music);sound('title');
 if(state.scene==='plaza')showSquare();
 else if(live()&&state.orderRound?.order&&state.orderPlaying&&state.orderRound?.board?.length===49)restorePuzzle(state.orderRound);
 else if(live()&&round&&round.board?.length===49&&(state.phase==='quest'||replay()))restorePuzzle(round);else showSquare();
 if(!state.readStart&&!modal.open)showScene([1,2].includes(state.introPage)?state.introPage:0);else if(!state.readStart){state.readStart=true;save()}
 if(warns)showNote('이 브라우저에서는 진행 상황을 자동 저장할 수 없어요.');
}});
})();
