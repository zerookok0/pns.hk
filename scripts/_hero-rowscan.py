"""逐行分析 hero banner 底部（600..719），找出条款条与文字行"""
from PIL import Image
import sys

path = sys.argv[1] if len(sys.argv) > 1 else r'F:\agent\落地页\香港pns\site\assets\src\HB-Food-B1G1-20261203-C.png'
im = Image.open(path).convert('RGB')
W, H = im.size
px = im.load()

print(f'{path.split(chr(92))[-1]}  {W}x{H}')
print(' y   meanRGB          maxLum  darkFrac  brightFrac')
for y in range(600, H):
    rs = gs = bs = 0
    ml = -1
    dark = bright = 0
    n = 0
    for x in range(0, W, 2):
        r, g, b = px[x, y]
        rs += r; gs += g; bs += b; n += 1
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        if lum > ml: ml = lum
        if lum < 80: dark += 1
        if lum > 150: bright += 1
    mean = (rs // n, gs // n, bs // n)
    print(f'{y:4d} {str(mean):16s} {ml:6.0f}  {dark/n:8.2f}  {bright/n:9.2f}')
