/* 类目页 /c/<code>：一级（聚合其二级）或二级（自身）；左侧导航 + 二级 chips + 筛选 + 排序 */
(function () {
  const PNS = window.PNS;
  const code = document.body.dataset.cat || '';
  const wrap = document.getElementById('pns-cat-root');
  if (!wrap || !code) return;

  const PAGE = 24;
  let all = [];
  let chips = [];
  let shown = PAGE;
  let sort = 'pop';
  let filter = 'all';
  let sub = PNS.qs('sub') || 'all'; // 二级筛选（点 chip 写入 ?sub=<code>）
  let meta = null;
  let l1 = null;

  const sorters = {
    pop: (a, b) => b.reviews - a.reviews,
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    new: (a, b) => Number(b.isNew) - Number(a.isNew),
  };
  const filters = {
    all: () => true,
    promo: (p) => !!p.promo,
    freeship: (p) => (p.badges || []).includes('free-ship'),
    low: (p) => p.stock > 0 && p.stock <= 30,
    top: (p) => p.rating >= 4.7,
  };

  const load = async (c) => (await PNS.loadJSON(`/data/cat/${c}.json`)) || [];

  const paint = () => {
    const list = all.filter((p) => (sub === 'all' || p.cat === sub) && filters[filter]).sort(sorters[sort]);
    const page = list.slice(0, shown);
    document.getElementById('pns-cat-count').textContent = `共 ${list.length} 款貨品`;
    document.getElementById('pns-cat-grid').innerHTML = page.length
      ? page.map((p) => PNS.card(p)).join('')
      : '<div class="pns-empty" style="grid-column:1/-1"><h2>此篩選沒有貨品</h2><p>試下切換其他分類。</p></div>';
    const more = document.getElementById('pns-cat-more');
    if (more) {
      more.style.display = page.length < list.length ? 'inline-flex' : 'none';
      more.textContent = `載入更多（尚有 ${Math.max(0, list.length - page.length)} 款）`;
    }
    PNS.byId(all);
    paintSubs();
    paintSide();
  };

  const paintSubs = () => {
    const box = document.getElementById('pns-subchips');
    if (!box) return;
    const isL1 = l1 && l1.code === code;
    const allHref = isL1 ? `/c/${code}` : l1 ? `/c/${l1.code}` : '/catalog';
    const items = [{ code: 'all', name: isL1 ? '全部' : '全部貨架', count: isL1 ? all.length : l1 ? l1.siteCount || '' : '' }].concat(
      chips.map((s) => ({
        code: s.code,
        name: s.name,
        count: s.count != null ? s.count : all.filter((p) => p.cat === s.code).length,
      }))
    );
    box.innerHTML = items
      .map(
        (s) =>
          `<a class="pns-subchip ${sub === s.code || (s.code === 'all' && !isL1 && !PNS.qs('sub')) ? 'on' : ''}" href="${
            s.code === 'all' ? allHref : `/c/${s.code}`
          }">${PNS.esc(s.name)}${s.count === '' ? '' : `<em>${s.count}</em>`}</a>`
      )
      .join('');
  };

  const paintSide = () => {
    PNS.layout.cats().then((cats) => {
      const box = document.getElementById('pns-side-list');
      if (!box) return;
      const activeL1 = l1 ? l1.code : '';
      box.innerHTML = cats
        .map((c) => {
          const on = c.code === activeL1;
          const subs = on
            ? `<ul class="pns-side-subs">${(c.subs || [])
                .slice(0, 12)
                .map(
                  (s) =>
                    `<li><a href="/c/${s.code}" class="${code === s.code ? 'on' : ''}">${PNS.esc(s.name)}<em>${s.count}</em></a></li>`
                )
                .join('')}</ul>`
            : '';
          return `<li><a href="/c/${c.code}" class="${on ? 'on' : ''}">
            <i>${PNS.esc(c.name.slice(0, 1))}</i><span>${PNS.esc(c.name)}</span><em>${c.siteCount}</em>
          </a>${subs}</li>`;
        })
        .join('');
    });
  };

  document.querySelectorAll('[data-sort]').forEach((el) => {
    el.addEventListener('change', () => {
      sort = el.value;
      shown = PAGE;
      paint();
    });
  });
  document.querySelectorAll('[data-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      filter = el.dataset.filter;
      shown = PAGE;
      document.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('on', x === el));
      paint();
    });
  });
  const more = document.getElementById('pns-cat-more');
  if (more)
    more.addEventListener('click', () => {
      shown += PAGE;
      paint();
    });

  (async () => {
    const cats = await PNS.layout.cats();
    const isL1 = /000000$/.test(code);
    l1 = isL1 ? cats.find((c) => c.code === code) : cats.find((c) => (c.subs || []).some((s) => s.code === code));
    const inL1 = l1 ? l1.subs || [] : [];
    meta = isL1 ? l1 : inL1.find((s) => s.code === code) || null;

    chips = isL1 ? inL1 : inL1;
    const codes = isL1 ? inL1.map((s) => s.code) : [code];
    const lists = await Promise.all(codes.map(load));
    all = lists.flat();

    const title = isL1 ? (l1 ? l1.name : '貨品') : meta ? meta.name : '貨品';
    const h1 = document.getElementById('pns-cat-title');
    if (h1) h1.textContent = title;
    document.title = `${title}｜PNS 網購 5 折`;
    const crumbCat = document.getElementById('pns-crumb-cat');
    if (crumbCat) crumbCat.textContent = l1 ? l1.name : title;
    if (!isL1) {
      const crumbSub = document.getElementById('pns-crumb-sub');
      if (crumbSub) crumbSub.textContent = ' / ' + title;
      if (crumbCat) {
        crumbCat.href = `/c/${l1.code}`;
        crumbCat.textContent = l1.name;
      }
    }
    const subEl = document.getElementById('pns-cat-sub');
    if (subEl) subEl.textContent = `原站分類 ${code} · 全站 5 折`;
    paint();
  })();
})();
