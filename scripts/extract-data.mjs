import fs from 'node:fs';
import path from 'node:path';

const SOURCE_DIR = 'E:\\요청\\BIOLASE\\@BIOLASE 배포\\기존 자료(손행곤 과장)';
const SALES_HTML = path.join(SOURCE_DIR, 'Waterlase iPlus 영업임상활용.html');
const TIPS_HTML = path.join(SOURCE_DIR, 'biolase_tips_한글.html');
const OUT_DIR = path.resolve(process.cwd(), 'src', 'data');
const SERVER_DATA_DIR = path.resolve(process.cwd(), 'server-data');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SERVER_DATA_DIR, { recursive: true });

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

// Reference Image: 5 Categories × 12 Core Lineup Slots
const LINEUPS = [
  { id: 'scaling', category: CAT.HYGIENE, title: 'Scaling', ko: '초음파 병행 레이저 치석·바이오필름 보조' },
  { id: 'initial-perio', category: CAT.HYGIENE, title: 'Initial Periodontal & Peri-implant Treatment', ko: '초기 치주·임플란트 주위 염증 조절' },

  { id: 'gingivectomy', category: CAT.SOFT, title: 'Gingivectomy', ko: '치은절제 · 열구확장 · 조직생검' },
  { id: 'frenectomy', category: CAT.SOFT, title: 'Frenectomy', ko: '상순·설소대 절제술' },
  { id: 'fibroma', category: CAT.SOFT, title: 'Fibroma Removal', ko: '섬유종 제거술' },

  { id: 'crown-lengthening', category: CAT.SOFT_HARD, title: 'Crown Lengthening', ko: '폐쇄형·개방형 골 치관연장술' },
  { id: 'advanced-perio', category: CAT.SOFT_HARD, title: 'Advanced Periodontitis & Peri-implantitis Treatment', ko: '중등도·중증 치주염 및 임플란트 주위염 처치' },

  { id: 'esthetic-soft', category: CAT.ESTHETICS, title: 'Esthetic Soft Tissue Management', ko: '심미 치은성형 · 치은 색소 제거' },
  { id: 'crown-veneer', category: CAT.ESTHETICS, title: 'Crown / Veneer Removal', ko: '도재·세라믹 크라운 및 비니어 제거' },
  { id: 'class-v', category: CAT.ESTHETICS, title: 'Class V Restoration', ko: '5급 치경부 및 전치·유치 와동 수복' },

  { id: 'root-canal', category: CAT.ENDO, title: 'Root Canal Disinfection', ko: '근관 세척·소독 및 치수 처치' },
  { id: 'apicoectomy', category: CAT.ENDO, title: 'Apicoectomy', ko: '치근단절제술' },
];

const LINEUP_BY_ID = Object.fromEntries(LINEUPS.map((l) => [l.id, l]));

// Mapping from 영업임상활용.html IDs to the 12 core lineup slots
const MAPPING = {
  '01': { lineupId: 'initial-perio', isPrimary: true, title: 'Periodontitis (REPAIR Perio)', youtubeId: 'di-9LKU-Xj8', model: 'Waterlase iPlus' },
  '08': { lineupId: 'initial-perio', isPrimary: false },
  '14': { lineupId: 'initial-perio', isPrimary: false },

  '03': { lineupId: 'gingivectomy', isPrimary: true },
  '21': { lineupId: 'gingivectomy', isPrimary: false },
  '22': { lineupId: 'gingivectomy', isPrimary: false },

  '19': { lineupId: 'frenectomy', isPrimary: true, youtubeId: 'XuY8D5jgVl0' },
  '20': { lineupId: 'frenectomy', isPrimary: false },

  '17': { lineupId: 'crown-lengthening', isPrimary: true, youtubeId: 'Io2QaK-dWy0' },
  '18': { lineupId: 'crown-lengthening', isPrimary: false },

  '23': { lineupId: 'advanced-perio', isPrimary: true, title: 'Peri-Implantitis (REPAIR Implant)', youtubeId: 'oaY5PYkLFf8', model: 'Waterlase iPlus' },
  '24': { lineupId: 'advanced-perio', isPrimary: false },
  '26': { lineupId: 'advanced-perio', isPrimary: false },
  '27': { lineupId: 'advanced-perio', isPrimary: false },
  '15': { lineupId: 'advanced-perio', isPrimary: false },
  '16': { lineupId: 'advanced-perio', isPrimary: false },

  '04': { lineupId: 'esthetic-soft', isPrimary: true },
  '09': { lineupId: 'crown-veneer', isPrimary: true, title: 'Veneer Removal', youtubeId: '0zoU_VVlFcg', model: 'Waterlase iPlus / Express' },
  // '10' merged into '09'
  '28': { lineupId: 'class-v', isPrimary: true },
  '29': { lineupId: 'class-v', isPrimary: false },
  '30': { lineupId: 'class-v', isPrimary: false },
  '31': { lineupId: 'class-v', isPrimary: false },

  '05': { lineupId: 'root-canal', isPrimary: true, youtubeId: 'MFjiROrdFJw' },
  '06': { lineupId: 'root-canal', isPrimary: false },
  '33': { lineupId: 'root-canal', isPrimary: false },
  '35': { lineupId: 'root-canal', isPrimary: false },
  '32': { lineupId: 'root-canal', isPrimary: false, salesOnly: true },
  '34': { lineupId: 'root-canal', isPrimary: false, salesOnly: true },
};

// Verified iPlus device-screen presets from Waterlase_iPlus_설정표_정리.md (근거: 장비 화면 사진)
const DEVICE_PRESET_OVERRIDES = {
  '21': {
    // Troughing
    tips: ['MZ6'],
    power: '2.0W / 50Hz (지혈 0.5W / 30Hz)',
    waterAir: 'Water 10% / Air 10%',
    rows: [
      { step: 'Rapid Cut', power: '2.0 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Water 10% / Air 10% · iPlus 장비 화면 기준' },
      { step: 'Hemostasis (지혈)', power: '0.5 W', hz: '30 Hz', tip: 'MZ6', note: 'S mode · Water 1% / Air 20% · iPlus 장비 화면 기준' },
    ],
    note: 'Waterlase iPlus 장비 화면 프리셋(Gold 핸드피스) 기준입니다. 임상 적용 전 장비 화면 값을 최종 확인하세요.',
  },
  '26': {
    // Implant Uncovering
    tips: ['MZ5', 'MZ6'],
    power: '2.0W - 3.0W / 25Hz - 50Hz',
    waterAir: 'Water 10% - 80% / Air 10% - 70%',
    rows: [
      { step: 'Incision (절개)', power: '2.0 W', hz: '40 Hz', tip: 'MZ5', note: 'H mode · Water 30% / Air 20% · iPlus 장비 화면 기준' },
      { step: 'Osseous Access (골 제거)', power: '3.0 W', hz: '25 Hz', tip: 'MZ6', note: 'H mode · Water 80% / Air 70% · iPlus 장비 화면 기준' },
      { step: 'Emergence Profile', power: '1.5 W', hz: '50 Hz', tip: 'MZ5', note: 'H mode · Water 10% / Air 10% · iPlus 장비 화면 기준' },
    ],
    note: 'Waterlase iPlus 장비 화면 프리셋(Gold 핸드피스) 기준입니다. 골 처치 시 반드시 물·공기 분사를 유지하세요.',
  },
  '27': {
    // Implant Socket Debridement (no dedicated preset on iPlus — clean dentist-facing wording)
    tips: ['MZ6'],
    power: 'iPlus 본체 기준 적용',
    waterAir: '고속 흡입 병행 (공기·물 포집 주의)',
    rows: [
      { step: '소켓 육아조직 제거', power: '장비 화면 기준', hz: '장비 화면 기준', tip: 'MZ6', note: '전용 프리셋 미지정 · 연조직/골 처치 프리셋 및 환자 반응 기준 조정 (9mm·14mm 팁 권장)' },
    ],
    note: '발치와 전용 고정 프리셋이 별도 지정되어 있지 않아 iPlus 본체 화면의 연조직·골 처치 기준과 고속 흡입 원칙(§5)을 따릅니다.',
  },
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

// 1) Scaling (New core lineup item from reference image)
protocols.push({
  id: 'proto-scaling',
  sourceId: 'ref-scaling',
  lineupId: 'scaling',
  isPrimary: true,
  title: 'Scaling (Laser-Assisted Calculus Removal)',
  koTitle: '초음파 병행 레이저 치석·바이오필름 보조',
  category: CAT.HYGIENE,
  subGroup: 'Scaling',
  model: 'Waterlase iPlus',
  youtubeId: null,
  tips: ['RFPT5', 'MZ6'],
  tip: 'RFPT5 / MZ6',
  power: '1.5W / 30Hz - 75Hz',
  waterAir: 'Water 50% / Air 40%',
  summary: '초음파·수기구 스케일링 후 치주낭 내 잔존 치석·스미어층 및 염증성 연조직을 보조 제거하는 위생 관리 프로토콜.',
  headline: '기존 초음파 스케일링에 레이저 치주낭 세정 단계를 더합니다',
  indication: '폐쇄·개방 소파를 통한 치은연하 치석 제거, 치주낭 내 병변 연조직 제거 (iPlus 사용설명서 §2)',
  points: [
    { label: 'Step 1 · 기존 스케일링 선행', text: '초음파 스케일러 및 수기구로 치은연상·연하 치석과 바이오필름을 우선 제거합니다.' },
    { label: 'Step 2 · 치주낭 내측 세정', text: 'RFPT5 방사형 팁으로 치주낭 내 잔여 염증성 연조직·스미어층을 저출력으로 정리합니다.' },
    { label: 'Step 3 · 고속 흡입 병행', text: '치주낭 내 공기·물 분사가 조직 간극에 갇히지 않도록 고속 흡입을 병행합니다.' },
  ],
  protocolRows: [
    { step: 'Sulcular Debridement', power: '1.5 W', hz: '75 Hz', tip: 'RFPT5', note: 'H mode · Water 50% / Air 40% · iPlus Pocket Therapy Closed 화면 기준' },
    { step: 'Inner Epithelium Removal', power: '1.5 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Water 50% / Air 40% · iPlus 장비 화면 기준' },
  ],
  protocolNote: 'Waterlase는 단독 스케일러 대체 장비가 아니라 초음파·수기구 스케일링과 병행하는 치주낭 세정 보조 프로토콜입니다.',
  salesMent:
    '오프닝\n원장님, 기존 초음파 스케일링과 수기구 처치를 그대로 유지하시면서 치주낭 내부의 잔여 염증성 조직과 스미어층 정리에 Waterlase를 보조 단계로 더하는 구성입니다.\n\n근거 범위\niPlus 사용설명서 §2 적응증에 폐쇄·개방 소파를 통한 치은연하 치석 제거가 수록되어 있습니다. 단독 스케일링 대체가 아니라 초음파와 병행하는 보조 프로토콜로 안내드립니다.\n\n안전 안내\n치주낭 내 분사 시 조직 간극에 공기·물이 갇히지 않도록 고속 흡입을 병행하는 것이 매뉴얼 기준입니다.',
  evidence: [
    { status: 'ok', text: 'iPlus 사용설명서 §2 적응증: 폐쇄·개방 소파를 통한 치은연하 치석 제거 및 치주낭 병변 연조직 제거 — WaterLase iPlus User Manual' },
    { status: 'ok', text: 'Pocket Therapy Closed 화면 프리셋: RFPT5 1.5 W / 30~75 Hz / H / Water 50% / Air 40% — iPlus 장비 화면' },
    { status: 'chk', text: '상담 시 "초음파 스케일러 완전 대체"나 "무통 스케일링" 표현은 사용하지 않고 보조 프로토콜로 설명합니다.' },
  ],
  grade: 'A',
  salesOnly: false,
});

// 2) Fibroma Removal (Curated YouTube + added honest salesMent)
protocols.push({
  id: 'fibroma-removal',
  sourceId: 'hub-fibroma',
  lineupId: 'fibroma',
  isPrimary: true,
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
  summary: '출혈을 줄이며 정밀하게 섬유종을 절제하고 지혈까지 한 장비로 마무리하는 연조직 절제 프로토콜.',
  headline: '절제와 지혈을 한 장비로 정밀하게 진행하는 섬유종 제거',
  indication: '섬유종 제거(Fibroma removal), 절제 생검 및 구강 연조직 절개·절제 (iPlus 사용설명서 §2)',
  points: [
    { label: 'Step 1 · 절제 라인 디자인', text: '병소 경계를 확인하고 지혈 겸자로 조직을 긴장시킨 뒤 절제 라인을 설정합니다.' },
    { label: 'Step 2 · 연조직 절제', text: 'MZ6 팁을 조직에서 약 1 mm 거리에 두고 천천히 좌우로 이동하며 절제합니다.' },
    { label: 'Step 3 · 지혈 및 병리검사', text: '필요 시 팁을 1~3 mm 띄워(defocus) 저출력으로 지혈하며, 제거한 종물은 반드시 조직병리 검사를 의뢰합니다.' },
  ],
  protocolRows: [
    { step: '연조직 절제 (Rapid Cut)', power: '2.75 W', hz: '40 Hz', tip: 'MZ6', note: 'H mode · Water 40% / Air 20% · iPlus Biopsy/Soft Tissue 화면 기준' },
    { step: '부드러운 절제 (Comfort Cut)', power: '1.5 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Water 20% / Air 20% · 조직 반응에 따라 조정' },
    { step: '지혈 · Laser Bandage (Dry)', power: '0.5 W', hz: '50 Hz', tip: 'MZ6', note: 'S mode · Water 1% / Air 20% · 1~3 mm 이격 조사' },
  ],
  protocolNote: '설정값은 가장 낮은 권장 출력에서 시작해 조직 반응을 보며 조정하고, 제거한 병소는 모두 조직병리 검사를 의뢰합니다.',
  salesMent:
    '오프닝\n원장님, 구강 내 섬유종 제거는 절제와 동시에 시야 확보·지혈이 중요한 소수술입니다. Waterlase iPlus는 절제용 Rapid/Comfort Cut부터 저출력 지혈·레이저 밴드까지 단계별 프리셋이 준비되어 있습니다.\n\n필수 안내\n제조사 사용설명서(§2·§5)는 레이저로 제거했든 기존 방법으로 제거했든 모든 종물·병소 조직을 반드시 조직병리 검사에 의뢰하도록 규정합니다.\n\n근거 범위\n섬유종 제거 적응증과 연조직 절제·지혈 프리셋은 iPlus 공식 사용설명서 근거입니다. 출혈이 전혀 없다거나 무봉합을 보장하는 표현은 쓰지 않겠습니다.',
  evidence: [
    { status: 'ok', text: 'iPlus 사용설명서 §2 연조직 적응증에 섬유종 제거(Fibroma removal) 및 절제 생검 수록 — WaterLase iPlus User Manual' },
    { status: 'ok', text: 'Biopsy / 연조직 절제 장비 화면 프리셋: Rapid Cut 2.75 W(40 Hz), Comfort Cut 1.5 W(20 Hz), Laser Bandage Dry 0.5 W(50 Hz) — iPlus 장비 화면' },
    { status: 'chk', text: '레이저로 제거한 모든 종물·병소 조직은 조직병리 검사 의뢰 필수 (사용설명서 §2·§5)' },
    { status: 'chk', text: '상담 시 "무출혈 보장", "무통", "봉합 불필요 단정" 표현은 사용하지 않습니다.' },
  ],
  grade: 'A',
  salesOnly: false,
});

// 3) Gingival Depigmentation (Bonus verified preset for Esthetic Soft Tissue Management)
protocols.push({
  id: 'proto-depigmentation',
  sourceId: 'ref-gingdep',
  lineupId: 'esthetic-soft',
  isPrimary: false,
  title: 'Gingival Depigmentation',
  koTitle: '치은 색소 제거술 (멜라닌 착색)',
  category: CAT.ESTHETICS,
  subGroup: 'Esthetic Soft Tissue Management',
  model: 'Waterlase iPlus',
  youtubeId: null,
  tips: ['MZ6'],
  tip: 'MZ6',
  power: '1.5W / 30Hz',
  waterAir: 'Water 50% / Air 40%',
  summary: '표층 상피의 멜라닌 색소 침착 부위를 저출력·냉각 분사 하에 균일하게 박리하는 심미 연조직 프로토콜.',
  headline: '저출력 냉각 분사로 치은 표층 멜라닌 색소를 균일하게 정리합니다',
  indication: '치은 연조직 표층 제거 및 심미 치은 관리 (iPlus 장비 화면 프리셋)',
  points: [
    { label: 'Step 1 · 색소 범위 평가', text: '착색 범위와 치은 두께를 확인하고 표층 상피만 얕게 처치하도록 계획합니다.' },
    { label: 'Step 2 · 표층 균일 조사', text: 'MZ6 팁으로 충분한 물·공기 분사(Water 50% / Air 40%)를 유지하며 브러시 모션으로 표층 색소를 제거합니다.' },
    { label: 'Step 3 · 잔존 색소 확인', text: '거즈로 부드럽게 닦아내며 균일한 제거 여부를 확인하고 과도한 심부 조사를 피합니다.' },
  ],
  protocolRows: [
    { step: 'Gingival Depigmentation', power: '1.5 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Water 50% / Air 40% · iPlus 장비 화면 기준' },
  ],
  protocolNote: 'Waterlase iPlus 장비 화면 프리셋(Gold 핸드피스) 기준입니다. 재착색 여부나 심미 결과 기간은 개인차가 있어 단정하지 않습니다.',
  salesMent:
    '오프닝\n원장님, 치은 멜라닌 착색 제거는 심미 상담에서 환자 만족도가 높은 소수술입니다. iPlus에는 Gingival Depigmentation 전용 프리셋(MZ6 · 1.5 W · 30 Hz · Water 50% / Air 40%)이 내장되어 있습니다.\n\n근거 및 주의\n장비 화면 프리셋을 기준으로 안내드리며, 치유 기간이나 색소 재발 방지 여부는 환자별 차이가 있어 상담 시 단정 표현을 쓰지 않습니다.',
  evidence: [
    { status: 'ok', text: 'iPlus 장비 화면 프리셋: Gingival Depigmentation Gold MZ6 1.5 W / 30 Hz / H / Water 50% / Air 40%' },
    { status: 'chk', text: '상담 시 "영구 제거", "재발 없음", "무통" 표현은 사용하지 않습니다.' },
  ],
  grade: 'A',
  salesOnly: false,
});

// 4) Crown Removal (Curated YouTube + verified 4.0W device preset + honest salesMent)
protocols.push({
  id: 'crown-removal',
  sourceId: 'hub-crown',
  lineupId: 'crown-veneer',
  isPrimary: false,
  title: 'Crown Removal',
  koTitle: '크라운 제거술 (도재·세라믹)',
  category: CAT.ESTHETICS,
  subGroup: 'Crown / Veneer Removal',
  model: 'Waterlase iPlus',
  youtubeId: 'UXMpwJBNNNA',
  tips: ['MZ10', 'MZ6'],
  tip: 'MZ10 / MZ6',
  power: '4.0W - 4.5W / 20Hz',
  waterAir: 'Water 50% / Air 50%',
  summary: '도재·세라믹 크라운을 버로 갈아내지 않고 접착 시멘트층에 작용해 비침습 탈락을 유도하는 프로토콜.',
  headline: '버 절삭 없이 지대치 손상을 줄이는 도재·세라믹 크라운 제거',
  indication: '도재·세라믹 보철물(크라운·비니어) 제거. 금속·PFM 제외 (Express 사용설명서)',
  points: [
    { label: 'Step 1 · 적응증 확인', text: '전부도재관·세라믹 크라운만 대상이며 금속 또는 PFM(도재 용착 금속) 크라운에는 사용하지 않습니다.' },
    { label: 'Step 2 · 마진·전면 스캐닝 조사', text: '협측 → 교합면·인접면·마진 순으로 고르게 스캐닝 조사해 접착 시멘트를 약화시킵니다 (크라운 최대 권장 시간 5분 이내).' },
    { label: 'Step 3 · 탈락 및 평가', text: '리무버로 안전하게 탈락을 확인하며, 권장 시간 내 미탈락하거나 밝은 빛이 번쩍이면 즉시 중단하고 기계적 제거로 전환합니다.' },
  ],
  protocolRows: [
    { step: 'Crown Removal (iPlus 화면)', power: '4.0 W', hz: '20 Hz', tip: 'MZ10', note: 'H mode · Water 50% / Air 50% · iPlus 장비 화면 기준 (최대 5분 이내)' },
    { step: 'Crown Removal (임상 영상 참고)', power: '4.5 W', hz: '20 Hz', tip: 'MZ6', note: 'Water 50% / Air 50% · 보철 두께·재료에 따라 장비 화면 기준 조정' },
  ],
  protocolNote: '금속 또는 PFM 크라운에는 사용 금지이며, 최대 권장 처치 시간(크라운 5분)을 초과하면 치수 과열 위험이 있습니다.',
  salesMent:
    '오프닝\n원장님, 세라믹 크라운을 고속 버로 잘라낼 때 드는 시간과 지대치 손상 부담을 줄이는 프로토콜입니다. 레이저가 도재를 통과해 하부 접착 시멘트에 작용하도록 전면 스캐닝 조사하는 방식입니다.\n\n세팅 및 근거\niPlus 장비 화면 프리셋은 Gold MZ10 기준 4.0 W / 20 Hz / Water 50% / Air 50%이며, 제조사 설명서는 크라운 최대 권장 시간을 5분 이내로 규정합니다.\n\n필수 안전 안내\n금속이나 PFM 크라운에는 절대 사용하지 않고, 권장 시간 안에 탈락하지 않거나 조사 중 매우 밝은 빛이 번쩍이면 즉시 중단하고 기존 기계적 제거로 전환해야 합니다. "100% 재사용 가능"이나 "무손상 보장" 같은 단정 표현은 쓰지 않습니다.',
  evidence: [
    { status: 'ok', text: 'iPlus 장비 화면 프리셋: Crown Removal Gold MZ10 4.0 W / 20 Hz / H / Water 50% / Air 50%' },
    { status: 'ok', text: 'Express 사용설명서: 도재·세라믹 보철물 제거 절차, 크라운 최대 5분, 금속·PFM 사용 금지' },
    { status: 'chk', text: '권장 시간 초과 시 치수 과열 위험. 미탈락 또는 강한 섬광 발생 시 기계적 제거로 전환' },
    { status: 'chk', text: '상담 시 "100% 제거", "반드시 재사용 가능", "치아 손상 없음" 표현 금지' },
  ],
  grade: 'A·B',
  salesOnly: false,
});

// 5) Apicoectomy (New core lineup item from reference image + verified iPlus device screen presets!)
protocols.push({
  id: 'proto-apicoectomy',
  sourceId: 'ref-apico',
  lineupId: 'apicoectomy',
  isPrimary: true,
  title: 'Apicoectomy',
  koTitle: '치근단절제술',
  category: CAT.ENDO,
  subGroup: 'Apicoectomy',
  model: 'Waterlase iPlus',
  youtubeId: null,
  tips: ['MT4', 'MZ8'],
  tip: 'MT4 / MZ8',
  power: '2.5W - 8.5W / 20Hz - 100Hz',
  waterAir: 'Water 20% - 80% / Air 20% - 70%',
  summary: '판막 절개, 치근단 접근 골창 형성, 치근단 절제, 병소 소파까지 4단계 프리셋으로 진행하는 치근단 수술 프로토콜.',
  headline: '판막 절개부터 골창 형성·치근단 절제·소파까지 4단계 프리셋으로 연결',
  indication: '치근단 접근용 골창(window) 형성, 치근단 절제술(Apicoectomy), 역충전을 위한 치근단 형성 (iPlus 사용설명서 §2)',
  points: [
    { label: 'Step 1 · Flap (판막 절개)', text: 'MT4 팁(2.5 W / 20 Hz)으로 치근단 접근을 위한 점막골막 판막을 절개·거상합니다.' },
    { label: 'Step 2 · Osseous Access (골창 형성)', text: 'MZ8 팁(4.5 W / 25 Hz · Water 80% / Air 70%)으로 충분한 냉각 하에 치근단 병소 접근 골창을 형성합니다.' },
    { label: 'Step 3 · Root Amputation (치근단 절제)', text: 'MZ8 팁(8.5 W / 25 Hz · Water 80% / Air 70%)으로 치근단 말단부를 절제합니다.' },
    { label: 'Step 4 · Debridement (병소 소파)', text: 'MZ8 팁(3.75 W / 100 Hz · Water 50% / Air 20%)으로 치근단 병소 및 잔여 육아조직을 정리합니다.' },
  ],
  protocolRows: [
    { step: '1. Flap (판막)', power: '2.5 W', hz: '20 Hz', tip: 'MT4', note: 'H mode · Water 20% / Air 40% · iPlus 장비 화면 기준' },
    { step: '2. Osseous Access (골 접근)', power: '4.5 W', hz: '25 Hz', tip: 'MZ8', note: 'H mode · Water 80% / Air 70% · iPlus 장비 화면 기준' },
    { step: '3. Root Amputation (치근단 절제)', power: '8.5 W', hz: '25 Hz', tip: 'MZ8', note: 'H mode · Water 80% / Air 70% · iPlus 장비 화면 기준' },
    { step: '4. Debridement (병소 소파)', power: '3.75 W', hz: '100 Hz', tip: 'MZ8', note: 'H mode · Water 50% / Air 20% · iPlus 장비 화면 기준' },
  ],
  protocolNote: 'Waterlase iPlus 장비 화면 프리셋(Gold 핸드피스) 기준입니다. 골·치근 처치 시 반드시 충분한 물·공기 분사를 유지하세요.',
  salesMent:
    '오프닝\n원장님, 치근단절제술은 판막 절개부터 골창 형성, 치근단 절제, 병소 소파까지 기구 전환이 많은 술식입니다. Waterlase iPlus는 이 4단계를 순서대로 장비 프리셋(Flap → Osseous Access → Root Amputation → Debridement)으로 제공합니다.\n\n세팅 및 근거\n4단계 수치는 iPlus 장비 화면 프리셋(Gold 핸드피스 MT4/MZ8) 기준이며, 사용설명서 §2 경조직 적응증에 치근단 접근 골창 형성 및 치근단 절제술이 수록되어 있습니다.\n\n안전 안내\n골·치근 절제 단계(4.5~8.5 W)는 반드시 H 모드와 충분한 물·공기 분사(Water 80% / Air 70%)를 유지해야 하며, 인접 신경관·상악동 부위에서는 시야 확보가 필수입니다.',
  evidence: [
    { status: 'ok', text: 'iPlus 사용설명서 §2 적응증: 치근단 접근용 골창 형성, 치근단 절제술, 역충전용 치근단 형성 — WaterLase iPlus User Manual' },
    { status: 'ok', text: 'iPlus 장비 화면 4단계 프리셋(Flap 2.5W / Osseous Access 4.5W / Root Amputation 8.5W / Debridement 3.75W) — 장비 사진 확인' },
    { status: 'chk', text: '경조직 처치는 반드시 H 모드 및 물·공기 분사 필수. 하치조신경·상악동 인접부 시야 확보 주의 (§5)' },
  ],
  grade: 'A',
  salesOnly: false,
});

// 6) Convert the 29 HTML items (merging 10 into 09, applying verified device presets for 21/26/27)
for (const d of rawData) {
  if (d.id === '10') continue;
  const map = MAPPING[d.id];
  if (!map) throw new Error(`Unmapped procedure id: ${d.id} (${d.ko})`);

  const lineup = LINEUP_BY_ID[map.lineupId];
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

  const override = DEVICE_PRESET_OVERRIDES[d.id];
  const rows = override
    ? override.rows
    : (d.proto?.rows || []).map(([step, power, hz, tip, note]) => ({
        step,
        power,
        hz,
        tip,
        note: note || '',
      }));

  if (override && (d.id === '21' || d.id === '26')) {
    evidence = [
      { status: 'ok', text: 'Waterlase iPlus 장비 화면 프리셋(Gold 핸드피스) 실측 사진으로 수치 보완 완료 — Waterlase_iPlus_설정표_정리.md' },
      ...evidence.filter((e) => !e.text.includes('세팅 칸이 비어 있음')),
    ];
  }

  const firstRow = rows[0];
  const repPower = override
    ? override.power
    : d.id === '01'
      ? '1.5W / 30Hz - 75Hz'
      : d.id === '23'
        ? '1.5W / 30Hz - 50Hz'
        : d.id === '09'
          ? '3.5W / 20Hz (3.0~5.0W)'
          : firstRow && firstRow.power !== '확인 필요'
            ? `${firstRow.power} / ${firstRow.hz}`
            : '장비 프리셋 확인';

  const repWaterAir = override
    ? override.waterAir
    : d.id === '01'
      ? 'Air 40% / Water 50%'
      : d.id === '23'
        ? 'Air 40% / Water 50%'
        : d.id === '09'
          ? 'Water 50% / Air 50%'
          : firstRow
            ? extractWaterAir(firstRow.note)
            : '장비 화면 기준';

  let cleanTips = override ? [...override.tips] : (d.tip || []).filter((t) => t !== 'iPlus 프리셋');
  if (d.id === '09' && !cleanTips.includes('MZ6')) {
    cleanTips.unshift('MZ6');
  }

  protocols.push({
    id: `proto-${d.id}`,
    sourceId: d.id,
    lineupId: map.lineupId,
    isPrimary: Boolean(map.isPrimary),
    title: map.title || d.ko,
    koTitle: d.en,
    category: lineup.category,
    subGroup: lineup.title,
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
    protocolNote: override ? override.note : (d.proto?.note || ''),
    salesMent,
    evidence,
    grade: override && (d.id === '21' || d.id === '26') ? 'A' : d.grade,
    salesOnly: Boolean(map.salesOnly),
  });
}

// Sort: primary first inside lineup, then YouTube first, then title
const lineupOrder = LINEUPS.map((l) => l.id);
protocols.sort((a, b) => {
  const la = lineupOrder.indexOf(a.lineupId);
  const lb = lineupOrder.indexOf(b.lineupId);
  if (la !== lb) return la - lb;
  if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
  const va = a.youtubeId ? 0 : 1;
  const vb = b.youtubeId ? 0 : 1;
  if (va !== vb) return va - vb;
  return a.title.localeCompare(b.title);
});

const memos = rawMemos.map(([title, detail]) => ({ title, detail }));

// Parse biolase_tips_한글.html
const tipsRaw = fs.readFileSync(TIPS_HTML, 'utf-8');
const tipsMatch = tipsRaw.match(/const D=(\[.*?\]);/s);
if (!tipsMatch) throw new Error('Failed to locate D array in biolase_tips_한글.html');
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
  if (codeSet.size === 0 || /키트|스타터/.test(item.t)) {
    for (const m of hay.matchAll(TIP_CODE_RE)) {
      codeSet.add(m[1].toUpperCase());
    }
  }
  const compat = item.c || '';
  const isLegacy = /레거시|Whiteshell|MBA용|재고 소진/.test(compat);
  const isWaterlase = /Waterlase|iPlus|Express|MD/i.test(compat) && !isLegacy;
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

// Public / Dentist-safe files (bundled into web + offline-client: ZERO sales scripts, ZERO memos, ZERO USD, ZERO salesOnly items)
const clientProtocols = protocols
  .filter((p) => !p.salesOnly)
  .map(({ salesMent, evidence, grade, salesOnly, ...rest }) => rest);
const clientTips = tips.map(({ priceUsd, ...rest }) => rest);

// Server-only / Sales-only overlay (served ONLY by /api/sales-data after password check, or bundled into offline-sales HTML)
const salesOverlay = {
  protocolMeta: Object.fromEntries(
    protocols
      .filter((p) => !p.salesOnly)
      .map((p) => [p.id, { salesMent: p.salesMent, evidence: p.evidence, grade: p.grade }])
  ),
  salesOnlyProtocols: protocols.filter((p) => p.salesOnly),
  tipPrices: Object.fromEntries(tips.map((t) => [t.id, t.priceUsd])),
  memos,
};

fs.writeFileSync(path.join(OUT_DIR, 'lineups.json'), JSON.stringify(LINEUPS, null, 2), 'utf-8');
fs.writeFileSync(path.join(OUT_DIR, 'clientProtocols.json'), JSON.stringify(clientProtocols, null, 2), 'utf-8');
fs.writeFileSync(path.join(OUT_DIR, 'clientTips.json'), JSON.stringify(clientTips, null, 2), 'utf-8');
fs.writeFileSync(path.join(SERVER_DATA_DIR, 'salesOverlay.json'), JSON.stringify(salesOverlay, null, 2), 'utf-8');

// Clean up legacy full JSON files inside src/data so they can never be accidentally imported by web bundle
for (const oldFile of ['protocols.json', 'tips.json', 'memos.json']) {
  const p = path.join(OUT_DIR, oldFile);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

console.log(`Lineups: ${LINEUPS.length}`);
console.log(`Public clientProtocols: ${clientProtocols.length} (${clientProtocols.filter((p) => p.youtubeId).length} with YouTube)`);
console.log(`Server salesOnlyProtocols: ${salesOverlay.salesOnlyProtocols.length}, memos: ${memos.length}`);
console.log(`Public clientTips: ${clientTips.length} (${clientTips.filter((t) => t.isWaterlase).length} Waterlase)`);
for (const l of LINEUPS) {
  const list = protocols.filter((p) => p.lineupId === l.id);
  console.log(`  [${l.category.slice(0, 2)}] ${l.title}: ${list.length} (${list.map((x) => (x.youtubeId ? '🎬' : '') + x.title).join(', ')})`);
}
