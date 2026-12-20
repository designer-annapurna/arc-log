// Mock of firebase-auth.js. Users live in localStorage 'mockUsers' (email -> {p, uid}).
// One saved login per app name: 'mockCur' for the default app, 'mockCur:<name>' for others (v65).
// Email sign-ups get uids u0, u1, …; Google sign-in uses localStorage 'mockGoogle' as the email and uid 'g_gg' (or localStorage 'mockGoogleUid').
const users = () => JSON.parse(localStorage.getItem('mockUsers') || '{}');
const saveUsers = u => localStorage.setItem('mockUsers', JSON.stringify(u));
const OBJ = {};   // same user object for the same uid, like the real SDK
const mk = d => { if (!d) return null; const o = OBJ[d.uid] || (OBJ[d.uid] = {}); Object.assign(o, d, { getIdToken: async () => 'mock-token', reload: async () => { } }); return o; };
const err = c => Object.assign(new Error(c), { code: c });
const AUTHS = {};
export function getAuth(app) {
  const name = (app && app.name) || '[DEFAULT]';
  if (AUTHS[name]) return AUTHS[name];
  const key = name === '[DEFAULT]' ? 'mockCur' : 'mockCur:' + name;
  const a = { name, key, L: new Set(), languageCode: 'en',
    _cur: mk(JSON.parse(localStorage.getItem(key) || 'null')),
    get currentUser() { return this._cur; } };
  return (AUTHS[name] = a);
}
const setCur = (a, d) => { a._cur = mk(d); if (d) localStorage.setItem(a.key, JSON.stringify(d)); else localStorage.removeItem(a.key); setTimeout(() => a.L.forEach(f => f(a._cur)), 30); return a._cur; };
export const onAuthStateChanged = (a, f) => { a.L.add(f); setTimeout(() => f(a._cur), 50); return () => a.L.delete(f); };
const pwUser = (e, uid) => ({ uid, email: e, emailVerified: false, displayName: null, providerData: [{ providerId: 'password' }] });
export async function signInWithEmailAndPassword(a, e, p) { const U = users(); if (!U[e] || U[e].p !== p) throw err('auth/invalid-credential'); return { user: setCur(a, pwUser(e, U[e].uid)) }; }
export async function createUserWithEmailAndPassword(a, e, p) {
  const U = users(); if (U[e]) throw err('auth/email-already-in-use'); if (!p || p.length < 6) throw err('auth/weak-password');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw err('auth/invalid-email');
  const n = Object.values(U).filter(x => /^u\d+$/.test(x.uid)).length; U[e] = { p, uid: 'u' + n }; saveUsers(U);
  return { user: setCur(a, pwUser(e, U[e].uid)) };
}
export async function sendPasswordResetEmail() { }
export async function signOut(a) { setCur(a, null); }
export async function deleteUser(u) { const U = users(); delete U[u.email]; saveUsers(U); for (const a of Object.values(AUTHS)) if (a._cur && a._cur.uid === u.uid) setCur(a, null); }
export async function reauthenticateWithCredential(u, c) { const U = users(); if (!U[u.email] || U[u.email].p !== c.p) throw err('auth/invalid-credential'); }
export const reauthenticateWithPopup = async () => { };
export const EmailAuthProvider = { credential: (e, p) => ({ e, p }) };
export const setPersistence = async () => { }, browserLocalPersistence = 1, indexedDBLocalPersistence = 2;
export class GoogleAuthProvider { setCustomParameters() { } addScope() { } }
export async function signInWithPopup(a) {
  const e = localStorage.getItem('mockGoogle') || 'gg@gmail.com';
  return { user: setCur(a, { uid: localStorage.getItem('mockGoogleUid') || 'g_gg', email: e, emailVerified: true, displayName: e.split('@')[0], providerData: [{ providerId: 'google.com' }] }) };
}
export const signInWithRedirect = async a => signInWithPopup(a), getRedirectResult = async () => null;
