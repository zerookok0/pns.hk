import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const CANDIDATES = [
  ['20260715100331', 'https://www.pns.hk/en/%E4%B8%89%E6%96%87%E6%B2%BB%E8%8A%9D%E5%A3%AB%E7%89%87-%E6%B3%95%E5%9C%8B-%E5%86%B7%E5%87%8D-0-4%C2%B0c/p/BP_392053'],
  ['20250518074929', 'https://www.pns.hk/en/%E5%A4%A7%E7%A2%97%E9%BA%B5-%E7%8F%8D%E5%91%B3%E7%89%9B%E8%82%89/p/BP_115569'],
  ['20241111103416', 'https://www.pns.hk/en/%E4%B8%AD%E8%BE%9B%E8%B1%AC%E8%82%89%E5%92%96%E5%96%B1/p/BP_463737'],
];

fs.mkdirSync('raw/pns/wb', { recursive: true });

for (const [ts, url] of CANDIDATES) {
  const wb = `https://web.archive.org/web/${ts}id_/${url}`;
  const out = `raw/pns/wb/${ts}.html`;
  let code = '';
  try {
    code = execFileSync('curl.exe', [
      '-s', '-L', '--compressed', '--max-time', '70',
      '-x', 'http://127.0.0.1:7890',
      '-o', out, '-w', '%{http_code} %{size_download}', wb,
    ], { encoding: 'utf8' }).trim();
  } catch (e) {
    code = 'ERR';
  }
  const size = fs.existsSync(out) ? fs.statSync(out).size : 0;
  console.log(code.padEnd(20), ts, size);
  if (!size) continue;
  const h = fs.readFileSync(out, 'utf8');
  const probes = {
    reviewText: h.split('reviewText').length - 1,
    reviewerName: h.split('reviewerName').length - 1,
    'reviews非空': (h.match(/"reviews":\s*\[\s*\{/g) || []).length,
    'reviews空': (h.match(/"reviews":\s*\[\s*\]/g) || []).length,
    productNumberOfReview: h.split('productNumberOfReview').length - 1,
    '評價/评论字样': (h.match(/評價|评论|review/gi) || []).length,
  };
  console.log('   ', JSON.stringify(probes));
}
