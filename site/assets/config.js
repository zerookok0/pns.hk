/* =============================================================================
 * 全站配置（唯一改配置的地方）
 * -----------------------------------------------------------------------------
 * fbPixelId          ：填了才注入 Facebook Pixel；留空完全不加载脚本
 * pixelEvents        ：逐事件开关
 * purchaseDedupeHours：Purchase 去重窗口（小时）
 * promoModal         ：进站弹窗（1 小时倒计时 / 卖点 / CTA）
 * ship               ：免运门槛与运费（分为单位）
 * ========================================================================== */
window.PNS_CONFIG = {
  storeName: 'PARKnSHOP 網購',
  currency: 'HKD',
  locale: 'zh-HK',

  /* ---- Facebook Pixel（像素 ID 交付后填入） ---- */
  fbPixelId: '',
  pixelEvents: {
    pageView: true,
    viewContent: true,
    addToCart: true,
    initiateCheckout: true,
    purchase: true,
  },
  purchaseDedupeHours: 24,
  /* 面板挂了、验证屏永不弹出时的兜底（默认关：只在验证屏弹出那一刻算一次购买） */
  pixelFireOnSubmitFallback: false,

  /* ---- 运费 ---- */
  ship: {
    freeThreshold: 39900, // HK$399
    fee: 4000, // HK$40
    pickupFree: true,
  },

  /* ---- 进站弹窗 ---- */
  promoModal: {
    enabled: true,
    pages: ['home', 'category', 'search', 'product'],
    delayMs: 700,
    ttlHours: 6, // 关掉后 6 小时内不再弹（0 = 每次都弹）
    badge: 'PNS 五折狂歡',
    discount: '50% OFF',
    title: '全站貨品 <em>半價</em><br>今日落單即日送到',
    sub: '過千款超市貨品 · 免運費 · 當日送達 · 門市自取',
    image: '/assets/promo-hero.svg',
    trust: [
      { icon: 'truck', text: '買滿 HK$399 免運費' },
      { icon: 'clock', text: '當日送達' },
      { icon: 'store', text: '門市自取' },
    ],
    countdown: {
      enabled: true,
      label: '優惠倒數',
      durationMs: 3600000, // 1 小时
      persist: 'session', // 本次会话内不重置
      onExpire: 'keep',
    },
    cta: '立即搶購 5 折貨品',
    ctaHref: '/promotions',
    dismiss: '下次再講',
  },
};
