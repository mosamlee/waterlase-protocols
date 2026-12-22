import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const PROTO_PATH = path.join(ROOT, 'src', 'data', 'clientProtocols.json');
const BROCHURE_PATH = path.join(ROOT, 'src', 'data', 'brochures.json');

const BROCHURES = [
  {
    id: 'brochure-01-repair-perio',
    title: 'REPAIR Perio™ 치주염 치료 프로토콜',
    enTitle: 'REPAIR Perio™',
    category: '3. Soft & Hard Tissue – Definitive Treatment',
    subtitle: '7 STEPS 술식 모식도 · RFPT5/MZ6 세팅 · X-ray 3증례(6·12·36개월)',
    front: '/brochures/01-repair-perio-front.jpg',
    back: '/brochures/01-repair-perio-back.jpg',
    protocolIds: ['proto-01', 'proto-08', 'proto-16'],
    lineupIds: ['lineup-initial-perio', 'lineup-advanced-perio'],
  },
  {
    id: 'brochure-02-repair-implant',
    title: 'REPAIR Implant™ 임플란트주위염 치료 프로토콜',
    enTitle: 'REPAIR Implant™',
    category: '3. Soft & Hard Tissue – Definitive Treatment',
    subtitle: '7 STEPS 술식 모식도 · 표면 해독·골 천공 · X-ray 3증례(12개월)',
    front: '/brochures/02-repair-implant-front.jpg',
    back: '/brochures/02-repair-implant-back.jpg',
    protocolIds: ['proto-23', 'proto-24', 'proto-26', 'proto-27'],
    lineupIds: ['lineup-advanced-perio'],
  },
  {
    id: 'brochure-03-frenectomy',
    title: '설소대 절제술 프로토콜 (Frenectomy)',
    enTitle: 'Frenectomy',
    category: '2. Soft Tissue Cutting',
    subtitle: '10 STEPS 술식 · Kotlow Class I–IV 분류 · 영아/성인 스트레칭 · 증례',
    front: '/brochures/03-frenectomy-front.jpg',
    back: '/brochures/03-frenectomy-back.jpg',
    protocolIds: ['proto-19', 'proto-20'],
    lineupIds: ['lineup-frenectomy'],
  },
  {
    id: 'brochure-04-restorative',
    title: '수복 치료 프로토콜 (Restorative)',
    enTitle: 'Restorative',
    category: '4. Esthetics',
    subtitle: 'Class I·III–V 와동 형성·레이저 에칭 · Bur 대비 SEM 비교',
    front: '/brochures/04-restorative-front.jpg',
    back: '/brochures/04-restorative-back.jpg',
    protocolIds: ['proto-28', 'proto-29', 'proto-30', 'proto-31'],
    lineupIds: ['lineup-class-v'],
  },
  {
    id: 'brochure-05-crown-veneer',
    title: 'Zr.크라운 & 비니어 제거 프로토콜',
    enTitle: 'Crown & Veneer Removal',
    category: '4. Esthetics',
    subtitle: '비니어 60초·크라운 5분 단계별 세팅 · FDA 510(k) · FAQ·PFM 금기',
    front: '/brochures/05-crown-veneer-front.jpg',
    back: '/brochures/05-crown-veneer-back.jpg',
    protocolIds: ['proto-09', 'crown-removal'],
    lineupIds: ['lineup-crown-removal'],
  },
  {
    id: 'brochure-06-rapidendo',
    title: 'RapidEndo™ 근관 치료 프로토콜',
    enTitle: 'RapidEndo™',
    category: '5. Endodontics',
    subtitle: 'EndoTips 방사형 소독 · 단계별 RFT2/RFT3 세팅 · 3개월 X-ray 증례',
    front: '/brochures/06-rapidendo-front.jpg',
    back: '/brochures/06-rapidendo-back.jpg',
    protocolIds: ['proto-05', 'proto-06'],
    lineupIds: ['lineup-root-canal'],
  },
  {
    id: 'brochure-07-renew',
    title: 'ReNew™ 피부 재생술 프로토콜 (Fractional)',
    enTitle: 'ReNew™ Skin Resurfacing',
    category: '4. Esthetics',
    subtitle: 'Fractional 핸드피스 6 STEPS · CO2 대비 열 손상 비교 · 전후 증례',
    front: '/brochures/07-renew-front.jpg',
    back: '/brochures/07-renew-back.jpg',
    protocolIds: [],
    lineupIds: [],
  },
  {
    id: 'brochure-08-closed-crown-lengthening',
    title: '비절개 치관연장술 프로토콜',
    enTitle: 'Closed Crown Lengthening',
    category: '3. Soft & Hard Tissue – Definitive Treatment',
    subtitle: '3→9 STEPS(치은절제·골절제·골성형·치은성형) · 적응증/금기증',
    front: '/brochures/08-closed-crown-lengthening-front.jpg',
    back: '/brochures/08-closed-crown-lengthening-back.jpg',
    protocolIds: ['proto-17', 'proto-18'],
    lineupIds: ['lineup-crown-lengthening'],
  },
  {
    id: 'brochure-09-depigmentation',
    title: '치은 색소 제거술 프로토콜 (Gum Depigmentation)',
    enTitle: 'Gum Depigmentation',
    category: '4. Esthetics',
    subtitle: '2→7 STEPS 각도·거리(30°·1mm) · 치유 과정 · 임상 전후 증례',
    front: '/brochures/09-depigmentation-front.jpg',
    back: '/brochures/09-depigmentation-back.jpg',
    protocolIds: ['proto-depigmentation', 'proto-04'],
    lineupIds: ['lineup-esthetic-soft'],
  },
  {
    id: 'brochure-10-mucocele',
    title: '점액낭종 · 섬유종 · 유두종 제거술 프로토콜',
    enTitle: 'Mucocele / Fibroma / Papilloma',
    category: '2. Soft Tissue Cutting',
    subtitle: '1→6 STEPS 무봉합 연조직 병변 절제 · 점액낭종/유두종/섬유종 증례',
    front: '/brochures/10-mucocele-front.jpg',
    back: '/brochures/10-mucocele-back.jpg',
    protocolIds: ['fibroma-removal', 'proto-22'],
    lineupIds: ['lineup-fibroma'],
  },
];

// Ground-truth Waterlase iPlus 73-screen device touchscreen presets & visual mappings
const PRESET_OVERRIDES = {
  'proto-scaling': {
    presetImage: '/presets/scaling.jpg',
    tips: ['RFPT5', 'MZ6'],
    tip: 'RFPT5 / MZ6',
    power: '1.50W / 30Hz - 75Hz',
    waterAir: 'Air 40% / Water 50%',
    protocolRows: [
      { step: 'Inner Epithelium Removal', power: '1.50 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus Pocket Therapy Closed' },
      { step: 'Sulcular Debridement', power: '1.50 W', hz: '75 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus Pocket Therapy Closed' },
      { step: 'Calculus Removal (Open)', power: '1.50 W', hz: '75 Hz', tip: 'MZ6', note: 'H mode · Air 30% / Water 55% · iPlus Pocket Therapy Open' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(PERIO → Pocket Therapy) 기본 프리셋 기준입니다. 초음파·수기구 스케일링 후 병행 적용합니다.',
  },
  'proto-01': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/CaizF7A8M',
    tips: ['RFPT5', 'MZ6'],
    tip: 'RFPT5 / MZ6',
    power: '1.50W - 2.50W / 30Hz - 75Hz',
    waterAir: 'Air 40% / Water 50%',
    protocolRows: [
      { step: '1~3. 상피 제거·치은절제·판막거상', power: '1.50 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus REPAIR Perio' },
      { step: '5. Sulcular Debridement', power: '1.50 W', hz: '75 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus REPAIR Perio' },
      { step: '6. Bone Decortication', power: '2.50 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 70% / Water 80% · iPlus REPAIR Perio' },
      { step: '7. Final Sulcular Debridement (응고)', power: '1.50 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Air 10% / Water 10% · 이후 2×2 거즈 3~5분 압박' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(REPAIR PERIO) 기본 프리셋 기준입니다. 술후 최소 3개월 프로빙을 금지합니다.',
  },
  'proto-08': {
    presetImage: '/presets/scaling.jpg',
    tips: ['RFPT5', 'MZ6'],
    tip: 'RFPT5',
    power: '1.50W / 30Hz - 75Hz',
    waterAir: 'Air 40% / Water 50%',
    protocolRows: [
      { step: 'Inner / Outer Epithelium Removal', power: '1.50 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus Pocket Therapy Closed' },
      { step: 'Sulcular Debridement', power: '1.50 W', hz: '75 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus Pocket Therapy Closed' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(PERIO → Pocket Therapy Closed) 기본 프리셋 기준입니다.',
  },
  'proto-14': {
    presetImage: '/presets/laser-bandage.jpg',
  },
  'proto-03': {
    presetImage: '/presets/gingivectomy.jpg',
    tips: ['MT4', 'MZ6'],
    tip: 'MT4 / MZ6',
    power: '1.50W - 2.25W / 25Hz - 50Hz',
    waterAir: 'Air 20% / Water 30%',
    protocolRows: [
      { step: 'Rapid Cut (기본)', power: '1.50 W', hz: '30 Hz', tip: 'MT4', note: 'H mode · Air 20% / Water 30% · iPlus Gingivectomy 화면' },
      { step: 'Comfort Cut', power: '1.50 W', hz: '25 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 20% · iPlus Gingivectomy 화면' },
      { step: 'Gingivoplasty', power: '2.25 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 10% / Water 10% · iPlus Gingivectomy 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(SOFT TISSUE → GINGIVECTOMY) 기본 프리셋 100% 기준입니다.',
  },
  'proto-22': {
    presetImage: '/presets/biopsy.jpg',
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '2.75W / 40Hz (지혈 0.50W)',
    waterAir: 'Air 20% / Water 40%',
    protocolRows: [
      { step: 'Rapid Cut (절제)', power: '2.75 W', hz: '40 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 40% · iPlus Biopsy 화면 (전단지 참고 75Hz)' },
      { step: 'Comfort Cut', power: '1.50 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 20% · iPlus Biopsy 화면' },
      { step: 'Laser Bandage (Dry 지혈)', power: '0.50 W', hz: '50 Hz', tip: 'MZ6', note: 'S mode · Air 20% / Water 1% · iPlus Biopsy 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(SOFT TISSUE → BIOPSY) 기본 프리셋 기준입니다.',
  },
  'proto-21': {
    presetImage: '/presets/troughing.jpg',
  },
  'proto-19': {
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '2.75W / 40Hz (지혈 0.50W)',
    waterAir: 'Air 20% / Water 30%',
    protocolRows: [
      { step: 'Rapid Cut (절제)', power: '2.75 W', hz: '40 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 30% · iPlus Frenectomy 화면 (전단지 참고 75Hz)' },
      { step: 'Comfort Cut', power: '1.50 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 20% · iPlus Frenectomy 화면' },
      { step: 'Laser Bandage (Dry 지혈)', power: '0.50 W', hz: '50 Hz', tip: 'MZ6', note: 'S mode · Air 20% / Water 1% · iPlus Frenectomy 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(SOFT TISSUE → FRENECTOMY) 기본 프리셋 기준입니다.',
  },
  'proto-20': {
    presetImage: '/presets/biopsy.jpg',
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '2.75W / 40Hz (지혈 0.50W)',
    waterAir: 'Air 20% / Water 30%',
    protocolRows: [
      { step: 'Rapid Cut (절제)', power: '2.75 W', hz: '40 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 30% · iPlus Frenectomy 화면 (전단지 참고 75Hz)' },
      { step: 'Comfort Cut', power: '1.50 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 20% · iPlus Frenectomy 화면' },
      { step: 'Laser Bandage (Dry 지혈)', power: '0.50 W', hz: '50 Hz', tip: 'MZ6', note: 'S mode · Air 20% / Water 1% · iPlus Frenectomy 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(SOFT TISSUE → FRENECTOMY) 기본 프리셋 기준입니다. 2~4주간 스트레칭 안내를 병행합니다.',
  },
  'fibroma-removal': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/vNnX9QnRJ',
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '2.75W / 40Hz (지혈 0.50W)',
    waterAir: 'Air 20% / Water 40%',
    protocolRows: [
      { step: 'Rapid Cut (연조직 절제)', power: '2.75 W', hz: '40 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 40% · iPlus Biopsy 화면 (전단지 참고 75Hz)' },
      { step: 'Comfort Cut (부드러운 절제)', power: '1.50 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 20% · iPlus Biopsy 화면' },
      { step: 'Laser Bandage (Dry 지혈)', power: '0.50 W', hz: '50 Hz', tip: 'MZ6', note: 'S mode · Air 20% / Water 1% · 1~3mm 이격 조사' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(SOFT TISSUE → BIOPSY) 기본 프리셋 기준입니다. 점액낭종·유두종·섬유종 동일 술식 적용 가능.',
  },
  'proto-17': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/XeWeaxAdb',
    tips: ['MZ6', 'MC3'],
    tip: 'MZ6 / MC3',
    power: '2.00W - 2.50W / 30Hz - 50Hz',
    waterAir: 'Air 20~70% / Water 30~80%',
    protocolRows: [
      { step: '1. Gingivectomy (치은절제)', power: '2.00 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 30% · iPlus Osseous CL Closed (전단지 참고 2.5W/75Hz)' },
      { step: '2. Ostectomy (골절제)', power: '2.50 W', hz: '30 Hz', tip: 'MC3', note: 'H mode · Air 70% / Water 80% · iPlus Osseous CL Closed' },
      { step: '3. Osteoplasty (골성형)', power: '2.50 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 70% / Water 80% · iPlus Osseous CL Closed' },
      { step: '4. Gingivoplasty (치은성형)', power: '2.25 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 10% / Water 10% · iPlus Osseous CL Closed' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(PERIO → OSSEOUS CROWN LENGTHENING CLOSED) 기본 프리셋 기준입니다. 술후 클로르헥시딘 사용 금지.',
  },
  'proto-18': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/XeWeaxAdb',
    presetImage: '/presets/open-crown-lengthening.jpg',
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '2.00W - 2.50W / 30Hz - 50Hz',
    waterAir: 'Air 20~70% / Water 40~80%',
    protocolRows: [
      { step: '1. Incision (절개)', power: '2.00 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 40% · iPlus Osseous CL Open' },
      { step: '2. Flap (판막 거상)', power: '2.00 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 20% / Water 40% · iPlus Osseous CL Open' },
      { step: '3. Ostectomy (골절제)', power: '2.50 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 70% / Water 80% · iPlus Osseous CL Open' },
      { step: '4. Osteoplasty (골성형)', power: '2.25 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 70% / Water 80% · iPlus Osseous CL Open' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(PERIO → OSSEOUS CROWN LENGTHENING OPEN) 기본 프리셋 기준입니다.',
  },
  'proto-23': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/5bDG4Iwjq',
    tips: ['RFPT5', 'SFT8', 'MZ6'],
    tip: 'RFPT5 / SFT8 / MZ6',
    power: '1.50W / 30Hz - 50Hz',
    waterAir: 'Air 40% / Water 50%',
    protocolRows: [
      { step: '1~3. 상피제거·치은절제·데브리드먼트', power: '1.50 W', hz: '30 Hz', tip: 'RFPT5', note: 'H mode · Air 40% / Water 50% · iPlus REPAIR Implant' },
      { step: '4. Implant Decontamination', power: '1.50 W', hz: '30 Hz', tip: 'SFT8', note: 'H mode · Air 40% / Water 50% · iPlus 화면 (전단지 RFPT5 대안)' },
      { step: '5. Decortication (피질골 천공)', power: '1.50 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 40% / Water 50% · iPlus 화면 (전단지 참고 2.4W · 70/80%)' },
      { step: '6. Final Debridement (혈액응고)', power: '1.50 W', hz: '50 Hz', tip: 'RFPT5', note: 'H mode · Air 10% / Water 10% · 이후 2×2 거즈 2분 압박' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(REPAIR IMPLANT) 기본 프리셋 100% 기준입니다.',
  },
  'proto-15': {
    presetImage: '/presets/open-crown-lengthening.jpg',
  },
  'proto-16': {
    presetImage: '/presets/scaling.jpg',
  },
  'proto-24': {
    presetImage: '/presets/implant-uncovering.jpg',
  },
  'proto-26': {
    presetImage: '/presets/implant-uncovering.jpg',
  },
  'proto-27': {
    presetImage: '/presets/implant-uncovering.jpg',
  },
  'proto-04': {
    presetImage: '/presets/gingivoplasty.jpg',
  },
  'proto-depigmentation': {
    presetImage: '/presets/depigmentation.jpg',
    tips: ['MZ6', 'MZ5', 'MC3', 'MGG6'],
    tip: 'MZ6 (MZ5 / MC3 / MGG6)',
    power: '1.50W / 30Hz',
    waterAir: 'Air 40% / Water 50%',
    protocolRows: [
      { step: 'Gingival Depigmentation', power: '1.50 W', hz: '30 Hz', tip: 'MZ6', note: 'H mode · Air 40% / Water 50% · iPlus EXPANDED 화면 (치은과 30° · 1mm 거리)' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(EXPANDED → GINGIVAL DEPIGMENTATION) 기본 프리셋 기준입니다. (※ 전단지 인쇄본의 공기/물 50/40%는 장비 기준 Air 40% / Water 50%로 적용)',
  },
  'proto-09': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/hLkbhr8PE',
    presetImage: '/presets/veneer-removal.jpg',
    tips: ['MZ10', 'MZ8', 'MC12'],
    tip: 'MZ10 (MZ8 / MC12)',
    power: '3.50W / 20Hz',
    waterAir: 'Air 50% / Water 50%',
    protocolRows: [
      { step: 'Veneer Removal', power: '3.50 W', hz: '20 Hz', tip: 'MZ10', note: 'H mode · 175mJ · Air 50% / Water 50% · iPlus 화면 (비니어당 ~60초, 최대 320mJ/6.25W 이하)' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(RESTORATIVE → CROWN AND VENEER REMOVAL) 기본 프리셋 기준입니다. PFM·금속 표면 절대 사용 금지.',
  },
  'crown-removal': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/h608Wi8wL',
    tips: ['MZ10', 'MZ8', 'MC12'],
    tip: 'MZ10 (MZ8 / MC12)',
    power: '4.50W / 20Hz',
    waterAir: 'Air 50% / Water 50%',
    protocolRows: [
      { step: 'Crown Removal (iPlus 화면)', power: '4.50 W', hz: '20 Hz', tip: 'MZ10', note: 'H mode · Air 50% / Water 50% · iPlus 화면 (전단지 참고 4.0W · 면당 30초, 최대 5분)' },
      { step: 'Veneer Removal', power: '3.50 W', hz: '20 Hz', tip: 'MZ10', note: 'H mode · 175mJ · Air 50% / Water 50% · iPlus 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(RESTORATIVE → CROWN AND VENEER REMOVAL) 기본 프리셋 기준입니다. PFM·금속·금속 산화물 시멘트 절대 사용 금지.',
  },
  'proto-28': {
    presetImage: '/presets/class-3-5.jpg',
    tips: ['MZ6', 'MZ8'],
    tip: 'MZ6 (Class III–V)',
    power: '2.50W - 3.25W / 15Hz - 50Hz',
    waterAir: 'Air 60% / Water 40%',
    protocolRows: [
      { step: 'Comfort Prep', power: '2.50 W', hz: '15 Hz', tip: 'MZ6', note: 'H mode · Air 60% / Water 40% · iPlus Class III-V 화면' },
      { step: 'Rapid Prep', power: '3.25 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 60% / Water 50% · iPlus Class III-V 화면' },
      { step: 'Bond Prep (레이저 에칭)', power: '2.50 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 60% / Water 40% · iPlus Class III-V 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(RESTORATIVE → CLASS III-V) 기본 프리셋 기준입니다. (Class I-II는 MZ8 · Comfort 5.00W/15Hz · Rapid 8.00W/20Hz · Bond 4.50W/50Hz)',
  },
  'proto-29': {
    presetImage: '/presets/class-3-5.jpg',
  },
  'proto-30': {
    presetImage: '/presets/class-3-5.jpg',
  },
  'proto-31': {
    presetImage: '/presets/deciduous.jpg',
    tips: ['MZ6'],
    tip: 'MZ6',
    power: '3.25W - 4.50W / 20Hz - 50Hz',
    waterAir: 'Air 60% / Water 60%',
    protocolRows: [
      { step: 'Comfort Prep (유치 전용)', power: '3.25 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 60% / Water 60% · iPlus DECIDUOUS 화면' },
      { step: 'Rapid Prep (유치 전용)', power: '4.50 W', hz: '20 Hz', tip: 'MZ6', note: 'H mode · Air 80% / Water 60% · iPlus DECIDUOUS 화면' },
      { step: 'Bond Prep (유치 전용)', power: '2.50 W', hz: '50 Hz', tip: 'MZ6', note: 'H mode · Air 60% / Water 40% · iPlus DECIDUOUS 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(RESTORATIVE → DECIDUOUS) 전용 기본 프리셋 기준입니다.',
  },
  'proto-05': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/2wNKqfjgQ',
  },
  'proto-06': {
    nasUrl: 'https://webhard.imegagen.com:5001/sharing/2wNKqfjgQ',
    tips: ['RFT2', 'MZ8'],
    tip: 'RFT2 / MZ8',
    power: '1.25W - 1.50W / 20Hz - 50Hz',
    waterAir: 'Air 1~20% / Water 1~90%',
    protocolRows: [
      { step: '1. Access (근관 접근)', power: '6.00 W', hz: '20 Hz', tip: 'MZ8', note: 'H mode · Air 90% / Water 70% · iPlus RAPIDENDO' },
      { step: '2. Coronal Conditioning (선택)', power: '1.50 W', hz: '20 Hz', tip: 'RFT2', note: 'H mode · Air 20% / Water 90% · iPlus RAPIDENDO' },
      { step: '4. Intracanal Debridement', power: '1.25 W', hz: '50 Hz', tip: 'RFT2', note: 'H mode · Air 20% / Water 20% · 팁을 빼는 동안만 활성화' },
      { step: '5. Radial Disinfection (세척)', power: '1.25 W', hz: '50 Hz', tip: 'RFT2', note: 'H mode · Air 1% / Water 1% · iPlus RAPIDENDO' },
      { step: '6. Optional Dry Disinfection', power: '0.75 W', hz: '20 Hz', tip: 'RFT2', note: 'H mode · Air 10% / Water 1% · iPlus RAPIDENDO' },
      { step: '7. Laser Rinse (선택)', power: '1.50 W', hz: '20 Hz', tip: 'RFT2', note: 'H mode · Air 20% / Water 90% · iPlus RAPIDENDO' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(ENDO → RAPIDENDO STEPS 1-7) 기본 프리셋 100% 기준입니다.',
  },
  'proto-33': {
    presetImage: '/presets/pulpotomy.jpg',
    tips: ['MZ8', 'MZ6'],
    tip: 'MZ8',
    power: '2.00W / 50Hz (Access 6.00W)',
    waterAir: 'Air 20% / Water 1%',
    protocolRows: [
      { step: '1. Access (치수강 개방)', power: '6.00 W', hz: '20 Hz', tip: 'MZ8', note: 'H mode · Air 90% / Water 70% · iPlus PULPOTOMY 화면' },
      { step: '2. Coagulation (지혈·응고)', power: '2.00 W', hz: '50 Hz', tip: 'MZ8', note: 'S mode · Air 20% / Water 1% · iPlus PULPOTOMY 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(ENDO → PULPOTOMY) 기본 프리셋 기준입니다.',
  },
  'proto-35': {
    presetImage: '/presets/pulpotomy.jpg',
    tips: ['MZ8', 'MZ6'],
    tip: 'MZ8',
    power: '2.00W / 50Hz (Access 6.00W)',
    waterAir: 'Air 20% / Water 1%',
    protocolRows: [
      { step: '1. Access (치수강 개방)', power: '6.00 W', hz: '20 Hz', tip: 'MZ8', note: 'H mode · Air 90% / Water 70% · iPlus PULPOTOMY 화면' },
      { step: '2. Coagulation (지혈·응고)', power: '2.00 W', hz: '50 Hz', tip: 'MZ8', note: 'S mode · Air 20% / Water 1% · iPlus PULPOTOMY 화면' },
    ],
    protocolNote: 'Waterlase iPlus 장비 터치스크린(ENDO → PULPOTOMY) 기본 프리셋 기준입니다.',
  },
  'proto-apicoectomy': {
    presetImage: '/presets/apicoectomy.jpg',
  },
};

const protocols = JSON.parse(fs.readFileSync(PROTO_PATH, 'utf-8'));

// Build reverse map protocolId -> brochureIds
const protoToBrochures = new Map();
for (const b of BROCHURES) {
  for (const pid of b.protocolIds) {
    if (!protoToBrochures.has(pid)) protoToBrochures.set(pid, []);
    protoToBrochures.get(pid).push(b.id);
  }
}

let updatedCount = 0;
const nextProtocols = protocols.map((p) => {
  const ov = PRESET_OVERRIDES[p.id];
  const brochureIds = protoToBrochures.get(p.id) || [];
  if (ov) updatedCount += 1;
  return {
    ...p,
    ...(ov || {}),
    brochureIds,
  };
});

fs.writeFileSync(PROTO_PATH, JSON.stringify(nextProtocols, null, 2), 'utf-8');
fs.writeFileSync(BROCHURE_PATH, JSON.stringify(BROCHURES, null, 2), 'utf-8');

console.log(`Synced ${updatedCount} protocols with iPlus device presets + ${BROCHURES.length} brochures.`);
