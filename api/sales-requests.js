import {
  getUser,
  verifyAdminPassword,
  createSalesRequest,
  listSalesRequests,
  updateSalesRequest,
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
    const action = body.action || 'create';
    const storage = isSupabaseConfigured() ? 'supabase' : 'local';
    res.setHeader('Cache-Control', 'no-store');

    if (action === 'admin_list' || action === 'admin_update') {
      if (!verifyAdminPassword(body.adminPassword)) {
        return res.status(401).json({ error: '관리자 비밀번호가 올바르지 않습니다.' });
      }
      if (action === 'admin_list') {
        const requests = await listSalesRequests(null);
        return res.status(200).json({ requests, storage });
      }
      const updated = await updateSalesRequest(body.id, {
        status: body.status,
        adminNote: body.adminNote,
      });
      return res.status(200).json({ ok: true, request: updated, storage });
    }

    // Sales rep actions
    const userId = String(body.userId || '').trim().toLowerCase();
    if (!userId) {
      return res.status(400).json({ error: '영업 아이디가 필요합니다.' });
    }
    const user = await getUser(userId);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: '유효하지 않은 영업 계정입니다.' });
    }

    if (action === 'list_mine') {
      const requests = await listSalesRequests(userId);
      return res.status(200).json({ requests, storage });
    }

    const content = String(body.content || '').trim();
    if (!content) {
      return res.status(400).json({ error: '요청 내용을 입력해 주세요.' });
    }

    const created = await createSalesRequest({
      userId: user.user_id,
      userName: user.name,
      team: user.team,
      requestType: body.requestType || 'clinical_video',
      protocolTitle: body.protocolTitle || '',
      content,
    });
    return res.status(200).json({ ok: true, request: created, storage });
  } catch (err) {
    return res.status(500).json({ error: err.message || '요청 처리 중 오류가 발생했습니다.' });
  }
}
