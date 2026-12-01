"""检测商品图里是否存在“文字带”（促销图常见：图上印着日期/文案）"""
from PIL import Image
import os, sys, glob

def text_bands(path, thresh=110, min_run=4):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    px = im.load()
    ink = []
    for y in range(H):
        c = 0
        for x in range(W):
            r, g, b = px[x, y]
            if 0.299 * r + 0.587 * g + 0.114 * b < thresh:
                c += 1
        ink.append(c / W)
    # 连续“有墨”行 → 候选文字带
    bands = []
    cur = None
    for y, v in enumerate(ink):
        if v > 0.06:
            cur = [y, y] if cur is None else [cur[0], y]
        else:
            if cur and cur[1] - cur[0] >= min_run:
                bands.append(cur)
            cur = None
    if cur and cur[1] - cur[0] >= min_run:
        bands.append(cur)
    return W, H, bands, ink

targets = sys.argv[1:] or [
    r'F:\agent\落地页\香港pns\img\113998.jpg',
    r'F:\agent\落地页\香港pns\img\154127.jpg',
    r'F:\agent\落地页\香港pns\img\381651.jpg',
    r'F:\agent\落地页\香港pns\img\434810.jpg',
    r'F:\agent\落地页\香港pns\img\463118.jpg',
    r'F:\agent\落地页\香港pns\img\162147.jpg',
    r'F:\agent\落地页\香港pns\img\349187.jpg',
    r'F:\agent\落地页\香港pns\img\391461.jpg',
]

for p in targets:
    if not os.path.exists(p):
        print('缺图', p)
        continue
    W, H, bands, ink = text_bands(p)
    maxink = max(ink) if ink else 0
    # 若文件里带 "_d250" 之类的来源提示无法得知；这里只看文字带
    print(f'{os.path.basename(p):14s} {W}x{H}  最大墨占比={maxink:.2f}  候选文字带={len(bands)}  {bands[:6]}')
