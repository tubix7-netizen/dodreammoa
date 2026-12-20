// Distances use the same world coordinates as the side-scrolling artwork.
(() => {
  'use strict';
  const routes = [
    { // Cross the brook with one jump at each edge.
      ground:[[0,0,285],[366,-12,246],[708,18,235],[1051,-20,200],
        [1351,-50,245],[1700,-8,202],[1970,24,205],[2300,-5,460]],
      post:[[176,-34],[347,-112],[679,-117],[1008,-92],[1161,-60],[1315,-133],
        [1660,-157],[1961,-115],[2244,-95],[2476,-40]]
    },
    { // The steps above the harbor end in a longer glide.
      ground:[[0,0,296],[396,0,165],[699,-20,218],[1028,-47,183],
        [1360,12,236],[1729,-24,180],[2024,-51,156],[2350,-18,210],[2703,16,415]],
      post:[[159,-39],[359,-118],[636,-116],[818,-59],[980,-140],[1286,-156],
        [1490,-27],[1666,-104],[1974,-143],[2275,-162],[2632,-131],[2843,-19]]
    },
    { // Vineyard terraces introduce gaps that require an extra wingbeat.
      ground:[[0,0,280],[402,-28,166],[718,-31,168],[1054,6,206],
        [1464,-10,192],[1788,-46,154],[2121,-17,155],[2481,29,177],
        [2798,-6,164],[3168,-29,392]],
      post:[[173,-34],[341,-120],[640,-147],[965,-143],[1163,-36],[1374,-155],
        [1722,-129],[2030,-164],[2395,-164],[2585,-13],[2728,-82],[3081,-166],[3320,-79]]
    },
    { // Longer jumps alternate with short grassy islands below the stars.
      ground:[[0,0,288],[420,-31,172],[761,11,153],[1132,-8,148],
        [1434,-38,175],[1845,-11,141],[2160,30,142],[2509,-14,164],
        [2809,-46,141],[3174,-24,144],[3450,15,150],[3819,-16,366]],
      post:[[167,-36],[352,-119],[673,-143],[1038,-149],[1356,-125],[1559,-83],
        [1732,-176],[2067,-129],[2420,-137],[2740,-135],[2905,-81],[3074,-177],
        [3383,-133],[3720,-152],[3938,-63]]
    }
  ];
  const speed=254, gravity=1340, foot=11, grace=.11;
  const streakWindow=3.4,flightTime=4,required=3;
  const stampTime=.6;
  // Feet above the bank at each turn of a sky path. Higher routes have steeper dives.
  const altitudes=[[210,134,206],[190,239,116],[233,103,227],[175,242,103]];
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));

  function create(region=0) {
    const route=routes[region] || routes[0];
    const ledges=route.ground.map(([x,y,w])=>({x,y,w}));
    const letters=route.post.map(([x,y])=>({x,y,got:false}));
    const last=ledges[ledges.length-1];
    const r={ledges,letters,finishX:last.x+last.w-150,count:0,x:82,y:0,vx:0,vy:0,
      face:1,grounded:true,flaps:1,fallTime:0,won:false,step,
      chain:0,chainLeft:0,ceiling:264,flight:0,landing:false,flights:0,
      stars:0,stamps:[],flightAge:0};
    let checkpoint=ledges[0],coyote=grace,buffer=0;
    let descent=null;
    function clearChain(){r.chain=0;r.chainLeft=0}
    function revealSky(){
      // Anchor the path to ignition so late starters still get a chance. A
      // second takeoff offers only the stamps missed on the first flight.
      r.stamps=[];
      const heights=altitudes[region]||altitudes[0];
      for(let i=r.stars;i<heights.length;i++){
        const x=r.x+250+357*(i-r.stars);
        if(x>=r.finishX-55)break;
        r.stamps.push({x,y:-heights[i]-39,got:false});
      }
    }
    function collectStamps(events){
      for(const p of r.stamps){
        const tolerance=route===routes[0]?48:37;
        if(p.got||((p.x-r.x)/42)**2+((p.y-r.y+39)/tolerance)**2>1)continue;
        p.got=true;r.stars++;r.flight+=stampTime;
        events.push('stamp');
      }
    }
    function collect(events) {
      for(const letter of letters){
        if(letter.got)continue;
        const dx=letter.x-r.x,dy=letter.y-r.y+30;
        // The updraft catches envelopes as Dream passes overhead.
        if(r.flight>0||r.landing ? Math.abs(dx)>42 : (dx/40)**2+(dy/47)**2>1)continue;
        letter.got=true;r.count++;events.push('mail');
        if(r.flight>0||r.landing)continue;
        r.chain++;r.chainLeft=streakWindow;
        if(r.chain<required)continue;
        clearChain();
        r.flight=flightTime;r.flightAge=0;r.flights++;revealSky();
        r.grounded=false;r.flaps=1;buffer=coyote=0;
        r.vy=-310;
        events.push('ignite');
      }
    }
    function finish(events){
      if(!r.grounded||r.x<r.finishX-48)return;
      r.won=true;r.vx=r.vy=0;r.face=1;
      clearChain();events.push('finish');
    }
    function bankAt(x){
      return ledges.find(b=>x>=b.x+5&&x<=b.x+b.w-5);
    }
    // On expiry, coast in the direction of travel. Look for a safe patch of grass
    // at the projected touchdown, including when the timer runs out over water.
    function settle(direction,events){
      const target=r.finishX-48;
      const speedX=direction*speed;
      const aim=clamp(r.x+speedX*.48,24,target);
      let best=null;
      for(const ledge of ledges){
        const x=clamp(aim,Math.max(24,ledge.x+19),Math.min(target,ledge.x+ledge.w-19));
        const cost=Math.abs(x-aim)+(direction&&(x-r.x)*direction<0?160:0);
        if(!best||cost<best.cost)best={ledge,x,cost};
      }
      descent={...best,sx:r.x,sy:r.y,dt:0,duration:clamp(Math.abs(best.x-r.x)/285,.4,.83)};
      r.flight=0;r.landing=true;r.vy=0;
      events.push('settle');
    }
    function coast(dt,events){
      const a=descent;
      a.dt+=dt;
      const q=clamp(a.dt/a.duration,0,1);
      const old=r.y;
      r.x=a.sx+(a.x-a.sx)*q;
      const delta=a.ledge.y-a.sy;
      r.y=a.sy+delta*q*q;
      // Clear any cliff lips until directly above the landing platform.
      if(r.x<a.ledge.x||r.x>a.ledge.x+a.ledge.w)r.y=Math.min(r.y,a.ledge.y-6);
      r.vy=(r.y-old)/dt;
      r.vx=(a.x-a.sx)/a.duration;
      collect(events);
      if(q<1)return;
      r.landing=false;descent=null;r.grounded=true;
      checkpoint=a.ledge;r.y=checkpoint.y;r.vx=r.vy=0;
      r.flaps=1;coyote=grace;
      events.push('land');finish(events);
    }
    function fly(dt,direction,pressed,lifting,down,events){
      const age=r.flightAge; r.flightAge+=dt;
      const right=r.finishX-48;
      r.x=clamp(r.x+r.vx*dt,24,right);
      if(r.x>=right){settle(1,events);return}
      if(pressed)events.push('glide');
      const climbing=lifting||pressed;
      const vy=age<.38?-274:climbing?-242:down?255:116;
      if(pressed)r.vy=Math.min(-235,r.vy);
      r.vy+=(vy-r.vy)*(1-Math.exp(-dt*11));
      const next=r.y+r.vy*dt;
      r.y=clamp(next,-r.ceiling,Math.max(-65,r.y));
      if(next!==r.y)r.vy=0;
      const ground=bankAt(r.x);
      if(ground)checkpoint=ground;
      collect(events);
      collectStamps(events);
      r.flight=Math.max(0,r.flight-dt);
      if(r.flight<1e-6)settle(direction,events);
    }
    function step(dt,direction,jumpPressed,lifting=false,down=false) {
      const events=[];
      if (r.won) return events;
      if (r.fallTime>0) {
        r.fallTime=Math.max(0,r.fallTime-dt);
        if (!r.fallTime) {
          r.x=checkpoint.x+Math.min(82,checkpoint.w*.4);
          r.y=checkpoint.y; r.vx=r.vy=0;
          r.grounded=true; r.face=1; r.flaps=1;
          buffer=0; coyote=grace;
          events.push('respawn');
        }
        return events;
      }
      if(r.chainLeft>0){
        r.chainLeft=Math.max(0,r.chainLeft-dt);
        if(r.chainLeft<1e-6)clearChain();
      }
      if(r.landing){coast(dt,events);return events}
      if (direction) r.face=direction;
      const accel=direction ? (direction*r.vx<0 ? 3200 : 2120) : 2900;
      r.vx+=clamp(direction*speed-r.vx,-accel*dt,accel*dt);

      if(r.flight>0){
        fly(dt,direction,jumpPressed,lifting,down,events);return events;
      }

      // Catch slightly early taps at landing and slightly late taps at takeoff.
      coyote=r.grounded ? grace : Math.max(0,coyote-dt);
      buffer=jumpPressed ? .125 : Math.max(0,buffer-dt);
      if (buffer>0 && (coyote>0 || r.flaps)) {
        if (coyote>0) {
          r.vy=-497;
          events.push('jump');
        } else {
          // Shorten only the very highest flaps to keep Dream in view.
          r.vy=-Math.min(447,Math.sqrt(2*gravity*Math.max(0,r.y+177)));
          r.flaps--;
          events.push('flap');
        }
        buffer=coyote=0;
        r.grounded=false;
      }

      const wasGrounded=r.grounded;
      const oldX=r.x,oldY=r.y;
      r.x=clamp(r.x+r.vx*dt,24,r.finishX-48);
      r.vy+=gravity*dt;
      r.y+=r.vy*dt;
      r.grounded=false;
      for (const ledge of ledges) {
        const left=ledge.x-foot,right=ledge.x+ledge.w+foot;
        if (r.x<=left || r.x>=right) continue;
        if (r.vy>=0 && oldY<=ledge.y && r.y>=ledge.y) {
          r.y=ledge.y;
          r.vy=0;
          r.grounded=true;
          r.flaps=1;
          checkpoint=ledge;
          if (!wasGrounded) events.push('land');
        } else if (r.y>ledge.y) {
          // Cliff sides stop horizontal motion but allow a recovery flap.
          r.x=oldX<=left ? left : right;
          r.vx=0;
        }
      }
      if (r.y>=95) {
        clearChain();r.fallTime=.48; r.vy=r.vx=0;
        r.y=95;
        events.push('splash');
        return events;
      }
      collect(events);
      finish(events);
      return events;
    }
    return r;
  }
  globalThis.ParcelTrack=Object.freeze({create,streakWindow,flightTime,required,stampTime});
})();
