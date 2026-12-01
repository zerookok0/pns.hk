import fs from 'node:fs';

const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 1) 在 real 分支产物之后，并入 7 折引流商品 */
const anchor = `if (!USE_REAL) {`;
const inject = `/* ---- 首页 7 折引流商品（指定 8 款，独立于常规目录） ---- */
const PROMO7_FILE = path.join(ROOT, 'data', 'promo7.json');
let promo7 = null;
if (fs.existsSync(PROMO7_FILE)) {
  const raw = JSON.parse(fs.readFileSync(PROMO7_FILE, 'utf8'));
  const seen = new Set(products.map((p) => String(p.id)));
  promo7 = [];
  for (const it of raw.products || []) {
    const listCents = Math.round((Number(it.listReal) || 0) * 100);
    if (!listCents) continue;
    const promoPrice = Math.round(listCents * 0.7); // 7 折
    const l2 = L2BYCODE.get(it.cat) || L2[0];
    const l1 = L1BYCODE.get(l2.l1) || L1[0];
    const rec = {
      id: String(it.id),
      sku: 'PNS-' + l2.code + '-' + it.id,
      name: it.name,
      brand: it.brand || l2.name,
      size: it.size || '',
      variant: '',
      cat: l2.code,
      catName: l2.name,
      l1: l1.code,
      l1Name: l1.name,
      list: listCents,
      price: promoPrice,
      listText: money(listCents),
      priceText: money(promoPrice),
      rating: Number(it.rating) || 4.5,
      reviews: Number(it.reviews) || 0,
      stock: Number(it.stock) || 60,
      badges: ['hot'],
      promo: { total: 200, left: 60 },
      desc: descOf(it.name),
      image: '/img/' + it.id + '.jpg',
      query: it.name,
      hot: true,
      isNew: false,
      sold: Number(it.sold) || 0,
      origin: '',
      srcCode: it.code,
      promo7: true,
    };
    if (!seen.has(rec.id)) {
      products.push(rec);
      seen.add(rec.id);
    } else {
      const idx2 = products.findIndex((x) => String(x.id) === rec.id);
      if (idx2 >= 0) products[idx2] = Object.assign({}, products[idx2], { price: promoPrice, priceText: money(promoPrice), promo7: true });
    }
    promo7.push({
      id: rec.id,
      name: rec.name,
      brand: rec.brand,
      size: rec.size,
      image: rec.image,
      price: rec.price,
      list: rec.list,
      priceText: rec.priceText,
      listText: rec.listText,
      href: '/product?id=' + rec.id,
    });
  }
  console.log('[gen] 7 折引流商品', promo7.length, '款');
}

if (!USE_REAL) {`;

if (!t.includes(anchor)) {
  console.log('MISS anchor');
} else if (t.includes('7 折引流商品')) {
  console.log('已存在 promo7 逻辑');
} else {
  t = t.replace(anchor, inject);

  /* 2) home.json 带上 promo7 */
  t = t.replace(`const home = {\n  hero,\n  tiles,`, `const home = {\n  hero,\n  tiles,\n  promo7: promo7 || [],`);

  fs.writeFileSync(f, t, 'utf8');
  console.log('gen-catalog 已接入 promo7 与首页数据');
}
