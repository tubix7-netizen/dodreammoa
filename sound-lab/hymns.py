"""Arranges and renders the hymn tracks of the drum game (둥둥 찬송 북).

    python3 hymns.py list            what will be made
    python3 hymns.py render [id..]   render the tracks to somang/audio/hymn/
    python3 hymns.py songs           write somang/hymn-songs.js (what the game reads)

Each track is one old tune (hymn_tunes.py) in one of nine band styles. The band
is written here part by part and played through the MuseScore General SoundFont.
Every part is levelled by loudness for its role, so a tune is always on top.
A track opens with one bar of clicks; the game finds the first click in the
decoded file to know exactly where the music starts on that device.
"""
import json, os, random, sys
import numpy as np
from lab import *
from theory import *
from hymn_tunes import TUNES

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'somang', 'audio', 'hymn')
LEAD = .35          # seconds before the first click

# ------------------------------------------------------------------ tunes

def pitch(s):
    n = s[:-1]
    return NAMES[n] + 12 * (int(s[-1]) + 1)


def tune(k):
    """notes [(beat, beats, midi)] from the first downbeat (a pickup is negative),
    chords [(beat, beats, symbol)], bars."""
    t = TUNES[k]
    sc, m = t.get('sc', 1), t['m']
    b, notes = -t['pick'], []
    for tok in t['mel'].replace('|', ' ').split():
        p, d = (tok.split(':') + ['1'])[:2]
        d = float(d) * sc
        if p != 'r':
            notes.append((round(b, 4), d, pitch(p)))
        b += d
    ch, beat = [], 0
    bars = t['ch'].split('|')
    for bar in bars:
        cs = bar.split()
        ds = [float(c.split(':')[1]) if ':' in c else None for c in cs]
        if ds[0] is None:
            ds = [m] if len(cs) == 1 else [m / 2, m / 2] if m == 4 else [2, 1]
        for c, d in zip(cs, ds):
            ch.append((beat, d, c.split(':')[0]))
            beat += d
    return notes, ch, len(bars)


SHARP = 'C C# D Eb E F F# G Ab A Bb B'.split()


def move(sym, by):
    """Transpose a chord symbol."""
    root = sym[:2] if len(sym) > 1 and sym[1] in '#b' else sym[:1]
    return SHARP[(NAMES[root] + by) % 12] + sym[len(root):]


# ------------------------------------------------------------------ the list

# id: (tune, style, bpm, transpose, seed)
T = {}


def add(land, rows):
    for i, (k, style, bpm, tr) in enumerate(rows):
        T['%d%02d' % (land, i + 1)] = dict(tune=k, style=style, bpm=bpm, tr=tr, seed=land * 100 + i)


add(1, [('joyful', 'toy', 112, 0), ('father', 'pop', 108, 0), ('grace', 'waltz', 112, 0), ('silent', 'waltz', 128, 0),
        ('friend', 'pop', 104, 0), ('noel', 'toy', 132, 0), ('well', 'gospel', 100, 0), ('trust', 'waltz', 144, 0),
        ('sheaves', 'march', 106, 0), ('joy', 'march', 138, 0)])
add(2, [('fount', 'toy', 120, 0), ('sweet', 'pop', 118, -1), ('hail', 'march', 118, 0), ('praise', 'waltz', 156, 0),
        ('sunshine', 'gospel', 116, 0), ('come', 'march', 124, 0), ('roll', 'gospel', 114, 0), ('jingle', 'toy', 196, 0),
        ('onward', 'march', 136, 0), ('fortress', 'fest', 118, 2)])
add(3, [('joyful', 'dance', 142, 0), ('father', 'rock', 140, 0), ('grace', 'rock', 160, 0), ('silent', 'dance', 168, 0),
        ('friend', 'dance', 134, 0), ('noel', 'rock', 176, 0), ('well', 'rock', 132, 0), ('trust', 'dance', 182, 0),
        ('angels', 'dance', 150, 0), ('joy', 'rock', 172, 0)])
add(4, [('fount', 'rock', 168, 0), ('sweet', 'dance', 150, 0), ('hail', 'rock', 148, 0), ('praise', 'rock', 196, 0),
        ('sunshine', 'dance', 144, 0), ('come', 'fest', 154, 0), ('jingle', 'rock', 200, 0), ('glory', 'dance', 146, 0),
        ('onward', 'rock', 176, 0), ('fortress', 'fest', 156, 2)])
add(5, [('sheaves', 'storm', 160, 2), ('hail', 'storm', 172, 0), ('sunshine', 'storm', 166, 0), ('hark', 'storm', 176, 0),
        ('angels', 'storm', 168, 0), ('praise', 'storm', 210, 0), ('glory', 'storm', 170, 0), ('joy', 'storm', 190, 0),
        ('joyful', 'storm', 192, 0), ('fortress', 'storm', 184, 2)])
# The second shelf: every song once for gentle hands and once for hot ones.
add(6, [('holy', 'pop', 104, 0), ('jesus', 'toy', 116, 0), ('hundred', 'gospel', 104, 0), ('slane', 'waltz', 116, 0), ('saints', 'march', 184, 0), ('kum', 'gospel', 92, 0),
        ('bells', 'toy', 168, 0), ('green', 'waltz', 138, 0), ('kings', 'waltz', 156, 0), ('jesu', 'waltz', 204, 0), ('merry', 'pop', 126, 0), ('michael', 'pop', 112, 0)])
add(7, [('holy', 'rock', 150, 0), ('jesus', 'dance', 150, 0), ('hundred', 'storm', 156, 0), ('slane', 'rock', 156, 0), ('saints', 'fest', 200, 0), ('kum', 'dance', 134, 0),
        ('bells', 'storm', 196, 0), ('green', 'rock', 190, 0), ('kings', 'dance', 186, 0), ('jesu', 'storm', 222, 0), ('merry', 'storm', 180, 0), ('michael', 'rock', 144, 0)])


def more():
    """Levels beyond the first fifty, so that every disc can be played in all five flavours:
    [(track, flavour, rank)]. Saves count on this order: only ever add at the end."""
    out, order = [], list(dict.fromkeys(c['tune'] for c in T.values()))
    for n, k in enumerate(order):
        mine = [id for id, c in T.items() if c['tune'] == k]
        first = {int(id[0]) for id in mine if id[0] in '12345'}
        for f in range(1, 6):
            if f in first:
                continue
            gentle = [id for id in mine if id[0] in '126'] or mine
            hot = [id for id in mine if id[0] in '3457'] or mine
            pick = gentle[0] if f < 3 else hot[0] if f == 3 else hot[-1]
            new = mine[0][0] in '67'
            rank = (n * 7) % 9 if f < 5 else 8 + (n * 5) % 9 if new else 2 + (n * 5) % 8
            out.append((pick, f, rank))
    return out


WANT = {6: 56, 7: 64, 1: 56, 2: 58, 3: 58, 4: 60, 5: 62}


def form(id):
    """Sections [(first beat, kind, from bar, bars, energy 0..3, key shift)] and total beats.
    Beat 0 is the first downbeat after the clicks."""
    c = T[id]
    t = TUNES[c['tune']]
    m, (_, _, nb) = t['m'], tune(c['tune'])
    land = int(id[0])
    want = (86 if id == '510' else WANT[land]) * c['bpm'] / 60 / m   # bars that fit; the last song is a long one
    hot = land in (3, 4, 5, 7)
    intro = 4 if (hot or nb <= 21) else 2
    if m == 3 and not hot:
        intro = 4
    left = want - intro - 2
    verses = max(1, round(left / (nb + 1)))
    ref = t['ref']
    plan, b = [], 0
    plan.append((b, 'intro', 0, intro, 1 if hot else 0, 0))
    b += intro * m
    extra = left - verses * nb
    for v in range(verses):
        last = v == verses - 1
        e = [1, 2, 2, 3][v] if verses > 1 and not last else 3 if verses > 1 else 2
        plan.append((b, 'verse', 0, nb, e if not hot else min(3, e + 1), 2 if last and verses > 1 else 0))
        b += nb * m
        if not last:
            gap = 2 if left - verses * nb >= 2 * (verses - 1) or nb < 20 else 0
            if gap:
                plan.append((b, 'break', 0, gap, 1, 0))
                b += gap * m
    rest = want - b / m - 2
    if rest >= (nb - ref) * .6 and nb - ref <= rest + 5:  # room for the refrain once more
        up = 2 if verses > 1 else 2
        plan.append((b, 'verse', ref, nb - ref, 3, up))
        b += (nb - ref) * m
    plan.append((b, 'end', 0, 2, 3, plan[-1][5]))
    b += 2 * m
    return plan, b


# ------------------------------------------------------------------ the band

class Band:
    def __init__(self, id):
        c = T[id]
        self.id, self.c = id, c
        self.m = TUNES[c['tune']]['m']
        self.bpm, self.style = c['bpm'], c['style']
        self.notes, self.ch, self.nb = tune(c['tune'])
        self.plan, self.beats = form(id)
        self.lead = self.m                                # one bar of clicks
        self.song = Song(self.bpm, seed=c['seed'])
        self.rng = random.Random(c['seed'])
        self.parts, self.role = {}, {}
        self.fit()

    def fit(self):
        """Put the tune where the lead instruments shine: its middle near B4."""
        p = sorted(n[2] for n in self.notes)
        mid = p[len(p) // 2] + self.c['tr']
        self.oct = 0
        while mid + self.oct < 66:
            self.oct += 12

    def part(self, name, role, program, **k):
        """role: lead, second, pad, comp, arp, bass, drums, perc, hit, sleigh"""
        k.setdefault('humanize', .003 if role in ('lead', 'bass', 'drums') else .006)
        k.setdefault('vel_jitter', 5)
        if name not in self.parts:
            self.parts[name] = self.song.part(name, program, **k)
            self.role[name] = role
        return self.parts[name]

    def at(self, beat):
        return beat + self.lead

    def chords(self, bar, bars, shift):
        a, z = bar * self.m, (bar + bars) * self.m
        return [(b - a, d, move(s, self.c['tr'] + shift)) for b, d, s in self.ch if a <= b < z]

    def tune_of(self, bar, bars, shift, first):
        """Melody notes of these bars relative to the first beat, with the pickup when first."""
        a, z = bar * self.m, (bar + bars) * self.m
        up = TUNES[self.c['tune']]['pick']
        out = []
        for b, d, p in self.notes:
            if (a <= b < z) or (first and bar == 0 and b < 0) or (first and bar > 0 and a - up <= b < a):
                if b >= z - up and z < self.nb * self.m and bar + bars != self.nb:
                    continue
                out.append((b - a, d, p + self.c['tr'] + shift + self.oct))
        return out

    # ---- playing helpers

    def line(self, part, start, notes, vel, legato=.94, octave=0, accent=8):
        for b, d, p in notes:
            v = vel + (accent if abs(b % self.m) < .01 else accent // 2 if abs(b % 1) < .01 else 0)
            part.n(self.at(start + b), d * legato, p + octave, min(127, v))

    def third(self, notes, ch):
        """A second voice under the tune, always on a chord note."""
        out = []
        for b, d, p in notes:
            sym = [s for cb, cd, s in ch if cb <= max(b, 0) + 1e-6][-1]
            _, pcs, _ = parse(sym)
            q = p - 3
            while q % 12 not in pcs:
                q -= 1
            out.append((b, d, q))
        return out

    def steps(self, part, start, bars, pat, notes, vel=90, dur=.2, swing=0):
        """pat: one bar of sixteenths, 'x' normal 'X' accent 'o' soft '.' rest"""
        n = len(pat)
        for i in range(bars * n):
            c = pat[i % n]
            if c == '.':
                continue
            v = vel + (14 if c == 'X' else -22 if c == 'o' else 0)
            part.n(self.at(start + i * (self.m / n)), dur, notes, min(127, max(20, v)))

    def fill(self, kit, start, kind=0):
        """A drum fill over the last beats before start."""
        toms = [50, 48, 47, 45, 43, 41]
        if kind == 0:
            for i in range(4):
                kit.n(self.at(start - 1 + i / 4), .2, [38, 48, 45, 41][i], 92 + i * 7)
        elif kind == 1:
            for i in range(8):
                kit.n(self.at(start - 2 + i / 4), .2, toms[min(5, i * 6 // 8)], 88 + i * 4)
        else:
            for i in range(16):
                kit.n(self.at(start - 2 + i / 8), .1, 38 if i < 8 else toms[min(5, (i - 8) * 6 // 8)], 70 + i * 3)


def bass_run(sym, nxt):
    a, b = bass_note(sym, 33, 45), bass_note(nxt, 33, 45)
    return a, b


# ---- styles. Each writes one section: (band, start beat, kind, melody, chords, bars, energy)

def comp_voicings(ch, lo, hi, count=3):
    prev, out = None, []
    for b, d, s in ch:
        prev = voicing(s, lo, hi, prev, count)
        out.append((b, d, s, prev))
    return out


def beats_in(b, d, step=1.0):
    n = int(round(d / step))
    return [b + i * step for i in range(n)]


def toy(B, at, kind, mel, ch, bars, e):
    m, tri = B.m, B.m == 3
    gl = B.part('glock', 'lead', 9, pan=.15, send=.3)
    rec = B.part('recorder', 'lead', 74, pan=-.1, send=.22)
    pz = B.part('pizz', 'comp', 45, pan=-.35, send=.25)
    mar = B.part('marimba', 'arp', 12, pan=.35, send=.2)
    tuba = B.part('bass', 'bass', 32, pan=0, send=.08)
    st = B.part('strings', 'pad', 48, pan=0, send=.35, expression=100)
    kit = B.part('kit', 'drums', 0, drum=True, send=.12)
    pc = B.part('perc', 'perc', 0, drum=True, send=.15)
    vib = B.part('second', 'second', 73, pan=.3, send=.25)
    B.line(rec, at, mel, 84)
    B.line(gl, at, mel, 88, octave=12, legato=.8)
    if e >= 2:
        B.line(vib, at, B.third(mel, ch), 74)
    for b, d, s, v in comp_voicings(ch, 58, 74):
        bn = bass_note(s, 36, 47)
        tuba.n(B.at(at + b), .8, bn, 96)
        if not tri and d >= 3:
            tuba.n(B.at(at + b + 2), .8, bn + 7 if bn + 7 < 50 else bn - 5, 88)
        elif not tri and d == 2:
            pass
        for q in beats_in(b, d):
            if tri and abs(q % 3) < .01:
                continue
            if tri or abs(q % 2 - 1) < .01 or e >= 1:
                pz.n(B.at(at + q + (0 if tri else .5)), .3, v, 78)
        if e >= 1:
            ar = [v[0], v[1], v[2], v[1]]
            for i, q in enumerate(beats_in(b, d, .5)):
                mar.n(B.at(at + q), .4, ar[i % 4] + 12, 74 if i % 2 else 84)
        if e >= 2:
            st.n(B.at(at + b), d * .98, [x for x in v], 70)
    if e >= 1:
        if tri:
            B.steps(kit, at, bars, 'X...........', 36, 92)
            B.steps(kit, at, bars, '....x...x...', 38 if e >= 2 else 37, 78)
            B.steps(pc, at, bars, 'x.x.x.x.x.x.', 70, 64)
        else:
            B.steps(kit, at, bars, 'X.......x...o...' if e < 3 else 'X.....x.x.x.....', 36, 96)
            B.steps(kit, at, bars, '....X.......X...', 38 if e >= 2 else 37, 88)
            B.steps(pc, at, bars, 'x.xox.xox.xox.xo', 70, 66)
            if e >= 2:
                B.steps(pc, at, bars, '....x.......x...', 39, 84)
    else:
        B.steps(pc, at, bars, 'x...' * m, 76, 60)


def waltz(B, at, kind, mel, ch, bars, e):
    acc = B.part('accordion', 'lead', 21, pan=-.15, send=.2)
    fl = B.part('flute', 'lead', 73, pan=.2, send=.25)
    gl = B.part('glock', 'arp', 9, pan=.35, send=.35)
    st = B.part('strings', 'pad', 48, pan=0, send=.35)
    vln = B.part('violins', 'second', 40, pan=-.3, send=.3)
    gt = B.part('guitar', 'comp', 24, pan=.3, send=.15)
    ba = B.part('bass', 'bass', 32, send=.08)
    kit = B.part('kit', 'drums', 40, drum=True, send=.15)
    pc = B.part('perc', 'perc', 0, drum=True, send=.15)
    B.line(fl, at, mel, 86, octave=12 if max([n[2] for n in mel] or [0]) < 80 else 0)
    if e >= 1:
        B.line(acc, at, mel, 80)
    if e >= 2:
        B.line(vln, at, B.third(mel, ch), 76, legato=1.0)
    for b, d, s, v in comp_voicings(ch, 57, 73):
        for q in beats_in(b, d):
            if abs(q % 3) < .01:
                ba.n(B.at(at + q), 1.2, bass_note(s, 36, 47), 98)
            else:
                gt.n(B.at(at + q), .35, v, 80)
        if d < 3 and abs(b % 3) > .01:
            ba.n(B.at(at + b), .8, bass_note(s, 36, 47), 88)
        st.n(B.at(at + b), d * .98, v, 72)
        if e >= 2:
            for i, q in enumerate(beats_in(b, d, .5)):
                gl.n(B.at(at + q), .4, v[i % 3] + 24, 62)
    if e >= 1:
        B.steps(kit, at, bars, 'X...........', 36, 92)
        B.steps(kit, at, bars, '....x...x...' if e < 3 else '....x...x.o.', 38, 80)
        B.steps(kit, at, bars, 'x...x.x.x.x.', 51, 70)
        if e >= 2:
            B.steps(pc, at, bars, '....x...x...', 54, 70)
    else:
        B.steps(pc, at, bars, 'o...x...x...', 81, 60)


def pop(B, at, kind, mel, ch, bars, e):
    ld = B.part('whistle', 'lead', 78, pan=.05, send=.25)
    bel = B.part('bells', 'lead', 11, pan=.2, send=.3)
    pno = B.part('piano', 'comp', 0, pan=-.25, send=.15)
    gt = B.part('guitar', 'comp', 25, pan=.4, send=.12)
    st = B.part('strings', 'pad', 48, send=.35)
    cho = B.part('choir', 'second', 52, pan=-.1, send=.4)
    ba = B.part('bass', 'bass', 33, send=.04)
    kit = B.part('kit', 'drums', 8, drum=True, send=.12)
    pc = B.part('perc', 'perc', 0, drum=True, send=.12)
    B.line(ld, at, mel, 84, legato=1.0)
    B.line(bel, at, mel, 88, octave=0)
    if e >= 2:
        B.line(cho, at, B.third(mel, ch), 84, legato=1.0)
    for b, d, s, v in comp_voicings(ch, 57, 74):
        bn = bass_note(s, 31, 43)
        for i, q in enumerate(beats_in(b, d, .5)):
            if i % 4 in (0, 3) or (e >= 2 and i % 4 == 2):
                ba.n(B.at(at + q), .42, bn if i % 4 != 3 else bn + 12 if e >= 2 else bn, 98 if i % 4 == 0 else 86)
            pno.n(B.at(at + q), .45, v[i % 3] if e < 2 else (v if i % 2 == 0 else [v[-1]]), 76 if i % 2 else 88)
        for q in beats_in(b, d):
            strum = v + [v[0] + 12]
            for j, p in enumerate(strum):
                gt.n(B.at(at + q + j * .012), .4, p, 80)
            if e >= 1:
                for j, p in enumerate(reversed(strum)):
                    gt.n(B.at(at + q + .5 + j * .01), .3, p, 62)
        if e >= 1:
            st.n(B.at(at + b), d * .98, v, 70)
    if e >= 1:
        B.steps(kit, at, bars, 'X.....x.x.......' if e < 3 else 'X.....x.x.x...o.', 36, 98)
        B.steps(kit, at, bars, '....X.......X...', 38, 92)
        B.steps(kit, at, bars, 'x.x.x.x.x.x.x.x.' if e < 3 else 'X.xoX.xoX.xoX.xo', 42, 70)
        B.steps(pc, at, bars, '....x.......x..o', 39, 82)
        if e >= 2:
            B.steps(pc, at, bars, 'x.oxx.oxx.oxx.ox', 54, 58)
    else:
        B.steps(pc, at, bars, 'x.o.x.o.x.o.x.o.', 70, 66)
        B.steps(pc, at, bars, '....x.......x...', 39, 70)


def march(B, at, kind, mel, ch, bars, e):
    tp = B.part('trumpet', 'lead', 56, pan=-.1, send=.22)
    pic = B.part('piccolo', 'lead', 72, pan=.25, send=.25)
    hn = B.part('horns', 'comp', 60, pan=.35, send=.3)
    tb = B.part('trombones', 'second', 57, pan=-.35, send=.25)
    gl = B.part('glock', 'arp', 9, pan=.4, send=.3)
    tu = B.part('tuba', 'bass', 58, send=.12)
    st = B.part('strings', 'pad', 48, send=.35)
    kit = B.part('kit', 'drums', 48, drum=True, send=.2)
    sn = B.part('snare', 'drums', 0, drum=True, send=.18)
    B.line(tp, at, mel, 92, legato=.86)
    if e >= 1:
        B.line(pic, at, mel, 84, octave=12, legato=.8)
    if e >= 2:
        B.line(tb, at, B.third(mel, ch), 84, legato=.9, octave=0)
        B.line(gl, at, [n for n in mel if abs(n[0] % 1) < .01], 74, octave=12)
    for b, d, s, v in comp_voicings(ch, 55, 70):
        bn = bass_note(s, 34, 46)
        for i, q in enumerate(beats_in(b, d)):
            if B.m == 4:
                tu.n(B.at(at + q), .6, bn if i % 2 == 0 else bn + 7 if bn + 7 <= 50 else bn - 5, 96)
                hn.n(B.at(at + q + .5), .3, v, 82)
            else:
                (tu.n(B.at(at + q), .7, bn, 96) if abs(q % 3) < .01 else hn.n(B.at(at + q), .35, v, 82))
        if e >= 2:
            st.n(B.at(at + b), d * .98, v, 74)
    if B.m == 4:
        B.steps(kit, at, bars, 'X.......X.......', 36, 104)
        B.steps(sn, at, bars, 'x..ox.x.x..ox.xo' if e < 2 else 'X.ooX.x.X.ooXoxo', 38, 82)
        if e >= 1:
            B.steps(kit, at, bars, '....x.......x...', 59 if e >= 2 else 54, 70)
    else:
        B.steps(kit, at, bars, 'X...........', 36, 104)
        B.steps(sn, at, bars, '....x.oox.o.', 38, 82)


def gospel(B, at, kind, mel, ch, bars, e):
    sax = B.part('sax', 'lead', 65, pan=.05, send=.22)
    org = B.part('organ', 'pad', 16, pan=-.3, send=.25)
    pno = B.part('piano', 'comp', 0, pan=.2, send=.14)
    cho = B.part('choir', 'second', 52, pan=0, send=.4)
    br = B.part('brass', 'hit', 61, pan=.3, send=.22)
    ba = B.part('bass', 'bass', 33, send=.04)
    kit = B.part('kit', 'drums', 8, drum=True, send=.12)
    pc = B.part('perc', 'perc', 0, drum=True, send=.14)
    bel = B.part('bells', 'lead', 11, pan=.25, send=.25)
    B.line(sax, at, mel, 88, legato=.98)
    B.line(bel, at, mel, 82, octave=12)
    if e >= 2:
        B.line(cho, at, mel, 88, legato=1.0)
        B.line(cho, at, B.third(mel, ch), 80, legato=1.0)
    for b, d, s, v in comp_voicings(ch, 57, 74, 3):
        bn = bass_note(s, 31, 43)
        walk = [bn, bn + 4 if 'm' not in s else bn + 3, bn + 7, bn + 9]
        for i, q in enumerate(beats_in(b, d)):
            ba.n(B.at(at + q), .85, walk[i % 4], 98)
            if e >= 2:
                ba.n(B.at(at + q + .75), .2, walk[i % 4], 78)
            pno.n(B.at(at + q), .3, v, 86)
            pno.n(B.at(at + q + .75), .2, [x + (12 if j == 0 else 0) for j, x in enumerate(v)], 78)
        org.n(B.at(at + b), d * .98, v, 78)
        if e >= 2:
            br.n(B.at(at + b + d - .5), .25, [x + 12 for x in v], 92)
    if e >= 1:
        B.steps(kit, at, bars, 'X..x....X.x.....' if e >= 2 else 'X.......X..x....', 36, 98)
        B.steps(kit, at, bars, '....X.......X...', 38, 94)
        B.steps(kit, at, bars, 'x..xx..xx..xx..x', 42 if e < 3 else 51, 72)
        B.steps(pc, at, bars, '....X.......X...', 39, 92)
        B.steps(pc, at, bars, 'x..xx..xx..xx..x', 54, 60)
    else:
        B.steps(pc, at, bars, '....x.......x...', 39, 84)


def rock(B, at, kind, mel, ch, bars, e):
    ld = B.part('lead', 'lead', 29, pan=.05, send=.18, lpf=7000)
    br = B.part('brass', 'lead', 61, pan=-.1, send=.2)
    gl = B.part('gtrL', 'comp', 30, pan=-.75, send=.06, lpf=6000)
    gr = B.part('gtrR', 'comp', 30, pan=.75, send=.06, lpf=6000)
    org = B.part('organ', 'pad', 18, pan=.2, send=.2)
    har = B.part('harmony', 'second', 29, pan=.35, send=.18, lpf=6500)
    ba = B.part('bass', 'bass', 34, send=.03)
    kit = B.part('kit', 'drums', 16, drum=True, send=.1)
    B.line(ld, at, mel, 100, legato=1.0)
    if e >= 2:
        B.line(br, at, mel, 92, legato=.95)
    if e >= 3:
        B.line(har, at, B.third(mel, ch), 92)
    for b, d, s, v in comp_voicings(ch, 57, 74):
        bn = bass_note(s, 28, 39)
        root = parse(s)[0]
        g = 40 + (root - 40) % 12
        for i, q in enumerate(beats_in(b, d, .5)):
            acc = i % 4 == 0 or i % 4 == 3
            ba.n(B.at(at + q), .45, bn, 104 if i % 2 == 0 else 92)
            if e >= 2 or acc:
                for side, w in ((gl, 0), (gr, .008)):
                    side.n(B.at(at + q + w), .46 if acc else .3, [g, g + 7, g + 12], 100 if acc else 82)
        if e >= 1:
            org.n(B.at(at + b), d * .98, v, 76)
    if B.m == 4:
        B.steps(kit, at, bars, 'X...x...X.x.x...' if e < 3 else 'X.x.x.x.X.x.x.x.' if B.bpm < 150 else 'X..xx.x.X..xx.x.', 36, 104)
        B.steps(kit, at, bars, '....X.......X...' if B.bpm < 165 or e < 3 else '....X.......X..o', 38, 108)
        B.steps(kit, at, bars, 'X.x.X.x.X.x.X.x.', 46 if e >= 3 else 42, 78)
    else:
        B.steps(kit, at, bars, 'X.....x.....', 36, 106)
        B.steps(kit, at, bars, '....X...X...' if e >= 2 else '........X...', 38, 100)
        B.steps(kit, at, bars, 'X.x.x.x.x.x.', 46 if e >= 3 else 42, 78)


def dance(B, at, kind, mel, ch, bars, e):
    ld = B.part('saw', 'lead', 81, pan=0, send=.22, lpf=9000)
    sq = B.part('square', 'lead', 80, pan=.12, send=.2, lpf=9000)
    pad = B.part('pad', 'pad', 50, pan=0, send=.3)
    ar = B.part('arp', 'arp', 80, pan=-.45, send=.25, lpf=6000)
    pno = B.part('piano', 'comp', 2, pan=.35, send=.18)
    ba = B.part('bass', 'bass', 38, send=.03)
    kit = B.part('kit', 'drums', 24, drum=True, send=.08)
    pc = B.part('perc', 'perc', 24, drum=True, send=.15)
    har = B.part('harmony', 'second', 81, pan=-.3, send=.25, lpf=7000)
    B.line(sq, at, mel, 88, legato=.8)
    if e >= 2:
        B.line(ld, at, mel, 92, legato=.92)
    if e >= 3:
        B.line(har, at, B.third(mel, ch), 84, legato=.9)
    for b, d, s, v in comp_voicings(ch, 57, 74):
        bn = bass_note(s, 33, 44)
        for i, q in enumerate(beats_in(b, d, .5)):
            ba.n(B.at(at + q), .4, bn + (12 if i % 2 else 0), 100)
            if i % 2:
                pno.n(B.at(at + q), .22, v, 90)
        if e >= 1:
            pat = [0, 1, 2, 1, 2, 0, 1, 2]
            for i, q in enumerate(beats_in(b, d, .25)):
                if e >= 2 or i % 2 == 0:
                    ar.n(B.at(at + q), .2, v[pat[i % 8]] + 12, 76)
        pad.n(B.at(at + b), d * .98, v, 74)
    q = '....' * B.m
    B.steps(kit, at, bars, 'X...' * B.m, 36, 110 if e >= 1 else 90)
    if e >= 1:
        B.steps(kit, at, bars, '..x.' * B.m, 46, 82)
        if B.m == 4:
            B.steps(kit, at, bars, '....X.......X...', 38, 92)
            B.steps(pc, at, bars, '....X.......X...' if e < 3 else '....X.......X..x', 39, 96)
        else:
            B.steps(kit, at, bars, '....x...X...', 38, 92)
            B.steps(pc, at, bars, '........X...', 39, 96)
        if e >= 2:
            B.steps(kit, at, bars, 'xoxo' * B.m, 42, 62)


def fest(B, at, kind, mel, ch, bars, e):
    fl = B.part('flute', 'lead', 77, pan=.15, send=.3)
    tp = B.part('trumpet', 'lead', 56, pan=-.1, send=.25)
    st = B.part('strings', 'pad', 48, send=.35)
    ko = B.part('zither', 'arp', 107, pan=-.4, send=.22)
    hn = B.part('horns', 'second', 60, pan=.35, send=.3)
    ba = B.part('bass', 'bass', 43, send=.12)
    tk = B.part('taiko', 'drums', 116, send=.22)
    kit = B.part('kit', 'drums', 48, drum=True, send=.2)
    pc = B.part('perc', 'perc', 0, drum=True, send=.2)
    run = B.part('runs', 'comp', 48, pan=.2, send=.25)
    B.line(tp, at, mel, 94, legato=.92)
    B.line(fl, at, mel, 88, octave=12)
    if e >= 2:
        B.line(hn, at, B.third(mel, ch), 88)
    for b, d, s, v in comp_voicings(ch, 57, 73):
        bn = bass_note(s, 31, 43)
        for q in beats_in(b, d):
            ba.n(B.at(at + q), .8, bn, 96)
        st.n(B.at(at + b), d * .98, v, 78)
        pat = [0, 2, 1, 2]
        for i, q in enumerate(beats_in(b, d, .25 if e >= 2 else .5)):
            ko.n(B.at(at + q), .3, v[pat[i % 4]] + 12, 80 if i % 4 == 0 else 66)
        if e >= 2:
            for i, q in enumerate(beats_in(b, d, .5)):
                run.n(B.at(at + q), .22, v, 88 if i % 2 == 0 else 72)
    pat = ('X..xx.x.X..xx.xx' if e >= 2 else 'X..xx...X..xx...') if B.m == 4 else 'X..xx.x.x.xx'
    for i in range(bars * len(pat)):
        c = pat[i % len(pat)]
        if c != '.':
            tk.n(B.at(at + i * .25), .3, 48 if c == 'X' else 55, 116 if c == 'X' else 92)
    B.steps(kit, at, bars, 'X.......X.......' if B.m == 4 else 'X...........', 35, 108)
    B.steps(pc, at, bars, '..x...x...x...xx' if B.m == 4 else '..x...x...xx', 76, 78)
    if e >= 1:
        B.steps(pc, at, bars, 'x...x...x...x...' if B.m == 4 else 'x...x...x...', 54, 70)
    if e >= 3:
        B.steps(kit, at, bars, '....X.......X...' if B.m == 4 else '........X...', 38, 100)


def storm(B, at, kind, mel, ch, bars, e):
    br = B.part('brass', 'lead', 61, pan=-.05, send=.22)
    ld = B.part('lead', 'lead', 29, pan=.1, send=.16, lpf=8000)
    vr = B.part('violins', 'arp', 48, pan=.3, send=.2)
    cho = B.part('choir', 'pad', 52, pan=0, send=.4)
    gl = B.part('gtrL', 'comp', 30, pan=-.8, send=.05, lpf=6000)
    gr = B.part('gtrR', 'comp', 30, pan=.8, send=.05, lpf=6000)
    ba = B.part('bass', 'bass', 34, send=.03)
    kit = B.part('kit', 'drums', 16, drum=True, send=.1)
    tim = B.part('timpani', 'hit', 47, send=.25)
    har = B.part('harmony', 'second', 29, pan=.4, send=.18, lpf=7000)
    hp_ = B.part('harpsi', 'arp', 6, pan=-.4, send=.2)
    B.line(br, at, mel, 100, legato=.95)
    B.line(ld, at, mel, 104, legato=1.0)
    if e >= 3:
        B.line(har, at, B.third(mel, ch), 96)
    # sixteenths that whirl around the tune
    for b, d, p in mel:
        sym = [s for cb, cd, s in ch if cb <= max(b, 0) + 1e-6][-1]
        _, pcs, _ = parse(sym)
        dn = p - 1
        while dn % 12 not in pcs:
            dn -= 1
        lo = dn - 1
        while lo % 12 not in pcs:
            lo -= 1
        fig = [p, dn, lo, dn]
        for i in range(int(round(d / .25))):
            q = fig[i % 4] if e >= 2 or i % 2 == 0 else None
            if q:
                vr.n(B.at(at + b + i * .25), .22, q + (12 if q < 72 else 0), 92 if i % 4 == 0 else 76)
                hp_.n(B.at(at + b + i * .25), .2, q, 84 if i % 4 == 0 else 70)
    for b, d, s, v in comp_voicings(ch, 57, 74):
        bn = bass_note(s, 28, 39)
        root = parse(s)[0]
        g = 40 + (root - 40) % 12
        for i, q in enumerate(beats_in(b, d, .25)):
            hit = [1, 0, 1, 1][i % 4]
            if hit:
                ba.n(B.at(at + q), .22, bn, 104 if i % 4 == 0 else 90)
                for side, w in ((gl, 0), (gr, .008)):
                    side.n(B.at(at + q + w), .3 if i % 4 == 0 else .18, [g, g + 7, g + 12], 104 if i % 4 == 0 else 84)
        cho.n(B.at(at + b), d * .98, v, 92)
        tim.n(B.at(at + b), .6, 36 + (root - 36) % 12, 104)
    if B.m == 4:
        B.steps(kit, at, bars, 'X.xxX.xxX.xxX.xx' if e >= 3 else 'X.xxx...X.xxx...', 36, 104)
        B.steps(kit, at, bars, '....X.......X...' if e < 3 else '....X..o....X.oo', 38, 112)
        B.steps(kit, at, bars, 'X...x...X...x...', 57 if e >= 3 else 51, 76)
        B.steps(kit, at, bars, 'x.x.x.x.x.x.x.x.', 42, 70)
    else:
        B.steps(kit, at, bars, 'X.xxX.xxX.xx' if e >= 3 else 'X.xxx...x...', 36, 104)
        B.steps(kit, at, bars, '....X...X...', 38, 110)
        B.steps(kit, at, bars, 'x.x.x.x.x.x.', 42, 70)


STYLES = dict(toy=toy, waltz=waltz, pop=pop, march=march, gospel=gospel, rock=rock, dance=dance, fest=fest, storm=storm)
KIT = {'toy': 'kit', 'waltz': 'kit', 'pop': 'kit', 'march': 'snare', 'gospel': 'kit', 'rock': 'kit', 'dance': 'kit', 'fest': 'kit', 'storm': 'kit'}


def write(id):
    B = Band(id)
    S = STYLES[B.style]
    m = B.m
    shift0 = 0
    for i, (b, kind, frm, bars, e, shift) in enumerate(B.plan):
        if kind == 'verse':
            S(B, b, kind, B.tune_of(frm, bars, shift, True), B.chords(frm, bars, shift), bars, e)
        elif kind == 'intro':
            # the last line of the tune, played by the band before the song starts
            S(B, b, kind, B.tune_of(B.nb - bars, bars, shift, False), B.chords(B.nb - bars, bars, shift), bars, e)
        elif kind == 'break':
            nx = B.plan[i + 1][5]
            t = [(0, m, move(B.ch[0][2], B.c['tr'])), (m, m, move({'m': 'G'}.get(B.ch[0][2][-1], B.ch[0][2]), B.c['tr'] + nx + 7).replace('m', '') + '7')]
            S(B, b, kind, [], t, bars, e)
        else:
            top = move(B.ch[-1][2], B.c['tr'] + shift)
            v = voicing(top, 60, 76)
            last = sorted(B.notes)[-1][2] + B.c['tr'] + shift + B.oct
            for name, p in B.parts.items():
                r = B.role[name]
                if p.drum:
                    continue
                if r in ('lead', 'second'):
                    p.n(B.at(b), m * 1.3, last if r == 'lead' else v[0], 100)
                elif r == 'bass':
                    p.n(B.at(b), m * 1.3, bass_note(top, 31, 43), 104)
                elif r in ('pad', 'comp', 'hit') and name != 'timpani':
                    p.n(B.at(b), m * 1.3, v if name not in ('gtrL', 'gtrR') else [40 + (parse(top)[0] - 40) % 12, 47 + (parse(top)[0] - 40) % 12], 96)
            k = B.parts[KIT[B.style]]
            k.n(B.at(b), 1, 36, 112)
            k.n(B.at(b), 2, 49, 108)
            for j in range(m):                          # last word of the drums
                k.n(B.at(b + m + j * .5), .3, [45, 43, 41, 41][j], 92 + 6 * j)
            k.n(B.at(b + m * 1.5 if m == 4 else b + m + 1.5), 1, 36, 118)
            k.n(B.at(b + m * 1.5 if m == 4 else b + m + 1.5), 2, 49, 112)
        k = B.parts[KIT[B.style]]
        if kind in ('verse', 'intro', 'break') and i + 1 < len(B.plan):
            B.fill(k, b + bars * m, 2 if B.style in ('storm', 'rock') else 1 if e >= 2 else 0)
        if kind == 'verse':
            k.n(B.at(b), 1, 49, 96 if e >= 1 else 70)
            for q in range(4, bars, 4):                 # breathe every four bars
                if q >= 8 and q % 8 == 0:
                    k.n(B.at(b + q * m), 1, 49, 84)
                if e >= 1 and q % 8 == 4 or e >= 2:
                    B.fill(k, b + q * m, 0)
    if B.c['tune'] == 'jingle':                         # what would it be without a sleigh
        s = B.part('sleigh', 'sleigh', 0, drum=True, send=.1)
        for i in range(int((B.beats - 5) * 2)):
            s.n(B.at(i / 2), .2, 83, [104, 66, 88, 66][i % 4])
    # the opening clicks
    c = B.part('click', 'click', 0, drum=True, send=0, humanize=0, vel_jitter=0)
    for i in range(m):
        c.n(i, .2, 76 if i == 0 else 77, 118)
    return B


ROLE = dict(lead=-19.5, second=-26.5, pad=-29, comp=-26.5, arp=-29.5, bass=-23, drums=-21, perc=-31, hit=-31, sleigh=-30, click=-24)
SOFT = {'gospel': dict(lead=-19), 'storm': dict(comp=-25.5, pad=-27, arp=-25.5, drums=-20), 'rock': dict(comp=-25, drums=-20.5),
        'dance': dict(drums=-19.5, bass=-21.5), 'fest': dict(drums=-20, pad=-28), 'toy': dict(drums=-23, bass=-24, perc=-37), 'waltz': dict(drums=-25, bass=-24, pad=-28)}


def onset(x):
    """Seconds of the first click, the same way the game looks for it."""
    a = np.max(np.abs(stereo(x)), axis=1)[:int(SR * 1.2)]
    return float(np.argmax(a > .5 * a[:int(SR * (LEAD + .12))].max())) / SR


def render(id, map_as=None):
    """One track for the drum game, or (map_as) the same music without the opening clicks for its map."""
    B = write(id)
    if map_as:
        B.parts['click'].notes.clear()
    song = B.song
    beats = B.lead + B.beats
    tail = 1.6
    n = int((song.sec(beats) + tail) * SR)
    dry, send = np.zeros((n, 2)), np.zeros((n, 2))
    by = {}
    for name, p in B.parts.items():
        if p.notes:
            by.setdefault(B.role[name], []).append(name)
    for role, names in by.items():
        for name in names:
            p = B.parts[name]
            x = pad_to(song.render_part(p, beats + tail * B.bpm / 60), n)
            if p.lpf:
                x = lp(x, p.lpf, 2)
            if role not in ('bass', 'drums', 'click'):
                x = hp(x, 130, 2)
            want = SOFT.get(B.style, {}).get(role, ROLE[role]) - 10 * np.log10(len(names)) * .75
            l = loudness(x)
            if np.isfinite(l):
                x = x * db(want - l)
            dry += x
            send += x * p.send
    out = dry + pad_to(reverb(send, hall_ir(1.8, (1.7, 1.5, 1.1, .7), seed=5), wet=1.0, dry=0), n)
    # the room must not blur the opening clicks
    out = shelf(out, 6500, 2.0)
    x = master_music(out, lufs=-20 if map_as else -14.5, ceiling=-1.2)
    k = int(tail * SR)
    x[-k:] *= (np.linspace(1, 0, k) ** 1.5)[:, None]
    if map_as:
        x = x[int((song.sec(B.lead - TUNES[B.c['tune']]['pick'] - .02)) * SR):]
        path = os.path.join(OUT, '..', 'music', map_as + '.mp3')
        encode_mp3(x, path, quality=5)
        print(map_as, 'sec %.2f' % (len(x) / SR), 'kB', os.path.getsize(path) // 1024, 'lufs %.1f' % loudness(load(path)))
        return
    x = np.concatenate([np.zeros((int(LEAD * SR), 2)), x])
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, id + '.mp3')
    tmp = os.path.join(BUILD, 'hymn-%s.wav' % id)
    save_wav(tmp, x)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '56k', '-joint_stereo', '1',
                    '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', path], check=True)
    os.unlink(tmp)
    y = load(path)
    print(id, B.c['tune'], B.style, B.bpm, 'sec %.1f' % (len(x) / SR), 'onset %.4f' % onset(y), 'kB', os.path.getsize(path) // 1024, 'lufs %.1f' % loudness(y), flush=True)
    return onset(y)


def songs():
    """What the game needs: the tunes, and for each track its band, speed, form and first click."""
    tunes = {}
    for k, t in TUNES.items():
        notes, ch, nb = tune(k)
        # beats are in 1/12 so that triplets stay whole
        tunes[k] = dict(name=t['name'], by=t['by'], m=t['m'], pick=t['pick'], bars=nb,
                        n=' '.join('%d,%d,%d' % (round(b * 12), round(d * 12), p) for b, d, p in notes))
    tracks = {}
    for id, c in T.items():
        plan, beats = form(id)
        f = os.path.join(OUT, id + '.mp3')
        o = LEAD
        if os.path.exists(f):                             # only the head of the file is needed
            raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-t', '1.3', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
            head = np.frombuffer(raw, np.float32).reshape(-1, 2)
            o = onset(head) if len(head) > SR else LEAD
        tracks[id] = dict(tune=c['tune'], band=c['style'], bpm=c['bpm'], at=round(o, 4), beats=beats,
                          form=[[b, k, fr, n, e] for b, k, fr, n, e, _ in plan])
    head = '/* Written by sound-lab/hymns.py. The tunes are old hymns in the public domain;\n   n: "start,length,pitch" in twelfths of a beat from the first downbeat. */\n'
    with open(os.path.join(HERE, '..', 'somang', 'hymn-songs.js'), 'w') as fp:
        fp.write(head + 'globalThis.HymnSongs=' + json.dumps(dict(tunes=tunes, tracks=tracks, more=[list(q) for q in more()]), ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + ';\n')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'list'
    if cmd == 'list':
        for id, c in T.items():
            plan, beats = form(id)
            print(id, c['tune'], c['style'], c['bpm'], 'sec %.0f' % (beats * 60 / c['bpm']), [(k, n, e) for _, k, _, n, e, _ in plan])
    elif cmd == 'render':
        for id in sys.argv[2:] or list(T):
            render(id)
    elif cmd == 'map':                                    # the music of the game's own map
        render('101', 'joyful')
        render('102', 'beautiful')
    elif cmd == 'songs':
        songs()
