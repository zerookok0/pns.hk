/* =============================================================================
 * 全站配置（唯一改配置的地方）
 * -----------------------------------------------------------------------------
 * fbPixelId          ：填了才注入 Facebook Pixel；留空完全不加载脚本
 * pixelEvents        ：逐事件开关
 * purchaseDedupeHours：Purchase 去重窗口（小时）
 * promoModal         ：进站弹窗（1 小时倒计时 / 卖点 / CTA）
 * ship               ：运费策略（本站全场免运，门槛 0、运费 0）
 * ========================================================================== */
window.PNS_CONFIG = {
  storeName: 'PARKnSHOP 網購',
  currency: 'HKD',
  locale: 'zh-HK',

  /* ---- Facebook Pixel（已接入） ---- */
  fbPixelId: '1493817119567073',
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

  /* ---- 运费：全场免运，不显示任何运费行 ---- */
  ship: {
    freeThreshold: 0, // 0 = 无门槛
    fee: 0, // 无运费
    pickupFree: true,
    alwaysFree: true,
  },

  /* ---- 进站弹窗（不再提 5 折/半价） ---- */
  promoModal: {
    enabled: true,
    pages: ['home', 'category', 'search', 'product'],
    delayMs: 700,
    ttlHours: 6, // 关掉后 6 小时内不再弹（0 = 每次都弹）
    badge: 'PNS 網購',
    discount: '',
    title: '全站貨品<br>今日落單今日送',
    sub: '過萬款超市貨品 · 免運費 · 當日送達 · 門市自取',
    image: '/assets/src/HB-Food-FV1-20261129-C.png',
    trust: [
      { icon: 'clock', text: '當日送達' },
      { icon: 'truck', text: '全單免運費' },
      { icon: 'store', text: '門市自取' },
    ],
    countdown: {
      enabled: true,
      label: '優惠倒數',
      durationMs: 3600000, // 1 小时
      persist: 'session', // 本次会话内不重置
      onExpire: 'keep',
    },
    cta: '立即選購',
    ctaHref: '/catalog',
    dismiss: '下次再講',
  },
};
