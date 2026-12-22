/* Run with node survival/belt-smoke.cjs. Only the simulation is exercised here.
   Inject the tests inside the closure so no extra runtime API is needed. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const saves = new Map();
const source = fs.readFileSync(path.join(__dirname, "game.js"), "utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const dom = {window: {}, document: {getElementById(){return null}}, performance, assert, console,
  localStorage: {getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
  setTimeout(){},clearTimeout(){}};
function tests(){
  showIntro=toast=say=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(83);newGame('d7',501);
  const orig=['skin','axe','bandage','stone','bread','lamp'];
  P.hot=orig.slice();give("stone",4);give("axe",1);give("lamp",1);give("bread",1);give("fig",3);give("staff",1);give("bandage",1);
  assert.deepEqual(P.hot,orig);
  assert(beltSet(1,"bread"));assert.deepEqual(P.hot,['skin','bread','bandage','stone','axe','lamp']);
  assert(beltSet(2,"staff"));assert.deepEqual(P.hot,['skin','bread','staff','stone','axe','lamp']);
  assert(beltSet(3,null));assert(beltSet(3,"axe"));assert.deepEqual(P.hot,['skin','bread','staff','axe',null,'lamp']);
  assert(!beltSet(-1,"staff"));assert(!beltSet(2,'unknown'));assert(!beltSet(6,"axe"));
  autoHot("staff");assert.equal(P.hot[4],null);
  autoHot("bandage");assert.equal(P.hot[4],"bandage");
  saveGame();const sv=hasSave();sv.p.hot=['skin','axe','bad','skin',null,'lamp','bread'];loadGame(sv);
  assert.deepEqual(P.hot,['skin','axe',null,null,null,'lamp']);
  P.inv=[{id:'bread',sp:G.T-1,n:3},{id:'skin',bad:2,c:3}];P.hot=['bread','skin',null,null,null,null];PANEL=null;
  assert(beltStack("bread").unsafe);assert(beltStack("skin").unsafe);
  let food=null,drink=null;eatIt=it=>food=it;drinkIt=it=>drink=it;hud=()=>{};
  useHot(0);useHot(1);assert.equal(food,null);assert.equal(drink,null);
  P.inv.push({id:'bread',sp:G.T+55,n:1},{id:'bread',sp:G.T+3,n:1},{id:'skin',c:2},{id:'skin',c:1});
  assert.equal(beltStack('bread').amount,2);assert.equal(beltStack('skin').amount,3);
  useHot(0);useHot(1);assert.equal(food,P.inv[3]);assert.equal(drink,P.inv[4]);
  // A phone shows five slots; the sixth binding moves into a gap or waits.
  {
    const keep=P.hot.slice(),was=ROOT;ROOT={classList:{contains:c=>c==='touch'}};
    assert.equal(beltSlots(),5);
    P.hot=['skin',null,'staff','axe',null,'lamp'];beltFit();assert.deepEqual(P.hot,['skin','lamp','staff','axe',null,null]);
    P.hot=['skin','bread','staff','axe','stone','lamp'];beltFit();assert.deepEqual(P.hot,['skin','bread','staff','axe','stone','lamp']);
    assert.equal((beltButtons().match(/data-a="hot"/g)||[]).length,5);
    P.hot=['skin','bread','staff','axe','stone',null];autoHot('bandage');assert.equal(P.hot[5],null,'nothing hides in an unseen slot');
    ROOT=was;assert.equal(beltSlots(),6);P.hot=keep
  }
  assert(!beltAllowed("fish"));
  console.log("Belt passed. Swaps, full replacement, autoHot, legacy migration, freshness, raw food, safe sip counts.");
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),dom);
