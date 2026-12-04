import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // host: true expõe o dev server na rede local (para testar no celular com recarga automática).
  server: { port: 5173, host: true },
  build: { chunkSizeWarningLimit: 2000 },
});
