// node somang/icons-smoke.cjs
// No emoji from the phone: every symbol the village shows is drawn by the
// game's own fonts, and every word has its letters in the trimmed Jua.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const files=fs.readdirSync(__dirname).filter(f=>/\.(js|html|css)$/.test(f)&&f!=='village3d.js');
const seen=new Set();
for(const f of files){
  let text=fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
  const emoji=text.match(/[\u{1F000}-\u{1FAFF}\uFE0F]/gu);
  assert(!emoji,f+' still uses '+[...new Set(emoji||[])].join(' '));
  for(const ch of text)if(/[가-힣←-⇿⌀-➿⬀-⯿‹›×＋]/u.test(ch))seen.add(ch)
}
const font=n=>fs.readFileSync(path.join(__dirname,'fonts',n)).toString('base64');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.setContent('<style>@font-face{font-family:A;src:url(data:font/woff2;base64,'+font('somang-icons.woff2')+')}@font-face{font-family:B;src:url(data:font/woff2;base64,'+font('jua.woff2')+')}</style>');
    const missing=await page.evaluate(async chars=>{
      await Promise.all(['A','B'].map(f=>document.fonts.load('40px '+f,'★가')));
      // A character is ours when its width differs from both last-resort fonts
      // in the same way, that is, when neither fallback is reached.
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=c.canvas.height=60;
      const draw=(ch,f)=>{c.clearRect(0,0,60,60);c.font='40px '+f;c.fillText(ch,6,44);return c.getImageData(0,0,60,60).data.join()};
      return chars.filter(ch=>draw(ch,'A,B,serif')!==draw(ch,'A,B,monospace')||draw(ch,'A,B,serif')===draw(ch,'serif'))
    },[...seen]);
    assert(!missing.length,'not drawn by our fonts: '+missing.join(' '));
    console.log('icons smoke: ok ('+seen.size+' letters and symbols)')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
