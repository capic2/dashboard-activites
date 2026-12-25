import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
const appRoot = import.meta.dirname;
const apiTarget = process.env.E2E_API_URL ?? `http://localhost:${process.env.E2E_API_PORT ?? '8000'}`;

export default defineConfig({
  root: appRoot,
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  plugins: [
    TanStackRouterVite({
      routesDirectory: `${appRoot}/src/routes`,
      generatedRouteTree: `${appRoot}/src/routeTree.gen.ts`,
      quoteStyle: 'single',
    }),
    react(),
    tailwindcss(),
  ],
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: {
      '/api/auth': apiTarget,
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (url) => `/api/karting${url}`,
      },
    },
  },
  preview: {
    port: 5174,
    proxy: {
      '/api/auth': apiTarget,
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (url) => `/api/karting${url}`,
      },
    },
  },
  build: {
    outDir: '../../dist/apps/karting-frontend',
    emptyOutDir: true,
  },
});
