import fs from 'node:fs';

const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

const start = t.indexOf('/* 首页轮播：用原站真实 banner 图');
const end = t.indexOf('];', t.indexOf('const hero = [')) + 2;
if (start < 0 || end < 2) {
  console.log('MISS hero 块');
  process.exit(1);
}

const END = '30.12.2026';
const NEW = `/* 首页轮播：原站真实 banner（-trim 版本已裁掉底部烧录的旧条款条，日期改由 HTML 文案控制） */
const hero = [
  {
    image: '/assets/src/HB-Food-B1G1-20261203-C-trim.png',
    href: '/promotions',
    imageAlt: '精選產品買一送一',
    terms: '精選產品買一送一',
    theme: 'navy',
  },
  {
    image: '/assets/src/HB-Food-Meat-20261203-C-trim.png',
    href: '/c/04150000',
    imageAlt: '肉類精選優惠',
    terms: '1) Jackson\\'s Grill 香腸 $90／2包　2) Kingsland Ｍ４＋澳洲黑安格斯板腱片／Ｍ４＋澳洲安格斯肩胛片 $78／2包',
    theme: 'red',
  },
  {
    image: '/assets/src/HB-Food-Vitasoy50-20261203-C-trim.png',
    href: '/c/04010000',
    imageAlt: '維他奶優惠',
    terms: '維他奶類（維他奶鈣思寳系列除外）買滿$50，送桂格袋裝燕麥片800克（任擇一款）。優惠以每張發票計算，送完即止。（換購貨品除外）',
    theme: 'yellow',
  },
  {
    image: '/assets/src/HB-Food-Knorr-20261203-C-trim.png',
    href: '/c/04060000',
    imageAlt: '家樂牌優惠',
    terms: '全線家樂牌通心粉買滿$50，送 1) 亨氏鮮茄汁300克 2) 地捫紙盒裝粟米粒380克 3) 家樂牌純鮮清雞湯250毫升。數量有限，送完即止，優惠以每張發票計算。（贈品／換購品／大手入貨除外）',
    theme: 'navy',
  },
  {
    image: '/assets/src/HB-Food-Greatwall-20261203-C-trim.png',
    href: '/promotions',
    imageAlt: '長城牌優惠',
    terms: '全線長城牌火腿豬肉198G買6件，送 1) 超力炒米粉280G 2) 史雲生清雞湯（澳洲版）250ML。數量有限，送完即止。',
    theme: 'red',
  },
  {
    image: '/assets/src/HB-Food-Garden-20261203-C-trim.png',
    href: '/c/04040000',
    imageAlt: '嘉頓優惠',
    terms: '嘉頓餅乾產品加$1多1件；全線嘉頓餅乾產品買滿$40，送唯潔雅三層壓花抽取式面紙5包裝／嘉頓雙色忌廉威化77克（任擇一款）。數量有限，送完即止，優惠以每張發票計算。（贈品／換購品除外）',
    theme: 'yellow',
  },
].map((h) => Object.assign({}, h, { end: '${END}' }));`;

t = t.slice(0, start) + NEW + t.slice(end);
fs.writeFileSync(f, t, 'utf8');
console.log('gen-catalog：hero 改为 trim 图 + 每张自带 terms/end');
