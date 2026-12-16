/* Arc Log admin: edit exercise names, add new exercises, remove exercises.
   Changes live in Firestore catalog/{id} (read by the app for everyone) and every action is logged in catalog_log.
   Only the admin account can write; the security rules enforce this, the check here just shows a friendly message. */
const ADMINS = ['adv12rocks@gmail.com'];
const V = '13.5.1', FB = `https://www.gstatic.com/firebasejs/${V}/`;
const { initializeApp } = await import(FB + 'firebase-app.js');
const { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut } = await import(FB + 'firebase-auth.js');
const { getFirestore, collection, getDocs, getDoc, doc, setDoc, deleteDoc, addDoc, query, orderBy, limit, serverTimestamp, Timestamp, writeBatch } = await import(FB + 'firebase-firestore.js');
const app = initializeApp({ apiKey: 'AIzaSyAxuXm3UfHDP_QrekR90uvMFIRCcXHHjlw', authDomain: 'arc-log-3f700.firebaseapp.com', projectId: 'arc-log-3f700',
  storageBucket: 'arc-log-3f700.firebasestorage.app', messagingSenderId: '826482147669', appId: '1:826482147669:web:b86752462b01372b062fdc' }, 'arc-admin');
/* the name 'arc-admin' gives this app its own saved login, so logging in or out here never changes the user app on the same phone */
const auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function toast(t, bad) { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast ' + (bad ? 'bad' : 'ok'); d.setAttribute('role', bad ? 'alert' : 'status'); d.textContent = t; if (document.querySelector('.modal')) d.classList.add('up'); document.body.appendChild(d); setTimeout(() => d.remove(), 2800); }
/* phone back button closes an open sheet instead of leaving the admin page */
let popping = false, backing = false;
new MutationObserver(() => { if (backing) return; const n = document.querySelectorAll('.modal').length, inM = history.state && history.state.m;
  if (n && !inM) history.pushState({ m: 1 }, ''); else if (!n && inM && !popping) { backing = true; history.back(); } popping = false; }).observe(document.body, { childList: true });
addEventListener('popstate', () => { if (backing) { backing = false; if (document.querySelector('.modal')) history.pushState({ m: 1 }, ''); return; }
  const ms = document.querySelectorAll('.modal'); if (ms.length) { popping = true; ms[ms.length - 1].remove(); } });

/* the built-in exercise list is read straight out of the app's own code, so both always match */
const src = await (await fetch('app.js?v=68', { cache: 'no-cache' })).text();
const a = src.indexOf('const MUSCLES'), b = src.indexOf('/* end of library */');
const { MUSCLES, LIB: LIB0 } = new Function(src.slice(a, b) + '\nreturn { MUSCLES, LIB };')();
const LIB = LIB0.filter(e => !e.hidden);
const EQUIP = [...new Set(LIB.map(e => e.equip))].sort();
const TYPES = [['wr', 'Weight × Reps (kg aur reps)'], ['r', 'Sirf Reps (bodyweight)'], ['sec', 'Time (seconds)'], ['min', 'Time (minutes)'], ['d', 'Distance (meter)'], ['wd', 'Weight × Distance (kg aur meter)']];
const TLAB = Object.fromEntries(TYPES.map(([k, t]) => [k, t.split(' (')[0]]));
function autoType(e) { const n = e.name.toLowerCase();
  if (n.includes('(seconds)')) return 'sec'; if (n.includes('(minutes)')) return 'min';
  if (n.includes('(meters)')) return e.equip === 'Bodyweight' || e.equip === 'Other' && !/walk|sled/.test(n) ? 'd' : 'wd';
  if (e.equip === 'Bodyweight' && !n.startsWith('weighted')) return 'r'; return 'wr'; }

let CAT = [], LOG = [], tab = 'cl', q = '', mus = 'All', USER = null;
/* merged view: every built-in exercise (with any admin change) plus admin-added ones */
function rows() {
  const byBase = new Map(CAT.filter(d => d.base).map(d => [d.base, d]));
  const out = LIB.map(e => { const d = byBase.get(e.id); const cur = d ? { ...e, name: d.name, muscle: d.muscle, equip: d.equip, k: d.k || autoType(e), steps: d.steps } : { ...e, k: autoType(e) };
    return { ...cur, orig: e, doc: d, status: d ? d.status : null, imgName: e.imgName || e.name }; });
  for (const d of CAT.filter(d => !d.base)) out.push({ id: 'a_' + d.id, name: d.name, muscle: d.muscle, equip: d.equip, k: d.k || 'wr', steps: d.steps, doc: d, status: d.status === 'deleted' ? 'deleted' : 'added', imgName: d.name });
  return out;
}
const hasPhoto = r => !!(window.exPhoto && exPhoto({ name: r.imgName, muscle: r.muscle, id: r.id }));
const thumb = r => { const p = hasPhoto(r) && exPhoto({ name: r.imgName, muscle: r.muscle, id: r.id }); return `<span class="th">${p ? `<img src="${p}" alt="" loading="lazy">` : (window.exImg ? exImg({ id: r.id, name: r.name, muscle: r.muscle }) : '')}</span>`; };

async function load() {
  const [c, l] = await Promise.all([getDocs(collection(db, 'catalog')), getDocs(query(collection(db, 'catalog_log'), orderBy('at', 'desc'), limit(300))).catch(() => null)]);
  CAT = c.docs.map(d => ({ id: d.id, ...d.data() })); LOG = l ? l.docs.map(d => ({ id: d.id, ...d.data() })) : [];
}
const logIt = (action, r, before) => addDoc(collection(db, 'catalog_log'), { action, name: r.name, muscle: r.muscle, equip: r.equip, k: r.k || null, before: before || null, ref: r.ref || null, by: USER.email, at: serverTimestamp() });

function render() {
  $('tabs').hidden = false; $('fab').hidden = tab !== 'ex';
  for (const b of $('tabs').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.t === tab);
  tab === 'ex' ? vEx() : tab === 'cl' ? vCl() : vRec();
}
/* ---------- Clients: who can use the app, and till when ----------
   access/{uid} = { status: pending|active|revoked|rejected, unlimited, expiresAt (Timestamp), plan, name, email, age, gender }
   A new user creates their own "pending" record on first login. Days are counted from the approval moment.
   The Firestore rules let a client read their data only while status is active, and write only till expiresAt. */
const WA_DEFAULT = '916375996245';
let CL = [], CLOG = [], WA = WA_DEFAULT, ctab = 'pending', cq = '', clErr = '';
const tsMs = x => !x ? null : typeof x === 'number' ? x : x.toMillis ? x.toMillis() : x.seconds != null ? x.seconds * 1000 : null;
const DAY = 864e5, now = () => Date.now();
const dt = ms => ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const dtt = ms => ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'abhi';
const ini = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const left = c => c.unlimited ? Infinity : c.exp ? (c.exp - now()) / DAY : -Infinity;
const group = c => c.status === 'deleted' ? 'deleted' : c.status === 'pending' ? 'pending' : c.status === 'active' ? (left(c) > 0 ? 'active' : 'over') : 'band';
const fmtPh = p => /^\+91\d{10}$/.test(p || '') ? '+91 ' + p.slice(3, 8) + ' ' + p.slice(8) : (p || '');
/* same rule as the app: 10-digit Indian numbers get +91; others need + and 8–15 digits */
function normPhone(x) {
  let d = String(x || '').replace(/[\s().-]/g, ''); if (!d) return null;
  const plus = d.startsWith('+'); d = d.replace(/^\+/, ''); if (!/^\d+$/.test(d)) return null;
  if (!plus) { if (d.length === 11 && d[0] === '0') d = d.slice(1); if (d.length === 10) return /^[6-9]/.test(d) ? '+91' + d : null;
    return d.length === 12 && d.startsWith('91') && /^[6-9]/.test(d[2]) ? '+' + d : null; }
  if (d.startsWith('91')) return d.length === 12 && /^[6-9]/.test(d[2]) ? '+' + d : null;
  return d.length >= 8 && d.length <= 15 ? '+' + d : null;
}
const PLANS = [[30, '30 din'], [90, '90 din'], [180, '180 din'], [365, '1 saal'], ['unl', 'Unlimited']];
async function loadCl() {
  clErr = '';
  try {
    const [a, l, c] = await Promise.all([getDocs(collection(db, 'access')), getDocs(query(collection(db, 'access_log'), orderBy('at', 'desc'), limit(200))).catch(() => null), getDoc(doc(db, 'config', 'app')).catch(() => null)]);
    CL = a.docs.map(d => { const x = d.data(); return { id: d.id, ...x, exp: tsMs(x.expiresAt), req: tsMs(x.requestedAt), upd: tsMs(x.updatedAt), del: tsMs(x.deletedAt) }; });
    CLOG = l ? l.docs.map(d => ({ id: d.id, ...d.data() })) : [];
    WA = (c && c.exists() && String(c.data().wa || '')) || WA_DEFAULT;
  } catch (x) { CL = []; clErr = x && x.code === 'permission-denied' ? 'Clients padhne ki permission nahi mili. Firebase console me naye rules publish karo.' : 'Clients load nahi hue. Internet check karke refresh karo.'; }
  const n = CL.filter(c => c.status === 'pending').length; $('pendN').hidden = !n; $('pendN').textContent = n;
}
function dlHtml(c) {
  const g = group(c);
  if (g === 'pending') return `<span class="dl warn">Naya<small>${dt(c.req)}</small></span>`;
  if (g === 'deleted') return `<span class="dl mu">Deleted<small>${dt(c.del || c.upd)}</small></span>`;
  if (g === 'band') return `<span class="dl mu">${c.status === 'rejected' ? 'Reject' : 'Band'}<small>${dt(c.upd)}</small></span>`;
  if (c.unlimited) return '<span class="dl ok">∞<small>Unlimited</small></span>';
  const d = left(c);
  return g === 'over' ? `<span class="dl red">Khatam<small>${dt(c.exp)}</small></span>` : `<span class="dl ${d < 7 ? 'red' : 'ok'}">${Math.ceil(d)} din<small>${dt(c.exp)} tak</small></span>`;
}
function vCl() {
  if (clErr) { main.innerHTML = `<div class="center"><p class="meta" style="max-width:340px">${esc(clErr)}</p><button class="btn alt" type="button" data-reload>↻ Dobara try karo</button></div>`; return; }
  const ws = cq.toLowerCase().split(/\s+/).filter(Boolean), cnt = k => CL.filter(c => group(c) === k).length;
  const list = CL.filter(c => group(c) === ctab && ws.every(w => ((c.name || '') + ' ' + (c.email || '') + ' ' + (c.phone || '')).toLowerCase().includes(w.replace(/^0(?=\d{10}$)/, ''))))
    .sort((a, b) => ctab === 'pending' ? (b.req || 0) - (a.req || 0) : ctab === 'active' ? left(a) - left(b) : ctab === 'over' ? (b.exp || 0) - (a.exp || 0) : ctab === 'deleted' ? (b.del || 0) - (a.del || 0) : (b.upd || 0) - (a.upd || 0));
  const T = [['pending', 'Pending'], ['active', 'Active'], ['over', 'Khatam'], ['band', 'Band'], ['deleted', 'Deleted'], ['log', 'Log']];
  main.innerHTML = `<div class="chips wrap" style="margin-top:14px">${T.map(([k, t]) => `<button type="button" data-ct="${k}" aria-pressed="${k === ctab}">${t}${k !== 'log' ? ` (${cnt(k)})` : ''}</button>`).join('')}</div>
    ${ctab === 'log' ? clLog() : `<div class="tools" style="margin-top:4px"><input class="in" id="cq" type="search" placeholder="Naam, email ya number search karo…" value="${esc(cq)}" autocomplete="off"></div>
    <p class="count">${{ pending: 'Approval ka intezaar kar rahe hain. Tap karke plan chuno.', active: 'Plan chal raha hai. Sabse kam din wale upar. 7 din se kam = laal.', over: 'Plan khatam: ye sirf purani history dekh sakte hain.', band: 'Access band ya request reject. Data safe hai.', deleted: 'Account delete ho chuke hain. Sirf details aur plan ka record bacha hai.' }[ctab]}</p>
    <div class="list">${list.map(c => `<button class="row crow" type="button" data-c="${esc(c.id)}"><span class="av">${esc(ini(c.name || c.email))}</span><span class="sp"><b>${esc(c.name || 'Naam nahi')}</b><span class="meta">${esc(c.email || '')}${c.age ? ' · ' + c.age + ' yrs' : ''}${c.gender ? ' · ' + esc(c.gender) : ''}</span><span class="meta ph">${c.phone ? '📞 ' + esc(fmtPh(c.phone)) : '<span class="noph">Number nahi diya</span>'}</span></span>${dlHtml(c)}</button>`).join('') || '<p class="meta" style="text-align:center;margin:24px 0">Yahan koi nahi hai.</p>'}</div>`}
    <div class="wa-row"><span class="sp"><b style="font-size:14px">Client WhatsApp number</b><span class="meta" style="display:block">${WA ? '+' + esc(WA) : 'Abhi set nahi hai: clients ko WhatsApp button nahi dikhega'}</span></span><button class="btn alt sm" type="button" data-wa>${WA ? 'Badlo' : 'Set karo'}</button></div>`;
  const qi = $('cq'); if (qi) qi.oninput = e => { cq = e.target.value; const pos = e.target.selectionStart; vCl(); const n = $('cq'); n.focus(); n.setSelectionRange(pos, pos); };
}
function clLog() {
  const W = { approve: 'Approve kiya', extend: 'Badhaya', unlimited: 'Unlimited kiya', revoke: 'Band kiya', reject: 'Reject kiya', renew: 'Naya plan diya', resume: 'Wapas chalu kiya', phone: 'Number badla', delete: 'User delete kiya', purge: 'Record hamesha ke liye hataya' };
  return `<div class="log">${CLOG.length ? CLOG.map(l => `<div class="lg"><div class="t">${dtt(tsMs(l.at))} · ${esc(l.by || '')}</div><div class="w"><b>${W[l.action] || esc(l.action)}:</b> ${esc(l.name || l.email || '')}${l.days ? ` <span class="meta">· ${l.days === 'unl' ? 'Unlimited' : l.days + ' din'}</span>` : ''}${l.until ? ` <span class="meta">· ${dt(l.until)} tak</span>` : ''}${l.action === 'phone' && l.phone ? ` <span class="meta">· ${esc(fmtPh(l.phone))}${l.before ? ' (pehle ' + esc(fmtPh(l.before)) + ')' : ''}</span>` : ''}</div></div>`).join('') : '<p class="meta">Abhi koi entry nahi.</p>'}</div>`;
}
function sheet(html) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m); const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); }); return { m, close };
}
/* write access + a log line; days counted from now (new plan) or from the current end date (extend) */
async function setAcc(c, patch, action, extra = {}) {
  await setDoc(doc(db, 'access', c.id), { ...patch, updatedAt: serverTimestamp(), by: USER.email }, { merge: true });
  await addDoc(collection(db, 'access_log'), { uid: c.id, email: c.email || '', name: c.name || '', action, ...extra, by: USER.email, at: serverTimestamp() });
}
const planPatch = (days, from) => days === 'unl' ? { status: 'active', unlimited: true, expiresAt: null, plan: 'Unlimited' }
  : { status: 'active', unlimited: false, expiresAt: Timestamp.fromMillis(from + days * DAY), plan: days + ' din' };
/* plan as a line of text, also for deleted records */
const planLine = c => c.unlimited ? 'Unlimited' : c.plan ? `${esc(c.plan)}${c.exp ? ' · ' + dt(c.exp) + ' tak' : ''}` : c.exp ? dt(c.exp) + ' tak' : 'Koi plan nahi mila';
function delSheet(c) {
  const { m, close } = sheet(`<h2>${esc(c.name || 'Naam nahi')}</h2><p class="meta" style="word-break:break-all">${esc(c.email || '')}${c.age ? ' · ' + c.age + ' yrs' : ''}${c.gender ? ' · ' + esc(c.gender) : ''}</p>
    ${c.phone ? `<div class="phrow"><span class="sp"><b>📞 ${esc(fmtPh(c.phone))}</b></span><a class="btn alt sm" href="tel:${esc(c.phone)}">Call</a><a class="btn sm wa" href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
    <div class="info">🗑 <b>${c.deletedBy === 'admin' ? 'Admin ne user delete kiya' : 'Client ne khud account delete kiya'}</b> · ${dtt(c.del || c.upd)}<br>
      Plan: ${planLine(c)}${tsMs(c.approvedAt) ? '<br>Approve hua tha: ' + dt(tsMs(c.approvedAt)) : ''}${c.req ? '<br>Signup: ' + dt(c.req) : ''}<br><span class="meta">Workout data mit chuka hai. Sirf ye record bacha hai.</span></div>
    <button class="btn red" type="button" data-purge style="width:100%;margin-top:8px">Hamesha ke liye hatao</button>
    <button class="btn alt" type="button" data-x style="width:100%;margin-top:8px">Wapas</button>`);
  m.addEventListener('click', e => { if (!e.target.closest('[data-purge]')) return; close();
    confirmAcc(`${c.name || 'Is client'} ka record hamesha ke liye hatana hai?`, 'Naam, number aur plan ka record bhi mit jayega. Ye wapas nahi aayega.', 'Haan, hatao', async () => {
      try { await deleteDoc(doc(db, 'access', c.id)); await addDoc(collection(db, 'access_log'), { uid: c.id, email: c.email || '', name: c.name || '', action: 'purge', by: USER.email, at: serverTimestamp() });
        toast('Record hata diya'); await loadCl(); render(); } catch (x) { toast('Kaam nahi hua. Dobara try karo.', true); } }); });
}
/* admin removes a client whose plan is over or whose access is off: their workout data goes, the record moves to Deleted */
async function adminDelete(c) {
  const refs = [doc(db, 'users', c.id)];
  for (const col of ['workouts', 'runs']) (await getDocs(collection(db, 'users', c.id, col))).docs.forEach(d => refs.push(d.ref));
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
  await setAcc(c, { status: 'deleted', deletedAt: serverTimestamp(), deletedBy: 'admin' }, 'delete', { items: refs.length - 1 });
}
function clSheet(c) {
  if (group(c) === 'deleted') return delSheet(c);
  const g = group(c), extendable = g === 'active' && !c.unlimited;
  const head = `<h2>${esc(c.name || 'Naam nahi')}</h2><p class="meta" style="word-break:break-all">${esc(c.email || '')}${c.age ? ' · ' + c.age + ' yrs' : ''}${c.gender ? ' · ' + esc(c.gender) : ''}</p>
    ${c.phone ? `<div class="phrow"><span class="sp"><b>📞 ${esc(fmtPh(c.phone))}</b></span><a class="btn alt sm" href="tel:${esc(c.phone)}">Call</a><a class="btn sm wa" href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a><button class="ic" type="button" data-ph aria-label="Number badlo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/></svg></button></div>`
      : '<div class="phrow"><span class="sp meta noph">Mobile number nahi diya</span><button class="btn alt sm" type="button" data-ph>+ Number daalo</button></div>'}
    <div class="info">${g === 'pending' ? `Request: ${dtt(c.req)}<br>Plan chuno. Din aaj se ginne shuru honge.`
      : g === 'active' ? (c.unlimited ? 'Unlimited plan chal raha hai.' : `<b>${Math.ceil(left(c))} din baaki</b> · ${dt(c.exp)} tak`)
      : g === 'over' ? `Plan ${dt(c.exp)} ko khatam hua. Abhi sirf history dekh sakte hain.`
      : `${c.status === 'rejected' ? 'Request reject ki thi' : 'Access band kiya tha'} (${dt(c.upd)}).`}
      ${c.session && c.session.dev ? `<br><span class="meta">📱 Login: ${esc(c.session.dev)}${tsMs(c.session.at) ? ' · ' + dtt(tsMs(c.session.at)) : ''}</span>` : ''}</div>`;
  const title = g === 'pending' ? 'Plan chuno' : extendable ? 'Plan badhao (abhi ke end date ke baad din judenge)' : g === 'active' ? 'Naya plan (aaj se)' : 'Naya plan (aaj se)';
  const chips = (extendable ? PLANS.filter(p => p[0] !== 'unl').map(([d, t]) => [d, '+' + t]) : g === 'active' ? PLANS.filter(p => p[0] !== 'unl') : PLANS);
  const resumable = g === 'band' && (c.unlimited || (c.exp && c.exp > now()));
  const { m, close } = sheet(`${head}
    <p class="sec-h">${title}</p>
    <div class="pchips">${chips.map(([d, t]) => `<button type="button" data-d="${d}" aria-pressed="false">${t}</button>`).join('')}</div>
    <div class="cday"><input class="in" id="cD" type="number" inputmode="numeric" min="1" max="3650" step="1" placeholder="Apne din"><span class="meta">din (1–3650)</span></div>
    <p class="err" id="cErr" role="alert"></p>
    <button class="btn" type="button" data-go style="width:100%;margin-top:8px">${g === 'pending' ? 'Approve karo' : extendable ? 'Plan badhao' : 'Plan do'}</button>
    ${extendable ? '<button class="btn alt" type="button" data-unl style="width:100%;margin-top:8px">∞ Unlimited kar do</button>' : ''}
    ${resumable ? `<button class="btn alt" type="button" data-resume style="width:100%;margin-top:8px">↺ Pehle wala plan wapas chalu karo${c.unlimited ? ' (Unlimited)' : ` (${Math.ceil(left(c))} din baaki)`}</button>` : ''}
    ${g === 'pending' ? '<button class="btn red" type="button" data-rej style="width:100%;margin-top:8px">Reject karo</button>' : g !== 'band' ? '<button class="btn red" type="button" data-rev style="width:100%;margin-top:8px">🔒 Access band karo</button>' : ''}
    ${g === 'over' || g === 'band' ? '<button class="btn red" type="button" data-udel style="width:100%;margin-top:8px">🗑 User delete karo</button>' : ''}
    <button class="btn alt" type="button" data-x style="width:100%;margin-top:8px">Wapas</button>`);
  let pick = null; const err = t => { $('cErr').textContent = t; };
  m.addEventListener('input', e => { if (e.target.id === 'cD') { pick = null; m.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', 'false')); err(''); } });
  const busy = on => m.querySelectorAll('button').forEach(b => b.disabled = on);
  const run = async (fn, okMsg) => { busy(true); try { await fn(); close(); toast(okMsg); await loadCl(); render(); } catch (x) { busy(false); err(x && x.code === 'permission-denied' ? 'Permission nahi mili. Admin account se login ho? Rules publish hue?' : 'Save nahi hua. Internet check karke dobara try karo.'); } };
  m.addEventListener('click', e => {
    if (e.target.closest('[data-ph]')) { close(); return phSheet(c); }
    if (e.target.closest('[data-udel]')) { close(); return confirmAcc(`${c.name || 'Is client'} ko delete karna hai?`,
      'Iska saara workout data hamesha ke liye mit jayega aur app nahi khulegi. Naam, number aur plan ka record Deleted list me rahega.', 'Haan, delete karo',
      async () => { try { await adminDelete(c); toast(`${c.name || 'Client'} delete ho gaya`); ctab = 'deleted'; await loadCl(); render(); }
        catch (x) { toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Delete nahi hua. Internet check karke dobara try karo.', true); } }); }
    const d = e.target.closest('[data-d]');
    if (d) { pick = d.dataset.d === 'unl' ? 'unl' : +d.dataset.d; $('cD').value = ''; err(''); m.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', b === d)); return; }
    if (e.target.closest('[data-go]')) {
      let days = pick; const typed = $('cD').value.trim();
      if (days == null && typed) { if (!/^\d{1,4}$/.test(typed) || +typed < 1 || +typed > 3650) return err('Din 1 se 3650 ke beech likho.'); days = +typed; }
      if (days == null) return err('Pehle plan chuno ya din likho.');
      const from = extendable ? Math.max(c.exp || 0, now()) : now(), patch = planPatch(days, from);
      if (g === 'pending' || !c.approvedAt) patch.approvedAt = serverTimestamp();
      const until = days === 'unl' ? null : from + days * DAY, act = g === 'pending' ? 'approve' : extendable ? 'extend' : 'renew';
      return run(() => setAcc(c, patch, act, { days, until }), `${c.name || 'Client'}: ${days === 'unl' ? 'Unlimited' : dt(until) + ' tak'} ✓`);
    }
    if (e.target.closest('[data-unl]')) return run(() => setAcc(c, planPatch('unl'), 'unlimited', { days: 'unl' }), `${c.name || 'Client'}: Unlimited ✓`);
    if (e.target.closest('[data-resume]')) return run(() => setAcc(c, { status: 'active' }, 'resume', { until: c.unlimited ? null : c.exp }), 'Wapas chalu ho gaya ✓');
    const rv = e.target.closest('[data-rev],[data-rej]');
    if (rv) { const rej = rv.hasAttribute('data-rej');
      close(); return confirmAcc(rej ? `${c.name || 'Is client'} ki request reject karni hai?` : `${c.name || 'Is client'} ka access abhi band karna hai?`,
        rej ? 'App nahi khulegi. Baad me chaho to plan de sakte ho.' : 'App turant band ho jayegi. Data mitega nahi, baad me wapas chalu kar sakte ho.', rej ? 'Haan, reject' : 'Haan, band karo',
        async () => { try { await setAcc(c, { status: rej ? 'rejected' : 'revoked' }, rej ? 'reject' : 'revoke'); toast(rej ? 'Reject kar diya' : 'Access band kar diya'); await loadCl(); render(); } catch (x) { toast('Kaam nahi hua. Dobara try karo.', true); } }); }
  });
}
/* admin adds or changes a client's number; phoneAt makes the client's app take it into their profile */
function phSheet(c) {
  const { m, close } = sheet(`<h2>${c.phone ? 'Number badlo' : 'Number daalo'}</h2><p class="meta">${esc(c.name || c.email || '')}</p>
    <label class="l" for="phN">Mobile number</label><input class="in" id="phN" type="tel" inputmode="tel" autocomplete="off" maxlength="16" placeholder="98765 43210" value="${esc(fmtPh(c.phone || ''))}">
    <p class="hint">10 digit number par +91 apne aap lag jayega. Doosre desh ka number + ke saath likho.</p>
    <p class="err" id="phErr" role="alert"></p>
    <div class="two" style="margin-top:10px"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
  const inp = $('phN'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  m.oninput = () => { $('phErr').textContent = ''; inp.classList.remove('bad'); };
  m.addEventListener('click', async e => { const ok = e.target.closest('[data-ok]'); if (!ok) return;
    const ph = normPhone(inp.value);
    if (!ph) { $('phErr').textContent = 'Mobile number sahi likho (10 digit, jaise 98765 43210).'; inp.classList.add('bad'); inp.focus(); return; }
    if (ph === c.phone) return close();
    ok.disabled = true;
    try { await setAcc(c, { phone: ph, phoneAt: Date.now(), phoneBy: USER.email }, 'phone', { phone: ph, before: c.phone || null });
      close(); toast(`${c.name || 'Client'}: ${fmtPh(ph)} ✓`); await loadCl(); render(); }
    catch (x) { ok.disabled = false; $('phErr').textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili. Admin account se login ho?' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
function confirmAcc(title, text, yes, onYes) {
  const { m, close } = sheet(`<h2>${esc(title)}</h2><p class="meta">${esc(text)}</p><div class="two" style="margin-top:14px"><button class="btn alt" type="button" data-x>Nahi</button><button class="btn red" type="button" data-ok>${esc(yes)}</button></div>`);
  m.addEventListener('click', async e => { if (e.target.closest('[data-ok]')) { close(); await onYes(); } });
}
function waSheet() {
  const { m, close } = sheet(`<h2>Client WhatsApp number</h2><p class="meta">Pending, band ya plan khatam hone par clients ko isi number ka WhatsApp button dikhega.</p>
    <label class="l" for="waN">Number (country code ke saath, jaise +91 98765 43210)</label><input class="in" id="waN" type="tel" inputmode="tel" maxlength="20" value="${WA ? '+' + esc(WA) : ''}" placeholder="+91 98765 43210">
    <p class="err" id="waErr" role="alert"></p><div class="two" style="margin-top:10px"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
  $('waN').focus(); m.oninput = () => { $('waErr').textContent = ''; };
  m.addEventListener('click', async e => { const ok = e.target.closest('[data-ok]'); if (!ok) return;
    let n = $('waN').value.replace(/[\s()-]/g, '');
    if (n && !/^\+?\d+$/.test(n)) return $('waErr').textContent = 'Sirf number likho.';
    n = n.replace(/^\+/, ''); if (n.length === 10) n = '91' + n;
    if (n && (n.length < 11 || n.length > 15)) return $('waErr').textContent = 'Number sahi nahi lag raha. 10 digit ka mobile number likho.';
    ok.disabled = true;
    try { await setDoc(doc(db, 'config', 'app'), { wa: n }, { merge: true }); WA = n || WA_DEFAULT; close(); toast(n ? 'Number save ho gaya ✓' : 'Default number wapas laga diya'); render(); }
    catch (x) { ok.disabled = false; $('waErr').textContent = 'Save nahi hua. Rules publish hue? Internet check karo.'; } });
}
function vEx() {
  const all = rows(), ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = all.filter(r => (mus === 'All' || r.muscle === mus) && ws.every(w => (r.name + ' ' + r.equip).toLowerCase().includes(w)))
    .sort((x, y) => (y.status === 'added') - (x.status === 'added') || x.name.localeCompare(y.name));
  main.innerHTML = `<div class="tools"><input class="in" id="q" type="search" placeholder="Exercise search karo…" value="${esc(q)}" autocomplete="off"></div>
    <div class="chips">${['All', ...MUSCLES].map(m => `<button type="button" data-m="${m}" aria-pressed="${m === mus}">${m === 'All' ? 'Sab' : m}</button>`).join('')}</div>
    <p class="count">${list.length} exercises · ${all.filter(r => r.status === 'added').length} naye · ${all.filter(r => r.status === 'edited').length} badle · ${all.filter(r => r.status === 'deleted').length} hataye</p>
    <div class="list">${list.slice(0, 400).map(r => `<div class="row ${r.status === 'deleted' ? 'gone' : ''}">${thumb(r)}<span class="sp"><b>${esc(r.name)}</b>
      <span class="meta">${esc(r.muscle)} · ${esc(r.equip)} · ${TLAB[r.k] || ''}${r.status === 'added' ? '<span class="badge b-add">NAYA</span>' : ''}${r.status === 'edited' ? '<span class="badge b-edit">BADLA</span>' : ''}${r.status === 'deleted' ? '<span class="badge b-del">HATAYA</span>' : ''}${!hasPhoto(r) && r.status !== 'deleted' ? '<span class="badge b-img">DEFAULT IMAGE</span>' : ''}</span></span>
      <span class="acts">${r.status === 'deleted' ? `<button class="ic res" type="button" data-res="${r.id}" aria-label="${esc(r.name)} wapas lao"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>`
        : `<button class="ic" type="button" data-edit="${r.id}" aria-label="${esc(r.name)} edit karo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/></svg></button><button class="ic del" type="button" data-del="${r.id}" aria-label="${esc(r.name)} hatao"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>`}</span></div>`).join('')}</div>`;
  $('q').oninput = e => { q = e.target.value; const pos = e.target.selectionStart; vEx(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); };
}
function vRec() {
  const all = rows(), added = all.filter(r => r.status === 'added');
  const when = t => t && t.toDate ? t.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'abhi';
  const word = { add: 'Nayi exercise jodi', edit: 'Badli', delete: 'Hatayi', restore: 'Wapas layi' };
  main.innerHTML = `<div class="sum"><div><b>${added.length}</b><span>Naye</span></div><div><b>${all.filter(r => r.status === 'edited').length}</b><span>Badle</span></div><div><b>${all.filter(r => r.status === 'deleted').length}</b><span>Hataye</span></div><div><b>${added.filter(r => !hasPhoto(r)).length}</b><span>Image baaki</span></div></div>
    ${added.length ? `<p class="count" style="margin-top:14px">Admin se jodi gayi exercises</p><div class="list">${added.map(r => `<div class="row">${thumb(r)}<span class="sp"><b>${esc(r.name)}</b><span class="meta">${esc(r.muscle)} · ${esc(r.equip)} · ${TLAB[r.k]}${hasPhoto(r) ? '' : '<span class="badge b-img">IMAGE BAAKI</span>'}</span></span></div>`).join('')}</div>` : ''}
    <p class="count" style="margin-top:14px">Saare badlav (naye upar)</p>
    <div class="log">${LOG.length ? LOG.map(l => `<div class="lg"><div class="t">${when(l.at)} · ${esc(l.by || '')}</div><div class="w"><b>${word[l.action] || esc(l.action)}:</b> ${esc(l.name)}${l.before && l.before.name && l.before.name !== l.name ? ` <span class="meta">(pehle: ${esc(l.before.name)})</span>` : ''} <span class="meta">· ${esc(l.muscle || '')} · ${esc(l.equip || '')}</span></div></div>`).join('') : '<p class="meta">Abhi koi badlav nahi.</p>'}</div>`;
}

function form(r) {
  const isNew = !r, cur = r || { name: '', muscle: mus === 'All' ? 'Chest' : mus, equip: 'Barbell', k: 'wr', steps: [] };
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="fT"><h2 id="fT">${isNew ? 'Nayi exercise' : 'Exercise edit karo'}</h2>
    ${!isNew && r.orig && r.orig.name !== r.name ? `<p class="meta">Asli naam: ${esc(r.orig.name)}</p>` : ''}
    <label class="l" for="fN">Naam <i>*</i></label><input class="in" id="fN" maxlength="60" value="${esc(cur.name)}" autocomplete="off" placeholder="Jaise: Incline Cable Fly">
    <div class="two"><div><label class="l" for="fM">Body part <i>*</i></label><select class="in" id="fM">${MUSCLES.map(x => `<option ${x === cur.muscle ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div><label class="l" for="fE">Equipment <i>*</i></label><select class="in" id="fE">${EQUIP.map(x => `<option ${x === cur.equip ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
    <label class="l" for="fK">Set kaise likhe jaayenge <i>*</i></label><select class="in" id="fK">${TYPES.map(([k, t]) => `<option value="${k}" ${k === cur.k ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label class="l" for="fS">Kaise karein (steps)</label><textarea class="in" id="fS" placeholder="Har line me ek step likho">${esc((cur.steps || []).join('\n'))}</textarea>
    <p class="hint">Khaali chhodoge to app apne aap steps dikhayegi (jahan available hain).</p>
    <p class="err" id="fErr" role="alert"></p>
    <div class="two" style="margin-top:10px"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>${isNew ? 'Jodo' : 'Save karo'}</button></div></div>`;
  document.body.appendChild(m); $('fN').focus();
  m.oninput = () => { $('fErr').textContent = ''; $('fN').classList.remove('bad'); };
  const close = () => m.remove();
  m.onclick = async e => {
    if (e.target === m || e.target.closest('[data-x]')) return close();
    if (!e.target.closest('[data-ok]')) return;
    const name = $('fN').value.trim().replace(/\s+/g, ' '), muscle = $('fM').value, equip = $('fE').value, k = $('fK').value,
      steps = $('fS').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10).map(s => s.slice(0, 200));
    const err = t => { $('fErr').textContent = t; $('fN').classList.toggle('bad', /naam/i.test(t)); };
    if (name.length < 2) return err('Naam kam se kam 2 akshar ka likho.');
    if (rows().some(x => x.status !== 'deleted' && x.name.toLowerCase() === name.toLowerCase() && (!r || x.id !== r.id))) return err('Is naam ki exercise pehle se hai.');
    const btn = e.target.closest('[data-ok]'); btn.disabled = true;
    try {
      if (isNew) { const ref = doc(collection(db, 'catalog'));
        await setDoc(ref, { name, muscle, equip, k, steps, status: 'added', at: serverTimestamp(), by: USER.email });
        await logIt('add', { name, muscle, equip, k, ref: ref.id }); toast(`"${name}" jud gayi. App me default image ke saath dikhegi.`);
      } else if (r.orig) { const ref = doc(db, 'catalog', 'b_' + r.orig.id), same = name === r.orig.name && muscle === r.orig.muscle && equip === r.orig.equip && k === autoType(r.orig) && !steps.length;
        if (same) await deleteDoc(ref); else await setDoc(ref, { base: r.orig.id, name, muscle, equip, k, steps, status: 'edited', at: serverTimestamp(), by: USER.email });
        await logIt('edit', { name, muscle, equip, k, ref: r.orig.id }, { name: r.name, muscle: r.muscle, equip: r.equip }); toast('Save ho gaya ✓');
      } else { await setDoc(doc(db, 'catalog', r.doc.id), { name, muscle, equip, k, steps, at: serverTimestamp() }, { merge: true });
        await logIt('edit', { name, muscle, equip, k, ref: r.doc.id }, { name: r.name, muscle: r.muscle, equip: r.equip }); toast('Save ho gaya ✓'); }
      close(); await load(); render();
    } catch (x) { btn.disabled = false; err(x && x.code === 'permission-denied' ? 'Is account ko badlav ki permission nahi hai.' : 'Save nahi hua. Internet check karke dobara try karo.'); }
  };
}
function confirmBox(text, yes, onYes) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="sheet"><h2>${esc(text)}</h2><p class="meta">Purane workouts me ye exercise naam ke saath dikhti rahegi, bas nayi list me nahi aayegi.</p><div class="two" style="margin-top:14px"><button class="btn alt" type="button" data-x>Nahi</button><button class="btn red" type="button" data-ok>${yes}</button></div></div>`;
  document.body.appendChild(m);
  m.onclick = async e => { if (e.target === m || e.target.closest('[data-x]')) return m.remove(); if (e.target.closest('[data-ok]')) { m.remove(); await onYes(); } };
}
main.addEventListener('click', async e => {
  if (tab === 'cl') { const t = e.target.closest('[data-ct]'); if (t) { ctab = t.dataset.ct; return vCl(); }
    const r = e.target.closest('[data-c]'); if (r) { const c = CL.find(x => x.id === r.dataset.c); if (c) clSheet(c); return; }
    if (e.target.closest('[data-wa]')) return waSheet();
    if (e.target.closest('[data-reload]')) { await loadCl(); return render(); }
    return; }
  const c = e.target.closest('[data-m]'); if (c) { mus = c.dataset.m; return vEx(); }
  const ed = e.target.closest('[data-edit]'), de = e.target.closest('[data-del]'), re = e.target.closest('[data-res]');
  const r = (ed || de || re) && rows().find(x => x.id === (ed || de || re).dataset[ed ? 'edit' : de ? 'del' : 'res']); if (!r) return;
  if (ed) return form(r);
  try {
    if (de) return confirmBox(`"${r.name}" hatani hai?`, 'Haan, hatao', async () => {
      const id = r.orig ? 'b_' + r.orig.id : r.doc.id;
      await setDoc(doc(db, 'catalog', id), r.orig ? { base: r.orig.id, name: r.name, muscle: r.muscle, equip: r.equip, k: r.k, steps: r.steps || [], status: 'deleted', prev: r.status || null, at: serverTimestamp(), by: USER.email } : { status: 'deleted', at: serverTimestamp() }, { merge: true });
      await logIt('delete', r); toast(`"${r.name}" hata di`); await load(); render(); });
    if (re) { const id = r.orig ? 'b_' + r.orig.id : r.doc.id;
      if (r.orig && !r.doc.prev) await deleteDoc(doc(db, 'catalog', id)); else await setDoc(doc(db, 'catalog', id), { status: r.orig ? 'edited' : 'added', at: serverTimestamp() }, { merge: true });
      await logIt('restore', r); toast(`"${r.name}" wapas aa gayi`); await load(); render(); }
  } catch (x) { toast(x && x.code === 'permission-denied' ? 'Is account ko badlav ki permission nahi hai.' : 'Kaam nahi hua. Dobara try karo.', true); }
});
$('tabs').onclick = async e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; if (tab === 'cl') await loadCl(); render(); scrollTo(0, 0); };
$('fab').onclick = () => form(null);
$('out').onclick = () => signOut(auth);
/* ↻ refresh: fetch clients, log and exercise changes again */
let refreshing = false;
async function refresh(quiet) {
  if (refreshing || !USER || !ADMINS.includes((USER.email || '').toLowerCase())) return; refreshing = true;
  const b = $('refresh'); b.disabled = true; b.classList.add('turn');
  try { await Promise.all([load(), loadCl()]); if (!document.querySelector('.modal')) render(); if (!quiet) toast('Naya data aa gaya ✓'); }
  catch (x) { if (!quiet) toast('Refresh nahi hua. Internet check karo.', true); }
  b.disabled = false; b.classList.remove('turn'); refreshing = false;
}
$('refresh').onclick = () => refresh(false);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !document.querySelector('.modal')) refresh(true); });
/* ---------- install as its own app (admin/ has its own manifest and icon) ---------- */
let instP = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const instShow = () => { $('inst').hidden = standalone(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instP = e; instShow(); });
addEventListener('appinstalled', () => { instP = null; $('inst').hidden = true; toast('Admin app install ho gayi ✓'); });
instShow();
$('inst').onclick = async () => {
  if (instP) { const p = instP; instP = null; p.prompt(); try { await p.userChoice; } catch (x) { } instShow(); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const { m } = sheet(`<h2>Admin app install karo</h2><p class="meta">Ye Arc Log app se alag, apne icon ke saath install hogi.</p>
    ${ios ? '<ol class="steps"><li>Ye page <b>Safari</b> me kholo.</li><li>Neeche <b>Share</b> button (⬆) dabao.</li><li><b>Add to Home Screen</b> chuno, phir <b>Add</b>.</li></ol>'
      : '<ol class="steps"><li>Ye page <b>Chrome</b> me kholo.</li><li>Upar ⋮ menu dabao.</li><li><b>Install app</b> (ya <b>Add to Home screen</b>) chuno.</li></ol>'}
    <button class="btn alt" type="button" data-x style="width:100%;margin-top:14px">Theek hai</button>`);
};
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(window.ADMIN_SW || 'sw.js').catch(() => { });

function loginView(msg) {
  $('tabs').hidden = true; $('fab').hidden = true; $('out').hidden = !USER; $('refresh').hidden = true; $('who').textContent = USER ? USER.email : '';
  main.innerHTML = `<div class="center"><p style="font-size:20px;font-weight:800;margin:0">Admin login</p><p class="meta" style="max-width:320px">${msg || 'Clients aur exercises sambhalne ke liye admin Google account se login karo.'}</p>
    ${USER ? '' : '<button class="btn" id="g" type="button">Google se login karo</button>'}</div>`;
  const g = $('g'); if (g) g.onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(x => { if (x && /popup/.test(x.code || '')) signInWithRedirect(auth, new GoogleAuthProvider()); else toast('Login nahi hua. Dobara try karo.', true); });
}
onAuthStateChanged(auth, async u => {
  USER = u;
  if (!u) return loginView();
  $('who').textContent = u.email; $('out').hidden = false;
  if (!ADMINS.includes((u.email || '').toLowerCase())) return loginView('Ye account admin nahi hai. Admin account se login karo.');
  main.innerHTML = '<div class="center"><div class="spin"></div></div>';
  try { await Promise.all([load(), loadCl()]); $('refresh').hidden = false; render(); } catch (x) { loginView('Data load nahi hua. Internet check karke page refresh karo.'); }
});
