/* =============================================================================
 * 版式与全站组件：顶栏 / 分类条 / 抽屉 / 搜索建议 / 送货地址 / 进站弹窗 / 页脚
 * -----------------------------------------------------------------------------
 * 页面只需：
 *   <div id="pns-header"></div> ... <div id="pns-footer"></div>
 *   <script defer src="/assets/layout.js"></script>
 * ========================================================================== */
(function () {
  const PNS = (window.PNS = window.PNS || {});
  const CFG = window.PNS_CONFIG || {};
  const L = (PNS.layout = {});

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2"/></svg>',
    user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-4 4-6 7.5-6s6.1 2 7.5 6"/></svg>',
    cart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 4h2.4l2.2 11.2A2 2 0 0 0 9.6 17h8.6a2 2 0 0 0 2-1.6L21.6 8H6.2"/><circle cx="10" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>',
    pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
    menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    truck: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6h11v11H2zM13 10h4l3 3v4h-7"/><circle cx="6" cy="18.5" r="1.6"/><circle cx="17" cy="18.5" r="1.6"/></svg>',
    clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.4l3.4 2"/></svg>',
    store: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9.5L5 4h14l2 5.5M4.5 9.5h15V20h-15z"/><path d="M9.5 20v-5h5v5"/></svg>',
    shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2.5l7.5 3v6c0 5-3.2 8.6-7.5 10-4.3-1.4-7.5-5-7.5-10v-6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/></svg>',
    tag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12.5L12.5 20 3 10.5V3h7.5z"/><circle cx="7" cy="7" r="1.4"/></svg>',
    plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M12 5v14M5 12h14"/></svg>',
    chevron: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M9 5l7 7-7 7"/></svg>',
  };
  L.icon = (k) => ICONS[k] || '';

  /* ---------------- 类目缓存 ---------------- */
  let CATS = null;
  L.cats = async () => {
    if (CATS) return CATS;
    CATS = (await PNS.loadJSON('/data/categories.json')) || [];
    return CATS;
  };

  /* ---------------- 登录态 ---------------- */
  L.user = null;
  L.me = async () => {
    try {
      const res = await fetch('/api/customer/me', { credentials: 'same-origin' });
      const j = await res.json();
      L.user = j && j.user ? j.user : null;
    } catch (e) {
      L.user = null;
    }
    return L.user;
  };

  /* ---------------- 头 / 尾 ---------------- */
  const navItems = (cats, active) => {
    // 原站口径：一级 5 个，悬停展开二级（共 44 个，我们站内有货的 30 个）
    const item = (c) => {
      const subs = c.subs || [];
      const mega = subs.length
        ? `<div class="pns-mega pns-mega-wide">
            <a class="pns-mega-all" href="/c/${c.code}">全部 ${PNS.esc(c.name)}（${c.siteCount || c.count}）</a>
            ${subs
              .map(
                (s) =>
                  `<a href="/c/${s.code}">${PNS.esc(s.name)}<em>${s.count}</em></a>`
              )
              .join('')}
          </div>`
        : '';
      const on = c.code === active || (c.subs || []).some((s) => s.code === active);
      return `<div class="pns-nav-item ${on ? 'on' : ''}">
        <a href="/c/${c.code}">${PNS.esc(c.name)}</a>${mega}
      </div>`;
    };

    // 左侧已有的蓝色「全部分類」按钮承担入口，这里不再重复一项
    return cats.map(item).join('');
  };

  L.renderHeader = async (opts) => {
    const host = document.getElementById('pns-header');
    if (!host) return;
    const active = (opts && opts.active) || '';
    const cats = await L.cats();
    const loc = L.loc.get();
    const user = await L.me();
    const cartCount = PNS.cart.count();

    /* 优先用原站真实壳（/partials/header.html = pns.hk 的 header + navigation DOM） */
    let shell = '';
    try {
      const res = await fetch('/partials/header.html', { credentials: 'same-origin' });
      if (res.ok) shell = await res.text();
    } catch (e) {}
    if (shell) {
      const menu = cats
        .map(
          (c) =>
            '<a href="/c/' + c.code + '"><span>' + PNS.esc(c.name) + '</span><em>' + (c.siteCount || '') + '</em></a>'
        )
        .join('');
      host.innerHTML =
        shell +
        `
<div class="pns-mobile-header">
  <button id="pns-mburger" aria-label="選單">☰</button>
  <a class="pns-mlogo" href="/"><img src="/assets/src/logo-pns-desktop.png" alt="PARKnSHOP 百佳"></a>
  <a class="pns-muser" href="${user ? '/account' : '/login'}" aria-label="會員">👤</a>
  <a class="pns-mcart" href="/cart" aria-label="購物車">🛒<b data-pns-cart-count>${cartCount}</b></a>
</div>
<div class="pns-msearch">
  <input id="pns-ms-input" type="search" placeholder="搜尋貨品、品牌，例如：維他奶、雞蛋" aria-label="搜尋貨品">
  <button id="pns-ms-btn" aria-label="搜尋">搜尋</button>
</div>
<div class="pns-mmenu" id="pns-mmenu">
  <div class="pns-mmenu-head">貨品分類<button id="pns-mmenu-close" aria-label="關閉">✕</button></div>
  ${menu}
  <a href="/promotions">精選優惠</a>
  <a href="/stores">門市一覽</a>
</div>`;
      bindSrcHeader(cats, active, user, cartCount);
      bindMobileHeader();
      PNS.syncCartBadge();
      return;
    }

    host.innerHTML = `
<div class="pns-topbar">
  <div class="pns-wrap">
    <span class="pns-promo-line">全單免運費 · 當日送達 · 門市自取</span>
    <div class="pns-topbar-sp">
      <a href="/delivery">送貨及自取</a>
      <a href="/stores">門市位置</a>
      <a href="/help">客戶服務</a>
    </div>
  </div>
</div>
<header class="pns-header">
  <div class="pns-wrap pns-header-main">
    <button class="pns-burger" id="pns-burger" aria-label="開啟選單">${ICONS.menu}</button>
    <a class="pns-logo" href="/" aria-label="PARKnSHOP 網購 首頁">
      <img src="/assets/logo-pns.svg" alt="PARKnSHOP 百佳" width="196" height="44">
    </a>
    <div class="pns-search">
      <form action="/search" method="get" role="search" autocomplete="off">
        <input name="q" id="pns-search-input" type="search" placeholder="搜尋貨品、品牌，例如：維他奶、雞蛋、紙巾"
               aria-label="搜尋貨品" value="${PNS.esc(PNS.qs('q'))}">
        <button type="submit">${ICONS.search}<span>搜尋</span></button>
      </form>
      <div class="pns-search-hint" id="pns-search-hint"></div>
    </div>
    <div class="pns-head-actions">
      <button class="pns-deliver" id="pns-deliver-btn">${ICONS.pin}<span>送貨至 <b>${
      loc ? PNS.esc(loc.district) : '請選擇地區'
    }</b></span></button>
      <a class="pns-head-btn" href="${user ? '/account' : '/login'}">
        ${ICONS.user}
        <span class="pns-head-text"><b>${user ? PNS.esc(user.name || '會員') : '登入 / 註冊'}</b><span>${
      user ? '會員中心' : '新會員免運'
    }</span></span>
      </a>
      <a class="pns-head-btn pns-cart-btn" href="/cart">
        ${ICONS.cart}
        <span class="pns-head-text"><b>購物車</b><span>${cartCount} 件</span></span>
        <span class="pns-cart-count" data-pns-cart-count>${cartCount}</span>
      </a>
    </div>
  </div>
  <nav class="pns-nav" aria-label="貨品分類">
    <div class="pns-wrap">
      <a class="pns-nav-all" href="/catalog">${ICONS.menu}全部分類</a>
      ${navItems(cats, active)}
      <a class="hot" href="/promotions">半價專區</a>
    </div>
  </nav>
</header>
<div class="pns-drawer-mask" id="pns-drawer-mask"></div>
<aside class="pns-drawer" id="pns-drawer" aria-label="分類選單">
  <h3>貨品分類</h3>
  <ul class="pns-side-list" style="list-style:none;margin:0;padding:8px 0">
    ${cats
      .map(
        (c) =>
          `<li><a href="/c/${c.code}" style="display:flex;padding:11px 16px;font-size:14px;border-bottom:1px solid #eef0f5">
            <span>${PNS.esc(c.name)}</span><em style="margin-left:auto;font-style:normal;color:#7b8496;font-size:12px">${c.siteCount || c.count}</em>
          </a></li>`
      )
      .join('')}
    <li><a href="/promotions" style="display:flex;padding:11px 16px;font-size:14px;color:#e2231a;font-weight:700">半價專區</a></li>
  </ul>
</aside>`;

    bindChrome();
    PNS.syncCartBadge();
  };

  L.renderFooter = async () => {
    const host = document.getElementById('pns-footer');
    if (!host) return;
    /* 优先用原站真实页脚 */
    try {
      const res = await fetch('/partials/footer.html', { credentials: 'same-origin' });
      if (res.ok) {
        host.innerHTML = await res.text();
        return;
      }
    } catch (e) {}
    host.innerHTML = `
<footer class="pns-footer">
  <div class="pns-wrap">
    <div class="pns-footer-top">
      <div>
        <img src="/assets/logo-pns-white.svg" alt="PARKnSHOP" width="176" height="40" style="margin-bottom:12px">
        <p class="about">PARKnSHOP 網購（本站為版式復刻展示站）<br>
        全站貨品一律 5 折，價格以結賬頁為準。<br>
        客戶服務熱線：+852 2606 8899（每日 09:00–21:00）</p>
        <div class="pays"><span>VISA</span><span>Mastercard</span><span>JCB</span><span>AMEX</span><span>PayMe</span><span>AlipayHK</span></div>
      </div>
      <div>
        <h4>貨品分類</h4>
        <ul>
          <li><a href="/c/04090000">水果、蔬菜</a></li>
          <li><a href="/c/04150000">肉類及海鮮</a></li>
          <li><a href="/c/04080000">冷凍、急凍食品</a></li>
          <li><a href="/c/04010000">飲品、即沖飲品</a></li>
          <li><a href="/c/04040000">米、麵、油、烘焙</a></li>
          <li><a href="/c/04070000">零食、餅乾、甜品</a></li>
        </ul>
      </div>
      <div>
        <h4>客戶服務</h4>
        <ul>
          <li><a href="/help">常見問題</a></li>
          <li><a href="/delivery">送貨及自取</a></li>
          <li><a href="/stores">門市位置</a></li>
          <li><a href="/track">訂單查詢</a></li>
          <li><a href="/account">我的帳戶</a></li>
          <li><a href="/promotions">最新優惠</a></li>
        </ul>
      </div>
      <div>
        <h4>關於我們</h4>
        <ul>
          <li><a href="/about">關於百佳</a></li>
          <li><a href="/terms-and-conditions">條款及細則</a></li>
          <li><a href="/privacy">私隱政策</a></li>
          <li><a href="/membership">會員計劃</a></li>
          <li><a href="/register">登記成為會員</a></li>
        </ul>
      </div>
    </div>
    <div class="pns-footer-bottom">
      <span>© ${new Date().getFullYear()} PNS 網購復刻站</span>
      <span>本頁面僅作版式與流程示範，並非 PARKnSHOP 官方網站。</span>
    </div>
  </div>
</footer>`;
  };

  /* ---------------- 原站壳的交互接管 ---------------- */
  function bindSrcHeader(cats, active, user, cartCount) {
    const q = (s) => document.querySelector(s);

    /* 搜索：原站壳没有 form，Enter / 按钮都跳 /search */
    const input = q('#pns-search-input');
    const go = () => {
      const v = (input && input.value || '').trim();
      location.href = '/search' + (v ? '?q=' + encodeURIComponent(v) : '');
    };
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          go();
        }
      });
      const box = input.closest('pns-product-search-box') || input.parentElement;
      const btn = box && box.querySelector('button');
      if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); go(); });
    }

    /* 购物车 */
    const cart = q('#pns-src-cart');
    if (cart) {
      cart.addEventListener('click', (e) => {
        e.preventDefault();
        location.href = '/cart';
      });
    }
    document.querySelectorAll('[data-pns-cart-count]').forEach((el) => (el.textContent = String(cartCount)));

    /* 汉堡：直接进全部分类（原站是整屏菜单，这里先保证可用） */
    const burger = q('#pns-burger');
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
    );

    /* 当前分类高亮 */
    if (active) {
      document.querySelectorAll('.pns-navigation-bar-container a').forEach((a) => {
        const href = a.getAttribute('href') || '';
        if (href === '/c/' + active) a.classList.add('active', 'on');
      });
    }

    /* 进站促销弹窗仍要跑（原本挂在 bindChrome 里） */
    bindPromo();
  }

  /* ---------------- 手机头部交互 ---------------- */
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

  /* ---------------- 交互绑定 ---------------- */
  function bindChrome() {
    const drawer = document.getElementById('pns-drawer');
    const mask = document.getElementById('pns-drawer-mask');
    const burger = document.getElementById('pns-burger');
    const closeDrawer = () => {
      drawer && drawer.classList.remove('on');
      mask && mask.classList.remove('on');
    };
    burger && burger.addEventListener('click', () => {
      drawer.classList.add('on');
      mask.classList.add('on');
    });
    mask && mask.addEventListener('click', closeDrawer);

    const deliverBtn = document.getElementById('pns-deliver-btn');
    deliverBtn && deliverBtn.addEventListener('click', () => L.loc.open());

    bindSearchSuggest();
    bindPromo();
  }

  /* ---------------- 搜索建议 ---------------- */
  let searchIndex = null;
  function bindSearchSuggest() {
    const input = document.getElementById('pns-search-input');
    const box = document.getElementById('pns-search-hint');
    if (!input || !box) return;

    const loadIndex = async () => {
      if (searchIndex) return searchIndex;
      const data = (await PNS.loadJSON('/data/search.json')) || [];
      searchIndex = data.map((p) => ({ ...p, k: `${p.n} ${p.b}`.toLowerCase() }));
      return searchIndex;
    };

    const render = (list) => {
      if (!list.length) {
        box.classList.remove('on');
        return;
      }
      box.innerHTML = list
        .slice(0, 6)
        .map(
          (p) => `<a href="/product?id=${p.i}">
            <img src="${p.g}" alt="" loading="lazy">
            <span class="t">${PNS.esc(p.n)}<br><small style="color:#7b8496">${PNS.esc(p.b)}</small></span>
            <span class="p">${PNS.money(p.s)}</span>
          </a>`
        )
        .join('');
      box.classList.add('on');
    };

    input.addEventListener(
      'focus',
      async () => {
        const idx = await loadIndex();
        if (!input.value.trim()) render(idx.slice(0, 5));
      },
      { passive: true }
    );

    let deb = null;
    input.addEventListener('input', async () => {
      clearTimeout(deb);
      const q = input.value.trim().toLowerCase();
      if (!q) {
        const idx = await loadIndex();
        render(idx.slice(0, 5));
        return;
      }
      deb = setTimeout(async () => {
        const idx = await loadIndex();
        const hits = idx.filter((p) => p.k.includes(q)).slice(0, 6);
        render(hits);
      }, 120);
    });

    document.addEventListener('click', (e) => {
      if (!box.contains(e.target) && e.target !== input) box.classList.remove('on');
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') box.classList.remove('on');
    });
  }

  /* ---------------- 送货地址 ---------------- */
  const DISTRICTS = [
    ['中西區', 'Central & Western'],
    ['灣仔區', 'Wan Chai'],
    ['東區', 'Eastern'],
    ['南區', 'Southern'],
    ['油尖旺區', 'Yau Tsim Mong'],
    ['深水埗區', 'Sham Shui Po'],
    ['九龍城區', 'Kowloon City'],
    ['黃大仙區', 'Wong Tai Sin'],
    ['觀塘區', 'Kwun Tong'],
    ['葵青區', 'Kwai Tsing'],
    ['荃灣區', 'Tsuen Wan'],
    ['屯門區', 'Tuen Mun'],
    ['元朗區', 'Yuen Long'],
    ['北區', 'North'],
    ['大埔區', 'Tai Po'],
    ['沙田區', 'Sha Tin'],
    ['西貢區', 'Sai Kung'],
    ['離島區', 'Islands'],
  ];

  L.loc = {
    get() {
      try {
        const raw = JSON.parse(localStorage.getItem('pns_loc') || 'null');
        if (raw && raw.district) return raw;
      } catch (e) {}
      const c = PNS.cookie('pns_loc');
      if (c) {
        try {
          return JSON.parse(c);
        } catch (e) {}
      }
      return null;
    },
    set(obj) {
      try {
        localStorage.setItem('pns_loc', JSON.stringify(obj));
      } catch (e) {}
      PNS.cookie('pns_loc', JSON.stringify(obj), 30);
      document.dispatchEvent(new CustomEvent('pns:location-changed', { detail: obj }));
    },
    open(opts) {
      const cur = L.loc.get() || {};
      const mask = document.createElement('div');
      mask.className = 'pns-modal-mask on';
      mask.innerHTML = `
<div class="pns-modal" role="dialog" aria-modal="true" aria-label="選擇送貨地址">
  <button class="pns-modal-close" aria-label="關閉">${ICONS.close}</button>
  <h3>選擇送貨地區</h3>
  <div class="pns-modal-body">
    <p style="font-size:12.5px;color:#7b8496;margin:0 0 14px">
      全港 18 區均可送貨；離島及偏遠地區需次日送達。全單免運費，不另收運費。
    </p>
    <div class="pns-field" style="margin-bottom:12px">
      <label for="pns-loc-district">地區</label>
      <select id="pns-loc-district">
        ${DISTRICTS.map(
          ([zh]) => `<option value="${zh}" ${cur.district === zh ? 'selected' : ''}>${zh}</option>`
        ).join('')}
      </select>
    </div>
    <div class="pns-row-2" style="margin-bottom:12px">
      <div class="pns-field">
        <label for="pns-loc-addr">地址（屋苑 / 街道）</label>
        <input id="pns-loc-addr" placeholder="例：太古城高山台 5 座" value="${PNS.esc(cur.addr || '')}">
      </div>
      <div class="pns-field">
        <label for="pns-loc-mode">收貨方式</label>
        <select id="pns-loc-mode">
          <option value="delivery" ${cur.mode !== 'pickup' ? 'selected' : ''}>送貨上門</option>
          <option value="pickup" ${cur.mode === 'pickup' ? 'selected' : ''}>門市自取</option>
        </select>
      </div>
    </div>
    <button class="pns-btn block" id="pns-loc-save">確認地址</button>
  </div>
</div>`;
      document.body.appendChild(mask);
      const close = () => mask.remove();
      mask.querySelector('.pns-modal-close').onclick = close;
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
      mask.querySelector('#pns-loc-save').onclick = () => {
        const district = mask.querySelector('#pns-loc-district').value;
        const addr = mask.querySelector('#pns-loc-addr').value.trim();
        const mode = mask.querySelector('#pns-loc-mode').value;
        L.loc.set({ district, addr, mode });
        close();
        const btn = document.getElementById('pns-deliver-btn');
        if (btn) btn.innerHTML = `${ICONS.pin}<span>送貨至 <b>${PNS.esc(district)}</b></span>`;
        PNS.toast(`已設定送貨地區：${district}`);
        if (opts && opts.onSave) opts.onSave({ district, addr, mode });
      };
    },
  };

  /* ---------------- 进站促销弹窗（1 小时倒计时） ---------------- */
  function bindPromo() {
    const cfg = CFG.promoModal || {};
    if (!cfg.enabled) return;
    const page = (document.body.dataset.page || '').trim();
    const pages = cfg.pages || ['home'];
    if (!pages.includes(page)) return;

    const KEY = 'pns_promo_closed';
    const START = 'pns_promo_start';
    try {
      const closedAt = Number(localStorage.getItem(KEY) || 0);
      const ttl = (Number(cfg.ttlHours) || 0) * 3600 * 1000;
      if (ttl > 0 && closedAt && Date.now() - closedAt < ttl) return;
    } catch (e) {}

    setTimeout(() => L.openPromo(), Number(cfg.delayMs) || 600);
  }

  L.openPromo = () => {
    const cfg = CFG.promoModal || {};
    const cd = cfg.countdown || {};
    const duration = Number(cd.durationMs) || 3600000;
    let start = 0;
    try {
      if (cd.persist === 'session') {
        start = Number(sessionStorage.getItem('pns_promo_start') || 0);
        if (!start) {
          start = Date.now();
          sessionStorage.setItem('pns_promo_start', String(start));
        }
      } else {
        start = Date.now();
      }
    } catch (e) {
      start = Date.now();
    }
    const endAt = start + duration;

    const trust = (cfg.trust || [])
      .map((t) => `<span>${ICONS[t.icon] || ICONS.tag}${PNS.esc(t.text)}</span>`)
      .join('');

    const mask = document.createElement('div');
    mask.className = 'pns-modal-mask on pns-promo-mask';
    mask.innerHTML = `
<div class="pns-promo" role="dialog" aria-modal="true" aria-label="優惠活動">
  <button class="pns-modal-close" aria-label="關閉">${ICONS.close}</button>
  <div class="pns-promo-media">
    <img src="${cfg.image || '/assets/promo-hero.svg'}" alt="PNS 全站五折優惠">
    <span class="pns-promo-badge">${PNS.esc(cfg.badge || 'PNS 五折狂歡')}</span>
    ${cfg.discount ? `<span class="pns-promo-discount">${PNS.esc(cfg.discount)}</span>` : ''}
  </div>
  <div class="pns-promo-body">
    <h2>${cfg.title || '全站貨品 <em>半價</em>'}</h2>
    <p class="sub">${PNS.esc(cfg.sub || '')}</p>
    ${
      cd.enabled
        ? `<div class="pns-countdown" id="pns-countdown">
             <span class="label">${PNS.esc(cd.label || '優惠倒數')}</span>
             <span class="clock" id="pns-clock">01:00:00</span>
           </div>`
        : ''
    }
    <div class="pns-promo-trust">${trust}</div>
    <a class="pns-promo-cta" href="${cfg.ctaHref || '/promotions'}">${PNS.esc(cfg.cta || '立即選購')}</a>
    <button class="pns-promo-dismiss" id="pns-promo-dismiss">${PNS.esc(cfg.dismiss || '下次再講')}</button>
  </div>
</div>`;
    document.body.appendChild(mask);

    const close = () => {
      mask.remove();
      try {
        localStorage.setItem('pns_promo_closed', String(Date.now()));
      } catch (e) {}
    };
    mask.querySelector('.pns-modal-close').onclick = close;
    mask.querySelector('#pns-promo-dismiss').onclick = close;
    mask.addEventListener('click', (e) => {
      if (e.target === mask) close();
    });
    mask.querySelector('.pns-promo-cta').addEventListener('click', () => {
      try {
        localStorage.setItem('pns_promo_closed', String(Date.now()));
      } catch (e) {}
    });

    if (cd.enabled) {
      const clock = mask.querySelector('#pns-clock');
      const wrap = mask.querySelector('#pns-countdown');
      const pad = (n) => String(n).padStart(2, '0');
      const tick = () => {
        let left = endAt - Date.now();
        if (left < 0) left = 0;
        const h = Math.floor(left / 3600000);
        const m = Math.floor((left % 3600000) / 60000);
        const s = Math.floor((left % 60000) / 1000);
        clock.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
        if (left <= 300000) wrap.classList.add('flash');
        if (left === 0) {
          if ((cd.onExpire || 'keep') === 'close') close();
          clearInterval(timer);
        }
      };
      tick();
      const timer = setInterval(tick, 1000);
      // 弹窗被关掉就停表
      const ob = new MutationObserver(() => {
        if (!document.body.contains(mask)) {
          clearInterval(timer);
          ob.disconnect();
        }
      });
      ob.observe(document.body, { childList: true });
    }
  };

  /* ---------------- 启动 ---------------- */
  const boot = async () => {
    const page = document.body.dataset.page || '';
    await L.renderHeader({ active: document.body.dataset.active || '' });
    await L.renderFooter();
    if (page === 'checkout' || page === 'order') {
      document.querySelectorAll('.pns-nav, .pns-topbar').forEach((el) => {
        /* 结账页保留完整导航：不改动，仅确保不遮挡 */
      });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
