// node somang/seven-smoke.cjs
// Replay both paths through the real letter UI and progress state. The puzzle
// engine and settlement/slot round trips have their own independent tests.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const stub={addEventListener(){}};
globalThis.document={getElementById:()=>stub,addEventListener(){}};
globalThis.matchMedia=()=>({matches:true});
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([\w-]+)\.js/g)){
 if(/^(engine|haven-data|cloud-sea|fire-path|campaign|volume-\d|island-letters|island-levels|star-thread|keepsakes-\d|story-moments|episodes-\d|side-\d|seven-notes|seven|island-post|haven-work)$/.test(file))require('./'+file+'.js');
}
const count=Array(7).fill(0);
for(let i=0;i<216;i++){
 const w=Seven.where(i*5);
 assert.equal(w.index,i);
 assert.equal(w.episodeName,Seven.where(i*5+4).episodeName);
 assert.equal(w.chapterName,TownScripts[w.town].chapters[w.chapter]);
 assert.equal(w.episode,count[w.town]++);
 if(Seven.where(i*5+5).chapter!==w.chapter)count[w.town]=0;
 if(w.main){
   const t=Seven.tasks(w.town)[w.task];
   assert.equal(t.at,5*i+5);
   assert.equal(w.chapter,Math.floor(w.task/2));
   const notes=SevenNotes[w.town][w.task];
   assert.equal(notes.length,2);assert.notEqual(notes[0],notes[1]);
   assert(fs.existsSync(path.join(__dirname,'art',t.pic+'.webp')));
 }else{
   const l=Seven.letter(i,2);
   assert(l.advisor?.line&&l.advisor.face!=='guide-1');
   assert.notEqual(l.name,l.advisor.name);assert.notEqual(l.advisor.name,'드림');
 }
}
assert.equal(Object.keys(SideNotes).length,160);
assert.equal(new Set(SevenNotes.flat(2)).size,112);
assert.equal(new Set(TownScripts.flatMap(t=>t.chapters)).size,28);
for(const pathId of [0,1]){
 const S={puzzlePath:24,market:{coins:0}};
 let screen='',stage,blocked=0,gates=0,dialogs=0;
 const post=IslandPost.create({S,story:Seven,img:x=>'<img src="'+x+'">',sheet:s=>screen=s,save(){},
   onTask:()=>blocked++,goWork:(_,id,b)=>stage=b,classicStars:()=>0,resName:r=>r});
 Seven.init(S);StarThread.init(S);
 for(let n=0;n<1080;n++){
   const w=Seven.where(n);
   assert.equal(Seven.latest(S),w.town);
   assert(!Seven.pending(S));assert.equal(S.post.cleared,n);
   if(n%5===2)post.choose(pathId);else post.open();
   assert(screen.includes(w.episodeName)&&screen.includes(w.chapterName));
   assert(!/undefined|NaN|\{[^}]*~/.test(screen));
   if(n%5===2&&!w.main)assert(screen.includes(SideNotes[w.index][1]));
   post.start(n);const {letter:l,scene}=stage.post;
   assert.equal(stage.id,36+n);assert.equal(stage.res,Campaign.read(w.index,n%5,pathId).res);
   assert.equal(scene.name,l.name);assert(!/\{|\}|undefined/.test([l.request,l.reply,scene.action].join('')));
   if(w.main){
     dialogs++;
     assert(l.replyName&&l.replyName!==l.name);
     assert(![l.replyFace,l.face].includes('guide-1'));
   }
   IslandPost.record(S,stage,{won:true,stars:3});
   IslandPost.record(S,stage,{won:true,stars:3});
   assert.equal(S.post.cleared,n+1);
   if(n%5===4){
     const stamp=S.post.archive[w.index];
     assert.equal(stamp.branch,pathId);assert.deepEqual(stamp.marks,[3,3,3,3,3]);
     post.card(w.index);assert(screen.includes(l.reply));
     if(w.main){
       const t=Seven.pending(S);gates++;
       assert.equal(t.task,w.task);assert.equal(t.town,w.town);
       assert.equal(post.preview(n+1).gate,t);
       assert.equal(post.proceed(n+1),false);
       const before=blocked;
       post.open();post.start(n+1);post.choose(1);post.ending();
       assert.equal(blocked-before,4);
       Seven.init(S,true);assert.equal(Seven.pending(S).at,t.at);
       S.seven.done[w.town]++;
     }
   }
 }
 assert.equal(dialogs,280);assert.equal(gates,56);assert.equal(S.post.archive.length,216);
 assert.deepEqual(S.seven.done,Array(7).fill(8));
 post.open();assert(screen.includes(Seven.ending[0][0]));
 post.ending(Seven.ending.length);post.start(1080);
 assert(S.post.ending);assert.equal(stage.post.n,1080);assert.equal(Seven.latest(S),6);
}
console.log('7 towns · 28 chapters · both choices through 216 episodes, 56 mission gates, 1080 wins and the ending');
