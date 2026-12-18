import sys, glob
from PIL import Image
pre = sys.argv[1]; out = sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
fs = sorted(glob.glob(pre + "_*.jpg"), key=lambda f: float(f[len(pre) + 1:-4]))
w, h = 270, 480
rows = (len(fs) + cols - 1) // cols
sh = Image.new("RGB", (cols * w, rows * h))
for i, f in enumerate(fs): sh.paste(Image.open(f).resize((w, h)), ((i % cols) * w, (i // cols) * h))
sh.save(out, quality=88)
