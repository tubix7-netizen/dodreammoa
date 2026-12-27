// These are cosmetic passes. Game.js remains authoritative for collision,
// interaction, sight, cut-outs and the range of each source of light.
(function(){
"use strict";
const common=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DArray;
precision highp sampler2DShadow;
uniform vec4 camera,lens,lamp,hearth;  // colour, attenuation and shadow share the same flame
uniform vec3 wick,solar,fog;
uniform vec2 pixel;
uniform float dusk,pool,power,day,rain,windTime,mist,flash;
uniform bool shelter,crypt,casting;
uniform sampler2D solidQ,wallQ;
uniform sampler2DArray rock,bump;
uniform sampler2DShadow shadeMap;

vec4 projection(vec3 p,vec4 cam,vec4 opt){
  vec2 v=p.xy-cam.xy;
  float d=dot(v,cam.zw),s=dot(v,vec2(-cam.w,cam.z));
  return vec4(s*opt.x,(p.z-opt.w)*opt.y+opt.z*d,1.003*d-.0901,d);
}
vec4 shadowClip(vec3 p){
  return projection(p,vec4(wick.xy,camera.zw),vec4(.37,.45,0.,wick.z));
}
float luminance(vec3 p){return dot(p,vec3(.25,.65,.10));}
float pocket(vec3 p){
  vec3 v=p-lamp.xyz;
  float r=lamp.w>0.||!crypt?max(0.,1.-dot(v,v)/(pool*pool)):0.;
  if(hearth.w>0.){
    vec3 d=p-hearth.xyz;
    r=max(r,1.-dot(d,d)/(hearth.w*hearth.w));
  }
  return r;
}
float shade(vec3 p,float nl){
  if(!casting)return 1.;
  vec4 q=shadowClip(p);
  if(q.w<=.075)return 1.;
  vec3 loc=q.xyz/q.w*.5+.5;
  float edge=max(abs(loc.x-.5),abs(loc.y-.5));
  if(edge>.5)return 1.;
  // Linear comparison sampling and a tight four-point footprint soften
  // the shadow away from a latch without erasing the feet of a chair.
  loc.z-=.00011+(.00027+.0013*(1.-max(nl,0.)))/q.w;
  vec2 step1=vec2(.64,.28)*(.0014+.00059*min(4.,q.w));
  vec2 step2=vec2(-step1.y,step1.x);
  float v=texture(shadeMap,loc+vec3(step1,0.))+texture(shadeMap,loc-vec3(step1,0.))
         +texture(shadeMap,loc+vec3(step2,0.))+texture(shadeMap,loc-vec3(step2,0.));
  return mix(1.,v*.25,smoothstep(.12,.47,q.w)*(1.-smoothstep(.39,.50,edge)));
}
vec3 toward(vec3 p){
  vec3 to=wick-p;
  if(hearth.w>0.){
    vec3 d=hearth.xyz-p;
    if(lamp.w==0.||dot(d,d)<dot(to,to))return d;
  }
  return to;
}
// A cool toe, amber halation only in the high end. No lift in absolute
// black. All colour adjustment precedes the reticle and the text.
vec3 printLight(vec3 c,float mood){
  float y=luminance(c);
  vec3 ink=mix(vec3(y),c,.83+.10*mood);
  ink*=mix(vec3(.84,.98,1.07),vec3(1.11,1.02,.91),smoothstep(.04,.48,y)*mood);
  ink*=.83+.23*smoothstep(.035,.44,y);
  return mix(c,ink,mood);
}
`;
const objectVert=`layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 dye;
layout(location=3) in vec4 face; // local uv and distance to two bevels
layout(location=4) in vec2 tags; // material and moving piece
layout(location=5) in vec2 endDistance;
uniform vec4 pose;
uniform vec4 joints[15];           // local root, hinge, up to three packages
uniform int pass;
out vec3 pos,N,color,local;
out vec4 corners;
out float depth;
out vec2 ends;
flat out int material;
vec3 turn(vec3 v){
  return vec3(pose.w*v.x+pose.z*v.y,-pose.z*v.x+pose.w*v.y,v.z);
}
void main(){
  int a=int(tags.y+.5)*3;
  vec4 x=joints[a],y=joints[a+1],z=joints[a+2];
  vec4 p=vec4(point,1.);
  pos=vec3(pose.xy,0.)+turn(vec3(dot(x,p),dot(y,p),dot(z,p)));
  N=turn(vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal)));
  ends=endDistance;color=dye;local=point;corners=face;material=int(tags.x+.5);
  gl_Position=pass==1?shadowClip(pos):projection(pos,camera,lens);
  depth=gl_Position.w;
}`;
const objectFrag=`in vec3 pos,N,color,local;
in vec4 corners;
in float depth;
in vec2 ends;
flat in int material;
uniform vec3 climate,scatter;
uniform sampler2D nightDust;
out vec4 outColor;
void main(){
  ivec2 wh=textureSize(solidQ,0);
  vec2 addr=vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y);
  ivec2 at=clamp(ivec2(addr*vec2(wh)),ivec2(0),wh-1);
  float cover=max(texelFetch(solidQ,at,0).r,texelFetch(wallQ,ivec2(at.x,0),0).r);
  if(cover*(depth-.001)>1.||pos.z<-.006)discard;
  float t=pocket(pos),air=clamp((depth-1.8)*mist,0.,.96);
  vec3 n=normalize(N);
  vec3 V=normalize(vec3(camera.xy,lens.w)-pos);
  if(dot(V,n)<0.)n=-n;
  vec3 base=color,light=toward(pos);
  float d2=dot(light,light);
  vec3 L=normalize(light);
  bool timber=material==1||material==2,metal=material==6,cloth=material==3;
  float edgeX=min(corners.z,corners.w),edgeY=min(ends.x,ends.y);
  float bevel=1.-smoothstep(-.011,-.005,min(edgeX,edgeY));
  vec2 st=corners.xy;
  float gloss=metal?.77:timber?.24:.11;
  float spec=metal?.65:timber?.088:.033;
  vec3 fibre;
  if(timber){
    // Run the grain with the long edge, including boards on a turning lid.
    vec2 plank=st*vec2(.86,.64);
    vec3 sample1=texture(rock,vec3(plank,3.)).rgb;
    fibre=texture(bump,vec3(plank,3.)).rgb;
    base=mix(base,vec3(luminance(base)),.18);
    base*=clamp(vec3(.40)+.68*sample1/vec3(.333,.292,.263),vec3(.38),vec3(1.37));
    base*=.56+.41*fibre.b;
  }else{
    vec2 p=st*vec2(.89,.78)+local.xy*.1;
    fibre=texture(bump,vec3(p,8.)).rgb;
    if(metal){
      float patina=smoothstep(.34,.72,fibre.b);
      gloss*=.78+.20*patina;
      base=base*(.56+.27*patina)+vec3(.027,.043,.042)*(1.-patina);
      spec*=.69+.57*patina;
    }else if(cloth){
      float thread=dot(sin(st*vec2(1080.,1140.)),vec2(.022));
      float fabric=texture(rock,vec3(st*.67,2.)).g;
      float fibreTone=.80+thread+.19*fabric+.12*fibre.b;
      base*=fibreTone;
    }else base*=.73+.46*fibre.b;
  }
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  vec2 u=dFdx(st),v=dFdy(st);
  vec3 rx=cross(dy,n),ry=cross(n,dx),a=rx*u.x+ry*v.x,b=rx*u.y+ry*v.y;
  float inv=inversesqrt(max(1e-16,max(dot(a,a),dot(b,b))));
  vec2 grit=fibre.rg-.502;
  n=normalize(n+(timber?1.23:metal?.31:.22)*inv*(a*grit.x-b*grit.y));
  float nl=max(0.,dot(n,L)),facing=max(0.,dot(n,V));
  float edge=pow(1.-min(1.,facing),3.),visibility=shade(pos+n*.005,nl);
  float sunlit=max(0.,dot(n,solar));
  float warmth=climate.y*flash,lit=warmth*(.25+1.46/(1.+.5*d2));
  float wet=rain*(1.-climate.z);
  float side=edgeX<edgeY?sign(corners.z-corners.w):sign(ends.x-ends.y);
  float rim=bevel*(.23+.66*nl)*(.26+.75*side)*(.47+.6*fibre.b);
  vec3 ambient=mix(vec3(.166,.21,.32),vec3(.56,.61,.69),day);
  vec3 fire=vec3(1.17,.695,.357);
  vec3 sky=ambient*(.68+.29*n.z)+vec3(1.02,.87,.64)*climate.x*(.16+.57*sunlit);
  vec3 gold=fire*(lit*(.11+.87*nl)*visibility+.18*warmth);
  float occl=.45+.55*smoothstep(.0,.35,pos.z);
  vec3 c=base*(sky+gold)*occl;
  vec3 H=normalize(V+L);
  float hotspot=pow(max(dot(n,H),0.),7.+65.*gloss);
  vec3 r=mix(vec3(1.),base*1.3,metal?.58:.05);
  c+=fire*visibility*lit*((spec+wet*.15)*hotspot*r+rim*(metal?.21:.094));
  c+=vec3(.53,.67,.94)*edge*(.038+wet*.047+spec*.165);
  c+=sky*rim*(.08+spec*.29);
  c=mix(c,fog,air);
  c*=mix(1.,power*t*t*(2.5-1.5*t),dusk);
  if(!crypt)c+=dusk*(vec3(.004,.008,.019)+base*.009);
  if(scatter.y>0.&&t<.62)c+=scatter*texture(nightDust,addr).r*(1.-smoothstep(0.,.62,t));
  outColor=vec4(printLight(c,dusk*.58),1.);
}`;
const terrainFrag=`uniform sampler2D wallPaint,surface,terrain;
uniform vec4 skyPorts[4],skyBounds;
// A restrained, local sky fill for open doors and unboarded windows.
// Only modulates already visible surfaces of this room, never reveals
// the far side of a door, nor adds any light in an unlit crypt.
float skyBounce(vec3 p,vec3 n){
  float fill=0.;
  for(int i=0;i<4;++i){
    vec3 delta=skyPorts[i].xyz-p;
    float d2=dot(delta,delta);
    float face=.62+.38*dot(n,delta)*inversesqrt(.001+d2);
    fill+=skyPorts[i].w*face/(.75+.36*d2);
  }
  return min(1.,fill*1.58);
}
float rainRing(vec2 p){
  vec2 cell=floor(p);
  vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
  float age=fract(.89*windTime+seed.z);
  float r=length(fract(p)-.5-(seed.xy-.5)*.24);
  float crest=abs(r-.34*age);
  return (1.-smoothstep(.0,.024,crest))*(1.-age)*smoothstep(.01,.08,age);
}
out vec4 outColor;
void main(){
  vec2 uv=vec2(gl_FragCoord.x*pixel.x,1.-gl_FragCoord.y*pixel.y);
  ivec2 wh=textureSize(solidQ,0);
  ivec2 at=clamp(ivec2(uv*vec2(wh)),ivec2(0),wh-1);
  vec3 src=texture(wallPaint,uv).rgb;
  int code=int(texelFetch(surface,at,0).r*255.+.5);
  vec3 raw=printLight(src,dusk*.69);
  outColor=vec4(raw,1.);
  bool trim=code>=128;
  code=code&127;
  if(code==0||(!trim&&texelFetch(solidQ,at,0).r>0.)||max(max(src.g,src.r),src.b)<.022)return;
  bool indoors=code>=64;
  code=code&63;
  bool wall=code>=16,axis=code>=32;
  int kind=code&15;
  bool ceiling=!wall&&(kind==9||kind==11);
  float s=(2.*uv.x-1.)/lens.x,z=(1.-uv.y*2.-lens.z)/lens.y;
  vec2 ray=camera.zw+s*vec2(-camera.w,camera.z);
  vec3 N,U,V;
  float d;
  if(wall){
    float base=1./max(.001,trim?texelFetch(solidQ,at,0).r:texelFetch(wallQ,ivec2(at.x,0),0).r);
    float slot=(2.*(float(at.x)+.5)/float(wh.x)-1.)/lens.x;
    vec2 exact=camera.zw+slot*vec2(-camera.w,camera.z);
    // The cached ray hits an integer wall plane. Intersect that same
    // plane per display pixel to remove stepping while the player turns.
    d=base*(axis?exact.y/ray.y:exact.x/ray.x);
    N=axis?vec3(0.,-sign(ray.y),0.):vec3(-sign(ray.x),0.,0.);
    V=vec3(0.,0.,1.);U=cross(V,N);
  }else{
    d=((ceiling?2.48:0.)-lens.w)/z;
    N=vec3(0.,0.,ceiling?-1.:1.);U=vec3(1.,0.,0.);V=cross(N,U);
  }
  if(d<=0.||d>19.)return;
  vec3 p=vec3(camera.xy,lens.w)+vec3(ray,z)*d;
  vec3 view=normalize(-vec3(ray,z));
  float t=pocket(p),nlod=max(0.,log2(d*.63));
  float near=1.-smoothstep(5.,16.,d);
  float f=near*clamp(1.-(d-1.8)*mist,0.,1.);
  float focus=mix(.96,smoothstep(.01,.65,t),dusk)*f;
  if(focus<.003)return;
  float water=crypt?.52+rain*.46:indoors||ceiling?0.:rain;
  vec2 st=vec2(dot(p,U),-dot(p,V));
  // RGBA weights are road, green cover, sandy soil and coast. Disturb
  // only the weight field, never the actual obstruction or player's feet.
  bool soil=!wall&&!indoors&&(kind<=4||kind==12||kind==13);
  vec2 earthUV=(p.xy-floor(camera.xy)+vec2(32.))/64.;
  vec3 windblown=textureLod(rock,vec3(st*.18,8.),2.+nlod).rgb;
  vec2 fleck=textureLod(bump,vec3(st*.476,5.),2.+nlod).rg-.5;
  vec2 warp=.11*sin(p.xy*vec2(4.5,3.1)+p.yx*vec2(2.9,3.7))+2.1*fleck;
  vec4 areas=texture(terrain,earthUV+warp/64.);
  // The shore is a single field across both materials. Keep the large
  // bends in phase with the map and the software pass. Small wind ripples
  // change the reflected sky, never the actual bank or its collision.
  float bank=0.;
  if(soil){
    vec2 bend=vec2(.122*sin(p.x*2.17+p.y*3.52)+.053*sin(p.x*7.1-p.y*6.2),
                   .128*cos(p.y*2.04-p.x*2.83)+.062*sin(p.y*6.7+p.x*5.1));
    bank=texture(terrain,earthUV+bend/64.).a;
    soil=bank<.86;
  }
  float grit=(windblown.r-.63)*.82;
  float road=soil?smoothstep(.28,.75,areas.r+grit):0.;
  float plant=soil?smoothstep(.15,.86,areas.g+grit):0.;
  float pale=soil?smoothstep(.25,.86,areas.b-grit):0.;
  float layer=0.,freq=.48,mixing=1.,relief=1.,glaze=.14;
  vec3 mean=vec3(.47,.43,.35);
  if(soil){
    // One uninterrupted basis for both sides of an old road.
    layer=0.;freq=.48;
  }else if(wall){
    if(kind==1&&p.z>.57){
      layer=2.;freq=.295;mean=vec3(.58,.51,.44);mixing=.93;
      relief=.72;water*=.52;
    }else if(kind==1||kind==2){
      layer=1.;freq=kind==1?.64:.41;mean=vec3(.65,.59,.50);
      mixing=1.03;relief=.88;
    }else{
      layer=3.;freq=.57;mean=vec3(.31,.26,.23);mixing=.73;relief=.88;
      water*=.4;
    }
  }else if(kind==2||kind==3||kind==4||kind==12){
    layer=kind==2?5.:kind==3?4.:8.;
    vec3 m=kind==2?vec3(.57,.53,.36):kind==3?vec3(.51,.37,.23):vec3(.62,.5,.4);
    freq=kind==2?.37:kind==3?.34:.53;
    mean=m;mixing=.83;relief=.73;glaze=.03;water*=.33;
  }else if(kind==6||kind==9){
    layer=3.;freq=.59;mean=vec3(.31,.26,.23);mixing=.91;relief=.83;water=0.;
  }else if(kind==7||kind==8||kind==11){
    layer=kind==11?7.:6.;freq=kind==11?.34:.51;
    mean=kind==11?vec3(.48,.32,.19):vec3(.56,.5,.395);mixing=.95;glaze=.3;
  }else if(kind==10){
    return;
  }else if(kind==5){
    freq=.45;mixing=.78;
  }
  float lod=max(0.,log2(max(.01,d*freq*1.74))-.44);
  float nv=max(.01,dot(view,N));
  lod+=.55*clamp(-log2(nv),0.,3.);
  vec2 q=st*freq;
  if(wall){
    // Choose a different stretch of masonry on each wall plane. Use the
    // plane itself (not the visible tile or screen column) to keep stones
    // continuous through a pan and between adjoining pieces of plaster.
    float plane=floor(dot(N.xy,p.xy)+.5);
    float offset=fract(plane*.618034+N.y*.317+N.x*.107);
    q.x+=offset;
    if(kind==1&&p.z>.57)q.y+=.19*fract(plane*.283+offset);
  }
  // Sample in surface coordinates so joints do not swim under camera
  // movement. Limit parallax near grazing angles and door thresholds.
  vec2 incline=vec2(dot(view,U),-dot(view,V))/(.43+nv);
  float z0=textureLod(bump,vec3(q,layer),lod).b;
  q+=incline*(z0-.52)*relief*.016;
  vec3 stone=textureLod(rock,vec3(q,layer),lod).rgb;
  vec3 b=textureLod(bump,vec3(q,layer),lod).rgb;
  if(soil&&road<.999){
    vec2 uv1=st*.312,uv2=vec2(st.y,-st.x)*.385;
    vec3 green=textureLod(rock,vec3(uv1,5.),lod).rgb;
    vec3 loam=textureLod(rock,vec3(uv2,4.),lod).rgb;
    vec3 earth=textureLod(rock,vec3(uv1*1.31,8.),lod).rgb;
    vec3 gn=textureLod(bump,vec3(uv1,5.),lod).rgb;
    vec3 dn=textureLod(bump,vec3(uv2,4.),lod).rgb;
    vec3 en=textureLod(bump,vec3(uv1*1.31,8.),lod).rgb;
    float dry=clamp(.64+.36*pale+2.*grit,0.,1.);
    vec3 dirt=mix(loam*vec3(.87,.98,1.12),earth*(.84+pale*.34),dry);
    vec3 turf=mix(dirt,green*vec3(.80,.84,.78),plant);
    stone=mix(turf,stone,road);
    dn.xy=vec2(1.-dn.y,dn.x);
    b=mix(mix(mix(dn,en,dry),gn,plant),b,road);
    glaze=mix(.024,glaze,road);
    water*=.33+.67*road;
    relief*=.64+.36*road;
  }
  vec2 slopes=(b.rg-.502)*2.5;
  vec3 drift=textureLod(rock,vec3(st*.114+vec2(.183,.02),8.),nlod+3.1).rgb;
  float patchwork=(luminance(drift)-.52)*1.85;
  float wet=water*smoothstep(-.16,.28,.65-b.b+patchwork*2.65);
  float sheen=wall?water*.42:wet;
  vec3 n=normalize(N+relief*(1.-.61*sheen)*(slopes.x*U+slopes.y*V));
  vec3 to=toward(p);
  float dist2=dot(to,to);
  vec3 L=to*inversesqrt(.0001+dist2);
  float dotL=max(0.,dot(L,n)),nl=max(0.,dot(N,L));
  float vis=shade(p,nl);
  float lit=(lamp.w>0.||hearth.w>0.)?flash*smoothstep(.015,.72,t):0.;
  vec3 H=normalize(view+L);
  float glint=max(0.,dot(n,H)),refl=pow(1.-nv,3.);
  vec3 albedo=clamp(stone/mean,vec3(.21),vec3(1.85));
  vec3 diffuse=mix(vec3(1.),albedo,mixing)*(1.+clamp(patchwork,-.20,.13));
  diffuse*=.80+.28*smoothstep(.02,.86,b.b);
  diffuse*=1.-water*.16-sheen*.16;
  float moon=mix(.88+.16*n.z,.88+.24*max(0.,dot(n,solar)),day);
  float key=.59+.47*dotL+.50*(dotL-nl);
  // A torch radiates in all directions. The falloff is in metres from
  // the wick, so orbiting the shoulder never steers a beam across a wall.
  float spread=.75+.48/(1.+.18*dist2);
  float warmth=clamp(lit*(1.-day*.7),0.,1.);
  float shape=mix(moon,key*spread*mix(.25,1.,vis),warmth);
  vec3 tone=mix(vec3(.88,1.,1.12),vec3(1.15,1.01,.86),clamp(dotL*spread*vis*1.3,0.,1.));
  if(indoors&&!trim&&d<7.&&kind!=10){
    // Restore local contrast lost to the adaptive ray buffer. Limit both
    // sides of the correction at a high-contrast edge (e.g. a door jamb).
    vec2 stepUV=vec2(.87)/vec2(wh);
    vec3 border=textureLod(wallPaint,uv+vec2(stepUV.x,0.),0.).rgb+
                textureLod(wallPaint,uv-vec2(stepUV.x,0.),0.).rgb+
                textureLod(wallPaint,uv+vec2(0.,stepUV.y),0.).rgb+
                textureLod(wallPaint,uv-vec2(0.,stepUV.y),0.).rgb;
    vec3 detail=src-.25*border;
    float limit=min(.032,luminance(src)*.12);
    src+=clamp(.53*detail,vec3(-limit),vec3(limit))*(1.-smoothstep(3.,7.,d));
  }
  vec3 c=src*diffuse*max(.11,shape)*mix(vec3(1.),tone,warmth);
  c*=1.-warmth*(wall?.21:.05);
  if(wall){
    // Mottled damp rises a little way from the footing.
    float stain=.26*(1.-smoothstep(.0,max(.18,.51+patchwork+fleck.y*.32),p.z));
    c*=.94-stain;
    if(indoors)c*=1.-.23*smoothstep(2.11,2.5,p.z+fleck.x*.11);
  }
  if(indoors&&!crypt&&day>.09&&all(greaterThanEqual(p.xy,skyBounds.xy))&&all(lessThanEqual(p.xy,skyBounds.zw))){
    float sky=skyBounce(p,n);
    float bounce=smoothstep(.09,.53,day)*(1.-.69*warmth);
    // The doorway reads cooler than the oil flame and the ceiling
    // receives only the indirect component. Preserve direct sun stripes.
    vec3 shade=ceiling?vec3(.61,.64,.69):vec3(.71,.77,.84);
    float direct=smoothstep(.67,1.,luminance(src));
    vec3 ambient=mix(shade,vec3(1.09,1.15,1.21),sky);
    c*=mix(vec3(1.),ambient,bounce*(1.-.69*direct));
  }
  // Low ridges catch an elongated grazing reflection. Rain collects in
  // the depressions, never on the ceiling of a dry room.
  float spec=(glaze+water*.13+sheen*.63)*pow(glint,mix(14.,65.,sheen));
  if(water>.03&&!wall){
    float stripe=abs(dot(normalize(to.xy+vec2(.001)),vec2(-camera.w,camera.z)));
    float smear=1.-smoothstep(0.,.11+.28*wet,stripe+slopes.x*.24);
    float strike=rainRing(p.xy*1.72)*.22*rain;
    spec+=smear*wet*(.22+refl*.83)*(.31+b.b);
    // A broad, cool sky reflection between individual warm highlights.
    float poolEdge=smoothstep(.14,.59,wet)*(1.-smoothstep(.81,1.,nv));
    float strip=1.-smoothstep(.025,.29,stripe+.082*slopes.y);
    float glow=(.18+.34*b.b)*strip*step(.1,lit)*vis;
    c+=(vec3(.27,.43,.59)*(.14+refl*.52+strike)+vec3(1.,.54,.17)*glow)*poolEdge;
    c+=vec3(.32,.4,.5)*strike*wet;
  }
  float exposure=smoothstep(.006,.15,luminance(src));
  c+=vec3(1.,.63,.27)*(2.*spec*lit*vis/(1.+.42*dist2))*exposure;
  c+=vec3(.15,.245,.34)*sheen*(refl+.06)*exposure*(.23+.67*day);
  if(bank>.01){
    vec3 pebble=textureLod(rock,vec3(st*.83,8.),lod+.18).rgb;
    float sandgrain=clamp((luminance(pebble)-.54)*.26,-.067,.061);
    float rim=bank+sandgrain+.022*sin(p.x*31.+p.y*17.);
    float waterline=smoothstep(.407,.573,rim);
    float shallows=1.-smoothstep(.50,.94,bank);
    float damp=smoothstep(.22,.49,rim);
    vec3 silt=src*pebble*vec3(1.99,1.89,1.76)*mix(1.25,.56,damp);
    silt+=vec3(.078,.052,.021)*damp*lit*vis;
    c=mix(c,silt,smoothstep(.035,.39,bank)*.91);
    if(waterline>.0){
      float clock=windTime;
      vec2 flow=vec2(.24*st.x+.094*st.y,1.07*st.y-.16*st.x);
      vec2 sw=textureLod(bump,vec3(flow+vec2(.046,.19)*clock,5.),lod+.88).rg-.502;
      vec2 crosswave=textureLod(bump,vec3(flow.yx*vec2(.60,1.75)-vec2(.11,.028)*clock,8.),lod+1.4).gr-.502;
      vec2 phase=vec2(3.13*p.x+7.75*p.y,12.67*p.y-1.72*p.x)+vec2(1.35,-1.82)*clock;
      vec2 drift=.064*sin(phase+sw*3.)+sw*.89+crosswave*.93;
      vec3 W=normalize(vec3(drift.x*.63,drift.y,1.));
      float fres=pow(1.-clamp(dot(view,W),.0,1.),3.);
      float sky=clamp(.32+fres*.86+dot(W.xy,view.xy)*1.26,.03,1.);
      float flick=pow(max(0.,dot(W,H)),64.)*lit*vis;
      float sun=pow(max(.0,dot(W,normalize(view+solar))),148.)*day;
      float ring=rain*.36*rainRing(p.xy*1.56);
      vec3 bottom=mix(vec3(.16,.52,.63),vec3(.51,.76,.80)*(.71+.75*pebble),shallows);
      bottom*=mix(.64,.95,day);
      vec3 creek=src*bottom*mix(.91,.57,sky);
      creek+=vec3(.25,.39,.52)*sky*mix(.30,1.08,day)+vec3(.41,.62,.69)*ring;
      // Reflect a low flame in broken patches. The warm glints stay
      // under the hand, not at a constant screen position.
      float alignment=abs(dot(normalize(to.xy+vec2(.0001)),vec2(-camera.w,camera.z)));
      float firePath=1.-smoothstep(.04,.58,alignment+abs(.67*drift.x));
      float chop=clamp(.46+drift.y*3.65+sw.x*3.5,0.,1.);
      creek+=vec3(1.,.51,.16)*lit*vis*(.13+.69*firePath*chop*chop)/(1.+.37*dist2);
      creek+=vec3(1.,.77,.44)*(.84*sun+flick*1.75/(1.+dist2*.36));
      // A thin, broken meniscus over darker pebbles at the waterline.
      float edge=1.-smoothstep(.0,.037,abs(rim-.492+.014*sin(phase.y)));
      c=mix(c,creek*exposure,waterline);
      c+=vec3(.29,.31,.30)*edge*max(.0,.49+2.6*sandgrain+drift.y)*exposure*mix(.42,1.,day);
    }
  }
  c*=mix(1.,.90+.12*smoothstep(.13,1.18,p.z),float(wall));
  c=printLight(c,dusk*.68);
  c=min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,vec3(0.))*3.55));
  outColor.rgb=mix(raw,c,focus);
}`;
const fullScreen=`#version 300 es
void main(){
  vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(xy*2.-1.,0.,1.);
}`;
const empty=`#version 300 es
precision highp float;
void main(){}`;
const root=[1,0,0,0,0,1,0,0,0,0,1,0];
const folded=[0,0,0,0,0,0,0,0,0,0,0,-100];
const pieces=["","lid","parcel0","parcel1","parcel2"];
// Only rigid meshes with no fire sprites or special clipping. Their old
// software path remains in use until both texture sets have been uploaded.
const detailIDs=/^(?:casket[0-2](?:Case|Vault|Open)|waxNote|waxPost|wardCamp|wardEmpty|chest|open|holy|cavebox|wchest|stall[012]|bench\/.+|fence|barrel|basket|dry|clayAlarm|clayShards|supplyRoll|gateWood|wardKey|slingStone|stool|cart|crate|site\d+)$/;
function create(gl,actorVertex){
  const instances=[],meshes=new WeakMap(),joints=new Float32Array(60);
  let stats={ready:false,props:0,casters:0,shadow:false},size=512;
  let rock,bump;
  function link(v,f){
    const p=gl.createProgram(),u={};
    for(const [kind,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s)
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(p,i).name;
      u[name.split("[")[0]]=gl.getUniformLocation(p,name)
    }
    gl.useProgram(p);
    for(const [k,i] of Object.entries({solidQ:2,wallQ:3,nightDust:4,wallPaint:5,surface:6,rock:7,bump:8,shadeMap:9,terrain:10})){
      if(u[k])gl.uniform1i(u[k],i)
    }
    return {p,u}
  }
  const background=link(fullScreen,common+terrainFrag);
  const prop=link(common+objectVert,common+objectFrag);
  const silhouette=link(common+objectVert,empty);
  const people=link(actorVertex,empty);
  const D=gl.TEXTURE_2D,A=gl.TEXTURE_2D_ARRAY;
  function bind(t,index){
    gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(t.dim,t)
  }
  function texture(i,dim=D,filter=gl.NEAREST){
    const t=gl.createTexture();t.dim=dim;
    bind(t,i);
    const edge=dim===A?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(dim,gl.TEXTURE_WRAP_S,edge);gl.texParameteri(dim,gl.TEXTURE_WRAP_T,edge);
    gl.texParameteri(dim,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(dim,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?gl.NEAREST:gl.LINEAR);
    return t
  }
  const scene=texture(5,D,gl.LINEAR),mask=texture(6),land=texture(10,D,gl.LINEAR);
  const depth=texture(9,D,gl.LINEAR);
  gl.texImage2D(D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  const frame=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const canCast=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  if(!canCast)throw Error("Shadow target unavailable");
  function atlas(img,unit){
    const n=img.naturalWidth/3;
    if(!Number.isInteger(n)||n<64||img.naturalHeight!==3*n)throw Error("Invalid material atlas");
    const tile=document.createElement("canvas");tile.width=tile.height=n;
    const q=tile.getContext("2d",{alpha:false,willReadFrequently:true});
    const t=texture(unit,A,gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage3D(A,1+Math.floor(Math.log2(n)),gl.RGBA8,n,n,9);
    // Each scan wraps and downsamples by itself. No boundary can sample
    // the texture in the adjacent atlas cell, even on the last mip.
    for(let k=0;k<9;k++){
      q.drawImage(img,k%3*n,Math.floor(k/3)*n,n,n,0,0,n,n);
      gl.texSubImage3D(A,0,0,0,k,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,q.getImageData(0,0,n,n).data)
    }
    gl.generateMipmap(A);
    tile.width=tile.height=1;
    return t
  }
  function upload(colors,relief){
    if(stats.ready)return;
    rock=atlas(colors,7);bump=atlas(relief,8);
    gl.activeTexture(gl.TEXTURE0);
    stats.ready=true
  }
  function stream(i,t,w,h,content,rgba){
    bind(t,i);
    const fmt=rgba?gl.RGBA:gl.RED;
    if(t.w!==w||t.h!==h){
      gl.texImage2D(D,0,rgba?gl.RGBA8:gl.R8,w,h,0,fmt,gl.UNSIGNED_BYTE,content);
      t.w=w;t.h=h
    }else gl.texSubImage2D(D,0,0,0,w,h,fmt,gl.UNSIGNED_BYTE,content)
  }
  function buffer(m){
    if(meshes.has(m))return meshes.get(m);
    const out=[];
    for(const face of m.faces){
      const {col,tex,edge,axis,p}=face;
      const r=(col&255)/255,g=((col>>>8)&255)/255,b=((col>>>16)&255)/255;
      const slot=pieces.indexOf(p[0].bone);
      if(slot<0||tex===5){meshes.set(m,null);return null}
      const along=tex===2||tex===1&&edge&&(edge[1]-edge[0]<edge[3]-edge[2]);
      for(let i=2;i<p.length;i++)for(const v of [p[0],p[i-1],p[i]]){
        const u=axis===0?v.by:v.bx,t=axis===2?v.by:v.bz;
        out.push(v.bx,v.by,v.bz,face.ax,face.ay,face.az,r,g,b,
          along?u:t,along?-t:u,edge?u-edge[0]:1,edge?edge[1]-u:1,tex,slot,
          edge?t-edge[2]:1,edge?edge[3]-t:1)
      }
    }
    const vao=gl.createVertexArray(),vbo=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);
    for(const [idx,count,start] of [[0,3,0],[1,3,3],[2,3,6],[3,4,9],[4,2,13],[5,2,15]]){
      gl.enableVertexAttribArray(idx);gl.vertexAttribPointer(idx,count,gl.FLOAT,false,68,start*4)
    }
    gl.bindVertexArray(null);
    const value={vao,count:out.length/17};
    meshes.set(m,value);return value
  }
  function accept(obj,exposure,lit,indoors){
    if(!stats.ready||!detailIDs.test(obj.id))return false;
    const part=buffer(obj.mesh);
    if(!part)return false;
    instances.push({obj,part,exposure,lit,indoors});
    return true
  }
  function castOrDraw(which,opt,casting){
    const u=which.u;
    const {air:a,lamp,wick}=opt;
    gl.useProgram(which.p);
    gl.uniform4fv(u.camera,opt.camera);
    if(u.lens)gl.uniform4fv(u.lens,opt.lens);
    if(u.wick)gl.uniform3fv(u.wick,wick);
    if(u.skyPorts){
      if(a.skyPorts){
        gl.uniform4fv(u.skyPorts,a.skyPorts);gl.uniform4fv(u.skyBounds,a.skyBounds)
      }else gl.uniform4f(u.skyBounds,1,1,-1,-1)
    }
    if(u.day){
      gl.uniform2f(u.pixel,1/gl.canvas.width,1/gl.canvas.height);
      gl.uniform4fv(u.lamp,lamp);gl.uniform4fv(u.hearth,opt.hearth||[0,0,0,0]);
      gl.uniform1f(u.day,a.day);gl.uniform1f(u.dusk,a.gloom);
      gl.uniform1f(u.flash,a.flicker);gl.uniform1f(u.mist,a.mist);
      gl.uniform1f(u.pool,a.reach);gl.uniform1f(u.power,a.nightPower);
      gl.uniform1f(u.rain,a.wet);gl.uniform1i(u.casting,stats.shadow);
      gl.uniform1i(u.crypt,!!a.cave);
      if(u.windTime)gl.uniform1f(u.windTime,opt.time);
      if(u.scatter)gl.uniform3fv(u.scatter,a.scatter||[0,0,0]);
      if(u.fog)gl.uniform3f(u.fog,a.r/255,a.g/255,a.b/255);
      const length=Math.hypot(a.sunX,a.sunY,a.elevation)||1;
      gl.uniform3f(u.solar,a.sunX/length,a.sunY/length,a.elevation/length)
    }
    if(which===background)return;
    gl.uniform1i(u.pass,casting?1:0);
    for(const {obj,part,exposure,lit,indoors} of instances){
      const p=obj.pose,b=obj.bones;
      if(casting&&Math.hypot(p.x-wick[0],p.y-wick[1])>a.reach+1.9)continue;
      if(casting)stats.casters++;
      for(let i=0;i<5;i++)joints.set(b?.[pieces[i]]||(i>1?folded:root),i*12);
      gl.uniform4fv(u.joints,joints);
      gl.uniform4f(u.pose,p.x,p.y,p.fx,p.fy);
      if(!casting)gl.uniform3f(u.climate,exposure,lit,+indoors);
      gl.bindVertexArray(part.vao);
      gl.drawArrays(gl.TRIANGLES,0,part.count)
    }
    gl.bindVertexArray(null)
  }
  function paint(r,opt,castActors){
    const a=opt.air;
    const active=!!(opt.lamp[3]&&a.gloom>.02);
    stats={ready:true,props:instances.length,casters:0,shadow:active};
    gl.disable(gl.BLEND);
    if(active){
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.25,1.25);
      castOrDraw(silhouette,opt,true);
      const {u,p}=people;
      gl.useProgram(p);
      gl.uniform1i(u.iso,false);
      gl.uniform4f(u.camera,opt.wick[0],opt.wick[1],opt.camera[2],opt.camera[3]);
      gl.uniform4f(u.lens,.37,.45,0,opt.wick[2]);
      stats.casters+=castActors(u,opt);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height)
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    stream(5,scene,r.w,r.h,r.main.im.data,true);
    stream(6,mask,r.w,r.h,r.surf,false);
    stream(10,land,64,64,r.soil,true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    bind(rock,7);bind(bump,8);bind(depth,9);
    gl.disable(gl.DEPTH_TEST);
    castOrDraw(background,opt,false);
    gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    if(opt.under)opt.under();
    if(instances.length)castOrDraw(prop,opt,false)
  }
  return {begin:()=>{instances.length=0},accept,upload,paint,info:()=>stats,ready:()=>stats.ready}
}
window.SVRelief=create;
})();
