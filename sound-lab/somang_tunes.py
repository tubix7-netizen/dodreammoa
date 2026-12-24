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
# Cute comes first: bright songs in a major key that bounce along, never solemn ones.
TUNES = {
    'whistle': ('town', 'fpd/Upbeat/Happy Whistling Ukulele.mp3', 0, None, 1.2),
    'strum': ('town', 'fpd/Upbeat/Ukulele Song.mp3', 0, None, 1.2),
    'yippee': ('town', F + 'Loyalty Freak Music - Yippee !.mp3', 0, None, 1.2),
    'walk': ('town', F + 'Komiku - Time for the walk of the day.mp3', 0, None, 1.2),
    'bunny': ('town', 'fpd/Comedy/My Giant Bunny Friend.mp3', 0, None, 1.2),
    'icecream': ('puzzle', F + 'Loyalty Freak Music - Ice Cream with you.mp3', 0, 84, 0.4),
    'kitty': ('puzzle', F + 'Holizna4KidsMusic - Grumpy Cat Instrumental.mp3', 0, 104, 0.4),
    'shopping': ('puzzle', F + 'Komiku - Shopping List.mp3', 0, None, 0.4),
    'christmas': ('snow', F + 'TRG Banks - Christmas Town.mp3', 0, 96, 0.4),
    'puppy': ('snow', F + 'HoliznaCC0 - Puppy Love.mp3', 0, 100, 0.4),
    'convoy': ('road', F + 'Loyalty Freak Music - Hug Convoy.mp3', 0, 96, 0.4),
    'break': ('road', F + 'Loyalty Freak Music - Take A Break.mp3', 0, 96, 0.4),
    'glouglou': ('tower', F + 'Komiku - Glouglou.mp3', 0, None, 0.4),
    'poupi': ('tower', F + 'Komiku - SUPER POUPI.mp3', 0, None, 0.4),
    'diner': ('fair', F + 'Komiku - In the restaurant.mp3', 0, 126, 0.4),
    'truck': ('fair', 'fpd/Miscellaneous/Improved Ice Cream Truck.mp3', 0, None, 0.4),
    'tarantella': ('fair', 'fpd/World/Village Tarantella.mp3', 0, None, 0.4),
    'level1': ('sky', F + 'Komiku - Level 1 : Jump and shoot stuff 101.mp3', 0, 100, 0.4),
    'contest': ('sky', F + 'Komiku - Captain Glouglou contest.mp3', 0, None, 0.4),
    'mascot': ('stairs', F + "Komiku - STOP TALKING AND MOVING !! (Game's Mascott's theme).mp3", 0, None, 0.4),
    'school': ('stairs', F + 'Komiku - School.mp3', 0, None, 0.4),
    'mushrooms': ('nest', F + 'Komiku - Mushrooms.mp3', 0, None, 0.4),
    'grand': ('nest', F + 'Komiku - Le Grand Village.mp3', 0, None, 0.4),
    'skate': ('jump', F + 'Komiku - Skate.mp3', 0, None, 0.4),
    'store': ('jump', 'fpd/Zoned/Store Theme.mp3', 0, 96, 0.4),
    'garden': ('train', 'fpd/Scoring/Magic in the Garden.mp3', 0, 100, 0.4),
    'home': ('train', F + 'Komiku - Home.mp3', 0, None, 0.4),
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
