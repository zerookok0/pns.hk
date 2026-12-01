import fs from 'node:fs';
const f = 'scripts/_check-hero-terms.mjs';
let t = fs.readFileSync(f, 'utf8');
t = t.replace(
  `import { openBrowser } from './browser.mjs';`,
  `import { openBrowser } from './browser.mjs';\n\nconst BASE = process.argv[2] || 'http://127.0.0.1:4200';`
);
t = t.replace(`const b = await openBrowser({ width: 1440, height: 1400 });`, `const b = await openBrowser({ width: 1440, height: 1400, noProxy: true });`);
t = t.replace(`await b.goto('\${BASE}/', 4200);`, `await b.goto(BASE + '/', 4200);`);
fs.writeFileSync(f, t, 'utf8');
console.log(t.slice(0, 400));
