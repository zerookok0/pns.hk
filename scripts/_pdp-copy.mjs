import fs from 'node:fs';
const p = 'site/assets/product.js';
let t = fs.readFileSync(p, 'utf8');
const rep = [
  // 价格行：不再显示 5 折/划线价（售价=原价时）
  [
    '<span class="was">${PNS.money(p.list)}</span>',
    '${Number(p.list) > Number(p.price) ? `<span class="was">${PNS.money(p.list)}</span>` : \'\'}',
  ],
  [
    '<span class="save">慳 ${PNS.money(p.list - p.price)}（5 折）</span>',
    '${Number(p.list) > Number(p.price) ? `<span class="save">慳 ${PNS.money(p.list - p.price)}</span>` : \'\'}',
  ],
  // 免运 tag → 当日达
  [
    '<span>${PNS.layout.icon(\'truck\')}買滿 HK$399 免運費</span>',
    '<span>${PNS.layout.icon(\'clock\')}當日達 · 落單即送</span>',
  ],
  // 详情列表
  [
    '<li>全站 5 折：原價 ${PNS.money(p.list)}，現售 ${PNS.money(p.price)}</li>',
    '<li>售價 ${PNS.money(p.price)}（與原站同價）</li>',
  ],
  [
    '<li>買滿 HK$399 免運費；未滿加 HK$40 送貨費</li>',
    '<li>當日達：下午 4 點前落單，即日送到（全單免運費）</li>',
  ],
  // 规格里的原价行
  [
    '<div><dt>原價</dt><dd>${PNS.money(p.list)}</dd></div>',
    '${Number(p.list) > Number(p.price) ? `<div><dt>原價</dt><dd>${PNS.money(p.list)}</dd></div>` : \'\'}',
  ],
  // 贴底购买条
  ['<div class="was">${PNS.money(p.list)}</div>', ''],
];
for (const [a, b] of rep) {
  if (!t.includes(a)) {
    console.log('MISS:', a.slice(0, 60));
    continue;
  }
  t = t.split(a).join(b);
}
fs.writeFileSync(p, t, 'utf8');
console.log('product.js 更新完成');
