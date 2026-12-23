/* The treasures each ending cannot do without: laid out, heard of, found, joined. */
const fs=require('fs'),vm=require('vm'),assert=require('assert').strict,{performance}=require('perf_hooks');
const source=fs.readFileSync(__dirname+'/game.js','utf8'),saves=new Map();
const shell={window:{},document:{getElementById(){return null}},assert,console,performance,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
// A phone held upright shows the game turned: only the game's own height counts, never the page's.
const css=fs.readFileSync(__dirname+'/game.css','utf8');
assert(!/@media[^{]*height/.test(css),'height rules must be @container');assert(/#sv \.treasure \.bt\{position:sticky/.test(css),'the way out of a found treasure stays in sight');
function tests(){
  let html='',said=[];
  showIntro=openMap=()=>{};toast=t=>said.push(t);say=()=>{};layer=(p,m)=>{PANEL=p;html=m};closePanel=()=>{PANEL=null};taleSay=t=>said.push(t);
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(77);setup={job:'scout',risk:'normal',trait:'plain',death:'legacy'};
  const fresh=(seed,mode='d40')=>{newGame(mode,seed);EN=[];PANEL=null;P.act=null;html='';said=[]};
  const complete=()=>{const a=P.act;assert(a);P.act=null;a.fn()};
  // Every ending has its things, each in a house of its own that can be walked to.
  for(const seed of [420,421,433]){
    fresh(seed);const K=keyState(),reach=markReach();
    assert.equal(Object.keys(K.at).length,KEYS.length,'all '+KEYS.length+' are laid out');
    const rooms=new Set();let zones=0;
    for(const k of KEYS){
      const p=K.at[k[0]],b=BL[p[3]];assert(b&&b.id!==G.home&&bid[I(p[0]|0,p[1]|0)]===b.id,k[0]);
      assert(reach[I(p[0]|0,p[1]|0)],k[0]+' can be reached');rooms.add(b.id);
      const x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2;if((townAt(x,y)||hamletAt(x,y)||{}).id===k[4])zones++;
      assert(k[5].length>30&&k[6].length>30&&KEY_MAKES[k[1]]&&KEY_ENDS[k[1]]);
    }
    assert.equal(rooms.size,KEYS.length);assert(zones>=11,'most lie where the rumour says '+zones);
    const same=JSON.stringify(K.at);fresh(seed);assert.equal(JSON.stringify(keyState().at),same,'the same seed hides them in the same place');
    saveGame();loadGame(hasSave());sessionStart(false);assert.equal(JSON.stringify(keyState().at),same)
  }
  fresh(420,'d7');assert.equal(Object.keys(keyState().at).length,6);assert(!keyState().at.horn&&keyIds('army').length===0);
  const home=BL[G.home];for(const id in keyState().at){const p=keyState().at[id];assert(hyp(p[0]-home.x0,p[1]-home.y0)<130,'a week stays near home '+id)}

  // Rumours: the lamp first, then the chosen way, once each, and a map pin.
  fresh(420);const K=keyState();
  G.T=DAYMIN+8*60;keyEye.t=0;keyTick(1);assert(K.tip.lamp&&K.day2);assert(said.some(t=>t.includes('어머니의 등잔')));
  assert.equal(keyPins().length,1);assert.equal(keyPins()[0].label,'어머니의 등잔');
  K.want='homestead';const heard=[keyRumour(),keyRumour(),keyRumour()];assert.deepEqual(heard.slice().sort(),['pulley','seedjar','share']);
  const told=new Set(['lamp',...heard]);for(let id;(id=keyRumour());){assert(!told.has(id));told.add(id)}
  assert.equal(told.size,KEYS.length);assert.equal(keyRumour(),null);
  finaleOpen();for(const e of ['escape','catacomb','homestead','mission','gospel','survive'])assert(html.includes(KEY_MAKES[e][0])&&html.includes(KEY_ENDS[e]),e);
  assert(html.includes('묵은 씨앗 항아리')&&html.includes('pin:seedjar'));

  // Guards stand there before the player does, and lifting it is heard.
  const at=K.at.share;P.x=at[0]+20;P.y=at[1];EN=[];keyEye.t=0;keyTick(1);assert.equal(at[4],1);assert(EN.length>=1);
  const count=EN.length;keyEye.t=0;keyTick(1);assert.equal(EN.length,count,'only once');
  function stand(id){
    const q=K.at[id];let best=null;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=(q[0]|0)+dx,y=(q[1]|0)+dy,k=I(x,y);if(bid[k]===q[3]&&!solid(k)&&(!best||hyp(dx,dy)<hyp(best[0]-q[0],best[1]-q[1])))best=[x+.5,y+.5]}
    P.x=best[0];P.y=best[1]
  }
  function find(id){EN=[];P.act=null;stand(id);assert.equal(keyHere(),id);const C=[];keyContext(C);assert(C.length===1);C[0].a[0].fn();complete();assert(keyHas(id));assert(html.includes(keyOf(id)[2])&&html.includes('treasure'));PANEL=null}
  find('share');assert(EN.length>=1&&EN.every(e=>e.s==='go'),'somebody comes running');assert(!keyHere());assert(keyPins().every(p=>p.label!==keyOf('share')[2]));

  // Joining them needs all of them, the house, and materials.
  P.inv=[];assert.equal(keyMakeWhy('homestead'),'아직 모자라요');find('seedjar');find('pulley');EN=[];
  assert.equal(keyMakeWhy('homestead'),'집에서 만들 수 있어요');
  const room=journeyRoom(BL[G.home]);P.x=room.x;P.y=room.y;assert.match(keyMakeWhy('homestead'),/판자|못/);
  give('plank',3);give('nails',4);assert.equal(keyMakeWhy('homestead'),'');assert(!keyMade('homestead'));
  const field=growYield(0,{id:'barley'});assert(keyMake('homestead'));complete();assert(keyMade('homestead')&&cnt('plank')===0&&cnt('nails')===0);
  assert(html.includes('첫 쟁기')&&html.includes('whole'));assert.equal(growYield(0,{id:'barley'}),field+1);
  assert(!keyMake('homestead'),'made once');

  // No ending without its own treasure.
  G.T=(sailDay()+1)*DAYMIN+600;P.inv=[];give('matzo',2);const load=voyageLoad();G.ev.voyage.found=3;
  waterCont();assert(!voyageLoad().ready&&!voyagePack());K.got.seal=K.got.chart=1;assert(keyFull('escape'));K.made.escape=1;
  const skin=give('skin',1);skin.c=3;assert(voyageLoad().ready);
  const cap=carryLimit(null);delete K.made.escape;assert.equal(carryLimit(null),cap-4);
  const m=G.ev.camp.crew[0]||G.ev.camp.arrivals[0];assert(m);const crew=G.ev.camp.crew;G.ev.camp.crew=[Object.assign({},m,{state:'home',ate:true,hp:90,trust:90,arrived:1})];
  assert.match(missionNeed(G.ev.camp.crew[0]),/꾸러미/);G.ev.camp.crew=crew;

  // The last morning waits for a light in the window.
  G.T=40*DAYMIN+T0+5;P.hp=100;P.x=room.x;P.y=room.y;EN=[];said=[];update(.02);assert(!G.over,'the days go on');assert(said.some(t=>t.includes('등불')));
  const said1=said.length;update(.02);assert.equal(said.filter(t=>t.includes('등불')).length,1,'said once a day');
  K.got.lamp=1;give('oil',3);PANEL=null;P.act=null;EN=[];P.bleed=0;P.hun=P.thi=80;P.fear=0;assert.equal(keyMakeWhy('survive'),'');assert(keyMake('survive'));complete();PANEL=null;
  update(.02);assert.equal(G.over,2);assert.equal(codexState().result,'survive');

  // The gospel is copied only when pen and cover are there.
  fresh(421);const c=codexState();c.found=15;G.T=40*DAYMIN+T0+5;P.x=c.home.x;P.y=c.home.y;codexLeave();assert(!P.act);
  keyState().made.gospel=1;codexLeave();assert(P.act);complete();assert(c.placed);EN=[];PANEL=null;update(.02);assert.equal(codexState().result,'gospel');

  // A journey from before the treasures gets them when it is opened again.
  fresh(422);G.T=26*DAYMIN;delete G.ev.keys;saveGame();loadGame(hasSave());sessionStart(false);
  assert(Object.keys(keyState().at).length>=12);assert.equal(Object.keys(keyState().tip).length,Object.keys(keyState().at).length,'late journeys hear of all');
  console.log('Keys OK: 17 treasures on 3 lands, rumours, guards, joining, six endings that ask for them, old journeys')
}
vm.runInNewContext(source.replace(/\nwindow\.__sv=/,'\n('+tests.toString()+')();\nwindow.__sv='),shell);
