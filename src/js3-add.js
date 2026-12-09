/* ===== add food sheet ===== */
const A={tab:'search',hour:12,day:today(),plate:[],view:'pick',aiMode:'snap',q:'',label:'Plate',extra:null,exp:{},nmode:'plate',stream:null,web:[],webQ:'',busy:false};
const TABS=[['scan','Scan','bc'],['search','Search','search'],['ai','AI','spk'],['quick','Quick Add','bolt'],['lib','Library','book']];
function openAdd(tab,hour,focus){A.day=S.tab==='log'?S.day:today();A.hour=hour!=null?hour:new Date().getHours();A.plate=[];A.view='pick';A.label='Plate';A.extra=null;A.exp={};A.q='';A.web=[];
  $('add').classList.add('on');document.body.style.overflow='hidden';
  $('a-hsel').innerHTML=[...Array(24)].map((_,h)=>`<option value="${h}">${hrLabel(h)}</option>`).join('');
  setTab(tab||'search');if(focus)setTimeout(()=>{const i=$('q');i&&i.focus()},250)}
function closeAdd(){stopCam();$('add').classList.remove('on');document.body.style.overflow='';closeSheet()}
function setTab(t){if(A.tab!==t||A.view!=='pick')stopCam();A.tab=t;A.view='pick';renderAdd()}
function renderAddHead(){
  const dt=dayT(A.day),pt=sumOf(A.plate),g=tgt(A.day).cal,v=dt.cal+pt.cal;
  $('a-x').innerHTML=I('x');$('a-hr').textContent=hrLabel(A.hour);$('a-hsel').value=A.hour;
  const tot=$('a-tot');tot.textContent=`${fmt(v)} / ${fmt(g)}`;tot.style.setProperty('--p',Math.min(100,v/g*100));tot.classList.toggle('over',v>g*1.02);
  $('a-tray').innerHTML=(A.plate.length?A.plate.slice(0,7).map(i=>`<span>${i.emoji}</span>`).join(''):`<span class="tico">${I('fork',30)}</span>`)+`<span class="arr">${I(A.view==='plate'?'up':'down')}</span>`;
}
function togglePlate(){if(!A.plate.length&&A.view!=='plate'){toast('Your plate is empty. Add a food first.');return}stopCam();A.view=A.view==='plate'?'pick':'plate';renderAdd()}
function renderAdd(){
  renderAddHead();
  $('a-tabs').innerHTML=TABS.map(([k,n,ic])=>`<button class="atab ${A.view==='pick'&&A.tab===k?'on':''}" onclick="setTab('${k}')">${I(ic)}${n}</button>`).join('');
  const plate=A.view==='plate';$('a-plate').classList.toggle('hidden',!plate);$('a-panel').classList.toggle('mini',plate);
  $('a-panel').style.order=plate?2:1;$('a-plate').style.order=1;
  if(plate)return renderPlate();
  ({search:rSearch,scan:rScan,ai:rAI,quick:rQuick,lib:rLib})[A.tab]();
}
const logBtn=()=>A.plate.length?`<button class="logb" onclick="commitPlate()">Log Foods</button>`:'';

/* ---- food rows ---- */
let ROWS=[];
function frow(F,sub){ROWS.push(F);const i=ROWS.length-1,inP=A.plate.some(p=>p.name===F.name&&p.src===F.src);
  return `<div class="frow"><span class="emo">${F.emoji}</span><button class="grow" style="text-align:left" onclick="pickRow(${i})"><div class="ename">${esc(F.name)}</div><div class="emac">${macLine(F.b,(sub||'')+`${r1(F.b.q)} ${F.b.u}${F.b.g&&F.b.u!=='g'?` (${r1(F.b.g)} g)`:''}`)}</div></button><button class="addb ${inP?'ok':''}" onclick="quickAddRow(${i},this)" aria-label="Add">${I(inP?'check':'plus',20)}</button></div>`}
const toItem=F=>({id:uid(),name:F.name,emoji:F.emoji,qty:F.b.q,unit:F.b.u,b:{...F.b},src:F.src||'db',ing:F.ing?F.ing.map(x=>({...x,b:{...x.b}})):undefined});
function quickAddRow(i,btn){const F=ROWS[i],k=A.plate.findIndex(p=>p.name===F.name&&p.src===F.src);
  if(k>=0)A.plate.splice(k,1);else A.plate.push(toItem(F));renderAddHead();btn.classList.toggle('ok',k<0);btn.innerHTML=I(k<0?'check':'plus',20);refreshLogBtn()}
function pickRow(i){const F=ROWS[i];openQty(toItem(F),{add:true,onSave:it=>{A.plate.push(it);renderAdd()}})}
function refreshLogBtn(){const b=document.querySelector('#a-body .abottom');if(!b)return;const l=b.querySelector('.logb');if(A.plate.length&&!l)b.insertAdjacentHTML('beforeend',logBtn());if(!A.plate.length&&l)l.remove()}

/* ---- search ---- */
function recents(){const seen=new Set(),out=[];[...D.entries].sort((a,b)=>(b.day+pad(b.t)).localeCompare(a.day+pad(a.t))).forEach(e=>{const n=e.name.toLowerCase();if(seen.has(n))return;seen.add(n);out.push({name:e.name,emoji:e.emoji,b:{...e.b,...scaleB(e)},src:'recent',ing:Math.abs(factor(e)-1)<1e-9?e.ing:undefined})});return out}
function scaleB(e){const m=em(e);return{cal:m.cal,p:m.p,f:m.f,c:m.c,g:m.g,q:e.qty,u:e.unit}}
function rSearch(){ROWS=[];const q=A.q.trim().toLowerCase();let h='';
  if(!q){const L=D.lib.map(f=>({...f,src:'lib'})),R=recents().slice(0,40);
    if(L.length)h+=`<div class="lhead">Your Foods</div>`+L.slice(0,8).map(f=>frow(f)).join('');
    h+=`<div class="lhead">Latest</div>`+(R.length?R.map(f=>frow(f)).join(''):`<p class="empty">Foods you log show up here.<br>Search for something below.</p>`)}
  else{const words=q.split(/\s+/),hit=n=>words.every(w=>n.toLowerCase().includes(w));
    const L=D.lib.filter(f=>hit(f.name)).map(f=>({...f,src:'lib'})),R=recents().filter(f=>hit(f.name)),seen=new Set([...L,...R].map(f=>f.name.toLowerCase()));
    const DB=FOODS.filter(f=>hit(f.name)&&!seen.has(f.name.toLowerCase())).sort((a,b)=>a.name.toLowerCase().indexOf(words[0])-b.name.toLowerCase().indexOf(words[0])).slice(0,25);
    h+=`<button class="frow" onclick="aiDescribe(A.q)"><span class="emo">✨</span><span class="grow" style="text-align:left"><div class="ename">Ask ENDURA AI</div><div class="emac">Estimate “${esc(A.q.trim())}”</div></span><span class="addb">${I('spk',20)}</span></button>`;
    if(L.length+R.length)h+=`<div class="lhead">Yours</div>`+[...L,...R].slice(0,12).map(f=>frow(f)).join('');
    if(DB.length)h+=`<div class="lhead">Common Foods</div>`+DB.map(f=>frow(f)).join('');
    h+=`<div class="lhead">Brands &amp; Products</div>`+(A.webQ===q?(A.web.length?A.web.map(f=>frow(f,f.brand?f.brand+' • ':'')).join(''):`<p class="empty small">No products found.</p>`):`<p class="empty small"><span class="spin"></span></p>`)}
  $('a-body').innerHTML=`<div class="alist" id="alist">${h}</div><div class="abottom"><label class="sinput">${I('search')}<input id="q" placeholder="Search for a food" value="${esc(A.q)}" autocomplete="off" enterkeyhint="search"></label>${logBtn()}</div>`;
  const qi=$('q');qi.oninput=()=>{A.q=qi.value;clearTimeout(A.st);A.st=setTimeout(()=>{const p=qi.selectionStart;rSearch();const n=$('q');n.focus();n.setSelectionRange(p,p);webSearch()},250)};
  if(q&&A.webQ!==q)webSearch();
}
let webT=0;
function webSearch(){const q=A.q.trim().toLowerCase();if(!q||q.length<3||A.webQ===q)return;clearTimeout(webT);webT=setTimeout(async()=>{
  try{const u=`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,nutriments,serving_size,serving_quantity`;
    const r=await fetch(u),j=await r.json();A.web=(j.products||[]).map(offFood).filter(Boolean)}catch(_){A.web=[]}
  A.webQ=q;if(A.tab==='search'&&A.view==='pick'&&A.q.trim().toLowerCase()===q){const s=$('alist').scrollTop,foc=document.activeElement===$('q');rSearch();$('alist')&&($('alist').scrollTop=s);if(foc){const n=$('q');n.focus();n.setSelectionRange(n.value.length,n.value.length)}}},650)}
function offFood(p){const n=p.nutriments||{},name=(p.product_name||'').trim();if(!name)return null;
  const sq=+p.serving_quantity||0,hasS=sq>0&&n['energy-kcal_serving']!=null,k=hasS?'_serving':'_100g',kc=n['energy-kcal'+k]??(n['energy'+k]!=null?n['energy'+k]/4.184:null);if(kc==null)return null;
  const brand=(p.brands||'').split(',')[0].trim();
  return{name:name+(brand&&!name.toLowerCase().includes(brand.toLowerCase())?' By '+brand:''),brand:'',emoji:emojiFor(name),src:'off',code:p.code,b:{q:hasS?1:100,u:hasS?'serving':'g',g:hasS?sq:100,cal:+kc,p:+(n['proteins'+k]||0),f:+(n['fat'+k]||0),c:+(n['carbohydrates'+k]||0)}}}

/* ---- camera ---- */
async function startCam(){stopCam();const v=$('cv');if(!v)return false;
  try{A.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});v.srcObject=A.stream;await v.play();return true}
  catch(e){const m=$('cmsg');if(m){m.classList.remove('hidden');m.innerHTML=`<div style="font-size:42px">📷</div><div>Camera isn't available${e&&e.name==='NotAllowedError'?' (permission was blocked)':''}.</div><div class="small">You can still upload a photo instead.</div><button class="btn" onclick="$('f-photo').click()">${I('upload')} Upload a photo</button>`}return false}}
function stopCam(){if(A.stream){A.stream.getTracks().forEach(t=>t.stop());A.stream=null}if(A.scanLoop){cancelAnimationFrame(A.scanLoop);A.scanLoop=0}if(A.zx){try{A.zx.stop()}catch(_){}A.zx=null}}

/* ---- barcode scan ---- */
function rScan(){$('a-body').innerHTML=`<div class="cam"><video id="cv" playsinline muted></video><div class="reticle"></div><div class="cammsg hidden" id="cmsg"></div>
  <div class="abottom" style="background:none"><label class="sinput" style="background:#000b">${I('bc')}<input id="bcin" inputmode="numeric" placeholder="Or type the barcode number" style="color:#fff"></label><button class="logb" onclick="lookupCode($('bcin').value)">Find</button></div>
  <div style="position:absolute;top:16px;left:0;right:0;text-align:center;color:#fff;text-shadow:0 1px 6px #000;font-size:17px">Point at a barcode</div></div>`;
  startCam().then(ok=>{if(ok)scanCodes()})}
async function scanCodes(){const v=$('cv');
  if('BarcodeDetector' in window){try{const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
    const loop=async()=>{if(!A.stream)return;try{const r=await det.detect(v);if(r.length){stopCam();return lookupCode(r[0].rawValue)}}catch(_){}A.scanLoop=requestAnimationFrame(()=>setTimeout(loop,180))};return loop()}catch(_){}}
  try{if(!window.ZXingBrowser)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
    const rd=new ZXingBrowser.BrowserMultiFormatReader();A.zx=await rd.decodeFromVideoElement(v,(res)=>{if(res&&A.zx){const c=res.getText();stopCam();lookupCode(c)}})}
  catch(_){toast('Live scanning is not supported here. Type the barcode number instead.')}}
async function lookupCode(code){code=(code||'').replace(/\D/g,'');if(code.length<6)return toast('Type a valid barcode number');toast('Looking up '+code+'…');
  try{const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,brands,nutriments,serving_size,serving_quantity`),j=await r.json();
    const F=j.status===1&&offFood(j.product);if(!F){toast('Product not found. Try AI → Describe instead.');if(A.tab==='scan')rScan();return}
    A.plate.push(toItem(F));A.view='plate';A.label='Plate';renderAdd()}catch(_){toast('Could not look that up. Check your connection.');if(A.tab==='scan')rScan()}}

/* ---- AI snap / describe ---- */
function rAI(){const snap=A.aiMode==='snap';
  $('a-body').innerHTML=`<div class="cam" style="${snap?'':'background:var(--bg2)'}">${snap?`<video id="cv" playsinline muted></video><img id="cimg" class="hidden"><div class="cammsg hidden" id="cmsg"></div>`:''}
   <div class="camtop"><div class="camseg"><button class="${snap?'on':''}" onclick="A.aiMode='snap';stopCam();rAI()">Snap</button><button class="${snap?'':'on'}" onclick="A.aiMode='describe';stopCam();rAI()">Describe</button></div>${snap?`<button class="cbtn" onclick="$('f-photo').click()" aria-label="Upload photo">${I('upload')}</button>`:''}</div>
   ${snap?`<div style="position:absolute;left:14px;right:14px;bottom:calc(140px + var(--safe));z-index:2"><input id="anote" value="${esc(A.note||'')}" oninput="A.note=this.value" placeholder="Add a note (optional): e.g. fried in butter, large bowl" style="background:#000a;color:#fff;border-radius:99px;font-size:15px;padding:12px 16px"></div><button class="shutter" id="shut" onclick="snapPhoto()" aria-label="Take photo"></button><div class="camover hidden" id="cover"><div class="prog" id="cprog"><i></i></div><div id="ctxt">Uploading…</div></div>`:
   `<div class="desc"><p class="muted" style="margin-bottom:12px">Describe what you ate. Include amounts if you know them.</p><textarea id="dtext" placeholder="e.g. 2 scrambled eggs with cheese, a slice of toast with butter and a small orange juice">${esc(A.dtext||'')}</textarea><button class="btn full" style="margin-top:16px" id="dgo" onclick="aiDescribe($('dtext').value)">${I('spk')} Analyze</button></div>`}</div>`;
  if(snap)startCam()}
async function shrink(src){return new Promise((ok,no)=>{const go=img=>{const w=img.videoWidth||img.naturalWidth||img.width,h=img.videoHeight||img.naturalHeight||img.height,s=Math.min(1,1280/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.82))};
  if(src instanceof HTMLVideoElement)return go(src);const u=URL.createObjectURL(src),i=new Image();i.onload=()=>{go(i);URL.revokeObjectURL(u)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Could not read that image'))};i.src=u})}
async function snapPhoto(){const v=$('cv');if(!A.stream||!v||!v.videoWidth){$('f-photo').click();return}const url=await shrink(v);stopCam();aiPhoto(url)}
$('f-photo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(A.tab!=='ai'||A.aiMode!=='snap'){A.tab='ai';A.aiMode='snap';A.view='pick';renderAdd()}stopCam();try{aiPhoto(await shrink(f))}catch(err){toast(err.message)}};
async function aiPhoto(url){const img=$('cimg'),ov=$('cover');if(img){img.src=url;img.classList.remove('hidden')}const v=$('cv');v&&v.classList.add('hidden');$('cmsg')&&$('cmsg').classList.add('hidden');
  if(ov){ov.classList.remove('hidden');$('ctxt').textContent='Uploading…';$('cprog').className='prog full'}$('shut')&&($('shut').style.opacity=.3);
  setTimeout(()=>{if($('ctxt')){$('ctxt').textContent='Analyzing…';$('cprog').className='prog'}},700);
  await runAI({image:url.split(',')[1],mimeType:'image/jpeg',text:(A.note||'').trim()||undefined});A.note=''}
async function aiDescribe(t){t=(t||'').trim();if(t.length<2)return toast('Describe your food first');A.dtext=t;
  if(A.tab!=='ai'||A.aiMode!=='describe'){A.tab='ai';A.aiMode='describe';A.view='pick';stopCam();renderAdd()}
  const b=$('dgo');if(b){b.disabled=true;b.innerHTML='<span class="spin"></span> Analyzing…'}await runAI({text:t})}
async function runAI(body){
  try{const r=await sbc.functions.invoke('scan-food',{body});let j=r.data;
    if(r.error){let msg=r.error.message;try{const c=await r.error.context.json();msg=c.error||msg}catch(_){}throw new Error(msg)}
    D.scans=(D.scans||0)+1;
    if(!j||!j.is_food){aiFail("Couldn't find any food. Try again with the meal in frame.");return}
    const items=(j.items||[]).map(x=>({id:uid(),name:x.name,emoji:x.emoji||emojiFor(x.name),qty:+x.qty||1,unit:x.unit||'serving',b:{q:+x.qty||1,u:x.unit||'serving',g:+x.grams||0,cal:+x.calories||0,p:+x.protein_g||0,f:+x.fat_g||0,c:+x.carbs_g||0},src:'ai'}));
    let it;if(items.length===1)it=items[0];
    else{it={id:uid(),name:j.name,emoji:j.emoji||items[0]&&items[0].emoji||emojiFor(j.name),qty:1,unit:'plate',src:'ai',ing:items.length?items:undefined,b:{q:1,u:'plate',g:+0,cal:+j.calories||0,p:+j.protein_g||0,f:+j.fat_g||0,c:+j.carbs_g||0}};if(it.ing)rebase(it)}
    A.plate.push(it);A.label='AI Plate';A.extra={fiber:j.fiber_g,sugar:j.sugar_g,sodium:j.sodium_mg,notes:j.notes,conf:j.confidence,serving:j.serving_estimate};A.view='plate';A.dtext='';save();renderAdd();
  }catch(e){aiFail(e.message||'Scan failed')}}
function aiFail(m){toast(m);if(A.tab==='ai'&&A.view==='pick')rAI()}
function rebase(it){const t=sumOf(it.ing),g=it.ing.reduce((a,x)=>a+em(x).g,0),k=factor(it)||1;it.b={q:it.b.q,u:it.b.u,g,cal:t.cal,p:t.p,f:t.f,c:t.c};it.qty=it.b.q*k}

/* ---- quick add ---- */
function rQuick(){$('a-body').innerHTML=`<div style="padding:20px 18px 140px"><p class="muted" style="margin-bottom:6px">Know the numbers? Add them straight in.</p>
  <label class="f">Name (optional)</label><input id="qn" placeholder="Quick add">
  <div class="grid2" style="gap:10px"><div><label class="f">Calories</label><input id="qc" type="number" inputmode="decimal" placeholder="0"></div><div><label class="f">Protein (g)</label><input id="qp" type="number" inputmode="decimal" placeholder="0"></div><div><label class="f">Fat (g)</label><input id="qf" type="number" inputmode="decimal" placeholder="0"></div><div><label class="f">Carbs (g)</label><input id="qcb" type="number" inputmode="decimal" placeholder="0"></div></div>
  <p class="muted small" style="margin-top:10px">Leave calories empty and they're worked out from the macros.</p>
  <button class="btn full" style="margin-top:20px" onclick="quickGo()">${I('plus')} Add to plate</button></div>`}
function quickGo(){const p=+$('qp').value||0,f=+$('qf').value||0,c=+$('qcb').value||0;let cal=+$('qc').value||Math.round(p*4+f*9+c*4);if(!cal)return toast('Enter calories or macros');
  const name=$('qn').value.trim()||'Quick Add';A.plate.push({id:uid(),name,emoji:name==='Quick Add'?'⚡':emojiFor(name),qty:1,unit:'serving',b:{q:1,u:'serving',g:0,cal,p,f,c},src:'quick'});A.view='plate';A.label='Plate';renderAdd()}

/* ---- library ---- */
function rLib(){ROWS=[];$('a-body').innerHTML=`<div class="alist"><div style="padding:16px 18px 6px"><button class="btn ghost full" onclick="createFood()">${I('plus')} Create a food</button></div>${D.lib.length?`<div class="lhead">Your Foods</div>`+D.lib.map(f=>frow({...f,src:'lib'})).join(''):`<p class="empty">Save foods you eat often and they'll live here.<br>Tap a food's serving and choose <b>Save to Your Foods</b>.</p>`}</div><div class="abottom">${logBtn()}</div>`}

/* ---- plate review ---- */
function renderPlate(){const pt=sumOf(A.plate),dt=dayT(A.day),G=tgt(A.day),day=A.nmode==='day',x=A.extra;
  const row=(it,path)=>{const m=em(it);return `<div class="pitem"><span class="emo">${it.emoji}</span><span class="grow"><div class="ename">${it.ing?'':''}${esc(it.name)}</div><div class="emac">${macLine(m,m.g?Math.round(m.g)+' g':'')}</div></span><button class="qchip" onclick="editPlate('${path}')"><b>${r1(it.qty)}</b><span>${esc(it.unit)}</span></button></div>`};
  const cards=A.plate.map((it,i)=>`<div class="pcard" style="margin-bottom:14px">${row(it,i)}${it.ing?`<button class="exp" onclick="A.exp['${it.id}']=!A.exp['${it.id}'];renderPlate()">${A.exp[it.id]?'Collapse':'Expand'} Ingredients ${I(A.exp[it.id]?'chevu':'chevd')}</button>${A.exp[it.id]?`<div class="ing">${it.ing.map((g,j)=>row(g,i+'.'+j)).join('')}</div>`:''}`:''}</div>`).join('');
  const ex=x?[['Fiber',x.fiber,'g'],['Sugar',x.sugar,'g'],['Sodium',x.sodium,'mg']].filter(r=>r[1]!=null):[];
  $('a-plate').innerHTML=`<div class="plate"><div class="h2" style="font-weight:700;font-size:30px;margin:14px 0 18px">${A.label}</div>${cards||'<p class="empty">Your plate is empty.</p>'}
   ${A.label==='AI Plate'?`<p class="disc">${x&&x.notes?'💡 '+esc(x.notes)+'<br>':''}ENDURA AI can make mistakes, so always check its results.</p>`:'<div style="height:16px"></div>'}
   <div class="nhead"><div class="h2" style="font-weight:700;font-size:30px">Nutrition</div><div class="seg sq"><button class="${day?'':'on'}" onclick="A.nmode='plate';renderPlate()">Plate</button><button class="${day?'on':''}" onclick="A.nmode='day';renderPlate()">Day</button></div></div>
   <div class="grid2">${MC.map(([m,n,c,u])=>`<div class="card ncard"><div class="t">${n}</div><div class="s">${day?`${m==='cal'?fmt(dt[m]+pt[m]):r1(dt[m]+pt[m])} / ${fmt(G[m])} ${u}`:`${m==='cal'?fmt(pt[m]):r1(pt[m])} ${u} in plate`}</div>${day?track(pt[m],G[m],c,dt[m]):track(pt[m],G[m],c)}</div>`).join('')}</div>
   <div class="card row sp" style="margin-top:14px"><span style="font-size:19px">Show all nutrients</span><button class="toggle ${A.allN?'on':''}" onclick="A.allN=!A.allN;renderPlate()"></button></div>
   ${A.allN?`<div class="card extra">${ex.length?ex.map(r=>`<div class="lrow"><span>${r[0]}</span><span style="margin-left:auto">${r1(r[1])} ${r[2]}</span></div>`).join(''):'<p class="muted">Extra nutrients are only available for AI scans right now.</p>'}</div>`:''}
  </div><button class="logb float" onclick="commitPlate()">Log Foods</button>`;
  renderAddHead()}
function getPath(p){const[a,b]=String(p).split('.').map(Number);return b==null?{it:A.plate[a]}:{it:A.plate[a].ing[b],par:A.plate[a],j:b}}
function editPlate(p){const{it,par,j}=getPath(p);openQty(it,{onSave:n=>{Object.assign(it,n);if(par)rebase(par);renderAdd()},onRemove:()=>{if(par){par.ing.splice(j,1);if(!par.ing.length)A.plate.splice(A.plate.indexOf(par),1);else rebase(par)}else A.plate.splice(A.plate.indexOf(it),1);if(!A.plate.length)A.view='pick';renderAdd()}})}
function commitPlate(){if(!A.plate.length)return;const isNow=A.day===today()&&A.hour===new Date().getHours(),t=isNow?nowMin():A.hour*60;
  A.plate.forEach(it=>D.entries.push({id:uid(),day:A.day,t,name:it.name,emoji:it.emoji,qty:it.qty,unit:it.unit,b:it.b,ing:it.ing,src:it.src}));
  const n=A.plate.length;S.day=A.day;S.jump=A.hour;closeAdd();S.tab='log';save();toast(`Logged ${n} food${n>1?'s':''} ✓`)}
