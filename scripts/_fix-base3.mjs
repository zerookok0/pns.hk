import fs from 'node:fs';
// 给三个脚本补 BASE 定义与 noProxy
for (const [f, h] of [['scripts/_shot-promo7b.mjs', 1200], ['scripts/_check-dates.mjs', 1200], ['scripts/_shot3.mjs', 1100]]) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  if (!t.includes('const BASE =')) {
    t = t.replace(
      `import { openBrowser } from './browser.mjs';`,
      `import { openBrowser } from './browser.mjs';\n\nconst BASE = process.argv[2] || 'http://127.0.0.1:4200';`
    );
  }
  t = t.replace(/const b = await openBrowser\(\{ width: (\d+), height: (\d+)(, noProxy: true)? \}\);/,
    (_m, w, hh) => `const b = await openBrowser({ width: ${w}, height: ${hh}, noProxy: true });`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('已补 BASE/noProxy:', f);
}
