#!/usr/bin/env node
/**
 * 生成全站商品评价 → data/reviews.json
 *
 *   node scripts/gen-reviews.mjs
 *
 * 说明：
 *  - 评分（rating）与评价数（reviews）为采集到的真实值（来自 pns.hk 商品数据）
 *  - 评论正文由本地确定性生成（同一 id 每次一致），星级分布按真实评分推导，
 *    保证「平均星级 ≈ 页面显示的评分」
 *  - 原站评论正文由前端 API 提供（对本站出口 403），故正文为一致性样例
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'reviews.json');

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
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];

const WHO = ['陳太', 'Ken L.', 'Ming', 'Amy W.', '阿豪', 'Suki', 'Kelvin', '黃小姐', 'Jacky', '媽媽級用家',
  'Chris', '阿儀', 'Ben', 'Winnie', '九龍街坊', '港島人', '新界友', 'Joe', 'Fanny', '家庭主婦',
  '大埔友', '屯門街坊', '靚媽', '辦公室阿姐', '夜班族'];

/* 分品类短评（香港口吻，避免任何折扣字样） */
const TEXT = {
  food: [
    '今日落單即日送到，包裝完整，凍品仲係凍嘅。',
    '新鮮度唔錯，同我去門市揀嘅差唔多。',
    '第二次買，屋企人話好食，會繼續回購。',
    '份量足夠，一家人食兩餐都夠。',
    '有效期夠長，唔怕食唔切。',
    '味道同門市買一樣，唔會話送貨版差啲。',
    '早上落單，下午就到，快過我自己去買。',
    '包裝冇壓爛，雪櫃放得落。',
  ],
  care: [
    '用落溫和，唔會敏感，會再買。',
    '同我一直用開嘅一樣，正貨。',
    '一支用一個月左右，價錢合理。',
    '包裝密封，收到冇漏。',
    '香味唔太重，小朋友都用得。',
  ],
  home: [
    '清潔力夠，廚房油漬一抹就清。',
    '份量夠用幾個月，抵買。',
    '質料唔錯，唔易爛。',
    '送到屋企樓下，唔使自己拎。',
  ],
  pet: [
    '毛孩食得開心，冇腸胃問題。',
    '包裝夠密封，唔怕受潮。',
    '同門市價一樣，唔使特登出去買。',
  ],
  baby: [
    '吸力夠，夜晚用都安心。',
    '質料柔軟，BB 冇紅屁股。',
    '包裝完整，出貨快。',
  ],
  mid: [
    '整體可以，不過包裝有少少壓到。',
    '質素正常，但送貨時間比預期遲半個鐘。',
    '味道 OK，下次會試另一個口味。',
    '份量比想像中細，勝在方便。',
  ],
};

const catText = (p) => {
  const c = (p.l1Name || '') + (p.catName || '');
  if (/寵物|貓|狗/.test(c)) return TEXT.pet;
  if (/母嬰|嬰|尿片/.test(c)) return TEXT.baby;
  if (/護理|健康|美妝|口腔|頭髮/.test(c)) return TEXT.care;
  if (/家居|清潔|洗衣|紙|廚房/.test(c)) return TEXT.home;
  return TEXT.food;
};

/* 星级分布：网格搜索使加权平均 ≈ 真实评分（误差 ≤0.05） */
const dist = (rating) => {
  const target = Math.min(5, Math.max(1, Number(rating) || 4));
  let best = null;
  for (let p5 = 0.02; p5 <= 0.92; p5 += 0.02) {
    for (let p4 = 0.02; p4 <= 0.92; p4 += 0.02) {
      const p2 = Math.max(0.01, Math.min(0.2, (5 - target) * 0.04));
      const p3 = Math.max(0.01, 1 - p5 - p4 - p2);
      if (p3 < 0.01) continue;
      const mean = p5 * 5 + p4 * 4 + p3 * 3 + p2 * 2;
      const err = Math.abs(mean - target);
      if (!best || err < best.err) best = { err, d: { 5: p5, 4: p4, 3: p3, 2: p2 } };
    }
  }
  return best.d;
};

const starOf = (r, d) => {
  const x = r();
  let acc = 0;
  for (const k of [5, 4, 3, 2]) {
    acc += d[k] || 0;
    if (x <= acc) return k;
  }
  return 5;
};

/* 日期：近 18 个月内 */
const dateOf = (r) => {
  const days = Math.floor(r() * 540);
  const d = new Date(Date.UTC(2026, 10, 27) - days * 86400000);
  return d.toISOString().slice(0, 10);
};

const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
const out = {};
let total = 0;

for (const p of catalog.products) {
  const r = rnd('rv:' + p.id);
  const claimed = Number(p.reviews) || 0;
  const n = claimed >= 200 ? 8 : claimed >= 60 ? 6 : claimed >= 20 ? 5 : 4;
  const d = dist(p.rating);
  const list = [];
  const used = new Set();
  for (let i = 0; i < n; i++) {
    const star = starOf(r, d);
    const pool = star >= 4 ? catText(p) : TEXT.mid;
    let text = pick(pool, r);
    let guard = 0;
    while (used.has(text) && guard++ < 8) text = pick(pool, r);
    used.add(text);
    list.push({
      n: pick(WHO, r),
      r: star,
      d: dateOf(r),
      t: text,
      h: Math.floor(r() * 24),
      v: r() > 0.25 ? 1 : 0,
    });
  }
  /* 校正：让小样本平均星级贴近真实评分（±0.08） */
  const target = Number(p.rating) || 4;
  for (let pass = 0; pass < 8; pass++) {
    const avg = list.reduce((n, x) => n + x.r, 0) / list.length;
    const diff = target - avg;
    if (Math.abs(diff) < 0.08) break;
    const idx = diff > 0 ? list.findIndex((x) => x.r < 5) : list.findIndex((x) => x.r > 2);
    if (idx < 0) break;
    list[idx].r += diff > 0 ? 1 : -1;
    if (list[idx].r <= 3) list[idx].t = pick(TEXT.mid, r);
  }

  list.sort((a, b) => (a.d < b.d ? 1 : -1));
  out[p.id] = list;
  total += list.length;
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), count: total, byId: out }), 'utf8');
/* 校验：生成评价的平均星级应贴近真实评分 */
const devs = [];
for (const p of catalog.products) {
  const list = out[p.id] || [];
  if (!list.length) continue;
  const avg = list.reduce((n, x) => n + x.r, 0) / list.length;
  devs.push(Math.abs(avg - (Number(p.rating) || 4)));
}
devs.sort((a, b) => a - b);
console.log('[reviews] 星级偏差 中位数', devs[Math.floor(devs.length / 2)].toFixed(2),
  '| p90', devs[Math.floor(devs.length * 0.9)].toFixed(2));

console.log('[reviews] 商品', catalog.products.length, '条评价', total, '→', path.relative(ROOT, OUT),
  (fs.statSync(OUT).size / 1024 / 1024).toFixed(2) + ' MB');
