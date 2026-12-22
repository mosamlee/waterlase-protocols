import {
  getUser,
  hashPassword,
  updateUserPassword,
  touchLastLogin,
  insertUsageLog,
  loadSalesOverlay,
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
    const action = body.action || 'login';
    const userId = String(body.userId || '').trim().toLowerCase();
    const password = String(body.password || '');

    // Refresh latest salesOverlay for already-logged-in active sales reps
    if (action === 'refresh') {
      if (!userId) return res.status(400).json({ error: '아이디가 필요합니다.' });
      const user = await getUser(userId);
      if (!user || !user.is_active) {
        return res.status(401).json({ error: '유효하지 않은 영업 계정입니다.' });
      }
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({
        user: {
          userId: user.user_id,
          name: user.name,
          team: user.team,
          isInitialPassword: user.password_hash === hashPassword(user.user_id),
        },
        overlay: loadSalesOverlay(),
      });
    }

    if (!userId || !password) {
      return res.status(400).json({ error: '영문 아이디와 비밀번호를 입력해 주세요.' });
    }

    const user = await getUser(userId);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: '등록되지 않았거나 비활성화된 영업 아이디입니다.' });
    }

    if (user.password_hash !== hashPassword(password)) {
      return res.status(401).json({ error: '비밀번호가 올바르지 않습니다. (초기 비밀번호는 본인 영문 아이디입니다)' });
    }

    if (action === 'change_password') {
      const newPassword = String(body.newPassword || '').trim();
      if (newPassword.length < 4) {
        return res.status(400).json({ error: '새 비밀번호는 4자 이상으로 입력해 주세요.' });
      }
      await updateUserPassword(userId, newPassword);
      return res.status(200).json({ ok: true });
    }

    // Standard login
    await touchLastLogin(userId);
    await insertUsageLog({
      userId: user.user_id,
      userName: user.name,
      team: user.team,
      eventType: 'login',
      targetId: 'sales-portal',
      targetTitle: '영업 포털 로그인',
      device: body.device || 'desktop',
    });

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      user: {
        userId: user.user_id,
        name: user.name,
        team: user.team,
        isInitialPassword: user.password_hash === hashPassword(user.user_id),
      },
      overlay: loadSalesOverlay(),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || '서버 오류가 발생했습니다.' });
  }
}
