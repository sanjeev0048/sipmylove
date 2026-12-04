import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) return undefined;
          if (normalized.includes('/node_modules/three/')) return 'three';
          if (normalized.includes('/node_modules/recharts/') || normalized.includes('/node_modules/d3-')) {
            return 'recharts';
          }
          if (normalized.includes('/node_modules/@supabase/')) return 'supabase';
          return undefined;
        },
      },
    },
  },
});
