/* ===== walk tracker: GPS route + distance, motion-sensor step counter, live map ===== */
const WK={on:0,paused:0,acc:0,since:0,pts:[],m:0,steps:0,motion:0,lastStep:0,avg:9.8,above:0,watch:null,wake:null,tick:0,map:null,line:null,dot:null,fix:null,err:''};
const MI=1609.344;
const hav=(a,b)=>{const R=6371e3,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]),h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const wkSecs=()=>Math.round((WK.acc+(WK.on&&!WK.paused?Date.now()-WK.since:0))/1000);
const clock=s=>`${Math.floor(s/3600)?Math.floor(s/3600)+':':''}${pad(Math.floor(s/60)%60)}:${pad(s%60)}`;
const bodyLb=()=>lastW()||160;
const wkSteps=()=>WK.motion?WK.steps:Math.round(WK.m/0.76); // no motion sensor: estimate from distance (~0.76 m per step)

// Leaflet (map library) and map tiles load only when the walk screen opens.
let LL=null;
function loadLeaflet(){if(LL)return LL;LL=new Promise((ok,no)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);
  const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';s.onload=()=>ok(window.L);s.onerror=()=>{LL=null;no()};document.head.appendChild(s)});return LL}
async function wkMap(el,pts,live){try{const L=await loadLeaflet();if(!$(el))return null;
  const light=document.documentElement.classList.contains('light'),m=L.map(el,{zoomControl:false,attributionControl:true}).setView(pts.length?pts[pts.length-1]:[39.8,-98.6],pts.length?17:4);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:light?'':'tiles-dark',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
  const line=L.polyline(pts,{color:'#6D9EFF',weight:6,opacity:.95,lineJoin:'round'}).addTo(m);
  if(!live&&pts.length>1){m.fitBounds(line.getBounds(),{padding:[30,30]});L.circleMarker(pts[0],{radius:7,color:'#121212',weight:3,fillColor:'#5CC98A',fillOpacity:1}).addTo(m);L.circleMarker(pts[pts.length-1],{radius:7,color:'#121212',weight:3,fillColor:'#FF8A65',fillOpacity:1}).addTo(m)}
  const dot=live?L.circleMarker(pts.length?pts[pts.length-1]:[0,0],{radius:9,color:'#fff',weight:3,fillColor:'#6D9EFF',fillOpacity:1}):null;if(dot&&pts.length)dot.addTo(m);
  setTimeout(()=>m.invalidateSize(),60);return{m,line,dot,L}}catch(_){const e=$(el);if(e)e.innerHTML='<p class="muted" style="padding:40px 20px;text-align:center">The map could not load. Your walk is still being tracked.</p>';return null}}

function openWalk(){closeSheet();$('walk').classList.add('on');document.body.style.overflow='hidden';rWalk()}
function closeWalk(){if(WK.on&&!confirm('End this walk without saving?'))return;wkStop();$('walk').classList.remove('on');document.body.style.overflow='';if(WK.map){WK.map.remove();WK.map=null}render()}
function rWalk(){const st=D.steps||{},tdy=st[today()]||0,walks=(D.walks||[]).slice(-6).reverse();
  if(!WK.on){$('walk').innerHTML=`<div class="row sp"><button class="ibtn" onclick="closeWalk()" aria-label="Close">${I('x',20)}</button><button class="link" onclick="closeWalk();openSteps()">Log steps by hand</button></div>
    <div class="h1" style="margin:18px 0 4px">Steps</div><p class="muted">Today: <b style="color:var(--text)">${fmt(tdy)}</b> steps</p>
    <div class="wkmap" id="wkmap0"></div>
    <div class="note small" style="margin-top:14px">When you press Start, ENDURA asks to use your <b>location</b> (to draw your route and measure miles) and <b>motion</b> (to count steps). Keep ENDURA open while you walk; the screen stays on.</div>
    ${WK.err?`<p class="small" style="color:var(--bad);margin-top:12px">${WK.err}</p>`:''}
    <button class="btn full startb" onclick="startWalk()">Start</button>
    ${walks.length?`<div class="sec" style="margin-top:26px"><div class="h2" style="font-size:20px">Recent walks</div></div>${walks.map(w=>`<button class="lrow" onclick="openWalkSum('${w.id}')"><span class="ico">👟</span><span class="grow"><div>${w.mi.toFixed(2)} mi · ${fmt(w.steps)} steps</div><div class="muted small">${pk(w.day).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} · ${clock(w.dur)}</div></span>${I('chev')}</button>`).join('')}`:''}`;
    wkMap('wkmap0',[],true).then(async o=>{let ok=false;try{ok=(await navigator.permissions.query({name:'geolocation'})).state==='granted'}catch(_){} // only centre the map if location was already allowed; the ask happens on Start
    if(o&&ok)navigator.geolocation.getCurrentPosition(p=>{o.m.setView([p.coords.latitude,p.coords.longitude],16);o.dot.setLatLng([p.coords.latitude,p.coords.longitude]).addTo(o.m)},()=>{},{enableHighAccuracy:true,timeout:10000,maximumAge:60000})});return}
  $('walk').innerHTML=`<div class="wklive"><div class="wkmap big" id="wkmap"></div>
    <div class="wkpanel"><div class="wkstat main"><b id="wk-steps">0</b><span>steps</span></div>
     <div class="wkgrid"><div class="wkstat"><b id="wk-mi">0.00</b><span>miles</span></div><div class="wkstat"><b id="wk-time">00:00</b><span>time</span></div><div class="wkstat"><b id="wk-pace">—</b><span>min / mi</span></div><div class="wkstat"><b id="wk-kcal">0</b><span>kcal</span></div></div>
     <p class="muted small" id="wk-gps" style="text-align:center;margin:10px 0 0">Finding GPS…</p>
     <div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" onclick="wkPause()">${WK.paused?'Resume':'Pause'}</button><button class="btn" style="flex:1" onclick="finishWalk()">Finish</button></div></div></div>`;
  wkMap('wkmap',WK.pts.map(p=>[p[0],p[1]]),true).then(o=>{if(o){WK.map=o.m;WK.line=o.line;WK.dot=o.dot}});wkUI()}

async function startWalk(){WK.err='';
  // iPhone asks for motion permission; it has to be requested right inside the tap.
  let motionAsk=Promise.resolve('granted');if(window.DeviceMotionEvent&&typeof DeviceMotionEvent.requestPermission==='function')motionAsk=DeviceMotionEvent.requestPermission().catch(()=>'denied');
  if(!navigator.geolocation){WK.err="This browser can't share your location, so ENDURA can't track the route. You can still log steps by hand.";return rWalk()}
  Object.assign(WK,{on:1,paused:0,acc:0,since:Date.now(),pts:[],m:0,steps:0,motion:0,lastStep:0,avg:9.8,above:0,fix:null});
  WK.watch=navigator.geolocation.watchPosition(onPos,onPosErr,{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  if((await motionAsk)==='granted')window.addEventListener('devicemotion',onMotion);
  try{WK.wake=await navigator.wakeLock.request('screen')}catch(_){}
  clearInterval(WK.tick);WK.tick=setInterval(wkUI,1000);rWalk()}
function onPosErr(e){if(e.code===1){wkStop();WK.err='Location is blocked. Allow location for this site in your browser or phone settings (on iPhone: Settings → Privacy → Location Services → Safari Websites → While Using), then press Start again.';rWalk()}
  else{const g=$('wk-gps');if(g)g.textContent='Weak GPS signal. Move somewhere with open sky.'}}
function onPos(p){if(!WK.on)return;const c=p.coords,pt=[c.latitude,c.longitude,Date.now()];WK.fix=c.accuracy;
  const g=$('wk-gps');if(g)g.textContent=c.accuracy<=25?'GPS locked ✓':`GPS accuracy ±${Math.round(c.accuracy)} m`;
  if(WK.dot&&WK.map){WK.dot.setLatLng([pt[0],pt[1]]);if(!WK.map.hasLayer(WK.dot))WK.dot.addTo(WK.map);WK.map.panTo([pt[0],pt[1]],{animate:true})}
  if(WK.paused||c.accuracy>35)return;
  const last=WK.pts[WK.pts.length-1];
  if(last){const d=hav(last,pt),dt=(pt[2]-last[2])/1000;if(d<Math.max(4,c.accuracy*.4))return;if(d/Math.max(dt,1)>12)return; // ignore GPS jitter and jumps faster than a sprint
    WK.m+=d}
  WK.pts.push(pt);if(WK.line)WK.line.addLatLng([pt[0],pt[1]])}
// Step counter: a step is a peak in total acceleration above the running average, at most ~3.5 steps a second.
function onMotion(e){if(!WK.on||WK.paused)return;const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;WK.motion=1;
  const mag=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z),now=Date.now();WK.avg+=(mag-WK.avg)*.05;
  if(!WK.above&&mag>WK.avg+1.2){WK.above=1;if(now-WK.lastStep>280){WK.steps++;WK.lastStep=now}}else if(WK.above&&mag<WK.avg+.2)WK.above=0}
function wkUI(){if(!WK.on)return;const s=wkSecs(),mi=WK.m/MI,st=wkSteps(),set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
  set('wk-steps',fmt(st));set('wk-mi',mi.toFixed(2));set('wk-time',clock(s));set('wk-kcal',fmt(mi*bodyLb()*.53));
  set('wk-pace',mi>.05?(()=>{const p=s/60/mi;return `${Math.floor(p)}:${pad(Math.round(p%1*60)%60)}`})():'—')}
function wkPause(){if(WK.paused){WK.paused=0;WK.since=Date.now();const l=WK.pts[WK.pts.length-1];if(l)l[2]=Date.now()}else{WK.paused=1;WK.acc+=Date.now()-WK.since}rWalk()}
function wkStop(){if(WK.watch!=null)navigator.geolocation.clearWatch(WK.watch);WK.watch=null;window.removeEventListener('devicemotion',onMotion);clearInterval(WK.tick);try{WK.wake&&WK.wake.release()}catch(_){}WK.wake=null;WK.on=0}
// Keep only enough points to redraw the route (max ~300) so the synced data stays small.
function simplify(pts,max){if(pts.length<=max)return pts;const k=pts.length/max;return [...Array(max)].map((_,i)=>pts[Math.min(pts.length-1,Math.round(i*k))]).concat([pts[pts.length-1]])}
function finishWalk(){const dur=wkSecs(),steps=wkSteps(),mi=WK.m/MI;if(!WK.paused)WK.acc+=Date.now()-WK.since;
  const w={id:uid(),day:today(),start:new Date(Date.now()-dur*1000).toISOString(),dur,steps,mi:Math.round(mi*100)/100,kcal:Math.round(mi*bodyLb()*.53),est:!WK.motion,path:simplify(WK.pts,300).map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)])};
  wkStop();if(WK.map){WK.map.remove();WK.map=null}
  if(dur<10&&steps<5){toast('Walk was too short to save');return rWalk()}
  D.walks=(D.walks||[]).concat(w).slice(-60);D.walks.slice(0,-25).forEach(x=>x.path=[]);
  D.steps=D.steps||{};D.steps[w.day]=(D.steps[w.day]||0)+steps;save();openWalkSum(w.id,1)}
function openWalkSum(id,fresh){const w=(D.walks||[]).find(x=>x.id===id);if(!w)return;$('walk').classList.add('on');document.body.style.overflow='hidden';if(WK.map){WK.map.remove();WK.map=null}
  $('walk').innerHTML=`<div class="row sp"><button class="ibtn" onclick="rWalk()" aria-label="Back">${I('x',20)}</button>${fresh?'':`<button class="link" style="color:var(--bad)" onclick="delWalk('${w.id}')">Delete</button>`}</div>
   <div class="h1" style="margin:16px 0 2px">${fresh?'Nice walk! 👟':'Walk'}</div><p class="muted">${new Date(w.start).toLocaleString(undefined,{weekday:'long',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</p>
   <div class="wkmap" id="wkmap2">${w.path.length>1?'':'<p class="muted" style="padding:60px 20px;text-align:center">No route was recorded for this walk.</p>'}</div>
   <div class="grid2" style="margin-top:14px">${[['Steps',fmt(w.steps)+(w.est?'*':'')],['Miles',w.mi.toFixed(2)],['Time',clock(w.dur)],['Calories',fmt(w.kcal)+' kcal']].map(([k,v])=>`<div class="card"><div class="muted small">${k}</div><div class="kpi" style="margin-top:6px">${v}</div></div>`).join('')}</div>
   ${w.est?'<p class="muted small" style="margin-top:10px">* Estimated from distance because the motion sensor was not available.</p>':''}
   ${fresh?`<p class="muted small" style="margin-top:12px">Added ${fmt(w.steps)} steps to today. Today's total: ${fmt((D.steps||{})[w.day]||0)}.</p>`:''}
   <button class="btn full" style="margin-top:18px" onclick="closeWalk()">Done</button>`;
  if(w.path.length>1)wkMap('wkmap2',w.path,false)}
function delWalk(id){const w=(D.walks||[]).find(x=>x.id===id);if(!w||!confirm('Delete this walk? Its steps are taken off that day.'))return;D.walks=D.walks.filter(x=>x.id!==id);if(D.steps&&D.steps[w.day]!=null)D.steps[w.day]=Math.max(0,D.steps[w.day]-w.steps);save();rWalk()}
