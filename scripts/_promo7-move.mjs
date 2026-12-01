import fs from 'node:fs';
const f = 'site/assets/home.js';
let t = fs.readFileSync(f, 'utf8');

/* 提取 promo7 模板块 */
const startMark = '${(data.promo7 || []).length';
const si = t.indexOf(startMark);
if (si < 0) {
  console.log('MISS promo7 块');
  process.exit(1);
}
const endMark = ": ''}";
const ei = t.indexOf(endMark, si);
if (ei < 0) {
  console.log('MISS promo7 结束标记');
  process.exit(1);
}
const block = t.slice(si, ei + endMark.length);

/* 从原位置删除（连同后面的空行） */
let rest = (t.slice(0, si) + t.slice(ei + endMark.length)).replace(/\n{3,}/g, '\n\n');

/* 插到 services 之前 */
const anchor = '<div class="pns-services">';
const ai = rest.indexOf(anchor);
if (ai < 0) {
  console.log('MISS services 锚点');
  process.exit(1);
}
rest = rest.slice(0, ai) + block + '\n\n' + rest.slice(ai);

fs.writeFileSync(f, rest, 'utf8');
console.log('7 折专区已移到服务条之前（首屏可见）');
