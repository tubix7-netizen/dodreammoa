"""Physical models for foley that no sample pack covers well.

All functions return mono float arrays at lab.SR. They are rendered offline
at full rate and with per-sample detail that a phone could not afford live.
"""
import numpy as np
import scipy.signal as sg
import lab
from lab import SR


def rng_of(seed):
    return np.random.default_rng(seed)


def t_axis(seconds):
    return np.arange(int(seconds * SR)) / SR


def resonator(x, f, bw, gain=1.0):
    r = np.exp(-np.pi * bw / SR)
    w = 2 * np.pi * f / SR
    b = [(1 - r * r) * .5 * gain]
    a = [1, -2 * r * np.cos(w), r * r]
    return sg.lfilter(b, a, x)


def env_ad(n, attack, decay_t60):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-6.9 * np.clip(t - attack, 0, None) / max(decay_t60, 1e-4))


# ------------------------------------------------------------------ impacts

MATERIALS = {
    # (mode ratios, t60 of the fundamental, damping slope, brightness)
    'wood': ([1, 2.57, 4.01, 5.93, 8.4], .09, .55, .5),
    'plank': ([1, 1.73, 2.94, 4.4, 6.1], .16, .6, .45),
    'stone': ([1, 1.49, 2.31, 3.17, 4.2, 5.6], .035, .8, .7),
    'metal': ([1, 2.76, 5.40, 8.93, 13.34, 2.0], .9, .35, .6),
    'bronze': ([1, 1.47, 2.09, 2.56, 3.32, 4.08], 1.6, .3, .5),
    'ceramic': ([1, 2.32, 4.25, 6.63, 9.38], .22, .5, .6),
    'glass': ([1, 2.32, 4.25, 6.63, 9.38, 12.9], .5, .45, .8),
}


def modal_hit(material, f0, seconds=None, seed=0, strength=1.0, noise_amt=.3, spread=.03):
    ratios, t60, slope, bright = MATERIALS[material]
    rng = rng_of(seed)
    seconds = seconds or min(2.5, t60 * 2.2 + .05)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k, r in enumerate(ratios):
        f = f0 * r * (1 + rng.uniform(-spread, spread))
        if f > SR * .45:
            continue
        d = t60 / (1 + k * slope * 1.6)
        a = (bright ** k) * rng.uniform(.6, 1.0)
        out += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-6.9 * t / d)
    click = rng.standard_normal(n) * np.exp(-t * 900) * noise_amt
    click = lab.hp(click, f0 * .8, 1)
    out = (out + click) * strength
    return out * np.clip(t / .0008, 0, 1)


def thump(seconds=.18, f=70, seed=0, punch=1.0):
    """A soft body or heel impact: a pitch-dropping low sine plus filtered noise."""
    rng = rng_of(seed)
    t = t_axis(seconds)
    fr = f * (1 + 1.2 * np.exp(-t * 40))
    body = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 22)
    dust = lab.lp(rng.standard_normal(len(t)), 900, 2) * np.exp(-t * 45) * .6
    return (body + dust) * punch * np.clip(t / .002, 0, 1)


# ------------------------------------------------------------------ textures

def crunch(seconds, rate, lo, hi, seed=0, envelope=None, grain=(.0006, .003), amp_sigma=.8, ring=None):
    """Granular crunch: gravel, sand, dry leaves, bread crust."""
    rng = rng_of(seed)
    n = int(seconds * SR)
    out = np.zeros(n + SR // 10)
    tt = np.linspace(0, 1, n)
    env = envelope(tt) if envelope else np.ones(n)
    density = env / (env.mean() + 1e-9)
    count = rng.poisson(rate * seconds)
    cdf = np.cumsum(density)
    cdf /= cdf[-1]
    times = np.searchsorted(cdf, rng.uniform(0, 1, count))
    for i in times:
        length = int(rng.uniform(*grain) * SR) + 4
        g = rng.standard_normal(length) * np.exp(-np.linspace(0, 6, length))
        if ring:
            f = rng.uniform(*ring)
            tg = np.arange(int(.012 * SR)) / SR
            g = lab.pad_to(g, len(tg)) + np.sin(2 * np.pi * f * tg) * np.exp(-tg * 400) * .7
        out[i:i + len(g)] += g * rng.lognormal(0, amp_sigma) * env[min(i, n - 1)]
    out = lab.bp(out[:n], lo, hi, 2)
    return out / (np.abs(out).max() + 1e-9)


def creak(seconds, f_start, f_end, seed=0, modes=(310, 540, 860, 1350, 2100), jitter=.25, rough=.5):
    """Stick-slip friction: an irregular pulse train exciting a wooden body."""
    rng = rng_of(seed)
    n = int(seconds * SR)
    out = np.zeros(n)
    t = 0.0
    while t < seconds:
        u = t / seconds
        f = f_start * (f_end / f_start) ** u
        f *= 1 + .25 * np.sin(2 * np.pi * 1.7 * t + seed)
        period = 1 / f * (1 + rng.uniform(-jitter, jitter))
        i = int(t * SR)
        if i < n:
            out[i] += rng.uniform(.5, 1.0) * (1 if rng.uniform() > rough * .2 else .3)
        t += period
    excite = out + lab.hp(rng.standard_normal(n), 2000, 1) * .02
    body = np.zeros(n)
    for k, m in enumerate(modes):
        body += resonator(excite, m * rng.uniform(.97, 1.03), 18 + 14 * k, 1.0 / (1 + .4 * k))
    shape = np.sin(np.linspace(0, np.pi, n)) ** .6
    return body * shape


def crackle(seconds, rate, seed=0, hiss=.08):
    """Fire: sharp pops, small resonant snaps and a soft hiss."""
    rng = rng_of(seed)
    n = int(seconds * SR)
    out = np.zeros(n + SR // 5)
    for t in rng.uniform(0, seconds, rng.poisson(rate * seconds)):
        i = int(t * SR)
        big = rng.uniform() < .15
        length = int((.004 if not big else .02) * SR)
        g = rng.standard_normal(length) * np.exp(-np.linspace(0, 8, length))
        f = rng.uniform(1500, 6000) if not big else rng.uniform(400, 1500)
        g = lab.bp(g, f * .6, min(f * 1.6, 18000), 1)
        out[i:i + length] += g * rng.lognormal(-.5, .9) * (2.5 if big else 1)
    out = out[:n]
    out += lab.bp(rng.standard_normal(n), 300, 4000) * hiss * (.6 + .4 * np.sin(np.linspace(0, 9, n)) ** 2)
    out += lab.lp(rng.standard_normal(n), 220) * hiss * 1.5
    return out


def breath_noise(seconds, seed=0, lo=300, hi=3500, attack=.15, release=.5):
    rng = rng_of(seed)
    n = int(seconds * SR)
    x = lab.bp(rng.standard_normal(n), lo, hi, 2)
    t = np.linspace(0, seconds, n)
    env = np.clip(t / attack, 0, 1) * np.clip((seconds - t) / release, 0, 1)
    return x * env


# ------------------------------------------------------------------ voices

VOWELS = {
    'a': [(800, 80, 1.0), (1200, 90, .5), (2500, 120, .25), (3500, 150, .1)],
    'ae': [(700, 70, 1.0), (1750, 90, .6), (2600, 120, .3), (3600, 150, .12)],
    'e': [(500, 60, 1.0), (1900, 90, .45), (2600, 120, .3), (3500, 150, .1)],
    'o': [(450, 70, 1.0), (800, 80, .55), (2600, 130, .12), (3400, 150, .06)],
    'u': [(330, 60, 1.0), (700, 70, .4), (2500, 130, .08), (3300, 150, .04)],
    'growl': [(260, 90, 1.0), (620, 110, .7), (1500, 160, .3), (2400, 200, .15)],
}


def voice(seconds, f0, vowel='a', seed=0, vib_rate=5.5, vib_depth=.012, jitter=.01, breath=.08,
          trill=None, sub=0.0, vowel_end=None, harmonics=40, bright=1.0):
    """Formant synthesis. f0: function of normalised time u in [0,1] -> Hz."""
    rng = rng_of(seed)
    n = int(seconds * SR)
    u = np.linspace(0, 1, n)
    t = u * seconds
    wob = lab.lp(rng.standard_normal(n), 18, 1)
    wob /= np.abs(wob).max() + 1e-9
    f = f0(u) * (1 + vib_depth * np.sin(2 * np.pi * vib_rate * t) + jitter * wob)
    if trill:
        rate, depth = trill
        f *= 1 + depth * np.sin(2 * np.pi * rate * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = np.zeros(n)
    for k in range(1, harmonics + 1):
        mask = (f * k < SR * .45)
        src += mask * np.sin(k * ph) / (k ** (1.0 / bright))
    if sub:
        src += sub * np.sin(ph / 2) + sub * .5 * np.sin(ph * 1.5)
    src += rng.standard_normal(n) * breath * 3
    if trill:
        rate, depth = trill
        src *= 1 - .55 * (.5 + .5 * np.sin(2 * np.pi * rate * t))
    out = np.zeros(n)
    forms_a = VOWELS[vowel]
    forms_b = VOWELS[vowel_end] if vowel_end else None
    if forms_b is None:
        for F, B, A in forms_a:
            out += resonator(src, F, B, A)
    else:
        half = n // 2
        for (F1, B1, A1), (F2, B2, A2) in zip(forms_a, forms_b):
            a = resonator(src, F1, B1, A1)
            b = resonator(src, F2, B2, A2)
            w = np.clip((u - .3) / .4, 0, 1)
            out += a * (1 - w) + b * w
    return out


def chirp(seconds, f_start, f_end, seed=0, shape=1.0, am=None):
    t = t_axis(seconds)
    u = t / seconds
    f = f_start + (f_end - f_start) * u ** shape
    s = np.sin(2 * np.pi * np.cumsum(f) / SR)
    env = np.sin(np.pi * u) ** 1.5
    if am:
        s *= .5 + .5 * np.sin(2 * np.pi * am * t)
    return s * env


def cricket(seconds, freq=4500, seed=0, groups=3):
    rng = rng_of(seed)
    n = int(seconds * SR)
    out = np.zeros(n + SR)
    t = rng.uniform(0, .1)
    while t < seconds - .1:
        for p in range(rng.integers(3, 5)):
            d = .016
            tt = np.arange(int(d * SR)) / SR
            g = np.sin(2 * np.pi * freq * (1 + rng.uniform(-.004, .004)) * tt) * np.sin(np.pi * tt / d) ** 2
            g *= .6 + .4 * np.sin(2 * np.pi * 300 * tt)
            i = int((t + p * .032) * SR)
            out[i:i + len(g)] += g
        t += rng.uniform(.22, .38)
    return out[:n]


def bird(seed, seconds=.6):
    """A short songbird phrase: 2-4 fast frequency-modulated notes."""
    rng = rng_of(seed)
    out = np.zeros(int(seconds * SR))
    t = 0.0
    for k in range(rng.integers(2, 5)):
        d = rng.uniform(.05, .12)
        f1 = rng.uniform(2600, 4800)
        f2 = f1 * rng.uniform(.6, 1.5)
        s = chirp(d, f1, f2, shape=rng.uniform(.5, 2))
        s += .25 * chirp(d, f1 * 2, f2 * 2)
        i = int(t * SR)
        out = lab.mix_at(out, s * rng.uniform(.5, 1), i)
        t += d + rng.uniform(.02, .07)
    return out


def karplus_twang(freq, seconds=.6, seed=0, bright=.7):
    x = lab.karplus(freq, seconds, decay=.994, bright=bright, rng=rng_of(seed))
    return x * np.exp(-np.arange(len(x)) / SR * 4)
