import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

function salesVirtualAndApiPlugin(mode) {
  const isOfflineSales = mode === 'offline-sales';
  const isOffline = mode === 'offline-client' || isOfflineSales;

  const salesVirtualId = 'virtual:sales-overlay';
  const resolvedSalesId = '\0' + salesVirtualId;
  const imgCacheVirtualId = 'virtual:tip-image-cache';
  const resolvedImgCacheId = '\0' + imgCacheVirtualId;

  function attachLocalApiMiddleware(middlewares) {
    middlewares.use('/api/sales-data', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let raw = '';
      req.on('data', (chunk) => { raw += chunk; });
      req.on('end', () => {
        try {
          const parsed = raw ? JSON.parse(raw) : {};
          const expected = process.env.ADMIN_PASSWORD || 'qwer123!@';
          if (parsed.password !== expected) {
            res.statusCode = 401;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: '비밀번호가 올바르지 않습니다.' }));
            return;
          }
          const overlayPath = path.resolve(process.cwd(), 'server-data', 'salesOverlay.json');
          const data = fs.readFileSync(overlayPath, 'utf-8');
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(data);
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal Server Error' }));
        }
      });
    });
  }

  return {
    name: 'waterlase-sales-and-offline',
    resolveId(id) {
      if (id === salesVirtualId) return resolvedSalesId;
      if (id === imgCacheVirtualId) return resolvedImgCacheId;
      return null;
    },
    load(id) {
      if (id === resolvedSalesId) {
        if (!isOfflineSales) {
          return 'export default null;';
        }
        const overlayPath = path.resolve(process.cwd(), 'server-data', 'salesOverlay.json');
        const json = fs.readFileSync(overlayPath, 'utf-8');
        return `export default ${json};`;
      }
      if (id === resolvedImgCacheId) {
        if (!isOffline) {
          return 'export default {};';
        }
        const cachePath = path.resolve(process.cwd(), 'server-data', 'tipImageCache.json');
        if (!fs.existsSync(cachePath)) {
          return 'export default {};';
        }
        const json = fs.readFileSync(cachePath, 'utf-8');
        return `export default ${json};`;
      }
      return null;
    },
    configureServer(server) {
      attachLocalApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachLocalApiMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => {
  const isOffline = mode === 'offline-client' || mode === 'offline-sales';
  return {
    plugins: isOffline
      ? [react(), salesVirtualAndApiPlugin(mode), viteSingleFile()]
      : [react(), salesVirtualAndApiPlugin(mode)],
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
