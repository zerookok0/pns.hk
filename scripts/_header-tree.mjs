import fs from 'node:fs';

const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const start = h.indexOf('<header id="cx-header"');
const end = h.indexOf('</header>', start);
let frag = h.slice(start, end + 9);
console.log('header 原始长度', frag.length);

/* 清理 */
frag = frag.replace(/<!---->/g, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
frag = frag.replace(/<e2-loading[\s\S]*?<\/e2-loading>/gi, '');

/* 结构树：打印标签 + class（深度 ≤ 5） */
const tree = [];
const re = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g;
let m;
let depth = 0;
while ((m = re.exec(frag))) {
  const [, close, tag, attrs] = m;
  if (['img', 'input', 'br', 'hr', 'path', 'svg', 'use', 'source'].includes(tag)) {
    if (!close) {
      const cls = (attrs.match(/class="([^"]*)"/) || [])[1] || '';
      const src = (attrs.match(/src="([^"]*)"/) || [])[1] || '';
      const txt = (attrs.match(/alt="([^"]*)"/) || [])[1] || '';
      tree.push('  '.repeat(depth) + `<${tag} class="${cls.slice(0, 60)}" ${src ? 'src=' + src.split('/').pop().split('?')[0].slice(0, 40) : ''} ${txt ? 'alt=' + txt.slice(0, 20) : ''}>`);
    }
    continue;
  }
  const cls = (close ? '' : (attrs.match(/class="([^"]*)"/) || [])[1] || '');
  const id = (close ? '' : (attrs.match(/id="([^"]*)"/) || [])[1] || '');
  if (close) depth = Math.max(0, depth - 1);
  else {
    if (depth <= 5) tree.push('  '.repeat(depth) + `<${tag}${id ? ' #' + id : ''}${cls ? ' .' + cls.split(/\s+/).join('.') : ''}>`);
    depth++;
  }
}
fs.writeFileSync('raw/pns/fragments/header-tree.txt', tree.join('\n'), 'utf8');
console.log('结构行数', tree.length, '→ raw/pns/fragments/header-tree.txt');
console.log(tree.slice(0, 60).join('\n'));
