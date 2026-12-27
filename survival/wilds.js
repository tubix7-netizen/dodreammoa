// Irregular stone in the catacombs and free-standing branches outdoors.
// All geometry is cosmetic. Visibility, save data, and collision stay in the
// grid simulation. No server requests, rendering loops or independent cameras.
(function(){
"use strict";
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 vector;
layout(location=2) in vec2 uv0;
layout(location=3) in vec3 extra;     // material, occlusion, wind response
layout(location=4) in vec4 frame;     // horizontal position and orientation
layout(location=5) in vec4 stretch;   // nonuniform scale and local heat
layout(location=6) in vec4 dye;       // colour and wind phase
uniform vec4 camera,lens;
uniform vec3 wind;
out vec3 pos,norm,tint;
out vec2 uv;
out float depth,sky,fire;
flat out int kind;
vec3 world(vec3 p){
  return vec3(frame.w*p.x+frame.z*p.y,-frame.z*p.x+frame.w*p.y,p.z);
}
void main(){
  vec3 p=world(point*stretch.xyz)+vec3(frame.xy,0.);
  if(extra.z>0.){
    float phase=wind.z+dye.w+p.x*.77-p.y*.62;
    p.xy+=wind.xy*extra.z*(sin(phase)+.59*sin(phase*2.18+p.z));
    p.z+=wind.y*extra.z*.34*sin(phase*2.21);
  }
  pos=p;norm=world(vector/stretch.xyz);kind=int(extra.x+.1);
  sky=extra.y;tint=dye.xyz;fire=stretch.w;uv=uv0;
  vec2 delta=p.xy-camera.xy;
  depth=dot(delta,camera.zw);
  float side=dot(delta,vec2(-camera.w,camera.z));
  gl_Position=vec4(side*lens.x,(p.z-lens.w)*lens.y+lens.z*depth,1.003*depth-.0901,depth);
}`;
const fragment=nightLight=>`#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 pos,norm,tint;
in vec2 uv;
in float depth,sky,fire;
flat in int kind;
uniform vec4 camera,lens,sun,lamp,hearth,haze;
uniform vec2 pixel;
uniform sampler2D strata,leaves,solidQ,wallQ;
uniform bool cave;
uniform float flicker;
out vec4 result;
${nightLight}
vec2 repeatUV(vec2 p){return .009+.482*(1.-abs(2.*fract(p*.5)-1.));}
vec3 detail(vec2 t,vec2 offset){return texture(strata,repeatUV(t)+offset).rgb;}
void main(){
  ivec2 wh=textureSize(solidQ,0);
  vec2 screen=vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y);
  ivec2 at=clamp(ivec2(screen*vec2(wh)),ivec2(0),wh-1);
  float q=texelFetch(solidQ,at,0).r;
  if(q*(depth-.003)>1.)discard;
  // Cave relief may curve away from the nominal grid at an outside bend.
  // Opaque doors, cupboards and steps still occlude the curved rock.
  float wall=texelFetch(wallQ,ivec2(at.x,0),0).r;
  if(kind==7){
    // Continue the floor behind the *old* square silhouette at a carved
    // corner. In the visible corridor retain footprints and passage paint.
    if(wall*(depth+.014)<1.)discard;
  }else if((!cave||kind>=3)&&wall*(depth-.012)>1.)discard;
  vec3 view=vec3(camera.xy,lens.w)-pos;
  float mist=clamp((length(view.xy)-1.8)*haze.a,0.,.96);
  vec3 v=normalize(view),n=normalize(norm),base;
  float gloss=.02;
  bool blade=kind==3||kind==4||kind==6;
  if(kind==6){
    base=tint*mix(vec3(.127,.132,.048),vec3(.48,.447,.238),uv.y);
  }else if(blade){
    vec4 leaf=texture(leaves,uv);
    // Erode leaves between the eye and the shoulder. The lamp position is
    // the survivor even when unlit. Cover ahead keeps its depth.
    float arm=max(.71,dot(traveller-camera.xy,camera.zw));
    if(leaf.a*smoothstep(arm-.34,arm+.17,depth)<.45)discard;
    base=leaf.rgb*tint*(kind==4?.75:.94);
    if(kind==4)base*=.84+.16*smoothstep(.52,.98,leaf.a);
  }else if(kind==5){
    if(acrossShoulder())discard;
    vec3 bark=detail(vec2(uv.x*.35,uv.y*.58),vec2(0.));
    base=bark*vec3(1.07,.82,.66)*tint;
  }else{
    vec3 shape=normalize(cross(dFdx(pos),dFdy(pos)));
    if(dot(shape,v)<0.)shape=-shape;
    if(dot(n,v)<0.)n=-n;
    n=normalize(n+.87*shape);
    vec2 st=uv;
    vec2 offset=kind==1||kind==7?vec2(.5,0.):vec2(0.);
    vec3 w=abs(n);w*=w;w/=max(.001,w.x+w.y+w.z);
    vec2 shift=vec2(.15*pos.z,.012*pos.y);
    vec3 coarse=w.x*detail(.38*pos.yz+shift,offset)
      +w.y*detail(.38*pos.xz+shift,offset)+w.z*detail(.41*pos.xy+shift,offset);
    vec3 fine=detail(2.18*st.yx+vec2(12.9,1.25),vec2(.5,0.));
    base=coarse*(.69+.92*fine.rgb)*tint;
    // Local wet fissures catch a moving light. The relief normal uses
    // screen derivatives of the same strata, staying aligned at seams.
    float h=dot(base,vec3(.29,.55,.16));
    vec3 dx=dFdx(pos),dy=dFdy(pos),rx=cross(dy,n),ry=cross(n,dx);
    float determinant=dot(dx,rx);
    vec3 grad=(rx*dFdx(h)+ry*dFdy(h))*sign(determinant);
    n=normalize(n-.023*grad/max(.00001,abs(determinant)));
    gloss=.1+.25*smoothstep(.26,.68,h);
  }
  vec3 d=lamp.xyz-pos;
  float range=dot(d,d);
  if(hearth.w>0.){
    vec3 h=hearth.xyz-pos;
    if(lamp.w<.01||dot(h,h)<range){d=h;range=dot(d,d);}
  }
  vec3 l=normalize(d);
  float hot=cave?flicker*(.14+1.85/(1.+.58*range)):fire*flicker*(.45+.74/(1.+.41*range))*(1.-sun.w*.68);
  float nl=dot(n,l);
  float diffuse=blade?.48+.52*abs(nl):.15+.85*max(0.,nl);
  float edge=pow(1.-abs(dot(v,n)),3.);
  float spec=pow(max(0.,dot(n,normalize(l+v))),15.);
  float daylight=max(0.,.18+.82*dot(n,sun.xyz));
  vec3 fill=mix(vec3(.19,.27,.44),vec3(.77,.82,.89),sun.w);
  if(cave)fill=vec3(.155,.184,.245)*(kind==2?.71:1.);
  vec3 key=vec3(1.22,.79,.47)*hot*diffuse;
  vec3 light=fill*(.77+.23*n.z)+key;
  light+=vec3(.59,.51,.38)*daylight*sun.w;
  float occlusion=clamp(sky,.19,1.12);
  vec3 rgb=(base*light+hot*gloss*spec*vec3(1.,.74,.42))*occlusion;
  if(!cave)rgb+=edge*vec3(.035,.054,.085)*occlusion;
  result=vec4(attenuate(mix(rgb,haze.rgb,mist),nearLight()),1.);
}`;
const tau=Math.PI*2;
function mix(x,y,t){return x+(y-x)*t}
function noise(x,y,z=0){
  let k=Math.imul(x|0,34771)^Math.imul(y|0,39733)^Math.imul(z|0,92821);
  k=Math.imul(k^k>>>13,0x5bd1e995);
  return ((k^k>>>15)>>>0)/4294967296
}
function stream(seed){
  let i=0;
  return ()=>noise(seed,++i,376)
}
function surface(){
  const data=[],index=[];
  function put(x,y,z,n,u,v,kind,ao,bend=0){
    const i=data.length/11;
    data.push(x,y,z,...n,u,v,kind,ao,bend);return i
  }
  function quad(a,b,c,d){
    index.push(a,b,c,c,d,a)
  }
  function grid(w,h,add){
    const base=data.length/11;
    for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
      const i=add(x/w,y/h,x,y);
      if(x&&y)quad(i-w-2,i-w-1,i,i-1)
    }
    return base
  }
  function lump(x,y,z,w,d,h,seed,quality=6,kind=2){
    const offset=noise(seed,29)*tau;
    const rows=Math.round(quality*.54);
    grid(quality,rows,(a,b,i,j)=>{
      const theta=a*tau+offset,s=Math.sin(theta),c=Math.cos(theta);
      const v=(b-.5)*Math.PI,r=Math.cos(v),up=Math.sin(v);
      const v0=i===quality?0:i;
      const f=.84+.31*noise(seed+v0,j),tilt=r*(1.-.16*up)*f;
      const X=x+w*(c*tilt+.18*up),Y=y+d*(s*tilt+.12*up);
      const Z=z+h*up*(j===rows||!j?1.:f);
      return put(X,Y,Z,[.01+c*r,.01+s*r,up],(X+Y)*.72,(Y-.65*X-Z)*.71,kind,.46+.51*b)
    })
  }
  return {data,index,put,grid,quad,lump}
}
// Share the exact corner location of adjoining rock faces. The lowest and
// highest rings reach out to meet the floor and vault. Keep head-height
// clearance even in passages just one tile wide.
function chamber(map,cx,cy){
  const m=surface(),R=12;
  const solid=(x,y)=>x<0||x>=map.w||y<0||y>=map.h||map.grid[x+y*map.w]===map.wall;
  function joint(x,y){
    let sx=0,sy=0,count=0;
    for(let j=-1;j<=0;j++)for(let i=-1;i<=0;i++){
      if(!solid(x+i,y+j))continue;
      sx-=i*2+1;sy-=j*2+1;count++
    }
    return [sx/Math.max(1,Math.abs(sx)),sy/Math.max(1,Math.abs(sy)),count]
  }
  const sections=[[-.15,.25],[.018,.235],[.084,.19],[.205,.131],[.36,.09],[.55,.08],
    [.77,.048],[.98,.044],[1.175,.045],[1.39,.038],[1.54,.053],[1.71,.061],[1.88,.085],
    [2.04,.153],[2.187,.246],[2.29,.353],[2.4,.426],[2.56,.444],[2.84,.42]];
  function face(x,y,ux,uy,nx,ny){
    const start=joint(x,y),end=joint(x+ux,y+uy);
    const bend=(p,r)=>p[2]===1?-.095+.06*r:p[2]===3?r*1.08+.04:r;
    const count=8;
    m.grid(count,sections.length-1,(u,v,i,j)=>{
      const a=x+u*ux,b=y+u*uy;
      const params=sections[j],s=params[1];
      const r=noise(a*count,b*count,j),rough=.066*(r-.5);
      const bulge=.037*Math.sin(6.6*a+5.8*b+params[0]*4.7)+.017*Math.sin(14*b-11*a-params[0]*9.25);
      const shell=Math.max(.002,s+bulge+rough);
      const l=Math.pow(1-u,4),h=Math.pow(u,4),t=1-l-h;
      const tx=nx*t+start[0]*l+end[0]*h,ty=ny*t+start[1]*l+end[1]*h;
      const X=a+nx*t*shell+start[0]*bend(start,shell)*l+end[0]*bend(end,shell)*h;
      const Y=b+ny*t*shell+start[1]*bend(start,shell)*l+end[1]*bend(end,shell)*h;
      const z=params[0]+.034*Math.sin(a*5.2-b*4.1)+.033*(noise(a*count,b*count+741,j)-.5);
      const facing=z>1.72?-(z-1.72)*1.4:z<.45?.79-z:0;
      const ao=(.98-.35*Math.max(0,1-z*3)-.41*Math.max(0,z-1.66))*(.91+.13*r);
      return m.put(X,Y,z,[tx,ty,facing],.35*(X+Y)+.023*Math.sin(7*z),
        -.345*z+.029*Math.sin(X*2.4+Y*1.1)+.019*Math.cos(5*X+4*Y),0,ao)
    });
    const rand=stream(x*1951+y*6337+nx+ny*53);
    for(let i=0;i<8;i++){
      const u=rand(),d=.14+.215*rand(),r=.035+.158*rand()**2;
      m.lump(x+ux*u+nx*d,y+uy*u+ny*d,.028,r,r*(.55+.52*rand()),r*(.5+.54*rand()),2711*x+933*y+i,5)
    }
    if(rand()>.53){
      const u=.19+.62*rand(),d=.18+.08*rand();
      m.lump(x+ux*u+nx*d,y+uy*u+ny*d,2.35,.25,.25,.26+.19*rand(),x*8742+y*14,8)
    }
  }
  for(let y=cy-R;y<=cy+R;y++)for(let x=cx-R;x<=cx+R;x++){
    if(solid(x,y))continue;
    if(solid(x-1,y))face(x,y,0,1,1,0);
    if(solid(x+1,y))face(x+1,y,0,1,-1,0);
    if(solid(x,y-1))face(x,y,1,0,0,1);
    if(solid(x,y+1))face(x,y+1,1,0,0,-1);
    m.grid(4,4,(u,v)=>{
      const a=x+u,b=y+v;
      const hump=.053*Math.cos(2*a+4.2*b)+.10*noise(a*4,b*4);
      return m.put(a,b,2.42+hump,[0,0,-1],a*.37,b*.37,0,.69+.11*Math.sin(3.*b+1.1*a))
    });
    // Don't cover passage inscriptions or the entrance in the floor.
    if(map.floor[x+map.w*y]!==map.road&&map.grid[x+map.w*y]===0){
      for(let i=0;i<3;i++){
        const u=noise(x,y,67*i+2),v=noise(x,y,13*i+7),r=.009+.052*noise(x,y,i);
        m.lump(x+u,y+v,0,r,r*.7,r*.52,x*421+y+i,4,1)
      }
    }
  }
  m.grid(1,1,(x,y)=>m.put(cx+(2*x-1)*R,cy+(2*y-1)*R,-.002,[0,0,1],x*6,y*6,7,.83));
  return m
}
// Small crossed branch fans have fixed 3-D orientations, including their
// undersides. The camera can walk past them. Only the tips respond to wind.
function woodland(type,near){
  const m=surface(),rand=stream(type.length*511+type.charCodeAt(0)*7+(near?1:0));
  function fan(x,y,z,w,h,angle,lean,which,shade,wind){
    const a=Math.cos(angle),b=Math.sin(angle),u=(which&1)*.5,v=(which>>1)*.5;
    const flip=rand()<.5;
    const n=[x*1.9,y*1.9,.36+rand()*.46];
    m.grid(near?2:1,near?2:1,(i,j)=>{
      const span=(i-.5)*w;
      const lift=h*(j-.5),t=lean*lift-(i-.5)*(i-.5)*w*.36;
      return m.put(x+a*span-b*t,y+b*span+a*t,z+lift-.09*Math.abs(span),n,
        u+.004+(flip?1-i:i)*.492,v+.008+(1-j)*.483,which<2?3:4,
        shade*(.78+.25*j),wind*j*j)
    })
  }
  function branch(x,y,z,x1,y1,z1,r0,r1){
    const sides=near?8:5;
    m.grid(sides,2,(u,v)=>{
      const r=mix(r0,r1,v),c=Math.cos(u*tau),s=Math.sin(u*tau);
      return m.put(mix(x,x1,v)+r*c,mix(y,y1,v)+r*s,mix(z,z1,v),[c,s,.16],
        u,v+z,5,.55+.44*v)
    })
  }
  if(type==="stone"){
    for(let i=0;i<(near?8:3);i++){
      const r=i===0?.384:.071+rand()*.22,a=rand()*tau,d=i===0?0:rand()*.48;
      m.lump(d*Math.cos(a),d*Math.sin(a),r*.28,r,r*(.74+.27*rand()),r*(.75+.42*rand()),4537*i+27,near?12:6)
    }
  }else if(type==="herb"){
    // The open field has separately bending yellow and green blades. Uneven
    // tussocks leave bare soil between them instead of planting a lattice.
    const count=near?9:5;
    for(let i=0;i<count;i++){
      const x=rand()-.5,y=rand()-.5,size=.096+rand()*.17;
      for(let j=0;j<(near?12:7);j++){
        const a=rand()*tau,dx=Math.cos(a),dy=Math.sin(a),r=.105*rand();
        const h=size*(.47+.57*rand()),bend=h*(.19+rand()*.66);
        const width=.006+rand()*.009,color=.64+.46*rand();
        m.grid(1,near?2:1,(u,v)=>{
          const span=width*(u-.5)*(1.-v*v),d=r+bend*v*v;
          return m.put(x+dx*d+dy*span,y+dy*d-dx*span,h*v-.009,[dx,dy,.66],
            u,v,6,color,.86*v)
        })
      }
    }
  }else if(type==="scrub"){
    const count=near?9:4;
    for(let i=0;i<count;i++){
      const t=i*2.4,r=.27*Math.sqrt(rand()),h=.5*(.69+.55*rand());
      fan(Math.sin(t)*r,Math.cos(t)*r,h*.5-.019,.59*(.82+.57*rand()),h,
        t,rand()*.74-.37,3,.83+.28*rand(),.62)
    }
  }else if(type==="palm"){
    branch(0,0,-.052,.105,0,2.38,.145,.105);
    for(let i=0;i<(near?18:12);i++){
      const a=i*2.394,u=i/18,dx=Math.cos(a),dy=Math.sin(a),length=1.39-.62*u;
      const height=.88+u*1.12,curve=1.48-.76*u;
      m.grid(4,near?10:6,(s,t)=>{
        const d=t*length,w=(s-.5)*Math.sin(t*2.89)*.58;
        return m.put(.105+dx*d+dy*w,dy*d-dx*w,2.33+t*(height-curve*t)-.43*Math.abs(w),
          [dx,dy,.66-t],.012+.473*s,.493-.475*t,3,.78+.2*t,t*.9)
      })
    }
  }else{
    const spire=type==="spire",pine=type==="pine",hedge=type==="hedge";
    const trunk=type==="trunk",olive=type==="olive";
    if(trunk||spire||pine){
      const shaft=trunk?1.9:spire?2.91:2.69;
      branch(0,0,-.08,.04,.02,shaft,.158,trunk?.103:.05);
      if(trunk||pine)for(let i=0;i<6;i++){
        const a=i*2.4;
        branch(.033,.023,shaft*.73,.591*Math.cos(a),.591*Math.sin(a),shaft+.47+.06*i,.088,.031)
      }
      if(trunk)return m
    }
    const count=spire?18:pine?23:hedge?14:near?29:13;
    for(let i=0;i<count;i++){
      const t=i/count,angle=i*2.39996,r=rand();
      let radius=(.81+.209*r)*Math.sqrt(1-t),z=2.09+t*.97+.45*r;
      let w=1.18+.24*rand(),h=.97+.28*rand(),leaf=olive?0:1;
      if(hedge){radius=.41*Math.sqrt(1-t);z=.28+t*1.95;r>.68&&(leaf=0)}
      if(pine){z=1.63+1.95*t;radius=.78*(1.-t);w=1.51*(1.-t)+.53;h=.77;leaf=0}
      if(spire){z=.64+2.73*t;radius=.27*(1.-t);w=.92*(1.-t)+.47;h=1.16}
      if(!near){h*=1.22;w*=1.14}
      const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
      const shade=.68+.31*t+.14*r;
      const sheets=near?2:1;
      for(let j=0;j<sheets;j++)fan(x,y,z,w,h,angle+j*1.51+.55*r-.21,.85*rand()-.42,
        leaf,shade,.64+.24*rand())
    }
  }
  return m
}
function create(gl,nightLight){
  const program=gl.createProgram(),u={},palette=new Map(),batches=new Map();
  let sheets,bark,shell=null,last={},available=false,buffer=gl.createBuffer(),total=0,draws=0;
  function compile(type,text,target=program){
    const s=gl.createShader(type);
    gl.shaderSource(s,text);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(target,s);gl.deleteShader(s)
  }
  compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,fragment(nightLight));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(program,i).name;
    u[name]=gl.getUniformLocation(program,name)
  }
  ["strata","leaves","solidQ","wallQ","nightDust"].forEach((k,i)=>gl.uniform1i(u[k],i));
  // Streaks use the depth buffer after the walls and skinned actors. A
  // hanging drop in front of a rock must survive the rock's colour pass.
  const water=gl.createProgram();
  compile(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
uniform vec4 shape;
uniform float distanceZ;
out vec2 uv;
void main(){
  vec2 t=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1));
  uv=t;
  gl_Position=vec4(shape.xy+shape.zw*t,1.003-.0901/distanceZ,1.);
}`,water);
  compile(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
uniform float brightness;
in vec2 uv;
out vec4 result;
void main(){
  float tip=1.-smoothstep(.01,.34,uv.y);
  float width=mix(.38,.96,tip);
  float alpha=brightness*(1.-smoothstep(0.,width,abs(uv.x)))*(1.-uv.y);
  vec3 c=mix(vec3(.48,.62,.77),vec3(1.,.87,.63),tip);
  result=vec4(c*alpha,alpha);
}`,water);
  gl.linkProgram(water);
  if(!gl.getProgramParameter(water,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(water));
  const shape=gl.getUniformLocation(water,"shape"),z=gl.getUniformLocation(water,"distanceZ");
  const brightness=gl.getUniformLocation(water,"brightness");
  function drips(opt){
    const a=opt.drops,w=opt.width,h=opt.height;
    gl.useProgram(water);gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.depthMask(false);
    for(let i=0;i<a.length;i+=6){
      gl.uniform4f(shape,2*a[i]/w-1,1-2*a[i+1]/h,2.8*a[i+2]/w,2*a[i+3]/h);
      gl.uniform1f(z,a[i+4]);gl.uniform1f(brightness,a[i+5]);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    }
    gl.depthMask(true);gl.disable(gl.BLEND)
  }
  function attribute(i,length,offset,stride){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,length,gl.FLOAT,false,stride,offset)
  }
  function pack(m){
    const vao=gl.createVertexArray(),vertex=gl.createBuffer(),elements=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);
    attribute(0,3,0,44);attribute(1,3,12,44);attribute(2,2,24,44);attribute(3,3,32,44);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.index),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(let i=0;i<3;i++){
      attribute(i+4,4,i*16,48);gl.vertexAttribDivisor(i+4,1)
    }
    gl.bindVertexArray(null);
    return {vao,count:m.index.length,vertex,elements}
  }
  function dispose(mesh){
    if(!mesh)return;
    gl.deleteBuffer(mesh.vertex);gl.deleteBuffer(mesh.elements);gl.deleteVertexArray(mesh.vao)
  }
  function textures(rock,plants){
    if(rock)bark=rock;
    if(plants)sheets=plants;
    available=!!(bark&&sheets)
  }
  function begin(){
    total=0;draws=0;
    batches.forEach(rows=>{rows.length=0})
  }
  function add(name,near,p,w,d,h,lit,col){
    const key=name+":"+Number(near);
    if(!batches.has(key)){
      batches.set(key,[]);
      palette.set(key,pack(woodland(name,near)))
    }
    batches.get(key).push(p.x,p.y,p.fx,p.fy,w,d,h,lit,col[0],col[1],col[2],p.fx*14+p.fy*7)
  }
  function draw(m,rows){
    if(!m.count||!rows.length)return;
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,rows instanceof Float32Array?rows:new Float32Array(rows),gl.STREAM_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0,rows.length/12);
    total+=rows.length/12;draws++
  }
  const one=new Float32Array([0,0,0,1,1,1,1,0,1,1,1,0]);
  function paint(width,height,opt){
    const a=opt.air;
    if(!available)return;
    gl.useProgram(program);
    gl.uniform2f(u.pixel,1/width,1/height);
    gl.uniform4fv(u.camera,opt.camera);gl.uniform4fv(u.lens,opt.lens);
    gl.uniform2fv(u.traveller,opt.owner);
    gl.uniform4fv(u.lamp,opt.lamp);gl.uniform4fv(u.hearth,opt.hearth||[0,0,0,0]);
    gl.uniform4f(u.haze,a.r/255,a.g/255,a.b/255,a.mist);
    const len=Math.hypot(a.sunX,a.sunY,a.elevation)||1;
    gl.uniform4f(u.sun,a.sunX/len,a.sunY/len,a.elevation/len,a.cave?0:a.day);
    gl.uniform1i(u.cave,a.cave);gl.uniform1f(u.flicker,a.flicker);gl.uniform1f(u.gloom,a.gloom);
    gl.uniform2f(u.nightPool,a.reach,a.nightPower);
    gl.uniform3fv(u.scatter,a.scatter||[0,0,0]);
    const breeze=a.still?0:.034+.032*(a.cloud||0);
    gl.uniform3f(u.wind,breeze,breeze*.62,opt.time*1.47);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bark);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sheets);
    if(a.cave&&opt.cavern){
      const map=opt.cavern,x=Math.round(opt.camera[0]/6)*6,y=Math.round(opt.camera[1]/6)*6;
      if(last.grid!==map.grid||last.x!==x||last.y!==y||last.revision!==map.revision){
        dispose(shell);shell=pack(chamber(map,x,y));
        last={grid:map.grid,x,y,revision:map.revision}
      }
      draw(shell,one)
    }else if(shell){
      dispose(shell);last={};shell=null
    }
    batches.forEach((rows,key)=>draw(palette.get(key),rows));
    gl.bindVertexArray(null)
  }
  return {textures,begin,add,paint,drips,ready:()=>available,info:()=>({total,draws,ready:available})}
}
window.SVWilds=create
})();
