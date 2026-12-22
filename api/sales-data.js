import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

let cachedOverlay = null;
function loadOverlay() {
  if (!cachedOverlay) {
    const filePath = path.join(process.cwd(), 'server-data', 'salesOverlay.json');
    cachedOverlay = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  }
  return cachedOverlay;
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const expected = process.env.ADMIN_PASSWORD || 'qwer123!@';
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const password = body && typeof body.password === 'string' ? body.password : '';
  if (!password || password !== expected) {
    return res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(loadOverlay());
}
