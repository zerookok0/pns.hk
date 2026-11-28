/* 全部分类页：按參考站一级类目分组，每组列出二级分类 + 二级热门货品 */
(function () {
  const PNS = window.PNS;
  const root = document.getElementById('pns-catalog-root');
  if (!root) return;

  (async () => {
    const cats = (await PNS.loadJSON('/data/categories.json')) || [];
    const blocks = [];

    for (const l1 of cats) {
      const subs = l1.subs || [];
      const lists = await Promise.all(subs.map((s) => PNS.loadJSON('/data/cat/' + s.code + '.json')));
      const flat = lists.flat().filter(Boolean);
      PNS.byId(flat);
      if (!flat.length) continue;

      const chips = subs
        .map(
          (s) =>
            '<a class="pns-subchip" href="/c/' + s.code + '">' + PNS.esc(s.name) + '<em>' + s.count + '</em></a>'
        )
        .join('');

      const cards = flat
        .slice()
        .sort((a, b) => b.reviews - a.reviews)
        .slice(0, 12)
        .map((p) => PNS.card(p))
        .join('');

      blocks.push(
        '<section class="pns-section">' +
          '<div class="pns-section-head">' +
          '<h2>' + PNS.esc(l1.name) + '</h2>' +
          '<span class="sub">' + subs.length + ' 個分類 · ' + l1.siteCount + ' 款</span>' +
          '<a class="more" href="/c/' + l1.code + '">睇全部 ' + PNS.layout.icon('chevron') + '</a>' +
          '</div>' +
          '<div class="pns-subchips" style="margin-bottom:10px">' + chips + '</div>' +
          '<div class="pns-rail">' + cards + '</div>' +
          '</section>'
      );
    }

    root.innerHTML = blocks.join('');
  })();
})();
