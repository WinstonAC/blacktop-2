'use strict';
const blacktopConnection=(()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbw2dFi_bs1IqUiBhx7LbiBgwe7rESWEmPV-LuG3dQWjVZ7H_Eevt_5ppalxc9_ZHYOg/exec';
 const key='blacktop.winter.2026.kiosk';
 function read(){
  let secret=localStorage.getItem(key);
  if(!secret||!/^[0-9a-f]{64}$/.test(secret)){
   secret=hex(crypto.getRandomValues(new Uint8Array(32)));
   localStorage.setItem(key,secret);
  }
  return secret
 }
 function hex(bytes){return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
 async function identifier(){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(read()));
  return hex(new Uint8Array(digest)).slice(0,24)
 }
 async function request(action,data={}){
  let secret;
  try{secret=read()}catch{throw Error('Open Safari in a regular tab and allow website storage.')}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  let response;
  try{
   const res=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,test:false,action,secret}),signal:controller.signal});
   if(!res.ok)throw Error();
   response=await res.json();
   if(response?.version!==5)throw Error();
  }catch{throw Error(action==='save'?'Save status unknown. Check attendance before trying again.':'Cannot reach the attendance sheet. Ask the organizer to check the connection.')}
  finally{clearTimeout(timer)}
  if(response.denied)throw Object.assign(Error('Show this ID to the organizer once to enable check-in.'),{browserId:(await identifier()).match(/.{4}/g).join(' ').toUpperCase()});
  if(response.error)throw Error(response.error);
  return response.result
 }
 return {identifier,request}
})();
