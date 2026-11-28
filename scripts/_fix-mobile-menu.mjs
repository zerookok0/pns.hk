import fs from 'node:fs';
const f = 'scripts/mobile-check.mjs';
let t = fs.readFileSync(f, 'utf8');

const from = `    const drawer = await b.eval(\`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      const btn = document.getElementById('pns-burger');
      if (!btn) return { on: false, w: 0, why: 'no-burger' };
      btn.click();
      await new Promise(r=>setTimeout(r,300));
      const open = document.body.classList.contains('pns-menu-open');
      const menu = document.querySelector('.pns-src-shell .navigation');
      const w = menu ? Math.round(menu.getBoundingClientRect().width) : 0;
      document.body.classList.remove('pns-menu-open');
      return { on: open, w };\`);`;

const to = `    const drawer = await b.eval(\`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      const btn = document.getElementById('pns-mburger') || document.getElementById('pns-burger');
      if (!btn) return { on: false, w: 0, why: 'no-burger' };
      btn.click();
      await new Promise(r=>setTimeout(r,300));
      const menu = document.getElementById('pns-mmenu') || document.querySelector('.pns-src-shell .navigation');
      const open = menu ? (menu.classList.contains('on') || document.body.classList.contains('pns-menu-open')) : false;
      const w = menu ? Math.round(menu.getBoundingClientRect().width) : 0;
      const closeBtn = document.getElementById('pns-mmenu-close');
      if (closeBtn) closeBtn.click();
      document.body.classList.remove('pns-menu-open');
      return { on: open, w };\`);`;

if (!t.includes(from)) console.log('MISS drawer 断言（新版）');
else {
  t = t.split(from).join(to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('mobile-check 抽屉断言改为手机菜单');
}
