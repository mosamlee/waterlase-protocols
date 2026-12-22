import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const CLIENT_PATH = path.join(ROOT, 'src', 'data', 'clientProtocols.json');
const SALES_PATH = path.join(ROOT, 'server-data', 'salesOverlay.json');

function cleanMetaTags(str) {
  if (!str) return str;
  return String(str)
    .replace(/\s*\((?:애니메이션 자막[^)]*|영상 장면 판독[^)]*|영상 자막[^)]*|사용 기구 자막 미표기|프로토콜 가이드|사용설명서 마취·통증 관찰 원칙)\)/g, '')
    .replace(/실제 구강에서 핸드피스를 비니어 표면에 두고 조사하며 흡입·견인을 병행하는 장면/g, '비니어 표면에 비접촉(약 1 mm)으로 조사하며 흡입·견인을 병행')
    .replace(/에리스리톨 공기 약물 전달/g, '에리스리톨 에어 폴리싱')
    .replace(/^도 경사 형성$/g, '45도 경사 형성')
    .replace(/영상에서 치은 칼라를 제거/g, '절개된 치은 칼라를 제거')
    .replace(/섬유모세포 부착을 돕는다고 설명/g, '섬유모세포 부착 환경을 조성')
    .replace(/치수강 접근$/g, '경조직 설정으로 치수강에 접근')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const SUMMARY_FIXES = {
  'proto-14': '구내염 병변에 저출력 비접촉 레이저를 조사해 통증 완화와 치유를 돕는 보조 프로토콜',
  'proto-18': '절개, 판막 거상, 골 절제·성형, 복위·봉합까지 단계별 프리셋으로 진행하는 개방형 치관연장술',
  'proto-16': '치주 병변 접근을 위한 판막 절개부터 외측 상피 제거까지 단계별로 진행하는 치주 외과 프로토콜',
  'proto-30': '4급 와동의 협·설측 베벨 형성과 우식 제거, 본딩 표면 준비 프로토콜',
  'proto-31': '유치 전용(DECIDUOUS) 프리셋으로 와동 형성과 본딩 표면을 준비하는 소아 수복 프로토콜',
  'proto-35': '치수강 접근, 치수 제거, 5 mm 이격 저출력 지혈로 이어지는 유치 치수 절단술',
};

const NOTE_FIXES = {
  'proto-01': 'Waterlase iPlus 장비 터치스크린(REPAIR PERIO) 기본 프리셋 기준입니다.',
  'proto-17': 'Waterlase iPlus 장비 터치스크린(PERIO → OSSEOUS CROWN LENGTHENING CLOSED) 기본 프리셋 기준입니다.',
  'proto-14': '대표 세팅 기준이며, 실제 시술 시 장비 화면 표시값과 환자 반응을 최종 기준으로 확인하세요.',
};

const clientProtocols = JSON.parse(fs.readFileSync(CLIENT_PATH, 'utf-8'));

const cleanedClient = clientProtocols.map((p) => {
  const nextPoints = (p.points || []).map((pt) => ({
    label: cleanMetaTags(pt.label),
    text: cleanMetaTags(pt.text),
  }));

  // Ensure post-op clinical cautions live cleanly in clinical points instead of settings table footnote
  if (p.id === 'proto-01' && !nextPoints.some((pt) => pt.text.includes('3개월'))) {
    nextPoints.push({
      label: '술후 관리',
      text: '신부착 안정화를 위해 술후 최소 3개월간 치주 탐침(Probing)을 피하고 부드럽게 구강 위생을 관리합니다.',
    });
  }
  if (p.id === 'proto-17' && !nextPoints.some((pt) => pt.text.includes('클로르헥시딘'))) {
    nextPoints.push({
      label: '술후 관리',
      text: '술후 구강 세정 시 클로르헥시딘 사용을 피하고, 첫 1주간 치은연하 세정을 삼갑니다.',
    });
  }

  return {
    ...p,
    summary: SUMMARY_FIXES[p.id] || cleanMetaTags(p.summary),
    protocolNote: NOTE_FIXES[p.id] || cleanMetaTags(p.protocolNote),
    points: nextPoints,
  };
});

fs.writeFileSync(CLIENT_PATH, JSON.stringify(cleanedClient, null, 2), 'utf-8');

// Clean salesOverlay.json meta tags
const salesOverlay = JSON.parse(fs.readFileSync(SALES_PATH, 'utf-8'));
if (salesOverlay.protocolMeta) {
  for (const key of Object.keys(salesOverlay.protocolMeta)) {
    const m = salesOverlay.protocolMeta[key];
    if (m.salesMent) m.salesMent = cleanMetaTags(m.salesMent);
    if (Array.isArray(m.evidences)) {
      m.evidences = m.evidences.map((ev) => ({ ...ev, text: cleanMetaTags(ev.text) }));
    }
  }
}
if (Array.isArray(salesOverlay.salesOnlyProtocols)) {
  salesOverlay.salesOnlyProtocols = salesOverlay.salesOnlyProtocols.map((sp) => ({
    ...sp,
    summary: cleanMetaTags(sp.summary),
    points: (sp.points || []).map((pt) => ({
      label: cleanMetaTags(pt.label),
      text: cleanMetaTags(pt.text),
    })),
    evidences: (sp.evidences || []).map((ev) => ({ ...ev, text: cleanMetaTags(ev.text) })),
  }));
}

fs.writeFileSync(SALES_PATH, JSON.stringify(salesOverlay, null, 2), 'utf-8');

// Verify zero remaining meta tags
const checkStr = JSON.stringify(cleanedClient) + JSON.stringify(salesOverlay);
const leftover = checkStr.match(/애니메이션 자막|영상 장면 판독|영상 자막|사용 기구 자막 미표기|공기 약물 전달|도 경사 형성/g);
console.log('Cleaned 31 client protocols + salesOverlay. Remaining meta/typo matches:', leftover ? leftover.length : 0);
