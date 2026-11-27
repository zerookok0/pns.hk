/**
 * PNS 原站抓取探针（一旦有可用出口 IP 就跑它）
 *
 *   PROXY=http://127.0.0.1:7890 node scripts/fetch-pns.mjs
 *   node scripts/fetch-pns.mjs --url https://www.pns.hk/zh-hk/c/1000
 *
 * 作用：把页面 HTML 存到 raw/pns/，并抽取
 *   · 分类导航（<a href*="/c/"> 与 /p/ 商品链接）
 *   · 轮播/商品图（<img src>）
 *   · JSON-LD（Product / BreadcrumbList / ItemList）
 * 输出 raw/pns/_report.json，后续 parse 直接读它。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'raw', 'pns');
const PROXY = process.env.PROXY || '';
const run = promisify(execFile);

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const argv = process.argv.slice(2);
const urls = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--url' && argv[i + 1]) urls.push(argv[++i]);
}
if (!urls.length) urls.push('https://www.pns.hk/zh-hk/', 'https://www.pns.hk/zh-hk/c/1000');

const slugOf = (u) => u.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/-+$/, '').slice(0, 80);

/** 有 PROXY 用 curl -x（真 curl 的 TLS/HTTP 更宽容），否则直连 fetch */
async function fetchPage(url) {
  if (!PROXY) {
    const res = await fetch(url, {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'zh-HK,zh;q=0.9,en;q=0.8',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });
    return { status: res.status, html: await res.text() };
  }
  const tmp = path.join(OUT, `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
  fs.mkdirSync(OUT, { recursive: true });
  const { stdout } = await run(
    'curl.exe',
    [
      '-s', '-L', '--compressed', '--max-time', '30',
      '-x', PROXY,
      '-A', UA,
      '-H', 'Accept-Language: zh-HK,zh;q=0.9,en;q=0.8',
      '-o', tmp,
      '-w', '%{http_code}',
      url,
    ],
    { maxBuffer: 1 << 26 }
  );
  const status = Number(String(stdout).trim().slice(-3)) || 0;
  let html = '';
  try {
    html = fs.readFileSync(tmp, 'utf8');
  } catch (e) {}
  try {
    fs.rmSync(tmp, { force: true });
  } catch (e) {}
  return { status, html };
}

const grab = (re, src, group = 1) => [...src.matchAll(re)].map((m) => m[group]);

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const report = { at: new Date().toISOString(), proxy: PROXY || 'direct', pages: [] };

  for (const url of urls) {
    let r;
    try {
      r = await fetchPage(url);
    } catch (e) {
      console.log(`FAIL ${url} -> ${e.message}`);
      report.pages.push({ url, error: e.message });
      continue;
    }

    if (!r.html) {
      console.log(`FAIL ${url} -> 空响应（HTTP ${r.status}）`);
      report.pages.push({ url, status: r.status, error: 'empty body' });
      continue;
    }

    const html = r.html;
    const file = path.join(OUT, `${slugOf(url)}.html`);
    fs.writeFileSync(file, html, 'utf8');

    const nav = [...new Set(grab(/href="(\/zh-hk\/c\/[^"#]+)"/g, html))].slice(0, 120);
    const products = [...new Set(grab(/href="(\/zh-hk\/p\/[^"#]+)"/g, html))].slice(0, 200);
    const imgs = [...new Set(grab(/<img[^>]+src="([^"]+)"/g, html))].slice(0, 80);
    const jsonld = grab(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g, html);
    const ldTypes = jsonld
      .map((s) => {
        try {
          const j = JSON.parse(s.trim());
          return Array.isArray(j) ? j.map((x) => x && x['@type']).join(',') : j['@type'];
        } catch (e) {
          return 'invalid';
        }
      })
      .filter(Boolean);

    const entry = {
      url,
      status: r.status,
      bytes: html.length,
      file: path.relative(ROOT, file),
      title: (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1].trim(),
      lang: (html.match(/<html[^>]*lang="([^"]+)"/i) || [, ''])[1],
      navCount: nav.length,
      productLinks: products.length,
      imgCount: imgs.length,
      jsonldTypes: ldTypes,
      navSample: nav.slice(0, 12),
      productSample: products.slice(0, 8),
      imgSample: imgs.slice(0, 8),
    };
    report.pages.push(entry);

    console.log(`[${r.status}] ${url}`);
    console.log(`  title=${entry.title}`);
    console.log(`  nav=${entry.navCount} products=${entry.productLinks} imgs=${entry.imgCount} ld=${ldTypes.join('|') || '-'}`);
    console.log(`  -> ${entry.file}`);
  }

  fs.writeFileSync(path.join(OUT, '_report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('\nreport -> raw/pns/_report.json');
};

main().catch((e) => {
  console.error('[fetch-pns]', e.message);
  process.exit(1);
});
