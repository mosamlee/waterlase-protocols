import fs from 'node:fs';
import path from 'node:path';

const SOURCE_DIR = 'E:\\요청\\BIOLASE\\@BIOLASE 배포\\기존 자료(손행곤 과장)';
const SALES_HTML = path.join(SOURCE_DIR, 'Waterlase iPlus 영업임상활용.html');
const TIPS_HTML = path.join(SOURCE_DIR, 'biolase_tips_한글.html');
const OUT_DIR = path.resolve(process.cwd(), 'src', 'data');

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Parse 영업임상활용.html
const salesRaw = fs.readFileSync(SALES_HTML, 'utf-8');
const dataMatch = salesRaw.match(/const DATA = (\[.*?\]);\s*\n/s);
const memoMatch = salesRaw.match(/const MEMO = (\[.*?\]);\s*\n/s);
if (!dataMatch || !memoMatch) {
  throw new Error('Failed to locate DATA or MEMO in Waterlase iPlus 영업임상활용.html');
}
const rawData = JSON.parse(dataMatch[1]);
const rawMemos = JSON.parse(memoMatch[1]);

const CAT = {
  HYGIENE: '1. Hygiene Care – Inflammation Control',
  SOFT: '2. Soft Tissue Cutting',
  SOFT_HARD: '3. Soft & Hard Tissue – Definitive Treatment',
  ESTHETICS: '4. Esthetics',
  ENDO: '5. Endodontics',
};

// Category & subgroup mapping strictly following reference image ("카테고리별 임상 프로토콜 구성")
const MAPPING = {
  '01': { category: CAT.HYGIENE, subGroup: 'Initial Periodontal & Peri-implant Treatment', title: 'Periodontitis (REPAIR Perio)', youtubeId: 'di-9LKU-Xj8', model: 'Waterlase iPlus' },
  '08': { category: CAT.HYGIENE, subGroup: 'Initial Periodontal & Peri-implant Treatment' },
  '14': { category: CAT.HYGIENE, subGroup: 'Hygiene Care' },

  '03': { category: CAT.SOFT, subGroup: 'Gingivectomy' },
  '19': { category: CAT.SOFT, subGroup: 'Frenectomy' },
  '20': { category: CAT.SOFT, subGroup: 'Frenectomy' },
  '21': { category: CAT.SOFT, subGroup: 'Soft Tissue Cutting' },
  '22': { category: CAT.SOFT, subGroup: 'Soft Tissue Cutting' },

  '17': { category: CAT.SOFT_HARD, subGroup: 'Crown Lengthening' },
  '18': { category: CAT.SOFT_HARD, subGroup: 'Crown Lengthening' },
  '23': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment', title: 'Peri-Implantitis (REPAIR Implant)', youtubeId: 'oaY5PYkLFf8', model: 'Waterlase iPlus' },
  '24': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment' },
  '26': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment' },
  '27': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment' },
  '15': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment' },
  '16': { category: CAT.SOFT_HARD, subGroup: 'Advanced Periodontitis & Peri-implantitis Treatment' },

  '04': { category: CAT.ESTHETICS, subGroup: 'Esthetic Soft Tissue Management' },
  '09': { category: CAT.ESTHETICS, subGroup: 'Crown/Veneer Removal', title: 'Veneer Removal', youtubeId: '0zoU_VVlFcg', model: 'Waterlase iPlus / Express' },
  // '10' is merged into '09' (Veneer Removal)
  '28': { category: CAT.ESTHETICS, subGroup: 'Class V Restoration' },
  '29': { category: CAT.ESTHETICS, subGroup: 'Class V Restoration' },
  '30': { category: CAT.ESTHETICS, subGroup: 'Class V Restoration' },
  '31': { category: CAT.ESTHETICS, subGroup: 'Class V Restoration' },

  '05': { category: CAT.ENDO, subGroup: 'Root Canal Disinfection' },
  '06': { category: CAT.ENDO, subGroup: 'Root Canal Disinfection' },
  '33': { category: CAT.ENDO, subGroup: 'Endodontics' },
  '35': { category: CAT.ENDO, subGroup: 'Endodontics' },
  '32': { category: CAT.ENDO, subGroup: 'Endodontics', salesOnly: true },
  '34': { category: CAT.ENDO, subGroup: 'Endodontics', salesOnly: true },
};

function parsePoint(htmlStr) {
  const m = htmlStr.match(/^<b>(.*?)<\/b>\s*[—–-]\s*(.*)$/s);
  if (m) {
    return { label: m[1].trim(), text: m[2].replace(/<[^>]+>/g, '').trim() };
  }
  return { label: '', text: htmlStr.replace(/<[^>]+>/g, '').trim() };
}

function extractWaterAir(note = '') {
  const m = note.match(/(Air\s*[^·]+?\/\s*Water\s*[^·]+|Water\s*[^·]+?\/\s*Air\s*[^·]+)/i);
  return m ? m[1].trim() : '장비 화면 기준';
}

const byId = Object.fromEntries(rawData.map((d) => [d.id, d]));

const protocols = [];

// Add existing Fibroma Removal (curated YouTube video not in HTML 29)
protocols.push({
  id: 'fibroma-removal',
  sourceId: 'hub-fibroma',
  title: 'Fibroma Removal',
  koTitle: '섬유종 제거술',
  category: CAT.SOFT,
  subGroup: 'Fibroma Removal',
  model: 'Waterlase iPlus',
  youtubeId: 'rI90LuRUJj0',
  tips: ['MZ6'],
  tip: 'MZ6',
  power: '0.5W - 2.75W / 40Hz - 50Hz',
  waterAir: 'Water 1% - 40% / Air 20%',
  summary: '출혈 없이 정밀하게 연조직을 절제(Soft Tissue Cutting)하고 지혈하는 프로토콜.',
  headline: '절제와 지혈을 한 장비로 정밀하게 진행하는 섬유종 제거',
  indication: '섬유종 제거, 구강 연조직 절개·절제 (iPlus 사용설명서 §2)',
  points: [
    { label: 'Step 1 · 절제 라인 디자인', text: '절제 라인 디자인 및 마킹' },
    { label: 'Step 2 · 연조직 절제', text: '접촉식 팁으로 부드러운 핸들링 절제' },
    { label: 'Step 3 · 지혈 및 정리', text: '주변 연조직 지혈 및 경계 정리 (제거된 병소는 조직병리 검사 의뢰)' },
  ],
  protocolRows: [
    { step: '섬유종 절제', power: '0.5~2.75 W', hz: '40~50 Hz', tip: 'MZ6', note: 'Water 1~40% / Air 20% · 조직 반응에 따라 조정' },
  ],
  protocolNote: '설정값은 가장 낮은 권장 출력에서 시작해 조직 반응을 보며 조정하고, 제거한 병소는 조직병리 검사를 의뢰합니다.',
  salesMent: '',
  evidence: [
    { status: 'ok', text: 'iPlus 사용설명서 §2 연조직 적응증에 섬유종 제거(Fibroma removal) 수록 — WaterLase iPlus User Manual' },
    { status: 'chk', text: '레이저로 제거한 종물·병소 조직은 모두 조직병리 검사 의뢰 필수 (사용설명서 §2·§5)' },
  ],
  grade: 'A',
  salesOnly: false,
});

// Add existing Crown Removal (curated YouTube video not in HTML 29)
protocols.push({
  id: 'crown-removal',
  sourceId: 'hub-crown',
  title: 'Crown Removal',
  koTitle: '크라운 제거술 (도재·세라믹)',
  category: CAT.ESTHETICS,
  subGroup: 'Crown/Veneer Removal',
  model: 'Waterlase iPlus',
  youtubeId: 'UXMpwJBNNNA',
  tips: ['MZ6', 'MZ10'],
  tip: 'MZ6 / MZ10',
  power: '4.5W / 20Hz',
  waterAir: 'Water 50% / Air 50%',
  summary: '도재·세라믹 크라운을 버로 갈아내지 않고 접착층에 작용해 비침습 탈락을 유도하는 프로토콜.',
  headline: '지대치 손상을 최소화하는 도재·세라믹 크라운 제거',
  indication: '도재·세라믹 보철물(크라운·비니어) 제거. 금속·PFM 제외 (Express 사용설명서)',
  points: [
    { label: 'Step 1 · 마진 및 교합면 조사', text: '보철물 마진 및 교합면 중심 레이저 스캐닝 조사' },
    { label: 'Step 2 · 접착 결합 파괴', text: '접착 레진 시멘트 결합 파괴 유도 (크라운 최대 권장 시간 5분 이내)' },
    { label: 'Step 3 · 탈락 및 평가', text: '지대치 손상 없이 안전한 탈락 확인 (시간 내 미탈락 시 기존 방법 전환)' },
  ],
  protocolRows: [
    { step: '크라운 제거', power: '4.5 W', hz: '20 Hz', tip: 'MZ6', note: 'Water 50% / Air 50% · 최대 5분 이내' },
  ],
  protocolNote: '금속 또는 PFM(도재 용착 금속) 크라운에는 사용하지 않으며, 권장 시간을 초과하면 치수 과열 위험이 있습니다.',
  salesMent: '',
  evidence: [
    { status: 'ok', text: 'Express 사용설명서: 도재·세라믹 보철물 제거 절차, 크라운 최대 5분, 금속·PFM 사용 금지' },
    { status: 'chk', text: '최대 시간 안에 제거되지 않거나 밝은 빛이 번쩍이면 중단하고 기계적 제거로 전환' },
  ],
  grade: 'A·B',
  salesOnly: false,
});

// Convert the 29 HTML items (merging 10 into 09)
for (const d of rawData) {
  if (d.id === '10') continue; // merged into 09 Veneer Removal
  const map = MAPPING[d.id];
  if (!map) {
    throw new Error(`Unmapped procedure id: ${d.id} (${d.ko})`);
  }

  let points = d.pts.map(parsePoint);
  let evidence = d.ev.map(([status, text]) => ({ status, text }));
  let salesMent = d.ment;

  if (d.id === '09' && byId['10']) {
    const c10 = byId['10'];
    points = [
      ...points,
      ...c10.pts.map(parsePoint).filter((p) => !points.some((x) => x.label === p.label)),
    ];
    for (const [status, text] of c10.ev) {
      if (!evidence.some((e) => e.text === text)) {
        evidence.push({ status, text });
      }
    }
    salesMent = `${d.ment}\n\n[임상 영상 안내 참고]\n${c10.ment}`;
  }

  const rows = (d.proto?.rows || []).map(([step, power, hz, tip, note]) => ({
    step,
    power,
    hz,
    tip,
    note: note || '',
  }));

  const firstRow = rows[0];
  const repPower =
    d.id === '01'
      ? '1.5W / 30Hz - 75Hz'
      : d.id === '23'
        ? '1.5W / 30Hz - 50Hz'
        : d.id === '09'
          ? '3.5W / 20Hz (3.0~5.0W)'
          : firstRow && firstRow.power !== '확인 필요'
            ? `${firstRow.power} / ${firstRow.hz}`
            : '장비 프리셋 확인';

  const repWaterAir =
    d.id === '01'
      ? 'Air 40% / Water 50%'
      : d.id === '23'
        ? 'Air 40% / Water 50%'
        : d.id === '09'
          ? 'Water 50% / Air 50%'
          : firstRow
            ? extractWaterAir(firstRow.note)
            : '장비 화면 기준';

  const cleanTips = (d.tip || []).filter((t) => t !== 'iPlus 프리셋');
  if (d.id === '09' && !cleanTips.includes('MZ6')) {
    cleanTips.unshift('MZ6');
  }

  protocols.push({
    id: `proto-${d.id}`,
    sourceId: d.id,
    title: map.title || d.ko,
    koTitle: d.en,
    category: map.category,
    subGroup: map.subGroup,
    model: map.model || 'Waterlase iPlus',
    youtubeId: map.youtubeId || null,
    tips: cleanTips,
    tip: cleanTips.length > 0 ? cleanTips.join(' / ') : 'iPlus 프리셋',
    power: repPower,
    waterAir: repWaterAir,
    summary: d.hook,
    headline: d.head,
    indication: d.indi,
    points,
    protocolRows: rows,
    protocolNote: d.proto?.note || '',
    salesMent,
    evidence,
    grade: d.grade,
    salesOnly: Boolean(map.salesOnly),
  });
}

// Sort so curated YouTube videos come first, then by category order & sourceId
const catOrder = Object.values(CAT);
protocols.sort((a, b) => {
  const va = a.youtubeId ? 0 : 1;
  const vb = b.youtubeId ? 0 : 1;
  if (va !== vb) return va - vb;
  const ca = catOrder.indexOf(a.category);
  const cb = catOrder.indexOf(b.category);
  if (ca !== cb) return ca - cb;
  return a.title.localeCompare(b.title);
});

const memos = rawMemos.map(([title, detail]) => ({ title, detail }));

// 2. Parse biolase_tips_한글.html
const tipsRaw = fs.readFileSync(TIPS_HTML, 'utf-8');
const tipsMatch = tipsRaw.match(/const D=(\[.*?\]);/s);
if (!tipsMatch) {
  throw new Error('Failed to locate D array in biolase_tips_한글.html');
}
const rawTips = JSON.parse(tipsMatch[1]);

const TIP_CODE_RE = /\b(RFPT\d+|RFT\d+|SFT\d+|MGG\d+|MG\d+|MZ\d+|MT\d+|MC\d+|MX\d+|MD\d+|PI\d+|E\d+|G\d+|Z\d+|C\d+)\b/g;

const tips = rawTips.map((item, idx) => {
  const skuMatch = item.t.match(/^(\d+)\s*-\s*(.*)$/);
  const sku = skuMatch ? skuMatch[1] : `TIP-${idx + 1}`;
  const name = skuMatch ? skuMatch[2].trim() : item.t;
  const codeSet = new Set();
  const hay = `${item.t} ${item.d.replace(/<[^>]+>/g, ' ')}`;
  for (const m of item.t.matchAll(TIP_CODE_RE)) {
    codeSet.add(m[1].toUpperCase());
  }
  // Also catch RFT2/RFT3 inside kit descriptions
  if (codeSet.size === 0 || /키트|스타터/.test(item.t)) {
    for (const m of hay.matchAll(TIP_CODE_RE)) {
      codeSet.add(m[1].toUpperCase());
    }
  }
  const compat = item.c || '';
  const isLegacy = /레거시|Whiteshell|MBA용|재고 소진/.test(compat);
  const isWaterlase = /Waterlase|iPlus|Express|MD/i.test(compat) && !isLegacy;

  // Strip HTML for clean search text
  const plainDesc = item.d.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  return {
    id: `tip-${sku}`,
    sku,
    name,
    fullTitle: item.t,
    tipCodes: Array.from(codeSet),
    compat: compat || '호환 기종 상세 확인',
    isWaterlase,
    isLegacy,
    img: item.img,
    descriptionHtml: item.d,
    plainDesc,
    priceUsd: item.pr,
  };
});

fs.writeFileSync(path.join(OUT_DIR, 'protocols.json'), JSON.stringify(protocols, null, 2), 'utf-8');
fs.writeFileSync(path.join(OUT_DIR, 'memos.json'), JSON.stringify(memos, null, 2), 'utf-8');
fs.writeFileSync(path.join(OUT_DIR, 'tips.json'), JSON.stringify(tips, null, 2), 'utf-8');

// Sanitized dentist-only datasets (zero internal sales scripts, memos, D-grade items, or USD prices)
const clientProtocols = protocols
  .filter((p) => !p.salesOnly)
  .map(({ salesMent, evidence, grade, salesOnly, ...rest }) => rest);
const clientTips = tips.map(({ priceUsd, ...rest }) => rest);

fs.writeFileSync(path.join(OUT_DIR, 'clientProtocols.json'), JSON.stringify(clientProtocols, null, 2), 'utf-8');
fs.writeFileSync(path.join(OUT_DIR, 'clientTips.json'), JSON.stringify(clientTips, null, 2), 'utf-8');

console.log(`Extracted ${protocols.length} protocols (${protocols.filter(p => p.youtubeId).length} with YouTube, ${protocols.filter(p => p.salesOnly).length} salesOnly)`);
console.log(`Sanitized clientProtocols: ${clientProtocols.length}, clientTips: ${clientTips.length}`);
for (const c of catOrder) {
  const list = protocols.filter((p) => p.category === c);
  console.log(`  ${c}: ${list.length} (${list.map((x) => (x.youtubeId ? '🎬' : '') + x.title).join(', ')})`);
}
console.log(`Extracted ${memos.length} memos`);
console.log(`Extracted ${tips.length} tips (${tips.filter((t) => t.isWaterlase).length} Waterlase iPlus/Express/MD)`);
