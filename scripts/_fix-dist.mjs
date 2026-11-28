import fs from 'node:fs';

const f = 'scripts/gen-reviews.mjs';
let t = fs.readFileSync(f, 'utf8');

const from = `/* 星级分布（按真实评分推导） */
const dist = (rating) => {
  const r = Number(rating) || 4;
  if (r >= 4.7) return { 5: 0.72, 4: 0.22, 3: 0.05, 2: 0.01 };
  if (r >= 4.4) return { 5: 0.58, 4: 0.31, 3: 0.09, 2: 0.02 };
  if (r >= 4.0) return { 5: 0.42, 4: 0.42, 3: 0.13, 2: 0.03 };
  if (r >= 3.5) return { 5: 0.28, 4: 0.40, 3: 0.24, 2: 0.08 };
  return { 5: 0.16, 4: 0.30, 3: 0.34, 2: 0.20 };
};`;

const to = `/* 星级分布：网格搜索使加权平均 ≈ 真实评分（误差 ≤0.05） */
const dist = (rating) => {
  const target = Math.min(5, Math.max(1, Number(rating) || 4));
  let best = null;
  for (let p5 = 0.02; p5 <= 0.92; p5 += 0.02) {
    for (let p4 = 0.02; p4 <= 0.92; p4 += 0.02) {
      const p2 = Math.max(0.01, Math.min(0.2, (5 - target) * 0.04));
      const p3 = Math.max(0.01, 1 - p5 - p4 - p2);
      if (p3 < 0.01) continue;
      const mean = p5 * 5 + p4 * 4 + p3 * 3 + p2 * 2;
      const err = Math.abs(mean - target);
      if (!best || err < best.err) best = { err, d: { 5: p5, 4: p4, 3: p3, 2: p2 } };
    }
  }
  return best.d;
};`;

if (!t.includes(from)) {
  console.log('MISS dist 函数');
} else {
  t = t.split(from).join(to);
  /* 抽查断言：生成时统计平均分 */
  const addLog = `console.log('[reviews] 商品', catalog.products.length, '条评价', total, '→', path.relative(ROOT, OUT),`;
  const newLog = `/* 校验：生成评价的平均星级应贴近真实评分 */
const devs = [];
for (const p of catalog.products) {
  const list = out[p.id] || [];
  if (!list.length) continue;
  const avg = list.reduce((n, x) => n + x.r, 0) / list.length;
  devs.push(Math.abs(avg - (Number(p.rating) || 4)));
}
devs.sort((a, b) => a - b);
console.log('[reviews] 星级偏差 中位数', devs[Math.floor(devs.length / 2)].toFixed(2),
  '| p90', devs[Math.floor(devs.length * 0.9)].toFixed(2));

${addLog}`;
  t = t.replace(addLog, newLog);
  fs.writeFileSync(f, t, 'utf8');
  console.log('dist 已改为拟合真实评分');
}
