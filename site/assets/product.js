/* 商品详情页 /product?id=<id>：图集 / 半价 / 促销进度 / 库存 / 数量 / 加购 / 规格 / 评价 / 相关 */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-pdp-root');
  if (!root) return;

  const id = PNS.qs('id');
  if (!id) {
    root.innerHTML = '<div class="pns-empty"><h2>找不到貨品</h2><p><a class="pns-btn" href="/catalog">返回全部分類</a></p></div>';
    return;
  }

  const qtyBox = () => Number(document.getElementById('pns-qty-input').value || 1);

  const starRow = (rating) => `${PNS.stars(rating)}<span>${Number(rating).toFixed(1)}</span>`;

  const paint = (p, siblings) => {
    document.title = `${p.name}｜PNS 網購`;
    const promoPct = p.promo ? Math.round(((p.promo.total - p.promo.left) / p.promo.total) * 100) : 0;
    const stockPct = Math.max(8, Math.min(100, Math.round((p.stock / 260) * 100)));
    const starRow = (r) => PNS.stars(r);
    const related = siblings.filter((x) => x.id !== p.id).slice(0, 10);

    const badgeMap = {
      'free-ship': '免運費',
      'same-day': '當日送達',
      pickup: '門市自取',
      hot: '熱賣',
      new: '新品',
    };

    root.innerHTML = `
<nav class="pns-crumb">
  <a href="/">首頁</a> / <a href="/c/${p.cat}">${PNS.esc(p.catName)}</a> / <span>${PNS.esc(p.name)}</span>
</nav>

<div class="pns-pdp">
  <div class="pns-pdp-gallery">
    <div class="pns-pdp-main"><img id="pns-pdp-img" src="${p.imageSrc || p.image}" alt="${PNS.esc(
      p.name
    )}" width="600" height="600" onerror="this.onerror=null;this.src='${p.image}'" data-local="${p.image}"></div>
    <div class="pns-pdp-thumbs" id="pns-pdp-thumbs">
      ${[p.imageSrc || p.image, p.imageSrc || p.image, p.imageSrc || p.image]
        .map(
          (src, i) =>
            `<button class="${i === 0 ? 'on' : ''}" data-src="${src}" aria-label="圖片 ${i + 1}"><img src="${src}" alt=""></button>`
        )
        .join('')}
    </div>
  </div>

  <div class="pns-pdp-info">
    <span class="pns-card-brand">${PNS.esc(p.brand)}</span>
    <h1>${PNS.esc(p.name)}</h1>
    <div class="pns-pdp-meta">
      <span>貨品編號：<b>${p.sku}</b></span>
      <span>規格：<b>${PNS.esc(p.size)}</b></span>
      <span class="pns-card-rate">${starRow(p.rating)}　${p.reviews} 個評價</span>
    </div>

    <div class="pns-pdp-price-box">
      <div class="pns-pdp-price">
        <span class="now">${PNS.money(p.price)}</span>
        ${Number(p.list) > Number(p.price) ? `<span class="was">${PNS.money(p.list)}</span>` : ''}
        ${Number(p.list) > Number(p.price) ? `<span class="save">慳 ${PNS.money(p.list - p.price)}</span>` : ''}
      </div>
      ${
        p.promo
          ? `<div class="pns-promo-bar">
               <div class="row"><span>限時搶購 · 已售 ${promoPct}%</span><b>剩 ${p.promo.left} 件</b></div>
               <span class="pns-bar"><i style="width:${promoPct}%"></i></span>
             </div>`
          : ''
      }
      <div class="pns-pdp-badges">
        ${(p.badges || []).map((b) => `<span>${PNS.layout.icon('shield')}${badgeMap[b] || b}</span>`).join('')}
        <span>${PNS.layout.icon('clock')}當日達 · 落單即送</span>
      </div>
      ${
        p.gift
          ? `<div class="pns-gift-bar"><span class="tag">滿贈</span><span class="txt"><b>${PNS.esc(
              p.gift.short || p.gift.desc
            )}</b>　${PNS.esc(p.gift.long || '')}</span>${p.gift.end ? `<span class="end">至 ${PNS.esc(PNS.dateCN(p.gift.end))}</span>` : ''}</div>`
          : ''
      }
    </div>

    <div class="pns-stock" style="margin-top:14px">
      <span>庫存 ${p.stock} 件</span>
      <span class="pns-bar stock"><i style="width:${stockPct}%"></i></span>
    </div>

    <div class="pns-buy-row">
      <div class="pns-qty">
        <button type="button" id="pns-qty-minus" aria-label="減少數量">−</button>
        <input id="pns-qty-input" type="text" inputmode="numeric" value="1" aria-label="數量">
        <button type="button" id="pns-qty-plus" aria-label="增加數量">+</button>
      </div>
      <button class="pns-btn" id="pns-add">${PNS.layout.icon('cart')} 加入購物車</button>
      <button class="pns-btn red" id="pns-buy">立即購買</button>
    </div>

    <div class="pns-pdp-meta" style="margin-top:14px">
      <span>${PNS.layout.icon('truck')} 送貨：今日 16:00 前落單即日送達</span>
      <span>${PNS.layout.icon('store')} 自取：落單後 2 小時可取</span>
    </div>
  </div>
</div>

<div class="pns-buybar">
  <div>
    <div class="now">${PNS.money(p.price)}</div>
    
  </div>
  <button class="pns-btn" id="pns-buybar-add">加入購物車</button>
  <button class="pns-btn red" id="pns-buybar-buy">立即購買</button>
</div>

<div class="pns-tabs" id="pns-tabs">
  <button class="on" data-tab="detail">貨品詳情</button>
  <button data-tab="spec">規格與送貨</button>
  <button data-tab="review">評價（${p.reviews}）</button>
</div>

<div class="pns-tabpane on" data-pane="detail">
  <div class="pns-panel">
    <h2>${PNS.esc(p.name)}</h2>
    <p style="font-size:14px;color:#4a5262;line-height:1.8;margin:10px 0 0">${PNS.esc(p.desc)}</p>
    <ul style="font-size:13.5px;color:#4a5262;line-height:2;margin:14px 0 0;padding-left:20px">
      <li>品牌：${PNS.esc(p.brand)}　規格：${PNS.esc(p.size)}</li>
      <li>類目：${PNS.esc(p.catName)}　貨品編號：${p.sku}</li>
      <li>售價 ${PNS.money(p.price)}</li>
      <li>當日達：下午 4 點前落單，即日送到（全單免運費）</li>
      <li>生鮮貨品不滿意可即日退款（需保留包裝）</li>
    </ul>
  </div>
</div>

<div class="pns-tabpane" data-pane="spec">
  <div class="pns-panel">
    <dl class="pns-spec" style="margin:0">
      <div><dt>品牌</dt><dd>${PNS.esc(p.brand)}</dd></div>
      <div><dt>規格</dt><dd>${PNS.esc(p.size)}</dd></div>
      <div><dt>貨品編號</dt><dd>${p.sku}</dd></div>
      <div><dt>類目</dt><dd>${PNS.esc(p.catName)}</dd></div>
      ${Number(p.list) > Number(p.price) ? `<div><dt>原價</dt><dd>${PNS.money(p.list)}</dd></div>` : ''}
      <div><dt>售價</dt><dd style="color:#e2231a;font-weight:800">${PNS.money(p.price)}</dd></div>
      <div><dt>庫存</dt><dd>${p.stock} 件</dd></div>
      <div><dt>送貨</dt><dd>全港 18 區，即日／次日送達</dd></div>
      <div><dt>自取</dt><dd>60+ 門市，2 小時後可取</dd></div>
      <div><dt>退換</dt><dd>生鮮 24 小時內、其他 7 日內</dd></div>
    </dl>
  </div>
</div>

<div class="pns-tabpane" data-pane="review">
  <div class="pns-reviews pns-reviews-plain">
    <div class="pns-rating-big">
      <div class="n">${Number(p.rating).toFixed(1)}</div>
      <div class="pns-stars" style="justify-content:center;margin:8px 0">${PNS.stars(p.rating)}</div>
      <div class="c">${p.reviews} 個評價</div>
      <p class="pns-review-note">評價內容暫未提供</p>
    </div>
  </div>
</div>

<section class="pns-section">
  <div class="pns-section-head">
    <h2>同類貨品推薦</h2>
    <a class="more" href="/c/${p.cat}">睇全部 ${PNS.layout.icon('chevron')}</a>
  </div>
  <div class="pns-rail">${related.map((x) => PNS.card(x)).join('')}</div>
</section>`;

    PNS.byId([p].concat(siblings));
    if (PNS.fixImages) PNS.fixImages();

    /* 评价：只显示源站真实数据（data/reviews-real.json 来自源站评价接口快照）。
       没有真实数据的商品，只显示评分与评价数量，不编造内容。 */
    PNS.loadJSON('/data/reviews-real.json')
      .then((rr) => {
        const real = rr && rr.byCode ? rr.byCode[String(p.id)] : null;
        if (!real) return;
        const box = document.querySelector('[data-pane="review"] .pns-rating-big');
        if (!box) return;
        const dist = real.distribution || {};
        const total = Number(real.totalCount) || 0;
        const sum = ['5', '4', '3', '2', '1'].reduce((n, k) => n + (Number(dist[k]) || 0), 0);
        const bars = ['5', '4', '3', '2', '1']
          .map((star) => {
            const c = Number(dist[star]) || 0;
            const pct = sum ? Math.round((c / sum) * 100) : 0;
            return `<div class="r"><span>${star} 星</span><span class="pns-bar"><i style="width:${pct}%"></i></span><span>${c}</span></div>`;
          })
          .join('');
        const withText = (real.reviews || []).filter((r) => r.text);
        const list = withText
          .map(
            (r) => `<div class="pns-review">
        <div class="pns-review-head">
          <span class="who">${PNS.esc(r.alias || '')}</span>
          <span class="pns-stars">${PNS.stars(r.rating)}</span>
          <span class="when">${PNS.esc(r.date || '')}</span>
        </div>
        <p>${PNS.esc(r.text)}</p>
        <div class="meta">${r.like ? r.like + ' 人覺得有幫助' : ''}</div>
      </div>`
          )
          .join('');
        box.classList.remove('pns-rating-big');
        box.classList.add('pns-reviews-real');
        box.innerHTML =
          `<div class="pns-rating-big-inline">
             <div class="n">${(Number(real.averageRating) || Number(p.rating)).toFixed(2)}</div>
             <div class="c">${total} 個評價</div>
           </div>
           <div class="pns-rating-dist">${bars}</div>` +
          (list ? `<div class="pns-review-list">${list}</div>` : '');
      })
      .catch(() => {});

    bind(p);
    try {
      PNS.pixel && PNS.pixel.viewContent && PNS.pixel.viewContent(p);
    } catch (e) {}
  };

  const bind = (p) => {
    const qty = document.getElementById('pns-qty-input');
    document.getElementById('pns-qty-plus').onclick = () => {
      qty.value = Math.min(99, Number(qty.value || 1) + 1);
    };
    document.getElementById('pns-qty-minus').onclick = () => {
      qty.value = Math.max(1, Number(qty.value || 1) - 1);
    };
    qty.addEventListener('change', () => {
      const v = Math.max(1, Math.min(99, Number(String(qty.value).replace(/\D/g, '')) || 1));
      qty.value = v;
    });

    document.getElementById('pns-add').onclick = () => PNS.addToCart(p, qtyBox());
    document.getElementById('pns-buy').onclick = () => {
      PNS.cart.add(p, qtyBox());
      location.href = '/cart';
    };
    // 移动端固定购买条
    const bb = document.getElementById('pns-buybar-add');
    if (bb) bb.onclick = () => PNS.addToCart(p, 1);
    const bb2 = document.getElementById('pns-buybar-buy');
    if (bb2)
      bb2.onclick = () => {
        PNS.cart.add(p, 1);
        location.href = '/cart';
      };

    document.querySelectorAll('#pns-pdp-thumbs button').forEach((b) => {
      b.onclick = () => {
        document.getElementById('pns-pdp-img').src = b.dataset.src;
        document.querySelectorAll('#pns-pdp-thumbs button').forEach((x) => x.classList.toggle('on', x === b));
      };
    });

    document.querySelectorAll('#pns-tabs button').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#pns-tabs button').forEach((x) => x.classList.toggle('on', x === b));
        document.querySelectorAll('.pns-tabpane').forEach((pane) =>
          pane.classList.toggle('on', pane.dataset.pane === b.dataset.tab)
        );
      };
    });
  };

  (async () => {
    const lookup = (await PNS.loadJSON('/data/lookup.json')) || {};
    const cat = lookup[id];
    if (!cat) {
      root.innerHTML = '<div class="pns-empty"><h2>此貨品已下架</h2><p><a class="pns-btn" href="/catalog">返回全部分類</a></p></div>';
      return;
    }
    const list = (await PNS.loadJSON(`/data/cat/${cat}.json`)) || [];
    /* 引流商品：补源站原图与满赠文案 */
    try {
      const src = await PNS.loadJSON('/data/promo7.json');
      const hit = src && src.products ? src.products.find((x) => String(x.id) === String(id)) : null;
      if (hit) {
        const it = list.find((x) => String(x.id) === String(id));
        if (it) {
          it.imageSrc = hit.imageSrc || '';
          it.gift = hit.gift || null;
        }
      }
    } catch (e) {}
    const p = list.find((x) => String(x.id) === String(id));
    if (!p) {
      root.innerHTML = '<div class="pns-empty"><h2>此貨品已下架</h2><p><a class="pns-btn" href="/catalog">返回全部分類</a></p></div>';
      return;
    }
    paint(p, list);
  })();
})();
