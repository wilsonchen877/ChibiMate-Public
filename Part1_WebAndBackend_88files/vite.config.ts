import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react()],
    build: {
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/[/\\]node_modules[/\\](react|react-dom|scheduler)[/\\]/.test(id)) {
              return 'vendor-react';
            }
            if (/[/\\]node_modules[/\\]@supabase[/\\]/.test(id)) {
              return 'vendor-supabase';
            }
            if (/[/\\]node_modules[/\\]lucide-react[/\\]/.test(id)) {
              return 'vendor-lucide';
            }
            if (/[/\\]src[/\\]i18n(Presets|Locales|Dictionary)\.ts$/.test(id)) {
              return 'i18n-locales';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      host: true,
      port: 5173,
    },
  };
});
