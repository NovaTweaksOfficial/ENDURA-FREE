/* ===== screens ===== */
const MC=[['cal','Calories','var(--cal)','kcal'],['p','Protein','var(--pro)','g'],['f','Fat','var(--fat)','g'],['c','Carbs','var(--carb)','g']];
function go(t){S.tab=t;window.scrollTo(0,0);render()}
function render(){
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='s-'+S.tab));
  $('tabs').innerHTML=[['dash','Dashboard','dash'],['log','Food Log','food'],null,['strat','Strategy','strat'],['more','More','more']].map(t=>t?`<button class="tab ${S.tab===t[0]?'on':''}" onclick="go('${t[0]}')">${I(t[2])}${t[1]}</button>`:`<button class="fab" onclick="openShortcuts()" aria-label="Add">${I('plus')}</button>`).join('');
  $('sbar').classList.toggle('hidden',S.tab==='more');
  ({dash:rDash,log:rLog,strat:rStrat,more:rMore})[S.tab]();
}

/* ---- trends & estimates ---- */
function trend(){ // exponentially smoothed weight per day
  const ws=[...D.weights].sort((a,b)=>a.day.localeCompare(b.day));if(!ws.length)return{};
  const m={};ws.forEach(w=>m[w.day]=w.v);const out={};let t=null,k=ws[0].day,end=today();if(ws[ws.length-1].day>end)end=ws[ws.length-1].day;
  while(k<=end){if(m[k]!=null)t=t==null?m[k]:t+.18*(m[k]-t);out[k]=t;k=addD(k,1)}return out}
function expend(end){end=end||addD(today(),-1);const tr=trend(),start=addD(end,-27);let n=0,sum=0;
  for(let k=start;k<=end;k=addD(k,1)){const c=dayT(k).cal;if(c>300){n++;sum+=c}}
  const a=tr[addD(start,0)]??null,b=tr[end]??null;let first=null;for(let k=start;k<=end;k=addD(k,1))if(tr[k]!=null){first=k;break}
  if(n>=10&&first&&b!=null){const days=(pk(end)-pk(first))/864e5;if(days>=10){const v=sum/n-(b-tr[first])*3500/days;if(v>1100&&v<6000)return{v:Math.round(v),data:true}}}
  if(D.coach&&D.coach.tdee)return{v:D.coach.tdee,data:false};
  const lw=D.weights.length?D.weights[D.weights.length-1].v:0;return{v:lw?Math.round(lw*15):null,data:false}}
function spark(vals,color,mark){const pts=vals.map((v,i)=>[i,v]).filter(p=>p[1]!=null);if(!pts.length)return `<svg class="spark" viewBox="0 0 300 56"><line x1="0" y1="28" x2="300" y2="28" stroke="var(--chip2)" stroke-width="3" stroke-dasharray="4 8"/></svg>`;
  const ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),rg=hi-lo||1,n=Math.max(vals.length-1,1);
  const xy=pts.map(([i,v])=>[8+i/n*284,hi===lo?28:46-(v-lo)/rg*36]);
  const line=`<polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const dots=xy.map(([x,y])=>mark==='sq'?`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="var(--card)" stroke="${color}" stroke-width="3"/>`:`<circle cx="${x}" cy="${y}" r="5.5" fill="var(--card)" stroke="${color}" stroke-width="3"/>`).join('');
  const band=mark==='sq'?`<rect x="0" y="${xy[0][1]-12}" width="300" height="24" fill="${color}" opacity=".35"/>`:'';
  return `<svg class="spark" viewBox="0 0 300 56">${band}${line}${dots}</svg>`}
function track(v,t,color,pre){const W=v=>Math.max(0,Math.min(v/t,1.25))/1.25*100;
  return `<div class="track">${pre?`<i class="dim" style="width:${W(pre)}%;background:${color}"></i>`:''}<i style="left:${pre?W(pre):0}%;width:${Math.max(0,W((pre||0)+v)-W(pre||0))}%;min-width:${v>0?4:0}px;background:${color}"></i><b style="left:${100/1.25}%"></b></div>`}

/* ---- dashboard ---- */
function rDash(){
  const wk=monday(S.dashDay),days=[...Array(7)].map((_,i)=>addD(wk,i)),sel=S.dashDay,tot=dayT(sel),tg=tgt(sel),rem=S.dashMode==='r';
  const col=k=>{const T=dayT(k),G=tgt(k),fut=k>today();return `<button class="wcol ${k===sel?'on':''}" onclick="S.dashDay='${k}';render()">`+MC.map(([m,,c])=>{
      const v=rem?Math.max(G[m]-T[m],0):T[m],h=fut&&!rem?0:Math.min(v/G[m],1.18)/1.18*100;
      return `<div class="wcell"><div class="tr"><b style="top:${100-100/1.18}%"></b><i style="height:${h}%;background:${c}"></i></div></div>`}).join('')+`<div class="wday ${k===sel?'on':''}">${DL[wi(k)]}</div></button>`};
  const sumv=m=>rem?Math.max(tg[m]-tot[m],0):tot[m];
  const tr=trend(),last7=[...Array(7)].map((_,i)=>addD(today(),i-6)),lw=D.weights.length?D.weights[D.weights.length-1].v:null;
  const ex=last7.map(k=>expend(k).v),exNow=expend();
  const grid30=(has)=>{let h='';for(let i=29;i>=0;i--){const k=addD(today(),-i);h+=`<i style="${has(k)?`background:var(--${has===hasW?'carb':'cal'})`:''}"></i>`}return h};
  const hasW=k=>D.weights.some(w=>w.day===k),hasF=k=>D.entries.some(e=>e.day===k);
  const thisWk=has=>[...Array(7)].map((_,i)=>addD(monday(today()),i)).filter(has).length;
  const lastWs=[...D.weights].slice(-7).map(w=>w.v);
  const lg=[...Array(7)].map((_,i)=>addD(today(),i-7)).map(k=>dayT(k).cal).filter(c=>c>0),avg=lg.length?lg.reduce((a,b)=>a+b)/lg.length:0;
  const T=dayT(today()),G=tgt(today());
  $('s-dash').innerHTML=`<div class="top"><div class="h1">Dashboard</div><button class="ibtn" onclick="go('strat')">${I('sliders')}</button></div>
  <div class="wk"><div class="h2" style="font-weight:700;margin-bottom:18px">Weekly Nutrition</div>
   <div class="wkwrap"><div class="wcols">${days.map(col).join('')}</div>
    <div class="wsum">${MC.map(([m],i)=>`<div class="wsv"><b>${fmt(sumv(m))}${m==='cal'?I('fire'):' '+m.toUpperCase()}</b><span>${rem?'left of ':'of '}${fmt(tg[m])}</span></div>`).join('')}</div></div>
   <div style="text-align:center;margin-top:22px"><div class="seg"><button class="${rem?'':'on'}" onclick="S.dashMode='c';render()">Consumed</button><button class="${rem?'on':''}" onclick="S.dashMode='r';render()">Remaining</button></div></div></div>
  <div class="sec"><div class="h2">Insights &amp; Analytics</div></div>
  <div class="grid2">
   <button class="card mcard tap" onclick="openExpend()"><div class="t">Expenditure</div><div class="s">Last 7 Days</div>${spark(ex,'#c4614a','sq')}<div class="v"><span>${exNow.v?fmt(exNow.v):'—'}<small>kcal</small></span>${I('chev')}</div></button>
   <button class="card mcard tap" onclick="openWeight()"><div class="t">Weight Trend</div><div class="s">Last 7 Days</div>${spark(last7.map(k=>tr[k]??null),'var(--acc)')}<div class="v"><span>${tr[today()]!=null?tr[today()].toFixed(1):'—'}<small>lb</small></span>${I('chev')}</div></button>
  </div>
  <div class="sec"><div class="h2">Habits</div></div>
  <div class="grid2">
   <button class="card mcard tap" onclick="openWeight()"><div class="t">Weigh-In</div><div class="s">Last 30 Days</div><div class="dots">${grid30(hasW)}</div><div class="v"><span>${thisWk(hasW)}/7<small>this week</small></span>${I('chev')}</div></button>
   <button class="card mcard tap" onclick="go('log')"><div class="t">Food Logging</div><div class="s">Last 30 Days</div><div class="dots">${grid30(hasF)}</div><div class="v"><span>${thisWk(hasF)}/7<small>this week</small></span>${I('chev')}</div></button>
  </div>
  <div class="sec"><div class="h2">Body Metrics</div><button class="link" onclick="openWeight()">See All</button></div>
  <div class="grid2">
   <button class="card mcard tap" onclick="openWeight()"><div class="t">Scale Weight</div><div class="s">Last 7 Entries</div>${spark(lastWs,'var(--carb)')}<div class="v"><span>${lw!=null?(+lw).toFixed(1):'—'}<small>lb</small></span>${I('chev')}</div></button>
   <button class="card mcard tap" onclick="go('log')"><div class="t">Average Intake</div><div class="s">Last 7 Days</div>${spark(last7.map(k=>dayT(k).cal||null),'var(--cal)')}<div class="v"><span>${avg?fmt(avg):'—'}<small>kcal</small></span>${I('chev')}</div></button>
  </div>
  <div class="sec"><div class="h2">Nutrition</div><button class="link" onclick="go('log')">See All</button></div>
  <div class="grid2">${MC.map(([m,n,c,u])=>`<button class="card mcard tap" onclick="go('log')"><div class="t">${n}</div><div class="s">Today</div>${track(T[m],G[m],c)}<div class="v"><span>${m==='cal'?fmt(T[m]):r1(T[m])}<small>${u}</small></span>${I('chev')}</div></button>`).join('')}</div>`;
}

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
    <label class="ibtn" style="position:relative">${I('cal')}<input type="date" value="${k}" onchange="if(this.value){S.day=this.value;render()}" style="position:absolute;inset:0;opacity:0;padding:0"></label>
    <button class="ibtn" onclick="go('strat')">${I('sliders')}</button><button class="ibtn" onclick="openLogMenu()">${I('kebab')}</button></div></div>
   <div class="strip" id="strip">${strip}</div><div class="mrow">${mrow}</div></div>
   <div class="tl">${tl}</div>${es.length?'':`<p class="empty">Nothing logged ${isT?'yet today':'this day'}.<br>Tap <b>+</b> next to an hour, or search below.</p>`}`;
  const st=$('strip');let x0=null;st.ontouchstart=e=>x0=e.touches[0].clientX;st.ontouchend=e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50){S.day=addD(S.day,dx<0?7:-7);render()}x0=null};
  if(S.jump!=null){const h=S.jump;S.jump=null;S.scrolled=1;setTimeout(()=>{const n=[...document.querySelectorAll('.hpill')].find(p=>p.textContent.trim().startsWith(hrLabel(h)));n&&window.scrollTo({top:n.getBoundingClientRect().top+scrollY-260,behavior:'smooth'})},80)}
  else if(isT&&!S.scrolled){S.scrolled=1;setTimeout(()=>{const n=document.querySelector('.hpill.now');if(n&&nh>9)window.scrollTo({top:n.getBoundingClientRect().top+scrollY-320})},60)}
}
addEventListener('scroll',()=>{const b=$('daybar');if(b&&S.tab==='log')b.classList.toggle('small',scrollY>140)},{passive:true});

/* ---- strategy ---- */
const GL={lose:['LOSE','Lose weight'],gain:['GAIN','Gain weight'],build:['BUILD','Build muscle'],maintain:['HOLD','Stay the same']};
function rStrat(){
  const c=D.coach,pg=D.prog,mx=Math.max(...pg.map(d=>d.p*4+d.f*9+d.c*4),1);
  const circ=c?`<button class="goalc" onclick="openGoal()"><b>${GL[c.goal][0]}</b><span>${c.goal==='lose'||c.goal==='gain'?(c.goal==='lose'?'−':'+')+c.pace+' lb / week':GL[c.goal][1]}</span>${c.tw?`<span style="font-size:15px;opacity:.75">Target ${c.tw} lb</span>`:''}</button>`:`<button class="goalc" onclick="openCoach()"><b>GOAL</b><span>Set up now</span></button>`;
  const cols=pg.map((d,i)=>{const H=v=>Math.max(30,v/mx*230);return `<button class="pcol" onclick="editDay(${i})"><span class="cp">${fmt(d.cal)}</span><span class="blk" style="height:${H(d.p*4)}px;background:var(--pro)">${Math.round(d.p)} P</span><span class="blk" style="height:${H(d.f*9)}px;background:var(--fat)">${Math.round(d.f)} F</span><span class="blk" style="height:${H(d.c*4)}px;background:var(--carb)">${Math.round(d.c)} C</span><span class="dn">${DL[i]}</span></button>`}).join('');
  const st=c?checkIn():null,ex=expend();
  $('s-strat').innerHTML=`<div class="heroband"><div class="top"><div class="h1">Strategy</div><button class="ibtn" onclick="openStratMenu()">${I('kebab')}</button></div>${circ}</div>
  <div class="sec" style="margin-top:28px"><div class="h2">In Progress</div></div>
  <div class="card"><div style="font-size:24px;font-weight:500">${esc(D.progName||'Manual Program')}</div><div class="muted" style="font-size:18px">${pk(D.progStart||today()).toLocaleDateString(undefined,{month:'short',day:'numeric'})} – Now</div><div class="prog7">${cols}</div><p class="muted small" style="margin-top:14px">Tap a day to change its targets.</p></div>
  ${st?`<div class="sec"><div class="h2">Weekly Check-In</div></div><div class="card"><p style="font-size:17px;line-height:1.45">${st.msg}</p>${st.adj?`<button class="btn acc full" style="margin-top:16px" onclick="applyAdj(${st.adj})">${st.adj>0?'Add':'Cut'} ${Math.abs(st.adj)} kcal a day</button>`:''}</div>`:''}
  <div class="sec"><div class="h2">Expenditure</div></div>
  <button class="card tap" style="width:100%;text-align:left" onclick="openExpend()"><div class="row sp"><div><div style="font-size:34px;font-weight:500">${ex.v?fmt(ex.v):'—'} <small class="muted" style="font-size:18px">kcal / day</small></div><div class="muted">${ex.data?'Calculated from your food log and weight trend':'Estimated. Log food and weigh in for 2 weeks to calculate it from your data.'}</div></div>${I('chev')}</div></button>
  <div class="sec"><div class="h2">Weight Trend</div><button class="link" onclick="openWeight()">Log weight</button></div>
  <button class="card tap" style="width:100%;text-align:left" onclick="openWeight()">${weightChart(30)}</button>`;
}
function weightChart(n){const tr=trend(),ks=[...Array(n)].map((_,i)=>addD(today(),i-n+1)),wm={};D.weights.forEach(w=>wm[w.day]=w.v);
  const vals=ks.flatMap(k=>[tr[k],wm[k]]).filter(v=>v!=null);if(!vals.length)return '<p class="muted" style="padding:30px 0;text-align:center">No weigh-ins yet. Tap to log your weight.</p>';
  const lo=Math.min(...vals)-.5,hi=Math.max(...vals)+.5,X=i=>10+i/(n-1)*300,Y=v=>150-(v-lo)/(hi-lo)*130;
  const line=ks.map((k,i)=>tr[k]!=null?`${X(i)},${Y(tr[k])}`:'').filter(Boolean).join(' ');
  return `<div class="row sp"><span style="font-size:30px;font-weight:500">${tr[today()]!=null?tr[today()].toFixed(1):'—'} <small class="muted" style="font-size:16px">lb trend</small></span><span class="muted">${hi.toFixed(0)} / ${lo.toFixed(0)}</span></div>
  <svg class="chart" viewBox="0 0 320 160" preserveAspectRatio="none">${ks.map((k,i)=>wm[k]!=null?`<circle cx="${X(i)}" cy="${Y(wm[k])}" r="3.5" fill="var(--faint)"/>`:'').join('')}<polyline points="${line}" fill="none" stroke="var(--acc)" stroke-width="3.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}

/* ---- more ---- */
function rMore(){
  const un=prof?prof.username:(me&&me.email||'').split('@')[0],th=(D.set&&D.set.theme)||'dark';
  const li=(ico,t,fn,extra)=>`<button class="lrow" onclick="${fn}"><span class="ico">${I(ico)}</span>${t}${extra||''}<span class="chev">${I('chev',20)}</span></button>`;
  const cd='<div class="cd"><i style="background:var(--pro)"></i><i style="background:var(--fat)"></i><i style="background:var(--carb)"></i><i style="background:var(--acc)"></i></div>';
  $('s-more').innerHTML=`<div class="top"><div class="h1">More</div></div>
  <button class="card tap acct" style="width:100%;text-align:left" onclick="openAccount()"><span class="ava">${esc((un||'?')[0].toUpperCase())}</span><span class="grow"><div style="font-size:21px;font-weight:600">${esc(un||'Your account')}</div><div class="muted small" style="overflow:hidden;text-overflow:ellipsis">${esc(me?me.email:'')}</div><span class="badge">♾️ Lifetime</span></span>${I('chev')}</button>
  <div class="sec"><div class="h2">Features</div></div>
  <div class="lgroup">${li('dash','Dashboard',"go('dash')")}${li('food','Food Log',"go('log')")}${li('book','Your Foods','openLibrary()')}${li('scale','Weight Trend','openWeight()')}${li('bolt','Expenditure','openExpend()')}${li('strat','Strategy',"go('strat')")}${li('bell','Reminders','openReminders()')}</div>
  <div class="sec"><div class="h2">Theme</div></div>
  <div class="themes"><button class="th sy ${th==='system'?'on':''}" onclick="setTheme('system')">Aa${cd}<small>System</small></button><button class="th lt ${th==='light'?'on':''}" onclick="setTheme('light')">Aa${cd}<small>Light</small></button><button class="th dk ${th==='dark'?'on':''}" onclick="setTheme('dark')">Aa${cd}<small>Dark</small></button></div>
  <div class="sec"><div class="h2">Data Management</div></div>
  <div class="lgroup">${li('file','Data Export','exportData()')}${li('upload','Import Data',"$('f-import').click()")}</div>
  <input type="file" id="f-import" accept="application/json" class="hidden" onchange="importData(event)">
  <div class="sec"><div class="h2">Community</div></div>
  <div class="lgroup">${li('users','Friends &amp; Leaderboard',"toast('Friends are coming in Phase 2 of the new ENDURA')",'<span class="badge" style="margin:0 0 0 10px">Soon</span>')}</div>
  <div class="sec"><div class="h2">Other</div></div>
  <div class="lgroup">${li('info','About','openAbout()')}${li('out','Sign Out','logout()')}</div>
  <p class="ver">ENDURA · Version ${VERSION}</p>`;
}
function setTheme(t){D.set=D.set||{};D.set.theme=t;applyTheme();save()}
function exportData(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}));a.href=u;a.download='endura-data-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Exported your data')}
function importData(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(o.v!==2||!Array.isArray(o.entries))throw 0;
  confirmSheet('Replace all your ENDURA data with this file?','Replace',()=>{D=Object.assign(blank(),o);save();toast('Data imported')})}catch(_){toast('That file is not an ENDURA export')}};r.readAsText(f);ev.target.value=''}
