'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const app=$('app'),group=['Biddy (4-7)','Junior (8-11)','Older (12-14)'];
const dates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,5+7*i)).toISOString().slice(0,10));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const btn=(title,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+title+'</button>';
const person=p=>esc(p.first+' '+p.last);
const access=location.hash.slice(1);
let reportDay=dates.filter(x=>x<=today()).pop()||dates[0];
function view(title,body,tag){
 app.innerHTML='<article><b>'+esc(tag)+'</b><h1>'+esc(title)+'</h1>'+body+'</article>'
}
function report(rows,d){
 const arrived=rows.filter(p=>p.days.includes(d)),missing=rows.filter(p=>!p.days.includes(d)&&!p.walk),walks=arrived.filter(p=>p.walk);
 const stat=(n,s)=>'<div class="stat"><strong>'+n+'</strong>'+s+'</div>';
 view('Attendance','<a class="registration" href="../">Back to player check-in</a>'+'<label>Session<select id="session">'+dates.map(x=>'<option value="'+x+'" '+(x===d?'selected':'')+'>'+label(x)+'</option>').join('')+'</select></label><div class="row">'+stat(arrived.length,'Arrivals')+stat(missing.length,'Not checked in')+stat(walks.length,'Guests')+'</div><h2>Arrivals by division</h2>'+
 [...new Set([...group,...rows.map(p=>p.division||'Unassigned')])].map(g=>'<div class="division rule">'+esc(g)+'<strong>'+arrived.filter(p=>(p.division||'Unassigned')===g).length+'</strong></div>').join('')+
 [['Checked in',arrived],['No check-in recorded',missing],['Guests / Walk-ins for review',walks]].map(([t,a])=>'<details><summary>'+t+' ('+a.length+')</summary>'+(a.length?a.map(p=>'<div class="player rule"><span class="mark" aria-hidden="true">'+(a===missing?'○':'✓')+'</span><span>'+person(p)+' · '+esc(p.division)+'</span></div>').join(''):'<p>No players in this group.</p>')+'</details>').join('')+
 '<p>This count includes late registrations and any paper attendance still awaiting review.</p>'+btn('Refresh totals','report')+'<a class="registration" href="../">Back to player check-in</a>','DIRECTOR VIEW')
 $('session').onchange=()=>{reportDay=$('session').value;loadReport()}
}

async function loadReport(){
 if(!/^[a-f0-9]{64}$/.test(access)){
  view('Private dashboard','<p>Open the private link from the league organizer.</p><a href="../">Player check-in</a>','BLACKTOP');return
 }
 app.querySelectorAll('select,button').forEach(x=>x.disabled=true);
 $('msg').textContent='Loading attendance…';
 try{
  const rows=await blacktopConnection.request('privateReport',{access,day:reportDay,test:false});
  if(!Array.isArray(rows))throw Error();
  report(rows,reportDay);$('msg').textContent=''
 }catch{
  view('Dashboard unavailable','<p>Check your private link and connection.</p>'+btn('Try again','report'),'BLACKTOP');$('msg').textContent=''
 }
}
app.addEventListener('click',e=>{if(e.target.dataset.act==='report')loadReport()});
window.addEventListener('hashchange',()=>location.reload());
loadReport()
