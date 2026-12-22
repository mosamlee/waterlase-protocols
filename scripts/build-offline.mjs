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

// Sanity check: ensure client offline HTML has zero leaked internal sales data
const clientHtml = fs.readFileSync(path.join(outRoot, 'waterlase-hub-client-offline.html'), 'utf-8');
for (const forbidden of ['원장님 상담 멘트', '$192.95', 'Pulp Cap', '검수 메모']) {
  if (clientHtml.includes(forbidden)) {
    throw new Error(`Security check failed: client offline HTML contains "${forbidden}"`);
  }
}
console.log('\nSecurity check PASSED: client offline HTML contains zero internal sales strings.');
