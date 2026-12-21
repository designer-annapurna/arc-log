/* Arc Log admin: edit exercise names, add new exercises, remove exercises.
   Changes live in Firestore catalog/{id} (read by the app for everyone) and every action is logged in catalog_log.
   Only the admin account can write; the security rules enforce this, the check here just shows a friendly message. */
const ADMINS = ['adv12rocks@gmail.com'];
const V = '13.5.1', FB = `https://www.gstatic.com/firebasejs/${V}/`;
const { initializeApp } = await import(FB + 'firebase-app.js');
const { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut } = await import(FB + 'firebase-auth.js');
const { getFirestore, collection, getDocs, getDoc, doc, setDoc, deleteDoc, addDoc, query, orderBy, limit, serverTimestamp, Timestamp, writeBatch, where, documentId } = await import(FB + 'firebase-firestore.js');
const app = initializeApp({ apiKey: 'AIzaSyAxuXm3UfHDP_QrekR90uvMFIRCcXHHjlw', authDomain: 'arc-log-3f700.firebaseapp.com', projectId: 'arc-log-3f700',
  storageBucket: 'arc-log-3f700.firebasestorage.app', messagingSenderId: '826482147669', appId: '1:826482147669:web:b86752462b01372b062fdc' }, 'arc-admin');
/* the name 'arc-admin' gives this app its own saved login, so logging in or out here never changes the user app on the same phone */
const auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* v104: clock times always show as 12-hour am/pm. Data keeps "HH:MM" (24 h); t12 turns it into "7:30 am".
   tp12 draws an hour / minute / am-pm picker that writes "HH:MM" into a hidden input carrying the given attributes,
   and fires input + change on it, so the form code that listens on the hidden input keeps working. */
const t12 = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); if (!m) return String(s || ''); const h = +m[1] % 24; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`; };
const tp12 = (attrs, val, label, step = 5) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(val || '')), H = m ? +m[1] % 24 : null, M = m ? +m[2] : null, ap = H == null ? '' : H < 12 ? 'am' : 'pm', h12 = H == null ? '' : (H % 12 || 12);
  const mins = []; for (let i = 0; i < 60; i += step) mins.push(i); if (M != null && !mins.includes(M)) mins.push(M); mins.sort((a, b) => a - b);
  const id = (/\bid="([^"]+)"/.exec(attrs) || [])[1], hid = id ? ` id="${id}_h"` : '';
  return `<span class="tp12" role="group" aria-label="${esc(label)}"><select class="in tp-h"${hid} aria-label="${esc(label)}: hour"><option value="">--</option>${Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<option value="${n}"${n === h12 ? ' selected' : ''}>${n}</option>`).join('')}</select><b aria-hidden="true">:</b><select class="in tp-m" aria-label="${esc(label)}: minute">${mins.map(n => `<option value="${n}"${n === M ? ' selected' : ''}>${String(n).padStart(2, '0')}</option>`).join('')}</select><select class="in tp-ap" aria-label="${esc(label)}: am or pm"><option value="am"${ap !== 'pm' ? ' selected' : ''}>am</option><option value="pm"${ap === 'pm' ? ' selected' : ''}>pm</option></select><input type="hidden" ${attrs} value="${m ? String(H).padStart(2, '0') + ':' + m[2] : ''}"></span>`;
};
document.addEventListener('change', e => {
  const g = e.target.closest && e.target.closest('.tp12'); if (!g || e.target.type === 'hidden') return;
  const h = g.querySelector('.tp-h').value, mm = g.querySelector('.tp-m').value, ap = g.querySelector('.tp-ap').value, out = g.querySelector('input[type=hidden]');
  out.value = h === '' ? '' : `${String((+h % 12) + (ap === 'pm' ? 12 : 0)).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  out.dispatchEvent(new Event('input', { bubbles: true })); out.dispatchEvent(new Event('change', { bubbles: true }));
}, true);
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
const src = await (await fetch('app.js?v=108', { cache: 'no-cache' })).text();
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
let COACH_PIC = '';   /* v107: coach photo for the clients' coach card (config/app.coachPic) */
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
    WA = (c && c.exists() && String(c.data().wa || '')) || WA_DEFAULT; COACH_PIC = (c && c.exists() && c.data().coachPic) || '';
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
      <button class="mrow" type="button" data-cp><span class="mic cp-mic">${COACH_PIC ? `<img src="${esc(COACH_PIC)}" alt="">` : svg('<circle cx="12" cy="9" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>')}</span><span class="sp"><b>Coach photo</b><span class="meta">${COACH_PIC ? 'Lagi hai · clients ke coach card par dikhti hai' : 'Nahi lagi · abhi AV dikhta hai'}</span></span>${I.chev}</button>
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
      close(); ptRe(c); }
    catch (x) { (ok || del).disabled = false; err.textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili: naye Firestore rules publish karo.' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
/* v98: coach notes on workouts (pt/{uid}/cnotes/{workoutId}), the welcome message (pt/{uid}.welcome), monthly measurements (pt/{uid}/meas/{YYYY-MM}) */
const CNCACHE = new Map(), MSCACHE = new Map();
async function loadCN(c) {
  let N = CNCACHE.get(c.id); if (N) return N;
  try { const s = await getDocs(collection(db, 'pt', c.id, 'cnotes')); N = new Map(s.docs.map(d => { const v = d.data(); return [d.id, { text: String(v.text || ''), at: tsMs(v.at) }]; })); }
  catch (x) { N = new Map(); N.err = x && x.code === 'permission-denied' ? 'rules' : 'net'; return N; }
  CNCACHE.set(c.id, N); return N;
}
async function loadMS(c) {
  let M = MSCACHE.get(c.id); if (M) return M;
  try { const s = await getDocs(collection(db, 'pt', c.id, 'meas')); M = s.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.id < b.id ? -1 : 1); }
  catch (x) { M = []; M.err = x && x.code === 'permission-denied' ? 'rules' : 'net'; return M; }
  MSCACHE.set(c.id, M); return M;
}
const MSL = [['weightKg', 'Weight', 'kg'], ['waistCm', 'Waist', 'cm'], ['chestCm', 'Chest', 'cm'], ['hipsCm', 'Hips', 'cm'], ['armCm', 'Arm', 'cm'], ['thighCm', 'Thigh', 'cm'], ['fatPct', 'Body fat', '%']];
const monA = id => new Date(id + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
function msHtml(M) {
  if (M.err) return `<p class="alert-s">${M.err === 'rules' ? 'Measurements ke liye naye Firestore rules publish karne hain.' : 'Measurements load nahi hue. ↻ dabao.'}</p>`;
  if (!M.length) return '<p class="meta">Client ne abhi koi measurement nahi bhara. Har mahine client ke PT tab me ye form khulta hai.</p>';
  const cols = MSL.filter(([k]) => M.some(m => m[k] != null)), rows = M.slice().reverse().slice(0, 12);
  return `<div class="ms-tb" role="table"><div class="ms-tr hd" role="row"><span role="columnheader">Mahina</span>${cols.map(([, t, u]) => `<span role="columnheader">${t}<small>${u}</small></span>`).join('')}</div>
    ${rows.map((m, i) => { const p = rows[i + 1]; return `<div class="ms-tr" role="row"><span role="cell">${monA(m.id)}</span>${cols.map(([k]) => { const d = p && m[k] != null && p[k] != null ? k1(m[k] - p[k]) : null;
      return `<span role="cell">${m[k] != null ? k1(m[k]) : '—'}${d ? `<i class="${d < 0 ? 'dn' : 'up'}">${d > 0 ? '+' : ''}${d}</i>` : ''}</span>`; }).join('')}</div>${m.note ? `<p class="ms-nt">"${esc(m.note)}"</p>` : ''}`; }).join('')}</div>`;
}
const WEL_DEF = c => `Namaste ${(c.name || dispName(c) || '').trim().split(' ')[0] || ''}! 🙏
Personal Training mein aapka swagat hai. Main Abhinav, aapka coach. Ab se aapki fitness hum saath milkar sambhalenge.

PT mein aapko ye sab milega:
📝 Assessment aur diet form: inse main aapki body, routine aur khana samajhta hoon
🏋️ Aapka apna training plan: kis din kaunsi exercise, kitne sets aur reps
🥗 Diet plan: roz ke meals, jinhe aap app mein tick karte jaoge
📅 Har Sunday check-in: 2 minute mein hafte ka haal batao
📏 Har mahine body measurements, graph ke saath
💬 Aapke workouts par mere notes, aur har check-in ke baad aapki report
📊 Mahine ka report card aur milestones, taaki progress saaf dikhe

Workouts app mein log karte rehna, main sab dekhta rahunga. Koi bhi sawaal ho to WhatsApp karo. Chalo shuru karte hain! 💪`;
/* the welcome message the client sees once as a popup and then on the coach card */
function welSheet(c, after) {
  const P = ptDoc(c), W = P && P.welcome && P.welcome.text ? P.welcome : null;
  const { m, close } = sheet(`<h2>Welcome message</h2><p class="meta">${W ? 'Badloge to client ko dobara popup me dikhega.' : 'Abhi client ko ye default message dikh raha hai. Badal ke save karoge to naya message ek baar popup me dikhega, phir coach card par rahega.'}</p>
    <label class="l" for="welHi">Hinglish message</label><textarea class="in rp-in" id="welHi" maxlength="1500" rows="9" aria-label="Welcome message (Hinglish)">${esc(W ? W.text : WEL_DEF(c))}</textarea>
    <p class="meta rp-n"></p>
    <label class="l" for="welEn" style="margin-top:10px">English message <span class="meta">(zaroori nahi)</span></label><textarea class="in rp-in" id="welEn" maxlength="1500" rows="6" aria-label="Welcome message (English)" placeholder="Jo client app English me chalate hain, unhe ye dikhega. Khaali chhodo to unhe bhi Hinglish wala dikhega.">${esc(W && W.textEn ? W.textEn : '')}</textarea>
    <p class="err" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Save karo</button></div>
    ${W ? '<button class="btn alt wide" type="button" data-del style="margin-top:8px">Default message wapas lagao</button>' : ''}`);
  const ta = m.querySelector('#welHi'), en = m.querySelector('#welEn'), n = m.querySelector('.rp-n'), err = m.querySelector('.err'); const cnt = () => { n.textContent = `${ta.value.length}/1500`; }; cnt(); ta.oninput = () => { cnt(); err.textContent = ''; }; en.oninput = () => { err.textContent = ''; };
  m.addEventListener('click', async e => {
    const ok = e.target.closest('[data-ok]'), del = e.target.closest('[data-del]'); if (!ok && !del) return;
    const text = del ? '' : ta.value.trim(), textEn = del ? '' : en.value.trim(); if (!del && text.length < 5) { err.textContent = 'Message me kuch likho (kam se kam 5 akshar).'; return; }
    if (!del && textEn && textEn.length < 5) { err.textContent = 'English message bahut chhota hai (kam se kam 5 akshar), ya khaali chhodo.'; return; }
    if (!del && !W && text === WEL_DEF(c).trim() && !textEn) { close(); return toast('Default message hi chal raha hai'); }
    (ok || del).disabled = true;
    try { const welcome = text ? { text, textEn: textEn || null, at: serverTimestamp(), by: USER.email } : null;   /* textEn: null clears an old English copy (merge keeps map keys) */
      await setDoc(doc(db, 'pt', c.id), { welcome }, { merge: true });
      PTM.set(c.id, { ...(ptDoc(c) || {}), welcome: text ? { text, ...(textEn ? { textEn } : {}), at: now() } : null });
      toast(text ? 'Welcome message save ho gaya ✓ Client ko popup me dikhega.' : 'Default welcome message wapas laga diya'); close(); if (after) after(); else ptRe(c); }
    catch (x) { (ok || del).disabled = false; err.textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili: naye Firestore rules publish karo.' : 'Save nahi hua. Internet check karke dobara try karo.'; } });
}
/* the coach's note on one finished workout of a client */
function cnSheetA(c, w, N) {
  const r = N.get(String(w.id));
  const { m, close } = sheet(`<h2>Coach note</h2><p class="meta">${esc(w.name || 'Workout')} · ${dts(w.start)}. Client ko History me is workout par aur PT tab ke coach card par dikhega.</p>
    <textarea class="in rp-in" maxlength="1000" rows="6" placeholder="Jaise: Bench me aaj achha control tha. Agli baar 2.5 kg badhao, aur last set me 2 reps reserve rakho." aria-label="Coach note">${esc(r ? r.text : '')}</textarea>
    <p class="meta rp-n"></p><p class="err" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Save karo</button></div>
    ${r ? '<button class="btn red wide" type="button" data-del style="margin-top:8px">Note hatao</button>' : ''}`);
  const ta = m.querySelector('textarea'), n = m.querySelector('.rp-n'), err = m.querySelector('.err'); const cnt = () => { n.textContent = `${ta.value.length}/1000`; }; cnt(); ta.oninput = () => { cnt(); err.textContent = ''; };
  m.addEventListener('click', async e => {
    const ok = e.target.closest('[data-ok]'), del = e.target.closest('[data-del]'); if (!ok && !del) return;
    const text = del ? '' : ta.value.trim(); if (!del && text.length < 3) { err.textContent = 'Note me kuch likho (kam se kam 3 akshar).'; return; }
    (ok || del).disabled = true;
    try { const ref = doc(db, 'pt', c.id, 'cnotes', String(w.id));
      if (text) { await setDoc(ref, { text, at: serverTimestamp(), by: USER.email }); N.set(String(w.id), { text, at: now() }); toast('Note save ho gaya ✓ Client ko dikhega.'); }
      else { await deleteDoc(ref); N.delete(String(w.id)); toast('Note hata diya'); }
      close(); if (PAGE && PAGE.id === c.id && PAGE.sec === 'wk') secWorkouts(c, $('cpBody')); }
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
${last.dietPct != null ? `- Diet plan followed: ${last.dietPct}% of planned meals ticked (${last.dietDone}/${last.dietTot})
` : ''}- Available next week: ${last.nextDays} day${last.nextDays === 1 ? '' : 's'}${last.nextNote ? ` — "${last.nextNote}"` : ''}` : 'SUNDAY CHECK-IN\n- No check-in filled yet.';
  const MSx = MSCACHE.get(c.id) || [], m1 = MSx[MSx.length - 1], m0 = MSx.length > 1 ? MSx[MSx.length - 2] : null;
  const msLine = m1 ? `\nBODY MEASUREMENTS (${monA(m1.id)}${m0 ? `, change vs ${monA(m0.id)}` : ''})\n- ${MSL.filter(([k]) => m1[k] != null).map(([k, t, u]) => `${t} ${k1(m1[k])} ${u}${m0 && m0[k] != null ? ` (${m1[k] - m0[k] >= 0 ? '+' : ''}${k1(m1[k] - m0[k])})` : ''}`).join(' | ')}${m1.note ? ` — "${m1.note}"` : ''}\n` : '';
  return `WEEKLY UPDATE — ${a.name}, Week ${wk || 1}
Keep using the same client profile and all injury / medical constraints from earlier in this chat.

LOGGED TRAINING (last 7 days: ${dts(from)} – ${dts(end)})
- Workouts: ${cur.days} of ${target} planned days${cur.days < target ? ` (${target - cur.days} missed)` : ''}
- Sets done: ${cur.sets}${cur.vol ? ` | Volume lifted: ${Math.round(cur.vol).toLocaleString('en-IN')} kg` : ''}
${sess ? 'Sessions:\n' + sess + '\n' : ''}- New personal records: ${cur.prs.length ? cur.prs.join('; ') : 'none'}
- Runs: ${cur.runs.length ? `${cur.runs.length}, total ${k1(cur.km)} km, longest ${k1(cur.longest)} km${cur.best ? `, best pace ${pace(cur.best)} /km` : ''}` : 'none'}
${runs ? runs + '\n' : ''}- Compared with the 7 days before: workouts ${cur.days} (was ${prev.days}), sets ${cur.sets} (was ${prev.sets})${prev.vol ? `, volume ${pct(cur.vol, prev.vol)}` : ''}${cur.km || prev.km ? `, run km ${k1(cur.km)} (was ${k1(prev.km)})` : ''}

${ci}
${msLine}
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
    if (await copyText(text)) { ok.textContent = 'Copy ho gaya ✓'; toast('Prompt copy ho gaya ✓'); setNote(c, { [stampKey]: now() }).then(() => { if (PAGE && (PAGE.sec === 'pt' || PAGE.sec === 'ci')) ptRe(c); }).catch(() => { }); }
    else { const ta = m.querySelector('textarea'); ta.removeAttribute('readonly'); ta.focus(); ta.select(); toast('Apne aap copy nahi hua. Text select hai, lamba dabake Copy karo.', true); } });
}
async function setPT(c, on) {
  await setAcc(c, on ? { isPTClient: true, ptAt: serverTimestamp(), ptBy: USER.email } : { isPTClient: false, ptAt: serverTimestamp(), ptBy: USER.email }, on ? 'pt_on' : 'pt_off');
}
/* the PT section of a client page */
/* ---------- the PT part of the client page (v101: sorted into sub-pages) ----------
   Main tab "PT" has its own bar: Overview (pt) · Check-ins (ci) · Training (tp) · Diet (dt) · Form (pf). PAGE.sec holds the sub-page. */
const PTSECS = [['pt', 'Overview'], ['ci', 'Check-ins'], ['tp', 'Training'], ['dt', 'Diet'], ['pf', 'Form']];
const isPTSec = s => PTSECS.some(x => x[0] === s);
let PTLAST = 'pt';
const ptRe = c => { if (PAGE && PAGE.id === c.id && isPTSec(PAGE.sec)) { const b = $('cpBody'); if (b) ptPart(c, b); } };
function ptPart(c, body) {
  const P = ptDoc(c), on = !!c.isPTClient, any = on || (P && P.a) || TPC.get(c.id) || (DPC.get(c.id) || {}).cur;
  const sub = any ? PAGE.sec : 'pt'; PTLAST = sub; PAGE.sec = sub;
  body.innerHTML = (any ? `<div class="seg seg2" role="tablist" aria-label="PT">${PTSECS.map(([k, t]) => `<button type="button" role="tab" data-sec="${k}" aria-selected="${k === sub}">${t}</button>`).join('')}</div>` : '') + '<div id="ptBody"></div>';
  const b = $('ptBody');
  if (sub === 'tp') secTP(c, b); else if (sub === 'dt') secDT(c, b); else secPT(c, b, sub);
}
const welDef = c => WEL_DEF(c);
async function secPT(c, body, part) {
  part = part || (PAGE && PAGE.sec) || 'pt';
  const P = ptDoc(c), on = !!c.isPTClient, a = P && P.a, N = notesOf(c);
  const head = `<div class="card pt-tog ${on ? 'on' : ''}"><div class="pt-tog-row"><span class="sp"><h3>PT ${on ? 'chalu hai' : 'band hai'}</h3>
      <p class="meta">${on ? (a ? 'Form bhara hai. Har Sunday check-in aata rahega.' : 'Client ke PT tab me assessment form khula hai, abhi bhara nahi.') : 'On karne par client ke PT tab me assessment form aur Sunday check-in khulenge.'}</p></span>
      <button class="sw ${on ? 'on' : ''}" type="button" role="switch" aria-checked="${on}" data-pt aria-label="PT on ya off"><i></i></button></div>
      ${P && P.requestAt ? `<p class="pt-req">${on ? 'Request aayi thi' : 'PT request'}: ${dtt(P.requestAt)}${P.source === 'link' ? ' (PT link se)' : ''}${P.requestNote ? `<br><span>"${esc(P.requestNote)}"</span>` : ''}</p>` : ''}</div>`;
  const stale = () => !PAGE || PAGE.id !== c.id || PAGE.sec !== part;
  if (part === 'pt' && !on && !a) { body.innerHTML = head; return wirePT(c, body); }
  if (part !== 'pt' && !a) { body.innerHTML = `<div class="card"><h3>${part === 'ci' ? 'Check-ins' : 'Assessment form'}</h3><p class="meta">Client ne abhi assessment form nahi bhara. Form aane ke baad ${part === 'ci' ? 'har Sunday ka check-in yahan dikhega' : 'saari details yahan dikhengi'}.</p>${remindBtn(c)}</div>`; return wirePT(c, body); }
  body.innerHTML = (part === 'pt' ? head : '') + `<div class="center small-c"><div class="spin"></div></div>`;
  let W = null, L = [], R = new Map(), MS = [];
  try { [W, L, R, MS] = await Promise.all([loadW(c), a ? loadCI(c) : [], loadRP(c), a ? loadMS(c) : []]);
    if (part === 'pt') await Promise.all([loadTP(c).catch(() => null), loadDP(c).catch(() => null)]); }
  catch (x) { if (!stale()) { body.innerHTML = (part === 'pt' ? head : '') + `<p class="empty">${x && x.code === 'permission-denied' ? 'PT data padhne ki permission nahi mili. Naye rules publish karo.' : 'PT data load nahi hua. Internet check karke ↻ dabao.'}</p>`; wirePT(c, body); } return; }
  if (stale()) return;
  const sunNow = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d; })();
  const dueNow = a && P.submittedAt < sunNow.getTime() && !L.some(x => x.id === ymdA(sunNow));
  if (part === 'ci') { body.innerHTML = ciPage(c, P, W, L, R, MS, dueNow, sunNow, N); return wirePT(c, body, W, L); }
  if (part === 'pf') { body.innerHTML = formPage(c, P, R); return wirePT(c, body, W, L); }
  /* Overview: to-do, last 7 days, welcome, AI coach */
  const last7 = stats(W, now() - 7 * DAY, now()), WL = P && P.welcome && P.welcome.text ? P.welcome : null;
  const todo = [], lastCi = L[L.length - 1], tp = TPC.get(c.id), dp = (DPC.get(c.id) || {}).cur;
  const tpEnd = tp && /^\d{4}-\d{2}-\d{2}$/.test(tp.start) ? (s => { s.setDate(s.getDate() + tp.weeks * 7); return s.getTime(); })(new Date(tp.start + 'T00:00:00')) : 0;
  if (on && !a) todo.push(['amb', 'Assessment form abhi nahi aaya', 'Client ko yaad dilao.', '', '']);
  if (a && dueNow) todo.push(['amb', `Sunday ${dts(sunNow.getTime())} ka check-in baaki`, 'Client ne is hafte ka check-in nahi bhara.', 'ci', 'Check-ins']);
  if (lastCi && !R.get(lastCi.id)) todo.push(['go', `Week ${lastCi.week || L.length} ki report likhni hai`, `Check-in ${dayId(lastCi.id)} ko aaya.`, 'ci', 'Report likho']);
  if (a && !tp) todo.push(['go', 'Training plan abhi nahi bheja', 'Pehle hafte ka plan banao.', 'tp', 'Training']);
  else if (tp && tpEnd && tpEnd - now() <= 2 * DAY) todo.push([tpEnd < now() ? 'amb' : 'go', tpEnd < now() ? 'Training plan khatam ho gaya' : 'Training plan ' + dts(tpEnd - DAY) + ' ko khatam', 'Check-in dekh ke agle hafte ka plan banao.', 'tp', 'Training']);
  if (a && !dp) todo.push(['go', 'Diet plan abhi nahi bheja', 'Diet form aur targets dekh ke banao.', 'dt', 'Diet']);
  body.innerHTML = head + `
    ${todo.length ? `<div class="card"><h3>Kaam baaki (${todo.length})</h3><div class="ov-todo">${todo.map(([t, h, s, go, b]) => `<div class="ov-r ${t}"><span class="sp"><b>${esc(h)}</b><span class="meta">${esc(s)}</span></span>${go ? `<button class="pill" type="button" data-sec="${go}">${esc(b)}</button>` : remindBtn(c, true)}</div>`).join('')}</div></div>`
      : a ? '<div class="card ov-ok"><h3>Sab up to date ✓</h3><p class="meta">Koi kaam baaki nahi: plan, diet aur reports sab bheje hue hain.</p></div>' : ''}
    <p class="pt-sub">Pichle 7 din</p><div class="stats s4"><div><b class="disp">${last7.days}</b><span>Workout din</span></div><div><b class="disp">${last7.sets}</b><span>Sets</span></div><div><b class="disp">${k1(last7.km)}</b><span>Run km</span></div><div><b class="disp">${L.length}</b><span>Check-ins</span></div></div>
    ${on ? `<div class="card wl-card"><div class="rp-h"><h3 style="margin:0">Welcome message</h3><span class="wl-pill ${WL ? 'own' : ''}">${WL ? 'Aapka message' : 'Default'}</span><button class="pill rp-btn" type="button" data-wl>Badlo</button></div>
      <p class="rp-t">${esc(WL ? WL.text : welDef(c))}</p><p class="meta">${WL ? 'Client ko dikh raha hai · ' + dtt(tsMs(WL.at)) : 'Ye default message client ko apne aap dikhta hai (PT chalu hote hi ek baar popup, phir coach card par). Chaho to badal do.'}</p></div>` : ''}
    ${a ? `<div class="card"><h3>AI coach</h3>
      <div class="pt-ai"><button class="btn" type="button" data-pi>Initial AI prompt copy karo</button><span class="meta">${N.aiInitAt ? 'Pichli baar: ' + dtt(N.aiInitAt) : 'Naya AI chat shuru karte waqt ek baar.'}</span></div>
      <p class="meta">Har hafte ke updates: <b>Check-ins</b> (poora hafta) aur <b>Training</b> (agle hafte ka plan) me.</p>
      <label class="l" for="aiU">Is client ka AI chat link <span class="tag-pv">sirf aapko dikhega</span></label>
      <div class="pt-url"><input class="in" id="aiU" type="url" inputmode="url" maxlength="500" autocomplete="off" placeholder="https://chatgpt.com/c/…" value="${esc(N.aiChatUrl || '')}"><button class="btn alt" type="button" data-us>Save</button></div>
      <p class="err" id="aiErr" role="alert"></p>${N.aiChatUrl ? `<a class="pill pt-open" href="${esc(N.aiChatUrl)}" target="_blank" rel="noopener">AI chat kholo ↗</a>` : ''}</div>` : ''}`;
  wirePT(c, body, W, L);
}
const remindBtn = (c, small) => c.phone ? `<a class="pill wa${small ? '' : ' wa-r'}" href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Namaste! Arc Log app me PT tab kholke apna assessment form bhar do. Usi se aapka plan banega.')}" target="_blank" rel="noopener">${I.wa}${small ? 'Yaad dilao' : 'Form ki yaad dilao'}</a>` : '';
/* Check-ins: the weekly assessment, one tidy card per Sunday (newest open), then the monthly measurements */
function ciPage(c, P, W, L, R, MS, dueNow, sunNow, N) {
  const a = P.a;
  const cards = L.slice().reverse().map((ci, i, arr) => { const prev = arr[i + 1], dw = prev ? ci.weightKg - prev.weightKg : ci.weightKg - a.weightKg, tot = ci.weightKg - a.weightKg;
    const sun = new Date(ci.id + 'T00:00:00').getTime(), st = stats(W, sun - 6 * DAY, sun + DAY), tgt = prev && prev.nextDays != null ? prev.nextDays : a.daysPerWeek, rep = R.get(ci.id);
    const toward = d => a.targetKg < a.weightKg ? d < 0 : a.targetKg > a.weightKg ? d > 0 : Math.abs(d) < 0.5;
    const chip = (t, cls) => `<span class="cq ${cls || ''}">${t}</span>`;
    return `<details class="ci2 ${ci.pain ? 'pain' : ''}"${i === 0 ? ' open' : ''}><summary><span class="sp"><b>Week ${ci.week || L.indexOf(ci) + 1}</b><span class="meta">Sunday ${dayId(ci.id)}</span></span>
        <span class="cq-row">${chip(`${k1(ci.weightKg)} kg${dw ? ` ${dw > 0 ? '+' : ''}${k1(dw)}` : ''}`, dw ? (toward(dw) ? 'ok' : 'amb') : '')}${chip(`${st.days}/${tgt} din`, st.days >= tgt ? 'ok' : 'amb')}${ci.dietPct != null ? chip(`🍽 ${ci.dietPct}%`, ci.dietPct >= 70 ? 'ok' : 'amb') : ''}${ci.pain ? chip('⚠ Dard', 'bad') : ''}${chip(rep ? 'Report ✓' : 'Report baaki', rep ? 'ok' : 'amb')}</span></summary>
      <div class="ci2-b">
        <div class="ci2-s"><h4>Body</h4><div class="ci2-g"><span><small>Weight</small><b>${k1(ci.weightKg)} kg</b></span><span><small>Pichle hafte se</small><b class="${dw ? (toward(dw) ? 'gok' : 'gam') : ''}">${dw > 0 ? '+' : ''}${k1(dw)} kg</b></span><span><small>Shuru se</small><b class="${tot ? (toward(tot) ? 'gok' : 'gam') : ''}">${tot > 0 ? '+' : ''}${k1(tot)} kg</b></span><span><small>Energy</small><b>${ci.energy}/5</b></span></div></div>
        <div class="ci2-s"><h4>Training (Mon–Sun)</h4><div class="ci2-g"><span><small>Workout din</small><b>${st.days}/${tgt}</b></span><span><small>Sets</small><b>${st.sets}</b></span><span><small>Volume</small><b>${st.vol ? Math.round(st.vol).toLocaleString('en-IN') : 0}<em>kg</em></b></span><span><small>Run</small><b>${k1(st.km)}<em>km</em></b></span></div>
          <p class="ci-l"><span>Plan kaisa laga:</span> ${esc(PTL.fb[ci.feedback] || ci.feedback)}${ci.feedbackNote ? ` — "${esc(ci.feedbackNote)}"` : ''}</p></div>
        <div class="ci2-s"><h4>Diet</h4>${ci.dietPct != null ? `<div class="ci2-bar"><i style="width:${Math.min(100, ci.dietPct)}%"></i></div><p class="ci-l">${ci.dietPct}% meals ✓ <span>(${ci.dietDone}/${ci.dietTot} meals)</span></p>` : '<p class="meta">Is hafte diet plan nahi tha (ya meals tick nahi kiye).</p>'}</div>
        ${ci.pain ? `<div class="ci2-s bad"><h4>Dard / issue</h4><p class="ci-l">"${esc(ci.painNote)}"</p></div>` : ''}
        <div class="ci2-s"><h4>Agla hafta</h4><p class="ci-l">${ci.nextDays} din available${ci.nextNote ? ` — "${esc(ci.nextNote)}"` : ''}</p></div>
        ${rpBlock(R, ci.id, 'Is hafte ki report')}</div></details>`; }).join('');
  return `<div class="card"><h3>Is hafte</h3>${dueNow ? `<p class="alert-s">Sunday ${dts(sunNow.getTime())} ka check-in abhi baaki hai.</p>` : L.length ? `<p class="meta">Last check-in: Sunday ${dayId(L[L.length - 1].id)}.</p>` : ''}
      <div class="pt-ai"><button class="btn" type="button" data-pw>Weekly AI update copy karo</button><span class="meta">${N.aiWeekAt ? 'Pichli baar: ' + dtt(N.aiWeekAt) : 'Har Sunday check-in ke baad: poora hafta (training, diet, check-in) AI chat me.'}</span>
        <button class="btn alt" type="button" data-sec="tp">Agle hafte ka training plan →</button></div></div>
    <div class="card"><h3>Weekly check-ins (${L.length})</h3>${cards ? `<div class="ci2-list">${cards}</div>` : `<p class="meta">Abhi koi check-in nahi. Form ${dt(P.submittedAt)} ko aaya; pehla check-in uske baad wale Sunday.</p>`}</div>
    <div class="card"><h3>Body measurements (har mahine)</h3>${msHtml(MS)}</div>`;
}
function formPage(c, P, R) {
  const a = P.a, flag = list => list && !list.includes('none') && list.length;
  return `<div class="card"><h3>Assessment form</h3><p class="meta">${dtt(P.submittedAt)} ko bhara${P.updatedAt > P.submittedAt + 6e4 ? `, ${dtt(P.updatedAt)} ko badla` : ''}.</p>
      ${flag(a.injuries) || flag(a.conditions) || HB_HI(a) ? `<div class="med"><b>Dhyan rakho</b>${HB_HI(a) ? `<p>Aadat: ${esc(habitsLine(a))}</p>` : ''}${flag(a.injuries) ? `<p>Injury: ${esc(lst(PTL.inj, a.injuries))}${a.injuryNote ? ` — "${esc(a.injuryNote)}"` : ''}</p>` : ''}${flag(a.conditions) ? `<p>Health: ${esc(lst(PTL.cond, a.conditions))}${a.conditionNote ? ` — "${esc(a.conditionNote)}"` : ''}</p>` : ''}</div>` : ''}
      <h4 class="pf-h">Body</h4><dl class="dl"><div><dt>Naam</dt><dd>${esc(a.name)}</dd></div><div><dt>Age / Gender</dt><dd>${a.age} / ${esc(a.gender)}</dd></div><div><dt>Height</dt><dd>${hFmt(a.heightCm)}</dd></div>
        <div><dt>Weight</dt><dd>${k1(a.weightKg)} kg → target ${k1(a.targetKg)} kg</dd></div></dl>
      <h4 class="pf-h">Goal aur training</h4><dl class="dl"><div><dt>Goal</dt><dd>${esc(goalsOf(a).join(', ')) || '—'}</dd></div><div><dt>Training</dt><dd>${a.train ? PTL.train[a.train] : '—'}</dd></div><div><dt>Level</dt><dd>${esc(lvlOf(a))}</dd></div>
        <div><dt>Schedule</dt><dd>${a.daysPerWeek} din / hafta, ${a.sessionMin} min</dd></div><div><dt>Setup</dt><dd>${PTL.setup[a.setup]}</dd></div></dl>
      <h4 class="pf-h">Health</h4><dl class="dl"><div><dt>Injury</dt><dd>${flag(a.injuries) ? esc(lst(PTL.inj, a.injuries)) : 'Koi nahi'}</dd></div><div><dt>Medical issues</dt><dd>${flag(a.conditions) ? esc(lst(PTL.cond, a.conditions)) : 'Koi nahi'}</dd></div></dl>
      <h4 class="pf-h">Lifestyle</h4><dl class="dl"><div><dt>Diet</dt><dd>${PTL.diet[a.diet]}</dd></div><div><dt>Neend</dt><dd>${a.sleepHrs} ghante</dd></div><div><dt>Kaam</dt><dd>${PTL.job[a.job]}</dd></div>
        <div><dt>Smoking</dt><dd>${a.smoke ? PTL.smoke[a.smoke] : '—'}</dd></div><div><dt>Alcohol</dt><dd>${a.alcohol ? PTL.alcohol[a.alcohol] : '—'}</dd></div>${a.tobacco ? `<div><dt>Tobacco</dt><dd>${PTL.tobacco[a.tobacco]}</dd></div>` : ''}${a.habitNote ? `<div><dt>Aadat note</dt><dd>"${esc(a.habitNote)}"</dd></div>` : ''}</dl></div>
    <div class="card">${R.err ? `<p class="alert-s">${R.err === 'rules' ? 'Reports ke liye naye Firestore rules publish karne hain.' : 'Reports load nahi hui. ↻ dabao.'}</p>` : rpBlock(R, 'form', `${esc(a.name || dispName(c))} ki assessment report (client ko dikhegi)`)}</div>
    <p class="meta pf-more">Diet form <b>Diet</b> tab me hai.</p>`;
}
function wirePT(c, body, W, L) {
  body.onclick = async e => {
    const sw = e.target.closest('[data-pt]');
    if (sw) { const on = !c.isPTClient;
      const go = async () => { sw.disabled = true; try { await setPT(c, on); toast(on ? `${dispName(c)}: PT chalu ✓ Default welcome message client ko dikhega.` : `${dispName(c)}: PT band`); await loadCl(); render(); }
        catch (x) { sw.disabled = false; toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Save nahi hua. Dobara try karo.', true); } };
      return on ? go() : confirmAcc(`${dispName(c)} ka PT band karna hai?`, 'Client ke PT tab me form aur check-in band ho jayenge. Ab tak ka form aur check-ins mitenge nahi.', 'Haan, band karo', go); }
    const P = ptDoc(c);
    if (e.target.closest('[data-wl]')) return welSheet(c);
    const rb = e.target.closest('[data-rp]'); if (rb) { const R = await loadRP(c); const id = rb.dataset.rp; return rpSheet(c, id, id === 'form' ? `${(P && P.a && P.a.name) || dispName(c)} ki assessment report` : `Week report · Sunday ${dayId(id)}`, R); }
    if (e.target.closest('[data-pi]') && P && P.a) return promptSheet(c, 'Initial AI prompt', initPrompt(c, P), 'aiInitAt');
    if (e.target.closest('[data-pw]') && P && P.a && W) return promptSheet(c, 'Weekly AI update', weekPrompt(c, P, W, L || []), 'aiWeekAt');
    const us = e.target.closest('[data-us]');
    if (us) { const v = $('aiU').value.trim(), err = t => { $('aiErr').textContent = t; };
      if (v && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(v)) return err('Poora link daalo, https:// se shuru hone wala.');
      if (v === (notesOf(c).aiChatUrl || '')) return toast('Link pehle se save hai');
      us.disabled = true; try { await setNote(c, { aiChatUrl: v }); toast(v ? 'AI chat link save ho gaya ✓' : 'Link hata diya'); ptRe(c); } catch (x) { us.disabled = false; err('Save nahi hua. Internet check karke dobara try karo.'); } }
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
  (await getDocs(collection(db, 'pt', c.id, 'checkins'))).docs.forEach(d => refs.push(d.ref)); try { (await getDocs(collection(db, 'pt', c.id, 'reports'))).docs.forEach(d => refs.push(d.ref)); } catch (x) { } for (const sc of ['plan', 'diet', 'dlog', 'cnotes', 'meas']) try { (await getDocs(collection(db, 'pt', c.id, sc))).docs.forEach(d => refs.push(d.ref)); } catch (x) { } refs.push(doc(db, 'pt', c.id));
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
  await setAcc(c, { status: 'deleted', deletedAt: serverTimestamp(), deletedBy: 'admin' }, 'delete', { items: refs.length - 1 });
  WCACHE.delete(c.id); CICACHE.delete(c.id); PTM.delete(c.id); CNCACHE.delete(c.id); MSCACHE.delete(c.id);
}

/* ---------- one client: its own page with Plan / Details / Workouts ---------- */
function openClient(id, sec) {
  const c = CL.find(x => x.id === id); if (!c) return;
  sec = sec || (group(c) === 'deleted' ? 'det' : 'plan');
  PAGE = { id, sec }; history.pushState({ pg: 'c', id, sec }, ''); render(); scrollTo(0, 0);
}
function setSec(sec) { if (!PAGE) return; if (sec === 'pt' && !isPTSec(PAGE.sec)) sec = PTLAST; PAGE.sec = sec; try { history.replaceState({ ...(history.state || {}), pg: 'c', id: PAGE.id, sec }, ''); } catch (e) { } vClient(); }
function vClient() {
  const c = CL.find(x => x.id === PAGE.id); if (!c) { PAGE = null; return render(); }
  const g = group(c), r = runway(c), [stText, stCls] = STATUS[g], own = c.name && c.name !== dispName(c) ? c.name : '';
  const secs = g === 'deleted' ? [['det', 'Details'], ['pay', '₹ Paise'], ['plan', 'Record']] : [['plan', 'Plan'], ['pay', '₹ Paise'], ['pt', c.isPTClient ? 'PT ●' : hasReq(c) ? 'PT !' : 'PT'], ['wk', 'Workouts'], ['det', 'Details']];
  const inPTs = g !== 'deleted' && isPTSec(PAGE.sec);
  if (!inPTs && !secs.some(s => s[0] === PAGE.sec)) PAGE.sec = secs[0][0];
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
    <div class="seg" role="tablist">${secs.map(([k, t]) => `<button type="button" role="tab" data-sec="${k}" aria-selected="${k === 'pt' ? inPTs : k === PAGE.sec}">${t}</button>`).join('')}</div>
    <div class="cp-body" id="cpBody"></div></div>`;
  const body = $('cpBody');
  if (PAGE.sec === 'plan') g === 'deleted' ? secRecord(c, body) : secPlan(c, body);
  else if (PAGE.sec === 'det') secDetails(c, body);
  else if (inPTs) ptPart(c, body);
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
const tpBlank = () => ({ name: '', start: nextMon(), weeks: 1, note: '', days: TDOW.map(() => ({ rest: true, name: '', note: '', items: [] })) });
const tpClone = p => JSON.parse(JSON.stringify({ name: p.name || '', start: p.start || nextMon(), weeks: +p.weeks || 1, note: p.note || '', days: TDOW.map((_, k) => { const d = (p.days || [])[k] || {}; return { rest: !!d.rest || !(d.items || []).length && d.rest !== false, name: d.name || '', note: d.note || '', items: (d.items || []).map(x => ({ ...x })) }; }) }));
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
  const wkCard = hasForm ? `<div class="card tp-wk"><h3>Har hafte ka plan</h3><p class="meta">Plan 1 hafte ka banta hai. Har Sunday check-in ke baad agle hafte ka plan yahan se banao: pichle hafte ke workouts aur check-in dekh ke.</p>
      <div class="tp-ai"><button class="btn" type="button" data-tpa="wprompt">Weekly AI update (training) copy karo</button>${cur ? `<button class="btn alt" type="button" data-tpa="next">Isi plan se agla hafta banao (${dts(new Date(tpNextStart(cur) + 'T00:00:00').getTime())} se)</button>` : ''}<button class="btn alt" type="button" data-tpa="paste">AI ka plan paste karo</button></div>
      <p class="meta">${notesOf(c).aiTpWeekAt ? 'Weekly training update pichli baar: ' + dtt(notesOf(c).aiTpWeekAt) : 'AI ke reply ka JSON "AI ka plan paste karo" me daalo, check karke bhejo.'}</p></div>` : '';
  const end = (() => { const s = new Date(v.start + 'T00:00:00'); if (isNaN(s)) return ''; s.setDate(s.getDate() + v.weeks * 7 - 1); return dts(s.getTime()); })();
  body.innerHTML = wkCard + `<div class="card tp-head"><div class="tp-st">${cur ? `<span class="st st-on">Bheja · v${cur.ver}</span><span class="meta">${dtt(cur.sentAt)}</span>` : '<span class="st st-pend">Abhi bheja nahi</span>'}${dirty ? '<span class="tp-draft">Draft (badlav bheje nahi)</span>' : ''}</div>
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
      <div class="tp-links"><button class="linkb" type="button" data-tpa="pdf">📄 PDF save / print karo</button>${dirty && cur ? '<button class="linkb" type="button" data-tpa="undo">Badlav chhodo (bheja hua plan wapas)</button>' : !cur ? '<button class="linkb red-t" type="button" data-tpa="drop">Draft hatao</button>' : ''}${cur ? '<button class="linkb red-t" type="button" data-tpa="end">Plan band karo</button>' : ''}</div></div>`;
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
    if (a === 'pdf') { const d = D(); if (d && d.v) exportAdminPdf('train', c, d.v); return; }
    if (a === 'new') { TPD = { cid: c.id, v: tpBlank(), base: 0 }; const P = ptDoc(c), n = P && P.a && P.a.daysPerWeek; if (n) { const on = [[0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]][n - 1]; on.forEach(k => TPD.v.days[k].rest = false); } TPDAY = 0; tpKeep(c); return re(); }
    if (a === 'prompt') { const P = ptDoc(c); if (P && P.a) return promptSheet(c, 'Training plan ka AI prompt', tpPrompt(c, P), 'aiPlanAt'); return; }
    if (a === 'paste') return tpPaste(c, body);
    if (a === 'wprompt') { const P = ptDoc(c); if (!(P && P.a)) return; b.disabled = true;
      try { const [W, L] = await Promise.all([loadW(c), loadCI(c)]); promptSheet(c, 'Weekly AI update (training)', tpWeekPrompt(c, P, W, L, TPC.get(c.id)), 'aiTpWeekAt'); }
      catch (x) { toast('Workouts load nahi hue. Internet check karke dobara try karo.', true); } b.disabled = false; return; }
    if (a === 'next') { const cur = TPC.get(c.id); if (!cur) return; const go = () => { TPD = { cid: c.id, v: { ...tpClone(cur), start: tpNextStart(cur), weeks: 1 }, base: cur.ver }; TPDAY = Math.max(0, TPD.v.days.findIndex(x => !x.rest)); tpKeep(c); re(); toast('Agle hafte ka draft bana ✓ Check-in dekh ke badlo, phir bhejo.'); };
      return TPD && TPD.cid === c.id && tpDirty(c) ? confirmAcc('Abhi wala draft badalna hai?', 'Editor ka draft hat ke bheja hua plan agle hafte ke liye aa jayega.', 'Haan, badlo', go) : go(); }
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
/* the JSON format + rules + exercise list, shared by the first-plan prompt and the weekly one */
function tpFmt(start) {
  const names = MUSCLES.map(mu => { const r = rows().filter(x => x.muscle === mu && x.status !== 'deleted'); return r.length ? `${mu}: ${r.map(x => x.name).join(' | ')}` : ''; }).filter(Boolean).join('\n');
  return `REPLY FORMAT
First write 3–5 short lines in simple Hinglish explaining the plan for me. Then give ONLY this JSON in one code block:
{
  "name": "short plan name, e.g. Fat loss · Week 1",
  "start": "${start}",
  "weeks": 1,
  "note": "one or two lines for the client, simple Hinglish",
  "days": [
    { "day": "Mon", "name": "Push", "note": "optional", "items": [
      { "name": "<exact exercise name from the list>", "sets": 4, "target": "8-10 reps", "note": "optional, e.g. RPE 7 or 40 kg" },
      { "name": "Easy Run", "sets": 1, "km": 5, "pace": "6:45", "note": "conversational pace" } ] },
    { "day": "Tue", "rest": true, "note": "20 min easy walk" }
  ]
}
RULES
- One week only: "weeks": 1 and "start": "${start}" (a Monday). Give all 7 days, Mon to Sun. A rest day is { "day": "...", "rest": true }.
- Use ONLY exercise names exactly as written in the list below.
- Runs (Running list): give "km" and, if useful, "pace" as m:ss per km; "sets" = rounds (e.g. Intervals: sets 6, km 0.4).
- Other exercises: "target" like "8-10 reps", "12 reps", "30 sec", "10 min", max 30 characters. Put a suggested weight in "note" when you know the client's numbers.
- sets 1–20. Keep notes short.

EXERCISE LIST
${names}`;
}
function tpPrompt(c, P) {
  return `${profileText(c, P.a, P)}

TASK
Make the training plan for this client's FIRST WEEK. Plans are made one week at a time: after every Sunday check-in I will send you what the client actually did and how the week felt, and you will make the next week from that. Respect injuries, medical conditions, level, days per week, session length and equipment.

${tpFmt(nextMon())}`;
}
/* the next week of a sent plan: the day after it ends, or the coming Monday if that is already past */
function tpNextStart(cur) {
  const e = new Date((cur.start || nextMon()) + 'T00:00:00'); e.setDate(e.getDate() + (+cur.weeks || 1) * 7);
  const t = new Date(); t.setHours(0, 0, 0, 0); return e.getTime() >= t.getTime() ? ymdT(e) : nextMon();
}
/* weekly training update: last plan vs what was done + the check-in → next week's plan as JSON */
function tpWeekPrompt(c, P, W, L, cur) {
  const a = P.a, end = now(), from = end - 7 * DAY, st = stats(W, from, end), last = L[L.length - 1], before = L.length > 1 ? L[L.length - 2] : null;
  const start = cur ? tpNextStart(cur) : nextMon(), avail = last && last.nextDays != null ? last.nextDays : a.daysPerWeek;
  const planTxt = cur ? cur.days.map((d, k) => `  - ${TDOW[k]}: ${d.rest ? 'Rest' + (d.note ? ` (${d.note})` : '') : `${d.name || 'Workout'}: ${d.items.map(x => `${x.name} ${tpLine(x)}${x.note ? ` [${x.note}]` : ''}`).join('; ')}`}`).join('\n') : '  (no plan was sent yet)';
  const exLine = w => w.items.map(it => { const ex = exInfo(it.ex, W.custom), done = it.sets.filter(s => s.done); return done.length ? `${ex.name} ${done.map(s => setText(ex, s)).join(', ')}${it.note ? ` (client note: "${it.note}")` : ''}` : ''; }).filter(Boolean).join('; ');
  const sess = st.ws.map(w => `  - ${new Date(w.start).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}: ${w.name || 'Workout'} (${Math.round(((w.end || w.start) - w.start) / 60000)} min): ${exLine(w) || 'no sets marked done'}`).join('\n');
  const runs = st.runs.map(r => `  - ${dayId(r.date)}: ${k1(r.km)} km in ${pace(r.sec || 0)}${+r.km >= 1 && r.sec ? ` (${pace(r.sec / r.km)} /km)` : ''}`).join('\n');
  const planned = cur ? cur.days.filter(d => !d.rest).length : a.daysPerWeek;
  const ci = last ? `SUNDAY CHECK-IN (${dayId(last.id)})${last.id < ymdA(new Date(end - 7 * DAY)) ? ' — older check-in, this week\'s is not filled yet' : ''}
- How last week's plan felt: ${PTL.fb[last.feedback] || last.feedback}${last.feedbackNote ? ` — "${last.feedbackNote}"` : ''}
- Energy: ${last.energy}/5 | Weight: ${k1(last.weightKg)} kg${before ? ` (previous ${k1(before.weightKg)} kg)` : ''}, target ${k1(a.targetKg)} kg
- New pain / injury: ${last.pain ? 'YES: "' + (last.painNote || '') + '"' : 'No'}
- Days available next week: ${avail}${last.nextNote ? ` — "${last.nextNote}"` : ''}` : 'SUNDAY CHECK-IN\n- Not filled yet. Plan for ' + avail + ' days.';
  return `WEEKLY TRAINING UPDATE — ${a.name}
${profileText(c, a, P)}

LAST WEEK'S PLAN${cur ? ` (${cur.name || 'Training plan'}, from ${cur.start}, ${cur.weeks} week${cur.weeks > 1 ? 's' : ''})` : ''}
${planTxt}

WHAT THE CLIENT DID (last 7 days: ${dts(from)} – ${dts(end)})
- Workout days: ${st.days} of ${planned} planned${st.days < planned ? ` (${planned - st.days} missed)` : ''} | Sets done: ${st.sets}${st.vol ? ` | Volume: ${Math.round(st.vol).toLocaleString('en-IN')} kg` : ''}
${sess ? sess + '\n' : '  (no workouts logged)\n'}- New personal records: ${st.prs.length ? st.prs.join('; ') : 'none'}
${runs ? '- Runs:\n' + runs + '\n' : ''}
${ci}

TASK
Make NEXT WEEK's plan (start ${start}, one week) from this data: compare the plan with what was really done.
- Exercises done fully with good feel: progress a little (one more rep, or +2.5 kg / +5% on the main lifts).
- Missed, too hard or painful: repeat lighter, swap for a safer exercise, or drop it. Never load a painful area.
- "Confusing" feedback: simpler exercises. "Too easy": more sets or load.
- Fit exactly ${avail} training day${avail === 1 ? '' : 's'}; the rest are rest days.
Start your reply with 2-3 short Hinglish lines on what changed and why.

${tpFmt(start)}`;
}
/* ---------- diet plan (PT Phase 1, B): pt/{uid}/diet/current (+ diet/v<ver> per send), read by the client's app ----------
   { name, note, start (first send, YYYY-MM-DD), ver, sentAt, by, tg: { kcal, p, c, f },
     meals: [{ name, time, note, opts: [{ note, items: [{ n, q, u, kcal, p, c, f }] }] }] }   (1–8 meals, 1–3 options each)
   The client's diet form is diet/form ({ f }), meal ticks pt/{uid}/dlog/{YYYY-MM-DD} ({ ver, pick, done, n }).
   Templates (admin only): dtpl/{id} = { name, v: { name, note, tg, meals }, at, by }. The editor is a draft on this phone (arcadm_dp_<uid>). */
/* Indian food list: [name, group, unit, kcal, protein, carbs, fat, usual qty]; values per 100 for g / ml, else per 1 unit. Approximate. */
const FOODS = [
  ['Roti (atta, plain)', 'Anaaj', 'piece', 85, 3, 18, 0.5, 2], ['Roti (ghee laga)', 'Anaaj', 'piece', 120, 3, 18, 4.5, 2], ['Bajra / jowar roti', 'Anaaj', 'piece', 110, 3, 21, 1.5, 2],
  ['Paratha (plain)', 'Anaaj', 'piece', 180, 4, 25, 7, 1], ['Aloo paratha', 'Anaaj', 'piece', 260, 6, 36, 10, 1], ['Paneer paratha', 'Anaaj', 'piece', 290, 11, 30, 13, 1],
  ['Chawal (white, cooked)', 'Anaaj', 'g', 130, 2.7, 28, 0.3, 150], ['Brown rice (cooked)', 'Anaaj', 'g', 112, 2.6, 23.5, 0.9, 150], ['Jeera rice', 'Anaaj', 'g', 160, 3, 28, 4, 150],
  ['Khichdi', 'Anaaj', 'katori', 200, 7, 32, 5, 1], ['Poha', 'Nashta', 'plate', 250, 5, 42, 7, 1], ['Upma', 'Nashta', 'plate', 250, 6, 36, 9, 1],
  ['Idli', 'Nashta', 'piece', 58, 2, 12, 0.2, 3], ['Dosa (plain)', 'Nashta', 'piece', 170, 4, 28, 4.5, 1], ['Masala dosa', 'Nashta', 'piece', 300, 6, 42, 12, 1],
  ['Besan chilla', 'Nashta', 'piece', 120, 6, 14, 4, 2], ['Moong dal chilla', 'Nashta', 'piece', 110, 7, 14, 3, 2], ['Dhokla', 'Nashta', 'piece', 40, 1.6, 6.5, 1, 4],
  ['Oats (dry)', 'Anaaj', 'g', 389, 16.9, 66, 6.9, 40], ['Daliya (dry)', 'Anaaj', 'g', 342, 12, 76, 1.3, 40], ['Muesli (dry)', 'Anaaj', 'g', 380, 10, 66, 8, 40], ['Cornflakes', 'Anaaj', 'g', 380, 7, 84, 0.9, 30],
  ['Bread (white)', 'Anaaj', 'slice', 70, 2.3, 13, 0.9, 2], ['Bread (brown)', 'Anaaj', 'slice', 75, 3, 13, 1, 2], ['Quinoa (cooked)', 'Anaaj', 'g', 120, 4.4, 21, 1.9, 150],
  ['Aloo (boiled)', 'Anaaj', 'g', 87, 1.9, 20, 0.1, 100], ['Shakarkandi (boiled)', 'Anaaj', 'g', 90, 2, 21, 0.1, 150],
  ['Dal (cooked, tadka)', 'Dal', 'katori', 150, 9, 22, 3, 1], ['Rajma (cooked)', 'Dal', 'katori', 210, 11, 30, 5, 1], ['Chole (cooked)', 'Dal', 'katori', 240, 11, 32, 7, 1],
  ['Sambar', 'Dal', 'katori', 130, 6, 18, 4, 1], ['Kala chana (boiled)', 'Dal', 'g', 160, 9, 27, 2.6, 100], ['Moong sprouts', 'Dal', 'g', 50, 4.5, 8, 0.4, 100],
  ['Soya chunks (dry)', 'Dal', 'g', 345, 52, 33, 0.5, 30], ['Tofu', 'Dal', 'g', 76, 8, 1.9, 4.8, 100], ['Roasted chana', 'Dal', 'g', 370, 20, 58, 5, 30],
  ['Doodh (toned)', 'Doodh', 'ml', 58, 3.1, 4.7, 3, 250], ['Doodh (full cream)', 'Doodh', 'ml', 88, 3.2, 4.8, 6.5, 250], ['Doodh (skimmed)', 'Doodh', 'ml', 35, 3.4, 5, 0.1, 250],
  ['Dahi / curd', 'Doodh', 'g', 60, 3, 4.5, 3, 100], ['Greek yogurt (low fat)', 'Doodh', 'g', 70, 10, 4, 1.5, 100], ['Paneer', 'Doodh', 'g', 265, 18, 1.2, 20.8, 100],
  ['Paneer (low fat)', 'Doodh', 'g', 200, 24, 4, 9, 100], ['Chaas / buttermilk', 'Doodh', 'glass', 40, 2, 3, 1.5, 1], ['Lassi (meethi)', 'Doodh', 'glass', 220, 7, 32, 7, 1],
  ['Cheese slice', 'Doodh', 'piece', 60, 3.5, 1, 4.8, 1], ['Raita', 'Doodh', 'katori', 90, 4, 7, 5, 1],
  ['Anda (whole, boiled)', 'Non-veg', 'piece', 72, 6.3, 0.4, 4.8, 2], ['Egg white', 'Non-veg', 'piece', 17, 3.6, 0.2, 0.1, 4], ['Omelette (2 eggs)', 'Non-veg', 'piece', 190, 13, 1, 15, 1],
  ['Chicken breast (cooked)', 'Non-veg', 'g', 165, 31, 0, 3.6, 150], ['Chicken curry', 'Non-veg', 'katori', 240, 22, 6, 14, 1], ['Fish (cooked)', 'Non-veg', 'g', 140, 20, 0, 6, 150],
  ['Fish curry', 'Non-veg', 'katori', 200, 20, 5, 11, 1], ['Mutton curry', 'Non-veg', 'katori', 300, 22, 6, 21, 1], ['Tuna (canned, in water)', 'Non-veg', 'g', 116, 26, 0, 1, 100],
  ['Prawns (cooked)', 'Non-veg', 'g', 99, 24, 0.2, 0.3, 100], ['Chicken biryani', 'Non-veg', 'plate', 500, 25, 60, 18, 1],
  ['Mixed veg sabzi', 'Sabzi', 'katori', 120, 3, 12, 7, 1], ['Aloo sabzi', 'Sabzi', 'katori', 170, 3, 22, 8, 1], ['Bhindi sabzi', 'Sabzi', 'katori', 130, 3, 12, 8, 1],
  ['Lauki / tori sabzi', 'Sabzi', 'katori', 90, 2, 9, 5, 1], ['Palak paneer', 'Sabzi', 'katori', 260, 13, 8, 20, 1], ['Paneer bhurji', 'Sabzi', 'katori', 280, 17, 6, 21, 1],
  ['Soya chunks sabzi', 'Sabzi', 'katori', 200, 18, 14, 8, 1], ['Salad (kheera, tamatar, pyaz)', 'Sabzi', 'katori', 30, 1.2, 6, 0.2, 1], ['Veg biryani', 'Sabzi', 'plate', 400, 9, 60, 13, 1],
  ['Kela / banana', 'Fal', 'piece', 105, 1.3, 27, 0.4, 1], ['Seb / apple', 'Fal', 'piece', 95, 0.5, 25, 0.3, 1], ['Santra / orange', 'Fal', 'piece', 62, 1.2, 15, 0.2, 1],
  ['Amrood / guava', 'Fal', 'piece', 68, 2.6, 14, 1, 1], ['Papita / papaya', 'Fal', 'g', 43, 0.5, 11, 0.3, 150], ['Tarbooz / watermelon', 'Fal', 'g', 30, 0.6, 7.6, 0.2, 200],
  ['Anaar / pomegranate', 'Fal', 'g', 83, 1.7, 19, 1.2, 100], ['Aam / mango', 'Fal', 'g', 60, 0.8, 15, 0.4, 150], ['Angoor / grapes', 'Fal', 'g', 69, 0.7, 18, 0.2, 100], ['Khajoor / dates', 'Fal', 'piece', 28, 0.2, 7.5, 0, 2],
  ['Badam / almond', 'Nuts', 'piece', 7, 0.25, 0.25, 0.6, 10], ['Akhrot / walnut (half)', 'Nuts', 'piece', 13, 0.3, 0.3, 1.3, 4], ['Kaju / cashew', 'Nuts', 'piece', 9, 0.3, 0.5, 0.7, 6],
  ['Peanuts (roasted)', 'Nuts', 'g', 585, 24, 21, 50, 30], ['Peanut butter', 'Nuts', 'tbsp', 95, 4, 3.2, 8, 1], ['Chia seeds', 'Nuts', 'tbsp', 58, 2, 5, 3.7, 1],
  ['Alsi / flax seeds', 'Nuts', 'tbsp', 53, 1.8, 2.9, 4.2, 1], ['Makhana', 'Nuts', 'g', 350, 9.7, 77, 0.1, 25],
  ['Veg sandwich', 'Snacks', 'piece', 250, 7, 35, 9, 1], ['Samosa', 'Snacks', 'piece', 260, 4, 30, 14, 1], ['Namkeen / bhujia', 'Snacks', 'g', 540, 15, 45, 34, 30],
  ['Biscuit (Marie)', 'Snacks', 'piece', 22, 0.4, 3.8, 0.5, 4], ['Pav bhaji', 'Snacks', 'plate', 450, 10, 60, 18, 1], ['Maggi (1 pack)', 'Snacks', 'plate', 350, 7, 47, 14, 1], ['Pizza', 'Snacks', 'slice', 270, 11, 33, 10, 2],
  ['Chai (doodh, cheeni)', 'Drinks', 'cup', 80, 2, 11, 2.5, 1], ['Coffee (doodh, cheeni)', 'Drinks', 'cup', 90, 3, 11, 3, 1], ['Black coffee / green tea', 'Drinks', 'cup', 2, 0.3, 0, 0, 1],
  ['Nariyal paani', 'Drinks', 'glass', 45, 0.5, 9, 0.5, 1], ['Fresh juice', 'Drinks', 'glass', 110, 1.7, 26, 0.5, 1], ['Cheeni / sugar', 'Drinks', 'tsp', 20, 0, 5, 0, 1],
  ['Shahad / honey', 'Drinks', 'tsp', 21, 0, 5.7, 0, 1], ['Gud / jaggery', 'Drinks', 'g', 383, 0.4, 98, 0.1, 10],
  ['Ghee', 'Ghee / oil', 'tsp', 45, 0, 0, 5, 1], ['Oil (any)', 'Ghee / oil', 'tsp', 45, 0, 0, 5, 1], ['Butter', 'Ghee / oil', 'tsp', 36, 0, 0, 4, 1],
  ['Whey protein', 'Supplement', 'scoop', 120, 24, 3, 1.5, 1]
].map(([n, g, u, kcal, p, c, f, q]) => ({ n, g, u, m: [kcal, p, c, f], q }));
const FGROUPS = [...new Set(FOODS.map(x => x.g))], DUNITS = ['piece', 'g', 'ml', 'katori', 'plate', 'glass', 'cup', 'slice', 'tbsp', 'tsp', 'scoop'];
const perOf = u => u === 'g' || u === 'ml' ? 100 : 1;
const fkey = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const foodBy = n => { const k = fkey(n); return k ? FOODS.find(x => fkey(x.n) === k) || FOODS.find(x => x.n.split(' / ').concat(x.n.replace(/\(.*?\)/g, '')).some(y => fkey(y) === k)) || null : null; };
const r1 = v => Math.round((+v || 0) * 10) / 10;
/* an item's macros from its per-unit base m = [kcal, p, c, f] */
const itCalc = x => { const k = (+x.q || 0) / perOf(x.u), m = x.m || [0, 0, 0, 0]; return { kcal: Math.round(m[0] * k), p: r1(m[1] * k), c: r1(m[2] * k), f: r1(m[3] * k) }; };
const itFood = (fd, q) => ({ n: fd.n, u: fd.u, q: q ?? fd.q, m: fd.m.slice() });
const DMEALS = [['Breakfast', '08:00'], ['Mid-morning', '11:00'], ['Lunch', '13:30'], ['Evening snack', '17:00'], ['Pre-workout', '18:00'], ['Post-workout', '20:00'], ['Dinner', '21:00'], ['Bedtime', '22:30']];
const DPC = new Map();   /* client id → { cur, form, log } */
let DPD = null;   /* { cid, v, base, err, opt: { meal: open option } } */
const dpKey = id => 'arcadm_dp_' + id;
const dpBlank = () => ({ name: '', note: '', tg: { kcal: '', p: '', c: '', f: '' }, meals: [] });
/* a sent plan → editable draft (per-unit base macros rebuilt from each item) */
const dpClone = p => JSON.parse(JSON.stringify({ name: p.name || '', note: p.note || '', tg: { kcal: (p.tg || {}).kcal ?? '', p: (p.tg || {}).p ?? '', c: (p.tg || {}).c ?? '', f: (p.tg || {}).f ?? '' },
  meals: (p.meals || []).map(m => ({ name: m.name || '', time: m.time || '', note: m.note || '', opts: (m.opts || []).map(o => ({ note: o.note || '', items: (o.items || []).map(x => {
    if (x.m) return { n: x.n, q: x.q, u: x.u, m: x.m }; const k = (+x.q || 0) / perOf(x.u) || 1; return { n: x.n, q: +x.q || 0, u: x.u || 'piece', m: [+x.kcal / k || 0, +x.p / k || 0, +x.c / k || 0, +x.f / k || 0] }; }) })) })) }));
const dpSum = items => items.reduce((t, x) => { const s = itCalc(x); return { kcal: t.kcal + s.kcal, p: t.p + s.p, c: t.c + s.c, f: t.f + s.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
const dayTot = v => v.meals.reduce((t, m) => { const s = dpSum((m.opts[0] || { items: [] }).items); return { kcal: t.kcal + s.kcal, p: t.p + s.p, c: t.c + s.c, f: t.f + s.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
async function loadDP(c, force) {
  if (DPC.has(c.id) && !force) return DPC.get(c.id);
  const from = ymdT(new Date(now() - 13 * DAY));
  const [cu, fm, lg] = await Promise.all([getDoc(doc(db, 'pt', c.id, 'diet', 'current')), getDoc(doc(db, 'pt', c.id, 'diet', 'form')), getDocs(query(collection(db, 'pt', c.id, 'dlog'), where(documentId(), '>=', from))).catch(() => null)]);
  const v = cu.exists() ? cu.data() : null, x = { cur: v ? { ...dpClone(v), start: v.start || '', ver: +v.ver || 1, sentAt: tsMs(v.sentAt) } : null,
    form: fm.exists() ? { f: fm.data().f || null, at: tsMs(fm.data().at), updatedAt: tsMs(fm.data().updatedAt) } : null,
    log: lg ? Object.fromEntries(lg.docs.map(d => [d.id, d.data()])) : {} };
  DPC.set(c.id, x); return x;
}
function dpDraft(c) {
  if (DPD && DPD.cid === c.id) return DPD;
  let kept = null; try { kept = JSON.parse(localStorage.getItem(dpKey(c.id)) || 'null'); } catch (e) { }
  const cur = (DPC.get(c.id) || {}).cur;
  DPD = kept && kept.v ? { cid: c.id, v: kept.v, base: kept.base || 0, opt: {} } : cur ? { cid: c.id, v: dpClone(cur), base: cur.ver, opt: {} } : null;
  return DPD;
}
const dpDirty = c => { const cur = (DPC.get(c.id) || {}).cur; return !!(DPD && DPD.cid === c.id && JSON.stringify(DPD.v) !== JSON.stringify(cur ? dpClone(cur) : null)); };
function dpKeep(c) { try { if (DPD && dpDirty(c)) localStorage.setItem(dpKey(c.id), JSON.stringify({ v: DPD.v, base: DPD.base, at: now() })); else localStorage.removeItem(dpKey(c.id)); } catch (e) { } }
/* targets from the assessment: Mifflin-St Jeor BMR × activity, then the first goal; protein by body weight, fat 25 % */
function dpTargets(a) {
  const w = +a.weightKg, h = +a.heightCm, age = +a.age; if (!(w && h && age)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * age + (a.gender === 'Male' ? 5 : a.gender === 'Female' ? -161 : -78);
  const act = Math.min(1.75, (a.job === 'active' ? 1.35 : 1.2) + Math.min(0.35, (+a.daysPerWeek || 0) * 0.05)), tdee = bmr * act;
  const g = (a.goals && a.goals[0]) || a.goal || 'general', mul = g === 'fatloss' ? 0.8 : g === 'muscle' ? 1.1 : g === 'stamina' || g === 'marathon' ? 1.05 : 1;
  const kcal = Math.round(tdee * mul / 10) * 10, pk = g === 'fatloss' || g === 'muscle' ? 2 : 1.6, p = Math.round(pk * Math.min(w, (+a.targetKg || w) + 10));
  const f = Math.round(kcal * 0.25 / 9), c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, p, c, f, why: `BMR ${Math.round(bmr)} × activity ${act.toFixed(2)} = ${Math.round(tdee)} kcal maintenance; goal "${PTL.goal[g] || g}" → ${mul === 1 ? 'same' : (mul < 1 ? '−' : '+') + Math.round(Math.abs(1 - mul) * 100) + '%'}. Protein ${pk} g/kg, fat 25%.` };
}
/* v101: a sabzi / curry / dal is eaten with roti, rice or something like it, so an option with one needs one of those too */
const DP_SIDE = /sabzi|sabji|bhaji|bhurji|curry|kadhi|\bdal\b|rajma|chole|sambar|palak paneer|korma|masala$/i;
const DP_BASE = /roti|chapati|phulka|paratha|parantha|chawal|rice|khichdi|idli|dosa|uttapam|appam|chilla|bread|toast|quinoa|\bpav\b|naan|kulcha|puri|poori|thepla|bhakri|biryani|pulao|daliya|millet|bajra|jowar|ragi/i;
const dpSide = x => { const fd = foodBy(x.n); if (fd) return (fd.g === 'Sabzi' && !/salad|biryani/i.test(fd.n)) || /curry|^dal |rajma|chole|sambar/i.test(fd.n); return DP_SIDE.test(x.n) && !DP_BASE.test(x.n); };
const dpBase = x => DP_BASE.test(x.n) || /pav bhaji|sandwich|pizza|maggi/i.test(x.n);
function dpCheck(v) {
  const e = [], tg = v.tg, n = x => x === '' || x == null ? NaN : +x;
  if (!(n(tg.kcal) >= 800 && n(tg.kcal) <= 6000)) e.push('Calories 800 se 6000 ke beech rakho.');
  if (!(n(tg.p) >= 20 && n(tg.p) <= 400)) e.push('Protein 20 se 400 g ke beech rakho.');
  if (!(n(tg.c) >= 0 && n(tg.c) <= 900)) e.push('Carbs 0 se 900 g ke beech rakho.');
  if (!(n(tg.f) >= 10 && n(tg.f) <= 300)) e.push('Fat 10 se 300 g ke beech rakho.');
  if (!v.meals.length) e.push('Kam se kam ek meal jodo.');
  v.meals.forEach((m, i) => { const nm = m.name.trim() || `Meal ${i + 1}`; if (!m.name.trim()) e.push(`Meal ${i + 1}: naam likho.`);
    if (m.time && !/^\d{2}:\d{2}$/.test(m.time)) e.push(`${nm}: time theek se chuno.`);
    m.opts.forEach((o, k) => { if (!o.items.length) e.push(`${nm} · option ${k + 1}: khana jodo ya option hatao.`);
      o.items.forEach(x => { if (!(+x.q > 0 && +x.q <= 5000)) e.push(`${nm} · ${x.n}: quantity 0 se zyada likho.`); });
      const side = o.items.filter(dpSide); if (side.length && !o.items.some(dpBase)) e.push(`${nm} · option ${k + 1}: ${side.map(x => x.n).join(', ')} ke saath roti, chawal ya aisa kuch jodo (sabzi akeli nahi khaate).`); }); });
  return [...new Set(e)];
}
async function secDT(c, body) {
  body.innerHTML = `<div class="center small-c"><div class="spin"></div></div>`;
  try { await loadDP(c); } catch (x) { if (PAGE && PAGE.id === c.id && PAGE.sec === 'dt') body.innerHTML = `<p class="empty">${x && x.code === 'permission-denied' ? 'Diet padhne ki permission nahi mili. Naye Firestore rules publish karo.' : 'Diet load nahi hua. Internet check karke ↻ dabao.'}</p>`; return; }
  if (!PAGE || PAGE.id !== c.id || PAGE.sec !== 'dt') return;
  dpRender(c, body);
}
const DFL = { diet: { veg: 'Veg', egg: 'Eggetarian', nonveg: 'Non-veg', vegan: 'Vegan' }, trainTime: { morning: 'Subah', afternoon: 'Dopahar', evening: 'Shaam', night: 'Raat', varies: 'Fix nahi' },
  avoid: { none: 'Kuch nahi', lactose: 'Doodh / lactose', gluten: 'Gluten (gehun)', nuts: 'Nuts / peanut', egg: 'Anda', onion_garlic: 'Pyaz-lehsun (Jain)', other: 'Kuch aur' },
  cook: { home: 'Ghar ka khana (family)', self: 'Khud banata hai', pg: 'PG / hostel / tiffin', out: 'Zyada bahar ka' }, outside: { never: 'Kabhi nahi', w12: '1-2 baar / hafta', w35: '3-5 baar / hafta', daily: 'Roz' },
  budget: { low: 'Kam', mid: 'Normal', high: 'Koi limit nahi' }, supps: { none: 'Kuch nahi', whey: 'Whey protein', creatine: 'Creatine', multi: 'Multivitamin', omega: 'Fish oil / omega-3', other: 'Kuch aur' } };
const dfl = (k, v) => Array.isArray(v) ? v.map(x => DFL[k][x] || x).join(', ') : DFL[k][v] || v || '—';
function dfHtml(X) {
  if (!X.form || !X.form.f) return `<div class="card"><h3>Diet form</h3><p class="meta">Client ne abhi diet form nahi bhara. Assessment form ke baad PT tab me "Diet form bharo" dikhta hai.</p></div>`;
  const f = X.form.f;
  return `<div class="card"><details class="dp-form"><summary><h3>Diet form</h3><span class="meta">${dtt(X.form.updatedAt || X.form.at)} · ${esc(dfl('diet', f.diet))} · ${f.meals} meals · ${esc(dfl('budget', f.budget))} budget</span></summary>
    ${f.avoid && !f.avoid.includes('none') ? `<div class="med"><b>Ye nahi khata</b><p>${esc(dfl('avoid', f.avoid))}${f.avoidNote ? ` — "${esc(f.avoidNote)}"` : ''}</p></div>` : ''}
    <dl class="dl"><div><dt>Ek din ka khana</dt><dd class="pre">"${esc(f.dayFood)}"</dd></div>${f.likes ? `<div><dt>Pasand</dt><dd>"${esc(f.likes)}"</dd></div>` : ''}
      <div><dt>Uthna / sona</dt><dd>${esc(t12(f.wake))} / ${esc(t12(f.sleep))}</dd></div><div><dt>Workout time</dt><dd>${esc(dfl('trainTime', f.trainTime))}</dd></div>
      <div><dt>Khana kaun banata</dt><dd>${esc(dfl('cook', f.cook))}</dd></div><div><dt>Bahar ka khana</dt><dd>${esc(dfl('outside', f.outside))}</dd></div>
      <div><dt>Paani / chai</dt><dd>${f.water} L / ${f.tea} cup</dd></div><div><dt>Supplements</dt><dd>${esc(dfl('supps', f.supps))}${f.suppNote ? ` — "${esc(f.suppNote)}"` : ''}</dd></div>
      ${f.note ? `<div><dt>Note</dt><dd>"${esc(f.note)}"</dd></div>` : ''}</dl></details></div>`;
}
/* the last 7 days of meal ticks (only days since the diet started) */
function dlHtml(X) {
  const cur = X.cur; if (!cur) return '';
  const days = [], d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); let done = 0, tot = 0;
  for (let i = 0; i < 7; i++, d.setDate(d.getDate() + 1)) { const id = ymdT(d), l = X.log[id], on = !cur.start || id >= cur.start, n = (l && +l.n) || cur.meals.length, k = l ? Math.min(n, (l.done || []).length) : 0;
    if (on) { done += k; tot += n; } days.push(`<span class="dl-d ${!on ? 'off' : k >= n ? 'all' : k ? 'some' : 'none'}"><small>${TDOW[(d.getDay() + 6) % 7]}</small><b>${on ? `${k}/${n}` : '–'}</b></span>`); }
  return `<div class="card"><h3>Pichle 7 din: meals ✓</h3><div class="dl-strip">${days.join('')}</div><p class="meta">${tot ? `<b>${Math.round(done / tot * 100)}%</b> meals tick kiye (${done}/${tot}). Client ✓ lagata hai jab meal kha leta hai.` : 'Abhi koi din nahi.'}</p></div>`;
}
const dpMac = s => `${Math.round(s.kcal)} kcal · P ${r1(s.p)} · C ${r1(s.c)} · F ${r1(s.f)}`;
function dpRender(c, body) {
  const X = DPC.get(c.id), cur = X.cur, D = dpDraft(c), P = ptDoc(c), hasForm = !!(P && P.a);
  const aiBtns = `<div class="tp-ai">${hasForm ? '<button class="btn alt" type="button" data-dpa="prompt">AI ke liye diet prompt copy karo</button>' : ''}<button class="btn alt" type="button" data-dpa="paste">AI ka diet paste karo</button></div>`;
  const tplBtns = `<div class="tp-ai"><button class="btn alt" type="button" data-dpa="tpl">Template se shuru karo</button>${D && D.v.meals.length ? '<button class="btn alt" type="button" data-dpa="tsave">Template save karo</button>' : ''}${cur ? '<button class="btn alt" type="button" data-dpa="hist">History (bheje hue)</button>' : ''}</div>`;
  if (!D) { body.innerHTML = dfHtml(X) + `<div class="card tp-empty"><h3>Diet plan</h3><p class="meta">${c.isPTClient ? 'Abhi koi diet plan nahi bheja. Targets (calories, protein) do aur har meal ke 2-3 options banao. Client ko app me "Aaj ka diet" dikhega, wo meals ✓ karega.' : 'PT band hai. Plan bana sakte ho, client ko tab dikhega jab PT chalu hoga.'}</p>
      <button class="btn wide" type="button" data-dpa="new">+ Naya diet plan banao</button>${tplBtns}${aiBtns}</div>`; return dpWire(c, body); }
  const v = D.v, dirty = dpDirty(c), errs = D.err || [], tot = dayTot(v), tg = v.tg, sug = hasForm ? dpTargets(P.a) : null;
  const diff = (a, b, u) => { if (b === '' || b == null || !+b) return ''; const d = Math.round(a - b); return `<i class="${Math.abs(d) <= +b * 0.05 ? 'ok' : d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}${u}</i>`; };
  body.innerHTML = dfHtml(X) + dlHtml(X) + `<div class="card tp-head"><div class="tp-st">${cur ? `<span class="st st-on">Bheja · v${cur.ver}</span><span class="meta">${dtt(cur.sentAt)}</span>` : '<span class="st st-pend">Abhi bheja nahi</span>'}${dirty ? '<span class="tp-draft">Draft (badlav bheje nahi)</span>' : ''}</div>
      <label class="l" for="dpN">Plan ka naam</label><input class="in" id="dpN" maxlength="60" placeholder="Jaise: Fat loss · Veg · 1800" value="${esc(v.name)}">
      <label class="l" for="dpNote">Client ke liye note <span class="meta">(diet card ke upar dikhega)</span></label><textarea class="in" id="dpNote" rows="2" maxlength="500" placeholder="Jaise: tel kam, roz 3 litre paani, cheeni band">${esc(v.note)}</textarea></div>
    <div class="card"><h3>Targets (roz)</h3><div class="dp-tg">${[['kcal', 'Calories', 'kcal'], ['p', 'Protein', 'g'], ['c', 'Carbs', 'g'], ['f', 'Fat', 'g']].map(([k, t, u]) => `<label><span>${t}</span><input class="in" type="number" inputmode="numeric" min="0" data-tg="${k}" value="${esc(tg[k])}" placeholder="${u}"></label>`).join('')}</div>
      ${sug ? `<button class="btn alt wide" type="button" data-dpa="calc">Form se calculate karo (${sug.kcal} kcal · ${sug.p} g protein)</button><p class="meta">${esc(sug.why)}</p>` : '<p class="meta">Assessment form aane ke baad yahan se targets calculate kar sakte ho.</p>'}
      <div class="dp-tot"><b>Plan ka total</b> <span class="meta">(har meal ka option 1)</span><div class="dp-tg2"><span>${Math.round(tot.kcal)} kcal ${diff(tot.kcal, tg.kcal, '')}</span><span>P ${Math.round(tot.p)} g ${diff(tot.p, tg.p, '')}</span><span>C ${Math.round(tot.c)} g ${diff(tot.c, tg.c, '')}</span><span>F ${Math.round(tot.f)} g ${diff(tot.f, tg.f, '')}</span></div></div></div>
    <div class="dp-meals">${v.meals.map((m, i) => { const k = Math.min(D.opt[i] || 0, m.opts.length - 1), o = m.opts[k], s = dpSum(o.items);
      return `<div class="card dp-meal" data-mi="${i}"><div class="dp-mh"><input class="in dp-mn" maxlength="40" data-mf="name" data-mi="${i}" placeholder="Meal ka naam" value="${esc(m.name)}" aria-label="Meal ka naam">${tp12(`data-mf="time" data-mi="${i}"`, m.time, 'Meal ka time')}
          <span class="tp-mv"><button class="iconb" type="button" data-dpa="mup" data-mi="${i}" aria-label="Upar" ${i ? '' : 'disabled'}>↑</button><button class="iconb" type="button" data-dpa="mdn" data-mi="${i}" aria-label="Neeche" ${i < v.meals.length - 1 ? '' : 'disabled'}>↓</button><button class="iconb tp-x" type="button" data-dpa="mrm" data-mi="${i}" aria-label="Meal hatao">✕</button></span></div>
        <div class="dp-ot" role="tablist">${m.opts.map((oo, kk) => `<button type="button" role="tab" data-dpa="opt" data-mi="${i}" data-k="${kk}" aria-selected="${kk === k}">Option ${kk + 1}<small>${Math.round(dpSum(oo.items).kcal)} kcal</small></button>`).join('')}${m.opts.length < 3 ? `<button type="button" class="dp-oadd" data-dpa="oadd" data-mi="${i}">+ Option</button>` : ''}</div>
        <div class="dp-items">${o.items.map((x, j) => { const s2 = itCalc(x); return `<div class="dp-it"><span class="sp"><b>${esc(x.n)}</b><span class="meta">${dpMac(s2)}</span></span>
            <label class="dp-q"><input class="in" type="number" inputmode="decimal" min="0" step="any" data-q="${j}" data-mi="${i}" value="${esc(x.q)}" aria-label="${esc(x.n)} quantity"><span>${esc(x.u)}</span></label><button class="iconb tp-x" type="button" data-dpa="irm" data-mi="${i}" data-j="${j}" aria-label="${esc(x.n)} hatao">✕</button></div>`; }).join('') || '<p class="meta">Is option me abhi kuch nahi.</p>'}</div>
        <div class="two dp-add"><button class="btn alt" type="button" data-dpa="food" data-mi="${i}">+ Khana jodo</button><button class="btn alt" type="button" data-dpa="custom" data-mi="${i}">+ Apna khana</button></div>
        <p class="dp-osum">Option ${k + 1}: <b>${dpMac(s)}</b></p>${o.items.some(dpSide) && !o.items.some(dpBase) ? `<p class="dp-warn">Sabzi akeli hai: is option me roti, chawal ya aisa kuch jodo.</p>` : ''}
        <input class="in tp-note" maxlength="200" data-of="note" data-mi="${i}" placeholder="Option ${k + 1} ka note (zaroori nahi): jaise paneer ki jagah tofu chalega" value="${esc(o.note)}">
        <input class="in tp-note" maxlength="200" data-mf="note" data-mi="${i}" placeholder="Meal ka note (zaroori nahi): jaise workout ke 1 ghante pehle" value="${esc(m.note)}">
        <div class="tp-links">${m.opts.length > 1 ? `<button class="linkb red-t" type="button" data-dpa="orm" data-mi="${i}">Option ${k + 1} hatao</button>` : ''}${m.opts.length < 3 ? `<button class="linkb" type="button" data-dpa="ocopy" data-mi="${i}">Option ${k + 1} copy karke naya option</button>` : ''}</div></div>`; }).join('')}</div>
    ${v.meals.length < 8 ? '<button class="btn alt wide" type="button" data-dpa="madd">+ Meal jodo</button>' : '<p class="meta">8 meals ho gaye (sabse zyada).</p>'}
    ${tplBtns}${aiBtns}
    ${errs.length ? `<div class="alert-s tp-err" role="alert"><b>Bhejne se pehle theek karo:</b><br>${errs.map(esc).join('<br>')}</div>` : ''}
    <div class="tp-send"><button class="btn wide" type="button" data-dpa="send">${cur ? 'Badlav client ko bhejo' : 'Client ko bhejo'}</button>
      <div class="tp-links"><button class="linkb" type="button" data-dpa="pdf">📄 PDF save / print karo</button>${dirty && cur ? '<button class="linkb" type="button" data-dpa="undo">Badlav chhodo (bheja hua plan wapas)</button>' : !cur ? '<button class="linkb red-t" type="button" data-dpa="drop">Draft hatao</button>' : ''}${cur ? '<button class="linkb red-t" type="button" data-dpa="end">Diet plan band karo</button>' : ''}</div></div>`;
  dpWire(c, body);
}
function dpWire(c, body) {
  const D = () => DPD && DPD.cid === c.id ? DPD : null;
  const re = () => { const y = scrollY; dpRender(c, body); scrollTo(0, y); };
  const edit = f => { f(); if (D()) D().err = null; dpKeep(c); re(); };
  const mark = () => { const st = body.querySelector('.tp-st'); if (st && !st.querySelector('.tp-draft') && dpDirty(c)) st.insertAdjacentHTML('beforeend', '<span class="tp-draft">Draft (badlav bheje nahi)</span>'); };
  body.oninput = e => { const t = e.target, d = D(); if (!d) return; const v = d.v, mi = +t.dataset.mi;
    if (t.id === 'dpN') v.name = t.value; else if (t.id === 'dpNote') v.note = t.value;
    else if (t.dataset.tg) v.tg[t.dataset.tg] = t.value === '' ? '' : Math.max(0, Math.round(+t.value));
    else if (t.dataset.mf) v.meals[mi][t.dataset.mf] = t.value;
    else if (t.dataset.of) v.meals[mi].opts[Math.min(d.opt[mi] || 0, v.meals[mi].opts.length - 1)].note = t.value;
    else if (t.dataset.q != null) { const o = v.meals[mi].opts[Math.min(d.opt[mi] || 0, v.meals[mi].opts.length - 1)], x = o.items[+t.dataset.q]; if (!x) return; x.q = t.value === '' ? '' : Math.max(0, +t.value);
      const row = t.closest('.dp-it'), s = itCalc(x); if (row) row.querySelector('.meta').textContent = dpMac(s); const os = t.closest('.dp-meal').querySelector('.dp-osum b'); if (os) os.textContent = dpMac(dpSum(o.items)); }
    else return;
    dpKeep(c); mark(); };
  body.onchange = e => { if (e.target.dataset.q != null || e.target.dataset.tg) re(); };
  body.onclick = async e => {
    const b = e.target.closest('[data-dpa]'); if (!b) return; const a = b.dataset.dpa, mi = +b.dataset.mi, P = ptDoc(c);
    if (a === 'pdf') { const d = D(); if (d && d.v) exportAdminPdf('diet', c, d.v); return; }
    if (a === 'new') { DPD = { cid: c.id, v: dpBlank(), base: 0, opt: {} }; const s = P && P.a && dpTargets(P.a); if (s) Object.assign(DPD.v.tg, { kcal: s.kcal, p: s.p, c: s.c, f: s.f });
      const n = (((DPC.get(c.id) || {}).form || {}).f || {}).meals || 4, pick = { 2: [0, 6], 3: [0, 2, 6], 4: [0, 2, 3, 6], 5: [0, 1, 2, 3, 6], 6: [0, 1, 2, 3, 6, 7] }[n] || [0, 2, 3, 6];
      DPD.v.meals = pick.map(k => ({ name: DMEALS[k][0], time: DMEALS[k][1], note: '', opts: [{ note: '', items: [] }] })); dpKeep(c); return re(); }
    if (a === 'prompt') { if (P && P.a) return promptSheet(c, 'Diet plan ka AI prompt', dpPrompt(c, P, DPC.get(c.id)), 'aiDietAt'); return; }
    if (a === 'paste') return dpPaste(c, body);
    if (a === 'tpl') return dpTplSheet(c, body);
    if (a === 'hist') return dpHistSheet(c, body);
    if (!D()) return; const v = D().v, m = v.meals[mi], ok = () => Math.min(D().opt[mi] || 0, m.opts.length - 1);
    if (a === 'calc') { const s = P && P.a && dpTargets(P.a); if (s) edit(() => Object.assign(v.tg, { kcal: s.kcal, p: s.p, c: s.c, f: s.f })); return toast('Targets form se bhar diye ✓'); }
    if (a === 'tsave') return dpTplSave(c);
    if (a === 'opt') { D().opt[mi] = +b.dataset.k; return re(); }
    if (a === 'oadd') return edit(() => { m.opts.push({ note: '', items: [] }); D().opt[mi] = m.opts.length - 1; });
    if (a === 'ocopy') return edit(() => { m.opts.push(JSON.parse(JSON.stringify(m.opts[ok()]))); D().opt[mi] = m.opts.length - 1; });
    if (a === 'orm') { const k = ok(); return confirmAcc(`Option ${k + 1} hatana hai?`, `${m.name || 'Is meal'} ka option ${k + 1} hat jayega.`, 'Haan, hatao', () => edit(() => { m.opts.splice(k, 1); D().opt[mi] = Math.max(0, k - 1); })); }
    if (a === 'mup' || a === 'mdn') return edit(() => { const j = a === 'mup' ? mi - 1 : mi + 1; if (j < 0 || j >= v.meals.length) return; [v.meals[mi], v.meals[j]] = [v.meals[j], v.meals[mi]]; D().opt = {}; });
    if (a === 'mrm') return confirmAcc(`${m.name || 'Ye meal'} hatana hai?`, 'Is meal ke saare options hat jayenge.', 'Haan, hatao', () => edit(() => { v.meals.splice(mi, 1); D().opt = {}; }));
    if (a === 'madd') return dpMealSheet(name => edit(() => { const p = DMEALS.find(x => x[0] === name); v.meals.push({ name, time: p ? p[1] : '', note: '', opts: [{ note: '', items: [] }] }); }));
    if (a === 'irm') return edit(() => m.opts[ok()].items.splice(+b.dataset.j, 1));
    if (a === 'food') return dpFoodPick(x => edit(() => m.opts[ok()].items.push(x)));
    if (a === 'custom') return dpCustom(x => edit(() => m.opts[ok()].items.push(x)));
    if (a === 'drop') return confirmAcc('Draft hatana hai?', 'Ye diet plan abhi client ko bheja nahi gaya. Hatane ke baad wapas nahi aayega.', 'Haan, hatao', () => { try { localStorage.removeItem(dpKey(c.id)); } catch (x) { } DPD = null; re(); });
    if (a === 'undo') return confirmAcc('Badlav chhodne hain?', 'Jo diet plan client ke paas hai wahi wapas aa jayega.', 'Haan, chhodo', () => { try { localStorage.removeItem(dpKey(c.id)); } catch (x) { } DPD = null; re(); });
    if (a === 'end') return confirmAcc(`${dispName(c)} ka diet plan band karna hai?`, 'Client ke app se "Aaj ka diet" hat jayega. History ke versions rahenge.', 'Haan, band karo', async () => {
      try { await deleteDoc(doc(db, 'pt', c.id, 'diet', 'current')); await loadDP(c, true); try { localStorage.removeItem(dpKey(c.id)); } catch (x) { } DPD = null; toast('Diet plan band ho gaya'); re(); }
      catch (x) { toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye rules publish hue?' : 'Nahi hua. Dobara try karo.', true); } });
    if (a === 'send') {
      v.name = v.name.trim().slice(0, 60); v.note = v.note.trim().slice(0, 500);
      const err = dpCheck(v); if (err.length) { D().err = err; re(); const el = body.querySelector('.tp-err'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const cur = (DPC.get(c.id) || {}).cur, ver = Math.max(cur ? cur.ver : 0, D().base || 0) + 1;
      const meals = v.meals.map(m2 => ({ name: m2.name.trim().slice(0, 40), time: m2.time || '', note: String(m2.note || '').trim().slice(0, 200),
        opts: m2.opts.map(o => ({ note: String(o.note || '').trim().slice(0, 200), items: o.items.slice(0, 15).map(x => ({ n: String(x.n).slice(0, 60), q: Math.round(+x.q * 100) / 100, u: x.u, ...itCalc(x) })) })) }));
      const data = { name: v.name || 'Diet plan', note: v.note, start: cur && cur.start ? cur.start : ymdT(new Date()), tg: { kcal: +v.tg.kcal, p: +v.tg.p, c: +v.tg.c, f: +v.tg.f }, meals, ver, sentAt: serverTimestamp(), by: USER.email };
      b.disabled = true; b.textContent = 'Bhej rahe hain…';
      try { const bt = writeBatch(db); bt.set(doc(db, 'pt', c.id, 'diet', 'current'), data); bt.set(doc(db, 'pt', c.id, 'diet', 'v' + ver), data); await bt.commit();
        try { localStorage.removeItem(dpKey(c.id)); } catch (x) { } DPD = null; await loadDP(c, true); toast(`Diet plan bhej diya ✓ (v${ver}). Client ko app kholte hi dikhega.`); re(); }
      catch (x) { b.disabled = false; b.textContent = 'Client ko bhejo'; toast(x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye Firestore rules publish karo.' : 'Diet plan nahi gaya. Internet check karke dobara try karo.', true); } }
  };
}
function dpMealSheet(cb) {
  const { m, close } = sheet(`<h2>Meal jodo</h2><div class="dp-mlist">${DMEALS.map(([n, t]) => `<button type="button" class="tp-pick" data-mn="${esc(n)}"><span class="sp"><b>${esc(n)}</b><span class="meta">${t}</span></span><span class="tp-plus">+</span></button>`).join('')}</div>
    <label class="l" for="dpMN">Ya apna naam</label><div class="row"><input class="in" id="dpMN" maxlength="40" placeholder="Jaise: Shaam ki chai"><button class="btn" type="button" data-own>Jodo</button></div><p class="err" id="dpMNE" role="alert"></p>`);
  m.addEventListener('click', e => { const p = e.target.closest('[data-mn]'); if (p) { close(); return cb(p.dataset.mn); }
    if (e.target.closest('[data-own]')) { const n = $('dpMN').value.trim(); if (n.length < 2) { $('dpMNE').textContent = 'Naam kam se kam 2 akshar ka.'; return; } close(); cb(n.slice(0, 40)); } });
}
function dpFoodPick(cb) {
  let fq = '', fg = 'Sab';
  /* best matches first: name starts with the search, then a word starts with it, then anywhere */
  const rank = x => { if (!fq) return 0; const n = x.n.toLowerCase(), q = fq.toLowerCase(); return n.startsWith(q) ? 0 : n.split(/[^a-z0-9]+/).some(w => w.startsWith(fkey(q))) ? 1 : 2; };
  const list = () => FOODS.filter(x => (fg === 'Sab' || x.g === fg) && (!fq || fkey(x.n).includes(fkey(fq)))).sort((a, b) => rank(a) - rank(b)).map(x => { const s = itCalc({ ...x }); return `<button type="button" class="tp-pick" data-fn="${esc(x.n)}"><span class="sp"><b>${esc(x.n)}</b><span class="meta">${x.q} ${esc(x.u)} · ${dpMac(s)}</span></span><span class="tp-plus">+</span></button>`; }).join('') || '<p class="meta">Kuch nahi mila. "+ Apna khana" se jodo.</p>';
  const { m, close } = sheet(`<h2>Khana jodo</h2><p class="meta">Values andaazan hain (ghar ke khane ke hisaab se). Jodne ke baad quantity badal sakte ho.</p><input class="in" id="dpQ" type="search" placeholder="Naam se dhoondo: roti, paneer, dal…" autocomplete="off">
    <div class="chips tp-chips">${['Sab', ...FGROUPS].map(g => `<button type="button" data-fg="${esc(g)}" aria-pressed="${g === 'Sab'}">${esc(g)}</button>`).join('')}</div><div class="tp-plist" id="dpL">${list()}</div>`);
  m.querySelector('.sheet').classList.add('tp-sheet');
  m.addEventListener('input', e => { if (e.target.id === 'dpQ') { fq = e.target.value.trim(); $('dpL').innerHTML = list(); } });
  m.addEventListener('click', e => { const g = e.target.closest('[data-fg]'); if (g) { fg = g.dataset.fg; m.querySelectorAll('[data-fg]').forEach(x => x.setAttribute('aria-pressed', x === g)); $('dpL').innerHTML = list(); return; }
    const p = e.target.closest('[data-fn]'); if (!p) return; const fd = FOODS.find(x => x.n === p.dataset.fn); if (!fd) return; close(); cb(itFood(fd)); });
}
function dpCustom(cb) {
  const { m, close } = sheet(`<h2>Apna khana jodo</h2><p class="meta">List me nahi hai to yahan likho. Calories aur macros is quantity ke liye likho.</p>
    <label class="l" for="dcN">Naam</label><input class="in" id="dcN" maxlength="60" placeholder="Jaise: Sattu drink">
    <div class="two"><div><label class="l" for="dcQ">Quantity</label><input class="in" id="dcQ" type="number" inputmode="decimal" min="0" step="any" value="1"></div><div><label class="l" for="dcU">Unit</label><select class="in" id="dcU">${DUNITS.map(u => `<option>${u}</option>`).join('')}</select></div></div>
    <div class="dp-tg"><label><span>kcal</span><input class="in" id="dcK" type="number" inputmode="numeric" min="0"></label><label><span>Protein g</span><input class="in" id="dcP" type="number" inputmode="decimal" min="0" step="any"></label><label><span>Carbs g</span><input class="in" id="dcC" type="number" inputmode="decimal" min="0" step="any"></label><label><span>Fat g</span><input class="in" id="dcF" type="number" inputmode="decimal" min="0" step="any"></label></div>
    <p class="err" id="dcE" role="alert"></p><div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Jodo</button></div>`);
  m.addEventListener('click', e => { if (!e.target.closest('[data-ok]')) return; const n = $('dcN').value.trim(), q = +$('dcQ').value, u = $('dcU').value, k = +$('dcK').value, p = +$('dcP').value || 0, cc = +$('dcC').value || 0, f = +$('dcF').value || 0, er = t => { $('dcE').textContent = t; };
    if (n.length < 2) return er('Naam likho.'); if (!(q > 0 && q <= 5000)) return er('Quantity 0 se zyada likho.'); if (!(k >= 0 && k <= 3000) || $('dcK').value === '') return er('Calories likho (0 se 3000).');
    if ([p, cc, f].some(x => x < 0 || x > 500)) return er('Protein, carbs, fat 0 se 500 g ke beech.');
    const per = q / perOf(u); close(); cb({ n: n.slice(0, 60), q, u, m: [k / per, p / per, cc / per, f / per] }); });
}
/* templates: dtpl/{id}, admin only */
async function dpTplSave(c) {
  const v = DPD.v, { m, close } = sheet(`<h2>Template save karo</h2><p class="meta">Ye diet plan template ban jayega. Doosre clients ke liye "Template se shuru karo" se use kar sakte ho.</p>
    <label class="l" for="dtN">Template ka naam</label><input class="in" id="dtN" maxlength="60" value="${esc(v.name)}" placeholder="Jaise: Veg fat loss 1600"><p class="err" id="dtE" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Save karo</button></div>`);
  m.addEventListener('click', async e => { const b = e.target.closest('[data-ok]'); if (!b) return; const n = $('dtN').value.trim(); if (n.length < 2) { $('dtE').textContent = 'Naam likho.'; return; }
    b.disabled = true; try { await addDoc(collection(db, 'dtpl'), { name: n.slice(0, 60), v: JSON.parse(JSON.stringify(v)), at: serverTimestamp(), by: USER.email }); close(); toast('Template save ho gaya ✓'); }
    catch (x) { b.disabled = false; $('dtE').textContent = x && x.code === 'permission-denied' ? 'Permission nahi mili. Naye Firestore rules publish karo.' : 'Save nahi hua. Dobara try karo.'; } });
}
async function dpTplSheet(c, body) {
  const { m, close } = sheet(`<h2>Template se shuru karo</h2><div id="dtL"><div class="center small-c"><div class="spin"></div></div></div>`);
  let T = [];
  const draw = () => { $('dtL').innerHTML = T.length ? T.map(t => { const s = dayTot(t.v); return `<div class="dp-tr"><span class="sp"><b>${esc(t.name)}</b><span class="meta">${Math.round(s.kcal)} kcal · P ${Math.round(s.p)} g · ${t.v.meals.length} meals${t.at ? ' · ' + dts(t.at) : ''}</span></span><button class="btn sm" type="button" data-use="${t.id}">Use karo</button><button class="iconb tp-x" type="button" data-del="${t.id}" aria-label="${esc(t.name)} delete">✕</button></div>`; }).join('') : '<p class="meta">Abhi koi template nahi. Diet plan banake "Template save karo" dabao.</p>'; };
  try { const s = await getDocs(collection(db, 'dtpl')); T = s.docs.map(d => ({ id: d.id, ...d.data(), at: tsMs(d.data().at) })).filter(t => t.v && Array.isArray(t.v.meals)).sort((a, b) => (b.at || 0) - (a.at || 0)); draw(); }
  catch (x) { $('dtL').innerHTML = `<p class="err">${x && x.code === 'permission-denied' ? 'Templates ke liye naye Firestore rules publish karo.' : 'Load nahi hua. Dobara try karo.'}</p>`; return; }
  m.addEventListener('click', e => { const u = e.target.closest('[data-use]'), d = e.target.closest('[data-del]');
    if (u) { const t = T.find(x => x.id === u.dataset.use); if (!t) return; const go = () => { close(); DPD = { cid: c.id, v: dpClone(t.v), base: ((DPC.get(c.id) || {}).cur || {}).ver || 0, opt: {} }; const P = ptDoc(c), s = P && P.a && dpTargets(P.a); dpKeep(c); dpRender(c, body); toast(`"${t.name}" se draft bana ✓. ${s ? 'Targets is client ke hisaab se check karo.' : ''}`); };
      return DPD && DPD.cid === c.id && dpDirty(c) ? confirmAcc('Abhi wala draft badalna hai?', 'Editor ka draft hat ke template aa jayega.', 'Haan, badlo', go) : go(); }
    if (d) { const t = T.find(x => x.id === d.dataset.del); if (!t) return; confirmAcc(`"${t.name}" delete karna hai?`, 'Template hamesha ke liye hat jayega. Jin clients ko plan bheja hai unpar asar nahi.', 'Haan, delete', async () => {
      try { await deleteDoc(doc(db, 'dtpl', t.id)); T = T.filter(x => x !== t); draw(); toast('Template delete ho gaya'); } catch (x) { toast('Delete nahi hua.', true); } }); } });
}
async function dpHistSheet(c, body) {
  const { m, close } = sheet(`<h2>Bheje hue diet plans</h2><div id="dhL"><div class="center small-c"><div class="spin"></div></div></div>`);
  let H = [];
  try { const s = await getDocs(collection(db, 'pt', c.id, 'diet')); H = s.docs.filter(d => /^v\d+$/.test(d.id)).map(d => ({ ...d.data(), sentAt: tsMs(d.data().sentAt) })).sort((a, b) => (b.ver || 0) - (a.ver || 0)); }
  catch (x) { $('dhL').innerHTML = '<p class="err">Load nahi hua. Dobara try karo.</p>'; return; }
  $('dhL').innerHTML = H.map((h, i) => `<details class="dp-h"${i ? '' : ' open'}><summary><b>v${h.ver} · ${esc(h.name || 'Diet plan')}</b><span class="meta">${dtt(h.sentAt)} · ${h.tg ? h.tg.kcal + ' kcal · P ' + h.tg.p + ' g' : ''} · ${(h.meals || []).length} meals</span></summary>
    ${(h.meals || []).map(mm => `<p class="dp-hm"><b>${esc(mm.name)}</b>${mm.time ? ' · ' + esc(t12(mm.time)) : ''}<br>${(mm.opts || []).map((o, k) => `<span class="meta">Option ${k + 1}: ${(o.items || []).map(x => `${esc(x.n)} ${x.q} ${esc(x.u)}`).join(', ')}</span>`).join('<br>')}</p>`).join('')}
    <button class="btn alt sm" type="button" data-hv="${h.ver}">Isse draft banao</button></details>`).join('') || '<p class="meta">Abhi koi version nahi.</p>';
  m.addEventListener('click', e => { const b = e.target.closest('[data-hv]'); if (!b) return; const h = H.find(x => String(x.ver) === b.dataset.hv); if (!h) return;
    const go = () => { close(); DPD = { cid: c.id, v: dpClone(h), base: ((DPC.get(c.id) || {}).cur || {}).ver || 0, opt: {} }; dpKeep(c); dpRender(c, body); toast(`v${h.ver} se draft bana ✓. Check karke bhejo.`); };
    DPD && DPD.cid === c.id && dpDirty(c) ? confirmAcc('Abhi wala draft badalna hai?', 'Editor ka draft hat ke purana version aa jayega.', 'Haan, badlo', go) : go(); });
}
/* AI: prompt with the profile + diet form, and the AI's JSON back into the editor */
function dpPrompt(c, P, X) {
  const f = X && X.form && X.form.f, s = dpTargets(P.a), tg = DPD && DPD.cid === c.id && +DPD.v.tg.kcal ? DPD.v.tg : s;
  const foods = FGROUPS.map(g => `${g}: ${FOODS.filter(x => x.g === g).map(x => `${x.n} [${x.u}]`).join(' | ')}`).join('\n');
  return `${profileText(c, P.a, P)}
${f ? `
DIET FORM
- Eats: ${dfl('diet', f.diet)} | Meals a day: ${f.meals} | Wakes ${f.wake}, sleeps ${f.sleep} | Works out: ${dfl('trainTime', f.trainTime)}
- A normal day now: "${f.dayFood}"${f.likes ? `\n- Likes: "${f.likes}"` : ''}
- Avoids / allergies: ${dfl('avoid', f.avoid)}${f.avoidNote ? ` — "${f.avoidNote}"` : ''}
- Who cooks: ${dfl('cook', f.cook)} | Eats out: ${dfl('outside', f.outside)} | Budget: ${dfl('budget', f.budget)}
- Water ${f.water} L/day, tea/coffee ${f.tea} cups/day | Supplements: ${dfl('supps', f.supps)}${f.suppNote ? ` — "${f.suppNote}"` : ''}${f.note ? `\n- Note: "${f.note}"` : ''}` : '\nDIET FORM\n- Not filled yet. Use the diet type from the profile.'}

DAILY TARGETS: ${tg ? `${tg.kcal} kcal, protein ${tg.p} g, carbs ${tg.c} g, fat ${tg.f} g` : 'decide sensible targets and say why'}

TASK
Make a one-day Indian diet plan (the same every day) that hits the targets within about 5%. Simple home food the client can really make, within the budget, respecting the diet type, avoid list, allergies and medical conditions. Main meals get 2–3 options with similar calories and protein so the client can swap.

REPLY FORMAT
First 3–5 short lines in simple Hinglish for me. Then ONLY this JSON in one code block:
{
  "name": "short plan name",
  "note": "1-2 lines for the client, simple Hinglish",
  "targets": { "kcal": 1800, "protein": 130, "carbs": 180, "fat": 55 },
  "meals": [
    { "name": "Breakfast", "time": "08:00", "note": "optional", "options": [
      { "note": "optional", "items": [ { "food": "Besan chilla", "qty": 2, "unit": "piece" }, { "food": "Dahi / curd", "qty": 150, "unit": "g" } ] },
      { "items": [ { "food": "Poha", "qty": 1, "unit": "plate" }, { "food": "Sattu drink", "qty": 1, "unit": "glass", "kcal": 160, "protein": 9, "carbs": 26, "fat": 2 } ] } ] }
  ]
}
RULES
- Prefer foods from the list below, written exactly as there, with the unit in [brackets]. For g and ml give grams / ml.
- A food that is not in the list must have kcal, protein, carbs and fat for that qty.
- A sabzi, curry or dal is never served alone: the same option must also have roti, chawal / rice, paratha, idli / dosa, chilla or bread with it.
- 1 to 8 meals, max 3 options per meal, max 15 foods per option. Times as HH:MM (24 h).

FOOD LIST (unit in brackets)
${foods}`;
}
function dpParse(txt) {
  const t = String(txt).replace(/```(json)?/gi, '').trim(), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  const v = dpBlank(), miss = [], tg = j.targets || {};
  v.name = String(j.name || '').slice(0, 60); v.note = String(j.note || '').slice(0, 500);
  for (const [k, a] of [['kcal', 'kcal'], ['p', 'protein'], ['c', 'carbs'], ['f', 'fat']]) if (+tg[a] > 0) v.tg[k] = Math.round(+tg[a]);
  v.meals = (Array.isArray(j.meals) ? j.meals : []).slice(0, 8).map((m, i) => ({ name: String(m.name || `Meal ${i + 1}`).slice(0, 40), time: /^\d{1,2}:\d{2}$/.test(m.time || '') ? String(m.time).padStart(5, '0') : '', note: String(m.note || '').slice(0, 200),
    opts: (Array.isArray(m.options) ? m.options : []).slice(0, 3).map(o => ({ note: String(o.note || '').slice(0, 200), items: (Array.isArray(o.items) ? o.items : []).slice(0, 15).map(x => {
      const fd = foodBy(x.food || x.name), q = +x.qty > 0 ? +x.qty : fd ? fd.q : 1, u = DUNITS.includes(x.unit) ? x.unit : fd ? fd.u : 'piece';
      if (fd && (!x.unit || x.unit === fd.u)) return itFood(fd, q);
      if (!(+x.kcal >= 0) || x.kcal == null) miss.push(String(x.food || x.name || '?'));
      const per = q / perOf(u) || 1; return { n: String(x.food || x.name || 'Food').slice(0, 60), q, u, m: [(+x.kcal || 0) / per, (+x.protein || 0) / per, (+x.carbs || 0) / per, (+x.fat || 0) / per] }; }) })).filter(o => o.items.length) })).filter(m => m.opts.length);
  return { v, miss };
}
function dpPaste(c, body) {
  const { m, close } = sheet(`<h2>AI ka diet paste karo</h2><p class="meta">AI ne jo JSON diya (\`{ "name": … "meals": [ … ] }\`) wo poora yahan paste karo. Bhejne se pehle editor me dekh sakte ho.</p>
    <textarea class="in pt-prompt" id="dpTx" placeholder='{ "name": "Veg fat loss", "meals": [ … ] }'></textarea><p class="err" id="dpTxE" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok>Editor me kholo</button></div>`);
  m.addEventListener('click', e => { if (!e.target.closest('[data-ok]')) return; let r;
    try { r = dpParse($('dpTx').value); } catch (x) { $('dpTxE').textContent = 'Ye JSON padh nahi paya. AI se kaho "sirf JSON do" aur poora paste karo.'; return; }
    if (!r.v.meals.length) { $('dpTxE').textContent = 'Isme koi meal nahi mila.'; return; }
    const go = () => { close(); DPD = { cid: c.id, v: r.v, base: ((DPC.get(c.id) || {}).cur || {}).ver || 0, opt: {} }; dpKeep(c); dpRender(c, body); toast(r.miss.length ? `Diet khul gaya. ${r.miss.length} khane ki calories nahi mili (0 kcal), check karo.` : 'Diet editor me khul gaya ✓. Check karke bhejo.'); };
    if (DPD && DPD.cid === c.id && dpDirty(c)) return confirmAcc('Abhi wala draft badalna hai?', 'Editor ka abhi wala draft hat ke AI wala diet aa jayega.', 'Haan, badlo', go);
    go(); });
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
        .then(ok => { if (ok) { PAYASK = { id: c.id, note: days === 'unl' ? 'Unlimited plan' : days + ' din plan', n: PAY.length }; render();
          } });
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
  const N = c.isPTClient ? await loadCN(c) : null; if (!PAGE || PAGE.id !== c.id || PAGE.sec !== 'wk') return;
  const ws = W.ws, month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const last = ws[0], ago = last ? Math.round((new Date().setHours(0, 0, 0, 0) - new Date(last.start).setHours(0, 0, 0, 0)) / DAY) : null, d30 = ws.filter(w => w.start > now() - 30 * DAY).length;
  const km = W.runs.reduce((a, r) => a + (+r.km || 0), 0);
  body.innerHTML = `<div class="stats"><div><b class="disp">${ws.length}</b><span>Total workouts</span></div><div><b class="disp">${d30}</b><span>Last 30 din</span></div>
      <div><b class="disp">${ago == null ? '—' : ago <= 0 ? 'Aaj' : ago === 1 ? 'Kal' : ago + ' din'}</b><span>Last workout${last ? ' · ' + dts(last.start) : ''}</span></div>${W.runs.length ? `<div><b class="disp">${Math.round(km * 10) / 10}</b><span>Run km</span></div>` : ''}</div>
    ${ws.length ? `<div class="wlist">${ws.slice(0, 120).map(w => { const d = new Date(w.start), sets = w.items.reduce((a, it) => a + it.sets.filter(s => s.done).length, 0),
        vol = w.items.reduce((a, it) => a + it.sets.reduce((b, s) => b + (s.done ? (s.w || 0) * (s.r || 0) : 0), 0), 0), mins = Math.round(((w.end || w.start) - w.start) / 60000);
      return `<details class="wk"${N && N.has(String(w.id)) ? ' data-note' : ''}><summary><span class="wd"><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-IN', { month: 'short' })}</small></span>
        <span class="sp"><b>${esc(w.name || 'Workout')}${N && N.has(String(w.id)) ? ' <span class="cn-dot" title="Coach note likha hai">💬</span>' : ''}</b><span class="meta">${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}, ${mins} min, ${sets} sets${vol ? ', ' + Math.round(vol).toLocaleString('en-IN') + ' kg' : ''}</span></span>${I.chev}</summary>
        <div class="wx">${w.items.map(it => { const ex = exInfo(it.ex, W.custom);
          return `<div class="wxi"><b>${esc(ex.name)}</b><span class="sets">${it.sets.map((s, i) => `<span class="${s.done ? '' : 'skip'}">${setText(ex, s)}</span>`).join('')}</span>${it.note ? `<span class="wxn">📝 ${esc(it.note)}</span>` : ''}</div>`; }).join('') || '<p class="meta">Koi exercise nahi</p>'}
          ${N ? (r => `<div class="cn-a ${r ? 'has' : ''}">${r ? `<p class="cn-at">💬 ${esc(r.text)}</p><p class="meta">Client ko dikh raha hai · ${dtt(r.at)}</p>` : ''}<button class="pill" type="button" data-cn="${esc(String(w.id))}">${r ? 'Note badlo' : '+ Coach note likho'}</button></div>`)(N.get(String(w.id))) : ''}</div></details>`; }).join('')}</div>`
      : `<p class="empty">${group(c) === 'pending' ? 'Approval ke baad yahan workouts dikhenge.' : 'Abhi tak koi workout save nahi hua.'}</p>`}
    ${N && N.err ? `<p class="alert-s">${N.err === 'rules' ? 'Coach notes ke liye naye Firestore rules publish karne hain.' : 'Coach notes load nahi hue. ↻ dabao.'}</p>` : ''}`;
  body.onclick = e => { const b = e.target.closest('[data-cn]'); if (!b || !N) return; const w = ws.find(x => String(x.id) === b.dataset.cn); if (w) cnSheetA(c, w, N); };
}
/* exercise name and set format, same rules as the app (built-in, admin-added, or the client's own) */
function exInfo(id, custom) {
  const r = rows().find(x => x.id === id); if (r) return r;
  const b = LIB0.find(e => e.id === id); if (b) return { ...b, k: autoType(b) };
  const u = (custom || []).find(e => e.id === id); if (u) return { ...u, k: u.k || autoType(u) };
  return { id, name: 'Exercise', k: 'wr' };
}
const kgf = v => (Math.round((+v || 0) * 10) / 10).toLocaleString('en-IN');
function exportAdminPdf(kind, c, v) {
  const root = $('print-root'); if (!root) return toast('PDF abhi tayar nahi hai');
  const cname = esc(c.name || adminName(c) || 'Client');
  const pic = COACH_PIC && /^data:image\/(jpeg|png|webp);base64,/.test(COACH_PIC) ? COACH_PIC : '';
  const av = pic ? `<img class="pr-av" src="${esc(pic)}" alt="Abhinav Vyas">` : `<span class="pr-av pr-avt">AV</span>`;
  let body = '', title = '', subT = '';
  if (kind === 'train') {
    title = esc(v.name || 'Training Plan');
    subT = `Start: ${esc(v.start || '–')} · ${v.weeks || 1} week(s)`;
    body = `${v.note ? `<p class="pr-note"><b>Coach Note:</b> ${esc(v.note)}</p>` : ''}
      ${(v.days || []).map((d, k) => {
        if (d.rest) return `<div class="pr-card pr-rest"><div class="pr-ch"><b>${TDOWH[k]}</b><span>Rest Day</span></div>${d.note ? `<p class="pr-mn">${esc(d.note)}</p>` : ''}</div>`;
        return `<div class="pr-card"><div class="pr-ch"><b>${TDOWH[k]} · ${esc(d.name || 'Workout')}</b><span>${(d.items || []).length} exercises</span></div>${d.note ? `<p class="pr-mn">${esc(d.note)}</p>` : ''}
          <table class="pr-tbl"><thead><tr><th>#</th><th>Exercise</th><th>Target</th><th>Note</th></tr></thead><tbody>
          ${(d.items || []).map((x, idx) => { const run = tpRun(x), tgt = run ? `${x.sets || 1}×${x.km || 0} km${x.pace ? ' @ ' + x.pace + '/km' : ''}` : `${x.sets || 3} sets${x.tgt ? ' · ' + x.tgt : ''}`;
            return `<tr><td>${idx + 1}</td><td><b>${esc(x.name || '')}</b></td><td>${esc(tgt)}</td><td>${esc(x.note || '–')}</td></tr>`; }).join('')}
          </tbody></table></div>`; }).join('')}`;
  } else {
    const tg = v.tg || {};
    title = esc(v.name || 'Diet Plan');
    subT = `${Math.round(tg.kcal || 0)} kcal · Protein ${Math.round(tg.p || 0)}g · Carbs ${Math.round(tg.c || 0)}g · Fat ${Math.round(tg.f || 0)}g`;
    body = `${v.note ? `<p class="pr-note"><b>Coach Note:</b> ${esc(v.note)}</p>` : ''}
      ${(v.meals || []).map((m, i) => `<div class="pr-card"><div class="pr-ch"><b>${i + 1}. ${esc(m.name || 'Meal')}</b><span>${m.time ? esc(t12(m.time)) : ''}</span></div>${m.note ? `<p class="pr-mn">${esc(m.note)}</p>` : ''}
        <div class="pr-opts">${(m.opts || []).map((o, k) => { const sm = dpSum(o.items || []), txt = (o.items || []).map(x => `${esc(x.n)} (${x.q}${esc(x.u)})`).join(', ');
          return `<div class="pr-opt"><b>Option ${k + 1}</b> <span class="pr-mac">(${Math.round(sm.kcal)} kcal · ${Math.round(sm.p)}g P)</span><p>${txt || '–'}</p>${o.note ? `<small>${esc(o.note)}</small>` : ''}</div>`; }).join('')}</div></div>`).join('')}`;
  }
  root.innerHTML = `<div class="pr-page"><header class="pr-head"><div><div class="pr-brand">ARC <span>LOG</span></div><h1>${title}</h1><p class="pr-sub">${cname} · ${subT}</p></div>
    <div class="pr-coach">${av}<div><b>Abhinav Vyas</b><span>@the_abhinav_arc</span></div></div></header>
    <main class="pr-body">${body}</main>
    <footer class="pr-foot">Prepared by Abhinav Vyas · app.theabhinavarc.com · ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</footer></div>`;
  root.hidden = false;
  const clean = () => { root.hidden = true; root.innerHTML = ''; };
  window.addEventListener('afterprint', clean, { once: true });
  setTimeout(() => { window.print(); setTimeout(clean, 1500); }, 100);
}
function setText(ex, s) { const r = s.r || 0, k = ex.k || (ex.muscle === 'Running' ? 'kt' : 'wr'), tg = s.tag && ['w', 'd', 'f'].includes(s.tag) ? ` (${s.tag.toUpperCase()})` : '';
  if (k === 'kt') { const t = Math.round(r), p = s.km > 0 && r > 0 ? r / s.km : 0, mm = x => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`; return `${kgf(s.km)} km · ${mm(t)}${p ? ` (${mm(p)}/km)` : ''}${tg}`; }
  return (k === 'r' ? `${r} reps` : k === 'sec' ? `${r} sec` : k === 'min' ? `${r} min` : k === 'd' ? `${r} m` : k === 'wd' ? `${kgf(s.w)} kg × ${r} m` : `${kgf(s.w)} × ${r}`) + tg; }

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
/* v107: coach photo. Cut to a square, 360 px, JPEG (about 20-40 KB) and kept in config/app.coachPic, so it needs no file storage. */
function picFrom(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('read'));
    r.onload = () => { const img = new Image(); img.onerror = () => rej(new Error('img'));
      img.onload = () => { const S = 360, k = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = S;
        const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
        g.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S); res(c.toDataURL('image/jpeg', 0.85)); };
      img.src = r.result; };
    r.readAsDataURL(file); });
}
function cpSheet() {
  let pic = COACH_PIC;
  const { m, close } = sheet(`<h2>Coach photo</h2><p class="meta">Clients ke PT tab me coach card par, Coach page par (badi) aur welcome message me dikhegi. Chehra beech me ho to sabse achha.</p>
    <div class="cp-prev"><span class="cp-av">${pic ? `<img src="${esc(pic)}" alt="Coach photo">` : 'AV'}</span></div>
    <label class="btn alt wide cp-pick">📷 Photo chuno<input type="file" id="cpF" accept="image/*" hidden></label>
    <p class="err" id="cpErr" role="alert"></p>
    <div class="two"><button class="btn alt" type="button" data-x>Band karo</button><button class="btn" type="button" data-ok disabled>Save karo</button></div>
    ${COACH_PIC ? '<button class="btn alt wide" type="button" data-del style="margin-top:8px">Photo hatao</button>' : ''}`);
  const ok = m.querySelector('[data-ok]'), err = t => { $('cpErr').textContent = t; };
  $('cpF').onchange = async () => { const f = $('cpF').files[0]; err(''); if (!f) return;
    if (!/^image\//.test(f.type)) return err('Sirf photo (JPG / PNG) chuno.');
    if (f.size > 20 * 1024 * 1024) return err('Photo bahut badi hai (20 MB se kam chuno).');
    try { pic = await picFrom(f); m.querySelector('.cp-av').innerHTML = `<img src="${esc(pic)}" alt="Coach photo">`; ok.disabled = pic === COACH_PIC; }
    catch (x) { err('Ye photo khul nahi payi. Doosri photo chuno.'); } };
  m.addEventListener('click', async e => {
    const del = e.target.closest('[data-del]'); if (!del && !e.target.closest('[data-ok]')) return;
    const v = del ? '' : pic; (del || ok).disabled = true;
    try { await setDoc(doc(db, 'config', 'app'), { coachPic: v, coachPicAt: now() }, { merge: true }); COACH_PIC = v; close();
      toast(v ? 'Coach photo lag gayi ✓ Clients ko agli baar app kholne par dikhegi.' : 'Photo hata di'); render(); }
    catch (x) { (del || ok).disabled = false; err(x && x.code === 'permission-denied' ? 'Permission nahi mili.' : 'Save nahi hua. Internet check karke dobara try karo.'); } });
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
  const when = t => t && t.toDate ? t.toDate().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'abhi';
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
  if (tab === 'more') { if (e.target.closest('[data-wa]')) return waSheet(); if (e.target.closest('[data-cp]')) return cpSheet(); if (e.target.closest('[data-logout]')) return $('out').click(); return; }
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
  WCACHE.clear(); CICACHE.clear(); CNCACHE.clear(); MSCACHE.clear();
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
  main.innerHTML = `<div class="login"><span class="login-mark" aria-hidden="true"><img src="${location.origin}/admin-icon-192.png" alt=""></span><h1 class="disp">Arc Admin</h1>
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
