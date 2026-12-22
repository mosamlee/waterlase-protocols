import { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, FileImage } from 'lucide-react';

export default function BrochureLightbox({ brochure, initialSide = 'front', onClose }) {
  const [side, setSide] = useState(initialSide);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!brochure) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setSide('back');
      if (e.key === 'ArrowLeft') setSide('front');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [brochure, onClose]);

  if (!brochure) return null;

  const imgSrc = side === 'back' ? brochure.back : brochure.front;
  const downloadName = `${brochure.enTitle.replace(/[^a-z0-9]+/gi, '_')}_${side === 'back' ? '뒷면' : '앞면'}.jpg`;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.9)',
        backdropFilter: 'blur(6px)',
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(1080px, 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {/* Top Toolbar */}
        <div
          style={{
            backgroundColor: '#131e33',
            border: '1px solid #2b3e5c',
            borderRadius: '14px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '200px' }}>
            <FileImage size={18} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>{brochure.title}</div>
              <div style={{ fontSize: '0.75rem', color: '#8da0bc' }}>{brochure.subtitle}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', backgroundColor: '#0b1220', padding: '3px', borderRadius: '9px', border: '1px solid #24344f' }}>
              <button
                onClick={() => setSide('front')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: side === 'front' ? '#0284c7' : 'transparent',
                  color: side === 'front' ? '#fff' : '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                앞면 (술식 · 세팅)
              </button>
              <button
                onClick={() => setSide('back')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: side === 'back' ? '#0284c7' : 'transparent',
                  color: side === 'back' ? '#fff' : '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                뒷면 (임상 증례 · 근거)
              </button>
            </div>

            <button
              onClick={() => setZoomed((z) => !z)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid #354b6e',
                backgroundColor: '#1b2942',
                color: '#e2e8f0',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
              {zoomed ? '화면 맞춤' : '확대'}
            </button>

            <a
              href={imgSrc}
              download={downloadName}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0d9488',
                color: '#fff',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Download size={14} /> 이미지 저장
            </a>

            <button
              onClick={onClose}
              aria-label="닫기"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 11px',
                borderRadius: '8px',
                border: '1px solid #354b6e',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#f8fafc',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <X size={15} /> 닫기
            </button>
          </div>
        </div>

        {/* Image Stage */}
        <div
          style={{
            backgroundColor: '#0b1220',
            border: '1px solid #24344f',
            borderRadius: '14px',
            padding: '12px',
            overflow: 'auto',
            textAlign: 'center',
            maxHeight: 'calc(100vh - 115px)',
          }}
        >
          <img
            src={imgSrc}
            alt={`${brochure.title} ${side === 'back' ? '뒷면' : '앞면'}`}
            onClick={() => setZoomed((z) => !z)}
            style={{
              width: zoomed ? '1400px' : 'min(860px, 100%)',
              maxWidth: zoomed ? 'none' : '100%',
              height: 'auto',
              borderRadius: '8px',
              cursor: zoomed ? 'zoom-out' : 'zoom-in',
              boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
