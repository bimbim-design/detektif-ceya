// Penyimpanan di HP (localStorage). Dipakai di MVP 1.
// Risiko: data hilang jika data browser dihapus -> sediakan backup di halaman orang tua.

export function createLocalStorage({ namespace }) {
  const k = (key) => `${namespace}:${key}`;

  const safe = (fn, fallback) => {
    try {
      return fn();
    } catch {
      return fallback;
    }
  };

  return {
    kind: 'local',
    async load(key) {
      return safe(() => JSON.parse(localStorage.getItem(k(key))), null);
    },
    async save(key, value) {
      safe(() => localStorage.setItem(k(key), JSON.stringify(value)));
    },
    async remove(key) {
      safe(() => localStorage.removeItem(k(key)));
    },
    async exportAll() {
      const out = {};
      safe(() => {
        for (let i = 0; i < localStorage.length; i++) {
          const full = localStorage.key(i);
          if (full.startsWith(`${namespace}:`)) {
            out[full.slice(namespace.length + 1)] = JSON.parse(localStorage.getItem(full));
          }
        }
      });
      return { namespace, exportedAt: new Date().toISOString(), data: out };
    },
    async importAll(dump) {
      if (!dump || typeof dump.data !== 'object') throw new Error('File backup tidak valid');
      for (const [key, value] of Object.entries(dump.data)) {
        safe(() => localStorage.setItem(k(key), JSON.stringify(value)));
      }
    },
  };
}
