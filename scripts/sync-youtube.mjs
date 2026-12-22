import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const CHANNEL_HANDLE = '@megagenglobal';
const QUERIES = ['Waterlase', 'BIOLASE', '워터레이즈', '워터레이저', '물방울'];
const ROOT = process.cwd();
const PROTOCOLS_PATH = path.join(ROOT, 'src', 'data', 'clientProtocols.json');
const OUT_PATH = path.join(ROOT, 'server-data', 'youtubeCandidates.json');

const existingProtocols = JSON.parse(fs.readFileSync(PROTOCOLS_PATH, 'utf-8'));
const existingYtIds = new Set(existingProtocols.map((p) => p.youtubeId).filter(Boolean));

function extractYtInitialData(html) {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = '];
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const start = idx + marker.length;
    const end = html.indexOf(';</script>', start);
    if (end === -1) continue;
    try {
      return JSON.parse(html.slice(start, end));
    } catch {
      // try next marker
    }
  }
  return null;
}

function walkVideoRenderers(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (node.videoRenderer && node.videoRenderer.videoId) {
    out.push(node.videoRenderer);
  }
  for (const val of Object.values(node)) {
    if (Array.isArray(val)) {
      for (const item of val) walkVideoRenderers(item, out);
    } else if (val && typeof val === 'object') {
      walkVideoRenderers(val, out);
    }
  }
  return out;
}

function getText(obj) {
  if (!obj) return '';
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) return obj.runs.map((r) => r.text || '').join('');
  return '';
}

function parseDurationSec(durText) {
  if (!durText) return null;
  const parts = durText.trim().split(':').map(Number);
  if (parts.some(Number.isNaN)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function isWaterlaseRelated(title, desc) {
  const hay = `${title} ${desc}`.toLowerCase();
  return /waterlase|biolase|워터레이즈|워터레이저|물방울\s*레이저|repair\s*(perio|implant)|rapid\s*endo/i.test(hay);
}

function classifyVideo(title, desc, durationSec) {
  const hay = `${title} ${desc}`.toLowerCase();
  if (durationSec !== null && durationSec < 60) {
    return { type: 'promo_or_short', reason: '60초 미만 숏폼/티저' };
  }
  if (/사용\s*가이드|user\s*guide|사용법|사용\s*방법|관리법|핸드피스|트렁크\s*파이버|설치|세척|유지\s*보수|maintenance|setup|how\s*to\s*use/i.test(hay)) {
    return { type: 'user_guide', reason: '장비 사용·관리 가이드' };
  }
  if (/인터뷰|interview|후기|유저|testimonial|원장님|교수/i.test(hay)) {
    return { type: 'interview', reason: '유저 인터뷰·후기' };
  }
  if (/gamex|sidex|하이라이트|highlight|대표\s*메세지|ceo'?s\s*greeting|unveiled|daily routine|teaser|홍보|promo|소개|webinar|세미나/i.test(hay) && !/clinical\s*protocol|removal|frenectomy|gingivectomy|crown\s*lengthening|endodontics|periodontitis|implantitis|fibroma|apicoectomy/i.test(hay)) {
    return { type: 'promo_or_short', reason: '홍보·전시회·대표 메시지' };
  }
  if (/protocol|perio|implant|veneer|crown|fibroma|frenectomy|gingivectomy|gingivoplasty|depigment|endo|root canal|apico|pulpotomy|pulp|class\s*[iv1-5]|troughing|biopsy|ulcer|flap|scaling|치주|임플란트|비니어|크라운|섬유종|소대|치은|근관|치근단|충치|구내염/i.test(hay)) {
    return { type: 'clinical', reason: '임상 프로토콜 영상' };
  }
  return { type: 'other', reason: '기타 워터레이즈 영상 (수동 확인)' };
}

function matchProtocol(title) {
  const t = title.toLowerCase();
  const rules = [
    ['proto-01', /repair\s*perio|periodontitis|치주염/i],
    ['proto-08', /non-surgical\s*perio|폐쇄형\s*치주/i],
    ['proto-14', /ulcer|구내염/i],
    ['proto-scaling', /scaling|스케일링/i],
    ['proto-03', /gingivectomy|치은절제/i],
    ['proto-21', /troughing|트로핑|열구/i],
    ['proto-22', /biopsy|생검/i],
    ['proto-19', /maxillary\s*frenectomy|상순소대/i],
    ['proto-20', /lingual\s*frenectomy|설소대/i],
    ['proto-19', /frenectomy|소대/i],
    ['fibroma-removal', /fibroma|섬유종/i],
    ['proto-17', /closed.*crown\s*lengthening|폐쇄형.*치관연장/i],
    ['proto-18', /open.*crown\s*lengthening|개방형.*치관연장/i],
    ['proto-17', /crown\s*lengthening|치관연장/i],
    ['proto-23', /repair\s*implant|peri[- ]?implantitis|임플란트\s*주위염/i],
    ['proto-24', /open\s*flap\s*implant/i],
    ['proto-26', /implant\s*uncovering|implant\s*recovery|임플란트\s*(노출|2차)/i],
    ['proto-27', /socket\s*debridement|발치와/i],
    ['proto-15', /flap\s*surgery|판막/i],
    ['proto-04', /gingivoplasty|치은성형/i],
    ['proto-depigmentation', /depigmentation|gum\s*bleaching|색소|멜라닌/i],
    ['proto-09', /veneer\s*removal|비니어\s*제거/i],
    ['crown-removal', /crown\s*removal|크라운\s*제거/i],
    ['proto-28', /class\s*(v|5)\b|치경부/i],
    ['proto-29', /class\s*(iii|3)\b/i],
    ['proto-30', /class\s*(iv|4)\b/i],
    ['proto-31', /deciduous.*class\s*(i|1)\b|유치.*와동/i],
    ['proto-06', /rapid\s*endo/i],
    ['proto-05', /root\s*canal|근관\s*(세척|소독)/i],
    ['proto-33', /pulpotomy|치수\s*절단/i],
    ['proto-apicoectomy', /apicoectomy|치근단/i],
  ];
  for (const [id, re] of rules) {
    if (re.test(t)) {
      const p = existingProtocols.find((x) => x.id === id);
      return p ? { protocolId: p.id, protocolTitle: p.title, category: p.category } : null;
    }
  }
  return null;
}

async function fetchChannelSearch(query) {
  const url = `https://www.youtube.com/${CHANNEL_HANDLE}/search?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const html = await res.text();
  const initialData = extractYtInitialData(html);
  if (!initialData) return [];
  return walkVideoRenderers(initialData);
}

const byId = new Map();

for (const q of QUERIES) {
  try {
    const renderers = await fetchChannelSearch(q);
    for (const vr of renderers) {
      const id = vr.videoId;
      if (byId.has(id)) continue;
      const title = getText(vr.title);
      const desc = getText(vr.descriptionSnippet);
      const duration = getText(vr.lengthText);
      const published = getText(vr.publishedTimeText);
      const views = getText(vr.shortViewCountText);
      const durationSec = parseDurationSec(duration);

      if (!isWaterlaseRelated(title, desc)) continue;

      const cls = classifyVideo(title, desc, durationSec);
      const match = cls.type === 'clinical' ? matchProtocol(title) : null;

      byId.set(id, {
        videoId: id,
        url: `https://youtu.be/${id}`,
        title,
        desc,
        duration,
        durationSec,
        published,
        views,
        type: cls.type,
        reason: cls.reason,
        alreadyInHub: existingYtIds.has(id),
        suggestedMatch: match,
      });
    }
  } catch (err) {
    console.error(`[query="${q}"] failed:`, err.message);
  }
}

const all = Array.from(byId.values());
const summary = {
  channel: CHANNEL_HANDLE,
  crawledAt: new Date().toISOString(),
  totalFound: all.length,
  counts: {
    clinical: all.filter((v) => v.type === 'clinical').length,
    user_guide: all.filter((v) => v.type === 'user_guide').length,
    interview: all.filter((v) => v.type === 'interview').length,
    promo_or_short: all.filter((v) => v.type === 'promo_or_short').length,
    other: all.filter((v) => v.type === 'other').length,
  },
  videos: all,
};

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(summary, null, 2), 'utf-8');

console.log(`\nCrawled ${CHANNEL_HANDLE}: found ${all.length} Waterlase-related videos`);
console.log('Counts:', summary.counts);
for (const group of ['clinical', 'user_guide', 'other', 'interview', 'promo_or_short']) {
  const list = all.filter((v) => v.type === group);
  if (list.length === 0) continue;
  console.log(`\n=== ${group.toUpperCase()} (${list.length}) ===`);
  for (const v of list) {
    const tag = v.alreadyInHub ? '[이미 등록됨]' : '[신규]';
    const matchStr = v.suggestedMatch ? ` -> 추천 매칭: ${v.suggestedMatch.protocolTitle}` : '';
    console.log(`  ${tag} ${v.videoId} | ${v.duration || '?'} | ${v.title}${matchStr}`);
  }
}
