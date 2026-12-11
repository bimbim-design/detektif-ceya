// Backend lokal: semua data di HP ini. Tidak perlu login.
import { tenant } from '../config/tenant.js';
import { createLocalStorage } from '../storage/local.js';

export function createLocalBackend() {
  const account = createLocalStorage({ namespace: `detektif:${tenant.id}:akun` });
  const user = { uid: 'local', email: null, name: 'Perangkat ini' };

  return {
    kind: 'local',
    needsAuth: false,
    async init() {
      return user;
    },
    async signIn() {
      return user;
    },
    async signOut() {},
    async listProfiles() {
      return (await account.load('profiles')) || [];
    },
    async createProfile(name) {
      const list = (await account.load('profiles')) || [];
      const id = `p${Date.now().toString(36)}`;
      list.push({ id, name, createdAt: new Date().toISOString() });
      await account.save('profiles', list);
      return id;
    },
    async renameProfile(id, name) {
      const list = (await account.load('profiles')) || [];
      const p = list.find((x) => x.id === id);
      if (p) p.name = name;
      await account.save('profiles', list);
    },
    async getPinHash() {
      return account.load('pinHash');
    },
    async setPinHash(hash) {
      await account.save('pinHash', hash);
    },
    profileStore(id) {
      return createLocalStorage({ namespace: `detektif:${tenant.id}:profil:${id}` });
    },
  };
}
