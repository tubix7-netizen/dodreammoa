// Doors, rooms and the people who go in and out: node house-smoke.cjs
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const T={page:0,zoom:2,props:[]},c=vm.createContext({console,Math,JSON,TownPlan:T,document:{getElementById:()=>null}});
for(const f of ['house-plans.js','house.js','visits.js','touch.js'])vm.runInContext(read(f)+`\n;Object.assign(globalThis,{A:globalThis.HavenHouse,V:globalThis.HavenVisits,X:globalThis.HavenTouch})`,c,{filename:f});
const {A,V,X}=c,rooms=c.HousePlans.rooms;

// Every room: walk from the mat (or from the stairs) and reach everything.
assert(Object.keys(rooms).length>=18);
const bad=[];
for(const [id,q] of Object.entries(rooms)){
  assert(fs.existsSync(path.join(__dirname,'art/room-'+id+'.webp')),id);
  q.mids.forEach((_,i)=>assert(fs.existsSync(path.join(__dirname,`art/room-${id}-${i}.webp`)),id+i));
  const g=A.floor(id),S=.1,key=(x,z)=>Math.round(x/S)+','+Math.round(z/S),seen=new Set(),todo=[];
  const start=(x,z)=>{assert(g.free(x,z),`${id}: ${x},${z} is blocked`);todo.push([x,z]);seen.add(key(x,z))};
  if(!g.free(0,q.down?3.3:3.55)){bad.push(id+': the mat');continue}
  start(0,q.down?3.3:3.5);
  while(todo.length){const [x,z]=todo.pop();for(const [a,b] of [[S,0],[-S,0],[0,S],[0,-S]]){const u=x+a,v=z+b,k=key(u,v);if(!seen.has(k)&&g.step(x,z,u,v)){seen.add(k);todo.push([u,v])}}}
  const at=[...seen].map(k=>k.split(',').map(n=>n*S));
  if(!(g.exit>3.4&&at.some(([u,v])=>Math.abs(u)<.15&&v>g.exit-.06)))bad.push(id+': the way out over the mat '+g.exit);
  q.points.forEach(([name,x,z],i)=>{
    if(!A.PLAY[name])return;
    const [x0,z0,x1,z1]=q.blocks[i],level=g.height(x,Math.min(3,z1));
const gap=(j,u,v)=>{const [a,b,d,e]=q.blocks[j];return Math.hypot(Math.max(a-u,0,u-d),Math.max(b-v,0,v-e))},same=j=>Math.abs(g.height(q.points[j][1],Math.min(3,q.blocks[j][3]))-level)<=.7;
    // Somewhere it is within reach and nearer than everything else.
    if(!at.some(([u,v])=>Math.abs(g.height(u,v)-level)<=.7&&gap(i,u,v)<1&&!q.points.some((p,j)=>j!==i&&A.PLAY[p[0]]&&same(j)&&gap(j,u,v)<=gap(i,u,v))))bad.push(`${id}: ${name} at ${x},${z} box ${q.blocks[i]} floor ${level}`);
    if(name==='stairs'){assert(seen.has(key(x,z1+.55))||at.some(([u,v])=>Math.hypot(u-x,v-z1-.55)<.15),id+': the foot of the stairs')}
  });
  for(const [a,b,d,e] of q.decks||[])if(!at.some(([u,v])=>u>a&&u<d&&v>b&&v<e))bad.push(id+': the deck');
  if(q.up)assert.equal(rooms[q.up].down,id);
}
assert.deepEqual(bad,[]);
// The basket: once a day, and it can be empty.
const S={res:{}};
assert(A.basket(S,'a',()=>.1,'d1').miss);assert(A.basket(S,'a',()=>.9,'d1').later);
const got=A.basket(S,'b',()=>.9,'d1');assert(got.id&&S.res[got.id]===got.n);
assert(!A.basket(S,'a',()=>.9,'d2').later);

// Villagers choose doors by what they feel, never a full house or the last one.
const doors=[{key:'b',room:'bakery',shop:true,x:50,y:50,who:0},{key:'h',room:'home1',x:52,y:50,who:1}];
V.bind({doors:()=>doors,level:()=>9,calm:()=>true,hidden:()=>false});
const man=()=>{const s=new Set();return {x:51,y:50,speed:5,el:{classList:{add:k=>s.add(k),remove:k=>s.delete(k),has:k=>s.has(k)}}}};
const p=man();V.mind(p).feel=[1,0,0,0];assert.equal(V.pick(p).key,'b');
V.mind(p).feel=[0,1,0,1];assert.equal(V.pick(p).key,'h');
V.mind(p).feel=[0,0,0,0];assert.equal(V.pick(p),null);
V.mind(p).feel=[1,0,0,0];V.enter(p,doors[0],5);assert(p.el.classList.has('indoor')&&V.inside('b').length===1&&V.mind(p).feel[0]<.2);
assert(V.stay(p,4)&&!V.stay(p,2)&&!p.el.classList.has('indoor')&&!V.inside('b').length);
V.mind(p).feel=[1,0,0,0];assert.notEqual(V.pick(p)?.key,'b','not straight back in');
for(let i=0;i<V.ROOM;i++)V.enter(man(),doors[0],9);
const q=man();V.mind(q).feel=[1,0,0,0];assert.notEqual(V.pick(q)?.key,'b','a full shop');
// Whoever lives here stays for as long as Dream does.
const h=man();V.host(h,doors[1]);assert(V.stay(h,999));V.release('h');assert(!V.stay(h,999));

// The hand key takes the nearest thing within reach, people first in a tie.
assert.equal(X.choose([{d:3,reach:5,lean:0,k:1},{d:3,reach:5,lean:1.6,k:2}]).k,2);
assert.equal(X.choose([{d:6,reach:5,lean:9}]),null);
console.log(Object.keys(rooms).length+' rooms with everything in reach, baskets, visits and the hand key passed');
