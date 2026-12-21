// Each of the six books contains 36 addresses with five original letters each.
// The 3rd–5th letters include alternate passages for the two player replies.
globalThis.SomangVolumes=[];
globalThis.TownScripts=[];
globalThis.SideNotes={};
(() => {
 'use strict';
 const length=1080;
 const books=['풍선 우체국','파란 돛의 빵집','거꾸로 도는 숲','고래의 빈 악보','반송된 마음','우리 집으로'];
 const faces=['guide0','guide1','guide2','guide3',...Array.from({length:8},(_,i)=>'buddy'+i),'hero'];
 const names=['몽실','나루','토리','루미','토실','포근','삐약','냥냥','뚠뚠','보리','별님','말랑','드림'];
 const stamps=['festival1','deco11','grove1','deco3','shop2','deco9','deco4','goods2','grove3','landmark1','shop0','deco6','shop1','deco5','shop5','deco8','shop3','deco10','landmark3','deco7','landmark0','grove2','goods0','deco2','grove0','shop4','deco1','festival0','goods3','landmark2','deco0','goods4','deco11','goods5','goods1','festival2'];
 const subjects=['환대','나눔','기다림','용기','용서','소망'];
 const key={나:'wood',돌:'stone',밀:'wheat',과:'fruit',물:'water',꽃:'flower'};
 const endless=p=>p.cleared>=length&&p.ending===true;
 function read(chapter,step,branch){
   if(chapter>=216)return IslandLetters.read(chapter-216,step,branch);
   const book=Math.floor(chapter/36),index=chapter%36;
   const [island,id,resources,a,b,...pages]=SomangVolumes[book+1][index];
   const [title,request,reply]=pages[step].replace(/\{([^{}~]+)~([^{}~]+)\}/g,(_,x,y)=>branch===1?y:x).split('|');
   return {island,title,face:faces[id],name:names[id],request,reply,choices:[a,b],theme:(index+book*2)%6,
     res:key[resources[step]],stamp:stamps[(index*5+book*7)%36]};
 }
 const ending=[
   ['돌아온 지도','식탁 위 지도에 여섯 별이 반짝였어요. 드림이가 지도 귀퉁이를 살짝 들어 보니, 첫 편지의 파란 실이 식탁보에 이어져 있었어요.'],
   ['제일 작은 의자','“혼자 가도 돼?” 드림이가 첫 편지를 소리 내어 읽었어요. 가장 작은 의자에 앉은 아기 구름이 먼저 외쳤어요. “응! 내 옆으로 와!”'],
   ['드림이의 자리','드림이가 또 접시를 나르려고 일어나자 몽실이가 날개를 톡 잡았어요. “드림아, 이번엔 앉아 있어. 내가 네 빵에 잼 발라 줄게.”'],
   ['다음 날 아침','어제 다 같이 남겨 둔 빵 한 조각 옆에 새 편지가 놓였어요. “이번엔 우리 섬에 놀러 올래?” 드림이는 서두르지 않고 아침부터 먹었어요.']
 ];
 globalThis.Campaign=Object.freeze({read,length,books,subjects,ending,endless});
})();
