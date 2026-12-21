// node somang/journey-walk-smoke.cjs
// Every story page must remain navigable even when every address is in use.
'use strict';
const assert=require('node:assert/strict');
globalThis.matchMedia=()=>({matches:false});
require('./town-plan.js');require('./haven-hero.js');
const H=HavenHero,T=TownPlan;
const saved=T.places.map(()=>({b:'well',lv:1})),addresses=T.places;
const layout=()=>JSON.stringify([T.start,T.places,T.stops,T.bridges,T.props,T.roads,T.walks,T.bank(28)]);
const original=layout(),ids=addresses.map(p=>[p.big,p.lv]);
const refs=[T.roads,T.props,T.stops,T.bridges,T.walks,T.bank];
const profiles=new Set(),roadCounts=new Set(),bridgeCounts=new Set();
const d=(p,q)=>Math.hypot(2*(p.x-q.x),p.y-q.y);
let routes=0;
function check(path,level){
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],n=Math.max(1,Math.ceil(d(a,b)*5));
    for(let k=0;k<=n;k++){
      const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;
      if(!H.walkable(x,y,level))assert.fail('page '+T.page+' crossed obstacle at '+x+','+y+' along '+JSON.stringify([a,b]))
    }
  }
}
function go(a,b,level){
  const path=H.route(a,b,level);
  assert(path.length>1,'page '+T.page+' no route between '+JSON.stringify([a,b]));
  assert(d(path[0],a)<.01&&d(path.at(-1),b)<.01,'unreachable point on page '+T.page+' '+JSON.stringify([a,b]));
  check(path,level);routes++;
}
function visit(page){
  T.select(page);
  T.occupy(saved);
  const base=T.start;
  assert.equal(T.page,page);
  assert.equal(addresses,T.places);assert.deepEqual(T.places.map(p=>[p.big,p.lv]),ids);
  [T.roads,T.props,T.stops,T.bridges,T.walks,T.bank].forEach((v,i)=>assert.equal(v,refs[i]));
  assert.deepEqual(T.at(50,62),base);assert(Number.isFinite(T.at(-15,105).x));
  assert.equal(T.area(base.x,base.y),1);
  const profile=JSON.stringify([base,T.bridges,T.bank(50)]);
  assert(!profiles.has(profile));profiles.add(profile);
  roadCounts.add(T.roads.length);bridgeCounts.add(T.bridges.length);
  for(let i=0;i<T.places.length;i++){
    const p=T.places[i],dest={x:p.x,y:p.y+2.6};
    const bank=p.ox<26?0:p.ox>74?2:1;
    assert.equal(T.area(p.x,p.y),bank,'wrong district on page '+page);
    assert(H.walkable(dest.x,dest.y,10),'blocked door on page '+page+' at '+i);
    go(base,dest,10)
  }
  for(const p of T.stops)go(base,p,10);
  for(const w of T.walks)check(w.pts.map(([x,y])=>({x,y})),10);
  for(const bridge of T.bridges){
    const y=bridge.y,[x0,x1]=T.bank(y)[bridge.side];
    const a={x:x0-.28,y},b={x:x1+.28,y};
    go(a,b,10);
    const lv=bridge.side==='w'?4:6;
    if(page<7)assert(!H.walkable((x0+x1)/2,y,lv-1))
  }
  if(page<=6||page===215){
    for(const lv of [1,4,6]){
      for(const p of T.stops)if(p.lv<=lv)go(base,p,lv)
    }
  }
}
for(let page=0;page<216;page++)visit(page);
for(const page of [216,217,301,803,11203,102213])visit(page);
assert(roadCounts.size>3&&bridgeCounts.size>=3);
T.select(17);const sample=layout();
T.select(3);T.select(17);assert.equal(layout(),sample);
T.select(0);assert.equal(layout(),original);
console.log('Journey walking passed.',profiles.size,'towns,',routes,'routes, all doors and addresses, old save references and deterministic revisits.');
