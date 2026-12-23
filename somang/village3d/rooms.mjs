// Bakes src/rooms.js to pictures: node rooms.mjs [room ...]
// Needs `npm install`, Playwright with Chromium, and Python with Pillow.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const {chromium} = createRequire(import.meta.url)('playwright');
const here = f => new URL(f, import.meta.url).pathname, tmp = mkdtempSync(tmpdir() + '/rooms-');
const js = (await build({entryPoints: [here('./src/rooms-shot.js')], bundle: true, write: false, format: 'iife', target: 'es2020'})).outputFiles[0].text;
const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const open = async () => { const p = await browser.newPage(); p.on('pageerror', e => { console.error(String(e)); process.exitCode = 1; }); await p.setContent('<body>'); await p.addScriptTag({content: js}); return p; };
const pages = await Promise.all([open(), open(), open()]), ids = process.argv.slice(2).length ? process.argv.slice(2) : await pages[0].evaluate(() => Rooms.ids);
const view = await pages[0].evaluate(() => Rooms.VIEW), plans = {}, queue = ids.slice();
await Promise.all(pages.map(async p => { for (let id; (id = queue.shift());) {
  const r = await p.evaluate(id => Rooms.shoot(id), id), save = (n, u) => writeFileSync(tmp + '/' + n + '.png', Buffer.from(u.split(',')[1], 'base64'));
  save(id, r.base); r.mids.forEach((m, i) => save(id + '-' + i, m.png));
  const {base, ...rest} = r; plans[id] = {...rest, mids: r.mids.map(m => ({z: m.z, ...(m.wall != null ? {wall: m.wall} : {})}))}; console.log('room', id);
} }));
await browser.close();
writeFileSync(tmp + '/plans.json', JSON.stringify(plans));
execFileSync('python3', ['-c', `
import json,sys,glob
from PIL import Image
tmp,art,W,H=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
plans=json.load(open(tmp+'/plans.json'))
K=1.3
for id,p in plans.items():
    size=(round(p['px']*K),round(H*K))
    Image.open(tmp+'/'+id+'.png').resize(size,Image.LANCZOS).save(art+'/room-'+id+'.webp',quality=82,method=6)
    for i,m in enumerate(p['mids']):
        q=Image.open(tmp+'/%s-%d.png'%(id,i)).resize(size,Image.LANCZOS);b=q.getbbox();m['at']=[round(v/K,1) for v in b]
        q.crop(b).save(art+'/room-%s-%d.webp'%(id,i),quality=84,method=6)
json.dump(plans,open(tmp+'/plans.json','w'))`, tmp, here('../art'), String(view.w), String(view.h)], {stdio: 'inherit'});
const file = here('../house-plans.js'), old = process.argv[2] && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').match(/=(\{[\s\S]*\});/)[1]).rooms : {};
const all = {...old, ...JSON.parse(readFileSync(tmp + '/plans.json', 'utf8'))};
writeFileSync(file, '// Made by village3d/rooms.mjs: where the furniture of every room stands.\nglobalThis.HousePlans=' + JSON.stringify({view, rooms: all}).replace(/("\w+":\{"w")/g, '\n$1') + ';\n');
rmSync(tmp, {recursive: true});
