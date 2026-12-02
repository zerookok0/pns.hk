#!/usr/bin/env node
/**
 * data/seed*.mjs → data/*.json（按 PNS 原站真实类目树组织：5 个一级 / 44 个二级）
 *
 *   node scripts/gen-catalog.mjs
 *
 * 产出：
 *   data/catalog.json      全量商品（cat = 二级编码，l1 = 一级编码）
 *   data/categories.json   一级类目（含 subs = 二级列表，带真实编码与商品数口径）
 *   data/cat/<code>.json   二级类目商品（类目页只加载自己那份）
 *   data/home.json         首页轮播 / 瓷片 / 商品轨道
 *   data/search.json       检索索引
 *   data/lookup.json       id → 二级编码
 *   data/queries.json      图片抓取任务
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, SEED } from '../data/seed.mjs';
import { SEED2 } from '../data/seed2.mjs';
import { SEED3 } from '../data/seed3.mjs';
import { L1, L2, MAP } from '../data/pns-cats.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');

/* 合并种子，按「品牌 + 品名」去重 */
const MERGED = {};
for (const cat of CATS) {
  const seen = new Set();
  MERGED[cat.slug] = [];
  for (const row of (SEED[cat.slug] || []).concat(SEED2[cat.slug] || [], SEED3[cat.slug] || [])) {
    const key = String(row[0]) + '|' + String(row[1]);
    if (seen.has(key)) continue;
    seen.add(key);
    MERGED[cat.slug].push(row);
  }
}

const hash = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h >>> 0;
};
const rnd = (seed) => {
  let h = hash(seed);
  return () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5; h >>>= 0;
    return h / 4294967296;
  };
};
const between = (a, b, r) => a + Math.floor(r() * (b - a + 1));

const DESC = {
  'fresh-vegetables': () => '每日新鮮到貨，本地或進口直送，清晨採收即日上架。適合清炒、白灼或滾湯，口感爽脆。',
  'seasonal-fruit': () => '當造時令水果，甜度經篩選，果肉飽滿。室溫存放 1–2 日後風味更佳，冷藏可延長保鮮。',
  'meat-poultry': () => '急凍／冰鮮直送，全程冷鏈。已按家庭份量分切，解凍後即可烹調，適合煎、炒、炆或燒烤。',
  seafood: () => '產地直送，捕撈後即時保鮮處理。肉質彈牙鮮甜，建議當日食用；急凍品請置於雪櫃下格慢速解凍。',
  'dairy-eggs': () => '全程冷藏運送，蛋白質豐富，適合早餐、烘焙及日常烹調。開封後請冷藏並盡快食用。',
  pantry: () => '香港家庭廚房常備，包裝密封防潮，存放於陰涼乾爽處即可。原裝行貨，品質穩定。',
  drinks: () => '原箱／多支裝更抵，常溫存放。冰鎮後飲用風味最佳，派對、辦公室及家庭聚會必備。',
  snacks: () => '獨立包裝，香脆可口，追劇、辦公、招呼朋友都合適。開封後請盡快食用以免受潮。',
  frozen: () => '-18°C 冷凍保存，鎖住鮮味。加熱 3–8 分鐘即可上桌，繁忙日子的快手之選。',
  bakery: () => '每日新鮮烘焙，選用優質麵粉及牛油。當日食用風味最佳，隔日可稍為加熱回復鬆軟。',
  'ready-meals': () => '即食熟食，微波爐或隔水加熱即可。採用當日食材製作，適合上班族快速用餐。',
  'personal-care': () => '正品行貨，溫和配方，適合每日使用。敏感肌膚建議先作局部測試。',
  household: () => '高效清潔配方，家居日常必備。請按包裝指示稀釋使用，並置於兒童接觸不到的地方。',
  baby: () => '母嬰專用配方，通過安全檢測。請依寶寶年齡及體重選用合適型號。',
  pets: () => '均衡營養配方，適合成貓／成犬日常食用。轉糧請以 7 日漸進方式混合。',
  wine: () => '原瓶進口，全程恆溫運輸。建議飲用前醒酒 15–30 分鐘，配紅肉或芝士風味更佳。',
};

// 原站价格展示口径：「$36.00」（不写 HK$ 前缀）
const money = (cents) => '$' + (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const L2BYCODE = new Map(L2.map((c) => [c.code, c]));
const L1BYCODE = new Map(L1.map((c) => [c.code, c]));

const products = [];
let seq = 0;

/* 原站真实商品（scripts/harvest-real.mjs 采集）优先；没有采集结果时退回种子数据 */
const REAL_FILE = path.join(ROOT, 'raw', 'pns', 'real-products.json');
const REAL = fs.existsSync(REAL_FILE) ? JSON.parse(fs.readFileSync(REAL_FILE, 'utf8')) : null;
const USE_REAL = !!(REAL && Array.isArray(REAL.products) && REAL.products.length >= 200);

const DESC_BY_KW = [
  ['水果', '當造時令水果，甜度經篩選，果肉飽滿。室溫存放 1–2 日後風味更佳，冷藏可延長保鮮。'],
  ['蔬菜', '每日新鮮到貨，本地或進口直送，清晨採收即日上架。適合清炒、白灼或滾湯，口感爽脆。'],
  ['肉', '全程冷鏈直送，已按家庭份量分切，解凍後即可烹調，適合煎、炒、炆或燒烤。'],
  ['海鮮', '產地直送，捕撈後即時保鮮處理。肉質彈牙鮮甜，建議當日食用。'],
  ['急凍', '-18°C 冷凍保存，鎖住鮮味。加熱 3–8 分鐘即可上桌，繁忙日子的快手之選。'],
  ['飲品', '原箱／多支裝更抵，常溫存放。冰鎮後飲用風味最佳，派對及家庭聚會必備。'],
  ['零食', '獨立包裝，香脆可口，追劇、辦公、招呼朋友都合適。開封後請盡快食用。'],
  ['米', '香港家庭廚房常備，包裝密封防潮，存放於陰涼乾爽處即可。原裝行貨，品質穩定。'],
  ['護膚', '正品行貨，溫和配方，適合每日使用。敏感肌膚建議先作局部測試。'],
  ['清潔', '高效清潔配方，家居日常必備。請按包裝指示使用，並置於兒童接觸不到的地方。'],
  ['嬰', '母嬰專用配方，通過安全檢測。請依寶寶年齡及體重選用合適型號。'],
  ['寵物', '均衡營養配方，適合成貓／成犬日常食用。轉糧請以 7 日漸進方式混合。'],
];
const descOf = (name) => {
  for (const [kw, text] of DESC_BY_KW) if (name.indexOf(kw) >= 0) return text;
  return DESC.pantry();
};

const l2Known = new Set(L2.map((c) => c.code));

if (USE_REAL) {
  const seen = new Set();
  for (const p of REAL.products) {
    const id = String(p.id || String(p.code || '').replace(/^BP_/, ''));
    if (!/^\d{4,9}$/.test(id) || seen.has(id)) continue;
    if (!l2Known.has(p.cat)) continue; // 只收原站二级分类码（与站内路由一致）
    seen.add(id);
    const l2 = L2BYCODE.get(p.cat);
    const l1 = L1BYCODE.get(l2.l1) || L1[0];
    const r = rnd(id);

    const listCents = Math.round((Number(p.listReal) || Number(p.priceReal) || 0) * 100);
    if (!listCents) continue;
    const sale = listCents; // 按原站价格，不再打折

    const stock = between(6, 240, r);
    const badges = [];
    if (r() > 0.4) badges.push('free-ship');
    if (r() > 0.5) badges.push('same-day');
    if (r() > 0.72) badges.push('pickup');
    if ((p.sold || 0) > 50000) badges.push('hot');
    if (r() > 0.88) badges.push('new');
    if (stock <= 14) badges.push('low');

    const promo = r() > 0.42;
    const promoTotal = between(80, 500, r);
    const promoLeft = promo
      ? between(Math.max(3, Math.floor(promoTotal * 0.1)), Math.max(6, Math.floor(promoTotal * 0.6)), r)
      : 0;

    products.push({
      id,
      sku: `PNS-${l2.code}-${id}`,
      name: p.name,
      brand: p.brand || l2.name,
      size: p.size || '',
      variant: '',
      cat: l2.code,
      catName: l2.name,
      l1: l1.code,
      l1Name: l1.name,
      list: listCents,
      price: sale,
      listText: money(listCents),
      priceText: money(sale),
      rating: Number(p.rating) || Math.round(between(38, 50, r)) / 10,
      reviews: Number(p.reviews) || between(3, 260, r),
      stock,
      badges,
      promo: promo ? { total: promoTotal, left: promoLeft } : null,
      desc: descOf(p.name),
      image: `/img/${id}.jpg`,
      query: p.name,
      hot: (p.sold || 0) > 30000,
      isNew: r() > 0.86,
      sold: Number(p.sold) || between(200, 90000, r),
      origin: p.origin || '',
      srcCode: p.code,
    });
  }
}

/* ---- 首页 7 折引流商品（指定 8 款，独立于常规目录） ---- */
const REAL_META = (() => {
  const m = new Map();
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'real-products.json'), 'utf8'));
    for (const p of r.products || []) {
      if (p.image) m.set(String(p.id), { image: p.image, sold: Number(p.sold) || 0, rev: Number(p.reviews) || 0 });
    }
  } catch (e) {}
  /* 搜索页补抓的真实销量 / 评价（覆盖缺失项） */
  try {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'sold-fill.json'), 'utf8'));
    for (const [id, v] of Object.entries(s)) {
      const cur = m.get(String(id)) || {};
      m.set(String(id), {
        image: cur.image || '',
        sold: Number(v.sold) || cur.sold || 0,
        rev: Number(v.rev) || cur.rev || 0,
      });
    }
  } catch (e) {}
  return m;
})();

const PROMO7_FILE = path.join(ROOT, 'data', 'promo7.json');
let promo7 = null;
let promoRate = 0.7;
let promoLabel = '7折';
if (fs.existsSync(PROMO7_FILE)) {
  const raw = JSON.parse(fs.readFileSync(PROMO7_FILE, 'utf8'));
  const seen = new Set(products.map((p) => String(p.id)));
  promoRate = Number(raw.rate) || 0.7;
  promoLabel = raw.label || Math.round(promoRate * 10) + '折';
  promo7 = [];
  const __excluded = new Set((raw.excluded || []).map(String));
  if (__excluded.size) console.log('[gen] 引流排除', __excluded.size, '款：', [...__excluded].join(', '));
  const __rate = Number(raw.rate) || 0.7;
  const __label = raw.label || Math.round(__rate * 10) + '折';
  for (const it of raw.products || []) {
    if (__excluded.has(String(it.id))) continue;
    const listCents = Math.round((Number(it.listReal) || 0) * 100);
    if (!listCents) continue;
    const promoPrice = Math.round(listCents * __rate); // 折扣率由 data/promo7.json 的 rate 决定
    const l2 = L2BYCODE.get(it.cat) || L2[0];
    const l1 = L1BYCODE.get(l2.l1) || L1[0];
    const rec = {
      id: String(it.id),
      sku: 'PNS-' + l2.code + '-' + it.id,
      name: it.name,
      brand: it.brand || l2.name,
      size: it.size || '',
      variant: '',
      cat: l2.code,
      catName: l2.name,
      l1: l1.code,
      l1Name: l1.name,
      list: listCents,
      price: promoPrice,
      listText: money(listCents),
      priceText: money(promoPrice),
      rating: Number(it.rating) || 4.5,
      reviews: Number(it.reviews) || (REAL_META.get(String(it.id)) || {}).rev || 0,
      stock: Number(it.stock) || 60,
      badges: ['hot'],
      promo: { total: 200, left: 60 },
      desc: descOf(it.name),
      image: '/img/' + it.id + '.jpg',
      imageSrc: it.imageSrc || (REAL_META.get(String(it.id)) || {}).image || '',
      gift: it.gift || null,
      query: it.name,
      hot: true,
      isNew: false,
      sold: Number(it.sold) || (REAL_META.get(String(it.id)) || {}).sold || 0,
      origin: '',
      srcCode: it.code,
      promo7: true,
      promoRate: Number(it.rate) || __rate,
      promoLabel: it.label || __label,
    };
    if (!seen.has(rec.id)) {
      products.push(rec);
      seen.add(rec.id);
    } else {
      const idx2 = products.findIndex((x) => String(x.id) === rec.id);
      if (idx2 >= 0)
        products[idx2] = Object.assign({}, products[idx2], {
          price: promoPrice,
          priceText: money(promoPrice),
          promo7: true,
          promoRate: Number(it.rate) || __rate,
          promoLabel: it.label || __label,
        });
    }
    promo7.push(rec);
  }
  console.log('[gen] 引流商品', promo7.length, '款（' + promoLabel + '）');
}

/* ---- 引流专区追加：热销榜商品（评价 / 销量 / 图片 全部用源站数据） ---- */
const HOT_PROMO_FILE = path.join(ROOT, 'data', 'promo-hot.json');


let hotAdded = 0;
if (promo7 && fs.existsSync(HOT_PROMO_FILE)) {
  const hp = JSON.parse(fs.readFileSync(HOT_PROMO_FILE, 'utf8'));
  const rate = Number(hp.rate) || promoRate || 0.6;
  const label = hp.label || promoLabel || '6折';
  const inPromo = new Set(promo7.map((p) => String(p.id)));
  for (const id of hp.ids || []) {
    const sid = String(id);
    if (inPromo.has(sid)) continue;
    const p = products.find((x) => String(x.id) === sid);
    if (!p || !p.list) continue;
    p.promo7 = true;
    p.promoRate = rate;
    p.promoLabel = label;
    p.price = Math.round(p.list * rate);
    p.priceText = money(p.price);
    p.imageSrc = p.imageSrc || (REAL_META.get(sid) || {}).image || '';
    p.badges = ['hot'];
    p.promo = p.promo || { total: 300, left: 120 };
    p.gift = null;
    promo7.push(p);
    inPromo.add(sid);
    hotAdded++;
  }
  console.log('[gen] 热销榜并入引流专区', hotAdded, '款（共', promo7.length, '款 · ' + label + '）');
}

if (!USE_REAL) {
  for (const cat of CATS) {
    const rows = MERGED[cat.slug] || [];
    for (const [brand, base, size, priceHkd, variantsRaw] of rows) {
      const variants = String(variantsRaw || '').split(',').map((s) => s.trim()).filter(Boolean);
      const list = variants.length ? variants : [''];
      for (const variant of list) {
        seq += 1;
        const id = String(100000 + seq);
        const r = rnd(id);

        const delta = variant && r() > 0.65 ? Math.round(r() * 8 * 100) / 100 : 0;
        const listCents = Math.round((priceHkd + delta) * 100);
        const sale = listCents; // 按原站价格，不再打折

        const name = variant ? `${base}（${variant}）` : base;
        const code = (MAP[cat.slug] || (() => '04040000'))(name + ' ' + brand);
        const l2 = L2BYCODE.get(code) || L2[0];
        const l1 = L1BYCODE.get(l2.l1) || L1[0];

        const rating = Math.round(between(38, 50, r)) / 10;
        const reviews = between(3, 480, r);
        const stock = between(3, 260, r);

        const badges = [];
        if (r() > 0.45) badges.push('free-ship');
        if (r() > 0.55) badges.push('same-day');
        if (r() > 0.75) badges.push('pickup');
        if (r() > 0.82) badges.push('hot');
        if (r() > 0.9) badges.push('new');
        if (stock <= 12) badges.push('low');

        const promo = r() > 0.35;
        const promoTotal = between(80, 400, r);
        const promoLeft = promo
          ? between(Math.max(3, Math.floor(promoTotal * 0.1)), Math.max(6, Math.floor(promoTotal * 0.6)), r)
          : 0;

        products.push({
          id,
          sku: `PNS-${l2.code}-${id}`,
          name,
          brand,
          size,
          variant,
          cat: l2.code, // 二级编码（路由 /c/<code>）
          catName: l2.name,
          l1: l1.code,
          l1Name: l1.name,
          list: listCents,
          price: sale,
          listText: money(listCents),
          priceText: money(sale),
          rating,
          reviews,
          stock,
          badges,
          promo: promo ? { total: promoTotal, left: promoLeft } : null,
          desc: (DESC[cat.slug] || DESC.pantry)(),
          image: `/img/${id}.jpg`,
          query: [brand, base, variant, size].filter(Boolean).join(' '),
          hot: r() > 0.72,
          isNew: r() > 0.85,
          sold: between(300, 260000, r),
        });
      }
    }
  }
}

/* ---- 下架商品：从整站移除（分类 / 搜索 / 引流都不再出现） ---- */
const REMOVED_FILE = path.join(ROOT, 'data', 'removed.json');
if (fs.existsSync(REMOVED_FILE)) {
  const removed = new Set((JSON.parse(fs.readFileSync(REMOVED_FILE, 'utf8')).ids || []).map(String));
  const before = products.length;
  for (let i = products.length - 1; i >= 0; i--) {
    if (removed.has(String(products[i].id))) products.splice(i, 1);
  }
  if (promo7) promo7 = promo7.filter((p) => !removed.has(String(p.id)));
  console.log('[gen] 下架', before - products.length, '款：', [...removed].join(', '));
}

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(path.join(DATA, 'cat'), { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(DATA, name), JSON.stringify(obj), 'utf8');

/* 一级类目：subs = 我们站内实际有货的二级（保留原站编码与名称，count 用站内实际数量） */
const byCat = new Map(L2.map((c) => [c.code, []]));
for (const p of products) {
  if (!byCat.has(p.cat)) byCat.set(p.cat, []);
  byCat.get(p.cat).push(p);
}

const categories = L1.map((l1) => {
  const subs = L2.filter((c) => c.l1 === l1.code)
    .map((c) => ({ code: c.code, slug: c.code, name: c.name, count: (byCat.get(c.code) || []).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  return {
    ...l1,
    slug: l1.code,
    siteCount: subs.reduce((n, s) => n + s.count, 0),
    subs,
  };
});

/* 引流商品：以 promo7 数组为唯一权威来源，覆盖 products 里的对应条目 */
{
  const rate = (promo7 && promo7[0] && promo7[0].promoRate) || promoRate || 0.7;
  const label = (promo7 && promo7[0] && promo7[0].promoLabel) || promoLabel || Math.round(rate * 10) + '折';
  const byId = new Map();
  for (const p of promo7 || []) byId.set(String(p.id), p);
  for (const p of products) {
    const src = byId.get(String(p.id));
    if (!src) continue;
    p.promo7 = true;
    p.promoRate = src.promoRate || rate;
    p.promoLabel = src.promoLabel || label;
    p.price = src.price;
    p.priceText = src.priceText;
    p.list = src.list;
    p.listText = src.listText;
    p.badges = src.badges || p.badges;
  }
  console.log('[gen] 引流商品元数据已对齐', byId.size, '款，折扣率', byId.size ? (byId.values().next().value.promoRate || rate) : rate);
}

write('catalog.json', {
  generatedAt: new Date().toISOString(),
  currency: 'HKD',
  count: products.length,
  taxonomy: { l1: L1, l2: L2 },
  products,
});
write('categories.json', categories);
for (const [code, list] of byCat) if (list.length) write(`cat/${code}.json`, list);

write(
  'search.json',
  products.map((p) => ({ i: p.id, n: p.name, b: p.brand, c: p.cat, cn: p.catName, s: p.price, l: p.list, r: p.rating, g: p.image }))
);

const lookup = {};
for (const p of products) lookup[p.id] = p.cat;
write('lookup.json', lookup);

write('queries.json', products.map((p) => ({ id: p.id, q: p.query, cat: p.cat })));

/* 首页编排 */
const shuffle = (arr, seedStr) => {
  const r = rnd(seedStr);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pickFrom = (code, n, seedStr) => shuffle(byCat.get(code) || [], `${code}:${seedStr}`).slice(0, n);

/* 有些二级分类这次没采到货：首页编排要落到真有货的编码上，避免 /c/xxxx 空页 */
const codeCount = new Map([...byCat.entries()].map(([k, v]) => [k, v.length]));
const has = (code) => (codeCount.get(code) || 0) > 0;
const topCodes = [...codeCount.entries()]
  .filter(([, n]) => n > 0)
  .sort((a, b) => b[1] - a[1])
  .map(([k]) => k);
const fallback = topCodes[0];
const useCode = (...prefs) => prefs.find(has) || fallback;
const codesFor = (...prefs) => {
  const picked = prefs.filter(has);
  return picked.length ? picked : topCodes.slice(0, 2);
};

const HERO_FRESH = useCode('04090000', '04150000', '04080000');
const RAIL_BEST = codesFor('04040000', '04070000', '04010000');
const RAIL_FRESH = codesFor('04090000', '04150000', '04080000');
const RAIL_HALF = codesFor('04070000', '04080000', '04010000');
const RAIL_HOUSE = codesFor('05020000', '05050000', '05010000');

/* 首页轮播：原站真实 banner（-trim 版本已裁掉底部烧录的旧条款条，日期改由 HTML 文案控制） */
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
    terms: '1) Jackson\'s Grill 香腸 $90／2包　2) Kingsland Ｍ４＋澳洲黑安格斯板腱片／Ｍ４＋澳洲安格斯肩胛片 $78／2包',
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
].map((h) => Object.assign({}, h, { end: '2026-12-30' }));

/* 瓷片：一级 5 个 + 二级前 11 个（与 PNS 首页类目宫格同构） */
const l2Top = categories
  .flatMap((c) => c.subs)
  .sort((a, b) => b.count - a.count)
  .slice(0, 11);

const tiles = [
  ...categories.map((c) => ({
    code: c.code,
    name: c.name,
    count: c.siteCount,
    icon: c.icon,
    level: 1,
    href: `/c/${c.code}`,
  })),
  ...l2Top.map((s) => ({ code: s.code, name: s.name, count: s.count, level: 2, href: `/c/${s.code}` })),
];

const home = {
  hero,
  tiles,
  promo7: promo7 || [],
  promo7Label: promoLabel,
  promo7Rate: promoRate,
  /* 首页「焦點推介」：原站第二屏的可点击品牌图墙（banner 取自原站 dms.pns.hk） */
  focus: [
    { image: '/assets/src/brand-vitasoy.jpg', title: '維他奶', sub: '豆奶 · 檸檬茶 · 荳奶', href: '/c/04010000' },
    { image: '/assets/src/brand-nissin.jpg', title: '日清', sub: '合味道 · 出前一丁', href: '/c/04040000' },
    { image: '/assets/src/brand-swire.jpg', title: '太古', sub: '糖 · 飲品 · 醬料', href: '/c/04150000' },
    { image: '/assets/src/brand-pepsico.jpg', title: '百事', sub: '汽水 · 零食', href: '/c/04070000' },
    { image: '/assets/src/brand-nestle.jpg', title: '雀巢', sub: '咖啡 · 雪糕 · 奶粉', href: '/c/04010000' },
    { image: '/assets/src/brand-campbell.jpg', title: '金寶湯', sub: '湯品 · 醬汁', href: '/c/04060000' },
    { image: '/assets/src/brand-golden.jpg', title: '金像牌', sub: '麵粉 · 烘焙', href: '/c/04040000' },
    { image: '/assets/src/brand-wanchai.jpg', title: '灣仔碼頭', sub: '水餃 · 點心', href: '/promotions' },
  ],
  rails: [
    {
      key: 'best',
      title: '易賞錢會員價',
      sub: '會員專享價 · 每日更新',
      href: '/c/' + RAIL_BEST[0],
      items: RAIL_BEST.flatMap((c, i) => pickFrom(c, 10, 'a' + i)).slice(0, 20),
    },
    {
      key: 'fresh',
      title: '新貨上架',
      sub: '最新到貨 · 今日落單今日送',
      href: '/c/' + RAIL_FRESH[0],
      items: RAIL_FRESH.flatMap((c, i) => pickFrom(c, 10, 'c' + i)).slice(0, 20),
    },
    {
      key: 'half',
      title: '精選優惠 · 每日更新',
      sub: '精選優惠 · 每日更新',
      href: '/promotions',
      items: RAIL_HALF.flatMap((c, i) => pickFrom(c, 10, 'e' + i)).slice(0, 20),
    },
    {
      key: 'house',
      title: '家居清潔補貨',
      sub: '一次買齊唔使煩',
      href: '/c/' + RAIL_HOUSE[0],
      items: RAIL_HOUSE.flatMap((c, i) => pickFrom(c, 8, 'g' + i)).slice(0, 16),
    },
  ],
  services: [
    { icon: 'truck', title: '全單免運費', text: '落單即免運，無門檻' },
    { icon: 'clock', title: '當日送達', text: '下午 4 點前落單，即日送到' },
    { icon: 'store', title: '門市自取', text: '240+ 門市，2 小時後可取' },
    { icon: 'shield', title: '品質保證', text: '唔新鮮即退，無條件退款' },
  ],
};
write('home.json', home);

console.log(`[gen] 商品 ${products.length} 个；一级 ${categories.length} 个；有货二级 ${categories.reduce((n, c) => n + c.subs.length, 0)} 个`);
for (const c of categories) console.log(`  ${c.code} ${c.name.padEnd(10)} 站内 ${String(c.siteCount).padStart(4)}  →  ${c.subs.map((s) => s.name + '(' + s.count + ')').join('、')}`);
