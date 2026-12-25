// A house door can only be bolted from inside its building. From the street
// the action is shown but disabled; unlocking and free-standing doors are unchanged.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"game.js"),"utf8").replace("LAND=2","LAND="+(process.env.LAND||2));
const env={window:{},document:{getElementById:()=>null},setTimeout(){},clearTimeout(){},assert,console,performance};
function tests(){
  STATE="play";PANEL=null;G=newG(420,"d40");P=newPlayer(10.5,10.5);
  bid.fill(-1);BL=[{id:0,type:"home",x0:8,y0:8,x1:12,y1:12}];
  const door=I(10,12),inside=I(10,11),street=I(10,13);
  for(let y=8;y<=12;y++)for(let x=8;x<=12;x++)bid[I(x,y)]=0;
  st[door]=DOOR;lck[door]=0;
  P.x=10.5;P.y=11.5;assert(doorInside(door));
  let c=doorCommand(door);assert.equal(c.lb,"문 잠그기");assert.equal(typeof c.fn,"function");
  P.x=10.5;P.y=13.5;assert(!doorInside(door));
  c=doorCommand(door);assert.equal(c.fn,null);assert(/안에서만/.test(c.lb));
  // Standing in the doorway is not inside.
  P.x=10.5;P.y=12.5;assert(!doorInside(door));
  // A door already bolted can still be opened from either side.
  lck[door]=PLAYER_BOLT;P.x=10.5;P.y=13.5;c=doorCommand(door);assert.equal(c.lb,"잠금 해제");assert.equal(typeof c.fn,"function");
  // The house's own old lock and an alarmed one: loud work outside, a turn of the hand inside.
  for(const kind of [1,2,HOOK_BOLT,HOST_BOLT]){
    lck[door]=kind;P.x=10.5;P.y=13.5;c=doorCommand(door);if(kind<3){assert(/큰 소음/.test(c.lb));c.fn();assert(P.act&&lck[door]===kind);P.act=null}
    P.y=11.5;c=doorCommand(door);assert.equal(c.lb,"잠금 해제");const n=NZ.length;c.fn();assert(!P.act&&lck[door]===0&&!G.alarm);assert(NZ.slice(n).every(z=>z[2]<2))
  }
  // A door in a free-standing wall has no inside.
  const gate=I(30,30);st[gate]=DOOR;lck[gate]=0;bid[gate]=-1;P.x=30.5;P.y=31.5;
  assert(doorInside(gate));assert.equal(typeof doorCommand(gate).fn,"function");
  console.log("House doors bolt only from inside; unlocking and free-standing doors unchanged.")
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),env);
