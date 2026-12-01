from PIL import Image
p = r'F:\agent\落地页\香港pns\img\381651.jpg'
im = Image.open(p).convert('RGB')
W, H = im.size
px = im.load()
rows = []
for y in range(H):
    c = 0
    for x in range(0, W, 3):
        r, g, b = px[x, y]
        if 0.299 * r + 0.587 * g + 0.114 * b < 110:
            c += 1
    rows.append(c / (W // 3))
print('深色行分布（每 5% 高度取最大占比）:')
step = H // 20
for i in range(20):
    seg = rows[i * step:(i + 1) * step]
    print(f'  {i*5:3d}-{(i+1)*5:3d}%  max={max(seg):.2f}')
