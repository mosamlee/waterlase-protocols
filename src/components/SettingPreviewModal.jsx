import { useState, useEffect } from 'react';
import { X, Copy, Check, Share2, FileText } from 'lucide-react';

function formatProtocolSettings(item) {
  if (!item) return '';
  const rowsText = (item.protocolRows || [])
    .map((r) => `• ${r.step}: ${r.power} / ${r.hz} / ${r.tip}${r.note ? ` (${r.note})` : ''}`)
    .join('\n');
  return [
    `[Waterlase iPlus · ${item.title}${item.koTitle ? ` (${item.koTitle})` : ''}]`,
    `권장 Tip: ${item.tip || '-'}`,
    `대표 출력: ${item.power || '-'}`,
    `Air / Water: ${item.waterAir || '-'}`,
    rowsText ? `\n[단계별 권장 세팅]\n${rowsText}` : '',
    '\n※ 실제 시술 시 장비 화면 표시값과 조직 반응을 최종 기준으로 확인하세요.',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function SettingPreviewModal({ protocol, onClose, onCopied }) {
  const [text, setText] = useState(() => formatProtocolSettings(protocol));
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!protocol) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setMsg('세팅이 클립보드에 복사되었습니다 ✓');
      if (onCopied) onCopied(protocol);
      setTimeout(() => setMsg(''), 2200);
    } catch {
      setMsg('복사에 실패했습니다.');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Waterlase iPlus · ${protocol.title}`,
          text,
        });
        setMsg('공유 완료 ✓');
        if (onCopied) onCopied(protocol);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    handleCopy();
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.82)',
        backdropFilter: 'blur(6px)',
        zIndex: 95,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(540px, 100%)',
          maxHeight: '90vh',
          backgroundColor: '#111c30',
          border: '1px solid #2b3e5c',
          borderRadius: '18px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 70px rgba(0,0,0,0.75)',
        }}
      >
        <div style={{ padding: '14px 18px', background: 'linear-gradient(135deg, #13254b, #0f1b33)', borderBottom: '1px solid #24344f', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={17} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#f8fafc' }}>세팅 복사 미리보기</div>
              <div style={{ fontSize: '0.75rem', color: '#8da0bc' }}>{protocol.title}</div>
            </div>
          </div>
          <button onClick={onClose} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
            <X size={15} /> 닫기
          </button>
        </div>

        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            아래 내용이 복사됩니다. 필요하면 복사 전 메모를 살짝 추가하실 수 있습니다.
          </div>
          <textarea
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              border: '1px solid #354b6e',
              backgroundColor: '#0b1220',
              color: '#f8fafc',
              fontSize: '0.84rem',
              lineHeight: 1.6,
              fontFamily: 'inherit',
              resize: 'vertical',
            }}
          />
        </div>

        <div style={{ padding: '12px 18px', borderTop: '1px solid #24344f', backgroundColor: '#0e1729', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4ade80' }}>{msg}</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={handleCopy}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '9px 15px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {msg.includes('복사') ? <Check size={15} /> : <Copy size={15} />} 세팅 복사
            </button>
            {typeof navigator !== 'undefined' && navigator.share && (
              <button
                onClick={handleShare}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '9px 14px', borderRadius: '9px', border: 'none', backgroundColor: '#0d9488', color: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Share2 size={15} /> 공유
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
