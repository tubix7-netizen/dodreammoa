"""드림이의 소망의 마을 — sound effects.

Musical cues use real instrument recordings from the MuseScore General
SoundFont (marimba, glockenspiel, celesta, harp, timpani, drums ...). Small
textures (pops, paper, splash, swishes) come from the CC0 SFX Kit by Wyzowl
(npm @fastmotion/sfx). Scale tones are separate files so the game can build
combos, letter chains and curtain runs from them at runtime.
"""
import os, sys, json
import numpy as np
import lab
from lab import SR, note_sample as ns, mix_at, db

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/somang/sfx'
FM = os.environ.get('FASTMOTION', '/tmp/sfx-kit/package/sounds')
os.makedirs(OUT, exist_ok=True)
ROOM = lab.hall_ir(1.3, (1.3, 1.0, .7, .4), .008, seed=31)
BEND12 = [(0, 101, 0), (0, 100, 0), (0, 6, 12), (0, 38, 0)]

# programs
MARIMBA, GLOCK, CELESTA, MUSICBOX, HARP, KALIMBA, TIMPANI = 12, 9, 8, 10, 46, 108, 47
FLUTE, CLAR, PIZZ, OCARINA, BIRD, TAIKO, MTOM, WOODBLOCK = 73, 71, 45, 79, 123, 116, 117, 115


def fm(name, rate=1.0):
    path = [os.path.join(FM, d, name + '.flac') for d in os.listdir(FM) if os.path.exists(os.path.join(FM, d, name + '.flac'))][0]
    x = lab.mono(lab.load(path))
    if rate != 1.0:
        import scipy.signal as sg
        n = int(len(x) / rate)
        x = sg.resample(x, n)
    return x


def kit(notes, kitno=0, tail=1.2):
    """notes: [(sec, drum key, dur, vel)] on a GM drum kit (0 standard, 40 brush, 48 orchestra)."""
    s = lab.Song(120)
    p = s.part('k', kitno, drum=True, send=0, humanize=0, vel_jitter=0)
    end = 0
    for t, k, d, v in notes:
        p.n(t * 2, d * 2, k, v)
        end = max(end, t + d)
    return lab.pad_to(s.render_part(p, (end + tail) * 2), int((end + tail) * SR))


def room(x, wet=.14):
    y = lab.reverb(lab.stereo(x), ROOM, wet=wet, dry=1, pre_hp=250)
    return y


MANIFEST = {}


def out(name, x, gain_db=0.0, stereo=False, wet=.12, fin=0.0, fout=.04):
    if wet:
        x = room(x, wet)
    if not stereo:
        x = lab.mono(x)
    x = lab.trim(x, -55, keep_head=.002, tail_db=-62)
    x = lab.fade(x, fin, fout)
    x = lab.limit(lab.normalize(x, -3.5 if stereo else -2.5), -3.5 if stereo else -2.5) * db(gain_db)
    path = f'{OUT}/{name}.mp3'
    lab.encode_mp3(x, path, quality=4, channels=2 if stereo else 1)
    MANIFEST[name] = round(len(x) / SR, 3)
    print(f'{name:12s} {len(x)/SR:5.2f}s {os.path.getsize(path):6d}B')


def S(*layers):
    """Mix layers [(signal, at_sec, gain_db)] into one stereo buffer."""
    acc = np.zeros((1, 2))
    for sig, at, g in layers:
        acc = mix_at(acc, lab.stereo(sig), int(at * SR), db(g))
    return acc


# ------------------------------------------------------------------ scale tones
TONES = [55, 60, 62, 64, 67, 69, 71, 72, 74, 76, 79, 81, 83, 84, 86, 88, 91, 93, 96]


def tone(p):
    body = ns(MARIMBA, p if p <= 96 else p - 12, .5, 96, tail=1.0)
    bell = ns(GLOCK, p, .35, 62, tail=.9) if p <= 100 else ns(CELESTA, p, .35, 70, tail=.9)
    return S((body, 0, 0), (bell, 0, -7 if p < 84 else -5))


for p in TONES:
    out(f't{p}', tone(p), gain_db=-2, wet=.1, fout=.08)

# ------------------------------------------------------------------ textures
out('pop1', fm('pop-small-out'), -3, wet=0)
out('pop2', fm('pop-medium-out'), -3, wet=0)
out('pop3', fm('pop-small-in'), -4, wet=0)
out('sparkle', fm('shimmer-short-sparkle'), -6, stereo=True, wet=0)
out('paper', fm('foley-paper-touch'), -4, wet=.05)
out('page', fm('props-page-turn'), -3, wet=.05)
out('swish', fm('swish-soft'), -4, wet=0)
out('cards', S((fm('foley-card-slide'), 0, 0), (fm('foley-card-slide', 1.12), .11, -2), (fm('foley-card-slide', .92), .23, -1), (fm('foley-card-touch'), .38, -6)), -3, wet=.05)

# ------------------------------------------------------------------ UI
out('tap', S((ns(WOODBLOCK, 84, .1, 70, tail=.3), 0, 0), (ns(MARIMBA, 84, .1, 50, tail=.3), 0, -10)), -7, wet=.05)
out('swap', S((fm('swish-soft'), 0, -2), (ns(MARIMBA, 72, .12, 70, tail=.4), .0, -6), (ns(MARIMBA, 79, .12, 66, tail=.4), .05, -8)), -5)
out('invalid', S((ns(MARIMBA, 55, .14, 80, tail=.4), 0, 0), (ns(MARIMBA, 50, .2, 74, tail=.5), .085, 0), (ns(WOODBLOCK, 60, .1, 50, tail=.3), 0, -12)), -5)
out('sale', S((fm('money-coin-drop')[:int(.45 * SR)], 0, -4), (ns(GLOCK, 81, .2, 80, tail=.8), .0, 0), (ns(GLOCK, 88, .3, 70, tail=.8), .08, -2)), -5)

# ------------------------------------------------------------------ characters
out('chirp', S((ns(BIRD, 84, .22, 90, tail=.3), 0, 0), (ns(KALIMBA, 76, .2, 80, tail=.6), .02, -6), (ns(KALIMBA, 88, .3, 76, tail=.6), .11, -6)), -3)
out('hello', S((ns(KALIMBA, 72, .2, 86, tail=.7), 0, 0), (ns(KALIMBA, 79, .35, 86, tail=.9), .1, 0), (fm('pop-small-out'), 0, -12)), -3)
out('stepl', S((ns(115, 70, .06, 46, bank=1, tail=.2), 0, 0), (kit([(0, 38, .05, 30)], 40, .2), 0, -6)), -12, wet=.04)
out('stepr', S((ns(115, 74, .06, 46, bank=1, tail=.2), 0, 0), (kit([(0, 38, .05, 28)], 40, .2), 0, -6)), -12, wet=.04)

# ------------------------------------------------------------------ mail run
whoop = ns(OCARINA, 72, .18, 80, tail=.25, cc=BEND12, bends=[(0, -4096), (.12, 1365)])
out('jump', S((fm('swish-soft'), 0, -3), (whoop, 0, -4)), -4)
out('land', S((fm('impact-light-soft'), 0, 0), (fm('foley-fabric-touch'), 0, -4), (ns(MARIMBA, 50, .08, 60, tail=.3), 0, -10)), -4, wet=.05)
out('glide', S((fm('swish-soft', .72), 0, 0), (fm('swish-soft', .9), .08, -5)), -6, wet=0)
out('settle', S((fm('swish-soft', .8), 0, -4), (ns(GLOCK, 84, .2, 70, tail=.8), 0, -2), (ns(GLOCK, 79, .2, 70, tail=.8), .07, -1), (ns(GLOCK, 72, .3, 74, tail=.9), .14, 0)), -4)
out('splash', S((fm('props-splash'), 0, 0), (fm('impact-medium-soft'), 0, -10)), -3, wet=.06)
roll = [(i * (.07 - i * .004), 38, .05, 50 + i * 9) for i in range(6)]
ign = kit(roll + [(.3, 49, .8, 78), (.3, 36, .2, 86)], 0, 1.4)
out('ignite', S((ign, 0, -3), (ns(GLOCK, [(0, 76, .2, 80), (.06, 79, .2, 84), (.12, 84, .2, 88), (.18, 88, .5, 94)], tail=1.2), .14, -2), (ns(TIMPANI, 43, .6, 100, tail=1.2), .3, -4), (fm('swish-medium'), .1, -6)), -1, stereo=True)

# ------------------------------------------------------------------ rhythm drum (두 · 둥 · 탁)
out('beat1', S((ns(TAIKO, 45, .5, 110, tail=1.0), 0, 0), (kit([(0, 36, .2, 100)], 48, .8), 0, -4)), -1, wet=.14)
out('beat2', S((ns(TAIKO, 50, .5, 112, tail=1.0), 0, 0), (ns(MTOM, 55, .3, 100, tail=.8), 0, -5)), -1, wet=.14)
beat3 = S((kit([(0, 38, .2, 118), (0, 49, 1.2, 96), (0, 36, .2, 100)], 0, 1.6), 0, 0),
          (ns(GLOCK, [(0.02, 84, .4, 96), (0.06, 91, .5, 90)], tail=1.2), 0, -4), (ns(TAIKO, 52, .5, 118, tail=1.0), 0, -4))
out('beat3', beat3, 0, stereo=True, wet=.16)
roll2 = [(i * .055, 38, .05, 40 + i * 6) for i in range(9)] + [(.5, 49, 1.2, 92), (.5, 36, .2, 96)]
out('roll', S((kit(roll2, 0, 1.6), 0, -2), (ns(GLOCK, [(.5, 72, .3, 80), (.56, 76, .3, 84), (.62, 79, .3, 88), (.68, 84, .6, 96), (.76, 91, .6, 80)], tail=1.4), 0, -3), (ns(TIMPANI, 41, .5, 100, tail=1.4), .5, -6)), 0, stereo=True)

# ------------------------------------------------------------------ fanfares
out('curtain', S((ns(TIMPANI, 41, .4, 104, tail=1.6), 0, 0), (kit([(.0, 52, 1.4, 50), (.46, 81, .9, 60)], 0, 1.4), 0, -8),
                 (ns(CELESTA, [(.47, 84, .7, 90), (.47, 76, .7, 70), (.47, 72, .7, 70)], tail=1.4), 0, -2)), -1, stereo=True)
out('duethit', S((ns(TIMPANI, 43, .4, 96, tail=1.2), 0, 0), (fm('swish-medium'), -.0, -6), (ns(GLOCK, [(0, 79, .5, 90), (0, 84, .5, 80)], tail=1.2), 0, -3)), -2, stereo=True)
out('duetbig', S((ns(TIMPANI, 41, .4, 112, tail=1.6), 0, 0), (kit([(0, 49, 1.4, 90)], 0, 1.6), 0, -6), (fm('shimmer-short-sparkle'), 0, -8),
                 (ns(GLOCK, [(0, 84, .6, 96), (0, 88, .6, 86), (.05, 91, .7, 86)], tail=1.4), 0, -2)), -1, stereo=True)
out('power', S((fm('pop-large-out'), 0, -2), (ns(TIMPANI, 43, .3, 108, tail=1.2), 0, -3), (fm('appear-burst'), 0, -9),
               (ns(GLOCK, [(.02, 79, .3, 90), (.06, 84, .3, 90), (.1, 88, .3, 92), (.14, 91, .5, 96)], tail=1.2), 0, -3)), -1, stereo=True)
out('buddy', S((fm('props-box-open'), 0, -6), (ns(CELESTA, [(.0, 79, .4, 86), (.086, 76, .4, 80), (.172, 81, .4, 84), (.258, 84, .8, 90)], tail=1.4), 0, -1),
               (ns(HARP, [(.26, 48, 1.2, 90), (.28, 55, 1.2, 80), (.30, 64, 1.2, 80), (.32, 72, 1.2, 76)], tail=1.6), 0, -3), (ns(GLOCK, 96, .5, 60, tail=1.0), .42, -10)), -1, stereo=True)
title = S((ns(HARP, [(0, 41, 1.8, 92), (.02, 48, 1.8, 80), (.04, 57, 1.8, 78), (.06, 65, 1.8, 76)], tail=1.8), 0, -2),
          (ns(CELESTA, [(0, 72, .3, 92), (.15, 69, .3, 84), (.3, 72, .3, 88), (.45, 77, .9, 98), (.9, 76, .8, 90)], tail=1.6), 0, 0),
          (ns(GLOCK, [(.45, 89, .6, 60), (.9, 88, .8, 60)], tail=1.4), 0, -8), (ns(FLUTE, [(.45, 77, 1.1, 74)], tail=1.2), 0, -9))
out('title', title, 0, stereo=True, wet=.2)
fin = S((ns(PIZZ, [(0, 67, .2, 96), (.083, 72, .2, 96), (.166, 76, .2, 96), (.249, 74, .2, 96)], tail=.6), 0, -2),
        (ns(GLOCK, [(0, 79, .2, 80), (.083, 84, .2, 80), (.166, 88, .2, 80), (.249, 86, .2, 80)], tail=.6), 0, -9),
        (ns(HARP, [(.4, 48, 1.2, 96), (.42, 60, 1.2, 90), (.44, 64, 1.2, 88), (.46, 67, 1.2, 88), (.48, 72, 1.3, 90)], tail=1.5), 0, -2),
        (ns(CELESTA, [(.4, 76, 1.0, 92), (.45, 79, 1.0, 92), (.5, 84, 1.2, 98)], tail=1.5), 0, -1), (ns(TIMPANI, 48, .4, 96, tail=1.5), .4, -5))
out('finish', fin, 0, stereo=True, wet=.18)

win = S((ns(FLUTE, [(0, 72, .14, 96), (.15, 76, .14, 96), (.3, 79, .14, 98), (.45, 84, 1.2, 104)], tail=1.4), 0, -2),
        (ns(CLAR, [(0, 64, .14, 88), (.15, 67, .14, 88), (.3, 72, .14, 90), (.45, 76, 1.2, 92)], tail=1.4), 0, -5),
        (ns(PIZZ, [(0, 48, .2, 100), (.15, 55, .2, 96), (.3, 60, .2, 96), (.45, 48, .3, 104), (.45, 64, .3, 96), (.45, 67, .3, 96)], tail=1.0), 0, -3),
        (ns(GLOCK, [(.45, 84, .7, 86), (.6, 88, .7, 80), (.75, 91, .8, 80), (.9, 96, 1.0, 76)], tail=1.4), 0, -6),
        (ns(HARP, [(.45 + i * .025, p, 1.4, 84) for i, p in enumerate([48, 55, 60, 64, 67, 72, 76, 79])], tail=1.6), 0, -4),
        (kit([(0, 42, .1, 50), (.15, 42, .1, 46), (.3, 42, .1, 50), (.45, 49, 1.6, 80), (.45, 36, .2, 90)], 0, 1.8), 0, -10),
        (ns(TIMPANI, [(0, 43, .1, 70), (.15, 43, .1, 74), (.3, 43, .1, 80), (.45, 36, .8, 104)], tail=1.6), 0, -6))
out('win', win, 0, stereo=True, wet=.2)
lose = S((ns(CLAR, [(0, 72, .3, 84), (.3, 69, .3, 80), (.6, 65, .3, 78), (.9, 60, 1.0, 76)], tail=1.2), 0, -2),
         (ns(HARP, [(.9, 41, 1.4, 70), (.93, 48, 1.4, 66), (.96, 57, 1.4, 64), (.99, 65, 1.4, 64)], tail=1.6), 0, -6),
         (ns(PIZZ, [(0, 53, .2, 70), (.3, 50, .2, 70), (.6, 46, .2, 70)], tail=.6), 0, -8))
out('lose', lose, -2, stereo=True, wet=.2)
knock = lambda p: ns(WOODBLOCK, p, .08, 100, tail=.3)
build = S((knock(55), 0, -2), (kit([(0, 45, .1, 80)], 0, .4), 0, -8), (knock(55), .16, -3), (kit([(.16, 45, .1, 76)], 0, .4), 0, -8), (knock(58), .32, -1),
          (ns(HARP, [(.36 + i * .03, p, 1.4, 86) for i, p in enumerate([60, 64, 67, 72, 76, 79])], tail=1.5), 0, -2),
          (ns(CELESTA, [(.52, 84, .9, 92), (.52, 76, .9, 76)], tail=1.4), 0, -3), (ns(TIMPANI, 36, .5, 92, tail=1.4), .36, -8))
out('build', build, 0, stereo=True, wet=.16)

json.dump(MANIFEST, open(f'{OUT}/sfx.json', 'w'), indent=0)
print(len(MANIFEST), 'sounds')
