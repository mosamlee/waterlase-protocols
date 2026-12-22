// Generates a clean, client-safe PNG clinical summary card (for KakaoTalk / dentist sharing)
// Strictly excludes all internal sales fields (salesMent, evidences, USD, memos, grade).

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      // Handle very long single Korean tokens without spaces
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        line = chunk;
      } else {
        line = word;
      }
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateProtocolCardBlob(protocol) {
  const W = 1080;
  const PAD = 48;
  const INNER = W - PAD * 2;
  const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

  const presetImg = protocol.presetImage ? await loadImage(protocol.presetImage) : null;

  // Measure dynamic height first using an offscreen context
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d');

  let totalH = 0;
  totalH += 156; // Header
  totalH += 24;

  // Visual block (16:9 image or compact parameter highlight)
  const imgH = presetImg ? Math.round(INNER * (9 / 16)) : 120;
  totalH += imgH + 24;

  // Indication box
  mctx.font = `600 22px ${FONT}`;
  const indLines = protocol.indication ? wrapText(mctx, protocol.indication, INNER - 48) : [];
  const indH = indLines.length > 0 ? 34 + indLines.length * 32 : 0;
  if (indH > 0) totalH += indH + 22;

  // Protocol rows table
  const rows = Array.isArray(protocol.protocolRows) ? protocol.protocolRows : [];
  mctx.font = `500 19px ${FONT}`;
  const rowMetrics = rows.map((r) => {
    const noteLines = wrapText(mctx, r.note || '', 380);
    const stepLines = wrapText(mctx, r.step || '', 235);
    const h = Math.max(54, Math.max(noteLines.length, stepLines.length) * 26 + 24);
    return { r, noteLines, stepLines, h };
  });
  const tableH = rows.length > 0
    ? 56 + 44 + rowMetrics.reduce((s, m) => s + m.h, 0) + (protocol.protocolNote ? 54 : 16)
    : 0;
  if (tableH > 0) totalH += tableH + 24;

  // Clinical points
  const points = Array.isArray(protocol.points) ? protocol.points : [];
  mctx.font = `500 22px ${FONT}`;
  const pointMetrics = points.map((pt) => {
    const full = `${pt.label ? `${pt.label} · ` : ''}${pt.text || ''}`;
    const lines = wrapText(mctx, full, INNER - 64);
    return { lines, h: lines.length * 32 + 14 };
  });
  const pointsH = points.length > 0
    ? 64 + pointMetrics.reduce((s, m) => s + m.h, 0) + 16
    : 0;
  if (pointsH > 0) totalH += pointsH + 24;

  totalH += 84; // Footer

  // Draw actual canvas
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, W, totalH);

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, W, 156);
  grad.addColorStop(0, '#13254b');
  grad.addColorStop(1, '#0f1b33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 156);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 154, W, 2);

  // Brand pill + Category
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`MEGAGEN × Waterlase iPlus   |   ${protocol.category || 'Clinical Protocol'}`, PAD, 52);

  // Protocol Title
  ctx.font = `800 38px ${FONT}`;
  ctx.fillStyle = '#f8fafc';
  const titleText = protocol.title || '';
  ctx.fillText(titleText.length > 42 ? `${titleText.slice(0, 42)}…` : titleText, PAD, 102);

  if (protocol.koTitle) {
    ctx.font = `600 22px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(protocol.koTitle, PAD, 136);
  }

  let y = 180;

  // Visual block
  if (presetImg) {
    ctx.save();
    roundRect(ctx, PAD, y, INNER, imgH, 18);
    ctx.clip();
    ctx.drawImage(presetImg, PAD, y, INNER, imgH);
    ctx.restore();

    ctx.strokeStyle = '#2b3e5c';
    ctx.lineWidth = 2;
    roundRect(ctx, PAD, y, INNER, imgH, 18);
    ctx.stroke();

    // Badge overlay
    roundRect(ctx, PAD + 18, y + 18, 360, 42, 10);
    ctx.fillStyle = 'rgba(11, 18, 32, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.stroke();
    ctx.font = `700 20px ${FONT}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Waterlase iPlus 실제 장비 프리셋 화면', PAD + 34, y + 46);
  } else {
    roundRect(ctx, PAD, y, INNER, imgH, 16);
    ctx.fillStyle = '#131e33';
    ctx.fill();
    ctx.strokeStyle = '#2b3e5c';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cols = [
      { label: '대표 출력 / Hz', val: protocol.power || '-' },
      { label: 'Air / Water', val: protocol.waterAir || '-' },
      { label: '권장 팁', val: protocol.tip || '-' },
    ];
    cols.forEach((c, idx) => {
      const cx = PAD + 28 + idx * Math.floor((INNER - 56) / 3);
      ctx.font = `600 18px ${FONT}`;
      ctx.fillStyle = '#8da0bc';
      ctx.fillText(c.label, cx, y + 44);
      ctx.font = `800 26px ${FONT}`;
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#f8fafc';
      ctx.fillText(String(c.val).slice(0, 22), cx, y + 84);
    });
  }
  y += imgH + 24;

  // Indication box
  if (indH > 0) {
    roundRect(ctx, PAD, y, INNER, indH, 12);
    ctx.fillStyle = 'rgba(229, 184, 92, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 184, 92, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e5b85c';
    ctx.fillRect(PAD, y, 6, indH);

    ctx.font = `600 22px ${FONT}`;
    ctx.fillStyle = '#f3e5c0';
    indLines.forEach((ln, i) => {
      ctx.fillText(ln, PAD + 24, y + 36 + i * 32);
    });
    y += indH + 22;
  }

  // Settings Table
  if (tableH > 0) {
    roundRect(ctx, PAD, y, INNER, tableH, 14);
    ctx.fillStyle = '#131e33';
    ctx.fill();
    ctx.strokeStyle = '#24344f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Table header bar
    ctx.font = `800 23px ${FONT}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('단계별 권장 세팅 프로토콜 (Waterlase iPlus)', PAD + 22, y + 38);

    const thY = y + 56;
    ctx.fillStyle = '#0e1729';
    ctx.fillRect(PAD + 2, thY, INNER - 4, 44);
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('단계', PAD + 22, thY + 29);
    ctx.fillText('Power', PAD + 275, thY + 29);
    ctx.fillText('Hz', PAD + 385, thY + 29);
    ctx.fillText('Tip', PAD + 480, thY + 29);
    ctx.fillText('모드 · 분사 · 비고', PAD + 585, thY + 29);

    let ry = thY + 44;
    rowMetrics.forEach(({ r, noteLines, stepLines, h }) => {
      ctx.fillStyle = '#1e2d47';
      ctx.fillRect(PAD + 16, ry, INNER - 32, 1);

      ctx.font = `700 19px ${FONT}`;
      ctx.fillStyle = '#f8fafc';
      stepLines.forEach((ln, i) => ctx.fillText(ln, PAD + 22, ry + 32 + i * 26));

      ctx.font = `800 20px ${FONT}`;
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(r.power || '-', PAD + 275, ry + 32);

      ctx.font = `600 19px ${FONT}`;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(r.hz || '-', PAD + 385, ry + 32);

      ctx.font = `700 19px ${FONT}`;
      ctx.fillStyle = '#2dd4bf';
      ctx.fillText(r.tip || '-', PAD + 480, ry + 32);

      ctx.font = `500 19px ${FONT}`;
      ctx.fillStyle = '#cbd5e1';
      noteLines.forEach((ln, i) => ctx.fillText(ln, PAD + 585, ry + 32 + i * 26));

      ry += h;
    });

    if (protocol.protocolNote) {
      ctx.font = `500 17px ${FONT}`;
      ctx.fillStyle = '#8da0bc';
      ctx.fillText(`※ ${String(protocol.protocolNote).slice(0, 92)}`, PAD + 22, ry + 32);
    }

    y += tableH + 24;
  }

  // Clinical Points
  if (pointsH > 0) {
    roundRect(ctx, PAD, y, INNER, pointsH, 14);
    ctx.fillStyle = '#131e33';
    ctx.fill();
    ctx.strokeStyle = '#24344f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `800 23px ${FONT}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('임상 포인트 · 시술 절차 가이드', PAD + 24, y + 40);

    let py = y + 74;
    ctx.font = `500 22px ${FONT}`;
    pointMetrics.forEach(({ lines, h }) => {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(PAD + 30, py - 7, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      lines.forEach((ln, i) => {
        ctx.fillText(ln, PAD + 46, py + i * 32);
      });
      py += h;
    });
    y += pointsH + 24;
  }

  // Footer
  ctx.fillStyle = '#1e2d47';
  ctx.fillRect(PAD, y, INNER, 1.5);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Waterlase Clinical Hub · 메가젠임플란트', PAD, y + 38);
  ctx.font = `500 18px ${FONT}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText('※ 실제 시술 시 장비 터치스크린 표시값 및 조직 반응을 최종 기준으로 확인하세요.', PAD, y + 66);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('이미지 생성에 실패했습니다.'));
    }, 'image/png');
  });
}

export async function shareOrDownloadProtocolCard(protocol, { preferShare = false } = {}) {
  const blob = await generateProtocolCardBlob(protocol);
  const safeName = String(protocol.title || 'protocol').replace(/[^a-z0-9가-힣]+/gi, '_').slice(0, 40);
  const filename = `Waterlase_${safeName}.png`;

  if (preferShare && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Waterlase iPlus · ${protocol.title}`,
          text: `${protocol.title}${protocol.koTitle ? ` (${protocol.koTitle})` : ''} 임상 프로토콜 요약`,
          files: [file],
        });
        return 'shared';
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
