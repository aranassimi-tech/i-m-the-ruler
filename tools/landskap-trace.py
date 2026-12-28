#!/usr/bin/env python3
"""Sketch the 25 landskap from the Director's picture into data/placeholders.js. STAND-INS, not history.

    python3 tools/landskap-trace.py <picture.png> [preview.png]

1. Finds the flat colour regions, closes labels and border lines, drops specks.
2. Tidies by hand (PATCH, GROW): thin islands are drawn wider than life so a thumb and houses fit.
3. Walks the outlines, straightens every shared border once so neighbours always fit, and writes the paths.
Also writes tools/landskap-links.json: which regions touch in the picture. A first guess, not a source.
Needs Pillow and numpy.
"""
import json, os, sys
from collections import Counter, defaultdict
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SCALE = 1.5   # map pixels per picture pixel
EPS = 1.05    # how far a straightened line may stray, in picture pixels
# id: (colour in the picture, a point near its middle)
SEED = {
    'skane': ('aaeeff', 66, 521), 'blekinge': ('d7eef4', 100, 506), 'smaland': ('d5f6ff', 96, 472), 'oland': ('aaeeff', 133, 492),
    'gotland': ('80e5ff', 173, 455), 'halland': ('afdde9', 49, 481), 'bohuslan': ('d7eef4', 28, 420), 'dalsland': ('d5f6ff', 40, 404),
    'vastergotland': ('aaeeff', 61, 437), 'ostergotland': ('aaeeff', 112, 424), 'narke': ('ffe680', 99, 397), 'varmland': ('ffeeaa', 61, 365),
    'sodermanland': ('ffeeaa', 136, 397), 'uppland': ('ffdd55', 154, 362), 'vastmanland': ('fff6d5', 112, 371), 'dalarna': ('ffe680', 87, 322),
    'gastrikland': ('decd87', 133, 336), 'halsingland': ('e9ddaf', 121, 293), 'harjedalen': ('decd87', 71, 268), 'jamtland': ('e9ddaf', 90, 220),
    'medelpad': ('efe5c5', 125, 261), 'angermanland': ('decd87', 147, 221), 'vasterbotten': ('e9ddaf', 188, 178), 'norrbotten': ('decd87', 216, 101),
    'lappland': ('efe5c5', 155, 105),
}
IDS = list(SEED)
# Middle of each name, in picture pixels: on the land where it fits, at sea beside the small ones
LABEL = {
    'skane': (64, 517), 'blekinge': (105, 519), 'smaland': (96, 466), 'oland': (137, 523), 'gotland': (172, 485), 'halland': (30, 489),
    'bohuslan': (11, 440), 'dalsland': (41, 394), 'vastergotland': (62, 436), 'ostergotland': (113, 417), 'narke': (99, 392), 'varmland': (57, 371),
    'sodermanland': (146, 410), 'uppland': (156, 360), 'vastmanland': (111, 369), 'dalarna': (84, 313), 'gastrikland': (156, 323), 'halsingland': (121, 284),
    'harjedalen': (70, 262), 'jamtland': (88, 212), 'medelpad': (123, 252), 'angermanland': (147, 214), 'vasterbotten': (188, 172), 'norrbotten': (216, 106),
    'lappland': (150, 98),
}
GROW = {'oland': 2, 'gotland': 1}             # pixels added all round, over water only
PATCH = [('blekinge', 88, 511, 97, 514), ('blekinge', 99, 511, 112, 515), ('blekinge', 104, 514, 109, 517),
         ('uppland', 184, 366, 187, 369), ('uppland', 181, 374, 185, 377), ('uppland', 187, 376, 190, 380), ('uppland', 182, 382, 186, 385),
         ('sodermanland', 172, 399, 175, 402), ('ostergotland', 139, 418, 142, 422), ('bohuslan', 15, 416, 17, 420), ('bohuslan', 17, 436, 20, 439)]
# (boxes added over water: id, x0, y0, x1, y1)
# The neighbours, sketched freely in picture pixels (Norway, Finland, a corner of Denmark)
AROUND = [
    [(-60, -60), (330, -60), (330, 250), (300, 246), (284, 226), (272, 204), (276, 184), (262, 170), (264, 156), (254, 152), (250, 144), (236, 130), (230, 100), (226, 60), (208, 45),
     (180, 60), (145, 70), (125, 110), (108, 180), (80, 215), (64, 260), (56, 330), (40, 385), (26, 392), (18, 386), (14, 372), (9, 377), (10, 358), (4, 346), (-2, 356), (0, 380),
     (-8, 398), (-22, 408), (-60, 414)],
    [(330, 262), (318, 274), (322, 292), (310, 312), (314, 336), (302, 352), (308, 372), (330, 380)],
    [(-60, 452), (-20, 446), (-4, 440), (2, 452), (-6, 470), (4, 488), (-4, 506), (-14, 520), (-10, 540), (-22, 560), (-20, 610), (-60, 610)],
    [(14, 512), (28, 506), (36, 514), (34, 530), (38, 544), (28, 556), (14, 550), (8, 532)],
]


def regions(path):
    im = np.array(Image.open(path).convert('RGBA')).astype(int)
    h, w = im.shape[:2]
    cols = sorted({c for c, _, _ in SEED.values()})
    pal = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in cols])
    d = np.abs(im[:, :, None, :3] - pal).sum(-1)
    k = d.argmin(-1)
    k[(d.min(-1) > 14) | (im[:, :, 3] < 200)] = -1
    lab = np.full((h, w), -1)
    for pts, c in comps(k):
        if c < 0 or len(pts) < 4: continue
        my, mx = np.mean(pts, 0)
        i = min((i for i in range(len(IDS)) if SEED[IDS[i]][0] == cols[c]), key=lambda i: (SEED[IDS[i]][1] - mx) ** 2 + (SEED[IDS[i]][2] - my) ** 2)
        for y, x in pts: lab[y, x] = i
    land = im[:, :, 3] > 120
    for _ in range(9):   # letters and lines close from the sides; a letter out at sea has too few neighbours to join
        new = lab.copy()
        for y, x in zip(*np.where((lab < 0) & land)):
            n = Counter(int(v) for v in lab[max(0, y - 1):y + 2, max(0, x - 1):x + 2].ravel() if v >= 0)
            if sum(n.values()) >= 3: new[y, x] = n.most_common(1)[0][0]
        lab = new
    lab = np.pad(lab, 12, constant_values=-1)
    for _ in range(2):   # rub off the scan's stubble
        new = lab.copy()
        for y in range(1, lab.shape[0] - 1):
            for x in range(1, lab.shape[1] - 1):
                a = lab[y - 1:y + 2, x - 1:x + 2]
                if (a == lab[y, x]).sum() < 5: new[y, x] = Counter(a.ravel().tolist()).most_common(1)[0][0]
        lab = new
    for i, n in GROW.items():
        i = IDS.index(i)
        for step in range(n):
            m = lab == i; g = m.copy()
            g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
            o = (lab >= 0) & (lab != i)
            for _ in range(3): o[1:] |= o[:-1].copy(); o[:-1] |= o[1:].copy(); o[:, 1:] |= o[:, :-1].copy(); o[:, :-1] |= o[:, 1:].copy()
            lab[g & (lab < 0) & ~o] = i   # keep a strait
    specks(lab)
    for i, x0, y0, x1, y1 in PATCH:
        a = lab[y0 + 12:y1 + 12, x0 + 12:x1 + 12]; new = a < 0
        if x1 - x0 < 5: new[0, 0] = new[-1, -1] = new[(0, -1) if x0 % 2 else (-1, 0)] = False   # islets get broken corners
        a[new] = IDS.index(i)
    return lab


def specks(lab):   # of land go, of water fill
    for pts, c in comps(lab):
        if len(pts) >= (14 if c >= 0 else 16): continue
        near = Counter(int(lab[y + j, x + i]) for y, x in pts for j, i in ((0, 1), (1, 0), (0, -1), (-1, 0)) if lab[y + j, x + i] != c)
        for y, x in pts: lab[y, x] = near.most_common(1)[0][0]


def comps(a):
    """Connected parts of equal value -> (points, value); -1 only when it is enclosed or asked for."""
    h, w = a.shape; seen = np.zeros((h, w), bool); out = []
    for y in range(h):
        for x in range(w):
            if seen[y, x]: continue
            v = a[y, x]; seen[y, x] = True; st = [(y, x)]; pts = []
            while st:
                q = st.pop(); pts.append(q)
                for r in ((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)):
                    if 0 <= r[0] < h and 0 <= r[1] < w and not seen[r] and a[r] == v: seen[r] = True; st.append(r)
            out.append((pts, int(v)))
    return [o for o in out if o[1] >= 0 or len(o[0]) < h * w / 3]


def straighten(p):
    """Douglas-Peucker on one open line."""
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]; L = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5
    d = [abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / L if L else ((x - x1) ** 2 + (y - y1) ** 2) ** .5 for x, y in p]
    i = max(range(len(p)), key=d.__getitem__)
    return [p[0], p[-1]] if d[i] <= EPS else straighten(p[:i + 1])[:-1] + straighten(p[i:])


def outlines(lab):
    h, w = lab.shape; deg = defaultdict(set)
    for y in range(1, h):
        for x in range(1, w):
            if lab[y, x] != lab[y, x - 1]: deg[(x, y)].add((x, y + 1)); deg[(x, y + 1)].add((x, y))
            if lab[y, x] != lab[y - 1, x]: deg[(x, y)].add((x + 1, y)); deg[(x + 1, y)].add((x, y))
    node = {p for p, n in deg.items() if len(n) != 2}
    done = {}
    def line(p):   # the same border gives the same line from either side
        key = min(tuple(p), tuple(p[::-1]))
        if key not in done:
            k = list(key)
            done[key] = straighten(k) if k[0] != k[-1] else straighten(k[:len(k) // 2 + 1])[:-1] + straighten(k[len(k) // 2:])
        r = done[key]
        return r if tuple(p) == key else r[::-1]
    res = {}
    for i, name in enumerate(IDS):
        nxt = defaultdict(list)   # edges with the area on the right hand
        for y, x in zip(*np.where(lab == i)):
            if lab[y - 1, x] != i: nxt[(x, y)].append((x + 1, y))
            if lab[y, x + 1] != i: nxt[(x + 1, y)].append((x + 1, y + 1))
            if lab[y + 1, x] != i: nxt[(x + 1, y + 1)].append((x, y + 1))
            if lab[y, x - 1] != i: nxt[(x, y + 1)].append((x, y))
        rings = []
        while nxt:
            start = next(iter(nxt)); r = [start]; p = start; came = None
            while True:
                opts = nxt[p]
                if len(opts) > 1 and came:   # two corners touch: turn right, stay with the same piece
                    dx, dy = p[0] - came[0], p[1] - came[1]; q = (p[0] - dy, p[1] + dx); q = q if q in opts else opts[0]
                else: q = opts[0]
                opts.remove(q)
                if not opts: del nxt[p]
                came, p = p, q; r.append(p)
                if p == start: break
            r = r[:-1]
            cut = [k for k, q in enumerate(r) if q in node]
            if not cut:
                m = r.index(min(r)); r = r[m:] + r[:m] + [min(r)]; ring = line(r)[:-1]
            else:
                r = r[cut[0]:] + r[:cut[0]]; cut = [k - cut[0] for k in cut] + [len(r)]; r.append(r[0]); ring = []
                for a, b in zip(cut, cut[1:]): ring += line(r[a:b + 1])[:-1]
            if len(ring) > 2: rings.append(ring)
        res[name] = rings
    return res


def main():
    lab = regions(sys.argv[1]); out = outlines(lab)
    fmt = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
    path = lambda rings, o=12: ''.join('M' + 'L'.join(fmt((x - o) * SCALE) + ' ' + fmt((y - o) * SCALE) for x, y in r) + 'Z' for r in rings)
    t = ['var R = globalThis.R = globalThis.R || {};',
         '// STAND-INS, NOT HISTORY. The only file that may hold them; each entry says placeholder:true.',
         "// Sketched from the Director's picture by tools/landskap-trace.py: recognisable, not measured, no border is exact.",
         '// Small islands are drawn larger than life. Paths are in map pixels, M, L and Z only. labelAt = middle of the name.',
         'R.placeholders = {']
    t += ["  'people-1950-%s': { placeholder: true, weight: 1 }," % i for i in IDS]
    for i in IDS:
        t.append("  'border-%s': { placeholder: true, labelAt: [%d, %d],\n    path: '%s' }," % (i, LABEL[i][0] * SCALE, LABEL[i][1] * SCALE, path(out[i])))
    t.append("  'around-1950': { placeholder: true,\n    path: '%s' },\n};\n" % path(AROUND, 0))
    open(os.path.join(HERE, '../game/js/data/placeholders.js'), 'w').write('\n'.join(t))

    touch = Counter()
    for a, b in ((lab[:, 1:], lab[:, :-1]), (lab[1:], lab[:-1])):
        for p, q in zip(a[(a != b) & (a >= 0) & (b >= 0)], b[(a != b) & (a >= 0) & (b >= 0)]): touch[tuple(sorted((int(p), int(q))))] += 1
    json.dump({'note': 'Which regions touch in the picture, and for how many picture pixels. A guess to compare with, never a source.',
               'touch': [{'a': IDS[a], 'b': IDS[b], 'pixels': n} for (a, b), n in sorted(touch.items())],
               'none': [i for k, i in enumerate(IDS) if not any(k in p for p in touch)]}, open(os.path.join(HERE, 'landskap-links.json'), 'w'), indent=1)
    for i, n in enumerate(IDS): print(n, int((lab == i).sum()), 'px,', sum(map(len, out[n])), 'points')
    print(len(touch), 'links;', os.path.getsize(os.path.join(HERE, '../game/js/data/placeholders.js')), 'bytes')
    if len(sys.argv) > 2:
        c = np.array([[47, 111, 159]] + [[int(SEED[i][0][j:j + 2], 16) for j in (0, 2, 4)] for i in IDS], np.uint8)
        Image.fromarray(c[lab + 1]).resize((lab.shape[1] * 3, lab.shape[0] * 3), 0).save(sys.argv[2])


if __name__ == '__main__': main()
