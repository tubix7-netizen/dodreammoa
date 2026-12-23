// A battlefield in three dimensions, drawn by the graphics card with as little
// as it takes: many copies of a model in one stroke, limbs moved by the card
// itself, one sun with real shadows, eight lamps, mist. The models were shaped
// for this game and are kept in art/gate3d.bin (packed by gzip).
// The camera looks straight up the road, so a spot on the road and a spot on
// the screen are one short sum apart, and the light of play-light.js can be
// laid over it: x runs across, y up, z up the road.
globalThis.PlayField=(()=>{
 'use strict';
 const NEAR=1.2,FAR=70,ONE=16;
 const HEAD=`#version 300 es
 precision highp float;precision highp int;
 layout(location=0) in vec3 p;layout(location=1) in vec2 e;layout(location=2) in vec4 n;layout(location=3) in vec4 c;
 layout(location=4) in vec4 A;layout(location=5) in vec4 B;layout(location=6) in vec4 C;layout(location=7) in vec4 D;
 uniform vec3 piv[8];uniform float unit;uniform mat4 sun;
 void rx(inout vec3 v,float a){float s=sin(a),k=cos(a);v.yz=vec2(v.y*k-v.z*s,v.y*s+v.z*k);}
 void rz(inout vec3 v,float a){float s=sin(a),k=cos(a);v.xy=vec2(v.x*k-v.y*s,v.x*s+v.y*k);}
 void ry(inout vec3 v,float a){float s=sin(a),k=cos(a);v.xz=vec2(v.x*k+v.z*s,-v.x*s+v.z*k);}
 // A: place and turn. B: size, step, how wide the step, blow. D: lean aside, lean ahead, burnt away, white-hot
 void pose(out vec3 w,out vec3 m,out vec3 o){
  o=p*unit;w=o;m=n.xyz;int k=int(e.x+.5);vec3 q=piv[k];float s=sin(B.y),g=abs(B.z);
  if(k>0){w-=q;float a=0.,z=0.;
   if(k==1)a=s*g;else if(k==2)a=-s*g;
   else if(k<5){float d=k==3?-1.:1.;if(B.z<0.)z=d*s*.62;else a=-s*d*g*.7;if(k==4||B.w<0.)a+=abs(B.w)*(k==4?-1.5:-1.2);}
   else if(k==5){a=.05*sin(B.y*2.)*g*2.;}
   else if(k==6){a=.10+.14*g*(1.+sin(B.y*2.+o.y*3.))+.05*sin(B.y+o.x*4.);}
   rx(w,a);rx(m,a);rz(w,z);rz(m,z);w+=q;}
  float h=1.-.06*g*abs(s);w.y=w.y*h+(B.z<0.?0.:abs(cos(B.y))*.05*g);
  rx(w,D.y);rx(m,D.y);rz(w,D.x);rz(m,D.x);ry(w,A.w);ry(m,A.w);w=w*B.x+A.xyz;}
 `;
 const VS=HEAD+`uniform vec4 lens;uniform vec4 lens2;out vec3 vw,vn,vo;out vec4 vc;flat out vec4 vt;flat out vec3 vd;flat out int vm;out vec3 vs;
 vec4 eye(vec3 w){float d=w.z+lens.w;return vec4((lens.x*d+w.x*lens.z)*2./lens2.x-d,(lens.y*d+(lens2.z-w.y)*lens.z)*2./lens2.y-d,d*${((FAR+NEAR)/(FAR-NEAR)).toFixed(6)}-${(2*FAR*NEAR/(FAR-NEAR)).toFixed(6)},d);}
 void main(){vec3 w,m,o;pose(w,m,o);vw=w;vn=m;vo=o;vc=c;vt=C;vd=D.xzw;vd.x=A.x;vm=int(e.y+.5);vs=(sun*vec4(w+normalize(m)*.03,1.)).xyz*.5+.5;gl_Position=eye(w);}`;
 const DVS=HEAD+`flat out float bd;out vec3 vo;void main(){vec3 w,m,o;pose(w,m,o);vo=o;bd=D.z;gl_Position=sun*vec4(w,1.);}`;
 const DFS=`#version 300 es
 precision mediump float;flat in float bd;in vec3 vo;uniform sampler2D N;void main(){if(bd>0.&&texture(N,vo.xy*.23+vo.z*.17).r<bd)discard;}`;
 const LIGHT=`uniform vec3 sunDir,sunCol,skyCol,lowCol,fog,eyeAt;uniform vec4 fogs;uniform vec4 lamp[8];uniform vec3 lampCol[8];uniform float t;uniform sampler2D N;uniform highp sampler2DShadow M;
 float shade(vec3 s){if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;s.z-=.0016;const float r=1./1024.;float a=texture(M,s)*2.;a+=texture(M,s+vec3(r,r*.4,0.))+texture(M,s+vec3(-r*.4,r,0.))+texture(M,s+vec3(-r,-r*.4,0.))+texture(M,s+vec3(r*.4,-r,0.));return a/6.;}
 vec3 tone(vec3 x){x*=.92;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
 vec3 mist(vec3 c,vec3 w){float d=length(w-eyeAt);float k=1.-exp(-pow(max(0.,d-fogs.x)*fogs.y,1.5));k=max(k,(1.-smoothstep(fogs.z,fogs.z+1.1,w.y+(texture(N,w.xz*.05+vec2(t*.008,0.)).r-.5)*.8))*fogs.w*smoothstep(9.,18.,d));vec3 f=fog*(1.+.35*pow(max(0.,dot(normalize(w-eyeAt),sunDir)),6.));return mix(c,f,clamp(k,0.,1.));}
 `;
 const FS=`#version 300 es
 precision highp float;precision highp int;in vec3 vw,vn,vo;in vec4 vc;flat in vec4 vt;flat in vec3 vd;flat in int vm;in vec3 vs;out vec4 f;
 ${LIGHT}
 float grain(vec3 q,vec3 n,float s){vec3 a=abs(n);vec2 u=a.y>a.x&&a.y>a.z?q.xz:a.x>a.z?q.zy:q.xy;return texture(N,u*s+vd.x*.13).r*.6+texture(N,u*s*3.7+.3).g*.4;}
 void main(){
  float burn=vd.y,cut=0.;if(burn>0.){cut=texture(N,vo.xy*.23+vo.z*.17).r-burn;if(cut<0.)discard;}
  vec3 n=normalize(vn),v=normalize(eyeAt-vw);vec3 b=pow(vc.rgb,vec3(2.2));float ao=vc.a;float g=grain(vo,vn,.55);
  float metal=0.,gloss=18.,spec=.12;
  if(vm==1){b*=.62+.80*g;b=mix(b,b*vec3(.74,.86,.62),smoothstep(.58,.8,g)*.5);n=normalize(n+(vec3(grain(vo+.03,vn,.9),g,grain(vo-.05,vn,.9))-.5)*.30);spec=.16;gloss=22.;}
  else if(vm==2){metal=1.;gloss=46.;spec=1.;b*=.70+.52*g;n=normalize(n+(g-.5)*.12);}
  else if(vm==0){b*=.80+.42*grain(vo,vn,1.6);spec=.06;}
  else if(vm==4){b*=.78+.46*grain(vo,vn,2.2);spec=.05;}
  else if(vm==5){b*=.66+.72*grain(vo,vn,1.4);spec=.05;}
  else if(vm==7){gloss=70.;spec=1.4;b*=.75+.5*g;}
  b=mix(b,pow(vt.rgb,vec3(2.2)),vt.a);
  float sh=shade(vs),nl=dot(n,sunDir);float wrap=vm==4||vm==5||vm==0?.22:.0;float d=clamp((nl+wrap)/(1.+wrap),0.,1.)*sh;
  vec3 hemi=mix(lowCol,skyCol,n.y*.5+.5)*ao;vec3 L=sunCol*d+hemi;vec3 h=normalize(sunDir+v);
  vec3 S=sunCol*pow(max(0.,dot(n,h)),gloss)*sh*spec*(gloss+8.)*.030;
  float fr=pow(1.-max(0.,dot(n,v)),3.);
  if(vm==2){vec3 r=reflect(-v,n);float k=r.y*.5+.5+(g-.5)*.25;S+=mix(lowCol*.5,skyCol*1.8,smoothstep(.35,.85,k))*ao*.9;S+=sunCol*smoothstep(.86,.98,dot(r,sunDir))*sh*.6;}
  if(vm==7){S+=skyCol*fr*2.+b*.5*(1.-fr);}
  for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l2=dot(q,q);float a=max(0.,1.-l2/(lamp[i].w*lamp[i].w));a*=a/(.35+l2);vec3 k=normalize(q);float z=max(0.,dot(n,k)*.8+.2);L+=lampCol[i]*z*a*(.45+.55*ao);S+=lampCol[i]*pow(max(0.,dot(n,normalize(k+v))),gloss)*a*spec*1.2;}
  L=min(L,vec3(1.4))+max(L-1.4,0.)/(1.+1.6*max(L-1.4,0.));S/=1.+.55*max(S.r,max(S.g,S.b));
  vec3 o=metal>.5?b*L*.38+b*S*1.35:b*L+S;
  // a cold edge of light lifts every figure off the ground
  o+=skyCol*fr*(vm==1?.10:.34)*ao*(.4+.6*max(0.,n.y+.4));
  if(vm==3)o=b*(2.1+.35*sin(t*5.+vd.x*9.+vo.y*3.))+vec3(.05);
  o+=vd.z*(o*2.6+b*1.2+vec3(.16,.11,.07));if(burn>0.)o+=vec3(5.,1.7,.35)*smoothstep(.10,.0,cut);
  f=vec4(tone(mist(o,vw)),1.);}`;
 // Sea, meadow, sand, dark water or lava below the bridge.
 const GVS=`#version 300 es
 layout(location=0) in vec2 q;uniform vec4 lens;uniform vec4 lens2;uniform float low;uniform mat4 sun;out vec3 vw;out vec3 vs;
 void main(){vec3 w=vec3(q.x*30.,low,q.y>0.?48.:-5.);vw=w;vs=(sun*vec4(w,1.)).xyz*.5+.5;float d=w.z+lens.w;gl_Position=vec4((lens.x*d+w.x*lens.z)*2./lens2.x-d,(lens.y*d+(lens2.z-w.y)*lens.z)*2./lens2.y-d,d*${((FAR+NEAR)/(FAR-NEAR)).toFixed(6)}-${(2*FAR*NEAR/(FAR-NEAR)).toFixed(6)},d);}`;
 const GFS=`#version 300 es
 precision highp float;precision highp int;in vec3 vw;in vec3 vs;out vec4 f;uniform int kind;uniform vec3 hi,lo;
 ${LIGHT}
 float n1(vec2 x){return texture(N,x).r;}
 void main(){vec2 w=vw.xz;vec3 v=normalize(eyeAt-vw);vec3 o;float sh=shade(vs);
  if(kind==0||kind==3){
   vec2 a=w*.13+vec2(t*.010,t*.016),b=w*.21-vec2(t*.013,-t*.007);float e=.02;
   float h=n1(a)+n1(b*1.7)*.6,hx=n1(a+vec2(e,0.))+n1(b*1.7+vec2(e,0.))*.6,hz=n1(a+vec2(0.,e))+n1(b*1.7+vec2(0.,e))*.6;vec3 n=normalize(vec3((h-hx)*2.2,1.,(h-hz)*2.2));
   float fr=.04+.96*pow(1.-max(0.,dot(n,v)),4.);vec3 deep=pow(mix(lo,hi,smoothstep(.55,1.15,h)),vec3(2.2));
   o=deep*(sunCol*.28*(.5+.5*sh)+skyCol*.7);o=mix(o,skyCol*1.25,fr*.75);vec3 r=reflect(-v,n);o+=sunCol*pow(max(0.,dot(r,sunDir)),90.)*2.2*sh;
   // foam along the piers, and caustic light
   float c=abs(n1(w*.30+t*.012)-n1(w*.33-t*.014+.4));o+=pow(hi,vec3(2.2))*smoothstep(.045,.0,c)*.55*(kind==3?.5:1.);
   float edge=abs(w.x)-1.25-.10*sin(t*1.1+w.y*2.)-(n1(w*.4+t*.02)-.5)*.6;o=mix(o,vec3(.85,.92,.95)*(kind==3?.35:1.),smoothstep(.20,.0,abs(edge))*.6);
   for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q);o+=lampCol[i]*.10*max(0.,1.-l/(lamp[i].w*lamp[i].w*2.))*(.4+h*.4);}
  }else if(kind==4){
   vec2 u=w*.16+vec2(t*.004,-t*.010);float a=n1(u+vec2(n1(u*1.3+t*.006),n1(u*1.1-t*.005))*.22),b=n1(u*3.1+a*.3);float c=smoothstep(.42,.60,a*.75+b*.25);
   vec3 crust=vec3(.020,.012,.014)*(.6+b);vec3 hot=mix(vec3(1.9,.16,.02),vec3(3.4,1.5,.24),smoothstep(.52,.20,a));o=mix(hot,crust,c)+vec3(1.3,.22,.02)*smoothstep(.10,.0,abs(c-.5)-.3)*(1.-c)*.8;
  }else{
   float a=n1(w*.11),b=texture(N,w*.6).g,d=n1(w*1.9);vec3 A=pow(lo,vec3(2.2)),B=pow(hi,vec3(2.2));
   if(kind==1){float s=smoothstep(.35,.65,a*.6+b*.4);o=mix(A,B,s)*(.55+.9*d);float path=smoothstep(.62,.74,n1(w*.07+.31));o=mix(o,vec3(.20,.13,.07)*(.7+.6*b),path*.7);}
   else{float r=sin((w.y*2.2+w.x*.8+a*7.)*3.2);o=mix(A,B,smoothstep(.2,.8,a+r*.10))*(.78+.35*d)+B*max(0.,r)*.05;}
   vec3 L=sunCol*max(0.,sunDir.y)*sh+skyCol*.8;for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q);L+=lampCol[i]*.5*max(0.,1.-l/(lamp[i].w*lamp[i].w*1.6));}
   o*=L*(1.-.45*smoothstep(1.9,1.1,abs(w.x)));}
  f=vec4(tone(mist(o,vw)),1.);}`;

 function create(gl,noise){
   const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);return x};
   const program=(a,b)=>{const p=gl.createProgram(),l=[sh(gl.VERTEX_SHADER,a),sh(gl.FRAGMENT_SHADER,b)];l.forEach(s=>gl.attachShader(p,s));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('field: '+gl.getProgramInfoLog(p)+l.map(s=>gl.getShaderInfoLog(s)).join(''));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return {p,u}};
   const body=program(VS,FS),dark=program(DVS,DFS),land=program(GVS,GFS);
   const models={},queue=new Map(),still=[];let vb,ib,quad,qv,ready=false,W=0,H=0,ms=null,out=null,sm,lampsN=[],cam=null,deepTex;
   const inst=gl.createBuffer();let room=0,data=new Float32Array(ONE*512);
   // --- the shadow of the sun
   deepTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,deepTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
   for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   sm=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,sm);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,deepTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   quad=gl.createBuffer();qv=gl.createVertexArray();gl.bindVertexArray(qv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   function unpack(raw){
     const n=new DataView(raw).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));let o=4+n;o+=(4-o%4)%4;
     vb=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,o,head.vb),gl.STATIC_DRAW);ib=gl.createBuffer();
     for(const [name,m] of Object.entries(head.m)){
       const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindBuffer(gl.ARRAY_BUFFER,vb);const b=m.v0*16;
       gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,16,b);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,16,b+6);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.BYTE,true,16,b+8);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,16,b+12);
       gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<4;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribDivisor(4+i,1)}models[name]={...m,a,piv:new Float32Array(m.p.flat())}
     }
     gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(raw,o+head.vb,head.ib),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);ready=true
   }
   function size(w,h,fine){
     if(w===W&&h===H&&out?.fine===fine)return;W=w;H=h;if(out){gl.deleteTexture(out.x);gl.deleteFramebuffer(out.f);gl.deleteFramebuffer(ms.f);gl.deleteRenderbuffer(ms.c);gl.deleteRenderbuffer(ms.d)}
     const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
     const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);out={x,f,fine};
     const n=fine?Math.min(4,gl.getParameter(gl.MAX_SAMPLES)):0,c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),g=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,g);
     gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);ms={f:g,c,d}
   }
   const push=(map,name,v)=>{let q=map.get(name);if(!q)map.set(name,q={n:0,v:[]});const i=q.n++*ONE;for(let j=0;j<ONE;j++)q.v[i+j]=v[j]};
   const WHITE=[1,1,1,0],line=(x,y,z,o)=>[x,y,z,o.yaw||0,o.s??1,o.step||0,o.walk||0,o.blow||0,...(o.tint||WHITE),o.side||0,o.ahead||0,o.burn||0,o.hot||0];
   function sunMatrix(d,m){
     // straight box around what is seen, looked at from the sun
     const f=[-d[0],-d[1],-d[2]],l=Math.hypot(d[0],d[2])||1,r=[d[2]/l,0,-d[0]/l],u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]],c=[0,0,m.mid],sx=1/m.wide,sy=1/m.long,sz=1/16,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
     return new Float32Array([r[0]*sx,u[0]*sy,f[0]*sz,0,r[1]*sx,u[1]*sy,f[1]*sz,0,r[2]*sx,u[2]*sy,f[2]*sz,0,-dot(r,c)*sx,-dot(u,c)*sy,-dot(f,c)*sz,1])
   }
   return {
     get ready(){return ready},has:n=>!!models[n],high:n=>models[n]?.h||1,
     async load(url){
       if(ready)return;const r=await fetch(url);if(!r.ok)throw new Error('field: '+r.status);const s=r.body.pipeThrough(new DecompressionStream('gzip'));unpack(await new Response(s).arrayBuffer())
     },
     unpack,
     clear(){still.length=0},
     // What never moves is set down once, the rest anew for every picture.
     set(name,x,y,z,o={}){if(models[name])still.push([name,line(x,y,z,o)])},
     begin(c){cam=c;queue.clear();lampsN=[];for(const [n,v] of still)push(queue,n,v)},
     add(name,x,y,z,o={}){if(models[name])push(queue,name,line(x,y,z,o))},
     lamp(x,y,z,r,col,a){lampsN.push([a*r,x,y,z,r,col[0]*a,col[1]*a,col[2]*a])},
     // -> a texture with the finished picture, its first row at the top
     draw(w,h,time,m,fine=true){
       size(w,h,fine);const S=sunMatrix(m.sun,m.box),n=[...queue].filter(q=>q[1].n);let total=0;for(const [,q] of n){q.at=total;total+=q.n}
       if(data.length<total*ONE)data=new Float32Array(total*ONE*1.5|0);for(const [,q] of n)for(let i=0,b=q.at*ONE,e=q.n*ONE;i<e;i++)data[b+i]=q.v[i];
       gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,inst);if(room<data.byteLength){room=data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,room,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,total*ONE);
       const run=(P,skip)=>{for(const [name,q] of n){if(skip&&skip.has(name))continue;const d=models[name];gl.bindVertexArray(d.a);for(let i=0;i<4;i++)gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,ONE*4,(q.at*ONE+i*4)*4);gl.uniform3fv(P.u.piv,d.piv);gl.uniform1f(P.u.unit,d.s);gl.drawElementsInstanced(gl.TRIANGLES,d.i,gl.UNSIGNED_SHORT,d.i0*2,q.n)}};
       gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noise);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
       gl.bindFramebuffer(gl.FRAMEBUFFER,sm);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dark.p);gl.uniformMatrix4fv(dark.u.sun,false,S);gl.uniform1i(dark.u.N,0);gl.cullFace(gl.FRONT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);run(dark,m.flat);gl.disable(gl.POLYGON_OFFSET_FILL);
       gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,w,h);gl.clearColor(...m.sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,deepTex);
       lampsN.sort((a,b)=>b[0]-a[0]);const la=new Float32Array(32),lc=new Float32Array(24);lampsN.slice(0,8).forEach((q,i)=>{la.set(q.slice(1,5),i*4);lc.set(q.slice(5),i*3)});for(let i=lampsN.length;i<8;i++)la[i*4+3]=.001;
       const light=P=>{const u=P.u;gl.useProgram(P.p);gl.uniformMatrix4fv(u.sun,false,S);gl.uniform1i(u.N,0);gl.uniform1i(u.M,1);gl.uniform3fv(u.sunDir,m.sun);gl.uniform3fv(u.sunCol,m.sunCol);gl.uniform3fv(u.skyCol,m.skyCol);gl.uniform3fv(u.lowCol,m.lowCol);gl.uniform3fv(u.fog,m.fog);gl.uniform4fv(u.fogs,m.fogs);gl.uniform3f(u.eyeAt,0,cam.up,-cam.deep);gl.uniform1f(u.t,time);gl.uniform4fv(u.lamp,la);gl.uniform3fv(u.lampCol,lc);gl.uniform4f(u.lens,cam.x,cam.y,cam.R*cam.deep,cam.deep);gl.uniform4f(u.lens2,cam.w,cam.h,cam.up,0)};
       // The picture is kept upside down, so front and back change places.
       light(body);gl.cullFace(gl.FRONT);run(body);gl.disable(gl.CULL_FACE);
       light(land);gl.uniform1i(land.u.kind,m.kind);gl.uniform3fv(land.u.hi,m.hi);gl.uniform3fv(land.u.lo,m.lo);gl.uniform1f(land.u.low,m.low);gl.bindVertexArray(qv);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
       gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,out.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);return out.x
     },
     get load3(){let a=0,b=0;for(const [n,q] of queue){a+=q.n;b+=q.n*models[n].i/3}return [a,b]}
   }
 }
 return Object.freeze({create})
})();
