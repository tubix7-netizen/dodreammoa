// node somang/buildings-smoke.cjs
// The painted village in a real browser: every house, stall and tree is
// drawn whole, nothing cut off at the edge of its picture.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const root=path.join(__dirname,'..');
const server=http.createServer((q,r)=>{
  const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:400,height:860}});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto('http://127.0.0.1:'+server.address().port+'/somang/index.html');
    await page.waitForFunction(()=>globalThis.TownTerrain&&globalThis.TownPlan);
    // Paint each level of a full village straight through the terrain.
    for(const level of [1,5,9]){
      const cut=await page.evaluate(level=>{
        const S={level,places:TownPlan.places.map(()=>({b:'well',lv:1})),festival:{season:0}};
        TownPlan.occupy(S.places);TownTerrain.render(S,false,true,n=>'art/'+n+'.webp');
        const bad=[],props=[...document.querySelectorAll('.streetProp')].filter(e=>e.querySelector('canvas'));
        for(const el of props){
          const c=el.querySelector('canvas:not(.bldShade)'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const row=y=>{let n=0;for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>60)n++;return n/c.width};
          let foot=-1,head=-1;
          for(let y=c.height-1;y>=0&&foot<0;y--)if(row(y)>.06)foot=y;
          for(let y=0;y<c.height&&head<0;y++)if(row(y)>.06)head=y;
          const gap=1-(foot+1)/c.height;
          if(foot<0||row(c.height-1)>.02||gap>.12||(foot-head)/c.height<.55)bad.push(el.className+' foot '+gap.toFixed(2)+' edge '+row(c.height-1).toFixed(2))
        }
        return {bad,count:props.length}
      },level);
      assert(cut.count>=20,'the village has its houses and trees: '+cut.count);
      assert.deepEqual(cut.bad,[],'pictures drawn whole at level '+level);
    }
    assert.deepEqual(errors,[]);
    console.log('buildings smoke: ok')
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
