#!/usr/bin/env node
/**
 * 商品图抓取：data/queries.json → raw/img/<id>.<ext>
 *
 *   node scripts/harvest-images.mjs                 # 全量，断点续跑
 *   node scripts/harvest-images.mjs --limit 12      # 只跑前 12 条（验证质量）
 *   node scripts/harvest-images.mjs --ids 100001,100002
 *   node scripts/harvest-images.mjs --force         # 重抓已有
 *
 * 源：Bing 图搜异步接口（cn.bing.com/images/async），逐条取候选、按图像头判尺寸，
 * 命中即下载原图（murl），失败回落 Bing 缩略图（turl, 800px）。
 * 结果落在 raw/img/，由 scripts/resize-images.ps1 统一压成 700px 的 img/<id>.jpg。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUERIES = path.join(ROOT, 'data', 'queries.json');
const OUT = path.join(ROOT, 'raw', 'img');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const opt = (name, dflt) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};

const LIMIT = Number(opt('--limit', '0')) || 0;
const IDS = (opt('--ids', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
const FORCE = flag('--force');
const CONCURRENCY = Number(opt('--concurrency', '5')) || 5;

/* ---------------- 图像探测 ---------------- */
function imageInfo(buf) {
  if (!buf || buf.length < 200) return null;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    return { type: 'png', w, h };
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const h = buf.readUInt16BE(i + 5);
        const w = buf.readUInt16BE(i + 7);
        return { type: 'jpg', w, h };
      }
      i += 2 + len;
    }
    return { type: 'jpg', w: 0, h: 0 };
  }
  // WEBP
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') {
    return { type: 'webp', w: 0, h: 0 };
  }
  // GIF
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { type: 'gif', w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchBuf(url, timeoutMs = 25000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'zh-HK,zh;q=0.9', Accept: '*/*' },
      signal: ctl.signal,
      redirect: 'follow',
    });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

async function searchCandidates(query) {
  const url =
    'https://cn.bing.com/images/async?q=' +
    encodeURIComponent(query) +
    '&first=0&count=35&mkt=zh-HK&adlt=off&mmasync=1';
  const buf = await fetchBuf(url);
  if (!buf) return [];
  const html = buf.toString('utf8');
  const out = [];
  const re = /m="(\{[^"]+?\})"/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const j = JSON.parse(decode(m[1]));
      if (j && j.murl) out.push({ murl: j.murl, turl: j.turl || '', title: j.t || '', purl: j.purl || '' });
    } catch (e) {
      /* 单条解析失败忽略 */
    }
  }
  return out;
}

const extOf = (u) => {
  const clean = u.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'png';
  if (clean.endsWith('.webp')) return 'webp';
  if (clean.endsWith('.gif')) return 'gif';
  return 'jpg';
};

const SHOP_HOST = /(hktvmall|parknshop|pns\.hk|wellcome|jd\.com|tmall|taobao|1688|amazon|fairprice|redmart|bigbasket|lakasa|lazada|shopee|yami|walmart|target|costco|sainsburys|tesco|carrefour|aeon|dah sing|citysuper|marketplace|foodpanda|deliveroo|hk01|openrice|yahoo|pchome|momoshop|carousell)/i;
const STOCK_HOST = /(nipic|zcool|veer|shutterstock|dreamstime|alamy|123rf|photophoto|tukuchina|58pic|699pic|qiantucdn|hexun|sucai|stock|depositphotos|istockphoto|gettyimages|freepik|pngtree|lovepik|dpm)/i;

const scoreCandidate = (c, brand) => {
  const t = `${c.title} ${c.purl}`.toLowerCase();
  const u = c.murl.toLowerCase();
  let s = 0;
  if (brand && t.includes(String(brand).toLowerCase())) s += 3;
  if (/\.(jpg|jpeg|png)(\?|$)/i.test(c.murl)) s += 2;
  if (SHOP_HOST.test(u + ' ' + c.purl)) s += 5;
  if (STOCK_HOST.test(u + ' ' + c.purl) || /水印|昵图|千图|摄图|素材/i.test(c.title)) s -= 6;
  if (/bing\.net|mm\.bing|tse\d/i.test(u)) s -= 1;
  if (/logo|icon|banner|favicon|广告/i.test(u + ' ' + c.title)) s -= 2;
  return s;
};

async function harvestOne(job) {
  const { id, q, cat } = job;
  const outBase = path.join(OUT, String(id));
  if (!FORCE) {
    for (const ext of ['jpg', 'png', 'webp', 'gif']) {
      const f = `${outBase}.${ext}`;
      if (fs.existsSync(f) && fs.statSync(f).size > 12000) return { id, ok: true, skipped: true };
    }
  }

  const brand = String(q).split(' ')[0];
  const tries = [q, `${q} 香港`, `${q} 包裝`, `${brand} ${cat}`];
  const tried = new Set();

  for (const query of tries) {
    if (tried.has(query)) continue;
    tried.add(query);
    let cands = await searchCandidates(query);
    if (!cands.length) {
      await sleep(400);
      continue;
    }
    cands = cands.map((c) => ({ ...c, s: scoreCandidate(c, brand) })).sort((a, b) => b.s - a.s).slice(0, 6);

    // 多下几张再挑：优先「电商域 + 尺寸够大」，否则取像素面积最大的
    const pool = [];
    for (const c of cands) {
      let buf = await fetchBuf(c.murl);
      let info = buf ? imageInfo(buf) : null;
      if (!info || info.type === 'webp' || buf.length < 9000 || (info.w && info.h && Math.min(info.w, info.h) < 220)) {
        if (c.turl) {
          const tb = await fetchBuf(c.turl.replace(/pid=\d+(\.\d+)?/, 'pid=15.1') + '&w=800&h=800&c=7');
          const ti = tb ? imageInfo(tb) : null;
          if (ti && ti.type !== 'webp' && tb.length >= 9000) {
            pool.push({ buf: tb, info: ti, url: c.turl, shop: SHOP_HOST.test(c.purl), area: (ti.w || 474) * (ti.h || 474) });
          }
        }
      } else {
        pool.push({ buf, info, url: c.murl, shop: SHOP_HOST.test(c.murl + ' ' + c.purl), area: info.w * info.h });
      }
      if (pool.length >= 4) break;
      if (pool.some((p) => p.shop && p.area >= 480 * 480)) break;
    }
    if (pool.length) {
      pool.sort((a, b) => (b.shop - a.shop) || (b.area - a.area));
      const win = pool.find((p) => p.shop && p.area >= 400 * 400) || pool.sort((a, b) => b.area - a.area)[0];
      const { buf, info, url } = win;
      const ext = info.type === 'png' ? 'png' : info.type === 'webp' ? 'webp' : info.type === 'gif' ? 'gif' : 'jpg';
      fs.writeFileSync(`${outBase}.${ext}`, buf);
      return { id, ok: true, bytes: buf.length, w: info.w, h: info.h, from: url.slice(0, 80) };
    }
    await sleep(250);
  }
  return { id, ok: false, q };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  let jobs = JSON.parse(fs.readFileSync(QUERIES, 'utf8'));
  if (IDS.length) jobs = jobs.filter((j) => IDS.includes(String(j.id)));
  if (LIMIT) jobs = jobs.slice(0, LIMIT);

  let ok = 0;
  let skip = 0;
  const failed = [];
  let idx = 0;

  const worker = async () => {
    while (idx < jobs.length) {
      const job = jobs[idx++];
      const res = await harvestOne(job);
      if (res.ok) {
        if (res.skipped) skip++;
        else ok++;
        if (!res.skipped) process.stdout.write(`  ✓ ${job.id} ${res.w}x${res.h} ${Math.round(res.bytes / 1024)}KB  ${job.q}\n`);
      } else {
        failed.push(job);
        process.stdout.write(`  ✗ ${job.id} ${job.q}\n`);
      }
    }
  };

  const started = Date.now();
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const secs = ((Date.now() - started) / 1000).toFixed(0);

  if (failed.length) {
    fs.writeFileSync(path.join(ROOT, 'raw', 'failed.json'), JSON.stringify(failed, null, 2), 'utf8');
  }
  console.log(`[harvest] 新抓 ${ok} / 已存在 ${skip} / 失败 ${failed.length} / 用时 ${secs}s`);
  if (failed.length) console.log('[harvest] 失败清单 raw/failed.json');
}

main();
