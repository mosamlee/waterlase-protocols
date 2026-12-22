import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, HelpCircle, Play, Search, Copy, Wrench, FileImage, FolderDown } from 'lucide-react';

const SLIDES = [
  {
    step: '1 / 4',
    title: '5대 카테고리에서 술식 빠르게 찾기',
    desc: '상단 5대 분야 버튼이나 검색창에 술식명·팁 코드(MZ6, RFPT5 등)를 입력하면 바로 찾을 수 있습니다.',
    visual: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['1. Hygiene', '2. Soft Tissue', '3. Soft & Hard', '4. Esthetics', '5. Endo'].map((c, i) => (
            <span
              key={c}
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                padding: '6px 10px',
                borderRadius: '9px',
                border: i === 2 ? '2px solid #38bdf8' : '1px solid #2b3e5c',
                backgroundColor: i === 2 ? 'rgba(2,132,199,0.28)' : '#131e33',
                color: i === 2 ? '#fff' : '#94a3b8',
                boxShadow: i === 2 ? '0 0 14px rgba(56,189,248,0.35)' : 'none',
              }}
            >
              {c}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#131e33', border: '1.5px solid #38bdf8', borderRadius: '10px', padding: '9px 12px', color: '#e2e8f0', fontSize: '0.8rem' }}>
          <Search size={15} color="#38bdf8" />
          <span>예: <strong>치주</strong>, <strong>비니어</strong>, <strong>MZ6</strong> 검색...</span>
        </div>
      </div>
    ),
  },
  {
    step: '2 / 4',
    title: '임상 영상 · iPlus 장비 프리셋 & 세팅 복사',
    desc: '카드를 누르면 한국어 임상 영상 또는 실제 iPlus 터치스크린 화면과 단계별 세팅 표가 열리고, [세팅 복사]로 미리보기 후 복사할 수 있습니다.',
    visual: (
      <div style={{ backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: 700, color: '#fff', backgroundColor: '#0284c7', padding: '4px 9px', borderRadius: '7px' }}>
            <Play size={12} fill="#fff" /> 한국어 임상 영상 / 🖥️ iPlus 화면
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.73rem', fontWeight: 800, color: '#38bdf8', border: '2px solid #38bdf8', backgroundColor: 'rgba(56,189,248,0.16)', padding: '4px 10px', borderRadius: '8px' }}>
            <Copy size={12} /> 세팅 복사
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', backgroundColor: '#0b1220', padding: '8px 10px', borderRadius: '8px', fontSize: '0.74rem' }}>
          <div><div style={{ color: '#64748b', fontSize: '0.68rem' }}>Power</div><strong style={{ color: '#38bdf8' }}>1.50 W</strong></div>
          <div><div style={{ color: '#64748b', fontSize: '0.68rem' }}>Hz</div><strong style={{ color: '#f8fafc' }}>30 Hz H</strong></div>
          <div><div style={{ color: '#64748b', fontSize: '0.68rem' }}>Air / Wtr</div><strong style={{ color: '#cbd5e1' }}>40 / 50%</strong></div>
        </div>
      </div>
    ),
  },
  {
    step: '3 / 4',
    title: '민트색 팁 배지(MZ6 ↗) 양방향 연계',
    desc: '술식 안의 민트색 팁 배지를 누르면 해당 팁 사진·직경·길이·SKU가 바로 열리고, 반대로 팁에서 연관 술식으로도 바로 이동합니다.',
    visual: (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['RFPT5 ↗', 'MZ6 ↗', 'MZ10 ↗'].map((t, i) => (
            <span
              key={t}
              style={{
                padding: '6px 11px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 800,
                backgroundColor: 'rgba(45,212,191,0.18)',
                border: i === 1 ? '2px solid #2dd4bf' : '1px solid rgba(45,212,191,0.45)',
                color: '#2dd4bf',
                boxShadow: i === 1 ? '0 0 14px rgba(45,212,191,0.35)' : 'none',
              }}
            >
              {t}
            </span>
          ))}
        </div>
        <div style={{ flex: 1, minWidth: '170px', backgroundColor: '#131e33', border: '1px solid #2b3e5c', borderRadius: '10px', padding: '9px 11px', fontSize: '0.74rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Wrench size={16} color="#2dd4bf" />
          <div>
            <strong style={{ color: '#f8fafc', display: 'block' }}>MZ6 · 600μm · 6mm</strong>
            <span style={{ color: '#8da0bc' }}>팁 사진 · 호환 핸드피스 · 적응증</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    step: '4 / 4',
    title: '브로셔 확대 저장 & 개별 NAS 자료실',
    desc: '술식 창과 [가이드·인터뷰] 탭에서 공식 브로셔(10종)를 확대·저장하고, 주요 술식 원본 파일은 NAS 버튼으로 바로 다운로드하세요.',
    visual: (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div style={{ backgroundColor: '#131e33', border: '1.5px solid #38bdf8', borderRadius: '10px', padding: '11px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <FileImage size={18} color="#38bdf8" />
          <strong style={{ fontSize: '0.8rem', color: '#f8fafc' }}>프로토콜 브로셔 10종</strong>
          <span style={{ fontSize: '0.72rem', color: '#8da0bc' }}>앞·뒷면 확대 &amp; 원클릭 저장</span>
        </div>
        <div style={{ backgroundColor: '#131e33', border: '1.5px solid #2dd4bf', borderRadius: '10px', padding: '11px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <FolderDown size={18} color="#2dd4bf" />
          <strong style={{ fontSize: '0.8rem', color: '#f8fafc' }}>메가젠 NAS 자료실 ↗</strong>
          <span style={{ fontSize: '0.72rem', color: '#8da0bc' }}>술식별 개별 다운로드 연결</span>
        </div>
      </div>
    ),
  },
];

export default function HelpModal({ onClose }) {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slide = SLIDES[idx];
  const isLast = idx === SLIDES.length - 1;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.82)',
        backdropFilter: 'blur(6px)',
        zIndex: 85,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (dx < -40) setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
          if (dx > 40) setIdx((i) => Math.max(0, i - 1));
        }}
        style={{
          width: 'min(520px, 100%)',
          backgroundColor: '#111c30',
          border: '1px solid #2b3e5c',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 30px 90px -20px rgba(0, 0, 0, 0.78)',
        }}
      >
        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #13254b, #0f1b33)', borderBottom: '1px solid #24344f', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HelpCircle size={18} color="#38bdf8" />
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
              Waterlase Hub 1분 사용법
            </h3>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.16)', padding: '2px 8px', borderRadius: '999px' }}>
              {slide.step}
            </span>
          </div>
          <button onClick={onClose} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', color: '#f8fafc', borderRadius: '8px', height: '30px', padding: '0 9px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
            <X size={14} /> 닫기
          </button>
        </div>

        {/* Visual Card Stage */}
        <div style={{ padding: '20px 20px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ backgroundColor: '#0b1220', border: '1px solid #24344f', borderRadius: '14px', padding: '18px 16px', minHeight: '140px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {slide.visual}
          </div>

          <div style={{ textAlign: 'center', padding: '0 4px' }}>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc' }}>{slide.title}</h4>
            <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.6, color: '#cbd5e1' }}>{slide.desc}</p>
          </div>

          {/* Step Dots */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '7px' }}>
            {SLIDES.map((s, i) => (
              <button
                key={s.step}
                onClick={() => setIdx(i)}
                aria-label={`${i + 1}단계 보기`}
                style={{
                  width: i === idx ? '22px' : '8px',
                  height: '8px',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor: i === idx ? '#38bdf8' : '#334155',
                  cursor: 'pointer',
                  transition: 'width 0.18s ease',
                  padding: 0,
                }}
              />
            ))}
          </div>
        </div>

        {/* Footer Nav */}
        <div style={{ padding: '12px 18px', borderTop: '1px solid #24344f', backgroundColor: '#0e1729', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 13px',
              borderRadius: '9px',
              border: '1px solid #354b6e',
              backgroundColor: 'transparent',
              color: idx === 0 ? '#475569' : '#cbd5e1',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: idx === 0 ? 'default' : 'pointer',
            }}
          >
            <ChevronLeft size={15} /> 이전
          </button>

          {isLast ? (
            <button
              onClick={onClose}
              style={{ padding: '8px 20px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
            >
              바로 시작하기 ✓
            </button>
          ) : (
            <button
              onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '8px 16px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
            >
              다음 <ChevronRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
