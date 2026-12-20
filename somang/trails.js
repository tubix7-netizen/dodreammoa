// Map coordinates match the projection of the Blender terrain (150 x 100).
(() => {
 'use strict';
 const W=150,H=100,eps=1e-9;
 const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const world=[0,0,W,H];
 const inBox=(p,b)=>p[0]>=b[0]-eps&&p[1]>=b[1]-eps&&p[0]<=b[2]+eps&&p[1]<=b[3]+eps;
 const radius=(p,e)=>((p[0]-e[0])/e[2])**2+((p[1]-e[1])/e[3])**2;
 function create({zones=[],bridges=[],blocked=[]}){
   const inside=p=>inBox(p,world)&&(zones.some(e=>radius(p,e)<=1+eps)||bridges.some(b=>inBox(p,b)))&&!blocked.some(e=>radius(p,e)<1-eps);

   // Find the closest accessible rim, refining the contact point along its curve.
   // Only off-map taps and old save positions need these cached samples.
   let rims;
   function borders(){
     const points=[];
     function trace(at,n){
       for(let i=0;i<n;i++){
         const p=at(i/n);
         if(inside(p))points.push({p,at,t:i/n,step:1/n});
       }
     }
     for(const [x,y,w,h] of [...zones,...blocked]){
       trace(t=>[x+w*Math.cos(t*2*Math.PI),y+h*Math.sin(t*2*Math.PI)],4*Math.ceil(Math.max(w,h)*5));
     }
     for(const [x,y,u,v] of [...bridges,world]){
       const c=[[x,y],[x,v],[u,v],[u,y],[x,y]];
       for(let j=0;j<4;j++){
         const a=c[j],b=c[j+1];
         trace(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],Math.ceil(length(a,b)*3));
       }
     }
     return points;
   }
   function snap(p){
     if(inside(p))return p.slice();
     rims??=borders();
     const dist=a=>(a[0]-p[0])**2+(a[1]-p[1])**2;
     let best=Infinity,edge;
     for(const e of rims){
       const d=dist(e.p);
       if(d<best){best=d;edge=e}
     }
     if(!edge)throw Error('Map needs a walkable surface');
     let {at,t,step}=edge;
     for(let i=0;i<23;i++,step*=.5){
       for(const u of [Math.max(0,t-step),Math.min(1,t+step)]){
         const q=at(u),d=dist(q);
         if(d<best&&inside(q)){best=d;t=u}
       }
     }
     return at(t);
   }

   // Clip a segment against the analytic footprints. Merge all land intervals
   // touching the start, then stop at the first rock, gap, or map edge.
   const low=[],high=[];
   function reach(a,b){
     const x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y;
     if(dx*dx+dy*dy<1e-20)return 1;
     let end=1,n=0;
     if(dx)end=Math.min(end,((dx>0?W:0)-x)/dx);
     if(dy)end=Math.min(end,((dy>0?H:0)-y)/dy);
     for(let i=-blocked.length;i<zones.length;i++){
       const e=i<0?blocked[~i]:zones[i];
       const s=(x-e[0])/e[2],t=(y-e[1])/e[3],u=dx/e[2],v=dy/e[3];
       const l=u*u+v*v,det=l*(i<0?1-eps:1+eps)-(s*v-t*u)**2;
       if(det<=0)continue;
       const mid=-(s*u+t*v)/l,r=Math.sqrt(det)/l;
       const lo=mid-r,hi=mid+r;
       if(hi<=eps||lo>=end)continue;
       if(i<0){
         if(det>l*1e-12)end=Math.min(end,Math.max(0,lo));
       }else{
         if(lo<=eps&&hi>=end)return end;
         low[n]=lo;high[n++]=hi;
       }
     }
     for(const box of bridges){
       if(!dx&&(x<box[0]-eps||x>box[2]+eps)||!dy&&(y<box[1]-eps||y>box[3]+eps))continue;
       low[n]=Math.max(dx?(box[dx>0?0:2]-x)/dx:-Infinity,dy?(box[dy>0?1:3]-y)/dy:-Infinity);
       high[n++]=Math.min(dx?(box[dx>0?2:0]-x)/dx:Infinity,dy?(box[dy>0?3:1]-y)/dy:Infinity);
     }
     let through=0,prev;
     do{
       prev=through;
       for(let i=0;i<n;i++)if(low[i]<=through+eps&&high[i]>through)through=high[i];
     }while(prev<through&&through<end);
     return Math.max(0,Math.min(end,through));
   }
   const clear=(a,b)=>reach(a,b)>=1-eps;

   function slide(from,p){
     const a=snap(from);
     if(inside(p)&&clear(a,p))return p.slice();
     // Project the step onto nearby headings. Prefer the reachable point
     // closest to the intended step, never moving sideways faster than input.
     const dx=p[0]-a[0],dy=p[1]-a[1];
     let best=0,angle=0,q=a;
     function tryAngle(t){
       const c=Math.cos(t),s=Math.sin(t);
       if(c*c<=best)return;
       const u=(dx*c-dy*s)*c,v=(dx*s+dy*c)*c;
       const k=reach(a,[a[0]+u,a[1]+v])*(1-1e-7);
       const gain=k*(2-k)*c*c;
       if(gain<=best)return;
       const b=[a[0]+u*k,a[1]+v*k];
       if(inside(b)){best=gain;angle=t;q=b}
     }
     tryAngle(0);
     for(let i=1;i<9;i++){tryAngle(i*Math.PI/18);tryAngle(-i*Math.PI/18)}
     for(let i=1;i<=8;i++){
       const d=Math.PI/(18*2**i),prev=angle;
       tryAngle(prev-d);tryAngle(prev+d);
     }
     return q;
   }

   // Lazy A* grid. Both the grid edges and the final shortcuts must be
   // continuously walkable, including diagonals near the mouths of bridges.
   function grid(scale){
     const stride=W*scale+1,size=stride*(H*scale+1),nodes=new Array(size);
     function node(i){
       if(nodes[i]===undefined){
         const p=[i%stride/scale,Math.floor(i/stride)/scale];
         nodes[i]=inside(p)?p:null;
       }
       return nodes[i];
     }
     function near(p,tip){
       const x=Math.round(p[0]*scale),y=Math.round(p[1]*scale);
       let id=-1,best=Infinity;
       for(let n=1;n<=4&&id<0;n++){
         for(let v=Math.max(0,y-n);v<=Math.min(H*scale,y+n);v++){
           for(let u=Math.max(0,x-n);u<=Math.min(W*scale,x+n);u++){
             const i=v*stride+u,q=node(i);
             if(q&&length(p,q)<best&&clear(p,q)){best=length(p,q);id=i}
           }
         }
       }
       // An exact shoreline tap beside a tree can be in a sliver too thin
       // for a grid point. Take a short visible step into the opening.
       if(id<0&&tip){
         for(let i=0;i<360;i++){
           const a=i*Math.PI/180,q=[p[0]+.42*Math.cos(a),p[1]+.42*Math.sin(a)];
           if(!inside(q)||!clear(p,q))continue;
           id=near(q);
           if(id>=0){tip.push(q);break}
         }
       }
       return id;
     }
     const dirs=[-1,1,-stride,stride,-stride-1,-stride+1,stride-1,stride+1];
     const cost=new Float64Array(size),parent=new Int32Array(size),closed=new Uint8Array(size);
     return (a,b)=>{
       const first=[],chain=[b];
       const start=near(a,first),end=near(b,chain);
       if(start<0||end<0)return;
       const target=node(end),heap=[[start,0]];
       cost.fill(Infinity);closed.fill(0);cost[start]=0;
       while(heap.length){
         const id=heap[0][0],last=heap.pop();
         if(heap.length){
           let i=0,j=1;
           while(j<heap.length){
             if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
             if(last[1]<=heap[j][1])break;
             heap[i]=heap[j];i=j;j=2*j+1;
           }
           heap[i]=last;
         }
         if(closed[id])continue;
         if(id===end){
           const path=[a];
           for(let i=end;;i=parent[i]){chain.push(node(i));if(i===start)break}
           chain.push(...first);
           // Remove grid steps by string pulling from each visible corner.
           for(let i=chain.length-1;i>0;i--){
             if(!clear(path.at(-1),chain[i-1]))path.push(chain[i].slice());
           }
           path.push(b);
           return path;
         }
         closed[id]=1;
         const here=node(id);
         for(const d of dirs){
           const k=id+d;
           if(k<0||k>=size||closed[k])continue;
           const q=node(k);
           if(!q||Math.abs(q[0]-here[0])>1)continue;
           const g=cost[id]+length(here,q);
           if(g>=cost[k]||!clear(here,q))continue;
           cost[k]=g;parent[k]=id;
           const f=g+length(q,target);
           let i=heap.length;
           while(i>0){
             const j=(i-1)>>1;
             if(heap[j][1]<=f)break;
             heap[i]=heap[j];i=j;
           }
           heap[i]=[k,f];
         }
       }
     };
   }
   let coarse,fine;
   function route(from,to){
     const a=snap(from),b=snap(to);
     if(clear(a,b))return [a,b];
     coarse??=grid(1);
     return coarse(a,b)||(fine??=grid(2))(a,b)||[a];
   }
   return {inside,snap,slide,route};
 }
 globalThis.IsleNav=Object.freeze({create});
})();
