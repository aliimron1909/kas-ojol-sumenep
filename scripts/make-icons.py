"""Membuat semua ikon aplikasi dari satu gambar sumber (data/ikon-sumber.jpg).
Jalankan: python3 scripts/make-icons.py  (perlu Pillow). Hasil sudah di-commit."""
import struct, io
from PIL import Image, ImageDraw, ImageFilter

SRC = "data/ikon-sumber.jpg"
OUT = "public/icons"
im = Image.open(SRC).convert("RGB")
w, h = im.size
px = im.load()
dark = lambda x, y: min(px[x, y]) < 215
xs = [x for x in range(w) if any(dark(x, y) for y in range(0, h, 4))]
ys = [y for y in range(h) if any(dark(x, y) for x in range(0, w, 4))]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
top = [x for x in range(w) if dark(x, y0 + 1)]
radius = max(40, min(top) - x0 + 4)
INSET = 22
art = im.crop((x0 + INSET, y0 + INSET, x1 + 1 - INSET, y1 + 1 - INSET))
side = min(art.size)
art = art.crop((0, 0, side, side))

def rounded(img, r_ratio, feather=0):
    n = img.size[0]
    scale = 4
    mask = Image.new("L", (n * scale, n * scale), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, n * scale - 1, n * scale - 1), radius=int(n * scale * r_ratio), fill=255)
    mask = mask.resize((n, n), Image.LANCZOS)
    if feather:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out

ratio = (radius - INSET) / side * 0.9
def sized(n):
    return art.resize((n, n), Image.LANCZOS)

# Warna sudut (sedikit ke dalam, di luar lengkung) untuk latar maskable/apple
def corner_colors():
    o = int(side * 0.12)
    return [art.getpixel(p) for p in [(o, o), (side - o, o), (o, side - o), (side - o, side - o)]]
c = corner_colors()

def gradient(n):
    g = Image.new("RGB", (n, n))
    gp = g.load()
    for y in range(n):
        v = y / (n - 1)
        for x in range(n):
            u = x / (n - 1)
            gp[x, y] = tuple(round((c[0][i] * (1 - u) + c[1][i] * u) * (1 - v) + (c[2][i] * (1 - u) + c[3][i] * u) * v) for i in range(3))
    return g

icon_ratio = ratio
rounded(sized(192), icon_ratio).save(f"{OUT}/icon-192.png")
rounded(sized(512), icon_ratio).save(f"{OUT}/icon-512.png")

# maskable: seni 70% di tengah latar penuh (aman dipotong bentuk apa pun)
m = gradient(512)
inner = rounded(sized(358), 0.27, 4)
m.paste(inner, ((512 - 358) // 2, (512 - 358) // 2), inner)
m.save(f"{OUT}/maskable-512.png")

# apple: latar penuh tanpa transparansi, seni 92%
a = gradient(180)
ai = rounded(sized(166), 0.27, 2)
a.paste(ai, ((180 - 166) // 2, (180 - 166) // 2), ai)
a.save(f"{OUT}/apple-icon.png")

# favicon.ico: PNG di dalam ICO (16, 32, 48)
sizes = [16, 32, 48]
blobs = []
for s in sizes:
    b = io.BytesIO()
    rounded(sized(s), icon_ratio).save(b, "PNG")
    blobs.append(b.getvalue())
hdr = struct.pack("<HHH", 0, 1, len(sizes))
off = 6 + 16 * len(sizes)
ent = b""
for s, d in zip(sizes, blobs):
    ent += struct.pack("<BBBBHHII", s, s, 0, 0, 1, 32, len(d), off)
    off += len(d)
open("public/favicon.ico", "wb").write(hdr + ent + b"".join(blobs))
print("radius", radius, "ratio", round(ratio, 3), "corners", c)
