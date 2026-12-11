// Backend Firebase: login Google orang tua + Firestore.
// Struktur data (satu project Firebase bisa dipakai banyak tenant):
//   tenants/{tenantId}/users/{uid}                    { email, pinHash, updatedAt }
//   tenants/{tenantId}/users/{uid}/profiles/{profilId} { name, createdAt, state, updatedAt }
// Aturan keamanan ada di firestore.rules: hanya pemilik akun yang bisa baca/tulis.

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  connectAuthEmulator,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { tenant } from '../config/tenant.js';

const env = import.meta.env;

export function createFirebaseBackend() {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };
  const missing = Object.entries(config).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    throw new Error(`Konfigurasi Firebase belum lengkap: ${missing.join(', ')}. Isi VITE_FIREBASE_* di .env.production.`);
  }

  const app = initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'id';
  // Cache lokal: game tetap jalan saat sinyal hilang, lalu sinkron otomatis.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

  if (env.VITE_FIREBASE_EMULATOR === '1') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  let user = null;
  const toUser = (u) => u && { uid: u.uid, email: u.email, name: u.displayName || u.email };
  const base = () => {
    if (!user) throw new Error('Belum masuk');
    return ['tenants', tenant.id, 'users', user.uid];
  };
  const userRef = () => doc(db, ...base());
  const profileRef = (id) => doc(db, ...base(), 'profiles', id);
  // Firestore menolak nilai undefined; JSON membuang nilai seperti itu.
  const clean = (v) => JSON.parse(JSON.stringify(v ?? null));

  return {
    kind: 'firebase',
    needsAuth: true,

    async init() {
      try {
        await getRedirectResult(auth);
      } catch {
        /* hasil redirect lama, abaikan */
      }
      const u = await new Promise((resolve) => {
        const stop = onAuthStateChanged(auth, (x) => {
          stop();
          resolve(x);
        });
      });
      user = toUser(u);
      return user;
    },

    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        const res = await signInWithPopup(auth, provider);
        user = toUser(res.user);
      } catch (e) {
        if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider);
          return new Promise(() => {}); // halaman akan berpindah
        }
        throw e;
      }
      await setDoc(userRef(), { email: user.email, updatedAt: serverTimestamp() }, { merge: true });
      return user;
    },

    async signOut() {
      await signOut(auth);
      user = null;
    },

    async listProfiles() {
      const snap = await getDocs(collection(db, ...base(), 'profiles'));
      return snap.docs
        .map((d) => ({ id: d.id, name: d.data().name, createdAt: d.data().createdAt }))
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    },

    async createProfile(name) {
      const id = `p${Date.now().toString(36)}`;
      await setDoc(profileRef(id), { name, createdAt: new Date().toISOString(), updatedAt: serverTimestamp() });
      return id;
    },

    async renameProfile(id, name) {
      await setDoc(profileRef(id), { name, updatedAt: serverTimestamp() }, { merge: true });
    },

    async getPinHash() {
      const snap = await getDoc(userRef());
      return snap.exists() ? snap.data().pinHash || null : null;
    },

    async setPinHash(hash) {
      await setDoc(userRef(), { pinHash: hash, updatedAt: serverTimestamp() }, { merge: true });
    },

    profileStore(id) {
      const ref = profileRef(id);
      return {
        kind: 'firebase',
        async load(key) {
          const snap = await getDoc(ref);
          return snap.exists() ? (snap.data().kv || {})[key] ?? null : null;
        },
        async save(key, value) {
          // mergeFields: field kv.<key> diganti utuh (bukan digabung), field lain aman.
          await setDoc(ref, { kv: { [key]: clean(value) }, updatedAt: serverTimestamp() }, { mergeFields: [`kv.${key}`, 'updatedAt'] });
        },
        async remove(key) {
          await setDoc(ref, { kv: { [key]: null } }, { mergeFields: [`kv.${key}`] });
        },
        async exportAll() {
          const snap = await getDoc(ref);
          return { namespace: `firebase:${tenant.id}:${id}`, exportedAt: new Date().toISOString(), data: snap.exists() ? snap.data().kv || {} : {} };
        },
        async importAll(dump) {
          if (!dump || typeof dump.data !== 'object') throw new Error('File backup tidak valid');
          const data = clean(dump.data);
          const keys = Object.keys(data).filter((k) => k !== 'content-cache');
          await setDoc(ref, { kv: data, updatedAt: serverTimestamp() }, { mergeFields: [...keys.map((k) => `kv.${k}`), 'updatedAt'] });
        },
      };
    },
  };
}
