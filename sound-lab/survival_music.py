"""환난에서 살아남기 — music.

The town is empty. The score is written so the player hears that first:
one voice at a time, a lot of air between phrases, and a low D that never
quite goes away. Everything sits in D aeolian so any layer can sound with
any other.

field  : '빈 들', the title music. A lone shakuhachi over a held D, a cello
         answering in the second half and a few harp notes. Heard with the
         shore under it.
vigil  : a sparse D minor piece for the shutter and gate covers, heard
         under the rain.
day    : the daytime pad under play. Open fifths and three far-off harp
         notes in 48 seconds, nothing more.
night  : the same length as day, darker: a flat second in the violas and a
         low wordless voice. The game crossfades day and night with the sky.
cave   : a darker, wider pad for the underground.
dread  : a heartbeat on timpani with tremolo celli that swell and sink. Its
         level follows how close the black horde is.
chase  : the same tempo and length as dread, so the two run together. A
         spiccato ostinato, low drums and brass stabs for a pursuit.
lone1-6: short solo phrases (shakuhachi, cello, harp, a humming voice,
         violin, English horn). The game plays one now and then when
         nothing is near, so the silence has someone in it.
"""
import sys, os, json
import numpy as np
import lab
from theory import voicing, bass_note, tone
from somang_music import mel, place

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival/music'
STEMS = None

HARP, EHORN, FLUTE, CHOIR, OOHS, CELLO, VIOLA, ALTO = 46, 69, 73, 52, 53, 42, 41, 0
TIMPANI, TAIKO = 47, 116
# MuseScore General "Expr." presets: dynamics follow CC2 (breath), so a held
# note can swell and fade like a real player.
EXPR = 17
SHAKU, CELLO_X, VIOLIN_X, EHORN_X, OOHS_X, GLASS_X = 77, 42, 40, 69, 53, 92
SLOW, TREM, FAST, PIZZ = 49, 44, 48, 45            # with banks 40 celli, 50 basses, 30 violas, 20 violins


def breathe(part, start, notes, dyn=96, legato=1.0, scoop=0.0, swell=.4, floor=.5, tail=.72):
    """Place notes on an Expr. preset with a breath envelope (CC2) per note.
    Each note starts at floor*dyn, rises to dyn by `swell` of its length and
    eases to tail*dyn at its end. scoop bends long notes up into pitch."""
    b = start
    for p, d in notes:
        if p is not None:
            ln = d * legato
            part.cc(b - .02 if b > .02 else 0, 2, dyn * floor)
            part.ramp(b, b + ln * swell, 2, dyn * floor, dyn, 8)
            part.ramp(b + ln * swell, b + ln * .97, 2, dyn, dyn * tail, 8)
            if scoop and d >= 1.5:
                part.bends.append((b, int(-8192 * scoop)))
                part.bends.append((b + .12, int(-8192 * scoop * .4)))
                part.bends.append((b + .3, 0))
            part.n(b, ln, p, 90)
        b += d
    return b


def dark_hall(seed=0, size=5.0):
    return lab.hall_ir(size, (size + .6, size * .82, size * .5, size * .22), .045, seed=60 + seed)


# ------------------------------------------------------------------ title
def title():
    """'빈 들' — 60 qpm, 16 bars of 4/4 over a D pedal."""
    s = lab.Song(60, seed=141)
    hall = dark_hall(1, 5.2)
    upper = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Gm', 'Dm', 'Dm',
             'Bb', 'C', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm']
    bars = len(upper)
    total = bars * 4

    # A held D under everything; the bass breathes every two bars.
    bass = s.part('basses', SLOW, bank=50, pan=-.05, send=.38, gain_db=3, ir=hall, expression=96, hpf=34)
    cel = s.part('celli', SLOW, bank=40, pan=-.2, send=.42, gain_db=-1, ir=hall, expression=90)
    bass.n(0, total - .1, 26, 62)
    cel.n(0, total / 2 - .1, [38, 45], 52)
    cel.n(total / 2, total / 2 - .1, [38, 45], 50)
    for b in range(0, total, 8):
        for p in (bass, cel):
            p.ramp(b, b + 4, 11, 62, 98, 8)
            p.ramp(b + 4, b + 8, 11, 98, 66, 8)

    # Very quiet upper strings move above the pedal.
    via = s.part('violas', SLOW, bank=30, pan=.22, send=.55, gain_db=-6, ir=hall, expression=80)
    prev = None
    for i, sym in enumerate(upper):
        vc = voicing(sym, 53, 67, prev, 2)
        prev = vc
        via.n(i * 4, 3.95, vc, 44)

    # The voice: a lone bamboo flute with long breaths and rests.
    shaku = s.part('shakuhachi', SHAKU, bank=EXPR, pan=-.04, send=.34, gain_db=1, ir=hall, humanize=.01)
    line = mel('-:2 A4:1.5 G4:.5 A4:3 C5:1 D5:2 E5:1 D5:1 C5:1 A4:3 '
               '-:2 G4:1 A4:1 F4:3 E4:1 D4:4 -:4 '
               '-:1 D5:1 F5:2 E5:1.5 D5:.5 C5:2 D5:1 A4:1 Bb4:2 A4:4 '
               '-:2 C5:1 D5:1 F5:2 E5:1 C5:1 D5:4 -:4')
    assert sum(d for _, d in line) == total, sum(d for _, d in line)
    breathe(shaku, 0, line, dyn=104, legato=.96, scoop=.18)

    # A cello answers in the second half, low and far behind the flute.
    cello = s.part('cello', CELLO_X, bank=EXPR, pan=.18, send=.45, gain_db=-4, ir=hall)
    answer = mel('-:4 -:4 -:2 F3:2 G3:4 -:2 D3:1 E3:1 F3:3 E3:1 D3:4 -:4')
    breathe(cello, 32, answer, dyn=86, legato=.98, swell=.5)

    # Harp: a few plucked notes, never a pattern.
    harp = s.part('harp', HARP, pan=.3, send=.6, gain_db=-2, ir=hall)
    for beat, notes, v in [(0, [38, 45], 58), (6, [69], 40), (16, [38, 50, 57], 52), (27, [65], 36),
                           (32, [34, 46], 54), (41, [62], 38), (48, [34, 41], 50), (56, [38, 45, 50], 52), (62, [57], 34)]:
        harp.n(beat, 3.5, notes, v)

    # A single soft drum at the turn, like something far away.
    drum = s.part('drum', TAIKO, pan=.0, send=.6, gain_db=-12, ir=hall, lpf=900)
    drum.n(31.5, 1.5, 38, 70)

    tail = 6.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


# ------------------------------------------------------------------ vigil (unchanged)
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


# ------------------------------------------------------------------ beds
BED_BEATS, BED_BPM = 48, 60          # 48 s; bed and night share it


def bed():
    """Day: open fifths on D, a viola line that barely moves, three far-off harp notes."""
    s = lab.Song(BED_BPM, seed=143)
    hall = dark_hall(3, 5.5)
    total = BED_BEATS
    bass = s.part('basses', SLOW, bank=50, pan=0, send=.4, gain_db=-2, ir=hall, expression=90, hpf=34)
    cel = s.part('celli', SLOW, bank=40, pan=-.25, send=.45, gain_db=-5, ir=hall, expression=84)
    via = s.part('violas', SLOW, bank=30, pan=.25, send=.55, gain_db=-8, ir=hall, expression=72)
    bass.n(0, total - .1, 26, 60)
    cel.n(0, total / 2 - .1, [38, 45], 50)
    cel.n(total / 2, total / 2 - .1, [38, 45], 50)
    for b, p, d in [(0, 53, 12), (12, 52, 12), (24, 50, 12), (36, 52, 12)]:
        via.n(b, d - .1, p, 40)
    for p in (bass, cel, via):
        for b in range(0, total, 12):
            p.ramp(b, b + 6, 11, 64, 100, 6)
            p.ramp(b + 6, b + 12, 11, 100, 66, 6)
    # A thin glass tone at the top, coming and going like wind in a doorway.
    glass = s.part('glass', GLASS_X, bank=EXPR, pan=.35, send=.7, gain_db=6, ir=hall)
    breathe(glass, 0, [(None, 14), (81, 10), (None, 14), (76, 10)], dyn=70, swell=.5, floor=.1, tail=.1)
    harp = s.part('harp', HARP, pan=-.3, send=.7, gain_db=5, ir=hall)
    for beat, p, v in [(9, 69, 40), (25.5, 65, 34), (40, 64, 36)]:
        harp.n(beat, 4, p, v)
    tail = 5.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


def night():
    """Night: the same pedal with a flat second above it and a low voice."""
    s = lab.Song(BED_BPM, seed=144)
    hall = dark_hall(4, 6.0)
    total = BED_BEATS
    bass = s.part('basses', SLOW, bank=50, pan=0, send=.4, gain_db=-1, ir=hall, expression=92, hpf=30)
    cel = s.part('celli', SLOW, bank=40, pan=-.25, send=.45, gain_db=-5, ir=hall, expression=84)
    via = s.part('violas', TREM, bank=30, pan=.28, send=.6, gain_db=-14, ir=hall, expression=60)
    vox = s.part('voices', OOHS_X, bank=EXPR, pan=.08, send=.65, gain_db=-9, ir=hall)
    bass.n(0, total - .1, 26, 62)
    cel.n(0, total / 2 - .1, [38, 45], 52)
    cel.n(total / 2, total / 2 - .1, [38, 46], 50)        # a Bb darkens the second half
    # D phrygian colour: Eb against D, very soft, then away.
    via.n(6, 10, 51, 34)
    via.n(30, 10, 51, 34)
    via.ramp(6, 11, 11, 20, 70, 6); via.ramp(11, 16, 11, 70, 10, 6)
    via.ramp(30, 35, 11, 20, 70, 6); via.ramp(35, 40, 11, 70, 10, 6)
    breathe(vox, 0, [(None, 16), (50, 6), (48, 6), (None, 12), (45, 8)], dyn=72, swell=.5, floor=.15, tail=.2)
    for p in (bass, cel):
        for b in range(0, total, 12):
            p.ramp(b, b + 6, 11, 66, 100, 6)
            p.ramp(b + 6, b + 12, 11, 100, 68, 6)
    harp = s.part('harp', HARP, pan=-.3, send=.75, gain_db=-6, ir=hall)
    harp.n(19, 4, 63, 30)
    harp.n(43, 4, 62, 30)
    tail = 5.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    x = lab.lp(x, 3200, 2)
    return lab.shape_tail(x, n_loop, tail), n_loop


def cave():
    """Underground: lower, colder and wider."""
    s = lab.Song(50, seed=44)
    hall = lab.hall_ir(4.0, (4.5, 3.6, 2.4, 1.2), .04, seed=12)
    total = 32  # beats, 38.4 s
    bass = s.part('basses', 49, bank=50, pan=0, send=.4, gain_db=-2, ir=hall, expression=90, hpf=34)
    cel = s.part('celli', 49, bank=40, pan=-.25, send=.45, gain_db=-4, ir=hall, expression=84)
    via = s.part('violas', 49, bank=30, pan=.25, send=.5, gain_db=-6, ir=hall, expression=74)
    vox = s.part('voices', OOHS, pan=.1, send=.6, gain_db=-8, ir=hall)
    bass.n(0, 31.9, 26, 60)
    cel.n(0, 15.9, [38, 45], 52)
    cel.n(16, 15.9, [38, 44], 50)   # a cold tritone colour
    via.n(4, 11.9, 51, 40)
    via.n(20, 11.9, 50, 40)
    vox.n(8, 8, 57, 36)
    vox.n(24, 7.9, 56, 34)
    for p in (bass, cel, via):
        for b in range(0, total, 8):
            p.ramp(b, b + 4, 11, 70, 100, 6)
            p.ramp(b + 4, b + 8, 11, 100, 72, 6)
    tail = 4.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    x = lab.lp(x, 2400, 2)
    return lab.shape_tail(x, n_loop, tail), n_loop


# ------------------------------------------------------------------ threat layers
THREAT_BPM, THREAT_BARS = 66, 16      # 64 beats = 58.18 s, shared by dread and chase


def dread():
    """A heartbeat and tremolo strings that swell and sink, in D."""
    s = lab.Song(THREAT_BPM, seed=145)
    hall = dark_hall(5, 4.0)
    total = THREAT_BARS * 4
    # Heartbeat: lub-dub on every beat, the second softer and a little late.
    heart = s.part('heart', TIMPANI, pan=0, send=.25, gain_db=-5, ir=hall, humanize=.004, lpf=700)
    for b in range(total):
        accent = 8 if b % 4 == 0 else 0
        heart.n(b, .3, 38, 78 + accent)
        heart.n(b + .3, .3, 38, 54 + accent // 2)
    # Tremolo celli on D with a flat second that comes and goes.
    trem = s.part('celli trem', TREM, bank=40, pan=-.2, send=.4, gain_db=1, ir=hall, expression=70)
    for b in range(0, total, 8):
        trem.n(b, 7.9, [38, 50], 60)
        trem.n(b + 4, 3.9, 39 if (b // 8) % 2 else 51, 54)
        trem.ramp(b, b + 5, 11, 40, 110, 10)
        trem.ramp(b + 5, b + 8, 11, 110, 50, 8)
    # High violins: a thin, held minor second.
    vln = s.part('violins', SLOW, bank=20, pan=.3, send=.55, gain_db=-8, ir=hall, expression=60, hpf=600)
    for b in range(0, total, 16):
        vln.n(b + 2, 13.5, [81, 82], 46)
        vln.ramp(b + 2, b + 9, 11, 20, 90, 8)
        vln.ramp(b + 9, b + 15.5, 11, 90, 20, 8)
    # Basses pizzicato, sparse, under the heartbeat.
    bpz = s.part('basses pizz', PIZZ, bank=50, pan=-.05, send=.3, gain_db=-6, ir=hall)
    for b in range(0, total, 8):
        bpz.n(b, 1, 26, 86)
        bpz.n(b + 5.5, 1, 27, 70)
    tail = 4.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


def chase():
    """A pursuit layer at the same tempo: spiccato ostinato, drums, brass."""
    s = lab.Song(THREAT_BPM, seed=146)
    hall = dark_hall(6, 3.0)
    total = THREAT_BARS * 4
    # Celli and basses in sixteenths: D with a stinging E flat.
    cel = s.part('celli', FAST, bank=40, pan=-.22, send=.25, gain_db=2, ir=hall, expression=110, humanize=.003)
    bas = s.part('basses', FAST, bank=50, pan=-.05, send=.22, gain_db=-4, ir=hall, expression=110, humanize=.003, hpf=30)
    cell = [38, 38, 50, 38, 39, 38, 50, 38, 38, 38, 50, 38, 41, 39, 38, 37]
    for bar in range(THREAT_BARS):
        lift = 2 if bar % 8 in (4, 5) else 0          # bars 5-6 of each eight climb a step
        for k, p in enumerate(cell):
            v = 92 if k % 4 == 0 else 70
            cel.n(bar * 4 + k * .25, .2, p + lift, v)
            if k % 2 == 0:
                bas.n(bar * 4 + k * .25, .2, p - 12 + lift if p < 45 else 26 + lift, v - 8)
    # Drums: low taiko and toms in a driving pattern.
    drm = s.part('taiko', TAIKO, pan=.05, send=.35, gain_db=-5, ir=hall, humanize=.003, lpf=2400)
    kit = s.part('kit', 48, drum=True, pan=0, send=.3, gain_db=-6, ir=hall, humanize=.003)
    for bar in range(THREAT_BARS):
        b = bar * 4
        for off, p, v in [(0, 38, 112), (.75, 38, 84), (1.5, 43, 96), (2, 38, 108), (2.75, 41, 86), (3.5, 43, 92), (3.75, 45, 96)]:
            drm.n(b + off, .4, p, v)
        kit.n(b, .3, 36, 96)
        kit.n(b + 2, .3, 36, 84)
        if bar % 4 == 3:
            for k in range(8):
                kit.n(b + 2 + k * .25, .2, 38, 60 + k * 6)
    # Brass stabs every two bars, and a long horn call every eight.
    brass = s.part('brass', 61, pan=.15, send=.4, gain_db=-7, ir=hall, expression=110)
    horns = s.part('horns', 60, pan=-.2, send=.5, gain_db=-7, ir=hall, expression=100)
    for bar in range(0, THREAT_BARS, 2):
        brass.n(bar * 4 + 3.5, .45, [38, 45, 51], 104)
    for b in (16, 48):
        horns.n(b, 6, [50, 57], 88)
        horns.ramp(b, b + 6, 11, 60, 115, 8)
    # Violins tremolo high, swelling into each eight-bar turn.
    vln = s.part('violins', TREM, bank=20, pan=.3, send=.4, gain_db=-9, ir=hall, expression=80)
    for bar in range(0, THREAT_BARS, 4):
        vln.n(bar * 4, 3.9 * 4, [74, 75], 70)
        vln.ramp(bar * 4, bar * 4 + 15.5, 11, 40, 112, 12)
    tail = 3.0
    x, n_loop = s.render(total, tail=tail, stems=STEMS)
    return lab.shape_tail(x, n_loop, tail), n_loop


# ------------------------------------------------------------------ lonely phrases
def lone(k):
    """One solo phrase with a long room. Returns (audio, length samples)."""
    s = lab.Song(60, seed=150 + k)
    hall = dark_hall(10 + k, 5.5)
    if k == 1:      # shakuhachi
        p = s.part('shakuhachi', SHAKU, bank=EXPR, pan=-.15, send=.4, gain_db=0, ir=hall, humanize=.01)
        end = breathe(p, .2, mel('A4:2.5 G4:.5 A4:1 C5:3 -:.5 A4:1 G4:1 F4:1.5 E4:.5 D4:4'), dyn=98, legato=.95, scoop=.2)
    elif k == 2:    # cello, low
        p = s.part('cello', CELLO_X, bank=EXPR, pan=.12, send=.4, gain_db=0, ir=hall)
        end = breathe(p, .2, mel('D3:2 F3:1 E3:1 D3:3 -:1 C3:1.5 D3:.5 F3:1 A3:2 G3:1 E3:1 D3:5'), dyn=92, legato=.97, swell=.45)
    elif k == 3:    # harp, a broken arpeggio that stops early
        p = s.part('harp', HARP, pan=.25, send=.65, gain_db=0, ir=hall)
        for beat, n, v in [(0, 38, 66), (.5, 45, 54), (1, 53, 52), (1.5, 57, 54), (2.5, 65, 50), (4, 64, 44),
                           (5.5, 62, 46), (7, 57, 40), (9, 58, 38), (10.5, 57, 42)]:
            p.n(beat, 3, n, v)
        end = 12
    elif k == 4:    # a humming voice, far off
        p = s.part('voice', OOHS_X, bank=EXPR, pan=-.25, send=.6, gain_db=0, ir=hall)
        end = breathe(p, .2, mel('A3:2 C4:2 D4:3 C4:1 A3:2 G3:2 A3:5'), dyn=86, legato=.98, swell=.5, floor=.3)
    elif k == 5:    # violin, thin and high
        p = s.part('violin', VIOLIN_X, bank=EXPR, pan=.3, send=.55, gain_db=-1, ir=hall, hpf=250)
        end = breathe(p, .2, mel('A5:3 G5:1 F5:2 E5:2 -:1 D5:1 E5:1 F5:1 E5:4 D5:4'), dyn=80, legato=.98, swell=.55, floor=.3)
    else:           # English horn
        p = s.part('english horn', EHORN_X, bank=EXPR, pan=-.08, send=.45, gain_db=0, ir=hall)
        end = breathe(p, .2, mel('D4:1.5 E4:.5 F4:2 A4:2 G4:1 F4:1 E4:2 -:1 F4:1 E4:1 C4:1 D4:5'), dyn=92, legato=.96, scoop=.12)
    tail = 6.0
    x, n_loop = s.render(end, tail=tail, stems=STEMS)
    x = lab.fade(lab.pad_to(x, n_loop + int(tail * lab.SR)), 0, 2.5)
    return x, n_loop


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    jobs = {'field': (title, -19, None), 'vigil': (vigil, -21, None), 'day': (bed, -22, 1), 'night': (night, -22, 1),
            'cave': (cave, -22, 1), 'dread': (dread, -20, 1), 'chase': (chase, -18, 1)}
    for k in range(1, 7):
        jobs[f'lone{k}'] = ((lambda k=k: lone(k)), -21, 1)
    for name in (sys.argv[2:] or list(jobs)):
        fn, lufs, ch = jobs[name]
        x, n = fn()
        y = lab.master_music(x, lufs=lufs)
        path = f'{OUT}/{name}.mp3'
        lab.encode_mp3(y, path, quality=4 if not ch else 5, channels=ch)
        meta[name] = round(n / lab.SR, 5)
        print(name, meta[name], round(len(y) / lab.SR, 2), 'lufs', round(lab.loudness(y), 1), 'peak', round(20 * np.log10(lab.peak(y)), 2), os.path.getsize(path))
    json.dump(meta, open(f'{OUT}/loops-{"-".join(meta)}.json', 'w'), indent=0)
