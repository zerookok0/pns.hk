import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const un = h.replace(/\\u002F/g, '/').replace(/\\"/g, '"');

for (const kw of ['焦點推介', '為你推薦', '焦点推介', '为你推荐', '精選', '熱賣', '新貨上架', '易賞錢', '品牌旗艦', '分類優惠', '推廣']) {
  console.log(kw.padEnd(10), (un.split(kw).length - 1));
}

/* 首页里的 banner / 图片区块（e2-banner / hb- 素材） */
const banners = [...un.matchAll(/"(?:bannerUrl|url|image)":"(https:\/\/[^"]*?(?:HB-|Banner|banner)[^"]{0,140})"/g)].map((m) => m[1]);
console.log('\nbanner 候选', banners.length);
console.log([...new Set(banners)].slice(0, 8).join('\n'));

/* 首页 main 区里的 section 标题（h2/h3 文本） */
const heads = [...un.matchAll(/<h[23][^>]*>([^<]{2,20})<\/h[23]>/g)].map((m) => m[1].trim());
console.log('\n区块标题', heads.length);
console.log([...new Set(heads)].slice(0, 20).join(' | '));
