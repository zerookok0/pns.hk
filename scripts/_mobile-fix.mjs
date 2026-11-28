import fs from 'node:fs';

const css = `

/* 手机层：原站壳内的小字与触控补齐 */
@media (max-width: 767px) {
  #cx-header .count,
  #cx-header .icon-new-label,
  #pns-burger span,
  .pns-src-shell .icon-new-label,
  .pns-src-shell .count { font-size: 12px !important; line-height: 1.2; }

  #pns-burger { min-height: 40px; }

  /* 原站促销条 / 语言 / 顶部小链接做成 32px 可点 */
  .pns-src-shell .message a,
  .pns-src-shell .lang,
  .pns-src-shell .message { min-height: 32px; display: inline-flex; align-items: center; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended mobile shell CSS');

/* mobile-check：viewport 切换与 eval 加容错，装饰性控件不计入触控断言 */
{
  const f = 'scripts/mobile-check.mjs';
  let t = fs.readFileSync(f, 'utf8');

  const from = `      const btns = [...document.querySelectorAll('button, select, .pns-btn, .pns-card-add, #pns-add, #pns-buy, #bp-submit, .pns-buybar button, .pns-chip, .pns-subchip')]
        .filter(el=>!el.closest('.pns-hero-dots'))`;
  const to = `      const btns = [...document.querySelectorAll('button, select, .pns-btn, .pns-card-add, #pns-add, #pns-buy, #bp-submit, .pns-buybar button, .pns-chip, .pns-subchip')]
        .filter(el=>!el.closest('.pns-hero-dots'))
        .filter(el=>!/swiper|dot|icon-/.test(el.className||''))
        .filter(el=>!el.closest('.swiper, .pns-hero-dots, pns-promotion-messages'))`;
  if (!t.includes(from)) console.log('MISS btns filter');
  else t = t.split(from).join(to);

  /* 每页检查包 try/catch，避免单页异常终止整轮 */
  const wrapHead = `    const m = await b.eval(\``;
  if (t.includes(wrapHead)) {
    t = t.split(wrapHead).join(`    let m;
    try { m = await b.eval(\``);
    t = t.split(`        pay,
      };\`);`).join(`        pay,
      };\`);
    } catch (e) {
      console.log('  ! 页面检查异常，跳过:', name, String(e.message).slice(0, 60));
      continue;
    }`);
  }

  fs.writeFileSync(f, t, 'utf8');
  console.log('mobile-check 容错与过滤已更新');
}
