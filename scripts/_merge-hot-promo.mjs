import fs from 'node:fs';

/* ---------- 1) gen-catalog：并入热销榜商品到引流专区 ---------- */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');

  const anchor = `if (!USE_REAL) {`;
  const block = `/* ---- 引流专区追加：热销榜商品（评价 / 销量 / 图片 全部用源站数据） ---- */
const HOT_PROMO_FILE = path.join(ROOT, 'data', 'promo-hot.json');
const REAL_IMAGES = (() => {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'real-products.json'), 'utf8'));
    const m = new Map();
    for (const p of r.products || []) if (p.image) m.set(String(p.id), p.image);
    return m;
  } catch (e) {
    return new Map();
  }
})();

let hotAdded = 0;
if (promo7 && fs.existsSync(HOT_PROMO_FILE)) {
  const hp = JSON.parse(fs.readFileSync(HOT_PROMO_FILE, 'utf8'));
  const rate = Number(hp.rate) || promoRate || 0.6;
  const label = hp.label || promoLabel || '6折';
  const inPromo = new Set(promo7.map((p) => String(p.id)));
  for (const id of hp.ids || []) {
    const sid = String(id);
    if (inPromo.has(sid)) continue;
    const p = products.find((x) => String(x.id) === sid);
    if (!p || !p.list) continue;
    p.promo7 = true;
    p.promoRate = rate;
    p.promoLabel = label;
    p.price = Math.round(p.list * rate);
    p.priceText = money(p.price);
    p.imageSrc = p.imageSrc || REAL_IMAGES.get(sid) || '';
    p.badges = ['hot'];
    p.promo = p.promo || { total: 300, left: 120 };
    p.gift = null;
    promo7.push(p);
    inPromo.add(sid);
    hotAdded++;
  }
  console.log('[gen] 热销榜并入引流专区', hotAdded, '款（共', promo7.length, '款 · ' + label + '）');
}

if (!USE_REAL) {`;

  if (t.includes(anchor) && !t.includes('HOT_PROMO_FILE')) {
    t = t.replace(anchor, block);
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-catalog：已加入热销榜并入逻辑');
  } else {
    console.log('gen-catalog 跳过（已存在或锚点缺失）');
  }
}

/* ---------- 2) app.js：引流卡片显示真实销量 ---------- */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');

  if (!t.includes('PNS.soldText')) {
    const a2 = `  PNS.half = (listCents) => Math.round((Number(listCents) || 0) / 2);`;
    const add2 = `  /* 销量显示：按源站口径缩写 260K / 1.3M */
  PNS.soldText = (n) => {
    const v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\\.0$/, '') + 'M';
    if (v >= 1000) return Math.round(v / 1000) + 'K';
    return String(v);
  };

  PNS.half = (listCents) => Math.round((Number(listCents) || 0) / 2);`;
    if (t.includes(a2)) {
      t = t.replace(a2, add2);
      console.log('app.js：已加 PNS.soldText');
    }
  }

  const fromSold = `    <div class="preview-price">`;
  const toSold = `    \${
      p.promo7
        ? \`<div class="preview-social">\${p.sold ? '已售 ' + PNS.soldText(p.sold) : ''}\${
            p.sold && p.reviews ? ' · ' : ''
          }\${p.reviews ? '★' + Number(p.rating).toFixed(1) + '（' + p.reviews + ' 評價）' : ''}</div>\`
        : ''
    }
    <div class="preview-price">`;
  if (t.includes(fromSold) && !t.includes('preview-social')) {
    t = t.replace(fromSold, toSold);
    console.log('app.js：引流卡已加销量/评价行');
  } else {
    console.log('app.js 销量行跳过');
  }

  fs.writeFileSync(f, t, 'utf8');
}

/* ---------- 3) CSS ---------- */
{
  fs.appendFileSync(
    'site/assets/base.css',
    `

/* 引流卡上的真实销量 / 评价（源站数据同步） */
.pns-card .preview-social {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: #7a7a7a;
}
.pns-promo7 .pns-card .preview-social { color: #b4551a; }
`,
    'utf8'
  );
  console.log('CSS：销量/评价行样式');
}
