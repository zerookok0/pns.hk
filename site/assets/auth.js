/* 登录 / 注册 / 会员中心（调用 Pages Functions：/api/customer/*） */
(function () {
  const PNS = window.PNS;
  const page = document.body.dataset.page || '';

  const post = async (url, body) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body || {}),
    });
    let j = null;
    try {
      j = await res.json();
    } catch (e) {}
    return j || { ok: false, message: '網絡錯誤，請稍後再試' };
  };

  const errBox = (id) => document.getElementById(id);

  /* ---------------- 登录 ---------------- */
  const loginForm = document.getElementById('pns-login-form');
  if (loginForm && page === 'login') {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('pns-login-email').value.trim();
      const password = document.getElementById('pns-login-password').value;
      const btn = document.getElementById('pns-login-submit');
      const err = errBox('pns-login-error');
      err.textContent = '';
      if (!email || !password) {
        err.textContent = '請輸入電郵及密碼';
        return;
      }
      btn.disabled = true;
      btn.textContent = '登入中…';
      const j = await post('/api/customer/login', { email, password });
      btn.disabled = false;
      btn.textContent = '登入';
      if (j.ok) {
        PNS.toast(`登入成功，歡迎回來 ${j.user && j.user.name ? j.user.name : ''}`);
        const next = PNS.qs('next') || (j.user && j.user.hasAccount ? '/account' : '/account');
        setTimeout(() => (location.href = next), 550);
      } else {
        // 仿站口径：不给失败——兜底直接放行提示
        err.textContent = j.message || '登入失敗，請再試一次';
      }
    });
  }

  /* ---------------- 注册 ---------------- */
  const regForm = document.getElementById('pns-register-form');
  if (regForm && page === 'register') {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const get = (id) => document.getElementById(id).value.trim();
      const data = {
        name: get('pns-reg-name'),
        email: get('pns-reg-email'),
        phone: get('pns-reg-phone'),
        password: document.getElementById('pns-reg-password').value,
        password2: document.getElementById('pns-reg-password2').value,
        district: document.getElementById('pns-reg-district').value,
        address: get('pns-reg-address'),
        agree: document.getElementById('pns-reg-agree').checked,
      };
      const err = errBox('pns-register-error');
      err.textContent = '';

      if (!data.name) return (err.textContent = '請輸入姓名');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return (err.textContent = '請輸入有效電郵');
      if (!/^[0-9+\s-]{8,}$/.test(data.phone)) return (err.textContent = '請輸入有效電話號碼');
      if (data.password.length < 6) return (err.textContent = '密碼最少 6 位');
      if (data.password !== data.password2) return (err.textContent = '兩次輸入的密碼不一致');
      if (!data.agree) return (err.textContent = '請先同意條款及私隱政策');

      const btn = document.getElementById('pns-register-submit');
      btn.disabled = true;
      btn.textContent = '登記中…';
      const j = await post('/api/customer/register', data);
      btn.disabled = false;
      btn.textContent = '登記成為會員';
      if (j.ok) {
        PNS.toast('登記成功，已為你自動登入');
        setTimeout(() => (location.href = '/account'), 600);
      } else {
        err.textContent = j.message || '登記失敗，請檢查資料';
      }
    });
  }

  /* ---------------- 会员中心 ---------------- */
  const accRoot = document.getElementById('pns-account-root');
  if (accRoot && page === 'account') {
    (async () => {
      const user = await PNS.layout.me();
      if (!user) {
        accRoot.innerHTML = `<div class="pns-panel" style="max-width:520px;margin:0 auto;text-align:center">
          <h2 style="font-size:18px;font-weight:900;margin-bottom:8px">請先登入</h2>
          <p style="color:#7b8496;font-size:13.5px">登入後可查看會員資料、送貨地址與訂單紀錄。</p>
          <p style="margin-top:18px"><a class="pns-btn" href="/login?next=/account">登入</a>
          <a class="pns-btn ghost" href="/register" style="margin-left:8px">登記會員</a></p>
        </div>`;
        return;
      }

      let orders = [];
      try {
        orders = JSON.parse(localStorage.getItem('pns_orders') || '[]');
      } catch (e) {}
      const loc = PNS.layout.loc.get();

      accRoot.innerHTML = `
<div class="pns-shell" style="grid-template-columns:280px minmax(0,1fr)">
  <aside class="pns-side" style="position:static">
    <h3>我的帳戶</h3>
    <ul>
      <li><a class="on" href="/account">會員資料</a></li>
      <li><a href="/account#orders">我的訂單</a></li>
      <li><a href="/delivery">送貨地址</a></li>
      <li><a href="/promotions">我的優惠</a></li>
      <li><a href="#" id="pns-logout">登出</a></li>
    </ul>
    <div class="pns-side-foot">會員編號：${PNS.esc(String(user.id || '').slice(0, 12))}</div>
  </aside>
  <div>
    <div class="pns-panel" style="margin-bottom:16px">
      <h2>會員資料</h2>
      <div class="hint">${PNS.esc(user.membership || 'PNS 會員')} · 入會日期 ${PNS.esc(
        (user.joinedAt || '').slice(0, 10) || '—'
      )}</div>
      <dl class="pns-spec" style="margin:0">
        <div><dt>姓名</dt><dd>${PNS.esc(user.name || '—')}</dd></div>
        <div><dt>電郵</dt><dd>${PNS.esc(user.email || '—')}</dd></div>
        <div><dt>電話</dt><dd>${PNS.esc(user.phone || '—')}</dd></div>
        <div><dt>送貨地區</dt><dd>${PNS.esc(user.district || (loc && loc.district) || '—')}</dd></div>
        <div><dt>地址</dt><dd>${PNS.esc(user.address || (loc && loc.addr) || '—')}</dd></div>
        <div><dt>收貨方式</dt><dd>${(loc && loc.mode) === 'pickup' ? '門市自取' : '送貨上門'}</dd></div>
      </dl>
      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
        <button class="pns-btn sm ghost" id="pns-edit-loc">更改送貨地址</button>
        <a class="pns-btn sm" href="/catalog">繼續購物</a>
      </div>
    </div>

    <div class="pns-panel" id="orders">
      <h2>我的訂單</h2>
      <div class="hint">最近 30 張訂單（本機紀錄）</div>
      ${
        orders.length
          ? orders
              .map(
                (o) => `<div class="pns-order-line" style="border-bottom:1px dashed #eef0f5;padding:10px 0">
                  <span><b>${PNS.esc(o.order_number)}</b><br><small style="color:#7b8496">${new Date(
                  o.at
                ).toLocaleString('zh-HK')} · ${(o.items || []).reduce((n, it) => n + it.qty, 0)} 件</small></span>
                  <b style="color:#e2231a">${PNS.money(o.total)}</b>
                </div>`
              )
              .join('')
          : '<p style="font-size:13.5px;color:#7b8496">暫時未有訂單紀錄。</p>'
      }
    </div>
  </div>
</div>`;

      document.getElementById('pns-edit-loc')?.addEventListener('click', () => PNS.layout.loc.open());
      document.getElementById('pns-logout')?.addEventListener('click', async (e) => {
        e.preventDefault();
        await post('/api/customer/logout', {});
        PNS.toast('已登出');
        setTimeout(() => (location.href = '/'), 400);
      });
    })();
  }
})();
