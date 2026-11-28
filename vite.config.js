import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Mapas de origenes publicos (Lighthouse: valid-source-maps).
    sourcemap: true,
    // three va en su propio chunk (se importa de forma diferida) y pesa ~750 kB: el aviso no aplica.
    chunkSizeWarningLimit: 800
  }
});
