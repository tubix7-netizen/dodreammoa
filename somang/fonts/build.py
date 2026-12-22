"""Build the two fonts of 소망의 마을.

    python3 build.py Jua-Regular.ttf

jua.woff2           Jua (SIL OFL 1.1, see OFL.txt) cut down to the characters
                    the game's own files use.
somang-icons.woff2  The game's own symbols, drawn below. Stars, hearts and
                    notes are layered colour glyphs (COLR v0); arrows, ticks
                    and crosses take the colour of the text around them. They
                    sit on the ordinary code points, so a star in a sentence is
                    this star everywhere.
"""
import math
import sys
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.transform import Transform
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

here = Path(__file__).resolve().parent
game = here.parent
ME = None  # The colour of the surrounding text.
K = .5523


# ---------------------------------------------------------------- shapes
# Everything is drawn on a 100 x 100 square, y down.
def dot(x, y, rx, ry=None):
    ry = ry or rx
    a, b = rx * K, ry * K
    return (f'M{x+rx} {y}C{x+rx} {y+b} {x+a} {y+ry} {x} {y+ry}C{x-a} {y+ry} {x-rx} {y+b} {x-rx} {y}'
            f'C{x-rx} {y-b} {x-a} {y-ry} {x} {y-ry}C{x+a} {y-ry} {x+rx} {y-b} {x+rx} {y}Z')


def bar(x0, y0, x1, y1, w):
    """A round-ended stroke."""
    r, t = w / 2, math.atan2(y1 - y0, x1 - x0)
    c, s = math.cos(t), math.sin(t)

    def at(x, y, u, v):
        return f'{x+u*c-v*s:.2f} {y+u*s+v*c:.2f}'
    k = r * K
    return ('M' + at(x0, y0, 0, -r) + 'L' + at(x1, y1, 0, -r)
            + 'C' + at(x1, y1, k, -r) + ' ' + at(x1, y1, r, -k) + ' ' + at(x1, y1, r, 0)
            + 'C' + at(x1, y1, r, k) + ' ' + at(x1, y1, k, r) + ' ' + at(x1, y1, 0, r)
            + 'L' + at(x0, y0, 0, r)
            + 'C' + at(x0, y0, -k, r) + ' ' + at(x0, y0, -r, k) + ' ' + at(x0, y0, -r, 0)
            + 'C' + at(x0, y0, -r, -k) + ' ' + at(x0, y0, -k, -r) + ' ' + at(x0, y0, 0, -r) + 'Z')


def line(w, *points):
    return ''.join(bar(*a, *b, w) for a, b in zip(points, points[1:]))


def arc(cx, cy, r, a0, a1, w, n=12):
    pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    return line(w, *pts)


def rounded(points, r):
    """A polygon with every corner rounded off."""
    out, n = '', len(points)
    for i, p in enumerate(points):
        a, b = points[i - 1], points[(i + 1) % n]

        def toward(q):
            d = math.dist(p, q)
            t = min(r, d * .46) / d
            return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t
        s, e = toward(a), toward(b)
        c1 = (s[0] + (p[0] - s[0]) * .62, s[1] + (p[1] - s[1]) * .62)
        c2 = (e[0] + (p[0] - e[0]) * .62, e[1] + (p[1] - e[1]) * .62)
        out += f"{'L' if out else 'M'}{s[0]:.2f} {s[1]:.2f}C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {e[0]:.2f} {e[1]:.2f}"
    return out + 'Z'


def burst(cx, cy, r, inner, n, corner):
    return rounded([(cx + math.sin(math.pi * i / n) * (inner if i % 2 else r), cy - math.cos(math.pi * i / n) * (inner if i % 2 else r))
                    for i in range(n * 2)], corner)


def heart(cx, cy, s):
    def p(x, y):
        return f'{cx+x*s:.2f} {cy+y*s:.2f}'
    return ('M' + p(0, .92) + 'C' + p(-.2, .92) + ' ' + p(-1.12, .3) + ' ' + p(-1.12, -.3)
            + 'C' + p(-1.12, -.72) + ' ' + p(-.82, -.94) + ' ' + p(-.52, -.94)
            + 'C' + p(-.26, -.94) + ' ' + p(-.08, -.8) + ' ' + p(0, -.6)
            + 'C' + p(.08, -.8) + ' ' + p(.26, -.94) + ' ' + p(.52, -.94)
            + 'C' + p(.82, -.94) + ' ' + p(1.12, -.72) + ' ' + p(1.12, -.3)
            + 'C' + p(1.12, .3) + ' ' + p(.2, .92) + ' ' + p(0, .92) + 'Z')


def smile(x, y, k, col):
    """Two eyes and a mouth."""
    return [(dot(x - 9 * k, y, 3.6 * k, 4.4 * k) + dot(x + 9 * k, y, 3.6 * k, 4.4 * k) + arc(x, y + 3 * k, 5 * k, .35, math.pi - .35, 2.8 * k, 6), col)]


def star(rim, fill, shine, face=None):
    return [(burst(50, 53, 49, 27, 5, 13), rim), (burst(50, 52, 40, 22, 5, 11), fill), (dot(36, 42, 6.4, 4.2), shine)] + (smile(50, 54, .85, face) if face else [])


def note(col, light, heads, stems, beam=None):
    body = ''.join(dot(x, y, 14, 11) for x, y in heads) + ''.join(bar(x, y, x, y2, 8) for x, y, y2 in stems) + (beam or '')
    return [(body, col), (''.join(dot(x - 5, y - 4, 4, 2.6) for x, y in heads), light)]


def chevron(x, d, w=17, h=24):
    return line(w, (x - 9 * d, 50 - h), (x + 9 * d, 50), (x - 9 * d, 50 + h))


# code point: (advance out of 100, layers)
ICONS = {
    '★': (104, star('#E58A12', '#FFCF33', '#FFF6CC', '#8A4A0C')),
    '☆': (104, star('#D8C39C', '#F6ECD3', '#FFFFFF')),
    '♥': (100, [(heart(50, 54, 42), '#DB3F79'), (heart(50, 53, 34), '#FF86B1'), (dot(33, 38, 7, 5), '#FFE7F0')]),
    '♡': (100, [(heart(50, 54, 42), '#DDA9BC'), (heart(50, 53, 33), '#FFF1F6')]),
    '✦': (92, [(burst(46, 51, 46, 17, 4, 12), '#EE9D1A'), (burst(46, 51, 34, 13, 4, 9), '#FFE06A')]),
    '✧': (92, [(burst(46, 51, 46, 17, 4, 12), '#A992EC'), (burst(46, 51, 33, 12, 4, 9), '#FFFFFF')]),
    '♪': (82, note('#8465EE', '#D8CCFF', [(30, 78)], [(41, 76, 22)], line(9, (41, 22), (60, 34), (60, 47)))),
    '♫': (104, note('#F0609A', '#FFD3E3', [(24, 80), (70, 74)], [(35, 78, 24), (81, 72, 18)], line(13, (35, 27), (81, 20)))),
    '♩': (72, note('#F59A23', '#FFE4B5', [(30, 78)], [(41, 76, 16)])),
    '♬': (104, note('#38A5EA', '#CDEBFF', [(24, 80), (70, 74)], [(35, 78, 20), (81, 72, 14)], line(9, (35, 22), (81, 15)) + line(9, (35, 38), (81, 31)))),
    '✓': (92, [(line(19, (15, 54), (37, 75), (77, 27)), ME)]),
    '›': (56, [(chevron(27, 1), ME)]),
    '‹': (56, [(chevron(29, -1), ME)]),
    '→': (98, [(line(15, (14, 50), (80, 50)) + line(15, (56, 27), (81, 50), (56, 73)), ME)]),
    '←': (98, [(line(15, (18, 50), (84, 50)) + line(15, (42, 27), (17, 50), (42, 73)), ME)]),
    '↔': (108, [(line(14, (18, 50), (90, 50)) + line(14, (36, 30), (16, 50), (36, 70)) + line(14, (72, 30), (92, 50), (72, 70)), ME)]),
    '×': (78, [(line(17, (19, 31), (59, 71)) + line(17, (59, 31), (19, 71)), ME)]),
    '÷': (84, [(line(16, (13, 51), (71, 51)) + dot(42, 26, 10.5) + dot(42, 76, 10.5), ME)]),
    '−': (84, [(line(18, (15, 51), (69, 51)), ME)]),
    '＋': (92, [(line(19, (46, 18), (46, 84)) + line(19, (13, 51), (79, 51)), ME)]),
    '✚': (96, [(line(34, (48, 27), (48, 77)) + line(34, (23, 52), (73, 52)), '#DB3F79'), (line(20, (48, 27), (48, 77)) + line(20, (23, 52), (73, 52)), '#FF9CC0')]),
    '◩': (96, [(rounded([(8, 12), (88, 12), (88, 92), (8, 92)], 20), '#2F86D8'), (rounded([(17, 21), (79, 21), (79, 83), (17, 83)], 14), '#DDF1FF'), (rounded([(19, 23), (73, 23), (19, 77)], 9), '#5FB8FF')]),
    '━': (100, [(line(34, (24, 51), (76, 51)), '#2F86D8'), (line(20, (24, 51), (76, 51)), '#8FD0FF')]),
    '▾': (72, [(rounded([(8, 34), (64, 34), (36, 72)], 13), ME)]),
    '↩': (98, [(line(15, (36, 24), (15, 43), (36, 62)) + line(15, (17, 43), (58, 43)) + arc(58, 61, 18, -math.pi / 2, math.pi / 2, 15) + line(15, (58, 79), (38, 79)), ME)]),
    '↶': (98, [(line(15, (36, 20), (15, 39), (36, 58)) + line(15, (17, 39), (56, 39)) + arc(56, 60, 21, -math.pi / 2, .9, 15), ME)]),
}


def icons():
    order, glyphs, metrics, cmap, layers, colours = ['.notdef', 'space'], {}, {'.notdef': (600, 0), 'space': (300, 0)}, {32: 'space'}, {}, []
    glyphs['.notdef'] = glyphs['space'] = TTGlyphPen(None).glyph()

    def outline(path):
        pen = TTGlyphPen(None)
        # 100 units tall, sitting a little below the baseline like a Hangul letter.
        parse_path(path, TransformPen(Cu2QuPen(pen, 1.0, reverse_direction=True), Transform(9.4, 0, 0, -9.4, 0, 830)))
        return pen.glyph()
    for ch, (advance, parts) in ICONS.items():
        name = f'uni{ord(ch):04X}'
        width = round(advance * 9.4)
        order.append(name)
        cmap[ord(ch)] = name
        # Where colour glyphs are not supported the silhouette is shown.
        glyphs[name] = outline(parts[0][0])
        metrics[name] = (width, 0)
        if parts[0][1] is ME:
            continue
        layers[name] = []
        for i, (path, colour) in enumerate(parts):
            part = f'{name}.{i}'
            order.append(part)
            glyphs[part] = outline(path)
            metrics[part] = (width, 0)
            if colour not in colours:
                colours.append(colour)
            layers[name].append((part, colours.index(colour)))
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({g: (w, fb.font['glyf'][g].xMin if fb.font['glyf'][g].numberOfContours else 0) for g, (w, _) in metrics.items()})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({'familyName': 'Somang Icons', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=900, usWinDescent=200)
    fb.setupPost()
    fb.setupCOLR(layers)
    fb.setupCPAL([[tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.0,) for c in colours]])
    fb.font.flavor = 'woff2'
    fb.save(here / 'somang-icons.woff2')


def jua(source):
    used = set(map(chr, range(32, 127))) | set('·…“”‘’「」『』—–～')
    for f in [*game.glob('*.js'), *game.glob('*.html'), *game.glob('*.css')]:
        if f.name != 'village3d.js' and 'smoke' not in f.name:
            used |= set(f.read_text(encoding='utf-8'))
    used -= set(ICONS)
    font = TTFont(source)
    options = subset.Options(flavor='woff2', hinting=False, layout_features=['kern'], desubroutinize=True, notdef_outline=True, name_IDs=[0, 1, 2, 13, 14])
    cut = subset.Subsetter(options)
    cut.populate(text=''.join(used))
    cut.subset(font)
    font.flavor = 'woff2'
    font.save(here / 'jua.woff2')
    missing = sorted(c for c in used if '가' <= c <= '힣' and ord(c) not in font.getBestCmap())
    print('jua', len(font.getBestCmap()), 'characters; not in Jua:', ''.join(missing) or 'none')


icons()
jua(sys.argv[1])
for f in here.glob('*.woff2'):
    print(f.name, f.stat().st_size)
