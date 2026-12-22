'use strict';
const el=id=>document.getElementById(id);
fetch('Live.gs.txt?v=10',{cache:'no-store'}).then(r=>r.text()).then(s=>{
 if(!s.includes('PARENTS_DASHBOARD')||!s.includes('function doPost('))throw Error();
 el('source').value=s;el('copy').disabled=false
}).catch(()=>el('status').textContent='Reload to get the updated script.');
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('source').value);el('status').textContent='Copied. Paste into Live.gs.'}
 catch{el('source').parentElement.open=true;el('source').select();el('status').textContent='Copy the selected code.'}
};

el('verify').onclick=async()=>{
 el('result').textContent='Checking…';
 try{const r=await blacktopConnection.request('privacyStatus');el('result').textContent=r==='private-report-v1'?'Private dashboard version detected.':'Check the deployment.'}
 catch(e){el('result').textContent='Private version not verified. Check the deployment.'}
}
