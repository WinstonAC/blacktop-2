const testing=false;
'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const app=$('app'),group=['Biddy (4-7)','Junior (8-11)','Older (12-14)'];
const dates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,5+7*i)).toISOString().slice(0,10)).filter(d=>d!=='2026-12-26');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const samples=[];
const divisions='<label>Division<select id="division" required><option value="">Choose division</option>'+group.map(g=>'<option>'+g+'</option>').join('')+'</select></label>';
let demo=false,admin=false,token='',endpoint='',family='',players=[],timer,poll,busy=false,epoch=0,requestId='';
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
 app.innerHTML='<article><b>'+esc(tag)+'</b><h1>'+esc(title)+'</h1>'+body+'</article>';
 window.scrollTo(0,0);resetClock()
}
function openDesk(){
 demo=false;admin=!testing;token='private';endpoint=family=requestId='';players=[];clearTimeout(timer);start()
}
function practiceDate(){
 const open=day()===today();
 return '<label>Session date<select id="when"><option value="'+day()+'">'+label(day())+(open?' (today)':'')+'</option></select></label>'+
  (open?'':'<p class="notice">Check-in opens on '+label(day())+' (Eastern time).</p>')
}
function start(){
 players=[];requestId='';
 const now=today();displayedDate=now;
 sessionDate=dates.find(d=>d>=now)||'';
 if(!day())return view('Season complete','<p>There are no more scheduled practices this season.</p>');
 view('Player check-in',practiceDate()+'<form id="find">'+field('Player’s first name','first')+field('Last name','last')+submit('Find player →')+'</form>'+btn('Guest / Walk-in','walk'),day()===now?'TODAY · ET':'NEXT PRACTICE')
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
 view('Confirm check-in',list()+(g?'<p>Parent on file: <strong>'+esc(g)+'</strong></p>':'')+(!players[0].walk&&players.length<8?btn('+ Add sibling','sibling','link'):'')+
 '<form id="sign">'+practiceDate()+'<div id="records"></div></form>'+btn('Cancel','start'),'PLAYER CHECK-IN')
 if(day()!==today())return;
 $('records').innerHTML=(known?'<label class="check"><input type="checkbox" id="other"><span>I’m someone other than '+esc(g)+'</span></label>':'')+
  '<div id="names">'+field('Your first name','af')+field('Your last name','al')+'</div><label class="check"><input type="checkbox" id="agree" required><span id="statement"></span></label>'+submit('Check in for '+label(day()));
 function update(){
  const other=!known||$('other').checked;
  $('names').hidden=!other;$('af').required=$('al').required=!!other;$('agree').checked=false;
  $('statement').textContent=other?'I confirm today’s drop-off. My typed name is my signature.':'I am '+g+' and I confirm today’s drop-off.';
 }
 if($('other'))$('other').onchange=update;update()
}
function finish(s){
 players=[];requestId='';family='';
 view('You’re all set!', '<p role="status">Thank you for checking in.</p><p class="box">'+esc(s)+'</p>'+btn('Next family','start','primary'),'BLACKTOP BASKETBALL');
 clearTimeout(timer);timer=setTimeout(start,10000)
}
function api(action,x={}){
 return blacktopConnection.request(action,{test:false,day:day(),...x})
}
async function handle(a){
 if(busy)return;busy=true;const ver=epoch;
 const call=async(...args)=>{const r=await api(...args);if(ver!==epoch)throw Error('Expired');return r};
 const val=id=>$(id).value.trim();
 const pair=(f,l)=>{const first=val(f),last=val(l);if(![first,last].every(s=>/^[\p{L}][\p{L}\p{M}.’' -]*$/u.test(s)))throw Error('Enter both first and last names.');return {first,last}};
 $('msg').textContent='Please wait…';app.querySelectorAll('button,select,input').forEach(b=>b.disabled=true)
 try{
 if(displayedDate!==today()||!day()||(a==='sign'&&day()!==today()))return start();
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
 const msg=await call('save',{players,adult,historical:false,role:alt?'Other adult':'Guardian',confirm:$('agree').checked});finish(msg+' · '+label(day()));break}
} }catch(e){if(ver===epoch)$('msg').textContent=e.name==='TypeError'||e.name==='TimeoutError'||e.name==='SyntaxError'?'Connection interrupted. Check attendance before retrying.':e.message}
 finally{busy=false;app.querySelectorAll('button,select,input').forEach(b=>b.disabled=false);if($('msg').textContent==='Please wait…')$('msg').textContent=''}
}
function validEndpoint(s){return /^[A-Za-z0-9_-]{25,150}$/.test(s)}
app.addEventListener('submit',e=>{e.preventDefault();handle(e.target.id==='walk'?'new':e.target.id)});
app.addEventListener('click',e=>{if(e.target.dataset.act)handle(e.target.dataset.act)});
app.addEventListener('input',resetClock);
let displayedDate=today();
function refreshDate(){
 if(!busy&&displayedDate!==today()){displayedDate=today();openDesk()}
}
document.addEventListener('visibilitychange',refreshDate);
setInterval(refreshDate,30000);
window.addEventListener('pageshow',e=>{if(e.persisted)openDesk()});
openDesk();