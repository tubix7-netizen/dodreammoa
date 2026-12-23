// node somang/cast-smoke.cjs — the character draw, who may be played, swapping places, and old saves
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=(...p)=>path.join(__dirname,...p);
const ctx=vm.createContext({console,matchMedia:()=>({matches:false})});
for(const f of ['luck.js','cast.js'])vm.runInContext(fs.readFileSync(at(f),'utf8'),ctx);
const C=ctx.HavenCast,plain=v=>JSON.parse(JSON.stringify(v));
const save=(o={})=>({level:1,folk:Array.from({length:8},()=>({st:'home'})),friends:{entries:Array.from({length:9},()=>({hearts:0}))},market:{coins:0},...o});
assert.equal(C.LIST.length,20);assert.equal(new Set(C.LIST.map(c=>c.id)).size,20);
assert.equal(C.POOL.length,11);assert.equal(C.PRICE.length,11);
// everybody has pictures, an own trick, and only Dream has the drum
for(const c of C.LIST){
  const files=[c.sheet+'.webp','rest'+c.sheet+'.webp'];
  if(c.drawn)files.push('cast-'+c.id+'.webp','face-'+c.id+'.webp');
  for(const f of files)assert(fs.existsSync(at('art',f)),f);
  assert(fs.existsSync(at(C.button(c).split('?')[0])),C.button(c));
  const skin=C.skin(c);
  if(c===C.DREAM){assert.equal(c.icon,'drum');assert(!skin.act);continue}
  assert.notEqual(c.icon,'drum');assert(skin.act.ms>500&&skin.act.sound.length);
}
assert.equal(new Set(C.LIST.map(c=>c.icon)).size,20,'two characters share a trick');
const sound=fs.readFileSync(at('sound.js'),'utf8');
for(const a of Object.values(C.ACTS))for(const [name] of a.sound)assert(sound.includes("'"+name+"'"),'no sound '+name);
// nobody but Dream at the start; a village that has grown gets more tickets
const S=save();C.init(S);
assert.equal(C.who(S).id,'dream');assert.equal(C.waiting(S),1);
const big=save({level:9});C.init(big);assert.equal(C.waiting(big),4);C.init(big);assert.equal(C.waiting(big),4,'tickets twice');
// a ticket first, then coins at the shown price; never the same friend twice
assert(C.draw(S,.99,0));assert.equal(C.waiting(S),0);assert(!C.canDraw(S));assert.equal(C.draw(S,0,0),null);
S.market.coins=C.price(S);assert(C.canDraw(S));C.draw(S,.99,0);assert.equal(S.market.coins,0);
S.market.coins=1e5;let paid=0;
while(C.left(S).length){const p=C.price(S),was=S.market.coins;assert(C.draw(S,Math.random(),0));paid+=p;assert.equal(was-S.market.coins,p)}
assert.equal(new Set(S.cast.own).size,11);assert.equal(C.draw(S),null);assert.equal(C.price(S),null);assert(!C.canDraw(S));
assert.equal(C.ticket(S),0,'a ticket with nobody left to meet');
// an empty capsule: paid for, something silly inside, better luck next time, and never for ever
{const q=save({market:{coins:1e6},res:{}});C.init(q);const base=C.chance(q),had=q.cast.tickets,o=C.draw(q,.5,.999);
 assert(o.miss&&q.res[o.miss.res]===o.miss.n&&q.cast.own.length===0&&q.cast.tickets===had-1);assert(C.chance(q)>base);
 let n=1;while(C.draw(q,0,.9999).miss)n++;assert(n>=2&&n<=5,'an end to bad luck '+n);assert.equal(C.chance(q),base);
 for(const t of ctx.HavenLuck.TOYS)assert(fs.existsSync(at('art','miss-'+t.id+'.svg')),t.id)}
// 이룸이 is met by the fourth friend, however the luck falls
for(const luck of [0,.13,.5,.999]){
  const q=save({level:9});C.init(q);for(let i=0;i<C.SURE;i++)C.draw(q,luck,0);
  assert(q.cast.own.includes('irum'),'이룸이 missing at luck '+luck)
}
// a neighbour walks for the player from five hearts on
const N=save();C.init(N);
assert(!C.choose(N,'fox'));N.friends.entries[6].hearts=C.LIKE-1;assert(!C.choose(N,'fox'));
N.friends.entries[6].hearts=C.LIKE;assert(C.choose(N,'fox'));assert.equal(C.who(N).id,'fox');
assert.equal(C.look(N,6).id,'dream','Dream should stand in for the one being played');
assert.equal(C.look(N,5).id,'puppy');assert(!C.roamers(N).some(c=>c.id==='dream'));
assert(!C.choose(N,'irum'));assert(!C.choose(N,'nobody'));
// a drawn friend takes a fond neighbour's place, moves, and gives it back
N.cast.own.push('irum','lion');
assert(!C.settle(N,'irum',2),'moved in with a stranger');N.friends.entries[2].hearts=6;
assert(C.settle(N,'irum',2));assert.equal(C.look(N,2).id,'irum');assert.equal(C.lives(N,'irum'),2);
assert.deepEqual(plain(C.roamers(N)).map(c=>c.id),['lion']);
assert(C.settle(N,'irum',6));assert.equal(C.look(N,2).id,'chick');assert.equal(C.look(N,6).id,'irum');
C.choose(N,'irum');assert.equal(C.look(N,6).id,'dream');
assert(C.settle(N,'irum',null));assert.equal(C.lives(N,'irum'),-1);assert(!C.settle(N,'pig',2));
assert(C.roamers(N).some(c=>c.id==='dream'));
// what is saved comes back the same; nonsense does not
const again=save({friends:N.friends,cast:plain(N.cast)});C.init(again);assert.deepEqual(plain(again.cast),plain(N.cast));
const odd=save({cast:{now:'lion',own:['irum','irum','dream','x'],tickets:-3,swap:{2:'irum',3:'irum',99:'irum',4:'pig'}}});C.init(odd);
assert.deepEqual(plain(odd.cast),{now:'dream',own:['irum'],tickets:0,miss:0,swap:{2:'irum'}});
for(const cast of [null,7,[],{own:'irum',swap:'x'}]){const q=save({cast});C.init(q);assert.equal(C.who(q).id,'dream')}
// the sheet
const tools={img:k=>'<img src="'+k+'">',ui:k=>'<i>'+k+'</i>'};
const html=C.sheet(N,{...tools,focus:'irum'});
assert.equal((html.match(/class="ctCell/g)||[]).length,20);assert.match(html,/이룸이/);
assert(!C.sheet(save(),tools).includes('이룸이'),'the name of an unmet friend is a surprise');
console.log('Characters passed: 20 friends, 19 own tricks, draw and prices, 이룸이 within four, neighbours by affection, swapped places and saves.');
