"""Packs MakeHuman's CC0 hair pictures into one sheet: brightness (the game adds the colour) and how solid each hair is."""
import sys
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT, N = sys.argv[1], sys.argv[2], 512
sheet = Image.new('RGBA', (N * 2, N * 2), (128, 128, 128, 0))
for i, name in enumerate(['short01', 'short02', 'short04']):
    im = np.asarray(Image.open(f'{SRC}/public/data/proxies/hair/{name}/textures/{name}_diffuse.png').convert('RGBA').resize((N, N))).astype(np.float32)
    a = im[..., 3] / 255; a[int(N * .955):, :int(N * .2)] = 0  # the maker's web address in the corner is not hair
    y = im[..., :3] @ np.array([.3, .59, .11], np.float32); m = (y * a).sum() / a.sum(); sd = np.sqrt((((y - m) ** 2) * a).sum() / a.sum())
    y = np.clip(128 + (y - m) / sd * 46, 20, 245)
    # spread the hair's own brightness into the empty parts, so that edges do not turn dark
    blur = lambda v: np.asarray(Image.fromarray(v.clip(0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(6))).astype(np.float32)
    y = np.where(a > .5, y, np.where(blur(a * 255) > 5, blur(y * a) * 255 / np.maximum(blur(a * 255), 5), 128)).clip(20, 245)
    q = np.dstack([y, y, y, a * 255]).astype(np.uint8); sheet.paste(Image.fromarray(q, 'RGBA'), (N * (i % 2), N * (i // 2)))
sheet.save(OUT, quality=62, alpha_quality=60, method=6)
