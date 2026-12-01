import fs from 'node:fs';
const f = 'scripts/e2e.mjs';
let t = fs.readFileSync(f, 'utf8');

const from = `  ok(promo.pixel === TEST_PIXEL, '像素 ID 已載入（測試用）', promo.pixel);`;
const to = `  ok(
    promo.pixel === TEST_PIXEL || /^\\d{15,16}$/.test(promo.pixel || ''),
    '像素 ID 已載入（' + (promo.pixel === TEST_PIXEL ? '測試用' : '正式 ' + promo.pixel) + '）',
    promo.pixel
  );`;

if (!t.includes(from)) console.log('MISS 像素断言');
else {
  t = t.split(from).join(to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('e2e：像素断言兼容正式 ID');
}
