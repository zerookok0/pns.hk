import fs from 'node:fs';

const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const start = h.indexOf('<pns-product-preview');
if (start < 0) {
  console.log('未找到 pns-product-preview');
  process.exit(1);
}

/* 配平到 </pns-product-preview> */
let depth = 0;
let i = start;
let end = -1;
const re = /<(\/?)pns-product-preview\b[^>]*>/g;
re.lastIndex = start;
let m;
while ((m = re.exec(h))) {
  if (m[1] === '/') {
    depth--;
    if (depth === 0) {
      end = m.index + m[0].length;
      break;
    }
  } else depth++;
}

const frag = h.slice(start, end > 0 ? end : start + 6000);
fs.writeFileSync('raw/pns/fragments/card.html', frag, 'utf8');
console.log('卡片片段长度', frag.length);

/* 结构树（深度 ≤6，只列标签 + class） */
const tree = [];
let d = 0;
const tagRe = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g;
let t;
while ((t = tagRe.exec(frag))) {
  const [, close, tag, attrs] = t;
  const selfClose = /\/>$/.test(t[0]);
  if (close) {
    d = Math.max(0, d - 1);
    continue;
  }
  const cls = (attrs.match(/class="([^"]*)"/) || [])[1] || '';
  const txt = (attrs.match(/>([^<]{1,30})</) || [])[1] || '';
  if (d <= 6) tree.push('  '.repeat(d) + `<${tag}${cls ? ' .' + cls.split(/\s+/).slice(0, 3).join('.') : ''}>`);
  if (!selfClose && !['img', 'input', 'br'].includes(tag)) d++;
}
console.log(tree.slice(0, 70).join('\n'));
