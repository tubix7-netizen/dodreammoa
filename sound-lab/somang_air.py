"""드림이의 소망의 마을 — the village air.

A quiet loop under the town music: a spring afternoon of real songbirds
(Freesound 385280 by bajko, CC0), a domestic dove somewhere further off
(Freesound 735366 by haulaway, CC0), a light modelled breeze and a wind
chime that rings now and then in a major pentatonic, so it agrees with
every town tune. Needs the field recordings (see field.py). The file is
`period + xfade` seconds; the game starts a pass every period seconds
(see somang/sound.js).
"""
import os, sys, json
import numpy as np
import lab
from lab import SR, note_sample as ns
from survival_amb import smooth_random, tv_filter
from field import cut, fetch

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/somang/amb'
PERIOD, XF = 36.0, 2.5
GLOCK, CELESTA = 9, 8


def place(buf, sig, at, pan, gain):
    """Mix a mono sound into a stereo buffer with constant-power pan."""
    a = (pan + 1) * np.pi / 4
    st = np.stack([sig * np.cos(a), sig * np.sin(a)], axis=1) * gain
    return lab.mix_at(buf, st, int(at * SR))


def breeze(seconds, rng):
    out = np.zeros((int(seconds * SR), 2))
    gust = smooth_random(seconds, .1, rng, .2, 1.0) ** 1.4
    for ch in range(2):
        base = lab.noise(seconds, 'pink', rng)
        body = tv_filter(base, 'lowpass', 260 + 700 * gust)
        leaves = lab.bp(lab.noise(seconds, 'white', rng), 3000, 8000) * smooth_random(seconds, .35, rng, 0, 1) ** 3
        out[:, ch] = body * (.35 + .65 * gust) + leaves * gust * .05
    m = out.mean(axis=1, keepdims=True)
    return m + (out - m) * .7


def chime(rng):
    """A few pentatonic notes struck by the wind."""
    scale = [84, 86, 88, 91, 93, 96, 98]
    notes = []
    t = 0.0
    for k in range(rng.integers(3, 7)):
        notes.append((t, int(rng.choice(scale)), 1.6, int(rng.integers(34, 62))))
        t += rng.uniform(.12, .45)
    a = ns(CELESTA, notes, tail=2.4)
    b = ns(GLOCK, [(t0, p, d, max(20, v - 18)) for t0, p, d, v in notes], tail=2.4)
    return lab.mono(a) + lab.mono(b) * .5


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    fetch()
    rng = np.random.default_rng(2027)
    total = PERIOD + XF
    x = breeze(total, rng) * .25
    hall = lab.hall_ir(2.2, (2.2, 1.8, 1.3, .7), .02, seed=36)
    # The recording is mono; a short offset between the sides opens it up.
    song = lab.hp(cut('385280', 10, 10 + total + .02, .5, .5), 350, 2)
    song = lab.normalize(song, -6)
    k = int(.013 * SR)
    birds = np.stack([song[k:k + int(total * SR)], song[:int(total * SR)]], axis=1) * .9
    # Dove and chime get a little garden room; the birds bring their own.
    extra = np.zeros((1, 2))
    for at, pan, (t0, t1) in [(6.0, -.5, (1.0, 2.9)), (23.5, .55, (6.85, 8.7))]:
        dove = lab.lp(cut('735366', t0, t1, .02, .15), 1800, 2)
        extra = place(extra, lab.normalize(dove, -6), at, pan, .3)
    for at in [3.5, 13.0, 21.0, 30.5]:
        extra = place(extra, chime(rng), at + rng.uniform(-.8, .8), rng.uniform(-.4, .4), .55)
    wet = lab.pad_to(birds, int(total * SR)) + lab.pad_to(lab.reverb(lab.pad_to(extra, int(total * SR)), hall, wet=.35, dry=1, pre_hp=300), int(total * SR))
    x = lab.pad_to(x, int(total * SR)) + lab.pad_to(wet, int(total * SR))
    y = lab.loop_file(lab.hp(x, 60, 2), PERIOD, XF)
    y = lab.to_lufs(y, -27)
    y = lab.limit(y, -3)
    lab.encode_mp3(y, f'{OUT}/air.mp3', quality=5)
    print('air', PERIOD, os.path.getsize(f'{OUT}/air.mp3'), 'lufs', round(lab.loudness(y), 1))
    json.dump({'air': PERIOD}, open(f'{OUT}/amb.json', 'w'))
