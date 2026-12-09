/* ===== boot ===== */
$('i-search').innerHTML=I('search');$('i-bc').innerHTML=I('bc');$('i-spk').innerHTML=I('spk',28);
$('aauto').classList.toggle('on',localStorage.getItem(AUTOKEY)!=='0');
applyTheme();render();
(async()=>{try{const r=await sbc.auth.getSession();if(r.data.session)enter(r.data.session.user)}catch(_){}})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCam();else if(me){S.dashDay=S.dashDay>today()?today():S.dashDay;render()}});
