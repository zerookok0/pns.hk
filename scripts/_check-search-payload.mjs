import fs from 'node:fs';
const p = 'raw/pns/_search-test.html';
if (!fs.existsSync(p)) { console.log('文件不存在'); process.exit(0); }
const h = fs.readFileSync(p, 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"');
console.log('大小', h.length, '| sellQuantity 出现:', (h.match(/sellQuantity/g) || []).length);
const i = h.indexOf('sellQuantity');
if (i > 0) console.log(JSON.stringify(h.slice(Math.max(0, i - 320), i + 220)));
else console.log('头部:', h.slice(0, 200).replace(/\s+/g, ' '));
