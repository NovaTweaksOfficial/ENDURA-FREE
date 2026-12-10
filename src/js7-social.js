/* ===== XP, coach AI, onboarding, friends ===== */
function xpInfo(){const days=new Set(D.entries.map(e=>e.day));let onT=0,wd=0;days.forEach(k=>{if(k!==today()&&dayT(k).cal<=tgt(k).cal*1.05)onT++});
  Object.values(D.water||{}).forEach(n=>{if(n>=8)wd++});
  const xp=days.size*10+D.weights.length*15+onT*20+wd*5+(D.scans||0)*2,lv=Math.floor(Math.sqrt(xp/50))+1;
  let st=0,t=today();if(!days.has(t))t=addD(t,-1);while(days.has(t)){st++;t=addD(t,-1)}return{xp,lv,st}}

/* ---- coach ---- */
function coachCtx(){const t=today(),T=dayT(t),G=tgt(t),tr=trend(),c=D.coach,e=eta(),x=xpInfo();
  const r1_=n=>Math.round(n*10)/10,lw=D.weights.length?D.weights[D.weights.length-1]:null,st=D.steps||{},ch=c?checkIn():null;
  return{name:S.owner?'Nova':(prof?prof.username:undefined),now:new Date().toLocaleString(undefined,{weekday:'long',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),
    goal:c?{type:GL[c.goal][1],pace_lb_per_week:c.pace,start_weight_lb:c.startW,goal_weight_lb:c.tw,started:c.start,sex:c.sex==='m'?'male':'female',estimated_tdee:c.tdee,last_plan_change:c.adj||null}:'not set yet',
    weekly_plan:D.prog.map((d,i)=>`${DN[i]} ${fmt(d.cal)} kcal ${Math.round(d.p)}P ${Math.round(d.f)}F ${Math.round(d.c)}C`).join('; '),
    targets_today:{kcal:Math.round(G.cal),protein_g:Math.round(G.p),fat_g:Math.round(G.f),carbs_g:Math.round(G.c)},
    eaten_today:{kcal:Math.round(T.cal),protein_g:r1_(T.p),fat_g:r1_(T.f),carbs_g:r1_(T.c)},
    left_today:{kcal:Math.round(G.cal-T.cal),protein_g:Math.round(G.p-T.p),fat_g:Math.round(G.f-T.f),carbs_g:Math.round(G.c-T.c)},
    foods_today:dayE(t).sort((a,b)=>a.t-b.t).map(e=>{const m=em(e);return `${Math.floor(e.t/60)}:${pad(e.t%60)} ${e.name} (${r1(e.qty)} ${e.unit}) ${Math.round(m.cal)} kcal, ${Math.round(m.p)}g P`}),
    last_14_days:[...Array(14)].map((_,i)=>{const k=addD(t,i-14),d=dayT(k);return d.cal>0?`${k}: ${Math.round(d.cal)}/${Math.round(tgt(k).cal)} kcal, ${Math.round(d.p)}g P${st[k]!=null?', '+st[k]+' steps':''}`:`${k}: not logged`}),
    frequent_foods:Object.entries(D.entries.slice(-150).reduce((a,e)=>(a[e.name]=(a[e.name]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]),
    weight:{latest_lb:lw?+lw.v:null,latest_day:lw?lw.day:null,trend_lb:tr[t]!=null?r1_(tr[t]):null,rate_lb_per_week:rate()!=null?r1_(rate()):null,projected_goal_date:e&&e.date?e.date.toDateString():null,
      weigh_ins_last_21_days:D.weights.filter(w=>w.day>=addD(t,-21)).map(w=>`${w.day} ${w.v}`)},
    weighed_in_today:!!(lw&&lw.day===t),days_since_weigh_in:lw?Math.round((pk(t)-pk(lw.day))/864e5):null,
    body_fat_pct:(()=>{const b=D.bf||{},k=Object.keys(b).sort().pop();return k?{[k]:b[k]}:null})(),
    steps_last_7_days:[...Array(7)].map((_,i)=>{const k=addD(t,i-6);return st[k]!=null?`${k}: ${st[k]}`:null}).filter(Boolean),
    recent_walks:(D.walks||[]).slice(-5).map(w=>`${w.day}: ${w.mi.toFixed(2)} mi, ${w.steps} steps, ${Math.round(w.dur/60)} min`),
    weekly_check_in:ch?ch.msg.replace(/<[^>]+>/g,''):null,
    expenditure_kcal:expend().v,expenditure_from_data:expend().data,water_glasses_today:(D.water||{})[t]||0,logging_streak_days:x.st,level:x.lv,
    memory:D.mem||[]}}
function coachErr(r){return r.error?r.error.context&&r.error.context.json?r.error.context.json().then(c=>{throw new Error(c.error)},()=>{throw new Error('ENDURA is busy right now. Try again in a few seconds.')}):Promise.reject(new Error('ENDURA is busy right now. Try again in a few seconds.')):Promise.resolve()}
function takeReply(d){const m={role:'model',text:d.reply||'Sorry, I could not answer that. Try again.'};if(d.plan)m.plan=d.plan;
  if(d.remember){D.mem=(D.mem||[]).filter(x=>x!==d.remember).concat(d.remember).slice(-15)}return m}
async function askCoach(q){q=(q||'').trim();if(!q||S.coachBusy)return;D.chat=(D.chat||[]).concat({role:'user',text:q}).slice(-40);S.coachBusy=1;S.cview='chat';saveLocal();render();
  try{const r=await sbc.functions.invoke('coach',{body:{messages:D.chat.slice(-14).map(m=>({role:m.role,text:m.text+(m.plan?`\n[Suggested plan: ${m.plan.calories} kcal, ${m.plan.protein_g}P ${m.plan.fat_g}F ${m.plan.carbs_g}C — ${m.applied?'user applied it':'not applied'}]`:'')})),ctx:coachCtx()}});
    await coachErr(r);D.chat.push(takeReply(r.data))}
  catch(e){D.chat.push({role:'model',text:(e&&e.message)||'ENDURA is busy right now. Try again in a few seconds.'})}
  S.coachBusy=0;save()}
// Apply a plan the coach suggested: every day's targets, plus goal, goal weight and pace if it changed them.
function applyPlan(i){const m=(D.chat||[])[i];if(!m||!m.plan)return;const p=m.plan,n={cal:p.calories,p:p.protein_g,f:p.fat_g,c:p.carbs_g};
  D.prog=D.prog.map(()=>({...n}));D.progName='ENDURA Plan';D.progStart=today();
  if(!D.coach&&(p.goal||p.goal_weight_lb))D.coach={goal:p.goal||'maintain',pace:p.pace_lb_per_week||0,startW:lastW()||p.goal_weight_lb,tw:p.goal_weight_lb||null,start:today(),sex:'m',tdee:expend().v,adj:today()};
  if(D.coach){if(p.goal)D.coach.goal=p.goal;if(p.goal_weight_lb)D.coach.tw=p.goal_weight_lb;if(p.pace_lb_per_week!=null)D.coach.pace=p.pace_lb_per_week;D.coach.adj=today()}
  m.applied=1;D.tip=null;save();toast(`New plan: ${fmt(n.cal)} kcal a day ✓`)}
function skipPlan(i){const m=(D.chat||[])[i];if(m){m.applied=-1;save()}}
// After the setup questions, ENDURA reviews the calculated plan and may suggest a better one.
async function reviewPlan(a){try{const ctx=coachCtx();ctx.setup={answers:{goal:a.goal,sex:a.sex==='m'?'male':'female',age:a.age,height:`${a.ft} ft ${a.in} in`,weight_lb:a.wt,activity_multiplier:a.act,pace_lb_per_week:a.pace||0,goal_weight_lb:a.tw||null},calculated_plan:D.prog[0]};
  const r=await sbc.functions.invoke('coach',{body:{mode:'review',ctx}});await coachErr(r);D.chat=(D.chat||[]).concat(takeReply(r.data)).slice(-40);save();
  toast(r.data.plan?'ENDURA has a suggestion for your plan. Open Coach.':'ENDURA reviewed your plan ✓')}catch(_){}}
async function loadTip(){if(S.tipBusy===today())return;S.tipBusy=today();
  try{const r=await sbc.functions.invoke('coach',{body:{mode:'tip',ctx:coachCtx()}});if(r.data&&r.data.reply){D.tip={day:today(),text:r.data.reply};saveLocal();const el=$('tiptext');if(el)el.textContent=D.tip.text}}
  catch(_){const el=$('tiptext');if(el)el.textContent='Tap to ask your coach anything about your plan.'}}

/* ---- onboarding (full screen goal setup) ---- */
let OB=null;
function openOnboarding(){closeSheet();OB={i:0,a:{}};cq={i:0,a:OB.a};$('onb').classList.add('on');document.body.style.overflow='hidden';rOnb()}
function closeOnb(skip){$('onb').classList.remove('on');document.body.style.overflow='';if(skip){D.onb=1;save()}}
function rOnb(){const qs=CQ.filter(x=>!x.only||x.only.includes(OB.a.goal)),q=qs[OB.i],n=qs.length,lw=lastW();
  const hint={goal:"We'll build your calories and macros around it.",sex:'Used to estimate how much energy your body burns.',age:'Metabolism changes with age.',ft:'Height helps estimate your daily burn.',in:'',wt:"Weigh yourself in the morning if you can. You'll update it as you go.",act:"Count workouts and how much you move at work or school.",pace:'Slower is easier to stick to and keeps more muscle.',tw:'You can change this any time.'}[q.k];
  $('onb').innerHTML=`<div class="row sp"><button class="ibtn" onclick="${OB.i?'OB.i--;rOnb()':'closeOnb(true)'}" aria-label="Back">${I(OB.i?'chev':'x',20).replace('<svg','<svg style="transform:'+(OB.i?'rotate(180deg)':'none')+'"')}</button><button class="link muted" onclick="closeOnb(true)">Skip</button></div>
  <div class="onbbar"><i style="width:${(OB.i)/n*100}%"></i></div>
  <div class="onbq">${q.q}</div><p class="onbh">${hint||''}</p>
  ${q.o?q.o.map((o,j)=>`<button class="opt" style="padding:20px;font-size:19px" onclick="onbSet(${j})">${o[0]}</button>`).join(''):`<input id="obn" class="onbbig" type="number" inputmode="decimal" step="any" placeholder="${q.n}" value="${q.k==='wt'&&lw?lw:OB.a[q.k]??''}"><p class="muted" style="text-align:center;margin-top:10px">${q.n}</p><button class="btn grad full" style="margin-top:auto;padding:18px" onclick="onbSet()">Continue</button>`}`;
  const i=$('obn');i&&setTimeout(()=>i.focus(),200)}
function onbSet(j){const qs=CQ.filter(x=>!x.only||x.only.includes(OB.a.goal)),q=qs[OB.i];let v;
  if(q.o)v=q.o[j][1];else{v=+$('obn').value;if(!(v>0)&&!(q.k==='in'&&v===0))return toast('Enter a number');if(q.k==='tw'&&OB.a.goal==='lose'&&v>=OB.a.wt)return toast('Your goal should be below your current weight');if(q.k==='tw'&&OB.a.goal==='gain'&&v<=OB.a.wt)return toast('Your goal should be above your current weight')}
  OB.a[q.k]=v;OB.i++;const nq=CQ.filter(x=>!x.only||x.only.includes(OB.a.goal));if(OB.i<nq.length)return rOnb();
  cq={i:0,a:OB.a};const ans={...OB.a};cqDone(true);D.onb=1;save();reviewPlan(ans);autoWeighReminder();
  const G=D.prog[0],e=eta();
  $('onb').innerHTML=`<div class="onbbar"><i style="width:100%"></i></div><div class="reveal"><p class="muted" style="font-size:18px">Your daily target</p><div class="kcal">${fmt(G.cal)}</div><p class="muted" style="font-size:18px">calories a day</p>
   <div class="mprev" style="margin:26px 0"><div><b style="color:var(--pro)">${G.p}g</b><span>protein</span></div><div><b style="color:var(--carb)">${G.c}g</b><span>carbs</span></div><div><b style="color:var(--fat)">${G.f}g</b><span>fat</span></div><div><b>8</b><span>glasses water</span></div></div>
   ${e&&e.date?`<div class="card" style="text-align:left"><div class="muted small">If you stick to it, you'll reach</div><div class="kpi" style="margin-top:6px">${D.coach.tw} lb<small>by ${e.date.toLocaleDateString(undefined,{month:'long',day:'numeric'})}</small></div><p class="muted small" style="margin-top:8px">Weigh in most mornings and the coach adjusts your plan every week based on your real trend.</p></div>`:`<div class="card" style="text-align:left"><p>Log your food and weigh in most mornings. Your coach checks your trend every week and adjusts this for you.</p></div>`}</div>
   <button class="btn grad full" style="margin-top:auto;padding:18px" onclick="closeOnb();S.tab='home';S.ringDrawn=0;render()">Start tracking</button>`}

/* ---- friends ---- */
const FR={list:[],feed:[],lb:[],loaded:0,busy:0};
const hue=s=>{let h=0;for(const c of s||'')h=(h*31+c.charCodeAt(0))%360;return h};
const favatar=n=>`<span class="fav" style="background:linear-gradient(135deg,hsl(${hue(n)} 70% 60%),hsl(${(hue(n)+50)%360} 75% 55%))">${esc((n||'?')[0].toUpperCase())}</span>`;
async function loadFriends(){if(!me||FR.busy)return;FR.busy=1;try{const[a,b,c]=await Promise.all([sbc.rpc('my_friends'),sbc.rpc('friend_feed'),sbc.rpc('leaderboard')]);FR.list=a.data||[];FR.feed=b.data||[];FR.lb=c.data||[];FR.loaded=Date.now()}catch(_){}FR.busy=0;if(S.tab==='friends')rFriends()}
function rFriends(){const v=S.fview||'board';if(!FR.loaded||Date.now()-FR.loaded>60000)loadFriends();
  const req=FR.list.filter(x=>x.status==='pending'),inc=req.filter(x=>x.incoming).length;
  let body='';
  if(v==='board'){const L=FR.lb;body=`<div class="card">${!FR.loaded?'<p class="empty"><span class="spin"></span></p>':L.length<2?`<div style="text-align:center;padding:14px 4px"><div style="font-size:44px">🏆</div><div class="h2" style="margin:8px 0">Compete with friends</div><p class="muted">Earn XP by logging food, weighing in, hitting your target and drinking water. Add friends to see who's most consistent.</p><button class="btn grad full" style="margin-top:16px" onclick="S.fview='friends';render()">Add a friend</button></div>`:L.map((x,i)=>`<div class="lbrow ${x.is_me?'me':''}"><span class="rk g${i+1}">${i+1}</span>${favatar(x.username)}<span class="grow"><div style="font-weight:600">${esc(x.username)}${x.is_me?' <span class="muted">(you)</span>':''}</div><div class="muted small">Level ${Math.floor(Math.sqrt(x.xp/50))+1}${x.streak?` · 🔥 ${x.streak} days`:''}</div></span><span class="xp">${fmt(x.xp)}<span class="muted small" style="font:500 13px Figtree,system-ui,sans-serif"> XP</span></span></div>`).join('')}</div>
    <div class="card" style="margin-top:14px"><div class="h2" style="font-size:18px;margin-bottom:6px">How to earn XP</div><p class="muted small" style="line-height:1.6">+10 each day you log food · +15 each weigh-in · +20 each day on target · +5 each day you drink 8 glasses · +2 each AI scan</p></div>`}
  else{body=`<form class="row" style="gap:10px" onsubmit="event.preventDefault();addFriend()"><input id="fun" placeholder="Friend's username" autocapitalize="none" autocomplete="off"><button class="btn grad" style="padding:15px 20px">Add</button></form><p class="small" id="fmsg" style="margin:8px 4px 0;min-height:18px"></p>
    ${req.length?`<div class="sec" style="margin-top:14px"><div class="h2">Requests</div></div><div class="card">${req.map(x=>`<div class="lbrow">${favatar(x.username)}<span class="grow"><div style="font-weight:600">${esc(x.username)}</div><div class="muted small">${x.incoming?'wants to be friends':'request sent'}</div></span>${x.incoming?`<button class="btn grad" style="padding:10px 16px" onclick="frReply('${x.fid}',true)">Accept</button><button class="pen" onclick="frReply('${x.fid}',false)" aria-label="Decline">${I('x',18)}</button>`:`<button class="btn ghost" style="padding:10px 16px" onclick="frReply('${x.fid}',false)">Cancel</button>`}</div>`).join('')}</div>`:''}
    <div class="sec"><div class="h2">Your friends</div><button class="link" onclick="openPrivacy()">Privacy</button></div>
    ${FR.feed.length?FR.feed.map(f=>{const lb=FR.lb.find(l=>l.uid===f.friend_id)||{},fid=(FR.list.find(x=>x.other_id===f.friend_id)||{}).fid,w=f.week||[];
      return `<div class="card fcard"><div class="row">${favatar(f.username)}<span class="grow"><div style="font:700 18px var(--disp)">${esc(f.username)}</div><div class="muted small">Level ${Math.floor(Math.sqrt((lb.xp||0)/50))+1}${lb.streak?` · 🔥 ${lb.streak}-day streak`:''}</div></span><button class="pen" onclick="confirmSheet('Remove ${esc(f.username)} from your friends?','Remove',()=>frReply('${fid}',false))" aria-label="Remove friend">${I('kebab',18)}</button></div>
       <div class="fstats"><div><b>${f.share_calories?(f.calories!=null?fmt(f.calories):'—'):'🔒'}</b><span>kcal today</span></div><div><b>${f.share_weight?(f.weight!=null?(+f.weight).toFixed(1):'—'):'🔒'}</b><span>lb</span></div><div><b>${fmt(lb.xp||0)}</b><span>XP</span></div></div>
       ${f.share_week&&w.length?`<div class="wkdots">${w.map(d=>`<i class="${!d.cal?'':d.ok?'ok':'over'}" title="${d.day}: ${d.cal} kcal"></i>`).join('')}</div><p class="muted tiny" style="margin-top:6px">Last 7 days · green = on target</p>`:''}</div>`}).join(''):`<div class="card"><p class="muted">No friends yet. Add someone by their ENDURA username above. Yours is <b style="color:var(--text)">${esc(prof?prof.username:'')}</b>.</p></div>`}`}
  $('s-friends').innerHTML=`<div class="top" style="margin-bottom:12px"><div class="h1">Friends</div><button class="ibtn" onclick="FR.loaded=0;loadFriends()" aria-label="Refresh">${I('trend',20)}</button></div>
   <div class="segbar"><button class="${v==='board'?'on':''}" onclick="S.fview='board';render()">Leaderboard</button><button class="${v==='friends'?'on':''}" onclick="S.fview='friends';render()">Friends${inc?` (${inc})`:''}</button></div>${body}`}
async function addFriend(){const u=$('fun').value.trim().toLowerCase(),m=$('fmsg');if(!u)return;m.textContent='Sending…';const r=await sbc.rpc('send_friend_request',{uname:u});m.textContent=r.error?r.error.message:r.data;if(!r.error){$('fun').value='';FR.loaded=0;loadFriends()}}
async function frReply(fid,ok){if(ok)await sbc.from('friendships').update({status:'accepted'}).eq('id',fid);else await sbc.from('friendships').delete().eq('id',fid);closeSheet();FR.loaded=0;loadFriends();toast(ok?'Friend added ✓':'Done')}
function openPrivacy(){const p=prof||{},tg=(id,on,label,sub)=>`<div class="lrow"><span class="grow"><div>${label}</div><div class="muted small">${sub}</div></span><button id="${id}" class="toggle ${on?'on':''}" onclick="this.classList.toggle('on');savePrivacy()"></button></div>`;
  openSheet(shead('What friends can see')+`<div class="lgroup" style="background:var(--bg2)">${tg('pv-x',p.share_xp!==false,'Leaderboard','Your XP, level and streak')}${tg('pv-c',p.share_calories,'Calories today','How much you have eaten today')}${tg('pv-w',p.share_week,'Your week','Which days you hit your target')}${tg('pv-wt',p.share_weight,'Weight','Your latest weigh-in')}</div><p class="muted small" style="margin-top:12px">Only accepted friends can see these. Everything is off until you turn it on, except the leaderboard.</p><p class="small" id="pvmsg" style="margin-top:8px"></p>`)}
async function savePrivacy(){const v={share_xp:$('pv-x').classList.contains('on'),share_calories:$('pv-c').classList.contains('on'),share_week:$('pv-w').classList.contains('on'),share_weight:$('pv-wt').classList.contains('on')};
  const r=await sbc.from('profiles').update(v).eq('id',me.id);if(!r.error){prof=Object.assign(prof||{},v);pushStats()}$('pvmsg').textContent=r.error?'Could not save: '+r.error.message:'Saved ✓'}
