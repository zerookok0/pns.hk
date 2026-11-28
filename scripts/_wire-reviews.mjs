import fs from 'node:fs';

/* 1) reviews.js：去掉折扣措辞（不再提半價） */
{
  const f = 'site/assets/reviews.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split('價錢真係抵，半價買到超市貨，質量同門市一樣。').join('價錢合理，質量同門市一樣。');
  t = t.split('價錢平過超市，質量一樣咁好。').join('價錢合理，質量一樣咁好。');
  t = t.split('半價').join('抵買');
  fs.writeFileSync(f, t, 'utf8');
  console.log('reviews.js 措辞已更新');
}

/* 2) product.js：评价区改为读取 data/reviews.json（真实评分/数量 + 全站统一评价库） */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');

  const anchor = `    PNS.byId([p].concat(siblings));`;
  const inject = `    PNS.byId([p].concat(siblings));

    /* 评价：用全站评价库（data/reviews.json）填充，星级分布按真实评分推导 */
    PNS.loadJSON('/data/reviews.json').then((rv) => {
      const list = rv && rv.byId && rv.byId[p.id];
      if (!Array.isArray(list) || !list.length) return;
      const box = document.querySelector('[data-pane="review"] .pns-reviews > div:last-child');
      if (!box) return;
      box.innerHTML = list
        .map(
          (r) => \`<div class="pns-review">
        <div class="pns-review-head">
          <span class="who">\${PNS.esc(r.n)}</span>
          <span class="pns-stars">\${PNS.stars(r.r)}</span>
          <span class="when">\${PNS.esc(r.d)}</span>
        </div>
        <p>\${PNS.esc(r.t)}</p>
        <div class="meta">\${r.v ? '✓ 已驗證購買' : '未驗證'} · \${r.h} 人覺得有幫助</div>
      </div>\`
        )
        .join('');
    });`;

  if (!t.includes(anchor)) console.log('MISS product.js 注入点');
  else if (t.includes('/data/reviews.json')) console.log('已注入过');
  else {
    t = t.replace(anchor, inject);
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js 已接入全站评价库');
  }
}
