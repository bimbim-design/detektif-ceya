// Storage adapter: SATU antarmuka untuk simpan/muat.
// Bagian lain app tidak tahu datanya disimpan di mana.
//
// Antarmuka yang wajib dipenuhi setiap adapter:
//   load(key)          -> Promise<any | null>
//   save(key, value)   -> Promise<void>
//   remove(key)        -> Promise<void>
//   exportAll()        -> Promise<object>   (untuk backup)
//   importAll(object)  -> Promise<void>     (untuk restore)

import { tenant } from '../config/tenant.js';
import { createLocalStorage } from './local.js';
import { createFirebaseStorage } from './firebase.js';

const adapters = {
  local: createLocalStorage,
  firebase: createFirebaseStorage,
};

export function createStorage() {
  const make = adapters[tenant.storage];
  if (!make) throw new Error(`Storage "${tenant.storage}" tidak dikenal`);
  return make({ namespace: `detektif:${tenant.id}` });
}
