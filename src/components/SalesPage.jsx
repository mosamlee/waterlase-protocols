import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity, Lock, LogOut, Search, Copy, Check, ShieldAlert,
  Tag, ArrowLeft, KeyRound, BookOpen, Wrench, Video, Play, X,
  Star, MessageSquarePlus, Share2
} from 'lucide-react';
import ProtocolModal from './ProtocolModal';
import TipModal from './TipModal';
import MemoModal from './MemoModal';
import { makeTipFallbackSvg } from '../utils/tipFallback';
import { shareOrDownloadProtocolCard } from '../utils/protocolCardImage';

const FAV_CACHE_PREFIX = 'waterlase_sales_favs_v1_';
const REQUEST_TYPES = [
  { id: 'clinical_video', label: '🎬 임상 영상 추가 요청' },
  { id: 'brochure', label: '📄 브로셔 · 증례 자료 요청' },
  { id: 'setting_check', label: '⚙️ 장비 세팅 · 팁 확인' },
  { id: 'other', label: '💬 기타 개선 · 문의' },
];
const REQ_STATUS_META = {
  pending: { label: '접수 대기', color: '#fbbf24', bg: 'rgba(251,191,36,0.14)' },
  in_progress: { label: '진행 중', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' },
  done: { label: '완료됨', color: '#4ade80', bg: 'rgba(34,197,94,0.16)' },
};

const SALES_CATS = [
  { key: '전체', short: '전체' },
  { key: '1. Hygiene Care – Inflammation Control', short: '1. Hygiene' },
  { key: '2. Soft Tissue Cutting', short: '2. Soft Tissue' },
  { key: '3. Soft & Hard Tissue – Definitive Treatment', short: '3. Soft & Hard' },
  { key: '4. Esthetics', short: '4. Esthetics' },
  { key: '5. Endodontics', short: '5. Endo' },
];

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {});
  }
  return Promise.resolve();
}

function detectDevice() {
  return window.innerWidth <= 768 ? 'mobile' : 'desktop';
}

export default function SalesPage({
  protocols,
  guides = [],
  tips,
  getTipImageSrc,
  salesSession,
  onLoginSuccess,
  onLogout,
  onGoPublic,
  isOfflineSales,
}) {
  const [userIdInput, setUserIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [tab, setTab] = useState('protocols'); // 'protocols' | 'guides' | 'tips'
  const [selectedCat, setSelectedCat] = useState('전체');
  const [quickFilter, setQuickFilter] = useState('all'); // 'all' | 'video' | 'salesOnly'
  const [q, setQ] = useState('');

  const [activeProtocolId, setActiveProtocolId] = useState(null);
  const [activeGuide, setActiveGuide] = useState(null);
  const [activeTip, setActiveTip] = useState(null);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [copiedMentId, setCopiedMentId] = useState(null);
  const [sharedCardId, setSharedCardId] = useState(null);

  // Favorites (DB-synced across PC & mobile + localStorage cache)
  const [favorites, setFavorites] = useState(() => {
    const uid = salesSession?.user?.userId;
    if (!uid) return [];
    try {
      const saved = localStorage.getItem(`${FAV_CACHE_PREFIX}${uid}`);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Clinical Material Request Modal
  const [isReqOpen, setIsReqOpen] = useState(false);
  const [reqType, setReqType] = useState('clinical_video');
  const [reqProtocol, setReqProtocol] = useState('');
  const [reqContent, setReqContent] = useState('');
  const [reqMsg, setReqMsg] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState([]);

  // Self-service password change modal with confirm field
  const [isPwOpen, setIsPwOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const track = useCallback(
    (eventType, targetId = '', targetTitle = '') => {
      if (isOfflineSales || !salesSession?.user?.userId) return;
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: salesSession.user.userId,
          eventType,
          targetId,
          targetTitle,
          device: detectDevice(),
        }),
      }).catch(() => {});
    },
    [isOfflineSales, salesSession]
  );

  // Load synced favorites from Supabase when logged in
  useEffect(() => {
    const uid = salesSession?.user?.userId;
    if (!uid || isOfflineSales) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/sales-favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'get', userId: uid }),
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.favorites)) {
          setFavorites(data.favorites);
          try { localStorage.setItem(`${FAV_CACHE_PREFIX}${uid}`, JSON.stringify(data.favorites)); } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [salesSession, isOfflineSales]);

  const toggleFavorite = useCallback((protocolId) => {
    const uid = salesSession?.user?.userId;
    setFavorites((prev) => {
      const exists = prev.includes(protocolId);
      const next = exists ? prev.filter((id) => id !== protocolId) : [protocolId, ...prev];
      if (uid) {
        try { localStorage.setItem(`${FAV_CACHE_PREFIX}${uid}`, JSON.stringify(next)); } catch { /* ignore */ }
        if (!isOfflineSales) {
          fetch('/api/sales-favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'save', userId: uid, favorites: next }),
          }).catch(() => {});
        }
      }
      return next;
    });
  }, [salesSession, isOfflineSales]);

  const loadMyRequests = useCallback(async () => {
    const uid = salesSession?.user?.userId;
    if (!uid || isOfflineSales) return;
    try {
      const res = await fetch('/api/sales-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list_mine', userId: uid }),
      });
      if (res.ok) {
        const data = await res.json();
        setMyRequests(data.requests || []);
      }
    } catch { /* ignore */ }
  }, [salesSession, isOfflineSales]);

  const handleOpenRequests = () => {
    setReqMsg('');
    setIsReqOpen(true);
    loadMyRequests();
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    const uid = salesSession?.user?.userId;
    if (!uid || !reqContent.trim()) return;
    setReqSubmitting(true);
    setReqMsg('');
    try {
      const res = await fetch('/api/sales-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          userId: uid,
          requestType: reqType,
          protocolTitle: reqProtocol.trim(),
          content: reqContent.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReqMsg(data.error || '요청 접수에 실패했습니다.');
        return;
      }
      setReqContent('');
      setReqProtocol('');
      setReqMsg('요청이 본사 관리자에게 정상 접수되었습니다 ✓');
      loadMyRequests();
    } catch {
      setReqMsg('서버에 연결할 수 없습니다.');
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleQuickShareCard = async (p, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await shareOrDownloadProtocolCard(p, { preferShare: window.innerWidth <= 768 });
      if (res !== 'cancelled') {
        setSharedCardId(p.id);
        track('card_share', p.id, p.title);
        setTimeout(() => setSharedCardId(null), 2000);
      }
    } catch { /* ignore */ }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/sales-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          userId: userIdInput.trim(),
          password: passwordInput,
          device: detectDevice(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || '로그인에 실패했습니다.');
        return;
      }
      onLoginSuccess(data);
      setPasswordInput('');
    } catch {
      setLoginError('인증 서버에 연결할 수 없습니다.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (newPw.length < 4) {
      setPwMsg('새 비밀번호는 4자 이상으로 입력해 주세요.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg('새 비밀번호와 확인 입력이 일치하지 않습니다.');
      return;
    }
    try {
      const res = await fetch('/api/sales-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          userId: salesSession.user.userId,
          password: curPw,
          newPassword: newPw,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwMsg(data.error || '비밀번호 변경에 실패했습니다.');
        return;
      }
      setPwMsg('비밀번호가 변경되었습니다.');
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setTimeout(() => { setIsPwOpen(false); setPwMsg(''); }, 1200);
    } catch {
      setPwMsg('서버 연결에 실패했습니다.');
    }
  };

  const overlay = salesSession?.overlay || null;

  const allProtocols = useMemo(() => {
    const merged = protocols.map((p) => {
      const extra = overlay?.protocolMeta?.[p.id];
      return extra ? { ...p, ...extra } : p;
    });
    if (overlay?.salesOnlyProtocols?.length) {
      return [...merged, ...overlay.salesOnlyProtocols];
    }
    return merged;
  }, [protocols, overlay]);

  const allTips = useMemo(() => {
    return tips.map((t) => ({
      ...t,
      priceUsd: overlay?.tipPrices?.[t.id],
    }));
  }, [tips, overlay]);

  const filteredProtocols = useMemo(() => {
    const s = q.trim().toLowerCase();
    return allProtocols.filter((p) => {
      if (selectedCat !== '전체' && p.category !== selectedCat) return false;
      if (quickFilter === 'video' && !p.youtubeId) return false;
      if (quickFilter === 'salesOnly' && !p.salesOnly) return false;
      if (quickFilter === 'favorites' && !favorites.includes(p.id)) return false;
      if (!s) return true;
      return `${p.title} ${p.koTitle || ''} ${p.category} ${p.tip} ${p.salesMent || ''}`.toLowerCase().includes(s);
    });
  }, [allProtocols, selectedCat, quickFilter, favorites, q]);

  const filteredGuides = useMemo(() => {
    const s = q.trim().toLowerCase();
    return guides.filter((g) => !s || `${g.title} ${g.subtitle} ${g.model}`.toLowerCase().includes(s));
  }, [guides, q]);

  const filteredTips = useMemo(() => {
    const s = q.trim().toLowerCase();
    return allTips
      .filter((t) => t.isWaterlase)
      .filter((t) => !s || `${t.fullTitle} ${t.tipCodes.join(' ')} ${t.sku}`.toLowerCase().includes(s));
  }, [allTips, q]);

  const activeProtocol = useMemo(
    () => (activeProtocolId ? allProtocols.find((p) => p.id === activeProtocolId) || null : null),
    [activeProtocolId, allProtocols]
  );

  const activeSiblings = useMemo(
    () => (activeProtocol ? allProtocols.filter((p) => p.lineupId === activeProtocol.lineupId) : []),
    [activeProtocol, allProtocols]
  );

  const navList = filteredProtocols.length > 0 ? filteredProtocols : allProtocols;
  const activeIndex = activeProtocolId ? navList.findIndex((p) => p.id === activeProtocolId) : -1;

  const openProtocol = useCallback(
    (p) => {
      setActiveProtocolId(p.id);
      track('protocol_view', p.id, p.title);
    },
    [track]
  );

  const handlePrevProtocol = useCallback(() => {
    if (navList.length < 2) return;
    const prevIdx = (activeIndex - 1 + navList.length) % navList.length;
    openProtocol(navList[prevIdx]);
  }, [navList, activeIndex, openProtocol]);

  const handleNextProtocol = useCallback(() => {
    if (navList.length < 2) return;
    const nextIdx = (activeIndex + 1 + navList.length) % navList.length;
    openProtocol(navList[nextIdx]);
  }, [navList, activeIndex, openProtocol]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (isPwOpen) { setIsPwOpen(false); return; }
        if (activeTip) { setActiveTip(null); return; }
        if (activeGuide) { setActiveGuide(null); return; }
        if (isMemoOpen) { setIsMemoOpen(false); return; }
        if (activeProtocolId) { setActiveProtocolId(null); return; }
      }
      if (activeProtocolId && !activeTip && !activeGuide && !isMemoOpen && !isPwOpen && !e.target.matches('input,textarea')) {
        if (e.key === 'ArrowRight') handleNextProtocol();
        if (e.key === 'ArrowLeft') handlePrevProtocol();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPwOpen, activeTip, activeGuide, isMemoOpen, activeProtocolId, handleNextProtocol, handlePrevProtocol]);

  const openTipByCode = (rawCode) => {
    const code = String(rawCode).trim().toUpperCase();
    const wl = allTips.filter((t) => t.isWaterlase && t.tipCodes.includes(code));
    const matches = wl.length > 0 ? wl : allTips.filter((t) => t.tipCodes.includes(code));
    if (matches.length > 0) {
      setActiveTip(matches[0]);
      track('tip_view', matches[0].sku, matches[0].name);
    }
  };

  // Unauthenticated Sales Login Screen
  if (!salesSession || !overlay) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <form onSubmit={handleLogin} style={{ width: 'min(420px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '18px', padding: '28px 24px', boxShadow: '0 24px 60px -15px rgba(0,0,0,0.6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #0ea5e9, #1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={20} color="#fff" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Waterlase 국내영업 포털</h1>
              <div style={{ fontSize: '0.76rem', color: '#38bdf8' }}>영업 전용 (/sales) · 읽기/복사 전용</div>
            </div>
          </div>

          <p style={{ margin: '0 0 16px 0', fontSize: '0.81rem', color: '#cbd5e1', lineHeight: 1.55 }}>
            본인 <strong>영문 아이디</strong>로 로그인하세요.<br />
            <span style={{ color: '#94a3b8' }}>※ 초기 비밀번호는 본인 영문 아이디와 동일합니다. (로그인 후 변경 가능)</span>
          </p>

          <input type="text" placeholder="영문 아이디 (예: sales01)" value={userIdInput} onChange={(e) => setUserIdInput(e.target.value)} autoFocus autoCapitalize="none" style={{ width: '100%', padding: '11px 13px', borderRadius: '10px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.92rem', marginBottom: '10px' }} />
          <input type="password" placeholder="비밀번호 (초기값 = 영문 아이디)" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} style={{ width: '100%', padding: '11px 13px', borderRadius: '10px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.92rem', marginBottom: '10px' }} />
          {loginError && <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '10px' }}>{loginError}</div>}

          <button type="submit" disabled={isLoggingIn} style={{ width: '100%', padding: '11px', borderRadius: '10px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer', marginBottom: '12px' }}>
            {isLoggingIn ? '로그인 확인 중...' : '영업 포털 로그인'}
          </button>

          <button type="button" onClick={onGoPublic} style={{ width: '100%', padding: '9px', borderRadius: '10px', border: '1px solid #2b3e5c', backgroundColor: 'transparent', color: '#94a3b8', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <ArrowLeft size={14} /> 원장님 공개 화면(/) 보기
          </button>
        </form>
      </div>
    );
  }

  const memos = overlay.memos || [];
  const user = salesSession.user || { userId: 'offline', name: '사내 영업', team: '' };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc' }}>
      <header className="hub-header">
        <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', flex: '1 1 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'linear-gradient(135deg, #e5b85c, #b8913a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Activity size={19} color="#0b1220" />
              </div>
              <div>
                <div style={{ fontSize: '1.03rem', fontWeight: 800 }}>Waterlase 국내영업 포털</div>
                <div style={{ fontSize: '0.72rem', color: '#e5b85c' }}>
                  {user.name} ({user.userId}){user.team ? ` · ${user.team}` : ''}
                </div>
              </div>
            </div>

            <div className="hub-main-tabs">
              <button onClick={() => setTab('protocols')} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: 'none', backgroundColor: tab === 'protocols' ? '#0284c7' : 'transparent', color: tab === 'protocols' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <BookOpen size={14} /> 상담·프로토콜 ({allProtocols.length})
              </button>
              <button onClick={() => setTab('guides')} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: 'none', backgroundColor: tab === 'guides' ? '#2563eb' : 'transparent', color: tab === 'guides' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Video size={14} /> 가이드·인터뷰 ({guides.length})
              </button>
              <button onClick={() => setTab('tips')} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: 'none', backgroundColor: tab === 'tips' ? '#0d9488' : 'transparent', color: tab === 'tips' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Wrench size={14} /> 팁·USD ({filteredTips.length})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <div className="hub-search-wrap" style={{ position: 'relative', width: '200px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input type="search" placeholder="술식, 팁, 상담 멘트 검색..." value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%', padding: '7px 10px 7px 31px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#fff', fontSize: '0.8rem' }} />
            </div>

            {!isOfflineSales && (
              <button onClick={handleOpenRequests} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(45,212,191,0.45)', backgroundColor: 'rgba(13,148,136,0.18)', color: '#2dd4bf', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <MessageSquarePlus size={13} /> 자료 요청
              </button>
            )}

            {memos.length > 0 && (
              <button onClick={() => { setIsMemoOpen(true); track('memo_view', 'memos', '검수 메모 18건'); }} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(229,184,92,0.4)', backgroundColor: 'rgba(229,184,92,0.14)', color: '#e5b85c', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                <ShieldAlert size={13} /> 검수 ({memos.length})
              </button>
            )}

            <button onClick={onGoPublic} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #0284c7', backgroundColor: 'rgba(2,132,199,0.16)', color: '#38bdf8', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
              <ArrowLeft size={13} /> 원장님(/)
            </button>

            {!isOfflineSales && (
              <>
                <button onClick={() => { setPwMsg(''); setIsPwOpen(true); }} title="내 비밀번호 변경" aria-label="비밀번호 변경" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 9px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#cbd5e1', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}>
                  <KeyRound size={13} /> 비번
                </button>
                <button onClick={onLogout} aria-label="로그아웃" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 9px', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: '#1e293b', color: '#f87171', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}>
                  <LogOut size={13} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="hub-main" style={{ maxWidth: '1500px', margin: '0 auto', padding: '16px 24px 48px' }}>
        {tab === 'protocols' && (
          <>
            {/* 5-Category Horizontal Filter Bar */}
            <div className="hub-categories" style={{ marginBottom: '12px' }}>
              {SALES_CATS.map((c) => {
                const active = selectedCat === c.key;
                const cnt = c.key === '전체' ? allProtocols.length : allProtocols.filter((p) => p.category === c.key).length;
                return (
                  <button
                    key={c.key}
                    className="hub-cat-btn"
                    onClick={() => setSelectedCat(c.key)}
                    style={{ border: active ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: active ? 'rgba(2,132,199,0.2)' : '#131e33', color: active ? '#f8fafc' : '#cbd5e1' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: active ? '#38bdf8' : '#f1f5f9' }}>{c.short}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '999px', backgroundColor: active ? '#0284c7' : '#1e2f4d', color: active ? '#fff' : '#94a3b8' }}>{cnt}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `전체 (${allProtocols.length})` },
                  { id: 'favorites', label: `★ 즐겨찾기 (${favorites.length})` },
                  { id: 'video', label: `🎬 영상 있음 (${allProtocols.filter((p) => p.youtubeId).length})` },
                  { id: 'salesOnly', label: `🔒 사내 전용 (${allProtocols.filter((p) => p.salesOnly).length})` },
                ].map((f) => (
                  <button key={f.id} onClick={() => setQuickFilter(f.id)} style={{ padding: '5px 11px', borderRadius: '999px', border: quickFilter === f.id ? '1px solid #e5b85c' : '1px solid #24344f', backgroundColor: quickFilter === f.id ? 'rgba(229,184,92,0.16)' : '#131e33', color: quickFilter === f.id ? '#e5b85c' : '#94a3b8', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                    {f.label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: '0.77rem', color: '#8da0bc' }}>표시 중 {filteredProtocols.length}건 · 카드 클릭 시 상담 멘트/근거 열람</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '15px' }}>
              {filteredProtocols.map((p) => (
                <div key={p.id} className="hub-card" onClick={() => openProtocol(p)} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', padding: '15px', display: 'flex', flexDirection: 'column', gap: '9px', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.71rem', color: '#38bdf8', fontWeight: 700 }}>{p.category}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      {p.salesOnly && <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#fb923c', backgroundColor: 'rgba(249,115,22,0.16)', padding: '2px 7px', borderRadius: '6px' }}>사내 전용</span>}
                      {p.grade && <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#e5b85c', backgroundColor: 'rgba(229,184,92,0.14)', padding: '2px 7px', borderRadius: '6px' }}>근거 {p.grade}</span>}
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleFavorite(p.id); }}
                        aria-label={favorites.includes(p.id) ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                        title={favorites.includes(p.id) ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                        style={{ background: 'none', border: 'none', padding: '2px', cursor: 'pointer', color: favorites.includes(p.id) ? '#facc15' : '#64748b', display: 'flex', alignItems: 'center' }}
                      >
                        <Star size={16} fill={favorites.includes(p.id) ? '#facc15' : 'none'} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>
                      {p.youtubeId ? '🎬 ' : ''}{p.title}
                    </h3>
                    <div style={{ fontSize: '0.77rem', color: '#8da0bc', marginTop: '2px' }}>{p.koTitle}</div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.5 }}>{p.headline || p.summary}</p>
                  <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '6px', borderTop: '1px solid #1e2d47' }}>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {(p.tips || []).slice(0, 3).map((tc) => (
                        <button key={tc} onClick={(e) => { e.stopPropagation(); openTipByCode(tc); }} style={{ fontSize: '0.71rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', backgroundColor: 'rgba(45,212,191,0.12)', border: '1px solid rgba(45,212,191,0.32)', color: '#2dd4bf', cursor: 'pointer' }}>
                          {tc} ↗
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {!p.youtubeId && (
                        <button
                          onClick={(e) => handleQuickShareCard(p, e)}
                          title="원장님께 보낼 임상 요약 이미지(PNG) 저장/공유"
                          style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, padding: '4px 8px', borderRadius: '7px', border: '1px solid rgba(45,212,191,0.45)', backgroundColor: sharedCardId === p.id ? 'rgba(34,197,94,0.2)' : 'rgba(13,148,136,0.16)', color: sharedCardId === p.id ? '#4ade80' : '#2dd4bf', cursor: 'pointer' }}
                        >
                          <Share2 size={12} /> {sharedCardId === p.id ? '저장됨' : '이미지 전달'}
                        </button>
                      )}
                      {p.salesMent && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyText(`[${p.title}]\n${p.headline || ''}\n\n${p.salesMent}`);
                          setCopiedMentId(p.id);
                          track('ment_copy', p.id, p.title);
                          setTimeout(() => setCopiedMentId(null), 1800);
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.73rem', fontWeight: 700, padding: '5px 9px', borderRadius: '7px', border: '1px solid rgba(229,184,92,0.45)', backgroundColor: copiedMentId === p.id ? 'rgba(34,197,94,0.2)' : 'rgba(229,184,92,0.14)', color: copiedMentId === p.id ? '#4ade80' : '#e5b85c', cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        {copiedMentId === p.id ? <Check size={12} /> : <Copy size={12} />}
                        {copiedMentId === p.id ? '복사됨' : '멘트 복사'}
                      </button>
                    )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'guides' && (
          <div className="hub-lineup-grid">
            {filteredGuides.map((g) => (
              <div
                key={g.id}
                className="hub-card"
                onClick={() => { setActiveGuide(g); track('guide_play', g.id, g.title); }}
                style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
              >
                <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#070d19', overflow: 'hidden' }}>
                  <img src={`https://img.youtube.com/vi/${g.youtubeId}/hqdefault.jpg`} alt={g.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }} />
                  <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: g.group === 'user_guide' ? 'rgba(37,99,235,0.92)' : 'rgba(13,148,136,0.92)', color: '#fff', fontSize: '0.71rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px' }}>
                    {g.group === 'user_guide' ? '📘 사용 가이드' : '🎤 유저 인터뷰'}
                  </span>
                  <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(11,18,32,0.85)', color: '#cbd5e1', fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px' }}>
                    {g.lang} · {g.duration}
                  </span>
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'rgba(14,165,233,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Play size={20} color="#fff" fill="#fff" style={{ marginLeft: '3px' }} />
                    </div>
                  </div>
                </div>
                <div style={{ padding: '14px 15px', display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
                  <span style={{ fontSize: '0.71rem', color: '#38bdf8', fontWeight: 700 }}>{g.model}</span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, lineHeight: 1.35 }}>{g.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.79rem', color: '#8da0bc', lineHeight: 1.5 }}>{g.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'tips' && (
          <div className="hub-tips-grid">
            {filteredTips.map((tip) => (
              <div key={tip.id} className="hub-card" onClick={() => { setActiveTip(tip); track('tip_view', tip.sku, tip.name); }} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                <div style={{ backgroundColor: '#fff', padding: '14px', height: '155px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src={getTipImageSrc(tip)} alt={tip.name} loading="lazy" onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = makeTipFallbackSvg(tip); } }} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                </div>
                <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ fontSize: '0.71rem', color: '#2dd4bf', fontWeight: 700 }}>SKU {tip.sku}</span>
                    {tip.priceUsd && <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Tag size={11} /> {tip.priceUsd}</span>}
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.35 }}>{tip.name}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <ProtocolModal
        protocol={activeProtocol}
        siblingProtocols={activeSiblings}
        showSalesLayer={true}
        onClose={() => setActiveProtocolId(null)}
        onSwitchProtocol={(id) => {
          const found = allProtocols.find((x) => x.id === id);
          if (found) openProtocol(found);
        }}
        onPrev={handlePrevProtocol}
        onNext={handleNextProtocol}
        onSelectTip={openTipByCode}
        onCopyParams={(item, e) => {
          if (e) e.stopPropagation();
          copyText(`[${item.title}]\nTip: ${item.tip}\nPower: ${item.power}\nSpray: ${item.waterAir}`);
          setCopiedId(item.id);
          track('setting_copy', item.id, item.title);
          setTimeout(() => setCopiedId(null), 1800);
        }}
        copiedParams={activeProtocol && copiedId === activeProtocol.id}
        onCopyMent={(item) => {
          copyText(`[${item.title}]\n${item.headline || ''}\n\n${item.salesMent || ''}`);
          setCopiedMentId(item.id);
          track('ment_copy', item.id, item.title);
          setTimeout(() => setCopiedMentId(null), 1800);
        }}
        copiedMent={activeProtocol && copiedMentId === activeProtocol.id}
        isFavorite={activeProtocol ? favorites.includes(activeProtocol.id) : false}
        onToggleFavorite={toggleFavorite}
        onCardExported={(item) => track('card_share', item.id, item.title)}
        isOffline={isOfflineSales}
      />

      {activeGuide && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setActiveGuide(null); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.8)', backdropFilter: 'blur(6px)', zIndex: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div role="dialog" aria-modal="true" style={{ width: 'min(920px, 100%)', backgroundColor: '#111c30', border: '1px solid #2a3d5c', borderRadius: '18px', overflow: 'hidden' }}>
            <div style={{ background: '#13254b', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>{activeGuide.model} · {activeGuide.lang} · {activeGuide.duration}</div>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc' }}>{activeGuide.title}</h3>
              </div>
              <button onClick={() => setActiveGuide(null)} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '6px 11px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <X size={15} /> 닫기
              </button>
            </div>
            <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#000' }}>
              <iframe src={`https://www.youtube.com/embed/${activeGuide.youtubeId}?autoplay=1&rel=0`} title={activeGuide.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
            </div>
            <div style={{ padding: '12px 18px', fontSize: '0.83rem', color: '#cbd5e1' }}>{activeGuide.subtitle}</div>
          </div>
        </div>
      )}

      <TipModal
        tip={activeTip}
        tipImageSrc={getTipImageSrc(activeTip)}
        relatedVariants={activeTip?.tipCodes?.length ? allTips.filter((t) => t.tipCodes.includes(activeTip.tipCodes[0]) && t.isWaterlase) : []}
        relatedProtocols={activeTip?.tipCodes?.length ? allProtocols.filter((p) => (p.tips || []).some((c) => activeTip.tipCodes.includes(c.toUpperCase()))) : []}
        showSalesLayer={true}
        onClose={() => setActiveTip(null)}
        onSwitchTip={(t) => { setActiveTip(t); track('tip_view', t.sku, t.name); }}
        onOpenProtocol={(p) => { setActiveTip(null); openProtocol(p); }}
      />

      {isMemoOpen && <MemoModal memos={memos} onClose={() => setIsMemoOpen(false)} />}

      {/* Clinical Material Request Modal */}
      {isReqOpen && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setIsReqOpen(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.78)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto' }}>
          <div role="dialog" aria-modal="true" style={{ width: 'min(520px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>📩 임상 자료 · 영상 추가 요청</h3>
                <div style={{ fontSize: '0.76rem', color: '#8da0bc', marginTop: '2px' }}>요청하신 내용은 본사 관리자 페이지에 즉시 접수됩니다.</div>
              </div>
              <button type="button" onClick={() => setIsReqOpen(false)} aria-label="닫기" style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmitRequest} style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <select value={reqType} onChange={(e) => setReqType(e.target.value)} style={{ padding: '9px 11px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }}>
                {REQUEST_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <input type="text" placeholder="관련 술식명 (선택 · 예: Scaling, Apicoectomy)" value={reqProtocol} onChange={(e) => setReqProtocol(e.target.value)} style={{ padding: '9px 11px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }} />
              <textarea required rows={3} placeholder="필요하신 임상 영상, 증례, 브로셔, 세팅 확인 내용 등을 자유롭게 적어주세요." value={reqContent} onChange={(e) => setReqContent(e.target.value)} style={{ padding: '9px 11px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem', resize: 'vertical' }} />
              {reqMsg && <div style={{ fontSize: '0.8rem', color: reqMsg.includes('접수되었습니다') ? '#4ade80' : '#f87171', fontWeight: 600 }}>{reqMsg}</div>}
              <button type="submit" disabled={reqSubmitting} style={{ padding: '10px', borderRadius: '9px', border: 'none', backgroundColor: '#0d9488', color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
                {reqSubmitting ? '접수 중...' : '요청 접수하기'}
              </button>
            </form>

            <div style={{ borderTop: '1px solid #24344f', paddingTop: '12px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#cbd5e1', marginBottom: '8px' }}>내 요청 내역 ({myRequests.length}건)</div>
              {myRequests.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>아직 접수한 요청이 없습니다.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {myRequests.map((r) => {
                    const st = REQ_STATUS_META[r.status] || REQ_STATUS_META.pending;
                    const typeLabel = REQUEST_TYPES.find((t) => t.id === r.request_type)?.label || r.request_type;
                    return (
                      <div key={r.id} style={{ backgroundColor: '#0b1220', border: '1px solid #1e2d47', borderRadius: '10px', padding: '10px 12px', fontSize: '0.79rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                          <span style={{ color: '#38bdf8', fontWeight: 700 }}>{typeLabel}{r.protocol_title ? ` · ${r.protocol_title}` : ''}</span>
                          <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, color: st.color, backgroundColor: st.bg }}>{st.label}</span>
                        </div>
                        <div style={{ color: '#e2e8f0', lineHeight: 1.5 }}>{r.content}</div>
                        {r.admin_note && (
                          <div style={{ marginTop: '6px', padding: '6px 9px', borderRadius: '7px', backgroundColor: 'rgba(56,189,248,0.1)', color: '#bae6fd', fontSize: '0.76rem' }}>
                            <strong>관리자 답변:</strong> {r.admin_note}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal with Confirm Field */}
      {isPwOpen && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setIsPwOpen(false); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.78)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form role="dialog" aria-modal="true" onSubmit={handleChangePassword} style={{ width: 'min(380px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>내 비밀번호 변경 ({user.userId})</h3>
              <button type="button" onClick={() => setIsPwOpen(false)} aria-label="닫기" style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={17} /></button>
            </div>
            <input type="password" required placeholder="현재 비밀번호 (초기값 = 영문 아이디)" value={curPw} onChange={(e) => setCurPw(e.target.value)} style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <input type="password" required placeholder="새 비밀번호 (4자 이상)" value={newPw} onChange={(e) => setNewPw(e.target.value)} style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            <input type="password" required placeholder="새 비밀번호 확인 (한 번 더 입력)" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff' }} />
            {pwMsg && <div style={{ fontSize: '0.8rem', color: pwMsg.includes('변경되었습니다') ? '#4ade80' : '#f87171' }}>{pwMsg}</div>}
            <button type="submit" style={{ padding: '10px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>비밀번호 변경</button>
          </form>
        </div>
      )}
    </div>
  );
}
