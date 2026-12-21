"""드림이의 소망의 마을 — the village air.

A quiet loop under the town music: a light breeze, leaves, small songbirds
on both sides, a dove somewhere further off and a wind chime that rings
now and then in a major pentatonic, so it agrees with every town tune.
The file is `period + xfade` seconds; the game starts a pass every period
seconds (see somang/sound.js).
"""
import os, sys, json
import numpy as np
import lab
import foley as F
from lab import SR, note_sample as ns
from survival_amb import smooth_random, tv_filter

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


def feebee(seed, f=3700):
    """Two clear whistled notes, the second lower: 'fee-bee'."""
    rng = np.random.default_rng(seed)
    a = F.chirp(.22, f * 1.02, f, shape=1.0)
    b = F.chirp(.26, f * .84, f * .82, shape=1.0)
    out = np.zeros(int(.7 * SR))
    out = lab.mix_at(out, a, 0)
    out = lab.mix_at(out, b * .85, int(rng.uniform(.27, .32) * SR))
    return out


def coo(seed):
    """A soft dove call: coo, COO-oo, coo."""
    rng = np.random.default_rng(seed)
    out = np.zeros(int(2.4 * SR))
    t = 0.0
    for k, (length, f0, g) in enumerate([(.32, 520, .7), (.55, 560, 1.0), (.42, 500, .8)]):
        v = F.voice(length, lambda u, f0=f0: f0 * np.interp(u, [0, .3, 1], [.9, 1.0, .86]), 'u', seed + k,
                    vib_rate=0, vib_depth=0, jitter=.004, breath=.06, harmonics=4, bright=.6)
        n = len(v)
        v *= np.sin(np.pi * np.linspace(0, 1, n)) ** .9
        out = lab.mix_at(out, v * g, int(t * SR))
        t += length + rng.uniform(.12, .2)
    return out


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
    rng = np.random.default_rng(2027)
    total = PERIOD + XF
    x = breeze(total, rng) * .5
    hall = lab.hall_ir(2.2, (2.2, 1.8, 1.3, .7), .02, seed=36)
    birds = np.zeros((1, 2))
    t = 1.0
    seed = 700
    while t < total - 1:
        pan = rng.uniform(-.85, .85)
        kind = rng.random()
        if kind < .7:
            s = F.bird(seed, .7) * rng.uniform(.25, .55)
        else:
            s = feebee(seed, rng.uniform(3300, 4100)) * rng.uniform(.25, .45)
        birds = place(birds, s, t, pan, 1)
        seed += 1
        t += rng.uniform(.9, 3.2)
    for at, pan in [(6.0, -.5), (23.5, .55)]:
        birds = place(birds, lab.lp(coo(800 + int(at)), 1600, 2), at, pan, .35)
    chimes = np.zeros((1, 2))
    for at in [3.5, 13.0, 21.0, 30.5]:
        chimes = place(chimes, chime(rng), at + rng.uniform(-.8, .8), rng.uniform(-.4, .4), .55)
    wet = lab.reverb(lab.pad_to(birds, int(total * SR)) + lab.pad_to(chimes, int(total * SR)), hall, wet=.35, dry=1, pre_hp=300)
    x = lab.pad_to(x, int(total * SR)) + lab.pad_to(wet, int(total * SR))
    y = lab.loop_file(lab.hp(x, 60, 2), PERIOD, XF)
    y = lab.to_lufs(y, -27)
    y = lab.limit(y, -3)
    lab.encode_mp3(y, f'{OUT}/air.mp3', quality=5)
    print('air', PERIOD, os.path.getsize(f'{OUT}/air.mp3'), 'lufs', round(lab.loudness(y), 1))
    json.dump({'air': PERIOD}, open(f'{OUT}/amb.json', 'w'))
