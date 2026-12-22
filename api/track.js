import { getUser, insertUsageLog } from './_lib/store.js';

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
    if (!userId) return res.status(400).json({ error: 'Missing userId' });

    const user = await getUser(userId);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await insertUsageLog({
      userId: user.user_id,
      userName: user.name,
      team: user.team,
      eventType: body.eventType || 'view',
      targetId: body.targetId || '',
      targetTitle: body.targetTitle || '',
      device: body.device || 'desktop',
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Tracking error' });
  }
}
