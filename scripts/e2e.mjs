#!/usr/bin/env node
/**
 * 端到端（真浏览器）：
 *   npm run build && node scripts/serve.mjs 4180
 *   node scripts/e2e.mjs [baseUrl]
 *
 * 覆盖：进场弹窗 → 首页 → 类目 → 商品 → 加购 → 购物车 → 结账 →
 *       点提交后的「守衛模式」（不跳转 / 不禁用 / 站点不自己 POST）→
 *       Purchase 只在验证屏弹起时回传一次（带 eventID 去重）→
 *       注册 → 老用户直接登录 → 会员中心 → 订单成功页 → 移动端适配
 */
import { openBrowser } from './browser.mjs';
import { PID, PNAME, PPRICE, PLIST } from './_sample.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4180';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TEST_PIXEL = '112233445566778'; // 仅本地自动化使用（生产用 config.js 里的 fbPixelId）

let pass = 0;
const fails = [];
const ok = (cond, name, extra) => {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fails.push(extra ? `${name} → ${extra}` : name);
    console.log(`  ✗ ${name} ${extra ? '→ ' + extra : ''}`);
  }
};

const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));

const main = async () => {
  const b = await openBrowser({ width: 1440, height: 900 });

  /* ---------- 0. 注入测试像素 ID ---------- */
  await b.goto(BASE + '/', 1200);
  await b.eval(`localStorage.setItem('pns_px_testid', ${JSON.stringify(TEST_PIXEL)}); return 1;`);

  /* ---------- 1. 首页 + 进场弹窗 ---------- */
  console.log('\n[1] 首页與進場彈窗');
  await b.goto(BASE + '/', 2400);
  const promo = await b.eval(`
    const card = document.querySelector('.pns-promo');
    const clock = document.getElementById('pns-clock');
    const cta = document.querySelector('.pns-promo-cta');
    const r = card ? card.getBoundingClientRect() : null;
    return {
      shown: !!card,
      clock: clock ? clock.textContent : null,
      cta: cta ? cta.textContent.trim() : null,
      inView: r ? r.height <= innerHeight + 1 : false,
      trust: document.querySelectorAll('.pns-promo-trust span').length,
      pixel: PNS.pixel.id,
    };`);
  ok(promo.shown, '進站彈窗自動彈出');
  ok(/^\d{2}:\d{2}:\d{2}$/.test(promo.clock || ''), '彈窗有 1 小時倒計時', promo.clock);
  ok(promo.trust >= 3, '彈窗賣點至少 3 條', String(promo.trust));
  ok((promo.cta || '').length >= 2, '彈窗 CTA 文案存在', promo.cta);
  ok(
    promo.pixel === TEST_PIXEL || /^\d{15,16}$/.test(promo.pixel || ''),
    '像素 ID 已載入（' + (promo.pixel === TEST_PIXEL ? '測試用' : '正式 ' + promo.pixel) + '）',
    promo.pixel
  );

  const t1 = promo.clock;
  await sleep(1400);
  const t2 = await b.eval(`return document.getElementById('pns-clock').textContent;`);
  ok(t1 !== t2, '倒計時在走', `${t1} → ${t2}`);

  await b.eval(`document.getElementById('pns-promo-dismiss').click(); return 1;`);
  await sleep(300);
  ok(await b.eval(`return !document.querySelector('.pns-promo');`), '可關閉彈窗');
  ok(await b.eval(`return !!localStorage.getItem('pns_promo_closed');`), '關閉後記錄 ttl（6 小時不再彈）');

  /* ---------- 2. 导航 / 类目 ---------- */
  console.log('\n[2] 導航與類目頁');
  const navOk = await b.eval(`
    const links = [...document.querySelectorAll('.pns-navigation-bar-container a')].map(a=>a.getAttribute('href'));
    return {
      n: links.length,
      hasCat: links.some(h=>h&&h.startsWith('/c/')),
      hasSearch: !!document.querySelector('#pns-search-input'),
      hasCart: !!document.querySelector('#pns-src-cart'),
      hasLogo: !!document.querySelector('#cx-header img[src*="logo"]'),
    };`);
  ok(navOk.n >= 8, '頂部導航（原站二級分類條）', String(navOk.n));
  ok(navOk.hasCat && navOk.hasSearch && navOk.hasCart && navOk.hasLogo, '導航含類目 / 搜索框 / 購物車 / logo');

  await b.goto(BASE + '/c/04010000', 1800);
  const cat = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const cards = [...document.querySelectorAll('#pns-cat-grid .pns-card')];
    return {
      title: (document.getElementById('pns-cat-title')||{}).textContent,
      count: cards.length,
      side: document.querySelectorAll('#pns-side-list > li').length,
      half: cards.every(c=>{
        const el=c.querySelector('.currentPrice')||c.querySelector('.pns-price');
        return el && Number(el.textContent.replace(/[^\\d.]/g,'')) > 0;
      }),
    };`);
  ok(/飲品/.test(cat.title || ''), '類目頁標題正確', cat.title);
  ok(cat.count === 24, '類目頁首屏 24 個商品', String(cat.count));
  ok(cat.side === 5, '左側分類欄 5 個一級類目', String(cat.side));
  ok(cat.half, '類目頁所有卡片都有正常售價');

  /* ---------- 3. 商品页 ---------- */
  console.log('\n[3] 商品詳情頁');
  await b.goto(BASE + '/product?id=' + PID, 2000);
  const pdp = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const now=(document.querySelector('.pns-pdp-price .now')||{}).textContent||'';
    const was=(document.querySelector('.pns-pdp-price .was')||{}).textContent||'';
    return {
      title: (document.querySelector('.pns-pdp-info h1')||{}).textContent,
      now, was,
      stars: document.querySelectorAll('.pns-pdp-info .pns-stars svg').length,
      reviews: document.querySelectorAll('.pns-review').length,
      tabs: document.querySelectorAll('.pns-tabs button').length,
      related: document.querySelectorAll('.pns-rail .pns-card').length,
      bar: document.querySelectorAll('.pns-pdp-info .pns-bar').length,
      log: PNS.pixel.log.map(x=>x.name),
    };`);
  ok((pdp.title || '').trim() === PNAME, '商品標題正確', `${pdp.title} ⇄ ${PNAME}`);
  ok(num(pdp.now) > 0, '詳情頁售價正常顯示（原站價）', `${pdp.now}`);
  ok(pdp.stars >= 4, '星級評分渲染', String(pdp.stars));
  /* 评价区不再展示编造内容：只校验「有真实数据时渲染真实分布 / 无数据时给出说明」 */
  const rv = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const tab = document.querySelector('[data-tab="review"]');
    if (tab) tab.click();
    await new Promise(r => setTimeout(r, 700));
    const pane = document.querySelector('[data-pane="review"]');
    return {
      tab: tab ? tab.textContent.trim() : '',
      distBars: document.querySelectorAll('[data-pane="review"] .pns-rating-dist .r').length,
      note: !!document.querySelector('.pns-review-note'),
      fakeItems: document.querySelectorAll('[data-pane="review"] .pns-review').length,
      text: pane ? pane.innerText.replace(/\\n+/g, ' ') : '',
    };`);
  ok(
    rv.distBars > 0 || rv.note,
    '評價區顯示真實星級分佈或明確說明',
    `${rv.tab} | dist=${rv.distBars} note=${rv.note}`
  );
  ok(rv.fakeItems === 0 || rv.distBars > 0, '未展示編造評價內容', `items=${rv.fakeItems}`);
  ok(pdp.tabs === 3, '三個 tab（詳情 / 規格 / 評價）', String(pdp.tabs));
  ok(pdp.related >= 8, '相關推薦渲染', String(pdp.related));
  ok(pdp.bar >= 1, '庫存 / 活動進度條存在');
  ok(pdp.log.includes('ViewContent'), 'ViewContent 已打', JSON.stringify(pdp.log));

  /* ---------- 4. 加购 → 购物车 ---------- */
  console.log('\n[4] 加購與購物車');
  await b.eval(`
    localStorage.removeItem('pns_cart'); localStorage.removeItem('pns_orders');
    document.cookie='pns_cart=; Max-Age=0; path=/'; return 1;`);
  await b.goto(BASE + '/product?id=' + PID, 1800);
  await b.eval(`document.getElementById('pns-qty-plus').click(); document.getElementById('pns-add').click(); return 1;`);
  await sleep(500);
  const added = await b.eval(`
    const c = JSON.parse(localStorage.getItem('pns_cart')||'[]');
    const badge = (document.querySelector('[data-pns-cart-count]')||{}).textContent;
    return { n:c.length, qty:c[0]&&c[0].qty, badge, log: PNS.pixel.log.map(x=>x.name) };`);
  ok(added.n === 1 && added.qty === 2, '加購 2 件成功', JSON.stringify({ n: added.n, qty: added.qty }));
  ok(String(added.badge) === '2', '頁頭購物車角標 = 2', String(added.badge));
  ok(added.log.includes('AddToCart'), 'AddToCart 已打', JSON.stringify(added.log));

  await b.goto(BASE + '/cart', 1600);
  const cart = await b.eval(`
    const total = (document.querySelector('.pns-sum-row.total span:last-child')||{}).textContent;
    return { items: document.querySelectorAll('.pns-cart-item').length, total, hasCheckout: !!document.getElementById('pns-goto-checkout') };`);
  ok(cart.items === 1, '購物車 1 行商品');
  ok(/\$/.test(cart.total || ''), '購物車顯示應付總額', cart.total);
  ok(cart.hasCheckout, '購物車有「去結賬」');

  await b.eval(`document.querySelector('[data-inc]').click(); return 1;`);
  await sleep(350);
  const q = await b.eval(`return (JSON.parse(localStorage.getItem('pns_cart')||'[]')[0]||{}).qty;`);
  ok(q === 3, '購物車可增加數量', String(q));

  /* ---------- 5. 结账页（守衛模式） ---------- */
  console.log('\n[5] 結賬頁與守衛模式');
  const since = b.eventCount;
  await b.goto(BASE + '/checkout?utm_source=fb&adset_id=998877&fbclid=IwAR-test', 2400);
  const co = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const t = document.getElementById('bp-total');
    const c = window.__BP_CART__;
    return {
      cards: document.querySelectorAll('#bp-card-number,#bp-card-expiry,#bp-card-cvc').length,
      total: t.textContent, amount: t.dataset.amount, currency: t.dataset.currency,
      same: t.textContent === c.total_amount && Number(t.dataset.amount) === c.total,
      items: c.items.length, order: c.order_number, locale: c.locale,
      utm: JSON.parse(sessionStorage.getItem('bp_utm')||'{}'),
      overflow: document.documentElement.scrollWidth <= innerWidth + 1,
    };`);
  ok(co.cards === 3, '三個卡欄位存在', String(co.cards));
  ok(co.same, '#bp-total 與 __BP_CART__ 三處同源', JSON.stringify({ total: co.total, amount: co.amount }));

  /* 结账按钮上的金额必须与应付总额一致（曾出现 connector 用骨架 0 渲染按钮导致 HK$0.00） */
  const sb = await b.eval(`
    const num = (x) => ((String(x).match(/[\\d,]+\\.\\d{2}/) || [''])[0]);
    const t = document.getElementById('bp-total');
    const btn = document.getElementById('bp-submit');
    return { total: num(t && t.textContent), btn: num(btn && btn.textContent), btnText: (btn && btn.textContent || '').trim() };`);
  ok(sb.total && sb.total === sb.btn, '結賬按鈕金額與應付總額一致', `${sb.btnText}（total ${sb.total}）`);
  ok(co.currency === 'HKD', '貨幣 HKD', co.currency);
  ok(/^PNS-\d{8}-/.test(co.order || ''), '單號格式正確', co.order);
  ok(co.locale === 'zh-HK', 'locale = zh-HK', co.locale);
  ok(co.utm.adset_id === '998877' && co.utm.fbclid === 'IwAR-test', 'UTM / fbclid 落 sessionStorage', JSON.stringify(co.utm));
  ok(co.overflow, '結賬頁 1440 寬無橫向溢出');

  await b.eval(`
    const set=(id,v)=>{const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
    set('t-name','陳大文'); set('t-email','taiman@example.com'); set('t-phone','91234567');
    set('t-addr','太古城高山台 5 座 12 樓 A 室'); set('t-city','東區'); set('t-zip','000000');
    set('bp-card-number','4111111111111111'); set('bp-card-expiry','12/29'); set('bp-card-cvc','123');
    return 1;`);

  await b.eval(`document.getElementById('bp-submit').click(); return 1;`);
  await sleep(3000);

  const guard = await b.eval(`
    const btn = document.getElementById('bp-submit');
    const c = JSON.parse(localStorage.getItem('pns_cart')||'[]');
    btn.focus();
    return {
      path: location.pathname,
      busy: btn.getAttribute('aria-busy'),
      disabled: btn.disabled,
      focused: document.activeElement === btn,
      cardVal: document.getElementById('bp-card-number').value,
      cartStill: c.length,
      purchaseFired: PNS.pixel.state().fired,
      order: (window.__BP_CART__||{}).order_number,
      error: document.getElementById('bp-error').textContent,
    };`);
  ok(guard.path === '/checkout', '點擊後不跳轉（仍在結賬頁）', guard.path);
  ok(guard.disabled === false, '等待期間按鈕不被禁用');
  ok(guard.focused, '等待期間按鈕仍可聚焦');
  ok(guard.cardVal.replace(/\s/g, '') === '4111111111111111', '等待期間不清空表單', guard.cardVal);
  ok(guard.cartStill > 0, '面板未放行時購物車不清空');
  ok(guard.purchaseFired === false, '驗證屏未彈起前不打 Purchase');

  const reqs = b.requests(since).filter((r) => r.url.includes('/api/checkout'));
  ok(reqs.length === 0, '站點側沒有自己 POST /api/checkout', JSON.stringify(reqs.slice(0, 2)));

  /* ---------- 6. 像素：验证屏弹起 → Purchase 一次 ---------- */
  console.log('\n[6] Facebook 標準事件');
  const px = await b.eval(`
    return { log: PNS.pixel.log.map(x=>x.name), id: PNS.pixel.id, hasFbq: typeof window.fbq };`);
  ok(px.log.includes('PageView'), 'PageView 已打', JSON.stringify(px.log));
  ok(px.log.includes('InitiateCheckout'), 'InitiateCheckout 已打');

  const fireOnce = await b.eval(`
    window.dispatchEvent(new CustomEvent('bp:modal-open', { detail: {} }));
    await new Promise(r=>setTimeout(r,400));
    const s1 = PNS.pixel.state();
    window.dispatchEvent(new CustomEvent('bp:modal-open', { detail: {} }));
    await new Promise(r=>setTimeout(r,400));
    const s2 = PNS.pixel.state();
    const logs = PNS.pixel.log.filter(x=>x.name==='Purchase');
    return {
      fired1: s1.fired, eventId1: s1.eventId,
      why2: s2.last && s2.last.why,
      purchaseLogs: logs.length,
      params: logs[0] ? logs[0].params : null,
    };`);
  ok(fireOnce.fired1 === true, '驗證屏彈起時回傳 Purchase', JSON.stringify({ fired: fireOnce.fired1, why: fireOnce.why2 }));
  ok(!!fireOnce.eventId1, 'Purchase 帶 eventID');
  ok(fireOnce.why2 === 'already-fired-this-page', '同頁面重複彈起不重複計數', String(fireOnce.why2));
  ok(fireOnce.purchaseLogs === 1, 'Purchase 只記一次', String(fireOnce.purchaseLogs));
  ok(
    fireOnce.params && fireOnce.params.currency === 'HKD' && typeof fireOnce.params.value === 'number' && fireOnce.params.content_ids.length > 0,
    'Purchase 參數完整（value / currency / content_ids）',
    JSON.stringify(fireOnce.params && { value: fireOnce.params.value, currency: fireOnce.params.currency, ids: fireOnce.params.content_ids })
  );

  /* ---------- 7. 注册 / 登录 / 订单页 ---------- */
  console.log('\n[7] 會員與訂單');
  await b.goto(BASE + '/register', 1600);
  await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const set=(id,v)=>{const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
    set('pns-reg-name','李小明'); set('pns-reg-email','ming.'+Date.now()+'@example.com');
    set('pns-reg-phone','98765432'); set('pns-reg-password','secret1'); set('pns-reg-password2','secret1');
    set('pns-reg-address','沙田第一城 12 座'); document.getElementById('pns-reg-agree').checked=true;
    document.getElementById('pns-register-submit').click(); return 1;`);
  await sleep(1800);
  const reg = await b.eval(`
    const me = await fetch('/api/customer/me',{credentials:'same-origin'}).then(r=>r.json());
    return { user:!!me.user, name: me.user && me.user.name };`);
  ok(reg.user && reg.name === '李小明', '註冊成功並建立會話', JSON.stringify(reg));

  await b.goto(BASE + '/account', 1800);
  const acc = await b.eval(`
    const txt=(document.getElementById('pns-account-root')||{}).textContent||'';
    return { showsName: txt.includes('李小明'), showsEmail: /@example\\.com/.test(txt), hasLogout: !!document.getElementById('pns-logout') };`);
  ok(acc.showsName && acc.showsEmail && acc.hasLogout, '會員中心顯示資料與退出', JSON.stringify(acc));

  await b.eval(`await fetch('/api/customer/logout',{method:'POST'}); return 1;`);
  await b.goto(BASE + '/login', 1500);
  await b.eval(`
    const set=(id,v)=>{const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
    set('pns-login-email','existing.user@example.com'); set('pns-login-password','any-password');
    document.getElementById('pns-login-submit').click(); return 1;`);
  await sleep(1800);
  const login = await b.eval(`
    const me = await fetch('/api/customer/me',{credentials:'same-origin'}).then(r=>r.json());
    return { user:!!me.user, email: me.user && me.user.email };`);
  ok(login.user === true, '老用戶任意密碼直接登入成功（不驗證）', JSON.stringify(login));

  await b.eval(`
    sessionStorage.setItem('pns_last_order', JSON.stringify({
      order_number:'PNS-20261124-A1B2', name:'李小明', email:'ming@example.com',
      total: 7200, currency:'HKD',
      items:[{id:'${PID}',name:'${PNAME}',qty:3,price:${PPRICE}}], at: Date.now()
    })); return 1;`);
  await b.goto(BASE + '/order/PNS-20261124-A1B2', 1600);
  const ord = await b.eval(`
    const txt=(document.getElementById('pns-order-root')||{}).textContent||'';
    return { hasNo: txt.includes('PNS-20261124-A1B2'), hasTotal: txt.includes('72.00'), path: location.pathname };`);
  ok(ord.hasNo, '成功頁顯示單號');
  ok(ord.hasTotal, '成功頁顯示金額');
  ok(ord.path === '/order/PNS-20261124-A1B2', '成功頁 URL 不變（無跳轉）', ord.path);

  /* ---------- 8. 移动端 ---------- */
  console.log('\n[8] 移動端適配');
  await b.viewport(390, 844, false);
  for (const [name, p] of [
    ['首頁', '/'],
    ['類目', '/c/04010000'],
    ['商品', '/product?id=' + PID],
    ['購物車', '/cart'],
    ['結賬', '/checkout'],
  ]) {
    await b.goto(BASE + p, 1800);
    const m = await b.eval(`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, ok: document.documentElement.scrollWidth <= innerWidth + 1 };`);
    ok(m.ok, `移動端 ${name} 無橫向溢出`, `scrollW=${m.scrollW} innerW=${m.innerW}`);
  }

  const errs = b.consoleErrors(0);
  ok(errs.length === 0, '頁面無未捕獲異常', errs.slice(0, 3).join(' | '));

  await b.close();

  console.log(`\n[e2e] pass=${pass} fail=${fails.length}`);
  if (fails.length) {
    console.log('\n失敗項：');
    fails.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    process.exitCode = 1;
  }
};

main().catch((e) => {
  console.error('[e2e] 異常：', e.message);
  process.exit(1);
});
