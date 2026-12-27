// A shared near-field pass for the traveller's hands and carried items.
// It consumes the game's animated points, including fingers and string joints.
(function(){
"use strict";
const header=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec4 lens,camera;
uniform float clock;
uniform bool held;
`;
const project=`
vec3 eye(vec3 v){
  if(held)return vec3(v.xy,v.z-lens.w);
  vec2 delta=v.xy-camera.xy;
  return vec3(dot(delta,vec2(-camera.w,camera.z)),dot(delta,camera.zw),v.z-lens.w);
}
vec4 clipSpace(vec3 d){
  return vec4(d.x*lens.x,d.z*lens.y+lens.z*d.y,1.003*d.y-.0901,d.y);
}`;
const walls=`
uniform vec2 pixel;
uniform sampler2D solidQ,wallQ;
bool hidden(float d){
  if(held)return false;
  ivec2 wh=textureSize(solidQ,0);
  ivec2 p=clamp(ivec2(vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y)*vec2(wh)),ivec2(0),wh-1);
  return (d-.006)*max(texelFetch(solidQ,p,0).r,texelFetch(wallQ,ivec2(p.x,0),0).r)>1.;
}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float grain(vec2 p){
  vec2 k=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),mix(hash(k+vec2(0,1)),hash(k+vec2(1)),f.x),f.y);
}`;
const skinV=header+project+`
layout(location=0) in vec3 offset;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 bindPoint;
layout(location=3) in vec4 color;
out vec3 base,n,pos,local;
uniform mat4 hand;
out float depth;
flat out int kind;
void main(){
  pos=(hand*vec4(offset,1.)).xyz;
  vec3 p=eye(pos);
  gl_Position=clipSpace(p);depth=p.y;
  local=bindPoint;base=color.rgb;
  n=mat3(hand)*normal;kind=int(color.a+.5);
}`;
const skinF=header+walls+`
uniform vec4 fire;
uniform vec3 sky;
uniform float opacity,gloom;
in vec3 base,n,pos,local;
in float depth;
flat in int kind;
out vec4 result;
void main(){
  if(hidden(depth))discard;
  vec3 view=normalize(vec3(held?vec2(0.):camera.xy,lens.w)-pos);
  vec3 N=normalize(n);
  if(dot(N,view)<0.)N=-N;
  vec3 light=fire.xyz-pos;
  float d=dot(light,light);
  vec3 L=normalize(light);
  float nl=dot(N,L),nv=max(0.,dot(N,view));
  vec3 c=base;
  float spec=.058,gloss=27.,warm=fire.w/(1.+5.3*d);
  vec2 uv=vec2(local.x+local.z*.51,local.y+local.z*.85);
  float speck=grain(uv*980.);
  if(kind==10){
    // Broad subsurface warmth at the silhouette. A faint crease follows
    // the hand, not a screen-aligned noise field.
    float dermis=grain(uv*68.+grain(uv*43.));
    float crease=abs(sin((uv.x*.56+uv.y)*141.+1.24*dermis));
    c*=.89+.086*dermis+.063*speck+.053*smoothstep(.02,.24,crease);
    c+=vec3(.087,.018,.005)*warm*(1.-nv);
    spec=.041;
    gloss=11.;
  }else if(kind==1||kind==2){
    float bark=grain(vec2(local.x+local.y*.68,.06*local.z)*493.+grain(uv*26.)*1.7);
    c*=.67+.41*bark+.13*speck;
  }else if(kind==3||kind==14){
    float w=sin(local.z*817.+local.y*176.)*cos(local.x*627.-local.z*9.);
    c*=.85+.07*w+.14*speck;
    spec=.029;
    if(kind==14){
      float wrap=local.z*40.+(local.x+local.y*.44)*4.+.06*grain(uv*58.);
      float seam=fract(wrap);
      float ash=grain(uv*144.+.61*grain(uv*61.));
      c*=.59+.55*smoothstep(0.,.17,seam)-.27*smoothstep(.59,1.,seam);
      c*=.64+.5*ash+.23*speck;
      float charred=smoothstep(.265,.337,local.z+.025*grain(uv*82.));
      c=mix(c,vec3(.101,.053,.04),charred*.94);
      float glow=smoothstep(.245,.343,local.z+.027*ash-.01*speck);
      float ember=glow*smoothstep(.26,.78,ash+.14*speck+.17*cos(18.*seam));
      c+=vec3(.93,.22,.025)*fire.w*glow*(.43+.67*speck);
      c+=vec3(1.8,.52,.04)*fire.w*ember;
    }
  }else if(kind==6){
    gloss=42.;spec=.52;
    c*=.94+.08*speck;
  }
  float edge=pow(1.-nv,3.);
  float hot=warm*(.18+.89*max(0.,nl));
  vec3 ambient=sky*(.78+.22*N.z)+vec3(.058,.074,.107)*edge;
  vec3 tint=vec3(1.22,.719,.362);
  vec3 rgb=c*(ambient+tint*hot+warm*vec3(.13,.04,.008));
  rgb+=spec*(tint*warm*pow(max(0.,dot(N,normalize(L+view))),gloss)+sky*edge);
  if(kind==5)rgb=vec3(1.,.77,.23);
  float nearFire=smoothstep(.0,.86,warm);
  // Warm reflected light stays local to the shaft and skin. Preserve
  // absolute darkness with the flame out, even at the edge of a cuff.
  float level=1.-gloom*(.58-.25*nearFire);
  if(kind==14)level+=.27*nearFire*gloom;
  if(kind==10)rgb+=vec3(.086,.029,.012)*nearFire*(.28+.72*max(0.,N.z));
  result=vec4(min(rgb*level,vec3(1.))*opacity,opacity);
}`;
const flameV=header+project+`
uniform vec4 emitter;
out vec2 uv;
out float depth;
void main(){
  vec2 tile=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
  uv=tile*vec2(3.3,2.28)-vec2(1.65,.84);
  vec3 d=eye(emitter.xyz);
  d.z+=uv.y*emitter.w;
  d.x+=uv.x*emitter.w;
  depth=d.y;
  gl_Position=clipSpace(d);
}`;
const flameF=header+walls+`
uniform float opacity,gloom;
in vec2 uv;
in float depth;
out vec4 result;
void main(){
  if(hidden(depth))discard;
  float y=uv.y,t=clock;
  float h=clamp(y,0.,1.);
  float wave=.11*sin(t*6.+y*5.8)+.059*sin(y*12.-t*8.);
  float x=uv.x-h*(wave+.097*sin(t*2.93));
  vec2 p=vec2(x*3.75,y*2.41-3.44*t);
  float a=grain(p),b=grain(p*2.17+.97*t),c=grain(p*4.17-1.26*t);
  float noise=a*.54+b*.32+c*.14;
  float taper=.294*(1.-smoothstep(.07,1.07,y))*(.72+.4*noise);
  float w=abs(x+(noise-.5)*(.068+.29*h));
  float burn=1.-smoothstep(.90,1.23,y+.44*(.58-noise));
  float shape=(taper-w)*7.2+2.33*(noise-.54)-.77*h;
  float base=smoothstep(-.088,.063,y+.04*noise);
  float alpha=smoothstep(-.54,.37,shape)*base*burn;
  vec3 fire=mix(vec3(1.,.142,.011),vec3(1.,.64,.069),smoothstep(-.26,.85,shape));
  fire=mix(fire,vec3(1.,.977,.731),smoothstep(.56,1.28,shape+.41*(1.-h)));
  float halo=exp(-3.7*dot(uv-vec2(0.,.27),uv-vec2(0.,.27)));
  float flicker=.84+.073*sin(t*11.3)+.10*noise;
  float core=smoothstep(.15,.96,shape+.67*(1.-h));
  fire=mix(fire,vec3(1.,.89,.57),core*.79);
  fire*=mix(vec3(1.),vec3(1.,.91,.75),gloom);
  vec3 rgb=fire*alpha+vec3(.55,.227,.043)*halo*flicker*(1.-alpha)*(1.-.29*gloom);
  result=vec4(rgb,alpha+.025*halo)*opacity;
}`;
// An unbroken surface around the shaft. Blend only at the palm and knuckles
// so the thumb and the four curved fingers retain separate silhouettes.
// Surface nets are built once, then reused for the two independently posed hands.
function grasp(){
  const span=54,h=.0029,left=-.068,back=-.103,bottom=-.077;
  const layer=span*span,size=layer*span;
  const field=new Float32Array(size).fill(.2),cell=new Uint16Array(size);
  function muscle(a,b,ra,rb,blend=.003){
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],inv=1/Math.max(1.e-9,u*u+v*v+w*w);
    const r=Math.max(ra,rb)+blend+.008,base=[left,back,bottom];
    const lo=a.map((x,k)=>Math.max(0,Math.floor((Math.min(x,b[k])-base[k]-r)/h)));
    const hi=a.map((x,k)=>Math.min(span,Math.ceil((Math.max(x,b[k])-base[k]+r)/h)));
    for(let k=lo[2];k<hi[2];k++)for(let j=lo[1];j<hi[1];j++)for(let i=lo[0];i<hi[0];i++){
      const p=k*layer+j*span+i;
      const x=i*h+left-a[0],y=j*h+back-a[1],z=k*h+bottom-a[2];
      const t=Math.max(0,Math.min(1,(x*u+y*v+z*w)*inv));
      const d=Math.sqrt((x-t*u)**2+(y-t*v)**2+(z-t*w)**2)-ra-(rb-ra)*t;
      const l=Math.max(0,blend-Math.abs(field[p]-d));
      field[p]=Math.min(d,field[p])-.25*l*l/blend
    }
  }
  muscle([.025,-.084,-.012],[.035,-.027,0],.030,.035,.018);
  muscle([.033,-.027,-.028],[.035,-.016,.027],.023,.026,.014);
  muscle([.013,-.054,.003],[.007,-.04,.019],.027,.025,.012);
  for(let i=0;i<4;i++){
    const r=.012-i*.0007,z=.035-i*.023;
    const a=[.047,-.031,z*.92],b=[.043,.014-i*.002,z],c=[.016,.035-i*.0014,z-.001],
      d=[-.017,.030-i*.0012,z-.003],e=[-.029,.006+i*.001,z-.005];
    muscle(a,b,1.17*r,1.09*r,.006);
    muscle(b,c,1.083*r,1.014*r);
    muscle(c,d,1.012*r,.96*r);
    muscle(d,e,.955*r,.875*r)
  }
  muscle([.008,-.058,.012],[-.024,-.04,.03],.024,.019,.014);
  muscle([-.024,-.04,.03],[-.04,-.014,.038],.019,.0147,.007);
  muscle([-.04,-.014,.038],[-.043,.012,.024],.0147,.011,.005);
  const D=[1,span,layer],corners=[0,1,span,span+1,layer,layer+1,layer+span,layer+span+1];
  const verts=[],idx=[];
  for(let k=0;k<span-1;k++)for(let j=0;j<span-1;j++)for(let i=0;i<span-1;i++){
    const p=k*layer+j*span+i,negative=field[p]<0;
    let mask=0;
    for(let c=0;c<8;c++)if(field[p+corners[c]]<0)mask|=1<<c;
    if(!mask||mask===255)continue;
    let count=0,x=0,y=0,z=0,nx=0,ny=0,nz=0;
    for(let c=0;c<8;c++){
      const q=p+corners[c],val=field[q];
      nx+=(c&1)?val:-val;ny+=(c&2)?val:-val;nz+=(c&4)?val:-val;
      for(let a=0;a<3;a++){
        if(c&(1<<a))continue;
        const b=field[q+D[a]];
        if((b<0)===(val<0))continue;
        const t=val/(val-b);
        x+=(c&1)+(a===0?t:0);
        y+=((c>>1)&1)+(a===1?t:0);
        z+=(c>>2)+(a===2?t:0);
        count++
      }
    }
    const X=left+h*(i+x/count),Y=back+h*(j+y/count),Z=bottom+h*(k+z/count);
    const s=1/(Math.hypot(nx,ny,nz)||1),nail=X<-.052&&Math.abs(Y-.007)<.009&&Math.abs(Z-.028)<.008;
    const ao=.68+.32*Math.max(0,Math.min(1,(Math.hypot(X,Y)-.019)/.026));
    cell[p]=verts.length/13;
    verts.push(X,Y,Z,nx*s,ny*s,nz*s,X,Y,Z,
      ao*(nail?.887:.791),ao*(nail?.65:.535),ao*(nail?.533:.404),10);
    for(let a=0;a<3;a++){
      if((field[p+D[a]]<0)===negative)continue;
      const du=D[(a+1)%3],dv=D[(a+2)%3];
      if(i<1||j<1||k<1)continue;
      idx.push(cell[p],cell[p-du],cell[p-du-dv],cell[p],cell[p-du-dv],cell[p-dv])
    }
  }
  return {data:new Float32Array(verts),elements:new Uint16Array(idx)}
}
function create(gl){
  function link(v,f){
    const p=gl.createProgram(),u={};
    for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(kind);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s)
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    for(let j=0;j<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);j++){
      const name=gl.getActiveUniform(p,j).name;u[name]=gl.getUniformLocation(p,name)
    }
    gl.uniform1i(u.solidQ,2);gl.uniform1i(u.wallQ,3);
    return {p,u}
  }
  const object=link(skinV,skinF),flame=link(flameV,flameF);
  let data=new Float32Array(13*13312),end=0,source=null,alpha=1;
  const vao=gl.createVertexArray(),buf=gl.createBuffer(),cache=new WeakMap();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===3?4:3,gl.FLOAT,false,52,i*12)
  }
  gl.bindVertexArray(null);
  const palms=[],fist=grasp(),hand=gl.createVertexArray(),unit=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  gl.bindVertexArray(hand);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,fist.data,gl.STATIC_DRAW);
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===3?4:3,gl.FLOAT,false,52,i*12)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,fist.elements,gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  function begin(){source=null;end=0;alpha=1;palms.length=0}
  function collect(mesh,id,pose,lit,wick,opacity,dye,transform){
    if(id==="fist"&&transform&&!pose){palms.push(transform);return}
    if(opacity!=null)alpha=opacity;
    if(lit&&wick){
      let x=wick[0],y=wick[1];
      if(pose){x=pose.x+pose.fy*wick[0]+pose.fx*wick[1];y=pose.y-pose.fx*wick[0]+pose.fy*wick[1]}
      source=[x,y,wick[2],id==="torch"?.205:.076]
    }
    let set=cache.get(mesh);
    if(!set){
      const map=new Map();
      for(const p of mesh.v)map.set(p,[]);
      for(const f of mesh.faces)for(const p of f.p)map.get(p).push(f);
      set=[];
      for(const f of mesh.faces){
        const vert=f.p.map(p=>{
          const ring=map.get(p).filter(g=>g===f||f.tex===g.tex&&f.ax*g.ax+f.ay*g.ay+f.az*g.az>.22);
          return [p,ring]
        });
        for(let j=2;j<vert.length;j++)set.push([f,vert[0],vert[j-1],vert[j]])
      }
      cache.set(mesh,set)
    }
    const needed=end+set.length*39;
    if(needed>data.length){
      const larger=new Float32Array(needed*2);larger.set(data);data=larger
    }
    for(const t of set){
      const f=t[0];
      if(f.p[0].inactive||lit&&f.tex===5)continue;
      let r=(f.col&255)/255,g=(f.col>>8&255)/255,b=(f.col>>16&255)/255;
      if(dye&&f.tex===3){
        const shade=r*.37+g*.53+b*.1;
        r=dye[0]*(.59+.51*shade);g=dye[1]*(.59+.51*shade);b=dye[2]*(.59+.51*shade)
      }
      for(let j=1;j<=3;j++){
        const p=t[j][0],others=t[j][1];
        let nx=0,ny=0,nz=0;
        for(let i=0;i<others.length;i++){
          const n=others[i];nx+=n.nx;ny+=n.ny;nz+=n.nz
        }
        const length=Math.hypot(nx,ny,nz)||1;
        if(pose){
          data[end++]=pose.x+pose.fy*p.x+pose.fx*p.y;
          data[end++]=pose.y-pose.fx*p.x+pose.fy*p.y;
          data[end++]=p.z;
          data[end++]=(pose.fy*nx+pose.fx*ny)/length;
          data[end++]=(-pose.fx*nx+pose.fy*ny)/length
        }else{
          data[end++]=p.x;data[end++]=p.y;data[end++]=p.z;
          data[end++]=nx/length;data[end++]=ny/length
        }
        data[end++]=nz/length;
        data[end++]=p.bx;data[end++]=p.by;data[end++]=p.bz;
        data[end++]=r;data[end++]=g;data[end++]=b;
        data[end++]=id==="torch"&&f.tex===3&&p.bz>.19?14:f.tex
      }
    }
  }
  function paint(width,height,opt){
    if(!end)return;
    const a=opt.air;
    function uniforms(pass){
      const u=pass.u;
      gl.useProgram(pass.p);
      gl.uniform2f(u.pixel,1/width,1/height);gl.uniform1f(u.opacity,alpha);gl.uniform1f(u.gloom,a.gloom);
      gl.uniform1i(u.held,!!opt.held);
      gl.uniform4fv(u.camera,opt.camera);gl.uniform4fv(u.lens,opt.lens);
      if(u.clock)gl.uniform1f(u.clock,opt.time);
      return u
    }
    const u=uniforms(object);
    const day=a.cave?0:a.day;
    gl.uniform3f(u.sky,.19+day*.76,.23+day*.65,.315+day*.52);
    if(source)gl.uniform4f(u.fire,source[0],source[1],source[2]+.057,a.flicker);
    else gl.uniform4f(u.fire,.23,.31,1.34,0);
    function geometry(){
      if(palms.length){
        gl.bindVertexArray(hand);
        for(const m of palms){
          gl.uniformMatrix4fv(u.hand,false,[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,m[3],m[7],m[11],1]);
          gl.drawElements(gl.TRIANGLES,fist.elements.length,gl.UNSIGNED_SHORT,0)
        }
      }
      gl.uniformMatrix4fv(u.hand,false,unit);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES,0,end/13)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,end),gl.STREAM_DRAW);
    if(alpha<.999){
      gl.colorMask(false,false,false,false);
      geometry();
      gl.colorMask(true,true,true,true);gl.depthFunc(gl.EQUAL);gl.enable(gl.BLEND)
    }
    geometry();
    gl.bindVertexArray(null);gl.depthFunc(gl.LESS);
    if(source){
      const v=uniforms(flame);
      gl.uniform4f(v.emitter,source[0],source[1],source[2],source[3]*(1-.21*a.gloom));
      gl.enable(gl.BLEND);gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.depthMask(true)
    }
    gl.disable(gl.BLEND);
    end=0
  }
  return {begin,collect,paint,clasp:m=>palms.push(m),pending:()=>!!end}
}
window.SVGrip=create
})();
