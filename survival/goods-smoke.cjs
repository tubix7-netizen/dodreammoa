// Finds differ by place, each of them is of some use, and every tool in the
// hand has strokes of its own.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"game.js"),"utf8");
const env={window:{},document:{getElementById:()=>null},setTimeout(){},clearTimeout(){},assert,console,performance};
function tests(){
  // Pictures, both on the ground and in the pack.
  Object.keys(goodsShape).forEach(id=>assert(IT[id],id));
  const tables=Object.keys(GOODS).flatMap(k=>GOODS[k].map(e=>e[0])),found=new Set(tables);
  found.forEach(id=>{assert(IT[id],id);assert(INV_ART[id],"art "+id);assert(groundPaint[id],"ground "+id);assert(goodsShape[id]||IT[id].c==="w","model "+id)});
  Object.keys(GOODS_AT).forEach(k=>assert(!GOODS_AT[k]||GOODS[GOODS_AT[k][0]],k));
  // Recipes name real goods, and no find is only weight.
  const used=new Set();
  RC.forEach(r=>{const req=r.id==="campfire"?[["log",1],["charcoal",2]]:r.req;assert(IT[r.id]||r.place,r.id);if(r.tool){assert(IT[r.tool],r.tool);used.add(r.tool)}req.forEach(e=>{assert(e[0]==="water"||IT[e[0]],e[0]);used.add(e[0])})});
  found.forEach(id=>assert(used.has(id)||/[fhwa]/.test(IT[id].c)||["candle","whetstone","bell"].includes(id),"no use for "+id));
  // Three different blows can be read for each melee tool.
  Object.keys(weaponForms).forEach(id=>{assert(IT[id],id);assert(actorTools.includes(id),id);assert(MOVES[id],id);weaponForms[id].forEach(name=>{
    for(let p=0;p<.93;p+=.03){const f=formAt(name,p,.34);assert(f&&f.row>=120&&f.row<160&&Number.isFinite(f.yaw+f.pitch+f.slide+f.bend),id+" "+name);assert(actorSockets[f.row],"pins "+f.row)}
    assert.equal(formAt(name,.96,.34),null)})});
  Object.keys(IT).filter(id=>IT[id].c==="w"&&!IT[id].rngd).forEach(id=>assert(actorTools.includes(id)&&MOVES[id],id));
  assert(new Set(Object.keys(weaponForms).map(id=>weaponForms[id].join()+MOVES[id].join())).size===Object.keys(weaponForms).length);
  // Small goods.
  STATE="play";PANEL=null;G=newG(420,"d40");P=newPlayer(10.5,10.5);P.inv=[];
  const lamp=addTo(P.inv,"lamp",1);lamp.c=20;candleIt(addTo(P.inv,"candle",1));assert.equal(lamp.c,65);assert(!cnt("candle"));
  P.eq.main=addTo(P.inv,"axe",1);P.eq.main.c=10;const whet=addTo(P.inv,"whetstone",1);whetIt(whet);assert.equal(P.eq.main.c,Math.round(10+IT.axe.dur*.45));assert.equal(whet.c,2);
  const old=unpackI([["shovel",1]])[0];assert.equal(old.c,IT.shovel.dur);
  // A flail makes flour where there is no mill, a harpoon counts as a tool.
  const thresh=RC.find(r=>r.tool==="flail");addTo(P.inv,"barley",2);assert(!canCraft(thresh));addTo(P.inv,"flail",1);assert(canCraft(thresh));
  // What a place holds: many kinds, and shepherds do not keep a smith's coal.
  function draw(k){const r=mulberry(7),s=new Set();for(let i=0;i<400;i++)s.add(goodsRoll(GOODS[k],r)[0]);return s}
  assert(draw("kitchen").size>=16&&draw("market").size>=15);assert(draw("shep").has("wool")&&!draw("shep").has("charcoal")&&draw("smith").has("charcoal"));
  console.log(found.size+" kinds of finds with a use each, "+Object.keys(weaponForms).length+" tools with their own strokes.")
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),env);
