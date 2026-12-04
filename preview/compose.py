import sys
from PIL import Image
out, names = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'shots/{n}.png') for n in names]
scale = 1 if ims[0].width < 500 else 0.62
ims = [i.resize((int(i.width * scale), int(i.height * scale))) for i in ims]
cols = len(ims) if ims[0].width < 500 else 2
rows = (len(ims) + cols - 1) // cols
cw, ch = max(i.width for i in ims), max(i.height for i in ims)
c = Image.new('RGB', (cols * (cw + 10), rows * (ch + 10)), 'white')
for k, i in enumerate(ims):
    c.paste(i, ((k % cols) * (cw + 10), (k // cols) * (ch + 10)))
c.save(f'shots/{out}.png')
