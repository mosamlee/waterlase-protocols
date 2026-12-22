import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tipsPath = path.join(root, 'src', 'data', 'clientTips.json');
const cachePath = path.join(root, 'server-data', 'tipImageCache.json');

const tips = JSON.parse(fs.readFileSync(tipsPath, 'utf-8'));
const existing = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf-8')) : {};

// Prioritize Waterlase tips (46) for offline caching to keep offline HTML lean (~1.5-2.5 MB)
const targets = tips.filter((t) => t.isWaterlase && t.img && t.img.startsWith('http'));
console.log(`Caching ${targets.length} Waterlase tip images for offline builds...`);

let ok = 0;
let skipped = 0;
let failed = 0;

for (const tip of targets) {
  if (existing[tip.id] && existing[tip.id].startsWith('data:image/')) {
    skipped++;
    continue;
  }
  try {
    // Request smaller Shopify thumbnail variant (~240px) if supported, else original
    const url = tip.img.includes('cdn.shopify.com') && !tip.img.includes('width=')
      ? `${tip.img}${tip.img.includes('?') ? '&' : '?'}width=240`
      : tip.img;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || 'image/png';
    const buf = Buffer.from(await res.arrayBuffer());
    existing[tip.id] = `data:${ct.split(';')[0]};base64,${buf.toString('base64')}`;
    ok++;
  } catch (err) {
    failed++;
    console.warn(`  [fallback SVG] ${tip.id}: ${err.message}`);
  }
}

fs.mkdirSync(path.dirname(cachePath), { recursive: true });
fs.writeFileSync(cachePath, JSON.stringify(existing), 'utf-8');
const kb = (fs.statSync(cachePath).size / 1024).toFixed(1);
console.log(`Done: ${ok} downloaded, ${skipped} cached, ${failed} failed (SVG fallback ready). Cache size: ${kb} KB`);
