// node survival/blender/mesh-bake.cjs path/to/MeshyGLBs [model ...]
// Rebuild the small in-game meshes from the original GLBs listed in tasks.json.
// Only this offline step needs sharp. No loader, account or CDN in the game.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const src=path.resolve(process.argv[2]),out=path.resolve(__dirname,'../art/night');
const catalog=JSON.parse(fs.readFileSync(path.join(src,'tasks.json')));
fs.mkdirSync(out,{recursive:true});
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const names=['hips','body','head'];
for(const s of [-1,1])for(const bone of ['arm','fore','hand','thigh','shin','foot'])names.push(bone+s);
const shadow=new Set(['brute','runner','shade','whisper']);
function openGLB(file){
  const b=fs.readFileSync(file),end=20+b.readUInt32LE(12),m=JSON.parse(b.subarray(20,end)),bin=b.subarray(end+8);
  assert(b.readUInt32LE(0)===0x46546c67&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length);
  assert(m.meshes.length===1&&m.meshes[0].primitives.length===1&&m.buffers.length===1);
  function view(id){
    const v=m.bufferViews[id],o=v.byteOffset||0;
    return bin.subarray(o,o+v.byteLength)
  }
  function accessor(i){
    const a=m.accessors[i],v=m.bufferViews[a.bufferView],data=view(a.bufferView);
    const C=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];
    const size=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[a.type];
    assert(C&&size&&!a.sparse&&(!v.byteStride||v.byteStride===C.BYTES_PER_ELEMENT*size));
    return new C(data.buffer,data.byteOffset+(a.byteOffset||0),a.count*size)
  }
  function texture(info){return view(m.images[m.textures[info.index].source].bufferView)}
  const p=m.meshes[0].primitives[0],a=p.attributes,idx=accessor(p.indices);
  const pos=accessor(a.POSITION),uv=accessor(a.TEXCOORD_0),box=m.accessors[a.POSITION];
  const material=m.materials[p.material],pbr=material.pbrMetallicRoughness;
  assert(pos.length/3<65536&&idx.every(i=>i<pos.length/3));
  const skin=m.skins?.[0],bones=[],socket={};
  if(skin){
    const inverse=accessor(skin.inverseBindMatrices);
    for(let i=0;i<skin.joints.length;i++){
      const name=m.nodes[skin.joints[i]].name.split(':').pop(),m0=inverse.subarray(i*16);
      // Meshy Mixamo inverse bind matrices are orthonormal with translation.
      const p=[0,4,8].map(j=>-(m0[j]*m0[12]+m0[j+1]*m0[13]+m0[j+2]*m0[14]));
      // Auxiliary twist bones in some Meshy rigs have generic names.
      // They follow their nearest named ancestor, including wrists and knees.
      let node=m.nodes[skin.joints[i]];
      while(node&&/^Bone_/.test(node.name)){
        const idx=m.nodes.indexOf(node);
        node=m.nodes.find(n=>n.children?.includes(idx))
      }
      bones.push(node?node.name.split(':').pop():name);socket[name]=p
    }
  }
  return {idx:new Uint16Array(idx),pos,uv,box,socket,bones,
    joints:skin&&accessor(a.JOINTS_0),weights:skin&&accessor(a.WEIGHTS_0),
    color:texture(pbr.baseColorTexture),normal:texture(material.normalTexture),metal:texture(pbr.metallicRoughnessTexture)}
}
function local(name){
  const side=name.startsWith('Left')?1:-1;
  if(/Head|Neck/.test(name))return 'head';
  if(/Hand/.test(name))return 'hand'+side;
  if(/ForeArm/.test(name))return 'fore'+side;
  if(/Arm/.test(name))return 'arm'+side;
  if(/UpLeg/.test(name))return 'thigh'+side;
  if(/Leg/.test(name))return 'shin'+side;
  if(/Toe|Foot/.test(name))return 'foot'+side;
  return /Hip|Bone_/.test(name)?'hips':'body'
}
// Canonical bind pose of the live solver: Z up, +Y forward, hands below
// elbows. Use each character's own shoulder and forearm bases. The giant
// already has bent arms while the other characters arrive in a T pose.
function bind(g,id){
  const {socket:o,pos,bones,weights,joints,box}=g;
  const height=box.max[1]-box.min[1],n=pos.length/3;
  const coords=new Float32Array(n*3),slots=new Uint8Array(n*4),mix=new Uint8Array(n*4);
  const scale=(id==='guard'?1.63:id==='medic'?1.46:1.515)/height;
  function arm(side,base,next,z0,length){
    const [x,y,z]=o[base],to=o[next],dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
    const d=Math.hypot(dx,dy,dz),nd=Math.hypot(dx,dy)||1;
    const right=side===1?1:-1;
    const phi=dx/nd*right,theta=dy/nd*right;
    return (X,Y,Z)=>{
      const a=X-x,b=Y-y,c=Z-z,along=(a*dx+b*dy+c*dz)/d;
      const transverse=(b*phi-a*theta)*scale;
      const second=(c-along*dz/d)*d/nd*scale;
      const r=id==='brute'?.296:.202;
      const height=z0-along*length/d;
      // Ease straight T-pose fingers into a relaxed curl. Leave long claws intact.
      const grip=shadow.has(id)?0:clamp((.60-height)/.17,0,1);
      const offset=shadow.has(id)?z*scale:(z*scale)*clamp((height-.65)/.43,0,1);
      return [side*(r+transverse-.043*grip*grip),second+offset+.018*grip,height+.039*grip*grip]
    }
  }
  const sockets={};
  if(bones.length){
    assert(o.Hips&&o.LeftArm&&o.RightHand);
    for(const s of [-1,1]){
      const t=s===1?'Left':'Right',hand=t+'Hand';
      sockets['arm'+s]=arm(s,t+'Arm',t+'ForeArm',1.145,.28);
      sockets['fore'+s]=arm(s,t+'ForeArm',hand,.865,.255);
      sockets['hand'+s]=sockets['fore'+s]
    }
  }
  for(let i=0;i<n;i++){
    const j=3*i,k=4*i,x=pos[j],y=pos[j+1],z=pos[j+2];
    if(!bones.length){
      function coord(v,t){return (v-box.min[t])/(box.max[t]-box.min[t])}
      coords.set([coord(x,0)-.5,coord(z,2)-.5,coord(y,1)],j);
      mix[k]=255;continue
    }
    let total=0,largest=0;
    const tags=new Map();
    for(let t=0;t<4;t++){
      const w=weights[k+t];if(!w)continue;
      const part=local(bones[joints[k+t]]);
      tags.set(part,(tags.get(part)||0)+w)
    }
    const entries=[...tags].sort((a,b)=>b[1]-a[1]);
    for(const [part,w] of entries){
      const h=names.indexOf(part);assert(h>=0);
      const p=sockets[part]?sockets[part](x,y,z):[x*scale,z*scale,(y-box.min[1])*scale];
      for(let c=0;c<3;c++)coords[j+c]+=p[c]*w;
      slots[k+largest]=h;mix[k+largest]=Math.round(255*w);
      total+=mix[k+largest];largest++
    }
    assert(total>=253&&total<=257);
    mix[k]+=255-total
  }
  // A change from right-handed Y-up to Z-up reverses the winding.
  for(let i=0;i<g.idx.length;i+=3){
    const a=g.idx[i+1];g.idx[i+1]=g.idx[i+2];g.idx[i+2]=a
  }
  return {coords,slots,mix}
}
// Smooth normals across the duplicate positions on UV seams. Preserve sharp
// boundaries at lids and corners instead of averaging through a right angle.
function normals(p,ix,person){
  const sum=new Float32Array(p.length),groups=new Map();
  for(let k=0;k<ix.length;k+=3){
    const i=3*ix[k],j=3*ix[k+1],l=3*ix[k+2],a=p[j]-p[i],b=p[j+1]-p[i+1],c=p[j+2]-p[i+2],
      x=p[l]-p[i],y=p[l+1]-p[i+1],z=p[l+2]-p[i+2];
    const u=b*z-c*y,v=c*x-a*z,w=a*y-b*x,d=1/Math.sqrt(Math.max(1e-10,Math.hypot(u,v,w)));
    for(const q of [i,j,l]){sum[q]+=u*d;sum[q+1]+=v*d;sum[q+2]+=w*d}
  }
  for(let i=0;i<p.length;i+=3){
    const key=[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*20000)).join('/');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i)
  }
  const out=new Float32Array(p.length);
  for(const ids of groups.values())for(const i of ids){
    let x=0,y=0,z=0;
    for(const j of ids){
      const d=sum[i]*sum[j]+sum[i+1]*sum[j+1]+sum[i+2]*sum[j+2];
      if(i!==j&&d<(person?-.24:.45)*Math.hypot(sum[i],sum[i+1],sum[i+2])*Math.hypot(sum[j],sum[j+1],sum[j+2]))continue;
      x+=sum[j];y+=sum[j+1];z+=sum[j+2]
    }
    const d=Math.hypot(x,y,z)||1;out.set([x/d,y/d,z/d],i)
  }
  return out
}

// Horizon visibility baked once per vertex, sampling a Fibonacci sphere.
// The sky is weighted towards the top and hidden seams receive less light.
function accessibility(p,ix,norm){
  const S=256,m=S/2,depth=new Float32Array(S*S),q=new Float32Array(p.length);
  const hits=new Float32Array(p.length/3),energy=new Float32Array(hits.length);
  const scale=110/Math.max(.8,...p);
  for(let pass=0;pass<40;pass++){
    const dz=(pass+.5)/20-1,a=pass*2.39996323,c=Math.cos(a),s=Math.sin(a);
    const r=Math.sqrt(1-dz*dz),dx=c*r,dy=s*r;
    depth.fill(-1e6);
    for(let j=0;j<p.length;j+=3){
      const x=p[j],y=p[j+1],z=p[j+2],u=x*c+y*s;
      q[j]=m+scale*(y*c-x*s);q[j+1]=m+scale*(z*r-u*dz);
      q[j+2]=(u*r+z*dz)*scale
    }
    for(let t=0;t<ix.length;t+=3){
      const i=ix[t]*3,j=ix[t+1]*3,k=ix[t+2]*3;
      const x=q[i],y=q[i+1],z=q[i+2],u=q[j]-x,v=q[j+1]-y,r=q[k]-x,h=q[k+1]-y;
      const det=u*h-v*r;if(Math.abs(det)<.0001)continue;
      const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r))),x1=Math.min(S-1,Math.floor(x+Math.max(0,u,r)));
      const y0=Math.max(0,Math.ceil(y+Math.min(0,v,h))),y1=Math.min(S-1,Math.floor(y+Math.max(0,v,h)));
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
        const a=((px-x)*h-(py-y)*r)/det,b=((py-y)*u-(px-x)*v)/det;
        if(a<0||b<0||a+b>1)continue;
        const pos=px+S*py;
        depth[pos]=Math.max(depth[pos],z+a*(q[j+2]-z)+b*(q[k+2]-z))
      }
    }
    for(let i=0,j=0;i<hits.length;i++,j+=3){
      const light=norm[j]*dx+norm[j+1]*dy+norm[j+2]*dz;
      if(light<=0)continue;
      const w=light*(.75+.25*dz);
      energy[i]+=w;
      if(depth[Math.round(q[j])+S*Math.round(q[j+1])]<q[j+2]+1.6/Math.max(.24,light))hits[i]+=w
    }
  }
  return hits.map((v,i)=>energy[i]?v/energy[i]:1)
}
// The source tree has closed polygon blocks for its distant foliage.
// Keep the continuous trunk and woody forks. Leaf clusters are rendered
// separately so that light, wind and movement can pass between leaves.
function oliveWood(points,indices){
  const weld=new Map(),representative=[],edges=[];
  let root=0;
  for(let j=0;j<points.length;j+=3){
    const key=[0,1,2].map(k=>Math.round(points[j+k]*20000)).join('/');
    if(!weld.has(key))weld.set(key,j/3);
    representative.push(weld.get(key));
    if(points[j+2]<points[root*3+2])root=j/3;
    edges.push([])
  }
  for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
    const a=representative[indices[i+j]],b=representative[indices[i+(j+1)%3]];
    edges[a].push(b);edges[b].push(a)
  }
  const wood=new Set(),stack=[representative[root]];
  while(stack.length){
    const a=stack.pop();
    if(!wood.has(a)){wood.add(a);stack.push(...edges[a])}
  }
  const trunk=indices.filter(i=>wood.has(representative[i]));
  assert(trunk.length%3===0&&trunk.length>indices.length*.65);
  return trunk
}
async function encode(id){
  const task=catalog[id],g=openGLB(path.join(src,task.source)),person=!!g.joints,voidBody=shadow.has(id);
  const {coords:p,mix,slots}=bind(g,id),{uv}=g;
  const idx=id==="olive"?oliveWood(p,g.idx):g.idx;
  const n=p.length/3,flat=normals(p,idx,person);
  const ao=voidBody?null:accessibility(p,idx,flat);
  // XYZ in 1/8192 game units; signed normal + occlusion; UV; four joints
  // and weights. Two reserved bytes for the surface of the eye sockets.
  const vert=Buffer.alloc(24*n);
  for(let i=0,t=0;i<n;i++,t+=24){
    for(let j=0;j<3;j++){
      vert.writeInt16LE(Math.round(p[3*i+j]*8192),t+j*2);
      vert.writeInt8(Math.round(flat[3*i+j]*127),t+j+6)
    }
    vert[t+9]=ao?Math.round(255*ao[i]):255;
    for(let j=0;j<2;j++)vert.writeUInt16LE(Math.round(clamp(uv[i*2+j],0,1)*65535),t+10+j*2);
    for(let j=0;j<4;j++){vert[t+14+j]=slots[4*i+j];vert[t+18+j]=mix[4*i+j]}
  }
  // A shadow has no diffuse map, so no portrait or surface details can
  // reappear with a bright torch or on a low quality display.
  const size=person?1024:id==='jar'?512:768;
  const color=voidBody?Buffer.alloc(0):await sharp(g.color).resize(size,size).removeAlpha().webp({quality:87,effort:5}).toBuffer();
  let normal=Buffer.alloc(0);
  if(!voidBody){
    const w=person?512:384;
    const chan=image=>sharp(image).resize(w,w).removeAlpha().raw().toBuffer();
    const [bump,metal]=await Promise.all([chan(g.normal),chan(g.metal)]);
    assert.equal(bump.length,w*w*3);
    for(let i=2;i<bump.length;i+=3)bump[i]=clamp(255-metal[i-1]+.35*metal[i],0,255);
    normal=await sharp(bump,{raw:{width:w,height:w,channels:3}}).webp({quality:75,effort:4}).toBuffer()
  }
  const header=Buffer.alloc(32);
  header.write('SVM1');
  [n,idx.length,color.length,normal.length,person?1:0,voidBody?1:0,24].forEach((v,i)=>header.writeUInt32LE(v,4+i*4));
  const blob=Buffer.concat([header,vert,Buffer.from(idx.buffer),color,normal]);
  fs.writeFileSync(path.join(out,id+'.svm'),blob);
  console.log(id,n,idx.length/3,blob.length)
}
(async()=>{
  for(const id of process.argv.length>3?process.argv.slice(3):Object.keys(catalog))await encode(id)
})().catch(e=>{console.error(e);process.exitCode=1});
