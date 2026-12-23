'use strict';
// The night of the three bells and the people who stayed: forty-one buildings
// with a story, three things carried from one to another, the warm pot of the
// one who goes ahead, the shelf at home, the dreams and the named lamps.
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
  assert.equal(TALE_IDS.length,41);const wide=LAND===2,whole=wide?41:18;
  const facts=new Set();
  for(const id of TALE_IDS){
    const d=TALES[id];
    for(const key of ['title','at','bell','kind','book','enter','fact','end','dream'])assert.ok(d[key]!=null&&d[key]!=='',id+' has '+key);
    assert.ok(d.pages.length>=2&&d.pages.length<=6,id+' pages');
    for(const page of d.pages){assert.ok(page.split('\n').length<=5,id+' page fits');for(const line of page.split('\n'))assert.ok(line.length<=30,id+' line fits: '+line)}
    for(const key of ['enter','end','dream'])assert.ok(d[key].length<=46,id+' '+key);
    assert.ok(TALE_BELLS[d.bell]);assert.equal(!d.zone,d.bell<3,id+' belongs to a place or to the night');
    assert.ok(!/[\u{1F000}-\u{1FAFF}]/u.test(JSON.stringify(d)),'no emoji');
    assert.ok(!facts.has(d.fact));facts.add(d.fact);
    for(const [item,n] of d.gift)assert.ok(IT[item]&&n>0&&n<=12,id+' gift '+item+n);
    assert.ok(d.traces.length>=2);
    for(const t of d.traces)assert.ok(!t[4]||TALE_FOLEY[t[4]],id+' sound '+t[4])
  }
  assert.deepEqual([...new Set(TALE_IDS.map(id=>TALES[id].bell))].sort(),[0,1,2,3,4,5]);
  assert.equal(new Set(TALE_IDS.map(id=>TALES[id].title)).size,41);assert.equal(new Set(TALE_IDS.map(id=>TALES[id].dream)).size,41);

  // Places: every story in its own building, in one room, and no way blocked.
  for(const seed of [11,222,3333,777777,42,90001]){
    fresh(seed);const T=G.ev.tales,homes=new Set();
    assert.ok(T.b.length>=whole-1&&T.b.length<=whole,'the stories found their buildings: '+seed+' '+T.b.length+' '+TALE_IDS.filter(id=>!T.b.some(r=>r.t===id)));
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
  assert.equal(row.r,day());assert(P.fear<=50-(def.calm||8)&&P.fear>30,'reading calms '+P.fear);assert.deepEqual([...T.dream],['cradle']);
  assert.ok(panel.includes('곁에 남겨 둔 것'));assert.equal(given.length,0,'the gift waits for the last page to close');
  taleTurn(1);assert.equal(PANEL,'');idle();
  assert.equal(given.length,1);assert.ok(said.includes(def.end));
  taleOpen('cradle');for(let i=0;i<def.pages.length;i++)taleTurn(1);idle();
  assert.equal(given.length,1,'one gift');assert.deepEqual([...T.dream],['cradle'],'one dream');
  taleBook();assert.ok(panel.includes(def.fact)&&panel.includes('1 / '+T.b.length));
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

  // Every settlement tells its own, and nothing stands where it makes no sense.
  if(wide)for(const seed of [5,420,9001]){
    fresh(seed);
    for(const r of G.ev.tales.b){
      const d=TALES[r.t],b=BL[r.b],x=(b.x0+b.x1+1)/2,y=(b.y0+b.y1+1)/2,town=townAt(x,y);
      if(d.zone==='sea'||d.zone==='fort')assert.equal(town&&town.id,d.zone,r.t);
      else if(d.zone)assert.ok(!town||town===walledTowns[0],r.t+' is outside the garrison towns');
      else if(d.at==='house')assert.equal(town,walledTowns[0],r.t+' heard the bell');
      assert.ok(/ ?(집|창고|세관|병영|망대|여관|병기고|대장간|목공소|회당|농가|오두막)$/.test(taleAddress(r)),taleAddress(r))
    }
    // Something to read is never far from the first home.
    const h=BL[G.home],near=G.ev.tales.b.filter(r=>hyp(BL[r.b].x0-h.x0,BL[r.b].y0-h.y0)<45);assert.ok(near.length>=3,'stories near home: '+near.length)
  }

  // A thing left in one story is waited for in another.
  assert.deepEqual(Object.keys(TALE_BRING).sort(),['bowls','limp','mother']);
  if(wide){
    fresh(420);const U=G.ev.tales;
    for(const id of Object.keys(TALE_BRING)){
      const d=TALE_BRING[id],src=taleRow(d.from),to=taleRow(id),j=TALES[d.from].traces.findIndex(t=>t[5]);
      assert.ok(src&&to&&j>=0&&!TALE_KEEPS.includes(d.from));assert.ok(!taleErrands().some(e=>e.id===id));
      for(const [item,n] of d.gift)assert.ok(IT[item]&&n>0&&n<=12);
      beside(taleRecordAt(to));taleBringTo(to);assert.ok(!P.act,'nothing to bring yet');
      beside(src.p[j]);P.act=null;taleKeepTake(src,j);finish();
      const e=taleErrands().find(e=>e.id===id);assert.ok(e&&said.at(-1).includes(taleAddress(to)),'the way is known');
      taleBook();assert.ok(panel.includes('전할 것')&&panel.includes(taleAddress(to)));closePanel();
      const home=taleCells(BL[G.home])[0];P.x=home.x+.5;P.y=home.y+.5;taleEye.b=-1;idle();assert.equal(U.keep[d.from],1,'it does not go on the shelf');
      beside(taleRecordAt(to));const C=[];taleContext(C);assert.ok(C.some(c=>c.a[0].lb.endsWith('놓아 두기')));
      const notes=given.length;taleBringTo(to);finish();
      assert.equal(U.keep[d.from],3);assert.equal(given.length,notes+1);assert.ok(!taleErrands().some(e=>e.id===id));
      taleBringTo(to);assert.ok(!P.act,'only once');
      const s=U.sent[id];assert.equal(bid[I(s[1]|0,s[2]|0)],to.b);
      const drawn=()=>{const all=[];taleParts(x=>all.push(x),999);return all};
      assert.ok(drawn().includes('tale:'+d.show[0]));
      to.in=1;to.s=255;taleEye.b=-1;said.length=0;idle();assert.ok(!said.includes(d.later),'not at once');
      G.T+=DAYMIN;taleEye.b=-1;idle();idle();assert.ok(said.includes(d.later),id+' answers');assert.ok(drawn().includes('tale:'+d.show[1]));
      said.length=0;taleEye.b=-1;idle();idle();assert.ok(!said.includes(d.later),'said once')
    }
    saveGame();const was=JSON.stringify(U.sent),kept=hasSave();G=null;loadGame(kept);sessionStart(false);assert.equal(JSON.stringify(G.ev.tales.sent),was)
  }

  // A journey saved with the first fifteen meets the others in unentered houses.
  fresh(31);{
    const V=G.ev.tales;V.b=V.b.filter(r=>!TALES[r.t].zone);V.v=1;delete V.sent;const old=JSON.stringify(V.b),closed=V.b.map(r=>r.b);
    const met=taleHomes().find(b=>b.type==='house'&&!closed.includes(b.id));for(const c of taleCells(met))seen[c.k]=1;
    taleStart();const now=G.ev.tales;
    assert.equal(JSON.stringify(now.b.filter(r=>!TALES[r.t].zone)),old,'what was there stays');
    assert.ok(now.b.length>15);assert.ok(!now.b.some(r=>r.b===met.id),'a known house does not change');assert.equal(new Set(now.b.map(r=>r.b)).size,now.b.length);
    const again=JSON.stringify(now.b);taleStart();assert.equal(JSON.stringify(G.ev.tales.b),again)
  }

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
  delete G.ev.tales;taleStart();assert.ok(G.ev.tales.b.length>=whole-1);

  // Lamps across the river, the ending and the quiet places.
  taleRow('cradle').r=3;assert.equal(typeof taleFar(2,3),'string');
  G.ev.tales.far=1;assert.ok(taleFar(2,3).includes('데마'));
  assert.ok(taleEcho().includes('night-echo'));
  const keepLesson=lesson;lesson={};assert.equal(taleOn(),false);assert.equal(taleFar(2,3),'');lesson=keepLesson;
  // A short journey hurries the pot, a long one gives it time.
  fresh(5,'d40');assert.equal(potGap(),4);
  console.log('survival tales smoke: 41 stories, 6 countries, reading, bringing, shelf, pot, dreams, save')
}
const at=source.lastIndexOf('})();');
vm.runInNewContext(source.slice(0,at)+';('+tests+')();'+source.slice(at),shell,{filename:'game.js'});
