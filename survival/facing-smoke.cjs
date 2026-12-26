/* node survival/facing-smoke.cjs [worlds] — generated floor plans, both cameras, legacy saves. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8').replace("LAND=2","LAND="+(process.env.LAND||2));
const worlds=Number(process.argv[2]??8);
assert(Number.isSafeInteger(worlds)&&worlds>0);
const saves=new Map();
const shell={window:{},document:{getElementById(){return null}},
  assert,console,performance,worlds,setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}};

function tests(){
  showIntro=toast=say=openMap=()=>{};
  OPT.snd=0;OPT.tipDone=1;Math.random=mulberry(425);
  setup={job:'scout',risk:'normal',trait:'plain',death:'legacy',view:'quarter'};
  let checked=0,wardrobes=0,chests=0,legacy=0;
  const directions=new Set(),sprites=new Map();
  const rows=()=>OB.filter(o=>{
    const k=countryCell(o);
    return st[k]===FURN&&OB[oid[k]]===o&&bid[k]>=0
  });
  const roomState=()=>rows().map(o=>[o.t,o.x,o.y,o.b,o.inv&&packI(o.inv)]);
  const vector=d=>Math.abs(d)===MW?[0,d/MW]:[d,0];
  const degree=d=>{const [x,y]=vector(d);return Math.atan2(y,x)};
  function save(){
    saveGame();assert(!window.__svSaveErr,window.__svSaveErr);return hasSave()
  }
  function reload(data){
    loadGame(data);EN=[];NZ=[];FX=[];computeVis();sessionStart(false)
  }
  function inspect(old){
    const offsets=[1,-1,MW,-MW];
    const spawn=[P.x,P.y,P.fa];
    const all=rows(),result=[];
    G.ev.survivor??={view:'quarter'};
    for(const o of all){
      const k=countryCell(o),b=bid[k],d=furnitureFront(k);
      const note=[G.seed,MW,b,o.t,o.x,o.y,d].join('/');
      assert(offsets.includes(d),'non-cardinal front '+note);
      const free=offsets.filter(a=>bid[k+a]===b&&!solid(k+a));
      // Very early saves contain jammed corners. Keep the original furniture
      // and enforce a clear approach on every tile with a usable neighbour.
      if(!old||free.length){
        assert(free.includes(d),'blocked front '+note);
        if(!old&&['shelf','oven','smith','carp','scrollbox'].includes(o.t)&&free.some(a=>st[k-a]===WALL))
          assert.equal(st[k-d],WALL,'wall fitting floats away from the wall '+note);
        P.x=(k+d)%MW+.5;P.y=((k+d)/MW|0)+.5;
        P.fa=degree(-d);
        assert(lootReach(o.x+.5,o.y+.5,1.75),'unreachable '+note);
        if(closet(o)){
          assert(hideReach(o),'inaccessible wardrobe '+note);
          assert(Math.abs(angD(coverAngle(o),degree(d)))<1e-6,'wrong exit '+note);
          if(!old){
            directions.add(d);
            if(!sprites.has(d))sprites.set(d,quarter(o))
          }
          wardrobes++
        }
      }
      G.ev.survivor.playMode='survival';G.ev.survivor.view='first';
      assert.equal(furnitureFront(k),d,'turned to face the player '+note);
      [P.x,P.y,P.fa]=spawn;
      G.ev.survivor.playMode='adventure';G.ev.survivor.view='quarter';
      assert.equal(furnitureFront(k),d,'camera changed facing '+note);
      result.push([k,d]);checked++
    }
    return result
  }
  // Only stub canvas transfer. The actual quarter-view z-buffer must
  // produce a different cabinet face for each cardinal direction.
  function quarter(o){
    const saved=cx,create=document.createElement;
    let image;
    document.createElement=()=>{
      const canvas={};
      canvas.getContext=()=>({
        createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
        putImageData:img=>{canvas.pixels=img.data},
        createRadialGradient:()=>({addColorStop(){}}),
        translate(){},scale(){},fillRect(){},save(){},restore(){}
      });
      return canvas
    };
    cx={save(){},restore(){},drawImage(canvas){
      image=canvas.pixels;
      assert(!image.subarray(0,canvas.width*4).some(v=>v),o.t+' clipped along top')
    }};
    try{
      assert(fpFurniture.isoProp(o,80,96,1,1,false),o.t+' fell back to fixed artwork');
      assert(image?.some(v=>v),'empty quarter-view sprite');
      return image.reduce((h,v)=>Math.imul(h,31)+v|0,0)
    }finally{cx=saved;document.createElement=create}
  }
  function camera(){
    const r={w:120,h:90,wallQ:new Float32Array(120),main:{data:new Uint32Array(120*90)}};
    fpAir={day:1,lamp:0,flicker:1,mist:.04,r:201,g:195,b:182,cave:false,still:false};
    fpEye=1.12;
    const before=[P.x,P.y,P.fa];
    for(const o of rows().filter(o=>o.b===G.home)){
      const k=countryCell(o),d=furnitureFront(k),[dx,dy]=vector(d);
      const x=o.x+.5+dx,y=o.y+.5+dy;
      function frame(offset=0){
        P.x=fpX=x+dy*offset;P.y=fpY=y-dx*offset;
        P.fa=Math.atan2(o.y+.5-fpY,o.x+.5-fpX);
        fpFurniture.prepare(r,Math.cos(P.fa),Math.sin(P.fa),60);
        const item=r.items.find(it=>it.k===k);
        assert(item&&item.pose,'missing camera mesh '+o.t);
        assert.equal(item.pose.fx+item.pose.fy*MW,d,'first-person facing '+o.t);
        return item
      }
      G.ev.survivor.playMode='survival';G.ev.survivor.view='first';
      const pose=frame().pose;
      assert.deepEqual(frame(.25).pose,pose,'camera swivel '+o.t);
      if(closet(o))assert.equal(frame().id,'wardrobe');
      if(o.t==='chest'){
        const inv=o.inv;o.inv=[{id:'bread',n:1}];
        const closed=frame(),shutSprite=quarter(o);
        assert.equal(closed.id,'chest');
        P.act={container:o,t:.45,d:1};
        const lifting=frame(),liftingSprite=quarter(o);
        P.act=null;o.inv=[];
        const open=frame(),openSprite=quarter(o);
        assert.equal(new Set([shutSprite,liftingSprite,openSprite]).size,3,'frozen quarter-view lid');
        assert.equal(open.id,'open');
        assert.deepEqual(closed.pose,lifting.pose);assert.deepEqual(closed.pose,open.pose);
        assert.notDeepEqual(closed.bones.lid,lifting.bones.lid);
        assert.notDeepEqual(lifting.bones.lid,open.bones.lid);
        assert.equal(furnitureFront(k),d,'empty chest swivel');
        o.inv=inv;chests++
      }
      G.ev.survivor.playMode='adventure';G.ev.survivor.view='quarter'
    }
    [P.x,P.y,P.fa]=before
  }
  function hide(view){
    G.ev.survivor.playMode=view==='quarter'?'adventure':'survival';G.ev.survivor.view=view;
    const o=rows().find(o=>o.b===G.home&&closet(o)),k=countryCell(o),d=furnitureFront(k);
    [P.x,P.y,P.fa]=[(k+d)%MW+.5,((k+d)/MW|0)+.5,degree(-d)];computeVis();
    enterHide(o);assert(P.act);
    const action=P.act;P.act=null;action.fn();
    assert(hiding()&&hideObject()===o);
    assert(Math.abs(angD(P.fa,degree(d)))<1e-6,'facing away while hidden');
    reload(save());assert(hiding()&&countryCell(hideObject())===k);
    assert.equal(furnitureFront(k),d);
    assert(Math.abs(angD(P.fa,degree(d)))<1e-6,'hidden view rotated on reload');
    leaveHide()
  }
  function verify(old){
    const state=roomState(),fronts=inspect(old);
    if(!old)camera();
    const saved=save();
    reload(saved);
    assert.deepEqual(roomState(),state,'moved furniture or changed supplies');
    assert.deepEqual(rows().map(o=>[countryCell(o),furnitureFront(countryCell(o))]),fronts,'save changed facing')
  }
  const seeds=[0,1,2,420,4294967295,4260046087,535203442];
  for(let i=0;i<worlds;i++){
    const seed=seeds[i]??(Math.imul(i,0x9e3779b1)>>>0);
    newGame('d40',seed);EN=[];PANEL=null;
    verify(false);if(i<2)hide(i?'first':'quarter')
  }
  assert.equal(chests,worlds);assert.equal(directions.size,4,'missing a wardrobe orientation');
  assert.equal(new Set(sprites.values()).size,4,'quarter-view sprite ignored orientation');
  // Restore each historical row width with its own generator flags.
  for(const flags of [{},{openCountry:true},{openCountry:true,outskirts:1},{openCountry:true,outskirts:1,halls:1}]){
    const a=genMap(420,{g:{ev:flags}});
    G=newG(420,'d40');G.home=a.home;Object.assign(G.ev,flags);
    P=newPlayer(a.sx,a.sy);EN=[];GI=[];FX=[];NZ=[];computeVis();sessionStart(false);
    verify(true);legacy++
  }
  console.log({worlds,legacy,checked,wardrobes,chests})
}
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, '('+tests.toString()+')();\n})();'),shell);
