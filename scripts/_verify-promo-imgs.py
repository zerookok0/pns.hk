"""校验 8 张引流商品图：尺寸 / 白底占比 / 深色横带数（促销文案特征）"""
from PIL import Image
import os

IDS = ['113998', '154127', '162147', '349187', '381651', '391461', '434810', '463118']
IMG = r'F:\agent\落地页\香港pns\img'


def analyze(path):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    px = im.load()
    white = 0
    total = 0
    for y in range(0, H, 3):
        for x in range(0, W, 3):
            r, g, b = px[x, y]
            total += 1
            if 0.299 * r + 0.587 * g + 0.114 * b > 235:
                white += 1
    # 深色横带
    bands = []
    cur = None
    for y in range(H):
        c = 0
        for x in range(0, W, 3):
            r, g, b = px[x, y]
            if 0.299 * r + 0.587 * g + 0.114 * b < 110:
                c += 1
        v = c / (W // 3)
        if v > 0.45:
            cur = [y, y] if cur is None else [cur[0], y]
        else:
            if cur and cur[1] - cur[0] >= H * 0.05:
                bands.append(cur)
            cur = None
    if cur and cur[1] - cur[0] >= H * 0.05:
        bands.append(cur)
    return W, H, white / total, bands


print(f'{"id":8s} {"尺寸":12s} {"白底占比":>8s} {"深色横带":>8s}')
for i in IDS:
    p = os.path.join(IMG, i + '.jpg')
    if not os.path.exists(p):
        print(f'{i:8s} 缺图')
        continue
    W, H, w, bands = analyze(p)
    flag = 'OK' if w > 0.4 and len(bands) <= 1 else 'CHECK'
    print(f'{i:8s} {W}x{H:<8d} {w:8.2f} {len(bands):8d}   {flag}')
