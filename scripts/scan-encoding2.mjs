import fs from 'node:fs';
import path from 'node:path';

/* GBK 误读常见的“合法但无意义”汉字集合（用于发现编码损坏的文件） */
const BADCHARS = /[鍟嗗搧璇勪环鈥鎬閵銆锛涓绔璐鍝佸厓鍙ユ伅鐢ㄦ埛鐨勬槸鍦ㄦ湁涓嶄簡涓婁笅澶氬皯鐐逛簡]/g;

const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d)) {
    const full = path.join(d, f);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full);
    else if (/\.(html|js|css|json|mjs)$/.test(f)) files.push(full);
  }
};
walk('site');

const bad = [];
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  const m = t.match(BADCHARS) || [];
  if (m.length > 3) bad.push([f, m.length, t.slice(0, 60).replace(/\s+/g, ' ')]);
}
bad.sort((a, b) => b[1] - a[1]);
console.log('疑似编码损坏:', bad.length, '个文件');
for (const [f, n, head] of bad) console.log(' ', String(n).padStart(4), f.padEnd(34), '|', head);
