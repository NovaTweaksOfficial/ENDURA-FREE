/* ===== sheets ===== */
function openSheet(h){$('sheet').innerHTML='<div class="grab"></div>'+h;$('sheet').classList.add('on');$('scrim').classList.add('on');$('sheet').scrollTop=0}
function closeSheet(){$('sheet').classList.remove('on');$('scrim').classList.remove('on')}
const shead=(t)=>`<div class="shead"><div class="h2">${t}</div><button class="ibtn" style="width:44px;height:44px" onclick="closeSheet()">${I('x',20)}</button></div>`;
function confirmSheet(msg,btn,fn){window._cf=fn;openSheet(`<div class="h2" style="margin-bottom:22px">${esc(msg)}</div><button class="btn bad full" onclick="closeSheet();_cf()">${esc(btn)}</button><button class="btn ghost full" style="margin-top:10px" onclick="closeSheet()">Cancel</button>`)}

/* ---- serving editor (plate items + logged entries) ---- */
let QN=null,QO=null;
function openQty(it,o){QN={...it,b:{...it.b}};QO=o||{};const e=QO.entry,inLib=D.lib.some(f=>f.name.toLowerCase()===it.name.toLowerCase());
  const units=[QN.b.u];if(QN.b.g>0&&QN.b.u!=='g')units.push('g');
  openSheet(shead(`<span style="font-size:30px">${QN.emoji}</span>`)+`<input id="qnm" value="${esc(QN.name)}" style="font-size:20px;font-weight:500;margin-bottom:14px">
   <div class="qe"><button class="ibtn" onclick="qStep(-1)">−</button><input id="qv" type="number" inputmode="decimal" step="any" value="${r1(QN.qty)}"><button class="ibtn" onclick="qStep(1)">${I('plus',20)}</button></div>
   <div class="units">${units.map(u=>`<button class="${u===QN.unit?'on':''}" onclick="qUnit('${esc(u)}')">${esc(u)}</button>`).join('')}</div>
   <div class="mprev" id="qprev"></div>
   ${e?`<label class="f">Time</label><input id="qtime" type="time" value="${pad(Math.floor(it.t/60))}:${pad(it.t%60)}">`:''}
   <button class="btn full" style="margin-top:18px" onclick="qSave()">${QO.add?I('plus')+' Add to plate':'Save'}</button>
   ${QO.onRemove?`<button class="btn bad full" style="margin-top:10px" onclick="QO.onRemove();closeSheet()">${I('trash',20)} ${e?'Delete':'Remove from plate'}</button>`:''}
   ${e?`<button class="btn ghost full" style="margin-top:10px" onclick="dupEntry()">${I('copy',20)} Log again now</button>`:''}
   ${inLib?'':`<button class="btn ghost full" style="margin-top:10px" onclick="saveToLib()">${I('star',20)} Save to Your Foods</button>`}`);
  $('qv').oninput=qPrev;qPrev()}
function qRead(){QN.qty=Math.max(0,+$('qv').value||0);QN.name=$('qnm').value.trim()||QN.name}
function qPrev(){qRead();const m=em(QN);$('qprev').innerHTML=[['cal',fmt(m.cal),'kcal'],['p',r1(m.p),'protein'],['f',r1(m.f),'fat'],['c',r1(m.c),'carbs']].map(([k,v,l])=>`<div><b style="color:var(--${{cal:'cal',p:'pro',f:'fat',c:'carb'}[k]})">${v}</b><span>${l}</span></div>`).join('')}
function qStep(d){const st=QN.unit==='g'?10:(QN.qty<1?.25:.5);$('qv').value=r1(Math.max(0,(+$('qv').value||0)+d*st));qPrev()}
function qUnit(u){qRead();const g=em(QN).g;if(u==='g')QN.qty=Math.round(g);else QN.qty=+(QN.b.q*g/(QN.b.g||1)).toFixed(2);QN.unit=u;
  document.querySelectorAll('.units button').forEach(b=>b.classList.toggle('on',b.textContent===u));$('qv').value=r1(QN.qty);qPrev()}
function qSave(){qRead();if(!(QN.qty>0))return toast('Amount must be more than 0');if(QO.entry&&$('qtime')){const[h,m]=$('qtime').value.split(':').map(Number);if(!isNaN(h))QN.t=h*60+(m||0)}
  if(QN.ing&&QN.ing.length&&QN.unit!==QN.b.u){}closeSheet();QO.onSave&&QO.onSave(QN)}
function saveToLib(){qRead();const m=em(QN);D.lib.unshift({name:QN.name,emoji:QN.emoji,b:{q:QN.qty,u:QN.unit,g:Math.round(m.g),cal:m.cal,p:m.p,f:m.f,c:m.c}});save();toast('Saved to Your Foods ⭐');closeSheet()}
function openEntry(id){const e=D.entries.find(x=>x.id===id);if(!e)return;
  openQty(e,{entry:true,onSave:n=>{Object.assign(e,{name:n.name,qty:n.qty,unit:n.unit,t:n.t});save()},onRemove:()=>{D.entries=D.entries.filter(x=>x!==e);save();toast('Deleted')}})}
function dupEntry(){qRead();D.entries.push({...QN,id:uid(),day:today(),t:nowMin(),b:{...QN.b}});closeSheet();S.day=today();save();toast('Logged again ✓')}
function createFood(){openSheet(shead('Create a food')+`<label class="f">Name</label><input id="cfn" placeholder="e.g. My protein oats">
  <div class="grid2" style="gap:10px"><div><label class="f">Serving amount</label><input id="cfq" type="number" inputmode="decimal" value="1"></div><div><label class="f">Serving unit</label><input id="cfu" value="serving"></div></div>
  <label class="f">Serving weight in grams (optional)</label><input id="cfg" type="number" inputmode="decimal" placeholder="0">
  <div class="grid2" style="gap:10px"><div><label class="f">Calories</label><input id="cfc" type="number" inputmode="decimal"></div><div><label class="f">Protein (g)</label><input id="cfp" type="number" inputmode="decimal"></div><div><label class="f">Fat (g)</label><input id="cff" type="number" inputmode="decimal"></div><div><label class="f">Carbs (g)</label><input id="cfcb" type="number" inputmode="decimal"></div></div>
  <button class="btn full" style="margin-top:20px" onclick="cfSave()">Save food</button>`)}
function cfSave(){const n=$('cfn').value.trim();if(!n)return toast('Give it a name');const p=+$('cfp').value||0,f=+$('cff').value||0,c=+$('cfcb').value||0,cal=+$('cfc').value||Math.round(p*4+f*9+c*4);
  D.lib.unshift({name:n,emoji:emojiFor(n),b:{q:+$('cfq').value||1,u:$('cfu').value.trim()||'serving',g:+$('cfg').value||0,cal,p,f,c}});save();closeSheet();toast('Saved to Your Foods ⭐');if($('add').classList.contains('on'))renderAdd()}
function openLibrary(){openSheet(shead('Your Foods')+`<button class="btn ghost full" onclick="createFood()">${I('plus')} Create a food</button><div style="margin-top:10px">${D.lib.length?D.lib.map((f,i)=>`<div class="lrow"><span style="font-size:28px">${f.emoji}</span><span class="grow"><div>${esc(f.name)}</div><div class="emac" style="font-size:14px">${macLine(f.b,r1(f.b.q)+' '+f.b.u)}</div></span><button class="pen" onclick="D.lib.splice(${i},1);save();openLibrary()">${I('trash',20)}</button></div>`).join(''):'<p class="empty">No saved foods yet.</p>'}</div>`)}

/* ---- shortcuts (center + button) ---- */
function openShortcuts(){openSheet(`<div class="shead"><button class="ibtn" style="width:44px;height:44px" onclick="closeSheet()">${I('x',20)}</button><div class="h2">Shortcuts</div><span style="width:44px"></span></div>
  <div class="row sp" style="padding:6px 4px 18px">${[['spk','AI',"openAdd('ai')"],['scale','Weight','openWeight()'],['search','Search',"openAdd('search',null,true)"],['bc','Barcode',"openAdd('scan')"]].map(([i,n,f])=>`<button class="circ" onclick="closeSheet();${f}"><span>${I(i,30)}</span>${n}</button>`).join('')}</div>
  <div>${[['book','Your Foods',"openAdd('lib')"],['bolt','Quick Add',"openAdd('quick')"],['spk','Ask your coach',"go('coach');S.cview='chat';render()"],['trend','Weekly check-in',"go('coach');S.cview='plan';render()"]].map(([i,n,f])=>`<button class="lrow" onclick="closeSheet();${f}"><span class="ico">${I(i)}</span>${n}<span class="chev">${I('chev',20)}</span></button>`).join('')}</div>`)}

/* ---- food log menu ---- */
function openLogMenu(){const k=S.day,y=addD(k,-1),n=dayE(y).length;openSheet(shead(dayTitle(k))+`<div>
  <button class="lrow" onclick="copyDay('${y}','${k}')"><span class="ico">${I('copy')}</span>Copy ${dayTitle(y).toLowerCase()==='yesterday'?"yesterday's":dayTitle(y)+"'s"} food (${n})</button>
  <button class="lrow" onclick="S.day=today();closeSheet();render()"><span class="ico">${I('cal')}</span>Jump to today</button>
  <button class="lrow" style="color:var(--bad)" onclick="closeSheet();confirmSheet('Delete everything logged on this day?','Delete all',()=>{D.entries=D.entries.filter(e=>e.day!=='${k}');save()})"><span class="ico">${I('trash')}</span>Clear this day</button></div>`)}
function copyDay(from,to){const es=dayE(from);if(!es.length)return toast('Nothing to copy');es.forEach(e=>D.entries.push({...e,id:uid(),day:to,b:{...e.b}}));closeSheet();save();toast(`Copied ${es.length} foods ✓`)}

/* ---- weight ---- */
function openWeight(){const ws=[...D.weights].sort((a,b)=>b.day.localeCompare(a.day)),tw=D.weights.find(w=>w.day===today());
  openSheet(shead('Weight')+`<div class="card" style="background:var(--bg2);padding:16px">${weightChart(30)}</div>
  <div class="grid2" style="gap:10px;margin-top:16px"><div><label class="f">Weight (lb)</label><input id="wv" type="number" inputmode="decimal" step="0.1" value="${tw?tw.v:''}" placeholder="0.0"></div><div><label class="f">Body fat % (optional)</label><input id="wbf" type="number" inputmode="decimal" step="0.1" value="${(D.bf||{})[today()]??''}" placeholder="0.0"></div></div>
  <label class="f" style="margin-top:10px">Date</label><input id="wd" type="date" value="${today()}" max="${today()}">
  <button class="btn full" style="margin-top:16px" onclick="saveW()">${I('check')} Save weigh-in</button>
  <div class="sec" style="margin-top:28px"><div class="h2" style="font-size:20px">History</div></div>
  ${ws.length?ws.slice(0,40).map(w=>`<div class="lrow"><span>${pk(w.day).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><b style="margin-left:auto;font-weight:500">${(+w.v).toFixed(1)} lb${(D.bf||{})[w.day]!=null?` <span class="muted" style="font-weight:400">· ${D.bf[w.day]}%</span>`:''}</b><button class="pen" style="width:38px;height:38px" onclick="D.weights=D.weights.filter(x=>x.day!=='${w.day}');if(D.bf)delete D.bf['${w.day}'];save();openWeight()">${I('trash',18)}</button></div>`).join(''):'<p class="empty">No weigh-ins yet.</p>'}
  <p class="muted small" style="margin-top:16px">Tip: weigh in every morning after the bathroom, before eating. The trend line smooths out daily water swings.</p>`)}
function saveW(){const v=+$('wv').value,d=$('wd').value||today(),bf=$('wbf').value;if(!(v>40&&v<900))return toast('Enter your weight in pounds');if(bf!==''){if(!(+bf>2&&+bf<70))return toast('Body fat should be between 2 and 70%');D.bf=D.bf||{};D.bf[d]=+bf}const i=D.weights.findIndex(w=>w.day===d);if(i>=0)D.weights[i].v=v;else D.weights.push({day:d,v});D.weights.sort((a,b)=>a.day.localeCompare(b.day));save();openWeight();toast('Weight saved ✓')}

/* ---- expenditure ---- */
function openExpend(){const e=expend();openSheet(shead('Expenditure')+`<div style="font-size:44px;font-weight:500">${e.v?fmt(e.v):'—'} <span class="muted" style="font-size:20px">kcal / day</span></div>
  <p class="note" style="margin-top:16px">${e.data?'This is <b>calculated from your own data</b>: the calories you logged over the last 4 weeks, adjusted for how your weight trend moved. It updates every day.':'This is an <b>estimate</b>'+(D.coach?' from your coaching answers':' from your weight')+'. Log your food and weigh in most days for about 2 weeks, and ENDURA will calculate your real burn from your data instead.'}</p>
  <p class="muted small" style="margin-top:14px">Expenditure is the total calories your body burns in a day, including exercise. Eating less than this makes you lose weight, more makes you gain.</p>`)}

/* ---- strategy: coaching quiz, day editor, check-in ---- */
const CQ=[{k:'goal',q:'What is your goal?',o:[['Lose weight','lose'],['Build muscle','build'],['Gain weight','gain'],['Stay about the same','maintain']]},
{k:'sex',q:'Are you male or female?',o:[['Male','m'],['Female','f']]},{k:'age',q:'How old are you?',n:'years'},{k:'ft',q:'How tall are you? Feet first.',n:'feet'},{k:'in',q:'And the extra inches?',n:'inches'},{k:'wt',q:'What do you weigh today?',n:'lb'},
{k:'act',q:'How active are you?',o:[['Mostly sitting',1.2],['Light (1–3 workouts a week)',1.375],['Moderate (3–5 a week)',1.55],['Very active (6–7 a week)',1.725]]},
{k:'pace',q:'How fast do you want to go?',o:[['Slow and easy (0.5 lb a week)',.5],['Steady (1 lb a week)',1],['Aggressive (1.5 lb a week)',1.5]],only:['lose','gain']},
{k:'tw',q:'What is your goal weight?',n:'lb',only:['lose','gain']}];
let cq=null;const cqQ=()=>CQ.filter(x=>!x.only||x.only.includes(cq.a.goal))[cq.i];
function openCoach(){openOnboarding()}
function rCoachQ(){const q=cqQ(),lw=D.weights.length?D.weights[D.weights.length-1].v:'';
  openSheet(shead(`<span class="muted small">Question ${cq.i+1}</span>`)+`<div class="h2" style="margin-bottom:14px">${q.q}</div>`+(q.o?q.o.map((o,j)=>`<button class="opt" onclick="cqSet(${j})">${o[0]}</button>`).join(''):`<input id="cqn" type="number" inputmode="decimal" step="any" placeholder="${q.n}" value="${q.k==='wt'?lw:''}" style="font-size:22px"><button class="btn full" style="margin-top:14px" onclick="cqSet()">Next</button>`)+(cq.i?`<button class="btn ghost full" style="margin-top:10px" onclick="cq.i--;rCoachQ()">Back</button>`:''));
  const n=$('cqn');n&&setTimeout(()=>n.focus(),300)}
function cqSet(j){const q=cqQ();let v;if(q.o)v=q.o[j][1];else{v=+$('cqn').value;if(!(v>0)&&!(q.k==='in'&&v===0))return toast('Enter a number')}cq.a[q.k]=v;cq.i++;if(cqQ())rCoachQ();else cqDone()}
const macrosFor=(cal,w,g)=>{const p=Math.round(w*(g==='lose'||g==='build'?1:.8)),f=Math.round(cal*.27/9);return{cal,p,f,c:Math.max(50,Math.round((cal-p*4-f*9)/4))}};
function cqDone(silent){const a=cq.a,kg=a.wt*.4536,cm=(a.ft*12+a.in)*2.54,tdee=(10*kg+6.25*cm-5*a.age+(a.sex==='m'?5:-161))*a.act,g=a.goal,pace=(g==='lose'||g==='gain')?a.pace:0;
  let cal=g==='lose'?tdee-pace*500:g==='gain'?tdee+pace*500:g==='build'?tdee+250:tdee;cal=Math.max(a.sex==='m'?1500:1200,Math.round(cal/10)*10);
  D.coach={goal:g,pace,startW:a.wt,tw:a.tw||null,start:today(),sex:a.sex,tdee:Math.round(tdee),adj:null};D.prog=Array.from({length:7},()=>macrosFor(cal,a.wt,g));D.progName='Coached Program';D.progStart=today();
  D.weights=D.weights.filter(w=>w.day!==today());D.weights.push({day:today(),v:a.wt});D.weights.sort((x,y)=>x.day.localeCompare(y.day));cq=null;D.tip=null;if(silent){saveLocal();return}closeSheet();save();toast(`Your plan: ${fmt(cal)} kcal a day 🎯`)}
function openGoal(){const c=D.coach,lw=D.weights.length?D.weights[D.weights.length-1].v:c.startW,pr=c.tw?Math.max(0,Math.min(100,Math.round((lw-c.startW)/(c.tw-c.startW)*100))):null;
  openSheet(shead(GL[c.goal][1])+`<div class="note">Started ${pk(c.start).toLocaleDateString(undefined,{month:'short',day:'numeric'})} at <b>${c.startW} lb</b>. Now <b>${(+lw).toFixed(1)} lb</b>${c.tw?`. Goal <b>${c.tw} lb</b>`:''}.</div>
  ${pr!=null?`<div class="track" style="margin-top:18px"><i style="width:${pr}%;background:var(--acc)"></i></div><p class="muted" style="margin-top:8px">${pr}% of the way there</p>`:''}
  <button class="btn full" style="margin-top:20px" onclick="openCoach()">Start a new goal</button><button class="btn bad full" style="margin-top:10px" onclick="closeSheet();confirmSheet('End coaching? Your targets stay as they are.','End coaching',()=>{D.coach=null;D.progName='Manual Program';save()})">End coaching</button>`)}
function editDay(i){const d=D.prog[i];openSheet(shead(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i])+`<div class="grid2" style="gap:10px">${MC.map(([m,n,,u])=>`<div><label class="f">${n} (${u})</label><input id="ed-${m}" type="number" inputmode="decimal" value="${Math.round(d[m])}"></div>`).join('')}</div>
  <p class="muted small" id="edh" style="margin-top:10px"></p><div class="row sp" style="margin:18px 2px"><span>Apply to every day</span><button class="toggle" id="edall" onclick="this.classList.toggle('on')"></button></div><button class="btn full" onclick="saveDay(${i})">Save targets</button>`);
  const h=()=>{const p=+$('ed-p').value||0,f=+$('ed-f').value||0,c=+$('ed-c').value||0;$('edh').textContent=`Your macros add up to ${fmt(p*4+f*9+c*4)} kcal.`};['p','f','c'].forEach(m=>$('ed-'+m).oninput=h);h()}
function saveDay(i){const n={};MC.forEach(([m])=>n[m]=Math.max(0,+$('ed-'+m).value||0));if(n.cal<800)return toast('Calories look too low');if($('edall').classList.contains('on'))D.prog=D.prog.map(()=>({...n}));else D.prog[i]=n;if(!D.coach)D.progName='Manual Program';closeSheet();save()}
function openStratMenu(){openSheet(shead('Strategy')+`<button class="lrow" onclick="openCoach()"><span class="ico">${I('strat')}</span>${D.coach?'Start a new goal':'Set up a goal'}</button><button class="lrow" onclick="editDay(0)"><span class="ico">${I('sliders')}</span>Edit targets</button>
  <button class="lrow" onclick="closeSheet();confirmSheet('Reset every day to 2,000 kcal?','Reset',()=>{D.prog=blank().prog;D.progName='Manual Program';D.progStart=today();save()})"><span class="ico">${I('trash')}</span>Reset program</button>`)}
function checkIn(){const c=D.coach,tr=trend(),t=today(),from=c.start>addD(t,-14)?c.start:addD(t,-14),span=(pk(t)-pk(from))/864e5,a=tr[from],b=tr[t];
  if(span<10||a==null||b==null||D.weights.filter(w=>w.day>=from).length<5)return{msg:`Keep weighing in and logging. After about two weeks of data I'll check whether your ${fmt(tgt(t).cal)} kcal target is working and suggest changes.`};
  const r=(b-a)/span*7,g=c.goal,tr2=g==='lose'?-c.pace:g==='gain'?c.pace:g==='build'?.25:0,rs=`Your trend is ${r>=0?'up':'down'} <b>${Math.abs(r).toFixed(1)} lb a week</b>`;let adj=0,m='';
  if(g==='lose'){if(r>tr2*.5){adj=-150;m="That's slower than your plan."}else if(r<tr2*1.6){adj=150;m="That's faster than planned, which can cost muscle."}}
  else if(g==='gain'){if(r<tr2*.5){adj=150;m="That's slower than your plan."}else if(r>tr2*1.6+.3){adj=-150;m="That's faster than planned."}}
  else if(g==='build'){if(r<.1){adj=150;m="You're not gaining, so muscle growth may stall."}else if(r>.75){adj=-100;m="That's quicker than ideal for lean gains."}}
  else if(Math.abs(r)>.5){adj=r<0?150:-150;m='Your weight is drifting.'}
  if(!adj)return{msg:`✅ On track. ${rs}, right where your plan wants it.`};
  const ok=!c.adj||(pk(t)-pk(c.adj))/864e5>=7;return{msg:`${rs}. ${m}`+(ok?'':' Give your last change a few more days to show up.'),adj:ok?adj:0}}
function applyAdj(n){const lw=D.weights.length?D.weights[D.weights.length-1].v:D.coach.startW,min=D.coach.sex==='m'?1500:1200;
  D.prog=D.prog.map(d=>macrosFor(Math.max(min,d.cal+n),lw,D.coach.goal));D.coach.adj=today();save();toast(`Targets ${n>0?'raised':'lowered'} by ${Math.abs(n)} kcal`)}

/* ---- account, reminders, about ---- */
function openAccount(rec){const p=prof||{};const on=localStorage.getItem(AUTOKEY)!=='0';
  openSheet(shead('Account')+`<div class="lgroup" style="background:var(--bg2)">
   <div class="lrow"><span class="muted">Email</span><b style="margin-left:auto;font-weight:500;overflow:hidden;text-overflow:ellipsis">${esc(me?me.email:'')}</b></div>
   <div class="lrow"><span class="muted">Username</span><b style="margin-left:auto;font-weight:500">${esc(p.username||'—')}</b></div>
   <div class="lrow"><span class="muted">Password</span><b style="margin-left:auto">••••••••</b></div>
   <div class="lrow"><span class="muted">Plan</span><b style="margin-left:auto;font-weight:500">${p.plan==='lifetime'||!p.plan?'Lifetime ♾️':esc(p.plan)}</b></div>
   <div class="lrow"><span class="muted">Access</span><b style="margin-left:auto;font-weight:500">${p.plan_expires_at?new Date(p.plan_expires_at).toLocaleDateString():'Never expires'}</b></div>
   <div class="lrow"><span class="muted">License key</span><b style="margin-left:auto;font-weight:500;font-size:16px">${esc(p.license_key||'—')}</b></div>
   <div class="lrow"><span class="muted">Member since</span><b style="margin-left:auto;font-weight:500">${p.created_at?new Date(p.created_at).toLocaleDateString():'—'}</b></div></div>
  <label class="f" style="margin-top:20px">${rec?'Choose a new password':'Change password'}</label><input id="npw" type="password" minlength="6" autocomplete="new-password" placeholder="New password (6+ characters)">
  <button class="btn full" style="margin-top:12px" onclick="changePw()">Update password</button><p class="small" id="pwmsg" style="margin-top:8px"></p>
  <div class="row sp" style="margin:16px 2px"><span>Stay signed in on this device</span><button class="toggle ${on?'on':''}" onclick="this.classList.toggle('on');setAuto(this.classList.contains('on'))"></button></div>
  <p class="muted small">Passwords are stored encrypted, so nobody (including ENDURA) can read yours.</p>`)}
async function changePw(){const v=$('npw').value,m=$('pwmsg');if(v.length<6)return m.textContent='Use at least 6 characters.';const r=await sbc.auth.updateUser({password:v});m.textContent=r.error?r.error.message:'Password changed ✓';if(!r.error)$('npw').value=''}
function setAuto(on){localStorage.setItem(AUTOKEY,on?'1':'0');const from=on?sessionStorage:localStorage,to=on?localStorage:sessionStorage;Object.keys(from).filter(k=>k.startsWith('sb-')).forEach(k=>{to.setItem(k,from.getItem(k));from.removeItem(k)})}
function openReminders(){const p=prof||{};openSheet(shead('Reminders')+`<div class="lgroup" style="background:var(--bg2)">
  <div class="lrow"><span>Daily calorie reminder</span><button id="rc" class="toggle ${p.remind_cal?'on':''}" style="margin-left:auto" onclick="this.classList.toggle('on');savePrefs()"></button></div>
  <div class="lrow"><span class="muted">Time</span><input id="rct" type="time" value="${p.cal_time||'18:00'}" onchange="savePrefs()" style="width:auto;margin-left:auto"></div>
  <div class="lrow"><span>ENDURA weigh-in reminder</span><button id="rw" class="toggle ${p.remind_workout?'on':''}" style="margin-left:auto" onclick="this.classList.toggle('on');savePrefs()"></button></div>
  <div class="lrow"><span class="muted">Time</span><input id="rwt" type="time" value="${p.workout_time||'08:00'}" onchange="savePrefs()" style="width:auto;margin-left:auto"></div></div>
  <button class="btn full" style="margin-top:16px" onclick="enablePush()">${I('bell')} Turn on notifications</button><button class="btn ghost full" style="margin-top:10px" onclick="testPush()">Send a test</button>
  <p class="small" id="nmsg" style="margin-top:10px"></p><p class="note small" style="margin-top:10px">On iPhone, notifications only work after you tap Share → Add to Home Screen and open ENDURA from its icon.</p>`)}
async function savePrefs(){if(!me)return;const v={remind_cal:$('rc').classList.contains('on'),remind_workout:$('rw').classList.contains('on'),cal_time:$('rct').value||'18:00',workout_time:$('rwt').value||'08:00',tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'};
  const r=await sbc.from('profiles').update(v).eq('id',me.id);if(!r.error)prof=Object.assign(prof||{},v);$('nmsg').textContent=r.error?'Could not save: '+r.error.message:'Saved ✓'}
function b64u(s){const b=(s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'),r=atob(b);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))}
async function enablePush(){const m=$('nmsg');try{if(!('serviceWorker' in navigator)||!('PushManager' in window)||!window.Notification){m.textContent="This browser can't do notifications here. On iPhone, add ENDURA to your Home Screen first.";return}
  if(await Notification.requestPermission()!=='granted'){m.textContent='Notifications are blocked. Allow them for ENDURA in your settings, then try again.';return}
  const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const kr=await sbc.functions.invoke('reminders',{body:{action:'key'}});if(kr.error||!kr.data)throw new Error('could not reach the server');
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(kr.data.publicKey)}),j=sub.toJSON(),r=await sbc.from('push_subs').upsert({endpoint:j.endpoint,user_id:me.id,p256dh:j.keys.p256dh,auth:j.keys.auth});if(r.error)throw new Error(r.error.message);
  if(!$('rc').classList.contains('on')&&!$('rw').classList.contains('on'))$('rc').classList.add('on');await savePrefs();m.textContent='Notifications are on for this device ✓'}catch(e){m.textContent='Could not turn on notifications: '+e.message}}
async function testPush(){const r=await sbc.functions.invoke('reminders',{body:{action:'test'}});$('nmsg').textContent=r.error?'Test failed: '+r.error.message:(r.data.sent?'Sent! It should pop up in a few seconds.':'No device registered yet. Tap Turn on notifications first.')}
function openAbout(){openSheet(shead('About')+`<div class="logo" style="margin-top:0">ENDURA<span>.</span></div><p class="muted">Version ${VERSION}</p><div class="card" style="background:var(--bg2);margin-top:18px"><div class="muted small">Created by</div><div class="kpi" style="margin-top:6px">Nova</div><p class="muted small" style="margin-top:8px">Design, features and code by Nova.</p></div><p class="note" style="margin-top:16px">Packaged-food data comes from Open Food Facts, a free, open database. AI calorie estimates can be wrong, so check them before you log.</p>`)}

/* ---- steps, period, data manager ---- */
function openSteps(){const st=D.steps||{},ks=Object.keys(st).sort().reverse();
  openSheet(shead('Steps')+`<button class="btn full" style="margin-bottom:18px" onclick="openWalk()">👟 Track a walk with GPS</button><div class="grid2" style="gap:10px"><div><label class="f">Steps</label><input id="sv" type="number" inputmode="numeric" step="1" value="${st[today()]??''}" placeholder="0"></div><div><label class="f">Date</label><input id="sd" type="date" value="${today()}" max="${today()}"></div></div>
  <button class="btn full" style="margin-top:16px" onclick="saveSteps()">${I('check')} Save steps</button>
  <div class="sec" style="margin-top:28px"><div class="h2" style="font-size:20px">History</div></div>
  ${ks.length?ks.slice(0,40).map(k=>`<div class="lrow"><span>${pk(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><b style="margin-left:auto;font-weight:500">${fmt(st[k])}</b><button class="pen" style="width:38px;height:38px" onclick="delete D.steps['${k}'];save();openSteps()" aria-label="Delete">${I('trash',18)}</button></div>`).join(''):'<p class="empty">No steps logged yet.</p>'}
  <p class="muted small" style="margin-top:16px">Copy today's count from your phone's health app or watch.</p>`)}
function saveSteps(){const v=Math.round(+$('sv').value),d=$('sd').value||today();if(!(v>=0&&v<200000)||$('sv').value==='')return toast('Enter your step count');D.steps=D.steps||{};D.steps[d]=v;save();openSteps();toast('Steps saved ✓')}
function openPeriod(){const ps=[...(D.period||[])].sort().reverse();
  let cyc='';if(ps.length>1){const g=[];for(let i=0;i<ps.length-1;i++)g.push((pk(ps[i])-pk(ps[i+1]))/864e5);const avg=Math.round(g.reduce((a,b)=>a+b,0)/g.length);cyc=`<p class="muted" style="margin-top:12px">Average cycle: <b style="color:var(--text)">${avg} days</b>. Next period around ${pk(addD(ps[0],avg)).toLocaleDateString(undefined,{month:'short',day:'numeric'})}.</p>`}
  openSheet(shead('Period')+`<label class="f">Period started on</label><input id="pd" type="date" value="${today()}" max="${today()}">
  <button class="btn full" style="margin-top:16px" onclick="savePeriod()">${I('check')} Log period start</button>${cyc}
  <div class="sec" style="margin-top:28px"><div class="h2" style="font-size:20px">History</div></div>
  ${ps.length?ps.slice(0,24).map(k=>`<div class="lrow"><span>${pk(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</span><button class="pen" style="width:38px;height:38px;margin-left:auto" onclick="D.period=D.period.filter(x=>x!=='${k}');save();openPeriod()" aria-label="Delete">${I('trash',18)}</button></div>`).join(''):'<p class="empty">Nothing logged yet.</p>'}
  <p class="muted small" style="margin-top:16px">Water weight often rises a few days before and during a period. Your weight trend smooths that out.</p>`)}
function savePeriod(){const d=$('pd').value||today();D.period=D.period||[];if(!D.period.includes(d))D.period.push(d);save();openPeriod();toast('Logged ✓')}
function exportCSV(){const rows=[['date','time','food','quantity','unit','calories','protein_g','fat_g','carbs_g']];
  [...D.entries].sort((a,b)=>a.day.localeCompare(b.day)||a.t-b.t).forEach(e=>{const m=em(e);rows.push([e.day,`${Math.floor(e.t/60)}:${pad(e.t%60)}`,e.name,e.qty,e.unit||'',Math.round(m.cal),r1(m.p),r1(m.f),r1(m.c)])});
  const csv=rows.map(r=>r.map(v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.href=u;a.download='endura-food-log-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function openDataMgr(){const days=new Set(D.entries.map(e=>e.day)).size;
  openSheet(shead('Nutrition Data Manager')+`<div class="grid2" style="gap:10px"><div class="card" style="background:var(--bg2)"><div class="muted small">Foods logged</div><div class="kpi" style="margin-top:6px">${fmt(D.entries.length)}</div></div><div class="card" style="background:var(--bg2)"><div class="muted small">Days logged</div><div class="kpi" style="margin-top:6px">${days}</div></div>
   <div class="card" style="background:var(--bg2)"><div class="muted small">Weigh-ins</div><div class="kpi" style="margin-top:6px">${D.weights.length}</div></div><div class="card" style="background:var(--bg2)"><div class="muted small">Saved foods</div><div class="kpi" style="margin-top:6px">${(D.lib||[]).length}</div></div></div>
  <div class="lgroup" style="margin-top:18px"><button class="lrow" onclick="exportCSV()"><span class="ico">${I('file')}</span><span class="grow">Export food log (CSV)<div class="muted small">Opens in Excel, Numbers or Google Sheets</div></span></button>
  <button class="lrow" onclick="exportData()"><span class="ico">${I('file')}</span><span class="grow">Export full backup (JSON)<div class="muted small">Food, weight, body fat, steps, plan</div></span></button>
  <button class="lrow" onclick="$('f-import2').click()"><span class="ico">${I('upload')}</span><span class="grow">Import a backup<div class="muted small">Replaces what's on this account</div></span></button></div>
  <input type="file" id="f-import2" accept="application/json" class="hidden" onchange="closeSheet();importData(event)">`)}

// Weigh-in push reminder is switched on automatically when coaching starts (if the user never set reminders).
async function autoWeighReminder(){if(!me||!prof||prof.remind_workout)return;
  const v={remind_workout:true,workout_time:prof.workout_time||'08:00',tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'};try{const r=await sbc.from('profiles').update(v).eq('id',me.id);if(!r.error)prof=Object.assign(prof,v)}catch(_){}}
