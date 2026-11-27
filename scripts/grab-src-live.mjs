#!/usr/bin/env node
/**
 * 用 curl 抓到的会话 cookie 注入真实浏览器，打开原站首页：
 *   - 截图（视觉基准）
 *   - 从 CSSOM 把**全部**样式表文本抓下来（外链 CSS 用 curl 拿会 403，但浏览器加载页面后可读）
 *   - 量关键元素几何（logo/搜索/导航/轮播/卡片）
 *
 *   node scripts/grab-src-live.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { openBrowser } from './browser.mjs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const JAR = 'raw/pns/ck-fresh.txt';
const OUT = 'raw/pns/live';

fs.mkdirSync(OUT, { recursive: true });

/* Netscape cookie jar → CDP cookie 列表 */
const parseJar = (file) => {
  const list = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const p = line.split('\t');
    if (p.length < 7) continue;
    list.push({ domain: p[0], path: p[2], secure: p[3] === 'TRUE', name: p[5], value: p[6], httpOnly: false });
  }
  return list;
};

const b = await openBrowser({ width: 1440, height: 1000 });
await b.setUA(UA);
const cookies = parseJar(JAR);
const n = await b.setCookies(cookies);
console.log('cookies injected:', n, '/', cookies.length);

await b.goto('https://www.pns.hk/zh-hk/', 9000);
const state = await b.eval(`
  return {
    title: document.title,
    url: location.href,
    bodyLen: (document.body && document.body.innerText || '').length,
    head: (document.body && document.body.innerText || '').slice(0, 80),
    sheets: document.styleSheets.length,
    imgs: document.images.length,
  };`);
console.log('state:', JSON.stringify(state));

if (state.bodyLen > 2000) {
  /* CSSOM 抓全部 CSS */
  const css = await b.eval(`
    let out = [];
    for (const s of document.styleSheets) {
      try {
        const rules = s.cssRules;
        out.push('/* ==== ' + (s.href || 'inline') + ' ==== */');
        for (const r of rules) out.push(r.cssText);
      } catch (e) { out.push('/* blocked: ' + (s.href || 'inline') + ' */'); }
    }
    return out.join('\\n');`);
  fs.writeFileSync(path.join(OUT, 'all.css'), css, 'utf8');
  console.log('CSS 抓取:', (css.length / 1024).toFixed(0) + ' KB →', path.join(OUT, 'all.css'));

  /* 关键元素几何 + 计算样式 */
  const geo = await b.eval(`
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { sel, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
               font: cs.fontSize + '/' + cs.fontWeight, color: cs.color, bg: cs.backgroundColor,
               display: cs.display, padding: cs.padding, margin: cs.margin, radius: cs.borderRadius };
    };
    const sels = ['header', 'pns-navigation-bar', '.pns-navigation-bar', 'pns-header-search-box',
      'pns-header-logo img', '.Logo img', 'img[alt]', 'swiper', '.swiper', 'e2-banner',
      '.ProductPreview', '.product-item', 'footer'];
    const out = {};
    for (const s of sels) out[s] = pick(s);
    const imgs = [...document.images].slice(0, 12).map(i => ({ src: (i.currentSrc||i.src||'').slice(0,90), w: i.naturalWidth, h: i.naturalHeight, cls: i.className }));
    return { out, imgs, scrollH: document.documentElement.scrollHeight };`);
  fs.writeFileSync(path.join(OUT, 'geometry.json'), JSON.stringify(geo, null, 1), 'utf8');
  console.log('geometry →', path.join(OUT, 'geometry.json'));
  console.log(JSON.stringify(geo.out).slice(0, 900));

  await b.shot(path.join(OUT, 'src-home-1440.png'));
  await b.shot(path.join(OUT, 'src-home-full.png'), { full: true });
  console.log('截图完成');
} else {
  await b.shot(path.join(OUT, '_blocked.png'));
  console.log('被拦，截图存 _blocked.png');
}

console.log('errors', b.consoleErrors(0).slice(0, 3));
await b.close();
