import fs from 'node:fs';
const f = 'scripts/parse-promo7.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 在构造 p 之前插入原图 + 满赠提取 */
const anchor = `  const p = {
    code: 'BP_' + id,`;
const inject = `  /* 源站原图（最高清 zoom 版）—— 保留原始 URL，不做任何替换 */
  const imageSrc =
    (h.match(new RegExp('"zoom":\\\\{[^}]*"url":"(https://medias\\\\.pns\\\\.hk/publishing/[^"]*' + id + '[^"]*)"')) || [])[1] ||
    (h.match(new RegExp('(https://medias\\\\.pns\\\\.hk/publishing/[^"]*' + id + '[^"]*-prod\\\\.jpg[^"]*)')) || [])[1] ||
    img;

  /* 源站满赠 / 促销文案（原话照搬） */
  let gift = null;
  const tp = h.indexOf('"topPromotion"');
  if (tp > 0) {
    const seg = h.slice(tp, tp + 1200);
    const gDesc = (seg.match(/"description":"([^"]*)"/) || [])[1] || '';
    const gLong = (seg.match(/"longDescription":"([^"]*)"/) || [])[1] || '';
    const gEnd = (seg.match(/"endDate":"([^"]*)"/) || [])[1] || '';
    const gTitle = (seg.match(/"title":"([^"]*)"/) || [])[1] || '';
    if ((gDesc && gDesc !== '.') || gLong) gift = { desc: gDesc, long: gLong, end: gEnd, title: gTitle };
  }

  const p = {
    code: 'BP_' + id,`;

if (!t.includes(anchor)) {
  console.log('MISS 构造锚点');
} else if (t.includes('imageSrc')) {
  console.log('已存在 imageSrc');
} else {
  t = t.replace(anchor, inject);
  /* 输出对象里带上两个字段 */
  t = t.replace(`    image: img.split('?')[0],`, `    image: img.split('?')[0],
    imageSrc,
    gift,`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('parse-promo7：已提取原图 URL 与满赠文案');
}
