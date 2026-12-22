'use strict';
const $=id=>document.getElementById(id);
const dates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,5+7*i)).toISOString().slice(0,10));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
let idle,working=false;
function resetClock(){clearTimeout(idle);idle=setTimeout(()=>{if(!working)start()},180000)}
function field(name,id){return '<label>'+name+'<input type="text" id="'+id+'" autocomplete="off" required maxlength="48" autocapitalize="words"></label>'}
function start(){
 const now=today();
 $('msg').textContent='';
 $('app').innerHTML='<article><b>WINTER LEAGUE</b><h1>Player check-in</h1><form id="arrive" autocomplete="off"><div id="kids"></div><button type="button" id="add" class="link">+ Add sibling</button><h2>Who’s dropping off?</h2>'+field('Your first name','af')+field('Your last name','al')+'<label>Session date<select id="when" required><option value="">Choose a Saturday</option>'+dates.filter(d=>d<=now).reverse().map(d=>'<option value="'+d+'" '+(d===now?'selected':'')+'>'+label(d)+(d===now?' (today)':'')+'</option>').join('')+'</select></label><label class="check"><input type="checkbox" id="agree" required><span>I confirm this drop-off for the selected date. My typed name is my signature.</span></label><button class="primary" type="submit">Check in</button></form></article>';
 let next=0;
 function add(){
  const i=next++,box=document.createElement('section');
  box.innerHTML=(i?'<h2>Sibling</h2>':'')+field('Player’s first name','first'+i)+field('Player’s last name','last'+i)+'<label class="check"><input type="checkbox" id="guest'+i+'"><span>Guest / Walk-in</span></label><label hidden>Division<select disabled required><option value="">Choose division</option><option>Biddy (4-7)</option><option>Junior (8-11)</option><option>Older (12-14)</option></select></label>'+(i?'<button type="button">Remove sibling</button>':'');
  $('kids').append(box);
  const select=box.querySelector('select');
  $('guest'+i).onchange=e=>{select.disabled=select.parentElement.hidden=!e.target.checked};
  if(i)box.querySelector('button').onclick=()=>{box.remove();$('add').hidden=false;$('agree').checked=false};
  $('add').hidden=$('kids').children.length>=8;$('agree').checked=false
 }
 add();$('add').onclick=add;
 $('arrive').oninput=e=>{resetClock();if(e.target.id!=='agree')$('agree').checked=false};
 $('arrive').onsubmit=submit;
 resetClock();window.scrollTo(0,0)
}
async function submit(e){
 e.preventDefault();if(working)return;
 const players=Array.from($('kids').children,box=>{
 const [a,b,g]=box.querySelectorAll('input');
 return {first:a.value.trim(),last:b.value.trim(),walk:g.checked,division:g.checked?box.querySelector('select').value:''}
 });
 const payload={players,adultFirst:$('af').value.trim(),adultLast:$('al').value.trim(),confirm:$('agree').checked,day:$('when').value};
 working=true;clearTimeout(idle);
 const controls=Array.from($('arrive').querySelectorAll(':enabled'));controls.forEach(c=>c.disabled=true);
 $('msg').textContent='Saving…';
 try{
  if(await blacktopConnection.request('verify')!=='connected')throw Error('Check-in is unavailable. No attendance was sent.');
  const answer=await blacktopConnection.request('save',payload);
  if(answer!=='received')throw Error('Check with the volunteer before retrying.');
  $('msg').textContent='';
  $('app').innerHTML='<article><b>'+label(payload.day)+'</b><h1>Check-in received</h1><p>Thank you. The league will review any unmatched names.</p><button class="primary" id="next">Next family</button></article>';
  $('next').onclick=start;window.scrollTo(0,0);idle=setTimeout(start,7000)
 }catch(err){$('msg').textContent=err.message;controls.forEach(c=>c.disabled=false);resetClock()}
 finally{working=false}
}
window.addEventListener('pageshow',e=>{if(e.persisted&&!working)start()});
start();
