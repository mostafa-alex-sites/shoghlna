const KEY = 'shoghlna.decisions.v1';
const PREVIEW = /numbers=1/.test(location.search);
let M = null, D = null, tab = 'work', showBlk = /blk=1/.test(location.search), offline = false, failed = false;
const $ = s => document.querySelector(s);
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dayOf = s => s ? `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]}` : '';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const WA = 'https://wa.me/16508702892?text=';
const wa = t => WA + encodeURIComponent(t);
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
const todayStr = () => D.updated.slice(0, 10);

function work() {
  const b = D.blockers || [];
  let h = '<h2>الشغل الجاري</h2>';
  if (b.length) h += `<button class="pill" id="blkbtn">⚠ ${b.length} حاجة واقفة${showBlk ? ' (إخفاء)' : ' (فتح)'}</button>`;
  if (showBlk) h += b.map(x => `<div class="card blk"><div class="txt">${esc(x.text)}</div><div class="meta">من ${dayOf(x.date)}</div><a class="btn reply" href="${esc(wa('بخصوص الحاجة الواقفة: ' + x.text))}" target="_blank" rel="noopener">رد</a></div>`).join('');
  const w = D.work || [];
  h += w.length ? w.map(x => `<div class="card"><div class="who">${esc(x.who)}</div><div class="txt ${x.text ? '' : 'muted'}">${esc(x.text) || 'مفيش شغل دلوقتي'}</div></div>`).join('')
    : '<div class="card muted">كله هادي دلوقتي. مفيش شغل شغال.</div>';
  return h;
}
function done() {
  const d = D.done || [];
  return '<h2>خلص</h2>' + (d.length ? d.map(x => {
    const u = safeUrl(x.link);
    const link = u ? `<a class="open" href="${esc(u)}" target="_blank" rel="noopener">فتح اللينك</a>` : (x.file ? `<div class="meta">ملف: ${esc(x.file)}</div>` : '');
    return `<div class="card"><div class="txt">${esc(x.title)}</div><div class="meta">${esc(x.by)} · ${dayOf(x.date)}</div>${link}</div>`;
  }).join('') : '<div class="card muted">لسه مفيش حاجة خلصت.</div>');
}
function dec() {
  const s = saved(), d = D.decisions || [];
  const lab = { yes: 'موافق', no: 'لأ', later: 'بعدين' };
  return '<h2>محتاج قرارك</h2>' + (d.length ? d.map(x => {
    const v = s[x.id];
    const btn = k => `<a class="btn ${k} ${v === k ? 'on' : ''}" data-id="${esc(x.id)}" data-v="${k}" href="${esc(wa('قرار: ' + x.q + ' — ' + lab[k]))}" target="_blank" rel="noopener">${lab[k]}</a>`;
    return `<div class="card"><div class="txt"><b>${esc(x.q)}</b><br><span class="muted">لو وافقت: ${esc(x.yes)}</span></div>
      <div class="btns">${btn('yes')}${btn('no')}${btn('later')}</div>
      ${v ? `<div class="ok">اتسجل (${lab[v]}). لو واتساب ماتفتحش، دوس على الزرار تاني وابعت الرسالة عشان ${esc(x.who)} ينفذ.</div>` : ''}</div>`;
  }).join('') : '<div class="card muted">مفيش حاجة مستنية قرارك.</div>');
}
function num() {
  const n = D.numbers || [];
  return '<h2>أرقام النهارده</h2>' + (n.length ? n.map(x => {
    const known = x.value && x.value !== '—';
    const stale = known && x.date && x.date < todayStr();
    return `<div class="card num"><div><div class="who">${esc(x.label)}</div>${x.note ? `<div class="meta">${esc(x.note)}</div>` : ''}
      <div class="meta ${stale ? 'stale' : ''}">${x.date ? (stale ? 'قديم، اتقرا ' : 'اتقرا ') + dayOf(x.date) : 'لسه ما اتقراش'}</div></div>
      <b>${esc(x.value || '—')}</b></div>`;
  }).join('') : '<div class="card muted">الأرقام لسه ما وصلتش.</div>');
}
const ST = { working: ['شغال', 'ok'], stopped: ['واقف', 'bad'], empty: ['توكن خلص', 'warn'], none: ['مش متسجل', 'gray'], unknown: ['مش معروف', 'gray'] };
const dt = s => s ? `${dayOf(s)} ${s.slice(11, 16)}` : 'لسه ما اتحدثش';
function muse() {
  const m = (M && M.muses) || [];
  return '<h2>الميوزات</h2>' + (m.length ? m.map(x => {
    const [l, c] = ST[x.status] || ST.unknown;
    const u = x.usage === null || x.usage === undefined || x.usage === '' ? '—' : esc(x.usage) + '%';
    return `<div class="card num"><div><div class="who">${esc(x.code)}</div>${x.note ? `<div class="txt">${esc(x.note)}</div>` : ''}<div class="meta">آخر تحديث: ${dt(x.updated)}</div><div class="meta">الاستهلاك: ${u}</div></div><span class="st ${c}">${l}</span></div>`;
  }).join('') : '<div class="card muted">لسه مفيش بيانات.</div>');
}
function render() {
  if (failed && !D) { $('#app').innerHTML = '<div class="card">حصلت مشكلة في التحميل. جرّب تاني.</div>'; $('#upd').textContent = ''; return; }
  if (!D) { $('#app').innerHTML = '<div class="card muted">ثانية واحدة...</div>'; return; }
  $('#upd').textContent = `آخر تحديث: ${dt([D.updated, M && M.updated].filter(Boolean).sort().pop())}`;
  $('#app').innerHTML = { work, done, muse, dec, num }[tab]();
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('act', b.dataset.t === tab));
  const bl = (D.blockers || []).length, s = saved();
  const pend = (D.decisions || []).filter(x => !s[x.id] || s[x.id] === 'later').length;
  $('#b-work').hidden = !bl; $('#b-work').textContent = bl;
  $('#b-dec').hidden = !pend; $('#b-dec').textContent = pend;
  const showN = (D.settings && D.settings.showNumbers) || PREVIEW;
  document.querySelector('[data-t=num]').hidden = !showN;
  if (tab === 'num' && !showN) { tab = 'work'; return render(); }
  $('#cmd').hidden = tab !== 'work';
  const bn = $('#banner'); bn.hidden = !offline; bn.textContent = 'مفيش اتصال. بتشوف آخر نسخة محفوظة.';
}
async function load() {
  try {
    const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw 0;
    D = await r.json(); offline = false; failed = false;
    try { const rm = await fetch('muses.json?t=' + Date.now(), { cache: 'no-store' }); if (rm.ok) M = await rm.json(); } catch {}
  } catch {
    try { const c = await caches.match('data.json'); if (c) { D = await c.json(); offline = true; const cm = await caches.match('muses.json'); if (cm) M = await cm.json(); } else failed = true; } catch { failed = true; }
  }
  render();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(); window.scrollTo(0, 0); return; }
  if (e.target.closest('#blkbtn')) { showBlk = !showBlk; render(); return; }
  const b = e.target.closest('[data-v]');
  if (b) { const s = saved(); s[b.dataset.id] = b.dataset.v; localStorage.setItem(KEY, JSON.stringify(s)); setTimeout(render, 400); }
});
$('#refresh').onclick = () => { $('#upd').textContent = 'ثانية واحدة...'; load(); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if (location.hash) tab = location.hash.slice(1);
load();

// خانة الأوامر: كتابة أو صوت، والإرسال عن طريق واتساب
const txt = $('#cmdtxt'), send = $('#send'), mic = $('#mic'), msg = $('#micmsg');
const EXEC = 'https://script.google.com/macros/s/AKfycbzoFUsGLCLxCmc4SjnWfCWMD5ZH8Cdjlzm7BuLRAYBvhej45OY1KYIQedv9Kp2KzxDB/exec';
const wafb = $('#wafb');
function syncSend() { const v = txt.value.trim().slice(0, 1000); wafb.href = v ? wa('أمر: ' + v) : '#'; send.classList.toggle('disabled', !v); }
txt.addEventListener('input', syncSend);
send.addEventListener('click', async () => {
  if (send.classList.contains('disabled')) return;
  const v = txt.value.trim().slice(0, 1000); if (!v) return;
  send.classList.add('disabled'); msg.textContent = 'بيتبعت...';
  try {
    await fetch(EXEC, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type: 'أمر', text: v, at: new Date().toISOString() }) });
    msg.textContent = 'اتبعت. الأمر غير موثّق، وأي حاجة فيها فلوس أو حسابات هتتأكد على واتساب.'; wafb.hidden = true; txt.value = ''; syncSend();
  } catch (e) { msg.textContent = 'الإرسال المباشر فشل. ابعته على واتساب.'; wafb.hidden = false; send.classList.remove('disabled'); }
});
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  mic.hidden = false;
  let rec = null, on = false;
  mic.onclick = () => {
    if (on) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = 'ar-EG'; rec.interimResults = true; rec.continuous = false;
    const base = txt.value ? txt.value.trim() + ' ' : '';
    rec.onstart = () => { on = true; mic.textContent = '⏹ وقف'; msg.textContent = 'بسمعك...'; };
    rec.onresult = ev => { let t = ''; for (const r of ev.results) t += r[0].transcript; txt.value = base + t; syncSend(); };
    rec.onerror = ev => { msg.textContent = ev.error === 'not-allowed' ? 'اسمح للمتصفح باستخدام الميك واكتب لحد ما تسمح.' : 'الميك ماشتغلش. اكتب الأمر.'; };
    rec.onend = () => { on = false; mic.textContent = '🎤 ميك'; if (msg.textContent === 'بسمعك...') msg.textContent = 'راجع النص وعدّله قبل الإرسال.'; };
    try { rec.start(); } catch { msg.textContent = 'الميك ماشتغلش. اكتب الأمر.'; }
  };
}
