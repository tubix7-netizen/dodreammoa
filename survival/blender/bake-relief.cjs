// Build two GPU atlases and a small CPU terrain sheet. See MATERIALS.md.
// node survival/blender/bake-relief.cjs <download-directory> [texture-edge]
// Each layer is independent at runtime, including its filtered mip chain.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const source = process.argv[2], edge = Number(process.argv[3] || 672);
const output = path.join(__dirname, "../art");
const tiles = ["cobblestone_05",
  "stone_wall",
  "damaged_plaster",
  "weathered_planks",
  "forest_leaves_04",
  "forrest_ground_01",
  "cobblestone_floor_13",
  "cliff_side",
  "forrest_ground_03"];
async function bake(){
  if(!source || !Number.isInteger(edge) || edge<64) throw Error("Expected source directory and optional texture resolution");
  const side=3*edge, dest=[Buffer.alloc(side*side*3),Buffer.alloc(side*side*3)];
  for(const [slot,name] of tiles.entries()){
    const [c,n,a,h]=await Promise.all(["diff","nor_gl","arm","disp"].map(type=>
      sharp(path.join(source,name+"_"+type+".jpg")).resize(edge,edge).toColourspace("srgb").removeAlpha().raw().toBuffer()
    ));
    // Centre each normal field and depth range. Different scans use
    // different reference planes. ARM's red channel is absent on floor 13.
    const count=edge*edge, avg=(b,ch=0)=>{
      let sum=0;for(let i=ch;i<b.length;i+=3)sum+=b[i];return sum/count
    };
    const mx=avg(n),my=avg(n,1),height=avg(h),ao=avg(a),rough=avg(a,1);
    const spread=(b,ch=0)=>{
      let mean=avg(b,ch),sum=0;
      for(let i=ch;i<b.length;i+=3)sum+=(b[i]-mean)**2;
      return Math.sqrt(sum/count)
    };
    const contrast=48/Math.max(12,spread(h));
    const sat=x=>Math.max(0,Math.min(255,Math.round(x)));
    for(let y=0,i=0;y<edge;y++){
      let j=((Math.floor(slot/3)*edge+y)*side+slot%3*edge)*3;
      for(let x=0;x<edge;x++,i+=3,j+=3){
        const shade=ao<15?1:Math.min(1.08,1+.59*(a[i]-ao)/255);
        for(let k=0;k<3;k++)dest[0][j+k]=sat(c[i+k]*shade);
        dest[1][j]=sat(128+(n[i]-mx)*1.21);
        dest[1][j+1]=sat(128+(n[i+1]-my)*1.21);
        // Shallow depressions retain water. Use the original roughness
        // to break up the dry highlights inside the same 8-bit channel.
        dest[1][j+2]=sat(128+(h[i]-height)*contrast+(a[i+1]-rough)*.54);
      }
    }
  }
  fs.mkdirSync(output,{recursive:true});
  const raw={width:side,height:side,channels:3};
  // Only the four outdoor colours are needed on the low setting.
  const patches=await Promise.all([0,4,5,8].map(async (k,i)=>({
    input:await sharp(dest[0],{raw}).extract({left:k%3*edge,top:Math.floor(k/3)*edge,width:edge,height:edge})
      .resize(256,256).png().toBuffer(),left:i%2*256,top:Math.floor(i/2)*256
  })));
  const compact=await sharp({create:{width:512,height:512,channels:3,background:"#000"}})
    .composite(patches).webp({quality:78,effort:5}).toFile(path.join(output,"footpath.webp"));
  console.log("footpath",compact.size);
  for(const [i,label] of ["limestone","relief"].entries()){
    const {size}=await sharp(dest[i],{raw})
      .webp({quality:i?88:83,effort:5,smartSubsample:true}).toFile(path.join(output,label+".webp"));
    console.log(label,size)
  }
}
bake().catch(e=>{console.error(e);process.exitCode=1});
