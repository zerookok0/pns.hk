/* 首页：轮播 + 服务条 + 分类瓷片 + 商品轨道 */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-home');
  if (!root) return;

  const art = (d) => `
  <svg viewBox="0 0 240 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${d}
  </svg>`;

  const TILE_ART = {
    veg: art('<circle cx="120" cy="118" r="56" fill="#dff3df"/><path d="M120 62c-16 18-24 34-24 50 0 16 10 28 24 28s24-12 24-28c0-16-8-32-24-50z" fill="#3faa5a"/><path d="M120 70v64" stroke="#2c7d42" stroke-width="3"/>'),
    fruit: art('<circle cx="120" cy="116" r="58" fill="#ffe9dd"/><circle cx="104" cy="108" r="30" fill="#f2543f"/><circle cx="140" cy="126" r="26" fill="#ff8a3d"/><path d="M120 62c8-10 20-14 30-10-6 10-16 16-30 10z" fill="#3faa5a"/>'),
    meat: art('<circle cx="120" cy="116" r="56" fill="#ffe6ea"/><ellipse cx="118" cy="116" rx="42" ry="30" fill="#e8546a"/><ellipse cx="118" cy="116" rx="24" ry="15" fill="#f792a3"/>'),
    fish: art('<circle cx="120" cy="116" r="56" fill="#e2eefc"/><path d="M78 116c14-20 34-30 54-30 18 0 32 12 38 30-6 18-20 30-38 30-20 0-40-10-54-30z" fill="#3f7fd6"/><circle cx="146" cy="108" r="5" fill="#fff"/>'),
    milk: art('<circle cx="120" cy="116" r="56" fill="#eaf0ff"/><rect x="96" y="80" width="48" height="72" rx="8" fill="#fff" stroke="#2f4fd0" stroke-width="3"/><path d="M96 104h48" stroke="#2f4fd0" stroke-width="3"/><rect x="104" y="112" width="32" height="30" rx="4" fill="#dfe6ff"/>'),
    rice: art('<circle cx="120" cy="116" r="56" fill="#fff5d6"/><path d="M84 92h72l-8 60H92z" fill="#f2c94c"/><path d="M96 92c8-12 40-12 48 0" stroke="#c99a1f" stroke-width="3" fill="none"/>'),
    drink: art('<circle cx="120" cy="116" r="56" fill="#e6f6f0"/><rect x="98" y="76" width="44" height="78" rx="10" fill="#2f9e6f"/><rect x="112" y="62" width="16" height="16" fill="#9fd8c1"/><path d="M108 112h24" stroke="#fff" stroke-width="4"/>'),
    snack: art('<circle cx="120" cy="116" r="56" fill="#fff1e0"/><path d="M84 96h72l-10 52H94z" fill="#f2994a"/><path d="M92 96c10-14 46-14 56 0" fill="#ffd8a8"/>'),
    frozen: art('<circle cx="120" cy="116" r="56" fill="#e6f2ff"/><path d="M120 72v84M92 94l56 40M148 94l-56 40" stroke="#4a90e2" stroke-width="5" stroke-linecap="round"/>'),
    bread: art('<circle cx="120" cy="116" r="56" fill="#fdf0dc"/><path d="M82 118c0-20 16-34 38-34s38 14 38 34v18H82z" fill="#d9a05b"/><path d="M100 100l8 18M120 96v22M140 100l-8 18" stroke="#a9702f" stroke-width="3"/>'),
    meal: art('<circle cx="120" cy="116" r="56" fill="#ffefef"/><circle cx="120" cy="116" r="38" fill="#fff" stroke="#e0e0ea" stroke-width="4"/><circle cx="120" cy="116" r="18" fill="#f2c94c"/>'),
    care: art('<circle cx="120" cy="116" r="56" fill="#f0e9ff"/><rect x="106" y="82" width="28" height="70" rx="10" fill="#8b5cf6"/><rect x="112" y="70" width="16" height="14" rx="4" fill="#c9b6f5"/>'),
    home: art('<circle cx="120" cy="116" r="56" fill="#e8f1ff"/><path d="M92 118l28-26 28 26v30H92z" fill="#4a7ed6"/><rect x="110" y="126" width="20" height="22" fill="#fff"/>'),
    baby: art('<circle cx="120" cy="116" r="56" fill="#ffeef6"/><circle cx="120" cy="108" r="26" fill="#ffc1d9"/><path d="M104 140c6-10 26-10 32 0" stroke="#e88bb0" stroke-width="4" fill="none"/>'),
    pet: art('<circle cx="120" cy="116" r="56" fill="#fff2e0"/><circle cx="106" cy="108" r="12" fill="#c98b4b"/><circle cx="134" cy="108" r="12" fill="#c98b4b"/><ellipse cx="120" cy="132" rx="20" ry="14" fill="#e0b184"/>'),
    wine: art('<circle cx="120" cy="116" r="56" fill="#f3e9ff"/><path d="M106 74h28v20c0 12-6 18-6 26v18h-16V120c0-8-6-14-6-26z" fill="#7d3fbf"/><rect x="108" y="138" width="24" height="10" rx="3" fill="#5a2d8a"/>'),
  };

  /* 二级类目没有专属插画：按名称关键词回落，保证每块瓷片都有图 */
  const ART_HINT = [
    ['水果', 'fruit'], ['蔬菜', 'veg'], ['肉', 'meat'], ['海鮮', 'fish'],
    ['急凍', 'frozen'], ['冷凍', 'frozen'], ['冰', 'frozen'], ['飲品', 'drink'],
    ['酒', 'wine'], ['咖啡', 'drink'], ['茶', 'drink'], ['米', 'rice'],
    ['麵', 'rice'], ['油', 'rice'], ['烘焙', 'bread'], ['麵包', 'bread'],
    ['零食', 'snack'], ['餅乾', 'snack'], ['糖', 'snack'], ['甜品', 'snack'],
    ['預訂', 'meal'], ['到會', 'meal'], ['熟食', 'meal'], ['調味', 'meal'],
    ['醬', 'meal'], ['湯', 'meal'], ['罐頭', 'meal'], ['護膚', 'care'],
    ['美妝', 'care'], ['個人', 'care'], ['健康', 'care'], ['保健', 'care'],
    ['清潔', 'home'], ['紙', 'home'], ['洗衣', 'home'], ['家品', 'home'],
    ['廚', 'home'], ['貓', 'pet'], ['狗', 'pet'], ['寵物', 'pet'],
    ['嬰', 'baby'], ['幼兒', 'baby'], ['奶粉', 'milk'], ['尿片', 'baby'],
  ];
  const ART_CYCLE = ['veg', 'fruit', 'meat', 'fish', 'drink', 'rice', 'snack', 'meal', 'care', 'home', 'pet', 'baby'];
  /* 快速链接行用的 emoji 图标（參考站是 svg 图标，这里等价占位） */
  const QUICK_EMOJI = (name) => {
    const n = name || '';
    const map = [
      ['水果', '🍎'], ['蔬菜', '🥬'], ['肉', '🥩'], ['海鮮', '🦐'], ['急凍', '❄️'], ['冷凍', '❄️'],
      ['飲品', '🥤'], ['零食', '🍪'], ['米', '🍚'], ['麵', '🍜'], ['油', '🫒'], ['烘焙', '🥐'],
      ['美食', '🍱'], ['調味', '🧂'], ['罐頭', '🥫'], ['早餐', '🥣'],
      ['護膚', '🧴'], ['美妝', '💄'], ['保健', '💊'], ['醫藥', '🩹'], ['口腔', '🪥'], ['頭髮', '🧴'],
      ['清潔', '🧽'], ['紙', '🧻'], ['洗衣', '🧺'], ['家品', '🏠'], ['廚房', '🍳'],
      ['貓', '🐱'], ['狗', '🐶'], ['寵物', '🐾'], ['嬰', '🍼'], ['尿片', '🧷'],
    ];
    for (const [k, v] of map) if (n.indexOf(k) >= 0) return v;
    return '🛍️';
  };
  const pickArt = (t, i) => {
    if (t.icon && TILE_ART[t.icon]) return TILE_ART[t.icon];
    const name = t.name || '';
    for (const [k, v] of ART_HINT) if (name.indexOf(k) >= 0) return TILE_ART[v];
    return TILE_ART[ART_CYCLE[i % ART_CYCLE.length]];
  };

  const render = (data) => {
    const hero = data.hero || [];
    const tiles = data.tiles || [];
    const rails = data.rails || [];
    const services = data.services || [];
    const l1 = tiles.filter((t) => t.level === 1);
    const l2 = tiles.filter((t) => t.level !== 1);

    root.innerHTML = `
<section class="pns-hero" aria-label="優惠輪播">
  <div class="pns-hero-track" id="pns-hero-track">
    ${hero
      .map(
        (s, i) => `
      <div class="pns-slide theme-${s.theme || 'navy'}">
        <a class="pns-slide-link" href="${s.href}">
          <img src="${s.image}" alt="${PNS.esc(s.imageAlt || '')}" width="872" height="480" loading="${i === 0 ? 'eager' : 'lazy'}">
        </a>
      </div>`
      )
      .join('')}
  </div>
  <button class="pns-hero-arrow prev" id="pns-hero-prev" aria-label="上一張"><span style="display:inline-flex;transform:rotate(180deg)">${
    PNS.layout.icon('chevron')
  }</span></button>
  <button class="pns-hero-arrow next" id="pns-hero-next" aria-label="下一張">${PNS.layout.icon('chevron')}</button>
  <div class="pns-hero-dots" id="pns-hero-dots">
    ${hero.map((_, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}" aria-label="第 ${i + 1} 張"></button>`).join('')}
  </div>
</section>

<div class="pns-hero-terms" id="pns-hero-terms"></div>

${(data.promo7 || []).length
      ? `<section class="pns-section pns-promo7" style="--promo-label: '${data.promo7Label || '7折'}'">
  <div class="pns-section-head">
    <h2>限時 ${data.promo7Label || '7 折'}專區</h2>
    <span class="sub">精選 ${data.promo7.length} 款 · 全單免運 · 當日送達</span>
    <a class="more" href="/promotions">睇全部 ${PNS.layout.icon('chevron')}</a>
  </div>
  <div class="pns-grid pns-promo7-grid" id="pns-promo7-grid">
    ${data.promo7.map((p) => PNS.card(p)).join('')}
  </div>
  ${
    data.promo7.length > 10
      ? `<div class="pns-promo7-more"><button class="pns-promo7-toggle" id="pns-promo7-toggle" aria-expanded="false">展開全部（另有 ${
          data.promo7.length - 10
        } 款）</button></div>`
      : ''
  }
</section>`
      : ''}

<div class="pns-services">
  ${services
    .map(
      (s) => `<div class="pns-service">
        <span class="ico">${PNS.layout.icon(s.icon)}</span>
        <div><b>${PNS.esc(s.title)}</b><span>${PNS.esc(s.text)}</span></div>
      </div>`
    )
    .join('')}
</div>

<section class="pns-section pns-quick">
  <div class="pns-quick-head">PNS 網購<span style="font-size:13px;font-weight:400;color:#9b9b9b">全單免運費 · 當日送達</span><a class="more" href="/catalog" style="margin-left:auto;font-size:13px;font-weight:500;color:#3f5ab5">全部分類 ${PNS.layout.icon('chevron')}</a></div>
  <div class="pns-quick-row">
    ${tiles
      .map(
        (t) => `<a class="pns-quick-item" href="${t.href || '/c/' + t.code}">
          <span class="ic">${QUICK_EMOJI(t.name)}</span>
          <b>${PNS.esc(t.name)}</b>
        </a>`
      )
      .join('')}
  </div>
</section>

${(data.focus || []).length
      ? `<section class="pns-section pns-focus">
  <div class="pns-section-head">
    <h2>焦點推介</h2>
    <span class="sub">品牌旗艦店 · 點圖即入</span>
    <a class="more" href="/catalog">全部品牌 ${PNS.layout.icon('chevron')}</a>
  </div>
  <div class="pns-focus-grid">
    ${data.focus
      .map(
        (f) => `<a class="pns-focus-card" href="${f.href}">
          <img src="${f.image}" alt="${PNS.esc(f.title)}" loading="lazy">
          <div class="pns-focus-meta"><b>${PNS.esc(f.title)}</b><span>${PNS.esc(f.sub || '')}</span></div>
        </a>`
      )
      .join('')}
  </div>
</section>`
      : ''}

${rails
  .map(
    (r) => `<section class="pns-section">
    <div class="pns-section-head">
      <h2>${PNS.esc(r.title)}</h2>
      <span class="sub">${PNS.esc(r.sub)}</span>
      <a class="more" href="${r.href}">睇全部 ${PNS.layout.icon('chevron')}</a>
    </div>
    <div class="pns-rail">
      ${(r.items || []).map((p) => PNS.card(p)).join('')}
    </div>
  </section>`
  )
  .join('')}

<section class="pns-section">
  <div class="pns-section-head"><h2>點解揀 PNS 網購</h2></div>
  <div class="pns-services">
    <div class="pns-service"><span class="ico">${PNS.layout.icon('tag')}</span><div><b>當日達</b><span>下午 4 點前落單，即日送到府上</span></div></div>
    <div class="pns-service"><span class="ico">${PNS.layout.icon('clock')}</span><div><b>4 點前落單即日送</b><span>全港 18 區，最快 3 小時到家</span></div></div>
    <div class="pns-service"><span class="ico">${PNS.layout.icon('store')}</span><div><b>60+ 門市自取</b><span>免運費，落單後 2 小時可取</span></div></div>
    <div class="pns-service"><span class="ico">${PNS.layout.icon('shield')}</span><div><b>唔新鮮即退</b><span>生鮮貨品不滿意，原銀奉還</span></div></div>
  </div>
</section>`;

    PNS.byId(tiles.length ? [] : []);
    rails.forEach((r) => PNS.byId(r.items));
    initHero(hero);
    bindPromoToggle(data.promo7 ? data.promo7.length : 0);
  };

  /* 引流专区：默认只显示前 10 款，其余折叠可展开 */
  function bindPromoToggle(total) {
    const grid = document.getElementById('pns-promo7-grid');
    const btn = document.getElementById('pns-promo7-toggle');
    if (!grid || !btn || total <= 10) return;
    const hidden = total - 10;
    let open = false;
    const paint = () => {
      grid.classList.toggle('pns-promo7-collapsed', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '收起（只睇前 10 款）' : `展開全部（另有 ${hidden} 款）`;
      if (!open) {
        const first = grid.querySelector('.pns-card');
        if (first) first.scrollIntoView({ block: 'nearest' });
      }
    };
    btn.addEventListener('click', () => {
      open = !open;
      paint();
    });
    paint();
  }

  /* ---------------- 轮播 ---------------- */
  function initHero(slides) {
    const HERO = Array.isArray(slides) ? slides : [];
    const n = HERO.length;
    const track = document.getElementById('pns-hero-track');
    const dots = document.getElementById('pns-hero-dots');
    if (!track || n < 1) return;
    let i = 0;
    let timer = null;
    const paintTerms = () => {
      const box = document.getElementById('pns-hero-terms');
      if (!box) return;
      const s = HERO[i] || {};
      if (!s.terms && !s.end) {
        box.innerHTML = '';
        box.style.display = 'none';
        return;
      }
      box.style.display = '';
      box.innerHTML =
        '<b>優惠期至 ' + PNS.esc(PNS.dateCN(s.end)) + '</b>' +
        (s.terms ? '　' + PNS.esc(s.terms) : '') +
        '　數量有限，售／送完即止。優惠以每張發票計算；贈品及換購品除外。受條款及細則約束。';
    };

    const go = (k) => {
      i = (k + n) % n;
      track.style.transform = `translateX(-${i * 100}%)`;
      dots.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('on', idx === i));
      paintTerms();
    };
    const play = () => {
      stop();
      if (n > 1) timer = setInterval(() => go(i + 1), 6000);
    };
    const stop = () => timer && clearInterval(timer);
    document.getElementById('pns-hero-prev').onclick = () => {
      go(i - 1);
      play();
    };
    document.getElementById('pns-hero-next').onclick = () => {
      go(i + 1);
      play();
    };
    dots.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        go(Number(b.dataset.i));
        play();
      };
    });
    const wrap = document.querySelector('.pns-hero');
    wrap.addEventListener('mouseenter', stop);
    wrap.addEventListener('mouseleave', play);
    // 触屏滑动
    let sx = 0;
    wrap.addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true });
    wrap.addEventListener(
      'touchend',
      (e) => {
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 40) {
          go(i + (dx < 0 ? 1 : -1));
          play();
        }
      },
      { passive: true }
    );
    paintTerms();
    play();
  }

  Promise.all([PNS.loadJSON('/data/home.json'), PNS.loadJSON('/data/promo7.json')]).then(([d, src]) => {
    if (d) {
      window.PNS_PROMO_LABEL = d.promo7Label || '6折';
      /* 引流商品：以 data/promo7.json 为准，补上源站原图 URL 与满赠文案 */
      const byId = new Map(((src && src.products) || []).map((x) => [String(x.id), x]));
      d.promo7 = (d.promo7 || []).map((p) => {
        const s = byId.get(String(p.id)) || {};
        return Object.assign({}, p, {
          imageSrc: s.imageSrc || p.imageSrc || '',
          gift: s.gift || p.gift || null,
        });
      });
      render(d);
      PNS.byId(d.rails.flatMap((r) => r.items || []));
    }
  });
})();
