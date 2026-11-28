import fs from 'node:fs';

/* 1) layout.js：汉堡改为开/关原站移动菜单（不再跳 /catalog） */
{
  const f = 'site/assets/layout.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `    const burger = q('#pns-burger');
    if (burger) burger.addEventListener('click', (e) => { e.preventDefault(); location.href = '/catalog'; });`;
  const to = `    const burger = q('#pns-burger');
    if (burger) {
      burger.addEventListener('click', (e) => {
        e.preventDefault();
        const open = document.body.classList.toggle('pns-menu-open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    /* 点菜单里的分类后自动收起 */
    document.querySelectorAll('.pns-navigation-bar-container a').forEach((a) =>
      a.addEventListener('click', () => document.body.classList.remove('pns-menu-open'))
    );`;
  if (!t.includes(from)) console.log('MISS burger binding');
  else {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('汉堡改为抽屉开关');
  }
}

/* 2) CSS：手机端导航变全屏菜单 */
{
  const css = `

/* 手机端：汉堡打开原站导航（全屏列表） */
@media (max-width: 1023px) {
  .pns-src-shell .navigation { display: none !important; }
  body.pns-menu-open .pns-src-shell .navigation {
    display: block !important;
    position: fixed;
    left: 0; right: 0; top: 0; bottom: 0;
    z-index: 900;
    background: #fff;
    overflow-y: auto;
    padding: 18px 16px 60px;
    box-shadow: 0 0 0 100vmax rgba(0, 0, 0, 0.35);
  }
  body.pns-menu-open .pns-src-shell .navigation::before {
    content: '貨品分類'; display: block; font-size: 16px; font-weight: 700;
    color: var(--pns-ink); padding: 6px 4px 14px; border-bottom: 1px solid var(--pns-line); margin-bottom: 8px;
  }
  body.pns-menu-open .pns-navigation-bar-container { display: block !important; height: auto !important; }
  body.pns-menu-open .pns-navigation-bar-container a {
    display: flex !important; align-items: center; min-height: 46px; padding: 0 6px;
    font-size: 15px; border-bottom: 1px solid #f0f1f2;
  }
  body.pns-menu-open .pns-navigation-bar-container img { width: 22px !important; height: 22px !important; }
}
`;
  fs.appendFileSync('site/assets/base.css', css, 'utf8');
  console.log('追加移动菜单 CSS');
}

/* 3) mobile-check：抽屉断言改为 body.pns-menu-open */
{
  const f = 'scripts/mobile-check.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `    const drawer = await b.eval(\`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      document.getElementById('pns-burger').click();
      await new Promise(r=>setTimeout(r,260));
      const d = document.getElementById('pns-drawer');
      return { on: d.classList.contains('on'), w: Math.round(d.getBoundingClientRect().width) };\`);
    ok(drawer.on && drawer.w > 100, '抽屉菜单可打开', \`w=\${drawer.w}px\`);`;
  const to = `    const drawer = await b.eval(\`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      const btn = document.getElementById('pns-burger');
      if (!btn) return { on: false, w: 0, why: 'no-burger' };
      btn.click();
      await new Promise(r=>setTimeout(r,300));
      const open = document.body.classList.contains('pns-menu-open');
      const menu = document.querySelector('.pns-src-shell .navigation');
      const w = menu ? Math.round(menu.getBoundingClientRect().width) : 0;
      document.body.classList.remove('pns-menu-open');
      return { on: open, w };\`);
    ok(drawer.on && drawer.w > 100, '汉堡可打开分类菜单', \`w=\${drawer.w}px\`);`;
  if (!t.includes(from)) console.log('MISS drawer 断言');
  else {
    t = t.split(from).join(to);
    t = t.split(`      const m = document.getElementById('pns-drawer-mask');
      if (m) m.click();
      await new Promise(r=>setTimeout(r,220));
      return 1;`).join(`      document.body.classList.remove('pns-menu-open');
      await new Promise(r=>setTimeout(r,200));
      return 1;`);
    fs.writeFileSync(f, t, 'utf8');
    console.log('mobile-check 抽屉断言已更新');
  }
}
