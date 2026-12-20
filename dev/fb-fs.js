// Mock of firebase-firestore.js. Data: window.__DB (path -> object), saved to localStorage 'mockDB' after every write.
// - A new access/{uid} 'pending' record is approved as Unlimited at once unless localStorage.mockNoAuto is set (old tests).
// - __fire(path) pushes the current doc to its onSnapshot listeners (writes do that too). __writes counts writes.
// - __reads / __readsBy count reads like billing (a query = its docs, at least 1).
// - serverTimestamp() = Date.now(); Timestamp has seconds/toMillis like the real one. No security rules here.
const DB = JSON.parse(localStorage.getItem('mockDB') || '{}'); window.__DB = DB;
const save = () => { try { localStorage.setItem('mockDB', JSON.stringify(DB)); } catch (e) { } };
const cp = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const LIS = {};   // path -> Set of listeners
const notify = p => (LIS[p] || []).forEach(f => setTimeout(() => f(), 0));
window.__fire = p => notify(p);
const wrote = n => { window.__writes = (window.__writes || 0) + (n || 1); };
const read = (p, n) => { window.__reads = (window.__reads || 0) + n; const k = p.split('/').slice(-1)[0]; (window.__readsBy = window.__readsBy || {})[k] = (window.__readsBy[k] || 0) + n; };   // like billing: a query costs its docs, at least 1
const err = c => Object.assign(new Error(c), { code: c });
export class Timestamp {
  constructor(s, n = 0) { this.seconds = s; this.nanoseconds = n; }
  toMillis() { return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6); }
  toDate() { return new Date(this.toMillis()); }
  static now() { return Timestamp.fromMillis(Date.now()); }
  static fromMillis(ms) { return new Timestamp(Math.floor(ms / 1000), (ms % 1000) * 1e6); }
  static fromDate(d) { return Timestamp.fromMillis(d.getTime()); }
  toJSON() { return { seconds: this.seconds, nanoseconds: this.nanoseconds }; }
}
export const initializeFirestore = () => ({ db: 1 }), getFirestore = () => ({ db: 1 }), persistentLocalCache = () => ({}), persistentMultipleTabManager = () => ({});
const rid = () => Math.random().toString(36).slice(2, 12);
const refOf = path => ({ path, type: 'doc', get id() { return path.split('/').pop(); }, get parent() { return { path: path.split('/').slice(0, -1).join('/') }; } });
export function doc(base, ...p) {
  if (base && base.type === 'col' && !p.length) return refOf(base.path + '/' + rid());
  const parts = (base && base.path ? [base.path, ...p] : p).join('/');
  return refOf(parts);
}
export const collection = (base, ...p) => ({ type: 'col', path: (base && base.path ? [base.path, ...p] : p).join('/'), get id() { return this.path.split('/').pop(); } });
const snapOf = path => { const d = DB[path]; return { id: path.split('/').pop(), ref: refOf(path), exists: () => d !== undefined, data: () => cp(d), get: k => cp(d && d[k]), metadata: { fromCache: false, hasPendingWrites: false } }; };
export async function getDoc(r) { read(r.path, 1); return snapOf(r.path); }
export async function getDocFromServer(r) { await new Promise(x => setTimeout(x, 200)); read(r.path, 1); return snapOf(r.path); }
export const getDocFromCache = getDoc;
export const documentId = () => '__name__';
export const where = (f, op, v) => ({ k: 'where', f, op, v }), orderBy = (f, dir = 'asc') => ({ k: 'orderBy', f, dir }), limit = n => ({ k: 'limit', n });
export const query = (c, ...cs) => ({ ...c, cs: [...(c.cs || []), ...cs.filter(Boolean)] });
const valOf = (path, f) => { if (f === '__name__') return path.split('/').pop(); let v = DB[path]; for (const k of String(f).split('.')) v = v == null ? undefined : v[k]; return v && typeof v === 'object' && v.seconds != null ? v.seconds * 1000 : v; };
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const test = (x, op, v) => op === '==' ? x === v : op === '!=' ? x !== v : op === '<' ? x < v : op === '<=' ? x <= v : op === '>' ? x > v : op === '>=' ? x >= v
  : op === 'in' ? v.includes(x) : op === 'array-contains' ? Array.isArray(x) && x.includes(v) : true;
export async function getDocs(c) {
  const pre = c.path + '/';
  let keys = Object.keys(DB).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/'));
  for (const q of c.cs || []) if (q.k === 'where') keys = keys.filter(k => test(valOf(k, q.f), q.op, q.v && q.v.seconds != null ? q.v.seconds * 1000 : q.v));
  for (const q of (c.cs || []).filter(q => q.k === 'orderBy').reverse()) keys.sort((a, b) => cmp(valOf(a, q.f), valOf(b, q.f)) * (q.dir === 'desc' ? -1 : 1));
  const lim = (c.cs || []).find(q => q.k === 'limit'); if (lim) keys = keys.slice(0, lim.n);
  const docs = keys.map(snapOf); read(c.path, Math.max(1, docs.length));
  return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) };
}
export const getDocsFromServer = getDocs, getDocsFromCache = getDocs;
export const serverTimestamp = () => Date.now();
export const increment = n => ({ __inc: n });
export const deleteField = () => ({ __del: 1 });
export const arrayUnion = (...v) => ({ __au: v }), arrayRemove = (...v) => ({ __ar: v });
const isObj = o => o && typeof o === 'object' && !Array.isArray(o) && !(o instanceof Timestamp) && !o.__inc && !o.__del && !o.__au && !o.__ar;
const applyVal = (cur, v) => v instanceof Timestamp ? v.toJSON() : v && v.__inc ? (+cur || 0) + v.__inc : v && v.__au ? [...new Set([...(cur || []), ...v.__au])] : v && v.__ar ? (cur || []).filter(x => !v.__ar.includes(x)) : cp(v);
function deepMerge(t, s) { for (const k in s) { const v = s[k]; if (v && v.__del) delete t[k]; else if (isObj(v)) { t[k] = isObj(t[k]) ? t[k] : {}; deepMerge(t[k], v); } else t[k] = applyVal(t[k], v); } return t; }
const autoApprove = (path, d) => { if (/^access\/[^/]+$/.test(path) && d && d.status === 'pending' && !localStorage.getItem('mockNoAuto')) Object.assign(d, { status: 'active', unlimited: true }); };
function doSet(path, d, o) { const base = o && o.merge && isObj(DB[path]) ? DB[path] : {}; const n = deepMerge(o && o.merge ? base : {}, d); autoApprove(path, n); DB[path] = n; }
function doUpdate(path, d) {
  if (DB[path] === undefined) throw err('not-found');
  const t = DB[path];
  for (const k in d) { const ks = k.split('.'); let o = t; for (const x of ks.slice(0, -1)) o = isObj(o[x]) ? o[x] : (o[x] = {}); const last = ks[ks.length - 1]; if (d[k] && d[k].__del) delete o[last]; else o[last] = applyVal(o[last], d[k]); }
}
export async function setDoc(r, d, o) { doSet(r.path, d, o); save(); wrote(); notify(r.path); }
export async function updateDoc(r, d) { doUpdate(r.path, d); save(); wrote(); notify(r.path); }
export async function deleteDoc(r) { delete DB[r.path]; save(); wrote(); notify(r.path); }
export async function addDoc(c, d) { const r = doc(c); await setDoc(r, d); return r; }
export function writeBatch() {
  const ops = []; const b = { set: (r, d, o) => (ops.push(['set', r.path, d, o]), b), update: (r, d) => (ops.push(['upd', r.path, d]), b), delete: r => (ops.push(['del', r.path]), b),
    commit: async () => { for (const [t, p, d, o] of ops) { if (t === 'set') doSet(p, d, o); else if (t === 'upd') doUpdate(p, d); else delete DB[p]; } save(); wrote(ops.length); ops.forEach(x => notify(x[1])); } };
  return b;
}
export function runTransaction(db, fn) { const tx = { get: getDoc, set: (r, d, o) => doSet(r.path, d, o), update: (r, d) => doUpdate(r.path, d), delete: r => { delete DB[r.path]; } }; return Promise.resolve(fn(tx)).then(v => { save(); return v; }); }
export function onSnapshot(r, next, error) {
  const f = () => { try { if (r.type === 'col') getDocs(r).then(next); else next(snapOf(r.path)); } catch (e) { error && error(e); } };
  (LIS[r.path] || (LIS[r.path] = new Set())).add(f); setTimeout(f, 0);
  return () => LIS[r.path] && LIS[r.path].delete(f);
}
