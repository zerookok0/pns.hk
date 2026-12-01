"""裁掉 hero banner 底部「条款条」（含原站烧录的活动日期），原图保留不动。
   产出 <原文件名>-trim.png，供首页使用；日期改由站点 HTML 文案控制。
"""
from PIL import Image
import os, glob, sys

SRC = r'F:\agent\落地页\香港pns\site\assets\src'
files = [
    'HB-Food-B1G1-20261203-C.png',
    'HB-Food-Meat-20261203-C.png',
    'HB-Food-Vitasoy50-20261203-C.png',
    'HB-Food-Knorr-20261203-C.png',
    'HB-Food-Greatwall-20261203-C.png',
    'HB-Food-Garden-20261203-C.png',
]

def lum(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]

results = []
for name in files:
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        print('缺文件', name)
        continue
    im = Image.open(path).convert('RGB')
    W, H = im.size
    px = im.load()

    def row_mean(y):
        s = n = 0
        for x in range(0, W, 3):
            s += lum(px[x, y]); n += 1
        return s / n

    top = H
    for y in range(H - 1, 0, -1):
        if row_mean(y) >= 150:
            top = y + 1
            break
    # 留 2px 过渡
    cut = min(H, top + 2)
    out_name = name.replace('.png', '-trim.png')
    out = os.path.join(SRC, out_name)
    im.crop((0, 0, W, cut)).save(out, 'PNG')
    results.append((name, W, H, cut, out_name))
    print(f'{name:38s} {W}x{H} -> 裁剪到 {cut}px  ({out_name})')

print()
print('裁剪后高度集合:', sorted({r[3] for r in results}))
print('裁剪后比例:', sorted({round(r[1]/r[3], 3) for r in results}))
