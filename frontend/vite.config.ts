import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // host: true expõe o dev server na rede local (para testar no celular com recarga automática).
  // /api vai para o backend local (Spring Boot, porta 8080): mesma origem, sem precisar de CORS.
  server: {
    port: 5173,
    host: true,
    proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } },
  },
  build: { chunkSizeWarningLimit: 2000 },
});
