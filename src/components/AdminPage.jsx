import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity, Lock, LogOut, Eye, EyeOff, Download, RotateCcw,
  Search, ArrowLeft, Plus, Film, BookOpen, Users, BarChart3,
  KeyRound, Trash2, RefreshCw, Copy, Check, MessageSquare, QrCode
} from 'lucide-react';
import QrShareModal from './QrShareModal';

function fmtTime(iso) {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return iso;
  }
}

const EVENT_LABELS = {
  login: '로그인',
  protocol_view: '술식 열람',
  ment_copy: '멘트 복사',
  setting_copy: '세팅 복사',
  tip_view: '팁 조회',
  guide_play: '가이드 재생',
  memo_view: '검수 메모',
  card_share: '이미지 전달',
};

const REQ_TYPE_LABEL = {
  clinical_video: '임상 영상',
  brochure: '브로셔·증례',
  setting_check: '세팅·팁 확인',
  other: '기타 문의',
};

export default function AdminPage({
  protocols,
  guides,
  lineups,
  adminPassword,
  configSync,
  onLoginSuccess,
  onLogout,
  onToggleProtocolHidden,
  onToggleGuideHidden,
  onAddProtocol,
  onUpdateProtocolYoutube,
  onUpdateProtocolNasUrl,
  onResetDefaults,
  onGoPublic,
  onGoSales,
}) {
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [section, setSection] = useState('stats'); // 'stats' | 'users' | 'visibility'
  const [q, setQ] = useState('');

  // Stats & Account filters (50+ rep scale)
  const [daysFilter, setDaysFilter] = useState(0); // 0=all, 7, 30
  const [teamFilter, setTeamFilter] = useState('전체');
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [reqNoteDrafts, setReqNoteDrafts] = useState({});
  const [storageKind, setStorageKind] = useState('local');
  const [loadingData, setLoadingData] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkMsg, setBulkMsg] = useState('');
  const [showYtDrawer, setShowYtDrawer] = useState(false);
  const [copiedYtId, setCopiedYtId] = useState(null);

  // Content edit state
  const [editingYtId, setEditingYtId] = useState(null);
  const [ytInput, setYtInput] = useState('');
  const [editingNasId, setEditingNasId] = useState(null);
  const [nasInput, setNasInput] = useState('');
  const [qrProtocol, setQrProtocol] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    koTitle: '',
    lineupId: lineups[0]?.id || 'scaling',
    youtubeId: '',
    tip: 'MZ6',
    power: '1.5W / 30Hz',
    waterAir: 'Water 40% / Air 40%',
    summary: '',
  });

  const loadAdminData = useCallback(async (pw, days = daysFilter) => {
    if (!pw) return;
    setLoadingData(true);
    try {
      const [uRes, sRes, rRes] = await Promise.all([
        fetch('/api/admin-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminPassword: pw, action: 'list' }),
        }),
        fetch('/api/admin-stats', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminPassword: pw, days }),
        }),
        fetch('/api/sales-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminPassword: pw, action: 'admin_list' }),
        }),
      ]);
      if (uRes.ok) {
        const uData = await uRes.json();
        setUsers(uData.users || []);
        setStorageKind(uData.storage || 'local');
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats(sData);
        setStorageKind(sData.storage || 'local');
      }
      if (rRes.ok) {
        const rData = await rRes.json();
        setRequests(rData.requests || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, [daysFilter]);

  useEffect(() => {
    if (!adminPassword) return;
    let cancelled = false;
    (async () => {
      try {
        const [uRes, sRes, rRes] = await Promise.all([
          fetch('/api/admin-users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ adminPassword, action: 'list' }),
          }),
          fetch('/api/admin-stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ adminPassword, days: daysFilter }),
          }),
          fetch('/api/sales-requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ adminPassword, action: 'admin_list' }),
          }),
        ]);
        if (cancelled) return;
        if (uRes.ok) {
          const uData = await uRes.json();
          setUsers(uData.users || []);
          setStorageKind(uData.storage || 'local');
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          setStats(sData);
          setStorageKind(sData.storage || 'local');
        }
        if (rRes.ok) {
          const rData = await rRes.json();
          setRequests(rData.requests || []);
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [adminPassword, daysFilter]);

  const handleUpdateRequest = async (id, status, adminNote) => {
    await fetch('/api/sales-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword, action: 'admin_update', id, status, adminNote }),
    });
    loadAdminData(adminPassword);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: passwordInput, days: 0 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setLoginError(err.error || '관리자 비밀번호가 올바르지 않습니다.');
        return;
      }
      const sData = await res.json();
      setStats(sData);
      onLoginSuccess(passwordInput);
      setPasswordInput('');
    } catch {
      setLoginError('인증 서버에 연결할 수 없습니다.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Real-time dry-run preview for Excel / Google Sheets bulk paste
  // Supports both [user_id, name, team] and MEGAGEN AllowedUsers [department, name, userId, ...]
  const bulkPreview = useMemo(() => {
    const existingSet = new Set(users.map((u) => u.user_id.toLowerCase()));
    const seen = new Set();
    const isAsciiId = (val) => /^[a-z0-9][a-z0-9._-]*$/i.test(val);
    return bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .filter((line) => {
        const lower = line.toLowerCase();
        return !(lower.startsWith('department') || lower.startsWith('user_id') || lower.startsWith('아이디') || lower.startsWith('부서'));
      })
      .map((line) => {
        const parts = line.split(/[,\t]+/).map((s) => s.trim());
        const isSheetOrder = parts.length >= 3 && !isAsciiId(parts[0]) && isAsciiId(parts[2]);
        const uid = (isSheetOrder ? parts[2] : parts[0] || '').toLowerCase();
        const name = isSheetOrder ? parts[1] : (parts[1] || uid);
        const team = isSheetOrder ? parts[0] : (parts[2] || '');
        const status = !uid || !isAsciiId(uid)
          ? 'invalid'
          : existingSet.has(uid)
            ? 'exists'
            : seen.has(uid)
              ? 'dup'
              : 'new';
        if (uid && isAsciiId(uid)) seen.add(uid);
        return { user_id: uid, name: name || uid, team, status };
      });
  }, [bulkText, users]);

  const handleBulkAdd = async (e) => {
    e.preventDefault();
    setBulkMsg('');
    const validNew = bulkPreview.filter((x) => x.status === 'new');
    if (validNew.length === 0) {
      setBulkMsg('신규 등록할 유효한 아이디가 없습니다. (형식: 영문아이디, 이름, 지점)');
      return;
    }
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword, action: 'add_bulk', users: validNew }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setUsers(data.users || []);
      setBulkText('');
      setBulkMsg(`${data.addedCount || validNew.length}명 신규 등록 완료 (초기 비밀번호 = 본인 영문 아이디)`);
      loadAdminData(adminPassword);
    } else {
      setBulkMsg(data.error || '등록 실패');
    }
  };

  const handleResetUserPw = async (uid) => {
    if (!window.confirm(`${uid} 계정의 비밀번호를 초기값("${uid}")으로 되돌릴까요?`)) return;
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword, action: 'reset_password', userId: uid }),
    });
    if (res.ok) alert(`${uid} 비밀번호가 "${uid}"로 초기화되었습니다.`);
  };

  const handleToggleUserActive = async (u) => {
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword, action: 'toggle_active', userId: u.user_id, isActive: !u.is_active }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setUsers(data.users || []);
  };

  const handleDeleteUser = async (uid) => {
    if (!window.confirm(`${uid} 영업 계정을 삭제할까요?`)) return;
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword, action: 'delete', userId: uid }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setUsers(data.users || []);
      loadAdminData(adminPassword);
    }
  };

  const teams = stats?.teams || Array.from(new Set(users.map((u) => u.team).filter(Boolean))).sort();

  const filteredUserStats = useMemo(() => {
    const s = userSearch.trim().toLowerCase();
    return (stats?.userStats || []).filter((u) => {
      if (teamFilter !== '전체' && u.team !== teamFilter) return false;
      if (unusedOnly && u.totalActions > 0) return false;
      if (!s) return true;
      return `${u.userId} ${u.name} ${u.team}`.toLowerCase().includes(s);
    });
  }, [stats, teamFilter, unusedOnly, userSearch]);

  const filteredUsers = useMemo(() => {
    const s = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (teamFilter !== '전체' && u.team !== teamFilter) return false;
      if (!s) return true;
      return `${u.user_id} ${u.name} ${u.team}`.toLowerCase().includes(s);
    });
  }, [users, teamFilter, userSearch]);

  const handleDownloadCsv = () => {
    const header = ['영문아이디', '이름', '지점/팀', '상태', '로그인수', '술식열람', '멘트복사', '팁조회', '가이드재생', '총활동수', '최근활동일시'];
    const rows = filteredUserStats.map((u) => [
      u.userId, u.name, u.team, u.isActive ? '활성' : '비활성',
      u.loginCount, u.protocolViews, u.mentCopies, u.tipViews, u.guidePlays || 0, u.totalActions, u.lastActionAt || '',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `waterlase-sales-usage-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportVisibilityJson = () => {
    const payload = { exportedAt: new Date().toISOString(), clientProtocols: protocols, guides };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'waterlase-hub-visibility-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!adminPassword) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <form onSubmit={handleLogin} style={{ width: 'min(420px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '18px', padding: '28px 24px', boxShadow: '0 24px 60px -15px rgba(0,0,0,0.6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #e5b85c, #b8913a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={20} color="#0b1220" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Waterlase 관리자 콘솔</h1>
              <div style={{ fontSize: '0.76rem', color: '#e5b85c' }}>관리자 전용 (/admin) · 계정·통계·노출 관리</div>
            </div>
          </div>

          <input type="password" placeholder="관리자 비밀번호 입력" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} autoFocus style={{ width: '100%', padding: '11px 13px', borderRadius: '10px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.92rem', marginBottom: '10px' }} />
          {loginError && <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '10px' }}>{loginError}</div>}

          <button type="submit" disabled={isLoggingIn} style={{ width: '100%', padding: '11px', borderRadius: '10px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer', marginBottom: '10px' }}>
            {isLoggingIn ? '인증 확인 중...' : '관리자 로그인'}
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={onGoPublic} style={{ flex: 1, padding: '8px', borderRadius: '9px', border: '1px solid #2b3e5c', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.78rem', cursor: 'pointer' }}>← 원장님 화면 (/)</button>
            <button type="button" onClick={onGoSales} style={{ flex: 1, padding: '8px', borderRadius: '9px', border: '1px solid #2b3e5c', backgroundColor: 'transparent', color: '#38bdf8', fontSize: '0.78rem', cursor: 'pointer' }}>영업 포털 (/sales) →</button>
          </div>
        </form>
      </div>
    );
  }

  const ytCandidates = stats?.youtubeCandidates?.videos || [];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc' }}>
      <header style={{ borderBottom: '1px solid #24344f', backgroundColor: '#111c30', padding: '14px 24px', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: '1480px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'linear-gradient(135deg, #e5b85c, #b8913a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Activity size={19} color="#0b1220" />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>Waterlase 관리자 콘솔</div>
                <div style={{ fontSize: '0.72rem', color: '#e5b85c' }}>
                  계정·통계 DB: {storageKind === 'supabase' ? 'Supabase Postgres 연결됨' : '로컬 테스트 DB'}
                </div>
              </div>
            </div>

            <div className="hub-main-tabs">
              {[
                { id: 'stats', icon: BarChart3, label: '영업 사용 현황' },
                { id: 'users', icon: Users, label: `영업 계정 (${users.length})` },
                { id: 'requests', icon: MessageSquare, label: `영업 요청함 (${requests.filter((r) => r.status !== 'done').length})` },
                { id: 'visibility', icon: BookOpen, label: `노출 · 콘텐츠 (${protocols.length + guides.length})` },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button key={t.id} onClick={() => setSection(t.id)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '7px', border: 'none', backgroundColor: section === t.id ? '#0284c7' : 'transparent', color: section === t.id ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                    <Icon size={14} /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
            <button onClick={() => loadAdminData(adminPassword)} title="통계 새로고침" aria-label="새로고침" style={{ padding: '7px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#cbd5e1', cursor: 'pointer' }}>
              <RefreshCw size={14} className={loadingData ? 'animate-spin' : ''} />
            </button>
            <button onClick={onGoPublic} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#cbd5e1', fontSize: '0.79rem', fontWeight: 600, cursor: 'pointer' }}>
              <ArrowLeft size={13} /> 원장님(/)
            </button>
            <button onClick={onGoSales} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #0284c7', backgroundColor: 'rgba(2,132,199,0.16)', color: '#38bdf8', fontSize: '0.79rem', fontWeight: 700, cursor: 'pointer' }}>
              영업 포털(/sales)
            </button>
            <button onClick={onLogout} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: '#1e293b', color: '#f87171', fontSize: '0.79rem', fontWeight: 600, cursor: 'pointer' }}>
              <LogOut size={13} /> 로그아웃
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1480px', margin: '0 auto', padding: '20px 24px 48px' }}>
        {/* TAB 1: Usage Analytics Dashboard (50+ Rep Ready) */}
        {section === 'stats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              {[
                { label: '등록된 영업 아이디', value: stats?.totalUsers ?? 0, sub: '국내영업 전체' },
                { label: '실제 사용 인원', value: stats?.activeUsers ?? 0, sub: `미사용 ${stats?.unusedUsers ?? 0}명` },
                { label: '누적 상세 활동 수', value: stats?.totalEvents ?? 0, sub: daysFilter ? `최근 ${daysFilter}일 기준` : '전체 기간' },
              ].map((kpi) => (
                <div key={kpi.label} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', padding: '15px 17px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#8da0bc', fontWeight: 600 }}>{kpi.label}</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#38bdf8', margin: '3px 0' }}>{kpi.value}</div>
                  <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{kpi.sub}</div>
                </div>
              ))}
              <div style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', padding: '15px 17px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}>
                <div style={{ fontSize: '0.75rem', color: '#8da0bc', fontWeight: 600 }}>현재 필터 결과 내보내기</div>
                <button onClick={handleDownloadCsv} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '9px 12px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                  <Download size={15} /> CSV 다운로드 ({filteredUserStats.length}명)
                </button>
              </div>
            </div>

            {/* 50+ Rep Filter Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '12px', padding: '11px 14px' }}>
              <div style={{ position: 'relative', width: '210px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input type="search" placeholder="아이디 · 이름 · 지점 검색" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.8rem' }} />
              </div>

              <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} aria-label="지점/팀 필터" style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.8rem' }}>
                <option value="전체">전체 지점/팀</option>
                {teams.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>

              <div style={{ display: 'flex', gap: '4px' }}>
                {[{ d: 0, label: '전체 기간' }, { d: 7, label: '최근 7일' }, { d: 30, label: '최근 30일' }].map((opt) => (
                  <button key={opt.d} onClick={() => setDaysFilter(opt.d)} style={{ padding: '6px 10px', borderRadius: '8px', border: daysFilter === opt.d ? '1px solid #38bdf8' : '1px solid #2b3e5c', backgroundColor: daysFilter === opt.d ? 'rgba(56,189,248,0.16)' : '#0b1220', color: daysFilter === opt.d ? '#38bdf8' : '#94a3b8', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                    {opt.label}
                  </button>
                ))}
              </div>

              <button onClick={() => setUnusedOnly((v) => !v)} style={{ padding: '6px 11px', borderRadius: '8px', border: unusedOnly ? '1px solid #fb923c' : '1px solid #2b3e5c', backgroundColor: unusedOnly ? 'rgba(249,115,22,0.18)' : '#0b1220', color: unusedOnly ? '#fb923c' : '#cbd5e1', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                {unusedOnly ? '✓ 미사용(0회)만 표시 중' : '미사용(0회)만 보기'}
              </button>
            </div>

            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.9rem' }}>
                사원별 상세 사용 현황 ({filteredUserStats.length}명)
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#101b30', color: '#94a3b8', textAlign: 'left' }}>
                      <th style={{ padding: '10px 14px' }}>영문 아이디</th>
                      <th style={{ padding: '10px 14px' }}>이름</th>
                      <th style={{ padding: '10px 14px' }}>지점/팀</th>
                      <th style={{ padding: '10px 14px' }}>로그인</th>
                      <th style={{ padding: '10px 14px' }}>술식 열람</th>
                      <th style={{ padding: '10px 14px' }}>멘트 복사</th>
                      <th style={{ padding: '10px 14px' }}>팁 조회</th>
                      <th style={{ padding: '10px 14px' }}>가이드 재생</th>
                      <th style={{ padding: '10px 14px' }}>최근 활동</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUserStats.map((u) => (
                      <tr key={u.userId} style={{ borderBottom: '1px solid #1e2d47' }}>
                        <td style={{ padding: '10px 14px', color: '#38bdf8', fontWeight: 700 }}>{u.userId}</td>
                        <td style={{ padding: '10px 14px', fontWeight: 600 }}>{u.name}</td>
                        <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{u.team || '-'}</td>
                        <td style={{ padding: '10px 14px' }}>{u.loginCount}</td>
                        <td style={{ padding: '10px 14px', color: '#2dd4bf', fontWeight: 700 }}>{u.protocolViews}</td>
                        <td style={{ padding: '10px 14px', color: '#fbbf24', fontWeight: 700 }}>{u.mentCopies}</td>
                        <td style={{ padding: '10px 14px' }}>{u.tipViews}</td>
                        <td style={{ padding: '10px 14px' }}>{u.guidePlays || 0}</td>
                        <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{fmtTime(u.lastActionAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '16px' }}>
              <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.9rem' }}>
                  많이 조회·복사된 술식 TOP
                </div>
                <div style={{ padding: '10px 16px' }}>
                  {(stats?.topProtocols || []).length === 0 ? (
                    <div style={{ padding: '20px 0', color: '#64748b', fontSize: '0.82rem' }}>기록된 술식 열람 로그가 없습니다.</div>
                  ) : (
                    stats.topProtocols.map((p, i) => (
                      <div key={p.title} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1e2d47', fontSize: '0.82rem' }}>
                        <span><strong style={{ color: '#38bdf8' }}>{i + 1}.</strong> {p.title}</span>
                        <span style={{ color: '#94a3b8' }}>열람 {p.views} · 복사 {p.copies}</span>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.9rem' }}>
                  실시간 활동 로그 (최근 50건)
                </div>
                <div style={{ maxHeight: '340px', overflowY: 'auto', padding: '8px 16px' }}>
                  {(stats?.recentLogs || []).length === 0 ? (
                    <div style={{ padding: '20px 0', color: '#64748b', fontSize: '0.82rem' }}>활동 로그가 없습니다.</div>
                  ) : (
                    stats.recentLogs.slice(0, 50).map((log, idx) => (
                      <div key={log.id || idx} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', padding: '7px 0', borderBottom: '1px solid #1e2d47', fontSize: '0.78rem' }}>
                        <div>
                          <strong style={{ color: '#38bdf8' }}>{log.user_id}</strong>{' '}
                          <span style={{ color: '#e5b85c' }}>[{EVENT_LABELS[log.event_type] || log.event_type}]</span>{' '}
                          <span style={{ color: '#cbd5e1' }}>{log.target_title || log.target_id}</span>
                        </div>
                        <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{fmtTime(log.created_at)} · {log.device}</span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: Sales Accounts Manager (50+ Rep Scale + Excel Preview) */}
        {section === 'users' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <form onSubmit={handleBulkAdd} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>국내영업 영문 아이디 일괄 등록 (엑셀 복사·붙여넣기 지원)</div>
              <div style={{ fontSize: '0.79rem', color: '#94a3b8' }}>
                한 줄에 한 명씩 <code>영문아이디, 이름, 지점/팀</code> (또는 엑셀 3열 그대로 붙여넣기). <strong>초기 비밀번호 = 본인 영문 아이디</strong>.
              </div>
              <textarea rows={4} placeholder={'honggd, 홍길동, 서울지점\nkimsj, 김수진, 부산지점'} value={bulkText} onChange={(e) => setBulkText(e.target.value)} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem', fontFamily: 'monospace' }} />

              {bulkPreview.length > 0 && (
                <div style={{ backgroundColor: '#0b1220', border: '1px solid #24344f', borderRadius: '10px', padding: '10px 12px', fontSize: '0.78rem' }}>
                  <div style={{ color: '#cbd5e1', fontWeight: 700, marginBottom: '6px' }}>
                    사전 검증 미리보기 — 신규 <strong style={{ color: '#4ade80' }}>{bulkPreview.filter((x) => x.status === 'new').length}명</strong> · 중복/기존 <strong style={{ color: '#fbbf24' }}>{bulkPreview.filter((x) => x.status !== 'new').length}건</strong>
                  </div>
                  <div style={{ maxHeight: '130px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {bulkPreview.slice(0, 20).map((row, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '10px', color: row.status === 'new' ? '#e2e8f0' : '#94a3b8' }}>
                        <span style={{ color: row.status === 'new' ? '#4ade80' : '#fbbf24', fontWeight: 700, minWidth: '48px' }}>
                          {row.status === 'new' ? '[신규]' : row.status === 'exists' ? '[기존]' : '[중복]'}
                        </span>
                        <span>{row.user_id}</span>
                        <span>{row.name}</span>
                        <span style={{ color: '#64748b' }}>{row.team}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: '#4ade80' }}>{bulkMsg}</span>
                <button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.83rem', cursor: 'pointer' }}>
                  + 일괄 등록 ({bulkPreview.filter((x) => x.status === 'new').length}명)
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: '230px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input type="search" placeholder="계정 아이디·이름 검색..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#fff', fontSize: '0.8rem' }} />
              </div>
              <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} aria-label="계정 지점 필터" style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#fff', fontSize: '0.8rem' }}>
                <option value="전체">전체 지점/팀</option>
                {teams.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.92rem' }}>
                등록된 국내영업 계정 ({filteredUsers.length} / {users.length}명)
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#101b30', color: '#94a3b8', textAlign: 'left' }}>
                      <th style={{ padding: '10px 14px' }}>영문 아이디</th>
                      <th style={{ padding: '10px 14px' }}>이름</th>
                      <th style={{ padding: '10px 14px' }}>지점/팀</th>
                      <th style={{ padding: '10px 14px' }}>최근 로그인</th>
                      <th style={{ padding: '10px 14px' }}>관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #1e2d47', opacity: u.is_active ? 1 : 0.55 }}>
                        <td style={{ padding: '10px 14px', color: '#38bdf8', fontWeight: 700 }}>{u.user_id}</td>
                        <td style={{ padding: '10px 14px', fontWeight: 600 }}>{u.name}</td>
                        <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{u.team || '-'}</td>
                        <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{fmtTime(u.last_login_at)}</td>
                        <td style={{ padding: '10px 14px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button onClick={() => handleResetUserPw(u.user_id)} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 9px', borderRadius: '7px', border: '1px solid rgba(229,184,92,0.45)', backgroundColor: 'rgba(229,184,92,0.14)', color: '#e5b85c', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                            <KeyRound size={12} /> 비번=아이디 초기화
                          </button>
                          <button onClick={() => handleToggleUserActive(u)} style={{ padding: '5px 9px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: u.is_active ? '#4ade80' : '#f87171', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                            {u.is_active ? '활성' : '정지됨'}
                          </button>
                          <button onClick={() => handleDeleteUser(u.user_id)} aria-label={`${u.user_id} 계정 삭제`} title="계정 삭제" style={{ padding: '5px 7px', borderRadius: '7px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: 'transparent', color: '#f87171', cursor: 'pointer' }}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: Sales Material Requests Inbox */}
        {section === 'requests' && (
          <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{ padding: '14px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>📩 국내영업 임상 자료·영상 요청함 ({requests.length}건)</div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>상태 변경·답변 저장 시 영업사원의 「내 요청 내역」에 즉시 표시됩니다.</div>
            </div>
            {requests.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
                아직 접수된 영업 요청이 없습니다.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {requests.map((r) => {
                  const noteVal = reqNoteDrafts[r.id] !== undefined ? reqNoteDrafts[r.id] : (r.admin_note || '');
                  return (
                    <div key={r.id} style={{ padding: '14px 16px', borderBottom: '1px solid #1e2d47', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.83rem' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontWeight: 700, fontSize: '0.74rem' }}>
                            {REQ_TYPE_LABEL[r.request_type] || r.request_type}
                          </span>
                          <strong>{r.user_name}</strong>
                          <span style={{ color: '#94a3b8' }}>{r.team} ({r.user_id})</span>
                          {r.protocol_title && <span style={{ color: '#e5b85c', fontWeight: 700 }}>· {r.protocol_title}</span>}
                        </div>
                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>{fmtTime(r.created_at)}</span>
                      </div>
                      <div style={{ fontSize: '0.86rem', color: '#e2e8f0', lineHeight: 1.55, backgroundColor: '#0b1220', padding: '10px 12px', borderRadius: '9px', border: '1px solid #1e2d47' }}>
                        {r.content}
                      </div>
                      <div style={{ display: 'flex', gap: '7px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {[
                          { id: 'pending', label: '접수 대기', activeColor: '#fbbf24' },
                          { id: 'in_progress', label: '진행 중', activeColor: '#38bdf8' },
                          { id: 'done', label: '완료', activeColor: '#4ade80' },
                        ].map((st) => (
                          <button
                            key={st.id}
                            onClick={() => handleUpdateRequest(r.id, st.id, noteVal)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '7px',
                              border: r.status === st.id ? `1px solid ${st.activeColor}` : '1px solid #354b6e',
                              backgroundColor: r.status === st.id ? 'rgba(255,255,255,0.08)' : 'transparent',
                              color: r.status === st.id ? st.activeColor : '#94a3b8',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {st.label}
                          </button>
                        ))}
                        <input
                          type="text"
                          placeholder="관리자 답변 메모 입력..."
                          value={noteVal}
                          onChange={(e) => setReqNoteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          style={{ flex: 1, minWidth: '200px', padding: '6px 10px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.78rem' }}
                        />
                        <button
                          onClick={() => handleUpdateRequest(r.id, r.status, noteVal)}
                          style={{ padding: '6px 12px', borderRadius: '7px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          답변 저장
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: Content Visibility & YouTube Candidates */}
        {section === 'visibility' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              backgroundColor: configSync?.state === 'error' ? 'rgba(248,113,113,0.12)' : 'rgba(34,197,94,0.1)',
              border: `1px solid ${configSync?.state === 'error' ? 'rgba(248,113,113,0.4)' : 'rgba(34,197,94,0.35)'}`,
              borderRadius: '10px',
              padding: '10px 14px',
              fontSize: '0.8rem',
              color: configSync?.state === 'error' ? '#fca5a5' : '#bbf7d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}>
              <span>
                <strong>실시간 DB 연동 ON:</strong> 아래 노출 ON/OFF · 유튜브 ID 변경 · 프로토콜 추가는 누르는 즉시 <strong>모든 원장님(`/`) · 영업(`/sales`) 화면에 자동 반영</strong>됩니다.
              </span>
              {configSync?.message && (
                <span style={{ fontWeight: 800, color: configSync.state === 'error' ? '#f87171' : configSync.state === 'saving' ? '#38bdf8' : '#4ade80' }}>
                  {configSync.message}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: 'min(340px, 100%)' }}>
                <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input type="search" placeholder="술식 또는 가이드 검색..." value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '9px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#fff', fontSize: '0.83rem' }} />
              </div>
              <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                {ytCandidates.length > 0 && (
                  <button onClick={() => setShowYtDrawer((v) => !v)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.45)', backgroundColor: showYtDrawer ? 'rgba(248,113,113,0.18)' : '#1b2942', color: '#fca5a5', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                    <Film size={14} /> @megagenglobal 수집 후보 ({ytCandidates.length})
                  </button>
                )}
                <button onClick={() => setIsAddOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                  <Plus size={14} /> 프로토콜 추가
                </button>
                <button onClick={handleExportVisibilityJson} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#e2e8f0', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
                  <Download size={14} /> 설정 JSON 내보내기
                </button>
                <button onClick={onResetDefaults} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#94a3b8', fontSize: '0.78rem', cursor: 'pointer' }}>
                  <RotateCcw size={13} /> 기본값 복원
                </button>
              </div>
            </div>

            {showYtDrawer && ytCandidates.length > 0 && (
              <section style={{ backgroundColor: '#131e33', border: '1px solid rgba(248,113,113,0.35)', borderRadius: '14px', overflow: 'hidden' }}>
                <div style={{ padding: '11px 16px', backgroundColor: '#1e2438', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>@megagenglobal 수집 영상 후보 ({ytCandidates.length}편 · 갱신: <code>npm run sync:youtube</code>)</span>
                  <button onClick={() => setShowYtDrawer(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.78rem' }}>접기</button>
                </div>
                <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                  {ytCandidates.map((v) => (
                    <div key={v.videoId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '9px 16px', borderBottom: '1px solid #1e2d47', fontSize: '0.8rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: '220px' }}>
                        <span style={{ fontSize: '0.69rem', fontWeight: 700, padding: '1px 6px', borderRadius: '5px', backgroundColor: '#1b2942', color: '#38bdf8', marginRight: '6px' }}>{v.type}</span>
                        <strong>{v.title}</strong> <span style={{ color: '#8da0bc' }}>({v.duration})</span>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(v.videoId);
                          setCopiedYtId(v.videoId);
                          setTimeout(() => setCopiedYtId(null), 1500);
                        }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 9px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: copiedYtId === v.videoId ? '#4ade80' : '#cbd5e1', fontSize: '0.74rem', cursor: 'pointer' }}
                      >
                        {copiedYtId === v.videoId ? <Check size={12} /> : <Copy size={12} />} {copiedYtId === v.videoId ? 'ID 복사됨' : v.videoId}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Film size={15} color="#38bdf8" /> 장비 사용 가이드 · 유저 인터뷰 ({guides.length}편)
              </div>
              {guides
                .filter((g) => !q.trim() || `${g.title} ${g.subtitle}`.toLowerCase().includes(q.trim().toLowerCase()))
                .map((g) => (
                  <div key={g.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '11px 16px', borderBottom: '1px solid #1e2d47', opacity: g.hidden ? 0.55 : 1, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <strong style={{ fontSize: '0.87rem' }}>{g.title}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#8da0bc' }}>{g.lang} · {g.duration} · youtu.be/{g.youtubeId}</div>
                    </div>
                    <button onClick={() => onToggleGuideHidden(g.id)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '8px', border: g.hidden ? '1px solid rgba(248,113,113,0.45)' : '1px solid rgba(34,197,94,0.45)', backgroundColor: g.hidden ? 'rgba(248,113,113,0.14)' : 'rgba(34,197,94,0.14)', color: g.hidden ? '#f87171' : '#4ade80', fontWeight: 700, fontSize: '0.77rem', cursor: 'pointer' }}>
                      {g.hidden ? <EyeOff size={14} /> : <Eye size={14} />} {g.hidden ? '숨김' : '노출 ON'}
                    </button>
                  </div>
                ))}
            </section>

            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <BookOpen size={15} color="#38bdf8" /> 임상 프로토콜 노출 · 유튜브 ID ({protocols.length}건)
              </div>
              {protocols
                .filter((p) => !q.trim() || `${p.title} ${p.koTitle || ''} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase()))
                .map((p) => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '11px 16px', borderBottom: '1px solid #1e2d47', opacity: p.hidden ? 0.55 : 1, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 700, marginRight: '6px' }}>{p.category.slice(0, 2)}</span>
                      <strong style={{ fontSize: '0.87rem' }}>{p.title}</strong>{' '}
                      {p.youtubeId && <span style={{ fontSize: '0.71rem', color: '#38bdf8' }}>🎬 {p.youtubeId}</span>}{' '}
                      {p.nasUrl && <span style={{ fontSize: '0.71rem', color: '#2dd4bf' }}>📥 NAS 연결됨</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => setQrProtocol(p)}
                        title="시술 직통 QR 코드 보기 · 저장"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 9px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.4)', backgroundColor: 'rgba(56,189,248,0.12)', color: '#38bdf8', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        <QrCode size={13} /> QR
                      </button>
                      {editingNasId === p.id ? (
                        <>
                          <input type="url" value={nasInput} onChange={(e) => setNasInput(e.target.value)} placeholder="https://webhard.imegagen.com:5001/sharing/..." style={{ width: '210px', padding: '5px 8px', borderRadius: '7px', border: '1px solid #2dd4bf', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.75rem' }} />
                          <button onClick={() => { onUpdateProtocolNasUrl(p.id, nasInput); setEditingNasId(null); }} style={{ padding: '5px 9px', borderRadius: '7px', border: 'none', backgroundColor: '#0d9488', color: '#fff', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>저장</button>
                          <button onClick={() => setEditingNasId(null)} style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.74rem', cursor: 'pointer' }}>취소</button>
                        </>
                      ) : (
                        <button onClick={() => { setEditingNasId(p.id); setNasInput(p.nasUrl || ''); }} style={{ padding: '6px 10px', borderRadius: '8px', border: p.nasUrl ? '1px solid rgba(45,212,191,0.4)' : '1px solid #2b3e5c', backgroundColor: '#1b2942', color: p.nasUrl ? '#2dd4bf' : '#cbd5e1', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                          {p.nasUrl ? 'NAS 변경' : '+ NAS 링크'}
                        </button>
                      )}
                      {editingYtId === p.id ? (
                        <>
                          <input type="text" value={ytInput} onChange={(e) => setYtInput(e.target.value)} placeholder="YouTube ID/URL" style={{ width: '160px', padding: '5px 8px', borderRadius: '7px', border: '1px solid #38bdf8', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.75rem' }} />
                          <button onClick={() => { onUpdateProtocolYoutube(p.id, ytInput); setEditingYtId(null); }} style={{ padding: '5px 9px', borderRadius: '7px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>저장</button>
                          <button onClick={() => setEditingYtId(null)} style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.74rem', cursor: 'pointer' }}>취소</button>
                        </>
                      ) : (
                        <button onClick={() => { setEditingYtId(p.id); setYtInput(p.youtubeId || ''); }} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#1b2942', color: '#cbd5e1', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                          {p.youtubeId ? '영상 변경' : '+ 영상 연결'}
                        </button>
                      )}
                      <button onClick={() => onToggleProtocolHidden(p.id)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '8px', border: p.hidden ? '1px solid rgba(248,113,113,0.45)' : '1px solid rgba(34,197,94,0.45)', backgroundColor: p.hidden ? 'rgba(248,113,113,0.14)' : 'rgba(34,197,94,0.14)', color: p.hidden ? '#f87171' : '#4ade80', fontWeight: 700, fontSize: '0.77rem', cursor: 'pointer' }}>
                        {p.hidden ? <EyeOff size={14} /> : <Eye size={14} />} {p.hidden ? '숨김' : '노출 ON'}
                      </button>
                    </div>
                  </div>
                ))}
            </section>
          </div>
        )}
      </main>

      {isAddOpen && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setIsAddOpen(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.78)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form role="dialog" aria-modal="true" onSubmit={(e) => { e.preventDefault(); if (!newForm.title.trim()) return; onAddProtocol(newForm); setIsAddOpen(false); }} style={{ width: 'min(480px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>새 임상 프로토콜 추가</h3>
            <input required placeholder="영문 술식명" value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <input placeholder="한글 부제" value={newForm.koTitle} onChange={(e) => setNewForm({ ...newForm, koTitle: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <select value={newForm.lineupId} onChange={(e) => setNewForm({ ...newForm, lineupId: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }}>
              {lineups.map((l) => <option key={l.id} value={l.id}>[{l.category.slice(0, 2)}] {l.title}</option>)}
            </select>
            <input placeholder="YouTube URL 또는 ID (선택)" value={newForm.youtubeId} onChange={(e) => setNewForm({ ...newForm, youtubeId: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input placeholder="Tip (예: MZ6)" value={newForm.tip} onChange={(e) => setNewForm({ ...newForm, tip: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
              <input placeholder="Power / Hz" value={newForm.power} onChange={(e) => setNewForm({ ...newForm, power: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            </div>
            <textarea rows={2} placeholder="한 줄 요약" value={newForm.summary} onChange={(e) => setNewForm({ ...newForm, summary: e.target.value })} style={{ padding: '9px 11px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setIsAddOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>취소</button>
              <button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>추가</button>
            </div>
          </form>
        </div>
      )}
      {qrProtocol && <QrShareModal protocol={qrProtocol} onClose={() => setQrProtocol(null)} />}
    </div>
  );
}
