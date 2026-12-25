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
 // Whoever moves, bites or can be taken wears a thin line round its shape, so
 // that nobody is lost before a ground of its own colour. Scenery has none.
 const MINE='dream eaglet locoq wagonp wagonq',KIND='bear cat chick elephant fox panda puppy rabbit pal-bear pal-cat pal-fox pal-rabbit koala lamb otter owlet squirrel an0 an1 an2 an3 an4 an5 an6 an7 an8 an9 an10 an11 ball0 ball1 ball2 ball3 ball4 ball5 ball6 ball7 ball8 ball9 ball10',
  FOES='bat beetle bomber brute cactling cloudy crab dragon drake frost ghosty golem grunt imp jelly king owl queen shade shielder sheriff slime snowman spear thief thunder walrus warlord wolf yeti bigman boulder snowball spikest thorns ballst ballcurse ballbomb bombq',
  GOODS='berry carrot mushroom coin heart star shieldq gkey chest crate crate-gold crate-luck flask0 flask1 flask2 drum phoenix log sortq coalq clockq2 cageq ballstar ballgift springst towbell lever0 lever1 hoop-good token';
 const INK=new Map([[MINE,0],[KIND,0],[FOES,1],[GOODS,2]].flatMap(([l,k])=>l.split(' ').map(n=>[n,k])));
 // by day dark lines, by night light ones: friend, foe, thing
 const LINES=[[[.25,.12,.13],[.27,.03,.16],[.40,.18,.05]],[[1,.95,.82],[1,.62,.66],[1,.90,.55]]];
 const HEAD=`#version 300 es
 precision highp float;precision highp int;
 layout(location=0) in vec3 p;layout(location=1) in vec2 e;layout(location=2) in vec4 n;layout(location=3) in vec4 c;
 layout(location=4) in vec4 A;layout(location=5) in vec4 B;layout(location=6) in vec4 C;layout(location=7) in vec4 D;
 uniform vec3 piv[8];uniform float unit;uniform mat4 sun;uniform float line;
 void rx(inout vec3 v,float a){float s=sin(a),k=cos(a);v.yz=vec2(v.y*k-v.z*s,v.y*s+v.z*k);}
 void rz(inout vec3 v,float a){float s=sin(a),k=cos(a);v.xy=vec2(v.x*k-v.y*s,v.x*s+v.y*k);}
 void ry(inout vec3 v,float a){float s=sin(a),k=cos(a);v.xz=vec2(v.x*k+v.z*s,-v.x*s+v.z*k);}
 // A: place and turn. B: size, step, how wide the step, blow. D: lean aside, lean ahead, burnt away, white-hot
 void pose(out vec3 w,out vec3 m,out vec3 o){
  o=p*unit;w=o;m=n.xyz;if(line>0.)w+=normalize(m)*line/(B.x>10.?mod(B.x,10.):B.x);
  // a blow over 5 swells the whole shape evenly: a clear edge when drawn behind
  if(B.w>5.)w+=(B.w-5.)*clamp((w+vec3(0.,.2,0.))*6.,-1.,1.);int k=int(e.x+.5);vec3 q=piv[k];float s=sin(B.y),g=abs(B.z);
  if(k>0){w-=q;float a=0.,z=0.;
   if(k==1)a=s*g;else if(k==2)a=-s*g;
   else if(k<5){float d=k==3?-1.:1.;if(B.z<0.)z=d*s*.62;else a=-s*d*g*.7;if(k==4||B.w<0.)a+=abs(B.w)*(k==4?-1.5:-1.2);}
   else if(k==5){a=.05*sin(B.y*2.)*g*2.;}
   else if(k==6){a=.10+.14*g*(1.+sin(B.y*2.+o.y*3.))+.05*sin(B.y+o.x*4.);}
   rx(w,a);rx(m,a);rz(w,z);rz(m,z);w+=q;}
  float h=1.-.06*g*abs(s);w.y=w.y*h+(B.z<0.?0.:abs(cos(B.y))*.05*g);
  // squashed or stretched, as dough: hundredths of the height ride on the size
  float size=B.x;if(size>10.){float q=floor(size/10.);size-=q*10.;q*=.01;w*=vec3(1./sqrt(q),q,1./sqrt(q));}
  rx(w,D.y);rx(m,D.y);rz(w,D.x);rz(m,D.x);ry(w,A.w);ry(m,A.w);w=w*size+A.xyz;}
 `;
 const VS=HEAD+`uniform mat4 view;out vec3 vw,vn,vo;out vec4 vc;flat out vec4 vt;flat out vec3 vd;flat out int vm;out vec3 vs;
 void main(){vec3 w,m,o;pose(w,m,o);vw=w;vn=m;vo=o;vc=c;vt=C;vd=D.xzw;vd.x=A.x;vm=int(e.y+.5);vs=(sun*vec4(w+normalize(m)*.03,1.)).xyz*.5+.5;gl_Position=view*vec4(w,1.);}`;
 const DVS=HEAD+`flat out float bd;out vec3 vo;void main(){vec3 w,m,o;pose(w,m,o);vo=o;bd=D.z;gl_Position=sun*vec4(w,1.);}`;
 const DFS=`#version 300 es
 precision mediump float;flat in float bd;in vec3 vo;uniform sampler2D N;void main(){if(bd>0.&&texture(N,vo.xy*.23+vo.z*.17).r<bd)discard;}`;
 const LIGHT=`uniform vec3 sunDir,sunCol,skyCol,lowCol,fog,eyeAt;uniform vec4 fogs;uniform vec4 lamp[8];uniform vec3 lampCol[8];uniform float t,mild;uniform sampler2D N;uniform highp sampler2DShadow M;
 float shade(vec3 s){if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;s.z-=.0016;const float r=1./1024.;float a=texture(M,s)*2.;a+=texture(M,s+vec3(r,r*.4,0.))+texture(M,s+vec3(-r*.4,r,0.))+texture(M,s+vec3(-r,-r*.4,0.))+texture(M,s+vec3(r*.4,-r,0.));return a/6.;}
 // mild: the even honey light of the village, colours as they were painted
 vec3 tone(vec3 x){if(mild>0.){x=max(mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.08),0.);x=min(x,.72)+(1.-exp(-max(x-.72,0.)*2.2))*.30;return pow(clamp(x,0.,1.),vec3(1./2.2));}x*=.92;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
 vec3 mist(vec3 c,vec3 w){float d=length(w-eyeAt);float k=1.-exp(-pow(max(0.,d-fogs.x)*fogs.y,1.5));k=max(k,(1.-smoothstep(fogs.z,fogs.z+1.1,w.y+(texture(N,w.xz*.05+vec2(t*.008,0.)).r-.5)*.8))*fogs.w*smoothstep(9.,18.,d));vec3 f=fog*(1.+.35*pow(max(0.,dot(normalize(w-eyeAt),sunDir)),6.));return mix(c,f,clamp(k,0.,1.));}
 `;
 const FS=`#version 300 es
 precision highp float;precision highp int;in vec3 vw,vn,vo;in vec4 vc;flat in vec4 vt;flat in vec3 vd;flat in int vm;in vec3 vs;out vec4 f;uniform float line;
 ${LIGHT}
 float grain(vec3 q,vec3 n,float s){vec3 a=abs(n);vec2 u=a.y>a.x&&a.y>a.z?q.xz:a.x>a.z?q.zy:q.xy;return texture(N,u*s+vd.x*.13).r*.6+texture(N,u*s*3.7+.3).g*.4;}
 void main(){
  float burn=vd.y,cut=0.;if(burn<0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<-burn)discard;if(burn>0.){cut=texture(N,vo.xy*.23+vo.z*.17).r-burn;if(cut<0.)discard;}
  if(line>0.){f=vec4(vt.rgb,1.);return;}
  vec3 n=normalize(vn),v=normalize(eyeAt-vw);vec3 b=pow(vc.rgb,vec3(2.2));float ao=vc.a;float g=grain(vo,vn,.55);
  float metal=0.,gloss=18.,spec=.12;
  if(vm==1){b*=.62+.80*g;b=mix(b,b*vec3(.74,.86,.62),smoothstep(.58,.8,g)*.5);n=normalize(n+(vec3(grain(vo+.03,vn,.9),g,grain(vo-.05,vn,.9))-.5)*.30);spec=.16;gloss=22.;}
  else if(vm==2){metal=1.;gloss=46.;spec=1.;b*=.70+.52*g;n=normalize(n+(g-.5)*.12);}
  else if(vm==0){b*=.80+.42*grain(vo,vn,1.6);spec=.06;}
  else if(vm==4){// down: fine strands, and an edge that breaks up into soft hairs
   float z=length(fwidth(vo)),near_=1.-smoothstep(.006,.020,z),q=grain(vo*vec3(1.,.45,1.),vn,5.2);b*=.80+.38*mix(.5,grain(vo,vn,1.7),.6)+(q-.5)*.42*near_;n=normalize(n+(vec3(q,grain(vo.zxy,vn,4.6),q)-.5)*.30*near_);spec=.03;}
  else if(vm==5){b*=.66+.72*grain(vo,vn,1.4);spec=.05;}
  else if(vm==6){float q=grain(vo,vn,.8);n=normalize(n+(vec3(q,grain(vo+.1,vn,1.1),q)-.5)*.22);b=mix(b,vec3(1.),.35)*(.86+.22*q);spec=.10;gloss=12.;}
  else if(vm==7){gloss=70.;spec=1.4;b*=.75+.5*g;}
  // the round square of a village: rings of tiles and a star; the tint paints the bright ones
  if(vm==8){vec2 q=vo.xz;float r=length(q),a=atan(q.y,q.x),w=fwidth(r)*1.2+.004;float R0=.58,k=floor((r-R0)/.36),c=(r-R0)/.36-k,m=10.+6.*k,s=a/6.2831853*m+.5*mod(k,2.),i=floor(s),e=min(min(c,1.-c)*.36,min(fract(s),1.-fract(s))*6.2831853*r/m);
   float hue=fract(sin(k*17.3+mod(i,m)*41.7)*4375.5);vec3 base=pow(vc.rgb,vec3(2.2));b=base*(.90+.18*hue);if(mod(i+k*2.,5.)<1.||k==1.)b=mix(b,pow(vt.rgb,vec3(2.2)),k==1.?.55:.80);
   float gap=1.-smoothstep(.010,.010+w,e);b=mix(b,base*vec3(.62,.50,.38),gap*.75);
   if(r<R0){float t5=mod(a+1.5708+.62832,1.256637)-.62832;float star=r*(cos(t5)+.62*abs(sin(t5))*1.18);b=mix(base*1.03,pow(vec3(1.,.78,.30),vec3(2.2)),smoothstep(.31+w,.31,star));b=mix(b,pow(vec3(.93,.68,.30),vec3(2.2)),smoothstep(.030+w,.030,abs(r-R0+.03)));}
   b=mix(b,pow(vec3(.94,.72,.36),vec3(2.2)),smoothstep(.045+w,.045,abs(r-2.30)));b*=.94+.12*grain(vo,vn,1.3);spec=.03;
  }else b=mix(b,pow(vt.rgb,vec3(2.2)),vt.a);
  float sh=mix(1.,shade(vs),1.-.22*mild),nl=dot(n,sunDir);float wrap=mild>0.?.55:vm==6?.45:vm==4||vm==5||vm==0?.22:.0;float d=clamp((nl+wrap)/(1.+wrap),0.,1.)*sh;
  vec3 hemi=mix(lowCol,skyCol,n.y*.5+.5)*ao;vec3 L=sunCol*d+hemi;vec3 h=normalize(sunDir+v);
  vec3 S=sunCol*pow(max(0.,dot(n,h)),gloss)*sh*spec*(gloss+8.)*.030;
  float fr=pow(1.-max(0.,dot(n,v)),3.);
  if(vm==2){vec3 r=reflect(-v,n);float k=r.y*.5+.5+(g-.5)*.25;S+=mix(lowCol*.5,skyCol*1.8,smoothstep(.35,.85,k))*ao*.9;S+=sunCol*smoothstep(.86,.98,dot(r,sunDir))*sh*.6;}
  if(vm==7){S+=skyCol*fr*2.+b*.5*(1.-fr);}
  for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l2=dot(q,q);float a=max(0.,1.-l2/(lamp[i].w*lamp[i].w));a*=a/(.35+l2);vec3 k=normalize(q);float z=max(0.,dot(n,k)*.8+.2);L+=lampCol[i]*z*a*(.45+.55*ao);S+=lampCol[i]*pow(max(0.,dot(n,normalize(k+v))),gloss)*a*spec*1.2;}
  L=min(L,vec3(1.4))+max(L-1.4,0.)/(1.+1.6*max(L-1.4,0.));S/=1.+.55*max(S.r,max(S.g,S.b));
  vec3 o=metal>.5?b*L*.38+b*S*1.35:b*L+S;
  // a cold edge of light lifts every figure off the ground
  o+=skyCol*fr*(mild>0.?.10:vm==1?.10:.34)*ao*(.4+.6*max(0.,n.y+.4));
  if(vm==4){float q=pow(1.-max(0.,dot(normalize(vn),v)),2.);o+=(b*.75+.05)*q*(sunCol*(.25+.55*sh)+skyCol*.7)*ao;}
  if(vm==3)o=b*(2.1+.35*sin(t*5.+vd.x*9.+vo.y*3.))+vec3(.05);
  if(vm==6){o+=b*skyCol*(1.-d)*.30*ao;float q=texture(N,vw.xz*3.1+vw.y*2.3).r*texture(N,vw.xz*2.3-vw.y+.4).g;o+=sunCol*smoothstep(.46,.56,q)*sh*.8*pow(max(0.,dot(n,h)),3.);}
  o+=vd.z*(o*2.6+b*1.2+vec3(.16,.11,.07));if(burn>0.)o+=vec3(5.,1.7,.35)*smoothstep(.10,.0,cut);
  f=vec4(tone(mist(o,vw)),1.);}`;
 // Sea, meadow, sand, dark water or lava below the bridge.
 const GVS=`#version 300 es
 layout(location=0) in vec2 q;uniform mat4 view;uniform vec4 area;uniform float low;uniform mat4 sun;out vec3 vw;out vec3 vs;
 void main(){vec3 w=vec3(area.x+q.x*area.z,low,area.y+q.y*area.w);vw=w;vs=(sun*vec4(w,1.)).xyz*.5+.5;gl_Position=view*vec4(w,1.);}`;
 const GFS=`#version 300 es
 precision highp float;precision highp int;in vec3 vw;in vec3 vs;out vec4 f;uniform int kind;uniform vec3 hi,lo;uniform float flat_;uniform vec4 ring;uniform vec3 ringCol;uniform vec4 warnA[8],warnB[8];uniform vec4 melt[6],pond[6];uniform vec4 isle;uniform vec3 rim,sea1,sea2;uniform vec4 how;
 ${LIGHT}
 float n1(vec2 x){return texture(N,x).r;}
 // how far outside the nearest spot of spring, how far outside the nearest ice
 float warm(vec2 g){float d=99.;for(int i=0;i<6;i++){if(melt[i].z<=0.)continue;vec2 q=(g-melt[i].xy)/vec2(1.,.94);float a=atan(-q.y,q.x);d=min(d,length(q)-melt[i].z*(1.+.028*sin(a*3.+1.)+.014*sin(a*7.)));}return d+(n1(g*.35)-.5)*.16;}
 float cold(vec2 g){float d=99.;for(int i=0;i<6;i++){if(pond[i].z<=0.)continue;vec2 q=(g-pond[i].xy)/pond[i].zw;d=min(d,(length(q)-1.)*min(pond[i].z,pond[i].w));}return d+(n1(g*.3+.2)-.5)*.22;}
 float bank(vec2 w){vec2 g=vec2(w.x,w.y*flat_);float d=warm(g),c=cold(g),h=n1(w*.035)*1.1+n1(w*.12)*.34+n1(w*.55)*.045;h=mix(h*.35,h,smoothstep(0.,1.2,min(d,c)));
  h+=.30*smoothstep(-.02,.15,d)*(1.+.5*exp(-d*3.))+.16*smoothstep(-.02,.16,c)*(1.+.4*exp(-max(c,0.)*4.));return h;}
 void main(){vec2 w=vw.xz;vec3 v=normalize(eyeAt-vw);vec3 o;float sh=shade(vs);
  if(kind==10){ // a smooth road: one quiet colour, white dashes, a pale border
   vec3 B=pow(hi,vec3(2.2)),A2=pow(lo,vec3(2.2));float e=fwidth(w.x)*1.2+.002,x=abs(w.x);o=mix(A2,B,.55+.35*n1(w*.07)+.10*n1(w*.6));
   float dash=smoothstep(.014+e,.014,abs(x-.40))*smoothstep(.0,.03,abs(fract(w.y*.62)-.5)-.22);float side=smoothstep(.018+e,.018,abs(x-1.06));o=mix(o,vec3(.96),max(dash*.62,side*.80));
   vec3 L=sunCol*max(0.,sunDir.y)*mix(1.,sh,.80)+mix(lowCol,skyCol,.95);for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q),k=max(0.,1.-l/(lamp[i].w*lamp[i].w));L+=lampCol[i]*k*k*.35;}
   f=vec4(tone(mist(o*L,vw)),1.);return;
  }
  if(kind==0||kind==3||kind==7){
   vec2 a=w*.13+vec2(t*.010,t*.016),b=w*.21-vec2(t*.013,-t*.007);float e=.02;
   float h=n1(a)+n1(b*1.7)*.6,hx=n1(a+vec2(e,0.))+n1(b*1.7+vec2(e,0.))*.6,hz=n1(a+vec2(0.,e))+n1(b*1.7+vec2(0.,e))*.6;vec3 n=normalize(vec3((h-hx)*2.2,1.,(h-hz)*2.2));
   float fr=.04+.96*pow(1.-max(0.,dot(n,v)),4.);vec3 deep=pow(mix(lo,hi,smoothstep(.55,1.15,h)),vec3(2.2));
   o=deep*(sunCol*.28*(.5+.5*sh)+skyCol*.7);o=mix(o,skyCol*1.25,fr*.75);vec3 r=reflect(-v,n);o+=sunCol*pow(max(0.,dot(r,sunDir)),90.)*2.2*sh;
   // foam along the piers, and caustic light
   float c=abs(n1(w*.30+t*.012)-n1(w*.33-t*.014+.4));o+=pow(hi,vec3(2.2))*smoothstep(.045,.0,c)*.55*(kind==3?.5:1.);
   if(kind!=7){float edge=abs(w.x)-1.25-.10*sin(t*1.1+w.y*2.)-(n1(w*.4+t*.02)-.5)*.6;o=mix(o,vec3(.85,.92,.95)*(kind==3?.35:1.),smoothstep(.20,.0,abs(edge))*.6);}
   for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q);o+=lampCol[i]*.10*max(0.,1.-l/(lamp[i].w*lamp[i].w*2.))*(.4+h*.4);}
  }else if(kind==5){
   vec2 g=vec2(w.x,w.y*flat_);float e=.035,h=bank(w),hx=bank(w+vec2(e,0.)),hz=bank(w+vec2(0.,e));vec3 n=normalize(vec3((h-hx)/e*.55,1.,(h-hz)/e*.55));float d=warm(g),c=cold(g);
   sh=mix(sh,1.,.42*mild);float nl=max(0.,dot(n,sunDir)*.8+.2)*sh,a=n1(w*.21),b=n1(w*.9),k=texture(N,w*1.7).g;vec3 L=sunCol*nl+mix(lowCol,skyCol,n.y);vec3 S=vec3(0.);
   for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q),x=max(0.,1.-l/(lamp[i].w*lamp[i].w));x*=x/(.35+l);L+=lampCol[i]*max(0.,dot(n,normalize(q))*.75+.25)*x;}
   vec3 snow=mix(pow(lo,vec3(2.2)),pow(hi,vec3(2.2)),.55+.6*(h-.45)+.25*(b-.5));vec2 z=w*mat2(.83,.56,-.56,.83);float q=texture(N,z*2.63).r*texture(N,w*1.87+.37).g*(.6+.8*n1(z*.19));S+=(sunCol*sh*1.2+.12)*smoothstep(.50,.62,q)*step(0.,d);
   // two trodden paths wind out of the camp, packed smooth and a little blue
   float way=min(abs(g.x-sin(g.y*.42)*.85),abs(g.y-sin(g.x*.38+1.)*.75))+(b-.5)*.22;float tread=smoothstep(.62,.40,way)*mild;snow=mix(snow,snow*mix(vec3(.60,.74,.94),vec3(.76,.86,.98),smoothstep(.42,.60,b)),tread*.80);snow*=1.+.05*smoothstep(.40,.62,way)*smoothstep(.86,.64,way)*mild;
   vec3 grass=mix(vec3(.050,.135,.030),vec3(.200,.330,.060),smoothstep(.32,.68,a*.55+b*.45))*(.72+.55*k);grass=mix(grass,vec3(.13,.085,.045)*(.6+.7*b),smoothstep(1.05,.62,length(g/vec2(1.,.8)))+.55*smoothstep(-.16,-.02,d)*step(d,.0));
   // the cut snow stands up behind the grass and throws a shade on it
   float up=warm(g+vec2(0.,.20)),wall=smoothstep(-.02,.03,up)*smoothstep(.02,-.02,d);vec3 cut=mix(pow(lo,vec3(2.2))*.75,pow(hi,vec3(2.2))*.95,smoothstep(.0,.20,up))*(.86+.3*k);
   o=mix(grass,snow,smoothstep(-.02,.03,d));L*=1.-.38*smoothstep(-.20,-.01,d)*step(d,.0)*(1.-wall);o=mix(o,cut,wall);L*=1.+.18*smoothstep(.16,.02,d)*step(.0,d);
   if(c<.02){vec3 v2=normalize(eyeAt-vw);float cr=abs(n1(w*.16)-n1(w*.17+.31)),cr2=abs(n1(w*.45+.1)-n1(w*.43+.6));vec3 ice=mix(vec3(.10,.30,.46),vec3(.36,.66,.80),a)*(.8+.4*b)+smoothstep(.035,.0,cr)*.32+smoothstep(.02,.0,cr2)*.12;vec3 r=reflect(-v2,normalize(vec3((b-.5)*.10,1.,(k-.5)*.10)));S+=sunCol*pow(max(0.,dot(r,sunDir)),60.)*1.6*sh+skyCol*(.20+.5*pow(1.-max(0.,v2.y),2.));for(int i=0;i<8;i++){vec3 q=normalize(lamp[i].xyz-vw);S+=lampCol[i]*pow(max(0.,dot(r,q)),24.)*.35;}o=mix(ice,o,smoothstep(-.05,.02,c));L*=1.-.35*smoothstep(-.18,.0,c)*step(c,.02);}
   o=o*L+S*step(.0,max(d,-c));
   // where a blow will land: from a to b, r wide, filling up until it does
   for(int i=0;i<8;i++){if(warnB[i].x<=0.)continue;vec2 a=vec2(warnA[i].x,warnA[i].y),b=warnA[i].zw-a,q=g-a;float L2=dot(b,b),u=L2>0.?clamp(dot(q,b)/L2,0.,1.):0.,x=length((q-b*u)/vec2(1.,.82))/warnB[i].x,k=warnB[i].y;if(x>1.04)continue;
    vec3 col=warnB[i].z>.5?vec3(.02,.32,.95):vec3(.95,.015,.05);float full=L2>0.?step(u,k):step(x,k),in_=smoothstep(1.02,.99,x);o=mix(o,col*(.55+.45*full),in_*(.34+.34*full));o=mix(o,mix(col,vec3(1.),.25)*1.5,smoothstep(.90,.93,x)*in_);if(L2>0.){float s=fract(u*sqrt(L2)*1.1-t*1.6+abs(x)*.35);o=mix(o,vec3(1.,.8,.7),smoothstep(.42,.5,s)*smoothstep(.62,.54,s)*step(x,.7)*.7);}}
   // how much is left in the fire: a burning line around it
   if(ring.x>0.){vec2 q=g/vec2(1.,.74);float x=length(q)-ring.x,on=step(abs(atan(q.x,-q.y))/3.14159,ring.y);float line=smoothstep(.075,.055,abs(x));o=mix(o,mix(vec3(.02,.05,.02),ringCol*2.2,on),line*mix(.55,1.,on));o+=ringCol*on*exp(-abs(x)*9.)*.5;}
  }else if(kind==6){ // a sea of clouds far below
   vec2 u=w*.045+vec2(t*.0022,t*.0014);float a=n1(u+n1(u*2.1)*.12)*.62+n1(u*2.7+.3)*.26+n1(u*6.3-t*.002)*.12,e=.02,b=n1(u+vec2(e,e)+n1(u*2.1)*.12)*.62+n1((u+e)*2.7+.3)*.26+n1((u+e)*6.3-t*.002)*.12;
   float c=smoothstep(.36,.62,a)*.86,l=clamp(.78+(a-b)*5.,.45,1.2);o=mix(pow(lo,vec3(2.2)),pow(hi,vec3(2.2))*(.55+.55*l),c)*(sunCol*.40+skyCol*.75)*1.15;
   f=vec4(tone(o),1.);return;
  }else if(kind==9){ // an island that the water is closing in on. isle: middle and half sides; how: which land, rain, dock power, corner
   vec2 q=abs(w-isle.xy)-isle.zw+how.w;float nb=n1(w*.11),ns=n1(w*.42),nf=n1(w*1.35),k2=texture(N,w*1.7).g,s=min(max(q.x,q.y),0.)+length(max(q,0.))-how.w+(nb-.5)*.50+(ns-.5)*.22,lap=.07*sin(t*1.25+nb*16.)+.03*sin(t*2.3+w.x*1.7);
   vec3 A=pow(lo,vec3(2.2)),B=pow(hi,vec3(2.2)),R=pow(rim,vec3(2.2));vec3 S=vec3(0.);
   if(s<.9){
    // turf (or sand, or cloud): broad soft stripes, small tufts, dots of flowers
    float mow=smoothstep(.46,.54,fract((w.x*.5+w.y*.87)*.30+(nb-.5)*.5));vec3 g=mix(A,B,.30+.32*mow+.55*(ns-.5)+.25*(nf-.5));
    vec2 c=w*1.55,i=floor(c),o2=fract(c)-.5;float h1=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),h2=fract(h1*57.3),h3=fract(h1*131.7);vec2 e=o2-(vec2(h2,h3)-.5)*.62;float l=length(e);
    if(h1>.60&&h1<.84){vec2 u=e*vec2(1.,.8);float bl=abs(abs(u.x)*1.6-(u.y+.10)*.55);g*=1.-.20*smoothstep(.055,.02,bl)*step(-.10,u.y)*step(u.y,.13);}
    if(h1>.90&&how.x<.5||h1>.955&&how.x<3.5){float pet=.095+.030*cos(atan(e.y,e.x)*5.+h2*6.);vec3 fc=h3<.34?vec3(1.):h3<.67?vec3(1.,.72,.10):vec3(1.,.34,.52);if(how.x>1.5)fc=mix(R,fc,.35);g=mix(g*(1.-.25*smoothstep(.17,.08,l)),fc*.95,smoothstep(pet,pet-.02,l));g=mix(g,h3<.34?vec3(1.,.62,.06):vec3(1.,.92,.60),smoothstep(.040,.022,l));}
    g*=.90+.20*k2;
    // the beach, wet where the last wave has been
    float edge=s+.92+(nf-.5)*.26+(ns-.5)*.18,bz=smoothstep(-.02,.02,edge);vec3 sand=R*(.88+.14*k2+.10*(ns-.5));sand=mix(sand,sand*vec3(.70,.66,.62),smoothstep(-.40,-.12,s+lap));g*=1.-.34*smoothstep(-.16,-.01,edge);sand*=1.-.24*smoothstep(.16,.02,edge);o=mix(g,sand,bz);
    // sinking sand turns about itself
    for(int j=0;j<6;j++){if(pond[j].z<=0.)continue;vec2 d=(w-pond[j].xy)/pond[j].z;float x=length(d)+(nf-.5)*.10;if(x>1.1)continue;float a=atan(d.y,d.x),m=smoothstep(1.02,.94,x);vec3 mud=mix(A*.62,A*.34,smoothstep(1.,.0,x))*(.86+.20*smoothstep(.40,.60,fract(a/6.2831853*3.+x*2.2+t*.35)));o=mix(o,mud,m);o=mix(o,B*1.05,smoothstep(.05,.0,abs(x-1.0))*.6);}
    // the landing: warm flagstones in a ring, arrows that lead to the ramp
    if(ring.z>0.){vec2 d=w-ring.xy;float x=length(d)/ring.z;if(x<1.12){float a=atan(d.y,d.x),v=floor(x*3.),sg=v<1.?0.:fract((a/6.2831853+.5)*(v<2.?8.:14.)+v*.5),gap=min(min(fract(x*3.),1.-fract(x*3.))*ring.z/3.,v<1.?1.:min(sg,1.-sg)*6.2831853*x*ring.z/(v<2.?8.:14.));vec3 st=mix(vec3(.93,.80,.58),vec3(1.,.93,.76),fract(sin(v*7.3+floor((a/6.2831853+.5)*(v<2.?8.:14.)+v*.5)*3.1)*437.5))*(.90+.16*k2);st=mix(vec3(.56,.38,.22),st,smoothstep(.012,.040,gap));float in_=smoothstep(1.02,.99,x);o=mix(o*(1.-.30*smoothstep(1.12,1.,x)),st,in_);
      o=mix(o,ringCol,in_*smoothstep(.90,.93,x)*.95);float ch=fract((d.y+abs(d.x)*.9)*1.35-t*1.1);o=mix(o,mix(ringCol,vec3(1.),.35)*1.05,in_*step(abs(d.x),.36)*step(abs(d.y),.86)*smoothstep(.55,.62,ch)*how.z);}}
   }
   if(s+lap>-.10){
    vec2 a=w*.16+vec2(t*.012,t*.018),b=w*.27-vec2(t*.016,-t*.009);float e=.02,h=n1(a)+n1(b*1.7)*.6,hx=n1(a+vec2(e,0.))+n1(b*1.7+vec2(e,0.))*.6,hz=n1(a+vec2(0.,e))+n1(b*1.7+vec2(0.,e))*.6;vec3 n=normalize(vec3((h-hx)*2.4,1.,(h-hz)*2.4));
    float dp=smoothstep(-.1,3.4,s+(h-.8)*.7);vec3 W=mix(pow(sea1,vec3(2.2)),pow(sea2,vec3(2.2)),dp);W=mix(mix(R*vec3(.62,.86,.84),W,.45),W,smoothstep(-.05,.75,s));
    float ca=abs(n1(w*.34+t*.014)-n1(w*.37-t*.016+.4));W+=pow(sea1,vec3(2.2))*smoothstep(.050,.0,ca)*.26*(1.-dp*.6);W=mix(W,skyCol*1.1,.05+.35*pow(1.-max(0.,dot(n,v)),4.));S+=sunCol*pow(max(0.,dot(reflect(-v,n),sunDir)),60.)*.9;
    // foam at the lip and two lines rolling in
    float foam=smoothstep(.10,.03,abs(s+lap-.02)),f2=fract(s*.62+t*.17+nb*.9);foam=max(foam,smoothstep(.10,.0,abs(f2-.5))*smoothstep(1.9,.2,s)*smoothstep(.40,.56,ns+.12*sin(w.x*2.+w.y))*step(.12,s)*.75);W=mix(W,vec3(.94,.98,1.),foam);
    // rings of the rain
    if(how.y>.02){vec2 c=w*1.25,i=floor(c);float r1=fract(sin(dot(i,vec2(41.3,17.9)))*9543.1),ph=fract(t*.95+r1),l=length(fract(c)-.5-(vec2(fract(r1*31.),fract(r1*77.))-.5)*.5);W=mix(W,vec3(.90,.97,1.),smoothstep(.035,.0,abs(l-ph*.36))*(1.-ph)*step(r1,how.y)*.8);}
    float wi=smoothstep(-.03,.03,s+lap);o=mix(o*(1.-.22*(1.-wi)),W,wi);
   }
   vec3 L=sunCol*(max(0.,sunDir.y)*.8+.2)*mix(1.,sh,.78)+mix(lowCol,skyCol,.92);for(int i=0;i<8;i++){vec3 q3=lamp[i].xyz-vw;float l=dot(q3,q3),x=max(0.,1.-l/(lamp[i].w*lamp[i].w));L+=lampCol[i]*x*x*.55;}
   o=o*L+S*sh;
   for(int i=0;i<8;i++){if(warnB[i].x<=0.)continue;vec2 a=warnA[i].xy,b=warnA[i].zw-a,g=w-a;float L2=dot(b,b),u=L2>0.?clamp(dot(g,b)/L2,0.,1.):0.,x=length(g-b*u)/warnB[i].x,k=warnB[i].y;if(x>1.04||k<=0.)continue;
    vec3 col=warnB[i].z>1.5?vec3(.55,.10,.95):warnB[i].z>.5?vec3(.02,.32,.95):vec3(.95,.02,.06);float full=L2>0.?step(u,k):step(x,k),in_=smoothstep(1.02,.99,x);o=mix(o,col*(.55+.45*full),in_*(.38+.34*full));o=mix(o,mix(col,vec3(1.),.35)*1.5,smoothstep(.90,.93,x)*in_);if(L2>0.){float z=fract(u*sqrt(L2)*1.1-t*1.6+abs(x)*.35);o=mix(o,vec3(1.,.85,.75),smoothstep(.42,.5,z)*smoothstep(.62,.54,z)*step(x,.7)*.75);}}
   f=vec4(tone(o),1.);return;
  }else if(kind==4||kind==8){
   vec2 u=w*.16+vec2(t*.004,-t*.010);float a=n1(u+vec2(n1(u*1.3+t*.006),n1(u*1.1-t*.005))*.22),b=n1(u*3.1+a*.3);float c=kind==8?smoothstep(.27,.42,a*.75+b*.25):smoothstep(.42,.60,a*.75+b*.25);
   vec3 crust=kind==8?vec3(.120,.075,.130)*(.75+.5*b):vec3(.020,.012,.014)*(.6+b);vec3 hot=mix(vec3(1.9,.16,.02),vec3(3.4,1.5,.24),smoothstep(.52,.20,a));o=mix(hot,crust,c)+vec3(1.3,.22,.02)*smoothstep(.10,.0,abs(c-.5)-.3)*(1.-c)*.8;if(kind==8)o=mix(crust,vec3(.62,.17,.07)+vec3(.20,.10,.02)*smoothstep(.5,.2,a),1.-c);
  }else{
   float a=n1(w*.11),b=texture(N,w*.6).g,d=n1(w*1.9);vec3 A=pow(lo,vec3(2.2)),B=pow(hi,vec3(2.2));
   if(kind==1){float s=smoothstep(.35,.65,a*.6+b*.4);o=mix(A,B,s)*(.55+.9*d);float path=smoothstep(.62,.74,n1(w*.07+.31));o=mix(o,vec3(.20,.13,.07)*(.7+.6*b),path*.7);}
   else{float r=sin((w.y*2.2+w.x*.8+a*7.)*3.2);o=mix(A,B,smoothstep(.2,.8,a+r*.10))*(.78+.35*d)+B*max(0.,r)*.05;}
   vec3 L=sunCol*max(0.,sunDir.y)*sh+skyCol*.8;for(int i=0;i<8;i++){vec3 q=lamp[i].xyz-vw;float l=dot(q,q);L+=lampCol[i]*.5*max(0.,1.-l/(lamp[i].w*lamp[i].w*1.6));}
   o*=L*(1.-.45*smoothstep(1.9,1.1,abs(w.x)));}
  f=vec4(tone(mist(o,vw)),1.);}`;

 // The sky behind a level look: from the haze at the horizon up to the dome,
 // with drifting clouds, a sun or moon, and stars at night. rise: how far it
 // has sunk behind someone who climbs. Ground of kind -1 is no ground at all.
 const SVS=`#version 300 es
 layout(location=0) in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,1.,1.);}`;
 const SFS=`#version 300 es
 precision highp float;in vec2 u;out vec4 f;uniform sampler2D N;uniform vec3 top,hor,puff,orb;uniform vec4 disc;uniform vec4 how;uniform float t,wide;
 void main(){float y=clamp(u.y/how.x,0.,1.2);vec3 c=mix(top,hor,smoothstep(.0,1.,pow(y,1.25)));vec2 p=vec2(u.x*wide,u.y);
  if(how.z>0.){vec2 g=(p-vec2(0.,how.w))*46.,i=floor(g),o=fract(g)-.5;float r=fract(sin(dot(i,vec2(12.98,78.2)))*43758.5);vec2 k=vec2(fract(r*17.),fract(r*31.))-.5;float d=length(o-k*.7);c+=how.z*step(.80,r)*smoothstep(.10+.06*fract(r*57.),.0,d)*(.55+.45*sin(t*(1.+r*2.)+r*40.))*smoothstep(1.,.55,y);}
  float d=length((p-vec2(disc.x*wide,disc.y)));
  vec2 w=p*vec2(.95,1.5)+vec2(t*.0025,.13-how.w*1.5);float a=texture(N,w).r*.60+texture(N,w*2.1+.4).r*.27+texture(N,w*4.7+t*.002).r*.13,b=texture(N,w+vec2(.0,.045)).r*.60+texture(N,(w+vec2(.0,.045))*2.1+.4).r*.27+.065;
  float k=smoothstep(.53,.62,a)*how.y*smoothstep(.02,.30,y)*smoothstep(1.15,.8,y);c=mix(c,puff*(.95+clamp((a-b)*1.1,-.09,.05)),k*.92);
  float o=smoothstep(disc.z,disc.z*(how.z>0.?.93:.2),d);c=mix(c,min(vec3(1.),c+orb),o*(how.z>0.?1.:.8));c+=orb*disc.w*exp(-d*7./(disc.z*9.))*.7;f=vec4(c,1.);}`;
 function create(gl,noise){
   const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);return x};
   const program=(a,b)=>{const p=gl.createProgram(),l=[sh(gl.VERTEX_SHADER,a),sh(gl.FRAGMENT_SHADER,b)];l.forEach(s=>gl.attachShader(p,s));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('field: '+gl.getProgramInfoLog(p)+l.map(s=>gl.getShaderInfoLog(s)).join(''));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return {p,u}};
   const body=program(VS,FS),dark=program(DVS,DFS),land=program(GVS,GFS);
   let dome=null;const models={},queue=new Map(),lines=new Map(),still=[];let wide=0,tones=LINES[0];let quad,qv,ready=false,W=0,H=0,ms=null,out=null,sm,lampsN=[],cam=null,deepTex;
   const inst=gl.createBuffer();let room=0,data=new Float32Array(ONE*512);
   // --- the shadow of the sun
   deepTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,deepTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
   for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   sm=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,sm);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,deepTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   quad=gl.createBuffer();qv=gl.createVertexArray();gl.bindVertexArray(qv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   function unpack(raw){
     const n=new DataView(raw).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));let o=4+n;o+=(4-o%4)%4;
     const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,o,head.vb),gl.STATIC_DRAW);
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
   const WHITE=[1,1,1,0],line=(x,y,z,o)=>[x,y,z,o.yaw||0,o.tall?(o.s??1)+10*Math.round(o.tall*100):o.s??1,o.step||0,o.walk||0,o.blow||0,...(o.tint||WHITE),o.side||0,o.ahead||0,o.burn||0,o.hot||0];
   // The lens. Either up the road (a level look with a shifted picture), or
   // from above without foreshortening: pitch and turn, u points to a metre,
   // (x,y) on the screen is where the spot `at` of the ground lies.
   function lens(c){
     const {w,h}=c;
     if(c.pitch===undefined){const D=c.deep,z=c.R*D,p=(FAR+NEAR)/(FAR-NEAR),q=2*FAR*NEAR/(FAR-NEAR),a=2*c.x/w-1,b=2*c.y/h-1;return [new Float32Array([2*z/w,0,0,0, 0,-2*z/h,0,0, a,b,p,1, D*a,D*b+c.up*z*2/h,D*p-q,D]),[0,c.up,-D]]}
     const S=Math.sin(c.pitch),C=Math.cos(c.pitch),s=Math.sin(c.yaw||0),k=Math.cos(c.yaw||0),u=c.u,[X,Z]=c.at,R=c.range||40,rx=[k,0,s],up=[-s*S,C,k*S],f=[-s*C,-S,k*C],ox=X*k+Z*s,oy=-X*s*S+Z*k*S,od=-X*s*C+Z*k*C,A=2*u/w,B=-2*u/h;
     return [new Float32Array([rx[0]*A,up[0]*B,f[0]/R,0, rx[1]*A,up[1]*B,f[1]/R,0, rx[2]*A,up[2]*B,f[2]/R,0, 2*c.x/w-1-ox*A,2*c.y/h-1-oy*B,-od/R,1]),[X-f[0]*30,-f[1]*30,Z-f[2]*30]]
   }
   function sunMatrix(d,m){
     // straight box around what is seen, looked at from the sun
     const f=[-d[0],-d[1],-d[2]],l=Math.hypot(d[0],d[2])||1,r=[d[2]/l,0,-d[0]/l],u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]],c=[m.x||0,0,m.mid],sx=1/m.wide,sy=1/m.long,sz=1/16,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
     return new Float32Array([r[0]*sx,u[0]*sy,f[0]*sz,0,r[1]*sx,u[1]*sy,f[1]*sz,0,r[2]*sx,u[2]*sy,f[2]*sz,0,-dot(r,c)*sx,-dot(u,c)*sy,-dot(f,c)*sz,1])
   }
   return {
     get ready(){return ready},has:n=>!!models[n],high:n=>models[n]?.h||1,
     async load(url){
       const r=await fetch(url);if(!r.ok)throw new Error('field: '+r.status);const s=r.body.pipeThrough(new DecompressionStream('gzip'));unpack(await new Response(s).arrayBuffer())
     },
     unpack,
     clear(){still.length=0},
     // What never moves is set down once, the rest anew for every picture.
     set(name,x,y,z,o={}){if(models[name])still.push([name,line(x,y,z,o)])},
     begin(c){cam=c;queue.clear();lines.clear();wide=c.line??(c.u?1.5/c.u:.016);tones=LINES[c.night?1:0];lampsN=[];for(const [n,v] of still)push(queue,n,v)},
     add(name,x,y,z,o={}){if(!models[name])return;const v=line(x,y,z,o);push(queue,name,v);const k=wide&&o.line!==0&&!(o.burn>0)?o.line??INK.get(name):undefined;if(k!==undefined){const c=tones[k];v[8]=c[0];v[9]=c[1];v[10]=c[2];v[11]=1;push(lines,name,v)}},
     lamp(x,y,z,r,col,a){lampsN.push([a*r,x,y,z,r,col[0]*a,col[1]*a,col[2]*a])},
     // -> a texture with the finished picture, its first row at the top
     draw(w,h,time,m,fine=true){
       size(w,h,fine);const S=sunMatrix(m.sun,m.box),n=[...queue].filter(q=>q[1].n),ln=[...lines].filter(q=>q[1].n);let total=0;for(const [,q] of[...n,...ln]){q.at=total;total+=q.n}
       if(data.length<total*ONE)data=new Float32Array(total*ONE*1.5|0);for(const [,q] of[...n,...ln])for(let i=0,b=q.at*ONE,e=q.n*ONE;i<e;i++)data[b+i]=q.v[i];
       gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,inst);if(room<data.byteLength){room=data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,room,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,total*ONE);
       const run=(P,skip,l=n)=>{for(const [name,q] of l){if(skip&&skip.has(name))continue;const d=models[name];gl.bindVertexArray(d.a);for(let i=0;i<4;i++)gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,ONE*4,(q.at*ONE+i*4)*4);gl.uniform3fv(P.u.piv,d.piv);gl.uniform1f(P.u.unit,d.s);gl.drawElementsInstanced(gl.TRIANGLES,d.i,gl.UNSIGNED_SHORT,d.i0*2,q.n)}};
       gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noise);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
       gl.bindFramebuffer(gl.FRAMEBUFFER,sm);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dark.p);gl.uniformMatrix4fv(dark.u.sun,false,S);gl.uniform1i(dark.u.N,0);gl.cullFace(gl.FRONT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);run(dark,m.flat);gl.disable(gl.POLYGON_OFFSET_FILL);
       gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,w,h);gl.clearColor(...m.sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
       if(m.dome){const q=m.dome;dome||=program(SVS,SFS);gl.useProgram(dome.p);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(dome.u.N,0);gl.uniform3fv(dome.u.top,q.top);gl.uniform3fv(dome.u.hor,m.sky);gl.uniform3fv(dome.u.puff,q.puff);gl.uniform3fv(dome.u.orb,q.orb);gl.uniform4fv(dome.u.disc,q.disc);gl.uniform4f(dome.u.how,q.low||cam.y/cam.h,q.clouds,q.stars||0,q.rise||0);gl.uniform1f(dome.u.t,time);gl.uniform1f(dome.u.wide,w/h);gl.bindVertexArray(qv);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)}
       gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,deepTex);
       lampsN.sort((a,b)=>b[0]-a[0]);const la=new Float32Array(32),lc=new Float32Array(24);lampsN.slice(0,8).forEach((q,i)=>{la.set(q.slice(1,5),i*4);lc.set(q.slice(5),i*3)});for(let i=lampsN.length;i<8;i++)la[i*4+3]=.001;
       const [look,eye]=lens(cam);
       const light=P=>{const u=P.u;gl.useProgram(P.p);gl.uniformMatrix4fv(u.sun,false,S);gl.uniform1i(u.N,0);gl.uniform1i(u.M,1);gl.uniform3fv(u.sunDir,m.sun);gl.uniform3fv(u.sunCol,m.sunCol);gl.uniform3fv(u.skyCol,m.skyCol);gl.uniform3fv(u.lowCol,m.lowCol);gl.uniform3fv(u.fog,m.fog);gl.uniform4fv(u.fogs,m.fogs);gl.uniform3f(u.eyeAt,...eye);gl.uniform1f(u.t,time);gl.uniform1f(u.mild,m.mild||0);gl.uniform4fv(u.lamp,la);gl.uniform3fv(u.lampCol,lc);gl.uniformMatrix4fv(u.view,false,look)};
       // The picture is kept upside down, so front and back change places.
       light(body);gl.uniform1f(body.u.line,0);gl.cullFace(gl.FRONT);run(body);if(ln.length){gl.uniform1f(body.u.line,wide);gl.cullFace(gl.BACK);run(body,null,ln);gl.uniform1f(body.u.line,0)}gl.disable(gl.CULL_FACE);
       if(m.kind>=0){light(land);gl.uniform1i(land.u.kind,m.kind);gl.uniform3fv(land.u.hi,m.hi);gl.uniform3fv(land.u.lo,m.lo);gl.uniform1f(land.u.low,m.low);gl.uniform4fv(land.u.area,m.area||[0,21.5,30,26.5]);if(m.kind===5){gl.uniform1f(land.u.flat_,Math.sin(cam.pitch));gl.uniform4fv(land.u.melt,m.melt);if(m.warnA){gl.uniform4fv(land.u.warnA,m.warnA);gl.uniform4fv(land.u.warnB,m.warnB)}gl.uniform4fv(land.u.ring,m.ring||[0,0,0,0]);gl.uniform3fv(land.u.ringCol,m.ringCol||[1,1,1]);gl.uniform4fv(land.u.pond,m.pond)}if(m.kind===9){gl.uniform4fv(land.u.isle,m.isle);gl.uniform4fv(land.u.how,m.how);gl.uniform3fv(land.u.rim,m.rim);gl.uniform3fv(land.u.sea1,m.sea1);gl.uniform3fv(land.u.sea2,m.sea2);gl.uniform4fv(land.u.pond,m.pond);gl.uniform4fv(land.u.warnA,m.warnA);gl.uniform4fv(land.u.warnB,m.warnB);gl.uniform4fv(land.u.ring,m.ring);gl.uniform3fv(land.u.ringCol,m.ringCol)}gl.bindVertexArray(qv);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(m.road){const q=m.road;gl.uniform1i(land.u.kind,10);gl.uniform3fv(land.u.hi,q.hi);gl.uniform3fv(land.u.lo,q.lo);gl.uniform1f(land.u.low,q.y);gl.uniform4fv(land.u.area,q.area);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}gl.bindVertexArray(null)}gl.disable(gl.DEPTH_TEST);
       gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,out.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);return out.x
     },
     get load3(){let a=0,b=0;for(const [n,q] of queue){a+=q.n;b+=q.n*models[n].i/3}return [a,b]}
   }
 }
 // One field for all games, kept with the light it belongs to. Files of models
 // are fetched once; got(files): all there.
 function of(light,files){
   if(light.field===undefined){
     let f=null;try{f=globalThis.DecompressionStream?create(light.gl,light.noise):null}catch(e){console.warn(e.message)}
     light.field=f;light.again=()=>{light.field=undefined;light.war=(light.war||0)+1};if(f){f.files=new Map();f.got=l=>l.every(q=>f.files.get(q)===true)}
   }
   const f=light.field;if(f)for(const q of files)if(!f.files.has(q)){f.files.set(q,false);f.load(q).then(()=>f.files.set(q,true)).catch(e=>{console.warn(e.message);f.lost=true})}
   return f
 }
 return Object.freeze({create,of})
})();
