"""환난에서 살아남기 — sound effects and positional foley.

sfx/    one-shots called through sfx(key) in game.js
foley/  material clips placed in the world by foleyPlay(name); frequent ones
        have numbered variants so steps and searches never repeat exactly.

Sources: MuseScore General SoundFont recordings (drums, percussion, harp,
choir, strings, brass, bird), the CC0 SFX Kit by Wyzowl, and the physical
models in foley.py.
"""
import os, sys, json
import numpy as np
import lab
import foley as F
from lab import SR, db, note_sample as ns, mix_at

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival'
FM = os.environ.get('FASTMOTION', '/tmp/sfx-kit/package/sounds')
ROOM = lab.hall_ir(.9, (.9, .7, .5, .3), .006, seed=51)
HALL = lab.hall_ir(2.8, (3.0, 2.4, 1.7, .9), .03, seed=52)
FAR = lab.hall_ir(3.5, (3.6, 2.8, 1.6, .6), .06, seed=53)
MANIFEST = {'sfx': {}, 'foley': {}}


def fm(name, rate=1.0):
    for d in os.listdir(FM):
        p = os.path.join(FM, d, name + '.flac')
        if os.path.exists(p):
            x = lab.mono(lab.load(p))
            if rate != 1.0:
                import scipy.signal as sg
                x = sg.resample(x, int(len(x) / rate))
            return x
    raise FileNotFoundError(name)


def kit(notes, kitno=0, tail=1.0, rate=1.0):
    s = lab.Song(120)
    p = s.part('k', kitno, drum=True, send=0, humanize=0, vel_jitter=0)
    end = 0
    for t, k, d, v in notes:
        p.n(t * 2, d * 2, k, v)
        end = max(end, t + d)
    x = lab.mono(lab.pad_to(s.render_part(p, (end + tail) * 2), int((end + tail) * SR)))
    if rate != 1.0:
        import scipy.signal as sg
        x = sg.resample(x, int(len(x) / rate))
    return x


def S(*layers):
    acc = np.zeros(1)
    for sig, at, g in layers:
        acc = mix_at(acc, lab.mono(sig), int(at * SR), db(g))
    return acc


def S2(*layers):
    acc = np.zeros((1, 2))
    for sig, at, g in layers:
        acc = mix_at(acc, lab.stereo(sig), int(at * SR), db(g))
    return acc


def write(kind, name, x, gain_db=0.0, wet=0.0, ir=None, stereo=False, fout=.03, lpf=None, hpf=None, peak=-3.0, maxlen=None):
    if hpf:
        x = lab.hp(x, hpf, 2)
    if lpf:
        x = lab.lp(x, lpf, 2)
    if wet:
        x = lab.reverb(lab.stereo(x), ir if ir is not None else ROOM, wet=wet, dry=1, pre_hp=150)
    if not stereo:
        x = lab.mono(x)
    x = lab.trim(x, -58, keep_head=.002, tail_db=-52)
    if maxlen and len(x) > maxlen * SR:
        x = lab.fade(x[:int(maxlen * SR)], 0, maxlen * .4)
    x = lab.fade(x, 0, fout)
    x = lab.limit(lab.normalize(x, peak), peak) * db(gain_db)
    path = f'{OUT}/{kind}/{name}.mp3'
    lab.encode_mp3(x, path, quality=4 if stereo else 5, channels=2 if stereo else 1)
    MANIFEST[kind][name] = round(len(x) / SR, 3)
    print(f'{kind}/{name:12s} {len(x)/SR:5.2f}s {os.path.getsize(path):6d}B')


def sfx(name, x, gain_db=0, **k):
    write('sfx', name, x, gain_db, **k)


def fol(name, x, gain_db=0, **k):
    write('foley', name, x, gain_db, **k)


os.makedirs(OUT + '/sfx', exist_ok=True)
os.makedirs(OUT + '/foley', exist_ok=True)
R = np.random.default_rng(77)

# =========================================================== footsteps
# Heel, then the roll of the sole. Each surface gets three takes.
def step_env(u):
    return np.exp(-((u - .12) / .07) ** 2) + .55 * np.exp(-((u - .55) / .16) ** 2)


for v in range(3):
    s = 100 + v
    fol(f'stone{v+1}', S((kit([(0, 37, .1, 70 + v * 8)], 0, .3, rate=.52 + .05 * v), 0, -2), (F.thump(.12, 85, s, .7), 0, -10),
                        (F.crunch(.16, 900, 1500, 7000, s, step_env, amp_sigma=.6), .008, -6)), -7, lpf=7000, hpf=90, maxlen=0.3)
    fol(f'wood{v+1}', S((F.thump(.2, 95 + 8 * v, s, 1.0), 0, -4), (F.modal_hit('plank', 165 + 18 * v, .22, s, .7, .2), 0, -3),
                       (fm('foley-wood-touch', .8 + .07 * v), .004, -6), (F.crunch(.12, 300, 900, 4000, s, step_env), .03, -14)), -7, lpf=5000, hpf=70)
    fol(f'sand{v+1}', S((F.crunch(.26, 2600, 900, 6500, s, step_env, amp_sigma=.5), 0, 0), (F.thump(.12, 70, s, .6), 0, -12)), -9, hpf=90)
    fol(f'soil{v+1}', S((F.crunch(.22, 1500, 500, 3800, s, step_env, amp_sigma=.6), 0, 0), (F.thump(.15, 75, s, .9), 0, -9)), -8, lpf=4500, hpf=80)
    fol(f'leaves{v+1}', S((F.crunch(.32, 1800, 1800, 9000, s, step_env, grain=(.0008, .004), amp_sigma=1.0), 0, 0),
                         (F.thump(.12, 80, s, .5), 0, -14), (fm('foley-fabric-touch', 1.3 + .1 * v), .03, -10)), -9, hpf=100)
    fol(f'rain{v+1}', S((fm('props-splash', 1.5 + .15 * v)[:int(.32 * SR)], 0, -1), (F.thump(.14, 80, s, .7), 0, -10),
                       (F.crunch(.2, 1200, 2000, 8000, s, step_env), .01, -8)), -8, hpf=90)
    shards = S(*[(F.modal_hit('glass', R.uniform(2400, 4200), .25, s * 10 + i, .5, .4), R.uniform(0, .09), -6 - i * 2) for i in range(5)])
    fol(f'shards{v+1}', S((shards, 0, 0), (F.crunch(.2, 1500, 2500, 9000, s, step_env), 0, -6), (F.thump(.12, 85, s, .6), 0, -12)), -8, hpf=100)

# =========================================================== enemy and npc steps
for v in range(3):
    s = 200 + v
    nails = S(*[(F.modal_hit('metal', R.uniform(2800, 3600), .12, s * 7 + i, .6, .2), .006 + i * .012, -10) for i in range(2)])
    fol(f'boot{v+1}', S((kit([(0, 37, .1, 92)], 0, .3, rate=.6 + .04 * v), 0, -2), (F.thump(.16, 90, s, 1.0), 0, -7), (nails, 0, -2),
                       (F.crunch(.18, 700, 1200, 6000, s, step_env), .01, -8)), -5, hpf=80, maxlen=0.34)
for v in range(2):
    s = 300 + v
    scrape = F.crunch(.5, 1400, 300, 2500, s, lambda u: np.sin(np.pi * u) ** 1.2, grain=(.002, .008))
    fol(f'drag{v+1}', S((F.thump(.18, 65, s, 1.0), 0, -6), (scrape, .05, -2)), -6, lpf=3200, hpf=70)
    fol(f'tread{v+1}', S((F.thump(.3, 55, s, 1.3), 0, -2), (kit([(0, 41, .2, 100)], 0, .4, rate=.7), 0, -3),
                        (F.crunch(.25, 900, 500, 3500, s, step_env), .02, -6)), -4, lpf=3000, hpf=55, maxlen=0.45)
patrol = S((kit([(0, 37, .1, 92)], 0, .3, rate=.6), 0, -2), (F.thump(.16, 90, 401, 1.0), 0, -7),
           (kit([(.03, 54, .2, 40)], 0, .4), 0, -10), (F.modal_hit('metal', 1900, .3, 402, .5), .05, -14))
fol('patrol', patrol, -6, hpf=80, maxlen=0.4)

# =========================================================== contact
fol('palm', S((fm('impact-medium-soft'), 0, 0), (fm('foley-fabric-touch'), 0, -4), (F.thump(.16, 80, 501), 0, -5)), -3)
fol('brace', S((fm('impact-heavy-firm'), 0, 0), (F.modal_hit('plank', 120, .3, 502, 1.0), 0, -4), (F.modal_hit('bronze', 640, .9, 503, .6), .01, -12)), -2, wet=.1)
fol('weight', S((fm('impact-heavy-hard'), 0, 0), (F.thump(.25, 60, 504, 1.4), 0, -3), (fm('foley-fabric-touch', .8), 0, -8)), -1)
fol('edge', S((fm('swish-hard', 1.15), 0, -3), (fm('impact-medium-hard'), .05, -2), (F.modal_hit('metal', 1720, .5, 505, .6), .055, -11),
              (F.modal_hit('metal', 2545, .4, 506, .5), .06, -14)), -2)

# =========================================================== doors
latch = lambda h: fm('mechanical-latch-heavy' if h else 'mechanical-latch-light')
open_creak = F.creak(.55, 38, 70, 601)
fol('open', S((latch(False), 0, -4), (open_creak, .07, -3), (F.thump(.1, 110, 602, .5), 0, -10)), -4, wet=.12, lpf=6500)
gate_creak = F.creak(1.0, 22, 40, 603, modes=(180, 330, 520, 870, 1300))
fol('gate', S((latch(True), 0, -3), (gate_creak, .1, -2), (F.thump(.3, 60, 604, 1.3), .95, -4), (F.modal_hit('metal', 680, .5, 605, .6), .2, -16)), -3, wet=.18, lpf=5500)
fol('close', S((F.creak(.18, 50, 80, 606), 0, -10), (F.thump(.22, 75, 607, 1.3), .12, 0), (F.modal_hit('plank', 114, .3, 608, 1.0), .12, -6),
               (latch(False), .15, -6)), -3, wet=.14, lpf=6000)
knock = lambda s: S((F.modal_hit('plank', 140 + R.uniform(-8, 8), .25, s, 1.0, .3), 0, -2), (F.thump(.14, 95, s, .9), 0, -3))
fol('rap', S((knock(611), 0, 0), (knock(612), .19, -2), (knock(613), .47, 1)), -3, wet=.18, lpf=4500)
bash = S((fm('impact-heavy-firm'), 0, 0), (F.thump(.35, 55, 621, 1.6), 0, -2), (F.modal_hit('plank', 110, .4, 622, 1.0), 0, -5),
         (F.crunch(.3, 700, 800, 5000, 623, lambda u: np.exp(-u * 5)), .02, -10))
fol('bash', bash, -1, wet=.14)
splinter = S((fm('impact-heavy-hard'), 0, 0), (F.crunch(.5, 2500, 700, 7000, 624, lambda u: np.exp(-u * 4), grain=(.001, .006), amp_sigma=1.1), 0, -3),
             (F.modal_hit('wood', 220, .3, 625, 1.0), .08, -6), (F.thump(.3, 60, 626, 1.2), 0, -5))
fol('splinter', splinter, -1, wet=.12)
glass = S((F.modal_hit('glass', 1340, .6, 631, 1.0), 0, -4), (F.crunch(.4, 2000, 2500, 12000, 632, lambda u: np.exp(-u * 6), ring=(2500, 7000)), 0, -2),
          *[(F.modal_hit('glass', R.uniform(1500, 4600), .5, 640 + i, .7), .02 + i * .04 + R.uniform(0, .03), -6 - i) for i in range(8)])
fol('glass', glass, -2, wet=.1)

# =========================================================== searching
def jar(seed):
    return S((F.modal_hit('ceramic', 620 + R.uniform(-40, 40), .5, seed, 1.0), 0, 0), (F.modal_hit('ceramic', 790, .4, seed + 1, .6), .08, -5),
             (F.crunch(.2, 400, 900, 4000, seed, lambda u: np.exp(-u * 4)), .09, -12))
fol('jar', jar(701), -6, wet=.08)
fol('tools', S((F.modal_hit('metal', 1544, .5, 702, .9), .02, -4), (F.modal_hit('metal', 940, .6, 703, .8), .08, -5), (F.modal_hit('metal', 1241, .4, 704, .5), .12, -8),
               (F.modal_hit('plank', 208, .2, 705, .5), 0, -6)), -7, wet=.08)
fol('cloth', S((fm('foley-fabric-slide'), 0, 0), (fm('foley-fabric-touch', 1.1), .18, -5)), -6)
fol('paper', S((fm('foley-paper-slide'), 0, -1), (fm('foley-paper-touch'), .1, -3)), -7)
fol('chest', S((fm('props-box-open', .85), 0, 0), (F.modal_hit('plank', 230, .25, 706, .8), 0, -5), (F.creak(.25, 60, 95, 707), .03, -12)), -5, wet=.1)

# =========================================================== breath and voices
fol('hush', S((F.breath_noise(.7, 801, 500, 2200, .25, .35), 0, 0), (F.breath_noise(.5, 802, 400, 1600, .1, .3), .62, -3)), -12, lpf=3000)
growl = F.voice(1.1, lambda u: 62 + 12 * np.sin(np.pi * u), 'growl', 803, vib_rate=7, vib_depth=.03, jitter=.08, breath=.35, sub=.6, harmonics=50)
growl *= np.sin(np.linspace(0, np.pi, len(growl))) ** .8
fol('breath', S((growl, 0, 0), (F.breath_noise(1.1, 804, 250, 1800, .3, .5), 0, -6)), -5, lpf=3500)

# =========================================================== nature
for v in range(3):
    d = fm('props-drip', .85 + .2 * v)
    fol(f'drip{v+1}', d[:int(.6 * SR)], -9, wet=.35, ir=HALL, maxlen=1.2)
fol('embers', F.crackle(.8, 26, 811, hiss=.05), -8)
wash = F.crunch(1.2, 300, 300, 2500, 812, lambda u: np.sin(np.pi * u), grain=(.004, .02))
bubbles = S(*[(F.chirp(.02, R.uniform(500, 1100), R.uniform(1200, 2200)), R.uniform(0, 1.0), -6 - R.uniform(0, 8)) for _ in range(26)])
fol('water', S((wash, 0, -4), (bubbles, 0, 0)), -10, lpf=4000)
for v in range(4):
    if v < 2:
        b = ns(123, 79 + v * 5, .4, 100, tail=.2)
        b = lab.mono(b)[:int(.5 * SR)]
    else:
        b = F.bird(900 + v, .7)
    fol(f'bird{v+1}', b, -12, hpf=1200, wet=.25, ir=FAR, maxlen=1.0)
for v in range(2):
    fol(f'insect{v+1}', S((F.cricket(1.3, 4300 + 350 * v, 910 + v), 0, 0), (F.cricket(1.3, 4800 - 200 * v, 920 + v), .11, -6)), -16, hpf=2500)

# =========================================================== pebbles (thrown stones)
peb = S(*[(F.modal_hit('stone', R.uniform(1800, 3200), .12, 950 + i, 1.0 - i * .12), [0, .07, .16, .24, .33, .4][i], -i * 2.2) for i in range(6)],
        (F.crunch(.4, 600, 1500, 7000, 960, lambda u: np.exp(-u * 4)), .2, -12))
fol('pebbles', peb, -5, wet=.14)

# =========================================================== one-shots
sfx('swing1', S((fm('swish-medium'), 0, 0), (fm('whoosh-fast-soft'), 0, -8)), -3)
sfx('swing2', S((fm('swish-hard', .9), 0, -1)), -3)
sfx('hit', S((fm('impact-medium-hard'), 0, 0), (F.thump(.22, 75, 1001, 1.4), 0, -2), (kit([(0, 62, .1, 100)], 0, .3, rate=.75), 0, -6)), -2)
sfx('crit', S((fm('impact-heavy-hard'), 0, 0), (F.thump(.3, 60, 1002, 1.6), 0, -1), (fm('swish-hard', 1.1), 0, -9),
              (kit([(0, 41, .2, 110)], 0, .4, rate=.8), 0, -6)), -1, wet=.08)
sfx('poof', S((fm('appear-poof'), 0, 0), (F.breath_noise(.6, 1003, 200, 1500, .05, .4), 0, -6)), -4, wet=.2, ir=HALL, maxlen=1.2)
sfx('hurt', S((fm('impact-heavy-soft'), 0, 0), (F.voice(.32, lambda u: 160 - 50 * u, 'a', 1004, jitter=.05, breath=.4, harmonics=30), .02, -6),
              (F.thump(.2, 70, 1005, 1.0), 0, -3)), -2, lpf=4500)
moan = F.voice(1.4, lambda u: 105 - 30 * u, 'o', 1006, vib_rate=4.5, vib_depth=.04, jitter=.06, breath=.25, sub=.5, vowel_end='u')
moan *= np.sin(np.linspace(0, np.pi, len(moan))) ** .7
sfx('moan', moan, -5, wet=.3, ir=HALL, lpf=3000, maxlen=2.4)
sfx('door', S((latch(False), 0, -4), (F.creak(.5, 40, 75, 1007), .07, -3)), -4, wet=.12, lpf=6500)
sfx('gate', S((latch(True), 0, -3), (F.creak(.9, 24, 42, 1008, modes=(180, 330, 520, 870, 1300)), .1, -2), (F.thump(.3, 60, 1009, 1.3), .9, -4)), -3, wet=.18, lpf=5500)
sfx('bang', bash, -1, wet=.14)
crack = S((F.crunch(.35, 3000, 900, 8000, 1010, lambda u: np.exp(-u * 7), grain=(.0006, .004), amp_sigma=1.2), 0, 0),
          (F.modal_hit('wood', 320, .25, 1011, 1.0), 0, -4), (F.thump(.15, 90, 1012, .8), 0, -6))
sfx('crack', crack, -3)
sfx('glass', glass, -2, wet=.1)
sfx('pick', S((fm('foley-fabric-touch', 1.2), 0, 0), (fm('foley-plastic-touch', .8), .03, -10)), -7)
bites = S(*[(S((F.crunch(.09, 3500, 1200, 6000, 1020 + i, lambda u: np.exp(-u * 5), amp_sigma=1.0), 0, 0), (F.thump(.08, 120, 1030 + i, .5), 0, -8)), i * .13, -i * 1.5) for i in range(3)])
sfx('eat', bites, -5)

def gulp(seed):
    t = F.t_axis(.12)
    f = 520 * np.exp(-t * 14) + 160
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    return S((s, 0, 0), (F.thump(.1, 110, seed, .6), 0, -6), (F.chirp(.025, 700, 1400), .05, -12))
sfx('drink', S((gulp(1040), 0, 0), (gulp(1041), .19, -1), (F.breath_noise(.3, 1042, 600, 2500, .02, .2), .4, -14)), -4, lpf=3000)
sfx('heal', S((fm('foley-fabric-slide'), 0, -3), (fm('shimmer-short-soft'), .05, -8), (ns(46, [(0.1, 74, .6, 60), (.18, 81, .6, 56)], tail=1.0), 0, -10)), -5, wet=.12, maxlen=1.4)
call = F.voice(1.0, lambda u: np.interp(u, [0, .13, .23, .36, .94, 1], [266, 369, 325, 349, 172, 160]), 'a', 1043, jitter=.02, breath=.15, vowel_end='e')
call *= np.clip(np.linspace(0, 8, len(call)), 0, 1) * np.clip(np.linspace(6, 0, len(call)), 0, 1)
sfx('distantCall', call, -6, lpf=1800, hpf=250, wet=.7, ir=FAR, maxlen=2.6)
holy = S2((ns(52, [(0, 62, 2.2, 80), (0, 66, 2.2, 76), (0, 69, 2.2, 76), (0, 74, 2.2, 74)], tail=2.2, cc=[(0, 11, 60), (.4, 11, 100)]), 0, 0),
          (ns(46, [(i * .06, p, 2.0, 76) for i, p in enumerate([62, 66, 69, 74, 78, 81, 86])], tail=2.2), 0, -3),
          (ns(14, 86, 1.0, 54, bank=8, tail=2.0), .4, -14))
sfx('holy', holy, -1, wet=.3, ir=HALL, stereo=True, maxlen=3.5)
lvl = S2((ns(46, [(i * .07, p, 1.2, 84) for i, p in enumerate([67, 72, 76, 79])], tail=1.4), 0, 0), (ns(8, [(.28, 84, .8, 84), (.28, 79, .8, 70)], tail=1.3), 0, -4))
sfx('lvl', lvl, -2, wet=.2, ir=HALL, stereo=True, maxlen=2.2)
sfx('nail', S((F.modal_hit('metal', 2100, .4, 1050, 1.0), 0, -2), (F.modal_hit('plank', 180, .2, 1051, .8), 0, -4), (F.thump(.08, 140, 1052, .6), 0, -8)), -4, wet=.12)
chop = S((fm('impact-medium-firm'), 0, 0), (F.modal_hit('wood', 190, .3, 1060, 1.0), 0, -2), (F.crunch(.15, 2000, 1000, 6000, 1061, lambda u: np.exp(-u * 8)), .005, -8))
sfx('chop', chop, -2, wet=.1)
for v in range(3):
    leaves = F.crunch(.42, 2200 + v * 400, 1500, 8500, 1070 + v, lambda u: np.sin(np.pi * u) ** 1.4, grain=(.001, .005), amp_sigma=.9)
    sfx(f'rustle{v+1}', S((leaves, 0, 0), (fm('foley-fabric-slide', 1.1 + .1 * v), .02, -6)), -9)
sfx('splash', S((fm('props-splash'), 0, 0), (F.thump(.2, 70, 1080, .8), 0, -8)), -3, wet=.08)
sfx('tock', S((ns(115, 70, .06, 70, tail=.3), 0, 0)), -10, wet=.08)
sfx('sling', S((fm('whoosh-fast-soft', 1.2), 0, 0), (fm('foley-fabric-touch', 1.4), 0, -8)), -4)
sfx('bowlock', S((fm('mechanical-latch-light', .9), 0, -2), (F.creak(.12, 120, 160, 1090, modes=(700, 1100, 1800)), .02, -8)), -7)
sfx('flyby', S((fm('whoosh-fast-hard', 1.35), 0, 0), (F.chirp(.12, 1600, 600), .02, -18)), -4)
sfx('drawbow', S((F.creak(.45, 40, 110, 1091, modes=(420, 760, 1250, 2000)), 0, 0), (fm('foley-fabric-slide', 1.2), 0, -10)), -7)
twang = F.karplus_twang(98, .6, 1092)
sfx('bow', S((twang, 0, 0), (fm('swish-soft', 1.2), .01, -6), (F.thump(.1, 120, 1093, .6), 0, -8)), -3)
horn = S2((ns(60, [(0, 50, .7, 100), (.75, 57, 1.6, 108)], tail=1.6, cc=[(0, 11, 90), (.75, 11, 120)]), 0, 0),
          (ns(57, [(0, 38, .7, 90), (.75, 45, 1.6, 98)], tail=1.6), 0, -6))
sfx('horn', horn, -2, wet=.5, ir=FAR, stereo=True, lpf=4500, maxlen=3.5)
for i, p in enumerate([62, 64, 67, 69, 72, 74]):
    sfx(f'harp{i+1}', ns(46, p, 1.2, 84, tail=1.2), -6, wet=.2, ir=HALL, maxlen=1.8)
sfx('hum', S2((ns(53, [(0, 50, 1.4, 70), (0, 57, 1.4, 66), (0, 62, 1.4, 64)], tail=1.0, cc=[(0, 11, 70), (.5, 11, 100), (1.2, 11, 60)]), 0, 0)), -6, wet=.25, ir=HALL, stereo=True, maxlen=2.5)
sfx('page', fm('props-page-turn'), -5)
sfx('boom', S((fm('boom-hit-strong'), 0, 0), (fm('cinematic-thunder-big'), .02, -10)), 0, wet=.15, maxlen=3)
sfx('block', S((F.modal_hit('bronze', 520, 1.0, 1100, 1.0), 0, -3), (fm('impact-heavy-firm'), 0, 0), (F.modal_hit('plank', 140, .3, 1101, .8), 0, -6)), -2, wet=.12)
fire = S((F.crackle(1.0, 40, 1110, hiss=.12), 0, 0), (fm('whoosh-medium-soft', .7), 0, -6))
sfx('fire', fire, -5)
sfx('craft', S((fm('foley-wood-slide'), 0, -3), (F.modal_hit('plank', 230, .2, 1120, .8), .2, -4), (F.modal_hit('metal', 1500, .3, 1121, .5), .32, -12)), -6)
sfx('equip', S((fm('foley-fabric-touch'), 0, 0), (fm('mechanical-latch-light', 1.3), .06, -8)), -6)
sfx('tap', S((ns(115, 79, .05, 54, tail=.2), 0, 0)), -14)
sfx('nope', S((ns(115, 60, .06, 70, tail=.2), 0, 0), (ns(115, 55, .06, 70, tail=.2), .09, 0)), -12)
sfx('sleep', S2((ns(46, [(0, 67, 1.6, 74), (.25, 64, 1.6, 70), (.5, 60, 2.0, 72)], tail=1.8), 0, 0), (fm('foley-fabric-slide', .8), 0, -12)), -4, wet=.25, ir=HALL, stereo=True, maxlen=3)
sfx('wake', S2((ns(46, [(0, 60, 1.2, 74), (.12, 64, 1.2, 74), (.24, 67, 1.2, 76), (.36, 72, 1.6, 80)], tail=1.6), 0, 0)), -4, wet=.25, ir=HALL, stereo=True, maxlen=2.5)
dawn = S2((ns(49, [(0, 50, 2.6, 70), (0, 57, 2.6, 66), (0, 62, 2.6, 66), (0, 66, 2.6, 64)], tail=2.0, cc=[(0, 11, 40), (1.2, 11, 110), (2.4, 11, 70)]), 0, 0),
          (ns(46, [(.2 + i * .1, p, 2, 70) for i, p in enumerate([62, 66, 69, 74, 78, 81])], tail=2.0), 0, -4),
          (ns(52, [(.4, 69, 2.2, 64), (.4, 74, 2.2, 60)], tail=1.8, cc=[(0, 11, 50), (1.2, 11, 100)]), 0, -8))
sfx('dawn', dawn, -1, wet=.3, ir=HALL, stereo=True, maxlen=4)
night = S2((ns(119, 48, 1.8, 70, tail=.3), 0, -6), (ns(49, [(.8, 38, 2.6, 80), (.8, 45, 2.6, 72), (.8, 50, 2.6, 66), (.8, 53, 2.6, 62)], bank=0, tail=2.0, cc=[(0, 11, 50), (1.6, 11, 100), (3.0, 11, 60)]), 0, 0),
           (ns(47, 38, .3, 70, tail=2.0), 1.75, -8))
sfx('night', night, -2, wet=.3, ir=HALL, stereo=True, maxlen=4)
sfx('shove', S((fm('impact-medium-soft'), 0, 0), (fm('foley-fabric-touch'), 0, -3), (fm('swish-soft'), 0, -8)), -3)
lunge = S((fm('whoosh-medium-medium'), 0, -2), (F.voice(.4, lambda u: 90 + 20 * u, 'growl', 1130, jitter=.1, breath=.4, sub=.6), .05, -4))
sfx('lunge', lunge, -3, lpf=4000)
sfx('grab', S((fm('foley-fabric-slide', 1.3), 0, 0), (fm('impact-medium-soft'), 0, -2), (F.voice(.5, lambda u: 75 - 15 * u, 'growl', 1131, jitter=.1, breath=.4, sub=.7), .04, -4)), -3, lpf=4000)
sting = S2((ns(44, [(0, 50, 1.4, 96), (0, 51, 1.4, 90), (0, 56, 1.4, 90), (0, 62, 1.4, 86)], tail=1.0), 0, 0), (ns(47, 38, .2, 110, tail=1.4), 0, -6),
           (fm('impact-deep-soft'), 0, -10))
sfx('sting', sting, -2, wet=.2, ir=HALL, stereo=True, maxlen=2.5)
sfx('step', S((kit([(0, 37, .1, 70)], 0, .3, rate=.55), 0, -4), (F.thump(.12, 85, 1140, .7), 0, -6)), -8, maxlen=0.3)
sfx('thunder', S((fm('cinematic-thunder-big'), 0, 0)), -1, wet=.2, ir=FAR, maxlen=4)
sfx('rumble', S((fm('bass-rumble-long'), 0, 0), (F.crunch(2.0, 300, 200, 2500, 1150, lambda u: np.sin(np.pi * u)), .2, -10)), -1, maxlen=4)
scream = F.voice(1.0, lambda u: np.interp(u, [0, .15, .6, 1], [620, 880, 820, 600]), 'a', 1160, vib_rate=6, vib_depth=.025, jitter=.03, breath=.2, bright=1.3)
scream *= np.clip(np.linspace(0, 10, len(scream)), 0, 1) * np.clip(np.linspace(4, 0, len(scream)), 0, 1)
sfx('scream', scream, -6, lpf=2400, hpf=300, wet=.8, ir=FAR, maxlen=2.6)
drums = S(*[(S((ns(116, 45, .4, 112, tail=.8), 0, 0), (kit([(0, 36, .2, 110)], 48, .6), 0, -6)), i * .38, -1 if i % 2 == 0 else -3) for i in range(4)])
sfx('drum', drums, -2, lpf=1600, wet=.5, ir=FAR, maxlen=3)
crash = S((fm('cinematic-slam-big'), 0, 0), (F.crunch(1.6, 900, 300, 5000, 1170, lambda u: np.exp(-u * 2.5), grain=(.002, .01)), .15, -4),
          *[(F.modal_hit('stone', R.uniform(500, 1400), .2, 1180 + i, .8), .25 + i * .2 + R.uniform(0, .1), -8) for i in range(4)])
sfx('crash', crash, -2, lpf=3000, wet=.5, ir=FAR, maxlen=3)
howl = F.voice(2.0, lambda u: np.interp(u, [0, .35, .55, 1], [380, 520, 500, 300]), 'u', 1190, vib_rate=5, vib_depth=.012, jitter=.01, breath=.12, harmonics=8, vowel_end='o')
howl *= np.clip(np.linspace(0, 6, len(howl)), 0, 1) * np.clip(np.linspace(5, 0, len(howl)), 0, 1)
sfx('howl', howl, -6, lpf=3000, wet=.7, ir=FAR, maxlen=3.5)
sfx('bell', S((ns(14, [(0, 79, 1.5, 100), (.16, 79, 1.5, 96), (.32, 79, 1.5, 100)], bank=8, tail=2.0), 0, 0)), -4, wet=.4, ir=FAR, maxlen=3.2)
heart = S((kit([(0, 36, .1, 110), (.18, 36, .1, 86)], 0, .5), 0, 0))
sfx('heart', heart, -3, lpf=160)
for v in range(2):
    sfx(f'cricket{v+1}', S((F.cricket(.8, 4300 + 250 * v, 1200 + v), 0, 0)), -16, hpf=2500)
for v in range(2):
    b = ns(123, 81 + 4 * v, .3, 100, tail=.2)
    sfx(f'bird{v+1}', lab.mono(b)[:int(.4 * SR)], -12, hpf=1200, wet=.25, ir=FAR, maxlen=1.0)
bleat = F.voice(.75, lambda u: np.interp(u, [0, .2, .7, 1], [380, 470, 430, 340]), 'ae', 1210, trill=(24, .05), vib_depth=.0, jitter=.02, breath=.12, vowel_end='e')
bleat *= np.clip(np.linspace(0, 12, len(bleat)), 0, 1) * np.clip(np.linspace(5, 0, len(bleat)), 0, 1)
sfx('bleat', bleat, -5, lpf=5000, hpf=200, wet=.12)
# crumbling stone and rolling rubble for the house search wall (shares 'crash')
sfx('rubble', S((F.crunch(1.0, 800, 300, 4000, 1220, lambda u: np.exp(-u * 3), grain=(.002, .01)), 0, 0),
                *[(F.modal_hit('stone', R.uniform(600, 1600), .2, 1230 + i, .8), .1 + i * .12, -6) for i in range(5)]), -4)

# scratching behind a door (listening at a threshold)
claw = S(*[(F.crunch(.22, 1800, 400, 2600, 1300 + i, lambda u: np.sin(np.pi * u) ** 1.5, grain=(.001, .005)), i * .27, -i * 2) for i in range(2)],
         (F.modal_hit('plank', 150, .3, 1310, .4), 0, -14))
sfx('scratch', claw, -6, lpf=3000)
# title storm: a gust through the shutter gap and a loose shutter knocking
g = lab.noise(2.0, 'pink', np.random.default_rng(1320))
import scipy.signal as _sg
env = np.sin(np.linspace(0, np.pi, len(g))) ** 2
gust = lab.sweep_filter(lab.bp(g, 150, 3000), 'lowpass', 400, 1400) * env
whistle = F.resonator(g, 330, 12) * env * 4
sfx('gust', S((gust, 0, 0), (whistle, 0, -10)), -8)
sfx('shutter', S((F.modal_hit('plank', 132, .3, 1330, 1.0), 0, 0), (F.thump(.2, 90, 1331, .8), 0, -5),
                 (F.modal_hit('plank', 140, .3, 1332, .6), .16, -4)), -6, wet=.18, lpf=4000)

json.dump(MANIFEST, open(f'{OUT}/manifest.json', 'w'), indent=0)
print(len(MANIFEST['sfx']), 'sfx', len(MANIFEST['foley']), 'foley')
