import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

import salesDataHandler from './api/sales-data.js';
import salesAuthHandler from './api/sales-auth.js';
import trackHandler from './api/track.js';
import adminUsersHandler from './api/admin-users.js';
import adminStatsHandler from './api/admin-stats.js';
import siteConfigHandler from './api/site-config.js';
import salesFavoritesHandler from './api/sales-favorites.js';
import salesRequestsHandler from './api/sales-requests.js';

const API_ROUTES = {
  '/api/sales-data': salesDataHandler,
  '/api/sales-auth': salesAuthHandler,
  '/api/track': trackHandler,
  '/api/admin-users': adminUsersHandler,
  '/api/admin-stats': adminStatsHandler,
  '/api/site-config': siteConfigHandler,
  '/api/sales-favorites': salesFavoritesHandler,
  '/api/sales-requests': salesRequestsHandler,
};

function wrapNodeRes(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(obj));
    return res;
  };
  return res;
}

function salesVirtualAndApiPlugin(mode) {
  const isOfflineSales = mode === 'offline-sales';
  const isOffline = mode === 'offline-client' || isOfflineSales;

  const salesVirtualId = 'virtual:sales-overlay';
  const resolvedSalesId = '\0' + salesVirtualId;
  const imgCacheVirtualId = 'virtual:tip-image-cache';
  const resolvedImgCacheId = '\0' + imgCacheVirtualId;

  function attachLocalApiMiddleware(middlewares) {
    middlewares.use((req, res, next) => {
      const pathname = (req.url || '').split('?')[0];
      const handler = API_ROUTES[pathname];
      if (!handler) return next();

      let raw = '';
      req.on('data', (chunk) => { raw += chunk; });
      req.on('end', async () => {
        try {
          req.body = raw ? JSON.parse(raw) : {};
        } catch {
          req.body = {};
        }
        try {
          await handler(req, wrapNodeRes(res));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message || 'Local API Error' }));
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
        if (!isOfflineSales) return 'export default null;';
        const overlayPath = path.resolve(process.cwd(), 'server-data', 'salesOverlay.json');
        return `export default ${fs.readFileSync(overlayPath, 'utf-8')};`;
      }
      if (id === resolvedImgCacheId) {
        if (!isOffline) return 'export default {};';
        const cachePath = path.resolve(process.cwd(), 'server-data', 'tipImageCache.json');
        if (!fs.existsSync(cachePath)) return 'export default {};';
        return `export default ${fs.readFileSync(cachePath, 'utf-8')};`;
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
      ? { outDir: `dist-offline/${mode}`, emptyOutDir: true }
      : { outDir: 'dist', emptyOutDir: true },
  };
});
