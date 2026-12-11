import { defineConfig, loadEnv } from 'vite';

// Plugin kecil: judul halaman & manifest PWA ikut config tenant,
// jadi tenant baru cukup ganti environment variable, tanpa sentuh kode.
function tenantPwa(env) {
  const name = env.VITE_APP_NAME || 'Detektif';
  const manifest = {
    name,
    short_name: name.slice(0, 12),
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fdf7fa',
    theme_color: '#f6e7ef',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
  };
  return {
    name: 'tenant-pwa',
    transformIndexHtml: (html) => html.replace('<title>Detektif</title>', `<title>${name}</title>`),
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(JSON.stringify(manifest));
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifest, null, 2) });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [tenantPwa(env)],
    server: { host: true },
    build: { target: 'es2019' },
  };
});
