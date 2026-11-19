import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    force: false,
    exclude: ['lucide-react']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'date-fns': ['date-fns'],
          'lucide': ['lucide-react']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  },
  server: {
    port: 5175,
    strictPort: true,
    host: true,
    allowedHosts: ['.e2b.app'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            if (req.headers.origin) proxyReq.setHeader('origin', 'http://localhost:5175');
            if (typeof req.headers['x-erp-authorization'] === 'string') {
              proxyReq.setHeader('authorization', req.headers['x-erp-authorization']);
              proxyReq.removeHeader('x-erp-authorization');
            }
          });
        }
      }
    }
  }
});
