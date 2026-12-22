import { getUser, getUserFavorites, saveUserFavorites, isSupabaseConfigured } from './_lib/store.js';

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = parseBody(req);
    const userId = String(body.userId || '').trim().toLowerCase();
    const action = body.action || 'get';
    if (!userId) {
      return res.status(400).json({ error: '아이디가 필요합니다.' });
    }
    const user = await getUser(userId);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: '유효하지 않은 영업 계정입니다.' });
    }

    const storage = isSupabaseConfigured() ? 'supabase' : 'local';
    res.setHeader('Cache-Control', 'no-store');

    if (action === 'save') {
      const favorites = await saveUserFavorites(userId, body.favorites);
      return res.status(200).json({ ok: true, favorites, storage });
    }

    const favorites = await getUserFavorites(userId);
    return res.status(200).json({ favorites, storage });
  } catch (err) {
    return res.status(500).json({ error: err.message || '즐겨찾기 동기화 중 오류가 발생했습니다.' });
  }
}
