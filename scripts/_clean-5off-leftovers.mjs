import fs from 'node:fs';

const jobs = [
  ['site/assets/product.js', [
    ['document.title = `${p.name}｜PNS 網購 5 折`;', 'document.title = `${p.name}｜PNS 網購`;'],
  ]],
  ['site/assets/pixel.js', [
    ["ctx.fillText('PNS HK 5折 超市', 3, 3);", "ctx.fillText('PNS HK 網購', 3, 3);"],
  ]],
  ['site/assets/promotions.js', [
    ['限時搶購 · 全站一律 5 折', '限時優惠 · 每日更新'],
    ['全站一律 5 折', '每日更新優惠'],
  ]],
  ['site/assets/config.js', [
    ['/* ---- 进站弹窗（不再提 5 折/半价） ---- */', '/* ---- 进站弹窗 ---- */'],
  ]],
];

for (const [f, reps] of jobs) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  for (const [a, b] of reps) if (t.includes(a)) t = t.split(a).join(b);
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8');
    console.log('已清理', f);
  } else {
    console.log('无变化', f);
  }
}
