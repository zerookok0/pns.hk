import fs from 'node:fs';
const raw = fs.readFileSync('raw/pns/promo7/113998.html', 'utf8');
const h = raw.replace(/\\u002F/g, '/').replace(/\\u0022/g, '"').replace(/\\"/g, '"');
const i = h.indexOf('"defaultVariantCode":"113998"');
const seg = h.slice(Math.max(0, i - 2500), i + 2500);
console.log(seg.replace(/\s+/g, ' ').slice(0, 2600));
