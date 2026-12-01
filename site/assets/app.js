/* =============================================================================
 * PNS 前端核心：金额、购物车、商品卡、星级、Toast、数据加载
 * -----------------------------------------------------------------------------
 * 价格口径（全站唯一）：
 *   标价 list（仙） = round(門市標價 × 100)
 *   售价 price（仙） = round(list / 2)   ← 與門市同價
 * 任何地方需要金额都调用 PNS.money()，不要自己拼字符串。
 * ========================================================================== */
(function () {
  const PNS = (window.PNS = window.PNS || {});
  const CFG = window.PNS_CONFIG || {};
  PNS.cfg = CFG;

  /* ---------------- 金额 ---------------- */
  /* 價格寫法：$36.00（不带 HK 前缀，千分位逗号） */
  PNS.money = (cents) => {
    const n = Math.round(Number(cents) || 0);
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    const yuan = Math.floor(abs / 100);
    const fen = String(abs % 100).padStart(2, '0');
    const grouped = String(yuan).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${sign}$${grouped}.${fen}`;
  };
  /* 需要「HK$」字样的地方（免運費門檻等文案）用这个 */
  PNS.moneyHK = (cents) => PNS.money(cents).replace(/^(-\?)\$/, '$1HK$');
  /* 日期显示：2026-12-30 → 12月30日（也兼容 30.12.2026 / 30/12/2026） */
  PNS.dateCN = (v) => {
    const s = String(v == null ? '' : v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return Number(m[2]) + '月' + Number(m[3]) + '日';
    m = s.match(/^(\d{2})[./-](\d{2})[./-](\d{4})$/);
    if (m) return Number(m[2]) + '月' + Number(m[1]) + '日';
    m = s.match(/^(\d{1,2})月(\d{1,2})日?$/);
    if (m) return Number(m[1]) + '月' + Number(m[2]) + '日';
    return s;
  };

  /* 销量显示：按源站口径缩写 260K / 1.3M */
  PNS.soldText = (n) => {
    const v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1000) return Math.round(v / 1000) + 'K';
    return String(v);
  };

  PNS.half = (listCents) => Math.round((Number(listCents) || 0) / 2);
  PNS.toCents = (hkd) => Math.round((Number(hkd) || 0) * 100);

  /* ---------------- 存储 ---------------- */
  const readCookie = (name) => {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? m[1] : '';
  };
  PNS.cookie = (name, value, days) => {
    if (value === undefined) return readCookie(name) ? decodeURIComponent(readCookie(name)) : '';
    const d = new Date();
    d.setTime(d.getTime() + (days || 30) * 864e5);
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${d.toUTCString()}; path=/; SameSite=Lax`;
    return value;
  };

  /* ---------------- 购物车 ---------------- */
  const CART_KEY = 'pns_cart';
  const CART_COOKIE = 'pns_cart';

  const normalize = (raw) => {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((it) => it && (it.id || it.i))
      .map((it) => ({
        id: String(it.id || it.i),
        name: String(it.name || it.n || ''),
        brand: it.brand || it.b || '',
        cat: it.cat || it.c || '',
        qty: Math.max(1, Math.min(99, Number(it.qty || it.q) || 1)),
        price: Math.max(0, Math.round(Number(it.price || it.p) || 0)),
        list: Math.max(0, Math.round(Number(it.list || it.l) || 0)),
        image: it.image || it.g || '',
      }));
  };

  const store = {
    read() {
      try {
        const ls = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
        if (Array.isArray(ls)) return normalize(ls);
      } catch (e) {}
      try {
        return normalize(JSON.parse(readCookie(CART_COOKIE) || '[]'));
      } catch (e) {
        return [];
      }
    },
    write(items) {
      const list = normalize(items);
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(list));
      } catch (e) {}
      // 服务端 /api/cart 只读 cookie 的紧凑格式
      const compact = list.map((it) => ({ i: it.id, n: it.name, q: it.qty, p: it.price, l: it.list }));
      PNS.cookie(CART_COOKIE, JSON.stringify(compact), 30);
      document.dispatchEvent(new CustomEvent('pns:cart-changed', { detail: { items: list } }));
      return list;
    },
    add(product, qty) {
      const items = store.read();
      const id = String(product.id);
      const found = items.find((it) => it.id === id);
      if (found) found.qty = Math.min(99, found.qty + (Number(qty) || 1));
      else
        items.push({
          id,
          name: product.name,
          brand: product.brand || '',
          cat: product.cat || '',
          qty: Math.max(1, Math.min(99, Number(qty) || 1)),
          price: Number(product.price) || 0,
          list: Number(product.list) || (Number(product.price) || 0) * 2,
          image: product.image || '',
        });
      return store.write(items);
    },
    setQty(id, qty) {
      const items = store.read();
      const it = items.find((x) => x.id === String(id));
      if (!it) return items;
      const q = Math.max(0, Math.min(99, Number(qty) || 0));
      if (q === 0) return store.write(items.filter((x) => x.id !== String(id)));
      it.qty = q;
      return store.write(items);
    },
    remove(id) {
      return store.write(store.read().filter((x) => x.id !== String(id)));
    },
    clear() {
      return store.write([]);
    },
    count() {
      return store.read().reduce((n, it) => n + it.qty, 0);
    },
    subtotal() {
      return store.read().reduce((n, it) => n + it.price * it.qty, 0);
    },
    listTotal() {
      return store.read().reduce((n, it) => n + (it.list || it.price * 2) * it.qty, 0);
    },
  };
  PNS.cart = store;

  /* ---------------- 角标同步 ---------------- */
  PNS.syncCartBadge = () => {
    const n = store.count();
    document.querySelectorAll('[data-pns-cart-count]').forEach((el) => {
      el.textContent = String(n);
      el.style.display = n > 0 ? 'flex' : 'none';
    });
    return n;
  };
  document.addEventListener('pns:cart-changed', () => PNS.syncCartBadge());

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  PNS.toast = (msg) => {
    let el = document.querySelector('.pns-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'pns-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
  };

  /* ---------------- 图片守护（源站原图挂起时回退本地） ---------------- */
  PNS.fixImages = () => {
    document.querySelectorAll('img[data-local]').forEach((img) => {
      if (img.dataset.fixed) return;
      const swap = () => {
        img.dataset.fixed = '1';
        if (img.getAttribute('src') !== img.dataset.local) img.src = img.dataset.local;
      };
      img.addEventListener('error', swap);
      setTimeout(() => {
        if (!img.complete || img.naturalWidth === 0) swap();
      }, 1200);
    });
  };

  /* ---------------- 星级 ---------------- */
  const STAR =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  PNS.stars = (rating) => {
    const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return `<span class="pns-stars" aria-label="評分 ${Number(rating).toFixed(1)}">${STAR.repeat(n)}</span>`;
  };

  /* ---------------- 徽标 ---------------- */
  const BADGE_TEXT = {
    'free-ship': '免運費',
    'same-day': '當日送',
    pickup: '可自取',
    hot: '熱賣',
    new: '新品',
    low: '低庫存',
  };
  const badgeHtml = (p) => {
    const lbl = p.promoLabel || (window.PNS_PROMO_LABEL || '6折');
    const out = [p.promo7 ? `<span class="pns-badge off">${lbl}</span>` : '<span class="pns-badge off">優惠</span>'];
    if (p.badges && p.badges.includes('hot')) out.push('<span class="pns-badge hot">熱賣</span>');
    if (p.badges && p.badges.includes('low')) out.push('<span class="pns-badge low">低庫存</span>');
    if (p.gift) out.push('<span class="pns-badge gift">滿贈</span>');
    return `<div class="pns-card-badges">${out.join('')}</div>`;
  };

  /* ---------------- 商品卡（对齐參考站 preview-product：图 / 价格 / 详情+加购 双按钮） ---------------- */
  PNS.card = (p, opts) => {
    const o = opts || {};
    const href = `/product?id=${encodeURIComponent(p.id)}`;
    const sold = Number(p.stock || 0) <= 0;
    return `<article class="pns-card" data-id="${p.id}">
  <a class="preview-image pns-card-media" href="${href}" title="${esc(p.name)}" aria-label="${esc(p.name)}">
    <img src="${p.imageSrc || p.image}" alt="${esc(p.name)}" loading="eager" width="300" height="300"
         data-local="${p.image}" onerror="this.onerror=null;this.src='${p.image}'">
    ${badgeHtml(p)}
  </a>
  <div class="preview-product-info">
    <a class="preview-name" href="${href}" title="${esc(p.name)}">${esc(p.name)}</a>
    <div class="preview-sub">
      <span class="preview-size">${esc(p.size || '')}</span>
      <span class="preview-rate">${Number(p.rating).toFixed(1)}★（${p.reviews}）</span>
    </div>
    ${
      p.gift && (p.gift.short || p.gift.desc)
        ? `<div class="preview-gift-tip">🎁 ${p.gift.short || p.gift.desc}${
            p.gift.end ? `　<span class="end">至 ${PNS.dateCN(p.gift.end)}</span>` : ''
          }</div>`
        : ''
    }
    ${
      p.promo7
        ? `<div class="preview-social">${p.sold ? '已售 ' + PNS.soldText(p.sold) : ''}${
            p.sold && p.reviews ? ' · ' : ''
          }${p.reviews ? '★' + Number(p.rating).toFixed(1) + '（' + p.reviews + ' 評價）' : ''}</div>`
        : ''
    }
    <div class="preview-price">
      <pns-product-price>
        <div class="currentPrice">${PNS.money(p.price)}</div>
        ${Number(p.list) > Number(p.price) ? `<span class="originalPrice">${PNS.money(p.list)}</span>` : ''}
      </pns-product-price>
    </div>
    <div class="preview-controll-btn">
      <a class="btn btn-secondary-sm" href="${href}">詳情</a>
      <button class="btn btn-ash ${sold ? 'sold' : ''}" data-add="${p.id}" ${sold ? 'disabled' : ''}>${
      sold ? '暫時售罄' : '加入購物車'
    }</button>
    </div>
  </div>
</article>`;
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  PNS.esc = esc;

  /* ---------------- 加购（含像素） ---------------- */
  PNS.addToCart = (product, qty) => {
    if (!product) return;
    store.add(product, qty || 1);
    PNS.toast(`已加入購物車：${product.name}`);
    try {
      PNS.pixel && PNS.pixel.addToCart && PNS.pixel.addToCart(product, qty || 1);
    } catch (e) {}
  };

  /* 全局委托：任何 [data-add] 都可加购 */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add]');
    if (!btn) return;
    e.preventDefault();
    const id = btn.getAttribute('data-add');
    const holder = PNS._byId || {};
    const p = holder[id];
    if (p) PNS.addToCart(p, 1);
  });

  /* ---------------- 数据加载 ---------------- */
  const cache = new Map();
  PNS.loadJSON = (url) => {
    if (cache.has(url)) return cache.get(url);
    const pr = fetch(url, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    cache.set(url, pr);
    return pr;
  };

  PNS.byId = (list) => {
    const map = PNS._byId || (PNS._byId = {});
    (list || []).forEach((p) => (map[String(p.id)] = p));
    return map;
  };
  if (PNS.fixImages) setTimeout(PNS.fixImages, 80);

  /* ---------------- URL 工具 ---------------- */
  PNS.qs = (k) => new URLSearchParams(location.search).get(k) || '';
  PNS.param = (k, v) => {
    const u = new URL(location.href);
    if (v == null) u.searchParams.delete(k);
    else u.searchParams.set(k, v);
    return u.toString();
  };

  /* ---------------- 启动 ---------------- */
  PNS.syncCartBadge();
})();
