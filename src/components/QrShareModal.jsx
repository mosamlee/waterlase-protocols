import { useState, useEffect } from 'react';
import { X, Download, Copy, Check, ExternalLink, QrCode } from 'lucide-react';
import QRCode from 'qrcode';

export default function QrShareModal({ protocol, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://waterlase-protocols.vercel.app';
  const targetUrl = protocol ? `${origin}/?p=${encodeURIComponent(protocol.id)}` : '';

  useEffect(() => {
    if (!protocol || !targetUrl) return;
    let cancelled = false;
    (async () => {
      try {
        // Generate high-res QR code on a labeled white canvas for clean printing & scanning
        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, targetUrl, {
          width: 720,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        });

        const W = 840;
        const H = 980;
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        // Top accent bar
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 0, W, 14);

        const FONT = '"Pretendard", "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';

        ctx.font = `800 24px ${FONT}`;
        ctx.fillStyle = '#0284c7';
        ctx.fillText('MEGAGEN × Waterlase iPlus', W / 2, 62);

        ctx.font = `800 32px ${FONT}`;
        ctx.fillStyle = '#0f172a';
        const title = protocol.title.length > 32 ? `${protocol.title.slice(0, 32)}…` : protocol.title;
        ctx.fillText(title, W / 2, 108);

        if (protocol.koTitle) {
          ctx.font = `600 22px ${FONT}`;
          ctx.fillStyle = '#475569';
          ctx.fillText(protocol.koTitle.slice(0, 36), W / 2, 144);
        }

        // Draw QR centered
        ctx.drawImage(qrCanvas, (W - 720) / 2, 168, 720, 720);

        // Bottom scan prompt
        ctx.font = `700 22px ${FONT}`;
        ctx.fillStyle = '#0f172a';
        ctx.fillText('스마트폰 카메라로 스캔하면 해당 임상 프로토콜이 바로 열립니다', W / 2, 922);

        ctx.font = `500 17px ${FONT}`;
        ctx.fillStyle = '#64748b';
        ctx.fillText(targetUrl, W / 2, 954);

        if (!cancelled) setQrDataUrl(out.toDataURL('image/png'));
      } catch {
        // Fallback plain QR
        try {
          const url = await QRCode.toDataURL(targetUrl, { width: 512, margin: 2 });
          if (!cancelled) setQrDataUrl(url);
        } catch { /* ignore */ }
      }
    })();
    return () => { cancelled = true; };
  }, [protocol, targetUrl]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!protocol) return null;

  const safeName = String(protocol.title || 'protocol').replace(/[^a-z0-9가-힣]+/gi, '_').slice(0, 40);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = targetUrl;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.84)',
        backdropFilter: 'blur(6px)',
        zIndex: 98,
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
          width: 'min(440px, 100%)',
          backgroundColor: '#111c30',
          border: '1px solid #2b3e5c',
          borderRadius: '18px',
          overflow: 'hidden',
          boxShadow: '0 25px 70px rgba(0,0,0,0.75)',
        }}
      >
        <div style={{ padding: '14px 18px', background: 'linear-gradient(135deg, #13254b, #0f1b33)', borderBottom: '1px solid #24344f', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <QrCode size={18} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#f8fafc' }}>시술 직통 QR 코드</div>
              <div style={{ fontSize: '0.74rem', color: '#8da0bc' }}>{protocol.title}</div>
            </div>
          </div>
          <button onClick={onClose} aria-label="닫기" style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '5px 9px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
            <X size={14} /> 닫기
          </button>
        </div>

        <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '100%', backgroundColor: '#ffffff', borderRadius: '12px', padding: '8px', display: 'flex', justifyContent: 'center' }}>
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`${protocol.title} QR 코드`} style={{ width: 'min(320px, 100%)', height: 'auto', display: 'block', borderRadius: '8px' }} />
            ) : (
              <div style={{ padding: '90px 20px', color: '#64748b', fontSize: '0.84rem' }}>QR 생성 중...</div>
            )}
          </div>

          <div style={{ width: '100%', backgroundColor: '#0b1220', border: '1px solid #24344f', borderRadius: '9px', padding: '8px 10px', fontSize: '0.75rem', color: '#94a3b8', wordBreak: 'break-all', textAlign: 'center' }}>
            {targetUrl}
          </div>

          <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              onClick={handleCopyLink}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '9px 12px', borderRadius: '9px', border: '1px solid #354b6e', backgroundColor: copied ? 'rgba(34,197,94,0.2)' : '#1b2942', color: copied ? '#4ade80' : '#f8fafc', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? '링크 복사됨' : '직통 링크 복사'}
            </button>
            <a
              href={qrDataUrl || '#'}
              download={`QR_Waterlase_${safeName}.png`}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '9px 12px', borderRadius: '9px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none' }}
            >
              <Download size={14} /> QR PNG 저장
            </a>
          </div>

          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            새 창에서 직통 링크 테스트 열기 <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
}
