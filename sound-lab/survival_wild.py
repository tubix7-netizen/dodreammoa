"""환난에서 살아남기 — far-off sounds of an empty town.

The game scatters these around the player now and then, well away from
them, so the streets feel abandoned rather than silent: a crow on a roof,
a shutter working loose in the wind, an owl after dark, one toll of a bell
nobody is ringing. Written to survival/audio/foley next to the other
ambient takes. Separate from survival_sfx.py so the older takes are not
re-encoded.
"""
import os, sys, json
import numpy as np
import lab
import foley as F
from lab import SR, db, note_sample as ns, mix_at

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival'
FAR = lab.hall_ir(3.5, (3.6, 2.8, 1.6, .6), .06, seed=53)
OPEN = lab.hall_ir(4.5, (4.6, 3.4, 1.8, .6), .08, seed=54)
MANIFEST = {}


def S(*layers):
    acc = np.zeros(1)
    for sig, at, g in layers:
        acc = mix_at(acc, lab.mono(sig), int(at * SR), db(g))
    return acc


def fol(name, x, gain_db=0.0, wet=.5, ir=FAR, lpf=None, hpf=None, peak=-3.0, maxlen=None):
    if hpf:
        x = lab.hp(x, hpf, 2)
    if lpf:
        x = lab.lp(x, lpf, 2)
    if wet:
        x = lab.reverb(lab.stereo(x), ir, wet=wet, dry=1, pre_hp=150)
    x = lab.mono(x)
    x = lab.trim(x, -58, keep_head=.002, tail_db=-52)
    if maxlen and len(x) > maxlen * SR:
        x = lab.fade(x[:int(maxlen * SR)], 0, maxlen * .4)
    x = lab.fade(x, 0, .05)
    x = lab.limit(lab.normalize(x, peak), peak) * db(gain_db)
    path = f'{OUT}/foley/{name}.mp3'
    lab.encode_mp3(x, path, quality=5, channels=1)
    MANIFEST[name] = round(len(x) / SR, 3)
    print(f'foley/{name:10s} {len(x)/SR:5.2f}s {os.path.getsize(path):6d}B')


os.makedirs(OUT + '/foley', exist_ok=True)


# ------------------------------------------------------------------ crows
def caw(seed, length=.34, f0=520, drop=.78):
    """One hoarse caw: a rough voiced 'aa' with a quick rise and a sagging end."""
    rng = np.random.default_rng(seed)
    rise = rng.uniform(1.04, 1.12)
    v = F.voice(length, lambda u: f0 * np.interp(u, [0, .18, .7, 1], [.86, rise, 1, drop]), 'a', seed,
                vib_rate=0, vib_depth=0, jitter=.07, breath=.35, sub=.55, bright=1.35, harmonics=24)
    # Nasal, hollow throat: lift the 1-2 kHz band, keep the lows thin.
    v = lab.peaking(v, 1500, 7, 1.2)
    v = lab.peaking(v, 2600, 4, 1.5)
    v = lab.hp(v, 380, 2)
    n = len(v)
    env = np.clip(np.linspace(0, 1, n) / .06, 0, 1) * np.clip((1 - np.linspace(0, 1, n)) / .35, 0, 1) ** 1.3
    return v * env


for k, (count, f0, gap) in enumerate([(3, 540, .42), (2, 480, .5), (4, 600, .36)]):
    rng = np.random.default_rng(300 + k)
    layers = []
    t = 0.0
    for i in range(count):
        layers.append((caw(310 + k * 10 + i, rng.uniform(.28, .4), f0 * rng.uniform(.94, 1.06)), t, -i * 1.2))
        t += gap * rng.uniform(.9, 1.15)
    fol(f'crow{k+1}', S(*layers), -2, wet=.55, lpf=4200, maxlen=3.2)


# ------------------------------------------------------------------ loose shutters
for k in range(2):
    rng = np.random.default_rng(400 + k)
    groan = F.creak(1.1 + .3 * k, 55 + 15 * k, 22 + 10 * k, 410 + k, modes=(240, 410, 690, 1080, 1700), jitter=.35, rough=.6)
    back = F.creak(.7, 30, 60, 420 + k, modes=(260, 450, 720, 1150), jitter=.3, rough=.5)
    knock = F.modal_hit('plank', 120 + 25 * k, .35, 430 + k, .8, .25)
    fol(f'creak{k+1}', S((groan, 0, 0), (back, .95 + .3 * k, -5), (knock, 1.55 + .35 * k, -4 - 3 * k)), -2, wet=.45, lpf=3600, hpf=120, maxlen=3.6)


# ------------------------------------------------------------------ owl
def hoot(seed, length, f0):
    v = F.voice(length, lambda u: f0 * np.interp(u, [0, .25, 1], [.92, 1.0, .9]), 'u', seed,
                vib_rate=0, vib_depth=0, jitter=.006, breath=.18, harmonics=5, bright=.7)
    n = len(v)
    u = np.linspace(0, 1, n)
    return v * np.sin(np.pi * np.clip(u, 0, 1)) ** .8


fol('owl1', S((hoot(500, .5, 370), 0, 0), (hoot(501, .22, 360), .78, -3), (hoot(502, .55, 350), 1.06, -2)), -3, wet=.6, ir=OPEN, lpf=1800, maxlen=3.6)
fol('owl2', S((hoot(510, .38, 395), 0, 0), (hoot(511, .62, 380), .55, -1)), -3, wet=.6, ir=OPEN, lpf=1800, maxlen=3.2)


# ------------------------------------------------------------------ one toll
toll = ns(14, 50, 3.0, 96, bank=8, tail=4.5)
toll = S((toll, 0, 0), (ns(14, 62, 2.0, 40, bank=8, tail=3.5), .01, -16))
fol('toll', toll, -2, wet=.65, ir=OPEN, lpf=2200, hpf=70, maxlen=6.0)


json.dump(MANIFEST, open(f'{OUT}/wild.json', 'w'), indent=0)
print(len(MANIFEST), 'sounds')
