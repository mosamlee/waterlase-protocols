import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Play, Search, Activity, X, Copy, Check, FolderDown,
  Wrench, BookOpen, Film, Layers, HelpCircle, Video, FileImage, Download
} from 'lucide-react';
import ProtocolModal from './components/ProtocolModal';
import TipModal from './components/TipModal';
import HelpModal from './components/HelpModal';
import BrochureLightbox from './components/BrochureLightbox';
import SettingPreviewModal from './components/SettingPreviewModal';
import SalesPage from './components/SalesPage';
import AdminPage from './components/AdminPage';
import { makeTipFallbackSvg } from './utils/tipFallback';

import LINEUPS from './data/lineups.json';
import PUBLIC_PROTOCOLS from './data/clientProtocols.json';
import PUBLIC_TIPS from './data/clientTips.json';
import PUBLIC_GUIDES from './data/guides.json';
import BROCHURES from './data/brochures.json';
import OFFLINE_SALES_OVERLAY from 'virtual:sales-overlay';
import TIP_IMAGE_CACHE from 'virtual:tip-image-cache';

const HUB_MODE = import.meta.env.VITE_HUB_MODE || 'web';
const IS_OFFLINE_CLIENT = HUB_MODE === 'offline-client';
const IS_OFFLINE_SALES = HUB_MODE === 'offline-sales';
const IS_OFFLINE = IS_OFFLINE_CLIENT || IS_OFFLINE_SALES;

const WEBHARD_DOWNLOAD_URL = 'https://webhard.imegagen.com:5001/sharing/e99B9RnxF';
const PROTO_STORAGE_KEY = 'waterlase_protocols_hub_v7';
const GUIDE_STORAGE_KEY = 'waterlase_guides_hub_v5';
const SALES_SESSION_KEY = 'waterlase_sales_session_v5';
const ADMIN_SESSION_KEY = 'waterlase_admin_pw_v5';
const WELCOME_DISMISSED_KEY = 'waterlase_hub_welcome_dismissed_v1';

const CATEGORY_META = [
  { key: '전체', short: '전체', ko: '12개 대표 라인업' },
  { key: '1. Hygiene Care – Inflammation Control', short: '1. Hygiene Care', ko: '위생 관리 · 염증 조절' },
  { key: '2. Soft Tissue Cutting', short: '2. Soft Tissue Cutting', ko: '연조직 절제' },
  { key: '3. Soft & Hard Tissue – Definitive Treatment', short: '3. Soft & Hard Tissue', ko: '연·경조직 확정 치료' },
  { key: '4. Esthetics', short: '4. Esthetics', ko: '심미 · 보존 수복' },
  { key: '5. Endodontics', short: '5. Endodontics', ko: '근관 치료' },
];

const TIP_FAMILY_CHIPS = ['전체', 'MZ6', 'MZ8', 'MZ10', 'MGG6', 'MG6', 'RFPT5', 'RFPT8', 'RFT2', 'RFT3', 'SFT8', 'MC3', 'MT4'];

function extractYoutubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) return match[2];
  const trimmed = url.trim();
  return trimmed.length === 11 ? trimmed : null;
}

function applySiteConfig(config) {
  const protoHidden = config?.protocolHidden || {};
  const guideHidden = config?.guideHidden || {};
  const ytOverrides = config?.youtubeOverrides || {};
  const nasOverrides = config?.nasUrlOverrides || {};
  const customProtos = Array.isArray(config?.customProtocols) ? config.customProtocols : [];

  const mergedProtos = [...customProtos, ...PUBLIC_PROTOCOLS].map((p) => ({
    ...p,
    hidden: Object.prototype.hasOwnProperty.call(protoHidden, p.id) ? Boolean(protoHidden[p.id]) : Boolean(p.hidden),
    youtubeId: Object.prototype.hasOwnProperty.call(ytOverrides, p.id) ? ytOverrides[p.id] : p.youtubeId,
    nasUrl: Object.prototype.hasOwnProperty.call(nasOverrides, p.id) ? nasOverrides[p.id] : p.nasUrl,
  }));

  const mergedGuides = PUBLIC_GUIDES.map((g) => ({
    ...g,
    hidden: Object.prototype.hasOwnProperty.call(guideHidden, g.id) ? Boolean(guideHidden[g.id]) : Boolean(g.hidden),
  }));

  return { protocols: mergedProtos, guides: mergedGuides };
}

function buildSiteConfigPayload(protocols, guides) {
  const defaultProtoMap = new Map(PUBLIC_PROTOCOLS.map((p) => [p.id, p]));
  const protocolHidden = {};
  const youtubeOverrides = {};
  const nasUrlOverrides = {};
  const customProtocols = [];

  for (const p of protocols) {
    const def = defaultProtoMap.get(p.id);
    if (!def) {
      customProtocols.push(p);
      if (p.hidden) protocolHidden[p.id] = true;
    } else {
      if (Boolean(p.hidden) !== Boolean(def.hidden)) {
        protocolHidden[p.id] = Boolean(p.hidden);
      }
      if ((p.youtubeId || null) !== (def.youtubeId || null)) {
        youtubeOverrides[p.id] = p.youtubeId || null;
      }
      if ((p.nasUrl || null) !== (def.nasUrl || null)) {
        nasUrlOverrides[p.id] = p.nasUrl || null;
      }
    }
  }

  const defaultGuideMap = new Map(PUBLIC_GUIDES.map((g) => [g.id, g]));
  const guideHidden = {};
  for (const g of guides) {
    const def = defaultGuideMap.get(g.id);
    if (!def || Boolean(g.hidden) !== Boolean(def.hidden)) {
      guideHidden[g.id] = Boolean(g.hidden);
    }
  }

  return { protocolHidden, guideHidden, youtubeOverrides, nasUrlOverrides, customProtocols };
}

function getTipImageSrc(tip) {
  if (!tip) return '';
  if (IS_OFFLINE && TIP_IMAGE_CACHE && TIP_IMAGE_CACHE[tip.id]) {
    return TIP_IMAGE_CACHE[tip.id];
  }
  return tip.img || makeTipFallbackSvg(tip);
}

function getCurrentRoute() {
  if (IS_OFFLINE_CLIENT) return 'public';
  if (IS_OFFLINE_SALES) return window.location.hash === '#/public' ? 'public' : 'sales';
  const p = window.location.pathname;
  const h = window.location.hash;
  if (p === '/admin' || p.startsWith('/admin/') || h === '#/admin') return 'admin';
  if (p === '/sales' || p.startsWith('/sales/') || h === '#/sales') return 'sales';
  return 'public';
}

function getInitialDeepLinkProtocolId() {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('p');
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  const exact = PUBLIC_PROTOCOLS.find((p) => p.id.toLowerCase() === key);
  if (exact) return exact.id;
  const byLineup = PUBLIC_PROTOCOLS.find((p) => (p.lineupId || '').toLowerCase() === key);
  return byLineup ? byLineup.id : null;
}

export default function App() {
  const [route, setRoute] = useState(() => getCurrentRoute());

  const [baseProtocols, setBaseProtocols] = useState(() => {
    if (IS_OFFLINE) return PUBLIC_PROTOCOLS;
    try {
      const saved = localStorage.getItem(PROTO_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return PUBLIC_PROTOCOLS;
  });

  const [baseGuides, setBaseGuides] = useState(() => {
    if (IS_OFFLINE) return PUBLIC_GUIDES;
    try {
      const saved = localStorage.getItem(GUIDE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return PUBLIC_GUIDES;
  });

  const [salesSession, setSalesSession] = useState(() => {
    if (IS_OFFLINE_CLIENT) return null;
    if (IS_OFFLINE_SALES) {
      return { user: { userId: 'offline', name: '사내 영업', team: '오프라인' }, overlay: OFFLINE_SALES_OVERLAY };
    }
    try {
      const saved = localStorage.getItem(SALES_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [adminPassword, setAdminPassword] = useState(() => {
    if (IS_OFFLINE) return '';
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [configSync, setConfigSync] = useState({ state: 'idle', message: '' });

  // Auto-refresh salesOverlay for already-logged-in sales reps so updates apply without re-login
  useEffect(() => {
    const uid = salesSession?.user?.userId;
    if (IS_OFFLINE || !uid) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/sales-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'refresh', userId: uid }),
        });
        if (!res.ok || cancelled) return;
        const fresh = await res.json();
        if (cancelled || !fresh?.overlay) return;
        setSalesSession(fresh);
        try { localStorage.setItem(SALES_SESSION_KEY, JSON.stringify(fresh)); } catch { /* ignore */ }
      } catch { /* keep cached session if offline */ }
    })();
    return () => { cancelled = true; };
  }, [salesSession?.user?.userId]);

  useEffect(() => {
    if (IS_OFFLINE) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/site-config');
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.tableMissing) {
          setConfigSync({ state: 'error', message: 'Supabase에 site_settings 테이블이 아직 없습니다.' });
          return;
        }
        if (data.config) {
          const merged = applySiteConfig(data.config);
          setBaseProtocols(merged.protocols);
          setBaseGuides(merged.guides);
        }
      } catch {
        // Offline or network issue: keep local cache
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const persistSiteConfig = useCallback(async (nextProtocols, nextGuides) => {
    if (IS_OFFLINE || !adminPassword) return;
    setConfigSync({ state: 'saving', message: '서버에 저장 중...' });
    try {
      const res = await fetch('/api/site-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminPassword,
          config: buildSiteConfigPayload(nextProtocols, nextGuides),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConfigSync({ state: 'error', message: data.error || '서버 저장 실패' });
        return;
      }
      setConfigSync({ state: 'saved', message: '전체 사용자 화면에 실시간 반영됨 ✓' });
    } catch {
      setConfigSync({ state: 'error', message: '서버 연결 실패 (네트워크 확인)' });
    }
  }, [adminPassword]);

  const [activeProtocolId, setActiveProtocolId] = useState(() => getInitialDeepLinkProtocolId());

  useEffect(() => {
    const syncRoute = () => {
      setRoute(getCurrentRoute());
      setActiveProtocolId(getInitialDeepLinkProtocolId());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Keep browser URL synced with ?p=<protocolId> on public dentist hub for instant sharing/QR
  useEffect(() => {
    if (IS_OFFLINE || route !== 'public') return;
    const url = new URL(window.location.href);
    if (activeProtocolId) {
      if (url.searchParams.get('p') !== activeProtocolId) {
        url.searchParams.set('p', activeProtocolId);
        window.history.replaceState({}, '', `${url.pathname}?${url.searchParams.toString()}`);
      }
    } else if (url.searchParams.has('p')) {
      url.searchParams.delete('p');
      const qs = url.searchParams.toString();
      window.history.replaceState({}, '', qs ? `${url.pathname}?${qs}` : url.pathname);
    }
  }, [activeProtocolId, route]);

  useEffect(() => {
    if (IS_OFFLINE) return;
    try { localStorage.setItem(PROTO_STORAGE_KEY, JSON.stringify(baseProtocols)); } catch { /* ignore */ }
  }, [baseProtocols]);

  useEffect(() => {
    if (IS_OFFLINE) return;
    try { localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(baseGuides)); } catch { /* ignore */ }
  }, [baseGuides]);

  const navigateTo = (target) => {
    if (IS_OFFLINE_SALES) {
      window.location.hash = target === 'public' ? '#/public' : '#/sales';
      setRoute(target === 'public' ? 'public' : 'sales');
      return;
    }
    const nextPath = target === 'admin' ? '/admin' : target === 'sales' ? '/sales' : '/';
    window.history.pushState({}, '', nextPath);
    setRoute(target);
  };

  // Public Dentist Hub states
  const [activeTab, setActiveTab] = useState('protocols'); // 'protocols' | 'guides' | 'tips'
  const [viewMode, setViewMode] = useState('lineup'); // 'lineup' | 'video' | 'all'
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [guideFilter, setGuideFilter] = useState('all'); // 'all' | 'user_guide' | 'interview'
  const [searchQuery, setSearchQuery] = useState('');
  const [tipScope, setTipScope] = useState('waterlase');
  const [tipFamily, setTipFamily] = useState('전체');

  const [activeGuide, setActiveGuide] = useState(null);
  const [activeBrochure, setActiveBrochure] = useState(null);
  const [activeTip, setActiveTip] = useState(null);
  const [settingPreviewProto, setSettingPreviewProto] = useState(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return localStorage.getItem(WELCOME_DISMISSED_KEY) !== '1'; } catch { return true; }
  });

  // Public visible datasets (filter out any items hidden via /admin)
  const visibleProtocols = useMemo(() => baseProtocols.filter((p) => !p.hidden), [baseProtocols]);
  const visibleGuides = useMemo(() => baseGuides.filter((g) => !g.hidden), [baseGuides]);

  const filteredFlatProtocols = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProtocols.filter((item) => {
      if (selectedCategory !== '전체' && item.category !== selectedCategory) return false;
      if (viewMode === 'video' && !item.youtubeId) return false;
      if (!q) return true;
      const hay = [item.title, item.koTitle, item.summary, item.tip, item.subGroup, item.indication]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [visibleProtocols, selectedCategory, viewMode, searchQuery]);

  const lineupCards = useMemo(() => {
    return LINEUPS.filter((l) => selectedCategory === '전체' || l.category === selectedCategory)
      .map((lineup) => {
        const items = visibleProtocols.filter((p) => p.lineupId === lineup.id);
        const videoItems = items.filter((p) => p.youtubeId);
        const primary = videoItems[0] || items.find((p) => p.isPrimary) || items[0] || null;
        const presetThumb = items.find((p) => p.presetImage)?.presetImage || null;
        const brochureCount = new Set(items.flatMap((p) => p.brochureIds || [])).size;
        const tipSet = new Set();
        items.forEach((p) => (p.tips || []).forEach((t) => tipSet.add(t)));
        return { lineup, items, videoItems, primary, presetThumb, brochureCount, tips: Array.from(tipSet).slice(0, 4) };
      })
      .filter((c) => c.items.length > 0);
  }, [visibleProtocols, selectedCategory]);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleGuides.filter((g) => {
      if (guideFilter !== 'all' && guideFilter !== 'brochures' && g.group !== guideFilter) return false;
      if (!q) return true;
      return `${g.title} ${g.subtitle} ${g.model} ${g.lang}`.toLowerCase().includes(q);
    });
  }, [visibleGuides, guideFilter, searchQuery]);

  const filteredBrochures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return BROCHURES;
    return BROCHURES.filter((b) =>
      `${b.title} ${b.enTitle} ${b.subtitle} ${b.category}`.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredTips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PUBLIC_TIPS.filter((t) => {
      if (tipScope === 'waterlase' && !t.isWaterlase) return false;
      if (tipFamily !== '전체' && !t.tipCodes.includes(tipFamily)) return false;
      if (!q) return true;
      return `${t.fullTitle} ${t.compat} ${t.tipCodes.join(' ')} ${t.plainDesc}`.toLowerCase().includes(q);
    });
  }, [tipScope, tipFamily, searchQuery]);

  const activeProtocol = useMemo(
    () => (activeProtocolId ? visibleProtocols.find((p) => p.id === activeProtocolId) || null : null),
    [activeProtocolId, visibleProtocols]
  );

  const activeSiblings = useMemo(
    () => (activeProtocol ? visibleProtocols.filter((p) => p.lineupId === activeProtocol.lineupId) : []),
    [activeProtocol, visibleProtocols]
  );

  const navList = filteredFlatProtocols.length > 0 ? filteredFlatProtocols : visibleProtocols;
  const activeProtocolIndex = activeProtocolId ? navList.findIndex((p) => p.id === activeProtocolId) : -1;

  const handleSelectTipByCode = useCallback((rawCode) => {
    const code = String(rawCode).trim().toUpperCase();
    const wl = PUBLIC_TIPS.filter((t) => t.isWaterlase && t.tipCodes.includes(code));
    const matches = wl.length > 0 ? wl : PUBLIC_TIPS.filter((t) => t.tipCodes.includes(code) || t.fullTitle.toUpperCase().includes(code));
    if (matches.length > 0) setActiveTip(matches[0]);
  }, []);

  const tipRelatedVariants = useMemo(() => {
    if (!activeTip?.tipCodes?.length) return [];
    const primaryCode = activeTip.tipCodes[0];
    return PUBLIC_TIPS.filter((t) => t.tipCodes.includes(primaryCode) && (t.isWaterlase === activeTip.isWaterlase || activeTip.isWaterlase));
  }, [activeTip]);

  const tipRelatedProtocols = useMemo(() => {
    if (!activeTip?.tipCodes?.length) return [];
    return visibleProtocols.filter((p) => {
      const pTips = (p.tips || []).map((x) => x.toUpperCase());
      return activeTip.tipCodes.some((c) => pTips.includes(c));
    });
  }, [activeTip, visibleProtocols]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (isHelpOpen) { setIsHelpOpen(false); return; }
        if (activeTip) { setActiveTip(null); return; }
        if (activeGuide) { setActiveGuide(null); return; }
        if (activeProtocolId) { setActiveProtocolId(null); return; }
      }
      if (activeProtocolId && !activeTip && !activeGuide && !isHelpOpen && navList.length > 1) {
        if (e.key === 'ArrowRight' && !e.target.matches('input,textarea')) {
          setActiveProtocolId(navList[(activeProtocolIndex + 1 + navList.length) % navList.length].id);
        }
        if (e.key === 'ArrowLeft' && !e.target.matches('input,textarea')) {
          setActiveProtocolId(navList[(activeProtocolIndex - 1 + navList.length) % navList.length].id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isHelpOpen, activeTip, activeGuide, activeProtocolId, activeProtocolIndex, navList]);

  // Route 1: Dedicated Domestic Sales Portal (/sales)
  if (!IS_OFFLINE_CLIENT && route === 'sales') {
    return (
      <SalesPage
        protocols={visibleProtocols}
        guides={visibleGuides}
        tips={PUBLIC_TIPS}
        getTipImageSrc={getTipImageSrc}
        salesSession={salesSession}
        isOfflineSales={IS_OFFLINE_SALES}
        onLoginSuccess={(data) => {
          setSalesSession(data);
          try { localStorage.setItem(SALES_SESSION_KEY, JSON.stringify(data)); } catch { /* ignore */ }
        }}
        onLogout={() => {
          setSalesSession(null);
          try { localStorage.removeItem(SALES_SESSION_KEY); } catch { /* ignore */ }
        }}
        onGoPublic={() => navigateTo('public')}
      />
    );
  }

  // Route 2: Dedicated Admin Console (/admin)
  if (!IS_OFFLINE && route === 'admin') {
    return (
      <AdminPage
        protocols={baseProtocols}
        guides={baseGuides}
        lineups={LINEUPS}
        adminPassword={adminPassword}
        onLoginSuccess={(pw) => {
          setAdminPassword(pw);
          try { sessionStorage.setItem(ADMIN_SESSION_KEY, pw); } catch { /* ignore */ }
        }}
        onLogout={() => {
          setAdminPassword('');
          try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch { /* ignore */ }
        }}
        configSync={configSync}
        onToggleProtocolHidden={(id) => {
          const next = baseProtocols.map((p) => (p.id === id ? { ...p, hidden: !p.hidden } : p));
          setBaseProtocols(next);
          persistSiteConfig(next, baseGuides);
        }}
        onToggleGuideHidden={(id) => {
          const next = baseGuides.map((g) => (g.id === id ? { ...g, hidden: !g.hidden } : g));
          setBaseGuides(next);
          persistSiteConfig(baseProtocols, next);
        }}
        onUpdateProtocolYoutube={(id, rawUrl) => {
          const ytId = extractYoutubeId(rawUrl);
          const next = baseProtocols.map((p) => (p.id === id ? { ...p, youtubeId: ytId } : p));
          setBaseProtocols(next);
          persistSiteConfig(next, baseGuides);
        }}
        onUpdateProtocolNasUrl={(id, rawUrl) => {
          const cleanUrl = String(rawUrl || '').trim() || null;
          const next = baseProtocols.map((p) => (p.id === id ? { ...p, nasUrl: cleanUrl } : p));
          setBaseProtocols(next);
          persistSiteConfig(next, baseGuides);
        }}
        onAddProtocol={(form) => {
          const lineup = LINEUPS.find((l) => l.id === form.lineupId) || LINEUPS[0];
          const ytId = extractYoutubeId(form.youtubeId);
          const parsedTips = form.tip.split(/[/,\s]+/).map((s) => s.trim()).filter(Boolean);
          const entry = {
            id: 'proto-' + Date.now(),
            sourceId: 'custom',
            lineupId: lineup.id,
            isPrimary: false,
            title: form.title.trim(),
            koTitle: form.koTitle.trim(),
            category: lineup.category,
            subGroup: lineup.title,
            model: 'Waterlase iPlus',
            youtubeId: ytId,
            tips: parsedTips,
            tip: form.tip || 'MZ6',
            power: form.power || '1.5W / 30Hz',
            waterAir: form.waterAir || 'Water 40% / Air 40%',
            summary: form.summary || '임상 프로토콜 세팅 가이드',
            headline: form.summary || form.title,
            indication: '장비 사용설명서 기준 확인',
            points: [
              { label: 'Step 1', text: '시술 부위 준비 및 평가' },
              { label: 'Step 2', text: '권장 파라미터 세팅 후 시술 적용' },
              { label: 'Step 3', text: '최종 확인 및 사후 처치' },
            ],
            protocolRows: [{ step: '대표 세팅', power: form.power || '1.5W', hz: '장비 기준', tip: parsedTips[0] || 'MZ6', note: form.waterAir || '' }],
            protocolNote: '장비 화면 값을 최종 기준으로 확인하세요.',
            hidden: false,
          };
          const next = [entry, ...baseProtocols];
          setBaseProtocols(next);
          persistSiteConfig(next, baseGuides);
        }}
        onResetDefaults={() => {
          if (window.confirm('노출·영상 변경사항을 기본값으로 되돌리고 전체 서버에 반영할까요?')) {
            setBaseProtocols(PUBLIC_PROTOCOLS);
            setBaseGuides(PUBLIC_GUIDES);
            persistSiteConfig(PUBLIC_PROTOCOLS, PUBLIC_GUIDES);
          }
        }}
        onGoPublic={() => navigateTo('public')}
        onGoSales={() => navigateTo('sales')}
      />
    );
  }

  const handleCopyParams = (item, e) => {
    if (e) e.stopPropagation();
    setSettingPreviewProto(item);
  };

  const handleDismissWelcome = () => {
    setShowWelcome(false);
    try { localStorage.setItem(WELCOME_DISMISSED_KEY, '1'); } catch { /* ignore */ }
  };

  const videoCount = visibleProtocols.filter((p) => p.youtubeId).length;
  const waterlaseTipCount = PUBLIC_TIPS.filter((t) => t.isWaterlase).length;
  const isSearching = searchQuery.trim().length > 0;
  const effectiveFlatView = isSearching || viewMode !== 'lineup';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Clean Public Header (ZERO admin/sales buttons!) */}
      <header className="hub-header">
        <div style={{ maxWidth: '1560px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #0ea5e9, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)' }}>
                <Activity size={20} color="#fff" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                  Waterlase Clinical Hub
                </h1>
                <p style={{ margin: '1px 0 0 0', fontSize: '0.74rem', color: '#8da0bc' }}>
                  워터레이저 임상 프로토콜 · 사용 가이드 · 팁 아카이브
                </p>
              </div>
            </div>

            <div className="hub-main-tabs">
              <button
                onClick={() => setActiveTab('protocols')}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'protocols' ? '#0284c7' : 'transparent', color: activeTab === 'protocols' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <BookOpen size={14} /> 임상 프로토콜 <span style={{ opacity: 0.85, fontSize: '0.74rem' }}>({visibleProtocols.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('guides')}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'guides' ? '#2563eb' : 'transparent', color: activeTab === 'guides' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <Video size={14} /> 가이드·인터뷰 <span style={{ opacity: 0.85, fontSize: '0.74rem' }}>({visibleGuides.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('tips')}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '7px', border: 'none', backgroundColor: activeTab === 'tips' ? '#0d9488' : 'transparent', color: activeTab === 'tips' ? '#fff' : '#94a3b8', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <Wrench size={14} /> 팁 가이드 <span style={{ opacity: 0.85, fontSize: '0.74rem' }}>({waterlaseTipCount})</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
            <div className="hub-search-wrap" style={{ position: 'relative', width: '220px' }}>
              <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="search"
                placeholder={activeTab === 'tips' ? '팁 코드, 직경, SKU 검색...' : '술식, 팁(MZ6·RFPT5), 가이드 검색...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '8px', border: '1px solid #2b3e5c', backgroundColor: '#131e33', color: '#f8fafc', fontSize: '0.82rem', outline: 'none' }}
              />
            </div>

            <button
              onClick={() => setIsHelpOpen(true)}
              title="1분 사용법 보기"
              style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#131e33', color: '#cbd5e1', border: '1px solid #2e4263', padding: '7px 10px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              <HelpCircle size={14} color="#38bdf8" /> 사용법
            </button>

            {!IS_OFFLINE && (
              <a
                href={WEBHARD_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="메가젠 웹하드(NAS) 자료실 새 창 열기"
                aria-label="메가젠 웹하드(NAS) 자료실 새 창 열기"
                style={{ display: 'flex', alignItems: 'center', gap: '5px', backgroundColor: '#1b2942', color: '#38bdf8', border: '1px solid #0284c7', padding: '7px 11px', borderRadius: '8px', textDecoration: 'none', fontWeight: 600, fontSize: '0.8rem', whiteSpace: 'nowrap' }}
              >
                <FolderDown size={14} /> NAS 자료실 ↗
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="hub-main" style={{ flex: 1, maxWidth: '1560px', width: '100%', margin: '0 auto', padding: '18px 24px 48px' }}>
        {showWelcome && activeTab === 'protocols' && (
          <div style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(56, 189, 248, 0.28)', borderRadius: '12px', padding: '10px 14px', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.5 }}>
            <div>
              <strong style={{ color: '#38bdf8' }}>처음 오셨나요? </strong>
              5대 카테고리에서 카드를 누르면 <strong>임상 영상·단계별 세팅·임상 포인트</strong>가 열리고, 민트색{' '}
              <span style={{ color: '#2dd4bf', fontWeight: 700 }}>팁 배지(MZ6 ↗)</span>를 누르면 팁 사진과 사양을 바로 볼 수 있습니다.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button onClick={() => setIsHelpOpen(true)} style={{ padding: '4px 10px', borderRadius: '7px', border: '1px solid rgba(56,189,248,0.45)', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                1분 사용법
              </button>
              <button onClick={handleDismissWelcome} style={{ padding: '4px 8px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.76rem', cursor: 'pointer' }}>
                닫기
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: Clinical Protocols */}
        {activeTab === 'protocols' && (
          <>
            <div className="hub-categories">
              {CATEGORY_META.map((cat) => {
                const active = selectedCategory === cat.key;
                const lineupCnt = cat.key === '전체' ? LINEUPS.length : LINEUPS.filter((l) => l.category === cat.key).length;
                const protoCnt = cat.key === '전체' ? visibleProtocols.length : visibleProtocols.filter((p) => p.category === cat.key).length;
                return (
                  <button
                    key={cat.key}
                    className="hub-cat-btn"
                    onClick={() => setSelectedCategory(cat.key)}
                    style={{ border: active ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: active ? 'rgba(2, 132, 199, 0.2)' : '#131e33', color: active ? '#f8fafc' : '#cbd5e1' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: active ? '#38bdf8' : '#f1f5f9' }}>{cat.short}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '999px', backgroundColor: active ? '#0284c7' : '#1e2f4d', color: active ? '#fff' : '#94a3b8' }}>
                        {viewMode === 'lineup' && !isSearching ? lineupCnt : protoCnt}
                      </span>
                    </div>
                    <span className="hub-cat-ko" style={{ fontSize: '0.73rem', color: active ? '#bae6fd' : '#8da0bc' }}>{cat.ko}</span>
                  </button>
                );
              })}
            </div>

            {isSearching && (
              <div style={{ backgroundColor: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.35)', borderRadius: '10px', padding: '9px 14px', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', fontSize: '0.82rem' }}>
                <div>
                  <strong style={{ color: '#38bdf8' }}>‘{searchQuery.trim()}’</strong> 검색 결과 <strong>{filteredFlatProtocols.length}건</strong>
                </div>
                <button onClick={() => setSearchQuery('')} style={{ padding: '4px 10px', borderRadius: '7px', border: '1px solid rgba(56,189,248,0.45)', backgroundColor: '#131e33', color: '#38bdf8', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                  검색 지우기 · 대표 라인업으로 복귀
                </button>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'lineup', label: `대표 라인업 (${lineupCards.length})` },
                  { id: 'video', label: `🎬 한국어 영상만 (${videoCount})` },
                  { id: 'all', label: `전체 세부 술식 (${visibleProtocols.length})` },
                ].map((f) => {
                  const active = !isSearching && viewMode === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => { setSearchQuery(''); setViewMode(f.id); }}
                      style={{ padding: '6px 13px', borderRadius: '999px', border: active ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: active ? 'rgba(56,189,248,0.16)' : '#131e33', color: active ? '#38bdf8' : '#94a3b8', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: '0.79rem', color: '#8da0bc' }}>
                {!effectiveFlatView
                  ? `5개 카테고리 · ${lineupCards.length}개 대표 라인업 (공식 임상 영상 ${videoCount}편 연결)`
                  : `표시 중 ${filteredFlatProtocols.length}개 세부 프로토콜`}
              </div>
            </div>

            {!effectiveFlatView ? (
              <div className="hub-lineup-grid">
                {lineupCards.map(({ lineup, items, videoItems, primary, presetThumb, brochureCount, tips }) => (
                  <div
                    key={lineup.id}
                    className="hub-card"
                    onClick={() => primary && setActiveProtocolId(primary.id)}
                    style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: primary ? 'pointer' : 'default' }}
                  >
                    <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#091122', overflow: 'hidden' }}>
                      {videoItems.length > 0 ? (
                        <>
                          <img src={`https://img.youtube.com/vi/${videoItems[0].youtubeId}/hqdefault.jpg`} alt={lineup.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }} />
                          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.4) 0%, transparent 45%, rgba(11,18,32,0.88) 100%)' }} />
                          <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(2, 132, 199, 0.92)', color: '#fff', fontSize: '0.71rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Film size={12} /> 한국어 임상 영상 {videoItems.length > 1 ? `${videoItems.length}편` : ''}
                          </span>
                          <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(11, 18, 32, 0.85)', border: '1px solid #2b3e5c', color: '#cbd5e1', fontSize: '0.69rem', fontWeight: 700, padding: '3px 8px', borderRadius: '999px' }}>
                            프로토콜 {items.length}건{!IS_OFFLINE && brochureCount > 0 ? ` · 브로셔 ${brochureCount}` : ''}
                          </span>
                          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ width: '50px', height: '50px', borderRadius: '50%', backgroundColor: 'rgba(14, 165, 233, 0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(0,0,0,0.5)' }}>
                              <Play size={22} color="#fff" fill="#fff" style={{ marginLeft: '3px' }} />
                            </div>
                          </div>
                        </>
                      ) : presetThumb && !IS_OFFLINE ? (
                        <>
                          <img src={presetThumb} alt={`${lineup.title} iPlus 장비 프리셋`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.92 }} />
                          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.45) 0%, transparent 48%, rgba(11,18,32,0.9) 100%)' }} />
                          <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(15, 118, 110, 0.92)', color: '#fff', fontSize: '0.71rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px' }}>
                            🖥️ iPlus 장비 프리셋
                          </span>
                          <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(11, 18, 32, 0.85)', border: '1px solid #2b3e5c', color: '#cbd5e1', fontSize: '0.69rem', fontWeight: 700, padding: '3px 8px', borderRadius: '999px' }}>
                            프로토콜 {items.length}건{brochureCount > 0 ? ` · 브로셔 ${brochureCount}` : ''}
                          </span>
                          {primary && (
                            <div style={{ position: 'absolute', left: '10px', right: '10px', bottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', backgroundColor: 'rgba(11,18,32,0.78)', border: '1px solid rgba(56,189,248,0.28)', borderRadius: '8px', padding: '6px 10px', fontSize: '0.74rem' }}>
                              <span style={{ color: '#38bdf8', fontWeight: 800 }}>{primary.power}</span>
                              <span style={{ color: '#cbd5e1', fontWeight: 600 }}>{primary.waterAir}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #13254b 0%, #0d1930 60%, #0f2537 100%)', padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.14)', border: '1px solid rgba(56,189,248,0.3)', padding: '3px 9px', borderRadius: '6px' }}>
                              📋 임상 프로토콜 가이드
                            </span>
                            <span style={{ fontSize: '0.69rem', fontWeight: 700, color: '#cbd5e1', backgroundColor: 'rgba(11,18,32,0.75)', border: '1px solid #2b3e5c', padding: '3px 8px', borderRadius: '999px' }}>
                              프로토콜 {items.length}건
                            </span>
                          </div>
                          {primary && (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', backgroundColor: 'rgba(11,18,32,0.6)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '10px', padding: '10px 12px' }}>
                              <div>
                                <div style={{ fontSize: '0.68rem', color: '#8da0bc', marginBottom: '2px' }}>대표 출력 / Hz</div>
                                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#38bdf8' }}>{primary.power}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.68rem', color: '#8da0bc', marginBottom: '2px' }}>Air / Water</div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0' }}>{primary.waterAir}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div style={{ padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div>
                        <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#38bdf8', marginBottom: '3px' }}>{lineup.category}</div>
                        <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.3 }}>{lineup.title}</h3>
                        <div style={{ fontSize: '0.79rem', color: '#8da0bc', marginTop: '3px' }}>{lineup.ko}</div>
                      </div>

                      {items.length > 1 ? (
                        <div style={{ backgroundColor: '#0e1729', border: '1px solid #1e2d47', borderRadius: '10px', padding: '10px 11px' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', marginBottom: '7px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Layers size={12} color="#38bdf8" /> 연결된 세부 프로토콜 ({items.length})
                          </div>
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            {items.map((sub) => (
                              <button
                                key={sub.id}
                                onClick={(e) => { e.stopPropagation(); setActiveProtocolId(sub.id); }}
                                style={{ fontSize: '0.73rem', fontWeight: sub.youtubeId ? 700 : 500, padding: '4px 8px', borderRadius: '7px', border: sub.youtubeId ? '1px solid rgba(56,189,248,0.45)' : '1px solid #263959', backgroundColor: sub.youtubeId ? 'rgba(56,189,248,0.14)' : '#15233b', color: sub.youtubeId ? '#38bdf8' : '#cbd5e1', cursor: 'pointer' }}
                              >
                                {sub.youtubeId ? '🎬 ' : ''}{sub.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        primary && (
                          <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.55, color: '#cbd5e1', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {primary.summary}
                          </p>
                        )
                      )}

                      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '4px' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {tips.map((tCode) => (
                            <button key={tCode} onClick={(e) => { e.stopPropagation(); handleSelectTipByCode(tCode); }} title={`${tCode} 팁 사진·사양 보기`} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(45, 212, 191, 0.12)', border: '1px solid rgba(45, 212, 191, 0.32)', color: '#2dd4bf', cursor: 'pointer' }}>
                              {tCode} ↗
                            </button>
                          ))}
                        </div>
                        {primary && (
                          <button onClick={(e) => handleCopyParams(primary, e)} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.73rem', fontWeight: 600, padding: '5px 9px', borderRadius: '7px', border: '1px solid #2b3e5c', backgroundColor: copiedId === primary.id ? 'rgba(34,197,94,0.2)' : '#1b2942', color: copiedId === primary.id ? '#4ade80' : '#cbd5e1', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            {copiedId === primary.id ? <Check size={12} /> : <Copy size={12} />}
                            {copiedId === primary.id ? '복사됨' : '세팅 복사'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredFlatProtocols.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '72px 20px', color: '#8da0bc', backgroundColor: '#131e33', borderRadius: '16px', border: '1px solid #24344f' }}>
                조건에 맞는 임상 프로토콜이 없습니다.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '18px' }}>
                {filteredFlatProtocols.map((item) => (
                  <div key={item.id} className="hub-card" onClick={() => setActiveProtocolId(item.id)} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                    {item.youtubeId ? (
                      <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#070d19', overflow: 'hidden' }}>
                        <img src={`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }} />
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.35) 0%, transparent 45%, rgba(11,18,32,0.85) 100%)' }} />
                        <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(2, 132, 199, 0.9)', color: '#fff', fontSize: '0.72rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Film size={12} /> 임상 영상
                        </span>
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'rgba(14, 165, 233, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Play size={20} color="#fff" fill="#fff" style={{ marginLeft: '3px' }} />
                          </div>
                        </div>
                      </div>
                    ) : item.presetImage && !IS_OFFLINE ? (
                      <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#070d19', overflow: 'hidden' }}>
                        <img src={item.presetImage} alt={`${item.title} iPlus 프리셋`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.92 }} />
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.38) 0%, transparent 50%, rgba(11,18,32,0.82) 100%)' }} />
                        <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(15, 118, 110, 0.9)', color: '#fff', fontSize: '0.71rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px' }}>
                          🖥️ iPlus 장비 프리셋
                        </span>
                      </div>
                    ) : (
                      <div style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #172742, #111c30)', borderBottom: '1px solid #22334f' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8' }}>📋 프로토콜 가이드</span>
                      </div>
                    )}

                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8' }}>{item.subGroup || item.category}</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.3 }}>{item.title}</h3>
                        {item.koTitle && <div style={{ fontSize: '0.79rem', color: '#8da0bc', marginTop: '3px' }}>{item.koTitle}</div>}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.55, color: '#cbd5e1', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.summary}</p>
                      <div style={{ marginTop: 'auto', backgroundColor: '#0e1729', border: '1px solid #1e2d47', borderRadius: '10px', padding: '9px 11px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.75rem' }}>
                        <div><div style={{ color: '#64748b', marginBottom: '2px' }}>대표 출력</div><div style={{ color: '#38bdf8', fontWeight: 700 }}>{item.power}</div></div>
                        <div><div style={{ color: '#64748b', marginBottom: '2px' }}>Air / Water</div><div style={{ color: '#e2e8f0', fontWeight: 600 }}>{item.waterAir}</div></div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '4px' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {(item.tips?.length ? item.tips.slice(0, 4) : ['iPlus 프리셋']).map((tCode) =>
                            tCode === 'iPlus 프리셋' ? (
                              <span key={tCode} style={{ fontSize: '0.72rem', padding: '3px 7px', borderRadius: '6px', backgroundColor: '#1b2942', color: '#94a3b8' }}>{tCode}</span>
                            ) : (
                              <button key={tCode} onClick={(e) => { e.stopPropagation(); handleSelectTipByCode(tCode); }} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(45, 212, 191, 0.12)', border: '1px solid rgba(45, 212, 191, 0.32)', color: '#2dd4bf', cursor: 'pointer' }}>
                                {tCode} ↗
                              </button>
                            )
                          )}
                        </div>
                        <button onClick={(e) => handleCopyParams(item, e)} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 600, padding: '5px 9px', borderRadius: '7px', border: '1px solid #2b3e5c', backgroundColor: copiedId === item.id ? 'rgba(34,197,94,0.2)' : '#1b2942', color: copiedId === item.id ? '#4ade80' : '#cbd5e1', cursor: 'pointer' }}>
                          {copiedId === item.id ? <Check size={12} /> : <Copy size={12} />}
                          {copiedId === item.id ? '복사됨' : '복사'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB 2: User Guides, Interviews & Protocol Brochures */}
        {activeTab === 'guides' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `전체 영상 (${visibleGuides.length})` },
                  ...(!IS_OFFLINE ? [{ id: 'brochures', label: `📄 프로토콜 브로셔 (${BROCHURES.length}종)` }] : []),
                  { id: 'user_guide', label: `📘 장비 사용 가이드 (${visibleGuides.filter((g) => g.group === 'user_guide').length})` },
                  { id: 'interview', label: `🎤 유저 인터뷰 (${visibleGuides.filter((g) => g.group === 'interview').length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setGuideFilter(f.id)}
                    style={{ padding: '7px 14px', borderRadius: '999px', border: guideFilter === f.id ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: guideFilter === f.id ? 'rgba(56,189,248,0.16)' : '#131e33', color: guideFilter === f.id ? '#38bdf8' : '#94a3b8', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: '0.79rem', color: '#8da0bc' }}>
                {guideFilter === 'brochures' ? '카드 클릭 시 앞·뒷면 확대 및 이미지 저장 가능' : '메가젠임플란트 공식 YouTube (@megagenglobal) 연계'}
              </div>
            </div>

            {guideFilter === 'brochures' && !IS_OFFLINE ? (
              <div className="hub-lineup-grid">
                {filteredBrochures.map((b) => (
                  <div key={b.id} className="hub-card" onClick={() => setActiveBrochure({ brochure: b, side: 'front' })} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                    <div style={{ position: 'relative', aspectRatio: '16 / 10', backgroundColor: '#fff', overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' }}>
                      <img src={b.front} alt={`${b.title} 앞면`} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
                      <img src={b.back} alt={`${b.title} 뒷면`} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
                      <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(11,18,32,0.88)', color: '#38bdf8', fontSize: '0.7rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <FileImage size={12} /> 앞·뒷면 2장
                      </span>
                    </div>
                    <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                      <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700 }}>{b.category}</span>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.35 }}>{b.title}</h3>
                      <p style={{ margin: 0, fontSize: '0.79rem', color: '#8da0bc', lineHeight: 1.5 }}>{b.subtitle}</p>
                      <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 600 }}>클릭하여 확대 보기</span>
                        <a
                          href={b.front}
                          download={`${b.enTitle.replace(/[^a-z0-9]+/gi, '_')}_앞면.jpg`}
                          onClick={(e) => e.stopPropagation()}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 700, color: '#2dd4bf', textDecoration: 'none' }}
                        >
                          <Download size={13} /> 앞면 저장
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
            <div className="hub-lineup-grid">
              {filteredGuides.map((g) => (
                <div key={g.id} className="hub-card" onClick={() => setActiveGuide(g)} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                  <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#070d19', overflow: 'hidden' }}>
                    <img src={`https://img.youtube.com/vi/${g.youtubeId}/hqdefault.jpg`} alt={g.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.35) 0%, transparent 45%, rgba(11,18,32,0.85) 100%)' }} />
                    <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: g.group === 'user_guide' ? 'rgba(37,99,235,0.92)' : 'rgba(13,148,136,0.92)', color: '#fff', fontSize: '0.71rem', fontWeight: 700, padding: '3px 9px', borderRadius: '6px' }}>
                      {g.group === 'user_guide' ? '📘 사용 가이드' : '🎤 유저 인터뷰'}
                    </span>
                    <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(11,18,32,0.85)', color: '#cbd5e1', fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px' }}>
                      {g.lang} · {g.duration}
                    </span>
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: '50px', height: '50px', borderRadius: '50%', backgroundColor: 'rgba(14,165,233,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Play size={22} color="#fff" fill="#fff" style={{ marginLeft: '3px' }} />
                      </div>
                    </div>
                  </div>
                  <div style={{ padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700 }}>{g.model}</span>
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.35 }}>{g.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#8da0bc', lineHeight: 1.5 }}>{g.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
            )}
          </>
        )}

        {/* TAB 3: Tips Guide */}
        {activeTab === 'tips' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button onClick={() => setTipScope('waterlase')} style={{ padding: '8px 14px', borderRadius: '999px', border: tipScope === 'waterlase' ? '1px solid #2dd4bf' : '1px solid #24344f', backgroundColor: tipScope === 'waterlase' ? 'rgba(45,212,191,0.16)' : '#131e33', color: tipScope === 'waterlase' ? '#2dd4bf' : '#94a3b8', fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer' }}>
                  Waterlase iPlus · Express · MD ({waterlaseTipCount})
                </button>
                <button onClick={() => setTipScope('all')} style={{ padding: '8px 14px', borderRadius: '999px', border: tipScope === 'all' ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: tipScope === 'all' ? 'rgba(56,189,248,0.16)' : '#131e33', color: tipScope === 'all' ? '#38bdf8' : '#94a3b8', fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer' }}>
                  전체 BIOLASE 팁 ({PUBLIC_TIPS.length})
                </button>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#8da0bc' }}>표시 중 <strong style={{ color: '#f8fafc' }}>{filteredTips.length}</strong>개 팁</div>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '18px' }}>
              {TIP_FAMILY_CHIPS.map((code) => (
                <button key={code} onClick={() => setTipFamily(code)} style={{ padding: '5px 11px', borderRadius: '8px', border: tipFamily === code ? '1px solid #2dd4bf' : '1px solid #24344f', backgroundColor: tipFamily === code ? 'rgba(45,212,191,0.18)' : '#131e33', color: tipFamily === code ? '#2dd4bf' : '#cbd5e1', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                  {code}
                </button>
              ))}
            </div>

            <div className="hub-tips-grid">
              {filteredTips.map((tip) => (
                <div key={tip.id} className="hub-card" onClick={() => setActiveTip(tip)} style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                  <div style={{ backgroundColor: '#ffffff', padding: '14px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={getTipImageSrc(tip)}
                      alt={tip.name}
                      loading="lazy"
                      onError={(e) => {
                        if (!e.currentTarget.dataset.fallback) {
                          e.currentTarget.dataset.fallback = '1';
                          e.currentTarget.src = makeTipFallbackSvg(tip);
                        }
                      }}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  </div>
                  <div style={{ padding: '12px 13px', display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
                    <span style={{ fontSize: '0.71rem', color: '#2dd4bf', fontWeight: 700 }}>SKU {tip.sku}</span>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.35 }}>{tip.name}</div>
                    <div style={{ fontSize: '0.73rem', color: '#8da0bc', marginTop: 'auto' }}>{tip.compat}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #1e2d47', backgroundColor: '#0e1729', padding: '18px 24px', fontSize: '0.76rem', color: '#8da0bc', lineHeight: 1.65 }}>
        <div style={{ maxWidth: '1560px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <strong style={{ color: '#cbd5e1' }}>사용 전 확인 · </strong>
            설정값은 해당 술식의 가장 낮은 권장 출력에서 시작해 조직 반응을 보며 조정하며, 장비 화면 프리셋 값을 최종 기준으로 확인합니다. (BIOLASE WaterLase iPlus User Manual · REPAIR Protocol Guide)
          </div>
          <div style={{ color: '#64748b' }}>Waterlase Clinical Hub</div>
        </div>
      </footer>

      {/* Protocol Detail Modal (Public Dentist View) */}
      <ProtocolModal
        protocol={activeProtocol}
        siblingProtocols={activeSiblings}
        showSalesLayer={false}
        onClose={() => setActiveProtocolId(null)}
        onSwitchProtocol={(id) => setActiveProtocolId(id)}
        onPrev={() => {
          if (navList.length < 2) return;
          setActiveProtocolId(navList[(activeProtocolIndex - 1 + navList.length) % navList.length].id);
        }}
        onNext={() => {
          if (navList.length < 2) return;
          setActiveProtocolId(navList[(activeProtocolIndex + 1 + navList.length) % navList.length].id);
        }}
        onSelectTip={handleSelectTipByCode}
        onCopyParams={handleCopyParams}
        copiedParams={activeProtocol && copiedId === activeProtocol.id}
        onCopyMent={() => {}}
        copiedMent={false}
        isOffline={IS_OFFLINE}
      />

      {/* User Guide / Interview Video Modal */}
      {activeGuide && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setActiveGuide(null); }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.8)', backdropFilter: 'blur(6px)', zIndex: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div role="dialog" aria-modal="true" style={{ width: 'min(920px, 100%)', backgroundColor: '#111c30', border: '1px solid #2a3d5c', borderRadius: '18px', overflow: 'hidden' }}>
            <div style={{ background: '#13254b', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>{activeGuide.model} · {activeGuide.lang} · {activeGuide.duration}</div>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '1.08rem', fontWeight: 800, color: '#f8fafc' }}>{activeGuide.title}</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <a href={`https://youtu.be/${activeGuide.youtubeId}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.76rem', color: '#38bdf8', textDecoration: 'none', border: '1px solid rgba(56,189,248,0.4)', borderRadius: '7px', padding: '5px 9px', whiteSpace: 'nowrap' }}>
                  YouTube ↗
                </a>
                <button onClick={() => setActiveGuide(null)} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '6px 11px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                  <X size={15} /> 닫기
                </button>
              </div>
            </div>
            <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#000' }}>
              <iframe
                src={`https://www.youtube.com/embed/${activeGuide.youtubeId}?autoplay=1&rel=0`}
                title={activeGuide.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
              />
            </div>
            <div style={{ padding: '14px 18px', fontSize: '0.84rem', color: '#cbd5e1' }}>{activeGuide.subtitle}</div>
          </div>
        </div>
      )}

      {/* Tip Detail Modal */}
      <TipModal
        tip={activeTip}
        tipImageSrc={getTipImageSrc(activeTip)}
        relatedVariants={tipRelatedVariants}
        relatedProtocols={tipRelatedProtocols}
        showSalesLayer={false}
        onClose={() => setActiveTip(null)}
        onSwitchTip={(t) => setActiveTip(t)}
        onOpenProtocol={(p) => {
          setActiveTip(null);
          setActiveTab('protocols');
          setSelectedCategory('전체');
          setActiveProtocolId(p.id);
        }}
      />

      {isHelpOpen && <HelpModal showSalesLayer={false} onClose={() => setIsHelpOpen(false)} />}

      {activeBrochure && (
        <BrochureLightbox
          brochure={activeBrochure.brochure}
          initialSide={activeBrochure.side}
          onClose={() => setActiveBrochure(null)}
        />
      )}

      {settingPreviewProto && (
        <SettingPreviewModal
          protocol={settingPreviewProto}
          onClose={() => setSettingPreviewProto(null)}
          onCopied={(item) => {
            setCopiedId(item.id);
            setTimeout(() => setCopiedId(null), 2000);
          }}
        />
      )}
    </div>
  );
}
