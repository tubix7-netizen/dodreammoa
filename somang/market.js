// Shop types are 0–5. Storefront items 6–17 become decoration ids 0–11 when placed.
(() => {
  'use strict';
  const prices  = Object.freeze([0,90,130,200,300,390, 20,26,30,40,48,60,72,80,96,120,170,210]);
  const unlocks = Object.freeze([0, 1,  2,  4,  7, 10,  0, 0, 0, 1, 1, 2, 3, 4, 5,  6,  8, 10]);
  const favorites=[0,3,1,2,5,0,4,3],logSize=12;
  const reward=wins=>Math.min(150,90+5*wins);
  const valid=(i,size)=>Number.isInteger(i)&&i>=0&&i<size;
  const favorite=kind=>valid(kind,favorites.length)?favorites[kind]:-1;
  const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
  const store=id=>({id,level:1,till:0,sales:0,gross:0,tips:0});

  function ensure(state){
    if(!state.town){
      // A ready puzzle has been won, but its building has not been placed yet.
      const wins=count(state.done)+(state.phase==='ready'?1:0);
      const town=state.town={coins:60,wins,shops:Array(6).fill(null),decor:Array(20).fill(null)};
      for(let i=0;i<wins;i++)town.coins+=reward(i);
      town.shops[4]=store(0);
    }
    const town=state.town;
    for(const shop of town.shops)if(shop){
      // Remove the old timer without crediting any passive sales.
      delete shop.last;
      delete shop.carry;
      for(const key of ['till','sales','gross','tips'])shop[key]=count(shop[key]);
    }
    for(const key of ['totalSales','gross','tips'])town[key]=count(town[key]);
    town.rush=Math.min(20,count(town.rush));
    if(!Array.isArray(town.log))town.log=[];
    if(town.log.length>logSize)town.log.length=logSize;
    if(!Array.isArray(town.visits))town.visits=[];
    town.visits.length=favorites.length;
    for(let i=0;i<town.visits.length;i++)town.visits[i]=count(town.visits[i]);
    return town;
  }
  function win(state){
    const town=ensure(state),amount=reward(town.wins);
    town.wins++;
    town.coins+=amount;
    town.rush=Math.min(20,town.rush+5);
    return amount;
  }
  function bonus(town){
    const placed=town.decor.filter(id=>id!==null);
    return placed.length ? 7+8*new Set(placed).size+2*placed.length : 0;
  }
  function quote(town,slot,level=town.shops[slot]?.level){
    const shop=town.shops[slot];
    return shop?Math.round((shop.id<2?3:4)*level*(100+bonus(town))/100)+(globalThis.Landmarks?.extra(town,slot)||0):0;
  }
  function credit(town,shop,amount){
    shop.till+=amount;
    shop.gross+=amount;
    town.gross+=amount;
  }
  // A customer may still be carrying a snack after 12 newer sales. Only
  // that living actor retains the older receipt. No receipt history grows in saves.
  const carrying=new WeakMap();
  function checkout(town,slot,kind){
    if(!valid(slot,6)||!valid(kind,favorites.length)||!town.shops[slot])return null;
    const shop=town.shops[slot],fav=shop.id===favorite(kind),boost=town.rush>0;
    const fairBonus=town.fair?.special>0?5:0;
    if(fairBonus)town.fair.special--;
    const amount=(quote(town,slot)+Number(fav))*(boost?2:1)+fairBonus;
    if(boost)town.rush--;
    credit(town,shop,amount);
    shop.sales++;
    town.visits[kind]++;
    const receipt={id:shop.id,kind,amount,boost,favorite:fav,serial:++town.totalSales,tip:0};
    if(fairBonus)receipt.bonus=fairBonus;
    globalThis.Landmarks?.checkout(town,slot,receipt);
    town.log.unshift(receipt);
    if(town.log.length>logSize)town.log.pop();
    carrying.set(receipt,town);
    return receipt;
  }
  function tip(town,receipt,decoration=null){
    if(!receipt)return 0;
    const row=town.log.find(r=>r.serial===receipt.serial)||
      (carrying.get(receipt)===town?receipt:null);
    if(!row||row.id!==receipt.id||row.kind!==receipt.kind||row.tip)return 0;
    // Shops have stable type IDs even if their plots were swapped mid-visit.
    const shop=town.shops.find(s=>s?.id===row.id);
    if(!shop)return 0;
    carrying.delete(row);
    const photo=decoration===12+row.kind&&town.bonds?.[row.kind]&&town.decor.includes(decoration);
    row.tip=photo?(town.bonds[row.kind]>=3?8:4):2;
    credit(town,shop,row.tip);
    shop.tips+=row.tip;
    town.tips+=row.tip;
    return row.tip;
  }
  function due(town,slot){
    return town.shops[slot]?.till||0;
  }
  function collect(town){
    let total=0;
    for(const shop of town.shops)if(shop){
      total+=shop.till;
      shop.till=0;
    }
    town.coins+=total;
    return total;
  }
  function upgradeCost(town,slot){
    const s=town.shops[slot];
    return s&&s.level<3?(85+35*s.id)*s.level:0;
  }
  function upgrade(town,slot){
    if(!valid(slot,6))return false;
    const cost=upgradeCost(town,slot);
    if(!cost||town.coins<cost)return false;
    town.coins-=cost;
    town.shops[slot].level++;
    return true;
  }
  function buy(town,type,slot){
    if(!valid(type,prices.length)||town.wins<unlocks[type]||town.coins<prices[type])return false;
    if(type<6){
      if(!valid(slot,6)||town.shops[slot]||town.shops.some(s=>s?.id===type))return false;
      town.shops[slot]=store(type);
    }else{
      if(!valid(slot,20)||town.decor[slot]!==null)return false;
      town.decor[slot]=type-6;
    }
    town.coins-=prices[type];
    return true;
  }
  function move(town,kind,from,to){
    if(kind!=='shops'&&kind!=='decor')return false;
    const list=town[kind];
    if(!valid(from,list.length)||!valid(to,list.length)||from===to||list[from]===null)return false;
    [list[from],list[to]]=[list[to],list[from]];
    return true;
  }
  function sell(town,slot){
    if(!valid(slot,20)||town.decor[slot]===null||town.decor[slot]>=12)return 0;
    const refund=prices[town.decor[slot]+6]/2;
    town.decor[slot]=null;
    town.coins+=refund;
    return refund;
  }
  globalThis.Market=Object.freeze({prices,unlocks,ensure,win,bonus,quote,rate:quote,checkout,favorite,tip,due,collect,upgradeCost,upgrade,buy,move,sell});
})();
