// Open beta starts fresh. Earlier slots are left untouched.
(() => {
 'use strict';
 function library(){
   const keys=['somang.journey.v3','somang.journey.v3.second'];
   let warning=false,active=-1;
   function read(k){
     try{return localStorage.getItem(k)}
     catch{warning=true;return null}
   }
   function parse(text){
     try{return JSON.parse(text)}
     catch{warning=true;return null}
   }
   const raw=keys.map(read);
   const slots=raw.map(value=>{
     const s=parse(value);
     if(s&&Number.isInteger(s.done)&&s.done>=0&&s.done<=48)return s;
     if(value!==null)warning=true;
     return null;
   });
   const available=()=>raw.findIndex(s=>s===null);
   const changed=()=>keys.some((key,i)=>read(key)!==raw[i]);
   function write(state){
     if(active<0)return false;
     try{
       const key=keys[active];
       // An older window cannot overwrite a different journey selected in this slot.
       if(localStorage.getItem(key)!==raw[active])return false;
       const value=JSON.stringify(state);
       localStorage.setItem(key,value);
       raw[active]=value;
       return true
     }catch{return false}
   }
   return {slots,changed,available,write,select(i){active=i},get warning(){return warning}};
 }
 globalThis.Journeys={library};
})();
