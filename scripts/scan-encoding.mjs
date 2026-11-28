import fs from 'node:fs';
import path from 'node:path';

const dirs = ['site', 'site/assets', 'site/partials', 'data'];
const bad = [];
for (const d of dirs) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) {
    const full = path.join(d, f);
    if (!fs.statSync(full).isFile()) continue;
    if (!/\.(html|js|css|json|mjs)$/.test(f)) continue;
    const t = fs.readFileSync(full, 'utf8');
    const n = (t.match(/\uFFFD/g) || []).length;
    if (n > 0) bad.push([full, n]);
  }
}
console.log('含替换字符（乱码）的文件:', bad.length);
bad.sort((a, b) => b[1] - a[1]);
for (const [f, n] of bad) console.log(' ', String(n).padStart(4), f);
