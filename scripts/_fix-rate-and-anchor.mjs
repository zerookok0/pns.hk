import fs from 'node:fs';

/* 1) parse-promo7：保留已有 rate/label，避免被覆盖回默认 */
{
  const f = 'scripts/parse-promo7.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), count: products.length, products }, null, 1));`;
  const to = `let keepRate = 0.7;
let keepLabel = '7折';
try {
  const prev = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  if (prev && prev.rate) keepRate = Number(prev.rate);
  if (prev && prev.label) keepLabel = String(prev.label);
} catch (e) {}
fs.writeFileSync(
  OUT,
  JSON.stringify({ generatedAt: new Date().toISOString(), rate: keepRate, label: keepLabel, count: products.length, products }, null, 1)
);`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('parse-promo7：保留 rate/label');
  } else console.log('MISS write');
}

/* 2) 立即把当前 promo7.json 的 rate 校正为 0.6 */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.rate = 0.6;
  j.label = '6折';
  j.products = j.products.map((p) => ({ ...p, rate: 0.6, label: '6折' }));
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('promo7.json：rate 校正回 0.6');
}

/* 3) 找 product.js 的动作区锚点 */
{
  const t = fs.readFileSync('site/assets/product.js', 'utf8');
  const cands = ['pns-pdp-actions', 'pns-pdp-buy', 'pns-qty', 'pns-add'];
  for (const c of cands) console.log('  锚点候选', c, t.split(c).length - 1);
  const i = t.indexOf('pns-qty');
  if (i > 0) console.log(t.slice(Math.max(0, i - 300), i + 200));
}
