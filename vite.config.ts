import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'pages-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace(/<!-- pages-entry -->[\s\S]*?<!-- \/pages-entry -->/, '<script type="module" src="/src/main.tsx"></script>');
        },
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@mantine/')) return 'mantine';
          if (id.includes('/node_modules/@phosphor-icons/')) return 'icons';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
