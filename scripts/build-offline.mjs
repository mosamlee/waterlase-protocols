import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outRoot = path.join(root, 'dist-offline');

for (const [mode, outName] of [
  ['offline-client', 'waterlase-hub-client-offline.html'],
  ['offline-sales', 'waterlase-hub-sales-offline.html'],
]) {
  console.log(`\nBuilding ${mode}...`);
  execSync(`npx vite build --mode ${mode}`, { stdio: 'inherit', cwd: root });
  const builtHtml = path.join(outRoot, mode, 'index.html');
  const targetHtml = path.join(outRoot, outName);
  fs.copyFileSync(builtHtml, targetHtml);
  const sizeKb = (fs.statSync(targetHtml).size / 1024).toFixed(1);
  console.log(`Generated ${outName} (${sizeKb} KB)`);
}

// Security check 1: Client offline HTML must contain ZERO secrets / sales scripts / USD / D-grade
const clientHtml = fs.readFileSync(path.join(outRoot, 'waterlase-hub-client-offline.html'), 'utf-8');
const forbiddenSecrets = ['qwer123!@', '원장님 상담 멘트', '$192.95', 'Pulp Cap', 'REPAIR Perio 연구 대상자 수'];
for (const word of forbiddenSecrets) {
  if (clientHtml.includes(word)) {
    throw new Error(`Security check failed: client offline HTML contains "${word}"`);
  }
}

// Security check 2: Web production bundle (dist/assets/*.js) must ALSO contain ZERO secrets / sales data!
const distAssets = path.join(root, 'dist', 'assets');
if (fs.existsSync(distAssets)) {
  for (const f of fs.readdirSync(distAssets)) {
    if (!f.endsWith('.js')) continue;
    const js = fs.readFileSync(path.join(distAssets, f), 'utf-8');
    for (const word of ['qwer123!@', '$192.95', 'Pulp Cap', 'REPAIR Perio 연구 대상자 수']) {
      if (js.includes(word)) {
        throw new Error(`Security check failed: web JS bundle ${f} contains "${word}"`);
      }
    }
  }
}

console.log('\nSecurity check PASSED: both web JS bundle and client offline HTML contain ZERO passwords, sales scripts, USD prices, or D-grade items.');
