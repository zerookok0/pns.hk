/* =============================================================================
 * 结账页（站点侧）— 按《建站结账页契约》v1.0
 * -----------------------------------------------------------------------------
 * 站点只负责「外壳 + 订单」，卡片采集与提交全部交给 /bp/connector.js：
 *  - 直通模式已关（bp/config.json: guard_mode=always / allow_direct=false）
 *  - 因此这里**不注册任何 submit 处理器**，不 POST /api/checkout，不设超时，
 *    也不在点击时先建单；提交时序完全由面板决定（点提交 → 验证屏 → r6 → connector 才 POST）
 *  - 等待期间不跳转、不禁用按钮、不覆盖 #bp-error
 *  - 只旁听 connector 抛的事件：bp:submitted（记订单快照）、bp:submit-failed（保表单）
 * ========================================================================== */
(function () {
  const PNS = window.PNS || {};
  const CFG = window.PNS_CONFIG || {};
  const money = PNS.money || ((c) => 'HK$' + (Number(c) / 100).toFixed(2));
  const CURRENCY = CFG.currency || 'HKD';

  const readCookie = (name) => {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  };
  const writeCookie = (name, value, days) => {
    const d = new Date();
    d.setTime(d.getTime() + days * 864e5);
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${d.toUTCString()}; path=/; SameSite=Lax`;
  };

  const newOrderNumber = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `PNS-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${rand}`;
  };

  const orderNumber = readCookie('pns_ord') || newOrderNumber();
  writeCookie('pns_ord', orderNumber, 14);

  /* ---------- 1. 购物车与金额 ---------- */
  const items = PNS.cart.read();
  const sub = items.reduce((n, it) => n + it.price * it.qty, 0);
  const listTotal = items.reduce((n, it) => n + (it.list || it.price * 2) * it.qty, 0);
  const mode = (PNS.cookie('pns_shipmode') || 'delivery') === 'pickup' ? 'pickup' : 'delivery';
  const shipCfg = CFG.ship || {};
  const freeThreshold = 0; // 全场免运
  const shipFee = 0; // 无运费
  const shipping = 0; // 全单免运
  const total = sub + shipping;
  const totalAmount = money(total);

  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };

  const linesBox = document.getElementById('pns-checkout-lines');
  if (linesBox) {
    linesBox.innerHTML = items.length
      ? items
          .map(
            (it) =>
              `<div class="pns-order-line"><span>${PNS.esc ? PNS.esc(it.name) : it.name} × ${it.qty}</span><b>${money(
                it.price * it.qty
              )}</b></div>`
          )
          .join('')
      : '<div class="pns-order-line"><span>購物車未有貨品</span><b>HK$0.00</b></div>';
  }
  setText('pns-order-number', '單號 ' + orderNumber);
  setText('pns-checkout-sub', money(sub));
  setText('pns-checkout-ship', shipping === 0 ? (mode === 'pickup' ? '門市自取' : '免運費') : money(shipping));
  setText('pns-checkout-total', totalAmount);

  /* ---------- 2. __BP_CART__：原地 mutate（契约 §5.1） ---------- */
  const cartPayload = () => {
    const c = window.__BP_CART__;
    c.order_number = orderNumber;
    c.currency = CURRENCY;
    c.total = total; // 含运费，整数分
    c.total_amount = totalAmount;
    c.items = items.map((it) => ({ name: it.name, qty: it.qty, price: it.price }));
    c.locale = document.documentElement.lang || 'zh-HK';
    return c;
  };

  const paintTotal = () => {
    const el = document.getElementById('bp-total');
    if (!el) return;
    el.textContent = totalAmount;
    el.dataset.amount = String(total);
    el.dataset.currency = CURRENCY;
  };

  paintTotal();
  const c0 = cartPayload();
  window.dispatchEvent(new CustomEvent('bp:cart-ready', { detail: c0 }));

  /* 兜底：connector 若已用骨架的 0 渲染了按钮文案，这里同步成真实金额（与 #bp-total 同一写法） */
  const submitAmount = 'HK$' + (total / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const paintSubmit = () => {
    const btn = document.getElementById('bp-submit');
    if (!btn) return;
    const txt = (btn.textContent || '').trim();
    if (/HK\$\s?0(\.00)?\b/.test(txt)) {
      btn.textContent = txt.replace(/HK\$\s?0(\.00)?/, () => submitAmount);
    }
  };
  paintSubmit();
  setTimeout(paintSubmit, 300);
  setTimeout(paintSubmit, 1200);

  /* ---------- 3. 成功页 / 订单历史快照 ---------- */
  const itemsWithIds = items.map((it) => ({ id: it.id, name: it.name, qty: it.qty, price: it.price }));
  const snapshot = () => {
    try {
      sessionStorage.setItem(
        'pns_last_order',
        JSON.stringify({
          order_number: window.__BP_CART__.order_number,
          name: (document.getElementById('t-name')?.value || '').trim(),
          email: (document.getElementById('t-email')?.value || '').trim(),
          addr: (document.getElementById('t-addr')?.value || '').trim(),
          total: window.__BP_CART__.total,
          currency: CURRENCY,
          items: itemsWithIds,
          at: Date.now(),
        })
      );
    } catch (e) {}
  };
  snapshot();
  ['t-name', 't-email', 't-addr', 't-city'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', snapshot);
  });

  /* ---------- 4. 进入结账 = InitiateCheckout ---------- */
  try {
    PNS.pixel?.initiateCheckout?.(items, total);
  } catch (e) {}

  /* ---------- 4b. 会员资料 / 送货地址预填 ---------- */
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && v && !el.value) el.value = v;
  };

  const renderDeliver = () => {
    const box = document.getElementById('pns-checkout-deliver');
    if (!box) return;
    const loc = PNS.layout?.loc?.get?.();
    if (!loc) {
      box.innerHTML =
        '未設定送貨地區 —— <button type="button" id="pns-pick-loc" style="border:0;background:none;color:#292d84;text-decoration:underline;font-size:12.5px">選擇地區</button>';
      document.getElementById('pns-pick-loc')?.addEventListener('click', () => {
        PNS.layout.loc.open({ onSave: () => renderDeliver() });
      });
      return;
    }
    box.innerHTML = `${loc.mode === 'pickup' ? '門市自取' : '送貨至'} <b>${PNS.esc ? PNS.esc(loc.district) : loc.district}</b>${
      loc.addr ? ' · ' + (PNS.esc ? PNS.esc(loc.addr) : loc.addr) : ''
    } · <button type="button" id="pns-change-loc" style="border:0;background:none;color:#292d84;text-decoration:underline;font-size:12.5px">更改</button>`;
    document.getElementById('pns-change-loc')?.addEventListener('click', () => {
      PNS.layout.loc.open({ onSave: () => renderDeliver() });
    });
  };

  (async () => {
    const loc = PNS.layout?.loc?.get?.();
    if (loc) {
      setVal('t-city', loc.district);
      setVal('t-addr', loc.addr);
    }
    renderDeliver();
    document.addEventListener('pns:location-changed', () => {
      const l = PNS.layout.loc.get();
      if (l) {
        setVal('t-city', l.district);
        setVal('t-addr', l.addr);
      }
      renderDeliver();
    });

    const user = await (PNS.layout?.me ? PNS.layout.me() : null);
    if (user) {
      setVal('t-name', user.name);
      setVal('t-email', user.email);
      setVal('t-phone', user.phone);
      if (user.address) setVal('t-addr', user.address);
      if (user.district) setVal('t-city', user.district);
    }
    snapshot();
  })();

  /* ---------- 5. /api/cart 双保险（契约 §5.2） ---------- */
  (async () => {
    try {
      const res = await fetch('/api/cart', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const server = await res.json();
      if (!server || typeof server.total !== 'number') return;
      if (server.order_number && server.order_number !== window.__BP_CART__.order_number) {
        window.__BP_CART__.order_number = server.order_number;
        setText('pns-order-number', '單號 ' + server.order_number);
      }
      if (server.items && server.items.length && server.total > 0) {
        window.__BP_CART__.items = server.items;
        window.__BP_CART__.total = server.total;
        window.__BP_CART__.total_amount = server.total_amount;
        window.__BP_CART__.currency = server.currency;
        const el = document.getElementById('bp-total');
        if (el) {
          el.textContent = server.total_amount;
          el.dataset.amount = String(server.total);
          el.dataset.currency = server.currency;
        }
      }
      window.dispatchEvent(new CustomEvent('bp:cart-ready', { detail: window.__BP_CART__ }));
    } catch (e) {
      /* 静默：前端数据足够 */
    }
  })();

  /* ---------- 6. 旁听 connector 事件 ---------- */
  window.addEventListener('bp:submitted', (e) => {
    const detail = e.detail || {};
    const order = {
      order_number: detail.order_number || window.__BP_CART__.order_number,
      total: typeof detail.amount === 'number' ? detail.amount : window.__BP_CART__.total,
      items: itemsWithIds,
    };
    snapshot();
    try {
      const list = JSON.parse(localStorage.getItem('pns_orders') || '[]');
      const arr = Array.isArray(list) ? list : [];
      if (!arr.some((o) => o.order_number === order.order_number)) {
        arr.unshift({ order_number: order.order_number, at: Date.now(), total: order.total, items: itemsWithIds });
        localStorage.setItem('pns_orders', JSON.stringify(arr.slice(0, 30)));
      }
    } catch (err) {}
    // 订单已提交：清空购物车（Purchase 已在验证屏弹出时打过，这里不再打点）
    try {
      PNS.cart.clear();
    } catch (err) {}
  });

  window.addEventListener('bp:submit-failed', () => {
    snapshot();
  });

  /* ---------- 7. 守卫期：按钮必须保持可点、不被禁用（契约 §6.3） ---------- */
  const ensureButtonUsable = () => {
    const btn = document.getElementById('bp-submit');
    if (!btn) return;
    if (btn.disabled) btn.disabled = false;
    btn.style.pointerEvents = '';
  };
  ensureButtonUsable();
  window.addEventListener('bp:awaiting-panel', ensureButtonUsable);
})();
