import fs from 'node:fs';

/* 1) gen-catalog：rec 带上原图与满赠 */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  if (!t.includes('imageSrc: it.imageSrc')) {
    t = t.replace(
      `      image: '/img/' + it.id + '.jpg',`,
      `      image: '/img/' + it.id + '.jpg',
      imageSrc: it.imageSrc || '',
      gift: it.gift || null,`
    );
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-catalog：rec 带 imageSrc / gift');
  } else console.log('gen-catalog 已有字段');
}

/* 2) app.js：卡片用源站原图（失败回退本地），并显示「滿贈」角标 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');

  const fromImg = `    <img src="\${p.image}" alt="\${esc(p.name)}" loading="lazy" width="300" height="300">`;
  const toImg = `    <img src="\${p.imageSrc || p.image}" alt="\${esc(p.name)}" loading="lazy" width="300" height="300"
         onerror="this.onerror=null;this.src='\${p.image}'">`;
  if (t.includes(fromImg)) {
    t = t.split(fromImg).join(toImg);
    console.log('app.js：卡片改用源站原图 + 回退');
  } else console.log('MISS 卡片 img');

  const fromBadge = `    if (p.badges && p.badges.includes('low')) out.push('<span class="pns-badge low">低庫存</span>');`;
  const toBadge = `    if (p.badges && p.badges.includes('low')) out.push('<span class="pns-badge low">低庫存</span>');
    if (p.gift) out.push('<span class="pns-badge gift">滿贈</span>');`;
  if (t.includes(fromBadge) && !t.includes('pns-badge gift')) {
    t = t.split(fromBadge).join(toBadge);
    console.log('app.js：加「滿贈」角标');
  }
  fs.writeFileSync(f, t, 'utf8');
}

/* 3) product.js：详情页满赠条（源站原话） */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');
  const anchor = `    <div class="pns-pdp-actions">`;
  const bar = `    \${p.gift ? \`<div class="pns-gift-bar"><span class="tag">滿贈</span><span class="txt">\${PNS.esc(p.gift.long || p.gift.desc)}</span>\${p.gift.end ? \`<span class="end">至 \${PNS.esc(String(p.gift.end).slice(0, 10))}</span>\` : ''}</div>\` : ''}
    <div class="pns-pdp-actions">`;
  if (t.includes(anchor) && !t.includes('pns-gift-bar')) {
    t = t.replace(anchor, bar);
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js：详情页满赠条');
  } else console.log('product.js 跳过（已存在或无锚点）');
}

/* 4) CSS：满赠角标与满赠条 */
{
  fs.appendFileSync(
    'site/assets/base.css',
    `

/* 满赠角标与详情页满赠条（文案照搬源站） */
.pns-badge.gift { background: #fff1e6; color: #d4581a; border: 1px solid #ffd0b0; }
.pns-gift-bar {
  display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap;
  margin: 10px 0 4px; padding: 10px 12px;
  background: #fff8f2; border: 1px solid #ffd9c2; border-radius: 6px;
  font-size: 13px; line-height: 1.55; color: #8a4416;
}
.pns-gift-bar .tag {
  flex: 0 0 auto; padding: 1px 7px; border-radius: 3px;
  background: #f58626; color: #fff; font-size: 12px; font-weight: 700;
}
.pns-gift-bar .txt { flex: 1 1 240px; }
.pns-gift-bar .end { flex: 0 0 auto; color: #b06a3a; font-size: 12px; }
`,
    'utf8'
  );
  console.log('CSS：满赠样式');
}
