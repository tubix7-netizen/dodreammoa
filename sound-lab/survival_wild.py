"""환난에서 살아남기 — one toll of a bell nobody is ringing.

The game scatters far-off sounds around the player now and then so the
streets feel abandoned rather than silent. The crows, owls, loose shutters
and jackals are field recordings (see field.py); the toll is a church bell
from the SoundFont, rendered here. Separate from survival_sfx.py so the
older takes are not re-encoded.
"""
import os, sys, json
import numpy as np
import lab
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


# ------------------------------------------------------------------ one toll
toll = ns(14, 50, 3.0, 96, bank=8, tail=4.5)
toll = S((toll, 0, 0), (ns(14, 62, 2.0, 40, bank=8, tail=3.5), .01, -16))
fol('toll', toll, -2, wet=.65, ir=OPEN, lpf=2200, hpf=70, maxlen=6.0)


json.dump(MANIFEST, open(f'{OUT}/wild.json', 'w'), indent=0)
print(len(MANIFEST), 'sounds')
