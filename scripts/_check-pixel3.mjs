import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });
const e0 = b.eventCount;

/* 用 addScriptToEvaluateOnNewDocument 在页面脚本前挂 hook */
await b.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `
    window.__FBQ_CALLS__ = [];
    (function () {
      var orig = window.fbq;
      Object.defineProperty(window, 'fbq', {
        configurable: true,
        get: function () { return orig; },
        set: function (v) {
          orig = function () {
            try { window.__FBQ_CALLS__.push([].slice.call(arguments).map(function (a) { return typeof a === 'string' ? a : (a && a[0]) || 'obj'; }).join('|')); } catch (e) {}
            return v.apply(this, arguments);
          };
          orig.queue = v.queue || [];
        },
      });
    })();
  `,
});

await b.goto('http://127.0.0.1:4182/', 4500);
const r1 = await b.eval(`
  return {
    fbqCalls: (window.__FBQ_CALLS__ || []).slice(0, 8),
    pixelLog: (window.PNS_PIXEL && (window.PNS_PIXEL.log || []).map(function (x) { return x.name; })) || null,
    pixelKeys: window.PNS_PIXEL ? Object.keys(window.PNS_PIXEL).slice(0, 12) : null,
  };`);
console.log('首页:', JSON.stringify(r1, null, 1));

const tr = b.requests(e0).filter((x) => /facebook/.test(x.url)).map((x) => decodeURIComponent(x.url).slice(0, 100));
console.log('facebook 请求数:', tr.length);
[...new Set(tr)].slice(0, 5).forEach((u) => console.log('  ', u));
await b.close();
