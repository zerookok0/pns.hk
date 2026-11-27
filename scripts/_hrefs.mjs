import fs from 'node:fs';
const t = fs.readFileSync('site/partials/header.html', 'utf8');
const m = [...t.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
const uniq = [...new Set(m)];
console.log(uniq.slice(0, 30).join('\n'));
console.log('--- total', uniq.length);
