/* 购物车 /cart */
(function () {
  const PNS = window.PNS;
  const CFG = window.PNS_CONFIG || {};
  const root = document.getElementById('pns-cart-root');
  if (!root) return;

  const ship = () => {
    const s = CFG.ship || {};
    const free = Number(s.freeThreshold) || 39900;
    const fee = Number(s.fee) || 4000;
    const mode = (PNS.cookie('pns_shipmode') || 'delivery') === 'pickup' ? 'pickup' : 'delivery';
    const sub = PNS.cart.subtotal();
    const shipping = mode === 'pickup' || sub === 0 || sub >= free ? 0 : fee;
    return { free, fee, mode, sub, shipping, freeLeft: Math.max(0, free - sub) };
  };

  const paint = () => {
    const items = PNS.cart.read();
    const listTotal = PNS.cart.listTotal();
    const { sub, shipping, free, freeLeft, mode } = ship();
    const total = sub + shipping;

    if (!items.length) {
      root.innerHTML = `<div class="pns-empty" style="background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(23,28,48,.06)">
        <h2>購物車未有貨品</h2>
        <p>全站 5 折 · 買滿 HK$399 免運費</p>
        <p style="margin-top:18px"><a class="pns-btn" href="/catalog">開始選購</a></p>
      </div>`;
      PNS.syncCartBadge();
      return;
    }

    root.innerHTML = `
<div class="pns-cart-layout">
  <div class="pns-cart-list">
    <div class="pns-cart-head">
      <span>共 ${items.reduce((n, it) => n + it.qty, 0)} 件貨品</span>
      <button class="pns-linklike" id="pns-cart-clear" style="margin-left:auto;border:0;background:none;color:#7b8496;text-decoration:underline;font-size:12.5px">清空購物車</button>
    </div>
    ${items
      .map(
        (it) => `<div class="pns-cart-item" data-id="${it.id}">
      <a href="/product?id=${it.id}"><img src="${it.image}" alt="${PNS.esc(it.name)}" loading="lazy"></a>
      <div>
        <span class="c-brand">${PNS.esc(it.brand)}</span>
        <h3><a href="/product?id=${it.id}">${PNS.esc(it.name)}</a></h3>
        <div style="display:flex;align-items:baseline;gap:8px;margin-top:6px">
          <span class="c-price">${PNS.money(it.price)}</span>
          <span class="c-list">${PNS.money(it.list || it.price * 2)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:12px;margin-top:10px">
          <span class="pns-qty">
            <button type="button" data-dec="${it.id}" aria-label="減少">−</button>
            <input type="text" inputmode="numeric" value="${it.qty}" data-qty="${it.id}" aria-label="數量">
            <button type="button" data-inc="${it.id}" aria-label="增加">+</button>
          </span>
          <span style="font-size:12px;color:#7b8496">小計 ${PNS.money(it.price * it.qty)}</span>
        </div>
      </div>
      <div class="c-right">
        <b style="font-size:15px">${PNS.money(it.price * it.qty)}</b>
        <button class="c-del" data-del="${it.id}">移除</button>
      </div>
    </div>`
      )
      .join('')}
  </div>

  <aside class="pns-sum">
    <h2>訂單摘要</h2>
    <div class="pns-radio-row" style="margin:0 0 14px">
      <label class="pns-radio ${mode === 'delivery' ? 'on' : ''}" data-mode="delivery">
        <input type="radio" name="shipmode" ${mode === 'delivery' ? 'checked' : ''} style="margin-top:3px">
        <span style="flex:1"><b>送貨上門</b><span>即日 / 次日送達</span></span>
      </label>
      <label class="pns-radio ${mode === 'pickup' ? 'on' : ''}" data-mode="pickup">
        <input type="radio" name="shipmode" ${mode === 'pickup' ? 'checked' : ''} style="margin-top:3px">
        <span style="flex:1"><b>門市自取</b><span>2 小時後可取 · 免運</span></span>
      </label>
    </div>
    <div class="pns-sum-row"><span>原價合計</span><span style="text-decoration:line-through">${PNS.money(listTotal)}</span></div>
    <div class="pns-sum-row"><span>5 折優惠</span><span style="color:#e2231a">-${PNS.money(listTotal - sub)}</span></div>
    <div class="pns-sum-row"><span>小計</span><span>${PNS.money(sub)}</span></div>
    <div class="pns-sum-row"><span>運費${mode === 'pickup' ? '（自取）' : ''}</span><span>${
      shipping === 0 ? '免運費' : PNS.money(shipping)
    }</span></div>
    ${
      mode === 'delivery' && freeLeft > 0
        ? `<div class="pns-stock" style="margin:8px 0 0"><span>再買 ${PNS.money(freeLeft)} 免運費</span>
             <span class="pns-bar"><i style="width:${Math.min(100, Math.round((sub / free) * 100))}%"></i></span></div>`
        : ''
    }
    <div class="pns-sum-row total"><span>應付總額</span><span>${PNS.money(total)}</span></div>
    <a class="pns-btn block red" href="/checkout" id="pns-goto-checkout">去結賬</a>
    <a class="pns-btn block ghost" href="/catalog" style="margin-top:10px">繼續購物</a>
    <div class="pns-secure">🔒 結賬採用加密傳輸，支援 Visa / Mastercard / JCB / AMEX</div>
  </aside>
</div>`;

    bind(items);
    PNS.syncCartBadge();

    // 進結賬 = InitiateCheckout（只打一次）
    const go = document.getElementById('pns-goto-checkout');
    if (go) go.addEventListener('click', () => {
      try {
        PNS.pixel && PNS.pixel.initiateCheckout && PNS.pixel.initiateCheckout(items, total);
      } catch (e) {}
    });
  };

  const bind = (items) => {
    root.querySelectorAll('[data-inc]').forEach((b) => {
      b.onclick = () => {
        const it = items.find((x) => x.id === b.dataset.inc);
        PNS.cart.setQty(b.dataset.inc, (it ? it.qty : 1) + 1);
        paint();
      };
    });
    root.querySelectorAll('[data-dec]').forEach((b) => {
      b.onclick = () => {
        const it = items.find((x) => x.id === b.dataset.dec);
        PNS.cart.setQty(b.dataset.dec, (it ? it.qty : 1) - 1);
        paint();
      };
    });
    root.querySelectorAll('[data-qty]').forEach((inp) => {
      inp.addEventListener('change', () => {
        PNS.cart.setQty(inp.dataset.qty, Number(String(inp.value).replace(/\D/g, '')) || 1);
        paint();
      });
    });
    root.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        PNS.cart.remove(b.dataset.del);
        PNS.toast('已移除貨品');
        paint();
      };
    });
    const clear = document.getElementById('pns-cart-clear');
    if (clear)
      clear.onclick = () => {
        PNS.cart.clear();
        paint();
      };
    root.querySelectorAll('[data-mode]').forEach((label) => {
      label.onclick = () => {
        PNS.cookie('pns_shipmode', label.dataset.mode, 30);
        paint();
      };
    });
  };

  document.addEventListener('pns:cart-changed', () => {
    if (!document.querySelector('.pns-cart-layout') && PNS.cart.count() > 0) paint();
  });

  paint();
})();
