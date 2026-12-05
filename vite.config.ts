import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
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
