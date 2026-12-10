/* ===== ENDURA 2 · core ===== */
const SB_URL='https://bubcrqpdatpekpmxrqsx.supabase.co',SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ1YmNycXBkYXRwZWtwbXhycXN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1ODI1MzksImV4cCI6MjEwOTE1ODUzOX0.Wyd0Fo0G5DtX8C0xBA9RJbckALh93YAwZoUe63T8a74';
const VERSION='3.2.0';
const P={dash:'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
food:'M12 7c-1.5-1.3-3.4-1.8-5.2-1.2C4 6.7 3 9.6 3.4 12.6c.5 3.8 2.8 8.4 5.8 8.4 1.1 0 1.8-.6 2.8-.6s1.7.6 2.8.6c3 0 5.3-4.6 5.8-8.4.4-3-.6-5.9-3.4-6.8C15.4 5.2 13.5 5.7 12 7zm.4-1.6c.2-1.9 1.5-3.4 3.4-3.9-.1 1.9-1.5 3.5-3.4 3.9z',
plus:'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
strat:'M12 3.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM6.5 13a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm11 0a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z',
more:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM7 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
search:'M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
bc:'M3 4h4v2H5v2H3zM17 4h4v4h-2V6h-2zM3 16h2v2h2v2H3zM19 16h2v4h-4v-2h2zM7 8h1.5v8H7zM10 8h1v8h-1zM12.5 8H15v8h-2.5zM16.5 8h1v8h-1z',
spk:'M10 2l1.9 5.6L17.5 9.5l-5.6 1.9L10 17l-1.9-5.6L2.5 9.5l5.6-1.9zM18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z',
bolt:'M13 2L4 14h6l-1 8 9-12h-6z',
book:'M4 4.5C5.8 3.6 8.9 3.6 11 5v15c-2.1-1.4-5.2-1.4-7-.5zM20 4.5c-1.8-.9-4.9-.9-7 .5v15c2.1-1.4 5.2-1.4 7-.5z',
x:'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z',
up:'M11 20V7.8l-5.6 5.6L4 12l8-8 8 8-1.4 1.4L13 7.8V20z',
down:'M13 4v12.2l5.6-5.6L20 12l-8 8-8-8 1.4-1.4 5.6 5.6V4z',
cal:'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zm-2 7v10h14V9z',
sliders:'M3 6h9v2H3zM16 6h5v2h-5zM12 4h2v6h-2zM3 16h5v2H3zM12 16h9v2h-9zM8 14h2v6H8z',
kebab:'M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
pen:'M3 17.3V21h3.7L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z',
chev:'M9 5l7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6z',
chevd:'M5 9l7 7 7-7-1.4-1.4-5.6 5.6-5.6-5.6z',
chevu:'M5 15l7-7 7 7-1.4 1.4-5.6-5.6-5.6 5.6z',
fire:'M12.5 2c.5 3.3-1.6 5-3.1 6.7C7.8 10.4 6.5 12.1 6.5 14.8a5.5 5.5 0 0 0 11 0c0-2.2-1-3.9-2.2-5.2.1 1.5-.5 2.7-1.6 3.3.4-3.7-.6-7.4-1.2-10.9z',
upload:'M11 16V7.8L7.4 11.4 6 10l6-6 6 6-1.4 1.4L13 7.8V16zM4 18h16v2H4z',
fork:'M7 2v7a2 2 0 0 1-1 1.7V22H4V10.7A2 2 0 0 1 3 9V2h1v6h1V2h1v6h1V2zm10 0c2 0 3.5 2.7 3.5 6 0 2.3-1 4.2-2.5 5v9h-2V2z',
scale:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm7 3a5 5 0 0 0-4.6 3l2 .9A2.8 2.8 0 0 1 12 8.2a2.8 2.8 0 0 1 2.6 1.7l2-.9A5 5 0 0 0 12 6z',
bell:'M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z',
user:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z',
file:'M6 2h8l6 6v14H6zm7 1.5V9h5.5zM8 18l4-4h-3v-2h5v5h-2v-1.6L9.4 19.4z',
trend:'M3 17l6-6 4 4 7-7v5h2V5h-8v2h4.6L13 12.6l-4-4-7.4 7.4z',
users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 13c-3.9 0-7 1.8-7 4.5V20h14v-2.5C16 14.8 12.9 13 9 13zm8.5 0c-.5 0-1 0-1.5.1 1.2.9 2 2.1 2 3.4V20h4v-2.5c0-2.4-2-4.5-4.5-4.5z',
info:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 8v7h2v-7zm0-4v2h2V6z',
out:'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5v-2H5V5h5zm6.6 4.4L15.2 8.8l2.2 2.2H9v2h8.4l-2.2 2.2 1.4 1.4L21.2 12z',
star:'M12 2.8l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z',
check:'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
trash:'M7 21a2 2 0 0 1-2-2V7h14v12a2 2 0 0 1-2 2zM9 3h6l1 1h4v2H4V4h4z',
copy:'M8 2h11a2 2 0 0 1 2 2v13h-2V4H8zM5 6h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z'};
const I=(k,s)=>`<svg viewBox="0 0 24 24"${s?` style="width:${s}px;height:${s}px"`:''}><path d="${P[k]}"/></svg>`;
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pk=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>dk(new Date());
const addD=(k,n)=>{const d=pk(k);d.setDate(d.getDate()+n);return dk(d)};
const wi=k=>(pk(k).getDay()+6)%7; // Monday = 0
const monday=k=>addD(k,-wi(k));
const DN=['Mo','Tu','We','Th','Fr','Sa','Su'],DL=['M','T','W','T','F','S','S'];
const hrLabel=h=>(h%12||12)+' '+(h<12?'AM':'PM');
const fmt=n=>Math.round(n||0).toLocaleString();
const r1=n=>{n=+n||0;return Math.abs(n)>=10||Number.isInteger(n)?String(Math.round(n)):n.toFixed(1)};
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function toast(m){document.querySelectorAll('.toast').forEach(t=>t.remove());const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}

/* ---- data ---- */
const DEF_T={cal:2000,p:150,f:65,c:205};
const blank=()=>({v:2,ts:0,entries:[],weights:[],lib:[],prog:Array.from({length:7},()=>({...DEF_T})),progName:'Manual Program',progStart:today(),coach:null,set:{theme:'dark'},scans:0});
let D=blank(),K='endura2-anon',me=null,prof=null;
const S={tab:'home',day:today(),dashMode:'c',dashDay:today()};

// An entry stores its base serving b:{q,u,g,cal,p,f,c} and the amount eaten (qty, unit).
const factor=e=>(e.unit==='g'&&e.b.u!=='g')?(e.qty/(e.b.g||1)):(e.qty/(e.b.q||1));
const em=e=>{const k=factor(e);return{cal:e.b.cal*k,p:e.b.p*k,f:e.b.f*k,c:e.b.c*k,g:(e.b.g||0)*k}};
const sumOf=list=>list.reduce((a,e)=>{const m=em(e);a.cal+=m.cal;a.p+=m.p;a.f+=m.f;a.c+=m.c;return a},{cal:0,p:0,f:0,c:0});
const dayE=k=>D.entries.filter(e=>e.day===k);
const dayT=k=>sumOf(dayE(k));
const tgt=k=>D.prog[wi(k)]||DEF_T;
const qtyLabel=e=>`${r1(e.qty)} ${e.unit}`;
const macLine=(m,extra)=>`<span class="fl">${fmt(m.cal)}${I('fire')}</span><span>${Math.round(m.p)}P</span><span>${Math.round(m.f)}F</span><span>${Math.round(m.c)}C</span>${extra?`<span>• ${esc(extra)}</span>`:''}`;

/* ---- emoji for foods ---- */
const EMO=[[/cookie|biscuit/,'🍪'],[/pizza/,'🍕'],[/burger|hamburger/,'🍔'],[/fries|chips/,'🍟'],[/hot ?dog/,'🌭'],[/taco|burrito/,'🌮'],[/sandwich|sub\b|wrap/,'🥪'],[/spaghetti|pasta|noodle|mac/,'🍝'],[/ramen|soup|pho/,'🍜'],[/sushi/,'🍣'],[/rice/,'🍚'],[/curry/,'🍛'],[/salad|lettuce|spinach/,'🥗'],[/egg|omelet/,'🍳'],[/bacon/,'🥓'],[/steak|beef|meat/,'🥩'],[/chicken|turkey|wing/,'🍗'],[/fish|salmon|tuna|shrimp/,'🐟'],[/bread|toast|bagel|bun|tortilla/,'🍞'],[/croissant/,'🥐'],[/pancake|waffle/,'🥞'],[/cheese/,'🧀'],[/milk/,'🥛'],[/coffee|latte|cappuccino|espresso/,'☕'],[/tea\b/,'🍵'],[/soda|cola|juice|drink|smoothie/,'🥤'],[/beer/,'🍺'],[/wine/,'🍷'],[/water/,'💧'],[/shake|protein|whey/,'🥤'],[/apple/,'🍎'],[/banana/,'🍌'],[/orange|clementine/,'🍊'],[/grape/,'🍇'],[/strawberr/,'🍓'],[/blueberr|berr/,'🫐'],[/watermelon/,'🍉'],[/pineapple/,'🍍'],[/mango/,'🥭'],[/peach/,'🍑'],[/kiwi/,'🥝'],[/avocado/,'🥑'],[/potato/,'🥔'],[/carrot/,'🥕'],[/broccoli/,'🥦'],[/corn/,'🌽'],[/tomato/,'🍅'],[/peanut|nut|almond|cashew|seed/,'🥜'],[/chocolate|candy/,'🍫'],[/donut|doughnut/,'🍩'],[/cake|cupcake|muffin/,'🧁'],[/ice cream/,'🍨'],[/yogurt|yoghurt/,'🥣'],[/oat|cereal|granola/,'🥣'],[/popcorn/,'🍿'],[/pretzel/,'🥨'],[/honey|syrup|sugar/,'🍯'],[/butter/,'🧈'],[/bar\b/,'🍫'],[/date/,'🌴'],[/bean|lentil/,'🫘']];
const emojiFor=n=>{n=(n||'').toLowerCase();for(const[r,e]of EMO)if(r.test(n))return e;return '🍽️'};

/* ---- persistence + cloud sync ---- */
let pushT=0;
function saveLocal(){try{localStorage.setItem(K,JSON.stringify(D))}catch(_){}}
function save(){D.ts=Date.now();saveLocal();render();clearTimeout(pushT);pushT=setTimeout(pushCloud,1200)}
async function pushCloud(){if(!me)return;try{await sbc.from('user_docs').upsert({user_id:me.id,doc:D,updated_at:new Date().toISOString()});pushStats()}catch(_){}}
async function pushStats(){if(!me)return;const t=today(),w=[],x=xpInfo();for(let i=6;i>=0;i--){const k=addD(t,-i),c=Math.round(dayT(k).cal);w.push({day:k,cal:c,ok:c>0&&c<=tgt(k).cal*1.05})}
  const lw=D.weights.length?D.weights[D.weights.length-1].v:null;
  try{await sbc.from('stats').upsert({user_id:me.id,week:w,calories:Math.round(dayT(t).cal),goal:tgt(t).cal,weight:lw,xp:x.xp,streak:x.st,updated_at:new Date().toISOString()})}catch(_){}}
function migrateV1(id){ // bring over food + weights from the old ENDURA
  const raw=localStorage.getItem('kcal20-'+id);if(!raw)return null;
  try{const o=JSON.parse(raw),n=blank();
    (o.foods||[]).forEach(f=>n.entries.push({id:uid(),day:f.day,t:12*60,name:f.name,emoji:emojiFor(f.name),qty:1,unit:'serving',b:{q:1,u:'serving',g:0,cal:+f.cal||0,p:+f.p||0,f:+f.f||0,c:+f.c||0},src:'v1'}));
    (o.weights||[]).forEach(w=>n.weights.push({day:w.day,v:+w.v}));
    if(o.goal&&o.target)n.prog=Array.from({length:7},()=>({cal:+o.goal,p:+o.target.p,f:+o.target.f,c:+o.target.c}));
    n.weights.sort((a,b)=>a.day.localeCompare(b.day));return n}catch(_){return null}}
async function loadDoc(){
  K='endura2-'+me.id;let local=null;try{local=JSON.parse(localStorage.getItem(K)||'null')}catch(_){}
  D=local||migrateV1(me.id)||blank();render();
  try{const r=await sbc.from('user_docs').select('doc').eq('user_id',me.id).maybeSingle();const cloud=r.data&&r.data.doc;
    if(cloud&&cloud.v===2&&(!local||(cloud.ts||0)>(local.ts||0))){D=Object.assign(blank(),cloud);saveLocal();render()}
    else if(!cloud||(local&&(local.ts||0)>(cloud.ts||0)))pushCloud();
  }catch(_){}
}

/* ---- theme ---- */
const mq=matchMedia('(prefers-color-scheme: light)');
function applyTheme(){const t=(D.set&&D.set.theme)||'dark',light=t==='light'||(t==='system'&&mq.matches);document.documentElement.classList.toggle('light',light);
  document.querySelector('meta[name=theme-color]').content=light?'#F4F4F5':'#121212'}
mq.addEventListener&&mq.addEventListener('change',applyTheme);

/* ---- auth ---- */
const AUTOKEY='endura-auto',authStore={getItem:k=>localStorage.getItem(k)??sessionStorage.getItem(k),setItem:(k,v)=>{const on=localStorage.getItem(AUTOKEY)!=='0';(on?sessionStorage:localStorage).removeItem(k);(on?localStorage:sessionStorage).setItem(k,v)},removeItem:k=>{localStorage.removeItem(k);sessionStorage.removeItem(k)}};
const sbc=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storage:authStore,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let regMode=false;
function authMode(r){regMode=r;$('aunw').classList.toggle('hidden',!r);$('abtn').textContent=r?'Create account':'Log in';$('atl').classList.toggle('on',!r);$('atr').classList.toggle('on',r);$('apw').autocomplete=r?'new-password':'current-password';$('amsg').textContent=''}
async function authGo(ev){ev.preventDefault();const em_=$('aem').value.trim(),pw=$('apw').value,m=$('amsg');localStorage.setItem(AUTOKEY,$('aauto').classList.contains('on')?'1':'0');m.textContent='One sec…';
  try{if(regMode){const un=$('aun').value.trim().toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(un))return m.textContent='Username must be 3-20 letters, numbers or _';
      const ok=await sbc.rpc('username_available',{uname:un});if(ok.data===false)return m.textContent='That username is taken';
      const r=await sbc.auth.signUp({email:em_,password:pw,options:{data:{username:un}}});if(r.error)return m.textContent=r.error.message;
      if(r.data.session)enter(r.data.user);else m.textContent='Check your email to confirm your account, then log in.'}
    else{const r=await sbc.auth.signInWithPassword({email:em_,password:pw});if(r.error)return m.textContent=r.error.message;enter(r.data.user)}
  }catch(_){m.textContent='Could not reach the server. Check your connection.'}}
async function forgot(e){e.preventDefault();const v=$('aem').value.trim(),m=$('amsg');if(!v)return m.textContent='Type your email above first.';
  const r=await sbc.auth.resetPasswordForEmail(v,{redirectTo:location.origin+location.pathname});m.textContent=r.error?r.error.message:'Check your email for a reset link.'}
async function enter(u){me=u;document.body.classList.remove('needauth');await loadDoc();applyTheme();
  try{const r=await sbc.from('profiles').select('*').eq('id',me.id).single();prof=r.data;render()}catch(_){}
  if(!D.coach&&!D.onb)openOnboarding();pushStats();loadFriends();
  sbc.rpc('am_i_owner').then(r=>{if(r.data===true){S.owner=1;render()}}).catch(()=>{})}
async function logout(){await sbc.auth.signOut();location.reload()}
sbc.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')setTimeout(()=>{go('me');openAccount(true)},800)});
