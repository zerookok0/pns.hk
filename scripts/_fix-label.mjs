import fs from 'node:fs';

/* app.js：角标文案优先级 —— promoLabel → window.PNS_PROMO_LABEL → '6折' */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = "const out = [p.promo7 ? `<span class=\"pns-badge off\">${p.promoLabel || '7折'}</span>` : '<span class=\"pns-badge off\">優惠</span>'];";
  const to = "const lbl = p.promoLabel || (window.PNS_PROMO_LABEL || '6折');\n    const out = [p.promo7 ? `<span class=\"pns-badge off\">${lbl}</span>` : '<span class=\"pns-badge off\">優惠</span>'];";
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('app.js：角标文案已改为优先级链');
  } else console.log('MISS app.js badge');
}

/* home.js：渲染前把 label 暴露到 window，并用于标题 */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `  PNS.loadJSON('/data/home.json').then((d) => {
    if (d) {`;
  const to = `  PNS.loadJSON('/data/home.json').then((d) => {
    if (d) {
      window.PNS_PROMO_LABEL = d.promo7Label || '6折';`;
  if (t.includes(from) && !t.includes('window.PNS_PROMO_LABEL')) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('home.js：已注入 PNS_PROMO_LABEL');
  } else console.log('home.js 跳过');
}
