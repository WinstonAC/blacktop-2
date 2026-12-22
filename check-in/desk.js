'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const app=$('app'),group=['Biddy (4-7)','Junior (8-11)','Older (12-14)'];
const dates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,5+7*i)).toISOString().slice(0,10));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const samples=[];
const divisions='<label>Division<select id="division" required><option value="">Choose division</option>'+group.map(g=>'<option>'+g+'</option>').join('')+'</select></label>';
let demo=false,admin=false,token='',endpoint='',family='',players=[],timer,poll,busy=false,epoch=0,requestId='',reportDay='';
const day=()=>demo?(dates.find(d=>d>=today())||dates[14]):today();
const btn=(title,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+title+'</button>';
const submit=s=>'<button class="primary" type="submit">'+s+'</button>';
const field=(s,id,type='text')=>'<label>'+s+'<input id="'+id+'" type="'+type+'" autocomplete="off" required maxlength="'+(type==='password'?260:48)+'" autocapitalize="'+(type==='password'?'none':'words')+'"></label>';
const person=p=>esc(p.first+' '+p.last);
const list=()=>players.map(p=>'<div class="rule"><strong>'+person(p)+'</strong><br>'+esc(p.division)+(p.walk?' · Review needed':'')+'</div>').join('');
function resetClock(){
 clearTimeout(timer);
 if(token||demo||family)timer=setTimeout(()=>{if(family)finish('Session ended');else if(players.length||requestId)start();else openDesk()},players.length||family||requestId?120000:900000);
}
function view(title,body,tag='FRONT DESK'){
 epoch++;clearInterval(poll);$('msg').textContent='';
 $('mode').innerHTML=demo?'<div class="notice"><strong>Practice mode</strong> · The roster is offline. Nothing is saved to Google Sheets.</div>':'';
 app.innerHTML='<article><b>'+esc(tag)+'</b><h1>'+esc(title)+'</h1>'+body+'</article>';
 window.scrollTo(0,0);resetClock()
}
function openDesk(){
 demo=admin=true;token=endpoint=family=requestId='';players=[];clearTimeout(timer);start()
}
function start(){
 players=[];requestId='';
 const open=dates.includes(day());
 view(demo?'Player check-in':'Find a player',(open?'':'<div class="notice">No check-in today. Sessions run Saturdays, Dec 5 through Mar 13.</div>')+
 (open?'<form id="find">'+field('Player’s first name','first')+field('Last name','last')+(demo?divisions:'')+submit(demo?'Continue':'Find player →')+'</form>'+btn('Guest / Walk-in','walk'):'')+
 (admin?btn('Attendance dashboard','report'):'')+'<details class="save"><summary>Save to home screen</summary><p>Samsung or Android: open the browser menu and choose Add to Home screen or Install app. On iPhone, use Safari, tap Share, then Add to Home Screen.</p></details><a class="registration" href="../">Winter registration ↗</a>',(demo?'Practice · ':'')+label(day())+' · ET')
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
 view('Confirm drop-off',list()+(!family&&!players[0].walk&&players.length<8?btn('+ Add sibling','sibling','link'):'')+
 '<form id="sign">'+(known?'<label class="check"><input type="checkbox" id="other"><span>I’m someone other than '+esc(g)+'</span></label>':'')+
 '<div id="names">'+field('Your first name','af')+field('Your last name','al')+'</div><label class="check"><input type="checkbox" id="agree" required><span id="statement"></span></label>'+submit('Check in '+(players.length===1?'player':players.length+' players'))+'</form>'+
 (!family&&!players[0].walk?btn('Scan with a parent’s phone','qr'):'')+(!family?btn('Cancel and start over','start','link'):''),(demo?'Practice · ':'')+label(day())+' · ET')
 function change(){
 const other=!known||$('other').checked;
 $('names').hidden=!other;$('af').required=$('al').required=!!other;$('agree').checked=false;
 $('statement').textContent=other?'I confirm I’m dropping off the listed player(s) today. My typed name is my signature.':'I am '+g+' and I confirm today’s drop-off.'
 }
 if(known)$('other').onchange=change;change()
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
 view('Attendance','<label>Session<select id="session">'+dates.map(x=>'<option value="'+x+'" '+(x===d?'selected':'')+'>'+label(x)+'</option>').join('')+'</select></label><div class="row">'+stat(arrived.length,'Arrivals')+stat(missing.length,'Unmarked')+stat(walks.length,'Guests')+'</div><h2>Arrivals by division</h2>'+
 [...new Set([...group,...rows.map(p=>p.division||'Unassigned')])].map(g=>'<div class="division rule">'+esc(g)+'<strong>'+arrived.filter(p=>(p.division||'Unassigned')===g).length+'</strong></div>').join('')+
 [['Checked in',arrived],['No check-in recorded',missing],['Guests / Walk-ins for review',walks]].map(([t,a])=>'<details><summary>'+t+' ('+a.length+')</summary>'+(a.length?a.map(p=>'<div class="player rule"><span class="mark" aria-hidden="true">'+(a===missing?'○':'✓')+'</span><span>'+person(p)+' · '+esc(p.division)+'</span></div>').join(''):'<p>No players in this group.</p>')+'</details>').join('')+
 '<p>Unmarked includes late registrations and any paper attendance still awaiting review.</p>'+btn('Refresh totals','report')+btn('Back to desk','start','primary'),'DIRECTOR VIEW')
 $('session').onchange=()=>{reportDay=$('session').value;handle('report')}
}
function sample(a,x){
 if(a==='report')return samples;
 if(a==='save'){
 let count=0;
 for(const p of x.players){
 let r=samples.find(r=>r.first===p.first&&r.last===p.last);
 if(!r){r={...p,days:[]};samples.push(r)}
 if(!r.days.includes(day())){r.days.push(day());count++}
 }
 return count?(x.players[0].walk?'Guest visit preview':'Check-in preview'):'Already checked in'
 }
}
async function api(action,x={}){
 if(demo)return sample(action,x);
 const res=await fetch('https://script.google.com/macros/s/'+endpoint+'/exec',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({action,token,family,day:day(),...x}),signal:AbortSignal.timeout(40000)});
 const out=await res.json();if(action==='lookup'&&out.error?.startsWith('No unique match'))throw Error('Check the spelling or ask staff to check for duplicate names. If the player is missing, choose Guest / Walk-in.');if(!out.ok)throw Error(out.error||'Please ask the desk for help.');return out.value
}
function qr(link){
 const q=new QRCode(-1,0);q.addData(link);q.make();
 const c=$('qr'),n=q.getModuleCount();c.width=c.height=(n+8)*8;
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))ctx.fillRect((j+4)*8,(i+4)*8,8,8)
}
async function handle(a){
 if(busy)return;busy=true;const ver=epoch;
 const call=async(...args)=>{const r=await api(...args);if(ver!==epoch)throw Error('Expired');return r};
 const val=id=>$(id).value.trim();
 const pair=(f,l)=>{const first=val(f),last=val(l);if(![first,last].every(s=>/^[\p{L}][\p{L}\p{M}.’' -]*$/u.test(s)))throw Error('Enter both first and last names.');return {first,last}};
 $('msg').textContent='Please wait…';app.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{
 switch(a){
 case 'start':if(requestId&&!demo)await call('cancel',{requestId});start();break;
 case 'find':{
 const entered=pair('first','last');
 const p=demo?{...entered,division:val('division')}:await call('lookup',entered);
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
 const msg=await call('save',{players,adult,role:alt?'Other adult':'Guardian',confirm:$('agree').checked});finish(msg);break}
 case 'report':reportDay=reportDay||dates.filter(x=>x<=day()).pop()||dates[0];report(await call('report'),reportDay);break;
 case 'qr':{
 if(!demo&&(await (await fetch('deployment.json',{cache:'no-store'})).json()).id!==endpoint)throw Error('QR check-in is not enabled yet. Use the desk device.');requestId=demo?'practice':await call('issue',{players});
 view('Scan to confirm drop-off','<p>Open your phone’s camera. Point it at the QR code and tap the link that appears.</p><canvas id="qr" aria-label="Family check-in QR"></canvas>'+(demo?'<p>This is a preview. Scanning won’t record attendance. You can also finish at the desk.</p>':'<p>Valid for two minutes. Wait for desk confirmation.</p>')+(demo?btn('Finish at the desk','confirm'):btn('Cancel QR and restart','start')));
 qr(location.origin+location.pathname+'#'+(demo?'practice':endpoint+':'+requestId));
 if(!demo){const current=epoch;poll=setInterval(async()=>{try{const state=await api('status',{requestId});if(current===epoch&&state)finish(state)}catch{}},5000)}
 break}
 case 'remote':if((await (await fetch('deployment.json',{cache:'no-store'})).json()).id!==endpoint)throw Error('QR check-in is not enabled yet. Use the desk device.');players=await call('read');confirmScreen();break
 }
 }catch(e){if(ver===epoch)$('msg').textContent=e.name==='TypeError'||e.name==='TimeoutError'||e.name==='SyntaxError'?'Connection interrupted. Check attendance before retrying.':e.message}
 finally{busy=false;app.querySelectorAll('button').forEach(b=>b.disabled=false);if($('msg').textContent==='Please wait…')$('msg').textContent=''}
}
function validEndpoint(s){return /^[A-Za-z0-9_-]{25,150}$/.test(s)}
app.addEventListener('submit',e=>{e.preventDefault();handle(e.target.id==='walk'?'new':e.target.id)});
app.addEventListener('click',e=>{if(e.target.dataset.act)handle(e.target.dataset.act)});
app.addEventListener('input',resetClock);
window.addEventListener('pageshow',e=>{if(e.persisted)openDesk()});
const frag=location.hash.slice(1);if(frag)history.replaceState(null,'',location.pathname);
if(frag==='practice'){demo=true;family='example';view('Confirm drop-off','<p>On game day, check the player’s name, enter your full name and confirm drop-off.</p><p>This preview does not record attendance. Please return to the front desk.</p>','QR PREVIEW')}
else if(frag&&validEndpoint(frag.split(':')[0])&&/^[a-f0-9]{64}$/.test(frag.split(':')[1])){
 [endpoint,family]=frag.split(':');view('Family check-in','<p>Checking your invitation…</p>','DROP-OFF');handle('remote')
}else openDesk();