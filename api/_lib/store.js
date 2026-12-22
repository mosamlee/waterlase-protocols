import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const SALT = process.env.AUTH_SALT || 'waterlase-megagen-sales-v1';
const LOCAL_DB_PATH = path.join(process.cwd(), 'server-data', 'localDb.json');
const OVERLAY_PATH = path.join(process.cwd(), 'server-data', 'salesOverlay.json');

export function hashPassword(plain) {
  return crypto.createHash('sha256').update(`${SALT}:${String(plain)}`).digest('hex');
}

export function verifyAdminPassword(password) {
  const expected = process.env.ADMIN_PASSWORD || 'qwer123!@';
  return Boolean(password && password === expected);
}

export function loadSalesOverlay() {
  return JSON.parse(fs.readFileSync(OVERLAY_PATH, 'utf-8'));
}

export function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function sbFetch(restPath, options = {}) {
  const baseUrl = process.env.SUPABASE_URL.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...(options.headers || {}),
  };
  // New Supabase secret keys (sb_secret_...) authenticate via apikey header; legacy JWT keys also use Bearer
  if (!key.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  const res = await fetch(`${baseUrl}/rest/v1/${restPath}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase ${res.status}: ${txt}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// Local JSON DB fallback (used on localhost preview before Supabase env vars are attached)
function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const seed = {
      users: [
        {
          user_id: 'sales01',
          name: '홍길동 (테스트)',
          team: '서울지점',
          password_hash: hashPassword('sales01'),
          is_active: true,
          created_at: new Date().toISOString(),
          last_login_at: null,
        },
        {
          user_id: 'sales02',
          name: '김영희 (테스트)',
          team: '경기지점',
          password_hash: hashPassword('sales02'),
          is_active: true,
          created_at: new Date().toISOString(),
          last_login_at: null,
        },
      ],
      logs: [],
    };
    fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8'));
}

function writeLocalDb(db) {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export async function getUser(userId) {
  const uid = String(userId || '').trim().toLowerCase();
  if (!uid) return null;
  if (isSupabaseConfigured()) {
    const rows = await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}&limit=1`);
    return rows && rows[0] ? rows[0] : null;
  }
  const db = readLocalDb();
  return db.users.find((u) => u.user_id.toLowerCase() === uid) || null;
}

export async function listUsers() {
  if (isSupabaseConfigured()) {
    return (await sbFetch('sales_users?select=user_id,name,team,is_active,created_at,last_login_at&order=created_at.desc')) || [];
  }
  const db = readLocalDb();
  return db.users.map((u) => ({
    user_id: u.user_id,
    name: u.name,
    team: u.team,
    is_active: u.is_active,
    created_at: u.created_at,
    last_login_at: u.last_login_at,
  }));
}

export async function upsertUsers(entries) {
  const clean = entries
    .map((e) => {
      const uid = String(e.user_id || '').trim().toLowerCase();
      if (!uid) return null;
      return {
        user_id: uid,
        name: String(e.name || uid).trim(),
        team: String(e.team || '').trim(),
        password_hash: hashPassword(uid), // Initial password = user_id itself
        is_active: true,
      };
    })
    .filter(Boolean);

  if (clean.length === 0) return [];

  if (isSupabaseConfigured()) {
    return await sbFetch('sales_users?on_conflict=user_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify(clean),
    });
  }

  const db = readLocalDb();
  const added = [];
  for (const row of clean) {
    const exists = db.users.find((u) => u.user_id === row.user_id);
    if (!exists) {
      const full = { ...row, created_at: new Date().toISOString(), last_login_at: null };
      db.users.unshift(full);
      added.push(full);
    }
  }
  writeLocalDb(db);
  return added;
}

export async function updateUserPassword(userId, newPassword) {
  const uid = String(userId || '').trim().toLowerCase();
  const pwHash = hashPassword(newPassword);
  if (isSupabaseConfigured()) {
    await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify({ password_hash: pwHash }),
    });
    return true;
  }
  const db = readLocalDb();
  const u = db.users.find((x) => x.user_id === uid);
  if (!u) return false;
  u.password_hash = pwHash;
  writeLocalDb(db);
  return true;
}

export async function toggleUserActive(userId, isActive) {
  const uid = String(userId || '').trim().toLowerCase();
  if (isSupabaseConfigured()) {
    await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: Boolean(isActive) }),
    });
    return true;
  }
  const db = readLocalDb();
  const u = db.users.find((x) => x.user_id === uid);
  if (!u) return false;
  u.is_active = Boolean(isActive);
  writeLocalDb(db);
  return true;
}

export async function deleteUser(userId) {
  const uid = String(userId || '').trim().toLowerCase();
  if (isSupabaseConfigured()) {
    await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}`, { method: 'DELETE' });
    return true;
  }
  const db = readLocalDb();
  db.users = db.users.filter((x) => x.user_id !== uid);
  writeLocalDb(db);
  return true;
}

export async function touchLastLogin(userId) {
  const uid = String(userId || '').trim().toLowerCase();
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify({ last_login_at: now }),
    });
    return;
  }
  const db = readLocalDb();
  const u = db.users.find((x) => x.user_id === uid);
  if (u) {
    u.last_login_at = now;
    writeLocalDb(db);
  }
}

export async function insertUsageLog(entry) {
  const row = {
    user_id: String(entry.userId || '').trim().toLowerCase(),
    user_name: String(entry.userName || '').trim(),
    team: String(entry.team || '').trim(),
    event_type: String(entry.eventType || 'view').trim(),
    target_id: String(entry.targetId || '').trim(),
    target_title: String(entry.targetTitle || '').trim(),
    device: String(entry.device || 'desktop').trim(),
    created_at: new Date().toISOString(),
  };
  if (!row.user_id) return;

  if (isSupabaseConfigured()) {
    await sbFetch('sales_usage_logs', {
      method: 'POST',
      body: JSON.stringify(row),
    });
    return;
  }
  const db = readLocalDb();
  db.logs.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), ...row });
  if (db.logs.length > 5000) db.logs.length = 5000;
  writeLocalDb(db);
}

export async function listUsageLogs(limit = 500) {
  if (isSupabaseConfigured()) {
    return (await sbFetch(`sales_usage_logs?order=created_at.desc&limit=${limit}`)) || [];
  }
  const db = readLocalDb();
  return db.logs.slice(0, limit);
}

const SITE_CONFIG_KEY = 'hub_config';

export async function getSiteConfig() {
  if (isSupabaseConfigured()) {
    try {
      const rows = await sbFetch(`site_settings?key=eq.${SITE_CONFIG_KEY}&limit=1`);
      if (rows && rows[0]) {
        return { config: rows[0].value || {}, updatedAt: rows[0].updated_at || null };
      }
      return { config: null, updatedAt: null };
    } catch (err) {
      // Gracefully fall back if site_settings table is not yet created
      if (String(err.message || '').includes('site_settings') || String(err.message || '').includes('42P01')) {
        return { config: null, updatedAt: null, tableMissing: true };
      }
      throw err;
    }
  }
  const db = readLocalDb();
  return { config: db.siteConfig || null, updatedAt: db.siteConfigUpdatedAt || null };
}

export async function saveSiteConfig(config) {
  const now = new Date().toISOString();
  const payload = {
    protocolHidden: config?.protocolHidden && typeof config.protocolHidden === 'object' ? config.protocolHidden : {},
    guideHidden: config?.guideHidden && typeof config.guideHidden === 'object' ? config.guideHidden : {},
    youtubeOverrides: config?.youtubeOverrides && typeof config.youtubeOverrides === 'object' ? config.youtubeOverrides : {},
    nasUrlOverrides: config?.nasUrlOverrides && typeof config.nasUrlOverrides === 'object' ? config.nasUrlOverrides : {},
    customProtocols: Array.isArray(config?.customProtocols) ? config.customProtocols : [],
  };
  if (isSupabaseConfigured()) {
    await sbFetch('site_settings?on_conflict=key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ key: SITE_CONFIG_KEY, value: payload, updated_at: now }]),
    });
    return { config: payload, updatedAt: now };
  }
  const db = readLocalDb();
  db.siteConfig = payload;
  db.siteConfigUpdatedAt = now;
  writeLocalDb(db);
  return { config: payload, updatedAt: now };
}

export async function getUserFavorites(userId) {
  const uid = String(userId || '').trim().toLowerCase();
  if (!uid) return [];
  if (isSupabaseConfigured()) {
    try {
      const rows = await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}&select=favorites&limit=1`);
      const fav = rows && rows[0] ? rows[0].favorites : [];
      return Array.isArray(fav) ? fav : [];
    } catch (err) {
      if (String(err.message || '').includes('favorites') || String(err.message || '').includes('42703')) {
        return [];
      }
      throw err;
    }
  }
  const db = readLocalDb();
  const u = db.users.find((x) => x.user_id === uid);
  return Array.isArray(u?.favorites) ? u.favorites : [];
}

export async function saveUserFavorites(userId, favorites) {
  const uid = String(userId || '').trim().toLowerCase();
  const clean = Array.from(new Set((Array.isArray(favorites) ? favorites : []).map((x) => String(x || '').trim()).filter(Boolean)));
  if (!uid) return clean;
  if (isSupabaseConfigured()) {
    await sbFetch(`sales_users?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify({ favorites: clean }),
    });
    return clean;
  }
  const db = readLocalDb();
  const u = db.users.find((x) => x.user_id === uid);
  if (u) {
    u.favorites = clean;
    writeLocalDb(db);
  }
  return clean;
}

export async function createSalesRequest(entry) {
  const now = new Date().toISOString();
  const row = {
    user_id: String(entry.userId || '').trim().toLowerCase(),
    user_name: String(entry.userName || '').trim(),
    team: String(entry.team || '').trim(),
    request_type: String(entry.requestType || 'clinical_video').trim(),
    protocol_title: String(entry.protocolTitle || '').trim(),
    content: String(entry.content || '').trim(),
    status: 'pending',
    admin_note: '',
    created_at: now,
    updated_at: now,
  };
  if (isSupabaseConfigured()) {
    const res = await sbFetch('sales_requests', {
      method: 'POST',
      body: JSON.stringify(row),
    });
    return res && res[0] ? res[0] : row;
  }
  const db = readLocalDb();
  if (!Array.isArray(db.requests)) db.requests = [];
  const full = { id: Date.now(), ...row };
  db.requests.unshift(full);
  writeLocalDb(db);
  return full;
}

export async function listSalesRequests(userId = null) {
  const uid = userId ? String(userId).trim().toLowerCase() : null;
  if (isSupabaseConfigured()) {
    try {
      const q = uid
        ? `sales_requests?user_id=eq.${encodeURIComponent(uid)}&order=created_at.desc&limit=100`
        : 'sales_requests?order=created_at.desc&limit=300';
      return (await sbFetch(q)) || [];
    } catch (err) {
      if (String(err.message || '').includes('sales_requests') || String(err.message || '').includes('42P01')) {
        return [];
      }
      throw err;
    }
  }
  const db = readLocalDb();
  const all = Array.isArray(db.requests) ? db.requests : [];
  return uid ? all.filter((r) => r.user_id === uid) : all;
}

export async function updateSalesRequest(id, { status, adminNote }) {
  const now = new Date().toISOString();
  const patch = { updated_at: now };
  if (status) patch.status = String(status).trim();
  if (adminNote !== undefined) patch.admin_note = String(adminNote || '').trim();
  if (isSupabaseConfigured()) {
    const rows = await sbFetch(`sales_requests?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return rows && rows[0] ? rows[0] : null;
  }
  const db = readLocalDb();
  if (!Array.isArray(db.requests)) return null;
  const target = db.requests.find((r) => String(r.id) === String(id));
  if (!target) return null;
  Object.assign(target, patch);
  writeLocalDb(db);
  return target;
}
