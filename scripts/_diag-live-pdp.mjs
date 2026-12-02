import { openBrowser } from './browser.mjs';

const URL = process.argv[2] || 'https://kmarket.lat/product?id=104033';
const b = await openBrowser({ width: 1440, height: 1000 });
const e0 = b.eventCount;
await b.goto(URL, 6000);

const r = await b.eval(`
  return {
    title: document.title,
    rootHTML: (document.getElementById('pns-pdp-root')||{}).innerHTML ? document.getElementById('pns-pdp-root').innerHTML.slice(0,180) : null,
    pns: typeof window.PNS,
    pnsKeys: window.PNS ? Object.keys(window.PNS).slice(0, 20) : null,
    hasLoadJSON: !!(window.PNS && window.PNS.loadJSON),
    qs: window.PNS && window.PNS.qs ? window.PNS.qs('id') : null,
  };`);
console.log(JSON.stringify(r, null, 1));

const errs = b.eventsSince(e0).filter((x) => x.method === 'Runtime.exceptionThrown')
  .map((x) => (x.params.exceptionDetails.text || '') + ' @ ' + ((x.params.exceptionDetails.url || '').split('/').slice(-1)[0]) + ':' + x.params.exceptionDetails.lineNumber);
console.log('exceptions:', errs.slice(0, 5));

const failed = b.eventsSince(e0).filter((x) => x.method === 'Network.loadingFailed').map((x) => x.params.errorText);
const reqs = b.eventsSince(e0).filter((x) => x.method === 'Network.responseReceived')
  .map((x) => x.params.response.status + ' ' + x.params.response.url)
  .filter((u) => /\.json|reviews|product\.js|cat\//.test(u));
console.log('\n关键请求:');
reqs.slice(-14).forEach((x) => console.log('  ', x.slice(0, 110)));
console.log('failed:', failed.slice(0, 4));
await b.close();
