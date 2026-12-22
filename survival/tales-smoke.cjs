'use strict';
// The night of the three bells: fifteen houses with a story, the warm pot of
// the one who goes ahead, the shelf at home, the dreams and the named lamps.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2)),saves=new Map();
let now=1000;
const shell={window:{},document:{getElementById(){return null}},console,performance:{now:()=>now},setTimeout(){},clearTimeout(){},assert,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},pass:ms=>{now+=ms}};
function tests(){
  const said=[],heard=[],given=[];let panel='';
  showIntro=toast=say=openMap=()=>{};OPT.snd=0;OPT.tipDone=1;OPT.navLearned=1;
  taleSay=text=>{said.push(text);taleEye.line=performance.now()+100};
  sfx=(name)=>{heard.push(name)};foleyPlay=()=>{};
  layer=(kind,html)=>{PANEL=kind;panel=html};closePanel=()=>{PANEL='';panel=''};
  const gift=trailGift;trailGift=list=>{given.push(list);return gift(list)};
  const fresh=(seed,mode)=>{setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame(mode||'d40',seed);STATE='play';EN.length=0;closePanel();said.length=given.length=0};
  const idle=()=>{EN.length=0;P.act=null;P.sleep=0;for(let i=0;i<4;i++){pass(600);taleTick(.3)}};
  const finish=()=>{const a=P.act;P.act=null;assert.ok(a,'an action was started');(a.fn||a.f||a.done||a.cb).call(null)};
  const beside=q=>{
    const b=bid[I(q[0]|0,q[1]|0)];let best=null,far=9;
    for(let y=q[1]-2|0;y<q[1]+2;y++)for(let x=q[0]-2|0;x<q[0]+2;x++){
      const k=I(x,y),d=hyp(x+.5-q[0],y+.5-q[1]);
      if(bid[k]!==b||st[k]&&st[k]!==DOORO||d>=far)continue;
      P.x=x+.5;P.y=y+.5;if(lootReach(q[0],q[1],1.5)){far=d;best=[x+.5,y+.5]}
    }
    assert.ok(best,'a person can stand beside it');P.x=best[0];P.y=best[1];return best
  };

  // Words: every story is whole, short enough for one page, and in one night.
  assert.equal(TALE_IDS.length,15);
  const facts=new Set();
  for(const id of TALE_IDS){
    const d=TALES[id];
    for(const key of ['title','at','bell','kind','book','enter','fact','end','dream'])assert.ok(d[key]!=null&&d[key]!=='',id+' has '+key);
    assert.ok(d.pages.length>=2&&d.pages.length<=6,id+' pages');
    for(const page of d.pages){assert.ok(page.split('\n').length<=5,id+' page fits');for(const line of page.split('\n'))assert.ok(line.length<=30,id+' line fits: '+line)}
    assert.ok(!/[\u{1F000}-\u{1FAFF}]/u.test(JSON.stringify(d)),'no emoji');
    assert.ok(!facts.has(d.fact));facts.add(d.fact);
    for(const [item,n] of d.gift)assert.ok(IT[item]&&n>0&&n<=12,id+' gift '+item+n);
    assert.ok(d.traces.length>=2);
    for(const t of d.traces)assert.ok(!t[4]||TALE_FOLEY[t[4]],id+' sound '+t[4])
  }
  assert.deepEqual([...new Set(TALE_IDS.map(id=>TALES[id].bell))].sort(),[0,1,2]);

  // Places: every story in its own building, in one room, and no way blocked.
  for(const seed of [11,222,3333,777777,42,90001]){
    fresh(seed);const T=G.ev.tales,homes=new Set();
    assert.equal(T.b.length,15,'all stories found a building: '+seed);
    let together=0,count=0;
    for(const r of T.b){
      const b=BL[r.b],d=TALES[r.t],cells=taleCells(b);
      assert.equal(b.type,d.at);assert.ok(!homes.has(r.b)&&r.b!==G.home&&!b.ruin);homes.add(r.b);
      const q=taleRecordAt(r),room=cells.room[I(q[0]|0,q[1]|0)];assert.ok(room,'the record is inside');
      r.p.forEach((p,j)=>{
        assert.ok(p,r.t+' trace '+j);const k=I(p[0]|0,p[1]|0);
        assert.equal(bid[k],r.b);assert.ok(!isDoorish(st[k]),'nothing in a doorway');assert.ok(!st[k]||st[k]===FURN,'nothing in a wall');
        count++;if(cells.room[k]===room)together++
      });
      if(r.k>=0){assert.equal(OB[oid[r.k]].t,'table');assert.equal(taleEye.top[r.k],r.t)}
      beside(q)
    }
    assert.ok(together/count>.82,'a scene belongs together: '+together+'/'+count);
    // The same town again has the same stories.
    const first=JSON.stringify(T.b);fresh(seed);assert.equal(JSON.stringify(G.ev.tales.b),first);
    assert.ok(G.ev.tales.nook&&G.ev.tales.nook[3]===G.home)
  }

  // Reading: the caption at the door, the pages, one gift, a dream, a line.
  fresh(420);
  const T=G.ev.tales,row=taleRow('cradle'),def=TALES.cradle;
  beside(taleRecordAt(row));P.x+=.01;taleEye.b=-1;idle();
  assert.ok(said.includes(def.enter),'coming in says one thing');
  let C=[];taleContext(C);assert.ok(C.some(c=>c.a[0].lb===def.book+' 읽기'));
  P.fear=50;taleOpen('cradle');assert.equal(PANEL,'tale');assert.ok(panel.includes(def.pages[0].split('\n')[0]));
  for(let i=1;i<def.pages.length;i++)taleTurn(1);
  assert.equal(row.r,day());assert.equal(P.fear,50-(def.calm||8));assert.deepEqual([...T.dream],['cradle']);
  assert.ok(panel.includes('곁에 남겨 둔 것'));assert.equal(given.length,0,'the gift waits for the last page to close');
  taleTurn(1);assert.equal(PANEL,'');idle();
  assert.equal(given.length,1);assert.ok(said.includes(def.end));
  taleOpen('cradle');for(let i=0;i<def.pages.length;i++)taleTurn(1);idle();
  assert.equal(given.length,1,'one gift');assert.deepEqual([...T.dream],['cradle'],'one dream');
  taleBook();assert.ok(panel.includes(def.fact)&&panel.includes('1 / 15'));
  assert.ok(taleDream().includes(def.dream));assert.equal(taleDream(),'');
  // The page that speaks of the bells lets them be heard.
  taleBells('셋째 종이 울렸다.');assert.equal(taleEye.tolls.length,3);heard.length=0;for(let i=0;i<4;i++){pass(1200);taleTick(.1)}
  assert.equal(heard.filter(n=>n==='bell').length,3);

  // Leaving in the middle of the last page does not lose what was left.
  const soup=taleRow('soup');beside(taleRecordAt(soup));taleOpen('soup');for(let i=1;i<TALES.soup.pages.length;i++)taleTurn(1);
  assert.equal(soup.gift,1);closePanel();given.length=0;taleStart();idle();assert.equal(given.length,1);assert.equal(soup.gift,2);
  taleStart();idle();assert.equal(given.length,1);

  // A thing taken along stands on the shelf at home.
  let kept=0;
  for(const id of TALE_KEEPS){
    const r=taleRow(id),j=TALES[id].traces.findIndex(t=>t[5]);assert.ok(j>=0,id+' has a keepsake');
    beside(r.p[j]);P.act=null;taleKeepTake(r,j);finish();assert.equal(T.keep[id],1);kept++;
    taleKeepTake(r,j);assert.ok(!P.act,'only once')
  }
  assert.equal(kept,8);
  assert.ok(nookMesh().startsWith('tale:nook/0/'));
  const home=taleCells(BL[G.home])[0];P.x=home.x+.5;P.y=home.y+.5;taleEye.b=-1;idle();
  assert.ok(nookMesh().startsWith('tale:nook/255/'),nookMesh());

  // Only known things are drawn, each at a real place.
  taleParts((id,x,y,a)=>assert.ok(/^tale:[a-z]/.test(id)&&[x,y,a].every(Number.isFinite),id),999);

  // The warm pot: five stops, further each time, and it knows its guest.
  fresh(420);
  const pot=G.ev.tales.pot,seenHomes=new Set();give('barley',9);
  for(let n=0;n<5;n++){
    assert.equal(pot.n,n);assert.ok(pot.b>=0);assert.ok(!seenHomes.has(pot.b),'a new house');seenHomes.add(pot.b);
    if(n){assert.equal(potHot(),null,'not at once');assert.ok(pot.at>G.T)}
    G.T=Math.max(G.T,pot.at);assert.ok(potHot());
    beside([pot.x,pot.y]);P.act=null;potOpen();assert.equal(PANEL,'talePot');
    {const v=TALE_POTS[n];assert.ok(panel.includes((n&&v[2]||v[0]).split('\n')[0]),'the note of stop '+n)}
    P.hun=20;const had=cnt('barley'),notes=given.length;potEat(true);finish();
    assert.ok(P.hun>60);assert.equal(cnt('barley'),had-1);assert.equal(pot.gave,n+1);
    assert.equal(given.length-notes,n===4?1:0)
  }
  assert.equal(T===G.ev.tales,false);assert.equal(G.ev.tales.far,1);assert.equal(potHot(),null);
  assert.equal(BL[[...seenHomes][4]].id,taleRow('dema').b,'the last one waits where the names were written');
  // Without giving, the notes only know that someone ate.
  fresh(420);G.ev.tales.pot.ate=1;assert.equal(potNote(),TALE_POTS[0][1]||TALE_POTS[0][0]);

  // Saved, closed and opened again: the same night.
  fresh(777);const S=G.ev.tales;taleRow('list').r=2;S.keep.list=2;S.pot.seen=2;saveGame();
  const before=JSON.stringify(S);{const kept=hasSave();G=null;loadGame(kept);sessionStart(false)}
  assert.equal(JSON.stringify(G.ev.tales),before);taleTick(1);assert.equal(taleEye.owner,G);
  // A journey begun before these stories existed receives them.
  delete G.ev.tales;taleStart();assert.equal(G.ev.tales.b.length,15);

  // Lamps across the river, the ending and the quiet places.
  taleRow('cradle').r=3;assert.equal(typeof taleFar(2,3),'string');
  G.ev.tales.far=1;assert.ok(taleFar(2,3).includes('데마'));
  assert.ok(taleEcho().includes('night-echo'));
  const keepLesson=lesson;lesson={};assert.equal(taleOn(),false);assert.equal(taleFar(2,3),'');lesson=keepLesson;
  // A short journey hurries the pot, a long one gives it time.
  fresh(5,'d40');assert.equal(potGap(),4);
  console.log('survival tales smoke: 15 houses, 6 towns, reading, shelf, pot, dreams, save')
}
const at=source.lastIndexOf('})();');
vm.runInNewContext(source.slice(0,at)+';('+tests+')();'+source.slice(at),shell,{filename:'game.js'});
