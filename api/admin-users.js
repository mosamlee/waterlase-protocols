import {
  verifyAdminPassword,
  listUsers,
  upsertUsers,
  updateUserPassword,
  toggleUserActive,
  deleteUser,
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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = parseBody(req);
    if (!verifyAdminPassword(body.adminPassword)) {
      return res.status(401).json({ error: '관리자 인증이 필요합니다.' });
    }

    const action = body.action || 'list';
    if (action === 'add_bulk') {
      const added = await upsertUsers(body.users || []);
      const users = await listUsers();
      return res.status(200).json({ ok: true, addedCount: added.length, users, storage: isSupabaseConfigured() ? 'supabase' : 'local' });
    }
    if (action === 'reset_password') {
      const uid = String(body.userId || '').trim().toLowerCase();
      await updateUserPassword(uid, uid); // Reset password back to user_id
      return res.status(200).json({ ok: true });
    }
    if (action === 'toggle_active') {
      await toggleUserActive(body.userId, body.isActive);
      const users = await listUsers();
      return res.status(200).json({ ok: true, users });
    }
    if (action === 'delete') {
      await deleteUser(body.userId);
      const users = await listUsers();
      return res.status(200).json({ ok: true, users });
    }

    const users = await listUsers();
    return res.status(200).json({ users, storage: isSupabaseConfigured() ? 'supabase' : 'local' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Admin users error' });
  }
}
