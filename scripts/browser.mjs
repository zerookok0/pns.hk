/**
 * 轻量 CDP 封装（Edge / Chrome headless）：navigate / evaluate / screenshot / 点击
 *   import { openBrowser } from './browser.mjs';
 *   const b = await openBrowser({ width: 1440, height: 900 });
 *   await b.goto(url); await b.eval('document.title'); await b.shot('preview/home.png'); await b.close();
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BROWSERS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser(opts = {}) {
  const bin = BROWSERS.find((p) => fs.existsSync(p));
  if (!bin) throw new Error('找不到 Edge / Chrome');

  const port = 9400 + Math.floor(Math.random() * 300);
  const profile = path.join(process.env.TEMP || '.', `pns-cdp-${Date.now()}`);
  const width = opts.width || 1440;
  const height = opts.height || 900;

  const child = spawn(
    bin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--disable-features=Translate,MediaRouter',
      ...(opts.proxy ? [`--proxy-server=${opts.proxy}`, '--proxy-bypass-list=<-loopback>'] : []),
      ...(opts.noProxy ? ['--no-proxy-server'] : []),
      ...(opts.extraArgs || []),
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let ws = null;
  for (let i = 0; i < 60 && !ws; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) ws = page.webSocketDebuggerUrl;
    } catch (e) {}
    if (!ws) await sleep(250);
  }
  if (!ws) throw new Error('CDP 未就绪');

  const socket = new WebSocket(ws);
  await new Promise((r, j) => {
    socket.addEventListener('open', r);
    socket.addEventListener('error', j);
  });

  let id = 0;
  const pending = new Map();
  const events = [];
  socket.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) {
      events.push({ method: msg.method, params: msg.params });
      if (events.length > 4000) events.splice(0, 2000);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      socket.send(JSON.stringify({ id: mid, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  const api = {
    send,
    get eventCount() {
      return events.length;
    },
    eventsSince(n) {
      return events.slice(n);
    },
    requests(since = 0) {
      return events
        .slice(since)
        .filter((e) => e.method === 'Network.requestWillBeSent')
        .map((e) => ({ url: e.params.request.url, method: e.params.request.method }));
    },
    consoleErrors(since = 0) {
      return events
        .slice(since)
        .filter((e) => e.method === 'Runtime.exceptionThrown')
        .map((e) => (e.params.exceptionDetails && e.params.exceptionDetails.text) || 'exception');
    },
    async viewport(w, h, mobile) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: !!mobile,
      });
    },
    /** 注入 cookie（[{name,value,domain,path,secure,httpOnly}]），用于复用 curl 抓到的会话 */
    async setCookies(cookies) {
      let ok = 0;
      for (const c of cookies) {
        try {
          await send('Network.setCookie', {
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path || '/',
            secure: !!c.secure,
            httpOnly: !!c.httpOnly,
          });
          ok++;
        } catch (e) {}
      }
      return ok;
    },
    async setUA(ua) {
      await send('Emulation.setUserAgentOverride', {
        userAgent: ua,
        acceptLanguage: 'zh-HK,zh;q=0.9,en;q=0.8',
        platform: 'Win32',
      });
    },
    async goto(url, waitMs = 1800) {
      await send('Page.navigate', { url });
      await sleep(waitMs);
    },
    async eval(expr) {
      const res = await send('Runtime.evaluate', {
        expression: `(async () => { ${expr} })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'eval error');
      return res.result.value;
    },
    async shot(file, opts2 = {}) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const params = { format: 'png', captureBeyondViewport: !!opts2.full };
      if (opts2.clip) params.clip = opts2.clip;
      const res = await send('Page.captureScreenshot', params);
      fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
      return file;
    },
    async click(selector) {
      return api.eval(`const el=document.querySelector(${JSON.stringify(selector)});
        if(!el) return 'no-el'; el.scrollIntoView({block:'center'}); el.click(); return 'ok';`);
    },
    async waitFor(expr, timeoutMs = 8000) {
      const started = Date.now();
      while (Date.now() - started < timeoutMs) {
        if (await api.eval(`return !!(${expr})`)) return true;
        await sleep(200);
      }
      return false;
    },
    async close() {
      try {
        socket.close();
      } catch (e) {}
      try {
        child.kill();
      } catch (e) {}
      await sleep(300);
      try {
        fs.rmSync(profile, { recursive: true, force: true });
      } catch (e) {}
    },
  };

  return api;
}
