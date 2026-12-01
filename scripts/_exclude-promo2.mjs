import fs from 'node:fs';

/* 1) promo7.json：显式排除列表（可随时加回） */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.excluded = ['154127', '381651'];
  j.excludeReason = '这两款在源站商品图上带有活动日期（满赠档期），统一不参与首页引流推广';
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('promo7.json 已设置排除：', j.excluded.join(', '));
}

/* 2) gen-catalog：构建 promo7 时跳过排除项 */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `  const __rate = Number(raw.rate) || 0.7;`;
  const to = `  const __excluded = new Set((raw.excluded || []).map(String));
  if (__excluded.size) console.log('[gen] 引流排除', __excluded.size, '款：', [...__excluded].join(', '));
  const __rate = Number(raw.rate) || 0.7;`;
  if (t.includes(from) && !t.includes('__excluded')) {
    t = t.replace(from, to);
    console.log('gen-catalog：已加排除逻辑（声明）');
  } else console.log('gen-catalog 声明已存在');

  /* 在循环里跳过 */
  const loopFrom = `  for (const it of raw.products || []) {
    const listCents = Math.round((Number(it.listReal) || 0) * 100);`;
  const loopTo = `  for (const it of raw.products || []) {
    if (__excluded.has(String(it.id))) continue;
    const listCents = Math.round((Number(it.listReal) || 0) * 100);`;
  if (t.includes(loopFrom) && !t.includes('__excluded.has')) {
    t = t.replace(loopFrom, loopTo);
    console.log('gen-catalog：循环内已跳过排除项');
  } else console.log('gen-catalog 循环跳过已存在或未命中');

  fs.writeFileSync(f, t, 'utf8');
}
