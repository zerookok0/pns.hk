/* 成功页 /order/<order_number>：不跳转，直接 200 渲染（由 functions/order 提供 HTML） */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-order-root');
  if (!root) return;

  const path = location.pathname;
  const fromPath = decodeURIComponent(path.replace(/^\/order\/?/, '')) || '';
  let snap = null;
  try {
    snap = JSON.parse(sessionStorage.getItem('pns_last_order') || 'null');
  } catch (e) {}

  const orderNo = fromPath || (snap && snap.order_number) || PNS.cookie('pns_ord') || '—';
  const items = (snap && snap.items) || [];
  const total = (snap && snap.total) || 0;

  root.innerHTML = `
<div class="pns-panel" style="max-width:820px;margin:0 auto;text-align:center;padding:38px 26px">
  <div style="width:74px;height:74px;border-radius:50%;background:#e7f7ee;color:#128a4b;display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M4 12.5l5 5L20 6.5"/></svg>
  </div>
  <h1 style="font-size:24px;font-weight:900">訂單已確認</h1>
  <p style="color:#4a5262;font-size:14px;margin:10px 0 0">多謝惠顧！我們已收到你的訂單，稍後會以 SMS 及電郵通知送貨安排。</p>
  <div style="margin:18px auto 0;display:inline-flex;gap:10px;flex-wrap:wrap;justify-content:center">
    <span style="background:#ececf7;color:#292d84;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:700">單號 ${PNS.esc(orderNo)}</span>
    <span style="background:#fff8d6;color:#7a5b00;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:700">${
      snap && snap.currency === 'HKD' ? '已付 ' + PNS.money(total) : '金額以結賬頁為準'
    }</span>
  </div>

  ${
    items.length
      ? `<div style="margin-top:26px;text-align:left;border-top:1px solid #eef0f5;padding-top:18px">
          <h2 style="font-size:15px;font-weight:900;margin-bottom:10px">訂單內容</h2>
          ${items
            .map(
              (it) =>
                `<div class="pns-order-line"><span>${PNS.esc(it.name)} × ${it.qty}</span><b>${PNS.money(
                  it.price * it.qty
                )}</b></div>`
            )
            .join('')}
          <div class="pns-order-line" style="border-top:1px dashed #e4e7ee;margin-top:8px;padding-top:10px;font-size:14px">
            <span><b>合計</b></span><b style="color:#e2231a;font-size:17px">${PNS.money(total)}</b>
          </div>
        </div>`
      : ''
  }

  <div style="margin-top:26px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
    <a class="pns-btn" href="/catalog">繼續購物</a>
    <a class="pns-btn ghost" href="/account">查看我的訂單</a>
  </div>

  <p style="margin-top:22px;font-size:12px;color:#7b8496">
    送貨時段：今日 16:00 前確認的訂單即日送達；門市自取訂單 2 小時後可到店取貨。<br>
    如需更改訂單，請於送貨前致電 +852 2606 8899。
  </p>
</div>`;
})();
