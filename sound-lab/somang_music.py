"""드림이의 소망의 마을 — background music.

Town: one 24-bar tune in F major at 100 BPM with a light shuffle, arranged
three ways (day, dusk, night). The three share tempo, swing and length, so
the game can cross-fade between them at the same playback position when the
sky changes. Puzzle: a separate, brisker 24-bar tune in G major.
"""
import sys
import numpy as np
import lab
from theory import voicing, bass_note, tone, parse

STEMS = None
OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/somang'

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def P(s):
    if s in ('-', None):
        return None
    name, rest = s[0], s[1:]
    acc = 0
    while rest and rest[0] in '#b':
        acc += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    return 12 * (int(rest) + 1) + NOTE[name] + acc


def mel(text):
    """'C5:.5 A4:.5 -:1' -> [(72,.5),(69,.5),(None,1)]"""
    out = []
    for tok in text.split():
        n, d = tok.split(':')
        out.append((P(n), float(d)))
    return out


# ------------------------------------------------------------------ town
TOWN_BPM, TOWN_SWING, BAR = 100, .07, 4

# two chords per bar (beats 1-2, 3-4)
TOWN_CHORDS = [
    # A
    'F F', 'Dm Dm', 'Bb Bb', 'C7 C7', 'F F', 'Am Am', 'Bb C7', 'F F',
    # B
    'Bb Bb', 'F/A F/A', 'Gm7 Gm7', 'C C7', 'Bb Bb', 'F/A Dm', 'G7 G7', 'C7 C7',
    # A'
    'F F', 'Dm Dm', 'Bb Bb', 'C7 C7', 'F F', 'Am Am', 'Bb C7', 'F C7',
]

TOWN_A = [
    'C5:.5 A4:.5 C5:1 F5:1.5 E5:.5',
    'D5:1 C5:.5 A4:.5 D5:2',
    'Bb4:.5 D5:.5 F5:1 E5:.5 D5:.5 C5:1',
    'G4:.5 A4:.5 Bb4:.5 C5:.5 E5:1 G5:1',
    'F5:1.5 E5:.5 D5:.5 C5:.5 A4:1',
    'C5:1 E5:1 A5:1.5 G5:.5',
    'F5:.5 D5:.5 Bb4:1 C5:.5 E5:.5 G5:1',
    'F5:3 -:1',
]
TOWN_B = [
    'F5:1.5 D5:.5 Bb4:1 D5:1',
    'C5:1.5 A4:.5 F4:1 A4:1',
    'Bb4:1 D5:1 F5:1 E5:.5 D5:.5',
    'C5:3 -:1',
    'D5:.5 E5:.5 F5:1 G5:1 F5:.5 D5:.5',
    'C5:1 A4:1 C5:1 F5:1',
    'B4:1 D5:1 F5:1 G5:1',
    'E5:1.5 D5:.5 C5:1 Bb4:1',
]
TOWN_A2 = TOWN_A[:7] + ['F5:1 C5:.5 A4:.5 Bb4:.5 A4:.5 Bb4:.5 B4:.5']


def town_melody():
    out = []
    for bar in TOWN_A + TOWN_B + TOWN_A2:
        out += mel(bar)
    return out


def chords_at(chords):
    """[(beat, symbol, length)]"""
    res = []
    for i, bar in enumerate(chords):
        a, b = bar.split()
        res.append((i * 4, a, 2))
        res.append((i * 4 + 2, b, 2))
    return res


def place(part, start, notes, vel=80, legato=.92, accent=None):
    b = start
    for i, (p, d) in enumerate(notes):
        if p is not None:
            v = vel
            if accent:
                v = accent(b, v)
            part.n(b, d * legato, p, v)
        b += d
    return b


def strum(part, beat, pitches, length, vel, up=False, spread=.018):
    order = sorted(pitches, reverse=up)
    bpm = part.song.bpm
    for k, p in enumerate(order):
        part.n(beat + k * spread * bpm / 60, length, p, vel - k * 2)


def town(variant):
    s = lab.Song(TOWN_BPM, seed={'day': 11, 'dusk': 12, 'night': 13}[variant], swing=TOWN_SWING)
    ch = chords_at(TOWN_CHORDS)
    bars = len(TOWN_CHORDS)
    total = bars * BAR
    melody = town_melody()
    hall = lab.hall_ir(2.6, (2.8, 2.2, 1.6, .9), .02, seed=3)

    # Bass (all variants): root on 1, fifth on 3, approach tones into new chords.
    if variant == 'night':
        bass = s.part('bass', 32, pan=-.05, send=.18, gain_db=-8, ir=hall, hpf=48, eq=[(85, -2.5, .9), (720, 5, 1.0)])
    else:
        bass = s.part('bass', 32, pan=-.05, send=.12, gain_db=-4 if variant == 'dusk' else -2, ir=hall, hpf=48, eq=[(85, -2.5, .9), (720, 5, 1.0)])
    prev = None
    for i, (b, sym, d) in enumerate(ch):
        r = bass_note(sym, 36, 47)
        if variant == 'night':
            if b % 4 == 0:
                nxt = ch[i + 1][1] if i + 1 < len(ch) else sym
                bass.n(b, 3.6 if nxt == sym else 1.8, r, 70)
                if nxt != sym:
                    bass.n(b + 2, 1.8, bass_note(nxt, 36, 47), 64)
            continue
        if b % 4 == 0:
            bass.n(b, .9, r, 86)
            nxt = ch[i + 1][1]
            if nxt == sym:
                fifth = tone(sym, 2, r + 5, r + 9)
                bass.n(b + 2, .9, fifth, 74)
            else:
                bass.n(b + 2, .9, bass_note(nxt, 36, 47), 80)
            # walk into the next bar on the last eighth
            if i + 2 < len(ch) and variant == 'day' and (b // 4) % 2 == 1:
                tgt = bass_note(ch[i + 2][1], 36, 47)
                bass.n(b + 3.5, .4, tgt - 1 if tgt - 1 >= 35 else tgt + 1, 62)

    # Harmony
    if variant == 'day':
        uke = s.part('ukulele', 24, bank=8, pan=.28, send=.16, gain_db=-4, ir=hall)
        prev = None
        hits = [(0, 72, False, .45), (1, 62, False, .4), (1.5, 52, True, .35), (2.5, 54, True, .35), (3, 64, False, .4), (3.5, 50, True, .3)]
        for bi in range(bars):
            for off, v, up, ln in hits:
                sym = TOWN_CHORDS[bi].split()[0 if off < 2 else 1]
                vc = voicing(sym, 60, 76, prev, 4 if len(parse(sym)[1]) > 3 else 3)
                prev = vc
                if bi == bars - 1 and off >= 3:
                    continue
                strum(uke, bi * 4 + off, vc, ln, v, up)
        guitar = s.part('nylon', 24, pan=-.32, send=.2, gain_db=-.5, ir=hall)
        prev = None
        for b, sym, d in ch:
            vc = voicing(sym, 52, 67, prev, 3)
            prev = vc
            for k, off in enumerate([0, .5, 1, 1.5]):
                guitar.n(b + off, .55, vc[[0, 2, 1, 2][k]], 48 if k else 56)
    elif variant == 'dusk':
        harp = s.part('harp', 46, pan=.22, send=.32, gain_db=-1, ir=hall)
        for b, sym, d in ch:
            r = bass_note(sym, 48, 59)
            tones = [r, tone(sym, 2, r + 5, r + 9), tone(sym, 1, r + 12, r + 17), tone(sym, 2, r + 12, r + 21)]
            for k in range(4):
                harp.n(b + k * .5, 1.6, tones[[0, 1, 2, 3][k]], 62 if k == 0 else 52)
        pad = s.part('strings', 49, pan=-.1, send=.35, gain_db=-4, ir=hall, expression=90)
        prev = None
        for bi in range(bars):
            sym = TOWN_CHORDS[bi].split()[0]
            vc = voicing(sym, 53, 69, prev, 3)
            prev = vc
            pad.n(bi * 4, 3.9, vc, 54)
    else:  # night
        harp = s.part('harp', 46, pan=.25, send=.4, gain_db=-2, ir=hall)
        for b, sym, d in ch:
            r = bass_note(sym, 48, 59)
            seq = [r, tone(sym, 1, r + 3, r + 16), tone(sym, 2, r + 12, r + 21)]
            for k, off in enumerate([0, 1]):
                harp.n(b + off, 2.2, seq[k if b % 4 == 0 else k + 1], 50 - k * 4)
        pad = s.part('strings', 49, pan=-.12, send=.45, gain_db=-6, ir=hall, expression=78)
        prev = None
        for bi in range(bars):
            sym = TOWN_CHORDS[bi].split()[0]
            vc = voicing(sym, 50, 67, prev, 3)
            prev = vc
            pad.n(bi * 4, 3.95, vc, 48)
        oohs = s.part('oohs', 53, pan=.05, send=.5, gain_db=-12, ir=hall)
        for bi in range(8, 16):
            sym = TOWN_CHORDS[bi].split()[0]
            oohs.n(bi * 4, 3.8, voicing(sym, 60, 72, None, 2), 44)

    # Melody
    if variant == 'day':
        lead = s.part('flute', 73, pan=-.08, send=.24, gain_db=0, ir=hall)
        place(lead, 0, melody, vel=86, legato=.9)
        # glockenspiel answers at phrase ends and doubles the last section
        glock = s.part('glock', 9, pan=.35, send=.3, gain_db=-3, ir=hall)
        for bar_i, notes in [(3, 'E6:1 G6:1'), (7, 'C6:.5 A5:.5 F5:1'), (11, 'E6:.5 G6:.5 C7:1'), (15, 'Bb5:.5 C6:.5 E6:1'), (23, 'G5:.5 Bb5:.5 C6:1')]:
            seq = mel(notes)
            place(glock, bar_i * 4 + 2, seq, vel=70)
        a2 = []
        for bar in TOWN_A2[:6]:
            a2 += mel(bar)
        place(glock, 16 * 4, [(p + 12 if p else None, d) for p, d in a2], vel=40, legato=.6)
        # clarinet counterline in the B section
        clar = s.part('clarinet', 71, pan=.18, send=.26, gain_db=-5, ir=hall)
        cl = mel('D4:2 F4:2 C4:2 F4:2 D4:2 Bb3:2 E4:2 G4:2 F4:2 D4:2 C4:2 A3:2 D4:2 B3:2 Bb3:2 C4:2')
        place(clar, 8 * 4, cl, vel=66, legato=.97)
        # brushes and shaker
        kit = s.part('kit', 40, drum=True, pan=0, send=.12, gain_db=-5, ir=hall, humanize=.004, hpf=160)
        for bi in range(bars):
            for e in range(8):
                kit.n(bi * 4 + e * .5, .2, 70, 38 if e % 2 else 50)  # maracas
            kit.n(bi * 4 + 1, .3, 37, 34)
            kit.n(bi * 4 + 3, .3, 37, 38)
    elif variant == 'dusk':
        lead = s.part('clarinet', 71, pan=-.05, send=.3, gain_db=-.5, ir=hall)
        place(lead, 0, [(p - 12 if p else None, d) for p, d in melody], vel=80, legato=.96)
        cel = s.part('celesta', 8, pan=.3, send=.38, gain_db=-4, ir=hall)
        for bar_i, notes in [(3, 'E6:1 G6:1'), (7, 'C6:.5 A5:.5 F5:1'), (15, 'Bb5:.5 C6:.5 E6:1'), (23, 'G5:.5 Bb5:.5 C6:1')]:
            place(cel, bar_i * 4 + 2, mel(notes), vel=60)
        flute = s.part('flute', 73, pan=.15, send=.32, gain_db=-8, ir=hall)
        place(flute, 8 * 4, mel('F5:2 D5:2 C5:2 A4:2 Bb4:2 D5:2 E5:4 F5:2 G5:2 A5:2 F5:2 F5:2 D5:2 E5:2 G5:2'), vel=60, legato=.98)
        kit = s.part('kit', 40, drum=True, pan=0, send=.15, gain_db=-3, ir=hall, humanize=.004, hpf=160)
        for bi in range(bars):
            kit.n(bi * 4 + 1, .3, 37, 30)
            kit.n(bi * 4 + 3, .3, 37, 32)
            for e in (0, 2):
                kit.n(bi * 4 + e, .2, 70, 30)
    else:
        lead = s.part('celesta', 8, pan=-.05, send=.42, gain_db=-1, ir=hall)
        thin = []
        for p, d in melody:  # keep the longer notes for a slower, sleepier line
            thin.append((p if d >= 1 else None, d))
        place(lead, 0, thin, vel=70, legato=1.4)
        box = s.part('musicbox', 10, pan=.3, send=.5, gain_db=-5, ir=hall)
        for bar_i, notes in [(3, 'E6:2'), (7, 'C6:1 A5:1'), (15, 'E6:2'), (23, '-:1 C6:1')]:
            place(box, bar_i * 4 + 2, mel(notes), vel=58)
        flute = s.part('flute', 73, pan=.12, send=.4, gain_db=-9, ir=hall)
        place(flute, 8 * 4, mel('F4:4 C4:4 D4:4 E4:4 F4:4 A4:4 B4:4 Bb4:4'), vel=56, legato=.98)

    tail = 3.2
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    x = lab.shape_tail(x, n_loop, tail)
    return x, n_loop


# ------------------------------------------------------------------ puzzle
PZ_BPM = 116
PZ_CHORDS = [
    'G G', 'Em Em', 'C C', 'D D', 'G G', 'Em Em', 'Am D', 'G G',
    'C C', 'D D', 'Bm Bm', 'Em Em', 'C C', 'D D', 'Em A7', 'D7 D7',
    'G G', 'Em Em', 'C C', 'D D', 'G G', 'Em Em', 'Am D', 'G D7',
]
PZ_A = [
    'D5:.5 G5:.5 F#5:.5 G5:.5 D5:1 B4:1',
    'E5:.5 G5:.5 F#5:.5 E5:.5 B4:2',
    'C5:.5 E5:.5 G5:1 A5:.5 G5:.5 E5:1',
    'F#5:1.5 E5:.5 D5:1 -:1',
    'D5:.5 G5:.5 A5:.5 B5:.5 A5:1 G5:1',
    'G5:1 E5:.5 B4:.5 E5:1 G5:1',
    'A5:.5 G5:.5 E5:1 F#5:.5 E5:.5 D5:1',
    'G5:2 D5:.5 B4:.5 G4:1',
]
PZ_B = [
    'E5:1 G5:.5 E5:.5 C5:2',
    'F#5:1 A5:.5 F#5:.5 D5:2',
    'D5:.5 F#5:.5 B5:1 A5:.5 F#5:.5 D5:1',
    'E5:3 -:1',
    'C5:.5 E5:.5 G5:.5 C6:.5 B5:1 G5:1',
    'A5:.5 F#5:.5 D5:1 A5:1 F#5:1',
    'G5:1 E5:1 G5:.5 E5:.5 C#5:1',
    'D5:1 F#5:1 A5:.5 G5:.5 F#5:1',
]
PZ_A2 = PZ_A[:7] + ['G5:1 D5:1 A4:.5 B4:.5 C5:.5 C#5:.5']


def puzzle():
    s = lab.Song(PZ_BPM, seed=21, swing=0)
    hall = lab.hall_ir(2.0, (2.2, 1.7, 1.2, .7), .014, seed=5)
    ch = chords_at(PZ_CHORDS)
    bars = len(PZ_CHORDS)
    total = bars * 4

    bass = s.part('bass', 45, bank=50, pan=-.05, send=.12, gain_db=0, ir=hall, hpf=52, eq=[(700, 4, 1.0)])  # basses pizzicato
    for i, (b, sym, d) in enumerate(ch):
        r = bass_note(sym, 38, 50)
        bass.n(b, .6, r, 92)
        bass.n(b + 1, .5, tone(sym, 2, r + 5, r + 9) if d == 2 else r, 76)

    mar = s.part('marimba', 12, pan=.26, send=.16, gain_db=-2.5, ir=hall)
    for b, sym, d in ch:
        r = bass_note(sym, 55, 66)
        pat = [r, tone(sym, 2, r + 5, r + 9), r + 12, tone(sym, 1, r + 12, r + 17)]
        for k in range(4):
            mar.n(b + k * .5, .45, pat[k], 70 if k % 2 == 0 else 56)

    pizz = s.part('pizz', 45, pan=-.3, send=.2, gain_db=0, ir=hall)
    prev = None
    for b, sym, d in ch:
        vc = voicing(sym, 62, 76, prev, 3)
        prev = vc
        pizz.n(b + .5, .3, vc, 60)
        pizz.n(b + 1.5, .3, vc, 54)

    clar = s.part('clarinet', 71, pan=-.1, send=.22, gain_db=-1, ir=hall)
    flute = s.part('flute', 73, pan=.1, send=.25, gain_db=-1.5, ir=hall)
    glock = s.part('glock', 9, pan=.35, send=.3, gain_db=-4, ir=hall)
    a, b_, a2 = [], [], []
    for bar in PZ_A:
        a += mel(bar)
    for bar in PZ_B:
        b_ += mel(bar)
    for bar in PZ_A2:
        a2 += mel(bar)
    place(clar, 0, [(p - 12 if p else None, d) for p, d in a], vel=80, legato=.7)
    place(flute, 32, b_, vel=82, legato=.85)
    place(flute, 64, a2, vel=78, legato=.75)
    place(clar, 64, [(p - 12 if p else None, d) for p, d in a2], vel=62, legato=.7)
    place(glock, 64, [(p + 12 if p and d >= 1 else None, d) for p, d in a2], vel=58)

    kit = s.part('kit', 0, drum=True, pan=0, send=.1, gain_db=-7, ir=hall, humanize=.003, hpf=110)
    for bi in range(bars):
        for e in range(8):
            kit.n(bi * 4 + e * .5, .15, 70, 42 if e % 2 else 56)  # maracas
        kit.n(bi * 4, .3, 36, 56)
        kit.n(bi * 4 + 2, .3, 36, 40)
        kit.n(bi * 4 + 1, .2, 76 if bi % 2 else 77, 40)
        kit.n(bi * 4 + 3, .2, 54, 36)  # tambourine

    tail = 2.6
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    x = lab.shape_tail(x, n_loop, tail)
    return x, n_loop


if __name__ == '__main__':
    import json, os
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    which = sys.argv[2:] or ['day', 'dusk', 'night', 'puzzle']
    for name in which:
        x, n = town(name) if name != 'puzzle' else puzzle()
        y = lab.master_music(x, lufs=-20)
        path = f'{OUT}/{"town-" + name if name != "puzzle" else "puzzle"}.mp3'
        lab.encode_mp3(y, path, quality=4)
        meta[name] = {'loop': round(n / lab.SR, 5), 'file': os.path.basename(path), 'seconds': round(len(y) / lab.SR, 3)}
        print(name, meta[name], 'lufs', round(lab.loudness(y), 1), 'peak', round(20 * np.log10(lab.peak(y)), 2), os.path.getsize(path))
    json.dump(meta, open(f'{OUT}/music.json', 'w'), indent=1)
