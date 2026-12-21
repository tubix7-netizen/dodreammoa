"""Field recordings from Freesound, all CC0 1.0 (public domain).

These replace the modelled crows, owls, shutter creaks, jackal howl,
crickets and sparrows of 환난에서 살아남기, and give the village air of
소망의 마을 its birdsong and dove. Each source is the Freesound HQ preview
(128 kbps MP3); download them once:

    mkdir -p /tmp/freesound && cd /tmp/freesound
    python3 -c "import field; field.fetch()"      # run from sound-lab/

then `FREESOUND=/tmp/freesound python3 field.py $SOUND_BUILD/survival`.
somang_air.py reads the same folder. Cut points are in seconds of the
preview files.
"""
import os, sys, json, subprocess
import numpy as np
import lab
from lab import SR, db

SRC = os.environ.get('FREESOUND', '/tmp/freesound')
OUT = sys.argv[1] if len(sys.argv) > 1 else lab.BUILD + '/survival'

# id: (author, title, preview URL)
SOURCES = {
    '741366': ('Mish7913', 'Hooded Crow: Cawing', 'https://cdn.freesound.org/previews/741/741366_16104671-hq.mp3'),
    '75162': ('nigelcoop', 'crow.wav', 'https://cdn.freesound.org/previews/75/75162_1088850-hq.mp3'),
    '465697': ('Breviceps', 'Owl Hoot', 'https://cdn.freesound.org/previews/465/465697_9159316-hq.mp3'),
    '450381': ('kyles', 'wood window shutter very stiff heavy creak on offmic.flac', 'https://cdn.freesound.org/previews/450/450381_612689-hq.mp3'),
    '737879': ('Babadeda', 'Jackals howling in the mountains', 'https://cdn.freesound.org/previews/737/737879_4763885-hq.mp3'),
    '522299': ('Defelozedd94', 'Crickets At Night - Raw sound', 'https://cdn.freesound.org/previews/522/522299_9084007-hq.mp3'),
    '628949': ('Kimskell', 'Sparrows01.wav', 'https://cdn.freesound.org/previews/628/628949_3311539-hq.mp3'),
    '628951': ('Kimskell', 'Sparrows02.wav', 'https://cdn.freesound.org/previews/628/628951_3311539-hq.mp3'),
    '385280': ('bajko', 'sfx_amb_forest_spring_afternoon-01.wav', 'https://cdn.freesound.org/previews/385/385280_2341984-hq.mp3'),
    '735366': ('haulaway', 'Domestic Dove Coo', 'https://cdn.freesound.org/previews/735/735366_7228277-hq.mp3'),
}


def fetch():
    os.makedirs(SRC, exist_ok=True)
    for sid, (_, _, url) in SOURCES.items():
        path = f'{SRC}/{sid}.mp3'
        if not os.path.exists(path):
            subprocess.run(['curl', '-sS', '--retry', '3', '--max-time', '180', '-o', path, url], check=True)


_CACHE = {}


def cut(sid, t0, t1, fin=.01, fout=.06):
    if sid not in _CACHE:
        _CACHE[sid] = lab.mono(lab.load(f'{SRC}/{sid}.mp3'))
    x = _CACHE[sid][int(t0 * SR):int(t1 * SR)].copy()
    return lab.fade(x, fin, fout)


FAR = lab.hall_ir(3.5, (3.6, 2.8, 1.6, .6), .06, seed=53)
OPEN = lab.hall_ir(4.5, (4.6, 3.4, 1.8, .6), .08, seed=54)
MANIFEST = {}


def write(kind, name, x, gain_db=0.0, wet=0.0, ir=FAR, lpf=None, hpf=None, peak=-3.0):
    if hpf:
        x = lab.hp(x, hpf, 2)
    if lpf:
        x = lab.lp(x, lpf, 2)
    if wet:
        x = lab.mono(lab.reverb(lab.stereo(x), ir, wet=wet, dry=1, pre_hp=150))
    x = lab.trim(x, -58, keep_head=.002, tail_db=-54)
    x = lab.fade(x, 0, .05)
    x = lab.limit(lab.normalize(x, peak), peak) * db(gain_db)
    path = f'{OUT}/{kind}/{name}.mp3'
    os.makedirs(os.path.dirname(path), exist_ok=True)
    lab.encode_mp3(x, path, quality=5, channels=1)
    MANIFEST[f'{kind}/{name}'] = round(len(x) / SR, 3)
    print(f'{kind}/{name:10s} {len(x)/SR:5.2f}s {os.path.getsize(path):6d}B')


if __name__ == '__main__':
    fetch()
    # Far off: crows on a roof, an owl after dark, a shutter in the wind, jackals.
    write('foley', 'crow1', cut('741366', .05, 1.05), -2, wet=.4, lpf=5000, hpf=250)
    write('foley', 'crow2', cut('741366', 1.6, 3.35), -2, wet=.4, lpf=5000, hpf=250)
    write('foley', 'crow3', cut('75162', 0, 2.5), -2, wet=.4, lpf=5000, hpf=250)
    write('foley', 'owl1', cut('465697', .15, 1.45), -4.5, wet=.45, ir=OPEN, lpf=2400, hpf=150)
    write('foley', 'owl2', cut('465697', 2.0, 4.35), -4, wet=.45, ir=OPEN, lpf=2400, hpf=150)
    write('foley', 'creak1', cut('450381', 1.75, 3.15), -9, wet=.35, lpf=4500, hpf=120)
    write('foley', 'creak2', cut('450381', 6.05, 7.6), -11, wet=.35, lpf=4500, hpf=120)
    write('sfx', 'howl', cut('737879', 17.8, 24.8, .3, .8), -3, wet=.5, ir=OPEN, lpf=3200, hpf=300)
    # Near: sparrows by day and crickets at night, a few tiles away.
    write('foley', 'bird1', cut('628949', 3.1, 4.3), -5, wet=.15, hpf=1500)
    write('foley', 'bird2', cut('628951', .9, 2.7), -5, wet=.15, hpf=1500)
    write('foley', 'bird3', cut('628951', 4.25, 5.5), -5, wet=.15, hpf=1500)
    write('foley', 'bird4', cut('628949', 10.0, 11.1), -5, wet=.15, hpf=1500)
    write('foley', 'insect1', cut('522299', 10, 13.5, .25, .6), -17, hpf=2500)
    write('foley', 'insect2', cut('522299', 40, 43.5, .25, .6), -15, hpf=2500)
    json.dump(MANIFEST, open(f'{OUT}/field.json', 'w'), indent=0)
    print(len(MANIFEST), 'sounds')
