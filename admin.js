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
/* each sheet adds a history entry ({m:1}); a client page is {pg:'c', id, sec}. Back closes the top sheet, then leaves the client page */
let popping = false, backing = false;
const modals = () => document.querySelectorAll('.modal');
new MutationObserver(() => { if (backing) return; const n = modals().length, inM = history.state && history.state.m;
  if (n && !inM) history.pushState({ ...(history.state || {}), m: 1 }, ''); else if (!n && inM && !popping) { backing = true; history.back(); } popping = false; }).observe(document.body, { childList: true });
addEventListener('popstate', e => {
  if (backing) { backing = false; if (modals().length) history.pushState({ ...(history.state || {}), m: 1 }, ''); return; }
  const ms = modals(); if (ms.length) { popping = true; ms[ms.length - 1].remove(); return; }
  routeFromState(e.state);
});
function routeFromState(st) {
  st = st || {};
  const want = st.pg === 'c' && CL.some(c => c.id === st.id) ? { id: st.id, sec: st.sec } : null;
  const was = PAGE; PAGE = want; if (!USER) return; render(); if (!was || !want || was.id !== want.id) scrollTo(0, 0);
}

/* the built-in exercise list is read straight out of the app's own code, so both always match */
const src = await (await fetch('app.js?v=95', { cache: 'no-cache' })).text();
const a = src.indexOf('const MUSCLES'), b = src.indexOf('/* end of library */');
const { MUSCLES, LIB: LIB0 } = new Function(src.slice(a, b) + '\nreturn { MUSCLES, LIB };')();
const LIB = LIB0.filter(e => !e.hidden);
const EQUIP = [...new Set(LIB.map(e => e.equip))].sort();
const TYPES = [['wr', 'Weight × Reps (kg aur reps)'], ['r', 'Sirf Reps (bodyweight)'], ['sec', 'Time (seconds)'], ['min', 'Time (minutes)'], ['d', 'Distance (meter)'], ['wd', 'Weight × Distance (kg aur meter)'], ['kt', 'Run (km aur time)']];
const TLAB = Object.fromEntries(TYPES.map(([k, t]) => [k, t.split(' (')[0]]));
function autoType(e) { if (e.k) return e.k; if (e.muscle === 'Running') return 'kt'; const n = e.name.toLowerCase();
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
  document.body.classList.toggle('on-page', !!PAGE);
  const navT = tab === 'ex' || tab === 'rec' ? 'more' : tab, fab = $('fab');
  $('tabs').hidden = !!PAGE; fab.hidden = !!PAGE || !(tab === 'ex' || tab === 'pay'); fab.textContent = tab === 'pay' ? '+ Payment' : '+ Nayi exercise';
  for (const b of $('tabs').querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.t === navT ? 'page' : 'false');
  if (PAGE) return vClient();
  tab === 'ex' ? vEx() : tab === 'cl' ? vCl() : tab === 'pay' ? vPay() : tab === 'more' ? vMore() : vRec();
}
/* ---------- Clients: who can use the app, and till when ----------
   access/{uid} = { status: pending|active|revoked|rejected|deleted, unlimited, expiresAt, planFrom, plan, name, email, age, gender, phone, session }
   admin_notes/{uid} = { name }  the admin's own name for a client (only the admin can read or change it)
   A new user creates their own "pending" record on first login. Days are counted from the approval moment.
   The Firestore rules let a client read their data only while status is active, and write only till expiresAt. */
const WA_DEFAULT = '916375996245';
let CL = [], CLOG = [], NOTES = new Map(), WA = WA_DEFAULT, ctab = 'pending', cq = '', clErr = '', PAGE = null;
const WCACHE = new Map();   /* uid → { ws, runs, custom } workouts read for the client page */
const tsMs = x => !x ? null : typeof x === 'number' ? x : x.toMillis ? x.toMillis() : x.seconds != null ? x.seconds * 1000 : null;
const DAY = 864e5, now = () => Date.now();
const dt = ms => ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const dts = ms => ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
const dtt = ms => ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'abhi';
const ini = n => String(n || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map(w => [...w][0]).join('').toUpperCase() || '?';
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
/* the admin's name for a client comes first; the name the client typed is shown small under it */
const adminName = c => (NOTES.get(c.id) || {}).name || '';
const dispName = c => adminName(c) || c.name || c.email || 'Naam nahi';
const ownName = c => adminName(c) && c.name && c.name !== adminName(c) ? c.name : '';
const STATUS = { pending: ['Approval baaki', 'st-pend'], active: ['Plan chal raha', 'st-on'], over: ['Plan khatam', 'st-over'], band: ['Band', 'st-off'], deleted: ['Deleted', 'st-del'] };
const svg = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: svg('<path d="M15 5l-7 7 7 7"/>', 2.4), call: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', 2),
  edit: svg('<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/>'), chev: svg('<path d="M9 5l7 7-7 7"/>', 2.4), search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3z"/></svg>'
};
async function loadCl() {
  clErr = '';
  try {
    const [a, l, c, n] = await Promise.all([getDocs(collection(db, 'access')), getDocs(query(collection(db, 'access_log'), orderBy('at', 'desc'), limit(300))).catch(() => null),
      getDoc(doc(db, 'config', 'app')).catch(() => null), getDocs(collection(db, 'admin_notes')).catch(() => null), loadPT().catch(() => { PTM = new Map(); }), loadPay()]);
    CL = a.docs.map(d => { const x = d.data(); return { id: d.id, ...x, exp: tsMs(x.expiresAt), req: tsMs(x.requestedAt), upd: tsMs(x.updatedAt), del: tsMs(x.deletedAt), from: tsMs(x.planFrom) || tsMs(x.approvedAt) }; });
    CLOG = l ? l.docs.map(d => ({ id: d.id, ...d.data() })) : [];
    WA = (c && c.exists() && String(c.data().wa || '')) || WA_DEFAULT;
    NOTES = new Map(n ? n.docs.map(d => [d.id, d.data()]) : []);
  } catch (x) { CL = []; clErr = x && x.code === 'permission-denied' ? 'Clients padhne ki permission nahi mili. Firebase console me naye rules publish karo.' : 'Clients load nahi hue. Internet check karke ↻ dabao.'; }
  freezeNames();
  const p = CL.filter(c => c.status === 'pending').length, b = $('pendN'); if (b) { b.hidden = !p; b.textContent = p; }
}
/* the plan as a strip: how much of it is used up, and what to say about it */
function runway(c) {
  const g = group(c);
  if (g === 'pending') return { pct: 0, tone: 'pend', big: 'Naya', small: 'approval baaki' };
  if (g === 'deleted') return { pct: 0, tone: 'del', big: '—', small: 'deleted' };
  if (g === 'band') return { pct: 0, tone: 'off', big: c.status === 'rejected' ? 'Reject' : 'Band', small: dts(c.upd) };
  if (c.unlimited) return { pct: 100, tone: 'unl', big: '∞', small: 'unlimited' };
  if (g === 'over') return { pct: 100, tone: 'over', big: 'Khatam', small: dts(c.exp) };
  const d = left(c), from = c.from && c.from < c.exp ? c.from : c.exp - 30 * DAY, pct = Math.min(100, Math.max(2, (now() - from) / (c.exp - from) * 100));
  return { pct, tone: d < 7 ? 'soon' : 'on', big: Math.ceil(d) + ' din', small: dts(c.exp) + ' tak', used: Math.max(0, Math.floor((now() - from) / DAY)), total: Math.round((c.exp - from) / DAY) };
}
/* the bar shows what is LEFT of the plan (full = just started, empty = ends today) */
const railHtml = () => '';   /* v86: no plan bar on cards or the client page (owner's choice); days left are shown as text */

/* ---------- Payments: what each client paid ----------
   payments/{id} = { uid, name, amount (whole ₹), mode: 'upi' | 'cash', date: 'YYYY-MM-DD', note, at, by }. Only the admin can read or write them. */
let PAY = [], payErr = '', payMonth = null;
async function loadPay() {
  try { const s = await getDocs(collection(db, 'payments')); payErr = '';
    PAY = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.uid && /^\d{4}-\d\d-\d\d$/.test(p.date || '')).sort((a, b) => b.date.localeCompare(a.date) || (tsMs(b.at) || 0) - (tsMs(a.at) || 0)); }
  catch (x) { PAY = []; payErr = x && x.code === 'permission-denied' ? 'Payments padhne ki permission nahi mili. Firebase me naye rules publish karo.' : 'Payments load nahi hue. Internet check karke ↻ dabao.'; }
}
const rs = n => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
const rsK = n => { n = Math.round(+n || 0); return n >= 100000 ? '₹' + (Math.round(n / 10000) / 10) + 'L' : n >= 10000 ? '₹' + (Math.round(n / 100) / 10) + 'k' : rs(n); };
const payOf = c => PAY.filter(p => p.uid === c.id);
const pdate = ymd => new Date(ymd + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const pday = ymd => new Date(ymd + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const payWho = p => { const c = CL.find(x => x.id === p.uid); return c ? dispName(c) : (p.name || 'Client'); };
const MODE = { upi: 'UPI', cash: 'Cash' };
const monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthSum = key => PAY.filter(p => p.date.startsWith(key)).reduce((a, p) => a + (+p.amount || 0), 0);
const payRow = (p, showWho) => `<button class="prow" type="button" data-pay="${esc(p.id)}">${showWho ? `<span class="av sm">${esc(ini(payWho(p)))}</span>` : `<span class="pd"><b>${new Date(p.date + 'T00:00:00').getDate()}</b><small>${new Date(p.date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short' })}</small></span>`}
  <span class="sp"><b>${showWho ? esc(payWho(p)) : esc(p.note || 'Payment')}</b><span class="meta">${showWho ? esc(p.note || '') : pdate(p.date)}</span></span>
  <span class="pamt"><b>${rs(p.amount)}</b><span class="mchip m-${p.mode === 'cash' ? 'cash' : 'upi'}">${MODE[p.mode] || 'UPI'}</span></span></button>`;

function vPay() {
  const cur = new Date(), first = new Date(cur.getFullYear(), cur.getMonth(), 1);
  if (!payMonth || payMonth > first) payMonth = first;
  const key = monthKey(payMonth), list = PAY.filter(p => p.date.startsWith(key)), tot = list.reduce((a, p) => a + (+p.amount || 0), 0);
  const upi = list.filter(p => p.mode !== 'cash').reduce((a, p) => a + (+p.amount || 0), 0), cash = tot - upi;
  const prevKey = monthKey(new Date(payMonth.getFullYear(), payMonth.getMonth() - 1, 1)), prev = monthSum(prevKey), isNow = payMonth.getTime() === first.getTime();
  const mName = payMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), oldest = PAY.length ? PAY[PAY.length - 1].date.slice(0, 7) : key;
  const days = [...new Set(list.map(p => p.date))];
  main.innerHTML = `<div class="pg-head"><h1 class="disp">Payments</h1></div>
    ${payErr ? `<p class="alert-s">${esc(payErr)}</p>` : ''}
    <section class="pay-hero">
      <div class="pm-nav"><button class="iconb" type="button" data-pm="-1" aria-label="Pichhla mahina" ${key <= oldest ? 'disabled' : ''}>${I.back}</button><b>${mName}</b><button class="iconb flip" type="button" data-pm="1" aria-label="Agla mahina" ${isNow ? 'disabled' : ''}>${I.back}</button></div>
      <p class="ph-l">${isNow ? 'Is mahine aaye' : 'Is mahine aaye the'}</p>
      <b class="ph-big disp">${rs(tot)}</b>
      <p class="ph-cmp">${prev ? (tot >= prev ? `<span class="up">▲ ${rs(tot - prev)}</span> pichhle mahine se zyada` : `<span class="dn">▼ ${rs(prev - tot)}</span> pichhle mahine se kam`) : list.length ? 'Pichhle mahine koi payment nahi tha' : ''}</p>
      <div class="ph-split">
        <div><span class="mdot m-upi"></span><span><b>${rs(upi)}</b><small>UPI</small></span></div>
        <div><span class="mdot m-cash"></span><span><b>${rs(cash)}</b><small>Cash</small></span></div>
        <div><span><b>${list.length}</b><small>${list.length === 1 ? 'payment' : 'payments'}</small></span></div>
      </div>
      ${tot ? `<div class="ph-bar" aria-hidden="true"><i class="m-upi" style="width:${(upi / tot * 100).toFixed(1)}%"></i><i class="m-cash" style="width:${(cash / tot * 100).toFixed(1)}%"></i></div>` : ''}
    </section>
    ${list.length ? days.map(d => `<p class="pday-h">${pday(d)}<span>${rs(list.filter(p => p.date === d).reduce((a, p) => a + (+p.amount || 0), 0))}</span></p><div class="plist">${list.filter(p => p.date === d).map(p => payRow(p, true)).join('')}</div>`).join('')
      : `<div class="pay-empty"><b>${isNow ? 'Is mahine abhi koi payment nahi likha' : mName + ' me koi payment nahi'}</b><span class="meta">Client se paise milte hi neeche <b>+ Payment</b> dabao. UPI ya cash, date aur note ke saath record rahega.</span></div>`}
    <div class="fab-space"></div>`;
}
/* add or change a payment. c = client fixed (from the client page), opts.note = suggested note, opts.ask = opened right after giving a plan */
function paySheet(p, c, opts = {}) {
  const edit = !!p, cur = p || { amount: '', mode: 'upi', date: ymdA(new Date()), note: opts.note || '' };
  let who = c || (p && CL.find(x => x.id === p.uid)) || null, mode = cur.mode === 'cash' ? 'cash' : 'upi';
  const lastOf = x => x && PAY.find(q => q.uid === x.id && (!p || q.id !== p.id));
  const { m, close } = sheet(`<h2>${edit ? 'Payment badlo' : opts.ask ? 'Payment bhi likh lo?' : 'Naya payment'}</h2>
    ${opts.ask ? '<p class="meta">Plan de diya. Paise mil gaye hain to yahin likh lo, warna baad me ₹ Paise tab se bhi likh sakte ho.</p>' : ''}
    <label class="l">Client</label><div id="pWho"></div>
    <label class="l" for="pA">Amount</label>
    <div class="amt"><span>₹</span><input id="pA" type="text" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="0" value="${cur.amount ? esc(String(cur.amount)) : ''}"></div>
    <div class="qamt" id="pQ"></div>
    <label class="l">Kaise mila</label>
    <div class="mseg" role="radiogroup"><button type="button" role="radio" data-mode="upi" aria-checked="${mode === 'upi'}">UPI</button><button type="button" role="radio" data-mode="cash" aria-checked="${mode === 'cash'}">Cash</button></div>
    <div class="two pay-dn"><div><label class="l" for="pD">Date</label><input class="in" id="pD" type="date" max="${ymdA(new Date())}" value="${esc(cur.date)}"></div>
      <div><label class="l" for="pN">Note <span class="tag-pv">zaroori nahi</span></label><input class="in" id="pN" maxlength="80" autocomplete="off" placeholder="90 din plan, PT…" value="${esc(cur.note || '')}"></div></div>
    <p class="err" id="pErr" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>${opts.ask ? 'Baad me' : 'Cancel'}</button><button class="btn" type="button" data-save>${edit ? 'Update karo' : 'Save karo'}</button></div>
    ${edit ? '<button class="btn red wide" type="button" data-pdel style="margin-top:10px">Ye payment hatao</button>' : ''}`);
  const err = t => { m.querySelector('#pErr').textContent = t; };
  const drawWho = () => {
    const box = m.querySelector('#pWho');
    if (who) { const l = lastOf(who);
      box.innerHTML = `<div class="pwho"><span class="av sm">${esc(ini(dispName(who)))}</span><span class="sp"><b>${esc(dispName(who))}</b><span class="meta">${who.phone ? esc(fmtPh(who.phone)) : ''}${l ? ` · pichhla ${rs(l.amount)}, ${pdate(l.date)}` : ''}</span></span>${c ? '' : '<button class="btn alt sm" type="button" data-wchg>Badlo</button>'}</div>`;
      m.querySelector('#pQ').innerHTML = l && !edit ? `<button type="button" data-q="${esc(String(l.amount))}">${rs(l.amount)} <small>pichhli baar</small></button>` : '';
      return; }
    box.innerHTML = `<label class="search"><span aria-hidden="true">${I.search}</span><input id="pS" type="search" placeholder="Client ka naam ya number" autocomplete="off" aria-label="Client dhoondo"></label><div class="pick" id="pP"></div>`;
    const draw = qv => { const ws = qv.toLowerCase().split(/\s+/).filter(Boolean);
      const L = CL.filter(x => x.status !== 'deleted' && ws.every(w => (dispName(x) + ' ' + (x.name || '') + ' ' + (x.phone || '')).toLowerCase().includes(w)))
        .sort((a, b) => (group(a) === 'active' ? 0 : 1) - (group(b) === 'active' ? 0 : 1) || dispName(a).localeCompare(dispName(b))).slice(0, 6);
      m.querySelector('#pP').innerHTML = L.map(x => `<button type="button" class="pick-r" data-pick="${esc(x.id)}"><span class="av sm g-${group(x)}">${esc(ini(dispName(x)))}</span><span class="sp"><b>${esc(dispName(x))}</b><span class="meta">${x.phone ? esc(fmtPh(x.phone)) : ''}</span></span></button>`).join('') || '<p class="meta" style="margin:8px 2px">Koi client nahi mila.</p>'; };
    draw(''); m.querySelector('#pS').oninput = e => draw(e.target.value);
    m.querySelector('#pQ').innerHTML = '';
  };
  drawWho();
  m.addEventListener('input', e => { if (e.target.id === 'pA') { const v = e.target.value.replace(/[^\d]/g, ''); if (v !== e.target.value) e.target.value = v; } if (e.target.id !== 'pS') err(''); });
  m.addEventListener('click', async e => {
    const pk = e.target.closest('[data-pick]'); if (pk) { who = CL.find(x => x.id === pk.dataset.pick); err(''); drawWho(); m.querySelector('#pA').focus(); return; }
    if (e.target.closest('[data-wchg]')) { who = null; drawWho(); m.querySelector('#pS').focus(); return; }
    const qa = e.target.closest('[data-q]'); if (qa) { m.querySelector('#pA').value = qa.dataset.q; err(''); return; }
    const md = e.target.closest('[data-mode]'); if (md) { mode = md.dataset.mode; m.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-checked', b === md)); return; }
    if (e.target.closest('[data-pdel]')) { close(); return confirmAcc(`${rs(p.amount)} ka payment hatana hai?`, `${payWho(p)}, ${pdate(p.date)}. Ye wapas nahi aayega.`, 'Haan, hatao', async () => {
      try { await deleteDoc(doc(db, 'payments', p.id)); await addDoc(collection(db, 'access_log'), { uid: p.uid, name: payWho(p), action: 'payDel', amount: +p.amount, by: USER.email, at: serverTimestamp() });
        await loadPay(); toast('Payment hata diya'); render(); } catch (x) { toast('Hata nahi paye. Internet check karo.', true); } }); }
    const sv = e.target.closest('[data-save]'); if (!sv) return;
    const amt = +m.querySelector('#pA').value, date = m.querySelector('#pD').value, note = m.querySelector('#pN').value.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!who) return err('Pehle client chuno.');
    if (!Number.isInteger(amt) || amt < 1) return err('Amount likho (₹ me, jaise 3000).');
    if (amt > 1000000) return err('Amount ₹10,00,000 se zyada nahi ho sakta. Check karo.');
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) return err('Date chuno.');
    if (date > ymdA(new Date())) return err('Aage ki date nahi chal sakti.');
    const data = { uid: who.id, name: dispName(who), amount: amt, mode, date, note };
    sv.disabled = true;
    try {
      if (edit) await setDoc(doc(db, 'payments', p.id), { ...data, updatedAt: serverTimestamp(), by: USER.email }, { merge: true });
      else await addDoc(collection(db, 'payments'), { ...data, at: serverTimestamp(), by: USER.email });
      await addDoc(collection(db, 'access_log'), { uid: who.id, email: who.email || '', name: who.name || '', action: edit ? 'payEdit' : 'pay', amount: amt, mode, by: USER.email, at: serverTimestamp() });
      close(); await loadPay(); toast(`${dispName(who)}: ${rs(amt)} ${MODE[mode]} ✓`); render();
    } catch (x) { sv.disabled = false; err(x && x.code === 'permission-denied' ? 'Permission nahi mili. Firebase me naye rules publish karo.' : 'Save nahi hua. Internet check karke dobara try karo.'); }
  });
  if (!edit && who) setTimeout(() => { const a = m.querySelector('#pA'); if (a && !opts.ask) a.focus(); }, 60);
}
/* client page: everything this client paid */
function secPay(c, body) {
  const L = payOf(c), tot = L.reduce((a, p) => a + (+p.amount || 0), 0), last = L[0];
  body.innerHTML = `${payErr ? `<p class="alert-s">${esc(payErr)}</p>` : ''}
    <div class="card pay-sum"><div class="ps-g"><div><b class="disp">${rs(tot)}</b><span>Ab tak kul</span></div><div><b class="disp">${L.length}</b><span>${L.length === 1 ? 'Payment' : 'Payments'}</span></div></div>
      <p class="meta" style="margin:10px 0 0">${last ? `Pichhla: <b class="ink">${rs(last.amount)}</b> ${MODE[last.mode] || 'UPI'}, ${pdate(last.date)}${last.note ? ' · ' + esc(last.note) : ''}` : 'Is client ka abhi koi payment nahi likha.'}</p>
      <button class="btn wide" type="button" data-padd>+ Payment likho</button></div>
    ${L.length ? `<div class="plist">${L.map(p => payRow(p, false)).join('')}</div>` : ''}`;
  body.onclick = e => { if (e.target.closest('[data-padd]')) return paySheet(null, c); const r = e.target.closest('[data-pay]'); if (r) { const p = PAY.find(x => x.id === r.dataset.pay); if (p) paySheet(p, c); } };
}
/* More: the small corner for the exercise library and its change record, and settings */
function vMore() {
  const all = rows();
  main.innerHTML = `<div class="pg-head"><h1 class="disp">More</h1></div>
    <div class="mlist">
      <button class="mrow" type="button" data-go="ex"><span class="mic">${svg('<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>')}</span><span class="sp"><b>Exercise library</b><span class="meta">${all.filter(r => r.status !== 'deleted').length} exercises · nayi jodo, naam ya photo badlo</span></span>${I.chev}</button>
      <button class="mrow" type="button" data-go="rec"><span class="mic">${svg('<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>')}</span><span class="sp"><b>Exercise badlav ka record</b><span class="meta">${LOG.length} entries</span></span>${I.chev}</button>
      <button class="mrow" type="button" data-wa><span class="mic">${I.wa}</span><span class="sp"><b>Clients ke liye WhatsApp number</b><span class="meta">${WA ? '+' + esc(WA) : 'Set nahi hai'}</span></span>${I.chev}</button>
      <button class="mrow" type="button" data-logout><span class="mic out">${svg('<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4M19 12H9"/>')}</span><span class="sp"><b>Logout</b><span class="meta brk">${esc((USER && USER.email) || '')}</span></span></button>
    </div>`;
}

/* ---------- PT (personal training) ----------
   access/{uid}.isPTClient = PT on (admin only). pt/{uid} = { a: assessment, submittedAt, updatedAt, requestAt, requestNote, source },
   pt/{uid}/checkins/{Sunday YYYY-MM-DD}. The admin's AI chat link and copy times sit in admin_notes/{uid}. */
let PTM = new Map();
const CICACHE = new Map();   /* uid → check-ins, read when the PT section opens */
const ptDoc = c => PTM.get(c.id) || null;
const hasReq = c => !c.isPTClient && !!(ptDoc(c) && ptDoc(c).requestAt) && ptDoc(c).requestAt > (tsMs(c.ptAt) || 0);   /* a request older than the last PT on/off is done */
const inPT = c => c.status !== 'deleted' && (c.isPTClient || hasReq(c));
const ptBadge = c => c.status === 'deleted' ? '' : c.isPTClient ? `<span class="ptb">${ptDoc(c) && ptDoc(c).submittedAt ? 'PT' : 'PT · form baaki'}</span>` : hasReq(c) ? '<span class="ptb req">PT request</span>' : '';
const ymdA = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayId = id => new Date(id + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const k1 = v => Math.round((+v || 0) * 10) / 10;
const pace = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const PTL = {
  train: { gym: 'Gym (strength training)', run: 'Running only', both: 'Hybrid (gym + running)' },
  goal: { fatloss: 'Fat loss', muscle: 'Muscle gain', stamina: 'Running stamina', marathon: 'Marathon prep', general: 'General fitness' },
  level: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  runLevel: { beginner: 'Beginner (new / under 5 km non-stop)', intermediate: 'Intermediate (5–10 km regularly)', advanced: 'Advanced (half marathon or more)' },
  setup: { gym: 'Commercial gym', home_none: 'Home, no equipment', home_db: 'Home, dumbbells / bands', run_only: 'Running only (track / road)' },
  inj: { none: 'None', accident: 'Recent accident / injury', knee: 'Knee', back: 'Lower back', shoulder: 'Shoulder', neck: 'Neck', ankle: 'Ankle', wrist: 'Wrist', hip: 'Hip', other: 'Other' },
  cond: { none: 'None', bp: 'Blood pressure', diabetes: 'Diabetes', thyroid: 'Thyroid', asthma: 'Asthma', heart: 'Heart condition', pcos: 'PCOS / PCOD', other: 'Other' },
  diet: { veg: 'Vegetarian', egg: 'Eggetarian', nonveg: 'Non-vegetarian' },
  job: { desk: 'Desk job (mostly sitting)', active: 'Active job (on feet)' },
  smoke: { none: 'No', some: 'Occasionally', daily: 'Daily' },
  alcohol: { none: 'No', some: 'Occasionally (1-2 times a month)', weekly: 'Weekly (1-2 times a week)', often: 'Often (3+ times a week)' },
  tobacco: { none: 'No', some: 'Occasionally', daily: 'Daily' },
  fb: { easy: 'Too easy', right: 'Just right', hard: 'Too hard', confusing: 'Confusing exercise' }
};
/* training level: gym, running, or both for hybrid (forms before v91 had one level for everything) */
const lvlOf = a => { const g = PTL.level[a.level] || a.level, r = PTL.runLevel[a.runLevel] || a.runLevel;
  if (!a.runLevel) return g || '—'; return a.train === 'run' ? `Running: ${r}` : `Gym: ${g || '—'} | Running: ${r}`; };
const lst = (map, arr) => (arr || []).map(x => map[x] || x).join(', ');
const goalsOf = a => (a.goals && a.goals.length ? a.goals : a.goal ? [a.goal] : []).map(g => PTL.goal[g] || g);
const HB_HI = a => a.smoke === 'daily' || a.tobacco === 'daily' || a.alcohol === 'often' || a.alcohol === 'weekly';  /* tobacco: only on forms sent before v80 */
const habitsLine = a => a.smoke ? `Smoking/vape: ${PTL.smoke[a.smoke]} | Alcohol: ${PTL.alcohol[a.alcohol]}${a.tobacco ? ` | Tobacco: ${PTL.tobacco[a.tobacco]}` : ''}` : 'Not filled';
const hFmt = cm => { const t = Math.round(cm / 2.54); return `${Math.round(cm)} cm (${Math.floor(t / 12)}'${t % 12}")`; };
async function loadPT() { const s = await getDocs(collection(db, 'pt')); PTM = new Map(s.docs.map(d => { const x = d.data(); return [d.id, { ...x, submittedAt: tsMs(x.submittedAt), updatedAt: tsMs(x.updatedAt), requestAt: tsMs(x.requestAt) }]; })); }
async function loadW(c) {
  let W = WCACHE.get(c.id); if (W) return W;
  const [m, ws, rs] = await Promise.all([getDoc(doc(db, 'users', c.id)), getDocs(collection(db, 'users', c.id, 'workouts')), getDocs(collection(db, 'users', c.id, 'runs'))]);
  W = { custom: m.exists() ? (m.data().custom || []) : [], ws: ws.docs.map(d => d.data()).filter(w => w && isFinite(w.start)).sort((a, b) => b.start - a.start), runs: rs.docs.map(d => d.data()) };
  WCACHE.set(c.id, W); return W;
}
async function loadCI(c) {
  let L = CICACHE.get(c.id); if (L) return L;
  const s = await getDocs(collection(db, 'pt', c.id, 'checkins'));
  L = s.docs.map(d => { const v = d.data(); return { ...v, id: d.id, at: tsMs(v.at), updatedAt: tsMs(v.updatedAt) }; }).sort((a, b) => a.id < b.id ? -1 : 1);
  CICACHE.set(c.id, L); return L;
}
/* reports the admin writes for the client: pt/{uid}/reports/{'form' | Sunday id}, shown in the client's PT tab */
const RPCACHE = new Map();
async function loadRP(c) {
  let R = RPCACHE.get(c.id); if (R) return R;
  try { const s = await getDocs(collection(db, 'pt', c.id, 'reports')); R = new Map(s.docs.map(d => { const v = d.data(); return [d.id, { text: String(v.text || ''), at: tsMs(v.at) }]; })); }
  catch (x) { R = new Map(); R.err = x && x.code === 'permission-denied' ? 'rules' : 'net'; return R; }
  RPCACHE.set(c.id, R); return R;
}
const rpBlock = (R, id, label) => { const r = R.get(id);
  return `<div class="rp ${r ? 'has' : ''}"><div class="rp-h"><b>${label}</b><button class="pill rp-btn" type="button" data-rp="${id}">${r ? 'Badlo' : '+ Report likho'}</button></div>
    ${r ? `<p class="rp-t">${esc(r.text)}</p><p class="meta">Client ko dikh rahi hai · ${dtt(r.at)}</p>` : `<p class="meta">Client ke PT tab me dikhegi.</p>`}</div>`; };
function rpSheet(c, id, title, R) {
  const r = R.get(id);
  const { m, close } = sheet(`<h2>${esc(title)}</h2><p class="meta">Ye report client ke PT tab me dikhegi. Seedhe client se baat karo: kya theek chal raha hai, kya badalna hai, agle hafte kya karna hai.</p>
    <textarea class="in rp-in" maxlength="2000" rows="9" placeholder="Jaise: Aapka form dekha. Knee ka dhyan rakhte hue squat ki jagah leg press se shuru karenge…" aria-label="Report">${esc(r ? r.text : '')}</textarea>
    <p class="meta rp-n"></p><p class="err" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Save karo</button></div>
    ${r ? '<button class="btn red wide" type="button" data-del style="margin-top:8px">Report hatao</button>' : ''}`);
  const ta = m.querySelector('textarea'), n = m.querySelector('.rp-n'), err = m.querySelector('.err'); const cnt = () => { n.textContent = `${ta.value.length}/2000`; }; cnt(); ta.oninput = cnt;
  m.addEventListener('click', async e => {
    const ok = e.target.closest('[data-ok]'), del = e.target.closest('[data-del]'); if (!ok && !del) return;
    const text = del ? '' : ta.value.trim(); if (!del && text.length < 3) { err.textContent = 'Report me kuch likho (kam se kam 3 akshar).'; return; }
    (ok || del).disabled = true;
    try { const ref = doc(db, 'pt', c.id, 'reports', id);
      if (text) { await setDoc(ref, { text, at: serverTimestamp(), by: USER.email }); R.set(id, { text, at: now() }); toast('Report save ho gayi ✓ Client ko dikhegi.'); }
      else { await deleteDoc(ref); R.delete(id); toast('Report hata di'); }
      close(); if (PAGE && PAGE.id === c.id && PAGE.sec === 'pt') secPT(c, $('cpBody')); }
    catch (x) { (ok || del).disabled = false; err.textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili: naye Firestore rules publish karo.' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
/* training numbers between two times */
function stats(W, from, to) {
  const ws = W.ws.filter(w => w.start >= from && w.start < to).sort((a, b) => a.start - b.start);
  const runs = W.runs.filter(r => { const t = new Date(r.date + 'T12:00:00').getTime(); return t >= from && t < to && +r.km > 0; });
  const sets = ws.reduce((a, w) => a + w.items.reduce((b, it) => b + it.sets.filter(s => s.done).length, 0), 0);
  const vol = ws.reduce((a, w) => a + w.items.reduce((b, it) => b + it.sets.reduce((x, s) => x + (s.done ? (s.w || 0) * (s.r || 0) : 0), 0), 0), 0);
  const km = runs.reduce((a, r) => a + (+r.km || 0), 0), paces = runs.filter(r => +r.km >= 1 && +r.sec > 0).map(r => r.sec / r.km);
  return { ws, runs, days: new Set(ws.map(w => ymdA(new Date(w.start)))).size, sets, vol, prs: ws.flatMap(w => w.prs || []), km, longest: runs.reduce((a, r) => Math.max(a, +r.km || 0), 0), best: paces.length ? Math.min(...paces) : 0 };
}
const pct = (a, b) => b ? (a >= b ? '+' : '') + Math.round((a - b) / b * 100) + '%' : '';
const notesOf = c => NOTES.get(c.id) || {};
async function setNote(c, patch) { await setDoc(doc(db, 'admin_notes', c.id), { ...patch, at: serverTimestamp(), by: USER.email }, { merge: true }); NOTES.set(c.id, { ...notesOf(c), ...patch }); }

/* ---------- the two prompts for the AI chat ---------- */
function profileText(c, a, P) {
  const inj = a.injuries.includes('none') ? 'None' : lst(PTL.inj, a.injuries), cond = a.conditions.includes('none') ? 'None' : lst(PTL.cond, a.conditions);
  return `CLIENT PROFILE
- Name: ${a.name}
- Age / Gender: ${a.age} / ${a.gender}
- Height: ${hFmt(a.heightCm)}
- Current weight: ${k1(a.weightKg)} kg | Target weight: ${k1(a.targetKg)} kg (${a.targetKg < a.weightKg ? 'lose ' + k1(a.weightKg - a.targetKg) : a.targetKg > a.weightKg ? 'gain ' + k1(a.targetKg - a.weightKg) : 'maintain'}${a.targetKg !== a.weightKg ? ' kg' : ''})
- Wants to do: ${a.train ? PTL.train[a.train] : 'not given'}
- Goals (client's priority order): ${goalsOf(a).join(', ')}
- Training level: ${lvlOf(a)}
- Availability: ${a.daysPerWeek} days per week, ${a.sessionMin} minutes per session
- Equipment / setup: ${PTL.setup[a.setup] || a.setup}
- Injuries / pain: ${inj}${a.injuryNote ? `\n  Client's note: "${a.injuryNote}"` : ''}
- Medical conditions: ${cond}${a.conditionNote ? `\n  Client's note: "${a.conditionNote}"` : ''}
- Diet: ${PTL.diet[a.diet] || a.diet} | Sleep: ${a.sleepHrs} hours/night | Job: ${PTL.job[a.job] || a.job}
- Habits: ${habitsLine(a)}${a.habitNote ? `\n  Client's note: "${a.habitNote}"` : ''}
- Assessment filled on: ${dt(P.submittedAt)}${P.updatedAt > P.submittedAt + 6e4 ? ` (last updated ${dt(P.updatedAt)})` : ''}`;
}
function initPrompt(c, P) {
  const a = P.a;
  return `You are my expert Strength & Running Coach assistant. I am Abhinav Vyas, a personal trainer, and I will use this chat to plan training for ONE client of mine (details below). I review every plan before it goes to the client.

RULES FOR THIS WHOLE CHAT
1. Remember this client profile, and especially every injury and medical condition, for the entire conversation. Never suggest anything that conflicts with them; pick safer alternatives and say why.
2. Every plan must fit the client's equipment/setup, days per week and minutes per session (warm-up included).
3. Write plans in simple Hinglish (Roman script, the way people in India text), but keep exercise names in English.
4. For each training day give: day + focus, a short warm-up, then each exercise with sets x reps (or time / distance), rest, and effort (RPE or "2 reps in reserve"), then a short cool-down. For running days give distance or time, pace or effort zone, and intervals if any.
5. Every week I will paste a "WEEKLY UPDATE" with the client's logged workouts, runs and Sunday check-in. Use it to adjust the next week: progress what went well, repeat or ease off what was too hard, replace confusing exercises, and handle any new pain carefully.
6. If something looks unsafe (pain, a medical condition, very fast weight change), say it clearly and tell me what to ask the client or when to suggest a doctor.

${profileText(c, a, P)}

YOUR FIRST REPLY
1. Acknowledge the profile in 3-4 short lines: the goals (first one is the priority), and the key constraints you will respect (injuries, medical, habits, schedule, equipment).
2. Then give the full Week 1 plan.`;
}
function weekPrompt(c, P, W, L) {
  const a = P.a, end = now(), from = end - 7 * DAY, cur = stats(W, from, end), prev = stats(W, from - 7 * DAY, from);
  const last = L[L.length - 1], before = L.length > 1 ? L[L.length - 2] : null;
  const target = before && before.nextDays != null ? before.nextDays : a.daysPerWeek, wk = last ? (last.week || L.length) : L.length;
  const exLine = w => w.items.map(it => { const ex = exInfo(it.ex, W.custom), done = it.sets.filter(s => s.done); return done.length ? `${ex.name} ${done.map(s => setText(ex, s)).join(', ')}${it.note ? ` (client note: "${it.note}")` : ''}` : ''; }).filter(Boolean).join('; ');
  const sess = cur.ws.map(w => `  - ${new Date(w.start).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}: ${w.name || 'Workout'} (${Math.round(((w.end || w.start) - w.start) / 60000)} min): ${exLine(w) || 'no sets marked done'}`).join('\n');
  const runs = cur.runs.map(r => `  - ${dayId(r.date)}: ${k1(r.km)} km in ${pace(r.sec || 0)}${+r.km >= 1 && r.sec ? ` (${pace(r.sec / r.km)} /km)` : ''}${r.note ? ` "${r.note}"` : ''}`).join('\n');
  const ci = last ? `SUNDAY CHECK-IN (${dayId(last.id)})${last.id < ymdA(new Date(end - 7 * DAY)) ? ' — NOTE: this is an older check-in, the client has not filled this week\'s yet' : ''}
- Weight: ${k1(last.weightKg)} kg (${before ? 'previous check-in ' + k1(before.weightKg) + ' kg, ' : ''}start ${k1(a.weightKg)} kg, target ${k1(a.targetKg)} kg)
- Energy this week: ${last.energy}/5
- New pain / injury / health issue: ${last.pain ? 'YES: "' + (last.painNote || '') + '"' : 'No'}
- How last week's plan felt: ${PTL.fb[last.feedback] || last.feedback}${last.feedbackNote ? ` — "${last.feedbackNote}"` : ''}
- Available next week: ${last.nextDays} day${last.nextDays === 1 ? '' : 's'}${last.nextNote ? ` — "${last.nextNote}"` : ''}` : 'SUNDAY CHECK-IN\n- No check-in filled yet.';
  return `WEEKLY UPDATE — ${a.name}, Week ${wk || 1}
Keep using the same client profile and all injury / medical constraints from earlier in this chat.

LOGGED TRAINING (last 7 days: ${dts(from)} – ${dts(end)})
- Workouts: ${cur.days} of ${target} planned days${cur.days < target ? ` (${target - cur.days} missed)` : ''}
- Sets done: ${cur.sets}${cur.vol ? ` | Volume lifted: ${Math.round(cur.vol).toLocaleString('en-IN')} kg` : ''}
${sess ? 'Sessions:\n' + sess + '\n' : ''}- New personal records: ${cur.prs.length ? cur.prs.join('; ') : 'none'}
- Runs: ${cur.runs.length ? `${cur.runs.length}, total ${k1(cur.km)} km, longest ${k1(cur.longest)} km${cur.best ? `, best pace ${pace(cur.best)} /km` : ''}` : 'none'}
${runs ? runs + '\n' : ''}- Compared with the 7 days before: workouts ${cur.days} (was ${prev.days}), sets ${cur.sets} (was ${prev.sets})${prev.vol ? `, volume ${pct(cur.vol, prev.vol)}` : ''}${cur.km || prev.km ? `, run km ${k1(cur.km)} (was ${k1(prev.km)})` : ''}

${ci}

TASK
Give the Week ${(wk || 1) + 1} plan. Start with 2-3 short lines on what you changed from last week and why (based on the data above). Same format and Hinglish style as before.`;
}
function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(() => true, () => fallbackCopy(t));
  return Promise.resolve(fallbackCopy(t));
}
function fallbackCopy(t) { const x = document.createElement('textarea'); x.value = t; x.setAttribute('readonly', ''); x.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } x.remove(); return ok; }
function promptSheet(c, title, text, stampKey) {
  const url = notesOf(c).aiChatUrl;
  const { m, close } = sheet(`<h2>${esc(title)}</h2><p class="meta">Copy karke apne AI chat me paste karo. Chaho to pehle yahan padh lo.</p>
    <textarea class="in pt-prompt" readonly aria-label="Prompt">${esc(text)}</textarea>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Copy karo</button></div>
    ${url ? `<a class="btn alt wide pt-open" href="${esc(url)}" target="_blank" rel="noopener">AI chat kholo ↗</a>` : ''}`);
  m.addEventListener('click', async e => { const ok = e.target.closest('[data-ok]'); if (!ok) return;
    if (await copyText(text)) { ok.textContent = 'Copy ho gaya ✓'; toast('Prompt copy ho gaya ✓'); setNote(c, { [stampKey]: now() }).then(() => { if (PAGE && PAGE.sec === 'pt') secPT(c, $('cpBody')); }).catch(() => { }); }
    else { const ta = m.querySelector('textarea'); ta.removeAttribute('readonly'); ta.focus(); ta.select(); toast('Apne aap copy nahi hua. Text select hai, lamba dabake Copy karo.', true); } });
}
async function setPT(c, on) {
  await setAcc(c, on ? { isPTClient: true, ptAt: serverTimestamp(), ptBy: USER.email } : { isPTClient: false, ptAt: serverTimestamp(), ptBy: USER.email }, on ? 'pt_on' : 'pt_off');
}
/* the PT section of a client page */
async function secPT(c, body) {
  const P = ptDoc(c), on = !!c.isPTClient, a = P && P.a, N = notesOf(c);
  const head = `<div class="card pt-tog ${on ? 'on' : ''}"><div class="pt-tog-row"><span class="sp"><h3>PT ${on ? 'chalu hai' : 'band hai'}</h3>
      <p class="meta">${on ? (a ? 'Form bhara hai. Har Sunday check-in aata rahega.' : 'Client ke PT tab me assessment form khula hai, abhi bhara nahi.') : 'On karne par client ke PT tab me assessment form aur Sunday check-in khulenge.'}</p></span>
      <button class="sw ${on ? 'on' : ''}" type="button" role="switch" aria-checked="${on}" data-pt aria-label="PT on ya off"><i></i></button></div>
      ${P && P.requestAt ? `<p class="pt-req">${on ? 'Request aayi thi' : 'PT request'}: ${dtt(P.requestAt)}${P.source === 'link' ? ' (PT link se)' : ''}${P.requestNote ? `<br><span>"${esc(P.requestNote)}"</span>` : ''}</p>` : ''}</div>`;
  if (!on && !a) { body.innerHTML = head; return wirePT(c, body); }
  body.innerHTML = head + `<div class="center small-c"><div class="spin"></div></div>`;
  let W = null, L = [], R = new Map();
  try { [W, L, R] = await Promise.all([loadW(c), loadCI(c), loadRP(c)]); }
  catch (x) { if (PAGE && PAGE.id === c.id && PAGE.sec === 'pt') { body.innerHTML = head + `<p class="empty">${x && x.code === 'permission-denied' ? 'PT data padhne ki permission nahi mili. Naye rules publish karo.' : 'PT data load nahi hua. Internet check karke ↻ dabao.'}</p>`; wirePT(c, body); } return; }
  if (!PAGE || PAGE.id !== c.id || PAGE.sec !== 'pt') return;
  const sunNow = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d; })();
  const dueNow = a && P.submittedAt < sunNow.getTime() && !L.some(x => x.id === ymdA(sunNow));
  const tl = L.slice().reverse().map((ci, i, arr) => { const prev = arr[i + 1], dw = prev ? ci.weightKg - prev.weightKg : a ? ci.weightKg - a.weightKg : 0;
    const sun = new Date(ci.id + 'T00:00:00').getTime(), st = stats(W, sun - 7 * DAY, sun), tgt = prev && prev.nextDays != null ? prev.nextDays : a ? a.daysPerWeek : 0;
    return `<div class="ci ${ci.pain ? 'pain' : ''}"><div class="ci-h"><b>Week ${ci.week || L.indexOf(ci) + 1}</b><span class="meta">Sunday ${dayId(ci.id)}</span></div>
      <div class="ci-g"><span><small>Weight</small><b>${k1(ci.weightKg)}</b>${dw ? `<i class="${dw < 0 ? 'dn' : 'up'}">${dw > 0 ? '+' : ''}${k1(dw)}</i>` : ''}</span><span><small>Energy</small><b>${ci.energy}/5</b></span>
        <span><small>Workouts</small><b>${st.days}/${tgt}</b></span><span><small>Run</small><b>${k1(st.km)}<em>km</em></b></span></div>
      <p class="ci-l"><span>Plan:</span> ${esc(PTL.fb[ci.feedback] || ci.feedback)}${ci.feedbackNote ? ` — "${esc(ci.feedbackNote)}"` : ''}</p>
      ${ci.pain ? `<p class="ci-l bad"><span>Dard / issue:</span> "${esc(ci.painNote)}"</p>` : ''}
      <p class="ci-l"><span>Agla hafta:</span> ${ci.nextDays} din${ci.nextNote ? ` — "${esc(ci.nextNote)}"` : ''}</p>
      ${rpBlock(R, ci.id, 'Is hafte ki report')}</div>`; }).join('');
  const last7 = stats(W, now() - 7 * DAY, now());
  const flag = list => list && !list.includes('none') && list.length;
  body.innerHTML = head + (a ? `
    <div class="card"><h3>AI coach</h3>
      <div class="pt-ai"><button class="btn" type="button" data-pi>Initial AI prompt copy karo</button><span class="meta">${N.aiInitAt ? 'Pichli baar: ' + dtt(N.aiInitAt) : 'Naya AI chat shuru karte waqt ek baar.'}</span>
        <button class="btn alt" type="button" data-pw>Weekly AI update copy karo</button><span class="meta">${N.aiWeekAt ? 'Pichli baar: ' + dtt(N.aiWeekAt) : 'Har Sunday check-in ke baad.'}${dueNow ? ' <b class="amb">Is hafte ka check-in abhi nahi aaya.</b>' : ''}</span></div>
      <label class="l" for="aiU">Is client ka AI chat link <span class="tag-pv">sirf aapko dikhega</span></label>
      <div class="pt-url"><input class="in" id="aiU" type="url" inputmode="url" maxlength="500" autocomplete="off" placeholder="https://chatgpt.com/c/…" value="${esc(N.aiChatUrl || '')}"><button class="btn alt" type="button" data-us>Save</button></div>
      <p class="err" id="aiErr" role="alert"></p>${N.aiChatUrl ? `<a class="pill pt-open" href="${esc(N.aiChatUrl)}" target="_blank" rel="noopener">AI chat kholo ↗</a>` : ''}</div>
    <p class="pt-sub">Pichle 7 din</p><div class="stats s4"><div><b class="disp">${last7.days}</b><span>Workout din</span></div><div><b class="disp">${last7.sets}</b><span>Sets</span></div><div><b class="disp">${k1(last7.km)}</b><span>Run km</span></div><div><b class="disp">${L.length}</b><span>Check-ins</span></div></div>
    <div class="card"><h3>Check-ins</h3>${dueNow ? `<p class="alert-s">Sunday ${dts(sunNow.getTime())} ka check-in abhi baaki hai.</p>` : ''}${tl ? `<div class="ci-list">${tl}</div>` : `<p class="meta">Abhi koi check-in nahi. Form ${dt(P.submittedAt)} ko aaya; pehla check-in uske baad wale Sunday.</p>`}</div>
    <div class="card"><h3>Assessment form</h3><p class="meta">${dtt(P.submittedAt)} ko bhara${P.updatedAt > P.submittedAt + 6e4 ? `, ${dtt(P.updatedAt)} ko badla` : ''}.</p>
      ${R.err ? `<p class="alert-s">${R.err === 'rules' ? 'Reports ke liye naye Firestore rules publish karne hain.' : 'Reports load nahi hui. ↻ dabao.'}</p>` : rpBlock(R, 'form', 'Form ki report (client ko dikhegi)')}
      ${flag(a.injuries) || flag(a.conditions) || HB_HI(a) ? `<div class="med"><b>Dhyan rakho</b>${HB_HI(a) ? `<p>Aadat: ${esc(habitsLine(a))}</p>` : ''}${flag(a.injuries) ? `<p>Injury: ${esc(lst(PTL.inj, a.injuries))}${a.injuryNote ? ` — "${esc(a.injuryNote)}"` : ''}</p>` : ''}${flag(a.conditions) ? `<p>Health: ${esc(lst(PTL.cond, a.conditions))}${a.conditionNote ? ` — "${esc(a.conditionNote)}"` : ''}</p>` : ''}</div>` : ''}
      <dl class="dl"><div><dt>Naam</dt><dd>${esc(a.name)}</dd></div><div><dt>Age / Gender</dt><dd>${a.age} / ${esc(a.gender)}</dd></div><div><dt>Height</dt><dd>${hFmt(a.heightCm)}</dd></div>
        <div><dt>Weight</dt><dd>${k1(a.weightKg)} kg → target ${k1(a.targetKg)} kg</dd></div><div><dt>Training</dt><dd>${a.train ? PTL.train[a.train] : '—'}</dd></div><div><dt>Goal</dt><dd>${esc(goalsOf(a).join(', ')) || '—'}</dd></div><div><dt>Level</dt><dd>${esc(lvlOf(a))}</dd></div>
        <div><dt>Schedule</dt><dd>${a.daysPerWeek} din / hafta, ${a.sessionMin} min</dd></div><div><dt>Setup</dt><dd>${PTL.setup[a.setup]}</dd></div>
        <div><dt>Injury</dt><dd>${flag(a.injuries) ? esc(lst(PTL.inj, a.injuries)) : 'Koi nahi'}</dd></div><div><dt>Medical issues</dt><dd>${flag(a.conditions) ? esc(lst(PTL.cond, a.conditions)) : 'Koi nahi'}</dd></div>
        <div><dt>Diet</dt><dd>${PTL.diet[a.diet]}</dd></div><div><dt>Neend</dt><dd>${a.sleepHrs} ghante</dd></div><div><dt>Kaam</dt><dd>${PTL.job[a.job]}</dd></div>
        <div><dt>Smoking</dt><dd>${a.smoke ? PTL.smoke[a.smoke] : '—'}</dd></div><div><dt>Alcohol</dt><dd>${a.alcohol ? PTL.alcohol[a.alcohol] : '—'}</dd></div>${a.tobacco ? `<div><dt>Tobacco</dt><dd>${PTL.tobacco[a.tobacco]}</dd></div>` : ''}${a.habitNote ? `<div><dt>Aadat note</dt><dd>"${esc(a.habitNote)}"</dd></div>` : ''}</dl></div>`
    : `<div class="card"><h3>Assessment form</h3><p class="meta">Client ne abhi form nahi bhara. Form aane ke baad yahan details aur AI prompt ke buttons dikhenge.</p>${c.phone ? `<a class="pill wa" href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Namaste! Arc Log app me PT tab kholke apna assessment form bhar do. Usi se aapka plan banega.')}" target="_blank" rel="noopener">${I.wa}Form ki yaad dilao</a>` : ''}</div>`);
  wirePT(c, body, W, L);
}
function wirePT(c, body, W, L) {
  body.onclick = async e => {
    const sw = e.target.closest('[data-pt]');
    if (sw) { const on = !c.isPTClient;
      const go = async () => { sw.disabled = true; try { await setPT(c, on); toast(on ? `${dispName(c)}: PT chalu ✓` : `${dispName(c)}: PT band`); await loadCl(); render(); }
        catch (x) { sw.disabled = false; toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Save nahi hua. Dobara try karo.', true); } };
      return on ? go() : confirmAcc(`${dispName(c)} ka PT band karna hai?`, 'Client ke PT tab me form aur check-in band ho jayenge. Ab tak ka form aur check-ins mitenge nahi.', 'Haan, band karo', go); }
    const P = ptDoc(c);
    const rb = e.target.closest('[data-rp]'); if (rb) { const R = await loadRP(c); const id = rb.dataset.rp; return rpSheet(c, id, id === 'form' ? 'Assessment form ki report' : `Week report · Sunday ${dayId(id)}`, R); }
    if (e.target.closest('[data-pi]') && P && P.a) return promptSheet(c, 'Initial AI prompt', initPrompt(c, P), 'aiInitAt');
    if (e.target.closest('[data-pw]') && P && P.a && W) return promptSheet(c, 'Weekly AI update', weekPrompt(c, P, W, L || []), 'aiWeekAt');
    const us = e.target.closest('[data-us]');
    if (us) { const v = $('aiU').value.trim(), err = t => { $('aiErr').textContent = t; };
      if (v && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(v)) return err('Poora link daalo, https:// se shuru hone wala.');
      if (v === (notesOf(c).aiChatUrl || '')) return toast('Link pehle se save hai');
      us.disabled = true; try { await setNote(c, { aiChatUrl: v }); toast(v ? 'AI chat link save ho gaya ✓' : 'Link hata diya'); secPT(c, body); } catch (x) { us.disabled = false; err('Save nahi hua. Internet check karke dobara try karo.'); } }
  };
  body.oninput = e => { if (e.target.id === 'aiU') $('aiErr').textContent = ''; };
}

/* ---------- list ---------- */
function vCl() {
  if (clErr) { main.innerHTML = `<div class="center"><p class="meta" style="max-width:340px">${esc(clErr)}</p><button class="btn alt" type="button" data-reload>↻ Dobara try karo</button></div>`; return; }
  const ws = cq.toLowerCase().split(/\s+/).filter(Boolean), inTab = (c, k) => k === 'pt' ? inPT(c) : group(c) === k, cnt = k => CL.filter(c => inTab(c, k)).length;
  const hay = c => (dispName(c) + ' ' + (c.name || '') + ' ' + (c.email || '') + ' ' + (c.phone || '')).toLowerCase();
  const list = CL.filter(c => inTab(c, ctab) && ws.every(w => hay(c).includes(w.replace(/^0(?=\d{10}$)/, ''))))
    .sort((a, b) => ctab === 'pt' ? (hasReq(b) - hasReq(a)) || ((ptDoc(b) || {}).requestAt || 0) - ((ptDoc(a) || {}).requestAt || 0) || dispName(a).localeCompare(dispName(b)) : ctab === 'pending' ? (b.req || 0) - (a.req || 0) : ctab === 'active' ? left(a) - left(b) : ctab === 'over' ? (b.exp || 0) - (a.exp || 0) : ctab === 'deleted' ? (b.del || 0) - (a.del || 0) : (b.upd || 0) - (a.upd || 0));
  const soon = CL.filter(c => group(c) === 'active' && !c.unlimited && left(c) <= 7);
  const reqs = CL.filter(c => c.status !== 'deleted' && hasReq(c));
  const T = [['pending', 'Pending'], ['active', 'Active'], ['pt', 'PT'], ['over', 'Khatam'], ['band', 'Band'], ['deleted', 'Deleted'], ['log', 'Log']];
  const EMPTY = { pending: 'Koi nayi request nahi hai.', active: 'Abhi kisi ka plan nahi chal raha.', over: 'Kisi ka plan khatam nahi hua.', band: 'Koi band ya reject nahi hai.', deleted: 'Koi deleted account nahi hai.', pt: 'Abhi koi PT client ya request nahi hai. Client page ke PT tab se PT chalu kar sakte ho.' };
  const mKey = monthKey(new Date()), mTot = monthSum(mKey), act = CL.filter(c => group(c) === 'active').length, ptN = CL.filter(c => c.status !== 'deleted' && c.isPTClient).length;
  main.innerHTML = `<div class="pg-head"><h1 class="disp">Clients</h1><span class="pg-count">${CL.filter(c => c.status !== 'deleted').length} log</span></div>
    <div class="kpis"><button type="button" data-ct="active" class="k-on"><b class="disp">${act}</b><span>Active</span></button><button type="button" data-ct="pt" class="k-pt"><b class="disp">${ptN}</b><span>PT clients</span></button><button type="button" data-gopay class="k-pay"><b class="disp">${rsK(mTot)}</b><span>${new Date().toLocaleDateString('en-IN', { month: 'short' })} me aaye</span></button></div>
    ${soon.length && ctab !== 'log' ? `<button class="alert" type="button" data-ct="active"><span class="al-dot"></span><span class="sp"><b>${soon.length} ${soon.length === 1 ? 'client ka' : 'clients ka'} plan 7 din me khatam hoga</b><span class="meta">${soon.slice(0, 3).map(c => esc(dispName(c))).join(', ')}${soon.length > 3 ? ' aur ' + (soon.length - 3) : ''}</span></span>${I.chev}</button>` : ''}
    ${reqs.length && ctab !== 'pt' ? `<button class="alert pt-al" type="button" data-ct="pt"><span class="al-dot"></span><span class="sp"><b>${reqs.length} PT ${reqs.length === 1 ? 'request' : 'requests'}</b><span class="meta">${reqs.slice(0, 3).map(c => esc(dispName(c))).join(', ')}${reqs.length > 3 ? ' aur ' + (reqs.length - 3) : ''}</span></span>${I.chev}</button>` : ''}
    <div class="filters fscroll" role="tablist">${T.map(([k, t]) => `<button type="button" role="tab" class="f-${k}" data-ct="${k}" aria-selected="${k === ctab}">${t}${k !== 'log' ? `<span class="fc">${cnt(k)}</span>` : ''}</button>`).join('')}</div>
    ${ctab === 'log' ? clLog() : `<label class="search">${I.search}<input id="cq" type="search" placeholder="Naam, email ya number" value="${esc(cq)}" autocomplete="off" aria-label="Client search"></label>
    <div class="clist">${list.map(rowHtml).join('') || `<p class="empty">${cq ? `"${esc(cq)}" se koi client nahi mila.` : EMPTY[ctab]}</p>`}</div>`}`;
  const qi = $('cq'); if (qi) qi.oninput = e => { cq = e.target.value; const pos = e.target.selectionStart; vCl(); const n = $('cq'); n.focus(); n.setSelectionRange(pos, pos); };
}
function rowHtml(c) {
  const g = group(c), r = runway(c), own = ownName(c);
  return `<button class="crow g-${g}" type="button" data-c="${esc(c.id)}"><span class="av">${esc(ini(dispName(c)))}</span>
    <span class="cmain"><b class="cn">${esc(dispName(c))}</b>${own ? `<span class="own">${esc(own)}</span>` : ''}<span class="sub">${c.phone ? esc(fmtPh(c.phone)) : '<span class="noph">Number nahi</span>'}</span>${ptBadge(c) ? `<span class="ctags">${ptBadge(c)}</span>` : ''}</span>
    <span class="cside t-${r.tone}"><b>${r.big}</b><small>${esc(r.small)}</small></span>${railHtml(r)}</button>`;
}
function clLog() {
  const W = { pay: 'Payment likha', payEdit: 'Payment badla', payDel: 'Payment hataya', approve: 'Approve kiya', extend: 'Plan badhaya', unlimited: 'Unlimited kiya', revoke: 'Access band kiya', reject: 'Reject kiya', renew: 'Naya plan diya', resume: 'Wapas chalu kiya', phone: 'Number badla', delete: 'User delete kiya', purge: 'Record hamesha ke liye hataya', name: 'Apna naam rakha', pt_on: 'PT chalu kiya', pt_off: 'PT band kiya' };
  return `<div class="log">${CLOG.length ? CLOG.map(logLine(W)).join('') : '<p class="empty">Abhi koi entry nahi.</p>'}</div>`;
}
const logLine = W => l => { const c = CL.find(x => x.id === l.uid), who = c ? dispName(c) : (l.name || l.email || '');
  return `<div class="lg"><div class="w"><b>${W[l.action] || esc(l.action)}</b> <span>${esc(who)}</span>${l.days ? ` <span class="meta">${l.days === 'unl' ? 'Unlimited' : l.days + ' din'}</span>` : ''}${l.until ? ` <span class="meta">${dt(l.until)} tak</span>` : ''}${l.action === 'phone' && l.phone ? ` <span class="meta">${esc(fmtPh(l.phone))}</span>` : ''}${l.pt ? ' <span class="meta">+ PT</span>' : ''}${l.action === 'name' && l.to ? ` <span class="meta">"${esc(l.to)}"</span>` : ''}</div><div class="t">${dtt(tsMs(l.at))}</div></div>`; };

function sheet(html) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span>${html}</div>`;
  document.body.appendChild(m); const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); }); return { m, close };
}
/* write access + a log line; days counted from now (new plan) or from the current end date (extend) */
async function setAcc(c, patch, action, extra = {}) {
  await setDoc(doc(db, 'access', c.id), { ...patch, updatedAt: serverTimestamp(), by: USER.email }, { merge: true });
  await addDoc(collection(db, 'access_log'), { uid: c.id, email: c.email || '', name: c.name || '', action, ...extra, by: USER.email, at: serverTimestamp() });
}
const planPatch = (days, from, start) => days === 'unl' ? { status: 'active', unlimited: true, expiresAt: null, plan: 'Unlimited', planFrom: Timestamp.fromMillis(start || now()) }
  : { status: 'active', unlimited: false, expiresAt: Timestamp.fromMillis(from + days * DAY), plan: Math.round((from + days * DAY - (start || from)) / DAY) + ' din', planFrom: Timestamp.fromMillis(start || from) };
const planLine = c => c.unlimited ? 'Unlimited' : c.plan ? `${esc(c.plan)}${c.exp ? ', ' + dt(c.exp) + ' tak' : ''}` : c.exp ? dt(c.exp) + ' tak' : 'Koi plan nahi';
/* clients approved before v77 had no saved name, so their name followed their own profile: keep the name they have now */
async function freezeNames() {
  for (const c of CL) { if (c.status === 'pending' || c.status === 'deleted' || !c.approvedAt || !c.name || adminName(c)) continue;
    try { await setDoc(doc(db, 'admin_notes', c.id), { name: String(c.name).slice(0, 40), at: serverTimestamp(), by: USER.email }, { merge: true }); NOTES.set(c.id, { ...(NOTES.get(c.id) || {}), name: String(c.name).slice(0, 40) }); } catch (e) { } }
}
async function saveAdminName(c, name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (name === adminName(c)) return false;
  /* the name saved here stays fixed for the admin, even when the client later changes their own profile name */
  if (!name) { if (!adminName(c)) return false; const n = NOTES.get(c.id) || {};
    if (n.aiChatUrl || n.aiInitAt || n.aiWeekAt) await setDoc(doc(db, 'admin_notes', c.id), { name: '', at: serverTimestamp(), by: USER.email }, { merge: true }); else await deleteDoc(doc(db, 'admin_notes', c.id)); }
  else await setDoc(doc(db, 'admin_notes', c.id), { name, at: serverTimestamp(), by: USER.email }, { merge: true });
  await addDoc(collection(db, 'access_log'), { uid: c.id, email: c.email || '', name: c.name || '', action: 'name', to: name || null, by: USER.email, at: serverTimestamp() });
  return true;
}
/* admin removes a client whose plan is over or whose access is off: their workout data goes, the record moves to Deleted */
async function adminDelete(c) {
  const refs = [doc(db, 'users', c.id)];
  for (const col of ['workouts', 'runs']) (await getDocs(collection(db, 'users', c.id, col))).docs.forEach(d => refs.push(d.ref));
  (await getDocs(collection(db, 'pt', c.id, 'checkins'))).docs.forEach(d => refs.push(d.ref)); try { (await getDocs(collection(db, 'pt', c.id, 'reports'))).docs.forEach(d => refs.push(d.ref)); } catch (x) { } try { (await getDocs(collection(db, 'pt', c.id, 'plan'))).docs.forEach(d => refs.push(d.ref)); } catch (x) { } refs.push(doc(db, 'pt', c.id));
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
  await setAcc(c, { status: 'deleted', deletedAt: serverTimestamp(), deletedBy: 'admin' }, 'delete', { items: refs.length - 1 });
  WCACHE.delete(c.id); CICACHE.delete(c.id); PTM.delete(c.id);
}

/* ---------- one client: its own page with Plan / Details / Workouts ---------- */
function openClient(id, sec) {
  const c = CL.find(x => x.id === id); if (!c) return;
  sec = sec || (group(c) === 'deleted' ? 'det' : 'plan');
  PAGE = { id, sec }; history.pushState({ pg: 'c', id, sec }, ''); render(); scrollTo(0, 0);
}
function setSec(sec) { if (!PAGE) return; PAGE.sec = sec; try { history.replaceState({ ...(history.state || {}), pg: 'c', id: PAGE.id, sec }, ''); } catch (e) { } vClient(); }
function vClient() {
  const c = CL.find(x => x.id === PAGE.id); if (!c) { PAGE = null; return render(); }
  const g = group(c), r = runway(c), [stText, stCls] = STATUS[g], own = c.name && c.name !== dispName(c) ? c.name : '';
  const secs = g === 'deleted' ? [['det', 'Details'], ['pay', '₹ Paise'], ['plan', 'Record']] : [['plan', 'Plan'], ['pay', '₹ Paise'], ['pt', c.isPTClient ? 'PT ●' : hasReq(c) ? 'PT !' : 'PT'], ...(c.isPTClient || TPC.get(c.id) ? [['tp', 'Training']] : []), ['det', 'Details'], ['wk', 'Workouts']];
  if (!secs.some(s => s[0] === PAGE.sec)) PAGE.sec = secs[0][0];
  main.innerHTML = `<div class="cp">
    <div class="cp-top"><button class="iconb" type="button" data-back aria-label="Wapas">${I.back}</button><span class="st ${stCls}">${stText}</span></div>
    <section class="cp-hero g-${g}">
      <span class="av big">${esc(ini(dispName(c)))}</span>
      <div class="cp-id"><h1 class="disp cp-name">${esc(dispName(c))}</h1>
        <button class="namebtn" type="button" data-aname>${adminName(c) ? I.edit + 'Aapka rakha naam badlo' : I.edit + 'Apne liye naam rakho'}</button>
        ${own ? `<p class="own">Client ne likha: ${esc(own)}</p>` : ''}</div>
      ${c.phone ? `<div class="cp-acts"><a class="pill" href="tel:${esc(c.phone)}">${I.call}Call</a><a class="pill wa" href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">${I.wa}WhatsApp</a></div>` : ''}
      ${g === 'deleted' || g === 'pending' ? '' : `<div class="runway t-${r.tone}"><div class="rw-top"><b class="disp">${r.big}</b><span>${g === 'over' ? 'Plan ' + dt(c.exp) + ' ko khatam hua' : g === 'band' ? (c.status === 'rejected' ? 'Request reject ki' : 'Access band hai') : c.unlimited ? 'Unlimited plan' : 'baaki, ' + dt(c.exp) + ' tak'}</span></div>
        ${railHtml(r)}${!c.unlimited && c.from && g === 'active' && r.total ? `<div class="rw-ends"><span>Shuru ${dts(c.from)}</span><span>${r.used} / ${r.total} din</span><span>Khatam ${dts(c.exp)}</span></div>` : !c.unlimited && c.from && g !== 'band' ? `<div class="rw-ends"><span>${dts(c.from)}</span><span>${dts(c.exp)}</span></div>` : ''}</div>`}
    </section>
    <div class="seg" role="tablist">${secs.map(([k, t]) => `<button type="button" role="tab" data-sec="${k}" aria-selected="${k === PAGE.sec}">${t}</button>`).join('')}</div>
    <div class="cp-body" id="cpBody"></div></div>`;
  const body = $('cpBody');
  if (PAGE.sec === 'plan') g === 'deleted' ? secRecord(c, body) : secPlan(c, body);
  else if (PAGE.sec === 'det') secDetails(c, body);
  else if (PAGE.sec === 'pt') secPT(c, body);
  else if (PAGE.sec === 'tp') secTP(c, body);
  else if (PAGE.sec === 'pay') secPay(c, body);
  else secWorkouts(c, body);
}
/* ---------- training plan (PT Phase 1, D): pt/{uid}/plan/current, read by the client's app ----------
   { name, start 'YYYY-MM-DD', weeks, note, ver, sentAt, by, days: [7: Mon..Sun] }, a day = { rest, name, note, items: [{ ex, name, muscle, k, sets, tgt, km, pace, note }] }.
   Every send also keeps a copy as plan/v<ver> (history). The open editor is a draft on this phone (arcadm_tp_<uid>) until "Client ko bhejo". */
const TDOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], TDOWH = ['Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar', 'Ravivar'];
const TPC = new Map();   /* client id → sent plan (or null) */
let TPD = null, TPDAY = 0;   /* the draft being edited, the open day */
const tpKey = id => 'arcadm_tp_' + id;
const ymdT = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nextMon = () => { const d = new Date(); d.setHours(0, 0, 0, 0); const k = (d.getDay() + 6) % 7; if (k) d.setDate(d.getDate() + 7 - k); return ymdT(d); };
const tpBlank = () => ({ name: '', start: nextMon(), weeks: 4, note: '', days: TDOW.map(() => ({ rest: true, name: '', note: '', items: [] })) });
const tpClone = p => JSON.parse(JSON.stringify({ name: p.name || '', start: p.start || nextMon(), weeks: +p.weeks || 4, note: p.note || '', days: TDOW.map((_, k) => { const d = (p.days || [])[k] || {}; return { rest: !!d.rest || !(d.items || []).length && d.rest !== false, name: d.name || '', note: d.note || '', items: (d.items || []).map(x => ({ ...x })) }; }) }));
async function loadTP(c, force) {
  if (TPC.has(c.id) && !force) return TPC.get(c.id);
  const s = await getDoc(doc(db, 'pt', c.id, 'plan', 'current')); const v = s.exists() ? s.data() : null;
  const p = v ? { ...tpClone(v), ver: +v.ver || 1, sentAt: tsMs(v.sentAt) } : null; TPC.set(c.id, p); return p;
}
function tpDraft(c) {
  if (TPD && TPD.cid === c.id) return TPD;
  let kept = null; try { kept = JSON.parse(localStorage.getItem(tpKey(c.id)) || 'null'); } catch (e) { }
  const cur = TPC.get(c.id);
  TPD = kept && kept.v ? { cid: c.id, v: kept.v, base: kept.base || 0 } : cur ? { cid: c.id, v: tpClone(cur), base: cur.ver } : null;
  return TPD;
}
const tpDirty = c => { const cur = TPC.get(c.id); return !!(TPD && TPD.cid === c.id && JSON.stringify(TPD.v) !== JSON.stringify(cur ? tpClone(cur) : null)); };
function tpKeep(c) { try { if (TPD && tpDirty(c)) localStorage.setItem(tpKey(c.id), JSON.stringify({ v: TPD.v, base: TPD.base, at: now() })); else localStorage.removeItem(tpKey(c.id)); } catch (e) { } }
const tpEx = x => rows().find(r => r.id === x.ex && r.status !== 'deleted') || null;
const tpRun = x => (x.k || (tpEx(x) || {}).k) === 'kt';
const tpLine = x => tpRun(x) ? [(+x.sets > 1 ? x.sets + ' × ' : '') + (x.km ? x.km + ' km' : ''), x.pace ? 'pace ' + x.pace + '/km' : '', x.tgt || ''].filter(Boolean).join(' · ') : `${x.sets || 3} sets${x.tgt ? ' × ' + x.tgt : ''}`;
/* name → library row: exact (case / spaces / brackets ignored), then without the bracket, then a clear "contains" match */
function tpMatch(n) {
  const k = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ''), w = k(n); if (!w) return null;
  const pool = rows().filter(r => r.status !== 'deleted'), nb = x => k(String(x).replace(/\(.*?\)/g, ''));
  return pool.find(r => k(r.name) === w) || pool.find(r => nb(r.name) === nb(n) && !/\(/.test(r.name)) || pool.find(r => nb(r.name) === nb(n))
    || (c => c.length === 1 ? c[0] : null)(pool.filter(r => k(r.name).includes(w) || w.includes(k(r.name)) && k(r.name).length > 5));
}
function tpCheck(v) {
  const e = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.start)) e.push('Start date chuno.');
  if (!(v.weeks >= 1 && v.weeks <= 52)) e.push('Hafte 1 se 52 ke beech rakho.');
  if (!v.days.some(d => !d.rest && d.items.length)) e.push('Kam se kam ek din me exercise jodo.');
  v.days.forEach((d, k) => { if (d.rest) return; if (!d.items.length) e.push(`${TDOW[k]}: exercise jodo ya rest day banao.`);
    d.items.forEach(x => { const s = +x.sets; if (!(s >= 1 && s <= 20)) e.push(`${TDOW[k]} · ${x.name}: sets 1 se 20 ke beech.`);
      if (x.km != null && x.km !== '' && !(+x.km >= 0.05 && +x.km <= 100)) e.push(`${TDOW[k]} · ${x.name}: km 0.05 se 100 ke beech.`);
      if (x.pace && !/^\d{1,2}:[0-5]\d$/.test(x.pace)) e.push(`${TDOW[k]} · ${x.name}: pace aise likho 6:30.`); }); });
  return [...new Set(e)];
}
async function secTP(c, body) {
  body.innerHTML = `<div class="center small-c"><div class="spin"></div></div>`;
  try { await loadTP(c); } catch (x) { if (PAGE && PAGE.id === c.id && PAGE.sec === 'tp') body.innerHTML = `<p class="empty">${x && x.code === 'permission-denied' ? 'Plan padhne ki permission nahi mili. Naye Firestore rules publish karo.' : 'Plan load nahi hua. Internet check karke ↻ dabao.'}</p>`; return; }
  if (!PAGE || PAGE.id !== c.id || PAGE.sec !== 'tp') return;
  tpRender(c, body);
}
function tpRender(c, body) {
  const cur = TPC.get(c.id), D = tpDraft(c), P = ptDoc(c), hasForm = !!(P && P.a);
  const aiBtns = `<div class="tp-ai">${hasForm ? '<button class="btn alt" type="button" data-tpa="prompt">AI ke liye plan prompt copy karo</button>' : ''}<button class="btn alt" type="button" data-tpa="paste">AI ka plan paste karo</button></div>`;
  if (!D) { body.innerHTML = `<div class="card tp-empty"><h3>Training plan</h3><p class="meta">${c.isPTClient ? 'Abhi koi plan nahi bheja. Hafte ke 7 din ka plan banao: har din exercises, sets aur target, ya rest day. Client ko app me "Aaj ka workout" dikhega.' : 'PT band hai. Plan bana sakte ho, client ko tab dikhega jab PT chalu hoga.'}</p>
      <button class="btn wide" type="button" data-tpa="new">+ Naya plan banao</button>${aiBtns}</div>`; return tpWire(c, body); }
  const v = D.v, d = v.days[TPDAY], dirty = tpDirty(c), errs = D.err || [];
  const end = (() => { const s = new Date(v.start + 'T00:00:00'); if (isNaN(s)) return ''; s.setDate(s.getDate() + v.weeks * 7 - 1); return dts(s.getTime()); })();
  body.innerHTML = `<div class="card tp-head"><div class="tp-st">${cur ? `<span class="st st-on">Bheja · v${cur.ver}</span><span class="meta">${dtt(cur.sentAt)}</span>` : '<span class="st st-pend">Abhi bheja nahi</span>'}${dirty ? '<span class="tp-draft">Draft (badlav bheje nahi)</span>' : ''}</div>
      <label class="l" for="tpN">Plan ka naam</label><input class="in" id="tpN" maxlength="60" placeholder="Jaise: Fat loss · Phase 1" value="${esc(v.name)}">
      <div class="two tp-two"><div><label class="l" for="tpS">Shuru (date)</label><input class="in" id="tpS" type="date" value="${esc(v.start)}"></div><div><label class="l" for="tpW">Kitne hafte</label><input class="in" id="tpW" type="number" inputmode="numeric" min="1" max="52" value="${v.weeks}"></div></div>
      <p class="meta" id="tpEnd">${end ? 'Khatam: ' + end : ''}</p>
      <label class="l" for="tpNote">Client ke liye note <span class="meta">(plan ke upar dikhega)</span></label><textarea class="in" id="tpNote" rows="2" maxlength="500" placeholder="Jaise: pehle 2 hafte weight halka rakho, form par dhyan">${esc(v.note)}</textarea></div>
    <div class="card tp-days"><div class="tp-strip" role="tablist">${v.days.map((x, k) => `<button type="button" role="tab" data-tpd="${k}" aria-selected="${k === TPDAY}" class="${x.rest ? 'rest' : ''}"><b>${TDOW[k]}</b><small>${x.rest ? '😴' : x.items.length + ' ex'}</small></button>`).join('')}</div>
      <div class="tp-dayh"><h3>${TDOWH[TPDAY]}</h3><label class="tp-rest"><span>Rest day</span><button class="sw ${d.rest ? 'on' : ''}" type="button" role="switch" aria-checked="${d.rest}" data-tpa="rest" aria-label="Rest day"><i></i></button></label></div>
      ${d.rest ? `<p class="meta">Is din rest. Client ko "Aaj rest day hai" dikhega.</p><label class="l" for="tpDN">Rest day ka note <span class="meta">(zaroori nahi)</span></label><input class="in" id="tpDN" maxlength="200" placeholder="Jaise: 20 min halki walk aur stretching" value="${esc(d.note)}">`
        : `<label class="l" for="tpDn">Din ka naam</label><input class="in" id="tpDn" maxlength="40" placeholder="Jaise: Push · Legs · Easy run" value="${esc(d.name)}">
      <label class="l" for="tpDN">Din ka note <span class="meta">(zaroori nahi)</span></label><input class="in" id="tpDN" maxlength="200" placeholder="Jaise: warm-up 10 min" value="${esc(d.note)}">
      <div class="tp-items">${d.items.map((x, i) => { const r = tpEx(x), run = tpRun(x);
        return `<div class="tp-it" data-ti="${i}"><div class="tp-it-h">${r ? thumb(r) : '<span class="th"></span>'}<span class="sp"><b>${esc(r ? r.name : x.name)}</b>${r ? `<span class="meta">${esc(r.muscle)}</span>` : '<span class="meta amb">List me nahi: client ke app me nayi exercise banegi</span>'}</span>
          <span class="tp-mv"><button class="iconb" type="button" data-tpa="up" data-ti="${i}" aria-label="Upar" ${i ? '' : 'disabled'}>↑</button><button class="iconb" type="button" data-tpa="dn" data-ti="${i}" aria-label="Neeche" ${i < d.items.length - 1 ? '' : 'disabled'}>↓</button><button class="iconb tp-x" type="button" data-tpa="rm" data-ti="${i}" aria-label="Hatao">✕</button></span></div>
          <div class="tp-f ${run ? 'run' : ''}"><label><span>${run ? 'Rounds' : 'Sets'}</span><input class="in" type="number" inputmode="numeric" min="1" max="20" data-tf="sets" data-ti="${i}" value="${esc(x.sets ?? '')}"></label>
            ${run ? `<label><span>km</span><input class="in" type="text" inputmode="decimal" data-tf="km" data-ti="${i}" placeholder="5" value="${esc(x.km ?? '')}"></label><label><span>Pace /km</span><input class="in" type="text" inputmode="numeric" data-tf="pace" data-ti="${i}" placeholder="6:30" value="${esc(x.pace || '')}"></label>`
              : `<label class="g"><span>Target</span><input class="in" type="text" maxlength="30" data-tf="tgt" data-ti="${i}" placeholder="8-10 reps · 30 sec" value="${esc(x.tgt || '')}"></label>`}</div>
          <input class="in tp-note" type="text" maxlength="200" data-tf="note" data-ti="${i}" placeholder="Note (zaroori nahi): jaise 3 sec neeche, RPE 7" value="${esc(x.note || '')}"></div>`; }).join('') || '<p class="meta">Abhi koi exercise nahi.</p>'}</div>
      <button class="btn alt wide" type="button" data-tpa="add">+ Exercise jodo</button>`}
      <div class="tp-copy"><label class="l" for="tpCp">Ye din copy karo</label><div class="row"><select class="in" id="tpCp"><option value="">Kis din me?</option>${TDOW.map((n, k) => k === TPDAY ? '' : `<option value="${k}">${TDOWH[k]}</option>`).join('')}</select><button class="btn alt" type="button" data-tpa="copy">Copy</button></div></div></div>
    ${aiBtns}
    ${errs.length ? `<div class="alert-s tp-err" role="alert"><b>Bhejne se pehle theek karo:</b><br>${errs.map(esc).join('<br>')}</div>` : ''}
    <div class="tp-send"><button class="btn wide" type="button" data-tpa="send">${cur ? 'Badlav client ko bhejo' : 'Client ko bhejo'}</button>
      <div class="tp-links">${dirty && cur ? '<button class="linkb" type="button" data-tpa="undo">Badlav chhodo (bheja hua plan wapas)</button>' : !cur ? '<button class="linkb" type="button" data-tpa="drop">Draft hatao</button>' : ''}${cur ? '<button class="linkb red-t" type="button" data-tpa="end">Plan band karo</button>' : ''}</div></div>`;
  tpWire(c, body);
}
function tpWire(c, body) {
  const D = () => TPD && TPD.cid === c.id ? TPD : null, day = () => D().v.days[TPDAY];
  const re = () => { const y = scrollY; tpRender(c, body); scrollTo(0, y); };
  const edit = f => { f(); if (D()) D().err = null; tpKeep(c); re(); };
  body.oninput = e => { const t = e.target, d = D(); if (!d) return;
    if (t.id === 'tpN') d.v.name = t.value; else if (t.id === 'tpNote') d.v.note = t.value; else if (t.id === 'tpS') d.v.start = t.value;
    else if (t.id === 'tpW') d.v.weeks = Math.round(+t.value) || 0; else if (t.id === 'tpDn') day().name = t.value; else if (t.id === 'tpDN') day().note = t.value;
    else if (t.dataset.tf) { const x = day().items[+t.dataset.ti]; if (!x) return; const f = t.dataset.tf; x[f] = f === 'sets' ? (t.value === '' ? '' : Math.round(+t.value)) : f === 'km' ? (t.value.trim() === '' ? null : +t.value.replace(',', '.')) : t.value; }
    else return;
    if (t.id === 'tpS' || t.id === 'tpW') { const s = new Date(d.v.start + 'T00:00:00'); const el = $('tpEnd'); if (el) { if (!isNaN(s) && d.v.weeks >= 1) { s.setDate(s.getDate() + d.v.weeks * 7 - 1); el.textContent = 'Khatam: ' + dts(s.getTime()); } else el.textContent = ''; } }
    tpKeep(c); const st = body.querySelector('.tp-st'); if (st && !st.querySelector('.tp-draft') && tpDirty(c)) st.insertAdjacentHTML('beforeend', '<span class="tp-draft">Draft (badlav bheje nahi)</span>'); };
  body.onclick = async e => {
    const dd = e.target.closest('[data-tpd]'); if (dd) { TPDAY = +dd.dataset.tpd; return re(); }
    const b = e.target.closest('[data-tpa]'); if (!b) return; const a = b.dataset.tpa, i = +b.dataset.ti;
    if (a === 'new') { TPD = { cid: c.id, v: tpBlank(), base: 0 }; const P = ptDoc(c), n = P && P.a && P.a.daysPerWeek; if (n) { const on = [[0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]][n - 1]; on.forEach(k => TPD.v.days[k].rest = false); } TPDAY = 0; tpKeep(c); return re(); }
    if (a === 'prompt') { const P = ptDoc(c); if (P && P.a) return promptSheet(c, 'Training plan ka AI prompt', tpPrompt(c, P), 'aiPlanAt'); return; }
    if (a === 'paste') return tpPaste(c, body);
    if (!D()) return;
    if (a === 'rest') return edit(() => { const d = day(); d.rest = !d.rest; });
    if (a === 'add') return tpPick(x => edit(() => { const d = day(); d.rest = false; d.items.push(x); }));
    if (a === 'rm') { const x = day().items[i]; return confirmAcc(`${x.name} hatana hai?`, `${TDOWH[TPDAY]} se ye exercise hat jayegi.`, 'Haan, hatao', () => edit(() => day().items.splice(i, 1))); }
    if (a === 'up' || a === 'dn') return edit(() => { const it = day().items, j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; });
    if (a === 'copy') { const k = $('tpCp').value; if (k === '') return toast('Pehle din chuno', true); const to = +k, from = JSON.parse(JSON.stringify(day()));
      const go = () => { edit(() => { D().v.days[to] = from; }); toast(`${TDOWH[TPDAY]} → ${TDOWH[to]} copy ho gaya ✓`); };
      return D().v.days[to].items.length ? confirmAcc(`${TDOWH[to]} badalna hai?`, `${TDOWH[to]} ka abhi wala plan hat ke ${TDOWH[TPDAY]} jaisa ho jayega.`, 'Haan, copy karo', go) : go(); }
    if (a === 'drop') return confirmAcc('Draft hatana hai?', 'Ye plan abhi client ko bheja nahi gaya. Hatane ke baad wapas nahi aayega.', 'Haan, hatao', () => { try { localStorage.removeItem(tpKey(c.id)); } catch (x) { } TPD = null; re(); });
    if (a === 'undo') return confirmAcc('Badlav chhodne hain?', 'Jo plan client ke paas hai wahi wapas aa jayega.', 'Haan, chhodo', () => { try { localStorage.removeItem(tpKey(c.id)); } catch (x) { } TPD = null; re(); });
    if (a === 'end') return confirmAcc(`${dispName(c)} ka plan band karna hai?`, 'Client ke app se training plan hat jayega. Purane workouts nahi mitenge.', 'Haan, band karo', async () => {
      try { await deleteDoc(doc(db, 'pt', c.id, 'plan', 'current')); TPC.set(c.id, null); try { localStorage.removeItem(tpKey(c.id)); } catch (x) { } TPD = null; toast('Plan band ho gaya'); re(); }
      catch (x) { toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Nahi hua. Dobara try karo.', true); } });
    if (a === 'send') {
      const v = D().v; v.name = v.name.trim().slice(0, 60); v.note = v.note.trim().slice(0, 500);
      const err = tpCheck(v); if (err.length) { D().err = err; re(); const el = body.querySelector('.tp-err'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const cur = TPC.get(c.id), ver = (cur ? cur.ver : 0) + 1;
      const days = v.days.map(d => d.rest || !d.items.length ? { rest: true, name: '', note: String(d.note || '').trim().slice(0, 200), items: [] } : { rest: false, name: String(d.name || '').trim().slice(0, 40), note: String(d.note || '').trim().slice(0, 200),
        items: d.items.map(x => { const r = tpEx(x), run = tpRun(x), o = { ex: r ? r.id : null, name: (r ? r.name : x.name).slice(0, 60), muscle: r ? r.muscle : x.muscle || '', k: r ? r.k : x.k || '', sets: Math.round(+x.sets) };
          if (run) { if (x.km != null && x.km !== '') o.km = Math.round(+x.km * 100) / 100; if (x.pace) o.pace = x.pace; } else if (x.tgt) o.tgt = String(x.tgt).trim().slice(0, 30);
          if (x.note && String(x.note).trim()) o.note = String(x.note).trim().slice(0, 200); return o; }) });
      const data = { name: v.name || 'Training plan', start: v.start, weeks: v.weeks, note: v.note, days, ver, sentAt: serverTimestamp(), by: USER.email };
      b.disabled = true; b.textContent = 'Bhej rahe hain…';
      try { const bt = writeBatch(db); bt.set(doc(db, 'pt', c.id, 'plan', 'current'), data); bt.set(doc(db, 'pt', c.id, 'plan', 'v' + ver), data); await bt.commit();
        try { localStorage.removeItem(tpKey(c.id)); } catch (x) { } TPD = null; await loadTP(c, true); toast(`Plan bhej diya ✓ (v${ver}). Client ko app kholte hi dikhega.`); re(); }
      catch (x) { b.disabled = false; b.textContent = 'Client ko bhejo'; toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye Firestore rules publish karo.' : 'Plan nahi gaya. Internet check karke dobara try karo.', true); } }
  };
}
/* add an exercise: search + body part, Running first */
function tpPick(cb) {
  let fq = '', fm = 'All';
  const pool = () => rows().filter(r => r.status !== 'deleted' && (fm === 'All' || r.muscle === fm) && (!fq || r.name.toLowerCase().includes(fq.toLowerCase()))).slice(0, 80);
  const list = () => pool().map(r => `<button type="button" class="tp-pick" data-pid="${esc(r.id)}">${thumb(r)}<span class="sp"><b>${esc(r.name)}</b><span class="meta">${esc(r.muscle)} · ${esc(r.equip)}</span></span><span class="tp-plus">+</span></button>`).join('') || '<p class="meta">Kuch nahi mila.</p>';
  const { m, close } = sheet(`<h2>Exercise jodo</h2><input class="in" id="tpQ" type="search" placeholder="Naam se dhoondo" autocomplete="off">
    <div class="chips tp-chips">${['All', 'Running', ...MUSCLES.filter(x => x !== 'Running')].map(x => `<button type="button" data-tm="${x}" aria-pressed="${x === 'All'}">${x === 'All' ? 'Sab' : x}</button>`).join('')}</div>
    <div class="tp-plist" id="tpL">${list()}</div>`);
  m.querySelector('.sheet').classList.add('tp-sheet');
  m.addEventListener('input', e => { if (e.target.id === 'tpQ') { fq = e.target.value.trim(); $('tpL').innerHTML = list(); } });
  m.addEventListener('click', e => { const t = e.target.closest('[data-tm]'); if (t) { fm = t.dataset.tm; m.querySelectorAll('[data-tm]').forEach(x => x.setAttribute('aria-pressed', x === t)); $('tpL').innerHTML = list(); return; }
    const p = e.target.closest('[data-pid]'); if (!p) return; const r = rows().find(x => x.id === p.dataset.pid); if (!r) return; close();
    cb(r.k === 'kt' ? { ex: r.id, name: r.name, muscle: r.muscle, k: 'kt', sets: 1, km: null, pace: '' } : { ex: r.id, name: r.name, muscle: r.muscle, k: r.k, sets: 3, tgt: r.k === 'sec' ? '30 sec' : r.k === 'min' ? '10 min' : r.k === 'd' || r.k === 'wd' ? '20 m' : '8-12 reps' }); });
}
/* the AI's plan (JSON) → draft */
function tpParse(txt) {
  const t = String(txt).replace(/```(json)?/gi, '').trim(), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  const v = tpBlank(); v.name = String(j.name || '').slice(0, 60); v.note = String(j.note || '').slice(0, 500); if (+j.weeks >= 1 && +j.weeks <= 52) v.weeks = Math.round(+j.weeks); if (/^\d{4}-\d{2}-\d{2}$/.test(j.start || '')) v.start = j.start;
  const miss = [], key = s => String(s || '').slice(0, 3).toLowerCase();
  (Array.isArray(j.days) ? j.days : []).forEach((d, n) => { const k = d.day ? TDOW.findIndex(x => x.toLowerCase() === key(d.day)) : n; if (k < 0 || k > 6) return;
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 30).map(x => { const r = tpMatch(x.name); if (!r) miss.push(String(x.name || '?'));
      const run = r ? r.k === 'kt' : !!(x.km || x.pace);
      return { ex: r ? r.id : null, name: r ? r.name : String(x.name || 'Exercise').slice(0, 60), muscle: r ? r.muscle : '', k: r ? r.k : run ? 'kt' : 'wr', sets: Math.max(1, Math.min(20, Math.round(+x.sets || (run ? 1 : 3)))),
        ...(run ? { km: +x.km > 0 ? +x.km : null, pace: /^\d{1,2}:[0-5]\d$/.test(x.pace || '') ? x.pace : '' } : { tgt: String(x.target || x.tgt || x.reps || '').slice(0, 30) }), note: String(x.note || '').slice(0, 200) }; });
    v.days[k] = { rest: !!d.rest || !items.length, name: String(d.name || '').slice(0, 40), note: String(d.note || '').slice(0, 200), items }; });
  return { v, miss };
}
function tpPaste(c, body) {
  const { m, close } = sheet(`<h2>AI ka plan paste karo</h2><p class="meta">AI ne jo JSON diya (\`{ "name": … "days": [ … ] }\`) wo poora yahan paste karo. Bhejne se pehle editor me dekh sakte ho.</p>
    <textarea class="in pt-prompt" id="tpTx" placeholder='{ "name": "Fat loss · Phase 1", "weeks": 4, "days": [ … ] }'></textarea><p class="err" id="tpTxE" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Editor me kholo</button></div>`);
  m.addEventListener('click', e => { if (!e.target.closest('[data-ok]')) return; let r;
    try { r = tpParse($('tpTx').value); } catch (x) { $('tpTxE').textContent = 'Ye JSON padh nahi paya. AI se kaho "sirf JSON do" aur poora paste karo.'; return; }
    if (!r.v.days.some(d => !d.rest)) { $('tpTxE').textContent = 'Isme koi workout day nahi mila.'; return; }
    const go = () => { close(); TPD = { cid: c.id, v: r.v, base: (TPC.get(c.id) || {}).ver || 0 }; TPDAY = Math.max(0, r.v.days.findIndex(d => !d.rest)); tpKeep(c); tpRender(c, body); toast(r.miss.length ? `Plan khul gaya. ${r.miss.length} exercise list me nahi mili (peeli line), check karo.` : 'Plan editor me khul gaya ✓. Check karke bhejo.'); };
    if (TPD && TPD.cid === c.id && tpDirty(c)) return confirmAcc('Abhi wala draft badalna hai?', 'Editor ka abhi wala draft hat ke AI wala plan aa jayega.', 'Haan, badlo', go);
    go(); });
}
function tpPrompt(c, P) {
  const names = MUSCLES.map(mu => { const r = rows().filter(x => x.muscle === mu && x.status !== 'deleted'); return r.length ? `${mu}: ${r.map(x => x.name).join(' | ')}` : ''; }).filter(Boolean).join('\n');
  return `${profileText(c, P.a, P)}

TASK
Make a weekly training plan for this client. The same 7-day week repeats for the number of weeks you choose (usually 4). Respect injuries, medical conditions, level, days per week, session length and equipment.

REPLY FORMAT
First write 3–5 short lines in simple Hinglish explaining the plan for me. Then give ONLY this JSON in one code block:
{
  "name": "short plan name, e.g. Fat loss · Phase 1",
  "weeks": 4,
  "note": "one or two lines for the client, simple Hinglish",
  "days": [
    { "day": "Mon", "name": "Push", "note": "optional", "items": [
      { "name": "<exact exercise name from the list>", "sets": 4, "target": "8-10 reps", "note": "optional, e.g. RPE 7" },
      { "name": "Easy Run", "sets": 1, "km": 5, "pace": "6:45", "note": "conversational pace" } ] },
    { "day": "Tue", "rest": true, "note": "20 min easy walk" }
  ]
}
RULES
- Give all 7 days, Mon to Sun. A rest day is { "day": "...", "rest": true }.
- Use ONLY exercise names exactly as written in the list below.
- Runs (Running list): give "km" and, if useful, "pace" as m:ss per km; "sets" = rounds (e.g. Intervals: sets 6, km 0.4).
- Other exercises: "target" like "8-10 reps", "12 reps", "30 sec", "10 min", max 30 characters.
- sets 1–20. Keep notes short.

EXERCISE LIST
${names}`;
}
/* Plan: approve / give / extend / unlimited / resume, and the risky actions at the bottom */
let PAYASK = null;   /* { id, note, n }: right after a plan was given, the Plan section asks for the payment */
function secPlan(c, body) {
  const ask = PAYASK && PAYASK.id === c.id && PAY.length === PAYASK.n ? PAYASK : null;
  const g = group(c), extendable = g === 'active' && !c.unlimited, resumable = g === 'band' && (c.unlimited || (c.exp && c.exp > now()));
  const title = g === 'pending' ? 'Plan chuno' : extendable ? 'Plan badhao' : 'Naya plan do';
  const note = g === 'pending' ? 'Din aaj se ginne shuru honge.' : extendable ? 'Jitne din chunoge, abhi ke end date (' + dt(c.exp) + ') ke baad jud jayenge.' : g === 'active' ? 'Unlimited hata ke aaj se naya plan shuru hoga.' : 'Naya plan aaj se shuru hoga.';
  const chips = extendable ? PLANS.filter(p => p[0] !== 'unl').map(([d, t]) => [d, '+' + t]) : g === 'active' ? PLANS.filter(p => p[0] !== 'unl') : PLANS;
  body.innerHTML = `${ask ? `<div class="card payask"><span class="pa-ic" aria-hidden="true">₹</span><span class="sp"><b>Plan de diya ✓ Paise mile?</b><span class="meta">${esc(ask.note)} ka payment yahin likh lo.</span></span><button class="btn sm" type="button" data-paask>+ Payment</button><button class="pa-x" type="button" data-panot aria-label="Baad me">×</button></div>` : ''}${g === 'pending' ? `<div class="card"><h3>Request</h3><p class="meta">${dtt(c.req)} ko aayi. ${esc(c.name || 'Client')} ne apni details bhari hain, Details me dekho.</p>
      <label class="l" for="anm">Aapke liye naam <span class="tag-pv">sirf aapko dikhega</span></label><input class="in" id="anm" maxlength="40" autocomplete="off" value="${esc(adminName(c) || c.name || '')}" placeholder="Jaise: Rahul (Gym, subah 7 baje)">
      <label class="pt-chk"><input type="checkbox" id="aPT" ${hasReq(c) ? 'checked' : ''}><span class="sp"><b>PT client bhi banao</b><span class="meta">${hasReq(c) ? 'Isne PT ki request bheji hai. ' : ''}App me PT form aur Sunday check-in khulenge.</span></span></label></div>` : ''}
    <div class="card"><h3>${title}</h3><p class="meta">${note}</p>
      <div class="pchips">${chips.map(([d, t]) => `<button type="button" data-d="${d}" aria-pressed="false">${t}</button>`).join('')}</div>
      <div class="cday"><input class="in" id="cD" type="number" inputmode="numeric" min="1" max="3650" step="1" placeholder="Apne din likho"><span class="meta">din</span></div>
      <p class="err" id="cErr" role="alert"></p>
      <button class="btn wide" type="button" data-go>${g === 'pending' ? 'Approve karo' : extendable ? 'Plan badhao' : 'Plan do'}</button>
      ${extendable ? '<button class="btn alt wide" type="button" data-unl>∞ Unlimited kar do</button>' : ''}
      ${resumable ? `<button class="btn alt wide" type="button" data-resume>↺ Pehle wala plan wapas chalu karo (${c.unlimited ? 'Unlimited' : Math.ceil(left(c)) + ' din baaki'})</button>` : ''}</div>
    ${g === 'pending' ? `<div class="card danger"><h3>Request reject karo</h3><p class="meta">App nahi khulegi. Baad me chaho to plan de sakte ho.</p><button class="btn red wide" type="button" data-rej>Reject karo</button></div>`
      : `<div class="card danger"><h3>Khatre wale kaam</h3>
        ${g !== 'band' ? '<p class="meta">Access band karne se app turant band ho jayegi. Data mitega nahi.</p><button class="btn red wide" type="button" data-rev>🔒 Access band karo</button>' : ''}
        ${g === 'over' || g === 'band' ? '<p class="meta">Delete karne se iska saara workout data hamesha ke liye mit jayega. Details ka record Deleted me rahega.</p><button class="btn red wide" type="button" data-udel>🗑 User delete karo</button>' : ''}</div>`}`;
  let pick = null; const err = t => { $('cErr').textContent = t; };
  body.oninput = e => { if (e.target.id === 'cD') { pick = null; body.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', 'false')); err(''); } };
  const busy = on => body.querySelectorAll('button').forEach(b => b.disabled = on);
  const run = async (fn, okMsg) => { busy(true); try { await fn(); toast(okMsg); await loadCl(); render(); return true; }
    catch (x) { busy(false); err(x && x.code === 'permission-denied' ? 'Permission nahi mili. Admin account se login ho? Rules publish hue?' : 'Save nahi hua. Internet check karke dobara try karo.'); } };
  body.onclick = e => {
    if (e.target.closest('[data-paask]')) return paySheet(null, c, { note: ask.note });
    if (e.target.closest('[data-panot]')) { PAYASK = null; return render(); }
    const d = e.target.closest('[data-d]');
    if (d) { pick = d.dataset.d === 'unl' ? 'unl' : +d.dataset.d; $('cD').value = ''; err(''); body.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', b === d)); return; }
    if (e.target.closest('[data-go]')) {
      let days = pick; const typed = $('cD').value.trim();
      if (days == null && typed) { if (!/^\d{1,4}$/.test(typed) || +typed < 1 || +typed > 3650) return err('Din 1 se 3650 ke beech likho.'); days = +typed; }
      if (days == null) return err('Pehle plan chuno ya din likho.');
      const from = extendable ? Math.max(c.exp || 0, now()) : now(), start = extendable ? (c.from || now()) : now(), patch = planPatch(days, from, start);
      if (g === 'pending' || !c.approvedAt) patch.approvedAt = serverTimestamp();
      const wantPT = !!($('aPT') && $('aPT').checked); if (wantPT) Object.assign(patch, { isPTClient: true, ptAt: serverTimestamp(), ptBy: USER.email });
      const until = days === 'unl' ? null : from + days * DAY, act = g === 'pending' ? 'approve' : extendable ? 'extend' : 'renew', an = $('anm') ? $('anm').value : null;
      return run(async () => { await setAcc(c, patch, act, { days, until, ...(wantPT ? { pt: true } : {}) }); if (an != null) await saveAdminName(c, an); },
        `${an != null && an.trim() ? an.trim() : dispName(c)}: ${days === 'unl' ? 'Unlimited' : dt(until) + ' tak'} ✓`)
        .then(ok => { if (ok) { PAYASK = { id: c.id, note: days === 'unl' ? 'Unlimited plan' : days + ' din plan', n: PAY.length }; render(); } });
    }
    if (e.target.closest('[data-unl]')) return run(() => setAcc(c, planPatch('unl', now(), c.from), 'unlimited', { days: 'unl' }), `${dispName(c)}: Unlimited ✓`);
    if (e.target.closest('[data-resume]')) return run(() => setAcc(c, { status: 'active' }, 'resume', { until: c.unlimited ? null : c.exp }), 'Wapas chalu ho gaya ✓');
    if (e.target.closest('[data-udel]')) return confirmAcc(`${dispName(c)} ko delete karna hai?`,
      'Iska saara workout data hamesha ke liye mit jayega aur app nahi khulegi. Naam, number aur plan ka record Deleted list me rahega.', 'Haan, delete karo',
      async () => { try { await adminDelete(c); toast(`${dispName(c)} delete ho gaya`); await loadCl(); if (PAGE) PAGE.sec = 'det'; render(); }
        catch (x) { toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Delete nahi hua. Internet check karke dobara try karo.', true); } });
    const rv = e.target.closest('[data-rev],[data-rej]');
    if (rv) { const rej = rv.hasAttribute('data-rej');
      return confirmAcc(rej ? `${dispName(c)} ki request reject karni hai?` : `${dispName(c)} ka access abhi band karna hai?`,
        rej ? 'App nahi khulegi. Baad me chaho to plan de sakte ho.' : 'App turant band ho jayegi. Data mitega nahi, baad me wapas chalu kar sakte ho.', rej ? 'Haan, reject' : 'Haan, band karo',
        async () => { try { await setAcc(c, { status: rej ? 'rejected' : 'revoked' }, rej ? 'reject' : 'revoke'); toast(rej ? 'Reject kar diya' : 'Access band kar diya'); await loadCl(); render(); } catch (x) { toast('Kaam nahi hua. Dobara try karo.', true); } }); }
  };
}
/* Record (deleted clients): what is left, and the permanent remove */
function secRecord(c, body) {
  body.innerHTML = `<div class="card"><h3>${c.deletedBy === 'admin' ? 'Aapne user delete kiya' : 'Client ne khud account delete kiya'}</h3><p class="meta">${dtt(c.del || c.upd)}. Workout data mit chuka hai, sirf ye record bacha hai.</p>
      <dl class="dl"><div><dt>Plan</dt><dd>${planLine(c)}</dd></div>${tsMs(c.approvedAt) ? `<div><dt>Approve hua tha</dt><dd>${dt(tsMs(c.approvedAt))}</dd></div>` : ''}${c.req ? `<div><dt>Signup</dt><dd>${dt(c.req)}</dd></div>` : ''}</dl></div>
    <div class="card danger"><h3>Record hamesha ke liye hatao</h3><p class="meta">Naam, number aur plan ka record bhi mit jayega. Agar ye dobara signup kare to naye client ki tarah aayega.</p><button class="btn red wide" type="button" data-purge>Hamesha ke liye hatao</button></div>`;
  body.onclick = e => { if (!e.target.closest('[data-purge]')) return;
    confirmAcc(`${dispName(c)} ka record hamesha ke liye hatana hai?`, 'Ye wapas nahi aayega.', 'Haan, hatao', async () => {
      try { await deleteDoc(doc(db, 'access', c.id)); await deleteDoc(doc(db, 'admin_notes', c.id)).catch(() => { }); await deleteDoc(doc(db, 'pt', c.id)).catch(() => { });
        await addDoc(collection(db, 'access_log'), { uid: c.id, email: c.email || '', name: c.name || '', action: 'purge', by: USER.email, at: serverTimestamp() });
        toast('Record hata diya'); await loadCl(); history.back(); } catch (x) { toast('Kaam nahi hua. Dobara try karo.', true); } }); };
}
/* Details: everything known about the client, the admin's name and number edit, and this client's log */
function secDetails(c, body) {
  const W = { pay: 'Payment likha', payEdit: 'Payment badla', payDel: 'Payment hataya', approve: 'Approve kiya', extend: 'Plan badhaya', unlimited: 'Unlimited kiya', revoke: 'Access band kiya', reject: 'Reject kiya', renew: 'Naya plan diya', resume: 'Wapas chalu kiya', phone: 'Number badla', delete: 'User delete kiya', name: 'Apna naam rakha', pt_on: 'PT chalu kiya', pt_off: 'PT band kiya' };
  const mine = CLOG.filter(l => l.uid === c.id).slice(0, 12), del = group(c) === 'deleted';
  const row = (k, v, act) => `<div><dt>${k}</dt><dd>${v}${act || ''}</dd></div>`;
  body.innerHTML = `<div class="card"><h3>Client</h3><dl class="dl">
      ${row('Aapke liye naam', adminName(c) ? esc(adminName(c)) : '<span class="meta">Nahi rakha</span>', `<button class="ed" type="button" data-aname aria-label="Naam badlo">${I.edit}</button>`)}
      ${row('Client ka apna naam', esc(c.name || '—'))}
      ${row('Mobile', c.phone ? esc(fmtPh(c.phone)) : '<span class="noph">Nahi diya</span>', del ? '' : `<button class="ed" type="button" data-ph aria-label="Number badlo">${I.edit}</button>`)}
      ${row('Email', `<span class="brk">${esc(c.email || '—')}</span>`)}
      ${row('Age', c.age ? c.age + ' years' : '—')}${row('Gender', esc(c.gender || '—'))}</dl></div>
    <div class="card"><h3>Plan aur login</h3><dl class="dl">
      ${row('Plan', group(c) === 'pending' ? 'Abhi nahi' : planLine(c))}
      ${row('Signup', c.req ? dtt(c.req) : '—')}${row('Approve hua', tsMs(c.approvedAt) ? dt(tsMs(c.approvedAt)) : '—')}
      ${c.session && c.session.dev ? row('Login phone', esc(c.session.dev) + (tsMs(c.session.at) ? `<span class="meta"> (${dtt(tsMs(c.session.at))})</span>` : '')) : ''}</dl></div>
    <div class="card"><h3>Is client ke badlav</h3>${mine.length ? `<div class="log">${mine.map(logLine(W)).join('')}</div>` : '<p class="meta">Abhi koi badlav nahi.</p>'}</div>`;
  body.onclick = e => { if (e.target.closest('[data-ph]')) return phSheet(c); };
}
/* Workouts: read-only history of the client (admin can read users/{uid}) */
async function secWorkouts(c, body) {
  if (group(c) === 'deleted') { body.innerHTML = '<p class="empty">Data mit chuka hai.</p>'; return; }
  let W = WCACHE.get(c.id);
  if (!W) { body.innerHTML = '<div class="center small-c"><div class="spin"></div></div>';
    try { const [m, ws, rs] = await Promise.all([getDoc(doc(db, 'users', c.id)), getDocs(collection(db, 'users', c.id, 'workouts')), getDocs(collection(db, 'users', c.id, 'runs'))]);
      W = { custom: m.exists() ? (m.data().custom || []) : [], ws: ws.docs.map(d => d.data()).filter(w => w && isFinite(w.start)).sort((a, b) => b.start - a.start), runs: rs.docs.map(d => d.data()) };
      WCACHE.set(c.id, W); }
    catch (x) { if (PAGE && PAGE.id === c.id && PAGE.sec === 'wk') body.innerHTML = `<p class="empty">${x && x.code === 'permission-denied' ? 'Workouts padhne ki permission nahi mili. Naye rules publish karo.' : 'Workouts load nahi hue. Internet check karke ↻ dabao.'}</p>`; return; }
    if (!PAGE || PAGE.id !== c.id || PAGE.sec !== 'wk') return; }
  const ws = W.ws, month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const last = ws[0], ago = last ? Math.round((new Date().setHours(0, 0, 0, 0) - new Date(last.start).setHours(0, 0, 0, 0)) / DAY) : null, d30 = ws.filter(w => w.start > now() - 30 * DAY).length;
  const km = W.runs.reduce((a, r) => a + (+r.km || 0), 0);
  body.innerHTML = `<div class="stats"><div><b class="disp">${ws.length}</b><span>Total workouts</span></div><div><b class="disp">${d30}</b><span>Last 30 din</span></div>
      <div><b class="disp">${ago == null ? '—' : ago <= 0 ? 'Aaj' : ago === 1 ? 'Kal' : ago + ' din'}</b><span>Last workout${last ? ' · ' + dts(last.start) : ''}</span></div>${W.runs.length ? `<div><b class="disp">${Math.round(km * 10) / 10}</b><span>Run km</span></div>` : ''}</div>
    ${ws.length ? `<div class="wlist">${ws.slice(0, 120).map(w => { const d = new Date(w.start), sets = w.items.reduce((a, it) => a + it.sets.filter(s => s.done).length, 0),
        vol = w.items.reduce((a, it) => a + it.sets.reduce((b, s) => b + (s.done ? (s.w || 0) * (s.r || 0) : 0), 0), 0), mins = Math.round(((w.end || w.start) - w.start) / 60000);
      return `<details class="wk"><summary><span class="wd"><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-IN', { month: 'short' })}</small></span>
        <span class="sp"><b>${esc(w.name || 'Workout')}</b><span class="meta">${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}, ${mins} min, ${sets} sets${vol ? ', ' + Math.round(vol).toLocaleString('en-IN') + ' kg' : ''}</span></span>${I.chev}</summary>
        <div class="wx">${w.items.map(it => { const ex = exInfo(it.ex, W.custom);
          return `<div class="wxi"><b>${esc(ex.name)}</b><span class="sets">${it.sets.map((s, i) => `<span class="${s.done ? '' : 'skip'}">${setText(ex, s)}</span>`).join('')}</span>${it.note ? `<span class="wxn">📝 ${esc(it.note)}</span>` : ''}</div>`; }).join('') || '<p class="meta">Koi exercise nahi</p>'}</div></details>`; }).join('')}</div>`
      : `<p class="empty">${group(c) === 'pending' ? 'Approval ke baad yahan workouts dikhenge.' : 'Abhi tak koi workout save nahi hua.'}</p>`}`;
}
/* exercise name and set format, same rules as the app (built-in, admin-added, or the client's own) */
function exInfo(id, custom) {
  const r = rows().find(x => x.id === id); if (r) return r;
  const b = LIB0.find(e => e.id === id); if (b) return { ...b, k: autoType(b) };
  const u = (custom || []).find(e => e.id === id); if (u) return { ...u, k: u.k || autoType(u) };
  return { id, name: 'Exercise', k: 'wr' };
}
const kgf = v => (Math.round((+v || 0) * 10) / 10).toLocaleString('en-IN');
function setText(ex, s) { const r = s.r || 0, k = ex.k || (ex.muscle === 'Running' ? 'kt' : 'wr');
  if (k === 'kt') { const t = Math.round(r), p = s.km > 0 && r > 0 ? r / s.km : 0, mm = x => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`; return `${kgf(s.km)} km · ${mm(t)}${p ? ` (${mm(p)}/km)` : ''}`; }
  return k === 'r' ? `${r} reps` : k === 'sec' ? `${r} sec` : k === 'min' ? `${r} min` : k === 'd' ? `${r} m` : k === 'wd' ? `${kgf(s.w)} kg × ${r} m` : `${kgf(s.w)} × ${r}`; }

/* the admin's own name for a client */
function nameSheet(c) {
  const { m, close } = sheet(`<h2>Apne liye naam</h2><p class="meta">Ye naam sirf aapko admin app me dikhega. Client ko pata nahi chalega. Khaali chhodoge to client ka apna naam dikhega.</p>
    <label class="l" for="anN">Naam</label><input class="in" id="anN" maxlength="40" autocomplete="off" value="${esc(adminName(c))}" placeholder="${esc(c.name || 'Jaise: Rahul (subah 7 baje)')}">
    <p class="err" id="anErr" role="alert"></p><div class="two"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
  const inp = $('anN'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  m.addEventListener('click', async e => { const ok = e.target.closest('[data-ok]'); if (!ok) return; ok.disabled = true;
    try { const ch = await saveAdminName(c, inp.value); close(); if (ch) { toast('Naam save ho gaya ✓'); await loadCl(); render(); } }
    catch (x) { ok.disabled = false; $('anErr').textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish karo.' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
/* admin adds or changes a client's number; phoneAt makes the client's app take it into their profile */
function phSheet(c) {
  const { m, close } = sheet(`<h2>${c.phone ? 'Number badlo' : 'Number daalo'}</h2><p class="meta">${esc(dispName(c))}</p>
    <label class="l" for="phN">Mobile number</label><input class="in" id="phN" type="tel" inputmode="tel" autocomplete="off" maxlength="16" placeholder="98765 43210" value="${esc(fmtPh(c.phone || ''))}">
    <p class="hint">10 digit number par +91 apne aap lag jayega. Doosre desh ka number + ke saath likho.</p>
    <p class="err" id="phErr" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
  const inp = $('phN'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  m.oninput = () => { $('phErr').textContent = ''; inp.classList.remove('bad'); };
  m.addEventListener('click', async e => { const ok = e.target.closest('[data-ok]'); if (!ok) return;
    const ph = normPhone(inp.value);
    if (!ph) { $('phErr').textContent = 'Mobile number sahi likho (10 digit, jaise 98765 43210).'; inp.classList.add('bad'); inp.focus(); return; }
    if (ph === c.phone) return close();
    ok.disabled = true;
    try { await setAcc(c, { phone: ph, phoneAt: Date.now(), phoneBy: USER.email }, 'phone', { phone: ph, before: c.phone || null });
      close(); toast(`${dispName(c)}: ${fmtPh(ph)} ✓`); await loadCl(); render(); }
    catch (x) { ok.disabled = false; $('phErr').textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili. Admin account se login ho?' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
function confirmAcc(title, text, yes, onYes) {
  const { m, close } = sheet(`<h2>${esc(title)}</h2><p class="meta">${esc(text)}</p><div class="two"><button class="btn alt" type="button" data-x>Nahi</button><button class="btn red" type="button" data-ok>${esc(yes)}</button></div>`);
  m.addEventListener('click', async e => { if (e.target.closest('[data-ok]')) { close(); await onYes(); } });
}
function waSheet() {
  const { m, close } = sheet(`<h2>Clients ke liye WhatsApp number</h2><p class="meta">Pending, band ya plan khatam hone par clients ko isi number ka WhatsApp button dikhega.</p>
    <label class="l" for="waN">Number (country code ke saath)</label><input class="in" id="waN" type="tel" inputmode="tel" maxlength="20" value="${WA ? '+' + esc(WA) : ''}" placeholder="+91 98765 43210">
    <p class="err" id="waErr" role="alert"></p><div class="two"><button class="btn alt" type="button" data-x>Cancel</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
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
  main.innerHTML = `<button class="backl" type="button" data-go="more">${I.back}More</button><div class="pg-head"><h1 class="disp">Exercises</h1><span class="pg-count">${all.filter(r => r.status !== 'deleted').length}</span></div><div class="tools"><input class="in" id="q" type="search" placeholder="Exercise search karo…" value="${esc(q)}" autocomplete="off"></div>
    <div class="chips">${['All', 'Running', ...MUSCLES.filter(m => m !== 'Running')].map(m => `<button type="button" data-m="${m}" aria-pressed="${m === mus}">${m === 'All' ? 'Sab' : m}</button>`).join('')}</div>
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
  main.innerHTML = `<button class="backl" type="button" data-go="more">${I.back}More</button><div class="pg-head"><h1 class="disp">Record</h1><span class="pg-count">exercise library ke badlav</span></div><div class="sum"><div><b>${added.length}</b><span>Naye</span></div><div><b>${all.filter(r => r.status === 'edited').length}</b><span>Badle</span></div><div><b>${all.filter(r => r.status === 'deleted').length}</b><span>Hataye</span></div><div><b>${added.filter(r => !hasPhoto(r)).length}</b><span>Image baaki</span></div></div>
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
  if (PAGE) { if (e.target.closest('[data-back]')) return history.back();
    const s = e.target.closest('[data-sec]'); if (s) return setSec(s.dataset.sec);
    const c = CL.find(x => x.id === PAGE.id); if (c && e.target.closest('[data-aname]')) return nameSheet(c);
    return; }
  const gm = e.target.closest('[data-go]'); if (gm) { tab = gm.dataset.go; render(); return scrollTo(0, 0); }
  if (e.target.closest('[data-gopay]')) { tab = 'pay'; payMonth = null; render(); return scrollTo(0, 0); }
  if (tab === 'pay') { const pm = e.target.closest('[data-pm]'); if (pm && !pm.disabled) { payMonth = new Date(payMonth.getFullYear(), payMonth.getMonth() + +pm.dataset.pm, 1); return vPay(); }
    const r = e.target.closest('[data-pay]'); if (r) { const p = PAY.find(x => x.id === r.dataset.pay); if (p) paySheet(p, null); } return; }
  if (tab === 'more') { if (e.target.closest('[data-wa]')) return waSheet(); if (e.target.closest('[data-logout]')) return $('out').click(); return; }
  if (tab === 'cl') { const t = e.target.closest('[data-ct]'); if (t) { ctab = t.dataset.ct; vCl(); return scrollTo(0, 0); }
    const r = e.target.closest('[data-c]'); if (r) return openClient(r.dataset.c);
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
$('tabs').onclick = async e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; if (tab === 'pay') payMonth = null; render(); scrollTo(0, 0); if (tab === 'cl') { await loadCl(); render(); } };
$('fab').onclick = () => tab === 'pay' ? paySheet(null, null) : form(null);
$('out').onclick = () => confirmAcc('Admin app se logout karna hai?', 'User app par iska koi asar nahi padega.', 'Haan, logout', async () => { PAGE = null; try { history.replaceState(null, ''); } catch (e) { } await signOut(auth); });
/* ↻ refresh: fetch clients, log and exercise changes again */
let refreshing = false;
async function refresh(quiet) {
  if (refreshing || !USER || !ADMINS.includes((USER.email || '').toLowerCase())) return; refreshing = true;
  const b = $('refresh'); b.disabled = true; b.classList.add('turn');
  WCACHE.clear(); CICACHE.clear();
  try { await Promise.all([load(), loadCl()]); if (PAGE && !CL.some(c => c.id === PAGE.id)) PAGE = null; if (!document.querySelector('.modal')) render(); if (!quiet) toast('Naya data aa gaya ✓'); }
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
/* the installed admin app can stay open for hours on old code: when it comes back to the screen, offer the newer version */
const ADM_V = +((document.querySelector('script[src*="admin.js"]') || { src: '' }).src.split('v=')[1] || 0);
let admVerT = 0;
async function admVerCheck() {
  if (!ADM_V || Date.now() - admVerT < 60000 || $('verBar')) return; admVerT = Date.now();
  try { const t = await (await fetch(location.pathname + '?x=' + Date.now(), { cache: 'no-store' })).text(), v = +((t.match(/admin\.js\?v=(\d+)/) || [])[1] || 0);
    if (v > ADM_V && !$('verBar')) { const b = document.createElement('div'); b.id = 'verBar'; b.className = 'ver-bar'; b.setAttribute('role', 'status');
      b.innerHTML = '<span class="sp"><b>Naya update aaya hai</b><span>Reload karke naya version lo.</span></span><button class="btn" type="button">Update karo</button>';
      b.querySelector('button').onclick = () => location.reload(); document.body.appendChild(b); } } catch (e) { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') admVerCheck(); });
setInterval(admVerCheck, 15 * 60000); setTimeout(admVerCheck, 20000);

function loginView(msg) {
  $('tabs').hidden = true; $('fab').hidden = true; $('out').hidden = !USER; $('refresh').hidden = true; document.body.classList.remove('on-page');
  main.innerHTML = `<div class="login"><span class="login-mark" aria-hidden="true"><img src="/arc-admin/admin-icon-192.png" alt=""></span><h1 class="disp">Arc Admin</h1>
    <p class="meta">${msg || 'Clients aur exercises sambhalne ke liye admin Google account se login karo.'}</p>${USER ? `<p class="meta brk">${esc(USER.email || '')}</p>` : ''}
    ${USER ? '' : '<button class="btn wide" id="g" type="button">Google se login karo</button>'}</div>`;
  const g = $('g'); if (g) g.onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(x => { if (x && /popup/.test(x.code || '')) signInWithRedirect(auth, new GoogleAuthProvider()); else toast('Login nahi hua. Dobara try karo.', true); });
}
onAuthStateChanged(auth, async u => {
  USER = u;
  if (!u) return loginView();
  $('out').hidden = false;
  if (!ADMINS.includes((u.email || '').toLowerCase())) return loginView('Ye account admin nahi hai. Admin account se login karo.');
  main.innerHTML = '<div class="center"><div class="spin"></div></div>';
  try { await Promise.all([load(), loadCl()]); $('refresh').hidden = false; routeFromState(history.state); } catch (x) { loginView('Data load nahi hua. Internet check karke page refresh karo.'); }
});
