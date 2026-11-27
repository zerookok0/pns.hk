#!/usr/bin/env node
/**
 * 从原站 pns.hk 采集真实商品（SSR 商品数组），落地 raw/pns/real-products.json
 *
 *   node scripts/harvest-real.mjs            # 采集（约 2–4 分钟）
 *   node scripts/harvest-real.mjs --resume   # 复用已抓页面，只补缺口
 *
 * 说明：
 *  - 每个 /zh-hk/x/c/<code> 页面 SSR 会带 18 个该分类的热销商品（真实名称/品牌/规格/价格/评分/图片）
 *  - 先抓 30 个二级分类页，再从页面里抽出三级/四级分类码补抓（上限 --max-extra 页）
 *  - 只读；下载图片由 scripts/fetch-real-images.mjs 负责
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'raw', 'pns');
const PAGE_DIR = path.join(RAW, 'pages');
const OUT = path.join(RAW, 'real-products.json');
const COOKIES = path.join(RAW, 'cookies2.txt');
const RESUME = process.argv.includes('--resume');
const MAX_EXTRA = Number((process.argv.find((a) => a.startsWith('--max-extra=')) || '').split('=')[1] || 120);

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

fs.mkdirSync(PAGE_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const fetchPage = async (code) => {
  const file = path.join(PAGE_DIR, code + '.html');
  const good = () => fs.existsSync(file) && fs.statSync(file).size > 150000;
  if (RESUME && good()) return file;
  const url = `https://www.pns.hk/zh-hk/x/c/${code}`;
  const args = [
    '-s', '-L', '--compressed', '--http1.1', '--max-time', '45',
    '-A', UA,
    '-H', 'accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    '-H', 'accept-language: zh-HK,zh;q=0.9,en;q=0.8',
    '-H', 'sec-fetch-dest: document', '-H', 'sec-fetch-mode: navigate',
    '-H', 'sec-fetch-site: none', '-H', 'sec-fetch-user: ?1',
    '-H', 'upgrade-insecure-requests: 1',
    '-b', COOKIES,
    '-o', file,
    '-w', '%{http_code}',
    url,
  ];
  for (let attempt = 0; attempt < 3; attempt++) {
    let code200 = '';
    try {
      code200 = execFileSync('curl.exe', args, { encoding: 'utf8' }).trim();
    } catch (e) {
      code200 = '';
    }
    if (code200 === '200' && good()) {
      await sleep(450);
      return file;
    }
    // 被挡/半截页面：标记失败，退避后重试
    if (fs.existsSync(file)) fs.rmSync(file, { force: true });
    await sleep(1200 + attempt * 1500);
  }
  return null;
};

/* ---------------- 解析 ---------------- */
const unescapeDoc = (raw) => raw.replace(/\\u002F/g, '/').replace(/\\u0022/g, '"').replace(/\\"/g, '"');

const cutBalanced = (text, openIdx, open = '[', close = ']') => {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      for (let j = i + 1; j < text.length; j++) {
        if (text[j] === '\\') {
          j++;
          continue;
        }
        if (text[j] === '"') {
          i = j;
          break;
        }
      }
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(openIdx, i + 1);
    }
  }
  return null;
};

const parseProducts = (file) => {
  const h = unescapeDoc(fs.readFileSync(file, 'utf8'));
  const out = [];
  let from = 0;
  for (;;) {
    const at = h.indexOf('"products":[', from);
    if (at < 0) break;
    from = at + 12;
    const arrText = cutBalanced(h, h.indexOf('[', at));
    if (!arrText) continue;
    try {
      const arr = JSON.parse(arrText);
      for (const p of arr) if (p && /^BP_\d+$/.test(String(p.code || ''))) out.push(p);
    } catch (e) {
      /* ignore */
    }
  }
  return { products: out, doc: h };
};

const norm = (p) => {
  const lv = p.categoryNameLevels || [];
  const lv1 = lv.find((l) => l.level === 1) || {};
  const lv2 = lv.find((l) => l.level === 2) || {};
  const lv3 = lv.find((l) => l.level === 3) || {};
  const priceObj = p.price || p.elabPrice || {};
  const oldObj = p.elabOldPrice || {};
  const price = Number(priceObj.value || 0);
  const old = Number(oldObj.value || p.strikeThroughPrice || price);
  const img = (p.images && p.images.PRIMARY && p.images.PRIMARY.thumbnail && p.images.PRIMARY.thumbnail.url) || '';
  return {
    code: p.code,
    id: String(p.code).replace(/^BP_/, ''),
    name: p.name || p.elabProductName || '',
    brand: (p.masterBrand && p.masterBrand.name) || '',
    size: p.contentSizeUnit || '',
    priceReal: price,
    listReal: old > price ? old : price,
    rating: Math.round((Number(p.reviewAvgRating || p.averageRating || 0) || 0) * 10) / 10,
    reviews: Number(p.productNumberOfReview || 0) || 0,
    sold: Number(p.sellQuantity || 0) || 0,
    soldMsg: p.sellQuantityMsg || '',
    cat: lv2.code || '',
    catName: (lv2.name || '').replace(/\s+/g, ''),
    l1: lv1.code || '',
    l1Name: lv1.name || '',
    l3: lv3.code || '',
    l3Name: lv3.name || '',
    image: img.split('?')[0],
    origin: p.elabCountryOfOrigin || '',
  };
};

/* ---------------- 主流程 ---------------- */
const readCats = () => {
  const f = path.join(ROOT, 'data', 'categories.json');
  const cats = JSON.parse(fs.readFileSync(f, 'utf8'));
  const l2 = [];
  for (const c of cats) for (const s of c.subs || []) if (s.count > 0) l2.push(s.code);
  return { cats, l2 };
};

const main = async () => {
  const { cats, l2 } = readCats();
  const l1 = cats.map((c) => c.code);
  const known = new Set([...l1, ...l2]);

  const store = new Map();
  const extraCodes = new Set();
  let pages = 0;
  let failed = 0;

  const absorb = (file) => {
    const { products, doc } = parseProducts(file);
    let added = 0;
    for (const p of products) {
      const n = norm(p);
      if (!n.cat || !n.name || !n.image) continue;
      if (!store.has(n.code)) {
        store.set(n.code, n);
        added++;
      }
    }
    for (const m of doc.matchAll(/category:(\d{8})/g)) {
      const c = m[1];
      if (!known.has(c)) extraCodes.add(c);
    }
    return { added, total: products.length };
  };

  console.log(`[harvest] 二级分类 ${l2.length} 个，开始抓取…`);
  for (const code of l2) {
    const f = await fetchPage(code);
    if (!f) {
      failed++;
      continue;
    }
    pages++;
    const r = absorb(f);
    process.stdout.write(`  ${code} +${r.added}（页内 ${r.total}）累计 ${store.size}\n`);
  }

  const extra = [...extraCodes].slice(0, MAX_EXTRA);
  console.log(`[harvest] 三级/四级分类候选 ${extraCodes.size} 个，补抓前 ${extra.length} 个…`);
  let i = 0;
  for (const code of extra) {
    i++;
    const f = await fetchPage(code);
    if (!f) {
      failed++;
      continue;
    }
    pages++;
    const r = absorb(f);
    if (i % 10 === 0 || r.added > 0)
      process.stdout.write(`  [${i}/${extra.length}] ${code} +${r.added} 累计 ${store.size}\n`);
  }

  const list = [...store.values()].sort((a, b) => b.sold - a.sold);
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), pages, count: list.length, products: list }, null, 1));
  console.log(`[harvest] 页面 ${pages}，失败 ${failed}，商品 ${list.length} → ${path.relative(ROOT, OUT)}`);
  const byCat = {};
  for (const p of list) byCat[p.catName] = (byCat[p.catName] || 0) + 1;
  console.log(
    '[harvest] 分类分布：',
    Object.entries(byCat)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([k, v]) => `${k}=${v}`)
      .join(' | ')
  );
};

main();
