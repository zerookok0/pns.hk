import fs from 'node:fs';

/* 1) promo7.json：满赠加门槛/短句，结束日期统一改为 2026-12-30 */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const END = '2026-12-30';
  j.products = (j.products || []).map((p) => {
    if (!p.gift) return p;
    const long = p.gift.long || '';
    const m = long.match(/買滿\s*\$?\s*(\d+)/) || long.match(/满\s*\$?\s*(\d+)/);
    const threshold = m ? Number(m[1]) : 0;
    const short = threshold ? `滿 $${threshold} 送${p.gift.desc || ''}` : p.gift.desc || '';
    return { ...p, gift: { ...p.gift, threshold, short, end: END } };
  });
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  const withGift = j.products.filter((p) => p.gift);
  console.log('满赠商品', withGift.length, '款，结束日期统一', END);
  for (const p of withGift) console.log(' ', p.id, '|', p.gift.short, '| 至', p.gift.end);
}

/* 2) app.js：卡片价格上方加满赠门槛提示 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  const anchor = `    <div class="preview-price">`;
  const tip = `    \${p.gift && (p.gift.short || p.gift.desc) ? \`<div class="preview-gift-tip">🎁 \${p.gift.short || p.gift.desc}</div>\` : ''}
    <div class="preview-price">`;
  if (t.includes(anchor) && !t.includes('preview-gift-tip')) {
    t = t.replace(anchor, tip);
    fs.writeFileSync(f, t, 'utf8');
    console.log('app.js：卡片满赠提示已加');
  } else console.log('app.js 跳过');
}

/* 3) product.js：满赠条用 short + 新截止日 */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `<div class="pns-gift-bar"><span class="tag">滿贈</span><span class="txt">\${PNS.esc(
              p.gift.long || p.gift.desc
            )}</span>`;
  const to = `<div class="pns-gift-bar"><span class="tag">滿贈</span><span class="txt"><b>\${PNS.esc(
              p.gift.short || p.gift.desc
            )}</b>　\${PNS.esc(p.gift.long || '')}</span>`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js：满赠条已更新（短句 + 原话）');
  } else console.log('product.js MISS');
}

/* 4) CSS：卡片满赠提示 */
{
  fs.appendFileSync(
    'site/assets/base.css',
    `

/* 卡片上的满赠门槛提示 */
.pns-card .preview-gift-tip {
  margin: 2px 0 4px;
  font-size: 12px;
  line-height: 1.4;
  color: #d4581a;
  background: #fff6ef;
  border: 1px solid #ffe0cc;
  border-radius: 4px;
  padding: 3px 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pns-gift-bar .txt b { font-weight: 700; color: #b4551a; }
`,
    'utf8'
  );
  console.log('CSS：卡片满赠提示');
}
