// 하늘 마을. No paid currencies. A second tap on a separate price sheet
// commits one draw. Both eligibility and the wallet are checked at that point.
(() => {
 'use strict';
 const grades=['일반','고급','희귀','에픽','전설','초월'];
 const items=[
   ['사과잼 오두막','grove0','fruit'],['반딧불 우물','grove1','water'],
   ['달토끼 제과점','shop0_2','wheat'],['아침이슬 정원','shop1_2','flower'],
   ['저녁별 서점','shop2_3','wood'],['파도빛 유리공방','shop3_3','stone'],
   ['꿈결 회전궁','spring5','all'],['별시계 도서관','spring4','coins'],
   ['황금날개 성채','sunkeep','coins'],['노을의 방주','starark','all'],
   ['오로라 대성전','aurora','dust'],['은하수 공중정원','skycastle','both']
 ].map(([name,pic,perk],id)=>({name,pic,perk,id,tier:Math.floor(id/2)}));
 const price=[6000,25000],dust=[0,80];
 const amount=[2,4,7,9,22,35];
 const num=v=>Number.isSafeInteger(v)&&v>0?v:0;
 const fmt=n=>n.toLocaleString('en-US');
 function tag(tier){return '<em class="bpTag tier'+tier+'">'+grades[tier]+'</em>'}
 function rank(id){
   const names=[['well','orchard','flowers','thicket','bench','tulips','lamp'],
    ['picnic','arch','fountain','swing','bakery','juice','florist','post'],
    ['blossom','bunny','balloons','wheel','carousel','observatory','pavilion','harbour']];
   const i=names.findIndex(row=>row.includes(id));
   return tag(i===-1?3:i);
 }
 function init(S){
   const data=S.skyTown||{},levels=items.map(({id,tier})=>tier<4||Campaign.endless(S.post)?num(data.levels?.[id]):0);
   const plots=[null,null,null];
   for(let i=0;i<plots.length;i++){
     const id=data.plots?.[i];
     if(Number.isInteger(id)&&levels[id]&&!plots.includes(id))plots[i]=id;
   }
   return S.skyTown={levels,plots,ordinary:Math.min(9,num(data.ordinary)),rare:Math.min(7,num(data.rare)),ultimate:Math.min(39,num(data.ultimate))};
 }
 // Six grades, and last how often there is nothing on the plan at all.
 function odds(q,k){
   if(!k)return q.ordinary===9?[0,0,0,100,0,0,0]:[36,22,12,5,0,0,25];
   if(q.ultimate===39)return [0,0,0,0,0,100,0];
   return q.rare===7?[0,0,0,0,98,2,0]:[0,0,36,29,13,2,20];
 }
 const allowed=(s,k)=>k===0||k===1&&Campaign.endless(s.post);
 const enough=(s,k)=>allowed(s,k)&&s.market.coins>=price[k]&&s.post.dust>=dust[k];
 function draw(S,k,random=Math.random){
   if(!enough(S,k))return null;
   const q=S.skyTown,weights=odds(q,k);
   let r=random()*100;
   const t=weights.findIndex(w=>(r-=w)<0);
   if(t<0||t>3&&t<6&&!Campaign.endless(S.post))return null;
   S.market.coins-=price[k];S.post.dust-=dust[k];
   if(t===6){if(k){q.rare++;q.ultimate++}else q.ordinary++;return {miss:HavenLuck.empty(S,k?90:30,random())}}
   const id=t*2+Math.floor(random()*2);
   if(!k)q.ordinary=t===3?0:q.ordinary+1;
   else{q.rare=t>=4?0:q.rare+1;q.ultimate=t===5?0:q.ultimate+1}
   q.levels[id]++;
   const free=q.plots.indexOf(null);
   if(free!==-1&&!q.plots.includes(id))q.plots[free]=id;
   return items[id];
 }
 const gain=(item,lv)=>item.perk==='dust'?1+Math.floor((lv-1)/2):amount[item.tier]+(lv-1)*Math.max(1,item.tier);
 function reward(S,g,r,grant=false){
   if(!r.won)return '';
   const q=S.skyTown;
   let coins=0,stars=0,goods=0;
   for(const id of q.plots){
     if(id==null)continue;
     const item=items[id],n=gain(item,q.levels[id]),key=item.perk;
     if(key==='coins'||key==='both')coins+=n;
     if(key==='dust'&&r.id>=1116)stars+=n;
     for(const {id:k} of HavenData.RES){
       if(key==='all'||key==='both'||k===key){
         goods+=n;
         if(grant)g[k]=(g[k]||0)+n;
       }
     }
   }
   if(grant){S.market.coins+=coins;S.post.dust+=stars}
   const msg=[goods&&'재료 +'+goods,coins&&'금화 +'+coins,stars&&'별가루 +'+stars].filter(Boolean);
   return msg.length?'하늘 마을 · '+msg.join(' / '):'';
 }
 function create({S,img,sheet,save,render,celebrate,resName,resGem=()=>'',sound=()=>{}}){
   const q=init(S),sky=()=>Campaign.endless(S.post);
   let mode=0;
   function perk(v){
     const n=gain(v,q.levels[v.id]||1);
     return (v.perk==='all'?'여섯 재료 각각':v.perk==='coins'?'금화':v.perk==='dust'?'무한 여정 별가루':v.perk==='both'?'금화와 여섯 재료 각각':resName(v.perk))+' +'+n;
   }
   const cover=v=>'<span class="bpIcon tier'+v.tier+'">'+(v.tier>=4?SkyArt(v.id):img(v.pic))+'</span>';
   const wallet=()=>'<div class="bpMoney">'+img('coin')+fmt(S.market.coins)+(sky()?'<b>✦ 별가루 '+fmt(S.post.dust)+'</b>':'')+'</div>';
   const cost=()=>'금화 '+fmt(price[mode])+(mode?' + 별가루 80':'');
   const rates=()=>'<div class="bpRates">'+odds(q,mode).map((w,i)=>w?'<span>'+(i<6?tag(i):'<em class="bpTag none">꽝</em>')+w+'%</span>':'').join('')+'</div>';
   function link(){return '<button class="trailLink bpLink" data-act="blueprints">'+img('landmark3')+'<span>건물 뽑기<small>하늘 마을 꾸미기</small></span> ›</button>'}
   function paint(){
     document.getElementById('skyLots').innerHTML=q.plots.map((id,i)=>id==null?'':'<button data-act="blueprints" style="left:'+[37,50,63][i]+'%" aria-label="'+items[id].name+'">'+cover(items[id])+'</button>').join('');
   }
   const plot=(id,i,selection)=>'<button '+(Number.isInteger(selection)?'data-bp="pick" data-slot="'+i+'" data-i="'+selection+'"':'data-bp="slot" data-i="'+i+'"')+'>'+(id==null?'<span class="bpEmpty">＋</span>빈 구름':cover(items[id])+'<b>'+items[id].name+'</b>')+'</button>';
   const nav='<button class="mini" data-bp="home">‹ 하늘 마을</button>';
   function book(index=-1){
     const list=items.map(v=>{
       const n=q.levels[v.id],set=q.plots.includes(v.id);
       return '<button class="bpItem" data-bp="pick" data-i="'+v.id+'" data-slot="'+index+'" '+(!n?'disabled':'')+'>'+
         cover(v)+'<span>'+tag(v.tier)+' <b>'+v.name+'</b><small>'+perk(v)+'</small></span><strong>'+
         (!n?v.tier>=4&&!sky()?'잠김':'미보유':set?'배치됨':n+'단계 ›')+'</strong></button>';
     });
     sheet('<section class="bpClub">'+nav+'<h2 id="sheetTitle">'+(index===-1?'건물 도감':(index+1)+'번 구름에 지을 건물')+'</h2>'+
       '<p class="sub">이야기나 도전 퍼즐에 성공하면 배치한 건물에서 선물이 와요. 중복은 자동 강화돼요.</p>'+
       (index>=0&&q.plots[index]!=null?'<button class="mini" data-bp="remove" data-i="'+index+'">이 건물 보관하기</button>':'')+list.join('')+'</section>');
   }
   function place(id,index){
     if(!q.levels[id])return;
     if(index<0){
       sheet('<section class="bpClub">'+nav+'<h2 id="sheetTitle">'+items[id].name+' · '+q.levels[id]+'단계</h2><p>'+perk(items[id])+'</p>'+
         '<h3>어디에 지을까요?</h3><div class="bpPlots">'+q.plots.map((v,i)=>plot(v,i,id)).join('')+
         '</div><p class="sub">원래 있던 건물은 보관하거나 서로 자리를 바꿔요.</p></section>');
       return;
     }
     if(![0,1,2].includes(index))return;
     const old=q.plots.indexOf(id);
     if(old!==-1)q.plots[old]=q.plots[index];
     q.plots[index]=id;save();render();open(mode);
   }
   function open(k=0){
     mode=allowed(S,k)?k:0;
     const note=mode?'전설 이상까지 최대 '+Math.min(8-q.rare,40-q.ultimate)+'회 · 초월까지 최대 '+(40-q.ultimate)+'회':'에픽까지 최대 '+(10-q.ordinary)+'회';
     sheet('<section class="bpClub"><h2 id="sheetTitle">하늘 마을</h2>'+wallet()+
       '<div class="bpPlots">'+q.plots.map((v,i)=>plot(v,i)).join('')+'</div><p class="sub">구름을 눌러 배치해요. 중복은 자동 강화!</p>'+
       '<nav><button data-bp="home" aria-pressed="'+(!mode)+'">마을 도면</button><button data-bp="star" aria-pressed="'+!!mode+'">은하 도면 '+(sky()?'':'· 잠김')+'</button></nav>'+
       '<div class="bpStand '+(mode?'cosmic':'')+'">'+cover(items[mode?11:7])+'<div><b>'+(mode?'전설과 초월에 도전':'일반부터 에픽까지')+'</b><small>'+note+'</small></div></div>'+
       '<h3>다음 뽑기 확률</h3>'+rates()+'<p class="sub">같은 등급의 두 건물은 확률이 같아요.</p>'+
       '<button class="big amber" data-bp="ask" '+(enough(S,mode)?'':'disabled')+'>한 번 뽑기 · '+cost()+'</button>'+
       (enough(S,mode)?'':'<p class="sub">'+[S.market.coins<price[mode]?'금화 '+fmt(price[mode]-S.market.coins)+'개':'',S.post.dust<dust[mode]?'별가루 '+(dust[mode]-S.post.dust)+'개':''].filter(Boolean).join('와 ')+' 더 필요해요.</p>')+
       '<div class="bpFoot"><button class="mini" data-bp="book">도감 '+q.levels.filter(Boolean).length+'/12</button><button class="mini" data-act="post">편지로 ›</button></div></section>');
   }
   function lock(){
     sheet('<section class="bpClub">'+nav+'<h2 id="sheetTitle">은하 도면</h2><div class="bpStand cosmic">'+cover(items[11])+cover(items[10])+'</div><h3>전설 · 초월 등급</h3><p>지도의 여섯 별을 밝히고 마지막 편지를 읽으면 열려요.</p><p>한 번에 금화 25,000개와 별가루 80개가 들어요. 별가루는 무한 여정에서 얻어요.</p><button data-act="post" class="big blue">편지 읽으러 가기</button></section>');
   }
   function ask(){
     if(!enough(S,mode))return open(mode);
     sheet('<section class="bpClub"><h2 id="sheetTitle">'+(mode?'은하':'마을')+' 도면을 뽑을까요?</h2>'+wallet()+rates()+
       '<p>이번 뽑기에 <b>'+cost()+'</b> 소모돼요.</p><p class="sub">중복 건물은 자동으로 강화돼요.</p><div class="bpFoot">'+nav+
       '<button class="big green" data-bp="draw">한 번 뽑기</button></div></section>');
   }
   function reveal(){
     const v=draw(S,mode);if(!v)return open(mode);
     save();render();
     if(v.miss){
       sound('draw');setTimeout(()=>sound('lose'),850);
       return sheet(HavenLuck.sheet({toy:v.miss,gem:img(resGem(v.miss.res)),again:'<button class="big amber" data-bp="ask"'+(enough(S,mode)?'':' disabled')+'>한 번 더</button>',back:nav}))
     }
     const level=q.levels[v.id];
     sheet('<section class="bpClub bpReveal tier'+v.tier+'"><h2 id="sheetTitle">'+(level>1?'건물 강화!':'새 건물 발견!')+'</h2>'+
       cover(v)+'<div>'+tag(v.tier)+' <b>'+v.name+' · '+level+'단계</b></div><p>'+perk(v)+'</p>'+
       '<p class="sub">'+(q.plots.includes(v.id)?'구름 위에서 다음 수확을 기다려요.':'도감에 보관했어요. 구름을 선택해 배치해요.')+'</p>'+
       wallet()+'<div class="bpFoot">'+nav+'<button class="mini" data-bp="pick" data-i="'+v.id+'" data-slot="-1">배치하기</button></div></section>');
     celebrate(innerWidth/2,innerHeight*.45,110+v.tier*12);
   }
   document.addEventListener('click',e=>{
     const b=e.target.closest('[data-bp]');
     if(!b||!b.isConnected||b.disabled)return;
     const i=Number(b.dataset.i);
     switch(b.dataset.bp){
       case 'home':open();break;
       case 'star':sky()?open(1):lock();break;
       case 'book':book();break;
       case 'ask':ask();break;
       case 'draw':reveal();break;
       case 'slot':book(i);break;
       case 'pick':place(i,Number(b.dataset.slot));break;
       case 'remove':q.plots[i]=null;save();render();open(mode);break;
     }
   });
   return {link,open,paint};
 }
 globalThis.Blueprints=Object.freeze({init,rank,odds,draw,create,reward,items});
})();
