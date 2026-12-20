"""환난에서 살아남기 — music.

title  : '첫 빛', a slow 6/8 air in D dorian for the morning and harbour
         covers. Harp ostinato, English horn and flute, low string drone,
         a soft hand drum and choir in the middle section.
vigil  : a sparse D minor piece for the shutter and gate covers, heard
         under the rain.
bed    : the quiet in-game pad that replaces the old sine drone. No melody,
         so it can loop for hours. Its level follows night and fear.
cave   : a darker, wider pad for the underground.
"""
import sys, os, json
import numpy as np
import lab
from theory import voicing, bass_note, tone
from somang_music import mel, place

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival/music'
STEMS = None

HARP, EHORN, FLUTE, CHOIR, OOHS, CELLO, VIOLA, ALTO = 46, 69, 73, 52, 53, 42, 41, 0
CONGA_LO, CONGA_HI, BONGO_HI, BONGO_LO, TAMB = 64, 63, 60, 61, 54


def title():
    # 6/8 written in quarter-note beats: one bar = 3 beats at 78 qpm (52 per dotted quarter).
    s = lab.Song(78, seed=41)
    hall = lab.hall_ir(3.0, (3.2, 2.6, 1.9, 1.0), .024, seed=9)
    chords = ['Dm', 'C', 'G', 'Dm', 'Dm', 'F', 'C', 'Dm',
              'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'A',
              'Dm', 'C', 'G', 'Dm', 'F', 'G', 'Am', 'D']
    A = ['A4:1.5 D5:1 E5:.5', 'F5:1 E5:.5 D5:1 C5:.5', 'B4:1 C5:.5 D5:1.5', 'A4:3',
         'A4:1 C5:.5 D5:1 F5:.5', 'A5:1.5 G5:1 F5:.5', 'E5:1 G5:.5 E5:1 C5:.5', 'D5:3']
    B = ['C5:1 F5:.5 A5:1.5', 'G5:1 E5:.5 C5:1.5', 'D5:1 G5:.5 B5:1 A5:.5', 'A5:2.5 -:.5',
         'A5:1 G5:.5 F5:1 E5:.5', 'E5:1 D5:.5 C5:1.5', 'B4:1 D5:.5 G5:1 F5:.5', 'E5:1.5 C#5:1.5']
    A2 = ['A4:1.5 D5:1 E5:.5', 'F5:1 E5:.5 D5:1 C5:.5', 'B4:1 C5:.5 D5:1.5', 'A4:3',
          'C5:1 A4:.5 C5:1 F5:.5', 'G5:1.5 F5:1 E5:.5', 'E5:1 C5:.5 A4:1.5', 'D5:1.5 -:1.5']
    bars = len(chords)
    total = bars * 3

    harp = s.part('harp', HARP, pan=.18, send=.36, gain_db=0, ir=hall)
    for i, sym in enumerate(chords):
        r = bass_note(sym, 38, 49)
        f5 = tone(sym, 2, r + 5, r + 9)
        th = tone(sym, 1, r + 12, r + 17)
        pat = [r, f5, r + 12, th, r + 12, f5]
        for k, p in enumerate(pat):
            harp.n(i * 3 + k * .5, 1.4, p, 66 if k == 0 else 50 + (6 if k == 3 else 0))

    drone = s.part('basses', 49, bank=50, pan=-.1, send=.3, gain_db=-1, ir=hall, expression=100, hpf=38)
    cello = s.part('celli', 49, bank=40, pan=-.22, send=.32, gain_db=-4, ir=hall, expression=96)
    for seg in range(0, bars, 2):
        sym = chords[seg]
        drone.n(seg * 3, 5.9, bass_note(sym, 26, 37), 62)
        cello.n(seg * 3, 5.9, [bass_note(sym, 38, 49), tone(sym, 2, 43, 55)], 54)
    for b in range(0, total, 6):
        drone.ramp(b, b + 3, 11, 70, 104, 8)
        drone.ramp(b + 3, b + 6, 11, 104, 74, 8)

    eh = s.part('english horn', EHORN, pan=-.06, send=.3, gain_db=2, ir=hall)
    fl = s.part('flute', FLUTE, pan=.12, send=.34, gain_db=-3, ir=hall)
    a, b_, a2 = [], [], []
    for x in A:
        a += mel(x)
    for x in B:
        b_ += mel(x)
    for x in A2:
        a2 += mel(x)
    place(eh, 0, [(p - 12 if p else None, d) for p, d in a], vel=84, legato=.98)
    place(fl, 24, b_, vel=80, legato=.97)
    place(eh, 24, mel('F4:3 E4:3 D4:3 E4:3 F4:3 G4:3 G4:3 A4:3'), vel=58, legato=.99)
    place(eh, 48, [(p - 12 if p else None, d) for p, d in a2], vel=84, legato=.98)
    place(fl, 48, mel('D5:3 E5:3 D5:3 F5:3 F5:3 D5:3 C5:3 F#5:3'), vel=56, legato=.99)

    choir = s.part('choir', CHOIR, pan=.05, send=.45, gain_db=-7, ir=hall)
    prev = None
    for i in range(8, 24):
        vc = voicing(chords[i], 57, 72, prev, 3)
        prev = vc
        choir.n(i * 3, 2.95, vc, 50 if i < 16 else 42)

    drum = s.part('hand drum', 0, drum=True, pan=.08, send=.22, gain_db=-3, ir=hall, humanize=.005, hpf=70)
    for i in range(8, 24):
        b = i * 3
        drum.n(b, .3, CONGA_LO, 74)
        drum.n(b + 1.5, .3, CONGA_LO, 58)
        drum.n(b + 1, .2, BONGO_HI, 44)
        drum.n(b + 2.5, .2, BONGO_HI, 50)
        if i % 4 == 3:
            drum.n(b + 2, .2, BONGO_LO, 46)

    tail = 4.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


def vigil():
    s = lab.Song(60, seed=42)
    hall = lab.hall_ir(3.4, (3.6, 3.0, 2.2, 1.1), .03, seed=10)
    chords = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A',
              'Dm', 'Dm', 'F', 'C', 'Gm', 'Bb', 'Asus4', 'A']
    bars = len(chords)
    total = bars * 4
    pad = s.part('strings', 49, pan=0, send=.45, gain_db=-1, ir=hall, expression=80)
    bass = s.part('basses', 49, bank=50, pan=-.1, send=.35, gain_db=-5, ir=hall, expression=96, hpf=36)
    prev = None
    for i, sym in enumerate(chords):
        vc = voicing(sym, 50, 65, prev, 3)
        prev = vc
        pad.n(i * 4, 3.95, vc, 46)
        bass.n(i * 4, 3.95, bass_note(sym, 26, 37), 56)
    for b in range(0, total, 8):
        pad.ramp(b, b + 4, 11, 62, 92, 8)
        pad.ramp(b + 4, b + 8, 11, 92, 64, 8)
    cello = s.part('cello', CELLO, pan=-.18, send=.38, gain_db=0, ir=hall, expression=100)
    line = mel('A3:4 F3:2 E3:2 D3:4 F3:3 G3:1 Bb3:4 A3:2 G3:2 E3:4 A3:4 A3:2 C4:1 D4:1 F4:4 '
               'A4:2 G4:1 F4:1 E4:4 D4:2 Bb3:2 D4:3 C4:1 D4:4 C#4:4')
    assert sum(d for _, d in line) == total
    place(cello, 0, line, vel=70, legato=.99)
    harp = s.part('harp', HARP, pan=.25, send=.5, gain_db=2, ir=hall)
    for i, sym in enumerate(chords):
        r = bass_note(sym, 50, 61)
        harp.n(i * 4 + 2, 3, tone(sym, 2, r + 12, r + 21), 42)
        if i % 2:
            harp.n(i * 4 + 3, 3, tone(sym, 1, r + 12, r + 21), 36)
    tail = 4.5
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


def bed(dark=False):
    """A slow string and voice pad on D with a drifting upper voice."""
    s = lab.Song(50, seed=43 + dark)
    hall = lab.hall_ir(4.0, (4.5, 3.6, 2.4, 1.2), .04, seed=11 + dark)
    total = 32  # beats, 38.4 s
    bass = s.part('basses', 49, bank=50, pan=0, send=.4, gain_db=-2, ir=hall, expression=90, hpf=34)
    cel = s.part('celli', 49, bank=40, pan=-.25, send=.45, gain_db=-4, ir=hall, expression=84)
    via = s.part('violas', 49, bank=30, pan=.25, send=.5, gain_db=-6, ir=hall, expression=74)
    vox = s.part('voices', OOHS, pan=.1, send=.6, gain_db=-8, ir=hall)
    if dark:
        bass.n(0, 31.9, 26, 60)
        cel.n(0, 15.9, [38, 45], 52)
        cel.n(16, 15.9, [38, 44], 50)   # a cold tritone colour
        via.n(4, 11.9, 51, 40)
        via.n(20, 11.9, 50, 40)
        vox.n(8, 8, 57, 36)
        vox.n(24, 7.9, 56, 34)
    else:
        bass.n(0, 31.9, 26, 60)
        cel.n(0, 15.9, [38, 45], 52)
        cel.n(16, 15.9, [38, 45], 52)
        via.n(0, 7.9, 57, 42)
        via.n(8, 7.9, 58, 40)
        via.n(16, 7.9, 57, 42)
        via.n(24, 7.9, 55, 40)
        vox.n(4, 12, 62, 34)
        vox.n(20, 12, 60, 34)
    for p in (bass, cel, via):
        for b in range(0, total, 8):
            p.ramp(b, b + 4, 11, 70, 100, 6)
            p.ramp(b + 4, b + 8, 11, 100, 72, 6)
    tail = 4.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    if dark:
        x = lab.lp(x, 2400, 2)
    return lab.shape_tail(x, n_loop, tail), n_loop


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    jobs = {'title': (title, -19), 'vigil': (vigil, -21), 'bed': (lambda: bed(False), -22), 'cave': (lambda: bed(True), -22)}
    for name in (sys.argv[2:] or list(jobs)):
        fn, lufs = jobs[name]
        x, n = fn()
        y = lab.master_music(x, lufs=lufs)
        path = f'{OUT}/{name}.mp3'
        lab.encode_mp3(y, path, quality=4, channels=1 if name in ('bed', 'cave') else None)
        meta[name] = round(n / lab.SR, 5)
        print(name, meta[name], round(len(y) / lab.SR, 2), 'lufs', round(lab.loudness(y), 1), 'peak', round(20 * np.log10(lab.peak(y)), 2), os.path.getsize(path))
    json.dump(meta, open(f'{OUT}/loops-{"-".join(meta)}.json', 'w'), indent=0)
