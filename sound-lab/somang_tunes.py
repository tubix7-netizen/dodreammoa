"""Background music of 소망의 마을: CC0 recordings by real musicians.

The songs come from the public CC0 collections below; nothing here composes.
Each one is trimmed at a lull, faded, set to one loudness and written as MP3:

    git clone --depth 1 --filter=blob:none --no-checkout https://github.com/SoundSafari/cc0-1.0-music $TUNES/ss
    git clone --depth 1 --filter=blob:none --no-checkout https://github.com/0lhi/freepd $TUNES/fpd
    (cd $TUNES/ss && git checkout HEAD -- <the files below>)   # and the same in fpd
    python3 somang_tunes.py $TUNES ../somang/audio/music

It prints the LISTS table of somang/sound.js.
"""
import os, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import pyloudnorm
from scipy.ndimage import minimum_filter1d

SR = 44100
LUFS = -20.0
# name: (scene, file, start, end near this second or None for the whole song, rest after it)
F = 'ss/freemusicarchive.org/'
TUNES = {
    'village': ('town', F + 'Komiku - Le Grand Village.mp3', 0, None, 1.6),
    'field': ('town', F + 'Komiku - Champ de tournesol.mp3', 0, None, 1.6),
    'boat': ('town', F + 'Komiku - Barque sur le lac.mp3', 0, 94, 1.6),
    'horizon': ('town', F + "Komiku - Fouler l'horizon.mp3", 0, None, 1.6),
    'citadel': ('town', F + 'Komiku - La Citadelle.mp3', 0, 119, 1.6),
    'ukulele': ('puzzle', 'fpd/Zoned/Monplaisir - Relaxing Ukulele - 02 Sincere Love.mp3', 0, None, .8),
    'spring': ('puzzle', F + 'HoliznaCC0 - Spring At Last.mp3', 0, None, .8),
    'icecream': ('puzzle', F + 'Loyalty Freak Music - Ice Cream with you.mp3', 0, 84, .4),
    'jungle': ('snow', F + 'Komiku - Frozen Jungle.mp3', 0, 104, .4),
    'snow': ('snow', F + 'HoliznaCC0 - First Snow.mp3.mp3', 0, 84, .4),
    'pirates': ('road', F + 'Komiku - Pirates libertaires.mp3', 32, 128, .4),
    'convoy': ('road', F + 'Loyalty Freak Music - Hug Convoy.mp3', 0, 96, .4),
    'storm': ('tower', F + "Komiku - L'orage et l'aventure.mp3", 4, 88, .4),
    'myths': ('tower', F + 'Komiku - Every myths are true stories.mp3', 0, 81, .4),
    'store': ('fair', F + "Komiku - I got 99 broadswords but this one isn't one (store's theme).mp3", 0, None, .4),
    'picnic': ('fair', F + 'Loyalty Freak Music - Go to the Picnic.mp3', 0, 92, .4),
    'diner': ('fair', F + 'Komiku - In the restaurant.mp3', 0, 126, .4),
}


def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def cut(y, start, end):
    y = y[int(start * SR):]
    step = SR // 20
    rms = np.array([np.sqrt((y[i:i + step] ** 2).mean()) for i in range(0, len(y) - step, step)])
    loud = np.nonzero(rms > 10 ** (-46 / 20))[0]
    a = max(0, loud[0] - 1) * step
    if end is None:
        b, fade = min(len(y), (loud[-1] + 6) * step), .4
    else:
        # The quietest beat within three seconds of the mark, then a slow fade over it.
        k = int((end - start) * 20)
        near = rms[k - 60:k + 60]
        b, fade = (k - 60 + int(np.argmin(near)) + 24) * step, 4.2
    y = y[a:b].copy()
    n = int(fade * SR)
    y[-n:] *= (np.cos(np.linspace(0, np.pi, n)) * .5 + .5)[:, None]
    m = int(.02 * SR if start == 0 else .8 * SR)
    y[:m] *= np.linspace(0, 1, m)[:, None]
    return y


def level(y):
    y *= 10 ** ((LUFS - pyloudnorm.Meter(SR).integrated_loudness(y)) / 20)
    # A look-ahead limiter for the few peaks above -2 dB.
    top, n = 10 ** (-2 / 20), SR // 100
    need = np.minimum(1, top / np.maximum(np.abs(y).max(1), 1e-9))
    gain = np.convolve(np.pad(minimum_filter1d(need, 2 * n + 1), n, mode='edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
    return y * gain[:, None]


def main(src, out):
    os.makedirs(out, exist_ok=True)

    def one(name):
        scene, path, start, end, rest = TUNES[name]
        y = level(cut(read(os.path.join(src, path)), start, end))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-map_metadata', '-1',
                        '-c:a', 'libmp3lame', '-b:a', '112k', '-joint_stereo', '1', os.path.join(out, name + '.mp3')],
                       input=y.astype(np.float32).tobytes(), check=True)
        return scene, name, round(len(y) / SR + rest, 2)

    with ThreadPoolExecutor(3) as pool:
        made = list(pool.map(one, TUNES))
    for scene in dict.fromkeys(s for s, _, _ in made):
        print('    %s: [%s],' % (scene, ', '.join("['%s', %s]" % (n, t) for s, n, t in made if s == scene)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
