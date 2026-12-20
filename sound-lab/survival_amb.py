"""환난에서 살아남기 — ambience loops, modelled offline.

Each file holds `period + xfade` seconds. The game starts a new pass every
`period` seconds with equal-power fades, so loops never click and do not
depend on how a browser trims MP3 padding.
"""
import sys, os, json
import numpy as np
import scipy.signal as sg
import lab
from lab import SR

OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival/amb'
os.makedirs(OUT, exist_ok=True)
XF = 2.5


def smooth_random(seconds, rate_hz, rng, lo=0.0, hi=1.0):
    """Slowly wandering curve in [lo, hi], one random knot every 1/rate_hz s."""
    from scipy.interpolate import PchipInterpolator
    n = int(seconds * SR)
    k = max(4, int(seconds * rate_hz) + 3)
    knots = np.linspace(0, seconds, k)
    x = PchipInterpolator(knots, rng.uniform(0, 1, k))(np.arange(n) / SR)
    x = (x - x.min()) / (x.max() - x.min() + 1e-9)
    return lo + (hi - lo) * x


def tv_filter(x, kind, freqs, q=None, block=512, order=2):
    """Time-varying Butterworth driven by a per-sample frequency curve."""
    out = np.zeros_like(x)
    zi = None
    for i in range(0, len(x), block):
        f = float(np.mean(freqs[i:i + block]))
        if kind == 'bandpass':
            bw = f / (q or 2)
            wn = [max(20, f - bw / 2) / (SR / 2), min(SR / 2 - 100, f + bw / 2) / (SR / 2)]
        else:
            wn = min(f / (SR / 2), .99)
        sos = sg.butter(order, wn, btype=kind, output='sos')
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[i:i + block], zi = sg.sosfilt(sos, x[i:i + block], zi=zi)
    return out


def save(name, x, period, gain_db=0, q=5):
    y = lab.loop_file(lab.hp(x, 35, 2), period, XF)
    y = lab.normalize(y, -3) * lab.db(gain_db)
    lab.encode_mp3(y, f'{OUT}/{name}.mp3', quality=q)
    META[name] = period
    print(name, period, os.path.getsize(f'{OUT}/{name}.mp3'), 'lufs', round(lab.loudness(y), 1))


META = {}


def wind(seconds, seed):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    out = np.zeros((n, 2))
    gust = smooth_random(seconds, .12, rng, .25, 1.0) ** 1.6
    for ch in range(2):
        base = lab.noise(seconds, 'pink', rng)
        body = tv_filter(base, 'lowpass', 220 + 900 * gust)
        whistle = 0
        for k in range(2):
            fc = smooth_random(seconds, .07, rng, 380 + 200 * k, 760 + 260 * k)
            whistle = whistle + tv_filter(lab.noise(seconds, 'white', rng), 'bandpass', fc, q=14) * (.35 - .1 * k)
        leaves = lab.bp(lab.noise(seconds, 'white', rng), 2500, 7500) * smooth_random(seconds, .4, rng, 0, 1) ** 3
        sig = body * (.4 + .9 * gust) + whistle * gust ** 2 * .8 + leaves * gust * .05
        out[:, ch] = sig
    m = out.mean(axis=1, keepdims=True)
    return m + (out - m) * .8


def drop_bank(seconds, rate, rng, lo, hi, amp=1.0, wood=False):
    n = int(seconds * SR)
    out = np.zeros(n + SR)
    count = rng.poisson(rate * seconds)
    times = rng.uniform(0, seconds, count)
    for t in times:
        a = amp * rng.lognormal(-1.2, .7)
        f = rng.uniform(lo, hi)
        length = int(SR * (.004 + rng.uniform(0, .01)))
        g = rng.standard_normal(length) * np.exp(-np.linspace(0, 7, length))
        if wood:
            tt = np.arange(int(SR * .05)) / SR
            g = lab.pad_to(g, len(tt)) * .5 + np.sin(2 * np.pi * f * tt) * np.exp(-tt * 70) * .8
        else:
            g = lab.bp(g, f * .7, min(f * 1.4, 20000), 1)
        i = int(t * SR)
        out[i:i + len(g)] += g * a
    return out[:n]


def rain(seconds, seed, indoor=False):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    out = np.zeros((n, 2))
    swell = smooth_random(seconds, .1, rng, .8, 1.0)
    for ch in range(2):
        hiss = lab.bp(lab.noise(seconds, 'pink', rng), 700, 9500) * .3
        fine = drop_bank(seconds, 900, rng, 2500, 9000, .5)
        big = drop_bank(seconds, 60, rng, 900, 2600, 1.0)
        # bubbles: rising chirps of drops landing in puddles
        bub = np.zeros(n + SR)
        for t in rng.uniform(0, seconds, int(14 * seconds)):
            d = rng.uniform(.006, .016)
            tt = np.arange(int(d * SR)) / SR
            f0 = rng.uniform(1200, 2600)
            ph = 2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt / d)) / SR
            g = np.sin(ph) * np.exp(-tt / (d / 3)) * rng.uniform(.05, .2)
            i = int(t * SR)
            bub[i:i + len(g)] += g
        low = lab.hp(lab.lp(lab.noise(seconds, 'brown', rng), 240), 70) * .06
        sig = (hiss + fine * .6 + big * .5 + bub[:n] * .5) * swell + low
        if indoor:
            roof = drop_bank(seconds, 35, rng, 280, 900, 1.4, wood=True)
            sig = lab.lp(sig, 1300, 2) * 1.4 + roof * .5 + low * .6
        out[:, ch] = sig
    m = out.mean(axis=1, keepdims=True)
    return m + (out - m) * .9


def swarm(seconds, seed):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for v in range(70):
        f = rng.uniform(170, 330)
        drift = 1 + .04 * np.sin(2 * np.pi * rng.uniform(.05, .4) * t + rng.uniform(0, 6.28))
        phase = 2 * np.pi * np.cumsum(f * drift) / SR
        # wing beats: a buzzy pulse with a few harmonics
        tone = np.sign(np.sin(phase)) * .3 + np.sin(phase) + .5 * np.sin(2 * phase) + .25 * np.sin(3 * phase)
        dist = smooth_random(seconds, rng.uniform(.1, .5), rng, .05, 1) ** 2
        pan = rng.uniform(-.9, .9)
        out[:, 0] += tone * dist * (1 - pan) * .5
        out[:, 1] += tone * dist * (1 + pan) * .5
    out = lab.bp(out, 260, 3200, 2)
    out += np.stack([lab.bp(lab.noise(seconds, 'white', rng), 1500, 6000) for _ in range(2)], 1) * .6
    return out


def sea(seconds, seed):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    # waves arrive every 6-9 s: a building wash, a break, then a draining fizz
    starts, s = [], rng.uniform(0, 2)
    while s < seconds:
        starts.append(s)
        s += rng.uniform(5.5, 8.5)
    for ch in range(2):
        wash = np.zeros(n)
        bright = np.zeros(n)
        for s0 in starts:
            s0 += rng.uniform(-.2, .2) * ch
            env = np.clip((t - s0) / 2.2, 0, 1) ** 2 * np.exp(-np.clip(t - s0 - 2.2, 0, None) / 1.8)
            wash += env * rng.uniform(.6, 1)
            fizz = np.exp(-np.clip(t - s0 - 2.3, 0, None) / 2.6) * (t > s0 + 2.0)
            bright += fizz * rng.uniform(.4, .8)
        base = lab.noise(seconds, 'pink', rng)
        body = tv_filter(base, 'lowpass', 300 + 1400 * np.clip(wash, 0, 1.2))
        foam = lab.bp(lab.noise(seconds, 'white', rng), 2500, 11000) * bright
        bed = lab.lp(lab.noise(seconds, 'brown', rng), 180) * .35
        out[:, ch] = body * (.3 + wash) + foam * .12 + bed
    return out


if __name__ == '__main__':
    save('wind', wind(24 + XF, 3), 24, 0)
    save('rain', rain(16 + XF, 4), 16, 0)
    save('rainroom', rain(20 + XF, 5, indoor=True), 20, 0)
    save('swarm', swarm(12 + XF, 6), 12, 0)
    save('sea', sea(30 + XF, 7), 30, 0)
    json.dump(META, open(f'{OUT}/loops.json', 'w'))
