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
  RC.forEach(r=>{const req=r.id==="campfire"&&!Array.isArray(Object.getOwnPropertyDescriptor(r,"req").value)?[["log",1],["charcoal",2]]:r.req;assert(IT[r.id]||r.place,r.id);if(r.tool){assert(IT[r.tool],r.tool);used.add(r.tool)}req.forEach(e=>{assert(e[0]==="water"||IT[e[0]],e[0]);used.add(e[0])})});
  found.forEach(id=>assert(used.has(id)||/[fhwad]/.test(IT[id].c)||["candle","whetstone","bell"].includes(id)||MORE[id]&&(MORE[id].use||MORE[id].aid||MORE[id].tip),"no use for "+id));
  // Three different blows can be read for each melee tool.
  Object.keys(weaponForms).forEach(id=>{assert(IT[id],id);assert(actorTools.includes(kin(id)),id);assert(MOVES[id],id);weaponForms[id].forEach(name=>{
    for(let p=0;p<.93;p+=.03){const f=formAt(name,p,.34);assert(f&&f.row>=120&&f.row<160&&Number.isFinite(f.yaw+f.pitch+f.slide+f.bend),id+" "+name);assert(actorSockets[f.row],"pins "+f.row)}
    assert.equal(formAt(name,.96,.34),null)})});
  Object.keys(IT).filter(id=>IT[id].c==="w"&&!IT[id].rngd).forEach(id=>assert(actorTools.includes(kin(id))&&MOVES[id],id));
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
  // A hundred and sixty more: each has a picture, a shape, a source and a use.
  const more=Object.keys(MORE),fine=more.filter(id=>MORE[id].fine),made=new Set(RC.map(r=>r.id));
  assert.equal(more.length,160);assert.equal(fine.length,10);
  more.forEach(id=>{const d=MORE[id];assert(INV_ART[id]&&!/undefined|NaN/.test(INV_ART[id]),"art "+id);assert(d.c==="w"||goodsShape[id],"shape "+id);assert(d.at||made.has(id)||d.fine,"source "+id);
    assert(d.fine||(d.at||"").split(",").filter(Boolean).length===(d.at||"").split(",").filter(q=>GOODS[q.split(":")[0]]).length,"places "+id);
    assert(/[fhwad]/.test(d.c)||d.use||d.aid||d.tip||used.has(id),"no use for "+id);assert(d.d&&!/undefined|NaN/.test(gearEffect({id,n:1})),id)});
  // Carried help adds up once for each kind, with a ceiling; clothes must be worn.
  P.inv=[];P.eq.main=null;assert.equal(aid("craft"),0);addTo(P.inv,"awl",2);G.T+=1;assert.equal(aid("craft"),.15);
  ["masterkit","pliers","plane"].forEach(id=>addTo(P.inv,id,1));assert.equal(aid("craft"),.5);assert(fixKit());
  const grey=addTo(P.inv,"greycloak",1);assert.equal(aid("hide"),0);P.eq.body=grey;G.T+=1;assert.equal(aid("hide"),.35);
  assert(!hasTool("axe"));addTo(P.inv,"ironaxe",1);assert(hasTool("axe"));
  P.eq.head=addTo(P.inv,"bronzecap",1);assert(Math.abs(defK()-.17)<1e-9);P.eq.feet=addTo(P.inv,"courierboots",1);assert(!fullArmor());P.eq.belt=addTo(P.inv,"sash",1);
  // Silver clears water, wet sand keeps food, nothing keeps manna.
  const flask=addTo(P.inv,"silverflask",1);flask.c=3;flask.bad=2;addTo(P.inv,"sandjar",1);
  const loaf=addTo(P.inv,"bread",1,{sp:G.T+100}),man=addTo(P.inv,"manna",1,{sp:G.T+100}),a=loaf.sp,b2=man.sp;goodsKeep(10);assert(!flask.bad);assert.equal(loaf.sp,a+8);assert.equal(man.sp,b2);
  // Used goods are spent, keepsakes rest for a day.
  P.fear=60;const inc=addTo(P.inv,"incense",2);goodDone(inc);assert.equal(P.fear,26);assert.equal(cnt("incense"),1);
  const duck=addTo(P.inv,"woodduck",1);goodDone(duck);assert.equal(P.fear,10);assert.equal(cnt("woodduck"),1);assert(goodWait("woodduck")>1400);P.fear=50;useGood(duck);assert.equal(P.fear,50);
  // Smoke loses a pursuer, iron points trip those on foot and no horse; nobody dies.
  const foe=(t,x)=>({t,x,y:P.y,s:"chase",hp:40,fall:0,stun:0,fa:0,seen:1});
  EN=[foe("legion",P.x+2),foe("rider",P.x+2)];const men=EN.slice();goodDone(addTo(P.inv,"caltrops",1));assert(men[0].fall>2&&!men[1].fall);assert(men.every(e=>e.hp===40));
  men[0].fall=0;goodDone(addTo(P.inv,"smokepot",1));assert(men[0].s!=="chase"&&P.buf.smoke>G.T);EN=[];
  // The medicine chest sees to every wound at once.
  const w=medState();w[1]={kind:"골절",blood:0,wrap:0,dirt:0,left:900,total:900};w[2]={kind:"베임",blood:5,wrap:0,dirt:60,infected:true,left:300,total:300};P.hp=30;
  goodDone(addTo(P.inv,"medchest",1));assert.equal(P.hp,75);assert(medState()[1].splint&&!medState()[2].infected&&!medState()[2].blood);
  // Treasures: at most a handful, one of each.
  OB=[];BL=[{type:"armory"},{type:"customs"},{type:"house"}];for(let i=0;i<30;i++)OB.push({t:i<9?"stash":"chest",b:i<9?undefined:i%3,inv:[],x:3,y:3});
  for(const [mode,n] of [["story",6],["normal",5],["hard",4]]){OB.forEach(o=>o.inv=[]);stockFine(mulberry(5),mode);const got=OB.flatMap(o=>{if(o.b===2)assert(!o.inv.length);return o.inv.map(it=>it.id)});assert.equal(got.length,n);assert.equal(new Set(got).size,n);assert(got.every(id=>MORE[id].fine))}
  console.log(more.length+" more goods, "+fine.length+" of them treasures.");
  console.log(found.size+" kinds of finds with a use each, "+Object.keys(weaponForms).length+" tools with their own strokes.")
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),env);
