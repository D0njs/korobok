# Склеивает кадры в одну полосу: python tests/strip.py имя кадров [масштаб]
import sys
from PIL import Image
n, k = int(sys.argv[2]), float(sys.argv[3]) if len(sys.argv) > 3 else .5
ims = [Image.open(f'shots/{sys.argv[1]}-{i}.png').convert('RGB') for i in range(n)]
w, h = int(ims[0].width * k), int(ims[0].height * k)
o = Image.new('RGB', (w * n, h))
for i, m in enumerate(ims): o.paste(m.resize((w, h), Image.LANCZOS), (i * w, 0))
o.save('shots/strip.png')
