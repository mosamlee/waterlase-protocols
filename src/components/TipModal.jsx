import { X, ArrowUpRight, Tag } from 'lucide-react';
import { makeTipFallbackSvg } from '../utils/tipFallback';

export default function TipModal({
  tip,
  tipImageSrc,
  relatedVariants,
  relatedProtocols,
  showSalesLayer,
  onClose,
  onSwitchTip,
  onOpenProtocol,
}) {
  if (!tip) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(980px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#111c30',
          border: '1px solid #2a3d5c',
          borderRadius: '18px',
          boxShadow: '0 30px 90px -20px rgba(0, 0, 0, 0.75)',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #13254b, #0f1b33)',
            borderBottom: '1px solid #24344f',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2dd4bf' }}>SKU {tip.sku}</span>
              <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{tip.compat}</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc' }}>{tip.name}</h3>
          </div>
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#f8fafc',
              borderRadius: '9px',
              height: '34px',
              padding: '0 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <X size={16} /> 닫기
          </button>
        </div>

        {/* Variant Switcher (single horizontal swipe row on mobile so tip photo stays above fold) */}
        {relatedVariants && relatedVariants.length > 1 && (
          <div className="hub-tip-variants">
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginRight: '4px', whiteSpace: 'nowrap', flexShrink: 0 }}>규격({relatedVariants.length}):</span>
            {relatedVariants.map((v) => {
              const active = v.id === tip.id;
              return (
                <button
                  key={v.id}
                  onClick={() => onSwitchTip(v)}
                  style={{
                    fontSize: '0.75rem',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: active ? '1px solid #2dd4bf' : '1px solid #2c3f60',
                    backgroundColor: active ? 'rgba(45,212,191,0.16)' : '#152238',
                    color: active ? '#2dd4bf' : '#cbd5e1',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div
          className="tip-modal-body"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.15fr)',
            gap: '20px',
            padding: '20px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '260px',
                border: '1px solid #24344f',
              }}
            >
              <img
                src={tipImageSrc}
                alt={tip.name}
                onError={(e) => {
                  if (!e.currentTarget.dataset.fallback) {
                    e.currentTarget.dataset.fallback = '1';
                    e.currentTarget.src = makeTipFallbackSvg(tip);
                  }
                }}
                style={{ maxWidth: '100%', maxHeight: '280px', objectFit: 'contain' }}
              />
            </div>

            {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && tip.priceUsd && (
              <div
                style={{
                  backgroundColor: 'rgba(229, 184, 92, 0.12)',
                  border: '1px solid rgba(229, 184, 92, 0.35)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '0.78rem', color: '#e5b85c', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Tag size={14} /> BIOLASE 미국 스토어 참고가 (사내 전용)
                </span>
                <strong style={{ fontSize: '1.15rem', color: '#fbbf24' }}>{tip.priceUsd}</strong>
              </div>
            )}

            {tip.tipCodes && tip.tipCodes.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {tip.tipCodes.map((c) => (
                  <span
                    key={c}
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(56,189,248,0.14)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56,189,248,0.3)',
                    }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              className="tip-desc"
              style={{ fontSize: '0.86rem' }}
              dangerouslySetInnerHTML={{ __html: tip.descriptionHtml }}
            />

            {relatedProtocols && relatedProtocols.length > 0 && (
              <div style={{ borderTop: '1px solid #24344f', paddingTop: '14px' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#38bdf8', marginBottom: '10px' }}>
                  이 팁을 사용하는 임상 프로토콜 ({relatedProtocols.length}건)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {relatedProtocols.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onOpenProtocol(p)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        textAlign: 'left',
                        padding: '9px 12px',
                        borderRadius: '9px',
                        backgroundColor: '#16243d',
                        border: '1px solid #263959',
                        color: '#f8fafc',
                        cursor: 'pointer',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                          {p.youtubeId ? '🎬 ' : ''}{p.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          {p.koTitle} · {p.category}
                        </div>
                      </div>
                      <ArrowUpRight size={16} color="#38bdf8" style={{ flexShrink: 0 }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
