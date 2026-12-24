// Phrase: sentences that break where a reader would pause.
// A sentence sits in a box of its own (.ph): beside the one before it when there
// is room, on a fresh line when there is not. Inside it, words that only make
// sense together (긴 이야기가, 할 수 있어요, 일곱 마을을) share a smaller box (.tie),
// and so do the two halves of a sentence with a comma in the middle.
const Phrase=(()=>{
 'use strict';
 const END=/([^\d\s][.!?…~♥]+[”’"'」)]*)[ \u00a0]+(?=\S)/g,MOST=12;
 const split=text=>String(text).replace(END,'$1\u0001').split('\u0001');
 const set=s=>new Set(s.split(' '));
 // Words that lean on the one after them.
 const LEAN=set('이 그 저 긴 새 첫 한 두 세 네 온 옛 큰 빈 안 못 더 덜 꼭 딱 또 잘 좀 맨 왜 다 갓 갈 할 볼 올 쓸 줄 둘 될 살 놀 탈 클 간 온 본 쓴 준 탄 난 한 된 뜬 산 찬 센 단 내 네 제 우리 모든 어떤 무슨 어느 이런 그런 저런 다른 여러 몇 아주 매우 정말 가장 제일 너무 조금 훨씬 바로 서로 함께 다시 매일 처음 하나 다섯 여섯 일곱 여덟 아홉 열 작은 남은 같은 낮은 젖은 높은 좋은 넓은 잃은 모은 받은 맑은 묻은 앉은 똑같은 숨은 붙은 익은 짧은 늦은 싶은 놓은 닮은 먹은 얇은 낡은 수놓은 적은 검은 얕은 깊은 넣은 접은 많은 찍은 닫은 품은 찾은 묶은 내려앉은 맡은 담은 닿은 좁은 얼어붙은 맞은 묵은 씻은 밝은 심은 붉은 지은 짙은 꽂은 밟은 말라붙은 낯익은 수줍은 겁먹은 참은 얻은 읽은 잡은 뽑은 벗은 입은 신은 굵은 녹은 젊은');
 // -는: these are nouns with a topic mark, the rest are verbs that describe the next word.
 const TOPIC=/(?:이|지|리|주소|사과|무|개|새|때|의자|꼬마|친구|재료|귀|날개|글씨|비|진주|도구|어제|에|에서|으로|로|토리|집게|아기|할머니|어디|가루|자두|자루|과자|인사|악기|접시|바구니|나|너|저|우리|하나|이거|여기|거기|기|다|라|까지|부터|도|마루|배|또)는$/,VERB=/(?:있|없|않|보이|기다리|두드리|움직이|반짝이|떨리|돌리|지키|내리|울리|어울리|구르|달리|흔들리|들리|열리|깜빡이|훌쩍이|펄럭이|파닥이|물들이|망설이|던지|번지|뿌리|그리|살리|올리|빌리|날리|버리|지나|만나|나|자|떠나|신나|끝나|일어나|빛나|타|나오|돌아오|찾아오|내려오|올라오|들어오|걸어오|되|돌보|만드|드|부|두|주|하|받치|비치|치|이어지|사라지|떨어지|넘어지|쏟아지|커지|가)는$/;
 const NOTMOD=/(?:면|만|엔|젠|건|선|간|긴요|신|원|문|전|전엔|단|번|론|언|년|돈|손|산|잔|판|션|연|천|관|권|눈|순|진짜|안|던지|여관|커튼|리본|풍선|동안|주인|아멘)$/;
 const COUNT=/^(?:\d[\d,.]*|한|두|세|네|몇|다섯|여섯|일곱|여덟|아홉|열)$/;
 // Words that lean on the one before them.
 const REST=/^(?:수|것|걸|게|거|거야|거예요|거라|건|때|땐|때마다|줄|적|곳|곳에|곳으로|데|중|뿐|만큼|채|대로|동안|번|번만|개|개를|명|명이|마리|칸|장|판|초|분|점|쪽|쪽으로|뒤|뒤에|앞|앞에|위|위에|옆|옆에|안에|밖에|속|속에|밑에|사이|사이에|가운데|끝|끝에|전에|후에|덕분에|때문에|같아|같아요|같은|같이|있어|있어요|있네|있는|있을|있었어|있었어요|있대|있지|있답니다|없어|없어요|없는|없이|없네|않아|않아요|않는|않은|않게|않고|않았어|않았어요|싶어|싶어요|싶은|싶었어|보자|봐|봐요|보세요|볼까|볼까요|줘|줘요|주세요|줄게|줄게요|줄래|줬어|줬어요|준|주는|주면|둔|두자|두었어요|뒀어|돼|돼요|되면|된|될|하자|해|해요|해야|버렸어|버렸어요|버린|왔어|왔어요|갔어|갔어요|가자|가요|놓은|오는|가는|온|간)(?:[가이을를은는도만에의]?)$/;
 const bare=w=>w.replace(/^[“‘"'「(]+/,''),stop=w=>/[.,!?…~♥:;·)”’"'」]$/.test(w);
 // How strongly a word holds on to the next: 0 not at all, 3 never apart.
 function hold(a,b){
   if(stop(a))return 0;const w=bare(a),n=b.replace(/[^\d가-\ud7a3]+$/,'');
   if(/^[+×=]/.test(b)||/^[+×=→]$/.test(a))return 3;if(b==='·'||a==='·')return b==='·'?2:0;
   if(!/[가-\ud7a3\d]/.test(w))return 1;
   if(COUNT.test(w)&&n.length<5)return 3;if(LEAN.has(w))return w.length<2?3:2;
   if(n.length<2)return 3;if(REST.test(n))return 3;
   if(/[아어해워려져와러겨여켜쳐춰꿔써줘]$/.test(w)&&/^(?:주|줄|준|줬|줘|버[리렸린려]|보[자세면는려니]|봐|볼|봤|두[자었고]|둔|둘|뒀|놓|있|왔|온|오[는면]|간|갔|가[자는면요게])/.test(n))return 3;
   if(!/[가-\ud7a3]$/.test(w))return 0;if(w.length<2)return 1;
   const end=(w.charCodeAt(w.length-1)-44032)%28;
   if(/는$/.test(w))return VERB.test(w)||!TOPIC.test(w)?2:0;
   if(/의$/.test(w))return 2;if(/던$/.test(w))return 2;
   if(end===4&&!/은$/.test(w)&&!NOTMOD.test(w))return 2;
   return 0
 }
 const wide=l=>l.reduce((n,w)=>n+w.length+1,-1);
 // The words of one sentence in groups that stay on one line; a long chain parts at its weakest link.
 function ties(text){
   const words=String(text).split(/ +/).filter(Boolean),out=[];
   const part=(l,h)=>{if(wide(l)<=MOST||l.length<2)return out.push(l.join(' '));let at=0;h.forEach((v,i)=>{if(v<h[at])at=i});part(l.slice(0,at+1),h.slice(0,at));part(l.slice(at+1),h.slice(at+1))};
   let l=[],h=[];words.forEach((w,i)=>{l.push(w);const v=i+1<words.length?hold(w,words[i+1]):0;if(v)h.push(v);else{part(l,h);l=[];h=[]}});
   return out
 }
 // The halves of a sentence around its commas, when each is long enough to stand on a line.
 function halves(text){
   const out=[];for(const q of String(text).replace(/([^\d\s],) +(?=\S)/g,'$1\u0001').split('\u0001')){if(out.length&&(q.length<7||out.at(-1).length<7))out[out.length-1]+=' '+q;else out.push(q)}
   return out
 }
 const box=(D,name)=>{const b=D.createElement('span');b.className=name;return b};
 // One sentence as nested boxes; `leaf(text)` makes what goes in the smallest.
 function lay(D,text,leaf){
   const all=halves(text),ph=box(D,'ph');
   all.forEach((q,i)=>{if(i)ph.append(' ');const into=all.length>1?box(D,'tie'):ph;if(into!==ph)ph.append(into);
     ties(q).forEach((t,j)=>{if(j)into.append(' ');if(leaf||t.includes(' ')){const b=box(D,'tie');b.append(leaf?leaf(t):t);into.append(b)}else into.append(t)})});
   return ph
 }
 const FLOW=/^(block|inline|inline-block|list-item|table-cell|flow-root)$/,SKIP='.ph,.tie,.mono,.cutSay,script,style,textarea,select,svg,title';
 const worth=t=>t.length>7&&/[가-\ud7a3]\S* +\S/.test(t);
 // Every longer text below `root` is laid out in place.
 function fix(root){
   const D=root?.ownerDocument;if(!D?.createTreeWalker)return root;
   const found=[];if(root.nodeType===3){if(worth(root.data))found.push(root)}else{const walk=D.createTreeWalker(root,4);for(let n;(n=walk.nextNode());)if(worth(n.data))found.push(n)}
   for(const n of found){
     const up=n.parentElement;if(!up||up.closest(SKIP))continue;const s=getComputedStyle(up);if(!FLOW.test(s.display)||/^(nowrap|pre)$/.test(s.whiteSpace))continue;
     const all=D.createDocumentFragment(),rows=/^pre/.test(s.whiteSpace)?n.data.split('\n'):[n.data.replace(/\s+/g,' ')];
     rows.forEach((row,i)=>{if(i)all.append('\n');if(/^\s/.test(row))all.append(' ');split(row.trim()).forEach((p,j)=>{if(j)all.append(' ');if(p)all.append(lay(D,p))});if(/\s$/.test(row))all.append(' ')});
     n.replaceWith(all)
   }
   return root
 }
 const put=(el,text)=>{el.textContent=text;return fix(el)};
 // Whatever is written on the page later is laid out before it is seen.
 if(typeof MutationObserver==='function'&&globalThis.document?.documentElement){
   const eye=new MutationObserver(l=>{for(const m of l){if(m.type==='characterData')fix(m.target);else for(const n of m.addedNodes)if(n.isConnected&&(n.nodeType===1||n.nodeType===3)&&worth(n.textContent))fix(n)}});
   eye.observe(document.documentElement,{childList:true,subtree:true,characterData:true})
 }
 return Object.freeze({split,ties,halves,hold,lay,fix,put});
})();
globalThis.Phrase=Phrase;
