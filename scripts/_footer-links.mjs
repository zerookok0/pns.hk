import fs from 'node:fs';

/* 1) footer 里的链接（找条款/隐私真实路径） */
const f = fs.readFileSync('site/partials/footer.html', 'utf8');
const links = [...new Set([...f.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];
console.log('=== footer links ===');
console.log(links.join('\n'));

/* 2) store-finder 里的门店数量与样例 */
const s = fs.readFileSync('raw/pns/page-store-finder.html', 'utf8');
const un = s.replace(/\\u002F/g, '/').replace(/\\"/g, '"');
const names = [...un.matchAll(/"name":"([^"]{2,40})","(?:address|displayName)"/g)].map((m) => m[1]);
console.log('\n=== store-finder ===');
console.log('字节', s.length, '门店候选名', names.length);
console.log(names.slice(0, 8).join(' | '));
console.log('含 address 字段:', (un.match(/"address"/g) || []).length, '含 telephone:', (un.match(/"telephone"|"phone"/g) || []).length);
