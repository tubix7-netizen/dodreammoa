// 별 잇기. The two stars belong to cells, even through shuffles and gravity.
// Neither following them nor spending thread is required for story progression.
globalThis.SomangKeepsakes=[];
(() => {
 'use strict';
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const chapter=code=>Math.floor(code/2);
 const branch=code=>code%2;
 function page(i){
   const w=i<216&&globalThis.Seven?.where(i*5);
   if(w?.main)return [w.episodeName,...SevenNotes[w.town][w.task]];
   return SomangKeepsakes[1+Math.floor(i/36)]?.[i%36]
 }
 const primary=(S,i)=>2*i+S.post.archive[i].branch;
 function init(S){
   const v=S.embroidery||{},has=code=>valid(code)&&code<432&&chapter(code)<S.post.archive.length;
   const ids=new Set(Array.isArray(v.stitched)?v.stitched.filter(has):[]);
   const stitched=[...ids].filter(code=>ids.has(primary(S,chapter(code))));
   return S.embroidery={thread:valid(v.thread)?v.thread:0,stitched,pinned:stitched.includes(v.pinned)?v.pinned:-1};
 }
 function board(stage,tiles,task,site=0){
   const id=stage?.id??site,post=stage?.post;
   const far=(i,j)=>Math.abs(i%7-j%7)+Math.abs(Math.floor(i/7)-Math.floor(j/7))>=5;
   const rank=i=>(tiles[i].p?8:0)+(tiles[i].box?20:0)+(task?.letters.has(tiles[i].id)?4:0)+(task?.rockets.has(i)?4:0)
     +(task?.sky?.clouds.has(i)?2:0)+(i===task?.sky?.whale?4:0)+(task?.ice[i]?1:0)+(task?.trial?.lamps.has(i)?6:0)+(task?.trial?.vines.has(i)?3:0)+(i===0||i===6?1:0);
   // Permute all 49 indices. Prefer non-obstructed corners of different quadrants.
   const order=Array.from({length:49},(_,k)=>((id%49)*17+(Math.floor(id/49)%49)*8+k*13+8)%49);
   order.sort((a,b)=>rank(a)-rank(b));
   const a=order[0],b=order.find(j=>far(j,a)&&j%7!==a%7&&(j/7|0)!==(a/7|0));
   const cells=post?.n===0?[8,33]:[a,b];
   return {cells,first:-1,left:0,done:false,branch:post?.step>=2?post.branch:-1};
 }
 function turn(pair,steps,swap){
   if(pair.done)return;
   const prior=pair.first;
   for(let wave=0;wave<steps.length;wave++){
     const step=steps[wave];
     for(const i of pair.cells){
       if(i===pair.first||!(step.removed.includes(i)||step.made.includes(i)))continue;
       if(pair.first===-1){pair.first=i;pair.left=2}
       else{
         pair.done=true;pair.left=0;
         return {wave,from:pair.first,to:i,bonus:true};
       }
     }
   }
   if(prior===-1&&pair.first!==-1){
     return {wave:steps.length-1,from:pair.first,to:pair.cells.find(i=>i!==pair.first),bonus:false};
   }
   if(prior!==-1&&swap){
     pair.left--;
     if(!pair.left)pair.first=-1;
   }
 }
 // A charge can only be granted by a new link. Show the actual increase when near the cap.
 function charge(pair,link,kit,meter,max,cap=2){
   if(!link?.bonus||pair.branch<0||pair.perk)return meter;
   const tool=pair.branch===1,delta=tool?Math.max(0,Math.min(1,cap-kit.charge)):Math.min(2,max-meter);
   pair.perk=(tool?'도구':'북')+(delta?' +'+delta:' 가득');
   if(tool)kit.charge+=delta;
   return tool?meter:meter+delta;
 }
 function draw(pair){
   const layer=document.getElementById('threadMarks'),badge=document.getElementById('threadStatus');
   layer.innerHTML=pair.done?'':pair.cells.map(i=>'<i class="'+(pair.first===i?'lit':pair.left?'wanted':'')+'" style="left:'+i%7*100/7+'%;top:'+Math.floor(i/7)*100/7+'%"><b>★</b></i>').join('');
   const perk=pair.perk||'이었어요!';
   badge.className=pair.done?'linked':pair.left?'seeking':'';
   badge.textContent=pair.done?'★ '+perk:pair.left?'★ '+pair.left+'수 안에':'☆ 별 잇기';
   badge.setAttribute('aria-label','별 잇기 '+(pair.done?'성공':pair.left?'한 개 남음, '+pair.left+'수 안에':'도움말'));
 }
 function collect(S,result,res,resName){
   const e=S.embroidery,lines=[];
   if(!result.won&&!result.harvested)return '';
   if(result.thread){
     e.thread++;
     lines.push('금빛 실 +1 (보유 '+e.thread+')');
   }
   if(e.pinned!==-1){
     if(branch(e.pinned)){
       S.res[res]=(S.res[res]||0)+5;
       S.stats.gathered+=5;
       lines.push('우표 선물 · '+resName(res)+' +5');
     }else{
       S.market.coins+=2;lines.push('우표 선물 · 금화 +2');
     }
   }
   return lines.join(' · ');
 }
 const cost=e=>e.stitched.length?3:1;
 function stitch(S,code){
   const e=S.embroidery,i=chapter(code);
   if(!valid(code)||!S.post.archive[i]||!page(i)||e.stitched.includes(code)||e.thread<cost(e))return false;
   if(primary(S,i)!==code&&!e.stitched.includes(primary(S,i)))return false;
   e.thread-=cost(e);
   e.stitched.push(code);
   if(e.pinned<0&&e.stitched.length===1)e.pinned=code;
   return true;
 }
 function pin(S,code){
   const e=S.embroidery;
   if(!e.stitched.includes(code))return false;
   e.pinned=e.pinned===code?-1:code;
   return true;
 }
 function ribbon(S,i){
   const e=S.embroidery;
   if(!e||i>=216)return '';
   const n=+e.stitched.includes(2*i)+e.stitched.includes(2*i+1);
   return n?' class="embroidered" data-sewn="'+(chapter(e.pinned)===i?'♥':n===2?'★★':'★')+'"':'';
 }
 function wallet(S){
   const e=S.embroidery;
   if(!e)return '';
   return '<div class="threadPurse"><b>✦ 금빛 실 '+e.thread+'개</b> · 뒷이야기 '+e.stitched.length+' / 432'+
     '<small>퍼즐에서 두 별을 잇고 성공하면 실을 받아요. 이야기 우표에 수를 놓아 뒷이야기를 열어 보세요.</small></div>';
 }
 function panel(S,i,l){
   const e=S.embroidery,k=page(i);
   if(!e||!k||i>=216)return '';
   const key=primary(S,i),ids=[key,key^1];
   const unlocked=ids.filter(id=>e.stitched.includes(id));
   const next=ids[unlocked.length],price=cost(e);
   const perk=id=>branch(id)?'일터 재료 +5':'금화 +2';
   const blurbs=unlocked.map(id=>{
     const pinned=e.pinned===id;
     return '<div class="psNote"><b>'+(key===id?'우리의 뒷이야기':'다른 답장을 보냈다면 · '+l.choices[branch(id)])+'</b>'+
       '<p>'+k[1+branch(id)]+'</p><button data-act="threadPin" data-i="'+id+'" aria-pressed="'+pinned+'">'+
       (pinned?'♥ 마을에서 떼기':'마을에 걸기')+' · '+perk(id)+'</button></div>';
   }).join('');
   const offer=next===undefined?'':'<button class="stitchBtn" data-act="stitch" data-i="'+next+'" '+(e.thread<price?'disabled':'')+'>'+
       (key===next?'내 답장 수놓기':'다른 답장 수놓기')+' · 실 '+price+'개'+
       '<small>'+perk(next)+(e.thread<price?' · 실 '+(price-e.thread)+'개 더 필요해요':'')+'</small></button>';
   return '<section class="threadCard"><div><b>✦ 금빛 우표</b><span>금빛 실 '+e.thread+'개</span></div>'+blurbs+offer+
     '<small>마을에 걸어 둔 우표 한 장이 퍼즐을 깰 때마다 선물을 줘요. 다른 답장을 열어도 추억은 그대로예요.</small></section>';
 }
 function paint(S,img){
   const flag=document.getElementById('threadFlag'),code=S.embroidery.pinned;
   flag.hidden=code===-1;
   if(flag.hidden||flag.dataset.code===String(code))return;
   const i=chapter(code),l=(globalThis.Seven?.letter||Campaign.read)(i,4,branch(code));
   flag.dataset.i=i;flag.dataset.code=code;
   flag.innerHTML=img(l.stamp)+'<b>'+(branch(code)?'재료 +5':'금화 +2')+'</b>';
   flag.setAttribute('aria-label',l.island+' 우표 보기 · '+flag.textContent);
 }
 globalThis.StarThread=Object.freeze({init,board,turn,charge,draw,collect,stitch,pin,ribbon,wallet,panel,paint});
})();
