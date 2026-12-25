// The light of the playground, worked out by the graphics card.
// The game paints its picture on the plain canvas as before. This lays that
// picture on a second canvas and adds what paint cannot do: light that falls
// on the ground and on whoever stands near, fire and smoke that move like
// fire and smoke, a glow around what is hot, and air that trembles when
// something bursts. Words and numbers go on a third canvas above it all, so
// they can always be read. Without WebGL 2 nothing here is used and the
// games draw their simpler effects.
//   const L=PlayLight.create(view,glCanvas,topCanvas)
//   L.begin(w,h,dpr)  ... L.at(c) then L.put(...), L.lamp(...) ... L.end(mood)
//   const air=L.air(600); air.emit({...}); air.tick(dt); air.draw(c)
globalThis.PlayLight=(()=>{
 'use strict';
 const GLOW=0,FIREBALL=1,SMOKE=2,STREAK=3,RING=4,GLINT=5,BEAM=6,BOLT=7,SHARD=8,SIGIL=9,VORTEX=10,FLAME=11,BLAST=12,RAYS=13,SLASH=14,FRONT=15,BOKEH=16,MOTE=17,FIELD=18,COMET=19,FORM=20,POP=21,RIBBON=22,WAVE=23,SWIRL=24,BUBBLE=25,PUFF=26,BLAZE=27;
 const KIND=Object.freeze({GLOW,FIREBALL,SMOKE,STREAK,RING,GLINT,BEAM,BOLT,SHARD,SIGIL,VORTEX,FLAME,BLAST,RAYS,SLASH,FRONT,BOKEH,MOTE,FIELD,COMET,FORM,POP,RIBBON,WAVE,SWIRL,BUBBLE,PUFF,BLAZE,BEAD:28,PANE:29});
 const SIZE=13,MOST=1400,LAMPS=160;
 const VS=`#version 300 es
 layout(location=0) in vec2 q;layout(location=1) in vec4 box;layout(location=2) in vec4 how;layout(location=3) in vec4 tint;layout(location=4) in float seed;
 uniform vec2 screen;out vec2 p;out vec2 size;flat out vec3 o;out vec4 col;
 void main(){float s=sin(how.x),c=cos(how.x);vec2 d=q*box.zw;d=vec2(d.x*c-d.y*s,d.x*s+d.y*c);vec2 z=(box.xy+d)/screen*2.-1.;gl_Position=vec4(z.x,-z.y,0.,1.);p=q;size=box.zw;o=vec3(how.y,how.z,seed);col=vec4(tint.rgb,tint.a*how.w);}`;
 // p: -1..1 over the piece, y down. o: kind, how far its life has gone, seed.
 const FS=`#version 300 es
 precision highp float;in vec2 p;in vec2 size;flat in vec3 o;in vec4 col;uniform float t;uniform sampler2D N;out vec4 f;
 float n(vec2 x){return texture(N,x).r;}
 float fbm(vec2 x){return texture(N,x).r*.6+texture(N,x*2.03+.37).g*.4;}
 // from ember to white heat, in any hue
 vec3 heat(vec3 c,float k){k=max(k,0.);vec3 deep=c*c*.75;vec3 a=mix(deep*smoothstep(0.,.35,k),c*1.05,smoothstep(.22,.55,k));a=mix(a,mix(c,vec3(1.,.95,.72),.62)*1.15,smoothstep(.5,.85,k));return mix(a,vec3(1.18,1.14,1.04),smoothstep(.82,1.15,k));}
 // Clear shapes with a soft edge: a dark rim, their own colour, a light heart.
 vec3 deep(vec3 c){return c*c*vec3(.95,.72,.86);}vec3 pale(vec3 c,float k){return mix(c,vec3(1.,.985,.93),k);}
 float d2(vec2 v){return dot(v,v);}
 float form(int w,vec2 p){
  if(w==0){vec2 q=vec2(abs(p.x),-p.y)*.62+vec2(0.,.56);return (q.y+q.x>1.?sqrt(d2(q-vec2(.25,.75)))-.35355:sqrt(min(d2(q-vec2(0.,1.)),d2(q-.5*max(q.x+q.y,0.))))*sign(q.x-q.y))/.62;}
  if(w==1){vec2 q=vec2(abs(p.x),-p.y);const vec2 a=vec2(.809,-.588),b=vec2(-.809,-.588);q-=2.*max(dot(a,q),0.)*a;q-=2.*max(dot(b,q),0.)*b;q.x=abs(q.x);q.y-=.80;vec2 e=.50*vec2(.588,.809)-vec2(0.,1.);float h=clamp(dot(q,e)/dot(e,e),0.,.80);return length(q-e*h)*sign(q.y*e.x-q.x*e.y)-.10;}
  if(w==2){float a=atan(p.y,p.x),r=length(p);a=abs(mod(a+.5236,1.0472)-.5236);vec2 q=r*vec2(cos(a),sin(a));float d=max(q.y-.055,q.x-.88);for(int i=0;i<2;i++){vec2 e=q-vec2(.36+.26*float(i),0.);vec2 g=vec2(.5,.866);float h=clamp(dot(e,g),0.,.30-.08*float(i));d=min(d,length(e-g*h)-.05);}return min(d,r-.17);}
  if(w==3){float y=p.y*1.04;float b=.46*(1.-y*y)*(1.+.25*y);return (abs(p.x-.12*(1.-y*y))-b)*.8;}
  if(w==4){vec2 q=p-vec2(-.26,.56);q=vec2(q.x*.92+q.y*.38,q.y*.92-q.x*.38);float d=length(q*vec2(1.,1.35))-.32;d=min(d,max(abs(p.x-.04)-.07,abs(p.y+.12)-.70));vec2 g=p-vec2(.30,-.56+.28*(p.x-.04));return min(d,max(abs(g.x)-.32,abs(g.y)-.16));}
  float y=p.y;float b=.34*(1.-y*y)*(1.2-.5*y);float d=abs(p.x-.10*(1.-y*y))-b;return max(d,.5*(.09-abs(fract(y*3.2+abs(p.x)*1.4)-.5))*step(.10,abs(p.x-.10*(1.-y*y)))-.02);
 }
 vec3 bow(float h){h=clamp(h,0.,1.)*5.;vec3 a=vec3(1.,.50,.66),b=vec3(1.,.72,.44),d=vec3(1.,.92,.50),e=vec3(.54,.92,.66),g=vec3(.48,.78,1.),i=vec3(.74,.60,1.);
  return h<1.?mix(a,b,h):h<2.?mix(b,d,h-1.):h<3.?mix(d,e,h-2.):h<4.?mix(e,g,h-3.):mix(g,i,h-4.);}
 void main(){
  int K=int(o.x+.5);float k=o.y,s=o.z,A=col.a,r=length(p);vec3 c=col.rgb;f=vec4(0.);
  if(K==0){float g=max(0.,1.-r);g=g*g*(.35+.65*g);f=vec4(c*g,g*.10)*A;}
  else if(K==1){ // head at -y, tail at +y
   float v=(p.y+1.)*.5;float w=v<.24?sqrt(max(0.,1.-pow(1.-v/.24,2.))):pow(max(0.,1.-(v-.24)/.76),.72);
   float m=fbm(vec2(p.x*.24+s,v*.42-t*1.15+s*3.)),m2=fbm(vec2(p.x*.5+s*2.,v*.8-t*1.9));
   float x=abs(p.x+(m-.5)*v*1.5)/max(w*.80,.001);float body=1.-x+(m-.5)*1.5*v+(m2-.5)*.7*v;body*=smoothstep(1.02,.70,v+(1.-m)*.32);
   float core=smoothstep(.62,.0,length(vec2(p.x*1.3,(v-.24)*3.1)));float h=clamp(body*.95,0.,1.)*(1.-v*.42)+core*.62;float a=smoothstep(.04,.30,body);
   f=vec4(heat(c,h)*a,a*.92)*A;}
  else if(K==2){float m=fbm(p*.17+vec2(s,s*1.7)+vec2(0.,t*.03)),m2=fbm(p*.33+vec2(s*2.3,s)-vec2(t*.02,0.));
   float d=r+(m-.5)*.9;float a=smoothstep(.98,.42,d)*smoothstep(k*1.1-.3,k*1.1+.18,m2*.8+.2);
   vec2 e=vec2(-.02,-.03);float q=smoothstep(.35,.85,dot(c,vec3(.33)));float lit=clamp((fbm(p*.17+vec2(s,s*1.7)+vec2(0.,t*.03)+e)-m)*mix(5.,1.8,q)+mix(.62,.84,q)-(p.y*.28+p.x*.14)*(1.-.6*q),mix(.25,.62,q),1.15);
   f=vec4(c*lit*a,a)*A;}
  else if(K==3){float x=abs(p.x),y=p.y*.5+.5;float w=mix(1.,.12,y);float g=smoothstep(w,0.,x)*smoothstep(1.,.55,y)*smoothstep(0.,.07,y);float q=smoothstep(w*.42,0.,x)*smoothstep(.8,.1,y);f=vec4(c*g*1.1+vec3(q)*.95,min(1.,g*.55+q*.4))*A;}
  else if(K==4){float R=.90,w=mix(.26,.035,k);float m=n(vec2(atan(p.y,p.x)*.32+s,k*.3));float d=abs(r-R+(m-.5)*.05);float g=smoothstep(w,0.,d);float q=smoothstep(w*.28,0.,d);float inn=smoothstep(R,R-.55,r)*.0+smoothstep(0.,R,r)*step(r,R)*.16;f=vec4(c*(g+inn)+vec3(q*.75),g*.28+q*.3)*A*(1.-k*k);}
  else if(K==5){float a=max(0.,1.-abs(p.x)*22.*(.25+abs(p.y)))*max(0.,1.-abs(p.y)),b=max(0.,1.-abs(p.y)*22.*(.25+abs(p.x)))*max(0.,1.-abs(p.x));float g=max(0.,1.-r*1.7);float z=max(a*a,b*b)+g*g*g*1.4;f=vec4(c*z*.8+vec3(z*z*.8),z*.35)*A;}
  else if(K==6){float L=(p.y+1.)*size.y;float m=fbm(vec2(p.x*.22+s,L*.0016+t*2.1)),m2=n(vec2(p.x*.6,L*.0032+t*3.4));float x=abs(p.x+(m-.5)*.22);float g=smoothstep(1.,.15,x);float q=smoothstep(.40+.12*sin(t*50.),.10,x);float st=smoothstep(.52,.78,m2)*g;f=vec4(c*(g*.75+st*.9)+vec3(q*1.1+st*.3),min(1.,g*.45+q*.6))*A;}
  else if(K==7){float L=p.y*size.y,jt=floor(t*26.)*.173+s;float lim=smoothstep(1.,.86,abs(p.y));
   float path=((n(vec2(L*.0032+jt,.21))-.5)*1.5+(n(vec2(L*.011+jt,.63))-.5)*.62)*lim;float asp=size.x;float d=abs(p.x-path)*asp;
   float path2=path+((n(vec2(L*.006+jt*2.,.87))-.5)*1.7+.16)*lim;float d2=abs(p.x-path2)*asp;float br=smoothstep(.45,.62,n(vec2(L*.004+jt*3.,.42)));
   float w=max(1.6,asp*.055);float g=exp(-d/(w*3.2)),q=smoothstep(w*1.35,w*.35,d),g2=exp(-d2/(w*2.))*br*.6,q2=smoothstep(w*.7,w*.1,d2)*br*.8;float z=max(q,q2);
   f=vec4(c*(g*1.1+g2)+vec3(z*1.1),min(1.,g*.25+z*.8))*A;}
  else if(K==8){vec2 u=vec2(abs(p.x)*1.0,p.y);float e=u.x*1.65+abs(u.y+.12)*.98;float a=smoothstep(1.,.93,e);float face=p.x>0.?.55:1.05;face*=(p.y<-.12?1.18:.84);float edge=smoothstep(.80,.98,e)*a;float mid=smoothstep(.10,.0,abs(p.x))*a;float gl=smoothstep(.75,1.,n(p*.10+vec2(s,t*.35)));
   f=vec4((mix(c*.72,vec3(1.),.22)*face+vec3(edge*.7+mid*.35+gl*.6))*a,a*.90)*A;}
  else if(K==9){float a=atan(p.y,p.x);float z=0.;float g1=smoothstep(.030,.0,abs(r-.94)),g2=smoothstep(.018,.0,abs(r-.80)),g3=smoothstep(.022,.0,abs(r-.46));
   float run=step(.52,fract(a*24./6.2832+t*.35))*step(.835,r)*step(r,.905)*step(.35,n(vec2(floor(a*24./6.2832+t*.35)*.13+s,.3)));
   for(int i=0;i<2;i++){float b=a*3./6.2832+(i==0?t*.10:-t*.10+.5);float h=cos((fract(b)-.5)*6.2832/3.);z+=smoothstep(.022,.0,abs(r*h-.40));}z*=step(r,.80);
   float fill=smoothstep(1.,.2,r)*.20;float w=g1+g2*.8+g3*.7+run*.9+z*.8;float on=smoothstep(0.,.18,k)*(1.-smoothstep(.62,1.,k));f=vec4(c*(w+fill)+vec3(w*w*.35),w*.35)*A*on;}
  else if(K==10){ // a funnel, foot at +y
   float v=(1.-p.y)*.5;float W=mix(.14,.94,pow(v,.85));float bend=sin(v*5.-t*6.+s)*.09*(1.-v*.4);float x=(p.x+bend)/W;float ed=smoothstep(1.,.72,abs(x));float a=asin(clamp(x,-1.,1.));
   float m=fbm(vec2(a*.17-t*.95,v*.55+a*.05+s)),m2=fbm(vec2(-a*.12-t*.7+.5,v*.8+s+.3));float band=smoothstep(.40,.66,m),back=smoothstep(.45,.7,m2)*.45;float rim=smoothstep(.35,1.,abs(x));
   float z=(band*.85+back+rim*.35+.12)*ed*smoothstep(0.,.05,v)*smoothstep(1.,.86,v);f=vec4(mix(c*.62,vec3(1.),band*.55+rim*.18)*z,z*.80)*A;}
  else if(K==11){ // a standing fire, foot at +y; k: how strongly it burns
   float v=(1.-p.y)*.5;float asp=size.y/size.x;vec2 u=vec2(p.x*.30,v*.30*asp);
   float m=fbm(u*vec2(.9,.62)+vec2(s,-t*.62)),m2=fbm(u*1.7+vec2(s*2.,-t*1.05));float sway=(n(vec2(s,t*.17))-.5)*.5;
   float x=p.x+sway*v*v+(m-.5)*1.15*v;float w=(.60*sqrt(clamp(v*7.,0.,1.))*(1.-pow(v,1.25))+.04);float tong=1.-abs(x)/w;float h=tong*.85+(m2-.42)*1.35*(.25+v)-v*.55*(1.2-k*.35);
   float a=smoothstep(.02,.24,h)*smoothstep(1.,.80,v+(1.-m)*.18)*smoothstep(0.,.03,v);float hot=h*1.02+(.42-v)*.62;f=vec4(heat(c,hot)*a,a*.90)*A;}
  else if(K==12){ // a burst: white, then fire, then torn smoke
   float g=1.-pow(1.-min(1.,k*1.15),3.2);float R=.30+.62*g;float m=fbm(p*.19+vec2(s,s*1.3)-p*k*.05),m2=fbm(p*.42+vec2(s*3.,s)+vec2(0.,k*.12));
   float d=r/R+(m-.5)*1.25+(m2-.5)*.45;float a=smoothstep(1.,.62,d)*smoothstep(k*1.32-.42,k*1.32-.12,m2*.7+m*.3);float h=(1.28-d*.75)*(1.-smoothstep(.08,.72,k)*.98)+(m2-.5)*.6*(1.-k);
   float hot=smoothstep(.12,.42,h);float lit=clamp(.70-p.y*.35-p.x*.15+(m2-.5)*1.2,.25,1.1);vec3 sm=mix(vec3(.30,.26,.30),c*.55,.30)*lit;f=vec4(mix(sm,heat(c,h),hot)*a,a*mix(.72,.95,hot))*A;}
  else if(K==13){float a=atan(p.y,p.x);float m=n(vec2(a*.95+s,t*.03)),m2=n(vec2(a*2.1-s,-t*.04));float z=smoothstep(.42,.75,m*.6+m2*.4)*smoothstep(1.,.12,r)*smoothstep(.02,.2,r);f=vec4(c*z+vec3(z*z*.4),z*.12)*A;}
  else if(K==14){float a=atan(p.x,-p.y);float sw=(a+1.9)/3.8;float head=clamp(k*1.7,0.,1.);float al=smoothstep(head-.75,head,sw)*step(sw,head)*step(0.,sw)*step(sw,1.);float th=.34*sin(clamp(sw,0.,1.)*3.1416);float d=(.92-r)/max(th,.01);float g=smoothstep(0.,.10,d)*smoothstep(1.,.2,d);float q=smoothstep(.0,.06,d)*smoothstep(.34,.1,d);f=vec4(c*g+vec3(q),g*.35+q*.4)*al*A*(1.-smoothstep(.55,1.,k));}
  else if(K==15){float v=(p.y+1.)*.5;float bow=p.x*p.x*.42;v-=bow;float m=fbm(vec2(p.x*.4+s,v*.35+t*.55));float g=smoothstep(0.,.05,v)*pow(max(0.,1.-v/.58),1.6);float q=smoothstep(0.,.03,v)*smoothstep(.16,.03,v);g*=.45+m*1.15;float e=smoothstep(1.,.82,abs(p.x));f=vec4(c*g*1.1+vec3(1.,.95,.85)*q,(g*.45+q*.5))*A*e;}
  else if(K==16){float g=smoothstep(1.,1.-max(.12,k),r);f=vec4(c*g,g)*A;}
  else if(K==18){ // a wall of force between two posts
   float sc=size.x/size.y;vec2 u=vec2(p.x*sc,p.y);float ed=max(smoothstep(.90,1.,abs(p.x)),smoothstep(.86,1.,abs(p.y)));
   vec2 h=u*5.2;h.x+=mod(floor(h.y),2.)*.5;vec2 q=abs(fract(h)-.5);float cell=smoothstep(.40,.50,max(q.x,q.y));
   float m=fbm(vec2(u.x*.22+s,u.y*.20+t*.30)),m2=fbm(vec2(u.x*.5-t*.12,u.y*.13+t*.55+s));float curt=smoothstep(.42,.72,m2)*(.35+.65*(p.y*.5+.5));float sweep=smoothstep(.16,.0,abs(fract(t*.45+s)*2.6-1.3-p.y));
   float z=.20+.34*m+cell*(.16+.5*m)+curt*.55+ed*.9+sweep*.45;f=vec4(c*z*.95+vec3(ed*.35+sweep*.10),.30+.22*m+ed*.4)*A;}
  else if(K==19){ // a drop of coloured light, head at -y, its tail in ribbons
   float v=(p.y+1.)*.5;float w=v<.2?sqrt(max(0.,1.-pow(1.-v/.2,2.))):pow(max(0.,1.-(v-.2)/.8),1.1);
   float wob=(n(vec2(s*.7,v*.30-t*1.1))-.5)*.9*v*v;float b=1.-abs(p.x+wob)/max(w*.88,.001);b-=smoothstep(.46,.74,n(vec2(p.x*.40+s,v*.22-t*1.3)))*v*1.05;
   float a=smoothstep(0.,.16,b);vec3 q=mix(mix(deep(c),c,smoothstep(.10,.40,b)),pale(c,.86),smoothstep(.34,.70,b-v*.36));a*=smoothstep(1.,.7,v);f=vec4(q*a,a*.95)*A;}
  else if(K==20){ // a heart, star, snowflake, leaf, note or feather: the whole part of the seed says which
   int W=int(s);float d=form(W,p);float e=max(fwidth(d)*1.1,.012);float a=smoothstep(e,-e,d);float rim=smoothstep(-.17,-.05,d);float up=clamp(.5-p.y*.62,0.,1.);
   vec3 q=mix(pale(c,W==2?.70:.12+up*.42),deep(c),rim*(W==2?.25:.62));q=mix(q,vec3(1.),smoothstep(.20,.05,length((p-vec2(-.26,-.34))*vec2(1.,1.35)))*(W<2?.85:0.));f=vec4(q*a,a*.98)*A;}
  else if(K==21){ // where it strikes: petals of light that fly apart and thin out, and one fine ring
   float N=floor(s)+6.,g=1.-pow(1.-k,3.);float an=atan(p.y,p.x)/6.2831853*N+fract(s)*7.;float id=mod(floor(an),N),fa=abs(fract(an)-.5)*2.;
   float len=.66+.34*fract(sin(id*12.9+s*7.)*43.7);float r0=(g*.60+k*.20)*len,r1=(.20+g*.80)*len;float u=(r-r0)/max(r1-r0,.001);
   float wd=(1.-k*.86)*.92*pow(clamp(u,0.,1.),.7)*pow(clamp(1.-u,0.,1.),.42)*1.7;float pet=step(0.,u)*step(u,1.)*smoothstep(0.,.20,wd-fa);
   float ring=smoothstep(.045*(1.-k)+.010,.0,abs(r-g*.90))*(1.-k);float c0=smoothstep(.40*(1.-min(1.,k*2.4)),.0,r)*step(k,.42);
   vec3 q=mix(c,pale(c,.88),smoothstep(.75,.1,u));float a=min(1.,pet+ring*.8+c0);f=vec4(mix(mix(c,q,pet),pale(c,.92),c0)*a,a*.94)*A*(1.-smoothstep(.72,1.,k));}
  else if(K==22){ // a rainbow that runs, soft as silk
   float L=(1.-p.y)*size.y;float x=p.x+(n(vec2(L*.0016-t*1.1,s))-.5)*.16;float e=abs(x);float a=smoothstep(1.,.88,e);vec3 q=bow(x*.52+.5);
   float run=smoothstep(.58,.78,n(vec2(p.x*.46+s,L*.0021-t*2.2)));q=mix(q,vec3(1.),run*.55+smoothstep(.42,.0,e)*.50);q=mix(q,q*q*.92,smoothstep(.70,.96,e)*.55);
   a*=smoothstep(0.,.05,1.-abs(p.y));f=vec4(q*a,a*.90)*A;}
  else if(K==23){ // beats of sound, one bow behind the other
   float cx=1.-p.x*p.x;float y=(p.y+1.)*.5-p.x*p.x*.46;vec3 q=vec3(0.);float a=0.;for(int i=0;i<3;i++){float j=float(i);float th=(.115-.026*j)*pow(max(cx,0.),.6)+.001;float d=abs(y-(.13+j*.21))/th;float b=smoothstep(1.,.72,d)*(1.-.26*j);vec3 z=mix(mix(mix(deep(c),c,.35),c,smoothstep(1.,.74,d)),pale(c,.90),smoothstep(.62,.15,d));q=mix(q,z,b);a=max(a,b);}
   a*=smoothstep(1.,.90,abs(p.x));f=vec4(q*a+c*.16*cx*smoothstep(.9,.2,y)*smoothstep(0.,.1,y),a*.94)*A;}
  else if(K==24){ // a whirl of silk ribbons, foot at +y
   float v=(1.-p.y)*.5;float W=mix(.17,.90,pow(v,.8));float x=(p.x+sin(v*4.2-t*5.+s)*.08*(1.-v*.3))/W;float in_=smoothstep(1.,.95,abs(x));float a0=asin(clamp(x,-1.,1.)),cs=cos(a0);
   float z1=abs(fract(v*4.4-a0*.20+t*1.5+s)-.5)*2.,z2=abs(fract(v*4.4+a0*.20+.5+t*1.5+s)-.5)*2.;float wd=.10+.34*cs;
   float fr=smoothstep(wd+.09,wd-.05,z1)*in_,bk=smoothstep(wd+.05,wd-.10,z2)*in_;float ed=smoothstep(0.,.05,v)*smoothstep(1.,.93,v);float mist=n(vec2(a0*.20-t*.9,v*.7+s));
   vec3 q=c*(.30+.40*mist)*in_;float a=(.22+.24*mist)*in_;q=mix(q,mix(deep(c),c,.55),bk*.6);a=max(a,bk*.6);vec3 z=mix(c,pale(c,.88),smoothstep(wd+.04,wd*.2,z1)*(.45+.55*cs));q=mix(q,z*.97,fr);a=mix(a,.95,fr);f=vec4(q,a)*A*ed;}
  else if(K==25){ // a bubble: thin skin with a rainbow in it, two lights on it
   float e=max(fwidth(r)*1.3,.012),in_=smoothstep(1.,1.-e*2.,r);float rim=pow(clamp(r,0.,1.),5.),film=n(vec2(atan(p.y,p.x)*.16+s,r*.35-t*.10));
   vec3 q=mix(c,mix(vec3(1.,.72,.92),vec3(.70,1.,.92),smoothstep(.35,.65,film)),.45);float a=(.13+.62*rim)*in_;q=mix(q,vec3(1.),smoothstep(.93,.985,r)*.55);
   float l1=smoothstep(.17,.09,length((p-vec2(-.42,-.48))*mat2(.78,.62,-.62,.78)*vec2(.62,1.25))),l2=smoothstep(.10,.04,length(p-vec2(.46,.44)));a=max(a,max(l1*.95,l2*.7));q=mix(q,vec3(1.),max(l1,l2));f=vec4(q*a,a*.92)*A;}
  else if(K==26){ // a ball of cotton: round lobes, light above, a breath of colour below
   float d=1.,b=0.;for(int i=0;i<5;i++){float j=float(i),a=j*1.2566+s*3.;vec2 o_=vec2(cos(a),sin(a))*.42*(1.-k*.15);float R=.50*(1.-k*.55)*(.86+.28*fract(sin(j*7.3+s)*43.7));float z=length(p-o_)-R;d=min(d,z);b=max(b,1.-length(p-o_-vec2(-.10,-.16))/(R*1.5));}d=min(d,length(p)-.44*(1.-k*.7));
   float e=max(fwidth(d)*1.4,.03);float a=smoothstep(e,-e,d);vec3 q=mix(mix(c,c*vec3(.80,.80,.95),.55),pale(c,.80),smoothstep(-.05,.62,b-p.y*.30));f=vec4(q*a,a*.96)*A;}
  else if(K==27){ // a clear little fire, foot at +y: a rim, a body and a bright heart, licked upward
   float v=(1.-p.y)*.5;float w1=n(vec2(p.x*.16+s,v*.34+t*.95))-.5,w2=n(vec2(p.x*.30+s*1.7,v*.60+t*1.6))-.5;float x=p.x+(w1*1.5+w2*.8)*v;
   float W=.80*pow(max(0.,v),.42)*pow(max(0.,1.-v),.72)*1.55;float b=1.-abs(x)/max(W,.001);b-=smoothstep(.55,1.,v)*(.35+w2*1.4);float e=max(fwidth(b)*1.2,.05);float a=smoothstep(0.,e,b)*smoothstep(0.,.03,v);
   vec3 q=mix(c*vec3(1.,.62,.55),c,smoothstep(.04,.24,b));q=mix(q,vec3(1.,.80,.26),smoothstep(.30,.42,b-v*.22));q=mix(q,vec3(1.,.97,.76),smoothstep(.56,.70,b-v*.34));f=vec4(q*a,a*.96)*A;}
  else if(K==28){ // what hurts: a white heart, a band of colour, a dark rim
   float e=max(fwidth(r)*1.3,.04);float a=smoothstep(1.,1.-e,r);vec3 q=mix(vec3(.13,.02,.16),c,smoothstep(.84,.84-e,r));q=mix(q,vec3(1.),smoothstep(.58,.36,r));f=vec4(q*a,a)*A;}
  else if(K==29){ // a pane of clear glass in a bright frame: seen through, but never missed
   vec2 u=p*size,b=size-vec2(size.y*.10);vec2 g0=abs(u)-b;float q=length(max(g0,0.))+min(max(g0.x,g0.y),0.)-size.y*.10,e=max(fwidth(q),.6);float in_=smoothstep(e,-e,q);
   float w=max(2.,size.y*.055);float rim=smoothstep(-w-e,-w+e,q)*in_,line=smoothstep(-w*2.1-e,-w*2.1+e,q)*in_-rim;float v=p.y*.5+.5;
   float gl=smoothstep(.10,.0,abs(fract(p.x*.36-p.y*.22+s*.13+t*.05)-.5)-.04)*.16;vec3 c2=mix(pale(c,.34),c,smoothstep(0.,.9,v));
   vec3 z=mix(c2,vec3(1.),gl);float a=.52+.16*v;z=mix(z,vec3(1.),line*.90);a=max(a,line*.95);z=mix(z,c*vec3(.80,.84,.92),rim);a=max(a,rim);f=vec4(z*a,a)*in_*A;}
  else {float g=max(0.,1.-r);float q=smoothstep(.42,.12,r);g*=g;f=vec4(c*g*1.2+vec3(q),g*.2+q*.7)*A;}
 }`;
 const FULL=`#version 300 es
 layout(location=0) in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
 const BLUR=`#version 300 es
 precision mediump float;in vec2 u;uniform sampler2D A;uniform vec2 step_;out vec4 f;
 void main(){vec4 s=texture(A,u)*.227;s+=(texture(A,u+step_*1.385)+texture(A,u-step_*1.385))*.316;s+=(texture(A,u+step_*3.23)+texture(A,u-step_*3.23))*.0703;f=s;}`;
 const LAST=`#version 300 es
 precision highp float;in vec2 u;uniform sampler2D S,F,B,B2,G;uniform vec4 wave[4];uniform vec3 amb,shade_,sun;uniform vec4 look;uniform vec4 haze;uniform float t,ratio;uniform vec2 px;uniform sampler2D N;out vec4 f;
 void main(){
  vec2 x=u,off=vec2(0.);
  for(int i=0;i<4;i++){vec4 w=wave[i];if(w.w<=0.)continue;vec2 d=(u-w.xy)*vec2(1.,ratio);float l=length(d);float e=(l-w.z)/(.05+w.z*.22);off-=normalize(d+1e-5)*vec2(1.,1./ratio)*w.w*exp(-e*e)*sign(-e+.35);}
  if(haze.w>0.){vec2 d=(u-haze.xy)*vec2(1.,ratio);float k=smoothstep(haze.z,0.,length(d*vec2(1.4,.8)));off+=(texture(N,vec2(u.x*1.6,u.y*1.1*ratio-t*.32)).rg-.5)*.012*k*haze.w;}
  x+=off;vec2 flip=vec2(x.x,1.-x.y);vec3 s=texture(S,flip).rgb;vec3 g=texture(G,u).rgb;
  // light from the side catches the edges of things
  vec2 e=px*1.5;float l0=dot(s,vec3(.3,.6,.1)),lx=dot(texture(S,flip+vec2(e.x,0.)).rgb,vec3(.3,.6,.1))-l0,ly=l0-dot(texture(S,flip+vec2(0.,e.y)).rgb,vec3(.3,.6,.1));
  vec2 q=vec2(.02,.02/ratio);float gl=dot(g,vec3(.5,.4,.1));vec2 dir=vec2(dot(texture(G,u+vec2(q.x,0.)).rgb,vec3(.5,.4,.1))-gl,dot(texture(G,u+vec2(0.,q.y)).rgb,vec3(.5,.4,.1))-gl);
  float rim=clamp(-(lx*dir.x+ly*dir.y)*9.,-.25,.6);
  s*=amb+g*1.7+rim*g*3.2;
  vec3 hi=max(s-.70,0.);s=min(s,vec3(.70))+.30*(1.-exp(-hi/.30));
  float y=dot(s,vec3(.3,.59,.11));s=mix(vec3(y),s,look.x);s=mix(s,s*s*(3.-2.*s),look.y);s+=shade_*(1.-smoothstep(0.,.55,y))+sun*smoothstep(.45,1.,y);
  vec2 v=(u-vec2(.5,.52))*vec2(1.,1.);s*=1.-look.z*smoothstep(.22,.95,dot(v,v)*2.1);
  vec4 a=texture(F,x);vec3 b=texture(B,u).rgb*.55+texture(B2,u).rgb*.75;b/=1.+1.15*max(b.r,max(b.g,b.b));a.rgb=pow(a.rgb,vec3(1.18));
  // Much light in one place is held back, so that what stands there is still seen.
  {vec3 z=texture(B2,u).rgb;float ease=1./(1.+max(0.,max(z.r,max(z.g,z.b))-.20)*2.4);a*=ease;b*=ease;}
  {vec3 q=s*(1.-min(1.,a.a));float w0=max(q.r,max(q.g,q.b));s=q*(1.-.45*max(a.r,max(a.g,a.b)))+a.rgb*(1.-.22*w0);}s+=b*look.w*(1.-min(vec3(.8),s*.62));
  s+=(texture(N,u*7.3+t).g-.5)*.012;f=vec4(s,1.);}`;
 const hues=new Map(),hue=h=>{if(Array.isArray(h))return h;let q=hues.get(h);if(!q){let s=h.replace('#','');if(s.length<6)s=[...s].map(x=>x+x).join('');q=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);hues.set(h,q)}return q};
 const MOOD={amb:[1,1,1],shade:[0,0,0],sun:[0,0,0],sat:1,curve:.15,edge:.35,glow:.9};

 function create(view,cv,top){
   let gl=null;try{gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',desynchronized:false})}catch{}
   if(!gl)return null;
   const tc=top.getContext('2d');let W=0,H=0,D=1,ok=true,time=0,picture=null,count=0,lamps=0,FW=0,FH=0,mx=1,my=1,ox=0,oy=0,waves=[],haze=[0,0,0,0];
   const data=new Float32Array(MOST*SIZE),glows=new Float32Array(LAMPS*SIZE);
   let P={},quad,buf,vao,flat,scene,noise,T={};
   const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s};
   function program(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const why=gl.getProgramInfoLog(p)+[...gl.getAttachedShaders(p)].map(s=>gl.getShaderInfoLog(s)).join('');throw new Error('light: '+why)}const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return {p,u}}
   const tex=(w,h,wrap,data_=null)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data_);return x};
   const page=(w,h)=>{w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));const x=tex(w,h,gl.CLAMP_TO_EDGE),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return {x,f,w,h}};
   function grain(){
     // Soft clouds of chance that repeat without a seam.
     const S=256,d=new Uint8Array(S*S*4),make=seed=>{let a=seed;const R=()=>{a=(a*16807)%2147483647;return a/2147483647},o=new Float32Array(S*S);let amp=1,sum=0;for(let c=8;c<=64;c*=2){const g=Array.from({length:c*c},R);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const X=x/S*c,Y=y/S*c,i=X|0,j=Y|0,u=X-i,v=Y-j,U=u*u*(3-2*u),V=v*v*(3-2*v),q=(p,r)=>g[(p%c)+(r%c)*c];o[y*S+x]+=amp*((q(i,j)*(1-U)+q(i+1,j)*U)*(1-V)+(q(i,j+1)*(1-U)+q(i+1,j+1)*U)*V)}sum+=amp;amp*=.55}let lo=9,hi=-9;for(const v of o){lo=Math.min(lo,v);hi=Math.max(hi,v)}return o.map(v=>(v-lo)/(hi-lo))};
     const a=make(7),b=make(99);for(let i=0;i<S*S;i++){d[i*4]=a[i]*255;d[i*4+1]=b[i]*255;d[i*4+3]=255}noise=tex(S,S,gl.REPEAT,d)
   }
   function build(){
     P={fx:program(VS,FS),blur:program(FULL,BLUR),last:program(FULL,LAST)};quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
     vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
     for(const [i,n,o] of[[1,4,0],[2,4,4],[3,4,8],[4,1,12]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,SIZE*4,o*4);gl.vertexAttribDivisor(i,1)}
     flat=gl.createVertexArray();gl.bindVertexArray(flat);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);scene=tex(0,0,gl.CLAMP_TO_EDGE);grain();W=H=0;T={}
   }
   function size(w,h,d){
     const X=Math.round(w*d),Y=Math.round(h*d);D=d;if(X===W&&Y===H)return;W=X;H=Y;cv.width=W;cv.height=H;top.width=W;top.height=H;
     for(const k in T){gl.deleteTexture(T[k].x);gl.deleteFramebuffer(T[k].f)}
     const z=d>1.4?.62:.8;FW=W*z;FH=H*z;T={fx:page(FW,FH),a:page(W/4,H/4),b:page(W/4,H/4),c:page(W/12,H/12),d:page(W/12,H/12),glow:page(W/6,H/6)}
   }
   try{build()}catch(e){console.warn(e.message);return null}
   cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});cv.addEventListener('webglcontextrestored',()=>{try{build();ok=true;L.again?.()}catch{ok=false}});
   const L={
     KIND,soft:1,get ok(){return ok},get top(){return tc},
     begin(w,h,d,dt){size(w,h,d);time=(time+dt)%600;count=lamps=0;L.soft=1;picture=null;waves=[];haze=[0,0,0,0];tc.setTransform(1,0,0,1,0,0);tc.clearRect(0,0,W,H)},
     // Places from now on are meant as on this canvas, wherever it is moved to.
     at(c){const m=c.getTransform();mx=m.a;my=m.d;ox=m.e;oy=m.f},
     // A picture that is on the graphics card already, first row at the top.
     gl,get noise(){return noise},get time(){return time},get wide(){return [W,H]},show(x){picture=x},
     // The canvas for words, moved like this one.
     words(c){tc.setTransform(c.getTransform());tc.globalAlpha=1;return tc},
     // kind, middle, half width and height, turn, k: life gone 0..1, colour, strength, seed
     put(kind,x,y,w,h,rot,k,color,a=1,seed=0){
       if(count>=MOST||a<=.004)return;const X=x*mx+ox,Y=y*my+oy,q=Math.abs(mx),R=(Math.abs(w)+Math.abs(h))*q;if(X<-R||Y<-R||X>W+R||Y>H+R)return;
       const i=count++*SIZE,c=hue(color);data[i]=X;data[i+1]=Y;data[i+2]=w*q;data[i+3]=h*q;data[i+4]=rot;data[i+5]=kind;data[i+6]=k;data[i+7]=1;data[i+8]=c[0];data[i+9]=c[1];data[i+10]=c[2];data[i+11]=a;data[i+12]=seed
     },
     // Light that falls on the picture itself, flatter than wide on the ground.
     lamp(x,y,r,color,a=1,flat_=1){
       a*=L.soft;if(lamps>=LAMPS||a<=.01)return;const X=x*mx+ox,Y=y*my+oy,q=Math.abs(mx)*r;if(X<-q||Y<-q||X>W+q||Y>H+q)return;
       const i=lamps++*SIZE,c=hue(color);glows.set([X,Y,q,q*flat_,0,GLOW,0,1,c[0],c[1],c[2],a,0],i)
     },
     // The air shakes in a ring: only the four strongest of a moment.
     quake(x,y,r,a){waves.push([(x*mx+ox)/W,1-(y*my+oy)/H,r*Math.abs(mx)/W,a])},
     shimmer(x,y,r,a){haze=[(x*mx+ox)/W,1-(y*my+oy)/H,r*Math.abs(mx)/W,a]},
     end(mood={}){
       if(!ok||gl.isContextLost())return false;const m={...MOOD,...mood},on=(i,x)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)};
       gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
       const pieces=(to,arr,n)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(!n)return;gl.useProgram(P.fx.p);gl.uniform2f(P.fx.u.screen,W,H);gl.uniform1f(P.fx.u.t,time);on(0,noise);gl.uniform1i(P.fx.u.N,0);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,arr,0,n*SIZE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)};
       pieces(T.glow,glows,lamps);pieces(T.fx,data,count);
       gl.disable(gl.BLEND);gl.bindVertexArray(flat);gl.useProgram(P.blur.p);gl.uniform1i(P.blur.u.A,0);
       const soft=(from,to,x,y)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);on(0,from.x);gl.uniform2f(P.blur.u.step_,x/to.w,y/to.h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
       if(count){soft(T.fx,T.a,1,0);soft(T.a,T.b,0,1);soft(T.b,T.c,1.2,0);soft(T.c,T.d,0,1.2);soft(T.d,T.c,1.6,0);soft(T.c,T.d,0,1.6)}else for(const q of[T.b,T.d]){gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.clear(gl.COLOR_BUFFER_BIT)}
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);const u=P.last.u;gl.useProgram(P.last.p);
       on(0,picture||scene);if(!picture)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,view);
       [T.fx.x,T.b.x,T.d.x,T.glow.x,noise].forEach((x,i)=>on(i+1,x));['S','F','B','B2','G','N'].forEach((n,i)=>gl.uniform1i(u[n],i));
       waves.sort((a,b)=>b[3]-a[3]);const w=new Float32Array(16);waves.slice(0,4).forEach((q,i)=>w.set(q,i*4));gl.uniform4fv(u.wave,w);gl.uniform3fv(u.amb,m.amb);gl.uniform3fv(u.shade_,m.shade);gl.uniform3fv(u.sun,m.sun);gl.uniform4f(u.look,m.sat,m.curve,m.edge,m.glow);gl.uniform4fv(u.haze,haze);gl.uniform1f(u.t,time);gl.uniform1f(u.ratio,H/W);gl.uniform2f(u.px,1/W,1/H);
       gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindVertexArray(null);return true
     },
     get load(){return [count,lamps]},
     air(limit=600){
       let list=[];
       return {
         get size(){return list.length},
         // s0..s1: size over its life; long: how much longer than wide; way: turned as it flies
         emit(o){if(list.length>=limit)return;list.push({kind:SMOKE,x:0,y:0,vx:0,vy:0,g:0,drag:0,life:.6,age:0,s0:10,s1:10,long:1,rot:0,spin:0,way:false,color:'#ffffff',a:1,seed:Math.random()*9,fade:1,...o})},
         tick(dt){for(const p of list){p.age+=dt;if(p.age<0)continue;const q=p.drag?Math.exp(-p.drag*dt):1;p.vx*=q;p.vy=p.vy*q+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;if(p.floor!=null&&p.y>p.floor&&p.vy>0){p.y=p.floor;p.vy*=-.4;p.vx*=.6}}let j=0;for(const p of list)if(p.age<p.life)list[j++]=p;list.length=j},
         draw(c){L.at(c);for(const p of list){if(p.age<0)continue;const k=p.age/p.life,e=1-(1-k)*(1-k),s=p.s0+(p.s1-p.s0)*e,a=p.a*(p.fade?k<.12?k/.12:1-((k-.12)/.88)**p.fade:1);let rot=p.rot,l=p.long;if(p.way){rot=Math.atan2(p.vy,p.vx)+Math.PI/2;l=Math.min(p.long,.8+Math.hypot(p.vx,p.vy)*.0045*p.long)}L.put(p.kind,p.x,p.y,s,s*l,rot,k,p.color,a,p.seed);if(p.lamp)L.lamp(p.x,p.y,p.lamp*(1-k*.5),p.color,(1-k)*.8)}},
         clear(){list=[]}
       }
     }
   };
   return L
 }
 return Object.freeze({KIND,create})
})();
