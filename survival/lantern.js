// The 2-D world renderer still owns visibility, interaction and collision.
// Draw only surfaces into a transparent buffer. Its camera, actor transforms
// and reciprocal-depth inputs come from the same frame in game.js.
(function(){
"use strict";
const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in float aSky;
layout(location=3) in vec2 aUV;
layout(location=4) in vec4 aBones;
layout(location=5) in vec4 aWeights;
uniform vec4 joint[45];    // three rows per joint, including translation
uniform bool skin,iso;
uniform vec4 pose;         // world centre, world forward
uniform vec3 size;
uniform vec4 camera;       // xy, cos, sin
uniform vec4 lens;         // horizontal focal, vertical focal, horizon, eye
out vec3 pos,normal,rest;
out vec2 uv;
out float sky,depth;
out vec3 facing;
vec3 world(vec3 p){
  return vec3(pose.w*p.x+pose.z*p.y,-pose.z*p.x+pose.w*p.y,p.z);
}
void main(){
  rest=aPosition/8192.;
  vec3 p,n;
  if(skin){
    vec4 a=vec4(0.),b=a,c=a;
    for(int j=0;j<4;j++){
      if(aWeights[j]<=0.)break;
      int k=int(aBones[j])*3;
      a+=joint[k]*aWeights[j];
      b+=joint[k+1]*aWeights[j];
      c+=joint[k+2]*aWeights[j];
    }
    vec4 r=vec4(rest,1.);
    p=vec3(dot(a,r),dot(b,r),dot(c,r));
    n=vec3(dot(a.xyz,aNormal),dot(b.xyz,aNormal),dot(c.xyz,aNormal));
    facing=normalize(world(vec3(joint[6].y,joint[7].y,joint[8].y)));
  }else{
    p=rest*size;
    n=aNormal/size;
    facing=vec3(0.);
  }
  pos=world(p)+vec3(pose.xy,0.);
  normal=world(n);
  uv=aUV;
  sky=aSky;
  if(iso){
    vec2 v=vec2(pos.x-pos.y,pos.x+pos.y)*.70710678;
    depth=0.;
    gl_Position=vec4(v.x/lens.x,(pos.z*.8660254-v.y*.5-lens.y)/lens.x,-(v.y*.8660254+pos.z*.5)*.15,1.);
  }else{
    vec2 delta=pos.xy-camera.xy;
    float side=dot(delta,vec2(-camera.w,camera.z));
    depth=dot(delta,camera.zw);
    // The CPU cast uses a vertical offset at the horizon, not a tilted plane.
    gl_Position=vec4(side*lens.x,(pos.z-lens.w)*lens.y+lens.z*depth,1.003*depth-.0901,depth);
  }
}`;
// One extinction curve for the cave walls, the grove and all the figures.
// lamp.xyz moves with the light and returns to the traveller when out. A dim
// patch of moonlight close to their feet is then the only outdoor fill.
const nightLight=`
uniform float gloom;
uniform vec2 traveller;
uniform vec2 nightPool;              // effective radius, near exposure
uniform sampler2D nightDust;
uniform vec3 scatter;
// Both the detailed olive and the distant woodland have branches wider
// than their collision trunks. Clear the path to the near shoulder only.
bool acrossShoulder(){
  float arm=dot(traveller-camera.xy,camera.zw);
  if(arm<.16||depth>=arm-.05)return false;
  vec2 ray=mix(camera.xy,traveller,depth/arm);
  return depth<.59||distance(pos.xy,ray)<.68+.15*depth;
}
float nearLight(){
  vec3 d=pos-lamp.xyz;
  float r=nightPool.x;
  float t=cave&&lamp.w<=0.?0.:max(0.,1.-dot(d,d)/(r*r));
  if(hearth.w>0.){
    vec3 e=pos-hearth.xyz;
    t=max(t,1.-dot(e,e)/(hearth.w*hearth.w));
  }
  return t;
}
vec3 attenuate(vec3 rgb, float t){
  vec3 night=rgb*(nightPool.y*t*t*(2.5-1.5*t));
  if(!cave)night+=.017*rgb+vec3(1.,2.,5.)/255.;
  // Carry the same in-scattered light across the edges of distant trees
  // and cave rock. Their silhouettes must not reveal the path beyond it.
  vec3 col=mix(rgb,night,gloom);
  if(scatter.y>0.&&t<.62){
    vec2 address=vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y);
    col+=scatter*texture(nightDust,address).r*(1.-smoothstep(0.,.62,t));
  }
  return col;
}
`;
const FRAG=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 pos,normal,rest,facing;
in float sky,depth;
in vec2 uv;
out vec4 result;
uniform sampler2D colorMap,detailMap,solidQ,wallQ;
uniform vec2 pixel;
uniform vec4 camera,lens;
uniform bool iso,cave,skin;
uniform vec4 haze,hearth,lamp;       // air colour + density, xyz + light radius
uniform vec4 sun;                    // light direction + daylight
uniform vec4 tone;                   // exposure, local fire, torch flicker, alpha
uniform vec4 eyes;                    // half separation, height, front plane, intensity
uniform vec4 dress;                   // dye colour, body mask
uniform vec3 flame;                  // a nearby torch
uniform int material;
uniform float time;
vec3 relief(vec3 n,vec3 view,vec2 bump){
  // Tangents obtained in the deformed pose keep small wrinkles on the fabric.
  vec3 dx=dFdx(-view),dy=dFdy(-view);
  vec2 a=dFdx(uv),b=dFdy(uv);
  vec3 u=cross(dy,n),v=cross(n,dx);
  vec3 t=u*a.x+v*b.x,r=u*a.y+v*b.y;
  float norm=inversesqrt(max(1e-14,max(dot(t,t),dot(r,r))));
  return normalize(n+.78*(t*bump.x+r*bump.y)*norm);
}
${nightLight}
void main(){
  if(!iso){
    if(material==3&&acrossShoulder())discard;
    ivec2 wh=textureSize(solidQ,0);
    ivec2 at=clamp(ivec2(vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y)*vec2(wh)),ivec2(0),wh-1);
    float q=max(texelFetch(solidQ,at,0).r,texelFetch(wallQ,ivec2(at.x,0),0).r);
    if(q*(depth-.004)>1.||pos.z<-.025)discard;
  }
  vec3 view=iso?vec3(.6123724,.6123724,.5):vec3(camera.xy,lens.w)-pos;
  vec3 v=normalize(view);
  float mist=clamp((length(view.xy)-1.8)*haze.a,0.,.96);
  float pool=iso?1.:nearLight();
  vec3 rgb;
  if(material==1){
    // The eyes are part of the actual face. Depth, side profiles, occlusion
    // and head turns also apply to the red spill. There is no skin shader.
    vec2 p=vec2(abs(rest.x)-eyes.x,rest.z-eyes.y);
    p.y-=p.x*.19;
    float profile=smoothstep(-.02,.3,dot(facing,v));
    float visible=eyes.w*profile*smoothstep(eyes.z-.035,eyes.z,rest.y);
    float softness=iso?.007:clamp(.24*fwidth(rest.z),.0006,.009);
    vec2 pupil=p/vec2(.023+softness,.009+softness);
    float core=1.-smoothstep(.48,1.1,length(pupil));
    vec2 g=p/vec2(.044,.033);
    float spill=exp(-dot(g,g));
    rgb=(vec3(.71,.008,.008)*spill+vec3(1.03,.074,.035)*core+
      vec3(.16,.43,.28)*pow(core,5.))*visible*(1.-mist);
  }else{
    vec3 n=normalize(normal);
    if(dot(n,v)<0.)n=-n;
    vec3 bump=texture(detailMap,uv).rgb;
    n=relief(n,view,2.*bump.rg-1.);
    vec3 base=texture(colorMap,uv).rgb;
    float gloss=bump.b;
    if(dress.w>0.){
      float yarn=smoothstep(.685,.79,rest.z)*(1.-smoothstep(1.14,1.205,rest.z));
      yarn*=1.-smoothstep(.175,.242,abs(rest.x));
      float fiber=dot(base,vec3(.25,.62,.13));
      vec3 garment=dress.rgb*(.35+.97*fiber);
      base=mix(base,garment,min(1.,dress.w)*yarn);
      if(dress.w>1.)gloss=mix(gloss,.78,yarn);
    }
    if(material==4&&!iso){
      // Folds converge on the belt. Work in the bind pose so walking,
      // crouching or raising the arm never scrolls the cloth under a seam.
      float back=(1.-smoothstep(-.09,.012,rest.y))*(1.-smoothstep(.167,.217,abs(rest.x)));
      float linen=back*smoothstep(.535,.61,rest.z)*(1.-smoothstep(1.12,1.19,rest.z));
      float hem=1.-smoothstep(.66,.79,rest.z);
      float belt=1.-smoothstep(.026,.078,abs(rest.z-.785));
      float x=rest.x*(1.-.23*hem+.12*belt);
      float curve=93.*x+.98*sin(rest.z*13.+rest.x*15.)+1.68*sin(x*37.);
      float pleats=sin(curve)+.54*sin(curve*1.82+rest.z*9.);
      float cloth=linen*(1.-.86*belt)*(1.-smoothstep(.006,.021,fwidth(rest.x)));
      n=normalize(n+cloth*(.092+.08*hem)*pleats*vec3(facing.y,-facing.x,0.));
      // The fold just below the leather stays in shade. Keep thread
      // detail only while its pitch covers multiple display pixels.
      float tuck=1.-smoothstep(.006,.046,abs(rest.z-.749-.006*sin(19.*x)));
      float grain=sin(418.*rest.x+pleats*1.25)*sin(367.*rest.z+.51*pleats);
      grain*=1.-smoothstep(.002,.006,max(fwidth(rest.x),fwidth(rest.z)));
      base*=1.-linen*(.05+.10*belt+.087*hem+.188*tuck)-cloth*(.096*pleats+.039*grain);
      gloss*=1.-cloth*.19;
    }
    vec3 d=flame-pos;
    float d2=dot(d,d),dist=sqrt(.0001+d2);
    vec3 l=d/dist;
    float diffuse=.20+.80*max(0.,dot(n,l));
    float light=tone.y*tone.z;
    float key=light*(.38+1.08/(1.+.67*d2));
    float ao=.52+.48*sqrt(sky);
    float top=.5+.5*n.z,edge=pow(1.-max(0.,dot(n,v)),3.);
    float sunlit=max(0.,.16+.84*dot(n,sun.xyz));
    vec3 moon=vec3(.26,.34,.52)*(.55+.36*top);
    vec3 noon=vec3(.64,.71,.78)*(.72+.28*top);
    vec3 lightSky=mix(moon,noon,sun.w);
    vec3 direct=vec3(1.04,.92,.74)*tone.x*sunlit*.62;
    vec3 fire=vec3(1.18,.73,.34)*(key*diffuse+.19*light);
    vec3 rim=vec3(.43,.57,.77)*(.045+.13*(1.-sun.w))*edge;
    float spec=pow(max(0.,dot(n,normalize(l+v))),mix(8.,53.,gloss));
    if(material==4&&!iso){
      // The near shoulder picks up fire. The far shoulder occludes it.
      float nearArm=smoothstep(-.17,.206,rest.x);
      float wrap=nearArm*(.32+.68*edge)*max(0.,1.-.59*d2);
      fire*=.61+.46*nearArm;
      rim+=vec3(1.,.5,.18)*light*.48*wrap;
    }
    rgb=base*(lightSky+direct+fire)*ao+rim;
    rgb+=vec3(1.,.74,.45)*spec*key*(.043+gloss*.32)*ao;
    if(material==2){
      vec2 p=(rest.xz-vec2(0.,.23))*vec2(3.9,5.);
      float heat=(1.-smoothstep(.39,1.2,length(p)))*smoothstep(.04,.31,rest.y);
      rgb+=heat*vec3(1.,.39,.066)*(.86+.14*sin(time*11.+p.x*7.));
    }
    if(!iso)rgb=mix(rgb,haze.rgb,mist);
  }
  if(!iso&&gloom>0.){
    if(material==1)rgb*=mix(1.,smoothstep(0.,.43,pool),gloom);
    else rgb=attenuate(clamp(rgb,0.,1.),pool);
  }
  result=vec4(clamp(rgb,0.,1.)*tone.w,tone.w);
}`;
const people=["scout","medic","shepherd","carpenter","guard","runner","shade","whisper","brute"];
const props=["bed","jar","oven","well","shelf","table","wardrobe","olive"];
const models=[...people,...props];
const bones=["hips","body","head"];
for(const sign of [-1,1])for(const part of ["arm","fore","hand","thigh","shin","foot"])bones.push(part+sign);
// Meshy's four head shapes differ in jaw height, width, and how far they
// lean forward in the bind pose. Anchor the eyes in that pose, before skinning.
const faces={runner:[.032,1.406,.063],shade:[.035,1.406,.154],
  whisper:[.035,1.4,.164],brute:[.049,1.381,.172]};
const uploads=new Map(),assets=new Map(),sprites=new Map(),failures=new Map();
const queue=[],packed=new Float32Array(45*4),unit=[1,0,0,0,0,1,0,0,0,0,1,0];
const black=[0,0,0,0],white=[1,1,1];
let canvas,gl,program,u,wall,depth,dust,neutral,grip,wilds,rockSource,leafSource,available=false,lost=false;
let used=[],error="",generation=0,started=false;
let detail=null,source=null,detailError="";
function connected(){return available}
function relief(){return !basicFrame&&available&&detail?.ready()?detail:null}
function swatches(colorMap,slopeMap){
  source=[colorMap,slopeMap];
  if(!available||!window.SVRelief||detail?.ready())return;
  try{
    detail=window.SVRelief(gl,VERT);
    detail.upload(colorMap,slopeMap);
    detailError=""
  }catch(e){
    detail=null;detailError=String(e.message||e)
  }finally{
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);gl.useProgram(program)
  }
}
function shader(type,text){
  const s=gl.createShader(type);
  gl.shaderSource(s,text);
  gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);
  gl.deleteShader(s)
}
function texture(filter){
  const t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return t
}
function stub(){
  const t=texture(gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,16,255]));
  return t
}
function init(){
  if(started)return available;
  started=true;
  try{
    canvas=document.createElement("canvas");
    gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false});
    if(!gl||!gl.createVertexArray)return false;
    canvas.addEventListener("webglcontextlost",e=>{
      e.preventDefault();lost=true;generation++;available=false;detail=null;
      queue.length=0;assets.clear();uploads.clear();sprites.clear()
    });
    canvas.addEventListener("webglcontextrestored",()=>{
      lost=false;started=false;error="";warm()
    });
    // Some WebKit hosts return an already-lost context. Keep the
    // restoration listener above, and let the CPU draw the first frame.
    if(gl.isContextLost()){lost=true;return false}
    program=gl.createProgram();
    if(!program)return false;
    shader(gl.VERTEX_SHADER,VERT);shader(gl.FRAGMENT_SHADER,FRAG);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    u={};
    for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(program,i).name;
      u[name.split("[")[0]]=gl.getUniformLocation(program,name)
    }
    ["colorMap","detailMap","solidQ","wallQ","nightDust"].forEach((name,i)=>gl.uniform1i(u[name],i));
    neutral=stub();wall=stub();depth=stub();dust=stub();
    available=true;
    if(source)swatches(...source);
    if(window.SVGrip){
      try{grip=window.SVGrip(gl)}catch(e){error=String(e.message||e);grip=null}
      gl.useProgram(program)
    }
    if(window.SVWilds){
      try{
        wilds=window.SVWilds(gl,nightLight);
        if(rockSource)strata(rockSource);
        if(leafSource)grove(leafSource)
      }catch(e){error=String(e.message||e);wilds=null}
      gl.useProgram(program)
    }
  }catch(e){error=String(e.message||e)}
  return available
}
async function file(id){
  if(window.SV_MODELS){
    const b=atob(window.SV_MODELS[id]);
    const v=new Uint8Array(b.length);
    for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);
    return v.buffer
  }
  const r=await fetch("survival/art/night/"+id+".svm?v=20261226-embers2");
  if(!r.ok)throw Error("HTTP "+r.status);
  return r.arrayBuffer()
}
async function decode(bytes){
  if(!bytes.length)return null;
  const b=new Blob([bytes],{type:"image/webp"});
  if(window.createImageBitmap){
    try{return await createImageBitmap(b)}catch(_){}
  }
  const img=new Image(),url=URL.createObjectURL(b);
  try{
    await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
    return img
  }finally{URL.revokeObjectURL(url)}
}
function uploadImage(img){
  if(!img)return neutral;
  const tex=texture(gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex
}
async function upload(id,g){
  const raw=await file(id);
  const [tag,n,count,baseLen,normalLen,human,shadow,stride]=new Uint32Array(raw,0,8);
  const offset=32+n*stride,start=offset+count*2;
  if(tag!==0x314d5653||stride!==24||!n||n>65535||count%3||!count||start+baseLen+normalLen!==raw.byteLength||
    !!shadow!==!!faces[id]||!!human!==people.includes(id))throw Error("Invalid SVM1");
  const [img,detail]=await Promise.all([
    decode(new Uint8Array(raw,start,baseLen)),decode(new Uint8Array(raw,start+baseLen,normalLen))]);
  try{
    if(!available||g!==generation)return;
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,32,n*stride),gl.STATIC_DRAW);
    function attr(i,len,type,norm,p){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,len,type,norm,stride,p)
    }
    attr(0,3,gl.SHORT,false,0);
    attr(1,3,gl.BYTE,true,6);
    attr(2,1,gl.UNSIGNED_BYTE,true,9);
    attr(3,2,gl.UNSIGNED_SHORT,true,10);
    attr(4,4,gl.UNSIGNED_BYTE,false,14);
    attr(5,4,gl.UNSIGNED_BYTE,true,18);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(raw,offset,count),gl.STATIC_DRAW);
    assets.set(id,{vao,count,human,color:uploadImage(img),detail:uploadImage(detail)});
    gl.bindVertexArray(null);
    failures.delete(id)
  }finally{
    for(const bmp of [img,detail])if(bmp&&bmp.close)bmp.close()
  }
}
function need(id){
  if(!available||!models.includes(id))return;
  if(uploads.has(id))return uploads.get(id);
  if(failures.has(id)&&performance.now()-failures.get(id).at<45000)return;
  const epoch=generation;
  const p=upload(id,epoch).catch(e=>{
    if(epoch===generation){
      failures.set(id,{reason:String(e.message||e),at:performance.now()});
      uploads.delete(id)
    }
  });
  uploads.set(id,p);
  return p
}
async function warm(){
  if(!init())return;
  // Nothing downloads while browsing the portal. Stagger decodes on phones.
  const order=["scout","shade","olive","guard","runner","medic","shepherd","carpenter","brute","whisper",...props.slice(0,-1)];
  for(let i=0;i<order.length&&available;i+=3){
    await Promise.all(order.slice(i,i+3).map(need));
    await new Promise(r=>setTimeout(r,30))
  }
}
function ready(id){
  if(!available||basicFrame)return false;
  if(assets.has(id))return true;
  need(id);return false
}
function bind(i,t){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)
}
function occlusion(i,t,w,h,data){
  bind(i,t);
  if(t.w===w&&t.h===h)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RED,gl.FLOAT,data);
  else{
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,data);
    t.w=w;t.h=h
  }
}
function clear(w,h,iso){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(u.iso,iso);
  gl.uniform2f(u.pixel,1/w,1/h)
}
function poseActor(o,m,u){
  const pose=o.pose;
  gl.uniform4f(u.pose,pose.x,pose.y,pose.fx,pose.fy);
  gl.uniform1i(u.skin,m.human);
  if(m.human){
    for(let j=0;j<bones.length;j++)packed.set(o.bones[bones[j]]||unit,12*j);
    gl.uniform4fv(u.joint,packed)
  }else gl.uniform3fv(u.size,o.size);
}
function shadows(uniforms,opt){
  let count=0;
  for(const o of queue){
    const p=o.pose;
    if(o.carrier||Math.hypot(p.x-opt.wick[0],p.y-opt.wick[1])>opt.air.reach+1.6)continue;
    const m=assets.get(o.id);
    poseActor(o,m,uniforms);
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
    count++
  }
  gl.bindVertexArray(null);
  return count
}
function render(o){
  const m=assets.get(o.id),alpha=o.alpha??1,eyes=faces[o.id];
  poseActor(o,m,u);
  gl.uniform1i(u.material,eyes?1:o.id==="oven"&&o.lit?2:o.id==="olive"?3:o.carrier?4:0);
  if(eyes)gl.uniform4f(u.eyes,...eyes,o.eyes);
  gl.uniform4fv(u.dress,o.dress||black);
  gl.uniform4f(u.tone,o.exposure,o.warmth,o.flicker,alpha);
  gl.uniform3fv(u.flame,o.light);
  bind(0,m.color);bind(1,m.detail);
  gl.bindVertexArray(m.vao);
  if(alpha<.999){
    // Only the nearest layer of a translucent shoulder may blend, or the
    // face, back of the tunic, and overlapping sleeves become visible.
    gl.colorMask(false,false,false,false);
    gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
    gl.colorMask(true,true,true,true);gl.depthFunc(gl.EQUAL);gl.enable(gl.BLEND)
  }
  gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
  if(alpha<.999){gl.disable(gl.BLEND);gl.depthFunc(gl.LESS)}
  used.push(o.id)
}
// A basic frame uses the same animated poses via the canvas path. Keep
// loaded meshes ready for the overhead view and for a settings change.
let basicFrame=false;
function begin(basic){
  basicFrame=!!basic;
  queue.length=0;used=[];if(detail)detail.begin();if(wilds)wilds.begin();if(grip)grip.begin()
}
function submit(o){queue.push(o)}
function grove(pic){
  leafSource=pic;
  if(available&&wilds)wilds.textures(null,uploadImage(pic))
}
function strata(pic){
  rockSource=pic;
  if(available&&wilds)wilds.textures(uploadImage(pic),null)
}
function nature(){return !basicFrame&&available&&wilds&&wilds.ready()?wilds:null}
function hands(){return !basicFrame&&available&&grip}
function fore(ctx,opt){
  if(!hands()||!grip.pending())return;
  const w=opt.width,h=opt.height,scale=Math.min(opt.scale,1920/Math.max(w,h));
  clear(Math.round(w*scale),Math.round(h*scale),false);
  bind(2,neutral);bind(3,neutral);
  grip.paint(canvas.width,canvas.height,opt);
  gl.useProgram(program);
  ctx.drawImage(canvas,0,0,w,h)
}
function finish(ctx,r,opt){
  if(basicFrame||!available||!r.surf&&!queue.length&&(!nature()||!opt.cavern&&!opt.wild)&&!(grip&&grip.pending()))return;
  const {air:a,width:w,height:h}=opt;
  const scale=Math.min(opt.scale,1920/Math.max(w,h));
  clear(Math.round(w*scale),Math.round(h*scale),false);
  occlusion(2,depth,r.w,r.h,r.fDepth);occlusion(3,wall,r.w,1,r.wallQ);
  if(a.scatter)occlusion(4,dust,r.w,r.h,r.mistMask);
  else bind(4,neutral);
  if(r.surf&&detail){
    if(opt.under){
      const overlay=opt.under;
      opt.under=()=>{
        ctx.drawImage(canvas,0,0,w,h);
        overlay();
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      }
    }
    detail.paint(r,opt,shadows);
    gl.useProgram(program)
  }
  if(nature()){
    wilds.paint(canvas.width,canvas.height,opt);
    gl.useProgram(program)
  }
  gl.uniform4fv(u.camera,opt.camera);
  gl.uniform4fv(u.lens,opt.lens);
  gl.uniform2fv(u.traveller,opt.owner);
  gl.uniform4fv(u.lamp,opt.lamp);
  gl.uniform4fv(u.hearth,opt.hearth||black);
  gl.uniform1i(u.cave,!!a.cave);
  gl.uniform1f(u.time,opt.time);
  gl.uniform1f(u.gloom,a.gloom);
  gl.uniform3fv(u.scatter,a.scatter||[0,0,0]);
  gl.uniform2f(u.nightPool,a.reach,a.nightPower);
  gl.uniform4f(u.haze,a.r/255,a.g/255,a.b/255,a.mist);
  const l=Math.hypot(a.sunX,a.sunY,a.elevation)||1;
  gl.uniform4f(u.sun,a.sunX/l,a.sunY/l,a.elevation/l,a.day);
  for(const o of queue)render(o);
  if(grip){grip.paint(canvas.width,canvas.height,opt);gl.useProgram(program)}
  if(opt.drops?.length&&nature()){wilds.drips(opt);gl.useProgram(program)}
  gl.bindVertexArray(null);
  ctx.drawImage(canvas,0,0,w,h);
  queue.length=0
}
function sprite(o,key){
  if(sprites.has(key)){
    const cached=sprites.get(key);
    sprites.delete(key);sprites.set(key,cached);return cached
  }
  const n=192,extent=o.extent||1.35,center=.63;
  clear(n,n,true);
  bind(2,neutral);bind(3,neutral);bind(4,neutral);
  gl.uniform1i(u.cave,false);
  gl.uniform1f(u.time,0);gl.uniform1f(u.gloom,0);
  gl.uniform4f(u.lens,extent,center,0,0);
  gl.uniform4f(u.sun,-.48,.39,.785,1);
  gl.uniform4f(u.haze,0,0,0,0);
  render(o);
  gl.bindVertexArray(null);
  const c=document.createElement("canvas");c.width=c.height=n;
  c.getContext("2d").drawImage(canvas,0,0);
  const item={image:c,extent,center};
  if(sprites.size>=128)sprites.delete(sprites.keys().next().value);
  sprites.set(key,item);
  return item
}
function info(){
  return {available,lost,error,basicFrame,detail:detail?.info(),detailError,grip:!!grip,wild:wilds&&wilds.info(),loaded:[...assets.keys()],missing:[...failures.keys()],
    used:[...new Set(used)],calls:used.length,cache:sprites.size}
}
window.SVArt={warm,begin,connected,ready,submit,finish,sprite,info,grove,strata,nature,hands,fore,swatches,relief}
})();
