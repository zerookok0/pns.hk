import fs from 'node:fs';

/* 1) home.js：渲染前从 promo7.json 合并原始图片与满赠文案 */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `  PNS.loadJSON('/data/home.json').then((d) => {
    if (d) {
      window.PNS_PROMO_LABEL = d.promo7Label || '6折';`;
  const to = `  Promise.all([PNS.loadJSON('/data/home.json'), PNS.loadJSON('/data/promo7.json')]).then(([d, src]) => {
    if (d) {
      window.PNS_PROMO_LABEL = d.promo7Label || '6折';
      /* 引流商品：以 data/promo7.json 为准，补上源站原图 URL 与满赠文案 */
      const byId = new Map(((src && src.products) || []).map((x) => [String(x.id), x]));
      d.promo7 = (d.promo7 || []).map((p) => {
        const s = byId.get(String(p.id)) || {};
        return Object.assign({}, p, {
          imageSrc: s.imageSrc || p.imageSrc || '',
          gift: s.gift || p.gift || null,
        });
      });`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('home.js：合并 promo7.json（原图 + 满赠）');
  } else console.log('MISS home.js 载入点');
}

/* 2) product.js：详情页同样合并（PDP 数据来自 cat json，不含 gift/imageSrc） */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');
  const anchor = `    const list = (await PNS.loadJSON(\`/data/cat/\${cat}.json\`)) || [];`;
  if (t.includes(anchor) && !t.includes('promo7.json')) {
    t = t.replace(
      anchor,
      `    const list = (await PNS.loadJSON(\`/data/cat/\${cat}.json\`)) || [];
    /* 引流商品：补源站原图与满赠文案 */
    try {
      const src = await PNS.loadJSON('/data/promo7.json');
      const hit = src && src.products ? src.products.find((x) => String(x.id) === String(id)) : null;
      if (hit) {
        const it = list.find((x) => String(x.id) === String(id));
        if (it) {
          it.imageSrc = hit.imageSrc || '';
          it.gift = hit.gift || null;
        }
      }
    } catch (e) {}`
    );
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js：详情页合并满赠与原图');
  } else console.log('product.js 跳过');
}
