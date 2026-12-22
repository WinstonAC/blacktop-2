'use strict';
const blacktopConnection=(()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbw2dFi_bs1IqUiBhx7LbiBgwe7rESWEmPV-LuG3dQWjVZ7H_Eevt_5ppalxc9_ZHYOg/exec';
 async function request(action,data={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  let response;
  try{
   const res=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,action}),signal:controller.signal});
   if(!res.ok)throw Error();
   response=await res.json();
   if(response?.version!==8)throw Error();
  }catch{throw Error(action==='save'?'Save status unknown. Check attendance before trying again.':'The attendance sheet is unavailable. No check-in was sent. Please see the volunteer.')}
  finally{clearTimeout(timer)}
  if(response.error)throw Error(response.error);
  return response.result
 }
 return {request}
})();
