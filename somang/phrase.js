// Phrase: sentences that stay whole on a narrow screen.
// Each sentence sits in its own box. Beside the one before it when there is
// room, on a fresh line when there is not, so no line ends with the first word
// of the next sentence or begins with the last word of this one.
const Phrase=(()=>{
 'use strict';
 const END=/([^\d\s][.!?…~♥]+[”’"'」)]*)[ \u00a0]+(?=\S)/g;
 const split=text=>String(text).replace(END,'$1\u0001').split('\u0001');
 const FLOW=/^(block|inline|inline-block|list-item|table-cell|flow-root)$/;
 // Text nodes with several sentences below `root` are divided in place.
 function fix(root){
   if(!root||!root.ownerDocument?.createTreeWalker)return root;
   const D=root.ownerDocument,walk=D.createTreeWalker(root,4),found=[];
   for(let n;(n=walk.nextNode());){const t=n.data;if(t.length>9&&/[.!?…~♥][”’"'」)]*\s+\S/.test(t)&&!n.parentElement.closest('.ph,.mono,button'))found.push(n)}
   for(const n of found){
     const parts=split(n.data.replace(/^\s+|\s+$/g,''));if(parts.length<2)continue;
     const s=getComputedStyle(n.parentElement);if(!FLOW.test(s.display)||s.whiteSpace==='nowrap')continue;
     const box=D.createDocumentFragment();if(/^\s/.test(n.data))box.append(' ');
     parts.forEach((p,i)=>{if(i)box.append(' ');const b=D.createElement('span');b.className='ph';b.textContent=p;box.append(b)});
     if(/\s$/.test(n.data))box.append(' ');n.replaceWith(box);
   }
   return root;
 }
 const put=(el,text)=>{el.textContent=text;return fix(el)};
 return Object.freeze({split,fix,put});
})();
globalThis.Phrase=Phrase;
