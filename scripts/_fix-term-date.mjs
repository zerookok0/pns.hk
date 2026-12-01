import fs from 'node:fs';

const END_TEXT = '30/12/2026';

/* 1) 卡片满赠提示带上截止日 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `\${p.gift && (p.gift.short || p.gift.desc) ? \`<div class="preview-gift-tip">🎁 \${p.gift.short || p.gift.desc}</div>\` : ''}`;
  const to = `\${
      p.gift && (p.gift.short || p.gift.desc)
        ? \`<div class="preview-gift-tip">🎁 \${p.gift.short || p.gift.desc}\${
            p.gift.end ? \`　<span class="end">至 \${String(p.gift.end).replace(/^(\\d{4})-(\\d{2})-(\\d{2})\$/, '\$3/\$2/\$1')}</span>\` : ''
          }</div>\`
        : ''
    }`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('卡片满赠提示：已加截止日');
  } else console.log('MISS 卡片提示');
}

/* 2) 首页 hero 下方加活动条款条（HTML，日期可控） */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  const anchor = `<div class="pns-services">`;
  const bar = `<div class="pns-promo-terms">
  優惠期至 <b>${END_TEXT}</b>　數量有限，售／送完即止。贈品以訂單摘要為準；贈品及換購品除外，只限同價同系列。
  請加 2 件入購物車以享買 1 送 1 優惠，優惠以貨品單件價格計算。受條款及細則約束。
</div>

<div class="pns-services">`;
  if (t.includes(anchor) && !t.includes('pns-promo-terms')) {
    t = t.replace(anchor, bar);
    fs.writeFileSync(f, t, 'utf8');
    console.log('首页：已加活动条款条');
  } else console.log('home.js 跳过');
}

/* 3) CSS */
{
  fs.appendFileSync(
    'site/assets/base.css',
    `

/* 首页活动条款条（日期可控，不依赖图片内文字） */
.pns-promo-terms {
  margin: 12px 0 4px;
  padding: 10px 14px;
  border-radius: 6px;
  background: #eef4ff;
  border: 1px solid #cfe0ff;
  color: #2f4a8a;
  font-size: 12.5px;
  line-height: 1.65;
}
.pns-promo-terms b { color: #d81f00; font-weight: 700; }
.preview-gift-tip .end { color: #b06a3a; font-weight: 600; }
@media (max-width: 767px) {
  .pns-promo-terms { font-size: 12px; padding: 8px 10px; }
}
`,
    'utf8'
  );
  console.log('CSS：活动条款条');
}
