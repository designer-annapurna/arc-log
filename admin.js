/* Arc Log admin: edit exercise names, add new exercises, remove exercises.
   Changes live in Firestore catalog/{id} (read by the app for everyone) and every action is logged in catalog_log.
   Only the admin account can write; the security rules enforce this, the check here just shows a friendly message. */
const ADMINS = ['adv12rocks@gmail.com'];
const V = '13.5.1', FB = `https://www.gstatic.com/firebasejs/${V}/`;
const { initializeApp } = await import(FB + 'firebase-app.js');
const { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut } = await import(FB + 'firebase-auth.js');
const { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, addDoc, query, orderBy, limit, serverTimestamp } = await import(FB + 'firebase-firestore.js');
const app = initializeApp({ apiKey: 'AIzaSyAxuXm3UfHDP_QrekR90uvMFIRCcXHHjlw', authDomain: 'arc-log-3f700.firebaseapp.com', projectId: 'arc-log-3f700',
  storageBucket: 'arc-log-3f700.firebasestorage.app', messagingSenderId: '826482147669', appId: '1:826482147669:web:b86752462b01372b062fdc' });
const auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function toast(t, bad) { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast ' + (bad ? 'bad' : 'ok'); d.setAttribute('role', bad ? 'alert' : 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2800); }

/* the built-in exercise list is read straight out of the app's own code, so both always match */
const src = await (await fetch('app.js?v=54', { cache: 'no-cache' })).text();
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

let CAT = [], LOG = [], tab = 'ex', q = '', mus = 'All', USER = null;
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
  tab === 'ex' ? vEx() : vRec();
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
$('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; render(); scrollTo(0, 0); } };
$('fab').onclick = () => form(null);
$('out').onclick = () => signOut(auth);

function loginView(msg) {
  $('tabs').hidden = true; $('fab').hidden = true; $('out').hidden = !USER; $('who').textContent = USER ? USER.email : '';
  main.innerHTML = `<div class="center"><p style="font-size:20px;font-weight:800;margin:0">Admin login</p><p class="meta" style="max-width:320px">${msg || 'Exercises badalne ke liye admin Google account se login karo.'}</p>
    ${USER ? '' : '<button class="btn" id="g" type="button">Google se login karo</button>'}</div>`;
  const g = $('g'); if (g) g.onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(x => { if (x && /popup/.test(x.code || '')) signInWithRedirect(auth, new GoogleAuthProvider()); else toast('Login nahi hua. Dobara try karo.', true); });
}
onAuthStateChanged(auth, async u => {
  USER = u;
  if (!u) return loginView();
  $('who').textContent = u.email; $('out').hidden = false;
  if (!ADMINS.includes((u.email || '').toLowerCase())) return loginView('Ye account admin nahi hai. Admin account se login karo.');
  main.innerHTML = '<div class="center"><div class="spin"></div></div>';
  try { await load(); render(); } catch (x) { loginView('Data load nahi hua. Internet check karke page refresh karo.'); }
});
