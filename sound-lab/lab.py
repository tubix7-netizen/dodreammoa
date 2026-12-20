"""Shared tools for rendering the game audio of 드림모아.

Music is written here as note lists, rendered note-for-note through the
MuseScore General SoundFont (MIT / CC0 parts) with FluidSynth, then mixed
with a generated hall reverb. Sound effects come from CC0 sample packs or
from the physical models in this file. Nothing here runs in the browser.
"""
import os, subprocess, tempfile, random
import numpy as np
import soundfile as sf
import mido
import scipy.signal as sg

SR = 44100
SF2 = os.environ.get('SF2', '/usr/share/sounds/sf2/MuseScore_General_Full.sf2')
BUILD = os.environ.get('SOUND_BUILD', '/tmp/sound-build')
os.makedirs(BUILD, exist_ok=True)

# ---------------------------------------------------------------- basics

def db(x):
    return 10 ** (x / 20)


def mono(x):
    return x if x.ndim == 1 else x.mean(axis=1)


def stereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def pad_to(x, n):
    if len(x) >= n:
        return x[:n]
    shape = (n - len(x),) + x.shape[1:]
    return np.concatenate([x, np.zeros(shape, x.dtype)])


def mix_at(dst, src, at, gain=1.0):
    """Add src into dst starting at sample index at (grows dst if needed)."""
    at = int(at)
    end = at + len(src)
    if end > len(dst):
        dst = pad_to(dst, end)
    if dst.ndim == 2 and src.ndim == 1:
        src = stereo(src)
    if dst.ndim == 1 and src.ndim == 2:
        src = mono(src)
    dst[at:end] += src * gain
    return dst


def silence(seconds, channels=1):
    n = int(seconds * SR)
    return np.zeros((n, channels)) if channels > 1 else np.zeros(n)


def load(path, sr=SR):
    data, rate = sf.read(path, always_2d=False, dtype='float64')
    if rate != sr:
        g = np.gcd(rate, sr)
        data = sg.resample_poly(data, sr // g, rate // g, axis=0)
    return data


def save_wav(path, x, sr=SR):
    sf.write(path, np.clip(x, -1, 1), sr, subtype='FLOAT')


def peak(x):
    return float(np.max(np.abs(x))) if len(x) else 0.0


def normalize(x, to_db=-1.0):
    p = peak(x)
    return x * (db(to_db) / p) if p > 0 else x


def trim(x, thresh_db=-60, keep_head=0.004, tail_db=-70):
    """Cut leading and trailing silence, keeping a few ms before the onset."""
    env = np.abs(mono(x))
    on = np.where(env > db(thresh_db) * max(peak(x), 1e-9))[0]
    if not len(on):
        return x
    start = max(0, on[0] - int(keep_head * SR))
    off = np.where(env > db(tail_db) * max(peak(x), 1e-9))[0]
    end = off[-1] + 1
    return x[start:end]


def fade(x, fin=0.0, fout=0.0):
    x = x.copy()
    n = len(x)
    if fin > 0:
        k = min(n, int(fin * SR))
        r = np.linspace(0, 1, k) ** 1.5
        x[:k] = (x[:k].T * r).T
    if fout > 0:
        k = min(n, int(fout * SR))
        r = np.linspace(1, 0, k) ** 2
        x[n - k:] = (x[n - k:].T * r).T
    return x


def env_exp(n, t60):
    t = np.arange(n) / SR
    return np.exp(-6.9078 * t / max(t60, 1e-4))


# ---------------------------------------------------------------- filters

def butter(x, kind, f, order=2):
    nyq = SR / 2
    if isinstance(f, (list, tuple)):
        wn = [min(max(v / nyq, 1e-4), .999) for v in f]
    else:
        wn = min(max(f / nyq, 1e-4), .999)
    sos = sg.butter(order, wn, btype=kind, output='sos')
    return sg.sosfilt(sos, x, axis=0)


def hp(x, f, order=2):
    return butter(x, 'highpass', f, order)


def lp(x, f, order=2):
    return butter(x, 'lowpass', f, order)


def bp(x, lo, hi, order=2):
    return butter(x, 'bandpass', (lo, hi), order)


def peaking(x, f, gain_db, q=1.0):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    alpha = np.sin(w) / (2 * q)
    b = [1 + alpha * a, -2 * np.cos(w), 1 - alpha * a]
    aa = [1 + alpha / a, -2 * np.cos(w), 1 - alpha / a]
    return sg.lfilter(np.array(b) / aa[0], np.array(aa) / aa[0], x, axis=0)


def shelf(x, f, gain_db, high=True):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    cw, s = np.cos(w), np.sin(w)
    alpha = s / 2 * np.sqrt(2)
    sq = 2 * np.sqrt(a) * alpha
    if high:
        b = [a * ((a + 1) + (a - 1) * cw + sq), -2 * a * ((a - 1) + (a + 1) * cw), a * ((a + 1) + (a - 1) * cw - sq)]
        aa = [(a + 1) - (a - 1) * cw + sq, 2 * ((a - 1) - (a + 1) * cw), (a + 1) - (a - 1) * cw - sq]
    else:
        b = [a * ((a + 1) - (a - 1) * cw + sq), 2 * a * ((a - 1) - (a + 1) * cw), a * ((a + 1) - (a - 1) * cw - sq)]
        aa = [(a + 1) + (a - 1) * cw + sq, -2 * ((a - 1) + (a + 1) * cw), (a + 1) + (a - 1) * cw - sq]
    return sg.lfilter(np.array(b) / aa[0], np.array(aa) / aa[0], x, axis=0)


def sweep_filter(x, kind, f0, f1, order=2, block=256, q=None):
    """Block-wise time-varying Butterworth (smooth enough for SFX)."""
    out = np.zeros_like(x)
    n = len(x)
    zi = None
    for i in range(0, n, block):
        t = i / max(n - 1, 1)
        f = f0 * (f1 / f0) ** t
        sos = sg.butter(order, min(f / (SR / 2), .999), btype=kind, output='sos')
        if zi is None:
            zi = np.zeros((sos.shape[0], 2) + x.shape[1:])
        seg, zi = sg.sosfilt(sos, x[i:i + block], axis=0, zi=zi)
        out[i:i + block] = seg
    return out


# ---------------------------------------------------------------- reverb

_IR_CACHE = {}


def hall_ir(seconds=2.4, t60=(2.6, 2.1, 1.5, .8), predelay=.016, seed=7, width=1.0, early=True):
    """A smooth stereo hall: band-split noise with longer low-band decay."""
    key = (seconds, t60, predelay, seed, width, early)
    if key in _IR_CACHE:
        return _IR_CACHE[key]
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    bands = [(20, 400), (400, 2000), (2000, 6000), (6000, 16000)]
    ir = np.zeros((n, 2))
    for ch in range(2):
        noise = rng.standard_normal(n)
        acc = np.zeros(n)
        for (lo, hi), t in zip(bands, t60):
            acc += bp(noise, lo, hi, 2) * env_exp(n, t)
        ir[:, ch] = acc
    if width < 1:
        m = ir.mean(axis=1, keepdims=True)
        ir = m + (ir - m) * width
    # soft onset for a diffuse tail
    k = int(.03 * SR)
    ir[:k] *= np.linspace(0, 1, k)[:, None] ** 2
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((pd, 2)), ir])
    if early:
        for d, g, pan in [(.011, .5, -.6), (.017, .42, .7), (.023, .35, -.3), (.031, .3, .5), (.042, .22, -.8), (.055, .18, .2)]:
            i = int(d * SR)
            ir[i, 0] += g * (1 - pan) * .5 * 6
            ir[i, 1] += g * (1 + pan) * .5 * 6
    ir /= np.sqrt(np.sum(ir ** 2) / 2)
    _IR_CACHE[key] = ir
    return ir


def reverb(x, ir=None, wet=.25, dry=1.0, pre_hp=180, tail=None):
    x = stereo(x)
    ir = hall_ir() if ir is None else ir
    src = hp(x, pre_hp) if pre_hp else x
    n = len(x) + len(ir) - 1
    w = np.stack([sg.fftconvolve(src[:, c], ir[:, c]) for c in range(2)], axis=1)
    out = pad_to(x * dry, n) + w * wet * .55
    if tail is not None:
        out = out[:len(x) + int(tail * SR)]
    return out


# ---------------------------------------------------------------- dynamics

def compress(x, thresh_db=-18, ratio=2.5, attack=.01, release=.15, makeup_db=0):
    s = stereo(x)
    level = np.max(np.abs(s), axis=1)
    a = np.exp(-1 / (attack * SR))
    r = np.exp(-1 / (release * SR))
    env = np.zeros_like(level)
    e = 0.0
    # vectorised enough for our clip lengths
    for i, v in enumerate(level):
        e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v
        env[i] = e
    ldb = 20 * np.log10(np.maximum(env, 1e-9))
    over = np.maximum(0, ldb - thresh_db)
    gain = db(-over * (1 - 1 / ratio) + makeup_db)
    out = s * gain[:, None]
    return out if x.ndim == 2 else out[:, 0]


def limit(x, ceiling_db=-1.0, lookahead=.004, release=.08):
    s = stereo(x)
    c = db(ceiling_db)
    level = np.max(np.abs(s), axis=1)
    la = int(lookahead * SR)
    # running max over the lookahead window
    from scipy.ndimage import maximum_filter1d
    m = maximum_filter1d(level, size=2 * la + 1, origin=0)
    need = np.minimum(1, c / np.maximum(m, 1e-9))
    r = np.exp(-1 / (release * SR))
    g = np.empty_like(need)
    cur = 1.0
    for i, v in enumerate(need):
        cur = v if v < cur else r * cur + (1 - r) * v
        g[i] = cur
    g = sg.lfilter([1 / la] * la, [1], g) if la > 1 else g
    g = np.minimum(g, need)
    out = s * g[:, None]
    out = np.clip(out, -c, c)
    return out if x.ndim == 2 else out[:, 0]


def loudness(x):
    import pyloudnorm as pyln
    s = stereo(x)
    if len(s) < SR * .5:
        s = pad_to(s, int(SR * .5))
    return pyln.Meter(SR).integrated_loudness(s)


def to_lufs(x, target):
    l = loudness(x)
    if not np.isfinite(l):
        return x
    return x * db(target - l)


# ---------------------------------------------------------------- encoding

def encode_mp3(x, path, quality=4, channels=None):
    """Write an MP3 with LAME VBR. quality 0 (best) .. 9."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if channels == 1:
        x = mono(x)
    tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False, dir=BUILD).name
    sf.write(tmp, np.clip(x, -1, 1), SR, subtype='PCM_24')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame',
                    '-q:a', str(quality), '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', path], check=True)
    os.unlink(tmp)
    return path


# ---------------------------------------------------------------- MIDI score

class Part:
    def __init__(self, song, name, program, bank=0, volume=100, pan=0.0, send=.25, gain_db=0.0,
                 drum=False, expression=None, transpose=0, humanize=.006, vel_jitter=6, ir=None,
                 hpf=None, lpf=None, eq=None):
        self.song, self.name, self.program, self.bank = song, name, program, bank
        self.hpf, self.lpf, self.eq = hpf, lpf, eq or []
        self.volume, self.pan, self.send, self.gain_db = volume, pan, send, gain_db
        self.drum, self.notes, self.ccs, self.bends = drum, [], [], []
        self.transpose, self.humanize, self.vel_jitter, self.ir = transpose, humanize, vel_jitter, ir
        if expression is not None:
            self.cc(0, 11, expression)

    def n(self, beat, dur, pitch, vel=80):
        if pitch is None:
            return self
        if isinstance(pitch, (list, tuple)):
            for p in pitch:
                self.n(beat, dur, p, vel)
            return self
        self.notes.append((beat, dur, pitch + (0 if self.drum else self.transpose), vel))
        return self

    def seq(self, beat, items, vel=80, legato=1.0):
        """items: list of (pitch or None, beats). Returns the end beat."""
        for p, d in items:
            if p is not None:
                self.n(beat, d * legato, p, vel)
            beat += d
        return beat

    def cc(self, beat, num, value):
        self.ccs.append((beat, num, int(max(0, min(127, value)))))
        return self

    def ramp(self, b0, b1, num, v0, v1, steps=24):
        for i in range(steps + 1):
            t = i / steps
            self.cc(b0 + (b1 - b0) * t, num, v0 + (v1 - v0) * t)
        return self


class Song:
    def __init__(self, bpm, seed=1, swing=0.0):
        self.bpm, self.parts, self.swing = bpm, [], swing
        self.rng = random.Random(seed)

    def sec(self, beat):
        return beat * 60.0 / self.bpm

    def part(self, *a, **k):
        p = Part(self, *a, **k)
        self.parts.append(p)
        return p

    def _swing(self, beat):
        if not self.swing:
            return beat
        whole, frac = divmod(beat, 1.0)
        if abs(frac - .5) < 1e-6:
            return whole + .5 + self.swing
        return beat

    def _midi(self, part, end_beat):
        mf = mido.MidiFile(ticks_per_beat=960)
        tr = mido.MidiTrack()
        mf.tracks.append(tr)
        tpb = 960
        ch = 9 if part.drum else 0
        ev = [(0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))]
        if not part.drum:
            ev.append((0, 1, mido.Message('control_change', channel=ch, control=0, value=part.bank)))
        ev.append((0, 2, mido.Message('program_change', channel=ch, program=part.program)))
        ev.append((0, 3, mido.Message('control_change', channel=ch, control=7, value=part.volume)))
        ev.append((0, 3, mido.Message('control_change', channel=ch, control=10, value=int(64 + part.pan * 63))))
        ev.append((0, 3, mido.Message('control_change', channel=ch, control=91, value=0)))
        ev.append((0, 3, mido.Message('control_change', channel=ch, control=93, value=0)))
        for b, num, v in part.ccs:
            ev.append((int(round(b * tpb)), 4, mido.Message('control_change', channel=ch, control=num, value=v)))
        for b, v in part.bends:
            ev.append((int(round(b * tpb)), 4, mido.Message('pitchwheel', channel=ch, pitch=int(v))))
        rng = self.rng
        for b, d, p, v in part.notes:
            j = rng.gauss(0, part.humanize) * self.bpm / 60.0
            s = max(0, self._swing(b) + j)
            vel = int(max(1, min(127, v + rng.randint(-part.vel_jitter, part.vel_jitter))))
            t0 = int(round(s * tpb))
            t1 = max(t0 + 10, int(round((s + d) * tpb)))
            ev.append((t0, 6, mido.Message('note_on', channel=ch, note=int(p), velocity=vel)))
            ev.append((t1, 5, mido.Message('note_off', channel=ch, note=int(p), velocity=0)))
        # keep the player running through the release tail
        ev.append((int(round(end_beat * tpb)), 9, mido.Message('control_change', channel=ch, control=110, value=0)))
        ev.sort(key=lambda e: (e[0], e[1]))
        last = 0
        for t, _, m in ev:
            tr.append(m.copy(time=t - last))
            last = t
        return mf

    def render_part(self, part, end_beat):
        mf = self._midi(part, end_beat)
        mid = tempfile.NamedTemporaryFile(suffix='.mid', delete=False, dir=BUILD).name
        wav = mid[:-4] + '.wav'
        mf.save(mid)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR),
                        '-o', 'synth.polyphony=512', '-o', 'synth.dynamic-sample-loading=1', '-F', wav, '-T', 'wav', SF2, mid],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, rate = sf.read(wav, dtype='float64')
        os.unlink(mid)
        os.unlink(wav)
        return stereo(x)

    def render(self, length_beats, tail=3.0, ir=None, wet=1.0, master=True, stems=None):
        """Render all parts and mix. Returns (stereo audio, loop length in samples)."""
        n_loop = int(round(self.sec(length_beats) * SR))
        n = n_loop + int(tail * SR)
        end_beat = length_beats + tail * self.bpm / 60.0
        dry = np.zeros((n, 2))
        sends = {}
        for p in self.parts:
            if not p.notes:
                continue
            x = pad_to(self.render_part(p, end_beat), n) * db(p.gain_db)
            if p.hpf:
                x = hp(x, p.hpf, 2)
            if p.lpf:
                x = lp(x, p.lpf, 2)
            for f, g, q in p.eq:
                x = peaking(x, f, g, q)
            if stems is not None:
                stems[p.name] = x
            dry += x
            key = id(p.ir) if p.ir is not None else 0
            if key not in sends:
                sends[key] = [p.ir, np.zeros((n, 2))]
            sends[key][1] += x * p.send
        out = dry.copy()
        for irx, buf in sends.values():
            w = reverb(buf, irx if irx is not None else ir, wet=wet, dry=0)
            out += pad_to(w, n)
        return out, n_loop


def shape_tail(x, n_loop, tail):
    """Fade the release tail to silence so the next loop can overlap it."""
    end = n_loop + int(tail * SR)
    x = pad_to(x, end).copy()
    k = end - n_loop
    if k > 0:
        x[n_loop:] *= (np.linspace(1, 0, k) ** 2)[:, None] if x.ndim == 2 else np.linspace(1, 0, k) ** 2
    return x


def master_music(x, lufs=-19.0, ceiling=-1.5, bass_hp=28):
    x = hp(x, bass_hp, 2)
    x = compress(x, thresh_db=-20, ratio=1.8, attack=.02, release=.25)
    x = to_lufs(x, lufs)
    return limit(x, ceiling)


# ---------------------------------------------------------------- one-shot instruments

def note_sample(program, pitch, dur=.5, vel=96, bank=0, drum=False, tail=1.5, pan=0.0, cc=None, bends=None):
    """Render one note (or a list of (offset_sec, pitch, dur, vel)) through the SoundFont.
    cc: [(sec, number, value)], bends: [(sec, -8192..8191)] (default bend range is 2 semitones)."""
    s = Song(120, seed=pitch if isinstance(pitch, int) else 1)
    p = s.part('x', program, bank=bank, drum=drum, pan=pan, send=0, humanize=0, vel_jitter=0)
    if cc:
        for t, num, v in cc:
            p.cc(t * 2, num, v)
    if bends:
        p.bends = [(t * 2, v) for t, v in bends]
    events = pitch if isinstance(pitch, list) else [(0, pitch, dur, vel)]
    end = 0
    for off, pt, d, v in events:
        p.n(off * 2, d * 2, pt, v)
        end = max(end, off + d)
    total = end + tail
    x = s.render_part(p, total * 2)
    return pad_to(x, int(total * SR))


# ---------------------------------------------------------------- synthesis

RNG = np.random.default_rng(2024)


def noise(seconds, color='white', rng=None):
    rng = RNG if rng is None else rng
    n = int(seconds * SR)
    w = rng.standard_normal(n)
    if color == 'white':
        return w
    f = np.fft.rfftfreq(n, 1 / SR)
    spec = np.fft.rfft(w)
    f[0] = f[1]
    if color == 'pink':
        spec /= np.sqrt(f)
    elif color == 'brown':
        spec /= f
    out = np.fft.irfft(spec, n)
    return out / (np.std(out) + 1e-12)


def modal(freqs, decays, amps, seconds, exciter=None):
    """Damped sinusoid bank, optionally driven by an exciter signal."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    rng = RNG
    if exciter is None:
        for f, d, a in zip(freqs, decays, amps):
            ph = rng.uniform(0, 2 * np.pi)
            out += a * np.sin(2 * np.pi * f * t + ph) * np.exp(-t / d)
        return out
    for f, d, a in zip(freqs, decays, amps):
        r = np.exp(-1 / (d * SR))
        w = 2 * np.pi * f / SR
        b = [a * (1 - r) * 2]
        aa = [1, -2 * r * np.cos(w), r * r]
        out += sg.lfilter(b, aa, pad_to(exciter, n))
    return out


def karplus(freq, seconds, decay=.996, bright=.5, rng=None):
    rng = RNG if rng is None else rng
    n = int(seconds * SR)
    period = SR / freq
    p = int(period)
    frac = period - p
    buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 1500 + 9000 * bright, 1)
    out = np.zeros(n)
    idx = 0
    prev = 0.0
    line = list(buf)
    for i in range(n):
        a = line[idx]
        b = line[(idx + 1) % p]
        v = decay * ((1 - frac) * a + frac * b + prev) * .5
        prev = a
        out[i] = a
        line[idx] = v
        idx = (idx + 1) % p
    return out


def grains(seconds, rate, make, jitter=1.0, rng=None, env=None):
    """Scatter short grains: make(rng) -> mono array; rate per second (scalar or fn of t)."""
    rng = RNG if rng is None else rng
    n = int(seconds * SR)
    out = np.zeros(n + SR)
    t = 0.0
    while t < seconds:
        r = rate(t / seconds) if callable(rate) else rate
        if r <= 0:
            t += .01
            continue
        t += rng.exponential(1 / r) * jitter + (1 - jitter) / r
        if t >= seconds:
            break
        g = make(rng, t / seconds)
        if g is None:
            continue
        i = int(t * SR)
        out = mix_at(out, g, i)
    out = out[:n]
    if env is not None:
        out *= env(np.linspace(0, 1, n))
    return out


def click(rng, length=.003, bright=6000, amp=1.0):
    n = max(8, int(length * SR))
    g = rng.standard_normal(n) * np.exp(-np.linspace(0, 6, n))
    return lp(g, bright, 1) * amp


def seamless(x, overlap):
    """Return a loop of len(x)-overlap samples whose end crossfades into its start."""
    k = int(overlap * SR)
    body = x[:len(x) - k].copy()
    tail = x[len(x) - k:]
    t = np.linspace(0, np.pi / 2, k)
    fi, fo = np.sin(t), np.cos(t)
    if x.ndim == 2:
        fi, fo = fi[:, None], fo[:, None]
    body[:k] = body[:k] * fi + tail * fo
    return body


def loop_file(x, period, xfade):
    """Bake a texture for scheduled overlapping playback: period + xfade seconds,
    equal-power fade in over xfade and fade out over the last xfade."""
    n = int(period * SR)
    k = int(xfade * SR)
    y = pad_to(x, n + k).copy()
    t = np.linspace(0, np.pi / 2, k)
    fi, fo = np.sin(t), np.cos(t)
    if y.ndim == 2:
        fi, fo = fi[:, None], fo[:, None]
    y[:k] *= fi
    y[n:] *= fo
    return y
