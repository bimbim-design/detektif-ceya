// Backend = akun orang tua + daftar profil anak + PIN + penyimpanan progres per profil.
// Dua implementasi dengan antarmuka yang sama:
//   local    -> semua di HP ini (tanpa login)
//   firebase -> login Google orang tua, data di Firestore, bisa dibuka dari perangkat mana saja
//
// Antarmuka:
//   kind, needsAuth
//   init()                 -> Promise<user|null>     user = { uid, email, name }
//   signIn()               -> Promise<user>
//   signOut()              -> Promise<void>
//   listProfiles()         -> Promise<{id,name}[]>
//   createProfile(name)    -> Promise<string>        id profil baru
//   renameProfile(id,name) -> Promise<void>
//   getPinHash()/setPinHash(hash)
//   profileStore(id)       -> { load(key), save(key,value), exportAll(), importAll(dump) }

import { tenant } from '../config/tenant.js';
import { createLocalBackend } from './local.js';

export async function createBackend() {
  if (tenant.storage === 'firebase') {
    // Dimuat terpisah supaya tenant "local" tidak ikut mengunduh SDK Firebase.
    const { createFirebaseBackend } = await import('./firebase.js');
    return createFirebaseBackend();
  }
  return createLocalBackend();
}

// Hash PIN supaya PIN tidak disimpan sebagai teks biasa.
export async function hashPin(uid, pin) {
  const data = new TextEncoder().encode(`detektif:${uid}:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
