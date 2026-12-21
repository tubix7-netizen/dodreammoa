// One immutable read token per open village. A callback from an older
// document can never resolve its destination through the last-used pointer.
globalThis.HavenSlots=(()=>{
 'use strict';
 const root='somang.haven.v1',current=root+'.current';
 const ids=[1,2,3],key=id=>root+'.slot'+id;
 function create(valid,storage=()=>localStorage){
   function selected(){
     try{const id=Number(storage().getItem(current));return ids.includes(id)?id:1}
     catch{return 1}
   }
   // The original village remains untouched. A new record, including an
   // explicitly erased one, shadows the old key even if a legacy tab saves.
   function source(id){
     if(!ids.includes(id))throw Error('slot');
     let from=key(id),raw=storage().getItem(from);
     if(id===1&&raw===null){from=root;raw=storage().getItem(root)}
     return {id,from,raw};
   }
   function read(id){
     let item;
     try{item=source(id)}catch{return {id,status:'blocked'}}
     if(item.raw===null)return {...item,status:'empty'};
     try{
       const value=JSON.parse(item.raw),legacy=item.from===root;
       if(!legacy&&(value.format!==1||!Number.isSafeInteger(value.time)||value.time<1))throw Error();
       const state=legacy?value:value.state;
       if(!legacy&&state===null)return {...item,status:'empty',time:value.time};
       if(!valid(state))throw Error();
       return {...item,status:'ok',state,legacy,time:legacy?state.created:value.time};
     }catch{return {...item,status:'protected'}}
   }
   function check(item){
     if(!item||item.status==='blocked')return 'blocked';
     try{
       const live=source(item.id);
       return live.from===item.from&&live.raw===item.raw?'':'changed';
     }catch{return 'blocked'}
   }
   function select(item){
     const error=check(item);
     if(error)return error;
     if(item.status==='protected')return 'protected';
     try{storage().setItem(current,String(item.id));return ''}catch{return 'blocked'}
   }
   function write(item,state){
     if(state!==null&&(!valid(state)||item.status==='protected'))return {error:'protected'};
     const error=check(item);
     if(error)return {error};
     try{
       const time=Math.max(Date.now(),item.legacy?1:(item.time||0)+1);
       const raw=JSON.stringify({format:1,time,state});
       const from=key(item.id);
       storage().setItem(from,raw);
       return {item:{id:item.id,from,raw,time,status:state?'ok':'empty',state}};
     }catch{return {error:'blocked'}}
   }
   return {read,check,select,selected,save:(item,s)=>s?write(item,s):{error:'protected'},
     reset:item=>write(item,null),list:()=>ids.map(read)};
 }
 return Object.freeze({create,handoff:root+'.handoff'});
})();
