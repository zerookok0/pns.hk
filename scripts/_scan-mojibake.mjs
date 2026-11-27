import fs from 'node:fs';
import path from 'node:path';

const SUSPECT = /[鎬銆闁棣娌鑽灏卞彲鏂拌|鍟嗗搧鍏ㄧ珯]/; // 常见 UTF-8 被按 GBK 解读后的字
const files = fs.readdirSync('site').filter((f) => f.endsWith('.html'));
const bad = [];
for (const f of files) {
  const t = fs.readFileSync(path.join('site', f), 'utf8');
  const hits = (t.match(/[鎬銆闁棣娌鑽灞卞彲鏂拌鍟嗗搧鍏ㄧ珯锛鈥]/g) || []).length;
  if (hits > 3) bad.push([f, hits, t.slice(0, 40).replace(/\s+/g, ' ')]);
}
console.log('疑似乱码页面:', bad.length);
for (const [f, n, head] of bad) console.log(' ', f.padEnd(28), n, '|', head);
