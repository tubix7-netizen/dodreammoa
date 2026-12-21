// node somang/story-moments-smoke.cjs
// Exercise the rendered story and its buttons. The board and the economy have
// separate tests in island-levels-smoke.cjs and campaign-smoke.cjs.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([\w-]+)\.js/g)].map(m=>m[1]);
const used=['pace','engine','haven-data','fire-path','cloud-sea','campaign','island-letters',
  'island-levels','star-thread','story-moments','island-post','haven-work'];
const stub={addEventListener(){}};
globalThis.document={getElementById:()=>stub,addEventListener(){}};
globalThis.matchMedia=()=>({matches:true});
for(const id of scripts){
  if(used.includes(id)||/^(volume|keepsakes)-\d+$/.test(id))require('./'+id+'.js');
}
const clean=s=>s.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g,'').replace(/<[^>]*>/g,'');
const art=new Set(fs.readdirSync(path.join(__dirname,'art')));
function storyText(s){
  assert.equal(typeof s,'string');
  assert(s.trim());
  assert.doesNotMatch(s,/이야기 퍼즐|[\d,]+\s*판|^\s*\d+\.\s|undefined|\[object Object\]|[{}~@]/);
}
assert.equal(StoryMoments.home(null),StoryMoments.at(0).entry);
for(const id of ['startPost','postGo']){
  const button=html.match(new RegExp('<button [^>]*id="'+id+'"[^>]*>(.*?)</button>'));
  storyText(clean(button[1]));
}
const img=id=>'<img src="art/'+id+'.webp" alt="">';
function follow(choice){
  let S={market:{coins:0},puzzlePath:0},sheet,stage;
  const connect=()=>IslandPost.create({S,img,sheet:s=>{sheet=s},save(){},
    resName:id=>HavenData.RES.find(r=>r.id===id).name,classicStars:()=>0,
    goWork:(res,id,v)=>{stage=v}});
  let post=connect();
  StarThread.init(S);
  function resume(){
    const {cleared:n,branch,archive,recent}=S.post;
    const before=StoryMoments.home(S.post);
    S=JSON.parse(JSON.stringify(S));
    post=connect();
    assert.equal(StoryMoments.home(S.post),before);
    post.open();
    if(n!==Campaign.length){
      const chapter=Math.floor((n-1)/5),step=(n-1)%5;
      const route=step===4?(archive[chapter]||recent[0]).branch:branch;
      const reply=Campaign.read(chapter,step,route).reply;
      assert(sheet.includes(reply),'Resumed without the chosen outcome at '+n);
    }
  }
  function buttons(action){
    return [...sheet.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
      .filter(([,attrs])=>attrs.includes('data-act="'+action+'"'))
      .map(([,attrs,label])=>({id:Number(attrs.match(/data-i="(\d+)"/)?.[1]),
        chosen:attrs.includes('aria-pressed="true"'),text:clean(label)}));
  }
  for(let n=0;n<Campaign.length+65;n++){
    if(n===Campaign.length){
      resume();
      storyText(StoryMoments.home(S.post));
      for(const [,line] of Campaign.ending){
        storyText(clean(sheet));
        assert(clean(sheet).includes(line));
        assert.equal(buttons('island').length,0);
        const [next]=buttons('ending');
        post.ending(next.id);
      }
      assert(Campaign.endless(S.post));
    }
    const step=n%5,chapter=Math.floor(n/5),branch=step<2?0:choice;
    post.open();
    if(step===0&&n>0&&n!==Campaign.length)resume();
    const routes=buttons('route');
    assert.equal(routes.length,step===2?2:0);
    if(step===2){
      post.choose(routes[choice].id);
      resume();
      assert.deepEqual(buttons('route').map(b=>b.chosen),[choice===0,choice===1]);
    }
    const moment=StoryMoments.at(n,branch);
    for(const key of ['island','entry','title','request','action','next'])storyText(moment[key]);
    for(const text of [moment.arrival,moment.teaser])if(text)storyText(text);
    assert(art.has(moment.art+'.webp'),'Missing scene art at '+n);
    assert.notEqual(moment.action,'함께 도와주기','Missing action at '+n);
    assert.equal(StoryMoments.home(S.post),moment.entry);
    storyText(clean(post.link()));
    const visible=clean(sheet);
    storyText(visible);
    assert(visible.includes(moment.title));
    assert(visible.includes(moment.request),'Missing request at '+n+' branch '+branch);
    const start=buttons('island');
    assert.equal(start.length,1);
    assert(start[0].text.includes(moment.action));
    stage=null;
    post.start(start[0].id);
    assert.equal(stage.post.n,n);
    assert.equal(stage.post.branch,branch);
    assert(visible.includes(stage.goal),'Preview and puzzle differ at '+n);
    if(n<10){
      // In the first two locations, both answers promise specific actions.
      for(const [key] of stage.goals){
        const hint={rockets:/폭죽/,ice:/얼음|녹여/,clouds:/구름/,mail:/편지/,need:/꽃|돌/}[key];
        assert.match(moment.request,hint,'Request misses '+key+' at '+n+' branch '+branch);
      }
    }
    assert.equal(StoryMoments.next(stage.post).next,moment.next);
    const coins=S.market.coins;
    if(n===2||n===299||n===1079||n===1082){
      IslandPost.record(S,stage,{won:false,remaining:0});
      resume();
      assert.equal(S.post.cleared,n);
      assert.equal(S.market.coins,coins);
      assert(clean(sheet).includes(moment.request));
      post.start(buttons('island')[0].id);
      assert.equal(stage.post.branch,branch);
    }
    IslandPost.record(S,stage,{won:true,remaining:2,stars:2});
    assert.equal(S.market.coins,coins+stage.post.reward);
    const wonStage=stage,pending=n+1;
    const next=post.preview(pending);
    const auto=pending%5!==2&&pending!==Campaign.length;
    assert(!post.preview(n)&&!post.proceed(n),'A stale result opened another board');
    if(pending===Campaign.length)assert.equal(next,null);
    else{
      const sender=StoryMoments.at(pending,S.post.branch);
      assert.equal(next.name,sender.name);
      assert.equal(next.face,sender.face);
      if(auto){
        assert.equal(next.arrival,step===4);
        assert.equal(next.request,sender.request);
      }else assert(next.choice&&!next.goal&&!next.request);
    }
    stage=null;
    assert.equal(post.proceed(pending),auto);
    if(auto){
      assert.equal(stage.post.n,pending);
      assert.equal(stage.post.branch,pending%5<2?0:branch);
      assert(clean(next.goal).includes(stage.goal));
    }else assert.equal(stage,null,'Do not skip an answer or the ending');
    IslandPost.record(S,wonStage,{won:true,remaining:2,stars:2});
    assert.equal(S.post.cleared,pending);
    assert.equal(S.market.coins,coins+wonStage.post.reward);
    if(step!==4||n+1===Campaign.length)assert.equal(moment.next,StoryMoments.home(S.post));
    else assert(moment.next.startsWith(Campaign.read(chapter+1,0,0).island));
    if(step===4){
      post.card(Math.min(chapter,216));
      const card=clean(sheet);
      for(let j=n-4;j<=n;j++){
        const route=j%5<2?0:branch;
        assert(card.includes(StoryMoments.at(j,route).request),'Archive request at '+j);
        assert(card.includes(Campaign.read(chapter,j%5,route).reply),'Archive outcome at '+j);
      }
    }
  }
}
follow(0);
follow(1);
console.log('Rendered all 1,080 story scenes and 65 endless scenes along both routes, including direct play, choices, duplicate rewards, resumes, postcards and ending.');
