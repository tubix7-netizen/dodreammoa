// Each visitor owns one itinerary. Only a completed transaction at a shop door
// earns money. Waiting, walking and pauses never credit a sale.
(() => {
  'use strict';
  const snack=['냠, 폭신해!','킁킁, 향긋','두근두근','쪽쪽, 꿀꺽','별 맛이야!','따그닥!'];
  const outing=['꽃이 폈어!','','쫑긋쫑긋','반짝반짝','두둥실','꽃비다!','꽥꽥, 안녕','찰칵!','','하늘까지!','빙글빙글','무지개다!'];
  const seat=id=>id===1||id===8;
  const distance=(a,[x,y])=>Math.hypot(a.x-x,a.y-y);
  const stroll=[36,66,43,73].flatMap(y=>[9,20,32,43,56,68,80,91].map(x=>[x,y]));
  // A town keeps its shop cooldowns across re-entry, never in a save.
  const sessions=new WeakMap();

  function run({town,shops,decor,actors,path,place,guide,dream,onSale=()=>{},onTip=()=>{}}){
    const session=sessions.get(town)||{time:0,deadlines:Array(6).fill(0)};
    sessions.set(town,session);
    // Count time away from the village without running any visitor actions.
    session.time=Math.max(session.time,performance.now()/1000);
    const ready=session.deadlines.map(end=>Math.max(0,end-session.time));
    const plans=new Map();
    let clock=0,ticket=0;
    function init(a){
      a.goods=a.restY=null;
      a.seated=false;
      a.bites=0;
      a.activity='';
      a.step='idle';
      plans.set(a,{phase:'choose',delay:a.kind*.46,round:0,last:null,shop:null,receipt:null,spot:null});
    }

    // The host and player are temporary obstacles on long trips. Keep the
    // shop door reachable even when the player is speaking to the cashier.
    function route(a,goal){
      const start=[a.x,a.y],extra=[];
      function avoid(x,y,r){
        if(Math.max(Math.abs(x-a.x),Math.abs(y-a.y))<r||
           Math.max(Math.abs(x-goal[0]),Math.abs(y-goal[1]))<r)return;
        extra.push([x-r,x+r,y-r,y+r]);
      }
      if(dream)avoid(dream.x,dream.y,5.9);
      if(guide)avoid(guide[0],guide[1],5.5);
      for(const [b,p] of plans)if(b!==a&&['line','snack','rest','pay'].includes(p.phase))avoid(b.x,b.y,4.25);
      const steps=path(start,goal,extra);
      return steps.length?steps:path(start,goal);
    }
    function walk(a,p,goal,phase){
      p.goal=goal;
      p.route=route(a,goal);
      p.phase=phase;
      a.activity='';
    }
    function wait(a,p,phase,seconds){
      p.phase=phase;
      p.delay=seconds;
      a.step='idle';
    }
    function reserved(a,goal){
      if(dream&&distance(dream,goal)<8||guide&&distance({x:guide[0],y:guide[1]},goal)<7)return true;
      for(const [b,p] of plans){
        if(b===a)continue;
        if(distance(b,goal)<6.7||p.goal&&distance({x:p.goal[0],y:p.goal[1]},goal)<7)return true;
      }
      return false;
    }
    function openSpace(a,p){
      // Look for a different open patch on each lap, close enough for a short stroll.
      let best,score=Infinity;
      for(let i=0;i<stroll.length;i++){
        const point=stroll[(i+a.kind*7+p.round*13)%stroll.length];
        const d=distance(a,point);
        if(d<8||d+i*.42>=score||reserved(a,point))continue;
        if(shops.some(([x,y],s)=>town.shops[s]&&Math.hypot(x-point[0],y+2-point[1])<8))continue;
        best=point;
        score=d+i*.42;
      }
      return best||[a.x,a.y];
    }
    function line(p){
      for(const other of plans.values())if(other.shop===p.shop&&other.ticket<p.ticket)return true;
      return false;
    }
    function approach(a,p){
      const [x,y]=shops[p.slot];
      if(!line(p)){walk(a,p,[x,y+2.3],'door');return}
      const side=a.x<x?-1:1;
      const options=[[8,5.5],[14,10],[-8,5.5],[0,11],[-14,10]].map(([dx,dy])=>[x+side*dx,y+dy]);
      walk(a,p,options.find(goal=>!reserved(a,goal))||options[3],'queue');
    }
    function choose(a,p){
      let best=null,score=-Infinity;
      for(const [i,shop] of town.shops.entries()){
        if(!shop)continue;
        let count=0;
        for(const other of plans.values())if(other.shop===shop.id)count++;
        if(count>=2)continue;
        const first=a.kind===0&&!p.round&&shop.id===0;
        const value=(first?200:0)+(!shop.sales?12:0)+(Market.favorite(a.kind)===shop.id?8:0)
          -(p.last===shop.id?13:0)-count*27-distance(a,shops[i])*.23
          +Math.min(15,clock-ready[shop.id]);
        if(value>score){score=value;best=i}
      }
      p.round++;
      if(best===null){
        walk(a,p,openSpace(a,p),'stroll');
        return;
      }
      p.slot=best;
      p.shop=town.shops[best].id;
      p.ticket=++ticket;
      approach(a,p);
    }
    function outingFor(a,p){
      let best=null,score=-Infinity;
      for(const [i,id] of town.decor.entries()){
        if(id==null)continue;
        const [x,y]=decor[i],goal=[x,y+(seat(id)?-2.6:3.4)];
        if(reserved(a,goal))continue;
        const first=a.kind===0&&p.round===1&&!town.bonds?.[0]&&i===6&&id===1;
        const value=(first?200:0)+(id===12+a.kind?158:0)+(seat(id)?35:0)+(id===9||id===10?6:0)-distance(a,goal);
        if(value>score){score=value;best={i,id,goal}}
      }
      p.spot=best;
      if(!best){
        walk(a,p,openSpace(a,p),'out');
      }else if(seat(best.id)){
        const [x,y]=decor[best.i];
        walk(a,p,[x,y+3],'out');
        if(p.route.length||distance(a,p.goal)<.01)p.route.push(best.goal);
        p.goal=best.goal;
      }else walk(a,p,best.goal,'out');
    }
    function depart(a,p){
      p.spot=p.receipt=null;
      a.exitY=a.restY=null;
      place(a,a.x,a.y);
      if(town.shops.filter(Boolean).length>=4)wait(a,p,'choose',.45);
      else walk(a,p,openSpace(a,p),'stroll');
    }
    function arrive(a,p){
      switch(p.phase){
        case 'stand':depart(a,p);break;
        case 'stroll':wait(a,p,'choose',1.6+a.kind%3*.4);break;
        case 'queue':wait(a,p,'line',0);break;
        case 'door':
          wait(a,p,'pay',.95);
          a.activity='하나 주세요';
          break;
        case 'out':
          a.seated=seat(p.spot?.id);
          if(a.seated){
            a.dir=-1;
            a.restY=decor[p.spot.i][1];
          }
          a.activity=snack[a.goods];
          a.bites=0;
          wait(a,p,'snack',a.seated?5.25:3.25);
          break;
      }
    }
    function advance(a,p,dt){
      let travel=(11.2+a.kind%3*.6)*dt;
      while(p.route.length){
        const goal=p.route[0],d=distance(a,goal),amount=Math.min(travel,d);
        const dx=goal[0]-a.x,dy=goal[1]-a.y;
        if(Math.abs(dx)>.05)a.dir=Math.sign(dx);
        a.step='walk';
        a.walk+=amount/6;
        if(amount<d){
          place(a,a.x+dx*amount/d,a.y+dy*amount/d);
          return;
        }
        place(a,...goal);
        travel-=d;
        p.route.shift();
      }
      p.route=null;
      // A blocked route must not turn into a remote checkout or a free tip.
      if(distance(a,p.goal)>.01){
        if(p.phase==='out')wait(a,p,'paid',.7);
        else {p.shop=null;wait(a,p,'choose',.7)}
        return;
      }
      arrive(a,p);
    }
    function step(a,dt){
      if(!(dt>0))return;
      const p=plans.get(a);
      const elapsed=dt/actors.length;
      clock+=elapsed;
      session.time+=elapsed;
      if((p.phase==='queue'||p.phase==='line')&&!line(p))approach(a,p);
      if(p.route){advance(a,p,dt);return}
      if(p.phase==='snack')a.bites+=dt;
      p.delay-=dt;
      if(p.delay>0)return;
      switch(p.phase){
        case 'choose':choose(a,p);break;
        case 'pay':{
          if(clock<ready[p.shop])return;
          const r=Market.checkout(town,p.slot,a.kind);
          if(!r){p.shop=null;wait(a,p,'choose',1);return}
          const gap=5.6+(r.serial%5)*.48;
          ready[r.id]=clock+gap;
          session.time=Math.max(session.time,performance.now()/1000);
          session.deadlines[r.id]=session.time+gap;
          p.last=p.shop;
          p.receipt=r;
          a.goods=r.id;
          a.activity=r.favorite?'내 최애야!':'고마워요!';
          wait(a,p,'paid',.55);
          onSale(a,r);
          break;
        }
        case 'paid':
          p.shop=null;
          outingFor(a,p);
          break;
        case 'snack':
          a.bites=0;
          a.goods=null;
          a.activity=a.seated?'푹 쉬는 중':p.spot?.id===a.kind+12?'찰칵!':p.spot?.id>=20?['두둥탁!','출발, 뿌뿌!','바람 솔솔','딩동댕!'][p.spot.id-20]:outing[p.spot?.id]||'';
          wait(a,p,'rest',a.seated?1.25:p.spot?2.1:.8);
          break;
        case 'rest':{
          const receipt=p.receipt,tip=(a.seated||p.spot?.id===9||p.spot?.id===a.kind+12)&&Market.tip(town,receipt,p.spot?.id);
          // Stay on the seat through the tip. Step off on the near side so
          // the bench back never hides a friend when they get up.
          wait(a,p,'leaving',.08);
          if(tip)onTip(a,receipt);
          break;
        }
        case 'leaving':
          a.activity='';
          if(a.seated){
            a.seated=false;
            a.exitY=a.restY;a.restY=null;
            walk(a,p,[a.x,a.exitY+1],'stand');
          }else depart(a,p);
          break;
      }
    }
    function refresh(){
      for(const [a,p] of plans){
        // New shop walls can cover a moving visitor. Step out to the front.
        shops.forEach(([x,y],i)=>{
          if(town.shops[i]&&Math.abs(a.x-x)<9.5&&a.y>y-11&&a.y<y+1)place(a,a.x,y+1.1);
        });
        if(p.shop!=null&&!p.receipt){
          const slot=town.shops.findIndex(s=>s?.id===p.shop);
          if(slot<0){
            p.shop=p.route=null;
            a.activity='';
            wait(a,p,'choose',0);
          }else if(slot!==p.slot||p.route){
            p.slot=slot;
            approach(a,p);
          }
        }else if(p.spot&&town.decor[p.spot.i]!==p.spot.id){
          a.restY=null;
          a.seated=false;
          p.spot=null;
          if(p.phase==='stand'){p.route=null;depart(a,p);continue}
          if(a.goods!=null){
            a.bites=0;
            outingFor(a,p);
          }else{
            a.activity='';
            place(a,a.x,a.y);
          }
        }else if(p.phase==='out')outingFor(a,p);
        else if(p.route)walk(a,p,p.goal,p.phase);
      }
    }
    return {step,refresh,init};
  }
  globalThis.Visitors=Object.freeze({run});
})();
