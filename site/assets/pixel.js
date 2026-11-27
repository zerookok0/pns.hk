/* =============================================================================
 * Facebook 標準事件（站點側）
 * -----------------------------------------------------------------------------
 * 歸屬：站點打 PageView / ViewContent / AddToCart / InitiateCheckout / Purchase
 *       /bp/connector.js 只負責卡片採集、守衛模式與 3DS 驗證屏。
 *
 * Purchase 觸發點：**點「提交訂單」→ 驗證屏彈起那一刻**（connector 拋 bp:modal-open）
 *   同一頁面只打一次（內存鎖）；並按「指紋 + IP + 單號」按 24 小時去重。
 *
 * 調試：
 *   PNS.pixel.state()        {fired, key, eventId, last, record}
 *   PNS.pixel.key()          當前去重 key
 *   PNS.pixel.fingerprint()  指紋
 *   PNS.pixel.fire()         手動觸發（走完整去重）
 *   PNS.pixel.reset()        清掉去重記錄
 * ========================================================================== */
(function () {
  const CFG = window.PNS_CONFIG || {};
  /* 像素 ID：配置优先；本地/自动化测试可用 localStorage.pns_px_testid 覆盖 */
  let TEST_ID = '';
  try {
    TEST_ID = localStorage.getItem('pns_px_testid') || '';
  } catch (e) {}
  const PIXEL_ID = String(CFG.fbPixelId || TEST_ID || '').trim();
  const EVENTS = CFG.pixelEvents || {};
  const CURRENCY = CFG.currency || 'HKD';
  const DEDUPE_HOURS = Number(CFG.purchaseDedupeHours || 24);
  const LS_KEY = 'pns_px';
  const COOKIE_KEY = 'pns_px';

  const PNS = (window.PNS = window.PNS || {});
  const px = (PNS.pixel = PNS.pixel || {});
  px.id = PIXEL_ID;
  px.enabled = Boolean(PIXEL_ID);
  px.log = [];

  const STATE = (px._state = { fired: false, key: '', eventId: '', last: null });

  /* ---------------- 注入 fbevents.js ---------------- */
  if (PIXEL_ID) {
    /* eslint-disable */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = (f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      });
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL_ID);
  }

  const evKey = (name) =>
    ({
      PageView: 'pageView',
      ViewContent: 'viewContent',
      AddToCart: 'addToCart',
      InitiateCheckout: 'initiateCheckout',
      Purchase: 'purchase',
    })[name] || 'pageView';

  px.track = (name, params) => {
    const payload = Object.assign({}, params || {});
    if (typeof payload.value === 'number') payload.value = Number(payload.value.toFixed(2));
    px.log.push({ name, params: payload, at: Date.now() });
    if (!PIXEL_ID) return payload;
    if (EVENTS[evKey(name)] === false) return payload;
    try {
      window.fbq('track', name, payload);
    } catch (e) {}
    return payload;
  };

  const centsToUnits = (c) => Math.round(Number(c) || 0) / 100;

  /* ---------------- 工具 ---------------- */
  const fnv1a = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h.toString(36);
  };
  const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = (s) => {
    try {
      return decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/'))));
    } catch (e) {
      return '';
    }
  };
  const readCookie = (name) => {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? m[1] : '';
  };

  /* ---------------- 指紋 ---------------- */
  let fpCache = '';
  const canvasHash = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 220;
      c.height = 44;
      const ctx = c.getContext('2d');
      if (!ctx) return '';
      ctx.textBaseline = 'top';
      ctx.font = '15px Arial';
      ctx.fillStyle = '#292d84';
      ctx.fillRect(0, 0, 110, 22);
      ctx.fillStyle = '#e2231a';
      ctx.fillText('PNS HK 5折 超市', 3, 3);
      return c.toDataURL().slice(-64);
    } catch (e) {
      return '';
    }
  };
  const webglInfo = () => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return '';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    } catch (e) {
      return '';
    }
  };
  px.fingerprint = () => {
    if (fpCache) return fpCache;
    const n = navigator;
    const parts = [
      n.userAgent || '',
      n.language || '',
      (n.languages || []).join(','),
      String(-new Date().getTimezoneOffset()),
      [screen.width, screen.height, screen.colorDepth].join('x'),
      String(window.devicePixelRatio || 1),
      String(n.hardwareConcurrency || 0),
      n.platform || '',
      canvasHash(),
      webglInfo(),
    ];
    fpCache = fnv1a(parts.join('|'));
    return fpCache;
  };

  /* ---------------- IP（面板直連，拿不到就空） ---------------- */
  let ipPromise = null;
  px.ip = () => {
    if (ipPromise) return ipPromise;
    ipPromise = (async () => {
      try {
        const cached = sessionStorage.getItem('pns_px_ip');
        if (cached) return cached;
      } catch (e) {}
      const cfgHost = String(CFG.panelHost || '').trim();
      const host = (window.BP_CONFIG && window.BP_CONFIG.panel_host) || cfgHost;
      if (!host) return '';
      const http = host.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:').replace(/\/+$/, '');
      const ctl = new AbortController();
      const timer = setTimeout(
        () => ctl.abort(),
        Number((window.BP_CONFIG && window.BP_CONFIG.panel_direct_timeout) || 2500)
      );
      try {
        const res = await fetch(`${http}/api/UserEnvironmentDetection`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_agent: navigator.userAgent, referer: location.href }),
          signal: ctl.signal,
        });
        const j = await res.json().catch(() => null);
        const ip = (j && j.data && (j.data.user_ip || j.data.ip)) || '';
        if (ip) {
          try {
            sessionStorage.setItem('pns_px_ip', ip);
          } catch (e) {}
        }
        return ip;
      } catch (e) {
        return '';
      } finally {
        clearTimeout(timer);
      }
    })();
    return ipPromise;
  };

  /* ---------------- 去重記錄 ---------------- */
  const orderNumber = () => {
    try {
      return (window.__BP_CART__ && window.__BP_CART__.order_number) || '';
    } catch (e) {
      return '';
    }
  };

  px.key = async () => {
    const ip = await px.ip();
    return fnv1a(`${px.fingerprint()}|${ip}|${orderNumber()}`);
  };

  const readRecord = () => {
    let rec = null;
    try {
      rec = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    } catch (e) {}
    if (!rec) {
      const raw = readCookie(COOKIE_KEY);
      if (raw) {
        try {
          rec = JSON.parse(unb64url(raw));
        } catch (e) {}
      }
    }
    return rec && typeof rec.at === 'number' ? rec : null;
  };

  const writeRecord = (rec) => {
    const raw = JSON.stringify(rec);
    try {
      localStorage.setItem(LS_KEY, raw);
    } catch (e) {}
    try {
      const d = new Date();
      d.setTime(d.getTime() + DEDUPE_HOURS * 3600 * 1000);
      document.cookie = `${COOKIE_KEY}=${b64url(raw)}; expires=${d.toUTCString()}; path=/; SameSite=Lax`;
    } catch (e) {}
  };

  /* ---------------- Purchase ---------------- */
  const cartItems = () => {
    try {
      return (PNS.cart && PNS.cart.read()) || [];
    } catch (e) {
      return [];
    }
  };

  px.fire = async (reason) => {
    if (!PIXEL_ID) {
      const res = { ok: false, why: 'no-pixel-id' };
      STATE.last = res;
      return res;
    }
    if (EVENTS.purchase === false) {
      const res = { ok: false, why: 'disabled' };
      STATE.last = res;
      return res;
    }
    if (STATE.fired) {
      const res = { ok: false, why: 'already-fired-this-page', eventId: STATE.eventId };
      STATE.last = res;
      return res;
    }

    const key = await px.key();
    STATE.key = key;

    const rec = readRecord();
    if (rec && rec.key === key && Date.now() - rec.at < DEDUPE_HOURS * 3600 * 1000) {
      const res = { ok: false, why: 'dedupe', eventId: rec.eventId, key };
      STATE.last = res;
      px.log.push({ name: 'Purchase', params: { skipped: res.why }, at: Date.now() });
      return res;
    }

    const items = cartItems();
    const now = new Date();
    const dayTag = `${now.getUTCFullYear()}${now.getUTCMonth() + 1}${now.getUTCDate()}`;
    const eventId = 'pns_' + fnv1a(`${key}:${dayTag}`);
    const value = items.reduce((n, it) => n + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);

    const params = {
      content_type: 'product',
      content_ids: items.map((it) => String(it.id || '')).filter(Boolean).slice(0, 20),
      contents: items.slice(0, 20).map((it) => ({
        id: String(it.id),
        quantity: Number(it.qty) || 1,
        item_price: centsToUnits(it.price),
      })),
      num_items: items.reduce((n, it) => n + (Number(it.qty) || 0), 0),
      value: centsToUnits(value),
      currency: CURRENCY,
    };

    let ok = false;
    if (typeof window.fbq === 'function') {
      try {
        window.fbq('track', 'Purchase', params, { eventID: eventId });
        ok = true;
      } catch (e) {
        ok = false;
      }
    }

    if (ok) {
      STATE.fired = true;
      STATE.eventId = eventId;
      writeRecord({ key, eventId, at: Date.now() });
    }

    const res = { ok, why: ok ? reason || 'fired' : 'no-fbq', eventId, key };
    STATE.last = res;
    px.log.push({
      name: 'Purchase',
      params: Object.assign({}, params, { eventID: eventId, reason: res.why }),
      at: Date.now(),
    });
    return res;
  };

  px.state = () => ({
    fired: STATE.fired,
    key: STATE.key,
    eventId: STATE.eventId,
    last: STATE.last,
    record: readRecord(),
    dedupeHours: DEDUPE_HOURS,
    pixelId: PIXEL_ID,
  });

  px.reset = () => {
    STATE.fired = false;
    STATE.key = '';
    STATE.eventId = '';
    STATE.last = null;
    try {
      localStorage.removeItem(LS_KEY);
    } catch (e) {}
    document.cookie = `${COOKIE_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  };

  /* ---------------- 其它標準事件 ---------------- */
  px.pageView = () => px.track('PageView', {});
  px.viewContent = (product) =>
    px.track('ViewContent', {
      content_type: 'product',
      content_ids: [String(product.id)],
      content_name: product.name,
      content_category: product.catName || product.cat,
      value: centsToUnits(product.price),
      currency: CURRENCY,
    });
  px.addToCart = (product, qty) =>
    px.track('AddToCart', {
      content_type: 'product',
      content_ids: [String(product.id)],
      content_name: product.name,
      contents: [
        {
          id: String(product.id),
          quantity: Number(qty) || 1,
          item_price: centsToUnits(product.price),
        },
      ],
      num_items: Number(qty) || 1,
      value: centsToUnits((Number(product.price) || 0) * (Number(qty) || 1)),
      currency: CURRENCY,
    });
  px.initiateCheckout = (items, totalCents) =>
    px.track('InitiateCheckout', {
      content_type: 'product',
      content_ids: (items || []).map((it) => String(it.id)).slice(0, 20),
      contents: (items || []).slice(0, 20).map((it) => ({
        id: String(it.id),
        quantity: it.qty,
        item_price: centsToUnits(it.price),
      })),
      num_items: (items || []).reduce((n, it) => n + it.qty, 0),
      value: centsToUnits(totalCents),
      currency: CURRENCY,
    });

  /* ---------------- 啟動 ---------------- */
  const boot = () => {
    const page = (document.body && document.body.dataset && document.body.dataset.page) || '';

    // 驗證屏彈起 = 一次購買（connector 在 openModal 時拋出）
    window.addEventListener('bp:modal-open', () => {
      px.fire('modal-open');
    });

    // 兜底開關（默認關）
    if (CFG.pixelFireOnSubmitFallback) {
      window.addEventListener(
        'bp:awaiting-panel',
        () => setTimeout(() => px.fire('submit-fallback'), 3000),
        { once: true }
      );
    }

    px.pageView();
    if (page === 'order') {
      try {
        sessionStorage.removeItem('pns_px_ip');
      } catch (e) {}
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
