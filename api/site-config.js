import {
  getSiteConfig,
  saveSiteConfig,
  verifyAdminPassword,
  isSupabaseConfigured,
} from './_lib/store.js';

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

export default async function handler(req, res) {
  const storage = isSupabaseConfigured() ? 'supabase' : 'local';

  if (req.method === 'GET') {
    try {
      const data = await getSiteConfig();
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ ...data, storage });
    } catch (err) {
      return res.status(500).json({ error: err.message || '설정을 불러오지 못했습니다.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = parseBody(req);
      if (!verifyAdminPassword(body.adminPassword)) {
        return res.status(401).json({ error: '관리자 비밀번호가 올바르지 않습니다.' });
      }
      const saved = await saveSiteConfig(body.config || {});
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ ok: true, ...saved, storage });
    } catch (err) {
      return res.status(500).json({ error: err.message || '설정을 저장하지 못했습니다.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
