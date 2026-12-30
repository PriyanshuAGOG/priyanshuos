import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** `npm run dev` serves /api/voice-token the way the host does, reading .env.local. */
const api = (): Plugin => ({
  name: 'local-api',
  configureServer(server) {
    Object.entries(loadEnv(server.config.mode, process.cwd(), 'ELEVENLABS_')).forEach(([k, v]) => (process.env[k] ??= v));
    server.middlewares.use('/api/voice-token', (req, res) => {
      server
        .ssrLoadModule('/api/voice-token.js')
        .then((m) => m.default(req, res))
        .catch((e) => ((res.statusCode = 500), res.end(String(e))));
    });
  },
});

export default defineConfig({
  plugins: [react(), api()],
  build: {
    target: 'es2022',
    // The 3D engine chunk is ~1.1 MB minified (~350 kB gzipped) and is expected.
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      output: {
        // Keep the 3D engine in its own long-cached chunk.
        // three.js + react-three-fiber + drei: one long-cached chunk, loaded lazily with the scene.
        manualChunks: (id) => {
          if (id.includes('node_modules/three/') || id.includes('@react-three') || id.includes('three-stdlib')) return 'engine';
          return undefined;
        },
      },
    },
  },
});
