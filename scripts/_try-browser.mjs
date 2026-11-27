import { openBrowser } from './browser.mjs';
import fs from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const jar = [];
for (const line of fs.readFileSync('raw/pns/ck-fresh.txt', 'utf8').split(/\r?\n/)) {
  if (!line || line.startsWith('#')) continue;
  const p = line.split('\t');
  if (p.length < 7) continue;
  jar.push({ domain: p[0], path: p[2], secure: p[3] === 'TRUE', name: p[5], value: p[6] });
}

const tries = [
  { name: 'headless-new + disable-http2', opts: { extraArgs: ['--disable-http2', '--disable-blink-features=AutomationControlled'] } },
  { name: 'headless-old', opts: { headless: 'old', extraArgs: ['--disable-blink-features=AutomationControlled'] } },
  { name: 'headless-new + proxy', opts: { proxy: 'http://127.0.0.1:7890', extraArgs: ['--disable-blink-features=AutomationControlled'] } },
];

for (const t of tries) {
  let b;
  try {
    b = await openBrowser({ width: 1440, height: 1000, ...t.opts });
    await b.setUA(UA);
    await b.setCookies(jar);
    await b.goto('https://www.pns.hk/zh-hk/', 8000);
    const s = await b.eval(`return { url: location.href, len: (document.body?document.body.innerText:'').length, title: document.title, head: (document.body?document.body.innerText:'').slice(0,50) };`);
    console.log(t.name.padEnd(30), JSON.stringify(s));
    if (s.len > 2000) { console.log('>>> 成功，用这个方案抓 CSS'); await b.shot('raw/pns/live/_live-ok.png'); }
    await b.close();
  } catch (e) {
    console.log(t.name.padEnd(30), 'ERR', String(e.message).slice(0, 100));
    try { await b?.close(); } catch (e2) {}
  }
}
