import { useState, useEffect } from 'react';
import { X, Download, Share2, ShieldCheck, FileImage } from 'lucide-react';
import { generateProtocolCardBlob } from '../utils/protocolCardImage';

export default function SummaryCardModal({ protocol, isSalesContext = false, onClose, onCompleted }) {
  const [imgUrl, setImgUrl] = useState('');
  const [imgBlob, setImgBlob] = useState(null);
  const [loadingImg, setLoadingImg] = useState(true);
  const [imgError, setImgError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (!protocol) return;
    let cancelled = false;
    let objectUrl = '';
    (async () => {
      try {
        const blob = await generateProtocolCardBlob(protocol);
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setImgBlob(blob);
        setImgUrl(objectUrl);
      } catch {
        if (!cancelled) setImgError('요약 이미지를 생성하지 못했습니다.');
      } finally {
        if (!cancelled) setLoadingImg(false);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [protocol]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!protocol) return null;

  const safeName = String(protocol.title || 'protocol').replace(/[^a-z0-9가-힣]+/gi, '_').slice(0, 40);
  const filename = `Waterlase_${safeName}.png`;

  const handleDownload = () => {
    if (!imgUrl) return;
    const a = document.createElement('a');
    a.href = imgUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setActionMsg('PNG 이미지가 저장되었습니다 ✓');
    if (onCompleted) onCompleted(protocol);
    setTimeout(() => setActionMsg(''), 2200);
  };

  const handleNativeShare = async () => {
    if (!imgBlob) return;
    try {
      const file = new File([imgBlob], filename, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Waterlase iPlus · ${protocol.title}`,
          text: `${protocol.title}${protocol.koTitle ? ` (${protocol.koTitle})` : ''} 임상 프로토콜 한 장 요약`,
          files: [file],
        });
        setActionMsg('공유 완료 ✓');
        if (onCompleted) onCompleted(protocol);
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    handleDownload();
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.86)',
        backdropFilter: 'blur(6px)',
        zIndex: 95,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(760px, 100%)',
          maxHeight: '92vh',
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
            <FileImage size={18} color="#2dd4bf" />
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#f8fafc' }}>
                {isSalesContext ? '원장님 전달용 이미지 미리보기' : '임상 프로토콜 한 장 요약'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#8da0bc' }}>{protocol.title}</div>
            </div>
          </div>
          <button onClick={onClose} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
            <X size={15} /> 닫기
          </button>
        </div>

        <div style={{ padding: '16px 18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {import.meta.env.VITE_HUB_MODE !== 'offline-client' && isSalesContext && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.35)', borderRadius: '9px', padding: '8px 12px', fontSize: '0.78rem', color: '#bbf7d0' }}>
              <ShieldCheck size={15} color="#4ade80" />
              <span><strong>외부 전달 안전본:</strong> 사내 전용 정보는 자동으로 제외되고 임상 세팅·포인트만 포함됩니다.</span>
            </div>
          )}

          <div style={{ backgroundColor: '#0b1220', border: '1px solid #24344f', borderRadius: '12px', padding: '10px', textAlign: 'center', maxHeight: '60vh', overflowY: 'auto' }}>
            {loadingImg ? (
              <div style={{ padding: '60px 20px', color: '#94a3b8', fontSize: '0.86rem' }}>한 장 요약 이미지를 생성하는 중...</div>
            ) : imgError ? (
              <div style={{ padding: '40px 20px', color: '#f87171', fontSize: '0.86rem' }}>{imgError}</div>
            ) : (
              <img src={imgUrl} alt={`${protocol.title} 한 장 요약`} style={{ width: '100%', height: 'auto', borderRadius: '8px', display: 'block' }} />
            )}
          </div>
        </div>

        <div style={{ padding: '12px 18px', borderTop: '1px solid #24344f', backgroundColor: '#0e1729', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4ade80' }}>{actionMsg}</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={handleDownload}
              disabled={!imgUrl}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '9px 14px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: '#1b2942', color: '#f8fafc', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Download size={15} /> PNG 저장
            </button>
            <button
              onClick={handleNativeShare}
              disabled={!imgBlob}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '9px 15px', borderRadius: '9px', border: 'none', backgroundColor: '#0d9488', color: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Share2 size={15} /> {isSalesContext ? '카톡 · 앱 공유' : '공유하기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
