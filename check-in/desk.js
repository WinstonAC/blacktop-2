'use strict';
const el=id=>document.getElementById(id);
const storageKey='blacktop:frontdesk:v1';
function validId(id){return typeof id==='string'&&/^AKfy[A-Za-z0-9_-]{30,160}$/.test(id)}
function show(id,configured){
 const ready=validId(id);
 el('setup').hidden=configured;
 el('status').textContent=ready?'Use the Google account that manages league check-in.':'The front desk is awaiting its Google connection. No attendance is being recorded here.';
 if(ready){
  el('go').href='https://script.google.com/macros/s/'+id+'/exec';
  el('go').hidden=false;el('go').style.display='block'
 }
}
el('connect').onsubmit=e=>{
 e.preventDefault();
 const match=el('url').value.trim().match(/^https:\/\/script\.google\.com\/macros\/s\/([^/]+)\/exec\/?$/);
 if(!match||!validId(match[1])){el('error').textContent='Paste the check-in web app URL ending in /exec.';return}
 try{localStorage.setItem(storageKey,match[1])}catch{el('error').textContent='Device storage unavailable. This link works until you reload.'}
 show(match[1],false);el('setup').open=false;el('url').value='';
};
(async()=>{
 let id='';
 try{id=(await (await fetch('./deployment.json',{cache:'no-store'})).json()).id}catch{}
 if(validId(id))return show(id,true);
 try{id=localStorage.getItem(storageKey)}catch{}
 show(id,false)
})();
