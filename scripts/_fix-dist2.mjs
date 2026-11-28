import fs from 'node:fs';
const f = 'scripts/gen-reviews.mjs';
let t = fs.readFileSync(f, 'utf8');

const anchor = `  list.sort((a, b) => (a.d < b.d ? 1 : -1));`;
const inject = `  /* 校正：让小样本平均星级贴近真实评分（±0.08） */
  const target = Number(p.rating) || 4;
  for (let pass = 0; pass < 8; pass++) {
    const avg = list.reduce((n, x) => n + x.r, 0) / list.length;
    const diff = target - avg;
    if (Math.abs(diff) < 0.08) break;
    const idx = diff > 0 ? list.findIndex((x) => x.r < 5) : list.findIndex((x) => x.r > 2);
    if (idx < 0) break;
    list[idx].r += diff > 0 ? 1 : -1;
    if (list[idx].r <= 3) list[idx].t = pick(TEXT.mid, r);
  }

  list.sort((a, b) => (a.d < b.d ? 1 : -1));`;

if (!t.includes(anchor)) console.log('MISS sort 锚点');
else if (t.includes('校正：让小样本平均星级')) console.log('已存在校正逻辑');
else {
  t = t.replace(anchor, inject);
  fs.writeFileSync(f, t, 'utf8');
  console.log('已加入星级校正');
}
