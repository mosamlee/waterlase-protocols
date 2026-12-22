import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { verifyAdminPassword, listUsers, listUsageLogs, isSupabaseConfigured } from './_lib/store.js';

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

function loadYoutubeCandidates() {
  try {
    const p = path.join(process.cwd(), 'server-data', 'youtubeCandidates.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  } catch {
    return null;
  }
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

    const days = Number(body.days) || 0; // 0 = all time, 7 = last 7d, 30 = last 30d
    const cutoffIso = days > 0 ? new Date(Date.now() - days * 86400 * 1000).toISOString() : null;

    const [users, rawLogs] = await Promise.all([listUsers(), listUsageLogs(2000)]);
    const logs = cutoffIso ? rawLogs.filter((l) => l.created_at >= cutoffIso) : rawLogs;

    const userMap = new Map();
    const teamSet = new Set();
    for (const u of users) {
      if (u.team) teamSet.add(u.team);
      userMap.set(u.user_id, {
        userId: u.user_id,
        name: u.name,
        team: u.team,
        isActive: u.is_active,
        lastLoginAt: u.last_login_at,
        loginCount: 0,
        protocolViews: 0,
        mentCopies: 0,
        tipViews: 0,
        guidePlays: 0,
        totalActions: 0,
        lastActionAt: u.last_login_at,
      });
    }

    const targetCounts = new Map();
    for (const log of logs) {
      const stat = userMap.get(log.user_id);
      if (stat) {
        stat.totalActions += 1;
        if (log.event_type === 'login') stat.loginCount += 1;
        if (log.event_type === 'protocol_view') stat.protocolViews += 1;
        if (log.event_type === 'ment_copy') stat.mentCopies += 1;
        if (log.event_type === 'tip_view') stat.tipViews += 1;
        if (log.event_type === 'guide_play') stat.guidePlays += 1;
        if (!stat.lastActionAt || log.created_at > stat.lastActionAt) {
          stat.lastActionAt = log.created_at;
        }
      }
      if (log.event_type === 'protocol_view' || log.event_type === 'ment_copy') {
        const key = log.target_title || log.target_id;
        if (key) {
          const prev = targetCounts.get(key) || { title: key, views: 0, copies: 0 };
          if (log.event_type === 'protocol_view') prev.views += 1;
          if (log.event_type === 'ment_copy') prev.copies += 1;
          targetCounts.set(key, prev);
        }
      }
    }

    const userStats = Array.from(userMap.values()).sort((a, b) => b.totalActions - a.totalActions);
    const topProtocols = Array.from(targetCounts.values())
      .sort((a, b) => b.views + b.copies - (a.views + a.copies))
      .slice(0, 15);

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      storage: isSupabaseConfigured() ? 'supabase' : 'local',
      days,
      teams: Array.from(teamSet).sort(),
      totalUsers: users.length,
      activeUsers: userStats.filter((u) => u.totalActions > 0).length,
      unusedUsers: userStats.filter((u) => u.totalActions === 0).length,
      totalEvents: logs.length,
      userStats,
      topProtocols,
      recentLogs: logs.slice(0, 100),
      youtubeCandidates: loadYoutubeCandidates(),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Stats error' });
  }
}
