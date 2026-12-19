import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages (project site) sirve bajo /<repo>/; en local/otros despliegues se mantiene '/'.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    // Fallback para URLs relativas: el servidor compartido de Websson.
    // Las variables VITE_API_BASE / VITE_WS_BASE de .env tienen prioridad.
    proxy: {
      '/api': {
        target: 'https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud',
        changeOrigin: true,
      },
      '/ws': {
        target: 'wss://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          maps: ['maplibre-gl'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
