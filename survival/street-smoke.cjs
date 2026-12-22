/* node survival/street-smoke.cjs [worlds] — tracks, line of sight, motion, saves. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const saves = new Map();
const worlds = Number(process.argv[2]??12);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const dom = {window:{},document:{getElementById(){return null}},
  assert, console, performance, worlds, setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};
function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(4201);
  let tracks=0,events=0,attempts=0;
  for(let seed=1;seed<=worlds;seed++){
    setup={job:"scout",risk:"normal",trait:"plain",death:"legacy",view:seed%2?"quarter":"first"};
    newGame("d40",seed);
    const ev=G.ev,marks=streetTracks().map(p=>[p.x,p.y,p.fa]);
    assert(!ev.pup&&ev.emptyStreet.next>=2&&ev.emptyStreet.next<=4);
    const stable=BL.find(b=>b.ruin&&b.type==="stable");
    assert(stable);
    assert(marks.some(([x,y])=>x>=stable.x0-1&&x<stable.x1+2&&y>=stable.y0-1&&y<stable.y1+2),"stable tracks "+seed);
    assert(marks.length<=9&&marks.length%3===0);
    marks.forEach(([x,y])=>assert(streetClear(x|0,y|0)));
    streetSetup();
    assert.deepEqual(marks,streetTracks().map(p=>[p.x,p.y,p.fa]));
    tracks+=marks.length;
    EN=[];P.mv=2;
    const home=[P.x,P.y];
    streetPass(1);assert(!crossing);
    G.T=DAYMIN*(ev.emptyStreet.next-1)+T0;
    for(let i=0;i<20;i++)streetPass(.5);
    assert(!crossing,"spawned beside home");
    const rand=mulberry(seed*63);
    const before=packI(P.inv),fear=P.fear,fx=FX.length,nz=NZ.length;
    for(let i=0;i<100&&!crossing;i++){
      const x=2+Math.floor((MW-4)*rand()),y=2+Math.floor((MH-4)*rand());
      if(!streetClear(x,y)||hyp(x-home[0],y-home[1])<24)continue;
      P.x=x+.5;P.y=y+.5;P.fa=rand()*Math.PI*2;
      computeVis();streetPass(4.1);attempts++
    }
    if(!crossing)continue;
    events++;
    assert(!strayVisible(),"appeared inside the visible area");
    const delay=ev.emptyStreet.next-day();
    assert(delay>=5&&delay<=8);
    let visible=0;
    for(let i=0;i<520&&crossing;i++){
      const d=crossing;
      assert(streetClear(d.x|0,d.y|0)&&!hitsSolid(d.x,d.y,.2),"blocked path");
      if(strayVisible())visible++;
      streetPass(1/60)
    }
    assert(!crossing&&visible>0,"crossing must end after one pass");
    assert.deepEqual(packI(P.inv),before);assert.equal(P.fear,fear);
    assert.equal(NZ.length,nz);assert.equal(FX.length,fx);
    saveGame();let data=hasSave();loadGame(data);sessionStart(false);
    assert(!G.ev.pup&&G.ev.emptyStreet.next===ev.emptyStreet.next);
    P.mv=2;for(let j=0;j<35;j++)streetPass(5);
    assert(!crossing,"cooldown lost on save");
    caveEnter(false);streetPass(2);assert(!strayVisible());caveLeave()
  }
  assert(events>0);
  console.log({worlds,events,attempts,tracks})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
