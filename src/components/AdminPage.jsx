import { useState, useMemo } from 'react';
import {
  Activity, Lock, LogOut, Eye, EyeOff, Download, RotateCcw,
  Search, Copy, Check, ShieldAlert, Tag, ArrowLeft, Plus, Film, BookOpen
} from 'lucide-react';
import MemoModal from './MemoModal';

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {});
  }
  return Promise.resolve();
}

export default function AdminPage({
  protocols,
  guides,
  tips,
  lineups,
  salesOverlay,
  onLoginSuccess,
  onLogout,
  onToggleProtocolHidden,
  onToggleGuideHidden,
  onAddProtocol,
  onUpdateProtocolYoutube,
  onResetDefaults,
  onGoPublic,
  isOfflineSales,
}) {
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [section, setSection] = useState('visibility'); // 'visibility' | 'sales' | 'tips'
  const [q, setQ] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [editingYtId, setEditingYtId] = useState(null);
  const [ytInput, setYtInput] = useState('');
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/sales-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setLoginError(err.error || '비밀번호가 올바르지 않습니다.');
        return;
      }
      const data = await res.json();
      onLoginSuccess(data);
      setPasswordInput('');
    } catch {
      setLoginError('인증 서버에 연결할 수 없습니다.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Merge sales overlay onto protocols
  const salesProtocols = useMemo(() => {
    const merged = protocols.map((p) => {
      const extra = salesOverlay?.protocolMeta?.[p.id];
      return extra ? { ...p, ...extra } : p;
    });
    if (salesOverlay?.salesOnlyProtocols?.length) {
      return [...merged, ...salesOverlay.salesOnlyProtocols];
    }
    return merged;
  }, [protocols, salesOverlay]);

  const filteredSalesProtocols = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return salesProtocols;
    return salesProtocols.filter((p) =>
      `${p.title} ${p.koTitle || ''} ${p.category} ${p.tip} ${p.salesMent || ''}`.toLowerCase().includes(s)
    );
  }, [salesProtocols, q]);

  const filteredTips = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tips
      .filter((t) => t.isWaterlase)
      .map((t) => ({ ...t, priceUsd: salesOverlay?.tipPrices?.[t.id] || '-' }))
      .filter((t) => !s || `${t.fullTitle} ${t.tipCodes.join(' ')} ${t.sku}`.toLowerCase().includes(s));
  }, [tips, salesOverlay, q]);

  const handleExportAll = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      clientProtocols: protocols,
      guides,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'waterlase-hub-visibility-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Unauthenticated gate
  if (!salesOverlay) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <form
          onSubmit={handleLogin}
          style={{
            width: 'min(420px, 100%)',
            backgroundColor: '#131e33',
            border: '1px solid #2b3e5c',
            borderRadius: '18px',
            padding: '28px 24px',
            boxShadow: '0 24px 60px -15px rgba(0,0,0,0.6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #e5b85c, #b8913a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={20} color="#0b1220" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Waterlase 영업 · 관리자 페이지</h1>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>사내 전용 (/admin) · 서버 인증</div>
            </div>
          </div>

          <p style={{ margin: '0 0 16px 0', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.55 }}>
            인증 통과 시 원장님 화면 노출 관리, 원장님 상담 멘트, 근거·검수 메모 18건, 팁 USD 참고가가 로드됩니다.
          </p>

          <input
            type="password"
            placeholder="관리자 비밀번호 입력"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            autoFocus
            style={{ width: '100%', padding: '11px 13px', borderRadius: '10px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.92rem', marginBottom: '10px' }}
          />
          {loginError && <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '10px' }}>{loginError}</div>}

          <button
            type="submit"
            disabled={isLoggingIn}
            style={{ width: '100%', padding: '11px', borderRadius: '10px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer', marginBottom: '12px' }}
          >
            {isLoggingIn ? '서버 인증 중...' : '로그인'}
          </button>

          <button
            type="button"
            onClick={onGoPublic}
            style={{ width: '100%', padding: '9px', borderRadius: '10px', border: '1px solid #2b3e5c', backgroundColor: 'transparent', color: '#94a3b8', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <ArrowLeft size={14} /> 원장님 공개 화면(/)으로 돌아가기
          </button>
        </form>
      </div>
    );
  }

  const hiddenProtoCnt = protocols.filter((p) => p.hidden).length;
  const hiddenGuideCnt = guides.filter((g) => g.hidden).length;
  const memos = salesOverlay.memos || [];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc' }}>
      {/* Dedicated Admin Header */}
      <header style={{ borderBottom: '1px solid #24344f', backgroundColor: '#111c30', padding: '14px 24px', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'linear-gradient(135deg, #e5b85c, #b8913a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Activity size={19} color="#0b1220" />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc' }}>
                  Waterlase 영업 · 관리자 페이지
                </div>
                <div style={{ fontSize: '0.73rem', color: '#e5b85c' }}>
                  {isOfflineSales ? '오프라인 사내영업용' : '사내 전용 (/admin)'} · 숨김 처리: 술식 {hiddenProtoCnt}건 / 가이드 {hiddenGuideCnt}건
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '4px', backgroundColor: '#0b1220', border: '1px solid #24344f', borderRadius: '10px', padding: '3px' }}>
              {[
                { id: 'visibility', label: `노출 · 콘텐츠 관리 (${protocols.length + guides.length})` },
                { id: 'sales', label: `상담 멘트 · 근거 (${salesProtocols.length})` },
                { id: 'tips', label: `팁 USD 참고가 (${filteredTips.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSection(tab.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '7px',
                    border: 'none',
                    backgroundColor: section === tab.id ? '#0284c7' : 'transparent',
                    color: section === tab.id ? '#fff' : '#94a3b8',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
            <button
              onClick={onGoPublic}
              style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 11px', borderRadius: '8px', border: '1px solid #0284c7', backgroundColor: 'rgba(2,132,199,0.16)', color: '#38bdf8', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
            >
              <ArrowLeft size={14} /> 원장님 공개 화면 보기
            </button>
            {memos.length > 0 && (
              <button
                onClick={() => setIsMemoOpen(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 11px', borderRadius: '8px', border: '1px solid rgba(229,184,92,0.4)', backgroundColor: 'rgba(229,184,92,0.14)', color: '#e5b85c', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <ShieldAlert size={14} /> 검수 메모 ({memos.length})
              </button>
            )}
            <button
              onClick={handleExportAll}
              title="현재 노출/숨김 설정 및 편집 내용을 JSON으로 내보내기"
              style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#e2e8f0', fontWeight: 600, fontSize: '0.79rem', cursor: 'pointer' }}
            >
              <Download size={14} /> 설정 JSON 내보내기
            </button>
            {!isOfflineSales && (
              <>
                <button
                  onClick={onResetDefaults}
                  title="로컬 변경사항 초기화"
                  style={{ padding: '7px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#94a3b8', cursor: 'pointer' }}
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  onClick={onLogout}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: '#1e293b', color: '#f87171', fontWeight: 600, fontSize: '0.79rem', cursor: 'pointer' }}
                >
                  <LogOut size={13} /> 로그아웃
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Body */}
      <main style={{ maxWidth: '1440px', margin: '0 auto', padding: '20px 24px 48px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <div style={{ position: 'relative', width: 'min(360px, 100%)' }}>
            <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="search"
              placeholder="술식, 팁, 상담 멘트, 가이드 검색..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#fff', fontSize: '0.84rem' }}
            />
          </div>

          {section === 'visibility' && (
            <button
              onClick={() => setIsAddOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 13px', borderRadius: '8px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              <Plus size={15} /> 새 프로토콜 추가
            </button>
          )}
        </div>

        {/* Section 1: Visibility & Content Control */}
        {section === 'visibility' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ backgroundColor: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)', borderRadius: '10px', padding: '10px 14px', fontSize: '0.8rem', color: '#bae6fd' }}>
              <strong>안내:</strong> 여기서 <strong>[노출 ON / 숨김]</strong>을 바꾸면 이 브라우저의 원장님 공개 화면(/)에 즉시 반영됩니다. 전체 사용자에게 영구 반영하려면 우상단 <strong>[설정 JSON 내보내기]</strong> 후 배포에 반영하세요.
            </div>

            {/* Guides & Interviews Visibility */}
            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Film size={16} color="#38bdf8" /> 장비 사용 가이드 · 유저 인터뷰 ({guides.length}편)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {guides
                  .filter((g) => !q.trim() || `${g.title} ${g.subtitle}`.toLowerCase().includes(q.trim().toLowerCase()))
                  .map((g) => (
                    <div
                      key={g.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '11px 16px',
                        borderBottom: '1px solid #1e2d47',
                        opacity: g.hidden ? 0.55 : 1,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: '220px', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 7px', borderRadius: '5px', backgroundColor: g.group === 'user_guide' ? 'rgba(56,189,248,0.16)' : 'rgba(45,212,191,0.16)', color: g.group === 'user_guide' ? '#38bdf8' : '#2dd4bf' }}>
                            {g.group === 'user_guide' ? '사용 가이드' : '유저 인터뷰'}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{g.lang} · {g.duration}</span>
                          <strong style={{ fontSize: '0.88rem', color: '#f8fafc' }}>{g.title}</strong>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#8da0bc', marginTop: '2px' }}>{g.subtitle} · youtu.be/{g.youtubeId}</div>
                      </div>
                      <button
                        onClick={() => onToggleGuideHidden(g.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: g.hidden ? '1px solid rgba(248,113,113,0.45)' : '1px solid rgba(34,197,94,0.45)',
                          backgroundColor: g.hidden ? 'rgba(248,113,113,0.14)' : 'rgba(34,197,94,0.14)',
                          color: g.hidden ? '#f87171' : '#4ade80',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {g.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                        {g.hidden ? '숨김 (원장님 비노출)' : '노출 ON'}
                      </button>
                    </div>
                  ))}
              </div>
            </section>

            {/* Protocols Visibility & YouTube ID quick edit */}
            <section style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', backgroundColor: '#182742', borderBottom: '1px solid #24344f', fontWeight: 800, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={16} color="#38bdf8" /> 임상 프로토콜 노출 · 유튜브 연결 관리 ({protocols.length}건)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {protocols
                  .filter((p) => !q.trim() || `${p.title} ${p.koTitle || ''} ${p.category} ${p.tip}`.toLowerCase().includes(q.trim().toLowerCase()))
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '11px 16px',
                        borderBottom: '1px solid #1e2d47',
                        opacity: p.hidden ? 0.55 : 1,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: '240px', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 700 }}>{p.category.slice(0, 2)} {p.subGroup}</span>
                          {p.youtubeId && (
                            <span style={{ fontSize: '0.69rem', fontWeight: 700, padding: '1px 6px', borderRadius: '5px', backgroundColor: 'rgba(2,132,199,0.2)', color: '#38bdf8' }}>
                              🎬 {p.youtubeId}
                            </span>
                          )}
                          <strong style={{ fontSize: '0.88rem', color: '#f8fafc' }}>{p.title}</strong>
                          <span style={{ fontSize: '0.76rem', color: '#8da0bc' }}>{p.koTitle}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {editingYtId === p.id ? (
                          <>
                            <input
                              type="text"
                              placeholder="YouTube ID 또는 URL"
                              value={ytInput}
                              onChange={(e) => setYtInput(e.target.value)}
                              style={{ width: '170px', padding: '5px 8px', borderRadius: '7px', border: '1px solid #38bdf8', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.76rem' }}
                            />
                            <button
                              onClick={() => { onUpdateProtocolYoutube(p.id, ytInput); setEditingYtId(null); }}
                              style={{ padding: '5px 9px', borderRadius: '7px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              저장
                            </button>
                            <button
                              onClick={() => setEditingYtId(null)}
                              style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              취소
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => { setEditingYtId(p.id); setYtInput(p.youtubeId || ''); }}
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#1b2942', color: '#cbd5e1', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            {p.youtubeId ? '영상 ID 변경' : '+ 영상 연결'}
                          </button>
                        )}

                        <button
                          onClick={() => onToggleProtocolHidden(p.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: p.hidden ? '1px solid rgba(248,113,113,0.45)' : '1px solid rgba(34,197,94,0.45)',
                            backgroundColor: p.hidden ? 'rgba(248,113,113,0.14)' : 'rgba(34,197,94,0.14)',
                            color: p.hidden ? '#f87171' : '#4ade80',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          {p.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                          {p.hidden ? '숨김' : '노출 ON'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </div>
        )}

        {/* Section 2: Confidential Sales Scripts & Evidence */}
        {section === 'sales' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredSalesProtocols.map((p) => (
              <div key={p.id} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700 }}>{p.category}</span>
                      {p.grade && <span style={{ fontSize: '0.71rem', fontWeight: 700, color: '#e5b85c', backgroundColor: 'rgba(229,184,92,0.14)', padding: '2px 7px', borderRadius: '999px' }}>근거 {p.grade}</span>}
                      {p.salesOnly && <span style={{ fontSize: '0.71rem', fontWeight: 700, color: '#fb923c', backgroundColor: 'rgba(249,115,22,0.16)', padding: '2px 7px', borderRadius: '999px' }}>사내 전용 (원장님 비노출)</span>}
                    </div>
                    <h3 style={{ margin: '3px 0 0 0', fontSize: '1.05rem', fontWeight: 800 }}>
                      {p.title} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#8da0bc' }}>{p.koTitle}</span>
                    </h3>
                  </div>
                  {p.salesMent && (
                    <button
                      onClick={() => {
                        copyText(`[${p.title}]\n${p.headline || ''}\n\n${p.salesMent}`);
                        setCopiedKey(p.id);
                        setTimeout(() => setCopiedKey(null), 1800);
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '8px', border: '1px solid rgba(229,184,92,0.45)', backgroundColor: copiedKey === p.id ? 'rgba(34,197,94,0.2)' : 'rgba(229,184,92,0.14)', color: copiedKey === p.id ? '#4ade80' : '#e5b85c', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      {copiedKey === p.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedKey === p.id ? '멘트 복사됨' : '상담 멘트 복사'}
                    </button>
                  )}
                </div>

                {p.salesMent && (
                  <div style={{ backgroundColor: '#0e1729', border: '1px solid #24344f', borderLeft: '4px solid #e5b85c', borderRadius: '10px', padding: '12px 14px', fontSize: '0.83rem', lineHeight: 1.68, color: '#e2e8f0', whiteSpace: 'pre-line', marginBottom: '10px' }}>
                    {p.salesMent}
                  </div>
                )}

                {p.evidence && p.evidence.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.78rem', color: '#94a3b8' }}>
                    {p.evidence.map((ev, i) => (
                      <div key={i}>• [{ev.status.toUpperCase()}] {ev.text}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Section 3: Tip USD Prices */}
        {section === 'tips' && (
          <div style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#182742', color: '#94a3b8', textAlign: 'left' }}>
                  <th style={{ padding: '10px 14px' }}>SKU</th>
                  <th style={{ padding: '10px 14px' }}>팁 명칭</th>
                  <th style={{ padding: '10px 14px' }}>코드</th>
                  <th style={{ padding: '10px 14px' }}>미국 공식 스토어 참고가 (USD)</th>
                </tr>
              </thead>
              <tbody>
                {filteredTips.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #1e2d47' }}>
                    <td style={{ padding: '10px 14px', color: '#2dd4bf', fontWeight: 700 }}>{t.sku}</td>
                    <td style={{ padding: '10px 14px', color: '#f8fafc', fontWeight: 600 }}>{t.name}</td>
                    <td style={{ padding: '10px 14px', color: '#38bdf8' }}>{t.tipCodes.join(', ')}</td>
                    <td style={{ padding: '10px 14px', color: '#fbbf24', fontWeight: 800 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Tag size={12} /> {t.priceUsd}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {isMemoOpen && <MemoModal memos={memos} onClose={() => setIsMemoOpen(false)} />}

      {isAddOpen && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setIsAddOpen(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.78)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newForm.title.trim()) return;
              onAddProtocol(newForm);
              setIsAddOpen(false);
            }}
            style={{ width: 'min(480px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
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
    </div>
  );
}
