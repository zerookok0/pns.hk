import fs from 'node:fs';

/* 1) app.js：加统一的中国式日期格式化 PNS.dateCN(iso) -> 12月30日 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  if (!t.includes('PNS.dateCN')) {
    const anchor = `  PNS.half = (listCents) => Math.round((Number(listCents) || 0) / 2);`;
    const add = `  /* 日期显示：2026-12-30 → 12月30日（也兼容 30.12.2026 / 30/12/2026） */
  PNS.dateCN = (v) => {
    const s = String(v == null ? '' : v).trim();
    let m = s.match(/^(\\d{4})-(\\d{2})-(\\d{2})/);
    if (m) return Number(m[2]) + '月' + Number(m[3]) + '日';
    m = s.match(/^(\\d{2})[./-](\\d{2})[./-](\\d{4})$/);
    if (m) return Number(m[2]) + '月' + Number(m[1]) + '日';
    m = s.match(/^(\\d{1,2})月(\\d{1,2})日?$/);
    if (m) return Number(m[1]) + '月' + Number(m[2]) + '日';
    return s;
  };

  PNS.half = (listCents) => Math.round((Number(listCents) || 0) / 2);`;
    if (t.includes(anchor)) {
      t = t.replace(anchor, add);
      fs.writeFileSync(f, t, 'utf8');
      console.log('app.js：已加 PNS.dateCN');
    } else console.log('MISS app.js 锚点');
  } else console.log('app.js 已有 dateCN');
}

/* 2) app.js 卡片满赠提示：改用 dateCN */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `p.gift.end ? \`　<span class="end">至 \${String(p.gift.end).replace(/^(\\d{4})-(\\d{2})-(\\d{2})\$/, '\$3/\$2/\$1')}</span>\` : ''`;
  const to = `p.gift.end ? \`　<span class="end">至 \${PNS.dateCN(p.gift.end)}</span>\` : ''`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('app.js：卡片提示日期已改中文');
  } else console.log('MISS app.js 卡片提示');
}

/* 3) product.js 满赠条：改用 dateCN */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `<span class="end">至 \${PNS.esc(String(p.gift.end).slice(0, 10))}</span>`;
  const to = `<span class="end">至 \${PNS.esc(PNS.dateCN(p.gift.end))}</span>`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js：满赠条日期已改中文');
  } else console.log('MISS product.js 满赠条');
}

/* 4) home.js 轮播条款条：改用 dateCN */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `'<b>優惠期至 ' + PNS.esc(s.end || '') + '</b>' +`;
  const to = `'<b>優惠期至 ' + PNS.esc(PNS.dateCN(s.end)) + '</b>' +`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('home.js：条款条日期已改中文');
  } else console.log('MISS home.js 条款条');
}

/* 5) gen-catalog：hero 的 end 改成 ISO，便于统一格式化 */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `].map((h) => Object.assign({}, h, { end: '30.12.2026' }));`;
  const to = `].map((h) => Object.assign({}, h, { end: '2026-12-30' }));`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-catalog：hero end 改为 ISO');
  } else console.log('MISS gen-catalog hero end');
}
