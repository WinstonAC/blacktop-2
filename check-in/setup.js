'use strict';
const el=id=>document.getElementById(id);
fetch('Live.gs.txt?v=7',{cache:'no-store'}).then(r=>r.text()).then(s=>{
 if(!s.includes('function approved_(')||!s.includes('function doPost('))throw Error();
 el('source').value=s;el('copy').disabled=false
}).catch(()=>el('status').textContent='Reload to get the updated script.');
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('source').value);el('status').textContent='Copied. Paste into Live.gs.'}
 catch{el('source').parentElement.open=true;el('source').select();el('status').textContent='Copy the selected code.'}
};
