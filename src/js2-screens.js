/* ===== screens ===== */
const MC=[['cal','Calories','var(--cal)','kcal'],['p','Protein','var(--pro)','g'],['f','Fat','var(--fat)','g'],['c','Carbs','var(--carb)','g']];
function go(t){S.tab=t;window.scrollTo(0,0);render()}
function render(){
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='s-'+S.tab));
  $('tabs').innerHTML=[['home','Home','dash'],['log','Food Log','food'],null,['coach','Coach','spk'],['friends','Friends','users']].map(t=>t?`<button class="tab ${S.tab===t[0]?'on':''}" onclick="go('${t[0]}')">${I(t[2])}${t[1]}</button>`:`<button class="fab" onclick="openShortcuts()" aria-label="Add food or weight">${I('plus')}</button>`).join('');
  $('sbar').classList.toggle('hidden',!(S.tab==='home'||S.tab==='log'));
  ({home:rHome,log:rLog,coach:rCoach,friends:rFriends,me:rMe})[S.tab]();
}

/* ---- trends & estimates ---- */
function trend(){const ws=[...D.weights].sort((a,b)=>a.day.localeCompare(b.day));if(!ws.length)return{};
  const m={};ws.forEach(w=>m[w.day]=w.v);const out={};let t=null,k=ws[0].day,end=today();if(ws[ws.length-1].day>end)end=ws[ws.length-1].day;
  while(k<=end){if(m[k]!=null)t=t==null?m[k]:t+.18*(m[k]-t);out[k]=t;k=addD(k,1)}return out}
function expend(end){end=end||addD(today(),-1);const tr=trend(),start=addD(end,-27);let n=0,sum=0;
  for(let k=start;k<=end;k=addD(k,1)){const c=dayT(k).cal;if(c>300){n++;sum+=c}}
  let first=null;for(let k=start;k<=end;k=addD(k,1))if(tr[k]!=null){first=k;break}const b=tr[end];
  if(n>=10&&first&&b!=null){const days=(pk(end)-pk(first))/864e5;if(days>=10){const v=sum/n-(b-tr[first])*3500/days;if(v>1100&&v<6000)return{v:Math.round(v),data:true}}}
  if(D.coach&&D.coach.tdee)return{v:D.coach.tdee,data:false};
  const lw=lastW();return{v:lw?Math.round(lw*15):null,data:false}}
const lastW=()=>D.weights.length?+D.weights[D.weights.length-1].v:null;
function rate(){ // lb per week from the smoothed trend over the last 3 weeks
  const tr=trend(),t=today();let a=null,from=null;for(let i=21;i>=7;i--){const k=addD(t,-i);if(tr[k]!=null){a=tr[k];from=k;break}}
  if(a==null||tr[t]==null)return null;return(tr[t]-a)/((pk(t)-pk(from))/864e5)*7}
function eta(){const c=D.coach;if(!c||!c.tw)return null;const now=trend()[today()]??lastW()??c.startW,left=c.tw-now;if(Math.abs(left)<.3||(c.goal==='lose'&&left>0)||(c.goal==='gain'&&left<0))return{done:true};
  let r=rate();const want=Math.sign(left);if(r==null||Math.sign(r)!==want||Math.abs(r)<.1)r=want*(c.pace||.5);
  const wk=Math.abs(left/r);return{date:new Date(Date.now()+wk*7*864e5),weeks:wk,r,fromData:rate()!=null&&Math.sign(rate())===want}}
function spark(vals,color,mark){const pts=vals.map((v,i)=>[i,v]).filter(p=>p[1]!=null);if(!pts.length)return `<svg class="spark" viewBox="0 0 300 56"><line x1="0" y1="28" x2="300" y2="28" stroke="var(--chip2)" stroke-width="3" stroke-dasharray="4 8"/></svg>`;
  const ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),rg=hi-lo||1,n=Math.max(vals.length-1,1);
  const xy=pts.map(([i,v])=>[8+i/n*284,hi===lo?28:46-(v-lo)/rg*36]);
  return `<svg class="spark" viewBox="0 0 300 56"><polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/>${xy.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="var(--card)" stroke="${color}" stroke-width="3"/>`).join('')}</svg>`}
function track(v,t,color,pre){const W=v=>Math.max(0,Math.min(v/t,1.25))/1.25*100;
  return `<div class="track">${pre?`<i class="dim" style="width:${W(pre)}%;background:${color}"></i>`:''}<i style="left:${pre?W(pre):0}%;width:${Math.max(0,W((pre||0)+v)-W(pre||0))}%;min-width:${v>0?4:0}px;background:${color}"></i><b style="left:${100/1.25}%"></b></div>`}

/* ---- home ---- */
function rHome(){
  const t=today(),T=dayT(t),G=tgt(t),left=Math.round(G.cal-T.cal),over=left<0,pct=Math.min(1,T.cal/G.cal),x=xpInfo();
  const h=new Date().getHours(),un=prof?prof.username:(me?me.email.split('@')[0]:'');
  const R=46,C=2*Math.PI*R;
  const ring=`<div class="hero ${over?'over':''}"><svg viewBox="0 0 100 100"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9B7BFF"/><stop offset="1" stop-color="#FF6FB5"/></linearGradient></defs>
    <circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--chip)" stroke-width="7"/>
    <circle class="arc" id="harc" cx="50" cy="50" r="${R}" fill="none" stroke="${over?'var(--bad)':'url(#rg)'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${S.ringDrawn?C*(1-pct):C}"/></svg>
    <div class="mid"><div class="big">${fmt(Math.abs(left))}</div><div class="lbl">${over?'kcal over':'kcal left'}</div><div class="ate"><b>${fmt(T.cal)}</b> eaten of ${fmt(G.cal)}</div></div></div>`;
  const m3=[['p','Protein','var(--pro)'],['c','Carbs','var(--carb)'],['f','Fat','var(--fat)']].map(([m,n,c])=>`<div class="m3"><div class="n">${n}<b>${Math.round(T[m])}<span class="muted" style="font-weight:400">/${Math.round(G[m])}g</span></b></div><div class="bar"><i style="width:${Math.min(100,T[m]/G[m]*100)}%;background:${c}"></i></div></div>`).join('');
  const tip=D.tip&&D.tip.day===t?D.tip.text:null;
  const e=eta(),c=D.coach,now=trend()[t]??lastW();
  let goal;
  if(!c)goal=`<div class="card" style="margin-top:14px"><div class="h2">Set your goal</div><p class="muted" style="margin:6px 0 14px">Tell ENDURA what you're aiming for and it builds your calories, macros and a finish date.</p><button class="btn grad full" onclick="openOnboarding()">Build my plan</button></div>`;
  else if(c.tw&&now!=null){const span=c.tw-c.startW,p=span?Math.max(0,Math.min(1,(now-c.startW)/span)):1;
    goal=`<button class="card runway tap" onclick="go('coach');S.cview='plan';render()"><div class="row sp"><div><div class="muted small">${GL[c.goal][1]}</div><div class="kpi">${now.toFixed(1)}<small>lb now</small></div></div><div style="text-align:right"><div class="muted small">${e&&e.done?'Goal':'On pace for'}</div><div class="kpi" style="font-size:22px">${e&&e.done?'Reached 🎉':e?e.date.toLocaleDateString(undefined,{month:'short',day:'numeric'}):'—'}</div></div></div>
     <div class="rw"><i style="width:${p*100}%"></i><b style="left:${p*100}%"></b></div><div class="ends"><span>${c.startW} lb start</span><span>${c.tw} lb goal</span></div>
     ${e&&!e.done?`<p class="muted small" style="margin-top:10px">${e.fromData?`Your trend is moving ${Math.abs(e.r).toFixed(1)} lb a week.`:`Based on your plan of ${c.pace} lb a week.`} ${Math.abs(c.tw-now).toFixed(1)} lb to go.</p>`:''}</button>`}
  else goal=`<button class="card tap" style="margin-top:14px" onclick="go('coach');S.cview='plan';render()"><div class="muted small">${GL[c.goal][1]}</div><div class="kpi">${fmt(G.cal)}<small>kcal a day</small></div><p class="muted small" style="margin-top:8px">${now!=null?`Weight trend ${now.toFixed(1)} lb.`:'Weigh in to start tracking your trend.'}</p></button>`;
  const wt=D.weights.find(w=>w.day===t),wc=(D.water||{})[t]||0;
  const meals=dayE(t).sort((a,b)=>a.t-b.t);
  const wk=[...Array(7)].map((_,i)=>addD(t,i-6)),logged=wk.filter(k=>dayT(k).cal>0),avg=logged.length?logged.reduce((a,k)=>a+dayT(k).cal,0)/logged.length:0,onT=logged.filter(k=>dayT(k).cal<=tgt(k).cal*1.05&&k!==t).length;
  $('s-home').innerHTML=`<div class="greet"><div><div class="h1">${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}${un?`, ${esc(un)}`:''}</div>
    <div class="sub" style="margin-top:8px">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}${x.st?`<span class="streak">🔥 ${x.st}-day streak</span>`:''}</div></div>
    <button class="avbtn" onclick="go('me')" aria-label="Profile">${esc((un||'?')[0].toUpperCase())}</button></div>
  ${ring}<div class="macro3">${m3}</div>
  <button class="tipcard" onclick="go('coach');S.cview='chat';render()"><span class="ic">${I('spk',20)}</span><span><p id="tiptext">${tip?esc(tip):D.entries.length?'Getting today\'s tip from your coach…':'Log your first meal and your coach will start giving you tips based on what you eat.'}</p><small>Coach · tap to chat</small></span></button>
  ${goal}
  <div class="grid2" style="margin-top:14px">
   <div class="card"><div class="row sp"><span class="muted small">Water</span><b>${wc}/8</b></div><div class="water">${[...Array(8)].map((_,i)=>`<button class="${i<wc?'on':''}" onclick="setWater(${i+1===wc?i:i+1})" aria-label="${i+1} glasses"></button>`).join('')}</div></div>
   <div class="card">${wt?`<div class="muted small">Weighed in</div><div class="kpi" style="margin-top:8px">${(+wt.v).toFixed(1)}<small>lb</small></div><button class="link small" style="margin-top:10px" onclick="openWeight()">Trend ${now!=null?now.toFixed(1):'—'} lb</button>`:`<div class="muted small">Weigh in today</div><div class="wkin"><input id="hw" type="number" inputmode="decimal" step="0.1" placeholder="lb"></div><button class="btn full" style="margin-top:10px;padding:12px" onclick="quickW()">Save</button>`}</div>
  </div>
  <div class="sec"><div class="h2">Today's food</div><button class="link" onclick="go('log')">Open log</button></div>
  <div class="card meals">${meals.length?meals.slice(-5).reverse().map(e=>{const m=em(e);return `<button class="lrow" onclick="openEntry('${e.id}')"><span class="emo">${e.emoji||emojiFor(e.name)}</span><span class="grow" style="text-align:left"><div>${esc(e.name)}</div><div class="muted small">${hrLabel(Math.floor(e.t/60)).replace(' ',' ')} · ${Math.round(m.p)}g protein</div></span><b style="font-weight:600">${fmt(m.cal)}</b></button>`}).join(''):`<p class="muted" style="padding:6px 0 4px">Nothing yet. Snap a photo with ✨ or search below.</p><button class="btn grad full" style="margin-top:12px" onclick="openAdd('ai')">${I('spk')} Snap my meal</button>`}</div>
  <div class="sec"><div class="h2">This week</div></div>
  <div class="grid2"><div class="card"><div class="muted small">Average intake</div><div class="kpi" style="margin-top:8px">${avg?fmt(avg):'—'}<small>kcal</small></div>${spark(wk.map(k=>dayT(k).cal||null),'var(--cal)')}</div>
   <div class="card"><div class="muted small">Days on target</div><div class="kpi" style="margin-top:8px">${onT}<small>of ${Math.max(0,logged.filter(k=>k!==t).length)}</small></div><div class="wkdots" style="margin-top:22px">${wk.map(k=>{const v=dayT(k).cal;return `<i class="${!v?'':v<=tgt(k).cal*1.05?'ok':'over'}" title="${k}"></i>`}).join('')}</div></div></div>
  <div class="grid2" style="margin-top:14px"><button class="card mcard tap" onclick="openWeight()"><div class="t">Weight trend</div><div class="s">Last 30 days</div>${spark([...Array(30)].map((_,i)=>trend()[addD(t,i-29)]??null),'var(--acc)')}<div class="v"><span>${now!=null?now.toFixed(1):'—'}<small>lb</small></span>${I('chev')}</div></button>
   <button class="card mcard tap" onclick="openExpend()"><div class="t">Expenditure</div><div class="s">${expend().data?'From your data':'Estimate'}</div>${spark(wk.map(k=>expend(k).v),'var(--pro)')}<div class="v"><span>${expend().v?fmt(expend().v):'—'}<small>kcal</small></span>${I('chev')}</div></button></div>`;
  if(!S.ringDrawn&&me){S.ringDrawn=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{const a=$('harc'),p=Math.min(1,dayT(today()).cal/tgt(today()).cal);a&&a.setAttribute('stroke-dashoffset',C*(1-p))}))}
  if(!tip&&D.entries.length)loadTip();
}
function setWater(n){D.water=D.water||{};D.water[today()]=n;save()}
function quickW(){const v=+$('hw').value;if(!(v>40&&v<900))return toast('Enter your weight in pounds');D.weights=D.weights.filter(w=>w.day!==today());D.weights.push({day:today(),v});D.weights.sort((a,b)=>a.day.localeCompare(b.day));save();toast('Weight saved ✓')}

/* ---- food log ---- */
function dayTitle(k){const t=today();if(k===t)return 'Today';if(k===addD(t,-1))return 'Yesterday';if(k===addD(t,1))return 'Tomorrow';return pk(k).toLocaleDateString(undefined,{month:'short',day:'numeric'})}
function rLog(){
  const k=S.day,wk=monday(k),T=dayT(k),G=tgt(k),es=dayE(k).sort((a,b)=>a.t-b.t),isT=k===today(),nh=new Date().getHours();
  const strip=[...Array(7)].map((_,i)=>{const d=addD(wk,i),p=Math.min(100,dayT(d).cal/tgt(d).cal*100);return `<button class="dpill ${d===k?'sel':''} ${d===today()?'today':''}" style="--p:${p}" onclick="S.day='${d}';render()">${pk(d).getDate()}<small>${DN[i]}</small></button>`}).join('');
  const mrow=MC.map(([m,,c])=>`<div><b>${m==='cal'?I('fire',15):m.toUpperCase()}</b>${Math.round(T[m])} / ${Math.round(G[m])}<i><u style="width:${Math.min(100,T[m]/G[m]*100)}%;background:${c}"></u></i></div>`).join('');
  let first=Math.min(6,...es.map(e=>Math.floor(e.t/60))),tl='';
  for(let h=first;h<24;h++){const he=es.filter(e=>Math.floor(e.t/60)===h),ht=sumOf(he);
    tl+=`<div class="hr"><span class="hpill ${isT&&h===nh?'now':''}">${hrLabel(h)}</span><button class="plus" onclick="openAdd('search',${h})" aria-label="Add at ${hrLabel(h)}">${I('plus')}</button>${he.length?`<div class="htot"><span>${fmt(ht.cal)}<em>${I('fire')}</em></span><span>${Math.round(ht.p)}<em>P</em></span><span>${Math.round(ht.f)}<em>F</em></span><span>${Math.round(ht.c)}<em>C</em></span></div>`:''}</div>`;
    let lastT=-1;he.forEach(e=>{const show=e.t!==lastT;lastT=e.t;tl+=`<div class="ent"><span class="tm ${show?'':'blank'}">${Math.floor(e.t/60)%12||12}:${pad(e.t%60)}</span><button class="ecard" onclick="openEntry('${e.id}')"><span class="emo">${e.emoji||emojiFor(e.name)}</span><span class="grow"><div class="ename">${esc(e.name)}</div><div class="emac">${macLine(em(e),qtyLabel(e))}</div></span><span class="pen">${I('pen')}</span></button></div>`})}
  $('s-log').innerHTML=`<div class="daybar" id="daybar"><div class="top" style="margin-bottom:18px"><div class="h1">${dayTitle(k)}</div><div class="row" style="gap:10px">
    <label class="ibtn" style="position:relative">${I('cal')}<input type="date" value="${k}" onchange="if(this.value){S.day=this.value;render()}" style="position:absolute;inset:0;opacity:0;padding:0" aria-label="Pick a day"></label>
    <button class="ibtn" onclick="go('coach');S.cview='plan';render()" aria-label="Targets">${I('sliders')}</button><button class="ibtn" onclick="openLogMenu()" aria-label="More">${I('kebab')}</button></div></div>
   <div class="strip" id="strip">${strip}</div><div class="mrow">${mrow}</div></div>
   <div class="tl">${tl}</div>${es.length?'':`<p class="empty">Nothing logged ${isT?'yet today':'this day'}.<br>Tap <b>+</b> next to an hour, or search below.</p>`}`;
  const st=$('strip');let x0=null;st.ontouchstart=e=>x0=e.touches[0].clientX;st.ontouchend=e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50){S.day=addD(S.day,dx<0?7:-7);render()}x0=null};
  if(S.jump!=null){const h=S.jump;S.jump=null;S.scrolled=1;setTimeout(()=>{const n=[...document.querySelectorAll('.hpill')].find(p=>p.textContent.trim().startsWith(hrLabel(h)));n&&window.scrollTo({top:n.getBoundingClientRect().top+scrollY-260,behavior:'smooth'})},80)}
  else if(isT&&!S.scrolled){S.scrolled=1;setTimeout(()=>{const n=document.querySelector('.hpill.now');if(n&&nh>9)window.scrollTo({top:n.getBoundingClientRect().top+scrollY-320})},60)}
}
addEventListener('scroll',()=>{const b=$('daybar');if(b&&S.tab==='log')b.classList.toggle('small',scrollY>140)},{passive:true});

/* ---- coach (chat + plan) ---- */
const GL={lose:['LOSE','Lose weight'],gain:['GAIN','Gain weight'],build:['BUILD','Build muscle'],maintain:['HOLD','Stay the same']};
function rCoach(){const v=S.cview||'chat';
  $('s-coach').innerHTML=`<div class="top" style="margin-bottom:12px"><div class="h1">Coach</div>${v==='chat'&&(D.chat||[]).length?`<button class="ibtn" onclick="D.chat=[];save()" aria-label="Clear chat">${I('trash',20)}</button>`:''}</div>
  <div class="segbar"><button class="${v==='chat'?'on':''}" onclick="S.cview='chat';render()">Chat</button><button class="${v==='plan'?'on':''}" onclick="S.cview='plan';render()">Your plan</button></div><div id="cbody"></div>`;
  v==='chat'?rChat():rPlan()}
function rChat(){const msgs=D.chat||[],un=prof?prof.username:'';
  const quick=['What should I eat for dinner?','Why isn\'t my weight moving?','How am I doing this week?','High-protein snack ideas','Plan tomorrow\'s meals for me'];
  $('cbody').innerHTML=`<div class="chat" id="chat">${msgs.length?'':`<div class="bub ai">Hey${un?' '+esc(un):''}! I'm your ENDURA coach. I can see your food log, targets and weight trend, so ask me anything: what to eat, why the scale moved, or how to hit your protein.</div>`}${msgs.map(m=>`<div class="bub ${m.role==='user'?'me':'ai'}">${esc(m.text)}</div>`).join('')}${S.coachBusy?'<div class="bub ai typing"><span class="spin" style="width:16px;height:16px;vertical-align:-3px"></span>  Thinking…</div>':''}</div>
  <div class="qchips">${quick.map(q=>`<button onclick="askCoach(${esc(JSON.stringify(q))})">${esc(q)}</button>`).join('')}</div>
  <div class="ask"><textarea id="cq" rows="1" placeholder="Ask your coach…" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();askCoach(this.value)}"></textarea><button class="send" onclick="askCoach($('cq').value)" aria-label="Send">${I('up',22)}</button></div>
  <p class="muted tiny" style="margin-top:10px">Coach replies come from AI and can be wrong. It isn't medical advice.</p>`;
  const c=$('chat');c&&c.lastElementChild&&msgs.length&&setTimeout(()=>window.scrollTo({top:document.body.scrollHeight}),30)}
function rPlan(){
  const c=D.coach,pg=D.prog,mx=Math.max(...pg.map(d=>d.p*4+d.f*9+d.c*4),1),e=eta();
  const head=c?`<button class="goalc" onclick="openGoal()"><b>${GL[c.goal][0]}</b><span>${c.goal==='lose'||c.goal==='gain'?(c.goal==='lose'?'−':'+')+c.pace+' lb / week':GL[c.goal][1]}</span>${c.tw?`<span style="font-size:15px;opacity:.8">${e&&!e.done?'Goal '+c.tw+' lb · '+e.date.toLocaleDateString(undefined,{month:'short',day:'numeric'}):'Goal '+c.tw+' lb'}</span>`:''}</button>`:`<button class="goalc" onclick="openOnboarding()"><b>GOAL</b><span>Build my plan</span></button>`;
  const cols=pg.map((d,i)=>{const H=v=>Math.max(30,v/mx*210);return `<button class="pcol" onclick="editDay(${i})"><span class="cp">${fmt(d.cal)}</span><span class="blk" style="height:${H(d.p*4)}px;background:var(--pro)">${Math.round(d.p)} P</span><span class="blk" style="height:${H(d.f*9)}px;background:var(--fat)">${Math.round(d.f)} F</span><span class="blk" style="height:${H(d.c*4)}px;background:var(--carb)">${Math.round(d.c)} C</span><span class="dn">${DL[i]}</span></button>`}).join('');
  const st=c?checkIn():null,ex=expend();
  $('cbody').innerHTML=head+`
  ${st?`<div class="card" style="margin-bottom:14px"><div class="h2" style="font-size:19px;margin-bottom:8px">Weekly check-in</div><p style="line-height:1.45">${st.msg}</p>${st.adj?`<button class="btn grad full" style="margin-top:14px" onclick="applyAdj(${st.adj})">${st.adj>0?'Add':'Cut'} ${Math.abs(st.adj)} kcal a day</button>`:''}</div>`:''}
  <div class="card"><div class="row sp"><div class="h2" style="font-size:19px">${esc(D.progName||'Manual Program')}</div><button class="link small" onclick="openStratMenu()">Edit</button></div><div class="muted small">Since ${pk(D.progStart||today()).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · tap a day to change it</div><div class="prog7">${cols}</div></div>
  <div class="sec"><div class="h2">Weight</div><button class="link" onclick="openWeight()">Log weight</button></div>
  <button class="card tap" onclick="openWeight()">${weightChart(42)}</button>
  <div class="sec"><div class="h2">Expenditure</div></div>
  <button class="card tap" onclick="openExpend()"><div class="kpi">${ex.v?fmt(ex.v):'—'}<small>kcal / day</small></div><p class="muted small" style="margin-top:8px">${ex.data?'Calculated from your food log and weight trend.':'Estimated. Log food and weigh in for about 2 weeks to calculate it from your data.'}</p></button>`;
}
function weightChart(n){const tr=trend(),c=D.coach,ks=[...Array(n)].map((_,i)=>addD(today(),i-n+1)),wm={};D.weights.forEach(w=>wm[w.day]=w.v);
  const e=eta(),proj=e&&!e.done&&tr[today()]!=null?Math.min(28,Math.ceil(e.weeks*7)):0,all=[...ks,...[...Array(proj)].map((_,i)=>addD(today(),i+1))];
  const pv=k=>{const d=(pk(k)-pk(today()))/864e5;return tr[today()]+e.r/7*d};
  const vals=ks.flatMap(k=>[tr[k],wm[k]]).filter(v=>v!=null);if(!vals.length)return '<p class="muted" style="padding:30px 0;text-align:center">No weigh-ins yet. Tap to log your weight.</p>';
  if(c&&c.tw)vals.push(c.tw);if(proj)vals.push(pv(all[all.length-1]));
  const lo=Math.min(...vals)-.5,hi=Math.max(...vals)+.5,N=all.length-1,X=i=>10+i/N*300,Y=v=>150-(v-lo)/(hi-lo)*130;
  const line=ks.map((k,i)=>tr[k]!=null?`${X(i)},${Y(tr[k])}`:'').filter(Boolean).join(' ');
  const pl=proj?`<polyline points="${X(n-1)},${Y(tr[today()])} ${X(N)},${Y(pv(all[N]))}" fill="none" stroke="var(--acc2)" stroke-width="3" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/>`:'';
  const gl=c&&c.tw?`<line x1="0" x2="320" y1="${Y(c.tw)}" y2="${Y(c.tw)}" stroke="var(--carb)" stroke-width="1.5" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>`:'';
  return `<div class="row sp"><span class="kpi">${tr[today()]!=null?tr[today()].toFixed(1):'—'}<small>lb trend</small></span><span class="muted small">${c&&c.tw?`<span style="color:var(--carb)">— goal ${c.tw}</span>  `:''}${proj?'<span style="color:var(--acc2)">- - projected</span>':''}</span></div>
  <svg class="chart" viewBox="0 0 320 160" preserveAspectRatio="none">${gl}${ks.map((k,i)=>wm[k]!=null?`<circle cx="${X(i)}" cy="${Y(wm[k])}" r="3.5" fill="var(--faint)"/>`:'').join('')}<polyline points="${line}" fill="none" stroke="var(--acc)" stroke-width="3.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${pl}</svg>`}

/* ---- profile ---- */
function rMe(){
  const un=prof?prof.username:(me&&me.email||'').split('@')[0],th=(D.set&&D.set.theme)||'dark',x=xpInfo();
  const li=(ico,t,fn,extra)=>`<button class="lrow" onclick="${fn}"><span class="ico">${I(ico)}</span>${t}${extra||''}<span class="chev">${I('chev',20)}</span></button>`;
  const cd='<div class="cd"><i style="background:var(--pro)"></i><i style="background:var(--fat)"></i><i style="background:var(--carb)"></i><i style="background:var(--acc)"></i></div>';
  $('s-me').innerHTML=`<div class="top"><button class="ibtn" onclick="go('home')" aria-label="Back">${I('x',20)}</button><div class="h1" style="font-size:26px">Profile</div><span style="width:50px"></span></div>
  <button class="card tap acct" onclick="openAccount()"><span class="ava">${esc((un||'?')[0].toUpperCase())}</span><span class="grow"><div style="font:700 21px var(--disp)">${esc(un||'Your account')}</div><div class="muted small" style="overflow:hidden;text-overflow:ellipsis">${esc(me?me.email:'')}</div><span class="badge">Level ${x.lv} · ${fmt(x.xp)} XP</span> <span class="badge">♾️ Lifetime</span></span>${I('chev')}</button>
  <div class="sec"><div class="h2">Your plan</div></div>
  <div class="lgroup">${li('strat','Goal &amp; coaching',"openOnboarding()")}${li('sliders','Daily targets',"go('coach');S.cview='plan';render()")}${li('scale','Weight trend','openWeight()')}${li('bolt','Expenditure','openExpend()')}${li('book','Your foods','openLibrary()')}${li('bell','Reminders','openReminders()')}</div>
  <div class="sec"><div class="h2">Appearance</div></div>
  <div class="themes"><button class="th sy ${th==='system'?'on':''}" onclick="setTheme('system')">Aa${cd}<small>System</small></button><button class="th lt ${th==='light'?'on':''}" onclick="setTheme('light')">Aa${cd}<small>Light</small></button><button class="th dk ${th==='dark'?'on':''}" onclick="setTheme('dark')">Aa${cd}<small>Dark</small></button></div>
  <div class="sec"><div class="h2">Privacy &amp; data</div></div>
  <div class="lgroup">${li('users','What friends can see','openPrivacy()')}${li('file','Export my data','exportData()')}${li('upload','Import data',"$('f-import').click()")}</div>
  <input type="file" id="f-import" accept="application/json" class="hidden" onchange="importData(event)">
  <div class="sec"><div class="h2">Other</div></div>
  <div class="lgroup">${li('info','About ENDURA','openAbout()')}${li('out','Sign out','logout()')}</div>
  <p class="ver">ENDURA ${VERSION}</p>`;
}
function setTheme(t){D.set=D.set||{};D.set.theme=t;applyTheme();save()}
function exportData(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}));a.href=u;a.download='endura-data-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Exported your data')}
function importData(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(o.v!==2||!Array.isArray(o.entries))throw 0;
  confirmSheet('Replace all your ENDURA data with this file?','Replace',()=>{D=Object.assign(blank(),o);save();toast('Data imported')})}catch(_){toast('That file is not an ENDURA export')}};r.readAsText(f);ev.target.value=''}
