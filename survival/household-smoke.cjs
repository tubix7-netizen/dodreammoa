/* node survival/household-smoke.cjs — the three notes, sleep and a return visit. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(426);
  var panel="";
  layer=(k,html)=>{PANEL=k;panel=html};
  function finish(){const a=P.act;assert(a);P.act=null;a.fn()}
  function restore(){
    saveGame();assert(!window.__svSaveErr);
    loadGame(hasSave());sessionStart(false);PANEL=null;EN=[];
  }
  function visit(){
    for(let o of OB){
      if(!BL[o.b]||o.b===G.home||BL[o.b].type!=='house'||!o.inv?.length||o.srch||o.fort||!['shelf','jar','table','chest'].includes(o.t))continue;
      if((G.ev.bundles||[]).some(q=>q.b===o.b))continue;
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
        let k=I(o.x+a,o.y+b);
        if(solid(k)||bid[k]!==o.b)continue;
        Object.assign(P,{x:o.x+a+.5,y:o.y+b+.5});return o
      }
    }
  }
  function find(){
    const o=visit();assert(o);assert(nearConts().includes(o));
    lootSearch(o,true);finish();goodsClear();
    const q=houseBundle();assert(q&&bundleNear(q));assert.equal(q.b,o.b);
    findCtx();assert(nearActions.some(a=>a.fn===nightBook));
    nightBook();assert.match(panel,/그대로 두기/);assert.match(panel,/꺼내기/);
    return q
  }
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy'};
  newGame('d40',420);P.eq.back=give('pack');
  EN=[];P.inv=P.eq.back?[P.eq.back]:[];P.act=null;PANEL=null;
  let q=find();
  assert.equal(bundleDay(q),3);
  bundleAction("take");cancelAct();assert.equal(cnt("matzo"),0);
  nightBook();bundleAction("take");P.x+=3;finish();P.x-=3;
  assert.equal(q.status,"untouched");assert.equal(cnt("matzo"),0);
  give('log',40);nightBook();bundleAction("take");assert(!P.act);
  P.inv=[P.eq.back];nightBook();bundleAction("take");finish();
  assert.equal(cnt("matzo"),1);assert.equal(bundleRest(),2);
  restore();q=houseBundle();
  nightBook();bundleAction("take");assert(!P.act);
  P.awake=900;P.sleep=true;restTick(60);P.sleep=false;
  assert.equal(P.awake,780);take('matzo',1);
  give('bread',1,{sp:G.T-1});bundleAction('pay');assert(!P.act);
  give('bread',1,{sp:G.T+500});bundleAction('pay');finish();
  assert.equal(cnt('bread'),1);assert(spoiled(P.inv.find(it=>it.id==='bread')));
  assert.equal(q.status,'paid');assert.equal(bundleRest(),3);
  G.T=q.due;caveEnter(false);bundleResolve();assert(q.closed);nightBook();
  assert(!q.read);assert.match(panel,/지상 계단/);
  const x=q.x|0,y=q.y|0;caveLeave();const near=[[-1,0],[1,0],[0,1],[0,-1]].find(d=>!solid(I(x+d[0],y+d[1]))&&bid[I(x+d[0],y+d[1])]===q.b);
  P.x=x+near[0]+.5;P.y=y+near[1]+.5;nightBook();
  assert(q.read);assert(panel.includes(BUNDLE_STORIES[0].paid));
  restore();assert(houseBundle().read);
  const old=visit();assert.equal(bundleFind(old),"");
  G.T=4*DAYMIN+480;q=find();assert.equal(q.story,1);
  bundleAction("take");finish();assert.equal(cnt('bandage'),1);
  G.T+=DAYMIN;assert.equal(bundleRest(),3);
  G.T=q.due-1;nightBook();bundleAction('pay');G.T=q.due;finish();
  assert.equal(cnt('bandage'),1);assert.equal(q.status,'borrow');
  nightBook();assert(panel.includes(BUNDLE_STORIES[1].gone));assert(nightEcho().includes(BUNDLE_STORIES[1].gone));
  closePanel();G.T=8*DAYMIN+480;q=find();assert.equal(q.story,2);
  bundleAction("leave");bundleAction("take");assert(!P.act);assert.equal(cnt('oil'),0);
  G.T=q.due;bundleResolve();nightBook();assert(panel.includes(BUNDLE_STORIES[2].kept));
  restore();assert.equal(G.ev.bundles.length,3);assert.equal(houseBundle().status,'left');
  console.log("Households passed. Three discoveries, interrupted and overweight loans, sleep cost, fresh replacement, missed deadlines, cave, save and epilogue.");
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
