"""对 hero banner 底部条款条做行/簇分析（条带顶部用亮度阈值检测）"""
from PIL import Image
import sys

path = sys.argv[1] if len(sys.argv) > 1 else r'F:\agent\落地页\香港pns\site\assets\src\HB-Food-B1G1-20261203-C.png'
im = Image.open(path).convert('RGB')
W, H = im.size
px = im.load()

def lum(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]

# 每行平均亮度
def row_mean(y):
    s = 0
    n = 0
    for x in range(0, W, 3):
        s += lum(px[x, y])
        n += 1
    return s / n

# 条带顶部：自底向上，第一行平均亮度 >= 150 的下一行
top = H
for y in range(H - 1, 0, -1):
    if row_mean(y) >= 150:
        top = y + 1
        break
print(f'条款条: y = {top} .. {H-1}  高 {H-top}px')

strip = im.crop((0, top, W, H))
sw, sh = strip.size
spx = strip.load()

rows = [sum(1 for x in range(0, sw, 2) if lum(spx[x, yy]) > 150) for yy in range(sh)]
lines = []
cur = None
for yy in range(sh):
    if rows[yy] > 2:
        cur = [yy, yy] if cur is None else [cur[0], yy]
    else:
        if cur and cur[1] - cur[0] >= 3:
            lines.append(cur)
        cur = None
if cur and cur[1] - cur[0] >= 3:
    lines.append(cur)
print(f'文字行: {lines}')

for li, (y0, y1) in enumerate(lines):
    cols = [sum(1 for yy in range(y0, y1 + 1) if lum(spx[x, yy]) > 150) for x in range(sw)]
    clusters = []
    cur = None
    gap = 0
    for x in range(sw):
        if cols[x] > 0:
            cur = [x, x] if cur is None else [cur[0], x]
            gap = 0
        else:
            if cur is not None:
                gap += 1
                if gap > 6:
                    clusters.append(cur)
                    cur = None
    if cur:
        clusters.append(cur)
    print(f'  行{li}: y={y0}..{y1} 高={y1-y0+1} 簇={len(clusters)}')
    print('     x 范围:', ', '.join(f'{a}-{b}({b-a+1})' for a, b in clusters))
