import fs from 'node:fs';

/* layout.js：注入轻量手机头部（桌面端隐藏），原站壳只在桌面显示 */
{
  const f = 'site/assets/layout.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `    if (shell) {
      host.innerHTML = shell;
      bindSrcHeader(cats, active, user, cartCount);
      PNS.syncCartBadge();
      return;
    }`;
  const to = `    if (shell) {
      const menu = cats
        .map(
          (c) =>
            '<a href="/c/' + c.code + '"><span>' + PNS.esc(c.name) + '</span><em>' + (c.siteCount || '') + '</em></a>'
        )
        .join('');
      host.innerHTML =
        shell +
        \`
<div class="pns-mobile-header">
  <button id="pns-mburger" aria-label="選單">☰</button>
  <a class="pns-mlogo" href="/"><img src="/assets/src/logo-pns-desktop.png" alt="PARKnSHOP 百佳"></a>
  <a class="pns-muser" href="\${user ? '/account' : '/login'}" aria-label="會員">👤</a>
  <a class="pns-mcart" href="/cart" aria-label="購物車">🛒<b data-pns-cart-count>\${cartCount}</b></a>
</div>
<div class="pns-msearch">
  <input id="pns-ms-input" type="search" placeholder="搜尋貨品、品牌，例如：維他奶、雞蛋" aria-label="搜尋貨品">
  <button id="pns-ms-btn" aria-label="搜尋">搜尋</button>
</div>
<div class="pns-mmenu" id="pns-mmenu">
  <div class="pns-mmenu-head">貨品分類<button id="pns-mmenu-close" aria-label="關閉">✕</button></div>
  \${menu}
  <a href="/promotions">精選優惠</a>
  <a href="/stores">門市一覽</a>
</div>\`;
      bindSrcHeader(cats, active, user, cartCount);
      bindMobileHeader();
      PNS.syncCartBadge();
      return;
    }`;
  if (!t.includes(from)) console.log('MISS shell 注入块');
  else {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('已注入手机头部');
  }

  /* 绑定手机头部交互 */
  const anchor = `  /* ---------------- 交互绑定 ---------------- */`;
  const add = `  /* ---------------- 手机头部交互 ---------------- */
  function bindMobileHeader() {
    const input = document.getElementById('pns-ms-input');
    const go = () => {
      const v = (input && input.value || '').trim();
      location.href = '/search' + (v ? '?q=' + encodeURIComponent(v) : '');
    };
    if (input)
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          go();
        }
      });
    const btn = document.getElementById('pns-ms-btn');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); go(); });

    const menu = document.getElementById('pns-mmenu');
    const open = () => menu && menu.classList.add('on');
    const close = () => menu && menu.classList.remove('on');
    const burger = document.getElementById('pns-mburger');
    if (burger) burger.addEventListener('click', (e) => { e.preventDefault(); open(); });
    const closeBtn = document.getElementById('pns-mmenu-close');
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (menu) menu.addEventListener('click', (e) => { if (e.target === menu) close(); });
  }

  /* ---------------- 交互绑定 ---------------- */`;
  if (!t.includes('function bindMobileHeader')) {
    t = t.replace(anchor, add);
    fs.writeFileSync(f, t, 'utf8');
    console.log('已绑定手机头部交互');
  }
}

/* CSS */
{
  const css = `

/* ---------------- 手机头部（≤767 用轻量版，原站壳只在桌面） ---------------- */
.pns-mobile-header, .pns-msearch, .pns-mmenu { display: none; }

@media (max-width: 767px) {
  .pns-src-shell { display: none !important; }

  .pns-mobile-header {
    display: flex; align-items: center; gap: 10px;
    background: #292d84; color: #fff; padding: 8px 12px;
  }
  .pns-mobile-header #pns-mburger {
    width: 40px; height: 40px; border: 0; border-radius: 6px; background: rgba(255,255,255,.12);
    color: #fff; font-size: 18px; line-height: 1;
  }
  .pns-mlogo { margin-right: auto; }
  .pns-mlogo img { height: 30px; width: auto; display: block; }
  .pns-muser, .pns-mcart {
    position: relative; width: 40px; height: 40px; display: inline-flex;
    align-items: center; justify-content: center; font-size: 19px; color: #fff;
  }
  .pns-mcart b {
    position: absolute; top: 2px; right: 0; min-width: 17px; height: 17px; padding: 0 4px;
    border-radius: 999px; background: var(--pns-red); color: #fff; font-size: 11px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
  }

  .pns-msearch { display: flex; gap: 8px; background: #292d84; padding: 2px 12px 12px; }
  .pns-msearch input {
    flex: 1 1 auto; height: 42px; border: 0; border-radius: 21px; padding: 0 16px;
    font-size: 14px; background: #fff; color: var(--pns-ink);
  }
  .pns-msearch button {
    flex: 0 0 auto; height: 42px; padding: 0 18px; border: 0; border-radius: 21px;
    background: var(--pns-blue-d); color: #fff; font-size: 14px; font-weight: 700;
  }

  .pns-mmenu {
    display: none; position: fixed; inset: 0; z-index: 950; background: #fff; overflow-y: auto;
    padding: 0 0 60px;
  }
  .pns-mmenu.on { display: block; }
  .pns-mmenu-head {
    position: sticky; top: 0; background: #292d84; color: #fff; font-size: 16px; font-weight: 700;
    padding: 14px 16px; display: flex; align-items: center; justify-content: space-between;
  }
  .pns-mmenu-head button { background: transparent; border: 0; color: #fff; font-size: 18px; }
  .pns-mmenu a {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 16px; min-height: 48px; font-size: 15px; color: var(--pns-ink);
    border-bottom: 1px solid #f0f1f2;
  }
  .pns-mmenu a em { font-style: normal; font-size: 12px; color: var(--pns-muted); }
}
`;
  fs.appendFileSync('site/assets/base.css', css, 'utf8');
  console.log('追加手机头部 CSS');
}
