/* 促销页 /promotions：全部带限时抢购/半价的活动货品 */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-promo-root');
  if (!root) return;

  let all = [];
  let shown = 24;

  const paint = () => {
    const list = all.slice(0, shown);
    root.innerHTML = `
<div class="pns-toolbar" style="justify-content:center;gap:16px">
  <span style="font-size:13.5px;font-weight:800;color:#e2231a">限時搶購 · 全站一律 5 折</span>
  <span style="font-size:12.5px;color:#7b8496">共 ${all.length} 款貨品參與</span>
</div>
<div class="pns-grid" style="margin-top:14px">${list.map((p) => PNS.card(p)).join('')}</div>
<div style="text-align:center;margin:24px 0">
  ${list.length < all.length ? '<button class="pns-btn ghost" id="pns-promo-more">載入更多</button>' : ''}
</div>`;
    PNS.byId(all);
    const more = document.getElementById('pns-promo-more');
    if (more)
      more.onclick = () => {
        shown += 24;
        paint();
      };
  };

  (async () => {
    const cats = (await PNS.loadJSON('/data/categories.json')) || [];
    const codes = cats.flatMap((c) => (c.subs || []).map((s) => s.code));
    const lists = await Promise.all(codes.map((code) => PNS.loadJSON(`/data/cat/${code}.json`)));
    all = lists
      .flat()
      .filter(Boolean)
      .filter((p) => p.promo || p.price <= p.list / 2)
      .sort((a, b) => b.rating - a.rating);
    paint();
  })();
})();
