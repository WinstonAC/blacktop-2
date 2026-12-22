const testing=false;
'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const app=$('app'),group=['Biddy (4-7)','Junior (8-11)','Older (12-14)'];
const dates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,5+7*i)).toISOString().slice(0,10));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const samples=[];
const divisions='<label>Division<select id="division" required><option value="">Choose division</option>'+group.map(g=>'<option>'+g+'</option>').join('')+'</select></label>';
let demo=false,admin=false,token='',endpoint='',family='',players=[],timer,poll,busy=false,epoch=0,requestId='',reportDay='';
let sessionDate=""; const day=()=>sessionDate;
const btn=(title,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+title+'</button>';
const submit=s=>'<button class="primary" type="submit">'+s+'</button>';
const field=(s,id,type='text')=>'<label>'+s+'<input id="'+id+'" type="'+type+'" autocomplete="off" required maxlength="'+(type==='password'?260:48)+'" autocapitalize="'+(type==='password'?'none':'words')+'"></label>';
const person=p=>esc(p.first+' '+p.last);
const list=()=>players.map(p=>'<div class="rule"><strong>'+person(p)+'</strong><br>'+esc(p.division)+(p.walk?' · Review needed':'')+'</div>').join('');
function resetClock(){
 clearTimeout(timer);
 if(token||demo||family)timer=setTimeout(()=>{if(busy)return resetClock();if(family)finish('Session ended');else if(players.length||requestId)start();else openDesk()},120000);
}
function view(title,body,tag='FRONT DESK'){
 epoch++;clearInterval(poll);$('msg').textContent='';
 $('mode').innerHTML=testing?'<div class="notice"><strong>TEST MODE</strong> · Real roster. Only the test checkbox and test log will change.</div>':'<div class="box">Official attendance</div>';
 app.innerHTML='<article><b>'+esc(tag)+'</b><h1>'+esc(title)+'</h1>'+body+'</article>';
 window.scrollTo(0,0);resetClock()
}
function openDesk(){
 demo=false;admin=!testing;token='private';endpoint=family=requestId='';players=[];clearTimeout(timer);start()
}
function start(){
 players=[];requestId='';
 sessionDate=dates.includes(today())?today():'';
 view('Player check-in','<form id="find">'+field('Player’s first name','first')+field('Last name','last')+submit('Find player →')+'</form>'+btn('Guest / Walk-in','walk')+btn('Attendance dashboard','report'),label(today())+' · ET')
}
function sibling(){
 view('Add a sibling',list()+'<form id="find">'+field('Sibling’s first name','first')+field('Last name','last')+(demo?divisions:'')+submit(demo?'Continue':'Find sibling')+'</form>'+btn('Back','confirm'))
}
function walk(first='',last='',division=''){
 view('Guest / Walk-in','<p>Check the spelling first. If the player isn’t on the roster, record a guest visit for staff review. This does not register them for the season.</p><form id="walk">'+field('Player’s first name','first')+field('Last name','last')+'<label>Division<select id="division" required><option value="">Choose division</option>'+group.map(g=>'<option>'+g+'</option>').join('')+'</select></label>'+submit('Continue')+'</form>'+btn('Cancel','start'))
 $('first').value=first;$('last').value=last;$('division').value=division
}
function confirmScreen(){
 const g=players[0]?.guardian,known=g&&players.every(p=>p.guardian===g)&&!g.includes('&')&&g.trim().includes(' ');
 const options=dates.filter(d=>d<=today()).reverse().map(d=>'<option value="'+d+'" '+(day()===d?'selected':'')+'>'+label(d)+(d===today()?' (today)':'')+'</option>').join('');
 view('Confirm check-in',list()+(!players[0].walk&&players.length<8?btn('+ Add sibling','sibling','link'):'')+
 '<form id="sign"><label>Session date<select id="when" required><option value="">Choose a Saturday</option>'+options+'</select></label><div id="records"></div></form>'+btn('Cancel','start'),'PLAYER CHECK-IN')
 function change(){
  sessionDate=$('when').value;
  const past=day()!==today();
  $('records').innerHTML=!day()?'<p>Choose the date the player attended. Nothing has been saved.</p>':
   (past?'<p class="notice">Earlier session · Staff entry from attendance records</p>':(known?'<label class="check"><input type="checkbox" id="other"><span>I’m someone other than '+esc(g)+'</span></label>':''))+
   '<div id="names">'+field(past?'Drop-off adult’s first name':'Your first name','af')+field(past?'Drop-off adult’s last name':'Your last name','al')+'</div><label class="check"><input type="checkbox" id="agree" required><span id="statement"></span></label>'+submit((past?'Record attendance for ':'Check in for ')+label(day()));
  if(!day())return;
  function update(){
   const other=past||!known||$('other').checked;
   $('names').hidden=!other;$('af').required=$('al').required=!!other;$('agree').checked=false;
   $('statement').textContent=past?'I verified attendance and the drop-off adult for '+label(day())+' from the records.':other?'I confirm today’s drop-off. My typed name is my signature.':'I am '+g+' and I confirm today’s drop-off.';
  }
  if($('other'))$('other').onchange=update;update()
 }
 $('when').onchange=change;change()
}
function finish(s){
 const remote=!!family;
 players=[];requestId='';family='';
 view(s,remote?'<p>Return to the front desk. You may close this page.</p>':btn('Next family','start','primary'),'BLACKTOP BASKETBALL');
 clearTimeout(timer);if(!remote)timer=setTimeout(start,6000)
}
function report(rows,d){
 const arrived=rows.filter(p=>p.days.includes(d)),missing=rows.filter(p=>!p.days.includes(d)&&!p.walk),walks=arrived.filter(p=>p.walk);
 const stat=(n,s)=>'<div class="stat"><strong>'+n+'</strong>'+s+'</div>';
 view('Attendance',btn('Back to player check-in','start','primary')+'<label>Session<select id="session">'+dates.map(x=>'<option value="'+x+'" '+(x===d?'selected':'')+'>'+label(x)+'</option>').join('')+'</select></label><div class="row">'+stat(arrived.length,'Arrivals')+stat(missing.length,'Not checked in')+stat(walks.length,'Guests')+'</div><h2>Arrivals by division</h2>'+
 [...new Set([...group,...rows.map(p=>p.division||'Unassigned')])].map(g=>'<div class="division rule">'+esc(g)+'<strong>'+arrived.filter(p=>(p.division||'Unassigned')===g).length+'</strong></div>').join('')+
 [['Checked in',arrived],['No check-in recorded',missing],['Guests / Walk-ins for review',walks]].map(([t,a])=>'<details><summary>'+t+' ('+a.length+')</summary>'+(a.length?a.map(p=>'<div class="player rule"><span class="mark" aria-hidden="true">'+(a===missing?'○':'✓')+'</span><span>'+person(p)+' · '+esc(p.division)+'</span></div>').join(''):'<p>No players in this group.</p>')+'</details>').join('')+
 '<p>This count includes late registrations and any paper attendance still awaiting review.</p>'+btn('Refresh totals','report')+btn('Back to player check-in','start','primary'),'DIRECTOR VIEW')
 $('session').onchange=()=>{reportDay=$('session').value;handle('report')}
}
function api(action,x={}){
 return blacktopConnection.request(action,{day:day(),...x})
}
async function handle(a){
 if(busy)return;busy=true;const ver=epoch;
 const call=async(...args)=>{const r=await api(...args);if(ver!==epoch)throw Error('Expired');return r};
 const val=id=>$(id).value.trim();
 const pair=(f,l)=>{const first=val(f),last=val(l);if(![first,last].every(s=>/^[\p{L}][\p{L}\p{M}.’' -]*$/u.test(s)))throw Error('Enter both first and last names.');return {first,last}};
 $('msg').textContent='Please wait…';app.querySelectorAll('button,select,input').forEach(b=>b.disabled=true)
 try{
 switch(a){
 case 'start':if(requestId&&!demo)await call('cancel',{requestId});start();break;
 case 'find':{
 const entered=pair('first','last');
 const p=await call('lookup',entered);
 if(!p){$('msg').textContent='Check the spelling. If the player isn’t on the roster, select Guest / Walk-in.';break}
 if(players.some(r=>person(r)===person(p)))throw Error('That player is already listed.');
 players.push(p);confirmScreen();break}
 case 'walk':walk(val('first'),val('last'),$('division')?.value);break;
 case 'new':players=[{...pair('first','last'),division:val('division'),walk:true}];confirmScreen();break;
 case 'sibling':sibling();break;
 case 'confirm':confirmScreen();break;
 case 'sign':{
 const alt=!$('other')||$('other').checked;
 const adult=alt?Object.values(pair('af','al')).join(' '):players[0].guardian;
 const msg=await call('save',{players,adult,historical:day()!==today(),role:day()!==today()?'Staff record':alt?'Other adult':'Guardian',confirm:$('agree').checked});finish(msg+' · '+label(day()));break}
 case 'report':reportDay=reportDay||dates.filter(x=>x<=today()).pop()||dates[0];report(await call('report'),reportDay);break;
} }catch(e){if(ver===epoch)$('msg').textContent=e.name==='TypeError'||e.name==='TimeoutError'||e.name==='SyntaxError'?'Connection interrupted. Check attendance before retrying.':e.message;
 if(ver===epoch&&e.browserId){
  const copy=document.createElement('button');
  copy.textContent='Copy device ID';
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(e.browserId);copy.textContent='Copied'}catch{copy.textContent='Select and copy the ID above'}};
  $('msg').append(document.createElement('br'),e.browserId,copy)
 }
}
 finally{busy=false;app.querySelectorAll('button,select,input').forEach(b=>b.disabled=false);if($('msg').textContent==='Please wait…')$('msg').textContent=''}
}
function validEndpoint(s){return /^[A-Za-z0-9_-]{25,150}$/.test(s)}
app.addEventListener('submit',e=>{e.preventDefault();handle(e.target.id==='walk'?'new':e.target.id)});
app.addEventListener('click',e=>{if(e.target.dataset.act)handle(e.target.dataset.act)});
app.addEventListener('input',resetClock);
window.addEventListener('pageshow',e=>{if(e.persisted)openDesk()});
openDesk();