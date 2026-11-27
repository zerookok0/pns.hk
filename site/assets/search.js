/* 搜索页 /search?q= ：本地全量索引检索（名称 / 品牌 / 类目），支持排序与加购 */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-search-root');
  if (!root) return;

  const q = (PNS.qs('q') || '').trim();
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  const input = document.getElementById('pns-search-page-input');
  if (input) input.value = q;

  let index = [];
  let shown = 24;
  let sort = 'pop';

  const paint = () => {
    const key = norm(q);
    let hits = key
      ? index.filter((p) => norm(p.n).includes(key) || norm(p.b).includes(key) || norm(p.catName).includes(key))
      : index.slice();
    if (sort === 'priceAsc') hits.sort((a, b) => a.s - b.s);
    else if (sort === 'priceDesc') hits.sort((a, b) => b.s - a.s);
    else if (sort === 'rating') hits.sort((a, b) => b.r - a.r);
    else hits.sort((a, b) => (b.r || 0) - (a.r || 0));

    const page = hits.slice(0, shown);
    const head = document.getElementById('pns-search-head');
    if (head) {
      head.innerHTML = key
        ? `「<b>${PNS.esc(q)}</b>」的搜尋結果：共 <b>${hits.length}</b> 款貨品`
        : `全站 <b>${hits.length}</b> 款貨品`;
    }
    const grid = document.getElementById('pns-search-grid');
    grid.innerHTML = page.length
      ? page.map((p) => cardFromIndex(p)).join('')
      : `<div class="pns-empty" style="grid-column:1/-1">
           <h2>搵唔到「${PNS.esc(q)}」</h2>
           <p>試下用其他關鍵字，例如：維他奶、雞蛋、紙巾、急凍。</p>
           <p style="margin-top:16px"><a class="pns-btn" href="/catalog">瀏覽全部分類</a></p>
         </div>`;
    const more = document.getElementById('pns-search-more');
    if (more) {
      more.style.display = page.length < hits.length ? 'inline-flex' : 'none';
      more.textContent = `載入更多（尚有 ${Math.max(0, hits.length - page.length)} 款）`;
    }
    index.forEach((p) => (PNS._byId = PNS._byId || {})[String(p.i)] = mapToProduct(p));
  };

  const mapToProduct = (p) => ({
    id: String(p.i),
    name: p.n,
    brand: p.b,
    cat: p.c,
    catName: p.catName || '',
    price: p.s,
    list: p.l,
    rating: p.r,
    reviews: 0,
    stock: 30,
    badges: [],
    image: p.g,
    promo: null,
  });

  const cardFromIndex = (p) => PNS.card(mapToProduct(p));

  document.querySelectorAll('[data-sort]').forEach((el) =>
    el.addEventListener('change', () => {
      sort = el.value;
      shown = 24;
      paint();
    })
  );
  const more = document.getElementById('pns-search-more');
  if (more)
    more.addEventListener('click', () => {
      shown += 24;
      paint();
    });

  PNS.loadJSON('/data/search.json').then(async (data) => {
    index = Array.isArray(data) ? data : [];
    // 索引里已带类目名 cn（二级类目名），缺失时才回落到 categories.json
    let byCode = {};
    if (index.some((p) => !p.cn)) {
      const cats = (await PNS.loadJSON('/data/categories.json')) || [];
      for (const c of cats) {
        byCode[c.code] = c.name;
        for (const s of c.subs || []) byCode[s.code] = s.name;
      }
    }
    index.forEach((p) => (p.catName = p.cn || byCode[p.c] || ''));
    paint();
  });
})();
