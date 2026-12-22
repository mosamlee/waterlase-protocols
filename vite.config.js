import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const isOffline = mode === 'offline-client' || mode === 'offline-sales';
  return {
    plugins: isOffline ? [react(), viteSingleFile()] : [react()],
    define: {
      'import.meta.env.VITE_HUB_MODE': JSON.stringify(isOffline ? mode : 'web'),
    },
    build: isOffline
      ? {
          outDir: `dist-offline/${mode}`,
          emptyOutDir: true,
        }
      : {
          outDir: 'dist',
          emptyOutDir: true,
        },
  };
});
