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
        const bad=[],props=[...document.querySelectorAll('.streetProp')].filter(e=>e.querySelector('.propPic'));
        for(const el of props){
          const p=el.querySelector('.propPic'),c=document.createElement('canvas');c.width=p.naturalWidth||p.width;c.height=p.naturalHeight||p.height;c.getContext('2d').drawImage(p,0,0);
          const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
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
    // Light on its feet: what a phone has to carry along on every frame.
    for(const f of fs.readdirSync(__dirname).filter(f=>f.endsWith('.css')))
      assert(!/(#game|#village|#mapArea|#map)(\.[\w-]+)*:has\(/.test(fs.readFileSync(path.join(__dirname,f),'utf8')),f+': a :has() on the whole village restyles all of it on every small change');
    const load=await page.evaluate(async()=>{
      const map=document.getElementById('map'),wrap=document.getElementById('mapWrap'),village=document.getElementById('village');
      document.getElementById('title').hidden=true;village.hidden=false;
      HavenSight.attach({map,wrap,village});HavenSight.moved(300,200);
      const t0=Date.now();while(document.querySelector('#streets canvas')&&Date.now()-t0<15000)await new Promise(r=>setTimeout(r,200));
      const v=document.querySelector('#land .groundView');
      return {left:document.querySelectorAll('#streets canvas').length,pics:document.querySelectorAll('#streets img.propPic').length,
        ground:v?v.offsetWidth*v.offsetHeight/(wrap.clientWidth*wrap.clientHeight):99,cut:HavenGround.cut,W:map.clientWidth}
    });
    assert.equal(load.left,0,'roadside canvases become plain pictures');assert(load.pics>=20);
    assert(load.ground>1&&load.ground<4,'only the ground near the window is in the page: '+load.ground);
    assert(load.cut.x<=300&&load.cut.x+load.cut.w>300,'the piece of ground is where the window looks');
    assert.deepEqual(errors,[]);
    console.log('buildings smoke: ok')
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
