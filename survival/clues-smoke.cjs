'use strict';
// Stories that lead somewhere: what is read opens a place, a task or a piece
// of knowledge, signs in a house go on outside, and the fourth bell calls home.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2)),saves=new Map();
let now=1000;
const shell={window:{},document:{getElementById(){return null}},console,performance:{now:()=>now},setTimeout(){},clearTimeout(){},assert,
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},pass:ms=>{now+=ms}};
function tests(){
  const said=[],given=[],cards=[],toasts=[];let panel='';
  showIntro=say=openMap=()=>{};toast=t=>toasts.push(t);OPT.snd=0;OPT.tipDone=1;OPT.navLearned=1;
  taleSay=text=>{said.push(text);taleEye.line=performance.now()+100};sfx=()=>{};foleyPlay=()=>{};
  chapterCard=(a,b)=>cards.push(a+' '+b);layer=(kind,html)=>{PANEL=kind;panel=html};closePanel=()=>{PANEL='';panel=''};
  const gift=trailGift;trailGift=list=>{given.push(list);return gift(list)};
  const fresh=(seed)=>{setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};newGame('d40',seed);STATE='play';EN.length=0;closePanel();said.length=given.length=cards.length=0};
  const idle=(n=4)=>{EN.length=0;P.act=null;P.sleep=0;for(let i=0;i<n;i++){pass(700);taleTick(.3)}};
  const finish=()=>{const a=P.act;P.act=null;assert.ok(a,'an action was started');a.fn.call(null)};
  const read=id=>{const r=taleRow(id);assert.ok(r,id);r.r=0;r.gift=0;taleDone(r,TALES[id]);r.gift=2;taleEye.end=null;taleEye.b=-1};
  const go=q=>{P.x=q[0];P.y=q[1]};
  const labels=()=>{const C=[];taleContext(C);return C.flatMap(c=>c.a)};
  const press=lb=>{const a=labels().find(a=>a.lb===lb);assert.ok(a&&a.fn,'can do: '+lb+' / '+labels().map(a=>a.lb));a.fn();finish()};
  const hourTo=(h)=>{const d=Math.floor(G.T/DAYMIN);G.T=(G.T%DAYMIN<h*60?d:d+1)*DAYMIN+h*60};
  const wide=LAND===2;

  // Words.
  const lines=[];
  for(const id of CLUE_IDS){
    const d=CLUES[id];assert.ok(d.n&&d.hint&&d.done&&d.fact,id);lines.push(d.hint,d.done,d.fact);
    for(const s of [d.hint,d.done,d.fact])assert.ok(s.length<=48,id+' '+s.length+' '+s);
    for(const t of d.from)assert.ok(TALES[t],id+' from '+t);
    for(const [i,n] of d.gift||[])assert.ok(IT[i]&&n>0&&n<12,id+i)
  }
  assert.equal(new Set(lines).size,lines.length);assert.ok(CLUE_IDS.length>=14);
  for(const id of TALE_KEEPS)for(const [i,n] of CLUE_HOME[id][1])assert.ok(IT[i]&&n);
  for(const s of CLUE_STASH)for(const [i,n] of s[1])assert.ok(IT[i]&&n);
  for(const k in CLUE_MESH)assert.ok(CLUE_TRAIL[CLUE_MESH[k]],k);

  // Places exist on several maps, outdoors and within walking reach.
  for(const seed of [11,420,3333,90001]){
    fresh(seed);const T=G.ev.tales;assert.deepEqual(Object.keys(T.clue),[]);
    const home=taleCells(BL[G.home])[0],from=I(home.x,home.y);
    const L=Object.values(taleEye.leads);assert.ok(L.length>=(wide?9:5),'trails '+seed+' '+L.length);
    for(const l of L){
      assert.ok(l.p.length>=7&&l.p.length<=13);
      l.p.forEach((q,i)=>{const k=I(q[0]|0,q[1]|0);assert.ok(!st[k]&&bid[k]<0&&fl[k]!==WATER,'the trail lies on open ground');if(i)assert.ok(hyp(q[0]-l.p[i-1][0],q[1]-l.p[i-1][1])<1.6)})
    }
    for(const id of CLUE_IDS){
      const c={},ok=cluePlace(id,c);if(!CLUES[id].from.every(taleRow)&&id!=='bell')continue;
      assert.ok(ok||id==='thread'&&!wide,seed+' place for '+id);
      if(c.q&&['signal','cave','seed'].includes(id)){const k=I(c.q[0]|0,c.q[1]|0);assert.ok(!st[k]&&bid[k]<0);assert.ok(journeyRoute(from,k,true),id+' can be reached')}
    }
    const first=JSON.stringify(taleEye.leads);taleStart();assert.equal(JSON.stringify(taleEye.leads),first)
  }

  // A sign, the trail, the bundle, and the way to the next story.
  fresh(420);{
    const T=G.ev.tales,b=Object.keys(taleEye.leads)[0],l=taleEye.leads[b],r=taleEye.rows[b],spot=r?r.p[l.i]:taleEye.signs[b][l.i].p;
    if(r)r.in=1;go(spot);taleEye.b=-1;idle(12);assert.equal(T.lead[b],1);assert.ok(said.some(t=>t.includes(CLUE_TRAIL[l.k][1])));
    // Seen from the street as well.
    const o=Object.keys(taleEye.leads)[1];go(taleEye.leads[o].p[1]);taleEye.b=-1;idle(6);assert.equal(T.lead[o],1);
    go(l.p.at(-1));press('숨겨 둔 꾸러미 풀기');assert.equal(T.lead[b],2);assert.equal(given.length,1);
    assert.equal(T.tip.length,1);assert.ok(said.at(-1).includes(taleAddress(taleRow(T.tip[0]))));
    assert.ok(cluePins().some(p=>p.id==='tip'));assert.ok(!labels().some(a=>a.lb==='숨겨 둔 꾸러미 풀기'),'only once');
    taleBook();assert.ok(panel.includes('남긴 말'));closePanel();
    read(T.tip[0]);assert.ok(!cluePins().some(p=>p.id==='tip'),'read is known')
  }

  // The lamp by the water.
  fresh(420);{
    const T=G.ev.tales;read('fisher');assert.ok(clueLive('signal'));idle();assert.ok(said.includes(CLUES.signal.hint));
    const c=clueOf('signal');assert.ok(cluePins().some(p=>p.id==='signal'));
    go(c.q);hourTo(12);assert.ok(labels().some(a=>a.lb==='밤에 다시 올 곳'&&!a.fn));
    hourTo(23);P.lampOn=0;assert.ok(labels().some(a=>a.lb==='등불을 들어야 보여요'));
    lightR=()=>5;press('등불 흔들기');assert.equal(c.d,day());assert.equal(cards.at(-1),'이어졌다 강 건너의 대답');assert.ok(!cluePins().some(p=>p.id==='signal'));lightR=()=>0
  }
  // Two stories make one place; one alone is not enough.
  if(wide){
    read('midwife');assert.equal(clueOf('cave'),null);read('shep');assert.equal(landPlace(clueOf('cave').q[0]|0,clueOf('cave').q[1]|0),'바위 산지');
    go(clueOf('cave').q);press('굴 안을 살피기');assert.ok(clueOf('cave').d)
  }
  // Seed: sown, four days, reaped.
  read('farm');go(clueOf('seed').q);press('아모스의 이삭 뿌리기');assert.equal(clueHands().length,0);assert.ok(!cluePins().some(p=>p.id==='seed'));
  taleBook();assert.ok(panel.includes('자라고 있다'));closePanel();G.T+=4*DAYMIN;assert.ok(cluePins().some(p=>p.id==='seed'));press('이삭 거두기');assert.ok(clueOf('seed').d);
  // The sapling at home, never in the way.
  if(taleRow('trees')){
    read('trees');
    const B=BL[G.home];let q=null;
    for(let y=B.y0-8;y<=B.y1+8&&!q;y++)for(let x=B.x0-8;x<=B.x1+8&&!q;x++){if(!inb(x,y)||st[I(x,y)]||bid[I(x,y)]>=0)continue;P.x=x+.5;P.y=y+.5;q=clueYard()}
    assert.ok(q,'room for a tree');const n=OB.length;press('묘목 심기');assert.equal(OB.length,n+1);assert.equal(OB.at(-1).t,'ftree');assert.ok(OB.at(-1).rp>G.T);assert.ok(clueOf('tree').d)
  }
  // Half the honey comes back, all of it does not.
  if(taleRow('bees')){
    read('bees');
    const c=clueOf('hive');go(c.q);press('꿀 반만 뜨기');assert.ok(c.d&&!c.end);assert.ok(!labels().some(a=>a.lb.startsWith('꿀')));
    G.T+=4*DAYMIN+1;press('꿀 반만 뜨기');G.T+=4*DAYMIN+1;press('꿀 모두 뜨기');G.T+=9*DAYMIN;assert.ok(c.end&&!labels().some(a=>a.lb.startsWith('꿀')))
  }
  if(wide){
    // The ledger burns only beside a fire, and the informers stay away.
    read('customs');const o=OB.find(o=>o.t==='oven');assert.ok(!labels().some(a=>a.lb==='요안의 장부 태우기'));
    const fire=clueFire;clueFire=()=>o;press('요안의 장부 태우기');clueFire=fire;assert.ok(G.ev.spies.next>=G.T+4*DAYMIN-1);
    // Water for whoever comes: the informer sends them elsewhere, once.
    read('well');const w=clueOf('well');go([w.q[0]+1,w.q[1]]);press('물 한 그릇 떠 두기');assert.equal(w.cup,1);
    let sent=0;const sp=searchParty,ss=streetSpot;searchParty=(x,y,m,quiet)=>{sent=quiet?1:2};streetSpot=()=>[P.x+30,P.y];
    informerTell({x:P.x,y:P.y,job:'run'});assert.equal(sent,1);assert.ok(w.d&&!w.cup);sent=0;informerTell({x:P.x,y:P.y,job:'run'});assert.equal(sent,2);searchParty=sp;streetSpot=ss
  }
  // Knowing is enough for these.
  if(wide){
    read('jail');assert.ok(clueLive('keys'));
    let k=-1;for(let i=0;i<NT&&k<0;i++)if(st[i]===DOOR&&!bhp[i])k=i;
    lck[k]=1;const near=lootReach,see=los;lootReach=()=>true;los=()=>true;const dc=doorCommand(k);assert.ok(dc.lb.includes('열쇠'));
    P.act=null;dc.fn();assert.ok(P.act.d<2);finish();lootReach=near;los=see;assert.equal(lck[k],0);assert.ok(clueOf('keys').d);
    read('blunt');P.eq.off=null;const t=walledTowns.find(t=>t.id==='sea');
    const hit=(x,y)=>{P.x=x;P.y=y;P.hp=100;P.guardT=0;P.act=null;hurtP({t:'legion',x:x+1,y,cd:0});return 100-P.hp};
    const inSea=hit(t.cx,t.cy),away=hit(BL[G.home].x0-3,BL[G.home].y0-3);assert.ok(inSea>0&&inSea<away*.6,inSea+' '+away);assert.ok(clueOf('blunt').d);
    P.hp=100;P.grabT=P.hurtT=P.guardT=0;P.bleed=0;
    // Bread the evening before a search.
    read('wall');const sd=searchDay;searchDay=()=>true;const g0=GI.length;clueHour(18,day());searchDay=sd;assert.ok(GI.length>g0);idle(24);assert.ok(clueOf('bread').d);
    // The watchman who sees a lamp.
    read('quiet');const c=clueOf('quiet');hourTo(23);lightR=()=>5;for(let i=0;i<120;i++)taleTick(.3);assert.ok(c.lit>=18);const g1=GI.length;clueHour(6,day()+1);assert.ok(GI.length>g1&&c.lit===0);idle(24);assert.ok(c.d);lightR=()=>0;
    const g2=GI.length;c.lit=99;clueHour(6,day()+1);assert.equal(GI.length,g2,'not every morning')
  }
  // A name called at night.
  read('dema');read('hadad');assert.ok(clueLive('name'));{const B=BL[G.home];let door=0;for(let y=B.y0;y<=B.y1;y++)for(let x=B.x0;x<=B.x1;x++)if(isDoorish(st[I(x,y)])&&vigilStoop(I(x,y)))door=I(x,y);assert.ok(door&&clueKnock({c:door}));assert.ok(clueOf('name').d)}
  if(wide){
    read('belts');const c=clueOf('thread');assert.equal(new Set(c.three.map(t=>t[0])).size,3);
    c.three.forEach((t,i)=>{assert.equal(bid[I(t[1]|0,t[2]|0)],t[0]);go([t[1],t[2]]);press('노란 실 꾸러미 풀기');assert.equal(!!c.d,i===2)})
  }
  // One clue leads to another: the two in the gaol, and at last the bell.
  if(wide){read('tower');read('smithy');assert.ok(clueOf('two'));for(let i=0;i<8;i++)idle();assert.ok(clueOf('two').d,'known at once');for(let i=0;i<4;i++)idle()}
  else read('tower');
  assert.equal(clueNeed(),wide?6:Math.min(6,clueNeed()));assert.ok(clueCount()>=clueNeed());assert.ok(clueLive('bell'),'the fourth bell');
  go(clueOf('bell').q);{const q=clueOf('bell').q;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){P.x=q[0]+d[0];P.y=q[1]+d[1];if(!st[I(P.x|0,P.y|0)]&&lootReach(q[0],q[1],2.2))break}}
  press('넷째 종 치기');assert.ok(clueOf('bell').d);assert.equal(taleEye.tolls.length,4);assert.ok(taleEcho().includes('넷째 종'));
  G.ev.tales.keep={cradle:2,soup:1,letter:3};const g3=GI.length;clueHour(6,day());assert.equal(G.ev.tales.keep.cradle,4);assert.ok(GI.length>g3);
  clueHour(6,day());clueHour(6,day());assert.equal(G.ev.tales.keep.soup,4);assert.equal(G.ev.tales.keep.letter,3);for(let i=0;i<9;i++)idle();assert.ok(said.includes(CLUE_HOME.cradle[0]));
  taleBook();assert.ok(panel.includes('이어진 것 '+CLUE_IDS.filter(id=>clueOf(id)&&clueOf(id).d).length));closePanel();

  // Every shape is known, and all is kept in the save.
  const shapes=new Set();taleParts((id,x,y,a)=>{shapes.add(id.split('/')[0]);assert.ok([x,y,a].every(Number.isFinite),id)},999);
  for(const s of ['tale:trail','tale:furrow'].concat(wide?['tale:den']:[]))assert.ok(shapes.has(s),s);
  saveGame();const before=JSON.stringify(G.ev.tales),kept=hasSave();G=null;loadGame(kept);sessionStart(false);assert.equal(JSON.stringify(G.ev.tales),before);

  // A journey that had already read some of it learns where it leads.
  fresh(777);for(const id of ['fisher','farm'])taleRow(id).r=2;delete G.ev.tales.clue;delete G.ev.tales.wake;delete G.ev.tales.lead;delete G.ev.tales.tip;taleStart();
  assert.ok(clueLive('signal')&&clueLive('seed'));assert.equal(G.ev.tales.wake.length,1);idle();assert.ok(said.some(t=>t.includes('단서')));
  console.log('survival clues smoke: '+CLUE_IDS.length+' clues, trails, tips, payoffs, fourth bell, save')
}
const at=source.lastIndexOf('})();');
vm.runInNewContext(source.slice(0,at)+';('+tests+')();'+source.slice(at),shell,{filename:'game.js'});
