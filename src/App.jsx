import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Play, Search, Plus, Trash2, Edit3, Activity,
  X, Copy, Check, Lock, LogOut, FolderDown, Sparkles, Loader2,
  Wrench, ShieldAlert, EyeOff, BookOpen, Film, RotateCcw, Tag,
  Layers, Download, HelpCircle
} from 'lucide-react';
import ProtocolModal from './components/ProtocolModal';
import TipModal from './components/TipModal';
import MemoModal from './components/MemoModal';
import HelpModal from './components/HelpModal';
import { makeTipFallbackSvg } from './utils/tipFallback';

import LINEUPS from './data/lineups.json';
import PUBLIC_PROTOCOLS from './data/clientProtocols.json';
import PUBLIC_TIPS from './data/clientTips.json';
import OFFLINE_SALES_OVERLAY from 'virtual:sales-overlay';
import TIP_IMAGE_CACHE from 'virtual:tip-image-cache';

const HUB_MODE = import.meta.env.VITE_HUB_MODE || 'web';
const IS_OFFLINE_CLIENT = HUB_MODE === 'offline-client';
const IS_OFFLINE_SALES = HUB_MODE === 'offline-sales';
const IS_OFFLINE = IS_OFFLINE_CLIENT || IS_OFFLINE_SALES;

const WEBHARD_DOWNLOAD_URL = 'https://webhard.imegagen.com:5001/sharing/e99B9RnxF';
const STORAGE_KEY = 'waterlase_protocols_hub_v3';
const SALES_SESSION_KEY = 'waterlase_sales_overlay_v3';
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

function inferProtocolFromTitle(title) {
  const lower = title.toLowerCase();
  if (lower.includes('endo') || lower.includes('root canal') || lower.includes('pulpotomy') || lower.includes('apico') || lower.includes('근관') || lower.includes('신경')) {
    return { category: '5. Endodontics', lineupId: lower.includes('apico') ? 'apicoectomy' : 'root-canal', tip: 'RFT2 / RFT3', power: '1.25W / 50Hz', waterAir: 'Air 35% / Water 25%', summary: '근관 내 세균막 살균 및 스미어 레이어 제거를 위한 워터레이즈 근관 치료 프로토콜.' };
  }
  if (lower.includes('veneer') || lower.includes('crown removal') || lower.includes('class v') || lower.includes('class iii') || lower.includes('class iv') || lower.includes('gingivoplasty') || lower.includes('depigment') || lower.includes('esthetic')) {
    return { category: '4. Esthetics', lineupId: lower.includes('class') ? 'class-v' : lower.includes('gingiv') || lower.includes('depig') ? 'esthetic-soft' : 'crown-veneer', tip: 'MZ6 / MZ10', power: '2.5W - 4.5W / 20Hz', waterAir: 'Water 40% - 50% / Air 50%', summary: '보철물 비침습 제거, 심미 연조직 성형 및 와동 수복을 위한 에스테틱 프로토콜.' };
  }
  if (lower.includes('implant') || lower.includes('bone') || lower.includes('crown lengthening') || lower.includes('flap')) {
    return { category: '3. Soft & Hard Tissue – Definitive Treatment', lineupId: lower.includes('lengthen') ? 'crown-lengthening' : 'advanced-perio', tip: 'RFPT5 / MZ6 / SFT8', power: '1.5W - 2.5W / 30Hz - 50Hz', waterAir: 'Air 40% / Water 50%', summary: '연조직 절제 및 경조직 처치를 병행하는 확정적 치료 프로토콜.' };
  }
  if (lower.includes('fibroma') || lower.includes('frenectomy') || lower.includes('gingivectomy') || lower.includes('biopsy') || lower.includes('troughing')) {
    return { category: '2. Soft Tissue Cutting', lineupId: lower.includes('fibroma') ? 'fibroma' : lower.includes('fren') ? 'frenectomy' : 'gingivectomy', tip: 'MZ6', power: '2.25W - 3.25W / 50Hz - 75Hz', waterAir: 'Air 20% / Water 30%', summary: '정밀 연조직 절제 및 지혈을 위한 프로토콜.' };
  }
  return { category: '1. Hygiene Care – Inflammation Control', lineupId: lower.includes('scal') ? 'scaling' : 'initial-perio', tip: 'RFPT5', power: '1.5W / 30Hz', waterAir: 'Air 40% / Water 50%', summary: '치주낭 내부 살균 및 염증 제어를 위한 최소 침습 레이저 프로토콜.' };
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  fallbackCopy(text);
  return Promise.resolve();
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

function getTipImageSrc(tip) {
  if (!tip) return '';
  if (IS_OFFLINE && TIP_IMAGE_CACHE && TIP_IMAGE_CACHE[tip.id]) {
    return TIP_IMAGE_CACHE[tip.id];
  }
  return tip.img || makeTipFallbackSvg(tip);
}

export default function App() {
  const [baseProtocols, setBaseProtocols] = useState(() => {
    if (IS_OFFLINE) return PUBLIC_PROTOCOLS;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return PUBLIC_PROTOCOLS;
  });

  // Server-fetched (or offline-sales inlined) confidential sales overlay
  const [salesOverlay, setSalesOverlay] = useState(() => {
    if (IS_OFFLINE_CLIENT) return null;
    if (IS_OFFLINE_SALES) return OFFLINE_SALES_OVERLAY;
    try {
      const saved = sessionStorage.getItem(SALES_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const isAdmin = Boolean(salesOverlay);
  const [dentistPreview, setDentistPreview] = useState(false);
  const showSalesLayer = !IS_OFFLINE_CLIENT && isAdmin && !dentistPreview;

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState('protocols'); // 'protocols' | 'tips'
  const [viewMode, setViewMode] = useState('lineup'); // 'lineup' | 'all' | 'video'
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');

  // Tips filters
  const [tipScope, setTipScope] = useState('waterlase');
  const [tipFamily, setTipFamily] = useState('전체');

  // Modals & UI states
  const [activeProtocolId, setActiveProtocolId] = useState(null);
  const [activeTip, setActiveTip] = useState(null);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => {
    try {
      return localStorage.getItem(WELCOME_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [copiedMentId, setCopiedMentId] = useState(null);
  const [isFetchingMeta, setIsFetchingMeta] = useState(false);

  const [formData, setFormData] = useState({
    id: '',
    title: '',
    koTitle: '',
    category: CATEGORY_META[1].key,
    lineupId: LINEUPS[0].id,
    model: 'Waterlase iPlus',
    youtubeUrl: '',
    tip: '',
    power: '',
    waterAir: '',
    summary: '',
  });

  useEffect(() => {
    if (IS_OFFLINE) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(baseProtocols));
    } catch { /* ignore */ }
  }, [baseProtocols]);

  // Merge public protocols + sales overlay dynamically when sales layer is active
  const allProtocols = useMemo(() => {
    const mergedPublic = baseProtocols.map((p) => {
      const extra = showSalesLayer && salesOverlay?.protocolMeta?.[p.id];
      return extra ? { ...p, ...extra } : p;
    });
    if (showSalesLayer && salesOverlay?.salesOnlyProtocols?.length) {
      return [...mergedPublic, ...salesOverlay.salesOnlyProtocols];
    }
    return mergedPublic;
  }, [baseProtocols, salesOverlay, showSalesLayer]);

  const allTips = useMemo(() => {
    return PUBLIC_TIPS.map((t) => {
      const priceUsd = showSalesLayer ? salesOverlay?.tipPrices?.[t.id] : undefined;
      return priceUsd ? { ...t, priceUsd } : t;
    });
  }, [salesOverlay, showSalesLayer]);

  const memos = showSalesLayer && salesOverlay?.memos ? salesOverlay.memos : [];

  // Search-filtered flat protocols
  const filteredFlatProtocols = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProtocols.filter((item) => {
      if (selectedCategory !== '전체' && item.category !== selectedCategory) return false;
      if (viewMode === 'video' && !item.youtubeId) return false;
      if (!q) return true;
      const hay = [item.title, item.koTitle, item.summary, item.tip, item.subGroup, item.indication]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allProtocols, selectedCategory, viewMode, searchQuery]);

  // 12 Lineup grouped cards (for default 'lineup' view when search is empty)
  const lineupCards = useMemo(() => {
    return LINEUPS.filter((l) => selectedCategory === '전체' || l.category === selectedCategory).map((lineup) => {
      const items = allProtocols.filter((p) => p.lineupId === lineup.id);
      const videoItems = items.filter((p) => p.youtubeId);
      const primary = videoItems[0] || items.find((p) => p.isPrimary) || items[0] || null;
      const tipSet = new Set();
      items.forEach((p) => (p.tips || []).forEach((t) => tipSet.add(t)));
      return {
        lineup,
        items,
        videoItems,
        primary,
        tips: Array.from(tipSet).slice(0, 4),
      };
    });
  }, [allProtocols, selectedCategory]);

  const activeProtocol = useMemo(() => {
    if (!activeProtocolId) return null;
    return allProtocols.find((p) => p.id === activeProtocolId) || null;
  }, [activeProtocolId, allProtocols]);

  const activeSiblings = useMemo(() => {
    if (!activeProtocol) return [];
    return allProtocols.filter((p) => p.lineupId === activeProtocol.lineupId);
  }, [activeProtocol, allProtocols]);

  const navList = filteredFlatProtocols.length > 0 ? filteredFlatProtocols : allProtocols;
  const activeProtocolIndex = activeProtocolId ? navList.findIndex((p) => p.id === activeProtocolId) : -1;

  // Tips filtered
  const filteredTips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTips.filter((t) => {
      if (tipScope === 'waterlase' && !t.isWaterlase) return false;
      if (tipFamily !== '전체' && !t.tipCodes.includes(tipFamily)) return false;
      if (!q) return true;
      const hay = `${t.fullTitle} ${t.compat} ${t.tipCodes.join(' ')} ${t.plainDesc}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allTips, tipScope, tipFamily, searchQuery]);

  const handleSelectTipByCode = useCallback(
    (rawCode) => {
      const code = String(rawCode).trim().toUpperCase();
      const waterlaseMatches = allTips.filter((t) => t.isWaterlase && t.tipCodes.includes(code));
      const anyMatches =
        waterlaseMatches.length > 0
          ? waterlaseMatches
          : allTips.filter((t) => t.tipCodes.includes(code) || t.fullTitle.toUpperCase().includes(code));
      if (anyMatches.length > 0) {
        setActiveTip(anyMatches[0]);
      } else {
        alert(`"${code}" 팁의 상세 카탈로그 항목이 아직 등록되어 있지 않습니다.`);
      }
    },
    [allTips]
  );

  const tipRelatedVariants = useMemo(() => {
    if (!activeTip || !activeTip.tipCodes || activeTip.tipCodes.length === 0) return [];
    const primaryCode = activeTip.tipCodes[0];
    return allTips.filter((t) => t.tipCodes.includes(primaryCode) && (t.isWaterlase === activeTip.isWaterlase || activeTip.isWaterlase));
  }, [activeTip, allTips]);

  const tipRelatedProtocols = useMemo(() => {
    if (!activeTip || !activeTip.tipCodes || activeTip.tipCodes.length === 0) return [];
    return allProtocols.filter((p) => {
      const pTips = (p.tips || []).map((x) => x.toUpperCase());
      return activeTip.tipCodes.some((c) => pTips.includes(c));
    });
  }, [activeTip, allProtocols]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (isHelpOpen) { setIsHelpOpen(false); return; }
        if (activeTip) { setActiveTip(null); return; }
        if (isMemoOpen) { setIsMemoOpen(false); return; }
        if (activeProtocolId) { setActiveProtocolId(null); return; }
      }
      if (activeProtocolId && !activeTip && !isMemoOpen && !isHelpOpen && navList.length > 1) {
        if (e.key === 'ArrowRight' && !e.target.matches('input,textarea')) {
          const next = (activeProtocolIndex + 1 + navList.length) % navList.length;
          setActiveProtocolId(navList[next].id);
        }
        if (e.key === 'ArrowLeft' && !e.target.matches('input,textarea')) {
          const prev = (activeProtocolIndex - 1 + navList.length) % navList.length;
          setActiveProtocolId(navList[prev].id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isHelpOpen, activeTip, isMemoOpen, activeProtocolId, activeProtocolIndex, navList]);

  const handleDismissWelcome = () => {
    setShowWelcome(false);
    try { localStorage.setItem(WELCOME_DISMISSED_KEY, '1'); } catch { /* ignore */ }
  };

  // Server-side authentication via /api/sales-data (zero password in frontend bundle)
  const handleAdminLogin = async (e) => {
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
      setSalesOverlay(data);
      setDentistPreview(false);
      try { sessionStorage.setItem(SALES_SESSION_KEY, JSON.stringify(data)); } catch { /* ignore */ }
      setIsLoginModalOpen(false);
      setPasswordInput('');
    } catch {
      setLoginError('인증 서버에 연결할 수 없습니다.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    setSalesOverlay(null);
    setDentistPreview(false);
    try { sessionStorage.removeItem(SALES_SESSION_KEY); } catch { /* ignore */ }
  };

  const handleResetDefaults = () => {
    if (window.confirm('이 브라우저의 로컬 미리보기 편집을 초기화하고 기본 데이터로 복원할까요?')) {
      setBaseProtocols(PUBLIC_PROTOCOLS);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(baseProtocols, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clientProtocols.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const extractYoutubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) return match[2];
    const trimmed = url.trim();
    return trimmed.length === 11 ? trimmed : null;
  };

  const handleAutoFillFromYoutube = async (urlInput) => {
    const targetUrl = urlInput || formData.youtubeUrl;
    if (!targetUrl) { alert('먼저 유튜브 URL을 입력해 주세요.'); return; }
    const ytId = extractYoutubeId(targetUrl);
    if (!ytId) { alert('올바른 유튜브 링크 또는 11자리 영상 ID를 입력해 주세요.'); return; }
    setIsFetchingMeta(true);
    try {
      const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${ytId}`)}`);
      const data = await res.json();
      if (data && data.title) {
        const inferred = inferProtocolFromTitle(data.title);
        setFormData((prev) => ({
          ...prev,
          youtubeUrl: targetUrl,
          title: data.title,
          category: inferred.category,
          lineupId: inferred.lineupId,
          tip: inferred.tip,
          power: inferred.power,
          waterAir: inferred.waterAir,
          summary: inferred.summary,
        }));
      } else {
        alert('영상 제목을 가져오지 못했습니다.');
      }
    } catch {
      alert('유튜브 정보를 불러오는 중 네트워크 오류가 발생했습니다.');
    } finally {
      setIsFetchingMeta(false);
    }
  };

  const handleCopyParams = (item, e) => {
    if (e) e.stopPropagation();
    const rowsText = (item.protocolRows || [])
      .map((r) => `- ${r.step}: ${r.power} / ${r.hz} / ${r.tip} (${r.note})`)
      .join('\n');
    const text = `[${item.title}${item.koTitle ? ` · ${item.koTitle}` : ''}]\nTip: ${item.tip}\nPower: ${item.power}\nSpray: ${item.waterAir}${rowsText ? `\n\n[단계별 세팅]\n${rowsText}` : ''}`;
    copyText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyMent = (item) => {
    const text = `[${item.title}]\n${item.headline || ''}\n\n${item.salesMent || ''}`;
    copyText(text);
    setCopiedMentId(item.id);
    setTimeout(() => setCopiedMentId(null), 2000);
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    if (!isAdmin || IS_OFFLINE) return;
    if (window.confirm('이 프로토콜 항목을 로컬 미리보기에서 삭제하시겠습니까?')) {
      setBaseProtocols((prev) => prev.filter((item) => item.id !== id));
      if (activeProtocolId === id) setActiveProtocolId(null);
    }
  };

  const handleOpenEdit = (item, e) => {
    e.stopPropagation();
    setFormData({
      id: item.id,
      title: item.title,
      koTitle: item.koTitle || '',
      category: item.category,
      lineupId: item.lineupId || LINEUPS[0].id,
      model: item.model || 'Waterlase iPlus',
      youtubeUrl: item.youtubeId ? `https://youtu.be/${item.youtubeId}` : '',
      tip: item.tip || '',
      power: item.power || '',
      waterAir: item.waterAir || '',
      summary: item.summary || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const ytId = extractYoutubeId(formData.youtubeUrl);
    const parsedTips = formData.tip.split(/[/,\s]+/).map((s) => s.trim()).filter(Boolean);
    const matchedLineup = LINEUPS.find((l) => l.id === formData.lineupId);
    setBaseProtocols((prev) =>
      prev.map((item) =>
        item.id === formData.id
          ? {
              ...item,
              title: formData.title,
              koTitle: formData.koTitle,
              category: matchedLineup ? matchedLineup.category : formData.category,
              lineupId: formData.lineupId,
              subGroup: matchedLineup ? matchedLineup.title : item.subGroup,
              model: formData.model,
              youtubeId: ytId,
              tips: parsedTips.length > 0 ? parsedTips : item.tips,
              tip: formData.tip || item.tip,
              power: formData.power,
              waterAir: formData.waterAir,
              summary: formData.summary,
            }
          : item
      )
    );
    setIsEditModalOpen(false);
  };

  const handleAddProtocol = (e) => {
    e.preventDefault();
    if (!formData.title) { alert('술식 제목을 입력해주세요.'); return; }
    const ytId = extractYoutubeId(formData.youtubeUrl);
    const parsedTips = formData.tip.split(/[/,\s]+/).map((s) => s.trim()).filter(Boolean);
    const matchedLineup = LINEUPS.find((l) => l.id === formData.lineupId) || LINEUPS[0];
    const newEntry = {
      id: 'proto-' + Date.now(),
      sourceId: 'custom',
      lineupId: matchedLineup.id,
      isPrimary: false,
      title: formData.title,
      koTitle: formData.koTitle || '',
      category: matchedLineup.category,
      subGroup: matchedLineup.title,
      model: formData.model,
      youtubeId: ytId,
      tips: parsedTips,
      tip: formData.tip || 'MZ6',
      power: formData.power || '1.5W / 30Hz',
      waterAir: formData.waterAir || 'Water 30% / Air 30%',
      summary: formData.summary || '임상 프로토콜 세팅 가이드',
      headline: formData.summary || formData.title,
      indication: '장비 사용설명서 기준 확인',
      points: [
        { label: 'Step 1', text: '시술 부위 준비 및 평가' },
        { label: 'Step 2', text: '권장 파라미터 세팅 후 시술 적용' },
        { label: 'Step 3', text: '최종 확인 및 사후 처치' },
      ],
      protocolRows: [
        { step: '대표 세팅', power: formData.power || '1.5W', hz: '장비 기준', tip: parsedTips[0] || 'MZ6', note: formData.waterAir || '' },
      ],
      protocolNote: '장비 화면 값을 최종 기준으로 확인하세요.',
    };
    setBaseProtocols((prev) => [newEntry, ...prev]);
    setIsAddModalOpen(false);
  };

  const videoCount = allProtocols.filter((p) => p.youtubeId).length;
  const waterlaseTipCount = allTips.filter((t) => t.isWaterlase).length;
  const isSearching = searchQuery.trim().length > 0;
  const effectiveFlatView = isSearching || viewMode !== 'lineup';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b1220', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="hub-header">
        <div style={{ maxWidth: '1560px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)',
                }}
              >
                <Activity size={20} color="#fff" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                  <h1 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                    Waterlase Clinical Hub
                  </h1>
                  {IS_OFFLINE && !dentistPreview && (
                    <span style={{ fontSize: '0.67rem', backgroundColor: '#334155', color: '#cbd5e1', padding: '2px 7px', borderRadius: '999px', fontWeight: 700 }}>
                      {IS_OFFLINE_CLIENT ? '오프라인 원장님용' : '오프라인 사내영업용'}
                    </span>
                  )}
                  {showSalesLayer && (
                    <span style={{ fontSize: '0.67rem', backgroundColor: 'rgba(229,184,92,0.18)', border: '1px solid rgba(229,184,92,0.45)', color: '#e5b85c', padding: '2px 7px', borderRadius: '999px', fontWeight: 700 }}>
                      사내 영업 모드 ON
                    </span>
                  )}
                </div>
                <p style={{ margin: '1px 0 0 0', fontSize: '0.74rem', color: '#8da0bc' }}>
                  워터레이저 임상 프로토콜 · 팁 가이드 아카이브
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '4px', backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '10px', padding: '3px' }}>
              <button
                onClick={() => setActiveTab('protocols')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: activeTab === 'protocols' ? '#0284c7' : 'transparent',
                  color: activeTab === 'protocols' ? '#fff' : '#94a3b8',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <BookOpen size={14} /> 임상 프로토콜 <span style={{ opacity: 0.85, fontSize: '0.74rem' }}>({allProtocols.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('tips')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: activeTab === 'tips' ? '#0d9488' : 'transparent',
                  color: activeTab === 'tips' ? '#fff' : '#94a3b8',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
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
                placeholder={activeTab === 'protocols' ? '술식, 팁(MZ6·RFPT5) 검색...' : '팁 코드, 직경, SKU 검색...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 34px',
                  borderRadius: '8px',
                  border: '1px solid #2b3e5c',
                  backgroundColor: '#131e33',
                  color: '#f8fafc',
                  fontSize: '0.82rem',
                  outline: 'none',
                }}
              />
            </div>

            <button
              onClick={() => setIsHelpOpen(true)}
              title="1분 사용법 보기"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#131e33',
                color: '#cbd5e1',
                border: '1px solid #2e4263',
                padding: '7px 10px',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <HelpCircle size={14} color="#38bdf8" /> 사용법
            </button>

            {showSalesLayer && memos.length > 0 && (
              <button
                onClick={() => setIsMemoOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: 'rgba(229,184,92,0.14)',
                  color: '#e5b85c',
                  border: '1px solid rgba(229,184,92,0.38)',
                  padding: '7px 11px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <ShieldAlert size={14} /> 검수 메모 ({memos.length})
              </button>
            )}

            {!IS_OFFLINE && (
              <a
                href={WEBHARD_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="메가젠 웹하드(NAS) 자료실 새 창 열기"
                aria-label="메가젠 웹하드(NAS) 자료실 새 창 열기"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#1b2942',
                  color: '#38bdf8',
                  border: '1px solid #0284c7',
                  padding: '7px 11px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  whiteSpace: 'nowrap',
                }}
              >
                <FolderDown size={14} /> NAS 자료실 ↗
              </a>
            )}

            {/* When Sales Mode is active: show full sales/admin toolbar + Dentist Switch button */}
            {showSalesLayer && (
              <>
                <button
                  onClick={() => setDentistPreview(true)}
                  title="원장님과 화면을 같이 볼 때 사내 정보와 관리 버튼을 모두 숨깁니다"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    backgroundColor: '#1b2942',
                    color: '#cbd5e1',
                    border: '1px solid #354b6e',
                    padding: '7px 11px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  <EyeOff size={14} /> 원장님 화면 전환
                </button>
                {!IS_OFFLINE && (
                  <>
                    <button
                      onClick={() => {
                        setFormData({
                          id: '',
                          title: '',
                          koTitle: '',
                          category: CATEGORY_META[1].key,
                          lineupId: LINEUPS[0].id,
                          model: 'Waterlase iPlus',
                          youtubeUrl: '',
                          tip: '',
                          power: '',
                          waterAir: '',
                          summary: '',
                        });
                        setIsAddModalOpen(true);
                      }}
                      title="로컬 미리보기용 프로토콜 추가"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        backgroundColor: '#0284c7',
                        color: '#fff',
                        border: 'none',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={14} /> 추가
                    </button>
                    <button
                      onClick={handleExportJson}
                      title="로컬에서 수정한 프로토콜 데이터를 JSON으로 내보내기"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        backgroundColor: '#1b2942',
                        color: '#cbd5e1',
                        border: '1px solid #354b6e',
                        padding: '7px 9px',
                        borderRadius: '8px',
                        fontWeight: 600,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Download size={13} /> JSON
                    </button>
                    <button
                      onClick={handleResetDefaults}
                      title="로컬 미리보기 편집 초기화"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#1b2942',
                        color: '#94a3b8',
                        border: '1px solid #354b6e',
                        padding: '7px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      <RotateCcw size={14} />
                    </button>
                    <button
                      onClick={handleAdminLogout}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        backgroundColor: '#1e293b',
                        color: '#f87171',
                        border: '1px solid rgba(248,113,113,0.35)',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      <LogOut size={13} /> 로그아웃
                    </button>
                  </>
                )}
              </>
            )}

            {/* When Dentist Preview is ON: show ONLY a subtle Lock button identical to public view (zero leak of admin/sales UI!) */}
            {!IS_OFFLINE_CLIENT && isAdmin && dentistPreview && (
              <button
                onClick={() => setDentistPreview(false)}
                title="영업 모드로 복귀"
                aria-label="영업 모드로 복귀"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#131e33',
                  color: '#94a3b8',
                  border: '1px solid #2e4263',
                  padding: '7px 10px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <Lock size={13} /> 영업/관리자
              </button>
            )}

            {!IS_OFFLINE && !isAdmin && (
              <button
                onClick={() => { setLoginError(''); setIsLoginModalOpen(true); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#131e33',
                  color: '#cbd5e1',
                  border: '1px solid #2e4263',
                  padding: '7px 10px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <Lock size={13} /> 영업/관리자
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="hub-main" style={{ flex: 1, maxWidth: '1560px', width: '100%', margin: '0 auto', padding: '18px 24px 48px' }}>
        {/* First-visit slim onboarding banner */}
        {showWelcome && (
          <div
            style={{
              backgroundColor: 'rgba(14, 165, 233, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              borderRadius: '12px',
              padding: '10px 14px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              fontSize: '0.8rem',
              color: '#e2e8f0',
              lineHeight: 1.5,
            }}
          >
            <div>
              <strong style={{ color: '#38bdf8' }}>처음 오셨나요? </strong>
              5대 카테고리에서 카드를 누르면 <strong>임상 영상·단계별 세팅·임상 포인트</strong>가 열리고, 민트색{' '}
              <span style={{ color: '#2dd4bf', fontWeight: 700 }}>팁 배지(MZ6 ↗)</span>를 누르면 팁 사진과 사양을 바로 볼 수 있습니다.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                onClick={() => setIsHelpOpen(true)}
                style={{ padding: '4px 10px', borderRadius: '7px', border: '1px solid rgba(56,189,248,0.45)', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
              >
                1분 사용법
              </button>
              <button
                onClick={handleDismissWelcome}
                style={{ padding: '4px 8px', borderRadius: '7px', border: '1px solid #354b6e', backgroundColor: 'transparent', color: '#94a3b8', fontSize: '0.76rem', cursor: 'pointer' }}
              >
                닫기
              </button>
            </div>
          </div>
        )}
        {activeTab === 'protocols' ? (
          <>
            {/* 5 Categories (Horizontal swipe strip on mobile, 6-col grid on desktop) */}
            <div className="hub-categories">
              {CATEGORY_META.map((cat) => {
                const active = selectedCategory === cat.key;
                const lineupCnt = cat.key === '전체' ? LINEUPS.length : LINEUPS.filter((l) => l.category === cat.key).length;
                const protoCnt = cat.key === '전체' ? allProtocols.length : allProtocols.filter((p) => p.category === cat.key).length;
                return (
                  <button
                    key={cat.key}
                    className="hub-cat-btn"
                    onClick={() => setSelectedCategory(cat.key)}
                    style={{
                      border: active ? '1px solid #38bdf8' : '1px solid #24344f',
                      backgroundColor: active ? 'rgba(2, 132, 199, 0.2)' : '#131e33',
                      color: active ? '#f8fafc' : '#cbd5e1',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: active ? '#38bdf8' : '#f1f5f9' }}>{cat.short}</span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: active ? '#0284c7' : '#1e2f4d',
                          color: active ? '#fff' : '#94a3b8',
                        }}
                      >
                        {viewMode === 'lineup' && !isSearching ? lineupCnt : protoCnt}
                      </span>
                    </div>
                    <span className="hub-cat-ko" style={{ fontSize: '0.73rem', color: active ? '#bae6fd' : '#8da0bc' }}>{cat.ko}</span>
                  </button>
                );
              })}
            </div>

            {/* Clear Search Mode Banner */}
            {isSearching && (
              <div
                style={{
                  backgroundColor: 'rgba(56,189,248,0.12)',
                  border: '1px solid rgba(56,189,248,0.35)',
                  borderRadius: '10px',
                  padding: '9px 14px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '0.82rem',
                }}
              >
                <div>
                  <strong style={{ color: '#38bdf8' }}>‘{searchQuery.trim()}’</strong> 검색 결과{' '}
                  <strong>{filteredFlatProtocols.length}건</strong> (전체 세부 술식 기준)
                </div>
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '7px',
                    border: '1px solid rgba(56,189,248,0.45)',
                    backgroundColor: '#131e33',
                    color: '#38bdf8',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  검색 지우기 · 대표 라인업으로 복귀
                </button>
              </div>
            )}

            {/* View Switcher Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'lineup', label: `대표 라인업 (${LINEUPS.length})` },
                  { id: 'video', label: `🎬 한국어 영상만 (${videoCount})` },
                  { id: 'all', label: `전체 세부 술식 (${allProtocols.length})` },
                ].map((f) => {
                  const active = !isSearching && viewMode === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => { setSearchQuery(''); setViewMode(f.id); }}
                      style={{
                        padding: '6px 13px',
                        borderRadius: '999px',
                        border: active ? '1px solid #38bdf8' : '1px solid #24344f',
                        backgroundColor: active ? 'rgba(56,189,248,0.16)' : '#131e33',
                        color: active ? '#38bdf8' : '#94a3b8',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: '0.79rem', color: '#8da0bc' }}>
                {!effectiveFlatView
                  ? `5개 카테고리 · ${lineupCards.length}개 대표 라인업 (각 카드에 연관 프로토콜 연결)`
                  : `표시 중 ${filteredFlatProtocols.length}개 세부 프로토콜`}
              </div>
            </div>

            {/* Default 12-Lineup Card Grid */}
            {!effectiveFlatView ? (
              <div className="hub-lineup-grid">
                {lineupCards.map(({ lineup, items, videoItems, primary, tips }) => (
                  <div
                    key={lineup.id}
                    className="hub-card"
                    onClick={() => primary && setActiveProtocolId(primary.id)}
                    style={{
                      backgroundColor: '#131e33',
                      border: '1px solid #24344f',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: primary ? 'pointer' : 'default',
                    }}
                  >
                    {/* Uniform 16:9 Top Visual */}
                    <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#091122', overflow: 'hidden' }}>
                      {videoItems.length > 0 ? (
                        <>
                          <img
                            src={`https://img.youtube.com/vi/${videoItems[0].youtubeId}/hqdefault.jpg`}
                            alt={lineup.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }}
                          />
                          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,18,32,0.4) 0%, transparent 45%, rgba(11,18,32,0.88) 100%)' }} />
                          <span
                            style={{
                              position: 'absolute',
                              top: '10px',
                              left: '10px',
                              backgroundColor: 'rgba(2, 132, 199, 0.92)',
                              color: '#fff',
                              fontSize: '0.71rem',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Film size={12} /> 한국어 임상 영상 {videoItems.length > 1 ? `${videoItems.length}편` : ''}
                          </span>
                          <span
                            style={{
                              position: 'absolute',
                              top: '10px',
                              right: '10px',
                              backgroundColor: 'rgba(11, 18, 32, 0.85)',
                              border: '1px solid #2b3e5c',
                              color: '#cbd5e1',
                              fontSize: '0.69rem',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            프로토콜 {items.length}건
                          </span>
                          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div
                              style={{
                                width: '50px',
                                height: '50px',
                                borderRadius: '50%',
                                backgroundColor: 'rgba(14, 165, 233, 0.92)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                              }}
                            >
                              <Play size={22} color="#fff" fill="#fff" style={{ marginLeft: '3px' }} />
                            </div>
                          </div>
                        </>
                      ) : (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(135deg, #13254b 0%, #0d1930 60%, #0f2537 100%)',
                            padding: '14px 16px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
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
                                <div style={{ fontSize: '0.68rem', color: '#8da0bc', marginBottom: '2px' }}>Water / Air</div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0' }}>{primary.waterAir}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Lineup Body */}
                    <div style={{ padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div>
                        <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#38bdf8', marginBottom: '3px' }}>
                          {lineup.category}
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.3 }}>
                          {lineup.title}
                        </h3>
                        <div style={{ fontSize: '0.79rem', color: '#8da0bc', marginTop: '3px' }}>{lineup.ko}</div>
                      </div>

                      {/* Linked Sub-Protocols (if >1 show pills; if 1 show crisp summary to avoid 3x title duplication) */}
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
                                style={{
                                  fontSize: '0.73rem',
                                  fontWeight: sub.youtubeId ? 700 : 500,
                                  padding: '4px 8px',
                                  borderRadius: '7px',
                                  border: sub.youtubeId ? '1px solid rgba(56,189,248,0.45)' : '1px solid #263959',
                                  backgroundColor: sub.youtubeId ? 'rgba(56,189,248,0.14)' : '#15233b',
                                  color: sub.youtubeId ? '#38bdf8' : '#cbd5e1',
                                  cursor: 'pointer',
                                }}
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

                      {/* Bottom Tips + Copy */}
                      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '4px' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {tips.map((tCode) => (
                            <button
                              key={tCode}
                              onClick={(e) => { e.stopPropagation(); handleSelectTipByCode(tCode); }}
                              title={`${tCode} 팁 사진·사양 보기`}
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                backgroundColor: 'rgba(45, 212, 191, 0.12)',
                                border: '1px solid rgba(45, 212, 191, 0.32)',
                                color: '#2dd4bf',
                                cursor: 'pointer',
                              }}
                            >
                              {tCode} ↗
                            </button>
                          ))}
                        </div>

                        {primary && (
                          <button
                            onClick={(e) => handleCopyParams(primary, e)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.73rem',
                              fontWeight: 600,
                              padding: '5px 9px',
                              borderRadius: '7px',
                              border: '1px solid #2b3e5c',
                              backgroundColor: copiedId === primary.id ? 'rgba(34,197,94,0.2)' : '#1b2942',
                              color: copiedId === primary.id ? '#4ade80' : '#cbd5e1',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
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
                조건에 맞는 임상 프로토콜이 없습니다. 카테고리나 검색어를 조정해 보세요.
              </div>
            ) : (
              /* Flat Detail Cards (for 'video', 'all', or search) */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '18px' }}>
                {filteredFlatProtocols.map((item) => (
                  <div
                    key={item.id}
                    className="hub-card"
                    onClick={() => setActiveProtocolId(item.id)}
                    style={{
                      backgroundColor: '#131e33',
                      border: '1px solid #24344f',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                    }}
                  >
                    {item.youtubeId ? (
                      <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#070d19', overflow: 'hidden' }}>
                        <img
                          src={`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }}
                        />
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
                    ) : (
                      <div style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #172742, #111c30)', borderBottom: '1px solid #22334f', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8' }}>📋 프로토콜 가이드</span>
                        {showSalesLayer && item.salesOnly && (
                          <span style={{ fontSize: '0.69rem', fontWeight: 700, color: '#fb923c', backgroundColor: 'rgba(249,115,22,0.16)', padding: '2px 7px', borderRadius: '6px' }}>
                            사내 전용
                          </span>
                        )}
                      </div>
                    )}

                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8' }}>{item.subGroup || item.category}</span>
                        {!IS_OFFLINE && showSalesLayer && !item.salesOnly && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button onClick={(e) => handleOpenEdit(item, e)} title="로컬 수정" style={{ background: '#1e2f4d', border: 'none', color: '#94a3b8', padding: '4px 6px', borderRadius: '6px', cursor: 'pointer' }}>
                              <Edit3 size={13} />
                            </button>
                            <button onClick={(e) => handleDelete(item.id, e)} title="로컬 삭제" style={{ background: '#1e2f4d', border: 'none', color: '#f87171', padding: '4px 6px', borderRadius: '6px', cursor: 'pointer' }}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.3 }}>{item.title}</h3>
                        {item.koTitle && <div style={{ fontSize: '0.79rem', color: '#8da0bc', marginTop: '3px' }}>{item.koTitle}</div>}
                      </div>

                      <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.55, color: '#cbd5e1', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {item.summary}
                      </p>

                      <div style={{ marginTop: 'auto', backgroundColor: '#0e1729', border: '1px solid #1e2d47', borderRadius: '10px', padding: '9px 11px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.75rem' }}>
                        <div>
                          <div style={{ color: '#64748b', marginBottom: '2px' }}>대표 출력</div>
                          <div style={{ color: '#38bdf8', fontWeight: 700 }}>{item.power}</div>
                        </div>
                        <div>
                          <div style={{ color: '#64748b', marginBottom: '2px' }}>Air / Water</div>
                          <div style={{ color: '#e2e8f0', fontWeight: 600 }}>{item.waterAir}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '4px' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {(item.tips && item.tips.length > 0 ? item.tips.slice(0, 4) : ['iPlus 프리셋']).map((tCode) =>
                            tCode === 'iPlus 프리셋' ? (
                              <span key={tCode} style={{ fontSize: '0.72rem', padding: '3px 7px', borderRadius: '6px', backgroundColor: '#1b2942', color: '#94a3b8' }}>
                                {tCode}
                              </span>
                            ) : (
                              <button
                                key={tCode}
                                onClick={(e) => { e.stopPropagation(); handleSelectTipByCode(tCode); }}
                                style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(45, 212, 191, 0.12)', border: '1px solid rgba(45, 212, 191, 0.32)', color: '#2dd4bf', cursor: 'pointer' }}
                              >
                                {tCode} ↗
                              </button>
                            )
                          )}
                        </div>
                        <button
                          onClick={(e) => handleCopyParams(item, e)}
                          style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 600, padding: '5px 9px', borderRadius: '7px', border: '1px solid #2b3e5c', backgroundColor: copiedId === item.id ? 'rgba(34,197,94,0.2)' : '#1b2942', color: copiedId === item.id ? '#4ade80' : '#cbd5e1', cursor: 'pointer' }}
                        >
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
        ) : (
          /* Tips Guide */
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setTipScope('waterlase')}
                  style={{ padding: '8px 14px', borderRadius: '999px', border: tipScope === 'waterlase' ? '1px solid #2dd4bf' : '1px solid #24344f', backgroundColor: tipScope === 'waterlase' ? 'rgba(45,212,191,0.16)' : '#131e33', color: tipScope === 'waterlase' ? '#2dd4bf' : '#94a3b8', fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Waterlase iPlus · Express · MD ({waterlaseTipCount})
                </button>
                <button
                  onClick={() => setTipScope('all')}
                  style={{ padding: '8px 14px', borderRadius: '999px', border: tipScope === 'all' ? '1px solid #38bdf8' : '1px solid #24344f', backgroundColor: tipScope === 'all' ? 'rgba(56,189,248,0.16)' : '#131e33', color: tipScope === 'all' ? '#38bdf8' : '#94a3b8', fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  전체 BIOLASE 팁 ({allTips.length})
                </button>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#8da0bc' }}>
                표시 중 <strong style={{ color: '#f8fafc' }}>{filteredTips.length}</strong>개 팁
                {showSalesLayer && ' · 사내 영업 모드: 미국 공식 스토어 참고가(USD) 표시 중'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '18px' }}>
              {TIP_FAMILY_CHIPS.map((code) => {
                const active = tipFamily === code;
                return (
                  <button
                    key={code}
                    onClick={() => setTipFamily(code)}
                    style={{ padding: '5px 11px', borderRadius: '8px', border: active ? '1px solid #2dd4bf' : '1px solid #24344f', backgroundColor: active ? 'rgba(45,212,191,0.18)' : '#131e33', color: active ? '#2dd4bf' : '#cbd5e1', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {code}
                  </button>
                );
              })}
            </div>

            <div className="hub-tips-grid">
              {filteredTips.map((tip) => (
                <div
                  key={tip.id}
                  className="hub-card"
                  onClick={() => setActiveTip(tip)}
                  style={{ backgroundColor: '#131e33', border: '1px solid #24344f', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                >
                  <div style={{ backgroundColor: '#ffffff', padding: '14px', height: '165px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
                  <div style={{ padding: '13px 14px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span style={{ fontSize: '0.71rem', color: '#2dd4bf', fontWeight: 700 }}>SKU {tip.sku}</span>
                      {showSalesLayer && tip.priceUsd && (
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <Tag size={11} /> {tip.priceUsd}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.35 }}>{tip.name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#8da0bc', marginTop: 'auto' }}>{tip.compat}</div>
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
          <div style={{ color: '#64748b' }}>
            Waterlase Clinical Hub {IS_OFFLINE ? `· ${HUB_MODE}` : ''}
          </div>
        </div>
      </footer>

      {/* Protocol Detail Modal */}
      <ProtocolModal
        protocol={activeProtocol}
        siblingProtocols={activeSiblings}
        showSalesLayer={showSalesLayer}
        onClose={() => setActiveProtocolId(null)}
        onSwitchProtocol={(id) => setActiveProtocolId(id)}
        onPrev={() => {
          if (navList.length < 2) return;
          const prev = (activeProtocolIndex - 1 + navList.length) % navList.length;
          setActiveProtocolId(navList[prev].id);
        }}
        onNext={() => {
          if (navList.length < 2) return;
          const next = (activeProtocolIndex + 1 + navList.length) % navList.length;
          setActiveProtocolId(navList[next].id);
        }}
        onSelectTip={handleSelectTipByCode}
        onCopyParams={handleCopyParams}
        copiedParams={activeProtocol && copiedId === activeProtocol.id}
        onCopyMent={handleCopyMent}
        copiedMent={activeProtocol && copiedMentId === activeProtocol.id}
        isOffline={IS_OFFLINE}
      />

      {/* Tip Detail Modal */}
      <TipModal
        tip={activeTip}
        tipImageSrc={getTipImageSrc(activeTip)}
        relatedVariants={tipRelatedVariants}
        relatedProtocols={tipRelatedProtocols}
        showSalesLayer={showSalesLayer}
        onClose={() => setActiveTip(null)}
        onSwitchTip={(t) => setActiveTip(t)}
        onOpenProtocol={(p) => {
          setActiveTip(null);
          setActiveTab('protocols');
          setSelectedCategory('전체');
          setActiveProtocolId(p.id);
        }}
      />

      {/* Verification Memos Modal */}
      {!IS_OFFLINE_CLIENT && isMemoOpen && showSalesLayer && (
        <MemoModal memos={memos} onClose={() => setIsMemoOpen(false)} />
      )}

      {/* 1-Min Help Guide Modal */}
      {isHelpOpen && (
        <HelpModal showSalesLayer={showSalesLayer} onClose={() => setIsHelpOpen(false)} />
      )}

      {/* Server-Auth Admin Login Modal */}
      {!IS_OFFLINE_CLIENT && isLoginModalOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setIsLoginModalOpen(false); }}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.75)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <form
            onSubmit={handleAdminLogin}
            style={{ width: 'min(390px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '22px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>영업 / 관리자 서버 인증</h3>
              <button type="button" onClick={() => setIsLoginModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: '0 0 14px 0', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
              서버 인증 통과 시에만 사내 상담 멘트, 근거·검수 메모, 팁 USD 참고가 데이터가 안전하게 로드됩니다.
            </p>
            <input
              type="password"
              placeholder="관리자 비밀번호"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              autoFocus
              style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.9rem', marginBottom: '10px' }}
            />
            {loginError && (
              <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '10px' }}>{loginError}</div>
            )}
            <button
              type="submit"
              disabled={isLoggingIn}
              style={{ width: '100%', padding: '10px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}
            >
              {isLoggingIn ? '서버 인증 확인 중...' : '인증 확인'}
            </button>
          </form>
        </div>
      )}

      {/* Local Preview Edit / Add Modal */}
      {!IS_OFFLINE && (isAddModalOpen || isEditModalOpen) && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) { setIsAddModalOpen(false); setIsEditModalOpen(false); } }}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(5,10,20,0.78)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto' }}
        >
          <form
            onSubmit={isEditModalOpen ? handleSaveEdit : handleAddProtocol}
            style={{ width: 'min(540px, 100%)', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '16px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                  {isEditModalOpen ? '프로토콜 수정 (로컬 미리보기)' : '새 프로토콜 추가 (로컬 미리보기)'}
                </h3>
                <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '2px' }}>
                  전체 반영은 상단 [JSON] 내보내기 후 저장소에 반영하세요.
                </div>
              </div>
              <button type="button" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="YouTube URL 또는 11자리 ID (선택)"
                value={formData.youtubeUrl}
                onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                style={{ flex: 1, padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }}
              />
              <button
                type="button"
                onClick={() => handleAutoFillFromYoutube()}
                disabled={isFetchingMeta}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0 12px', borderRadius: '8px', border: 'none', backgroundColor: '#0d9488', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                {isFetchingMeta ? <Loader2 size={14} /> : <Sparkles size={14} />} 자동기입
              </button>
            </div>

            <input
              type="text"
              placeholder="술식 영문명"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.86rem' }}
            />
            <input
              type="text"
              placeholder="술식 한글 부제"
              value={formData.koTitle}
              onChange={(e) => setFormData({ ...formData, koTitle: e.target.value })}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.86rem' }}
            />
            <select
              value={formData.lineupId}
              onChange={(e) => setFormData({ ...formData, lineupId: e.target.value })}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.86rem' }}
            >
              {LINEUPS.map((l) => (
                <option key={l.id} value={l.id}>[{l.category.slice(0, 2)}] {l.title}</option>
              ))}
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="text"
                placeholder="Tip (예: MZ6 / RFPT5)"
                value={formData.tip}
                onChange={(e) => setFormData({ ...formData, tip: e.target.value })}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }}
              />
              <input
                type="text"
                placeholder="Power / Hz (예: 1.5W / 30Hz)"
                value={formData.power}
                onChange={(e) => setFormData({ ...formData, power: e.target.value })}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }}
              />
            </div>
            <input
              type="text"
              placeholder="Air / Water (예: Water 50% / Air 40%)"
              value={formData.waterAir}
              onChange={(e) => setFormData({ ...formData, waterAir: e.target.value })}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem' }}
            />
            <textarea
              rows={3}
              placeholder="한 줄 요약"
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #354b6e', backgroundColor: '#0b1220', color: '#fff', fontSize: '0.84rem', resize: 'vertical' }}
            />
            <button
              type="submit"
              style={{ padding: '10px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}
            >
              {isEditModalOpen ? '로컬 수정 저장' : '로컬 추가 완료'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
