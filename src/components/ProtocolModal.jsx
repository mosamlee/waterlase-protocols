import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Copy, Check, ShieldAlert, PlayCircle, Wrench, FileText, Sparkles, Layers, FileImage, Download, FolderDown, Star, Share2, QrCode } from 'lucide-react';
import BROCHURES from '../data/brochures.json';
import BrochureLightbox from './BrochureLightbox';
import SharePreviewModal from './SharePreviewModal';
import SummaryCardModal from './SummaryCardModal';
import QrShareModal from './QrShareModal';

const EVIDENCE_BADGE = {
  ok: { label: '확인됨', bg: 'rgba(34, 197, 94, 0.16)', color: '#4ade80', border: 'rgba(34, 197, 94, 0.35)' },
  lit: { label: '문헌', bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
  mf: { label: '제조사 발표', bg: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.35)' },
  chk: { label: '확인 필요', bg: 'rgba(249, 115, 22, 0.16)', color: '#fb923c', border: 'rgba(249, 115, 22, 0.35)' },
  na: { label: '공식 근거 미확인', bg: 'rgba(168, 85, 247, 0.16)', color: '#c084fc', border: 'rgba(168, 85, 247, 0.35)' },
};

export default function ProtocolModal({
  protocol,
  siblingProtocols,
  showSalesLayer,
  onClose,
  onPrev,
  onNext,
  onSwitchProtocol,
  onSelectTip,
  onCopyParams,
  copiedParams,
  onCopyMent,
  copiedMent,
  isFavorite,
  onToggleFavorite,
  onCardExported,
  isOffline,
}) {
  const [activeBrochureView, setActiveBrochureView] = useState(null);
  const [sharePreviewMode, setSharePreviewMode] = useState(null); // null | 'ment'
  const [isSummaryCardOpen, setIsSummaryCardOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  if (!protocol) return null;

  const linkedBrochures = BROCHURES.filter(
    (b) => (protocol.brochureIds || []).includes(b.id)
  );

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '24px 16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(1220px, 100%)',
          backgroundColor: '#111c30',
          border: '1px solid #2a3d5c',
          borderRadius: '18px',
          overflow: 'hidden',
          boxShadow: '0 30px 90px -20px rgba(0, 0, 0, 0.7)',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #13254b, #0f1b33)',
            borderBottom: '1px solid #24344f',
            padding: '18px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8' }}>{protocol.category}</span>
              {protocol.subGroup && (
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', backgroundColor: 'rgba(148,163,184,0.12)', padding: '2px 8px', borderRadius: '999px' }}>
                  {protocol.subGroup}
                </span>
              )}
              {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && protocol.grade && (
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#e5b85c', backgroundColor: 'rgba(229,184,92,0.14)', border: '1px solid rgba(229,184,92,0.35)', padding: '2px 8px', borderRadius: '999px' }}>
                  근거 등급 {protocol.grade}
                </span>
              )}
              {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && protocol.salesOnly && (
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#fb923c', backgroundColor: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.4)', padding: '2px 8px', borderRadius: '999px' }}>
                  사내 확인 필요 (원장님 뷰 비노출)
                </span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.36rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.01em' }}>
              {protocol.title}
              {protocol.koTitle && (
                <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#94a3b8', marginLeft: '10px' }}>
                  {protocol.koTitle}
                </span>
              )}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {onToggleFavorite && (
              <button
                onClick={() => onToggleFavorite(protocol.id)}
                title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                style={{
                  backgroundColor: isFavorite ? 'rgba(250, 204, 21, 0.18)' : 'rgba(255,255,255,0.08)',
                  border: isFavorite ? '1px solid rgba(250, 204, 21, 0.55)' : '1px solid rgba(255,255,255,0.16)',
                  color: isFavorite ? '#facc15' : '#cbd5e1',
                  borderRadius: '9px',
                  height: '36px',
                  padding: '0 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Star size={15} fill={isFavorite ? '#facc15' : 'none'} />
                {isFavorite ? '찜함' : '즐겨찾기'}
              </button>
            )}
            <button
              onClick={() => setIsSummaryCardOpen(true)}
              title={showSalesLayer ? '원장님께 카톡·문자로 바로 전달할 수 있는 임상 요약 이미지(PNG) 미리보기' : '임상 프로토콜 한 장 요약 이미지(PNG) 보기 · 저장'}
              style={{
                backgroundColor: 'rgba(13, 148, 136, 0.22)',
                border: '1px solid rgba(45, 212, 191, 0.45)',
                color: '#2dd4bf',
                borderRadius: '9px',
                height: '36px',
                padding: '0 11px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.79rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {showSalesLayer ? <Share2 size={14} /> : <FileImage size={14} />}
              {showSalesLayer ? '원장님 전달 이미지' : '한 장 요약'}
            </button>
            {!isOffline && (
              <button
                onClick={() => setIsQrOpen(true)}
                title="이 시술 바로 열기 QR 코드 보기 · 저장"
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.42)',
                  color: '#38bdf8',
                  borderRadius: '9px',
                  height: '36px',
                  padding: '0 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.79rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <QrCode size={14} /> QR
              </button>
            )}
            <button
              onClick={onPrev}
              title="이전 술식 (←)"
              aria-label="이전 술식"
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.16)',
                color: '#f8fafc',
                borderRadius: '9px',
                height: '36px',
                width: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={onNext}
              title="다음 술식 (→)"
              aria-label="다음 술식"
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.16)',
                color: '#f8fafc',
                borderRadius: '9px',
                height: '36px',
                width: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronRight size={18} />
            </button>
            <button
              onClick={onClose}
              title="닫기 (ESC)"
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#f8fafc',
                borderRadius: '9px',
                height: '36px',
                padding: '0 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <X size={16} /> 닫기
            </button>
          </div>
        </div>

        {/* Linked Sub-Protocols Bar within same Lineup */}
        {siblingProtocols && siblingProtocols.length > 1 && (
          <div
            style={{
              padding: '10px 22px',
              backgroundColor: '#0c1526',
              borderBottom: '1px solid #24344f',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px', marginRight: '4px' }}>
              <Layers size={13} color="#38bdf8" /> 연관 세부 프로토콜 ({siblingProtocols.length}):
            </span>
            {siblingProtocols.map((sib) => {
              const active = sib.id === protocol.id;
              return (
                <button
                  key={sib.id}
                  onClick={() => onSwitchProtocol(sib.id)}
                  style={{
                    fontSize: '0.77rem',
                    padding: '5px 11px',
                    borderRadius: '999px',
                    border: active ? '1px solid #38bdf8' : '1px solid #2a3d5c',
                    backgroundColor: active ? 'rgba(56,189,248,0.18)' : '#14223a',
                    color: active ? '#38bdf8' : '#cbd5e1',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {sib.youtubeId ? '🎬 ' : ''}{sib.title}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div
          className="modal-two-col"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
          }}
        >
          {/* Left Pane */}
          <div
            className="modal-left-pane modal-pane-pad"
            style={{
              padding: '20px 22px',
              borderRight: '1px solid #24344f',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            {protocol.youtubeId ? (
              <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#070d19', border: '1px solid #24344f' }}>
                <iframe
                  src={`https://www.youtube.com/embed/${protocol.youtubeId}?rel=0`}
                  title={protocol.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                />
              </div>
            ) : protocol.presetImage && !isOffline ? (
              <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#070d19', border: '1px solid #24344f' }}>
                <img
                  src={protocol.presetImage}
                  alt={`${protocol.title} Waterlase iPlus 장비 화면`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(11,18,32,0.86)', border: '1px solid rgba(56,189,248,0.45)', color: '#38bdf8', fontSize: '0.73rem', fontWeight: 700, padding: '4px 10px', borderRadius: '7px' }}>
                  🖥️ Waterlase iPlus 실제 장비 프리셋 화면
                </span>
              </div>
            ) : (
              <div
                style={{
                  borderRadius: '12px',
                  padding: '18px',
                  background: 'linear-gradient(135deg, rgba(14,165,233,0.12), rgba(15,23,42,0.85))',
                  border: '1px dashed #2e4568',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: 'rgba(56,189,248,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <PlayCircle size={22} color="#38bdf8" />
                </div>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#e2e8f0' }}>Waterlase iPlus 임상 프로토콜</div>
                  <div style={{ fontSize: '0.79rem', color: '#94a3b8', marginTop: '2px', lineHeight: 1.5 }}>
                    아래 단계별 장비 프리셋 세팅, 임상 포인트, 권장 팁 사양을 참고하실 수 있습니다.
                  </div>
                </div>
              </div>
            )}

            {!isOffline && linkedBrochures.length > 0 && (
              <div
                style={{
                  backgroundColor: '#0e1729',
                  border: '1px solid #24344f',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 800, color: '#f8fafc' }}>
                    <FileImage size={15} color="#38bdf8" /> 임상 프로토콜 브로셔 · 증례 카드 ({linkedBrochures.length}종)
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#8da0bc' }}>클릭 시 전체화면 확대 · 저장</span>
                </div>
                {linkedBrochures.map((b) => (
                  <div key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {linkedBrochures.length > 1 && (
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#38bdf8' }}>{b.title}</div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {[
                        { key: 'front', label: '앞면 · 술식 단계', src: b.front },
                        { key: 'back', label: '뒷면 · 증례·근거', src: b.back },
                      ].map((page) => (
                        <div
                          key={page.key}
                          style={{
                            backgroundColor: '#131e33',
                            border: '1px solid #2b3e5c',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <button
                            onClick={() => setActiveBrochureView({ brochure: b, side: page.key })}
                            style={{ padding: 0, border: 'none', background: '#fff', cursor: 'pointer', aspectRatio: '4 / 3', overflow: 'hidden', display: 'block', width: '100%' }}
                          >
                            <img
                              src={page.src}
                              alt={`${b.title} ${page.label}`}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }}
                            />
                          </button>
                          <div style={{ padding: '6px 9px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#cbd5e1' }}>{page.label}</span>
                            <a
                              href={page.src}
                              download={`${b.enTitle.replace(/[^a-z0-9]+/gi, '_')}_${page.key === 'back' ? '뒷면' : '앞면'}.jpg`}
                              onClick={(e) => e.stopPropagation()}
                              title="이미지 저장"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.7rem', fontWeight: 700, color: '#2dd4bf', textDecoration: 'none' }}
                            >
                              <Download size={12} /> 저장
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isOffline && protocol.youtubeId && (
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '-10px' }}>
                ※ 오프라인 환경에서는 YouTube 영상이 재생되지 않을 수 있으며, 아래 프로토콜 표와 임상 포인트는 인터넷 없이 열람됩니다.
              </div>
            )}

            {protocol.nasUrl && (
              <a
                href={protocol.nasUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '11px',
                  backgroundColor: 'rgba(2, 132, 199, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.42)',
                  color: '#e0f2fe',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.83rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <FolderDown size={17} color="#38bdf8" />
                  <span>{protocol.title} 원본 영상 · 자료 다운로드 (메가젠 NAS)</span>
                </span>
                <span style={{ fontSize: '0.76rem', color: '#38bdf8', whiteSpace: 'nowrap' }}>다운로드 ↗</span>
              </a>
            )}

            {protocol.indication && (
              <div
                style={{
                  backgroundColor: 'rgba(229, 184, 92, 0.1)',
                  border: '1px solid rgba(229, 184, 92, 0.28)',
                  borderLeft: '4px solid #e5b85c',
                  borderRadius: '10px',
                  padding: '11px 14px',
                  fontSize: '0.83rem',
                  lineHeight: 1.55,
                  color: '#f3e5c0',
                }}
              >
                <strong style={{ color: '#e5b85c' }}>적응증 · </strong>
                {protocol.indication}
              </div>
            )}

            {/* Step-by-step Protocol Table */}
            <div style={{ border: '1px solid #24344f', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#0e1729' }}>
              <div
                style={{
                  backgroundColor: '#182742',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.84rem', fontWeight: 700, color: '#f8fafc' }}>
                  <FileText size={15} color="#38bdf8" />
                  단계별 세팅 프로토콜
                </div>
                <button
                  onClick={(e) => onCopyParams(protocol, e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid #354b6e',
                    backgroundColor: copiedParams ? 'rgba(34,197,94,0.2)' : '#1e2f4d',
                    color: copiedParams ? '#4ade80' : '#e2e8f0',
                    cursor: 'pointer',
                  }}
                >
                  {copiedParams ? <Check size={13} /> : <Copy size={13} />}
                  {copiedParams ? '복사됨' : '세팅 복사'}
                </button>
              </div>

              <div className="proto-table-desktop">
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#132038', color: '#94a3b8', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px', borderBottom: '1px solid #24344f', fontWeight: 600 }}>단계</th>
                      <th style={{ padding: '8px 10px', borderBottom: '1px solid #24344f', fontWeight: 600, whiteSpace: 'nowrap' }}>Power</th>
                      <th style={{ padding: '8px 10px', borderBottom: '1px solid #24344f', fontWeight: 600, whiteSpace: 'nowrap' }}>Hz</th>
                      <th style={{ padding: '8px 10px', borderBottom: '1px solid #24344f', fontWeight: 600, whiteSpace: 'nowrap' }}>Tip</th>
                      <th style={{ padding: '8px 10px', borderBottom: '1px solid #24344f', fontWeight: 600 }}>모드 · 분사 · 비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(protocol.protocolRows || []).map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #1e2d47' }}>
                        <td style={{ padding: '9px 10px', fontWeight: 700, color: '#e2e8f0', minWidth: '110px' }}>{row.step}</td>
                        <td style={{ padding: '9px 10px', color: '#38bdf8', fontWeight: 600, whiteSpace: 'nowrap' }}>{row.power}</td>
                        <td style={{ padding: '9px 10px', color: '#cbd5e1', whiteSpace: 'nowrap' }}>{row.hz}</td>
                        <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                          {row.tip && row.tip !== '확인 필요' && row.tip !== '장비 화면 기준' ? (
                            <button
                              onClick={() => onSelectTip(row.tip)}
                              style={{
                                backgroundColor: 'rgba(56,189,248,0.14)',
                                color: '#38bdf8',
                                border: '1px solid rgba(56,189,248,0.35)',
                                borderRadius: '6px',
                                padding: '2px 8px',
                                fontSize: '0.77rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                              title={`${row.tip} 팁 사양 보기`}
                            >
                              {row.tip} ↗
                            </button>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>{row.tip}</span>
                          )}
                        </td>
                        <td style={{ padding: '9px 10px', color: '#94a3b8', lineHeight: 1.45 }}>{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards (zero clipping on 390px) */}
              <div className="proto-cards-mobile">
                {(protocol.protocolRows || []).map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#132038',
                      border: '1px solid #24344f',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f8fafc' }}>{row.step}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem' }}>
                      <span style={{ color: '#38bdf8', fontWeight: 700 }}>{row.power}</span>
                      <span style={{ color: '#64748b' }}>·</span>
                      <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{row.hz}</span>
                      <span style={{ color: '#64748b' }}>·</span>
                      {row.tip && row.tip !== '확인 필요' && row.tip !== '장비 화면 기준' ? (
                        <button
                          onClick={() => onSelectTip(row.tip)}
                          style={{
                            backgroundColor: 'rgba(45,212,191,0.14)',
                            color: '#2dd4bf',
                            border: '1px solid rgba(45,212,191,0.35)',
                            borderRadius: '6px',
                            padding: '2px 8px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {row.tip} ↗
                        </button>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>{row.tip}</span>
                      )}
                    </div>
                    {row.note && (
                      <div style={{ fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.5 }}>{row.note}</div>
                    )}
                  </div>
                ))}
              </div>

              {protocol.protocolNote && (
                <div style={{ padding: '9px 12px', fontSize: '0.75rem', color: '#94a3b8', backgroundColor: '#0b1323', lineHeight: 1.5 }}>
                  {protocol.protocolNote}
                </div>
              )}
            </div>

            {protocol.tips && protocol.tips.length > 0 && (
              <div style={{ backgroundColor: '#0e1729', border: '1px solid #24344f', borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.79rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '8px' }}>
                  <Wrench size={14} color="#2dd4bf" />
                  연계 팁 사양 바로보기 <span style={{ fontWeight: 400, color: '#64748b' }}>(클릭 시 팁 사진·직경·길이·적응증 표시)</span>
                </div>
                <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                  {protocol.tips.map((tipCode) => (
                    <button
                      key={tipCode}
                      onClick={() => onSelectTip(tipCode)}
                      style={{
                        backgroundColor: 'rgba(45, 212, 191, 0.12)',
                        border: '1px solid rgba(45, 212, 191, 0.35)',
                        color: '#2dd4bf',
                        borderRadius: '8px',
                        padding: '5px 11px',
                        fontSize: '0.79rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {tipCode} ↗
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Pane */}
          <div className="modal-pane-pad" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '18px', backgroundColor: '#0e1729' }}>
            <div>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '0.87rem', fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={15} /> 임상 포인트 · 절차 가이드
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '9px' }}>
                {(protocol.points || []).map((pt, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontSize: '0.85rem',
                      lineHeight: 1.6,
                      color: '#cbd5e1',
                      paddingLeft: '14px',
                      position: 'relative',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: '0.58em',
                        width: '6px',
                        height: '6px',
                        borderRadius: '2px',
                        backgroundColor: '#38bdf8',
                      }}
                    />
                    {pt.label && <strong style={{ color: '#f8fafc' }}>{pt.label} — </strong>}
                    {pt.text}
                  </li>
                ))}
              </ul>
            </div>

            {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && (
              <>
                {protocol.salesMent && (
                  <div style={{ borderTop: '1px solid #24344f', paddingTop: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <h4 style={{ margin: 0, fontSize: '0.87rem', fontWeight: 700, color: '#e5b85c' }}>
                        🔒 원장님 상담 멘트 (사내 영업 전용)
                      </h4>
                      <button
                        onClick={() => setSharePreviewMode('ment')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '7px',
                          border: '1px solid rgba(229,184,92,0.4)',
                          backgroundColor: copiedMent ? 'rgba(34,197,94,0.2)' : 'rgba(229,184,92,0.14)',
                          color: copiedMent ? '#4ade80' : '#e5b85c',
                          cursor: 'pointer',
                        }}
                      >
                        {copiedMent ? <Check size={13} /> : <Copy size={13} />}
                        {copiedMent ? '멘트 복사됨' : '멘트 복사'}
                      </button>
                    </div>
                    <div
                      style={{
                        backgroundColor: '#131f35',
                        border: '1px solid #2a3d5c',
                        borderLeft: '4px solid #e5b85c',
                        borderRadius: '10px',
                        padding: '13px 15px',
                        fontSize: '0.84rem',
                        lineHeight: 1.72,
                        color: '#e2e8f0',
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {protocol.salesMent}
                    </div>
                  </div>
                )}

                {protocol.evidence && protocol.evidence.length > 0 && (
                  <div style={{ borderTop: '1px solid #24344f', paddingTop: '16px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '0.87rem', fontWeight: 700, color: '#fb923c', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ShieldAlert size={15} /> 근거 · 확인 상태 및 상담 주의사항
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {protocol.evidence.map((ev, idx) => {
                        const badge = EVIDENCE_BADGE[ev.status] || EVIDENCE_BADGE.chk;
                        return (
                          <div
                            key={idx}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'auto 1fr',
                              gap: '10px',
                              alignItems: 'start',
                              fontSize: '0.8rem',
                              lineHeight: 1.55,
                              color: '#cbd5e1',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '6px',
                                backgroundColor: badge.bg,
                                color: badge.color,
                                border: `1px solid ${badge.border}`,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {badge.label}
                            </span>
                            <span>{ev.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {activeBrochureView && (
        <BrochureLightbox
          brochure={activeBrochureView.brochure}
          initialSide={activeBrochureView.side}
          onClose={() => setActiveBrochureView(null)}
        />
      )}

      {isSummaryCardOpen && (
        <SummaryCardModal
          protocol={protocol}
          isSalesContext={Boolean(showSalesLayer)}
          onClose={() => setIsSummaryCardOpen(false)}
          onCompleted={(item) => {
            if (onCardExported) onCardExported(item);
          }}
        />
      )}

      {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && sharePreviewMode && (
        <SharePreviewModal
          protocol={protocol}
          mode={sharePreviewMode}
          onClose={() => setSharePreviewMode(null)}
          onCompleted={(evtType, item) => {
            if (evtType === 'card_share' && onCardExported) onCardExported(item);
            if (evtType === 'ment_copy' && onCopyMent) onCopyMent(item);
          }}
        />
      )}

      {!isOffline && isQrOpen && (
        <QrShareModal protocol={protocol} onClose={() => setIsQrOpen(false)} />
      )}
    </div>
  );
}
