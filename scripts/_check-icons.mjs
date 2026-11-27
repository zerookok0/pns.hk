import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('node', ['scripts/gen-src-header.mjs'], { stdio: 'inherit' });
const t = fs.readFileSync('site/partials/header.html', 'utf8');
const icons = [...t.matchAll(/src="([^"]*icon_[^"]*)"/g)].map((m) => m[1]);
console.log('图标引用:', icons.length);
console.log([...new Set(icons)].join('\n') || '(none)');
