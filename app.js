/* Arc Log: personal workout tracker. All data stays in this browser (localStorage). */
{
const FORM_CHECK = 'https://designer-annapurna.github.io/form-check/';
const KEY = 'arclog_v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtDate = ts => new Date(ts).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDur = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const e1rm = (w, r) => r > 0 ? w * (1 + r / 30) : 0;
const kg = v => (Math.round(v * 10) / 10).toLocaleString('en-IN');

/* ---------- exercise library (own list) ---------- */
const MUSCLES = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];
const MH = { Chest: 'Chhati', Back: 'Peeth', Legs: 'Pair', Shoulders: 'Kandhe', Arms: 'Haath', Core: 'Pet / Core' };
const LIB = [
  ['Bench Press (Barbell)', 'Chest', 'Barbell'], ['Incline Bench Press (Dumbbell)', 'Chest', 'Dumbbell'], ['Flat Dumbbell Press', 'Chest', 'Dumbbell'], ['Dumbbell Fly', 'Chest', 'Dumbbell'],
  ['Cable Crossover', 'Chest', 'Cable'], ['Machine Chest Press', 'Chest', 'Machine'], ['Push-up', 'Chest', 'Bodyweight'], ['Chest Dip', 'Chest', 'Bodyweight'], ['Pec Deck', 'Chest', 'Machine'],
  ['Deadlift', 'Back', 'Barbell'], ['Pull-up', 'Back', 'Bodyweight'], ['Chin-up', 'Back', 'Bodyweight'], ['Lat Pulldown', 'Back', 'Cable'], ['Barbell Row', 'Back', 'Barbell'],
  ['Seated Cable Row', 'Back', 'Cable'], ['One-arm Dumbbell Row', 'Back', 'Dumbbell'], ['T-Bar Row', 'Back', 'Barbell'], ['Face Pull', 'Back', 'Cable'], ['Straight-arm Pulldown', 'Back', 'Cable'],
  ['Back Squat (Barbell)', 'Legs', 'Barbell'], ['Front Squat', 'Legs', 'Barbell'], ['Hack Squat', 'Legs', 'Machine'], ['Leg Press', 'Legs', 'Machine'], ['Romanian Deadlift', 'Legs', 'Barbell'],
  ['Walking Lunge', 'Legs', 'Dumbbell'], ['Bulgarian Split Squat', 'Legs', 'Dumbbell'], ['Goblet Squat', 'Legs', 'Dumbbell'], ['Leg Extension', 'Legs', 'Machine'], ['Lying Leg Curl', 'Legs', 'Machine'],
  ['Seated Leg Curl', 'Legs', 'Machine'], ['Hip Thrust', 'Legs', 'Barbell'], ['Standing Calf Raise', 'Legs', 'Machine'], ['Seated Calf Raise', 'Legs', 'Machine'],
  ['Overhead Press (Barbell)', 'Shoulders', 'Barbell'], ['Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell'], ['Arnold Press', 'Shoulders', 'Dumbbell'], ['Lateral Raise', 'Shoulders', 'Dumbbell'],
  ['Cable Lateral Raise', 'Shoulders', 'Cable'], ['Front Raise', 'Shoulders', 'Dumbbell'], ['Rear Delt Fly', 'Shoulders', 'Dumbbell'], ['Upright Row', 'Shoulders', 'Barbell'], ['Shrug', 'Shoulders', 'Dumbbell'],
  ['Barbell Curl', 'Arms', 'Barbell'], ['Dumbbell Curl', 'Arms', 'Dumbbell'], ['Hammer Curl', 'Arms', 'Dumbbell'], ['Preacher Curl', 'Arms', 'Machine'], ['Cable Curl', 'Arms', 'Cable'],
  ['Tricep Pushdown', 'Arms', 'Cable'], ['Skull Crusher', 'Arms', 'Barbell'], ['Overhead Tricep Extension', 'Arms', 'Dumbbell'], ['Close-grip Bench Press', 'Arms', 'Barbell'], ['Bench Dip', 'Arms', 'Bodyweight'],
  ['Plank (seconds)', 'Core', 'Bodyweight'], ['Crunch', 'Core', 'Bodyweight'], ['Hanging Leg Raise', 'Core', 'Bodyweight'], ['Cable Crunch', 'Core', 'Cable'], ['Russian Twist', 'Core', 'Bodyweight'], ['Ab Wheel Rollout', 'Core', 'Bodyweight']
].map(([name, muscle, equip], i) => ({ id: 'x' + i, name, muscle, equip }));

/* ---------- data ---------- */
function fresh() {
  const id = n => LIB.find(e => e.name === n).id, rt = (name, list) => ({ id: uid(), name, items: list.map(n => ({ ex: id(n), sets: 3 })) });
  return { v: 1, custom: [], workouts: [], runs: [], active: null, settings: { rest: 90 },
    routines: [rt('Push day', ['Bench Press (Barbell)', 'Incline Bench Press (Dumbbell)', 'Dumbbell Shoulder Press', 'Lateral Raise', 'Tricep Pushdown']),
      rt('Pull day', ['Lat Pulldown', 'Seated Cable Row', 'One-arm Dumbbell Row', 'Face Pull', 'Dumbbell Curl']),
      rt('Leg day', ['Hack Squat', 'Leg Press', 'Romanian Deadlift', 'Lying Leg Curl', 'Standing Calf Raise'])] };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
let saveOk = true;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; toast('Save nahi hua: phone ki storage bhari ho sakti hai. More → Backup le lo.'); } }
const exById = id => LIB.find(e => e.id === id) || S.custom.find(e => e.id === id) || { id, name: 'Unknown exercise', muscle: '', equip: '' };
const allEx = () => [...LIB, ...S.custom];

/* last finished sets for an exercise */
function lastSets(exId, beforeTs = Infinity) {
  for (let i = S.workouts.length - 1; i >= 0; i--) { const w = S.workouts[i]; if (w.start >= beforeTs) continue;
    const it = w.items.find(x => x.ex === exId); if (it && it.sets.some(s => s.done)) return it.sets.filter(s => s.done); }
  return null;
}
function bests(exId, beforeTs = Infinity) {
  let w = 0, e = 0, v = 0;
  for (const wk of S.workouts) { if (wk.start >= beforeTs) continue; for (const it of wk.items) if (it.ex === exId) for (const s of it.sets) if (s.done) {
    w = Math.max(w, s.w || 0); e = Math.max(e, e1rm(s.w || 0, s.r || 0)); v = Math.max(v, (s.w || 0) * (s.r || 0)); } }
  return { w, e, v };
}
const volOf = w => w.items.reduce((a, it) => a + it.sets.reduce((b, s) => b + (s.done ? (s.w || 0) * (s.r || 0) : 0), 0), 0);
const setsOf = w => w.items.reduce((a, it) => a + it.sets.filter(s => s.done).length, 0);

/* ---------- UI shell ---------- */
let tab = 'workout', sub = null;
const view = $('view');
function toast(msg) { const d = document.createElement('div'); d.textContent = msg; d.setAttribute('role', 'status');
  Object.assign(d.style, { position: 'fixed', left: '50%', top: '72px', transform: 'translateX(-50%)', background: '#22252c', border: '1px solid #3a3e48', borderRadius: '12px', padding: '10px 14px', zIndex: 30, maxWidth: '90vw', fontWeight: 600 });
  document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
function go(t, s = null) { tab = t; sub = s; render(); window.scrollTo(0, 0); }
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });

function modal(html, onClick) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) close(); else onClick && onClick(e, close, m); });
  const close = () => m.remove(); document.body.appendChild(m); return { m, close };
}
function ask(text, yes, danger) {
  modal(`<p class="h">${esc(text)}</p><div class="row"><button class="btn alt sp" data-a="no" type="button">Nahi</button><button class="btn ${danger ? 'red' : ''} sp" data-a="yes" type="button">Haan</button></div>`,
    (e, close) => { const a = e.target.closest('[data-a]'); if (!a) return; close(); if (a.dataset.a === 'yes') yes(); });
}

function render() {
  for (const b of $('tabs').children) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  $('topRight').innerHTML = '';
  ({ workout: S.active ? vActive : (sub === 'routine' ? vRoutineEdit : vStart), history: sub ? vDetail : vHistory, progress: vProgress, run: vRun, more: vMore })[tab]();
}

/* ---------- start screen ---------- */
function vStart() {
  const last = S.workouts.at(-1), wk = weekStats();
  view.innerHTML = `
    <div class="card"><div class="row"><div class="sp"><div class="mute small">Is hafte</div><div class="big">${wk.n} <span class="small mute" style="font-family:'Fira Sans'">workouts</span></div></div>
      <div style="text-align:right"><div class="mute small">Volume</div><div class="big">${kg(wk.vol / 1000)}<span class="small mute" style="font-family:'Fira Sans'"> t</span></div></div></div>
      ${last ? `<p class="small mute" style="margin:8px 0 0">Pichhla workout: ${esc(last.name)} · ${fmtDate(last.start)}</p>` : ''}</div>
    <button class="btn wide" data-a="empty" type="button">+ Khaali workout shuru karo</button>
    <div class="row" style="margin:18px 0 8px"><p class="h sp" style="margin:0">Mere routines</p><button class="btn alt sm" data-a="newR" type="button">+ Naya routine</button></div>
    ${S.routines.map(r => `<div class="card"><div class="row"><b class="sp" style="font-size:17px">${esc(r.name)}</b><button class="btn alt sm" data-a="editR" data-id="${r.id}" type="button">Edit</button></div>
      <div class="routine-items">${r.items.map(it => esc(exById(it.ex).name) + ` ×${it.sets}`).join(' · ') || 'Koi exercise nahi'}</div>
      <button class="btn wide" data-a="startR" data-id="${r.id}" type="button">▶ ${esc(r.name)} shuru karo</button></div>`).join('')}
    <a class="card row" href="${FORM_CHECK}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;border-color:#2f4a1d">
      <span style="font-size:28px">🎥</span><span class="sp"><b>Form Check</b><br><span class="small mute">Set ki video daalo, form score aur coach video pao</span></span><span class="mute">↗</span></a>`;
  view.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'empty') startWorkout(null);
    if (a === 'startR') startWorkout(S.routines.find(r => r.id === b.dataset.id));
    if (a === 'newR') { const r = { id: uid(), name: 'Naya routine', items: [] }; S.routines.push(r); save(); editing = r.id; go('workout', 'routine'); }
    if (a === 'editR') { editing = b.dataset.id; go('workout', 'routine'); } };
}
function weekStats() { const now = new Date(), mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const ws = S.workouts.filter(w => w.start >= mon.getTime()); return { n: ws.length, vol: ws.reduce((a, w) => a + volOf(w), 0) }; }

/* ---------- routine editor ---------- */
let editing = null;
function vRoutineEdit() {
  const r = S.routines.find(x => x.id === editing); if (!r) return go('workout');
  view.innerHTML = `<label class="l" for="rName">Routine ka naam</label><input class="in" id="rName" value="${esc(r.name)}" maxlength="40">
    <p class="h" style="margin-top:16px">Exercises</p>
    ${r.items.map((it, i) => `<div class="card row"><b class="sp">${esc(exById(it.ex).name)}</b>
      <label class="small mute">Sets <input class="in" style="width:64px;display:inline-block" type="number" inputmode="numeric" min="1" max="12" value="${it.sets}" data-sets="${i}"></label>
      <button class="btn alt sm" data-a="up" data-i="${i}" type="button" aria-label="Upar">↑</button><button class="btn red sm" data-a="rm" data-i="${i}" type="button" aria-label="Hatao">✕</button></div>`).join('') || '<p class="mute">Abhi koi exercise nahi.</p>'}
    <button class="btn alt wide" data-a="add" type="button">+ Exercise jodo</button>
    <div class="row" style="margin-top:16px"><button class="btn red sp" data-a="del" type="button">Routine delete</button><button class="btn sp" data-a="done" type="button">Save</button></div>`;
  $('rName').oninput = e => { r.name = e.target.value || 'Routine'; save(); };
  view.oninput = e => { if (e.target.dataset.sets != null) { r.items[+e.target.dataset.sets].sets = Math.max(1, Math.min(12, +e.target.value || 1)); save(); } };
  view.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i;
    if (a === 'add') pickExercises(ids => { ids.forEach(id => r.items.push({ ex: id, sets: 3 })); save(); render(); });
    if (a === 'rm') { r.items.splice(i, 1); save(); render(); }
    if (a === 'up' && i > 0) { [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]]; save(); render(); }
    if (a === 'del') ask(`"${r.name}" delete karna hai?`, () => { S.routines = S.routines.filter(x => x !== r); save(); go('workout'); }, true);
    if (a === 'done') go('workout'); };
}

/* ---------- exercise picker ---------- */
function pickExercises(cb) {
  let q = '', mus = 'All'; const sel = new Set();
  const listHtml = () => allEx().filter(e => (mus === 'All' || e.muscle === mus) && e.name.toLowerCase().includes(q.toLowerCase()))
    .map(e => `<button class="pick ${sel.has(e.id) ? 'sel' : ''}" data-id="${e.id}" type="button"><span class="sp"><b>${esc(e.name)}</b><br><span class="m">${esc(MH[e.muscle] || e.muscle)} · ${esc(e.equip)}</span></span><span>${sel.has(e.id) ? '✓' : '+'}</span></button>`).join('')
    || `<p class="mute">Nahi mila. Upar naam likhkar "Nayi exercise" banao.</p>`;
  const { m, close } = modal(`<div class="row"><p class="h sp" style="margin:0">Exercise chuno</p><button class="btn sm" data-a="ok" type="button">Jodo (<span id="pkN">0</span>)</button></div>
    <input class="in" id="pkQ" placeholder="Search…" style="margin-top:10px">
    <div class="filters" id="pkF">${['All', ...MUSCLES].map(x => `<button type="button" data-m="${x}" aria-pressed="${x === 'All'}">${x === 'All' ? 'Sab' : MH[x]}</button>`).join('')}</div>
    <div id="pkL">${listHtml()}</div><button class="btn alt wide" data-a="new" type="button" style="margin-top:10px">+ Nayi exercise banao</button>`,
    (e, close) => { const p = e.target.closest('.pick'), f = e.target.closest('[data-m]'), a = e.target.closest('[data-a]');
      if (p) { sel.has(p.dataset.id) ? sel.delete(p.dataset.id) : sel.add(p.dataset.id); m.querySelector('#pkL').innerHTML = listHtml(); m.querySelector('#pkN').textContent = sel.size; }
      if (f) { mus = f.dataset.m; for (const x of m.querySelectorAll('[data-m]')) x.setAttribute('aria-pressed', x === f); m.querySelector('#pkL').innerHTML = listHtml(); }
      if (a && a.dataset.a === 'ok') { close(); cb([...sel]); }
      if (a && a.dataset.a === 'new') { close(); newExercise(q, id => cb([id])); } });
  m.querySelector('#pkQ').oninput = e => { q = e.target.value; m.querySelector('#pkL').innerHTML = listHtml(); };
}
function newExercise(name, cb) {
  modal(`<p class="h">Nayi exercise</p><label class="l" for="neN">Naam</label><input class="in" id="neN" value="${esc(name)}" maxlength="40">
    <label class="l" for="neM">Muscle</label><select class="in" id="neM">${MUSCLES.map(x => `<option value="${x}">${MH[x]}</option>`).join('')}</select>
    <label class="l" for="neE">Equipment</label><select class="in" id="neE">${['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Other'].map(x => `<option>${x}</option>`).join('')}</select>
    <button class="btn wide" data-a="ok" type="button" style="margin-top:14px">Banao</button>`, (e, close, m) => {
      if (!e.target.closest('[data-a=ok]')) return; const n = m.querySelector('#neN').value.trim(); if (!n) return;
      const ex = { id: 'c' + uid(), name: n, muscle: m.querySelector('#neM').value, equip: m.querySelector('#neE').value }; S.custom.push(ex); save(); close(); cb(ex.id); });
}

/* ---------- active workout ---------- */
function startWorkout(r) {
  if (S.active) return go('workout');
  S.active = { id: uid(), name: r ? r.name : 'Workout', start: Date.now(), items: (r ? r.items : []).map(it => ({ ex: it.ex, sets: Array.from({ length: it.sets }, () => ({ w: null, r: null, done: false })) })) };
  save(); go('workout');
}
let rest = null, restTick = null;
function vActive() {
  const A = S.active;
  $('topRight').innerHTML = `<span class="mute small" id="elapsed">${fmtDur((Date.now() - A.start) / 1000)}</span>`;
  view.innerHTML = `<input class="in" id="wName" value="${esc(A.name)}" maxlength="40" style="font-weight:800;font-size:18px;margin-bottom:12px" aria-label="Workout ka naam">
    ${A.items.map((it, i) => exCard(it, i)).join('') || '<div class="empty">Neeche se exercise jodo.</div>'}
    <button class="btn alt wide" data-a="add" type="button">+ Exercise jodo</button>
    <div class="row" style="margin-top:14px"><button class="btn red sp" data-a="cancel" type="button">Cancel</button><button class="btn sp" data-a="finish" type="button">✓ Finish</button></div>
    <div style="height:70px"></div>`;
  $('wName').oninput = e => { A.name = e.target.value || 'Workout'; save(); };
  view.oninput = e => { const t = e.target; if (t.dataset.f == null) return; const s = A.items[+t.dataset.i].sets[+t.dataset.s]; s[t.dataset.f] = num(t.value); save(); };
  view.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i, si = +b.dataset.s;
    if (a === 'add') pickExercises(ids => { ids.forEach(id => A.items.push({ ex: id, sets: [{ w: null, r: null, done: false }] })); save(); render(); });
    if (a === 'addSet') { const ss = A.items[i].sets, lastS = ss.at(-1); ss.push({ w: lastS ? lastS.w : null, r: lastS ? lastS.r : null, done: false }); save(); render(); }
    if (a === 'rmSet') { A.items[i].sets.splice(si, 1); if (!A.items[i].sets.length) A.items.splice(i, 1); save(); render(); }
    if (a === 'rmEx') ask(`${exById(A.items[i].ex).name} hatana hai?`, () => { A.items.splice(i, 1); save(); render(); }, true);
    if (a === 'ck') toggleSet(i, si);
    if (a === 'cancel') ask('Ye workout cancel karna hai? Iska data save nahi hoga.', () => { S.active = null; stopRest(); save(); go('workout'); }, true);
    if (a === 'finish') finish(); };
  drawRest();
}
function exCard(it, i) {
  const ex = exById(it.ex), prev = lastSets(it.ex);
  return `<div class="ex"><div class="ex-h"><b>${esc(ex.name)}</b><button class="btn alt sm" data-a="rmEx" data-i="${i}" type="button" aria-label="Exercise hatao">✕</button></div>
    <div class="prev">${prev ? 'Pichhli baar: ' + prev.map(s => `${kg(s.w || 0)}×${s.r || 0}`).join(', ') : 'Pehli baar'}</div>
    <div class="sets"><div class="hd">Set</div><div class="hd">Pichhla</div><div class="hd">kg</div><div class="hd">Reps</div><div class="hd">✓</div>
    ${it.sets.map((s, j) => { const p = prev && prev[j];
      return `<div class="n" data-a="rmSet" data-i="${i}" data-s="${j}" title="Set hatane ke liye dabao">${j + 1}</div><div class="pv">${p ? `${kg(p.w || 0)}×${p.r || 0}` : '–'}</div>
      <div class="${s.done ? 'done' : ''}"><input type="number" inputmode="decimal" step="0.5" min="0" value="${s.w ?? ''}" placeholder="${p ? p.w : ''}" data-f="w" data-i="${i}" data-s="${j}" aria-label="Set ${j + 1} kg"></div>
      <div class="${s.done ? 'done' : ''}"><input type="number" inputmode="numeric" min="0" value="${s.r ?? ''}" placeholder="${p ? p.r : ''}" data-f="r" data-i="${i}" data-s="${j}" aria-label="Set ${j + 1} reps"></div>
      <button class="ck ${s.done ? 'on' : ''}" data-a="ck" data-i="${i}" data-s="${j}" type="button" aria-pressed="${s.done}" aria-label="Set ${j + 1} done">✓</button>`; }).join('')}
    </div><button class="btn alt sm" data-a="addSet" data-i="${i}" type="button" style="margin-top:8px">+ Set</button></div>`;
}
function toggleSet(i, si) {
  const it = S.active.items[i], s = it.sets[si], p = (lastSets(it.ex) || [])[si];
  if (!s.done) { if (s.w == null && p) s.w = p.w; if (s.r == null && p) s.r = p.r; if (s.w == null) s.w = 0;
    if (!s.r) { toast('Pehle reps likho'); return; } s.done = true; startRest(); }
  else s.done = false;
  save(); render();
}
function startRest() { rest = { end: Date.now() + S.settings.rest * 1000, total: S.settings.rest }; clearInterval(restTick); restTick = setInterval(drawRest, 250); drawRest(); }
function stopRest() { rest = null; clearInterval(restTick); const r = $('rest'); if (r) r.remove(); }
function beep() { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.value = .2; o.start(); o.stop(c.currentTime + .35); } catch (e) { } try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { } }
function drawRest() {
  const el = $('elapsed'); if (el && S.active) el.textContent = fmtDur((Date.now() - S.active.start) / 1000);
  if (!rest || !S.active || tab !== 'workout') { const r = $('rest'); if (r) r.remove(); return; }
  const left = (rest.end - Date.now()) / 1000;
  if (left <= 0) { beep(); stopRest(); toast('Rest khatam, agla set!'); return; }
  let box = $('rest');
  if (!box) { box = document.createElement('div'); box.id = 'rest'; box.className = 'rest'; box.setAttribute('role', 'timer');
    box.innerHTML = `<span class="t" id="restT"></span><span class="sp small mute">Rest</span><button class="btn alt sm" data-r="-15" type="button">−15</button><button class="btn alt sm" data-r="15" type="button">+15</button><button class="btn cy sm" data-r="skip" type="button">Skip</button><i class="bar" id="restB"></i>`;
    box.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'skip') return stopRest(); rest.end += +b.dataset.r * 1000; rest.total = Math.max(rest.total, (rest.end - Date.now()) / 1000); drawRest(); };
    document.body.appendChild(box); }
  $('restT').textContent = fmtDur(left); $('restB').style.width = Math.max(0, Math.min(100, left / rest.total * 100)) + '%';
}
setInterval(() => { if (S.active && tab === 'workout') { const el = $('elapsed'); if (el) el.textContent = fmtDur((Date.now() - S.active.start) / 1000); } }, 1000);

function finish() {
  const A = S.active, done = setsOf(A);
  if (!done) { ask('Koi set ✓ nahi hua. Phir bhi khatam karna hai? (Save nahi hoga)', () => { S.active = null; stopRest(); save(); go('workout'); }, true); return; }
  A.end = Date.now(); A.items = A.items.map(it => ({ ...it, sets: it.sets.filter(s => s.done) })).filter(it => it.sets.length);
  const prs = [];
  for (const it of A.items) { const b = bests(it.ex, A.start), name = exById(it.ex).name; if (!lastSets(it.ex, A.start)) continue;
    const mw = Math.max(...it.sets.map(s => s.w || 0)), me = Math.max(...it.sets.map(s => e1rm(s.w || 0, s.r || 0)));
    if (mw > b.w && mw > 0) prs.push(`${name}: sabse bhaari ${kg(mw)} kg`); else if (me > b.e + .01 && me > 0) prs.push(`${name}: best set (est. 1RM ${kg(me)} kg)`); }
  A.prs = prs; S.workouts.push(A); S.active = null; stopRest(); save();
  modal(`<p class="h">Workout ho gaya! 💪</p><div class="stat"><div><b>${fmtDur((A.end - A.start) / 1000)}</b><span>Time</span></div><div><b>${kg(volOf(A))}</b><span>Volume (kg)</span></div><div><b>${setsOf(A)}</b><span>Sets</span></div></div>
    ${prs.length ? `<p class="h" style="margin-top:14px">Naye record 🏆</p>${prs.map(p => `<p style="margin:4px 0">${esc(p)}</p>`).join('')}` : ''}
    <button class="btn wide" data-a="ok" type="button" style="margin-top:14px">Badhiya</button>`, (e, close) => { if (e.target.closest('[data-a=ok]')) close(); });
  go('history');
}

/* ---------- history ---------- */
function vHistory() {
  const ws = [...S.workouts].reverse();
  view.innerHTML = ws.length ? `<p class="h">History · ${ws.length} workouts</p>` + ws.map(w => `<button class="list-item" data-id="${w.id}" type="button">
      <span class="sp"><b>${esc(w.name)}</b><br><span class="small mute">${fmtDate(w.start)} · ${fmtDur((w.end - w.start) / 1000)} · ${kg(volOf(w))} kg · ${setsOf(w)} sets</span>
      ${(w.prs || []).length ? `<br><span class="chip pr">🏆 ${w.prs.length} record</span>` : ''}</span><span class="mute">›</span></button>`).join('')
    : `<div class="empty"><svg viewBox="0 0 120 80"><rect x="10" y="10" width="100" height="60" rx="10" fill="#15171c" stroke="#262931"/><path d="M28 40h64M44 30v20M76 30v20M36 34v12M84 34v12" stroke="#8ef14a" stroke-width="5" stroke-linecap="round"/></svg><p>Abhi koi workout nahi. Pehla workout Workout tab se shuru karo.</p></div>`;
  view.onclick = e => { const b = e.target.closest('[data-id]'); if (b) go('history', b.dataset.id); };
}
function vDetail() {
  const w = S.workouts.find(x => x.id === sub); if (!w) return go('history');
  view.innerHTML = `<button class="btn alt sm" data-a="back" type="button">‹ History</button>
    <h2 style="margin:12px 0 4px">${esc(w.name)}</h2><p class="mute small" style="margin:0 0 12px">${new Date(w.start).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}</p>
    <div class="stat"><div><b>${fmtDur((w.end - w.start) / 1000)}</b><span>Time</span></div><div><b>${kg(volOf(w))}</b><span>Volume (kg)</span></div><div><b>${setsOf(w)}</b><span>Sets</span></div></div>
    ${(w.prs || []).length ? `<div class="card" style="margin-top:12px"><b>🏆 Records</b>${w.prs.map(p => `<p style="margin:4px 0" class="small">${esc(p)}</p>`).join('')}</div>` : ''}
    ${w.items.map(it => `<div class="card" style="margin-top:12px"><b>${esc(exById(it.ex).name)}</b>${it.sets.map((s, j) => `<div class="row small" style="margin-top:6px"><span class="mute" style="width:46px">Set ${j + 1}</span><b>${kg(s.w || 0)} kg × ${s.r}</b></div>`).join('')}</div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn alt sp" data-a="again" type="button">Ye workout dobara karo</button><button class="btn red sp" data-a="del" type="button">Delete</button></div>`;
  view.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'back') go('history');
    if (b.dataset.a === 'del') ask('Ye workout delete karna hai?', () => { S.workouts = S.workouts.filter(x => x !== w); save(); go('history'); }, true);
    if (b.dataset.a === 'again') { if (S.active) return toast('Pehle chal raha workout khatam karo'); startWorkout({ name: w.name, items: w.items.map(it => ({ ex: it.ex, sets: it.sets.length })) }); go('workout'); } };
}

/* ---------- charts ---------- */
function lineChart(svgHost, pts, unit, color = '#8ef14a') {
  const draw = () => { const W = svgHost.clientWidth, H = svgHost.clientHeight, svg = svgHost.querySelector('svg'); if (!W || !pts.length) { svg.innerHTML = ''; return; }
    const pad = { l: 40, r: 12, t: 12, b: 24 }, xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    let y0 = Math.min(...ys), y1 = Math.max(...ys); if (y0 === y1) { y0 -= 1; y1 += 1; } const span = y1 - y0; y0 -= span * .1; y1 += span * .1;
    const x0 = Math.min(...xs), x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs);
    const X = x => pad.l + (x - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = y => pad.t + (1 - (y - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    let g = '';
    for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3, yy = Y(v); g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}" stroke="#262931"/><text x="${pad.l - 6}" y="${yy + 4}" fill="#9aa0ab" font-size="11" text-anchor="end">${Math.round(v)}</text>`; }
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    g += `<path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>` + pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="${color}"/>`).join('');
    g += `<text x="${pad.l}" y="${H - 6}" fill="#9aa0ab" font-size="11">${esc(fmtDate(x0))}</text><text x="${W - pad.r}" y="${H - 6}" fill="#9aa0ab" font-size="11" text-anchor="end">${esc(fmtDate(x1))}</text>`;
    svg.innerHTML = g; };
  const ro = new ResizeObserver(draw); ro.observe(svgHost); draw();
}
function barChart(svgHost, bars, color = '#38d6ff') {
  const draw = () => { const W = svgHost.clientWidth, H = svgHost.clientHeight, svg = svgHost.querySelector('svg'); if (!W) return;
    const mx = Math.max(1, ...bars.map(b => b.v)), bw = (W - 10) / bars.length;
    svg.innerHTML = bars.map((b, i) => { const h = (H - 40) * b.v / mx, x = 5 + i * bw;
      return `<rect x="${x + bw * .15}" y="${H - 22 - h}" width="${bw * .7}" height="${Math.max(h, b.v ? 2 : 0)}" rx="4" fill="${i === bars.length - 1 ? color : color + '88'}"/>
        <text x="${x + bw / 2}" y="${H - 6}" fill="#9aa0ab" font-size="11" text-anchor="middle">${esc(b.l)}</text>
        ${b.v ? `<text x="${x + bw / 2}" y="${H - 28 - h}" fill="#f3f4f6" font-size="11" text-anchor="middle">${esc(b.t ?? Math.round(b.v))}</text>` : ''}`; }).join(''); };
  const ro = new ResizeObserver(draw); ro.observe(svgHost); draw();
}
function weeks(n, items, getTs, getV) {
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const out = []; for (let k = n - 1; k >= 0; k--) { const a = new Date(mon); a.setDate(a.getDate() - 7 * k); const b = new Date(a); b.setDate(b.getDate() + 7);
    out.push({ l: `${a.getDate()}/${a.getMonth() + 1}`, v: items.filter(x => getTs(x) >= a.getTime() && getTs(x) < b.getTime()).reduce((s, x) => s + getV(x), 0) }); }
  return out;
}

/* ---------- progress ---------- */
let progEx = null;
function vProgress() {
  const used = [...new Set(S.workouts.flatMap(w => w.items.map(it => it.ex)))].map(exById).sort((a, b) => a.name.localeCompare(b.name));
  if (!S.workouts.length) { view.innerHTML = `<div class="empty"><p>Progress yahan dikhega jab aap kuch workouts log kar loge.</p></div>`; return; }
  if (!progEx || !used.find(e => e.id === progEx)) progEx = used[0].id;
  const sess = S.workouts.filter(w => w.items.some(it => it.ex === progEx)).map(w => { const it = w.items.find(x => x.ex === progEx);
    return { t: w.start, mw: Math.max(...it.sets.map(s => s.w || 0)), e: Math.max(...it.sets.map(s => e1rm(s.w || 0, s.r || 0))), best: it.sets.reduce((a, s) => e1rm(s.w || 0, s.r || 0) > e1rm(a.w || 0, a.r || 0) ? s : a) }; });
  const b = bests(progEx), bestSet = sess.reduce((a, s) => s.e > a.e ? s : a, sess[0]);
  view.innerHTML = `<p class="h">Weekly volume (kg)</p><div class="card"><div class="fig" id="volFig"><svg></svg></div></div>
    <p class="h">Exercise progress</p>
    <select class="in" id="progSel">${used.map(e => `<option value="${e.id}" ${e.id === progEx ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
    <div class="stat" style="margin-top:10px"><div><b>${kg(b.w)}</b><span>Sabse bhaari (kg)</span></div><div><b>${kg(b.e)}</b><span>Est. 1RM (kg)</span></div><div><b>${sess.length}</b><span>Sessions</span></div></div>
    <div class="card" style="margin-top:10px"><p class="small mute" style="margin:0 0 6px">Est. 1RM har session me (kg)</p><div class="fig" id="e1Fig"><svg></svg></div>
    <p class="small mute" style="margin:8px 0 0">Best set: ${kg(bestSet.best.w || 0)} kg × ${bestSet.best.r} · ${fmtDate(bestSet.t)}. Est. 1RM ek andaza hai ki aap ek rep me kitna utha sakte ho.</p></div>`;
  barChart($('volFig'), weeks(8, S.workouts, w => w.start, volOf).map(x => ({ ...x, t: x.v >= 1000 ? (x.v / 1000).toFixed(1) + 't' : Math.round(x.v) })));
  lineChart($('e1Fig'), sess.map(s => ({ x: s.t, y: s.e })));
  $('progSel').onchange = e => { progEx = e.target.value; render(); };
}

/* ---------- running ---------- */
function parseTime(s) { const p = String(s).trim().split(':').map(Number); if (p.some(x => !isFinite(x))) return null;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 60; }
const paceOf = r => r.km > 0 ? r.sec / r.km : 0;
const fmtPace = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} /km` : '--';
function vRun() {
  const runs = [...S.runs].sort((a, b) => b.date.localeCompare(a.date)), tot = S.runs.reduce((a, r) => a + r.km, 0);
  const wk = weeks(8, S.runs, r => new Date(r.date + 'T12:00').getTime(), r => r.km);
  const longest = S.runs.reduce((a, r) => Math.max(a, r.km), 0), fastest = S.runs.filter(r => r.km >= 1).reduce((a, r) => !a || paceOf(r) < a ? paceOf(r) : a, 0);
  view.innerHTML = `<div class="card"><p class="h" style="margin-top:0">Run add karo</p>
      <div class="row"><div class="sp"><label class="l" for="rD">Date</label><input class="in" id="rD" type="date" value="${today()}"></div>
      <div class="sp"><label class="l" for="rK">Distance (km)</label><input class="in" id="rK" type="number" inputmode="decimal" step="0.01" min="0" placeholder="5"></div></div>
      <div class="row"><div class="sp"><label class="l" for="rT">Time (mm:ss ya h:mm:ss)</label><input class="in" id="rT" inputmode="numeric" placeholder="28:30"></div>
      <div class="sp"><label class="l" for="rN">Note</label><input class="in" id="rN" placeholder="Easy run, tempo…" maxlength="60"></div></div>
      <p class="small mute" id="rP" style="margin:8px 0 0">Pace: --</p>
      <button class="btn wide" data-a="addRun" type="button" style="margin-top:10px">+ Save run</button></div>
    <div class="stat"><div><b>${kg(tot)}</b><span>Total km</span></div><div><b>${kg(longest)}</b><span>Sabse lambi (km)</span></div><div><b>${fmtPace(fastest).replace(' /km', '')}</b><span>Best pace /km</span></div></div>
    <p class="h" style="margin-top:16px">Har hafte km</p><div class="card"><div class="fig" id="kmFig"><svg></svg></div></div>
    <p class="h">Saare runs</p>
    ${runs.map(r => `<div class="list-item"><span class="sp"><b>${kg(r.km)} km</b> · ${fmtDur(r.sec)} · ${fmtPace(paceOf(r))}<br><span class="small mute">${fmtDate(new Date(r.date + 'T12:00'))}${r.note ? ' · ' + esc(r.note) : ''}</span></span>
      <button class="btn red sm" data-a="delRun" data-id="${r.id}" type="button" aria-label="Run delete">✕</button></div>`).join('') || '<p class="mute">Abhi koi run nahi.</p>'}`;
  const upd = () => { const km = num($('rK').value), s = parseTime($('rT').value); $('rP').textContent = 'Pace: ' + (km && s ? fmtPace(s / km) : '--'); };
  $('rK').oninput = upd; $('rT').oninput = upd;
  barChart($('kmFig'), wk.map(x => ({ ...x, t: x.v ? kg(x.v) : '' })), '#8ef14a');
  view.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'addRun') { const km = num($('rK').value), s = parseTime($('rT').value);
      if (!km || km <= 0) return toast('Distance likho'); if (!s) return toast('Time likho, jaise 28:30');
      S.runs.push({ id: uid(), date: $('rD').value || today(), km, sec: s, note: $('rN').value.trim() }); save(); toast('Run save ho gaya'); render(); }
    if (b.dataset.a === 'delRun') ask('Ye run delete karna hai?', () => { S.runs = S.runs.filter(r => r.id !== b.dataset.id); save(); render(); }, true); };
}

/* ---------- more ---------- */
function vMore() {
  view.innerHTML = `<div class="card"><p class="h" style="margin-top:0">Rest timer</p>
      <div class="row">${[60, 90, 120, 150, 180].map(s => `<button class="btn ${S.settings.rest === s ? '' : 'alt'} sm" data-rest="${s}" type="button">${fmtDur(s)}</button>`).join('')}</div>
      <p class="small mute" style="margin:8px 0 0">Har set ✓ karne par itna rest timer chalega.</p></div>
    <div class="card"><p class="h" style="margin-top:0">Backup</p><p class="small mute" style="margin:0 0 10px">Saara data sirf is phone ke browser me hai. Kabhi-kabhi backup file bana lo.</p>
      <div class="row"><button class="btn alt sp" data-a="exp" type="button">⬇ Backup download</button><label class="btn alt sp" style="text-align:center">⬆ Backup restore<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>
    <div class="card"><p class="h" style="margin-top:0">Phone par app ki tarah</p><p class="small mute" style="margin:0">Chrome me ⋮ menu dabao → "Add to Home screen" / "Install app". Phir ye bina internet ke bhi chalegi.</p></div>
    <a class="card row" href="${FORM_CHECK}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="sp"><b>🎥 Form Check kholo</b></span><span class="mute">↗</span></a>
    <div class="card"><p class="small mute" style="margin:0 0 10px">${S.workouts.length} workouts · ${S.runs.length} runs · ${S.routines.length} routines · ${S.custom.length} apni exercises</p>
      <button class="btn red wide" data-a="reset" type="button">Saara data mitao</button></div>`;
  view.onclick = e => { const b = e.target.closest('[data-rest],[data-a]'); if (!b) return;
    if (b.dataset.rest) { S.settings.rest = +b.dataset.rest; save(); render(); }
    if (b.dataset.a === 'exp') { const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `arc-log-backup-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
    if (b.dataset.a === 'reset') ask('Saare workouts, runs aur routines hamesha ke liye mit jayenge. Pakka?', () => { S = fresh(); save(); render(); toast('Data mita diya'); }, true); };
  $('imp').onchange = async e => { const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d || !Array.isArray(d.workouts) || !Array.isArray(d.routines)) throw 0;
      ask(`Backup me ${d.workouts.length} workouts aur ${(d.runs || []).length} runs hain. Abhi ka data iski jagah le lega. Restore karein?`, () => {
        S = { ...fresh(), ...d, settings: { ...fresh().settings, ...(d.settings || {}) }, runs: d.runs || [], custom: d.custom || [] }; save(); render(); toast('Backup restore ho gaya'); }); }
    catch (x) { toast('Ye sahi backup file nahi hai'); } };
}

/* ---------- start ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
render();
}
