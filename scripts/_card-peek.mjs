import fs from 'node:fs';
const frag = fs.readFileSync('raw/pns/fragments/card.html', 'utf8');
const i = frag.indexOf('class="preview-product"');
console.log('offset', i, 'of', frag.length);
const seg = frag.slice(Math.max(0, i - 200), i + 2600);
console.log(seg.replace(/\s+/g, ' '));
