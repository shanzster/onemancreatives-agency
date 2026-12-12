// Firebase: Google sign-in and the desk's data in Firestore, under the signed-in user. Signed out, the desk still
// works from this browser's storage; signed in, every change is written to the cloud (debounced) and the local copy
// becomes the offline cache. Layout: desks/{uid}/lists/{key} holds one list each ({ items: [...] }); emails live one
// per document in desks/{uid}/emails/{id} because their screenshots and HTML are big; lists/meta holds the profile
// and audiences.
import { useEffect, useState, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, signOut as fbSignOut, onAuthStateChanged } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, collection, doc, getDocs, writeBatch } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBXsWrrNAdP2AaoVB59G10X7G5QIcLcmYg',
  authDomain: 'onemancreatives.firebaseapp.com',
  projectId: 'onemancreatives',
  storageBucket: 'onemancreatives.firebasestorage.app',
  messagingSenderId: '412774488110',
  appId: '1:412774488110:web:ed2d5a53c23c1a47aa27bf',
  measurementId: 'G-6860XX4SD0',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, { localCache: persistentLocalCache() });

export const LIST_KEYS = ['clients', 'posts', 'tasks', 'approvals', 'notes', 'invoices', 'commissions', 'expenses', 'projects', 'campaigns', 'reading', 'looms'];
const META_KEYS = ['profile', 'audiences', 'version'];
const clean = (v) => JSON.parse(JSON.stringify(v ?? null));   // Firestore refuses undefined

/** Everything of one user's desk, or null when the cloud has nothing for them yet. */
export async function loadDesk(uid) {
  const [lists, emails] = await Promise.all([getDocs(collection(db, 'desks', uid, 'lists')), getDocs(collection(db, 'desks', uid, 'emails'))]);
  if (lists.empty && emails.empty) return null;
  const out = {};
  lists.forEach((d) => { const v = d.data(); if (d.id === 'meta') Object.assign(out, v); else out[d.id] = v.items || []; });
  out.emails = emails.docs.map((d) => d.data()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return out;
}

/** Write what changed between two states (reference equality per list; per email by id). */
export async function pushDesk(uid, prev, next) {
  const batch = writeBatch(db); let ops = 0;
  for (const key of LIST_KEYS) {
    if (prev?.[key] !== next[key]) { batch.set(doc(db, 'desks', uid, 'lists', key), { items: clean(next[key] || []) }); ops++; }
  }
  if (META_KEYS.some((k) => prev?.[k] !== next[k])) { batch.set(doc(db, 'desks', uid, 'lists', 'meta'), clean({ profile: next.profile, audiences: next.audiences || {}, version: next.version || 1 })); ops++; }
  if (prev?.emails !== next.emails) {
    const was = new Map((prev?.emails || []).map((e) => [e.id, e]));
    for (const e of next.emails || []) { if (was.get(e.id) !== e) { batch.set(doc(db, 'desks', uid, 'emails', e.id), clean(e)); ops++; } was.delete(e.id); }
    for (const id of was.keys()) { batch.delete(doc(db, 'desks', uid, 'emails', id)); ops++; }
  }
  if (ops) await batch.commit();
  return ops;
}

const KEY_DOMAIN = 'onemancreatives.desk';
const KEY_ERRORS = {
  'auth/invalid-credential': 'that key does not fit this lock', 'auth/wrong-password': 'that key does not fit this lock', 'auth/user-not-found': 'nobody by that name lives here',
  'auth/invalid-email': 'that name will not go on a key', 'auth/too-many-requests': 'too many tries: give the lock a minute', 'auth/network-request-failed': 'no connection to the lock',
  'auth/operation-not-allowed': 'email sign-in is not switched on in Firebase yet', 'auth/configuration-not-found': 'email sign-in is not switched on in Firebase yet',
};
/** Who is signed in, and the ways in. */
export function useAuth() {
  const [user, setUser] = useState(undefined);   // undefined = not known yet
  const [error, setError] = useState(null);
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u || null), (e) => { setError(e.message); setUser(null); }), []);
  const signIn = useCallback(async () => { setError(null); try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { setError(e.code === 'auth/popup-closed-by-user' ? null : e.message); } }, []);
  const signOut = useCallback(() => fbSignOut(auth), []);
  // the paper key: a name and a secret word. A bare name (no @) is an account at name@KEY_DOMAIN, so the key can carry a
  // username; an email works as typed. Errors come back in the door's words, not as a global error.
  const signInWithEmail = useCallback(async (who, word) => {
    const name = String(who || '').trim();
    const email = name.includes('@') ? name : `${name.toLowerCase().replace(/\s+/g, '.')}@${KEY_DOMAIN}`;
    try { await signInWithEmailAndPassword(auth, email, word); return { ok: true }; }
    catch (e) { return { ok: false, error: KEY_ERRORS[e.code] || e.message }; }
  }, []);
  return { user: user === undefined ? null : user, ready: user !== undefined, error, signIn, signInWithEmail, signOut };
}
