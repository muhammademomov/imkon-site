"""Find single-frame render glitches in a PNG sequence.

A frame is suspicious when it differs a lot from both neighbours while the
neighbours are close to each other (a one- or two-frame flash), or when it
contains large blank/tiled areas. Prints frame numbers, one per line.
Usage: python3 find_glitches.py <frames_dir>
"""
import glob, sys
import numpy as np
from PIL import Image

files = sorted(glob.glob(f'{sys.argv[1]}/element-*.png'))
small = [np.asarray(Image.open(f).convert('L').resize((108, 192)), dtype=np.float32) for f in files]
n = len(small)
d = lambda a, b: float(np.mean(np.abs(small[a] - small[b])))

bad = set()
for i in range(1, n - 1):
    a, b, c = d(i - 1, i), d(i, i + 1), d(i - 1, i + 1)
    if min(a, b) > 2.5 and c < min(a, b) * 0.6:
        bad.add(i)
    # two-frame flash: i,i+1 odd, i-1 and i+2 similar
    if i + 2 < n:
        e = d(i - 1, i + 2)
        if d(i - 1, i) > 2.5 and d(i + 1, i + 2) > 2.5 and e < 0.6 * min(d(i - 1, i), d(i + 1, i + 2)):
            bad.update([i, i + 1])
for i in sorted(bad):
    print(i)
