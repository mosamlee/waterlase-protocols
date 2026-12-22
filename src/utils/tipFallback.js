export function makeTipFallbackSvg(tip) {
  const code = (tip?.tipCodes && tip.tipCodes[0]) || tip?.sku || 'TIP';
  const compat = tip?.isWaterlase ? 'Waterlase iPlus · Express' : 'BIOLASE Tip';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f1f5f9"/>
        <stop offset="100%" stop-color="#e2e8f0"/>
      </linearGradient>
    </defs>
    <rect width="320" height="220" rx="14" fill="url(#bg)"/>
    <rect x="148" y="28" width="24" height="58" rx="6" fill="#0ea5e9"/>
    <polygon points="154,86 166,86 162,138 158,138" fill="#334155"/>
    <text x="160" y="170" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="22" fill="#0f172a">${code}</text>
    <text x="160" y="194" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#475569">${compat}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
